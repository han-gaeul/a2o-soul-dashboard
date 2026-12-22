"""한터 일간 앨범 차트 트윗 이미지 → site/img/tw/hanteo_<날짜>.jpg (tools/tw_card.html ?kind=hanteo)
- 일간: 크게 오른 날만 (sales.hanteo_highlight: HANTEO_TOP위 안 또는 하루 500장 이상) / 주간: HANTEO_TOP위 안 (hanteo_w_월요일.jpg) / 월간: 지난달 차트 발행 뒤 한 번 (hanteo_m_YYYY-MM.jpg) / 써클 누적 10만 단위 돌파(circle_YYYY-WW.jpg) → 트윗에 붙음 (webpush hanteo·circle)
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
    """만들 카드: 일간(HANTEO_TOP위 안·500장 이상, 이틀 안) + 주간 + 월간(지난달 차트, 이번 달 안)"""
    out = []
    h = sales.hanteo_highlight()
    if h and (datetime.now().date() - datetime.strptime(h["date"], "%Y-%m-%d").date()).days <= 2:
        out.append(h)
    w = sales.hanteo_weekly_highlight()
    if w:
        out.append(w)
    m = sales.hanteo_monthly_highlight()
    if m:
        out.append(m)
    c = sales.circle_highlight()  # 써클 주간 10위 안 또는 누적 10만 단위 돌파
    if c:
        out.append({**c, "term": "circle"})
    return [x for x in out if not (OUT / x["card"]).exists()]


def main():
    todo = wanted()
    if "--check" in sys.argv:
        print("1" if todo else "0")
        return
    for f in OUT.glob("circle_*.jpg"):  # 써클 카드는 3주 지나면 정리
        if f.stem[7:] < (datetime.now() - timedelta(days=21)).strftime("%G-%V"):
            f.unlink()
    for f in OUT.glob("hanteo_*.jpg"):  # 사흘 넘은 일간 카드 정리 (월간은 40일)
        if f.stem.startswith("hanteo_m_"):
            if f.stem[9:] < (datetime.now() - timedelta(days=70)).strftime("%Y-%m"):
                f.unlink()
        elif f.stem.startswith("hanteo_w_"):  # 주간은 3주
            if f.stem[9:] < (datetime.now() - timedelta(days=21)).strftime("%Y-%m-%d"):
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
            if h["term"] == "circle":
                f_, t_ = h["from"], h["to"]
                q = {"kind": "circle", "mode": "ms" if h.get("milestone", True) else "rank", "man": h["man"], "cum": h["cum"], "ws": h["week_sales"], "rank": h.get("rank") or "", "title": h["album"], "art": art,
                     "wk": f"{int(f_[5:7])}/{int(f_[8:10])}~{int(t_[5:7])}/{int(t_[8:10])}"}
                pg.goto((R / "tools" / "tw_card.html").as_uri() + "?" + urlencode(q))
                pg.wait_for_timeout(1800)
                pg.screenshot(path=str(OUT / h["card"]), type="jpeg", quality=90)
                print("circle card", h["card"])
                continue
            d_ = h["date"]
            md = lambda s: f"{int(s[5:7])}/{int(s[8:10])}"
            q = {"kind": "hanteo", "term": h["term"], "date": f"{int(d_[5:7])}월" if h["term"] == "monthly" else f"{md(d_)}~{md(h['end'])}" if h["term"] == "weekly" else md(d_),
                 "title": h["album"], "rank": h["rank"], "sales": h["sales"], "art": art}
            pg.goto((R / "tools" / "tw_card.html").as_uri() + "?" + urlencode(q))
            pg.wait_for_timeout(1800)
            pg.screenshot(path=str(OUT / h["card"]), type="jpeg", quality=90)
            print("hanteo card", h["card"])
        b.close()


if __name__ == "__main__":
    main()
