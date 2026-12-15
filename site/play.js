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
  document.querySelectorAll("[data-home]").forEach((b) => b.addEventListener("click", () => { history.pushState(null, "", location.pathname + location.search); show(""); }));
  window.addEventListener("popstate", () => show(location.hash.slice(1)));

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
    return { setup };
  })();

  // ---------- 🫧 말랑이 ----------
  const Squish = (() => {
    // 숨은 반응 10개 (찾은 건 이 기기에 저장)
    const R = ["tap", "dbl", "hold3", "hold10", "hold30", "hold60", "far", "up", "tickle", "shake"];
    let found = store.get("sq_found", []), bestHold = store.get("sq_best", 0);
    let blob, stage, down = false, sx = 0, sy = 0, dx = 0, dy = 0, t0 = 0, raf = 0, vx = 0, vy = 0, lastTap = 0, taps = [], dirFlips = [], lastDx = 0, sayT = 0;
    const say = (k, unlock = true) => {
      const s = $("sqSay"); s.textContent = t("sq_r_" + k); s.hidden = false; clearTimeout(sayT); sayT = setTimeout(() => { s.hidden = true; }, 2200);
      if (unlock && !found.includes(k)) { found.push(k); store.set("sq_found", found); drawFound(); ev("act:play.sq_" + k); }
    };
    const drawFound = () => {
      $("sqFoundH").textContent = t("sq_found", { n: found.length, m: R.length });
      $("sqFound").replaceChildren(...R.map((k) => el("div", { class: found.includes(k) ? "" : "lock" }, found.includes(k) ? t("sq_n_" + k) : "?")));
      $("sqBest").textContent = bestHold ? t("sq_best", { s: bestHold.toFixed(1) }) : "";
    };
    const face = (stretch) => {  // 늘어날수록 눈을 질끈, 많이 늘어나면 입을 벌림
      const eyes = $("sqEyes").children;
      for (const e of eyes) e.setAttribute("ry", stretch > 1.45 ? 2 : stretch > 1.2 ? 5 : 8);
      $("sqMouth").setAttribute("d", stretch > 1.45 ? "M76 100 Q85 114 94 100 Q85 104 76 100" : "M78 98 Q85 104 92 98");
    };
    const apply = (x, y) => {
      const len = Math.hypot(x, y), ang = Math.atan2(y, x) * 180 / Math.PI;
      const st = 1 + Math.min(len, 170) / 170, sq = 1 / Math.sqrt(st);
      blob.style.transform = `translate(${x / 2}px, ${y / 2}px) rotate(${ang}deg) scale(${st}, ${sq}) rotate(${-ang}deg)`;
      face(st);
      return st;
    };
    const spring = () => {  // 놓으면 통통 튀며 돌아옴
      cancelAnimationFrame(raf);
      const step = () => {
        vx = (vx - dx * 0.18) * 0.82; vy = (vy - dy * 0.18) * 0.82; dx += vx; dy += vy;
        apply(dx, dy);
        if (Math.abs(dx) + Math.abs(dy) + Math.abs(vx) + Math.abs(vy) > 0.4) raf = requestAnimationFrame(step);
        else { dx = dy = 0; blob.style.transform = ""; face(1); }
      };
      raf = requestAnimationFrame(step);
    };
    const holdLoop = () => {
      if (!down) return;
      const s = (Date.now() - t0) / 1000;
      $("sqTime").textContent = s.toFixed(1) + "s";
      for (const [k, sec] of [["hold3", 3], ["hold10", 10], ["hold30", 30], ["hold60", 60]]) if (s >= sec && !holdSaid.has(k)) { holdSaid.add(k); say(k); }
      requestAnimationFrame(holdLoop);
    };
    let holdSaid = new Set();
    const onDown = (e) => {
      e.preventDefault();
      down = true; cancelAnimationFrame(raf); vx = vy = 0;
      sx = e.clientX - dx; sy = e.clientY - dy; t0 = Date.now(); holdSaid = new Set();
      blob.setPointerCapture && blob.setPointerCapture(e.pointerId);
      const now = Date.now();
      if (now - lastTap < 300) say("dbl");
      lastTap = now;
      taps = taps.filter((x) => now - x < 3000); taps.push(now);
      if (taps.length >= 10) { say("tickle"); taps = []; }
      holdLoop();
    };
    const onMove = (e) => {
      if (!down) return;
      dx = e.clientX - sx; dy = e.clientY - sy;
      const st = apply(dx, dy);
      if (st > 1.9) say("far");
      if (dy < -140) say("up");
      const sign = Math.sign(dx - lastDx);  // 좌우로 빠르게 흔들기
      if (sign && Math.abs(dx - lastDx) > 6) { const now = Date.now(); if (dirFlips.length && dirFlips[dirFlips.length - 1].s !== sign) dirFlips.push({ s: sign, at: now }); else if (!dirFlips.length) dirFlips.push({ s: sign, at: now }); dirFlips = dirFlips.filter((f) => now - f.at < 1200); if (dirFlips.length >= 6) { say("shake"); dirFlips = []; } }
      lastDx = dx;
    };
    const onUp = () => {
      if (!down) return;
      down = false;
      const s = (Date.now() - t0) / 1000;
      if (s < 0.25 && Math.hypot(dx, dy) < 8) say("tap");
      if (s > bestHold && s >= 1) { bestHold = Math.round(s * 10) / 10; store.set("sq_best", bestHold); }
      drawFound();
      spring();
    };
    let ready = false;
    const init = () => {
      drawFound();
      if (ready) return; ready = true;
      blob = $("sqBlob"); stage = $("sqStage");
      blob.addEventListener("pointerdown", onDown);
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    };
    return { init };
  })();

  const h = location.hash.slice(1);
  if (h === "typing" || h === "squish") show(h);
})();
