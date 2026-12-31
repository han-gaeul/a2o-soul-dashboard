"""사이트 구독자에게 웹 푸시 알림. 매시간 수집 뒤 dashboard.json을 보고 새로 생긴 것만 보냄.

VAPID_PRIVATE_KEY   VAPID 비밀키(base64url, `npx web-push generate-vapid-keys`의 Private Key) — GitHub Secrets
targets.yml push.api / push.vapid_public — 구독 저장 Worker 주소, 공개키

주제(topic): notice 새 공지·사녹 신청·차트 진입·급상승 / vote 투표 마감 3시간 전·음방 1위 후보 / show 음방·라이브 1시간 전 / video 새 MV·무대 영상·조회수 돌파 / birthday 멤버 생일 (그날 0시부터) / pc 새 포토카드 (최애 있으면 최애 카드만 바로, 없으면 저녁 7시 모아서) / fan 팬 이벤트·광고 시작 (멤버 항목은 그 멤버 최애 + 최애 없음)
처음 실행할 땐 지금 있는 것들을 '보낸 것'으로만 기록하고 보내지 않음 (구독 첫날 알림 폭탄 방지)
"""
import base64
import hashlib
import json
import os
import re
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

import requests

KST = timezone(timedelta(hours=9))
KCHARTS = Path(__file__).resolve().parent.parent / "data" / "kcharts.json"
ITUNES = Path(__file__).resolve().parent.parent / "data" / "itunes.json"
CC_EN = {"US": "US", "UK": "UK", "GB": "UK", "JP": "Japan", "ID": "Indonesia", "TH": "Thailand", "PH": "Philippines", "MY": "Malaysia", "SG": "Singapore", "HK": "Hong Kong", "TW": "Taiwan", "VN": "Vietnam", "BR": "Brazil", "MX": "Mexico", "FR": "France", "DE": "Germany", "CA": "Canada", "AU": "Australia", "IN": "India"}

MSG = {
    "ko": {"views": "🎉 {name} MV {n}뷰 돌파!", "subs": "🎉 유튜브 구독자 {n} 돌파!", "birthday": "🎂 오늘은 {name} 생일", "birthday_body": "{name}의 생일을 함께 축하해요!", "chart_new": "📈 {service} 진입!", "chart_up": "🚀 {service} 급상승", "chart_new_body": "{song} {rank}위", "chart_up_body": "{song} {rank}위 (↑{n})", "nominee": "🏆 에투소 {show} 1위 후보!", "nominee_body": "{t} 생방송 투표로 1위 만들어요", "ev_show": "{show} 출연", "show_now": "🔴 지금 생방송 중", "notice": "📢 새 공지", "prerec": "🎙 사녹 신청 곧 시작", "vote": "🗳 투표 마감 임박", "vote_body": "{name} — {t} 마감",
           "show": "📺 곧 시작", "show_body": "{t} {name}", "video": "🎬 새 영상", "video_more": "{title} 외 {n}개"},
    "en": {"views": "🎉 {name} MV hit {n} views!", "subs": "🎉 {n} YouTube subscribers!", "birthday": "🎂 Happy birthday, {name}!", "birthday_body": "Today is {name}'s birthday — celebrate together!", "chart_new": "📈 Entered {service}!", "chart_up": "🚀 Rising on {service}", "chart_new_body": "{song} #{rank}", "chart_up_body": "{song} #{rank} (↑{n})", "nominee": "🏆 A2O SOUL is a #1 nominee on {show}!", "nominee_body": "Live vote at {t} KST — let's win", "ev_show": "On {show}", "show_now": "🔴 Live now", "notice": "📢 New notice", "prerec": "🎙 Pre-recording sign-up opens soon", "vote": "🗳 Vote closing soon", "vote_body": "{name} — ends {t} KST",
           "show": "📺 Starting soon", "show_body": "{t} KST {name}", "video": "🎬 New video", "video_more": "{title} +{n} more"},
    "ja": {"views": "🎉 {name} MV {n}回再生突破！", "subs": "🎉 YouTube登録者 {n} 突破！", "birthday": "🎂 今日は{name}の誕生日", "birthday_body": "{name}の誕生日を一緒にお祝いしよう！", "chart_new": "📈 {service} チャートイン！", "chart_up": "🚀 {service} 急上昇", "chart_new_body": "{song} {rank}位", "chart_up_body": "{song} {rank}位 (↑{n})", "nominee": "🏆 A2O SOUL {show} 1位候補！", "nominee_body": "{t} (KST) 生放送投票で1位に", "ev_show": "{show} 出演", "show_now": "🔴 生放送中", "notice": "📢 新しいお知らせ", "prerec": "🎙 事前収録の応募がまもなく開始", "vote": "🗳 投票締切間近", "vote_body": "{name} — {t} 締切 (KST)",
           "show": "📺 まもなく開始", "show_body": "{t} (KST) {name}", "video": "🎬 新しい動画", "video_more": "{title} ほか{n}件"},
    "zh": {"views": "🎉 {name} MV 播放量突破 {n}！", "subs": "🎉 YouTube 订阅突破 {n}！", "birthday": "🎂 今天是{name}的生日", "birthday_body": "一起为{name}庆祝生日吧！", "chart_new": "📈 进入 {service}！", "chart_up": "🚀 {service} 急升", "chart_new_body": "{song} 第{rank}名", "chart_up_body": "{song} 第{rank}名 (↑{n})", "nominee": "🏆 A2O SOUL 入围 {show} 一位候补！", "nominee_body": "{t} (KST) 直播投票，一起拿一位", "ev_show": "出演 {show}", "show_now": "🔴 正在直播", "notice": "📢 新公告", "prerec": "🎙 预录报名即将开始", "vote": "🗳 投票即将截止", "vote_body": "{name} — {t} 截止 (KST)",
           "show": "📺 即将开始", "show_body": "{t} (KST) {name}", "video": "🎬 新视频", "video_more": "{title} 等 {n} 个"},
    "es": {"views": "🎉 ¡{name} MV superó {n} vistas!", "subs": "🎉 ¡{n} suscriptores en YouTube!", "birthday": "🎂 ¡Feliz cumpleaños, {name}!", "birthday_body": "Hoy es el cumpleaños de {name}, ¡celebremos juntos!", "chart_new": "📈 ¡Entró en {service}!", "chart_up": "🚀 Subiendo en {service}", "chart_new_body": "{song} #{rank}", "chart_up_body": "{song} #{rank} (↑{n})", "nominee": "🏆 ¡A2O SOUL nominado al #1 en {show}!", "nominee_body": "Voto en vivo a las {t} KST — vamos por el #1", "ev_show": "En {show}", "show_now": "🔴 En vivo ahora", "notice": "📢 Nuevo aviso", "prerec": "🎙 La inscripción a la pregrabación abre pronto", "vote": "🗳 La votación cierra pronto", "vote_body": "{name} — cierra {t} KST",
           "show": "📺 Empieza pronto", "show_body": "{t} KST {name}", "video": "🎬 Nuevo video", "video_more": "{title} y {n} más"},
    "id": {"views": "🎉 MV {name} tembus {n} views!", "subs": "🎉 {n} subscriber YouTube!", "birthday": "🎂 Selamat ulang tahun, {name}!", "birthday_body": "Hari ini ulang tahun {name} — rayakan bersama!", "chart_new": "📈 Masuk {service}!", "chart_up": "🚀 Naik di {service}", "chart_new_body": "{song} #{rank}", "chart_up_body": "{song} #{rank} (↑{n})", "nominee": "🏆 A2O SOUL nominasi #1 di {show}!", "nominee_body": "Vote live {t} KST — ayo menang", "ev_show": "Tampil di {show}", "show_now": "🔴 Sedang live", "notice": "📢 Pengumuman baru", "prerec": "🎙 Pendaftaran pra-rekaman segera dibuka", "vote": "🗳 Voting segera ditutup", "vote_body": "{name} — tutup {t} KST",
           "show": "📺 Segera dimulai", "show_body": "{t} KST {name}", "video": "🎬 Video baru", "video_more": "{title} +{n} lainnya"},
    "th": {"views": "🎉 MV {name} ทะลุ {n} วิว!", "subs": "🎉 ผู้ติดตาม YouTube ทะลุ {n}!", "birthday": "🎂 สุขสันต์วันเกิด {name}!", "birthday_body": "วันนี้วันเกิดของ {name} มาฉลองด้วยกันนะ!", "chart_new": "📈 ติดชาร์ต {service}!", "chart_up": "🚀 พุ่งขึ้นใน {service}", "chart_new_body": "{song} อันดับ {rank}", "chart_up_body": "{song} อันดับ {rank} (↑{n})", "nominee": "🏆 A2O SOUL เข้าชิงอันดับ 1 {show}!", "nominee_body": "โหวตสด {t} KST — ไปคว้าอันดับ 1 กัน", "ev_show": "ออกรายการ {show}", "show_now": "🔴 กำลังออกอากาศสด", "notice": "📢 ประกาศใหม่", "prerec": "🎙 ใกล้เปิดสมัครพรีเรคคอร์ด", "vote": "🗳 โหวตใกล้ปิด", "vote_body": "{name} — ปิด {t} KST",
           "show": "📺 ใกล้เริ่มแล้ว", "show_body": "{t} KST {name}", "video": "🎬 วิดีโอใหม่", "video_more": "{title} และอีก {n} รายการ"},
    "pt": {"views": "🎉 MV {name} passou de {n} views!", "subs": "🎉 {n} inscritos no YouTube!", "birthday": "🎂 Feliz aniversário, {name}!", "birthday_body": "Hoje é aniversário de {name} — vamos comemorar juntos!", "chart_new": "📈 Entrou no {service}!", "chart_up": "🚀 Subindo no {service}", "chart_new_body": "{song} #{rank}", "chart_up_body": "{song} #{rank} (↑{n})", "nominee": "🏆 A2O SOUL indicado ao #1 no {show}!", "nominee_body": "Voto ao vivo às {t} KST — vamos vencer", "ev_show": "No {show}", "show_now": "🔴 Ao vivo agora", "notice": "📢 Novo aviso", "prerec": "🎙 Inscrição na pré-gravação abre em breve", "vote": "🗳 Votação fechando", "vote_body": "{name} — fecha {t} KST",
           "show": "📺 Começa em breve", "show_body": "{t} KST {name}", "video": "🎬 Novo vídeo", "video_more": "{title} +{n}"},
    "fil": {"birthday": "🎂 Happy birthday, {name}!", "birthday_body": "Birthday ngayon ni {name} — sabay tayong magdiwang!", "chart_new": "📈 Pumasok sa {service}!", "chart_up": "🚀 Umaakyat sa {service}", "chart_new_body": "{song} #{rank}", "chart_up_body": "{song} #{rank} (↑{n})", "nominee": "🏆 #1 nominee ang A2O SOUL sa {show}!", "nominee_body": "Live vote sa {t} KST — manalo tayo", "ev_show": "Sa {show}", "show_now": "🔴 Live ngayon", "notice": "📢 Bagong anunsyo", "prerec": "🎙 Malapit nang magbukas ang pre-recording sign-up", "vote": "🗳 Malapit nang magsara ang boto", "vote_body": "{name} — magsasara {t} KST", "show": "📺 Malapit nang magsimula", "show_body": "{t} KST {name}", "video": "🎬 Bagong video", "video_more": "{title} +{n} pa"},
    "vi": {"birthday": "🎂 Chúc mừng sinh nhật {name}!", "birthday_body": "Hôm nay là sinh nhật {name} — cùng chúc mừng nhé!", "chart_new": "📈 Lọt vào {service}!", "chart_up": "🚀 Tăng hạng trên {service}", "chart_new_body": "{song} hạng {rank}", "chart_up_body": "{song} hạng {rank} (↑{n})", "nominee": "🏆 A2O SOUL được đề cử hạng 1 {show}!", "nominee_body": "Bình chọn live lúc {t} KST — cùng giành chiến thắng", "ev_show": "Diễn tại {show}", "show_now": "🔴 Đang phát sóng", "notice": "📢 Thông báo mới", "prerec": "🎙 Sắp mở đăng ký ghi hình trước", "vote": "🗳 Bình chọn sắp đóng", "vote_body": "{name} — đóng lúc {t} KST", "show": "📺 Sắp bắt đầu", "show_body": "{t} KST {name}", "video": "🎬 Video mới", "video_more": "{title} và {n} video khác"},
}


# 오늘 뭐 먹지찬 점심 알림 (lunch 주제를 고른 사람만)
for _l, (_t, _b) in {"ko": ["🍱 오늘 뭐 먹지찬?", "점심 고민될 땐 식권 한 장 뽑아 봐요"], "en": ["🍱 What should we eat today?", "Can't decide on lunch? Pull a meal ticket"], "ja": ["🍱 今日なに食べよう？", "お昼に迷ったら食券を一枚引いてみて"], "zh": ["🍱 今天吃什么？", "午饭纠结时抽一张餐券吧"], "es": ["🍱 ¿Qué comemos hoy?", "¿No sabes qué almorzar? Saca un ticket"], "id": ["🍱 Makan apa hari ini?", "Bingung makan siang? Ambil satu tiket makan"], "th": ["🍱 วันนี้กินอะไรดี?", "คิดไม่ออกว่าจะกินอะไร ลองสุ่มคูปองอาหารสักใบ"], "pt": ["🍱 O que vamos comer hoje?", "Sem ideia para o almoço? Tire um ticket"], "fil": ["🍱 Ano kakainin natin ngayon?", "Hindi makapili ng lunch? Bumunot ng meal ticket"], "vi": ["🍱 Hôm nay ăn gì đây?", "Phân vân bữa trưa? Rút thử một phiếu ăn"]}.items():
    if _l in MSG:
        MSG[_l].update(lunch=_t, lunch_body=_b)

