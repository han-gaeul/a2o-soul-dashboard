// SOUL 놀이터 — 타자연습 · 말랑이 (기록은 이 기기 localStorage에만)
(() => {
  const LANGS = ["ko", "en", "ja", "zh", "es", "id", "th", "pt", "fil", "vi"];
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* 무시 */ } },
  };
  const LANG = (() => {
    try { const q = new URLSearchParams(location.search).get("lang"); if (LANGS.includes(q)) return q; } catch (_) { /* 무시 */ }
    try { const s = localStorage.getItem("lang"); if (LANGS.includes(s)) return s; } catch (_) { /* 무시 */ }
    const n = (navigator.language || "ko").toLowerCase();
    const k = n.startsWith("fil") || n.startsWith("tl") ? "fil" : n.slice(0, 2);
    return LANGS.includes(k) ? k : "en";
  })();
  document.documentElement.lang = LANG === "pt" ? "pt-BR" : LANG;
  const t = (key, vars = {}) => {
    const d = window.I18N[LANG] || window.I18N.ko;
    let s = d[key] ?? window.I18N.en[key] ?? window.I18N.ko[key] ?? key;
    for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
    return s;
  };
  const $ = (id) => document.getElementById(id);
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k.startsWith("aria-") && typeof v === "boolean") n.setAttribute(k, String(v));
      else if (v != null && v !== false) n.setAttribute(k, v === true ? "" : v);
    }
    n.append(...kids.flat().filter((x) => x != null && x !== false));
    return n;
  };
  document.title = t("pl_title") + " · SOUL Tracker";
  document.querySelectorAll("[data-pl]").forEach((n) => { n.textContent = t(n.dataset.pl); });

  // 기기 수·이벤트 세기 (사이트와 같은 방식 — 기기마다 하루 한 번, 날짜별 합계만)
  const ev = (k) => {
    try {
      if (!/a2osoul-tracker\.com$/.test(location.hostname) || localStorage.getItem("no_stat") === "1") return;
      const d = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date()), key = "ev_" + d, seen = (localStorage.getItem(key) || "").split("|");
      if (seen.includes(k)) return;
      fetch("https://push.a2osoul-tracker.com/ev", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ k }), keepalive: true })
        .then((r) => { if (r.ok) localStorage.setItem(key, [...seen.filter(Boolean), k].join("|")); }).catch(() => {});
    } catch (_) { /* 무시 */ }
  };

  // 화면 바꾸기: 목록 ↔ 게임 (#typing · #squish)
  const show = (g) => {
    $("plHome").hidden = !!g;
    $("gTyping").hidden = g !== "typing";
    $("gSquish").hidden = g !== "squish";
    if (g) ev("act:play." + g);
    if (g === "squish") Squish.init();
    if (g === "typing") Typing.setup();
    window.scrollTo(0, 0);
  };
  document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => { history.pushState(null, "", "#" + b.dataset.go); show(b.dataset.go); }));
  const home = () => { history.pushState(null, "", location.pathname + location.search); show(""); };
  // ‹ 뒤로: 타자연습 하는 중이면 그만하고 설정 화면으로, 그 밖엔 게임 목록으로
  document.querySelectorAll("[data-back]").forEach((b) => { b.setAttribute("aria-label", t("pl_back_btn")); b.addEventListener("click", () => { if (!$("gTyping").hidden && Typing.stop()) return; home(); }); });
  window.addEventListener("popstate", () => { Typing.stop(); show(location.hash.slice(1)); });

  let DATA = null;
  const dataP = fetch("data/dashboard.json").then((r) => r.json()).then((d) => (DATA = d)).catch(() => (DATA = {}));

  // ---------- ⌨️ 타자연습 ----------
  const Typing = (() => {
    const MODES = ["member", "card", "song"];
    let mode = store.get("ty_mode", "member"), nameLang = store.get("ty_lang", LANG === "ko" ? "ko" : "en");
    let pool = [], cur = null, hit = 0, miss = 0, combo = 0, best = 0, chars = 0, endAt = 0, timer = null;
    const norm = (s) => String(s || "").normalize("NFC").toLowerCase().replace(/[\s'’.\-·]/g, "");
    const nameOf = (m) => (nameLang === "ko" && m.ko ? m.ko : m.name);
    const build = () => {
      const ms = (DATA.members || []).filter((m) => m.name);
      if (mode === "member") return ms.filter((m) => m.photo).map((m) => ({ word: nameOf(m), pic: m.photo }));
      if (mode === "card") {
        const by = Object.fromEntries(ms.map((m) => [m.name, m]));
        return (DATA.photocards || []).filter((p) => by[p.member]).map((p) => ({ word: nameOf(by[p.member]), pic: p.src }));
      }
      const songs = [...new Set(((DATA.stream_playlist || {}).tracks || []).map((x) => x.song).filter(Boolean))];
      return songs.map((s) => ({ word: s, emo: "🎵" }));
    };
    const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const chips = () => {
      $("tyMode").replaceChildren(...MODES.map((m) => Object.assign(el("button", { type: "button", "aria-pressed": m === mode }, t("ty_mode_" + m)), {
        onclick: () => { mode = m; store.set("ty_mode", m); chips(); } })));
      $("tyLang").replaceChildren(...["ko", "en"].map((l) => Object.assign(el("button", { type: "button", "aria-pressed": l === nameLang }, t("ty_lang_" + l)), {
        onclick: () => { nameLang = l; store.set("ty_lang", l); chips(); } })));
      $("tyLangBox").hidden = mode === "song";
      const b = store.get("ty_best", {})[`${mode}_${mode === "song" ? "" : nameLang}`];
      $("tyBestLine").textContent = b ? t("ty_best_line", { n: b }) : "";
    };
    const next = () => {
      if (!pool.length) pool = shuffle(build());
      let c = pool.pop();
      if (cur && c && c.word === cur.word && pool.length) { pool.unshift(c); c = pool.pop(); }  // 같은 글자 연속은 피함
      cur = c;
      const box = $("tyPicBox");
      box.replaceChildren(cur.pic ? el("img", { class: "ty-pic", src: cur.pic, alt: "" }) : el("div", { class: "ty-pic song" }, cur.emo || "🎵"));
      $("tyIn").value = ""; paint();
    };
    const paint = () => {
      const v = $("tyIn").value.normalize("NFC"), w = cur ? cur.word : "";
      let k = 0; while (k < v.length && k < w.length && v[k].toLowerCase() === w[k].toLowerCase()) k++;
      $("tyWord").replaceChildren(el("span", { class: "ok" }, w.slice(0, k)), el("span", { class: "rest" }, w.slice(k)));
    };
    const hud = () => { $("tyHit").textContent = hit; $("tyCombo").textContent = combo; };
    const tick = () => {
      const left = Math.max(0, endAt - Date.now());
      $("tyLeft").textContent = Math.ceil(left / 1000);
      $("tyBar").style.width = (left / 600) + "%";
      if (left <= 0) finish();
    };
    const start = async () => {
      await dataP;
      pool = shuffle(build());
      if (pool.length < 3) { $("tyBestLine").textContent = t("ty_empty"); return; }
      hit = 0; miss = 0; combo = 0; best = 0; chars = 0; cur = null;
      $("tySetup").hidden = true; $("tyRes").hidden = true; $("tyPlay").hidden = false;
      hud(); next(); endAt = Date.now() + 60000; clearInterval(timer); timer = setInterval(tick, 200); tick();
      $("tyIn").focus();
      ev("act:play.typing_" + mode);
    };
    const correct = () => {
      hit++; combo++; best = Math.max(best, combo); chars += [...cur.word].length; hud();
      const pop = el("span", { class: "ty-pop" }, combo >= 3 ? `+1 🔥${combo}` : "+1");
      const st = $("tyPlay").querySelector(".ty-stage"); st.style.position = "relative"; pop.style.left = "50%"; pop.style.top = "45%"; st.append(pop); setTimeout(() => pop.remove(), 650);
      next();
    };
    const finish = () => {
      clearInterval(timer); timer = null;
      $("tyPlay").hidden = true;
      const key = `${mode}_${mode === "song" ? "" : nameLang}`, bests = store.get("ty_best", {}), isNew = hit > (bests[key] || 0);
      if (isNew) { bests[key] = hit; store.set("ty_best", bests); }
      const acc = hit + miss ? Math.round((hit / (hit + miss)) * 100) : 0;
      const share = () => {
        const txt = t("ty_share", { n: hit, m: t("ty_mode_" + mode) }), url = "https://a2osoul-tracker.com/play.html#typing";
        if (navigator.share) navigator.share({ text: txt, url }).catch(() => {});
        else window.open("https://x.com/intent/tweet?text=" + encodeURIComponent(txt) + "&url=" + encodeURIComponent(url) + "&hashtags=A2OSOUL", "_blank", "noopener");
      };
      $("tyRes").replaceChildren(
        el("div", { class: "ty-score" }, el("div", {}, String(hit), el("small", {}, t("ty_hit")))),
        isNew && hit ? el("b", {}, "🎉 " + t("ty_newbest")) : el("p", { class: "muted small" }, t("ty_best_line", { n: bests[key] || 0 })),
        el("div", { class: "ty-stats" },
          el("div", {}, el("b", {}, `${acc}%`), t("ty_acc")),
          el("div", {}, el("b", {}, String(best)), t("ty_maxcombo")),
          el("div", {}, el("b", {}, String(chars)), t("ty_chars"))),
        el("div", { class: "ty-acts" },
          Object.assign(el("button", { type: "button", class: "go" }, t("ty_again")), { onclick: start }),
          Object.assign(el("button", { type: "button", class: "ghost" }, t("ty_change")), { onclick: () => { $("tyRes").hidden = true; $("tySetup").hidden = false; chips(); } }),
          Object.assign(el("button", { type: "button", class: "ghost" }, t("ty_shareb")), { onclick: share })));
      $("tyRes").hidden = false;
    };
    let wired = false;
    const setup = () => {
      chips();
      if (timer) return;
      $("tySetup").hidden = false; $("tyPlay").hidden = true; $("tyRes").hidden = true;
      if (wired) return; wired = true;
      $("tyStart").addEventListener("click", start);
      const inp = $("tyIn");
      inp.addEventListener("input", () => { paint(); if (cur && norm(inp.value) === norm(cur.word)) correct(); });
      inp.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" || e.isComposing) return;
        e.preventDefault();
        if (cur && norm(inp.value) === norm(cur.word)) return correct();
        if (inp.value) { miss++; combo = 0; hud(); inp.classList.remove("bad"); void inp.offsetWidth; inp.classList.add("bad"); }
      });
      $("tySkip").addEventListener("click", () => { miss++; combo = 0; hud(); next(); inp.focus(); });
    };
    const stop = () => {  // 하는 중이거나 결과 화면이면 설정 화면으로 (기록은 안 남김) → true
      if ($("tyPlay").hidden && $("tyRes").hidden) return false;
      clearInterval(timer); timer = null;
      $("tyPlay").hidden = true; $("tyRes").hidden = true; $("tySetup").hidden = false; chips();
      return true;
    };
    return { setup, stop };
  })();

  // ---------- 🫧 말랑이 (멤버 사진 볼 늘리기) ----------
  // 사진은 그대로 두고, 잡은 곳 둘레(볼 크기)만 잘게 나눈 격자로 다시 그려서 그 부분만 쭉 늘어남 → 놓으면 통통 튀며 돌아옴
  const Squish = (() => {
    const R = ["tap", "dbl", "hold3", "hold10", "hold30", "hold60", "far", "up", "tickle", "shake"];
    const BLOB = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><defs><radialGradient id="g" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#f4efff"/><stop offset="1" stop-color="#cbbcff"/></radialGradient></defs><rect width="300" height="400" fill="#fbf8ff"/><path d="M150 70 C 166 70 170 86 160 94 C 214 100 256 144 256 196 C 256 244 210 300 150 300 C 90 300 44 244 44 196 C 44 144 86 100 140 94 C 130 86 134 70 150 70 Z" fill="url(#g)" stroke="#6c4cf5" stroke-width="5"/><ellipse cx="98" cy="214" rx="17" ry="10" fill="#ffb3cf"/><ellipse cx="202" cy="214" rx="17" ry="10" fill="#ffb3cf"/><ellipse cx="116" cy="186" rx="9" ry="12" fill="#2d1f7a"/><ellipse cx="184" cy="186" rx="9" ry="12" fill="#2d1f7a"/><path d="M138 218 Q150 228 162 218" fill="none" stroke="#2d1f7a" stroke-width="4" stroke-linecap="round"/></svg>');
    const W = 600, H = 750;  // 멤버 프로필 사진 비율(4:5)
    const SIG = 52;       // 늘어나는 범위 (볼 하나 크기)
    const MAXD = 85;     // 최대로 늘어나는 거리
    let curPhoto = "";
    let found = store.get("sq_found", []), bests = store.get("sq_bests", {}), who = "", img = null;
    let cv, ctx, g = null, d = [0, 0], v = [0, 0], down = false, t0 = 0, raf = 0, lastTap = 0, taps = [], flips = [], lastX = 0, sayT = 0, holdSaid = new Set(), pid = null;
    const say = (k) => {
      const s = $("sqSay"); s.textContent = t("sq_r_" + k); s.hidden = false; clearTimeout(sayT); sayT = setTimeout(() => { s.hidden = true; }, 2000);
      if (!found.includes(k)) { found.push(k); store.set("sq_found", found); drawFound(); ev("act:play.sq_" + k); }
    };
    const drawFound = () => {
      $("sqFoundH").textContent = t("sq_found", { n: found.length, m: R.length });
      $("sqFound").replaceChildren(...R.map((k) => el("div", { class: found.includes(k) ? "" : "lock" }, found.includes(k) ? t("sq_n_" + k) : "?")));
      const b = bests[who || "blob"];
      $("sqBest").textContent = b ? t("sq_best", { s: b.toFixed(1) }) : "";
    };
    // 잡은 점 g에서 손가락 위치 g+d까지 '찹쌀떡처럼' 늘어나게: 화면 점 q마다 원본에서 어디를 가져올지 계산 (뒤집힘·가시 없음)
    //   q를 g→g+d 선분에 비춘 위치 t(0~1), 그 점에서 떨어진 거리 r → 원본 = q - d·t·e^(-r²/2σ²)
    let SRC = null;  // 원본 사진 픽셀 (W×H)
    const loadSrc = () => {
      const oc = document.createElement("canvas"); oc.width = W; oc.height = H;
      const o = oc.getContext("2d"); o.drawImage(img, 0, 0, W, H);
      try { SRC = o.getImageData(0, 0, W, H).data; } catch (_) { SRC = null; }
    };
    // 끌리는 정도 f(점): 볼 가운데 1 → 멀어질수록 0, 코·입 가운데는 0
    const fall = (px, py, k2) => {
      const rx = px - g.x, ry = py - g.y;
      let f = Math.exp(-(rx * rx + ry * ry) * k2);
      if (g.nose) { const nd = Math.hypot(px - g.nose[0], py - g.nose[1]), t2 = (nd - g.np) / g.np; f *= t2 <= 0 ? 0 : t2 >= 1 ? 1 : t2 * t2 * (3 - 2 * t2); }
      return f;
    };
    // 접히지 않는 한계: 당기는 방향으로 f가 줄어드는 기울기 × 거리 < 1 이어야 사진이 겹쳐 동그란 자국이 안 생김
    let GR = [];
    const gradGrid = () => {
      const k2 = 1 / (2 * g.sig * g.sig), st = g.sig / 8, R = g.sig * 3; GR = [];
      for (let y = g.y - R; y <= g.y + R; y += st) for (let x = g.x - R; x <= g.x + R; x += st) {
        const gx = fall(x + 0.5, y, k2) - fall(x - 0.5, y, k2), gy = fall(x, y + 0.5, k2) - fall(x, y - 0.5, k2);
        if (gx * gx + gy * gy > 1e-8) GR.push(gx, gy);
      }
    };
    const safeLen = (ux, uy) => { let m = 0; for (let i = 0; i < GR.length; i += 2) { const v = -(ux * GR[i] + uy * GR[i + 1]); if (v > m) m = v; } return m > 0 ? 0.8 / m : Infinity; };
    const render = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
      if (!img || !img.complete) return;
      ctx.drawImage(img, 0, 0, W, H);
      const dl = Math.hypot(d[0], d[1]);  // eslint-disable-line no-unused-vars
      if (!g || dl < 0.5 || !SRC) return;
      const pad = g.sig * 3.4;
      const x0 = Math.max(0, Math.floor(Math.min(g.x, g.x + d[0]) - pad)), x1 = Math.min(W, Math.ceil(Math.max(g.x, g.x + d[0]) + pad));
      const y0 = Math.max(0, Math.floor(Math.min(g.y, g.y + d[1]) - pad)), y1 = Math.min(H, Math.ceil(Math.max(g.y, g.y + d[1]) + pad));
      const pw = x1 - x0, ph = y1 - y0;
      if (pw <= 0 || ph <= 0) return;
      const out = ctx.createImageData(pw, ph), o = out.data, k2 = 1 / (2 * g.sig * g.sig);
      for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
        const qx = x0 + x, qy = y0 + y;
        // 잡은 점 둘레를 손가락 쪽으로 부드럽게 끌어당김 (앞으로 미는 변형을 거꾸로 풀어서 — 3번 반복하면 충분히 맞음)
        // 원본 = q - d·s, s = f(q - d·s) 를 이분법으로 풂 (그냥 반복하면 코 옆에서 값이 튀어 동그란 자국이 생김)
        let f = 0;
        for (let it = 0; it < 4; it++) f = fall(qx - d[0] * f, qy - d[1] * f, k2);
        if (Math.abs(f - fall(qx - d[0] * f, qy - d[1] * f, k2)) > 0.002) {  // 안 맞은 곳만 이분법
          let lo = 0, hi = 1;
          for (let it = 0; it < 14; it++) { const m = (lo + hi) / 2; if (m < fall(qx - d[0] * m, qy - d[1] * m, k2)) lo = m; else hi = m; }
          f = (lo + hi) / 2;
        }
        let sx = qx - d[0] * f, sy = qy - d[1] * f;
        sx = sx < 0 ? 0 : sx > W - 1.001 ? W - 1.001 : sx; sy = sy < 0 ? 0 : sy > H - 1.001 ? H - 1.001 : sy;
        const ix = sx | 0, iy = sy | 0, fx = sx - ix, fy = sy - iy, i00 = (iy * W + ix) * 4, i10 = i00 + 4, i01 = i00 + W * 4, i11 = i01 + 4, oi = (y * pw + x) * 4;
        for (let c = 0; c < 4; c++) o[oi + c] = (SRC[i00 + c] * (1 - fx) + SRC[i10 + c] * fx) * (1 - fy) + (SRC[i01 + c] * (1 - fx) + SRC[i11 + c] * fx) * fy;
      }
      ctx.putImageData(out, x0, y0);
    };
    const toCv = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
    const springLoop = () => {
      v[0] = (v[0] - d[0] * 0.2) * 0.82; v[1] = (v[1] - d[1] * 0.2) * 0.82; d[0] += v[0]; d[1] += v[1];
      const dl = Math.hypot(d[0], d[1]); if (g && dl > 0.5) { const sl = safeLen(d[0] / dl, d[1] / dl); if (dl > sl) { d[0] *= sl / dl; d[1] *= sl / dl; } }  // 되돌아올 때 반대로 튀어도 안 접히게
      render();
      if (!down && Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(v[0]) + Math.abs(v[1]) > 0.4) raf = requestAnimationFrame(springLoop);
      else if (!down) { d = [0, 0]; render(); }
    };
    const holdLoop = () => {
      if (!down) return;
      const s = (Date.now() - t0) / 1000;
      $("sqTime").textContent = s.toFixed(1) + "s";
      for (const [k, sec] of [["hold3", 3], ["hold10", 10], ["hold30", 30], ["hold60", 60]]) if (s >= sec && !holdSaid.has(k)) { holdSaid.add(k); say(k); }
      requestAnimationFrame(holdLoop);
    };
    const onDown = (e) => {
      e.preventDefault();
      if (down) return;
      cancelAnimationFrame(raf);
      const [x, y] = toCv(e);
      // 멤버 사진이면 가까운 볼로 붙잡음 (볼 위치는 수집기가 얼굴 인식으로 미리 계산 — data/cheeks.json → members[].cheek)
      const ck = ((DATA.members || []).find((m) => m.photo === curPhoto) || {}).cheek;
      if (ck) {
        const pts = ck.c.map(([cx, cy]) => [cx * W, cy * H]), near = pts.sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))[0];
        const E = ck.e * W;
        // 범위는 조금 넓게, 최대로 늘어나는 거리는 범위보다 짧게 → 한 점이 길게 번져 밋밋한 빈 면이 생기지 않음
        g = { x: near[0], y: near[1], sig: E * 0.36, max: E * 0.36 * 1.1, nose: [ck.n[0] * W, ck.n[1] * H], np: E * 0.42 };
      } else g = { x, y, sig: SIG, max: MAXD };
      g.cur = 0; gradGrid(); d = [0, 0]; v = [0, 0]; render();
      down = true; t0 = Date.now(); holdSaid = new Set(); pid = e.pointerId;
      cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
      const now = Date.now();
      if (now - lastTap < 300) say("dbl");
      lastTap = now; taps = taps.filter((x0) => now - x0 < 3000); taps.push(now);
      if (taps.length >= 10) { say("tickle"); taps = []; }
      lastX = x; holdLoop();
    };
    const onMove = (e) => {
      if (!down || (pid != null && e.pointerId !== pid)) return;
      const [x, y] = toCv(e);
      let dx = x - g.x, dy = y - g.y;
      const len = Math.hypot(dx, dy);
      if (len > 1) {
        const ux = dx / len, uy = dy / len, mx = Math.min(g.max, safeLen(ux, uy)), l = mx * Math.tanh(len / mx);  // 멀리 갈수록 덜 늘어남, 접히기 전에 멈춤
        dx = ux * l; dy = uy * l; g.cur = mx;
      }
      d = [dx, dy]; render();
      if (Math.hypot(dx, dy) > (g.cur || g.max) * 0.85) say("far");
      if (dy < -(g.cur || g.max) * 0.75) say("up");
      const sign = Math.sign(x - lastX);
      if (sign && Math.abs(x - lastX) > 10) { const now = Date.now(); if (!flips.length || flips[flips.length - 1].s !== sign) flips.push({ s: sign, at: now }); flips = flips.filter((f) => now - f.at < 1200); if (flips.length >= 6) { say("shake"); flips = []; } }
      lastX = x;
    };
    const onUp = (e) => {
      if (!down || (e && pid != null && e.pointerId !== pid)) return;
      down = false; pid = null;
      const s = (Date.now() - t0) / 1000, moved = Math.hypot(d[0], d[1]) > 8;
      if (s < 0.25 && !moved) say("tap");
      const key = who || "blob";
      if (s >= 1 && s > (bests[key] || 0)) { bests[key] = Math.round(s * 10) / 10; store.set("sq_bests", bests); }
      drawFound(); raf = requestAnimationFrame(springLoop);
    };
    const pick = async (name) => {
      who = name; store.set("sq_who", name);
      await dataP;
      const m = (DATA.members || []).find((x) => x.name === name);
      g = null; d = [0, 0];
      curPhoto = m && m.photo ? m.photo : "";
      img = new Image(); img.onload = () => { loadSrc(); render(); }; img.src = curPhoto || BLOB;
      $("sqWho").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.who === (name || ""))));
      drawFound();
      if (name) ev("act:play.sq_m_" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 20));
    };
    let ready = false;
    const init = async () => {
      if (!ready) {
        ready = true;
        cv = $("sqCv"); ctx = cv.getContext("2d");
        cv.addEventListener("pointerdown", onDown);
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onUp);
        await dataP;
        const ms = (DATA.members || []).filter((m) => m.photo);
        $("sqWho").replaceChildren(...ms.map((m) => Object.assign(el("button", { type: "button", "data-who": m.name }, el("img", { src: m.photo, alt: "" }), m.name), { onclick: () => pick(m.name) })),
          Object.assign(el("button", { type: "button", "data-who": "" }, "🫧 " + t("sq_blob")), { onclick: () => pick("") }));
        const bias = store.get("bias", ""), saved = store.get("sq_who", null);
        const first = saved !== null && (saved === "" || ms.some((m) => m.name === saved)) ? saved : (ms.some((m) => m.name === bias) ? bias : (ms[0] || {}).name || "");
        await pick(first);
        $("sqWho").querySelector('[aria-pressed="true"]')?.scrollIntoView({ inline: "center", block: "nearest" });
      }
      drawFound();
    };
    return { init };
  })();

  const h = location.hash.slice(1);
  if (h === "typing" || h === "squish") show(h);
})();
