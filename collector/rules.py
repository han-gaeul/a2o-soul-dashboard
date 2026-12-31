"""공지 본문 → 일정 후보 (AI 없이 규칙으로).

음방 이름 + 날짜가 같은 줄에 있으면 확신 높음(자동 반영), 애매하면 확신 낮음('확인 필요' 이슈).
결과 형식은 announce.clean()과 같음.
"""
import re
from datetime import date, timedelta

RULES_VERSION = 15  # 규칙을 바꾸면 올리기 → 다음 수집 때 최근 공지를 다시 읽어 일정을 새로 뽑음

SHOWS = [
    ("더쇼", r"더\s?쇼(?!\s?챔)|THE\s?SHOW"),
    ("쇼챔피언", r"쇼\s?챔피언|쇼챔|SHOW\s?CHAMPION"),
    ("엠카운트다운", r"엠카운트다운|엠카|M\s?COUNTDOWN"),
    ("뮤직뱅크", r"뮤직\s?뱅크|뮤뱅|MUSIC\s?BANK"),
    ("음악중심", r"음악\s?중심|음중|MUSIC\s?CORE"),
    ("인기가요", r"인기가요|INKIGAYO"),
    ("SHOW K-POP", r"SHOW\s?K-?POP|쇼\s?케이팝"),
    ("케이팝업 차트쇼", r"케이팝업\s?차트\s?쇼|K-?POP\s?UP\s?CHART\s?SHOW"),
]
# 매주 방송 요일 (월=0) — 사전녹화 날짜에서 방송일 계산
SHOW_WEEKDAY = {"더쇼": 1, "쇼챔피언": 2, "엠카운트다운": 3, "뮤직뱅크": 4, "음악중심": 5, "인기가요": 6}
SHOW_RE = [(name, re.compile(p, re.I)) for name, p in SHOWS]

# 라디오 출연 — 프로그램 이름(있으면 제목에), 없으면 '라디오 출연'
RADIO_PROGRAMS = [
    ("정오의 희망곡", r"정오의\s?희망곡|희망곡"), ("두시의 데이트", r"두시의\s?데이트"), ("아이돌 라디오", r"아이돌\s?라디오|IDOL\s?RADIO"),
    ("두시탈출 컬투쇼", r"컬투쇼|두시\s?탈출"), ("웬디의 영스트리트", r"영스트리트|YOUNG\s?STREET"), ("박소현의 러브게임", r"러브\s?게임"),
    ("볼륨을 높여요", r"볼륨을\s?높여요|볼륨\s?업"), ("가요광장", r"가요\s?광장"), ("키스 더 라디오", r"키스\s?더\s?라디오|KISS\s?THE\s?RADIO|키스라"),
    ("굿모닝FM", r"굿모닝\s?FM"), ("배철수의 음악캠프", r"음악\s?캠프"),
]
RADIO_PROGRAMS_RE = [(n, re.compile(p_, re.I)) for n, p_ in RADIO_PROGRAMS]
RADIO = re.compile(r"라디오|RADIO|FM4U|파워\s?FM|러브\s?FM|쿨\s?FM|COOL\s?FM|POWER\s?FM|보이는\s?라디오|" +
                   "|".join(p_ for _, p_ in RADIO_PROGRAMS), re.I)


def radio_items(caption, pday, today=None):
    """라디오 출연 안내 → [{kind: radio, title: '📻 정오의 희망곡 출연', date, time}] (날짜를 못 읽으면 빈 배열)."""
    caption = caption or ""
    if not RADIO.search(caption) or RECAP.search(caption) or re.search(r"다시\s?듣기|VOD|클립|CLIP", caption, re.I):
        return []
    ds = _dates(caption, pday)
    d = ds[0] if ds else _rel(caption, pday)
    if not d or d < pday:
        return []
    prog = next((n for n, rx in RADIO_PROGRAMS_RE if rx.search(caption)), None)
    tm = _time(caption)
    if tm and int(tm[:2]) < 12 and re.search(r"(밤|저녁)\s*\d{1,2}\s*시", caption):
        tm = f"{int(tm[:2]) + 12:02d}{tm[2:]}"  # '밤 10시' → 22:00
    return [_item("radio", f"📻 {prog} 출연" if prog else "📻 라디오 출연", d, tm, 0.9 if (ds and tm) else 0.8)]