# 잘못 보낸 '새 영상' 알림 사과 (2026-12-10 팬 편집 영상 — 채널 이름 ENA 오인식) — 새 영상 알림 구독자에게 한 번만
APOLOGY_UNTIL = "2026-12-10T03:00:00+09:00"
# RECAP_V1 (12/28): 생활기록부 알림 — 한 번만 (운영자 요청)
RECAP_FROM, RECAP_UNTIL = "2026-12-28T13:00:00+09:00", "2026-12-28T22:30:00+09:00"
RECAP = {
    "ko": ("🏫 2026 에투소 생활기록부 나왔어요", "최애가 담임! 올해 내 덕질 성적표 받고 단체사진도 찍어요 (1/3까지)"),
    "en": ("🏫 Your 2026 A2O SOUL Fan Report Card is here", "Your bias is your teacher. Get your grades and take a class photo (until Jan 3, KST)"),
    "ja": ("🏫 2026 A2O SOUL推し活通知表ができました", "担任は推し！今年の推し活の成績をもらって、クラス写真も撮ろう（1/3まで）"),
    "zh": ("🏫 2026 A2O SOUL 粉丝成绩单来啦", "班主任是本命！领取今年的追星成绩单，再拍张班级合影（截至1/3）"),
    "es": ("🏫 Ya está tu Boletín Fan A2O SOUL 2026", "Tu bias es tu profe. Mira tus notas y tómate la foto de clase (hasta el 3/1, KST)"),
    "id": ("🏫 Rapor Fan A2O SOUL 2026 sudah keluar", "Bias-mu jadi wali kelas. Lihat nilaimu dan foto kelas bareng (sampai 3 Jan, KST)"),
    "th": ("🏫 สมุดพกแฟน A2O SOUL 2026 มาแล้ว", "เมนเป็นครูประจำชั้น! มารับผลการเรียนและถ่ายรูปหมู่กัน (ถึง 3 ม.ค.)"),
    "pt": ("🏫 Seu Boletim de Fã A2O SOUL 2026 chegou", "Seu bias é o professor. Veja suas notas e tire a foto da turma (até 3/1, KST)"),
    "fil": ("🏫 Narito na ang 2026 A2O SOUL Fan Report Card mo", "Bias mo ang teacher mo. Kunin ang grades at magpa-class photo (hanggang Ene 3, KST)"),
    "vi": ("🏫 Học bạ fan A2O SOUL 2026 đã có", "Bias là giáo viên chủ nhiệm. Nhận điểm và chụp ảnh lớp nhé (đến 3/1, giờ Hàn)"),
}
# NEWYEAR_V1 (12/31): 신년운세·앱 전용 황금 복주머니 알림 — 1/1 낮 12시 한 번만 (운영자 요청)
NEWYEAR_FROM, NEWYEAR_UNTIL = "2027-01-01T12:00:00+09:00", "2027-01-01T16:00:00+09:00"
NEWYEAR = {
    "ko": ("🧧 새해 복주머니가 도착했어요", "A2O SOUL 멤버가 2027년 운세를 전해 줘요. ON:SOUL 앱에서는 황금 복주머니도 열려요 (1/3까지)"),
    "en": ("🧧 Your New Year pouch is here", "An A2O SOUL member brings your 2027 fortune. The golden pouch opens only in the ON:SOUL app (until Jan 3, KST)"),
    "ja": ("🧧 新年の福袋が届きました", "A2O SOULのメンバーが2027年の運勢をお届け。ON:SOULアプリなら金の福袋も開けられます（1/3まで）"),
    "zh": ("🧧 新年福袋到啦", "A2O SOUL 成员为你送上 2027 运势，在 ON:SOUL App 里还能打开金色福袋（到 1/3）"),
    "es": ("🧧 Llegó tu bolsita de Año Nuevo", "Un miembro de A2O SOUL trae tu fortuna 2027. La bolsita dorada solo se abre en la app ON:SOUL (hasta el 3/1, KST)"),
    "id": ("🧧 Kantong Tahun Baru sudah tiba", "Member A2O SOUL membawa ramalan 2027-mu. Kantong emas hanya bisa dibuka di aplikasi ON:SOUL (sampai 3/1, KST)"),
    "th": ("🧧 ถุงโชคดีปีใหม่มาแล้ว", "เมมเบอร์ A2O SOUL นำดวงปี 2027 มาให้ ถุงทองเปิดได้เฉพาะในแอป ON:SOUL (ถึง 3 ม.ค.)"),
    "pt": ("🧧 Seu saquinho de Ano Novo chegou", "Um membro do A2O SOUL traz a sua sorte de 2027. O saquinho dourado só abre no app ON:SOUL (até 3/1, KST)"),
    "fil": ("🧧 Narito na ang New Year pouch mo", "May dalang 2027 fortune ang A2O SOUL member. Sa ON:SOUL app lang nabubuksan ang golden pouch (hanggang Ene 3, KST)"),
    "vi": ("🧧 Túi may mắn năm mới đã đến", "Thành viên A2O SOUL mang vận may 2027 cho bạn. Túi vàng chỉ mở được trong app ON:SOUL (đến 3/1, giờ Hàn)"),
}
# SANTA_V1 (12/24): 산타 놀이 알림 — 한 번만 (운영자 요청)
SANTA_FROM, SANTA_UNTIL = "2026-12-24T19:08:00+09:00", "2026-12-24T23:30:00+09:00"
SANTA = {
    "ko": ("🎅 오늘 밤 내 산타는 누구?", "A2O SOUL 산타가 선물 들고 기다려요. 최애가 올 때까지 다시 불러도 돼요 (내일까지)"),
    "en": ("🎅 Who's your Santa tonight?", "An A2O SOUL Santa has a gift for you. Call again until your bias shows up (ends Dec 25, KST)"),
    "ja": ("🎅 今夜の私のサンタは誰？", "A2O SOULのサンタがプレゼントを持って待っています。推しが来るまで何度でも呼べます（25日まで）"),
    "zh": ("🎅 今晚你的圣诞老人是谁？", "A2O SOUL 圣诞老人带着礼物在等你，可以一直叫到本命出现（到 25 日为止）"),
    "es": ("🎅 ¿Quién es tu Santa esta noche?", "Un Santa de A2O SOUL te espera con un regalo. Llama hasta que venga tu bias (hasta el 25, KST)"),
    "id": ("🎅 Siapa Santa-mu malam ini?", "Santa A2O SOUL menunggu dengan hadiah. Panggil terus sampai bias-mu datang (sampai 25 Des, KST)"),
    "th": ("🎅 คืนนี้ใครเป็นซานต้าของคุณ?", "ซานต้า A2O SOUL รออยู่พร้อมของขวัญ เรียกได้เรื่อย ๆ จนกว่าเมนจะมา (ถึง 25 ธ.ค.)"),
    "pt": ("🎅 Quem é o seu Papai Noel hoje?", "Um Papai Noel do A2O SOUL espera com um presente. Chame até vir o seu bias (até 25/12, KST)"),
    "fil": ("🎅 Sino ang Santa mo ngayong gabi?", "May regalo ang A2O SOUL Santa para sa iyo. Tumawag hanggang dumating ang bias mo (hanggang Dis 25, KST)"),
    "vi": ("🎅 Tối nay Santa của bạn là ai?", "Santa A2O SOUL đang chờ với món quà. Gọi đến khi bias của bạn xuất hiện (đến 25/12, giờ Hàn)"),
}
APOLOGY = {
    "ko": ("🙏 알림 정정", "방금 보내 드린 '새 영상' 알림은 공식 영상이 아니었습니다. 잘못 보내 드려 죄송합니다."),
    "en": ("🙏 Correction", "The 'New video' alert we just sent was not an official video. Sorry for the mistake."),
    "ja": ("🙏 お知らせの訂正", "先ほどの「新しい動画」通知は公式動画ではありませんでした。誤って送ってしまい申し訳ありません。"),
    "zh": ("🙏 通知更正", "刚才发送的「新视频」通知并不是官方视频。误发了，非常抱歉。"),
    "es": ("🙏 Corrección", "La alerta de 'Nuevo video' que enviamos no era un video oficial. Perdón por el error."),
    "id": ("🙏 Koreksi", "Notifikasi 'Video baru' tadi bukan video resmi. Maaf atas kesalahannya."),
    "th": ("🙏 แก้ไขการแจ้งเตือน", "การแจ้งเตือน 'วิดีโอใหม่' เมื่อสักครู่ไม่ใช่วิดีโอทางการ ขออภัยที่ส่งผิดพลาด"),
    "pt": ("🙏 Correção", "O alerta de 'Novo vídeo' que enviamos não era um vídeo oficial. Desculpe pelo erro."),
    "vi": ("🙏 Đính chính", "Thông báo 'Video mới' vừa rồi không phải video chính thức. Xin lỗi vì đã gửi nhầm."),
    "fil": ("🙏 Pagtatama", "Hindi opisyal na video ang 'Bagong video' alert na naipadala namin. Pasensya na sa pagkakamali."),
}


def _b64u(b):
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def _admin_token(priv_b64):
    """Worker 관리용 ES256 토큰 (VAPID 비밀키로 서명 — Worker는 공개키로 확인)."""
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.asymmetric import ec
    from cryptography.hazmat.primitives.asymmetric.utils import decode_dss_signature
    d = base64.urlsafe_b64decode(priv_b64 + "=" * (-len(priv_b64) % 4))
    key = ec.derive_private_key(int.from_bytes(d, "big"), ec.SECP256R1())
    head = _b64u(json.dumps({"alg": "ES256", "typ": "JWT"}).encode())
    body = _b64u(json.dumps({"aud": "push-admin", "exp": int(time.time()) + 300}).encode())
    r, s = decode_dss_signature(key.sign(f"{head}.{body}".encode(), ec.ECDSA(hashes.SHA256())))
    return f"{head}.{body}.{_b64u(r.to_bytes(32, 'big') + s.to_bytes(32, 'big'))}"


def alert_admin(api, priv, title, body, tag="x-credit", url="https://a2osoul-tracker.com/tweet.html"):
    """초안 알림(tweet)을 켠 관리자 기기에만 푸시."""
    from pywebpush import webpush
    subs = requests.get(api.rstrip("/") + "/subs", headers={"Authorization": f"Bearer {_admin_token(priv)}"}, timeout=20).json()
    for s in subs:
        if "tweet" in (s.get("topics") or []):
            try:
                webpush(subscription_info=s["sub"], data=json.dumps({"title": title, "body": body, "url": url,
                        "tag": tag}, ensure_ascii=False), vapid_private_key=priv, vapid_claims={"sub": "https://a2osoul-tracker.com"}, ttl=6 * 3600, timeout=15)
            except Exception as e:  # noqa: BLE001
                print(f"[X] 관리자 알림 실패: {type(e).__name__}")


def alert_later(api, priv, title, body, **kw):
    """배포가 끝난 뒤 보낼 관리자 알림 — Actions에서는 임시 파일에 적어 두고 after_deploy.py가 보냄. 그 밖에서는 바로 보냄."""
    tmp = os.environ.get("RUNNER_TEMP")
    if not tmp:
        return alert_admin(api, priv, title, body, **kw)
    with open(os.path.join(tmp, "admin_alerts.jsonl"), "a", encoding="utf-8") as f:
        f.write(json.dumps({"api": api, "title": title, "body": body, **kw}, ensure_ascii=False) + "\n")


PRESS_Q = ['"A2O SOUL"', '"A2O SOUL" K-pop', '"A2O SOUL" best songs', '"A2O SOUL" interview']
PRESS_ON = re.compile(r"A2O\s?SOUL|A2O|Lee Soo[- ]?man|k-?pop|boy (?:group|band)|rookie", re.I)
# 국내 언론(영어판)·K팝 속보 사이트·개인 블로그·집계 사이트는 빼고 해외 언론만
PRESS_SRC = re.compile(r"[가-힣]|korea|soompi|allkpop|yonhap|sportal|kbs|sbs\.co|\.kr\b|\.com/?$|chosun|aju press|hanteo|zapzee|hellokpop|kbizoom|howl|facebook|youtube|seoul|kagit|dipe|business upturn|vietnam\.vn|the hype magazine", re.I)
PRESS_BAD = re.compile(r"accus|alleg|controvers|backlash|scandal|denies|bully|wage|disturb|plagiar|\bvot(?:e|ing)\b|\bpoll\b|where to watch|start times|lineup", re.I)


def press_ok(title, src):
    if re.search(r"A2O (?:LITE|MAY)", title, re.I) and not re.search("SOUL", title, re.I):  # 다른 A2O 팀만 다룬 기사
        return False
    return bool(PRESS_ON.search(title) and src and not PRESS_SRC.search(src) and not PRESS_BAD.search(title))


def press_find(now, days=3):
    """구글 뉴스(무료 RSS, 영어)에서 해외 매체의 A2O SOUL 기사 [{id, title, src, url}] — PRESS_LIST_V1"""
    import xml.etree.ElementTree as ET
    from email.utils import parsedate_to_datetime
    out = {}
    for q in PRESS_Q:
        r = requests.get("https://news.google.com/rss/search", params={"q": f"{q} when:{days}d", "hl": "en-US", "gl": "US", "ceid": "US:en"},
                         headers={"User-Agent": "Mozilla/5.0"}, timeout=20)
        r.raise_for_status()
        for it in ET.fromstring(r.content).iter("item"):
            title, url, src = it.findtext("title") or "", it.findtext("link") or "", it.findtext("source") or ""
            title = title.removesuffix(f" - {src}")
            try:
                old = now - parsedate_to_datetime(it.findtext("pubDate") or "") > timedelta(days=days)
            except (TypeError, ValueError):
                old = True
            if not old and url.startswith("https://") and press_ok(title, src):
                k = hashlib.md5(f"{src}|{title}".lower().encode()).hexdigest()[:10]
                out.setdefault(k, {"id": k, "title": title, "src": src, "url": url})
    return list(out.values())


def press_check(api, priv, state, now):
    """하루 한 번(오전 10시 이후) 해외 매체 기사 찾기 → 새 것만 관리자 기기로 알림. 사이트에는 원문을 확인한 것만 info.yml press_lists에 넣음."""
    day = now.strftime("%Y-%m-%d")
    if now.hour < 10 or state.get("press_day") == day:
        return state
    state["press_day"] = day  # 실패해도 오늘은 다시 안 함
    try:
        items = press_find(now)
    except Exception as e:  # noqa: BLE001
        print(f"[해외 기사] 찾기 실패: {type(e).__name__}")
        return state
    seen = state.get("press_seen") or []
    new = [x for x in items if x["id"] not in seen]
    if new:
        alert_admin(api, priv, f"📰 해외 기사 {len(new)}개", "\n".join(f"· {x['src']}: {x['title'][:70]}" for x in new[:3]), tag="press", url=new[0]["url"])
    print(f"[해외 기사] {len(items)}개 중 새 것 {len(new)}개")
    state["press_seen"] = (seen + [x["id"] for x in new])[-300:]
    return state


def spike_check(api, priv, state):
    """평소보다 3배 넘게 들어오면 관리자 기기로 알림 (같은 시각엔 한 번만). state: push_state.json"""
    try:
        r = requests.get(api.rstrip("/") + "/dev/spike", headers={"Authorization": f"Bearer {_admin_token(priv)}"}, timeout=20)
        if r.status_code != 200:
            return state
        j = r.json()
    except Exception as e:  # noqa: BLE001
        print(f"[급증] 확인 실패: {type(e).__name__}")
        return state
    key = f"{j.get('day')}|{j.get('hour')}"
    now, avg = j.get("now") or 0, j.get("avg") or 0
    if now < 30 or (j.get("days") or 0) < 3 or now < avg * 3 or state.get("spike") == key:
        return state
    t = j.get("today") or {}
    refs = sorted(((k[4:], v) for k, v in t.items() if k.startswith("ref:")), key=lambda x: -x[1])[:2]
    ccs = sorted(((k[3:], v) for k, v in t.items() if k.startswith("cc:")), key=lambda x: -x[1])[:2]
    rn = {"direct": "직접", "x": "X", "instagram": "인스타", "ig": "인스타(링크)", "kakao": "카톡", "google": "구글", "naver": "네이버", "youtube": "유튜브", "weibo": "웨이보", "xhs": "샤오홍슈", "other": "그 밖"}
    body = f"{j['hour']}시대 {now}대 (지난 7일 평균 {avg:.0f}대)\n오늘 들어온 곳: " + " · ".join(f"{rn.get(k, k)} {v}" for k, v in refs) + " / 나라: " + " · ".join(f"{k} {v}" for k, v in ccs)
    alert_admin(api, priv, "📈 평소보다 많이 들어오는 중", body, tag="spike")
    print(f"[급증] 알림: {body}")
    state["spike"] = key
    return state


def _send(s, msg, priv, ttl):
    """구독 하나에 알림 — 웹 푸시(s.sub) 또는 앱 푸시(s.native, collector/apppush.py). 'ok' | 'gone' | 'skip' | 'fail'"""
    if s.get("native"):
        import apppush
        return apppush.send(s["native"], msg, ttl)
    from pywebpush import WebPushException, webpush
    try:
        webpush(subscription_info=s["sub"], data=json.dumps(msg, ensure_ascii=False),
                vapid_private_key=priv, vapid_claims={"sub": "https://a2osoul-tracker.com"}, ttl=ttl, timeout=15)
        return "ok"
    except WebPushException as e:
        if e.response is not None and e.response.status_code in (404, 410):
            return "gone"
        print(f"[푸시] 실패 {e.response.status_code if e.response is not None else ''}")
    except Exception as e:  # noqa: BLE001
        print(f"[푸시] 실패: {type(e).__name__}")
    return "fail"


def _norm(x):
    return re.sub(r"[\s_'‘’\"·\-]+", "", (x or "").lower())


def _cam_posts_like(base, dash, now):
    """직캠 묶음 제목(base)과 같은 곡·같은 종류(직캠/페이스캠)의 매체·방송사 X 글 (6시간 안) → [{url, handle}] (리트윗 대상)."""
    m = re.search(r"['‘’\"]([^'‘’\"]{2,60})['‘’\"]", base)
    if not m:
        return []
    song = _norm(m.group(1))
    face = bool(re.search(r"페이스캠|face\s?cam", base, re.I))
    # 같은 곡이라도 방송이 다르면 다른 직캠 — 제목에 방송 이름이 있으면 글에도 있어야 함
    SHOWS = [(r"inkigayo|인기가요", "인기가요|inkigayo"), (r"music\s?bank|뮤직뱅크|뮤뱅", "뮤직뱅크|뮤뱅|musicbank"), (r"music\s?core|음악중심|음중", "음악중심|음중|musiccore"),
             (r"m\s?countdown|엠카", "엠카|mcountdown"), (r"show\s?champion|쇼챔", "쇼챔|showchampion"), (r"the\s?show|더쇼", "더쇼|theshow")]
    need = next((k for b_, k in SHOWS if re.search(b_, base, re.I)), None)
    out = []
    for x in dash.get("media_posts_tw") or []:
        t = x.get("text") or ""
        if not x.get("at") or not (timedelta(0) <= now - _kst(x["at"]) < timedelta(hours=6)):
            continue
        kind_ok = re.search(r"페이스캠|face\s?cam", t, re.I) if face else re.search(r"직캠|fan\s?cam|focus", t, re.I) and not re.search(r"페이스캠|face\s?cam", t, re.I)
        if kind_ok and song and song in _norm(t) and (not need or re.search(need, _norm(t))):
            out.append({"url": x["url"], "handle": x.get("name") or "", "ids": []})
    return out


