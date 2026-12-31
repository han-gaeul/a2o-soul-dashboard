// PROMISE_V1 (12/31) 📝 2027 소울 다짐서 (1/8~1/10) — 손그림·글꼴은 newyear.js와 같은 코드. 문구는 [ko,en,ja,zh,es,id,th,pt,fil,vi] 순서
(() => {
  const LS = ["ko","en","ja","zh","es","id","th","pt","fil","vi"];
  const T = {
    title: ["2027 소울 다짐서","2027 SOUL Promise","2027 SOUL 誓約書","2027 SOUL 决心书","Promesa SOUL 2027","Janji SOUL 2027","คำสัญญา SOUL 2027","Promessa SOUL 2027","2027 SOUL Promise","Lời hứa SOUL 2027"],
    sub: ["최애 앞에서 올해 덕질 다짐 세 가지를 적어 보세요","Make three fan promises in front of your bias","推しの前で、今年の推し活の誓いを3つ書いてみよう","在本命面前写下今年的三个追星决心","Haz tres promesas de fan delante de tu bias","Tulis tiga janji fangirling di depan bias-mu","เขียนคำสัญญาของติ่งสามข้อต่อหน้าเมน","Faça três promessas de fã na frente do seu bias","Gumawa ng tatlong fan promise sa harap ng bias mo","Viết ba lời hứa của fan trước mặt bias"],
    name: ["다짐서에 쓸 이름","Name for your promise","誓約書に書く名前","写在决心书上的名字","Nombre para tu promesa","Nama untuk surat janjimu","ชื่อที่จะใส่ในคำสัญญา","Nome para a sua promessa","Pangalan para sa promise mo","Tên ghi trên lời hứa"],
    ph: ["닉네임","Nickname","ニックネーム","昵称","Apodo","Nama panggilan","ชื่อเล่น","Apelido","Palayaw","Biệt danh"],
    need: ["닉네임을 써 주세요","Please enter a nickname","ニックネームを入力してください","请填写昵称","Escribe un apodo","Isi nama panggilanmu dulu","กรุณาใส่ชื่อเล่น","Escreva um apelido","Ilagay ang palayaw mo","Hãy nhập biệt danh"],
    start: ["다짐서 쓰러 가기","Write my promise","誓約書を書きに行く","去写决心书","Escribir mi promesa","Tulis janjiku","ไปเขียนคำสัญญา","Escrever minha promessa","Isulat ang promise ko","Viết lời hứa"],
    until: ["1/8부터 1/10 23:59까지 쓸 수 있어요 (한국 시간)","Open Jan 8 – Jan 10, 23:59 KST","1/8〜1/10 23:59（韓国時間）まで","开放时间：1/8 ~ 1/10 23:59（韩国时间）","Del 8 al 10 de enero, 23:59 KST","8 Jan sampai 10 Jan, 23:59 KST","8 ม.ค. ถึง 10 ม.ค. 23:59 น. (เวลาเกาหลี)","De 8/1 a 10/1, 23:59 KST","Ene 8 hanggang Ene 10, 23:59 KST","Từ 8/1 đến 23:59 ngày 10/1 (giờ Hàn Quốc)"],
    soon: ["1월 8일 0시에 열려요!","Opens Jan 8, 00:00 KST!","1月8日 0:00（韓国時間）オープン！","1 月 8 日 0 点（韩国时间）开放！","¡Abre el 8 de enero a las 00:00 KST!","Dibuka 8 Jan, 00:00 KST!","เปิด 8 ม.ค. 00:00 น. (เวลาเกาหลี)!","Abre em 8/1, às 00:00 KST!","Magbubukas sa Ene 8, 00:00 KST!","Mở lúc 00:00 ngày 8/1 (giờ Hàn Quốc)!"],
    end: ["2027 소울 다짐서가 끝났어요","The 2027 SOUL Promise is closed","2027 SOUL 誓約書は終了しました","2027 SOUL 决心书已结束","La Promesa SOUL 2027 ha terminado","Janji SOUL 2027 sudah berakhir","คำสัญญา SOUL 2027 ปิดแล้ว","A Promessa SOUL 2027 terminou","Tapos na ang 2027 SOUL Promise","Lời hứa SOUL 2027 đã kết thúc"],
    endsub: ["함께해 주셔서 고마워요. 올해 다짐 꼭 지키기!","Thanks for joining. Keep your promises this year!","ご参加ありがとうございました。今年の誓い、守ってね！","谢谢参与，今年的决心一定要做到哦！","Gracias por participar. ¡Cumple tus promesas!","Terima kasih sudah ikut. Tepati janjimu ya!","ขอบคุณที่ร่วมสนุก ปีนี้อย่าลืมทำตามสัญญานะ!","Obrigado por participar. Cumpra suas promessas!","Salamat sa pagsali. Tuparin ang promise mo!","Cảm ơn bạn đã tham gia. Nhớ giữ lời hứa nhé!"],
    q0: ["누구 앞에서 다짐할까요?","Who will be your witness?","誰の前で誓いますか？","要在谁面前立下决心？","¿Quién será tu testigo?","Siapa saksimu?","จะให้ใครเป็นพยาน?","Quem será sua testemunha?","Sino ang magiging witness mo?","Ai sẽ là nhân chứng của bạn?"],
    q1: ["다짐 세 가지를 골라요","Pick three promises","誓いを3つ選んでください","选择三个决心","Elige tres promesas","Pilih tiga janji","เลือกคำสัญญา 3 ข้อ","Escolha três promessas","Pumili ng tatlong promise","Chọn ba lời hứa"],
    own: ["직접 써도 돼요 (18자까지)","Or write your own (up to 28 letters)","自分で書いてもOK（18文字まで）","也可以自己写（最多 18 字）","O escribe la tuya (hasta 28 letras)","Atau tulis sendiri (maks. 28 huruf)","หรือเขียนเอง (ไม่เกิน 28 ตัวอักษร)","Ou escreva a sua (até 28 letras)","O isulat ang sarili mo (hanggang 28 letra)","Hoặc tự viết (tối đa 28 ký tự)"],
    go: ["다짐서 완성하기 ({k}/3)","Finish my promise ({k}/3)","誓約書を完成させる（{k}/3）","完成决心书（{k}/3）","Terminar mi promesa ({k}/3)","Selesaikan janjiku ({k}/3)","ทำคำสัญญาให้เสร็จ ({k}/3)","Concluir minha promessa ({k}/3)","Tapusin ang promise ko ({k}/3)","Hoàn thành lời hứa ({k}/3)"],
    head: ["2027 소울 다짐서","2027 SOUL Promise","2027 SOUL 誓約書","2027 SOUL 决心书","Promesa SOUL 2027","Janji SOUL 2027","คำสัญญา SOUL 2027","Promessa SOUL 2027","2027 SOUL Promise","Lời hứa SOUL 2027"],
    who: ["{n}의 약속","{n}'s promise","{n}の約束","{n} 的约定","La promesa de {n}","Janji {n}","คำสัญญาของ {n}","A promessa de {n}","Promise ni {n}","Lời hứa của {n}"],
    wit: ["증인","Witness","証人","见证人","Testigo","Saksi","พยาน","Testemunha","Witness","Nhân chứng"],
    line: ["아래 세 가지를\n꼭 지키겠습니다","I will keep these\nthree promises","次の3つを\n必ず守ります","以下三条\n我一定做到","Cumpliré estas\ntres promesas","Aku akan menepati\ntiga janji ini","ฉันจะทำตาม\nสามข้อนี้แน่นอน","Vou cumprir estas\ntrês promessas","Tutuparin ko ang\ntatlong promise na ito","Tôi sẽ giữ đúng\nba lời hứa này"],
    sign: ["서명","Signed","署名","签名","Firma","Ttd","ลงชื่อ","Assina","Lagda","Ký tên"],
    stamp: ["약속","OK!","約束","约定","OK!","Janji","สัญญา","OK!","OK!","Hứa"],
    oath: ["다른 팬클럽에서 스카우트가 와도 절대 안 가요!","Even if another fandom scouts me, I'm not going!","他のファンダムにスカウトされても絶対行きません！","就算别家粉丝团来挖我，我也绝对不走！","¡Aunque otro fandom me fiche, no me voy!","Walau fandom lain merekrutku, aku nggak akan pergi!","ต่อให้ด้อมอื่นมาชวน ก็ไม่ไปเด็ดขาด!","Mesmo que outro fandom me chame, eu não vou!","Kahit i-scout ako ng ibang fandom, hindi ako aalis!","Dù fandom khác có mời, tôi cũng không đi!"],
    cta: ["나도 다짐서 쓰기","Write yours","自分も書く","我也要写","Escribe la tuya","Tulis janjimu","เขียนของคุณ","Escreva a sua","Isulat ang sa iyo","Viết lời hứa của bạn"],
    fan: ["팬이 만든 재미용 카드예요","Fan-made card, just for fun","ファンが作ったお遊びカードです","粉丝自制趣味卡片","Tarjeta hecha por fans, solo por diversión","Kartu buatan fans, sekadar seru-seruan","การ์ดสนุก ๆ จากแฟนคลับ","Cartão feito por fã, só por diversão","Gawa ng fan, pampasaya lang","Thiệp do fan làm cho vui"],
    redo: ["📝 다짐 다시 고르기","📝 Change promises","📝 誓いを選び直す","📝 重新选择","📝 Cambiar promesas","📝 Ganti janji","📝 เลือกใหม่","📝 Mudar promessas","📝 Palitan ang promise","📝 Chọn lại lời hứa"],
    redo2: ["다른 멤버로 바꾸기","Change member","メンバーを変える","更换成员","Cambiar de miembro","Ganti member","เปลี่ยนเมมเบอร์","Trocar de membro","Palitan ang member","Đổi thành viên"],
    hold: ["이미지를 길게 눌러도 저장돼요","You can also press and hold the image to save it","画像を長押ししても保存できます","长按图片也可以保存","También puedes mantener pulsada la imagen para guardarla","Tekan lama gambar untuk menyimpan","กดค้างที่รูปเพื่อบันทึกได้","Você também pode segurar a imagem para salvar","Pindutin nang matagal ang larawan para i-save","Nhấn giữ ảnh để lưu"],
    save: ["이미지 저장","Save image","画像を保存","保存图片","Guardar imagen","Simpan gambar","บันทึกรูป","Salvar imagem","I-save ang larawan","Lưu ảnh"],
    x: ["X에 올리기","Post on X","Xに投稿","发到 X","Publicar en X","Bagikan ke X","โพสต์ลง X","Postar no X","I-post sa X","Đăng lên X"],
    xhint: ["공유 창에서 X를 골라 주세요. 글은 복사해 뒀으니 비어 있으면 붙여넣기!","Pick X in the share menu. The text is copied, so paste it if it's missing!","共有メニューでXを選んでください。文章はコピー済みなので、入っていなければ貼り付けてください！","请在分享菜单中选择 X。文字已复制，如果没有显示请粘贴！","Elige X en el menú para compartir. El texto está copiado: pégalo si no aparece.","Pilih X di menu berbagi. Teks sudah disalin, tempel kalau belum muncul!","เลือก X ในเมนูแชร์ คัดลอกข้อความไว้แล้ว ถ้าไม่ขึ้นให้วางได้เลย!","Escolha o X no menu de compartilhar. O texto já foi copiado: cole se não aparecer!","Piliin ang X sa share menu. Nakopya na ang text, i-paste kung wala!","Chọn X trong menu chia sẻ. Nội dung đã được sao chép, hãy dán nếu chưa có!"],
    copy: ["링크 복사","Copy link","リンクをコピー","复制链接","Copiar enlace","Salin tautan","คัดลอกลิงก์","Copiar link","Kopyahin ang link","Sao chép liên kết"],
    copied: ["링크를 복사했어요","Link copied","リンクをコピーしました","链接已复制","Enlace copiado","Tautan disalin","คัดลอกลิงก์แล้ว","Link copiado","Nakopya ang link","Đã sao chép liên kết"],
    text: ["나의 2027 소울 다짐서! 증인은 {m}","My 2027 SOUL Promise! Witness: {m}","私の2027 SOUL 誓約書！証人は{m}","我的 2027 SOUL 决心书！见证人：{m}","¡Mi Promesa SOUL 2027! Testigo: {m}","Janji SOUL 2027-ku! Saksi: {m}","คำสัญญา SOUL 2027 ของฉัน! พยาน: {m}","Minha Promessa SOUL 2027! Testemunha: {m}","Ang 2027 SOUL Promise ko! Witness: {m}","Lời hứa SOUL 2027 của tôi! Nhân chứng: {m}"],
    app: ["음방 시작과 투표 마감을 알림으로 받아 보세요","Get alerts for music shows and vote deadlines","音楽番組の開始と投票締切を通知でお知らせ","打歌节目开始、投票截止都会提醒你","Avisos de programas musicales y cierres de votación","Notifikasi acara musik dan batas voting","แจ้งเตือนรายการเพลงและเวลาปิดโหวต","Avisos de programas musicais e fim das votações","Alerto para sa music shows at deadline ng boto","Nhận thông báo chương trình âm nhạc và hạn bình chọn"],
    get: ["앱 받기","Get app","入手","获取","Obtener","Dapatkan","รับแอป","Baixar","Kunin","Tải app"],
    home: ["ON:SOUL 둘러보기","Visit ON:SOUL","ON:SOULを見る","逛逛 ON:SOUL","Ver ON:SOUL","Kunjungi ON:SOUL","ไปที่ ON:SOUL","Ver o ON:SOUL","Bisitahin ang ON:SOUL","Ghé ON:SOUL"],
    foot: ["팬이 만든 재미용 놀이예요. 직접 쓴 글은 내 카드에만 들어가요.","Just for fun, made by a fan. What you write stays on your own card.","ファンが作ったお遊びです。書いた文章は自分のカードにだけ入ります。","粉丝制作的小游戏。自己写的内容只会出现在你的卡片上。","Un juego hecho por fans. Lo que escribas solo aparece en tu tarjeta.","Buatan fans untuk seru-seruan. Tulisanmu hanya ada di kartumu.","เกมสนุก ๆ จากแฟนคลับ ข้อความที่เขียนจะอยู่ในการ์ดของคุณเท่านั้น","Brincadeira feita por fã. O que você escreve fica só no seu cartão.","Pampasaya lang na gawa ng fan. Nasa card mo lang ang isinulat mo.","Trò vui do fan làm. Nội dung bạn viết chỉ có trên thiệp của bạn."]
  };
  const V = [
    ["직캠 하루에 하나씩 보기","Watch one fancam a day","毎日1本チッケムを見る","每天看一个直拍","Ver un fancam al día","Nonton satu fancam sehari","ดูแฟนแคมวันละคลิป","Ver um fancam por dia","Isang fancam bawat araw","Xem một fancam mỗi ngày"],
    ["스밍 꾸준히 돌리기","Keep streaming","コツコツ音源ストリーミング","坚持打榜刷音源","Hacer streaming sin parar","Rajin streaming","สตรีมเพลงสม่ำเสมอ","Fazer streaming sempre","Tuloy-tuloy na streaming","Chăm chỉ stream nhạc"],
    ["투표 빼먹지 않기","Never miss a vote","投票を忘れない","一次投票都不落下","No perderme ninguna votación","Tidak pernah lupa voting","ไม่ลืมโหวต","Não perder nenhuma votação","Hindi palalampasin ang boto","Không bỏ lỡ bình chọn nào"],
    ["응원법 완벽하게 외우기","Memorize every fan chant","掛け声を完璧に覚える","把应援口号背熟","Aprenderme los fanchants","Hafal semua fanchant","จำแฟนแชนต์ให้ครบ","Decorar os fanchants","Kabisaduhin ang fan chants","Thuộc hết fanchant"],
    ["사녹 한 번은 꼭 가기","See them live at least once","一度は必ず生で会いに行く","至少去现场见一次","Verlos en vivo una vez","Lihat mereka langsung sekali","ไปเจอตัวจริงสักครั้ง","Ver ao vivo pelo menos uma vez","Makita sila nang live","Gặp trực tiếp ít nhất một lần"],
    ["팬싸 용기 내서 응모하기","Apply for a fansign","勇気を出してサイン会に応募","鼓起勇气报名签售","Apuntarme a un fansign","Berani ikut fansign","กล้าสมัครแฟนไซน์","Tentar um fansign","Sumali sa fansign","Dũng cảm đăng ký fansign"],
    ["포카 충동구매 참기","No impulse photocard buys","トレカの衝動買いを我慢","忍住不冲动买小卡","No comprar photocards por impulso","Tahan belanja photocard","ไม่ซื้อการ์ดตามอารมณ์","Não comprar photocard por impulso","Iwas impulse buy ng photocard","Không mua card bốc đồng"],
    ["최애에게 편지 쓰기","Write a letter to my bias","推しに手紙を書く","给本命写一封信","Escribirle una carta a mi bias","Menulis surat untuk bias","เขียนจดหมายถึงเมน","Escrever uma carta para o bias","Sumulat ng liham sa bias ko","Viết thư cho bias"],
    ["덕질 친구 만들기","Make a fan friend","推し活仲間を作る","交到追星朋友","Hacer amigos fans","Cari teman fangirling","หาเพื่อนติ่ง","Fazer amigos fãs","Magkaroon ng fan friend","Kết bạn cùng đu idol"],
    ["밥 잘 챙겨 먹기","Eat well every day","ごはんをちゃんと食べる","好好吃饭","Comer bien todos los días","Makan teratur","กินข้าวให้ครบมื้อ","Comer bem todo dia","Kumain nang maayos","Ăn uống đầy đủ"],
    ["아프지 말고 오래 덕질하기","Stay healthy, stan for long","元気に長く推す","健健康康长久追星","Con salud y fan por mucho tiempo","Sehat dan ngefans selamanya","แข็งแรงและเป็นติ่งไปนาน ๆ","Com saúde e fã por muito tempo","Malusog at fan nang matagal","Khỏe mạnh, đu idol dài lâu"]
  ];
  const M = [["moon", "MOON", "문"], ["sora", "SORA", "소라"], ["seoha", "SEOHA", "서하"], ["teo", "TEO", "테오"], ["gaku", "GAKU", "가쿠"], ["june", "JUNE", "준"], ["hansung", "HANSUNG", "한성"], ["lucien", "LUCIEN", "루시엔"], ["see-one", "SEE-ONE", "시원"], ["alure", "ALURE", "알루어"], ["tai", "TAI", "타이"], ["sono", "SONO", "소노"], ["zai", "ZAI", "자이"], ["ayden", "AYDEN", "에이든"], ["zet", "ZET", "제트"]];
  const NAMES = { ko: "한국어", en: "English", ja: "日本語", zh: "中文", es: "Español", id: "Indonesia", th: "ไทย", pt: "Português", fil: "Filipino", vi: "Tiếng Việt" };
  const URL_ = "https://a2osoul-tracker.com/promise.html?src=promise";
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* 무시 */ } } };
  const $ = (id) => document.getElementById(id);
  const el = (tag, a = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(a)) k === "onclick" ? (n.onclick = v) : n.setAttribute(k, v); n.append(...kids.filter((x) => x != null)); return n; };
  let LANG = (() => {
    const q = new URLSearchParams(location.search).get("lang"), s = ls.get("lang");
    if (LS.includes(q)) return q; if (LS.includes(s)) return s;
    for (const l of navigator.languages || [navigator.language || "ko"]) { const c = l.toLowerCase().split("-")[0]; if (LS.includes(c)) return c; if (c === "tl") return "fil"; }
    return "en";
  })();
  const pick = (a) => a[LS.indexOf(LANG)] ?? a[1] ?? a[0];
  const t = (k, v = {}) => pick(T[k]).replace(/\{(\w)\}/g, (_, x) => v[x]);
  const mname = (m) => (LANG === "ko" ? `${m[1]} ${m[2]}` : m[1]);
  const TEST = !/a2osoul-tracker\.com$/.test(location.hostname) && new URLSearchParams(location.search).get("d");  // 미리보기에서 날짜 바꿔 보기
  const today = TEST || new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
  const OPEN = () => today <= "2027-01-10", SOON = () => today < "2027-01-08";
  const C = window.Capacitor, NATIVE = !!(C && C.isNativePlatform && C.isNativePlatform()), UA = navigator.userAgent;
  const PHONE = /Android|iPhone|iPad|iPod/i.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);

  // ---- 방문·이벤트 세기: 본 사이트와 같은 방식 (기기마다 하루 한 번, 이름은 보내지 않음)
  const LIVE = /a2osoul-tracker\.com$/.test(location.hostname) && ls.get("no_stat") !== "1" && !navigator.webdriver && !/bot|crawl|spider|preview/i.test(UA);
  const post = (p, b) => fetch("https://push.a2osoul-tracker.com" + p, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(b), keepalive: true });
  if (LIVE && ls.get("dv_day") !== today) {
    const first = ls.get("dv_first"), src = (new URLSearchParams(location.search).get("src") || "").toLowerCase();
    let rh = ""; try { rh = document.referrer ? new URL(document.referrer).hostname : ""; } catch (_) { /* 무시 */ }
    const ref = /^[a-z0-9_-]{1,16}$/.test(src) ? src : /(^|\.)(t\.co|twitter\.com|x\.com)$/.test(rh) ? "x" : !rh || rh === location.hostname ? "direct" : "other";
    post("/hit", { new: first ? 0 : 1, age: first ? Math.max(0, Math.round((Date.parse(today) - Date.parse(first)) / 864e5)) || 0 : 0, ref, lang: LANG, rh: ref === "other" ? rh.replace(/^www\./, "").slice(0, 60) : undefined,
      mode: matchMedia("(display-mode: standalone)").matches || navigator.standalone ? "app" : /KAKAOTALK/i.test(UA) ? "kakao" : /Instagram/i.test(UA) ? "instagram" : /\bLine\//i.test(UA) ? "line" : /NAVER\(inapp/i.test(UA) ? "naver" : /FBAN|FBAV/i.test(UA) ? "facebook" : /; wv\)|Twitter/i.test(UA) ? "inapp" : "web",
      type: /iPad|Tablet/i.test(UA) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "tablet" : /Mobi|Android|iPhone/i.test(UA) ? "mobile" : "pc" })
      .then((r) => { if (r.ok) { ls.set("dv_day", today); if (!first) ls.set("dv_first", today); } }).catch(() => {});
  }
  const ev = (k) => {
    if (!LIVE) return;
    const key = "ev_" + today, seen = (ls.get(key) || "").split("|").filter(Boolean);
    if (seen.includes(k)) return;
    ls.set(key, [...seen, k].join("|")); post("/ev", { k }).catch(() => {});
  };

  // ---- 눈
  {
    const c = $("snow"), x = c.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)").matches; let W, H, F = [];
    const size = () => { W = c.width = innerWidth; H = c.height = innerHeight; F = Array.from({ length: Math.min(60, Math.round(W / 9)) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.4, v: 0.25 + Math.random() * 0.7, p: Math.random() * 6 })); };
    const draw = () => { x.clearRect(0, 0, W, H); x.fillStyle = "rgba(255,255,255,.42)"; for (const f of F) { f.y += f.v; f.p += 0.01; if (f.y > H + 4) f.y = -4; x.beginPath(); x.arc(f.x + Math.sin(f.p) * 12, f.y, f.r, 0, 7); x.fill(); } };
    size(); addEventListener("resize", () => { if (innerWidth !== W) size(); if (still) draw(); });
    if (still) draw(); else (function loop() { if (!document.hidden) draw(); requestAnimationFrame(loop); })();
  }

  // ---- 카드 그리기 (손그림 느낌 — 선을 조금씩 흔들어 그림. SANTA_V2 12/24)
  const FONTS = { ko: ["Ownglyph PDH", "", 1.3], ja: ["Kiwi Maru", "kiwi-maru@5.3.2/500.css", 0.94], zh: ["ZCOOL KuaiLe", "zcool-kuaile@5.3.1/400.css", 1.02], th: ["Itim", "itim@5.3.1/400.css", 1.08], en: ["Patrick Hand", "patrick-hand@5.3.1/400.css", 1.12] };
  let FF = "", K = 1, WT = 700; const cssP = {};
  const setFont = () => {
    const [n, css, k] = FONTS[LANG] || FONTS.en; K = k; WT = LANG === "zh" || LANG === "ko" ? 400 : 700; FF = `"${n}", "Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", "Noto Sans Thai", sans-serif`;
    document.documentElement.style.setProperty("--hand", FF); document.documentElement.style.setProperty("--wt", WT);
    if (!css) return Promise.resolve();  // 한국어: 온글잎 박다현체 (fonts/OwnglyphPDH.ttf — 고치지 않은 원본, newyear.html의 @font-face)
    cssP[css] ||= new Promise((ok) => { const l = el("link", { rel: "stylesheet", href: "https://cdn.jsdelivr.net/npm/@fontsource/" + css }); l.onload = l.onerror = ok; document.head.append(l); });
    return cssP[css];
  };
  const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  // NY_FAST_V1 (12/31): 예비 글꼴(프리텐다드 조각)이 늦게 오면 카드가 7초까지 안 나오던 것 → 손글씨 글꼴만 최대 5초, 예비 글꼴은 1초만 기다림
  const cap = (p, ms) => Promise.race([Promise.resolve(p).catch(() => {}), new Promise((r) => setTimeout(r, ms))]);
  const fonts = (s) => Promise.all([cap(setFont().then(() => document.fonts.load(`${WT} 40px "${(FONTS[LANG] || FONTS.en)[0]}"`, s)), 5000), cap(document.fonts.load(`700 40px "Pretendard Variable"`, s), 1000)]);
  const INK = "#5b4640", RED = "#ea6a62", CREAM = "#fffaf0", YEL = "#f9d777", GRN = "#7dbb92", BLU = "#9cc3ea", PINK = "#f7b7c0", LAV = "#8f7fd6";
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const canvas = (W, H) => { const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"); return [c, x]; };
  const EL = (cx, cy, a, b = a) => `M${cx - a},${cy}a${a},${b} 0 1,1 ${a * 2},0a${a},${b} 0 1,1 ${-a * 2},0Z`;
  const RR = (a, b, w, h, r) => `M${a + r},${b}H${a + w - r}Q${a + w},${b} ${a + w},${b + r}V${b + h - r}Q${a + w},${b + h} ${a + w - r},${b + h}H${a + r}Q${a},${b + h} ${a},${b + h - r}V${b + r}Q${a},${b} ${a + r},${b}Z`;
  const HEART = (cx, cy, s) => `M${cx},${cy + 9 * s}C${cx - 16 * s},${cy - 2 * s} ${cx - 8 * s},${cy - 13 * s} ${cx},${cy - 5 * s}C${cx + 8 * s},${cy - 13 * s} ${cx + 16 * s},${cy - 2 * s} ${cx},${cy + 9 * s}Z`;
  const STAR = (cx, cy, r) => "M" + Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? r * 0.5 : r, g = i * Math.PI / 5; return `${cx + Math.sin(g) * q},${cy - Math.cos(g) * q}`; }).join("L") + "Z";
  // SVG 경로 글자를 직접 점으로 풀기 (브라우저 getPointAtLength가 느려서) — 쓰는 명령: M L H V Q T C A a Z
  const flatC = new Map();
  const flat = (d) => {
    let o = flatC.get(d); if (o) return o; o = []; let cx = 0, cy = 0, sx = 0, sy = 0, qx = 0, qy = 0, first = true;
    const line = (X, Y) => { o.push([X, Y]); cx = X; cy = Y; }, curve = (f, l) => { const n = Math.max(4, Math.min(40, Math.ceil(l / 9))); for (let i = 1; i <= n; i++) o.push(f(i / n)); [cx, cy] = o[o.length - 1]; };
    const arc = (rx, ry, big, sw, X, Y) => {
      const dx = (cx - X) / 2, dy = (cy - Y) / 2, l = dx * dx / (rx * rx) + dy * dy / (ry * ry); if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
      const q = Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * dy * dy - ry * ry * dx * dx) / (rx * rx * dy * dy + ry * ry * dx * dx))) * (big === sw ? -1 : 1), ux = q * rx * dy / ry, uy = -q * ry * dx / rx, mx = ux + (cx + X) / 2, my = uy + (cy + Y) / 2;
      const t0 = Math.atan2((dy - uy) / ry, (dx - ux) / rx); let dt = Math.atan2((-dy - uy) / ry, (-dx - ux) / rx) - t0; if (sw && dt <= 0) dt += Math.PI * 2; if (!sw && dt >= 0) dt -= Math.PI * 2;
      curve((k) => [mx + rx * Math.cos(t0 + dt * k), my + ry * Math.sin(t0 + dt * k)], Math.abs(dt) * (rx + ry) / 2);
    };
    for (const [, c, args] of d.matchAll(/([MLHVQTCAaZz])([^MLHVQTCAaZz]*)/g)) {
      const v = (args.match(/-?[\d.]+(?:e-?\d+)?/g) || []).map(Number);
      if (c === "M" || c === "L") for (let i = 0; i < v.length; i += 2) { line(v[i], v[i + 1]); if (c === "M" && first) { sx = cx; sy = cy; first = false; } }
      else if (c === "H") v.forEach((X) => line(X, cy)); else if (c === "V") v.forEach((Y) => line(cx, Y));
      else if (c === "Q" || c === "T") { const st = c === "Q" ? 4 : 2; for (let i = 0; i < v.length; i += st) { const x0 = cx, y0 = cy, [X, Y] = v.slice(i + st - 2, i + st); if (c === "Q") { qx = v[i]; qy = v[i + 1]; } else { qx = 2 * cx - qx; qy = 2 * cy - qy; } const ax = qx, ay = qy; curve((k) => [(1 - k) ** 2 * x0 + 2 * k * (1 - k) * ax + k * k * X, (1 - k) ** 2 * y0 + 2 * k * (1 - k) * ay + k * k * Y], Math.hypot(ax - x0, ay - y0) + Math.hypot(X - ax, Y - ay)); } }
      else if (c === "C") for (let i = 0; i < v.length; i += 6) { const x0 = cx, y0 = cy, [a1, b1, a2, b2, X, Y] = v.slice(i, i + 6); curve((k) => { const m = 1 - k; return [m ** 3 * x0 + 3 * m * m * k * a1 + 3 * m * k * k * a2 + k ** 3 * X, m ** 3 * y0 + 3 * m * m * k * b1 + 3 * m * k * k * b2 + k ** 3 * Y]; }, Math.hypot(a1 - x0, b1 - y0) + Math.hypot(a2 - a1, b2 - b1) + Math.hypot(X - a2, Y - b2)); }
      else if (c === "A" || c === "a") for (let i = 0; i < v.length; i += 7) arc(v[i], v[i + 1], v[i + 3], v[i + 4], v[i + 5] + (c === "a" ? cx : 0), v[i + 6] + (c === "a" ? cy : 0));
      else if (Math.hypot(cx - sx, cy - sy) > 0.5) line(sx, sy);
    }
    if (flatC.size < 4000) flatC.set(d, o); return o;
  };
  const pts = (d, j) => {  // 길이를 따라 점을 찍고 느린 물결로 흔듦
    const F = flat(d), D = [0]; for (let i = 1; i < F.length; i++) D.push(D[i - 1] + Math.hypot(F[i][0] - F[i - 1][0], F[i][1] - F[i - 1][1]));
    const L = D[D.length - 1], n = Math.max(6, Math.round(L / 7)), o = [], z = /z\s*$/i.test(d), q = [rnd() * 6, rnd() * 6, rnd() * 6, rnd() * 6]; let e = 1;
    for (let i = 0; i <= n; i++) { const l = L * i / n; while (e < F.length - 1 && D[e] < l) e++; const g = D[e] - D[e - 1] || 1, k = Math.min(1, Math.max(0, (l - D[e - 1]) / g)), X = F[e - 1][0] + (F[e][0] - F[e - 1][0]) * k, Y = F[e - 1][1] + (F[e][1] - F[e - 1][1]) * k, f = z ? Math.min(1, i / 4, (n - i) / 4) : 1; o.push([X + f * j * (Math.sin(l / 21 + q[0]) + 0.5 * Math.sin(l / 8 + q[1])), Y + f * j * (Math.sin(l / 24 + q[2]) + 0.5 * Math.sin(l / 9 + q[3]))]); }
    return o;
  };
  const trace = (x, o, z) => { x.beginPath(); o.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); if (z) x.closePath(); };
  const P = (x, d, { f, s = INK, w = 5, j = 1.5, tex = 1 } = {}) => {  // 채우기 + 크레용 결 + 두 번 그은 선
    x.lineCap = x.lineJoin = "round";
    for (const u of d.match(/M[^M]+/g)) {
      const z = /z\s*$/i.test(u.trim()), o = pts(u.trim(), j);
      if (f) {
        trace(x, o, true); x.fillStyle = f; x.fill();
        if (tex) { const X = o.map((p) => p[0]), Y = o.map((p) => p[1]), a = Math.min(...X), b = Math.min(...Y), W = Math.max(...X) - a, H = Math.max(...Y) - b; x.save(); x.clip(); x.lineWidth = 2.2; const n = Math.min(420, W * H / 130 * tex), A1 = new Path2D(), A2 = new Path2D(); for (let i = 0; i < n; i++) { const px = a + rnd() * W, py = b + rnd() * H, q = 6 + rnd() * 16, T = rnd() < 0.62 ? A1 : A2; T.moveTo(px, py); T.lineTo(px + q, py - q * 0.8); } x.strokeStyle = "rgba(255,255,255,.3)"; x.stroke(A1); x.strokeStyle = "rgba(91,70,64,.06)"; x.stroke(A2); x.restore(); }
      }
      if (s) { x.strokeStyle = s; x.lineWidth = w; trace(x, o, z); x.stroke(); x.globalAlpha *= 0.4; x.lineWidth = w * 0.5; trace(x, pts(u.trim(), j * 1.9), z); x.stroke(); x.globalAlpha /= 0.4; }
    }
  };
  const puff = (x, C, f = "#fff", w = 5, extra) => {  // 몽실몽실한 덩어리: 원 여러 개를 하나로 합친 모양
    const D = C.map(([a, b, r]) => EL(a, b, r)); if (w) for (const d of D) P(x, d, { f: INK, s: INK, w, tex: 0, j: 1 }); if (extra) extra(true); for (const [a, b, r] of C) { x.fillStyle = f; trace(x, pts(EL(a, b, r - w * 0.35), 0.8), true); x.fill(); } if (extra) extra(false);
  };
  const ink = (x, s, a, y) => {  // 가는 한글 손글씨만 살짝 두껍게
    x.fillText(s, a, y); const px = parseFloat((x.font.match(/([\d.]+)px/) || [])[1]) || 0; if (LANG !== "ko" || px < 34) return;
    x.save(); x.strokeStyle = x.fillStyle; x.lineWidth = Math.min(1.8, px * 0.028); x.lineJoin = "round"; x.strokeText(s, a, y); x.restore();
  };
  const fit = (x, s, w, size, weight = 700, min = 20) => { size *= K; do { x.font = `${WT} ${size}px ${FF}`; } while (x.measureText(s).width > w && (size -= 1) >= min); let o = s; while (x.measureText(o).width > w && o.length > 2) o = o.slice(0, -2) + "…"; return o; };
  const wrap = (x, str, w) => {  // 띄어쓰기 단위, 긴 덩어리(일본어·중국어·태국어)는 글자 단위
    const out = []; for (const para of str.split("\n")) { let line = "";
      for (const tok of para.split(/(\s+)/)) { if (x.measureText(line + tok).width <= w) { line += tok; continue; } if (line.trim() && x.measureText(tok).width <= w) { out.push(line.trim()); line = tok.trimStart(); continue; }
        for (const ch of (window.Intl && Intl.Segmenter ? [...new Intl.Segmenter(LANG).segment(tok)].map((q) => q.segment) : [...tok])) { if (x.measureText(line + ch).width > w && line) { out.push(line.trim()); line = ""; } line += ch; } }
      if (line.trim()) out.push(line.trim()); } return out;
  };
  const photo = (x, im, a, b, w, h) => {
    P(x, RR(a - 14, b - 14, w + 28, h + 28, 30), { f: "#fff", w: 6, j: 1.8, tex: 0 }); x.save(); trace(x, pts(RR(a, b, w, h, 22), 1.6), true); x.clip(); x.fillStyle = "#39437f"; x.fillRect(a, b, w, h);
    if (im) { const k = Math.max(w / im.width, h / im.height); x.drawImage(im, a + (w - im.width * k) / 2, b, im.width * k, im.height * k); } x.restore(); P(x, RR(a, b, w, h, 22), { w: 4, j: 1.6 });
  };
  const pill = (x, str, a, b, w, h, size, f = YEL, col = INK) => { P(x, RR(a, b, w, h, h / 2 - 2), { f, w: 5, j: 1.5, tex: 0.7 }); x.fillStyle = col; x.textAlign = "center"; x.textBaseline = "middle"; ink(x, fit(x, str, w - 44, size), a + w / 2, b + h / 2 + 2); x.textBaseline = "alphabetic"; };
  const text = (x, s, a, y, w, size, col = INK, al = "center", halo = "#fff") => { x.textAlign = al; const o = fit(x, s, w, size); if (halo) { x.lineJoin = "round"; x.strokeStyle = halo; x.lineWidth = Math.max(7, size * 0.17); x.strokeText(o, a, y); } x.fillStyle = col; ink(x, o, a, y); return x.measureText(o).width; };
  const toPng = (c) => { const b = atob(c.toDataURL("image/png").split(",")[1]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Blob([u], { type: "image/png" }); };
  const MINT = "#8fcfb8", ORG = "#f6a868", GREY = "#8a6f66";
  const paperBg = (x, W, H, seed) => {
    sd = seed * 97 + 13; const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#bfe6da"); g.addColorStop(0.5, "#e3f1df"); g.addColorStop(1, "#fff1cf"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.lineWidth = 3; for (let i = 0; i < W * H / 900; i++) { const a = rnd() * W, b = rnd() * H, q = 10 + rnd() * 26; x.strokeStyle = `rgba(255,255,255,${0.06 + rnd() * 0.15})`; x.beginPath(); x.moveTo(a, b); x.lineTo(a + q, b - q * 0.55); x.stroke(); }
  };
  // 📓 스프링 노트 한 장
  const note = (x, a, b, w, h) => {
    P(x, RR(a + 12, b + 14, w, h, 34), { f: "rgba(91,70,64,.16)", s: null, tex: 0 }); P(x, RR(a, b, w, h, 34), { f: "#fffdf4", w: 6, j: 1.8, tex: 0.12 });
    x.save(); x.beginPath(); x.rect(a + 8, b + 60, w - 16, h - 70); x.clip(); x.strokeStyle = "rgba(143,207,184,.38)"; x.lineWidth = 2.5; for (let y = b + 104; y < b + h - 14; y += 46) { trace(x, pts(`M${a + 22},${y}H${a + w - 22}`, 0.8)); x.stroke(); } x.restore();
    const n = Math.floor((w - 90) / 78), s = (w - (n - 1) * 78) / 2; for (let i = 0; i < n; i++) { const cx = a + s + i * 78; P(x, EL(cx, b + 34, 11), { f: "#dcefe6", w: 4, tex: 0 }); P(x, `M${cx},${b + 34}C${cx - 22},${b + 6} ${cx - 12},${b - 32} ${cx + 4},${b - 26}C${cx + 18},${b - 20} ${cx + 12},${b + 12} ${cx},${b + 34}`, { w: 6, s: "#8a7a72" }); }
  };
  const tape = (x, cx, cy, w, rot, f) => { x.save(); x.translate(cx, cy); x.rotate(rot * Math.PI / 180); x.globalAlpha = 0.86; P(x, `M${-w / 2},-19L${w / 2},-19L${w / 2 - 8},-6L${w / 2},6L${w / 2 - 6},19L${-w / 2},19L${-w / 2 + 8},6L${-w / 2},-6Z`, { f, w: 3, tex: 1 }); x.restore(); };
  const LOW = { sono: 1 };  // 얼굴이 사진 아래쪽에 있는 멤버: 위 대신 아래에 맞춰 자름 (턱 잘림 방지)
  const pola = (x, im, cx, cy, w, h, rot, cap, low = 0) => {  // 폴라로이드 + 아래 글자
    x.save(); x.translate(cx, cy); x.rotate(rot * Math.PI / 180); const a = -w / 2, b = -h / 2; P(x, RR(a + 8, b + 10, w, h, 14), { f: "rgba(91,70,64,.18)", s: null, tex: 0 }); P(x, RR(a, b, w, h, 14), { f: "#fff", w: 5, tex: 0 });
    const pw = w - 44, ph = h - 116; x.save(); trace(x, pts(RR(a + 22, b + 22, pw, ph, 10), 1.2), true); x.clip(); x.fillStyle = "#39437f"; x.fillRect(a + 22, b + 22, pw, ph); if (im) { const k = Math.max(pw / im.width, ph / im.height); x.drawImage(im, a + 22 + (pw - im.width * k) / 2, b + 22 - (im.height * k - ph) * low, im.width * k, im.height * k); } x.restore(); P(x, RR(a + 22, b + 22, pw, ph, 10), { w: 4, j: 1.2 });
    x.fillStyle = INK; x.textAlign = "center"; x.textBaseline = "middle"; ink(x, fit(x, cap, w - 40, 46), 0, b + h - 46); x.textBaseline = "alphabetic"; tape(x, 0, b + 2, 128, -3, "#f9d777"); x.restore();
  };
  const stamp = (x, cx, cy, s, str) => { x.save(); x.translate(cx, cy); x.rotate(-0.21); x.scale(s, s); x.globalAlpha = 0.9; P(x, HEART(0, 0, 6.6), { s: "#d8433f", w: 9, j: 2 }); P(x, HEART(0, -1, 5.4), { s: "#d8433f", w: 4, j: 1.6 }); x.fillStyle = "#d8433f"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(fit(x, str, 92, 44), 0, -12); x.restore(); x.textBaseline = "alphabetic"; };
  // ✋ 얼레벌레 선서하는 사람 (얼굴 없음) — (cx, by) = 발밑, 높이 약 200
  const swear = (x, cx, by, s) => {
    x.save(); x.translate(cx, by); x.scale(s, s); const o = { w: 5.5, j: 3.4 };
    P(x, "M-46,0C-52,-44 -44,-84 -20,-92C4,-98 30,-92 42,-72C54,-50 50,-20 50,0Z", { f: "#9cc3ea", ...o });  // 몸
    P(x, "M-34,-78C-62,-96 -76,-126 -74,-158L-54,-160C-54,-132 -40,-108 -18,-94Z", { f: "#9cc3ea", ...o });  // 번쩍 든 팔
    P(x, "M-78,-156C-90,-174 -88,-186 -82,-186C-78,-186 -76,-176 -75,-172C-78,-190 -76,-202 -70,-202C-64,-202 -65,-188 -64,-174C-62,-190 -58,-200 -53,-197C-48,-194 -53,-180 -54,-170C-50,-178 -44,-184 -41,-179C-38,-174 -46,-160 -54,-154Z", { f: "#ffe3cf", w: 4.5, j: 1.8 });  // 손
    P(x, EL(16, -126, 34, 36), { f: "#ffe3cf", ...o });  // 얼굴 자리는 비워 둠
    P(x, "M-20,-128C-34,-176 6,-186 22,-172C46,-180 64,-150 50,-120C46,-140 34,-150 16,-148C2,-148 -12,-142 -20,-128Z", { f: "#7b655d", ...o });  // 머리
    x.save(); x.translate(48, -44); x.rotate(0.2); P(x, RR(-24, -30, 50, 62, 4), { f: "#fff", w: 4.5, j: 2.4, tex: 0 }); for (const y of [-14, 0, 14]) P(x, `M-13,${y}H${y ? 14 : 9}`, { w: 3, j: 2, s: "#b7a9a0" }); x.restore();
    P(x, "M20,-62C32,-50 34,-44 30,-34", { w: 5, j: 2 }); for (const [a, b, c, d] of [[64, -150, 82, -160], [66, -132, 86, -132], [62, -168, 74, -186]]) P(x, `M${a},${b}L${c},${d}`, { s: "#d8433f", w: 5 });  // 외치는 선
    x.restore();
  };
  const cloud = (x, str, a, b, w, h) => { P(x, RR(a, b, w, h, h / 2 - 2), { f: "#fff", w: 4.5, j: 2.2, tex: 0 }); P(x, `M${a + w - 3},${b + h / 2 - 12}L${a + w + 28},${b + h / 2 + 3}L${a + w - 3},${b + h / 2 + 13}`, { f: "#fff", w: 4.5, j: 0.8, tex: 0 }); x.fillStyle = "#fff"; x.fillRect(a + w - 12, b + h / 2 - 9, 14, 20); x.fillStyle = INK; x.textAlign = "center"; x.textBaseline = "middle"; ink(x, fit(x, str, w - 48, 33), a + w / 2, b + h / 2 + 2); x.textBaseline = "alphabetic"; };
  const items = (r) => r.v.map((i) => (i === "x" ? r.x : pick(V[i])));
  const row = (x, str, a, y, w, h, i) => {
    P(x, RR(a, y, w, h, 24), { f: ["#e3f4ec", "#fdf0cf", "#fbe3e8"][i], w: 4, j: 1.4, tex: 0.4 }); P(x, RR(a + 26, y + h / 2 - 24, 48, 48, 12), { f: "#fff", w: 4.5, tex: 0 }); P(x, `M${a + 36},${y + h / 2}L${a + 48},${y + h / 2 + 14}L${a + 78},${y + h / 2 - 26}`, { s: "#d8433f", w: 8, j: 1 });
    x.textAlign = "left"; x.textBaseline = "middle"; x.fillStyle = INK; ink(x, fit(x, str, w - 130, 48), a + 104, y + h / 2 + 3); x.textBaseline = "alphabetic";
  };
  const DATE = (d) => d.split("-").map(Number).join(". ");
  const draw = async (r) => {
    const W = 1080, H = 1350, [c, x] = canvas(W, H), m = M[r.m], im = await load(`img/santa/${m[0]}.webp`), it = items(r), who = t("who", { n: r.n });
    await fonts(it.join("") + who + r.n + mname(m) + ["head", "wit", "line", "sign", "stamp", "oath", "cta", "fan"].map((k) => t(k)).join("") + "0123456789. a2osoul-tracker.com"); paperBg(x, W, H, r.m * 31 + 7); note(x, 44, 52, W - 88, 1150);
    text(x, t("head"), W / 2, 196, W - 220, 82, INK, "center", null); P(x, `M${W / 2 - 250},222Q${W / 2},236 ${W / 2 + 250},220`, { s: "#f3b94a", w: 9 });
    pola(x, im, 296, 478, 372, 456, -4, mname(m), LOW[m[0]]); pill(x, t("wit"), 96, 266, t("wit").length > 8 ? 208 : 132, 54, 30, PINK);
    x.fillStyle = "#c2453f"; x.textAlign = "center"; x.textBaseline = "middle"; ink(x, fit(x, who, 440, 50), 752, 322); let fs = 46 * K, L; const s0 = t("line"); do { x.font = `${WT} ${fs}px ${FF}`; L = wrap(x, s0, 430); } while (L.length > 2 && (fs -= 1) > 24); x.fillStyle = INK; L.forEach((q, i) => ink(x, q, 752, 408 + i * fs * 1.3));
    x.fillStyle = GREY; x.font = `${WT} ${34 * K}px ${FF}`; x.fillText(DATE(r.d), 752, 560); x.textAlign = "left"; const sg = fit(x, t("sign"), 120, 32); x.fillText(sg, 560, 640); const sx = 560 + x.measureText(sg).width + 18; x.fillStyle = INK; x.textAlign = "center"; ink(x, fit(x, r.n, 846 - sx, 50), (sx + 850) / 2, 634); P(x, `M${sx},670H940`, { w: 4 }); x.textBaseline = "alphabetic";
    stamp(x, 916, 596, 0.86, t("stamp"));
    it.forEach((q, i) => row(x, q, 92, 736 + i * 108, W - 184, 94, i));
    cloud(x, t("oath"), 100, 1092, 690, 72); swear(x, 906, 1196, 0.72); pill(x, `${t("cta")}  a2osoul-tracker.com`, 72, 1228, W - 144, 70, 34, LAV, "#fff"); text(x, t("fan"), W / 2, 1332, W - 160, 21, INK, "center", null); return c;
  };
  const wide = async (r) => {  // 링크 미리보기 (이름·직접 쓴 글 안 넣음)
    const W = 1200, H = 630, [c, x] = canvas(W, H), m = M[r.m]; paperBg(x, W, H, r.m * 31 + 7); note(x, 40, 50, W - 80, H - 90); pola(x, await load(`img/santa/${m[0]}.webp`), 262, 322, 330, 410, -4, mname(m), LOW[m[0]]); text(x, t("head"), 740, 190, 520, 70, INK, "center", null); r.v.filter((i) => i !== "x").slice(0, 3).forEach((i, k) => row(x, pick(V[i]), 470, 226 + k * 92, 640, 78, k)); stamp(x, 1066, 146, 0.72, t("stamp")); text(x, "a2osoul-tracker.com · " + t("fan"), W / 2, 612, W - 120, 21, INK, "center", null); return c;
  };
  setFont(); window.__pr = { draw, wide, canvas, paperBg, note, pola, row, stamp, text, pill, fonts, load, M };

  // ---- 화면
  const app = $("app"), show = (...n) => { app.replaceChildren(...n.filter((x) => x != null)); scrollTo(0, 0); };
  const ok = (r) => r && M[r.m] && Array.isArray(r.v) && r.v.length === 3 && r.v.every((i) => (i === "x" ? r.x : V[i]));
  let cur = null; try { cur = JSON.parse(ls.get("pr27") || "null"); } catch (_) { cur = null; } if (!ok(cur)) cur = null;
  let nm = (cur && cur.n) || "", at = "home", who = cur ? cur.m : null, sel3 = cur ? [...cur.v] : [], own = (cur && cur.x) || "", keep = null;
  const MAXL = () => (["ko", "ja", "zh"].includes(LANG) ? 18 : 28);
  const hero = () => { const [c, x] = canvas(700, 420); c.className = "hero"; c.setAttribute("aria-hidden", "true"); sd = 4242; x.save(); x.translate(350, 214); x.rotate(-0.05); note(x, -210, -160, 420, 350); x.restore(); [0, 1, 2].forEach((i) => { const y = 166 + i * 68; P(x, RR(196, y, 44, 44, 11), { f: ["#e3f4ec", "#fdf0cf", "#fbe3e8"][i], w: 5 }); if (i < 2) P(x, `M205,${y + 20}L217,${y + 34}L248,${y - 6}`, { s: "#d8433f", w: 9 }); P(x, `M264,${y + 24}H${[470, 430, 390][i]}`, { w: 7, s: "#b7a9a0" }); }); stamp(x, 520, 316, 0.8, t("stamp")); x.save(); x.translate(590, 170); x.rotate(0.5); P(x, "M-15,-110H15V70L0,104L-15,70Z", { f: "#f9d777", w: 5 }); P(x, "M-15,-110H15V-78H-15Z", { f: PINK, w: 5 }); P(x, "M-7,88L0,104L7,88Z", { f: INK, w: 3 }); x.restore(); return c; };
  const home = () => {
    at = "home"; const er = el("p", { class: "need", id: "nmErr", role: "alert" }), inp = el("input", { id: "nm", "aria-required": "true", "aria-describedby": "nmErr", maxlength: "14", autocomplete: "off", placeholder: t("ph") }); inp.value = nm; inp.oninput = () => { nm = inp.value; er.textContent = ""; };
    const f = SOON() ? el("p", { class: "sub" }, t("soon")) : el("form", {}, el("label", { for: "nm" }, t("name")), inp, er, el("button", { class: "pri" }, t("start")));
    f.onsubmit = (e) => { e.preventDefault(); nm = inp.value.trim().slice(0, 14); if (!nm) { er.textContent = t("need"); inp.focus(); return; } if (!OPEN()) return closed(); ev("act:pr.start"); faces(); };
    show(hero(), el("h1", {}, t("title")), el("p", { class: "sub" }, t("sub")), f, el("p", { class: "foot" }, t("until")), el("p", { class: "foot", style: "margin-top:4px" }, t("foot")));
  };
  const closed = () => { at = "closed"; show(hero(), el("h1", {}, t("end")), el("p", { class: "sub" }, t("endsub")), el("a", { class: "btn pri", href: "./" }, t("home"))); };
  const faces = (only) => { at = "faces"; show(only ? null : el("p", { class: "n" }, "1 / 2"), el("h2", { class: "q" }, t("q0")), el("div", { class: "faces" }, ...M.map((m, i) => el("button", { type: "button", onclick: () => { who = i; only ? done() : choose(); } }, el("img", { src: `img/santa/${m[0]}.webp`, alt: "", width: "80", height: "80", ...(LOW[m[0]] ? { style: "object-position:50% 88%" } : {}) }), el("span", { style: "display:block;white-space:nowrap" }, m[1]), LANG === "ko" ? el("span", { style: "display:block" }, m[2]) : null)))); };
  const choose = (only) => {
    at = "choose"; const go = el("button", { type: "button", class: "pri" }), inp = el("input", { class: "own", maxlength: String(MAXL()), autocomplete: "off", placeholder: t("own"), "aria-label": t("own") }); inp.value = own; let bs = [];
    const upd = () => { bs.forEach((b, i) => b.setAttribute("aria-pressed", String(sel3.includes(i)))); go.textContent = t("go", { k: sel3.length }); go.disabled = sel3.length !== 3; };
    const add = (i) => { if (sel3.includes(i)) sel3 = sel3.filter((q) => q !== i); else { if (sel3.length >= 3) { const d = sel3.shift(); if (d === "x") { own = ""; inp.value = ""; } } sel3.push(i); } upd(); };  // 네 번째를 누르면 처음 고른 것이 빠짐
    bs = V.map((o, i) => el("button", { type: "button", onclick: () => add(i) }, el("span", {}, pick(o))));
    inp.oninput = () => { own = inp.value.trim().slice(0, 28); if (!!own !== sel3.includes("x")) { const w = own; add("x"); if (w) own = w; } };
    go.onclick = () => { if (sel3.length === 3) done(); };
    show(only ? null : el("p", { class: "n" }, "2 / 2"), el("h2", { class: "q" }, t("q1")), inp, el("div", { class: "list" }, ...bs), el("div", { class: "go" }, go)); upd();
  };
  const done = () => {
    if (!OPEN()) return closed(); cur = { d: today, n: nm, m: who, v: [...sel3], x: sel3.includes("x") ? own : "" }; ls.set("pr27", JSON.stringify(cur)); ev("act:pr.done"); ev("act:pr.m_" + M[who][0]); cur.v.forEach((i) => ev("act:pr.v_" + i)); result();
  };
  const result = async () => {
    at = "result"; const r = cur, m = M[r.m], L0 = LANG, c = await draw(r); if (at !== "result" || LANG !== L0 || r !== cur) return; keep = null;
    const blob = toPng(c), files = [new File([blob], `a2osoul-promise-${m[0]}.png`, { type: "image/png" })], TAGS = "#A2OSOUL #A2O_SOUL #에이투오소울 #에투소", msg = el("p", { class: "tip msg", role: "status" });
    const txt = "📝 " + t("text", { m: mname(m) }), txt2 = items(r).map((q) => "✅ " + q).join("\n");
    const link = () => (keep ||= wide(r).then((w) => fetch("https://push.a2osoul-tracker.com/share", { method: "POST", headers: { "Content-Type": "application/json", "X-Device": (ls.get("dev") || "x").replace(/"/g, "") }, body: JSON.stringify({ image: w.toDataURL("image/jpeg", 0.86), title: txt, url: URL_ }) })).then((q) => (q.ok ? q.json() : {})).then((j) => j.url || URL_).catch(() => URL_));
    const save = async () => { ev("act:share.pr"); if (PHONE && navigator.canShare && navigator.canShare({ files })) { try { await navigator.share({ files }); return; } catch (e) { if (e.name === "AbortError") return; } } el("a", { href: URL.createObjectURL(blob), download: files[0].name }).click(); };
    const tweet = async () => {
      ev("act:share.pr_x");
      if (PHONE && navigator.canShare && navigator.canShare({ files })) { const body = `${txt}\n${txt2}\n\n${TAGS}\n${URL_}`; try { navigator.clipboard.writeText(body).catch(() => {}); } catch (_) { /* 무시 */ } msg.textContent = t("xhint"); try { await navigator.share({ files, text: body }); return; } catch (e) { if (e.name === "AbortError") return; } }
      const w = window.open("", "_blank"), go = "https://x.com/intent/tweet?text=" + encodeURIComponent(`${txt}\n${txt2}\n\n${TAGS}`) + "&url=" + encodeURIComponent(await link()); if (w) w.location.href = go; else location.href = go;
    };
    const copy = async () => { ev("act:share.pr_link"); try { await navigator.clipboard.writeText(URL_); msg.textContent = t("copied"); } catch (_) { msg.textContent = URL_; } };
    const appOk = !NATIVE && PHONE && !(/android/i.test(UA) && LANG === "zh");
    show(el("img", { class: "cardimg", src: URL.createObjectURL(blob), width: "1080", height: "1350", alt: `${t("who", { n: r.n })}: ${items(r).join(", ")}. ${t("wit")} ${mname(m)}` }), el("p", { class: "tip" }, PHONE ? t("hold") : ""),
      el("div", { class: "act" }, el("button", { type: "button", class: "pri", style: "margin:0", onclick: tweet }, t("x")), el("button", { type: "button", class: "sec", onclick: save }, t("save")), el("button", { type: "button", class: "ghost", onclick: copy }, t("copy"))), msg,
      OPEN() ? el("div", { class: "again act" }, el("button", { type: "button", class: "sec", onclick: () => choose(true) }, t("redo")), el("button", { type: "button", class: "sec", onclick: () => faces(true) }, t("redo2"))) : null,
      appOk ? el("div", { class: "appbox" }, el("img", { src: "icons/icon-192.png", alt: "" }), el("div", {}, t("app")), el("a", { class: "btn", href: "app", onclick: () => ev("act:pr.app") }, t("get"))) : null, el("p", { class: "foot" }, t("foot")));
  };
  const render = () => { document.documentElement.lang = LANG; document.title = `${t("title")} · ON:SOUL`; if (at === "faces") return faces(!!cur); if (at === "choose") return choose(!!cur); if (cur && !SOON()) result(); else if (!OPEN()) closed(); else home(); };
  const sel = $("lang"); LS.forEach((l) => sel.append(el("option", { value: l }, NAMES[l]))); sel.value = LANG; sel.onchange = () => { LANG = sel.value; setFont(); ls.set("lang", LANG); render(); };
  render();
})();
