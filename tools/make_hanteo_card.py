"""한터 일간 앨범 차트 트윗 이미지 → site/img/tw/hanteo_<날짜>.jpg (tools/tw_card.html ?kind=hanteo)
- 크게 오른 날만 (collector/sales.py hanteo_highlight: 30위 안 또는 하루 500장 이상) → 그날 트윗에 붙음 (webpush hanteo)
사용: python tools/make_hanteo_card.py [--check]   (Playwright) — update.yml Chart card 단계
"""
import json
import sys
from datetime import datetime, timedelta
from pathlib import Path
from urllib.parse import urlencode

R = Path(__file__).resolve().parent.parent
OUT = R / "site" / "img" / "tw"
sys.path.insert(0, str(R / "collector"))
import sales  # noqa: E402


def main():
    h = sales.hanteo_highlight()
    fresh = h and (datetime.now().date() - datetime.strptime(h["date"], "%Y-%m-%d").date()).days <= 2
    todo = fresh and not (OUT / h["card"]).exists()
    if "--check" in sys.argv:
        print("1" if todo else "0")
        return
    for f in OUT.glob("hanteo_*.jpg"):  # 사흘 넘은 카드 정리
        if f.stem[7:] < (datetime.now() - timedelta(days=3)).strftime("%Y-%m-%d"):
            f.unlink()
    if not todo:
        return
    it = R / "data" / "itunes.json"
    art = (json.loads(it.read_text(encoding="utf-8")).get("artwork") if it.exists() else "") or ""
    q = {"kind": "hanteo", "date": f"{int(h['date'][5:7])}/{int(h['date'][8:10])}", "title": h["album"], "rank": h["rank"], "sales": h["sales"], "art": art}
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1200, "height": 675})
        pg.goto((R / "tools" / "tw_card.html").as_uri() + "?" + urlencode(q))
        pg.wait_for_timeout(1800)
        pg.screenshot(path=str(OUT / h["card"]), type="jpeg", quality=90)
        b.close()
    print("hanteo card", h["card"])


if __name__ == "__main__":
    main()