def held_check(api, priv, state):
    """건의함 '확인 대기' 글이 새로 생기면 관리자 기기로 알림 (같은 글은 한 번만)."""
    try:
        r = requests.get(api.rstrip("/") + "/board/held", headers={"Authorization": f"Bearer {_admin_token(priv)}"}, timeout=20)
        if r.status_code != 200:
            return state
        items = r.json().get("items") or []
    except Exception as e:  # noqa: BLE001
        print(f"[건의함] 확인 실패: {type(e).__name__}")
        return state
    seen = set(state.get("held_seen") or [])
    new = [x for x in items if x["id"] not in seen]
    if new:
        alert_admin(api, priv, f"🛡 건의함 확인 대기 {len(new)}개", "\n".join(f"· {x['title'][:40]}" for x in new[:3]), tag="wish-held", url="https://a2osoul-tracker.com/#community")
        print(f"[건의함] 확인 대기 알림 {len(new)}개")
    state["held_seen"] = [x["id"] for x in items][:100]
    return state


def vtip_check(api, priv, state):
    """사이트 '빠진 투표 제보'가 새로 들어오면 관리자 기기로 알림 → 트윗 페이지에서 확인 (같은 제보는 한 번만)."""
    try:
        r = requests.get(api.rstrip("/") + "/vote/pending", headers={"Authorization": f"Bearer {_admin_token(priv)}"}, timeout=20)
        if r.status_code != 200:
            return state
        items = r.json().get("items") or []
    except Exception as e:  # noqa: BLE001
        print(f"[투표 제보] 확인 실패: {type(e).__name__}")
        return state
    seen = set(state.get("vtip_seen") or [])
    new = [x for x in items if x["id"] not in seen]
    if new:
        alert_admin(api, priv, f"🗳 투표 제보 {len(new)}개", "\n".join(f"· {x['title'][:40]}" for x in new[:3]), tag="vote-tip", url="https://a2osoul-tracker.com/tweet.html")
        print(f"[투표 제보] 새 제보 알림 {len(new)}개")
    state["vtip_seen"] = [x["id"] for x in items][:100]
    return state


def _kst(s):
    return datetime.fromisoformat(s).replace(tzinfo=KST)


def _first_line(text):
    lines = [re.sub(r"^\[[^\]]*\]\s*", "", ln).strip() for ln in (text or "").splitlines()]
    return next((ln for ln in lines if ln), "")[:120]


def _vkey(v):
    """새 영상 트윗 키 — 제목까지 넣음: 예약 뒤 채널이 제목을 고치면 새 키로 다시 예약하고 옛 예약은 취소 (_run)"""
    return f"vd|{v['id']}|{hashlib.sha1(v['title'].encode()).hexdigest()[:6]}"


