// A2O SOUL Tracker — Cloudflare Worker
//  1) 웹 푸시 구독 저장 (사이트 '🔔 알림')
//  2) 10분마다 GitHub Actions 수집 실행 (Cron Trigger: */10 * * * *)
//  3) YouTube 새 영상 즉시 알림(WebSub) 받으면 바로 수집 실행
// 설정: KV 바인딩 SUBS / 변수 VAPID_PUBLIC (VAPID 공개키) / 비밀(Secret) GH_TOKEN (Actions 실행 권한만 있는 GitHub 토큰)
//       비밀(Secret) CHART_KEY — 차트 순위 입력 비밀번호 (총공팀 차트 담당과만 공유)
//
// 엔드포인트
//   POST /subscribe   {sub, topics, lang, bias}   — 사이트에서 구독/설정 변경 (bias: 최애 → 포카 알림은 최애 카드만)
//   POST /unsubscribe {endpoint}            — 사이트에서 구독 해제
//   GET  /subs                               — 발송용 목록 (GitHub Actions만: VAPID 비밀키 서명 토큰)
//   POST /prune       {ids}                  — 만료된 구독 삭제 (GitHub Actions만)
//   GET/POST /yt-hook                        — YouTube WebSub 콜백
//   GET  /yt-renew                           — YouTube 알림 구독 지금 갱신 (평소엔 하루 한 번 자동)
//   POST /chart  {key, song, service, rank}  — 차트 순위 입력 (사이트 chart.html, 비밀 CHART_KEY) → 바로 수집 실행(알림)
//   /board/*                                 — 커뮤니티 게시판 (아래 '커뮤니티 게시판' 참고, D1 바인딩 DB 필요)
//   GET  /charts                             — 입력된 순위 목록 (수집용, 공개)
const REPO = "han-gaeul/a2o-soul-dashboard";
const WORKFLOW = "update.yml";
const SITE = "https://a2osoul-tracker.com";
const HOOK = "https://push.a2osoul-tracker.com/yt-hook";
const ORIGINS = [SITE, "http://localhost:8765"];
const TOPICS = ["notice", "vote", "show", "video", "birthday", "fan", "lunch", "pc"];  // lunch: 오늘 뭐 먹지찬 점심 알림 (매일 11:30) · pc: 새 포토카드 (최애 있으면 최애 카드만) · fan: 팬 이벤트·광고 시작
const LANGS = ["ko", "en", "ja", "zh", "es", "id", "th", "pt", "fil", "vi"];
const GROUP = /A2O\s?SOUL|A2OSOUL|에이투오\s?소울/i;
const OWN_CHANNELS = ["UCAdLPETtxpZeRVqsq_QTneA", "UCn-SYb1TUz-1itK_uz4imUA"]; // A2O SOUL, A2O WORLD — 제목 상관없이 실행

const enc = new TextEncoder();
const b64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const idOf = async (endpoint) => hex(await crypto.subtle.digest("SHA-256", enc.encode(endpoint))).slice(0, 32);
const hubSecret = async (env) => hex(await crypto.subtle.digest("SHA-256", enc.encode("websub:" + (env.GH_TOKEN || "")))).slice(0, 40);

function cors(req) {
  const o = req.headers.get("Origin");
  return {
    "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0],
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Device",
    "Vary": "Origin",
  };
}
// KV 무료 한도(읽기 하루 10만) 아끼기: 사이트 방문마다 읽던 차트 입력 목록은 엣지 캐시에 5분 보관
const CHART_CACHE = "https://push.a2osoul-tracker.com/_cache/charts";
async function chartsBody(env) {
  const hit = await caches.default.match(CHART_CACHE);
  if (hit) return hit.text();
  const body = (await env.SUBS.get("_charts")) || "[]";
  await caches.default.put(CHART_CACHE, new Response(body, { headers: { "Cache-Control": "public, max-age=300" } }));
  return body;
}
// 구독 정보를 키 메타데이터(1KB까지)에도 넣어 두면 /subs에서 목록만 읽고 끝 (구독자 수만큼 읽기 안 함)
function subMeta(v) {
  const m = v.native  // 앱 푸시(APNs·FCM): n = ios|android, k = 기기 토큰
    ? { n: v.native.p, k: v.native.t, t: v.topics, l: v.lang, at: v.at, ...(v.bias ? { b: v.bias } : {}) }
    : { e: v.sub.endpoint, p: v.sub.keys.p256dh, a: v.sub.keys.auth, t: v.topics, l: v.lang, at: v.at, ...(v.bias ? { b: v.bias } : {}) };
  return JSON.stringify(m).length <= 1000 ? m : undefined;
}
const json = (req, body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...cors(req) } });

// GitHub Actions가 VAPID 비밀키로 서명한 ES256 토큰 확인 (공유 비밀번호 없이)
async function isAdmin(req, env) {
  const m = (req.headers.get("Authorization") || "").match(/^Bearer ([\w-]+)\.([\w-]+)\.([\w-]+)$/);
  if (!m || !env.VAPID_PUBLIC) return false;
  try {
    const key = await crypto.subtle.importKey("raw", b64u(env.VAPID_PUBLIC), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, b64u(m[3]), enc.encode(`${m[1]}.${m[2]}`));
    const claims = JSON.parse(new TextDecoder().decode(b64u(m[2])));
    return ok && claims.aud === "push-admin" && claims.exp > Date.now() / 1000 && claims.exp < Date.now() / 1000 + 900;
  } catch (_) {
    return false;
  }
}

// GitHub Actions 수집 실행 (같은 실행이 줄 서 있으면 GitHub가 하나로 합쳐 줌)
async function dispatch(env, why, workflow = WORKFLOW) {
  if (!env.GH_TOKEN) return console.log("GH_TOKEN 없음");
  const r = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${workflow}/dispatches`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.GH_TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": "a2o-push-worker",
      "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" },
    body: JSON.stringify({ ref: "main" }),
  });
  console.log(`${workflow} 실행 (${why}): ${r.status}`);
  return r.status;
}

// YouTube 채널 새 영상 알림 구독 (5일마다 만료 → 하루 한 번 갱신). 채널 목록은 사이트 데이터에서
async function renewYoutube(env) {
  let ids = [];
  try {
    ids = (await (await fetch(`${SITE}/data/dashboard.json`, { cf: { cacheTtl: 300 } })).json()).yt_channels || [];
  } catch (_) { /* 무시 */ }
  const secret = await hubSecret(env);
  const out = [];
  for (const id of ids) {
    const body = new URLSearchParams({ "hub.callback": HOOK, "hub.mode": "subscribe", "hub.verify": "async", "hub.lease_seconds": "432000",
      "hub.topic": `https://www.youtube.com/xml/feeds/videos.xml?channel_id=${id}`, "hub.secret": secret });
    const r = await fetch("https://pubsubhubbub.appspot.com/subscribe", { method: "POST", body });
    out.push(`${id}:${r.status}`);
  }
  console.log("YouTube 알림 구독:", out.join(" "));
  return out;
}

async function youtubeHook(req, env) {
  const url = new URL(req.url);
  if (req.method === "GET") { // 구독 확인: 우리 채널 피드만 수락
    const topic = url.searchParams.get("hub.topic") || "";
    const ok = /^https:\/\/www\.youtube\.com\/xml\/feeds\/videos\.xml\?channel_id=UC[\w-]{22}$/.test(topic);
    return new Response(ok ? url.searchParams.get("hub.challenge") || "" : "no", { status: ok ? 200 : 404 });
  }
  const body = await req.text();
  const sig = (req.headers.get("X-Hub-Signature") || "").replace(/^sha1=/, "");
  const key = await crypto.subtle.importKey("raw", enc.encode(await hubSecret(env)), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  if (hex(await crypto.subtle.sign("HMAC", key, enc.encode(body))) !== sig) return new Response("bad signature", { status: 403 });
  const title = (body.match(/<entry>[\s\S]*?<title>([^<]*)<\/title>/) || [])[1] || "";
  const channel = (body.match(/<yt:channelId>([^<]+)<\/yt:channelId>/) || [])[1] || "";
  const deleted = body.includes("at:deleted-entry");
  if (!deleted && (OWN_CHANNELS.includes(channel) || GROUP.test(title))) {
    // 같은 영상 알림이 여러 번 와도 2분에 한 번만 실행
    const last = Number(await env.SUBS.get("_dispatch_at")) || 0;
    if (Date.now() - last > 120000) {
      await env.SUBS.put("_dispatch_at", String(Date.now()), { expirationTtl: 3600 });
      await dispatch(env, `YouTube 새 영상: ${title.slice(0, 60)}`);
    }
  }
  return new Response("ok");
}

// ---------- 커뮤니티 게시판 (D1 바인딩 DB) ----------
// 게시판: qna(질문·정보, 익명 가능) / trade(포카 교환, 구글 로그인만 — 익명은 목록도 안 보임)
// 익명은 닉네임+비밀번호. 신원: 구글 sub 해시 / 기기 ID 해시 (IP는 쓰지 않음, 화면엔 안 보임)
// 익명 글·댓글·신고는 Cloudflare Turnstile(사람 확인)을 통과해야 함 → 매크로 도배 방지
// 신고: 서로 다른 사람(계정·기기) 3명 → 글 숨김 + 쓴 사람(계정·기기) 30일 차단 (관리자가 풀 수 있음)
// 설정: D1 바인딩 DB / 변수 GOOGLE_CLIENT_ID / 비밀 ADMIN_EMAILS(쉼표로) / 비밀 BOARD_SALT(아무 긴 문자열) / 비밀 TURNSTILE_SECRET
const BOARDS = { qna: { cats: ["질문", "정보", "후기", "사담"], anon: true }, trade: { cats: ["구해요", "드려요", "교환해요"], anon: false },
  // 팬 건의함: 바로 올라가고, 위험한 표현이 있으면 '확인 대기'(숨김) → 관리자 알림. 공감 버튼, 기기당 하루 3개
  wish: { cats: ["콘텐츠", "굿즈·앨범", "일정·공지", "해외 팬", "기타"], anon: true, likes: true, hold: true, daily: 3 } };
// 건의함 확인 대기로 빼는 표현: 욕설·비하·외모 비하·탈퇴 요구·루머·사생활·법적 위협
const RISK = /(씨발|시발|ㅅㅂ|ㅆㅂ|병신|ㅂㅅ|개새|좆|존나|꺼져|죽어|뒤져|닥쳐|미친|탈퇴|퇴출|방출|빼라|나가라|못생|돼지|역겹|혐오|극혐|루머|열애|사생|숙소|주소|학교|폭로|찌라시|고소|소송|법적|불매|보이콧|fuck|shit|bitch|ugly|kick\s?out|boycott)/i;
const LIMIT = { anon: 5, user: 20 };
const BAN_DAYS = 30;
const PRIVATE = /(01[016789][-\s.]?\d{3,4}[-\s.]?\d{4})|(\d{2,6}[-\s]\d{2,6}[-\s]\d{2,8})|(카톡|카카오톡|오픈채팅|텔레|telegram|라인\s?아이디|line\s?id)\s*[:：]?\s*\S+|(계좌|입금|송금)/i;
const LINK = /https?:\/\/|www\.|\.(com|net|kr|io|me|ly)\b/i;

async function schema(env) {
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY AUTOINCREMENT, board TEXT, cat TEXT, member TEXT, title TEXT, body TEXT, nick TEXT,
      pw TEXT, uid TEXT, ip TEXT, dev TEXT, img INTEGER DEFAULT 0, pinned INTEGER DEFAULT 0, hidden INTEGER DEFAULT 0, reports INTEGER DEFAULT 0,
      comments INTEGER DEFAULT 0, at INTEGER, edited INTEGER)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS comments (id INTEGER PRIMARY KEY AUTOINCREMENT, post INTEGER, body TEXT, nick TEXT, pw TEXT, uid TEXT, ip TEXT, dev TEXT,
      hidden INTEGER DEFAULT 0, reports INTEGER DEFAULT 0, at INTEGER)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS images (post INTEGER PRIMARY KEY, type TEXT, data BLOB)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS reports (kind TEXT, target INTEGER, who TEXT, at INTEGER, PRIMARY KEY (kind, target, who))`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS bans (key TEXT PRIMARY KEY, until INTEGER, why TEXT)`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS posts_board ON posts (board, pinned, id)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS post_likes (post INTEGER, who TEXT, at INTEGER, PRIMARY KEY (post, who))`),
  ]);
  await env.DB.prepare("ALTER TABLE posts ADD COLUMN held INTEGER DEFAULT 0").run().catch(() => {});  // 건의함 확인 대기 (이미 있으면 무시)
  await env.DB.prepare("ALTER TABLE posts ADD COLUMN cards TEXT").run().catch(() => {});  // 포카 교환 글에 붙인 카드 id 목록 (JSON)
}
const sha = async (s) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s))).slice(0, 24);

// 로그인 유지: 구글 ID 토큰(1시간)을 확인한 뒤 우리 세션 토큰(30일)을 줌 — "s1.<내용>.<서명>", 서명 키는 BOARD_SALT
const SESS_DAYS = 30;
const s64 = (s) => btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const uns64 = (s) => atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
async function sessSig(env, s) {
  const key = await crypto.subtle.importKey("raw", enc.encode(env.BOARD_SALT + ":sess"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return s64(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(s)))));
}
async function googleUser(env, idToken) {
  if (!env.GOOGLE_CLIENT_ID) return null;
  const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
  if (!r.ok) return null;
  const t = await r.json();
  // 웹 클라이언트 + 앱(iOS 구글 로그인) 클라이언트 — 앱은 보통 웹 클라이언트로 발급되지만 iOS는 iOS 클라이언트로 올 수도 있어 같이 받음
  const AUDS = [env.GOOGLE_CLIENT_ID, "978000846144-slgtah2gqj9l0kl20155cgvhfojbbqqu.apps.googleusercontent.com", "978000846144-ch5ou61h6gtld0bah2c9pmms502u3c5r.apps.googleusercontent.com", ...String(env.GOOGLE_APP_CLIENT_IDS || "").split(",").map((x) => x.trim()).filter(Boolean)];
  if (!(AUDS.includes(t.aud) && Number(t.exp) * 1000 > Date.now() && t.email_verified !== "false")) return null;
  return { uid: await sha((env.BOARD_SALT || "a2o") + "g:" + t.sub),
    admin: (env.ADMIN_EMAILS || "").split(",").map((x) => x.trim().toLowerCase()).includes(String(t.email || "").toLowerCase()) };
}
// Apple 로그인 (iOS 앱) — Apple ID 토큰(JWT, RS256)을 Apple 공개키로 확인. 사용자 번호는 구글과 따로 ("a:" + sub)
const APPLE_AUDS = ["com.a2osoultracker.tracker", "com.a2osoultracker.moonsikdang"];
let appleKeys = null, appleKeysAt = 0;
async function appleUser(env, idToken) {
  try {
    const [h64, p64, s64x] = String(idToken).split(".");
    if (!s64x) return null;
    const head = JSON.parse(uns64(h64)), t = JSON.parse(uns64(p64));
    if (head.alg !== "RS256" || t.iss !== "https://appleid.apple.com" || !APPLE_AUDS.includes(t.aud) || Number(t.exp) * 1000 <= Date.now()) return null;
    if (!appleKeys || Date.now() - appleKeysAt > 36e5) {
      const r = await fetch("https://appleid.apple.com/auth/keys");
      if (!r.ok) return null;
      appleKeys = (await r.json()).keys || []; appleKeysAt = Date.now();
    }
    const jwk = appleKeys.find((k) => k.kid === head.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const sig = Uint8Array.from(uns64(s64x), (c) => c.charCodeAt(0));
    if (!await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, sig, enc.encode(`${h64}.${p64}`))) return null;
    return { uid: await sha((env.BOARD_SALT || "a2o") + "a:" + t.sub), admin: false };
  } catch (_) { return null; }
}
const anyUser = async (env, tok) => (await googleUser(env, tok)) || appleUser(env, tok);
async function sessIssue(req, env) {
  const m = (req.headers.get("Authorization") || "").match(/^Bearer (.+)$/);
  if (!env.BOARD_SALT || !m) return json(req, { error: "session" }, 400);  // 서명 키 없으면 발급 안 함 (사이트는 구글 토큰으로 계속 동작)
  const u = await anyUser(env, m[1]);
  if (!u) return json(req, { error: "login" }, 401);
  const exp = Date.now() + SESS_DAYS * 864e5;
  const body = s64(JSON.stringify({ u: u.uid, a: u.admin ? 1 : 0, e: exp }));
  return json(req, { token: `s1.${body}.${await sessSig(env, body)}`, exp });
}
async function sessCheck(env, tok) {
  const [, body, sig] = tok.split(".");
  if (!env.BOARD_SALT || !body || !sig || sig !== await sessSig(env, body)) return null;
  try { const x = JSON.parse(uns64(body)); return x.e > Date.now() ? { uid: x.u, admin: !!x.a } : null; } catch (_) { return null; }
}

// 요청한 사람: 로그인(세션 토큰 또는 구글 ID 토큰) 또는 익명 + IP·기기 해시
async function who(req, env) {
  const salt = env.BOARD_SALT || "a2o";
  const dev = await sha(salt + "dev:" + (req.headers.get("X-Device") || "").slice(0, 64));
  const m = (req.headers.get("Authorization") || "").match(/^Bearer (.+)$/);
  let uid = null, admin = false;
  if (m) {
    const u = m[1].startsWith("s1.") ? await sessCheck(env, m[1]) : await anyUser(env, m[1]);
    if (u) ({ uid, admin } = u);
  }
  const keys = [uid && `u:${uid}`, `d:${dev}`].filter(Boolean);
  const ban = await env.DB.prepare(`SELECT until FROM bans WHERE key IN (${keys.map(() => "?").join(",")}) AND until > ? ORDER BY until DESC LIMIT 1`)
    .bind(...keys, Date.now()).first();
  return { uid, dev, admin, banned: ban ? ban.until : 0, keys };
}
const pwHash = (env, pw) => sha((env.BOARD_SALT || "a2o") + "pw:" + pw);
const clean = (s, n) => String(s || "").replace(/[\u0000-\u0008\u000b-\u001f]/g, "").trim().slice(0, n);
const cardsOf = (p) => { try { const a = JSON.parse(p.cards || "[]"); return Array.isArray(a) ? a : []; } catch (_) { return []; } };
// 로그인 안 한 사람에게 보여 주는 포카 교환 미리보기 — 닉네임·본문 없이 종류·멤버·카드·제목만
const preview = (p) => ({ id: p.id, cat: p.cat, member: p.member, title: p.title, cards: cardsOf(p), comments: p.comments, at: p.at, pinned: !!p.pinned, preview: true });
const pub = (p) => ({ id: p.id, board: p.board, cat: p.cat, member: p.member, title: p.title, nick: p.nick, login: !!p.uid, cards: cardsOf(p),
  img: !!p.img, pinned: !!p.pinned, hidden: !!p.hidden, held: !!p.held, comments: p.comments, at: p.at, edited: p.edited, likes: p.likes || 0, liked: !!p.liked });

async function banAuthor(env, row, why) {
  const until = Date.now() + BAN_DAYS * 864e5;
  const keys = [row.uid && `u:${row.uid}`, row.dev && `d:${row.dev}`].filter(Boolean);
  await env.DB.batch(keys.map((k) => env.DB.prepare("INSERT OR REPLACE INTO bans (key, until, why) VALUES (?, ?, ?)").bind(k, until, why)));
}

// ACCOUNT_DELETE_V1 (12/24): 앱 안에서 바로 계정 삭제 (App Store 5.1.1(v)) — 그 계정으로 남긴 것을 전부 지움. 신고 차단 기록만 최대 30일 남음
async function deleteAccount(req, env) {
  if (!env.DB) return json(req, { error: "준비 중이에요" }, 503);
  if (req.method !== "POST") return json(req, { error: "not found" }, 404);
  await schema(env);
  const me = await who(req, env);
  if (!me.uid) return json(req, { error: "login" }, 401);
  if (me.admin) return json(req, { error: "관리자 계정은 여기서 지울 수 없어요" }, 400);  // 운영 글까지 지워지는 실수 막기
  const b = await req.json().catch(() => ({}));
  if (b.confirm !== true) return json(req, { error: "confirm" }, 400);
  const U = me.uid, K = `u:${me.uid}`;
  const run = async (sql, ...a) => {
    try { await env.DB.prepare(sql).bind(...a).run(); return true; } catch (e) { return /no such table/i.test(String(e && e.message)); }  // 아직 안 만들어진 표는 지울 것도 없음
  };
  const jobs = [
    // 내 글에 달린 댓글·사진·좋아요 → 남의 글에 단 내 댓글(개수 맞추기) → 내 글
    ["DELETE FROM images WHERE post IN (SELECT id FROM posts WHERE uid = ?)", U],
    ["DELETE FROM post_likes WHERE who = ? OR post IN (SELECT id FROM posts WHERE uid = ?)", K, U],
    ["DELETE FROM comments WHERE post IN (SELECT id FROM posts WHERE uid = ?)", U],
    ["UPDATE posts SET comments = MAX(0, comments - (SELECT COUNT(*) FROM comments c WHERE c.post = posts.id AND c.uid = ?)) WHERE id IN (SELECT post FROM comments WHERE uid = ?)", U, U],
    ["DELETE FROM comments WHERE uid = ?", U],
    ["DELETE FROM posts WHERE uid = ?", U],
    ["DELETE FROM food_likes WHERE who = ? OR fid IN (SELECT id FROM food WHERE uid = ?)", K, U],
    ["DELETE FROM food WHERE uid = ?", U],
    ["DELETE FROM menu_tips WHERE uid = ?", U],
    ["DELETE FROM pcvote WHERE uid = ? OR sub IN (SELECT id FROM pcsub WHERE uid = ?)", U, U],
    ["DELETE FROM pcsub WHERE uid = ?", U],
    ["DELETE FROM pcs WHERE uid = ?", U],
    ["DELETE FROM usync WHERE uid = ?", U],
    ["DELETE FROM ranks WHERE who = ?", K],
    ["DELETE FROM rank_users WHERE uid = ?", U],
    ["DELETE FROM reports WHERE who = ?", K],
  ];
  let ok = true;
  for (const [sql, ...a] of jobs) ok = (await run(sql, ...a)) && ok;
  return ok ? json(req, { ok: true }) : json(req, { error: "일부를 지우지 못했어요. 잠시 뒤 다시 눌러 주세요" }, 500);
}

// 🎮 SOUL 놀이터 랭킹 — 게임별 이번 주(KST 월요일 0시 초기화) · 역대 최고. 사람당(로그인 uid 또는 기기) 제일 좋은 기록 하나만
const RANK_GAMES = {  // 최대 점수(말 안 되는 값 거르기) · asc = 낮을수록 좋음(짝 맞추기: 시도×10000 + 초)
  "zoom": { max: 1000 }, "quiz": { max: 10 },
  "match.e": { asc: true, min: 60000 }, "match.n": { asc: true, min: 80000 }, "match.h": { asc: true, min: 100000 },
  // 타자연습: 다 맞히는 데 걸린 시간(0.1초 단위, 낮을수록 좋음) — 멤버 사진은 멤버 수만큼, 포카·직캠은 10·20·30문제
  ...Object.fromEntries([["member", 15], ["card10", 10], ["card20", 20], ["card30", 30], ["cam10", 10], ["cam20", 20], ["cam30", 30]]
    .flatMap(([m, n]) => ["ko", "en", "ko_b", "en_b"].map((l) => [`typing.${m}_${l}`, { asc: true, min: n * 3, max: 36000 }]))),  // 한 문제 0.3초보다 빠르면 거름 · _b = 블라인드
};
const rankWeek = (t = Date.now()) => {  // 이번 주 월요일(KST) 날짜
  const k = new Date(t + 9 * 3600e3), dow = (k.getUTCDay() + 6) % 7;
  return new Date(k.getTime() - dow * 864e5).toISOString().slice(0, 10);
};
async function rank(req, env, url) {
  if (!env.DB) return json(req, { error: "준비 중이에요" }, 503);
  await schema(env);
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS ranks (game TEXT, week TEXT, who TEXT, nick TEXT, score REAL, detail TEXT, at INTEGER, login INTEGER, PRIMARY KEY (game, week, who))"),
    // 랭킹 닉네임: 구글 로그인한 사람마다 하나 (겹치면 안 됨) · hide = 랭킹에 닉네임 안 보이기
    env.DB.prepare("CREATE TABLE IF NOT EXISTS rank_users (uid TEXT PRIMARY KEY, nick TEXT, hide INTEGER DEFAULT 0, at INTEGER)"),
  ]);
  const me = await who(req, env), key = me.uid ? `u:${me.uid}` : "", p = url.pathname;
  const prof = me.uid ? await env.DB.prepare("SELECT nick, hide FROM rank_users WHERE uid = ?").bind(me.uid).first() : null;
  if (p === "/rank/me") {
    if (req.method !== "POST") return json(req, { login: !!me.uid, nick: prof ? prof.nick : "", hide: !!(prof && prof.hide) });
    if (!me.uid) return json(req, { error: "login" }, 401);
    if (me.banned) return json(req, { error: "지금은 바꿀 수 없어요" }, 403);
    const b = await req.json().catch(() => ({}));
    const nick = b.nick == null && prof ? prof.nick : clean(b.nick, 12).replace(/\s+/g, " "), hide = b.hide ? 1 : 0;
    if (!nick) return json(req, { error: "닉네임을 써 주세요" }, 400);
    if (RISK.test(nick) || PRIVATE.test(nick) || /https?:|www\.|\.com/i.test(nick)) return json(req, { error: "다른 닉네임을 써 주세요" }, 400);
    const dup = await env.DB.prepare("SELECT 1 FROM rank_users WHERE lower(nick) = lower(?) AND uid != ?").bind(nick, me.uid).first();
    if (dup) return json(req, { error: "이미 쓰고 있는 닉네임이에요" }, 409);
    await env.DB.prepare("INSERT INTO rank_users (uid, nick, hide, at) VALUES (?, ?, ?, ?) ON CONFLICT(uid) DO UPDATE SET nick = excluded.nick, hide = excluded.hide, at = excluded.at")
      .bind(me.uid, nick, hide, Date.now()).run();
    return json(req, { ok: true, nick, hide: !!hide });
  }
  if (p === "/rank/top") {
    const game = url.searchParams.get("game"), g = RANK_GAMES[game]; if (!g) return json(req, { error: "game" }, 400);
    const week = url.searchParams.get("scope") === "all" ? "all" : rankWeek(), ord = g.asc ? "ASC" : "DESC";
    // 로그인한 사람 기록만 (닉네임은 지금 설정 그대로 — 안 보이기면 비움)
    const top = (await env.DB.prepare(`SELECT u.nick, u.hide, r.score, r.who = ? AS me FROM ranks r JOIN rank_users u ON r.who = 'u:' || u.uid
      WHERE r.game = ? AND r.week = ? ORDER BY r.score ${ord}, r.at ASC LIMIT 20`).bind(key, game, week).all()).results;
    const mine = key ? await env.DB.prepare("SELECT score, at FROM ranks WHERE game = ? AND week = ? AND who = ?").bind(game, week, key).first() : null;
    let my = null;
    if (mine) {
      const better = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ranks WHERE game = ? AND week = ? AND who LIKE 'u:%' AND (score ${g.asc ? "<" : ">"} ? OR (score = ? AND at < ?))`).bind(game, week, mine.score, mine.score, mine.at).first("n");
      my = { rank: better + 1, score: mine.score };
    }
    const total = await env.DB.prepare("SELECT COUNT(*) AS n FROM ranks WHERE game = ? AND week = ? AND who LIKE 'u:%'").bind(game, week).first("n");
    const next = Date.parse(rankWeek() + "T00:00:00+09:00") + 7 * 864e5;
    return json(req, { week, top: top.map((r) => ({ nick: r.hide && !r.me ? "" : r.nick, hidden: !!r.hide, score: r.score, me: !!r.me })), my, total, reset: next });
  }
  if (p === "/rank/submit" && req.method === "POST") {
    if (!/^https:\/\/(www\.)?a2osoul-tracker\.com$/.test(req.headers.get("Origin") || "")) return json(req, { error: "forbidden" }, 403);
    if (!me.uid) return json(req, { error: "login" }, 401);
    if (!prof || !prof.nick) return json(req, { error: "nick" }, 400);
    if (me.banned) return json(req, { error: "지금은 등록할 수 없어요" }, 403);
    const b = await req.json().catch(() => ({}));
    const g = RANK_GAMES[b.game]; if (!g) return json(req, { error: "game" }, 400);
    const score = Number(b.score);
    if (!Number.isFinite(score) || score < 0 || (g.max != null && score > g.max) || (g.min != null && score < g.min)) return json(req, { error: "score" }, 400);
    const now = Date.now(), better = g.asc ? "excluded.score < ranks.score" : "excluded.score > ranks.score";
    const up = (week) => env.DB.prepare(`INSERT INTO ranks (game, week, who, nick, score, detail, at, login) VALUES (?, ?, ?, ?, ?, '', ?, 1)
      ON CONFLICT(game, week, who) DO UPDATE SET nick = excluded.nick,
        score = CASE WHEN ${better} THEN excluded.score ELSE ranks.score END,
        at = CASE WHEN ${better} THEN excluded.at ELSE ranks.at END`).bind(b.game, week, key, prof.nick, score, now);
    await env.DB.batch([up(rankWeek(now)), up("all")]);
    return json(req, { ok: true });
  }
  if (p === "/rank/hide" && req.method === "POST") {  // 운영자(관리자 구글 계정): 닉네임으로 그 사람 기록 지우기
    if (!me.admin) return json(req, { error: "forbidden" }, 403);
    const b = await req.json().catch(() => ({}));
    const u = await env.DB.prepare("SELECT uid FROM rank_users WHERE nick = ?").bind(clean(b.nick, 12)).first();
    if (!u) return json(req, { ok: true, removed: 0 });
    const r = await env.DB.prepare("DELETE FROM ranks WHERE who = ?").bind("u:" + u.uid).run();
    return json(req, { ok: true, removed: r.meta && r.meta.changes });
  }
  return json(req, { error: "not found" }, 404);
}

