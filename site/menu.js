// 오늘 뭐 먹지찬 — 지찬(MOON) 점메추 자판기
// 메뉴 이름: [한국어, 영어, 일본어, 중국어] — 나머지 언어는 영어 이름으로 보여요
// 멤버 추천은 공식 콘텐츠·프로필로 확인된 것만 (members.yml, 공식 릴스 'What's Your Menu?' 2026-11-21)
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
  const DI = { ko: 0, en: 1, ja: 2, zh: 3 }[LANG] ?? 1;

  const D = {};  // 한국어 이름 → [ko, en, ja, zh]
  const dish = (s) => s.split(";").map((x) => { const a = x.split("|").map((y) => y.trim()); D[a[0]] = a; return a[0]; });
  const MENU = {
    kr: { both: dish("김치찌개|Kimchi-jjigae|キムチチゲ|泡菜汤;된장찌개|Doenjang-jjigae|テンジャンチゲ|大酱汤;순두부찌개|Sundubu-jjigae|スンドゥブチゲ|嫩豆腐汤;제육볶음|Jeyuk-bokkeum|チェユクポックム|辣炒猪肉;비빔밥|Bibimbap|ビビンバ|拌饭;김치볶음밥|Kimchi-bokkeumbap|キムチポックムパ|泡菜炒饭;부대찌개|Budae-jjigae|プデチゲ|部队锅;갈비탕|Galbitang|カルビタン|排骨汤;육개장|Yukgaejang|ユッケジャン|辣牛肉汤;칼국수|Kalguksu|カルグクス|刀切面;수육|Suyuk|スユク|白切肉;냉면|Naengmyeon|ネンミョン|冷面;불고기 백반|Bulgogi-baekban|プルコギペクパン|烤肉套餐;순댓국|Sundaeguk|スンデクッ|血肠汤饭;콩나물국밥|Kongnamul-gukbap|コンナムルクッパ|豆芽汤饭;수제비|Sujebi|スジェビ|面片汤"),
          dinner: dish("삼겹살|Samgyeopsal|サムギョプサル|烤五花肉;닭갈비|Dakgalbi|タッカルビ|铁板鸡;보쌈|Bossam|ポッサム|菜包肉;족발|Jokbal|チョッパル|猪蹄;감자탕|Gamjatang|カムジャタン|土豆排骨汤;곱창|Gopchang|コプチャン|烤牛小肠;찜닭|Jjimdak|チムタク|安东炖鸡;닭볶음탕|Dakbokkeumtang|タッポックムタン|辣炖鸡块").concat(["해물파전"]),
          night: dish("라면|Ramyeon|ラミョン|韩式泡面;닭발|Dakbal|タッパル|辣鸡爪;편의점 야식 세트|Convenience store snack haul|コンビニ夜食セット|便利店夜宵") },
    cn: { both: dish("짜장면|Jajangmyeon|チャジャンミョン|炸酱面;짬뽕|Jjamppong|チャンポン|炒码面;볶음밥|Bokkeumbap|ポックムパ|炒饭;마파두부밥|Mapadubu-bap|マパドゥブパ|麻婆豆腐饭;잡채밥|Japchae-bap|チャプチェパ|杂菜饭;울면|Ulmyeon|ウルミョン|卤面"),
          dinner: dish("탕수육|Tangsuyuk|タンスユク|糖醋肉;마라탕|Maratang|マラタン|麻辣烫;마라샹궈|Mara-syanggwo|マラシャングォ|麻辣香锅;양꼬치|Yang-kkochi|ヤンコチ|羊肉串"),
          night: dish("군만두|Gunmandu|クンマンドゥ|煎饺") },
    jp: { both: dish("돈카츠|Tonkatsu|とんかつ|炸猪排;라멘|Ramen|ラーメン|日式拉面;규동|Gyudon|牛丼|牛肉饭;오야코동|Oyakodon|親子丼|亲子丼;우동|Udon|うどん|乌冬面;소바|Soba|そば|荞麦面;카레라이스|Curry rice|カレーライス|咖喱饭;텐동|Tendon|天丼|天妇罗盖饭"),
          dinner: dish("초밥|Sushi|寿司|寿司;회덮밥|Raw fish rice bowl|海鮮丼|生鱼片拌饭;야키토리|Yakitori|焼き鳥|日式烤鸡串;스키야키|Sukiyaki|すき焼き|寿喜烧") },
    west: { both: dish("크림 파스타|Cream pasta|クリームパスタ|奶油意面;토마토 파스타|Tomato pasta|トマトパスタ|番茄意面;햄버거|Burger|ハンバーガー|汉堡;샌드위치|Sandwich|サンドイッチ|三明治;리조또|Risotto|リゾット|意式烩饭;오므라이스|Omurice|オムライス|蛋包饭"),
            dinner: dish("스테이크|Steak|ステーキ|牛排;피자|Pizza|ピザ|披萨;치킨|Chicken|チキン|炸鸡"),
            night: ["치킨", "피자"] },
    snack: { both: dish("떡볶이|Tteokbokki|トッポッキ|炒年糕;김밥|Gimbap|キンパ|紫菜包饭;라볶이|Rabokki|ラッポッキ|泡面炒年糕;쫄면|Jjolmyeon|チョルミョン|筋面;순대|Sundae|スンデ|米肠;만두|Mandu|マンドゥ|饺子;잔치국수|Janchi-guksu|チャンチグクス|喜面"),
             dinner: dish("떡볶이+튀김 세트|Tteokbokki & twigim set|トッポッキ＆ティギムセット|炒年糕炸物套餐;치즈 라볶이|Cheese rabokki|チーズラッポッキ|芝士泡面炒年糕"),
             night: dish("컵라면|Cup ramyeon|カップラミョン|杯面").concat(["떡볶이"]) },
    sea: { both: dish("쌀국수|Pho|フォー|越南河粉;팟타이|Pad thai|パッタイ|泰式炒河粉;카오팟|Khao pad|カオパット|泰式炒饭;분짜|Bun cha|ブンチャー|烤肉米粉;나시고랭|Nasi goreng|ナシゴレン|印尼炒饭;반미|Banh mi|バインミー|越南法棍"),
           dinner: dish("똠얌꿍|Tom yum goong|トムヤムクン|冬阴功汤;푸팟퐁커리|Pu pad pong curry|プーパッポンカリー|咖喱炒蟹;월남쌈|Fresh spring rolls|生春巻き|越南春卷") },
    light: { both: dish("포케|Poke bowl|ポケ|夏威夷盖饭;샐러드|Salad|サラダ|沙拉;편의점 도시락|Convenience store lunchbox|コンビニ弁当|便利店盒饭;컵밥|Cup rice|カップご飯|杯饭;유부초밥|Inari sushi|いなり寿司|豆皮寿司"),
             dinner: dish("샤브샤브|Shabu-shabu|しゃぶしゃぶ|涮涮锅").concat(["월남쌈"]) },
  };
  dish("해물찜|Haemul-jjim|ヘムルチム|海鲜炖;해물파전|Haemul-pajeon|ヘムルパジョン|海鲜煎饼;치즈김치볶음밥|Cheese kimchi-bokkeumbap|チーズキムチポックムパ|芝士泡菜炒饭;두바이 초콜릿|Dubai chocolate|ドバイチョコ|迪拜巧克力;망고 말랭이|Dried mango|ドライマンゴー|芒果干");
  const CATS = ["any", ...Object.keys(MENU)];
  const SOUP = new Set(["김치찌개", "된장찌개", "순두부찌개", "부대찌개", "갈비탕", "육개장", "칼국수", "순댓국", "콩나물국밥", "감자탕", "닭볶음탕", "짬뽕", "울면", "마라탕", "라멘", "우동", "쌀국수", "똠얌꿍", "샤브샤브", "잔치국수", "라면", "컵라면", "스키야키"]);
  // 메뉴 그림: 맞는 이모지가 있는 메뉴만 (없는 한식은 그림 없이 — 사진·아이콘은 나중에)
  const EMO = {"김치찌개": "🍲", "된장찌개": "🍲", "순두부찌개": "🍲", "제육볶음": "🥘", "부대찌개": "🍲", "갈비탕": "🍲", "육개장": "🍲", "칼국수": "🍜", "불고기 백반": "🍱", "순댓국": "🍲", "콩나물국밥": "🍲", "수제비": "🍲", "삼겹살": "🥓", "닭갈비": "🥘", "감자탕": "🍲", "곱창": "🥘", "찜닭": "🍗", "닭볶음탕": "🍲", "라면": "🍜", "닭발": "🍗", "편의점 야식 세트": "🏪", "마파두부밥": "🍛", "잡채밥": "🍛", "울면": "🍜", "마라탕": "🍲", "마라샹궈": "🥘", "양꼬치": "🍢", "군만두": "🥟", "라멘": "🍜", "규동": "🍚", "오야코동": "🍚", "우동": "🍜", "소바": "🍜", "카레라이스": "🍛", "텐동": "🍤", "초밥": "🍣", "회덮밥": "🍚", "야키토리": "🍢", "스키야키": "🍲", "크림 파스타": "🍝", "토마토 파스타": "🍝", "햄버거": "🍔", "샌드위치": "🥪", "리조또": "🍚", "오므라이스": "🍳", "스테이크": "🥩", "피자": "🍕", "치킨": "🍗", "만두": "🥟", "잔치국수": "🍜", "컵라면": "🍜", "쌀국수": "🍜", "팟타이": "🍝", "카오팟": "🍛", "분짜": "🍜", "나시고랭": "🍛", "반미": "🥖", "똠얌꿍": "🍲", "푸팟퐁커리": "🦀", "월남쌈": "🥗", "포케": "🥗", "샐러드": "🥗", "편의점 도시락": "🍱", "컵밥": "🍚", "유부초밥": "🍣", "샤브샤브": "🍲", "해물찜": "🦐", "두바이 초콜릿": "🍫", "망고 말랭이": "🥭"};
  const NO_MAP = new Set(["편의점 야식 세트", "편의점 도시락", "컵밥", "컵라면", "라면"]);  // 식당에서 안 파는 것
  const dn = (k) => (D[k] || [k])[DI] || k;

  // 멤버: 콜 순서. fav = [메뉴, 종류, 문구 키], dessert = 후식
  const MEMBERS = [
    { n: "MOON", ko: "문", nat: "kr", home: ["kr"] },
    { n: "SORA", ko: "소라", nat: "jp", home: ["jp"], fav: [["카레라이스", "jp", "mn_f_pick"]] },
    { n: "SEOHA", ko: "서하", nat: "kr", home: ["kr"], fav: [["초밥", "jp", "mn_f_pick"]] },
    { n: "TEO", ko: "테오", nat: "cn", home: ["cn"], fav: [["짜장면", "cn", "mn_f_soul"]], dessert: "두바이 초콜릿" },
    { n: "GAKU", ko: "가쿠", nat: "jp", home: ["jp"], fav: [["수육", "kr", "mn_f_rec"], ["초밥", "jp", "mn_f_sea"], ["회덮밥", "jp", "mn_f_sea"], ["해물찜", "kr", "mn_f_sea"], ["해물파전", "kr", "mn_f_sea"]] },
    { n: "JUNE", ko: "준", nat: "cn", home: ["cn"] },
    { n: "HANSUNG", ko: "한성", nat: "kr", home: ["kr"], fav: [["피자", "west", "mn_f_like"]] },
    { n: "LUCIEN", ko: "루시엔", nat: "krus", home: ["kr", "west"] },
    { n: "SEE-ONE", ko: "시원", nat: "krjp", home: ["kr", "jp"] },
    { n: "ALURE", ko: "알루어", nat: "th", home: ["sea"] },
    { n: "TAI", ko: "타이", nat: "cn", home: ["cn"], fav: [["갈비탕", "kr", "mn_f_pick"]] },
    { n: "SONO", ko: "소노", nat: "jp", home: ["jp"] },
    { n: "ZAI", ko: "자이", nat: "cn", home: ["cn"] },
    { n: "AYDEN", ko: "에이든", nat: "cn", home: ["cn"] },
    { n: "ZET", ko: "제트", nat: "cn", home: ["cn"], fav: [["치즈김치볶음밥", "kr", "mn_f_pick"]], dessert: "망고 말랭이" },
  ];
  const mname = (m) => (LANG === "ko" ? m.ko : m.n);

  const $ = (id) => document.getElementById(id);
  const now = new Date(), mon = now.getMonth() + 1, hr = now.getHours();
  let COLD = mon === 12 || mon <= 2 || mon === 11;  // 날씨를 못 받으면 계절로
  let WX = null;  // 서울 지금 날씨 {temp, kind: clear|cloudy|rain|snow}
  const RAINY = new Set(["해물파전", "칼국수", "수제비", "잔치국수", "짬뽕"]);
  const COOL = new Set(["냉면", "쫄면", "소바", "샐러드", "포케", "월남쌈", "회덮밥", "초밥"]);
  let meal = hr >= 21 || hr < 4 ? "night" : hr >= 15 ? "dinner" : "lunch";
  let cat = store.get("mn_cat", "any"); if (!CATS.includes(cat)) cat = "any";
  let hist = store.get("mn_hist", []);
  let no = store.get("mn_no", 1);
  let last = "";
  let cur = null;
  let onShow = () => {};  // 식권이 바뀔 때 (팬 맛집 목록 갱신)  // 지금 식권 {menu, label, note}

  const items = (c) => {
    const m = MENU[c];
    return [...new Set([...m.both, ...(meal !== "lunch" ? m.dinner || [] : []), ...(meal === "night" ? m.night || [] : [])])].map((x) => [x, c]);
  };
  const HOT = () => WX && WX.temp >= 27;
  const weight = ([x, c]) => (COLD && SOUP.has(x) ? 2 : 1)
    * (WX && (WX.kind === "rain" || WX.kind === "snow") && (RAINY.has(x) || SOUP.has(x)) ? 2 : 1)
    * (HOT() && COOL.has(x) ? 3 : 1)
    * (meal === "night" && (MENU[c].night || []).includes(x) ? 3 : 1);
  const pool = (cats, homeOf) => {
    const out = [];
    cats.forEach((c) => items(c).forEach((it) => {
      if (it[0] === last) return;
      const w = weight(it) * (homeOf && homeOf.includes(c) ? 3 : 1);
      for (let i = 0; i < w; i++) out.push(it);
    }));
    return out;
  };
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const ctxNote = (x) => {
    if (meal === "night" && hr >= 21) return t("mn_note_night");
    if (WX && WX.kind === "rain" && (RAINY.has(x) || SOUP.has(x))) return t("mn_note_rain");
    if (WX && WX.kind === "snow" && SOUP.has(x)) return t("mn_note_snow");
    if (HOT() && COOL.has(x)) return t("mn_note_hot");
    if (COLD && SOUP.has(x)) return t("mn_note_cold");
    return null;
  };

  function renderControls() {
    document.querySelectorAll("#mnMeal button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.meal === meal));
    $("mnCats").replaceChildren(...CATS.map((c) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = t("mn_cat_" + c); b.setAttribute("aria-pressed", c === cat);
      b.onclick = () => { cat = c; store.set("mn_cat", c); renderControls(); };
      return b;
    }));
  }
  function show(menu, label, note, save = true) {
    cur = { menu, label, note };
    $("mnNo").textContent = "No. " + String(no).padStart(4, "0");
    $("mnMealT").textContent = t("mn_ticket", { m: t("mn_meal_" + meal) });
    $("mnMenu").textContent = dn(menu);
    onShow();
    const pic = $("mnPic");
    pic.textContent = EMO[menu] || ""; pic.hidden = !EMO[menu];
    $("mnCat").textContent = label;
    $("mnNote").textContent = note;
    const mp = $("mnMap");
    mp.hidden = NO_MAP.has(menu);
    mp.href = LANG === "ko" ? "https://map.naver.com/p/search/" + encodeURIComponent(menu)
      : "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(dn(menu) + (DI >= 2 ? "" : " near me"));
    const tk = $("mnTicket");
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) { tk.classList.remove("print"); void tk.offsetWidth; tk.classList.add("print"); }
    if (!save) return;
    const d = new Date();
    hist.unshift({ m: menu, w: meal, t: `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}` });
    hist = hist.slice(0, 8); store.set("mn_hist", hist); no++; store.set("mn_no", no); renderHist();
  }
  function renderHist() {
    const ol = $("mnHist");
    if (!hist.length) { const li = document.createElement("li"); li.className = "muted"; li.textContent = t("mn_hist_empty"); ol.replaceChildren(li); return; }
    ol.replaceChildren(...hist.map((h) => {
      const li = document.createElement("li"), a = document.createElement("span"), b = document.createElement("span");
      a.textContent = dn(h.m); b.textContent = `${t("mn_meal_" + (h.w || "lunch"))} · ${h.t}`; b.className = "muted";
      li.append(a, b); return li;
    }));
  }
  function pick() {
    const p = pool(cat === "any" ? Object.keys(MENU) : [cat]);
    const go = $("mnGo"); go.disabled = true;
    const finish = () => {
      const [m, c] = rnd(p); last = m;
      show(m, t("mn_cat_" + c), ctxNote(m) || rnd(t("mn_notes"))); go.disabled = false;
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return finish();
    let n = 0;
    const tick = setInterval(() => { const [m, c] = rnd(p); $("mnMenu").textContent = dn(m); $("mnCat").textContent = t("mn_cat_" + c); if (++n > 9) { clearInterval(tick); finish(); } }, 70);
  }
  function askMember(mb) {
    const who = mname(mb);
    let menu, c, note;
    if (mb.fav && Math.random() < 0.5) {
      const f = mb.fav.filter((x) => x[0] !== last);
      const [fm, fc, key] = rnd(f.length ? f : mb.fav);
      menu = fm; c = fc; note = t(key, { m: who, f: dn(fm) });
    } else {
      [menu, c] = rnd(pool(Object.keys(MENU), mb.home));
      note = mb.home.includes(c) ? t("mn_home", { m: who, n: t("mn_nat_" + mb.nat) }) : t("mn_rand", { m: who });
    }
    if (mb.dessert) note += " · " + t("mn_dessert", { m: who, f: dn(mb.dessert) });
    last = menu;
    show(menu, t("mn_rec", { m: who }), note);
  }

  // 결과 이미지 (1080×1350) — 저장하거나 X에 올릴 때 첨부
  async function ticketImage() {
    try { await document.fonts.load("800 64px 'Pretendard Variable'"); } catch (_) { /* 무시 */ }
    const W = 1080, H = 1350, cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const g = cv.getContext("2d");
    const F = "'Pretendard Variable', Pretendard, -apple-system, 'Apple SD Gothic Neo', 'Noto Sans KR', 'Noto Sans JP', 'Noto Sans SC', 'Noto Sans Thai', sans-serif";
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, "#efeafe"); bg.addColorStop(1, "#dfe8ff");
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = "#16161d"; g.textAlign = "center";
    g.font = `800 64px ${F}`; g.fillText(t("mn_title"), W / 2, 150);
    g.fillStyle = "#6b6b7b"; g.font = `500 34px ${F}`; g.fillText(t("mn_img_sub"), W / 2, 210);
    // 식권
    const x = 110, y = 270, w = W - 220, h = 760, r = 24;
    g.save(); g.shadowColor = "rgba(40,20,90,.12)"; g.shadowBlur = 40; g.shadowOffsetY = 12;
    g.fillStyle = "#fffdf6"; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.restore();
    g.fillStyle = bg;
    for (const cx of [x, x + w]) { g.beginPath(); g.arc(cx, y + 560, 26, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = "#6b6b7b"; g.font = `500 32px ui-monospace, Menlo, monospace`;
    g.textAlign = "left"; g.fillText($("mnNo").textContent, x + 50, y + 80);
    g.textAlign = "right"; g.fillText($("mnMealT").textContent, x + w - 50, y + 80);
    g.textAlign = "center";
    const up = EMO[cur.menu] ? 0 : 90;  // 그림이 없으면 이름을 위로
    if (EMO[cur.menu]) { g.font = `150px ${F}`; g.fillText(EMO[cur.menu], W / 2, y + 260); }
    g.fillStyle = "#16161d";
    const name = dn(cur.menu);
    let size = 120; g.font = `800 ${size}px ${F}`;
    while (g.measureText(name).width > w - 100 && size > 56) { size -= 6; g.font = `800 ${size}px ${F}`; }
    g.fillText(name, W / 2, y + 400 - up);
    g.fillStyle = "#5534d6"; g.font = `700 40px ${F}`; g.fillText(cur.label, W / 2, y + 480 - up);
    g.strokeStyle = "#d9d4e8"; g.lineWidth = 4; g.setLineDash([16, 14]);
    g.beginPath(); g.moveTo(x + 50, y + 560); g.lineTo(x + w - 50, y + 560); g.stroke(); g.setLineDash([]);
    g.fillStyle = "#4a4a58"; g.font = `500 34px ${F}`;
    const words = cur.note.split(" "); let line = "", ly = y + 640;
    for (const wd of words) {
      const test = line ? line + " " + wd : wd;
      if (g.measureText(test).width > w - 120 && line) { g.fillText(line, W / 2, ly); line = wd; ly += 50; } else line = test;
    }
    if (line) g.fillText(line, W / 2, ly);
    // 도장
    g.save(); g.translate(x + w - 120, y + 170); g.rotate(-0.25);
    g.strokeStyle = "#d8352a"; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 70, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "#d8352a"; g.font = `800 30px ${F}`; g.fillText(t("mn_stamp"), 0, 11); g.restore();
    g.fillStyle = "#6c4cf5"; g.font = `700 36px ${F}`; g.fillText("a2osoul-tracker.com", W / 2, 1230);
    g.fillStyle = "#6b6b7b"; g.font = `500 26px ${F}`; g.fillText("#A2OSOUL  #MOON  #문지찬", W / 2, 1280);
    return new Promise((res) => cv.toBlob(res, "image/png"));
  }
  const fileName = () => `menu-${new Date().toISOString().slice(0, 10)}.png`;
  function download(blob) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = fileName();
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const shareText = () => t("mn_share_text", { m: t("mn_meal_" + meal), f: dn(cur.menu) }) + "\n#A2OSOUL #MOON #문지찬";
  const siteUrl = () => "https://a2osoul-tracker.com/menu.html" + (LANG === "ko" ? "" : "?lang=" + LANG);
  async function onSave() {
    const blob = await ticketImage(); if (!blob) return;
    download(blob); $("mnMsg").textContent = t("mn_saved");
  }
  async function onShareX() {
    const blob = await ticketImage();
    const file = blob && new File([blob], fileName(), { type: "image/png" });
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], text: shareText() + "\n" + siteUrl() }); return; }
      catch (e) { if (e && e.name === "AbortError") return; }
    }
    if (blob) download(blob);
    $("mnMsg").textContent = t("mn_x_attach");
    window.open("https://x.com/intent/tweet?text=" + encodeURIComponent(shareText()) + "&url=" + encodeURIComponent(siteUrl()), "_blank", "noopener");
  }

  // 화면 문구
  document.title = t("mn_title") + " · SOUL Tracker";
  document.querySelectorAll("[data-mn]").forEach((n) => { n.textContent = t(n.dataset.mn); });
  $("mnBack").href = "./" + (LANG === "ko" ? "" : "?lang=" + LANG) + "#members";
  function renderCtx() {
    const chip = (icon, text, cls, title) => {
      const c = document.createElement("span"); c.className = "cx" + (cls ? " " + cls : "");
      const i = document.createElement("i"); i.textContent = icon; i.setAttribute("aria-hidden", "true");
      c.append(i, document.createTextNode(text)); if (title) c.title = title; return c;
    };
    const out = [chip("🕑", `${String(hr).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`)];
    if (WX) out.push(chip({ clear: "☀️", cloudy: "☁️", rain: "🌧️", snow: "❄️" }[WX.kind], t("mn_wx", { t: Math.round(WX.temp), w: t("mn_wx_" + WX.kind) })));
    if (WX && (WX.kind === "rain" || WX.kind === "snow")) out.push(chip("🍲", t("mn_b_rain"), "up", t("mn_ctx_rain")));
    else if (HOT()) out.push(chip("🧊", t("mn_b_hot"), "up", t("mn_ctx_hot")));
    else if (COLD) out.push(chip("🍲", t("mn_b_cold"), "up", t("mn_ctx_cold")));
    if (meal === "night") out.push(chip("🌙", t("mn_b_night"), "up", t("mn_ctx_night")));
    $("mnCtx").replaceChildren(...out);
  }
  renderCtx();
  // 서울 날씨 (Open-Meteo, 키 없음) — 못 받으면 계절 기준 그대로
  (async () => {
    try {
      const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 6000);
      const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=37.5665&longitude=126.978&current=temperature_2m,weather_code&timezone=Asia%2FSeoul", { signal: ac.signal });
      clearTimeout(tm);
      const c = (await r.json()).current;
      if (!c || typeof c.temperature_2m !== "number") return;
      const w = c.weather_code;
      const kind = (w >= 71 && w <= 77) || w === 85 || w === 86 ? "snow" : (w >= 51 && w <= 67) || (w >= 80 && w <= 82) || w >= 95 ? "rain" : w <= 1 ? "clear" : "cloudy";
      WX = { temp: c.temperature_2m, kind };
      COLD = WX.temp <= 8;
      renderCtx();
    } catch (_) { /* 계절 기준 */ }
  })();
  document.querySelectorAll("#mnMeal button").forEach((b) => {
    b.textContent = t("mn_meal_" + b.dataset.meal);
    b.onclick = () => { meal = b.dataset.meal; renderControls(); renderCtx(); $("mnMealT").textContent = t("mn_ticket", { m: t("mn_meal_" + meal) }); };
  });
  $("mnAsk").replaceChildren(...MEMBERS.map((mb) => {
    const b = document.createElement("button"), s1 = document.createElement("b"), s2 = document.createElement("span");
    b.type = "button"; s1.textContent = mname(mb); s2.textContent = t("mn_nat_" + mb.nat);
    b.append(s1, s2); b.onclick = () => askMember(mb); return b;
  }));
  $("mnGo").onclick = pick;
  $("mnClear").onclick = () => { hist = []; store.set("mn_hist", hist); renderHist(); };
  $("mnSave").onclick = onSave;
  $("mnX").onclick = onShareX;
  // ---------- 팬 추천 맛집 (워커 /food/*) — 구글 로그인한 사람만 등록, 신고 3번이면 숨김 ----------
  {
    const API = "https://push.a2osoul-tracker.com";
    const dev = (() => { try { let d = JSON.parse(localStorage.getItem("dev")); if (!d) { d = crypto.getRandomValues(new Uint32Array(4)).join("-"); localStorage.setItem("dev", JSON.stringify(d)); } return d; } catch (_) { return "x"; } })();
    const gtok = () => { try { const x = JSON.parse(sessionStorage.getItem("gtoken") || "null"); return x && x.exp > Date.now() ? x.t : ""; } catch (_) { return ""; } };
    const api = async (path, body) => {
      const tok = gtok();
      const r = await fetch(API + path, { method: body ? "POST" : "GET", body: body ? JSON.stringify(body) : undefined,
        headers: { "Content-Type": "application/json", "X-Device": dev, ...(tok ? { Authorization: "Bearer " + tok } : {}) } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error === "login" ? t("fd_need_login") : j.error || String(r.status));
      return j;
    };
    let items = [], me = { login: false, admin: false }, scope = "kr", shown = 8;
    const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    const safe = (u) => (/^https:\/\//.test(u || "") ? u : "");
    const menuName = (m) => (D[m] ? dn(m) : m);
    function row(it) {
      const li = mk("li", it.hidden ? "hid" : "");
      const top = mk("div"); top.append(mk("span", "nm", it.name));
      if (it.visit) { top.append(" "); top.append(mk("span", "badge", t("fd_visit_badge"))); }
      li.append(top, mk("div", "sub", `${it.area} · ${menuName(it.menu)}`));
      if (it.note) li.append(mk("div", "note", it.note));
      const acts = mk("div", "acts");
      const a = mk("a", "", t("fd_map_link")); a.href = safe(it.map); a.target = "_blank"; a.rel = "noopener nofollow"; acts.append(a);
      if (it.visit) { const s2 = mk("a", "", t("fd_src")); s2.href = safe(it.visit); s2.target = "_blank"; s2.rel = "noopener nofollow"; acts.append(s2); }
      const btn = (label, fn) => { const b = mk("button", "", label); b.type = "button"; b.onclick = fn; acts.append(b); };
      if (it.mine || me.admin) btn(t("fd_delete"), async () => { if (!confirm(t("fd_delete_q"))) return; try { await api("/food/delete", { id: it.id }); load(); } catch (e) { alert(e.message); } });
      if (!it.mine && me.login) btn(t("fd_report"), async () => { if (!confirm(t("fd_report_q"))) return; try { await api("/food/report", { id: it.id }); alert(t("fd_reported")); load(); } catch (e) { alert(e.message); } });
      if (me.admin) {
        btn(it.hidden ? "보이기" : "숨기기", () => api("/food/admin", { id: it.id, action: it.hidden ? "show" : "hide" }).then(load));
        if (it.visitPending) btn("방문 확인", () => api("/food/admin", { id: it.id, action: "verify" }).then(load));
        if (it.visit) btn("방문 해제", () => api("/food/admin", { id: it.id, action: "unverify" }).then(load));
      }
      li.append(acts);
      return li;
    }
    function render() {
      const list = items.filter((x) => x.scope === scope);
      $("fdList").replaceChildren(...list.slice(0, shown).map(row));
      $("fdMore").hidden = list.length <= shown;
      $("fdMsg").textContent = list.length ? "" : t("fd_empty");
      document.querySelectorAll("#fdScope button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.s === scope));
      renderHere();
    }
    function renderHere() {
      if (!cur) return;
      const here = items.filter((x) => x.menu === cur.menu && !x.hidden);
      $("fdHere").hidden = !here.length;
      if (!here.length) return;
      $("fdHereT").textContent = t("fd_here", { m: dn(cur.menu) });
      $("fdHereList").replaceChildren(...here.slice(0, 3).map(row));
    }
    onShow = () => setTimeout(renderHere);
    async function load() {
      try { const j = await api("/food/list"); items = j.items || []; me = j; render(); }
      catch (_) { $("fdMsg").textContent = t("fd_fail"); }
    }
    document.querySelectorAll("#fdScope button").forEach((b) => { b.onclick = () => { scope = b.dataset.s; shown = 8; render(); }; });
    $("fdMore").onclick = () => { shown += 8; render(); };

    // 등록 폼
    let fscope = "kr";
    const dlg = $("fdDlg");
    const sel = $("fdMenu");
    sel.replaceChildren(...Object.keys(D).filter((k) => !["두바이 초콜릿", "망고 말랭이"].includes(k))
      .sort((a, b) => dn(a).localeCompare(dn(b), LANG)).map((k) => { const o = mk("option", "", dn(k)); o.value = k; return o; }),
      Object.assign(mk("option", "", t("fd_menu_other")), { value: "__other" }));
    sel.onchange = () => { $("fdMenuOther").hidden = sel.value !== "__other"; };
    $("fdMenuOther").placeholder = t("fd_menu_ph");
    const setScope = (v) => { fscope = v; document.querySelectorAll("#fdFormScope button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.s === v)); $("fdArea").placeholder = t(v === "kr" ? "fd_area_ph_kr" : "fd_area_ph_global"); };
    document.querySelectorAll("#fdFormScope button").forEach((b) => { b.onclick = () => setScope(b.dataset.s); });
    $("fdMapUrl").placeholder = t("fd_map_ph"); $("fdVisit").placeholder = t("fd_visit_ph");
    const loginBox = () => {
      const box = $("fdLoginBox");
      if (gtok()) { box.replaceChildren(mk("p", "fd-msg", "✓ " + t("fd_logged"))); return; }
      const b = mk("button", "fd-login", "G  " + t("fd_login")); b.type = "button";
      b.onclick = async () => {
        let GID = "";
        try { GID = ((await (await fetch("data/dashboard.json")).json()).push || {}).google_client_id || ""; } catch (_) { /* 무시 */ }
        if (!GID) { $("fdErr").textContent = t("fd_fail"); return; }
        const go = () => { google.accounts.id.initialize({ client_id: GID, callback: (r) => {
          const exp = JSON.parse(atob(r.credential.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).exp * 1000;
          try { sessionStorage.setItem("gtoken", JSON.stringify({ t: r.credential, exp })); } catch (_) { /* 무시 */ }
          loginBox(); load();
        } }); google.accounts.id.prompt(); };
        if (window.google && window.google.accounts) return go();
        const sc = document.createElement("script"); sc.src = "https://accounts.google.com/gsi/client"; sc.onload = go; document.head.append(sc);
      };
      box.replaceChildren(b);
    };
    $("fdAdd").onclick = () => {
      $("fdErr").textContent = ""; setScope(scope); loginBox();
      if (cur && D[cur.menu]) sel.value = cur.menu;
      $("fdMenuOther").hidden = sel.value !== "__other";
      dlg.showModal();
    };
    $("fdCancel").onclick = () => dlg.close();
    $("fdForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!gtok()) { $("fdErr").textContent = t("fd_need_login"); return; }
      const menu = sel.value === "__other" ? $("fdMenuOther").value.trim() : sel.value;
      const body = { name: $("fdName").value.trim(), area: $("fdArea").value.trim(), scope: fscope, menu, map: $("fdMapUrl").value.trim(), note: $("fdNote").value.trim(), visit_src: $("fdVisit").value.trim() };
      if (!body.name || !body.area || !body.menu || !body.map) { $("fdErr").textContent = t("fd_need"); return; }
      $("fdSubmit").disabled = true;
      try { await api("/food/add", body); dlg.close(); $("fdForm").reset(); scope = fscope; $("mnMsg").textContent = t("fd_done"); load(); }
      catch (er) { $("fdErr").textContent = er.message; }
      $("fdSubmit").disabled = false;
    });
    load();
  }
  renderControls(); renderHist();
  show("김치찌개", t("mn_cat_kr"), t("mn_notes")[0], false);
})();
