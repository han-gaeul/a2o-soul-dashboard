"""앨범 판매량 → data/sales.json
- 써클차트 주간 앨범 차트 (공식, 매주 목요일쯤 발표): 순위·판매량 (유통사 출고량 - 반품)
- 써클차트 주간 리테일 앨범 차트 (소매점 실제 판매량, Top 50): 순위·판매량
- 한터 초동 일차별 (@koreansales_twt 글의 DAY·TOTAL)
- 한터 차트 일간·주간 판매량 (hanteochart.com 공식 차트 API, 100위 안에 있을 때) — 초동 이후 판매량
"""
import json
import re
import time
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import requests

PATH = Path(__file__).resolve().parent.parent / "data" / "sales.json"
ALBUM = "SUPERSTAR"
ARTIST_RX = re.compile(r"A2O SOUL", re.I)
RELEASE = date(2026, 11, 9)
KST = timezone(timedelta(hours=9))


def load():
    return json.loads(PATH.read_text()) if PATH.exists() else {"album": ALBUM, "circle": {}, "hanteo": {}}


def save(d):
    PATH.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n")


def circle_week(year, week):
    """써클 주간 앨범 차트 — 버전(예: SUPERSTAR, SUPERSTAR (Nemo))이 따로 오르면 합침.
    차트가 아직 안 나왔으면 None, 나왔는데 100위 안에 없으면 out=True"""
    r = requests.post("https://circlechart.kr/data/api/chart/album", timeout=20,
                      data={"nationGbn": "T", "termGbn": "week", "hitYear": str(year), "targetTime": str(week), "yearTime": "3", "curUrl": "x"},
                      headers={"User-Agent": "Mozilla/5.0", "Referer": "https://circlechart.kr/page_chart/album.circle"})
    r.raise_for_status()
    rows = [x for x in (r.json().get("List") or {}).values() if isinstance(x, dict)]
    if not rows:
        return None
    hit = [x for x in rows if ARTIST_RX.search(x.get("ARTIST_NAME") or "") and ALBUM.lower() in (x.get("ALBUM_NAME") or "").lower()]
    if not hit:  # 100위 밖 — 써클은 100위 밖 판매량을 공개 안 함, 100위 판매량(=이보다 적게 팔림)만 남김
        cut = min(int(x.get("Album_CNT") or 0) for x in rows)
        return {"rank": None, "sales": 0, "out": True, "cut": cut, "v": 3}
    vers = [{"name": x.get("ALBUM_NAME"), "rank": int(x.get("SERVICE_RANKING") or 0), "sales": int(x.get("Album_CNT") or 0)} for x in hit]
    return {"rank": min(v["rank"] for v in vers), "sales": sum(v["sales"] for v in vers), "versions": vers, "v": 3}


def update_circle(d):
    """발매 주부터 지난주까지, 아직 없는(또는 예전 방식으로 저장된) 주만 물어봄"""
    today = datetime.now(KST).date()
    wk = RELEASE
    while wk <= today - timedelta(days=4):  # 써클 주간은 다음 주 목요일쯤 나옴
        y, w, _ = wk.isocalendar()
        key = f"{y}-{w:02d}"
        if (d["circle"].get(key) or {}).get("v") != 3:
            try:
                got = circle_week(y, w)
            except Exception as e:  # noqa: BLE001
                print(f"[판매량] 써클 {key} 실패: {str(e)[:100]}")
                break
            if got is None:
                break  # 아직 발표 전
            d["circle"][key] = got
            print(f"[판매량] 써클 {key}: {got}")
        wk += timedelta(days=7)


HT_DAY = re.compile(r"DAY\s*(\d+)\s*:\s*([\d,]+)", re.I)
HT_TOTAL = re.compile(r"TOTAL\s*:\s*([\d,]+)", re.I)


