"""투표 마감 임박 트윗 이미지 → site/img/tw/vote_<키>.jpg (1200x675, tools/tw_card.html ?kind=vote)
- 진행 중인 투표마다 미리 만들어 둠 (트윗은 마감 3시간 전) → 링크 없이 이미지로 올려 X 비용 절약($0.20 → $0.015)
- 끝난 투표 카드는 지움
사용: python tools/make_vote_cards.py   (data/dashboard.json 필요, Playwright) — update.yml에서 새 투표가 있을 때만 실행
"""
import json
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlencode

R = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(R / "collector"))
from webpush import vote_card_name  # noqa: E402

KST = timezone(timedelta(hours=9))
OUT = R / "site" / "img" / "tw"
WD = "월화수목금토일"


def wanted(dash, now):
    out = {}
    for v in dash.get("votes") or []:
        end = datetime.strptime(v["end"], "%Y-%m-%d %H:%M").replace(tzinfo=KST)
        if end <= now:
            continue
        post = end - timedelta(hours=3)  # 트윗 올라가는 때 기준으로 오늘/내일
        day = "오늘" if post.date() == end.date() else "내일"
        out[vote_card_name(v)] = {"kind": "vote", "day": day, "time": v["end"][11:], "date": f"{end:%m.%d} ({WD[end.weekday()]})",
                                  "show": v.get("show") or "", "title": v.get("title") or "", "app": v.get("app") or ""}
    return out


def main():
    dash = json.loads((R / "data" / "dashboard.json").read_text(encoding="utf-8"))
    want = wanted(dash, datetime.now(KST))
    OUT.mkdir(parents=True, exist_ok=True)
    for f in OUT.glob("vote_*.jpg"):  # 끝난 투표 카드 정리
        if f.name not in want:
            f.unlink()
    todo = {k: q for k, q in want.items() if not (OUT / k).exists()}
    if "--check" in sys.argv:  # 만들 게 있으면 1
        print("1" if todo else "0")
        return
    if not todo:
        return
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1200, "height": 675})
        for name, q in todo.items():
            pg.goto((R / "tools" / "tw_card.html").as_uri() + "?" + urlencode(q))
            pg.wait_for_timeout(1200)
            pg.screenshot(path=str(OUT / name), type="jpeg", quality=88)
            print("vote card", name, q["title"][:30])
        b.close()


if __name__ == "__main__":
    main()
