"""배포가 끝난 뒤 관리자 알림 보내기 (webpush.alert_later가 적어 둔 것). update.yml 배포 다음 단계."""
import json
import os
import time
from pathlib import Path

import webpush

f = Path(os.environ.get("RUNNER_TEMP") or ".") / "admin_alerts.jsonl"
priv = os.environ.get("VAPID_PRIVATE_KEY")
if f.exists() and priv:
    time.sleep(10)  # 새 파일이 모든 곳에 퍼질 시간
    for line in f.read_text(encoding="utf-8").splitlines():
        a = json.loads(line)
        try:
            webpush.alert_admin(a.pop("api"), priv, a.pop("title"), a.pop("body"), **a)
            print("[알림] 배포 뒤 관리자 알림 보냄")
        except Exception as e:  # noqa: BLE001
            print(f"[알림] 배포 뒤 관리자 알림 실패: {type(e).__name__}")
    f.unlink()