def update_hanteo(d, xposts):
    """@koreansales_twt '[HT] A2O SOUL ... <SUPERSTAR> DAY n: … TOTAL: …' 글 (가장 최신 값으로)"""
    h = d["hanteo"]
    try:
        posts = xposts.search_posts('from:koreansales_twt "A2O SOUL" HT', since_id=h.get("since_id"), max_results=10)
    except Exception as e:  # noqa: BLE001
        print(f"[판매량] 한터 글 검색 실패: {str(e)[:100]}")
        return
    if posts:
        h["since_id"] = max(posts, key=lambda p: int(p["tweet_id"]))["tweet_id"]
    for p in sorted(posts, key=lambda p: p.get("timestamp") or ""):
        c = p.get("caption") or ""
        if "[HT]" not in c or ALBUM.lower() not in c.lower():
            continue
        days = {int(a): int(b.replace(",", "")) for a, b in HT_DAY.findall(c)}
        tot = HT_TOTAL.search(c)
        if days:
            h.setdefault("days", {}).update({str(k): v for k, v in days.items()})
        if tot:
            h["total"] = int(tot.group(1).replace(",", ""))
            h["post"] = p.get("permalink")
            h["at"] = p.get("timestamp")
    print(f"[판매량] 한터: 일차 {len(h.get('days') or {})}개 · 누적 {h.get('total')}")


HT_TARGET = "912566026"  # 한터 SUPERSTAR 음반 번호 (차트 페이지 targetIdx)
HT_UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36"}


def update_hanteo_chart(d):
    """한터 공식 일간·주간·월간 차트 API에서 SUPERSTAR 판매량 — 관측 기록만 남김 (날짜는 resolve_hanteo가 정함)
    차트 페이지의 '집계 기준' 날짜는 API보다 한 발행 늦게 바뀔 때가 있어 날짜가 하루·한 주 밀려 저장되던 문제가 있었음 (2026-11)"""
    hc = d.setdefault("hanteo_chart", {})
    obs = hc.setdefault("obs", {"daily": [], "weekly": []})
    obs.setdefault("monthly", [])
    now = datetime.now(KST).isoformat(timespec="minutes")
    for term in ("daily", "weekly", "monthly"):  # monthly: 지난달 집계 (매달 초 발행)
        try:
            j = requests.get(f"https://www.hanteochart.com/api/chart-sales?type=album&term={term}&genre=basic", headers=HT_UA, timeout=20).json()
        except Exception as e:  # noqa: BLE001
            print(f"[판매량] 한터 {term} 실패: {type(e).__name__}")
            continue
        x = next((r for r in j.get("sales") or [] if str(r.get("targetIdx")) == HT_TARGET), None)
        if not x:
            print(f"[판매량] 한터 {term}: 100위 밖")
            continue
        row = {"rank": int(x["rank"]), "sales": int(x["salesVolume"])}
        last = obs[term][-1] if obs[term] else None
        if not last or (last["rank"], last["sales"]) != (row["rank"], row["sales"]):  # 같은 발행본이면 다시 안 적음
            obs[term].append({"at": now, **row})
            obs[term] = obs[term][-80:]
        print(f"[판매량] 한터 {term}: {row['sales']}장 {row['rank']}위")


def _monday(day):
    return day - timedelta(days=day.weekday())