# 음방 외 공지 — 날짜가 있을 때만 '확인 필요'로
OTHER = [
    ("release", r"발매|RELEASE|컴백|COMEBACK"),
    ("fanmeeting", r"팬\s?미팅|FAN\s?MEETING|FANMEETING|팬콘|FANCON"),
    ("concert", r"콘서트|CONCERT|TOUR|투어"),
    ("ticket", r"티켓|예매|TICKET"),
    ("merch", r"굿즈|MERCH|\bMD\b|팝업|POP-?UP"),
    ("live", r"라이브|LIVE|생방송"),
    ("vote", r"투표|VOTE"),
    ("broadcast", r"출연|방송|ON\s?AIR"),
]
OTHER_RE = [(k, re.compile(p, re.I)) for k, p in OTHER]
RECAP = re.compile(r"감사|고마워|THANK|비하인드|BEHIND|직캠|FANCAM|무대\s?영상|STAGE\s?(VIDEO|CLIP)|다시\s?보기|REPLAY"
                   r"|\[📸\]|\[🔗\]|\d{6}\s*방송|youtu\.?be", re.I)
PRE_REC = re.compile(r"사전\s?녹화|사녹|PRE-?RECORD", re.I)
SOON = re.compile(r"잠시\s?후|곧|오늘|TODAY|TONIGHT", re.I)
APPLY = re.compile(r"신청|응모|링크|LINK", re.I)
DATE_CODE = re.compile(r"(?<!\d)(2[5-9])(0[1-9]|1[0-2])([0-3]\d)(?!\d)")  # 261115
TIME_BARE = re.compile(r"(?<!\d)(\d{1,2})\s*시(?:\s*(\d{1,2})\s*분)?")

DATE_FULL = re.compile(r"(?<!\d)(20\d\d)\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{1,2})(?!\d)")
DATE_KO = re.compile(r"(?<!\d)(\d{1,2})\s*월\s*(\d{1,2})\s*일")
DATE_MD = re.compile(r"(?<![\d.:/])(\d{1,2})\s*[./]\s*(\d{1,2})(?![\d:]|\.\d)")
REL = [(re.compile(r"오늘|TODAY|TONIGHT", re.I), 0), (re.compile(r"내일|TOMORROW", re.I), 1)]
TIME_HM = re.compile(r"(오전|오후|AM|PM)?\s*(?<!\d)(\d{1,2}):(\d{2})\s*(AM|PM)?", re.I)
TIME_KO = re.compile(r"(오전|오후)\s*(\d{1,2})\s*시(?:\s*(\d{1,2})\s*분)?")
TIME_EN = re.compile(r"(?<![\d:])(\d{1,2})\s*(AM|PM)\b", re.I)


def _mk(y, m, d):
    try:
        return date(int(y), int(m), int(d))
    except ValueError:
        return None


def _dates(text, posted):
    """줄 안의 날짜들. 연도 없는 날짜는 게시일 기준으로 (한 달 넘게 과거면 다음 해)."""
    out = []
    for m in DATE_FULL.finditer(text):
        out.append(_mk(*m.groups()))
    rest = DATE_FULL.sub(" ", text)
    for m in DATE_CODE.finditer(rest):
        out.append(_mk(2000 + int(m.group(1)), m.group(2), m.group(3)))
    rest = DATE_CODE.sub(" ", rest)
    for rx in (DATE_KO, DATE_MD):
        for m in rx.finditer(rest):
            d = _mk(posted.year, *m.groups())
            if d and d < posted - timedelta(days=30):
                d = _mk(posted.year + 1, *m.groups())
            out.append(d)
        rest = rx.sub(" ", rest)
    return [d for d in out if d]


