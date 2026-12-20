"""Spotify 곡별 하루 재생 트윗 이미지 → site/img/tw/spotify_<수집일>.jpg (1200x675, tools/tw_card.html ?kind=spotify)
- 크게 오른 날(collector/spotify.py highlight: 합계 +10%·곡 최고 기록·누적 500만 단위 돌파)만 만듦 → 그날 트윗에 붙음 (webpush spotify)
- 앨범 커버(data/itunes.json artwork) + 합계·증감 + 곡별 표
- 사흘치만 남기고 지움
사용: python tools/make_spotify_card.py [--check]   (Playwright) — update.yml에서 만들 게 있을 때만
"""
import json
import sys
from datetime import datetime, timedelta
from pathlib import Path
from urllib.parse import urlencode

R = Path(__file__).resolve().parent.parent
OUT = R / "site" / "img" / "tw"
sys.path.insert(0, str(R / "collector"))
import spotify  # noqa: E402


def main():
    h = spotify.highlight()
    OUT.mkdir(parents=True, exist_ok=True)
    cutoff = (datetime.now() - timedelta(days=3)).strftime("%Y-%m-%d")
    for f in OUT.glob("spotify_*.jpg"):  # 지난 카드 정리 (사흘)
        if (not h or f.name != h["card"]) and f.stem[-10:] < cutoff:
            f.unlink()
    todo = h and not (OUT / h["card"]).exists()
    if "--check" in sys.argv:
        print("1" if todo else "0")
        return
    if not todo:
        return
    it = R / "data" / "itunes.json"
    art = (json.loads(it.read_text(encoding="utf-8")).get("artwork") if it.exists() else "") or ""
    q = {"kind": "spotify", "date": h["label"], "art": art, "total": h["total"], "chg": h["chg"], "pct": f"{h['pct']:.2f}",
         **({"ms": ";".join(f"{s_}|{n_}" for s_, n_ in h["ms"])} if "ms" in h["reasons"] else {}),  # 누적 돌파 글: 돌파를 크게, 증감(빨간 −) 숨김
         "rows": ";".join(f"{r['song']}|{r['total']}|{r['daily']}|{r['chg']}|{r['pct']:.2f}" for r in h["rows"])}
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1200, "height": 675})
        pg.goto((R / "tools" / "tw_card.html").as_uri() + "?" + urlencode(q))
        pg.wait_for_timeout(1800)  # 앨범 커버
        pg.screenshot(path=str(OUT / h["card"]), type="jpeg", quality=90)
        print("spotify card", h["card"])
        b.close()


if __name__ == "__main__":
    main()
