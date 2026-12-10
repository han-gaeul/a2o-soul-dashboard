"""주제별 검색용 페이지 (_site/schedule.html · vote.html · fanchant.html) — member_pages.py가 함께 만들고 sitemap에 넣음.

사이트 본문은 한 페이지(#탭) 안에 있어서 "에이투오소울 음방 일정", "에투소 투표", "에투소 응원법" 같은 검색에 잘 안 걸림
→ 주제마다 실제 주소가 있는 가벼운 페이지를 dashboard.json으로 빌드 때마다 새로 만들고, 사이트의 해당 탭으로 이어 줌.
"""
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

from member_pages import CSS, SITE, esc, slug

ROOT = Path(__file__).resolve().parent.parent
KST = timezone(timedelta(hours=9))
WD = "월화수목금토일"
TYPE_ICON = {"음방": "📺", "행사": "✍️", "기념일": "🎉", "1위": "🏆", "기타": "📌", "생일": "🎂", "라디오": "📻"}
PAGES = [("schedule", "일정"), ("vote", "투표"), ("fanchant", "응원법")]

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


def shell(key, title, desc, h1, lead, body, tab, updated, members):
    url = f"{SITE}/{key}.html"
    cur = ' aria-current="page"'
    tps = "".join(f'<a href="{k}.html"{cur if k == key else ""}>{n}</a>' for k, n in PAGES)
    mems = "".join(f'<a href="member/{slug(m["name"])}.html">{esc(m.get("ko") or m["name"])}</a>' for m in members)
    ld = {"@context": "https://schema.org", "@type": "WebPage", "name": title, "url": url, "description": desc,
          "about": {"@type": "MusicGroup", "name": "A2O SOUL", "alternateName": ["에이투오소울", "에투소"]}}
    return f"""<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="SOUL Tracker">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="icons/favicon-32.png" sizes="32x32">
<link href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" rel="stylesheet">
<style>{CSS}{EXTRA_CSS}</style>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False).replace("<", "\\u003c")}</script>
</head>
<body><div class="w">
<div class="top"><a href="./">A2O SOUL <b>Tracker</b></a><a href="./{tab}">사이트에서 보기 ›</a></div>
<section class="card"><h1>{h1}</h1><p class="lead" style="margin-top:6px">{lead}</p><div class="tp">{tps}</div></section>
<a class="go" href="./{tab}">사이트에서 실시간으로 보기 ›</a>
{body}
<section class="card"><h2>👥 멤버별 직캠·프로필</h2><div class="mem">{mems}</div></section>
<footer>비공식 팬메이드 사이트 · {esc(updated)} 기준 · <a href="./">a2osoul-tracker.com</a></footer>
</div></body>
</html>
"""


def _date(s):
    return datetime.strptime(s, "%Y-%m-%d")


def schedule(d, today):
    end = (today + timedelta(days=30)).strftime("%Y-%m-%d")
    t0 = today.strftime("%Y-%m-%d")
    evs = [e for e in d.get("events") or [] if e.get("date") and t0 <= e["date"] <= end and e.get("type") != "총공"]
    for m in d.get("members") or []:  # 멤버 생일 (앞으로 30일)
        bd = m.get("birthday") or ""
        for y in (today.year, today.year + 1):
            ds = f"{y}-{bd}"
            if len(bd) == 5 and t0 <= ds <= end:
                evs.append({"date": ds, "title": f"{m.get('ko') or m['name']}({m['name']}) 생일", "type": "생일"})
    evs.sort(key=lambda e: (e["date"], e.get("time") or "99"))
    rows = []
    for e in evs[:60]:
        dt = _date(e["date"])
        sub = " · ".join(x for x in [e.get("type"), e.get("where"), f"팬 주최 · {e['credit']}" if e.get("credit") else ""] if x)
        ttl = esc(e["title"])
        if e.get("url"):
            ttl = f'<a href="{esc(e["url"])}" target="_blank" rel="noopener">{ttl}</a>'
        rows.append(f'<div class="ev"><div class="d">{dt.month}.{dt.day} ({WD[dt.weekday()]})<small>{esc(e.get("time") or "")}</small></div>'
                    f'<div class="t">{TYPE_ICON.get(e.get("type"), "📌")} {ttl}<small>{esc(sub)}</small></div></div>')
    shows = (d.get("howto") or {}).get("voting") or []
    trs = "".join(f"<tr><td><b>{esc(s.get('show'))}</b></td><td>{esc(s.get('when'))}</td></tr>" for s in shows)
    body = (f'<section class="card"><h2>📅 앞으로 30일 일정 {len(evs)}개</h2>{"".join(rows) or "<p>예정된 일정이 아직 없어요</p>"}</section>'
            + (f'<section class="card"><h2>📺 음악방송 방송 시간</h2><table><tr><th>방송</th><th>방송 시간 · 채널</th></tr>{trs}</table></section>' if trs else ""))
    return dict(title="에이투오소울 일정 — 음방·팬사인회·생일 | A2O SOUL 스케줄 | SOUL Tracker",
                desc=f"에이투오소울(A2O SOUL) 앞으로 30일 일정 {len(evs)}개 — 음악방송 출연, 팬사인회, 영상통화, 생일·기념일을 날짜순으로. 매일 자동 업데이트.",
                h1="📅 에이투오소울 일정", lead="음방 출연 · 팬사인회 · 생일·기념일 — 공식 공지에서 자동으로 모아요",
                body=body, tab="#cheer")