def _rel(text, posted):
    for rx, add in REL:
        if rx.search(text):
            return posted + timedelta(days=add)
    return None


def _time(text):
    m = TIME_KO.search(text)
    if m:
        h = int(m.group(2)) % 12 + (12 if m.group(1) == "오후" else 0)
        return f"{h:02d}:{int(m.group(3) or 0):02d}"
    m = TIME_HM.search(text)
    if m:
        h, mi = int(m.group(2)), int(m.group(3))
        ampm = (m.group(1) or m.group(4) or "").upper()
        if ampm in ("오후", "PM") and h < 12:
            h += 12
        if ampm in ("오전", "AM") and h == 12:
            h = 0
        if h < 24 and mi < 60:
            return f"{h:02d}:{mi:02d}"
    m = TIME_EN.search(text)
    if m:
        h = int(m.group(1)) % 12 + (12 if m.group(2).upper() == "PM" else 0)
        return f"{h:02d}:00"
    m = TIME_BARE.search(text)
    if m:
        h = int(m.group(1))
        if 1 <= h <= 8:  # 음방은 오후 — '5시 10분' → 17:10
            h += 12
        if h < 24:
            return f"{h:02d}:{int(m.group(2) or 0):02d}"
    return None


def _item(kind, title, d, tm, conf, url=None):
    return {"kind": kind, "title": title, "date": d.isoformat() if d else None, "time": tm, "end_date": None,
            "place": None, "url": url, "confidence": conf}



# ---------- 음방 1위 ----------
WIN = re.compile(r"(?<![\d.])1\s?위|1st\s?WIN|FIRST\s?WIN|\bNo\.?\s?1\b|🏆", re.I)
NOT_WIN = re.compile(r"후보|NOMINEE|투표|VOT|사전|D-\d|리워드|REWARD|광고|초이스|CHOICE|결산|달성|Cheer\s?Up", re.I)  # WIN_FIX_V1: 투표 앱 리워드·결산 글 제외
WIN_SKIP_SRC = ("xf:", "xv:", "xo:", "xs:")  # 팬 계정·판매처·음방/투표 앱 공식 글·생카/광고 검색 글


def win_post_ok(pid, caption):
    """WIN_FIX_V2: 음방 1위로 기록해도 되는 글인지 — A2O SOUL 공식 글(인스타·@A2O_SOUL)만, 지금 규칙으로 다시 판단.
    예전에 저장된 항목도 여기서 다시 걸러서 투표 결과·리워드 글이 '1위'로 남지 않게 (12/21 빅크 리워드 글이 달력에 '더쇼 1위'로 뜸)"""
    if str(pid).startswith(WIN_SKIP_SRC):
        return False
    c = caption or ""
    return bool(WIN.search(c)) and not NOT_WIN.search(c)

# ---------- 음방 1위 후보 ----------
# 방송 당일 글에서 '실시간 투표 후보' · '이번 주 1위 후보' · '1위 후보에 올' 등 (사전투표 안내는 출연자 전원이라 제외)
NOMINEE = re.compile(r"(실시간|생방송|문자|LIVE)\s*투표\s*후보|1위\s*후보\s*(는|공개|발표|소개|에\s*올|[!:])|이번\s*주\s*1위\s*후보|1ST\s*PLACE\s*NOMINEES?|NOMINEES", re.I)
NOMINEE_PRE = re.compile(r"사전\s*투표|PRE[- ]?VOT", re.I)


def nominee_items(caption, pday, shows_all):
    if not (shows_all and NOMINEE.search(caption) and not NOMINEE_PRE.search(caption)):
        return []
    show = shows_all[0]
    if SHOW_WEEKDAY.get(show) not in (None, pday.weekday()):
        return []  # 방송 요일이 아닌 날 글은 다른 주 이야기일 수 있어서 빼기
    return [_item("nominee", f"{show} 1위 후보", pday, None, 0.9) | {"show": show}]

