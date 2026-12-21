"""X(트위터) API v2 — 공식 계정 최근 게시물 읽기 (앱 전용 Bearer Token, 사용량 과금).

비용 줄이기: 사용자 ID는 한 번만 조회해 저장, 이후엔 since_id로 새 글만, 답글·리트윗 제외.
"""
import atexit
import os
import sys
import time
from collections import Counter

import requests

API = "https://api.x.com/2"
# 이번 실행의 X 사용량 (추정용): 읽은 글 수(글당 $0.005)·사용자 조회(건당 $0.01)·402(크레딧 부족) 여부
USAGE = {"reads": 0, "users": 0, "err402": 0, "ok": 0}  # ok: 성공한 호출 수 (글 0개여도 크레딧이 살아 있다는 표시)
# 응답에 딸려 온 것(이미지·영상 media, 사용자 users, 인용·원글 tweets) 수 — X가 이것도 '읽기'로 세는지 확인용 (워커엔 안 보냄)
INC = Counter()
# 어디서 읽었는지 (부른 파일:줄 · 계정/검색어 앞부분) → 읽은 글 수. 로그에만 찍음 (비용 줄일 곳 찾기용)
BY = Counter()
# 요청 수 (부른 곳별) — X 콘솔 'Read'가 우리가 센 글 수보다 훨씬 많아서, 요청 단위로 세는지 확인용
REQ = Counter()


def _where(tag):
    f = sys._getframe(1)
    while f and f.f_code.co_filename.endswith("xposts.py"):
        f = f.f_back
    at = f"{os.path.basename(f.f_code.co_filename)}:{f.f_lineno}" if f else "?"
    return f"{at} {tag or ''}".strip()


# X가 직접 센 날짜별 글 읽기 수 (콘솔 'Read'와 같은 값) — 비용 카드는 이걸 기준으로
DAILY = {}


def fetch_daily_usage(days=14):
    """GET /2/usage/tweets → {'YYYY-MM-DD': 읽은 글 수}. 글을 돌려주는 요청이 아니라 과금 대상 아님."""
    r = requests.get(f"{API}/usage/tweets", params={"days": days, "usage.fields": "daily_project_usage"}, timeout=30,
                     headers={"Authorization": f"Bearer {os.environ['X_BEARER_TOKEN']}"})
    r.raise_for_status()
    out = {}
    for u in ((r.json().get("data") or {}).get("daily_project_usage") or {}).get("usage") or []:
        d = str(u.get("date") or "")[:10]
        if d:
            out[d] = int(u.get("usage") or 0)
    DAILY.update(out)
    return out


def enabled():
    return bool(os.environ.get("X_BEARER_TOKEN"))


# X_CAP_V1 (12/21): 한 번 실행에서 읽는 글 수 한도 — 넘으면 그 실행의 X 읽기를 멈추고 관리자에게 알림
#   (12/18~21 포카 확인이 같은 글을 3시간마다 300~600개씩 다시 읽어 하루 $9 샌 일 재발 방지. 평소 한 번 실행은 수십 개)
RUN_CAP = int(os.environ.get("X_RUN_CAP") or 150)


class XCapReached(RuntimeError):
    pass


def _get(path, params=None, tag=None):
    if USAGE["reads"] >= RUN_CAP and not path.startswith("/users/by/"):
        USAGE["capped"] = USAGE.get("capped", 0) + 1
        raise XCapReached(f"X 읽기 한도({RUN_CAP}개) 넘음 — 이번 실행은 X 읽기 멈춤")
    r = requests.get(f"{API}{path}", params=params, timeout=30,
                     headers={"Authorization": f"Bearer {os.environ['X_BEARER_TOKEN']}"})
    if r.status_code == 402:
        USAGE["err402"] += 1
    r.raise_for_status()
    USAGE["ok"] += 1
    REQ[_where(tag or (params or {}).get("query", "")[:30]).split(" ")[0]] += 1
    j = r.json()
    if path.startswith("/users/by/"):
        USAGE["users"] += 1
    else:
        d = j.get("data")
        n = len(d) if isinstance(d, list) else (1 if d else 0)
        USAGE["reads"] += n
        BY[_where(tag or (params or {}).get("query", "")[:50])] += n
        for k, v in (j.get("includes") or {}).items():
            if isinstance(v, list):
                INC[k] += len(v)
    return j


