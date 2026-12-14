"""주제별 검색용 페이지 (_site/schedule.html · vote.html · fanchant.html) — member_pages.py가 함께 만들고 sitemap에 넣음.

사이트 본문은 한 페이지(#탭) 안에 있어서 "에이투오소울 음방 일정", "에투소 투표", "에투소 응원법" 같은 검색에 잘 안 걸림
→ 주제마다 실제 주소가 있는 가벼운 페이지를 dashboard.json으로 빌드 때마다 새로 만들고, 사이트의 해당 탭으로 이어 줌.
"""
import json
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

from member_pages import CSS, SITE, esc, slug

ROOT = Path(__file__).resolve().parent.parent
KST = timezone(timedelta(hours=9))
WD = "월화수목금토일"
TYPE_ICON = {"음방": "📺", "행사": "✍️", "기념일": "🎉", "1위": "🏆", "기타": "📌", "생일": "🎂", "라디오": "📻"}
PAGES = ["schedule", "vote", "fanchant"]
LANGS = ["ko", "en", "zh", "ja"]  # 해외 팬 검색용: /en/ /zh/ /ja/

EXTRA_CSS = """
.ev{display:flex;gap:12px;padding:9px 0;border-top:1px solid var(--line)}.ev:first-child{border-top:0}
.ev .d{flex:none;width:74px;font-weight:800;font-size:14px}.ev .d small{display:block;color:var(--muted);font-weight:600;font-size:12.5px}
.ev .t{font-size:15px;font-weight:700}.ev .t small{display:block;color:var(--muted);font-weight:600;font-size:13px}
.vt li{padding:10px 0;border-top:1px solid var(--line)}.vt li:first-child{border-top:0}.vt b{display:block;font-size:15px}.vt span{color:var(--muted);font-size:13.5px}
.vt a.btn{display:inline-block;margin-top:6px;font-size:13px;font-weight:800;color:var(--acc);text-decoration:none}
table{width:100%;border-collapse:collapse;font-size:14px}th,td{padding:8px 6px;border-top:1px solid var(--line);text-align:left;vertical-align:top}th{color:var(--muted);font-size:12.5px;border-top:0}
.chant img{width:100%;border-radius:12px;border:1px solid var(--line)}.chant+.chant{margin-top:18px}
.tp{display:flex;flex-wrap:wrap;gap:6px}.tp a{border:1px solid var(--line);border-radius:999px;padding:5px 11px;font-size:13.5px;text-decoration:none;font-weight:700}
.tp a[aria-current]{background:var(--acc);color:#fff;border-color:var(--acc)}
p.lead{margin:0 0 10px;color:var(--muted);font-size:14.5px}
"""



