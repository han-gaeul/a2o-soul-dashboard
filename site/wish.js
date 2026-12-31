// WISH_V1 (12/31) 🌕 2027 소원 나무 (1/7~1/10) — 손그림·글꼴은 newyear.js와 같은 코드. 문구는 [ko,en,ja,zh,es,id,th,pt,fil,vi] 순서
(() => {
  const LS = ["ko","en","ja","zh","es","id","th","pt","fil","vi"];
  const T = {
    title: ["2027 소원 나무"], sub: ["최애 보름달 아래에서 새해 소원 하나를 빌어 보세요"], name: ["소원지에 쓸 이름"], ph: ["닉네임"], need: ["닉네임을 써 주세요"], start: ["소원 빌러 가기"],
    until: ["1/7부터 1/10 23:59까지 걸 수 있어요 (한국 시간)"], soon: ["1월 7일 0시에 열려요!"], end: ["2027 소원 나무가 끝났어요"], endsub: ["함께해 주셔서 고마워요. 모두의 소원이 이루어지길!"],
    q0: ["어떤 보름달을 띄울까요?"], q1: ["무슨 소원을 빌까요?"], q2: ["소원지 색을 골라요"], wait: ["나무에 소원을 거는 중…"],
    who: ["{n}의 소원"], same: ["{k}명이 같은 소원을 빌었어요"], hope: ["소원이 이루어질 거예요!"], cta: ["나도 소원 빌기"], fan: ["팬이 만든 재미용 카드예요"], redo: ["🌕 다른 소원 빌기"],
    list: ["나무에 걸린 소원"], cnt: ["{k}명"], mine: ["내 소원"],
    hold: ["이미지를 길게 눌러도 저장돼요"], save: ["이미지 저장"], x: ["X에 올리기"], xhint: ["공유 창에서 X를 골라 주세요. 글은 복사해 뒀으니 비어 있으면 붙여넣기!"], copy: ["링크 복사"], copied: ["링크를 복사했어요"],
    text: ["2027 소원 나무에 소원을 걸었어요"], app: ["음방 시작과 투표 마감을 알림으로 받아 보세요"], get: ["앱 받기"], home: ["ON:SOUL 둘러보기"], foot: ["팬이 만든 재미용 놀이예요"]
  };
  const WISH = [["win", ["A2O SOUL 음방 1위 하게 해 주세요"]], ["concert", ["콘서트에서 만나게 해 주세요"]], ["health", ["멤버들 모두 건강하게 해 주세요"]], ["visit", ["우리 동네에도 와 주세요"]], ["fansign", ["팬싸 당첨되게 해 주세요"]], ["card", ["최애 포카 나오게 해 주세요"]], ["songs", ["새 노래 많이 듣게 해 주세요"]], ["me", ["나도 많이 행복하게 해 주세요"]]];
  const M = [["moon", "MOON", "문"], ["sora", "SORA", "소라"], ["seoha", "SEOHA", "서하"], ["teo", "TEO", "테오"], ["gaku", "GAKU", "가쿠"], ["june", "JUNE", "준"], ["hansung", "HANSUNG", "한성"], ["lucien", "LUCIEN", "루시엔"], ["see-one", "SEE-ONE", "시원"], ["alure", "ALURE", "알루어"], ["tai", "TAI", "타이"], ["sono", "SONO", "소노"], ["zai", "ZAI", "자이"], ["ayden", "AYDEN", "에이든"], ["zet", "ZET", "제트"]];
  const NAMES = { ko: "한국어", en: "English", ja: "日本語", zh: "中文", es: "Español", id: "Indonesia", th: "ไทย", pt: "Português", fil: "Filipino", vi: "Tiếng Việt" };
  const URL_ = "https://a2osoul-tracker.com/wish.html?src=wish";
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* 무시 */ } } };
  const $ = (id) => document.getElementById(id);
  const el = (tag, a = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(a)) k === "onclick" ? (n.onclick = v) : n.setAttribute(k, v); n.append(...kids.filter((x) => x != null)); return n; };
  let LANG = (() => {
    const q = new URLSearchParams(location.search).get("lang"), s = ls.get("lang");
    if (LS.includes(q)) return q; if (LS.includes(s)) return s;
    for (const l of navigator.languages || [navigator.language || "ko"]) { const c = l.toLowerCase().split("-")[0]; if (LS.includes(c)) return c; if (c === "tl") return "fil"; }
    return "en";
  })();
  const pick = (a) => a[LS.indexOf(LANG)] ?? a[1] ?? a[0];
  const t = (k, v = {}) => pick(T[k]).replace(/\{(\w)\}/g, (_, x) => v[x]);
  const mname = (m) => (LANG === "ko" ? `${m[1]} ${m[2]}` : m[1]);
  const TEST = !/a2osoul-tracker\.com$/.test(location.hostname) && new URLSearchParams(location.search).get("d");  // 미리보기에서 날짜 바꿔 보기
  const today = TEST || new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
  const OPEN = () => today <= "2027-01-10", SOON = () => today < "2027-01-07";
  const C = window.Capacitor, NATIVE = !!(C && C.isNativePlatform && C.isNativePlatform()), UA = navigator.userAgent;
  const PHONE = /Android|iPhone|iPad|iPod/i.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);

  // ---- 방문·이벤트 세기: 본 사이트와 같은 방식 (기기마다 하루 한 번, 이름은 보내지 않음)
  const LIVE = /a2osoul-tracker\.com$/.test(location.hostname) && ls.get("no_stat") !== "1" && !navigator.webdriver && !/bot|crawl|spider|preview/i.test(UA);
  const post = (p, b) => fetch("https://push.a2osoul-tracker.com" + p, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(b), keepalive: true });
  if (LIVE && ls.get("dv_day") !== today) {
    const first = ls.get("dv_first"), src = (new URLSearchParams(location.search).get("src") || "").toLowerCase();
    let rh = ""; try { rh = document.referrer ? new URL(document.referrer).hostname : ""; } catch (_) { /* 무시 */ }
    const ref = /^[a-z0-9_-]{1,16}$/.test(src) ? src : /(^|\.)(t\.co|twitter\.com|x\.com)$/.test(rh) ? "x" : !rh || rh === location.hostname ? "direct" : "other";
    post("/hit", { new: first ? 0 : 1, age: first ? Math.max(0, Math.round((Date.parse(today) - Date.parse(first)) / 864e5)) || 0 : 0, ref, lang: LANG, rh: ref === "other" ? rh.replace(/^www\./, "").slice(0, 60) : undefined,
      mode: matchMedia("(display-mode: standalone)").matches || navigator.standalone ? "app" : /KAKAOTALK/i.test(UA) ? "kakao" : /Instagram/i.test(UA) ? "instagram" : /\bLine\//i.test(UA) ? "line" : /NAVER\(inapp/i.test(UA) ? "naver" : /FBAN|FBAV/i.test(UA) ? "facebook" : /; wv\)|Twitter/i.test(UA) ? "inapp" : "web",
      type: /iPad|Tablet/i.test(UA) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "tablet" : /Mobi|Android|iPhone/i.test(UA) ? "mobile" : "pc" })
      .then((r) => { if (r.ok) { ls.set("dv_day", today); if (!first) ls.set("dv_first", today); } }).catch(() => {});
  }
  const ev = (k) => {
    if (!LIVE) return;
    const key = "ev_" + today, seen = (ls.get(key) || "").split("|").filter(Boolean);
    if (seen.includes(k)) return;
    ls.set(key, [...seen, k].join("|")); post("/ev", { k }).catch(() => {});
  };

  // ---- 눈
  {
    const c = $("snow"), x = c.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)").matches; let W, H, F = [];
    const size = () => { W = c.width = innerWidth; H = c.height = innerHeight; F = Array.from({ length: Math.min(60, Math.round(W / 9)) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.4, v: 0.25 + Math.random() * 0.7, p: Math.random() * 6 })); };
    const draw = () => { x.clearRect(0, 0, W, H); x.fillStyle = "rgba(255,255,255,.42)"; for (const f of F) { f.y += f.v; f.p += 0.01; if (f.y > H + 4) f.y = -4; x.beginPath(); x.arc(f.x + Math.sin(f.p) * 12, f.y, f.r, 0, 7); x.fill(); } };
    size(); addEventListener("resize", () => { if (innerWidth !== W) size(); if (still) draw(); });
    if (still) draw(); else (function loop() { if (!document.hidden) draw(); requestAnimationFrame(loop); })();
  }

  // ---- 카드 그리기 (손그림 느낌 — 선을 조금씩 흔들어 그림. SANTA_V2 12/24)
  const FONTS = { ko: ["Ownglyph PDH", "", 1.3], ja: ["Kiwi Maru", "kiwi-maru@5.3.2/500.css", 0.94], zh: ["ZCOOL KuaiLe", "zcool-kuaile@5.3.1/400.css", 1.02], th: ["Itim", "itim@5.3.1/400.css", 1.08], en: ["Patrick Hand", "patrick-hand@5.3.1/400.css", 1.12] };
  let FF = "", K = 1, WT = 700; const cssP = {};
  const setFont = () => {
    const [n, css, k] = FONTS[LANG] || FONTS.en; K = k; WT = LANG === "zh" || LANG === "ko" ? 400 : 700; FF = `"${n}", "Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", "Noto Sans Thai", sans-serif`;
    document.documentElement.style.setProperty("--hand", FF); document.documentElement.style.setProperty("--wt", WT);
    if (!css) return Promise.resolve();  // 한국어: 온글잎 박다현체 (fonts/OwnglyphPDH.ttf — 고치지 않은 원본, newyear.html의 @font-face)
    cssP[css] ||= new Promise((ok) => { const l = el("link", { rel: "stylesheet", href: "https://cdn.jsdelivr.net/npm/@fontsource/" + css }); l.onload = l.onerror = ok; document.head.append(l); });
    return cssP[css];
  };
  const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  // NY_FAST_V1 (12/31): 예비 글꼴(프리텐다드 조각)이 늦게 오면 카드가 7초까지 안 나오던 것 → 손글씨 글꼴만 최대 5초, 예비 글꼴은 1초만 기다림
  const cap = (p, ms) => Promise.race([Promise.resolve(p).catch(() => {}), new Promise((r) => setTimeout(r, ms))]);
  const fonts = (s) => Promise.all([cap(setFont().then(() => document.fonts.load(`${WT} 40px "${(FONTS[LANG] || FONTS.en)[0]}"`, s)), 5000), cap(document.fonts.load(`700 40px "Pretendard Variable"`, s), 1000)]);
  const INK = "#5b4640", RED = "#ea6a62", CREAM = "#fffaf0", YEL = "#f9d777", GRN = "#7dbb92", BLU = "#9cc3ea", PINK = "#f7b7c0", LAV = "#8f7fd6";
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const canvas = (W, H) => { const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"); return [c, x]; };
  const EL = (cx, cy, a, b = a) => `M${cx - a},${cy}a${a},${b} 0 1,1 ${a * 2},0a${a},${b} 0 1,1 ${-a * 2},0Z`;
  const RR = (a, b, w, h, r) => `M${a + r},${b}H${a + w - r}Q${a + w},${b} ${a + w},${b + r}V${b + h - r}Q${a + w},${b + h} ${a + w - r},${b + h}H${a + r}Q${a},${b + h} ${a},${b + h - r}V${b + r}Q${a},${b} ${a + r},${b}Z`;
  const HEART = (cx, cy, s) => `M${cx},${cy + 9 * s}C${cx - 16 * s},${cy - 2 * s} ${cx - 8 * s},${cy - 13 * s} ${cx},${cy - 5 * s}C${cx + 8 * s},${cy - 13 * s} ${cx + 16 * s},${cy - 2 * s} ${cx},${cy + 9 * s}Z`;
  const STAR = (cx, cy, r) => "M" + Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? r * 0.5 : r, g = i * Math.PI / 5; return `${cx + Math.sin(g) * q},${cy - Math.cos(g) * q}`; }).join("L") + "Z";
  // SVG 경로 글자를 직접 점으로 풀기 (브라우저 getPointAtLength가 느려서) — 쓰는 명령: M L H V Q T C A a Z
  const flatC = new Map();
  const flat = (d) => {
    let o = flatC.get(d); if (o) return o; o = []; let cx = 0, cy = 0, sx = 0, sy = 0, qx = 0, qy = 0, first = true;
    const line = (X, Y) => { o.push([X, Y]); cx = X; cy = Y; }, curve = (f, l) => { const n = Math.max(4, Math.min(140, Math.ceil(l / 9))); for (let i = 1; i <= n; i++) o.push(f(i / n)); [cx, cy] = o[o.length - 1]; };
    const arc = (rx, ry, big, sw, X, Y) => {
      const dx = (cx - X) / 2, dy = (cy - Y) / 2, l = dx * dx / (rx * rx) + dy * dy / (ry * ry); if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
      const q = Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * dy * dy - ry * ry * dx * dx) / (rx * rx * dy * dy + ry * ry * dx * dx))) * (big === sw ? -1 : 1), ux = q * rx * dy / ry, uy = -q * ry * dx / rx, mx = ux + (cx + X) / 2, my = uy + (cy + Y) / 2;
      const t0 = Math.atan2((dy - uy) / ry, (dx - ux) / rx); let dt = Math.atan2((-dy - uy) / ry, (-dx - ux) / rx) - t0; if (sw && dt <= 0) dt += Math.PI * 2; if (!sw && dt >= 0) dt -= Math.PI * 2;
      curve((k) => [mx + rx * Math.cos(t0 + dt * k), my + ry * Math.sin(t0 + dt * k)], Math.abs(dt) * (rx + ry) / 2);
    };
    for (const [, c, args] of d.matchAll(/([MLHVQTCAaZz])([^MLHVQTCAaZz]*)/g)) {
      const v = (args.match(/-?[\d.]+(?:e-?\d+)?/g) || []).map(Number);
      if (c === "M" || c === "L") for (let i = 0; i < v.length; i += 2) { line(v[i], v[i + 1]); if (c === "M" && first) { sx = cx; sy = cy; first = false; } }
      else if (c === "H") v.forEach((X) => line(X, cy)); else if (c === "V") v.forEach((Y) => line(cx, Y));
      else if (c === "Q" || c === "T") { const st = c === "Q" ? 4 : 2; for (let i = 0; i < v.length; i += st) { const x0 = cx, y0 = cy, [X, Y] = v.slice(i + st - 2, i + st); if (c === "Q") { qx = v[i]; qy = v[i + 1]; } else { qx = 2 * cx - qx; qy = 2 * cy - qy; } const ax = qx, ay = qy; curve((k) => [(1 - k) ** 2 * x0 + 2 * k * (1 - k) * ax + k * k * X, (1 - k) ** 2 * y0 + 2 * k * (1 - k) * ay + k * k * Y], Math.hypot(ax - x0, ay - y0) + Math.hypot(X - ax, Y - ay)); } }
      else if (c === "C") for (let i = 0; i < v.length; i += 6) { const x0 = cx, y0 = cy, [a1, b1, a2, b2, X, Y] = v.slice(i, i + 6); curve((k) => { const m = 1 - k; return [m ** 3 * x0 + 3 * m * m * k * a1 + 3 * m * k * k * a2 + k ** 3 * X, m ** 3 * y0 + 3 * m * m * k * b1 + 3 * m * k * k * b2 + k ** 3 * Y]; }, Math.hypot(a1 - x0, b1 - y0) + Math.hypot(a2 - a1, b2 - b1) + Math.hypot(X - a2, Y - b2)); }
      else if (c === "A" || c === "a") for (let i = 0; i < v.length; i += 7) arc(v[i], v[i + 1], v[i + 3], v[i + 4], v[i + 5] + (c === "a" ? cx : 0), v[i + 6] + (c === "a" ? cy : 0));
      else if (Math.hypot(cx - sx, cy - sy) > 0.5) line(sx, sy);
    }
    if (flatC.size < 4000) flatC.set(d, o); return o;
  };
  const pts = (d, j) => {  // 길이를 따라 점을 찍고 느린 물결로 흔듦
    const F = flat(d), D = [0]; for (let i = 1; i < F.length; i++) D.push(D[i - 1] + Math.hypot(F[i][0] - F[i - 1][0], F[i][1] - F[i - 1][1]));
    const L = D[D.length - 1], n = Math.max(6, Math.round(L / 7)), o = [], z = /z\s*$/i.test(d), q = [rnd() * 6, rnd() * 6, rnd() * 6, rnd() * 6]; let e = 1;
    for (let i = 0; i <= n; i++) { const l = L * i / n; while (e < F.length - 1 && D[e] < l) e++; const g = D[e] - D[e - 1] || 1, k = Math.min(1, Math.max(0, (l - D[e - 1]) / g)), X = F[e - 1][0] + (F[e][0] - F[e - 1][0]) * k, Y = F[e - 1][1] + (F[e][1] - F[e - 1][1]) * k, f = z ? Math.min(1, i / 4, (n - i) / 4) : 1; o.push([X + f * j * (Math.sin(l / 21 + q[0]) + 0.5 * Math.sin(l / 8 + q[1])), Y + f * j * (Math.sin(l / 24 + q[2]) + 0.5 * Math.sin(l / 9 + q[3]))]); }
    return o;
  };
  const trace = (x, o, z) => { x.beginPath(); o.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); if (z) x.closePath(); };
  const P = (x, d, { f, s = INK, w = 5, j = 1.5, tex = 1 } = {}) => {  // 채우기 + 크레용 결 + 두 번 그은 선
    x.lineCap = x.lineJoin = "round";
    for (const u of d.match(/M[^M]+/g)) {
      const z = /z\s*$/i.test(u.trim()), o = pts(u.trim(), j);
      if (f) {
        trace(x, o, true); x.fillStyle = f; x.fill();
        if (tex) { const X = o.map((p) => p[0]), Y = o.map((p) => p[1]), a = Math.min(...X), b = Math.min(...Y), W = Math.max(...X) - a, H = Math.max(...Y) - b; x.save(); x.clip(); x.lineWidth = 2.2; const n = Math.min(420, W * H / 130 * tex), A1 = new Path2D(), A2 = new Path2D(); for (let i = 0; i < n; i++) { const px = a + rnd() * W, py = b + rnd() * H, q = 6 + rnd() * 16, T = rnd() < 0.62 ? A1 : A2; T.moveTo(px, py); T.lineTo(px + q, py - q * 0.8); } x.strokeStyle = "rgba(255,255,255,.3)"; x.stroke(A1); x.strokeStyle = "rgba(91,70,64,.06)"; x.stroke(A2); x.restore(); }
      }
      if (s) { x.strokeStyle = s; x.lineWidth = w; trace(x, o, z); x.stroke(); x.globalAlpha *= 0.4; x.lineWidth = w * 0.5; trace(x, pts(u.trim(), j * 1.9), z); x.stroke(); x.globalAlpha /= 0.4; }
    }
  };
  const puff = (x, C, f = "#fff", w = 5, extra) => {  // 몽실몽실한 덩어리: 원 여러 개를 하나로 합친 모양
    const D = C.map(([a, b, r]) => EL(a, b, r)); if (w) for (const d of D) P(x, d, { f: INK, s: INK, w, tex: 0, j: 1 }); if (extra) extra(true); for (const [a, b, r] of C) { x.fillStyle = f; trace(x, pts(EL(a, b, r - w * 0.35), 0.8), true); x.fill(); } if (extra) extra(false);
  };
  const ink = (x, s, a, y) => {  // 가는 한글 손글씨만 살짝 두껍게
    x.fillText(s, a, y); const px = parseFloat((x.font.match(/([\d.]+)px/) || [])[1]) || 0; if (LANG !== "ko" || px < 34) return;
    x.save(); x.strokeStyle = x.fillStyle; x.lineWidth = Math.min(1.8, px * 0.028); x.lineJoin = "round"; x.strokeText(s, a, y); x.restore();
  };
  const fit = (x, s, w, size, weight = 700, min = 20) => { size *= K; do { x.font = `${WT} ${size}px ${FF}`; } while (x.measureText(s).width > w && (size -= 1) >= min); let o = s; while (x.measureText(o).width > w && o.length > 2) o = o.slice(0, -2) + "…"; return o; };
  const wrap = (x, str, w) => {  // 띄어쓰기 단위, 긴 덩어리(일본어·중국어·태국어)는 글자 단위
    const out = []; for (const para of str.split("\n")) { let line = "";
      for (const tok of para.split(/(\s+)/)) { if (x.measureText(line + tok).width <= w) { line += tok; continue; } if (line.trim() && x.measureText(tok).width <= w) { out.push(line.trim()); line = tok.trimStart(); continue; }
        for (const ch of (window.Intl && Intl.Segmenter ? [...new Intl.Segmenter(LANG).segment(tok)].map((q) => q.segment) : [...tok])) { if (x.measureText(line + ch).width > w && line) { out.push(line.trim()); line = ""; } line += ch; } }
      if (line.trim()) out.push(line.trim()); } return out;
  };
  const photo = (x, im, a, b, w, h) => {
    P(x, RR(a - 14, b - 14, w + 28, h + 28, 30), { f: "#fff", w: 6, j: 1.8, tex: 0 }); x.save(); trace(x, pts(RR(a, b, w, h, 22), 1.6), true); x.clip(); x.fillStyle = "#39437f"; x.fillRect(a, b, w, h);
    if (im) { const k = Math.max(w / im.width, h / im.height); x.drawImage(im, a + (w - im.width * k) / 2, b, im.width * k, im.height * k); } x.restore(); P(x, RR(a, b, w, h, 22), { w: 4, j: 1.6 });
  };
  const pill = (x, str, a, b, w, h, size, f = YEL, col = INK) => { P(x, RR(a, b, w, h, h / 2 - 2), { f, w: 5, j: 1.5, tex: 0.7 }); x.fillStyle = col; x.textAlign = "center"; x.textBaseline = "middle"; ink(x, fit(x, str, w - 44, size), a + w / 2, b + h / 2 + 2); x.textBaseline = "alphabetic"; };
  const text = (x, s, a, y, w, size, col = INK, al = "center", halo = "#fff") => { x.textAlign = al; const o = fit(x, s, w, size); if (halo) { x.lineJoin = "round"; x.strokeStyle = halo; x.lineWidth = Math.max(7, size * 0.17); x.strokeText(o, a, y); } x.fillStyle = col; ink(x, o, a, y); return x.measureText(o).width; };
  const toPng = (c) => { const b = atob(c.toDataURL("image/png").split(",")[1]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Blob([u], { type: "image/png" }); };
  const PAPER = ["#f7b7c0", "#f9d777", "#a9dcc3", "#a9cdf0", "#cbbcf2"], TAGS_ = ["#f7b7c0", "#f9d777", "#a9dcc3", "#a9cdf0", "#cbbcf2", "#f6a868", "#fff3d6"], NIGHT = "#2c3566", LOW = { sono: 1 };
  const night = (x, W, H, seed) => {
    sd = seed * 97 + 13; const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#28305f"); g.addColorStop(0.55, "#4d5796"); g.addColorStop(1, "#9a8fc4"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.lineWidth = 3; for (let i = 0; i < W * H / 1000; i++) { const a = rnd() * W, b = rnd() * H, q = 10 + rnd() * 26; x.strokeStyle = `rgba(255,255,255,${0.02 + rnd() * 0.07})`; x.beginPath(); x.moveTo(a, b); x.lineTo(a + q, b - q * 0.55); x.stroke(); }
    for (let i = 0; i < W / 16; i++) P(x, STAR(rnd() * W, rnd() * H * 0.62, 3 + rnd() * 6), { f: "#fff6cf", s: null, tex: 0 });
  };
  const moon = (x, im, cx, cy, r, low) => {  // 최애가 들어간 보름달
    const g = x.createRadialGradient(cx, cy, r * 0.8, cx, cy, r * 1.7); g.addColorStop(0, "rgba(255,240,180,.6)"); g.addColorStop(1, "rgba(255,240,180,0)"); x.fillStyle = g; x.fillRect(cx - r * 1.8, cy - r * 1.8, r * 3.6, r * 3.6);
    P(x, EL(cx, cy, r + 16), { f: "#ffe9a3", s: "#e0b64d", w: 6, tex: 0.8 }); if (!im) { for (const [a, b, q] of [[-0.3, -0.25, 0.2], [0.35, 0.1, 0.15], [-0.1, 0.42, 0.13]]) P(x, EL(cx + a * r, cy + b * r, q * r), { f: "#f7d67c", s: null, tex: 0 }); return; }
    x.save(); trace(x, pts(EL(cx, cy, r), 1.4), true); x.clip(); x.fillStyle = "#39437f"; x.fillRect(cx - r, cy - r, r * 2, r * 2); const k = Math.max(2 * r / im.width, 2 * r / im.height), h = im.height * k; x.drawImage(im, cx - im.width * k / 2, cy - r - (h - 2 * r) * (low ? 0.88 : 0.05), im.width * k, h); x.restore(); P(x, EL(cx, cy, r), { s: "#e0b64d", w: 5, j: 1.4 });
  };
  const tag = (x, cx, cy, s, f, rot, mine) => { x.save(); x.translate(cx, cy); x.rotate(rot * Math.PI / 180); x.scale(s, s); P(x, "M0,-24V-4", { w: 3.5, s: "#e9dfc8" }); P(x, "M-20,12L0,-6L20,12V68H-20Z", { f, w: 4.5, tex: 0.5 }); P(x, EL(0, 10, 4), { f: "#fff", w: 2.5, tex: 0 }); mine ? P(x, HEART(0, 42, 1.2), { f: "#e8646b", w: 3, tex: 0 }) : P(x, "M-10,30H10M-10,42H10M-10,54H4", { w: 2.8, s: "rgba(91,70,64,.5)" }); x.restore(); };
  // 나무 — (cx, by) 밑동, s 배율. n = 걸린 소원지 수
  const wtree = (x, cx, by, s, n, seed) => {
    x.save(); x.translate(cx, by); x.scale(s, s); sd = 99;
    P(x, "M-60,0C-34,-90 -40,-180 -120,-262M44,0C32,-120 60,-200 150,-280M0,-160C4,-240 14,-300 8,-360", { s: "#6d4d3c", w: 30 }); P(x, "M-70,6C-30,-60 -38,-180 -4,-300C22,-180 26,-60 74,6Z", { f: "#a97c58" });
    puff(x, [[-190, -300, 96], [-96, -402, 112], [34, -436, 112], [152, -376, 104], [214, -286, 82], [-40, -300, 118], [84, -300, 100], [-250, -238, 58]], "#f4b6cb", 6);
    for (let i = 0; i < 60; i++) { const a = rnd() * Math.PI * 2, q = Math.sqrt(rnd()); P(x, EL(-10 + Math.cos(a) * q * 230, -336 + Math.sin(a) * q * 150, 5 + rnd() * 6), { f: rnd() < 0.5 ? "#fbd8e4" : "#ea9ab8", s: null, tex: 0 }); }
    const at = []; for (let k = 0; k < 400 && at.length < n; k++) { const a = rnd() * Math.PI * 2, q = Math.sqrt(rnd()), X = -14 + Math.cos(a) * q * 226, Y = -330 + Math.sin(a) * q * 140; if (at.every(([u, v]) => Math.hypot((u - X) * 1.25, v - Y) > 66)) at.push([X, Y]); }
    at.sort((a, b) => a[1] - b[1]).forEach(([a, b], i) => tag(x, a, b, 0.92, TAGS_[(i * 3 + seed) % TAGS_.length], (i * 37) % 15 - 7)); x.restore();
  };
  const ground = (x, W, y, H) => { P(x, `M-20,${y + 30}Q${W * 0.25},${y - 26} ${W * 0.5},${y}Q${W * 0.78},${y + 26} ${W + 20},${y - 14}V${H + 30}H-20Z`, { f: "#5d7d73" }); };
  // 앞에 크게 보이는 내 소원지
  const slip = (x, r, a, b, w, h, k) => {
    x.save(); x.translate(a + w / 2, b + h / 2); x.rotate(-0.022); x.translate(-w / 2, -h / 2); P(x, RR(10, 12, w, h, 26), { f: "rgba(30,34,70,.28)", s: null, tex: 0 }); P(x, RR(0, 0, w, h, 26), { f: PAPER[r.c], w: 6, tex: 0.7 }); P(x, RR(20, 20, w - 40, h - 40, 18), { s: "rgba(91,70,64,.35)", w: 3.5, j: 1.2 }); P(x, EL(w / 2, 4, 15), { f: "#fff", w: 5, tex: 0 }); P(x, `M${w / 2},4C${w / 2 - 26},-34 ${w / 2 + 26},-52 ${w / 2 + 6},-84`, { s: "#e8646b", w: 6 });
    x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#8a5a52"; ink(x, fit(x, t("who", { n: r.n }), w - 120, 38), w / 2, 70); let fs = 60 * K, L; const s = pick(WISH[r.w][1]), set = () => { x.font = `${WT} ${fs}px ${FF}`; }; set(); while (x.measureText(s).width > w - 100 && fs > 46) { fs -= 1; set(); } L = [s];  // 한 줄 먼저, 안 들어가면 두 줄
    if (x.measureText(s).width > w - 100) { fs = 48; do { set(); L = wrap(x, s, w - 110); } while (L.length > 2 && (fs -= 1) > 26); }
    x.fillStyle = INK; L.forEach((q, i) => ink(x, q, w / 2, h / 2 + 8 + (i - (L.length - 1) / 2) * fs * 1.2)); x.fillStyle = "#c2453f"; ink(x, fit(x, "♥ " + (k > 1 ? t("same", { k: k.toLocaleString() }) : t("hope")) + " ♥", w - 120, 32), w / 2, h - 52); x.restore(); x.textBaseline = "alphabetic";
  };
  const draw = async (r, k = 0) => {
    const W = 1080, H = 1350, [c, x] = canvas(W, H), m = M[r.m], im = await load(`img/santa/${m[0]}.webp`); await fonts(pick(WISH[r.w][1]) + r.n + mname(m) + ["title", "who", "same", "hope", "cta", "fan"].map((q) => t(q)).join("") + "0123456789,♥ a2osoul-tracker.com");
    night(x, W, H, 5); text(x, t("title"), W / 2, 116, W - 160, 88, "#fff6d8", "center", null); ground(x, W, 800, H); wtree(x, 382, 838, 1.04, 13, r.w); moon(x, im, 836, 372, 168, LOW[m[0]]); text(x, mname(m), 836, 616, 360, 52, "#fff6d8", "center", null);
    slip(x, r, 100, 876, W - 200, 286, k); pill(x, `${t("cta")}  a2osoul-tracker.com`, 72, 1212, W - 144, 72, 34, LAV, "#fff"); text(x, t("fan"), W / 2, 1326, W - 160, 22, "#fff", "center", null); return c;
  };
  const wide = async (r) => { const W = 1200, H = 630, [c, x] = canvas(W, H), m = M[r.m]; night(x, W, H, 5); ground(x, W, 540, H); wtree(x, 330, 572, 0.96, 13, r.w); moon(x, await load(`img/santa/${m[0]}.webp`), 906, 330, 150, LOW[m[0]]); text(x, t("title"), 906, 112, 540, 76, "#fff6d8", "center", null); pill(x, t("cta"), 716, 522, 380, 62, 33, LAV, "#fff"); text(x, "a2osoul-tracker.com · " + t("fan"), W / 2, 616, W - 120, 21, "#fff", "center", null); return c; };
  setFont(); window.__ws = { draw, wide, canvas, night, moon, wtree, ground, slip, text, pill, fonts, load, M };

  // ---- 화면
  const app = $("app"), show = (...n) => { app.replaceChildren(...n.filter((x) => x != null)); scrollTo(0, 0); };
  const ok = (r) => r && M[r.m] && WISH[r.w] && PAPER[r.c];
  let cur = null; try { cur = JSON.parse(ls.get("ws27") || "null"); } catch (_) { cur = null; } if (!ok(cur)) cur = null;
  let nm = (cur && cur.n) || "", at = "home", a_ = {}, keep = null, dist = null;
  const hero = () => { const [c, x] = canvas(700, 560); c.className = "hero"; c.setAttribute("aria-hidden", "true"); sd = 4242; moon(x, null, 560, 120, 74); x.save(); wtree(x, 330, 540, 0.98, 12, 1); x.restore(); return c; };
  const home = () => {
    at = "home"; const er = el("p", { class: "need", id: "nmErr", role: "alert" }), inp = el("input", { id: "nm", "aria-required": "true", "aria-describedby": "nmErr", maxlength: "14", autocomplete: "off", placeholder: t("ph") }); inp.value = nm; inp.oninput = () => { nm = inp.value; er.textContent = ""; };
    const f = SOON() ? el("p", { class: "sub" }, t("soon")) : el("form", {}, el("label", { for: "nm" }, t("name")), inp, er, el("button", { class: "pri" }, t("start")));
    f.onsubmit = (e) => { e.preventDefault(); nm = inp.value.trim().slice(0, 14); if (!nm) { er.textContent = t("need"); inp.focus(); return; } if (!OPEN()) return closed(); a_ = {}; ev("act:ws.start"); step(0); };
    show(hero(), el("h1", {}, t("title")), el("p", { class: "sub" }, t("sub")), f, el("p", { class: "foot" }, t("until")), el("p", { class: "foot", style: "margin-top:4px" }, t("foot")));
  };
  const closed = () => { at = "closed"; show(hero(), el("h1", {}, t("end")), el("p", { class: "sub" }, t("endsub")), el("a", { class: "btn pri", href: "./" }, t("home"))); };
  const step = (i) => {
    at = i; const head = [el("p", { class: "n" }, `${i + 1} / 3`), el("h2", { class: "q" }, t("q" + i))];
    if (i === 0) return show(...head, el("div", { class: "faces" }, ...M.map((m, k) => el("button", { type: "button", onclick: () => { a_.m = k; step(1); } }, el("img", { src: `img/santa/${m[0]}.webp`, alt: "", width: "80", height: "80", ...(LOW[m[0]] ? { style: "object-position:50% 88%" } : {}) }), el("span", { style: "display:block;white-space:nowrap" }, m[1]), LANG === "ko" ? el("span", { style: "display:block" }, m[2]) : null))));
    if (i === 1) return show(...head, el("div", { class: "opts" }, ...WISH.map((w, k) => el("button", { type: "button", onclick: () => { a_.w = k; step(2); } }, pick(w[1])))));
    show(...head, el("div", { class: "papers" }, ...PAPER.map((p, k) => { const [c, x] = canvas(200, 240); c.setAttribute("aria-hidden", "true"); sd = 40 + k; tag(x, 100, 70, 2.3, p, k % 2 ? 4 : -4, true); return el("button", { type: "button", "aria-label": String(k + 1), onclick: () => { a_.c = k; hang(); } }, c); })));
  };
  const getDist = () => (dist ||= fetch("https://push.a2osoul-tracker.com/like/dist").then((q) => (q.ok ? q.json() : {})).then((j) => { const d = {}; for (const [k, v] of Object.entries(j.dist || {})) if (k.startsWith("wish_")) d[k.slice(5)] = v; return d; }).catch(() => ({})));
  const cntOf = (d, i) => Math.max(d[WISH[i][0]] || 0, cur && cur.w === i ? 1 : 0);
  const hang = () => {
    if (!OPEN()) return closed(); at = "wait"; cur = { d: today, n: nm, m: a_.m, w: a_.w, c: a_.c }; ls.set("ws27", JSON.stringify(cur)); ev("act:ws.done"); ev("act:ws.m_" + M[cur.m][0]);
    if (ls.get("ws27_v") !== WISH[cur.w][0] + today) { ev("act:like.wish_" + WISH[cur.w][0]); ls.set("ws27_v", WISH[cur.w][0] + today); }
    const lg = LANG, pre = Promise.race([getDist(), new Promise((o) => setTimeout(() => o({}), 1100))]).then((d) => draw(cur, cntOf(d, cur.w)));
    show(el("div", { class: "wait", role: "status" }, (() => { const [c, x] = canvas(420, 420); c.className = "shake"; sd = 5; tag(x, 210, 120, 4, PAPER[cur.c], 0, true); return c; })(), t("wait"))); setTimeout(() => result(LANG === lg ? pre : null), 1300);
  };
  const result = async (pre) => {
    at = "result"; const r = cur, m = M[r.m], L0 = LANG, d = await Promise.race([getDist(), new Promise((o) => setTimeout(() => o({}), 1500))]), c = await (pre || draw(r, cntOf(d, r.w))); if (at !== "result" || LANG !== L0 || r !== cur) return; keep = null;
    const blob = toPng(c), files = [new File([blob], `a2osoul-wish-${m[0]}.png`, { type: "image/png" })], TAGS = "#A2OSOUL #A2O_SOUL #에이투오소울 #에투소", msg = el("p", { class: "tip msg", role: "status" }), txt = "🌕 " + t("text"), txt2 = `"${pick(WISH[r.w][1])}"`;
    const link = () => (keep ||= wide(r).then((w) => fetch("https://push.a2osoul-tracker.com/share", { method: "POST", headers: { "Content-Type": "application/json", "X-Device": (ls.get("dev") || "x").replace(/"/g, "") }, body: JSON.stringify({ image: w.toDataURL("image/jpeg", 0.86), title: txt, url: URL_ }) })).then((q) => (q.ok ? q.json() : {})).then((j) => j.url || URL_).catch(() => URL_));
    const save = async () => { ev("act:share.ws"); if (PHONE && navigator.canShare && navigator.canShare({ files })) { try { await navigator.share({ files }); return; } catch (e) { if (e.name === "AbortError") return; } } el("a", { href: URL.createObjectURL(blob), download: files[0].name }).click(); };
    const tweet = async () => {
      ev("act:share.ws_x");
      if (PHONE && navigator.canShare && navigator.canShare({ files })) { const body = `${txt}\n${txt2}\n\n${TAGS}\n${URL_}`; try { navigator.clipboard.writeText(body).catch(() => {}); } catch (_) { /* 무시 */ } msg.textContent = t("xhint"); try { await navigator.share({ files, text: body }); return; } catch (e) { if (e.name === "AbortError") return; } }
      const w = window.open("", "_blank"), go = "https://x.com/intent/tweet?text=" + encodeURIComponent(`${txt}\n${txt2}\n\n${TAGS}`) + "&url=" + encodeURIComponent(await link()); if (w) w.location.href = go; else location.href = go;
    };
    const copy = async () => { ev("act:share.ws_link"); try { await navigator.clipboard.writeText(URL_); msg.textContent = t("copied"); } catch (_) { msg.textContent = URL_; } };
    const appOk = !NATIVE && PHONE && !(/android/i.test(UA) && LANG === "zh"), n = WISH.map((_, i) => [i, cntOf(d, i)]).filter((q) => q[1]).sort((p, q) => q[1] - p[1]), top = n[0][1];
    show(el("img", { class: "cardimg", src: URL.createObjectURL(blob), width: "1080", height: "1350", alt: `${t("who", { n: r.n })}: ${pick(WISH[r.w][1])}. ${mname(m)}` }), el("p", { class: "tip" }, PHONE ? t("hold") : ""),
      el("div", { class: "act" }, el("button", { type: "button", class: "pri", style: "margin:0", onclick: tweet }, t("x")), el("button", { type: "button", class: "sec", onclick: save }, t("save")), el("button", { type: "button", class: "ghost", onclick: copy }, t("copy"))), msg,
      n.length > 1 ? el("h2", { class: "chat-h" }, t("list")) : null, n.length > 1 ? el("ul", { class: "wl" }, ...n.map(([i, k]) => el("li", i === r.w ? { class: "me" } : {}, el("i", { style: `width:${Math.round(k / top * 100)}%`, "aria-hidden": "true" }), el("span", {}, pick(WISH[i][1])), el("span", { class: "n2" }, t("cnt", { k: k.toLocaleString() }))))) : null,
      OPEN() ? el("div", { class: "again" }, el("button", { type: "button", class: "sec", onclick: () => { a_ = {}; step(0); } }, t("redo"))) : null,
      appOk ? el("div", { class: "appbox" }, el("img", { src: "icons/icon-192.png", alt: "" }), el("div", {}, t("app")), el("a", { class: "btn", href: "app", onclick: () => ev("act:ws.app") }, t("get"))) : null, el("p", { class: "foot" }, t("foot")));
  };
  const render = () => { document.documentElement.lang = LANG; document.title = `${t("title")} · ON:SOUL`; if (at === "wait") return; if (typeof at === "number") return step(at); if (cur && !SOON()) result(); else if (!OPEN()) closed(); else home(); };
  const sel = $("lang"); LS.forEach((l) => sel.append(el("option", { value: l }, NAMES[l]))); sel.value = LANG; sel.onchange = () => { LANG = sel.value; setFont(); ls.set("lang", LANG); render(); };
  render();
})();
