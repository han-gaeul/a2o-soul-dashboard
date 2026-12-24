// SANTA_V1 (12/24) 🎅 올해 내 산타는 누구? — 문구는 [ko,en,ja,zh,es,id,th,pt,fil,vi] 순서
(() => {
  const LS = ["ko","en","ja","zh","es","id","th","pt","fil","vi"];
  const T = {
    title: ["올해 내 산타는 누구?","Who's your Santa this year?","今年の私のサンタは誰？","今年我的圣诞老人是谁？","¿Quién es tu Santa este año?","Siapa Santa-mu tahun ini?","ปีนี้ใครเป็นซานต้าของคุณ?","Quem é o seu Papai Noel este ano?","Sino ang Santa mo ngayong taon?","Santa năm nay của bạn là ai?"],
    sub: ["질문 3개에 답하면 A2O SOUL 산타가 찾아와요","Answer 3 questions and an A2O SOUL Santa will visit you","3つの質問に答えると、A2O SOULのサンタがやってきます","回答 3 个问题，A2O SOUL 圣诞老人就会来找你","Responde 3 preguntas y te visitará un Santa de A2O SOUL","Jawab 3 pertanyaan dan Santa A2O SOUL akan datang","ตอบ 3 คำถาม แล้วซานต้า A2O SOUL จะมาหาคุณ","Responda 3 perguntas e receba a visita de um Papai Noel do A2O SOUL","Sagutin ang 3 tanong at bibisitahin ka ng A2O SOUL Santa","Trả lời 3 câu hỏi, Santa A2O SOUL sẽ đến thăm bạn"],
    name: ["카드에 넣을 이름","Name for your card","カードに入れる名前","写在卡片上的名字","Nombre para tu tarjeta","Nama untuk kartumu","ชื่อที่จะใส่ในการ์ด","Nome para o seu cartão","Pangalan para sa card mo","Tên ghi trên thiệp"],
    ph: ["닉네임","Nickname","ニックネーム","昵称","Apodo","Nama panggilan","ชื่อเล่น","Apelido","Palayaw","Biệt danh"],
    need: ["닉네임을 써 주세요","Please enter a nickname","ニックネームを入力してください","请填写昵称","Escribe un apodo","Isi nama panggilanmu dulu","กรุณาใส่ชื่อเล่น","Escreva um apelido","Ilagay ang palayaw mo","Hãy nhập biệt danh"],
    until: ["12/25 23:59까지만 만날 수 있어요 (한국 시간)","Only until Dec 25, 23:59 KST","12/25 23:59（韓国時間）までの限定です","仅限 12/25 23:59 前（韩国时间）","Solo hasta el 25 de diciembre, 23:59 KST","Hanya sampai 25 Des, 23:59 KST","ถึง 25 ธ.ค. 23:59 น. (เวลาเกาหลี) เท่านั้น","Só até 25/12, 23:59 KST","Hanggang Dis 25, 23:59 KST lang","Chỉ đến 23:59 ngày 25/12 (giờ Hàn Quốc)"],
    last: ["산타는 오늘까지만 와요. 카드를 저장해 두세요!","Santa visits end today. Save your card!","サンタが来るのは今日まで。カードを保存してね！","圣诞老人今天就要走啦，记得保存卡片！","Hoy es el último día. ¡Guarda tu tarjeta!","Hari ini hari terakhir. Simpan kartumu!","วันนี้วันสุดท้ายแล้ว อย่าลืมบันทึกการ์ด!","Hoje é o último dia. Salve seu cartão!","Huling araw na ngayon. I-save ang card mo!","Hôm nay là ngày cuối. Hãy lưu thiệp nhé!"],
    end: ["2026 산타는 집으로 돌아갔어요","The 2026 Santas have gone home","2026年のサンタは帰りました","2026 圣诞老人已经回家了","Los Santas de 2026 ya volvieron a casa","Santa 2026 sudah pulang","ซานต้า 2026 กลับบ้านแล้ว","Os Papais Noéis de 2026 já foram para casa","Umuwi na ang mga 2026 Santa","Santa 2026 đã về nhà"],
    endsub: ["크리스마스 한정 놀이였어요. 함께해 주셔서 고마워요!","This was a Christmas-only game. Thanks for playing!","クリスマス限定のお遊びでした。ありがとうございました！","这是圣诞限定小游戏，谢谢参与！","Era un juego solo de Navidad. ¡Gracias por jugar!","Ini permainan khusus Natal. Terima kasih sudah ikut!","เป็นเกมเฉพาะคริสต์มาส ขอบคุณที่ร่วมสนุก!","Era uma brincadeira só de Natal. Obrigado por jogar!","Pang-Pasko lang ang larong ito. Salamat sa paglalaro!","Đây là trò chơi chỉ có dịp Giáng sinh. Cảm ơn bạn đã chơi!"],
    q0x: ["크리스마스 밤, 뭐 하고 있어요?","It's Christmas night. What are you up to?","クリスマスの夜、何をしていますか？","圣诞之夜，你在做什么？","Es la noche de Navidad. ¿Qué estás haciendo?","Malam 25 Desember, kamu sedang apa?","คืนวันคริสต์มาส คุณกำลังทำอะไร?","É noite de Natal. O que você está fazendo?","Gabi ng Pasko, ano ang ginagawa mo?","Tối Giáng sinh 25/12, bạn đang làm gì?"],
    start: ["산타 만나러 가기","Meet my Santa","サンタに会いに行く","去见圣诞老人","Conocer a mi Santa","Temui Santa-ku","ไปพบซานต้า","Conhecer meu Papai Noel","Kilalanin ang Santa ko","Gặp Santa của tôi"],
    q0: ["이브 밤, 뭐 하고 있어요?","It's Christmas Eve. What are you up to?","イブの夜、何をしていますか？","平安夜，你在做什么？","Es Nochebuena. ¿Qué estás haciendo?","Malam Natal, kamu sedang apa?","คืนคริสต์มาสอีฟ คุณกำลังทำอะไร?","É véspera de Natal. O que você está fazendo?","Bisperas ng Pasko, ano ang ginagawa mo?","Đêm Giáng sinh, bạn đang làm gì?"],
    q1: ["산타는 어떻게 들어올까요?","How will your Santa arrive?","サンタはどうやって来る？","圣诞老人会怎么来？","¿Cómo llegará tu Santa?","Bagaimana Santa-mu datang?","ซานต้าจะมาแบบไหน?","Como o Papai Noel vai chegar?","Paano darating ang Santa mo?","Santa sẽ đến bằng cách nào?"],
    q2: ["산타에게 어떤 간식을 줄까요?","What snack will you leave for Santa?","サンタにあげるおやつは？","要给圣诞老人准备什么零食？","¿Qué le dejarás de comer a Santa?","Camilan apa untuk Santa?","จะให้ขนมอะไรกับซานต้า?","Que lanche você vai deixar para ele?","Anong meryenda ang ibibigay mo kay Santa?","Bạn sẽ mời Santa món gì?"],
    wait: ["산타가 오고 있어요…","Your Santa is on the way…","サンタが向かっています…","圣诞老人正在赶来…","Tu Santa está en camino…","Santa sedang dalam perjalanan…","ซานต้ากำลังมา…","Seu Papai Noel está a caminho…","Papunta na ang Santa mo…","Santa đang đến…"],
    of: ["{n}님의 2026 산타","{n}'s 2026 Santa","{n}さんの2026サンタ","{n} 的 2026 圣诞老人","El Santa 2026 de {n}","Santa 2026 untuk {n}","ซานต้า 2026 ของ {n}","Papai Noel 2026 de {n}","2026 Santa ni {n}","Santa 2026 của {n}"],
    my: ["나의 2026 산타","My 2026 Santa","私の2026サンタ","我的 2026 圣诞老人","Mi Santa 2026","Santa 2026-ku","ซานต้า 2026 ของฉัน","Meu Papai Noel 2026","Ang 2026 Santa ko","Santa 2026 của tôi"],
    forn: ["{n}!","{n}!","{n}！","{n}！","¡{n}!","{n}!","{n}!","{n}!","{n}!","{n}!"],
    forme: ["선물 받아!","Here, this is for you!","はい、プレゼント！","给，你的礼物！","¡Toma, tu regalo!","Nih, hadiahmu!","เอ้า ของขวัญ!","Toma, seu presente!","Ito, regalo mo!","Quà của bạn nè!"],
    fan: ["팬이 만든 놀이 카드예요 · 멤버가 실제로 한 말이 아니에요","Fan-made game card · not a real quote from the member","ファンが作ったお遊びカードです・メンバー本人の言葉ではありません","粉丝自制游戏卡片 · 并非成员本人发言","Tarjeta de juego hecha por fans · no es una frase real del miembro","Kartu permainan buatan fans · bukan ucapan asli member","การ์ดเกมที่แฟนคลับทำ · ไม่ใช่คำพูดจริงของเมมเบอร์","Cartão de brincadeira feito por fã · não é uma fala real do membro","Fan-made na game card · hindi totoong sinabi ng member","Thiệp trò chơi do fan làm · không phải lời nói thật của thành viên"],
    was: ["그날 밤 나는","That night I was","その夜の私は","那晚的我","Esa noche yo","Malam itu aku","คืนนั้นฉัน","Naquela noite eu","Nang gabing iyon ako","Đêm đó tôi"],
    how: ["등장 방법","Arrived by","登場方法","登场方式","Cómo llegó","Cara datang","วิธีมา","Como chegou","Paano dumating","Cách xuất hiện"],
    ate: ["먹고 간 간식","Snack eaten","食べたおやつ","吃掉的零食","Lo que comió","Camilan","ขนมที่กิน","Lanche","Kinaing meryenda","Món đã ăn"],
    left: ["두고 간 선물","Gift for you","置いていった贈り物","留下的礼物","Regalo para ti","Hadiah untukmu","ของขวัญที่ฝากไว้","Presente para você","Regalo para sa iyo","Quà để lại"],
    cta: ["내 산타 만나기","Meet your Santa","自分のサンタに会う","来见你的圣诞老人","Conoce a tu Santa","Temui Santa-mu","มาพบซานต้าของคุณ","Conheça o seu","Kilalanin ang sa iyo","Gặp Santa của bạn"],
    hold: ["이미지를 길게 눌러도 저장돼요","You can also press and hold the image to save it","画像を長押ししても保存できます","长按图片也可以保存","También puedes mantener pulsada la imagen para guardarla","Tekan lama gambar untuk menyimpan","กดค้างที่รูปเพื่อบันทึกได้","Você também pode segurar a imagem para salvar","Pindutin nang matagal ang larawan para i-save","Nhấn giữ ảnh để lưu"],
    save: ["이미지 저장","Save image","画像を保存","保存图片","Guardar imagen","Simpan gambar","บันทึกรูป","Salvar imagem","I-save ang larawan","Lưu ảnh"],
    x: ["X에 올리기","Post on X","Xに投稿","发到 X","Publicar en X","Bagikan ke X","โพสต์ลง X","Postar no X","I-post sa X","Đăng lên X"],
    upd: ["저장할 때 앱이 꺼지면 TestFlight에서 앱을 업데이트해 주세요","If the app closes when you save, please update it in TestFlight","保存時にアプリが落ちる場合は、TestFlightでアプリを更新してください","如果保存时 App 闪退，请在 TestFlight 中更新 App","Si la app se cierra al guardar, actualízala en TestFlight","Jika aplikasi tertutup saat menyimpan, perbarui di TestFlight","ถ้าแอปปิดตอนบันทึก กรุณาอัปเดตแอปใน TestFlight","Se o app fechar ao salvar, atualize-o no TestFlight","Kung magsara ang app kapag nagse-save, i-update ito sa TestFlight","Nếu ứng dụng bị đóng khi lưu, hãy cập nhật trong TestFlight"],
    xhint: ["공유 창에서 X를 골라 주세요. 글은 복사해 뒀으니 비어 있으면 붙여넣기!","Pick X in the share menu. The text is copied, so paste it if it's missing!","共有メニューでXを選んでください。文章はコピー済みなので、入っていなければ貼り付けてください！","请在分享菜单中选择 X。文字已复制，如果没有显示请粘贴！","Elige X en el menú para compartir. El texto está copiado: pégalo si no aparece.","Pilih X di menu berbagi. Teks sudah disalin, tempel kalau belum muncul!","เลือก X ในเมนูแชร์ คัดลอกข้อความไว้แล้ว ถ้าไม่ขึ้นให้วางได้เลย!","Escolha o X no menu de compartilhar. O texto já foi copiado: cole se não aparecer!","Piliin ang X sa share menu. Nakopya na ang text, i-paste kung wala!","Chọn X trong menu chia sẻ. Nội dung đã được sao chép, hãy dán nếu chưa có!"],
    copy: ["링크 복사","Copy link","リンクをコピー","复制链接","Copiar enlace","Salin tautan","คัดลอกลิงก์","Copiar link","Kopyahin ang link","Sao chép liên kết"],
    copied: ["링크를 복사했어요","Link copied","リンクをコピーしました","链接已复制","Enlace copiado","Tautan disalin","คัดลอกลิงก์แล้ว","Link copiado","Nakopya ang link","Đã sao chép liên kết"],
    text: ["올해 내 산타는 {m}! 선물은 {g}","My Santa this year is {m}! My gift: {g}","今年の私のサンタは{m}！プレゼントは{g}","今年我的圣诞老人是 {m}！礼物是 {g}","¡Mi Santa este año es {m}! Mi regalo: {g}","Santa-ku tahun ini {m}! Hadiahku: {g}","ซานต้าของฉันปีนี้คือ {m}! ของขวัญ: {g}","Meu Papai Noel este ano é {m}! Presente: {g}","Ang Santa ko ngayong taon ay si {m}! Regalo ko: {g}","Santa năm nay của tôi là {m}! Quà: {g}"],
    again: ["🎁 다른 산타 부르기","🎁 Call another Santa","🎁 別のサンタを呼ぶ","🎁 再叫一位圣诞老人","🎁 Llamar a otro Santa","🎁 Panggil Santa lain","🎁 เรียกซานต้าคนอื่น","🎁 Chamar outro Papai Noel","🎁 Tumawag ng ibang Santa","🎁 Gọi Santa khác"],
    seen: ["지금까지 만난 산타 {k}/{a}명 · 새로운 산타만 와요","Santas met: {k}/{a} · only new ones will come","会ったサンタ {k}/{a}人・まだ会っていないサンタが来ます","已见到 {k}/{a} 位圣诞老人 · 只会来新的一位","Santas conocidos: {k}/{a} · solo vendrán nuevos","Santa yang sudah datang: {k}/{a} · yang datang pasti baru","เจอซานต้าแล้ว {k}/{a} คน · จะมาเฉพาะคนใหม่","Papais Noéis conhecidos: {k}/{a} · só vêm novos","Mga Santa na nakilala: {k}/{a} · bago lang ang darating","Đã gặp {k}/{a} Santa · chỉ Santa mới sẽ đến"],
    all: ["산타 {a}명을 모두 만났어요! 🎄","You met all {a} Santas! 🎄","サンタ{a}人全員に会いました！🎄","{a} 位圣诞老人全都见到了！🎄","¡Conociste a los {a} Santas! 🎄","Kamu sudah bertemu semua {a} Santa! 🎄","เจอซานต้าครบ {a} คนแล้ว! 🎄","Você conheceu todos os {a} Papais Noéis! 🎄","Nakilala mo na ang lahat ng {a} Santa! 🎄","Bạn đã gặp đủ {a} Santa! 🎄"],
    you: ["넌 누구 나왔어?","Who did you get?","あなたは誰だった？","你抽到了谁？","¿Quién te tocó a ti?","Kamu dapat siapa?","แล้วคุณได้ใคร?","E você, quem tirou?","Ikaw, sino ang nakuha mo?","Còn bạn, ai đến với bạn?"],
    app: ["음방 시작과 투표 마감을 알림으로 받아 보세요","Get alerts for music shows and vote deadlines","音楽番組の開始と投票締切を通知でお知らせ","打歌节目开始、投票截止都会提醒你","Avisos de programas musicales y cierres de votación","Notifikasi acara musik dan batas voting","แจ้งเตือนรายการเพลงและเวลาปิดโหวต","Avisos de programas musicais e fim das votações","Alerto para sa music shows at deadline ng boto","Nhận thông báo chương trình âm nhạc và hạn bình chọn"],
    get: ["앱 받기","Get app","入手","获取","Obtener","Dapatkan","รับแอป","Baixar","Kunin","Tải app"],
    like: ["나와 닮은 멤버도 찾아보기","Find the member most like you","自分に似たメンバーも探す","看看你最像哪位成员","Descubre qué miembro se parece a ti","Cari member yang mirip denganmu","หาเมมเบอร์ที่คล้ายคุณ","Descubra o membro mais parecido com você","Hanapin ang member na katulad mo","Tìm thành viên giống bạn"],
    foot: ["팬이 만든 재미용 놀이예요. 선물은 카드 속에만 있어요.","Just for fun, made by a fan. Gifts exist only on the card.","ファンが作ったお遊びです。プレゼントはカードの中だけです。","粉丝制作的小游戏，礼物只存在于卡片中。","Un juego hecho por fans. Los regalos solo existen en la tarjeta.","Hanya untuk seru-seruan, buatan fans. Hadiah hanya ada di kartu.","เกมสนุก ๆ จากแฟนคลับ ของขวัญมีแค่ในการ์ด","Brincadeira feita por fã. Os presentes só existem no cartão.","Pampasaya lang na gawa ng fan. Nasa card lang ang regalo.","Trò vui do fan làm. Quà chỉ có trên thiệp."]
  };
  const A = [
    [["📺",["무대 영상 정주행","Binge-watching stages","ステージ動画を一気見","狂刷舞台视频","Maratón de escenarios","Maraton video panggung","ดูวิดีโอเวทีรัว ๆ","Maratonando os palcos","Nanonood ng stage videos","Cày video sân khấu"]],
      ["🎬",["이불 속에서 영화 보기","Movie under a blanket","布団の中で映画","窝在被子里看电影","Peli bajo la manta","Nonton film di balik selimut","ดูหนังในผ้าห่ม","Filme debaixo da coberta","Movie sa ilalim ng kumot","Cuộn chăn xem phim"]],
      ["🎉",["다 같이 파티","Partying with everyone","みんなでパーティー","和大家开派对","Fiesta con todos","Pesta bersama","ปาร์ตี้กับทุกคน","Festa com todo mundo","Party kasama ang lahat","Tiệc cùng mọi người"]],
      ["😴",["벌써 자는 중","Already asleep","もう寝ている","已经睡着了","Ya estoy durmiendo","Sudah tidur","หลับไปแล้ว","Já dormindo","Tulog na","Ngủ mất rồi"]]],
    [["🪟",["창문 똑똑","Knocking on the window","窓をコンコン","轻敲窗户","Tocando la ventana","Mengetuk jendela","เคาะหน้าต่าง","Batendo na janela","Kumatok sa bintana","Gõ cửa sổ"]],
      ["🤫",["까치발로 살금살금","Sneaking in on tiptoe","つま先でそーっと","踮着脚悄悄来","De puntillas","Berjinjit diam-diam","ย่องเข้ามาเงียบ ๆ","Na ponta dos pés","Patingkayad na pumasok","Rón rén nhón chân"]],
      ["🎤",["노래하며 등장","Singing at the door","歌いながら登場","唱着歌登场","Cantando","Sambil bernyanyi","ร้องเพลงมา","Cantando","Kumakanta","Vừa đi vừa hát"]],
      ["🛷",["썰매 드리프트","Drifting on a sleigh","ソリでドリフト","雪橇漂移","Derrapando en trineo","Drift naik kereta salju","ดริฟต์เลื่อนหิมะ","Drift de trenó","Nag-drift sa sleigh","Drift xe trượt tuyết"]]],
    [["🍪",["쿠키와 우유","Cookies and milk","クッキーと牛乳","饼干和牛奶","Galletas con leche","Kue dan susu","คุกกี้กับนม","Biscoitos com leite","Cookies at gatas","Bánh quy và sữa"]],
      ["🐟",["붕어빵","Bungeoppang","プンオパン","鲷鱼烧","Bungeoppang","Bungeoppang","บุงออปัง","Bungeoppang","Bungeoppang","Bánh cá"]],
      ["🌶️",["떡볶이","Tteokbokki","トッポッキ","辣炒年糕","Tteokbokki","Tteokbokki","ต็อกบกกี","Tteokbokki","Tteokbokki","Tteokbokki"]],
      ["🍊",["귤","Tangerines","みかん","橘子","Mandarinas","Jeruk","ส้ม","Tangerinas","Dalandan","Quýt"]]]
  ];
  const G = [
    ["🎫",["티켓팅 성공 운","Ticketing luck","チケット当選運","抢票成功运","Suerte con las entradas","Hoki war tiket","ดวงกดบัตรได้","Sorte nos ingressos","Swerte sa ticketing","Vận may săn vé"]],
    ["🃏",["포카 최애 나올 운","Bias photocard luck","推しトレカ運","抽中本命小卡运","Suerte con la photocard de tu bias","Hoki dapat photocard bias","ดวงได้การ์ดเมน","Sorte no photocard do bias","Swerte sa bias photocard","Vận may trúng card bias"]],
    ["🧣",["빨간 목도리","A red scarf","赤いマフラー","红色围巾","Una bufanda roja","Syal merah","ผ้าพันคอสีแดง","Um cachecol vermelho","Pulang scarf","Khăn len đỏ"]],
    ["☕",["마시멜로 핫초코","Marshmallow hot cocoa","マシュマロココア","棉花糖热可可","Chocolate con malvaviscos","Cokelat panas marshmallow","โกโก้ร้อนมาร์ชเมลโลว์","Chocolate com marshmallow","Hot choco na may marshmallow","Ca cao nóng marshmallow"]],
    ["🦆",["눈오리 군단","A snow duck army","雪アヒル軍団","雪鸭子军团","Un ejército de patos de nieve","Pasukan bebek salju","กองทัพเป็ดหิมะ","Um exército de patos de neve","Hukbo ng snow ducks","Đội quân vịt tuyết"]],
    ["🧤",["짝 안 잃어버리는 장갑","Gloves you'll never lose","なくさない手袋","永远不会丢的手套","Guantes que nunca se pierden","Sarung tangan anti hilang","ถุงมือที่ไม่มีวันหาย","Luvas que nunca se perdem","Gloves na di nawawala","Găng tay không bao giờ lạc"]],
    ["🌙",["좋은 꿈 세트","A set of sweet dreams","いい夢セット","好梦套装","Un set de dulces sueños","Paket mimpi indah","ชุดฝันดี","Um kit de bons sonhos","Set ng magagandang panaginip","Bộ giấc mơ đẹp"]],
    ["🔋",["지치지 않는 덕질 체력","Endless fan energy","尽きないオタ活体力","用不完的追星体力","Energía fan infinita","Energi fangirling tanpa batas","พลังติ่งไม่มีหมด","Energia de fã sem fim","Walang ubos na fan energy","Năng lượng đu idol vô tận"]],
    ["🍲",["뭘 먹어도 맛있는 하루","A day when all food tastes great","何を食べてもおいしい一日","吃什么都香的一天","Un día en que todo sabe rico","Hari serba enak","วันที่กินอะไรก็อร่อย","Um dia em que tudo é gostoso","Araw na lahat masarap","Một ngày ăn gì cũng ngon"]],
    ["⏰",["늦잠 무료 이용권","A free sleep-in pass","寝坊フリーパス","免费赖床券","Un pase para dormir hasta tarde","Tiket bangun siang","บัตรนอนตื่นสาย","Um passe para dormir até tarde","Libreng pass sa tanghaling gising","Vé ngủ nướng miễn phí"]],
    ["❄️",["나만 보는 첫눈","A snowfall just for you","自分だけの初雪","只属于你的初雪","Una nevada solo para ti","Salju khusus untukmu","หิมะเพื่อคุณคนเดียว","Uma neve só para você","Niyebe para lang sa iyo","Tuyết rơi riêng cho bạn"]],
    ["🧦",["행운이 든 양말","A sock full of luck","幸運入りの靴下","装满好运的袜子","Un calcetín lleno de suerte","Kaus kaki penuh hoki","ถุงเท้าที่เต็มไปด้วยโชค","Uma meia cheia de sorte","Medyas na puno ng swerte","Chiếc tất đầy may mắn"]]
  ];
  const SAY = [["창문 너무 세게 두드렸나?","Did I knock too hard?","窓、強くたたきすぎた？","我敲窗是不是太用力了？","¿Toqué la ventana muy fuerte?","Aku ngetuknya kekencengan ya?","เคาะหน้าต่างแรงไปไหม?","Bati forte demais na janela?","Napalakas ba ang katok ko?","Mình gõ cửa sổ mạnh quá à?"],["나 발소리 안 났지?","You didn't hear my footsteps, right?","足音、聞こえなかったよね？","没听到我的脚步声吧？","No oíste mis pasos, ¿verdad?","Langkahku nggak kedengeran, kan?","ไม่ได้ยินเสียงเท้าใช่ไหม?","Você não ouviu meus passos, né?","Di mo narinig ang yapak ko, di ba?","Không nghe tiếng bước chân mình chứ?"],["한 곡 더 부를 걸 그랬나?","Should I have sung one more?","もう一曲歌えばよかったかな？","我是不是该再唱一首？","¿Debí cantar una más?","Harusnya aku nyanyi satu lagu lagi ya?","น่าจะร้องอีกเพลงไหมนะ?","Eu devia ter cantado mais uma?","Dapat ba kumanta pa ako ng isa?","Hay mình nên hát thêm một bài?"],["썰매 주차하다\n눈사람 칠 뻔했어","I almost hit a snowman parking the sleigh","ソリを停めるとき雪だるまにぶつかりかけた","停雪橇时差点撞到雪人","Casi choco con un muñeco de nieve","Pas parkir, hampir nabrak boneka salju","จอดเลื่อนเกือบชนตุ๊กตาหิมะ","Quase bati num boneco de neve","Muntik ko nang mabangga ang snowman","Đỗ xe trượt suýt tông người tuyết"]];  // 말풍선 첫 줄 — 고른 등장 방법에 맞춰 (모든 멤버 같은 문구)
  const SHIP = {"t":{"ttl":["산타 배송 조회","Santa Delivery Tracking","サンタ配送状況","圣诞老人物流查询","Rastreo de Santa","Lacak Kiriman Santa","ติดตามพัสดุซานต้า","Rastreio do Papai Noel","Santa Delivery Tracking","Tra cứu đơn hàng Santa"],"h":["내 선물은 이렇게 왔어요","How your gift got here","プレゼントが届くまで","你的礼物是这样送到的","Así llegó tu regalo","Begini hadiahmu sampai","ของขวัญเดินทางมาแบบนี้","Como seu presente chegou","Ganito dumating ang regalo mo","Hành trình món quà của bạn"],"to":["받는 분","To","お届け先","收件人","Para","Penerima","ผู้รับ","Para","Para kay","Người nhận"],"item":["물품","Item","品名","物品","Artículo","Barang","สินค้า","Item","Item","Món hàng"],"ok":["배송 완료","Delivered","配達完了","已签收","Entregado","Terkirim","จัดส่งแล้ว","Entregue","Naihatid na","Đã giao"],"r1":["포장 담당","Gift wrapping","ラッピング係","包装组","Envoltura","Bagian bungkus","ฝ่ายห่อของขวัญ","Embrulho","Taga-balot","Gói quà"],"r2":["썰매 정비","Sleigh check","ソリ整備係","雪橇检修","Revisión del trineo","Cek kereta","ฝ่ายตรวจเลื่อน","Revisão do trenó","Taga-check ng sleigh","Kiểm tra xe"],"r3":["배송 산타","Your Santa","配達サンタ","配送圣诞老人","Tu Santa","Santa pengantar","ซานต้าผู้ส่ง","Seu Papai Noel","Ang Santa mo","Santa giao hàng"],"t1":["리본 묶다가 자기 손까지 같이 묶음","Tied the ribbon, and his own hand with it","リボンを結んで自分の手まで結んでしまう","系蝴蝶结时把自己的手也系进去了","Ató el lazo… y su propia mano también","Mengikat pita, tangannya ikut terikat","ผูกโบว์จนมือตัวเองติดไปด้วย","Amarrou o laço e a própria mão junto","Tinali ang ribbon, pati kamay niya","Thắt nơ mà buộc luôn cả tay mình"],"t2":["루돌프 코 밝기 확인하다 눈부셔서 선글라스 착용","Tested Rudolph's nose. Too bright, put on sunglasses","ルドルフの鼻を点検、まぶしくてサングラス着用","检查鲁道夫的鼻子，太亮了只好戴墨镜","Probó la nariz de Rodolfo: tan brillante que se puso gafas de sol","Cek hidung Rudolph, silau sampai pakai kacamata hitam","เช็กจมูกรูดอล์ฟ สว่างจนต้องใส่แว่นกันแดด","Testou o nariz do Rudolph: tão forte que pôs óculos escuros","Sinubukan ang ilong ni Rudolph, nasilaw kaya nag-shades","Thử mũi Rudolph, chói quá phải đeo kính râm"],"fin":["{n}님에게 선물 전달 완료!","Gift delivered to {n}!","{n}さんにプレゼントをお届けしました！","礼物已送到 {n} 手中！","¡Regalo entregado a {n}!","Hadiah sudah diterima {n}!","ส่งของขวัญถึง {n} แล้ว!","Presente entregue para {n}!","Naihatid na ang regalo kay {n}!","Đã giao quà cho {n}!"],"tmr":["다음 배송: 부르면 바로 출발해요","Next delivery: just call another Santa","次の配送：呼べばすぐ出発します","下一单：随叫随到","Próxima entrega: llama y sale enseguida","Kiriman berikutnya: panggil, langsung berangkat","รอบถัดไป: เรียกปุ๊บออกเดินทางปั๊บ","Próxima entrega: é só chamar","Susunod na delivery: tawag lang, aalis agad","Chuyến tiếp theo: gọi là đi ngay"],"ny":["올해 산타 배송은 오늘 끝나요","This year's Santa deliveries end today","今年のサンタ配達は今日で終了です","今年的圣诞配送今天结束","Las entregas de Santa terminan hoy","Kiriman Santa tahun ini berakhir hari ini","ซานต้าปีนี้ส่งวันนี้วันสุดท้าย","As entregas deste ano terminam hoje","Huling araw ng Santa delivery ngayong taon","Santa năm nay giao đến hết hôm nay"]},"how":[["창문을 너무 세게 두드려서 옆집 불까지 켜짐","Knocked so hard the neighbors' lights came on","窓を強くたたきすぎて隣の家の明かりまでつく","敲窗太用力，连邻居家的灯都亮了","Tocó tan fuerte que los vecinos encendieron la luz","Mengetuk terlalu keras, lampu tetangga ikut nyala","เคาะแรงจนไฟบ้านข้าง ๆ เปิด","Bateu tão forte que o vizinho acendeu a luz","Napalakas ang katok, umilaw pati kapitbahay","Gõ cửa mạnh đến mức nhà bên bật đèn"],["까치발로 들어오다 양말 때문에 미끄러짐","Tiptoed in, then slipped in his socks","つま先で入ってきて靴下ですべる","踮着脚进来，结果穿着袜子滑倒了","Entró de puntillas y resbaló con los calcetines","Masuk berjinjit, lalu terpeleset kaus kaki","ย่องเข้ามา แต่ลื่นเพราะถุงเท้า","Entrou na ponta dos pés e escorregou de meia","Patingkayad pumasok, nadulas sa medyas","Rón rén vào rồi trượt vì mang tất"],["현관에서 한 곡 부르다 앙코르까지 함","Sang one song at the door, then did an encore","玄関で1曲歌ってアンコールまで","在门口唱了一首，还返场了","Cantó en la puerta… y también el bis","Nyanyi satu lagu di pintu, sampai encore","ร้องเพลงหน้าประตู แถมมีอังกอร์","Cantou na porta e ainda fez bis","Kumanta sa pinto, may encore pa","Hát một bài trước cửa rồi hát thêm encore"],["썰매 주차하다 눈사람과 접촉 사고 (눈사람은 무사함)","Bumped a snowman while parking (the snowman is fine)","ソリを停めるとき雪だるまと接触（雪だるまは無事）","停雪橇时蹭到了雪人（雪人平安）","Chocó con un muñeco de nieve al estacionar (está bien)","Menyenggol boneka salju saat parkir (bonekanya aman)","จอดเลื่อนเฉี่ยวตุ๊กตาหิมะ (ตุ๊กตาปลอดภัยดี)","Esbarrou num boneco de neve ao estacionar (ele está bem)","Nabangga ang snowman sa pag-park (ligtas ang snowman)","Đỗ xe quẹt trúng người tuyết (người tuyết vẫn ổn)"]],"ate":[["쿠키만 먹는다더니 우유까지 다 마심","Said just one cookie, finished the milk too","クッキーだけのはずが牛乳まで完飲","说好只吃饼干，结果牛奶也喝光了","Dijo solo una galleta y se acabó la leche","Katanya cuma kue, susunya habis juga","บอกว่ากินแค่คุกกี้ แต่นมหมดแก้ว","Era só um biscoito, mas acabou com o leite","Cookie lang daw, naubos pati gatas","Bảo chỉ ăn bánh mà uống hết cả sữa"],["붕어빵 한입에 먹고 안 먹은 척함","Ate the bungeoppang in one bite, denied everything","プンオパンをひと口で食べて知らんぷり","一口吃掉鲷鱼烧，还装作没吃","Se comió el bungeoppang de un bocado y lo negó todo","Makan bungeoppang sekali lahap, pura-pura nggak makan","กินบุงออปังคำเดียวหมด แล้วทำเป็นไม่รู้เรื่อง","Comeu o bungeoppang numa mordida e negou tudo","Isang subo ang bungeoppang, tapos deny","Ăn bánh cá một miếng rồi giả vờ chưa ăn"],["떡볶이 먹고 물 세 컵 마심","Tried the tteokbokki, needed three glasses of water","トッポッキを食べて水を3杯","吃完炒年糕，连喝三杯水","Probó el tteokbokki y pidió tres vasos de agua","Makan tteokbokki, minum tiga gelas air","กินต็อกบกกีแล้วดื่มน้ำสามแก้ว","Comeu tteokbokki e tomou três copos de água","Kumain ng tteokbokki, naka-tatlong baso ng tubig","Ăn tteokbokki xong uống ba cốc nước"],["귤 까먹다가 손끝이 노래짐","Ate so many tangerines his fingertips turned orange","みかんを食べすぎて指先が黄色に","橘子吃太多，手指都黄了","Comió tantas mandarinas que se le pusieron naranjas los dedos","Kebanyakan makan jeruk, ujung jari jadi oranye","กินส้มจนปลายนิ้วเหลือง","Comeu tanta tangerina que os dedos ficaram laranja","Dami ng dalandan, nag-orange ang daliri","Ăn quýt nhiều đến vàng đầu ngón tay"]],"was":[["받는 분이 무대 영상 보느라 벨 소리를 못 들음","Recipient missed the bell, busy watching stages","お届け先はステージ動画に夢中でベルに気づかず","收件人刷舞台视频太入迷，没听见门铃","No oyó el timbre: estaba viendo escenarios","Penerima nggak dengar bel, asyik nonton panggung","ผู้รับไม่ได้ยินกริ่ง มัวดูวิดีโอเวที","Não ouviu a campainha: estava vendo os palcos","Di narinig ang doorbell, busy sa stages","Người nhận mải xem sân khấu, không nghe chuông"],["받는 분이 이불 밖으로 안 나와서 이불 앞까지 배송","Recipient wouldn't leave the blanket, delivered to the bed","お届け先が布団から出てこないので布団の前まで配達","收件人不肯出被窝，只好送到床边","No salió de la manta: entrega hasta la cama","Penerima nggak mau keluar selimut, diantar ke kasur","ผู้รับไม่ออกจากผ้าห่ม เลยส่งถึงเตียง","Não saiu da coberta: entrega na cama","Ayaw lumabas sa kumot, hinatid hanggang kama","Người nhận không rời chăn, giao tận giường"],["파티 구경하다가 배송 10분 지연됨","Stopped to watch the party, delayed 10 minutes","パーティーを見ていて10分遅延","围观派对，配送延误 10 分钟","Se quedó mirando la fiesta: 10 minutos de retraso","Keasyikan lihat pesta, telat 10 menit","มัวดูปาร์ตี้ เลยส่งช้า 10 นาที","Parou para ver a festa: 10 minutos de atraso","Nanood muna ng party, late ng 10 minuto","Mải xem tiệc nên giao trễ 10 phút"],["받는 분이 자는 척하다 실눈 뜬 것 확인됨","Recipient pretended to sleep, caught peeking","お届け先の寝たふりを確認（薄目あり）","发现收件人在装睡，还偷偷睁眼","Fingía dormir, pero fue visto espiando","Penerima pura-pura tidur, ketahuan ngintip","ผู้รับแกล้งหลับ แต่ถูกจับได้ว่าแอบดู","Fingia dormir, mas foi visto espiando","Nagtulog-tulugan, nahuling sumisilip","Người nhận giả vờ ngủ, bị bắt gặp hé mắt"]]};
  const M = [["moon", "MOON", "문"], ["sora", "SORA", "소라"], ["seoha", "SEOHA", "서하"], ["teo", "TEO", "테오"], ["gaku", "GAKU", "가쿠"], ["june", "JUNE", "준"], ["hansung", "HANSUNG", "한성"], ["lucien", "LUCIEN", "루시엔"], ["see-one", "SEE-ONE", "시원"], ["alure", "ALURE", "알루어"], ["tai", "TAI", "타이"], ["sono", "SONO", "소노"], ["zai", "ZAI", "자이"], ["ayden", "AYDEN", "에이든"], ["zet", "ZET", "제트"]];
  const NAMES = { ko: "한국어", en: "English", ja: "日本語", zh: "中文", es: "Español", id: "Indonesia", th: "ไทย", pt: "Português", fil: "Filipino", vi: "Tiếng Việt" };
  const URL_ = "https://a2osoul-tracker.com/santa.html?src=santa";
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* 무시 */ } } };
  const $ = (id) => document.getElementById(id);
  const el = (tag, a = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(a)) k === "onclick" ? (n.onclick = v) : n.setAttribute(k, v); n.append(...kids.filter((x) => x != null)); return n; };
  let LANG = (() => {
    const q = new URLSearchParams(location.search).get("lang"), s = ls.get("lang");
    if (LS.includes(q)) return q; if (LS.includes(s)) return s;
    for (const l of navigator.languages || [navigator.language || "ko"]) { const c = l.toLowerCase().split("-")[0]; if (LS.includes(c)) return c; if (c === "tl") return "fil"; }
    return "en";
  })();
  const pick = (a) => a[LS.indexOf(LANG)];
  const t = (k, v = {}) => pick(T[k]).replace(/\{(\w)\}/g, (_, x) => v[x]);
  const mname = (m) => (LANG === "ko" ? `${m[1]} ${m[2]}` : m[1]);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
  const OPEN = () => Date.now() < Date.parse("2026-12-26T00:00:00+09:00");  // 12/25 23:59(KST)까지만
  const XMAS = () => { const d = new Date(); return d.getMonth() === 11 && d.getDate() >= 25; };  // 질문 문구는 보는 사람 날짜로 (24일 '이브 밤' · 25일 '크리스마스 밤')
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
  const FONTS = { ko: ["Gaegu", "gaegu@5.3.1/700.css", 1.24], ja: ["Kiwi Maru", "kiwi-maru@5.3.2/500.css", 0.94], zh: ["ZCOOL KuaiLe", "zcool-kuaile@5.3.1/400.css", 1.02], th: ["Itim", "itim@5.3.1/400.css", 1.08], en: ["Patrick Hand", "patrick-hand@5.3.1/400.css", 1.12] };
  let FF = "", K = 1, WT = 700; const cssP = {};
  const setFont = () => {
    const [n, css, k] = FONTS[LANG] || FONTS.en; K = k; WT = LANG === "zh" ? 400 : 700; FF = `"${n}", "Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", "Noto Sans Thai", sans-serif`;
    document.documentElement.style.setProperty("--hand", FF); document.documentElement.style.setProperty("--wt", WT);
    cssP[css] ||= new Promise((ok) => { const l = el("link", { rel: "stylesheet", href: "https://cdn.jsdelivr.net/npm/@fontsource/" + css }); l.onload = l.onerror = ok; document.head.append(l); });
    return cssP[css];
  };
  const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const fonts = (s) => Promise.race([setFont().then(() => Promise.all([document.fonts.load(`700 40px "${(FONTS[LANG] || FONTS.en)[0]}"`, s), document.fonts.load(`700 40px "Pretendard Variable"`, s)])).catch(() => {}), new Promise((r) => setTimeout(r, 3500))]);
  const INK = "#5b4640", RED = "#ea6a62", CREAM = "#fffaf0", YEL = "#f9d777", GRN = "#7dbb92", BLU = "#9cc3ea", PINK = "#f7b7c0", LAV = "#8f7fd6";
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const canvas = (W, H) => { const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"); if (LANG === "ko" && "letterSpacing" in x) x.letterSpacing = "-1.6px"; return [c, x]; };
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
  const hat = (x, cx, cy, w, rot) => {  // 산타 모자 — (cx, cy) = 털 띠 가운데, w = 띠 너비
    x.save(); x.translate(cx, cy); x.rotate(rot * Math.PI / 180); x.scale(w / 200, w / 200);
    P(x, "M-82,6C-80,-62 -38,-104 24,-102C82,-100 112,-62 116,-2C106,-24 94,-38 78,-42C84,-26 86,-12 82,6Z", { f: RED, j: 1.8, tex: 1.4 }); P(x, "M78,-42C64,-54 48,-58 32,-56", { w: 4 });
    puff(x, [[-82, 10, 17], [-60, 3, 19], [-36, -2, 20], [-11, -4, 20], [14, -4, 20], [39, -1, 20], [62, 4, 19], [83, 11, 17]]); puff(x, [[108, 6, 13], [122, 2, 13], [128, 16, 13], [116, 24, 13], [104, 18, 12], [116, 13, 14]]); x.restore();
  };
  // img/santa/ 사진은 얼굴 크기·위치를 똑같이 맞춰 잘라 둔 것 → 모자도 모두 같은 크기·같은 자리, 고개 기울기(°)만 다름
  const TILT = { moon: 1, sora: 10, seoha: 8, teo: -2, gaku: -2, june: 0, hansung: 5, lucien: -4, "see-one": 5, alure: -2, tai: 0, sono: -3, zai: 8, ayden: -6, zet: 6 };
  const hatOn = (x, slug, a, b, w, h) => hat(x, a + 0.52 * w, b + 0.13 * h, 0.7 * w, TILT[slug] || 0);
  const tree = (x, cx, by, s) => {
    x.save(); x.translate(cx, by); x.scale(s, s); P(x, RR(-13, -34, 26, 40, 5), { f: "#c79a74" });
    for (const [w, a, b] of [[92, -28, -112], [74, -88, -164], [54, -140, -214]]) P(x, `M${-w},${a}Q${-w * 0.4},${(a + b) / 2} 0,${b}Q${w * 0.4},${(a + b) / 2} ${w},${a}Q${w * 0.66},${a + 14} ${w * 0.33},${a}Q0,${a + 15} ${-w * 0.33},${a}Q${-w * 0.66},${a + 14} ${-w},${a}Z`, { f: GRN });
    P(x, STAR(0, -222, 22), { f: YEL, w: 4 }); for (const [a, b, c] of [[-34, -50, RED], [22, -62, YEL], [-14, -106, PINK], [26, -118, RED], [-4, -160, YEL]]) P(x, EL(a, b, 8), { f: c, w: 3 }); x.restore();
  };
  const snowman = (x, cx, by, s) => {
    x.save(); x.translate(cx, by); x.scale(s, s); P(x, EL(0, -48, 56, 50), { f: "#fff" }); P(x, EL(0, -122, 42, 39), { f: "#fff" }); P(x, "M-40,-90Q0,-66 40,-90L38,-76Q0,-54 -38,-76Z", { f: RED, w: 4 }); P(x, "M20,-78L30,-38L46,-42L38,-80Z", { f: RED, w: 4 });
    for (const [a, b] of [[-14, -128], [14, -128]]) { x.fillStyle = INK; x.beginPath(); x.arc(a, b, 4.5, 0, 7); x.fill(); } P(x, "M-2,-120L16,-114L-2,-110Z", { f: "#f3a35f", w: 3 }); P(x, "M-12,-106Q0,-98 12,-106", { w: 3.5 }); x.globalAlpha = 0.6; for (const a of [-25, 25]) { x.fillStyle = PINK; x.beginPath(); x.ellipse(a, -113, 9, 6, 0, 0, 7); x.fill(); } x.globalAlpha = 1; x.restore();
  };
  const scene = (x, W, H, seed) => {
    sd = (seed || 7) * 97 + 13; const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#b9cdef"); g.addColorStop(0.55, "#d9d6f3"); g.addColorStop(1, "#fbe6e6"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.lineWidth = 3; for (let i = 0; i < W * H / 900; i++) { const a = rnd() * W, b = rnd() * H, q = 10 + rnd() * 26; x.strokeStyle = `rgba(255,255,255,${0.05 + rnd() * 0.13})`; x.beginPath(); x.moveTo(a, b); x.lineTo(a + q, b - q * 0.55); x.stroke(); }
    for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(255,255,255,${0.55 + rnd() * 0.45})`; trace(x, pts(EL(rnd() * W, rnd() * H * 0.95, 3 + rnd() * 7), 0.8), true); x.fill(); }
    const C = []; for (let a = -40; a < W + 80; a += 92) C.push([a + rnd() * 20, H + 2 + rnd() * 12, 80 + rnd() * 16]); puff(x, C, "#fff", 5);
  };
  const photo = (x, im, a, b, w, h) => {
    P(x, RR(a - 14, b - 14, w + 28, h + 28, 30), { f: "#fff", w: 6, j: 1.8, tex: 0 }); x.save(); trace(x, pts(RR(a, b, w, h, 22), 1.6), true); x.clip(); x.fillStyle = "#39437f"; x.fillRect(a, b, w, h);
    if (im) { const k = Math.max(w / im.width, h / im.height); x.drawImage(im, a + (w - im.width * k) / 2, b, im.width * k, im.height * k); } x.restore(); P(x, RR(a, b, w, h, 22), { w: 4, j: 1.6 });
  };
  const rowsOf = (r) => [[A[0][r.a[0]], "was"], [A[1][r.a[1]], "how"], [A[2][r.a[2]], "ate"], [G[r.g], "left"]].map(([o, k]) => [o[0], t(k), pick(o[1])]);
  const rows = (x, r, a, b, w, rh, fs) => rowsOf(r).slice(0, 3).forEach(([, k, v], i) => {
    const y = b + i * (rh + 10); P(x, RR(a, y, w, rh, 22), { f: CREAM, w: 4, j: 1.4, tex: 0.3 }); x.textBaseline = "middle"; P(x, i === 0 ? STAR(a + 38, y + rh / 2, 15) : i === 1 ? HEART(a + 38, y + rh / 2, 1.35) : EL(a + 38, y + rh / 2, 11), { f: [YEL, PINK, GRN][i], w: 3 });
    x.textAlign = "left"; x.fillStyle = "#8a6f66"; const lab = fit(x, k, w * 0.33, fs * 0.84); ink(x, lab, a + 66, y + rh / 2 + 2); const lw = x.measureText(lab).width;
    x.fillStyle = INK; x.textAlign = "right"; const o = fit(x, v, w - lw - 120, fs); ink(x, o, a + w - 26, y + rh / 2 + 2); x.textAlign = "left"; x.textBaseline = "alphabetic";
  });
  const bubble = (x, str, a, b, w, h, tx, ty, size) => {  // 구름 말풍선 — 꼬리 끝이 (tx, ty)
    size *= K; let L; do { x.font = `${WT} ${size}px ${FF}`; L = wrap(x, str, w - 8); } while ((L.length * size * 1.2 > h + 4 || L.some((l) => x.measureText(l).width > w - 6)) && (size -= 1) > 18);
    const q = 34, C = [], nx = Math.round(w / 62), ny = Math.max(1, Math.round(h / 62)); for (let i = 0; i <= nx; i++) for (const yy of [b + 8, b + h - 8]) C.push([a + 10 + (w - 20) * i / nx, yy, q + (i % 2) * 5]); for (let i = 1; i < ny; i++) for (const xx of [a + 6, a + w - 6]) C.push([xx, b + h * i / ny, q + 3]);
    const tail = `M${a + 16},${b + h * 0.5}Q${a - 26},${ty - 26} ${tx},${ty}Q${a - 8},${ty + 10} ${a + 40},${b + h * 0.5 + 40}`;
    puff(x, C, "#fff", 5, (back) => { if (back) P(x, tail + "Z", { f: "#fff", w: 10, tex: 0, j: 1 }); else { x.fillStyle = "#fff"; x.fillRect(a, b, w, h); trace(x, pts(tail + "Z", 1), true); x.fill(); } });
    x.fillStyle = INK; x.textAlign = "center"; x.textBaseline = "middle"; const lh = size * 1.2; L.forEach((l, i) => ink(x, l, a + w / 2, b + h / 2 + (i - (L.length - 1) / 2) * lh + 2)); x.textBaseline = "alphabetic";
  };
  // 🎁 선물 손그림 12가지 (G 순서와 같음) — 가운데 (0,0), 크기 ±62
  const duck = (x, a, b, s, m = 1) => { x.save(); x.translate(a, b); x.scale(s * m, s); puff(x, [[-14, 20, 26], [12, 22, 25], [-34, 10, 13], [14, -14, 22]]); P(x, "M34,-14Q50,-16 54,-8Q46,0 33,-4Z", { f: "#f3a35f", w: 4 }); x.fillStyle = INK; x.beginPath(); x.arc(20, -18, 4, 0, 7); x.fill(); P(x, "M-16,16Q-4,28 10,16", { w: 4 }); x.restore(); };
  const mitt = (x, a, b, rot, c, m = 1) => { x.save(); x.translate(a, b); x.rotate(rot); x.scale(m, 1); P(x, "M-20,24L-22,-8C-22,-42 20,-42 22,-10C34,-26 46,-14 36,2C32,10 26,14 22,16L20,24Z", { f: c }); P(x, RR(-25, 22, 50, 18, 8), { f: "#fff", w: 4 }); x.restore(); };
  const ART = [
    (x) => { x.rotate(-0.14); P(x, "M-62,-34H62V-12A12,12 0 0,0 62,12V34H-62V12A12,12 0 0,0 -62,-12Z", { f: YEL }); P(x, "M26,-28V-14M26,-5V7M26,16V28", { w: 4 }); P(x, STAR(-18, 1, 21), { f: "#fff", w: 4 }); },
    (x) => { x.rotate(0.13); P(x, RR(-42, -58, 84, 116, 12), { f: PINK }); P(x, RR(-30, -45, 60, 70, 8), { f: "#fff", w: 4 }); P(x, HEART(0, -8, 1.7), { f: RED, w: 4 }); P(x, "M-20,40H20", { w: 4 }); },
    (x) => { P(x, "M-14,4L-34,58L-6,62L10,8Z", { f: RED }); P(x, "M4,4L18,60L44,52L26,2Z", { f: RED }); P(x, "M-52,-22C-52,-56 52,-56 52,-22C52,16 -52,16 -52,-22Z", { f: RED }); P(x, "M-30,-24C-30,-38 30,-38 30,-24C30,-8 -30,-8 -30,-24Z", { f: "#c94f4b", w: 4 }); P(x, "M-27,40L0,46M13,44L38,38M-22,54L-20,66M-12,57L-11,68M28,58L31,68M38,54L42,64", { s: "#fff", w: 5 }); },
    (x) => { P(x, "M36,-4C70,-10 70,38 32,34", { w: 11 }); P(x, "M36,-4C70,-10 70,38 32,34", { s: "#fff", w: 4 }); P(x, "M-44,-20H40L34,42Q-2,60 -38,42Z", { f: "#fff" }); P(x, EL(-2, -20, 42, 13), { f: "#a9714f" }); P(x, RR(-26, -34, 24, 18, 6), { f: "#fff", w: 4 }); P(x, RR(2, -31, 22, 16, 6), { f: PINK, w: 4 }); P(x, HEART(-3, 18, 1.2), { f: RED, w: 3 }); P(x, "M-14,-46Q-22,-54 -14,-62M10,-44Q2,-54 10,-64", { w: 4 }); },
    (x) => { duck(x, -20, 6, 0.98); duck(x, 38, 30, 0.6); },
    (x) => { P(x, "M-28,42C-30,72 30,72 30,42", { w: 4 }); mitt(x, -30, 0, -0.2, BLU, -1); mitt(x, 32, 0, 0.2, BLU); },
    (x) => { P(x, "M12,-56C-44,-52 -58,28 -4,50C20,60 46,48 54,30C10,38 -16,-14 12,-56Z", { f: YEL }); P(x, "M-26,2Q-18,10 -10,3", { w: 4 }); P(x, STAR(36, -24, 14), { f: "#fff", w: 4 }); P(x, "M44,-56H58L45,-42H59", { w: 4 }); },
    (x) => { P(x, RR(-16, -62, 32, 14, 5), { f: "#fff" }); P(x, RR(-34, -50, 68, 108, 16), { f: "#fff" }); P(x, RR(-25, -26, 50, 76, 9), { f: GRN, s: null }); P(x, HEART(0, 14, 1.9), { f: "#fff", w: 4 }); },
    (x) => { P(x, "M-58,-6H58C56,34 32,54 0,54C-32,54 -56,34 -58,-6Z", { f: "#f3a35f" }); P(x, EL(0, -6, 58, 14), { f: CREAM }); P(x, EL(-20, -8, 9), { f: RED, w: 3 }); P(x, EL(18, -8, 9), { f: GRN, w: 3 }); P(x, "M-18,-30Q-28,-40 -18,-52M4,-30Q-6,-42 4,-56M26,-30Q16,-40 26,-52", { w: 4 }); },
    (x) => { P(x, "M-30,40L-42,58M30,40L42,58", { w: 7 }); P(x, "M-46,-30A20,20 0 0,1 -16,-52Z", { f: RED }); P(x, "M46,-30A20,20 0 0,0 16,-52Z", { f: RED }); P(x, EL(0, 4, 47), { f: "#fff" }); P(x, "M-22,0Q-15,8 -8,0M8,0Q15,8 22,0", { w: 4 }); P(x, "M-6,18Q0,24 6,18", { w: 4 }); P(x, "M34,-58H48L35,-44H49", { w: 4 }); },
    (x) => { for (let i = 0; i < 3; i++) { x.save(); x.rotate(i * Math.PI / 3); P(x, "M0,-58V58M-15,-50L0,-36L15,-50M-15,50L0,36L15,50", { w: 11 }); P(x, "M0,-58V58M-15,-50L0,-36L15,-50M-15,50L0,36L15,50", { s: "#d8ebff", w: 5 }); x.restore(); } P(x, EL(0, 0, 12), { f: "#fff", w: 4 }); },
    (x) => { P(x, "M-22,-34L-20,14C-22,34 -4,56 22,54C52,52 56,26 38,16L22,6L22,-34Z", { f: RED }); P(x, "M-18,14Q-14,40 6,52", { w: 4 }); puff(x, [[-20, -42, 14], [-2, -46, 15], [18, -42, 14]]); P(x, STAR(2, -8, 13), { f: YEL, w: 4 }); P(x, STAR(44, -40, 11), { f: YEL, w: 4 }); },
  ];
  const give = (x, ox, oy, s, g, rays = true) => {  // 산타 소매가 선물 상자를 내미는 그림 — (ox, oy) = 소매가 나오는 곳
    x.save(); x.translate(ox, oy); x.scale(s, s); P(x, "M-8,-18Q50,2 108,-28L128,54Q56,92 -8,70Z", { f: RED, w: 6 }); P(x, "M52,62Q66,48 62,32", { w: 4 });
    if (rays) for (const d of [-158, -124, -90, -56, -22]) { const q = d * Math.PI / 180; P(x, `M${262 + Math.cos(q) * 104},${-128 + Math.sin(q) * 98}L${262 + Math.cos(q) * 126},${-128 + Math.sin(q) * 120}`, { s: "#f1b93f", w: 7 }); }
    P(x, RR(174, -40, 178, 128, 12), { f: CREAM, w: 6 }); P(x, RR(246, -40, 32, 128, 3), { f: RED, w: 4 }); P(x, RR(160, -62, 206, 38, 11), { f: "#fff", w: 6 }); P(x, RR(246, -62, 32, 38, 3), { f: RED, w: 4 });
    x.save(); x.translate(262, -138); x.scale(1.22, 1.22); ART[g](x); x.restore();
    P(x, "M124,-4C156,-20 200,8 234,42C266,76 238,108 200,102C166,96 142,80 126,64Z", { f: GRN, w: 6 }); P(x, "M150,-6C176,-28 214,-14 204,4C196,18 170,22 152,20", { f: GRN, w: 6 });
    puff(x, [[104, -30, 20], [111, -4, 21], [118, 24, 21], [126, 52, 20]], "#fff", 6); x.restore();
  };
  const pill = (x, str, a, b, w, h, size, f = YEL, col = INK) => { P(x, RR(a, b, w, h, h / 2 - 2), { f, w: 5, j: 1.5, tex: 0.7 }); x.fillStyle = col; x.textAlign = "center"; x.textBaseline = "middle"; ink(x, fit(x, str, w - 44, size), a + w / 2, b + h / 2 + 2); x.textBaseline = "alphabetic"; };
  const say = (r, name) => `${name ? t("forn", { n: r.n + (LANG === "ko" && r.c ? " " + r.c : "") }) + "\n" : ""}${name ? pick(SAY[r.a[1]]) : pick(SAY[r.a[1]]).replace("\n", " ")}\n${t("forme")}`;
  const text = (x, s, a, y, w, size, col = INK, al = "center", halo = "#fff") => { x.textAlign = al; const o = fit(x, s, w, size); if (halo) { x.lineJoin = "round"; x.strokeStyle = halo; x.lineWidth = Math.max(7, size * 0.17); x.strokeText(o, a, y); } x.fillStyle = col; ink(x, o, a, y); return x.measureText(o).width; };
  const DARK = "#7b655d";
  const draw = async (r) => {
    const W = 1080, H = 1350, [c, x] = canvas(W, H), m = M[r.m], g = G[r.g], im = await load(`img/santa/${m[0]}.webp`), who = t("of", { n: r.n }), line = say(r, true);
    await fonts(who + line + mname(m) + rowsOf(r).flat().join("") + t("cta") + t("fan") + "a2osoul-tracker.com MERRY CHRISTMAS·");
    scene(x, W, H, r.m * 31 + r.g + 11); tree(x, 66, 214, 0.62); tree(x, W - 70, 196, 0.54);
    text(x, "A2O SOUL · MERRY CHRISTMAS", W / 2, 62, W - 340, 25, "#d1524d"); text(x, who, W / 2, 130, W - 330, 56);
    const px = 72, py = 256, pw = 456, ph = 570; photo(x, im, px, py, pw, ph); hatOn(x, m[0], px, py, pw, ph);
    give(x, 532, 716, 1, r.g); bubble(x, line, 606, 232, 384, 180, 536, 424, 46); pill(x, pick(g[1]), 574, 832, 446, 72, 35);
    text(x, mname(m), 300, 922, 450, 74); rows(x, r, 72, 957, W - 144, 66, 33); pill(x, `${t("cta")}  a2osoul-tracker.com`, 72, 1192, W - 144, 72, 34, LAV, "#fff"); text(x, t("fan"), W / 2, 1328, W - 160, 22, DARK, "center", null);
    return c;
  };
  const wide = async (r) => {  // 링크 미리보기용 (1200×630) — 서버에 30일 보관되니 이름은 안 넣음
    const W = 1200, H = 630, [c, x] = canvas(W, H), m = M[r.m], g = G[r.g]; scene(x, W, H, r.m * 31 + r.g + 11); tree(x, W - 74, 168, 0.55);
    const px = 84, py = 112, pw = 344, ph = 430; photo(x, await load(`img/santa/${m[0]}.webp`), px, py, pw, ph); hatOn(x, m[0], px, py, pw, ph);
    text(x, t("my"), 520, 76, 500, 38, "#d1524d", "left"); text(x, mname(m), 518, 150, 510, 74, INK, "left"); give(x, 440, 462, 0.64, r.g, false); bubble(x, say(r, false), 540, 198, 540, 84, 446, 296, 40);
    text(x, t("left"), 716, 372, 400, 28, DARK, "left"); pill(x, pick(g[1]), 704, 388, 426, 74, 40); pill(x, t("cta"), 704, 478, 426, 62, 33, LAV, "#fff"); text(x, "a2osoul-tracker.com · " + t("fan"), W / 2, 612, W - 160, 21, DARK, "center", null);
    return c;
  };
  // 🛷 산타 배송 조회 — 고른 답에 따라 달라지는 지어낸 배송 기록 (팬이 만든 놀이라고 아래에 적음)
  // 동그라미 사진에서 얼굴 가운데 (가로·세로 비율) — 멤버마다 얼굴 높이가 달라 턱이 잘리던 것
  const MID = { alure: [0.53, 0.47], ayden: [0.5, 0.44], gaku: [0.52, 0.49], hansung: [0.43, 0.43], june: [0.51, 0.49], lucien: [0.48, 0.45], moon: [0.48, 0.47], "see-one": [0.48, 0.49], seoha: [0.39, 0.46], sono: [0.5, 0.68], sora: [0.45, 0.48], tai: [0.5, 0.45], teo: [0.48, 0.41], zai: [0.55, 0.47], zet: [0.55, 0.47] };
  const ship = async (r) => {
    const f = (a) => pick(a).replace(/\{n\}/g, r.n), C_ = SHIP.t, g = G[r.g];
    let z = r.m * 131 + r.g * 17 + r.a[0] * 7 + r.a[1] * 5 + r.a[2] * 3 + 11; const rest = M.map((_, i) => i).filter((i) => i !== r.m), o = [];
    for (let i = 0; i < 2; i++) { z = (z * 48271) % 2147483647; o.push(rest.splice(z % rest.length, 1)[0]); }
    const E = [["18:00", o[0], f(C_.r1), f(C_.t1)], ["21:00", o[1], f(C_.r2), f(C_.t2)], ["23:40", r.m, f(C_.r3), f(SHIP.how[r.a[1]])], ["23:50", r.m, f(C_.r3), f(SHIP.was[r.a[0]])], ["23:55", r.m, f(C_.r3), f(SHIP.ate[r.a[2]])]];
    const next = f(r.d >= "2026-12-25" ? C_.ny : C_.tmr);
    await fonts(E.flat().join("") + Object.values(C_).map(f).join("") + M.map(mname).join("") + r.n + pick(g[1]) + t("fan") + next + "No.0123456789");
    const im = {}; for (const e of E) im[e[1]] ||= await load(`img/santa/${M[e[1]][0]}.webp`);
    const W = 1080, X0 = 56, PW = W - 112, fs = 32 * K, lh = fs * 1.24, tx = X0 + 190, tmp = canvas(10, 10)[1]; tmp.font = `${WT} ${fs}px ${FF}`;
    let y = 500; const R = E.map((e) => { const w = wrap(tmp, e[3], PW - 190 - 44), top = y; y += 56 + w.length * lh + 38; return { e, w, top }; }); const fy = y + 4, PH = fy + 128 - 76, H = 76 + PH + 200;
    const [c, x] = canvas(W, H); scene(x, W, H, r.m * 31 + r.g + 5);
    P(x, RR(X0, 76, PW, PH, 34), { f: CREAM, w: 6, j: 2, tex: 0.5 }); P(x, `M${X0 + 34},76H${X0 + PW - 34}Q${X0 + PW},76 ${X0 + PW},110V204H${X0}V110Q${X0},76 ${X0 + 34},76Z`, { f: RED, w: 6, j: 2, tex: 1 });
    text(x, f(C_.ttl), X0 + 44, 158, PW - 350, 50, "#fff", "left", null); text(x, `No. ${r.d.slice(5).replace("-", "")}-${M[r.m][1]}`, X0 + PW - 40, 154, 290, 29, "#fff", "right", null);
    const info = (k, v, yy) => { text(x, k, X0 + 42, yy, 134, 29, "#8a6f66", "left", null); text(x, v, tx, yy + 2, PW - 190 - 260, 40, INK, "left", null); }; info(f(C_.to), r.n, 284); info(f(C_.item), pick(g[1]), 352);
    x.save(); x.translate(X0 + PW - 142, 312); x.rotate(-0.13); P(x, RR(-106, -46, 212, 92, 20), { s: "#4f9a6c", w: 7, j: 2 }); text(x, f(C_.ok), 0, 15, 180, 42, "#3f8459", "center", null); x.restore();
    P(x, `M${X0 + 38},412Q${X0 + 160},400 ${X0 + PW / 2},412T${X0 + PW - 38},410`, { s: "#dcc9b8", w: 5, j: 3 });
    const ax = X0 + 100; P(x, `M${ax},490V${fy + 20}`, { s: "#e6d5c4", w: 9, j: 2 });
    for (const { e, w, top } of R) {
      const cy = top + 24, q = 46, S = im[e[1]], me = e[1] === r.m; P(x, EL(ax, cy, q + 6), { f: me ? RED : "#cfd9f0", w: 5 });
      if (S) { x.save(); trace(x, pts(EL(ax, cy, q), 1), true); x.clip(); const k = S.width * 0.74, [fx, fy0] = MID[M[e[1]][0]] || [0.5, 0.45]; x.drawImage(S, Math.max(0, Math.min(S.width - k, S.width * fx - k / 2)), Math.max(0, Math.min(S.height - k, S.height * fy0 - k / 2)), k, k, ax - q, cy - q, q * 2, q * 2); x.restore(); }
      if (me) hat(x, ax + 2, cy - 31, 86, -8);
      const tw = text(x, e[0], tx, top + 14, 120, 28, "#d1524d", "left", null) + 16; text(x, `${mname(M[e[1]])} · ${e[2]}`, tx + tw, top + 14, PW - 190 - 44 - tw, 28, "#8a6f66", "left", null);
      x.fillStyle = INK; x.font = `${WT} ${fs}px ${FF}`; w.forEach((l, i) => ink(x, l, tx, top + 64 + i * lh));
    }
    P(x, EL(ax, fy + 28, 42), { f: GRN, w: 6 }); P(x, `M${ax - 17},${fy + 29}L${ax - 4},${fy + 43}L${ax + 19},${fy + 14}`, { s: "#fff", w: 10, j: 1 }); text(x, "00:00", tx, fy + 14, 120, 28, "#3f8459", "left", null); text(x, f(C_.fin), tx, fy + 62, PW - 190 - 44, 41, INK, "left", null);
    text(x, next, W / 2, H - 128, W - 160, 34); text(x, "a2osoul-tracker.com · " + t("fan"), W / 2, H - 26, W - 120, 22, DARK, "center", null);
    return c;
  };
  setFont();
  window.__santa = { draw, ship, wide, M, scene, hat, hatOn, canvas, photo, load, tree, snowman, text, pill, give, ART, P, fonts, INK };  // 미리보기·링크 이미지 만들 때 사용

  // ---- 화면
  const app = $("app"), show = (...n) => { app.replaceChildren(...n.filter((x) => x != null)); scrollTo(0, 0); };
  let cur = null; try { cur = JSON.parse(ls.get("santa_res") || "null"); } catch (_) { cur = null; }
  const ok = (r) => r && M[r.m] && G[r.g] && Array.isArray(r.a) && r.a.length === 3 && r.a.every((v, i) => A[i][v]);
  if (!ok(cur)) cur = null;
  let ans = [], call = ls.get("santa_call") ?? "누나", nm = (cur && cur.n) || "", at = "home", keepLink = null;
  const doodle = (cls) => { const [c, x] = canvas(620, 400); c.className = cls; c.setAttribute("aria-hidden", "true"); sd = 4242; tree(x, 134, 372, 1.3); snowman(x, 508, 372, 1.35); x.save(); x.translate(-56, 270); x.scale(1.12, 1.12); P(x, RR(254, -40, 178, 128, 12), { f: CREAM, w: 6 }); P(x, RR(326, -40, 32, 128, 3), { f: RED, w: 4 }); P(x, RR(240, -62, 206, 38, 11), { f: "#fff", w: 6 }); P(x, RR(326, -62, 32, 38, 3), { f: RED, w: 4 }); P(x, "M342,-62C300,-122 262,-86 342,-62C422,-86 384,-122 342,-62Z", { f: RED, w: 5 }); x.restore(); return c; };
  const home = () => {
    at = "home";     const er = el("p", { class: "need", id: "nmErr", role: "alert" }), inp = el("input", { id: "nm", "aria-required": "true", "aria-describedby": "nmErr", maxlength: "14", autocomplete: "off", placeholder: t("ph") }); inp.value = nm; inp.oninput = () => { nm = inp.value; er.textContent = ""; };
    const f = el("form", {}, el("label", { for: "nm" }, t("name")), inp, er, LANG === "ko" ? el("div", { class: "call", role: "group", "aria-label": "산타가 부르는 말" }, ...[["누나", "누나"], ["형", "형"], ["", "이름만"]].map(([v, l]) => el("button", { type: "button", "aria-pressed": String(call === v), onclick: (e) => { call = v; ls.set("santa_call", v); e.currentTarget.parentNode.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); } }, l))) : null, el("button", { class: "pri" }, t("start")));
    f.onsubmit = (e) => { e.preventDefault(); nm = inp.value.trim().slice(0, 14); if (!nm) { er.textContent = t("need"); inp.focus(); return; } if (!OPEN()) return closed(); ans = []; ev("act:santa.start"); ask(0); };
    show(doodle("hero"), el("h1", {}, t("title")), el("p", { class: "sub" }, t("sub")), f, el("p", { class: "foot" }, t("until")), el("p", { class: "foot", style: "margin-top:4px" }, t("foot")));
  };
  const closed = () => { at = "closed"; show(doodle("hero"), el("h1", {}, t("end")), el("p", { class: "sub" }, t("endsub")), el("a", { class: "btn pri", href: "./#play/like" }, t("like"))); };
  const ask = (i) => {
    at = i; show(el("p", { class: "n" }, `${i + 1} / 3`), el("h2", { class: "q" }, t(i ? "q" + i : XMAS() ? "q0x" : "q0")),
      el("div", { class: "opts" }, ...A[i].map((o, v) => el("button", { type: "button", onclick: () => { ans[i] = v; i < 2 ? ask(i + 1) : meet(); } }, el("span", {}, pick(o[1]))))));
  };
  const rand = (n) => { const u = new Uint32Array(1); crypto.getRandomValues(u); return u[0] % n; };
  // SANTA_AGAIN_V1 (12/24): 횟수 제한 없이 다시 뽑기 — 이미 만난 산타는 빼고, 다 만나면 처음부터
  let seen = []; try { seen = JSON.parse(ls.get("santa_seen") || "[]"); } catch (_) { seen = []; }
  seen = Array.isArray(seen) ? seen.filter((x) => M.some((m) => m[0] === x)) : []; if (cur && !seen.includes(M[cur.m][0])) seen.push(M[cur.m][0]);
  const again = () => { if (!OPEN()) return closed(); ans = [...cur.a]; ev("act:santa.again"); scrollTo(0, 0); meet(); };
  const meet = () => {
    at = "wait"; if (seen.length >= M.length) seen = [];
    const left = M.map((_, i) => i).filter((i) => !seen.includes(M[i][0]) && !(cur && i === cur.m)), m = left[rand(left.length)]; let g = rand(G.length);
    if (cur) while (g === cur.g) g = rand(G.length);
    seen.push(M[m][0]); ls.set("santa_seen", JSON.stringify(seen));
    cur = { d: today, m, g, a: [...ans], n: nm, c: call }; ls.set("santa_res", JSON.stringify(cur)); ev("act:santa.done"); ev("act:santa.m_" + M[m][0]);
    show(el("div", { class: "wait", role: "status" }, doodle("shake"), t("wait"))); setTimeout(result, 1300);
  };
  const result = async () => {
    at = "result"; const r = cur, m = M[r.m], L0 = LANG, c = await draw(r), c2 = await ship(r); if (at !== "result" || LANG !== L0) return;
    keepLink = null;
    const blob = await new Promise((o) => c.toBlob(o, "image/png")), file = new File([blob], `a2osoul-santa-${m[0]}.png`, { type: "image/png" });
    const blob2 = await new Promise((o) => c2.toBlob(o, "image/png")), files = [file, new File([blob2], `a2osoul-santa-${m[0]}-delivery.png`, { type: "image/png" })];
    const txt = "🎅 " + t("text", { m: mname(m), g: `${G[r.g][0]} ${pick(G[r.g][1])}` }), msg = el("p", { class: "tip msg", role: "status" });
    const link = () => (keepLink ||= wide(r).then((w) => fetch("https://push.a2osoul-tracker.com/share", { method: "POST", headers: { "Content-Type": "application/json", "X-Device": (ls.get("dev") || "x").replace(/"/g, "") }, body: JSON.stringify({ image: w.toDataURL("image/jpeg", 0.86), title: txt, url: URL_ }) }))
      .then((q) => (q.ok ? q.json() : {})).then((j) => j.url || URL_).catch(() => URL_));
    const save = async () => {
      ev("act:share.santa");
      if (PHONE && navigator.canShare && navigator.canShare({ files })) { try { await navigator.share({ files }); return; } catch (e) { if (e.name === "AbortError") return; } }
      files.forEach((q, i) => setTimeout(() => el("a", { href: URL.createObjectURL(q), download: q.name }).click(), i * 400));
    };
    const tweet = async () => {
      ev("act:share.santa_x");
      // SANTA_SHARE_V1 (12/24): 휴대폰은 공유 창에서 X를 고르면 사진이 같이 올라감 (X 글쓰기 링크엔 사진을 못 붙임). 글이 빠지는 경우를 위해 복사도 해 둠
      if (PHONE && navigator.canShare && navigator.canShare({ files })) {
        const body = `${txt}\n${t("you")}\n\n#A2OSOUL #A2O_SOUL #에이투오소울 #에투소\n${URL_}`;
        try { navigator.clipboard.writeText(body).catch(() => {}); } catch (_) { /* 복사 안 되면 넘어감 */ }
        msg.textContent = t("xhint");
        try { await navigator.share({ files, text: body }); return; } catch (e) { if (e.name === "AbortError") return; }
      }
      const w = window.open("", "_blank");  // 누른 순간 창부터 (팝업 차단 피하기)
      const go = "https://x.com/intent/tweet?text=" + encodeURIComponent(`${txt}\n${t("you")}\n\n#A2OSOUL #A2O_SOUL #에이투오소울 #에투소`) + "&url=" + encodeURIComponent(await link());
      if (w) w.location.href = go; else location.href = go;
    };
    const copy = async () => { ev("act:share.santa_link"); try { await navigator.clipboard.writeText(URL_); msg.textContent = t("copied"); } catch (_) { msg.textContent = URL_; } };
    const rowsT = rowsOf(r).map((q) => `${q[1]}: ${q[2]}`).join(", ");
    const appOk = !NATIVE && PHONE && !(/android/i.test(UA) && LANG === "zh");
    show(el("img", { class: "cardimg", src: URL.createObjectURL(blob), width: "1080", height: "1350", alt: `${r.n ? t("of", { n: r.n }) : t("my")}: ${mname(m)}. ${rowsT}` }),
      OPEN() ? el("div", { class: "again" }, el("button", { type: "button", class: "sec", onclick: again }, t("again")), el("p", { class: "tip" }, t(seen.length >= M.length ? "all" : "seen", { k: seen.length, a: M.length }))) : null,
      el("h2", { class: "chat-h" }, pick(SHIP.t.h)), el("img", { class: "cardimg", src: URL.createObjectURL(blob2), width: String(c2.width), height: String(c2.height), alt: pick(SHIP.t.ttl) }),
      PHONE ? el("p", { class: "tip" }, t(NATIVE && /iPhone|iPad/.test(UA) ? "upd" : "hold")) : el("p", { class: "tip" }),
      el("div", { class: "act" }, el("button", { type: "button", class: "pri", style: "margin:0", onclick: tweet }, t("x")), el("button", { type: "button", class: "sec", onclick: save }, t("save")), el("button", { type: "button", class: "ghost", onclick: copy }, t("copy"))), msg,
      !OPEN() || today >= "2026-12-25" ? el("p", { class: "tip" }, t(OPEN() ? "last" : "end")) : null,
      appOk ? el("div", { class: "appbox" }, el("img", { src: "icons/icon-192.png", alt: "" }), el("div", {}, t("app")), el("a", { class: "btn", href: "app", onclick: () => ev("act:santa.app") }, t("get"))) : null,
      el("a", { class: "more", href: "./#play/like" }, t("like")), el("p", { class: "foot" }, t("foot")));
  };
  const render = () => {
    document.documentElement.lang = LANG; document.title = `${t("title")} · SOUL Tracker`;
    if (at === "wait") return; if (typeof at === "number") return ask(at);
    if (cur && (cur.d === today || !OPEN())) result(); else if (!OPEN()) closed(); else home();
  };
  const sel = $("lang"); LS.forEach((l) => sel.append(el("option", { value: l }, NAMES[l]))); sel.value = LANG;
  sel.onchange = () => { LANG = sel.value; setFont(); ls.set("lang", LANG); render(); };
  render();
})();