# 언어별 문구 (해외 검색: "A2O SOUL schedule", "A2O SOUL 行程", "A2O SOUL スケジュール")
T = {
    "ko": {"name": "에이투오소울", "nav": {"schedule": "일정", "vote": "투표", "fanchant": "응원법"}, "see": "사이트에서 보기 ›", "live": "사이트에서 실시간으로 보기 ›",
           "members": "👥 멤버별 직캠·프로필", "foot": "비공식 팬메이드 사이트 · {d} 기준", "wd": "월화수목금토일", "fan": "팬 주최",
           "s_title": "에이투오소울 일정 — 음방·팬사인회·생일 | A2O SOUL 스케줄 | SOUL Tracker",
           "s_desc": "에이투오소울(A2O SOUL) 앞으로 30일 일정 {n}개 — 음악방송 출연, 팬사인회, 영상통화, 생일·기념일을 날짜순으로. 매일 자동 업데이트.",
           "s_h1": "📅 에이투오소울 일정", "s_lead": "음방 출연 · 팬사인회 · 생일·기념일 — 공식 공지에서 자동으로 모아요",
           "s_list": "📅 앞으로 30일 일정 {n}개", "s_none": "예정된 일정이 아직 없어요", "s_shows": "📺 음악방송 방송 시간", "s_th": ["방송", "방송 시간 · 채널"],
           "bday": "{n} 생일",
           "v_title": "에이투오소울 투표 — 진행 중인 투표·음방 투표 방법 | A2O SOUL vote | SOUL Tracker",
           "v_desc": "에이투오소울(A2O SOUL) 지금 진행 중인 투표 {n}개(마감순)와 음악방송별 사전·생방송 투표 앱·기간 정리. 매일 자동 업데이트.",
           "v_h1": "🗳 에이투오소울 투표", "v_lead": "진행 중인 투표와 음방별 투표 방법 — 마감 놓치지 않게",
           "v_list": "🗳 지금 진행 중인 투표 {n}개", "v_sort": "마감 빠른 순", "v_end": "{t} 마감", "v_go": "투표하러 가기 ›", "v_none": "지금 진행 중인 투표가 없어요",
           "v_how": "📺 음악방송 투표 방법", "v_th": ["방송", "사전 투표 앱 · 기간", "생방송 투표"],
           "f_title": "에이투오소울 응원법 — {s} | A2O SOUL fanchant | SOUL Tracker",
           "f_desc": "에이투오소울(A2O SOUL) 공식 응원법 — {s}. 가사와 응원 구호를 한 장으로, 공식 응원법 영상 링크까지.",
           "f_h1": "📣 에이투오소울 응원법", "f_lead": "{s} — 공식 응원법을 한 장으로", "f_sec": "📣 {s} 응원법", "f_tap": "누르면 크게 볼 수 있어요",
           "f_vid": "▶ 공식 응원법 영상 보기", "f_none": "아직 응원법이 없어요"},
    "en": {"name": "A2O SOUL", "nav": {"schedule": "Schedule", "vote": "Votes", "fanchant": "Fanchant"}, "see": "Open the site ›", "live": "See it live on the site ›",
           "members": "👥 Members — fancams & profiles", "foot": "Unofficial fan-made site · as of {d}", "wd": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], "fan": "fan-hosted",
           "s_title": "A2O SOUL Schedule — music shows, fansigns & birthdays | SOUL Tracker",
           "s_desc": "A2O SOUL schedule for the next 30 days ({n} events): music show appearances, fansigns, video calls, birthdays and anniversaries. Updated automatically every day.",
           "s_h1": "📅 A2O SOUL Schedule", "s_lead": "Music shows · fansigns · birthdays — collected automatically from official announcements (times in KST)",
           "s_list": "📅 Next 30 days · {n} events", "s_none": "No upcoming events yet", "s_shows": "📺 Music show air times (KST)", "s_th": ["Show", "Air time · channel"],
           "bday": "{n}'s birthday",
           "v_title": "A2O SOUL Votes — ongoing votes & how to vote on music shows | SOUL Tracker",
           "v_desc": "{n} ongoing votes for A2O SOUL, sorted by deadline, plus which app to use for each music show's pre-vote and live vote. Updated automatically every day.",
           "v_h1": "🗳 A2O SOUL Votes", "v_lead": "Ongoing votes and how to vote on each music show — never miss a deadline (KST)",
           "v_list": "🗳 {n} ongoing votes", "v_sort": "closing soonest first", "v_end": "closes {t}", "v_go": "Vote now ›", "v_none": "No votes right now",
           "v_how": "📺 How to vote on music shows", "v_th": ["Show", "Pre-vote app · period", "Live vote"],
           "f_title": "A2O SOUL Fanchant — {s} | SOUL Tracker",
           "f_desc": "Official A2O SOUL fanchant guides — {s}. Lyrics and chants on one page, with the official fanchant video.",
           "f_h1": "📣 A2O SOUL Fanchant", "f_lead": "{s} — official fanchant guides", "f_sec": "📣 {s} fanchant", "f_tap": "Tap to enlarge",
           "f_vid": "▶ Watch the official fanchant video", "f_none": "No fanchant guides yet"},
    "zh": {"name": "A2O SOUL", "nav": {"schedule": "行程", "vote": "投票", "fanchant": "应援法"}, "see": "打开网站 ›", "live": "在网站上查看实时信息 ›",
           "members": "👥 成员直拍·资料", "foot": "非官方粉丝网站 · {d} 更新", "wd": ["周一", "周二", "周三", "周四", "周五", "周六", "周日"], "fan": "粉丝主办",
           "s_title": "A2O SOUL 行程 — 打歌·签售·生日 | SOUL Tracker",
           "s_desc": "A2O SOUL 未来30天行程 {n} 项：音乐节目、签售会、视频签售、生日与纪念日，按日期排列。每天自动更新。",
           "s_h1": "📅 A2O SOUL 行程", "s_lead": "打歌 · 签售 · 生日纪念日 — 自动整理自官方公告（韩国时间）",
           "s_list": "📅 未来30天 · {n} 项", "s_none": "暂无行程", "s_shows": "📺 音乐节目播出时间（韩国时间）", "s_th": ["节目", "播出时间 · 频道"],
           "bday": "{n} 生日",
           "v_title": "A2O SOUL 投票 — 进行中的投票·打歌节目投票方法 | SOUL Tracker",
           "v_desc": "A2O SOUL 进行中的投票 {n} 个（按截止时间排序），以及各音乐节目预投票与直播投票使用的App。每天自动更新。",
           "v_h1": "🗳 A2O SOUL 投票", "v_lead": "进行中的投票与各节目投票方法 — 不错过截止时间（韩国时间）",
           "v_list": "🗳 进行中的投票 {n} 个", "v_sort": "按截止时间", "v_end": "{t} 截止", "v_go": "去投票 ›", "v_none": "目前没有进行中的投票",
           "v_how": "📺 音乐节目投票方法", "v_th": ["节目", "预投票App · 时间", "直播投票"],
           "f_title": "A2O SOUL 应援法 — {s} | SOUL Tracker",
           "f_desc": "A2O SOUL 官方应援法 — {s}。歌词与应援口号一张图看懂，附官方应援法视频。",
           "f_h1": "📣 A2O SOUL 应援法", "f_lead": "{s} — 官方应援法", "f_sec": "📣 {s} 应援法", "f_tap": "点击查看大图",
           "f_vid": "▶ 观看官方应援法视频", "f_none": "暂无应援法"},
    "ja": {"name": "A2O SOUL", "nav": {"schedule": "スケジュール", "vote": "投票", "fanchant": "応援法"}, "see": "サイトを開く ›", "live": "サイトでリアルタイムに見る ›",
           "members": "👥 メンバー別 直カム・プロフィール", "foot": "非公式ファンサイト · {d} 時点", "wd": "月火水木金土日", "fan": "ファン主催",
           "s_title": "A2O SOUL スケジュール — 音楽番組・サイン会・誕生日 | SOUL Tracker",
           "s_desc": "A2O SOUL の今後30日のスケジュール{n}件：音楽番組出演、サイン会、ヨントン、誕生日・記念日を日付順に。毎日自動更新。",
           "s_h1": "📅 A2O SOUL スケジュール", "s_lead": "音楽番組 · サイン会 · 誕生日・記念日 — 公式告知から自動で集めています（韓国時間）",
           "s_list": "📅 今後30日 · {n}件", "s_none": "予定はまだありません", "s_shows": "📺 音楽番組の放送時間（韓国時間）", "s_th": ["番組", "放送時間 · チャンネル"],
           "bday": "{n} 誕生日",
           "v_title": "A2O SOUL 投票 — 開催中の投票・音楽番組の投票方法 | SOUL Tracker",
           "v_desc": "A2O SOUL の開催中の投票{n}件（締切順）と、音楽番組ごとの事前投票・生放送投票アプリと期間。毎日自動更新。",
           "v_h1": "🗳 A2O SOUL 投票", "v_lead": "開催中の投票と番組ごとの投票方法 — 締切を逃さないように（韓国時間）",
           "v_list": "🗳 開催中の投票 {n}件", "v_sort": "締切が近い順", "v_end": "{t} 締切", "v_go": "投票する ›", "v_none": "開催中の投票はありません",
           "v_how": "📺 音楽番組の投票方法", "v_th": ["番組", "事前投票アプリ · 期間", "生放送投票"],
           "f_title": "A2O SOUL 応援法 — {s} | SOUL Tracker",
           "f_desc": "A2O SOUL 公式応援法 — {s}。歌詞と掛け声を1枚で、公式応援法動画のリンク付き。",
           "f_h1": "📣 A2O SOUL 応援法", "f_lead": "{s} — 公式応援法", "f_sec": "📣 {s} 応援法", "f_tap": "タップで拡大",
           "f_vid": "▶ 公式応援法動画を見る", "f_none": "応援法はまだありません"},
}
WORDS = {  # 긴 말부터
    "en": [("가요대제전", "Gayo Daejejeon"), ("가요대축제", "Song Festival"), ("가요대전", "Gayo Daejeon"), ("대면 사인회", "fansign"), ("영상통화 팬사인회", "video call fansign"), ("팬사인회", "fansign"),
           ("단체 영상통화", "group video call"), ("영상통화", "video call"), ("사인회", "fansign"), (" 출연", " appearance"), ("출연", "appearance"),
           ("생일", "Birthday"), ("음방", "Music show"), ("행사", "Event"), ("기념일", "Anniversary"), ("기타", "Other"),
           ("월", "Mon"), ("화", "Tue"), ("수", "Wed"), ("목", "Thu"), ("금", "Fri"), ("토", "Sat"), ("일", "Sun")],
    "zh": [("가요대제전", "歌谣大祭典"), ("가요대축제", "歌谣大祝祭"), ("가요대전", "歌谣大战"), ("대면 사인회", "签售会"), ("영상통화 팬사인회", "视频签售"), ("팬사인회", "签售会"),
           ("단체 영상통화", "团体视频通话"), ("영상통화", "视频通话"), ("사인회", "签售会"), (" 출연", " 出演"), ("출연", "出演"),
           ("생일", "生日"), ("음방", "打歌节目"), ("행사", "活动"), ("기념일", "纪念日"), ("기타", "其他"),
           ("월", "周一"), ("화", "周二"), ("수", "周三"), ("목", "周四"), ("금", "周五"), ("토", "周六"), ("일", "周日")],
    "ja": [("가요대제전", "歌謡大祭典"), ("가요대축제", "歌謡大祝祭"), ("가요대전", "歌謡大戦"), ("대면 사인회", "対面サイン会"), ("영상통화 팬사인회", "ヨントン"), ("팬사인회", "サイン会"),
           ("단체 영상통화", "団体ヨントン"), ("영상통화", "ヨントン"), ("사인회", "サイン会"), (" 출연", " 出演"), ("출연", "出演"),
           ("생일", "誕生日"), ("음방", "音楽番組"), ("행사", "イベント"), ("기념일", "記念日"), ("기타", "その他"),
           ("월", "月"), ("화", "火"), ("수", "水"), ("목", "木"), ("금", "金"), ("토", "土"), ("일", "日")],
}
HTML_LANG = {"ko": "ko", "en": "en", "zh": "zh-Hans", "ja": "ja"}


