"""SOUL Tracker 앱(tracker-app/) 푸시 — 아이폰은 APNs, 안드로이드는 FCM(HTTP v1)으로 직접 보냄.

웹 푸시 구독과 같은 목록(Worker /subs)에 {native: {p: "ios"|"android", t: 기기 토큰}}으로 섞여 옴.
필요한 GitHub Secrets (없으면 그 플랫폼은 건너뜀):
  APNS_KEY_P8   Apple 푸시 인증 키(.p8 파일 내용)   APNS_KEY_ID  그 키의 Key ID   APPLE_TEAM_ID  팀 ID
  FCM_SERVICE_ACCOUNT   Firebase 서비스 계정 JSON (프로젝트 설정 → 서비스 계정 → 새 비공개 키)
"""
import base64
import json
import os
import time

import requests

BUNDLE = "com.a2osoultracker.tracker"
_cache = {}


def _b64u(b):
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def _jwt(header, claims, key, alg):
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import ec, padding
    from cryptography.hazmat.primitives.asymmetric.utils import decode_dss_signature
    msg = f"{_b64u(json.dumps(header).encode())}.{_b64u(json.dumps(claims).encode())}".encode()
    pk = serialization.load_pem_private_key(key.encode(), password=None)
    if alg == "ES256":
        r, s = decode_dss_signature(pk.sign(msg, ec.ECDSA(hashes.SHA256())))
        sig = r.to_bytes(32, "big") + s.to_bytes(32, "big")
    else:
        sig = pk.sign(msg, padding.PKCS1v15(), hashes.SHA256())
    return msg.decode() + "." + _b64u(sig)


def _apns_token():
    key, kid, team = os.environ.get("APNS_KEY_P8"), os.environ.get("APNS_KEY_ID"), os.environ.get("APPLE_TEAM_ID")
    if not (key and kid and team):
        return None
    c = _cache.get("apns")
    if c and c[1] > time.time():
        return c[0]
    tok = _jwt({"alg": "ES256", "kid": kid}, {"iss": team, "iat": int(time.time())}, key, "ES256")
    _cache["apns"] = (tok, time.time() + 40 * 60)  # 애플은 20~60분마다 새로
    return tok


def _fcm_token():
    raw = os.environ.get("FCM_SERVICE_ACCOUNT")
    if not raw:
        return None, None
    c = _cache.get("fcm")
    if c and c[2] > time.time():
        return c[0], c[1]
    sa = json.loads(raw)
    now = int(time.time())
    assertion = _jwt({"alg": "RS256", "typ": "JWT"}, {"iss": sa["client_email"], "scope": "https://www.googleapis.com/auth/firebase.messaging",
                                                      "aud": "https://oauth2.googleapis.com/token", "iat": now, "exp": now + 3600}, sa["private_key"], "RS256")
    r = requests.post("https://oauth2.googleapis.com/token", data={"grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer", "assertion": assertion}, timeout=20)
    r.raise_for_status()
    _cache["fcm"] = (r.json()["access_token"], sa["project_id"], time.time() + 50 * 60)
    return _cache["fcm"][0], _cache["fcm"][1]


_h2 = None


def _apns_client():
    global _h2
    if _h2 is None:
        import httpx  # APNs는 HTTP/2만 받음
        _h2 = httpx.Client(http2=True, timeout=15)
    return _h2


def send(native, msg, ttl=3 * 3600):
    """native={p, t}, msg={title, body, url, tag} → 'ok' | 'gone'(토큰 만료·삭제) | 'skip'(키 없음) | 'fail'"""
    p, t = native.get("p"), native.get("t")
    try:
        if p == "ios":
            tok = _apns_token()
            if not tok:
                return "skip"
            payload = {"aps": {"alert": {"title": msg["title"], "body": msg.get("body") or ""}, "sound": "default",
                               "thread-id": (msg.get("tag") or "")[:60]}, "url": msg.get("url") or ""}
            r = _apns_client().post(f"https://api.push.apple.com/3/device/{t}", content=json.dumps(payload, ensure_ascii=False).encode(),
                                    headers={"authorization": f"bearer {tok}", "apns-topic": BUNDLE, "apns-push-type": "alert",
                                             "apns-priority": "10", "apns-expiration": str(int(time.time()) + ttl)})
            if r.status_code == 200:
                return "ok"
            reason = (r.json() if r.content else {}).get("reason", "")
            if r.status_code == 410 or reason in ("BadDeviceToken", "Unregistered", "DeviceTokenNotForTopic"):
                return "gone"
            print(f"[앱 푸시] APNs {r.status_code} {reason}")
            return "fail"
        if p == "android":
            tok, proj = _fcm_token()
            if not tok:
                return "skip"
            tag = (msg.get("tag") or "")[:60]
            body = {"message": {"token": t, "notification": {"title": msg["title"], "body": msg.get("body") or ""},
                                "data": {"url": msg.get("url") or ""},
                                "android": {"ttl": f"{ttl}s", "notification": {"tag": tag} if tag else {}}}}
            r = requests.post(f"https://fcm.googleapis.com/v1/projects/{proj}/messages:send", json=body, timeout=15,
                              headers={"Authorization": f"Bearer {tok}"})
            if r.status_code == 200:
                return "ok"
            err = json.dumps(r.json() if r.content else {})
            if r.status_code == 404 or "UNREGISTERED" in err:
                return "gone"
            print(f"[앱 푸시] FCM {r.status_code} {err[:120]}")
            return "fail"
    except Exception as e:  # noqa: BLE001
        print(f"[앱 푸시] 실패: {type(e).__name__}")
        return "fail"
    return "skip"
