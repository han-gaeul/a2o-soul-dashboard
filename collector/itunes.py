"""iTunes 전 세계 앨범·곡 차트 기록 → data/itunes.json (3시간마다)

kworb.net이 나라별 iTunes 차트를 모아 만드는 '전 세계 iTunes 앨범/곡 차트'(하루 한 번 집계)에서
A2O SOUL 앨범·곡의 전 세계 순위·등락·최고 순위·나라별 순위를 읽음 (index_full = 나라별 칸까지 있는 표).
처음엔 지난 날짜를 아카이브에서 채움(순위만). 앨범 커버는 iTunes 검색 API.
"""
import html as H
import json
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent.parent
PATH = ROOT / "data" / "itunes.json"
KST = timezone(timedelta(hours=9))
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36"}
PAGES = {"album": "https://kworb.net/aww/", "song": "https://kworb.net/ww/"}
ARTIST = re.compile(r"A2O SOUL", re.I)


def load():
    return json.loads(PATH.read_text()) if PATH.exists() else {"album": {}, "song": {}}


def save(d):
    PATH.write_text(json.dumps(d, ensure_ascii=False, indent=1, sort_keys=True) + "\n")


def _get(url):
    r = requests.get(url, headers=UA, timeout=25)
    r.raise_for_status()
    r.encoding = "utf-8"
    return r.text


def _txt(s):
    return H.unescape(re.sub(r"<[^>]+>", "", s)).strip()


def parse(page):
    """kworb 차트 표 → (차트 날짜 YYYY-MM-DD, [{title, pos, move, days, peak, cc:{나라: 순위}}]) — A2O SOUL 것만"""
    m = re.search(r"Chart - (\d{4})/(\d{2})/(\d{2})", page)
    day = f"{m[1]}-{m[2]}-{m[3]}" if m else None
    table = re.search(r"<table[^>]*>(.*?)</table>", page, re.S)
    if not table:
        return day, []
    trs = re.findall(r"<tr>(.*?)</tr>", table[1], re.S)
    head = [_txt(x) for x in re.findall(r"<th[^>]*>(.*?)</th>", trs[0], re.S)] if trs else []
    out = []
    for tr in trs[1:]:
        tds = [_txt(x) for x in re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S)]
        row = dict(zip(head, tds))
        name = row.get("Artist and Title") or ""
        if not ARTIST.search(name.split(" - ")[0]):
            continue
        title = name.split(" - ", 1)[1] if " - " in name else name
        cc = {h: int(v) for h, v in row.items() if re.fullmatch(r"[A-Z]{2}", h) and v.isdigit()}
        out.append({"title": title, "pos": int(row["Pos"]), "move": row.get("P+") or "", "days": int(row.get("Days") or 0) if (row.get("Days") or "").isdigit() else None,
                    "peak": int(row["Pk"]) if (row.get("Pk") or "").isdigit() else None, "cc": cc})
    return day, out


def short(title):
    """'SUPERSTAR - EP' → 'SUPERSTAR'"""
    return re.sub(r"\s*-\s*(EP|Single|The \d+\w* Mini Album)$", "", title, flags=re.I).strip()


def run():
    d = load()
    for kind, base in PAGES.items():
        try:
            day, rows = parse(_get(base + "index_full.html"))
        except Exception as e:  # noqa: BLE001
            print(f"[iTunes] {kind} 실패: {type(e).__name__}")
            continue
        if not day:
            continue
        box = d.setdefault(kind, {})
        for r in rows:
            it = box.setdefault(r["title"], {"days": {}})
            it["days"][day] = {k: r[k] for k in ("pos", "move", "days", "peak", "cc")}
        # 처음 한 번: 지난 2주는 아카이브에서 순위만 (나라별 칸 없음)
        if rows and not d.get(f"backfilled_{kind}"):
            for i in range(1, 15):
                dd = (datetime.strptime(day, "%Y-%m-%d") - timedelta(days=i)).strftime("%Y%m%d")
                try:
                    _, old = parse(_get(f"{base}archive/{dd}.html"))
                except Exception:  # noqa: BLE001
                    continue
                for r in old:
                    it = box.setdefault(r["title"], {"days": {}})
                    it["days"].setdefault(f"{dd[:4]}-{dd[4:6]}-{dd[6:]}", {k: r[k] for k in ("pos", "move", "days", "peak", "cc")})
            d[f"backfilled_{kind}"] = True
        print(f"[iTunes] {kind} {day}: " + (", ".join(f"{r['title']} #{r['pos']} ({r['move']})" for r in rows) or "차트 밖"))
    if not d.get("artwork"):  # 앨범 커버 (트윗 이미지용)
        try:
            r = requests.get("https://itunes.apple.com/search", params={"term": "A2O SOUL SUPERSTAR", "entity": "album", "limit": 5}, timeout=20).json()
            art = next((x["artworkUrl100"] for x in r.get("results") or [] if ARTIST.search(x.get("artistName") or "")), None)
            if art:
                d["artwork"] = art.replace("100x100bb", "600x600bb")
        except Exception:  # noqa: BLE001
            pass
    d["checked"] = datetime.now(KST).isoformat(timespec="minutes")
    save(d)


def entry(kind, title, day, d=None):
    """그 날짜 기록 + 전날 기록 + 그 전까지 최고 순위"""
    d = d or load()
    days = ((d.get(kind) or {}).get(title) or {}).get("days") or {}
    cur = days.get(day)
    prev_day = (datetime.strptime(day, "%Y-%m-%d") - timedelta(days=1)).strftime("%Y-%m-%d")
    before = [v["pos"] for k, v in days.items() if k < day]
    return cur, days.get(prev_day), (min(before) if before else None), days


def summary():
    """사이트용: 앨범·곡마다 최근 순위·등락·최고·차트인 일수·나라별 순위·최근 30일 추이"""
    d = load()
    out = []
    for kind in ("album", "song"):
        for title, v in (d.get(kind) or {}).items():
            days = v.get("days") or {}
            if not days:
                continue
            last = max(days)
            cur = days[last]
            hist = sorted(days.items())[-30:]
            out.append({"kind": kind, "title": short(title), "date": last, "pos": cur["pos"], "move": cur.get("move") or "",
                        "peak": min([cur.get("peak") or 999] + [x["pos"] for x in days.values()]), "days": cur.get("days"),
                        "cc": sorted((cur.get("cc") or {}).items(), key=lambda kv: kv[1]),
                        "trend": [[k, x["pos"]] for k, x in hist]})
    return {"checked": d.get("checked"), "items": sorted(out, key=lambda x: (x["date"] != max(i["date"] for i in out), x["pos"]))} if out else None


if __name__ == "__main__":
    run()
