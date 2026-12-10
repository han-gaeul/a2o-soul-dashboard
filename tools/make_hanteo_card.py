"""한터 일간 앨범 차트 트윗 이미지 → site/img/tw/hanteo_<날짜>.jpg (tools/tw_card.html ?kind=hanteo)
- 일간: 크게 오른 날만 (sales.hanteo_highlight: 30위 안 또는 하루 500장 이상) / 월간: 지난달 차트 발행 뒤 한 번 (hanteo_m_YYYY-MM.jpg) → 트윗에 붙음 (webpush hanteo)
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


def wanted():
    """만들 카드: 일간(30위 안·500장 이상, 이틀 안) + 월간(지난달 차트, 이번 달 안)"""
    out = []
    h = sales.hanteo_highlight()
    if h and (datetime.now().date() - datetime.strptime(h["date"], "%Y-%m-%d").date()).days <= 2:
        out.append(h)
    m = sales.hanteo_monthly_highlight()
    if m:
        out.append(m)
    return [x for x in out if not (OUT / x["card"]).exists()]


def main():
    todo = wanted()
    if "--check" in sys.argv:
        print("1" if todo else "0")
        return
    for f in OUT.glob("hanteo_*.jpg"):  # 사흘 넘은 일간 카드 정리 (월간은 40일)
        if f.stem.startswith("hanteo_m_"):
            if f.stem[9:] < (datetime.now() - timedelta(days=70)).strftime("%Y-%m"):
                f.unlink()
        elif f.stem[7:] < (datetime.now() - timedelta(days=3)).strftime("%Y-%m-%d"):
            f.unlink()
    if not todo:
        return
    it = R / "data" / "itunes.json"
    art = (json.loads(it.read_text(encoding="utf-8")).get("artwork") if it.exists() else "") or ""
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1200, "height": 675})
        for h in todo:
            d_ = h["date"]
            q = {"kind": "hanteo", "term": h["term"], "date": f"{int(d_[5:7])}월" if h["term"] == "monthly" else f"{int(d_[5:7])}/{int(d_[8:10])}",
                 "title": h["album"], "rank": h["rank"], "sales": h["sales"], "art": art}
            pg.goto((R / "tools" / "tw_card.html").as_uri() + "?" + urlencode(q))
            pg.wait_for_timeout(1800)
            pg.screenshot(path=str(OUT / h["card"]), type="jpeg", quality=90)
            print("hanteo card", h["card"])
        b.close()


if __name__ == "__main__":
    main()
