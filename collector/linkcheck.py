"""사이트 데이터(YAML)에 걸린 외부 링크 점검 → data/links.json (주 1회, GitHub Actions linkcheck.yml)

- 유튜브: oEmbed로 확인 (삭제·비공개면 404). 무료, 정확.
- X·인스타·스레드·틱톡: 로그인 없이 보면 지워진 글도 정상처럼 응답해서 확인 불가 → 건너뜀.
- 나머지: 응답 코드. 404·410 = 깨짐, 5xx·접속 실패 = 접속 안 됨(두 번 시도, 2주 연속일 때만 알림 — 해외 IP 막는 국내 사이트 때문). 403·429 등 봇 차단은 판단 보류(정상 취급).
결과는 collect.py write_health가 '수집 점검' 이슈에 '깨진 링크'로 넣음. 지난주에 없던 깨진 링크가 생기면 관리자 기기로 푸시.
"""
import json
import os
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import quote, urlparse

import requests

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "links.json"
FILES = ["info.yml", "schedule.yml", "votes.yml", "members.yml", "support.yml", "howto.yml", "targets.yml", "guide.yml", "charts.yml"]
SKIP = ("x.com", "twitter.com", "instagram.com", "threads.net", "threads.com", "tiktok.com")
YT = ("youtube.com", "youtu.be", "m.youtube.com", "music.youtube.com")
URL = re.compile(r"https?://[^\s\"'<>,}\]]+")
UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
      "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8"}
KST = timezone(timedelta(hours=9))


def host(u):
    h = (urlparse(u).hostname or "").lower()
    return h[4:] if h.startswith("www.") else h


def collect():
    """{url: [(파일, 줄), ...]} — 주석(# 뒤)에 있는 예시 주소는 뺌."""
    found = {}
    for name in FILES:
        p = ROOT / name
        if not p.exists():
            continue
        for i, line in enumerate(p.read_text("utf-8").splitlines(), 1):
            if line.lstrip().startswith("#"):
                continue
            for m in URL.finditer(line):
                if re.search(r"(^|\s)#", line[:m.start()]):  # 줄 끝 주석 안
                    continue
                u = m.group(0).rstrip(".)")
                if "..." in u or not host(u):
                    continue
                found.setdefault(u, []).append((name, i))
    return found


def check(u):
    """(상태, 설명) — 상태: ok / broken / down / skip"""
    h = host(u)
    if any(h == s or h.endswith("." + s) for s in SKIP):
        return "skip", "X·인스타 등은 확인 불가"
    for attempt in range(2):
        try:
            if any(h == s or h.endswith("." + s) for s in YT) and re.search(r"youtu\.be/|watch\?|/shorts/|/live/[\w-]{6}", u):  # 영상만 (채널 주소는 일반 확인)
                r = requests.get("https://www.youtube.com/oembed?format=json&url=" + quote(u, safe=""), headers=UA, timeout=20)
                if r.status_code in (400, 404):
                    return "broken", "영상 삭제·비공개"
                if r.status_code in (200, 401, 403):  # 401·403 = 퍼가기만 막힘(영상은 있음)
                    return "ok", ""
            else:
                r = requests.get(u, headers=UA, timeout=20, allow_redirects=True, stream=True)
                r.close()
                if r.status_code in (404, 410):
                    return "broken", f"HTTP {r.status_code}"
                if r.status_code < 500:
                    return "ok", ""
            why = f"HTTP {r.status_code}"
        except requests.RequestException as e:
            why = type(e).__name__
        if attempt == 0:
            time.sleep(5)
    return "down", why


def main():
    found = collect()
    with ThreadPoolExecutor(8) as ex:
        res = dict(zip(found, ex.map(check, found)))
    rows = {"broken": [], "down": []}
    for u, (st, why) in res.items():
        if st in rows:
            rows[st].append({"url": u, "why": why, "where": [f"{f}:{n}" for f, n in found[u]]})
    for k in rows:
        rows[k].sort(key=lambda x: x["where"][0])
    prev = json.loads(OUT.read_text("utf-8")) if OUT.exists() else {}
    # 접속 실패는 해외(Actions) IP를 막는 국내 사이트일 수 있어서, 2주 연속일 때만 이슈·알림에 올림
    streak = {x["url"]: x.get("weeks", 1) for x in prev.get("down") or []}
    for x in rows["down"]:
        x["weeks"] = streak.get(x["url"], 0) + 1
    out = {"checked": datetime.now(KST).strftime("%Y-%m-%d %H:%M"), "total": len(found),
           "skipped": sum(1 for st, _ in res.values() if st == "skip"), **rows}
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", "utf-8")
    print(f"[링크] {len(found)}개 중 깨짐 {len(rows['broken'])} · 접속 안 됨 {len(rows['down'])} · 건너뜀 {out['skipped']}")

    old = {x["url"] for x in prev.get("broken") or []} | {x["url"] for x in prev.get("down") or [] if x.get("weeks", 1) >= 2}
    new = [x for x in rows["broken"] + [d for d in rows["down"] if d["weeks"] >= 2] if x["url"] not in old]
    priv = os.environ.get("VAPID_PRIVATE_KEY")
    if new and priv:
        sys.path.insert(0, str(Path(__file__).resolve().parent))
        import yaml
        import webpush
        api = ((yaml.safe_load((ROOT / "targets.yml").read_text("utf-8")) or {}).get("push") or {}).get("api")
        if api:
            webpush.alert_admin(api, priv, f"🔗 깨진 링크 {len(new)}개", "\n".join(f"· {x['where'][0]} {x['why']}" for x in new[:3]),
                                tag="linkcheck", url="https://github.com/han-gaeul/a2o-soul-dashboard/issues?q=is%3Aopen+%EC%88%98%EC%A7%91+%EC%A0%90%EA%B2%80")


if __name__ == "__main__":
    main()
