// APP_ZOOM_V1 (12/28): 앱(Capacitor)에선 손가락 확대·축소가 꺼져 있어서, 아이폰이 작은 입력칸·선택칸을 누를 때 화면을 저절로 키우면 되돌릴 수 없었음
//   → 앱 안의 모든 페이지에서 확대를 막고, 그래도 커졌으면 바로 원래 크기로. 웹 브라우저에선 아무것도 안 함(확대 그대로 가능)
(function () {
  var C = window.Capacitor; if (!(C && C.isNativePlatform && C.isNativePlatform())) return;
  var set = function (max) { var m = document.querySelector('meta[name="viewport"]'); if (m) m.setAttribute("content", "width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=" + max + ", viewport-fit=cover"); };
  set("1"); document.documentElement.style.touchAction = "manipulation";  // 두 번 톡톡 확대도 막음
  var v = window.visualViewport, t = 0; if (!v) return;
  var fix = function () { clearTimeout(t); t = setTimeout(function () { if (v.scale > 1.01) { set("1.001"); setTimeout(function () { set("1"); }, 60); } }, 250); };  // 값을 바꿔야 다시 계산함
  v.addEventListener("resize", fix); document.addEventListener("focusout", fix); window.addEventListener("pageshow", fix);
})();
