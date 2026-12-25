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
  // iOS 앱은 Apple 로그인도 있어서 '구글'만 말하지 않음
  const LG = (k) => (window.Capacitor?.isNativePlatform?.() && window.Capacitor.getPlatform?.() === "ios" ? k + "_any" : k);

  const D = {};  // 한국어 이름 → [ko, en, ja, zh]
  const dish = (s) => s.split(";").map((x) => { const a = x.split("|").map((y) => y.trim()); D[a[0]] = a; return a[0]; });
  const MENU = {
    kr: { both: dish("김치찌개|Kimchi-jjigae|キムチチゲ|泡菜汤;된장찌개|Doenjang-jjigae|テンジャンチゲ|大酱汤;순두부찌개|Sundubu-jjigae|スンドゥブチゲ|嫩豆腐汤;제육볶음|Jeyuk-bokkeum|チェユクポックム|辣炒猪肉;비빔밥|Bibimbap|ビビンバ|拌饭;김치볶음밥|Kimchi-bokkeumbap|キムチポックムパ|泡菜炒饭;부대찌개|Budae-jjigae|プデチゲ|部队锅;갈비탕|Galbitang|カルビタン|排骨汤;육개장|Yukgaejang|ユッケジャン|辣牛肉汤;칼국수|Kalguksu|カルグクス|刀切面;수육|Suyuk|スユク|白切肉;냉면|Naengmyeon|ネンミョン|冷面;불고기 백반|Bulgogi-baekban|プルコギペクパン|烤肉套餐;순댓국|Sundaeguk|スンデクッ|血肠汤饭;콩나물국밥|Kongnamul-gukbap|コンナムルクッパ|豆芽汤饭;수제비|Sujebi|スジェビ|面片汤;설렁탕|Seolleongtang|ソルロンタン|雪浓汤;뼈해장국|Ppyeo-haejangguk|ピョヘジャングク|脊骨解酒汤;삼계탕|Samgyetang|サムゲタン|参鸡汤;떡국|Tteokguk|トックク|年糕汤;생선구이|Grilled fish|焼き魚|烤鱼;오징어볶음|Ojingeo-bokkeum|イカの辛炒め|辣炒鱿鱼;쌈밥|Ssambap|サムパプ|菜包饭;비빔국수|Bibim-guksu|ビビン麺|拌面;막국수|Makguksu|マッククス|荞麦拌面;떡만둣국|Tteok-manduguk|餅入り餃子スープ|年糕饺子汤;전복죽|Abalone porridge|あわび粥|鲍鱼粥;돌솥비빔밥|Dolsot bibimbap|石焼ビビンバ|石锅拌饭;육회비빔밥|Yukhoe bibimbap|ユッケビビンバ|生拌牛肉拌饭;청국장|Cheonggukjang|チョングクチャン|清麴酱汤;김치찜|Kimchi-jjim|キムチチム|炖泡菜;동태탕|Dongtae-tang|スケトウダラ鍋|明太鱼汤;추어탕|Chueotang|どじょう汁|泥鳅汤;돼지국밥|Dwaeji-gukbap|テジクッパ|猪肉汤饭;소고기국밥|Beef gukbap|牛肉クッパ|牛肉汤饭;고등어조림|Braised mackerel|サバの煮付け|炖青花鱼;간장게장|Ganjang-gejang|カンジャンケジャン|酱油蟹;콩국수|Kongguksu|コングクス|豆浆面;닭칼국수|Dak-kalguksu|鶏カルグクス|鸡肉刀切面;물회|Mulhoe|ムルフェ|冷拌生鱼片汤;주꾸미볶음|Jukkumi-bokkeum|イイダコの辛炒め|辣炒小章鱼;낙지볶음|Nakji-bokkeum|テナガダコの辛炒め|辣炒章鱼;오삼불고기|Osam-bulgogi|イカと豚の辛炒め|鱿鱼五花肉"),
          dinner: dish("삼겹살|Samgyeopsal|サムギョプサル|烤五花肉;닭갈비|Dakgalbi|タッカルビ|铁板鸡;보쌈|Bossam|ポッサム|菜包肉;족발|Jokbal|チョッパル|猪蹄;감자탕|Gamjatang|カムジャタン|土豆排骨汤;곱창|Gopchang|コプチャン|烤牛小肠;찜닭|Jjimdak|チムタク|安东炖鸡;닭볶음탕|Dakbokkeumtang|タッポックムタン|辣炖鸡块;돼지갈비|Dwaeji-galbi|テジカルビ|烤猪排骨;갈비찜|Galbi-jjim|カルビチム|炖排骨;아귀찜|Agwi-jjim|アンコウの辛蒸し|辣炖安康鱼;쟁반국수|Jaengban-guksu|チェンバングクス|大盘荞麦面;로제 찜닭|Rose jjimdak|ロゼチムタク|玫瑰炖鸡;닭한마리|Dakhanmari|タッカンマリ|一只鸡;곱창전골|Gopchang-jeongol|ホルモン鍋|牛肠火锅;막창|Makchang|マクチャン|烤猪肠;육회|Yukhoe|ユッケ|生拌牛肉;김치전|Kimchi-jeon|キムチチヂミ|泡菜饼").concat(["해물파전"]),
          night: dish("라면|Ramyeon|ラミョン|韩式泡面;닭발|Dakbal|タッパル|辣鸡爪;편의점 야식 세트|Convenience store snack haul|コンビニ夜食セット|便利店夜宵") },
    cn: { both: dish("짜장면|Jajangmyeon|チャジャンミョン|炸酱面;짬뽕|Jjamppong|チャンポン|炒码面;볶음밥|Bokkeumbap|ポックムパ|炒饭;마파두부밥|Mapadubu-bap|マパドゥブパ|麻婆豆腐饭;잡채밥|Japchae-bap|チャプチェパ|杂菜饭;울면|Ulmyeon|ウルミョン|卤面;마라탕|Maratang|マラタン|麻辣烫;마라샹궈|Mara-syanggwo|マラシャングォ|麻辣香锅;훠궈|Hot pot|火鍋|火锅;토마토달걀볶음|Tomato egg stir-fry|トマトと卵の炒め|番茄炒蛋;우육면|Beef noodle soup|牛肉麺|牛肉面;딤섬|Dim sum|点心|点心;간짜장|Gan-jajang|カンジャジャン|干炸酱面;쟁반짜장|Jaengban-jajang|大皿ジャージャー麺|大盘炸酱面;탄탄면|Dandan noodles|担々麺|担担面"),
          dinner: dish("탕수육|Tangsuyuk|タンスユク|糖醋肉;꿔바로우|Guobaorou|グオバオロウ|锅包肉;양꼬치|Yang-kkochi|ヤンコチ|羊肉串;고추잡채|Gochu-japchae|青椒肉絲|青椒肉丝;깐풍기|Kkanpunggi|カンプンギ|干烹鸡;유린기|Yuringi|油淋鶏|油淋鸡;양장피|Yangjangpi|両張皮|两张皮;칠리새우|Chili shrimp|エビチリ|干烧虾仁;크림새우|Cream shrimp|エビマヨ|奶油虾"),
          night: dish("군만두|Gunmandu|クンマンドゥ|煎饺") },
    jp: { both: dish("돈카츠|Tonkatsu|とんかつ|炸猪排;라멘|Ramen|ラーメン|日式拉面;규동|Gyudon|牛丼|牛肉饭;오야코동|Oyakodon|親子丼|亲子丼;우동|Udon|うどん|乌冬面;소바|Soba|そば|荞麦面;카레라이스|Curry rice|カレーライス|咖喱饭;텐동|Tendon|天丼|天妇罗盖饭;초밥|Sushi|寿司|寿司;회덮밥|Raw fish rice bowl|海鮮丼|生鱼片拌饭;연어덮밥|Salmon rice bowl|サーモン丼|三文鱼盖饭;카츠동|Katsudon|カツ丼|炸猪排盖饭;치즈돈가스|Cheese tonkatsu|チーズとんかつ|芝士猪排;부타동|Butadon|豚丼|猪肉盖饭;장어덮밥|Eel rice bowl|うな重|鳗鱼饭;나가사키 짬뽕|Nagasaki champon|長崎ちゃんぽん|长崎炒码面;규카츠|Gyukatsu|牛カツ|炸牛排;마제소바|Mazesoba|まぜそば|日式拌面"),
          dinner: dish("야키토리|Yakitori|焼き鳥|日式烤鸡串;스키야키|Sukiyaki|すき焼き|寿喜烧;오코노미야키|Okonomiyaki|お好み焼き|大阪烧;타코야키|Takoyaki|たこ焼き|章鱼烧;모츠나베|Motsunabe|もつ鍋|牛肠锅;가라아게|Karaage|唐揚げ|日式炸鸡块") },
    west: { both: dish("크림 파스타|Cream pasta|クリームパスタ|奶油意面;토마토 파스타|Tomato pasta|トマトパスタ|番茄意面;햄버거|Burger|ハンバーガー|汉堡;샌드위치|Sandwich|サンドイッチ|三明治;리조또|Risotto|リゾット|意式烩饭;오므라이스|Omurice|オムライス|蛋包饭;로제 파스타|Rose pasta|ロゼパスタ|玫瑰奶油意面;알리오 올리오|Aglio e olio|アーリオ・オーリオ|蒜香橄榄油意面;써브웨이|Subway sandwich|サブウェイ|赛百味;토스트|Toast|トースト|吐司;핫도그|Hot dog|ホットドッグ|热狗;브런치|Brunch plate|ブランチプレート|早午餐;치킨버거|Chicken burger|チキンバーガー|鸡肉汉堡;치즈오븐스파게티|Baked cheese spaghetti|チーズ焼きスパゲッティ|芝士焗意面;봉골레 파스타|Vongole pasta|ボンゴレパスタ|蛤蜊意面;라자냐|Lasagna|ラザニア|千层面;필라프|Pilaf|ピラフ|西式炒饭;뇨끼|Gnocchi|ニョッキ|意式土豆丸;케밥|Kebab|ケバブ|土耳其烤肉卷;피시앤칩스|Fish and chips|フィッシュ＆チップス|炸鱼薯条"),
            dinner: dish("스테이크|Steak|ステーキ|牛排;피자|Pizza|ピザ|披萨;치킨|Chicken|チキン|炸鸡;양념치킨|Yangnyeom chicken|ヤンニョムチキン|甜辣炸鸡;간장치킨|Soy garlic chicken|カンジャンチキン|酱油炸鸡;파닭|Padak|ねぎチキン|葱丝炸鸡;감바스|Gambas al ajillo|アヒージョ|蒜香橄榄油虾;폭립|Pork ribs|ポークリブ|烤肋排"),
            night: ["치킨", "피자", "양념치킨", "간장치킨", "파닭"] },
    snack: { both: dish("떡볶이|Tteokbokki|トッポッキ|炒年糕;김밥|Gimbap|キンパ|紫菜包饭;라볶이|Rabokki|ラッポッキ|泡面炒年糕;쫄면|Jjolmyeon|チョルミョン|筋面;순대|Sundae|スンデ|米肠;만두|Mandu|マンドゥ|饺子;잔치국수|Janchi-guksu|チャンチグクス|喜面;로제 떡볶이|Rose tteokbokki|ロゼトッポッキ|玫瑰炒年糕;주먹밥|Jumeokbap|おにぎり|饭团;모둠 튀김|Assorted twigim|天ぷら盛り合わせ|炸物拼盘;매운 떡볶이|Extra spicy tteokbokki|激辛トッポッキ|特辣炒年糕;참치김밥|Tuna gimbap|ツナキンパ|金枪鱼紫菜包饭;치즈볼|Cheese balls|チーズボール|芝士球;어묵탕|Eomuk-tang|おでん|鱼饼汤;떡꼬치|Tteok-kkochi|トッコチ|年糕串"),
             dinner: dish("떡볶이+튀김 세트|Tteokbokki & twigim set|トッポッキ＆ティギムセット|炒年糕炸物套餐;치즈 라볶이|Cheese rabokki|チーズラッポッキ|芝士泡面炒年糕"),
             night: dish("컵라면|Cup ramyeon|カップラミョン|杯面").concat(["떡볶이"]) },
    sea: { both: dish("쌀국수|Pho|フォー|越南河粉;팟타이|Pad thai|パッタイ|泰式炒河粉;카오팟|Khao pad|カオパット|泰式炒饭;분짜|Bun cha|ブンチャー|烤肉米粉;나시고랭|Nasi goreng|ナシゴレン|印尼炒饭;반미|Banh mi|バインミー|越南法棍;반쎄오|Banh xeo|バインセオ|越南煎饼;하이난 치킨라이스|Hainanese chicken rice|海南鶏飯|海南鸡饭;팟끄라파오|Pad krapao|ガパオライス|打抛饭;짜조|Cha gio|揚げ春巻き|炸春卷;미고랭|Mie goreng|ミーゴレン|印尼炒面"),
           dinner: dish("똠얌꿍|Tom yum goong|トムヤムクン|冬阴功汤;푸팟퐁커리|Pu pad pong curry|プーパッポンカリー|咖喱炒蟹;월남쌈|Fresh spring rolls|生春巻き|越南春卷") },
    mex: { both: dish("타코|Tacos|タコス|塔可;부리또|Burrito|ブリトー|墨西哥卷饼;부리또볼|Burrito bowl|ブリトーボウル|墨西哥卷饼碗;퀘사디아|Quesadilla|ケサディーヤ|墨西哥薄饼;파히타|Fajitas|ファヒータ|法士达;엔칠라다|Enchiladas|エンチラーダ|安吉拉达卷"),
           dinner: dish("나초|Nachos|ナチョス|玉米片") },
    ind: { both: dish("버터치킨 커리|Butter chicken curry|バターチキンカレー|黄油鸡咖喱;시금치 커리|Palak curry|ほうれん草カレー|菠菜咖喱;비리야니|Biryani|ビリヤニ|印度香饭;사모사|Samosa|サモサ|咖喱角"),
           dinner: dish("탄두리 치킨|Tandoori chicken|タンドリーチキン|唐杜里烤鸡;커리와 난|Curry & naan|カレーとナン|咖喱配馕") },
    light: { both: dish("포케|Poke bowl|ポケ|夏威夷盖饭;샐러드|Salad|サラダ|沙拉;편의점 도시락|Convenience store lunchbox|コンビニ弁当|便利店盒饭;컵밥|Cup rice|カップご飯|杯饭;유부초밥|Inari sushi|いなり寿司|豆皮寿司;닭가슴살 샐러드|Chicken breast salad|鶏むね肉サラダ|鸡胸肉沙拉;연어 샐러드|Salmon salad|サーモンサラダ|三文鱼沙拉;두부 샐러드|Tofu salad|豆腐サラダ|豆腐沙拉;그릭요거트볼|Greek yogurt bowl|グリークヨーグルトボウル|希腊酸奶碗;닭가슴살 도시락|Chicken breast lunchbox|鶏むね肉弁当|鸡胸肉便当;랩 샌드위치|Wrap sandwich|ラップサンド|卷饼三明治;키토김밥|Keto gimbap|キートキンパ|低碳紫菜包饭;치킨마요덮밥|Chicken mayo rice bowl|チキンマヨ丼|鸡肉蛋黄酱盖饭;참치마요덮밥|Tuna mayo rice bowl|ツナマヨ丼|金枪鱼蛋黄酱盖饭;스팸마요덮밥|Spam mayo rice bowl|スパムマヨ丼|午餐肉蛋黄酱盖饭;콥 샐러드|Cobb salad|コブサラダ|科布沙拉;아사이볼|Acai bowl|アサイーボウル|巴西莓碗").concat(["월남쌈"]),
             dinner: dish("샤브샤브|Shabu-shabu|しゃぶしゃぶ|涮涮锅") },
  };
  dish("해물찜|Haemul-jjim|ヘムルチム|海鲜炖;해물파전|Haemul-pajeon|ヘムルパジョン|海鲜煎饼;치즈김치볶음밥|Cheese kimchi-bokkeumbap|チーズキムチポックムパ|芝士泡菜炒饭;두바이 초콜릿|Dubai chocolate|ドバイチョコ|迪拜巧克力;망고 말랭이|Dried mango|ドライマンゴー|芒果干");
  // 이런 거: 종류를 가로질러 고르기 (면·국물·밥·고기·매운 거) — 식권엔 원래 종류가 나옴
  const TAGS = {
    t_noodle: new Set(["칼국수", "냉면", "짜장면", "짬뽕", "울면", "라멘", "우동", "소바", "크림 파스타", "토마토 파스타", "쫄면", "잔치국수", "라면", "컵라면", "쌀국수", "팟타이", "분짜", "라볶이", "치즈 라볶이", "비빔국수", "막국수", "우육면", "로제 파스타", "알리오 올리오", "콩국수", "닭칼국수", "쟁반국수", "간짜장", "쟁반짜장", "탄탄면", "마제소바", "치즈오븐스파게티", "미고랭", "나가사키 짬뽕", "봉골레 파스타"]),
    t_soup: null,  // 아래에서 SOUP로 채움
    t_rice: new Set(["비빔밥", "김치볶음밥", "불고기 백반", "콩나물국밥", "순댓국", "볶음밥", "마파두부밥", "잡채밥", "규동", "오야코동", "카레라이스", "텐동", "회덮밥", "초밥", "리조또", "오므라이스", "카오팟", "나시고랭", "포케", "컵밥", "편의점 도시락", "유부초밥", "김밥", "비리야니", "부리또볼", "쌈밥", "연어덮밥", "카츠동", "주먹밥", "돌솥비빔밥", "육회비빔밥", "전복죽", "돼지국밥", "소고기국밥", "부타동", "장어덮밥", "필라프", "팟끄라파오", "참치김밥", "치킨마요덮밥", "참치마요덮밥", "스팸마요덮밥", "하이난 치킨라이스"]),
    t_meat: new Set(["제육볶음", "수육", "불고기 백반", "삼겹살", "닭갈비", "보쌈", "족발", "곱창", "찜닭", "닭볶음탕", "갈비탕", "탕수육", "양꼬치", "돈카츠", "규동", "야키토리", "스키야키", "햄버거", "스테이크", "치킨", "탄두리 치킨", "닭발", "돼지갈비", "갈비찜", "꿔바로우", "삼계탕", "카츠동", "뼈해장국", "막창", "육회", "오삼불고기", "돼지국밥", "소고기국밥", "닭한마리", "깐풍기", "유린기", "치즈돈가스", "부타동", "규카츠", "가라아게", "치킨버거", "양념치킨", "간장치킨", "파닭", "폭립", "케밥", "파히타", "엔칠라다", "로제 찜닭"]),
    t_spicy: new Set(["김치찌개", "순두부찌개", "제육볶음", "부대찌개", "육개장", "김치볶음밥", "닭갈비", "닭볶음탕", "감자탕", "짬뽕", "마파두부밥", "마라탕", "마라샹궈", "떡볶이", "라볶이", "쫄면", "닭발", "똠얌꿍", "떡볶이+튀김 세트", "치즈 라볶이", "라면", "버터치킨 커리", "훠궈", "오징어볶음", "비빔국수", "뼈해장국", "김치찜", "동태탕", "소고기국밥", "주꾸미볶음", "낙지볶음", "오삼불고기", "아귀찜", "곱창전골", "고추잡채", "깐풍기", "탄탄면", "칠리새우", "양념치킨", "팟끄라파오", "매운 떡볶이"]),
    t_light: new Set(["샐러드", "닭가슴살 샐러드", "연어 샐러드", "두부 샐러드", "포케", "월남쌈", "그릭요거트볼", "닭가슴살 도시락", "랩 샌드위치", "써브웨이", "샤브샤브", "콥 샐러드", "아사이볼", "키토김밥", "전복죽"]),  // MENU_PLUS_V1 (12/23)
  };
  const CATS = ["any", ...Object.keys(MENU)];
  const ALLC = [...CATS, ...Object.keys(TAGS)];
  const SOUP = new Set(["김치찌개", "된장찌개", "순두부찌개", "부대찌개", "갈비탕", "육개장", "칼국수", "순댓국", "콩나물국밥", "감자탕", "닭볶음탕", "짬뽕", "울면", "마라탕", "라멘", "우동", "쌀국수", "똠얌꿍", "샤브샤브", "잔치국수", "라면", "컵라면", "스키야키", "설렁탕", "뼈해장국", "삼계탕", "떡국", "우육면", "훠궈", "떡만둣국", "청국장", "동태탕", "추어탕", "돼지국밥", "소고기국밥", "닭칼국수", "닭한마리", "곱창전골", "탄탄면", "모츠나베", "어묵탕", "나가사키 짬뽕"]);
  TAGS.t_soup = SOUP;
  // 메뉴 그림: 맞는 이모지가 있는 메뉴만 (없는 한식은 그림 없이 — 사진·아이콘은 나중에)
  // 크레용 음식 그림 (FOOD_ART_V1 12/22): img/moon/food/<영어 이름>.webp — D에 메뉴를 새로 넣으면 그림도 같이 (직접 적은 메뉴는 이모지·기본 접시)
  const artOf = (m) => { const k = D[m] && D[m][1].toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); return k ? `img/moon/food/${k}.webp` : ""; };
  const picIn = (el, m) => { const a = artOf(m); if (!a) { el.textContent = EMO[m] || "🍽️"; return el; } const g = new Image(); g.src = a; g.alt = ""; g.className = "fart"; g.onerror = () => { el.textContent = EMO[m] || "🍽️"; }; el.replaceChildren(g); return el; };
  const EMO = {"떡만둣국": "🍲", "전복죽": "🥣", "돌솥비빔밥": "🍚", "육회비빔밥": "🍚", "청국장": "🍲", "김치찜": "🥘", "동태탕": "🍲", "추어탕": "🍲", "돼지국밥": "🍲", "소고기국밥": "🍲", "고등어조림": "🐟", "간장게장": "🦀", "콩국수": "🍜", "닭칼국수": "🍜", "물회": "🍧", "주꾸미볶음": "🐙", "낙지볶음": "🐙", "오삼불고기": "🥘", "아귀찜": "🥘", "쟁반국수": "🍜", "로제 찜닭": "🍗", "닭한마리": "🍲", "곱창전골": "🍲", "막창": "🥘", "육회": "🥩", "김치전": "🥞", "간짜장": "🍜", "쟁반짜장": "🍜", "고추잡채": "🥘", "깐풍기": "🍗", "유린기": "🍗", "양장피": "🥗", "탄탄면": "🍜", "칠리새우": "🍤", "크림새우": "🍤", "치즈돈가스": "🧀", "부타동": "🍚", "장어덮밥": "🍱", "모츠나베": "🍲", "가라아게": "🍗", "나가사키 짬뽕": "🍜", "규카츠": "🥩", "마제소바": "🍜", "치킨버거": "🍔", "양념치킨": "🍗", "간장치킨": "🍗", "파닭": "🍗", "치즈오븐스파게티": "🍝", "봉골레 파스타": "🍝", "라자냐": "🍝", "필라프": "🍛", "감바스": "🍤", "폭립": "🍖", "피시앤칩스": "🐟", "뇨끼": "🥔", "케밥": "🌯", "매운 떡볶이": "🌶️", "참치김밥": "🍙", "치즈볼": "🧀", "어묵탕": "🍢", "떡꼬치": "🍡", "반쎄오": "🥞", "하이난 치킨라이스": "🍗", "팟끄라파오": "🍛", "짜조": "🥟", "미고랭": "🍜", "파히타": "🥘", "엔칠라다": "🌯", "사모사": "🥟", "키토김밥": "🍙", "치킨마요덮밥": "🍚", "참치마요덮밥": "🍚", "스팸마요덮밥": "🍚", "콥 샐러드": "🥗", "아사이볼": "🍓", "설렁탕": "🍲", "뼈해장국": "🍲", "삼계탕": "🍲", "떡국": "🍲", "생선구이": "🐟", "오징어볶음": "🦑", "쌈밥": "🥬", "비빔국수": "🍜", "막국수": "🍜", "돼지갈비": "🍖", "갈비찜": "🍖", "토마토달걀볶음": "🍅", "우육면": "🍜", "딤섬": "🥟", "훠궈": "🍲", "꿔바로우": "🥘", "연어덮밥": "🍣", "카츠동": "🍚", "오코노미야키": "🥞", "타코야키": "🐙", "로제 파스타": "🍝", "알리오 올리오": "🍝", "써브웨이": "🥪", "토스트": "🍞", "핫도그": "🌭", "브런치": "🍳", "로제 떡볶이": "🍢", "주먹밥": "🍙", "모둠 튀김": "🍤", "닭가슴살 샐러드": "🥗", "연어 샐러드": "🥗", "두부 샐러드": "🥗", "그릭요거트볼": "🥣", "닭가슴살 도시락": "🍱", "랩 샌드위치": "🌯", "김치찌개": "🍲", "된장찌개": "🍲", "순두부찌개": "🍲", "제육볶음": "🥘", "부대찌개": "🍲", "갈비탕": "🍲", "육개장": "🍲", "칼국수": "🍜", "불고기 백반": "🍱", "순댓국": "🍲", "콩나물국밥": "🍲", "수제비": "🍲", "삼겹살": "🥓", "닭갈비": "🥘", "감자탕": "🍲", "곱창": "🥘", "찜닭": "🍗", "닭볶음탕": "🍲", "라면": "🍜", "닭발": "🍗", "편의점 야식 세트": "🏪", "마파두부밥": "🍛", "잡채밥": "🍛", "울면": "🍜", "마라탕": "🍲", "마라샹궈": "🥘", "양꼬치": "🍢", "군만두": "🥟", "라멘": "🍜", "규동": "🍚", "오야코동": "🍚", "우동": "🍜", "소바": "🍜", "카레라이스": "🍛", "텐동": "🍤", "초밥": "🍣", "회덮밥": "🍚", "야키토리": "🍢", "스키야키": "🍲", "크림 파스타": "🍝", "토마토 파스타": "🍝", "햄버거": "🍔", "샌드위치": "🥪", "리조또": "🍚", "오므라이스": "🍳", "스테이크": "🥩", "피자": "🍕", "치킨": "🍗", "만두": "🥟", "잔치국수": "🍜", "컵라면": "🍜", "쌀국수": "🍜", "팟타이": "🍝", "카오팟": "🍛", "분짜": "🍜", "나시고랭": "🍛", "반미": "🥖", "똠얌꿍": "🍲", "푸팟퐁커리": "🦀", "월남쌈": "🥗", "포케": "🥗", "샐러드": "🥗", "편의점 도시락": "🍱", "컵밥": "🍚", "유부초밥": "🍣", "샤브샤브": "🍲", "해물찜": "🦐", "두바이 초콜릿": "🍫", "망고 말랭이": "🥭", "타코": "🌮", "부리또": "🌯", "부리또볼": "🥗", "퀘사디아": "🌮", "나초": "🌮", "버터치킨 커리": "🍛", "시금치 커리": "🍛", "비리야니": "🍛", "탄두리 치킨": "🍗", "커리와 난": "🍛"};
  const NO_MAP = new Set(["편의점 야식 세트", "편의점 도시락", "컵밥", "컵라면", "라면", "닭가슴살 도시락"]);  // 식당에서 안 파는 것
  D["돈카츠"][0] = "돈가스";  // 보이는 이름만 바꿈 — 안쪽 이름은 지금까지 쌓인 추천·기록과 이어지게 그대로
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
  const COOL = new Set(["냉면", "쫄면", "소바", "샐러드", "포케", "월남쌈", "회덮밥", "초밥", "비빔국수", "막국수", "연어덮밥", "닭가슴살 샐러드", "연어 샐러드", "두부 샐러드", "그릭요거트볼", "콩국수", "물회", "쟁반국수", "콥 샐러드", "아사이볼"]);
  let meal = hr >= 21 || hr < 4 ? "night" : hr >= 15 ? "dinner" : "lunch";
  let cat = store.get("mn_cat", "any"); if (!ALLC.includes(cat)) cat = "any";
  let hist = store.get("mn_hist", []);
  let no = store.get("mn_no", 1);
  let last = "";
  let cur = null;
  let onShow = () => {};  // 식권이 바뀔 때 (팬 맛집 목록 갱신)  // 지금 식권 {menu, label, note}

  const items = (c) => {
    if (TAGS[c]) { const seen = new Set(); return Object.keys(MENU).flatMap((k) => items(k)).filter(([x]) => TAGS[c].has(x) && !seen.has(x) && seen.add(x)); }  // 이런 거: 모든 종류에서 골라 옴
    const m = MENU[c];
    return [...new Set([...m.both, ...(meal !== "lunch" ? m.dinner || [] : []), ...(meal === "night" ? m.night || [] : [])])].map((x) => [x, c]);
  };
  const HOT = () => WX && WX.temp >= 27;
  const weight = ([x, c]) => (COLD && SOUP.has(x) ? 2 : 1)
    * (WX && (WX.kind === "rain" || WX.kind === "snow") && (RAINY.has(x) || SOUP.has(x)) ? 2 : 1)
    * (HOT() && COOL.has(x) ? 3 : 1)
    * (meal === "night" && (MENU[c].night || []).includes(x) ? 3 : 1);
  // 최근 3일 뽑은 메뉴 빼기 (켰을 때만, 다 빠지면 그냥 전체에서)
  let skip = false;  // SLIM_V1: 최근 3일 빼기 버튼을 숨겨서 늘 끔 (되살리면 store.get("mn_skip", false))
  const recent = () => {
    if (!skip) return new Set();
    const now = Date.now(), y = new Date().getFullYear();
    return new Set(hist.filter((h) => {
      let ts = h.ts;
      if (!ts && h.t) { const m = /^(\d+)\/(\d+)/.exec(h.t); if (m) { ts = new Date(y, +m[1] - 1, +m[2]).getTime(); if (ts > now) ts = new Date(y - 1, +m[1] - 1, +m[2]).getTime(); } }
      return ts && now - ts < 3 * 864e5;
    }).map((h) => h.m));
  };
  // 뺀 메뉴 (STALL_V2): 이 기기에서 '이 메뉴는 빼기'를 누른 것 — 뽑기·월드컵·룰렛 채우기·비슷한 메뉴에 안 나옴
  let ban = store.get("mn_ban", []); if (!Array.isArray(ban)) ban = [];
  const pool = (cats, homeOf) => {
    const out = [], rc = new Set([...recent(), ...ban]);
    cats.forEach((c) => items(c).forEach((it) => {
      if (it[0] === last || rc.has(it[0])) return;
      const w = weight(it) * (homeOf && homeOf.includes(c) ? 3 : 1);
      for (let i = 0; i < w; i++) out.push(it);
    }));
    if (!out.length && rc.size && (skip || ban.length)) { const keep = skip, kb = ban; if (skip) skip = false; else ban = []; const all = pool(cats, homeOf); skip = keep; ban = kb; return all; }  // 다 빠지면: 최근 메뉴부터 되살리고, 그래도 없으면 뺀 메뉴까지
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
    const chip = (c) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = t("mn_cat_" + c); b.setAttribute("aria-pressed", c === cat);
      b.onclick = () => { cat = c; store.set("mn_cat", c); renderControls(); };
      return b;
    };
    $("mnCats").replaceChildren(...CATS.map(chip));
    $("mnTags").replaceChildren(...Object.keys(TAGS).map(chip));
  }
  function show(menu, label, note, save = true) {
    cur = { menu, label, note };
    if (save) stall.result(menu);
    $("mnNo").textContent = "No. " + String(no).padStart(4, "0");
    $("mnMealT").textContent = t("mn_ticket", { m: t("mn_meal_" + meal) });
    $("mnMenu").textContent = dn(menu);
    onShow();
    const pic = $("mnPic");
    picIn(pic, menu); pic.hidden = !EMO[menu] && !artOf(menu);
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
    hist.unshift({ m: menu, w: meal, ts: Date.now(), t: `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}` });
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
  // 진동: 앱(Capacitor Haptics)이면 톡, 안드로이드 브라우저는 vibrate, 아이폰 사파리는 없음
  const buzz = (strong) => {
    try {
      const H = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics;
      if (H) return void (strong ? H.impact({ style: "MEDIUM" }) : H.selectionChanged()).catch(() => {});
      if (navigator.vibrate) navigator.vibrate(strong ? 40 : 8);
    } catch (_) { /* 무시 */ }
  };
  function pick() {
    const p = pool(cat === "any" ? Object.keys(MENU) : [cat]);
    const go = $("mnGo"); if (go.disabled) return; go.disabled = true;
    if (matchMedia("(max-width: 959px)").matches) $("stBox").scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });  // 폰: 결과는 포차 그림에 나옴
    shakeAsk();
    const finish = () => {
      const [m, c] = rnd(p); last = m;
      show(m, t("mn_cat_" + c), ctxNote(m) || rnd(t("mn_notes"))); go.disabled = false; buzz(true);
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return finish();
    let n = 0;
    const tick = setInterval(() => { const [m, c] = rnd(p); $("mnMenu").textContent = dn(m); $("mnCat").textContent = t("mn_cat_" + c); if (n % 2 === 0) buzz(false); if (++n > 9) { clearInterval(tick); finish(); } }, 70);
  }
  // 흔들어서 뽑기: 뽑기 화면(식권 뽑기)이 보일 때만. 아이폰은 처음 '식권 뽑기'를 누를 때 동작 권한을 물어봄
  let shakeOn = false, shakeAt = 0, lastAcc = null;
  const onMotion = (e) => {
    const a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
    if (lastAcc) {
      const d = Math.abs(a.x - lastAcc.x) + Math.abs(a.y - lastAcc.y) + Math.abs(a.z - lastAcc.z);
      const vis = $("mvWc").hidden && $("mvRl").hidden && document.body.dataset.mt !== "fan" && document.body.dataset.mt !== "food" && !document.querySelector("dialog[open]");
      if (d > 28 && vis && Date.now() - shakeAt > 1500) { shakeAt = Date.now(); window.__mnEv && window.__mnEv("act:shake"); $("mvVend").hidden ? stall.any() : pick(); }
    }
    lastAcc = { x: a.x, y: a.y, z: a.z };
  };
  const shakeStart = () => { if (shakeOn) return; shakeOn = true; window.addEventListener("devicemotion", onMotion); $("mnShake").hidden = false; };
  function shakeAsk() {
    if (shakeOn || !("DeviceMotionEvent" in window) || !matchMedia("(pointer: coarse)").matches) return;
    if (typeof DeviceMotionEvent.requestPermission === "function") {
      DeviceMotionEvent.requestPermission().then((r) => { if (r === "granted") shakeStart(); }).catch(() => {});
    } else shakeStart();
  }
  if ("DeviceMotionEvent" in window && typeof DeviceMotionEvent.requestPermission !== "function" && matchMedia("(pointer: coarse)").matches) shakeStart();
  // ---------- 포장마차 (STALL_V1, 12/22): 아무거나 뽑기 = 시간대·날씨·종류 안 따지고 전체 메뉴에서 똑같은 확률로 ----------
  const BOSS = "chef";  // 사장님 그림: "chef"(지찬이가 그린 캐릭터) · "cat"(고양이만 — 앱 심사 등에서 문제 되면 이걸로)
  const stall = (() => {
    const box = $("stBox"), food = $("stFood"), bub = $("stBub"), go = $("stGo");
    const sp = (e, cls, o) => { const s = document.createElement("span"); s.textContent = e; s.className = cls; for (const [k, v] of Object.entries(o)) s.style.setProperty("--" + k, v); return s; };
    const say = (x) => { bub.textContent = x; bub.classList.toggle("long", [...x].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e80 ? 2 : 1), 0) > 20); };
    if (BOSS === "cat") { box.classList.add("cat-only"); $("stBoss").src = "img/moon/cat.webp"; $("stCredit").hidden = true; }
    // 겨울 꾸미기 (WINTER_V1 12/22, 한국 날짜): 12/1~25 크리스마스 · 12/26~2월 말 붕어빵 포차 · 3월부터 원래대로
    const md = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date()).slice(5), win = md >= "12-01" && md <= "12-25" ? "xmas" : md >= "12-26" || md < "03-01" ? "winter" : "";
    if (win) {
      const im = (f, cls) => { const g = new Image(); g.src = `img/moon/${f}.webp`; g.alt = ""; g.className = cls; box.append(g); };
      box.classList.add("win"); if (BOSS !== "cat") $("stBoss").src = `img/moon/chef_${win}.webp`;
      im("snow_" + win, "w-snow"); im(win === "xmas" ? "tree" : "bungeo", "w-left " + win);
      for (let i = 1; i <= 4; i++) im("duck", "w-dk d" + i);  // 지찬이가 좋아하는 눈오리
      for (let i = 0; i < 18; i++) { const f = document.createElement("i"), z = 2 + Math.random() * 4; f.className = "w-fl"; f.style.cssText = `left:${Math.random() * 100}%;top:${16 + Math.random() * 58}%;--z:${z};animation-delay:-${(Math.random() * 7).toFixed(1)}s`; box.append(f); }
    }
    $("stSign").classList.toggle("lat", !["ko", "ja", "zh"].includes(LANG));
    food.replaceChildren(picIn(sp("", "idle", { x: 60, y: 190, s: 98 }), "김치찌개"), picIn(sp("", "idle", { x: 148, y: 218, s: 84 }), "떡볶이"));
    const ROLL = ["라멘", "피자", "초밥", "타코", "치킨", "카레라이스"]; ROLL.forEach((m) => { new Image().src = artOf(m); });
    let busy = false, lastSay = "";
    // 사장님 한마디: 메뉴·날씨에 맞는 말 + 아무 메뉴에나 어울리는 말 중에서 (바로 앞에 한 말은 피함)
    const word = (m) => {
      const ks = ["st_how", "st_l1", "st_l2", "st_l3", "st_l4"];
      if (TAGS.t_spicy.has(m)) ks.push("st_spicy", "st_spicy");
      if (TAGS.t_noodle.has(m)) ks.push("st_noodle", "st_noodle");
      if (SOUP.has(m) && WX && WX.kind === "rain") ks.push("st_rain", "st_rain", "st_rain"); else if (SOUP.has(m) && COLD) ks.push("st_cold", "st_cold");
      if (HOT() && COOL.has(m)) ks.push("st_hot", "st_hot");
      const c = ks.filter((k) => k !== lastSay); lastSay = rnd(c); return t(lastSay, { f: dn(m) });
    };
    // 비슷한 메뉴: 같은 종류 +2, 같은 '이런 거'(면·국물·밥·고기·매운 거)마다 +2, 같은 그림 +1, 이름 끝 두 글자(찌개·볶음밥·파스타…) 같으면 +4
    const catOf = (m) => Object.keys(MENU).filter((c) => { const x = MENU[c]; return [...x.both, ...(x.dinner || []), ...(x.night || [])].includes(m); });
    const everything = () => [...new Set(Object.values(MENU).flatMap((x) => [...x.both, ...(x.dinner || []), ...(x.night || [])]))];
    const similar = (m) => {
      const mc = catOf(m), tg = Object.values(TAGS).filter((s) => s.has(m));
      return everything().filter((x) => x !== m && !ban.includes(x)).map((x) => [x, (catOf(x).some((c) => mc.includes(c)) ? 2 : 0) + tg.filter((s) => s.has(x)).length * 2 + (EMO[m] && EMO[x] === EMO[m] ? 1 : 0) + (x.slice(-2) === m.slice(-2) ? 4 : 0) + Math.random() * .9])
        .sort((a, b) => b[1] - a[1]).slice(0, 4).map((x) => x[0]);
    };
    const more = (m) => {
      $("stMore").hidden = false; $("stBan").hidden = !D[m] || ban.includes(m) || !catOf(m).length;
      $("stSim").replaceChildren(...(catOf(m).length ? similar(m) : []).map((x) => {
        const b = document.createElement("button"), i = document.createElement("i"); b.type = "button"; picIn(i, x); b.append(i, dn(x));
        b.onclick = () => { window.__mnEv && window.__mnEv("act:similar"); last = x; show(x, t("mn_cat_" + catOf(x)[0]), rnd(t("mn_notes"))); }; return b;
      }));
      if (!catOf(m).length) $("stMore").hidden = true;  // 룰렛에 직접 넣은 메뉴
    };
    const drawBan = () => {
      $("stOut").hidden = !ban.length;
      $("stOutL").replaceChildren(...ban.map((x) => { const b = document.createElement("button"); b.type = "button"; b.textContent = dn(x) + " ✕"; b.onclick = () => { ban = ban.filter((y) => y !== x); store.set("mn_ban", ban); drawBan(); }; return b; }));
    };
    drawBan();
    $("stBan").onclick = () => {
      const m = cur && cur.menu; if (!m || ban.includes(m)) return;
      window.__mnEv && window.__mnEv("act:ban"); ban = [...ban, m]; store.set("mn_ban", ban); drawBan(); say(t("st_banned", { f: dn(m) }));
      const b = $("stBan"); b.textContent = t("st_undo"); const old = b.onclick;
      b.onclick = () => { ban = ban.filter((y) => y !== m); store.set("mn_ban", ban); drawBan(); b.textContent = t("st_ban"); b.onclick = old; say(word(m)); };
      resetBan = () => { b.textContent = t("st_ban"); b.onclick = old; resetBan = () => {}; };
    };
    let resetBan = () => {};
    const result = (menu) => {
      box.classList.remove("roll"); busy = false; go.disabled = false;
      food.replaceChildren(picIn(sp("", "got", artOf(menu) ? { x: 90, y: 196, s: 150 } : { x: 88, y: 204, s: 130, r: "-8deg" }), menu), sp("✨", "tw", { x: 28, y: 134, s: 34 }), sp("✨", "tw", { x: 172, y: 152, s: 26 }));
      resetBan(); say(word(menu)); more(menu); go.textContent = t("st_again");
      document.body.classList.remove("st-wait");
    };
    const any = () => {
      if (busy) return; busy = true; go.disabled = true; shakeAsk();
      const seen = new Map();
      for (const [c, m] of Object.entries(MENU)) for (const x of [...m.both, ...(m.dinner || []), ...(m.night || [])]) if (!seen.has(x) && x !== last && !ban.includes(x)) seen.set(x, c);
      if (!seen.size) for (const x of MENU.kr.both) seen.set(x, "kr");  // 다 뺐을 때
      const fin = () => { const [m, c] = rnd([...seen]); last = m; show(m, t("mn_cat_" + c), rnd(t("mn_notes"))); buzz(true); };
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return fin();
      box.classList.add("roll"); say(t("st_roll"));
      food.replaceChildren(...ROLL.map((m, i) => picIn(sp("", "spin", { x: 92, y: 206, s: 58, i }), m)));
      let n = 0; const tk = setInterval(() => { buzz(false); if (++n >= 6) { clearInterval(tk); fin(); } }, 200);
    };
    go.onclick = any;
    return { any, result };
  })();
  function askMember(mb) {
    const who = mname(mb);
    let menu, c, note;
    if (mb.fav && Math.random() < 0.5) {
      const f = mb.fav.filter((x) => x[0] !== last && !ban.includes(x[0]));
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
    const art = $("mnPic").querySelector("img"), up = (art && art.naturalWidth) || EMO[cur.menu] ? 0 : 90;  // 그림이 없으면 이름을 위로
    if (art && art.naturalWidth) g.drawImage(art, W / 2 - 130, y + 92, 260, 260 * art.naturalHeight / art.naturalWidth);
    else if (EMO[cur.menu]) { g.font = `150px ${F}`; g.fillText(EMO[cur.menu], W / 2, y + 260); }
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
  const siteUrl = () => "https://a2osoul-tracker.com/menu.html?src=share" + (LANG === "ko" ? "" : "&lang=" + LANG);  // 공유 링크로 들어온 수 세기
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

  // iOS 앱(문식당, Capacitor)으로 열렸는지 — 앱에선 '앱으로 추가' 숨기고 점심 알림은 폰 안에서 예약(로컬 알림)
  const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  // LIGHT_V1 (12/22): 화면이 항상 밝으니 문식당 앱의 상태바 글씨(시계·배터리)도 항상 어둡게 — 다크모드 폰에서 흰 글씨가 묻히지 않게
  if (NATIVE && /MoonSikdang/.test(navigator.userAgent)) { try { window.Capacitor.Plugins?.SystemBars?.setStyle({ style: "LIGHT" })?.catch?.(() => {}); } catch (_) { /* 예전 앱 */ } }
  if (NATIVE) document.querySelector('meta[name="viewport"]')?.setAttribute("content", "width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover");  // 앱에선 확대 고정
  // 화면 문구
  document.title = t("mn_title") + " · SOUL Tracker";
  document.querySelectorAll("[data-mn]").forEach((n) => { n.textContent = t(n.dataset.mn); });
  // RES_TILES_V1 12/23: 뽑은 뒤 버튼(근처·공유·추천)을 아이콘 칸으로 — '📤 공유하기'처럼 앞에 붙은 이모지를 떼어 위에 크게
  const icoText = (n, s, ico) => {
    const m = /^([^\p{L}\p{N}]+?)\s+(.+)$/su.exec(s), i = document.createElement("i"), x = document.createElement("span");
    i.setAttribute("aria-hidden", "true"); i.textContent = m ? m[1] : ico; x.textContent = m ? m[2] : s; n.replaceChildren(i, " ", x);
  };
  icoText($("mnX"), t("st_share"), "📤"); icoText($("pkBtn"), t("pk_btn"), "🙋");
  // 먹지찬만 따로 앱으로 (홈 화면에 추가) — 안드로이드·크롬은 설치 창, 아이폰은 Safari 안내
  (() => {
    const btn = document.getElementById("mnInstall");
    const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
    if (!btn || standalone || NATIVE) return;
    let deferred = null;
    window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; btn.hidden = false; });
    window.addEventListener("appinstalled", () => { btn.hidden = true; });
    const ua = navigator.userAgent, ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const inApp = /KAKAOTALK|Instagram|FBAN|FBAV|\bLine\/|NAVER\(inapp|; wv\)|Twitter|GSA\//i.test(ua);
    const kakao = /KAKAOTALK/i.test(ua), android = /android/i.test(ua);
    if (ios || inApp) btn.hidden = false;
    btn.addEventListener("click", async () => {
      if (typeof ev === "function") ev("act:install");
      if (deferred) { deferred.prompt(); await deferred.userChoice; deferred = null; btn.hidden = true; return; }
      // 앱 안 브라우저 → 바로 바깥 브라우저로 (카톡: 외부 브라우저, 안드로이드: 크롬). 아이폰 X·인스타·구글 앱은 방법이 없어 안내만
      if (inApp && kakao) { location.href = "kakaotalk://web/openExternal?url=" + encodeURIComponent(location.href); return; }
      if (inApp && android) { location.href = "intent://" + location.host + location.pathname + location.search + "#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=" + encodeURIComponent(location.href) + ";end"; return; }
      document.getElementById("mnInApp").hidden = !inApp;
      window.shareIcons && window.shareIcons(document.getElementById("mnInstallHelp"));
      document.getElementById("mnInstallHelp").showModal();
    });
  })();
  // 폰 화면 탭: 뽑기 · 팬 픽 · 맛집 (넓은 화면에선 CSS로 탭 숨김, 전부 보임)
  const setMt = (v, scroll) => {
    document.body.dataset.mt = v;
    document.querySelectorAll("#mnTabs button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.mt === v));
    if (scroll && matchMedia("(max-width: 959px)").matches) $("mnTabs").scrollIntoView({ block: "start", behavior: "smooth" });
  };
  window.__mnSetMt = setMt;
  document.querySelectorAll("#mnTabs button").forEach((b) => { b.onclick = () => setMt(b.dataset.mt, true); });
  setMt(/^#(fan|food)$/.test(location.hash) ? location.hash.slice(1) : "vend");
  $("mnBack").href = "./" + (LANG === "ko" ? "" : "?lang=" + LANG) + "#members";
  // BACK_V1 (12/24): 문식당 앱에서만 숨김 — 트래커 앱에서 들어오면 뒤로 갈 버튼이 이것뿐 (TestFlight 의견)
  if (NATIVE && /MoonSikdang/.test(navigator.userAgent)) $("mnBack").hidden = true;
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
  const drawSkip = () => $("mnSkip").setAttribute("aria-pressed", skip);
  drawSkip();
  $("mnSkip").onclick = () => { skip = !skip; store.set("mn_skip", skip); drawSkip(); };
  $("mnClear").onclick = () => { hist = []; store.set("mn_hist", hist); renderHist(); };
  $("mnSave").onclick = onSave;
  $("mnX").onclick = onShareX;
  { const todayKst = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
  // 기기 수 세기 (메인 사이트와 같은 방식·같은 저장값이라 하루에 한 번만 셈): 먹지찬으로 바로 들어온 기기도 셈 — '왔어요'만 보냄 (처음 온 기기면 new) — 아이디·개인 정보 없음 (개인정보처리방침)
  try {
    if (localStorage.getItem("dv_day") !== todayKst && /a2osoul-tracker\.com$/.test(location.hostname) && localStorage.getItem("no_stat") !== "1" && !window.__BOT) {
      const isNew = !localStorage.getItem("dv_first");
      // 처음 온 지 며칠째인지 (다시 오는 기기 보기) · 들어온 곳(?src= 우선, 없으면 이전 페이지 주소의 사이트 이름만)
      const age = isNew ? 0 : Math.max(0, Math.round((Date.parse(todayKst) - Date.parse(localStorage.getItem("dv_first"))) / 864e5)) || 0;
      const src = (new URLSearchParams(location.search).get("src") || "").toLowerCase();
      let rh = ""; try { rh = document.referrer ? new URL(document.referrer).hostname : ""; } catch (_) { /* 무시 */ }
      const ref = /^[a-z0-9_-]{1,16}$/.test(src) ? src : /xhsdiscover/i.test(navigator.userAgent) ? "xhs" : !rh || rh === location.hostname ? "direct"
        : /(^|\.)(t\.co|twitter\.com|x\.com)$/.test(rh) ? "x" : /instagram\./.test(rh) ? "instagram" : /kakao/.test(rh) ? "kakao"
        : /google\./.test(rh) ? "google" : /naver\./.test(rh) ? "naver" : /daum\./.test(rh) ? "daum" : /youtube\.|youtu\.be/.test(rh) ? "youtube"
        : /threads\./.test(rh) ? "threads" : /weibo\./.test(rh) ? "weibo" : /(^|\.)(weixin\.qq\.com|weixin110\.qq\.com|wechat\.com)$|^mp\.weixin/.test(rh) ? "wechat" : /bing\./.test(rh) ? "bing" : /(^|\.)baidu\.com$/.test(rh) ? "baidu" : /(^|\.)yahoo\.(com|co\.jp)$/.test(rh) ? "yahoo" : /(^|\.)daum\.net$/.test(rh) ? "daum" : /(^|\.)douban\.com$/.test(rh) ? "douban" : /(^|\.)(xiaohongshu\.com|xhslink\.com)$/.test(rh) ? "xhs" : /(^|\.)dcinside\.com$/.test(rh) ? "dcinside" : "other";
      fetch("https://push.a2osoul-tracker.com/hit", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ new: isNew ? 1 : 0, age, ref, lang: LANG, rh: ref === "other" ? rh.replace(/^www\./, "").slice(0, 60) : undefined,
        mode: window.matchMedia("(display-mode: standalone)").matches || navigator.standalone ? "app"
          : /KAKAOTALK/i.test(navigator.userAgent) ? "kakao" : /Instagram/i.test(navigator.userAgent) ? "instagram" : /\bLine\//i.test(navigator.userAgent) ? "line"
          : /NAVER\(inapp/i.test(navigator.userAgent) ? "naver" : /FBAN|FBAV/i.test(navigator.userAgent) ? "facebook" : /; wv\)|Twitter/i.test(navigator.userAgent) ? "inapp" : "web",
        type: /iPad|Tablet/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "tablet" : /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "mobile" : "pc" }), keepalive: true })
        .then((r) => { if (r.ok) { localStorage.setItem("dv_day", todayKst); if (isNew) localStorage.setItem("dv_first", todayKst); } }).catch(() => {});
    }
  } catch (_) { /* 저장 공간 막힘 등 */ }
  // 시간대 세기: 들어올 때마다 (기기마다 한 시간에 한 번 — 같은 시간대 새로고침은 한 번만) · 시각은 서버가 KST로 셈
  const vhPing = () => {
    try {
      if (!/a2osoul-tracker\.com$/.test(location.hostname) || localStorage.getItem("no_stat") === "1" || window.__BOT) return;  // 운영자 기기는 안 셈
      const h = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).format(new Date());
      if (localStorage.getItem("vh_last") === h) return;
      localStorage.setItem("vh_last", h);
      fetch("https://push.a2osoul-tracker.com/ev", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ k: "vh" }), keepalive: true }).catch(() => {});
    } catch (_) { /* 무시 */ }
  };
  vhPing();
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") vhPing(); });
  }
  // 이벤트 세기 (기기마다 하루 한 번, 날짜별 합계만): 먹지찬 기능 · 알림 눌러 들어옴 · 바깥 링크
  const ev = (k) => {
    try {
      if (!/a2osoul-tracker\.com$/.test(location.hostname) || localStorage.getItem("no_stat") === "1" || window.__BOT) return;  // 운영자 기기는 안 셈
      const d = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date()), key = "ev_" + d, seen = (localStorage.getItem(key) || "").split("|");
      if (seen.includes(k)) return;
      localStorage.setItem(key, [...seen.filter(Boolean), k].join("|"));
      fetch("https://push.a2osoul-tracker.com/ev", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ k }), keepalive: true }).catch(() => {});
    } catch (_) { /* 무시 */ }
  };
  window.__mnEv = ev;
  // 바깥 링크 이름: 사이트 이름 + 어떤 버튼인지 (근처에서 찾기 = mnmap., 팬 맛집 지도 = food.)
  const outKey = (a, u) => {
    let h = u.hostname.replace(/^(www|m|mobile)\./, "").toLowerCase();
    if (/^google\./.test(h) && u.pathname.startsWith("/maps")) h = "google.maps";
    const pre = a.id === "mnMap" ? "mnmap." : a.dataset.ev === "food" ? "food." : "";
    return (pre + h).slice(0, 40);
  };
  { const sp = new URLSearchParams(location.search).get("src") || ""; if (/^push_[a-z]{2,12}$/.test(sp)) ev("push:" + sp.slice(5)); }
  // APP_STAT_V1 (12/22): 진짜 앱(스토어·TestFlight)으로 연 기기 — 트래커/문식당, 아이폰/안드로이드별로 하루 한 번 (홈 화면 추가는 아님)
  { const C = window.Capacitor; if (C && C.isNativePlatform && C.isNativePlatform()) ev(`act:app.${/MoonSikdang/.test(navigator.userAgent) ? "moon" : "trk"}_${C.getPlatform && C.getPlatform() === "ios" ? "ios" : "android"}`); }
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (a) { try { const u = new URL(a.href, location.href); if (/^https?:$/.test(u.protocol) && u.hostname !== location.hostname) ev("out:" + outKey(a, u)); } catch (_) { /* 무시 */ } }
    const id = e.target.closest && e.target.closest("button")?.id;  // 먹지찬 기능 누른 기기 수
    const ACT = { stGo: "any", mnSkip: "skip", mnGo: "vend", wcStart: "wc", rlSpin: "roulette", mnSave: "save", mnX: "share_x", pkBtn: "pick", moBtn: "month", fdAdd: "food_add", lgAdd: "tip" };
    if (id && ACT[id]) ev("act:" + ACT[id]);
  }, true);
  // 많이 보는 탭: 먹지찬 페이지도 하루 한 번 '열었어요' (날짜별 합계만)
  try {
    const d = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date()), k = "tv_" + d, seen = (localStorage.getItem(k) || "").split(",");
    if (/a2osoul-tracker\.com$/.test(location.hostname) && !window.__BOT && !seen.includes("menu")) {
      localStorage.setItem(k, [...seen.filter(Boolean), "menu"].join(","));
      fetch("https://push.a2osoul-tracker.com/tab", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ tab: "menu" }), keepalive: true }).catch(() => {});
    }
  } catch (_) { /* 무시 */ }
  // ---------- 점심 알림 (매일 11:30 KST 웹푸시, 'lunch' 주제) — 메인 사이트 알림 설정과 같은 구독을 씀 ----------
  (async () => {
    const btn = $("mnBell"), msg = $("mnBellMsg");
    const LN = NATIVE && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
    if (LN) {  // 앱: 서버 없이 폰이 직접 알림 — 점심·저녁, 시간 고르기 (앞으로 7일치씩 예약, 앱 열 때마다 새로 채움)
      const sayN = (m) => { msg.textContent = m; msg.hidden = !m; };
      const AL = { lunch: { def: "11:30", opts: ["11:00", "11:30", "12:00", "12:30", "13:00"], base: 1100 }, dinner: { def: "18:00", opts: ["17:00", "17:30", "18:00", "18:30", "19:00", "19:30"], base: 1800 } };
      const cfgOf = (k) => { const v = store.get("al_" + k, null); if (v) return v; return { on: k === "lunch" && localStorage.getItem("lunchLocal") === "1", at: AL[k].def }; };
      const ids = (k) => Array.from({ length: 7 }, (_, i) => AL[k].base + i);
      const plan = async () => {
        await LN.cancel({ notifications: [...ids("lunch"), ...ids("dinner"), ...Array.from({ length: 14 }, (_, i) => 1130 + i)].map((id) => ({ id })) }).catch(() => {});
        const list = [], now = new Date();
        for (const k of ["lunch", "dinner"]) {
          const c = cfgOf(k); if (!c.on) continue;
          const [h, m] = c.at.split(":").map(Number);
          for (let d = 0, n = 0; d < 9 && n < 7; d++) {
            const at = new Date(now); at.setDate(now.getDate() + d); at.setHours(h, m, 0, 0);
            if (at > now) list.push({ id: ids(k)[n++], title: t(k === "lunch" ? "nt_title" : "nt_d_title"), body: t(k === "lunch" ? "nt_body" : "nt_d_body"), schedule: { at, allowWhileIdle: true } });
          }
        }
        if (list.length) await LN.schedule({ notifications: list });
      };
      const anyOn = () => cfgOf("lunch").on || cfgOf("dinner").on;
      const draw = () => { const on = anyOn(); btn.setAttribute("aria-pressed", on); btn.textContent = on ? t("al_btn_on") : t("al_btn"); btn.hidden = false; };
      const dlg = $("alDlg");
      for (const k of ["lunch", "dinner"]) {
        const sel = $(k === "lunch" ? "alLunchT" : "alDinnerT"), tg = $(k === "lunch" ? "alLunch" : "alDinner");
        sel.replaceChildren(...AL[k].opts.map((o) => { const op = document.createElement("option"); op.value = o; op.textContent = o; return op; }));
        const drawRow = () => { const c = cfgOf(k); sel.value = c.at; tg.setAttribute("aria-pressed", c.on); tg.textContent = c.on ? t("al_on") : t("al_off"); };
        drawRow();
        sel.onchange = async () => { store.set("al_" + k, { ...cfgOf(k), at: sel.value }); await plan().catch(() => {}); };
        tg.onclick = async () => {
          const c = cfgOf(k);
          if (!c.on) { const p = await LN.requestPermissions().catch(() => ({})); if (p.display !== "granted") { sayN(t("push_denied")); dlg.close(); return; } }
          if (!c.on && k === "dinner" && window.__mnEv) window.__mnEv("act:alarm_dinner");
          store.set("al_" + k, { ...c, on: !c.on }); drawRow(); draw(); await plan().catch(() => sayN(t("push_fail")));
        };
      }
      draw(); plan().catch(() => {});
      btn.onclick = () => { sayN(""); window.__mnEv && window.__mnEv("act:alarm"); dlg.showModal(); };
      return;
    }
    const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent);
    const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
    let cfg = {};
    try { cfg = (await (await fetch("data/dashboard.json")).json()).push || {}; } catch (_) { return; }
    if (!cfg.api || !cfg.vapid_public || !(supported || ios)) return;
    const getP = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (_) { return d; } };
    const setP = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* 무시 */ } };
    const keyBytes = (b64) => Uint8Array.from(atob(b64.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b64.length + 3) % 4)), (c) => c.charCodeAt(0));
    const API = cfg.api.replace(/\/$/, "");
    if (supported) navigator.serviceWorker.register("sw.js").catch(() => {});
    const getSub = async () => (supported ? (await navigator.serviceWorker.ready).pushManager.getSubscription() : null);
    const say = (m) => { msg.textContent = m; msg.hidden = !m; };
    const draw = async () => {
      const on = !!(await getSub().catch(() => null)) && getP("pushTopics", []).includes("lunch");
      btn.setAttribute("aria-pressed", on); btn.textContent = on ? t("lunch_onstate") : t("lunch_on"); btn.hidden = false;
      return on;
    };
    await draw();
    btn.onclick = async () => {
      if (!supported || (ios && !standalone)) return say(t("push_ios"));
      btn.disabled = true;
      try {
        const sub = await getSub();
        const cur = sub ? getP("pushTopics", ["notice", "vote", "show", "video", "birthday"]) : [];  // 메인에서 켠 기존 알림은 그대로 둠
        const was = sub && cur.includes("lunch");
        if (was) {  // 끄기: 점심만 빼고, 남은 알림이 없으면 구독 해제
          const topics = cur.filter((k) => k !== "lunch");
          if (topics.length) await fetch(API + "/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sub: sub.toJSON(), topics, lang: LANG }) });
          else { await fetch(API + "/unsubscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {}); await sub.unsubscribe().catch(() => {}); }
          setP("pushTopics", topics); say(t("lunch_off_ok"));
        } else {
          if ((await Notification.requestPermission()) !== "granted") return say(t("push_denied"));
          const reg = await navigator.serviceWorker.ready;
          const s2 = sub || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(cfg.vapid_public) }));
          const topics = [...new Set([...cur, "lunch"])];
          const r = await fetch(API + "/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sub: s2.toJSON(), topics, lang: LANG }) });
          if (!r.ok) throw new Error(r.status);
          setP("pushTopics", topics); say(t("lunch_ok"));
        }
      } catch (_) { say(t("push_fail")); }
      finally { btn.disabled = false; draw(); }
    };
  })();

  // ---------- 팬 추천 맛집 (워커 /food/*) — 구글 로그인한 사람만 등록, 신고 3번이면 숨김 ----------
  {
    const API = "https://push.a2osoul-tracker.com";
    const dev = (() => { try { let d = JSON.parse(localStorage.getItem("dev")); if (!d) { d = crypto.getRandomValues(new Uint32Array(4)).join("-"); localStorage.setItem("dev", JSON.stringify(d)); } return d; } catch (_) { return "x"; } })();
    const gtok = () => GAUTH.get();
    const api = async (path, body) => {
      const tok = gtok();
      const r = await fetch(API + path, { method: body ? "POST" : "GET", body: body ? JSON.stringify(body) : undefined,
        headers: { "Content-Type": "application/json", "X-Device": dev, ...(tok ? { Authorization: "Bearer " + tok } : {}) } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error === "login" ? t(LG("fd_need_login")) : j.error || String(r.status));
      return j;
    };
    let items = [], me = { login: false, admin: false }, scope = "kr", shown = 8, fKind = "", fArea = "";
    const blk = () => { try { const a = JSON.parse(localStorage.getItem("fd_block") || "[]"); return Array.isArray(a) ? a : []; } catch (_) { return []; } };
    const setBlk = (a) => { try { localStorage.setItem("fd_block", JSON.stringify([...new Set(a)].slice(-300))); } catch (_) { /* 무시 */ } };
    const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    const safe = (u) => (/^https:\/\//.test(u || "") ? u : "");
    const menuName = (m) => (D[m] ? dn(m) : m);
    // 맛집 음식 종류 (예전 글은 메뉴 사전에서 추정)
    const KINDS = ["kr", "cn", "jp", "west", "snack", "sea", "etc"];
    const KEMO = { kr: "🍚", cn: "🥟", jp: "🍣", west: "🍝", snack: "🍢", sea: "🍜", etc: "🍴" };
    const kindOf = (m) => Object.keys(MENU).find((c) => Object.values(MENU[c]).some((l) => l.includes(m))) || "";
    const kindLabel = (k) => (KEMO[k] || "") + " " + t(k === "etc" ? "fd_kind_etc" : "mn_cat_" + k);
    function row(it) {
      const li = mk("li", it.hidden ? "hid" : "");
      const top = mk("div"); top.append(mk("span", "nm", it.name));
      if (it.visit) { top.append(" "); top.append(mk("span", "badge", t("fd_visit_badge"))); }
      const sub = mk("div", "sub"); const k = it.kind || kindOf(it.menu);
      if (KINDS.includes(k)) sub.append(mk("span", "kind", kindLabel(k)));
      sub.append(`${it.addr || it.area} · ${menuName(it.menu)}`);
      li.append(top, sub);
      if (it.note) li.append(mk("div", "note", it.note));
      const acts = mk("div", "acts");
      const a = mk("a", "", t("fd_map_link")); a.href = safe(it.map); a.target = "_blank"; a.rel = "noopener nofollow"; a.dataset.ev = "food"; acts.append(a);
      // 가봤어요 👍 (로그인 없이 기기당 하나, 다시 누르면 취소)
      const lk = mk("button", "like"); lk.type = "button";
      const drawLk = () => { lk.textContent = `👍 ${t("fd_like")}${it.likes ? " " + it.likes : ""}`; lk.setAttribute("aria-pressed", !!it.liked); };
      drawLk();
      lk.onclick = async () => { lk.disabled = true; try { const j = await api("/food/like", { id: it.id }); it.likes = j.likes; it.liked = j.liked; drawLk(); } catch (e) { alert(e.message); } lk.disabled = false; };
      acts.append(lk);
      if (it.visit) { const s2 = mk("a", "", t("fd_src")); s2.href = safe(it.visit); s2.target = "_blank"; s2.rel = "noopener nofollow"; acts.append(s2); }
      const btn = (label, fn) => { const b = mk("button", "", label); b.type = "button"; b.onclick = fn; acts.append(b); };
      if (it.mine || me.admin) btn(t("fd_delete"), async () => { if (!confirm(t("fd_delete_q"))) return; try { await api("/food/delete", { id: it.id }); load(); } catch (e) { alert(e.message); } });
      if (!it.mine) btn(t("fd_report"), async () => { if (!me.login) return alert(t(LG("fd_need_login"))); if (!confirm(t("fd_report_q"))) return; try { await api("/food/report", { id: it.id }); alert(t("fd_reported")); load(); } catch (e) { alert(e.message); } });
      // FOOD_BLOCK_V1 (12/24): 이 사람이 올린 맛집 안 보기 (App Store 1.2) — 이 기기에 저장, 로그인했으면 신고도 같이
      if (!it.mine && it.by) btn(t("fd_block"), async () => { if (!confirm(t("fd_block_q"))) return; setBlk([...blk(), it.by]); if (me.login) api("/food/report", { id: it.id }).catch(() => {}); alert(t("fd_blocked")); load(); });
      if (me.admin) {
        btn(it.hidden ? "보이기" : "숨기기", () => api("/food/admin", { id: it.id, action: it.hidden ? "show" : "hide" }).then(load));
        if (it.visitPending) btn("방문 확인", () => api("/food/admin", { id: it.id, action: "verify" }).then(load));
        if (it.visit) btn("방문 해제", () => api("/food/admin", { id: it.id, action: "unverify" }).then(load));
      }
      li.append(acts);
      return li;
    }
    // 목록 거르기: 종류(있는 것만) · 지역(국내는 시·도, 해외는 나라)
    const regionOf = (it) => { const a = String(it.area || it.addr || "").trim(); return it.scope === "global" ? a.split(",").pop().trim() : a.split(/\s+/)[0]; };
    const kindIt = (it) => { const k = it.kind || kindOf(it.menu); return KINDS.includes(k) ? k : "etc"; };
    function renderFilter(base) {
      const kinds = KINDS.filter((k) => base.some((x) => kindIt(x) === k));
      const areas = [...new Set(base.map(regionOf).filter(Boolean))].sort((a, b) => a.localeCompare(b, LANG));
      if (fKind && !kinds.includes(fKind)) fKind = "";
      if (fArea && !areas.includes(fArea)) fArea = "";
      const kb = (k, label) => { const b = mk("button", "", label); b.type = "button"; b.setAttribute("aria-pressed", fKind === k); b.onclick = () => { fKind = k; shown = 8; render(); }; return b; };
      $("fdKindF").replaceChildren(kb("", t("fd_all")), ...kinds.map((k) => kb(k, kindLabel(k))));
      $("fdKindF").hidden = kinds.length < 2;
      const sel = $("fdAreaF");
      sel.replaceChildren(Object.assign(mk("option", "", t("fd_all_area")), { value: "" }), ...areas.map((a) => Object.assign(mk("option", "", a), { value: a })));
      sel.value = fArea; sel.hidden = areas.length < 2; sel.setAttribute("aria-label", t("fd_area"));
      $("fdFilter").hidden = kinds.length < 2 && areas.length < 2;
    }
    $("fdAreaF").onchange = () => { fArea = $("fdAreaF").value; shown = 8; render(); };
    // 지도 보기 (Leaflet + OpenStreetMap, 처음 열 때 불러옴) — 좌표 있는 맛집만 핀
    let view = "list", lmap = null, layer = null;
    const loadLeaflet = () => new Promise((ok, no) => {
      if (window.L && window.L.map) return ok();
      const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css"; document.head.append(css);
      const sc = document.createElement("script"); sc.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"; sc.onload = ok; sc.onerror = no; document.head.append(sc);
    });
    // 네이버 지도 (NCP Maps Dynamic Map · Client ID는 공개 값, 도메인 제한 걸려 있음)
    const NCP_KEY = "lmi9uz673e";
    let nmap = null, nMarks = [], nWin = null, nFail = false;
    window.navermap_authFailure = () => { nFail = true; if (view === "map" && scope === "kr") render(); };  // 인증 실패 → OSM으로
    const loadNaver = () => new Promise((ok, no) => {
      if (window.naver && window.naver.maps) return ok();
      const sc = document.createElement("script"); sc.src = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${NCP_KEY}&submodules=geocoder`;
      sc.onload = () => (window.naver && window.naver.maps ? ok() : no()); sc.onerror = () => { nFail = true; no(); }; document.head.append(sc);
    });
    function drawNaver(pts) {
      const N = window.naver.maps;
      if (!nmap) { nmap = new N.Map("fdNMap", { center: new N.LatLng(37.55, 126.98), zoom: 11, scrollWheel: true, zoomControl: true, zoomControlOptions: { position: N.Position.TOP_LEFT } }); nWin = new N.InfoWindow({ borderWidth: 0, backgroundColor: "transparent", disableAnchor: true, pixelOffset: new N.Point(0, -6) }); }
      nMarks.forEach((m) => m.setMap(null)); nMarks = []; nWin.close();
      for (const it of pts) {
        const box = mk("div", "fd-pop fd-npop");
        box.append(mk("b", "", it.name), mk("div", "", [kindLabel(kindIt(it)), menuName(it.menu)].join(" · ")), mk("div", "sub", it.addr || it.area));
        const a = mk("a", "", t("fd_map_link")); a.href = safe(it.map); a.target = "_blank"; a.rel = "noopener nofollow"; a.dataset.ev = "food"; box.append(a);
        const m = new N.Marker({ position: new N.LatLng(it.lat, it.lng), map: nmap, title: it.name,
          icon: { content: `<div class="fd-pin"><span><i>${KEMO[kindIt(it)] || "🍴"}</i></span></div>`, anchor: new N.Point(17, 34) } });
        N.Event.addListener(m, "click", () => { if (nWin.getMap() && nWin._it === it) return nWin.close(); nWin._it = it; nWin.setContent(box); nWin.open(nmap, m); });
        m._it = it; m._box = box; nMarks.push(m);
      }
      setTimeout(() => {
        N.Event.trigger(nmap, "resize");
        if (pts.length === 1) nmap.setCenter(new N.LatLng(pts[0].lat, pts[0].lng)), nmap.setZoom(15);
        else if (pts.length) { const la = pts.map((x) => x.lat), ln = pts.map((x) => x.lng), b = new N.LatLngBounds(new N.LatLng(Math.min(...la), Math.min(...ln)), new N.LatLng(Math.max(...la), Math.max(...ln))); nmap.fitBounds(b, { top: 40, right: 30, bottom: 30, left: 30 }); if (nmap.getZoom() > 15) nmap.setZoom(15); }
      }, 50);
    }
    // 지도 검색: ① 등록된 맛집(이름·메뉴·지역·주소) → ② 네이버 주소 검색(국내) → ③ OpenStreetMap 장소 검색(역·동네 이름, 해외)
    // 검색 결과로 고른 곳: 임시 핀(📍)으로 보여 줌 (등록된 맛집 핀과 구분)
    let tmpN = null, tmpL = null;
    const showTemp = (x) => {
      document.querySelectorAll("#fdMsList li").forEach((li) => li.classList.toggle("on", li.querySelector("b")?.textContent === x.name));
      const html = `<div class="fd-pin tmp"><span><i>📍</i></span></div>`;
      if (!$("fdNMap").hidden && nmap) {
        const N = window.naver.maps, pos = new N.LatLng(x.lat, x.lng);
        if (tmpN) tmpN.setMap(null);
        tmpN = new N.Marker({ position: pos, map: nmap, title: x.name, icon: { content: html, anchor: new N.Point(17, 34) }, zIndex: 1000 });
        nmap.setCenter(pos); nmap.setZoom(17);
      } else if (lmap) {
        if (tmpL) tmpL.remove();
        tmpL = L.marker([x.lat, x.lng], { icon: L.divIcon({ className: "", html, iconSize: [34, 34], iconAnchor: [17, 34] }), title: x.name, zIndexOffset: 1000 }).addTo(lmap);
        lmap.setView([x.lat, x.lng], 17);
      }
    };
    const norm = (x) => String(x || "").toLowerCase().replace(/\s+/g, "");
    const goTo = (lat, lng, z) => {
      if (!$("fdNMap").hidden && nmap) { const N = window.naver.maps; nmap.setCenter(new N.LatLng(lat, lng)); nmap.setZoom(z); }
      else if (lmap) lmap.setView([lat, lng], z);
    };
    $("fdMsQ").placeholder = t("ms_ph");
    $("fdMs").addEventListener("submit", async (e) => {
      e.preventDefault();
      const q = $("fdMsQ").value.trim(), msg = $("fdMsMsg"); msg.textContent = ""; $("fdMsList").hidden = true; $("fdMsList").replaceChildren();
      const q2 = q.replace(/\s*(맛집|근처|주변|부근|추천|가볼\s*만한\s*곳|밥집|식당)\s*/g, " ").trim() || q;  // 주소·지명 검색엔 '맛집' 같은 말 빼고
      if (!q) return;
      $("fdMsQ").blur();
      const nq = norm(q), hit = (it) => [it.name, it.menu, menuName(it.menu), it.area, it.addr].some((v) => norm(v).includes(nq));
      const useN = !$("fdNMap").hidden && nmap;
      const marks = useN ? nMarks.filter((m) => hit(m._it)) : lmap ? (() => { const r = []; layer.eachLayer((m) => { if (m._it && hit(m._it)) r.push(m); }); return r; })() : [];
      if (marks.length) {
        const pts = marks.map((m) => m._it);
        if (pts.length === 1) { goTo(pts[0].lat, pts[0].lng, 16); if (useN) { nWin._it = pts[0]; nWin.setContent(marks[0]._box); nWin.open(nmap, marks[0]); } else marks[0].openPopup(); }
        else if (useN) { const N = window.naver.maps, la = pts.map((x) => x.lat), ln = pts.map((x) => x.lng); nmap.fitBounds(new N.LatLngBounds(new N.LatLng(Math.min(...la), Math.min(...ln)), new N.LatLng(Math.max(...la), Math.max(...ln))), { top: 40, right: 30, bottom: 30, left: 30 }); }
        else lmap.fitBounds(L.latLngBounds(pts.map((x) => [x.lat, x.lng])).pad(0.2), { maxZoom: 15 });
        msg.textContent = t("ms_found", { n: pts.length });
        return;
      }
      // ② 가게·장소 검색 (카카오·네이버 지역 검색, 해외는 구글) — 검색 한도 때문에 로그인한 사람만
      if (gtok()) {
        try {
          const j = await api(`/food/search?scope=${scope}&lang=${LANG}&q=${encodeURIComponent(q)}`), xs = (j.items || []).filter((x) => x.lat != null && x.lng != null);
          if (xs.length) {
            $("fdMsList").replaceChildren(...xs.slice(0, 6).map((x, i) => {
              const li = mk("li"), go = mk("button", "ms-go"); go.type = "button";
              go.append(mk("b", "", x.name), mk("small", "", [x.cat, x.addr].filter(Boolean).join(" · ")));
              go.onclick = () => showTemp(x);
              const rec = mk("button", "ms-rec", t("ms_rec")); rec.type = "button"; rec.onclick = () => window.__fdRec && window.__fdRec(x);
              li.append(go, rec); if (!i) li.classList.add("on"); return li;
            }));
            $("fdMsList").hidden = false; showTemp(xs[0]);
            return;
          }
        } catch (_) { /* 아래 주소·지명 검색으로 */ }
      }
      if (useN && window.naver.maps.Service) {  // 네이버 주소 검색 (콘솔에서 Geocoding 켜야 됨)
        const r = await new Promise((ok) => { try { window.naver.maps.Service.geocode({ query: q2 }, (st, res) => ok(st === window.naver.maps.Service.Status.OK ? (res.v2 && res.v2.addresses) || [] : [])); } catch (_) { ok([]); } });
        if (r.length) { goTo(+r[0].y, +r[0].x, 16); return; }
      }
      try {  // 역·동네·랜드마크 이름
        const u = `https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=${encodeURIComponent(LANG)}${scope === "kr" ? "&countrycodes=kr" : ""}&q=${encodeURIComponent(q2)}`;
        const j = await (await fetch(u)).json();
        if (j[0]) { goTo(+j[0].lat, +j[0].lon, 15); return; }
      } catch (_) { /* 무시 */ }
      msg.textContent = t(gtok() ? "ms_none" : "ms_none_login");
    });
    async function drawMap(list) {
      const pts = list.filter((x) => x.lat != null && x.lng != null);
      const miss = list.length - pts.length;
      $("fdMapNote").textContent = miss ? t("fd_map_missing", { n: miss }) : "";
      if (miss && me.admin) {  // 운영자: 예전 맛집 위치 채우기
        const b = mk("button", "fd-link", " · 📍 위치 채우기 (운영자)"); b.type = "button";
        b.onclick = async () => { b.disabled = true; try { const j = await api("/food/geo", {}); alert(`${j.checked}곳 확인 · ${j.filled}곳 채움`); load(); } catch (e) { alert(e.message); } };
        $("fdMapNote").append(b);
      }
      // 국내는 네이버 지도 (안 되면 아래 OpenStreetMap으로)
      const useN = scope === "kr" && !nFail && await loadNaver().then(() => true, () => false);
      $("fdNMap").hidden = !useN; $("fdMap").hidden = useN;
      if (useN) return drawNaver(pts);
      try { await loadLeaflet(); } catch (_) { $("fdMapNote").textContent = t("fd_fail"); return; }
      if (!lmap) {
        lmap = L.map("fdMap", { scrollWheelZoom: true }).setView([37.55, 126.98], 11);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "&copy; OpenStreetMap" }).addTo(lmap);
        layer = L.layerGroup().addTo(lmap);
      }
      layer.clearLayers();
      for (const it of pts) {
        const box = mk("div", "fd-pop");
        box.append(mk("b", "", it.name), mk("div", "", [kindLabel(kindIt(it)), menuName(it.menu)].join(" · ")), mk("div", "sub", it.addr || it.area));
        const a = mk("a", "", t("fd_map_link")); a.href = safe(it.map); a.target = "_blank"; a.rel = "noopener nofollow"; a.dataset.ev = "food"; box.append(a);
        const icon = L.divIcon({ className: "fd-pin", html: `<span><i>${KEMO[kindIt(it)] || "🍴"}</i></span>`, iconSize: [34, 34], iconAnchor: [17, 34], popupAnchor: [0, -30] });
        const lm = L.marker([it.lat, it.lng], { icon, title: it.name }).bindPopup(box).addTo(layer); lm._it = it;
      }
      setTimeout(() => {
        lmap.invalidateSize();
        if (pts.length) lmap.fitBounds(L.latLngBounds(pts.map((x) => [x.lat, x.lng])).pad(0.2), { maxZoom: 15 });
      }, 50);
    }
    document.querySelectorAll("#fdView button").forEach((b) => { b.onclick = () => { view = b.dataset.v; render(); }; });
    function render() {
      const base = items.filter((x) => x.scope === scope);
      renderFilter(base);
      const list = base.filter((x) => (!fKind || kindIt(x) === fKind) && (!fArea || regionOf(x) === fArea))
        .sort((x, y) => (y.likes || 0) - (x.likes || 0) || y.id - x.id);  // 가봤어요 많은 순, 같으면 최신
      document.querySelectorAll("#fdView button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === view));
      $("fdMapBox").hidden = view !== "map"; $("fdList").hidden = view === "map";
      if (view === "map") { $("fdMore").hidden = true; drawMap(list); }
      $("fdList").replaceChildren(...(view === "map" ? [] : list.slice(0, shown).map(row)));
      if (view !== "map") $("fdMore").hidden = list.length <= shown;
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
    const drawUnblk = () => { const n = blk().length, b = $("fdUnblk"); b.hidden = !n; b.textContent = t("fd_unblock", { n }); };
    $("fdUnblk").onclick = () => { setBlk([]); load(); };
    async function load() {
      try { const j = await api("/food/list"), bl = blk(); items = (j.items || []).filter((x) => !(x.by && !x.mine && bl.includes(x.by))); me = j; drawUnblk(); if (me.admin) { try { localStorage.setItem("no_stat", "1"); } catch (_) { /* 무시 */ } } render(); }
      catch (_) { $("fdMsg").textContent = t("fd_fail"); }
    }
    document.querySelectorAll("#fdScope button").forEach((b) => { b.onclick = () => { scope = b.dataset.s; shown = 8; render(); }; });
    $("fdMore").onclick = () => { shown += 8; render(); };

    // 등록 폼
    let fscope = "kr";
    const dlg = $("fdDlg");
    const sel = $("fdMenu");
    // 메뉴는 직접 입력. 사전에 있는 메뉴 이름과 같으면 그 메뉴로 묶임 (필터·이모지)
    sel.placeholder = t("fd_menu_ph");
    const menuKey = (v) => Object.keys(D).find((k) => k === v || dn(k) === v) || v;
    let fkind = "", fLL = [null, null];  // fLL: 고른 가게 좌표 (지도 핀)
    const setKind = (k) => { fkind = k; document.querySelectorAll("#fdKinds button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.k === k)); };
    $("fdKinds").replaceChildren(...KINDS.map((k) => { const b = mk("button", "", kindLabel(k)); b.type = "button"; b.dataset.k = k; b.setAttribute("aria-pressed", "false"); b.onclick = () => setKind(k); return b; }));
    // 사전에 있는 메뉴를 쓰면 종류 자동 선택 (안 골랐을 때만)
    sel.addEventListener("input", () => { const k = kindOf(menuKey(sel.value.trim())); if (k && !fkind) setKind(k); });
    const setScope = (v) => { fscope = v; document.querySelectorAll("#fdFormScope button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.s === v)); $("fdArea").placeholder = t(v === "kr" ? "fd_area_ph_kr" : "fd_area_ph_global"); };
    document.querySelectorAll("#fdFormScope button").forEach((b) => { b.onclick = () => setScope(b.dataset.s); });
    $("fdMapUrl").placeholder = t("fd_map_ph");
    const loginBox = () => {
      const box = $("fdLoginBox");
      if (gtok()) {
        // 로그인한 사람: 로그아웃 · 계정·데이터 삭제 안내(delete.html) — 앱 안에서도 바로 찾을 수 있게
        const out = mk("button", "fd-link", t("fd_logout")); out.type = "button";
        out.onclick = () => { GAUTH.clear(); loginBox(); load(); };
        // ACCOUNT_DELETE_V1 (12/24): 앱 안에서 바로 삭제 (두 번 확인)
        const del = mk("button", "fd-link", t("fd_del_acct")); del.type = "button";
        del.onclick = async () => {
          if (!confirm(t("fd_del_q")) || !confirm(t("fd_del_q2"))) return;
          del.disabled = true;
          try { await api("/account/delete", { confirm: true }); GAUTH.clear(); alert(t("fd_del_done")); loginBox(); load(); }
          catch (e) { alert(e.message); del.disabled = false; }
        };
        const p = mk("p", "fd-msg", "✓ " + t(LG("fd_logged")) + " · ");
        p.append(out, " · ", del);
        box.replaceChildren(p); return;
      }
      const b = mk("button", "fd-login", (LG("fd_login") === "fd_login" ? "G  " : "") + t(LG("fd_login"))); b.type = "button";
      b.onclick = async () => {
        let GID = "";
        try { GID = ((await (await fetch("data/dashboard.json")).json()).push || {}).google_client_id || ""; } catch (_) { /* 무시 */ }
        if (!GID) { $("fdErr").textContent = t("fd_fail"); return; }
        // 앱: 앱 안 로그인 (iOS는 Apple·구글 고르기) — 로그인되면 'gtoken'
        const done = () => { window.removeEventListener("gtoken", done); loginBox(); load(); };
        window.addEventListener("gtoken", done);
        if (GAUTH.appLogin(GID, t)) return;
        window.removeEventListener("gtoken", done);
        const go = () => { google.accounts.id.initialize({ client_id: GID, callback: async (r) => { await GAUTH.save(r.credential); loginBox(); load(); } }); google.accounts.id.prompt(); };
        if (window.google && window.google.accounts) return go();
        const sc = document.createElement("script"); sc.src = "https://accounts.google.com/gsi/client"; sc.onload = go; document.head.append(sc);
      };
      box.replaceChildren(b);
    };
    // 가게 검색 → 고르면 이름·지역·지도 링크 채움 (국내 카카오·네이버, 해외 구글)
    $("fdQ").placeholder = t("fd_q_ph2");
    // 단계: 1) 가게 고르기(검색 또는 직접 입력) → 2) 메뉴·한 줄 추천
    const MAPRE = /^https:\/\/(naver\.me|(m\.)?map\.naver\.com|maps\.app\.goo\.gl|goo\.gl\/maps|(www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+)\//i;
    // 앱 '공유'로 복사한 글('[네이버 지도]\n가게 이름\n주소\nhttps://naver.me/…')에서 링크·가게 이름 꺼내기
    const KAKAO = /https:\/\/(kko\.to|(place\.)?map\.kakao\.com)\//i;
    const mapIn = (txt) => {
      const url = (String(txt).match(/https:\/\/[^\s]+/) || [])[0] || "";
      if (!MAPRE.test(url)) return null;
      const name = String(txt).split(/\n/).map((l) => l.replace(/https:\/\/\S+/g, "").replace(/^\s*\[[^\]]*\]\s*/, "").trim())
        .find((l) => l && l.length <= 40 && !/[시군구]\s|[로길동]\s*\d/.test(l)) || "";
      return { url, name };
    };
    const step = (st) => {
      $("fdStep1").hidden = st !== "search";
      $("fdPicked").hidden = st !== "picked";
      $("fdManual").hidden = st !== "manual";
      $("fdLoading").hidden = st !== "loading";
      $("fdStep2").hidden = st === "search" || st === "loading";
      $("fdSubmit").disabled = st === "search" || st === "loading";
      $("fdErr").textContent = "";
      setRes("");
    };
    // 지도 링크를 못 읽었을 때 안내 (가게 이름 칸 바로 위)
    const setRes = (kind) => { const el = $("fdResolve"); el.hidden = !kind; el.textContent = kind === "fail" ? t("fd_resolve_fail") : ""; };
    const pickPlace = (x) => {
      $("fdName").value = x.name.slice(0, 40); $("fdArea").value = x.area.slice(0, 30); $("fdAddr").value = (x.addr || "").slice(0, 100); $("fdMapUrl").value = x.map; fLL = [x.lat, x.lng];
      if (x.kind) setKind(x.kind);
      $("fdPickedName").textContent = x.name; $("fdPickedSub").textContent = [x.area || x.addr, x.cat].filter(Boolean).join(" · ");
      step("picked");
    };
    const goManual = (mapUrl, hint) => {
      fLL = [null, null]; $("fdName").value = hint || ""; $("fdArea").value = ""; $("fdAddr").value = ""; $("fdMapUrl").value = mapUrl || ""; step("manual"); $("fdName").focus();
      if (!mapUrl || !gtok()) return;
      // 붙여 넣은 지도 링크에서 가게 이름·지역 읽어 오기 (못 읽으면 직접 입력)
      step("loading");  // 다 불러올 때까지 로딩 화면만
      api(`/food/resolve?lang=${LANG}&url=${encodeURIComponent(mapUrl)}${hint ? "&name=" + encodeURIComponent(hint) : ""}`).then((j) => {
        if ($("fdMapUrl").value !== mapUrl || $("fdLoading").hidden) return;
        step("manual"); setRes(j.name ? "" : "fail");
        if (j.name && (!$("fdName").value || $("fdName").value === hint)) $("fdName").value = j.name.slice(0, 40);
        if (j.area && !$("fdArea").value) $("fdArea").value = j.area.slice(0, 30);
        if (j.addr && !$("fdAddr").value) $("fdAddr").value = j.addr.slice(0, 100);
        if (j.lat != null) fLL = [j.lat, j.lng];
        if (j.kind && !fkind) setKind(j.kind);
        if (j.scope && j.scope !== fscope) setScope(j.scope);
      }).catch(() => { if ($("fdMapUrl").value === mapUrl && !$("fdLoading").hidden) { step("manual"); setRes("fail"); } });
    };
    $("fdManualBtn").onclick = () => goManual("");
    $("fdBackSearch").onclick = () => step("search");
    $("fdRepick").onclick = () => step("search");
    const fdSearch = async () => {
      const q = $("fdQ").value.trim(); if (!q) return;
      const mq = mapIn(q); if (mq) { goManual(mq.url, mq.name); return; }
      if (KAKAO.test(q)) { $("fdQMsg").textContent = t("fd_kakao_no"); return; }  // 지도 링크를 붙여 넣었으면 바로 직접 입력으로
      if (!gtok()) { $("fdQMsg").textContent = t("fd_q_login"); return; }
      $("fdQMsg").textContent = t("fd_loading"); $("fdQList").replaceChildren();
      try {
        const j = await api(`/food/search?scope=${fscope}&lang=${LANG}&q=${encodeURIComponent(q)}`);
        const items = j.items || [];
        $("fdQMsg").textContent = items.length ? (fscope === "global" ? "Powered by Google" : "") : t("fd_q_none");
        $("fdQList").replaceChildren(...items.map((x) => {
          const li = mk("li"), b = mk("button"); b.type = "button";
          const top = mk("b", "", x.name); top.append(mk("span", "srcb " + x.src, t("fd_src_" + x.src)));
          b.append(top, mk("small", "", [x.cat, x.addr].filter(Boolean).join(" · ")));
          b.onclick = () => pickPlace(x);
          li.append(b); return li;
        }));
      } catch (e) { $("fdQMsg").textContent = e.message; }
    };
    $("fdQBtn").onclick = fdSearch;
    $("fdQ").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); fdSearch(); } });
    // 국내는 치는 대로 검색 (구글은 유료라 엔터·버튼으로만)
    let qTimer = 0;
    $("fdQ").addEventListener("input", () => {
      clearTimeout(qTimer);
      const v = $("fdQ").value.trim();
      const mv = mapIn(v); if (mv) return goManual(mv.url, mv.name);
      if (KAKAO.test(v)) { $("fdQMsg").textContent = t("fd_kakao_no"); return; }  // 카카오맵 링크는 안 받음 (카카오가 서버 읽기를 막음)
      if (fscope === "kr" && v.length >= 2) qTimer = setTimeout(fdSearch, 500);
    });
    document.querySelectorAll("#fdFormScope button").forEach((b) => b.addEventListener("click", () => { $("fdQList").replaceChildren(); $("fdQMsg").textContent = ""; }));

    $("fdAdd").onclick = () => {
      $("fdForm").reset(); setKind(""); fLL = [null, null]; $("fdQList").replaceChildren(); $("fdQMsg").textContent = ""; step("search");
      setScope(scope); loginBox();
      dlg.showModal(); setTimeout(() => $("fdQ").focus(), 50);
    };
    // 지도 검색 결과에서 '추천하기' → 추천 창을 그 가게로 채워서 열기
    window.__fdRec = (x) => { $("fdAdd").onclick(); if (gtok()) pickPlace(x); };
    $("fdCancel").onclick = () => dlg.close();
    $("fdForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!gtok()) { $("fdErr").textContent = t(LG("fd_need_login")); return; }
      const menu = menuKey(sel.value.trim());
      const body = { name: $("fdName").value.trim(), area: $("fdArea").value.trim(), addr: $("fdAddr").value.trim(), lat: fLL[0], lng: fLL[1], scope: fscope, menu, kind: fkind, map: $("fdMapUrl").value.trim(), note: $("fdNote").value.trim(), visit_src: $("fdVisit").value.trim() };
      if (!body.name || !body.area || !body.menu || !body.map) { $("fdErr").textContent = t("fd_need"); return; }
      if (!body.kind) { $("fdErr").textContent = t("fd_need_kind"); return; }
      $("fdSubmit").disabled = true;
      try { await api("/food/add", body); dlg.close(); $("fdForm").reset(); scope = fscope; $("mnMsg").textContent = t("fd_done"); load(); }
      catch (er) { $("fdErr").textContent = er.message; }
      $("fdSubmit").disabled = false;
    });
    load();

    // 오늘의 팬 픽 — 기기당 하루 5개, 로그인 없이
    let picks = { top: [], mine: [] };
    const nameEl = (m) => { const s = mk("span", "nm-art"); if (artOf(m)) s.append(picIn(mk("i"), m)); s.append((!artOf(m) && EMO[m] ? EMO[m] + " " : "") + menuName(m)); return s; };
    const pkBtn = $("pkBtn");
    const renderPk = () => {
      const top = picks.top || [];
      const max = Math.max(1, ...top.map((x) => x.n));
      const pkLi = (x) => {
        const li = mk("li"); const bar = mk("span", "bar"); const fill = mk("i"); fill.style.width = (100 * x.n / max) + "%"; bar.append(fill);
        li.append(nameEl(x.menu), mk("span", "sub", t("pk_count", { n: x.n })), bar);
        return li;
      };
      $("pkList").replaceChildren(...top.slice(0, 5).map(pkLi));  // 카드엔 5개만, 나머지는 더보기 모달
      $("pkMore")?.remove();
      if (top.length > 5) {
        const mb = mk("button", "pk-more", t("more_n", { n: top.length - 5 })); mb.type = "button"; mb.id = "pkMore";
        mb.onclick = () => { $("pkAllList").replaceChildren(...top.map(pkLi)); const d = $("pkDlg"); window.shareIcons?.(d); d.showModal(); };  // 더보기 → 모달로 전체
        $("pkList").after(mb);
      }
      $("pkMsg").textContent = top.length ? "" : t("pk_empty");
      const mine = picks.mine || [];
      pkBtn.disabled = !cur || mine.includes(cur.menu) || mine.length >= 5;
      icoText(pkBtn, cur && mine.includes(cur.menu) ? t("pk_done") : mine.length >= 5 ? t("pk_limit") : t("pk_btn"), "🙋");
    };
    const loadPk = async () => { try { picks = await api("/food/picks"); renderPk(); } catch (_) { $("pkMsg").textContent = t("fd_fail"); } };
    pkBtn.onclick = async () => {
      if (!cur) return; pkBtn.disabled = true;
      try { await api("/food/pick", { menu: cur.menu }); await loadPk(); if (matchMedia("(max-width: 959px)").matches) window.__mnSetMt("fan", true); }  // 폰: 추천하면 팬 픽 탭으로
      catch (e) { $("mnMsg").textContent = e.message === "limit" ? t("pk_limit") : t("fd_fail"); renderPk(); }
    };
    const prevShow = onShow;
    onShow = () => { prevShow(); setTimeout(renderPk); };
    loadPk();

    // 월간 결산: 이번 달 / 지난 달 팬 픽 TOP 5 + 공유 이미지
    let mo = null, moOff = 0;
    const monthKey = (off) => { const d = new Date(Date.now() + 9 * 3600e3); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - off); return d.toISOString().slice(0, 7); };
    const monthName = (m) => new Intl.DateTimeFormat(LANG === "pt" ? "pt-BR" : LANG, { year: "numeric", month: "long", timeZone: "UTC" }).format(new Date(m + "-01T00:00:00Z"));
    const renderMo = () => {
      document.querySelectorAll("#moSeg button").forEach((b) => b.setAttribute("aria-pressed", Number(b.dataset.o) === moOff));
      if (!mo) return;
      $("moT").textContent = t("mo_title", { m: monthName(mo.month) });
      const max = Math.max(1, ...mo.top.map((x) => x.n));
      $("moList").replaceChildren(...mo.top.map((x) => {
        const li = mk("li"); const bar = mk("span", "bar"); const fill = mk("i"); fill.style.width = (100 * x.n / max) + "%"; bar.append(fill);
        li.append(nameEl(x.menu), mk("span", "sub", t("mo_count", { n: x.n })), bar);
        return li;
      }));
      $("moMsg").textContent = mo.top.length ? t("mo_total", { p: mo.people, n: mo.total }) : t("mo_empty");
      $("moShare").hidden = !mo.top.length;
    };
    const loadMo = async () => { mo = null; $("moMsg").textContent = t("fd_loading"); $("moList").replaceChildren(); renderMo();
      try { mo = await api("/food/month?m=" + monthKey(moOff)); } catch (_) { $("moMsg").textContent = t("fd_fail"); return; } renderMo(); };
    $("moBtn").onclick = () => { const open = $("moBox").hidden; $("moBox").hidden = !open; if (open) loadMo(); };
    document.querySelectorAll("#moSeg button").forEach((b) => { b.onclick = () => { moOff = Number(b.dataset.o); loadMo(); }; });
    async function moImage() {
      try { await document.fonts.load("800 64px 'Pretendard Variable'"); } catch (_) { /* 무시 */ }
      const W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      const g = cv.getContext("2d");
      const F = "'Pretendard Variable', Pretendard, -apple-system, 'Apple SD Gothic Neo', 'Noto Sans KR', 'Noto Sans JP', 'Noto Sans SC', 'Noto Sans Thai', sans-serif";
      const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, "#efeafe"); bg.addColorStop(1, "#dfe8ff");
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.textAlign = "center"; g.fillStyle = "#5534d6"; g.font = `700 40px ${F}`; g.fillText(t("mn_title"), W / 2, 130);
      g.fillStyle = "#16161d"; g.font = `800 68px ${F}`; g.fillText(t("mo_title", { m: monthName(mo.month) }), W / 2, 220);
      g.fillStyle = "#6b6b7b"; g.font = `500 34px ${F}`; g.fillText(t("mo_sub"), W / 2, 280);
      const arts = await Promise.all(mo.top.map((r) => new Promise((ok) => { const a = artOf(r.menu); if (!a) return ok(null); const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = a; })));
      const x = 90, w = W - 180, max = Math.max(1, ...mo.top.map((r) => r.n));
      mo.top.forEach((r, i) => {
        const y = 340 + i * 160, h = 136;
        g.save(); g.shadowColor = "rgba(40,20,90,.10)"; g.shadowBlur = 30; g.shadowOffsetY = 8;
        g.fillStyle = i === 0 ? "#fffbe9" : "#fffdf6"; g.beginPath(); g.roundRect(x, y, w, h, 24); g.fill(); g.restore();
        g.fillStyle = "#ece7fb"; g.beginPath(); g.roundRect(x + 200, y + h - 30, (w - 240) * r.n / max, 12, 6); g.fill();
        g.textAlign = "center"; g.fillStyle = i === 0 ? "#d8352a" : "#5534d6"; g.font = `800 56px ${F}`; g.fillText(String(i + 1), x + 60, y + 86);
        if (arts[i]) g.drawImage(arts[i], x + 95, y + 22, 104, 104 * arts[i].naturalHeight / arts[i].naturalWidth); else { g.font = `72px ${F}`; g.fillText(EMO[r.menu] || "🍴", x + 145, y + 92); }
        g.textAlign = "left"; g.fillStyle = "#16161d";
        let size = 52; g.font = `800 ${size}px ${F}`; const nm = menuName(r.menu);
        while (g.measureText(nm).width > w - 420 && size > 30) { size -= 4; g.font = `800 ${size}px ${F}`; }
        g.fillText(nm, x + 200, y + 76);
        g.textAlign = "right"; g.fillStyle = "#6b6b7b"; g.font = `600 34px ${F}`; g.fillText(t("mo_count", { n: r.n }), x + w - 40, y + 76);
      });
      g.textAlign = "center"; g.fillStyle = "#4a4a58"; g.font = `500 32px ${F}`; g.fillText(t("mo_total", { p: mo.people, n: mo.total }), W / 2, 1180);
      g.fillStyle = "#6c4cf5"; g.font = `700 36px ${F}`; g.fillText("a2osoul-tracker.com", W / 2, 1240);
      g.fillStyle = "#6b6b7b"; g.font = `500 26px ${F}`; g.fillText("#A2OSOUL  #MOON  #문지찬", W / 2, 1290);
      return new Promise((res) => cv.toBlob(res, "image/png"));
    }
    const moFile = () => `menu-${mo.month}.png`;
    const moText = () => t("mo_share_text", { m: monthName(mo.month), f: menuName(mo.top[0].menu) }) + "\n#A2OSOUL #MOON #문지찬";
    const dl = (blob) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = moFile(); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
    $("moSave").onclick = async () => { if (!mo || !mo.top.length) return; const b = await moImage(); if (b) { dl(b); $("moMsg").textContent = t("mn_saved"); } };
    $("moX").onclick = async () => {
      if (!mo || !mo.top.length) return;
      const blob = await moImage(); const file = blob && new File([blob], moFile(), { type: "image/png" });
      const url = "https://a2osoul-tracker.com/menu.html?src=share" + (LANG === "ko" ? "" : "&lang=" + LANG);
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], text: moText() + "\n" + url }); return; } catch (e) { if (e && e.name === "AbortError") return; }
      }
      if (blob) dl(blob);
      $("moMsg").textContent = t("mn_x_attach");
      window.open("https://x.com/intent/tweet?text=" + encodeURIComponent(moText()) + "&url=" + encodeURIComponent(url), "_blank", "noopener");
    };
  }

  // ---------- 모드: 식권 뽑기 / 메뉴 월드컵 / 룰렛 ----------
  {
    const modes = { vend: "mvVend", wc: "mvWc", rl: "mvRl" };
    let mode = "";  // 처음엔 다 접혀 있음 — 같은 버튼을 다시 누르면 접힘
    const setMode = (m) => {
      mode = m === mode ? "" : m;
      for (const [k, id] of Object.entries(modes)) $(id).hidden = k !== mode;
      document.querySelectorAll("#mnMode button").forEach((b) => b.setAttribute("aria-expanded", b.dataset.mode === mode));
      if (mode === "rl") drawWheel(rlRot);
    };
    document.querySelectorAll("#mnMode button").forEach((b) => { b.onclick = () => setMode(b.dataset.mode); });
    const uniq = (cats) => { const seen = new Set(), out = []; for (const [x, c] of pool(cats).sort(() => Math.random() - .5)) if (!seen.has(x)) { seen.add(x); out.push([x, c]); } return out; };
    const toTicket = () => { const tk = $("mnTicket"); if (tk.getBoundingClientRect().top < 0 || tk.getBoundingClientRect().top > innerHeight * .6) tk.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" }); };

    // 메뉴 월드컵: 16강(후보가 모자라면 8강)
    let wcLeft = [], wcNext = [], wcSize = 16;
    const wcBtn = (el, [x]) => { const i = document.createElement("i"); picIn(i, x); i.setAttribute("aria-hidden", "true"); const sp = document.createElement("span"); sp.textContent = dn(x); el.replaceChildren(i, sp); };
    const wcRender = () => {
      if (wcLeft.length < 2) {
        if (wcNext.length === 1) {
          const [x, c] = wcNext[0];
          $("wcGame").hidden = true; $("wcStartBox").hidden = false; $("wcStart").textContent = t("wc_again");
          last = x; show(x, t("wc_win"), t("mn_cat_" + c)); toTicket(); window.__mnEv && window.__mnEv("act:wc_done"); return;
        }
        wcLeft = wcNext; wcNext = [];
      }
      const n = wcLeft.length + wcNext.length * 2;
      $("wcRound").textContent = (n === 2 ? t("wc_final") : t("wc_round", { n })) + ` · ${wcNext.length + 1}/${n / 2}`;
      wcBtn($("wcA"), wcLeft[0]); wcBtn($("wcB"), wcLeft[1]);
    };
    const wcChoose = (i) => { wcNext.push(wcLeft[i]); wcLeft = wcLeft.slice(2); wcRender(); };
    $("wcA").onclick = () => wcChoose(0); $("wcB").onclick = () => wcChoose(1);
    $("wcStart").onclick = () => {
      const all = uniq(cat === "any" ? Object.keys(MENU) : [cat]);
      wcSize = all.length >= 16 ? 16 : 8;
      if (all.length < wcSize) { const more = uniq(Object.keys(MENU)).filter(([x]) => !all.some(([y]) => y === x)); all.push(...more); }
      wcLeft = all.slice(0, wcSize); wcNext = [];
      $("wcStartBox").hidden = true; $("wcGame").hidden = false; wcRender();
    };

    // 룰렛: 후보 2~8개
    let rlItems = store.get("mn_rl", []).filter((x) => typeof x === "string").slice(0, 8), rlRot = 0, spinning = false;
    const COLORS = ["#ffd6e0", "#d8ecff", "#e3f7d4", "#fff1c2", "#eadcff", "#ffe0cc", "#d4f3ef", "#f4e1d2"];
    const label = (x) => (D[x] ? dn(x) : x);
    function drawWheel(rot) {
      const cv = $("rlCanvas"), g = cv.getContext("2d"), W = cv.width, R = W / 2 - 6;
      g.clearRect(0, 0, W, W);
      const n = rlItems.length;
      if (!n) { g.fillStyle = "#eeeaf8"; g.beginPath(); g.arc(W / 2, W / 2, R, 0, Math.PI * 2); g.fill(); return; }
      for (let i = 0; i < n; i++) {
        const a0 = rot + (i / n) * Math.PI * 2 - Math.PI / 2, a1 = a0 + Math.PI * 2 / n;
        g.fillStyle = COLORS[i % COLORS.length]; g.beginPath(); g.moveTo(W / 2, W / 2); g.arc(W / 2, W / 2, R, a0, a1); g.closePath(); g.fill();
        g.strokeStyle = "#ffffff"; g.lineWidth = 3; g.stroke();
        const mid = (a0 + a1) / 2, flip = Math.cos(mid) < 0;  // 왼쪽 절반은 글자가 뒤집히지 않게
        g.save(); g.translate(W / 2, W / 2); g.rotate(flip ? mid + Math.PI : mid); g.textAlign = flip ? "left" : "right"; g.fillStyle = "#2a2240";
        let fs = 30; g.font = `700 ${fs}px Pretendard Variable, Pretendard, sans-serif`;
        const im = rlArt(rlItems[i]), txt = label(rlItems[i]), pw = im ? 62 : 0;
        while (g.measureText(txt).width > R - 50 - pw && fs > 16) { fs -= 2; g.font = `700 ${fs}px Pretendard Variable, Pretendard, sans-serif`; }
        if (im) g.drawImage(im, flip ? -(R - 12) : R - 12 - 56, -23, 56, 46);
        g.fillText(txt, flip ? -(R - 18 - pw) : R - 18 - pw, fs / 3); g.restore();
      }
      g.fillStyle = "#ffffff"; g.beginPath(); g.arc(W / 2, W / 2, 34, 0, Math.PI * 2); g.fill();
    }
    const rlArts = {};
    function rlArt(m) { const a = artOf(m); if (!a) return null; if (!rlArts[m]) { const g = rlArts[m] = new Image(); g.onload = () => { if (!spinning) drawWheel(rlRot); }; g.src = a; } return rlArts[m].naturalWidth ? rlArts[m] : null; }
    const rlRender = () => {
      $("rlChips").replaceChildren(...rlItems.map((x, i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = label(x) + " ✕"; b.onclick = () => { rlItems.splice(i, 1); rlSave(); }; return b; }));
      drawWheel(rlRot);
    };
    const rlSave = () => { store.set("mn_rl", rlItems); rlRender(); };
    $("rlInput").placeholder = t("rl_ph");
    $("rlForm").addEventListener("submit", (e) => { e.preventDefault(); const v = $("rlInput").value.trim(); if (!v || rlItems.length >= 8 || rlItems.includes(v)) return; const k = Object.keys(D).find((k) => k === v || dn(k) === v) || v; rlItems.push(k); $("rlInput").value = ""; rlSave(); });
    $("rlFill").onclick = () => { for (const [x] of uniq(cat === "any" ? Object.keys(MENU) : [cat])) { if (rlItems.length >= 6) break; if (!rlItems.includes(x)) rlItems.push(x); } rlSave(); };
    $("rlClear").onclick = () => { rlItems = []; rlSave(); };
    $("rlSpin").onclick = () => {
      if (spinning) return;
      if (rlItems.length < 2) { $("rlMsg").textContent = t("rl_need"); return; }
      $("rlMsg").textContent = "";
      const n = rlItems.length, win = Math.floor(Math.random() * n);
      // 바늘(위쪽) 아래에 win 칸 가운데가 오도록
      const target = -((win + .5) / n) * Math.PI * 2;
      const base = rlRot - (rlRot % (Math.PI * 2));
      const end = base - Math.PI * 2 * 5 + target;
      const finish = () => { rlRot = end % (Math.PI * 2); drawWheel(rlRot); spinning = false; const x = rlItems[win]; last = x; show(x, t("rl_win"), D[x] ? t("mn_cat_" + (Object.keys(MENU).find((c) => [...MENU[c].both, ...(MENU[c].dinner || []), ...(MENU[c].night || [])].includes(x)) || "any")) : ""); toTicket(); };
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) { rlRot = end; return finish(); }
      spinning = true; const t0 = performance.now(), from = rlRot, dur = 3200;
      const step = (now) => { const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3); drawWheel(from + (end - from) * e); if (p < 1) requestAnimationFrame(step); else finish(); };
      requestAnimationFrame(step);
    };
    rlRender();
  }

  // ---------- 지찬이·멤버들 메뉴 기록 (menu-log.json + 운영자가 확인한 팬 제보) ----------
  (async () => {
    const API = "https://push.a2osoul-tracker.com";
    const dev = (() => { try { let d = JSON.parse(localStorage.getItem("dev")); if (!d) { d = crypto.getRandomValues(new Uint32Array(4)).join("-"); localStorage.setItem("dev", JSON.stringify(d)); } return d; } catch (_) { return "x"; } })();
    const api = async (path, body) => {
      const tok = window.GAUTH ? GAUTH.get() : "";
      const r = await fetch(API + path, { method: body ? "POST" : "GET", body: body ? JSON.stringify(body) : undefined,
        headers: { "Content-Type": "application/json", "X-Device": dev, ...(tok ? { Authorization: "Bearer " + tok } : {}) } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || String(r.status));
      return j;
    };
    const nm = (w) => { if (w === "ALL") return t("lg_all"); const m = MEMBERS.find((x) => x.n === w); return m ? mname(m) : w; };
    const label = (x) => `${nm(x.who)} · ${D[x.menu] ? dn(x.menu) : x.menu}`;
    let base = [];
    try { base = await (await fetch("menu-log.json", { cache: "no-cache" })).json(); } catch (_) { /* 없어도 제보는 보임 */ }
    const draw = (tips) => {
      const seen = new Set(base.map((x) => `${x.date}|${x.who}|${x.menu}`));
      const all = base.concat(tips.filter((x) => !seen.has(`${x.date}|${x.who}|${x.menu}`)));
      $("lgList").replaceChildren(...all.sort((a, b) => (a.date < b.date ? 1 : -1)).map((x) => {
        const li = document.createElement("li");
        const d = document.createElement("span"); d.className = "d"; d.textContent = x.date.slice(5).replace("-", "/");
        const body = document.createElement("span"); body.className = "nm-art"; body.append(nm(x.who) + " · ");
        if (artOf(x.menu)) body.append(picIn(document.createElement("i"), x.menu)); body.append(D[x.menu] ? dn(x.menu) : x.menu);
        const k = document.createElement("span"); k.className = "k"; k.textContent = t(x.kind === "ate" ? "lg_ate" : "lg_pick"); body.append(k);
        const a = document.createElement("a"); a.textContent = t("fd_src"); a.target = "_blank"; a.rel = "noopener nofollow"; if (/^https:\/\//.test(x.src || "")) a.href = x.src;
        li.append(d, body, a); return li;
      }));
      $("lgSec").hidden = false;
    };
    const load = async () => {
      let j = { items: [], pending: [] };
      try { j = await api("/food/tips"); } catch (_) { /* 워커 없으면 기본 기록만 */ }
      draw(j.items || []);
      const pend = j.pending || [];
      $("lgPend").hidden = !pend.length;
      $("lgPend").replaceChildren(...(pend.length ? [Object.assign(document.createElement("b"), { textContent: t("lg_pending", { n: pend.length }) })] : []), ...pend.map((x) => {
        const row = document.createElement("div"); row.className = "row";
        const a = document.createElement("a"); a.textContent = `${x.date} ${label(x)} (${t(x.kind === "ate" ? "lg_ate" : "lg_pick")})`; a.target = "_blank"; a.rel = "noopener nofollow"; if (/^https:\/\//.test(x.src || "")) a.href = x.src;
        row.append(a);
        for (const [act, txt] of [["ok", "올리기"], ["hide", "숨기기"], ["del", "삭제"]]) {
          const b = document.createElement("button"); b.type = "button"; b.textContent = txt;
          b.onclick = async () => { try { await api("/food/tipadmin", { id: x.id, action: act }); load(); } catch (e) { alert(e.message); } };
          row.append(b);
        }
        return row;
      }));
    };
    load();
    // 제보 폼
    const dlg = $("lgDlg");
    $("lgWho").replaceChildren(...MEMBERS.map((m) => Object.assign(document.createElement("option"), { value: m.n, textContent: mname(m) })),
      Object.assign(document.createElement("option"), { value: "ALL", textContent: t("lg_all") }));
    let lkind = "ate";
    document.querySelectorAll("#lgKind button").forEach((b) => { b.onclick = () => { lkind = b.dataset.k; document.querySelectorAll("#lgKind button").forEach((x) => x.setAttribute("aria-pressed", x === b)); }; });
    const todayK = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    $("lgAdd").onclick = () => { $("lgForm").reset(); $("lgErr").textContent = ""; $("lgWho").value = "MOON"; $("lgDate").value = todayK(); $("lgDate").max = todayK(); $("lgSubmit").disabled = false; dlg.showModal(); };
    $("lgCancel").onclick = () => dlg.close();
    $("lgForm").onsubmit = async (e) => {
      e.preventDefault();
      const body = { who: $("lgWho").value, date: $("lgDate").value, menu: $("lgMenu").value.trim(), kind: lkind, src: $("lgSrc").value.trim() };
      if (!body.menu || !body.date) { $("lgErr").textContent = t("lg_need"); return; }
      if (!/^https:\/\/\S+$/.test(body.src)) { $("lgErr").textContent = t("lg_need_src"); return; }
      $("lgSubmit").disabled = true;
      try { await api("/food/tip", body); dlg.close(); alert(t("lg_tip_ok")); load(); }
      catch (err) { $("lgErr").textContent = err.message; $("lgSubmit").disabled = false; }
    };
  })();
  renderControls(); renderHist();
  show("김치찌개", t("mn_cat_kr"), t("mn_notes")[0], false);
})();
