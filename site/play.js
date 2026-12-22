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
  // 사이트 놀이터 탭 안(iframe)에서 열렸을 때: 위 돌아가기 링크 숨기고, 높이를 사이트에 알려 줌
  const EMBED = window.parent !== window && /[?&]embed=1/.test(location.search);
  if (EMBED) {
    document.documentElement.classList.add("embed");
    const post = (m) => { try { window.parent.postMessage(m, location.origin); } catch (_) { /* 무시 */ } };
    const tell = () => post({ plH: document.body.scrollHeight });  // html은 iframe 높이보다 작아지지 않아서 body로
    new ResizeObserver(tell).observe(document.body);
    window.addEventListener("load", tell);
    window.__plTop = () => post({ plTop: 1 });
    // 사이트에서 고른 최애 색 테마를 그대로 (사이트 html에 붙은 색 변수 복사, 바뀌면 따라감)
    const VARS = ["--accent", "--accent-bg", "--chip", "--chip-fg"];
    const sync = () => {
      try {
        const ps = window.parent.document.documentElement.style, me = document.documentElement.style;
        VARS.forEach((k) => { const v = ps.getPropertyValue(k); if (v) me.setProperty(k, v); else me.removeProperty(k); });
      } catch (_) { /* 다른 주소면 무시 */ }
    };
    sync();
    try { new MutationObserver(sync).observe(window.parent.document.documentElement, { attributes: true, attributeFilter: ["style"] }); } catch (_) { /* 무시 */ }
  }
  document.querySelectorAll("[data-pl]").forEach((n) => { n.textContent = t(n.dataset.pl); });

  // 기기 수·이벤트 세기 (사이트와 같은 방식 — 기기마다 하루 한 번, 날짜별 합계만)
  // 💜 친밀도: 놀이터 한 판 끝낼 때마다 (하루 10판까지) — 사이트 '나와의 친밀도'가 읽음
  const affPlay = () => {
    const d = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date()), o = store.get("aff_play", {});
    const got = (o[d] || 0) < 10;  // 하루 10판까지만 점수
    o[d] = Math.min((o[d] || 0) + 1, 10);
    store.set("aff_play", Object.fromEntries(Object.entries(o).sort().slice(-400)));
    try { if (window.top !== window && window.top.__affPing) window.top.__affPing(got); } catch (_) { /* 따로 열린 놀이터 */ }
    // PLAY_NUDGE_V1 (12/21): 게임 한 판 끝내면 사이트의 '🔔 알림 받을래요?' 바 (이미 구독·7일 안에 거절·이번 방문에 한 번 띄웠으면 안 뜸 — app.js pushNudge가 판단)
    try { if (window.top !== window && window.top.pushNudge) setTimeout(() => window.top.pushNudge("play"), 1500); } catch (_) { /* 따로 열린 놀이터 */ }
  };
  const ev = (k) => {
    try {
      if (!/a2osoul-tracker\.com$/.test(location.hostname) || localStorage.getItem("no_stat") === "1" || window.__BOT) return;
      const d = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date()), key = "ev_" + d, seen = (localStorage.getItem(key) || "").split("|");
      if (seen.includes(k)) return;
      fetch("https://push.a2osoul-tracker.com/ev", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ k }), keepalive: true })
        .then((r) => { if (r.ok) localStorage.setItem(key, [...seen.filter(Boolean), k].join("|")); }).catch(() => {});
    } catch (_) { /* 무시 */ }
  };

  // 화면 바꾸기: 목록 ↔ 게임 (#typing · #squish · #zoom · #match · #quiz)
  const SEC = { typing: "gTyping", squish: "gSquish", zoom: "gZoom", match: "gMatch", quiz: "gQuiz", gacha: "gGacha" };
  const show = (g) => {
    if (!SEC[g]) g = "";
    $("plHome").hidden = !!g;
    for (const [k, id] of Object.entries(SEC)) $(id).hidden = g !== k;
    if (g) { ev("act:play." + g); const m = GAMES[g]; (m.init || m.setup)(); }
    window.scrollTo(0, 0);
    if (window.__plTop) window.__plTop();
  };
  document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => { history.pushState(null, "", "#" + b.dataset.go); show(b.dataset.go); }));
  const home = () => { history.pushState(null, "", location.pathname + location.search); show(""); };
  const cur = () => Object.keys(SEC).find((k) => !$(SEC[k]).hidden);
  // ‹ 뒤로: 게임 하는 중(또는 결과 화면)이면 그만하고 시작 화면으로, 그 밖엔 게임 목록으로
  document.querySelectorAll("[data-back]").forEach((b) => { b.setAttribute("aria-label", t("pl_back_btn")); b.addEventListener("click", () => { const g = cur(); if (g && GAMES[g].stop()) return; home(); }); });
  window.addEventListener("popstate", () => { Object.values(GAMES).forEach((m) => m.stop()); show(location.hash.slice(1).split("/")[0]); });

  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let DATA = null;
  const dataP = fetch("data/dashboard.json").then((r) => r.json()).then((d) => (DATA = d)).catch(() => (DATA = {}));

  // ---------- ⌨️ 타자연습 ----------
  const Typing = (() => {
    const MODES = ["member", "card", "cam"], CNTS = [10, 20, 30];
    let mode = MODES.includes(store.get("ty_mode", "")) ? store.get("ty_mode", "") : "member", nameLang = store.get("ty_lang", LANG === "ko" ? "ko" : "en");
    let cnt = CNTS.includes(store.get("ty_cnt", 0)) ? store.get("ty_cnt", 0) : 10, blind = !!store.get("ty_blind", false);  // 블라인드: 이름 글씨 숨기고 사진만 보고
    let qs = [], qi = 0, total = 0, cur = null, hit = 0, miss = 0, combo = 0, best = 0, chars = 0, t0 = 0, timer = null;
    const norm = (s) => String(s || "").normalize("NFC").toLowerCase().replace(/[\s'’.\-·]/g, "");
    const nameOf = (m) => (nameLang === "ko" && m.ko ? m.ko : m.name);
    const pool = () => {
      const ms = (DATA.members || []).filter((m) => m.name);
      if (mode === "member") return ms.filter((m) => m.photo).map((m) => ({ word: nameOf(m), pic: m.photo }));
      const by = Object.fromEntries(ms.map((m) => [m.name, m]));
      if (mode === "card") return bigPcs().filter((p) => by[p.member]).map((p) => ({ word: nameOf(by[p.member]), pic: p.src }));
      // 직캠 썸네일: 멤버 한 명 직캠·페이스캠만
      return ms.flatMap((m) => (m.fancams || []).filter((f) => f.id && f.member === m.name).map((f) => ({ word: nameOf(m), pic: `https://i.ytimg.com/vi/${encodeURIComponent(f.id)}/mqdefault.jpg`, wide: true })));
    };
    // 멤버 사진 = 멤버 수만큼 한 번씩, 포카·직캠 = 고른 개수
    const nOf = () => (mode === "member" ? ((DATA && DATA.members) || []).filter((m) => m.name && m.photo).length : cnt);
    const key = () => (mode === "member" ? `member_${nameLang}` : `${mode}${cnt}_${nameLang}`) + (blind ? "_b" : "");
    // 모드 고르는 칸에 넣을 미리보기 사진 (최애 있으면 최애)
    let thumbs = null;
    const thumbOf = (m) => {
      if (!DATA) return "";
      if (!thumbs) {
        const ms = (DATA.members || []).filter((x) => x.photo), bias = store.get("bias", ""), me = ms.find((x) => x.name === bias) || ms[0] || {};
        const pc = (DATA.photocards || []).filter((x) => x.member === me.name), cam = (me.fancams || []).find((f) => f.id && f.member === me.name);
        thumbs = { member: me.photo || "", card: (pickOne(pc) || pickOne(DATA.photocards || []) || {}).src || "", cam: cam ? `https://i.ytimg.com/vi/${encodeURIComponent(cam.id)}/mqdefault.jpg` : "" };
      }
      return thumbs[m];
    };
    const fmtS = (tenths) => (tenths / 10).toFixed(1);
    const chips = () => {
      if (!DATA) dataP.then(() => chips());
      $("tyMode").replaceChildren(...MODES.map((m) => Object.assign(el("button", { type: "button", class: "ty-mt", "aria-pressed": m === mode },
        el("span", { class: "ty-mt-img" + (m === "cam" ? " wide" : "") }, thumbOf(m) ? el("img", { src: thumbOf(m), alt: "", loading: "lazy" }) : null), el("span", {}, t("ty_mode_" + m))), {
        onclick: () => { mode = m; store.set("ty_mode", m); chips(); } })));
      $("tyLang").replaceChildren(...["ko", "en"].map((l) => Object.assign(el("button", { type: "button", "aria-pressed": l === nameLang }, t("ty_lang_" + l)), {
        onclick: () => { nameLang = l; store.set("ty_lang", l); chips(); } })));
      $("tyCntBox").hidden = mode === "member";
      $("tyCnt").replaceChildren(...CNTS.map((n) => Object.assign(el("button", { type: "button", "aria-pressed": n === cnt }, t("ty_cnt_n", { n })), {
        onclick: () => { cnt = n; store.set("ty_cnt", n); chips(); } })));
      $("tyBlind").checked = blind;
      $("tyStart").textContent = t("ty_start2", { n: nOf() || "" });
      const b = store.get("ty_best2", {})[key()];
      $("tyBestLine").textContent = b ? t("ty_best_time", { s: fmtS(b) }) : "";
      Rank.box($("tyRank"), "typing." + key());
    };
    const next = () => {
      if (qi >= qs.length) return finish();
      cur = qs[qi++];
      $("tyN").textContent = `${hit}/${total}`;
      $("tyBar").style.width = (hit / total) * 100 + "%";
      $("tyPicBox").replaceChildren(el("img", { class: "ty-pic" + (cur.wide ? " wide" : ""), src: cur.pic, alt: "" }));
      $("tyIn").value = ""; paint();
      if (qs[qi]) { const p = new Image(); p.src = qs[qi].pic; }  // 다음 사진 미리 받기
    };
    const paint = () => {
      const v = $("tyIn").value.normalize("NFC"), w = cur ? cur.word : "";
      let k = 0; while (k < v.length && k < w.length && v[k].toLowerCase() === w[k].toLowerCase()) k++;
      $("tyWord").replaceChildren(el("span", { class: "ok" }, w.slice(0, k)), blind ? (k ? null : el("span", { class: "rest" }, "?")) : el("span", { class: "rest" }, w.slice(k)));
    };
    // 틀리거나 넘긴 문제는 남은 문제 사이 아무 데나 다시 넣음 (바로 다음은 피함)
    const retry = () => {
      if (!cur) return;
      miss++; combo = 0; hud();
      const rest = qs.length - qi, at = qi + (rest > 0 ? 1 + Math.floor(Math.random() * rest) : 0);
      qs.splice(at, 0, cur);
      next();
    };
    const flash = () => { if (cur) $("tyWord").replaceChildren(el("span", { class: "rest" }, t("ty_answer", { a: cur.word }))); };
    const elapsed = () => Math.round((Date.now() - t0) / 100);  // 0.1초 단위
    const hud = () => { $("tyCombo").textContent = combo; };
    const tick = () => { $("tyLeft").textContent = fmtS(elapsed()); };
    const start = async () => {
      await dataP;
      let all = pool();
      if (all.length < 3) { $("tyBestLine").textContent = t("ty_empty"); return; }
      if (mode === "member") qs = shuffle(all);
      else { shuffle(all); qs = []; for (let i = 0; qs.length < cnt && i < cnt * 3; i++) qs.push(all[i % all.length]); }  // 카드가 모자라면 다시 섞어 채움
      hit = 0; miss = 0; combo = 0; best = 0; chars = 0; qi = 0; cur = null; total = qs.length;
      $("tySetup").hidden = true; $("tyRes").hidden = true; $("tyPlay").hidden = false;
      hud(); next(); t0 = Date.now(); clearInterval(timer); timer = setInterval(tick, 100); tick();
      $("tyIn").focus();
      ev("act:play.typing_" + mode);
    };
    const correct = () => {
      hit++; combo++; best = Math.max(best, combo); chars += [...cur.word].length; hud();
      const pop = el("span", { class: "ty-pop" }, combo >= 3 ? `🔥${combo}` : "✓");
      const st = $("tyPlay").querySelector(".ty-stage"); st.style.position = "relative"; pop.style.left = "50%"; pop.style.top = "45%"; st.append(pop); setTimeout(() => pop.remove(), 650);
      next();
    };
    const finish = () => {
      const tt = elapsed();
      ev("act:play.typing_done_" + mode); affPlay(); if (blind) ev("act:play.typing_blind");
      clearInterval(timer); timer = null;
      $("tyBar").style.width = "100%";
      $("tyPlay").hidden = true;
      const k = key(), bests = store.get("ty_best2", {}), isNew = hit > 0 && (!bests[k] || tt < bests[k]);
      if (isNew) { bests[k] = tt; store.set("ty_best2", bests); }
      const acc = hit + miss ? Math.round((hit / (hit + miss)) * 100) : 0;
      const cpm = tt ? Math.round(chars / (tt / 600)) : 0;
      const label = (mode === "member" ? t("ty_mode_member") : `${t("ty_mode_" + mode)} ${t("ty_cnt_n", { n: cnt })}`) + (blind ? " · " + t("ty_blind") : "");
      const share = () => Share.open({ game: "typing", hash: "typing/" + k, rankGame: "typing." + k, title: "⌨️ " + t("ty_title"), big: t("rk_sec", { s: fmtS(tt) }),
        sub: [`${label} · ${t("ty_cnt_n", { n: total })}`, t("sh_sub_acc", { a: acc, c: cpm })], pics: [biasPhoto()], kakaoImg: biasPhoto(),
        text: t("sh_t_typing", { m: label, n: total, s: fmtS(tt) }) });
      const rkSlot = el("div", { class: "rk-sub" });
      $("tyRes").replaceChildren(...[
        el("div", { class: "ty-score" }, el("div", {}, fmtS(tt), el("small", {}, t("ty_time")))),
        isNew ? el("b", {}, "🎉 " + t("ty_newbest")) : el("p", { class: "muted small" }, bests[k] ? t("ty_best_time", { s: fmtS(bests[k]) }) : ""),
        el("div", { class: "ty-stats" },
          el("div", {}, el("b", {}, `${acc}%`), t("ty_acc")),
          el("div", {}, el("b", {}, String(cpm)), t("ty_cpm")),
          el("div", {}, el("b", {}, String(best)), t("ty_maxcombo"))),
        miss ? el("p", { class: "muted small" }, t("ty_missed", { n: miss })) : null,
        el("div", { class: "ty-acts" },
          Object.assign(el("button", { type: "button", class: "go" }, t("ty_again")), { onclick: start }),
          Object.assign(el("button", { type: "button", class: "ghost" }, t("ty_change")), { onclick: () => { $("tyRes").hidden = true; $("tySetup").hidden = false; chips(); } }),
          Object.assign(el("button", { type: "button", class: "ghost" }, t("ty_shareb")), { onclick: share })),
        rkSlot].filter(Boolean));
      $("tyRes").hidden = false;
      Rank.after(rkSlot, "typing." + k, tt);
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
        if (inp.value) { inp.classList.remove("bad"); void inp.offsetWidth; inp.classList.add("bad"); if (blind) flash(); setTimeout(retry, blind ? 700 : 220); }  // 틀린 답 확정 → 뒤에 다시 (블라인드면 정답 잠깐 보여 줌)
      });
      $("tySkip").addEventListener("click", () => { if (blind) { flash(); setTimeout(retry, 700); } else retry(); inp.focus(); });
      $("tyBlind").addEventListener("change", (e) => { blind = e.target.checked; store.set("ty_blind", blind); chips(); });
    };
    const stop = () => {  // 하는 중이거나 결과 화면이면 설정 화면으로 (기록은 안 남김) → true
      if ($("tyPlay").hidden && $("tyRes").hidden) return false;
      clearInterval(timer); timer = null;
      $("tyPlay").hidden = true; $("tyRes").hidden = true; $("tySetup").hidden = false; chips();
      return true;
    };
    // 공유 링크로 들어오면 그 모드로 (#typing/card20_en_b)
    const preset = (opt) => {
      const m = /^(member|card|cam)(\d*)_(ko|en)(_b)?$/.exec(opt || "");
      if (!m) return;
      mode = m[1]; nameLang = m[3]; blind = !!m[4]; if (CNTS.includes(+m[2])) cnt = +m[2];
      store.set("ty_mode", mode); store.set("ty_lang", nameLang); store.set("ty_blind", blind); store.set("ty_cnt", cnt);
    };
    return { setup, stop, preset };
  })();

  // ---------- 🫧 말랑이 (멤버 사진 볼 늘리기) ----------
  // 볼을 잡고 끌면 그 둘레만 쭉 늘어남 · 두 손가락이면 양볼 · 가만히 꾹 = 복어볼 · 톡 = 콕 들어감 · 오래 잡으면 볼이 빨개짐
  const Squish = (() => {
    const R = ["tap", "dbl", "hold3", "hold10", "hold30", "hold60", "far", "up", "tickle", "shake", "both", "puff", "blush"];
    const BLOB = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><defs><radialGradient id="g" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#f4efff"/><stop offset="1" stop-color="#cbbcff"/></radialGradient></defs><rect width="300" height="400" fill="#fbf8ff"/><path d="M150 70 C 166 70 170 86 160 94 C 214 100 256 144 256 196 C 256 244 210 300 150 300 C 90 300 44 244 44 196 C 44 144 86 100 140 94 C 130 86 134 70 150 70 Z" fill="url(#g)" stroke="#6c4cf5" stroke-width="5"/><ellipse cx="98" cy="214" rx="17" ry="10" fill="#ffb3cf"/><ellipse cx="202" cy="214" rx="17" ry="10" fill="#ffb3cf"/><ellipse cx="116" cy="186" rx="9" ry="12" fill="#2d1f7a"/><ellipse cx="184" cy="186" rx="9" ry="12" fill="#2d1f7a"/><path d="M138 218 Q150 228 162 218" fill="none" stroke="#2d1f7a" stroke-width="4" stroke-linecap="round"/></svg>');
    const W = 600, H = 750;  // 멤버 프로필 사진 비율(4:5)
    const SIG = 52;       // 늘어나는 범위 (볼 하나 크기)
    const MAXD = 85;     // 최대로 늘어나는 거리
    const PUFF = 0.65;   // 복어볼 크기
    let curPhoto = "";
    let found = store.get("sq_found", []), bests = store.get("sq_bests", {}), who = "", img = null;
    let cv, ctx, SRC = null, raf = 0, running = false, lastTs = 0, lastTap = 0, taps = [], flips = [], sayT = 0, holdSaid = new Set(), holdT0 = 0;
    let snd = store.get("sq_snd", true), AC = null, shot = null, shotScore = 0;
    const grabs = [];  // 잡은 곳마다 하나 (손가락 두 개면 양볼)
    const say = (k) => {
      const s = $("sqSay"); s.textContent = t("sq_r_" + k); s.hidden = false; clearTimeout(sayT); sayT = setTimeout(() => { s.hidden = true; }, 2000);
      if (!found.includes(k)) { found.push(k); store.set("sq_found", found); drawFound(); ev("act:play.sq_" + k); }
    };
    const drawFound = () => {
      $("sqFoundH").textContent = t("sq_found", { n: found.length, m: R.length });
      $("sqFound").replaceChildren(...R.map((k) => el("div", { class: found.includes(k) ? "" : "lock" }, found.includes(k) ? t("sq_n_" + k) : "?")));
      const b = bests[who || "blob"];
      $("sqBest").textContent = b ? t("sq_best", { s: b.toFixed(1) }) : "";
      $("sqSave").disabled = !shot;
    };

    // 말랑 소리 (파일 없이 그때그때 만듦)
    const tone = (kind, k = 1) => {
      if (!snd) return;
      try {
        AC = AC || new (window.AudioContext || window.webkitAudioContext)();
        if (AC.state === "suspended") AC.resume();
        const o = AC.createOscillator(), gn = AC.createGain(), t0 = AC.currentTime, f = o.frequency, a = gn.gain;
        o.type = "sine";
        if (kind === "pok") { f.setValueAtTime(560, t0); f.exponentialRampToValueAtTime(240, t0 + 0.09); a.setValueAtTime(0.28, t0); a.exponentialRampToValueAtTime(0.001, t0 + 0.12); }
        else if (kind === "pop") { f.setValueAtTime(260, t0); f.exponentialRampToValueAtTime(900, t0 + 0.07); a.setValueAtTime(0.25, t0); a.exponentialRampToValueAtTime(0.001, t0 + 0.12); }
        else { f.setValueAtTime(150 * k, t0); f.exponentialRampToValueAtTime(420 * k, t0 + 0.12); f.exponentialRampToValueAtTime(300 * k, t0 + 0.3); a.setValueAtTime(0.22, t0); a.exponentialRampToValueAtTime(0.001, t0 + 0.32); }
        o.connect(gn).connect(AC.destination); o.start(t0); o.stop(t0 + 0.35);
      } catch (_) { /* 소리 안 나는 기기 */ }
    };
    const sndBtn = () => { const b = $("sqSnd"); b.textContent = snd ? "🔊" : "🔇"; b.setAttribute("aria-label", t(snd ? "sq_snd_off" : "sq_snd_on")); b.setAttribute("aria-pressed", String(snd)); };

    const loadSrc = () => {
      const oc = document.createElement("canvas"); oc.width = W; oc.height = H;
      const o = oc.getContext("2d"); o.drawImage(img, 0, 0, W, H);
      try { SRC = o.getImageData(0, 0, W, H).data; } catch (_) { SRC = null; }
    };
    // 끌리는 정도 f(점): 볼 가운데 1 → 멀어질수록 0, 코·입 가운데는 0
    const fall = (g, px, py) => {
      const rx = px - g.x, ry = py - g.y;
      let f = Math.exp(-(rx * rx + ry * ry) * g.k2);
      if (g.nose) { const nd = Math.hypot(px - g.nose[0], py - g.nose[1]), t2 = (nd - g.np) / g.np; f *= t2 <= 0 ? 0 : t2 >= 1 ? 1 : t2 * t2 * (3 - 2 * t2); }
      return f;
    };
    // 접히지 않는 한계: 당기는 방향으로 f가 줄어드는 기울기 × 거리 < 1 이어야 사진이 겹쳐 자국이 안 생김
    const prep = (g) => {
      g.k2 = 1 / (2 * g.sig * g.sig);
      const st = g.sig / 8, Rr = g.sig * 3; g.GR = [];
      for (let y = g.y - Rr; y <= g.y + Rr; y += st) for (let x = g.x - Rr; x <= g.x + Rr; x += st) {
        const gx = fall(g, x + 0.5, y) - fall(g, x - 0.5, y), gy = fall(g, x, y + 0.5) - fall(g, x, y - 0.5);
        if (gx * gx + gy * gy > 1e-8) g.GR.push(gx, gy);
      }
    };
    const safeLen = (g, ux, uy) => { let m = 0; for (let i = 0; i < g.GR.length; i += 2) { const v = -(ux * g.GR[i] + uy * g.GR[i + 1]); if (v > m) m = v; } return m > 0 ? 0.8 / m : Infinity; };
    const clampD = (g) => { const dl = Math.hypot(g.d[0], g.d[1]); if (dl > 0.5) { const sl = safeLen(g, g.d[0] / dl, g.d[1] / dl); if (dl > sl) { g.d[0] *= sl / dl; g.d[1] *= sl / dl; } } };
    // 화면 점 q → 원본 사진 어디서 가져올지 (끌기 → 복어볼 순서로 거꾸로 풂)
    const P = [0, 0];
    const invDrag = (g, qx, qy) => {
      const dx = g.d[0], dy = g.d[1];
      if (Math.abs(dx) + Math.abs(dy) < 0.3) { P[0] = qx; P[1] = qy; return; }
      let f = 0;
      for (let it = 0; it < 4; it++) f = fall(g, qx - dx * f, qy - dy * f);
      if (Math.abs(f - fall(g, qx - dx * f, qy - dy * f)) > 0.002) {  // 안 맞은 곳만 이분법
        let lo = 0, hi = 1;
        for (let it = 0; it < 14; it++) { const m = (lo + hi) / 2; if (m < fall(g, qx - dx * m, qy - dy * m)) lo = m; else hi = m; }
        f = (lo + hi) / 2;
      }
      P[0] = qx - dx * f; P[1] = qy - dy * f;
    };
    const invPuff = (g, qx, qy) => {
      const a = g.puff, ux = qx - g.x, uy = qy - g.y, rq = Math.hypot(ux, uy);
      if (Math.abs(a) < 0.004 || rq < 0.01) { P[0] = qx; P[1] = qy; return; }
      const ex = ux / rq, ey = uy / rq, h = (r) => r * (1 + a * fall(g, g.x + ex * r, g.y + ey * r)) - rq;
      let r = rq;
      for (let it = 0; it < 5; it++) r = rq / (1 + a * fall(g, g.x + ex * r, g.y + ey * r));
      if (Math.abs(h(r)) > 0.05) { let lo = 0, hi = rq * 2 + 1; for (let it = 0; it < 16; it++) { const m = (lo + hi) / 2; if (h(m) < 0) lo = m; else hi = m; } r = (lo + hi) / 2; }
      P[0] = g.x + ex * r; P[1] = g.y + ey * r;
    };
    const live = (g) => Math.abs(g.d[0]) + Math.abs(g.d[1]) > 0.3 || Math.abs(g.puff) > 0.004;
    const render = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
      if (!img || !img.complete) return;
      ctx.drawImage(img, 0, 0, W, H);
      const act = grabs.filter(live);
      if (act.length && SRC) {
        let x0 = W, y0 = H, x1 = 0, y1 = 0;
        for (const g of act) {
          const pad = g.sig * 3.4 * (1 + Math.max(0, g.puff));
          x0 = Math.min(x0, g.x - pad, g.x + g.d[0] - pad); x1 = Math.max(x1, g.x + pad, g.x + g.d[0] + pad);
          y0 = Math.min(y0, g.y - pad, g.y + g.d[1] - pad); y1 = Math.max(y1, g.y + pad, g.y + g.d[1] + pad);
        }
        x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(W, Math.ceil(x1)); y1 = Math.min(H, Math.ceil(y1));
        const pw = x1 - x0, ph = y1 - y0;
        if (pw > 0 && ph > 0) {
          const out = ctx.createImageData(pw, ph), o = out.data;
          for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
            let sx = x0 + x, sy = y0 + y;
            for (let k = act.length - 1; k >= 0; k--) { invDrag(act[k], sx, sy); invPuff(act[k], P[0], P[1]); sx = P[0]; sy = P[1]; }
            sx = sx < 0 ? 0 : sx > W - 1.001 ? W - 1.001 : sx; sy = sy < 0 ? 0 : sy > H - 1.001 ? H - 1.001 : sy;
            const ix = sx | 0, iy = sy | 0, fx = sx - ix, fy = sy - iy, i00 = (iy * W + ix) * 4, i10 = i00 + 4, i01 = i00 + W * 4, i11 = i01 + 4, oi = (y * pw + x) * 4;
            for (let c = 0; c < 4; c++) o[oi + c] = (SRC[i00 + c] * (1 - fx) + SRC[i10 + c] * fx) * (1 - fy) + (SRC[i01 + c] * (1 - fx) + SRC[i11 + c] * fx) * fy;
          }
          ctx.putImageData(out, x0, y0);
        }
      }
      // 볼 빨개짐
      for (const g of grabs) {
        if (g.heat < 0.01) continue;
        const cx = g.x + g.d[0], cy = g.y + g.d[1], r = g.sig * 1.2 * (1 + Math.max(0, g.puff) * 0.6);
        const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        gr.addColorStop(0, `rgba(255,96,136,${0.42 * g.heat})`); gr.addColorStop(0.55, `rgba(255,110,150,${0.22 * g.heat})`); gr.addColorStop(1, "rgba(255,120,160,0)");
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      }
      // 제일 많이 늘어난 순간을 저장용으로 남김
      if (grabs.some((g) => g.down)) {
        const sc = grabs.reduce((s, g) => s + Math.hypot(g.d[0], g.d[1]) / g.sig + Math.max(0, g.puff) * 2.5 + g.heat * 0.3, 0);
        if (sc > shotScore + 0.03 && sc > 0.5) {
          shotScore = sc;
          if (!shot) { shot = document.createElement("canvas"); shot.width = W; shot.height = H; }
          shot.getContext("2d").drawImage(cv, 0, 0);
          if ($("sqSave").disabled) $("sqSave").disabled = false;
        }
      }
    };
    const toCv = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
    const loop = () => {
      const now = performance.now(), dt = Math.min(0.05, (now - lastTs) / 1000); lastTs = now;
      for (const g of grabs) {
        if (!g.down) {
          g.v[0] = (g.v[0] - g.d[0] * 0.2) * 0.82; g.v[1] = (g.v[1] - g.d[1] * 0.2) * 0.82; g.d[0] += g.v[0]; g.d[1] += g.v[1];
          clampD(g);  // 되돌아올 때 반대로 튀어도 안 접히게
        }
        if (g.down && !g.moved && now - g.t0 > 350) {  // 가만히 꾹 → 복어볼
          g.puff += (PUFF - g.puff) * 0.12; g.pv = 0;
          if (g.puff > PUFF * 0.85 && !g.puffed) { g.puffed = true; say("puff"); }
        } else { g.pv = (g.pv - g.puff * 0.22) * 0.78; g.puff += g.pv; }
        g.heat = g.down ? Math.min(1, g.heat + dt / 2.5) : Math.max(0, g.heat - dt / 1.8);
        if (g.heat >= 1 && !g.blushed) { g.blushed = true; say("blush"); }
      }
      for (let i = grabs.length - 1; i >= 0; i--) {
        const g = grabs[i];
        if (!g.down && Math.abs(g.d[0]) + Math.abs(g.d[1]) + Math.abs(g.v[0]) + Math.abs(g.v[1]) < 0.4 && Math.abs(g.puff) + Math.abs(g.pv) < 0.004 && g.heat < 0.01) grabs.splice(i, 1);
      }
      render();
      if (grabs.some((g) => g.down)) {
        const s = (Date.now() - holdT0) / 1000;
        $("sqTime").textContent = s.toFixed(1) + "s";
        for (const [k, sec] of [["hold3", 3], ["hold10", 10], ["hold30", 30], ["hold60", 60]]) if (s >= sec && !holdSaid.has(k)) { holdSaid.add(k); say(k); }
      }
      if (grabs.length) raf = requestAnimationFrame(loop); else running = false;
    };
    const kick = () => { if (!running) { running = true; lastTs = performance.now(); raf = requestAnimationFrame(loop); } };
    const onDown = (e) => {
      e.preventDefault();
      const downs = grabs.filter((g) => g.down);
      if (downs.length >= 2) return;
      tone("none");  // 첫 터치에서 소리 켜 둠 (iOS)
      const [x, y] = toCv(e);
      // 멤버 사진이면 가까운 볼로 붙잡음 (볼 위치는 수집기가 얼굴 인식으로 미리 계산 — data/cheeks.json → members[].cheek), 이미 잡은 볼이면 다른 볼
      const ck = ((DATA.members || []).find((m) => m.photo === curPhoto) || {}).cheek;
      let g = null;
      if (ck) {
        const pts = ck.c.map(([cx, cy]) => [cx * W, cy * H]).sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y));
        const near = pts.find((p) => !downs.some((q) => Math.hypot(q.x - p[0], q.y - p[1]) < 1));
        if (!near) return;
        g = grabs.find((q) => !q.down && Math.hypot(q.x - near[0], q.y - near[1]) < 1);  // 아직 튕기는 중인 볼은 이어서 잡기
        if (!g) {
          const E = ck.e * W;
          // 범위는 조금 넓게, 최대로 늘어나는 거리는 범위보다 짧게 → 한 점이 길게 번져 밋밋한 빈 면이 생기지 않음
          g = { x: near[0], y: near[1], sig: E * 0.36, max: E * 0.36 * 1.1, nose: [ck.n[0] * W, ck.n[1] * H], np: E * 0.42, d: [0, 0], v: [0, 0], puff: 0, pv: 0, heat: 0 };
          prep(g); grabs.push(g);
        }
      } else {
        g = { x, y, sig: SIG, max: MAXD, d: [0, 0], v: [0, 0], puff: 0, pv: 0, heat: 0 };
        prep(g); grabs.push(g);
        while (grabs.length > 4) { const i = grabs.findIndex((q) => !q.down); if (i < 0) break; grabs.splice(i, 1); }
      }
      Object.assign(g, { down: true, pid: e.pointerId, t0: performance.now(), moved: false, cur: 0, sx: x - g.d[0], sy: y - g.d[1], lastX: x, puffed: false, blushed: g.heat >= 1 });
      g.v = [0, 0];
      try { cv.setPointerCapture(e.pointerId); } catch (_) { /* 무시 */ }
      if (!downs.length) { holdT0 = Date.now(); holdSaid = new Set(); }
      else say("both");
      const now = Date.now();
      if (now - lastTap < 300) say("dbl");
      lastTap = now; taps = taps.filter((x0) => now - x0 < 3000); taps.push(now);
      if (taps.length >= 10) { say("tickle"); taps = []; }
      kick();
    };
    const onMove = (e) => {
      const g = grabs.find((q) => q.down && q.pid === e.pointerId);
      if (!g) return;
      const [x, y] = toCv(e);
      let dx = x - g.sx, dy = y - g.sy;
      const len = Math.hypot(dx, dy);
      if (len > 1) {
        const ux = dx / len, uy = dy / len, mx = Math.min(g.max, safeLen(g, ux, uy)), l = mx * Math.tanh(len / mx);  // 멀리 갈수록 덜 늘어남, 접히기 전에 멈춤
        dx = ux * l; dy = uy * l; g.cur = mx;
      }
      g.d = [dx, dy];
      if (!g.moved && len > 8) g.moved = true;
      if (Math.hypot(dx, dy) > (g.cur || g.max) * 0.85) say("far");
      if (dy < -(g.cur || g.max) * 0.75) say("up");
      const sign = Math.sign(x - g.lastX);
      if (sign && Math.abs(x - g.lastX) > 10) { const now = Date.now(); if (!flips.length || flips[flips.length - 1].s !== sign) flips.push({ s: sign, at: now }); flips = flips.filter((f) => now - f.at < 1200); if (flips.length >= 6) { say("shake"); flips = []; } }
      g.lastX = x;
    };
    const onUp = (e) => {
      const g = grabs.find((q) => q.down && q.pid === e.pointerId);
      if (!g) return;
      g.down = false;
      const s = (performance.now() - g.t0) / 1000;
      if (s < 0.25 && !g.moved) { say("tap"); g.puff = -0.3; g.pv = 0; tone("pok"); }  // 톡 → 콕 들어감
      else if (g.puff > 0.2) tone("pop");
      else if (g.moved) tone("boing", 0.8 + Math.min(1, Math.hypot(g.d[0], g.d[1]) / g.max) * 0.6);
      if (!grabs.some((q) => q.down)) {
        const hs = (Date.now() - holdT0) / 1000, key = who || "blob";
        if (hs >= 1 && hs > (bests[key] || 0)) { bests[key] = Math.round(hs * 10) / 10; store.set("sq_bests", bests); }
      }
      drawFound(); kick();
    };
    const save = () => {  // 제일 많이 늘어난 순간 → 결과 카드로 공유·저장
      if (!shot) return;
      const m = (DATA.members || []).find((x) => x.name === who), nm = m ? memName(m) : t("sq_blob"), b = bests[who || "blob"];
      Share.open({ game: "squish", hash: "squish", title: "🫧 " + t("sq_title"), big: nm, sub: b ? [t("sq_best", { s: b.toFixed(1) })] : [],
        pics: [shot], kakaoImg: m && m.photo, text: t("sh_t_squish", { w: nm }) });
    };
    const pick = async (name) => {
      who = name; store.set("sq_who", name);
      await dataP;
      const m = (DATA.members || []).find((x) => x.name === name);
      grabs.length = 0; shot = null; shotScore = 0;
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
        $("sqSave").addEventListener("click", save);
        $("sqSnd").addEventListener("click", () => { snd = !snd; store.set("sq_snd", snd); sndBtn(); if (snd) tone("pok"); });
        sndBtn();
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
    return { init, stop: () => false };
  })();

  // ---------- 공통: 결과 화면 · 공유 · 이름 ----------
  const memName = (m) => (LANG === "ko" && m.ko ? m.ko : m.name);
  const biasPhoto = () => { const ms = ((DATA && DATA.members) || []).filter((m) => m.photo), b = store.get("bias", ""); return ((ms.find((m) => m.name === b) || ms[0]) || {}).photo || ""; };
  const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
  // 크게 보여 주는 게임(타자·누구게·퀴즈)은 작은 포카(템플릿에서 잘라 온 것 등) 빼기 — 너무 적으면 전부
  const bigPcs = () => { const all = DATA.photocards || [], big = all.filter((p) => !p.w || p.w >= 200); return big.length >= 30 ? big : all; };
  const LOC = LANG === "pt" ? "pt-BR" : LANG;
  const fmtMD = (md) => { try { const [mm, dd] = md.split("-").map(Number); return new Intl.DateTimeFormat(LOC, { month: "long", day: "numeric", timeZone: "UTC" }).format(Date.UTC(2000, mm - 1, dd)); } catch (_) { return md; } };
  const fmtYMD = (s) => { try { const [y, mm, dd] = s.split("-").map(Number); return new Intl.DateTimeFormat(LOC, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(Date.UTC(y, mm - 1, dd)); } catch (_) { return s; } };
  // ---------- 📤 결과 공유: 결과 카드 이미지 + 공유 방법 고르는 창 (X · 카톡 · 저장 · 링크) ----------
  // 링크는 사이트 놀이터 탭의 그 게임(같은 모드)으로 바로 열림: ?src=share#play/<게임>/<모드>
  const Share = (() => {
    const KAKAO_KEY = "27fda6236f470b66ec1d3b25e9499f90";  // 공개용 — developers.kakao.com에 a2osoul-tracker.com만 등록
    let kakaoP = null;
    const kakao = () => (kakaoP ||= new Promise((ok, no) => {
      if (window.Kakao) return ok(window.Kakao);
      const sc = el("script", { src: "https://t1.kakaocdn.net/kakao_js_sdk/2.8.4/kakao.min.js", crossorigin: "anonymous" });
      sc.onload = () => ok(window.Kakao); sc.onerror = () => { kakaoP = null; no(new Error("kakao")); };
      document.head.append(sc);
    }).then((K) => { if (!K.isInitialized()) K.init(KAKAO_KEY); return K; }));
    const loadImg = (src) => new Promise((ok) => { if (!src) return ok(null); if (src instanceof HTMLCanvasElement) return ok(src); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
    const rr = (x, a, b, w, h, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };
    const cover = (x, im, a, b, w, h, r, fy = 0.2) => {  // 사진을 칸에 꽉 차게 (위쪽 기준)
      const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, s = Math.max(w / iw, h / ih), sw = w / s, sh = h / s;
      x.save(); rr(x, a, b, w, h, r); x.clip(); x.drawImage(im, (iw - sw) / 2, (ih - sh) * fy, sw, sh, a, b, w, h); x.restore();
    };
    // 1080×1350 결과 카드
    const card = async (o) => {
      const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
      const x = c.getContext("2d"), cs = getComputedStyle(document.documentElement), acc = cs.getPropertyValue("--accent-bg").trim() || "#6c4cf5";
      try { await document.fonts.load('900 60px "Pretendard Variable"'); } catch (_) { /* 기본 글꼴 */ }
      const F = (w, s) => `${w} ${s}px "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", sans-serif`;
      const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#f6f2ff"); g.addColorStop(1, "#fff0f6");
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.globalAlpha = 0.16; x.fillStyle = acc; x.beginPath(); x.arc(W - 60, 120, 260, 0, 7); x.fill(); x.beginPath(); x.arc(40, H - 80, 220, 0, 7); x.fill(); x.globalAlpha = 1;
      // 위: 🎮 SOUL 놀이터 · 게임 이름
      x.font = F(800, 34); const tag = "🎮 SOUL 놀이터", tw = x.measureText(tag).width;
      rr(x, 70, 64, tw + 48, 64, 32); x.fillStyle = "#fff"; x.fill(); x.fillStyle = acc; x.textBaseline = "middle"; x.fillText(tag, 94, 97);
      x.fillStyle = "#1d1640"; x.font = F(900, 72); x.fillText(o.title, 70, 200);
      // 가운데: 사진 (여러 장이면 나란히)
      const ims = (await Promise.all((o.pics || []).map(loadImg))).filter(Boolean);
      const top = 270, ph = 640;
      if (ims.length === 1) {
        const w = ims[0] instanceof HTMLCanvasElement || (ims[0].naturalWidth || 1) / (ims[0].naturalHeight || 1) < 0.9 ? 512 : 860;
        x.save(); x.shadowColor = "rgba(60,30,150,.25)"; x.shadowBlur = 40; x.shadowOffsetY = 16; rr(x, (W - w) / 2, top, w, ph, 40); x.fillStyle = "#fff"; x.fill(); x.restore();
        cover(x, ims[0], (W - w) / 2, top, w, ph, 40);
      } else if (ims.length) {
        const n = Math.min(3, ims.length), gap = 28, w = Math.min(290, (W - 140 - gap * (n - 1)) / n), h = Math.min(ph, w * 85 / 55), x0 = (W - (w * n + gap * (n - 1))) / 2;
        ims.slice(0, n).forEach((im, i) => { x.save(); x.shadowColor = "rgba(60,30,150,.25)"; x.shadowBlur = 30; x.shadowOffsetY = 12; rr(x, x0 + i * (w + gap), top + (ph - h) / 2, w, h, 22); x.fillStyle = "#fff"; x.fill(); x.restore(); cover(x, im, x0 + i * (w + gap), top + (ph - h) / 2, w, h, 22, 0); });
      }
      // 순위 (이번 주)
      if (o.rank) {
        x.font = F(800, 36); const rt = "🏆 " + t("sh_rank", { r: o.rank }), rw = x.measureText(rt).width + 56;
        rr(x, (W - rw) / 2, top + ph - 34, rw, 68, 34); x.fillStyle = acc; x.fill(); x.fillStyle = "#fff"; x.textAlign = "center"; x.fillText(rt, W / 2, top + ph); x.textAlign = "left";
      }
      // 아래: 큰 기록 + 설명
      x.textAlign = "center"; x.fillStyle = acc; x.font = F(900, o.big.length > 12 ? 84 : 110); x.fillText(o.big, W / 2, 1030);
      x.fillStyle = "#4b4570"; x.font = F(700, 38);
      (o.sub || []).slice(0, 2).forEach((s, i) => x.fillText(s, W / 2, 1110 + i * 52));
      if (o.msg) {  // 한마디 (말풍선)
        x.font = F(800, 40); const mt = `“${o.msg}”`, mw = Math.min(W - 120, x.measureText(mt).width + 64);
        rr(x, (W - mw) / 2, 1172, mw, 72, 36); x.fillStyle = "#fff"; x.fill(); x.fillStyle = "#1d1640"; x.textBaseline = "middle"; x.fillText(mt, W / 2, 1209, W - 180); x.textBaseline = "alphabetic";
      }
      x.fillStyle = "#8a84aa"; x.font = F(700, 30); x.fillText("a2osoul-tracker.com · " + t("sh_foot"), W / 2, H - 60);
      return c;
    };
    // 1200×630 가로 카드 — 링크 미리보기(X·카톡)용
    const wide = async (o) => {
      const W = 1200, H = 630, c = document.createElement("canvas"); c.width = W; c.height = H;
      const x = c.getContext("2d"), acc = getComputedStyle(document.documentElement).getPropertyValue("--accent-bg").trim() || "#6c4cf5";
      const F = (w, s) => `${w} ${s}px "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", sans-serif`;
      const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#f6f2ff"); g.addColorStop(1, "#fff0f6");
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.globalAlpha = 0.16; x.fillStyle = acc; x.beginPath(); x.arc(W - 40, 40, 220, 0, 7); x.fill(); x.beginPath(); x.arc(60, H - 30, 180, 0, 7); x.fill(); x.globalAlpha = 1;
      const ims = (await Promise.all((o.pics || []).map(loadImg))).filter(Boolean);
      const shadow = () => { x.shadowColor = "rgba(60,30,150,.25)"; x.shadowBlur = 30; x.shadowOffsetY = 12; };
      let tx = 70;  // 글 시작 x
      if (ims.length === 1) {
        x.save(); shadow(); rr(x, 60, 55, 416, 520, 32); x.fillStyle = "#fff"; x.fill(); x.restore(); cover(x, ims[0], 60, 55, 416, 520, 32); tx = 530;
      } else if (ims.length) {
        const n = Math.min(3, ims.length), w = 160, h = 248, gap = 16;
        ims.slice(0, n).forEach((im, i) => { const a = 60 + i * (w + gap), b = (H - h) / 2 + (i % 2 ? 22 : -22); x.save(); shadow(); rr(x, a, b, w, h, 18); x.fillStyle = "#fff"; x.fill(); x.restore(); cover(x, im, a, b, w, h, 18, 0); });
        tx = 60 + n * (w + gap) + 40;
      }
      x.textBaseline = "middle";
      x.font = F(800, 26); const tag = "🎮 SOUL 놀이터", tw = x.measureText(tag).width;
      rr(x, tx, 120, tw + 36, 50, 25); x.fillStyle = "#fff"; x.fill(); x.fillStyle = acc; x.fillText(tag, tx + 18, 146);
      x.fillStyle = "#1d1640"; x.font = F(900, 54); x.fillText(o.title, tx, 230);
      x.fillStyle = acc; x.font = F(900, o.big.length > 10 ? 70 : 96); x.fillText(o.big, tx, 340);
      x.fillStyle = "#4b4570"; x.font = F(700, 28);
      (o.sub || []).slice(0, 2).forEach((s2, i) => { let t2 = s2; while (x.measureText(t2).width > W - tx - 50 && t2.length > 4) t2 = t2.slice(0, -2) + "…"; x.fillText(t2, tx, 420 + i * 40); });
      let ry = 492;
      if (o.msg) { x.font = F(800, 30); const mt = `“${o.msg}”`, mw = Math.min(W - tx - 40, x.measureText(mt).width + 40); rr(x, tx, 492, mw, 52, 26); x.fillStyle = "#fff"; x.fill(); x.fillStyle = "#1d1640"; x.fillText(mt, tx + 20, 519, mw - 40); ry = 30; }
      if (o.rank && ry > 100) { x.font = F(800, 28); const rt = "🏆 " + t("sh_rank", { r: o.rank }), rw = x.measureText(rt).width + 40; rr(x, tx, ry, rw, 50, 25); x.fillStyle = acc; x.fill(); x.fillStyle = "#fff"; x.fillText(rt, tx + 20, ry + 26); }
      else if (o.rank) { x.font = F(800, 26); const rt = "🏆 " + t("sh_rank", { r: o.rank }), rw = x.measureText(rt).width + 36; rr(x, W - rw - 30, ry, rw, 48, 24); x.fillStyle = acc; x.fill(); x.fillStyle = "#fff"; x.fillText(rt, W - rw - 12, ry + 25); }
      x.fillStyle = "#8a84aa"; x.font = F(700, 22); x.fillText("a2osoul-tracker.com", tx, 585);
      return c;
    };
    const blobOf = (c) => new Promise((r) => c.toBlob(r, "image/png"));
    let dlg = null;
    const sheet = () => {
      if (dlg) return dlg;
      dlg = el("dialog", { class: "sh-dlg" });
      dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
      document.body.append(dlg);
      return dlg;
    };
    const open = async (o) => {
      ev("act:play.share_" + o.game);
      const d = sheet();
      const url = `https://a2osoul-tracker.com/?src=share#play/${o.hash}`;
      const rank = o.rankGame ? Rank.lastRank(o.rankGame) : 0;
      const tags = "\n#A2OSOUL #A2O_SOUL #에이투오소울 #에투소";
      const prev = el("img", { class: "sh-prev", alt: "" });
      const note = el("p", { class: "muted small sh-note" });
      // 카드에 넣을 한마디 (선택) — 비우면 자동 문구만
      const inp = el("input", { class: "rk-in sh-msg", maxlength: "24", placeholder: t("sh_msg_ph") });  // 창 열 때마다 빈칸
      const btn = (ic, label, fn) => Object.assign(el("button", { type: "button", class: "sh-btn" }, el("span", { class: "sh-ic" }, ic), el("span", {}, label)), { onclick: fn });
      d.replaceChildren(el("div", { class: "sh-head" }, el("b", {}, t("sh_title")), Object.assign(el("button", { type: "button", class: "sh-x", "aria-label": "✕" }, "✕"), { onclick: () => d.close() })),
        prev, inp, el("div", { class: "sh-grid", id: "shGrid" }), note);
      // 사이트 놀이터 탭 안(iframe)이면 지금 보이는 자리에 띄움
      try { if (window.frameElement) { const fr = window.frameElement.getBoundingClientRect(); d.style.top = Math.max(0, -fr.top) + 16 + "px"; d.style.maxHeight = (window.parent.innerHeight - 32) + "px"; } } catch (_) { /* 무시 */ }
      d.showModal();
      const name = `soul-play-${o.game}.png`;
      let msg = inp.value.trim(), blob = null, file = null, linkP = null, ver = 0;
      const textOf = () => (msg ? `"${msg}"\n` : "") + o.text + (rank ? ` · ${t("sh_rank", { r: rank })} 🏆` : "") + tags;
      // 카드 다시 그리기 + 링크 미리보기 이미지 올려 두기 → 공유 링크 = push…/s/<id> (X·카톡에 링크만 붙여도 결과 사진이 뜸)
      const build = async () => {
        const v = ++ver, oo = { ...o, rank, msg };
        const b = await blobOf(await card(oo));
        if (v !== ver) return;
        blob = b; file = new File([b], name, { type: "image/png" });
        if (prev.src) URL.revokeObjectURL(prev.src);
        prev.src = URL.createObjectURL(b);
        linkP = wide(oo).then((wc) => fetch("https://push.a2osoul-tracker.com/share", { method: "POST",
          headers: { "Content-Type": "application/json", "X-Device": (() => { try { return JSON.parse(localStorage.getItem("dev")) || "x"; } catch (_) { return "x"; } })() },
          body: JSON.stringify({ image: wc.toDataURL("image/jpeg", 0.86), title: (msg ? `"${msg}" ` : "") + o.text, url }) }))
          .then((r) => (r.ok ? r.json() : {})).then((j) => j.url || url).catch(() => url);
      };
      let deb = 0;
      inp.addEventListener("input", () => { clearTimeout(deb); deb = setTimeout(() => { msg = inp.value.trim(); build(); }, 600); });
      await build();
      const ready = async () => { clearTimeout(deb); if (inp.value.trim() !== msg) { msg = inp.value.trim(); await build(); } };
      const save = async () => { await ready(); const a = el("a", { href: prev.src, download: name }); document.body.append(a); a.click(); a.remove(); ev("act:play.share_save"); };
      const btns = [];
      if (navigator.canShare && navigator.canShare({ files: [file] })) btns.push(btn("📤", t("sh_share"), async () => { await ready(); try { await navigator.share({ files: [file], text: textOf() + "\n" + url }); ev("act:play.share_os"); } catch (_) { /* 취소 */ } }));
      btns.push(btn("𝕏", t("sh_x"), async () => {
        ev("act:play.share_x");
        const w = window.open("", "_blank");  // 누른 순간 창부터 (팝업 차단 피하기) → 링크 준비되면 X로
        await ready();
        const link = await linkP, go = "https://x.com/intent/tweet?text=" + encodeURIComponent(textOf()) + "&url=" + encodeURIComponent(link);
        if (w) w.location.href = go; else location.href = go;
      }));
      if (/a2osoul-tracker\.com$/.test(location.hostname)) btns.push(btn("💬", t("sh_kakao"), async () => {
        ev("act:play.share_kakao");
        try {
          await ready();
          const [K, link] = await Promise.all([kakao(), linkP]);
          const img = link !== url ? link + ".jpg" : new URL(o.kakaoImg || "og.png", "https://a2osoul-tracker.com/").href;
          K.Share.sendDefault({ objectType: "feed", content: { title: (msg ? `"${msg}" ` : "") + o.text, description: t("pl_sub"), imageUrl: img, imageWidth: 1200, imageHeight: 630, link: { mobileWebUrl: url, webUrl: url } },
            buttons: [{ title: t("sh_try"), link: { mobileWebUrl: url, webUrl: url } }] });
        } catch (_) { note.textContent = t("sh_fail"); }
      }));
      btns.push(btn("💾", t("sh_save"), save));
      btns.push(btn("🔗", t("sh_copy"), async () => { await ready(); const link = await linkP; try { await navigator.clipboard.writeText(link); note.textContent = t("sh_copied"); ev("act:play.share_copy"); } catch (_) { note.textContent = link; } }));  // 링크만
      d.querySelector("#shGrid").replaceChildren(...btns);
    };
    return { open };
  })();
  const result = (box, { big, unit, isNew, bestLine, stats = [], again, change, share, rank }) => {
    box.replaceChildren(...[
      el("div", { class: "ty-score" }, el("div", {}, big, el("small", {}, unit))),
      isNew ? el("b", {}, "🎉 " + t("ty_newbest")) : el("p", { class: "muted small" }, bestLine),
      stats.length ? el("div", { class: "ty-stats" }, stats.map(([v, l]) => el("div", {}, el("b", {}, v), l))) : null,
      el("div", { class: "ty-acts" },
        Object.assign(el("button", { type: "button", class: "go" }, t("ty_again")), { onclick: again }),
        change ? Object.assign(el("button", { type: "button", class: "ghost" }, t("ty_change")), { onclick: change }) : null,
        Object.assign(el("button", { type: "button", class: "ghost" }, t("ty_shareb")), { onclick: share })),
      rank ? rank[0] : null].filter(Boolean));
    box.hidden = false;
    if (rank) Rank.after(...rank);
  };
  const choiceBtns = (box, labels, onPick) => {
    const bs = labels.map((l, i) => Object.assign(el("button", { type: "button", class: "pl-ch" }, l), { onclick: () => onPick(i, bs) }));
    box.replaceChildren(...bs);
    return bs;
  };
  const mark = (bs, ans, picked) => { bs.forEach((b, i) => { b.disabled = true; if (i === ans) b.classList.add("ok"); else if (i === picked) b.classList.add("bad"); }); };

  // ---------- 🏆 랭킹 (워커 /rank/* — 이번 주 KST 월요일 0시 초기화 · 역대 최고, 사람당 제일 좋은 기록) ----------
  const Rank = (() => {
    const API = "https://push.a2osoul-tracker.com";
    const dev = (() => { try { let d = JSON.parse(localStorage.getItem("dev")); if (!d) { d = crypto.getRandomValues(new Uint32Array(4)).join("-"); localStorage.setItem("dev", JSON.stringify(d)); } return d; } catch (_) { return "x"; } })();
    const api = async (path, body) => {
      const tok = window.GAUTH ? window.GAUTH.get() : "";
      const r = await fetch(API + path, { method: body ? "POST" : "GET", body: body ? JSON.stringify(body) : undefined,
        headers: { "Content-Type": "application/json", "X-Device": dev, ...(tok ? { Authorization: "Bearer " + tok } : {}) } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || String(r.status));
      return j;
    };
    const fmt = (game, sc) => game.startsWith("typing") ? t("rk_sec", { s: (sc / 10).toFixed(1) }) : game.startsWith("match") ? t("rk_match", { m: Math.floor(sc / 10000), s: sc % 10000 }) : game === "quiz" ? `${sc}/10` : game === "zoom" ? t("rk_pts", { n: sc }) : t("rk_cnt", { n: sc });
    const cd = (ms) => {
      const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), hh = String(Math.floor(s / 3600) % 24).padStart(2, "0"), mm = String(Math.floor(s / 60) % 60).padStart(2, "0"), ss = String(s % 60).padStart(2, "0");
      return t("rk_reset", { t: (d ? t("rk_day", { n: d }) + " " : "") + `${hh}:${mm}:${ss}` });
    };
    setInterval(() => document.querySelectorAll(".rk-cd[data-at]").forEach((n) => { n.textContent = cd(Number(n.dataset.at) - Date.now()); }), 1000);
    let scope = store.get("rk_scope", "week");
    // 랭킹은 구글 로그인 + 닉네임(한 번 정하면 계속, 겹치면 안 됨) · 닉네임 안 보이기 고를 수 있음
    let prof = null;  // { login, nick, hide }
    const me = async (force) => {
      if (!window.GAUTH || !window.GAUTH.get()) return (prof = { login: false });
      if (prof && prof.login && !force) return prof;
      try { prof = await api("/rank/me"); } catch (_) { prof = { login: false }; }
      return prof;
    };
    window.addEventListener("gtoken", () => { prof = null; document.querySelectorAll("[data-game]").forEach((h) => box(h, h.dataset.game)); });
    const gsi = (slot) => {  // 구글 로그인 버튼
      const GID = ((DATA || {}).push || {}).google_client_id;
      if (!GID) return;
      const go = () => { google.accounts.id.initialize({ client_id: GID, callback: (r) => window.GAUTH.save(r.credential) }); google.accounts.id.renderButton(slot, { theme: "outline", size: "medium", shape: "pill", text: "signin_with", locale: LANG }); };
      if (window.google && google.accounts) return go();
      const sc = document.createElement("script"); sc.src = "https://accounts.google.com/gsi/client"; sc.onload = go; document.head.append(sc);
    };
    const nameOf = (r) => (r.nick ? r.nick + (r.me && r.hidden ? " 🔒" : "") : t("rk_hidden_nm"));
    // 닉네임·공개 설정 칸 (처음이면 정하기, 아니면 바꾸기) → 저장하면 done()
    const form = (slot, done, err) => {
      const inp = el("input", { class: "rk-in", maxlength: "12", placeholder: t("rk_nick_ph"), value: (prof && prof.nick) || "", autocomplete: "nickname" });
      const show = el("input", { type: "checkbox" }); show.checked = !(prof && prof.hide);
      const msg = el("p", { class: "muted small" }, err || (prof && prof.nick ? t("rk_set_d") : t("rk_first_d")));
      const save = async () => {
        const v = inp.value.trim(); if (!v) return inp.focus();
        try { const j = await api("/rank/me", { nick: v, hide: !show.checked }); prof = { login: true, nick: j.nick, hide: j.hide }; done(); }
        catch (e) { msg.textContent = e.message === "login" ? t("rk_need_login") : e.message; }
      };
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); save(); } });
      slot.replaceChildren(el("div", { class: "rk-form" },
        el("div", { class: "rk-join" }, inp, Object.assign(el("button", { type: "button", class: "go" }, t("cm_save")), { onclick: save })),
        el("label", { class: "rk-chk" }, show, t("rk_show")), msg));
      inp.focus();
    };
    const box = (host, game) => {
      if (!host) return;
      host.dataset.game = game;
      const load = async () => {
        const tabs = el("div", { class: "chips rk-tabs" }, ["week", "all"].map((k) => Object.assign(el("button", { type: "button", "aria-pressed": k === scope }, t("rk_" + k)), { onclick: () => { scope = k; store.set("rk_scope", k); load(); } })));
        const head = el("div", { class: "rk-head" }, el("b", {}, "🏆 " + t("rk_title")), tabs);
        host.replaceChildren(el("div", { class: "rk" }, head, el("p", { class: "rk-empty" }, t("rk_loading"))));
        let j;
        try { [j] = await Promise.all([api(`/rank/top?game=${encodeURIComponent(game)}&scope=${scope}`), me()]); } catch (_) { host.querySelector(".rk-empty").textContent = t("rk_err"); return; }
        if (host.dataset.game !== game) return;  // 그사이 모드 바뀜
        const top = j.top || [];
        const pod = top.length ? el("div", { class: "rk-pod" }, [1, 0, 2].map((i) => {
          const r = top[i];
          return r ? el("div", { class: `rk-p rk-p${i + 1}${r.me ? " me" : ""}` }, el("span", { class: "rk-nick" + (r.nick ? "" : " anon") }, nameOf(r)), el("div", { class: "rk-step" }, el("i", {}, String(i + 1)), el("b", {}, fmt(game, r.score)))) : el("div", { class: `rk-p rk-p${i + 1} none` });
        })) : el("p", { class: "rk-empty" }, t("rk_empty"));
        let shown = 10;
        const list = el("ol", { class: "rk-list", start: "4" });
        const drawList = () => {
          list.replaceChildren(...top.slice(3, shown).map((r) => el("li", { class: r.me ? "me" : "" }, el("span", { class: "rk-nick" + (r.nick ? "" : " anon") }, nameOf(r)), el("b", {}, fmt(game, r.score)))));
          more.hidden = top.length <= shown;
        };
        const more = Object.assign(el("button", { type: "button", class: "ghost rk-more" }, t("rk_more")), { onclick: () => { shown = 20; drawList(); } });
        drawList();
        const setSlot = el("div", { class: "rk-sub" });
        const left = !prof.login ? el("span", {}, t("rk_need_login"))
          : el("span", {}, j.my ? t("rk_my", { r: j.my.rank, s: fmt(game, j.my.score) }) : t("rk_my_none"), " ",
            Object.assign(el("button", { type: "button", class: "linkish" }, prof.nick ? `${prof.nick}${prof.hide ? " 🔒" : ""} · ${t("rk_set")}` : t("rk_set")), { onclick: () => form(setSlot, load) }));
        const my = el("div", { class: "rk-my" }, left,
          scope === "week" ? el("span", { class: "rk-cd", "data-at": String(j.reset) }, cd(j.reset - Date.now())) : el("span", {}, t("rk_of", { n: j.total || 0 })));
        const login = !prof.login ? el("div", { class: "rk-gsi" }) : null;
        host.replaceChildren(el("div", { class: "rk" }, head, pod, list, more, my, setSlot, login));
        if (login) gsi(login);
      };
      load();
    };
    // 결과 화면: 로그인 안 했으면 로그인 버튼 → 닉네임 없으면 정하기 → 등록
    const after = (slot, game, score) => {
      if (!(score > 0) && !game.startsWith("match")) { slot.replaceChildren(); return; }
      const send = async () => {
        slot.replaceChildren(el("p", { class: "muted small" }, t("rk_loading")));
        try {
          await api("/rank/submit", { game, score });
          const j = await api(`/rank/top?game=${encodeURIComponent(game)}&scope=week`);
          if (j.my) last[game] = j.my.rank;
          slot.replaceChildren(el("p", { class: "rk-done" }, t("rk_done", { r: j.my ? j.my.rank : "-" })),
            el("p", { class: "muted small" }, `${prof.nick}${prof.hide ? " 🔒 " + t("rk_hidden_on") : ""} · `, Object.assign(el("button", { type: "button", class: "linkish" }, t("rk_set")), { onclick: () => form(slot, send) })));
          ev("act:play.rank_" + game.split(".")[0]);
        } catch (e) {
          if (e.message === "nick") return form(slot, send);
          if (e.message === "login") { prof = null; return step(); }
          slot.replaceChildren(el("p", { class: "muted small" }, e.message));
        }
      };
      const step = async () => {
        await me(true);
        if (!prof.login) {
          const b = el("div", { class: "rk-gsi" });
          slot.replaceChildren(el("p", { class: "muted small" }, t("rk_need_login")), b);
          gsi(b);
          const on = () => { window.removeEventListener("gtoken", on); step(); };
          window.addEventListener("gtoken", on);
          return;
        }
        if (!prof.nick) return form(slot, send);
        send();
      };
      step();
    };
    const last = {};  // 방금 등록한 이번 주 순위 (결과 공유 카드에 씀)
    return { box, after, lastRank: (g) => last[g] || 0 };
  })();

  // ---------- 🔍 누구게? (크게 확대된 사진 조각 → 점점 넓게) ----------
  const Zoom = (() => {
    const N = 10, SEC = 10;
    let qs = [], i = 0, score = 0, t0 = 0, rafZ = 0, cur = null, hits = 0, run = 0;
    const build = () => {
      const ms = (DATA.members || []).filter((m) => m.photo), by = Object.fromEntries(ms.map((m) => [m.name, m]));
      const cards = shuffle(bigPcs().filter((p) => by[p.member])).slice(0, 7).map((p) => ({ m: by[p.member], src: p.src, fx: 0.5 + (Math.random() - 0.5) * 0.3, fy: 0.36 + (Math.random() - 0.5) * 0.24 }));
      const pics = shuffle(ms.slice()).slice(0, N - cards.length).map((m) => {
        const c = m.cheek; const fx = c ? c.n[0] : 0.5, fy = c ? c.n[1] - 0.06 : 0.4;
        return { m, src: m.photo, fx: fx + (Math.random() - 0.5) * 0.24, fy: fy + (Math.random() - 0.5) * 0.2 };
      });
      return shuffle([...cards, ...pics]);
    };
    const frame = () => {
      const p = Math.min(1, (performance.now() - t0) / (SEC * 1000)), z = 1 + 3.2 * Math.pow(1 - p, 1.5);
      $("zmImg").style.transform = `scale(${z})`;
      $("zmBar").style.width = ((1 - p) * 100) + "%";
      if (p < 1 && cur) rafZ = requestAnimationFrame(frame);
    };
    const next = () => {
      if (i >= qs.length) return finish();
      cur = qs[i++];
      $("zmN").textContent = `${i}/${qs.length}`; $("zmS").textContent = score;
      const im = $("zmImg"); im.style.transition = "none"; im.style.transformOrigin = `${cur.fx * 100}% ${cur.fy * 100}%`; im.style.transform = "scale(4.2)";
      const others = shuffle((DATA.members || []).filter((m) => m.photo && m.name !== cur.m.name)).slice(0, 3), opts = shuffle([cur.m, ...others]);
      const ans = opts.indexOf(cur.m);
      const go = () => {
        $("zmNote").textContent = "";
        choiceBtns($("zmCh"), opts.map(memName), (k, bs) => {
          const q = cur; cur = null; cancelAnimationFrame(rafZ);
          const el2 = (performance.now() - t0) / 1000, ok = k === ans, pts = ok ? Math.max(10, Math.round(100 - el2 * 9)) : 0;
          score += pts; if (ok) hits++; $("zmS").textContent = score;
          mark(bs, ans, k);
          $("zmNote").textContent = ok ? `+${pts}` : t("qz_no", { a: memName(q.m) });
          im.style.transition = "transform .45s ease"; im.style.transform = "scale(1)";
          const r = run; setTimeout(() => { if (r === run) next(); }, ok ? 1100 : 1700);
        });
        t0 = performance.now(); rafZ = requestAnimationFrame(frame);
      };
      im.onload = () => { im.onload = null; go(); };
      im.src = cur.src;
      if (im.complete && im.naturalWidth && im.onload) { im.onload = null; go(); }
    };
    const start = async () => {
      await dataP;
      qs = build(); i = 0; score = 0; hits = 0; run++;
      if (qs.length < 4) return;
      qs.forEach((q) => { const p = new Image(); p.src = q.src; });
      $("zmSetup").hidden = true; $("zmRes").hidden = true; $("zmPlay").hidden = false;
      ev("act:play.zoom_start"); next();
    };
    const finish = () => {
      $("zmPlay").hidden = true; ev("act:play.zoom_done"); affPlay();
      const best = store.get("zm_best", 0), isNew = score > best;
      if (isNew) store.set("zm_best", score);
      result($("zmRes"), { big: String(score), unit: t("g_pts"), isNew: isNew && score > 0, bestLine: t("g_best", { n: Math.max(best, score) }),
        stats: [[`${hits}/${qs.length}`, t("ty_hit")]], again: start, share: () => Share.open({ game: "zoom", hash: "zoom", rankGame: "zoom", title: "🔍 " + t("zm_title"), big: t("rk_pts", { n: score }),
          sub: [t("sh_sub_hit", { h: hits, n: qs.length })], pics: [biasPhoto()], kakaoImg: biasPhoto(), text: t("sh_t_zoom", { n: score, h: hits, m: qs.length }) }), rank: [el("div", { class: "rk-sub" }), "zoom", score] });
    };
    const setup = () => { if (!$("zmPlay").hidden || !$("zmRes").hidden) return; $("zmSetup").hidden = false; Rank.box($("zmRank"), "zoom"); const b = store.get("zm_best", 0); $("zmBest").textContent = b ? t("g_best", { n: b }) : ""; };
    const stop = () => { if ($("zmPlay").hidden && $("zmRes").hidden) return false; run++; cur = null; cancelAnimationFrame(rafZ); $("zmPlay").hidden = true; $("zmRes").hidden = true; setup(); return true; };
    $("zmStart").addEventListener("click", start);
    return { setup, stop };
  })();

  // ---------- 🃏 포카 짝 맞추기 ----------
  const Match = (() => {
    const LV = { e: 6, n: 8, h: 10 };
    let pairsShown = [];
    let lv = store.get("mt_lv", "n"), open = [], done = 0, moves = 0, t0 = 0, timer = null, busy = false, pairs = 0;
    const chips = () => {
      $("mtLv").replaceChildren(...Object.keys(LV).map((k) => Object.assign(el("button", { type: "button", "aria-pressed": k === lv }, t("mt_lv_" + k)), { onclick: () => { lv = k; store.set("mt_lv", k); chips(); } })));
      const b = store.get("mt_best", {})[lv];
      $("mtBest").textContent = b ? t("mt_best", { m: b.m, s: b.s }) : "";
      Rank.box($("mtRank"), "match." + lv);
    };
    const pickCards = (n) => {
      const all = (DATA.photocards || []).filter((p) => p.src);
      if (lv === "h") {  // 어려움: 같은 세트 카드끼리 (비슷해서 헷갈림)
        const sets = {}; all.forEach((p) => { (sets[p.version + "|" + p.label] = sets[p.version + "|" + p.label] || []).push(p); });
        const big = Object.values(sets).filter((a) => a.length >= n);
        if (big.length) return shuffle(pickOne(big).slice()).slice(0, n);
      }
      const seen = new Set(), out = [];
      for (const p of shuffle(all.slice())) { if (out.length >= n) break; if (!seen.has(p.member)) { seen.add(p.member); out.push(p); } }  // 멤버 겹치지 않게
      for (const p of shuffle(all.slice())) { if (out.length >= n) break; if (!out.includes(p)) out.push(p); }
      return out;
    };
    const tick = () => { $("mtT").textContent = t0 ? Math.floor((Date.now() - t0) / 1000) + "s" : "0s"; };
    const start = async () => {
      await dataP;
      pairs = LV[lv];
      const cards = pickCards(pairs);
      if (cards.length < pairs) return;
      await Promise.all(cards.map((c) => new Promise((r) => { const p = new Image(); p.onload = p.onerror = r; p.src = c.src; })));
      open = []; done = 0; moves = 0; t0 = 0; busy = false; clearInterval(timer); timer = setInterval(tick, 500); tick();
      $("mtM").textContent = "0";
      const deck = shuffle([...cards, ...cards].map((c, k) => ({ c, k })));
      pairsShown = cards.map((c) => c.src);
      const grid = $("mtGrid"); grid.style.gridTemplateColumns = `repeat(${pairs === 6 ? 3 : 4}, 1fr)`;
      grid.replaceChildren(...deck.map(({ c }) => {
        const b = el("button", { type: "button", class: "mt-card", "aria-label": "?" }, el("div", { class: "in" }, el("div", { class: "bk" }, "A2O", el("small", {}, "SOUL")), el("img", { class: "fr", src: c.src, alt: "" })));
        b.onclick = () => flip(b, c);
        return b;
      }));
      $("mtSetup").hidden = true; $("mtRes").hidden = true; $("mtPlay").hidden = false;
      ev("act:play.match_" + lv);
    };
    const flip = (b, c) => {
      if (busy || b.classList.contains("on")) return;
      if (!t0) t0 = Date.now();
      b.classList.add("on"); b.setAttribute("aria-label", c.member || "");
      open.push({ b, c });
      if (open.length < 2) return;
      moves++; $("mtM").textContent = moves;
      const [a, z] = open; open = [];
      if (a.c.src === z.c.src) {
        a.b.classList.add("got"); z.b.classList.add("got"); done++;
        if (done === pairs) setTimeout(finish, 500);
      } else {
        busy = true;
        setTimeout(() => { [a, z].forEach((x) => { x.b.classList.remove("on"); x.b.setAttribute("aria-label", "?"); }); busy = false; }, 750);
      }
    };
    const finish = () => {
      clearInterval(timer); timer = null; ev("act:play.match_" + lv + "_done"); affPlay();
      const s = Math.round((Date.now() - t0) / 1000), all = store.get("mt_best", {}), b = all[lv];
      const isNew = !b || moves < b.m || (moves === b.m && s < b.s);
      if (isNew) { all[lv] = { m: moves, s }; store.set("mt_best", all); }
      $("mtPlay").hidden = true;
      result($("mtRes"), { big: String(moves), unit: t("mt_moves"), isNew, bestLine: t("mt_best", { m: all[lv].m, s: all[lv].s }),
        stats: [[s + "s", t("mt_time")], [t("mt_lv_" + lv), t("mt_lv")]],
        again: start, change: () => { $("mtRes").hidden = true; $("mtSetup").hidden = false; chips(); },
        share: () => Share.open({ game: "match", hash: "match/" + lv, rankGame: "match." + lv, title: "🃏 " + t("mt_title"), big: t("rk_match", { m: moves, s }),
          sub: [t("mt_lv_" + lv)], pics: shuffle(pairsShown.slice()).slice(0, 3), kakaoImg: pairsShown[0], text: t("sh_t_match", { l: t("mt_lv_" + lv), m: moves, s }) }), rank: [el("div", { class: "rk-sub" }), "match." + lv, moves * 10000 + Math.min(9999, s)] });
    };
    const setup = () => { chips(); if (!$("mtPlay").hidden || !$("mtRes").hidden) return; $("mtSetup").hidden = false; };
    const preset = (opt) => { if (LV[opt]) { lv = opt; store.set("mt_lv", lv); } };
    const stop = () => { if ($("mtPlay").hidden && $("mtRes").hidden) return false; clearInterval(timer); timer = null; $("mtPlay").hidden = true; $("mtRes").hidden = true; $("mtSetup").hidden = false; chips(); return true; };
    $("mtStart").addEventListener("click", start);
    return { setup, stop, preset };
  })();

  // ---------- ❓ 에투소 퀴즈 (dashboard.json의 공식 정보로만 문제를 만듦) ----------
  const Quiz = (() => {
    const N = 10, NAT = { "한국": "KR", "일본": "JP", "중국": "CN", "태국": "TH", "미국": "US" };
    let qs = [], i = 0, hits = 0, run = 0;
    const region = (code, ko) => { try { return new Intl.DisplayNames([LOC], { type: "region" }).of(code) || ko; } catch (_) { return ko; } };
    const bkey = (m) => `${m.birth_year || 0}-${m.birthday || "00-00"}`;
    const mk = (q, ans, others, extra = {}) => {
      const opts = shuffle([ans, ...shuffle(others.slice()).slice(0, 3)]);
      if (opts.length < 4) return null;
      return { q, opts: opts.map((x) => (typeof x === "string" ? x : memName(x))), ans: opts.indexOf(ans), ...extra };
    };
    const gens = (ms) => ({
      card: () => {
        const by = Object.fromEntries(ms.map((m) => [m.name, m])), p = pickOne(bigPcs().filter((x) => by[x.member]));
        return p ? mk(t("qz_card"), by[p.member], ms.filter((m) => m.name !== p.member), { pic: p.src }) : null;
      },
      bday: () => {
        const ok = ms.filter((m) => m.birthday && ms.filter((x) => x.birthday === m.birthday).length === 1);
        const m = pickOne(ok); if (!m) return null;
        return mk(t("qz_bday", { d: fmtMD(m.birthday) }), m, ms.filter((x) => x.birthday !== m.birthday));
      },
      age: () => {
        const four = shuffle(ms.filter((m) => m.birth_year && m.birthday).slice()).slice(0, 4);
        if (four.length < 4 || new Set(four.map(bkey)).size < 4) return null;
        const old = Math.random() < 0.5, s = four.slice().sort((a, b) => (bkey(a) < bkey(b) ? -1 : 1)), ans = old ? s[0] : s[3];
        return { q: t(old ? "qz_old" : "qz_young"), opts: four.map(memName), ans: four.indexOf(ans), note: four.map((m) => `${memName(m)} ${m.birth_year}.${m.birthday.replace("-", ".")}`).join(" · ") };
      },
      mbti: () => {
        const base = (m) => String(m.mbti || "").slice(0, 4).toUpperCase();
        const m = pickOne(ms.filter((x) => base(x) && ms.filter((y) => base(y) === base(x)).length === 1)); if (!m) return null;
        return mk(t("qz_mbti", { x: m.mbti }), m, ms.filter((x) => base(x) !== base(m)));
      },
      nat: () => {
        const has = (m, k) => String(m.nationality || "").split(/[·,\/]/).map((s) => s.trim()).includes(k);
        const ks = Object.keys(NAT).filter((k) => ms.some((m) => has(m, k)) && ms.filter((m) => !has(m, k)).length >= 3);
        const k = pickOne(ks); if (!k) return null;
        return mk(t("qz_nat", { c: region(NAT[k], k) }), pickOne(ms.filter((m) => has(m, k))), ms.filter((m) => !has(m, k)));
      },
      leader: () => {
        const ls = ms.filter((m) => /(^|[,\s])리더($|[,\s])/.test(m.position || ""));
        return ls.length === 1 ? mk(t("qz_leader"), ls[0], ms.filter((m) => m !== ls[0])) : null;
      },
      debut: () => {
        const d = DATA.debut_date; if (!/^\d{4}-\d{2}-\d{2}$/.test(d || "")) return null;
        const base = Date.parse(d + "T00:00:00Z"), alt = shuffle([-14, -7, 7, 14, 21, -21]).slice(0, 3).map((k) => new Date(base + k * 864e5).toISOString().slice(0, 10));
        return mk(t("qz_debut"), fmtYMD(d), alt.map(fmtYMD));
      },
      size: () => { const n = ms.length; return n > 4 ? mk(t("qz_size"), t("qz_size_n", { n }), [n - 3, n - 1, n + 1, n + 3].map((k) => t("qz_size_n", { n: k }))) : null; },
      real: () => {
        if (LANG !== "ko") return null;
        const m = pickOne(ms.filter((x) => x.real_name && !/[A-Za-z]/.test(x.real_name))); if (!m) return null;
        return mk(t("qz_real", { r: m.real_name.replace(/\s*\(.*\)\s*/, "") }), m, ms.filter((x) => x !== m));
      },
    });
    const build = () => {
      const ms = (DATA.members || []).filter((m) => m.name && m.photo), G = gens(ms);
      const plan = shuffle(["card", "card", "card", "bday", "bday", "age", "age", "mbti", "nat", "nat", "leader", "debut", "size", "real", "mbti"]);
      const out = [], seen = new Set();
      for (const k of plan) {
        if (out.length >= N) break;
        for (let tries = 0; tries < 4; tries++) { const q = G[k](); if (q && !seen.has(q.q + (q.pic || ""))) { seen.add(q.q + (q.pic || "")); out.push(q); break; } }
      }
      return out;
    };
    const next = () => {
      if (i >= qs.length) return finish();
      const q = qs[i++];
      $("qzN").textContent = `${i}/${qs.length}`; $("qzS").textContent = hits;
      $("qzPic").replaceChildren(...(q.pic ? [el("img", { class: "ty-pic", src: q.pic, alt: "" })] : []));
      $("qzQ").textContent = q.q; $("qzNote").textContent = "";
      choiceBtns($("qzCh"), q.opts, (k, bs) => {
        const ok = k === q.ans; if (ok) hits++; $("qzS").textContent = hits;
        mark(bs, q.ans, k);
        $("qzNote").textContent = (ok ? "⭕ " + t("qz_ok") : "❌ " + t("qz_no", { a: q.opts[q.ans] })) + (q.note ? "\n" + q.note : "");
        const r = run; setTimeout(() => { if (r === run) next(); }, q.note ? 2400 : ok ? 1000 : 1700);
      });
    };
    const start = async () => {
      await dataP;
      qs = build(); i = 0; hits = 0; run++;
      if (qs.length < 3) return;
      $("qzSetup").hidden = true; $("qzRes").hidden = true; $("qzPlay").hidden = false;
      ev("act:play.quiz_start"); next();
    };
    const finish = () => {
      $("qzPlay").hidden = true; ev("act:play.quiz_done"); affPlay();
      const best = store.get("qz_best", 0), isNew = hits > best;
      if (isNew) store.set("qz_best", hits);
      result($("qzRes"), { big: `${hits}/${qs.length}`, unit: t("ty_hit"), isNew: isNew && hits > 0, bestLine: t("qz_best", { n: Math.max(best, hits) }), again: start,
        share: () => Share.open({ game: "quiz", hash: "quiz", rankGame: "quiz", title: "❓ " + t("qz_title"), big: `${hits}/${qs.length}`,
          sub: [t("sh_sub_hit", { h: hits, n: qs.length })], pics: [biasPhoto()], kakaoImg: biasPhoto(), text: t("sh_t_quiz", { n: hits, m: qs.length }) }), rank: qs.length === 10 ? [el("div", { class: "rk-sub" }), "quiz", hits] : null });
    };
    const setup = () => { if (!$("qzPlay").hidden || !$("qzRes").hidden) return; $("qzSetup").hidden = false; Rank.box($("qzRank"), "quiz"); const b = store.get("qz_best", 0); $("qzBest").textContent = b ? t("qz_best", { n: b }) : ""; };
    const stop = () => { if ($("qzPlay").hidden && $("qzRes").hidden) return false; run++; $("qzPlay").hidden = true; $("qzRes").hidden = true; setup(); return true; };
    $("qzStart").addEventListener("click", start);
    return { setup, stop };
  })();

  // ---------- 🎁 포카 뽑기 (하루 3번 · 한 번에 3장 · 이 기기 도감) ----------
  const Gacha = (() => {
    const PER_DAY = 3, PER_PACK = 3;
    const kday = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    let col = store.get("gc_col", {}), filt = null, pack = [];
    // 분류가 바뀐 카드: 예전 파일 이름 → 새 이름 (뽑은 기록·내 포카 체크 안 잃게)
    const MOVE = [["예판 특전|KakaoTalk|", "럭키드로우|KakaoTalk|", "예판 특전_KakaoTalk_", "럭키드로우_KakaoTalk_"]];
    MOVE.forEach(([, , a, b]) => { const ea = encodeURIComponent(a), eb = encodeURIComponent(b);
      Object.keys(col).forEach((k) => { if (k.includes(ea)) { col[k.replace(ea, eb)] = (col[k.replace(ea, eb)] || 0) + col[k]; delete col[k]; store.set("gc_col", col); } }); });
    const mvId = (k) => { for (const [a, b] of MOVE) if (k.startsWith(a)) return b + k.slice(a.length); return k; };
    // 실제로 가진 카드 = 사이트 '내 포카'에 체크한 것 (이 기기 pc_have + 로그인했으면 서버 /pc/mine) — 💜로 같이 보여 줌, 뽑기 기록과는 따로
    const pid = (x) => `${x.version}|${x.label}|${x.member}`;
    let own = new Set(store.get("pc_have", []).map(mvId));
    const loadOwn = async () => {
      const tok = window.GAUTH ? window.GAUTH.get() : "";
      if (!tok) return;
      try {
        const r = await fetch("https://push.a2osoul-tracker.com/pc/mine", { headers: { Authorization: "Bearer " + tok } });
        if (r.ok) { const j = await r.json(); (j.ids || []).forEach((k) => own.add(mvId(k))); drawBook(); }
      } catch (_) { /* 이 기기 것만 */ }
    };
    const left = () => { const u = store.get("gc_day", {}); return u.d === kday() ? Math.max(0, PER_DAY - u.n) : PER_DAY; };
    const use = () => { const u = store.get("gc_day", {}); store.set("gc_day", { d: kday(), n: (u.d === kday() ? u.n : 0) + 1 }); };
    const cards = () => (DATA.photocards || []).filter((p) => p.src && p.member);
    const members = () => (DATA.members || []).filter((m) => m.photo);
    const drawTop = () => {
      const all = cards(), have = all.filter((p) => col[p.src]).length, n = left();
      $("gcLeft").textContent = n ? t("gc_left", { n }) : t("gc_none");
      $("gcOpen").disabled = !n;
      $("gcProg").textContent = t("gc_prog", { n: have, m: all.length });
      $("gcBar").style.width = (all.length ? (have / all.length) * 100 : 0) + "%";
      drawSets();
    };
    // GC_SET_V1 (12/21): 판매처·버전별 세트(보통 15장) 진행도 — 전체 544장은 너무 멀어서 가까운 목표를 보여 줌
    const setKey = (p) => `${p.version}|${p.label}`;
    const sets = () => {
      const m = {};
      cards().forEach((p) => { (m[setKey(p)] = m[setKey(p)] || { name: p.label || p.version, all: 0, got: 0 }).all++; if (col[p.src]) m[setKey(p)].got++; });
      return Object.entries(m).filter(([, v]) => v.all >= 5).map(([k, v]) => ({ k, ...v }));
    };
    const drawSets = () => {
      const ss = sets(), done = ss.filter((x) => x.got >= x.all).length;
      const near = ss.filter((x) => x.got && x.got < x.all).sort((a, b) => b.got / b.all - a.got / a.all || b.got - a.got).slice(0, 3);
      const box = $("gcSets");
      if (!box) return;
      box.hidden = !near.length && !done;
      box.replaceChildren(el("div", { class: "gc-sets-h" }, el("b", {}, t("gc_sets")), done ? el("span", {}, t("gc_sets_done", { n: done })) : null),
        ...near.map((x) => el("div", { class: "gc-set" }, el("span", { class: "nm" }, x.name), el("span", { class: "bar" }, el("i", { style: `width:${(x.got / x.all) * 100}%` })), el("span", { class: "n" }, `${x.got}/${x.all}`))));
    };
    const drawBook = () => {
      const all = cards(), ms = members();
      if (filt == null) { const bias = store.get("bias", ""); filt = ms.some((m) => m.name === bias) ? bias : (ms[0] || {}).name || ""; }
      $("gcWho").replaceChildren(...ms.map((m) => {
        const mine = all.filter((p) => p.member === m.name), got = mine.filter((p) => col[p.src]).length, real = mine.filter((p) => own.has(pid(p))).length;
        return Object.assign(el("button", { type: "button", "aria-pressed": m.name === filt }, el("img", { src: m.photo, alt: "" }), `${memName(m)} ${got}/${mine.length}` + (real ? ` · 💜${real}` : "")), { onclick: () => { filt = m.name; drawBook(); } });
      }));
      const list = all.filter((p) => p.member === filt);
      $("gcBook").replaceChildren(...list.map((p) => col[p.src]
        ? el("div", { class: "gc-c" }, el("img", { src: p.src, alt: `${p.member} ${p.label || ""}`, loading: "lazy" }), col[p.src] > 1 ? el("span", { class: "gc-x" }, "×" + col[p.src]) : null, own.has(pid(p)) ? el("span", { class: "gc-own", title: t("gc_own") }, "💜") : null, el("small", {}, p.label || p.version || ""))
        : el("div", { class: "gc-c lock" }, el("span", {}, "?"), own.has(pid(p)) ? el("span", { class: "gc-own", title: t("gc_own") }, "💜") : null, el("small", {}, p.label || p.version || ""))));
      const ownAll = all.filter((p) => own.has(pid(p))).length;
      $("gcOwn").textContent = ownAll ? t("gc_own_line", { n: ownAll, m: all.length }) : t("gc_own_none");
    };
    const open = async () => {
      await dataP;
      const all = cards();
      if (!left() || all.length < PER_PACK) return;
      use();
      pack = Array.from({ length: PER_PACK }, () => all[Math.floor(Math.random() * all.length)]);
      await Promise.all(pack.map((c) => new Promise((r) => { const im = new Image(); im.onload = im.onerror = r; im.src = c.src; })));
      const isNew = pack.map((c) => !col[c.src]);
      const wasDone = new Set(sets().filter((x) => x.got >= x.all).map((x) => x.k));
      pack.forEach((c) => { col[c.src] = (col[c.src] || 0) + 1; });
      store.set("gc_col", col);
      ev("act:play.gacha_open"); affPlay();
      { const u = store.get("gc_day", {}); if (u.n >= 2) ev("act:play.gacha_open" + Math.min(u.n, PER_DAY)); }  // 그날 2·3번째 팩
      { const have = all.filter((p) => col[p.src]).length, r = have / all.length;  // 도감 얼마나 채웠나 (그날 마지막 상태 기준은 아님 — 구간마다 한 번)
        ev("act:play.gc_have_" + (r >= 1 ? "100" : r >= 0.75 ? "75" : r >= 0.5 ? "50" : r >= 0.25 ? "25" : r >= 0.1 ? "10" : "0")); }
      const by = Object.fromEntries(members().map((m) => [m.name, m]));
      let flipped = 0;
      const done = () => {
        $("gcActs").hidden = false; $("gcAll").hidden = true; drawTop(); drawBook();
        const nNew = isNew.filter(Boolean).length;
        $("gcMsg").textContent = nNew ? t("gc_new_n", { n: nNew }) : t("gc_dup");
        const fin = sets().filter((x) => x.got >= x.all && !wasDone.has(x.k));  // 이번 팩으로 다 모은 세트
        if (fin.length) { $("gcMsg").textContent += " " + fin.map((x) => t("gc_set_done", { s: x.name })).join(" "); ev("act:play.gc_set_done"); }
      };
      const row = pack.map((c, i) => {
        const b = el("button", { type: "button", class: "mt-card gc-card", "aria-label": "?" },
          el("div", { class: "in" }, el("div", { class: "bk" }, "A2O", el("small", {}, "SOUL")), el("img", { class: "fr", src: c.src, alt: "" })),
          isNew[i] ? el("span", { class: "gc-new" }, "NEW") : null);
        b.onclick = () => {
          if (b.classList.contains("on")) return;
          b.classList.add("on"); b.setAttribute("aria-label", c.member);
          b.append(el("span", { class: "gc-name" }, by[c.member] ? memName(by[c.member]) : c.member));
          if (++flipped === pack.length) setTimeout(done, 400);
        };
        return b;
      });
      $("gcPack").hidden = true; $("gcActs").hidden = true; $("gcMsg").textContent = t("gc_tap");
      $("gcRow").replaceChildren(...row); $("gcRow").hidden = false; $("gcAll").hidden = false;
      $("gcAll").onclick = () => row.forEach((b, i) => setTimeout(() => b.click(), i * 180));
    };
    const again = () => { $("gcAll").hidden = true; $("gcRow").hidden = true; $("gcActs").hidden = true; $("gcPack").hidden = false; $("gcMsg").textContent = ""; drawTop(); };
    const share = () => {
      const all = cards(), have = all.filter((p) => col[p.src]).length;
      Share.open({ game: "gacha", hash: "gacha", title: "🎁 " + t("gc_title"), big: `${have}/${all.length}`, sub: [t("gc_book") + " · " + pack.map((c) => { const m = members().find((x) => x.name === c.member); return m ? memName(m) : c.member; }).join(" · ")],
        pics: pack.map((c) => c.src), kakaoImg: pack[0] && pack[0].src, text: t("sh_t_gacha", { n: have, m: all.length }) });
    };
    let wired = false;
    const setup = async () => {
      if (!wired) {
        wired = true;
        $("gcOpen").addEventListener("click", () => { $("gcPack").classList.add("rip"); setTimeout(() => { $("gcPack").classList.remove("rip"); open(); }, 450); });
        $("gcAgain").addEventListener("click", again);
        $("gcShare").addEventListener("click", share);
      }
      await dataP;
      if ($("gcRow").hidden) again();
      own = new Set(store.get("pc_have", []));
      drawTop(); drawBook(); loadOwn();
    };
    return { setup, stop: () => { if ($("gcRow").hidden) return false; again(); return true; } };
  })();

  const GAMES = { typing: Typing, squish: Squish, zoom: Zoom, match: Match, quiz: Quiz, gacha: Gacha };
  const [h, opt] = decodeURIComponent(location.hash.slice(1)).split("/");
  if (GAMES[h]) { if (opt && GAMES[h].preset) GAMES[h].preset(opt); show(h); }
})();