def resolve_hanteo(hc):
    """관측(본 시각·순위·판매량) → 집계 날짜. 지난 발행본 페이지 순위(날짜가 주소에 있어 확실)와 순위가 맞는 날짜만 씀
    일간: 본 날의 하루·이틀 전 중 순위가 같은 날 (순위를 아직 모르면 보류)
    주간: 본 주의 지난주 (월요일 낮 12시 전에 본 건 지지난주일 수도 있어 순위로 확인)"""
    rk = hc.get("ranks") or {}
    rd, rw = rk.get("daily") or {}, rk.get("weekly") or {}
    obs = hc.get("obs") or {}
    daily, weekly = {}, {}
    for o in obs.get("daily") or []:
        t = datetime.fromisoformat(o["at"])
        cands = [(t.date() - timedelta(days=back)).isoformat() for back in (1, 2)]
        k = next((k for k in cands if rd.get(k) == o["rank"]), None)
        # 지난 발행본 순위 페이지를 아직 못 받은 날(한터 페이지 오류 등)은 낮 12시 이후 관측 = 어제 집계로 봄
        if k is None and t.hour >= 12 and cands[0] not in rd and cands[0] not in daily:
            k = cands[0]
        # 이틀 전 순위가 이미 확정돼 있고 관측 순위와 다르면(100위 밖 포함) 어제 집계 — 오전 관측이 다음 발행까지 보류되던 문제 (12/8: 12/7 69위)
        if k is None and cands[0] not in rd and cands[0] not in daily and cands[1] in rd and rd[cands[1]] != o["rank"]:
            k = cands[0]
        if k:
            daily[k] = {"rank": o["rank"], "sales": o["sales"]}
    for o in obs.get("weekly") or []:
        t = datetime.fromisoformat(o["at"])
        last = _monday(t.date()) - timedelta(days=7)
        cands = [last, last - timedelta(days=7)] if t.weekday() == 0 and t.hour < 12 else [last]
        put = lambda c: weekly.__setitem__(c.isoformat(), {"rank": o["rank"], "sales": o["sales"], "end": (c + timedelta(days=6)).isoformat()})
        rs = [rw.get("{}-W{:02d}".format(*c.isocalendar()[:2])) for c in cands]
        hit = next((c for c, r in zip(cands, rs) if r == o["rank"]), None)
        if hit:
            put(hit)
        else:
            # 순위가 안 맞으면: 순위 페이지를 아직 못 받은 주 중 앞선 관측이 안 차지한 주
            # (월요일 오전 관측: 지지난주는 순위가 달라 아니고 지난주는 아직 페이지가 없을 때 — 12/7 W49 2,529장 28위가 빠지던 문제)
            free = next((c for c, r in zip(cands, rs) if r is None and c.isoformat() not in weekly), None)
            if free:
                put(free)
    return {k: daily[k] for k in sorted(daily)}, {k: weekly[k] for k in sorted(weekly) if k >= _monday(RELEASE).isoformat()}


def resolve_hanteo_monthly(hc):
    """월간 관측 → 집계 달 (본 날의 지난달). 매달 1~2일은 지난달 차트가 아직 안 나왔을 수 있어 건너뜀
    단, 앞 관측과 값이 다르면 새 발행본 (관측은 값이 바뀔 때만 적힘) → 1~2일 관측도 씀
    (2027-01-01 12월 차트 17위 13,434장이 건너뛰어진 뒤 같은 값이라 다시 안 적혀 12월이 빠지던 문제)"""
    out = {}
    prev = None
    for o in (hc.get("obs") or {}).get("monthly") or []:
        t = datetime.fromisoformat(o["at"])
        stale = prev is None or (prev["rank"], prev["sales"]) == (o["rank"], o["sales"])
        prev = o
        if t.day < 3 and stale:
            continue
        m = (t.replace(day=1) - timedelta(days=1)).strftime("%Y-%m")
        if m >= RELEASE.strftime("%Y-%m"):
            out[m] = {"rank": o["rank"], "sales": o["sales"]}
    return {k: out[k] for k in sorted(out)}


HT_RANK = re.compile(r'"rank":(\d+),"rankDiff":-?\d+,"targetIdx":"' + HT_TARGET + '"')


