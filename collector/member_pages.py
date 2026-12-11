"""멤버별 검색용 페이지 (_site/member/<이름>.html) + sitemap.xml — 배포 직전 'Prepare site'에서 실행.

사이트는 #member/이름 주소라 검색엔진이 멤버를 따로 수집하지 못함 → "에이투오소울 문 직캠" 같은 검색을 받으려고
멤버마다 실제 주소가 있는 가벼운 페이지(프로필·직캠 목록)를 만들고, 사이트의 멤버 창으로 이어 줌.
자동 이동은 하지 않음(검색엔진이 내용을 읽게). 사용: python collector/member_pages.py _site
"""
import html
import json
import re
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://a2osoul-tracker.com"
KST = timezone(timedelta(hours=9))


def slug(name):
    return name.lower().replace(" ", "-")


def esc(s):
    return html.escape(str(s or ""), quote=True)


def views(n):
    n = int(n or 0)
    if n >= 10000:
        v = n / 10000
        return f"{v:.1f}".rstrip("0").rstrip(".") + "만"
    return f"{n:,}"


CSS = """
:root{--bg:#f6f6f9;--card:#fff;--text:#16161d;--muted:#6b6b7b;--line:#e6e6ee;--acc:#6c4cf5}
@media (prefers-color-scheme:dark){:root{--bg:#0e0e14;--card:#17171f;--text:#ececf3;--muted:#9a9aab;--line:#2a2a36}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font-family:"Pretendard Variable",Pretendard,-apple-system,system-ui,sans-serif;line-height:1.55}
a{color:inherit}.w{max-width:760px;margin:0 auto;padding:16px}
.top{display:flex;align-items:center;justify-content:space-between;margin:4px 0 14px}.top a{text-decoration:none;font-weight:800}.top b{color:var(--acc)}
.card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px;margin:0 0 14px}
.hero{display:flex;gap:16px;align-items:center}.hero img{width:96px;height:96px;border-radius:50%;object-fit:cover;flex:none}
h1{margin:0;font-size:26px;line-height:1.25}h1 small{font-size:16px;color:var(--muted);font-weight:600;margin-left:4px}
.facts{margin:6px 0 0;color:var(--muted);font-size:14px}.facts span+span::before{content:" · "}
.go{display:block;text-align:center;background:var(--acc);color:#fff;text-decoration:none;font-weight:800;border-radius:999px;padding:13px 16px;margin:0 0 14px}
h2{font-size:17px;margin:0 0 10px}ul{margin:0;padding:0;list-style:none}
.cams{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px}
.cams a{display:block;text-decoration:none}.cams img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:12px;background:var(--line)}
.ct{display:flex;flex-direction:column;gap:1px;margin-top:7px;font-size:14px;line-height:1.35}.ct b{font-weight:800}.ct span{color:var(--muted);font-weight:600}.ct small{color:var(--muted);font-size:12.5px}
@media (max-width:520px){.cams{grid-template-columns:1fr 1fr;gap:12px}.ct{font-size:13px}}
.tmi li{padding:6px 0;font-size:14.5px}.tmi li::before{content:"· ";color:var(--muted)}
.mem{display:flex;flex-wrap:wrap;gap:6px}.mem a{border:1px solid var(--line);border-radius:999px;padding:5px 11px;font-size:13.5px;text-decoration:none;font-weight:700}
.mem a[aria-current]{background:var(--acc);color:#fff;border-color:var(--acc)}
footer{color:var(--muted);font-size:12.5px;text-align:center;margin:18px 0 30px}
"""