def candidates(dash, site, now):
    """지금 보낼 만한 알림 후보 [(key, topic, kind, data)]."""
    tr = dash.get("tr") or {}
    out = []
    # 점심 알림(lunch)은 뺌 — 문식당 앱이 폰 안에서 11:30 알림 (사이트 알림 목록에서도 없앰)
    for x in dash.get("notice_posts") or []:  # 새 공지 (최근 6시간 안)
        if x.get("at") and now - _kst(x["at"]) < timedelta(hours=6):
            out.append((f"np|{x['url']}", "notice", "notice", {"body": _first_line(x["text"]), "url": site + "#notice", "tr": {}}))
    for v in dash.get("prerecs") or []:  # 사녹 신청 시작 1시간 전 ~ 시작
        st = _kst(v["start"])
        if timedelta(0) <= st - now <= timedelta(hours=1, minutes=10):
            out.append((f"pr|{v['start']}|{v.get('show')}", "notice", "prerec",
                        {"body": f"{v.get('show', '')} {v['start'][11:]}", "url": site + "#vote", "tr": {v.get('show', ''): tr.get(v.get('show', ''), {})}}))
    for v in dash.get("votes") or []:  # 투표 마감 3시간 전
        end, start = _kst(v["end"]), _kst(v.get("start") or v["end"])
        if start <= now and timedelta(0) < end - now <= timedelta(hours=3):
            name = " · ".join(x for x in [v.get("show"), v.get("title")] if x)
            # 카드 이미지는 수집 다음 단계(Vote cards)에서 만들어져서, 새 투표는 첫 수집 땐 아직 없음 → 링크 글로 나가던 문제
            #   카드가 없으면 이번엔 건너뛰고 다음 수집(10분 뒤)에 이미지 글로 (마감 2시간 40분 전까지 없으면 링크 글로라도)
            has_card = (Path(__file__).resolve().parent.parent / "site" / "img" / "tw" / vote_card_name(v)).exists()
            if not has_card and end - now > timedelta(hours=2, minutes=40):
                continue
            out.append((f"vt|{v['end']}|{name}" + ("|img" if has_card else ""), "vote", "vote",
                        {"name": name, "t": v["end"][11:], "url": site + "#vote", "parts": [v.get("show"), v.get("title")], "tr": tr, "app": v.get("app") or "",
                         "card": vote_card_name(v)}))
    lives = (dash.get("info") or {}).get("show_live") or []
    # 일정에 시간이 없으면 기본 방송 시간 → 투표 가이드의 방송 시간 ('화 18:00 · SBS Life')으로 덮어씀
    air = {"더쇼": "18:00", "쇼챔피언": "18:00", "엠카운트다운": "18:00", "뮤직뱅크": "17:15", "음악중심": "15:15", "인기가요": "15:20"}
    for v in (dash.get("howto") or {}).get("voting") or []:
        m = re.search(r"(\d{1,2}):(\d{2})", v.get("when") or "")
        if m and v.get("show"):
            air[v["show"]] = f"{int(m.group(1)):02d}:{m.group(2)}"
    evs = dash.get("events") or []
    shows_on = {(e["date"], sh) for e in evs if e.get("type") == "음방" for sh in air if sh in (e.get("title") or "")}
    for e in evs:  # 음방·라이브 1시간 전 ~ 시작 30분 뒤 (생방송 보기 링크로)
        if e.get("type") not in ("음방", "라이브", "라디오") and not e.get("notify"):  # notify: true면 행사도 1시간 전 알림
            continue
        # 방송사 유튜브 라이브('[🔴라이브] 11/21 SATㅣ쇼! 음악중심ㅣ…')는 같은 날 '음악중심 출연' 일정이 있으면 건너뜀 (알림·초안 중복 + 긴 제목)
        if e.get("type") == "라이브" and any((e["date"], sh) in shows_on for sh in air if sh in (e.get("title") or "")):
            continue
        if e.get("credit"):  # 팬 계정이 주최하는 행사(단체 스밍·콜라보 등)는 푸시·트윗 둘 다 안 함
            continue
        tm = e.get("time") or next((t for sh, t in air.items() if sh in (e.get("title") or "")), None)
        if not (tm and re.fullmatch(r"\d{2}:\d{2}", tm)):
            continue
        st = _kst(f"{e['date']} {tm}")
        live = next((x for x in lives if x.get("show") and x["show"] in (e.get("title") or "")), None)
        if e.get("type") == "라이브" and re.match(r"https://(www\.)?(youtube\.com|youtu\.be)/", e.get("url") or ""):  # 일정에 라이브 주소가 직접 적혀 있으면 그 링크로 (레드카펫 등)
            live = {"url": e["url"]}
        if -timedelta(minutes=30) <= st - now <= timedelta(hours=1, minutes=10):
            out.append((f"ev|{e['date']}|{tm}|{e['title']}", "show", "show",
                        {"name": e["title"], "t": tm, "url": (live or {}).get("url") or site, "parts": [e["title"]], "tr": tr, "now": now >= st,
                         "credit": e.get("credit") or "", "no_draft": True}))  # 1시간 전은 푸시만
        if e.get("no_tweet"):  # 공식 글이 이미 있어 리트윗으로 대신하는 일정 — 푸시만
            continue
        # 트윗: 방송 시작 시각에 하나 — 3시간 전부터 미리 예약해 두고(트윗 페이지 '예약됨'에서 보고 취소 가능) 워커가 그 시각(post_at)에 올림
        # live_time: TV 방송 시각과 유튜브 라이브 시각이 다를 때 트윗은 라이브 시각 기준 (일정 표시는 time 그대로)
        ltm = e.get("live_time") if re.fullmatch(r"\d{2}:\d{2}", str(e.get("live_time") or "")) else tm
        lst = _kst(f"{e['date']} {ltm}")
        base = {"name": e["title"], "t": ltm, "url": (live or {}).get("url") or site, "parts": [e["title"]], "tr": tr,
                "credit": e.get("credit") or "", "draft_only": True}
        key_live = f"ev|{e['date']}|{ltm}|{e['title']}|live"
        bc_live = [x for x in dash.get("media_posts_tw") or [] if x.get("at") and -timedelta(minutes=40) <= _kst(x["at"]) - lst <= timedelta(minutes=30)
                   and LIVE_POST.search(x.get("text") or "")]
        if bc_live:  # 방송사·매체가 이 시간대에 '생방송·ON AIR' 글을 올림 → 그 글이 리트윗되니 우리 글은 취소
            out.append(_cancel(key_live))
            continue
        # 방송 시각이 기본값(air)과 다르게 확정되면(예: 음악중심 15:15 → 15:20) 기본 시각으로 걸어 둔 예약은 취소.
        #   기본 시각이 이미 지났으면 그 글이 올라갔을 테니 새 시각 글은 안 올림 (두 번 올라가는 것 막기)
        dtm = next((t for sh, t in air.items() if sh in (e.get("title") or "")), None)
        if dtm and dtm != ltm and -timedelta(hours=3) <= now - lst <= timedelta(minutes=20):
            out.append(_cancel(f"ev|{e['date']}|{dtm}|{e['title']}|live"))
            if now >= _kst(f"{e['date']} {dtm}"):
                continue
        for tag, at, extra in (("live", lst, {"now": True}),):  # 생방송 시작 시각에 '지금 생방송 중' 하나만 (5분 전 '곧 시작'은 안 올림)
            if -timedelta(hours=3) <= now - at <= timedelta(minutes=20):  # 3시간 전부터 예약 · 놓쳤으면 20분 안엔 바로
                out.append((f"ev|{e['date']}|{ltm}|{e['title']}|{tag}", "show", "show", {**base, **extra, "post_at": int(at.timestamp() * 1000)}))
    for c in dash.get("chart_moves") or []:  # 차트 첫 진입·10계단 이상 상승 (입력 후 3시간 안)
        if timedelta(0) <= now - _kst(c["at"]) <= timedelta(hours=3):
            out.append((f"ch|{c['song']}|{c['service']}|{c['at']}", "notice", "chart", {**c, "url": site + "#cheer", "tr": tr}))
    # 국내 음원 차트 (collector/kcharts.py가 1시간마다 기록)
    kc = dash.get("kcharts") or {}
    chk = kc.get("checked") or ""
    try:  # 1시간마다 기록한 차트 순위 {차트: {곡: {"YYYY-MM-DD HH": 순위}}}
        hist = json.loads(KCHARTS.read_text()).get("ranks") or {} if KCHARTS.exists() else {}
    except Exception:  # noqa: BLE001
        hist = {}
    if chk[:10] == now.strftime("%Y-%m-%d") and 9 <= int(chk[11:13] or 0) and now.hour < 12:  # 하루 한 번 오전 차트 요약 (9시 기록 기준)
        rows = {}
        for sg in kc.get("songs") or []:
            for r in sg.get("ranks") or []:
                if "주간" not in r["chart"]:
                    rows.setdefault(r["chart"], []).append((sg["song"], r["rank"], r.get("prev")))
        # 어제 하루 최고 순위 (9시엔 차트 밖인 날이 많아서) — 곡마다 최고 순위·차트에 있던 시간 수·그 전날 최고와 비교
        yd = (now - timedelta(days=1)).strftime("%Y-%m-%d")
        best = chart_best(hist, yd)
        if rows or best:
            out.append((f"cd|{chk[:10]}", "notice", "chart_day", {"hour": int(chk[11:13]), "date": chk[:10], "yd": yd, "rows": rows, "best": best,
                                                                 "url": site + "#cheer", "draft_only": True}))
    # iTunes 전 세계 앨범·곡 차트 (kworb, 하루 한 번 집계) — 크게 오를 때만: 상승(50위 안 5계단·그 밖 10계단 이상)·최고 순위·첫(재)진입·나라 1위
    try:
        itd = json.loads(ITUNES.read_text()) if ITUNES.exists() else {}
    except Exception:  # noqa: BLE001
        itd = {}
    for ikind in ("album", "song"):
        for ititle, iv in (itd.get(ikind) or {}).items():
            idays = iv.get("days") or {}
            if not idays:
                continue
            day = max(idays)
            if (now.date() - datetime.strptime(day, "%Y-%m-%d").date()).days > 2:
                continue
            cur = idays[day]
            pday = (datetime.strptime(day, "%Y-%m-%d") - timedelta(days=1)).strftime("%Y-%m-%d")
            prev = idays.get(pday)
            before = [x["pos"] for k, x in idays.items() if k < day] + [x["peak"] for k, x in idays.items() if k < day and x.get("peak")]  # kworb 최고 순위(Pk)도 (우리 기록 전 순위)
            best_before = min(before) if before else None
            no1 = [c for c, r in (cur.get("cc") or {}).items() if r == 1 and ((prev or {}).get("cc") or {}).get(c) != 1]
            reason = None
            if prev is None:
                reason = "re" if best_before else "new"
            elif best_before and cur["pos"] < best_before:
                reason = "peak"
            elif prev["pos"] - cur["pos"] >= (5 if cur["pos"] <= 50 else 10):
                reason = "rise"
            elif no1:
                reason = "no1"
            if not reason:
                continue
            card = f"itunes_{ikind}_{re.sub(r'[^A-Za-z0-9]+', '', ititle)[:24]}_{day}.jpg"
            if not (Path(__file__).resolve().parent.parent / "site" / "img" / "tw" / card).exists():
                continue  # 카드 이미지는 수집 다음 단계에서 만들어짐 → 다음 수집에 (투표 카드와 같은 방식)
            out.append((f"it|{ikind}|{ititle}|{day}", "notice", "itunes",
                        {"kind": ikind, "title": re.sub(r"\s*-\s*(EP|Single)$", "", ititle, flags=re.I), "day": day, "pos": cur["pos"],
                         "up": (prev["pos"] - cur["pos"]) if prev else None, "reason": reason, "cc": cur.get("cc") or {}, "no1": no1,
                         "card": card, "url": site + "#cheer", "auto": True, "draft_only": True}))
    if datetime.fromisoformat(RECAP_FROM) <= now < datetime.fromisoformat(RECAP_UNTIL):
        out.append(("recap|2026-12-28", "notice", "recap", {"url": site + "recap.html", "no_draft": True}))
    if datetime.fromisoformat(NEWYEAR_FROM) <= now < datetime.fromisoformat(NEWYEAR_UNTIL):
        out.append(("newyear|2027-01-01", "notice", "newyear", {"url": site + "newyear.html", "no_draft": True}))
    if datetime.fromisoformat(SANTA_FROM) <= now < datetime.fromisoformat(SANTA_UNTIL):
        out.append(("santa|2026-12-24", "notice", "santa", {"url": site + "santa.html", "no_draft": True}))
    if now < datetime.fromisoformat(APOLOGY_UNTIL):
        out.append(("sorry|video|2026-12-10", "video", "apology", {"url": site, "no_draft": True}))
    # Spotify 곡별 하루 재생 — 크게 오른 날만 (합계 +10%·곡 최고 기록·누적 500만 단위 돌파), 카드 이미지가 만들어진 뒤에 (12/10 수집분부터)
    try:
        import spotify as _sp
        sph = _sp.highlight()
    except Exception:  # noqa: BLE001
        sph = None
    if sph and sph["day"] >= "2026-12-10" and (now.date() - datetime.strptime(sph["day"], "%Y-%m-%d").date()).days <= 1 \
            and (Path(__file__).resolve().parent.parent / "site" / "img" / "tw" / sph["card"]).exists():
        out.append((f"sp|{sph['day']}", "notice", "spotify", {**sph, "url": site + "#cheer", "auto": True, "draft_only": True}))
    # 매일 아침 8시: 오늘 일정(총공·팬 주최 제외) + 오늘 마감 투표 → '음방·라이브' 알림 + X 글(링크 없음). 아무것도 없는 날은 안 보냄
    if 8 <= now.hour < 11:
        td = now.strftime("%Y-%m-%d")
        evs = sorted([e for e in dash.get("events") or [] if e.get("date") == td and e.get("type") != "총공" and not e.get("credit")],
                     key=lambda e: e.get("time") or "99")
        vts = sorted([v for v in dash.get("votes") or [] if (v.get("end") or "")[:10] == td and (v.get("end") or "") > now.strftime("%Y-%m-%d %H:%M")],
                     key=lambda v: v["end"])
        if evs or vts:
            out.append((f"td|{td}", "show", "today", {"date": td, "url": site + "#cheer", "auto": True, "tr": dash.get("tr") or {},
                                                      "events": [{"time": e.get("time") or "", "title": e["title"]} for e in evs],
                                                      "votes": [{"end": v["end"][11:16], "title": v.get("title") or "", "app": v.get("app") or ""} for v in vts]}))
    # 일요일 밤 주간 요약 — 카드(tools/make_weekly_card.py)가 만들어진 뒤 트윗만 (알림 없음)
    if now.weekday() == 6 and now.hour >= 20:
        try:
            import weekly as _wk
            wk = _wk.summary(dash, now.replace(tzinfo=None))
        except Exception:  # noqa: BLE001
            wk = None
        if wk and (Path(__file__).resolve().parent.parent / "site" / "img" / "tw" / wk["card"]).exists():
            out.append((f"wk|{wk['to']}", "notice", "weekly", {**wk, "url": site, "auto": True, "draft_only": True}))
    # 한터 일간 앨범 차트 — 크게 오른 날만 (sales.HANTEO_TOP위 안·하루 500장 이상), 카드가 만들어진 뒤 자동 (링크 없음, 알림 없음)
    try:
        import sales as _sl
        hth = _sl.hanteo_highlight()
    except Exception:  # noqa: BLE001
        hth = None
    if hth and (now.date() - datetime.strptime(hth["date"], "%Y-%m-%d").date()).days <= 2 \
            and (Path(__file__).resolve().parent.parent / "site" / "img" / "tw" / hth["card"]).exists():
        out.append((f"ht|{hth['date']}", "notice", "hanteo", {**hth, "url": site + "#cheer", "auto": True, "draft_only": True}))
    try:  # 써클 주간 10위 안 또는 누적 10만 단위 돌파 — 그 주 발표 뒤 한 번
        ch = _sl.circle_highlight()
    except Exception:  # noqa: BLE001
        ch = None
    if ch and (Path(__file__).resolve().parent.parent / "site" / "img" / "tw" / ch["card"]).exists():
        out.append((f"cc|{ch['week']}", "notice", "circle", {**ch, "url": site + "#cheer", "auto": True, "draft_only": True}))
    try:  # 한터 주간 — 월요일에 나온 지난주 순위가 sales.HANTEO_TOP위 안이면 한 번 (HANTEO_TOP_V1)
        htw = _sl.hanteo_weekly_highlight()
    except Exception:  # noqa: BLE001
        htw = None
    if htw and (Path(__file__).resolve().parent.parent / "site" / "img" / "tw" / htw["card"]).exists():
        out.append((f"htw|{htw['date']}", "notice", "hanteo", {**htw, "url": site + "#cheer", "auto": True, "draft_only": True}))
    try:  # 한터 월간 — 지난달 차트가 나온 달에 한 번
        htm = _sl.hanteo_monthly_highlight()
    except Exception:  # noqa: BLE001
        htm = None
    if htm and (Path(__file__).resolve().parent.parent / "site" / "img" / "tw" / htm["card"]).exists():
        out.append((f"htm|{htm['date']}", "notice", "hanteo", {**htm, "url": site + "#cheer", "auto": True, "draft_only": True}))
    nowh = chk[:13].replace("T", " ")
    for chart, by in hist.items():
        for song, hours in by.items():
            if hours and min(hours) == nowh and now - _kst(nowh + ":00") < timedelta(hours=3):
                out.append((f"ki|{chart}|{song}", "notice", "chart", {"kind": "new", "service": chart, "song": song, "rank": hours[nowh],
                                                                      "url": site + "#cheer", "tr": tr, "auto": True}))
    for x in dash.get("timeline") or []:  # MV 조회수·구독자 돌파 (돌파한 날·다음 날까지)
        if x.get("kind") in ("views", "subs") and x.get("n") and now.date() - _kst(x["date"] + " 00:00").date() <= timedelta(days=1):
            out.append((f"ms|{x['kind']}|{x.get('name', '')}|{x['n']}", "video", x["kind"],
                        {"name": x.get("name") or "", "n": x["n"], "url": x.get("url") or site}))
    # 음원 총공(총공팀 공지)·해외 팬 콜라보(스테이션헤드 등) — 시작 1시간 전쯤 + 진행 중에 트윗 초안만
    # (팬 주최라 푸시·자동 업로드 없음, tweet.html에서 확인 후 올림)
    jobs = [(e, "stream") for e in evs if e.get("type") == "총공"] + [(c, "collab") for c in dash.get("collabs") or []]
    for e, kind in jobs:
        if not re.fullmatch(r"\d{2}:\d{2}", e.get("time") or ""):
            continue
        st = _kst(f"{e['date']} {e['time']}")
        mm = re.search(r"\(~\s*(\d{1,2}):(\d{2})\)", e["title"])
        end = _kst(f"{e['date']} 00:00") + timedelta(hours=int(mm.group(1)), minutes=int(mm.group(2))) if mm else st + timedelta(hours=1)
        if end <= st:
            end += timedelta(days=1)
        base = {"name": re.sub(r"\s*\(~[^)]*\)", "", e["title"]).strip(), "t": e["time"], "end": f"{mm.group(1)}:{mm.group(2)}" if mm else "",
                "end_real": end.strftime("%H:%M"), "post": e.get("url") or "", "url": site + "#cheer", "with": e.get("with") or "",
                "draft_only": True}
        key = f"{'sg' if kind == 'stream' else 'cb'}|{e['date']}|{e['time']}|{e['title']}"
        # fallback_at: 그때까지 tweet.html에서 올리기·건너뛰기를 안 하면 워커가 자동으로 올림 (자는 시간 대비)
        if kind == "stream":  # 음원 총공: 우리 글(링크 $0.20) 대신 시작 시각에 총공팀 공지를 리트윗 (끝나기 30분 전까지)
            if "/status/" in base["post"] and timedelta(0) <= now - st <= end - st - timedelta(minutes=30):
                out.append((f"rt|{base['post']}", "media", "media", {"name": e.get("credit") or "총공팀", "title": "음원 총공",
                                                                    "url": base["post"], "members": [], "rt": True}))
            continue
        if -timedelta(minutes=20) <= st - now <= timedelta(hours=1, minutes=10):  # 시작 전 → 시작 10분 전 자동
            out.append((key, "show", kind, {**base, "fallback_at": int((st - timedelta(minutes=10)).timestamp() * 1000)}))
        elif st + timedelta(minutes=30) <= now <= end - timedelta(minutes=30):  # 진행 중 (시작 30분 뒤 ~ 끝나기 30분 전) → 20분 뒤 자동
            out.append((key + "|live", "show", kind, {**base, "now": True, "fallback_at": int((now + timedelta(minutes=20)).timestamp() * 1000)}))
    for x in dash.get("radio_plays") or []:  # 라디오 선곡 (오늘·어제) → 초안, 1시간 안에 안 보면 자동 (새벽이면 9시에)
        if not x.get("date") or (now.date() - _kst(x["date"] + " 00:00").date()).days > 1:
            continue
        fb = now + timedelta(hours=1)
        if fb.hour < 9:
            fb = fb.replace(hour=9, minute=0, second=0, microsecond=0)
        # 방송 시간대: 선곡표 시각이 없으면(MBC) 사이트 편성표(howto.yml radio.programs)에서
        pg = next((p for p in ((dash.get("howto") or {}).get("radio") or {}).get("programs") or []
                   if p.get("station") == x.get("station") and re.sub(r"\s", "", p.get("name", "")) in re.sub(r"\s", "", x.get("program") or "")), None)
        slot = (pg["start"], pg.get("end", "")) if pg and pg.get("start") else None
        out.append((f"rd|{x['date']}|{x.get('station')}|{x.get('program')}|{x.get('song')}", "notice", "radio",
                    {**x, "slot": slot, "today": x["date"] == now.strftime("%Y-%m-%d"), "draft_only": True, "fallback_at": int(fb.timestamp() * 1000)}))
    for n in dash.get("nominees") or []:  # 음방 1위 후보 — 방송 당일, 방송 끝나기 전까지
        tm = air.get(n["show"]) or ""
        end = _kst(f"{n['date']} {tm or '23:00'}") + timedelta(hours=1)
        if n["date"] == now.strftime("%Y-%m-%d") and now <= end:
            live = next((x for x in lives if x.get("show") and x["show"] in n["show"]), None)
            out.append((f"nm|{n['date']}|{n['show']}", "vote", "nominee",
                        {"show": n["show"], "t": tm or "", "url": (live or {}).get("url") or site + "#cheer", "tr": tr}))
    today = now.strftime("%m-%d")
    for m in dash.get("members") or []:  # 멤버 생일 당일 (KST 0시부터 하루 동안, 한 번만)
        if m.get("birthday") == today:
            out.append((f"bd|{now.year}|{m['name']}", "birthday", "birthday",
                        {"name": m["name"], "ko": m.get("ko") or m["name"], "url": site + "#member/" + m["name"],
                         "tags": (m.get("birthday_tags") or {}).get(str(now.year)) or []}))
    mems = dash.get("members") or []
    pub = lambda v: datetime.fromisoformat(v["published_at"].replace("Z", "+00:00"))  # noqa: E731
    # 자동 찾기로 찾은 영상(등록 채널 밖)은 방송사 채널 것만 알림·트윗 — 팬·언론사 채널 영상은 사이트에만 (12/10 팬 편집 영상 오알림)
    recent = [v for v in dash.get("videos") or [] if v.get("published_at") and now - pub(v) < timedelta(hours=3)
              and (not v.get("found") or v.get("bc"))]
    # 멤버 한 명씩 나온 영상(직캠·페이스캠)이 같은 채널·같은 제목으로 여러 개 → 공식 계정처럼 한 글에 '#멤버: 링크'로 묶음
    groups = {}
    for v in recent:
        ms = _members_in(v, mems)
        if len(ms) == 1:
            groups.setdefault((v.get("channel") or "", _strip_member(v["title"], ms[0])), []).append((v, ms[0]))
    grouped = set()
    order = {m["name"]: i for i, m in enumerate(mems)}
    for (ch, base), lst in groups.items():
        if len(lst) < 2:
            continue
        grouped.update(v["id"] for v, _ in lst)
        for v, _ in lst:  # 한 개짜리로 먼저 예약됐던 영상은 묶음으로 가니 취소
            out.extend([_cancel(f"vd|{v['id']}"), _cancel(_vkey(v))])
        ids = {v["id"] for v, _ in lst}
        hits = [p for p in dash.get("media_cams") or [] if ids & set(p["ids"])]
        if not hits:  # 안전장치: 링크를 못 읽었어도 방송사·매체가 같은 곡 직캠(또는 페이스캠) 글을 6시간 안에 올렸으면 그 글로 봄
            hits = _cam_posts_like(base, dash, now)
        if hits:  # 방송사 공식 계정이 묶어서 올렸으면 그 글을 리트윗 (우리 예약 글은 취소)
            for p in hits:
                out.append((f"rt|{p['url']}", "media", "media", {"name": p.get("handle") or "", "title": base[:100], "url": p["url"],
                                                                "members": [], "rt": True}))
            out.extend(_cancel(f"vg|{ch}|{base[:60]}|{i}") for i in range(4))
            continue
        if now - max(pub(v) for v, _ in lst) < timedelta(minutes=VIDEO_WAIT):
            continue  # 줄줄이 올라오는 중 — 마지막 영상 30분 뒤 묶어서 예약 (그사이 공식 글 나오면 리트윗 — 우리 글(링크 $0.20)보다 쌈)
        lst.sort(key=lambda x: order.get(x[1][0], 99))
        for i in range(0, len(lst), 5):  # 5명씩 (280자 안에 들어가게)
            part = lst[i:i + 5]
            out.append((f"vg|{ch}|{base[:60]}|{i // 5}", "video", "video",
                        {"title": base[:90], "url": f"https://youtu.be/{part[0][0]['id']}", "members": [],
                         "cams": [[m[1] or m[0], v["id"]] for v, m in part], "auto": True,
                         "post_at": int((now + timedelta(minutes=5)).timestamp() * 1000)}))  # 5분 예약 (예약됨에서 취소 가능)
    # 매체 글 + @A2O_SOUL 공식 글(본문에 유튜브·쇼츠 주소) — 공식이 같은 영상을 올렸으면 그 글이 리트윗되니 우리 글 안 올림
    mposts = (dash.get("media_posts_tw") or []) + [x for x in dash.get("ig_feed") or [] if x.get("account") == "x"]

    def same_post(v):  # 이 영상을 알리는 매체·공식 X 글 (영상 주소가 있거나, 같은 채널 계정이 같은 제목으로 올림) → 그 글은 리트윗되니 초안 안 만듦
        core = re.sub(r"\s*[｜|]\s*#?Shorts.*$|#\S+", "", v["title"], flags=re.I).strip()[:30].lower()
        return any(v["id"] in (x.get("text") or "") or ((x.get("name") or "").lower() == (v.get("channel") or "").lower()
                                                         and core and core in (x.get("text") or "").lower()) for x in mposts)
    for v in recent:  # 새 영상 (MV·무대·콘텐츠·직캠)
        if v["id"] in grouped:  # 직캠 1개짜리도 다른 영상처럼 (10분 예약, 그사이 묶음이 되거나 공식 글 나오면 취소)
            continue
        if same_post(v):  # 공식·매체 X 글이 있으면 그 글이 리트윗되니 우리 예약 글은 취소
            out.extend([_cancel(f"vd|{v['id']}"), _cancel(_vkey(v))])
            continue
        at = max(pub(v) + timedelta(minutes=VIDEO_WAIT), now + timedelta(minutes=3))  # 올라오고 30분 뒤로 예약 — 그사이 공식 글 나오면 취소
        out.append((_vkey(v), "video", "video", {"title": v["title"][:90], "url": f"https://youtu.be/{v['id']}", "due": int((pub(v) + timedelta(minutes=VIDEO_WAIT)).timestamp() * 1000),
                                                         "members": _members_in(v, mems), "auto": True, "post_at": int(at.timestamp() * 1000)}))
    for x in dash.get("media_posts_tw") or dash.get("media_posts") or []:  # 매체·방송사 계정의 A2O SOUL 글 (3시간 안) — 바로 리트윗, 푸시는 안 보냄
        if x.get("at") and timedelta(0) <= now - _kst(x["at"]) < timedelta(hours=3) and f"rt|{x['url']}" not in {o[0] for o in out}:
            head = next((ln for ln in (x.get("text") or "").splitlines() if re.sub(r"#\S+|https?://\S+", "", ln).strip()), "")
            head = re.sub(r"\s*https?://\S+", "", head).strip()[:100]
            out.append((f"rt|{x['url']}", "media", "media", {"name": x.get("name") or x.get("handle") or "", "title": head, "url": x["url"],
                                                            "members": _members_in({"title": x.get("text") or ""}, dash.get("members") or []),
                                                            "rt": True}))  # 목록(x_media) 계정 + 자동으로 찾은 인증 기업·기관 계정(투표 앱·판매처 제외) 모두 바로 리트윗
    seen = set()
    for x in dash.get("photos") or []:  # 공식 계정 사진 글 ([📸]·컨셉 포토·생일 등, 공지 이미지는 사진 모음에서 이미 빠짐 · 3시간 안) — 확인 없이 바로 리트윗 (푸시는 안 보냄)
        u = x.get("url") or ""
        if x.get("account") != "x" or "/a2o_soul/status/" not in u.lower() or u in seen:
            continue
        seen.add(u)
        if x.get("at") and timedelta(0) <= now - _kst(x["at"]) < timedelta(hours=3):
            out.append((f"rt|{u}", "media", "media", {"name": "A2O SOUL", "title": (x.get("text") or "[📸]").strip()[:100], "url": u,
                                                     "members": [], "rt": True}))
    for x in dash.get("official_x") or []:  # @A2O_SOUL 글 전부 (링크·영상·공지 포함, 3시간 안) — 바로 리트윗 (사진 글과 같은 키라 중복 없음)
        if x.get("at") and timedelta(0) <= now - _kst(x["at"]) < timedelta(hours=3) and f"rt|{x['url']}" not in {o[0] for o in out}:
            out.append((f"rt|{x['url']}", "media", "media", {"name": "A2O SOUL", "title": "공식", "url": x["url"], "members": [], "rt": True}))
    for x in dash.get("vote_wins") or []:  # 투표 앱·방송사의 A2O SOUL 투표 글 전부 (6시간 안 — 투표 검색이 평소 3시간마다) — 바로 리트윗
        if x.get("at") and timedelta(0) <= now - _kst(x["at"]) < timedelta(hours=6):
            out.append((f"rt|{x['url']}", "media", "media", {"name": x.get("by") or "", "title": "투표", "url": x["url"], "members": [], "rt": True}))
    for x in dash.get("show_fancams") or []:  # 방송사 공식 직캠 글 (4시간 안 — 음방 사진 검색이 1~3시간마다) — 바로 리트윗
        if x.get("at") and timedelta(0) <= now - _kst(x["at"]) < timedelta(hours=4):
            out.append((f"rt|{x['url']}", "media", "media", {"name": x.get("by") or "", "title": "직캠", "url": x["url"], "members": [], "rt": True}))
    for x in (dash.get("info") or {}).get("scheduled_tweets") or []:  # 운영자가 정해 둔 글 — 6시간 전부터 예약(트윗 페이지 ⏰ 예약됨에서 취소 가능), 그 시각에 올림 · 푸시 없음
        try:
            at = _kst(str(x["at"]))
        except Exception:  # noqa: BLE001
            continue
        if x.get("text") and timedelta(0) < at - now <= timedelta(hours=6):
            key = f"mt|{x['at']}|{hashlib.md5(x['text'].encode()).hexdigest()[:8]}"
            out.append((key, "notice", "manual", {"text": x["text"].strip(), "auto": True, "post_at": int(at.timestamp() * 1000), "draft_only": True, "url": site,
                                                   **({"image": str(x["image"])} if x.get("image") else {})}))
    return out


