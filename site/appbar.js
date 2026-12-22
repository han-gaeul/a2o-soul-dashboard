// APP_BAR_V1 (12/22): 폰 웹으로 들어온 사람에게 앱 받기 띠 — 트래커(index)·문식당(menu) 맨 위
// 안 나오는 곳: 앱 안, 홈 화면에 추가한 앱, PC, 검색 봇, 중국어 안드로이드(구글 플레이를 못 쓰는 폰이 많음)
// ✕ 누르면 7일, '앱 받기'를 누르면 30일 동안 안 나옴. 정식 출시하면 app.html만 스토어 링크로 바꾸면 됨
(() => {
  const C = window.Capacitor, ua = navigator.userAgent;
  if ((C && C.isNativePlatform && C.isNativePlatform()) || matchMedia("(display-mode: standalone)").matches || navigator.standalone || window.__BOT) return;
  const and = /android/i.test(ua), ios = /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const T = { ko: ["알림도 바로 · 테스트 버전", "앱 받기", "닫기"], en: ["Alerts in the app · test version", "Get app", "Close"],
    ja: ["通知もアプリで・テスト版", "入手", "閉じる"], zh: ["App 直接收通知 · 测试版", "获取", "关闭"],
    es: ["Avisos en la app · prueba", "Obtener", "Cerrar"], id: ["Notifikasi di aplikasi · uji coba", "Dapatkan", "Tutup"],
    th: ["แจ้งเตือนในแอป · รุ่นทดสอบ", "รับแอป", "ปิด"], pt: ["Avisos no app · versão de teste", "Baixar", "Fechar"],
    fil: ["Alerts sa app · test version", "Kunin", "Isara"], vi: ["Thông báo trên app · bản thử", "Tải app", "Đóng"] };
  let L = (document.documentElement.lang || "ko").split("-")[0]; if (!T[L]) L = "en";
  if (!(and || ios) || (and && L === "zh")) return;
  const moon = /menu/.test(location.pathname), url = "app" + (moon ? "?a=moon" : ""), KEY = "appbar_until";
  const ev = () => { try { (window.__mnEv || ((k) => window.__stEv && window.__stEv(k.slice(4))))("act:cheer.appbar" + (moon ? "_mn" : "")); } catch (_) { /* 무시 */ } };
  const hide = (d) => { try { localStorage.setItem(KEY, String(Date.now() + d * 864e5)); } catch (_) { /* 무시 */ } };
  // 원래 있던 '앱 설치'(홈 화면에 추가) 버튼도 폰에서는 앱 받기로
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("#installBtn, #mnInstall"); if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation(); ev(); location.href = url;
  }, true);
  let until = 0; try { until = Number(localStorage.getItem(KEY)) || 0; } catch (_) { /* 무시 */ }
  if (Date.now() < until) return;
  const st = document.createElement("style");
  st.textContent = `.appbar { display: flex; align-items: center; gap: 9px; margin: 0 0 14px; padding: 8px 6px 8px 10px; border-radius: 16px; background: var(--card, #fff); border: 1px solid var(--line, #ddd1fb); color: var(--text, #16161d); }
.mn .appbar ~ .mn-top #mnInstall { display: none; }
.mn .appbar, .appbar.mnb { margin: 0; } .appbar img { width: 40px; height: 40px; border-radius: 10px; flex: none; } .appbar div { flex: 1; min-width: 0; line-height: 1.35; word-break: keep-all; overflow-wrap: anywhere; }
.appbar b { display: block; font-size: 14px; } .appbar small { font-size: 12px; color: var(--muted, #6b6b7b); }
.appbar a { flex: none; font-size: 14px; font-weight: 700; text-decoration: none; color: #fff; background: #6c4cf5; border-radius: 999px; padding: 9px 13px; white-space: nowrap; }
.appbar button { flex: none; width: 32px; height: 40px; border: 0; background: none; color: var(--muted, #6b6b7b); font-size: 16px; cursor: pointer; padding: 0; }`;
  const el = (t, x) => { const n = document.createElement(t); if (x) n.textContent = x; return n; };
  const bar = el("div"), im = el("img"), tx = el("div"), a = el("a", T[L][1]), x = el("button", "✕");
  bar.className = "appbar" + (moon ? " mnb" : ""); im.src = moon ? "icons/mn-192.png" : "icons/icon-192.png"; im.alt = "";
  tx.append(el("b", moon ? (L === "ko" ? "문식당 앱" : "MoonSikdang") : L === "ko" ? "SOUL Tracker 앱" : "SOUL Tracker"), el("small", T[L][0]));
  a.href = url; a.addEventListener("click", () => { ev(); hide(30); });
  x.type = "button"; x.setAttribute("aria-label", T[L][2]); x.onclick = () => { hide(7); bar.remove(); };
  bar.append(im, tx, a, x); document.head.append(st);
  const box = document.querySelector(moon ? "main.mn" : ".wrap"); if (box) box.prepend(bar);
})();
