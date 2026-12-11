"""링크 미리보기 이미지(og:image, 1200x630) → site/img/og/
- 닮은 멤버 결과 공유: like_<slug>.jpg (/like/<slug>.html 미리보기)
- 멤버 페이지: member_<slug>.jpg (멤버 사진 + 이름 + 직캠 수) — 프로필 사진·직캠 수·템플릿 바뀔 때만
- 주제 페이지: <lang>_<key>.jpg (일정: 다가오는 일정 5개, 투표: 마감 빠른 투표, 응원법: 곡 목록) — 내용 바뀔 때만
og.json에 내용 해시를 적어 두고 바뀐 것만 다시 만듦. member_pages.py / topic_pages.py가 파일이 있으면 og:image로 씀.
사용: python tools/make_og.py [--check]   (Playwright) — update.yml Chart card 단계
"""
import hashlib
import json
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlencode

R = Path(__file__).resolve().parent.parent
OUT = R / "site" / "img" / "og"
TPL = R / "tools" / "tw_card.html"
sys.path.insert(0, str(R / "collector"))
sys.path.insert(0, str(R / "tools"))
import topic_pages as tp  # noqa: E402
from member_pages import slug  # noqa: E402
from make_tw_cards import site_file  # noqa: E402

KST = timezone(timedelta(hours=9))
GO = {"ko": "투표·스밍·일정 한 번에", "en": "Votes · streaming · schedule", "zh": "投票·打榜·行程 一站看", "ja": "投票・ストリーミング・予定"}
SUB = {"ko": "직캠 {n}개 · 프로필 · TMI", "en": "{n} fancams · profile"}


def jobs():
    d = json.loads((R / "data" / "dashboard.json").read_text(encoding="utf-8"))
    now = datetime.now(KST).replace(tzinfo=None)
    t0, end = now.strftime("%Y-%m-%d"), (now + timedelta(days=30)).strftime("%Y-%m-%d")
    nowh = now.strftime("%Y-%m-%d %H:%M")
    out = {}
    for m in d.get("members") or []:
        out[f"member_{slug(m['name'])}.jpg"] = {"kind": "og_member", "ko": m.get("ko") or m["name"], "en": m["name"],
                                                "sub": SUB["ko"].format(n=len(m.get("fancams") or [])), "img": site_file(m.get("photo")), "go": GO["ko"]}
        # 나와 닮은 멤버 결과 공유 주소(/like/<slug>.html)의 미리보기
        out[f"like_{slug(m['name'])}.jpg"] = {"kind": "og_member", "kicker": "🪞 나와 닮은 A2O SOUL 멤버는", "ko": f"{m.get('ko') or m['name']}!", "en": m["name"],
                                              "sub": "질문 5개로 알아보는 나와 닮은 멤버", "img": site_file(m.get("photo")), "go": "나도 해 보기"}
    for lang in tp.LANGS:
        L, f = tp.T[lang], tp.tx(d, lang)
        evs = sorted([e for e in d.get("events") or [] if e.get("date") and t0 <= e["date"] <= end and e.get("type") != "총공"],
                     key=lambda e: (e["date"], e.get("time") or "99"))
        lines = [f"{int(e['date'][5:7])}.{int(e['date'][8:10])} {e.get('time') or ''}".strip() + "|" + f(e["title"]) for e in evs[:5]]
        out[f"{lang}_schedule.jpg"] = {"kind": "og_page", "kicker": "A2O SOUL", "title": L["s_h1"], "lines": ";".join(lines), "go": GO[lang]}
        vs = sorted([v for v in d.get("votes") or [] if (v.get("end") or "9") >= nowh and (v.get("start") or "") <= nowh], key=lambda v: v.get("end") or "9")
        lines = [(v.get("end") or "")[5:16].replace("-", ".") + "|" + f(v.get("title")) for v in vs[:5]]
        out[f"{lang}_vote.jpg"] = {"kind": "og_page", "kicker": "A2O SOUL", "title": L["v_h1"], "lines": ";".join(lines), "go": GO[lang]}
        songs = sorted({"superstar": "SUPERSTAR", "dancing-in-the-dark": "Dancing in the Dark"}.get(x.stem, x.stem)
                       for x in (R / "site" / "img" / "fanchants").glob("*.webp"))
        out[f"{lang}_fanchant.jpg"] = {"kind": "og_page", "kicker": "A2O SOUL", "title": L["f_h1"],
                                       "lines": ";".join(f"📣|{s}" for s in songs), "go": GO[lang]}
    tpl = hashlib.sha1(TPL.read_bytes()).hexdigest()[:10]
    return {k: (v, hashlib.sha1((tpl + json.dumps(v, sort_keys=True, ensure_ascii=False)).encode()).hexdigest()[:12]) for k, v in out.items()}


def todo():
    try:
        made = json.loads((OUT / "og.json").read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        made = {}
    return {k: v for k, v in jobs().items() if made.get(k) != v[1] or not (OUT / k).exists()}


def main():
    t = todo()
    if "--check" in sys.argv:
        print("1" if t else "0")
        return
    if not t:
        return
    OUT.mkdir(parents=True, exist_ok=True)
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1200, "height": 630})
        for name, (q, _) in t.items():
            pg.goto(TPL.as_uri() + "?" + urlencode(q))
            pg.wait_for_timeout(700)
            pg.screenshot(path=str(OUT / name), type="jpeg", quality=86)
        b.close()
    try:
        made = json.loads((OUT / "og.json").read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        made = {}
    made.update({k: v[1] for k, v in t.items()})
    (OUT / "og.json").write_text(json.dumps(made, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8")
    print(f"og images {len(t)}")


if __name__ == "__main__":
    main()
