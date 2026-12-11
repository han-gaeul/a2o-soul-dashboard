"""🗳 사이트에서 받은 '빠진 투표 제보' 중 운영자가 트윗 페이지에서 ✅한 것 → 투표 목록에 넣음.

Actions(VAPID_PRIVATE_KEY 있음)에선 Worker /vote/approved 에서 받아 data/vote_tips.json 에 저장,
로컬 빌드에선 저장된 파일만 읽음.
"""
import json
import os
from pathlib import Path

import requests
import yaml

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "data" / "vote_tips.json"


def load():
    priv = os.environ.get("VAPID_PRIVATE_KEY")
    if priv:
        try:
            from webpush import _admin_token
            api = ((yaml.safe_load((ROOT / "targets.yml").read_text(encoding="utf-8")) or {}).get("push") or {}).get("api") or ""
            r = requests.get(api.rstrip("/") + "/vote/approved", headers={"Authorization": f"Bearer {_admin_token(priv)}"}, timeout=20)
            if r.ok:
                items = r.json().get("items") or []
                CACHE.write_text(json.dumps(items, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
                return items
            print(f"[투표 제보] 받기 실패 {r.status_code}")
        except Exception as e:  # noqa: BLE001
            print(f"[투표 제보] 받기 실패 {type(e).__name__}")
    try:
        return json.loads(CACHE.read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        return []


def as_votes(existing):
    """votes.yml 형식으로 (같은 링크가 이미 있으면 뺌)"""
    have = {str(v.get("url") or "") for v in existing}
    out = []
    for t in load():
        if not t.get("end") or t.get("url") in have:
            continue
        # 시작을 모르면 제보한 날 0시부터 (진행 중으로 보이게)
        from datetime import datetime, timedelta, timezone
        start = t.get("start") or (datetime.fromtimestamp((t.get("at") or 0) / 1000, timezone(timedelta(hours=9))).strftime("%Y-%m-%d 00:00") if t.get("at") else t["end"])
        v = {"app": t.get("app") or "", "title": t.get("title") or "", "start": min(start, t["end"]), "end": t["end"],
             "url": t.get("url"), "tip": True}
        if t.get("note"):
            v["note"] = t["note"]
        if t.get("credit"):
            v["credit"] = t["credit"]
        out.append(v)
    if out:
        print(f"[투표 제보] 확인된 제보 {len(out)}개 추가")
    return out