# ---------- 투표 공지 ----------
VOTE = re.compile(r"투표|VOTE|VOTING", re.I)
VOTE_APPS = [
    ("빅크(BIGC)", r"빅크|BIGC"), ("아이돌챔프(IDOLCHAMP)", r"아이돌\s?챔프|IDOL\s?CHAMP|최애돌"),
    ("엠넷플러스(Mnet Plus)", r"엠넷\s?플러스|MNET\s?PLUS|mnetplus"), ("쿠궁(COOGOONG)", r"쿠궁|COOGOONG|팬캐스트|FANCAST"), ("키윙(KIWING)", r"키윙|KIWING"),
    ("뮤니버스(MUNIVERSE)", r"뮤니버스|MUNIVERSE"), ("뮤빗(MUBEAT)", r"뮤빗|MUBEAT"), ("링크(LiNC)", r"\bLiNC\b|링크\s?앱"),
    ("하이어(HIGHER)", r"하이어|HIGHER"), ("유픽(U+PICK)", r"유픽|U\+?\s?PICK"), ("스타플래닛(STARPLANET)", r"스타플래닛|STAR\s?PLANET"),
    ("팬앤스타(FAN N STAR)", r"팬앤스타|FAN\s?N\s?STAR"), ("아이돌플러스(IDOLPLUS)", r"아이돌\s?플러스|IDOL\s?PLUS"),
    ("마이원픽(MY1PICK)", r"마이원픽|MY\s?1\s?PICK"), ("케이탑스타(KTOPSTAR)", r"케이탑스타|KTOP\s?STAR"),
]
# 투표 앱 공식 계정이 올린 글이면 글에 앱 이름이 없어도 그 앱 (X 계정 → 앱 이름)
VOTE_APP_ACCOUNTS = {"twt_my1pick": "마이원픽(MY1PICK)", "higher_twt": "하이어(HIGHER)", "ktopstar_offcl": "케이탑스타(KTOPSTAR)",
                     "bigcchoice": "빅크(BIGC)", "muniverse_io": "뮤니버스(MUNIVERSE)", "idolchamp_twt": "아이돌챔프(IDOLCHAMP)"}
VOTE_APPS_RE = [(n, re.compile(p, re.I)) for n, p in VOTE_APPS]
URL = re.compile(r"https?://[^\s)\]]+")
SKIP_URL = re.compile(r"//(x\.com|twitter\.com|t\.co|www\.instagram\.com|instagram\.com|youtu\.be|www\.youtube\.com|youtube\.com|vm\.tiktok\.com|www\.tiktok\.com)/", re.I)


def _when(text, pday, base=None):
    """'2026년 11월 14일 (토) 12:00' / '11/14 12:00' / '16일 23:59' → (date, 'HH:MM' or None)."""
    ds = _dates(text, pday)
    d = ds[0] if ds else None
    if d is None and base:
        m = re.search(r"(?<!\d)(\d{1,2})\s*일", text)
        if m:
            d = _mk(base.year, base.month, m.group(1))
        elif _time(text):
            d = base
    return d, _time(text)


VOTE_KINDS = [("엔딩요정 투표", re.compile(r"엔딩\s?요정|ENDING\s?FAIRY", re.I)),
              ("HOT STAGE 투표", re.compile(r"HOT\s?STAGE|핫\s?스테이지", re.I)),
              ("팬픽캠 투표", re.compile(r"팬\s?픽\s?캠|FAN\s?PICK\s?CAM", re.I)),
              ("베스트 스테이지 투표", re.compile(r"BEST\s?STAGE|베스트\s?스테이지", re.I))]
# 위 종류가 아니면 'OOO VOTE' 같은 제목 줄을 투표 이름으로 (기간·이벤트·링크 줄은 빼고)
VOTE_HEAD = re.compile(r"^[^\w<\[]*([A-Za-z가-힣0-9][^\n]{1,38}?(?:VOTE|투표))\W*$", re.I)
VOTE_HEAD_SKIP = re.compile(r"기간|인증|이벤트|방법|링크|하러|하고|하세요|참여|마감|EVENT|PERIOD|LINK|HOW", re.I)


