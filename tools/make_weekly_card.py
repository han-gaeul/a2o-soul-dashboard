"""주간 요약 트윗 이미지 → site/img/tw/weekly_<일요일>.jpg (tools/tw_card.html ?kind=weekly) — 일요일 밤 트윗에 붙음 (webpush weekly)
사용: python tools/make_weekly_card.py [--check]   (Playwright) — update.yml Chart card 단계, 일요일 20시 이후만
"""
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlencode

R = Path(__file__).resolve().parent.parent
OUT = R / "site" / "img" / "tw"
sys.path.insert(0, str(R / "collector"))
import weekly  # noqa: E402

KST = timezone(timedelta(hours=9))
FLAG = {"TH": "🇹🇭", "ID": "🇮🇩", "HK": "🇭🇰", "PH": "🇵🇭", "JP": "🇯🇵", "TW": "🇹🇼", "US": "🇺🇸", "MY": "🇲🇾", "SG": "🇸🇬", "VN": "🇻🇳", "BR": "🇧🇷", "MX": "🇲🇽"}


def man(n):  # 853832 → 85.4만, 11210450 → 1,121만
    n = int(n or 0)
    if n >= 100_000_000:
        return f"{n / 100_000_000:.2f}".rstrip("0").rstrip(".") + "억"
    if n >= 1_000_000:
        return f"{n // 10000:,}만"
    if n >= 10000:
        return f"{n / 10000:.1f}".rstrip("0").rstrip(".") + "만"
    return f"{n:,}"


def tiles(w):
    t = []
    if w["mv_gain"]:
        t.append(("🎬", "MV 조회수", "+" + man(w["mv_gain"]), f"총 {man(w['mv_total'])}"))
    if w["sp_gain"]:
        t.append(("🎧", "Spotify 재생", "+" + man(w["sp_gain"]), f"5곡 누적 {man(w['sp_total'])}"))
    if w["ig_gain"]:
        t.append(("📸", "인스타 팔로워", "+" + man(w["ig_gain"]), "@a2o.soul"))
    if w["videos"]:
        t.append(("🎥", "새 영상", f"{w['videos']}개", f"직캠 {w['fancams']}개 포함" if w["fancams"] else ""))
    if w["wins"] or w["shows"]:
        t.append(("🏆" if w["wins"] else "📺", "음방", f"1위 {len(w['wins'])}번" if w["wins"] else f"{w['shows']}회 출연", f"출연 {w['shows']}회" if w["wins"] else ""))
    if w.get("hanteo"):
        t.append(("💿", "한터 일간", f"{w['hanteo']}위", "이번 주 최고"))
    if w["itunes"]:
        it = w["itunes"]
        cc = it["cc"][0] if it["cc"] else None
        t.append(("🌍", "iTunes 전 세계", f"#{it['pos']}", f"최고 · {FLAG.get(cc[0], cc[0])} #{cc[1]}" if cc else "이번 주 최고"))
    return t[:6]


def main():
    now = datetime.now(KST).replace(tzinfo=None)
    w = weekly.summary(today=now)
    due = now.weekday() == 6 and now.hour >= 20
    todo = due and not (OUT / w["card"]).exists() and len(tiles(w)) >= 3
    if "--check" in sys.argv:
        print("1" if todo else "0")
        return
    if not todo and "--force" not in sys.argv:
        return
    q = {"kind": "weekly", "label": w["label"], "tiles": ";".join("|".join(x) for x in tiles(w))}
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1200, "height": 675})
        pg.goto((R / "tools" / "tw_card.html").as_uri() + "?" + urlencode(q))
        pg.wait_for_timeout(1200)
        pg.screenshot(path=str(OUT / w["card"]), type="jpeg", quality=90)
        b.close()
    for f in OUT.glob("weekly_*.jpg"):  # 2주 넘은 카드 정리
        if f.stem[7:] < (now - timedelta(days=14)).strftime("%Y-%m-%d"):
            f.unlink()
    print("weekly card", w["card"])


if __name__ == "__main__":
    main()