def page_url(lang, key):
    return f"{SITE}/{key}.html" if lang == "ko" else f"{SITE}/{lang}/{key}.html"


def tx(d, lang):
    """한국어 문구 → 그 언어 번역 (dashboard tr, 없으면 원문). 앱 이름 '빅크(BIGC)' → 'BIGC'"""
    tr = d.get("tr") or {}

    def f(s):
        if not s or lang == "ko":
            return s or ""
        v = (tr.get(s) or {}).get(lang)
        if v:
            return v
        if re.search("[가-힣]", s) and lang in WORDS:  # 번역이 아직 없으면 자주 나오는 말만 바꿈 (요일·출연·팬사인회 등)
            t = s
            for k, v in WORDS[lang]:
                t = t.replace(k, v)
            if not re.search("[가-힣]", t):
                return t
        m = re.fullmatch(r"(.+?)\((.+)\)", s)
        if m and re.search("[가-힣]", m.group(1)):
            return m.group(2)
        return s
    return f


def shell(lang, key, title, desc, h1, lead, body, tab, updated, members):
    L = T[lang]
    up = "" if lang == "ko" else "../"
    url = page_url(lang, key)
    cur = ' aria-current="page"'
    tps = "".join(f'<a href="{k}.html"{cur if k == key else ""}>{L["nav"][k]}</a>' for k in PAGES)
    langs = "".join(f'<a href="{up}{"" if x == "ko" else x + "/"}{key}.html"{cur if x == lang else ""}>{ {"ko": "한국어", "en": "English", "zh": "中文", "ja": "日本語"}[x]}</a>' for x in LANGS)
    mems = "".join(f'<a href="{up}member/{slug(m["name"])}.html">{esc((m.get("ko") if lang == "ko" else m["name"]) or m["name"])}</a>' for m in members)
    alts = "".join(f'<link rel="alternate" hreflang="{HTML_LANG[x]}" href="{page_url(x, key)}">\n' for x in LANGS) \
        + f'<link rel="alternate" hreflang="x-default" href="{page_url("en", key)}">\n'
    ld = {"@context": "https://schema.org", "@type": "WebPage", "name": title, "url": url, "description": desc, "inLanguage": HTML_LANG[lang],
          "about": {"@type": "MusicGroup", "name": "A2O SOUL", "alternateName": ["에이투오소울", "에투소"]}}
    og = f"{SITE}/img/og/{lang}_{key}.jpg" if (ROOT / "site" / "img" / "og" / f"{lang}_{key}.jpg").exists() else f"{SITE}/og.png"  # tools/make_og.py
    site_tab = f"{up}{'' if lang == 'ko' else '?lang=' + lang}{tab}"
    return f"""<!doctype html>
<html lang="{HTML_LANG[lang]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">
{alts}<meta property="og:type" content="website">
<meta property="og:site_name" content="SOUL Tracker">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{og}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{up}icons/favicon-32.png" sizes="32x32">
<link href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" rel="stylesheet">
<style>{CSS}{EXTRA_CSS}</style>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False).replace("<", "\\u003c")}</script>
</head>
<body><div class="w">
<div class="top"><a href="{up}">A2O SOUL <b>Tracker</b></a><a href="{site_tab}">{L["see"]}</a></div>
<section class="card"><h1>{h1}</h1><p class="lead" style="margin-top:6px">{lead}</p><div class="tp">{tps}</div><div class="tp" style="margin-top:8px">{langs}</div></section>
<a class="go" href="{site_tab}">{L["live"]}</a>
{body}
<section class="card"><h2>{L["members"]}</h2><div class="mem">{mems}</div></section>
<footer>{L["foot"].format(d=esc(updated))} · <a href="{up}">a2osoul-tracker.com</a></footer>
</div></body>
</html>
"""