def vote(d, today):
    now = today.strftime("%Y-%m-%d %H:%M")
    vs = sorted([v for v in d.get("votes") or [] if (v.get("end") or "9") >= now and (v.get("start") or "") <= now],
                key=lambda v: v.get("end") or "9")
    def go(v):
        return f'<a class="btn" href="{esc(v["url"])}" target="_blank" rel="noopener">투표하러 가기 ›</a>' if v.get("url") else ""
    li = "".join(
        f'<li><b>{esc(v.get("title"))}</b><span>{esc(v.get("app") or "")}{" · " + esc(v["show"]) if v.get("show") else ""} · {esc((v.get("end") or "")[5:].replace("-", "."))} 마감</span><br>'
        f'{go(v)}</li>' for v in vs)
    shows = (d.get("howto") or {}).get("voting") or []
    trs = "".join(f"<tr><td><b>{esc(s.get('show'))}</b><br><small style='color:var(--muted)'>{esc(s.get('when'))}</small></td>"
                  f"<td>{esc(s.get('pre'))}<br><small style='color:var(--muted)'>{esc(s.get('prevote') or '')}</small></td><td>{esc(s.get('live') or '—')}</td></tr>"
                  for s in shows)
    body = (f'<section class="card"><h2>🗳 지금 진행 중인 투표 {len(vs)}개 <small style="color:var(--muted);font-weight:600">마감 빠른 순</small></h2>'
            f'<ul class="vt">{li or "<li>지금 진행 중인 투표가 없어요</li>"}</ul></section>'
            + (f'<section class="card"><h2>📺 음악방송 투표 방법</h2><table><tr><th>방송</th><th>사전 투표 앱 · 기간</th><th>생방송 투표</th></tr>{trs}</table></section>' if trs else ""))
    return dict(title="에이투오소울 투표 — 진행 중인 투표·음방 투표 방법 | A2O SOUL vote | SOUL Tracker",
                desc=f"에이투오소울(A2O SOUL) 지금 진행 중인 투표 {len(vs)}개(마감순)와 음악방송별 사전·생방송 투표 앱·기간 정리. 매일 자동 업데이트.",
                h1="🗳 에이투오소울 투표", lead="진행 중인 투표와 음방별 투표 방법 — 마감 놓치지 않게",
                body=body, tab="#vote")


def fanchant(d, today):
    img = ROOT / "site" / "img" / "fanchants"
    secs = []
    for f in sorted(img.glob("*.webp")) if img.exists() else []:
        song = next((v.get("song") for v in d.get("fanchants") or [] if slug(v.get("song") or "").replace(" ", "-") == f.stem), None) \
            or {"superstar": "SUPERSTAR", "dancing-in-the-dark": "Dancing in the Dark"}.get(f.stem) or f.stem.replace("-", " ").title()
        vid = next((v for v in d.get("fanchants") or [] if (v.get("song") or "").lower() == song.lower()), None)
        secs.append(f'<div class="chant"><h2>📣 {esc(song)} 응원법</h2><a href="img/fanchants/{f.name}" target="_blank"><img src="img/fanchants/{f.name}" alt="A2O SOUL {esc(song)} 응원법" loading="lazy"></a><p style="margin:6px 0 0;color:var(--muted);font-size:13px">누르면 크게 볼 수 있어요</p>'
                    + (f'<p><a href="https://www.youtube.com/watch?v={esc(vid["id"])}" target="_blank" rel="noopener">▶ 공식 응원법 영상 보기</a></p>' if vid else "") + "</div>")
    songs = " · ".join(s.split("응원법")[0].split("📣 ")[1].strip() for s in [x[x.find("📣"):] for x in secs]) if secs else ""
    body = f'<section class="card">{"".join(secs) or "<p>아직 응원법이 없어요</p>"}</section>'
    return dict(title=f"에이투오소울 응원법 — {songs} | A2O SOUL fanchant | SOUL Tracker",
                desc=f"에이투오소울(A2O SOUL) 공식 응원법 — {songs}. 가사와 응원 구호를 한 장으로, 공식 응원법 영상 링크까지.",
                h1="📣 에이투오소울 응원법", lead=f"{songs} — 공식 응원법을 한 장으로",
                body=body, tab="#cheer")


def main(out_dir):
    out = Path(out_dir)
    d = json.loads((ROOT / "data" / "dashboard.json").read_text(encoding="utf-8"))
    members = [m for m in d.get("members") or [] if m.get("name")]
    today = datetime.now(KST).replace(tzinfo=None)
    updated = (d.get("updated_at") or today.isoformat())[:10].replace("-", ".")
    for key, fn in (("schedule", schedule), ("vote", vote), ("fanchant", fanchant)):
        p = fn(d, today)
        (out / f"{key}.html").write_text(shell(key, p["title"], p["desc"], p["h1"], p["lead"], p["body"], p["tab"], updated, members), encoding="utf-8")
    print(f"[주제 페이지] {len(PAGES)}개")
    return [k for k, _ in PAGES]