@atexit.register
def _report():
    """실행이 끝나면 사용량을 워커에 보냄 (초안 페이지에서만 보임). 크레딧이 처음 바닥나면 관리자 기기에 푸시."""
    if not (USAGE["reads"] or USAGE["users"] or USAGE["err402"] or USAGE["ok"] or DAILY):
        return
    priv = os.environ.get("VAPID_PRIVATE_KEY")
    if not priv:
        return
    try:
        import webpush
        api = "https://push.a2osoul-tracker.com"
        r = requests.post(api + "/tweet/xstat", json={**USAGE, "inc": sum(INC.values()), "daily": DAILY}, timeout=15,
                          headers={"Authorization": f"Bearer {webpush._admin_token(priv)}"})
        r.raise_for_status()
        if USAGE.get("capped"):  # X_CAP_V1: 한도 넘음 → 어디서 많이 읽었는지 같이 알림
            top = " · ".join(f"{k.split(' ')[0]} {n}" for k, n in BY.most_common(2))
            webpush.alert_admin(api, priv, f"⚠️ X 한 번에 {USAGE['reads']}개 읽음 — 멈춤",
                                f"한도 {RUN_CAP}개를 넘어 이번 실행의 X 읽기를 멈췄어요. 많이 읽은 곳: {top}", tag="x-cap")
        if r.json().get("alert"):  # 오늘 처음 402 → 관리자에게 알림
            webpush.alert_admin(api, priv, "⚠️ X 크레딧 부족", "수집·자동 글이 멈췄어요 — console.x.com에서 충전해 주세요")
        print(f"[X] 사용량 기록: 글 {USAGE['reads']} · 사용자 조회 {USAGE['users']}" + (f" · 402 {USAGE['err402']}" if USAGE["err402"] else ""))
        print("[X] 딸려 온 것: " + " · ".join(f"{k} {v}" for k, v in sorted(INC.items())) if INC else "[X] 딸려 온 것: 없음")
        print("[X] 요청 수: " + " · ".join(f"{k} {v}" for k, v in REQ.most_common()) + f" (합 {sum(REQ.values())})")
        for k, n in BY.most_common():
            if n:
                print(f"[X] 읽음 {n:>4} · {k}")
    except Exception as e:  # noqa: BLE001
        print(f"[X] 사용량 기록 실패: {type(e).__name__} {e}")


def _full_text(t):
    """글 본문 + t.co → 실제 주소. 긴 글(note_tweet)은 링크 목록이 note_tweet.entities에 따로 있음 —
    예전엔 짧은 본문 쪽 링크만 바꿔서, 직캠 6개 묶음 글의 뒤쪽 링크(유튜브 ID)를 못 읽었음."""
    note = t.get("note_tweet") or {}
    text = note.get("text") or t.get("text") or ""
    for u in ((t.get("entities") or {}).get("urls") or []) + ((note.get("entities") or {}).get("urls") or []):
        if u.get("url") and u.get("expanded_url"):
            text = text.replace(u["url"], u["expanded_url"])
    return text


def user_id(username):
    return _get(f"/users/by/username/{username}")["data"]["id"]


def fetch_posts(uid, username, since_id=None, first_limit=20, exclude="replies,retweets"):
    """[{id, caption, timestamp, permalink}] (최신순). 처음엔 최근 first_limit개만, 이후엔 since_id 이후 새 글 전부."""
    params = {"exclude": exclude, "tweet.fields": "created_at,note_tweet,entities,attachments",
              "expansions": "attachments.media_keys", "media.fields": "type,url,preview_image_url"}
    if since_id:
        params.update(since_id=since_id, max_results=100)
    else:
        params["max_results"] = max(5, min(100, first_limit))
    out = []
    res = _get(f"/users/{uid}/tweets", params, tag=f"@{username}")
    media = {m["media_key"]: m for m in (res.get("includes") or {}).get("media", [])}
    for t in res.get("data", []):
        text = _full_text(t)
        imgs = [media[k].get("url") or media[k].get("preview_image_url")
                for k in (t.get("attachments") or {}).get("media_keys", []) if k in media and media[k].get("type") == "photo"]
        out.append({"id": f"x:{t['id']}", "tweet_id": t["id"], "caption": text, "timestamp": t.get("created_at"),
                    "permalink": f"https://x.com/{username}/status/{t['id']}", "images": [u for u in imgs if u]})
    return out