def page(m, members, updated):
    name, ko = m["name"], m.get("ko") or ""
    cams = sorted(m.get("fancams") or [], key=lambda v: -(v.get("views") or 0))
    n_cam = len(cams)
    title = f"{ko}({name}) 직캠·프로필 — 에이투오소울 A2O SOUL | SOUL Tracker" if ko else f"{name} 직캠·프로필 — A2O SOUL | SOUL Tracker"
    desc = (f"에이투오소울 {ko}({name}) 프로필과 음방 직캠 {n_cam}개를 조회수순으로. "
            f"A2O SOUL {name} fancams, profile and schedule — 비공식 팬사이트 SOUL Tracker")
    url = f"{SITE}/member/{slug(name)}.html"
    photo = f"{SITE}/{quote(m['photo'])}" if m.get("photo") else f"{SITE}/og.png"
    og = f"{SITE}/img/og/member_{slug(name)}.jpg" if (ROOT / "site" / "img" / "og" / f"member_{slug(name)}.jpg").exists() else photo  # tools/make_og.py
    bd = m.get("birthday") or ""
    facts = [x for x in [m.get("real_name"), m.get("position"),
                         f"{int(bd[:2])}월 {int(bd[3:5])}일생" if len(bd) == 5 else "", m.get("mbti"), m.get("nationality")] if x]
    def cam_label(v):  # 긴 유튜브 제목 대신 '곡 · 방송 [직캠 종류]'
        tag = re.search(r"\[([^\]]+)\]", v.get("title") or "")
        where = " ".join(x for x in [v.get("show") or v.get("channel") or "", f"[{tag.group(1)}]" if tag else ""] if x)
        return v.get("era") or "", where
    cam_li = "".join(
        f'<li><a href="https://www.youtube.com/watch?v={esc(v["id"])}" target="_blank" rel="noopener" title="{esc(v.get("title"))}">'
        f'<img src="https://i.ytimg.com/vi/{esc(v["id"])}/mqdefault.jpg" alt="" loading="lazy" width="160" height="90">'
        f'<span class="ct"><b>{esc(cam_label(v)[0])}</b><span>{esc(cam_label(v)[1])}</span>'
        f'<small>{esc((v.get("published_at") or "")[:10][2:].replace("-", "."))} · {views(v.get("views"))}회</small></span></a></li>'
        for v in cams[:30])
    notes = [x for x in m.get("notes") or [] if x]
    cur = ' aria-current="page"'
    others = "".join(
        f'<a href="{slug(x["name"])}.html"{cur if x["name"] == name else ""}>{esc(x.get("ko") or x["name"])} {esc(x["name"])}</a>'
        for x in members)
    ld = {"@context": "https://schema.org", "@type": "ProfilePage", "name": title, "url": url,
          "mainEntity": {"@type": "Person", "name": name, "alternateName": [x for x in [ko, m.get("real_name")] if x],
                         "memberOf": {"@type": "MusicGroup", "name": "A2O SOUL"}, "image": photo}}
    return f"""<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="profile">
<meta property="og:site_name" content="SOUL Tracker">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{esc(og)}">
<meta name="twitter:card" content="{'summary_large_image' if og != photo else 'summary'}">
<link rel="icon" href="../icons/favicon-32.png" sizes="32x32">
<link href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" rel="stylesheet">
<style>{CSS}</style>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False).replace("<", "\\u003c")}</script>
</head>
<body><div class="w">
<div class="top"><a href="../">A2O SOUL <b>Tracker</b></a><a href="../#member/{quote(name)}">사이트에서 보기 ›</a></div>
<section class="card hero">
{f'<img src="../{esc(m["photo"])}" alt="{esc(ko)} {esc(name)}" width="96" height="96">' if m.get("photo") else ""}
<div><h1>{esc(ko)} <small>{esc(name)} · A2O SOUL</small></h1>
<p class="facts">{"".join(f"<span>{esc(x)}</span>" for x in facts)}</p></div>
</section>
<a class="go" href="../#member/{quote(name)}">{esc(ko or name)} 직캠·사진·일정 전체 보기 ›</a>
{f'<section class="card"><h2>🎥 {esc(ko or name)} 직캠 {n_cam}개 <small style="color:var(--muted);font-weight:600">조회수순</small></h2><ul class="cams">{cam_li}</ul></section>' if cams else ""}
{f'<section class="card"><h2>💬 {esc(ko or name)} TMI</h2><ul class="tmi">{"".join(f"<li>{esc(x)}</li>" for x in notes)}</ul></section>' if notes else ""}
<section class="card"><h2>👥 A2O SOUL 멤버</h2><div class="mem">{others}</div></section>
<section class="card"><h2>🔎 더 보기</h2><div class="mem"><a href="../schedule.html">📅 일정</a><a href="../vote.html">🗳 투표</a><a href="../fanchant.html">📣 응원법</a></div></section>
<footer>비공식 팬메이드 사이트 · 조회수 {esc(updated)} 기준 · <a href="../">a2osoul-tracker.com</a></footer>
</div></body>
</html>
"""


def main(out_dir):
    out = Path(out_dir)
    d = json.loads((ROOT / "data" / "dashboard.json").read_text(encoding="utf-8"))
    members = [m for m in d.get("members") or [] if m.get("name")]
    updated = (d.get("updated_at") or datetime.now(KST).isoformat())[:10].replace("-", ".")
    (out / "member").mkdir(parents=True, exist_ok=True)
    for m in members:
        (out / "member" / f"{slug(m['name'])}.html").write_text(page(m, members, updated), encoding="utf-8")
    # 🪞 나와 닮은 멤버 결과 공유 주소 — X 미리보기에 결과 카드(img/og/like_<slug>.jpg), 열면 사이트 테스트로
    (out / "like").mkdir(parents=True, exist_ok=True)
    for m in members:
        sl, nm = slug(m["name"]), m["name"]
        og = f"{SITE}/img/og/like_{sl}.jpg" if (ROOT / "site" / "img" / "og" / f"like_{sl}.jpg").exists() else f"{SITE}/og.png"
        t = f"나와 닮은 A2O SOUL 멤버는 {nm}!"
        (out / "like" / f"{sl}.html").write_text(f"""<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>{esc(t)} · A2O SOUL Tracker</title>
<meta property="og:type" content="website"><meta property="og:site_name" content="A2O SOUL Tracker">
<meta property="og:title" content="{esc(t)}"><meta property="og:description" content="질문 5개로 알아보는 나와 닮은 A2O SOUL 멤버 — 나도 해 보기">
<meta property="og:url" content="{SITE}/like/{sl}.html"><meta property="og:image" content="{og}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{og}">
<meta http-equiv="refresh" content="0;url=../?src=like#members"><link rel="canonical" href="{SITE}/">
</head><body><script>location.replace("../?src=like#members")</script>
<p><a href="../?src=like#members">나와 닮은 멤버 찾기 ›</a></p></body></html>
""", encoding="utf-8")
    import topic_pages  # 주제별 검색용 페이지 (일정·투표·응원법)
    topics = topic_pages.main(out)
    # sitemap: 기존 + 멤버 페이지 + 주제 페이지
    today = datetime.now(KST).strftime("%Y-%m-%d")
    urls = [(f"{SITE}/", "hourly", "1.0"), (f"{SITE}/menu.html", "daily", "0.8")] \
        + [(u, "daily", "0.8") for u in topics] \
        + [(f"{SITE}/member/{slug(m['name'])}.html", "daily", "0.7") for m in members] + [(f"{SITE}/privacy.html", "monthly", "0.2")]
    (out / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"  <url><loc>{u}</loc><lastmod>{today}</lastmod><changefreq>{c}</changefreq><priority>{p}</priority></url>\n" for u, c, p in urls)
        + "</urlset>\n", encoding="utf-8")
    print(f"[멤버 페이지] {len(members)}개 + sitemap.xml")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "_site")
