"""🏆 한터뮤직어워즈(HMA 2026) 신인상 공식 합산 순위 (HMA_RANK_V1 12/23).

awards.hanteo.com 투표 페이지가 읽는 공개 파일(10분마다 갱신)을 수집 때 한 번씩 받아 data/hma.json 에.
1차 = categories/2.json. 2차 번호는 열려야 알 수 있어서 12/31부터 이름("신인상 2차")으로 찾고, 찾은 번호는 저장해 둠.
받기 실패하면 전에 받은 값을 그대로 두고(기준 시각이 같이 나옴), 하루 넘게 묵으면 화면에서 뺌.
"""
import json
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path

import requests

CACHE = Path(__file__).resolve().parent.parent / "data" / "hma.json"
BASE = "https://resource.hanteo.io/vote/prod/HMA_2026/results/categories/{}.json"
PAGE = "https://awards.hanteo.com/2026/vote/"
ME = "A2O SOUL"
KST = timezone(timedelta(hours=9))
R2 = datetime(2026, 12, 31, 11, tzinfo=KST)
END = datetime(2027, 1, 15, 12, tzinfo=KST)
# 앱 투표 화면에 나온 영어 표기 (없는 팀은 한글 그대로)
EN = {"알파드라이브원": "ALPHA DRIVE ONE", "코이키즈": "KO1KEYZ", "위고식스": "WE GO-6", "롱샷": "LNGSHOT", "에반": "EVAN", "튜이드": "TUIDE"}


def _get(i):
    r = requests.get(BASE.format(i), timeout=15, headers={"User-Agent": "Mozilla/5.0 (a2osoul-tracker.com)"})
    r.raise_for_status()
    return r.json()


def parse(j, rnd):
    """공식 파일 → {round, as_of, rank, rate, rows: [바로 위, 우리, 바로 아래]}. 우리 팀이 없으면 None"""
    cs = sorted((c for c in j.get("candidates") or [] if c.get("rank") and c.get("score_rate") is not None), key=lambda c: c["rank"])
    k = next((n for n, c in enumerate(cs) if (c.get("artist_name") or c.get("candidate")) == ME), None)
    if k is None or not j.get("exposed", True) or not j.get("as_of"):
        return None
    rows = [{"rank": c["rank"], "name": c.get("artist_name") or c.get("candidate"), "en": EN.get(c.get("artist_name"), ""),
             "rate": round(c["score_rate"] * 100, 2), **({"me": True} if c is cs[k] else {})} for c in cs[max(0, k - 1):k + 2]]
    return {"round": rnd, "as_of": j["as_of"][:16].replace("T", " "), "rank": cs[k]["rank"], "rate": round(cs[k]["score_rate"] * 100, 2),
            "total": len(cs), "rows": rows, "url": PAGE}


def load(now=None):
    """화면에 쓸 값 (없으면 {}). GitHub Actions에서만 새로 받음"""
    now = now or datetime.now(KST)
    try:
        d = json.loads(CACHE.read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        d = {}
    if os.environ.get("GITHUB_ACTIONS") and now < END:
        try:
            got = None
            if now >= R2:
                if d.get("idx2"):
                    got = parse(_get(d["idx2"]), 2)
                else:
                    for i in range(1, 31):
                        try:
                            j = _get(i)
                        except Exception:  # noqa: BLE001
                            continue
                        if "신인상" in str(j.get("category")) and "2차" in str(j.get("category")):
                            d["idx2"], got = i, parse(j, 2)
                            break
            if not got and (now < R2 or not d.get("idx2")):
                got = parse(_get(2), 1)
            if got:
                d = {**({"idx2": d["idx2"]} if d.get("idx2") else {}), **got}
                CACHE.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
                print(f"[HMA] 신인상 {got['round']}차 합산 {got['rank']}위 {got['rate']}% ({got['as_of']})")
            else:
                print("[HMA] 신인상 순위에서 우리 팀을 못 찾음")
        except Exception as e:  # noqa: BLE001
            print(f"[HMA] 순위 받기 실패: {type(e).__name__}")
    if not d.get("as_of") or now - datetime.strptime(d["as_of"], "%Y-%m-%d %H:%M").replace(tzinfo=KST) > timedelta(hours=24):
        return {}
    return {k: v for k, v in d.items() if k != "idx2"}
