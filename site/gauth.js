// 구글 로그인 유지 — 구글 ID 토큰(1시간)을 워커 세션 토큰(30일)으로 바꿔 이 기기(localStorage)에 보관.
// 워커가 세션을 못 주면 예전처럼 구글 토큰을 이 탭(sessionStorage)에만 둠. 바뀌면 'gtoken' 이벤트.
(() => {
  const API = "https://push.a2osoul-tracker.com";
  const read = (st) => { try { const x = JSON.parse(st.getItem("gtoken") || "null"); return x && x.exp > Date.now() ? x.t : ""; } catch (_) { return ""; } };
  window.GAUTH = {
    get: () => read(localStorage) || read(sessionStorage),
    async save(cred) {
      let t = cred, st = sessionStorage, exp = 0;
      try { exp = JSON.parse(atob(cred.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).exp * 1000; } catch (_) { exp = Date.now() + 36e5; }
      try {
        const r = await fetch(API + "/auth/google", { method: "POST", headers: { Authorization: "Bearer " + cred } });
        const j = await r.json();
        if (r.ok && j.token) { t = j.token; exp = j.exp; st = localStorage; }
      } catch (_) { /* 예전 방식으로 */ }
      try { st.setItem("gtoken", JSON.stringify({ t, exp })); } catch (_) { /* 저장 못 함 */ }
      window.dispatchEvent(new CustomEvent("gtoken", { detail: t }));
      return t;
    },
    clear() { try { localStorage.removeItem("gtoken"); sessionStorage.removeItem("gtoken"); } catch (_) { /* 무시 */ } },
  };
})();
