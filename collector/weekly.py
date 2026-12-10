"""주간 요약 (일요일 밤 트윗 카드) — 이번 주(월~일) MV 조회수·Spotify 재생·인스타 팔로워 증가, 새 영상 수, 음방 출연·1위, iTunes 최고 순위.
tools/make_weekly_card.py(카드) · webpush.py(트윗)에서 같이 씀."""
import json
from datetime import datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def _at(series, day):
    """day 이전(포함) 가장 가까운 값"""
    ks = [k for k in sorted(series) if k <= day]
    return series[ks[-1]] if ks else None


def _gain(series, a, b):  # a 전날 → b 사이 증가
    x, y = _at(series, a), _at(series, b)
    return (y - x) if x is not None and y is not None else None


def kst_day(iso):
    if not iso:
        return ""
    return (datetime.fromisoformat(iso.replace("Z", "+00:00")) + timedelta(hours=9)).strftime("%Y-%m-%d")


def summary(dash=None, today=None):
    if dash is None:
        dash = json.loads((ROOT / "data" / "dashboard.json").read_text(encoding="utf-8"))
    today = today or datetime.now()
    mon = today - timedelta(days=today.weekday())
    a = (mon - timedelta(days=1)).strftime("%Y-%m-%d")  # 지난주 일요일 값 기준
    b = today.strftime("%Y-%m-%d")
    w0 = mon.strftime("%Y-%m-%d")
    mv_gain = sum(g for m in dash.get("mvs") or [] if (g := _gain(dict(m.get("points") or []), a, b)))
    mv_total = sum((m.get("views") or 0) for m in dash.get("mvs") or [])
    sp = json.loads((ROOT / "data" / "spotify.json").read_text()).get("days", {}) if (ROOT / "data" / "spotify.json").exists() else {}
    tot = {k: sum(v.values()) for k, v in sp.items()}
    sp_gain = _gain(tot, a, b)
    sp_total = _at(tot, b)
    try:
        hist = json.loads((ROOT / "data" / "history.json").read_text())
        ig_gain = _gain(hist.get("ig:a2o.soul", {}).get("followers", {}), a, b)
    except Exception:  # noqa: BLE001
        ig_gain = None
    evs = [e for e in dash.get("events") or [] if w0 <= (e.get("date") or "") <= b]
    shows = len([e for e in evs if e.get("type") == "음방"])
    wins = [e["title"] for e in evs if e.get("type") == "1위"]
    vids = [v for v in dash.get("videos") or [] if w0 <= kst_day(v.get("published_at")) <= b]
    fancams = len([v for v in vids if v.get("category") == "fancam"])
    try:  # 한터 일간 앨범 차트 이번 주 최고 순위
        import sales
        hd_, _ = sales.resolve_hanteo(sales.load().get("hanteo_chart") or {})
        ht = min((v["rank"] for k, v in hd_.items() if w0 <= k <= b and v.get("rank")), default=None)
    except Exception:  # noqa: BLE001
        ht = None
    it = None
    for x in (dash.get("itunes") or {}).get("items") or []:
        tr = [p for d_, p in x.get("trend") or [] if w0 <= d_ <= b]
        if tr:
            it = {"pos": min(tr), "title": x["title"], "kind": x["kind"], "cc": sorted(x.get("cc") or [], key=lambda c: c[1])[:1]}
    return {"from": w0, "to": b, "label": f"{mon.month}/{mon.day} ~ {today.month}/{today.day}", "mv_gain": mv_gain, "mv_total": mv_total,
            "sp_gain": sp_gain, "sp_total": sp_total, "ig_gain": ig_gain, "shows": shows, "wins": wins, "videos": len(vids), "fancams": fancams, "itunes": it, "hanteo": ht,
            "card": f"weekly_{b}.jpg"}


if __name__ == "__main__":
    print(json.dumps(summary(), ensure_ascii=False, indent=1))