// 📤 놀이터 결과 공유 이미지 — 사이트가 만든 결과 카드(JPEG)를 받아 두고, /s/<id> 링크로 미리보기(og:image)를 보여 준 뒤 사이트로 보냄
//   X·카톡에 링크만 붙여도 결과 사진이 크게 뜨게. 30일 지나면 지움, 기기마다 하루 40장까지
const SHARE_DAYS = 30, SHARE_DAY_MAX = 40;
// 공유 수는 이미지와 따로 영구 보관: share_stat(day, g, n) — g = 놀이터 게임 / aff(친밀도) / 그 밖
const shareKind = (u) => { const s = String(u || ""); return s.includes("#play/") ? s.slice(s.indexOf("#play/") + 6).split(/[/?#]/)[0] || "play" : s.includes("src=aff") ? "aff" : "other"; };
async function shareStatInit(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS share_stat (day TEXT, g TEXT, n INTEGER DEFAULT 0, PRIMARY KEY (day, g))").run();
  if (await env.SUBS.get("_share_bf")) return;
  // 처음 한 번: 아직 남아 있는 공유 이미지(30일)로 채움
  const { results } = await env.DB.prepare("SELECT url, at FROM share_img").all().catch(() => ({ results: [] }));
  const agg = {};
  for (const r of results || []) { const k = new Date(r.at + 9 * 3600e3).toISOString().slice(0, 10) + "|" + shareKind(r.url); agg[k] = (agg[k] || 0) + 1; }
  const up = env.DB.prepare("INSERT INTO share_stat (day, g, n) VALUES (?, ?, ?) ON CONFLICT(day, g) DO UPDATE SET n = excluded.n");
  const rows = Object.entries(agg);
  for (let i = 0; i < rows.length; i += 50) await env.DB.batch(rows.slice(i, i + 50).map(([k, n]) => up.bind(...k.split("|"), n)));
  await env.SUBS.put("_share_bf", "1");
}
const escH = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
async function shareImg(req, env, url) {
  if (!env.DB) return json(req, { error: "준비 중이에요" }, 503);
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS share_img (id TEXT PRIMARY KEY, img BLOB, title TEXT, url TEXT, dev TEXT, at INTEGER)").run();
  const p = url.pathname;
  if (p === "/share" && req.method === "POST") {
    if (!/^https:\/\/(www\.)?a2osoul-tracker\.com$/.test(req.headers.get("Origin") || "")) return json(req, { error: "forbidden" }, 403);
    const dev = await sha((env.BOARD_SALT || "a2o") + "dev:" + (req.headers.get("X-Device") || "").slice(0, 64));
    const b = await req.json().catch(() => ({}));
    const m = String(b.image || "").match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);
    if (!m) return json(req, { error: "image" }, 400);
    const img = Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0));
    if (img.length > 450000 || img[0] !== 0xff || img[1] !== 0xd8) return json(req, { error: "image" }, 400);
    const to = String(b.url || "");
    if (!/^https:\/\/a2osoul-tracker\.com\/[^\s"<>]*$/.test(to) || to.length > 300) return json(req, { error: "url" }, 400);
    const now = Date.now();
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM share_img WHERE dev = ? AND at > ?").bind(dev, now - 864e5).first("n");
    if (n >= SHARE_DAY_MAX) return json(req, { error: "잠시 후에 다시 해 주세요" }, 429);
    const id = [...crypto.getRandomValues(new Uint8Array(6))].map((x) => x.toString(36).padStart(2, "0")).join("").slice(0, 10);
    await shareStatInit(env);
    await env.DB.batch([
      env.DB.prepare("INSERT INTO share_stat (day, g, n) VALUES (?, ?, 1) ON CONFLICT(day, g) DO UPDATE SET n = n + 1").bind(new Date(now + 9 * 3600e3).toISOString().slice(0, 10), shareKind(to)),
      env.DB.prepare("DELETE FROM share_img WHERE at < ?").bind(now - SHARE_DAYS * 864e5),
      env.DB.prepare("INSERT INTO share_img (id, img, title, url, dev, at) VALUES (?, ?, ?, ?, ?, ?)").bind(id, img, clean(b.title, 120), to, dev, now),
    ]);
    return json(req, { id, url: `https://push.a2osoul-tracker.com/s/${id}` });
  }
  const mm = p.match(/^\/s\/([a-z0-9]{6,12})(\.jpg)?$/);
  if (!mm) return new Response("not found", { status: 404 });
  const row = await env.DB.prepare("SELECT img, title, url FROM share_img WHERE id = ?").bind(mm[1]).first();
  if (!row) return Response.redirect("https://a2osoul-tracker.com/#play", 302);
  if (mm[2]) return new Response(new Uint8Array(row.img), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=2592000, immutable" } });  // D1은 BLOB을 숫자 배열로 돌려줌 → Uint8Array로
  const img = `https://push.a2osoul-tracker.com/s/${mm[1]}.jpg`, t = escH(row.title || "SOUL 놀이터"), to = escH(row.url);
  return new Response(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${t}</title>
<meta property="og:type" content="website"><meta property="og:site_name" content="SOUL Tracker"><meta property="og:title" content="${t}">
<meta property="og:description" content="A2O SOUL 팬 미니게임 · SOUL 놀이터"><meta property="og:image" content="${img}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:url" content="https://push.a2osoul-tracker.com/s/${mm[1]}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${t}"><meta name="twitter:image" content="${img}">
<meta http-equiv="refresh" content="0;url=${to}"></head><body><a href="${to}">SOUL 놀이터로 가기</a><script>location.replace(${JSON.stringify(row.url).replace(/</g, "\\u003c")})</script></body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}

// 내 포카 (구글 로그인한 사람만) — 가진 카드 id 목록을 D1에 저장해 기기끼리 같이 봄. 이메일은 저장 안 함(해시 uid만)
async function myPhotocards(req, env) {
  if (!env.DB) return json(req, { error: "준비 중이에요" }, 503);
  const me = await who(req, env);
  if (!me.uid) return json(req, { error: "login" }, 401);
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS pcs (uid TEXT PRIMARY KEY, data TEXT, at INTEGER)").run();
  if (req.method === "POST") {
    const b = await req.json().catch(() => ({}));
    const ids = [...new Set((Array.isArray(b.ids) ? b.ids : []).filter((x) => typeof x === "string" && x.length <= 160))].slice(0, 3000);
    const at = Date.now();
    await env.DB.prepare("INSERT INTO pcs (uid, data, at) VALUES (?, ?, ?) ON CONFLICT(uid) DO UPDATE SET data = excluded.data, at = excluded.at")
      .bind(me.uid, JSON.stringify(ids), at).run();
    return json(req, { ok: true, n: ids.length, at });
  }
  const r = await env.DB.prepare("SELECT data, at FROM pcs WHERE uid = ?").bind(me.uid).first();
  return json(req, { ids: r ? JSON.parse(r.data) : [], at: r ? r.at : 0 });
}

// ☁️ 기록 동기화 (site/sync.js) — 구글 로그인 + '동기화 켜기'한 기기의 기록(localStorage)을 계정별로 하나 보관.
// 합치기는 사이트가 함(받기 → 합치기 → 올리기). 여기선 그대로 저장만. 크기 제한 300KB.
async function syncStore(req, env) {
  if (!env.DB) return json(req, { error: "준비 중이에요" }, 503);
  const me = await who(req, env);
  if (!me.uid) return json(req, { error: "login" }, 401);
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS usync (uid TEXT PRIMARY KEY, data TEXT, at INTEGER)").run();
  if (req.method === "POST") {  // {d, at} 저장 · {del: 1} 지우기 (CORS가 GET·POST만)
    const txt = await req.text();
    if (txt.length > 300000) return json(req, { error: "too big" }, 413);
    let b; try { b = JSON.parse(txt); } catch (_) { return json(req, { error: "bad" }, 400); }
    if (b && b.del) {  // 동기화 끄면서 서버 기록 지우기
      await env.DB.prepare("DELETE FROM usync WHERE uid = ?").bind(me.uid).run();
      return json(req, { ok: true });
    }
    if (!b || typeof b.d !== "object" || typeof b.at !== "object") return json(req, { error: "bad" }, 400);
    const at = Date.now();
    await env.DB.prepare("INSERT INTO usync (uid, data, at) VALUES (?, ?, ?) ON CONFLICT(uid) DO UPDATE SET data = excluded.data, at = excluded.at")
      .bind(me.uid, JSON.stringify({ d: b.d, at: b.at }), at).run();
    return json(req, { ok: true, at });
  }
  const r = await env.DB.prepare("SELECT data, at FROM usync WHERE uid = ?").bind(me.uid).first();
  return json(req, r ? { ...JSON.parse(r.data), saved: r.at } : { d: {}, at: {}, saved: 0 });
}

// 회원 포카 등록 — 구글 로그인한 사람이 사진·버전·판매처·멤버를 올리고, 다른 회원 3명이 '맞아요'를 누르면 확인 완료
// → 포카 워크플로(collector/pc_user.py)가 가져가 같은 카드인지 사진으로 비교한 뒤 사이트에 바로 추가 (토벌수첩 '직접 등록' 참고)
const PC_NEED = 3, PC_NO = 2, PC_DAY = 10;
const b64of = (u8) => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
async function pcSubmissions(req, env, url) {
  if (!env.DB) return json(req, { error: "준비 중이에요" }, 503);
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS pcsub (id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT, version TEXT, label TEXT, member TEXT, type TEXT, data BLOB, at INTEGER, ok INTEGER DEFAULT 0, no INTEGER DEFAULT 0, status TEXT DEFAULT 'wait', done INTEGER DEFAULT 0, result TEXT)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS pcvote (sub INTEGER, uid TEXT, ok INTEGER, PRIMARY KEY (sub, uid))"),
  ]);
  const p = url.pathname;
  if (p === "/pc/subimg") {
    const r = await env.DB.prepare("SELECT type, data, status FROM pcsub WHERE id = ?").bind(Number(url.searchParams.get("id"))).first();
    if (!r || r.status === "no") return new Response("not found", { status: 404, headers: cors(req) });
    return new Response(new Uint8Array(r.data), { headers: { "Content-Type": r.type, "Cache-Control": "public, max-age=86400", ...cors(req) } });
  }
  if (p === "/pc/approved") {  // 수집기만 — 확인 끝났고 아직 안 가져간 것 (사진 포함)
    if (!(await isAdmin(req, env))) return json(req, { error: "forbidden" }, 403);
    const { results } = await env.DB.prepare("SELECT id, version, label, member, type, data FROM pcsub WHERE status = 'ok' AND done = 0 ORDER BY id LIMIT 20").all();
    return json(req, { items: results.map((r) => ({ id: r.id, version: r.version, label: r.label, member: r.member, type: r.type,
      b64: b64of(new Uint8Array(r.data)) })) });
  }
  if (p === "/pc/imported" && req.method === "POST") {  // 수집기만 — 가져간 결과 (added / dup / nocard)
    if (!(await isAdmin(req, env))) return json(req, { error: "forbidden" }, 403);
    const b = await req.json().catch(() => ({}));
    const rs = (Array.isArray(b.items) ? b.items : []).slice(0, 50);
    if (rs.length) await env.DB.batch(rs.map((x) => env.DB.prepare("UPDATE pcsub SET done = 1, result = ? WHERE id = ?").bind(clean(x.result, 80), Number(x.id))));
    return json(req, { ok: true });
  }
  const me = await who(req, env);
  if (p === "/pc/subs") {  // 확인 기다리는 것 + 최근 결과 (사진은 /pc/subimg)
    const { results } = await env.DB.prepare("SELECT id, uid, version, label, member, at, ok, no, status, done, result FROM pcsub WHERE status != 'no' OR at > ? ORDER BY id DESC LIMIT 60")
      .bind(Date.now() - 7 * 864e5).all();
    const mine = me.uid ? new Map((await env.DB.prepare("SELECT sub, ok FROM pcvote WHERE uid = ?").bind(me.uid).all()).results.map((v) => [v.sub, v.ok])) : new Map();
    return json(req, { need: PC_NEED, login: !!me.uid, items: results.filter((r) => !(r.done && r.status === "ok" && r.at < Date.now() - 7 * 864e5)).map((r) => ({
      id: r.id, version: r.version, label: r.label, member: r.member, at: r.at, ok: r.ok, no: r.no, status: r.status, result: r.done ? r.result : "",
      mine: !!me.uid && r.uid === me.uid, voted: mine.has(r.id) ? (mine.get(r.id) ? "ok" : "no") : "" })) });
  }
  if (req.method !== "POST") return json(req, { error: "not found" }, 404);
  if (!me.uid) return json(req, { error: "login" }, 401);
  if (me.banned) return json(req, { error: "지금은 등록할 수 없어요" }, 403);
  const b = await req.json().catch(() => ({}));
  if (p === "/pc/submit") {
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM pcsub WHERE uid = ? AND at > ?").bind(me.uid, Date.now() - 864e5).first("n");
    if (n >= PC_DAY && !me.admin) return json(req, { error: `하루 ${PC_DAY}장까지 등록할 수 있어요` }, 429);
    const version = clean(b.version, 30), label = clean(b.label, 60), member = clean(b.member, 20);
    if (!version || !label || !member || /[_|/\\]/.test(version + label + member)) return json(req, { error: "버전·판매처·멤버를 확인해 주세요" }, 400);
    const m = String(b.image || "").match(/^data:(image\/(jpeg|png|webp));base64,(.+)$/);
    if (!m) return json(req, { error: "사진을 넣어 주세요" }, 400);
    const data = Uint8Array.from(atob(m[3]), (c) => c.charCodeAt(0));
    if (data.length > 900000) return json(req, { error: "사진이 너무 커요" }, 400);
    const r = await env.DB.prepare("INSERT INTO pcsub (uid, version, label, member, type, data, at) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(me.uid, version, label, member, m[1], data, Date.now()).run();
    return json(req, { ok: true, id: r.meta.last_row_id });
  }
  if (p === "/pc/vote") {  // 맞아요(ok) / 아니에요 — 내가 올린 건 못 누름, 한 사람 한 번
    const id = Number(b.id), ok = b.ok ? 1 : 0;
    const s = await env.DB.prepare("SELECT uid, status FROM pcsub WHERE id = ?").bind(id).first();
    if (!s || s.status !== "wait") return json(req, { error: "이미 끝난 등록이에요" }, 400);
    if (s.uid === me.uid && !me.admin) return json(req, { error: "내가 올린 카드는 다른 분들이 확인해요" }, 400);
    const ins = await env.DB.prepare("INSERT OR IGNORE INTO pcvote (sub, uid, ok) VALUES (?, ?, ?)").bind(id, me.uid, ok).run();
    if (!ins.meta.changes) return json(req, { error: "이미 확인했어요" }, 400);
    const c = await env.DB.prepare("SELECT SUM(ok) AS y, COUNT(*) - SUM(ok) AS n FROM pcvote WHERE sub = ?").bind(id).first();
    const st = (me.admin && ok) || c.y >= PC_NEED ? "ok" : (me.admin && !ok) || c.n >= PC_NO ? "no" : "wait";  // 운영자는 한 번에 확정
    await env.DB.prepare("UPDATE pcsub SET ok = ?, no = ?, status = ? WHERE id = ?").bind(c.y, c.n, st, id).run();
    return json(req, { ok: true, status: st, y: c.y, n: c.n });
  }
  if (p === "/pc/withdraw") {  // 내가 올린 것 취소 (확인 끝나기 전) / 운영자는 언제든
    const id = Number(b.id);
    const s = await env.DB.prepare("SELECT uid, status FROM pcsub WHERE id = ?").bind(id).first();
    if (!s || (!me.admin && (s.uid !== me.uid || s.status !== "wait"))) return json(req, { error: "취소할 수 없어요" }, 400);
    await env.DB.prepare("UPDATE pcsub SET status = 'no', done = 1, result = 'withdrawn' WHERE id = ?").bind(id).run();
    return json(req, { ok: true });
  }
  return json(req, { error: "not found" }, 404);
}

async function board(req, env, url) {
  if (!env.DB) return json(req, { error: "게시판 준비 중이에요" }, 503);
  await schema(env);
  const me = await who(req, env);
  const p = url.pathname;
  const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
  const canSee = (b) => BOARDS[b] && (BOARDS[b].anon || me.uid);

  if (p === "/board/me") return json(req, { login: !!me.uid, admin: me.admin, banned: me.banned, boards: Object.keys(BOARDS).filter(canSee) });

  if (p === "/board/list") {
    const b = url.searchParams.get("b");
    const pv = b === "trade" && !me.uid;  // 포카 교환: 로그인 안 했으면 미리보기만
    if (!canSee(b) && !pv) return json(req, { error: "login" }, 401);
    const before = Number(url.searchParams.get("before")) || 9e15;
    const cat = url.searchParams.get("cat"), mem = url.searchParams.get("m");
    const lk = BOARDS[b].likes ? ", (SELECT COUNT(*) FROM post_likes l WHERE l.post = posts.id) AS likes, EXISTS(SELECT 1 FROM post_likes l WHERE l.post = posts.id AND l.who = ?) AS liked" : "";
    const la = BOARDS[b].likes ? [likeKey(me)] : [];
    let q = `SELECT *${lk} FROM posts WHERE board = ? AND id < ?`, args = [...la, b, before];
    if (!me.admin) q += " AND hidden = 0";
    if (cat) { q += " AND cat = ?"; args.push(cat); }
    if (mem) { q += " AND member = ?"; args.push(mem); }
    const pins = before === 9e15 ? (await env.DB.prepare(`SELECT *${lk} FROM posts WHERE board = ? AND pinned = 1 AND hidden = 0 ORDER BY id DESC`).bind(...la, b).all()).results : [];
    const byLikes = BOARDS[b].likes && url.searchParams.get("sort") === "likes";  // 공감순: 위에서 50개 (더 보기 없음)
    const rows = (await env.DB.prepare(q + (byLikes ? " AND pinned = 0 ORDER BY likes DESC, id DESC LIMIT 50" : " AND pinned = 0 ORDER BY id DESC LIMIT 20")).bind(...args).all()).results;
    const out = pv ? preview : pub;
    return json(req, { pins: pins.map(out), posts: rows.map(out), preview: pv });
  }

  if (p === "/board/post" && req.method === "GET") {
    const row = await env.DB.prepare("SELECT *, (SELECT COUNT(*) FROM post_likes l WHERE l.post = posts.id) AS likes, EXISTS(SELECT 1 FROM post_likes l WHERE l.post = posts.id AND l.who = ?) AS liked FROM posts WHERE id = ?")
      .bind(likeKey(me), Number(url.searchParams.get("id"))).first();
    if (!row || !canSee(row.board) || (row.hidden && !me.admin && !(row.held && ((me.uid && row.uid === me.uid) || row.dev === me.dev)))) return json(req, { error: "없는 글이에요" }, 404);
    const cs = (await env.DB.prepare("SELECT * FROM comments WHERE post = ? ORDER BY id").bind(row.id).all()).results;
    const mine = (x) => !!(me.uid && x.uid === me.uid);
    return json(req, { ...pub(row), body: row.body, mine: mine(row), anonPw: !row.uid,
      comments: cs.filter((c) => !c.hidden || me.admin).map((c) => ({ id: c.id, body: c.body, nick: c.nick, login: !!c.uid, at: c.at, hidden: !!c.hidden, mine: mine(c), anonPw: !c.uid })) });
  }

  if (p === "/board/img") {
    const row = await env.DB.prepare("SELECT p.board, p.hidden, i.type, i.data FROM images i JOIN posts p ON p.id = i.post WHERE i.post = ?").bind(Number(url.searchParams.get("id"))).first();
    if (!row || !canSee(row.board) || row.hidden) return new Response("not found", { status: 404, headers: cors(req) });
    return new Response(new Uint8Array(row.data), { headers: { "Content-Type": row.type, "Cache-Control": "private, max-age=86400", ...cors(req) } });
  }

  if (req.method !== "POST") return json(req, { error: "not found" }, 404);
  if (me.banned) return json(req, { error: `신고가 많아 ${new Date(me.banned + 9 * 36e5).toISOString().slice(0, 10)}까지 글을 쓸 수 없어요` }, 403);

  // 하루 글·댓글 수 제한 (같은 IP·기기·계정 기준)
  const day = Date.now() - 864e5;
  const limitOk = async () => {
    const n = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM posts WHERE at > ? AND (dev = ? OR uid = ?)) + (SELECT COUNT(*) FROM comments WHERE at > ? AND (dev = ? OR uid = ?)) AS n")
      .bind(day, me.dev, me.uid || "-", day, me.dev, me.uid || "-").first("n");
    return n < (me.uid ? LIMIT.user : LIMIT.anon) * 2 || me.admin;
  };
  const checkText = (t) => {
    if (PRIVATE.test(t)) return "전화번호·계좌·메신저 아이디 같은 개인정보는 쓸 수 없어요";
    if (!me.uid && LINK.test(t)) return "링크는 구글 로그인 후 넣을 수 있어요";
    return "";
  };

  // 익명은 사람 확인(Turnstile) 통과해야 글·댓글·신고 가능
  if (!me.uid && ["/board/write", "/board/comment", "/board/report"].includes(p) && env.TURNSTILE_SECRET) {
    const fd = new FormData();
    fd.append("secret", env.TURNSTILE_SECRET);
    fd.append("response", String(body.ts || ""));
    const v = await (await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: fd })).json().catch(() => ({}));
    if (!v.success) return json(req, { error: "사람 확인을 다시 해 주세요" }, 400);
  }

  // 공감 💜: 누르면 켜고 다시 누르면 끔 (기기·계정당 하나)
  if (p === "/board/like") {
    const row = await env.DB.prepare("SELECT id, board, hidden FROM posts WHERE id = ?").bind(Number(body.id)).first();
    if (!row || !BOARDS[row.board]?.likes || row.hidden) return json(req, { error: "없는 글이에요" }, 404);
    const k = likeKey(me);
    const had = await env.DB.prepare("SELECT 1 FROM post_likes WHERE post = ? AND who = ?").bind(row.id, k).first();
    if (had) await env.DB.prepare("DELETE FROM post_likes WHERE post = ? AND who = ?").bind(row.id, k).run();
    else await env.DB.prepare("INSERT OR IGNORE INTO post_likes (post, who, at) VALUES (?, ?, ?)").bind(row.id, k, Date.now()).run();
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM post_likes WHERE post = ?").bind(row.id).first("n");
    return json(req, { ok: true, liked: !had, likes: n });
  }

  if (p === "/board/write") {
    const b = body.board;
    if (!BOARDS[b]) return json(req, { error: "게시판을 골라 주세요" }, 400);
    if (!BOARDS[b].anon && !me.uid) return json(req, { error: "login" }, 401);
    const cat = BOARDS[b].cats.includes(body.cat) ? body.cat : BOARDS[b].cats[0];
    const title = clean(body.title, 80), text = clean(body.body, 3000), nick = clean(body.nick, 16) || "익명";
    if (!title || !text) return json(req, { error: "제목과 내용을 써 주세요" }, 400);
    const bad = checkText(title + "\n" + text);
    if (bad) return json(req, { error: bad }, 400);
    if (!me.uid && String(body.pw || "").length < 4) return json(req, { error: "비밀번호를 4자 이상 써 주세요" }, 400);
    if (!(await limitOk())) return json(req, { error: "오늘은 더 쓸 수 없어요 (하루 제한)" }, 429);
    if (BOARDS[b].daily && !me.admin) {  // 게시판별 하루 글 수 (건의함 3개)
      const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM posts WHERE board = ? AND at > ? AND (dev = ? OR uid = ?)").bind(b, day, me.dev, me.uid || "-").first("n");
      if (n >= BOARDS[b].daily) return json(req, { error: `오늘은 더 쓸 수 없어요 (하루 ${BOARDS[b].daily}개)` }, 429);
    }
    const held = BOARDS[b].hold && !me.admin && RISK.test(title + "\n" + text) ? 1 : 0;
    let img = null;
    if (body.image && me.uid) {
      const m = String(body.image).match(/^data:(image\/(jpeg|png|webp));base64,(.+)$/);
      if (!m) return json(req, { error: "사진 형식을 확인해 주세요" }, 400);
      img = { type: m[1], data: Uint8Array.from(atob(m[3]), (c) => c.charCodeAt(0)) };
      if (img.data.length > 700000) return json(req, { error: "사진이 너무 커요" }, 400);
    }
    // 포카 교환: 사이트 포카 id("버전|라벨|멤버") 최대 12장
    const cards = b === "trade" ? [...new Set((Array.isArray(body.cards) ? body.cards : []).filter((x) => typeof x === "string" && x.length <= 160 && x.split("|").length === 3))].slice(0, 12) : [];
    const r = await env.DB.prepare(`INSERT INTO posts (board, cat, member, title, body, nick, pw, uid, ip, dev, img, at, hidden, held, cards) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(b, cat, clean(body.member, 12), title, text, nick, me.uid ? null : await pwHash(env, body.pw), me.uid, null, me.dev, img ? 1 : 0, Date.now(), held, held, cards.length ? JSON.stringify(cards) : null).run();
    const id = r.meta.last_row_id;
    if (img) await env.DB.prepare("INSERT INTO images (post, type, data) VALUES (?, ?, ?)").bind(id, img.type, img.data).run();
    return json(req, { ok: true, id, held: !!held });
  }

  if (p === "/board/comment") {
    const row = await env.DB.prepare("SELECT * FROM posts WHERE id = ? AND hidden = 0").bind(Number(body.post)).first();
    if (!row || !canSee(row.board)) return json(req, { error: "login" }, 401);
    const text = clean(body.body, 1000), nick = clean(body.nick, 16) || "익명";
    if (!text) return json(req, { error: "내용을 써 주세요" }, 400);
    const bad = checkText(text);
    if (bad) return json(req, { error: bad }, 400);
    if (!me.uid && String(body.pw || "").length < 4) return json(req, { error: "비밀번호를 4자 이상 써 주세요" }, 400);
    if (!(await limitOk())) return json(req, { error: "오늘은 더 쓸 수 없어요 (하루 제한)" }, 429);
    await env.DB.batch([
      env.DB.prepare("INSERT INTO comments (post, body, nick, pw, uid, ip, dev, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(row.id, text, nick, me.uid ? null : await pwHash(env, body.pw), me.uid, null, me.dev, Date.now()),
      env.DB.prepare("UPDATE posts SET comments = comments + 1 WHERE id = ?").bind(row.id),
    ]);
    return json(req, { ok: true });
  }

  if (p === "/board/edit") {
    const row = await env.DB.prepare("SELECT * FROM posts WHERE id = ?").bind(Number(body.id)).first();
    if (!row || !(me.admin || (me.uid && row.uid === me.uid))) return json(req, { error: "수정은 구글 로그인한 글쓴이만 할 수 있어요" }, 403);
    const title = clean(body.title, 80), text = clean(body.body, 3000);
    const bad = checkText(title + "\n" + text);
    if (!title || !text || bad) return json(req, { error: bad || "제목과 내용을 써 주세요" }, 400);
    await env.DB.prepare("UPDATE posts SET title = ?, body = ?, edited = ? WHERE id = ?").bind(title, text, Date.now(), row.id).run();
    return json(req, { ok: true });
  }

  if (p === "/board/delete") {
    const isC = !!body.comment, table = isC ? "comments" : "posts";
    const row = await env.DB.prepare(`SELECT * FROM ${table} WHERE id = ?`).bind(Number(isC ? body.comment : body.id)).first();
    if (!row) return json(req, { error: "없는 글이에요" }, 404);
    const ok = me.admin || (me.uid && row.uid === me.uid) || (!row.uid && row.pw && row.pw === (await pwHash(env, String(body.pw || ""))));
    if (!ok) return json(req, { error: "비밀번호가 달라요" }, 403);
    if (isC) await env.DB.batch([env.DB.prepare("DELETE FROM comments WHERE id = ?").bind(row.id), env.DB.prepare("UPDATE posts SET comments = comments - 1 WHERE id = ?").bind(row.post)]);
    else await env.DB.batch([env.DB.prepare("DELETE FROM posts WHERE id = ?").bind(row.id), env.DB.prepare("DELETE FROM comments WHERE post = ?").bind(row.id), env.DB.prepare("DELETE FROM images WHERE post = ?").bind(row.id)]);
    return json(req, { ok: true });
  }

  if (p === "/board/report") {
    const isC = !!body.comment, kind = isC ? "c" : "p", table = isC ? "comments" : "posts";
    const id = Number(isC ? body.comment : body.id);
    const row = await env.DB.prepare(`SELECT * FROM ${table} WHERE id = ?`).bind(id).first();
    if (!row) return json(req, { error: "없는 글이에요" }, 404);
    const reporter = me.uid ? `u:${me.uid}` : `d:${me.dev}`;  // 같은 사람(계정·기기) 신고는 한 번만
    if ([row.uid && `u:${row.uid}`, `d:${row.dev}`].includes(reporter)) return json(req, { error: "내 글은 신고할 수 없어요" }, 400);
    const r = await env.DB.prepare("INSERT OR IGNORE INTO reports (kind, target, who, at) VALUES (?, ?, ?, ?)").bind(kind, id, reporter, Date.now()).run();
    if (!r.meta.changes) return json(req, { ok: true, already: true });
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM reports WHERE kind = ? AND target = ?").bind(kind, id).first("n");
    await env.DB.prepare(`UPDATE ${table} SET reports = ? ${n >= 3 ? ", hidden = 1" : ""} WHERE id = ?`).bind(n, id).run();
    if (n >= 3) await banAuthor(env, row, `신고 3회 (${kind}${id})`);
    return json(req, { ok: true, hidden: n >= 3 });
  }

  if (p === "/board/admin") {
    if (!me.admin) return json(req, { error: "forbidden" }, 403);
    const id = Number(body.id), table = body.comment ? "comments" : "posts";
    const row = id ? await env.DB.prepare(`SELECT * FROM ${table} WHERE id = ?`).bind(id).first() : null;
    if (body.action === "pin" || body.action === "unpin") await env.DB.prepare("UPDATE posts SET pinned = ? WHERE id = ?").bind(body.action === "pin" ? 1 : 0, id).run();
    else if (body.action === "hide" || body.action === "show") await env.DB.prepare(`UPDATE ${table} SET hidden = ?${table === "posts" ? ", held = 0" : ""} WHERE id = ?`).bind(body.action === "hide" ? 1 : 0, id).run();
    else if (body.action === "ban" && row) await banAuthor(env, row, "관리자");
    else if (body.action === "unban" && row) {
      const keys = [row.uid && `u:${row.uid}`, `d:${row.dev}`].filter(Boolean);
      await env.DB.prepare(`DELETE FROM bans WHERE key IN (${keys.map(() => "?").join(",")})`).bind(...keys).run();
    } else return json(req, { error: "unknown action" }, 400);
    return json(req, { ok: true });
  }
  return json(req, { error: "not found" }, 404);
}

// ---------- 팬 추천 맛집 (menu.html) — 구글 로그인한 사람만 등록, 신고 3번이면 숨김 + 등록한 사람 30일 차단 ----------
// '멤버 방문' 표시는 공식 출처 링크가 있고 관리자가 확인(verify)한 것만. 멤버 목격·실시간 위치 제보는 받지 않음
const FOOD_MAP = /^https:\/\/(naver\.me|(m\.)?map\.naver\.com|maps\.app\.goo\.gl|goo\.gl\/maps|(www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+)\//i;
const FOOD_SRC = /^https:\/\/((www\.|m\.)?(x|twitter|instagram|youtube)\.com|youtu\.be|weverse\.io)\//i;
const foodPub = (r, me) => ({ id: r.id, name: r.name, area: r.area, scope: r.scope, menu: r.menu, kind: r.kind || "", addr: r.addr || "", lat: r.lat ?? null, lng: r.lng ?? null, map: r.map, note: r.note,
  visit: r.verified ? r.visit_src : "", visitPending: !!(r.visit_src && !r.verified && me.admin), at: r.at, hidden: !!r.hidden,
  mine: !!(me.uid && r.uid === me.uid), likes: r.likes || 0, liked: !!r.liked });
const likeKey = (me) => (me.uid ? `u:${me.uid}` : `d:${me.dev}`);  // '가봤어요'는 로그인 없이 기기당 하나
// 맛집 등록 폼의 가게 검색 — 국내: 카카오 로컬·네이버(API HUB) 지역 검색, 해외: 구글 Places Text Search(Pro) (키는 워커 Secret, 없는 건 건너뜀)
// 사용자가 고른 한 곳만 폼에 채워지고 등록됨 — 검색 결과를 따로 쌓아 두지 않음
// 지도 업종 → 음식 종류 (한식·중식·일식…)
function foodKind(path, food) {
  const p = String(path || "");
  for (const [k, re] of [["jp", /일식|일본|초밥|스시|돈가스|돈까스|라멘|우동|소바|이자카야|덮밥|오마카세/], ["cn", /중식|중국|중화|마라|양꼬치|딤섬/],
    ["sea", /아시아|베트남|태국|인도|동남아|쌀국수|필리핀|인도네시아/], ["snack", /분식|떡볶이|김밥/],
    ["west", /양식|이탈리|프랑스|멕시|스페인|패스트푸드|햄버거|버거|피자|스테이크|브런치|파스타|치킨/],
    ["kr", /한식|한정식|국밥|고기|육류|찌개|백반|냉면|해물|족발|보쌈|곱창|삼겹|갈비|국수|칼국수|해장국|감자탕/]]) if (re.test(p)) return k;
  return food ? "etc" : "";
}
const GKIND = { korean_restaurant: "kr", chinese_restaurant: "cn", japanese_restaurant: "jp", sushi_restaurant: "jp", ramen_restaurant: "jp",
  italian_restaurant: "west", pizza_restaurant: "west", american_restaurant: "west", french_restaurant: "west", steak_house: "west", hamburger_restaurant: "west",
  mexican_restaurant: "west", spanish_restaurant: "west", fast_food_restaurant: "west", brunch_restaurant: "west",
  thai_restaurant: "sea", vietnamese_restaurant: "sea", indonesian_restaurant: "sea", indian_restaurant: "sea", asian_restaurant: "sea" };
// 네이버 지역 검색 좌표: mapx·mapy = 경도·위도 × 10^7 (WGS84)
const nvXY = (d) => { const x = Number(d.mapx), y = Number(d.mapy); return x && y ? { lat: y > 1e3 ? y / 1e7 : y, lng: x > 1e3 ? x / 1e7 : x } : { lat: null, lng: null }; };
const okLL = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && (lat || lng) ? [lat, lng] : [null, null];
// ── Google Search Console 검색어 (서비스 계정 키는 시크릿 GSC_KEY, 결과는 KV _gsc에만 — 운영자 화면에서만 보임)
const GSC_SITE = "https://a2osoul-tracker.com/";
const b64uStr = (str) => b64url(new TextEncoder().encode(str));
// 방법 ①(기본): 운영자 구글 계정으로 한 번 연결(OAuth) → refresh token을 KV _gsc_rt에 — 변수 GSC_CLIENT_ID · 비밀 GSC_CLIENT_SECRET
//   콜백 https://push.a2osoul-tracker.com/tweet/gsc_callback (조직 정책으로 서비스 계정 키를 못 만들 때)
// 방법 ②: 서비스 계정 키 JSON을 비밀 GSC_KEY로
const gscOn = (env) => !!(env.GSC_KEY || env.GSC_CLIENT_ID);
// 알림 구독 변화 기록 (KST 날짜별): add 새 구독 · del 직접 해지 · gone 만료돼 정리 · chg 주제 바꿈
async function subEvent(env, kind, n = 1, detail = null, src = "") {
  const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const ev = (await env.SUBS.get("_subev", "json")) || {};
  const t = (ev[day] ||= {});
  t[kind] = (t[kind] || 0) + n;
  if (detail && detail.length) t[`${kind}_d`] = [...(t[`${kind}_d`] || []), ...detail].slice(-50);
  if (src) { const m = (t[`${kind}_src`] ||= {}); m[src] = (m[src] || 0) + n; }  // 어떤 안내를 보고 구독했나
  for (const k of Object.keys(ev).sort().slice(0, -60)) delete ev[k];
  await env.SUBS.put("_subev", JSON.stringify(ev));
}
async function gscConnectUrl(env, origin) {
  const state = b64url(crypto.getRandomValues(new Uint8Array(16)));
  await env.SUBS.put(`_gscst:${state}`, "1", { expirationTtl: 900 });
  return "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({ client_id: env.GSC_CLIENT_ID, redirect_uri: `${origin}/tweet/gsc_callback`, response_type: "code",
    scope: "https://www.googleapis.com/auth/webmasters.readonly", access_type: "offline", prompt: "consent", state });
}
async function gscCallback(env, url) {
  const back = (m) => Response.redirect(`https://a2osoul-tracker.com/tweet.html?x=${encodeURIComponent(m)}`, 302);
  if (url.searchParams.get("error")) return back("구글 검색 연결을 취소했어요");
  const state = url.searchParams.get("state") || "", code = url.searchParams.get("code") || "";
  if (!code || !(await env.SUBS.get(`_gscst:${state}`))) return back("연결 시간이 지났어요. 다시 눌러 주세요");
  await env.SUBS.delete(`_gscst:${state}`);
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: env.GSC_CLIENT_ID, client_secret: env.GSC_CLIENT_SECRET || "", redirect_uri: `${url.origin}/tweet/gsc_callback`, grant_type: "authorization_code" }) });
  const j = await r.json().catch(() => ({}));
  if (!j.refresh_token) return back(`구글 검색 연결 실패 (${(j.error_description || j.error || r.status + "").toString().slice(0, 100)})`);
  await env.SUBS.put("_gsc_rt", j.refresh_token);
  if (j.access_token) await env.SUBS.put("_gsc_tok", j.access_token, { expirationTtl: 3000 });
  await env.SUBS.delete("_gsc");
  return back("구글 검색 연결됐어요");
}
async function gscToken(env) {
  const cached = await env.SUBS.get("_gsc_tok");
  if (cached) return cached;
  if (!env.GSC_KEY) {
    const rt = await env.SUBS.get("_gsc_rt");
    if (!rt) throw new Error("need_connect");
    const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: env.GSC_CLIENT_ID, client_secret: env.GSC_CLIENT_SECRET || "", refresh_token: rt, grant_type: "refresh_token" }) });
    const j = await r.json().catch(() => ({}));
    if (!j.access_token) { if (j.error === "invalid_grant") await env.SUBS.delete("_gsc_rt"); throw new Error(j.error === "invalid_grant" ? "need_connect" : "GSC 토큰: " + (j.error_description || j.error || r.status)); }
    await env.SUBS.put("_gsc_tok", j.access_token, { expirationTtl: 3000 });
    return j.access_token;
  }
  const key = JSON.parse(env.GSC_KEY);
  const now = Math.floor(Date.now() / 1000);
  const head = b64uStr(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64uStr(JSON.stringify({ iss: key.client_email, scope: "https://www.googleapis.com/auth/webmasters.readonly", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const pem = key.private_key.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const ck = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", ck, new TextEncoder().encode(head + "." + claim));
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=" + encodeURIComponent("urn:ietf:params:oauth:grant-type:jwt-bearer") + "&assertion=" + head + "." + claim + "." + b64url(sig) });
  const j = await r.json();
  if (!j.access_token) throw new Error("GSC 토큰: " + (j.error_description || j.error || r.status));
  await env.SUBS.put("_gsc_tok", j.access_token, { expirationTtl: 3000 });
  return j.access_token;
}
async function gscRefresh(env) {
  if (!gscOn(env)) return null;
  try {
    const tok = await gscToken(env);
    const ymd = (d) => new Date(Date.now() + 9 * 3600e3 - d * 864e5).toISOString().slice(0, 10);
    const q = (body) => fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(GSC_SITE)}/searchAnalytics/query`, {
      method: "POST", headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
    const [qs, ds, q7] = await Promise.all([
      q({ startDate: ymd(28), endDate: ymd(0), dimensions: ["query"], rowLimit: 100, dataState: "all" }),
      q({ startDate: ymd(28), endDate: ymd(0), dimensions: ["date"], rowLimit: 40, dataState: "all" }),
      q({ startDate: ymd(7), endDate: ymd(0), dimensions: ["query"], rowLimit: 100, dataState: "all" })]);
    if (qs.error) throw new Error(qs.error.message);
    const row = (r) => ({ q: r.keys[0], c: r.clicks, i: r.impressions, p: Math.round(r.position * 10) / 10 });
    const out = { at: Date.now(), from: ymd(28), to: ymd(0), queries: (qs.rows || []).map(row), week: (q7.rows || []).map(row),
      days: (ds.rows || []).map((r) => ({ d: r.keys[0], c: r.clicks, i: r.impressions })) };
    await env.SUBS.put("_gsc", JSON.stringify(out));
    return out;
  } catch (e) {
    const m = String(e.message || e);
    const out = m === "need_connect" ? { at: 0, need: "connect" } : { at: Date.now(), error: m.slice(0, 200) };
    await env.SUBS.put("_gsc", JSON.stringify(out));
    return out;
  }
}
async function foodSearch(env, q, scope, lang) {
  const strip = (t) => String(t || "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim();
  const area2 = (a) => String(a || "").split(" ").slice(0, 2).join(" ");
  const out = [];
  if (scope === "kr") {
    const [kk, nv] = await Promise.all([
      env.KAKAO_REST_KEY ? fetch("https://dapi.kakao.com/v2/local/search/keyword.json?size=8&query=" + encodeURIComponent(q), { headers: { Authorization: "KakaoAK " + env.KAKAO_REST_KEY } }).then((r) => r.json()).catch(() => null) : null,
      // 네이버 지역 검색: 2026-07 이후 신규 발급은 NAVER API HUB (헤더·주소가 개발자센터와 다름)
      env.NAVER_HUB_KEY_ID ? fetch("https://naverapihub.apigw.ntruss.com/search/v1/local?display=5&query=" + encodeURIComponent(q), { headers: { "X-NCP-APIGW-API-KEY-ID": env.NAVER_HUB_KEY_ID, "X-NCP-APIGW-API-KEY": env.NAVER_HUB_KEY || "" } }).then((r) => r.json()).catch(() => null) : null,
    ]);
    for (const d of kk?.documents || []) {
      const addr = d.road_address_name || d.address_name;
      out.push({ name: d.place_name, addr, area: area2(addr), cat: String(d.category_name || "").split(" > ").pop(), food: /^(음식점|카페)/.test(d.category_name || ""), kind: foodKind(d.category_name, /^(음식점|카페)/.test(d.category_name || "")), map: "https://map.naver.com/p/search/" + encodeURIComponent(d.place_name + " " + addr), src: "kakao", lat: Number(d.y) || null, lng: Number(d.x) || null });  // 지도 링크는 네이버 지도로 통일
    }
    const key = (n, a) => strip(n).replace(/\s/g, "") + "|" + area2(a);
    const seen = new Set(out.map((x) => key(x.name, x.addr)));
    for (const d of nv?.items || []) {
      const name = strip(d.title), addr = d.roadAddress || d.address;
      if (seen.has(key(name, addr))) continue;
      out.push({ name, addr, area: area2(addr), cat: String(d.category || "").split(">").pop(), food: /^(음식점|카페|술집|베이커리|한식|중식|일식|양식|분식)/.test(d.category || ""), kind: foodKind(d.category, /^(음식점|카페|술집|베이커리|한식|중식|일식|양식|분식|아시아)/.test(d.category || "")), map: "https://map.naver.com/p/search/" + encodeURIComponent(name + " " + addr), src: "naver", ...nvXY(d) });
    }
  } else if (env.GOOGLE_PLACES_KEY) {
    const r = await fetch("https://places.googleapis.com/v1/places:searchText", { method: "POST",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": env.GOOGLE_PLACES_KEY, "X-Goog-FieldMask": "places.displayName,places.formattedAddress,places.googleMapsUri,places.primaryType,places.location" },
      body: JSON.stringify({ textQuery: q, pageSize: 8, languageCode: lang }) }).then((x) => x.json()).catch(() => null);
    for (const d of r?.places || []) {
      const parts = String(d.formattedAddress || "").split(",").map((x) => x.trim()).filter(Boolean);
      out.push({ name: d.displayName?.text || "", addr: d.formattedAddress || "", area: parts.slice(-2).join(", "), cat: "", kind: GKIND[d.primaryType] || (/restaurant|cafe|bakery|bar|food/.test(d.primaryType || "") ? "etc" : ""), map: d.googleMapsUri, src: "google", lat: d.location?.latitude ?? null, lng: d.location?.longitude ?? null });
    }
  }
  return out.filter((x) => x.name && FOOD_MAP.test(x.map || "")).slice(0, 10);
}
// 지도 공유 링크(naver.me·kko.to·maps.app.goo.gl 등) → 가게 이름·지역
// 짧은 링크는 리다이렉트를 따라가고, 이름은 주소(구글) 또는 페이지 og:title(네이버·카카오)에서 읽은 뒤 장소 검색으로 지역을 찾음
// 지도 페이지 제목이 서비스 이름뿐이면(네이버 플레이스 등) 가게 이름이 아님
const GENERIC = /^(네이버\s*(플레이스|지도|맵)?|NAVER(\s*(Map|Place))?|카카오\s*맵|Kakao\s*Map|Google\s*Maps?|지도)$/i;
const sameName = (a, b) => { const n = (x) => String(x || "").toLowerCase().replace(/[\s·.,()\-]/g, ""); const x = n(a), y = n(b); return !!x && !!y && (x.includes(y) || y.includes(x)); };
async function foodResolve(env, link, lang, hint) {
  if (!FOOD_MAP.test(link)) return { error: "map" };
  const UA = { "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1", "Accept-Language": "ko-KR,ko;q=0.9" };
  let u = link;
  for (let i = 0; i < 6; i++) {
    const r = await fetch(u, { redirect: "manual", headers: UA }).catch(() => null);
    const loc = r && r.status >= 300 && r.status < 400 ? r.headers.get("location") : null;
    if (!loc) break;
    u = new URL(loc, u).toString();
  }
  let name = "", scope = "kr", addr0 = "";
  const og = async (page, pre) => {
    const html = pre != null ? pre : await fetch(page, { headers: UA }).then((r) => r.text()).catch(() => "");
    const d = html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)/i);
    if (d && /[시도군구]\s/.test(d[1])) addr0 = d[1].replace(/&amp;/g, "&").replace(/\s*\([^)]*\)\s*$/, "").trim();  // 설명이 주소면 사용
    for (const re of [/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)/i, /<title>([^<]+)/i]) {
      const m = html.match(re);
      const v = m ? m[1].replace(/&amp;/g, "&").replace(/\s*[:|\-]\s*(네이버.*|NAVER.*|카카오맵.*|Kakao.*)$/i, "").trim() : "";
      if (v && !GENERIC.test(v)) return v;
    }
    return "";
  };
  const g = u.match(/google\.[a-z.]+\/maps\/place\/([^/@?]+)/i);
  // 구글 링크는 가게 이름이 두 번 인코딩돼 오기도 함(%25EC…) → 바뀌지 않을 때까지 풀기
  const dec = (x) => { let v = String(x || ""); for (let i = 0; i < 3 && /%[0-9a-f]{2}/i.test(v); i++) { try { v = decodeURIComponent(v); } catch (_) { break; } } return v; };
  if (g) { name = dec(g[1].replace(/\+/g, " ")).replace(/\+/g, " ").trim(); scope = /대한민국|South Korea|Korea/i.test(dec(u)) || /[가-힣]/.test(name) ? "kr" : "global"; }
  else if (/naver\.com/i.test(u)) {
    const id = (u.match(/place\/(\d+)/) || u.match(/[?&]pinId=(\d+)/) || [])[1];
    if (id) for (const k of ["restaurant", "place"]) { name = await og(`https://m.place.naver.com/${k}/${id}/home`); if (name) break; }
  }
  // 앱 '공유'로 붙여 넣은 글에 가게 이름이 있으면 그걸 우선
  const h0 = String(hint || "").trim();
  if (h0 && !GENERIC.test(h0)) name = h0;
  if (!name || GENERIC.test(name)) return { map: link };
  const hits = await foodSearch(env, name, scope, lang).catch(() => []);
  // 이름이 같은 가게 중 주소까지 맞는 곳 우선 (지점 구분), 이름이 다르면 지역·업종 안 채움
  const sameAddr = (a) => addr0 && a && addr0.replace(/\s/g, "").startsWith(String(a).replace(/\s/g, "").slice(0, 12));
  const gu = (a) => String(a || "").split(" ").slice(0, 2).join(" ");
  const h = hits.find((x) => sameName(x.name, name) && sameAddr(x.addr)) || hits.find((x) => sameName(x.name, name) && (!addr0 || gu(x.addr) === gu(addr0)));
  const addr = addr0 || (h ? h.addr : "");
  if (g && h && /대한민국|South Korea|Korea/i.test(h.addr || "")) scope = "kr";
  return { map: link, name, area: addr ? addr.split(" ").slice(0, 2).join(" ") : "", addr, cat: h ? h.cat : "", kind: h ? h.kind || "" : "", lat: h ? h.lat : null, lng: h ? h.lng : null, scope };
}
async function food(req, env, url) {
  if (!env.DB) return json(req, { error: "준비 중이에요" }, 503);
  await schema(env);
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS food (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, area TEXT, scope TEXT, menu TEXT, map TEXT, note TEXT,
    visit_src TEXT, verified INTEGER DEFAULT 0, uid TEXT, dev TEXT, hidden INTEGER DEFAULT 0, reports INTEGER DEFAULT 0, at INTEGER)`).run();
  await env.DB.prepare("ALTER TABLE food ADD COLUMN kind TEXT").run().catch(() => {});  // 음식 종류(한식·중식…) — 이미 있으면 무시
  await env.DB.prepare("ALTER TABLE food ADD COLUMN addr TEXT").run().catch(() => {});  // 전체 주소
  await env.DB.prepare("ALTER TABLE food ADD COLUMN lat REAL").run().catch(() => {});  // 지도 핀 좌표
  await env.DB.prepare("ALTER TABLE food ADD COLUMN lng REAL").run().catch(() => {});
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS food_likes (fid INTEGER, who TEXT, at INTEGER, PRIMARY KEY (fid, who))").run();  // 가봤어요 👍
  const me = await who(req, env);
  const p = url.pathname;
  if (p === "/food/list") {
    const menu = clean(url.searchParams.get("menu"), 30);
    let q = "SELECT f.*, (SELECT COUNT(*) FROM food_likes l WHERE l.fid = f.id) AS likes, EXISTS(SELECT 1 FROM food_likes l WHERE l.fid = f.id AND l.who = ?) AS liked FROM food f WHERE 1=1", args = [likeKey(me)];
    if (!me.admin) q += " AND f.hidden = 0";
    if (menu) { q += " AND f.menu = ?"; args.push(menu); }
    const rows = (await env.DB.prepare(q + " ORDER BY f.id DESC LIMIT 200").bind(...args).all()).results;
    // FOOD_BLOCK_V1 (12/24): by = 작성자 구분값(되돌릴 수 없는 짧은 해시) — 화면에서 '이 사람 글 안 보기'에만 씀
    const by = new Map();
    for (const u of new Set(rows.map((r) => r.uid || r.dev).filter(Boolean))) by.set(u, (await sha((env.BOARD_SALT || "a2o") + "by:" + u)).slice(0, 12));
    return json(req, { login: !!me.uid, admin: me.admin, banned: me.banned, items: rows.map((r) => ({ ...foodPub(r, me), by: by.get(r.uid || r.dev) || "" })) });
  }
  // 가봤어요 👍: 누르면 켜고 다시 누르면 끔
  if (p === "/food/like" && req.method === "POST") {
    if (me.banned) return json(req, { error: "banned" }, 403);
    const b = await req.json().catch(() => ({}));
    const id = Number(b.id) || 0;
    if (!id || !(await env.DB.prepare("SELECT 1 FROM food WHERE id = ? AND hidden = 0").bind(id).first())) return json(req, { error: "없는 맛집이에요" }, 404);
    const k = likeKey(me);
    const had = await env.DB.prepare("SELECT 1 FROM food_likes WHERE fid = ? AND who = ?").bind(id, k).first();
    if (had) await env.DB.prepare("DELETE FROM food_likes WHERE fid = ? AND who = ?").bind(id, k).run();
    else await env.DB.prepare("INSERT OR IGNORE INTO food_likes (fid, who, at) VALUES (?, ?, ?)").bind(id, k, Date.now()).run();
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM food_likes WHERE fid = ?").bind(id).first("n");
    return json(req, { likes: n, liked: !had });
  }
  // 멤버 메뉴 기록 제보: 로그인 없이 기기당 하루 3개 → 운영자 확인 뒤에만 공개
  if (p.startsWith("/food/tip")) {
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS menu_tips (id INTEGER PRIMARY KEY AUTOINCREMENT, day TEXT, who TEXT, menu TEXT, kind TEXT, src TEXT,
      dev TEXT, uid TEXT, status TEXT DEFAULT 'pending', at INTEGER)`).run();
    const tb = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const pubTip = (r) => ({ id: r.id, date: r.day, who: r.who, menu: r.menu, kind: r.kind, src: r.src, status: r.status });
    if (p === "/food/tips") {
      const ok = (await env.DB.prepare("SELECT * FROM menu_tips WHERE status = 'ok' ORDER BY day DESC, id DESC LIMIT 300").all()).results.map(pubTip);
      const pending = me.admin ? (await env.DB.prepare("SELECT * FROM menu_tips WHERE status = 'pending' ORDER BY id DESC LIMIT 50").all()).results.map(pubTip) : [];
      return json(req, { items: ok, pending, admin: me.admin });
    }
    if (p === "/food/tip" && req.method === "POST") {
      if (me.banned) return json(req, { error: "banned" }, 403);
      const day = clean(tb.date, 10), who = clean(tb.who, 20), menu = clean(tb.menu, 30), src = clean(tb.src, 300);
      const kind = tb.kind === "pick" ? "pick" : "ate";
      const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > today || day < "2025-01-01") return json(req, { error: "날짜를 확인해 주세요" }, 400);
      if (!who || !menu) return json(req, { error: "멤버와 메뉴를 적어 주세요" }, 400);
      if (!/^https:\/\/[^\s]+$/.test(src)) return json(req, { error: "출처 링크(https://…)를 넣어 주세요" }, 400);
      const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM menu_tips WHERE dev = ? AND at > ?").bind(me.dev, Date.now() - 864e5).first("n");
      if (n >= 3) return json(req, { error: "제보는 하루 3개까지예요" }, 429);
      await env.DB.prepare("INSERT INTO menu_tips (day, who, menu, kind, src, dev, uid, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(day, who, menu, kind, src, me.dev, me.uid, Date.now()).run();
      return json(req, { ok: true });
    }
    if (p === "/food/tipadmin" && req.method === "POST") {
      if (!me.admin) return json(req, { error: "forbidden" }, 403);
      const st = { ok: "ok", hide: "hidden" }[tb.action];
      if (st) await env.DB.prepare("UPDATE menu_tips SET status = ? WHERE id = ?").bind(st, Number(tb.id) || 0).run();
      else if (tb.action === "del") await env.DB.prepare("DELETE FROM menu_tips WHERE id = ?").bind(Number(tb.id) || 0).run();
      else return json(req, { error: "unknown action" }, 400);
      return json(req, { ok: true });
    }
    return json(req, { error: "not found" }, 404);
  }
  // 월간 결산: 한 달 동안 팬 픽 TOP 5 (m=YYYY-MM, 없으면 이번 달 KST)
  if (p === "/food/month") {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS food_picks (day TEXT, menu TEXT, dev TEXT, PRIMARY KEY (day, dev, menu))").run();
    let m = clean(url.searchParams.get("m"), 7);
    if (!/^\d{4}-\d{2}$/.test(m)) m = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 7);
    const top = (await env.DB.prepare("SELECT menu, COUNT(*) AS n FROM food_picks WHERE day LIKE ? GROUP BY menu ORDER BY n DESC, menu LIMIT 5").bind(m + "-%").all()).results;
    const tot = await env.DB.prepare("SELECT COUNT(*) AS n, COUNT(DISTINCT dev) AS people FROM food_picks WHERE day LIKE ?").bind(m + "-%").first();
    return json(req, { month: m, top, total: tot.n || 0, people: tot.people || 0 });
  }
  // 오늘의 팬 픽: 로그인 없이, 기기당 하루 5개 (KST 날짜)
  const kday = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
  if (p === "/food/picks") {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS food_picks (day TEXT, menu TEXT, dev TEXT, PRIMARY KEY (day, dev, menu))").run();
    const rows = (await env.DB.prepare("SELECT menu, COUNT(*) AS n FROM food_picks WHERE day = ? GROUP BY menu ORDER BY n DESC, menu LIMIT 10").bind(kday).all()).results;
    const mine = me.dev ? (await env.DB.prepare("SELECT menu FROM food_picks WHERE day = ? AND dev = ?").bind(kday, me.dev).all()).results.map((r) => r.menu) : [];
    return json(req, { day: kday, top: rows, mine });
  }
  if (p === "/food/resolve") {
    if (!me.uid) return json(req, { error: "login" }, 401);
    return json(req, await foodResolve(env, clean(url.searchParams.get("url"), 300), url.searchParams.get("lang") || "ko", clean(url.searchParams.get("name"), 40)));
  }
  if (p === "/food/search") {
    if (!me.uid) return json(req, { error: "login" }, 401);  // 검색 한도 보호: 로그인한 사람만
    const q = clean(url.searchParams.get("q"), 40);
    if (!q) return json(req, { items: [] });
    return json(req, { items: await foodSearch(env, q, url.searchParams.get("scope") === "global" ? "global" : "kr", url.searchParams.get("lang") || "ko") });
  }
  if (req.method !== "POST") return json(req, { error: "not found" }, 404);
  const body = await req.json().catch(() => ({}));
  if (p === "/food/pick") {
    const menu = clean(body.menu, 30);
    if (!menu || !me.dev || !/^[가-힣A-Za-z0-9 +·&-]+$/.test(menu)) return json(req, { error: "bad menu" }, 400);
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS food_picks (day TEXT, menu TEXT, dev TEXT, PRIMARY KEY (day, dev, menu))").run();
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM food_picks WHERE day = ? AND dev = ?").bind(kday, me.dev).first("n");
    if (n >= 5) return json(req, { error: "limit" }, 429);
    await env.DB.prepare("INSERT OR IGNORE INTO food_picks (day, menu, dev) VALUES (?, ?, ?)").bind(kday, menu, me.dev).run();
    return json(req, { ok: true });
  }
  if (!me.uid) return json(req, { error: "login" }, 401);
  if (me.banned) return json(req, { error: `신고가 많아 ${new Date(me.banned + 9 * 36e5).toISOString().slice(0, 10)}까지 등록할 수 없어요` }, 403);

  if (p === "/food/add") {
    const name = clean(body.name, 40), area = clean(body.area, 30), menu = clean(body.menu, 30), note = clean(body.note, 120);
    const addr = clean(body.addr, 100) || null;
    const [lat, lng] = okLL(Number(body.lat), Number(body.lng));
    const kind = ["kr", "cn", "jp", "west", "snack", "sea", "etc"].includes(body.kind) ? body.kind : null;
    const scope = body.scope === "global" ? "global" : "kr";
    const map = clean(body.map, 300), src = clean(body.visit_src, 300);
    if (!name || !area || !menu) return json(req, { error: "가게 이름·지역·메뉴를 써 주세요" }, 400);
    if (!FOOD_MAP.test(map)) return json(req, { error: "지도 링크는 네이버 지도(국내)·구글 지도(해외) 주소만 넣을 수 있어요" }, 400);
    if (src && !FOOD_SRC.test(src)) return json(req, { error: "멤버 방문 출처는 공식 X·인스타·유튜브·위버스 링크만 넣을 수 있어요" }, 400);
    if (PRIVATE.test(name + "\n" + area + "\n" + note)) return json(req, { error: "전화번호·계좌·메신저 아이디 같은 개인정보는 쓸 수 없어요" }, 400);
    if (LINK.test(name + area + note)) return json(req, { error: "링크는 지도 링크 칸에만 넣어 주세요" }, 400);
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM food WHERE at > ? AND (uid = ? OR dev = ?)").bind(Date.now() - 864e5, me.uid, me.dev).first("n");
    if (n >= 10 && !me.admin) return json(req, { error: "오늘은 더 등록할 수 없어요 (하루 10곳)" }, 429);
    const r = await env.DB.prepare("INSERT INTO food (name, area, addr, lat, lng, scope, menu, kind, map, note, visit_src, uid, dev, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(name, area, addr, lat, lng, scope, menu, kind, map, note, src || null, me.uid, me.dev, Date.now()).run();
    return json(req, { ok: true, id: r.meta.last_row_id });
  }
  // 관리자: 위치(좌표)·주소·종류 없는 예전 맛집을 장소 검색으로 채움 (한 번에 20곳)
  if (p === "/food/geo") {
    if (!me.admin) return json(req, { error: "forbidden" }, 403);
    const rows = (await env.DB.prepare("SELECT * FROM food WHERE lat IS NULL ORDER BY id DESC LIMIT 20").all()).results;
    let filled = 0;
    for (const r of rows) {
      const hits = await foodSearch(env, `${r.name} ${r.addr || r.area || ""}`.trim(), r.scope, "ko").catch(() => []);
      const h = hits.find((x) => sameName(x.name, r.name) && x.lat != null) || (await foodSearch(env, r.name, r.scope, "ko").catch(() => [])).find((x) => sameName(x.name, r.name) && x.lat != null && (!r.area || String(x.addr || "").startsWith(String(r.area).split(" ")[0])));
      if (!h) continue;
      await env.DB.prepare("UPDATE food SET lat = ?, lng = ?, addr = COALESCE(NULLIF(addr, ''), ?), kind = COALESCE(NULLIF(kind, ''), ?) WHERE id = ?").bind(h.lat, h.lng, h.addr || null, h.kind || null, r.id).run();
      filled++;
    }
    return json(req, { ok: true, checked: rows.length, filled });
  }
  const row = await env.DB.prepare("SELECT * FROM food WHERE id = ?").bind(Number(body.id)).first();
  if (!row) return json(req, { error: "없는 맛집이에요" }, 404);
  if (p === "/food/delete") {
    if (!(me.admin || row.uid === me.uid)) return json(req, { error: "등록한 사람만 지울 수 있어요" }, 403);
    await env.DB.prepare("DELETE FROM food WHERE id = ?").bind(row.id).run();
    return json(req, { ok: true });
  }
  if (p === "/food/report") {
    const reporter = `u:${me.uid}`;
    if (row.uid === me.uid) return json(req, { error: "내가 등록한 곳은 신고할 수 없어요" }, 400);
    const r = await env.DB.prepare("INSERT OR IGNORE INTO reports (kind, target, who, at) VALUES ('f', ?, ?, ?)").bind(row.id, reporter, Date.now()).run();
    if (!r.meta.changes) return json(req, { ok: true, already: true });
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM reports WHERE kind = 'f' AND target = ?").bind(row.id).first("n");
    await env.DB.prepare(`UPDATE food SET reports = ? ${n >= 3 ? ", hidden = 1" : ""} WHERE id = ?`).bind(n, row.id).run();
    if (n >= 3) await banAuthor(env, row, `맛집 신고 3회 (f${row.id})`);
    return json(req, { ok: true, hidden: n >= 3 });
  }
  if (p === "/food/admin") {
    if (!me.admin) return json(req, { error: "forbidden" }, 403);
    const set = { hide: "hidden = 1", show: "hidden = 0", verify: "verified = 1", unverify: "verified = 0" }[body.action];
    if (!set) return json(req, { error: "unknown action" }, 400);
    await env.DB.prepare(`UPDATE food SET ${set} WHERE id = ?`).bind(row.id).run();
    return json(req, { ok: true });
  }
  return json(req, { error: "not found" }, 404);
}

