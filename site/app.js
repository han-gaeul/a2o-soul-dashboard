// ---------- 언어 ----------
// DOM에 null·undefined·false를 넣으면 'null' 글자가 찍힘 → 빈 칸은 그냥 건너뛰게 (조건부로 만든 칸이 많아서 한 곳에서 막음)
for (const k of ["replaceChildren", "append", "prepend"]) {
  const f = Element.prototype[k];
  Element.prototype[k] = function (...a) { return f.apply(this, a.filter((x) => x != null && x !== false)); };
}
const LANGS = ["ko", "en", "ja", "zh", "es", "id", "th", "pt", "fil", "vi"];
const LOCALES = { ko: "ko-KR", en: "en-US", ja: "ja-JP", zh: "zh-CN", es: "es-ES", id: "id-ID", th: "th-TH", pt: "pt-BR" };
// 기기별 설정(최애·본 영상) — 막혀 있어도 사이트는 그대로 동작
const pref = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (_) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* 무시 */ } },
};
// 오늘 할 일 체크 (이 기기에만, KST 날짜 바뀌면 새로) — 응원 탭·한눈에 탭이 같이 씀
const kstDay = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const todoDone = () => { const s = pref.get("todo", {}); return s.day === kstDay() ? s.done || {} : {}; };
const todoMark = (k, on) => { const d = todoDone(); if (on && window.__stEv) window.__stEv("cheer.todo"); if (on) d[k] = 1; else delete d[k]; pref.set("todo", { day: kstDay(), done: d }); if (on && window.pushNudge) window.pushNudge("todo"); };
const LANG = (() => {
  try {
    const q = new URLSearchParams(location.search).get("lang");  // 공유 링크 ?lang=en 등
    if (LANGS.includes(q)) { localStorage.setItem("lang", q); return q; }
  } catch (_) { /* 무시 */ }
  try {
    const saved = localStorage.getItem("lang");
    if (LANGS.includes(saved)) return saved;
  } catch (_) { /* 저장소 막힘 */ }
  const navFull = (navigator.language || "ko").toLowerCase();
  const nav = navFull.startsWith("fil") || navFull.startsWith("tl") ? "fil" : navFull.slice(0, 2);
  return LANGS.includes(nav) ? nav : "en";
})();
function t(key, vars = {}) {
  const dict = window.I18N[LANG] || window.I18N.ko;
  let s = dict[key] ?? (LANG !== "ko" ? window.I18N.en[key] : undefined) ?? window.I18N.ko[key] ?? key;  // 없는 문구는 영어 → 한국어
  if (typeof s !== "string") return s;
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}
document.documentElement.lang = LANG === "pt" ? "pt-BR" : LANG;
document.querySelectorAll("[data-i18n]").forEach((n) => { n.textContent = t(n.dataset.i18n); });
// 오늘 뭐 먹지찬 배너 (한눈에 맨 위): ✕로 숨기면 이 기기에서 계속 숨김 — 멤버 탭 링크로는 계속 들어갈 수 있음
{
  const h = document.getElementById("menuHero"), x = document.getElementById("menuHeroX");
  if (h && x) {
    if (pref.get("menuHeroHidden", false)) h.hidden = true;
    x.setAttribute("aria-label", t("mn_hero_hide")); x.title = t("mn_hero_hide");
    x.onclick = () => { pref.set("menuHeroHidden", true); h.hidden = true; };
  }
}
// 이용자 설문 배너 (12/12 23:59 KST까지): ✕로 숨기면 이 기기에서 계속 숨김
{
  const h = document.getElementById("surveyHero"), x = document.getElementById("surveyHeroX");
  if (h && x && Date.now() < Date.parse("2026-12-12T23:59:59+09:00") && !pref.get("surveyHidden", false)) {
    h.hidden = false;
    x.onclick = () => { pref.set("surveyHidden", true); h.hidden = true; };
    h.querySelector("a").addEventListener("click", () => { pref.set("surveyHidden", true); setTimeout(() => { h.hidden = true; }, 300); });
  }
}
(function langSelect() {
  const sel = document.getElementById("lang");
  for (const l of LANGS) {
    const o = document.createElement("option");
    o.value = l; o.textContent = window.I18N[l].lang; o.selected = l === LANG;
    sel.append(o);
  }
  sel.addEventListener("change", () => {
    try { localStorage.setItem("lang", sel.value); } catch (_) { /* 무시 */ }
    location.reload();
  });
})();

const IS_APP = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
// ON:SOUL 앱(Capacitor) 안이면 표시 — 상태바 여백 등 (style.css html.native-app)
if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
  document.documentElement.classList.add("native-app");
  // 앱에선 확대 고정 — 아이폰은 글자 작은 입력칸을 누르면 화면이 커진 채로 남음
  document.querySelector('meta[name="viewport"]')?.setAttribute("content", "width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover");
}
// ---------- 앱 설치(PWA) ----------
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}
(function installUI() {
  const btn = document.getElementById("installBtn");
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  const nativeApp = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());  // ON:SOUL 앱 안
  if (standalone || nativeApp || !btn) return;
  let deferred = null;
  // 안드로이드·크롬: 설치 프롬프트가 오면 바로 설치, 아니면 브라우저별 안내
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; });
  window.addEventListener("appinstalled", () => { btn.hidden = true; });
  const ua = navigator.userAgent;
  const inApp = /KAKAOTALK|Instagram|FBAN|FBAV|Line\/|NAVER|Twitter|WeChat|MicroMessenger|Weibo|DaumApps|everytimeApp|; wv\)/i.test(ua);
  const ios = /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const iosSafari = ios && !/crios|fxios|edgios/i.test(ua);
  const android = /android/i.test(ua);
  btn.hidden = false;
  btn.addEventListener("click", async () => {
    if (deferred) { deferred.prompt(); await deferred.userChoice; deferred = null; return; }
    const steps = inApp ? ["a2hs_inapp"] : iosSafari ? ["ios1", "ios2", "ios3"] : ios ? ["a2hs_ios_other", "ios2", "ios3"]
      : android ? ["a2hs_and1", "a2hs_and2", "ios3"] : ["a2hs_desk"];
    const help = document.getElementById("installHelp");
    const ol = help.querySelector(".install-steps");
    ol.replaceChildren(...steps.map((k) => { const li = document.createElement("li"); li.textContent = t(k); return li; }));
    window.shareIcons && window.shareIcons(help);
    help.showModal();
    document.getElementById("installHelpClose").onclick = () => help.close();
  });
})();

(async function () {
  const locale = LOCALES[LANG];
  const fmt = (v) => (v == null ? "–" : Number(v).toLocaleString(locale));
  const compact = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
  const kr = (n) => (LANG === "ko"
    ? (n >= 1e8 ? `${+(n / 1e8).toFixed(2)}억` : n >= 1e4 ? `${+(n / 1e4).toFixed(1)}만` : fmt(n))
    : compact.format(n));
  const $ = (id) => document.getElementById(id);
  const el = (tag, attrs = {}, ...children) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") n.className = v; else n.setAttribute(k, v);
    }
    for (const c of children) if (c != null && c !== false) n.append(c);
    return n;
  };
  // 전날 대비 증가 — PC는 마우스를 올리면, 폰은 누르면 설명이 뜸(카드 링크로 넘어가지 않게)
  const deltaSpan = (d) => {
    if (!d) return null;
    const n = el("span", { class: "delta", title: t("delta_note") }, el("small", { class: "delta-l" }, t("delta_short")), `+${fmt(d)}`);
    n.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); toast(t("delta_note")); });
    return n;
  };
  const ytUrl = (id) => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
  const thumbUrl = (id) => `https://i.ytimg.com/vi/${encodeURIComponent(id)}/mqdefault.jpg`;
  // 외부 링크는 http(s)만 (yml에 잘못된 주소가 들어가도 javascript: 등은 막기)
  const ext = (href, ...children) => el("a", { href: /^https?:\/\//i.test(href || "") ? href : "#", target: "_blank", rel: "noopener" }, ...children);
  const empty = (msg) => el("div", { class: "empty" }, msg);
  // 공식 글 번역 — data/tr.json(수집 때 Claude가 미리 번역)에서, 아직 없으면 구글 번역으로
  let trP = null;
  const trLoad = () => (trP ||= fetch("data/tr.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
  const GTL = { zh: "zh-CN", fil: "tl" };
  const trBtn = (x) => {
    // 한국어 화면: 한글이 들어 있거나 영어가 짧은 글(제목 한 줄 등)은 번역 필요 없음
    if (LANG === "ko" && (/[가-힣]/.test(x.text || "") || ((x.text || "").match(/[a-z]/gi) || []).length < 40)) return null;
    if (!x.tk || !(x.text || "").trim()) return null;
    const box = el("div", { class: "tr-box", hidden: "" });
    const b = el("button", { type: "button", class: "tr-btn" }, `🌐 ${t("tr_show")}`);
    b.addEventListener("click", async (e) => {
      e.preventDefault(); e.stopPropagation();
      if (!box.hidden) { box.hidden = true; b.textContent = `🌐 ${t("tr_show")}`; return; }
      const tr = ((await trLoad())[x.tk] || {})[LANG];
      if (!tr) { window.open(`https://translate.google.com/?sl=auto&tl=${GTL[LANG] || LANG}&text=${encodeURIComponent(x.text)}&op=translate`, "_blank", "noopener"); return; }
      box.replaceChildren(el("div", { class: "tr-text" }, tr), el("div", { class: "muted small" }, t("tr_note")));
      box.hidden = false; b.textContent = `🌐 ${t("tr_hide")}`;
    });
    box.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); });
    return el("div", { class: "tr-wrap" }, b, box);
  };
  // 긴 목록 접기: 앞의 n개만 보이고 '더 보기 (+k)' — 폰에서 세로로 너무 길어지지 않게
  const MOBILE = window.matchMedia("(max-width: 720px)").matches;
  // 넓은 PC(1024px~): 왼쪽 세로 메뉴 · 1240px~: 한눈에 오른쪽 사이드바 (웹사이트처럼 3단)
  const WIDE = window.matchMedia("(min-width: 1024px)").matches;
  // 음방 생방송 보는 곳 (info.yml show_live) — 제목에 방송 이름이 들어 있으면
  const liveFor = (text) => (data.info?.show_live || []).find((x) => String(text || "").includes(x.show));
  const liveLink = (text, cls = "live-link") => {
    const x = liveFor(text);
    return x ? el("a", { class: cls, href: x.url, target: "_blank", rel: "noopener", title: t("live_note") }, `${t("live_watch")} · ${x.label}`) : null;
  };
  const fold = (box, n) => {
    if (!box) return;
    box.parentElement?.querySelector(`:scope > .fold-more[data-for="${box.id}"]`)?.remove();
    const kids = [...box.children];
    if (kids.length <= n + 1) return;
    kids.slice(n).forEach((k) => k.classList.add("fold-x"));
    const b = el("button", { type: "button", class: "more fold-more", "data-for": box.id }, t("more_n", { n: kids.length - n }));
    b.addEventListener("click", () => { kids.forEach((k) => k.classList.remove("fold-x")); b.remove(); });
    box.after(b);
  };
  const kstFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" });
  const todayKst = kstFmt.format(new Date()); // YYYY-MM-DD
  // 기기 수 세기: 이 기기에서 하루 한 번 '왔어요'만 보냄 (처음 온 기기면 new) — 아이디·개인 정보 없음 (개인정보처리방침)
  try {
    if (localStorage.getItem("dv_day") !== todayKst && /a2osoul-tracker\.com$/.test(location.hostname) && localStorage.getItem("no_stat") !== "1" && !window.__BOT) {
      const isNew = !localStorage.getItem("dv_first");
      // 처음 온 지 며칠째인지 (다시 오는 기기 보기) · 들어온 곳(?src= 우선, 없으면 이전 페이지 주소의 사이트 이름만)
      const age = isNew ? 0 : Math.max(0, Math.round((Date.parse(todayKst) - Date.parse(localStorage.getItem("dv_first"))) / 864e5)) || 0;
      const src = (new URLSearchParams(location.search).get("src") || "").toLowerCase();
      let rh = ""; try { rh = document.referrer ? new URL(document.referrer).hostname : ""; } catch (_) { /* 무시 */ }
      const ref = /^[a-z0-9_-]{1,16}$/.test(src) ? src : /xhsdiscover/i.test(navigator.userAgent) ? "xhs" : !rh || rh === location.hostname ? "direct"
        : /(^|\.)(t\.co|twitter\.com|x\.com)$|^com\.twitter\./.test(rh) ? "x" : /(^|\.)facebook\.com$|^com\.facebook\./.test(rh) ? "facebook": /instagram\./.test(rh) ? "instagram" : /kakao/.test(rh) ? "kakao"
        : /google\./.test(rh) ? "google" : /naver\./.test(rh) ? "naver" : /daum\./.test(rh) ? "daum" : /youtube\.|youtu\.be/.test(rh) ? "youtube"
        : /threads\./.test(rh) ? "threads" : /weibo\./.test(rh) ? "weibo" : /(^|\.)(weixin\.qq\.com|weixin110\.qq\.com|wechat\.com)$|^mp\.weixin/.test(rh) ? "wechat" : /bing\./.test(rh) ? "bing" : /(^|\.)baidu\.com$/.test(rh) ? "baidu" : /(^|\.)yahoo\.(com|co\.jp)$/.test(rh) ? "yahoo" : /(^|\.)daum\.net$/.test(rh) ? "daum" : /(^|\.)douban\.com$/.test(rh) ? "douban" : /(^|\.)(xiaohongshu\.com|xhslink\.com)$/.test(rh) ? "xhs" : /(^|\.)dcinside\.com$/.test(rh) ? "dcinside" : "other";
      fetch("https://push.a2osoul-tracker.com/hit", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ new: isNew ? 1 : 0, age, ref, lang: LANG, rh: ref === "other" ? rh.replace(/^www\./, "").slice(0, 60) : undefined,
        mode: window.matchMedia("(display-mode: standalone)").matches || navigator.standalone ? "app"
          : /KAKAOTALK/i.test(navigator.userAgent) ? "kakao" : /Instagram/i.test(navigator.userAgent) ? "instagram" : /\bLine\//i.test(navigator.userAgent) ? "line"
          : /NAVER\(inapp/i.test(navigator.userAgent) ? "naver" : /FBAN|FBAV/i.test(navigator.userAgent) ? "facebook" : /; wv\)|Twitter/i.test(navigator.userAgent) ? "inapp" : "web",
        type: /iPad|Tablet/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "tablet" : /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "mobile" : "pc" }), keepalive: true })
        .then((r) => { if (r.ok) { localStorage.setItem("dv_day", todayKst); if (isNew) localStorage.setItem("dv_first", todayKst); } }).catch(() => {});
    }
  } catch (_) { /* 저장 공간 막힘 등 */ }
  // 시간대 세기: 들어올 때마다 (기기마다 한 시간에 한 번 — 같은 시간대 새로고침은 한 번만) · 시각은 서버가 KST로 셈
  const vhPing = () => {
    try {
      if (!/a2osoul-tracker\.com$/.test(location.hostname) || localStorage.getItem("no_stat") === "1" || window.__BOT) return;  // 운영자 기기는 안 셈
      const h = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).format(new Date());
      if (localStorage.getItem("vh_last") === h) return;
      localStorage.setItem("vh_last", h);
      fetch("https://push.a2osoul-tracker.com/ev", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ k: "vh" }), keepalive: true }).catch(() => {});
    } catch (_) { /* 무시 */ }
  };
  vhPing();
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") vhPing(); });
  // 이벤트 세기 (기기마다 하루 한 번, 날짜별 합계만): 알림 눌러 들어옴 · 바깥 링크
  function ev(k) {
    try {
      if (!/a2osoul-tracker\.com$/.test(location.hostname) || localStorage.getItem("no_stat") === "1" || window.__BOT) return;  // 운영자 기기는 안 셈
      const key = "ev_" + todayKst, seen = (localStorage.getItem(key) || "").split("|");
      if (seen.includes(k)) return;
      Object.keys(localStorage).filter((x) => x.startsWith("ev_") && x !== key).forEach((x) => localStorage.removeItem(x));
      localStorage.setItem(key, [...seen.filter(Boolean), k].join("|"));
      fetch("https://push.a2osoul-tracker.com/ev", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ k }), keepalive: true }).catch(() => {});
    } catch (_) { /* 무시 */ }
  }
  { const sp = new URLSearchParams(location.search).get("src") || ""; if (/^push_[a-z]{2,12}$/.test(sp)) ev("push:" + sp.slice(5)); }
  // APP_STAT_V1 (12/22): 진짜 앱(스토어·TestFlight)으로 연 기기 — 트래커/문식당, 아이폰/안드로이드별로 하루 한 번 (홈 화면 추가는 아님)
  { const C = window.Capacitor; if (C && C.isNativePlatform && C.isNativePlatform()) ev(`act:app.${/MoonSikdang/.test(navigator.userAgent) ? "moon" : "trk"}_${C.getPlatform && C.getPlatform() === "ios" ? "ios" : "android"}`); }
  // PUSH_NAV_V1 (12/21): 알림을 누르면 그 알림 화면으로 — 이미 열린 화면(앱·홈 화면 앱)에서도 새로고침 없이 주소만 바꾸고 탭·칸 이동
  //   같은 사이트 주소면 history만 바꾸고 hashchange로 이동(탭·멤버 카드·칸), 다른 사이트(유튜브 라이브 등)면 그 주소로
  window.__pushGo = (u) => {
    try {
      const x = new URL(u, location.href);
      if (!/^https?:$/.test(x.protocol)) return;
      if (x.origin !== location.origin || x.pathname !== location.pathname) { location.href = x.href; return; }
      const sp = x.searchParams.get("src") || "";
      if (/^push_[a-z]{2,12}$/.test(sp)) ev("push:" + sp.slice(5));
      document.querySelectorAll("dialog[open]").forEach((d) => d.close());  // 열려 있던 창은 닫고
      window.scrollTo(0, 0);  // 맨 위에서 시작 (칸 주소면 hashchange가 그 칸으로 내려감)
      history.replaceState(null, "", x.pathname + x.search + x.hash);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    } catch (_) { /* 무시 */ }
  };
  // 통계용 짧은 이름: 영문·숫자만 (멤버 이름 등), 한글 제목은 짧은 해시 (트윗 페이지에서 data로 다시 이름 찾음)
  const stSlug = (x) => String(x).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30);
  const stHash = (x) => { let h = 5381; for (const c of String(x)) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
  window.__stEv = (k) => ev("act:" + k);
  // 💜 친밀도 기록 (이 기기): 방문한 날 · 투표 링크(투표마다 하루 한 번)
  const aff = pref.get("aff", {});
  aff.days = [...new Set([...(aff.days || []), todayKst])].sort().slice(-400);
  aff.votes = aff.votes || [];
  pref.set("aff", aff);
  document.addEventListener("click", (e) => {  // 바깥 링크: 사이트 이름(도메인)만
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    try {
      const u = new URL(a.href, location.href);
      if (!/^https?:$/.test(u.protocol) || u.hostname === location.hostname) return;
      let h = u.hostname.replace(/^(www|m|mobile)\./, "").toLowerCase();
      if (/^google\./.test(h) && u.pathname.startsWith("/maps")) h = "google.maps";
      ev("out:" + h.slice(0, 40));
      // 투표 링크면 어느 투표인지, 직캠이면 어느 멤버인지도 (어디서 눌렀든)
      if (data && (data.votes || []).some((v) => v.url && v.url === a.href)) {
        ev("act:vote." + stHash(a.href));
        const k = todayKst + "|" + stHash(a.href), o = pref.get("aff", {});
        o.votes = [...new Set([...(o.votes || []), k])].slice(-1000); pref.set("aff", o);
      }
      const yid = /youtube\.com|youtu\.be/.test(h) ? (u.searchParams.get("v") || (h === "youtu.be" ? u.pathname.slice(1) : "")) : "";
      const cam = yid && data && (data.videos || []).find((v) => v.id === yid && v.member && v.category === "fancam");
      if (cam) ev("act:cam." + stSlug(cam.member));
    } catch (_) { /* 무시 */ }
  }, true);
  // 많이 보는 탭: 탭마다 하루 한 번 '열었어요'만 보냄 (날짜별 합계만)
  function tabHit(tab) {
    try {
      if (!/a2osoul-tracker\.com$/.test(location.hostname) || localStorage.getItem("no_stat") === "1" || window.__BOT) return;  // 운영자 기기는 안 셈
      const k = "tv_" + todayKst, seen = (localStorage.getItem(k) || "").split(",");
      if (seen.includes(tab)) return;
      Object.keys(localStorage).filter((x) => x.startsWith("tv_") && x !== k).forEach((x) => localStorage.removeItem(x));
      localStorage.setItem(k, [...seen.filter(Boolean), tab].join(","));
      fetch("https://push.a2osoul-tracker.com/tab", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ tab }), keepalive: true }).catch(() => {});
    } catch (_) { /* 무시 */ }
  }
  const nat = (s) => (s || "").split("·").map((x) => (t("nat")[x] || x)).join("·");
  // 내용 번역 (translations.yml): 한국어 원문 그대로 키, 없으면 원문
  let TR = {};
  const tc = (s) => (LANG === "ko" || !s ? s : TR[s]?.[LANG] || TR[s]?.en || s);
  // 자동으로 만든 문구(기록·기념일)는 언어별 틀로
  const tx = (x) => {
    if (x.key) return t(x.key, { n: x.key.startsWith("anniv") ? x.n : fmt(x.n), show: tc(x.show), type: tc(x.type), name: x.name });
    const m = /^(.+) 출연$/.exec(x.title || ""); // 공지에서 뽑은 '뮤직뱅크 출연'
    return m ? t("ev_show", { show: tc(m[1]) }) : tc(x.title);
  };
  // 한국 밖에서 보면 KST 옆에 내 시간도
  const awayFromKst = new Date().getTimezoneOffset() !== -540;
  const localOf = (date, time) => {
    if (!awayFromKst || !date || !time) return "";
    const d = new Date(`${date}T${time}:00+09:00`);
    if (Number.isNaN(d.getTime())) return "";
    return t("local_time", { t: d.toLocaleString(LOCALES[LANG], { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) });
  };
  const kstDate = (s) => new Date(`${s.replace(" ", "T")}${s.length > 10 ? ":00" : "T00:00:00"}+09:00`); // "YYYY-MM-DD[ HH:MM]" KST

  // ---------- 탭 ----------
  const tabs = ["overview", "notice", "cheer", "members", "videos", "guide", "community", "play", "news"];  // 투표·콜라보는 응원 탭, MV는 영상 탭 안으로 합침
  const drawn = new Set();
  let firstShow = true;  // 처음 열 때 자동으로 뜨는 한눈에 탭은 '본 탭'으로 안 셈 (주소에 #탭이 있으면 셈)
  const drawers = {};
  // 공유 링크: #member/MOON → 멤버 탭, #ep/날짜/방송 → 영상 탭, #cmp/날짜/방송/A/B → 직캠 탭
  const ROUTE_TAB = { member: "members", pc: "members", supports: "cheer", ep: "videos", cmp: "videos", fancams: "videos", shops: "cheer", post: "community", vote: "cheer", collab: "cheer", mv: "videos", radio: "cheer", howto: "cheer", shows: "cheer" };  // 직캠 탭은 영상 탭으로 합침
  const route = () => decodeURIComponent(location.hash.slice(1)).split("/");
  let noticeSeen = () => {};  // 공지 글이 있으면 아래에서 채움
  function showTab() {
    const [head] = route();
    const cur = tabs.includes(head) ? head : ROUTE_TAB[head] || "overview";
    if (cur === "notice") noticeSeen();
    document.querySelectorAll("[data-tab]").forEach((s) => (s.hidden = s.dataset.tab !== cur));
    document.body.dataset.cur = cur;
    document.querySelectorAll("#tabbar a").forEach((a) => a.classList.toggle("on", a.getAttribute("href") === `#${cur}` || !!(a.dataset.more && a.dataset.more.split(",").includes(cur))));
    document.querySelectorAll("#tabs a").forEach((a) => {
      const on = a.getAttribute("href") === `#${cur}`;
      a.classList.toggle("on", on);
      if (on) a.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
    if (!drawn.has(cur) && drawers[cur] && window.Chart) { drawn.add(cur); drawers[cur](); }
    if (!(firstShow && !location.hash)) tabHit(cur);
    firstShow = false;
    if (head === "shops") setTimeout(() => $("shopHome")?.scrollIntoView({ behavior: "smooth" }), 80);  // 한눈에 '음반 구매처' 링크 → 응원 탭
    const SEC = { pc: "pcSec", supports: "supportsSec", vote: "votesSec", collab: "collabSec", mv: "mvSec", radio: "radioSec", howto: "howtoSec", shows: "showSchedSec" };  // 예전 탭 주소 → 합친 탭의 그 칸으로
    if (SEC[head]) setTimeout(() => $(SEC[head])?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    if (cur === "play") {  // 놀이터 탭: 처음 열 때 play.html 불러옴 (#play/typing → 그 게임) · #play/like = 나와 닮은 멤버 찾기(이 페이지 안)
      const f = $("playFrame"), like = route()[1] === "like", g = like ? "" : route().slice(1, 3).filter(Boolean).map(encodeURIComponent).join("/");  // #play/typing/member_ko_b → 그 게임·모드
      if (f) f.hidden = like;
      if ($("likeSec")) { $("likeSec").hidden = !like; $("likeBack").hidden = !like; }
      if (like) window.scrollTo({ top: 0 });
      else if (f && !f.src) f.src = `play.html?embed=1&lang=${LANG}${g ? "#" + g : ""}`;
    }
    if (head === "fancams") setTimeout(() => $("fancamSec")?.scrollIntoView({ behavior: "smooth" }), 80);  // 예전 #fancams 링크 → 영상 탭 직캠 칸
  }
  window.addEventListener("hashchange", () => { showTab(); openRoute(); });
  // 놀이터(iframe) → 높이 맞추기 · 게임 바꾸면 놀이터 맨 위로
  window.addEventListener("message", (e) => {
    const f = $("playFrame");
    if (!f || e.source !== f.contentWindow || !e.data) return;
    if (e.data.plH) f.style.height = Math.ceil(e.data.plH) + "px";
    if (e.data.plTop) { const y = f.getBoundingClientRect().top + window.scrollY - 70; if (window.scrollY > y) window.scrollTo({ top: Math.max(0, y) }); }
  });
  let openRoute = () => {};
  const SITE = location.href.split("#")[0];
  const shareLink = (hash) => { const u = new URL(SITE); u.searchParams.set("src", "share"); return `${u.href}#${hash.split("/").map(encodeURIComponent).join("/")}`; };  // 공유한 링크로 들어오면 '공유 링크'로 셈
  function toast(msg) {
    const n = el("div", { class: "toast" }, msg);
    (document.querySelector("dialog[open]") || document.body).append(n); // 열린 창 위에 보이게
    setTimeout(() => n.remove(), 1800);
  }
  async function share(hash, title) {
    ev("act:share." + stSlug(hash.split("/")[0]));
    const url = shareLink(hash);
    try {
      if (navigator.share) { await navigator.share({ title, url }); return; }
    } catch (e) { if (e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(url); toast(t("link_copied")); } catch (_) { prompt(t("link_copy"), url); }
  }
  const shareBtn = (fn) => {
    const b = el("button", { class: "share-btn", type: "button", "aria-label": t("share") }, "↗", el("span", { class: "share-l" }, ` ${t("share")}`));
    b.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
    return b;
  };

  // ---------- 데이터 ----------
  // 배포 시에는 ./data, 로컬 미리보기(레포 루트에서 서버 실행)에서는 ../data
  let data;
  for (const path of ["data/dashboard.json", "../data/dashboard.json"]) {
    try {
      const r = await fetch(path, { cache: "no-cache" });
      if (r.ok) { data = await r.json(); break; }
    } catch (_) { /* 다음 경로 시도 */ }
  }
  if (!data) { $("updated").textContent = t("load_fail"); return; }
  TR = data.tr || {};

  // ---------- 헤더 ----------
  if (data.debut_date) {
    const days = Math.round((Date.parse(todayKst) - Date.parse(data.debut_date)) / 86400000) + 1;
    $("dday").textContent = `D+${days}`;
    $("debut").textContent = t("debut", { d: data.debut_date.replaceAll("-", ".") });
  }
  $("updated").textContent = data.updated_at ? t("last", { t: data.updated_at.slice(0, 16).replace("T", " ") }) : t("not_yet");
  // 오늘 방문 수 (워커 /visits) — 머리 줄에 작게
  if (data.push && data.push.api) fetch(`${data.push.api.replace(/\/$/, "")}/visits`).then((r) => r.json()).then((v) => {
    if (!(v && v.today > 0)) return;
    const txt = `👀 ${t("visit_today", { n: Number(v.today).toLocaleString(locale) })}`;
    $("visitN").textContent = ` · ${txt}`; $("visitN").hidden = false;   // PC 머리 줄
    $("visitFoot").textContent = txt; $("visitFoot").hidden = false;       // 폰은 머리 줄이 숨겨져서 맨 아래에도
  }).catch(() => {});
  if (data.feedback_url) { $("feedback").href = data.feedback_url; $("feedback").hidden = false; }

  // ---------- 영상 카드 ----------
  const ymd = (iso) => (iso ? kstFmt.format(new Date(iso)).replaceAll("-", ".") : "");
  // 업로드 3일(72시간) 이내 = NEW, 7일 이내는 'N시간 전/N일 전'
  const NEW_HOURS = 72;
  const ageHours = (iso) => (iso ? (Date.now() - Date.parse(iso)) / 3600000 : Infinity);
  const isNew = (v) => ageHours(v.published_at) <= NEW_HOURS;
  function when(iso) {
    const h = ageHours(iso);
    if (h < 1) return t("just_now");
    if (h < 24) return t("hours_ago", { n: Math.floor(h) });
    if (h < 24 * 7) return t("days_ago", { n: Math.floor(h / 24) });
    return ymd(iso);
  }
  const catLabel = (c) => t(`cat.${c}`);
  // '봤어요': 카드를 눌러 영상을 열면 자동 체크, ✓ 버튼으로 직접 켜고 끄기
  const seen = new Set(pref.get("seen", []));
  const saveSeen = () => pref.set("seen", [...seen].slice(-3000));
  function setSeen(id, on) {
    if (on) seen.add(id); else seen.delete(id);
    saveSeen();
    document.querySelectorAll(`.video[data-id="${CSS.escape(id)}"]`).forEach((c) => c.classList.toggle("seen", on));
  }
  // 💜 찜: ♡ 버튼 → 영상 탭 '찜한 영상' (이 기기에 저장, 최근 찜한 게 앞)
  let fav = pref.get("fav", []);
  if (!Array.isArray(fav)) fav = [];
  let renderFav = () => {};
  function setFav(id, on) {
    fav = fav.filter((x) => x !== id);
    if (on) fav.push(id);
    pref.set("fav", fav.slice(-500));
    document.querySelectorAll(`.video[data-id="${CSS.escape(id)}"]`).forEach((c) => c.classList.toggle("faved", on));
    if (on) window.__stEv?.("fav");
    renderFav();
  }
  // 쇼츠 세로 썸네일 (oardefault: 쇼츠 세로 원본, 없으면 hqdefault 가운데) + 뒤에 흐린 배경
  function shortThumb(id) {
    const hq = `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`;
    const sv = el("img", { class: "sv", src: `https://i.ytimg.com/vi/${encodeURIComponent(id)}/oardefault.jpg`, alt: "", loading: "lazy" });
    // 세로 썸네일이 없으면 유튜브가 오류 대신 120×90 회색 '…' 그림을 줌 → 그때도 hqdefault 가운데로
    // 세로 썸네일 없으면 hqdefault(4:3, 위아래·양옆 검은 띠) 가운데만 크게 잘라서 — 검은 띠 안 보이게
    const fb = () => { if (sv.src !== hq) { sv.src = hq; sv.classList.add("sv-hq"); } };
    sv.addEventListener("error", fb);
    sv.addEventListener("load", () => { if (sv.naturalWidth <= 120) fb(); });
    return [el("img", { class: "sv-bg", src: thumbUrl(id), alt: "", loading: "lazy", "aria-hidden": "true" }), sv];
  }
  function videoCard(v, chipText, ...extra) {
    const fresh = isNew(v);
    const check = el("button", { class: "seen-btn", type: "button", "aria-label": t("seen") }, "✓");
    check.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); setSeen(v.id, !seen.has(v.id)); });
    const heart = el("button", { class: "fav-btn", type: "button", "aria-label": t("fav") });
    heart.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); setFav(v.id, !fav.includes(v.id)); });
    const card = el("a", { class: `video${fresh ? " is-new" : ""}${seen.has(v.id) ? " seen" : ""}${fav.includes(v.id) ? " faved" : ""}`, "data-id": v.id,
                           href: ytUrl(v.id), target: "_blank", rel: "noopener" },
      el("div", { class: `thumb${v.short ? " thumb-v" : ""}` },
        ...(v.short ? shortThumb(v.id) : [el("img", { src: thumbUrl(v.id), alt: "", loading: "lazy" })]),
        fresh ? el("span", { class: "new" }, "NEW") : null,
        v.short ? el("span", { class: "badge" }, t("short")) : null,
        heart, check),
      el("div", { class: "t" }, v.title),
      el("div", { class: "m" }, chipText ? el("span", { class: "chip" }, chipText) : null,
        el("span", { title: ymd(v.published_at), class: fresh ? "when-new" : "" }, when(v.published_at)),
        v.channel ? ` · ${v.channel}` : null),
      el("div", { class: "m" }, t("views", { v: fmt(v.views) }), v.delta ? " · " : null, deltaSpan(v.delta)),
      ...extra,
    );
    card.addEventListener("click", () => setSeen(v.id, true));
    return card;
  }

  // ---------- 한눈에 ----------
  for (const k of $("kpis") ? data.kpis : []) {
    const sub = k.key === "mv_total" ? t("kpi.mv_count", { n: k.count })
      : k.key === "fancam_total" ? t("kpi.fancam_count", { n: k.count }) : k.sub;
    $("kpis").append(el("div", { class: "card kpi" },
      el("div", { class: "label" }, k.key ? t(`kpi.${k.key}`) : k.label),
      el("div", { class: "value" }, fmt(k.value)),
      el("div", { class: "sub" }, sub, k.delta ? " · " : null, deltaSpan(k.delta)),
    ));
  }


  function upcomingBirthdays(days = 30) {
    const out = [];
    const today = Date.parse(todayKst);
    const year = +todayKst.slice(0, 4);
    for (const m of data.members || []) {
      if (!/^\d{2}-\d{2}$/.test(m.birthday || "")) continue;
      for (const y of [year, year + 1]) {
        const date = `${y}-${m.birthday}`;
        const diff = Math.round((Date.parse(date) - today) / 86400000);
        if (diff >= 0 && diff <= days) {
          out.push({ date, type: t("ev.birthday"), title: t("birthday_ev", { name: m.name, dd: diff ? `D-${diff}` : "D-DAY" }), member: m.name });
          break;
        }
      }
    }
    return out;
  }
  // 달력 칸에 들어갈 짧은 이름 (음방은 팬들이 부르는 줄임말)
  const SHORT_KO = { 뮤직뱅크: "뮤뱅", 인기가요: "인가", 음악중심: "음중", 엠카운트다운: "엠카", 쇼챔피언: "쇼챔", 더쇼: "더쇼",
    "SHOW K-POP": "쇼K팝", "케이팝업 차트쇼": "케팝업", "KBS 가요대축제": "가요대축제", "SBS 가요대전": "가요대전" };
  const SHORT_EN = { 뮤직뱅크: "MBank", 인기가요: "Inki", 음악중심: "MCore", 엠카운트다운: "MCD", 쇼챔피언: "SChamp", 더쇼: "TheShow",
    "SHOW K-POP": "SKPop", "케이팝업 차트쇼": "KPopUp", "KBS 가요대축제": "KBS SF", "SBS 가요대전": "SBS GD" };
  // 영상·음원 링크 버튼 순서: MV 먼저, 그다음 해외 음원·Stationhead (JSON이 이름순으로 섞어서)
  const LINK_ORDER = ["MV", "INFINITE MV", "멜론", "지니", "벅스", "FLO", "Spotify", "Apple Music", "YouTube Music", "Stationhead"];
  const linkRank = (k) => { const i = LINK_ORDER.indexOf(k); return i < 0 ? 99 : i; };
  const short = (show) => (!show ? "" : LANG === "ko" ? SHORT_KO[show] || show : SHORT_EN[show] || tc(show));
  const shortOf = (e) => {
    if (e.short) return tc(e.short);
    if (e.member) return e.member;
    if (e.key === "anniv_days") return `D+${e.n}`;
    if (e.key === "anniv_debut") return "DEBUT";
    if (e.key === "anniv_years") return `${e.n}${LANG === "ko" ? "주년" : "y"}`;
    const m = /^(.+) 출연$/.exec(e.title || "");
    if (m) return short(m[1]);
    return tx(e).replace(/^[^\p{L}\p{N}]+/u, "").slice(0, 8);
  };
  // 같은 시각에 같은 곳(방송·앱)에서 마감하는 투표는 한 줄로: 🗳 더쇼 투표 (애프터) · 핫 스테이지 · 팬픽캠 · 엔딩요정
  const voteBuckets = new Map();
  for (const v of data.votes || []) {
    const k = [v.end, v.show, v.app].join("|");
    if (!voteBuckets.has(k)) voteBuckets.set(k, []);
    voteBuckets.get(k).push(v);
  }
  const voteEvents = [...voteBuckets.values()].map((vs) => {
    const v = vs[0];
    const base = { date: v.end.slice(0, 10), time: v.end.slice(11), type: t("votes"), short: short(v.show) || t("votes"), vote: true };
    if (vs.length === 1) return { ...base, title: `🗳 ${[tc(v.show), tc(v.title)].filter(Boolean).join(" ")}`, url: v.url, app: v.app };
    // 제목 끝의 같은 말('투표 (애프터)')은 묶음 제목으로, 앞부분은 각 링크 이름으로
    const words = vs.map((x) => tc(x.title).split(" "));
    let n = 0;
    while (words.every((w) => w.length > n + 1 && w[w.length - 1 - n] === words[0][words[0].length - 1 - n])) n++;
    const tail = n ? words[0].slice(-n).join(" ") : "";
    return { ...base, title: `🗳 ${[tc(v.show), tail].filter(Boolean).join(" ")}`,
      parts: vs.map((x, i) => ({ label: (n ? words[i].slice(0, -n) : words[i]).join(" "), url: x.url })) };
  }).reduce((out, e) => {  // 같은 투표를 여러 앱에서 하면 한 줄로 + 앱 이름 (HMA: 후즈팬·엠넷플러스·쿠궁)
    const same = !e.parts && out.find((x) => !x.parts && x.date === e.date && x.time === e.time && x.title === e.title);
    if (same) same.apps.push(e.app); else out.push({ ...e, apps: [e.app] });
    return out;
  }, []).map(({ app, apps, ...e }) => (apps.filter(Boolean).length > 1
    ? { ...e, title: `${e.title} — ${apps.filter(Boolean).map((a) => tc(a).replace(/\s*\(.*\)$/, "")).join(" · ")}` } : e));
  // AD_NO_SCHED_V1 (12/23): 광고·서포트는 며칠~몇 주 걸려 있는 거라 일정에선 빼고 응원 탭 팬 이벤트·멤버 프로필에만
  const supportEvents = (data.supports || []).filter((x) => !x.tbd && x.start >= todayKst && !["광고", "서포트", "나눔"].includes(x.kind)).map((x) => ({
    date: x.start, type: x.kind, title: `☕ ${[x.member, x.title].filter(Boolean).join(" ")}`, url: x.url,
  }));
  // 일정 구분: 방송(음방·라이브) / 기념일(생일·데뷔 기념일) / 기타(투표 마감·서포트·발매 등)
  const groupOf = (e) => (e.member || e.anniv || e.type === "기념일" ? "anniv"
    : ["음방", "라이브", "라디오"].includes(e.type) || /출연$/.test(e.title || "") ? "show" : "etc");
  // 시간이 없는 음방 일정은 투표 가이드의 방송 시간(예: '금 17:15 · KBS2')으로 채우기
  const showTime = {};
  for (const v of data.howto?.voting || []) { const m = /(\d{1,2}:\d{2})/.exec(v.when || ""); if (m) showTime[v.show] = m[1]; }
  const prerecEvents = (data.prerecs || []).map((v) => ({
    date: v.start.slice(0, 10), time: v.start.slice(11), type: t("prerec"),
    title: `📝 ${t("prerec_title", { show: tc(v.show) })}`, url: v.url || v.source, short: `${short(v.show)}✍`,
  }));
  // 지난 일정도 달력에 남김 — 목록·개수·'다가오는 일정'은 오늘 이후만 (upcomingEvents)
  const allEvents = [...(data.events || []), ...upcomingBirthdays(), ...voteEvents, ...supportEvents, ...prerecEvents]
    .map((e) => {
      const show = /^(.+) 출연$/.exec(e.title || "")?.[1];
      return { ...e, group: groupOf(e), time: e.time || (show && showTime[show]) || e.time };
    })
    .sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
  // 같은 날 같은 총공(시간만 다른 것)은 한 줄로 — '멜론 스밍·다운 총공 06:00~08:00 · 11:30~13:30 …'
  {
    const seen = {};
    for (let i = 0; i < allEvents.length; i++) {
      const e = allEvents[i];
      const m = e.type === "총공" && /^(.*?)\s*\(~(\d\d:\d\d)\)\s*$/.exec(e.title || "");
      if (!m) continue;
      const k = `${e.date}|${m[1]}`, part = { label: `${e.time || ""}~${m[2]}`, url: e.url };
      if (seen[k]) { seen[k].parts.push(part); allEvents.splice(i--, 1); continue; }
      allEvents[i] = seen[k] = { ...e, title: m[1], url: "", parts: [part] };
    }
  }
  const upcomingEvents = allEvents.filter((e) => e.date >= todayKst);
  // 달력에 넣을 생일은 보는 달 기준으로 (목록은 30일 이내만)
  const birthdaysIn = (y, mo) => (data.members || []).filter((m) => (m.birthday || "").startsWith(String(mo).padStart(2, "0") + "-"))
    .map((m) => ({ date: `${y}-${m.birthday}`, type: t("ev.birthday"), title: `🎂 ${t("ev.birthday")} · ${m.name}`, member: m.name, group: "anniv" }));

  const EV_GROUPS = [["all", "ev_all"], ["show", "ev_show_g"], ["anniv", "ev_anniv_g"], ["etc", "ev_etc_g"]];
  let evGroup = pref.get("evGroup", "all");
  let evView = pref.get("evView", "cal");  // 달력이 기본
  const todayD = new Date(`${todayKst}T00:00:00Z`);
  let calY = todayD.getUTCFullYear(), calM = todayD.getUTCMonth() + 1, calSel = todayKst;
  let calFold = pref.get("calFold", true);
  const evTabs = el("div", { class: "filter-row ev-tabs" });
  const viewBtn = el("button", { type: "button", class: "ev-view" });
  const calBox = el("div", { class: "cal" });
  let hideStream = pref.get("hideStream", false);  // 총공 숨기기
  const pass = (e) => (evGroup === "all" || e.group === evGroup) && !(hideStream && e.type === "총공");

  // 일정 색: 음방(show)·생일(anniv)·투표(vote)·공식 행사(event)·팬 총공·스밍(fan) — 달력 칸과 목록 칩 같이
  const evCls = (e) => `ev-${e.group}${e.group === "etc" ? (e.vote ? " ev-vote" : e.type === "총공" || e.short === "스밍" ? " ev-fan" : " ev-event") : ""}`;

  function evItem(e) {
    const d = new Date(`${e.date}T00:00:00Z`);
    const wd = t("weekdays");
    const isToday = e.date === todayKst;
    const whenEl = el("div", { class: "when" },
      isToday ? el("span", { class: "today" }, t("today")) : el("b", {}, `${d.getUTCMonth() + 1}.${d.getUTCDate()}`),
      ` (${wd[d.getUTCDay()]})`, e.time ? ` ${e.time}` : null,
      e.time && localOf(e.date, e.time) ? el("span", { class: "local-t" }, localOf(e.date, e.time)) : null);
    let title;
    if (e.member) {
      title = el("button", { type: "button", class: "linklike" }, e.title);
      const mem = data.members.find((x) => x.name === e.member);
      title.addEventListener("click", () => openMember(mem));
    } else {
      title = e.url ? ext(e.url, tx(e)) : el("span", {}, tx(e));
    }
    if (e.parts) title = el("span", {}, tx(e), " ", ...e.parts.flatMap((p, i) => [i ? " · " : "", p.url ? ext(p.url, p.label) : p.label]));
    title.classList.add("what");
    const live = e.type === "음방" && e.date >= todayKst ? liveLink(e.title) : null;
    return el("li", { class: `ev-${e.group}` }, whenEl, el("div", {}, e.type ? el("span", { class: `chip ${evCls(e)}` }, tc(e.type)) : null, title, live, tipBy(e)));
  }

  // 팬 제보 크레딧 — yml 항목의 credit: "@아이디" (의견·제보 폼에서 아이디를 적은 경우)
  function tipBy(x) {
    return x && x.credit ? el("div", { class: "muted small tip-by" }, t("tip_by", { who: x.credit })) : null;
  }

  function monthEvents(y, mo) {
    const pre = `${y}-${String(mo).padStart(2, "0")}`;
    const seenB = new Set(allEvents.filter((e) => e.member).map((e) => e.date + e.member));
    return [...allEvents.filter((e) => e.date.startsWith(pre)),
      ...birthdaysIn(y, mo).filter((b) => !seenB.has(b.date + b.member))].filter(pass);
  }

  function renderCal() {
    const evs = monthEvents(calY, calM);
    const byDay = {};
    for (const e of evs) (byDay[e.date] ||= []).push(e);
    const first = new Date(Date.UTC(calY, calM - 1, 1));
    const days = new Date(Date.UTC(calY, calM, 0)).getUTCDate();
    const prev = el("button", { type: "button", class: "cal-nav", "aria-label": "‹" }, "‹");
    const next = el("button", { type: "button", class: "cal-nav", "aria-label": "›" }, "›");
    prev.addEventListener("click", () => { calM -= 1; if (calM < 1) { calM = 12; calY -= 1; } calSel = ""; renderCal(); });
    next.addEventListener("click", () => { calM += 1; if (calM > 12) { calM = 1; calY += 1; } calSel = ""; renderCal(); });
    const monthName = new Intl.DateTimeFormat(LOCALES[LANG], { year: "numeric", month: "long", timeZone: "UTC" }).format(first);
    const grid = el("div", { class: "cal-grid" }, ...t("weekdays").map((w, i) => el("div", { class: `cal-wd${i === 0 ? " sun" : i === 6 ? " sat" : ""}` }, w)));
    // 접힌 상태(이번 달·기본 보기)는 오늘이 있는 주부터 2주만
    const thisMonth = calY === todayD.getUTCFullYear() && calM === todayD.getUTCMonth() + 1;
    const folded = calFold && thisMonth;
    const lead = first.getUTCDay();
    const weekOf = (d) => Math.floor((lead + d - 1) / 7);
    const showWeeks = folded ? [weekOf(todayD.getUTCDate()), weekOf(todayD.getUTCDate()) + 1] : null;
    const visible = (d) => !showWeeks || showWeeks.includes(weekOf(d));
    if (!folded) for (let i = 0; i < lead; i++) grid.append(el("div", { class: "cal-cell empty" }));
    else for (let i = 0; i < lead && showWeeks[0] === 0; i++) grid.append(el("div", { class: "cal-cell empty" }));
    for (let d = 1; d <= days; d++) {
      if (!visible(d)) continue;
      const iso = `${calY}-${String(calM).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const list = byDay[iso] || [];
      // 칸에는 같은 이름(총공·총공)은 한 번만
      // 공식 일정(음방·행사·투표·생일)이 앞, 팬 총공·스밍은 뒤
      const isFan = (e) => e.type === "총공" || e.short === "스밍";
      const chips = [...new Map(list.map((e) => [`${e.group}|${shortOf(e)}`, e])).values()]
        .sort((a, b) => isFan(a) - isFan(b));
      const cell = el("button", { type: "button", class: `cal-cell${iso === todayKst ? " is-today" : ""}${iso === calSel ? " is-sel" : ""}${iso < todayKst ? " past" : ""}`,
        "aria-label": `${iso} ${list.length}` },
        el("span", { class: "cal-d" }, String(d)),
        el("span", { class: "cal-evs" }, ...chips.slice(0, 2).map((e) => el("span", { class: `cal-ev ${evCls(e)}` }, shortOf(e))),
          chips.length > 2 ? el("span", { class: "cal-more" }, `+${chips.length - 2}`) : null));
      cell.addEventListener("click", () => { calSel = iso; renderCal(); });
      grid.append(cell);
    }
    // 고른 날 일정, 없으면 이 달 남은 일정 (지난 달이면 그 달 일정 전체)
    const sel = calSel ? (byDay[calSel] || []) : [];
    const pastMonth = `${calY}-${String(calM).padStart(2, "0")}` < todayKst.slice(0, 7);
    const rest = evs.filter((e) => pastMonth || e.date >= (calSel || todayKst)).sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
    const list = calSel && sel.length ? sel : rest.slice(0, 6);
    const foldBtn = thisMonth ? el("button", { type: "button", class: "cal-fold" }, calFold ? `${t("cal_more")} ▾` : `${t("cal_less")} ▴`) : null;
    foldBtn?.addEventListener("click", () => { calFold = !calFold; pref.set("calFold", calFold); renderCal(); });
    calBox.replaceChildren(
      ...[el("div", { class: "cal-head" }, prev, el("b", {}, monthName), next),
        grid, foldBtn].filter(Boolean),
      el("div", { class: "cal-sub muted small" }, (calSel && sel.length) || pastMonth ? "" : t("cal_upcoming")),
      el("ul", { class: "events" }, ...(list.length ? list.map(evItem) : [el("li", { class: "empty" }, "–")])));
  }

  function renderEvents() {
    const up = upcomingEvents.filter((e) => !(hideStream && e.type === "총공"));
    const hs = upcomingEvents.some((e) => e.type === "총공")
      ? el("button", { type: "button", class: `ev-hide${hideStream ? " on" : ""}` }, hideStream ? t("ev_show_stream") : t("ev_hide_stream")) : null;
    hs?.addEventListener("click", () => { hideStream = !hideStream; pref.set("hideStream", hideStream); renderEvents(); });
    evTabs.replaceChildren(...EV_GROUPS.filter(([k]) => k === "all" || allEvents.some((e) => e.group === k)).map(([k, label]) => {
      const n = k === "all" ? up.length : up.filter((e) => e.group === k).length;
      const b = el("button", { type: "button", class: k === evGroup ? "on" : "" }, `${t(label)} ${n}`);
      b.addEventListener("click", () => { evGroup = k; pref.set("evGroup", k); renderEvents(); });
      return b;
    }), ...(hs ? [hs] : []));
    viewBtn.textContent = evView === "cal" ? `☰ ${t("ev_list")}` : `📅 ${t("ev_cal")}`;
    if (evView === "cal") {
      $("events").hidden = true; calBox.hidden = false; renderCal();
    } else {
      calBox.hidden = true; $("events").hidden = false;
      const list = upcomingEvents.filter(pass).slice(0, 10);
      $("events").replaceChildren(...(list.length ? list.map(evItem) : [el("li", { class: "empty" }, "–")]));
    }
  }
  viewBtn.addEventListener("click", () => { evView = evView === "cal" ? "list" : "cal"; pref.set("evView", evView); renderEvents(); });
  if (evGroup !== "all" && !allEvents.some((e) => e.group === evGroup)) evGroup = "all";
  const evHead = $("eventsSection").querySelector(".sec-head");
  evHead.insertBefore(viewBtn, evHead.querySelector(".see-all"));
  // 🖼 이번 주 일정 이미지 (1080×1350) — 저장·공유용. 팬들이 퍼 나르면 X 비용 없이 사이트가 알려짐
  {
    const end7 = new Date(Date.parse(`${todayKst}T00:00:00Z`) + 6 * 864e5).toISOString().slice(0, 10);
    const week = upcomingEvents.filter((e) => e.date <= end7);
    if (week.length) {
      const weekImg = () => {
        const W = 1080, H = 1350, c = document.createElement("canvas");
        c.width = W; c.height = H;
        const x = c.getContext("2d"), F = getComputedStyle(document.body).fontFamily, wd = t("weekdays");
        const md = (s_) => { const d = new Date(`${s_}T00:00:00Z`); return `${d.getUTCMonth() + 1}.${d.getUTCDate()}`; };
        const bg = x.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, "#efeaff"); bg.addColorStop(1, "#ffe9f3");
        x.fillStyle = bg; x.fillRect(0, 0, W, H);
        x.fillStyle = "#6c4cf5"; x.font = `700 34px ${F}`; x.fillText("A2O SOUL", 90, 130);
        x.fillStyle = "#16161d"; x.font = `800 68px ${F}`; x.fillText(t("wi_title"), 90, 215);
        x.fillStyle = "#6b6b7b"; x.font = `600 32px ${F}`; x.fillText(`${md(todayKst)} – ${md(end7)} · KST`, 90, 265);
        const MAX = 10, list = week.slice(0, MAX), top = 310, rowH = Math.min(86, (H - top - 150) / list.length);
        let prev = "";
        list.forEach((e, i) => {
          const y = top + i * rowH, mid = y + rowH / 2, d = new Date(`${e.date}T00:00:00Z`);
          x.fillStyle = "rgba(255,255,255,.92)"; x.beginPath(); x.roundRect(80, y + 5, W - 160, rowH - 10, 20); x.fill();
          if (e.date !== prev) {  // 같은 날은 날짜 한 번만
            x.fillStyle = e.date === todayKst ? "#e5484d" : "#6c4cf5"; x.font = `800 30px ${F}`;
            x.fillText(e.date === todayKst ? t("today") : `${md(e.date)} (${wd[d.getUTCDay()]})`, 110, mid + 11);
          }
          prev = e.date;
          x.fillStyle = "#6b6b7b"; x.font = `600 28px ${F}`; x.fillText(e.time || "", 300, mid + 10);
          const name = tx(e).replace(/\s+/g, " ").replace(/\s*D[-+]\d+$/, "");  // 생일 D-1 같은 남은 날 표시는 이미지에선 빼기
          let f = 32, room = W - 160 - (400 - 80) - 30;
          do { x.font = `700 ${f}px ${F}`; } while (x.measureText(name).width > room && --f > 22);
          let txt = name;
          while (x.measureText(txt).width > room && txt.length > 4) txt = txt.slice(0, -2);
          x.fillStyle = "#16161d"; x.fillText(txt === name ? name : `${txt}…`, 400, mid + f * 0.35);
        });
        x.fillStyle = "#6b6b7b"; x.font = `600 28px ${F}`;
        if (week.length > MAX) x.fillText(t("wi_more", { n: week.length - MAX }), 90, H - 90);
        x.textAlign = "right"; x.fillStyle = "#6c4cf5"; x.font = `700 30px ${F}`; x.fillText("a2osoul-tracker.com", W - 90, H - 90);
        return c;
      };
      const wb = el("button", { type: "button", class: "ev-view wi-btn", "aria-label": t("wi_btn") }, "🖼", el("span", { class: "wi-l" }, ` ${t("wi_btn")}`));
      // 폰: 공유 창(인스타·카톡·X) / PC: 미리보기 창에서 이미지 복사·저장·𝕏 올리기 (PC 공유 창은 앱이 적어서)
      const wText = () => `A2O SOUL ${t("wi_title")} 📅`;
      const wUrl = shareLink("overview");
      wb.addEventListener("click", async () => {
        const cv = weekImg();
        const blob = await new Promise((r) => cv.toBlob(r, "image/png"));
        ev("act:share.week");
        const file = new File([blob], `a2osoul-week-${todayKst}.png`, { type: "image/png" });
        if (MOBILE && navigator.canShare && navigator.canShare({ files: [file] })) {
          try { await navigator.share({ files: [file], text: `${wText()}\n${wUrl}` }); return; } catch (e) { if (e.name === "AbortError") return; }
        }
        const save = () => { const a = el("a", { href: URL.createObjectURL(blob), download: file.name }); a.click(); };
        const copy = async () => { try { await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]); return true; } catch (_) { return false; } };
        const msg = el("p", { class: "wi-msg muted small", role: "status" });
        const b1 = el("button", { type: "button", class: "more" }, `📋 ${t("wi_copy")}`);
        const b2 = el("button", { type: "button", class: "more" }, `💾 ${t("wi_save")}`);
        const b3 = el("button", { type: "button", class: "install" }, `𝕏 ${t("wi_x")}`);
        b1.onclick = async () => { msg.textContent = (await copy()) ? t("wi_copied") : t("wi_copy_fail"); };
        b2.onclick = () => { save(); msg.textContent = t("wi_saved"); };
        b3.onclick = async () => {
          const ok = await copy();
          if (!ok) save();
          msg.textContent = ok ? t("wi_x_paste") : t("wi_x_attach");
          window.open("https://x.com/intent/tweet?text=" + encodeURIComponent(wText()) + "&url=" + encodeURIComponent(wUrl) + "&hashtags=A2OSOUL", "_blank", "noopener");
        };
        const dlg = el("dialog", { class: "wi-dlg" },
          el("div", { class: "dlg-head" }, el("h2", {}, `🖼 ${t("wi_title")}`), (() => { const x_ = el("button", { type: "button", class: "dlg-close", "aria-label": "close" }, "✕"); x_.onclick = () => dlg.close(); return x_; })()),
          el("img", { class: "wi-prev", src: cv.toDataURL("image/png"), alt: t("wi_title") }),
          el("div", { class: "wi-act" }, b1, b2, b3), msg);
        dlg.addEventListener("close", () => dlg.remove());
        dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
        document.body.append(dlg); dlg.showModal();
      });
      evHead.insertBefore(wb, viewBtn);
      window.__weekImg = weekImg;  // 미리보기 확인용
    }
  }
  $("events").before(evTabs);
  $("events").after(calBox);
  renderEvents();

  // 📅 오늘 일정 한 줄 (홈 맨 위, 설문: 다들 제일 많이 쓰는 기능) — 누르면 일정 칸으로
  {
    const todays = allEvents.filter((e) => e.date === todayKst && !(hideStream && e.type === "총공"))
      .sort((a, b) => (a.time || "99") < (b.time || "99") ? -1 : 1);
    const nxt = upcomingEvents.find((e) => e.date > todayKst);
    const lab = (e) => `${e.time ? `${e.time} ` : ""}${shortOf(e)}`;
    const nowHM = new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16);  // 지난 일정은 흐리게
    const box = $("todaySum");
    box.replaceChildren(el("span", { class: "ts-h" }, `📅 ${todays.length ? t("today_ev", { n: todays.length }) : t("today_none")}`),
      el("span", { class: "ts-list" }, ...(todays.length
        ? [...todays.slice(0, 4).map((e) => el("span", { class: `ts-i${e.time && e.time < nowHM ? " ts-past" : ""}` }, lab(e))), todays.length > 4 ? el("span", { class: "ts-more" }, `+${todays.length - 4}`) : null]
        : nxt ? [el("span", { class: "ts-next", title: tx(nxt) }, t("next_ev", { d: nxt.date.slice(5).replace("-", "."), v: `${nxt.time ? `${nxt.time} ` : ""}${tx(nxt)}` }))] : [])),
      el("span", { class: "ts-go" }, "›"));
    box.onclick = () => $("eventsSection").scrollIntoView({ behavior: "smooth", block: "start" });
    box.hidden = !todays.length && !nxt;
  }
  // 📈 어제보다 한 줄 — 최애를 골랐으면 최애 직캠 하루 증가 먼저, 아니면 MV·직캠 전체 / 아래 줄: 가장 가까운 MV 조회수 목표까지 남은 수
  //   (멤버끼리 비교·순위는 안 보여 줌). 누르면 응원 탭 현황으로
  const drawTodayNum = () => {
    const box = $("todayNum");
    if (!box) return;
    const kp = Object.fromEntries((data.kpis || []).map((k) => [k.key, k]));
    const me = (data.members || []).find((m) => m.name === pref.get("bias", ""));
    const items = (me ? [[`⭐ ${me.name} ${t("cat.fancam")}`, me.fancam_delta], ["MV", kp.mv_total && kp.mv_total.delta]]
      : [["MV", kp.mv_total && kp.mv_total.delta], [t("cat.fancam"), kp.fancam_total && kp.fancam_total.delta]]).filter(([, v]) => v > 0);
    const goal = (data.mvs || []).filter((v) => v.forecast && v.forecast.target > v.views)
      .map((v) => ({ v, left: v.forecast.target - v.views })).sort((a, b) => a.left - b.left)[0];
    const song = goal ? (((goal.v.title || "").match(/['‘’]([^'‘’]+)['‘’]/) || [])[1] || "MV") + (/INFINITE/i.test(goal.v.title) ? " INFINITE" : "") : "";
    box.replaceChildren(el("span", { class: "ts-h" }, `📈 ${t("tn_h")}`),
      el("span", { class: "ts-list" }, ...items.map(([k, v]) => el("span", { class: "tn-i" }, `${k} `, el("b", {}, `+${compact.format(v)}`)))),
      el("span", { class: "ts-go" }, "›"),
      goal ? el("span", { class: "tn-goal" }, `🎯 ${t("tn_goal", { s: song, t: compact.format(goal.v.forecast.target), n: compact.format(goal.left) })}`) : null);
    box.hidden = !items.length && !goal;
    box.onclick = () => { location.hash = "#cheer"; setTimeout(() => $("chartsSec")?.scrollIntoView({ behavior: "smooth", block: "start" }), 150); };
  };
  window.drawTodayNum = drawTodayNum;
  drawTodayNum();
  if ($("todayBox")) $("todayBox").hidden = $("todaySum").hidden && $("todayNum").hidden;
  // 🔗 바로가기 칩 (설문: 가이드·멤버별 모음·번역·해외 팬 이벤트를 '있는데 못 찾음') — 항상 보이게 홈 위쪽에 한 줄
  if ($("quickLinks")) {
    const go = (hash, sec) => () => { location.hash = hash; if (sec) setTimeout(() => $(sec)?.scrollIntoView({ behavior: "smooth", block: "start" }), 150); };
    const me = pref.get("bias", "");
    const chips = [
      ["📖", t("ql_guide"), go("#cheer", "howtoSec"), !!$("howtoSec")],
      ["👥", me ? t("ql_bias", { m: (data.members.find((m) => m.name === me) || {}).ko && LANG === "ko" ? data.members.find((m) => m.name === me).ko : me }) : t("ql_members"), go(me ? `#member/${encodeURIComponent(me)}` : "#members"), true],
      ["🌐", t("ql_tr"), go("#notice"), LANG !== "ko"],  // 한국어 화면은 번역이 필요 없음
      ["🌏", t("ql_events"), go("#collab"), LANG !== "ko" && !!$("collabSec")],
    ].filter((x) => x[3]);
    $("quickLinks").replaceChildren(...chips.map(([ico, label, fn]) => { const b = el("button", { type: "button", class: "ql" }, `${ico} ${label}`); b.onclick = fn; return b; }));
    $("quickLinks").hidden = !chips.length;
    // PC: 왼쪽 세로 메뉴(넓은 화면) 또는 탭 줄 오른쪽(중간 화면, 칩 2개일 때)으로 — 홈 줄 하나 덜 차지
    if (!MOBILE && $("tabs") && (WIDE || chips.length <= 2)) $("tabs").append($("quickLinks"));
  }
  // 📖 스밍·투표 가이드 바로가기 (설문: 가이드 요청 많은데 응원 탭 안쪽이라 못 찾음) — 한 번 열어 보면 숨김
  // PROMISE_V1 (12/31): 📝 2027 소울 다짐서 띠 — 1/8~1/10
  if ($("prLink") && todayKst >= "2027-01-08" && todayKst <= "2027-01-10") {
    const S = { ko: ["2027 소울 다짐서", "최애 앞에서 올해 다짐 세 가지 쓰기 · 1/10까지"], en: ["2027 SOUL Promise", "Three fan promises for your bias · until Jan 10"], ja: ["2027 SOUL 誓約書", "推しの前で3つの誓い・1/10まで"], zh: ["2027 SOUL 决心书", "在本命面前写下三个决心 · 1/10 截止"],
      es: ["Promesa SOUL 2027", "Tres promesas para tu bias · hasta el 10/1"], id: ["Janji SOUL 2027", "Tiga janji untuk bias-mu · sampai 10/1"], th: ["คำสัญญา SOUL 2027", "สามคำสัญญาต่อหน้าเมน · ถึง 10 ม.ค."], pt: ["Promessa SOUL 2027", "Três promessas para o seu bias · até 10/1"],
      fil: ["2027 SOUL Promise", "Tatlong promise para sa bias mo · hanggang Ene 10"], vi: ["Lời hứa SOUL 2027", "Ba lời hứa trước bias · đến 10/1"] }[LANG] || ["2027 SOUL Promise", "Three fan promises for your bias · until Jan 10"];
    $("prLink").replaceChildren(el("span", { class: "sl-i", "aria-hidden": "true" }, "📝"), el("span", { class: "sl-t" }, el("b", {}, S[0]), el("small", {}, S[1])), el("span", { "aria-hidden": "true" }, "›"));
    $("prLink").hidden = false;
  }
  // NEWYEAR_V1 (12/31): 🌅 2027 신년운세 띠 — 1/3까지
  if ($("nyLink") && todayKst <= "2027-01-03") {
    const S = { ko: ["2027 신년운세", "복주머니를 고르면 멤버가 운세를 전해 줘요 · 1/3까지"], en: ["2027 New Year Fortune", "Pick a lucky pouch, meet a member · until Jan 3"], ja: ["2027年 新年運勢", "福袋を選んで運勢を受け取ろう・1/3まで"], zh: ["2027 新年运势", "选一个福袋，看看是哪位成员 · 1/3 截止"],
      es: ["Fortuna 2027", "Elige una bolsita de la suerte · hasta el 3/1"], id: ["Ramalan Tahun Baru 2027", "Pilih kantong hoki · sampai 3/1"], th: ["ดวงปีใหม่ 2027", "เลือกถุงโชคดี · ถึง 3 ม.ค."], pt: ["Sorte de Ano Novo 2027", "Escolha um saquinho da sorte · até 3/1"],
      fil: ["2027 New Year Fortune", "Pumili ng lucky pouch · hanggang Ene 3"], vi: ["Vận may năm mới 2027", "Chọn một túi may mắn · đến 3/1"] }[LANG] || ["2027 New Year Fortune", "Pick a lucky pouch, meet a member · until Jan 3"];
    $("nyLink").replaceChildren(el("span", { class: "sl-i", "aria-hidden": "true" }, "🌅"), el("span", { class: "sl-t" }, el("b", {}, S[0]), el("small", {}, S[1])), el("span", { "aria-hidden": "true" }, "›"));
    $("nyLink").hidden = false;
  }
  // RECAP_V1 (12/28): 🏫 2026 에투소 생활기록부 띠 — 1/3까지
  if ($("recapLink") && todayKst <= "2027-01-03") {
    const S = { ko: ["2026 에투소 생활기록부", "최애가 담임! 올해 내 덕질 성적표 · 1/3까지"], en: ["2026 A2O SOUL Fan Report Card", "Your bias is your teacher. See your grades · until Jan 3"], ja: ["2026 A2O SOUL推し活通知表", "担任は推し！今年の推し活の成績は？・1/3まで"], zh: ["2026 A2O SOUL粉丝成绩单", "班主任是本命！领取今年的追星成绩单 · 截至1/3"],
      es: ["Boletín Fan A2O SOUL 2026", "Tu bias es tu profe. Mira tus notas · hasta el 3/1"], id: ["Rapor Fan A2O SOUL 2026", "Bias-mu jadi wali kelas. Lihat nilaimu · sampai 3/1"], th: ["สมุดพกแฟน A2O SOUL 2026", "เมนเป็นครูประจำชั้น! มาดูเกรดกัน · ถึง 3 ม.ค."], pt: ["Boletim de Fã A2O SOUL 2026", "Seu bias é o professor. Veja suas notas · até 3/1"],
      fil: ["2026 A2O SOUL Fan Report Card", "Bias mo ang teacher mo. Tingnan ang grades · hanggang Ene 3"], vi: ["Sổ học bạ fan A2O SOUL 2026", "Bias là giáo viên chủ nhiệm. Xem điểm nhé · đến 3/1"] }[LANG] || ["2026 A2O SOUL Fan Report Card", "Your bias is your teacher. See your grades · until Jan 3"];
    $("recapLink").replaceChildren(el("span", { class: "sl-i", "aria-hidden": "true" }, "🏫"), el("span", { class: "sl-t" }, el("b", {}, S[0]), el("small", {}, S[1])), el("span", { "aria-hidden": "true" }, "›"));
    $("recapLink").hidden = false;
  }
  // SANTA_V1 (12/24): 🎅 올해 내 산타는 누구? 띠 — 12/25까지만
  if ($("santaLink") && todayKst <= "2026-12-25") {
    const S = { ko: ["올해 내 산타는 누구?", "질문 3개로 내 산타 만나기"], en: ["Who's your Santa this year?", "Find out in 3 questions"], ja: ["今年の私のサンタは誰？", "3つの質問でサンタに会おう"], zh: ["今年我的圣诞老人是谁？", "3 个问题见到你的圣诞老人"],
      es: ["¿Quién es tu Santa este año?", "Descúbrelo con 3 preguntas"], id: ["Siapa Santa-mu tahun ini?", "Cari tahu lewat 3 pertanyaan"], th: ["ปีนี้ใครเป็นซานต้าของคุณ?", "รู้ได้ใน 3 คำถาม"], pt: ["Quem é o seu Papai Noel?", "Descubra em 3 perguntas"],
      fil: ["Sino ang Santa mo ngayong taon?", "Alamin sa 3 tanong"], vi: ["Santa năm nay của bạn là ai?", "Tìm ra với 3 câu hỏi"] }[LANG] || ["Who's your Santa this year?", "Find out in 3 questions"];
    $("santaLink").replaceChildren(el("span", { class: "sl-i", "aria-hidden": "true" }, "🎅"), el("span", { class: "sl-t" }, el("b", {}, S[0]), el("small", {}, S[1])), el("span", { "aria-hidden": "true" }, "›"));
    $("santaLink").hidden = false;
  }
  if (false && $("guideLink")) {  // 홈 바로가기 칩(📖)으로 바꿈 — 예전 한 줄 안내는 안 씀
    const g = $("guideLink");
    g.replaceChildren(el("span", { class: "gl-t" }, `📖 ${t("guide_link")}`), el("span", { class: "muted small" }, t("guide_link_sub")), el("span", { class: "ts-go" }, "›"));
    g.hidden = false;
    g.onclick = (e) => { e.preventDefault(); pref.set("guideSeen", true); g.hidden = true; location.hash = "#cheer"; setTimeout(() => $("howtoSec")?.scrollIntoView({ behavior: "smooth", block: "start" }), 150); };
  }

  const newCount = data.videos.filter(isNew).length;
  if (newCount) $("recentHead").append(el("span", { class: "new-count" }, `NEW ${newCount}`));
  if (data.recent.length) {
    // 최신 영상: 분류 탭 (전체 · 직캠 · 콘텐츠 · 음방 무대 · MV) — 페이스캠은 직캠으로
    const recCat = (v) => (v.category === "fancam" || /페이스캠|face\s?cam|직캠|fan\s?cam/i.test(v.title || "") ? "fancam" : v.category);
    const RT = ["all", "fancam", "content", "stage", "mv"].filter((k) => k === "all" || data.recent.some((v) => recCat(v) === k));
    let rt = pref.get("recentTab", "all");
    if (!RT.includes(rt)) rt = "all";
    const rtabs = el("div", { class: "filter-row ev-tabs" });
    const drawRecent = () => {
      rtabs.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.k === rt));
      const box = $("recent"); box.replaceChildren();
      box.parentElement.querySelectorAll(".fold-more, .rec-shorts, .rec-h").forEach((b) => b.remove());
      // 쇼츠·세로 영상은 세로 썸네일 한 줄(옆으로 넘김), 롱폼은 가로 썸네일 격자
      const list = data.recent.filter((v) => rt === "all" || recCat(v) === rt);
      const sh = list.filter((v) => v.short), lg = list.filter((v) => !v.short);
      if (sh.length) box.before(el("div", { class: "rec-shorts mem-shorts" }, el("h4", {}, `📱 ${t("fmt.short")} ${sh.length}`),
        el("div", { class: "short-row" }, ...sh.map((v) => videoCard(v, v.member || catLabel(recCat(v)))))));
      if (sh.length && lg.length) box.before(el("h4", { class: "rec-h" }, `🎬 ${t("fmt.long")} ${lg.length}`));
      for (const v of lg) box.append(videoCard(v, v.member || catLabel(recCat(v))));
      fold(box, MOBILE ? 6 : 10);  // 다 넣고, 많으면 '더 보기'로
    };
    for (const k of RT) {
      const b = el("button", { type: "button", "data-k": k }, t(`cat.${k}`));
      b.addEventListener("click", () => { rt = k; pref.set("recentTab", k); drawRecent(); });
      rtabs.append(b);
    }
    $("recent").before(rtabs);
    drawRecent();
  } else {
    $("recent").replaceWith(empty(t("empty_videos")));
  }

  // ---------- 응원 ----------
  function duration(ms) {
    const m = Math.max(0, Math.floor(ms / 60000));
    if (m >= 1440) return t("dur_d", { n: Math.floor(m / 1440) }) + " " + t("dur_h", { n: Math.floor((m % 1440) / 60) });
    if (m >= 60) return t("dur_h", { n: Math.floor(m / 60) }) + " " + t("dur_m", { n: m % 60 });
    return t("dur_m", { n: m });
  }
  const prerecs = (data.prerecs || []).filter((v) => kstDate(v.end) > Date.now());
  if (prerecs.length) {
    for (const v of prerecs) {
      const start = kstDate(v.start), end = kstDate(v.end);
      const open = Date.now() >= start;
      const urgent = !open && start - Date.now() < 3 * 3600000;
      $("prerecs").append(el("div", { class: `vote${open || urgent ? " urgent" : ""}` },
        el("div", { class: "vote-top" },
          el("span", { class: `chip ${open ? "chip-on" : ""}` }, open ? t("vote_now") : t("vote_soon")),
          el("b", {}, t("prerec_title", { show: tc(v.show) })),
          v.record ? el("span", { class: "muted" }, ` · ${t("prerec_rec", { d: v.record.slice(5).replace("-", ".") })}`) : null),
        el("div", { class: "vote-time" }, open ? t("vote_ends", { t: duration(end - Date.now()) }) : t("vote_starts", { t: duration(start - Date.now()) }),
          el("span", { class: "muted" }, ` · ${v.start.slice(5).replace("-", ".")} ~ ${v.end.slice(11)}`)),
        el("div", { class: "vote-links" }, v.url ? ext(v.url, t("prerec_go")) : null,
          v.source ? ext(v.source, t("from_notice"), " ↗") : null)));
    }
  } else {
    $("prerecSec").remove();
  }

  // 🎤 음방 일정 (설문: '음방마다 사녹·방송 시간을 같이, 따로 한 페이지로') — 출연 일정 + 공식 공지(사녹 신청·인원 체크) 묶어서
  {
    const nposts = data.notice_posts || [];
    const dayOf = (p) => { const m = /\b(\d{2})(\d{2})(\d{2})\b/.exec(p.text || ""); return m ? `20${m[1]}-${m[2]}-${m[3]}` : null; };
    const airOf = (show) => { const v = (data.howto?.voting || []).find((x) => show.includes(x.show) || String(x.show).includes(show)); return (/(\d{1,2}:\d{2})/.exec(v?.when || "") || [])[1]; };
    const kindOf = (txt) => (/사전녹화|사녹|사후녹화/.test(txt) ? "pre" : /생방송/.test(txt) ? "live" : null);
    // 공지 제목의 방송 이름('MBC 쇼! 음악중심', '아리랑TV K-POPCON') → 번역이 있는 짧은 이름으로
    const known = [...(data.info?.show_live || []).map((x) => x.show), ...(data.howto?.voting || []).map((x) => x.show), ...(data.events || []).map((e) => (/^(.+?) 출연$/.exec(e.title || "") || [])[1])];
    const showName = (nm) => known.filter((k) => k && nm.includes(k)).sort((a, b) => b.length - a.length)[0]
      || nm.replace(/^(?:아리랑TV|KBS2?|MBC|SBS(?: Life)?|ENA|Mnet)\s+/, "").replace(/^쇼!\s*/, "");
    const shows = new Map();  // 날짜|방송 → 한 줄
    for (const e of data.events || []) {
      const m = /^(.+?) 출연$/.exec(e.title || "");
      if (e.type !== "음방" || !m) continue;
      shows.set(`${e.date}|${m[1]}`, { date: e.date, show: m[1], air: e.time || airOf(m[1]), url: e.url, checks: [], links: [] });
    }
    // 공식 공지(인원 체크·참여 안내)를 날짜·방송 이름으로 붙임 — 일정에 없는 출연(사녹만 공지된 것)도 한 줄로
    for (const p of nposts.filter((x) => x.kind === "place" || x.kind === "prerec")) {
      const d = dayOf(p); if (!d) continue;
      let row = [...shows.values()].find((r) => r.date === d && (p.text || "").includes(r.show));
      if (!row) {
        const nm = /^\d{1,2}\.\d{1,2}\s*(?:\([^)]*\)\s*)?(?:A2O SOUL\s+)?(.+?)\s+(?:사전녹화|사후녹화|생방송)/.exec(p.title || "");
        if (!nm) continue;
        const name = showName(nm[1]);
        row = [...shows.values()].find((r) => r.date === d && r.show === name);
        if (!row) { row = { date: d, show: name, air: airOf(name), checks: [], links: [] }; shows.set(`${d}|${name}`, row); }
      }
      if (!row) continue;
      row.kind = row.kind || kindOf(p.text || "");
      if (p.kind === "place") {
        if (!row.checks.length) row.checks = (p.facts || []).filter((f) => f.type === "check" || f.type === "slot");  // 최신 글이 먼저 와서 시간이 바뀐 공지가 있으면 그걸로
        if (!row.placeUrl) row.placeUrl = p.url;
      } else {
        const ln = (p.facts || []).find((f) => f.type === "link");
        const ap = (p.facts || []).find((f) => f.type === "apply");
        if (ap && !row.apply) row.apply = ap;
        if (ln && /참여자 안내|안내/.test(p.title || "") && !row.guideUrl) row.guideUrl = ln.url;
      }
    }
    for (const v of data.prerecs || []) {  // 신청 기간 (아직 공지 목록에 없을 때)
      const row = [...shows.values()].find((r) => r.date === v.record && (r.show.includes(v.show) || v.show.includes(r.show)));
      if (row && !row.apply) row.apply = { date: v.start.slice(5, 10).replace("-", "."), from: v.start.slice(11), to: v.end.slice(11), url: v.url };
      if (row) row.kind = row.kind || "pre";
    }
    const wd = (d) => new Date(`${d}T12:00:00+09:00`).toLocaleDateString(locale || "en", { weekday: "short", timeZone: "Asia/Seoul" });
    const fresh = (r) => r.date >= todayKst;
    const recent = (r) => !fresh(r) && kstDate(r.date) > Date.now() - 14 * 86400000;
    const rowEl = (r) => {
      const line = (ico, label, ...v) => el("div", { class: "ss-line" }, el("span", { class: "ss-k" }, `${ico} ${label}`), el("span", { class: "ss-v" }, ...v));
      const slots = r.checks.map((f) => (f.range ? `${t("ss_slot", { r: f.range })} ${f.time}` : f.time)).join(" · ");
      return el("div", { class: `ss-row${r.date === todayKst ? " today" : ""}` },
        el("div", { class: "ss-h" },
          el("b", {}, `${r.date.slice(5).replace("-", ".")} (${wd(r.date)})`), " ", el("span", {}, tc(r.show)),
          r.kind ? el("span", { class: `chip ss-chip ${r.kind}` }, t(r.kind === "pre" ? "ss_pre" : "ss_live")) : null,
          r.date === todayKst ? el("span", { class: "chip chip-on" }, t("ss_today")) : null),
        line("📺", t("ss_air"), r.air ? `${r.air} KST` : el("span", { class: "muted" }, t("ss_tbd")), r.air ? el("span", { class: "muted small" }, ` ${localOf(r.date, r.air)}`) : null),
        r.apply ? line("📝", t("ss_apply"), `${r.apply.date ? `${r.apply.date} ` : ""}${r.apply.from}~${r.apply.to}`) : null,
        slots ? line("🙋", t(r.kind === "live" ? "ss_check_live" : "ss_check"), slots) : null,
        !r.apply && !slots && fresh(r) ? el("div", { class: "muted small" }, t("ss_wait")) : null,
        (r.placeUrl || r.guideUrl || r.apply?.url) ? el("div", { class: "vote-links" },
          r.apply?.url && fresh(r) ? ext(r.apply.url, t("prerec_go")) : null,
          r.guideUrl ? ext(r.guideUrl, t("ss_guide"), " ↗") : null,
          r.placeUrl ? ext(r.placeUrl, t("ss_place"), " ↗") : null) : null);
    };
    const all = [...shows.values()];
    const up = all.filter(fresh).sort((a, b) => a.date.localeCompare(b.date));
    const past = all.filter(recent).sort((a, b) => b.date.localeCompare(a.date));
    if (up.length || past.length) {
      $("showSched").append(...up.map(rowEl));
      if (!up.length) $("showSched").append(el("p", { class: "muted small" }, t("ss_none")));
      if (past.length) $("showSched").append(el("details", { class: "ss-past" }, el("summary", { class: "small" }, t("ss_past", { n: past.length })), ...past.map(rowEl)));
    } else {
      $("showSchedSec").remove();
    }
  }

  const votes = (data.votes || []).filter((v) => kstDate(v.end) > Date.now());
  // 투표 링크가 없으면 앱 이름으로 찾기 (공식 링크가 생기면 votes.yml url에)
  const appSearch = (app) => {
    const name = (String(app).match(/\(([^)]+)\)/) || [])[1] || String(app);  // '유픽(U+PICK)' → 'U+PICK'
    return `https://www.google.com/search?q=${encodeURIComponent(`${name} app`)}`;
  };
  // 투표 타일: 앱 로고(글자)·제목·남은 시간 크게·진행 막대 — 한눈에(간단히)·응원 탭(설명까지)
  const APP_COLORS = { "스타바이브": "#ff4f87", "하이어": "#ff2d78", "빅크": "#16161d", "유픽": "#6c4cf5", "뮤니버스": "#0ea5e9", "케이탑스타": "#f59e0b", "마이원픽": "#10b981", "아이돌챔프": "#e11d48", "엠넷플러스": "#111827" };
  const appColor = (app) => {
    const k = Object.keys(APP_COLORS).find((x) => String(app).includes(x));
    if (k) return APP_COLORS[k];
    let h = 0;
    for (const c of String(app)) h = (h * 31 + c.charCodeAt(0)) % 360;
    return `hsl(${h} 55% 45%)`;
  };
  const appLetter = (app) => ((String(app).match(/\(([A-Za-z])/) || [])[1] || String(app).trim()[0] || "?").toUpperCase();
  const appIcon = (app, name) => {  // APP_ICON_V1 12/23: info.yml vote_apps의 icon(진짜 앱 아이콘), 없거나 못 불러오면 글자
    const letter = () => el("span", { class: "vt-lg", style: `background:${appColor(app)}` }, appLetter(name || app));
    const x = (data.info?.vote_apps || []).find((a) => a.icon && String(app || "").includes(a.name));
    if (!x) return letter();
    const im = el("img", { class: "vt-lg", src: x.icon, alt: "", loading: "lazy", decoding: "async" });
    im.onerror = () => im.replaceWith(letter());
    return im;
  };
  const SHOW_RX = /더쇼|THE SHOW|쇼챔|엠카|M COUNTDOWN|뮤직뱅크|뮤뱅|음악중심|음중|인기가요|SHOW K-POP|케이팝업/i;
  // VOTE_SPLIT_V1: 방송사 앱 투표라도 결산·연말·팬 초이스·어워즈는 음방 1위와 상관없는 투표라 '어워즈·기타'로
  const NOT_SHOW_VOTE = /결산|연말|팬\s?초이스|fan\s?choice|year[- ]?end|어워즈|awards?\b|시상식/i;
  const isShowVote = (v) => SHOW_RX.test(`${v.show} ${v.title}`) && !NOT_SHOW_VOTE.test(`${v.title} ${v.note || ""}`);
  // 투표 앱 스토어 링크 (info.yml vote_apps) — 아이폰은 App Store, 그 밖엔 Google Play (설치돼 있으면 '열기')
  const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const appStore = (app) => {
    const x = (data.info?.vote_apps || []).find((a) => String(app || "").includes(a.name));
    return x ? (IOS ? x.ios : x.android) || x.ios || x.android : null;
  };
  const guideOf = (app) => { const A = data.howto?.vote_guide?.apps || []; return app ? A.find((g) => String(app).includes(g.app)) : A[0]; };
  let openGuide = () => {};  // 앱별 투표 가이드에서 그 앱 열기 (VOTE_GUIDE_V1)
  // 투표 버튼이 갈 곳: 투표는 앱 안에서 하니 앱(스토어, 설치돼 있으면 '열기')이 먼저, 앱을 모르면 투표 링크 → 앱 검색
  const voteHref = (v) => appStore(v.app) || v.url || (v.app ? appSearch(v.app) : "");
  // 버튼 문구 안에 이미 '앱'이 있으니 앱 이름만 ('U+PICK app' → 'U+PICK', 중복 'app app' 방지)
  const appOnly = (a) => tc(a).replace(/\s*(\bapp\b|\bapps\b|aplikasi|アプリ|แอป|앱)\s*/gi, " ").trim() || tc(a);
  const voteLabel = (v) => (voteHref(v) === appStore(v.app) ? t("vote_in_app", { app: appOnly(v.app) }) : v.url ? t("vote_open") : t("vote_find_app", { app: appOnly(v.app) }));
  const voteTile = (v, full) => {
    const start = kstDate(v.start), end = kstDate(v.end), now = Date.now();
    const open = now >= start;
    const urgent = open && end - now < 24 * 3600000;  // 마감 임박 = 24시간 안 (홈 할 일과 같은 기준)
    const href = voteHref(v);
    const pct = open ? Math.min(100, Math.max(3, ((now - start) / Math.max(1, end - start)) * 100)) : 0;
    const title = [v.show && !String(v.title).includes(v.show) ? tc(v.show) : "", tc(v.title)].filter(Boolean).join(" · ");
    const asLink = href && !v.parts;
    const tile = el(asLink ? "a" : "div", { class: `vt${urgent ? " urgent" : ""}${open ? "" : " upcoming"}`, ...(asLink ? { href, target: "_blank", rel: "noopener" } : {}) },
      el("span", { class: `vt-st${urgent ? " soon" : open ? "" : " up"}` }, urgent ? t("vote_urgent") : open ? t("vote_now") : t("vote_soon")),
      el("div", { class: "vt-app" }, appIcon(v.app || v.show),
        el("span", {}, [tc(v.app || ""), v.show && SHOW_RX.test(v.show) ? tc(v.show) : ""].filter(Boolean).join(" · ")),
        v.fan ? el("span", { class: "chip chip-fan", title: t("vote_fan_tip") }, t("vote_fan")) : null),
      el("div", { class: "vt-t" }, title),
      v.parts ? el("div", { class: "vt-parts" }, ...v.parts.map((p) => p.url ? el("a", { href: p.url, target: "_blank", rel: "noopener", class: "chip" }, p.label) : el("span", { class: "chip" }, p.label))) : null,
      el("div", { class: "vt-cd" }, open ? t("vote_left", { t: duration(end - now) }) : t("vote_to_start", { t: duration(start - now) })),
      open ? el("div", { class: "vt-bar" }, el("i", { style: `width:${pct.toFixed(0)}%` })) : null,
      el("div", { class: "vt-when muted" }, open ? t("vote_end_at", { t: v.end.slice(5).replace("-", ".") }) : `${v.start.slice(5).replace("-", ".")} ~ ${v.end.slice(v.end.slice(0, 10) === v.start.slice(0, 10) ? 11 : 5).replace("-", ".")}`,
        localOf(v.end.slice(0, 10), v.end.slice(11)) ? el("span", { class: "local-t" }, localOf(v.end.slice(0, 10), v.end.slice(11))) : null),
      full && v.note ? el("div", { class: "vt-note" }, tc(v.note)) : null,
      full ? tipBy(v) : null,
      v.parts && href ? el("a", { class: "vt-go", href, target: "_blank", rel: "noopener" }, voteLabel(v)) : el("div", { class: "vt-go" }, href ? voteLabel(v) : ""));
    // 응원 탭: 앱으로 가는 타일엔 투표 안내 글 링크도 따로 (타일 밖 한 줄)
    if (full && v.url && href !== v.url && !v.parts) return el("div", { class: "vt-wrap" }, tile, ext(v.url, `↗ ${t("from_notice")}`));
    return tile;
  };
  // 응원 탭 투표 목록: 카드 대신 한 줄씩 (가독성 — 투표 칸이 너무 커서). 설명은 '설명' 눌러야 펼침
  const voteRow = (v, lite) => {  // lite: 한눈에 탭 (설명 없이)
    const start = kstDate(v.start), end = kstDate(v.end), now = Date.now();
    const open = now >= start, urgent = open && end - now < 24 * 3600000;
    const href = voteHref(v);
    const title = [v.show && !String(v.title).includes(v.show) ? tc(v.show) : "", tc(v.title)].filter(Boolean).join(" · ");
    const when = open ? t("vote_end_at", { t: v.end.slice(5).replace("-", ".") }) : `${v.start.slice(5).replace("-", ".")} ~ ${v.end.slice(5).replace("-", ".")}`;
    const lt = localOf(v.end.slice(0, 10), v.end.slice(11));
    const info = [tc(v.app || ""), when].filter(Boolean).join(" · ");
    const more = !lite && (v.note || v.credit || (v.url && href !== v.url) || guideOf(v.app || "-")) ? el("details", { class: "vr-more" }, el("summary", {}, t("vr_more")),
      v.note ? el("div", { class: "vt-note" }, tc(v.note)) : null, tipBy(v),
      v.url && href !== v.url ? ext(v.url, `↗ ${t("from_notice")}`) : null,
      guideOf(v.app || "-") ? Object.assign(el("button", { type: "button", class: "linkbtn vg-link" }, `🎁 ${tc("투표권 모으는 법")} ›`), { onclick: () => openGuide(v.app) }) : null) : null;
    return el("div", { class: `vr${urgent ? " urgent" : ""}${open ? "" : " upcoming"}` },
      appIcon(v.app || v.show),
      el("div", { class: "vr-body" },
        el("div", { class: "vr-t" }, title, v.fan ? el("span", { class: "chip chip-fan", title: t("vote_fan_tip") }, t("vote_fan")) : null),
        el("div", { class: "vr-i muted" }, info, lt ? el("span", { class: "local-t" }, lt) : null),
        v.parts ? el("div", { class: "vt-parts" }, ...v.parts.map((p) => p.url ? el("a", { href: p.url, target: "_blank", rel: "noopener", class: "chip" }, p.label) : el("span", { class: "chip" }, p.label))) : null,
        more),
      el("div", { class: "vr-side" },
        el("b", { class: "vr-cd" }, open ? t("vote_left", { t: duration(end - now) }) : t("vote_to_start", { t: duration(start - now) })),
        href ? el("a", { class: "vr-go", href, target: "_blank", rel: "noopener" }, `${t("vr_go")} ↗`) : null));
  };
  const voteKey = (v) => (Date.now() >= kstDate(v.start) ? kstDate(v.end) : kstDate(v.start));
  // 상단 띠: 진행 중이고 48시간 안에 마감하는 투표 (닫으면 그 투표는 이 기기에서 다시 안 보임)
  {
    const hidden = new Set(pref.get("voteBarHidden", []));
    const soon = votes.filter((v) => Date.now() >= kstDate(v.start) && kstDate(v.end) - Date.now() < 48 * 3600000 && !hidden.has(v.end + v.title))
      .sort((a, b) => kstDate(a.end) - kstDate(b.end));
    if (soon.length) {
      const v = soon[0];
      const close = el("button", { type: "button", class: "vb-x", "aria-label": "✕" }, "✕");
      const bar = el("div", { class: `vote-bar${kstDate(v.end) - Date.now() < 6 * 3600000 ? " urgent" : ""}`, role: "status" },
        // 누르면 바로 투표 링크로 (없으면 투표 앱 찾기)
        el("a", { href: voteHref(v) || "#vote", ...(voteHref(v) ? { target: "_blank", rel: "noopener" } : {}), class: "vb-main" },
          `🗳 ${[tc(v.show), tc(v.title)].filter(Boolean).join(" · ")} — ${t("vote_ends", { t: duration(kstDate(v.end) - Date.now()) })}`,
          soon.length > 1 ? el("span", { class: "vb-more" }, ` +${soon.length - 1}`) : null),
        voteHref(v) ? el("a", { class: "vb-go", href: voteHref(v), target: "_blank", rel: "noopener" }, voteLabel(v)) : null, close);
      close.addEventListener("click", () => { hidden.add(v.end + v.title); pref.set("voteBarHidden", [...hidden].slice(-30)); bar.remove(); });
      $("tabs").before(bar);
    }
  }
  // 음방 1위 축하 배너: 1위 후 3일 동안 한눈에 탭 맨 위에 크게 (첫 1위면 '데뷔 첫 음방 1위')
  {
    const wins = (data.timeline || []).filter((x) => x.kind === "win").sort((a, b) => a.date.localeCompare(b.date));
    const w = wins[wins.length - 1];
    if (w && (Date.parse(todayKst) - Date.parse(w.date)) / 86400000 <= 3) {  // 1위 후 3일, 한눈에 탭에만 (style.css)
      const first = wins.length === 1;
      // 마지막 1위 기준 3일 안에 1위가 또 있으면 한 배너로 — 'n관왕'은 지금까지 1위 전부 (같은 활동 곡)
      const multi = wins.filter((x) => (Date.parse(w.date) - Date.parse(x.date)) / 86400000 <= 3).length > 1;
      const streak = wins;
      const winLine = (x) => `${tc(x.show)}${x.ep ? ` ${t("win_ep", { n: x.ep })}` : ""} · ${x.date.slice(5).replace("-", ".")}`;
      const n = data.debut_date ? Math.round((Date.parse(w.date) - Date.parse(data.debut_date)) / 86400000) : 0;
      const show = tc(w.show);
      // 주소 끝에 ?win=날짜 — 카톡 등이 예전 미리보기를 저장해 둬도 새 카드로 다시 읽게
      const site = `${location.origin}${location.pathname}?win=${w.date.replaceAll("-", "")}`;
      const shareText = multi
        ? [t("win_share_multi", { n: streak.length, shows: streak.map((x) => tc(x.show)).join(" · ") }), ...streak.map((x) => x.tags)].filter(Boolean).join(" ")
        : [t("win_share_text", { show }), w.tags].filter(Boolean).join(" ");
      const share = el("button", { type: "button", class: "win-btn" }, t("win_share"));
      // 폰: 공유 시트(카톡 등) / PC: X에 올리기 · 링크 복사 메뉴 (PC 공유 시트엔 X·카톡이 없어서)
      const TOUCH = window.matchMedia("(pointer: coarse)").matches;
      const xUrl = `https://x.com/intent/post?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(site)}`;
      const menu = el("div", { class: "win-menu", hidden: "" },
        el("a", { href: xUrl, target: "_blank", rel: "noopener" }, t("win_share_x")),
        el("button", { type: "button" }, t("win_share_copy")));
      menu.querySelector("button").addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(`${shareText}\n${site}`); toast(t("link_copied")); } catch (_) { prompt(t("link_copy"), `${shareText}\n${site}`); }
        menu.hidden = true;
      });
      share.addEventListener("click", async (e) => {
        e.stopPropagation();
        ev("act:share.win");
        if (TOUCH && navigator.share) { try { await navigator.share({ text: `${shareText}\n${site}` }); } catch (_) { /* 취소 */ } return; }
        menu.hidden = !menu.hidden;
      });
      document.addEventListener("click", (e) => { if (!menu.contains(e.target)) menu.hidden = true; });
      const watch = w.url || `https://www.youtube.com/results?search_query=${encodeURIComponent(`A2O SOUL ${w.show} 1위 앵콜`)}`;
      // 앵콜 영상이 여러 개(무대·직캠)면 창을 띄워 고르기
      // 여러 1위를 같이 축하할 때: 소감만 있는 1위들의 소감 영상을 골라 보기 (최근 것 먼저)
      const speeches = multi ? wins.filter((x) => x.speech && x.url && (Date.parse(w.date) - Date.parse(x.date)) / 86400000 <= 3).reverse()
        .map((x) => ({ url: x.url, label: `🏆 ${tc(x.show)}` })) : [];
      const enc = speeches.length > 1 ? speeches : (w.encore || []).filter((x) => x.url);
      // 앵콜 없이 수상 소감만 있으면 (info.yml wins.speech: true) '수상 소감 보기'
      const watchBtn = el("a", { class: "win-btn primary", href: enc[0]?.url || watch, target: "_blank", rel: "noopener" }, t(w.speech ? "win_speech" : "win_watch"));
      if (enc.length > 1) {
        const vid = (u) => (/(?:youtu\.be\/|v=|shorts\/)([\w-]{11})/.exec(u) || [])[1];
        const close = el("button", { class: "dlg-close", type: "button", "aria-label": "✕" }, "✕");
        const dlgTitle = speeches.length > 1 ? t("win_speech") : t("win_enc_title");
        const dlg = el("dialog", { class: "enc-dlg", "aria-label": dlgTitle },
          el("div", { class: "dlg-head" }, el("h2", {}, dlgTitle), close),
          el("div", { class: "enc-list" }, ...enc.map((x) => el("a", { class: "enc-opt", href: x.url, target: "_blank", rel: "noopener" },
            vid(x.url) ? el("img", { src: `https://i.ytimg.com/vi/${vid(x.url)}/mqdefault.jpg`, alt: "", loading: "lazy" }) : null,
            el("b", {}, x.label || t(`win_enc_${x.kind}`) || x.kind || t("win_watch"))))));
        document.body.append(dlg);
        close.onclick = () => dlg.close();
        dlg.onclick = (e) => { if (e.target === dlg || e.target.closest(".enc-opt")) dlg.close(); };
        watchBtn.addEventListener("click", (e) => { e.preventDefault(); dlg.showModal(); });
      }
      // 공식 단체 사진 (info.yml wins.image) — 못 불러오면 사진 없이
      let photo = null;
      if (w.image) {
        const img = el("img", { src: w.image, alt: "A2O SOUL", referrerpolicy: "no-referrer", decoding: "async" });
        photo = w.image_post ? el("a", { class: "win-photo", href: w.image_post, target: "_blank", rel: "noopener" }, img) : el("div", { class: "win-photo" }, img);
        img.addEventListener("error", () => { photo.remove(); banner.classList.remove("has-photo"); });
      }
      const banner = el("section", { class: `win-hero${photo ? " has-photo" : ""}`, role: "status" },
        photo,
        el("div", { class: "win-confetti", "aria-hidden": "true" }, ...Array.from({ length: 28 }, (_, i) => el("i", { style: `--i:${i}` }))),
        el("div", { class: "win-trophy", "aria-hidden": "true" }, "🏆"),
        el("div", { class: "win-body" },
          el("div", { class: "win-kicker" }, "A2O SOUL"),
          el("h2", { class: "win-title" }, multi ? t("win_multi", { n: streak.length }) : first ? t("win_first", { show }) : t("win_n", { show })),
          multi ? el("div", { class: "win-sub" }, ...streak.map((x) => el("div", {}, `🏆 ${winLine(x)}`)))
            : el("div", { class: "win-sub" }, [`${show}${w.ep ? ` ${t("win_ep", { n: w.ep })}` : ""}`, w.date.replaceAll("-", "."), n > 0 ? t("win_days", { n }) : ""].filter(Boolean).join(" · ")),
          el("div", { class: "win-acts" }, watchBtn,
            el("span", { class: "win-share" }, share, menu))));
      // 한 줄 요약 (휴대폰 기본) — 누르면 큰 배너 펼침
      const pill = el("button", { type: "button", class: "win-pill" },
        w.image ? el("img", { src: w.image, alt: "", referrerpolicy: "no-referrer" }) : el("span", { class: "wp-ico" }, "🏆"),
        el("span", { class: "wp-tx" }, el("b", {}, `🏆 ${multi ? t("win_multi", { n: streak.length }) : first ? t("win_first", { show }) : t("win_n", { show })}`),
          el("small", {}, `${multi ? streak.map((x) => tc(x.show)).join(" · ") : `${show}${w.ep ? ` ${t("win_ep", { n: w.ep })}` : ""} · ${w.date.slice(5).replace("-", ".")}`} — ${t("win_tap")}`)),
        el("span", { class: "wp-go" }, "›"));
      pill.addEventListener("click", () => { banner.classList.add("open"); pill.hidden = true; });
      const wrapWin = el("div", { class: "win-wrap" }, pill, banner);
      $("tabs").before(wrapWin);
    }
  }
  // 상단 띠: 오늘 A2O SOUL이 나오는 음방 — 시작 1시간 반 전부터 끝날 무렵까지 '생방송 보기'
  {
    const nowMs = Date.now();
    // 일정에 시간이 없으면 투표 가이드(howto.yml)의 방송 시간으로 ('화 18:00')
    const airTime = (e) => e.time || (/(\d{1,2}:\d{2})/.exec(((data.howto?.voting || []).find((v) => liveFor(e.title)?.show && String(v.show).includes(liveFor(e.title).show)) || {}).when || "") || [])[1];
    const onAir = (data.events || []).filter((e) => e.type === "음방" && e.date === todayKst && liveFor(e.title) && airTime(e))
      .map((e) => ({ e: { ...e, time: airTime(e).padStart(5, "0") }, at: +kstDate(`${e.date} ${airTime(e).padStart(5, "0")}`) }))
      .find(({ at }) => nowMs >= at - 90 * 60000 && nowMs <= at + 75 * 60000);
    if (onAir) {
      const x = liveFor(onAir.e.title);
      const now = nowMs >= onAir.at;
      $("tabs").before(el("a", { class: `vote-bar live-bar${now ? " urgent" : ""}`, href: x.url, target: "_blank", rel: "noopener", role: "status" },
        el("span", { class: "vb-main" }, now ? t("live_now", { show: tc(x.show) }) : t("live_today", { t: onAir.e.time, show: tc(x.show) })),
        el("span", { class: "vb-go" }, `${x.label} ↗`)));
    }
  }
  // 이번 주 음방 체크리스트 — 월~일, 방송 요일·시간·투표 앱, 지난 날은 흐리게, 오늘은 강조
  {
    const DAYS = "월화수목금토일";
    const base = new Date(`${todayKst}T00:00:00Z`); // 날짜 계산만 하려고 UTC 자정으로
    const dow = (base.getUTCDay() + 6) % 7; // 월=0
    const ymd = (d) => new Date(+base + (d - dow) * 864e5).toISOString().slice(0, 10);
    const fmtDay = new Intl.DateTimeFormat(LANG === "zh" ? "zh-CN" : LANG, { weekday: "short", timeZone: "UTC" });
    const rows = (data.howto?.voting || []).map((v) => {
      const d = DAYS.indexOf(String(v.when || "").trim()[0]);
      if (d < 0) return null;
      const date = ymd(d), time = (/(\d{1,2}:\d{2})/.exec(v.when) || [])[1] || "";
      const show = String(v.show), live = liveFor(show);
      const on = (data.events || []).some((e) => e.type === "음방" && e.date === date && String(e.title).includes(show));
      const nom = (data.nominees || []).find((n) => n.date === date && show.includes(n.show));
      // 그 방송 전 6일 안에 마감하는 사전 투표만 (지난 방송 '애프터' 투표·방송 뒤에 끝나는 광고 투표는 빼기)
      const airAt = +kstDate(`${date} ${(time || "23:59").padStart(5, "0")}`);
      const open = votes.filter((x) => { const e = +kstDate(x.end.includes(" ") ? x.end : `${x.end} 23:59`);
        return `${x.show} ${x.title}`.includes(show) && !/애프터|after/i.test(x.title) && Date.now() < e && e <= airAt && e > airAt - 6 * 864e5; });
      const state = date < todayKst ? "past" : date === todayKst ? "today" : "next";
      const off = (v.no_air || []).includes(date);  // 결방 (howto.yml no_air)
      return { d, date, time, show, v, live, on, nom, open: off ? [] : open, state, off };
    }).filter(Boolean).sort((a, b) => a.d - b.d);
    // OFFAIR_V1 (12/22): 활동기에만 보임 — 이번 주·다음 주에 매주 하는 음방(결방 빼고) 출연이 있거나, 1위 후보·열린 음방 투표가 있을 때. 연말 특집만 있으면 숨김
    const active = rows.some((r) => (r.on && !r.off) || r.nom || r.open.length)
      || (data.events || []).some((e) => e.type === "음방" && e.date > ymd(6) && e.date <= ymd(13) && (data.howto?.voting || []).some((v) => String(e.title).includes(v.show) && !(v.no_air || []).includes(e.date)));
    if (rows.length && active) {
      // 접어 두기 (투표 칸이 너무 길어서) — 제목 줄에 오늘 음방만 보여 줌
      const td = rows.find((r) => r.state === "today");
      const box = el("details", { class: "wk" },
        el("summary", { class: "wk-head" }, el("b", {}, t("wk_title")), el("span", { class: "muted small" }, `${ymd(0).slice(5).replace("-", ".")} ~ ${ymd(6).slice(5).replace("-", ".")}`),
          td && !td.off ? el("span", { class: "chip chip-on" }, `${t("wk_today")} ${tc(td.show)}${td.time ? ` ${td.time}` : ""}`) : null),
        ...rows.map((r) => r.off ? el("div", { class: "wk-row past" },
          el("div", { class: "wk-day" }, el("b", {}, fmtDay.format(new Date(`${r.date}T00:00:00Z`))), el("span", {}, r.date.slice(5).replace("-", "."))),
          el("div", { class: "wk-body" }, el("div", {}, el("b", {}, tc(r.show)), " ", el("span", { class: "chip" }, t("wk_off"))))) : el("div", { class: `wk-row ${r.state}` },
          el("div", { class: "wk-day" }, el("b", {}, fmtDay.format(new Date(`${r.date}T00:00:00Z`))), el("span", {}, r.date.slice(5).replace("-", "."))),
          el("div", { class: "wk-body" },
            el("div", {}, el("b", {}, tc(r.show)), r.time ? el("span", { class: "muted small" }, ` ${r.time}`) : null,
              r.state === "today" ? el("span", { class: "chip chip-on" }, t("wk_today")) : null,
              r.on ? el("span", { class: "chip wkc-appear" }, t("wk_on")) : null,
              r.nom ? el("a", { class: "chip wk-nom", href: r.nom.url || "#", target: "_blank", rel: "noopener" }, `🏆 ${t("wk_nom")}`) : null,
              r.state === "past" ? el("span", { class: "muted small" }, ` · ${t("wk_past")}`) : null),
            el("div", { class: "muted small" }, [r.v.pre ? `${t("wk_pre")} ${tc(r.v.pre)}` : "", r.v.live ? `${t("wk_live")} ${tc(r.v.live)}` : ""].filter(Boolean).join(" · ")),
            r.v.prevote || r.v.note ? el("div", { class: "muted small" }, [r.v.prevote ? `${t("wk_pre")} ${tc(r.v.prevote)} KST` : "", r.v.note ? tc(r.v.note) : ""].filter(Boolean).join(" · ")) : null,
            ...r.open.map((x) => el("div", { class: "small wk-vote" }, `🗳 ${tc(x.title)} · ${t("wk_until", { t: x.end.slice(5).replace("-", ".") })}`))),
          r.state !== "past" && r.live ? ext(r.live.url, `${r.live.label} ↗`) : null)));
      $("votes").after(box);  // 투표 탭: 투표 목록 먼저, 이번 주 음방 표는 그 아래
    }
  }
  if (votes.length) {
    // 같은 시각·같은 방송·같은 앱 투표는 타일 하나로 (더쇼 핫 스테이지·팬픽캠·엔딩요정 등) — 제목 끝 같은 말은 묶음 제목으로
    const merged = [];
    for (const v of votes) {
      const m = merged.find((x) => x.end === v.end && x.show === v.show && x.app === v.app && x.start === v.start);
      if (m) (m.parts ||= [{ title: m.title, url: m.url }]).push({ title: v.title, url: v.url });
      else merged.push({ ...v });
    }
    for (const m of merged.filter((x) => x.parts)) {
      const ws = m.parts.map((p) => tc(p.title).split(" "));
      let n = 0;
      while (ws.every((w) => w.length > n + 1 && w[w.length - 1 - n] === ws[0][ws[0].length - 1 - n])) n++;
      m.title = n ? ws[0].slice(-n).join(" ") : t("votes");
      m.parts = m.parts.map((p, i) => ({ ...p, label: (n ? ws[i].slice(0, -n) : ws[i]).join(" ") }));
      m.note = "";  // 설명은 투표마다 달라서 묶으면 뺌
    }
    const sorted = merged.sort((a, b) => voteKey(a) - voteKey(b));
    const groups = [["", t("ev_all"), () => true],
      ["open", t("vote_now"), (v) => Date.now() >= kstDate(v.start)],
      ["soon", t("vote_soon"), (v) => Date.now() < kstDate(v.start)],
      ["show", t("vote_f_show"), isShowVote],
      ["app", t("vote_f_app"), (v) => !isShowVote(v)]]
      .map(([k, label, f]) => [k, label, f, sorted.filter(f).length]).filter(([k, , , n]) => !k || (n && n < sorted.length));
    let gk = "";
    const seg = el("div", { class: "filter-row era-row vt-seg" });
    const drawVotes = () => {
      seg.replaceChildren(...groups.map(([k, label, , n]) => {
        const b = el("button", { type: "button", class: k === gk ? "on" : "", "aria-pressed": String(k === gk) }, `${label} ${n}`);
        b.addEventListener("click", () => { gk = k; drawVotes(); });
        return b;
      }));
      const f = groups.find((g) => g[0] === gk)[2];
      const list = sorted.filter(f);
      // 전체 보기: 음방 투표 / 어워즈·기타 두 묶음으로
      const isShow = isShowVote;
      const parts = gk ? [["", list]] : [[`📺 ${t("vote_f_show")}`, list.filter(isShow)], [`🗳 ${t("vote_f_app")}`, list.filter((v) => !isShow(v))]];
      $("votes").replaceChildren(...parts.filter(([, l]) => l.length).flatMap(([h, l]) => [
        ...(h ? [el("h3", { class: "vt-group" }, `${h} `, el("span", { class: "muted small" }, String(l.length)))] : []),
        ...l.map((v) => voteRow(v))]));  // map(voteRow)로 넘기면 순번이 lite로 들어가 둘째부터 설명이 사라짐
    };
    if (groups.length > 2) $("votes").before(seg);
    drawVotes();
    // 한눈에 탭 맨 위: 마감 가까운 순 타일 (폰은 가로로 넘기기)
    $("voteHomeList").replaceChildren(...sorted.filter((v) => Date.now() >= kstDate(v.start)).slice(0, 3).map((v) => voteRow(v, true)));  // 한눈에는 진행 중·마감 가까운 3개만, 한 줄씩
    $("voteHomeCount").textContent = t("vote_count", { n: sorted.length });
    const nOpen = sorted.filter((v) => Date.now() >= kstDate(v.start)).length;
    if ($("votesCount") && nOpen) $("votesCount").textContent = t("cheer_open", { n: nOpen });
    $("voteHome").hidden = !$("voteHomeList").children.length;
  } else {
    $("votes").append(empty(t("no_votes")));
    $("voteHome").remove();
  }

  // 🏆 HMA 신인상 공식 합산 순위 (HMA_RANK_V1) — 바로 위·우리·바로 아래 팀만, 우리와의 차이
  const H = data.hma || {};
  if (H.rank && $("hmaRank")) {
    const nth = (n) => (LANG === "ko" ? `${n}위` : `#${n}`), top = Math.max(...H.rows.map((r) => r.rate));
    $("hmaRank").replaceChildren(
      el("div", { class: "hma-h" }, el("b", {}, `🏆 ${tc("HMA 신인상 공식 합산 순위")}`), el("small", {}, `${LANG === "ko" ? `${H.round}차` : `Round ${H.round}`} · ${H.as_of.slice(5).replace("-", "/")} KST`)),
      el("div", { class: "hma-rows" }, ...H.rows.map((r) => {
        const gap = r.rate - H.rate, bar = el("i");
        bar.style.width = `${Math.max(3, (r.rate / top) * 100)}%`;
        return el("div", { class: r.me ? "me" : "" }, el("span", { class: "n" }, nth(r.rank)), el("span", { class: "nm" }, LANG === "ko" ? r.name : r.en || r.name),
          el("span", { class: "bar", "aria-hidden": "true" }, bar), el("b", {}, `${r.rate.toFixed(2)}%`),
          el("small", {}, r.me ? "" : `${gap > 0 ? "+" : "−"}${Math.abs(gap).toFixed(2)}%p`));
      })),
      el("p", { class: "small muted" }, tc("후즈팬·엠넷플러스·쿠궁 득표율을 합친 순위예요. 10분마다 바뀌어요")), Object.assign(ext(H.url, `${tc("공식 전체 순위")} ↗`), { className: "hma-go" }));
    $("hmaRank").hidden = false;
  }

  // 📮 빠진 투표 제보 → 트윗 페이지에서 운영자 확인(✅) → 투표 목록에 (collector/vote_tips.py)
  if ((data.push || {}).api && $("votesSec")) {
    const API = data.push.api.replace(/\/$/, "");
    const open = () => {
      const dev = (() => { let d = pref.get("dev", ""); if (!d) { d = crypto.getRandomValues(new Uint32Array(4)).join("-"); pref.set("dev", d); } return d; })();
      const msg = el("p", { class: "wi-msg small", role: "status" });
      const inp = (k, attrs) => el("input", { class: "pcc-nick", "aria-label": t(`vtip_${k}`), ...attrs });
      const title = inp("title", { type: "text", maxlength: "80", placeholder: t("vtip_title_ph") });
      const apps = [...new Set((data.votes || []).map((v) => v.app).filter(Boolean))];
      const app = inp("app", { type: "text", maxlength: "30", list: "vtipApps", placeholder: t("vtip_app_ph") });
      const url = inp("url", { type: "url", maxlength: "300", placeholder: "https://" });
      const end = inp("end", { type: "datetime-local" });
      const note = inp("note", { type: "text", maxlength: "120", placeholder: t("vtip_note_ph") });
      const credit = inp("credit", { type: "text", maxlength: "16", placeholder: "@" });
      const row = (k, x) => el("label", { class: "pcc-l small" }, t(`vtip_${k}`), x);
      const send = el("button", { type: "button", class: "install" }, `📮 ${t("vtip_send")}`);
      send.onclick = async () => {
        const v = { title: title.value.trim(), app: app.value.trim(), url: url.value.trim(), end: end.value.replace("T", " "), note: note.value.trim(), credit: credit.value.trim() };
        if (!v.title) { msg.textContent = t("vtip_e_title"); title.focus(); return; }
        if (!/^https:\/\/\S+$/.test(v.url)) { msg.textContent = t("vtip_e_url"); url.focus(); return; }
        if (!v.end) { msg.textContent = t("vtip_e_end"); end.focus(); return; }
        if ((data.votes || []).some((x) => x.url && x.url === v.url)) { msg.textContent = t("vtip_e_dup"); return; }
        send.disabled = true; msg.textContent = "…";
        try {
          const r = await fetch(API + "/vote/tip", { method: "POST", headers: { "Content-Type": "application/json", "X-Device": dev }, body: JSON.stringify(v) });
          const j = await r.json().catch(() => ({}));
          if (!r.ok) throw j.error || String(r.status);
          msg.textContent = t("vtip_done"); [title, app, url, end, note].forEach((x) => { x.value = ""; });
        } catch (e) { msg.textContent = t({ day: "vtip_e_day", dup: "vtip_e_dup", end: "vtip_e_end", url: "vtip_e_url", title: "vtip_e_title" }[e] || "pcs_e_fail"); }
        finally { send.disabled = false; }
      };
      const dlg = el("dialog", { class: "wi-dlg pcs-dlg" },
        el("div", { class: "dlg-head" }, el("h2", {}, `📮 ${t("vtip_title_h")}`), (() => { const x_ = el("button", { type: "button", class: "dlg-close", "aria-label": "close" }, "✕"); x_.onclick = () => dlg.close(); return x_; })()),
        el("p", { class: "muted small" }, t("vtip_desc")),
        row("title", title), row("app", app), el("datalist", { id: "vtipApps" }, ...apps.map((a) => el("option", { value: a }))), row("url", url), row("end", end), row("note", note), row("credit", credit),
        el("div", { class: "wi-act" }, send), msg);
      dlg.addEventListener("close", () => dlg.remove());
      dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
      document.body.append(dlg); dlg.showModal(); title.focus();
    };
    $("votesSec").append(el("p", { class: "vtip-row" }, Object.assign(el("button", { type: "button", class: "linkbtn" }, `📮 ${t("vtip_btn")}`), { onclick: open })));
  }

  // 음원 총공팀 — 진행 중·예정 총공(시간·사이트·플레이리스트) + 최근 글 (총공팀 X 글에서 자동)
  const stt = data.stream_team || {};
  if (stt.handle && ((stt.pushes || []).length || (stt.posts || []).length)) {
    const SITE_EN = { 멜론: "Melon", 지니: "Genie", 벅스: "Bugs", 플로: "FLO", 바이브: "VIBE", "유튜브 뮤직": "YouTube Music", 스포티파이: "Spotify" };
    const nowS = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date());
    const rows = (stt.pushes || []).map((x) => {
      const on = `${x.date} ${x.start}` <= nowS && nowS <= `${x.date} ${x.end}`;
      const sites = (x.sites || []).map((n) => (LANG === "ko" ? n : SITE_EN[n] || n)).join(" · ") || "";
      return el("div", { class: `st-push${on ? " on" : ""}` },
        el("div", {}, el("span", { class: `chip${on ? " chip-on" : ""}` }, on ? t("st_now") : t("st_next")), " ",
          el("b", {}, `${x.date === todayKst ? t("today") : x.date.slice(5).replace("-", ".")} ${x.start}–${x.end}`), " KST"),
        el("div", {}, sites ? `${sites} ` : "", t(`st_what_${x.what}`)),
        el("div", { class: "links small" }, x.link ? ext(x.link, `🎧 ${t("st_list")}`) : null, x.post ? ext(x.post, t("st_post")) : null));
    });
    const recent = (stt.posts || []).map((p) => el("li", {}, el("span", { class: "st-txt" }, p.text), " ", ext(p.url, "↗")));
    $("streaming").before(el("div", { class: "st-team" },
      el("h3", {}, t("st_title")), el("p", { class: "muted small" }, t("st_desc"), " · ", ext(stt.url, `@${stt.handle}`)),
      rows.length ? el("div", { class: "st-pushes" }, ...rows) : el("p", { class: "muted small" }, t("st_none")),
      recent.length ? el("details", { class: "howto" }, el("summary", {}, t("st_recent")), el("ul", { class: "st-recent" }, ...recent)) : null));
  }

  // 에투소 스밍 리스트 — 원클릭 담기(앱 링크) + 곡별 검색 링크
  const sp = data.stream_playlist || {};
  if ((sp.tracks || []).length) {
    const q = (song) => encodeURIComponent(`A2O SOUL ${song}`);
    const ko = LANG === "ko";
    const kr = [[ko ? "멜론" : "Melon", (x) => `https://www.melon.com/search/total/index.htm?q=${q(x)}`], [ko ? "지니" : "Genie", (x) => `https://www.genie.co.kr/search/searchMain?query=${q(x)}`],
      [ko ? "벅스" : "Bugs", (x) => `https://music.bugs.co.kr/search/integrated?q=${q(x)}`], ["FLO", (x) => `https://www.music-flo.com/search/all?keyword=${q(x)}`]];
    const global = [["Spotify", (x) => `https://open.spotify.com/search/${q(x)}`], ["YouTube Music", (x) => `https://music.youtube.com/search?q=${q(x)}`]];
    const sites = ko ? [...kr, ...global] : [...global, ...kr];
    const secs = (t) => { const m = /^(\d+):(\d{2})$/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : 0; };
    // 리스트 이미지 — 캔버스로 그려서 저장·공유 가능하게 (4:5)
    const listImg = () => {
      const W = 1080, H = 1350, c = document.createElement("canvas");
      c.width = W; c.height = H;
      const x = c.getContext("2d"), F = getComputedStyle(document.body).fontFamily;
      const bg = x.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, "#efeaff"); bg.addColorStop(1, "#ffe9f3");
      x.fillStyle = bg; x.fillRect(0, 0, W, H);
      x.fillStyle = "#6c4cf5"; x.font = `700 34px ${F}`; x.fillText("A2O SOUL", 90, 140);
      x.fillStyle = "#16161d"; x.font = `800 72px ${F}`; x.fillText(ko ? "에투소 스밍 리스트" : "Streaming playlist", 90, 230);
      // 곡이 많으면(11곡 이상) 두 줄로
      const cols = sp.tracks.length > 10 ? 2 : 1, per = Math.ceil(sp.tracks.length / cols), gap = 24;
      const top = 320, rowH = (H - top - 190) / per, colW = (W - 160 - gap * (cols - 1)) / cols;
      const fs = cols > 1 ? [32, 32, 24] : [40, 44, 32];
      sp.tracks.forEach((t2, i) => {
        const cx = 80 + Math.floor(i / per) * (colW + gap), y = top + (i % per) * rowH, mid = y + rowH / 2;
        x.fillStyle = t2.title ? "rgba(255,255,255,.95)" : "rgba(255,255,255,.7)";
        x.beginPath(); x.roundRect(cx, y + 6, colW, rowH - 12, cols > 1 ? 18 : 24); x.fill();
        x.fillStyle = t2.title ? "#6c4cf5" : "#9a9aab"; x.font = `800 ${fs[0]}px ${F}`; x.textAlign = "center";
        x.fillText(String(i + 1), cx + (cols > 1 ? 44 : 70), mid + fs[0] * 0.35); x.textAlign = "left";
        // 곡명이 재생시간과 겹치지 않게 글자 크기 줄이기
        const sx = cx + (cols > 1 ? 84 : 130), room = colW - (sx - cx) - (cols > 1 ? 20 : 40) - (t2.time ? fs[2] * 2.6 + 14 : 0);
        let f1 = fs[1];
        do { x.font = `${t2.title ? 800 : 600} ${f1}px ${F}`; } while (x.measureText(t2.song).width > room && --f1 > 18);
        x.fillStyle = "#16161d"; x.fillText(t2.song, sx, mid + f1 * 0.35);
        if (t2.time) { x.fillStyle = "#6b6b7b"; x.font = `500 ${fs[2]}px ${F}`; x.textAlign = "right"; x.fillText(t2.time, cx + colW - (cols > 1 ? 20 : 40), mid + fs[2] * 0.35); x.textAlign = "left"; }
      });
      if (sp.credit?.label) { x.fillStyle = "#6c4cf5"; x.font = `600 28px ${F}`; x.fillText(`${ko ? "출처" : "Source"} · ${sp.credit.label}`, 90, H - 140); }
      x.fillStyle = "#6b6b7b"; x.font = `500 30px ${F}`;
      x.fillText(ko ? "↻ 전체 반복 · 셔플 끄기 · 중복 곡 허용" : "↻ Repeat all · Shuffle off · Allow duplicates", 90, H - 90);
      x.textAlign = "right"; x.fillText("a2osoul-tracker.com", W - 90, H - 90);
      return c.toDataURL("image/png");
    };
    const uniq = [...new Map(sp.tracks.map((x) => [x.song, x])).values()];
    const songLinks = el("details", { class: "howto pl-find" }, el("summary", {}, t("oc_find")),
      el("ul", { class: "howto-steps" }, ...uniq.map((x) => el("li", {}, el("b", {}, x.song), " ",
        el("span", { class: "links small" }, ...sites.map(([label, url]) => ext(url(x.song), label)))))));
    const total = sp.tracks.every((x) => secs(x.time)) ? sp.tracks.reduce((n, x) => n + secs(x.time), 0) : 0;

    // 원클릭 담기 — 기기별 앱 링크 (sming-maker 방식). 멜론은 한 번에 같은 곡을 못 담아서 중복이 나오면 나눠 담기
    const ua = navigator.userAgent;
    const dev = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "ios"
      : /Android/.test(ua) ? "android" : /Mac/.test(navigator.platform || ua) ? "mac" : "win";
    const mobile = dev === "ios" || dev === "android";
    const ids = (p) => sp.tracks.map((x) => (x.ids || {})[p]).filter(Boolean);
    const melonParts = [];
    for (const id of ids("melon")) {
      const cur = melonParts[melonParts.length - 1];
      if (!cur || cur.includes(id)) melonParts.push([id]); else cur.push(id);
    }
    const melonUrl = (l) => (dev === "win" ? `melonapp://play?cType=1&cList=${l}` : dev === "mac" ? `melonplayer://play?menuid=0&cflag=1&cid=${l}` : `melonapp://play?menuid=0&ctype=1&cid=${l}`);
    const g = ids("genie"), bg = ids("bugs"), fl = ids("flo");
    const btn = (href, label, cls = "") => el("a", { class: `oc-btn ${cls}`, href, ...(/^https?:/.test(href) ? { target: "_blank", rel: "noopener" } : {}) }, label);
    const oneClick = [];
    if (melonParts.length) {
      oneClick.push(el("div", { class: "oc-row" }, el("b", { class: "oc-name melon" }, ko ? "멜론" : "Melon"),
        ...melonParts.map((l, i) => {
          const a = btn(melonUrl(l.join(",")), melonParts.length > 1 ? `${i + 1}${ko ? "차" : ""}` : t("oc_add"));
          if (melonParts.length > 1) a.append(el("span", { class: "oc-n" }, ` (${l.length}${ko ? "곡" : ""})`));
          a.addEventListener("click", () => a.classList.add("done"));
          return a;
        })));
    }
    if (g.length) oneClick.push(el("div", { class: "oc-row" }, el("b", { class: "oc-name genie" }, ko ? "지니" : "Genie"),
      btn(dev === "ios" ? `ktolleh00167://landing/?landing_type=31&landing_target=${g.join(";")};` : dev === "android" ? `cromegenie://scan/?landing_type=31&landing_target=${g.join(";")};`
        : `https://www.genie.co.kr/player/shareProcessV2?xgnm=${g.join(";")}`, t("oc_add"))));
    if (bg.length) oneClick.push(el("div", { class: "oc-row" }, el("b", { class: "oc-name bugs" }, ko ? "벅스" : "Bugs"),
      btn(mobile ? `bugs3://app/tracks/lists?title=${encodeURIComponent("에투소 스밍")}&miniplay=y&track_ids=${bg.join("|")}|` : `https://music.bugs.co.kr/newPlayer?trackId=${bg.join(",")}`, t("oc_add"))));
    if (fl.length) oneClick.push(el("div", { class: "oc-row" }, el("b", { class: "oc-name flo" }, "FLO"),
      mobile ? btn(`flomobile://play?trackId=${fl.join(",")}`, t("oc_add")) : el("span", { class: "muted small" }, t("oc_mobile_only"))));

    $("streaming").before(el("div", { class: "playlist" },
      el("h3", {}, tc(sp.title)), sp.desc ? el("p", { class: "muted small" }, tc(sp.desc)) : null,
      sp.credit?.label ? el("p", { class: "muted small pl-credit" }, `${LANG === "ko" ? "출처" : "Source"} · `, sp.credit.url ? ext(sp.credit.url, `${sp.credit.label} ↗`) : sp.credit.label) : null,
      el("div", { class: "pl-grid" },
      oneClick.length ? el("div", { class: "oneclick" },
        el("div", { class: "oc-head" }, el("b", {}, t("oc_title")),
          el("span", { class: "muted small" }, t("oc_info", { n: sp.tracks.length }) + (total ? ` · ${Math.floor(total / 60)}${ko ? "분" : " min"}` : ""))),
        ...oneClick,
        melonParts.length > 1 ? el("p", { class: "muted small oc-note" }, t("oc_melon_parts", { n: melonParts.length })) : null) : null,
      (() => { const src = listImg(); return el("figure", { class: "pl-img" }, el("img", { src, alt: sp.tracks.map((x, i) => `${i + 1}. ${x.song}`).join(" / ") }),
        el("a", { class: "share-btn", href: src, download: "a2osoul-streaming-list.png" }, t("oc_save"))); })(),
      songLinks,
      (sp.tips || []).length ? el("details", { class: "howto", ...(MOBILE ? {} : { open: "" }) }, el("summary", {}, t("stream_tips")),
        el("ul", { class: "howto-steps" }, ...sp.tips.map((x) => el("li", {}, tc(x))))) : null)));
  }
  if ((data.streaming || []).length) {
    $("streaming").before(el("h3", { class: "pl-mv" }, t("stream_mv")));
    for (const s of data.streaming) {
      $("streaming").append(el("li", {},
        el("div", {}, el("b", {}, s.title), s.note ? el("span", { class: "muted" }, ` · ${tc(s.note)}`) : null),
        Object.keys(s.links).length ? el("div", { class: "links small" }, ...Object.entries(s.links)
          .sort(([a], [b]) => linkRank(a) - linkRank(b)).map(([k, u]) => ext(u, k))) : null));
    }
    fold($("streaming"), MOBILE ? 4 : 8);
  } else if (!(sp.tracks || []).length) {
    $("streaming").closest("section").remove();
  }

  const howto = data.howto || {};
  // '뮤니버스(MUNIVERSE) · 뮤빗(MUBEAT, 글로벌)' → 앱마다 찾기 링크
  const appLinks = (txt) => {
    const raw = String(txt).split(/\s*·\s*/), shown = String(tc(txt)).split(/\s*·\s*/);
    const label = shown.length === raw.length ? shown : raw.map((a) => tc(a));
    return raw.flatMap((a, i) => [i ? " · " : null, ext(appStore(a) || appSearch(a.replace(/,.*\)/, ")")), label[i])]).filter(Boolean);
  };
  // 📚 스밍·투표 가이드 (GUIDE_V3 12/23): 투표 앱·국내 음원·유튜브·해외 스밍을 한 칸에서 탭으로 — 전엔 투표 가이드와 스밍 가이드가 따로라 찾기 어려웠음
  {
    const VG = howto.vote_guide || {}, SG = howto.streaming || [], body = $("gtBody"), panes = {};
    $("gtTitle").textContent = tc("스밍·투표 가이드");
    const hd = (ic, lb) => el("b", { class: "vg-hd" }, `${ic} ${tc(lb)}`);
    // ① 투표 앱: 왼쪽 앱 고르기, 오른쪽 그림 카드 (howto.yml vote_guide)
    let showApp = null;
    if ((VG.apps || []).length) {
      const apps = VG.apps, now = VG.now;
      const chips = el("div", { class: "vg-apps" }), card = el("div", { class: "vg-card" });
      const nm = (g) => tc(((data.votes || []).find((v) => String(v.app).includes(g.app)) || {}).app || g.app).replace(/\s*\(.*\)$/, "");
      showApp = (g) => {
        [...chips.children].forEach((b, i) => { b.classList.toggle("on", apps[i] === g); b.setAttribute("aria-pressed", String(apps[i] === g)); });
        const on = chips.children[apps.indexOf(g)]; if (on) chips.scrollTo({ left: on.offsetLeft - chips.offsetLeft - 40 });
        const href = g.url || appStore(g.app) || appSearch(g.app);
        card.replaceChildren(...[
          el("div", { class: "vg-h" }, appIcon(g.app, nm(g)), el("div", {}, el("b", {}, nm(g)), el("span", { class: "muted small" }, tc(g.use))),
            el("a", { class: "vr-go", href, target: "_blank", rel: "noopener" }, `${tc(g.url ? "웹에서 열기" : "앱 열기")} ↗`)),
          g.max ? el("div", { class: "vg-max" }, el("div", {}, el("b", {}, tc(g.max[0]))), el("span", { class: "vg-ar", "aria-hidden": "true" }, "→"), el("div", { class: "vg-win" }, el("b", {}, tc(g.max[1]))), g.max[2] ? el("small", {}, tc(g.max[2])) : null) : null,
          el("div", { class: "vg-cols" },
            el("div", {}, hd("🎁", "무료로 모으기"),
              el("div", { class: "vg-earn" }, ...g.earn.map(([ic, lb, v, s]) => el("div", {}, el("i", { "aria-hidden": "true" }, ic), el("span", {}, tc(lb)), el("b", {}, tc(v)), s ? el("small", {}, tc(s)) : null)))),
            el("div", {}, ...(g.vote ? [hd("🗳", "투표하기"), el("div", { class: "vg-vote" }, ...g.vote.map(([ic, a, b, s]) => el("div", {}, el("i", { "aria-hidden": "true" }, ic), el("span", {}, tc(a)), el("em", { "aria-hidden": "true" }, "→"), el("b", {}, tc(b)), s ? el("small", {}, tc(s)) : null)))] : []),
              ...(g.exp ? [hd("⏳", "사라지는 때"), el("div", { class: "vg-exp" }, ...g.exp.map(([a, b]) => el("span", {}, tc(a), el("b", {}, tc(b)))))] : []))),
          g.tip ? el("p", { class: "vg-tip" }, `💡 ${tc(g.tip)}`) : null].filter(Boolean));
      };
      apps.forEach((g) => chips.append(Object.assign(el("button", { type: "button" }, appIcon(g.app, nm(g)), el("span", {}, nm(g))), { onclick: () => showApp(g) })));
      showApp(apps[0]);
      panes.vote = el("div", { class: "vg-wrap" },
        el("div", { class: "vg-side" }, now && todayKst <= now.until ? el("div", { class: "vg-now" }, el("b", {}, `🔥 ${tc(now.title)}`), el("ol", {}, ...now.steps.map((x) => el("li", {}, tc(x)))), ext(now.url, now.credit, " ↗")) : null, chips), card);
    }
    // ② 스밍: 그림 카드 (howto.yml streaming)
    const goalLine = () => {  // 다음 돌파까지 가장 가까운 MV
      const g = (data.mvs || []).filter((v) => v.forecast && v.forecast.target > v.views).map((v) => ({ v, left: v.forecast.target - v.views })).sort((a, b) => a.left - b.left)[0];
      if (!g) return null;
      const pct = Math.min(100, g.v.views / g.v.forecast.target * 100);
      return el("a", { class: "gt-goal", href: `https://youtu.be/${g.v.id}`, target: "_blank", rel: "noopener" }, el("b", {}, `🎯 ${tc("지금 목표")}`),
        el("span", {}, t("tn_goal", { s: (((g.v.title || "").match(/['‘’]([^'‘’]+)['‘’]/) || [])[1] || "MV") + (/INFINITE/i.test(g.v.title) ? " INFINITE" : ""), t: compact.format(g.v.forecast.target), n: compact.format(g.left) })), el("i", {}, el("u", { style: `width:${pct.toFixed(1)}%` })));
    };
    for (const k of ["kr", "yt", "gl"]) {
      const gs = SG.filter((g) => g.tab === k);
      if (!gs.length) continue;
      panes[k] = el("div", {}, k === "yt" ? goalLine() : null, el("div", { class: `gt-groups${gs.length === 1 ? " one" : ""}` }, ...gs.map((g) => el("div", { class: "gt-box" },
        el("div", { class: "gt-h" }, el("b", {}, tc(g.title)), g.credit ? ext(`https://x.com/${g.credit.slice(1)}`, g.credit) : null),
        el("div", { class: "gt-list" }, ...g.cards.map(([ic, a, b]) => el("div", {}, el("i", { "aria-hidden": "true" }, ic), el("span", {}, el("b", {}, tc(a)), el("small", {}, tc(b))))))))));
    }
    const TABS = [["vote", "📱", "투표 앱"], ["kr", "🎧", "국내 음원"], ["yt", "▶️", "유튜브"], ["gl", "🌏", "해외 스밍"]].filter(([k]) => panes[k]);
    if (TABS.length) {
      const btns = TABS.map(([k, ic, lb]) => Object.assign(el("button", { type: "button", role: "tab" }, el("i", { "aria-hidden": "true" }, ic), el("span", {}, tc(lb))), { onclick: () => pickTab(k) }));
      const pickTab = (k) => { TABS.forEach(([x], i) => { btns[i].classList.toggle("on", x === k); btns[i].setAttribute("aria-selected", String(x === k)); panes[x].hidden = x !== k; }); };
      $("gtTabs").append(...btns); body.append(...TABS.map(([k]) => panes[k])); pickTab(TABS[0][0]);
      const jump = () => $("howtoSec").scrollIntoView({ behavior: "smooth", block: "start" });
      openGuide = (app) => { const g = guideOf(app); if (g && showApp) { pickTab("vote"); showApp(g); jump(); } };
      // 투표 제목 바로 아래 버튼 + 가이드 탭 맨 위 링크
      $("vgTop").replaceChildren(el("span", {}, `📱 ${tc("투표권 모으는 법")}`), el("small", {}, tc("앱별 투표 가이드")), el("b", { "aria-hidden": "true" }, "›"));
      $("vgTop").onclick = () => { pickTab("vote"); jump(); }; $("vgTop").hidden = !panes.vote;
      const gl = $("vgFromGuide");
      gl.replaceChildren(el("span", { class: "gl-ico", "aria-hidden": "true" }, "📚"), el("span", { class: "gl-tx" }, el("b", {}, tc("스밍·투표 가이드")), el("small", {}, TABS.map(([, , lb]) => tc(lb)).join(" · "))), el("span", { class: "gl-go", "aria-hidden": "true" }, "→"));
      gl.onclick = (e) => { e.preventDefault(); location.hash = "#cheer"; setTimeout(jump, 150); };
      gl.hidden = false;
      $("howtoChecked").textContent = `${(VG.checked || howto.checked || "").replaceAll("-", ".")} · ${tc("앱 규칙은 바뀔 수 있어요. 투표 전에 앱에서 한 번 더 확인해 주세요")}`;
    } else $("howtoSec").remove();
  }

  const renderCharts = () => {
    $("charts").replaceChildren();
    const n = (x) => Number(x).toLocaleString(locale);
    const key = (x) => String(x).toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9가-힣]/g, "");
    const kc = data.kcharts, sp = data.spotify, sl = data.sales;
    const songs = (kc && kc.songs) || [];
    const spBy = Object.fromEntries(((sp && sp.songs) || []).map((x) => [key(x.song), x]));
    const chg = (x) => x.prev == null || x.prev === x.rank ? null
      : el("span", { class: x.prev > x.rank ? "up" : "down" }, `${x.prev > x.rank ? "▲" : "▼"}${Math.abs(x.prev - x.rank)}`);

    // ① 맨 위 요약 3칸: 최고 순위 · Spotify 하루 합계 · 앨범 초동
    const best = songs.flatMap((s_) => s_.ranks.filter((x) => !/주간/.test(x.chart)).map((x) => ({ ...x, song: s_.song }))).sort((a, b) => a.rank - b.rank)[0];
    const spDay = ((sp && sp.songs) || []).reduce((a, x) => a + (x.daily || 0), 0);
    const hs = (sl && sl.hanteo) || {};
    const tile = (label, value, sub) => el("div", { class: "now-tile" }, el("span", { class: "muted small" }, label), el("b", {}, value), sub ? el("span", { class: "muted small" }, sub) : null);
    $("charts").append(el("div", { class: "now-tiles" },
      tile(t("now_best"), best ? `${best.rank}${t("kc_rank")}` : t("kc_out"), best ? `${tc(best.chart)} · ${best.song}` : null),
      sp ? tile(t("now_sp"), spDay ? `+${compact.format(spDay)}` : "—", t("sp_asof", { d: sp.date.slice(5).replace("-", ".") })) : null,
      hs.first_week || hs.total ? tile(t("now_sales"), n(hs.first_week || hs.total), "Hanteo") : null));

    // ② 탭: 순위 · 재생 · 판매량
    const panes = {};
    const tabs = el("div", { class: "filter-row ev-tabs now-tabs" });
    const body = el("div", {});
    const TABS = [["rank", "now_t_rank"], ["play", "now_t_play"], ["sales", "now_t_sales"], ["subs", "now_t_subs"]]
      .filter(([k]) => (k !== "sales" || sl) && (k !== "subs" || (data.accounts || []).length));
    let cur = pref.get("nowTab", "rank");
    if (!TABS.some(([k]) => k === cur)) cur = "rank";
    const show = () => {
      tabs.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.k === cur));
      for (const [k, el_] of Object.entries(panes)) el_.hidden = k !== cur;
    };
    for (const [k, label] of TABS) {
      const b = el("button", { type: "button", "data-k": k }, t(label));
      b.addEventListener("click", () => { cur = k; pref.set("nowTab", k); show(); requestAnimationFrame(() => { if (window.Chart) rankCharts(); }); });
      tabs.append(b);
    }
    $("charts").append(tabs, body);

    const flagOf = (cc) => cc.toUpperCase().replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));
    const ccName = (cc) => { try { return new Intl.DisplayNames([locale], { type: "region" }).of(cc); } catch (e) { return cc; } };
    // 순위: 곡 × 차트 표 (지금 순위, ▲▼는 어제·지난주 대비) + 순위 추이 그래프 하나
    const COLS = ["멜론 TOP100", "멜론 HOT100", "멜론 일간", "지니 TOP200", "벅스 실시간", "FLO 차트", "써클 디지털 주간", "써클 스트리밍 주간"];
    const used = COLS.filter((c) => songs.some((s_) => s_.ranks.some((x) => x.chart === c) || (s_.today_best || {})[c]) || ["멜론 HOT100", "멜론 TOP100", "지니 TOP200"].includes(c));
    const rankPane = panes.rank = el("div", { class: "now-pane" },
      el("p", { class: "muted small" }, kc ? t("kc_now", { h: (kc.checked || "").slice(11, 13) }) : t("no_charts")),
      songs.length ? el("div", { class: "now-scroll" }, el("table", { class: "now-table" },
        el("thead", {}, el("tr", {}, el("th", {}, t("sp_song")), ...used.map((c) => el("th", {}, ...tc(c.replace(" 주간", "")).split(" ").flatMap((w, i) => i ? [el("br"), w] : [w]), /주간/.test(c) ? el("small", { class: "muted" }, ` (${t("now_week")})`) : null)))),
        el("tbody", {}, ...songs.map((s_) => el("tr", {}, el("td", {}, s_.song), ...used.map((c) => {
          const x = s_.ranks.find((r) => r.chart === c);
          const tb = (s_.today_best || {})[c];
          return x ? el("td", { class: "hit" }, el("b", {}, x.rank), " ", chg(x))
            : el("td", { class: "muted" }, "–", tb ? el("small", { class: "kc-tb" }, t("kc_today_best", { n: tb })) : null);
        })))))) : null,
      (data.charts || []).some((c) => c.ranks.length > 1) ? el("div", {}, el("h3", { class: "now-h" }, t("now_trend")),
        el("div", { class: "filter-row ev-tabs", id: "rankTrendPick" }),
        el("div", { class: "chart-box now-chart" }, el("canvas", { id: "rankTrend" })),
        el("p", { class: "muted small", id: "rankTrendNote" })) : null);

    // 재생: 곡별 Spotify 누적·하루, 지니 재생, 멜론 좋아요 + Spotify 하루 재생 그래프
    const names = songs.length ? songs.map((s_) => s_.song) : ((sp && sp.songs) || []).map((x) => x.song);
    const cnt = (s_, k) => (songs.find((x) => x.song === s_) || { counts: {} }).counts[k];
    const two = (tot, day) => tot == null ? el("td", { class: "muted" }, "–") : el("td", {}, n(tot), day != null ? el("div", { class: "up small" }, `+${n(day)}`) : null);
    panes.play = el("div", { class: "now-pane" },
      el("div", { class: "now-scroll" }, el("table", { class: "now-table play" },
        el("thead", {}, el("tr", {}, el("th", {}, t("sp_song")), el("th", {}, t("sp_global")), el("th", {}, t("kc_genie")), el("th", {}, t("kc_like")))),
        el("tbody", {}, ...names.map((s_) => { const x = spBy[key(s_)] || {}; const g = cnt(s_, "지니 재생"), lk = cnt(s_, "멜론 좋아요");
          return el("tr", {}, el("td", {}, s_), two(x.total, x.daily), two(g && g.total, g && g.daily), two(lk && lk.total, lk && lk.daily)); })))),
      el("p", { class: "muted small" }, t("now_play_note")),
      (data.charts || []).some((c) => (c.streams || []).length > 1) ? el("div", {}, el("h3", { class: "now-h" }, t("now_daily")),
        el("div", { class: "chart-box now-chart" }, el("canvas", { id: "playTrend" }))) : null,
      // Spotify 나라별 일간 Top 200 (든 날만 그 나라 순위·재생 수가 나옴)
      ((data.spotify_country || {}).songs || []).length ? el("div", {}, el("h3", { class: "now-h" }, t("sc_title")),
        el("div", { class: "now-scroll" }, el("table", { class: "now-table sc-table" },
          el("thead", {}, el("tr", {}, el("th", {}, t("sp_song")), el("th", {}, t("sc_country")), el("th", {}, t("sc_last")), el("th", {}, t("sc_peak")))),
          el("tbody", {}, ...data.spotify_country.songs.flatMap((sg) => sg.countries.map((r, i) => el("tr", {},
            el("td", {}, i ? "" : sg.song),
            el("td", {}, `${flagOf(r.cc)} ${ccName(r.cc)}`),
            el("td", {}, el("b", {}, `#${r.pos}`), el("small", { class: "muted" }, ` ${r.last.slice(5).replace("-", "/")} · ${compact.format(r.streams)}`)),
            el("td", {}, el("b", {}, `#${r.peak}`), el("small", { class: "muted" }, ` ${r.peak_date.slice(5).replace("-", "/")}`)))))))),
        el("p", { class: "muted small" }, t("sc_note"), " ", ext("https://kworb.net/spotify/artist/1sqWFSwBcJ6eunJRrCsmYb.html", "kworb ↗"))) : null,
      // iTunes 전 세계 앨범·곡 차트 (kworb, 하루 한 번 집계) — 순위·등락·최고·차트인 일수·나라별 순위
      ((data.itunes || {}).items || []).length ? el("div", {}, el("h3", { class: "now-h" }, `🌍 ${t("it_title")}`),
        el("div", { class: "it-list" }, ...data.itunes.items.map((x) => {
          const mv = /^\+\d/.test(x.move) ? el("span", { class: "up" }, `▲${x.move.slice(1)}`) : /^-\d/.test(x.move) ? el("span", { class: "down" }, `▼${x.move.slice(1)}`) : x.move ? el("span", { class: "muted" }, x.move) : null;
          return el("div", { class: "it-row" },
            el("div", { class: "it-h" }, el("b", { class: "it-p" }, `#${x.pos}`), mv, el("span", { class: "it-tt" }, `${x.title} · ${t(x.kind === "album" ? "it_album" : "it_song")}`),
              el("small", { class: "muted" }, ` ${t("it_peak", { n: x.peak })}${x.days ? ` · ${t("it_days", { n: x.days })}` : ""} · ${x.date.slice(5).replace("-", "/")}`)),
            x.cc.length ? el("div", { class: "it-cc" }, ...x.cc.map(([c, r]) => el("span", { class: `it-c${r === 1 ? " one" : ""}`, title: ccName(c) }, `${flagOf(c === "UK" ? "GB" : c)} #${r}`))) : null);
        })),
        el("p", { class: "muted small" }, t("it_note"), " ", ext("https://kworb.net/aww/", "kworb ↗"))) : null,
      sp && sp.artist ? ext(`https://open.spotify.com/artist/${sp.artist}`, "Spotify ↗") : null);

    // 판매량
    const salesPane = panes.sales = el("div", { class: "now-pane" });
    // 앨범 판매량: 한터 일차별(초동) + 써클 주간 (공식)
    // (sl = data.sales 위에서)
    if (sl) {
      const n = (x) => Number(x).toLocaleString(locale);
      const hd = (sl.hanteo && sl.hanteo.days) || [];
      const max = Math.max(1, ...hd.map((x) => x.n));
      const wkLabel = (k) => { const [y, w] = k.split("-").map(Number); const j4 = new Date(Date.UTC(y, 0, 4)); const mon = new Date(j4.getTime() + ((w - 1) * 7 - ((j4.getUTCDay() + 6) % 7)) * 86400000); return `${mon.getUTCMonth() + 1}/${mon.getUTCDate()}~`; };
      const hs = sl.hanteo || {};
      // 한눈에: 한터 누적(초동 + 이후 주간 + 주간 집계 뒤 일간) · 주차별(한터·써클 나란히) · 초동 일별은 접어서
      const hw = sl.hanteo_weekly || [];
      const hdy = sl.hanteo_daily || [];
      const lastEnd = hw.length ? (hw.at(-1).end || "") : (hd.length ? hd.at(-1).date : "");
      const after = hdy.filter((x) => x.date > lastEnd);
      const cum = (hs.first_week || hs.total || 0) + hw.reduce((a, x) => a + x.sales, 0) + after.reduce((a, x) => a + x.sales, 0);
      const yest = hdy.at(-1);
      const mon = (iso) => `${+iso.slice(5, 7)}/${+iso.slice(8)}~`;
      const md = (ms) => { const d = new Date(ms); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
      const rng = (iso, off = 0) => { const a = new Date(`${iso}T00:00:00Z`).getTime() + off * 86400000; return `${md(a)}~${md(a + 6 * 86400000)}`; };  // 7일 범위 'M/D~M/D'
      const weeks = [];  // 주차: 1주차 = 발매 주
      const rel = new Date(`${sl.release}T00:00:00Z`);
      const wkOf = (iso) => Math.floor((new Date(`${iso}T00:00:00Z`) - rel) / (7 * 86400000)) + 1;
      if (hs.first_week || hs.total) weeks[1] = { label: mon(sl.release), ht: hs.first_week || hs.total, htRank: hs.week_rank || null };
      for (const x of hw) { const k = wkOf(x.start); weeks[k] = { ...(weeks[k] || {}), label: mon(x.start), ht: x.sales, htRank: x.rank }; }
      for (const x of sl.circle || []) {
        const [y, w] = x.week.split("-").map(Number); const j4 = new Date(Date.UTC(y, 0, 4));
        const m0 = new Date(j4.getTime() + ((w - 1) * 7 - ((j4.getUTCDay() + 6) % 7)) * 86400000).toISOString().slice(0, 10);
        const k = wkOf(m0); weeks[k] = { ...(weeks[k] || { label: mon(m0) }), ciDate: rng(m0, -1), ...(x.out ? { ciOut: true, ciCut: x.cut } : { ci: x.sales, ciRank: x.rank, ciVers: x.versions || [] }) };  // 써클 주 = 일~토
      }
      for (const x of sl.retail || []) {  // 리테일 주는 일요일 시작 → 다음 날(월)로 주차 맞춤
        const k = wkOf(new Date(new Date(`${x.start}T00:00:00Z`).getTime() + 86400000).toISOString().slice(0, 10));
        weeks[k] = { ...(weeks[k] || { label: mon(x.start) }), rtDate: rng(x.start), ...(x.out ? { rtOut: true, rtCut: x.cut } : { rt: x.sales, rtRank: x.rank, rtVers: x.versions || [] }) };
      }
      const curWk = wkOf(new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10));
      const wkSum = {};  // 주간 집계 전 주차: 한터 일간 합계 (100위 안인 날만)
      const wkDays = {};  // 그 주에 100위 안이라 잡힌 날 (나머지 날은 100위 밖이라 안 셈)
      for (const x of after) { wkSum[wkOf(x.date)] = (wkSum[wkOf(x.date)] || 0) + x.sales; (wkDays[wkOf(x.date)] = wkDays[wkOf(x.date)] || []).push(`${+x.date.slice(5, 7)}/${+x.date.slice(8)}`); }
      // 주차 날짜는 한터 기준(발매 주 월요일부터 7일씩) — 리테일(일요일 시작) 날짜가 섞이지 않게
      for (let k = 1; k <= curWk; k++) weeks[k] = { ...(weeks[k] || {}), label: rng(new Date(rel.getTime() + (k - 1) * 7 * 86400000).toISOString().slice(0, 10)) };  // 한터 주 = 월~일
      const cell = (lab, v, rank, vers, out, cut, kCut, kOut, empty) => {  // 합계 + 순위만 (버전별·컷은 눌러 보기/툴팁)
        const best = vers && vers.length ? Math.min(...vers.map((x) => x.rank || 999)) : rank;
        const tip = vers && vers.length > 1 ? vers.map((x) => `${x.name.replace(/^.*?\((.+)\)$/, "$1")} ${n(x.sales)} #${x.rank}`).join(" · ") : (out && cut ? t(kCut, { n: n(cut) }) : "");
        return el("td", { "data-l": lab, ...(tip ? { title: tip } : {}) }, el("div", { class: "cv" }, ...(v != null
          ? [n(v), best && best < 999 ? el("small", { class: "muted" }, ` #${best}`) : null]
          : [el("span", { class: "muted small" }, out ? t(kOut) : empty)])));
      };
      salesPane.append(el("details", { class: "sp-box sales-box", open: "" },
        el("summary", { class: "sp-head" }, el("b", {}, t("sales_title", { a: sl.album }))),
        el("div", { class: "sales-tiles" },
          cum ? el("div", { class: "now-tile big" }, el("span", { class: "muted small" }, t("sales_cum")), el("b", {}, n(cum)), el("small", { class: "muted" }, "Hanteo")) : null,
          (() => {  // 써클 누적 (공식 주간 합계)
            const cw = (sl.circle || []).filter((x) => x.sales), cc = cw.reduce((a, x) => a + x.sales, 0);
            if (!cc) return null;
            const [y, w] = cw.at(-1).week.split("-").map(Number), j4 = new Date(Date.UTC(y, 0, 4));
            const sun = new Date(j4.getTime() + ((w - 1) * 7 - ((j4.getUTCDay() + 6) % 7) + 5) * 86400000);  // 써클 주는 토요일에 끝남
            return el("div", { class: "now-tile" }, el("span", { class: "muted small" }, t("sales_circle_cum")), el("b", {}, n(cc)),
              el("small", { class: "muted" }, `Circle · ~${sun.getUTCMonth() + 1}/${sun.getUTCDate()}`));
          })(),
          hs.first_week ? el("div", { class: "now-tile" }, el("span", { class: "muted small" }, t("sales_first")), el("b", {}, n(hs.first_week)), el("small", { class: "muted" }, `${mon(sl.release)} 7${t("sales_days")}${hs.week_rank ? ` · ${t("sales_wk_rank", { n: hs.week_rank })}` : ""}`)) : null,
          hw.length ? el("div", { class: "now-tile" }, el("span", { class: "muted small" }, `${t("sales_ht_weekly")} · ${t("sales_last_week")}`), el("b", {}, n(hw.at(-1).sales)), el("small", { class: "muted" }, `${rng(hw.at(-1).start)} · #${hw.at(-1).rank}`)) : null,
          (sl.hanteo_monthly || []).length ? (() => {  // 한터 월간 (지난달) — 일간·주간과 헷갈리지 않게 '월간' 표시
            const m = sl.hanteo_monthly.at(-1), mn = new Date(`${m.month}-01T00:00:00Z`).toLocaleDateString(locale, { month: "short", timeZone: "UTC" });
            return el("div", { class: "now-tile" }, el("span", { class: "muted small" }, t("sales_month")), el("b", {}, n(m.sales)), el("small", { class: "muted" }, `${mn} · #${m.rank}`));
          })() : null,
          yest ? el("div", { class: "now-tile" }, el("span", { class: "muted small" }, t("sales_ht_daily")), el("b", {}, n(yest.sales)), el("small", { class: "muted" }, `${t("sales_tallied", { d: `${+yest.date.slice(5, 7)}/${+yest.date.slice(8)}` })} · #${yest.rank}`)) : null),
        el("table", { class: "sp-table sales-weeks" },
          el("thead", {}, el("tr", {}, el("th", {}, t("sales_week")), ...[["Hanteo", "sales_h_ht"], ["Circle", "sales_h_ci"], [t("sales_retail"), "sales_h_rt"]].map(([h, k]) => el("th", {}, h, el("div", { class: "muted small th-sub" }, t(k)))))),
          el("tbody", {}, ...weeks.map((w, k) => w ? el("tr", {},
            el("td", {}, el("b", {}, t("sales_wk_n", { n: k })), " ", el("span", { class: "muted small" }, w.label)),
            el("td", { "data-l": "Hanteo" }, el("div", { class: "cv" }, ...(w.ht != null ? [n(w.ht), w.htRank ? el("small", { class: "muted" }, ` #${w.htRank}`) : null] : (k === curWk && (wkSum[k] || 0) > 0 ? [n(wkSum[k]), el("div", { class: "muted small" }, `${t("sales_counting")} · ${t("sales_only", { d: (wkDays[k] || []).join("·") })}`)] : [el("span", { class: "muted small" }, k === curWk ? t("sales_counting") : "–")])))),
            cell("Circle", w.ci, w.ciRank, w.ciVers, w.ciOut, w.ciCut, "sales_out_cut", "sales_out", k >= curWk - 1 ? t("sales_soon") : "–"),
            cell(t("sales_retail"), w.rt, w.rtRank, w.rtVers, w.rtOut, w.rtCut, "sales_out50_cut", "sales_out50", k >= curWk - 1 ? t("sales_soon") : "–")) : null).filter(Boolean))),
        hd.length ? el("details", { class: "sales-firstweek" }, el("summary", { class: "small" }, t("sales_first_days")),
          el("div", { class: "sales-bars", role: "img", "aria-label": hd.map((x) => `${x.date.slice(5)} ${n(x.n)}${x.rank ? ` #${x.rank}` : ""}`).join(", ") },
            ...hd.map((x) => el("div", { class: "sb", title: `${x.date.slice(5).replace("-", "/")} · ${n(x.n)}` },
              el("span", { class: "sb-n" }, x.n >= 10000 ? `${(x.n / 10000).toFixed(1)}만` : n(x.n)),
              el("i", { style: `height:${Math.max(4, Math.round((x.n / max) * 64))}px` }),
              el("span", { class: "sb-d" }, x.date.slice(5).replace("-", "/")),
              x.rank ? el("span", { class: "sb-r" }, `#${x.rank}`) : null))),
          el("p", { class: "muted small" }, t("sales_days_src"), " ", hs.post ? ext(hs.post, "@koreansales_twt ↗") : null)) : null,
        el("details", { class: "sales-basis" }, el("summary", { class: "small" }, t("sales_basis")),
          el("ul", { class: "muted small" }, ...["sales_b1", "sales_b2", "sales_b3", "sales_b4"].map((k) => el("li", {}, t(k))))),
        hs.week_url ? ext(hs.week_url, `Hanteo ${t("sales_wk_n", { n: 1 })} ↗`) : null,
        ext("https://www.hanteochart.com/ko/charts/album/weekly", "Hanteo Chart ↗"),
        ext("https://circlechart.kr/page_chart/album.circle?nationGbn=T&serviceGbn=ALL&termGbn=week", "Circle Chart ↗")));
    }
    // 구독자·팔로워 추이 (한눈에 탭에서 옮김)
    if ((data.accounts || []).length) panes.subs = el("div", { class: "now-pane" },
      el("div", { class: "chart-box now-chart" }, el("canvas", { id: "accountsChart" })));
    for (const p_ of Object.values(panes)) body.append(p_);
    show();
  };
  renderCharts();
  // chart.html로 방금 입력한 순위도 바로 보이게: 워커에서 입력 목록을 받아 날짜별 마지막 순위로 합침
  {
    const api = ((data.push || {}).api || "").replace(/\/$/, "");
    if (api) fetch(`${api}/charts`).then((r) => (r.ok ? r.json() : [])).then((list) => {
      const by = new Map();
      let sChanged = false;
      for (const x of Array.isArray(list) ? list : []) {
        if (x && x.song && x.service && x.at && x.streams != null) {  // 재생 수
          let c = (data.charts = data.charts || []).find((c) => c.song === x.song && c.service === x.service);
          if (!c) { c = { song: x.song, service: x.service, type: "", ranks: [] }; data.charts.push(c); }
          const m = Object.fromEntries(c.streams || []); const d = x.date || String(x.at).slice(0, 10);
          if (m[d] !== Number(x.streams)) { m[d] = Number(x.streams); c.streams = Object.entries(m).sort((a, b) => (a[0] < b[0] ? -1 : 1)); sChanged = true; }
          continue;
        }
        if (x && x.song && x.service && x.at) { const k = `${x.song}\u0000${x.service}`; if (!by.has(k)) by.set(k, []); by.get(k).push(x); }
      }
      let changed = sChanged;
      data.charts = data.charts || [];
      for (const [k, xs] of by) {
        const [song, service] = k.split("\u0000");
        xs.sort((a, b) => (a.at < b.at ? -1 : 1));
        const days = {};
        for (const x of xs) { const d = String(x.at).slice(0, 10); if (x.rank) days[d] = Number(x.rank); else delete days[d]; }
        let c = data.charts.find((c) => c.song === song && c.service === service);
        if (!c) { c = { song, service, type: "", ranks: [] }; data.charts.push(c); }
        const merged = Object.entries({ ...Object.fromEntries(c.ranks), ...days }).sort((a, b) => (a[0] < b[0] ? -1 : 1));
        if (JSON.stringify(merged) !== JSON.stringify(c.ranks)) { c.ranks = merged; changed = true; }
      }
      if (!changed) return;
      renderCharts();
      if (drawn.has("cheer") && window.Chart) rankCharts();
    }).catch(() => {});
  }

  // 정렬: 다가오는(진행 중 포함) 일정 날짜·시간 빠른 순 → 지난 일정 최근 순 → 날짜 없는 공지
  const _nk = (x) => (x.date || "") + " " + (x.time || "");
  const _past = (x) => (x.end_date || x.date) < todayKst;
  const notices = [...(data.notices || [])].sort((a, b) => {
    const ga = !a.date ? 2 : _past(a) ? 1 : 0, gb = !b.date ? 2 : _past(b) ? 1 : 0;
    if (ga !== gb) return ga - gb;
    return ga === 1 ? _nk(b).localeCompare(_nk(a)) : _nk(a).localeCompare(_nk(b));
  });
  // 지금 언어 지역의 판매처(langs)를 먼저 — 예: 일본어 화면이면 일본 판매처가 위로
  const mine = (x) => ((x.langs || []).includes(LANG) ? 0 : (x.langs || []).length ? 2 : 1);
  // 지역 판매처(langs 지정)는 그 언어 화면에서만
  const shops = [...(data.info?.shops || [])].filter((x) => mine(x) < 2).sort((a, b) => mine(a) - mine(b));
  // 한눈에 탭: 음반 구매처 한 번에
  if (shops.length) {
    $("shopGrid").replaceChildren(...shops.map((x) => {
      const a = ext(x.url, tc(x.label));
      a.classList.add("shop");
      if (x.note) a.append(el("span", { class: "muted small" }, tc(x.note)));
      return a;
    }));
    $("shopHome").hidden = false;
    // 오프라인 매장: 지도 + 매장별 입고 글 전부 + 어디서나 살 수 있는 체인 매장
    const offs = [...(data.info?.offline_stores || [])].filter((x) => mine(x) < 2).sort((a, b) => mine(a) - mine(b) || (b.date || "").localeCompare(a.date || ""));
    const chains = (data.info?.chain_stores || []).filter((x) => mine(x) < 2).sort((a, b) => mine(a) - mine(b));
    const mapSearch = (q) => (LANG === "ko" ? `https://map.naver.com/p/search/${encodeURIComponent(q)}` : `https://www.google.com/maps/search/${encodeURIComponent(q)}`);
    if (offs.length) {
      const credit = data.info?.offline_stores_credit;
      $("offlineNote").textContent = [t("off_desc"), credit ? t("off_credit", { who: credit }) : ""].filter(Boolean).join(" · ");
      const region = (x) => tc(String(x.area || "").split(" ")[0]);
      const regions = [...new Set(offs.map(region).filter(Boolean))];
      let rg = "", picked = null, map = null;
      const markers = new Map();
      const pick = (x, fromMap) => {
        picked = x;
        $("offlineList").querySelectorAll(".off-card").forEach((c) => c.classList.toggle("on", c.dataset.name === x.name));
        markers.forEach((m, name) => m.getElement()?.classList.toggle("on", name === x.name));
        if (map && x.lat && !fromMap) map.flyTo([x.lat, x.lng], Math.max(map.getZoom(), 14), { duration: 0.6 });
        if (fromMap) $("offlineList").querySelector(`.off-card[data-name="${CSS.escape(x.name)}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      };
      const card = (x) => {
        const inDate = x.date ? t("off_in", { d: x.date.slice(5).replace("-", ".") }) : "";
        const posts = (x.posts || []).filter((p) => p.url);
        const c = el("div", { class: "off-card", "data-name": x.name, tabindex: "0" },
          el("div", { class: "off-h" }, el("b", {}, tc(x.name)), inDate ? el("span", { class: "chip" }, inDate) : null),
          el("div", { class: "muted small" }, x.addr || tc(x.area), x.approx ? el("span", { class: "off-approx" }, ` · ${t("off_approx")}`) : null),
          x.versions ? el("div", {}, el("span", { class: "chip" }, tc(x.versions))) : null,
          posts.length ? el("div", { class: "off-posts" }, ...posts.map((p) => el("a", { href: p.url, target: "_blank", rel: "noopener" },
            el("span", { class: "muted" }, p.date ? p.date.slice(5).replace("-", ".") : ""), el("span", {}, `${p.text || t("off_post")} ↗`)))) : null,
          el("div", { class: "off-links" },
            ext(mapSearch(x.name), t("off_dir"), ""),
            x.handle ? ext(`https://x.com/${x.handle}`, t("off_acct"), "") : null,
            x.site ? ext(x.site, t("off_site"), "") : null));
        c.addEventListener("click", (e) => { if (!e.target.closest("a")) pick(x); });
        return c;
      };
      const drawOff = () => {
        const list = offs.filter((x) => !rg || region(x) === rg);
        $("offRegions").replaceChildren(...(regions.length > 1 ? ["", ...regions] : []).map((r) => {
          const n = r ? offs.filter((x) => region(x) === r).length : offs.length;
          const b = el("button", { type: "button", class: r === rg ? "on" : "", "aria-pressed": String(r === rg) }, `${r || t("ev_all")} ${n}`);
          b.addEventListener("click", () => { rg = r; drawOff(); });
          return b;
        }));
        $("offlineList").replaceChildren(...list.map(card));
        if (MOBILE) fold($("offlineList"), 3);
        if (map) {
          const pts = list.filter((x) => x.lat).map((x) => [x.lat, x.lng]);
          markers.forEach((m, name) => m.setOpacity(list.some((x) => x.name === name) ? 1 : 0.25));
          if (pts.length) map.fitBounds(pts, { padding: [30, 30], maxZoom: 14 });
        }
        if (picked) pick(picked, true);
      };
      drawOff();
      // 지도는 화면에 보일 때 불러오기 (Leaflet + 오픈스트리트맵, 키 없음)
      const withPins = offs.filter((x) => x.lat);
      if (withPins.length && "IntersectionObserver" in window) {
        const io = new IntersectionObserver((es) => {
          if (!es.some((e) => e.isIntersecting)) return;
          io.disconnect();
          const css = el("link", { rel: "stylesheet", href: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css" });
          const js = el("script", { src: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js" });
          js.onload = () => {
            const L = window.L;
            $("offMap").hidden = false;
            map = L.map("offMap", { scrollWheelZoom: false, attributionControl: true });
            L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(map);
            for (const x of withPins) {
              const m = L.marker([x.lat, x.lng], { icon: L.divIcon({ className: `off-pin${x.approx ? " approx" : ""}`, html: `<i></i><span>${tc(x.name).replace(/[<&>]/g, "")}</span>`, iconSize: [14, 14] }), title: tc(x.name) }).addTo(map);
              m.on("click", () => pick(x, true));
              markers.set(x.name, m);
            }
            // 멀리서 보면 점만, 가까이(동네 수준) 오면 매장 이름까지
            const lbl = () => $("offMap").classList.toggle("labels", map.getZoom() >= 13);
            map.on("zoomend", lbl);
            drawOff();
            lbl();
          };
          js.onerror = () => $("offMap").remove();
          document.head.append(css, js);
        }, { rootMargin: "200px" });
        io.observe($("offlineStores"));
      }
      $("offlineStores").hidden = false;
    }
    if (chains.length) {
      $("chainGrid").replaceChildren(...chains.map((x) => el("a", { class: "chain", href: mapSearch(x.q), target: "_blank", rel: "noopener" },
        el("b", {}, tc(x.name)), x.note ? el("span", { class: "muted small" }, tc(x.note)) : null, el("span", { class: "chain-go" }, t("chain_find")))));
      $("chainStores").hidden = false;
    }
  } else {
    $("shopHome").remove();
    $("shopLink")?.remove();
  }
  // 공지 탭 맨 위: 팬싸·영통·행사 일정을 날짜별 카드로 (지난 일정·날짜 없는 공지는 뒤로)
  if (notices.length) {
    const wd = (d) => kstDate(d).toLocaleDateString(LOCALES[LANG] || "en", { weekday: "short", timeZone: "Asia/Seoul" });
    const days = new Map();
    for (const x of notices) {
      const k = x.date || "";
      if (!days.has(k)) days.set(k, []);
      days.get(k).push(x);
    }
    // 응모 기간: 응모 예정 / 응모 중(~마감) / 오늘 마감 / 응모 끝(당첨 발표) + 진행 막대
    const md = (v) => `${v.slice(5, 10).replace("-", ".")} ${v.slice(11, 16)}`.trim();
    const applyLine = (x) => {
      if (!x.apply_end && !x.announce) return null;
      const now = Date.now(), end = x.apply_end ? kstDate(x.apply_end) : null, st = x.apply_start ? kstDate(x.apply_start) : null;
      let cls, label, text;
      if (end && st && now < st) [cls, label, text] = ["soon", t("fs_ap_soon"), t("fs_ap_from", { t: md(x.apply_start) })];
      else if (end && now < end) [cls, label, text] = [x.apply_end.slice(0, 10) === todayKst ? "today" : "open",
        x.apply_end.slice(0, 10) === todayKst ? t("fs_ap_today") : t("fs_ap_open"), t("fs_ap_until", { t: md(x.apply_end) })];
      // 응모 끝: 당첨 발표일이 아직이면 날짜 표시, 지났으면 숨김
      else [cls, label, text] = ["closed", t("fs_ap_closed"), x.announce && x.announce.slice(0, 10) >= todayKst ? t("fs_announce", { d: x.announce.slice(5, 10).replace("-", ".") }) : ""];
      const pct = end && st && now >= st && now < end ? Math.max(4, ((now - st) / (end - st)) * 100) : 0;
      return el("span", { class: `fs-apply ap-${cls}` }, el("span", { class: "ap-chip" }, label), el("span", {}, text),
        pct ? el("span", { class: "ap-bar" }, el("i", { style: `width:${pct.toFixed(0)}%` })) : null);
    };
    const kind = (x) => (x.short === "영통" ? ["fs-video", t("fs_video")] : x.short === "팬싸" ? ["fs-sign", t("fs_sign")] : ["", tc(x.label)]);
    const name = (x) => (x.short ? x.title.replace(/\s*(영상통화\s*)?팬사인회$/, "") : x.title);
    $("notices").replaceChildren(...[...days].map(([d, list]) => {
      const past = d && d < todayKst;
      const left = d ? Math.round((kstDate(d) - kstDate(todayKst)) / 86400000) : null;
      return el("div", { class: `fs-day${past ? " past" : ""}${d === todayKst ? " today" : ""}` },
        el("div", { class: "fs-date" }, d ? `${d.slice(5).replace("-", ".")} (${wd(d)})` : t("fs_nodate"),
          left != null && left >= 0 ? el("span", { class: "fs-dday" }, left ? `D-${left}` : "D-DAY") : null),
        ...list.sort((a, b) => (a.time || "99").localeCompare(b.time || "99")).map((x) => {
          const [cls, label] = kind(x);
          return el("a", { class: "fs-row", href: x.post || x.url || "#", target: "_blank", rel: "noopener" },
            el("span", { class: "fs-time" }, x.time || "—"),
            el("span", { class: `chip ${cls}` }, label),
            el("span", { class: "fs-name" }, name(x)),
            el("span", { class: "fs-go", "aria-hidden": "true" }, "↗"),
            applyLine(x));
        }));
    }));
  } else {
    $("noticesSec").remove();
  }

  // ---------- 공식 인스타 피드 ----------
  const igPost = (x, withMembers = true) => {
    const iso = x.at ? kstDate(x.at).toISOString() : null;
    return el("a", { class: "ig-post", href: x.url, target: "_blank", rel: "noopener" },
      el("div", { class: "ig-meta" }, el("span", { class: `src src-${x.account === "x" ? "x" : "ig"}` }, x.account === "x" ? "X" : "IG"),
        ageHours(iso) <= NEW_HOURS ? el("span", { class: "chip chip-on" }, "NEW") : null,
        el("span", { class: "muted" }, iso ? when(iso) : ""),
        x.likes != null ? el("span", { class: "muted" }, `♥ ${fmt(x.likes)}`) : null,
        x.comments != null ? el("span", { class: "muted" }, `💬 ${fmt(x.comments)}`) : null),
      el("div", { class: "ig-text" }, (x.text || "") + (x.more ? "…" : "")),
      trBtn(x),
      withMembers && (x.members || []).length ? el("div", { class: "ig-members" }, ...x.members.map((n) => el("span", { class: "chip" }, n))) : null);
  };
  const feed = data.ig_feed || [];
  if (feed.length) {
    // 인스타 | X 두 칸 (각 칸에선 출처 배지 생략)
    const cols = [["igFeed", "igCol", feed.filter((x) => x.account !== "x")], ["xFeed", "xCol", feed.filter((x) => x.account === "x")]];
    const draw = (n) => cols.forEach(([id, , list]) => $(id).replaceChildren(...list.slice(0, n).map((x) => igPost(x))));
    cols.forEach(([, col, list]) => { if (!list.length) $(col).remove(); });
    draw(5);
    if (cols.some(([, , list]) => list.length > 5)) {
      $("igMore").hidden = false;
      $("igMore").onclick = () => { draw(99); $("igMore").remove(); };
    }
  } else {
    $("igFeedSec").remove();
  }

  // ---------- 공지 탭: 공식 공지 글 (사녹 집합 장소·공지·예약 안내) ----------
  const nposts = data.notice_posts || [];
  if (nposts.length) {
    let kind = "";
    const kinds = ["prerec", "place", "notice", "release", "schedule"].filter((k) => nposts.some((x) => x.kind === k));
    // NOTICE_DOT_V2 (12/22): 24시간 안에 올라온 공지 중 아직 안 본 것만 셈 — 공지 탭을 열면 본 것으로 (이 기기에만)
    const seenAt = pref.get("noticeSeen", ""), newest = nposts.map((x) => x.at).sort().pop();
    const fresh = nposts.filter((x) => x.at > seenAt && ageHours(kstDate(x.at).toISOString()) <= 24).length;
    noticeSeen = () => { pref.set("noticeSeen", newest); document.querySelectorAll("#noticeTab .tab-dot, #tabMore .tab-dot, #moreDlg .tab-dot").forEach((x) => x.remove()); };
    if (fresh) $("noticeTab").append(el("span", { class: "tab-dot", "aria-label": t("notice_new", { n: fresh }) }, String(fresh)));
    let draw = () => {
      $("noticeKinds").replaceChildren(...["", ...kinds].map((k) => {
        const b = el("button", { type: "button", class: k === kind ? "on" : "", "aria-pressed": String(k === kind) },
          k ? t(`notice_${k}`) : t("ev_all"));
        b.addEventListener("click", () => { kind = k; draw(); });
        return b;
      }));
      // 카드: 종류 배지 + 제목 한 줄 + 핵심 정보 칩(인원 체크 시간·신청 시간·링크) + 작은 썸네일 — 누르면 원문
      const KIND_ICO = { place: "📍", prerec: "🔔", notice: "📢", release: "💿", schedule: "🗓" };
      const fact = (f) => (f.type === "slot" ? t("np_slot", { r: f.range, t: f.time }) : f.type === "check" ? t("np_check", { t: f.time })
        : f.type === "apply" ? t("np_apply", { d: f.date, a: f.from, b: f.to }) : f.type === "link" ? `🔗 ${f.label}` : "");
      const shown = nposts.filter((x) => !kind || x.kind === kind);
      $("noticePosts").replaceChildren(...shown.slice(0, npMax).map((x) => {
        const iso = kstDate(x.at).toISOString();
        const src = (x.images || [])[0];
        let th = null;
        if (src) {
          th = el("img", { class: "np-th", src, alt: "", loading: "lazy", decoding: "async", referrerpolicy: "no-referrer" });
          th.addEventListener("error", () => th.remove());
        }
        const facts = (x.facts || []).map(fact).filter(Boolean);
        return el("a", { class: "np", href: x.url, target: "_blank", rel: "noopener" },
          el("div", { class: "np-top" }, el("span", { class: `np-kind k-${x.kind}` }, `${KIND_ICO[x.kind] || "📢"} ${t(`notice_${x.kind}`)}`),
            ageHours(iso) <= NEW_HOURS ? el("span", { class: "chip chip-on" }, "NEW") : null,
            el("span", { class: "muted" }, `${x.account === "x" ? "X" : "IG"} · ${when(iso)}`)),
          el("div", { class: "np-body" },
            el("div", { class: "np-main" }, el("div", { class: "np-title" }, x.title || x.text.split("\n")[0]),
              x.desc ? el("div", { class: "np-desc" }, x.desc) : null,
              facts.length ? el("div", { class: "np-facts" }, ...facts.map((f) => el("span", {}, f))) : null,
              trBtn(x)),
            th));
      }));
    };
    let npMax = MOBILE ? 6 : 12;
    const npMore = el("button", { type: "button", class: "more np-more" }, t("more"));
    npMore.addEventListener("click", () => { npMax = 999; draw(); });
    $("noticePosts").after(npMore);
    const draw0 = draw;
    draw = () => { draw0(); npMore.hidden = nposts.filter((x) => !kind || x.kind === kind).length <= npMax; };
    draw();
  } else {
    $("noticePostsSec").append(empty(t("notice_none")));
  }

  // ---------- 콜라보 탭: 다른 팬덤·스테이션과 함께하는 팬 주최 이벤트 (정보만, 알림 없음) ----------
  {
    const list = data.collabs || [];
    const card = (c, past) => el("div", { class: `collab${past ? " past" : ""}` },
      el("div", { class: "cl-when" },
        el("b", {}, `${c.date.slice(5).replace("-", ".")} (${new Date(`${c.date}T12:00:00+09:00`).toLocaleDateString(locale || "en", { weekday: "short", timeZone: "Asia/Seoul" })})`),
        c.time ? el("span", {}, ` ${c.time} KST`) : null,
        c.time && localOf(c.date, c.time) ? el("span", { class: "muted small" }, ` · ${localOf(c.date, c.time)}`) : null),
      el("div", { class: "cl-title" }, tc(c.title)),
      el("div", { class: "cl-meta" },
        c.with ? el("span", { class: "chip" }, `🤝 ${t("collab_with", { who: tc(c.with) })}`) : null,
        c.host ? el("span", { class: "muted small" }, t("collab_host", { who: c.host })) : null),
      c.note ? el("p", { class: "muted small cl-note" }, tc(c.note)) : null,
      c.url && !past ? el("div", { class: "vote-links" }, ext(c.url, t("collab_go"))) : null);
    const up = list.filter((c) => c.date >= todayKst), past = list.filter((c) => c.date < todayKst).reverse().slice(0, 10);
    const out = up.length ? up.map((c) => card(c, false)) : [empty(t("collab_none"))];
    if (past.length) {
      const det = el("details", { class: "cl-past" }, el("summary", {}, t("collab_past", { n: past.length })), ...past.map((c) => card(c, true)));
      out.push(det);
    }
    $("collabs").replaceChildren(...out);
  }

  // ---------- 공지 탭: 사녹 신청 제출 시간 확인 (submissionId 앞 8글자 = 제출 시각, 기기 안에서만 계산) ----------
  {
    const hexTime = (h) => new Date(parseInt(h.slice(0, 8), 16) * 1000);
    const fmt = (d, sec = true) => d.toLocaleString(locale || "en", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", weekday: "short",
      hour: "2-digit", minute: "2-digit", ...(sec ? { second: "2-digit" } : {}), hourCycle: "h23" });
    const hm = (d) => d.toLocaleTimeString("en-GB", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit" });
    const diff = (s) => (s >= 60 ? `+${Math.floor(s / 60)}${t("pcheck_min")} ${s % 60}${t("pcheck_sec")}` : `+${s}${t("pcheck_sec")}`);
    // 공식 공지에서 이 설문의 음방 이름·신청 오픈 시각 찾기 ("신청 기간 : 2026년 11월 13일 (금) PM 9:10 ~")
    const findPost = (survey) => nposts.find((x) => (x.facts || []).some((f) => (f.url || "").includes(survey)) || (x.text || "").includes(survey));
    const openTime = (post) => {
      const m = (post?.text || "").match(/(\d{4})년\s*(\d+)월\s*(\d+)일[^\n~]*?(AM|PM)\s*(\d+):(\d+)/);
      if (!m) return null;
      const h = (+m[5] % 12) + (m[4] === "PM" ? 12 : 0);
      return kstDate(`${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")} ${String(h).padStart(2, "0")}:${m[6]}`);
    };
    $("pcheckIn").placeholder = "https://artist.mnetplus.world/…?submissionId=…";
    $("pcheck").onsubmit = (e) => {
      e.preventDefault();
      const out = $("pcheckOut");
      const v = $("pcheckIn").value.trim();
      const sub = (v.match(/submissionId=([0-9a-f]{24})/i) || v.match(/^([0-9a-f]{24})$/i) || [])[1];
      const survey = (v.match(/surveys\/([0-9a-f]{24})/i) || [])[1];
      if (!sub) { out.replaceChildren(el("p", { class: "pcheck-bad" }, survey ? t("pcheck_nosub") : t("pcheck_bad"))); return; }
      const at = hexTime(sub);
      const post = survey && findPost(survey);
      const open = openTime(post);
      let base = open && at >= open && at - open < 3600000 ? open : null, guess = false;
      if (!base) { base = new Date(Math.floor(at / 600000) * 600000); guess = true; } // 오픈 시각 모르면 직전 10분 단위(:00 :10 :20…) 기준
      const sec = Math.round((at - base) / 1000);
      out.replaceChildren(
        el("div", { class: "pcheck-at" }, fmt(at)),
        post ? el("div", { class: "pcheck-show" }, "📺 " + tc(post.title)) : null,
        el("div", { class: "pcheck-diff" }, t(guess ? "pcheck_guess" : "pcheck_open", { t: hm(base), d: diff(sec) })),
        survey ? el("p", { class: "muted small" }, t("pcheck_made", { t: fmt(hexTime(survey), false) })) : null);
    };
  }

  // 릴스 카드 · 매체 글 카드 (영상·공지 탭과 멤버 창이 같이 씀)
  function reelCard(x) {
    const iso = kstDate(x.at).toISOString();
    let thumb = null;
    if (x.thumb) {
      const img = el("img", { src: x.thumb, alt: "", loading: "lazy", decoding: "async", referrerpolicy: "no-referrer" });
      img.addEventListener("error", () => thumb.remove());
      thumb = el("div", { class: "media-thumb reel-thumb" }, img, el("span", { class: "media-play", "aria-label": t("media_video") }, "▶"));
    }
    const stat = x.likes != null ? `♥ ${Number(x.likes).toLocaleString(locale)}` : "";
    return el("a", { class: "media-card", href: x.url, target: "_blank", rel: "noopener" },
      thumb,
      el("div", { class: "media-body" },
        el("div", { class: "ig-meta" }, el("b", {}, x.by),
          ageHours(iso) <= NEW_HOURS ? el("span", { class: "chip chip-on" }, "NEW") : null,
          el("span", { class: "muted" }, when(iso))),
        el("div", { class: "media-text" }, x.text),
        trBtn(x),
        stat ? el("div", { class: "muted small" }, stat) : null));
  }
  function mpCard(x) {
    const iso = kstDate(x.at).toISOString();
    const src = (x.images || [])[0];
    let thumb = null;
    if (src) {
      const img = el("img", { src, alt: "", loading: "lazy", decoding: "async", referrerpolicy: "no-referrer" });
      img.addEventListener("error", () => thumb.remove());
      thumb = el("div", { class: "media-thumb" }, img, x.video ? el("span", { class: "media-play", "aria-label": t("media_video") }, "▶") : null);
    }
    return el("a", { class: "media-card", href: x.url, target: "_blank", rel: "noopener" },
      thumb,
      el("div", { class: "media-body" },
        el("div", { class: "ig-meta" }, el("b", {}, x.name),
          ageHours(iso) <= NEW_HOURS ? el("span", { class: "chip chip-on" }, "NEW") : null,
          el("span", { class: "muted" }, when(iso))),
        el("div", { class: "media-text" }, x.text)));
  }

  // ---------- 영상 탭: 인스타 릴스 (공식 + 매체가 X에 건 릴스 링크) ----------
  const reels = data.reels || [];
  if (reels.length) {
    let who = "", reelLimit = 12;  // 처음엔 12개만, '더 보기'로 12개씩
    const names = [...new Set(reels.map((x) => x.by))];
    const drawReels = () => {
      $("reelsAccts").replaceChildren(...(names.length > 1 ? ["", ...names] : []).map((n) => {
        const b = el("button", { type: "button", class: n === who ? "on" : "", "aria-pressed": String(n === who) }, n || t("ev_all"));
        b.addEventListener("click", () => { who = n; reelLimit = 12; drawReels(); });
        return b;
      }));
      const shown = reels.filter((x) => !who || x.by === who);
      $("reelsMore")?.remove();
      if (shown.length > reelLimit) {
        const mb = el("button", { type: "button", class: "more", id: "reelsMore" }, `${t("more")} (${shown.length - reelLimit})`);
        mb.addEventListener("click", () => { reelLimit += 12; drawReels(); });
        $("reels").after(mb);
      }
      $("reels").replaceChildren(...shown.slice(0, reelLimit).map(reelCard));
    };
    drawReels();
    $("reelsSec").hidden = false;
  }

  // ---------- 공지 탭: 매체·콘텐츠 계정의 A2O SOUL 글 ----------
  const mposts = data.media_posts || [];
  if (mposts.length) {
    let acct = "";
    const accts = [...new Map(mposts.map((x) => [x.handle, x.name])).entries()];
    const draw = () => {
      $("mediaAccts").replaceChildren(...(accts.length > 1 ? [["", t("ev_all")], ...accts] : []).map(([h, name]) => {
        const b = el("button", { type: "button", class: h === acct ? "on" : "", "aria-pressed": String(h === acct) }, name);
        b.addEventListener("click", () => { acct = h; draw(); });
        return b;
      }));
      $("mediaPosts").replaceChildren(...mposts.filter((x) => !acct || x.handle === acct).map(mpCard));
    };
    draw();
  } else {
    $("mediaPostsSec").append(empty(t("media_none")));
  }

  // ---------- 세계관·앨범 (입덕 탭) ----------
  const info = data.info || {};
  if ((info.lore || []).length) for (const p of info.lore) $("lore").append(el("p", {}, tc(p)));
  else $("loreSec").remove();
  if ((info.albums || []).length) {
    for (const a of info.albums) {
      const foc = a.tracks.filter((x) => (a.focus || []).some((f) => f.toLowerCase() === x.toLowerCase()));
      const cover = (cls) => a.cover ? el("img", { class: `al-cover ${cls}`, src: a.cover, alt: a.title, loading: "lazy" }) : el("div", { class: `al-cover al-ph ${cls}`, "aria-hidden": "true" }, "♪");
      const head = (cls) => el("div", { class: "al-head" }, cover(cls),
        el("div", { class: "al-info" },
          a.kind || a.type ? el("div", { class: "al-kind" }, a.kind ? `[${a.kind}]` : "", a.type ? el("span", { class: "muted" }, `${a.kind ? " " : ""}${tc(a.type)}`) : null) : null,
          el("b", { class: "al-title" }, a.title),
          el("div", { class: "al-artist" }, "A2O SOUL"),
          foc.length ? el("div", { class: "al-focus" }, "▶ ", foc.join(" · ")) : null,
          a.date ? el("div", { class: "muted small" }, [a.date.replaceAll("-", "."), a.time ? `${a.time} KST` : ""].filter(Boolean).join(" "), a.tracks.length ? el("span", { style: "white-space:nowrap" }, ` | ${t("al_tracks_n", { n: a.tracks.length })}`) : null) : null));
      // 목록엔 커버·요약만, 누르면 창에 트랙·버전·링크
      const card = el("button", { type: "button", class: "album" }, head(""));
      card.addEventListener("click", () => {
        const dlg = $("albumDialog");
        $("alDlgTitle").textContent = a.title;
        $("alDlgBody").replaceChildren(el("div", { class: "album album-detail" }, head("al-big"),
          a.tracks.length ? el("ol", { class: "tracks" }, ...a.tracks.map((x) => el("li", {}, x,
            foc.includes(x) ? el("span", { class: "chip chip-on focus" }, t("focus_track")) : null))) : null,
          a.note ? el("div", { class: "muted small" }, tc(a.note)) : null,
          a.versions.length ? el("div", { class: "small" }, el("span", { class: "chip" }, t("album_versions")),
            el("ul", { class: "versions" }, ...a.versions.map((x) => el("li", {}, tc(x))))) : null,
          Object.keys(a.links).length ? el("div", { class: "links small" }, ...Object.entries(a.links).map(([k, u]) => ext(u, k))) : null));
        dlg.showModal();
      });
      $("albums").append(card);
    }
  } else {
    $("albumsSec").remove();
  }

  // 🎤 콘서트·티켓 (info.yml concerts) — 끝나지 않은 공연만, 없으면 칸 숨김
  {
    const cs = ((data.info || {}).concerts || []).filter((c) => (c.end || c.date) >= todayKst).sort((a, b) => (a.date < b.date ? -1 : 1));
    $("concertSec").hidden = false;
    if (!cs.length) $("concerts").replaceChildren(empty(t("concert_none")));  // 발표된 공연 없을 때도 칸은 보이게
    if (cs.length) {
      const d = (v) => v.slice(5, 10).replace("-", ".");
      $("concerts").replaceChildren(...cs.map((c) => el("div", { class: "support" },
        el("div", {}, el("b", {}, tc(c.title))),
        el("div", { class: "muted" }, c.end && c.end !== c.date ? `${d(c.date)} ~ ${d(c.end)}` : d(c.date),
          c.city ? ` · ${tc(c.city)}` : "", c.venue ? ` · ${c.venue}` : ""),
        c.open ? el("div", {}, `🎫 ${t("concert_open", { t: `${d(c.open)} ${c.open.slice(11, 16)}`.trim() })}`) : null,
        c.note ? el("div", { class: "muted small" }, tc(c.note)) : null,
        el("div", { class: "np-facts" }, c.ticket ? ext(c.ticket, `🎟 ${t("concert_ticket")}`) : null, c.url ? ext(c.url, `📢 ${t("concert_notice")}`) : null))));
    }
  }
  // 🌏 팬 이벤트·서포트 (support.yml) — 국내·해외(country: 나라 코드) 같이, 나라별로 거르기 + 제보하기
  // 생카·광고 공지 사진 (support_img.json — X 공지 글 사진) — 글씨 오른쪽에 첫 장만 (여러 장이면 +n), 누르면 공지 글
  const supThumbs = (x) => {
    const imgs = x.images || [];
    if (!imgs.length) return null;
    const u = imgs[0], src = /pbs\.twimg\.com\/media\//.test(u) ? `${u.split("?")[0]}?name=small` : u;
    const im = el("img", { src, alt: "", loading: "lazy", decoding: "async", referrerpolicy: "no-referrer" });
    const a = el("a", { class: "sup-th", href: x.url || src, target: "_blank", rel: "noopener" }, im, imgs.length > 1 ? el("span", { class: "sup-n" }, `+${imgs.length - 1}`) : null);
    im.addEventListener("error", () => { const box = a.parentElement; a.remove(); box && box.classList.remove("has-img"); });
    return a;
  };
  const supports = data.supports || [];
  {
    const flag = (cc) => (/^[A-Z]{2}$/.test(cc || "") ? String.fromCodePoint(...[...cc].map((c) => 0x1f1a5 + c.charCodeAt(0))) : "");
    // SUP_CARD_V1 (12/23): 목록 → 카드, 나라·종류·멤버로 함께 고르기 (개수는 다른 줄에서 고른 것까지 반영)
    const ccName = (cc) => { try { return new Intl.DisplayNames([locale], { type: "region" }).of(cc); } catch (e) { return cc; } };
    const ALL = "*";  // 멤버 없는 것 = 단체
    const order = (data.members || []).map((m) => m.name);
    const F = [
      { k: "cc", label: t("sup_f_cc"), of: (x) => x.country || "KR", name: (v) => `${flag(v)} ${ccName(v)}` },
      { k: "kind", label: t("sup_f_kind"), of: (x) => x.kind || "기타", name: (v) => tc(v) },
      { k: "mem", label: t("lg_who"), of: (x) => x.member || ALL, name: (v) => (v === ALL ? t("lg_all") : v) },
    ];
    for (const f of F) f.vals = [...new Set(supports.map(f.of))];
    F[0].vals.sort((a, b) => (b === "KR") - (a === "KR"));
    F[2].vals.sort((a, b) => (a === ALL ? 99 : order.indexOf(a)) - (b === ALL ? 99 : order.indexOf(b)));
    const sel = { cc: "", kind: "", mem: "" };
    const hit = (x, skip) => F.every((f) => f.k === skip || !sel[f.k] || f.of(x) === sel[f.k]);
    const row = el("div", { class: "sup-filters" }), list = el("div", { class: "supports-list" });
    const md = (d) => d.slice(5).replace("-", ".");
    const dleft = (d) => Math.round((Date.parse(d) - Date.parse(todayKst)) / 864e5);
    const EMO = { "생일카페": "☕", "광고": "📺", "서포트": "💜", "나눔": "🎁", "컵홀더": "🥤", "스트리밍 파티": "🎧", "상영회": "🎬", "네컷": "📸" };
    const card = (x) => {
      const m = (data.members || []).find((y) => y.name === x.member), imgs = x.images || [];
      const full = tc(x.title) || "", cut = /^(.{4,}?)\s*[(（]([^()（）]+)[)）]\s*$/.exec(full);  // 끝 괄호(시간·횟수)는 작은 글씨로
      const fall = () => {  // 포스터가 없으면 멤버 사진, 단체면 공식 단체 컨셉 포토(@A2O_SOUL 11/6 'Dancing in the Dark') — 가로 사진이라 위아래 배경은 사진 끝을 늘려 이음
        const g = !(m && m.photo), src = g ? "https://pbs.twimg.com/media/HWaKAPjaAAASLtT.jpg?name=small" : m.photo;
        const box = el("span", { class: `sup-ph${g ? " sup-grp" : ""}` });
        for (let n = 0; n < (g ? 3 : 1); n++) {
          const f = el("img", { src, alt: "", loading: "lazy", decoding: "async", referrerpolicy: "no-referrer" });
          f.addEventListener("error", () => { box.className = "sup-ph"; box.replaceChildren(el("span", { class: "sup-emo" }, EMO[x.kind] || "🌏")); });
          box.append(f);
        }
        return box;
      };
      const pic = el("div", { class: "sup-pic" });
      if (imgs.length) {
        const u = imgs[0], im = el("img", { src: /pbs\.twimg\.com\/media\//.test(u) ? `${u.split("?")[0]}?name=small` : u, alt: "", loading: "lazy", decoding: "async", referrerpolicy: "no-referrer" });
        im.addEventListener("error", () => im.replaceWith(fall()));
        pic.append(im);
        if (imgs.length > 1) pic.append(el("span", { class: "sup-n" }, `+${imgs.length - 1}`));
      } else pic.append(fall());
      const on = x.start <= todayKst;
      pic.append(el("span", { class: `sup-st${on ? " on" : ""}` }, x.tbd ? tc("날짜 미정") : on ? t("sup_on") : `D-${dleft(x.start)}`));  // SUP_TBD_V1
      return el(x.url ? "a" : "div", { class: "support sup-card", ...(x.url ? { href: x.url, target: "_blank", rel: "noopener" } : {}) }, pic,
        el("div", { class: "sup-body" },
          el("div", { class: "sup-tags" }, el("span", { class: "chip" }, tc(x.kind) || "-"), el("span", { class: "sup-mem" }, x.member || t("lg_all")), x.country ? el("span", {}, flag(x.country)) : null),
          el("b", { class: "sup-t" }, cut ? cut[1] : full),
          cut ? el("div", { class: "sup-d" }, cut[2]) : null,
          el("div", { class: "sup-d" }, x.tbd ? `📅 ${tc("날짜 미정")}` : `📅 ${md(x.start)}${x.open_end ? " ~" : x.end && x.end !== x.start ? ` ~ ${md(x.end)}` : ""}`),
          x.place ? el("div", { class: "sup-d" }, `📍 ${tc(x.place)}`) : null,
          x.design ? el("div", { class: "sup-d" }, `🎨 ${tc("디자인")} ${x.design}`) : null,
          el("div", { class: "sup-d sup-by" }, [x.host ? t("host", { v: x.host }) : "", x.credit ? t("tip_by", { who: x.credit }) : ""].filter(Boolean).join(" · "))));
    };
    const draw = () => {
      row.replaceChildren(...F.filter((f) => f.vals.length > 1).map((f) => {
        const pool = supports.filter((x) => hit(x, f.k));
        return el("div", { class: "sup-fr" }, el("span", { class: "sup-fl" }, f.label), el("div", { class: "filters sup-fb", role: "group", "aria-label": f.label },
          ...["", ...f.vals].map((v) => {
            const n = v ? pool.filter((x) => f.of(x) === v).length : pool.length;
            if (v && !n && sel[f.k] !== v) return null;
            const b = el("button", { type: "button", class: v === sel[f.k] ? "on" : "", "aria-pressed": String(v === sel[f.k]) }, v ? f.name(v) : t("ev_all"), el("span", { class: "sup-c" }, ` ${n}`));
            b.onclick = () => { sel[f.k] = v; const xs = [...row.querySelectorAll(".sup-fb")].map((r) => r.scrollLeft); draw(); row.querySelectorAll(".sup-fb").forEach((r, i) => { r.scrollLeft = xs[i] || 0; }); };
            return b;
          }).filter(Boolean)));
      }));
      const shown = supports.filter((x) => hit(x));
      list.replaceChildren(...(shown.length ? shown.map(card) : [empty(t("no_supports"))]));
    };
    draw();
    $("supports").replaceChildren(row, list,
      data.feedback_url ? el("p", { class: "small" }, ext(data.feedback_url, `📮 ${t("fan_events_tip")}`)) : "");
  }

  const icsUrl = new URL("data/calendar.ics", location.href).href;
  const webcal = icsUrl.replace(/^https?:/, "webcal:");
  document.addEventListener("click", (e) => {  // 캘린더 구독 누름 (애플 webcal · 구글)
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    if (a.href.startsWith("webcal:")) ev("act:cheer.cal_apple");
    else if (a.href.includes("calendar.google.com/calendar/render") && a.href.includes("calendar.ics")) ev("act:cheer.cal_google");
  }, true);
  $("calLinks").append(
    el("a", { href: webcal }, t("cal_apple")),
    ext(`https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`, t("cal_google")),
  );
  const copyBtn = el("button", { type: "button", class: "linkbtn" }, t("cal_copy"));
  copyBtn.addEventListener("click", async () => {
    ev("act:cheer.cal_copy");
    try { await navigator.clipboard.writeText(icsUrl); copyBtn.textContent = t("copied"); } catch (_) { prompt("URL", icsUrl); }
  });
  $("calLinks").append(copyBtn);
  $("votesSec").append(el("p", { class: "small wk-cal" }, `📅 ${t("wk_cal")} `,
    el("a", { href: webcal }, t("cal_apple")), " · ", ext(`https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`, t("cal_google"))));

  // ---------- 응원 탭: 라디오 신청 (오늘 추천 · 문구 만들기 · 보내는 곳) ----------
  {
    const rd = data.howto?.radio || {};
    const progs = rd.programs || [], sts = rd.stations || [], songs = rd.songs || [], sits = rd.situations || [];
    if (!sts.length) $("radioSec")?.remove();
    else {
      const box = $("radio");
      // 지금 방송 중 (평일 편성 기준, KST)
      const kst = new Date(Date.now() + 9 * 3600e3), hm = kst.toISOString().slice(11, 16), wd = kst.getUTCDay();
      const onAir = wd >= 1 && wd <= 5 ? progs.filter((x) => x.start && x.end && x.start <= hm && hm < x.end) : [];
      // 선곡표에서 찾은 최근 방송 (collector/radio.py, 최근 30일)
      const plays = data.radio_plays || [];
      if (plays.length) box.append(el("div", { class: "rd-played" }, el("b", {}, t("radio_played")),
        el("ul", {}, ...plays.slice(0, 6).map((p) => el("li", {},
          el("span", { class: "rd-time" }, `${+p.date.slice(5, 7)}/${+p.date.slice(8)}${p.time ? ` ${p.time}` : ""}`), " ",
          p.url ? ext(p.url, `${p.station} ${p.program}`) : `${p.station} ${p.program}`,
          el("span", { class: "muted" }, ` · ${p.song}`))))));
      // 문구 만들기
      let song = songs[0], sit = sits[0];
      const out = el("textarea", { class: "rd-out", rows: "4", "aria-label": t("radio_make") });
      let drawSlot = () => {};
      const gen = () => { out.value = `${sit ? sit.line : ""}\n\n신청곡: A2O SOUL - ${song}`; drawSlot(); };
      const pick = (list, cur, label, fn) => el("div", { class: "rd-pick" }, el("span", { class: "rd-lbl" }, label),
        ...list.map((x) => { const b = el("button", { type: "button", class: x === cur ? "on" : "" }, typeof x === "string" ? x : tc(x.label));
          b.onclick = () => { fn(x); b.parentNode.querySelectorAll("button").forEach((y) => y.classList.toggle("on", y === b)); gen(); }; return b; }));
      const copy = el("button", { type: "button", class: "rd-copy" }, t("radio_copy"));
      copy.onclick = async () => { try { await navigator.clipboard.writeText(out.value); toast(t("radio_copied")); } catch (_) { out.select(); } };
      box.append(el("div", { class: "rd-make" }, el("h3", {}, t("radio_make")),
        pick(songs, song, t("radio_song"), (x) => { song = x; }),
        pick(sits, sit, t("radio_mood"), (x) => { sit = x; }),
        out, el("div", { class: "rd-row" }, el("p", { class: "muted small" }, t("radio_tip")), copy)));
      // 보내는 곳: 시간대 탭 → 그 시간 프로그램, '문자 보내기'를 누르면 문자 앱에 번호·사연(DJ 이름 인사 포함)이 들어감
      const appLink = (s) => s.ios && IOS ? s.ios : IOS ? `https://www.google.com/search?q=${encodeURIComponent(s.app + " 앱")}`
        : `https://play.google.com/store/search?q=${encodeURIComponent(s.app)}&c=apps`;
      const smsHref = (num, body) => `sms:${encodeURIComponent(num)}${IOS ? "&" : "?"}body=${encodeURIComponent(body)}`;
      const stOf = (name) => sts.find((x) => x.name === name) || {};
      const slots = [...new Set(progs.filter((p) => p.start).map((p) => p.start))].sort();
      const live = (p) => wd >= 1 && wd <= 5 && p.start <= hm && hm < (p.end === "24:00" ? "24:00" : p.end);
      let slot = (progs.find(live) || {}).start || slots.find((x) => x > hm) || slots[0];
      const tabs = el("div", { class: "filters filter-row rd-slots" }), list = el("div", { class: "rd-sts" });
      drawSlot = () => {
        tabs.replaceChildren(...slots.map((x) => {
          const on = progs.some((p) => p.start === x && live(p));
          const b = el("button", { type: "button", class: `${x === slot ? "on" : ""}${on ? " rd-on" : ""}`, "aria-pressed": String(x === slot) }, `${+x.slice(0, 2)}${t("radio_h")}`);
          b.onclick = () => { slot = x; drawSlot(); };
          return b;
        }));
        list.replaceChildren(...progs.filter((p) => p.start === slot).map((p) => {
          const st = stOf(p.station), dj = (p.dj || "").replace(/\s*\(.*\)\s*/, "").trim();
          const body = `${dj ? `${dj}님! ` : ""}${out.value}`;
          return el("div", { class: `rd-st${live(p) ? " rd-live" : ""}` },
            el("div", { class: "rd-ph" }, el("b", {}, p.url ? ext(p.url, p.name) : p.name), live(p) ? el("span", { class: "chip chip-on" }, t("radio_live_short")) : null),
            el("div", { class: "muted small" }, [p.station, st.sms, p.dj, `${p.start}–${p.end || ""}`].filter(Boolean).join(" · ")),
            el("div", { class: "rd-btns" },
              st.sms ? el("a", { class: "rd-send", href: smsHref(st.sms, body) }, `✉️ ${t("radio_send")}`) : null,
              st.app ? ext(appLink(st), `📱 ${st.app}`) : null));
        }));
      };
      const stsN = sts.filter((s) => !progs.some((p) => p.station === s.name));
      box.append(el("h3", {}, t("radio_where")), tabs, list,
        ...(stsN.length ? [el("p", { class: "rd-other small" }, el("b", {}, `${t("radio_other")} `),
          ...stsN.flatMap((s, i) => [i ? " · " : "", el("span", {}, `${s.name} (`), ext(appLink(s), `📱 ${s.app}`), s.sms ? ` ✉️ ${s.sms}` : "", ")"]))] : []),
        el("p", { class: "muted small" }, t("radio_send_tip")),
        el("p", { class: "muted small" }, t("radio_wkday")),
        el("p", { class: "muted small" }, t("radio_sms_note")),
        ...(rd.credit ? [el("p", { class: "pf-src" }, t("radio_credit", { who: rd.credit }))] : []));
      gen();
    }
  }

  // ---------- 응원 탭: 🏆 음방 1위 기준 — 방송별 점수 구성 막대 (howto.yml music_shows) ----------
  {
    const ms = data.howto?.music_shows || {}, shows = ms.shows || [];
    if (!shows.length) $("rulesSec")?.remove();
    else {
      // 색 막대 대신 숫자 표 (가독성) — 투표는 사전·생방 합쳐서, SNS·시청자위원회는 기타
      const wdNow = new Date(Date.now() + 9 * 3600e3).getUTCDay(), WD = t("weekdays") || [];
      const COLS = [["digital", ["digital"]], ["album", ["album"]], ["vote", ["vote", "vote_pre", "vote_live"]], ["video", ["video"]], ["broadcast", ["broadcast"]], ["etc", ["sns", "committee"]]];
      const sum = (p, ks) => ks.reduce((a, k) => a + (+p[k] || 0), 0);
      const tbl = el("table", { class: "rule-tbl" },
        el("thead", {}, el("tr", {}, el("th", {}, ""), ...COLS.map(([k]) => el("th", {}, t(k === "etc" ? "part_etc" : `part_${k}`))))),
        el("tbody", {}, ...shows.map((x) => {
          const p = x.parts || {}, has = Object.keys(p).length, isToday = +x.day === wdNow;
          const cells = has ? COLS.map(([k, ks]) => {
            const v = sum(p, ks);
            const sub = k === "vote" && p.vote_pre && p.vote_live ? el("small", { title: `${t("part_vote_pre")} ${p.vote_pre} · ${t("part_vote_live")} ${p.vote_live}` }, `(${p.vote_pre}+${p.vote_live})`) : null;
            return el("td", { class: v ? (k === "digital" ? "rt-dig" : "") : "rt-zero" }, v ? `${v}` : "–", sub);
          }) : [el("td", { colspan: String(COLS.length), class: "rt-na" }, t("rules_na"))];
          return el("tr", { class: isToday ? "rt-today" : "" },
            el("th", { scope: "row" }, el("b", {}, tc(x.show)), el("small", {}, [WD[+x.day], isToday ? t("today") : ""].filter(Boolean).join(" · "))), ...cells);
        })));
      const apps = shows.filter((x) => x.vote_app).map((x) => `${tc(x.show)} ${x.vote_app}`);
      $("rules").replaceChildren(el("div", { class: "rule-wrap" }, tbl),
        el("p", { class: "muted small" }, t("rules_unit")),
        apps.length ? el("p", { class: "muted small" }, `🗳 ${t("part_vote")}: ${apps.join(" · ")}`) : "",
        // 스밍 참고: 방송별 음원 반영 사이트 + 메모
        shows.some((x) => x.music || x.note) ? el("div", { class: "rule-notes" }, el("b", {}, t("rules_music")),
          el("ul", {}, ...shows.filter((x) => x.music || x.note).map((x) => el("li", {}, el("b", {}, tc(x.show)), " ",
            x.music ? el("span", {}, `🎧 ${x.music}`) : "", x.music && x.note ? " · " : "", x.note ? el("span", { class: "muted" }, tc(x.note)) : "")))) : "");
      $("rulesSrc").textContent = t("rules_src", { d: ms.checked || "" });
    }
  }

  // ---------- 응원 탭: ✅ 오늘 할 일 — 체크는 이 기기에만, 날짜(KST)가 바뀌면 새로 ----------
  {
    const box = $("todo");
    if (box) {
      const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), wd = new Date(Date.now() + 9 * 3600e3).getUTCDay();
      const jump = (id) => () => $(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
      const mv = (data.mvs || []).find((v) => v.category === "mv") || (data.mvs || [])[0];
      const nowStr = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace("T", " ");
      const openVotes = (data.votes || []).filter((v) => (v.start || "") <= nowStr && nowStr <= v.end).sort((a, b) => (a.end < b.end ? -1 : 1)).filter((v, i, l) => i < 2 || v.end === l[1].end);  // 2개까지, 마감이 같은 투표는 다 보여 주기
      const items = [
        mv ? ["mv", `🎬 ${t("todo_mv")}`, `https://www.youtube.com/watch?v=${mv.id}`] : null,
        ["stream", `🎧 ${t("todo_stream")}`, jump("streamSec")],
        ...openVotes.map((v) => [`vote:${v.title}|${v.app || ""}`, `🗳 ${t("todo_vote", { x: tc(v.show) || v.app || "" })}`, jump("votesSec"), [appOnly(v.app || ""), tc(v.title)].filter(Boolean).join(" · ")]),
        wd >= 1 && wd <= 5 && $("radioSec") ? ["radio", `📻 ${t("todo_radio")}`, jump("radioSec")] : null,
        $("fanchantSec") ? ["chant", `📣 ${t("todo_chant")}`, jump("fanchantSec")] : null,
      ].filter(Boolean);
      const draw = () => {
        const done = todoDone();  // 한눈에 탭에서 체크한 것도 같이
        const n = items.filter(([k]) => done[k]).length;
        $("todoCount").textContent = `${n} / ${items.length}`;
        box.replaceChildren(...items.map(([k, label, go_, sub]) => {
          const cb = el("input", { type: "checkbox", "aria-label": label });
          cb.checked = !!done[k];
          cb.addEventListener("change", () => { todoMark(k, cb.checked); draw(); });
          const act = typeof go_ === "string" ? ext(go_, "→") : (() => { const b = el("button", { type: "button", class: "todo-go" }, "→"); b.onclick = go_; return b; })();
          return el("label", { class: `todo-row${done[k] ? " done" : ""}` }, cb,
            el("span", { class: "todo-t" }, label, sub ? el("span", { class: "muted small" }, ` · ${sub}`) : null), act);
        }), n === items.length && items.length ? el("p", { class: "todo-fin" }, t("todo_done")) : "");
      };
      draw();
      window.addEventListener("hashchange", () => { if (location.hash === "#cheer") draw(); });
    }
  }

  // ---------- 응원 탭 맨 위 메뉴 (지금은 안 씀 — 칸마다 접고 펼치기가 생겨서 겹침) ----------
  if ($("cheerMenu")) {
    const cnt = (id, sel) => ($(id) ? $(id).querySelectorAll(sel).length : 0);
    const rg = (data.howto?.streaming || []).find((g) => /라디오/.test(g.title));
    const radio = rg && document.querySelector(`#howto .gd-tile[data-title="${CSS.escape(rg.title)}"]`);
    const tiles = [
      ["🎙", "prerec", "prerecSec", cnt("prerecs", ".vote"), true],
      ["📊", "cheer_now", "chartsSec"],
      ...($("votes")?.children.length ? [["🗳", "tab.vote", "votesSec", cnt("votes", ".vr"), true]] : []),
      ...($("rulesSec") ? [["🏆", "rules_title", "rulesSec"]] : []),
      ["🎧", "cheer_stream", "streamSec"],
      ["📻", "cheer_radio", $("radioSec") || radio],
      ["📣", "cheer_chant", "fanchantSec"],
      ["📚", "cheer_guide", "howtoSec"],
      ...(($("supports") && $("supports").querySelector(".support")) ? [["🎂", "supports", "supportsSec", cnt("supports", ".support"), true]] : []),
      ...($("collabs")?.children.length ? [["🤝", "tab.collab", "collabSec", cnt("collabs", ".collab:not(.past)"), true]] : []),
    ];
    const items = tiles.map(([icon, key, target, n, counted]) => {
      const node = typeof target === "string" ? (target.startsWith("#") ? { hash: target } : $(target)) : target;
      if (!node) return null;
      const b = el("button", { type: "button", class: `cm-tile${counted && n ? " on" : ""}` },
        el("span", { class: "cm-icon", "aria-hidden": "true" }, icon),
        el("span", { class: "cm-label" }, t(key).replace(/^[^\p{L}\p{N}]+/u, "")),  // 위에 아이콘이 있으니 글자 앞 이모지는 빼기
        counted ? el("span", { class: "cm-sub" }, n ? t("cheer_open", { n }) : t("cheer_none")) : null);
      b.addEventListener("click", () => {
        if (node.hash) { location.hash = node.hash; window.scrollTo({ top: 0 }); return; }
        if (node.tagName === "DETAILS") node.open = true;
        if (node.classList?.contains("gd-tile") && !node.classList.contains("on")) node.click();
        node.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      return b;
    }).filter(Boolean);
    if (items.length) $("cheerMenu").append(...items);
    else $("cheerMenu").remove();
  }

  // ---------- MV ----------
  const goal = (f) => (f
    ? el("div", { class: "m goal", title: t("goal_tip") }, t("goal", { target: kr(f.target), days: f.days, rate: kr(f.rate) }))
    : el("div", { class: "m goal" }, t("goal_pending")));
  const mvs = [...data.mvs].sort((a, b) => (b.published_at || "").localeCompare(a.published_at || ""));
  if (mvs.length) {
    for (const v of mvs) $("mvList").append(videoCard(v, null, goal(v.forecast)));
  } else {
    $("mvList").replaceWith(empty(t("empty_mv")));
  }
  // 퍼포먼스 비디오 (티저 제외)
  const perfs = data.videos.filter((v) => /performance video/i.test(v.title) && !/teaser/i.test(v.title))
    .sort((a, b) => (b.published_at || "").localeCompare(a.published_at || ""));
  if (perfs.length) for (const v of perfs) $("perfList").append(videoCard(v, null));
  else $("perfCard").remove();

  // ---------- 멤버 ----------
  const dlg = $("memberDialog");
  $("dlgClose").addEventListener("click", () => dlg.close());
  dlg.addEventListener("close", () => { if (route()[0] === "member") history.replaceState(null, "", "#members"); });
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); }); // 바깥 클릭으로 닫기
  // 인스타그램 공식 임베드 (instagram.com/p|reel/코드 형식만 허용)
  function igEmbeds(urls) {
    return (urls || []).map((u) => /instagram\.com\/(p|reel)\/([\w-]+)/.exec(u)).filter(Boolean)
      .map(([, kind, code]) => el("iframe", {
        class: "ig-embed", src: `https://www.instagram.com/${kind}/${code}/embed`, loading: "lazy",
        title: "Instagram", allowtransparency: "true", scrolling: "no", referrerpolicy: "strict-origin-when-cross-origin",
      }));
  }
  const bdayText = (m) => {
    if (!/^\d{2}-\d{2}$/.test(m.birthday || "")) return "";
    const mo = +m.birthday.slice(0, 2), d = +m.birthday.slice(3);
    return t("bday", { m: mo, d, mon: (t("months") || [])[mo - 1] || mo });
  };
  const facts = (m, withBday) => [withBday && m.real_name ? t("real_name_line", { v: m.real_name }) : "", tc(m.position), m.birth_year ? t("born", { y: m.birth_year }) : "",
    withBday ? bdayText(m) : "", nat(m.nationality), withBday ? m.mbti : ""].filter(Boolean).join(" · ");

  // 매체(음원 사이트·매거진) 프로필 카드에서 나온 정보 — 여담과 따로, 출처별로 묶어서
  const PRESS = /^(QQ뮤직|쿠거우뮤직)( TMI)?:\s*/;
  const pressRow = (m) => {
    const groups = new Map();
    for (const n of m.notes.filter((x) => PRESS.test(x))) {
      const tr = tc(n), i = tr.search(/[:：]/);
      const src = i > 0 ? tr.slice(0, i).trim() : n.match(PRESS)[1];
      const body = i > 0 ? tr.slice(i + 1).trim() : tr;
      if (!groups.has(src)) groups.set(src, []);
      groups.get(src).push(...body.split(/\s*·\s*/).filter(Boolean));
    }
    if (!groups.size) return null;
    return el("div", { class: "pf-row" }, el("div", { class: "pf-label" }, t("press_profile")),
      el("div", { class: "pf-press" }, ...[...groups].map(([src, items]) => el("div", {},
        el("b", { class: "pf-press-src" }, src), el("ul", {}, ...items.map((x) => el("li", {}, x)))))));
  };

  function profile(m) {
    const list = (label, items) => (items.length
      ? el("div", { class: "pf-row" }, el("div", { class: "pf-label" }, label), el("ul", {}, ...items.map((x) => el("li", {}, x))))
      : null);
    const embeds = igEmbeds(m.instagram_posts);
    const tip = (data.guide?.tips || {})[m.name];
    return el("section", { class: "dlg-sec profile" },
      embeds.length ? el("div", { class: "ig-row" }, ...embeds) : null,
      el("div", { class: "pf-facts" }, facts(m, true)),
      m.nicknames.length ? el("div", { class: "pf-row" }, el("div", { class: "pf-label" }, t("nickname")), el("div", {}, m.nicknames.map(tc).join(", "))) : null,
      tip ? el("div", { class: "pf-row" }, el("div", { class: "pf-label" }, "Tip"), el("div", {}, tip)) : null,
      list(t("career"), m.career.map(tc)),
      (m.signatures || []).length || m.signature ? el("div", { class: "pf-row" }, el("div", { class: "pf-label" }, t("signature")),
        el("div", { class: "pf-signs" }, ...((m.signatures || []).length ? m.signatures : [{ src: m.signature }]).map((x) => el("figure", {},
          el("img", { class: "pf-sign", src: x.src, alt: "", loading: "lazy" }),
          x.label ? el("figcaption", { class: "muted small" }, t("sign_src"), " ", x.url ? ext(x.url, x.label) : x.label) : null)))) : null,
      (m.drawings || []).length ? el("div", { class: "pf-row" }, el("div", { class: "pf-label" }, t("drawing")),
        el("div", { class: "pf-signs" }, ...m.drawings.map((x) => el("figure", {},
          el("img", { class: "pf-drawing", src: x.src, alt: "", loading: "lazy" }),
          x.label ? el("figcaption", { class: "muted small" }, t("sign_src"), " ", x.url ? ext(x.url, x.label) : x.label) : null)))) : null,
      (m.profile_history || []).length ? el("div", { class: "pf-row" }, el("div", { class: "pf-label" }, t("history")),
        el("div", { class: "pf-history", tabindex: "0" }, ...m.profile_history.map((h) => el("figure", {},
          h.photo ? el("img", { src: h.photo, alt: h.label, loading: "lazy" }) : igEmbeds([h.instagram])[0],
          h.label ? el("figcaption", {}, h.label) : null)))) : null);
  }

  const avatar = (m, cls = "avatar") => el("div", { class: cls, "aria-hidden": "true" },
    m.photo ? el("img", { src: m.photo, alt: "", loading: "lazy" }) : (m.ko ? m.ko[0] : m.name[0]));

  // ---------- 포토카드 크게 보기: 누르면 크게, 좌우 버튼·스와이프·방향키로 넘기기 ----------
  function openPcViewer(list, idx) {
    const dlg = $("pcView");
    let i = idx;
    const show = () => {
      const x = list[i];
      $("pcViewImg").src = x.src;
      $("pcViewImg").alt = `${x.member} ${tc(x.version)} ${x.label}`;
      $("pcViewCap").textContent = `${x.member} · ${tc(x.version)}${x.label ? ` · ${x.label}` : ""}  (${i + 1}/${list.length})`;
    };
    const go = (d) => { i = (i + d + list.length) % list.length; show(); };
    $("pcPrev").onclick = () => go(-1);
    $("pcNext").onclick = () => go(1);
    $("pcClose").onclick = () => dlg.close();
    dlg.onkeydown = (e) => { if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); };
    let x0 = null;
    dlg.ontouchstart = (e) => { x0 = e.touches[0].clientX; };
    dlg.ontouchend = (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); x0 = null; };
    dlg.onclick = (e) => { if (e.target === dlg) dlg.close(); };
    show();
    const top = document.querySelector("dialog[open]:not(#pcView)");
    if (top && !dlg.open) top.after(dlg);  // 멤버 창 위에 뜨도록
    dlg.showModal();
  }
  // 라벨 두 줄: 윗줄 판매처(또는 앨범 버전), 아랫줄 괄호 안 종류(Photobook 등) — 없으면 빈 줄로 높이 맞춤
  const pcLbl = (label) => {
    const m = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(label || "");
    return el("span", { class: "pc-lbl" }, el("span", {}, m ? m[1] : label || ""), el("span", {}, m ? `(${m[2]})` : "\u00a0"));
  };
  // 구글 로그인 토큰 (커뮤니티·내 포카·맛집이 같이 씀) — gauth.js: 워커 세션 30일(localStorage), 바뀌면 'gtoken' 이벤트
  const gtok = () => GAUTH.get();
  const gLogin = () => {
    const GID = (data.push || {}).google_client_id || "";
    if (!GID) return;
    if (GAUTH.appLogin(GID, t)) return;  // 앱: 앱 안 로그인 (iOS는 Apple·구글 고르기) — gauth.js
    const go = () => { google.accounts.id.initialize({ client_id: GID, callback: (r) => GAUTH.save(r.credential) }); google.accounts.id.prompt(); };
    if (window.google?.accounts) return go();
    const sc = document.createElement("script"); sc.src = "https://accounts.google.com/gsi/client"; sc.onload = go; document.head.append(sc);
  };
  // 내 포카: 가진 카드 — 이 기기(localStorage)에 바로 저장 + 구글 로그인하면 서버(D1)에도 저장해 다른 기기와 같이 봄
  const PCM = (() => {
    const KEY = "pc_have", API = ((data.push || {}).api || "").replace(/\/$/, "");
    let have = new Set();
    try { have = new Set(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch (_) {}
    // 분류가 바뀐 카드: 예전 id → 새 id (체크해 둔 것 안 잃게)
    const MOVE = [["예판 특전|KakaoTalk|", "럭키드로우|KakaoTalk|"]];
    const mv = (set) => { let n = 0; [...set].forEach((k) => MOVE.forEach(([a, b]) => { if (k.startsWith(a)) { set.delete(k); set.add(b + k.slice(a.length)); n++; } })); return n; };
    const S = { on: false, filter: "", synced: false, fns: [] };
    S.id = (x) => `${x.version}|${x.label}|${x.member}`;
    S.has = (x) => have.has(S.id(x));
    S.size = () => have.size;
    S.emit = () => S.fns.forEach((f) => f());
    const local = () => { try { localStorage.setItem(KEY, JSON.stringify([...have])); } catch (_) {} };
    if (mv(have)) local();
    const call = (opts = {}) => fetch(API + "/pc/mine", { ...opts, headers: { "Content-Type": "application/json", Authorization: `Bearer ${gtok()}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)));
    let timer;
    const push = () => { clearTimeout(timer); timer = setTimeout(() => { if (gtok()) call({ method: "POST", body: JSON.stringify({ ids: [...have] }) }).catch(() => {}); }, 1200); };
    S.toggle = (x) => { const k = S.id(x); if (have.has(k)) have.delete(k); else have.add(k); local(); push(); S.emit(); };
    S.pull = async () => {  // 로그인하면 서버 것과 합침 (이 기기에서 체크한 것도 안 잃게)
      if (!gtok() || !API) return;
      try {
        const r = await call();
        const before = have.size, server = new Set(r.ids || []), moved = mv(server);
        server.forEach((k) => have.add(k));
        local();
        if (have.size !== server.size || moved) push();
        S.synced = true;
        if (have.size !== before || !S.didPull) S.emit();
        S.didPull = true;
      } catch (_) { S.synced = false; S.emit(); }
    };
    window.addEventListener("gtoken", () => S.pull());
    return S;
  })();
  // 🔁 포카 교환: 포카 칸에서 카드 골라 교환 글 쓰기 + 최근 교환 글 (커뮤니티 '포카 교환' 게시판)
  const PC_BY_ID = new Map((data.photocards || []).map((x) => [PCM.id(x), x]));
  const TRD = { on: false, sel: new Set(), fns: [] };
  const TRADE_API = ((data.push || {}).api || "").replace(/\/$/, "");
  const tradeThumbs = (ids, max = 4) => {
    const cs = (ids || []).map((k) => PC_BY_ID.get(k)).filter(Boolean);
    return cs.length ? el("span", { class: "tr-thumbs" }, ...cs.slice(0, max).map((c) => el("img", { src: c.src, alt: "", loading: "lazy" })),
      cs.length > max ? el("span", { class: "tr-more" }, `+${cs.length - max}`) : null) : null;
  };
  // 최근 교환 글 3개 (멤버 지정 가능) — 로그인 안 했으면 미리보기(제목·카드만)
  const tradeRecent = (member) => {
    const box = el("div", { class: "tr-recent", hidden: "" });
    if (!TRADE_API) return box;
    const q = new URLSearchParams({ b: "trade", ...(member ? { m: member } : {}) });
    fetch(`${TRADE_API}/board/list?${q}`, { headers: gtok() ? { Authorization: `Bearer ${gtok()}` } : {} }).then((r) => (r.ok ? r.json() : null)).then((j) => {
      const rows = [...((j && j.pins) || []), ...((j && j.posts) || [])].slice(0, 3);
      const go = el("a", { href: "#community", class: "see-all" }, t("pc_trade_board"));
      go.onclick = () => { window.__cmOpen && window.__cmOpen("trade"); };
      box.replaceChildren(el("div", { class: "sec-head" }, el("h4", {}, `🔁 ${t("pc_trade_recent")}`), go),
        ...(rows.length ? rows.map((x) => {
          const a = el("a", { href: `#post/${x.id}`, class: "tr-row" }, el("span", { class: "chip" }, tc(x.cat)), tradeThumbs(x.cards, 3),
            el("span", { class: "tr-title" }, x.title), el("span", { class: "muted small" }, x.member || ""));
          a.onclick = (e) => { e.preventDefault(); window.__cmOpen && window.__cmOpen("trade", x.id); };
          return a;
        }) : [el("p", { class: "muted small" }, t("pc_trade_none"))]));
      box.hidden = false;
    }).catch(() => {});
    return box;
  };
  const pcBtn = (x, list, i, caption) => {
    const b = el("button", { type: "button", class: `pc${PCM.has(x) ? " have" : ""}${TRD.sel.has(PCM.id(x)) ? " pick" : ""}`, "aria-label": `${x.member} ${tc(x.version)} ${x.label}` },
      el("img", { src: x.src, alt: "", loading: "lazy", decoding: "async" }), caption);
    b.addEventListener("click", () => {
      if (TRD.on && b.closest("#pcSec")) { const k = PCM.id(x); if (TRD.sel.has(k)) TRD.sel.delete(k); else if (TRD.sel.size < 12) TRD.sel.add(k); b.classList.toggle("pick", TRD.sel.has(k)); TRD.fns.forEach((f) => f()); return; }
      if (PCM.on && b.closest("#pcSec")) { PCM.toggle(x); b.classList.toggle("have", PCM.has(x)); return; }
      openPcViewer(list, i);
    });
    return b;
  };

  function openMember(m, focus) {
    ev("act:mem." + stSlug(m.name));
    if (!pref.get("memHintSeen", false)) { pref.set("memHintSeen", true); $("memHint")?.remove(); }
    const star = el("button", { class: "bias-btn", type: "button" });
    const paintStar = () => {
      const on = bias === m.name;
      star.classList.toggle("on", on);
      star.setAttribute("aria-label", on ? t("bias_on") : t("bias_set"));
      star.replaceChildren(on ? "★" : "☆", el("span", { class: "bias-l" }, ` ${on ? t("bias_on") : t("bias_set")}`));
    };
    paintStar();
    star.addEventListener("click", () => { setBias(bias === m.name ? "" : m.name); paintStar(); });
    // 이름·한글 이름·생일 D-day는 한 묶음 — 좁으면 D-day가 아랫줄로 내려가 버튼과 안 겹침
    // 머리는 이름·한글 이름·D-day·★·✕ 한 줄만 — 공유는 프로필 탭 맨 아래로 (좁은 폰에서 닫기 버튼과 겹쳐서)
    $("dlgTitle").replaceChildren(avatar(m, "avatar dlg-avatar"), el("span", { class: "dlg-nm" }, el("span", {}, m.name),
      m.ko ? el("span", { class: "dlg-ko" }, m.ko) : null), star);
    // 생일 D-day는 이름 옆 작은 표시로
    if (/^\d{2}-\d{2}$/.test(m.birthday || "")) {
      const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
      const y = +today.slice(0, 4);
      let dd = Math.round((Date.parse(`${y}-${m.birthday}`) - Date.parse(today)) / 864e5);
      if (dd < 0) dd = Math.round((Date.parse(`${y + 1}-${m.birthday}`) - Date.parse(today)) / 864e5);
      $("dlgTitle").querySelector(".dlg-ko")?.after(el("span", { class: "dlg-bd", title: bdayText(m) }, el("span", { class: "bd-ic" }, "🎂 "), dd === 0 ? "D-DAY" : `D-${dd}`));
    }
    const PAGE_M = 8;  // 칸마다 처음엔 8개, '더 보기'로 8개씩
    const head = (ico, text) => el("h3", { class: "mem-h" }, `${ico} ${text}`);
    // 영상 칸 (직캠·데뷔 전·공식·방송매체 공통): 롱폼·쇼츠가 둘 다 있으면 길이 탭
    // 거르기 칸: rows = [[[키, 이름, 조건], …], …] — 줄마다 하나 고름(맨 앞 '전체'), 고를 게 2개 이상인 줄만 보임
    // 거르기 칸: rows = [[[키, 이름, 조건], …], …] — 줄마다 하나 고름('전체' 포함), 고를 게 2개 이상인 줄만 보임
    //   한 줄에 칩(chips) + 나머지 줄은 드롭다운(select)으로 — 탭이 여러 줄로 늘어나지 않게
    //   body(l, shown) → [노드들, 더 보기 필요?]
    const filtSec = (key, ico, title, list, rows, body, page) => {
      const sel = rows.map(() => "all");
      let shown = page;
      const box = el("div", {});
      const more = el("button", { type: "button", class: "more" }, t("more"));
      const bar = el("div", { class: "filters filter-row mem-fmt" });
      const pass = (v, skip) => rows.every((r, i) => i === skip || sel[i] === "all" || r.find((o) => o[0] === sel[i])[2](v));
      const draw = () => {
        const l = list.filter((v) => pass(v, -1));
        const [nodes, hasMore] = body(l, shown);
        box.replaceChildren(...nodes);
        more.hidden = !hasMore;
        const parts = [];
        rows.forEach((r, i) => {
          const opts = r.map(([k, lab, fn]) => [k, lab, list.filter((v) => pass(v, i) && fn(v)).length]).filter((o) => o[2]);
          if (opts.length < 2) return;
          const all = [["all", t("ev_all"), list.filter((v) => pass(v, i)).length], ...opts];
          if (i === 0) {
            parts.push(...all.map(([k, lab, c]) => {
              const bt = el("button", { type: "button", class: k === sel[i] ? "on" : "", "aria-pressed": String(k === sel[i]) }, `${lab} ${c}`);
              bt.addEventListener("click", () => { sel[i] = k; shown = page; draw(); });
              return bt;
            }));
          } else {
            const sl = el("select", { class: `mem-sel${sel[i] !== "all" ? " on" : ""}` }, ...all.map(([k, lab, c]) => {
              const o = el("option", { value: k }, k === "all" ? `${t("mem_row_show")} · ${t("ev_all")}` : `${lab} ${c}`);
              o.selected = k === sel[i];
              return o;
            }));
            sl.addEventListener("change", () => { sel[i] = sl.value; shown = page; draw(); });
            parts.push(sl);
          }
        });
        bar.replaceChildren(...parts);
        bar.hidden = !parts.length;
      };
      more.addEventListener("click", () => { shown += page; draw(); });
      draw();
      return el("section", { class: "dlg-sec", id: `dlg-${key}` }, head(ico, title), bar, box, more);
    };
    // 영상 칸: 롱폼은 격자, 쇼츠·세로 영상은 세로 카드 한 줄(옆으로 넘김)
    const vidBody = (l, shown) => {
      const lg = l.filter((v) => !v.short), sh = l.filter((v) => v.short);
      return [[lg.length ? el("div", { class: "videos" }, ...lg.slice(0, shown).map((v) => videoCard(v, null))) : null,
        sh.length ? el("div", { class: "mem-shorts" }, el("h4", {}, `📱 ${t("fmt.short")} ${sh.length}`),
          el("div", { class: "short-row" }, ...sh.map((v) => videoCard(v, null)))) : null].filter(Boolean), lg.length > shown];
    };
    const vidSec = (key, ico, title, list, rows = []) => filtSec(key, ico, title, list, rows, vidBody, PAGE_M);
    const gridBody = (cls, render) => (l, shown) => [[el("div", { class: cls }, ...l.slice(0, shown).map((v, i) => render(v, l, i)))], l.length > shown];
    // 직캠: 종류(직캠·페이스캠) 칩 + 방송은 드롭다운 — 세로·쇼츠는 아래 쇼츠 줄로
    const camKind = (v) => (/페이스캠|얼빡|face ?cam/i.test(v.title) ? "face" : "cam");
    const showOf = (v) => (v.show === "M2" && /MCOUNTDOWN|엠카/i.test(v.title) ? "엠카운트다운" : v.show || v.channel || "");
    const camShows = [...new Set(m.fancams.map(showOf))].filter(Boolean);
    const CAM_ROWS = [[["cam", t("mem_cam_cam"), (v) => camKind(v) === "cam"], ["face", t("mem_cam_face"), (v) => camKind(v) === "face"]],
      camShows.map((sh) => [sh, tc(sh), (v) => showOf(v) === sh])];
    const sections = [profile(m)];
    // 🎂 이 멤버 생일카페·광고 (support.yml, 끝나지 않은 것) — 프로필 탭 맨 위 (날짜가 정해진 소식이라)
    const myEv = (data.supports || []).filter((x) => x.member === m.name && (x.end || x.start) >= todayKst);
    if (myEv.length) {
      const dd = (v) => v.slice(5, 10).replace("-", ".");
      sections.unshift(el("section", { class: "dlg-sec", id: "dlg-events" }, el("h3", { class: "mem-h" }, `🎂 ${t("mem_events")}`),
        ...myEv.map((x) => el("div", { class: `support${(x.images || []).length ? " has-img" : ""}` },
          el("div", {}, el("span", { class: `chip ${x.start <= todayKst ? "chip-on" : ""}` }, tc(x.kind) || "-"), " ", el("b", {}, tc(x.title))),
          el("div", { class: "muted" }, x.tbd ? tc("날짜 미정") : x.end && x.end !== x.start ? `${dd(x.start)} ~ ${dd(x.end)}` : dd(x.start),
            x.place ? ` · ${tc(x.place)}` : "", x.host ? ` · ${t("host", { v: x.host })}` : "", x.credit ? ` · ${t("tip_by", { who: x.credit })}` : ""),
          supThumbs(x), x.url ? ext(x.url, "↗") : null))));
    }
    // TMI·여담 (members.yml notes + 매체 프로필 카드) — 프로필에서 따로 떼어 한 칸으로
    const tmiN = m.notes.length;
    if (tmiN) {
      const own = m.notes.filter((n) => !PRESS.test(n)).map(tc);
      sections.push(el("section", { class: "dlg-sec", id: "dlg-tmi" }, el("h3", { class: "mem-h" }, `💬 ${t("tmi_title")}`),
        own.length ? el("ul", { class: "tmi-list" }, ...own.map((x) => el("li", {}, x))) : null, pressRow(m)));
    }
    if (m.fancams.length) sections.push(vidSec("fancams", "🎥", t("fancams_n", { n: m.fancams.length }), m.fancams, CAM_ROWS));
    // 직캠이 아닌 영상 (제목에 이 멤버, 5명 이하): 공식(A2O SOUL·A2O WORLD 채널) / 방송·매체
    const myVid = (data.videos || []).filter((v) => (v.mems || []).includes(m.name));
    const OFFICIAL_CH = new Set(["A2O SOUL", "A2O WORLD"]);
    const myOff = myVid.filter((v) => OFFICIAL_CH.has(v.channel)), myExt = myVid.filter((v) => !OFFICIAL_CH.has(v.channel));
    if (myOff.length) sections.push(vidSec("official", "💜", t("mem_official_n", { n: myOff.length }), myOff));
    if (myExt.length) sections.push(vidSec("media", "📺", t("mem_media_n", { n: myExt.length }), myExt));
    if (m.predebut.length) sections.push(vidSec("predebut", "🌱", t("predebut_n", { n: m.predebut.length }), m.predebut));
    // 공식 사진: 같은 글을 X·인스타에 같이 올린 건 하나만 (X 쪽 — 인스타 이미지 주소는 기한이 있어서)
    const phKey = (x) => `${String(x.text || "").split("\n")[0].trim()}|${x.n || 0}`;
    const phAll = (data.photos || []).filter((x) => (x.members || []).includes(m.name));
    const myPh = phAll.filter((x) => !(x.account === "ig" && phAll.some((y) => y.account === "x" && phKey(y) === phKey(x)
      && Math.abs(kstDate(y.at) - kstDate(x.at)) <= 3600e3)));
    if (myPh.length) {  // 어디 올라온 사진인지 표시 + X·인스타·방송사로 거르기
      const PH_SRC = { x: "X", ig: "Instagram", show: t("mem_ph_show") };
      sections.push(filtSec("photos", "📸", t("mem_photos_n", { n: myPh.length }), myPh, [],
        gridBody("photo-grid mem-ph", (x) => {
          const img = el("img", { src: x.src, alt: x.text || m.name, loading: "lazy", decoding: "async", referrerpolicy: "no-referrer" });
          const a = el("a", { href: x.url, target: "_blank", rel: "noopener", title: `${x.at} · ${x.text || ""}` }, img,
            el("span", { class: `ph-acct ph-${x.account}` }, PH_SRC[x.account] || x.account));
          img.addEventListener("error", () => a.remove());
          return a;
        }), 12));
    }
    // 릴스 · 매체 글 (본문에 이 멤버가 있는 것, 단체 글 제외)
    const myReel = (data.reels || []).filter((x) => (x.mems || []).includes(m.name));
    const headTxt = (x) => String(x.text || "").replace(/\s+/g, " ").slice(0, 30);  // 같은 릴스를 X에 건 글은 매체 칸에서 빼기
    const reelKeys = new Set(myReel.flatMap((x) => [x.url, headTxt(x)]));
    const myPress = (data.media_posts_tw || []).filter((x) => (x.mems || []).includes(m.name) && !reelKeys.has(x.url) && !reelKeys.has(headTxt(x)));
    for (const [key, ico, label, list, card] of [["reels", "🎬", "mem_reels_n", myReel, reelCard], ["press", "📰", "mem_press_n", myPress, mpCard]]) {
      if (list.length) sections.push(el("section", { class: "dlg-sec", id: `dlg-${key}` }, head(ico, t(label, { n: list.length })),
        el("div", { class: `media-grid mem-media${key === "reels" ? " reels-grid" : ""}` }, ...list.slice(0, 12).map(card))));
    }
    const myPc = (data.photocards || []).filter((x) => x.member === m.name);
    if (myPc.length) {  // 앨범·예판 특전·팬싸·럭드·방송별로 거르기
      const cr = [].concat((data.info || {}).photocard_credit || []).filter((c) => c && c.url);
      const vers = [...new Set(myPc.map((x) => x.version))];
      const sec = filtSec("pc", "🃏", `${t("photocards")} ${myPc.length}`, myPc, [vers.map((vv) => [vv, tc(vv), (x) => x.version === vv])],
        gridBody("pc-grid", (x, l, i) => pcBtn(x, l, i, el("span", { class: "pc-cap" }, el("b", { class: "pc-who" }, tc(x.version)), pcLbl(x.label)))), 999);
      if (cr.length) sec.append(el("p", { class: "pf-src" }, t("pc_credit"), " ", ...cr.flatMap((c, i) => [i ? " · " : "", ext(c.url, c.label || c.url)])));
      sec.append(tradeRecent(m.name));
      sections.push(sec);
    }
    if ((m.ig_mentions || []).length) {
      sections.push(el("section", { class: "dlg-sec", id: "dlg-ig" },
        head("📷", t("ig_mentions", { n: m.ig_mentions.length })),
        el("div", { class: "ig-feed" }, ...m.ig_mentions.map((x) => igPost(x, false)))));
    }
    // 맨 아래: 더 찾아보기(데뷔 전 이름까지 넣어 유튜브·빌리빌리 검색) + 출처
    {
      const names = [m.name, (m.aliases || [])[0]].filter(Boolean);
      const q = encodeURIComponent(`A2O ${names.join(" ")}`);
      sections.push(el("section", { class: "dlg-sec", id: "dlg-more" },
        head("🔎", t("more_search")),
        el("div", { class: "links small" },
          ext(`https://www.youtube.com/results?search_query=${q}`, "YouTube ↗"),
          ext(`https://search.bilibili.com/all?keyword=${q}`, "bilibili ↗"))));
    }
    sections.push(el("div", { class: "pf-src" }, t("source"),
      ext(`https://namu.wiki/w/${encodeURIComponent(`${m.ko}(A2O SOUL)`)}`, "namu.wiki")));
    // 맨 위 탭: 프로필 / 영상 / 사진·글 / 포카 — 한 번에 한 묶음만 보여서 창이 짧게 (있는 묶음만)
    // 공유 버튼 — 프로필 탭 맨 아래 (id 없는 칸은 프로필 탭으로 감)
    sections.push(el("section", { class: "dlg-sec dlg-share-row" }, shareBtn(() => share(`member/${m.name}`, `A2O SOUL ${m.name}`))));
    const GRP = { events: "ev", tmi: "info", more: "info", fancams: "vid", official: "vid", media: "vid", predebut: "vid", reels: "vid",
      photos: "pic", press: "pic", ig: "pic", pc: "pc" };
    const grpOf = (sec) => GRP[(sec.id || "").replace(/^dlg-/, "")] || "info";
    const cntOf = { info: 0, ev: myEv.length, vid: m.fancams.length + myOff.length + myExt.length + m.predebut.length + myReel.length,
      pic: myPh.length + myPress.length + (m.ig_mentions || []).length, pc: myPc.length };
    const TABS = [["info", "👤", t("mem_tab_info")], ["ev", "🎂", t("mem_tab_ev")], ["vid", "🎥", t("mem_tab_vid")], ["pic", "📸", t("mem_tab_pic")], ["pc", "🃏", t("mem_tab_pc")]]
      .filter(([k]) => k === "info" || cntOf[k]);
    let curTab = focus && GRP[focus] ? GRP[focus] : "info";
    const tabBtns = TABS.map(([k, ico, lab]) => {
      const b = el("button", { type: "button", role: "tab" }, `${ico} ${lab}`, cntOf[k] ? el("span", { class: "mt-n" }, ` ${fmt(cntOf[k])}`) : null);
      b.addEventListener("click", () => { curTab = k; paintTabs(); dlg.scrollTop = 0; ev("act:memtab." + k); });
      return b;
    });
    const paintTabs = () => {
      tabBtns.forEach((b, i) => { const on = TABS[i][0] === curTab; b.classList.toggle("on", on); b.setAttribute("aria-selected", String(on)); });
      sections.forEach((sec) => { if (sec !== tabNav) sec.hidden = grpOf(sec) !== curTab; });
    };
    const tabNav = el("nav", { class: "mem-tabs", role: "tablist" }, ...tabBtns);
    if (TABS.length >= 2) { sections.unshift(tabNav); paintTabs(); }
    $("dlgBody").replaceChildren(...sections);
    if (route()[0] !== "member" || route()[1] !== m.name) history.replaceState(null, "", `#member/${encodeURIComponent(m.name)}`);
    dlg.showModal();
    dlg.scrollTop = 0;
    const dh = $("dlgTitle").closest(".dlg-head");  // 탭이 창 제목 바로 아래에 붙게
    if (dh) dlg.style.setProperty("--dlg-head-h", `${dh.offsetHeight}px`);
    if (focus) $(`dlg-${focus}`)?.scrollIntoView();
  }

  for (const l of data.group_links || []) $("groupLinks").append(ext(l.url, tc(l.label), " ↗"));
  if (!(data.group_links || []).length) $("groupLinks").closest("section").remove();
  const gp = igEmbeds(data.group_posts);
  if (gp.length) $("groupPosts").append(...gp); else $("groupPostsSec").remove();
  $("membersHead").textContent = t("members_n", { n: data.members.length });
  // 활동별 사진 보기: 역대 프로필 라벨(곡명)마다 15명 카드 사진을 한 번에 바꾸기
  const eras = [...new Set(data.members.flatMap((m) => (m.profile_history || []).filter((h) => h.photo && h.label).map((h) => h.label)))];
  if (eras.length >= 2) {
    const row = el("div", { class: "filter-row era-row" });
    let cur = pref.get("era", "");
    const paint = () => {
      row.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.era === cur));
      document.querySelectorAll(".pcard[data-name]").forEach((c) => {
        const m = data.members.find((x) => x.name === c.dataset.name);
        const src = (cur && (m.profile_history || []).find((h) => h.label === cur)?.photo) || m.photo;
        const img = c.querySelector(".avatar img");
        if (img && src) img.src = src;
      });
    };
    for (const e of eras) {
      const b = el("button", { type: "button", "data-era": e }, e);
      b.addEventListener("click", () => { cur = cur === e ? "" : e; pref.set("era", cur); paint(); });
      row.append(b);
    }
    $("profiles").before(row);
    queueMicrotask(paint);
  }
  for (const m of data.members) {
    const card = el("button", { class: "pcard", type: "button", "data-name": m.name },
      avatar(m),
      el("div", { class: "pinfo" },
        el("div", { class: "n" }, m.name, el("span", { class: "c" }, m.ko)),
        el("div", { class: "s" }, facts(m, false)),
        m.nicknames.length ? el("div", { class: "s" }, t("nick_line", { v: m.nicknames.map(tc).join(", ") })) : null,
        el("div", { class: "s more-link" }, t("profile_view"))));
    card.addEventListener("click", () => openMember(m));
    $("profiles").append(card);
  }
  if (MOBILE) fold($("profiles"), 6);

  // ---------- 직캠 / 입덕 가이드: 멤버별 최신 직캠 카드 ----------
  function fancamCard(m) {
    const v = m.fancams[0] || m.predebut[0]; // 최신 직캠, 없으면 데뷔 전 영상
    const links = [];
    if (m.fancams.length) links.push(["fancams", t("fancam_short", { n: m.fancams.length })]);
    if (m.predebut.length) links.push(["predebut", t("predebut_short", { n: m.predebut.length })]);
    const tip = (data.guide?.tips || {})[m.name];
    const card = el("button", { class: "member", type: "button" },
      v ? el("img", { src: thumbUrl(v.id), alt: "", loading: "lazy" }) : el("div", { class: "nothumb" }, t("fancam_pending")),
      el("div", { class: "n" }, m.name, el("span", { class: "c" }, tc(m.position))),
      tip ? el("div", { class: "s tip" }, tip) : (v ? el("div", { class: "t" }, v.title) : null),
      v ? el("div", { class: "s" }, `${ymd(v.published_at)} · ${t("views", { v: kr(v.views ?? 0) })}`) : null,
      links.length ? el("div", { class: "s more-link" }, links.map((l) => l[1]).join(" · ") + t("view")) : null);
    card.addEventListener("click", () => openMember(m, links[0]?.[0]));
    return card;
  }
  for (const m of data.members) $("members").append(fancamCard(m));
  if ($("guideMembers")) for (const m of data.members) $("guideMembers").append(fancamCard(m));  // 가이드 '멤버 구분하기'는 뺌(12/16) — 칸 없으면 건너뜀
  if (MOBILE) { fold($("members"), 6); if ($("guideMembers")) fold($("guideMembers"), 6); }

  // 덕질 처음이에요 — 5단계 (누르면 그곳으로, 체크는 이 브라우저에만) + 자주 묻는 것
  {
    const steps = data.guide?.steps || [], faq = data.guide?.faq || [];
    const done = new Set(pref.get("guideSteps", []));
    if (steps.length) {
      const bar = el("div", { class: "gs-bar" }, el("span", {}));
      const count = el("span", { class: "muted small" });
      const paint = () => {
        const n = steps.filter((x) => done.has(x.title)).length;
        bar.firstChild.style.width = `${(n / steps.length) * 100}%`;
        count.textContent = t("gs_count", { n, total: steps.length });
      };
      const go = (target) => {
        if (target.startsWith("#")) {
          const node = document.querySelector(target);
          const tab = node?.closest("[data-tab]")?.dataset.tab;
          if (tab) location.hash = tab;
          setTimeout(() => (node?.tagName === "BUTTON" ? node.click() : node?.scrollIntoView({ behavior: "smooth", block: "start" })), 80);
        } else { location.hash = target; window.scrollTo({ top: 0 }); }
      };
      const list = el("ol", { class: "gs-list" }, ...steps.map((x, i) => {
        const cb = el("input", { type: "checkbox", "aria-label": tc(x.title), ...(done.has(x.title) ? { checked: "" } : {}) });
        cb.addEventListener("change", () => { cb.checked ? done.add(x.title) : done.delete(x.title); pref.set("guideSteps", [...done]); li.classList.toggle("done", cb.checked); paint(); });
        const btn = el("button", { type: "button", class: "gs-go" }, t("tour_go"));
        btn.addEventListener("click", () => { cb.checked = true; cb.dispatchEvent(new Event("change")); go(x.go); });
        const li = el("li", { class: done.has(x.title) ? "done" : "" },
          el("span", { class: "gs-ico", "aria-hidden": "true" }, x.icon),
          el("div", { class: "gs-text" }, el("b", {}, `${i + 1}. ${tc(x.title)}`), el("span", { class: "muted small" }, tc(x.desc)), x.go ? btn : null),
          cb);
        return li;
      }));
      paint();
      $("beginner").append(el("div", { class: "gs" }, el("div", { class: "gs-head" }, el("b", {}, t("gs_title")), count), bar, list));
    }
    if (faq.length) {
      $("beginner").append(el("details", { class: "howto" }, el("summary", {}, t("gs_faq")),
        el("dl", { class: "gs-faq" }, ...faq.flatMap((x) => [el("dt", {}, tc(x.q)), el("dd", {}, tc(x.a))]))));
    }
  }
  // 처음 오셨나요? (단계 카드가 있으면 접어 둠)
  const beg = data.guide?.beginner || [];
  if (beg.length) {
    beg.forEach((b, i) => $("beginner").append(el("details", { class: "howto", ...(i === 0 && !(data.guide?.steps || []).length ? { open: "" } : {}) },
      el("summary", {}, tc(b.title)), el("ol", { class: "howto-steps" }, ...b.items.map((x) => el("li", {}, tc(x)))))));
  } else {
    $("beginnerSec").remove();
  }
  const course = data.guide?.course || [];
  if (course.length) {
    course.forEach((c, i) => $("course").append(el("li", {},
      el("span", { class: "step" }, String(i + 1)),
      el("div", { class: "course-card" }, c.note ? el("div", { class: "course-note" }, tc(c.note)) : null,
        videoCard(c, c.member || catLabel(c.category))))));
    if (MOBILE) fold($("course"), 3);
  } else {
    $("course").closest("section").remove();
  }

  // ---------- 영상 아카이브 ----------
  const CATS = [
    ["all", () => true],
    ["mv", (v) => v.category === "mv"],
    ["fancam", (v) => v.category === "fancam"],
    ["stage", (v) => v.show && v.category !== "fancam"],
    ["content", (v) => v.category === "content" && !v.predebut && !v.show],
    ["predebut", (v) => v.predebut],
  ];
  const FORMATS = [
    ["all", () => true],
    ["long", (v) => !v.short],
    ["short", (v) => v.short],
  ];
  const PAGE = MOBILE ? 12 : 24;
  const cur = { cat: "all", fmt: "all", q: "", series: "", show: "", era: "", unseen: false };
  let shown = 0;
  const chipOf = (v) => (v.predebut ? catLabel("predebut") : v.member || tc(v.series) || catLabel(v.category));
  const pick = (defs, key) => defs.find((d) => d[0] === key)[1];
  const norm = (s) => (s || "").toLowerCase().normalize("NFKC");
  const base = (v) => (!cur.q || norm(v.title).includes(norm(cur.q)) || norm(v.member).includes(norm(cur.q)))
    && (!cur.series || v.series === cur.series) && (!cur.show || v.show === cur.show) && (!cur.era || v.era === cur.era) && (!cur.unseen || !seen.has(v.id));
  const current = () => data.videos.filter((v) => base(v) && pick(CATS, cur.cat)(v) && pick(FORMATS, cur.fmt)(v));
  function renderVideos(reset) {
    let list = current();
    // 쇼츠만: 세로 썸네일 격자 / 전체: 쇼츠는 위에 세로 한 줄(옆으로 넘김), 아래는 롱폼 격자
    $("allVideos").classList.toggle("videos-v", cur.fmt === "short");
    if (reset) {
      $("vidShorts")?.remove();
      if (cur.fmt === "all") {
        const sh = list.filter((v) => v.short);
        if (sh.length && sh.length < list.length) {
          const all = el("button", { type: "button", class: "more" }, `${t("fmt.short")} ${sh.length} ›`);
          all.onclick = () => { cur.fmt = "short"; refresh(); };
          $("allVideos").before(el("div", { class: "mem-shorts rec-shorts", id: "vidShorts" },
            el("div", { class: "sec-head" }, el("h4", {}, `📱 ${t("fmt.short")} ${sh.length}`), all),
            el("div", { class: "short-row" }, ...sh.slice(0, 30).map((v) => videoCard(v, chipOf(v))))));
          list = list.filter((v) => !v.short);
        }
      }
    } else if (cur.fmt === "all" && $("vidShorts")) list = list.filter((v) => !v.short);
    if (reset) { $("allVideos").replaceChildren(); shown = 0; }
    $("allVideos").append(...list.slice(shown, shown + PAGE).map((v) => videoCard(v, chipOf(v))));
    shown = Math.min(shown + PAGE, list.length);
    $("more").hidden = shown >= list.length;
    if (!list.length) $("allVideos").append(empty(t("no_match")));
  }
  function filterRow(defs, slot, prefix, countFn) {
    const row = el("div", { class: "filter-row" });
    const buttons = defs.map(([key]) => {
      const b = el("button", { type: "button", "data-key": key });
      b.addEventListener("click", () => { cur[slot] = key; refresh(); });
      row.append(b);
      return b;
    });
    return { row, update: () => buttons.forEach((b) => {
      const key = b.dataset.key;
      b.classList.toggle("on", cur[slot] === key);
      b.textContent = `${t(`${prefix}.${key}`)} ${countFn(key)}`;
    }) };
  }
  const catRow = filterRow(CATS, "cat", "cat", (k) => data.videos.filter((v) => base(v) && pick(CATS, k)(v) && pick(FORMATS, cur.fmt)(v)).length);
  const fmtRow = filterRow(FORMATS, "fmt", "fmt", (k) => data.videos.filter((v) => base(v) && pick(CATS, cur.cat)(v) && pick(FORMATS, k)(v)).length);
  const unseenBtn = el("button", { type: "button", class: "unseen-btn" });
  unseenBtn.addEventListener("click", () => { cur.unseen = !cur.unseen; refresh(); });
  fmtRow.row.append(unseenBtn);
  $("filters").append(catRow.row, fmtRow.row);
  function fillSelect(sel, allLabel, values, slot) {
    sel.setAttribute("aria-label", allLabel);
    sel.append(el("option", { value: "" }, allLabel), ...values.map((x) => el("option", { value: x }, tc(x))));
    sel.addEventListener("change", () => { cur[slot] = sel.value; refresh(); });
    if (!values.length) sel.hidden = true;
  }
  const uniq = (arr) => [...new Set(arr.filter(Boolean))];
  fillSelect($("seriesSel"), t("series_all"), uniq(data.videos.map((v) => v.series)).sort(), "series");
  fillSelect($("showSel"), t("show_all"), uniq(data.videos.map((v) => v.show)).sort(), "show");
  // 활동: 최근 활동 먼저 (영상 목록에서 처음 나온 순서 = 최신순)
  fillSelect($("eraSel"), t("era_all"), uniq(data.videos.map((v) => v.era)), "era");
  $("search").placeholder = t("search");
  let timer;
  $("search").addEventListener("input", (e) => { clearTimeout(timer); timer = setTimeout(() => { cur.q = e.target.value.trim(); refresh(); }, 150); });
  function refresh() {
    catRow.update(); fmtRow.update();
    unseenBtn.classList.toggle("on", cur.unseen);
    unseenBtn.textContent = `${t("unseen_only")} ${data.videos.filter((v) => !seen.has(v.id)).length}`;
    renderVideos(true);
  }
  $("more").addEventListener("click", () => renderVideos(false));
  refresh();

  // ---------- 응원법 (응원 탭) ----------
  const chants = data.fanchants || [];
  const guides = (data.info || {}).fanchant_guides || [];
  // 응원법: 곡 탭으로 한 곡씩 — 왼쪽 공식 가이드 이미지(누르면 원본), 오른쪽 멤버 콜·응원법 영상·링크
  const call = (data.info || {}).fanchant_call;
  const ytId = (u) => (/(?:youtu\.be\/|v=|shorts\/)([\w-]{11})/.exec(u || "") || [])[1];
  const used = new Set();
  const songVideo = (g) => {
    const id = ytId(g.video) || (chants.find((v) => v.song && g.song && v.song.toLowerCase() === g.song.toLowerCase()) || {}).id;
    if (id) used.add(id);
    return id;
  };
  const guideVids = guides.map(songVideo);
  let gi = 0;
  const drawChant = () => {
    const g = guides[gi];
    const img = el("img", { src: g.full ? g.full.replace("name=orig", "name=large") : g.src, alt: `${g.song} ${t("fanchants")}`, loading: "lazy", decoding: "async", referrerpolicy: "no-referrer" });
    if (g.full) img.addEventListener("error", () => { if (img.src !== new URL(g.src, location.href).href) img.src = g.src; }, { once: true });
    const vid = guideVids[gi];
    let player = null;
    if (vid) {
      player = el("button", { type: "button", class: "fc-vid", "aria-label": t("chant_video") },
        el("img", { src: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`, alt: "", loading: "lazy" }), el("b", { "aria-hidden": "true" }, "▶"));
      player.addEventListener("click", () => player.replaceWith(el("div", { class: "fc-vid" }, el("iframe", {
        src: `https://www.youtube-nocookie.com/embed/${vid}?autoplay=1&playsinline=1&rel=0`, title: `${g.song} ${t("chant_video")}`,
        allow: "autoplay; encrypted-media; picture-in-picture; fullscreen", allowfullscreen: "" }))));
    }
    const callBox = call && (call.lines || []).length && (!call.song || !g.song || call.song.toLowerCase() === g.song.toLowerCase())
      ? el("div", { class: "fc-box" }, el("h4", {}, t("chant_call")), el("p", { class: "muted small" }, t("chant_call_desc")),
        el("div", { class: "fc-roll" }, ...call.lines.flat().map((x) => {
          const [ko, rom] = String(x).split("|");
          return el("span", { class: "call-name" }, el("b", { lang: "ko" }, ko), rom ? el("small", {}, rom) : null);
        })))
      : null;
    $("chantGuides").replaceChildren(...[
      guides.length > 1 ? el("div", { class: "filter-row era-row fc-tabs" }, ...guides.map((x, i) => {
        const b = el("button", { type: "button", class: i === gi ? "on" : "", "aria-pressed": String(i === gi) }, x.song);
        b.addEventListener("click", () => { gi = i; drawChant(); });
        return b;
      })) : null,
      el("div", { class: `fc-wrap${callBox || player ? "" : " solo"}` },
        el("a", { href: g.full || g.src, target: "_blank", rel: "noopener", class: "fc-img" }, img),
        el("div", { class: "fc-side" }, callBox, player,
          el("div", { class: "fc-acts" }, ext(g.full || g.src, `🔍 ${t("chant_zoom")}`), g.post ? ext(g.post, `↗ ${t("chant_post")}`) : null)))].filter(Boolean));
  };
  if (guides.length) drawChant();
  else if (call && (call.lines || []).length) {
    $("chantGuides").append(el("div", { class: "chant-call" },
      el("h3", {}, `${t("chant_call")} · ${call.song}`), el("p", { class: "muted small" }, t("chant_call_desc")),
      ...call.lines.map((ln) => el("div", { class: "call-line" }, ...ln.map((x) => {
        const [ko, rom] = String(x).split("|");
        return el("span", { class: "call-name" }, el("b", { lang: "ko" }, ko), rom ? el("small", {}, rom) : null);
      })))));
  }
  const rest = chants.filter((v) => !used.has(v.id));
  if (rest.length) $("fanchants").append(...rest.map((v) => videoCard(v, v.song || null)));
  if (!chants.length && !guides.length) $("fanchantSec").remove();

  // 같은 회차에 같은 멤버 직캠이 여러 개면 종류로 구분: 가로/세로, [MPD직캠]/[입덕직캠] 등
  const camTag = (v) => ((/^\[([^\]]+)\]/.exec(v.title || "") || [])[1] || "").replace(/\b[48]K\b/gi, "").trim();
  const camName = (v, all) => {
    const same = all.filter((x) => x.member && x.member === v.member && x.category === "fancam");
    if (same.length < 2) return v.member;
    const tags = same.map(camTag);
    const horiz = (tag) => /가로|horizontal/i.test(tag);
    let label;
    if (tags.some(horiz) && !tags.every(horiz)) label = horiz(camTag(v)) ? t("cam_h") : t("cam_v");
    else if (new Set(tags).size === same.length) label = camTag(v) || "";
    else label = `#${same.indexOf(v) + 1}`;
    return label ? `${v.member} · ${label}` : v.member;
  };

  // ---------- 음방 회차별 무대 (영상 탭) ----------
  const eps = data.episodes || [];
  // 음방 회차별 무대 칸 안의 음방별 탭
  {
    const shows = [...new Set([...eps.map((e) => e.show), ...data.videos.map((v) => v.show)].filter(Boolean))];
    const order = (data.howto?.voting || []).map((v) => v.show);
    shows.sort((a, b) => ((order.indexOf(a) + 1) || 99) - ((order.indexOf(b) + 1) || 99) || a.localeCompare(b));
    let curShow = "";
    const drawTabs = () => {
      $("showTabs").replaceChildren(...[["", t("show_all")], ...shows.map((x) => [x, tc(x)])].map(([k, label]) => {
        const n = k ? eps.filter((e) => e.show === k).length : eps.length;
        const b = el("button", { type: "button", class: k === curShow ? "on" : "", "aria-pressed": String(k === curShow), "data-k": k }, n ? `${label} ${n}` : label);
        b.addEventListener("click", () => {
          curShow = k;
          drawTabs();
          epVisible();  // 회차별 무대만 거름 (전체 영상은 아래 '모든 음방' 선택으로 따로)
        });
        return b;
      }));
    };
    if (shows.length) drawTabs(); else $("showTabs").remove();
  }
  let placePanel = () => {};
  const EP_FIRST = 8; // 처음엔 최근 회차 몇 개만 (카드 2·4칸에 맞게) — 나머지는 '이전 회차 더 보기'
  let epAll = false;
  const epVisible = () => {
    const showSel = document.querySelector("#showTabs button.on");
    const k = showSel && showSel.dataset.k ? showSel.dataset.k : "";
    let shown = 0;
    document.querySelectorAll("#episodes > details.ep").forEach((d) => {
      const match = !k || d.dataset.show === k;
      d.hidden = !match || (!k && !epAll && shown >= EP_FIRST);
      if (match) shown += 1;
    });
    const on = document.querySelector("#episodes > details.ep.on");
    if (on && on.hidden) { on.classList.remove("on"); const pn = $("epPanel"); if (pn) { pn.hidden = true; pn.replaceChildren(); } }
    const rest = k ? 0 : Math.max(0, eps.length - EP_FIRST);
    const mb = $("epMore");
    if (mb) { mb.hidden = epAll || !rest; mb.textContent = `${t("ep_more")} (${rest}) ⌄`; }
    placePanel();
  };
  if (eps.length) {
    const wd = t("weekdays");
    for (const ep of eps) {
      const day = wd[new Date(`${ep.date}T12:00:00Z`).getUTCDay()];
      const stage = ep.videos.find((v) => v.category !== "fancam") || ep.videos[0];
      const nCam = ep.videos.filter((v) => v.category === "fancam").length;
      const counts = [nCam < ep.videos.length ? t("ep_stage_n", { n: ep.videos.length - nCam }) : "", nCam ? t("ep_cam_n", { n: nCam }) : ""].filter(Boolean).join(" · ");
      const box = el("details", { class: "howto ep", id: `ep-${ep.date}-${ep.show}`, "data-show": ep.show },
        el("summary", {}, el("span", { class: "ep-sum" },
          stage ? el("img", { class: "ep-thumb", src: thumbUrl(stage.id), alt: "", loading: "lazy", decoding: "async" }) : null,
          el("span", {}, el("b", {}, `${ep.date.slice(5).replace("-", ".")} (${day}) ${tc(ep.show)}`),
            el("span", { class: "muted small ep-sub" }, `${ep.ep ? `EP.${ep.ep} · ` : ""}${counts}`)))));
      // 카드를 누르면 카드 목록 바로 아래 칸(#epPanel)에 그 회차 영상 — 다른 카드는 자리 그대로
      box.querySelector("summary").addEventListener("click", (e) => {
        e.preventDefault();
        const panel = $("epPanel");
        const same = box.classList.contains("on");
        document.querySelectorAll("#episodes > details.ep.on").forEach((d) => d.classList.remove("on"));
        if (same) { panel.hidden = true; panel.replaceChildren(); return; }
        box.classList.add("on");
        const tools = el("div", { class: "ep-tools" },
          el("b", { class: "ep-panel-h" }, `${ep.date.slice(5).replace("-", ".")} (${day}) ${tc(ep.show)}`),
          shareBtn(() => share(`ep/${ep.date}/${ep.show}`, `A2O SOUL ${ep.date} ${ep.show}`)));
        const cams = ep.videos.filter((v) => v.category === "fancam" && v.member);
        let cmp = null;
        if (cams.length >= 2) {
          cmp = el("button", { class: "more cmp-open", type: "button" }, `▶▶ ${t("cmp_open")}`);
          cmp.addEventListener("click", () => openCompare(ep, cams));
        }
        const g = el("div", { class: "videos" }, ...ep.videos.map((v) => videoCard(v, v.member ? camName(v, ep.videos) : (v.category === "fancam" ? catLabel("fancam") : catLabel("stage")))));
        panel.replaceChildren(...[tools, cmp, g].filter(Boolean));
        panel.hidden = false;
        placePanel();
      });
      $("episodes").append(box);
    }
    const mb = el("button", { type: "button", class: "more", id: "epMore" });
    mb.addEventListener("click", () => { epAll = true; epVisible(); });
    const panel = el("div", { id: "epPanel", class: "ep-panel", hidden: "" });
    $("episodes").append(panel);
    $("episodes").after(mb);
    // 고른 카드가 있는 줄 바로 아래에 영상 칸 (같은 줄 카드는 그대로, 아래 줄만 밀림)
    placePanel = () => {
      const on = document.querySelector("#episodes > details.ep.on");
      if (!on || panel.hidden) return;
      panel.remove();
      const cards = [...document.querySelectorAll("#episodes > details.ep")].filter((d) => !d.hidden);
      const top = on.offsetTop;
      const last = cards.filter((d) => d.offsetTop === top).pop() || on;
      last.after(panel);
    };
    let rz;
    window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(placePanel, 150); });
    epVisible();
  } else {
    $("episodesSec").remove();
  }

  // ---------- 직캠 나란히 보기 ----------
  const cmpDlg = $("compareDialog");
  $("cmpClose").addEventListener("click", () => cmpDlg.close());
  cmpDlg.addEventListener("close", () => {
    $("cmpBody").replaceChildren(); // 닫으면 재생 멈춤
    if (route()[0] === "cmp") history.replaceState(null, "", "#videos");
  });
  function openCompare(ep, cams, pre = []) {
    $("cmpTitle").replaceChildren(`${ep.date.slice(5).replace("-", ".")} ${tc(ep.show)}`,
      shareBtn(() => share(`cmp/${ep.date}/${ep.show}/${cams[+slots[0].sel.value].member}/${cams[+slots[1].sel.value].member}`,
        `A2O SOUL ${ep.show} ${cams[+slots[0].sel.value].member} vs ${cams[+slots[1].sel.value].member}`)));
    const embed = (id) => `https://www.youtube-nocookie.com/embed/${id}?playsinline=1&rel=0&modestbranding=1&autoplay=1&mute=1`;
    const want = [0, 1].map((i) => { const k = cams.findIndex((v) => v.member === pre[i]); return k >= 0 ? k : i; });
    const slots = [0, 1].map((i) => {
      const sel = el("select", { class: "sel", "aria-label": `${t("cmp_open")} ${i + 1}` }, ...cams.map((v, j) => el("option", { value: j, ...(j === want[i] ? { selected: "" } : {}) }, camName(v, cams))));
      const frame = el("div", { class: "cmp-frame" });
      const load = () => {
        const v = cams[+sel.value];
        frame.replaceChildren(el("iframe", { src: embed(v.id), title: v.title, allow: "autoplay; encrypted-media; picture-in-picture; fullscreen",
          allowfullscreen: "", loading: "lazy" }));
        setSeen(v.id, true);
      };
      sel.addEventListener("change", load);
      return { sel, frame, load };
    });
    const go = el("button", { class: "more", type: "button" }, `▶ ${t("cmp_play")}`);
    go.addEventListener("click", () => slots.forEach((x) => x.load()));
    $("cmpBody").replaceChildren(
      el("div", { class: "cmp-pick" }, slots[0].sel, el("span", { class: "muted" }, "vs"), slots[1].sel, go),
      el("p", { class: "note small cmp-desc" }, t("cmp_desc")),
      el("div", { class: "cmp-grid" }, slots[0].frame, slots[1].frame));
    cmpDlg.showModal();
  }

  // 직캠 탭에서 회차 고르고 바로 나란히 보기
  const cmpEps = (data.episodes || []).map((ep) => ({ ep, cams: ep.videos.filter((v) => v.category === "fancam" && v.member) }))
    .filter((x) => x.cams.length >= 2);
  if (cmpEps.length) {
    const wd2 = t("weekdays");
    $("cmpEp").setAttribute("aria-label", t("cmp_pick"));
    $("cmpEp").append(el("option", { value: "" }, t("cmp_pick")), ...cmpEps.map((x, i) => el("option", { value: i },
      `${x.ep.date.slice(5).replace("-", ".")} (${wd2[new Date(`${x.ep.date}T12:00:00Z`).getUTCDay()]}) ${tc(x.ep.show)} · ${t("fancams_n", { n: x.cams.length })}`)));
    $("cmpEp").addEventListener("change", (e) => {
      if (e.target.value === "") return;
      const x = cmpEps[+e.target.value];
      openCompare(x.ep, x.cams);
      e.target.value = "";
    });
  } else {
    $("cmpSec").remove();
  }

  // ---------- 데뷔 전 아카이브 (영상 탭) ----------
  const pre = data.videos.filter((v) => v.predebut);
  if (pre.length) {
    const unitOf = (v) => (/\bLTB\b/.test(v.title) ? "LTB" : /\bHTB\b/.test(v.title) ? "HTB" : "etc");
    for (const unit of ["LTB", "HTB", "etc"]) {
      const list = pre.filter((v) => unitOf(v) === unit);
      if (!list.length) continue;
      const months = [...new Set(list.map((v) => (v.published_at || "").slice(0, 7)))].sort().reverse();
      const span = months.length ? `${months[months.length - 1].replace("-", ".")}–${months[0].replace("-", ".")}` : "";
      const body = el("div", { class: "arc-body" });
      const box = el("details", { class: "howto" },
        el("summary", {}, el("span", {}, el("b", {}, unit === "etc" ? t("arc_etc") : unit),
          el("span", { class: "muted" }, ` · ${span} · ${t("videos_n", { n: list.length })}`))), body);
      box.addEventListener("toggle", () => {
        if (!box.open || body.childElementCount) return;
        for (const mo of months) {
          const vs = list.filter((v) => (v.published_at || "").startsWith(mo));
          body.append(el("h3", { class: "arc-month" }, mo.replace("-", ".")),
            el("div", { class: "videos" }, ...vs.map((v) => videoCard(v, (v.members || []).length === 1 ? v.members[0] : null))));
        }
      });
      $("archive").append(box);
    }
  } else {
    $("archiveSec").remove();
  }

  // ---------- 생일 카드 (한눈에 맨 위, 생일 당일 KST) ----------
  const todayMD = new Date(Date.now() + 9 * 3600000).toISOString().slice(5, 10);
  const bdays = data.members.filter((m) => m.birthday === todayMD);
  if (bdays.length) {
    $("bdayCard").append(...bdays.map((m) => {
      const b = el("button", { class: "bday-card", type: "button" },
        m.photo ? el("img", { src: m.photo, alt: "" }) : null,
        el("div", {}, el("div", { class: "bday-t" }, t("bday_today", { name: m.name })),
          el("div", { class: "muted small" }, `${m.ko} · ${t("bday_sub")}`)));
      b.addEventListener("click", () => openMember(m));
      return b;
    }));
  } else {
    // 다음 생일 카운트다운 (같은 날 생일이면 같이)
    const today = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10), y = +today.slice(0, 4);
    const ddOf = (md) => { let d = Math.round((Date.parse(`${y}-${md}`) - Date.parse(today)) / 864e5); if (d < 0) d = Math.round((Date.parse(`${y + 1}-${md}`) - Date.parse(today)) / 864e5); return d; };
    const withBd = data.members.filter((m) => /^\d{2}-\d{2}$/.test(m.birthday || ""));
    const minD = Math.min(...withBd.map((m) => ddOf(m.birthday)));
    const next = withBd.filter((m) => ddOf(m.birthday) === minD);
    if (next.length && isFinite(minD)) {
      // 생일 당일이 아니면 큰 카드 대신 '오늘' 카드 맨 위 한 줄 (홈 배너 줄이기) — 누르면 그 멤버 창
      const row = el("button", { type: "button", class: "today-sum dd-row", id: "ddRow" },
        el("span", { class: "ts-list" }, ...next.map((m) => el("span", { class: "tn-i dd-b" }, m.photo ? el("img", { class: "dd-face", src: m.photo, alt: "" }) : null, `🎂 ${t("dd_bday", { name: m.name })} `, el("b", {}, minD === 1 ? t("bday_tmr") : `D-${minD}`)))),
        el("span", { class: "ts-go" }, "›"));
      row.onclick = () => openMember(next[0]);
      $("todayBox")?.prepend(row);
    }
    $("bdayCard").replaceChildren();
  }
  // 🎉 다음 데뷔 기념일 (100일 단위 · 주년 중 가까운 것) — 생일 카드 아래 한 줄
  if (data.debut_date && $("bdayCard")) {
    const deb = Date.parse(data.debut_date), now = Date.parse(todayKst), dn = Math.round((now - deb) / 864e5) + 1;  // 데뷔일 = D+1
    const c100 = Math.ceil(dn / 100) * 100, at100 = deb + (c100 - 1) * 864e5;
    let yr = 1; while (Date.parse(`${+data.debut_date.slice(0, 4) + yr}${data.debut_date.slice(4)}`) < now) yr++;
    const atYr = Date.parse(`${+data.debut_date.slice(0, 4) + yr}${data.debut_date.slice(4)}`);
    const [at, label] = at100 <= atYr ? [at100, t("anniv_days_l", { n: c100 })] : [atYr, t("anniv_years_l", { n: yr })];
    const dd = Math.round((at - now) / 864e5);
    if (dd > 0 && $("ddRow")) {  // 기념일 당일이 아니면 생일 줄에 같이: 🎂 LUCIEN 생일 내일! · 🎉 데뷔 100일 D-42
      $("ddRow").querySelector(".ts-list").append(el("span", { class: "tn-i" }, `🎉 ${label} `, el("b", {}, `D-${dd}`)));
    } else if (dd > 0 && $("todayBox")) {
      const row = el("div", { class: "today-sum dd-row" }, el("span", { class: "ts-h" }, "🎉"), el("span", { class: "ts-list" }, el("span", { class: "tn-i" }, `${label} `, el("b", {}, `D-${dd}`))));
      $("todayBox").prepend(row);
    } else $("bdayCard").append(el("div", { class: "bday-card anniv-row" },
      el("span", { class: "anniv-ico" }, "🎉"),
      el("div", { class: "bday-main" }, el("div", { class: "bday-t" }, dd === 0 ? t("anniv_today", { v: label }) : label),
        el("div", { class: "muted small" }, new Date(at).toLocaleDateString(locale, { month: "long", day: "numeric", timeZone: "UTC" }))),
      el("div", { class: "bday-dd" }, dd === 0 ? "D-DAY" : `D-${dd}`)));
  }

  if ($("bdayCard") && !$("bdayCard").children.length) $("bdayCard").remove();
  if ($("todayBox") && $("todayBox").querySelector(".dd-row")) $("todayBox").hidden = false;
  // ---------- 기록 (입덕 탭) ----------
  const tl = (data.timeline || []).filter((x) => !(x.kind === "anniv" && !x.n));  // '🎉 데뷔'(0주년)는 '데뷔'와 겹쳐서 뺌
  if (tl.length) {
    // 음방 첫 무대들은 한 줄로 묶기: 첫 음방 무대 · 10.15 엠카운트다운 · 10.19 SHOW K-POP …
    const shows = tl.filter((x) => x.kind === "show").sort((a, b) => a.date.localeCompare(b.date));
    let showsDone = false;
    for (const x of tl) {
      if (x.kind === "show") {
        if (showsDone) continue;
        showsDone = true;
        $("timeline").append(el("li", { class: "tl-show" },
          el("span", { class: "tl-date" }, `${shows[0].date.replaceAll("-", ".")} ~ ${shows[shows.length - 1].date.slice(5).replace("-", ".")}`),
          el("span", {}, t("tl_first_shows")),
          el("span", { class: "tl-chips" }, ...shows.map((s_) => el("span", { class: "chip" }, `${s_.date.slice(5).replace("-", ".")} ${tc(s_.show)}`)))));
        continue;
      }
      $("timeline").append(el("li", { class: `tl-${x.kind}` },
        el("span", { class: "tl-date" }, x.date.replaceAll("-", ".")),
        x.url ? ext(x.url, tx(x)) : el("span", {}, tx(x))));
    }
    fold($("timeline"), 5);
  } else {
    $("timelineSec").remove();
  }

  // ---------- 오늘의 직캠 (안 본 직캠 우선) ----------
  const allFancams = data.members.flatMap((m) => m.fancams);
  function pickFancam() {
    const pool = allFancams.filter((v) => !seen.has(v.id));
    const from = pool.length ? pool : allFancams;
    const v = from[Math.floor(Math.random() * from.length)];
    $("pick").replaceChildren(videoCard(v, v.member || catLabel("fancam")));
  }
  if (allFancams.length) { pickFancam(); $("pickBtn").addEventListener("click", pickFancam); }
  else $("pickSec").remove();

  // ---------- 💜 나와의 친밀도 (멤버 탭 맨 위) — 이 기기에서 한 활동으로 점수 ----------
  {
    const PT = { days: 2, seen: 5, fav: 3, pc: 5, vote: 5, play: 5 };
    const LV = [0, 50, 150, 300, 500, 800, 1200, 1700, 2300, 3000];
    const calc = () => {
      const a = pref.get("aff", {}), days = a.days || [];
      let streak = 0;
      for (let d = new Date(`${todayKst}T12:00:00Z`); days.includes(d.toISOString().slice(0, 10)); d = new Date(d - 864e5)) streak += 1;
      const playN = Object.values((() => { try { return JSON.parse(localStorage.getItem("aff_play") || "{}"); } catch (_) { return {}; } })()).reduce((x, y) => x + (+y || 0), 0);
      let have = [];
      try { have = JSON.parse(localStorage.getItem("pc_have") || "[]"); } catch (_) {}
      const favs = pref.get("fav", []);
      const cnt = { days: days.length, seen: seen.size, fav: favs.length, pc: have.length, vote: (a.votes || []).length, play: playN };
      const score = Object.entries(cnt).reduce((s, [k, n]) => s + n * PT[k], 0);
      let lv = 1;
      LV.forEach((x, i) => { if (score >= x) lv = i + 1; });
      // 멤버별: 본 영상·찜·가진 포카 (점수는 위 PT와 같게)
      const vmem = new Map((data.videos || []).filter((v) => v.member).map((v) => [v.id, v.member]));
      for (const m of data.members) for (const v of [...(m.fancams || []), ...(m.predebut || [])]) if (v && v.id && !vmem.has(v.id)) vmem.set(v.id, m.name);
      const mem = {};
      const add = (m, n) => { if (m) mem[m] = (mem[m] || 0) + n; };
      for (const id of seen) add(vmem.get(id), PT.seen);
      for (const id of favs) add(vmem.get(id), PT.fav);
      for (const h of have) add(String(h).split("|").pop(), PT.pc);
      return { cnt, score, lv, streak, next: LV[lv], cur: LV[lv - 1], mem: Object.entries(mem).filter(([m]) => data.members.some((x) => x.name === m)).sort((x, y) => y[1] - x[1]) };
    };
    const bar = (p) => el("div", { class: "aff-bar" }, el("i", { style: `width:${Math.max(3, Math.min(100, p))}%` }));
    // 카카오 SDK (공개용 JavaScript 키 — a2osoul-tracker.com만 등록)
    let kakaoQ = null;
    const kakaoSdk = () => (kakaoQ ||= new Promise((ok, no) => {
      if (window.Kakao) return ok(window.Kakao);
      const sc = el("script", { src: "https://t1.kakaocdn.net/kakao_js_sdk/2.8.4/kakao.min.js", crossorigin: "anonymous" });
      sc.onload = () => ok(window.Kakao); sc.onerror = () => { kakaoQ = null; no(new Error("kakao")); };
      document.head.append(sc);
    }).then((K) => { if (!K.isInitialized()) K.init("27fda6236f470b66ec1d3b25e9499f90"); return K; }));
    // 공유 카드 공통: 가장 친한 멤버 칸 — 왼쪽 프로필 사진(원) + '가장 친한 멤버' + 이름·점수 크게, 오른쪽에 2·3위
    const imgP = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
    const affBest = async (x, F, g, top, bx, by, bw, bh, ph, compact) => {
      const [m0, n0] = top[0], mem = data.members.find((m) => m.name === m0) || {};
      x.fillStyle = "#fff"; x.beginPath(); x.roundRect(bx, by, bw, bh, compact ? 32 : 36); x.fill();
      const pad = compact ? 30 : 36, cx = bx + pad + ph / 2, cy = compact ? by + pad + ph / 2 : by + bh / 2;
      const img = mem.photo ? await imgP(mem.photo) : null;
      x.save(); x.beginPath(); x.arc(cx, cy, ph / 2, 0, Math.PI * 2); x.closePath();
      if (img) { x.clip(); const sc = Math.max(ph / img.width, ph / img.height); x.drawImage(img, cx - (img.width * sc) / 2, cy - (img.height * sc) / 2 - (img.height * sc - ph) * 0.25, img.width * sc, img.height * sc); }
      else { x.fillStyle = "#ece7ff"; x.fill(); }
      x.restore();
      x.strokeStyle = "#6c4cf5"; x.lineWidth = 5; x.beginPath(); x.arc(cx, cy, ph / 2, 0, Math.PI * 2); x.stroke();
      const tx = bx + pad + ph + (compact ? 22 : 34), ko = LANG === "ko" && mem.ko;
      x.fillStyle = "#6c4cf5"; x.font = `800 ${compact ? 22 : 28}px ${F}`; x.fillText(`💜 ${t("aff_best")}`, tx, cy - (compact ? 28 : 38));
      x.fillStyle = "#16161d"; x.font = `900 ${compact ? 44 : 64}px ${F}`; x.fillText(ko ? mem.ko : m0, tx, cy + (compact ? 20 : 30));
      const nw = x.measureText(ko ? mem.ko : m0).width;
      x.fillStyle = "#6b6b7b"; x.font = `700 ${compact ? 22 : 30}px ${F}`;
      if (ko) x.fillText(m0, tx + nw + 12, cy + (compact ? 20 : 30));
      x.fillText(t("aff_pts", { n: fmt(n0) }), tx, cy + (compact ? 52 : 76));
      // 2·3위: 큰 칸은 오른쪽 세로, 작은 칸은 아래 가로
      const rest = top.slice(1, 3), mx = n0 || 1;
      rest.forEach(([m, n], i) => {
        const mm = data.members.find((q) => q.name === m) || {}, nm = LANG === "ko" && mm.ko ? mm.ko : m;
        if (compact) {
          const y = by + pad + ph + 26 + i * 44;
          x.fillStyle = "#6b6b7b"; x.font = `800 22px ${F}`; x.fillText(`${i + 2}`, bx + pad, y + 20);
          x.fillStyle = "#16161d"; x.font = `800 24px ${F}`; x.fillText(nm, bx + pad + 30, y + 20);
          x.fillStyle = "#ece7ff"; x.beginPath(); x.roundRect(bx + 190, y + 4, bw - 190 - pad, 18, 9); x.fill();
          x.fillStyle = g; x.beginPath(); x.roundRect(bx + 190, y + 4, Math.max(18, (bw - 190 - pad) * (n / mx)), 18, 9); x.fill();
        } else {
          const rx = bx + bw - 300, y = by + 50 + i * 80;
          x.fillStyle = "#6b6b7b"; x.font = `800 26px ${F}`; x.fillText(`${i + 2}`, rx, y + 26);
          x.fillStyle = "#16161d"; x.font = `800 30px ${F}`; x.fillText(nm, rx + 36, y + 26);
          x.fillStyle = "#6b6b7b"; x.font = `700 24px ${F}`; x.textAlign = "right"; x.fillText(t("aff_pts", { n: fmt(n) }), bx + bw - 36, y + 26); x.textAlign = "left";
          x.fillStyle = "#ece7ff"; x.beginPath(); x.roundRect(rx, y + 40, 264, 14, 7); x.fill();
          x.fillStyle = g; x.beginPath(); x.roundRect(rx, y + 40, Math.max(14, 264 * (n / mx)), 14, 7); x.fill();
        }
      });
    };
    // 공유 카드 (1080×1350) — 레벨·점수·항목·멤버 친밀도 + 사이트 주소
    const affShare = (r, top) => {
      const draw = async () => {
        const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
        const x = c.getContext("2d"), F = getComputedStyle(document.body).fontFamily;
        const bg = x.createLinearGradient(0, 0, W, H); bg.addColorStop(0, "#efeaff"); bg.addColorStop(1, "#ffe9f3"); x.fillStyle = bg; x.fillRect(0, 0, W, H);
        x.fillStyle = "#6c4cf5"; x.font = `800 30px ${F}`; x.fillText("A2O SOUL · ON:SOUL", 80, 120);
        x.fillStyle = "#16161d"; x.font = `900 64px ${F}`; x.fillText(`💜 ${t("aff_title")}`, 80, 205);
        // 레벨 카드
        x.fillStyle = "#fff"; x.beginPath(); x.roundRect(70, 260, W - 140, 330, 40); x.fill();
        x.fillStyle = "#6c4cf5"; x.font = `900 150px ${F}`; x.fillText(`Lv.${r.lv}`, 120, 430);
        x.fillStyle = "#16161d"; x.font = `800 46px ${F}`; x.textAlign = "right"; x.fillText(t("aff_pts", { n: fmt(r.score) }), W - 120, 420); x.textAlign = "left";
        const p = r.next ? (r.score - r.cur) / (r.next - r.cur) : 1;
        x.fillStyle = "#ece7ff"; x.beginPath(); x.roundRect(120, 470, W - 240, 26, 13); x.fill();
        const g = x.createLinearGradient(120, 0, W - 120, 0); g.addColorStop(0, "#a78bfa"); g.addColorStop(1, "#6c4cf5");
        x.fillStyle = g; x.beginPath(); x.roundRect(120, 470, Math.max(26, (W - 240) * Math.min(1, p)), 26, 13); x.fill();
        x.fillStyle = "#6b6b7b"; x.font = `700 30px ${F}`;
        x.fillText([r.next ? t("aff_next", { n: fmt(r.next - r.score) }) : t("aff_max"), r.streak > 1 ? `🔥 ${t("aff_streak", { n: r.streak })}` : ""].filter(Boolean).join(" · "), 120, 550);
        // 항목 6개 (2줄 3칸)
        const ROWS = [["days", "📅"], ["seen", "✓"], ["fav", "💜"], ["pc", "🃏"], ["vote", "🗳"], ["play", "🎮"]];
        ROWS.forEach(([k, ic], i) => {
          const bx = 70 + (i % 3) * 320, by = 625 + Math.floor(i / 3) * 170;
          x.fillStyle = "#fff"; x.beginPath(); x.roundRect(bx, by, 300, 150, 28); x.fill();
          x.fillStyle = "#6b6b7b"; x.font = `700 26px ${F}`; x.fillText(`${ic} ${t("aff_" + k)}`, bx + 28, by + 52);
          x.fillStyle = "#16161d"; x.font = `900 52px ${F}`; x.fillText(fmt(r.cnt[k]), bx + 28, by + 118);
        });
        // 가장 친한 멤버 (사진·이름·점수 크게) + 2·3위
        if (top.length) await affBest(x, F, g, top, 70, 965, W - 140, 220, 150);
        x.fillStyle = "#6c4cf5"; x.beginPath(); x.roundRect(70, H - 150, W - 140, 96, 48); x.fill();
        x.fillStyle = "#fff"; x.font = `800 36px ${F}`; x.textAlign = "center"; x.fillText(`${t("aff_cta")} 👉 a2osoul-tracker.com`, W / 2, H - 89); x.textAlign = "left";
        return c;
      };
      const msg = el("p", { class: "wi-msg muted small", role: "status" });
      const name = `a2osoul-level-${r.lv}.png`, txt = t("aff_share_text", { n: r.lv }), url = "https://a2osoul-tracker.com/?src=aff#members";
      const blobOf = async () => { const c = await draw(); return new Promise((ok) => c.toBlob(ok, "image/png")); };
      const save = Object.assign(el("button", { class: "install", type: "button" }, `📤 ${t("lk_save")}`), {
        onclick: async () => {
          ev("act:share.aff");
          const blob = await blobOf(), file = new File([blob], name, { type: "image/png" });
          if (MOBILE && navigator.canShare && navigator.canShare({ files: [file] })) {
            try { await navigator.share({ files: [file], text: `${txt}\n${url}` }); return; } catch (e) { if (e.name === "AbortError") return; }
          }
          el("a", { href: URL.createObjectURL(blob), download: name }).click(); msg.textContent = t("wi_saved");
        } });
      // 링크 미리보기 이미지(1200×630)를 워커에 올려 두고 그 링크로 공유 → X·카톡에 결과 사진이 뜸
      const wide = async () => {
        const W = 1200, H = 630, c = document.createElement("canvas"); c.width = W; c.height = H;
        const x = c.getContext("2d"), F = getComputedStyle(document.body).fontFamily;
        const bg = x.createLinearGradient(0, 0, W, H); bg.addColorStop(0, "#efeaff"); bg.addColorStop(1, "#ffe9f3"); x.fillStyle = bg; x.fillRect(0, 0, W, H);
        x.fillStyle = "#6c4cf5"; x.font = `800 28px ${F}`; x.fillText("A2O SOUL · ON:SOUL", 70, 90);
        x.fillStyle = "#16161d"; x.font = `900 54px ${F}`; x.fillText(`💜 ${t("aff_title")}`, 70, 165);
        x.fillStyle = "#6c4cf5"; x.font = `900 170px ${F}`; x.fillText(`Lv.${r.lv}`, 64, 360);
        x.fillStyle = "#16161d"; x.font = `800 44px ${F}`; x.fillText(t("aff_pts", { n: fmt(r.score) }), 74, 430);
        const g = x.createLinearGradient(70, 0, 640, 0); g.addColorStop(0, "#a78bfa"); g.addColorStop(1, "#6c4cf5");
        const p = r.next ? (r.score - r.cur) / (r.next - r.cur) : 1;
        x.fillStyle = "#fff"; x.beginPath(); x.roundRect(70, 465, 570, 24, 12); x.fill();
        x.fillStyle = g; x.beginPath(); x.roundRect(70, 465, Math.max(24, 570 * Math.min(1, p)), 24, 12); x.fill();
        if (top.length) await affBest(x, F, g, top, 690, 200, 440, 300, 120, true);
        x.fillStyle = "#6c4cf5"; x.beginPath(); x.roundRect(70, H - 100, W - 140, 64, 32); x.fill();
        x.fillStyle = "#fff"; x.font = `800 30px ${F}`; x.textAlign = "center"; x.fillText(`${t("aff_cta")} 👉 a2osoul-tracker.com`, W / 2, H - 57); x.textAlign = "left";
        return c;
      };
      let linkP = null;
      const link = () => (linkP ||= (async () => fetch("https://push.a2osoul-tracker.com/share", { method: "POST",
        headers: { "Content-Type": "application/json", "X-Device": pref.get("dev", "x") || "x" },
        body: JSON.stringify({ image: (await wide()).toDataURL("image/jpeg", 0.86), title: txt, url }) })
        .then((res) => (res.ok ? res.json() : {})).then((j) => j.url || url))().catch(() => url));
      const xb = Object.assign(el("button", { class: "more", type: "button" }, `𝕏 ${t("wi_x")}`), {
        onclick: async () => {
          ev("act:share.aff_x");
          const w = window.open("", "_blank");  // 누른 순간 창부터 (팝업 차단 피하기)
          const go = "https://x.com/intent/tweet?text=" + encodeURIComponent(txt + " #A2OSOUL #에투소") + "&url=" + encodeURIComponent(await link());
          if (w) w.location.href = go; else location.href = go;
        } });
      const kb = /a2osoul-tracker\.com$/.test(location.hostname) ? Object.assign(el("button", { class: "kakao-btn", type: "button" }, t("lk_kakao")), {
        onclick: async () => {
          ev("act:share.aff_kakao");
          try {
            const [K, lk] = await Promise.all([kakaoSdk(), link()]);
            const img = lk !== url ? lk + ".jpg" : "https://a2osoul-tracker.com/og.png";
            K.Share.sendDefault({ objectType: "feed", content: { title: txt, description: t("aff_note"), imageUrl: img, imageWidth: 1200, imageHeight: 630, link: { mobileWebUrl: url, webUrl: url } },
              buttons: [{ title: t("aff_cta"), link: { mobileWebUrl: url, webUrl: url } }] });
          } catch (_) { msg.textContent = t("sh_fail"); }
        } }) : null;
      window.__affDraw = draw;  // 미리보기 확인용
      window.__affWide = wide;
      kb && (kb.textContent = `💬 ${t("aff_sh_kakao")}`);  // 한 줄에 셋이 들어가게 짧게
      save.textContent = `📤 ${t("aff_sh_save")}`;
      xb.textContent = `𝕏 ${t("aff_sh_x")}`;
      return el("div", {}, el("div", { class: "wi-act aff-act" }, kb, save, xb), msg);
    };
    // 📲 기록 옮기기 — 이 기기 localStorage를 코드로 (브라우저 ↔ 앱은 저장 공간이 따로라). 서버 안 거침.
    // 기기에 묶인 것(로그인 토큰·푸시 구독·방문 통계)은 빼고 옮김
    const MV_SKIP = /^(gtoken|dv_day|dv_first|vh_last|lk_last|no_stat|dev|nativeTok|pushTopics|fanMig|ev_.*)$/;
    const b64 = { enc: (u8) => { let s = ""; u8.forEach((c) => { s += String.fromCharCode(c); }); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); },
      dec: (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)) };
    const pipe = async (u8, T) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new T("deflate-raw"))).arrayBuffer());
    const mvExport = async () => {
      const o = {};
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!MV_SKIP.test(k)) o[k] = localStorage.getItem(k); }
      const raw = new TextEncoder().encode(JSON.stringify(o));
      return window.CompressionStream ? "A2O2." + b64.enc(await pipe(raw, CompressionStream)) : "A2O1." + b64.enc(raw);
    };
    const mvImport = async (code) => {
      const m = /^A2O([12])\.([A-Za-z0-9_-]+)$/.exec(code.replace(/\s+/g, ""));
      if (!m) throw 0;
      let u8 = b64.dec(m[2]);
      if (m[1] === "2") u8 = await pipe(u8, DecompressionStream);
      const o = JSON.parse(new TextDecoder().decode(u8));
      if (!o || typeof o !== "object") throw 0;
      Object.entries(o).forEach(([k, v]) => { if (!MV_SKIP.test(k) && typeof v === "string") localStorage.setItem(k, v); });
    };
    const affMove = () => {
      const msg = el("p", { class: "muted small", role: "status" });
      const ex = el("button", { type: "button", class: "install" }, t("mv_export"));
      ex.onclick = async () => {
        try { const c = await mvExport(); await navigator.clipboard.writeText(c); msg.textContent = t("mv_copied"); if (window.__stEv) window.__stEv("aff.move_out"); }
        catch (_) { msg.textContent = ""; ta.hidden = false; ta.value = await mvExport().catch(() => ""); ta.select(); }  // 복사 막힌 곳: 직접 복사하게
      };
      const ta = el("textarea", { class: "mv-ta", rows: 3, placeholder: t("mv_ph"), hidden: true });
      let armed = false;
      const ap = el("button", { type: "button", class: "install", hidden: true }, t("mv_apply"));
      const im = el("button", { type: "button", class: "install" }, t("mv_import"));
      im.onclick = () => { ta.hidden = false; ap.hidden = false; ta.value = ""; ta.focus(); armed = false; msg.textContent = ""; };
      ap.onclick = async () => {
        if (!armed) { armed = true; msg.textContent = t("mv_warn"); return; }
        try { await mvImport(ta.value); if (window.__stEv) window.__stEv("aff.move_in"); location.reload(); }
        catch (_) { armed = false; msg.textContent = t("mv_bad"); }
      };
      return el("details", { class: "aff-move" }, el("summary", {}, t("mv_title")), el("p", { class: "muted small" }, t("mv_desc")),
        el("div", { class: "wi-act" }, ex, im), ta, ap, msg);
    };
    const card = el("button", { type: "button", class: "card aff-card", id: "affCard" });
    const draw = () => {
      const r = calc(), p = r.next ? ((r.score - r.cur) / (r.next - r.cur)) * 100 : 100;
      card.replaceChildren(
        el("span", { class: "aff-emo", "aria-hidden": "true" }, "💜"),
        el("span", { class: "aff-mid" },
          el("span", { class: "aff-top" }, el("b", {}, t("aff_title")), el("span", { class: "aff-lv" }, `Lv.${r.lv}`), el("span", { class: "muted small" }, t("aff_pts", { n: fmt(r.score) }))),
          bar(p),
          el("span", { class: "muted small" }, r.next ? t("aff_next", { n: fmt(r.next - r.score) }) : t("aff_max"),
            r.mem.length ? " · " : null,
            r.mem.length ? el("b", { class: "aff-best" }, `💜 ${t("aff_best")} ${(() => { const mm = data.members.find((q) => q.name === r.mem[0][0]) || {}; return LANG === "ko" && mm.ko ? mm.ko : r.mem[0][0]; })()}`) : null)),
        el("span", { class: "aff-go" }, t("aff_more"), " ›"));
    };
    card.addEventListener("click", () => {
      const r = calc(), dlg = $("affDialog");
      const ROWS = [["days", "📅"], ["seen", "✓"], ["fav", "💜"], ["pc", "🃏"], ["vote", "🗳"], ["play", "🎮"]];
      const top = r.mem.slice(0, 5), mx = top.length ? top[0][1] : 1, bias = pref.get("bias", "");
      $("affDlgBody").replaceChildren(
        el("div", { class: "aff-big" }, el("b", {}, `Lv.${r.lv}`), el("span", {}, t("aff_pts", { n: fmt(r.score) })),
          bar(r.next ? ((r.score - r.cur) / (r.next - r.cur)) * 100 : 100),
          el("span", { class: "muted small" }, r.next ? t("aff_next", { n: fmt(r.next - r.score) }) : t("aff_max"), r.streak > 1 ? ` · 🔥 ${t("aff_streak", { n: r.streak })}` : "")),
        el("table", { class: "aff-t" }, ...ROWS.map(([k, ic]) => el("tr", {}, el("td", {}, `${ic} ${t("aff_" + k)}`), el("td", {}, el("b", {}, fmt(r.cnt[k])))))),  // 횟수만 (점수 계산식은 안 보여 줌)
        el("p", { class: "muted small" }, t("aff_how")),
        el("h3", { class: "sub-h" }, t("aff_mem")),
        top.length ? el("div", { class: "aff-mem" }, ...top.map(([m, n]) => el("div", { class: `aff-mrow${m === bias ? " on" : ""}` }, el("span", {}, m), bar((n / mx) * 100), el("span", { class: "muted small" }, fmt(n)))))
          : el("p", { class: "muted small" }, t("aff_mem_none")),
        // 기록 안내 — 동기화를 켰으면 '다른 기기와 맞춰져요', 쓸 수 있는데 안 켰으면 켜는 곳 안내, 못 쓰면(예전 앱) 원래 문구
        el("p", { class: "note small" }, window.SYNC && (!IS_APP || window.Capacitor?.Plugins?.SocialLogin) && (data.push || {}).google_client_id
          ? t(window.SYNC.on() && GAUTH.get() ? "aff_note_sync" : "aff_note_local") : t("aff_note")),
        affShare(r, top),
        affMove());
      dlg.showModal();
    });
    draw();
    window.__affCard = card;  // 최애 칸 안 (최애 칸을 다시 그릴 때도 같이 들어감)
    card.classList.add("aff-in");
    const bh = $("bias")?.querySelector(".sec-head");
    if (bh) bh.after(card); else $("bias")?.append(card);
    // 레벨이 오르면 화면 아래에 잠깐 알림 (공유하기) · 놀이터 게임을 끝내면 '+3점'
    let toastT = 0;
    const toast = (msg, share) => {
      document.querySelector(".aff-toast")?.remove();
      const go = share ? Object.assign(el("button", { type: "button", class: "install" }, t("aff_up_share")), { onclick: () => { box.remove(); card.click(); } }) : null;
      const box = el("div", { class: "aff-toast", role: "status" }, el("span", {}, msg), go);
      document.body.append(box);
      requestAnimationFrame(() => box.classList.add("on"));
      clearTimeout(toastT); toastT = setTimeout(() => { box.classList.remove("on"); setTimeout(() => box.remove(), 300); }, share ? 7000 : 2600);
    };
    const checkLv = (plus) => {
      const r = calc(), last = pref.get("aff_lv", 0);
      draw();
      if (!last || r.lv < last) { pref.set("aff_lv", r.lv); }
      else if (r.lv > last) { pref.set("aff_lv", r.lv); toast(t("aff_up", { n: r.lv }), true); return; }
      if (plus) toast(t("aff_plus", { p: plus, n: r.lv }));
    };
    window.__affPing = (got) => setTimeout(() => checkLv(got ? PT.play : 0), 300);  // 놀이터 한 판 끝 (하루 10판까지 점수)
    let ckT = 0;
    document.addEventListener("click", () => { clearTimeout(ckT); ckT = setTimeout(() => checkLv(0), 1500); }, true);  // 찜·포카 체크·투표 누름 뒤
    document.addEventListener("visibilitychange", () => { if (!document.hidden) checkLv(0); });
    window.addEventListener("storage", () => checkLv(0));
    setTimeout(() => checkLv(0), 2000);  // 오늘 방문으로 오른 경우
  }

  // ---------- 📰 해외 매체가 소개한 A2O SOUL (응원 탭 현황, info.yml press_lists) PRESS_LIST_V1 ----------
  {
    const ps = data.info?.press_lists || [];
    if (ps.length) {
      $("pressTitle").textContent = `📰 ${tc("해외 매체가 소개한 A2O SOUL")}`;
      $("pressList").replaceChildren(...ps.map((x) => Object.assign(ext(x.url,
        el("span", { class: "pl-tx" }, el("span", { class: "pl-src" }, el("b", {}, x.outlet), el("span", { class: "muted small" }, x.date.replace(/-/g, "."))),
          x.sum ? el("span", { class: "pl-sum" }, tc(x.sum)) : "", el("span", { class: "muted small" }, x.title)),
        el("span", { class: "muted", "aria-hidden": "true" }, "↗")), { className: "pl-row" })));
      $("pressSec").hidden = false;
    } else $("pressSec").remove();
  }

  // ---------- 📢 트래커 소식 (🆕 업데이트 탭, info.yml site_news) ----------
  {
    const news = (data.info?.site_news || []).filter((x) => x && x.title && x.date);
    if (news.length) {
      // 같은 날짜는 한 칸에 묶음 (공지 글 링크도 한 번만)
      const byDay = new Map();
      for (const x of news) { const d = String(x.date); if (!byDay.has(d)) byDay.set(d, []); byDay.get(d).push(x); }
      // 소식을 누르면 상세 창 (설명·사진·바로 가기·공지 글)
      const open = (x) => {
        $("newsDlgBody").replaceChildren(...[  // replaceChildren은 null을 'null' 글자로 넣어서 빈 칸은 걸러 냄
          el("div", { class: "muted small" }, String(x.date).replace(/-/g, ".")),
          el("h2", { class: "nd-title" }, tc(x.title)),
          x.body ? el("p", { class: "nd-body" }, tc(x.body)) : null,
          x.image ? el("img", { class: "nd-img", src: x.image, alt: "", loading: "lazy" }) : null,
          ...(x.detail || []).map(([h, p]) => el("div", { class: "nd-sec" }, el("b", {}, tc(h)), el("p", {}, tc(p)))),
          el("div", { class: "nd-acts" },
            x.go ? Object.assign(el("a", { class: "install", href: x.go }, `${t("news_go")} ›`), { onclick: () => $("newsDialog").close() }) : null,
            x.url ? ext(x.url, t("news_post"), " ↗") : null)].filter(Boolean));
        $("newsDialog").showModal();
      };
      $("news").replaceChildren(...[...byDay].map(([d, xs]) => el("li", {},
        el("div", { class: "muted small" }, d.replace(/-/g, ".")),
        ...xs.map((x) => Object.assign(el("button", { type: "button", class: "news-item" },
          el("b", {}, tc(x.title), el("span", { class: "nd-more", "aria-hidden": "true" }, " ›")), x.body ? el("div", { class: "small" }, tc(x.body)) : null), { onclick: () => open(x) })))));
      $("newsSec").hidden = false;
    } else $("newsSec").remove();
  }

  // ---------- 📅 그날의 에투소: 1·2년 전 이맘때(±3일, 데뷔 전 영상) · 한 달 전 오늘 ----------
  {
    const kd = (iso) => new Date(Date.parse(iso) + 9 * 3600e3).toISOString().slice(0, 10);
    const vids = (data.videos || []).filter((v) => v.published_at);
    const dd = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
    const groups = [];
    for (const n of [1, 2]) {
      const tg = `${+todayKst.slice(0, 4) - n}${todayKst.slice(4)}`;
      const near = vids.filter((v) => Math.abs(dd(kd(v.published_at), tg)) <= 3);
      if (near.length) groups.push([near.some((v) => kd(v.published_at) === tg) ? t("otd_year_today", { n }) : t("otd_year", { n }), near]);
    }
    const [yy, mm, d0] = todayKst.split("-").map(Number);
    const pm = new Date(Date.UTC(yy, mm - 2, d0));
    if (pm.getUTCDate() === d0) {
      const tg = pm.toISOString().slice(0, 10), same = vids.filter((v) => kd(v.published_at) === tg);
      if (same.length) groups.push([t("otd_month"), same]);
    }
    if (groups.length) {
      const show = (i) => {
        $("otdTabs").querySelectorAll("button").forEach((b, j) => b.classList.toggle("on", i === j));
        $("otd").replaceChildren(...[...groups[i][1]].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 4).map((v) => videoCard(v, chipOf(v))));
      };
      $("otdTabs").replaceChildren(...groups.map(([lb, a], i) => { const b = el("button", { type: "button" }, `${lb} (${a.length})`); b.addEventListener("click", () => show(i)); return b; }));
      show(0);
      $("otdSec").hidden = false;
    } else $("otdSec").remove();
  }

  // ---------- 💜 찜한 영상 (영상 탭 맨 위) ----------
  {
    const byId = new Map();
    for (const v of [...(data.videos || []), ...data.members.flatMap((m) => [...(m.fancams || []), ...(m.predebut || [])])]) if (v && v.id && !byId.has(v.id)) byId.set(v.id, v);
    renderFav = () => {
      const list = [...fav].reverse().map((id) => byId.get(id)).filter(Boolean);
      $("favSec").hidden = !list.length;
      $("favCount").textContent = list.length ? `${list.length}` : "";
      $("favList").replaceChildren(...list.map((v) => videoCard(v, chipOf(v))));
    };
    renderFav();
  }

  // ---------- 🪞 나와 닮은 멤버 (입덕 탭) — 공식 정보만: MBTI·포지션 + members.yml match(QQ뮤직·쿠거우뮤직 답변) ----------
  (() => {
    const box = $("like"), ms = (data.members || []).filter((m) => m.mbti || m.position);
    if (!box || ms.length < 4) { $("likeSec")?.remove(); return; }
    if (new URLSearchParams(location.search).get("src") === "like" && route()[0] === "members") location.replace("#play/like");  // 예전 공유 링크(#members) → 놀이터 안 테스트로
    const partsOf = (m) => [["vocal", /보컬|올라운더/], ["dance", /댄|올라운더/], ["rap", /랩/], ["visual", /비주얼/]].filter(([, r]) => r.test(m.position || "")).map(([k]) => k);
    const Q = [
      { k: "animal", opts: ["dog", "cat", "small", "sea", "wild"] },
      { k: "part", opts: ["vocal", "dance", "rap", "visual"] },
      { k: "vibe", opts: ["care", "mood", "calm"] },
      { k: "rest", opts: ["photo", "sports", "walk", "food", "music", "lang", "fashion"] },
    ];
    const ans = {};
    // 점수 = 맞은 점수 ÷ (그 멤버에게 공식 정보가 있는 항목의 만점 + 2) — 정보가 적은 멤버가 손해 보지 않게
    const score = (m) => {
      const why = [], mb = (m.mbti || "").slice(0, 4).toUpperCase();
      let s = 0, den = 0;
      if (ans.mbti && mb.length === 4) {
        const same = [...ans.mbti].filter((c, i) => c === mb[i]).length;
        s += same + (same === 4 ? 1 : 0); den += 5;
        if (same === 4) why.push(t("lk_why_mbti", { m: m.mbti })); else if (same === 3) why.push(t("lk_why_mbti3", { m: m.mbti }));
      }
      const mt = m.match || {}, data = (k) => (k === "part" ? partsOf(m) : mt[k] || []), has = (k, v) => data(k).includes(v);
      if (ans.animal && data("animal").length) {
        den += 2;
        if (has("animal", ans.animal) || has("animal", "any")) { s += has("animal", ans.animal) ? 2 : 1; why.push(t("lk_why_animal", { a: t(`lk_animal_${ans.animal}`) })); }
      }
      for (const k of ["part", "vibe", "rest"]) if (ans[k] && data(k).length) { den += 2; if (has(k, ans[k])) { s += 2; why.push(t(`lk_why_${k}`, { a: t(`lk_${k}_${ans[k]}`) })); } }
      return { m, s: s / (den + 2), why };
    };
    // 💡 다른 멤버 힌트: 멤버를 고르면 MBTI만 (나머지는 직접 찾아보기)
    const tips = () => {
      const out = el("p", { class: "small lk-hint" });
      const sel = el("select", { class: "sel", "aria-label": t("lk_hint") }, el("option", { value: "" }, t("lk_hint_pick")), ...ms.filter((m) => m.mbti).map((m) => el("option", { value: m.name }, m.name)));
      sel.onchange = () => { const m = ms.find((x) => x.name === sel.value); out.textContent = m ? t("lk_hint_mbti", { n: m.name, m: m.mbti.slice(0, 4) }) : ""; };
      return el("div", { class: "lk-tips" }, el("b", {}, t("lk_hint")), sel, out);
    };
    const opt = (label, fn) => Object.assign(el("button", { class: "quiz-opt", type: "button" }, label), { onclick: fn });
    const step = (i) => {
      const head = el("p", { class: "quiz-q" }, el("span", { class: "muted small" }, `${i + 1} / ${Q.length + 1}  `), t(i ? `lk_q_${Q[i - 1].k}` : "lk_q_mbti"));
      if (i === 0) {  // MBTI: 네 글자 고르기 (몰라요 가능)
        const pick = ["", "", "", ""];
        const go = el("button", { class: "more", type: "button", disabled: "" }, t("quiz_next"));
        const rows = ["EI", "NS", "FT", "PJ"].map((pair, j) => el("div", { class: "lk-pair" }, ...[...pair].map((c) => {
          const b = el("button", { class: "quiz-opt", type: "button" }, c, el("span", { class: "muted small" }, ` ${t(`lk_mb_${c}`)}`));
          b.onclick = () => { pick[j] = c; b.parentNode.querySelectorAll("button").forEach((x) => x.classList.toggle("ok", x === b)); if (pick.every(Boolean)) go.disabled = false; };
          return b;
        })));
        go.onclick = () => { ans.mbti = pick.join(""); step(1); };
        const skip = Object.assign(el("button", { class: "linkbtn", type: "button" }, t("lk_skip_mbti")), { onclick: () => { ans.mbti = ""; step(1); } });
        return box.replaceChildren(head, ...rows, el("div", { class: "lk-nav" }, skip, go));
      }
      const q = Q[i - 1];
      const next = (v) => { ans[q.k] = v; i < Q.length ? step(i + 1) : result(); };
      box.replaceChildren(head, el("div", { class: "quiz-opts" }, ...q.opts.map((v) => opt(t(`lk_${q.k}_${v}`), () => next(v)))),
        el("div", { class: "lk-nav" }, Object.assign(el("button", { class: "linkbtn", type: "button" }, t("lk_skip")), { onclick: () => next("") })));
    };
    const bonus = (tied) => {  // 🎲 동점일 때만 나오는 마지막 질문
      const head = el("p", { class: "quiz-q" }, el("span", { class: "muted small" }, `🎲 ${t("lk_bonus")}  `), t("lk_q_month"));
      const pick = (v) => { ans.month = v; result(); };
      box.replaceChildren(head, el("p", { class: "muted small" }, t("lk_bonus_desc", { n: tied.length })),
        el("div", { class: "quiz-opts lk-months" }, ...Array.from({ length: 12 }, (_, i) => opt(t("lk_month_n", { m: i + 1 }), () => pick(i + 1)))),
        el("div", { class: "lk-nav" }, Object.assign(el("button", { class: "linkbtn", type: "button" }, t("lk_skip")), { onclick: () => pick(0) })));
    };
    const result = () => {
      // 같은 답이면 항상 같은 멤버 — 점수가 같은 멤버끼리는 고른 답으로 정해진 순서 (다시 해도 안 바뀜)
      const key = [ans.mbti, ans.animal, ans.part, ans.vibe, ans.rest, ans.month].join("|");
      const hash = (str) => [...str].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
      const all = ms.map(score), best = Math.max(...all.map((x) => x.s)), tied = all.filter((x) => best - x.s < 1e-9);
      // 점수가 같은 멤버가 여럿이면 보너스 질문(태어난 달) → 생일 달이 가장 가까운 멤버 (공식 생일)
      if (tied.length > 1 && ans.month === undefined) return bonus(tied);
      const mon = (m) => Number((m.birthday || "").slice(0, 2)) || 0;
      const dist = (m) => (ans.month && mon(m) ? Math.min(Math.abs(mon(m) - ans.month), 12 - Math.abs(mon(m) - ans.month)) : 0);
      const rank = all.sort((a, b) => b.s - a.s || dist(a.m) - dist(b.m) || hash(key + a.m.name) - hash(key + b.m.name));
      const top = rank[0];
      if (tied.length > 1 && ans.month && dist(top.m) <= 1) top.why.push(t(dist(top.m) ? "lk_why_month_near" : "lk_why_month", { m: mon(top.m) }));
      try { localStorage.setItem("lk_last", top.m.name); } catch (_) {}
      ev("act:like." + top.m.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 30));  // 닮은 멤버 결과별 기기 수 (기기마다 하루 한 번)
      const again = Object.assign(el("button", { class: "more", type: "button" }, t("quiz_again")), { onclick: () => { Object.keys(ans).forEach((k) => delete ans[k]); step(0); } });
      // 결과 카드 이미지 (1080×1350) — 사이트 주소가 박혀 있어서 공유되면 새로 들어올 길이 됨
      const draw = async () => {
        const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
        const x = c.getContext("2d"), F = getComputedStyle(document.body).fontFamily, m = top.m;
        const bg = x.createLinearGradient(0, 0, W, H); bg.addColorStop(0, "#efeaff"); bg.addColorStop(1, "#ffe9f3"); x.fillStyle = bg; x.fillRect(0, 0, W, H);
        x.fillStyle = "#6c4cf5"; x.font = `800 30px ${F}`; x.fillText("A2O SOUL · ON:SOUL", 80, 120);
        x.fillStyle = "#16161d"; x.font = `900 64px ${F}`; x.fillText(`🪞 ${t("lk_title")}`, 80, 205);
        const px = 80, py = 260, pw = 440, ph = 560;
        x.fillStyle = "#fff"; x.beginPath(); x.roundRect(px - 10, py - 10, pw + 20, ph + 20, 40); x.fill();
        if (m.photo) try {
          const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = m.photo; });
          x.save(); x.beginPath(); x.roundRect(px, py, pw, ph, 32); x.clip();
          const k = Math.max(pw / im.width, ph / im.height); x.drawImage(im, px + (pw - im.width * k) / 2, py, im.width * k, im.height * k); x.restore();
        } catch (_) {}
        const tx = 580, tw = W - tx - 70;
        x.fillStyle = "#6b6b7b"; x.font = `700 34px ${F}`; x.fillText(t("lk_res"), tx, 320);
        let fs = 104; x.font = `900 ${fs}px ${F}`; while (x.measureText(m.name).width > tw && fs > 50) { fs -= 6; x.font = `900 ${fs}px ${F}`; }
        x.fillStyle = "#16161d"; x.fillText(m.name, tx, 320 + fs);
        let y = 320 + fs;
        if (m.ko && LANG === "ko") { x.fillStyle = "#6c4cf5"; x.font = `800 40px ${F}`; x.fillText(m.ko, tx, y + 62); y += 62; }
        y += 40;
        const wrap = (str, font, lh, color, bullet) => {  // 띄어쓰기 단위로 줄바꿈, 긴 덩어리(중국어·일본어)는 글자 단위
          x.font = font; x.fillStyle = color; const max = tw - 34, lines = []; let line = "";
          for (const tok of str.split(/(\s+)/)) {
            if (x.measureText(line + tok).width <= max) { line += tok; continue; }
            if (line.trim()) { lines.push(line.trim()); line = ""; }
            for (const ch of [...tok.trimStart()]) { if (x.measureText(line + ch).width > max && line) { lines.push(line); line = ""; } line += ch; }
          }
          if (line.trim()) lines.push(line.trim());
          lines.forEach((l, i) => { y += lh; if (i === 0 && bullet) x.fillText("•", tx, y); x.fillText(l, tx + 34, y); });
        };
        for (const w of top.why.slice(0, 5)) { wrap(w, `700 32px ${F}`, 48, "#2a2836", true); y += 8; }
        if (!top.why.length) wrap(t("lk_why_none"), `600 30px ${F}`, 44, "#6b6b7b", false);
        const ny = Math.max(y + 60, 900);
        x.fillStyle = "#fff"; x.beginPath(); x.roundRect(70, ny, W - 140, 110, 28); x.fill();
        x.fillStyle = "#6b6b7b"; x.font = `700 30px ${F}`; x.fillText(t("lk_next"), 110, ny + 68);
        const lw = x.measureText(t("lk_next") + " ").width; x.fillStyle = "#16161d"; x.font = `800 34px ${F}`; x.fillText(rank.slice(1, 3).map((r) => r.m.name).join(" · "), 110 + lw, ny + 68);
        x.fillStyle = "#6c4cf5"; x.beginPath(); x.roundRect(70, H - 230, W - 140, 104, 52); x.fill();
        x.fillStyle = "#fff"; x.font = `800 38px ${F}`; x.textAlign = "center"; x.fillText(`${t("lk_cta")} 👉 a2osoul-tracker.com`, W / 2, H - 164); x.textAlign = "left";
        x.fillStyle = "#8a8698"; x.font = `600 22px ${F}`; x.fillText(t("lk_src"), 80, H - 70);
        return c;
      };
      const msg = el("p", { class: "wi-msg muted small", role: "status" });
      const name = `a2osoul-member-match-${top.m.name}.png`, txt = t("lk_share_text", { n: top.m.name }), url = `https://a2osoul-tracker.com/like/${top.m.name.toLowerCase().replace(/ /g, "-")}.html`;  // 멤버별 공유 주소 → X 미리보기에 결과 카드
      const blobOf = async () => { const c = await draw(); return new Promise((r) => c.toBlob(r, "image/png")); };
      const save = Object.assign(el("button", { class: "install", type: "button" }, `📤 ${t("lk_save")}`), {
        onclick: async () => {
          ev("act:share.like");
          const blob = await blobOf(), file = new File([blob], name, { type: "image/png" });
          if (MOBILE && navigator.canShare && navigator.canShare({ files: [file] })) {
            try { await navigator.share({ files: [file], text: `${txt}\n${url}` }); return; } catch (e) { if (e.name === "AbortError") return; }
          }
          el("a", { href: URL.createObjectURL(blob), download: name }).click(); msg.textContent = t("wi_saved");
        } });
      const share = Object.assign(el("button", { class: "more", type: "button" }, `𝕏 ${t("wi_x")}`), {
        onclick: async () => {
          const blob = await blobOf(); let ok = false;
          try { await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]); ok = true; } catch (_) { el("a", { href: URL.createObjectURL(blob), download: name }).click(); }
          msg.textContent = ok ? t("wi_x_paste") : t("wi_x_attach");
          window.open("https://x.com/intent/tweet?text=" + encodeURIComponent(txt) + "&url=" + encodeURIComponent(url) + "&hashtags=A2OSOUL", "_blank", "noopener");
        } });
      window.__lkDraw = draw;  // 미리보기 확인용
      box.replaceChildren(el("div", { class: "lk-res" },
        top.m.photo ? el("img", { class: "lk-photo", src: top.m.photo, alt: top.m.name }) : null,
        el("div", { class: "lk-body" }, el("p", { class: "muted small" }, t("lk_res")), el("div", { class: "quiz-big" }, top.m.name, top.m.ko ? el("span", { class: "muted lk-ko" }, ` ${top.m.ko}`) : null),
          top.why.length ? el("ul", { class: "lk-why" }, ...top.why.map((w) => el("li", {}, w))) : el("p", { class: "muted small" }, t("lk_why_none")))),
        likeDist(top.m), likeRank(rank), likeMore(top.m),
        el("p", { class: "pf-src" }, t("lk_src")),
        el("div", { class: "wi-act" }, kakaoBtn(top.m, txt, url), again, save, share), msg, likeOthers(top.m), tips());
    };
    // 결과 더 보기 — 지금까지 몇 %가 이 멤버였는지(수집기가 하루 몇 번 모아 줌) · 닮은 순위 막대 · 이 멤버 콘텐츠 · 다른 멤버
    const slug = (n) => String(n).toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 30);
    let distP = null;  // 워커 /like/dist (1시간 캐시) — 처음 결과 볼 때 한 번만 받음
    function likeDist(m) {
      const box = el("p", { class: "lk-dist", hidden: true });
      const api = ((data.push || {}).api || "").replace(/\/$/, "");
      if (!api) return box;
      distP ||= fetch(api + "/like/dist").then((r) => r.json()).then((j) => j.dist || {}).catch(() => ({}));
      distP.then((d) => {
        const tot = Object.values(d).reduce((a, b) => a + b, 0);
        if (tot < 30) return;  // 너무 적으면 안 보여 줌
        box.textContent = t("lk_dist", { p: Math.max(1, Math.round(((d[slug(m.name)] || 0) / tot) * 100)), n: m.name }); box.hidden = false;
      });
      return box;
    }
    function likeRank(rank) {
      // 점수 차이가 작아도 순위가 눈에 보이게 4제곱으로 나눠 가짐 (세 명 합 100%)
      const top3 = rank.slice(0, 3), w = top3.map((x) => Math.pow(Math.max(x.s, 0.01), 4)), sum = w.reduce((a, b) => a + b, 0) || 1;
      const rows = top3.map((x, i) => {
        const p = Math.round((w[i] / sum) * 100);
        return el("div", { class: "lk-bar" + (i ? "" : " top") }, avatar(x.m, "avatar lk-bar-av"), el("span", { class: "lk-bar-n" }, x.m.name),
          el("span", { class: "lk-bar-t" }, el("span", { style: `width:${Math.max(4, p)}%` })), el("b", {}, `${p}%`));
      });
      return el("div", { class: "lk-rank" }, el("p", { class: "muted small" }, t("lk_rank")), ...rows);
    }
    function likeMore(m) {
      const cams = (data.videos || []).filter((v) => v.member === m.name && v.category === "fancam").sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 3);
      const pcs = (data.photocards || []).filter((x) => x.member === m.name).length;
      const btn = Object.assign(el("button", { class: "more", type: "button" }, t("lk_more_page", { n: m.name })), { onclick: () => openMember(m) });
      return el("div", { class: "lk-more" }, el("p", { class: "lk-more-h" }, t("lk_more", { n: m.name })),
        cams.length ? el("div", { class: "lk-cams" }, ...cams.map((v) => el("a", { href: `https://youtu.be/${v.id}`, target: "_blank", rel: "noopener", class: "lk-cam" },
          el("img", { src: `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`, alt: "", loading: "lazy" }), el("span", {}, v.show || v.era || v.channel || "")))) : null,
        el("p", { class: "muted small" }, (cams.length ? t("lk_more_cams") + " · " : "") + (pcs ? t("lk_more_pcs", { k: pcs }) : "")), btn);
    }
    // 카카오톡으로 보내기 (카카오 JavaScript 키는 공개용 — developers.kakao.com에 a2osoul-tracker.com만 등록돼 있어 다른 곳에선 안 됨)
    const KAKAO_KEY = "27fda6236f470b66ec1d3b25e9499f90";
    let kakaoP = null;
    const kakao = () => (kakaoP ||= new Promise((ok, no) => {
      if (window.Kakao) return ok(window.Kakao);
      const sc = el("script", { src: "https://t1.kakaocdn.net/kakao_js_sdk/2.8.4/kakao.min.js", crossorigin: "anonymous" });
      sc.onload = () => ok(window.Kakao); sc.onerror = () => { kakaoP = null; no(new Error("kakao")); };
      document.head.append(sc);
    }).then((K) => { if (!K.isInitialized()) K.init(KAKAO_KEY); return K; }));
    function kakaoBtn(m, txt, url) {
      if (!/a2osoul-tracker\.com$/.test(location.hostname)) return null;  // 등록한 도메인에서만 동작
      const img = m.photo ? new URL(m.photo, "https://a2osoul-tracker.com/").href : "https://a2osoul-tracker.com/og.png";
      return Object.assign(el("button", { class: "kakao-btn", type: "button" }, t("lk_kakao")), {
        onclick: async () => {
          ev("act:share.kakao");
          try {
            const K = await kakao();
            K.Share.sendDefault({ objectType: "feed",
              content: { title: txt, description: t("lk_desc"), imageUrl: img, link: { mobileWebUrl: url, webUrl: url } },
              buttons: [{ title: t("lk_kakao_see"), link: { mobileWebUrl: url, webUrl: url } },
                { title: t("lk_cta"), link: { mobileWebUrl: "https://a2osoul-tracker.com/?src=like#play/like", webUrl: "https://a2osoul-tracker.com/?src=like#play/like" } }] });
          } catch (_) { /* SDK 못 받으면 아무것도 안 함 — 다른 공유 버튼 쓰면 됨 */ }
        } });
    }
    function likeOthers(cur) {
      return el("div", { class: "lk-others" }, el("p", { class: "muted small" }, t("lk_others")),
        el("div", { class: "lk-av-grid" }, ...ms.map((m) => Object.assign(el("button", { type: "button", class: "lk-av" + (m.name === cur.name ? " on" : "") }, avatar(m, "avatar"), el("span", {}, m.name)), { onclick: () => openMember(m) }))));
    }
    const start = el("button", { class: "more", type: "button" }, t("lk_start"));
    start.onclick = () => step(0);
    box.append(el("p", { class: "note small" }, t("lk_desc")), start);
  })();

  // ---------- 멤버 맞히기 퀴즈 (입덕 탭) ----------
  // 멤버 사진(members.yml photo·profile_history)이 4명 이상 있으면 사진 퀴즈,
  // 없으면 직캠 장면 퀴즈 (썸네일은 이름 글씨가 있어서 영상 장면 사용, 화질 좋은 것부터 시도)
  const photoQs = data.members.flatMap((m) => [...new Set([m.photo, ...(m.profile_history || []).map((h) => h.photo)])]
    .filter(Boolean).map((src) => ({ member: m.name, photo: src })));
  const photoMode = new Set(photoQs.map((x) => x.member)).size >= 4;
  const quizPool = photoMode ? photoQs : allFancams.filter((v) => v.member).map((v) => ({ member: v.member, video: v }));
  const quizMembers = [...new Set(quizPool.map((x) => x.member))];
  if ($("quiz") && quizPool.length >= 4 && quizMembers.length >= 4) {  // 가이드 '멤버 맞히기 퀴즈'는 뺌(12/16, 놀이터에 퀴즈·누구게) — 칸 없으면 건너뜀
    const ROUND = 10;
    let q = 0, score = 0;
    const best = () => pref.get("quizBest", 0);
    const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
    const showScore = () => { $("quizScore").textContent = t("quiz_score", { q: Math.min(q + 1, ROUND), n: ROUND, s: score, b: best() }); };
    const frameImg = (id, n) => {
      const srcs = [`maxres${n}`, `sd${n}`, `hq${n}`].map((f) => `https://i.ytimg.com/vi/${id}/${f}.jpg`);
      const img = el("img", { class: "quiz-img", src: srcs[0], alt: "" });
      let i = 0;
      const next = () => {
        i += 1;
        if (i < srcs.length) img.src = srcs[i]; else img.closest(".quiz-cell")?.remove();
      };
      img.addEventListener("error", next);
      // 없는 화질은 120x90 회색 기본 이미지로 오는 경우가 있어서 크기로도 확인
      img.addEventListener("load", () => { if (img.naturalWidth <= 120) next(); });
      return el("div", { class: "quiz-cell" }, img);
    };
    let recentQ = [];
    function ask() {
      if (q >= ROUND) return finish();
      showScore();
      const fresh = quizPool.filter((x) => !recentQ.includes(x));
      const item = fresh[Math.floor(Math.random() * fresh.length)] || quizPool[0];
      recentQ = [...recentQ, item].slice(-Math.min(ROUND, quizPool.length - 1));
      const v = item.video || { member: item.member };
      const opts = shuffle([item.member, ...shuffle(quizMembers.filter((n) => n !== item.member)).slice(0, 3)]);
      const frames = item.photo
        ? [el("div", { class: "quiz-cell quiz-photo" }, el("img", { class: "quiz-img", src: item.photo, alt: "" }))]
        : [1, 2, 3].map((n) => frameImg(v.id, n));
      const result = el("div", { class: "quiz-result" });
      const btns = opts.map((n) => {
        const mem = data.members.find((x) => x.name === n);
        const b = el("button", { class: "quiz-opt", type: "button" }, n, mem?.ko ? el("span", { class: "muted" }, ` ${mem.ko}`) : null);
        b.addEventListener("click", () => {
          btns.forEach((x) => { x.disabled = true; });
          const ok = n === item.member;
          if (ok) score++;
          b.classList.add(ok ? "ok" : "no");
          btns[opts.indexOf(item.member)].classList.add("ok");
          const next = el("button", { class: "more", type: "button" }, q + 1 >= ROUND ? t("quiz_done") : t("quiz_next"));
          next.addEventListener("click", () => { q++; ask(); });
          result.replaceChildren(...[el("b", {}, ok ? t("quiz_ok") : t("quiz_no", { name: item.member })),
            item.video ? ext(ytUrl(item.video.id), t("quiz_watch")) : null, next].filter(Boolean));
          showScore();
        });
        return b;
      });
      $("quiz").replaceChildren(el("p", { class: "quiz-q" }, t(item.photo ? "quiz_q_photo" : "quiz_q")), el("div", { class: "quiz-frame" }, ...frames),
        el("div", { class: "quiz-opts" }, ...btns), result);
    }
    function finish() {
      if (score > best()) pref.set("quizBest", score);
      const again = el("button", { class: "more", type: "button" }, t("quiz_again"));
      again.addEventListener("click", () => { q = 0; score = 0; ask(); });
      $("quizScore").textContent = "";
      $("quiz").replaceChildren(el("div", { class: "quiz-end" },
        el("div", { class: "quiz-big" }, `${score} / ${ROUND}`),
        el("div", { class: "muted" }, t("quiz_best", { b: best() })), again));
    }
    const start = el("button", { class: "more", type: "button" }, t("quiz_start"));
    start.addEventListener("click", ask);
    $("quiz").append(el("p", { class: "note small" }, t("quiz_desc")), start);
  } else {
    $("quizSec")?.remove();
  }

  // ---------- 최애 (한눈에 맨 위) ----------

  let bias = pref.get("bias", "");
  const biasEv = (n) => { if (n) ev("act:bias." + String(n).toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 30)); };  // 최애별 기기 수 (기기마다 하루 한 번)
  biasEv(bias);
  let homeRender = () => {};
  let openHomeStyle = () => {};
  let homeFirst = () => {};  // HOME_FIRST_V1
  function renderBias() {
    const m = data.members.find((x) => x.name === bias);
    const sel = el("select", { class: "sel", "aria-label": t("bias_pick") },
      el("option", { value: "" }, t("bias_pick")),
      ...data.members.map((x) => el("option", { value: x.name, ...(x.name === bias ? { selected: "" } : {}) }, x.ko ? `${x.name} · ${x.ko}` : x.name)));
    sel.addEventListener("change", () => setBias(sel.value));
    const head = el("div", { class: "sec-head" }, el("h2", {}, m ? t("bias_title", { name: m.name }) : t("bias_pick")), sel);
    const body = [];
    if (m) {
      const bd = upcomingBirthdays(30).find((b) => b.member === m.name);
      if (bd) body.push(el("div", { class: "bias-bd" }, bd.title));
      const vids = [...m.fancams].slice(0, 4);
      if (vids.length) body.push(el("div", { class: "videos" }, ...vids.map((v) => videoCard(v, tc(v.show) || catLabel(v.category)))));
      else body.push(empty(t("fancam_pending")));
      if ((m.ig_mentions || []).length) body.push(el("div", { class: "ig-feed bias-ig" }, ...m.ig_mentions.slice(0, 2).map((x) => igPost(x, false))));
      const more = el("button", { class: "more", type: "button" }, t("profile_view"));
      more.addEventListener("click", () => openMember(m));
      const [tg, colors] = themeControls();
      body.push(el("div", { class: "bias-foot" }, more, tg), colors);
    } else {
      body.push(el("p", { class: "note small" }, t("bias_desc")));
    }
    $("bias").replaceChildren(head, ...(window.__affCard ? [window.__affCard] : []), ...body);  // 💜 친밀도는 최애 칸 안 (제목 바로 아래)
  }
  // 최애 색 테마 켜기·색 고르기 (최애 카드 · 최애 중심형 한눈에 카드에서 같이 씀)
  function themeControls() {
    const rerenderHome = () => { if (document.body.classList.contains("home-c") && typeof homeRender === "function") homeRender(); };
      const tg = el("label", { class: "bias-theme-tg small" }, el("input", { type: "checkbox", ...(themeOn() ? { checked: "" } : {}) }), ` ${t("bias_theme")}`);
    tg.firstChild.addEventListener("change", (e) => { pref.set("biasTheme", e.target.checked); applyTheme(); renderBias(); rerenderHome(); });
    // 테마 색 고르기: 자주 쓰는 색 + 직접 고르기 (이 브라우저에만 저장)
    const cur = pref.get("biasColor", null);
    const sw = (hex) => {
      const b = el("button", { type: "button", class: `bias-sw${cur === hex ? " on" : ""}`, "aria-label": hex, style: `--c:${hex}` });
      b.addEventListener("click", () => { pref.set("biasColor", hex); pref.set("biasTheme", true); renderBias(); rerenderHome(); applyTheme(); });
      return b;
    };
    const reset = el("button", { type: "button", class: `bias-sw auto${cur === null ? " on" : ""}`, title: t("bias_color_auto") }, "A");
    reset.addEventListener("click", () => { pref.set("biasColor", null); renderBias(); rerenderHome(); applyTheme(); });
    const custom = el("input", { type: "color", class: "bias-pick", "aria-label": t("bias_color_pick"), value: cur || "#9b87f5" });
    custom.addEventListener("input", (e) => { pref.set("biasColor", e.target.value); pref.set("biasTheme", true); applyTheme(); });
    custom.addEventListener("change", () => renderBias());
    const colors = themeOn() ? el("div", { class: "bias-colors" }, el("span", { class: "muted small" }, t("bias_color")), reset, ...PALETTE.slice(0, 10).map(sw),
      el("label", { class: "bias-sw rainbow", title: t("bias_color_pick") }, custom)) : null;
    return [tg, colors];
  }
  // 최애 테마: 멤버별 포인트 색 + 상단에 최애 사진 (끄기 가능)
  // 파스텔 계열 15색 — 멤버 순서대로 기본 색, 사용자가 바꿀 수 있음
  const PALETTE = ["#9b87f5", "#f4a3c0", "#7cc6e8", "#f6b38e", "#86cfae", "#c5a3f0", "#f0c674", "#8fa8f2", "#e88fa7", "#7fd1c7",
    "#d9a6e8", "#a7c97f", "#f29e9e", "#9ec3e6", "#e4b48c"];
  // #hex → 색상·채도 유지하고 밝기만 바꿔서 (검정을 섞으면 탁해져서 HSL로)
  const toHsl = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    const h = !d ? 0 : mx === r ? 60 * (((g - b) / d) % 6) : mx === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
    return [(h + 360) % 360, s * 100, l * 100];
  };
  const hsl = (h, s, l) => `hsl(${Math.round(h)} ${Math.round(s)}% ${Math.round(l)}%)`;
  const lumHsl = (h, s, l) => {  // 상대 휘도 (흰 글씨 대비 확인용)
    s /= 100; l /= 100;
    const f = (n) => { const k = (n + h / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
    return [f(0), f(8), f(4)].map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
  };
  const tints = (hex) => {
    const [h, s0] = toHsl(hex), s = Math.min(85, Math.max(s0, 55));
    let l = 62;
    while (lumHsl(h, s, l) > 0.26 && l > 30) l -= 2;  // 흰 글씨가 읽힐 만큼만 진하게
    return { bg: hsl(h, s, l), text: hsl(h, Math.min(s, 60), Math.min(l, 38)), soft: hsl(h, Math.min(s + 10, 90), 95), deep: hsl(h, 35, 18), light: hsl(h, 75, 78) };
  };

  const themeOn = () => pref.get("biasTheme", true);
  function applyTheme() {
    const m = data.members.find((x) => x.name === bias);
    const root = document.documentElement;
    const badge = $("biasBadge");
    if (!m || !themeOn() || !m.photo) {
      ["--accent", "--accent-bg", "--chip", "--chip-fg"].forEach((k) => root.style.removeProperty(k));
      document.body.classList.remove("bias-theme");
      if (badge) badge.hidden = true;
      return;
    }
    // 멤버별 색: members.yml color(색상 0~360)가 있으면 그것, 없으면 15명 순서대로 색상환을 고르게 나눈 색
    const idx = data.members.indexOf(m);
    // 고른 색(#hex) → 버튼·글씨·옅은 배경 색으로 (밝은 색은 흰 글씨가 보이게 어둡게)
    const mine = pref.get("biasColor", null);
    const base = /^#[0-9a-f]{6}$/i.test(mine || "") ? mine : /^#[0-9a-f]{6}$/i.test(m.color || "") ? m.color : PALETTE[data.members.indexOf(m) % PALETTE.length];
    const pal = tints(base);
    const dark = matchMedia("(prefers-color-scheme: dark)").matches;
    root.style.setProperty("--accent", dark ? pal.light : pal.text);
    root.style.setProperty("--accent-bg", pal.bg);
    root.style.setProperty("--chip", dark ? pal.deep : pal.soft);
    root.style.setProperty("--chip-fg", dark ? pal.light : pal.text);
    document.body.classList.add("bias-theme");
    if (badge) {
      badge.hidden = false;
      badge.replaceChildren(el("img", { src: m.photo, alt: "" }), el("span", {}, `♥ ${m.name}`));
      badge.onclick = () => openMember(m);
    }
  }
  function setBias(name) {
    bias = name;
    pref.set("bias", name);
    biasEv(name);
    window.pushResync && window.pushResync();
    if (name && window.pushNudge) window.pushNudge("bias", data.members.find((x) => x.name === name)?.[LANG === "ko" ? "ko" : "name"] || name);  // 최애 고른 순간
    drawTodayNum();
    renderBias();
    applyTheme();
    homeRender();
  }
  renderBias();
  applyTheme();

  // ---------- 헤더 사진 띠 (15명, 누르면 프로필) ----------
  const withPhoto = data.members.filter((m) => m.photo);
  if (withPhoto.length >= 5) {
    const chip = (m, dup) => {
      const b = el("button", { type: "button", class: "strip-m", ...(dup ? { "aria-hidden": "true", tabindex: "-1" } : {}) },
        el("img", { src: m.photo, alt: "", loading: "lazy" }), el("span", {}, m.name));
      b.addEventListener("click", () => openMember(m));
      return b;
    };
    // 끝없이 흐르게 같은 줄을 두 번 (두 번째는 화면 읽기에서 제외)
    $("stripTrack").append(...withPhoto.map((m) => chip(m, false)), ...withPhoto.map((m) => chip(m, true)));
    $("strip").hidden = false;
    // 멤버 창(직캠·사진·TMI)을 모르는 분이 많아서 — 한 번 열어 보면 사라지는 안내
    if (!pref.get("memHintSeen", false)) $("strip").after(el("div", { class: "strip-hint", id: "memHint" }, `👆 ${t("mem_hint")}`));
  }

  // ---------- 공식 사진 모음 (멤버 탭): 인스타·X 사진 게시물, 멤버 이름이 본문에 있으면 멤버별로 ----------
  const photos = data.photos || [];
  if (photos.length) {
    let who = "", shown = 18;
    const mems = data.members.map((m) => m.name);  // 15명 모두 (사진이 아직 없으면 '없음' 표시)
    const btn = (label, on, fn) => {
      const b = el("button", { type: "button", class: on ? "on" : "", "aria-pressed": String(on) }, label);
      b.addEventListener("click", fn);
      return b;
    };
    const draw = () => {
      const nShow = photos.filter((x) => x.account === "show").length;
      $("photoMem").replaceChildren(btn(t("ev_all"), !who, () => { who = ""; shown = 18; draw(); }),
        nShow ? btn(`📺 ${t("photo_show")} ${nShow}`, who === "@show", () => { who = "@show"; shown = 18; draw(); }) : "",
        ...mems.map((n) => {
          const c = photos.filter((x) => (x.members || []).includes(n)).length;
          return btn(c ? `${n} ${c}` : n, n === who, () => { who = n; shown = 18; draw(); });
        }));
      const list = photos.filter((x) => !who || (who === "@show" ? x.account === "show" : (x.members || []).includes(who)));
      if (!list.length) { $("photoGrid").replaceChildren(empty(t("photos_none"))); $("photoMore").hidden = true; return; }
      // 날짜별 — 그날 첫 사진에 날짜 표시 (줄을 나누면 세로로 너무 길어져서 격자는 그대로)
      const dayFmt = new Intl.DateTimeFormat(LANG === "zh" ? "zh-CN" : LANG, { month: "numeric", day: "numeric", weekday: "short", timeZone: "UTC" });
      const cells = [];
      let day = "";
      for (const x of list.slice(0, shown)) {
        const d = (x.at || "").slice(0, 10);
        const first = d && d !== day;
        if (first) day = d;
        const img = el("img", { src: x.src, alt: x.text || "A2O SOUL", loading: "lazy", decoding: "async", referrerpolicy: "no-referrer" });
        const a = el("a", { href: x.url, target: "_blank", rel: "noopener", title: `${x.at} · ${x.text || ""}` }, img,
          first ? el("span", { class: "ph-date" }, dayFmt.format(new Date(`${d}T00:00:00Z`))) : null,
          el("span", { class: `src src-${x.account}` }, x.account === "show" ? `📺 ${x.by || ""}` : x.account === "x" ? "X" : "IG"));
        img.addEventListener("error", () => a.remove());  // 만료된 주소는 숨김
        cells.push(a);
      }
      $("photoGrid").replaceChildren(...cells);
      $("photoMore").hidden = list.length <= shown;
    };
    $("photoMore").onclick = () => { shown += 18; draw(); };
    draw();
  } else {
    $("photoSec").remove();
  }

  // ---------- 커뮤니티: 질문·정보(익명 가능) / 포카 교환(구글 로그인만, 익명은 안 보임) ----------
  {
    const API = ((data.push || {}).api || "").replace(/\/$/, "");
    const GID = (data.push || {}).google_client_id || "";
    const dev = (() => { let d = pref.get("dev", ""); if (!d) { d = crypto.getRandomValues(new Uint32Array(4)).join("-"); pref.set("dev", d); } return d; })();
    let token = GAUTH.get();
    let me = { login: false, admin: false, banned: 0, boards: ["qna"] };
    let board = "qna", cat = "", before = 0, mem = "", pv = false;
    const CATS = { qna: ["질문", "정보", "후기", "사담"], trade: ["구해요", "드려요", "교환해요"], wish: ["콘텐츠", "굿즈·앨범", "일정·공지", "해외 팬", "기타"] };
    let sort = "new";  // 건의함: 최신순 / 공감순
    const api = async (path, opts = {}) => {
      const r = await fetch(API + path, { ...opts, headers: { "Content-Type": "application/json", "X-Device": dev, ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(opts.headers || {}) } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error === "login" ? t("cm_need_login") : j.error || r.status);
      return j;
    };
    // 익명은 사람 확인(Cloudflare Turnstile) — 필요할 때만 체크박스가 보임
    const TS = (data.push || {}).turnstile_sitekey || "";
    const human = (box) => new Promise((ok, no) => {
      if (me.login || !TS) return ok("");
      const go = () => {
        const slot = el("div", { class: "cm-ts" });
        (box || $("cmBody")).append(slot);
        turnstile.render(slot, { sitekey: TS, appearance: "interaction-only", language: LANG,
          callback: (tok) => { ok(tok); setTimeout(() => slot.remove(), 300); }, "error-callback": () => no(new Error(t("cm_human_fail"))) });
      };
      if (window.turnstile) return go();
      const sc = document.createElement("script");
      sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; sc.onload = go; sc.onerror = () => no(new Error(t("cm_human_fail")));
      document.head.append(sc);
    });
    const post = async (path, body, box) => api(path, { method: "POST", body: JSON.stringify({ ...body, ts: await human(box) }) });
    const ago = (ms) => { const m = (Date.now() - ms) / 6e4; return m < 1 ? t("just_now") : m < 60 ? `${Math.floor(m)}m` : m < 1440 ? t("hours_ago", { n: Math.floor(m / 60) }) : t("days_ago", { n: Math.floor(m / 1440) }); };
    const dlg = $("cmDlg");
    $("cmClose").onclick = () => dlg.close();
    const open = (title, ...nodes) => { $("cmDlgTitle").textContent = title; $("cmBody").replaceChildren(...nodes); if (!dlg.open) dlg.showModal(); };
    const err = (e) => el("p", { class: "cm-err small" }, String(e.message || e));

    // 구글 로그인 (Google Identity Services) — 이메일은 서버에 저장하지 않음
    const login = () => {
      if (!GID) return alertBox(t("cm_login_soon"));
      const go = () => { google.accounts.id.initialize({ client_id: GID, callback: (r) => GAUTH.save(r.credential) }); google.accounts.id.prompt(); };
      if (window.google?.accounts) return go();
      const sc = document.createElement("script"); sc.src = "https://accounts.google.com/gsi/client"; sc.onload = go; document.head.append(sc);
    };
    window.addEventListener("gtoken", (e) => { token = e.detail; refresh(); });
    const alertBox = (msg) => open(t("cm_title"), el("p", {}, msg));
    const logout = () => { token = ""; GAUTH.clear(); board = "qna"; refresh(); };

    const drawHead = () => {
      $("cmAuth").replaceChildren(me.login
        ? el("span", { class: "small" }, me.admin ? "🛡 " : "", t("cm_logged"), " ", Object.assign(el("button", { type: "button", class: "linkbtn" }, t("cm_logout")), { onclick: logout }))
        : Object.assign(el("button", { type: "button", class: "more" }, "G ", t("cm_login")), { onclick: login }));
      $("cmBoards").replaceChildren(...me.boards.map((b) => Object.assign(el("button", { type: "button", class: b === board ? "on" : "" }, t(`cm_b_${b}`)),
        { onclick: () => { board = b; cat = ""; refresh(); } })),
        ...(me.login ? [] : [el("span", { class: "muted small" }, t("cm_more_login"))]));
      $("cmWarn").hidden = board !== "trade" && board !== "wish";
      $("cmWarn").textContent = t(board === "wish" ? "cm_wish_rules" : "cm_trade_warn");
      const memSel = board === "trade" ? el("select", { class: "sel" }, el("option", { value: "" }, t("cm_all_members")), ...data.members.map((m) => el("option", { value: m.name, ...(m.name === mem ? { selected: "" } : {}) }, m.name))) : "";
      if (memSel) memSel.onchange = () => { mem = memSel.value; load(true); };
      $("cmCats").replaceChildren(...["", ...CATS[board]].map((c) => Object.assign(el("button", { type: "button", class: c === cat ? "on" : "" }, c ? tc(c) : t("ev_all")),
        { onclick: () => { cat = c; load(true); drawHead(); } })), memSel,
        ...(board === "wish" ? [el("span", { class: "cm-sep" }, "·"), ...["new", "likes"].map((k) => Object.assign(el("button", { type: "button", class: k === sort ? "on" : "" }, t(k === "new" ? "cm_sort_new" : "cm_sort_like")),
          { onclick: () => { sort = k; load(true); drawHead(); } }))] : []));
    };
    const row = (x) => {
      const li = el("li", { class: `cm-row${x.pinned ? " pin" : ""}${x.hidden ? " hid" : ""}` },
        el("span", { class: "chip" }, x.pinned ? "📌" : tc(x.cat)),
        el("div", { class: "cm-main" }, el("b", {}, x.held ? "⏳ " : "", x.title, x.img ? " 🖼" : "", x.comments ? el("span", { class: "cm-cn" }, ` [${x.comments}]`) : ""),
          el("span", { class: "muted small" }, x.preview ? `${ago(x.at)}${x.member ? ` · ${x.member}` : ""}` : `${x.nick}${x.login ? " ✓" : ""} · ${ago(x.at)}${x.member ? ` · ${x.member}` : ""}`, board === "wish" ? el("span", { class: "cm-like-n" }, ` · 💜 ${x.likes || 0}`) : "")),
        tradeThumbs(x.cards));
      if ((x.cards || []).length) li.classList.add("cm-row-pc");
      li.onclick = () => (x.preview ? needLogin(x) : view(x.id));
      return li;
    };
    async function load(reset) {
      if (reset) { before = 0; $("cmList").replaceChildren(); }
      try {
        const q = new URLSearchParams({ b: board, ...(cat ? { cat } : {}), ...(board === "trade" && mem ? { m: mem } : {}), ...(before ? { before } : {}), ...(board === "wish" && sort === "likes" ? { sort: "likes" } : {}) });
        const j = await api(`/board/list?${q}`);
        $("cmList").append(...(reset ? j.pins : []).map(row), ...j.posts.map(row));
        if (reset && !j.pins.length && !j.posts.length) $("cmList").append(empty(t("cm_empty")));
        before = j.posts.length ? j.posts[j.posts.length - 1].id : before;
        $("cmMore").hidden = j.posts.length < 20 || (board === "wish" && sort === "likes");
      } catch (e) { $("cmList").replaceChildren(err(e)); }
    }
    $("cmMore").onclick = () => load(false);

    // 글 보기 + 댓글
    async function view(id) {
      open("…");
      try {
        const p = await api(`/board/post?id=${id}`);
        history.replaceState(null, "", `#post/${id}`);
        const delBtn = (target) => Object.assign(el("button", { type: "button", class: "linkbtn" }, t("cm_delete")), { onclick: async () => {
          const pw = target.anonPw && !me.admin ? prompt(t("cm_pw")) : "";
          if (pw === null) return;
          try { await post("/board/delete", { ...target.ref, pw }); target.after(); } catch (e) { alert(e.message); }
        } });
        const repBtn = (ref) => Object.assign(el("button", { type: "button", class: "linkbtn" }, t("cm_report")), { onclick: async (ev) => {
          if (!confirm(t("cm_report_q"))) return;
          try { const r = await post("/board/report", ref); ev.target.textContent = r.hidden ? t("cm_reported_hidden") : t("cm_reported"); ev.target.disabled = true; } catch (e) { alert(e.message); }
        } });
        const adminBtns = (ref) => me.admin ? ["pin", "hide", "ban", "unban"].map((a) => Object.assign(el("button", { type: "button", class: "linkbtn" }, `🛡${a}`), { onclick: async () => { await post("/board/admin", { ...ref, action: a }); view(id); } })) : [];
        const comments = el("ol", { class: "cm-comments" }, ...p.comments.map((c) => el("li", { class: c.hidden ? "hid" : "" },
          el("div", { class: "muted small" }, `${c.nick}${c.login ? " ✓" : ""} · ${ago(c.at)}`), el("div", { class: "cm-text" }, c.body),
          el("div", { class: "cm-acts" }, (c.mine || c.anonPw || me.admin) ? delBtn({ ref: { comment: c.id }, anonPw: c.anonPw, after: () => view(id) }) : "", c.mine ? "" : repBtn({ comment: c.id }), ...adminBtns({ id: c.id, comment: 1 })))));
        const nick = el("input", { class: "cm-in", placeholder: t("cm_nick"), maxlength: 16, value: pref.get("cmNick", "") });
        const pw = el("input", { class: "cm-in", type: "password", placeholder: t("cm_pw"), maxlength: 32 });
        const text = el("textarea", { class: "cm-in", rows: 3, placeholder: t("cm_comment_ph"), maxlength: 1000 });
        const msg = el("p", { class: "cm-err small" });
        const send = el("button", { type: "button", class: "install" }, t("cm_send"));
        send.onclick = async () => {
          try { pref.set("cmNick", nick.value); await post("/board/comment", { post: id, body: text.value, nick: nick.value, pw: pw.value }); view(id); load(true); }
          catch (e) { msg.textContent = e.message; }
        };
        open(p.title,
          el("div", { class: "muted small" }, `${tc(p.cat)}${p.member ? ` · ${p.member}` : ""} · ${p.nick}${p.login ? " ✓" : ""} · ${ago(p.at)}${p.edited ? ` · ${t("cm_edited")}` : ""}`),
          (p.cards || []).length ? el("div", { class: "pc-grid cm-cards" }, ...p.cards.map((k) => PC_BY_ID.get(k)).filter(Boolean).map((c, i, l) =>
            pcBtn(c, l, i, el("span", { class: "pc-cap" }, el("b", { class: "pc-who" }, c.member), pcLbl(c.label || tc(c.version)))))) : "",
          p.img ? el("img", { class: "cm-img", src: `${API}/board/img?id=${id}`, alt: "" }) : "",
          el("div", { class: "cm-text cm-body" }, p.body),
          p.held ? el("p", { class: "cm-warn small" }, t("cm_held")) : "",
          p.board === "wish" && !p.held ? (() => { const b = el("button", { type: "button", class: `cm-like${p.liked ? " on" : ""}` }, `💜 ${t("cm_like")} ${p.likes || 0}`);
            b.onclick = async () => { b.disabled = true; try { const r = await api("/board/like", { method: "POST", body: JSON.stringify({ id }) }); b.textContent = `💜 ${t("cm_like")} ${r.likes}`; b.classList.toggle("on", r.liked); load(true); } catch (e) { alert(e.message); } b.disabled = false; };
            return b; })() : "",
          el("div", { class: "cm-acts" }, (p.mine || p.anonPw || me.admin) ? delBtn({ ref: { id }, anonPw: p.anonPw, after: () => { dlg.close(); load(true); } }) : "",
            p.mine ? Object.assign(el("button", { type: "button", class: "linkbtn" }, t("cm_edit")), { onclick: () => form(p) }) : "",
            p.mine ? "" : repBtn({ id }), shareBtn(() => share(`post/${id}`, p.title)), ...adminBtns({ id })),
          el("h3", {}, t("cm_comments", { n: p.comments.length })), comments,
          me.banned ? el("p", { class: "cm-err small" }, t("cm_banned")) :
            el("div", { class: "cm-form" }, me.login ? "" : el("div", { class: "cm-pair" }, nick, pw), text, msg, send));
      } catch (e) {
        if (!me.login) {  // TRADE_PUSH_V1: 알림으로 왔는데 로그인 전 — '없는 글' 대신 미리보기 + 로그인
          const x = await api("/board/list?b=trade").then((r) => (r.posts || []).find((p) => p.id === Number(id))).catch(() => null);
          if (x) return needLogin(x);
        }
        open(t("cm_title"), err(e));
      }
    }

    // 글쓰기·수정
    // 로그인 안 한 사람이 포카 교환 글을 누르거나 쓰려 할 때
    const needLogin = (x) => open(t("cm_b_trade"), x ? el("b", {}, x.title) : "", x ? tradeThumbs(x.cards, 12) || "" : "",
      el("p", {}, t("cm_trade_login")), Object.assign(el("button", { type: "button", class: "install" }, "G ", t("cm_login")), { onclick: () => { dlg.close(); login(); } }));
    function form(edit, preset = {}) {
      if (me.banned) return alertBox(t("cm_banned"));
      if (board === "trade" && !me.login) return needLogin(null);
      let cards = [...(preset.cards || [])];
      const title = el("input", { class: "cm-in", placeholder: t("cm_t_ph"), maxlength: 80, value: edit?.title || "" });
      const text = el("textarea", { class: "cm-in", rows: 8, placeholder: t(board === "trade" ? "cm_b_ph_trade" : board === "wish" ? "cm_b_ph_wish" : "cm_b_ph"), maxlength: 3000 }, edit?.body || "");
      const catSel = el("select", { class: "sel" }, ...CATS[board].map((c) => el("option", { value: c, ...(c === preset.cat ? { selected: "" } : {}) }, tc(c))));
      const pMems = [...new Set(cards.map((k) => PC_BY_ID.get(k)?.member).filter(Boolean))];
      const memSel = el("select", { class: "sel" }, el("option", { value: "" }, t("cm_member")), ...data.members.map((m) => el("option", { value: m.name, ...(pMems.length === 1 && m.name === pMems[0] ? { selected: "" } : {}) }, m.name)));
      // 고른 카드 → 제목 자동 (예: [구해요] MOON 앨범 CARABINER Ver. 외 2장) — 고쳐 써도 됨
      if (!edit && cards.length && !title.value) {
        const c0 = PC_BY_ID.get(cards[0]);
        if (c0) title.value = `[${tc(preset.cat || CATS.trade[0])}] ${c0.member} ${tc(c0.version)} ${c0.label}${cards.length > 1 ? ` ${t("pc_trade_etc", { n: cards.length - 1 })}` : ""}`.slice(0, 80);
      }
      const cardBox = el("div", { class: "pc-grid cm-cards" });
      const drawCards = () => cardBox.replaceChildren(...cards.map((k) => PC_BY_ID.get(k)).filter(Boolean).map((c) => {
        const x = el("button", { type: "button", class: "cm-card-x", "aria-label": "✕" }, "✕");
        x.onclick = () => { cards = cards.filter((k) => k !== PCM.id(c)); drawCards(); };
        return el("div", { class: "pc cm-card" }, el("img", { src: c.src, alt: "" }), el("span", { class: "pc-cap" }, el("b", { class: "pc-who" }, c.member)), x);
      }));
      drawCards();
      const nick = el("input", { class: "cm-in", placeholder: t("cm_nick"), maxlength: 16, value: pref.get("cmNick", "") });
      const pw = el("input", { class: "cm-in", type: "password", placeholder: t("cm_pw"), maxlength: 32 });
      let image = "";
      const file = el("input", { type: "file", accept: "image/*" });
      file.onchange = () => {  // 긴 변 1080px JPEG로 줄여서
        const f = file.files[0]; if (!f) return;
        const img = new Image();
        img.onload = () => { const k = Math.min(1, 1080 / Math.max(img.width, img.height)); const c = document.createElement("canvas");
          c.width = img.width * k; c.height = img.height * k; c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); image = c.toDataURL("image/jpeg", 0.82); };
        img.src = URL.createObjectURL(f);
      };
      const msg = el("p", { class: "cm-err small" });
      const send = el("button", { type: "button", class: "install" }, edit ? t("cm_save") : t("cm_send"));
      send.onclick = async () => {
        send.disabled = true;
        try {
          pref.set("cmNick", nick.value);
          if (edit) { await post("/board/edit", { id: edit.id, title: title.value, body: text.value }); view(edit.id); }
          else { const r = await post("/board/write", { board, cat: catSel.value, member: memSel.value, title: title.value, body: text.value, nick: nick.value, pw: pw.value, image, cards }); TRD.sel.clear(); TRD.on = false; $("pcSec")?.classList.remove("pc-trading"); TRD.fns.forEach((f) => f()); view(r.id); }
          load(true);
        } catch (e) { msg.textContent = e.message; }
        send.disabled = false;
      };
      open(edit ? t("cm_edit") : `${t(`cm_b_${board}`)} · ${t("cm_write")}`,
        edit ? "" : el("div", { class: "cm-pair" }, catSel, memSel), !edit && board === "trade" ? cardBox : "",
        !edit && board === "trade" ? el("p", { class: "muted small" }, t("cm_cards_tip")) : "", title, text,
        !edit && me.login ? el("label", { class: "small cm-file" }, "🖼 ", t("cm_photo"), " ", file) : "",
        !edit && !me.login ? el("div", { class: "cm-pair" }, nick, pw) : "",
        !me.login ? el("p", { class: "muted small" }, t("cm_anon_note")) : "",
        board === "trade" ? el("p", { class: "cm-warn small" }, t("cm_trade_warn")) : board === "wish" ? el("p", { class: "cm-warn small" }, t("cm_wish_rules")) : "",
        msg, send);
    }
    $("cmWrite").onclick = () => form(null);
    // 다른 칸(포카·멤버 창)에서 포카 교환 게시판 열기: 글 보기(id) 또는 고른 카드로 글쓰기(preset)
    window.__cmOpen = async (b, id, preset) => {
      if (location.hash !== "#community") location.hash = "community";
      if (!started) { started = true; await refresh(); }
      if (board !== b && me.boards.includes(b)) { board = b; cat = ""; mem = ""; drawHead(); load(true); }
      if (id) return me.login || b !== "trade" ? view(id) : needLogin(null);
      if (preset) return form(null, preset);
    };

    async function refresh() {
      if (!API) return;
      try { me = await api("/board/me"); } catch (e) { me = { login: false, admin: false, banned: 0, boards: ["qna"] }; if (token) { token = ""; } }
      if (me.admin) { try { localStorage.setItem("no_stat", "1"); } catch (_) { /* 무시 */ } }  // 운영자 기기는 기기 수·시간대 통계에서 뺌
      me.boards = me.boards.filter((b) => b !== "wish" || me.admin);  // 팬 건의함: 전달 경로 정할 때까지 운영자만 보임
      if (!me.login && !me.boards.includes("trade")) me.boards.splice(1, 0, "trade");  // 포카 교환은 로그인 안 해도 미리보기(제목·카드)
      if (!me.boards.includes(board)) board = "qna";
      drawHead(); load(true);
    }
    let started = false;
    const start = () => { if (!started && (location.hash.startsWith("#community") || location.hash.startsWith("#post/"))) { started = true; refresh(); } };
    window.addEventListener("hashchange", start);
    start();
    const r0 = route();
    if (r0[0] === "post" && r0[1]) setTimeout(() => view(Number(r0[1])), 300);
  }

  // ---------- 한눈에 화면 스타일: A 정리형 · B 매거진형 · C 최애 중심형 (이 브라우저에만 저장) ----------
  {
    const box = $("homeStyle");
    const api = ((data.push || {}).api || "").replace(/\/$/, "");
    // 어떤 스타일을 많이 고르는지 세기만 함 (누가 골랐는지는 안 보냄)
    const count = (s) => { if (api) fetch(`${api}/style`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ s }) }).catch(() => {}); };
    const hqThumb = (id) => `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`;
    const goStream = () => { location.hash = "cheer"; setTimeout(() => $("streamSec")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80); };

    const chooser = (cur) => {
      const opt = (s, ico) => {
        const b = el("button", { type: "button", class: `hs-opt${cur === s ? " on" : ""}` },
          el("span", { class: "hs-ico" }, ico), el("b", {}, t(`hs_${s}`)), el("small", {}, t(`hs_${s}_d`)));
        b.onclick = () => { if (cur !== s) count(s); pref.set("homeStyle", s); pref.set("hsPicked", true); render(); window.scrollTo({ top: 0 }); };
        return b;
      };
      const x = el("button", { type: "button", class: "hs-x", "aria-label": "✕" }, "✕");
      x.onclick = () => { pref.set("hsPicked", true); render(); };
      return el("section", { class: "card hs-pick" },
        el("div", { class: "sec-head" }, el("h2", {}, t("hs_title")), x),
        el("p", { class: "muted small" }, t("hs_desc")),
        el("div", { class: "hs-opts" }, opt("a", "🗂"), opt("b", "📰"), opt("c", "💜")));
    };

    // A 정리형: 오늘 할 일 목록
    const todo = () => {
      const now = Date.now(), rows = [];
      // 왼쪽 체크박스 = 오늘 했어요 (응원 탭 '오늘 할 일'과 같은 체크) — 한 건 흐리게
      const row = (ico, title, sub, href, hot, fn, k) => {
        const a = el("a", { class: "td-a", href, ...(/^https?:/.test(href) ? { target: "_blank", rel: "noopener" } : {}) },
          el("span", { class: "td-ico" }, ico), el("span", { class: "td-tx" }, el("b", {}, title), sub ? el("small", {}, sub) : null), el("span", { class: "td-go" }, "›"));
        if (fn) a.onclick = (e) => { e.preventDefault(); fn(); };
        const key = k || `home:${title}`;
        const cb = el("input", { type: "checkbox", class: "td-cb", "aria-label": title, "data-todo-k": key });
        const box = el("div", { class: `td-row${hot ? " hot" : ""}` }, cb, a);
        const sync = () => { cb.checked = !!todoDone()[key]; box.classList.toggle("done", cb.checked); };
        cb.addEventListener("change", () => { todoMark(key, cb.checked); sync(); });
        sync();
        box._sync = sync;
        rows.push(box);
      };
      votes.filter((v) => now >= kstDate(v.start)).sort((a, b) => kstDate(a.end) - kstDate(b.end)).filter((v, i, l) => i < 3 || v.end === l[2].end)  // 3개까지, 마감이 같은 투표는 다 보여 주기
        .forEach((v) => row("🗳", [tc(v.show), tc(v.title)].filter(Boolean).join(" · "), [appOnly(v.app || ""), t("vote_left", { t: duration(kstDate(v.end) - now) })].filter(Boolean).join(" · "), voteHref(v) || "#vote", kstDate(v.end) - now < 24 * 3600000, null, `vote:${v.title}|${v.app || ""}`));
      (data.events || []).filter((e) => e.type === "음방" && e.date === todayKst)
        .forEach((e) => { const l = liveFor(e.title); row("📺", tc(e.title), [e.time, l ? l.label : ""].filter(Boolean).join(" · "), l?.url || "#cheer"); });
      const bm = data.members.find((x) => x.name === bias);
      const bd = bm && upcomingBirthdays(7).find((b) => b.member === bm.name);
      if (bd) row("🎂", bd.title, "", `#member/${encodeURIComponent(bm.name)}`);
      const nf = allFancams.filter((v) => isNew(v) && !seen.has(v.id)).length;
      if (nf) row("🎥", t("hs_todo_cams", { n: nf }), "", "#fancams");
      if ((data.stream_playlist?.tracks || []).length) row("🎧", t("streaming"), t("hs_todo_stream"), "#cheer", false, goStream, "stream");
      return el("section", { class: "card hs-todo", id: "homeTodo" },  // id가 있어야 제목 눌러 접기(fold) 됨
        el("div", { class: "sec-head" }, el("h2", {}, t("hs_todo")), el("a", { class: "more", href: "#cheer" }, t("vote_more"))),
        rows.length ? el("div", { class: "td-list" }, ...rows) : empty(t("hs_todo_none")));
    };

    // B 매거진형: 최근 무대 크게 + 그 무대 직캠 줄 + 최신 MV
    const magazine = () => {
      const ep = (data.episodes || []).find((e) => e.videos.some((v) => v.category === "fancam" && v.member)) || (data.episodes || [])[0];
      const out = [];
      if (ep) {
        const cams = ep.videos.filter((v) => v.category === "fancam" && v.member);
        const lead = ep.videos.find((v) => v.category !== "fancam" && !v.short && v.series !== "비하인드") || ep.videos.find((v) => v.category !== "fancam") || ep.videos[0];
        out.push(el("a", { class: "mg-hero", href: ytUrl(lead.id), target: "_blank", rel: "noopener" },
          el("img", { src: hqThumb(lead.id), alt: "", loading: "lazy" }),
          el("div", { class: "mg-cap" }, el("span", { class: "mg-kick" }, `${tc(ep.show)} · ${ep.date.slice(5).replace("-", ".")}`),
            el("b", {}, lead.title), el("small", {}, t("views", { v: fmt(lead.views) })))));
        if (cams.length) out.push(el("div", { class: "mg-sub" }, el("b", {}, t("hs_mg_cams")), el("a", { class: "more", href: `#ep/${ep.date}/${encodeURIComponent(ep.show)}` }, t("hs_mg_all"))),
          el("div", { class: "mg-row" }, ...cams.map((v) => el("a", { class: "mg-cam", href: ytUrl(v.id), target: "_blank", rel: "noopener" },
            el("img", { src: thumbUrl(v.id), alt: "", loading: "lazy" }), el("span", {}, v.member)))));
      }
      if (mvs[0]) out.push(el("div", { class: "mg-sub" }, el("b", {}, t("hs_mg_mv")), el("a", { class: "more", href: "#mv" }, `${t("tab.mv")} ›`)),
        el("a", { class: "mg-mv", href: ytUrl(mvs[0].id), target: "_blank", rel: "noopener" },
          el("img", { src: thumbUrl(mvs[0].id), alt: "", loading: "lazy" }),
          el("span", {}, el("b", {}, mvs[0].title), el("small", {}, t("views", { v: fmt(mvs[0].views) }), " ", deltaSpan(mvs[0].delta)))));
      return el("section", { class: "card hs-mag" }, ...out);
    };

    // C 최애 중심형: 최애 프로필이 맨 위 (없으면 먼저 고르기)
    const biasHome = () => {
      const m = data.members.find((x) => x.name === bias);
      if (!m) {
        return el("section", { class: "card hs-bias-pick" }, el("h2", {}, t("hs_c_pick")), el("p", { class: "muted small" }, t("bias_desc")),
          el("div", { class: "hb-grid" }, ...data.members.map((x) => {
            const b = el("button", { type: "button", class: "hb-m" }, x.photo ? el("img", { src: x.photo, alt: "", loading: "lazy" }) : el("span", { class: "hb-ph" }, x.name[0]), el("span", {}, x.name));
            b.onclick = () => setBias(x.name);
            return b;
          })), window.__affCard || null);
      }
      const bd = upcomingBirthdays(60).find((b) => b.member === m.name);
      const sel = el("select", { class: "sel", "aria-label": t("bias_pick") },
        ...data.members.map((x) => el("option", { value: x.name, ...(x.name === bias ? { selected: "" } : {}) }, x.ko ? `${x.name} · ${x.ko}` : x.name)));
      sel.onchange = () => setBias(sel.value);
      const prof = el("button", { type: "button", class: "more" }, t("profile_view"));
      prof.onclick = () => openMember(m);
      const stat = (v, l) => el("div", { class: "hc-st" }, el("b", {}, v), el("small", {}, l));
      const cams = (m.fancams || []).slice(0, 6);
      return el("section", { class: "card hs-bias" },
        el("div", { class: "hc-top" },
          m.photo ? el("img", { class: "hc-ph", src: m.photo, alt: "" }) : null,
          el("div", { class: "hc-id" }, el("small", { class: "muted" }, t("hs_c_my")), el("h2", {}, m.name),
            el("div", { class: "muted small" }, [m.ko, tc(m.position)].filter(Boolean).join(" · ")),
            bd ? el("span", { class: "chip hc-bd" }, bd.title) : null),
          sel),
        el("div", { class: "hc-stats" }, stat(fmt(m.fancam_count), t("hs_c_cams")), stat(kr(m.fancam_views), t("hs_c_views")), stat(m.fancam_delta ? `+${kr(m.fancam_delta)}` : "–", t("hs_c_today"))),
        window.__affCard || null,  // 💜 친밀도 (최애 중심형에선 #bias가 숨겨지니 이 카드 안으로)
        cams.length ? el("div", { class: "mg-row" }, ...cams.map((v) => el("a", { class: "mg-cam", href: ytUrl(v.id), target: "_blank", rel: "noopener" },
          el("img", { src: thumbUrl(v.id), alt: "", loading: "lazy" }), el("span", {}, tc(v.show) || when(v.published_at))))) : empty(t("fancam_pending")),
        ...(() => { const [tg, colors] = themeControls(); return [el("div", { class: "hc-foot" }, tg, prof), colors]; })());  // 최애 색 테마도 이 카드 안에
    };

    const render = () => {
      const s = ["a", "b", "c"].includes(pref.get("homeStyle", "")) ? pref.get("homeStyle", "") : "a";
      document.body.classList.remove("home-a", "home-b", "home-c");
      document.body.classList.add(`home-${s}`);
      document.body.classList.toggle("has-bias", data.members.some((x) => x.name === bias));
      // PC: 탭 줄 오른쪽 끝에 '화면 스타일' 버튼 (따로 줄 차지 안 하게)
      let sw = $("hsTabBtn");
      if (!sw) { sw = el("button", { type: "button", class: "hs-switch", id: "hsTabBtn" }); sw.onclick = () => openHomeStyle(); $("tabs").append(sw); }
      sw.textContent = `🎨 ${t("hs_title")} · ${t(`hs_${s}`)}`;
      sw.hidden = !pref.get("hsPicked", false);
      box.replaceChildren(...[pref.get("hsPicked", false) ? null : chooser(pref.get("homeStyle", "")),
        s === "a" ? todo() : s === "b" ? magazine() : biasHome()].filter(Boolean));
    };
    homeRender = render;
    openHomeStyle = () => { pref.set("hsPicked", false); location.hash = "overview"; render(); window.scrollTo({ top: 0 }); };
    render();
    $("hsFoot").textContent = `🎨 ${t("hs_title")}`;
    $("hsFoot").onclick = () => openHomeStyle();
  }

  // ---------- 운영 후원 (개인 운영 · 운영비 공개) ----------
  const openDonate = () => {
    const d = data.donate || {};
    $("donateTitle").textContent = `☕ ${t("donate_title")}`;
    const rows = (d.costs || []).map((c) => el("li", {}, el("span", {}, tc(c.name)), el("b", {}, c.amount)));
    $("donateBody").replaceChildren(
      el("p", {}, t("donate_lead")),
      rows.length ? el("div", { class: "donate-cost" }, el("div", { class: "muted small" }, t("donate_cost", { m: tc(d.month || "") })), el("ul", {}, ...rows)) : null,
      // 국내(투네이션 등)·해외(Ko-fi 등) 둘 다 — 한국어 화면은 국내 먼저, 그 외 언어는 해외 먼저
      ...(d.links || []).slice().sort((a, b) => ((a.region === "kr") === (LANG === "ko") ? -1 : 1) - ((b.region === "kr") === (LANG === "ko") ? -1 : 1))
        .map((x) => el("a", { class: `donate-btn${(x.region === "kr") === (LANG === "ko") ? "" : " sub"}`, href: x.url, target: "_blank", rel: "noopener" },
          `${x.region === "kr" ? "🇰🇷" : "🌏"} ${t("donate_btn", { site: LANG === "ko" ? x.site : x.site_en || x.site })}`, el("small", {}, x.note ? tc(x.note) : t(x.region === "kr" ? "donate_kr" : "donate_global")))),
      el("p", { class: "muted small" }, t("donate_note")));
    $("donateDlg").showModal();
  };
  $("donateFoot").textContent = `☕ ${t("donate_title")}`;
  $("donateFoot").onclick = openDonate;
  if (IS_APP) $("donateFoot").style.display = "none";  // 앱(iOS·Android)에선 외부 후원 링크 숨김 — 인앱 후원은 결제 계약 승인 뒤
  $("donateClose").onclick = () => $("donateDlg").close();
  $("donateDlg").onclick = (e) => { if (e.target === $("donateDlg")) $("donateDlg").close(); };

  // ---------- 휴대폰 하단 탭바: 더보기 시트 ----------
  {
    const more = $("moreDlg");
    const go = (h) => { more.close(); location.hash = h; window.scrollTo({ top: 0 }); };
    const item = (ico, label, fn) => { const b = el("button", { type: "button", class: "more-item" }, el("span", { class: "mi-ico" }, ico), el("span", {}, label)); b.onclick = fn; return b; };
    // 설정 줄: 아이콘 · 이름 · (오른쪽 값) ›
    const row = (ico, label, fn, val) => { const b = el("button", { type: "button", class: "more-row" }, el("span", { class: "mi-ico" }, ico), el("span", { class: "mr-l" }, label), val ? el("span", { class: "mr-v" }, val) : null, el("span", { class: "mr-go", "aria-hidden": "true" }, "›")); b.onclick = fn; return b; };
    const fresh = $("noticeTab").querySelector(".tab-dot"), freshNow = () => $("noticeTab").querySelector(".tab-dot");
    const langs = () => $("moreList").replaceChildren(el("div", { class: "more-rows" }, ...LANGS.map((l) => row(l === LANG ? "✓" : "", window.I18N[l].lang, () => {
      try { localStorage.setItem("lang", l); } catch (_) { /* 무시 */ }
      location.reload();
    }))));
    // ☁️ 기록 동기화 (sync.js) — 구글 로그인 + 켜기. 켠 기기끼리 친밀도·체크·설정을 맞춤. 앱은 앱 안 구글 로그인이 들어간 빌드에서만 보임
    const syncPanel = () => {
      const S = window.SYNC, msg = el("p", { class: "muted small", role: "status" });
      const when = () => (S.last() ? t("sync_last", { t: new Date(S.last()).toLocaleString(LANG, { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) }) : "");
      const back = el("button", { type: "button", class: "more-row" }, el("span", { class: "mi-ico" }, "‹"), el("span", { class: "mr-l" }, t("more_back")));
      back.onclick = home;
      const body = [];
      const run = async (fn) => {
        msg.textContent = t("sync_ing");
        try { const ch = await fn(); msg.textContent = t("sync_done"); if (ch) setTimeout(() => location.reload(), 700); else syncPanel(); }
        catch (_) { msg.textContent = t("sync_fail"); }
      };
      if (!S.on() || !GAUTH.get()) {
        const IOSAPP = IS_APP && window.Capacitor.getPlatform?.() === "ios";  // iOS 앱은 Apple 로그인도 있어서 구글만 말하지 않음
        const go = el("button", { type: "button", class: "install" }, GAUTH.get() ? t("sync_on") : t(IOSAPP ? "sync_login_any" : "sync_login"));
        go.onclick = () => {
          if (GAUTH.get()) return run(() => S.enable());
          const back2 = () => { more.showModal(); syncPanel(); };
          const once = () => { window.removeEventListener("gtoken", once); S.enable().then((ch) => (ch ? location.reload() : back2())).catch(back2); };
          window.addEventListener("gtoken", once);
          more.close();  // 구글 로그인 창이 메뉴 뒤에 깔리지 않게
          gLogin();
        };
        body.push(el("p", {}, t(IOSAPP ? "sync_desc_any" : "sync_desc")), el("p", { class: "muted small" }, t("sync_what")), go);
      } else {
        const now = el("button", { type: "button", class: "install" }, t("sync_now"));
        now.onclick = () => run(() => S.sync());
        const off = el("button", { type: "button", class: "more" }, t("sync_off"));
        let armed = false;
        off.onclick = async () => {
          if (!armed) { armed = true; msg.textContent = t("sync_off_q"); return; }
          await S.disable(true); syncPanel();
        };
        body.push(el("p", {}, `✅ ${t("sync_is_on")}`), el("p", { class: "muted small" }, when()), el("div", { class: "push-actions" }, now, off));
      }
      $("moreList").replaceChildren(el("div", { class: "more-rows" }, back), el("h3", { class: "more-h" }, `☁️ ${t("sync_title")}`),
        el("div", { class: "sync-box" }, ...body, msg));
    };
    // 메뉴(아래 탭바에 없는 화면) 3칸 + 설정·기타 줄 목록
    const noticeItem = () => { const b = item("📢", t("tab.notice"), () => go("notice")), d = freshNow(); if (d) b.append(d.cloneNode(true)); return b; };  // 더보기 숫자가 어디서 온 건지
    // 📌 한눈에에서 먼저 볼 것 (HOME_FIRST_V1)
    const FIRST = { "": tc("기본 순서"), sched: tc("다가오는 일정"), bias: tc("내 최애"), video: tc("최신 영상") };
    const firstNow = () => (FIRST[pref.get("homeFirst", "")] ? pref.get("homeFirst", "") : "");
    const firsts = () => $("moreList").replaceChildren(el("h3", { class: "more-h" }, `📌 ${tc("첫 화면에서 먼저 볼 것")}`),
      el("div", { class: "more-rows" }, ...Object.entries(FIRST).map(([k, v]) => row(k === firstNow() ? "✓" : "", v, () => { pref.set("homeFirst", k); homeFirst(); home(); go("overview"); }))));
    const home = () => $("moreList").replaceChildren(
      el("h3", { class: "more-h" }, t("more_h_menu")),
      el("div", { class: "more-grid" },
        noticeItem(),
        item("🔰", t("tab.guide"), () => go("guide")),
        item("🎮", t("tab.play"), () => go("play")),
        item("🆕", t("tab.news"), () => go("news"))),  // 투표·콜라보(응원 탭)·MV(영상 탭)는 아래 탭에 있어서 뺌
      el("h3", { class: "more-h" }, t("more_h_set")),
      el("div", { class: "more-rows" },
        row("🔔", t("push_btn"), () => { more.close(); $("pushBtn").click(); }),
        row("📅", t("calendar"), () => { go("notice"); setTimeout(() => $("calendarSec")?.scrollIntoView({ behavior: "smooth" }), 80); }),
        row("🎨", t("hs_title"), () => { more.close(); openHomeStyle(); }),
        row("📌", tc("첫 화면에서 먼저 볼 것"), firsts, FIRST[firstNow()]),
        row("🌐", t("more_lang"), langs, window.I18N[LANG].lang),
        ...(window.SYNC && (!IS_APP || window.Capacitor?.Plugins?.SocialLogin) && (data.push || {}).google_client_id ? [row("☁️", t("sync_title"), syncPanel, window.SYNC.on() && GAUTH.get() ? "ON" : "")] : []),
        ...(!$("installBtn").hidden ? [row("📱", t("install"), () => { more.close(); $("installBtn").click(); })] : []),
        ...(IS_APP ? [] : [row("☕", t("donate_title"), () => { more.close(); openDonate(); })])));  // 앱에선 외부 결제 후원 링크 금지(스토어 정책) → 숨김
    home();
    more.addEventListener("close", home);  // 언어·동기화 화면에서 닫으면 다음엔 처음 목록
    if (fresh) $("tabMore").append(el("span", { class: "tab-dot" }, fresh.textContent));
    $("tabMore").onclick = (e) => { e.preventDefault(); more.showModal(); };
    $("moreClose").onclick = () => more.close();
    more.onclick = (e) => { if (e.target === more) more.close(); };
  }

  // ---------- 사이트 사용법: 입덕 탭 섹션 + 첫 방문 안내 + 하단 버튼 ----------
  const tourItems = (dlg) => (t("tour_items") || []).map(([ico, title, desc, tab]) => {
    const body = [el("span", { class: "tour-ico", "aria-hidden": "true" }, ico), el("b", {}, title), el("span", {}, desc),
      tab ? el("span", { class: "go" }, t("tour_go")) : null];
    if (!tab) return el("li", {}, el("div", { class: "tour-item" }, ...body));
    const a = el("a", { class: "tour-item", href: `#${tab}` }, ...body);
    a.addEventListener("click", () => { if (dlg) dlg.close(); setTimeout(() => window.scrollTo({ top: 0 }), 0); });
    return el("li", {}, a);
  });
  // 맨 위 3단계 요약 (최애 → 알림 → 홈 화면)
  const tourSteps = () => el("div", { class: "tour-steps" }, ...(t("tour_steps") || []).map((x, i) => el("div", {}, el("b", {}, String(i + 1)), el("span", {}, x))));
  $("tourList").replaceChildren(...tourItems(null));
  $("tourList").before(tourSteps());
  const tourDlg = $("tourDlg");
  $("tourDlgList").before(tourSteps());
  const openTour = () => { $("tourDlgList").replaceChildren(...tourItems(tourDlg)); tourDlg.showModal(); };
  const hideTip = () => { $("tourTip").hidden = true; pref.set("tourSeen", true); };
  $("tourClose").onclick = () => tourDlg.close();
  $("tourNever").onclick = () => { hideTip(); tourDlg.close(); };
  tourDlg.addEventListener("click", (e) => { if (e.target === tourDlg) tourDlg.close(); });
  $("tourOpen").onclick = openTour;
  $("tourX").onclick = hideTip;
  $("tourFoot").onclick = openTour;
  if (!pref.get("tourSeen", false)) $("tourTip").hidden = false;

  // 탭 안 작은 메뉴 (응원·영상) — 누른 묶음의 칸만 보여 줌 (세로로 너무 길어서). 마지막으로 본 묶음은 기기에 기억
  const SUBNAV = {
    cheer: [["sg_todo", ["todoSec", "votesSec", "voteHowtoSec", "showSchedSec", "prerecSec"]], ["sg_now", ["chartsSec", "pressSec", "rulesSec"]], ["sg_stream", ["streamSec", "shopHome"]],
            ["sg_guide", ["howtoSec", "radioSec", "fanchantSec"]], ["sg_event", ["concertSec", "supportsSec", "collabSec"]]],
    videos: [["sg_mv", ["mvSec", "mvChartSec"]], ["sg_stage", ["episodesSec"]], ["sg_cam", ["fancamSec", "cmpSec"]],
             ["sg_social", ["reelsSec", "mediaPostsSec"]], ["sg_all", ["allVideosSec", "archiveSec"]]],
  };
  const SG_ICO = { sg_todo: "✅", sg_now: "📊", sg_stream: "🎧", sg_guide: "📣", sg_event: "🎉", sg_mv: "🎬", sg_stage: "📺", sg_cam: "🎥", sg_social: "📱", sg_all: "🗂" };
  const subOf = {};  // 칸 id → [탭, 묶음 번호]
  const subPick = {};
  for (const [tab, groups] of Object.entries(SUBNAV)) {
    const first = document.querySelector(`[data-tab="${tab}"]`);
    if (!first) continue;
    const nav = el("nav", { class: "subnav", "aria-label": "menu" });
    const btns = groups.map(([k, ids], i) => {
      ids.forEach((id) => { subOf[id] = [tab, i]; });
      const b = el("button", { type: "button" }, el("span", { class: "sg-ico", "aria-hidden": "true" }, SG_ICO[k] || ""), el("span", {}, t(k)));
      b.addEventListener("click", () => { subPick[tab](i); pref.set(`sg:${tab}`, i); });
      return b;
    });
    nav.append(...btns);
    first.prepend(nav);
    subPick[tab] = (i) => {
      groups.forEach(([, ids], j) => ids.forEach((id) => $(id)?.classList.toggle("sg-off", j !== i)));
      btns.forEach((b, j) => { b.classList.toggle("on", j === i); b.setAttribute("aria-pressed", String(j === i)); });
    };
    // 내용이 하나도 없는 묶음은 버튼 숨김
    groups.forEach(([, ids], j) => { btns[j].hidden = !ids.some((id) => $(id) && !$(id).hidden); });
    let start = pref.get(`sg:${tab}`, 0);
    if (!(start < groups.length) || btns[start].hidden) start = btns.findIndex((b) => !b.hidden);
    subPick[tab](Math.max(0, start));
  }

  // 섹션 접기·펴기 — 제목(h2)을 누르면 접힘, 기기에 기억 (fold:섹션id)
  {
    const initFold = () => document.querySelectorAll("[data-tab] section.card").forEach((sec) => {
      if (sec.dataset.fold) return;
      const h = sec.querySelector(":scope > h2, :scope > .sec-head > h2");
      if (!h) return;
      const key = sec.id || h.dataset.i18n || h.querySelector("[data-i18n]")?.dataset.i18n || h.id;
      if (!key) return;
      sec.dataset.fold = key;
      (h.closest(".sec-head") || h).classList.add("fold-head");
      h.classList.add("fold-h"); h.tabIndex = 0; h.setAttribute("role", "button");
      const set = (c) => { sec.classList.toggle("folded", c); h.setAttribute("aria-expanded", String(!c)); };
      set(pref.get(`fold:${key}`, sec.dataset.foldDefault === "1"));  // data-fold-default="1" = 처음엔 접힘
      const toggle = (e) => { if (e.target.closest("a, button, select, input")) return; const c = !sec.classList.contains("folded"); set(c); pref.set(`fold:${key}`, c); };
      h.addEventListener("click", toggle);
      h.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(e); } });
    });
    initFold();
    // 메뉴·바로가기로 접힌 섹션(또는 그 안)으로 이동하면 자동으로 펼침
    const siv = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (...a) {
      const off = this.closest?.(".sg-off");  // 다른 묶음에 있는 칸이면 그 묶음으로 바꿔서
      if (off && subOf[off.id]) { const [tab, i] = subOf[off.id]; subPick[tab](i); pref.set(`sg:${tab}`, i); }
      const sec = this.closest?.("section.card.folded");
      if (sec) { sec.classList.remove("folded"); sec.querySelector(".fold-h")?.setAttribute("aria-expanded", "true"); pref.set(`fold:${sec.dataset.fold}`, false); }
      return siv.apply(this, a);
    };
    if ($("homeStyle")) new MutationObserver(initFold).observe($("homeStyle"), { childList: true, subtree: true });
  }

  // 한눈에 맨 위 안내(설문·사용법·가이드·화면 스타일·먹지찬)는 홈에 펼치지 않고 '📣 안내 n개' 한 줄 → 눌러서 창으로
  {
    const dlg = $("tipsDlg"), box = $("tipsBox"), btn = $("tipsBtn");
    const items = [$("surveyHero"), $("tourTip"), $("menuHero")].filter(Boolean);  // 가이드는 홈 바로가기 칩으로 옮김
    box.append(...items);  // 원래 요소를 그대로 옮김 (✕·링크 동작 유지)
    const grabStyle = () => { if (pref.get("hsPicked", false)) box.querySelector(".hs-pick")?.remove(); const hs = document.querySelector("#homeStyle .hs-pick"); if (hs) { box.querySelector(".hs-pick")?.remove(); box.insertBefore(hs, $("menuHero") || null); } };
    const TITLE = (n) => (n.id === "surveyHero" ? t("tips_survey") : n.id === "tourTip" ? t("tips_tour") : n.id === "guideLink" ? t("guide_link") : n.id === "menuHero" ? t("tips_menu") : t("hs_title"));
    const update = () => {
      grabStyle();
      const vis = [...box.children].filter((n) => !n.hidden);
      btn.hidden = !vis.length;
      if (!vis.length) { if (dlg.open) dlg.close(); return; }
      // 홈 배너를 줄이려고 머리줄 아이콘으로 (📣 + 개수 뱃지)
      btn.replaceChildren("📣", el("span", { class: "hb-l" }, ` ${t("tips_title").replace(/^\S+\s*/, "")}`), el("span", { class: "tips-n" }, String(vis.length)));
      btn.title = vis.map(TITLE).join(" · ");
    };
    btn.onclick = () => dlg.showModal();
    $("tipsClose").onclick = () => dlg.close();
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    // 창 안 링크를 누르면 창 닫기 (가이드·먹지찬 등 다른 화면으로 가니까)
    box.addEventListener("click", (e) => { if (e.target.closest("a[href^='#'], .mh-link, .gl-t, #guideLink, #tourOpen")) setTimeout(() => dlg.open && dlg.close(), 0); });
    update();
    const mo = new MutationObserver(update);
    mo.observe(box, { attributes: true, attributeFilter: ["hidden"], subtree: true, childList: true });
    if ($("homeStyle")) new MutationObserver(update).observe($("homeStyle"), { childList: true });
  }

  // ---------- 넓은 PC 레이아웃: 왼쪽 세로 메뉴(로고·아이콘) + 한눈에 오른쪽 사이드바 ----------
  {
    const tabs = $("tabs");
    if (tabs && !tabs.querySelector(".side-brand")) {
      const IC = { overview: "🏠", notice: "📢", cheer: "💜", members: "👥", videos: "🎬", guide: "📖", community: "💬", play: "🎮", news: "🆕" };
      tabs.querySelectorAll(":scope > a").forEach((a) => { const k = (a.getAttribute("href") || "").slice(1); if (IC[k]) a.prepend(el("span", { class: "side-ic", "aria-hidden": "true" }, IC[k])); });
      tabs.prepend(el("a", { class: "side-brand", href: "#overview" }, document.querySelector("h1 .logo")?.cloneNode(true) || "ON:SOUL"));  // ONSOUL_NAME_V1
    }
    // 한눈에: 오늘 카드·투표·다가오는 일정은 오른쪽 사이드바로 (창을 좁히면 제자리로)
    const ov = document.querySelector('[data-tab="overview"]'), SIDE = ["todayBox", "voteHome", "eventsSection"];
    const marks = new Map();
    let grid = null;
    const lay = () => {
      const wide = window.matchMedia("(min-width: 1240px)").matches;
      if (wide && !grid && ov) {
        grid = el("div", { class: "wide-grid" });
        const main = el("div", { class: "pc-main" }), side = el("aside", { class: "pc-side" });
        for (const id of SIDE) { const n = $(id); if (!n) continue; const m = document.createComment(id); n.before(m); marks.set(id, m); side.append(n); }
        main.append(...[...ov.childNodes].filter((n) => n.nodeType === 1 || n.nodeType === 8));
        grid.append(main, side); ov.append(grid);
      } else if (!wide && grid) {
        const main = grid.querySelector(".pc-main");
        ov.append(...main.childNodes);
        for (const [id, m] of marks) { const n = $(id); if (n && m.parentNode) m.replaceWith(n); }
        marks.clear(); grid.remove(); grid = null;
      }
    };
    lay();
    // 📌 한눈에에서 먼저 볼 것 (HOME_FIRST_V1, TestFlight 의견) — 고른 칸을 맨 위로. 원래 자리는 표시해 뒀다가 되돌림
    let spot = null;
    const back = () => { if (spot) { spot.mark.replaceWith(spot.node); spot = null; } };
    homeFirst = () => {
      back();
      const node = { sched: $("eventsSection"), bias: $("bias"), video: $("recent")?.closest("section") }[pref.get("homeFirst", "")];
      if (!node) return;
      const mark = document.createComment("homeFirst"), side = grid && node.closest(".pc-side");
      node.replaceWith(mark); spot = { mark, node };
      (grid && !side ? $("homeStyle") : $("todayBox")).before(node);
      node.classList.remove("folded");
    };
    homeFirst();
    window.matchMedia("(min-width: 1240px)").addEventListener("change", () => { back(); lay(); homeFirst(); });
  }

  // ---------- 🔍 사이트 안 검색 (멤버·영상·일정·투표·팬싸) — 띄어쓰기로 나눈 말이 다 들어간 것만 ----------
  {
    const dlg = $("searchDlg"), inp = $("searchIn"), out = $("searchOut");
    const norm = (x) => String(x || "").toLowerCase().normalize("NFC").replace(/\s+/g, " ");
    const KO = Object.fromEntries(data.members.map((m) => [m.name, [m.name, m.ko, ...(m.aliases || [])].filter(Boolean).join(" ")]));
    const memText = (v) => [v.member, ...(v.mems || [])].filter(Boolean).map((n) => KO[n] || n).join(" ");
    // 영상: 전체 영상 + MV + 멤버 직캠 (같은 영상은 한 번)
    const vids = new Map();
    for (const v of [...(data.mvs || []), ...(data.videos || []), ...data.members.flatMap((m) => m.fancams || [])]) if (v?.id && !vids.has(v.id)) vids.set(v.id, v);
    const VID = [...vids.values()].map((v) => ({ v, h: norm([v.title, memText(v), v.show, tc(v.show), v.channel, v.series, catLabel(v.category), v.category === "fancam" ? "직캠 fancam" : "", v.short ? "shorts 쇼츠" : ""].join(" ")) }))
      .sort((a, b) => (b.v.published_at || "").localeCompare(a.v.published_at || ""));
    const MEM = data.members.map((m) => ({ m, h: norm(KO[m.name]) }));
    const EV = (data.events || []).filter((e) => e.title || e.key).map((e) => ({ e, h: norm([tx(e), e.title, e.type, tc(e.type), e.date].join(" ")) }))
      .sort((a, b) => Math.abs(Date.parse(a.e.date) - Date.parse(todayKst)) - Math.abs(Date.parse(b.e.date) - Date.parse(todayKst)));
    const VT = (data.votes || []).map((v) => ({ v, h: norm([v.title, tc(v.title), v.show, tc(v.show), v.app, "투표 vote"].join(" ")) }));
    const NT = (data.notices || []).map((n) => ({ n, h: norm([n.title, n.label, n.short, n.kind, n.date].join(" ")) }));
    const hit = (h, ws) => ws.every((w) => h.includes(w));
    const head = (txt, n) => el("h3", { class: "sd-h" }, txt, " ", el("span", { class: "muted small" }, String(n)));
    const closeSoon = () => setTimeout(() => dlg.open && dlg.close(), 0);
    let tmr;
    const run = () => {
      const q = norm(inp.value).trim();
      if (!q) { out.replaceChildren(el("p", { class: "muted small sd-tip" }, t("search_tip"))); return; }
      const ws = q.split(" ");
      const ms = MEM.filter((x) => hit(x.h, ws)).map((x) => x.m);
      const vs = VID.filter((x) => hit(x.h, ws)).map((x) => x.v);
      const es = EV.filter((x) => hit(x.h, ws)).map((x) => x.e);
      const ts = VT.filter((x) => hit(x.h, ws)).map((x) => x.v);
      const ns = NT.filter((x) => hit(x.h, ws)).map((x) => x.n);
      const parts = [];
      if (ms.length) parts.push(head(`👥 ${t("tab.members")}`, ms.length), el("div", { class: "sd-mems" }, ...ms.map((m) => {
        const a = el("a", { class: "sd-mem", href: `#member/${encodeURIComponent(m.name)}` }, el("b", {}, m.name), m.ko ? el("span", { class: "muted small" }, m.ko) : null);
        a.onclick = closeSoon; return a; })));
      if (ts.length) parts.push(head(`🗳 ${t("tab.vote")}`, ts.length), ...ts.map((v) => el("a", { class: "sd-row", href: voteHref(v) || "#vote", ...(voteHref(v) ? { target: "_blank", rel: "noopener" } : {}) },
        el("b", {}, tc(v.title)), el("span", { class: "muted small" }, [tc(v.app || ""), t("vote_end_at", { t: v.end.slice(5).replace("-", ".") })].filter(Boolean).join(" · ")))));
      if (ns.length) parts.push(head(`✍️ ${t("tab.notice")}`, ns.length), ...ns.slice(0, 8).map((n) => el("a", { class: "sd-row", href: n.post || "#notice", ...(n.post ? { target: "_blank", rel: "noopener" } : {}) },
        el("b", {}, tc(n.title)), el("span", { class: "muted small" }, [n.date?.slice(5).replace("-", "."), n.time, tc(n.label)].filter(Boolean).join(" · ")))));
      if (es.length) parts.push(head(`📅 ${t("search_sched")}`, es.length), ...es.slice(0, 8).map((e) => {
        const a = el("a", { class: "sd-row", href: "#overview" }, el("b", {}, tx(e)), el("span", { class: "muted small" }, [e.date.replaceAll("-", "."), e.time, tc(e.type)].filter(Boolean).join(" · ")));
        a.onclick = () => { closeSoon(); setTimeout(() => $("eventsSection")?.scrollIntoView({ behavior: "smooth", block: "start" }), 120); };
        return a; }));
      if (vs.length) parts.push(head(`🎬 ${t("tab.videos")}`, vs.length), el("div", { class: "sd-vids" }, ...vs.slice(0, 30).map((v) => el("a", { class: "sd-vid", href: ytUrl(v.id), target: "_blank", rel: "noopener" },
        el("img", { src: thumbUrl(v.id), alt: "", loading: "lazy" }),
        el("span", {}, el("b", {}, v.title), el("small", { class: "muted" }, [(v.published_at || "").slice(0, 10).replaceAll("-", "."), v.views ? t("views", { v: fmt(v.views) }) : ""].filter(Boolean).join(" · ")))))),
        vs.length > 30 ? el("p", { class: "muted small" }, t("search_more", { n: vs.length - 30 })) : "");
      out.replaceChildren(...(parts.length ? parts : [el("p", { class: "muted sd-tip" }, t("search_none"))]));
    };
    inp.placeholder = t("search_ph");
    inp.addEventListener("input", () => { clearTimeout(tmr); tmr = setTimeout(run, 150); });
    $("searchBtn").onclick = () => { dlg.showModal(); inp.focus(); inp.select(); run(); };
    $("searchClose").onclick = () => dlg.close();
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    document.addEventListener("keydown", (e) => {  // PC: '/' 누르면 검색
      if (e.key === "/" && !dlg.open && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "") && !document.querySelector("dialog[open]")) { e.preventDefault(); $("searchBtn").click(); }
    });
  }

  // ---------- 웹 푸시 알림 (🔔 알림 받기) ----------
  {
    const cfg = data.push || {};
    // ON:SOUL 앱(iOS·Android, Capacitor) 안에선 웹 푸시 대신 앱 푸시(APNs·FCM) — 기기 토큰을 Worker에 등록
    const PN = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() && window.Capacitor.Plugins && window.Capacitor.Plugins.PushNotifications;
    const supported = !!PN || ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window);
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent);
    const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
    if (cfg.api && cfg.vapid_public && (supported || ios)) {
      const TOPICS = ["notice", "vote", "show", "video", "birthday", "fan", "pc"];  // pc: 새 포토카드 (최애 있으면 최애 카드만) — 기본은 꺼짐 · 점심 알림(lunch)은 뺌 → 문식당 앱이 폰 안에서 알림
      const dlg = $("pushDlg"), btn = $("pushBtn");
      const keyBytes = (b64) => Uint8Array.from(atob(b64.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b64.length + 3) % 4)), (c) => c.charCodeAt(0));
      const getSub = async () => (PN ? (pref.get("nativeTok", "") ? { native: pref.get("nativeTok", "") } : null)
        : supported ? (await navigator.serviceWorker.ready).pushManager.getSubscription() : null);
      const subBody = (s) => (s.native ? { native: { p: window.Capacitor.getPlatform(), t: s.native } } : { sub: s.toJSON() });
      const nativeToken = () => new Promise((ok, no) => {  // 앱 푸시 기기 토큰 받기
        const hs = [];
        const done = (f, v) => { hs.forEach((h) => h && h.remove && h.remove()); f(v); };
        Promise.resolve(PN.addListener("registration", (x) => done(ok, x.value))).then((h) => hs.push(h));  // 앱 버전에 따라 Promise가 아니라 핸들을 바로 줌
        Promise.resolve(PN.addListener("registrationError", (e) => done(no, e))).then((h) => hs.push(h));
        PN.register().catch((e) => done(no, e));
        setTimeout(() => done(no, new Error("timeout")), 20000);
      });
      if (PN) {
        // 알림을 누르면 그 페이지로
        PN.addListener("pushNotificationActionPerformed", (a) => {
          const u = a && a.notification && a.notification.data && a.notification.data.url;
          if (u && /^https?:\/\//.test(u)) window.__pushGo(u);  // PUSH_NAV_V1: 새로고침 없이 그 화면으로 (다른 사이트면 그 주소)
        });
        // 토큰이 바뀌면 다시 등록 (앱 재설치·OS 갱신)
        if (pref.get("nativeTok", "")) nativeToken().then((tok) => {
          const old = pref.get("nativeTok", ""), topics = pref.get("pushTopics", null);
          if (!tok || tok === old || !Array.isArray(topics)) return;
          pref.set("nativeTok", tok);
          fetch(cfg.api.replace(/\/$/, "") + "/subscribe", { method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ native: { p: window.Capacitor.getPlatform(), t: tok }, topics, lang: LANG, bias: pref.get("bias", ""), src: "app" }) }).catch(() => {});
          fetch(cfg.api.replace(/\/$/, "") + "/unsubscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ native: { t: old } }) }).catch(() => {});
        }).catch(() => {});
      }
      const mark = (on) => btn.classList.toggle("on", !!on);
      btn.hidden = false;
      getSub().then(mark).catch(() => {});
      const render = async (msg) => {
        const sub = await getSub().catch(() => null);
        const body = [];
        if (!PN && (!supported || (ios && !standalone))) {
          body.push(el("p", {}, t("push_ios")));
          const b = el("button", { type: "button", class: "more" }, t("ios_title"));
          b.onclick = () => { dlg.close(); window.shareIcons && window.shareIcons($("installHelp")); $("installHelp").showModal(); };
          body.push(b);
        } else {
          const chosen = new Set(pref.get("pushTopics", TOPICS.filter((k) => k !== "pc")));
          body.push(el("p", { class: "muted small" }, t("push_desc")));
          body.push(el("div", { class: "push-topics" }, ...TOPICS.map((k) => {
            const cb = el("input", { type: "checkbox", value: k, ...(chosen.has(k) ? { checked: "" } : {}) });
            cb.onchange = () => (cb.checked ? chosen.add(k) : chosen.delete(k));
            return el("label", {}, cb, " ", t(`push_t_${k}`));
          })));
          const on = el("button", { type: "button", class: "install" }, sub ? t("push_save") : t("push_on"));
          on.onclick = async () => {
            on.disabled = true;
            try {
              let s;
              if (PN) {
                if ((await PN.requestPermissions()).receive !== "granted") return render(t("push_denied"));
                s = { native: await nativeToken() };
                pref.set("nativeTok", s.native);
              } else {
                if ((await Notification.requestPermission()) !== "granted") return render(t("push_denied"));
                const reg = await navigator.serviceWorker.ready;
                s = (await reg.pushManager.getSubscription()) ||
                  (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(cfg.vapid_public) }));
              }
              const topics = TOPICS.filter((k) => chosen.has(k));
              const r = await fetch(cfg.api.replace(/\/$/, "") + "/subscribe", { method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...subBody(s), topics, lang: LANG, bias: pref.get("bias", ""), src: window.__pushSrc || "direct" }) });
              if (!r.ok) throw new Error(r.status);
              pref.set("pushTopics", topics);
              window.__pushSrc = "";
              mark(true);
              render(t("push_ok"));
            } catch (e) {  // 원인을 짧게 같이 보여 줌 (앱 토큰 오류·시간 초과·서버 응답 코드) — 원인 찾기용
              const why = String((e && (e.error || e.message || e.code)) || e || "").replace(/\s+/g, " ").slice(0, 80);
              render(t("push_fail") + (why ? ` (${why})` : ""));
            }
          };
          const row = el("div", { class: "push-actions" }, on);
          if (sub) {
            const off = el("button", { type: "button", class: "more" }, t("push_off"));
            off.onclick = async () => {
              try { await fetch(cfg.api.replace(/\/$/, "") + "/unsubscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(sub.native ? { native: { t: sub.native } } : { endpoint: sub.endpoint }) }); } catch (_) { /* 무시 */ }
              if (sub.native) { pref.set("nativeTok", ""); PN.unregister && PN.unregister().catch(() => {}); } else await sub.unsubscribe().catch(() => {});
              mark(false);
              render(t("push_off_ok"));
            };
            row.append(off);
          }
          body.push(row, el("p", { class: "muted small" }, t("push_delay")));
        }
        if (msg) body.unshift(el("p", { class: "push-msg", role: "status" }, msg));
        $("pushBody").replaceChildren(...body);
      };
      btn.onclick = () => { render(); dlg.showModal(); };
      // PUSH_NAV_V1: 웹 푸시 — 열린 창이면 서비스 워커가 보낸 주소로 이동, 새로 연 창이 시작 화면이면 서비스 워커가 남긴 주소(2분 안)로 이동
      if (!PN && "serviceWorker" in navigator) {
        navigator.serviceWorker.addEventListener("message", (e) => { if (e.data && e.data.pushNav) window.__pushGo(e.data.pushNav); });
        if (window.caches) caches.open("push-nav").then(async (c) => {
          const r = await c.match("/__push_nav");
          if (!r) return;
          await c.delete("/__push_nav");
          const j = await r.json().catch(() => null);
          if (j && j.url && Date.now() - (j.at || 0) < 120000 && j.url !== location.href) window.__pushGo(j.url);
        }).catch(() => {});
      }
      // 새 알림 주제 '팬 이벤트·광고'(fan)는 이미 알림을 켠 사람에게도 한 번 켜 줌 (설정에서 끌 수 있음)
      setTimeout(async () => {
        const topics = pref.get("pushTopics", null);
        if (!Array.isArray(topics) || pref.get("fanMig", false)) return;
        pref.set("fanMig", true);
        if (topics.includes("fan")) return;
        topics.push("fan"); pref.set("pushTopics", topics);
        const s = await getSub().catch(() => null);
        if (!s) return;
        fetch(cfg.api.replace(/\/$/, "") + "/subscribe", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...subBody(s), topics, lang: LANG, bias: pref.get("bias", "") }) }).catch(() => {});
      }, 3000);
      // 최애를 바꾸면 구독에도 알려 줌 (포카 알림을 새 최애 카드로) — 포카 알림을 켠 구독만
      window.pushResync = async () => {
        const topics = pref.get("pushTopics", null);
        if (!Array.isArray(topics) || !(topics.includes("pc") || topics.includes("fan"))) return;
        const s = await getSub().catch(() => null);
        if (!s) return;
        fetch(cfg.api.replace(/\/$/, "") + "/subscribe", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...subBody(s), topics, lang: LANG, bias: pref.get("bias", "") }) }).catch(() => {});
      };
      // 알림 권유: 할 일 체크·투표하러 가기를 누른 직후 (필요를 느낀 순간) 아래에 작게 — 구독 안 한 기기만, 한 번 보면 그 방문엔 다시 안 뜨고, '괜찮아요'면 7일 동안 안 뜸
      let nudged = false;
      window.pushNudge = async (why, who) => {  // why: show(일정 누름) · bias(최애 고름) → 그 순간에 맞는 문구
        if (nudged || document.querySelector(".push-nudge")) return;
        if (Date.now() - pref.get("pushNudgeOff", 0) < 7 * 864e5) return;
        if (!PN && supported && Notification.permission === "denied") return;
        if (await getSub().catch(() => null)) return;
        nudged = true;
        const yes = el("button", { type: "button", class: "install" }, `🔔 ${t("pn_yes")}`);
        const no = el("button", { type: "button", class: "pn-no" }, t("pn_no"));
        const bar = el("div", { class: "push-nudge", role: "dialog", "aria-label": t("push_title") },
          el("p", {}, el("b", {}, why === "show" ? t("pn_title_show") : why === "bias" ? t("pn_title_bias", { m: who }) : t("pn_title")),
            el("span", {}, why === "bias" ? t("pn_desc_bias") : t("pn_desc"))), el("div", { class: "pn-act" }, no, yes));
        const close = () => { bar.classList.remove("on"); setTimeout(() => bar.remove(), 250); };
        yes.onclick = () => { window.__pushSrc = why || "vote"; close(); btn.click(); };  // 어떤 안내를 보고 구독했는지 (트윗 페이지 알림 구독 칸)
        no.onclick = () => { pref.set("pushNudgeOff", Date.now()); close(); };
        setTimeout(() => { document.body.append(bar); requestAnimationFrame(() => bar.classList.add("on")); }, 700);  // 투표 링크가 새 탭으로 열린 뒤 돌아왔을 때 보이게
      };
      document.addEventListener("click", (e) => {
        if (e.target.closest(".vr-go, .vote-go, .vt-go")) window.pushNudge("vote");
        else if (e.target.closest("#events li:not(.empty), #eventsSection .cal-cell")) window.pushNudge("show");  // 일정을 눌러 볼 때
      });
      $("pushClose").onclick = () => dlg.close();
      dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    }
  }

  // ---------- 포토카드 (입덕 탭): site/img/photocards/버전_라벨_멤버.webp ----------
  const pcs = data.photocards || [];
  const pcCredit = [].concat((data.info || {}).photocard_credit || []).filter((c) => c && c.url);  // 출처 여러 개 가능
  const pcCreditLine = () => (pcCredit.length
    ? el("p", { class: "pf-src" }, t("pc_credit"), " ", ...pcCredit.flatMap((c, i) => [i ? " · " : "", ext(c.url, c.label || c.url)])) : null);
  // 카드 아래: 멤버 이름(굵게) + 라벨(작게, 최대 2줄) — 멤버를 고른 상태면 이름은 빼고 라벨만
  const pcCard = (x, list, i, solo) => pcBtn(x, list, i, el("span", { class: "pc-cap" },
    solo ? null : el("b", { class: "pc-who" }, x.member),
    pcLbl(x.label || tc(x.version))));
  if (pcs.length) {
    const versions = [...new Set(pcs.map((x) => x.version))];
    const mems = [...new Set(pcs.map((x) => x.member))].sort((a, b) => (a === bias ? -1 : b === bias ? 1 : 0));
    let pcVer = versions[0];
    let pcWho = "";
    const btn = (label, on, fn) => {
      const b = el("button", { type: "button", class: on ? "on" : "", "aria-pressed": String(on) }, label);
      b.addEventListener("click", fn);
      return b;
    };
    // 🪪 내 포카 수집증 — 모은 개수·등급·멤버별 진행을 카드 이미지로 (저장·공유, 토벌수첩 '자격증' 참고)
    const PCC_GRADES = [[0, "pcc_g0"], [1, "pcc_g1"], [10, "pcc_g2"], [30, "pcc_g3"], [60, "pcc_g4"], [100, "pcc_g5"]];
    const pccGrade = (pct) => t(PCC_GRADES.filter(([p]) => (p === 1 ? pct > 0 : pct >= p)).at(-1)[1]);
    const pccDraw = async (nick) => {
      const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
      const x = c.getContext("2d"), F = getComputedStyle(document.body).fontFamily;
      const have = pcs.filter((p) => PCM.has(p)).length, pct = pcs.length ? Math.round((have / pcs.length) * 100) : 0;
      const bg = x.createLinearGradient(0, 0, W, H); bg.addColorStop(0, "#efeaff"); bg.addColorStop(1, "#ffe9f3");
      x.fillStyle = bg; x.fillRect(0, 0, W, H);
      x.fillStyle = "#fffdf8"; x.beginPath(); x.roundRect(60, 60, W - 120, 620, 36); x.fill();
      x.strokeStyle = "rgba(108,76,245,.25)"; x.lineWidth = 3; x.setLineDash([10, 8]); x.beginPath(); x.roundRect(78, 78, W - 156, 584, 28); x.stroke(); x.setLineDash([]);
      x.fillStyle = "#6c4cf5"; x.font = `800 30px ${F}`; x.fillText("A2O SOUL · ON:SOUL", 120, 150);
      x.fillStyle = "#16161d"; x.font = `900 76px ${F}`; x.fillText(t("pcc_title"), 120, 245);
      x.fillStyle = "#16161d"; x.font = `800 54px ${F}`;
      let nm = nick || t("pcc_anon"); while (x.measureText(nm).width > 560 && nm.length > 2) nm = nm.slice(0, -1);
      x.fillText(nm, 120, 350);
      const g = pccGrade(pct); x.font = `800 34px ${F}`; const gw = x.measureText(g).width + 44;
      x.fillStyle = "#6c4cf5"; x.beginPath(); x.roundRect(120, 380, gw, 58, 29); x.fill(); x.fillStyle = "#fff"; x.fillText(g, 142, 421);
      x.fillStyle = "#6b6b7b"; x.font = `700 30px ${F}`; x.fillText(t("pcc_have"), 120, 505);
      x.fillStyle = "#16161d"; x.font = `900 84px ${F}`; x.fillText(String(have), 120, 595);
      const hw = x.measureText(String(have)).width; x.fillStyle = "#6b6b7b"; x.font = `800 44px ${F}`; x.fillText(` / ${pcs.length} · ${pct}%`, 120 + hw, 595);
      const me = (data.members || []).find((m) => m.name === bias);  // 최애 사진 (없으면 비워 둠)
      if (me && me.photo) {
        try {
          const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = me.photo; });
          const cx = 820, cy = 450, r = 150; x.save(); x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.clip();
          const k = Math.max((2 * r) / im.width, (2 * r) / im.height); x.drawImage(im, cx - (im.width * k) / 2, cy - r, im.width * k, im.height * k); x.restore();
          x.strokeStyle = "#fff"; x.lineWidth = 10; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.stroke();
          x.fillStyle = "#6c4cf5"; x.font = `800 30px ${F}`; x.textAlign = "center"; x.fillText(`💜 ${LANG === "ko" ? me.ko || me.name : me.name}`, cx, cy + r + 50); x.textAlign = "left";
        } catch (_) {}
      }
      // 멤버별 n/m — 3칸 × 5줄 막대
      const ms = [...new Set(pcs.map((p) => p.member))], cw = (W - 120) / 3;
      x.fillStyle = "#16161d"; x.font = `800 32px ${F}`; x.fillText(t("pcc_by_mem"), 60, 750);
      ms.slice(0, 15).forEach((m, i) => {
        const col = i % 3, row = Math.floor(i / 3), X = 60 + col * cw, Y = 790 + row * 92;
        const all = pcs.filter((p) => p.member === m).length, h = pcs.filter((p) => p.member === m && PCM.has(p)).length;
        x.fillStyle = "rgba(255,255,255,.9)"; x.beginPath(); x.roundRect(X, Y, cw - 16, 76, 18); x.fill();
        x.fillStyle = m === bias ? "#6c4cf5" : "#16161d"; x.font = `800 26px ${F}`; x.fillText(m, X + 18, Y + 32);
        x.fillStyle = "#6b6b7b"; x.font = `700 24px ${F}`; x.textAlign = "right"; x.fillText(`${h}/${all}`, X + cw - 34, Y + 32); x.textAlign = "left";
        x.fillStyle = "#ece8f8"; x.beginPath(); x.roundRect(X + 18, Y + 48, cw - 52, 12, 6); x.fill();
        if (h) { x.fillStyle = h === all ? "#e5487f" : "#6c4cf5"; x.beginPath(); x.roundRect(X + 18, Y + 48, Math.max(12, (cw - 52) * (h / all)), 12, 6); x.fill(); }
      });
      x.textAlign = "right"; x.fillStyle = "#6c4cf5"; x.font = `800 30px ${F}`; x.fillText("a2osoul-tracker.com", W - 60, H - 50);
      x.textAlign = "left"; x.fillStyle = "#6b6b7b"; x.font = `600 24px ${F}`; x.fillText(todayKst.replaceAll("-", "."), 60, H - 50);
      return c;
    };
    const openPcCard = async () => {
      let nick = ""; try { nick = localStorage.getItem("pcc_nick") || ""; } catch (_) {}
      const img = el("img", { class: "wi-prev", alt: t("pcc_title") });
      const inp = el("input", { type: "text", maxlength: "16", placeholder: t("pcc_anon"), value: nick, class: "pcc-nick", "aria-label": t("pcc_nick") });
      let cv = await pccDraw(nick); img.src = cv.toDataURL("image/png");
      let tm; inp.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(async () => { nick = inp.value.trim(); try { localStorage.setItem("pcc_nick", nick); } catch (_) {} cv = await pccDraw(nick); img.src = cv.toDataURL("image/png"); }, 250); });
      const msg = el("p", { class: "wi-msg muted small", role: "status" });
      const blobOf = () => new Promise((r) => cv.toBlob(r, "image/png"));
      const name = `a2osoul-photocards-${todayKst}.png`, txt = `${t("pcc_share")} 🪪`, url = shareLink("members");
      const b1 = el("button", { type: "button", class: "install" }, `📤 ${t("pcc_save")}`);
      b1.onclick = async () => {
        ev("act:share.pcc");
        const blob = await blobOf(), file = new File([blob], name, { type: "image/png" });
        if (MOBILE && navigator.canShare && navigator.canShare({ files: [file] })) {
          try { await navigator.share({ files: [file], text: `${txt}\n${url}` }); return; } catch (e) { if (e.name === "AbortError") return; }
        }
        el("a", { href: URL.createObjectURL(blob), download: name }).click(); msg.textContent = t("wi_saved");
      };
      const b2 = el("button", { type: "button", class: "more" }, `𝕏 ${t("wi_x")}`);
      b2.onclick = async () => {
        const blob = await blobOf(); let ok = false;
        try { await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]); ok = true; } catch (_) { el("a", { href: URL.createObjectURL(blob), download: name }).click(); }
        msg.textContent = ok ? t("wi_x_paste") : t("wi_x_attach");
        window.open("https://x.com/intent/tweet?text=" + encodeURIComponent(txt) + "&url=" + encodeURIComponent(url) + "&hashtags=A2OSOUL", "_blank", "noopener");
      };
      const dlg = el("dialog", { class: "wi-dlg" },
        el("div", { class: "dlg-head" }, el("h2", {}, `🪪 ${t("pcc_title")}`), (() => { const x_ = el("button", { type: "button", class: "dlg-close", "aria-label": "close" }, "✕"); x_.onclick = () => dlg.close(); return x_; })()),
        el("label", { class: "pcc-l small" }, t("pcc_nick"), inp), img, el("div", { class: "wi-act" }, b1, b2), msg);
      dlg.addEventListener("close", () => dlg.remove());
      dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
      document.body.append(dlg); dlg.showModal();
    };
    window.__pccDraw = pccDraw;  // 미리보기 확인용
    // 📮 포카 등록: 회원이 공식 포카 사진을 올리면 다른 회원 3명이 '맞아요' → 3시간마다 사이트에 추가 (pc_user.py)
    const PCS = { api: ((data.push || {}).api || "").replace(/\/$/, ""), wait: 0 };
    const pcsErr = (e) => ({ login: t("pcs_e_login"), "429": t("pcs_e_day") }[e] || t("pcs_e_fail"));
    const pcsCall = (path, body) => fetch(PCS.api + path, body ? { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json", Authorization: `Bearer ${gtok()}` } }
      : { headers: gtok() ? { Authorization: `Bearer ${gtok()}` } : {} }).then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw (r.status === 401 ? "login" : String(r.status)); return j; });
    const pcsShrink = (file) => new Promise((ok, no) => {  // 긴 변 1600px JPEG, 900KB 안으로
      const im = new Image(); im.onerror = no;
      im.onload = () => {
        const s = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement("canvas");
        c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        let q = 0.88, u = c.toDataURL("image/jpeg", q);
        while (u.length * 0.75 > 880000 && q > 0.4) { q -= 0.1; u = c.toDataURL("image/jpeg", q); }
        URL.revokeObjectURL(im.src); ok(u);
      };
      im.src = URL.createObjectURL(file);
    });
    const pcsCount = () => {  // 내가 확인할 수 있는 카드 수 → 버튼 배지
      if (!PCS.api) return;
      pcsCall("/pc/subs").then((j) => { PCS.wait = (j.items || []).filter((x) => x.status === "wait" && !x.mine && !x.voted).length; drawMine(); }).catch(() => {});
    };
    const openPcSubmit = () => {
      const msg = el("p", { class: "wi-msg small", role: "status" });
      const verSel = el("select", { class: "sel", "aria-label": t("pcs_ver") }, ...versions.map((v) => el("option", { value: v }, tc(v))));
      const dl = el("datalist", { id: "pcsLabels" });
      const lab = el("input", { type: "text", maxlength: "60", list: "pcsLabels", class: "pcc-nick", placeholder: t("pcs_label_ph"), "aria-label": t("pcs_label") });
      const fillLabels = () => dl.replaceChildren(...[...new Set(pcs.filter((x) => x.version === verSel.value).map((x) => x.label))].map((l) => el("option", { value: l })));
      verSel.onchange = fillLabels; fillLabels();
      const memSel = el("select", { class: "sel", "aria-label": t("pcs_mem") }, ...mems.map((m) => el("option", { value: m, ...(m === bias ? { selected: "" } : {}) }, m)));
      const prev = el("img", { class: "pcs-prev", alt: "", hidden: "" });
      let img = "";
      const file = el("input", { type: "file", accept: "image/*", class: "pcs-file", "aria-label": t("pcs_photo") });
      file.onchange = async () => { const f = file.files[0]; if (!f) return; try { img = await pcsShrink(f); prev.src = img; prev.hidden = false; } catch (_) { msg.textContent = t("pcs_e_fail"); } };
      const send = el("button", { type: "button", class: "install" }, `📮 ${t("pcs_send")}`);
      send.onclick = async () => {
        const v = { version: verSel.value, label: lab.value.trim(), member: memSel.value, image: img };
        if (!v.label || /[_|/\\]/.test(v.label)) { msg.textContent = t("pcs_e_label"); lab.focus(); return; }
        if (!img) { msg.textContent = t("pcs_e_photo"); return; }
        send.disabled = true; msg.textContent = "…";
        try { await pcsCall("/pc/submit", v); msg.textContent = t("pcs_done"); img = ""; prev.hidden = true; file.value = ""; lab.value = ""; loadList(); }
        catch (e) { msg.textContent = pcsErr(e); } finally { send.disabled = false; }
      };
      const form = gtok() ? el("div", { class: "pcs-form" },
        el("label", { class: "pcc-l small" }, t("pcs_ver"), verSel), el("label", { class: "pcc-l small" }, t("pcs_label"), lab, dl),
        el("label", { class: "pcc-l small" }, t("pcs_mem"), memSel), el("label", { class: "pcc-l small" }, t("pcs_photo"), file), prev,
        el("div", { class: "wi-act" }, send), msg)
        : el("p", { class: "small" }, t("pcs_login"), " ", Object.assign(el("button", { type: "button", class: "linkbtn" }, t("pcm_login_btn")), { onclick: () => { dlg.close(); gLogin(); } }));
      const list = el("div", { class: "pcs-list" });
      const RES = { added: "pcs_r_added", dup: "pcs_r_dup", nocard: "pcs_r_nocard", withdrawn: "pcs_r_withdrawn" };
      const row = (x, need) => {
        const state = x.status === "no" ? t(RES[x.result] || "pcs_r_no") : x.status === "ok" ? t(x.result ? RES[x.result] || "pcs_r_added" : "pcs_r_ok")
          : `✅ ${x.ok}/${need}${x.no ? ` · ❌ ${x.no}` : ""}`;
        const act = el("div", { class: "pcs-act" });
        const vote = (ok) => Object.assign(el("button", { type: "button", class: ok ? "install" : "more" }, ok ? `✅ ${t("pcs_yes")}` : `❌ ${t("pcs_no")}`), {
          onclick: async (e) => { e.target.disabled = true; try { await pcsCall("/pc/vote", { id: x.id, ok }); loadList(); pcsCount(); } catch (er) { msg.textContent = pcsErr(er); e.target.disabled = false; } } });
        if (x.status === "wait") {
          if (x.mine) act.append(el("span", { class: "muted small" }, t("pcs_mine")), Object.assign(el("button", { type: "button", class: "linkbtn" }, t("pcs_withdraw")),
            { onclick: async () => { try { await pcsCall("/pc/withdraw", { id: x.id }); loadList(); } catch (er) { msg.textContent = pcsErr(er); } } }));
          else if (x.voted) act.append(el("span", { class: "muted small" }, t("pcs_voted")));
          else if (gtok()) act.append(vote(true), vote(false));
        }
        return el("div", { class: "pcs-row" + (x.status === "wait" ? "" : " pcs-end") },
          el("img", { src: `${PCS.api}/pc/subimg?id=${x.id}`, alt: "", loading: "lazy", class: "pcs-th" }),
          el("div", { class: "pcs-info" }, el("b", {}, x.member), el("span", { class: "small" }, `${tc(x.version)} · ${x.label}`), el("span", { class: "small muted" }, state), act));
      };
      const loadList = () => pcsCall("/pc/subs").then((j) => {
        const items = j.items || [], w = items.filter((x) => x.status === "wait"), d = items.filter((x) => x.status !== "wait").slice(0, 10);
        list.replaceChildren(el("h3", { class: "pcs-h" }, `${t("pcs_wait")} ${w.length}`),
          w.length ? el("div", {}, ...w.map((x) => row(x, j.need))) : el("p", { class: "muted small" }, t("pcs_none")),
          ...(d.length ? [el("h3", { class: "pcs-h" }, t("pcs_recent")), el("div", {}, ...d.map((x) => row(x, j.need)))] : []));
      }).catch(() => list.replaceChildren(el("p", { class: "muted small" }, t("pcs_e_fail"))));
      const dlg = el("dialog", { class: "wi-dlg pcs-dlg" },
        el("div", { class: "dlg-head" }, el("h2", {}, `📮 ${t("pcs_title")}`), (() => { const x_ = el("button", { type: "button", class: "dlg-close", "aria-label": "close" }, "✕"); x_.onclick = () => dlg.close(); return x_; })()),
        el("p", { class: "muted small" }, t("pcs_note")), form, list);
      dlg.addEventListener("close", () => dlg.remove());
      dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
      document.body.append(dlg); dlg.showModal(); loadList();
    };
    window.__pcsOpen = openPcSubmit;
    // 내 포카: 개수 · 체크하기 · 가진 것/없는 것 · 로그인(다른 기기와 같이)
    const drawMine = () => {
      const n = pcs.filter((x) => PCM.has(x)).length;
      const left = el("div", { class: "pcm-left" }, el("b", { class: "pcm-n" }, `${t("pcm_title")} `, el("span", {}, `${n}`), `/${pcs.length}`),
        btn(PCM.on ? t("pcm_done") : t("pcm_check"), PCM.on, () => { PCM.on = !PCM.on; TRD.on = false; $("pcSec").classList.toggle("pc-checking", PCM.on); drawMine(); }),
        n ? btn(`🪪 ${t("pcc_btn")}`, false, openPcCard) : null,
        PCS.api ? btn(el("span", {}, `📮 ${t("pcs_btn")}`, PCS.wait ? el("span", { class: "pcs-badge", title: t("pcs_wait") }, String(PCS.wait)) : null), false, openPcSubmit) : null,
        btn(`🔁 ${t("pc_trade_btn")}`, TRD.on, () => { TRD.on = !TRD.on; PCM.on = false; $("pcSec").classList.remove("pc-checking"); $("pcSec").classList.toggle("pc-trading", TRD.on); if (!TRD.on) { TRD.sel.clear(); drawPc(); } drawMine(); }),
        n || PCM.filter ? el("div", { class: "pcm-seg" }, ...[["", "pcm_all"], ["have", "pcm_have"], ["need", "pcm_need"]].map(([f, k]) =>
          btn(t(k), PCM.filter === f, () => { PCM.filter = f; drawPc(); drawMine(); }))) : null);
      // 오른쪽 한 줄: 체크 중이면 안내, 아니면 로그인·동기화 상태
      if (TRD.on) {  // 교환 글 쓰기: 카드 고르는 중 — 몇 장 골랐는지 + 구해요·드려요·교환해요
        const go = (c) => Object.assign(el("button", { type: "button", class: "install", ...(TRD.sel.size ? {} : { disabled: "" }) }, t(`pc_trade_${c}`)),
          { onclick: () => window.__cmOpen && window.__cmOpen("trade", 0, { cat: { want: "구해요", give: "드려요", swap: "교환해요" }[c], cards: [...TRD.sel] }) });
        $("pcMine").replaceChildren(left, el("div", { class: "pc-trade-bar" }, el("span", { class: "small" }, TRD.sel.size ? t("pc_trade_n", { n: TRD.sel.size }) : t("pc_trade_hint")),
          go("want"), go("give"), go("swap")));
        return;
      }
      const right = el("div", { class: "pcm-right muted small" }, ...(PCM.on ? [t("pcm_hint")]
        : gtok() ? [PCM.synced ? t("pcm_synced") : ""]
          : (data.push || {}).google_client_id ? [t("pcm_login"), " ",
            Object.assign(el("button", { type: "button", class: "linkbtn" }, t("pcm_login_btn")), { onclick: gLogin })] : [""]));
      $("pcMine").replaceChildren(left, right);
    };
    PCM.fns.push(() => { drawMine(); drawPc(); });
    TRD.fns.push(() => drawMine());
    // 멤버를 고르면 '전체'(모든 버전을 버전별 묶음으로)가 기본 — 멤버 전체에서 '전체'는 너무 많아서 버전 하나씩
    const drawPc = () => {
      const inWho = pcs.filter((x) => (!pcWho || x.member === pcWho)
        && (!PCM.filter || (PCM.filter === "have") === PCM.has(x)));
      if (!pcWho && pcVer === "") pcVer = versions[0];
      $("pcTabs").replaceChildren(
        ...(pcWho ? [btn(`${t("ev_all")} ${inWho.length}`, pcVer === "", () => { pcVer = ""; drawPc(); })] : []),
        ...versions.map((v) => btn(`${tc(v)} ${inWho.filter((x) => x.version === v).length}`, v === pcVer,
          () => { pcVer = v; drawPc(); })));
      $("pcMem").replaceChildren(btn(t("ev_all"), !pcWho, () => { pcWho = ""; drawPc(); }),
        ...mems.map((m) => btn(PCM.size() ? `${m} ${pcs.filter((x) => x.member === m && PCM.has(x)).length}/${pcs.filter((x) => x.member === m).length}` : m,
          m === pcWho, () => { pcWho = m; pcVer = ""; drawPc(); })));
      if (pcVer === "") {
        $("pcGrid").replaceChildren(...versions.filter((v) => inWho.some((x) => x.version === v)).map((v) => {
          const list = inWho.filter((x) => x.version === v);
          return el("div", { class: "pc-group" }, el("h4", { class: "pc-group-h" }, tc(v)),
            el("div", { class: "pc-grid" }, ...list.map((x, i) => pcCard(x, list, i, !!pcWho))));
        }));
        $("pcGrid").classList.add("pc-all");
        $("pcGrid").classList.remove("pc-bylabel");
        fold($("pcGrid"), 99);  // 이전 '더 보기' 버튼 지우기
        return;
      }
      $("pcGrid").classList.remove("pc-all");
      const list = inWho.filter((x) => x.version === pcVer);
      const labels = [...new Set(list.map((x) => x.label || ""))];
      if (!pcWho && labels.length > 1) {  // 멤버 전체: 앨범 버전·판매처(라벨)별로 묶어서 — 카드 밑엔 멤버 이름만
        $("pcGrid").replaceChildren(...labels.map((lb) => {
          const sub = list.filter((x) => (x.label || "") === lb);
          return el("div", { class: "pc-group pc-lblgroup" }, el("h4", { class: "pc-group-h" }, `${lb || tc(pcVer)} · ${sub.length}`),
            el("div", { class: "pc-grid" }, ...sub.map((x, i) => pcBtn(x, sub, i, el("span", { class: "pc-cap" }, el("b", { class: "pc-who" }, x.member))))));
        }));
        $("pcGrid").classList.add("pc-bylabel");
        fold($("pcGrid"), 99);
        return;
      }
      $("pcGrid").classList.remove("pc-bylabel");
      $("pcGrid").replaceChildren(...(list.length ? list.map((x, i) => pcCard(x, list, i, !!pcWho)) : [el("p", { class: "muted" }, "—")]));
      fold($("pcGrid"), MOBILE ? 12 : 24);
    };
    drawPc();
    drawMine();
    PCM.pull();
    pcsCount(); window.addEventListener("gtoken", pcsCount);
    $("pcCredit").replaceWith(Object.assign(pcCreditLine() || el("p"), { id: "pcCredit" }));
    $("pcGrid").after(tradeRecent(""));
  } else {
    $("pcSec").remove();
  }

  // ---------- 차트 ----------
  const palette = ["#6c4cf5", "#f5734c", "#12a1a0", "#e0479e", "#d4a017", "#3b82f6", "#8b5cf6", "#22c55e"];
  if (window.Chart) {
    const css = getComputedStyle(document.documentElement);
    Chart.defaults.color = css.getPropertyValue("--muted").trim();
    Chart.defaults.borderColor = css.getPropertyValue("--line").trim();
    Chart.defaults.font.family = "Pretendard, sans-serif";
  }
  const tooltip = { callbacks: { label: (c) => `${c.dataset.label ?? ""}${c.dataset.label ? ": " : ""}${fmt(c.parsed.y ?? c.parsed.x)}` } };

  // 가로축 날짜는 짧게 (2026-11-14 → 11/14), 툴팁엔 전체 날짜
  const xDate = { ticks: { maxRotation: 0, autoSkip: true, autoSkipPadding: 8, callback(v) {
    const l = String(this.getLabelForValue(v));
    return /^\d{4}-\d{2}-\d{2}$/.test(l) ? `${+l.slice(5, 7)}/${+l.slice(8, 10)}` : l;
  } } };

  // 그래프는 최근 14일만 보여 줌 (기록은 그대로 — 너무 쌓이면 안 읽혀서)
  const RECENT = 14;
  const recent = (labels) => labels.slice(-RECENT);
  function lineChart(id, seriesList) {
    const canvas = $(id);
    const labels = recent([...new Set(seriesList.flatMap((s) => s.points.map((p) => p[0])))].sort());
    if (!labels.length) { canvas.parentElement.replaceWith(empty(t("empty_chart"))); return; }
    new Chart(canvas, {
      type: "line",
      data: {
        labels,
        datasets: seriesList.map((s, i) => {
          const m = Object.fromEntries(s.points);
          const c = palette[i % palette.length];
          return { label: s.name ?? s.title, data: labels.map((l) => m[l] ?? null), spanGaps: true,
                   borderColor: c, backgroundColor: c, tension: 0.25, pointRadius: 2 };
        }),
      },
      options: { maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
                 scales: { x: xDate, y: { ticks: { callback: fmt } } }, plugins: { tooltip } },
    });
  }

  function dailyChart(id, seriesList) {
    const canvas = $(id);
    const diffs = seriesList.map((s) => {
      const out = {};
      for (let i = 1; i < s.points.length; i++) out[s.points[i][0]] = s.points[i][1] - s.points[i - 1][1];
      return { name: s.title, out };
    });
    // 최근 14일만 (너무 쌓이면 안 읽혀서) · 오늘은 아직 하루가 안 끝나 막대가 낮게 나오니 뺌
    const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    const labels = recent([...new Set(diffs.flatMap((d) => Object.keys(d.out)))].filter((l) => l.slice(0, 10) < today).sort());
    if (!labels.length) { canvas.parentElement.replaceWith(empty(t("empty_daily"))); return; }
    new Chart(canvas, {
      type: "bar",
      data: { labels, datasets: diffs.map((d, i) => ({ label: d.name, data: labels.map((l) => d.out[l] ?? null),
                                                         backgroundColor: palette[i % palette.length], borderRadius: 4 })) },
      options: { maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
                 scales: { x: { ...xDate, stacked: true }, y: { stacked: true, ticks: { callback: fmt } } }, plugins: { tooltip } },
    });
  }

  function rankCharts() {
    const ac = $("accountsChart");
    if (ac && !ac.dataset.done && ac.offsetParent) { ac.dataset.done = "1"; lineChart("accountsChart", data.accounts); }
    // 순위 추이: 차트 하나를 골라서(멜론 HOT100·써클 스트리밍 주간 …) 곡별 선 — 날짜 간격이 실제와 같게 빈 날도 칸을 둠
    const rc = $("rankTrend");
    if (rc && !rc.dataset.done && rc.offsetParent) {
      rc.dataset.done = "1";
      const groups = {};
      for (const c of (data.charts || []).filter((c) => c.ranks.length)) (groups[[c.service, c.type].filter(Boolean).join(" ")] ||= []).push(c);
      const lastR = (c) => (c.ranks.length ? c.ranks.at(-1)[1] : 999);
      const ago14 = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10), oldG = (g) => groups[g].every((c) => c.ranks.at(-1)[0] < ago14);  // 2주 넘게 순위 밖인 차트(벅스 옛 기록)는 뒤로
      const names = Object.keys(groups).filter((g) => groups[g].some((c) => c.ranks.length > 1))
        .sort((a, b) => /주간/.test(a) - /주간/.test(b) || oldG(a) - oldG(b) || Math.min(...groups[a].map(lastR)) - Math.min(...groups[b].map(lastR)));
      let pick = names.includes(pref.get("rankTrend", "")) ? pref.get("rankTrend", "") : names[0];
      let chart;
      const hourly = (data.kcharts || {}).hourly || {};
      let mode = "day";  // day: 날짜별(그날 최고 순위) · hour: 오늘 시간별
      const draw = () => {
        const canHour = !/주간/.test(pick) && hourly[pick] && Object.keys(hourly[pick]).length;
        if (!canHour) mode = "day";
        $("rankTrendPick").replaceChildren(...names.map((g) => {
          const b_ = el("button", { type: "button", class: g === pick ? "on" : "" }, tc(g));
          b_.addEventListener("click", () => { pick = g; pref.set("rankTrend", g); draw(); });
          return b_;
        }), ...(canHour ? [el("span", { class: "rt-sep", "aria-hidden": "true" })] : []), ...(canHour ? [["day", t("rt_daily")], ["hour", t("rt_hourly")]].map(([k, label]) => {
          const b_ = el("button", { type: "button", class: `rt-mode${k === mode ? " on" : ""}` }, label);
          b_.addEventListener("click", () => { mode = k; draw(); });
          return b_;
        }) : []));
        $("rankTrendNote").textContent = mode === "hour" ? t("rt_hourly_note") : (/주간/.test(pick) ? "" : t("rt_daily_note"));
        // KC_PEAK_V1 (12/31): 고른 차트의 곡별 최고 순위와 날짜
        const peak = groups[pick].map((c) => [c.song, ...c.ranks.reduce((m, r) => (r[1] < m[1] ? r : m))]).sort((a, b) => a[2] - b[2]);
        $("rankTrendNote").append(el("span", { class: "rt-peak" }, `${t("rt_best")} · ${peak.map(([n, d, r]) => `${n} ${t("rank", { n: r })} (${+d.slice(5, 7)}/${+d.slice(8)})`).join(" · ")}`));
        const series = groups[pick];
        let labels, keys, rowsOf;
        if (mode === "hour") {
          const last = Math.max(...Object.values(hourly[pick]).flatMap((hs) => hs.map((x) => +x[0])));
          keys = Array.from({ length: last + 1 }, (_, h) => String(h).padStart(2, "0"));
          labels = keys.map((h) => `${+h}${t("rt_h")}`);
          rowsOf = (c) => (hourly[pick][c.song] || []);
        } else {
          const ds = series.flatMap((c) => c.ranks.map((r) => r[0])).sort();
          keys = [];
          for (let d = new Date(`${ds[0]}T00:00:00Z`); d <= new Date(`${ds.at(-1)}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) keys.push(d.toISOString().slice(0, 10));
          if (!/주간/.test(pick) && !oldG(pick)) keys = recent(keys);  // 일간은 최근 14일 (주간은 그대로)
          labels = keys.map((d) => d.slice(5).replace("-", "/"));
          rowsOf = (c) => c.ranks;
        }
        if (chart) chart.destroy();
        chart = new Chart(rc, {
          type: "line",
          data: { labels,
                  datasets: [...series.map((c, i) => { const m = Object.fromEntries(rowsOf(c)); return {
                    label: c.song, data: keys.map((l) => m[l] ?? null), spanGaps: mode !== "day" ? false : oldG(pick) ? 4 : true,
                    borderColor: palette[i % palette.length], backgroundColor: palette[i % palette.length], tension: 0.2, pointRadius: 3 }; })] },
          options: { maintainAspectRatio: false, interaction: { mode: "nearest", intersect: false },
                     plugins: { legend: { position: "bottom", labels: { boxWidth: 10, font: { size: 11 } } },
                                tooltip: { callbacks: { label: (x) => `${x.dataset.label} ${t("rank", { n: x.parsed.y })}` } } },
                     scales: { x: { ticks: { maxRotation: 0, autoSkip: true, autoSkipPadding: 12 } }, y: { reverse: true, ticks: { precision: 0 } } } },
        });
      };
      if (names.length) draw();
    }
    // 하루 재생 수: 곡별 막대 (Spotify)
    const pc = $("playTrend");
    if (pc && !pc.dataset.done && pc.offsetParent) {
      pc.dataset.done = "1";
      const series = (data.charts || []).filter((c) => (c.streams || []).length && /Spotify/.test(c.service));
      const labels = recent([...new Set(series.flatMap((c) => c.streams.map((r) => r[0])))].sort());
      new Chart(pc, {
        type: "bar",
        data: { labels: labels.map((d) => d.slice(5).replace("-", "/")),
                datasets: series.map((c, i) => { const m = Object.fromEntries(c.streams); return {
                  label: c.song, data: labels.map((l) => m[l] ?? null), backgroundColor: palette[i % palette.length], borderRadius: 3 }; }) },
        options: { maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
                   plugins: { legend: { position: "bottom", labels: { boxWidth: 10, font: { size: 11 } } } },
                   scales: { x: { stacked: true }, y: { stacked: true, ticks: { callback: (v) => compact.format(v) } } } },
      });
    }
  }

  drawers.overview = () => {};  // 구독자 추이는 응원 탭 '지금 현황'으로 옮김
  drawers.cheer = rankCharts;
  drawers.videos = () => { lineChart("mvChart", data.mvs); dailyChart("mvDailyChart", data.mvs); };
  // MV 그래프: 누적 / 일일 증가량 중 하나만
  $("mvChartSeg")?.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-c]"); if (!b) return;
    $("mvChartSeg").querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
    $("mvChartSec").querySelectorAll(".chart-box[data-c]").forEach((x) => { x.hidden = x.dataset.c !== b.dataset.c; });
  });

  openRoute = () => {
    const [head, a, b, c, d] = route();
    if (head === "member") {
      const m = data.members.find((x) => x.name.toLowerCase() === (a || "").toLowerCase() || x.ko === a);
      if (m && !dlg.open) openMember(m);
    } else if (head === "ep") {
      const box = document.getElementById(`ep-${a}-${b}`);
      if (box) {
        box.hidden = false;
        if (!box.classList.contains("on")) box.querySelector("summary").click();
        setTimeout(() => $("epPanel").scrollIntoView({ block: "start" }), 50);
      }
    } else if (head === "cmp") {
      const x = cmpEps.find((e) => e.ep.date === a && e.ep.show === b);
      if (x && !cmpDlg.open) openCompare(x.ep, x.cams, [c, d]);
    }
  };
  showTab();
  openRoute();
})();

// 📱 ON:SOUL 앱 안에서 문식당 링크 → 문식당 앱(moonsikdang://)이 있으면 열고, 없으면 스토어(출시 전이면 웹 문식당 그대로)
(() => {
  const C = window.Capacitor;
  if (!(C && C.isNativePlatform && C.isNativePlatform())) return;
  const IOS = C.getPlatform && C.getPlatform() === "ios";
  // 12/31 문식당 앱스토어 출시. 1.0은 iOS 16·17에서 켜지지 않아 그 기기는 웹 문식당 그대로 — 1.0.1이 나오면 OLD 지우기
  const OLD = /iPhone OS 1[67]_/.test(navigator.userAgent);
  const STORE = IOS ? (OLD ? "" : "https://apps.apple.com/app/id6848460427") : "https://play.google.com/store/apps/details?id=com.a2osoultracker.moonsikdang";
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('a[href*="menu.html"]');
    if (!a) return;
    e.preventDefault();
    const web = a.href;
    let left = false;
    const off = () => { if (document.hidden) left = true; };
    document.addEventListener("visibilitychange", off);
    location.href = "moonsikdang://open";
    setTimeout(() => { document.removeEventListener("visibilitychange", off); if (!left && !document.hidden) location.href = STORE || web; }, 1200);
  }, true);
})();
