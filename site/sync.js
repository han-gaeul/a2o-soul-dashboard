// ☁️ 기록 동기화 — 구글 로그인하고 '동기화 켜기'를 누른 기기끼리 이 기기 기록(localStorage)을 맞춤.
// 키마다 마지막으로 바뀐 시각을 적어 두고(_syncAt), 합칠 땐 더 최근 것을 씀.
// 쌓이기만 하는 기록(본 영상·방문한 날·투표·놀이 횟수)은 두 기기 것을 합침 → 친밀도가 줄지 않게.
// 기기에 묶인 것(로그인 토큰·푸시·방문 통계)과 포카(따로 /pc/mine 동기화)는 뺌. 서버(워커 D1)에는 이 기록과 저장 시각만.
(() => {
  const API = "https://push.a2osoul-tracker.com";
  const SKIP = /^(gtoken|dv_day|dv_first|vh_last|lk_last|no_stat|dev|nativeTok|pushTopics|fanMig|ev_.*|pc_have|_syncAt|syncOn|syncLast|nowTab|recentTab)$/;
  const LS = window.localStorage;
  const raw = { set: Storage.prototype.setItem, del: Storage.prototype.removeItem };
  let stamps = {};
  try { stamps = JSON.parse(LS.getItem("_syncAt") || "{}") || {}; } catch (_) { stamps = {}; }
  let applying = false, timer = 0;
  const on = () => { try { return LS.getItem("syncOn") === "1"; } catch (_) { return false; } };
  const saveStamps = () => { try { raw.set.call(LS, "_syncAt", JSON.stringify(stamps)); } catch (_) { /* 꽉 참 */ } };
  const touch = (k) => {
    if (applying || SKIP.test(k)) return;
    stamps[k] = Date.now();
    saveStamps();
    if (on()) { clearTimeout(timer); timer = setTimeout(() => S.sync().catch(() => {}), 4000); }
  };
  Storage.prototype.setItem = function (k, v) { raw.set.call(this, k, v); if (this === LS) touch(String(k)); };
  Storage.prototype.removeItem = function (k) { raw.del.call(this, k); if (this === LS) touch(String(k)); };

  const J = (s, d) => { try { return s == null ? d : JSON.parse(s); } catch (_) { return d; } };
  const uni = (a, b, cap) => { const s = [...new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])])]; return cap ? s.slice(-cap) : s; };
  // 두 기기 것을 합치는 키 (나머지는 더 최근 것)
  const MERGE = {
    seen: (a, b) => JSON.stringify(uni(J(a, []), J(b, []), 3000)),
    aff: (a, b) => { const x = J(a, {}) || {}, y = J(b, {}) || {};
      return JSON.stringify({ ...x, ...y, days: uni(x.days, y.days).sort().slice(-400), votes: uni(x.votes, y.votes, 1000) }); },
    aff_play: (a, b) => { const x = J(a, {}) || {}, y = J(b, {}) || {}, o = { ...x };
      Object.entries(y).forEach(([k, n]) => { o[k] = Math.max(+o[k] || 0, +n || 0); }); return JSON.stringify(o); },
  };
  const snapshot = () => {
    const d = {};
    for (let i = 0; i < LS.length; i++) { const k = LS.key(i); if (!SKIP.test(k)) d[k] = LS.getItem(k); }
    Object.keys(stamps).forEach((k) => { if (!(k in d) && !SKIP.test(k)) d[k] = null; });  // 지운 것도 알림
    return d;
  };
  const tok = () => (window.GAUTH && window.GAUTH.get()) || "";
  const call = (opts = {}) => fetch(API + "/sync", { ...opts, headers: { "Content-Type": "application/json", Authorization: "Bearer " + tok() } })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)));

  const S = {
    on,
    last: () => Number(LS.getItem("syncLast")) || 0,
    // 서버 것을 받아 합치고, 합친 걸 다시 올림. 이 기기 기록이 바뀌었으면 true
    async sync() {
      if (!on() || !tok()) return false;
      const srv = await call();
      const sd = (srv && srv.d) || {}, sa = (srv && srv.at) || {};
      const mine = snapshot();
      let changed = false;
      applying = true;
      try {
        new Set([...Object.keys(mine), ...Object.keys(sd)]).forEach((k) => {
          if (SKIP.test(k)) return;
          const a = mine[k] ?? null, b = sd[k] ?? null, ta = stamps[k] || 0, tb = Number(sa[k]) || 0;
          let v;
          if (MERGE[k] && a != null && b != null) v = MERGE[k](a, b);
          else v = tb > ta ? b : a;
          if (v !== a) { changed = true; if (v == null) raw.del.call(LS, k); else raw.set.call(LS, k, v); }
          stamps[k] = Math.max(ta, tb) || Date.now();
        });
      } finally { applying = false; }
      saveStamps();
      const out = snapshot(), at = {};
      Object.keys(out).forEach((k) => { at[k] = stamps[k] || 0; });
      await call({ method: "POST", body: JSON.stringify({ d: out, at }) });
      raw.set.call(LS, "syncLast", String(Date.now()));
      window.dispatchEvent(new CustomEvent("synced", { detail: changed }));
      return changed;
    },
    async enable() { raw.set.call(LS, "syncOn", "1"); return S.sync(); },
    async disable(wipe) { raw.del.call(LS, "syncOn"); if (wipe && tok()) await call({ method: "POST", body: JSON.stringify({ del: 1 }) }).catch(() => {}); },
  };
  window.SYNC = S;
  // 켜 둔 기기는 열 때마다 한 번 · 다른 화면 갔다 오면 한 번 (바뀐 게 있으면 다음에 열 때 보임)
  const auto = () => { if (on() && tok() && Date.now() - S.last() > 60e3) S.sync().catch(() => {}); };
  window.addEventListener("load", auto);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") auto(); });
})();