def _ht_rank(path):
    """한터 공식 차트 지난 발행본 페이지 → SUPERSTAR 순위 (판매량은 최신 발행본만 공개라 순위만). 100위 밖 = 0
    가장 최근 발행본(또는 아직 안 나온 날)은 날짜 주소가 날짜 없는 최신 페이지로 넘겨짐 → None (다음 발행 뒤에 다시)"""
    # /ko/ 날짜 페이지는 한터 쪽 캐시가 꼬여 최신 페이지로 넘겨질 때가 많음(12/7: 일간 12/04·주간 W48) — 주소 끝에 값을 붙이면 캐시를 건너뛰고 제대로 열림
    r = requests.get(f"https://www.hanteochart.com/ko/charts/album/{path}?v={int(time.time() // 3600)}", headers=HT_UA, timeout=20, allow_redirects=False)
    if 300 <= r.status_code < 400:
        return None
    r.raise_for_status()
    m = HT_RANK.search(r.text.replace('\\"', '"'))
    return int(m.group(1)) if m else 0


def update_hanteo_ranks(d):
    """발매일부터 어제까지 일간 순위, 발매 주부터 지난주까지 주간 순위 — 없는 것만 한 번씩"""
    rk = d.setdefault("hanteo_chart", {}).setdefault("ranks", {"daily": {}, "weekly": {}})
    today = datetime.now(KST).date()
    day = RELEASE
    while day < today:
        k = day.isoformat()
        if k not in rk["daily"]:
            try:
                v = _ht_rank(f"daily/{k}")
                if v is None:  # 날짜 페이지가 없음(최신 발행본이거나 한터가 안 만든 날) — 건너뛰고 다음 수집 때 다시
                    print(f"[판매량] 한터 일간 {k}: 날짜 페이지 없음 (다음에 다시)")
                    day += timedelta(days=1)
                    continue
                rk["daily"][k] = v
                print(f"[판매량] 한터 일간 {k}: {rk['daily'][k] or '100위 밖'}")
            except Exception as e:  # noqa: BLE001
                print(f"[판매량] 한터 일간 {k} 실패: {type(e).__name__}")
                break
        day += timedelta(days=1)
    wk = RELEASE - timedelta(days=RELEASE.weekday())
    while wk + timedelta(days=6) < today:
        y, w, _ = wk.isocalendar()
        k = f"{y}-W{w:02d}"
        if k not in rk["weekly"]:
            try:
                v = _ht_rank(f"weekly/{k}")
                if v is None:  # 한터가 지난 주 페이지도 한동안 안 만들 때가 있음 (12/7: W48·W49 둘 다 없음)
                    print(f"[판매량] 한터 주간 {k}: 날짜 페이지 없음 (다음에 다시)")
                    wk += timedelta(days=7)
                    continue
                rk["weekly"][k] = v
                print(f"[판매량] 한터 주간 {k}: {rk['weekly'][k] or '100위 밖'}")
            except Exception as e:  # noqa: BLE001
                print(f"[판매량] 한터 주간 {k} 실패: {type(e).__name__}")
                break
        wk += timedelta(days=7)


def circle_retail_week(sunday):
    """써클 리테일 앨범 차트 (일~토, 주 시작 일요일 날짜로 조회). 아직 안 나왔으면 None, 50위 밖이면 out=True"""
    r = requests.post("https://circlechart.kr/data/api/chart/retail_list", timeout=20,
                      data={"termGbn": "week", "yyyymmdd": sunday.strftime("%Y%m%d")},
                      headers={"User-Agent": "Mozilla/5.0", "Referer": "https://circlechart.kr/page_chart/retail.circle"})
    r.raise_for_status()
    rows = [x for x in (r.json().get("List") or {}).values() if isinstance(x, dict)]
    if not rows:
        return None
    hit = [x for x in rows if ARTIST_RX.search(x.get("Artist") or "") and ALBUM.lower() in (x.get("Album") or "").lower()]
    if not hit:
        return {"rank": None, "sales": 0, "out": True, "cut": min(int(x.get("rowSum") or 0) for x in rows)}
    vers = [{"name": x.get("Album"), "rank": int(x.get("RankOrder") or 0), "sales": int(x.get("rowSum") or 0)} for x in hit]
    return {"rank": min(v["rank"] for v in vers), "sales": sum(v["sales"] for v in vers), "versions": vers}