// ---------- X(트위터) 자동 글: 수집기가 초안을 만들고, 관리자가 tweet.html에서 확인 후 올림 ----------
// secrets: TWEET_KEY(관리 비밀번호) · X_API_KEY · X_API_SECRET (+ 올릴 계정은 tweet.html의 'X 계정 연결', 또는 X_ACCESS_TOKEN·X_ACCESS_SECRET)
const sameKey = async (a, b) => typeof a === "string" && !!b && a.length === b.length
  && hex(await crypto.subtle.digest("SHA-256", enc.encode(a))) === hex(await crypto.subtle.digest("SHA-256", enc.encode(b)));
const pct = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());

// OAuth 1.0a 서명 헤더 (extra: oauth_callback·oauth_verifier 등, 본문이 JSON이면 서명에 안 들어감)
async function oauthHeader(env, method, url, { token = "", tokenSecret = "", extra = {}, body = {} } = {}) {
  const o = { oauth_consumer_key: env.X_API_KEY, oauth_nonce: crypto.randomUUID().replace(/-/g, ""), oauth_signature_method: "HMAC-SHA1",
    oauth_timestamp: String(Math.floor(Date.now() / 1000)), oauth_version: "1.0", ...(token ? { oauth_token: token } : {}), ...extra };
  const all = { ...o, ...body };  // 폼 본문 파라미터도 서명에 포함 (헤더엔 안 넣음)
  const params = Object.keys(all).sort().map((k) => `${pct(k)}=${pct(all[k])}`).join("&");
  const base = `${method}&${pct(url)}&${pct(params)}`;
  const key = await crypto.subtle.importKey("raw", enc.encode(`${pct(env.X_API_SECRET)}&${pct(tokenSecret)}`), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  o.oauth_signature = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(base)))));
  return "OAuth " + Object.keys(o).sort().map((k) => `${pct(k)}="${pct(o[k])}"`).join(", ");
}
// 글 올릴 계정: tweet.html에서 'X 계정 연결'로 저장한 계정 → 없으면 Cloudflare 시크릿(X_ACCESS_TOKEN·X_ACCESS_SECRET)
async function xAccount(env) {
  const a = await env.SUBS.get("_twacct", "json");
  if (a && ((a.token && a.secret) || (a.v === 2 && a.refresh))) return a;
  return env.X_ACCESS_TOKEN && env.X_ACCESS_SECRET ? { token: env.X_ACCESS_TOKEN, secret: env.X_ACCESS_SECRET, screen_name: "" } : null;
}

