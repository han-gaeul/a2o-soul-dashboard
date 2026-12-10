"""생일·MV 조회수 돌파 트윗 이미지 미리 만들기 → site/img/tw/ (make_tw_cards.js를 파이썬으로 — Actions에서 자동으로 다시 만들려고)
- 생일: bday_<영문이름>.jpg (멤버 15명, 지금 프로필 사진 = 최신 컨셉 포토)
- MV 조회수: views_<영상id>_<숫자>.jpg (다음 돌파 단계 10개, 멤버 사진 모음)
- cards.json에 프로필 사진·카드 템플릿(tw_card.html) 해시를 적어 두고, 둘 중 하나가 바뀌면 다시 만듦
사용: python tools/make_tw_cards.py [--check]   (Playwright) — update.yml Chart card 단계
"""
import hashlib
import json
import re
import sys
import unicodedata
from datetime import datetime
from pathlib import Path
from urllib.parse import urlencode

R = Path(__file__).resolve().parent.parent
OUT = R / "site" / "img" / "tw"
TPL = R / "tools" / "tw_card.html"
MS = [1e5, 5e5] + [x * 1e6 for x in range(1, 10)] + [x * 1e7 for x in range(1, 10)] + [(i + 1) * 1e8 for i in range(20)]


def site_file(rel):  # 한글 파일 이름 NFC/NFD 섞임 → 실제 파일
    if not rel:
        return ""
    d = R / "site" / Path(rel).parent
    want = unicodedata.normalize("NFC", Path(rel).name)
    f = next((x for x in d.iterdir() if unicodedata.normalize("NFC", x.name) == want), None) if d.exists() else None
    return f.as_uri() if f else ""


def kr(n):
    return f"{n / 1e8:g}억" if n >= 1e8 else f"{n / 1e4:g}만"


def en(n):
    return f"{n / 1e9:g}B" if n >= 1e9 else f"{n / 1e6:g}M" if n >= 1e6 else f"{n / 1e3:g}K"


def state():
    dash = json.loads((R / "data" / "dashboard.json").read_text(encoding="utf-8"))
    photos = {m["name"]: m.get("photo") for m in dash.get("members") or []}
    tpl = hashlib.sha1(TPL.read_bytes()).hexdigest()[:10]
    return dash, photos, tpl


def needed():
    _, photos, tpl = state()
    try:
        old = json.loads((OUT / "cards.json").read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        return True
    return old.get("photos") != photos or old.get("tpl") != tpl


def main():
    if "--check" in sys.argv:
        print("1" if needed() else "0")
        return
    dash, photos, tpl = state()
    from playwright.sync_api import sync_playwright
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1200, "height": 675})

        def shot(q, name):
            pg.goto(TPL.as_uri() + "?" + urlencode(q))
            pg.wait_for_timeout(900)
            pg.screenshot(path=str(OUT / name), type="jpeg", quality=88)

        for m in dash.get("members") or []:
            mm, dd = (m.get("birthday") or "-").split("-")[:2]
            shot({"kind": "bday", "ko": m.get("ko") or "", "en": m["name"], "tag": re.sub(r"[^A-Za-z0-9]", "", m["name"]),
                  "date": f"{mm}.{dd}", "img": site_file(m.get("photo"))}, f"bday_{m['name']}.jpg")
        imgs = "|".join(x for x in (site_file(m.get("photo")) for m in dash.get("members") or []) if x)
        for v in [x for x in dash.get("videos") or [] if x.get("category") == "mv"]:
            mt = re.search(r"'([^']+)'", v["title"])
            song = mt.group(1) if mt else v["title"]
            label = "INFINITE MV" if re.search("INFINITE", v["title"], re.I) else "Official MV"
            for n in [x for x in MS if x > (v.get("views") or 0)][:10]:
                shot({"kind": "views", "n": kr(n), "en": en(n), "song": song, "label": label, "imgs": imgs}, f"views_{v['id']}_{int(n)}.jpg")
        b.close()
    (OUT / "cards.json").write_text(json.dumps({"photos": photos, "tpl": tpl, "made": datetime.now().strftime("%Y-%m-%d")},
                                               ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("tw cards made")


if __name__ == "__main__":
    main()