def _cancel(key):
    """예약해 둔 트윗 취소 요청 (공식 글이 나와서 리트윗으로 대신할 때)"""
    return (f"cx|{key}", "cancel", "cancel", {"cancel": key, "draft_only": True})


def _strip_member(title, m):
    """제목에서 멤버 이름(영문·한글)을 빼서 같은 무대 영상끼리 묶을 수 있게"""
    en, ko = m
    t = re.sub(rf"(?<![A-Za-z]){re.escape(en)}(?![A-Za-z])", "", title)
    if ko:
        t = re.sub(rf"(?<![가-힣]){re.escape(ko)}(?![가-힣])", "", t)
    t = re.sub(r"\(\s+", "(", re.sub(r"\s+\)", ")", t))
    return re.sub(r"\s{2,}", " ", t).strip()


def _members_in(v, members):
    """영상에 나온 멤버 [(영문, 한글)] — member 필드 + 제목 속 이름 (한 글자 한글 이름은 오탐이 많아 필드로만)."""
    title = v.get("title") or ""
    out = []
    for m in members:
        en, ko = m["name"], m.get("ko") or ""
        hit = v.get("member") == en or re.search(rf"(?<![A-Za-z]){re.escape(en)}(?![A-Za-z])", title) \
            or (len(ko) >= 2 and ko in title)
        if hit:
            out.append((en, ko))
    return out


def compose(kind, data, lang, group=None):
    m = MSG.get(lang) or MSG["en"]
    trs = lambda s: (((data.get("tr") or {}).get(s) or {}).get(lang) or ((data.get("tr") or {}).get(s) or {}).get("en") or s) if s and lang != "ko" else s  # noqa: E731
    if kind == "today":  # 오늘 일정 (아침 8시)
        ev, vt = data["events"], data["votes"]
        title = TODAY_T.get(lang, TODAY_T["en"]).format(n=len(ev) + len(vt))
        parts = [f"{e['time']} {trs(e['title'])}".strip() for e in ev] + [f"🗳 {re.sub(r'^[^0-9A-Za-z가-힣ぁ-ん一-鿿]+', '', trs(v['title']))} ({v['end']})" for v in vt]
        return title, " · ".join(parts)[:180], data["url"]
    if kind == "notice":
        return m["notice"], data["body"], data["url"]
    if kind == "prerec":
        return m["prerec"], data["body"], data["url"]
    if kind == "vote":
        name = " · ".join(trs(p) for p in data["parts"] if p) if lang != "ko" else data["name"]
        app = data.get("app") or ""  # '마이원픽(MY1PICK)' → 한국어 '마이원픽', 다른 언어 'MY1PICK'
        mm = re.fullmatch(r"(.+?)\((.+)\)", app)
        app = (mm.group(1) if lang == "ko" else mm.group(2)) if mm else app
        if app:
            name += f" ({app})"
        return m["vote"], m["vote_body"].format(name=name, t=data["t"]), data["url"]
    if kind == "show":
        name = data["name"]
        if lang != "ko":  # '더쇼 출연' → 'On THE SHOW' (방송 이름은 translations.yml)
            mm = re.fullmatch(r"(.+?)\s*출연", name)
            name = m["ev_show"].format(show=trs(mm.group(1))) if mm else trs(name)
        return (m["show_now"] if data.get("now") else m["show"]), m["show_body"].format(name=name, t=data["t"]), data["url"]
    if kind in ("views", "subs"):
        n = data["n"]
        num = (f"{n // 100000000}억" if n >= 100000000 and n % 100000000 == 0 else f"{n // 10000:,}만" if n >= 10000 else f"{n:,}") if lang == "ko" \
            else (f"{n / 1e8:g}億" if n >= 1e8 else f"{n / 1e4:g}万" if n >= 1e4 else str(n)) if lang in ("ja", "zh") \
            else (f"{n / 1e6:g}M" if n >= 1e6 else f"{n / 1e3:g}K" if n >= 1e3 else str(n))
        return m[kind].format(name=data["name"], n=num), "", data["url"]
    if kind == "chart":
        svc = trs(data["service"])
        if data["kind"] == "new":
            return m["chart_new"].format(service=svc), m["chart_new_body"].format(song=data["song"], rank=data["rank"]), data["url"]
        return m["chart_up"].format(service=svc), m["chart_up_body"].format(song=data["song"], rank=data["rank"], n=data["prev"] - data["rank"]), data["url"]
    if kind == "nominee":
        show = trs(data["show"])
        return m["nominee"].format(show=show), (m["nominee_body"].format(t=data["t"]) if data["t"] else ""), data["url"]
    if kind == "birthday":
        name = data["ko"] if lang == "ko" else data["name"]
        return m["birthday"].format(name=name), m["birthday_body"].format(name=name), data["url"]
    if kind == "lunch":
        return m["lunch"], m["lunch_body"], data["url"]
    if kind == "recap":
        t, b = RECAP.get(lang) or RECAP["en"]
        return t, b, data["url"]
    if kind == "newyear":
        t, b = NEWYEAR.get(lang) or NEWYEAR["en"]
        return t, b, data["url"]
    if kind == "santa":
        t, b = SANTA.get(lang) or SANTA["en"]
        return t, b, data["url"]
    if kind == "apology":
        t, b = APOLOGY.get(lang) or APOLOGY["en"]
        return t, b, data["url"]
    if kind == "video":
        body = data["title"] if not group or len(group) < 2 else m["video_more"].format(title=data["title"], n=len(group) - 1)
        return m["video"], body, data["url"]
    return "A2O SOUL", "", data.get("url")


# 트윗 초안 해시태그 — 공식 계정·유통사(STONE MUSIC)가 쓰는 표기에 맞춤
TODAY_T = {"ko": "📅 오늘 A2O SOUL 일정 {n}개", "en": "📅 A2O SOUL today: {n} events", "ja": "📅 今日のA2O SOUL予定 {n}件",
           "zh": "📅 A2O SOUL 今日行程 {n}项", "es": "📅 A2O SOUL hoy: {n} eventos", "id": "📅 Jadwal A2O SOUL hari ini: {n}",
           "th": "📅 ตารางวันนี้ของ A2O SOUL {n} รายการ", "pt": "📅 A2O SOUL hoje: {n} eventos", "vi": "📅 Lịch A2O SOUL hôm nay: {n}",
           "fil": "📅 A2O SOUL ngayon: {n} kaganapan"}
TAGS = "#A2OSOUL #A2O_SOUL #에이투오소울 #에투소"  # 기본 해시태그 (운영자 지정) — 280자 넘으면 #A2O_SOUL부터 뺌
SONG_TAGS = {"Dancing in the Dark": "#Dancing_in_the_Dark", "SUPERSTAR": "#SUPERSTAR"}  # 글에 곡 이름이 있으면
ACTIVE_TAG = "#Dancing_in_the_Dark"  # 지금 활동곡 — 모든 초안에 항상 (활동이 바뀌면 고치기)
LIVE_POST = re.compile(r"생방송|본방|ON\s?AIR|LIVE|잠시 후|곧 (?:시작|만나)|지금 (?:바로|방송)", re.I)
VIDEO_WAIT = 30  # 새 영상 트윗 대기(분) — 그사이 공식·매체 글이 나오면 그 글 리트윗으로 대신 (X: 링크 글 $0.20 > 리트윗)
NO_LINK_KINDS = {"birthday", "chart_day", "chart", "views", "radio", "itunes", "spotify", "today", "weekly", "hanteo", "circle"}  # 생일·차트 요약·차트 진입
MS_ABBR = {"Dancing in the Dark": "DITD"}  # 조회수 돌파 해시태그 (팬덤에서 쓰는 형식: #DITD_5M)
ERA_TAGS = "#SUPERSTAR #ZalphaPop"  # 지금 활동(앨범·레이블) — 280자 넘으면 빠짐
# 확실한 정보라 확인 없이 바로 올리는 종류 (일정·생일·조회수처럼 데이터에서 그대로 나오는 것)
AUTO_POST = {"show", "birthday", "views", "subs"}


def x_weight(s):
    """X 글자 수: 링크 23, 한글·한자·이모지 2, 나머지 1 (최대 280)."""
    n = 23 * len(re.findall(r"https?://\S+", s))
    for ch in re.sub(r"https?://\S+", "", s):
        c = ord(ch)
        n += 1 if (c <= 4351 or 8192 <= c <= 8205 or 8208 <= c <= 8223 or 8242 <= c <= 8247) else 2
    return n


def _josa(word, with_final, without_final):
    """한글 받침에 따라 조사 (과/와 등) — 한글이 아니면 받침 없는 쪽"""
    c = ord(word[-1]) if word else 0
    return with_final if 0xAC00 <= c <= 0xD7A3 and (c - 0xAC00) % 28 else without_final


def _src_x(text):
    """트래커 X 글의 사이트 링크에 ?src=xbot (데이터 탭 '들어온 곳'에서 따로 셈). 링크 길이는 X가 23자로 세서 글자 수 영향 없음."""
    def add(m):
        u = m.group(0)
        base, _, frag = u.partition("#")
        if "src=" in base:
            return u
        return base + ("&" if "?" in base else "?") + "src=xbot" + ("#" + frag if frag else "")
    return re.sub(r"https://a2osoul-tracker\.com/[^\s]*", add, text)


