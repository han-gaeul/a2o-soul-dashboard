"""어제 음원 차트 시간대별 순위 트윗 이미지 → site/img/tw/chart_<YYYY-MM-DD>.jpg (1200x675, tools/tw_card.html ?kind=chart)
- 자정 넘어 첫 수집 때 어제 것을 만들어 둠 → 오전 9시 차트 요약 글에 붙음 (collector/webpush.py chart_day)
- 그날 가장 높은 순위의 곡·차트 하나만 (트윗 이미지는 한 장)
- 지난 카드는 이틀치만 남기고 지움
사용: python tools/make_chart_card.py [--check]   (data/kcharts.json 필요, Playwright) — update.yml에서 만들 게 있을 때만 실행
"""
import json
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlencode

R = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(R / "collector"))
from webpush import chart_best, chart_card_name  # noqa: E402

KST = timezone(timedelta(hours=9))
OUT = R / "site" / "img" / "tw"


def wanted(now):
    yd = (now - timedelta(days=1)).strftime("%Y-%m-%d")
    f = R / "data" / "kcharts.json"
    hist = (json.loads(f.read_text(encoding="utf-8")).get("ranks") or {}) if f.exists() else {}
    best = chart_best(hist, yd)
    if not best:
        return yd, None
    # 가장 높은 순위 (같으면 진입 시간이 긴 쪽, 그다음 멜론 먼저)
    chart, (song, r, hrs, prev) = min(((c, it[0]) for c, it in best.items()),
                                       key=lambda x: (x[1][1], -len(x[1][2]), "멜론" not in x[0]))
    by = hist[chart][song]
    h = ",".join(f"{int(k[11:13])}:{v}" for k, v in sorted(by.items()) if k[:10] == yd)
    q = {"kind": "chart", "date": f"{int(yd[5:7])}/{int(yd[8:10])}", "chart": chart, "song": song, "best": r, "h": h}
    if prev is not None:
        q["prev"] = prev
    return yd, q


def main():
    now = datetime.now(KST)
    yd, q = wanted(now)
    name = chart_card_name(yd)
    keep = {name, chart_card_name((now - timedelta(days=2)).strftime("%Y-%m-%d"))}
    OUT.mkdir(parents=True, exist_ok=True)
    for f in OUT.glob("chart_*.jpg"):  # 지난 카드 정리
        if f.name not in keep:
            f.unlink()
    todo = q and not (OUT / name).exists()
    if "--check" in sys.argv:  # 만들 게 있으면 1
        print("1" if todo else "0")
        return
    if not todo:
        return
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1200, "height": 675})
        pg.goto((R / "tools" / "tw_card.html").as_uri() + "?" + urlencode(q))
        pg.wait_for_timeout(1200)
        pg.screenshot(path=str(OUT / name), type="jpeg", quality=90)
        b.close()
    print("chart card", name, q["chart"], q["song"], q["best"])


if __name__ == "__main__":
    main()
