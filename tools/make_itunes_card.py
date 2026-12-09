"""iTunes 전 세계 차트 트윗 이미지 → site/img/tw/itunes_<album|song>_<제목>_<차트 날짜>.jpg (1200x675, tools/tw_card.html ?kind=itunes)
- 최신 차트 날짜에 A2O SOUL 앨범·곡이 있으면 그 날짜 카드를 만들어 둠 → 크게 오른 날 트윗에 붙음 (collector/webpush.py itunes)
- 앨범 커버(iTunes 검색 API) + 순위·등락 + 나라별 순위(국기)
- 사흘치만 남기고 지움
사용: python tools/make_itunes_card.py [--check]   (data/itunes.json, Playwright) — update.yml에서 만들 게 있을 때만
"""
import json
import re
import sys
from datetime import datetime, timedelta
from pathlib import Path
from urllib.parse import urlencode

R = Path(__file__).resolve().parent.parent
OUT = R / "site" / "img" / "tw"


def wanted():
    f = R / "data" / "itunes.json"
    d = json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}
    out = []
    for kind in ("album", "song"):
        for title, v in (d.get(kind) or {}).items():
            days = v.get("days") or {}
            if not days:
                continue
            day = max(days)
            cur = days[day]
            pday = (datetime.strptime(day, "%Y-%m-%d") - timedelta(days=1)).strftime("%Y-%m-%d")
            prev = days.get(pday)
            up = prev["pos"] - cur["pos"] if prev else None
            name = f"itunes_{kind}_{re.sub(r'[^A-Za-z0-9]+', '', title)[:24]}_{day}.jpg"
            q = {"kind": "itunes", "chart": "Album" if kind == "album" else "Song", "date": f"{int(day[5:7])}/{int(day[8:10])}",
                 "title": re.sub(r"\s*-\s*(EP|Single)$", "", title, flags=re.I), "pos": cur["pos"],
                 "mv": f"▲{up}" if up and up > 0 else "NEW" if prev is None else "",
                 "art": d.get("artwork") or "", "cc": ",".join(f"{c}:{n}" for c, n in sorted((cur.get("cc") or {}).items(), key=lambda kv: kv[1]))}
            out.append((name, q, day))
    return out


def main():
    items = wanted()
    keep = {n for n, _, day in items}
    OUT.mkdir(parents=True, exist_ok=True)
    cutoff = (datetime.now() - timedelta(days=3)).strftime("%Y-%m-%d")
    for f in OUT.glob("itunes_*.jpg"):  # 지난 카드 정리 (사흘)
        if f.name not in keep and f.stem[-10:] < cutoff:
            f.unlink()
    todo = [(n, q) for n, q, _ in items if not (OUT / n).exists()]
    if "--check" in sys.argv:
        print("1" if todo else "0")
        return
    if not todo:
        return
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1200, "height": 675})
        for name, q in todo:
            pg.goto((R / "tools" / "tw_card.html").as_uri() + "?" + urlencode(q))
            pg.wait_for_timeout(1800)  # 앨범 커버·국기 이미지
            pg.screenshot(path=str(OUT / name), type="jpeg", quality=90)
            print("itunes card", name)
        b.close()


if __name__ == "__main__":
    main()