def tweet_text(kind, data):
    """알림 내용 → X 글 초안: 한국어 + 영어 한 줄 + 링크 + 해시태그(그룹·곡·활동·멤버). 280자 넘으면 활동 태그 → 영어 줄 순서로 뺌."""
    en, links, quote = "", [], ""  # quote: 맨 끝에 붙이는 글 주소 → X가 인용으로 보여줌
    if kind == "manual":  # 운영자가 정해 둔 글 그대로 (info.yml scheduled_tweets)
        return data["text"]
    if kind == "radio":  # 라디오 선곡 — 운영자가 정한 문구 그대로 (영어 줄·링크 없음)
        when = "오늘" if data.get("today") else f"{int(data['date'][5:7])}/{int(data['date'][8:10])}"
        song = data["song"]
        def hk(hm):  # "22:00" → "밤 10시", "07:44" → "아침 7시 44분"
            h, m = int(hm[:2]) % 24, int(hm[3:5])
            part = "새벽" if h < 6 else "아침" if h < 11 else "낮" if h < 17 else "저녁" if h < 20 else "밤"
            return f"{part} {h % 12 or 12}시" + (f" {m}분" if m else "")
        if data.get("time"):
            at = f"({hk(data['time'])})"
        elif data.get("slot"):
            a, b = data["slot"]
            at = f"({hk(a)}~{(int(b[:2]) % 12 or 12) if b else ''}시)" if b else f"({hk(a)})"
        else:
            at = ""
        txt = (f"📻 {when} {data.get('station', '')} '{data.get('program', '')}'{at}에서 A2O SOUL '{song}'{_josa(song, '이', '가')} 선곡되었어요!\n"
                f"라디오에서 더 자주 들을 수 있게 신청곡 많이 보내 주세요 💜\n"
                f"✉️ 신청 방법: ON:SOUL 응원 탭 → 응원 가이드\n\n"
                f"#A2OSOUL #A2O_SOUL #에이투오소울 #에투소 #{re.sub(r'[^0-9A-Za-z가-힣]', '', song)}")
        return txt if x_weight(txt) <= 280 else txt.replace(' #A2O_SOUL', '')  # 곡·프로그램 이름이 길면 태그 하나 빼기
    if kind == "circle":  # 써클 주간 상위권·누적 돌파 — 국내 차트라 한국어만, 링크 없음
        f_, t_ = data["from"], data["to"]
        wk = f"{int(f_[5:7])}/{int(f_[8:10])}~{int(t_[5:7])}/{int(t_[8:10])}"
        if not data.get("milestone", True):  # 순위만 (누적 돌파 아님)
            return (f"💿 {data['album']} 써클차트 주간 앨범 {data['rank']}위 ({wk})\n"
                    f"주간 {data['week_sales']:,}장 · 누적 {data['cum']:,}장 (출고량 기준)\n\n{TAGS} #SUPERSTAR")
        return (f"💿 {data['album']} 써클차트 누적 판매량 {data['man']}만 장 돌파\n"
                f"누적 {data['cum']:,}장 · {wk} 주간 {data['week_sales']:,}장" + (f" ({data['rank']}위)" if data.get("rank") else "")
                + f"\n\n{TAGS} #SUPERSTAR")
    if kind == "hanteo":  # 한터 일간 — 국내 차트라 한국어만, 링크 없음
        d_ = data["date"]
        if data.get("term") == "monthly":  # 일간·주간·월간을 글에 꼭 적기
            line = f"💿 {data['album']} 한터차트 월간 앨범 {data['rank']}위 ({int(d_[5:7])}월)"
            if data.get("sales", 0) >= 500:
                line += f"\n{int(d_[5:7])}월 한 달 {data['sales']:,}장 판매"
        elif data.get("term") == "weekly":
            e_ = data["end"]
            line = f"💿 {data['album']} 한터차트 주간 앨범 {data['rank']}위 ({int(d_[5:7])}/{int(d_[8:10])}~{int(e_[5:7])}/{int(e_[8:10])} 집계)"
            if data.get("sales"):
                line += f"\n한 주 {data['sales']:,}장"
                if data.get("prev", 0) > data["rank"]:
                    line += f" · 전주 {data['prev']}위에서 {data['prev'] - data['rank']}계단 상승"
        else:
            line = f"💿 {data['album']} 한터차트 일간 앨범 {data['rank']}위 ({int(d_[5:7])}/{int(d_[8:10])} 집계)"
            if data.get("sales", 0) >= 500:
                line += f"\n하루 {data['sales']:,}장 (판매처 등록 기준)"
        return line + f"\n\n{TAGS} #SUPERSTAR"
    if kind == "weekly":  # 주간 요약 — 한국어, 링크 없음 (숫자는 카드에도)
        def man(n):
            return f"{n // 10000:,}만" if n >= 1_000_000 else f"{n / 10000:.1f}".rstrip("0").rstrip(".") + "만" if n >= 10000 else f"{n:,}"
        w = data
        lines = [f"📊 이번 주 A2O SOUL ({w['label'].replace(' ', '')})"]
        if w.get("mv_gain"):
            lines.append(f"🎬 MV 조회수 +{man(w['mv_gain'])}")
        if w.get("sp_gain"):
            lines.append(f"🎧 Spotify 재생 +{man(w['sp_gain'])}")
        if w.get("ig_gain"):
            lines.append(f"📸 인스타 팔로워 +{man(w['ig_gain'])}")
        if w.get("videos"):
            lines.append(f"🎥 새 영상 {w['videos']}개")
        if w.get("wins"):
            lines.append(f"🏆 음방 1위 {len(w['wins'])}번")
        if w.get("hanteo"):
            lines.append(f"💿 한터 일간 최고 {w['hanteo']}위")
        if w.get("itunes"):
            lines.append(f"🌍 iTunes 전 세계 최고 #{w['itunes']['pos']}")
        txt = "\n".join(lines) + f"\n\n{TAGS}"
        return txt if x_weight(txt) <= 280 else txt.replace(" #A2O_SOUL", "")
    if kind == "today":  # 오늘 일정 — 한국어만, 링크 없음
        d_ = datetime.strptime(data["date"], "%Y-%m-%d")
        head = f"📅 오늘({d_.month}/{d_.day} {'월화수목금토일'[d_.weekday()]}) A2O SOUL"
        lines = [f"{e['time']} {e['title']}".strip() for e in data["events"]]
        lines += [f"🗳 오늘 마감: {re.sub(r'^[^0-9A-Za-z가-힣]+', '', v['title'])} ({v['end']})" for v in data["votes"]]
        while lines:
            txt = head + "\n" + "\n".join(lines) + f"\n\n{TAGS}"
            if x_weight(txt) <= 280:
                return txt
            lines = lines[:-1]  # 길면 뒤에서부터 뺌
        return head + f"\n\n{TAGS}"
    site_url = "https://a2osoul-tracker.com/"
    if kind == "media":  # 매체 글은 초안 페이지에서 리트윗 (본문은 미리보기용)
        title, body, url = f"📸 {data['name']} 새 콘텐츠", data["title"], data["url"]
    elif kind == "show" and (data.get("now") or data.get("soon")):  # 방송 5분 전 / 시작 뒤
        mm = re.fullmatch(r"(.+?)\s*출연", data["name"])
        show = mm.group(1) if mm else data["name"]
        show_en = (((data.get("tr") or {}).get(show) or {}).get("en")) or show
        if data.get("soon"):
            title, body = f"⏰ 곧 {show} 생방송!", f"{data['t']} 시작 — A2O SOUL 무대 함께 봐요 💜"
            en = f"⏰ {show_en} starts soon ({data['t']} KST)"
        else:
            title, body = f"🔴 지금 {show} 생방송 중!", "A2O SOUL 무대 같이 봐요 💜"
            en = ""  # 생방송 중 글은 영어 줄 없이 (운영자 요청)
        url = data["url"]
        site_cheer = "https://a2osoul-tracker.com/#cheer"
        links = [f"📺 생방송 보기 {url}"]  # 생방송 중엔 방송 보는 링크만 (응원법 링크 X — 운영자 요청)
        if not url or url.rstrip("/") == site_url.rstrip("/"):  # 생방송 링크를 모르면 (예: ENA TV) 사이트 링크만
            links = [f"💜 응원법·투표 {site_cheer}"]
    elif kind == "itunes":  # iTunes 전 세계 차트 — 해외 팬 대상이라 영어 먼저, 나라별 순위(높은 순 6개), 한국어 한 줄
        url = data["url"]
        t_, p_, up = data["title"], data["pos"], data.get("up")
        chart = "Worldwide iTunes " + ("Album" if data["kind"] == "album" else "Song") + " Chart"
        ko_chart = "전 세계 아이튠즈 " + ("앨범" if data["kind"] == "album" else "곡") + " 차트"
        r = data["reason"]
        title = {"peak": f'🔥 "{t_}" hits a new peak of #{p_} on the {chart}' + (f" (+{up})" if up and up > 0 else ""),
                 "rise": f'📈 "{t_}" rises to #{p_} (+{up}) on the {chart}',
                 "new": f'🆕 "{t_}" debuts at #{p_} on the {chart}',
                 "re": f'↩️ "{t_}" re-enters the {chart} at #{p_}',
                 "no1": f'🥇 "{t_}" hits #1 on iTunes in ' + ", ".join(CC_EN.get(c, c) for c in data.get("no1") or []) + f" · #{p_} on the {chart}"}[r]
        flag = lambda c: "".join(chr(127397 + ord(x)) for x in ("GB" if c == "UK" else c))
        ccs = sorted((data.get("cc") or {}).items(), key=lambda kv: kv[1])
        body = " · ".join(f"{flag(c)} #{n}" for c, n in ccs[:6]) + (f" · +{len(ccs) - 6} more" if len(ccs) > 6 else "")
        mv = f" (▲{up})" if up and up > 0 else f" (▼{-up})" if up and up < 0 else ""
        en = {"peak": f"🔥 {t_} {ko_chart} {p_}위 최고 순위{mv}", "rise": f"📈 {t_} {ko_chart} {p_}위{mv}", "new": f"🆕 {t_} {ko_chart} {p_}위 첫 진입",
              "re": f"↩️ {t_} {ko_chart} {p_}위 재진입", "no1": f"🥇 {t_} 아이튠즈 1위 · {ko_chart} {p_}위"}[r]  # 영어 줄 자리에 한국어 (길면 이 줄부터 빠짐)
    elif kind == "spotify":  # Spotify 하루 재생 — 해외 팬 대상이라 영어 먼저, 한국어 한 줄 (표는 이미지에)
        url = data["url"]
        r, lb = data["reasons"], data["label"]
        if "ms" in r:
            s_, n_ = data["ms"][0]
            title = f'🎉 "{s_}" surpasses {n_ // 1_000_000}M streams on Spotify'
            en = f"🎉 {s_} 스포티파이 누적 {n_ // 10000:,}만 회 돌파"
        elif "best" in r:
            s_ = data["best"][0]
            v_ = next(x["daily"] for x in data["rows"] if x["song"] == s_)
            title = f'🔥 "{s_}" hits a new daily high on Spotify — {v_:,} streams ({lb})'
            en = f"🔥 {s_} 스포티파이 하루 재생 최고 기록 {v_:,}회"
        else:
            title = f"📈 A2O SOUL earned {data['total']:,} streams on Spotify ({lb}) [+{data['pct']:.2f}%]"
            en = f"📈 스포티파이 하루 재생 {data['total']:,}회 (+{data['pct']:.2f}%)"
        body = f'"{data["top"]}" saw the biggest rise — +{data["top_pct"]:.2f}%' if data["top_pct"] > 0 and "ms" not in r and data["top"] not in (data.get("best") or [])[:1] else ""
    elif kind == "chart_day":  # 하루 한 번 차트 요약 — 국내 차트라 한국어만. 어제 하루(0~23시) 최고 순위만 (어제 기록이 없을 때만 9시 순위)
        url = data["url"]
        mv_ = lambda r, prev: "" if prev is None else f" (▲{prev - r})" if prev > r else f" (▼{r - prev})" if prev < r else " (-)"
        lines = []
        best = data.get("best") or {}
        if best:
            ym, yd_ = int(data["yd"][5:7]), int(data["yd"][8:10])
            title = f"📊 {ym}/{yd_} 음원 차트 하루 최고 순위"
            def runs_of(hrs):  # 차트에 있던 시각: 이어진 시간은 묶어서 (9시 · 14시 · 16~20시)
                out_, st = [], hrs[0]
                for a, b in zip(hrs, hrs[1:] + [None]):
                    if b != a + 1:
                        out_.append(f"{st}시" if st == a else f"{st}~{a}시")
                        st = b
                return " · ".join(out_)
            mark = lambda r, prev: mv_(r, prev) if prev is not None else " (🆕)"  # 전날엔 차트 밖이었으면 🆕
            # 길면(곡·차트가 많으면) ① 진입 시각 줄 빼고 '· n시간'만 ② 그래도 길면 차트마다 가장 높은 곡 하나만
            for compact, top1 in ((False, False), (True, False), (True, True)):
                lines = []
                for chart, items in best.items():
                    lines.append(f"\n{chart}")
                    for song, r, hrs, prev in items[:1] if top1 else items:
                        hrs = hrs if isinstance(hrs, list) else []
                        if compact:
                            lines.append(f"{song} {r}위{mark(r, prev)}" + (f" · {len(hrs)}시간" if hrs else ""))
                        else:
                            lines.append(f"{song} 최고 {r}위{mark(r, prev)}")
                            if hrs:
                                lines.append(f"🕐 {runs_of(hrs)} 진입 ({len(hrs)}시간)")
                if x_weight(title + "\n" + "\n".join(lines)) <= 200:
                    break
        else:
            m_, d_ = int(data["date"][5:7]), int(data["date"][8:10])
            title = f"📊 {m_}/{d_} {data['hour']}시 차트"
            for chart, items in data["rows"].items():
                lines.append(f"\n{chart}")
                for song, r, prev in items:
                    lines.append(f"{song} {r}위{mv_(r, prev)}")
        body = "\n".join(lines).strip()
        links = [f"🎧 스밍 리스트 원클릭 담기 {url}"]
    elif kind == "stream":  # 멜론 등 국내 음원 차트라 영어 줄 없음
        when = f"{data['t']}~{data['end']}" if data.get("end") else data["t"]
        if data.get("now"):
            until = f" (~{data['end']})" if data.get("end") else ""
            title, body, url = f"🔴 지금 {data['name']} 진행 중!{until}", "같이 스밍해요 💜", data["url"]
        else:
            title, body, url = f"📢 오늘 {when} {data['name']}!", "시간 맞춰 같이 스밍해요 💜", data["url"]
        links = [f"🎧 플레이리스트 원클릭 담기 {url}"]
        quote = data.get("post") or ""  # 총공팀 공지는 인용으로
    elif kind == "collab":  # 해외 팬 콜라보 (스테이션헤드 등) — 해외 팬 대상이라 영어 줄 포함
        when = f"{data['t']}~{data['end']}" if data.get("end") else data["t"]
        w = data.get("with") or ""
        w_en = re.sub(r"\s*스테이션$", " station", w)
        ko_w = f"{w}{_josa(w, '과', '와')} " if w else ""
        en_w = f" with {w_en}" if w else ""
        what = data["name"].replace("스테이션헤드", "Stationhead").replace("콜라보", "collab").replace("합동 스밍", "streaming party")
        if data.get("now"):
            until = f" (~{data['end']})" if data.get("end") else ""
            title, body = f"🔴 지금 {ko_w}{data['name']} 진행 중!{until}", "같이 들어요 💜"
            en = f"🔴 {what}{en_w} is ON now (until {data['end_real']} KST)!"
        else:
            title, body = f"📢 오늘 {when} {ko_w}{data['name']}!", "시간 맞춰 같이 들어요 💜"
            en = f"📢 {what}{en_w} — {when} KST, join us!"
        url = data["post"] or site_url
        links = [f"🎧 참여 {url}"]
    elif kind == "video" and data.get("cams"):  # 멤버별 직캠 묶음
        short = re.sub(r"\s*\([^)]*\)|에이투오 소울|A2O SOUL", "", data["title"])  # 글자 수 아끼기 (그룹명은 해시태그에 있음)
        title, body, url = "🎬 " + re.sub(r"\s{2,}", " ", short).strip(), "", data["url"]
        links = [f"#{n}: https://youtu.be/{vid}" for n, vid in data["cams"]]
    else:
        title, body, url = compose(kind, data, "ko")
        t2, b2, _ = compose(kind, data, "en")
        en = (t2 if b2 == body or not b2 else f"{t2} {b2}").strip() if kind not in ("show", "chart", "video") else ""  # 차트는 국내라 한국어만, 영상은 제목이 곧 내용이라 영어 줄 뺌  # 본문이 원문 그대로면 영어는 제목만
        if kind in ("views", "subs"):
            title = title.replace("🎉 ", "🎉 A2O SOUL ", 1) if "A2O SOUL" not in title else title
    if kind == "birthday":
        # 팬덤 생일 해시태그(members.yml birthday_tags, 그해 것)가 있으면 그걸로, 없으면 #Happy이름Day
        bt = " ".join("#" + t for t in data.get("tags") or []) or f"#Happy{re.sub(r'[^A-Za-z0-9]', '', data['name'])}Day"
        body = f"{data['ko']}의 생일을 함께 축하해요 💜"
    tags = TAGS if kind != "birthday" else f"{bt}\n{TAGS}"  # 생일 태그를 해시태그 맨 앞 줄에
    text_all = f"{title} {body} {data.get('name', '')} {data.get('title', '')}"
    song = " ".join(t for k, t in SONG_TAGS.items() if k.lower() in text_all.lower() and t not in ERA_TAGS and t != ACTIVE_TAG)
    mems = data.get("members") or ([(data["name"], data.get("ko"))] if kind == "birthday" else [])
    if kind == "views":  # 예: #DITD_5M (100만 단위)
        ab = next((a for k, a in MS_ABBR.items() if k.lower() in (data.get("name") or "").lower()), None)
        if ab and data["n"] >= 1e6:
            tags = f"#{ab}_{data['n'] / 1e6:g}M " + tags  # 팬덤 돌파 해시태그 묶음 (#DITD_5M + 기본 태그)
    for m_en, m_ko in mems:  # 멤버 개인 게시글이면 이름 해시태그 (한글·영어)
        tags += f" #{m_ko} #{re.sub(r'[^A-Za-z0-9]', '', m_en)}" if m_ko else f" #{re.sub(r'[^A-Za-z0-9]', '', m_en)}"

    if kind == "vote" and data.get("card") and (Path(__file__).resolve().parent.parent / "site" / "img" / "tw" / data["card"]).exists():
        links, url, quote = [""], None, ""  # 투표 마감: 카드 이미지가 있으면 링크 없이 (앱 이름·마감 시각은 이미지에)
    if kind in NO_LINK_KINDS:  # X는 링크 있는 글 올리기가 13배 넘게 비쌈($0.20 vs $0.015) → 링크 없어도 되는 글은 빼고 올림
        links, url, quote = [""], None, ""

    def build(with_en, with_era):
        tag2 = " ".join(x for x in (ACTIVE_TAG, song, ERA_TAGS if with_era else "") if x)
        lines = [title] + ([body] if body else []) + ([en] if with_en and en else []) + [""] + (links or [f"👉 {url}" if url else ""]) + ["", tags, tag2] + ([quote] if quote else [])
        return _src_x(re.sub(r"\n{3,}", "\n\n", "\n".join(x for x in lines if x is not None)).strip())

    for opt in ((True, True), (True, False), (False, False)):
        out = build(*opt)
        if x_weight(out) <= 280:
            return out
    tags = tags.replace(" #A2O_SOUL", "")  # 그래도 길면 기본 태그 하나 빼기
    return build(False, False)


LIVE_IMG = {"더쇼": "theshow", "쇼챔피언": "showchampion", "엠카운트다운": "mcountdown", "뮤직뱅크": "musicbank", "음악중심": "musiccore", "인기가요": "inkigayo"}



def chart_best(hist, yd):
    """그날(yd) 하루 차트 기록 → {차트: [(곡, 최고 순위, [진입 시각], 그 전날 최고 순위|None)]} (곡은 순위 높은 순)"""
    d2 = (datetime.strptime(yd, "%Y-%m-%d") - timedelta(days=1)).strftime("%Y-%m-%d")
    best = {}
    for chart, by in hist.items():
        if "주간" in chart:
            continue
        for song, hours in by.items():
            yh = [r for h, r in hours.items() if h[:10] == yd]
            if yh:
                ph = [r for h, r in hours.items() if h[:10] == d2]
                hrs = sorted(int(h[11:13]) for h in hours if h[:10] == yd)
                best.setdefault(chart, []).append((song, min(yh), hrs, min(ph) if ph else None))
    for v in best.values():
        v.sort(key=lambda x: x[1])
    return best