def _date(s):
    return datetime.strptime(s, "%Y-%m-%d")


def _wd(L, dt):
    return L["wd"][dt.weekday()]


def schedule(d, today, lang):
    L, f = T[lang], tx(d, lang)
    end = (today + timedelta(days=30)).strftime("%Y-%m-%d")
    t0 = today.strftime("%Y-%m-%d")
    evs = [e for e in d.get("events") or [] if e.get("date") and t0 <= e["date"] <= end and e.get("type") != "총공"]
    for m in d.get("members") or []:  # 멤버 생일 (앞으로 30일)
        bd = m.get("birthday") or ""
        for y in (today.year, today.year + 1):
            ds = f"{y}-{bd}"
            if len(bd) == 5 and t0 <= ds <= end:
                who = f"{m.get('ko') or m['name']}({m['name']})" if lang == "ko" else m["name"]
                evs.append({"date": ds, "title": L["bday"].format(n=who), "type": "생일", "_raw": True})
    evs.sort(key=lambda e: (e["date"], e.get("time") or "99"))
    rows = []
    for e in evs[:60]:
        dt = _date(e["date"])
        sub = " · ".join(x for x in [f(e.get("type")), f(e.get("where")), f"{L['fan']} · {e['credit']}" if e.get("credit") else ""] if x)
        ttl = esc(e["title"] if e.get("_raw") else f(e["title"]))
        if e.get("url"):
            ttl = f'<a href="{esc(e["url"])}" target="_blank" rel="noopener">{ttl}</a>'
        rows.append(f'<div class="ev"><div class="d">{dt.month}.{dt.day} ({_wd(L, dt)})<small>{esc(e.get("time") or "")}</small></div>'
                    f'<div class="t">{TYPE_ICON.get(e.get("type"), "📌")} {ttl}<small>{esc(sub)}</small></div></div>')
    shows = (d.get("howto") or {}).get("voting") or []
    trs = "".join(f"<tr><td><b>{esc(f(s.get('show')))}</b></td><td>{esc(f(s.get('when')))}</td></tr>" for s in shows)
    body = (f'<section class="card"><h2>{L["s_list"].format(n=len(evs))}</h2>{"".join(rows) or "<p>" + L["s_none"] + "</p>"}</section>'
            + (f'<section class="card"><h2>{L["s_shows"]}</h2><table><tr><th>{L["s_th"][0]}</th><th>{L["s_th"][1]}</th></tr>{trs}</table></section>' if trs else ""))
    return dict(title=L["s_title"], desc=L["s_desc"].format(n=len(evs)), h1=L["s_h1"], lead=L["s_lead"], body=body, tab="#cheer")