// ---- OAuth 2.0 (PKCE) 연결: OAuth 1.0a 교환이 X 쪽 500으로 막혀서 대신 씀 ----
// 변수 X_CLIENT_ID · 비밀 X_CLIENT_SECRET (X 콘솔 → 앱 → OAuth 2.0 키), 콜백 https://push.a2osoul-tracker.com/tweet/callback2
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const o2Auth = (env) => ({ Authorization: "Basic " + btoa(`${env.X_CLIENT_ID}:${env.X_CLIENT_SECRET || ""}`), "Content-Type": "application/x-www-form-urlencoded" });
async function x2Connect(env, origin) {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(48)));
  const state = b64url(crypto.getRandomValues(new Uint8Array(16)));
  await env.SUBS.put(`_tw2:${state}`, verifier, { expirationTtl: 900 });
  const q = new URLSearchParams({ response_type: "code", client_id: env.X_CLIENT_ID, redirect_uri: `${origin}/tweet/callback2`,
    scope: "tweet.read tweet.write users.read media.write offline.access", state, code_challenge: b64url(await crypto.subtle.digest("SHA-256", enc.encode(verifier))),
    code_challenge_method: "S256" });
  return `https://x.com/i/oauth2/authorize?${q}`;
}
async function x2Save(env, j, screen_name) {
  const acct = { v: 2, access: j.access_token, refresh: j.refresh_token, exp: Date.now() + (Number(j.expires_in) || 7200) * 1000 - 60000, screen_name, at: Date.now() };
  await env.SUBS.put("_twacct", JSON.stringify(acct)); await env.SUBS.delete("_twuid");
  return acct;
}
async function x2Callback(env, url) {
  const back = (m) => Response.redirect(`https://a2osoul-tracker.com/tweet.html?x=${encodeURIComponent(m)}`, 302);
  if (url.searchParams.get("error")) return back("취소했어요");
  const state = url.searchParams.get("state") || "", code = url.searchParams.get("code") || "";
  const verifier = await env.SUBS.get(`_tw2:${state}`);
  if (!verifier || !code) return back("연결 시간이 지났어요. 다시 눌러 주세요");
  await env.SUBS.delete(`_tw2:${state}`);
  const r = await fetch("https://api.x.com/2/oauth2/token", { method: "POST", headers: o2Auth(env),
    body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: `${url.origin}/tweet/callback2`, code_verifier: verifier, client_id: env.X_CLIENT_ID }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) return back(`연결 실패 (OAuth2 ${r.status} ${(j.error_description || j.error || "").slice(0, 120)})`);
  let name = "";
  try { name = ((await (await fetch("https://api.x.com/2/users/me", { headers: { Authorization: `Bearer ${j.access_token}` } })).json()).data || {}).username || ""; } catch (_) {}
  await x2Save(env, j, name);
  return back(`@${name} 연결됐어요`);
}
// OAuth2 토큰은 2시간이면 만료 → 올릴 때 새로 받기 (refresh token은 쓸 때마다 바뀌어서 같이 저장)
// 주의: 이미 쓴 refresh token을 다시 쓰면 X가 연결 자체를 끊어 버림(→ '로그인 만료' 반복). 그래서
//  ① 같은 실행 안에서는 메모리에 둔 최신 토큰을 씀 (사진 올리기 + 글 올리기가 각각 갱신하던 문제)
//  ② 갱신 실패하면 KV에 다른 실행이 저장한 새 토큰이 있는지 보고 그걸로 한 번 더
//  ③ 매분 cron에서 만료 20분 전에 미리 갱신 (올리는 순간 여러 곳이 동시에 갱신하지 않게)
let _acctMem = null;
async function x2Fresh(env, acct, ahead = 0) {
  if (_acctMem && (_acctMem.at || 0) >= (acct.at || 0)) acct = _acctMem;
  if (acct.exp > Date.now() + ahead) return acct;
  const refresh = async (a) => {
    const r = await fetch("https://api.x.com/2/oauth2/token", { method: "POST", headers: o2Auth(env),
      body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: a.refresh, client_id: env.X_CLIENT_ID }) });
    return { r, j: await r.json().catch(() => ({})) };
  };
  let { r, j } = await refresh(acct);
  if (!r.ok || !j.access_token) {
    const cur = await env.SUBS.get("_twacct", { type: "json", cacheTtl: 60 }).catch(() => null);
    if (cur && cur.v === 2 && cur.refresh && cur.refresh !== acct.refresh) {
      if (cur.exp > Date.now() + ahead) return (_acctMem = cur);
      ({ r, j } = await refresh(cur));
    }
  }
  if (!r.ok || !j.access_token) throw new Error(`X 로그인이 만료됐어요 — 'X 계정 연결'을 다시 눌러 주세요 (${r.status} ${(j.error || "").slice(0, 40)})`);
  return (_acctMem = await x2Save(env, j, acct.screen_name));
}

