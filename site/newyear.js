// NEWYEAR_V1 (12/31) 🌅 2027 신년운세 (12/31~1/3) — 손그림 부분은 santa.js와 같은 코드. 문구는 [ko,en,ja,zh,es,id,th,pt,fil,vi] 순서
(() => {
  const LS = ["ko","en","ja","zh","es","id","th","pt","fil","vi"];
  const T = {
    title: ["2027 신년운세","2027 New Year Fortune","2027年 新年運勢","2027 新年运势","Fortuna 2027","Ramalan Tahun Baru 2027","ดวงปีใหม่ 2027","Sorte de Ano Novo 2027","2027 New Year Fortune","Vận may năm mới 2027"],
    sub: ["복주머니를 고르면 A2O SOUL 멤버가 새해 운세를 전해 줘요","Pick a lucky pouch and an A2O SOUL member brings your fortune","福袋を選ぶと、A2O SOULのメンバーが新年の運勢を届けてくれます","选一个福袋，A2O SOUL 成员为你送上新年运势","Elige una bolsita de la suerte y un miembro de A2O SOUL te traerá tu fortuna","Pilih kantong hoki dan member A2O SOUL akan membawakan ramalanmu","เลือกถุงโชคดี แล้วเมมเบอร์ A2O SOUL จะนำคำทำนายมาให้","Escolha um saquinho da sorte e um membro do A2O SOUL trará a sua sorte","Pumili ng lucky pouch at dadalhin ng A2O SOUL member ang fortune mo","Chọn một túi may mắn, thành viên A2O SOUL sẽ mang vận may đến cho bạn"],
    name: ["카드에 넣을 이름","Name for your card","カードに入れる名前","写在卡片上的名字","Nombre para tu tarjeta","Nama untuk kartumu","ชื่อที่จะใส่ในการ์ด","Nome para o seu cartão","Pangalan para sa card mo","Tên ghi trên thiệp"],
    ph: ["닉네임","Nickname","ニックネーム","昵称","Apodo","Nama panggilan","ชื่อเล่น","Apelido","Palayaw","Biệt danh"],
    need: ["닉네임을 써 주세요","Please enter a nickname","ニックネームを入力してください","请填写昵称","Escribe un apodo","Isi nama panggilanmu dulu","กรุณาใส่ชื่อเล่น","Escreva um apelido","Ilagay ang palayaw mo","Hãy nhập biệt danh"],
    start: ["복주머니 고르러 가기","Pick a lucky pouch","福袋を選びに行く","去选福袋","Elegir una bolsita","Pilih kantong hoki","ไปเลือกถุงโชคดี","Escolher um saquinho","Pumili ng lucky pouch","Đi chọn túi may mắn"],
    until: ["1/3 23:59까지 뽑을 수 있어요 (한국 시간)","Open until Jan 3, 23:59 KST","1/3 23:59（韓国時間）まで引けます","1/3 23:59 前可抽取（韩国时间）","Hasta el 3 de enero, 23:59 KST","Sampai 3 Jan, 23:59 KST","ถึง 3 ม.ค. 23:59 น. (เวลาเกาหลี)","Até 3/1, 23:59 KST","Hanggang Ene 3, 23:59 KST","Đến 23:59 ngày 3/1 (giờ Hàn Quốc)"],
    end: ["2027 신년운세가 끝났어요","The 2027 fortunes are closed","2027年の新年運勢は終了しました","2027 新年运势已结束","La Fortuna 2027 ha terminado","Ramalan 2027 sudah berakhir","ดวงปีใหม่ 2027 ปิดแล้ว","A Sorte 2027 terminou","Tapos na ang 2027 fortune","Vận may 2027 đã kết thúc"],
    endsub: ["함께해 주셔서 고마워요. 새해에도 행복한 덕질 하세요!","Thanks for joining. Have a happy fan year!","ご参加ありがとうございました。今年も楽しい推し活を！","谢谢参与，新的一年也要快乐追星！","Gracias por participar. ¡Feliz año de fan!","Terima kasih sudah ikut. Selamat fangirling tahun ini!","ขอบคุณที่ร่วมสนุก ขอให้เป็นติ่งอย่างมีความสุขนะ!","Obrigado por participar. Um ótimo ano de fã!","Salamat sa pagsali. Masayang fan year sa iyo!","Cảm ơn bạn đã tham gia. Chúc năm mới đu idol thật vui!"],
    bday: ["🎂 오늘은 SEOHA의 생일이에요!","🎂 Today is SEOHA's birthday!","🎂 今日はSEOHAの誕生日です！","🎂 今天是 SEOHA 的生日！","🎂 ¡Hoy es el cumpleaños de SEOHA!","🎂 Hari ini ulang tahun SEOHA!","🎂 วันนี้วันเกิด SEOHA!","🎂 Hoje é aniversário do SEOHA!","🎂 Birthday ni SEOHA ngayon!","🎂 Hôm nay là sinh nhật SEOHA!"],
    hbd: ["HAPPY BIRTHDAY SEOHA!"],
    q0: ["마음에 드는 복주머니를 골라요","Pick the pouch you like","好きな福袋を選んでください","选一个喜欢的福袋","Elige la bolsita que más te guste","Pilih kantong yang kamu suka","เลือกถุงที่ชอบได้เลย","Escolha o saquinho que preferir","Piliin ang gusto mong pouch","Chọn chiếc túi bạn thích"],
    wait: ["복주머니를 여는 중…","Opening your pouch…","福袋を開けています…","正在打开福袋…","Abriendo tu bolsita…","Membuka kantongmu…","กำลังเปิดถุง…","Abrindo o saquinho…","Binubuksan ang pouch…","Đang mở túi…"],
    of: ["{n}님의 2027 신년운세","{n}'s 2027 Fortune","{n}さんの2027年 新年運勢","{n} 的 2027 新年运势","Fortuna 2027 de {n}","Ramalan 2027 untuk {n}","ดวงปี 2027 ของ {n}","Sorte 2027 de {n}","2027 Fortune ni {n}","Vận may 2027 của {n}"],
    my: ["나의 2027 신년운세","My 2027 Fortune","私の2027年 新年運勢","我的 2027 新年运势","Mi Fortuna 2027","Ramalan 2027-ku","ดวงปี 2027 ของฉัน","Minha Sorte 2027","Ang 2027 Fortune ko","Vận may 2027 của tôi"],
    food: ["행운의 음식","Lucky food","ラッキーフード","幸运食物","Comida de la suerte","Makanan hoki","อาหารนำโชค","Comida da sorte","Lucky food","Món may mắn"],
    song: ["행운의 곡","Lucky song","ラッキーソング","幸运歌曲","Canción de la suerte","Lagu hoki","เพลงนำโชค","Música da sorte","Lucky song","Bài hát may mắn"],
    num: ["행운의 숫자","Lucky number","ラッキーナンバー","幸运数字","Número","Angka hoki","เลขนำโชค","Número","Lucky number","Số may mắn"],
    cta: ["내 신년운세 보기","Get your fortune","自分の運勢を見る","来看你的运势","Mira tu fortuna","Lihat ramalanmu","ดูดวงของคุณ","Veja a sua sorte","Tingnan ang sa iyo","Xem vận may của bạn"],
    fan: ["팬이 만든 재미용 운세예요 · 멤버가 실제로 한 말이 아니에요","Fan-made, just for fun · not a real quote from the member","ファンが作ったお遊びの運勢です・メンバー本人の言葉ではありません","粉丝自制趣味运势 · 并非成员本人发言","Hecho por fans, solo por diversión · no es una frase real del miembro","Buatan fans, sekadar seru-seruan · bukan ucapan asli member","แฟนคลับทำเพื่อความสนุก · ไม่ใช่คำพูดจริงของเมมเบอร์","Feito por fã, só por diversão · não é uma fala real do membro","Gawa ng fan, pampasaya lang · hindi totoong sinabi ng member","Fan làm cho vui · không phải lời nói thật của thành viên"],
    again: ["🌅 다른 복주머니 열기","🌅 Open another pouch","🌅 別の福袋を開ける","🌅 再开一个福袋","🌅 Abrir otra bolsita","🌅 Buka kantong lain","🌅 เปิดถุงอื่น","🌅 Abrir outro saquinho","🌅 Magbukas ng iba pa","🌅 Mở túi khác"],
    seen: ["지금까지 만난 멤버 {k}/{a}명","Members met: {k}/{a}","会ったメンバー {k}/{a}人","已遇见 {k}/{a} 位成员","Miembros conocidos: {k}/{a}","Member yang sudah datang: {k}/{a}","เจอเมมเบอร์แล้ว {k}/{a} คน","Membros conhecidos: {k}/{a}","Mga member na nakilala: {k}/{a}","Đã gặp {k}/{a} thành viên"],
    all: ["멤버 {a}명을 모두 만났어요!","You met all {a} members!","メンバー{a}人全員に会いました！","{a} 位成员全都遇见了！","¡Conociste a los {a} miembros!","Kamu sudah bertemu semua {a} member!","เจอเมมเบอร์ครบ {a} คนแล้ว!","Você conheceu todos os {a} membros!","Nakilala mo na ang lahat ng {a} member!","Bạn đã gặp đủ {a} thành viên!"],
    hold: ["이미지를 길게 눌러도 저장돼요","You can also press and hold the image to save it","画像を長押ししても保存できます","长按图片也可以保存","También puedes mantener pulsada la imagen para guardarla","Tekan lama gambar untuk menyimpan","กดค้างที่รูปเพื่อบันทึกได้","Você também pode segurar a imagem para salvar","Pindutin nang matagal ang larawan para i-save","Nhấn giữ ảnh để lưu"],
    save: ["이미지 저장","Save image","画像を保存","保存图片","Guardar imagen","Simpan gambar","บันทึกรูป","Salvar imagem","I-save ang larawan","Lưu ảnh"],
    x: ["X에 올리기","Post on X","Xに投稿","发到 X","Publicar en X","Bagikan ke X","โพสต์ลง X","Postar no X","I-post sa X","Đăng lên X"],
    xhint: ["공유 창에서 X를 골라 주세요. 글은 복사해 뒀으니 비어 있으면 붙여넣기!","Pick X in the share menu. The text is copied, so paste it if it's missing!","共有メニューでXを選んでください。文章はコピー済みなので、入っていなければ貼り付けてください！","请在分享菜单中选择 X。文字已复制，如果没有显示请粘贴！","Elige X en el menú para compartir. El texto está copiado: pégalo si no aparece.","Pilih X di menu berbagi. Teks sudah disalin, tempel kalau belum muncul!","เลือก X ในเมนูแชร์ คัดลอกข้อความไว้แล้ว ถ้าไม่ขึ้นให้วางได้เลย!","Escolha o X no menu de compartilhar. O texto já foi copiado: cole se não aparecer!","Piliin ang X sa share menu. Nakopya na ang text, i-paste kung wala!","Chọn X trong menu chia sẻ. Nội dung đã được sao chép, hãy dán nếu chưa có!"],
    copy: ["링크 복사","Copy link","リンクをコピー","复制链接","Copiar enlace","Salin tautan","คัดลอกลิงก์","Copiar link","Kopyahin ang link","Sao chép liên kết"],
    copied: ["링크를 복사했어요","Link copied","リンクをコピーしました","链接已复制","Enlace copiado","Tautan disalin","คัดลอกลิงก์แล้ว","Link copiado","Nakopya ang link","Đã sao chép liên kết"],
    text: ["나의 2027 신년운세: {f}! {m} 복주머니에서 나왔어요","My 2027 fortune from {m}: {f}!","{m}がくれた2027年の運勢：{f}！","{m} 送来的 2027 运势：{f}！","Mi fortuna 2027 con {m}: ¡{f}!","Ramalan 2027-ku dari {m}: {f}!","ดวงปี 2027 ของฉันจาก {m}: {f}!","Minha sorte 2027 com {m}: {f}!","Ang 2027 fortune ko mula kay {m}: {f}!","Vận may 2027 của tôi từ {m}: {f}!"],
    you: ["다들 누구 나왔어?","Who did you get?","あなたは誰だった？","你抽到了谁？","¿Quién te tocó a ti?","Kamu dapat siapa?","แล้วคุณได้ใคร?","E você, quem tirou?","Ikaw, sino ang nakuha mo?","Còn bạn, bạn gặp ai?"],
    app: ["음방 시작과 투표 마감을 알림으로 받아 보세요","Get alerts for music shows and vote deadlines","音楽番組の開始と投票締切を通知でお知らせ","打歌节目开始、投票截止都会提醒你","Avisos de programas musicales y cierres de votación","Notifikasi acara musik dan batas voting","แจ้งเตือนรายการเพลงและเวลาปิดโหวต","Avisos de programas musicais e fim das votações","Alerto para sa music shows at deadline ng boto","Nhận thông báo chương trình âm nhạc và hạn bình chọn"],
    gold: ["황금 복주머니 · 앱 전용","Golden pouch · app only","金の福袋・アプリ限定","金色福袋 · App 专属","Bolsita dorada · solo en la app","Kantong emas · khusus aplikasi","ถุงทอง · เฉพาะในแอป","Saquinho dourado · só no app","Golden pouch · sa app lang","Túi vàng · chỉ có trong app"],
    goldin: ["황금 복주머니","Golden pouch","金の福袋","金色福袋","Bolsita dorada","Kantong emas","ถุงทอง","Saquinho dourado","Golden pouch","Túi vàng"],
    lock: ["황금 복주머니는 ON:SOUL 앱에서 열려요. 별이 가득한 황금 카드가 나와요! 앱이 있으면 앱 첫 화면에서 신년운세를 눌러 주세요.","The golden pouch opens in the ON:SOUL app and gives a gold card full of stars! Already have the app? Tap New Year Fortune on its home screen.","金の福袋はON:SOULアプリで開きます。星いっぱいの金のカードが出ます！アプリをお持ちの方は、アプリのホームから新年運勢をタップしてください。","金色福袋要在 ON:SOUL App 里打开，会出现满是星星的金色卡片！已安装的话，请在 App 首页点击新年运势。","La bolsita dorada se abre en la app ON:SOUL y trae una tarjeta dorada llena de estrellas. ¿Ya tienes la app? Toca Fortuna 2027 en su inicio.","Kantong emas dibuka di aplikasi ON:SOUL dan berisi kartu emas penuh bintang! Sudah punya aplikasinya? Ketuk Ramalan Tahun Baru di beranda.","ถุงทองเปิดได้ในแอป ON:SOUL จะได้การ์ดทองที่เต็มไปด้วยดาว! มีแอปแล้วให้แตะดวงปีใหม่ที่หน้าแรกของแอป","O saquinho dourado abre no app ON:SOUL e traz um cartão dourado cheio de estrelas! Já tem o app? Toque em Sorte de Ano Novo na tela inicial.","Sa ON:SOUL app nagbubukas ang golden pouch, may gold card na puno ng stars! May app ka na? I-tap ang New Year Fortune sa home nito.","Túi vàng mở trong app ON:SOUL và có thiệp vàng đầy sao! Đã có app? Chạm vào Vận may năm mới ở trang chủ của app."],
    get: ["앱 받기","Get app","入手","获取","Obtener","Dapatkan","รับแอป","Baixar","Kunin","Tải app"],
    home: ["ON:SOUL 둘러보기","Visit ON:SOUL","ON:SOULを見る","逛逛 ON:SOUL","Ver ON:SOUL","Kunjungi ON:SOUL","ไปที่ ON:SOUL","Ver o ON:SOUL","Bisitahin ang ON:SOUL","Ghé ON:SOUL"],
    foot: ["팬이 만든 재미용 놀이예요","Just for fun, made by a fan","ファンが作ったお遊びです","粉丝制作的小游戏","Un juego hecho por fans","Hanya untuk seru-seruan, buatan fans","เกมสนุก ๆ จากแฟนคลับ","Brincadeira feita por fã","Pampasaya lang na gawa ng fan","Trò vui do fan làm"]
  };
  const F = [
    ["기다리던 소식이 먼저 찾아오는 해","The news you've waited for finds you first","待っていた知らせが届く年","等待的好消息会主动找上门的一年","La noticia que esperas llegará a ti","Kabar yang kamu tunggu akan datang","ปีที่ข่าวดีที่รอจะมาหาเอง","A notícia que você espera vai chegar","Darating ang balitang hinihintay mo","Tin vui bạn chờ sẽ tự tìm đến"],
    ["웃을 일이 하루에 하나씩 생기는 해","A year with a reason to smile every day","毎日ひとつ笑えることがある年","每天都有一件开心事的一年","Un motivo para sonreír cada día","Setiap hari ada alasan untuk tersenyum","ปีที่มีเรื่องให้ยิ้มทุกวัน","Um motivo para sorrir todo dia","May dahilan para ngumiti araw-araw","Mỗi ngày đều có chuyện để cười"],
    ["좋아하는 마음이 더 단단해지는 해","A year your love grows even stronger","好きな気持ちがもっと強くなる年","喜欢的心意更加坚定的一年","Tu cariño se hará aún más fuerte","Rasa sayangmu makin kuat","ปีที่ความรักยิ่งมั่นคง","Seu carinho ficará ainda mais forte","Lalong titibay ang pagmamahal mo","Tình yêu của bạn càng thêm bền chặt"],
    ["뜻밖의 순간에 행운이 오는 해","Luck arrives when you least expect it","思いがけない瞬間に幸運が来る年","好运在意外时刻降临的一年","La suerte llega cuando menos la esperas","Hoki datang di saat tak terduga","ปีที่โชคมาแบบไม่ทันตั้งตัว","A sorte chega quando você menos espera","Darating ang swerte nang di inaasahan","May mắn đến vào lúc bất ngờ"],
    ["시작만 하면 술술 풀리는 해","Just start, and it all falls into place","始めればすらすら進む年","只要开始就会一路顺利的一年","Solo empieza y todo fluirá","Mulai saja, semuanya akan lancar","แค่เริ่ม ทุกอย่างก็ราบรื่น","É só começar que tudo flui","Simulan mo lang, magiging maayos lahat","Chỉ cần bắt đầu, mọi thứ sẽ suôn sẻ"],
    ["좋은 사람이 곁에 모이는 해","A year good people gather around you","いい人がそばに集まる年","好人都聚到你身边的一年","Gente buena se reunirá a tu lado","Orang-orang baik berkumpul di sekitarmu","ปีที่คนดี ๆ มาอยู่รอบตัว","Gente boa vai se reunir ao seu redor","Mabubuting tao ang lalapit sa iyo","Người tốt sẽ tụ lại bên bạn"],
    ["걱정은 작아지고 웃음은 커지는 해","Smaller worries, bigger laughs","心配は小さく、笑顔は大きくなる年","烦恼变小、笑容变大的一年","Menos preocupaciones y más risas","Khawatir mengecil, tawa membesar","กังวลน้อยลง หัวเราะมากขึ้น","Menos preocupação e mais risadas","Mas kaunting alala, mas maraming tawa","Bớt lo âu, thêm tiếng cười"],
    ["밥도 잘 먹고 잠도 잘 자는 해","A year of good meals and good sleep","よく食べてよく眠れる年","吃得香、睡得好的一年","Comerás bien y dormirás mejor","Makan enak dan tidur nyenyak","ปีที่กินอิ่มนอนหลับ","Boa comida e bom sono o ano todo","Masarap ang kain, mahimbing ang tulog","Ăn ngon ngủ kỹ cả năm"],
    ["작년의 나보다 한 뼘 더 크는 해","You'll grow past last year's you","去年の自分よりひと回り成長する年","比去年的自己更进一步的一年","Crecerás más que el año pasado","Kamu tumbuh lebih dari tahun lalu","ปีที่เติบโตกว่าปีก่อน","Você vai crescer mais que no ano passado","Mas lalago ka kaysa noong nakaraang taon","Bạn sẽ trưởng thành hơn năm ngoái"],
    ["운이 늦게 와도 크게 오는 해","Your luck may be late, but it'll be big","運は遅れても大きく来る年","好运来得晚却来得大的一年","La suerte tarda, pero llega en grande","Hoki datang telat, tapi besar","โชคมาช้าแต่มาก้อนใหญ่","A sorte demora, mas vem grande","Mahuli man ang swerte, malaki naman","May mắn đến muộn nhưng đến lớn"],
    ["좋아하는 노래가 자꾸 들리는 해","You'll hear your favorite songs everywhere","好きな歌があちこちで聞こえる年","到处都能听到爱歌的一年","Oirás tus canciones favoritas en todas partes","Lagu favoritmu terdengar di mana-mana","ปีที่ได้ยินเพลงโปรดทุกที่","Suas músicas favoritas vão tocar em todo lugar","Maririnig mo kahit saan ang paborito mong kanta","Đi đâu cũng nghe bài hát bạn thích"],
    ["사진첩이 행복한 날로 가득 차는 해","Your photo album fills with happy days","アルバムが幸せな日でいっぱいになる年","相册装满幸福日子的一年","Tu álbum se llenará de días felices","Albummu penuh dengan hari bahagia","ปีที่อัลบั้มเต็มไปด้วยวันดี ๆ","Seu álbum vai se encher de dias felizes","Mapupuno ng masasayang araw ang album mo","Album ảnh đầy ắp ngày hạnh phúc"]
  ];
  const LUCK = [["티켓팅운","Ticketing","チケット運","抢票运","Entradas","Tiket","ดวงบัตร","Ingressos","Ticketing","Săn vé"],["포카운","Photocards","トレカ運","小卡运","Photocards","Photocard","ดวงการ์ด","Photocards","Photocards","Card"],["팬싸운","Fansign","サイン会運","签售运","Fansign","Fansign","ดวงแฟนไซน์","Fansign","Fansign","Fansign"],["지갑운","Wallet","お財布運","钱包运","Cartera","Dompet","ดวงเงิน","Carteira","Wallet","Ví tiền"],["건강운","Health","健康運","健康运","Salud","Kesehatan","สุขภาพ","Saúde","Kalusugan","Sức khỏe"]];
  const FOOD = [["떡국","Tteokguk","トックク","年糕汤","Tteokguk","Tteokguk","ต็อกกุก","Tteokguk","Tteokguk","Canh tteokguk"],["치킨","Fried chicken","チキン","炸鸡","Pollo frito","Ayam goreng","ไก่ทอด","Frango frito","Fried chicken","Gà rán"],["귤","Tangerines","みかん","橘子","Mandarinas","Jeruk","ส้ม","Tangerinas","Dalandan","Quýt"],["붕어빵","Bungeoppang","プンオパン","鲷鱼烧","Bungeoppang","Bungeoppang","บุงออปัง","Bungeoppang","Bungeoppang","Bánh cá"],["국밥","Gukbap","クッパ","汤饭","Gukbap","Gukbap","กุกบับ","Gukbap","Gukbap","Cơm canh gukbap"],["떡볶이","Tteokbokki","トッポッキ","辣炒年糕","Tteokbokki","Tteokbokki","ต็อกบกกี","Tteokbokki","Tteokbokki","Tteokbokki"],["짜장면","Jjajangmyeon","ジャージャー麺","炸酱面","Jjajangmyeon","Jjajangmyeon","จาจังมยอน","Jjajangmyeon","Jjajangmyeon","Mì tương đen"],["딸기 케이크","Strawberry cake","いちごケーキ","草莓蛋糕","Pastel de fresa","Kue stroberi","เค้กสตรอว์เบอร์รี","Bolo de morango","Strawberry cake","Bánh kem dâu"]];
  const SONG = ["SUPERSTAR", "Dancing in the Dark"];
  const M = [["moon", "MOON", "문"], ["sora", "SORA", "소라"], ["seoha", "SEOHA", "서하"], ["teo", "TEO", "테오"], ["gaku", "GAKU", "가쿠"], ["june", "JUNE", "준"], ["hansung", "HANSUNG", "한성"], ["lucien", "LUCIEN", "루시엔"], ["see-one", "SEE-ONE", "시원"], ["alure", "ALURE", "알루어"], ["tai", "TAI", "타이"], ["sono", "SONO", "소노"], ["zai", "ZAI", "자이"], ["ayden", "AYDEN", "에이든"], ["zet", "ZET", "제트"]];
  const NAMES = { ko: "한국어", en: "English", ja: "日本語", zh: "中文", es: "Español", id: "Indonesia", th: "ไทย", pt: "Português", fil: "Filipino", vi: "Tiếng Việt" };
  const URL_ = "https://a2osoul-tracker.com/newyear.html?src=newyear";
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
  const OPEN = () => today <= "2027-01-03", BDAY = today === "2027-01-01";
  const C = window.Capacitor, NATIVE = !!(C && C.isNativePlatform && C.isNativePlatform()), UA = navigator.userAgent;
  const INAPP = (NATIVE && !/MoonSikdang/.test(UA)) || (!/a2osoul-tracker\.com$/.test(location.hostname) && new URLSearchParams(location.search).get("app") === "1");  // ON:SOUL 앱 안 (뒤는 미리보기용)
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
  const GOLD = "#f3b94a", ORG = "#f6a868", MOONY = "#8a6f66", POUCH = [["#e8646b", "#f9d777"], ["#8f7fd6", "#fbe6e6"], ["#5fae8c", "#f9d777"], ["#f2b431", "#fff6d8"]], GOLD_P = 3;  // 3 = 황금 복주머니 (GOLD_V1 12/31): ON:SOUL 앱에서만
  // 🌅 첫 해돋이 배경
  const dawn = (x, W, H, seed, gold) => {
    sd = seed * 97 + 13; const g = x.createLinearGradient(0, 0, 0, H); (gold ? ["#ffe08a", "#fff1c4", "#fbc65a"] : ["#cfc6f5", "#f3d9e6", "#ffe3c2"]).forEach((q, i) => g.addColorStop(i / 2, q)); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.lineWidth = 3; for (let i = 0; i < W * H / 900; i++) { const a = rnd() * W, b = rnd() * H, q = 10 + rnd() * 26; x.strokeStyle = `rgba(255,255,255,${0.05 + rnd() * 0.13})`; x.beginPath(); x.moveTo(a, b); x.lineTo(a + q, b - q * 0.55); x.stroke(); }
    for (let i = 0; i < 26; i++) P(x, STAR(rnd() * W, rnd() * H * 0.3, 4 + rnd() * 6), { f: "#fff", s: null, tex: 0 });
  };
  const sun = (x, cx, cy, r) => { for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; P(x, `M${cx + Math.cos(a) * (r + 16)},${cy + Math.sin(a) * (r + 16)}L${cx + Math.cos(a) * (r + (i % 2 ? 34 : 48))},${cy + Math.sin(a) * (r + (i % 2 ? 34 : 48))}`, { s: ORG, w: 7 }); } P(x, EL(cx, cy, r), { f: "#ffc36b" }); };
  const hills = (x, W, by, h) => { P(x, `M-20,${by}Q${W * 0.18},${by - h} ${W * 0.38},${by - h * 0.35}Q${W * 0.6},${by - h * 1.15} ${W * 0.8},${by - h * 0.3}Q${W * 0.92},${by - h * 0.7} ${W + 20},${by - h * 0.4}L${W + 20},${by + 90}L-20,${by + 90}Z`, { f: "#b9cfae" }); };
  // 🌅 복주머니 — (cx, cy) 가운데, s 배율
  const pouch = (x, cx, cy, s, [c, c2] = POUCH[0], rot = 0) => {
    x.save(); x.translate(cx, cy); x.rotate(rot * Math.PI / 180); x.scale(s, s);
    P(x, "M-46,-46C-104,-8 -112,92 -30,100C-10,103 10,103 30,100C112,92 104,-8 46,-46Z", { f: c, w: 6 });
    P(x, "M-46,-46C-64,-70 -54,-92 -34,-84C-26,-100 -8,-98 0,-86C8,-98 26,-100 34,-84C54,-92 64,-70 46,-46Z", { f: c, w: 6 });
    P(x, RR(-52, -56, 104, 20, 9), { f: c2, w: 5 }); P(x, "M-8,-40C-40,-14 -44,14 -30,22M8,-40C38,-20 48,6 36,20", { s: c2, w: 6 });
    P(x, EL(0, 40, 34), { f: c2, w: 5 }); x.fillStyle = INK; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `700 46px "Pretendard Variable", Pretendard, sans-serif`; x.fillText("福", 0, 42); x.textBaseline = "alphabetic"; x.restore();
  };
  const cake = (x, cx, by, s) => { x.save(); x.translate(cx, by); x.scale(s, s); P(x, RR(-70, -58, 140, 58, 12), { f: CREAM }); P(x, "M-70,-52Q-52,-22 -35,-46Q-18,-20 0,-46Q18,-20 35,-46Q52,-22 70,-52L66,-66H-66Z", { f: PINK, w: 4 }); for (const a of [-34, 0, 34]) { P(x, RR(a - 5, -98, 10, 34, 3), { f: BLU, w: 3.5 }); P(x, `M${a},-118Q${a + 11},-104 ${a},-99Q${a - 11},-104 ${a},-118Z`, { f: YEL, w: 3 }); } x.restore(); };
  const stars = (x, n, a, y, r) => { for (let i = 0; i < 5; i++) P(x, STAR(a + i * r * 2.35, y, r), { f: i < n ? "#ffc94d" : "#fff", w: 3, tex: 0.4, j: 0.8 }); };
  const line = (x, k, v, a, b, w, h, col) => {
    P(x, RR(a, b, w, h, 22), { f: CREAM, w: 4, j: 1.4, tex: 0.3 }); P(x, HEART(a + 38, b + h / 2, 1.3), { f: col, w: 3 }); x.textBaseline = "middle"; x.textAlign = "left"; x.fillStyle = MOONY; const l = fit(x, k, w * 0.36, 34); ink(x, l, a + 68, b + h / 2 + 2); const lw = x.measureText(l).width;
    x.fillStyle = INK; x.textAlign = "right"; ink(x, fit(x, v, w - lw - 122, 42), a + w - 26, b + h / 2 + 2); x.textBaseline = "alphabetic";
  };
  const draw = async (r) => {
    const W = 1080, H = 1350, [c, x] = canvas(W, H), m = M[r.m], im = await load(`img/santa/${m[0]}.webp`), who = t("of", { n: r.n }), f = pick(F[r.f]), hb = r.d === "2027-01-01" && m[0] === "seoha", gd = r.p === GOLD_P;
    await fonts(who + f + mname(m) + LUCK.map(pick).join("") + pick(FOOD[r.o]) + ["food", "song", "num", "cta", "fan", "hbd"].map((k) => t(k)).join("") + "✦GOLDEN 0123456789 HAPPY NEW YEAR A2O SOUL a2osoul-tracker.com");
    dawn(x, W, H, r.m * 31 + r.f + 11, gd); sun(x, W - 116, 116, 52); hills(x, W, H - 60, 120);
    text(x, gd ? "✦ GOLDEN FORTUNE 2027 ✦" : "A2O SOUL · HAPPY NEW YEAR 2027", W / 2 - 40, gd ? 80 : 68, W - 330, gd ? 32 : 26, gd ? "#a8620a" : "#d1524d"); text(x, who, W / 2 - 40, gd ? 150 : 142, W - 330, 58);
    if (gd) { P(x, RR(18, 18, W - 36, H - 36, 40), { s: "#d9921a", w: 12, j: 2 }); P(x, RR(34, 34, W - 68, H - 68, 32), { s: "#fff6d8", w: 5, j: 1.6 }); P(x, RR(46, 188, 492, 642, 38), { f: "#f2b431", s: "#b97a12", w: 5 }); }
    photo(x, im, 72, 214, 440, 590); if (hb) { pill(x, t("hbd"), 90, 726, 340, 60, 26, PINK); cake(x, 464, 262, 0.92); }
    pouch(x, 526, 730, 0.8, POUCH[r.p], 8);
    P(x, RR(556, 214, 452, 184, 30), { f: "#fff", w: 5, tex: 0.2 }); let fs = 46 * K, L; do { x.font = `${WT} ${fs}px ${FF}`; L = wrap(x, f, 396); } while ((L.length > 2 || L.some((q) => x.measureText(q).width > 398)) && (fs -= 1) > 24);
    x.fillStyle = "#c2453f"; x.textAlign = "center"; x.textBaseline = "middle"; L.forEach((q, i) => ink(x, q, 782, 306 + (i - (L.length - 1) / 2) * fs * 1.22)); x.textBaseline = "alphabetic";
    LUCK.forEach((k, i) => { const y = 462 + i * 70; x.textAlign = "left"; x.fillStyle = INK; x.textBaseline = "middle"; ink(x, fit(x, pick(k), 178, 40), 622, y); x.textBaseline = "alphabetic"; stars(x, r.s[i], 826, y - 3, 18); });
    text(x, mname(m), 292, 908, 440, 78); pill(x, `${t("num")} ${r.k}`, 622, 836, 386, 76, 38, YEL);
line(x, t("song"), SONG[r.g], 72, 950, W - 144, 86, YEL); line(x, t("food"), pick(FOOD[r.o]), 72, 1052, W - 144, 86, ORG);
    pill(x, `${t("cta")}  a2osoul-tracker.com`, 72, 1166, W - 144, 72, 34, LAV, "#fff"); text(x, t("fan"), W / 2, gd ? 1296 : 1326, W - 150, 22, "#5b4640", "center", null);
    return c;
  };
  const wide = async (r) => {  // 링크 미리보기 (이름 안 넣음)
    const W = 1200, H = 630, [c, x] = canvas(W, H), m = M[r.m], f = pick(F[r.f]); dawn(x, W, H, r.m * 31 + r.f + 11, r.p === GOLD_P); sun(x, W - 110, 106, 46); hills(x, W, H - 30, 70); photo(x, await load(`img/santa/${m[0]}.webp`), 84, 92, 360, 440); pouch(x, 468, 500, 0.7, POUCH[r.p], 8);
    text(x, t("my"), 540, 96, 470, 40, "#d1524d", "left"); text(x, mname(m), 538, 172, 470, 72, INK, "left"); pill(x, f, 536, 202, 590, 84, 40, "#fff", "#c2453f"); LUCK.slice(0, 3).forEach((k, i) => { const y = 336 + i * 56; x.textAlign = "left"; x.fillStyle = INK; x.textBaseline = "middle"; ink(x, fit(x, pick(k), 200, 36), 548, y); x.textBaseline = "alphabetic"; stars(x, r.s[i], 790, y - 3, 18); });
    pill(x, t("cta"), 548, 494, 420, 64, 33, LAV, "#fff"); text(x, "a2osoul-tracker.com · " + t("fan"), W / 2, 614, W - 120, 21, "#5b4640", "center", null); return c;
  };
  setFont(); window.__ny = { draw, wide, M, F, canvas, dawn, sun, hills, pouch, text, pill, fonts, photo, load, INK, LAV };

  // ---- 화면
  const app = $("app"), show = (...n) => { app.replaceChildren(...n.filter((x) => x != null)); scrollTo(0, 0); };
  const ok = (r) => r && M[r.m] && F[r.f] && FOOD[r.o] && SONG[r.g] && POUCH[r.p] && Array.isArray(r.s) && r.s.length === 5;
  let cur = null; try { cur = JSON.parse(ls.get("ny27") || "null"); } catch (_) { cur = null; } if (!ok(cur)) cur = null;
  let nm = (cur && cur.n) || "", at = "home", keep = null;
  const rand = (n) => { const u = new Uint32Array(1); crypto.getRandomValues(u); return u[0] % n; };
  const hero = (cls) => { const [c, x] = canvas(700, 420); c.className = cls; c.setAttribute("aria-hidden", "true"); sd = 4242; sun(x, 350, 196, 92); P(x, "M-10,380Q170,250 330,330Q480,230 710,360L710,430L-10,430Z", { f: "#b9cfae" }); pouch(x, 200, 300, 0.86, POUCH[1], -8); pouch(x, 500, 304, 0.86, POUCH[2], 8); pouch(x, 350, 282, 1.12, POUCH[0]); return c; };
  const home = () => {
    at = "home"; const er = el("p", { class: "need", id: "nmErr", role: "alert" }), inp = el("input", { id: "nm", "aria-required": "true", "aria-describedby": "nmErr", maxlength: "14", autocomplete: "off", placeholder: t("ph") }); inp.value = nm; inp.oninput = () => { nm = inp.value; er.textContent = ""; };
    const f = el("form", {}, el("label", { for: "nm" }, t("name")), inp, er, el("button", { class: "pri" }, t("start")));
    f.onsubmit = (e) => { e.preventDefault(); nm = inp.value.trim().slice(0, 14); if (!nm) { er.textContent = t("need"); inp.focus(); return; } if (!OPEN()) return closed(); ev("act:ny.start"); choose(); };
    show(hero("hero"), el("h1", {}, t("title")), el("p", { class: "sub" }, t("sub")), BDAY ? el("p", { class: "bday" }, t("bday")) : null, f, el("p", { class: "foot" }, t("until")), el("p", { class: "foot", style: "margin-top:4px" }, t("foot")));
  };
  const closed = () => { at = "closed"; show(hero("hero"), el("h1", {}, t("end")), el("p", { class: "sub" }, t("endsub")), el("a", { class: "btn pri", href: "./" }, t("home"))); };
  // GOLD_V1 (12/31): 앱에서는 열리고, 웹에서는 잠겨 있다가 누르면 앱 안내
  const goldBox = () => {
    if (!INAPP && /android/i.test(UA) && LANG === "zh") return null;  // 중국 안드로이드는 앱을 받을 수 없음
    const [c, x] = canvas(480, 480), box = el("div", { class: "gold" }); c.setAttribute("aria-hidden", "true"); sd = 77;
    for (const [a, b, q] of [[52, 120, 22], [430, 96, 26], [36, 330, 16], [446, 330, 18]]) P(x, STAR(a, b, q), { f: "#ffd95e", w: 4 });
    pouch(x, 240, 236, 2.05, POUCH[GOLD_P]);
    if (!INAPP) { P(x, "M330,372V340A34,34 0 0,1 398,340V372", { w: 13 }); P(x, RR(312, 368, 104, 82, 16), { f: "#fff", w: 7, tex: 0 }); P(x, EL(364, 404, 9), { f: INK, w: 3, tex: 0 }); P(x, "M364,408V426", { w: 7 }); }
    const info = el("div", { class: "lock", role: "status" });
    box.append(el("button", { type: "button", onclick: () => { if (INAPP) return open(GOLD_P); ev("act:ny.lock"); info.replaceChildren(el("p", {}, t("lock")), el("a", { class: "btn pri", href: "app", onclick: () => ev("act:ny.app") }, t("get"))); info.scrollIntoView({ behavior: "smooth", block: "nearest" }); } }, c, el("span", {}, t(INAPP ? "goldin" : "gold"))), info);
    return box;
  };
  const choose = () => {
    at = "pick"; show(el("h2", { class: "q", style: "text-align:center;margin-top:26px" }, t("q0")), el("div", { class: "pouches" }, ...POUCH.slice(0, 3).map((_, p) => { const [c, x] = canvas(480, 480); c.setAttribute("aria-hidden", "true"); sd = 50 + p; pouch(x, 240, 236, 2.05, POUCH[p]); return el("button", { type: "button", "aria-label": `${p + 1}`, onclick: () => open(p) }, c); })), goldBox());
  };
  let seen = []; try { seen = JSON.parse(ls.get("ny27_seen") || "[]"); } catch (_) { seen = []; } if (!Array.isArray(seen)) seen = [];
  const open = (p) => {
    at = "wait"; if (seen.length >= M.length) seen = []; const left = M.map((_, i) => i).filter((i) => !seen.includes(M[i][0]) && !(cur && cur.m === i)); const m = left.length ? left[rand(left.length)] : rand(M.length);
    let f = rand(F.length); while (cur && f === cur.f) f = rand(F.length);
    const s = LUCK.map(() => [2, 3, 3, 4, 4, 4, 5, 5][rand(8)]); if (p === GOLD_P) { s.forEach((_, i) => { s[i] = 5; }); s[rand(5)] = 4; ev("act:ny.gold"); } s[rand(5)] = 5;  // 별 다섯 개는 꼭 하나
    seen.push(M[m][0]); ls.set("ny27_seen", JSON.stringify(seen));
    cur = { d: today, m, f, s, o: rand(FOOD.length), g: rand(SONG.length), k: 1 + rand(27), p, n: nm }; ls.set("ny27", JSON.stringify(cur));
    ev("act:ny.done"); ev("act:ny.m_" + M[m][0]);
    show(el("div", { class: "wait", role: "status" }, (() => { const [c, x] = canvas(420, 420); c.className = "shake"; sd = 5; pouch(x, 210, 216, 1.7, POUCH[cur.p]); return c; })(), t("wait"))); const lg = LANG, pre = new Promise((o) => setTimeout(o, 120)).then(() => draw(cur)); setTimeout(() => result(LANG === lg ? pre : null), 1300);  // 흔들리는 동안 미리 그림
  };
  // NY_FAST_V2 (12/31): toBlob은 브라우저가 한가할 때까지 미뤄져서(눈 효과 때문에 계속 바쁨) 카드가 안 나오던 것 → 바로 바꾸는 toDataURL로
  const toPng = (c) => { const b = atob(c.toDataURL("image/png").split(",")[1]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Blob([u], { type: "image/png" }); };
  const result = async (pre) => {
    at = "result"; const r = cur, m = M[r.m], L0 = LANG, c = await (pre || draw(r)); if (at !== "result" || LANG !== L0) return; keep = null;
    const blob = toPng(c), files = [new File([blob], `a2osoul-2027-${m[0]}.png`, { type: "image/png" })];
    const txt = "🌅 " + t("text", { m: mname(m), f: pick(F[r.f]) }), txt2 = t("you"), TAGS = "#A2OSOUL #A2O_SOUL #에이투오소울 #에투소", msg = el("p", { class: "tip msg", role: "status" });
    const link = () => (keep ||= wide(r).then((w) => fetch("https://push.a2osoul-tracker.com/share", { method: "POST", headers: { "Content-Type": "application/json", "X-Device": (ls.get("dev") || "x").replace(/"/g, "") }, body: JSON.stringify({ image: w.toDataURL("image/jpeg", 0.86), title: txt, url: URL_ }) })).then((q) => (q.ok ? q.json() : {})).then((j) => j.url || URL_).catch(() => URL_));
    const save = async () => { ev("act:share.ny"); if (PHONE && navigator.canShare && navigator.canShare({ files })) { try { await navigator.share({ files }); return; } catch (e) { if (e.name === "AbortError") return; } } el("a", { href: URL.createObjectURL(blob), download: files[0].name }).click(); };
    const tweet = async () => {
      ev("act:share.ny_x");
      if (PHONE && navigator.canShare && navigator.canShare({ files })) { const body = `${txt}\n${txt2}\n\n${TAGS}\n${URL_}`; try { navigator.clipboard.writeText(body).catch(() => {}); } catch (_) { /* 무시 */ } msg.textContent = t("xhint"); try { await navigator.share({ files, text: body }); return; } catch (e) { if (e.name === "AbortError") return; } }
      const w = window.open("", "_blank"), go = "https://x.com/intent/tweet?text=" + encodeURIComponent(`${txt}\n${txt2}\n\n${TAGS}`) + "&url=" + encodeURIComponent(await link()); if (w) w.location.href = go; else location.href = go;
    };
    const copy = async () => { ev("act:share.ny_link"); try { await navigator.clipboard.writeText(URL_); msg.textContent = t("copied"); } catch (_) { msg.textContent = URL_; } };
    const appOk = !NATIVE && PHONE && !(/android/i.test(UA) && LANG === "zh");
    show(el("img", { class: "cardimg", src: URL.createObjectURL(blob), width: "1080", height: "1350", alt: `${t("of", { n: r.n })}: ${mname(m)}. ${pick(F[r.f])}. ${LUCK.map((k, i) => `${pick(k)} ${r.s[i]}/5`).join(", ")}` }),
      el("p", { class: "tip" }, PHONE ? t("hold") : ""), el("div", { class: "act" }, el("button", { type: "button", class: "pri", style: "margin:0", onclick: tweet }, t("x")), el("button", { type: "button", class: "sec", onclick: save }, t("save")), el("button", { type: "button", class: "ghost", onclick: copy }, t("copy"))), msg,
      OPEN() ? el("div", { class: "again" }, el("button", { type: "button", class: "sec", onclick: () => { if (!OPEN()) return closed(); ev("act:ny.again"); choose(); } }, t("again")), el("p", { class: "tip" }, t(seen.length >= M.length ? "all" : "seen", { k: seen.length, a: M.length }))) : null,
      appOk ? el("div", { class: "appbox" }, el("img", { src: "icons/icon-192.png", alt: "" }), el("div", {}, t("app")), el("a", { class: "btn", href: "app", onclick: () => ev("act:ny.app") }, t("get"))) : null, el("p", { class: "foot" }, t("foot")));
  };
  const render = () => { document.documentElement.lang = LANG; document.title = `${t("title")} · ON:SOUL`; if (at === "wait") return; if (at === "pick") return choose(); if (cur) result(); else if (!OPEN()) closed(); else home(); };
  const sel = $("lang"); LS.forEach((l) => sel.append(el("option", { value: l }, NAMES[l]))); sel.value = LANG; sel.onchange = () => { LANG = sel.value; setFont(); ls.set("lang", LANG); render(); };
  render();
})();
