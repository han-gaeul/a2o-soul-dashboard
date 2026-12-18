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
    // 앱(웹뷰) 로그인 — 구글이 웹뷰 로그인을 막아서 앱 안 로그인(@capgo/capacitor-social-login)으로 ID 토큰을 받음.
    // iOS는 Apple 로그인도 같이 고르게 함 (앱 심사 4.8). 앱이 아니면 false → 웹 구글 로그인으로.
    // 문식당 앱은 user agent에 'MoonSikdang' (capacitor.config appendUserAgent) — 앱마다 iOS 구글 클라이언트가 다름
    appLogin(GID, t) {
      const C = window.Capacitor, SL = C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.SocialLogin;
      if (!SL || !GID) return false;
      const ios = C.getPlatform && C.getPlatform() === "ios";
      const IOS_ID = /MoonSikdang/.test(navigator.userAgent) ? IOS_MSD : IOS_TRACKER;
      const take = (r) => { const tok = r && r.result && r.result.idToken; if (tok) GAUTH.save(tok); };
      const viaGoogle = async () => {
        try {
          await SL.initialize({ google: { webClientId: GID, iOSClientId: IOS_ID, iOSServerClientId: GID, mode: "online", skipAuthOnlyAuthorizationAfterSignIn: true } });  // ID 토큰만 — 안드로이드 추가 권한 단계 건너뜀
          take(await SL.login({ provider: "google", options: {} }));
        } catch (e) { console.log("[앱 구글 로그인]", e && (e.message || e)); }
      };
      const viaApple = async () => {
        try { take(await SL.login({ provider: "apple", options: { scopes: [] } })); } catch (e) { console.log("[앱 Apple 로그인]", e && (e.message || e)); }
      };
      if (!ios) { viaGoogle(); return true; }
      (async () => {
        // Apple 로그인을 켠 빌드에서만 고르는 창 — 예전 빌드는 Apple 준비가 실패하니 바로 구글
        try { await SL.initialize({ apple: { clientId: "com.a2osoultracker." + (/MoonSikdang/.test(navigator.userAgent) ? "moonsikdang" : "tracker") } }); } catch (_) { return viaGoogle(); }
        const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
        const pick = mk("dialog", "login-pick");
        const close = () => { pick.close(); pick.remove(); };
        const apple = mk("button", "lp-apple", "\uF8FF  " + t("login_apple")), goog = mk("button", "lp-google", "G  " + t("login_google")), cancel = mk("button", "linkbtn", t("login_cancel"));
        [apple, goog, cancel].forEach((b) => { b.type = "button"; });
        apple.onclick = () => { close(); viaApple(); };
        goog.onclick = () => { close(); viaGoogle(); };
        cancel.onclick = close;
        pick.append(mk("h3", "", t("login_pick")), apple, goog, cancel);
        pick.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
        document.body.append(pick); pick.showModal();
      })();
      return true;
    },
  };
  const IOS_TRACKER = "978000846144-slgtah2gqj9l0kl20155cgvhfojbbqqu.apps.googleusercontent.com";
  const IOS_MSD = "978000846144-ch5ou61h6gtld0bah2c9pmms502u3c5r.apps.googleusercontent.com";
})();