def fetch_photo_posts(uid, username, pages=5):
    """사진 모음용: 예전 글까지 넘겨 보며 사진이 있는 글만 [{id, caption, timestamp, permalink, images}] (최대 pages×100개 읽음)."""
    params = {"exclude": "replies,retweets", "max_results": 100, "tweet.fields": "created_at,note_tweet,attachments",
              "expansions": "attachments.media_keys", "media.fields": "type,url"}
    out, token = [], None
    for _ in range(pages):
        if token:
            params["pagination_token"] = token
        res = _get(f"/users/{uid}/tweets", params, tag=f"@{username} 사진")
        media = {m["media_key"]: m for m in (res.get("includes") or {}).get("media", [])}
        for t in res.get("data", []):
            imgs = [media[k]["url"] for k in (t.get("attachments") or {}).get("media_keys", [])
                    if k in media and media[k].get("type") == "photo" and media[k].get("url")]
            if imgs:
                text = (t.get("note_tweet") or {}).get("text") or t.get("text") or ""
                out.append({"id": f"x:{t['id']}", "caption": text[:400], "timestamp": t.get("created_at"),
                            "permalink": f"https://x.com/{username}/status/{t['id']}", "images": imgs[:20]})
        token = (res.get("meta") or {}).get("next_token")
        if not token:
            break
    return out


def tweet_images(ids):
    """글 id들 → {id: [사진 주소…]} (검색 결과에 사진이 일부만 들어간 예전 글 다시 채우기용, 100개씩)"""
    out = {}
    for i in range(0, len(ids), 100):
        res = _get("/tweets", {"ids": ",".join(ids[i:i + 100]), "expansions": "attachments.media_keys", "media.fields": "type,url"}, tag="사진 다시 받기")
        media = {m["media_key"]: m for m in (res.get("includes") or {}).get("media", [])}
        for t in res.get("data", []):
            out[t["id"]] = [media[k]["url"] for k in (t.get("attachments") or {}).get("media_keys", [])
                            if k in media and media[k].get("type") == "photo" and media[k].get("url")]
    return out


def users_exist(usernames):
    """핸들 목록 → {소문자 핸들: True/False} (없거나 정지된 계정은 False). 100개씩 한 번에."""
    out = {}
    names = [u for u in usernames if u]
    for i in range(0, len(names), 100):
        chunk = names[i:i + 100]
        res = _get("/users/by", {"usernames": ",".join(chunk)})
        found = {u["username"].lower() for u in res.get("data", [])}
        out.update({u.lower(): u.lower() in found for u in chunk})
    return out


def search_posts(query, since_id=None, max_results=50, pages=1, media=False):
    """최근 7일 검색 → [{id, tweet_id, caption, timestamp, permalink, author}] (최신순). since_id로 새 글만.
    pages: 결과가 많으면 다음 쪽까지 (쪽마다 max_results개 읽음 → 과금). media: 사진·영상 썸네일도 (images)."""
    params = {"query": query, "max_results": max(10, min(100, max_results)),
              "tweet.fields": "created_at,note_tweet,entities,author_id", "expansions": "author_id", "user.fields": "username,verified_type,name"}
    if media:
        params.update({"tweet.fields": params["tweet.fields"] + ",attachments",
                       "expansions": "author_id,attachments.media_keys", "media.fields": "type,url,preview_image_url"})
    # 최근 검색은 7일 안 글 ID만 since_id로 받음 — 더 오래된 ID면 400 (새 글이 한동안 없으면 생김) → 빼고 7일 전체 검색
    if since_id and time.time() - ((int(since_id) >> 22) + 1288834974657) / 1000 < 6.9 * 86400:
        params["since_id"] = since_id
    out = []
    for _ in range(max(1, pages)):
        res = _get("/tweets/search/recent", params)
        out += _search_page(res)
        token = (res.get("meta") or {}).get("next_token")
        if not token:
            break
        params["next_token"] = token
    return out


def _search_page(res):
    people = {u["id"]: u for u in (res.get("includes") or {}).get("users", [])}
    media = {m["media_key"]: m for m in (res.get("includes") or {}).get("media", [])}
    users = {k: u["username"] for k, u in people.items()}
    out = []
    for t in res.get("data", []):
        text = _full_text(t)
        name = users.get(t.get("author_id"), "i")
        out.append({"id": f"xv:{t['id']}", "tweet_id": t["id"], "caption": text, "timestamp": t.get("created_at"),
                    "permalink": f"https://x.com/{name}/status/{t['id']}", "author": name,
                    "verified_type": (people.get(t.get("author_id")) or {}).get("verified_type"),
                    "author_name": (people.get(t.get("author_id")) or {}).get("name"),
                    "images": [u for u in (media[k].get("url") or media[k].get("preview_image_url")
                                           for k in (t.get("attachments") or {}).get("media_keys", []) if k in media) if u][:20],  # X는 한 글에 사진 4장 넘게도 올라감
                    "video": any(media[k].get("type") in ("video", "animated_gif")
                                 for k in (t.get("attachments") or {}).get("media_keys", []) if k in media)})
    return out