def chart_card_name(yd):
    """어제 시간대별 순위 이미지 (tools/make_chart_card.py가 만듦)"""
    return f"chart_{yd}.jpg"

def vote_card_name(v):
    """투표 마감 임박 카드 파일 이름 (tools/make_vote_cards.py가 만듦)"""
    import hashlib
    key = "|".join(str(v.get(k) or "") for k in ("end", "show", "title", "app"))
    return f"vote_{hashlib.sha1(key.encode()).hexdigest()[:10]}.jpg"


def tweet_image(kind, data, site):
    """트윗에 붙일 사진 (사이트에 있는 것만): 음방 '곧 시작'·'생방송 중' 카드 — site/img/live/<방송>-soon|live.jpg"""
    if kind == "show" and (data.get("soon") or data.get("now")):
        slug = next((v for k, v in LIVE_IMG.items() if k in data.get("name", "")), None)
        if slug:
            return f"{site.rstrip('/')}/img/live/{slug}-{'live' if data.get('now') else 'soon'}.jpg"
    # 운영자가 정해 둔 글(info.yml scheduled_tweets)의 image: 사이트 안 경로 (예: img/tw/notice_2026-12-16b.jpg)
    if kind == "manual" and data.get("image"):
        img = str(data["image"]).lstrip("/")
        if (Path(__file__).resolve().parent.parent / "site" / img).exists():
            return f"{site.rstrip('/')}/{img}"
    # 생일·MV 조회수 돌파: tools/make_tw_cards.py로 미리 만든 이미지 (site/img/tw/)
    tw = Path(__file__).resolve().parent.parent / "site" / "img" / "tw"
    name = None
    if kind == "birthday":
        name = f"bday_{data.get('name')}.jpg"
    elif kind == "vote":
        name = data.get("card")
    elif kind == "chart_day" and data.get("best"):
        name = chart_card_name(data["yd"])
    elif kind in ("itunes", "spotify", "weekly", "hanteo", "circle"):
        name = data.get("card")
    elif kind == "views":
        m = re.search(r"(?:youtu\.be/|v=)([\w-]{11})", data.get("url") or "")
        name = f"views_{m.group(1)}_{data.get('n')}.jpg" if m else None
    if name and (tw / name).exists():
        return f"{site.rstrip('/')}/img/tw/{name}"
    return None


def drafts(api, priv, new, site):
    """새 알림 후보 → 트윗 초안을 Worker에 저장. 저장된 개수를 돌려줌."""
    # 팬 계정이 주최하는 행사(credit 있음)는 초안 안 만듦 — 그쪽 공지를 리트윗하는 게 맞음
    cancels = [{"key": data["cancel"], "cancel": True, "text": ""} for key, topic, kind, data in new if kind == "cancel"]
    new = [c for c in new if c[2] != "cancel"]
    items = [{"key": key, "kind": kind, "text": tweet_text(kind, data), "auto": kind in AUTO_POST or bool(data.get("auto")) or kind == "chart_day", **({"rt": True} if data.get("rt") else {}), **({"post_at": data["post_at"]} if data.get("post_at") else {}), **({"fallback_at": data["fallback_at"]} if data.get("fallback_at") else {}),
              **({"image": tweet_image(kind, data, site)} if tweet_image(kind, data, site) else {})}
             for key, topic, kind, data in new
             if kind not in ("notice",) and not data.get("credit") and not data.get("no_draft")]  # 음원 총공(stream)은 초안만 — 공지 링크를 붙여서 만듦
    items = cancels + items
    if not items:
        return 0
    try:
        r = requests.post(api.rstrip("/") + "/tweet/drafts", json={"drafts": items[:30]}, timeout=20,
                          headers={"Authorization": f"Bearer {_admin_token(priv)}"})
        r.raise_for_status()
        j = r.json()
        if j.get("posted"):
            print(f"[트윗] 바로 올림 {j['posted']}개")
        return j.get("added", 0)  # 확인이 필요한(아직 안 올린) 초안 수 — 관리자 알림용
    except Exception as e:  # noqa: BLE001
        print(f"[트윗] 초안 저장 실패: {type(e).__name__} {e}")
        return 0


def posted_alert(push, priv):
    """워커가 자동으로 올린 트윗(바로·예약·안 보면 자동) → 관리자 기기에 '올렸어요' 알림"""
    if not (priv and push.get("api")):
        return
    try:
        r = requests.post(push["api"].rstrip("/") + "/tweet/notes", json={}, timeout=20, headers={"Authorization": f"Bearer {_admin_token(priv)}"})
        notes = r.json().get("notes") or [] if r.ok else []
    except Exception as e:  # noqa: BLE001
        print(f"[트윗] 올린 글 확인 실패: {type(e).__name__}")
        return
    if not notes:
        return
    print(f"[트윗] 자동으로 올린 글 {len(notes)}개 → 관리자 알림")
    title = "⚡ 트윗 자동으로 올렸어요" + (f" ({len(notes)}개)" if len(notes) > 1 else "")
    alert_admin(push["api"], priv, title, "\n".join(n.get("text") or "" for n in notes[-3:]), tag="tweet-posted")


# 새 포토카드 알림 (pc 주제) — 최애를 고른 사람: 최애 카드가 들어온 그 회차에 바로 · 최애 없음: 그날 들어온 카드를 모아 저녁 7시에 한 번
PC_MSG = {
    "ko": ("🃏 {name} 새 포토카드 {n}장", "🃏 새 포토카드 {n}장", "외 {n}개"),
    "en": ("🃏 {n} new {name} photocard(s)", "🃏 {n} new photocards", "+{n} more"),
    "ja": ("🃏 {name}の新しいトレカ {n}枚", "🃏 新しいトレカ {n}枚", "ほか{n}件"),
    "zh": ("🃏 {name} 新小卡 {n}张", "🃏 新小卡 {n}张", "等{n}项"),
    "es": ("🃏 {n} photocard(s) nueva(s) de {name}", "🃏 {n} photocards nuevas", "+{n} más"),
    "id": ("🃏 {n} photocard baru {name}", "🃏 {n} photocard baru", "+{n} lainnya"),
    "th": ("🃏 การ์ดใหม่ของ {name} {n} ใบ", "🃏 การ์ดใหม่ {n} ใบ", "+อีก {n}"),
    "pt": ("🃏 {n} photocard(s) nova(s) de {name}", "🃏 {n} photocards novas", "+{n}"),
    "fil": ("🃏 {n} bagong photocard ni {name}", "🃏 {n} bagong photocard", "+{n} pa"),
    "vi": ("🃏 {n} photocard mới của {name}", "🃏 {n} photocard mới", "+{n} khác"),
}
PC_DIGEST_HOUR = 19  # KST — 사이트에 가장 많이 들어오는 시간대
PC_DIR = Path(__file__).resolve().parent.parent / "site"


def _pc_labels(cards, lang, more_fmt, limit=3):
    """[{l, v}] → 'Jumpup 2차 (Fansign) 11 · Mnet 3차 (Fansign) 8 외 1개' (라벨별 장수, 많은 순)"""
    cnt = {}
    for c in cards:
        k = c.get("l") or c.get("v") or ""
        cnt[k] = cnt.get(k, 0) + 1
    top = sorted(cnt.items(), key=lambda kv: -kv[1])
    s = " · ".join(f"{k} {n}" if n > 1 else k for k, n in top[:limit])
    return s + (" " + more_fmt.format(n=len(top) - limit) if len(top) > limit else "")


def pc_check(dash, push, priv, state, now, site):
    """새로 생긴 포카 파일(내용 해시 기준 — 이름만 바꾼 건 새 카드 아님)을 찾아 pc 주제 구독자에게 알림."""
    from urllib.parse import unquote
    cur = {}
    for x in dash.get("photocards") or []:
        f = PC_DIR / unquote(x.get("src") or "")
        try:
            h = hashlib.md5(f.read_bytes()).hexdigest()[:12]
        except OSError:
            continue
        cur.setdefault(h, {"m": x.get("member") or "", "l": x.get("label") or "", "v": x.get("version") or ""})
    if not cur:
        return state
    if "pc_seen" not in state:  # 처음: 지금 있는 카드는 본 것으로만
        state["pc_seen"] = sorted(cur)
        print(f"[포카 알림] 처음 실행 — 지금 있는 {len(cur)}장은 본 것으로 기록")
        return state
    seen = set(state["pc_seen"])
    fresh = [c for h, c in cur.items() if h not in seen]
    state["pc_seen"] = sorted(seen | set(cur))[-3000:]
    pend = (state.get("pc_pending") or []) + fresh
    today = now.strftime("%Y-%m-%d")
    digest = pend and now.hour >= PC_DIGEST_HOUR and state.get("pc_digest_day") != today
    state["pc_pending"] = pend[-500:]
    if fresh:
        print(f"[포카 알림] 새 카드 {len(fresh)}장")
    if not (fresh or digest):
        return state
    if not (priv and push.get("api")):
        if digest:
            state["pc_pending"], state["pc_digest_day"] = [], today
        return state
    try:
        from pywebpush import WebPushException, webpush
        subs = requests.get(push["api"].rstrip("/") + "/subs", headers={"Authorization": f"Bearer {_admin_token(priv)}"}, timeout=20)
        subs.raise_for_status()
        subs = subs.json()
    except Exception as e:  # noqa: BLE001
        print(f"[포카 알림] 구독 목록 실패: {type(e).__name__}")
        return state
    ko = {m.get("name"): m.get("ko") or m.get("name") for m in dash.get("members") or []}
    sent = 0
    for s in subs:
        if "pc" not in (s.get("topics") or []):
            continue
        lang = s.get("lang") or "en"
        tb, td, more = PC_MSG.get(lang) or PC_MSG["en"]
        bias = s.get("bias") or ""
        if bias:  # 최애: 최애 카드가 새로 들어왔을 때만
            mine = [c for c in fresh if c["m"] == bias]
            if not mine:
                continue
            name = ko.get(bias, bias) if lang == "ko" else bias
            title, body, url, tag = tb.format(name=name, n=len(mine)), _pc_labels(mine, lang, more), f"{site}?src=push_pc#member/{bias}", f"pc|{bias}|{today}"
        else:  # 최애 없음: 하루 한 번 모아서
            if not digest:
                continue
            mems = list(dict.fromkeys(c["m"] for c in pend))
            title = td.format(n=len(pend))
            body = _pc_labels(pend, lang, more) + (" — " + ", ".join(mems[:3]) + (f" +{len(mems) - 3}" if len(mems) > 3 else "") if mems else "")
            url, tag = f"{site}?src=push_pc#pc", f"pc|{today}"
        if _send(s, {"title": title, "body": body[:180], "url": url, "tag": tag}, priv, 6 * 3600) == "ok":
            sent += 1
    if digest:
        state["pc_pending"], state["pc_digest_day"] = [], today
    print(f"[포카 알림] 보냄 {sent}" + (f" (모아 보내기 {len(pend)}장)" if digest else ""))
    return state


# 포카 교환 새 글 알림 (TRADE_PUSH_V1, 12/28) — pc 주제 구독자(최애가 있으면 그 멤버 카드가 든 글만) + 운영자. 회원이 쓴 제목은 알림에 안 넣음(욕설·광고 방지) → 분류와 고른 카드로만 만듦
TRADE_MSG = {  # (제목, 카드 안 골랐을 때 본문, 여러 개일 때 제목, {분류})
    "ko": ("🔁 포카 교환 새 글 · {c}", "눌러서 보기", "🔁 포카 교환 새 글 {n}개", ("구해요", "드려요", "교환해요")),
    "en": ("🔁 New photocard post · {c}", "Tap to view", "🔁 {n} new photocard trade posts", ("Looking for", "Giving away", "Trading")),
    "ja": ("🔁 トレカ交換の新着・{c}", "タップして見る", "🔁 トレカ交換の新着 {n}件", ("探してます", "譲ります", "交換希望")),
    "zh": ("🔁 小卡交换新帖 · {c}", "点击查看", "🔁 小卡交换新帖 {n}条", ("求", "出", "交换")),
    "es": ("🔁 Nueva publicación de photocards · {c}", "Toca para ver", "🔁 {n} publicaciones nuevas de photocards", ("Busco", "Regalo", "Cambio")),
    "id": ("🔁 Post photocard baru · {c}", "Ketuk untuk lihat", "🔁 {n} post tukar photocard baru", ("Mencari", "Memberi", "Tukar")),
    "th": ("🔁 โพสต์แลกการ์ดใหม่ · {c}", "แตะเพื่อดู", "🔁 โพสต์แลกการ์ดใหม่ {n} โพสต์", ("ตามหา", "แจก", "แลก")),
    "pt": ("🔁 Novo post de photocards · {c}", "Toque para ver", "🔁 {n} novos posts de troca de photocards", ("Procuro", "Dou", "Troco")),
    "fil": ("🔁 Bagong photocard post · {c}", "I-tap para makita", "🔁 {n} bagong photocard trade post", ("Hinahanap", "Ipinamimigay", "Palitan")),
    "vi": ("🔁 Bài đổi photocard mới · {c}", "Chạm để xem", "🔁 {n} bài đổi photocard mới", ("Cần tìm", "Tặng", "Trao đổi")),
}
TRADE_CATS = ("구해요", "드려요", "교환해요")
TRADE_HOURS = range(9, 23)  # KST — 밤에 올라온 글은 아침 9시에 모아서


def trade_check(dash, api, priv, state, now, site):
    """포카 교환 게시판에 새 글이 올라오면 알림 (같은 글은 한 번만). 목록은 로그인 없이 보이는 미리보기(분류·카드)만 읽음."""
    try:
        r = requests.get(api.rstrip("/") + "/board/list?b=trade", timeout=20)
        r.raise_for_status()
        posts = [x for x in r.json().get("posts") or [] if isinstance(x.get("id"), int)]
    except Exception as e:  # noqa: BLE001
        print(f"[포카 교환 알림] 목록 실패: {type(e).__name__}")
        return state
    top = max([x["id"] for x in posts], default=0)
    if "trade_last" not in state:  # 처음: 지금 있는 글은 본 것으로만
        state["trade_last"] = top
        print(f"[포카 교환 알림] 처음 실행 — {top}번까지 본 것으로 기록")
        return state
    if not state.get("trade_first"):  # 알림을 만들기 전에 올라온 첫 글(8번, 12/23)도 한 번 보냄 — 운영자 요청 12/28
        state["trade_first"], state["trade_last"] = True, min(state["trade_last"], 7)
    new = [x for x in posts if x["id"] > state["trade_last"]]
    if not new or now.hour not in TRADE_HOURS:
        return state
    try:
        subs = requests.get(api.rstrip("/") + "/subs", headers={"Authorization": f"Bearer {_admin_token(priv)}"}, timeout=20)
        subs.raise_for_status()
        subs = subs.json()
    except Exception as e:  # noqa: BLE001
        print(f"[포카 교환 알림] 구독 목록 실패: {type(e).__name__}")
        return state
    ko = {m.get("name"): m.get("ko") or m.get("name") for m in dash.get("members") or []}
    real = {(c.get("version"), c.get("label"), c.get("member")) for c in dash.get("photocards") or []}  # 사이트에 있는 카드만
    cards = {}
    for x in new:
        cards[x["id"]] = [c for c in (tuple(str(i).split("|")) for i in x.get("cards") or []) if c in real]
    sent = 0
    for s in subs:
        topics, bias = s.get("topics") or [], s.get("bias") or ""
        admin = "tweet" in topics
        if not (admin or "pc" in topics):
            continue
        mine = new if admin or not bias else [x for x in new if x.get("member") == bias or any(c[2] == bias for c in cards[x["id"]])]
        if not mine:
            continue
        lang = "ko" if admin else s.get("lang") if s.get("lang") in TRADE_MSG else "en"  # 운영자(트윗 초안 알림)는 언어 값이 없어 영어로 갔음 (12/28)
        one, tap, many, cats = TRADE_MSG[lang]
        x = mine[0]
        cs = [c for p in mine for c in cards[p["id"]]]
        mems = list(dict.fromkeys([c[2] for c in cs] or [p["member"] for p in mine if p.get("member") in ko]))
        if bias in mems:
            mems = [bias] + [m for m in mems if m != bias]
        body = ", ".join(ko.get(m, m) if lang == "ko" else m for m in mems[:4]) + (f" +{len(mems) - 4}" if len(mems) > 4 else "")
        if cs:
            body += " — " + _pc_labels([{"l": c[1]} for c in cs], lang, PC_MSG[lang][2])
        cat = cats[TRADE_CATS.index(x["cat"])] if x.get("cat") in TRADE_CATS else ""
        title = many.format(n=len(mine)) if len(mine) > 1 else one.format(c=cat).rstrip(" ·・")
        url = f"{site}?src=push_trade" + (f"#post/{x['id']}" if len(mine) == 1 else "#community")
        if _send(s, {"title": title, "body": (body or tap)[:180], "url": url, "tag": f"trade|{x['id']}"}, priv, 12 * 3600) == "ok":
            sent += 1
    state["trade_last"] = top
    print(f"[포카 교환 알림] 새 글 {len(new)}개 · 보냄 {sent}")
    return state