def _dash_range(ln, pday):
    """'12/23 17:00 - 12/28 17:00'처럼 물결표 대신 줄표로 쓴 기간 → '~' (K탑스타 공지가 매주 이 꼴이라 마감을 못 읽었음).
    양쪽 다 날짜와 시각이 있을 때만 바꿈 — 'MV - 2026.11.27' 같은 줄은 그대로"""
    if "~" in ln:
        return ln
    p = re.split(r"\s+[-–—]\s+", ln)
    if len(p) == 2 and all(_dates(x, pday) and TIME_HM.search(x) for x in p):
        return " ~ ".join(p)
    return ln


def vote_items(caption, pday):
    """투표 안내 → [{kind: vote, title, show, app, start, end, url, confidence}]"""
    if not VOTE.search(caption) or PRE_REC.search(caption):
        return []
    if re.search(r"축하(드립|합)니다|congratulations", caption, re.I) and re.search(r"시안|디자인 (광고 )?모집|접수 (기한|링크)", caption):
        return []  # 투표 1위 축하 + 광고 시안 접수 글 — 접수 기한을 투표 마감으로 읽지 않게 (VOTE_WIN_NOT_VOTE_V1)
    lines = [ln.strip() for ln in caption.splitlines() if ln.strip()]
    urls = [u for u in URL.findall(caption) if not SKIP_URL.search(u)]
    url = next((u for ln in lines if re.search(r"투표|vote|링크|link", ln, re.I) for u in URL.findall(ln) if u in urls), urls[0] if urls else None)
    show = next((n for n, rx in SHOW_RE if rx.search(caption)), "")
    app = next((n for n, rx in VOTE_APPS_RE if rx.search(caption)), "")
    special = next((name for name, rx in VOTE_KINDS if rx.search(caption)), None)
    kind = special or ("사전투표" if re.search(r"사전\s?투표|PRE-?VOT", caption, re.I) else
                       "생방송 투표" if re.search(r"실시간\s?투표|생방송\s?투표|LIVE\s?VOT", caption, re.I) else "투표")
    if kind == "투표":  # 'ENA BEST STAGE VOTE🎤' 같은 제목 줄
        for ln in lines[:4]:
            m = VOTE_HEAD.match(ln)
            if m and not VOTE_HEAD_SKIP.search(ln) and not URL.search(ln):
                kind = re.sub(r"\s+", " ", m.group(1)).strip()
                break
    start = end = None
    lines = [_dash_range(ln, pday) for ln in lines]
    for ln in lines:
        if "~" in ln and (_dates(ln, pday) or _time(ln)):
            left, right = ln.split("~", 1)
            sd, st = _when(left, pday)
            ed, et = _when(right, pday, base=sd)
            if sd or ed:
                start = (sd or pday, st or "00:00")
                end = (ed or sd, et or "23:59")
                break
    if not end:
        for ln in lines:
            if re.search(r"마감|까지|END|DEADLINE", ln, re.I) and _dates(ln, pday):
                ed, et = _when(ln, pday)
                end, start = (ed, et or "23:59"), (pday, "00:00")
                break
    title = " ".join(x for x in [show, kind] if x) if show else \
        next((re.sub(r"^\[[^\]]*\]\s*", "", ln) for ln in lines if re.search(r"[가-힣A-Za-z]{2}", re.sub(r"^\[[^\]]*\]", "", ln))), kind)[:60]
    conf = 0.9 if end and url else 0.6
    fmt = lambda x: f"{x[0].isoformat()} {x[1]}" if x and x[0] else None
    return [{"kind": "vote", "title": title, "show": show, "app": app, "date": end[0].isoformat() if end else None,
             "time": end[1] if end else None, "end_date": None, "place": None, "url": url,
             "start": fmt(start), "end": fmt(end), "confidence": conf}]


def _next_weekday(d, wd):
    return d + timedelta(days=(wd - d.weekday()) % 7)