def update_retail(d):
    """발매 주(일요일 시작)부터, 끝난 주 중 아직 없는 주만"""
    today = datetime.now(KST).date()
    sun = RELEASE - timedelta(days=(RELEASE.weekday() + 1) % 7)
    rt = d.setdefault("retail", {})
    while sun + timedelta(days=6) < today:
        key = sun.isoformat()
        # 써클 리테일은 발표 뒤 몇 주 동안 숫자가 고쳐질 때가 있어(11/22 주 50위 컷 852 → 840) 끝난 지 4주 안 된 주는 다시 확인
        if key not in rt or (today - sun).days < 35:
            try:
                got = circle_retail_week(sun)
            except Exception as e:  # noqa: BLE001
                print(f"[판매량] 써클 리테일 {key} 실패: {str(e)[:100]}")
                break
            if got is None:
                break  # 아직 발표 전
            if rt.get(key) != got:
                print(f"[판매량] 써클 리테일 {key}: {got}")
            rt[key] = got
        sun += timedelta(days=7)


def run(xposts=None):
    d = load()
    update_circle(d)
    update_retail(d)
    update_hanteo_ranks(d)
    update_hanteo_chart(d)
    if xposts is not None and xposts.enabled():
        update_hanteo(d, xposts)
    d["checked"] = datetime.now(KST).isoformat(timespec="minutes")
    save(d)


def summary():
    """사이트 차트 칸: 한터 초동·일차별, 써클 주간"""
    d = load()
    h = d.get("hanteo") or {}
    days = sorted(((int(k), v) for k, v in (h.get("days") or {}).items()))
    weeks = [{"week": k, **v} for k, v in sorted((d.get("circle") or {}).items()) if v and (v.get("sales") or v.get("out"))]
    hc = d.get("hanteo_chart") or {}
    first_end = (RELEASE + timedelta(days=6)).isoformat()
    hd_, hw_ = resolve_hanteo(hc)
    ht_days = [{"date": k, **v} for k, v in hd_.items() if k > first_end]  # 초동 이후 일간
    ht_weeks = [{"start": k, **v} for k, v in hw_.items() if k > RELEASE.isoformat()]  # 초동 주 다음부터
    if not days and not weeks and not ht_weeks:
        return None
    first = sum(v for k, v in days if k <= 7) if len([k for k, _ in days if k <= 7]) == 7 else None
    rk = hc.get("ranks") or {}
    y, w, _ = RELEASE.isocalendar()
    wk1 = f"{y}-W{w:02d}"

    def day_row(k, v):
        iso = (RELEASE + timedelta(days=k - 1)).isoformat()
        return {"day": k, "date": iso, "n": v, "rank": (rk.get("daily") or {}).get(iso) or None}
    return {"album": d.get("album") or ALBUM, "release": RELEASE.isoformat(),
            "hanteo": {"days": [day_row(k, v) for k, v in days],
                       "total": h.get("total"), "first_week": first, "post": h.get("post"),
                       "week_rank": (rk.get("weekly") or {}).get(wk1) or None,
                       "week_url": f"https://www.hanteochart.com/ko/charts/album/weekly/{wk1}"},
            "circle": weeks, "retail": [{"start": k, **v} for k, v in sorted((d.get("retail") or {}).items())],
            "hanteo_daily": ht_days, "hanteo_weekly": ht_weeks,
            "hanteo_monthly": [{"month": k, **v} for k, v in resolve_hanteo_monthly(hc).items()]}


def hanteo_monthly_highlight():
    """한터 월간 앨범 차트 — 지난달 차트가 발행된 달(그달 안)에 한 번 트윗 (100위 안일 때)"""
    hm = resolve_hanteo_monthly(load().get("hanteo_chart") or {})
    if not hm:
        return None
    k = max(hm)
    v = hm[k]
    if (datetime.now(KST).replace(day=1) - timedelta(days=1)).strftime("%Y-%m") != k or not v.get("rank"):
        return None
    return {"term": "monthly", "date": k, "rank": v["rank"], "sales": v.get("sales") or 0, "album": load().get("album") or ALBUM,
            "card": f"hanteo_m_{k}.jpg"}