# 팬 이벤트·광고 알림 (fan 주제) — support.yml 항목이 시작하는 날 오전 10시 이후 한 번
#   멤버 항목: 그 멤버가 최애인 사람 + 최애를 안 고른 사람 / 단체 항목: 모두
FAN_MSG = {
    "ko": ("📍 오늘부터 {who}{kind}", "{title}"),
    "en": ("📍 Starts today: {who}{kind}", "{title}"),
    "ja": ("📍 今日から {who}{kind}", "{title}"),
    "zh": ("📍 今天开始：{who}{kind}", "{title}"),
    "es": ("📍 Desde hoy: {who}{kind}", "{title}"),
    "id": ("📍 Mulai hari ini: {who}{kind}", "{title}"),
    "th": ("📍 เริ่มวันนี้: {who}{kind}", "{title}"),
    "pt": ("📍 A partir de hoje: {who}{kind}", "{title}"),
    "fil": ("📍 Simula ngayon: {who}{kind}", "{title}"),
    "vi": ("📍 Bắt đầu hôm nay: {who}{kind}", "{title}"),
}
FAN_KIND = {  # support.yml kind → 나라말 (없으면 '팬 이벤트')
    "생일카페": {"en": "birthday cafe", "ja": "誕生日カフェ", "zh": "生日咖啡", "es": "café de cumpleaños", "id": "kafe ulang tahun", "th": "คาเฟ่วันเกิด", "pt": "café de aniversário", "fil": "birthday cafe", "vi": "cà phê sinh nhật"},
    "광고": {"en": "ad", "ja": "広告", "zh": "应援广告", "es": "anuncio", "id": "iklan", "th": "โฆษณา", "pt": "anúncio", "fil": "ad", "vi": "quảng cáo"},
    "서포트": {"en": "fan support", "ja": "サポート", "zh": "应援", "es": "apoyo de fans", "id": "dukungan fans", "th": "ซัพพอร์ต", "pt": "apoio dos fãs", "fil": "fan support", "vi": "hỗ trợ của fan"},
}
FAN_HOUR = 10  # KST
FAN_PRE_KINDS = ("생일카페", "컵홀더")  # 이런 건 일주일 전 저녁에도 미리 한 번 (갈 계획 세우게)
# + 하루만 하는 것(시작=끝, 광고 등)도 종류 상관없이 미리 한 번 — 당일만 알리면 놓치기 쉬움
FAN_PRE_DAYS = 7
FAN_PRE_HOUR = 20  # KST
FAN_PRE = {"ko": "⏰ D-{n} · {d}부터 {who}{kind}", "en": "⏰ D-{n} · {who}{kind} from {d}", "ja": "⏰ D-{n} · {d}から {who}{kind}", "zh": "⏰ D-{n} · {d} 开始：{who}{kind}",
           "es": "⏰ D-{n} · {who}{kind} desde {d}", "id": "⏰ D-{n} · {who}{kind} mulai {d}", "th": "⏰ D-{n} · {who}{kind} เริ่ม {d}", "pt": "⏰ D-{n} · {who}{kind} a partir de {d}",
           "fil": "⏰ D-{n} · {who}{kind} simula {d}", "vi": "⏰ D-{n} · {who}{kind} từ {d}"}
FAN_PRE_ONE = {"ko": "⏰ D-{n} · {d} 하루만 {who}{kind}", "en": "⏰ D-{n} · {who}{kind} on {d} only", "ja": "⏰ D-{n} · {d} 1日だけ {who}{kind}", "zh": "⏰ D-{n} · 仅 {d} 一天：{who}{kind}",
               "es": "⏰ D-{n} · {who}{kind} solo el {d}", "id": "⏰ D-{n} · {who}{kind} hanya {d}", "th": "⏰ D-{n} · {who}{kind} วันที่ {d} วันเดียว", "pt": "⏰ D-{n} · {who}{kind} só em {d}",
               "fil": "⏰ D-{n} · {who}{kind} sa {d} lang", "vi": "⏰ D-{n} · {who}{kind} chỉ ngày {d}"}


def fan_check(dash, push, priv, state, now, site):
    today = now.strftime("%Y-%m-%d")
    pre_day = (now + timedelta(days=FAN_PRE_DAYS)).strftime("%Y-%m-%d")
    tomorrow = (now + timedelta(days=1)).strftime("%Y-%m-%d")  # 늦게 올라온 것도 (7일 안에 시작이면) 한 번
    allx = [x for x in dash.get("supports") or [] if x.get("kind") != "나눔" and not x.get("tbd")]  # 온라인 굿즈 나눔은 수량이 적고 그 나라 배송이라 푸시 없음 (응원 탭에만)
    items = [x for x in allx if str(x.get("start", ""))[:10] <= today <= str(x.get("end", ""))[:10]]
    key = lambda x: f"{str(x.get('start'))[:10]}|{x.get('member', '')}|{x.get('title', '')}"[:120]
    if "fan_sent" not in state:  # 처음: 이미 시작한 건 보낸 것으로만
        state["fan_sent"] = [key(x) for x in items if str(x.get("start"))[:10] < today]
        print(f"[팬 이벤트 알림] 처음 실행 — 이미 시작한 {len(state['fan_sent'])}건은 보낸 것으로 기록")
    # FAN_DEDUP_V1 (12/23): 제목·날짜·링크를 고쳐도 같은 이벤트면 다시 안 보냄 (끝 괄호 뺀 제목 또는 링크+장소가 같으면 같은 이벤트)
    base = lambda s: re.sub(r"\s*\([^)]*\)?$", "", s).strip()
    ukey = lambda x: f"u|{x.get('url', '')}|{x.get('place', '')}"[:200]
    tkey = lambda x: f"t|{x.get('member', '')}|{base(str(x.get('title') or ''))}"
    sent_keys = set(state["fan_sent"])
    for s_ in state["fan_sent"]:
        pre_, rest = ("pre|", s_[4:]) if s_.startswith("pre|") else ("", s_)
        p_ = rest.split("|", 2)
        if len(p_) == 3 and p_[0][:2] == "20":
            sent_keys.add(f"{pre_}t|{p_[1]}|{base(p_[2])}")
    done = lambda x, pre="": any(pre + k in sent_keys for k in (key(x), tkey(x), ukey(x)))
    state["fan_sent"] += [ukey(x) for x in items if done(x) and ukey(x) not in sent_keys]  # 예전에 보낸 것도 링크로 기억
    todo = [(x, False) for x in items if not done(x)] if now.hour >= FAN_HOUR else []
    # 생일카페·컵홀더: 일주일 전 저녁 8시 이후 미리 한 번 더
    if now.hour >= FAN_PRE_HOUR:
        todo += [(x, True) for x in allx if tomorrow <= str(x.get("start", ""))[:10] <= pre_day and ((x.get("kind") or "") in FAN_PRE_KINDS or str(x.get("start", ""))[:10] == str(x.get("end", ""))[:10])
                 and not done(x, "pre|")]
    if not todo:
        return state
    state["fan_sent"] = (state["fan_sent"] + [("pre|" if pre else "") + k(x) for x, pre in todo for k in (key, ukey)])[-600:]
    if not (priv and push.get("api")):
        return state
    try:
        subs = requests.get(push["api"].rstrip("/") + "/subs", headers={"Authorization": f"Bearer {_admin_token(priv)}"}, timeout=20)
        subs.raise_for_status()
        subs = subs.json()
    except Exception as e:  # noqa: BLE001
        print(f"[팬 이벤트 알림] 구독 목록 실패: {type(e).__name__}")
        return state
    ko = {m.get("name"): m.get("ko") or m.get("name") for m in dash.get("members") or []}
    sent = 0
    for x, pre in todo:
        mem = x.get("member") or ""
        for s in subs:
            if "fan" not in (s.get("topics") or []):
                continue
            bias = s.get("bias") or ""
            if mem and bias and bias != mem:  # 다른 멤버가 최애인 사람은 빼기
                continue
            lang = s.get("lang") or "en"
            tt, tb = FAN_MSG.get(lang) or FAN_MSG["en"]
            if pre:
                st0 = str(x.get("start"))[:10]
                left = (datetime.strptime(st0, "%Y-%m-%d").date() - now.date()).days
                P = FAN_PRE_ONE if st0 == str(x.get("end", ""))[:10] else FAN_PRE
                tt = (P.get(lang) or P["en"]).replace("{d}", st0[5:10].replace("-", ".")).replace("{n}", str(left))
            kind = x.get("kind") or ""
            kind = kind if lang == "ko" else (FAN_KIND.get(kind, {}).get(lang) or FAN_KIND.get(kind, {}).get("en") or "fan event")
            who = ((ko.get(mem, mem) if lang == "ko" else mem) + " ") if mem else ""
            end = str(x.get("end"))[5:10].replace("-", ".")
            body = " · ".join(v for v in [x.get("title") or "", x.get("place") or "", "" if x.get("open_end") else f"~{end}"] if v)
            if _send(s, {"title": tt.format(who=who, kind=kind), "body": body[:180], "url": f"{site}?src=push_fan#supports", "tag": ("fanpre|" if pre else "fan|") + key(x)[:50]}, priv, 12 * 3600) == "ok":
                sent += 1
    print(f"[팬 이벤트 알림] {len(todo)}건 · 보냄 {sent}")
    return state


def run(dash, cfg, state, site="https://a2osoul-tracker.com/"):
    state = _run(dash, cfg, state, site)
    try:
        state = pc_check(dash, cfg.get("push") or {}, os.environ.get("VAPID_PRIVATE_KEY"), state, datetime.now(KST), site)
        if os.environ.get("VAPID_PRIVATE_KEY") and (cfg.get("push") or {}).get("api"):
            state = trade_check(dash, cfg["push"]["api"], os.environ["VAPID_PRIVATE_KEY"], state, datetime.now(KST), site)
    except Exception as e:  # noqa: BLE001
        print(f"[포카 알림] 실패: {type(e).__name__} {e}")
    try:
        state = fan_check(dash, cfg.get("push") or {}, os.environ.get("VAPID_PRIVATE_KEY"), state, datetime.now(KST), site)
    except Exception as e:  # noqa: BLE001
        print(f"[팬 이벤트 알림] 실패: {type(e).__name__} {e}")
    try:
        posted_alert(cfg.get("push") or {}, os.environ.get("VAPID_PRIVATE_KEY"))
    except Exception as e:  # noqa: BLE001
        print(f"[트윗] 올림 알림 실패: {type(e).__name__}")
    return state


def _run(dash, cfg, state, site="https://a2osoul-tracker.com/"):
    """state: {'sent': [...]} — 바뀐 state를 돌려줌."""
    push = cfg.get("push") or {}
    priv = os.environ.get("VAPID_PRIVATE_KEY")
    if priv and push.get("api"):
        state = spike_check(push["api"], priv, state)
        state = held_check(push["api"], priv, state)
        state = vtip_check(push["api"], priv, state)
        state = press_check(push["api"], priv, state, datetime.now(KST))
    now = datetime.now(KST)
    cands = candidates(dash, site, now)
    sent = set(state.get("sent") or [])
    first = "sent" not in state
    new = [c for c in cands if c[0] not in sent]
    for c in new:  # 링크 글로 먼저 나간 투표를 이미지 글로 다시 만들 때(…|img) — 알림은 이미 보냈으니 초안만
        if c[2] == "vote" and c[0].endswith("|img") and c[0][:-4] in sent:
            c[3]["draft_only"] = True
    # 새 영상 제목이 바뀜(같은 영상, 다른 키): 옛 예약이 아직 안 올라갔으면 취소하고 새 제목으로 다시 예약, 이미 올라갔으면 새 것은 버림
    for c in [c for c in new if c[0].startswith("vd|") and c[0].count("|") == 2]:
        vid = c[0].split("|")[1]
        olds = [k for k in sent if k == f"vd|{vid}" or (k.startswith(f"vd|{vid}|") and k != c[0])]
        if not olds:
            continue
        if c[3].get("due", 0) > now.timestamp() * 1000 + 60e3:
            new += [_cancel(k) for k in olds]
            print(f"[트윗] 영상 제목 바뀜 → 예약 다시: {c[3]['title'][:40]}")
        else:
            new.remove(c)
    state["sent"] = (list(sent) + [c[0] for c in new])[-800:]
    if first:
        print(f"[푸시] 처음 실행 — 지금 있는 {len(new)}개는 보낸 것으로만 기록")
        return state
    if not new:
        return state
    if not (priv and push.get("api") and push.get("vapid_public")):
        print(f"[푸시] 설정 없음 — 새 알림 {len(new)}개 건너뜀")
        return state
    try:
        from pywebpush import WebPushException, webpush
        subs = requests.get(push["api"].rstrip("/") + "/subs", headers={"Authorization": f"Bearer {_admin_token(priv)}"}, timeout=20)
        subs.raise_for_status()
        subs = subs.json()
    except Exception as e:  # noqa: BLE001
        print(f"[푸시] 구독 목록 실패: {type(e).__name__} {e}")
        return state
    added = drafts(push["api"], priv, new, site)  # 확인 후 올릴 X 글 초안
    if added:
        print(f"[트윗] 초안 {added}개")
    videos = [c for c in new if c[2] == "video"]
    msgs = [c for c in new if c[2] not in ("video", "media") and not c[3].get("draft_only")] + ([videos[0]] if videos else [])  # media는 초안 전용
    dead, ok = [], 0
    for s in subs:
        if added and s.get("sub") and "tweet" in (s.get("topics") or []):  # 관리자: 올릴 트윗 초안이 생겼다고 알림
            try:
                webpush(subscription_info=s["sub"], data=json.dumps({"title": f"✍️ 올릴 트윗 초안 {added}개", "body": "눌러서 확인하고 올리기",
                        "url": site + "tweet.html", "tag": "tweet-drafts"}, ensure_ascii=False),
                        vapid_private_key=priv, vapid_claims={"sub": "https://a2osoul-tracker.com"}, ttl=6 * 3600, timeout=15)
            except Exception as e:  # noqa: BLE001
                print(f"[트윗] 관리자 알림 실패: {type(e).__name__}")
        for key, topic, kind, data in msgs[:5]:  # 한 번에 최대 5개
            if topic not in (s.get("topics") or []):
                continue
            title, body, url = compose(kind, data, s.get("lang") or "en", videos if kind == "video" else None)
            if url.startswith(site):  # 알림 눌러 들어온 수 세기 (데이터 탭 '알림 누르고 들어옴')
                u0, _, frag = url.partition("#")
                url = u0 + ("&" if "?" in u0 else "?") + "src=push_" + topic + ("#" + frag if frag else "")
            r = _send(s, {"title": title, "body": body, "url": url, "tag": key[:60]}, priv, 3 * 3600)
            if r == "ok":
                ok += 1
            elif r == "gone":
                dead.append(s["id"])
                break
    if dead:
        try:
            requests.post(push["api"].rstrip("/") + "/prune", json={"ids": dead}, timeout=20,
                          headers={"Authorization": f"Bearer {_admin_token(priv)}"})
        except Exception:  # noqa: BLE001
            pass
    print(f"[푸시] 알림 {len(msgs)}종 · 구독 {len(subs)}명 · 보냄 {ok} · 만료 정리 {len(dead)}")
    return state