def extract(caption, posted, today):
    """posted: 'YYYY-MM-DD HH:MM' (KST)."""
    caption = caption or ""
    try:
        pday = date.fromisoformat(posted[:10])
    except ValueError:
        return []
    lines = [ln for ln in caption.splitlines() if ln.strip()]
    shows_all = [name for name, rx in SHOW_RE if rx.search(caption)]

    # 0) 음방 1위: '뮤직뱅크 1위' + 감사·축하 (1위 후보·투표 안내는 제외) → 기록
    if WIN.search(caption) and shows_all and not NOT_WIN.search(caption):
        return [{"kind": "win", "title": f"{shows_all[0]} 1위", "show": shows_all[0], "date": pday.isoformat(), "time": None,
                 "end_date": None, "place": None, "url": None, "confidence": 0.9}]

    # 0) 투표 안내 (기간·투표 링크)
    votes = vote_items(caption, pday) + nominee_items(caption, pday, shows_all)
    if votes:
        return votes

    # 1) 사전녹화 안내: '261115 SBS 인기가요 사전녹화 참여' → 녹화일 기준 그 주 방송일에 출연
    #    (신청 기간·인원 체크 시간은 방송 시각이 아니라서 무시)
    if PRE_REC.search(caption) and shows_all:
        head = next((ln for ln in lines if PRE_REC.search(ln) or DATE_CODE.search(ln)), "")
        ds = [m for m in DATE_CODE.finditer(caption)]
        rec = _mk(2000 + int(ds[0].group(1)), ds[0].group(2), ds[0].group(3)) if ds else None
        if not rec:
            return []
        items = []
        for name in shows_all[:1]:
            if name in SHOW_WEEKDAY:
                items.append(_item("music_show", f"{name} 출연", _next_weekday(rec, SHOW_WEEKDAY[name]), None, 0.85))
            else:
                items.append(_item("music_show", f"{name} 출연", rec, None, 0.8))
            # 사녹 신청: '신청 기간 : 2026년 11월 13일 (금) PM 9:10 ~ PM 9:20' + 신청 링크
            for ln in lines:
                if re.search(r"신청|응모|APPLY", ln, re.I) and "~" in ln:
                    left, right = ln.split("~", 1)
                    sd, st = _when(left, pday)
                    ed, et = _when(right, pday, base=sd)
                    if sd and st:
                        url = next((u for x in lines if re.search(r"신청|링크|LINK", x, re.I) for u in URL.findall(x)
                                    if not SKIP_URL.search(u)), None)
                        items.append({"kind": "prerec", "title": f"{name} 사전녹화 신청", "show": name, "date": rec.isoformat(),
                                      "time": None, "end_date": None, "place": None, "url": url,
                                      "start": f"{sd.isoformat()} {st}", "end": f"{(ed or sd).isoformat()} {et or st}",
                                      "confidence": 0.9 if url else 0.6})
                    break
        return items if head or items else []

    # 1.5) 라디오 출연 (음방 이름이 없는 글만)
    if not shows_all and (radio := radio_items(caption, pday)):
        return radio

    # 2) 방송 직전·당일 안내: '잠시 후, 5시 10분 뮤직뱅크에 출연합니다'
    if shows_all and SOON.search(caption) and not RECAP.search(caption):
        return [_item("music_show", f"{shows_all[0]} 출연", pday, _time(caption), 0.9)]

    recap = bool(RECAP.search(caption))
    all_dates = sorted(set(_dates(caption, pday)))
    rel_all = _rel(caption, pday)
    items, seen = [], set()

    for ln in lines:
        if APPLY.search(ln) and not any(rx.search(ln) for _, rx in SHOW_RE):
            continue
        shows = [name for name, rx in SHOW_RE if rx.search(ln)]
        if not shows:
            continue
        ds, tm = _dates(ln, pday), _time(ln)
        if ds:
            d, conf = ds[0], 0.9
        elif _rel(ln, pday):
            d, conf = _rel(ln, pday), 0.85
        elif len(all_dates) == 1:
            d, conf = all_dates[0], 0.8
        elif rel_all and not all_dates:
            d, conf = rel_all, 0.8
        else:
            d, conf = None, 0.5
        if recap and (d is None or d <= pday):  # 지난 무대 링크·사진·감사 인사
            continue
        if d is None and not tm and not all_dates and not rel_all and not re.search(r"출연|예정|출격|ON\s?AIR|APPEAR", caption, re.I):
            continue  # 날짜·시간 없이 음방 이름만 ('Show! Music Core / Let's go') → 무대 영상·사진 소개글
        if d is not None and d < pday:
            continue
        if len(shows) > 1 and not ds:
            conf = min(conf, 0.6)
        for name in shows:
            key = (name, d)
            if key not in seen:
                seen.add(key)
                items.append(_item("music_show", f"{name} 출연", d, tm, conf))

    if not items and not recap and all_dates:  # 음방 아닌 공지: 날짜 있는 것만 확인 필요로
        text_lines = [re.sub(r"^\[[^\]]*\]\s*", "", ln).strip() for ln in lines]
        head = next((x for x in text_lines if re.search(r"[가-힣A-Za-z]{2}", x)), "")
        for kind, rx in OTHER_RE:
            if rx.search(caption):
                future = [d for d in all_dates if d.isoformat() >= today]
                if future:
                    items.append(_item(kind, head[:60] or kind, future[0], _time(caption), 0.6))
                break
    return items