HANTEO_TOP = 15  # HANTEO_TOP_V1 (12/22): 한터 일간·주간 앨범 이 순위 안이면 트윗 (일간은 30위였는데 22위까지 올라가서 좁힘)


def hanteo_weekly_highlight():
    """한터 주간 앨범 차트 — 월요일에 나온 지난주 순위가 HANTEO_TOP위 안이면 한 번 트윗 (발표한 그 주 목요일까지)
    12/14~20(6위)은 직접 올려서 12/21 주부터"""
    d = load()
    _, hw_ = resolve_hanteo(d.get("hanteo_chart") or {})
    if not hw_:
        return None
    k = max(hw_)
    v = hw_[k]
    end = datetime.strptime(v["end"], "%Y-%m-%d").date()
    if k < "2026-12-21" or not v.get("rank") or v["rank"] > HANTEO_TOP or not 1 <= (datetime.now(KST).date() - end).days <= 4:
        return None
    prev = hw_.get((datetime.strptime(k, "%Y-%m-%d") - timedelta(days=7)).strftime("%Y-%m-%d")) or {}
    return {"term": "weekly", "date": k, "end": v["end"], "rank": v["rank"], "prev": prev.get("rank") or 0, "sales": v.get("sales") or 0,
            "album": d.get("album") or ALBUM, "card": f"hanteo_w_{k}.jpg"}


def hanteo_highlight():
    """한터 일간 앨범 차트 — 크게 오른 날만 트윗 (HANTEO_TOP위 안 또는 하루 500장 이상, 초동 주 이후). 아니면 None"""
    d = load()
    hd_, _ = resolve_hanteo(d.get("hanteo_chart") or {})
    first_end = (RELEASE + timedelta(days=6)).isoformat()
    ks = [k for k in sorted(hd_) if k > first_end and hd_[k].get("rank")]
    if not ks:
        return None
    k = ks[-1]
    v = hd_[k]
    if not (v["rank"] <= HANTEO_TOP or (v.get("sales") or 0) >= 500):
        return None
    return {"term": "daily", "date": k, "rank": v["rank"], "sales": v.get("sales") or 0, "album": d.get("album") or ALBUM, "card": f"hanteo_{k}.jpg"}


CIRCLE_TOP = 10  # 써클 주간 앨범 이 순위 안이면 공지


def circle_highlight():
    """써클 주간 앨범 차트 → 카드·트윗 한 번 (발표 주 안에만): 누적이 10만 단위를 새로 넘었거나, 그 주 순위가 CIRCLE_TOP위 안
    써클 주는 일요일~토요일 (ISO 주 번호의 월요일 하루 전부터), 매주 목요일쯤 발표"""
    c = load().get("circle") or {}
    ks = [k for k in sorted(c) if c[k] and c[k].get("sales")]
    if not ks:
        return None
    last = ks[-1]
    cum = sum(c[k]["sales"] for k in ks)
    prev = cum - c[last]["sales"]
    rank = c[last].get("rank")
    milestone = prev // 100_000 != cum // 100_000
    top = bool(rank) and rank <= CIRCLE_TOP
    if not (milestone or top):
        return None
    y, w = map(int, last.split("-"))
    mon = date.fromisocalendar(y, w, 1)
    if (datetime.now(KST).date() - mon).days > 13:  # 그 주 월요일부터 2주 안 (발표는 다음 주 목요일쯤)
        return None
    sun = mon - timedelta(days=1)
    return {"week": last, "from": sun.isoformat(), "to": (sun + timedelta(days=6)).isoformat(), "cum": cum, "man": cum // 10_000,
            "milestone": milestone, "week_sales": c[last]["sales"], "rank": rank, "album": load().get("album") or ALBUM, "card": f"circle_{last}.jpg"}