def vote(d, today, lang):
    L, f = T[lang], tx(d, lang)
    now = today.strftime("%Y-%m-%d %H:%M")
    vs = sorted([v for v in d.get("votes") or [] if (v.get("end") or "9") >= now and (v.get("start") or "") <= now],
                key=lambda v: v.get("end") or "9")

    def go(v):
        return f'<a class="btn" href="{esc(v["url"])}" target="_blank" rel="noopener">{L["v_go"]}</a>' if v.get("url") else ""
    li = "".join(
        f'<li><b>{esc(f(v.get("title")))}</b><span>{esc(f(v.get("app")))}{" · " + esc(f(v["show"])) if v.get("show") else ""} · '
        f'{esc(L["v_end"].format(t=(v.get("end") or "")[5:].replace("-", ".")))}</span><br>{go(v)}</li>' for v in vs)
    shows = (d.get("howto") or {}).get("voting") or []
    sm = "style='color:var(--muted)'"
    trs = "".join(f"<tr><td><b>{esc(f(s.get('show')))}</b><br><small {sm}>{esc(f(s.get('when')))}</small></td>"
                  f"<td>{esc(f(s.get('pre')))}<br><small {sm}>{esc(f(s.get('prevote') or ''))}</small></td><td>{esc(f(s.get('live')) or '—')}</td></tr>"
                  for s in shows)
    body = (f'<section class="card"><h2>{L["v_list"].format(n=len(vs))} <small style="color:var(--muted);font-weight:600">{L["v_sort"]}</small></h2>'
            f'<ul class="vt">{li or "<li>" + L["v_none"] + "</li>"}</ul></section>'
            + (f'<section class="card"><h2>{L["v_how"]}</h2><table><tr>{"".join(f"<th>{x}</th>" for x in L["v_th"])}</tr>{trs}</table></section>' if trs else ""))
    return dict(title=L["v_title"], desc=L["v_desc"].format(n=len(vs)), h1=L["v_h1"], lead=L["v_lead"], body=body, tab="#vote")