# ---------- 판매처 팬사인회·영상통화 공지 (Mnet Plus·Makestar·Withmuu·Musicart 등) ----------
FANSIGN = re.compile(r"팬\s?사인|사인회|영상\s?통화|영통|FAN\s?SIGN|VIDEO\s?CALL", re.I)
VIDEO = re.compile(r"영상\s?통화|영통|VIDEO\s?CALL", re.I)
WHEN_LINE = re.compile(r"일시|일정|날짜|DATE|SCHEDULE|日時", re.I)
NOT_WHEN = re.compile(r"응모|구매|판매|접수|당첨|발표|결제|주문|기간|PERIOD|PURCHASE|ANNOUNCE|WINNER|APPLY|ENTRY", re.I)


EVENT_WORD = re.compile(r"이벤트|행사|사인회|팬\s?사인|영상\s?통화|영통|대면|EVENT|FAN\s?SIGN|VIDEO\s?CALL", re.I)
FACE = re.compile(r"대면|오프라인|OFFLINE|IN[-\s]?PERSON", re.I)


APPLY_HEAD = re.compile(r"응모\s*(기간|마감|일정)|ENTRY\s*PERIOD|APPLY\s*PERIOD|応募期間", re.I)
WIN_HEAD = re.compile(r"당첨(자)?\s*(발표|안내|공지)|WINNER", re.I)


def apply_period(caption, posted):
    """팬싸 공지의 응모 기간·당첨 발표 → {apply_start, apply_end, announce} ('YYYY-MM-DD HH:MM'). 못 찾으면 빈 dict.
    '응모 기간 : 11.08 (일) 14:00 ~ 11.10 (화) 23:59', 머리줄 다음 줄의 기간, '📌~11/14 (토) 11:59PM' 같은 마감 줄."""
    try:
        pday = date.fromisoformat(posted[:10])
    except ValueError:
        return {}
    out, head = {}, False

    def at(text, default_day=None):
        ds = _dates(text, pday)
        d = ds[0] if ds else default_day
        if not d:
            return None
        return f"{d.isoformat()} {_time(text) or '23:59'}"

    win_next = False  # '당첨자 공지' 머리줄만 있고 날짜는 다음 줄 (이미지 공지에 흔함)
    for ln in [x.strip() for x in (caption or "").splitlines() if x.strip()]:
        if win_next and "announce" not in out:
            win_next = False
            a = at(ln)
            if a:
                out["announce"] = a if _time(ln) else a[:10]
                continue
        if WIN_HEAD.search(ln) and "announce" not in out:
            a = at(ln.split(":", 1)[-1] if re.search(r"발표\s*:", ln) else ln)
            if a:
                out["announce"] = a[:10]
            else:
                win_next = True
            continue
        is_head = bool(APPLY_HEAD.search(ln))
        rangey = "~" in ln and _dates(ln, pday)
        if "apply_end" not in out and (is_head or head) and rangey:
            left, right = ln.split("~", 1)
            left = left.split(":", 1)[1] if APPLY_HEAD.search(left) and ":" in left else left
            s_ = at(left)
            e_ = at(right, default_day=date.fromisoformat(s_[:10]) if s_ else None)
            if e_:
                out.update({"apply_end": e_, **({"apply_start": s_} if s_ else {})})
            head = False
            continue
        if "apply_end" not in out and re.match(r"^\W*~\s*\S", ln) and _dates(ln, pday):  # '📌~11/14 (토) 11:59PM'
            out["apply_end"] = at(ln)
            continue
        head = is_head and not _dates(ln, pday)
    return out