// 사진 올리기 (OAuth 2.0 + media.write 권한) → media id. 실패하면 null (글만 올림)
async function uploadImage(env, acct, imageUrl) {
  try {
    if (acct.v !== 2 || !/^https:\/\/a2osoul-tracker\.com\//.test(imageUrl || "")) return null;
    const img = await fetch(imageUrl);
    if (!img.ok) return null;
    const fd = new FormData();
    fd.append("media", new Blob([await img.arrayBuffer()], { type: img.headers.get("content-type") || "image/jpeg" }), "image.jpg");
    fd.append("media_category", "tweet_image");
    const r = await fetch("https://api.x.com/2/media/upload", { method: "POST", headers: { Authorization: `Bearer ${(await x2Fresh(env, acct)).access}` }, body: fd });
    const j = await r.json().catch(() => ({}));
    return (j.data && (j.data.id || j.data.media_id)) || null;
  } catch (_) { return null; }
}

// X 쓰기 비용 기록 (KST 날짜별 _xstat.days[day].w): post 글 · link 링크 글 · rt 리트윗 · me 내 계정 조회 · media 사진 올리기
//   요금(docs.x.com 12/2026): 글 $0.015 · 링크 글 $0.20 · 리트윗 = User Interaction: Create $0.015 · 사용자 조회 $0.01
async function xWrite(env, kind, n = 1) {
  try {
    const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    const x = (await env.SUBS.get("_xstat", "json")) || { days: {} };
    const t = (x.days[day] ||= { reads: 0, users: 0 });
    t.w = t.w || {}; t.w[kind] = (t.w[kind] || 0) + n;
    await env.SUBS.put("_xstat", JSON.stringify(x));
  } catch (_) { /* 기록 실패는 무시 */ }
}

async function postTweet(env, text, imageUrl) {
  const acct = await xAccount(env);
  if (!acct) throw new Error("연결된 X 계정이 없어요");
  const url = "https://api.x.com/2/tweets";
  const mediaId = imageUrl ? await uploadImage(env, acct, imageUrl) : null;
  const auth = acct.v === 2 ? `Bearer ${(await x2Fresh(env, acct)).access}` : await oauthHeader(env, "POST", url, { token: acct.token, tokenSecret: acct.secret });
  const r = await fetch(url, { method: "POST", headers: { Authorization: auth, "Content-Type": "application/json" },
    body: JSON.stringify(mediaId ? { text, media: { media_ids: [String(mediaId)] } } : { text }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j.detail || j.title || JSON.stringify(j)).slice(0, 200) || String(r.status));
  // X는 https 없이 쓴 주소(youtu.be/… 등)도 링크로 봄
  await xWrite(env, /https?:\/\/|\b[a-z0-9-]+\.(com|net|org|be|kr|co|world|ly|io|me|tv|gl|app)(\/|\b)/i.test(text || "") ? "link" : "post");
  if (mediaId) await xWrite(env, "media");
  return j.data && j.data.id;
}

// 리트윗: 매체 글 초안은 새 글 대신 원문을 그대로 리트윗 (트래커 계정 = 연결된 계정)
async function xAuth(env, acct, method, url) {
  return acct.v === 2 ? `Bearer ${(await x2Fresh(env, acct)).access}` : await oauthHeader(env, method, url, { token: acct.token, tokenSecret: acct.secret });
}
// 사이트 일별 방문자 (Cloudflare Web Analytics) — 시크릿 CF_API_TOKEN(Account Analytics: Read) 필요, 10분 캐시(KV 안 씀)
// Cloudflare Web Analytics 방문·페이지뷰를 KST 날짜별로 (한 번에 400시간까지라 15일씩 나눠 받음)
async function cfVisits(H, acct, fromMs, toMs) {
  const q = `query($a:String!,$f:Time!,$t:Time!){viewer{accounts(filter:{accountTag:$a}){rumPageloadEventsAdaptiveGroups(limit:400,orderBy:[datetimeHour_DESC],filter:{datetime_geq:$f,datetime_lt:$t,requestHost:"a2osoul-tracker.com"}){count sum{visits} dimensions{datetimeHour}}}}}`;
  const by = {};
  for (let f = fromMs; f < toMs; f += 15 * 86400e3) {
    const iso = (ms) => new Date(ms).toISOString().slice(0, 13) + ":00:00Z";
    const r = await (await fetch("https://api.cloudflare.com/client/v4/graphql", { method: "POST", headers: H, body: JSON.stringify({ query: q, variables: { a: acct, f: iso(f), t: iso(Math.min(toMs + 3600e3, f + 15 * 86400e3)) } }) })).json();
    if (r.errors && r.errors.length) { if (f === fromMs && !Object.keys(by).length && toMs - fromMs <= 15 * 86400e3) return { error: String(r.errors[0].message).slice(0, 120) }; continue; }
    const rows = (((r.data || {}).viewer || {}).accounts || [])[0];
    for (const g of (rows && rows.rumPageloadEventsAdaptiveGroups) || []) {
      const d = new Date(Date.parse(g.dimensions.datetimeHour) + 9 * 3600e3).toISOString().slice(0, 10);
      const t = by[d] || (by[d] = { d, v: 0, pv: 0 }); t.v += g.sum.visits; t.pv += g.count;
    }
  }
  return by;
}
// 방문 기록 영구 보관: visits_day(day, v, pv) — 처음 한 번은 Cloudflare가 아직 가진 만큼(사이트 연 날부터) 거슬러 받아 둠
async function visitsKeep(env, days, H, acct) {
  if (!env.DB) return;
  try {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS visits_day (day TEXT PRIMARY KEY, v INTEGER, pv INTEGER)").run();
    let rows = days;
    if (!(await env.SUBS.get("_visits_bf"))) {
      const old = await cfVisits(H, acct, Date.parse("2026-10-01T00:00:00Z"), Date.now() - 14 * 86400e3);
      if (!old.error) { rows = [...Object.values(old), ...days]; await env.SUBS.put("_visits_bf", "1"); }
    }
    const up = env.DB.prepare("INSERT INTO visits_day (day, v, pv) VALUES (?, ?, ?) ON CONFLICT(day) DO UPDATE SET v = excluded.v, pv = excluded.pv");
    for (let i = 0; i < rows.length; i += 50) await env.DB.batch(rows.slice(i, i + 50).map((x) => up.bind(x.d, x.v, x.pv)));
  } catch (e) { console.log("방문 기록 저장 실패", e.message); }
}
async function siteVisits(env) {
  if (!env.CF_API_TOKEN) return null;
  const ck = new Request("https://push.a2osoul-tracker.com/_cache/visits-10m");
  const hit = await caches.default.match(ck);
  if (hit) return hit.json();
  const H = { Authorization: `Bearer ${env.CF_API_TOKEN}`, "Content-Type": "application/json" };
  try {
    let acct = env.CF_ACCOUNT_ID;
    if (!acct) { const a = await (await fetch("https://api.cloudflare.com/client/v4/accounts", { headers: H })).json(); acct = a.result && a.result[0] && a.result[0].id; }
    if (!acct) return { error: "계정을 못 찾았어요 (토큰 권한 확인)" };
    // 날짜는 KST 기준으로 묶음 (Cloudflare 날짜는 UTC라 시간 단위로 받아서 +9시간)
    const by = await cfVisits(H, acct, Date.now() - 14 * 86400e3, Date.now());
    if (by.error) return by;
    const days = Object.values(by).sort((a, b) => (a.d < b.d ? -1 : 1)).slice(-14);
    await visitsKeep(env, days, H, acct);  // Cloudflare는 최근 것만 주니까 날짜별로 D1에 계속 남겨 둠
    const out = { days, at: Date.now() };
    await caches.default.put(ck, new Response(JSON.stringify(out), { headers: { "Cache-Control": "max-age=600" } }));
    return out;
  } catch (e) { return { error: String(e.message || e).slice(0, 120) }; }
}

// 자동으로 올린 트윗 기록 → 수집기가 /tweet/notes로 가져가 관리자에게 "올렸어요" 알림 (리트윗은 많아서 뺌)
async function noteAuto(env, rec) {
  const q = (await env.SUBS.get("_tw_note", "json")) || [];
  q.push({ id: rec.id, kind: rec.kind, text: (rec.text || "").split("\n")[0].slice(0, 100), tweet: rec.tweet, at: Date.now() });
  await env.SUBS.put("_tw_note", JSON.stringify(q.slice(-30)));
}

// 예약된 트윗 중 시각이 된 것 올리기 (_tw_sched: [{id, at}])
async function postScheduled(env) {
  const q = (await env.SUBS.get("_tw_sched", "json")) || [];
  if (!q.length) return;
  const now = Date.now(), due = q.filter((x) => x.at <= now + 20e3), rest = q.filter((x) => x.at > now + 20e3);
  if (!due.length) return;
  await env.SUBS.put("_tw_sched", JSON.stringify(rest));
  for (const x of due) {
    const rec = await env.SUBS.get(`_tw:${x.id}`, "json");
    if (!rec || rec.status !== (x.fb ? "pending" : "scheduled")) continue;  // fb: 안 보면 자동 — 그때까지 올리기·건너뛰기 안 했을 때만
    try { rec.tweet = await postTweet(env, rec.text, rec.image); Object.assign(rec, { status: "posted", auto: true, posted: Date.now() }); await noteAuto(env, rec); }
    catch (e) { rec.status = "pending"; rec.error = String(e.message || e).slice(0, 200); delete rec.fallback_at; }  // 실패하면 초안으로 (자동 시각은 지움 — 페이지에 오류 표시)
    await env.SUBS.put(`_tw:${x.id}`, JSON.stringify(rec), { expirationTtl: 3 * 86400 });
  }
}

async function retweet(env, tweetId) {
  const acct = await xAccount(env);
  if (!acct) throw new Error("연결된 X 계정이 없어요");
  // 내 계정 id는 한 번만 조회해서 저장 (users/me 조회도 $0.01씩 나감)
  let uid = (await env.SUBS.get("_twuid")) || "";
  if (!uid) {
    const meUrl = "https://api.x.com/2/users/me";
    const me = await (await fetch(meUrl, { headers: { Authorization: await xAuth(env, acct, "GET", meUrl) } })).json().catch(() => ({}));
    await xWrite(env, "me");
    if (!me.data || !me.data.id) throw new Error("내 계정 정보를 못 읽었어요");
    uid = me.data.id;
    await env.SUBS.put("_twuid", uid);
  }
  const url = `https://api.x.com/2/users/${uid}/retweets`;
  const r = await fetch(url, { method: "POST", headers: { Authorization: await xAuth(env, acct, "POST", url), "Content-Type": "application/json" },
    body: JSON.stringify({ tweet_id: tweetId }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j.detail || j.title || JSON.stringify(j)).slice(0, 200) || String(r.status));
  await xWrite(env, "rt");
  return tweetId;
}

// X 계정 연결 (OAuth 1.0a 3-legged): /tweet/connect → X 로그인·허용 → /tweet/callback → 토큰을 KV에 저장
async function xConnect(env, origin) {
  const url = "https://api.x.com/oauth/request_token";
  const auth = await oauthHeader(env, "POST", url, { extra: { oauth_callback: `${origin}/tweet/callback` } });
  const r = await fetch(url, { method: "POST", headers: { Authorization: auth } });
  const q = new URLSearchParams(await r.text());
  if (!r.ok || !q.get("oauth_token")) throw new Error(`X 연결 시작 실패 (${r.status}) — 콜백 URI 등록을 확인해 주세요`);
  await env.SUBS.put(`_twreq:${q.get("oauth_token")}`, q.get("oauth_token_secret") || "", { expirationTtl: 900 });
  return `https://api.x.com/oauth/authorize?oauth_token=${encodeURIComponent(q.get("oauth_token"))}&force_login=true`;
}
async function xCallback(env, url) {
  const back = (m) => Response.redirect(`https://a2osoul-tracker.com/tweet.html?x=${encodeURIComponent(m)}`, 302);
  const tok = url.searchParams.get("oauth_token") || "", ver = url.searchParams.get("oauth_verifier") || "";
  if (url.searchParams.get("denied")) return back("취소했어요");
  const sec = await env.SUBS.get(`_twreq:${tok}`);
  if (sec === null || !ver) return back("연결 시간이 지났어요. 다시 눌러 주세요");
  await env.SUBS.delete(`_twreq:${tok}`);
  // access_token 교환: X 문서 방식(쿼리에 oauth_token·oauth_verifier) → 안 되면 서명 헤더 방식, api.x.com → api.twitter.com 순서로 시도
  let q = null, last = "";
  for (const host of ["https://api.x.com", "https://api.twitter.com"]) {
    const au = `${host}/oauth/access_token`;
    const form = { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "a2osoul-tracker/1.0" };
    const tries = [
      // ① 서명 헤더 + 본문에 oauth_verifier (가장 흔한 라이브러리 방식)
      ["form", async () => fetch(au, { method: "POST", body: `oauth_verifier=${pct(ver)}`,
        headers: { ...form, Authorization: await oauthHeader(env, "POST", au, { token: tok, tokenSecret: sec, body: { oauth_verifier: ver } }) } })],
      // ② X 문서 예시 (쿼리)
      ["query", () => fetch(`${au}?oauth_token=${encodeURIComponent(tok)}&oauth_verifier=${encodeURIComponent(ver)}`, { method: "POST", headers: form })],
      // ③ 서명 헤더만
      ["header", async () => fetch(au, { method: "POST", headers: { ...form, Authorization: await oauthHeader(env, "POST", au, { token: tok, tokenSecret: sec, extra: { oauth_verifier: ver } }) } })],
    ];
    for (const [name, go] of tries) {
      const r = await go();
      const txt = await r.text();
      const p = new URLSearchParams(txt);
      if (r.ok && p.get("oauth_token") && p.get("oauth_token_secret")) { q = p; break; }
      const why = /<html/i.test(txt) ? "X 오류 페이지" : txt.replace(/\s+/g, " ").slice(0, 80);
      last += `${last ? " / " : ""}${host.replace("https://", "")} ${name} ${r.status} ${why}`;
      console.log(`access_token 실패 ${host} ${name}: ${r.status} ${txt.slice(0, 300)}`);
    }
    if (q) break;
  }
  if (!q) return back(`연결 실패 — ${last.slice(0, 400)}`);
  await env.SUBS.delete("_twuid");
  await env.SUBS.put("_twacct", JSON.stringify({ token: q.get("oauth_token"), secret: q.get("oauth_token_secret"), screen_name: q.get("screen_name") || "", at: Date.now() }));
  return back(`@${q.get("screen_name") || ""} 연결됐어요`);
}

// 🗳 빠진 투표 제보: 로그인 없이 기기당 하루 3개 → 트윗 페이지에서 운영자가 확인(✅) → 수집기가 투표 목록에 넣음
const VT_SQL = `CREATE TABLE IF NOT EXISTS vote_tips (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, app TEXT, url TEXT, start TEXT, end TEXT, note TEXT,
  credit TEXT, dev TEXT, status TEXT DEFAULT 'pending', at INTEGER, done INTEGER DEFAULT 0)`;
const vtRow = (r) => ({ id: r.id, title: r.title, app: r.app, url: r.url, start: r.start, end: r.end, note: r.note, credit: r.credit, status: r.status, at: r.at });
const vtDt = (s) => (/^\d{4}-\d{2}-\d{2}( \d{2}:\d{2})?$/.test(s) ? (s.length === 10 ? s + " 23:59" : s) : "");
async function voteTips(req, env, url) {
  await env.DB.prepare(VT_SQL).run();
  const p = url.pathname;
  if (p === "/vote/approved") {  // 수집기: 확인된 것 전부 (마감 안 지난 것)
    if (!(await isAdmin(req, env))) return json(req, { error: "forbidden" }, 403);
    const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    const { results } = await env.DB.prepare("SELECT * FROM vote_tips WHERE status = 'ok' AND end >= ? ORDER BY id").bind(today).all();
    return json(req, { items: results.map(vtRow) });
  }
  if (p === "/vote/pending") {  // 수집기: 확인 기다리는 제보 → 관리자 알림
    if (!(await isAdmin(req, env))) return json(req, { error: "forbidden" }, 403);
    const { results } = await env.DB.prepare("SELECT id, title FROM vote_tips WHERE status = 'pending' ORDER BY id DESC LIMIT 50").all();
    return json(req, { items: results });
  }
  if (p === "/vote/tip" && req.method === "POST") {
    const me = await who(req, env);
    if (me.banned) return json(req, { error: "banned" }, 403);
    const b = await req.json().catch(() => ({}));
    const title = clean(b.title, 80), app = clean(b.app, 30), u = clean(b.url, 300), note = clean(b.note, 120);
    const end = vtDt(clean(b.end, 16)), start = vtDt(clean(b.start, 16)) || "";
    const credit = /^@?[A-Za-z0-9_]{1,15}$/.test(clean(b.credit, 16)) ? "@" + clean(b.credit, 16).replace(/^@/, "") : "";
    if (!title) return json(req, { error: "title" }, 400);
    if (!/^https:\/\/[^\s]+$/.test(u)) return json(req, { error: "url" }, 400);
    if (!end || end < new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace("T", " ")) return json(req, { error: "end" }, 400);
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM vote_tips WHERE dev = ? AND at > ?").bind(me.dev, Date.now() - 864e5).first("n");
    if (n >= 3) return json(req, { error: "day" }, 429);
    if (await env.DB.prepare("SELECT id FROM vote_tips WHERE url = ? AND status != 'no'").bind(u).first()) return json(req, { error: "dup" }, 409);
    await env.DB.prepare("INSERT INTO vote_tips (title, app, url, start, end, note, credit, dev, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(title, app, u, start, end, note, credit, me.dev, Date.now()).run();
    return json(req, { ok: true });
  }
  return json(req, { error: "not found" }, 404);
}
// 📍 생카·광고: 트윗 초안 페이지에서 '사이트에 넣기' (SUPPORT_ADD_V1 12/23) → 수집기가 /support/approved 로 받아 감. status: ok 넣음 · no 안 넣기
const SU_SQL = "CREATE TABLE IF NOT EXISTS support_add (id TEXT PRIMARY KEY, data TEXT, status TEXT, end TEXT, at INTEGER)";
const suRow = (r) => ({ ...JSON.parse(r.data || "{}"), id: r.id, status: r.status, at: r.at });
const suDay = (s) => (/^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "");
async function supportApproved(req, env) {
  if (!(await isAdmin(req, env))) return json(req, { error: "forbidden" }, 403);
  await env.DB.prepare(SU_SQL).run();
  // 끝난 지 30일 안 지난 것 + '안 넣기'는 30일
  const day = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const { results } = await env.DB.prepare("SELECT * FROM support_add WHERE end >= ? ORDER BY at DESC LIMIT 300").bind(day).all();
  return json(req, { items: results.map(suRow) });
}
async function supportTweet(req, env, b) {  // 운영자 (비밀번호 확인 뒤): list · ok · no · del
  await env.DB.prepare(SU_SQL).run();
  if (b.action === "list") {
    const { results } = await env.DB.prepare("SELECT * FROM support_add WHERE at > ? ORDER BY at DESC LIMIT 60").bind(Date.now() - 7 * 864e5).all();
    return json(req, { items: results.map(suRow) });
  }
  const id = String(b.id || "");
  if (!/^\d{5,25}$/.test(id)) return json(req, { error: "글 번호가 이상해요" }, 400);
  if (b.action === "del") { await env.DB.prepare("DELETE FROM support_add WHERE id = ?").bind(id).run(); return json(req, { ok: true }); }
  let data = {}, end = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  if (b.action === "ok") {
    const f = b.fields || {}, u = clean(f.url, 200), start = suDay(clean(f.start, 10));
    if (!clean(f.title, 80)) return json(req, { error: "제목을 적어 주세요" }, 400);
    if (!start) return json(req, { error: "시작 날짜를 넣어 주세요" }, 400);
    end = suDay(clean(f.end, 10)) || start;
    if (end < start) return json(req, { error: "끝나는 날짜가 시작보다 빨라요" }, 400);
    if (!/^https:\/\/x\.com\/\w{1,15}\/status\/\d+$/.test(u) || !u.endsWith("/" + id)) return json(req, { error: "글 주소가 이상해요" }, 400);
    const cc = clean(f.country, 2).toUpperCase();
    data = { kind: clean(f.kind, 10), member: clean(f.member, 10), title: clean(f.title, 80), start, end, place: clean(f.place, 80), country: /^[A-Z]{2}$/.test(cc) ? cc : "", host: clean(f.host, 40), url: u };
  } else if (b.action !== "no") return json(req, { error: "unknown action" }, 400);
  await env.DB.prepare("INSERT INTO support_add (id, data, status, end, at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, status = excluded.status, end = excluded.end, at = excluded.at")
    .bind(id, JSON.stringify(data), b.action, end, Date.now()).run();
  return json(req, { ok: true });
}
async function tweets(req, env, url) {
  const p = url.pathname;
  if (req.method === "POST" && p === "/tweet/drafts") { // 수집기(GitHub Actions)만
    if (!(await isAdmin(req, env))) return json(req, { error: "forbidden" }, 403);
    const b = await req.json().catch(() => ({}));
    let added = 0, posted = 0;
    const acct = await xAccount(env);
    const canPost = !!(acct && (acct.v === 2 || (env.X_API_KEY && env.X_API_SECRET)));
    for (const d of (b.drafts || []).slice(0, 30)) {
      if (!d || typeof d.text !== "string" || !d.key) continue;
      const id = (await sha("tw:" + d.key)).slice(0, 16);
      if (d.cancel) {  // 예약 취소 (공식 글이 나와서 리트윗으로 대신) — 아직 안 올라간 것만
        const r0 = await env.SUBS.get(`_tw:${id}`, "json");
        if (r0 && ["scheduled", "pending"].includes(r0.status)) await env.SUBS.put(`_tw:${id}`, JSON.stringify({ ...r0, status: "skipped", canceled: true }), { expirationTtl: 3 * 86400 });
        continue;
      }
      if (await env.SUBS.get(`_tw:${id}`)) continue;
      const rec = { id, key: String(d.key).slice(0, 120), kind: String(d.kind || ""), text: d.text.slice(0, 1000), status: "pending", at: Date.now(),
        ...(typeof d.image === "string" && /^https:\/\/a2osoul-tracker\.com\//.test(d.image) ? { image: d.image } : {}) };
      const ref = d.rt && (String(d.key).match(/status\/(\d+)/) || [])[1];
      if (ref && canPost) {  // 공식 계정 [📸] 사진 글은 바로 리트윗 — 실패하면 리트윗 초안으로 남김
        try { await retweet(env, ref); Object.assign(rec, { status: "posted", tweet: ref, retweet: true, auto: true, posted: Date.now() }); posted++; }
        catch (e) { rec.error = String(e.message || e).slice(0, 200); }
      } else if (d.auto && canPost && Number(d.post_at) > Date.now() + 30e3) {  // 정해진 시각에 올릴 것(음방 5분 전·시작 10분 뒤) → 매분 크론이 올림
        Object.assign(rec, { status: "scheduled", post_at: Number(d.post_at) });
        const q = (await env.SUBS.get("_tw_sched", "json")) || [];
        q.push({ id, at: rec.post_at }); await env.SUBS.put("_tw_sched", JSON.stringify(q));
      } else if (d.auto && canPost) {  // 확실한 정보(일정·생일·조회수)는 확인 없이 바로 올림 — 실패하면 초안으로 남김
        try { rec.tweet = await postTweet(env, rec.text, rec.image); rec.status = "posted"; rec.auto = true; rec.posted = Date.now(); posted++; await noteAuto(env, rec); }
        catch (e) { rec.error = String(e.message || e).slice(0, 200); }
      }
      if (rec.status === "pending" && canPost && Number(d.fallback_at) > 0) {  // 총공·콜라보: 확인 못 하면 이 시각에 자동으로 올림
        rec.fallback_at = Math.max(Number(d.fallback_at), Date.now() + 60e3);
        const q = (await env.SUBS.get("_tw_sched", "json")) || [];
        q.push({ id, at: rec.fallback_at, fb: true }); await env.SUBS.put("_tw_sched", JSON.stringify(q));
      }
      await env.SUBS.put(`_tw:${id}`, JSON.stringify(rec), { expirationTtl: 3 * 86400 });
      if (rec.status === "pending") added++;
    }
    return json(req, { ok: true, added, posted });
  }
  if (req.method === "POST" && p === "/tweet/notes") { // 수집기(GitHub Actions)만 — 자동으로 올린 트윗 목록 가져가고 비움
    if (!(await isAdmin(req, env))) return json(req, { error: "forbidden" }, 403);
    const q = (await env.SUBS.get("_tw_note", "json")) || [];
    if (q.length) await env.SUBS.put("_tw_note", "[]");
    return json(req, { notes: q });
  }
  if (req.method === "POST" && p === "/tweet/xstat") { // 수집기(GitHub Actions)만 — X 사용량 하루치 합산
    if (!(await isAdmin(req, env))) return json(req, { error: "forbidden" }, 403);
    const b = await req.json().catch(() => ({}));
    const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    const x = (await env.SUBS.get("_xstat", "json")) || { days: {} };
    const t = x.days[day] || { reads: 0, users: 0 };
    t.reads += Math.max(0, Number(b.reads) || 0); t.users += Math.max(0, Number(b.users) || 0);
    // 요청 수(ok)·딸려 온 것(inc: 사진·사용자 정보) — X 콘솔 'Read'가 글 수보다 훨씬 많아서 같이 기록
    t.req = (t.req || 0) + Math.max(0, Number(b.ok) || 0); t.inc = (t.inc || 0) + Math.max(0, Number(b.inc) || 0);
    x.days[day] = t;
    // X가 직접 센 날짜별 읽기 수 (GET /2/usage/tweets, UTC 날짜) — 콘솔 'Read'와 같은 값
    if (b.daily && typeof b.daily === "object") {
      x.daily = x.daily || {};
      for (const [d, n] of Object.entries(b.daily)) if (/^\d{4}-\d{2}-\d{2}$/.test(d)) x.daily[d] = Math.max(0, Number(n) || 0);
      for (const k of Object.keys(x.daily).sort().slice(0, -3650)) delete x.daily[k];  // 기록 파일용으로 계속 보관 (하루 몇십 바이트)
    }
    for (const k of Object.keys(x.days).sort().slice(0, -3650)) delete x.days[k];
    let alert = false;
    if (Number(b.err402) > 0) { alert = x.err_day !== day; if (!x.err_at) x.err_at = Date.now(); x.err_day = day; }
    else if ((Number(b.reads) || 0) + (Number(b.users) || 0) + (Number(b.ok) || 0) > 0) { x.err_at = 0; }  // 호출이 하나라도 성공하면 회복 (새 글 0개여도)
    x.at = Date.now();
    await env.SUBS.put("_xstat", JSON.stringify(x));
    return json(req, { ok: true, alert });
  }
  if (req.method === "GET" && p === "/tweet/callback") return xCallback(env, url);
  if (req.method === "GET" && p === "/tweet/callback2") return x2Callback(env, url);
  if (req.method === "GET" && p === "/tweet/gsc_callback") return gscCallback(env, url);
  const b = req.method === "POST" ? await req.json().catch(() => ({})) : {};
  if (!(await sameKey(b.key, env.TWEET_KEY))) return json(req, { error: "비밀번호가 달라요" }, 403);
  if (p === "/tweet/support") return supportTweet(req, env, b);  // 📍 생카·광고 바로 넣기
  if (p === "/tweet/votetips") {  // 🗳 투표 제보: 확인 기다리는 것 + 최근 7일 처리한 것
    await env.DB.prepare(VT_SQL).run();
    const { results } = await env.DB.prepare("SELECT * FROM vote_tips WHERE status = 'pending' OR at > ? ORDER BY id DESC LIMIT 40").bind(Date.now() - 7 * 864e5).all();
    return json(req, { items: results.map(vtRow) });
  }
  if (p === "/tweet/votetip") {  // 운영자: ok(고친 내용 같이) · no · del
    await env.DB.prepare(VT_SQL).run();
    const id = Number(b.id) || 0;
    if (b.action === "ok") {
      const f = b.fields || {}, end = vtDt(clean(f.end, 16)), start = vtDt(clean(f.start, 16));
      if (!clean(f.title, 80) || !end) return json(req, { error: "제목·마감을 확인해 주세요" }, 400);
      await env.DB.prepare("UPDATE vote_tips SET status = 'ok', title = ?, app = ?, url = ?, start = ?, end = ?, note = ? WHERE id = ?")
        .bind(clean(f.title, 80), clean(f.app, 30), clean(f.url, 300), start || "", end, clean(f.note, 120), id).run();
    } else if (b.action === "no") await env.DB.prepare("UPDATE vote_tips SET status = 'no' WHERE id = ?").bind(id).run();
    else if (b.action === "del") await env.DB.prepare("DELETE FROM vote_tips WHERE id = ?").bind(id).run();
    else return json(req, { error: "unknown action" }, 400);
    return json(req, { ok: true });
  }
  const appOk = !!(env.X_API_KEY && env.X_API_SECRET);
  if (p === "/tweet/connect") {
    if (!appOk && !env.X_CLIENT_ID) return json(req, { error: "X_API_KEY·X_API_SECRET이 아직 없어요" }, 503);
    if (env.X_CLIENT_ID) return json(req, { url: await x2Connect(env, url.origin) });  // OAuth 2.0 우선
    try { return json(req, { url: await xConnect(env, url.origin) }); } catch (e) { return json(req, { error: e.message }, 502); }
  }
  if (p === "/tweet/gsc_connect") {
    if (!env.GSC_CLIENT_ID) return json(req, { error: "GSC_CLIENT_ID가 아직 없어요" }, 503);
    return json(req, { url: await gscConnectUrl(env, url.origin) });
  }
  if (p === "/tweet/disconnect") { await env.SUBS.delete("_twacct"); await env.SUBS.delete("_twuid"); return json(req, { ok: true }); }
  if (p === "/tweet/export") {  // 📥 데이터 탭 기록 전부 (파일로 받기) — 사람 정보 없이 숫자만 (랭킹은 공개 닉네임만)
    const q = (sql, ...a) => env.DB.prepare(sql).bind(...a).all().then((r) => r.results || []).catch(() => []);
    const [devices, split, ranks, shares] = await Promise.all([
      q("SELECT day, active, fresh FROM devices ORDER BY day"),
      q("SELECT day, k, n FROM dev_split ORDER BY day, k"),
      q("SELECT r.game, r.week, CASE WHEN u.hide = 1 THEN '' ELSE COALESCE(u.nick, r.nick, '') END AS nick, r.score, r.at FROM ranks r LEFT JOIN rank_users u ON u.uid = substr(r.who, 3) WHERE r.who LIKE 'u:%' ORDER BY r.game, r.week, r.score"),
      shareStatInit(env).then(() => q("SELECT g, day AS d, n FROM share_stat ORDER BY day, g")),
    ]);
    const vis = await siteVisits(env);  // 최근 것 갱신 겸 (처음이면 지난 기록도 받아 둠)
    const kept = await q("SELECT day AS d, v, pv FROM visits_day ORDER BY day");
    return json(req, { at: Date.now(), devices, split, ranks, shares,
      subs: (await env.SUBS.get("_substats", "json")) || [], x: (await env.SUBS.get("_xstat", "json")) || null, visits: kept.length ? { days: kept } : vis });
  }
  if (p === "/tweet/stats") {  // 알림 구독자 수 (관리 비밀번호로만) — 사람 정보 없이 숫자만
    const topics = {}, langs = {};
    let total = 0, cursor;
    do {
      const page = await env.SUBS.list({ cursor });
      const keys = page.keys.filter((k) => !k.name.startsWith("_"));
      // 메타데이터 없는 옛 구독만 한꺼번에 읽기 (하나씩 읽으면 느림)
      const old = await Promise.all(keys.map((k) => (k.metadata && (k.metadata.e || k.metadata.k)) ? null : env.SUBS.get(k.name, "json")));
      for (let i = 0; i < keys.length; i++) {
        let m = keys[i].metadata;
        if (!(m && (m.e || m.k))) { const v = old[i]; if (!v) continue; m = { t: v.topics, l: v.lang }; }
        total++;
        for (const t of m.t || []) topics[t] = (topics[t] || 0) + 1;
        langs[m.l || "?"] = (langs[m.l || "?"] || 0) + 1;
      }
      cursor = page.list_complete ? null : page.cursor;
    } while (cursor);
    // 날짜별 기록: 하루 한 번만 씀 (KST)
    const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    const hist = (await env.SUBS.get("_substats", "json")) || [];
    // 날마다 주제·언어별 수도 같이 남김 → 전날과 비교해 어디서 늘고 줄었는지
    const snap = { d: day, n: total, t: topics, l: langs };
    const last = hist[hist.length - 1];
    if (!last || last.d !== day) { hist.push(snap); await env.SUBS.put("_substats", JSON.stringify(hist.slice(-3650))); }
    else if (last.n !== total || JSON.stringify(last.t) !== JSON.stringify(topics) || JSON.stringify(last.l) !== JSON.stringify(langs)) { hist[hist.length - 1] = snap; await env.SUBS.put("_substats", JSON.stringify(hist.slice(-3650))); }
    let devices = null;  // 날짜별 기기 수 (사이트 /hit) — 표가 아직 없으면 null
    // D1 읽기 줄이기: 전체 기록을 여러 번 훑는 무거운 쿼리라 같은 날짜 요청은 3분 동안 재사용 (데이터 탭이 1분마다 다시 불러옴)
    const dvKey = new Request(`https://push.a2osoul-tracker.com/_cache/devstats-${typeof b.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.day) ? b.day : "today"}`);
    const dvHit = await caches.default.match(dvKey);
    if (dvHit) devices = await dvHit.json().catch(() => null);
    if (!devices) try {
      // 쿼리를 한 번에(D1 batch) 보내서 왕복을 줄임 (하나씩 기다리면 새로고침이 느렸음)
      const todayK = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
      const selDay = typeof b.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.day) && b.day < todayK ? b.day : todayK;
      const prevDay = new Date(Date.parse(selDay) - 864e5).toISOString().slice(0, 10);
      const kd = (d) => new Date(Date.now() + 9 * 3600e3 - d * 864e5).toISOString().slice(0, 10);
      const D = (q, ...a) => env.DB.prepare(q).bind(...a);
      const res = await env.DB.batch([
        D("SELECT day, active, fresh FROM devices ORDER BY day DESC LIMIT 30"),          // 0
        D("SELECT SUM(fresh) AS n FROM devices"),                                         // 1
        D("SELECT k, n FROM dev_split WHERE day = ?", selDay),                            // 2 고른 날 나눠 보기
        D("SELECT k, n FROM dev_split WHERE day = ?", prevDay),                           // 3 전날
        D("SELECT k, SUM(n) AS n, MIN(day) AS d FROM dev_split WHERE k LIKE 'cc%' GROUP BY k"), // 4 나라 누적
        D("SELECT k, SUM(n) AS n FROM dev_split WHERE day >= ? GROUP BY k", kd(6)),       // 5 7일
        D("SELECT k, SUM(n) AS n FROM dev_split WHERE day >= ? GROUP BY k", kd(29)),      // 6 30일
        D("SELECT k, SUM(n) AS n FROM dev_split GROUP BY k"),                             // 7 전체
        D("SELECT k, SUM(n) AS n FROM dev_split WHERE day >= ? AND day < ? GROUP BY k", kd(13), kd(6)), // 8 그전 7일
        D("SELECT MIN(day) AS d FROM dev_split"),                                         // 9
        D("SELECT day, k, n FROM dev_split WHERE day >= ? AND (k LIKE 'vh:%' OR k LIKE 'hour:%')", kd(29)), // 10 시간대
        D("SELECT substr(k, 1, instr(k, ':')) AS p, MIN(day) AS d FROM dev_split GROUP BY p"),  // 11 항목별 기록 시작일 (언어·들어온 곳 등은 12/2부터)
      ]);
      const rows = (i) => (res[i] && res[i].results) || [];
      const kv = (i) => Object.fromEntries(rows(i).map((x) => [x.k, x.n]));
      devices = { days: rows(0).reverse(), total: (rows(1)[0] || {}).n || 0, sel: selDay };
      devices.today = kv(2);
      devices.prev = kv(3);
      // 나라별 누적: cc = 날짜별 합(기기·일) · ccnew = 처음 온 기기 수
      const cs = rows(4);
      devices.cc_total = Object.fromEntries(cs.map((x) => [x.k, x.n]));
      devices.ccnew_from = cs.filter((x) => x.k.startsWith("ccnew:")).reduce((m, x) => (!m || x.d < m ? x.d : m), "");
      devices.ccapp_from = cs.filter((x) => x.k.startsWith("ccapp:")).reduce((m, x) => (!m || x.d < m ? x.d : m), "");
      if (devices.ccapp_from) {  // 앱으로 비율은 앱 기록 시작일부터 같은 기간의 나라 합으로 나눔
        const ca = await D("SELECT k, SUM(n) AS n FROM dev_split WHERE k LIKE 'cc:%' AND day >= ? GROUP BY k", devices.ccapp_from).all().catch(() => ({ results: [] }));
        devices.cc_since_app = Object.fromEntries((ca.results || []).map((x) => [x.k, x.n]));
      }
      devices.week = kv(5); devices.month = kv(6); devices.all = kv(7); devices.prev_week = kv(8);
      devices.all_from = (rows(9)[0] || {}).d || "";
      devices.key_from = Object.fromEntries(rows(11).filter((x) => x.p).map((x) => [x.p, x.d]));
      // 날짜별 시간대: 시간마다 vh(들어올 때마다)와 hour(하루 처음) 중 큰 값
      const hb = {};
      for (const x of rows(10)) { const t = (hb[x.day] ||= { vh: {}, first: {} }); t[x.k.startsWith("vh:") ? "vh" : "first"][x.k.split(":")[1]] = x.n; }
      devices.hours = Object.fromEntries(Object.entries(hb).map(([d, t]) => {
        const h = { ...t.first };
        for (const [k, n] of Object.entries(t.vh)) h[k] = Math.max(h[k] || 0, n);
        return [d, { kind: !Object.keys(t.vh).length ? "first" : Object.keys(t.first).every((k) => k in t.vh) ? "vh" : "mix", h }];
      }));
      await caches.default.put(dvKey, new Response(JSON.stringify(devices), { headers: { "Cache-Control": "max-age=180" } }));
    } catch (_) { /* 아직 기록 없음 */ }
    // 구글 검색어: 6시간 넘게 지났으면 새로 가져옴 (키 없으면 null)
    let gsc = await env.SUBS.get("_gsc", "json");
    // 오래됐으면: 캐시가 있으면 먼저 보여 주고 뒤에서 새로 받음 (없거나 연결 필요면 기다림)
    if (gscOn(env) && (!gsc || gsc.need || Date.now() - gsc.at > 6 * 3600e3)) { if (gsc && !gsc.need && REQ_CTX) REQ_CTX.waitUntil(gscRefresh(env)); else gsc = await gscRefresh(env); }
    // 날짜를 골랐으면 그날 검색어도 (KV에 6시간 캐시)
    if (gsc && !gsc.need && !gsc.error && typeof b.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.day)) {
      const ck = "_gsc_d:" + b.day;
      let dq = await env.SUBS.get(ck, "json");
      if (!dq) {
        try {
          const tok = await gscToken(env);
          const j = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(GSC_SITE)}/searchAnalytics/query`, { method: "POST",
            headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json" }, body: JSON.stringify({ startDate: b.day, endDate: b.day, dimensions: ["query"], rowLimit: 100, dataState: "all" }) }).then((r) => r.json());
          dq = { d: b.day, queries: (j.rows || []).map((r) => ({ q: r.keys[0], c: r.clicks, i: r.impressions, p: Math.round(r.position * 10) / 10 })) };
          await env.SUBS.put(ck, JSON.stringify(dq), { expirationTtl: 6 * 3600 });
        } catch (_) { dq = null; }
      }
      if (dq) gsc = { ...gsc, day: dq };
    }
    // 🎮 놀이터: 랭킹 등록 인원(게임·모드별 이번 주/전체) · 닉네임 만든 사람 · 결과 공유 이미지(게임별·날짜별, 30일만 남음)
    const q = (sql, ...a) => env.DB.prepare(sql).bind(...a).all().then((r) => r.results || []).catch(() => []);
    const [rkWeek, rkAll, rkUsers, rkWho, shares] = await Promise.all([
      q("SELECT game, COUNT(*) AS n FROM ranks WHERE week = ? AND who LIKE 'u:%' GROUP BY game", rankWeek()),
      q("SELECT game, COUNT(*) AS n FROM ranks WHERE week = 'all' AND who LIKE 'u:%' GROUP BY game"),
      q("SELECT COUNT(*) AS n, SUM(hide) AS h FROM rank_users"),
      q("SELECT COUNT(DISTINCT who) AS n FROM ranks WHERE week = 'all' AND who LIKE 'u:%'"),
      q("SELECT substr(url, instr(url, '#play/') + 6) AS g, date(at / 1000 + 32400, 'unixepoch') AS d, COUNT(*) AS n, COUNT(DISTINCT dev) AS v FROM share_img WHERE instr(url, '#play/') > 0 GROUP BY g, d"),
    ]);
    const play = { week: rankWeek(), rank_week: Object.fromEntries(rkWeek.map((x) => [x.game, x.n])), rank_all: Object.fromEntries(rkAll.map((x) => [x.game, x.n])),
      users: (rkUsers[0] || {}).n || 0, hidden: (rkUsers[0] || {}).h || 0, ranked: (rkWho[0] || {}).n || 0, shares };
    return json(req, { total, topics, langs, history: hist.slice(-30), subev: (await env.SUBS.get("_subev", "json")) || {}, x: (await env.SUBS.get("_xstat", "json")) || null, visits: await siteVisits(env), devices, gsc: gscOn(env) ? gsc : null, play });
  }
  if (p === "/tweet/list") {
    const out = [];
    let cursor;
    do {
      const page = await env.SUBS.list({ prefix: "_tw:", cursor });
      const vals = await Promise.all(page.keys.map((k) => env.SUBS.get(k.name, "json")));  // 한꺼번에 (하나씩 읽으면 느림)
      for (const v of vals) if (v) out.push(v);
      cursor = page.list_complete ? null : page.cursor;
    } while (cursor);
    const acct = await xAccount(env);
    return json(req, { ready: !!(acct && (acct.v === 2 || appOk)), account: acct ? (acct.screen_name || "(시크릿에 넣은 계정)") : "", connected: !!(await env.SUBS.get("_twacct")),
      drafts: out.sort((a, c) => c.at - a.at) });
  }
  const k = `_tw:${String(b.id || "").replace(/[^0-9a-f]/g, "")}`;
  const d = await env.SUBS.get(k, "json");
  if (!d) return json(req, { error: "이미 지났거나 없는 초안이에요" }, 404);
  if (p === "/tweet/edit") {  // 예약·초안 글 고치기 (아직 안 올라간 것만)
    if (!["scheduled", "pending"].includes(d.status)) return json(req, { error: "이미 올라갔거나 버린 글이에요" }, 409);
    if (typeof b.text !== "string" || !b.text.trim()) return json(req, { error: "내용이 비었어요" }, 400);
    await env.SUBS.put(k, JSON.stringify({ ...d, text: b.text.slice(0, 1000), edited: Date.now() }), { expirationTtl: 3 * 86400 });
    return json(req, { ok: true });
  }
  if (p === "/tweet/skip") {
    await env.SUBS.put(k, JSON.stringify({ ...d, status: "skipped" }), { expirationTtl: 86400 });
    return json(req, { ok: true });
  }
  if (p === "/tweet/retweet") {
    const ref = (String(d.key).match(/status\/(\d+)/) || [])[1];
    if (!ref) return json(req, { error: "리트윗할 원문을 못 찾았어요" }, 400);
    if (d.status === "posted") return json(req, { error: "이미 처리한 초안이에요" }, 409);
    try {
      await retweet(env, ref);
      await env.SUBS.put(k, JSON.stringify({ ...d, status: "posted", tweet: ref, retweet: true, posted: Date.now() }), { expirationTtl: 3 * 86400 });
      return json(req, { ok: true, tweet: ref });
    } catch (e) {
      return json(req, { error: `리트윗 실패: ${e.message}` }, 502);
    }
  }
  if (p === "/tweet/post") {
    if (d.status === "posted") return json(req, { error: "이미 올린 글이에요" }, 409);
    const ac = await xAccount(env);
    if (!ac || (ac.v !== 2 && !appOk)) return json(req, { error: "X 계정이 아직 연결되지 않았어요" }, 503);
    const text = typeof b.text === "string" && b.text.trim() ? b.text.trim().slice(0, 1000) : d.text;
    try {
      const tid = await postTweet(env, text, b.noImage ? null : d.image);
      await env.SUBS.put(k, JSON.stringify({ ...d, text, status: "posted", tweet: tid, posted: Date.now() }), { expirationTtl: 3 * 86400 });
      return json(req, { ok: true, tweet: tid });
    } catch (e) {
      return json(req, { error: `X 올리기 실패: ${e.message}` }, 502);
    }
  }
  return json(req, { error: "not found" }, 404);
}

let REQ_CTX = null;
// BOT_V2 (12/23): 요청 헤더(User-Agent)에 운영체제가 없으면 로봇으로 보고 이름을 돌려줌, 사람이면 "" — 하모니OS·게임기·TV·위챗은 사람
const headerBot = (req) => {
  const ua = req.headers.get("User-Agent") || "";
  if (/iPhone|iPad|iPod|Android|Windows|Macintosh|Mac OS X|CrOS|Linux|Harmony|PlayStation|Xbox|Nintendo|Tizen|Web0S|MicroMessenger|Mobile/i.test(ua)) return "";
  const rest = ua.replace(/Mozilla\/\S+|AppleWebKit\/\S+|KHTML, like Gecko|(Chrome|Safari|Gecko|Firefox|Version|Edg)\/\S+|compatible|https?:\S+/ig, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 28);
  return rest || (ua ? "browser-only" : "empty");
};

export default {
  async fetch(req, env, ctx) {
    REQ_CTX = ctx;  // 응답 뒤에 할 일(waitUntil)용
    const arrived = Date.now();  // 모의 제출 연습(/ft): 요청이 도착한 시각 — 다른 일 하기 전에 먼저 잼
    const url = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, { headers: cors(req) });
    if (url.pathname === "/ft") return json(req, { t: arrived });  // GET = 시계 맞추기, POST = 모의 제출

    if (url.pathname === "/yt-hook") return youtubeHook(req, env);
    if (url.pathname === "/auth/google" && req.method === "POST") return sessIssue(req, env);
    if (url.pathname === "/account/delete") return deleteAccount(req, env);
    if (url.pathname === "/pc/mine") return myPhotocards(req, env);
    if (url.pathname === "/sync") return syncStore(req, env);
    if (url.pathname.startsWith("/pc/")) return pcSubmissions(req, env, url);  // 회원 포카 등록·확인
    // 건의함 확인 대기 목록 (수집기가 관리자 토큰으로 10분마다 확인 → 관리자 기기 알림)
    if (url.pathname === "/board/held") {
      if (!(await isAdmin(req, env))) return json(req, { error: "forbidden" }, 403);
      await schema(env);
      const rows = (await env.DB.prepare("SELECT id, title, at FROM posts WHERE held = 1 AND hidden = 1 ORDER BY id DESC LIMIT 50").all()).results;
      return json(req, { items: rows });
    }
    if (url.pathname.startsWith("/board/")) return board(req, env, url);
    if (url.pathname.startsWith("/rank/")) return rank(req, env, url);  // 놀이터 랭킹
    if (url.pathname === "/share" || url.pathname.startsWith("/s/")) return shareImg(req, env, url);  // 놀이터 결과 공유 이미지·미리보기
    if (url.pathname.startsWith("/food/")) return food(req, env, url);
    if (url.pathname === "/support/approved") return supportApproved(req, env);
    if (url.pathname.startsWith("/vote/")) return voteTips(req, env, url);  // 빠진 투표 제보
    if (url.pathname.startsWith("/tweet/")) return tweets(req, env, url);
    if (req.method === "GET" && url.pathname === "/yt-renew") { // 10분에 한 번만
      if (Date.now() - (Number(await env.SUBS.get("_renew_at")) || 0) < 600000) return json(req, { ok: true, skipped: "10분 안에 이미 갱신" });
      await env.SUBS.put("_renew_at", String(Date.now()), { expirationTtl: 3600 });
      return json(req, { ok: true, subscribed: await renewYoutube(env) });
    }

    // 기기 수 세기: 사이트가 기기마다 하루 한 번 보냄 {new: 처음 온 기기면 1} — 아이디·IP 없이 날짜별 숫자만 (D1 devices)
    if (req.method === "GET" && url.pathname === "/visits") { // 공개: 오늘(KST) 방문 수만 — 사이트 머리에 '오늘 n명' (10분 캐시)
      const v = await siteVisits(env);
      const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
      const d = ((v && v.days) || []).find((x) => x.d === day);
      return json(req, { day, today: d ? d.v : 0 });
    }
    if (req.method === "GET" && url.pathname === "/like/dist") { // 공개: 닮은 멤버 테스트 결과 분포 (멤버별 결과가 나온 기기·일 수 누적만, 1시간 캐시)
      const ck = new Request("https://push.a2osoul-tracker.com/_cache/likedist");
      const hit = await caches.default.match(ck);
      if (hit) return json(req, await hit.json());
      let dist = {};
      try {
        const { results } = await env.DB.prepare("SELECT k, SUM(n) AS n FROM dev_split WHERE k LIKE 'act:like.%' GROUP BY k").all();
        dist = Object.fromEntries((results || []).map((x) => [x.k.slice(9), x.n]));
      } catch (_) { /* 아직 표 없음 */ }
      await caches.default.put(ck, new Response(JSON.stringify({ dist }), { headers: { "Cache-Control": "max-age=3600" } }));
      return json(req, { dist });
    }
    if (req.method === "POST" && url.pathname === "/hit") {
      if (!/^https:\/\/(www\.)?a2osoul-tracker\.com$/.test(req.headers.get("Origin") || "")) return json(req, { ok: false }, 403);
      const b = await req.json().catch(() => ({}));
      const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
      // BOT_V2 (12/23): 화면에서는 사람처럼 보이는데 요청 헤더에는 운영체제가 없는 접속 → 기기 수에 안 넣고 이름·통신사(회사)만 셈
      const bot = headerBot(req);
      if (bot) {
        const org = String((req.cf && req.cf.asOrganization) || "unknown").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 28);
        await env.DB.batch(["act:bot.h." + bot, "act:bot.as." + (org || "unknown")].map((k) =>
          env.DB.prepare("INSERT INTO dev_split (day, k, n) VALUES (?, ?, 1) ON CONFLICT(day, k) DO UPDATE SET n = n + 1").bind(day, k))).catch(() => {});
        return json(req, { ok: true });
      }
      // 나눠 보기: 기기 종류(모바일·PC·태블릿) · 나라(Cloudflare가 아는 접속 나라 코드) — 날짜별 숫자만
      const type = ["mobile", "pc", "tablet"].includes(b && b.type) ? b.type : "etc";
      const cc = String((req.cf && req.cf.country) || "XX").slice(0, 2);
      // 앱(홈 화면에 추가해서 연 것) · 웹(브라우저) · 인앱(카톡·인스타 등 앱 안 브라우저)
      const mode = ["app", "web", "kakao", "instagram", "line", "naver", "facebook", "inapp"].includes(b && b.mode) ? b.mode : "web";
      // 더 나눠 보기 (전부 날짜별 합계만): 사이트 언어 · 들어온 곳 · 처음 온 지 며칠째 · 들어온 시각(KST) · 나라별 홈 화면 앱
      const age = Math.max(0, Number(b && b.age) || 0);
      const extra = [
        "lang:" + (typeof (b && b.lang) === "string" && /^(ko|en|ja|zh|es|id|th|pt|fil|vi)$/.test(b.lang) ? b.lang : "unknown"),
        "ref:" + (typeof (b && b.ref) === "string" && /^[a-z0-9_-]{1,16}$/.test(b.ref) ? b.ref : "unknown"),  // 예전 화면(캐시)은 ref를 안 보냄
        "age:" + (b && b.new ? "new" : !(b && "age" in b) ? "unknown" : age < 1 ? "d0" : age < 7 ? "d1" : age < 30 ? "d7" : "d30"),
        "hour:" + String(new Date(Date.now() + 9 * 3600e3).getUTCHours()).padStart(2, "0"),
        // 운영체제 (요청 헤더의 User-Agent에서 이름만 골라 셈 — UA 자체는 저장 안 함). 아이패드는 맥처럼 보여서 태블릿이면 iOS로
        "os:" + (() => { const ua = req.headers.get("User-Agent") || "";
          return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && b && b.type === "tablet") ? "ios" : /Android/.test(ua) ? "android" : /Windows/.test(ua) ? "windows"
            : /Macintosh|Mac OS X/.test(ua) ? "mac" : /CrOS/.test(ua) ? "chromeos" : /Linux/.test(ua) ? "linux" : "etc"; })(),
        ...(mode === "app" ? ["ccapp:" + cc] : []),
        // '그 밖의 사이트'로 온 경우 그 사이트 이름(호스트)만 — 주소 경로·검색어는 안 받음
        ...(b && b.ref === "other" && typeof b.rh === "string" && /^[a-z0-9.-]{3,60}$/.test(b.rh) ? ["rh:" + b.rh] : [])];
      // 나라별로 섞어 보기: 나라+언어, 나라+며칠째 (역시 날짜별 합계만)
      extra.push("cl:" + cc + ":" + extra[0].slice(5), "ca:" + cc + ":" + extra[2].slice(4));
      const split = (k) => env.DB.prepare("INSERT INTO dev_split (day, k, n) VALUES (?, ?, 1) ON CONFLICT(day, k) DO UPDATE SET n = n + 1").bind(day, k);
      const all = () => env.DB.batch([
        env.DB.prepare("INSERT INTO devices (day, active, fresh) VALUES (?, 1, ?) ON CONFLICT(day) DO UPDATE SET active = active + 1, fresh = fresh + excluded.fresh").bind(day, b && b.new ? 1 : 0),
        split("type:" + type), split("cc:" + cc), split("mode:" + mode), ...(b && b.new ? [split("ccnew:" + cc)] : []),
        ...extra.map(split)]);
      try { await all(); } catch (_) {
        await env.DB.batch([
          env.DB.prepare("CREATE TABLE IF NOT EXISTS devices (day TEXT PRIMARY KEY, active INTEGER DEFAULT 0, fresh INTEGER DEFAULT 0)"),
          env.DB.prepare("CREATE TABLE IF NOT EXISTS dev_split (day TEXT, k TEXT, n INTEGER DEFAULT 0, PRIMARY KEY (day, k))")]);
        await all();
      }
      return json(req, { ok: true });
    }

    // 이벤트 세기: 알림 눌러 들어옴(push:주제) · 바깥 링크(out:사이트) · 먹지찬 기능(act:이름) — 기기마다 하루 한 번, 날짜별 합계만
    if (req.method === "POST" && url.pathname === "/ev") {
      if (!/^https:\/\/(www\.)?a2osoul-tracker\.com$/.test(req.headers.get("Origin") || "")) return json(req, { ok: false }, 403);
      const b = await req.json().catch(() => ({}));
      // vh: 들어올 때마다(기기마다 한 시간에 한 번) 시간대 세기 — 시각은 서버 기준 KST
      const k = b && b.k === "vh" ? "vh:" + String(new Date(Date.now() + 9 * 3600e3).getUTCHours()).padStart(2, "0")
        : typeof (b && b.k) === "string" && /^(push|out|act):[a-z0-9._-]{1,40}$/.test(b.k) ? b.k : "";
      if (!k) return json(req, { ok: false }, 400);
      if (!k.startsWith("act:bot.") && headerBot(req)) return json(req, { ok: true });  // BOT_V2: 로봇이 만든 숫자는 안 셈
      const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
      await env.DB.prepare("INSERT INTO dev_split (day, k, n) VALUES (?, ?, 1) ON CONFLICT(day, k) DO UPDATE SET n = n + 1").bind(day, k).run().catch(() => {});
      return json(req, { ok: true });
    }
    // 평소보다 많이 들어오는지 (수집기가 10분마다 확인 → 관리자 알림): 지금 시각의 오늘 숫자 vs 지난 7일 같은 시각 평균
    if (req.method === "GET" && url.pathname === "/dev/spike") {
      if (!(await isAdmin(req, env))) return json(req, { error: "forbidden" }, 403);
      const now = new Date(Date.now() + 9 * 3600e3), day = now.toISOString().slice(0, 10), hk = "hour:" + String(now.getUTCHours()).padStart(2, "0");
      const from = new Date(now.getTime() - 7 * 864e5).toISOString().slice(0, 10);
      const cur = await env.DB.prepare("SELECT n FROM dev_split WHERE day = ? AND k = ?").bind(day, hk).first().catch(() => null);
      const past = await env.DB.prepare("SELECT day, n FROM dev_split WHERE day >= ? AND day < ? AND k = ?").bind(from, day, hk).all().catch(() => ({ results: [] }));
      const ps = (past.results || []).map((x) => x.n), avg = ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : 0;
      const refs = await env.DB.prepare("SELECT k, n FROM dev_split WHERE day = ? AND (k LIKE 'ref:%' OR k LIKE 'cc:%') ORDER BY n DESC").bind(day).all().catch(() => ({ results: [] }));
      return json(req, { day, hour: now.getUTCHours(), now: (cur && cur.n) || 0, avg, days: ps.length, today: Object.fromEntries((refs.results || []).map((x) => [x.k, x.n])) });
    }

    // 많이 보는 탭: 기기마다 탭별 하루 한 번 (날짜별 합계만)
    if (req.method === "POST" && url.pathname === "/tab") {
      if (!/^https:\/\/(www\.)?a2osoul-tracker\.com$/.test(req.headers.get("Origin") || "")) return json(req, { ok: false }, 403);
      const b = await req.json().catch(() => ({}));
      const tab = /^[a-z]{2,12}$/.test(b && b.tab) ? b.tab : "";
      if (!tab) return json(req, { ok: false }, 400);
      const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
      await env.DB.prepare("INSERT INTO dev_split (day, k, n) VALUES (?, ?, 1) ON CONFLICT(day, k) DO UPDATE SET n = n + 1").bind(day, "tab:" + tab).run().catch(() => {});
      return json(req, { ok: true });
    }

    if (req.method === "POST" && url.pathname === "/subscribe") {
      const body = await req.json().catch(() => null);
      const sub = body && body.sub;
      // 앱(SOUL Tracker iOS·Android)은 웹 푸시 대신 기기 토큰: {native: {p: "ios"|"android", t: 토큰}}
      const nat = body && body.native && ["ios", "android"].includes(body.native.p) && typeof body.native.t === "string" && /^[\w:.-]{20,400}$/.test(body.native.t) ? { p: body.native.p, t: body.native.t } : null;
      if (!nat && (!sub || typeof sub.endpoint !== "string" || !sub.endpoint.startsWith("https://") || sub.endpoint.length > 1000
          || !sub.keys || typeof sub.keys.p256dh !== "string" || typeof sub.keys.auth !== "string")) {
        return json(req, { error: "bad subscription" }, 400);
      }
      let topics = (Array.isArray(body.topics) ? body.topics : TOPICS).filter((t) => TOPICS.includes(t));
      let lang = LANGS.includes(body.lang) ? body.lang : "en";
      const id = await idOf(nat ? "native:" + nat.t : sub.endpoint);
      // 트윗 초안 알림(tweet): tweet.html에서 관리 비밀번호가 맞을 때만 켜짐. 기존 알림 주제는 그대로 두고 더하기만,
      // 사이트에서 알림 주제를 바꿀 때도 유지 (tweetOff로만 끔)
      const prev = await env.SUBS.get(id, "json");
      if (Array.isArray(body.topics) && body.topics.includes("tweet")) {
        if (!(await sameKey(body.key, env.TWEET_KEY))) return json(req, { error: "비밀번호가 달라요" }, 403);
        topics = [...new Set([...((prev && prev.topics) || []), "tweet"])];
        lang = (prev && prev.lang) || lang;
      } else if (body.tweetOff) {
        if (!(await sameKey(body.key, env.TWEET_KEY))) return json(req, { error: "비밀번호가 달라요" }, 403);
        topics = ((prev && prev.topics) || []).filter((t) => t !== "tweet");
        lang = (prev && prev.lang) || lang;
      } else if (prev && (prev.topics || []).includes("tweet")) topics.push("tweet");
      // 최애(bias): 포카 알림을 최애 카드만 받게 — 사이트에서 최애를 바꾸면 다시 보냄. 안 보낸 요청(트윗 페이지 등)은 예전 값 유지
      const bias = typeof body.bias === "string" ? (/^[A-Z][A-Z0-9-]{0,15}$/.test(body.bias) ? body.bias : "") : (prev && prev.bias) || "";
      const val = { ...(nat ? { native: nat } : { sub: { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } } }), topics, lang, at: Date.now(), ...(bias ? { bias } : {}) };
      await env.SUBS.put(id, JSON.stringify(val), { metadata: subMeta(val) });
      if (!prev) await subEvent(env, "add", 1, null, nat ? "app" : ["vote", "todo", "show", "bias", "direct"].includes(body.src) ? body.src : "direct");
      else if (JSON.stringify([...(prev.topics || [])].sort()) !== JSON.stringify([...topics].sort()) || prev.lang !== lang) await subEvent(env, "chg");
      return json(req, { ok: true, id });
    }

    if (req.method === "POST" && url.pathname === "/unsubscribe") {
      const body = await req.json().catch(() => null);
      const nat = body && body.native && typeof body.native.t === "string" ? body.native.t : null;
      if (body && (typeof body.endpoint === "string" || nat)) {
        const id = await idOf(nat ? "native:" + nat : body.endpoint);
        if (await env.SUBS.get(id)) { await env.SUBS.delete(id); await subEvent(env, "del"); }
      }
      return json(req, { ok: true });
    }

    if (req.method === "POST" && url.pathname === "/chart") {
      const b = await req.json().catch(() => ({}));
      const keyOk = env.CHART_KEY && typeof b.key === "string" && b.key.length === env.CHART_KEY.length
        && hex(await crypto.subtle.digest("SHA-256", enc.encode(b.key))) === hex(await crypto.subtle.digest("SHA-256", enc.encode(env.CHART_KEY)));
      if (!keyOk) return json(req, { error: "비밀번호가 달라요" }, 403);
      const song = String(b.song || "").slice(0, 60).trim(), service = String(b.service || "").slice(0, 30).trim();
      // 순위 또는 스트리밍 수(Spotify 일간 등) — 스트리밍 수면 streams만
      const streams = b.streams == null ? null : Number(b.streams);
      const rank = streams != null ? null : b.rank === null ? null : Number(b.rank);
      const okStreams = streams != null && Number.isInteger(streams) && streams >= 0 && streams <= 1e9;
      if (!song || !service || !(okStreams || rank === null || (Number.isInteger(rank) && rank >= 1 && rank <= 300))) return json(req, { error: "곡·차트·순위(또는 스트리밍 수)를 확인해 주세요" }, 400);
      const at = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace("T", " "); // KST
      const list = (await env.SUBS.get("_charts", "json")) || [];
      list.push(okStreams ? { song, service, streams, at, ...(b.date && /^\d{4}-\d{2}-\d{2}$/.test(b.date) ? { date: b.date } : {}) } : { song, service, rank, at });
      await env.SUBS.put("_charts", JSON.stringify(list.slice(-2000)));
      await caches.default.delete(CHART_CACHE);
      // 바로 수집 실행 → 알림 (2분에 한 번만)
      if (Date.now() - (Number(await env.SUBS.get("_chart_dispatch")) || 0) > 120000) {
        await env.SUBS.put("_chart_dispatch", String(Date.now()), { expirationTtl: 3600 });
        await dispatch(env, "차트 입력");
      }
      return json(req, { ok: true, at });
    }
    if (req.method === "GET" && url.pathname === "/charts") {
      return new Response(await chartsBody(env), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60", ...cors(req) } });
    }

    // 한눈에 화면 스타일(A·B·C) 고른 횟수 — 누가 골랐는지는 저장 안 함
    if (url.pathname === "/style") {
      const ST = ["a", "b", "c"];
      if (req.method === "POST") {
        const { s } = await req.json().catch(() => ({}));
        if (!ST.includes(s)) return json(req, { error: "bad style" }, 400);
        const k = `_style:${s}`;
        await env.SUBS.put(k, String((Number(await env.SUBS.get(k)) || 0) + 1));
        return json(req, { ok: true });
      }
      const out = {};
      for (const s of ST) out[s] = Number(await env.SUBS.get(`_style:${s}`)) || 0;
      return json(req, out);
    }
    if (req.method === "GET" && url.pathname === "/subs") {
      if (!(await isAdmin(req, env))) return json(req, { error: "forbidden" }, 403);
      const out = [];
      let cursor, moved = 0;
      do {
        const page = await env.SUBS.list({ cursor });
        for (const k of page.keys) {
          if (k.name.startsWith("_")) continue; // 내부용 키
          const m = k.metadata;
          if (m && m.e) { out.push({ id: k.name, sub: { endpoint: m.e, keys: { p256dh: m.p, auth: m.a } }, topics: m.t, lang: m.l, at: m.at, bias: m.b || "" }); continue; }
          if (m && m.k) { out.push({ id: k.name, native: { p: m.n, t: m.k }, topics: m.t, lang: m.l, at: m.at, bias: m.b || "" }); continue; }
          const v = await env.SUBS.get(k.name, "json");  // 예전 구독 — 한 번에 100개까지 메타데이터로 옮김
          if (!v) continue;
          out.push({ id: k.name, ...v });
          if (moved < 100 && subMeta(v)) { await env.SUBS.put(k.name, JSON.stringify(v), { metadata: subMeta(v) }); moved++; }
        }
        cursor = page.list_complete ? null : page.cursor;
      } while (cursor);
      return json(req, out);
    }

    if (req.method === "POST" && url.pathname === "/prune") {
      if (!(await isAdmin(req, env))) return json(req, { error: "forbidden" }, 403);
      const body = await req.json().catch(() => ({}));
      let gone = 0;
      const det = [];  // 만료된 구독이 어떤 거였는지: 브라우저 종류(푸시 서버)·언어·주제 수·구독한 지 며칠 — 주소·키는 안 남김
      for (const id of (body.ids || []).slice(0, 500)) if (/^[0-9a-f]{32}$/.test(id)) {
        const v = await env.SUBS.get(id, "json").catch(() => null);
        if (v && v.native) det.push({ b: "app-" + v.native.p, l: v.lang || "", n: (v.topics || []).length, d: v.at ? Math.floor((Date.now() - v.at) / 864e5) : null });
        if (v && v.sub) {
          const host = (() => { try { return new URL(v.sub.endpoint).host; } catch (_) { return ""; } })();
          const b = /apple\.com$/.test(host) ? "apple" : /googleapis\.com$/.test(host) ? "fcm" : /mozilla/.test(host) ? "firefox" : /windows\.com$/.test(host) ? "edge" : host.slice(0, 30);
          det.push({ b, l: v.lang || "", n: (v.topics || []).length, d: v.at ? Math.floor((Date.now() - v.at) / 864e5) : null });
        }
        await env.SUBS.delete(id); gone++;
      }
      if (gone) await subEvent(env, "gone", gone, det);
      return json(req, { ok: true });
    }

    return json(req, { ok: true, service: "a2o-soul-push" });
  },

  // Cron Trigger (*/10 * * * *): 10분마다 수집 실행, 3시간마다 포카 확인, 하루 한 번(KST 12시대) YouTube 알림 구독 갱신
  // 크론을 '* * * * *'(매분)로 두면 예약 트윗을 정확한 시각에 올림 — 수집 실행은 10분마다 그대로
  async scheduled(event, env, ctx) {
    const t = new Date(event.scheduledTime);
    // 토큰 미리 갱신(만료 20분 전) → 그다음 예약 글 — 같은 실행에서 순서대로라 갱신이 겹치지 않음
    ctx.waitUntil((async () => {
      try { const a = await xAccount(env); if (a && a.v === 2) await x2Fresh(env, a, 20 * 60000); } catch (e) { console.log("토큰 미리 갱신 실패", e.message); }
      await postScheduled(env);
    })());
    if (t.getUTCMinutes() === 5) ctx.waitUntil(siteVisits(env).catch(() => {}));  // 방문 기록 영구 보관 (매시)
    if (t.getUTCMinutes() % 10 !== 0) return;
    ctx.waitUntil(dispatch(env, "10분 정기"));
    if (t.getUTCHours() === 3 && t.getUTCMinutes() < 10) ctx.waitUntil(renewYoutube(env));
    // 포카 템플릿 확인: 3시간마다 (GitHub 자체 예약 실행은 자주 밀리거나 건너뛰어서 여기서 깨움)
    if (t.getUTCHours() % 3 === 0 && t.getUTCMinutes() >= 40 && t.getUTCMinutes() < 50) ctx.waitUntil(dispatch(env, "3시간 정기", "photocards.yml"));
    // Spotify 재생 수: GitHub 예약 실행이 몇 시간씩 밀려서 여기서 깨움 — 13:00·19:00 KST (안 바뀌었으면 기록 안 함)
    if ((t.getUTCHours() === 4 || t.getUTCHours() === 10) && t.getUTCMinutes() >= 0 && t.getUTCMinutes() < 10) ctx.waitUntil(dispatch(env, "Spotify 정기", "spotify.yml"));
  },
};