def fanchant(d, today, lang):
    L = T[lang]
    up = "" if lang == "ko" else "../"
    img = ROOT / "site" / "img" / "fanchants"
    secs, songs = [], []
    for fl in sorted(img.glob("*.webp")) if img.exists() else []:
        song = {"superstar": "SUPERSTAR", "dancing-in-the-dark": "Dancing in the Dark"}.get(fl.stem) or fl.stem.replace("-", " ").title()
        songs.append(song)
        vid = next((v for v in d.get("fanchants") or [] if (v.get("song") or "").lower() == song.lower()), None)
        secs.append(f'<div class="chant"><h2>{esc(L["f_sec"].format(s=song))}</h2><a href="{up}img/fanchants/{fl.name}" target="_blank">'
                    f'<img src="{up}img/fanchants/{fl.name}" alt="A2O SOUL {esc(song)} fanchant" loading="lazy"></a>'
                    f'<p style="margin:6px 0 0;color:var(--muted);font-size:13px">{L["f_tap"]}</p>'
                    + (f'<p><a href="https://www.youtube.com/watch?v={esc(vid["id"])}" target="_blank" rel="noopener">{L["f_vid"]}</a></p>' if vid else "") + "</div>")
    s_ = " · ".join(songs)
    body = f'<section class="card">{"".join(secs) or "<p>" + L["f_none"] + "</p>"}</section>'
    return dict(title=L["f_title"].format(s=s_), desc=L["f_desc"].format(s=s_), h1=L["f_h1"], lead=L["f_lead"].format(s=s_), body=body, tab="#cheer")


def main(out_dir):
    out = Path(out_dir)
    d = json.loads((ROOT / "data" / "dashboard.json").read_text(encoding="utf-8"))
    members = [m for m in d.get("members") or [] if m.get("name")]
    today = datetime.now(KST).replace(tzinfo=None)
    updated = (d.get("updated_at") or today.isoformat())[:10].replace("-", ".")
    urls = []
    for lang in LANGS:
        base = out if lang == "ko" else out / lang
        base.mkdir(parents=True, exist_ok=True)
        for key, fn in (("schedule", schedule), ("vote", vote), ("fanchant", fanchant)):
            p = fn(d, today, lang)
            (base / f"{key}.html").write_text(shell(lang, key, p["title"], p["desc"], p["h1"], p["lead"], p["body"], p["tab"], updated, members), encoding="utf-8")
            urls.append(page_url(lang, key))
    print(f"[주제 페이지] {len(urls)}개 ({' · '.join(LANGS)})")
    return urls