def fansign_items(caption, posted, vendor):
    """판매처 팬사인회·영통 공지 → 행사 일정.
    '[응모 기간]' 같은 머리줄 아래 날짜는 건너뛰고, '이벤트 일시' 아래 줄('- 단체 영상통화: 11/25(수) 19:00')이나
    날짜만 있는 줄 다음의 시간 줄('[대면/30명] 20:00 ~')을 각각 일정으로. 못 찾으면 확신 낮음('확인 필요' 이슈)."""
    caption = caption or ""
    if not FANSIGN.search(caption) or not re.search(r"A2O\s?SOUL|에이투오\s?소울|A2OSOUL", caption, re.I):
        return []
    try:
        pday = date.fromisoformat(posted[:10])
    except ValueError:
        return []
    urls = [u for u in URL.findall(caption) if not SKIP_URL.search(u)]
    url = urls[0] if urls else None
    lines = [ln.strip() for ln in caption.splitlines() if ln.strip()]
    whole_video = bool(VIDEO.search(caption))

    def item(d, tm, ln, conf):
        video = bool(VIDEO.search(ln)) or (whole_video and not FACE.search(ln))
        title = f"{vendor} {'영상통화 팬사인회' if video else '팬사인회'}".strip()
        return {**_item("event", title, d, tm, conf, url), "short": "영통" if video else "팬싸"}

    items, seen, fallback = [], set(), None
    mode, pending = "none", None  # mode: none / when(행사 일시 구역) / skip(응모·발표 구역)
    for ln in lines:
        if ln.startswith("#"):
            continue
        head = ln.split("~")[0]
        ds = _dates(head, pday)
        tm = _time(head)
        if not ds and not tm:  # 머리줄
            if NOT_WHEN.search(ln):
                mode, pending = "skip", None
            elif WHEN_LINE.search(ln) or EVENT_WORD.search(ln):
                mode = "when"
            elif re.search(r"특전|혜택|BENEFIT|안내|NOTICE", ln, re.I):
                mode, pending = "none", None
            continue
        if NOT_WHEN.search(ln) and not WHEN_LINE.search(ln):
            continue
        if mode == "skip" and not WHEN_LINE.search(ln):
            continue
        if ds:
            d = ds[0]
            if d < pday:
                continue
            if not (mode == "when" or WHEN_LINE.search(ln) or EVENT_WORD.search(ln)):
                fallback = fallback or (d, tm, ln)
                continue
            if tm:
                key = (d, tm, bool(VIDEO.search(ln)))
                if key not in seen:
                    seen.add(key)
                    items.append(item(d, tm, ln, 0.85))
                pending = None
            else:
                pending = (d, ln)
        elif tm and pending:  # 날짜 줄 다음의 시간 줄
            key = (pending[0], tm, bool(VIDEO.search(ln)))
            if key not in seen:
                seen.add(key)
                items.append(item(pending[0], tm, ln, 0.85))
    if pending and not any(i["date"] == pending[0].isoformat() for i in items):
        items.append(item(pending[0], None, pending[1], 0.8))
    ap = apply_period(caption, posted)
    if items:
        return [{**i, **ap} for i in items]
    if fallback:
        return [{**item(fallback[0], fallback[1], fallback[2], 0.6), **ap}]
    return []
