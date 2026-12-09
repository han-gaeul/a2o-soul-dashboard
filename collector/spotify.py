"""Spotify 아티스트 페이지의 '인기' 곡 누적 재생 수 → data/spotify.json (하루 한 번, GitHub Actions에서)

Spotify 공개 API엔 재생 수가 없어서, 로그인 없이 보이는 웹 플레이어 아티스트 페이지를 브라우저로 열어 읽음.
하루 재생 수 = 오늘 누적 − 어제 누적 (build에서 계산)
"""
import json
import re
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

ARTIST = "1sqWFSwBcJ6eunJRrCsmYb"  # A2O SOUL
PATH = Path(__file__).resolve().parent.parent / "data" / "spotify.json"


def read_counts():
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(locale="ko-KR")
        pg.goto(f"https://open.spotify.com/artist/{ARTIST}", wait_until="domcontentloaded", timeout=60000)
        pg.wait_for_selector('[data-testid="tracklist-row"]', timeout=45000)
        pg.wait_for_timeout(2500)
        rows = pg.eval_on_selector_all('[data-testid="tracklist-row"]', "rs => rs.map(r => r.innerText)")
        b.close()
    out = {}
    for r in rows:
        parts = [x.strip() for x in r.split("\n") if x.strip()]
        nums = [x for x in parts if re.fullmatch(r"\d{1,3}(,\d{3})+|\d{4,}", x)]
        if len(parts) >= 2 and nums:
            out[parts[1]] = int(nums[0].replace(",", ""))
    return out


def main():
    data = json.loads(PATH.read_text()) if PATH.exists() else {"artist": ARTIST, "days": {}}
    counts = read_counts()
    if not counts:
        sys.exit("[Spotify] 재생 수를 못 읽었어요 (페이지 구조 바뀜?)")
    day = datetime.now(timezone(timedelta(hours=9))).strftime("%Y-%m-%d")
    prev = [d for d in sorted(data["days"]) if d < day]
    if prev and data["days"][prev[-1]] == counts:  # 아직 Spotify 숫자가 안 바뀜 → 오늘 칸을 만들지 않음 (하루 재생 0으로 보이는 것 방지)
        print(f"[Spotify] 아직 갱신 전 ({prev[-1]}와 같음) — 기록 안 함")
        return
    data["days"][day] = counts
    data["days"] = dict(sorted(data["days"].items())[-120:])
    PATH.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n")
    print(f"[Spotify] {day}: " + " · ".join(f"{k} {v:,}" for k, v in counts.items()))


if __name__ == "__main__":
    main()


def daily(days, day):
    """수집일 day의 곡별 하루 재생 수 (전날 수집과 이어져 있을 때만, 아니면 None)."""
    ks = sorted(days)
    if day not in ks or ks.index(day) == 0:
        return None
    p = ks[ks.index(day) - 1]
    if (datetime.strptime(day, "%Y-%m-%d") - datetime.strptime(p, "%Y-%m-%d")).days != 1:
        return None
    return {s: days[day][s] - days[p][s] for s in days[day] if s in days[p]}


MILESTONE = 5_000_000  # 누적 돌파 단위


def highlight(data=None):
    """최신 수집일이 '크게 오른 날'이면 카드·트윗에 쓸 내용, 아니면 None.
    기준: 곡 합계 하루 재생 +10% 이상 · 곡 하루 재생 최고 기록(일주일 넘게 쌓인 기록 대비) · 누적 500만 단위 돌파.
    Spotify 숫자는 이틀 늦게 반영 → 표시 날짜(sdate)는 수집일 −2일."""
    if data is None:
        data = json.loads(PATH.read_text()) if PATH.exists() else {}
    days = data.get("days") or {}
    if len(days) < 3:
        return None
    ks = sorted(days)
    day = ks[-1]
    cur, prev = daily(days, day), daily(days, ks[-2])
    if not cur or not prev:
        return None
    tot, ptot = sum(cur.values()), sum(prev.get(s, 0) for s in cur)
    pct = (tot - ptot) / ptot * 100 if ptot else 0
    hist = [daily(days, k) for k in ks[:-1]]
    hist = [h for h in hist if h]
    best = []
    if len(hist) >= 7:
        for s, v in cur.items():
            before = [h[s] for h in hist if s in h]
            if before and v > max(before):
                best.append(s)
    ms = []
    pk = ks[-2]
    for s, n in days[day].items():
        if s in days[pk] and days[pk][s] // MILESTONE < n // MILESTONE:
            ms.append((s, n // MILESTONE * MILESTONE))
    reasons = (["ms"] if ms else []) + (["best"] if best else []) + (["rise"] if pct >= 10 else [])
    if not reasons:
        return None
    sd = datetime.strptime(day, "%Y-%m-%d") - timedelta(days=2)
    rows = []
    for s, v in cur.items():
        pv = prev.get(s)
        rows.append({"song": s, "total": days[day][s], "daily": v, "chg": v - pv if pv else 0,
                     "pct": round((v - pv) / pv * 100, 2) if pv else 0.0})
    top = max(rows, key=lambda r: r["pct"])
    return {"day": day, "sdate": sd.strftime("%Y-%m-%d"), "label": sd.strftime("%b ") + str(sd.day), "total": tot, "chg": tot - ptot,
            "pct": round(pct, 2), "rows": rows, "reasons": reasons, "best": best, "ms": ms, "top": top["song"], "top_pct": top["pct"],
            "card": f"spotify_{day}.jpg"}
