#!/usr/bin/env python
"""A2O SOUL 지표 수집 + 대시보드 데이터 생성.

  python collector/collect.py           # 수집 → 알림 → data/dashboard.json 생성 (YOUTUBE_API_KEY 필요)
  python collector/collect.py --build   # 수집 없이 dashboard.json만 다시 생성 (yml 수정 반영)

data/registry.json  발견한 영상·채널 메타데이터
data/history.json   {키: {지표: {KST 날짜: 값}}} — 날짜별 마지막 값
data/dashboard.json 사이트가 읽는 집계 결과
"""
import argparse
import json
import math
import os
import re
from urllib.parse import quote
import urllib.parse
import unicodedata
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import requests
import yaml

sys.path.insert(0, str(Path(__file__).resolve().parent))
import announce  # noqa: E402
import hma  # noqa: E402
import translate  # noqa: E402
import instagram  # noqa: E402
import notify  # noqa: E402
import rules  # noqa: E402
import xposts  # noqa: E402
import youtube  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
KST = timezone(timedelta(hours=9))

CATEGORIES = {"mv": "MV", "fancam": "직캠", "content": "콘텐츠"}
GROUP_PATTERN = r"A2O ?SOUL|A20 ?SOUL|에이투오 ?소울"
# 데뷔 전 연습생 유닛(LTB·HTB)과 세계관(SOULITE) — 소속사 채널(filter: soul)에서만 사용
PREDEBUT_PATTERN = r"\bLTB\b|\bHTB\b|SOULITE"
FANCAM_PATTERN = re.compile(r"직캠|fan ?cam|fan ?pick ?cam|페이스캠|face ?cam|focus|세로캠|vertical", re.I)  # 페이스캠·FAN PICK CAM도 멤버 개인 영상
NEW_VIDEO_ALERT_HOURS = 72


# ---------- 설정 ----------

def read_yml(name):
    p = ROOT / name
    return (yaml.safe_load(p.read_text("utf-8")) or {}) if p.exists() else {}


def load_config():
    cfg = read_yml("targets.yml")
    cfg["channels"] = cfg.get("channels") or []
    cfg["instagram"] = cfg.get("instagram") or []
    IG_MEDIA_NAMES.clear()
    cfg["instagram_media"] = [{"username": str(v["username"]).lstrip("@"), "name": str(v.get("name") or v["username"])}
                              for v in (cfg.get("instagram_media") or []) if isinstance(v, dict) and v.get("username")]
    IG_MEDIA_NAMES.update({v["username"]: v["name"] for v in cfg["instagram_media"]})
    cfg["x"] = [str(u).lstrip("@") for u in (cfg.get("x") or [])]
    cfg["x_fans"] = [str(u).lstrip("@") for u in (cfg.get("x_fans") or [])]
    cfg["x_stream"] = [str(u).lstrip("@") for u in (cfg.get("x_stream") or [])]
    cfg["x_vendors"] = [{"handle": str(v["handle"]).lstrip("@"), "name": str(v.get("name") or v["handle"])}
                        for v in (cfg.get("x_vendors") or []) if isinstance(v, dict) and v.get("handle")]
    cfg["x_vote_accounts"] = [str(u).lstrip("@") for u in (cfg.get("x_vote_accounts") or [])]
    cfg["x_show_accounts"] = [str(u).lstrip("@") for u in (cfg.get("x_show_accounts") or [])]
    cfg["x_media"] = [{"handle": str(v["handle"]).lstrip("@"), "name": str(v.get("name") or v["handle"])}
                      for v in (cfg.get("x_media") or []) if isinstance(v, dict) and v.get("handle")]
    cfg["videos"] = cfg.get("videos") or []
    cfg["debut_date"] = str(cfg.get("debut_date") or "")
    # MV로 인정하는 채널 (mv: true). 그 밖의 채널에 올라온 MV는 콘텐츠로
    cfg["mv_channels"] = {c["id"] for c in cfg["channels"] if c.get("mv") and c.get("id")}

    members_yml = read_yml("members.yml")
    cfg["group_links"] = members_yml.get("group_links") or []
    cfg["group_posts"] = members_yml.get("group_posts") or []
    members = members_yml.get("members") or []
    cfg["members"] = members
    names = {m["name"] for m in members}
    # 멤버 이름 → 정규식 (영문은 대소문자 무시, 한글은 앞뒤에 다른 한글이 없을 때만)
    cfg["member_patterns"] = {m["name"]: member_pattern(m) for m in members}

    for v in cfg["videos"]:
        if v.get("member"):
            v["member"] = str(v["member"]).upper()
            if v["member"] not in names:
                sys.exit(f"targets.yml: 알 수 없는 멤버 {v['member']} (영상 {v['id']})")
        if v.get("category") and v["category"] not in CATEGORIES:
            sys.exit(f"targets.yml: category는 mv/fancam/content 중 하나 (영상 {v['id']})")

    events = read_yml("schedule.yml").get("events") or []
    for e in events:
        e["date"] = str(e.get("date", ""))
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", e["date"]) or not e.get("title"):
            sys.exit(f"schedule.yml: date(YYYY-MM-DD)와 title이 필요해요: {e}")
        if e.get("time") is not None:
            e["time"] = str(e["time"])
    cfg["events"] = events
    collabs = read_yml("schedule.yml").get("collabs") or []
    for c in collabs:
        c["date"] = str(c.get("date", ""))
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", c["date"]) or not c.get("title"):
            sys.exit(f"schedule.yml collabs: date(YYYY-MM-DD)와 title이 필요해요: {c}")
    cfg["collabs"] = [{k: str(c[k]) for k in ("date", "time", "title", "with", "host", "url", "note") if c.get(k) is not None} for c in collabs]

    cfg["series"] = [(str(x["name"]), re.compile(str(x["pattern"]), re.I)) for x in cfg.get("series") or []]
    load_fan_files(cfg)
    return cfg


def _dt(value, what):
    """'YYYY-MM-DD HH:MM' 또는 'YYYY-MM-DD' → 정규화 문자열."""
    v = str(value or "").strip()
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}( \d{2}:\d{2})?", v):
        sys.exit(f"{what}: 날짜는 'YYYY-MM-DD' 또는 'YYYY-MM-DD HH:MM' 형식이어야 해요: {value!r}")
    return v


def load_fan_files(cfg):
    """응원 탭(votes/charts/support)과 입덕 가이드(guide) 설정."""
    votes = read_yml("votes.yml")
    cfg["votes"] = []
    for v in votes.get("votes") or []:
        cfg["votes"].append({**v, "start": _dt(v.get("start") or v.get("end"), "votes.yml start"),
                             "end": _dt(v.get("end"), "votes.yml end")})
    import vote_tips  # 사이트 '빠진 투표 제보' 중 운영자가 확인한 것
    for v in vote_tips.as_votes(votes.get("votes") or []):
        try:
            cfg["votes"].append({**v, "start": _dt(v["start"], "vote tip start"), "end": _dt(v["end"], "vote tip end")})
        except (Exception, SystemExit):  # noqa: BLE001 — 날짜가 이상한 제보는 건너뜀
            pass
    cfg["streaming"] = [{"title": str(x.get("title", "")), "note": str(x.get("note") or ""),
                         "links": {str(k): str(u) for k, u in (x.get("links") or {}).items() if u}}
                        for x in votes.get("streaming") or []]
    sp = votes.get("stream_playlist") or {}
    songs = {str(k): {"title": bool(v.get("title")), "time": str(v.get("time") or ""),
                      "ids": {p: str(v[p]) for p in ("melon", "genie", "bugs", "flo") if v.get(p)}}
             for k, v in (sp.get("songs") or {}).items() if isinstance(v, dict)}
    tracks = []
    for x in sp.get("tracks") or []:
        name = x if isinstance(x, str) else (x.get("song") if isinstance(x, dict) else None)
        if name:
            info = songs.get(str(name), {})
            tracks.append({"song": str(name), "title": info.get("title", bool(isinstance(x, dict) and x.get("title"))),
                           "time": info.get("time", ""), "ids": info.get("ids", {})})
    cfg["stream_playlist"] = {"title": str(sp.get("title") or ""), "desc": str(sp.get("desc") or ""), "tracks": tracks,
                              "credit": {"label": str((sp.get("credit") or {}).get("label") or ""), "url": str((sp.get("credit") or {}).get("url") or "")},
                              "tips": [str(x) for x in sp.get("tips") or []]} if tracks else {}
    cfg["charts"] = [{"song": str(c.get("song", "")), "service": str(c.get("service", "")), "type": str(c.get("type") or ""),
                      "ranks": sorted((str(d), int(r)) for d, r in (c.get("ranks") or {}).items()),
                      # 순위 대신 재생 수 (Spotify 일간 스트리밍 등): { "YYYY-MM-DD": 12345 }
                      **({"streams": sorted((str(d), int(n)) for d, n in (c.get("streams") or {}).items())} if c.get("streams") else {})}
                     for c in read_yml("charts.yml").get("charts") or []]
    # 차트 입력 화면(chart.html)으로 들어온 순위 — 날짜별 마지막 순위로 그래프에 합침
    by = {}
    sby = {}
    for x in load_json("chart_entries.json", []):
        if x.get("song") and x.get("service") and x.get("at"):
            if x.get("streams") is not None:  # 재생 수 입력은 순위와 따로
                sby.setdefault((str(x["song"]), str(x["service"])), {})[str(x.get("date") or x["at"][:10])] = int(x["streams"])
                continue
            by.setdefault((str(x["song"]), str(x["service"])), []).append(x)
    # Spotify 누적 재생 수(data/spotify.json, 하루 한 번 자동) → 하루 재생 수 = 오늘 − 어제 (직접 입력한 값이 있으면 그걸 씀)
    for song, days in spotify_daily().items():
        cur = sby.setdefault((song, "Spotify 일간 스트리밍"), {})
        for d, n in days.items():
            cur.setdefault(d, n)
    # 국내 음원 차트 자동 기록(collector/kcharts.py) — 직접 적은 순위가 있으면 그걸 우선
    import kcharts
    for a in kcharts.chart_series():
        c = next((c for c in cfg["charts"] if c["song"].lower() == a["song"].lower() and c["service"] == a["service"] and c["type"] == a["type"]), None)
        if not c:
            c = {"song": a["song"], "service": a["service"], "type": a["type"], "ranks": []}
            cfg["charts"].append(c)
        c["ranks"] = sorted({**dict(a["ranks"]), **dict(c.get("ranks") or [])}.items())
        if a.get("streams"):
            c["streams"] = sorted({**dict(a["streams"]), **dict(c.get("streams") or [])}.items())
    for (song, service), days in sby.items():
        c = next((c for c in cfg["charts"] if c["song"] == song and c["service"] == service), None)
        if not c:
            c = {"song": song, "service": service, "type": "", "ranks": []}
            cfg["charts"].append(c)
        c["streams"] = sorted({**dict(c.get("streams") or []), **days}.items())
    for (song, service), xs in by.items():
        xs.sort(key=lambda x: x["at"])
        days = {}
        for x in xs:
            if x.get("rank"):
                days[x["at"][:10]] = int(x["rank"])
            else:
                days.pop(x["at"][:10], None)
        c = next((c for c in cfg["charts"] if c["song"] == song and c["service"] == service), None)
        if not c:
            c = {"song": song, "service": service, "type": "", "ranks": []}
            cfg["charts"].append(c)
        c["ranks"] = sorted({**dict(c["ranks"]), **days}.items())
    # 알림용: 직전 입력과 비교해 첫 진입(차트 밖→순위)·10계단 이상 상승
    cfg["chart_moves"] = []
    for (song, service), xs in by.items():
        for prev, cur in zip([None] + xs[:-1], xs):
            if not cur.get("rank"):
                continue
            p_rank = (prev or {}).get("rank")
            kind = "new" if not p_rank else "up" if p_rank - cur["rank"] >= 10 else None
            if kind:
                cfg["chart_moves"].append({"song": song, "service": service, "rank": cur["rank"], "prev": p_rank, "at": cur["at"], "kind": kind})
    cfg["supports"] = []
    simg = load_json("support_img.json", {})
    import support_add  # 트윗 초안 페이지에서 넣은 생카·광고 (SUPPORT_ADD_V1)
    for x in support_add.supports():
        m_ = re.search(r"(?:x|twitter)\.com/[^/]+/status/(\d+)", str(x.get("url") or ""))
        imgs = [str(i) for i in (x["image"] if isinstance(x["image"], list) else [x["image"]])] if x.get("image") else (simg.get(m_.group(1)) or [] if m_ else [])  # image: 로 직접 지정하면 그걸, 아니면 공지 글 사진
        if x.get("tbd"):  # SUP_TBD_V1 (12/26): 날짜 미정 — 맨 뒤로 보내고 카드엔 '날짜 미정'. 푸시·일정·캘린더엔 안 나감 (날짜 나오면 tbd 빼고 start·end 적기)
            x = {**x, "start": "2099-12-31", "end": "2099-12-31"}
        cfg["supports"].append({**{k: str(v) for k, v in x.items() if v is not None and k != "image"}, "images": imgs[:4],
                                "start": _dt(x.get("start"), "support.yml start"),
                                "end": _dt(x.get("end") or x.get("start"), "support.yml end")})
    tr = read_yml("translations.yml") or {}
    cfg["tr"] = {str(k): {str(l): str(x) for l, x in (v or {}).items() if x} for k, v in tr.items() if isinstance(v, dict)}
    # TR_AUTO_V1 (12/21): translations.yml에 없는 문구(서포트·투표 등)는 수집 때 Claude가 번역해 둔 data/tr_ui_auto.json으로 채움
    #   (translations.yml이 우선 — 사람이 고친 번역은 그대로, 빠진 언어만 자동 번역으로)
    for k, v in load_json("tr_ui_auto.json", {}).items():
        if isinstance(v, dict):
            cfg["tr"][k] = {**{l: str(x) for l, x in v.items() if x}, **cfg["tr"].get(k, {})}
    howto = read_yml("howto.yml")
    keep = ("show", "when", "pre", "live", "prevote", "note", "url")
    cfg["howto"] = {"checked": str(howto.get("checked") or ""),
                    "voting": [{**{k: str(v[k]) for k in keep if v.get(k)}, **({"no_air": [str(x) for x in v["no_air"]]} if v.get("no_air") else {})}
                               for v in howto.get("voting") or [] if v.get("show")],
                    "streaming": [{"tab": str(s.get("tab") or "kr"), "title": str(s["title"]), "credit": str(s.get("credit") or ""),
                                   "cards": [[str(x) for x in c] for c in s.get("cards") or []]}  # STREAM_GUIDE_V2
                                  for s in howto.get("streaming") or [] if s.get("title")],
                    "vote_guide": json.loads(json.dumps(howto.get("vote_guide") or {}, default=str, ensure_ascii=False)),  # VOTE_GUIDE_V1
                    "radio": howto.get("radio") or {},
                    "music_shows": {"checked": str((howto.get("music_shows") or {}).get("checked") or ""),
                                    "shows": [{k: ({kk: int(vv) for kk, vv in v.items()} if k == "parts" else str(v)) for k, v in x.items()}
                                              for x in (howto.get("music_shows") or {}).get("shows") or [] if x.get("show")]}}
    info = read_yml("info.yml")
    cfg["pc_events"] = [{**{k: str(v) for k, v in e.items() if k != "tags"}, "count": int(e.get("count") or 0),
                         "tags": [str(x) for x in e.get("tags") or []]}
                        for e in info.get("pc_events") or [] if isinstance(e, dict) and e.get("url")]
    dn = info.get("donate") or {}
    cfg["donate"] = {"month": str(dn.get("month") or ""),
                     "costs": [{"name": str(c["name"]), "amount": str(c["amount"])} for c in dn.get("costs") or [] if c.get("name")],
                     "links": [{"site": str(x["site"]), "site_en": str(x.get("site_en") or x["site"]), "url": str(x["url"]), "region": str(x.get("region") or ""), "note": str(x.get("note") or "")}
                               for x in dn.get("links") or [] if str(x.get("url", "")).startswith("https://")]}
    cfg["info"] = {
        "lore": [str(x) for x in info.get("lore") or []],
        # 콘서트·티켓 (공식 공지 나오면 info.yml concerts에 추가 — 없으면 사이트에 칸 자체가 안 나옴)
        "concerts": [{k: str(c[k]) for k in ("title", "date", "end", "city", "venue", "ticket", "open", "note", "url") if c.get(k)}
                     for c in info.get("concerts") or [] if isinstance(c, dict) and c.get("title") and c.get("date")],
        "albums": [{"title": str(a["title"]), "type": str(a.get("type") or ""), "date": str(a.get("date") or ""),
                    "kind": str(a.get("kind") or ""), "cover": local_img(a.get("cover")),
                    "time": str(a.get("time") or ""), "tracks": [str(x) for x in a.get("tracks") or []],
                    "focus": [str(x) for x in a.get("focus") or []],
                    "note": str(a.get("note") or ""),
                    "versions": [str(x) for x in a.get("versions") or []],
                    "links": {str(k): str(v) for k, v in (a.get("links") or {}).items() if str(v).startswith("https://")}}
                   for a in info.get("albums") or [] if a.get("title")],
        "photo_labels": {str(k): str(v) for k, v in (info.get("photo_labels") or {}).items()},
        "fanchant_call": {"song": str((info.get("fanchant_call") or {}).get("song") or ""),
                          "lines": [[str(x) for x in ln] for ln in (info.get("fanchant_call") or {}).get("lines") or []]}
        if info.get("fanchant_call") else None,
        "fanchant_guides": [{"song": str(g.get("song") or ""), "src": str(g["src"]),
                             **{k: str(g[k]) for k in ("full", "post", "video") if g.get(k)}}
                            for g in info.get("fanchant_guides") or [] if isinstance(g, dict) and g.get("src")],
        # 포카 출처 — 하나({label,url}) 또는 여러 개([{label,url}, ...])
        "photocard_credit": [{str(k): str(v) for k, v in c.items()} for c in (lambda c: c if isinstance(c, list) else [c])(info.get("photocard_credit") or []) if isinstance(c, dict) and c.get("url")],
        "photocard_order": [str(x) for x in info.get("photocard_order") or []],
        "wins": [{"date": str(x["date"]), "show": str(x["show"]), "ep": str(x.get("ep") or ""), "url": str(x.get("url") or ""),
                  "image": str(x.get("image") or ""), "image_post": str(x.get("image_post") or ""),
                  "tags": str(x.get("tags") or ""), "og": str(x.get("og") or ""), "speech": bool(x.get("speech")),
                  "encore": [{"kind": str(e.get("kind") or ""), "url": str(e["url"])} for e in x.get("encore") or [] if e.get("url")]}
                 for x in info.get("wins") or [] if x.get("date") and x.get("show")],
        "press_lists": [{k: str(x.get(k) or "") for k in ("date", "outlet", "title", "sum", "url")}
                        for x in info.get("press_lists") or [] if x.get("outlet") and x.get("title") and str(x.get("url", "")).startswith("https://")],  # PRESS_LIST_V1
        "records": [{"date": str(x["date"]), "title": str(x["title"]), "url": str(x.get("url") or "")}
                    for x in info.get("records") or [] if x.get("date") and x.get("title")],
        "shops": [{"label": str(x["label"]), "url": str(x["url"]), "note": str(x.get("note") or ""), "kind": str(x.get("kind") or ""),
                   "langs": [str(l) for l in x.get("langs") or []]}
                  for x in info.get("shops") or [] if x.get("label") and str(x.get("url", "")).startswith("https://")],
        "offline_stores": [{"name": str(x["name"]), "area": str(x.get("area") or ""), "handle": str(x.get("handle") or "").lstrip("@"),
                            "versions": str(x.get("versions") or ""), "date": str(x.get("date") or ""),
                            "langs": [str(l) for l in x.get("langs") or []], **{k: str(x[k]) for k in ("url", "site") if str(x.get(k) or "").startswith("https://")},
                            **({"lat": float(x["lat"]), "lng": float(x["lng"]), "approx": bool(x.get("approx"))} if x.get("lat") and x.get("lng") else {}),
                            **({"addr": str(x["addr"])} if x.get("addr") else {})}
                           for x in info.get("offline_stores") or [] if isinstance(x, dict) and x.get("name")],
        # 어디서나 살 수 있는 체인 음반 매장 (지도에서 가까운 지점 찾기)
        "chain_stores": [{"name": str(x["name"]), "note": str(x.get("note") or ""), "q": str(x.get("q") or x["name"]),
                          "langs": [str(l) for l in x.get("langs") or []]}
                         for x in info.get("chain_stores") or [] if isinstance(x, dict) and x.get("name")],
        "offline_stores_credit": str(info.get("offline_stores_credit") or ""),
        "vote_apps": [{"name": str(x["name"]), "icon": str(x.get("icon") or ""), "android": str(x.get("android") or "") if str(x.get("android") or "").startswith("https://")
                       else "https://play.google.com/store/search?c=apps&q=" + quote(str(x.get("q") or x["name"])),
                       **{k: str(x[k]) for k in ("ios",) if str(x.get(k) or "").startswith("https://")}}
                      for x in info.get("vote_apps") or [] if x.get("name")],
        # 음방 생방송 보는 곳 (방송사 온에어) — show: 일정·투표 제목에 들어가는 이름
        "show_live": [{"show": str(x["show"]), "label": str(x.get("label") or ""), "url": _live_url(str(x["show"])) or str(x["url"]),
                       **({"yt_channel": str(x["yt_channel"])} if x.get("yt_channel") else {})}
                      for x in info.get("show_live") or [] if x.get("show") and str(x.get("url", "")).startswith("https://")],
        # 정해진 시각에 자동으로 올릴 트윗 (webpush가 읽음)
        "scheduled_tweets": [{"at": str(x["at"]), "text": str(x["text"]), **({"image": str(x["image"])} if x.get("image") else {})} for x in info.get("scheduled_tweets") or [] if isinstance(x, dict) and x.get("at") and x.get("text")],
        # 📢 트래커 소식 (공지 탭)
        "site_news": [{**{k: str(x[k]) for k in ("date", "title", "body", "url") if x.get(k)},
                       **({"go": str(x["go"])} if re.fullmatch(r"#[a-z/]+|[a-z]+\.html", str(x.get("go") or "")) else {}),
                       **({"image": local_img(x.get("image"))} if local_img(x.get("image")) else {}),
                       "detail": [[str(d[0]), str(d[1])] for d in x.get("detail") or [] if isinstance(d, list) and len(d) == 2]}
                      for x in info.get("site_news") or [] if isinstance(x, dict) and x.get("date") and x.get("title")],
    }
    guide = read_yml("guide.yml")
    cfg["guide"] = {"course": [{"id": str(c["id"]), "note": str(c.get("note") or "")} for c in guide.get("course") or []],
                    "tips": {str(k).upper(): str(v) for k, v in (guide.get("tips") or {}).items()},
                    "beginner": [{"title": str(b["title"]), "items": [str(x) for x in b.get("items") or []]}
                                 for b in guide.get("beginner") or [] if b.get("title")],
                    "steps": [{k: str(x.get(k) or "") for k in ("icon", "title", "desc", "go")} for x in guide.get("steps") or [] if x.get("title")],
                    "faq": [{"q": str(x["q"]), "a": str(x["a"])} for x in guide.get("faq") or [] if x.get("q") and x.get("a")]}


def member_pattern(m):
    """멤버 한 명의 모든 표기를 묶은 정규식 문자열."""
    spellings = [str(s) for s in [m["name"], m.get("ko"), *(m.get("aliases") or [])] if s]
    alts = []
    for s in spellings:
        body = re.escape(s).replace(r"\-", "[- ]?").replace(r"\ ", "[- ]?")
        if re.search(r"[가-힣]", s):
            # 두 글자 이상이면 '제트의', '소라가'처럼 조사가 붙어도 인식. 한 글자(문, 준)는 '문의', '준비' 오인식 때문에 단독일 때만
            particle = r"(?:의|가|는|은|이|와|과|랑|도|를|을|에게|한테)?" if len(s) >= 2 else ""
            alts.append(rf"(?<![가-힣]){body}{particle}(?![가-힣])")
        else:  # 'SONO의'처럼 한글 조사가 붙어도 잡히게 \b 대신 영문자 경계 사용
            alts.append(rf"(?<![A-Za-z]){body}(?![A-Za-z])")
    return "(?:" + "|".join(alts) + ")"


def member_regex(cfg):
    pats = list(cfg["member_patterns"].values())
    return "|".join(pats) if pats else None


def compile_filter(cfg, f):
    if not f:
        return None
    key = str(f).lower()
    if key == "group":
        return re.compile(GROUP_PATTERN, re.I)
    if key == "soul":
        m = member_regex(cfg)
        return re.compile(GROUP_PATTERN + "|" + PREDEBUT_PATTERN + (f"|{m}" if m else ""), re.I)
    return re.compile(f, re.I)


def detect_members(cfg, title):
    return [name for name, pat in cfg["member_patterns"].items() if re.search(pat, title, re.I)]


def tag_mems(cfg, items):
    """글 본문에서 멤버를 찾아 mems로 (1~5명일 때만 — 단체 글은 멤버 창에 안 넣음)."""
    for x in items:
        ms = detect_members(cfg, x.get("text") or "")
        if 0 < len(ms) <= 5:
            x["mems"] = ms
    return items


VERTICAL = re.compile(r"세로|vertical|9\s*:\s*16", re.I)


def is_short(title, duration_s, yt_short=None):
    """쇼츠·세로 영상: 유튜브가 쇼츠로 올린 것(yt_short — /shorts/ 주소 확인), 제목에 세로·vertical,
    확인 전이면 60초 이하 또는 3분 이하 + #shorts."""
    if yt_short or VERTICAL.search(title or ""):
        return True
    if yt_short is False or duration_s is None:
        return False
    return duration_s <= 60 or (duration_s <= 180 and bool(re.search(r"#shorts?\b", title, re.I)))


def check_yt_shorts(registry, limit=150):
    """3분 이하 영상이 유튜브 쇼츠인지: youtube.com/shorts/ID 가 200이면 쇼츠, 일반 영상은 303으로 watch로 보냄 — 영상마다 한 번만"""
    n = 0
    for vid, reg in registry.get("videos", {}).items():
        if n >= limit:
            break
        if "yt_short" in reg or not reg.get("duration_s") or reg["duration_s"] > 180:
            continue
        try:
            r = requests.get(f"https://www.youtube.com/shorts/{vid}", allow_redirects=False, timeout=10, headers={"User-Agent": "Mozilla/5.0"})
        except Exception:  # noqa: BLE001
            break
        if r.status_code in (200, 303, 302):
            reg["yt_short"] = r.status_code == 200
        n += 1
    if n:
        print(f"[쇼츠 확인] {n}개")


def local_img(path):
    """site/img/ 아래 실제로 있는 파일만 사용 (외부 URL 불가)."""
    rel = str(path or "").lstrip("/")
    if not rel.startswith("img/") or ".." in rel:
        return ""
    return rel if (ROOT / "site" / rel).is_file() else ""


IMG_EXT = (".jpg", ".jpeg", ".png", ".webp")


SIGN_LABELS = {"서명", "사인", "sign", "signature"}


def auto_photos(m):
    """site/img/members/ 에 멤버 이름이 들어간 파일 자동 연결 (members.yml 안 고쳐도 됨).
    파일 이름을 _ 나 - 로 나눈 조각 중 하나가 멤버 이름(영문·한글)이면 그 멤버 사진.
      문.jpg / moon.jpg      → 대표 사진
      서명_문.svg             → 서명
      슈퍼스타_문.webp 등      → 추가 사진(역대 프로필·퀴즈), 나머지 조각이 라벨. 대표 사진이 없으면 첫 번째가 대표
    (맥에서 올린 한글 파일명은 자모가 분리돼 있어서 NFC로 맞춰서 비교)"""
    folder = ROOT / "site" / "img" / "members"
    if not folder.is_dir():
        return {"photo": "", "signature": "", "signs": [], "extra": []}
    keys = {unicodedata.normalize("NFC", k).lower() for k in (m["name"], str(m.get("ko") or "")) if k}
    out = {"photo": "", "signature": "", "signs": [], "extra": []}
    for f in sorted(folder.iterdir(), key=lambda f: unicodedata.normalize("NFC", f.name)):
        if f.suffix.lower() not in IMG_EXT + (".svg",):
            continue
        parts = [x for x in re.split(r"[_\-]", unicodedata.normalize("NFC", f.stem).lower()) if x]
        if not keys & set(parts):
            continue
        rel = f"img/members/{f.name}"
        label = " ".join(x for x in parts if x not in keys)
        if label in SIGN_LABELS:
            out["signature"] = out["signature"] or rel
            out["signs"].append((label, rel))
        elif not label and f.suffix.lower() != ".svg":
            out["photo"] = out["photo"] or rel
        elif f.suffix.lower() != ".svg":
            out["extra"].append({"label": label, "photo": rel})
    if not out["photo"] and out["extra"]:
        out["photo"] = out["extra"][0]["photo"]
    return out


def photocards(cfg):
    """site/img/photocards/버전_이름.webp (예: SOUL_문.webp, 예판특전_메이크스타_문.webp) → [{version, label, member, src}]."""
    folder = ROOT / "site" / "img" / "photocards"
    if not folder.is_dir():
        return []
    keymap = {}
    for m in cfg["members"]:
        for k in (m["name"], str(m.get("ko") or "")):
            if k:
                keymap[unicodedata.normalize("NFC", k).lower()] = m["name"]
    out = []
    for f in sorted(folder.iterdir(), key=lambda f: unicodedata.normalize("NFC", f.name)):
        if f.suffix.lower() not in IMG_EXT:
            continue
        parts = [x for x in unicodedata.normalize("NFC", f.stem).split("_") if x]
        member = next((keymap[x.lower()] for x in parts if x.lower() in keymap), None)
        rest = [x for x in parts if x.lower() not in keymap]
        if not member or not rest:
            continue
        try:
            from PIL import Image
            with Image.open(f) as im:
                w = im.width
        except Exception:
            w = 0
        out.append({"version": rest[0], "label": " ".join(rest[1:]), "member": member,
                    "src": "img/photocards/" + urllib.parse.quote(f.name), "w": w})
    order = {m["name"]: i for i, m in enumerate(cfg["members"])}
    vorder = [str(v) for v in ((cfg.get("info") or {}).get("photocard_order") or [])]
    vrank = lambda v: vorder.index(v) if v in vorder else len(vorder)
    out.sort(key=lambda x: (vrank(x["version"]), x["version"], x["label"], order.get(x["member"], 99)))
    return out



def ig_images(m):
    """인스타 게시물 → 사진 주소 (캐러셀은 앞 4장, 영상은 제외). 주소는 며칠 뒤 만료돼서 매 수집마다 새로 받음."""
    if m.get("media_type") == "IMAGE" and m.get("media_url"):
        return [m["media_url"]]
    if m.get("media_type") == "CAROUSEL_ALBUM":
        kids = (m.get("children") or {}).get("data", [])
        return [k["media_url"] for k in kids if k.get("media_type") == "IMAGE" and k.get("media_url")][:10]
    return []


# 멤버 사진이 아닌 글(사녹 집합 장소·공지·발매/예약 안내 포스터·일정표·트랙리스트 등)은 사진 모음에서 뺌
NOT_MEMBER_PHOTO = re.compile(r"^\s*\[(📍|🔔|📢|📌|🗓|📅)\]|사전녹화|사후녹화|인원 체크|PRE-?ORDER|RELEASE\s*\||is now available|"
                              r"TRACK\s*LIST|SCHEDULE|TIMETABLE|스케줄|트랙리스트|공지|안내|NOTICE", re.I)


def photo_feed(cfg, registry, store, limit=600):
    """공식 인스타·X 사진 게시물 → [{src, url, at, account, members, text}] 최신순."""
    out = []
    src_posts = {**(registry.get("ig_posts") or {}), **(registry.get("ig_photos") or {})}
    for u, posts in src_posts.items():
        if u not in cfg["instagram"]:
            continue
        for m in posts:
            text = (m.get("caption") or "").strip()
            if NOT_MEMBER_PHOTO.search(text):
                continue
            for i, src in enumerate(m.get("images") or []):
                out.append({"src": src, "url": m.get("permalink"), "at": kst_datetime(m.get("timestamp")), "account": "ig",
                            "members": detect_members(cfg, text), "text": text.split("\n")[0][:80], "n": i})
    x_posts = {x["id"]: x for posts in (registry.get("x_photos") or {}).values() for x in posts}
    for pid, post in (store.get("posts") or {}).items():
        if pid.startswith("x:") and post.get("images") and pid not in x_posts:
            x_posts[pid] = post
    for pid, post in x_posts.items():
        text = (post.get("caption") or "").strip()
        if NOT_MEMBER_PHOTO.search(text):
            continue
        for i, src in enumerate(post.get("images") or []):
            out.append({"src": src, "url": post.get("permalink"), "at": kst_datetime(post.get("timestamp")), "account": "x",
                        "members": detect_members(cfg, text), "text": text.split("\n")[0][:80], "n": i})
    # 음방·방송사 공식 계정 사진 (account: show, 출처는 계정 이름)
    for pid, post in ((store.get("x_show_photos") or {}).get("posts") or {}).items():
        text = (post.get("caption") or "").strip()
        if not show_photo_ok(cfg, post):  # 투표 앱 홍보·라인업·이벤트 이미지는 멤버 사진이 아님
            continue
        mem = detect_members(cfg, text)
        for i, src in enumerate(post.get("images") or []):
            out.append({"src": src, "url": post.get("permalink"), "at": kst_datetime(post.get("timestamp")), "account": "show",
                        "by": post.get("author_name") or post.get("author"), "members": mem,
                        "text": text.split("\n")[0][:80], "n": i, **({} if mem else {"cands": 1})})  # 멤버 이름 없는 단체 글 → 얼굴로 누군지 찾기
    # 여러 멤버 게시물은 사진마다 얼굴로 가린 멤버만 (collector/faces.py — 아직 안 본 사진은 글에 적힌 멤버 그대로)
    faces = load_json("photo_faces.json", {})
    for p in out:
        k = f"{p['url']}#{p['n']}"
        if (len(p["members"]) >= 2 or p.get("cands")) and k in faces:
            p["members"] = faces[k]
    out.sort(key=lambda x: (x["at"], -x["n"]), reverse=True)
    return out[:limit]


SHOW_PHOTO_SKIP = re.compile(r"라인업|LINE-?UP|Cheer\s*Up|응원\s*(메시지|메세지|광고)|이벤트|리워드|EVENT|REWARD|MESSAGE|광고|투표|VOTE|VOTING|순위|RANKING|중간\s*집계"
                             r"|직캠|FANCAM|Choreo|youtu\.?be|▶|🖥", re.I)  # 영상 홍보 글(썸네일)은 사진이 아님


def show_photo_ok(cfg, post):
    """음방 공식 사진으로 쓸 글인지: 투표 앱 계정(홍보 이미지 위주)·라인업·응원/이벤트 글은 빼기."""
    return (post.get("author") or "").lower() not in {u.lower() for u in cfg.get("x_vote_accounts") or []} \
        and not SHOW_PHOTO_SKIP.search(post.get("caption") or "")


NOTICE_KIND = [("place", re.compile(r"^\s*\[📍\]|인원 체크")),
               ("prerec", re.compile(r"사전녹화|사후녹화|참여자 안내|공개방송")),
               ("release", re.compile(r"PRE-?ORDER|RELEASE\s*\||is now available|TRACK\s*LIST|트랙리스트", re.I)),
               ("schedule", re.compile(r"SCHEDULE|TIMETABLE|스케줄", re.I))]


def notice_feed(cfg, registry, store, limit=60):
    """공식 인스타·X 공지 글(사녹 집합 장소·공지·예약/발매 안내 등) → 최신순 [{url, at, account, kind, text, images}]."""
    posts = {}
    for u, items in {**(registry.get("ig_photos") or {}), **(registry.get("ig_posts") or {})}.items():
        if u in cfg["instagram"]:
            for m in items:
                posts.setdefault(m.get("permalink"), {**m, "account": "ig"})
    for items in (registry.get("x_photos") or {}).values():
        for m in items:
            posts.setdefault(m.get("permalink"), {**m, "account": "x"})
    for pid, m in (store.get("posts") or {}).items():
        acc = "x" if pid.startswith("x:") else ("ig" if pid.isdigit() else None)
        if acc and m.get("permalink"):
            posts.setdefault(m["permalink"], {**m, "account": acc})
    out = []
    for url, m in posts.items():
        text = (m.get("caption") or "").strip()
        if not url or not NOT_MEMBER_PHOTO.search(text):
            continue
        text = re.sub(r"\s*https://t\.co/\w+\s*$", "", text)  # X 사진 링크
        text = "\n".join(ln for ln in text.split("\n") if not re.fullmatch(r"(\s*#\S+)+\s*", ln)).strip()  # 해시태그만 있는 줄
        kind = next((k for k, rx in NOTICE_KIND if rx.search(text)), "notice")
        out.append({"url": url, "at": kst_datetime(m.get("timestamp")), "account": m["account"], "kind": kind,
                    "text": text[:600], "tk": translate.reg(text), "images": (m.get("images") or [])[:4], **notice_summary(kind, text)})
    out.sort(key=lambda x: x["at"], reverse=True)
    return out[:limit]


def store_post_title(caption):
    """입고 글 → 한 줄 요약 (해시태그·링크 뺀 첫 의미 있는 줄)."""
    for ln in (caption or "").splitlines():
        ln = re.sub(r"https?://\S+|#\S+", "", ln).strip(" -·|[]")
        if len(re.sub(r"\W", "", ln)) >= 4:
            return ln[:60]
    return ""


def store_posts(x, seen):
    """매장 입고 글 목록 (info.yml의 글 + 검색으로 찾은 글), 최신순."""
    out = list((seen or {}).get("posts") or [])
    if x.get("url") and not any(p["url"] == x["url"] for p in out):
        out.append({"date": x.get("date") or "", "url": x["url"], "text": ""})
    return sorted(out, key=lambda p: p["date"], reverse=True)[:12]


def notice_summary(kind, text):
    """공지 글 → 제목 한 줄 + 핵심 정보(인원 체크 시간·신청 시간·링크) + 나머지 설명."""
    lines = [ln.replace("\xa0", " ").strip() for ln in text.split("\n")]
    lines = [ln for ln in lines if ln and not re.fullmatch(r"\[[^\]]{1,4}\]", ln)]
    title, facts, rest = "", [], []

    def hm(s_):
        m = re.search(r"(AM|PM|오전|오후)?\s*(\d{1,2}):(\d{2})\s*(AM|PM)?", s_, re.I)
        if not m:
            return ""
        h = int(m.group(2)) % 12 if (m.group(1) or m.group(4)) else int(m.group(2))
        if (m.group(1) or m.group(4) or "").upper() in ("PM", "오후"):
            h += 12
        return f"{h:02d}:{m.group(3)}"

    for ln in lines:
        if not title and not re.search(r"https?://", ln):
            t_ = re.sub(r"^(\d{2})(\d{2})(\d{2})\b", lambda m: f"{int(m.group(2))}.{int(m.group(3))}", ln)
            t_ = re.sub(r"\s*A2O SOUL\s*", " ", t_)
            t_ = re.sub(r"\s*(사전녹화|생방송|녹화)에 참여하시는 분은.*$", r" \1 집합", t_)
            title = re.sub(r"\s+", " ", t_).strip()[:70]
            continue
        if re.fullmatch(r"(\s*#\S+)+", ln) or (re.search(r"인원\s*체크", ln) and not hm(ln)):
            continue
        slots = re.findall(r"(\d+)\s*번?\s*~\s*(\d+)?\s*번?\s*[-:]\s*((?:AM|PM|오전|오후)?\s*\d{1,2}:\d{2}(?:\s*(?:AM|PM))?)", ln, re.I)
        if slots:
            facts += [{"type": "slot", "range": f"{a}~{b}", "time": hm(t_)} for a, b, t_ in slots]
            continue
        if re.search(r"인원\s*체크", ln) and hm(ln):
            facts.append({"type": "check", "time": hm(ln)})
            continue
        if re.search(r"신청\s*기간", ln) and "~" in ln:
            a, b = ln.split("~", 1)
            d = re.search(r"(\d{1,2})\s*월\s*(\d{1,2})\s*일", a)
            facts.append({"type": "apply", "date": f"{d.group(1)}.{d.group(2)}" if d else "", "from": hm(a), "to": hm(b)})
            continue
        u = re.search(r"https?://\S+", ln)
        if u:
            if not re.search(r"x\.com/|twitter\.com/|t\.co/", u.group(0)):
                host = re.sub(r"^www\.", "", u.group(0).split("/")[2])
                facts.append({"type": "link", "url": u.group(0), "label": "Mnet Plus" if "mnetplus" in host else host})
            continue
        rest.append(ln)
    return {"title": title, "facts": facts[:6], "desc": " ".join(rest)[:160]}


# 매체 글 중 논란·비판·가십 기사는 빼기 (콘텐츠만)
MEDIA_SKIP = re.compile(r"논란|비판|비난|백래시|사과문|해명|의혹|갑론을박|네티즌|누리꾼|backlash|controvers|criticis|slammed|apologi[sz]e|netizens|sparks?\s+debate|under fire|outrage", re.I)


def media_feed(cfg, state, limit=40, keep_video=False):
    """매체·콘텐츠 계정의 A2O SOUL 글 → 최신순 [{url, at, handle, name, text, images, video}]."""
    names = {v["handle"].lower(): v["name"] for v in cfg["x_media"]}
    out = []
    for m in (state.get("posts") or {}).values():
        if (m.get("author", "").lower() not in names and not m.get("auto")) or MEDIA_SKIP.search(m.get("caption") or ""):  # 목록에서 뺀 계정·논란 기사는 숨김
            continue
        text = re.sub(r"\s*https://(t\.co/\w+|x\.com/\S+/(photo|video)/\d)\s*$", "", (m.get("caption") or "").strip())
        # 영상 글은 다른 칸에 있음: 인스타 릴스 링크(→ 인스타 릴스 칸), 유튜브 링크·직캠 홍보·X 영상(→ 영상 목록)
        # 여러 가수 출연자 목록 글(방송 라인업·배포 안내)은 A2O SOUL 글이 아님 — 구분자(／ , 、)가 8개 이상이면 빼기
        if re.search(r"出演|출연자|라인업|LINE-?UP", text, re.I) or len(re.findall(r"[／/、,，]", re.sub(r"https?://\S+", "", text))) >= 8:  # 주소 속 '/'는 빼고 셈
            continue
        if not keep_video and (IG_REEL.search(text) or re.search(r"youtu\.?be|직캠|FANCAM|Choreo|🖥", text, re.I) or m.get("video")):
            continue
        imgs = (m.get("images") or [])[:4]
        out.append({"url": m["permalink"], "at": kst_datetime(m.get("timestamp")), "handle": m["author"], "listed": m.get("author", "").lower() in names,
                    "name": names.get(m["author"].lower()) or m.get("author_name") or m["author"], "text": text[:400], "images": imgs,
                    "video": bool(m.get("video"))})
    out.sort(key=lambda x: x["at"] or "", reverse=True)
    return out[:limit]


YT_ID = re.compile(r"(?:youtu\.be/|youtube\.com/(?:watch\?v=|shorts/))([\w-]{11})")


def media_cams(state, hours=48):
    """매체·방송사 계정 글 중 유튜브 링크가 있는 것 (최근 이틀) → [{url, at, ids}] — 직캠 묶음 글이 있으면 리트윗하려고"""
    cut = (datetime.now(timezone.utc) - timedelta(hours=hours)).isoformat()
    out = []
    for m in (state.get("posts") or {}).values():
        ids = sorted(set(YT_ID.findall(m.get("caption") or "")))
        if ids and (m.get("timestamp") or "") >= cut[:19]:
            out.append({"url": m["permalink"], "at": kst_datetime(m["timestamp"]), "ids": ids, "handle": m.get("author") or ""})
    return out


def fan_extract(caption, posted, today):
    """팬 계정 글: 규칙으로 뽑되 확신을 낮춰 전부 '확인 필요'로."""
    return [{**i, "confidence": min(i["confidence"], 0.6), "title": f"[팬 계정] {i['title']}"} for i in rules.extract(caption, posted, today)]

STREAM_SITES = [("멜론", r"멜론|melon"), ("지니", r"지니|genie"), ("벅스", r"벅스|bugs"), ("플로", r"플로|\bflo\b"), ("바이브", r"바이브|vibe"),
                ("유튜브 뮤직", r"유튜브\s?뮤직|youtube\s?music"), ("스포티파이", r"스포티파이|spotify")]


def stream_pushes(posts):
    """총공팀 글 → 총공 일정 [{date, start, end, sites, what, title, link, post}] — '2026.11.21. 11:30-13:30' 꼴 날짜·시간이 있는 글만."""
    out = []
    for p_ in posts:
        cap = p_.get("caption") or ""
        if not re.search(r"총공|스밍|스트리밍|다운", cap):
            continue
        for m in re.finditer(r"(20\d\d)[.\-/]\s?(\d{1,2})[.\-/]\s?(\d{1,2})\.?\s*(?:\([^)]*\))?\s*(\d{1,2}):(\d{2})\s*[-~–]\s*(\d{1,2}):(\d{2})", cap):
            y, mo, d, h1, m1, h2, m2 = m.groups()
            sites = [n for n, r in STREAM_SITES if re.search(r, cap, re.I)]
            what = "스밍·다운" if re.search(r"스밍|스트리밍", cap) and re.search(r"다운", cap) else "다운" if re.search(r"다운", cap) else "스밍"
            link = next((u for u in re.findall(r"https?://\S+", cap) if not re.search(r"x\.com|twitter\.com", u)), "")
            start, end = f"{int(h1):02d}:{m1}", f"{int(h2):02d}:{m2}"
            out.append({"date": f"{y}-{int(mo):02d}-{int(d):02d}", "start": start, "end": end, "sites": sites, "what": what,
                        "title": f"{'·'.join(sites[:2]) or '음원'} {what} 총공 (~{end})", "link": link.rstrip(".,)"), "post": p_.get("permalink") or ""})
    uniq = {}
    for x in out:
        uniq[(x["date"], x["start"], x["title"])] = uniq.get((x["date"], x["start"], x["title"])) or x
    return sorted(uniq.values(), key=lambda x: (x["date"], x["start"]))


VOTE_KW = re.compile(r"투표|vote|voting|후보|nominee", re.I)
# 투표 앱 글에 그룹 이름 없이 멤버 해시태그만 있는 개인 투표(예: 하이어 음색 투표 #알루어) — 다른 아이돌과 겹치지 않는 이름만
MEMBER_TAG = re.compile(r"#(알루어|ALURE|루시엔|LUCIEN|가쿠|GAKU|소노|SONO|에이든|AYDEN|자이|ZAI)\b", re.I)
OCR_A2O = re.compile(r"A[2Z][O0]\s?S[O0]UL|Dancing\s?in\s?the\s?Dark|에이투오\s?[소쇼]울", re.I)  # '에이투오'만으론 안 됨: 에이투오 라이트·에이투오 메이는 다른 그룹  # 이미지 글자 (O↔0 오인식 감안)
VOTE_POST = re.compile(r"투표|vote|voting|후보|nominee|결과|1위|랭킹|ranking|winner|광고|서포트|펀딩|cheer\s?up|🗳|time\s?attack|타임\s?어택|semi-?final|결승|top\s?\d+\s?will\s?advance", re.I)  # 투표 관련 글 전부 (시작·중간·마감·결과)
IG_MEDIA_NAMES = {}  # 매체 인스타 아이디 → 표시 이름 (load_config에서 채움)
IG_REEL = re.compile(r"https://(?:www\.)?instagram\.com/reels?/[\w-]+/?")


def ig_reels(registry, mfeed):
    """영상 탭 '인스타 릴스': 공식 인스타 릴스 + 매체 X 글에 걸린 릴스 링크 (최신 40개)"""
    out, seen = [], set()
    for u, items in (registry.get("ig_reels") or {}).items():
        name = ((registry.get("instagram") or {}).get(u) or {}).get("name") or u
        for m in items:
            key = m["permalink"].rstrip("/").rsplit("/", 1)[-1]
            seen.add(key)
            out.append({"url": m["permalink"], "at": kst_datetime(m.get("timestamp")), "by": name, "official": True,
                        "text": (m.get("caption") or "").split("\n")[0][:120], "tk": translate.reg(m.get("caption") or ""), "thumb": m.get("thumb") or "",
                        "likes": m.get("likes"), "comments": m.get("comments")})
    for u, items in (registry.get("ig_media_reels") or {}).items():
        for m in items:
            key = m["permalink"].rstrip("/").rsplit("/", 1)[-1]
            if key in seen:
                continue
            seen.add(key)
            out.append({"url": m["permalink"], "at": kst_datetime(m.get("timestamp")), "by": IG_MEDIA_NAMES.get(u, u), "official": False,
                        "text": (m.get("caption") or "").split("\n")[0][:120], "thumb": m.get("thumb") or "",
                        "likes": m.get("likes"), "comments": m.get("comments")})
    for x in mfeed or []:
        for url in IG_REEL.findall(x.get("text") or ""):
            key = url.rstrip("/").rsplit("/", 1)[-1]
            if key in seen:
                continue
            seen.add(key)
            head = next((ln for ln in (x.get("text") or "").splitlines() if re.sub(r"#\S+|https?://\S+|🔗", "", ln).strip()), "")
            out.append({"url": url, "at": x["at"], "by": x.get("name") or x.get("handle") or "", "official": False,
                        "text": re.sub(r"\s*https?://\S+", "", head).strip()[:120], "thumb": (x.get("images") or [""])[0], "post": x.get("url")})
    return sorted(out, key=lambda r: r["at"] or "", reverse=True)[:40]


def spotify_daily():
    """data/spotify.json 누적 재생 수 → {곡: {날짜: 하루 재생 수}} (이어진 날짜끼리만)"""
    days = load_json("spotify.json", {}).get("days") or {}
    out = {}
    ds = sorted(days)
    for a, b in zip(ds, ds[1:]):
        if (date.fromisoformat(b) - date.fromisoformat(a)).days != 1:
            continue
        for song, n in days[b].items():
            if days[b] == days[a]:  # 하루 전체가 그대로면 갱신 전 기록 → 0이 아니라 빈칸
                break
            if song in days[a] and n >= days[a][song]:
                out.setdefault(song, {})[b] = n - days[a][song]
    return out


def spotify_summary():
    """사이트 차트 칸 표: 마지막 날 곡별 누적 + 하루 재생 수"""
    days = load_json("spotify.json", {}).get("days") or {}
    if not days:
        return None
    ds = sorted(days)
    while len(ds) > 1 and days[ds[-1]] == days[ds[-2]]:  # 숫자가 안 바뀐 날(갱신 전에 기록됨)은 건너뜀
        ds.pop()
    last = ds[-1]
    daily = spotify_daily()
    songs = [{"song": k, "total": v, "daily": (daily.get(k) or {}).get(last)} for k, v in days[last].items()]
    return {"date": last, "artist": load_json("spotify.json", {}).get("artist") or "", "songs": sorted(songs, key=lambda x: -x["total"])}


RESULT_HEAD = re.compile(r"결과|RESULTS?\b|WINNERS?\b|우승자|최종\s?1위|1위를 차지|1위 복귀", re.I)
INTERIM = re.compile(r"중간|interim|현재 순위|current\s?rank|D-\d|일간|daily", re.I)
RANK1 = re.compile(r"1위|1등|1st|🥇|🏆|우승|winner|^\s*1\s*[.)]", re.I | re.M)
A2O_LITE = re.compile(r"에이투오\s?(라이트|메이)|A[2Z][O0]\s?(LITE|MAY)", re.I)  # 다른 그룹


def _a2o_in(text, mem):
    return bool(A2O_MENTION.search(text) or OCR_A2O.search(text) or (mem and mem.search(text)))


def vote_win_ok(caption, mem=None):
    """리트윗할 투표 글인지: A2O SOUL(본문·해시태그·이미지 글자)이 나오고, 최종 결과 글이면 A2O SOUL이 1위일 때만.
    중간 순위·시작·마감·광고·이벤트 글은 그대로. 에이투오 라이트(A2OLITE)는 다른 그룹이라 빼고 봄."""
    c = A2O_LITE.sub(" ", caption or "")
    body = c.rsplit("\n\n— ", 1)[0]
    if not VOTE_POST.search(body) or not _a2o_in(body, mem):
        return False
    head = " ".join([ln for ln in body.splitlines() if ln.strip()][:2])
    if RESULT_HEAD.search(head) and not INTERIM.search(head):
        lines = [ln for ln in body.splitlines() if ln.strip()]
        not_low = lambda ln: not re.search(r"[2-9]\s?(위|등)|2nd|3rd|[2-9]\s?[.)]\s", ln)  # noqa: E731 — 2위·3위 줄은 빼고
        if _a2o_in(" ".join(ln for ln in lines[1:5] if not_low(ln)), mem):  # 결과 제목 바로 밑에 A2O SOUL (우승자·진출자 소개 글)
            return True
        # 1위 표시 줄(🏆·1위·1등 …, 2위·3위 줄 말고)에 A2O SOUL·멤버가 있어야 (그룹별 1위 여러 줄이면 그중 하나라도)
        return any(RANK1.search(ln) and not_low(ln) and _a2o_in(ln, mem) for ln in lines)
    return True


def vote_wins(store):
    """투표 앱·방송사 공식 글(xo:) 중 A2O SOUL이 나오는 투표 글 → 리트윗 후보 (최근 20개, 결과 글은 A2O SOUL 1위일 때만)"""
    out = []
    names = [str(x) for m_ in (read_yml("members.yml").get("members") or []) for x in (m_.get("name"), m_.get("ko")) if x and len(str(x)) >= 2]
    mem = re.compile(r"#(" + "|".join(re.escape(n.replace(" ", "")) for n in names) + r")\b", re.I) if names else None
    for pid, m in (store.get("posts") or {}).items():
        c = m.get("caption") or ""
        if pid.startswith("xo:") and m.get("permalink") and m.get("timestamp") \
                and vote_win_ok(c, mem):
            out.append({"url": m["permalink"], "at": kst_datetime(m["timestamp"]), "by": c.rsplit("— ", 1)[-1].strip() if "\n\n— " in c else ""})
    return sorted(out, key=lambda x: x["at"], reverse=True)[:20]


FANCAM_POST = re.compile(r"직캠|FANCAM|FAN\s?CAM|풀캠|FULL\s?CAM|페이스캠|FACE\s?CAM|세로캠|Choreo", re.I)
# 새 매체 계정 자동 찾기: 이름·소개에 이런 말이 있으면 매체로 봄 / 팬 계정 표시가 있으면 뺌
MEDIA_WORD = re.compile(r"뉴스|news|연예|enews|entertain|\bent\b|방송|broadcast|\btv\b|매거진|magazine|잡지|일보|신문|times|herald|press|media|미디어|디스패치|dispatch|스포츠|sports|기자|reporter|편집부|channel|채널", re.I)
MEDIA_FAN = re.compile(r"fan|팬|cut|컷|base|vote|투표|proxy|대리|양도|wts|nct|stan|덕", re.I)
X_AUTO_VERIFIED = False  # 목록에 없는 인증 계정 자동 찾기 검색 (X 비용 커서 꺼 둠)
# 생카·광고 검색에 걸린 투표 독려 글 (예: 무빗 연말 투표 '1위 광고' 리워드, '전광판 말고 이걸 투표하자' 글) — 투표앱 공식 계정의 리워드 광고 공지는 그대로
SUPPORT_VOTE = re.compile(r"투표(?!\s*(?:내역|인증))|\bvot(?:e|es|ing)\b|投票|打投|(?<!放)投(?!放|资|稿)|시위|\bprotest", re.I)  # '투표 내역 인증'은 나눔 조건이라 통과, 시위 트럭은 서포트 아님
SUPPORT_VOTE_OK = {"bigcchoice", "thekpop", "picnic_kr", "idolchamp_twt", "starplay_kr"}
# APP_VOTE_CALL_V1 (12/31): 투표앱 계정 글도 '투표하세요'로 표를 모으는 글이면 광고 아님 (피크닠 2월 생일 투표가 한성 생일 광고로 들어옴) — 이미 뽑혀서 광고가 정해진 글(우승·축하·송출 안내)은 그대로
APP_VOTE_CALL = re.compile(r"투표\s?(?:하세요|해\s?주세요|하러|마감|오픈|OPEN|시작|진행\s?중)|\bvote\s+(?:for|now)\b", re.I)
APP_VOTE_WON = re.compile(r"축하|우승|당첨|달성|결과|광고가\s?진행|송출\s?(?:공지|안내)|리워드\s?기간|디자인.{0,6}모집|winner|congrat", re.I)


# 개인 굿즈 나눔(온라인 추첨·신청 폼)·나눔용 굿즈 제작 광고 — 안 모음. 생카·광고·공연 현장 글에 나눔 얘기가 같이 있는 건 그대로 (NO_GIVEAWAY_V1 12/23)
GIVEAWAY = re.compile(r"give\s?away|나눔|แจก|無料配布|无料", re.I)
GIVEAWAY_OK = re.compile(r"현장|생일\s?카페|생카|카페|caf[eé]|coffee|咖啡|カフェ|광고|전광판|\bLED\b|billboard|現地|现场", re.I)


RENTAL = re.compile(r"대여|렌탈|렌트|\brental\b|대리\s?(?:구매|응모|티켓)|티켓\s?양도", re.I)  # 카메라·폰 대여 광고 등 (NO_RENTAL_V1 12/24)


def same_support(text, own, have):
    """이미 넣은 글을 인용한 후속 글(예: '배너 게시됐어요')이면 True — 같은 서포트가 새 글로 또 뜨지 않게."""
    return any(i != str(own) and i in have for i in re.findall(r"status/(\d{15,})", text or ""))


def not_support(author, text):
    """생카·광고 글이 아니라 투표 독려·개인 나눔 글이면 True (트윗 초안 페이지 '새 생카·광고 글'·알림에서 뺌)."""
    import unicodedata
    n_ = unicodedata.normalize("NFKC", re.sub(r"https?://\S+", "", text or ""))  # 𝓖iveaway 같은 꾸밈 글자도
    if RENTAL.search(n_):
        return True
    if GIVEAWAY.search(n_) and not GIVEAWAY_OK.search(n_):
        return True
    if (author or "").lower() in SUPPORT_VOTE_OK and APP_VOTE_CALL.search(n_) and not APP_VOTE_WON.search(n_):
        return True
    return (author or "").lower() not in SUPPORT_VOTE_OK and bool(SUPPORT_VOTE.search(re.sub(r"https?://\S+", "", text or "")))


A2O_MENTION = re.compile(r"A2O[\s_]?SOUL|A2OSOUL|에이투오\s?소울|에이투오소울|@a2o\.soul\b", re.I)  # @a2o.soul = 공식 인스타 태그


def official_extract(caption, posted, today):
    """음방·투표 앱 공식 계정 글: 본문에 A2O SOUL이 있고 투표 기간이 읽히면 링크가 없어도 바로 반영.
    (A2O SOUL이 후보인지 본문에 없는 일반 투표는 빼기)"""
    head = " ".join([ln for ln in (caption or "").splitlines() if ln.strip()][:2])
    if not A2O_MENTION.search(caption or "") or re.search(r"결과|RESULTS?\b|WINNERS?\b|발표합니다", head, re.I):
        return []  # A2O SOUL 없는 일반 투표, 첫 줄이 '결과 발표'인 글(이미 끝난 투표)은 빼기
    return [{**i, "confidence": max(i["confidence"], 0.9)} if i["kind"] == "vote" and i.get("end") else i
            for i in rules.extract(caption, posted, today) if i["kind"] in ("vote", "nominee", "radio")]

def nominees(today):
    """음방 1위 후보 (공식 글에서 자동, 최근 2주) — 이번 주 음방 표시·알림용"""
    out = {}
    for post in (load_json("announcements.json", {}).get("posts") or {}).values():
        for i in post.get("items", []):
            if i.get("kind") == "nominee" and i.get("date") and i.get("show") and i["date"] >= (date.fromisoformat(str(today)) - timedelta(days=14)).isoformat():
                out.setdefault((i["date"], i["show"]), {"date": i["date"], "show": i["show"], "url": post.get("permalink")})
    return sorted(out.values(), key=lambda x: x["date"])


PAST_DAYS = 120  # 지난 일정을 달력에 남기는 기간
IG_POST = re.compile(r"^https://(www\.)?instagram\.com/(p|reel)/[\w-]+/?")


def profile_history(m):
    out = []
    for h in m.get("profile_history") or []:
        item = {"label": str(h.get("label") or "")}
        if h.get("photo") and local_img(h["photo"]):
            item["photo"] = local_img(h["photo"])
        elif h.get("instagram") and IG_POST.match(str(h["instagram"])):
            item["instagram"] = str(h["instagram"])
        else:
            continue
        out.append(item)
    return out


def in_unit(member, video):
    """제목에 멤버가 속했던 연습생 유닛(LTB·HTB)이 있고, 그 시기에 소속이었는지."""
    # 'A2O LTB DAVID'처럼 유닛 뒤에 다른 사람 이름이 붙은 개인 영상은 유닛 전체로 보지 않음
    if re.search(r"\b(?:LTB|HTB|LTG|HTG)\s+(?!A2O\b)[A-Z]{2,}\b", video["title"]):
        return False
    day = kst_date(video.get("published_at"))
    for u in member.get("units") or []:
        if (re.search(rf"\b{re.escape(str(u['unit']))}\b", video["title"])
                and day >= str(u.get("since") or "") and day <= str(u.get("until") or "9999")):
            return True
    return False


def classify(cfg, title, duration_s):
    """(category, member)"""
    if FANCAM_PATTERN.search(title):
        found = detect_members(cfg, title)
        return "fancam", (found[0] if len(found) == 1 else "")
    if duration_s is not None and duration_s <= 60:  # 쇼츠
        return "content", ""
    t = title.upper()
    if "TEASER" in t or "티저" in title:
        return "content", ""
    if "M/V" in t or re.search(r"\bMV\b", t) or "MUSIC VIDEO" in t:
        return "mv", ""
    return "content", ""



# ---------- 응원법·음방 회차·기록 ----------

FANCHANT = re.compile(r"fan\s?chant|응원법", re.I)
SHOW_WEEKDAY = {"SHOW K-POP": 0, "더쇼": 1, "쇼챔피언": 2, "엠카운트다운": 3, "뮤직뱅크": 4, "음악중심": 5, "인기가요": 6}


def song_of(title):
    m = re.search(r"['‘’\"“”＜<]([^'‘’\"“”＞>]{2,40})['‘’\"“”＞>]", title)
    return m.group(1).strip() if m else ""


def broadcast_date(title):
    """제목 속 방송일: 2026.10.15 / _2026.10.15 / 261021 (YYMMDD)."""
    m = re.search(r"(20\d\d)[./-](\d{1,2})[./-](\d{1,2})", title)
    if m:
        y, mo, d = map(int, m.groups())
    else:
        m = re.search(r"(?<!\d)(2\d)(0[1-9]|1[0-2])([0-3]\d)(?!\d)", title)
        if not m:
            return None
        y, mo, d = 2000 + int(m.group(1)), int(m.group(2)), int(m.group(3))
    try:
        return date(y, mo, d).isoformat()
    except ValueError:
        return None



def other_group_only(title):
    """'[최초공개] A2O LITE - NEON | WELCOME TO SOULITE From A2O SOUL A2O LITE' 처럼
    앞부분(출연자)에 A2O LITE만 있고 A2O SOUL은 없는 영상 (뒤의 행사 이름에만 SOUL이 들어간 경우)."""
    head = re.split(r"\s[|l]\s", title)[0]
    return bool(re.search(r"A2O\s*LITE|에이투오\s*라이트", head, re.I)) and not re.search(r"A2O\s*SOUL|에이투오\s*소울", head, re.I)


DISCOVER_SKIP = re.compile(r"reaction|리액션|cover|커버", re.I)


def discovered_ok(cfg, reg):
    """자동 찾기(discover)로 등록한 방송사 라디오·예능·출근길 영상 중 지금 규칙에도 맞는 것만 (리액션·커버 제외)."""
    if not reg.get("discovered") or DISCOVER_SKIP.search(reg["title"]):
        return False
    disc = cfg.get("discover") or {}
    rules_ = disc.get("rules") or ([{"query": disc["query"], "channels": disc.get("channels")}] if disc.get("query") else [])
    if not re.search(GROUP_PATTERN, reg["title"], re.I):
        return False
    for r in rules_:
        if r.get("title") and not re.search(r["title"], reg["title"], re.I):
            continue
        if r.get("channels") and not re.search(r["channels"], reg.get("channel_title") or "", re.I):
            continue
        return True
    return False


def found_bc(cfg, reg):
    """자동 찾기로 찾은 영상이 방송사 채널(targets.yml discover의 notify 규칙 channels)에서 나온 것인지 — 아니면 사이트에만 싣고 알림·트윗은 안 함."""
    disc = cfg.get("discover") or {}
    for r in disc.get("rules") or []:
        if r.get("notify") and r.get("channels") and re.search(r["channels"], reg.get("channel_title") or "", re.I):
            return True
    return False


def other_trainee_only(cfg, title):
    """'A2O LTB DAVID, A2O LTG OA ...'처럼 유닛 뒤에 이름이 붙었는데 그 이름이 소울 멤버(별칭 포함)가 아닌 영상."""
    names = re.findall(r"\b(?:LTB|HTB)\s+([A-Z][A-Z\-]+)\b", title)
    if not names:
        return False
    known = set()
    for m in cfg["members"]:
        known |= {m["name"].upper()} | {str(a).upper() for a in m.get("aliases") or []}
    return not any(n in known for n in names)


def era_list(cfg):
    """활동 = info.yml 앨범의 활동곡(focus), 발매일 순."""
    out = []
    for a in cfg["info"]["albums"]:
        for f in a.get("focus") or []:
            if a["date"]:
                out.append((a["date"], f))
    return sorted(out)


def era_of(eras, v):
    """제목에 활동곡 이름이 있으면 그 활동, 없으면 올라온 날짜 기준 그때 활동."""
    title = v["title"].lower()
    for _, name in reversed(eras):
        if name.lower() in title:
            return name
    d = kst_date(v.get("published_at"))
    cur = ""
    for start, name in eras:
        if d >= start:
            cur = name
    return cur


def build_episodes(videos, slim):
    """음방 회차별 무대·직캠: (방송, 방송일)로 묶음. 제목에 방송일이 있는 영상만 (쇼츠·1분직캠 등은 제외)."""
    eps = {}
    for v in videos:
        show = v["show"]
        if show == "M2" and re.search(r"MCOUNTDOWN|엠카", v["title"], re.I):
            show = "엠카운트다운"
        if show not in SHOW_WEEKDAY or v["short"]:
            continue
        d = broadcast_date(v["title"])
        if not d:
            continue
        ep = eps.setdefault((show, d), {"show": show, "date": d, "ep": "", "videos": []})
        m = re.search(r"EP\.?\s?(\d+)", v["title"], re.I)
        if m and not ep["ep"]:
            ep["ep"] = m.group(1)
        ep["videos"].append(v)
    out = []
    for ep in sorted(eps.values(), key=lambda e: e["date"], reverse=True):
        # 무대(풀캠 포함) 먼저, 단체 직캠, 멤버 직캠 순
        ep["videos"].sort(key=lambda v: (v["category"] == "fancam", bool(v["member"]), v["member"], v["published_at"] or ""))
        out.append({**ep, "videos": [{k: v[k] for k in slim} for v in ep["videos"]]})
    return out



def anniversaries(debut):
    """데뷔 100일 단위(1000일까지) + 매년 데뷔 기념일(5주년까지). 데뷔일이 1일째."""
    if not debut:
        return []
    d0 = date.fromisoformat(debut)
    out = [{"date": d0.isoformat(), "title": "🎉 데뷔", "key": "anniv_debut", "n": 0}]
    out += [{"date": (d0 + timedelta(days=n - 1)).isoformat(), "title": f"🎉 데뷔 {n}일", "key": "anniv_days", "n": n}
            for n in range(100, 1001, 100)]
    out += [{"date": d0.replace(year=d0.year + y).isoformat(), "title": f"🎉 데뷔 {y}주년", "key": "anniv_years", "n": y}
            for y in range(1, 6)]
    return [{**a, "type": "기념일", "auto": True, "anniv": True} for a in sorted(out, key=lambda a: a["date"])]


def build_timeline(cfg, videos, episodes, subs=()):
    """기록: 데뷔·발매·첫 음방(자동) + 조회수·구독자 돌파(수집 기록 기준) + info.yml records(직접 입력)."""
    items = []
    if cfg["debut_date"]:
        items.append({"date": cfg["debut_date"], "kind": "debut", "title": "데뷔", "key": "tl_debut"})
    for a in cfg["info"]["albums"]:
        if a["date"]:
            items.append({"date": a["date"], "kind": "release", "title": f"{a['type']} '{a['title']}' 발매".strip(),
                          "key": "tl_release", "type": a["type"], "name": a["title"]})
    firsts = {}
    for ep in episodes:
        firsts[ep["show"]] = min(firsts.get(ep["show"], ep["date"]), ep["date"])
    for show, d in firsts.items():
        items.append({"date": d, "kind": "show", "title": f"첫 {show} 무대", "key": "tl_first_show", "show": show})
    for v in videos:
        if v["category"] != "mv":
            continue
        ms = view_milestones(v["id"])
        pts = v["points"]
        for (_, a), (d, b) in zip(pts, pts[1:]):
            for m in ms:
                if a < m <= b and m >= 1_000_000:
                    items.append({"date": d, "kind": "views", "title": f"{song_of(v['title']) or 'MV'} MV {kr_num(m)}뷰 돌파",
                                  "url": f"https://youtu.be/{v['id']}", "key": "tl_views", "name": song_of(v["title"]) or "MV", "n": m})
    today = datetime.now(KST).date().isoformat()
    for a in anniversaries(cfg["debut_date"]):
        if a["date"] <= today:
            items.append({"date": a["date"], "kind": "anniv", "title": a["title"], "key": a["key"], "n": a["n"]})
    for pts in subs:
        for (_, a), (d, b) in zip(pts, pts[1:]):
            m = crossed(a, b, subscriber_milestones())
            if m:
                items.append({"date": d, "kind": "subs", "title": f"유튜브 구독자 {kr_num(m)} 돌파", "key": "tl_subs", "n": m})
    # 음방 1위: 공식 공지에서 자동 (같은 날·같은 음방은 하나)
    wins = set()
    for pid, post in (load_json("announcements.json", {}).get("posts") or {}).items():
        if not rules.win_post_ok(pid, post.get("caption")):  # 공식 글만, 지금 규칙으로 다시 (WIN_FIX_V2 — 투표 결과·리워드 글은 1위 아님)
            continue
        for i in post.get("items", []):
            if i.get("kind") == "win" and i.get("date") and (i["date"], i.get("show")) not in wins:
                wins.add((i["date"], i.get("show")))
                items.append({"date": i["date"], "kind": "win", "title": i["title"], "key": "tl_win", "show": i.get("show"),
                              "url": post.get("permalink")})
    for w in cfg["info"]["wins"]:  # 직접 입력한 1위 — 공식 공지에서 이미 잡혔으면 그 항목에 사진·회차·해시태그 등을 합침
        extra = {k: w[k] for k in ("ep", "url", "image", "image_post", "tags", "og", "encore", "speech") if w.get(k)}
        same = next((x for x in items if x.get("kind") == "win" and x["date"] == w["date"] and x.get("show") == w["show"]), None)
        if same:
            same.update(extra)
            continue
        wins.add((w["date"], w["show"]))
        items.append({"date": w["date"], "kind": "win", "title": f"{w['show']} 1위", "key": "tl_win", "show": w["show"], **extra})
    for x in cfg["info"]["records"]:
        items.append({"date": x["date"], "kind": "record", "title": x["title"], "url": x["url"]})
    seen, out = set(), []
    for it in sorted(items, key=lambda x: x["date"], reverse=True):
        if (it["date"], it["title"]) not in seen:
            seen.add((it["date"], it["title"]))
            out.append(it)
    return out


# ---------- 돌파 기준 ----------

# 한 번만 따로 챙기는 돌파 기준 (영상 ID → 조회수) — 지난 총공 목표였던 Dancing in the Dark 450만
EXTRA_VIEW_MILESTONES = {"JPJokqIoIJI": [4_500_000]}


def view_milestones(vid=None):
    ms = [100_000, 500_000]
    ms += [n * 1_000_000 for n in range(1, 10)]
    ms += [n * 10_000_000 for n in range(1, 10)]
    ms += [n * 100_000_000 for n in range(1, 21)]
    return sorted(set(ms + EXTRA_VIEW_MILESTONES.get(vid, [])))


def subscriber_milestones():
    return [n * 100_000 for n in range(1, 100)]


def crossed(prev, cur, milestones):
    if prev is None or cur is None:
        return None
    hit = [m for m in milestones if prev < m <= cur]
    return hit[-1] if hit else None


def next_milestone(v):
    return next((m for m in view_milestones() if m > (v or 0)), None)


def kr_num(n):
    if n >= 100_000_000:
        return f"{n / 100_000_000:g}억"
    if n >= 10_000:
        return f"{n / 10_000:g}만"
    return f"{n:,}"


# ---------- 공통 ----------

def pc_events(store, days=10):
    """판매처 공지(팬싸 응모 특전·럭키드로우) → 새 포카 소식: 어디서 · 무슨 포카 · 몇 종 · 기간 · 공지 링크.
    카드 사진은 템플릿이 나오는 대로 포카 도감에 들어가고, 여기는 '이런 포카가 새로 생겼다'만 알려 줌."""
    out, now = [], datetime.now(KST)
    for k, p in (store.get("posts") or {}).items():
        if not k.startswith("xv:"):
            continue
        cap = p.get("caption") or ""
        line = next((ln for ln in cap.splitlines() if re.search(r"포토\s?카드", ln) and re.search(r"\d{1,2}\s*종", ln)), "")
        if not line or not p.get("timestamp"):
            continue
        at = kst_datetime(p["timestamp"])
        if now - datetime.fromisoformat(at).replace(tzinfo=KST) > timedelta(days=days):
            continue
        lucky = bool(re.search(r"럭키\s?드로우|lucky draw", cap, re.I))
        place = re.search(r"장소\s*[:：]\s*([^\n]+?)(?:\s+\d층|\s*\n|$)", cap)
        period = re.search(r"기간\s*[:：]?\s*(\d{4})\.(\d{1,2})\.(\d{1,2})[^~\n]*~\s*(?:(\d{4})\.)?(\d{1,2})\.(\d{1,2})", cap)
        count = max(int(x) for x in re.findall(r"(\d{1,2})\s*종", line))
        tags = [w for w, pat in (("unrel", r"미공개"), ("selfie", r"셀카|셀피"), ("excl", r"단독")) if re.search(pat, line)]
        out.append({"vendor": p.get("vendor") or "", "place": place.group(1).strip() if place else "",
                    "kind": "lucky" if lucky else "pob", "count": count, "tags": tags,
                    "start": f"{int(period.group(2))}/{int(period.group(3))}" if period else "",
                    "end": f"{int(period.group(5))}/{int(period.group(6))}" if period else "",
                    "url": p.get("permalink") or "", "at": at})
    return sorted(out, key=lambda e: e["at"], reverse=True)


def kst_datetime(iso):
    """ISO(UTC) → 'YYYY-MM-DD HH:MM' (KST)."""
    if not iso:
        return ""
    return datetime.fromisoformat(iso.replace("Z", "+00:00").replace("+0000", "+00:00")).astimezone(KST).strftime("%Y-%m-%d %H:%M")


APPROVE_LINE = re.compile(r"^\s*[-*]\s*\[[xX]\].*<!--\s*key:(.+?)\s*-->")


def read_approvals(store):
    """'자동 수집 확인 필요' 이슈에서 체크(☑)한 항목 → store['approved']에 저장 (워크플로가 이슈 본문을 APPROVALS_FILE로 넘김)."""
    path = os.environ.get("APPROVALS_FILE")
    if not path or not os.path.exists(path):
        return False
    keys = [m.group(1) for ln in open(path, encoding="utf-8").read().splitlines() if (m := APPROVE_LINE.match(ln))]
    have = store.setdefault("approved", [])
    new = [k for k in keys if k not in have]
    have.extend(new)
    if new:
        print(f"[공지] 이슈에서 체크한 항목 {len(new)}개 반영")
    return bool(new)


def auto_items(today):
    """announcements.json → (자동 반영 일정, 공지 정보, 확인 필요 목록)."""
    store = load_json("announcements.json", {})
    if read_approvals(store):
        save_json("announcements.json", store)
    approved = set(store.get("approved") or [])
    events, notices, pending, votes, prerecs = [], [], [], [], []
    seen_ev, seen_pend, seen_vote = set(), set(), set()
    fans = {str(u).lstrip("@").lower() for u in (read_yml("targets.yml").get("x_fans") or [])}
    for pid, post in sorted(store.get("posts", {}).items(), key=lambda kv: kv[1].get("timestamp") or "", reverse=True):
        posted = kst_datetime(post.get("timestamp"))[:10]
        if pid.startswith("xf:") and (post.get("permalink") or "").split("/")[3:4] and post["permalink"].split("/")[3].lower() not in fans:
            continue  # 목록에서 뺀 팬 계정 글은 안 씀
        for i in post.get("items", []):
            akey = f"{pid}|{i.get('date') or ''}|{i['title']}"
            if akey in approved:  # 이슈에서 체크 → 확인된 항목으로
                i = {**i, "confidence": 1.0, "title": i["title"].replace("[팬 계정] ", "")}
            row = {**i, "post": post.get("permalink"), "posted": posted, "label": announce.KINDS.get(i["kind"], "기타"), "key": akey}
            future = (i.get("end_date") or i.get("date") or "9999") >= today
            # 팬 계정 투표 글: 마감 시각까지 읽히면 승인 없이 '팬 계정 제보' 표시로 바로 투표 칸에
            if (i["kind"] == "vote" and pid.startswith("xf:") and akey not in approved and i.get("end")
                    and i["end"] >= now_kst_str() and (i["end"], i["title"]) not in seen_vote):
                seen_vote.add((i["end"], i["title"]))
                title = i["title"].replace("[팬 계정] ", "")
                votes.append({"show": i.get("show") or "", "title": title if not i.get("show") else title.replace(i["show"], "").strip(),
                              "app": i.get("app") or "", "start": i.get("start") or i["end"], "end": i["end"],
                              "url": i.get("url") or post.get("permalink"), "source": post.get("permalink"), "auto": True, "fan": True})
                continue
            if i["confidence"] < announce.AUTO_CONFIDENCE:
                key = (i.get("date"), i["title"])
                # 날짜 없는 항목: 팬 계정 투표 독려 글은 확인할 게 없어서 빼고, 나머지도 올라온 지 2일 지나면 뺌
                # 날짜 없는 '기타'(사진·비하인드·컨셉 포토 공개 등)는 일정이 아니라 뺌 — 12/7 멤버십 Year Book 사진 공개가 일정 후보로 뜨던 문제
                if not i.get("date") and i["kind"] == "other":
                    continue
                if not i.get("date") and (pid.startswith("xf:") and i["kind"] == "vote"
                                          or posted < (date.fromisoformat(today) - timedelta(days=2)).isoformat()):
                    continue
                if future and key not in seen_pend and posted >= (date.fromisoformat(today) - timedelta(days=30)).isoformat():
                    seen_pend.add(key)
                    pending.append(row)
                continue
            if i["kind"] == "prerec":  # 사전녹화 신청 (신청 시간·링크)
                if i.get("end") and i["end"] >= now_kst_str() and i["confidence"] >= announce.AUTO_CONFIDENCE:
                    prerecs.append({"show": i.get("show") or "", "record": i.get("date"), "start": i["start"], "end": i["end"],
                                    "url": i.get("url"), "source": post.get("permalink")})
                continue
            if i["kind"] == "vote":  # 투표: 응원 탭 투표 카드·캘린더로 (기간·링크)
                if i["title"].endswith(" 투표") or i["title"] == "투표" or not i.get("app"):  # 예전에 뽑아 둔 글도 지금 규칙(투표 이름·앱)으로 다시
                    try:
                        pd_ = datetime.fromisoformat((post.get("timestamp") or "").replace("Z", "+00:00")).astimezone(KST).date()
                        re_ = rules.vote_items(post.get("caption") or "", pd_)
                        if re_ and re_[0].get("end") == i.get("end"):
                            i = {**i, "title": re_[0]["title"], "app": i.get("app") or re_[0]["app"]}
                    except (ValueError, TypeError):
                        pass
                vk = (i.get("end"), i.get("show") or i["title"], i.get("app") or "")  # 같은 방송·같은 마감이면 같은 투표 (공지가 여러 번 올라와도 하나)
                if i.get("end") and i["end"] >= now_kst_str() and vk not in seen_vote:
                    seen_vote.add(vk)
                    votes.append({"show": i.get("show") or "", "title": i["title"] if not i.get("show") else i["title"].replace(i["show"], "").strip(),
                                  "app": i.get("app") or rules.VOTE_APP_ACCOUNTS.get((re.search(r"x\.com/([^/]+)/status", post.get("permalink") or "") or [None, ""])[1].lower(), ""),
                                  "start": i.get("start") or i["end"], "end": i["end"],
                                  "url": i.get("url") or post.get("permalink"), "source": post.get("permalink"), "auto": True})
                continue
            if i["kind"] == "nominee":  # 1위 후보는 이번 주 음방 표시·알림으로만 (nominees())
                continue
            if i["kind"] == "win" and not rules.win_post_ok(pid, post.get("caption")):  # WIN_FIX_V2: 음방 1위는 공식 글만 — 투표 결과·리워드 글이 달력에 '1위'로 뜨지 않게
                continue
            past_from = (date.fromisoformat(today) - timedelta(days=PAST_DAYS)).isoformat()
            if i.get("date") and i["date"] >= past_from and (i["date"], i["title"]) not in seen_ev:
                seen_ev.add((i["date"], i["title"]))
                events.append({"date": i["date"], "time": i.get("time"), "type": row["label"], "title": i["title"],
                               "url": i.get("url") or post.get("permalink"), "auto": True,
                               **({"short": i["short"]} if i.get("short") else {})})
            if i["kind"] in ("ticket", "merch", "release", "concert", "fanmeeting", "event") and future:
                notices.append(row)
    prerecs.sort(key=lambda x: x["start"])
    notices.sort(key=lambda x: (x.get("date") or "9999", x.get("time") or "99:99"))
    return events, notices[:20], pending, votes, prerecs


def _live_url(show):
    """오늘 방송의 유튜브 라이브·프리미어 주소 (data/show_live.json, find_show_live가 찾아 둠)"""
    p = DATA / "show_live.json"
    if not p.exists():
        return ""
    x = (json.loads(p.read_text("utf-8")) or {}).get(show) or {}
    return x.get("url") if x.get("date") == datetime.now(KST).date().isoformat() else ""


def find_show_live(cfg, now):
    """음방 당일(방송 3시간 전 ~ 3시간 뒤) yt_channel 채널의 예정·진행 중 라이브(프리미어 포함) 주소 찾기 — 30분마다, API 2유닛"""
    p = DATA / "show_live.json"
    st = json.loads(p.read_text("utf-8")) if p.exists() else {}
    today = now.date().isoformat()
    for x in cfg["info"].get("show_live") or []:
        ch = x.get("yt_channel")
        if not ch:
            continue
        evs = [e for e in cfg["events"] if e.get("date") == today and x["show"] in (e.get("title") or "") and re.fullmatch(r"\d{2}:\d{2}", str(e.get("time") or ""))]
        if not evs or not any(abs((datetime.fromisoformat(f"{today}T{e['time']}:00+09:00") - now).total_seconds()) <= 3 * 3600 for e in evs):
            continue
        cur = st.get(x["show"]) or {}
        if cur.get("date") == today and cur.get("url") and now - datetime.fromisoformat(cur["at"]) < timedelta(minutes=30):
            continue
        try:
            ids = [v["id"] for v in youtube.fetch_uploads("UU" + ch[2:], max_pages=1)[:15]]
            vids = youtube.fetch_videos(ids)
            cands = [(vid, v) for vid, v in vids.items() if v.get("live_status") in ("upcoming", "live")
                     and kst_datetime(v.get("scheduled_start") or v.get("published_at"))[:10] == today]
        except Exception as e:  # noqa: BLE001
            print(f"[생방송 링크] {x['show']} 실패: {str(e)[:100]}")
            continue
        if cands:
            vid = sorted(cands, key=lambda c: c[1].get("scheduled_start") or "")[0][0]
            st[x["show"]] = {"date": today, "url": f"https://www.youtube.com/watch?v={vid}", "at": now.isoformat(timespec="minutes")}
            print(f"[생방송 링크] {x['show']}: {vid}")
        else:
            st[x["show"]] = {**cur, "at": now.isoformat(timespec="minutes")} if cur.get("date") == today else {"date": "", "at": now.isoformat(timespec="minutes")}
            print(f"[생방송 링크] {x['show']}: 아직 없음")
    p.write_text(json.dumps(st, ensure_ascii=False, indent=1) + "\n")


SITE_DIR_TW = Path(__file__).resolve().parent.parent / "site" / "img" / "tw"


def youtube_upcoming(registry, today):
    """예정된 유튜브 라이브·프리미어 → 일정."""
    out = []
    for vid, reg in registry.get("videos", {}).items():
        if reg.get("live_status") != "upcoming" or not reg.get("scheduled_start"):
            continue
        when = kst_datetime(reg["scheduled_start"])
        if when[:10] >= today:
            out.append({"date": when[:10], "time": when[11:], "type": "라이브", "title": reg.get("title", ""),
                        "url": f"https://www.youtube.com/watch?v={vid}", "auto": True})
    return out


def kst_date(iso):
    """ISO(UTC) → KST 날짜 문자열. 없으면 빈 문자열."""
    if not iso:
        return ""
    return datetime.fromisoformat(iso.replace("Z", "+00:00")).astimezone(KST).date().isoformat()


def load_json(name, default):
    p = DATA / name
    return json.loads(p.read_text("utf-8")) if p.exists() else default


def save_json(name, obj):
    DATA.mkdir(exist_ok=True)
    (DATA / name).write_text(json.dumps(obj, ensure_ascii=False, indent=1, sort_keys=True) + "\n", "utf-8")


def resolve_video(cfg, registry, vid, overrides):
    reg = registry["videos"][vid]
    ov = overrides.get(vid, {})
    cat, member = classify(cfg, reg["title"], reg.get("duration_s"))
    if cat == "mv" and cfg["mv_channels"] and reg.get("channel_id") not in cfg["mv_channels"]:
        cat = "content"
    cat = ov.get("category") or cat
    if cat != "fancam":
        return cat, ""
    if ov.get("member"):
        return cat, ov["member"]
    found = detect_members(cfg, reg["title"])
    return cat, (found[0] if len(found) == 1 else "")


# ---------- 수집 ----------

def purge_unofficial(cfg, registry, history, channel_ids):
    """등록 채널 밖의 영상(예전 검색 수집분 등)을 registry·history에서 제거."""
    keep_ids = {v["id"] for v in cfg["videos"]}
    drop = [vid for vid, reg in registry["videos"].items()
            if vid not in keep_ids and reg.get("channel_id") not in channel_ids and not reg.get("discovered")]
    for vid in drop:
        registry["videos"].pop(vid)
        history.pop(f"yt:{vid}", None)
    for k in ("search_scan", "channel_subs"):
        registry.pop(k, None)
    return len(drop)


def collect(cfg, rescan=False):
    registry = load_json("registry.json", {})
    for k in ("videos", "channels", "instagram", "handles"):
        registry.setdefault(k, {})
    history = load_json("history.json", {})
    now = datetime.now(KST)
    today = now.date().isoformat()
    events = []  # 알림 문구

    def record(key, metric, value):
        """오늘 값을 저장하고, 저장 직전의 최신 값을 돌려줌."""
        if value is None:
            return None
        series = history.setdefault(key, {}).setdefault(metric, {})
        prev = series[max(series)] if series else None
        series[today] = value
        return prev

    # 채널 ID 확정 (handle → id, 결과 캐시)
    channels = {}
    for c in cfg["channels"]:
        cid = c.get("id")
        if not cid and c.get("handle"):
            h = c["handle"].lstrip("@")
            cid = registry["handles"].get(h) or youtube.resolve_handle(h)
            if not cid:
                print(f"[YT] 핸들을 찾을 수 없음: @{h}")
                continue
            registry["handles"][h] = cid
        channels[cid] = c

    # 채널 지표 + 업로드 자동 등록
    # 처음(또는 --rescan)에는 업로드 전체를 훑고, 이후엔 직전 스캔의 최신 업로드 3일 전까지만 확인
    scan = registry.setdefault("scan", {})
    if rescan:
        scan.clear()
    for cid, d in youtube.fetch_channels(channels).items():
        registry["channels"][cid] = {"title": d["title"]}
        prev = record(f"ch:{cid}", "subscribers", d["subscribers"])
        record(f"ch:{cid}", "views", d["views"])
        if channels[cid].get("kpi"):
            m = crossed(prev, d["subscribers"], subscriber_milestones())
            if m:
                events.append(f"🎉 {d['title']} 유튜브 구독자 {kr_num(m)} 돌파!")
        pattern = compile_filter(cfg, channels[cid].get("filter"))
        # 필터(멤버 표기 포함)가 바뀌면 그 채널은 자동으로 처음부터 다시 훑기
        sig = registry.setdefault("scan_filter", {})
        cur_sig = pattern.pattern if pattern else ""
        if sig.get(cid) != cur_sig:
            scan.pop(cid, None)
            sig[cid] = cur_sig
        since = None
        if scan.get(cid):
            since = (date.fromisoformat(scan[cid][:10]) - timedelta(days=3)).isoformat()
        uploads = youtube.fetch_uploads(d["uploads_playlist"], since=since)
        newest = max((u["published_at"] for u in uploads if u["published_at"]), default=None)
        if newest and newest > scan.get(cid, ""):
            scan[cid] = newest
        print(f"[YT] {d['title']}: 업로드 {len(uploads)}개 확인" + (f" ({since} 이후)" if since else " (전체)"))
        for up in uploads:
            if up["id"] in registry["videos"]:
                continue
            if pattern and not pattern.search(up["title"]):
                # 소속사 채널(filter: soul) 전체 스캔 때는 걸러진 제목을 로그에 남겨 필터 점검용으로
                if since is None and str(channels[cid].get("filter")).lower() == "soul":
                    print(f"[YT]   제외: {up['published_at'][:10] if up['published_at'] else '-'} {up['title']}")
                continue
            registry["videos"][up["id"]] = {"title": up["title"], "published_at": up["published_at"], "channel_id": cid}
            print(f"[YT] 새 영상: {up['title']}")
    for cid in set(channels) - set(registry["channels"]):
        print(f"[YT] 채널을 찾을 수 없음: {cid}")

    # 방송사 라디오·예능 출연 영상 + 출근길·퇴근길 영상 찾기 (검색 100유닛이라 몇 시간에 한 번)
    #   규칙마다 query로 검색 → 제목에 그룹명 + (title 정규식) + (channels 정규식)이 맞는 것만 등록
    #   처음 한 번(또는 규칙이 바뀌면)은 데뷔일부터 몇 페이지 훑어서 지난 영상도 채움
    disc = cfg.get("discover") or {}
    rules_ = disc.get("rules") or ([{"query": disc["query"], "channels": disc.get("channels")}] if disc.get("query") else [])
    if rules_:
        last = registry.get("discover_at")
        every = timedelta(hours=float(disc.get("every_hours", 6)))
        if rescan or not last or now - datetime.fromisoformat(last) >= every:
            title_re = re.compile(GROUP_PATTERN, re.I)
            sig = json.dumps(rules_, ensure_ascii=False, sort_keys=True)
            backfill = registry.get("discover_sig") != sig and cfg["debut_date"]
            since = (f"{cfg['debut_date']}T00:00:00Z" if backfill
                     else (now - timedelta(days=int(disc.get("days", 14)))).astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"))
            ok = True
            for r in rules_:
                ch_re = re.compile(r["channels"], re.I) if r.get("channels") else None
                t_re = re.compile(r["title"], re.I) if r.get("title") else None
                try:
                    found_s = youtube.search_videos(r["query"], published_after=since, pages=4 if backfill else 1)
                except Exception as e:  # noqa: BLE001
                    print(f"[YT] 검색 실패 ({r['query']}): {e}")
                    ok = False
                    continue
                for up in found_s:
                    if up["id"] in registry["videos"] or up["channel_id"] in channels:
                        continue
                    if not title_re.search(up["title"]) or (t_re and not t_re.search(up["title"])) \
                            or (ch_re and not ch_re.search(up["channel_title"])):
                        continue
                    registry["videos"][up["id"]] = {"title": up["title"], "published_at": up["published_at"],
                                                    "channel_id": up["channel_id"], "channel_title": up["channel_title"], "discovered": True}
                    print(f"[YT] 찾음: {up['channel_title']} — {up['title']}")
            if ok:
                registry["discover_at"] = now.isoformat(timespec="minutes")
                registry["discover_sig"] = sig

    # 등록된 공식 채널 영상과 targets.yml에 직접 적은 영상만 유지
    removed = purge_unofficial(cfg, registry, history, set(channels))
    if removed:
        print(f"[정리] 등록 채널이 아닌 영상 {removed}개 삭제")

    # 영상 지표
    overrides = {v["id"]: v for v in cfg["videos"]}
    inactive = {i for i, o in overrides.items() if o.get("active") is False}
    ids = (set(registry["videos"]) | set(overrides)) - inactive
    known_before = {i for i in ids if registry["videos"].get(i, {}).get("duration_s") is not None
                    or f"yt:{i}" in history}
    found = youtube.fetch_videos(sorted(ids))
    for vid, d in found.items():
        reg = registry["videos"].setdefault(vid, {})
        reg.pop("gone", None)  # 다시 공개되면 사이트에 다시 보이게
        reg.update({k: d[k] for k in ("title", "published_at", "channel_id", "channel_title", "duration_s",
                                      "live_status", "scheduled_start")})
        prev = record(f"yt:{vid}", "views", d["views"])
        for metric in ("likes", "comments"):
            record(f"yt:{vid}", metric, d[metric])

        cat, member = resolve_video(cfg, registry, vid, overrides)
        label = f"[{member or CATEGORIES[cat]}] {d['title']}"
        url = f"https://youtu.be/{vid}"
        if vid not in known_before and d["published_at"]:
            age = now - datetime.fromisoformat(d["published_at"].replace("Z", "+00:00"))
            if age <= timedelta(hours=NEW_VIDEO_ALERT_HOURS):
                events.append(f"🆕 새 영상 {label}\n{url}")
        if cat in ("mv", "fancam"):
            m = crossed(prev, d["views"], view_milestones(vid))
            if m:
                events.append(f"🎉 {label} 조회수 {kr_num(m)} 돌파!\n{url}")
    for vid in sorted(ids - set(found)):
        print(f"[YT] 영상을 찾을 수 없음(비공개/삭제?): {vid}")
        if vid in registry["videos"]:  # 사이트에서 숨김 (build: 기록도 하루 넘게 멈춘 경우만)
            registry["videos"][vid].setdefault("gone", now.date().isoformat())

    # 인스타
    if instagram.enabled():
        for username in cfg["instagram"]:
            try:
                d = instagram.fetch_account(username)
            except Exception as e:  # noqa: BLE001
                print(f"[IG] {username} 실패: {e}")
                continue
            registry["instagram"][username] = {"name": d["name"]}
            record(f"ig:{username}", "followers", d["followers"])
            record(f"ig:{username}", "media_count", d["media_count"])
    else:
        print("[IG] 토큰 없음 — 건너뜀")

    # 공식 공지(인스타·X) → 일정 후보. ANTHROPIC_API_KEY 있으면 AI, 없으면 규칙(rules.py)
    store = load_json("announcements.json", {})
    use_ai = announce.enabled()
    extract, limit = (None, 15) if use_ai else (rules.extract, 100)
    print(f"[공지] 추출 방식: {'AI' if use_ai else '규칙'}")
    if not use_ai and store.get("rules_version") != rules.RULES_VERSION:
        # 규칙이 바뀌면 최근 공지를 새 규칙으로 다시 읽기. 본문이 저장 안 된 옛 기록은 지우고 다시 받아옴
        posts = store.setdefault("posts", {})
        for pid, post in list(posts.items()):
            if post.get("caption"):
                ext = ((lambda c, p_, t_, v=post.get("vendor", ""): rules.fansign_items(c, p_, v)) if pid.startswith("xv:")
                       else fan_extract if pid.startswith("xf:") else official_extract if pid.startswith("xo:") else rules.extract)
                post["items"] = [i for i in ext(post["caption"], kst_datetime(post.get("timestamp")), today) if i["title"]]
            else:
                posts.pop(pid)
                if pid.startswith("x:"):
                    for st in (store.get("x") or {}).values():
                        st.pop("since_id", None)  # X는 최근 20개만 다시 (몇 센트)
                if pid.startswith("xv:"):
                    (store.get("x_vendors") or {}).pop("since_id", None)
                if pid.startswith("xf:"):
                    for st in (store.get("x_fans") or {}).values():
                        st.pop("since_id", None)
        store["rules_version"] = rules.RULES_VERSION
        print(f"[공지] 규칙 v{rules.RULES_VERSION}로 다시 처리")
    if instagram.enabled():
        for username in cfg["instagram"]:
            try:
                media = instagram.fetch_media(username)
            except Exception as e:  # noqa: BLE001
                print(f"[공지] IG {username} 게시물 조회 실패: {e}")
                continue
            # 피드·멤버 언급용 최근 게시물 (이미지는 저장하지 않음 — 본문·링크·반응 수만)
            registry.setdefault("ig_posts", {})[username] = [
                {"id": m["id"], "caption": (m.get("caption") or "")[:1000], "timestamp": m.get("timestamp"),
                 "permalink": m.get("permalink"), "likes": m.get("like_count"), "comments": m.get("comments_count"),
                 "images": ig_images(m)}
                for m in media]
            announce.run(media, store, today, kst_datetime, extract, limit)
            # 사진 모음: 예전 게시물까지 (이미지 주소는 며칠 뒤 만료돼서 매번 새로 받음)
            try:
                allm = instagram.fetch_media_pages(username)
                registry.setdefault("ig_photos", {})[username] = [
                    {"id": m["id"], "caption": (m.get("caption") or "")[:400], "timestamp": m.get("timestamp"),
                     "permalink": m.get("permalink"), "images": ig_images(m)} for m in allm if ig_images(m)]
                # 릴스(영상): 영상 탭 '인스타 릴스' 칸 — 썸네일 주소도 만료돼서 매번 새로
                registry.setdefault("ig_reels", {})[username] = [
                    {"id": m["id"], "caption": (m.get("caption") or "")[:300], "timestamp": m.get("timestamp"), "permalink": m.get("permalink"),
                     "thumb": m.get("thumbnail_url") or "", "likes": m.get("like_count"), "comments": m.get("comments_count")}
                    for m in allm if m.get("media_type") == "VIDEO" and m.get("permalink")]
                print(f"[IG] 사진 게시물 {len(registry['ig_photos'][username])}개 · 릴스 {len(registry['ig_reels'][username])}개 (전체 {len(allm)}개 중)")
            except Exception as e:  # noqa: BLE001
                print(f"[IG] {username} 사진 모음 조회 실패: {e}")
    # 매체 인스타: A2O SOUL 나오는 릴스만 (30분마다 — 계정마다 호출 1번)
    if instagram.enabled() and cfg["instagram_media"]:
        mst = store.setdefault("ig_media", {})
        sig = ",".join(v["username"] for v in cfg["instagram_media"])  # 계정 목록을 바꾸면 바로 다시 읽음
        if not mst.get("at") or mst.get("sig") != sig or now - datetime.fromisoformat(mst["at"]) >= timedelta(minutes=30):
            mst["at"], mst["sig"] = now.isoformat(timespec="minutes"), sig
            for v in cfg["instagram_media"]:
                u = v["username"]
                try:
                    media = instagram.fetch_media(u, limit=30)
                except Exception as e:  # noqa: BLE001
                    print(f"[IG 매체] {u} 못 읽음: {str(e)[:120]}")
                    continue
                hits = [m for m in media if m.get("media_type") == "VIDEO" and m.get("permalink")
                        and A2O_MENTION.search(m.get("caption") or "")]
                keep = {m["id"]: m for m in registry.setdefault("ig_media_reels", {}).get(u, [])}
                for m in hits:
                    keep[m["id"]] = {"id": m["id"], "caption": (m.get("caption") or "")[:300], "timestamp": m.get("timestamp"),
                                     "permalink": m["permalink"], "thumb": m.get("thumbnail_url") or "",
                                     "likes": m.get("like_count"), "comments": m.get("comments_count")}
                registry["ig_media_reels"][u] = sorted(keep.values(), key=lambda m: m.get("timestamp") or "", reverse=True)[:30]
                print(f"[IG 매체] {u}: 최근 {len(media)}개 중 A2O SOUL 릴스 {len(hits)}개")
    # 국내 음원 차트(멜론·지니·벅스·FLO 순위, 지니 재생·멜론 좋아요, 써클 디지털·스트리밍) — 1시간마다
    try:
        import kcharts
        chk = kcharts.load().get("checked")
        if not chk or now - datetime.fromisoformat(chk) >= timedelta(minutes=55):
            kcharts.run()
    except Exception as e:  # noqa: BLE001
        print(f"[음원차트] 실패: {str(e)[:120]}")
    # Spotify 나라별 일간 Top 200 (kworb) — 6시간마다
    try:
        import spotify_country
        chk = spotify_country.load().get("checked")
        if not chk or now - datetime.fromisoformat(chk) >= timedelta(hours=6):
            spotify_country.run()
    except Exception as e:  # noqa: BLE001
        print(f"[Spotify 나라별] 실패: {str(e)[:120]}")
    # iTunes 전 세계 앨범·곡 차트 (kworb, 나라별 순위 포함) — 3시간마다
    try:
        import itunes
        chk = itunes.load().get("checked")
        if not chk or now - datetime.fromisoformat(chk) >= timedelta(hours=3):
            itunes.run()
    except Exception as e:  # noqa: BLE001
        print(f"[iTunes] 실패: {str(e)[:120]}")
    # 라디오 선곡표에서 A2O SOUL 곡 찾기 — 3시간마다 (어제·오늘)
    try:
        import radio
        chk = radio.load().get("checked")
        if not chk or now - datetime.fromisoformat(chk) >= timedelta(hours=3):
            radio.run()
    except Exception as e:  # noqa: BLE001
        print(f"[라디오] 실패: {str(e)[:120]}")
    # 음방 생방송 링크 (유튜브 라이브·프리미어 주소가 방송마다 바뀌는 곳) — 방송 당일 30분마다
    try:
        find_show_live(cfg, now)
    except Exception as e:  # noqa: BLE001
        print(f"[생방송 링크] 실패: {str(e)[:120]}")
    # 앨범 판매량 (써클 주간 공식 + 한터 일차별) — 6시간마다
    try:
        import sales
        chk = sales.load().get("checked")
        if not chk or now - datetime.fromisoformat(chk) >= timedelta(hours=6):
            sales.run(xposts)
    except Exception as e:  # noqa: BLE001
        print(f"[판매량] 실패: {str(e)[:120]}")
    # X 읽기 줄이기: 새벽(1~7시 KST)엔 X 수집을 3시간에 한 번만 (X는 요청마다 읽기로 과금돼 10분마다 다 돌면 하루 1,500건 넘음)
    #   단, 음방 출연·사전녹화가 있는 날은 새벽에 사녹 공지가 올라오니 평소처럼 10분마다
    xgate = store.setdefault("x_gate", {})
    x_night = 1 <= now.hour < 7
    if x_night:
        try:
            last = json.loads((ROOT / "data" / "dashboard.json").read_text(encoding="utf-8"))
            today_s = f"{now:%Y-%m-%d}"
            sanok = any(e.get("date") == today_s and e.get("type") == "음방" for e in last.get("events") or []) \
                or any(str(x.get("record") or "")[:10] == today_s for x in last.get("prerecs") or [])
        except Exception:  # noqa: BLE001
            sanok = True  # 모르면 안전하게 평소대로
        if sanok:
            x_night = False
    x_turn = not x_night or not xgate.get("at") or now - datetime.fromisoformat(xgate["at"]) >= timedelta(hours=3)
    if xposts.enabled() and not x_turn:
        print(f"[X] 새벽·사녹 없는 날이라 건너뜀 (마지막 {xgate.get('at')})")
    # X가 센 날짜별 읽기 수(콘솔과 같은 값)를 3시간마다 받아 비용 카드에 씀
    if xposts.enabled() and (not xgate.get("usage_at") or now - datetime.fromisoformat(xgate["usage_at"]) >= timedelta(hours=3)):
        try:
            got = xposts.fetch_daily_usage()
            xgate["usage_at"] = now.isoformat(timespec="minutes")
            print("[X] 날짜별 읽기 수(X 기준): " + " · ".join(f"{d[5:]} {n}" for d, n in sorted(got.items())[-4:]))
        except Exception as e:  # noqa: BLE001
            print(f"[X] 사용량 조회 실패: {str(e)[:120]}")
    # 멤버 생일 전날 23시대: 팬덤 생일 해시태그 이벤트가 보통 전날 23시에 시작 → X에서 많이 쓰인 생일 태그를 찾아
    #   0시 생일 자동 트윗에 붙임 (members.yml birthday_tags에 그해 태그를 적어 두면 검색 안 함).
    #   생일마다 최대 2번: 23:20 이후 한 번, 못 찾으면 23:45 이후 한 번 더 (100개 읽기 ≈ $0.5)
    if xposts.enabled() and now.hour == 23 and now.minute >= 20:
        tmr = now + timedelta(days=1)
        bst = store.setdefault("bday_tags", {})
        for m in cfg["members"]:
            manual = {str(y): v for y, v in (m.get("birthday_tags") or {}).items()}
            if str(m.get("birthday") or "") != tmr.strftime("%m-%d") or manual.get(str(tmr.year)):
                continue
            st = bst.setdefault(f"{tmr.year}|{m['name']}", {})
            if st.get("tags") or st.get("tries", 0) >= 2 or (st.get("tries") and now.minute < 45):
                continue
            en = re.sub(r"[^A-Za-z0-9]", "", m["name"])
            ko = str(m.get("ko") or "")
            st["tries"] = st.get("tries", 0) + 1
            try:
                found = xposts.search_posts(f'({ko} OR {en}) has:hashtags -is:retweet -is:reply', max_results=100)
            except Exception as e:  # noqa: BLE001
                print(f"[생일 태그] {m['name']} 검색 실패: {str(e)[:120]}")
                continue
            import webpush  # noqa: E402 (생일 태그 때 그룹·곡 기본 태그 제외용)
            generic = {t.lower() for t in re.findall(r"#(\S+)", webpush.TAGS + " " + webpush.ERA_TAGS + " " + " ".join(webpush.SONG_TAGS.values()))}
            generic |= {en.lower(), ko.lower()}
            who = {}
            for post in found:
                for t in set(re.findall(r"#([0-9A-Za-z가-힣_\u3040-\u30ff\u4e00-\u9fff]+)", unicodedata.normalize("NFC", post["caption"]))):
                    tl = t.lower()
                    if tl in generic or not (en.lower() in tl or (ko and ko in t)):
                        continue  # 이 멤버 이름이 들어간 태그만 (예: #HAPPYLUCIENDAY, #세상을_비추는_루시엔)
                    who.setdefault(tl, [t, set()])[1].add(post["author"].lower())
            best = sorted((v for v in who.values() if len(v[1]) >= 3), key=lambda v: -len(v[1]))[:3]
            st["tags"] = [t for t, _ in best]
            st["at"] = now.isoformat(timespec="minutes")
            print(f"[생일 태그] {m['name']} {tmr.year}: {' '.join('#' + t for t in st['tags']) or '못 찾음'} (글 {len(found)}개)")
    # @A2O_SOUL 공식 계정만 10분마다, 판매처·매체·팬 정보·총공팀은 30분마다 (X는 빈 결과 요청도 읽기 1건으로 과금 — 12/8 기준 요청의 90%가 빈 결과)
    #   수집이 10분 간격이라 정확히 30분이면 40분으로 밀릴 수 있어 28분 기준
    x_slow = x_turn and (not xgate.get("slow_at") or now - datetime.fromisoformat(xgate["slow_at"]) >= timedelta(minutes=28))
    if xposts.enabled() and x_slow:
        xgate["slow_at"] = now.isoformat(timespec="minutes")
    if xposts.enabled() and x_turn:
        xgate["at"] = now.isoformat(timespec="minutes")
        xstate = store.setdefault("x", {})
        for username in cfg["x"]:
            st = xstate.setdefault(username, {})
            try:
                if not st.get("id"):  # setdefault는 인자를 매번 계산해서 사용자 조회($0.01)가 매번 나갔음
                    st["id"] = xposts.user_id(username)
                posts = xposts.fetch_posts(st["id"], username, since_id=st.get("since_id"))
            except Exception as e:  # noqa: BLE001
                print(f"[공지] X @{username} 조회 실패: {e}")
                continue
            print(f"[공지] X @{username} 새 글 {len(posts)}개")
            if posts:
                st["since_id"] = max(posts, key=lambda p: int(p["tweet_id"]))["tweet_id"]
                announce.run(posts, store, today, kst_datetime, extract, limit)
                for xp in posts:  # 사진 모음용 이미지 주소
                    if xp.get("images") and xp["id"] in store["posts"]:
                        store["posts"][xp["id"]]["images"] = xp["images"][:4]
            # 사진 모음: 예전 글까지 한 번 훑어 두고(X는 읽은 글 수만큼 과금), 이후엔 새 글의 사진만 더함
            xp_all = registry.setdefault("x_photos", {})
            if username not in xp_all:
                try:
                    xp_all[username] = xposts.fetch_photo_posts(st["id"], username)
                    print(f"[X] @{username} 사진 글 {len(xp_all[username])}개 (예전 글까지)")
                except Exception as e:  # noqa: BLE001
                    print(f"[X] @{username} 사진 모음 조회 실패: {e}")
            if username in xp_all:
                have = {x["id"] for x in xp_all[username]}
                xp_all[username] = [{"id": xp["id"], "caption": (xp.get("caption") or "")[:400], "timestamp": xp.get("timestamp"),
                                     "permalink": xp.get("permalink"), "images": xp["images"][:4]}
                                    for xp in posts if xp.get("images") and xp["id"] not in have] + xp_all[username]
        # 판매처(Mnet Plus·Makestar·Withmuu 등) 팬사인회·영통 공지 — 검색으로 A2O SOUL 관련 글만 (읽은 글 수만큼 과금)
        vendors = cfg.get("x_vendors") or []
        if vendors:
            vst = store.setdefault("x_vendors", {})
            names = {v["handle"].lower(): v["name"] for v in vendors}
            # 팬싸·영통 공지 + 럭키드로우·특전 포카 공지를 검색 한 번으로 (예전엔 따로 2번 → 요청 2배) — 받은 뒤 본문으로 나눔
            base = ("(\"A2O SOUL\" OR A2OSOUL OR A2O_SOUL OR 에이투오소울 OR \"에이투오 소울\") "
                    "(팬사인회 OR 사인회 OR 영상통화 OR 영통 OR fansign OR \"fan sign\" OR \"video call\" "
                    "OR 럭키드로우 OR \"럭키 드로우\" OR \"lucky draw\" OR 미공개 OR 포토카드) ")
            # 검색어는 512자 제한 → 판매처를 몇 개씩 나눠서 (바이트 기준, 한글 3바이트 — 509바이트 검색어가 400으로 실패한 적 있음)
            groups, cur = [], []
            for v in vendors:
                if cur and len(base.encode()) + len(" OR ".join("from:" + h for h in cur + [v["handle"]])) + 40 > 480:
                    groups.append(cur)
                    cur = []
                cur.append(v["handle"])
            if cur:
                groups.append(cur)
            got_v, failed_v = [], False
            if x_slow:
                for g in groups:
                    query = base + f"({' OR '.join('from:' + h for h in g)}) -is:retweet -is:reply"
                    try:
                        got_v += xposts.search_posts(query, since_id=vst.get("since_id"), media=True)  # 공지 이미지도 (날짜가 이미지에만 있을 때 읽으려고)
                    except Exception as e:  # noqa: BLE001
                        failed_v = True
                        print(f"[공지] X 판매처 검색 실패: {e}")
            fs_re = re.compile(r"팬사인회|사인회|영상통화|영통|fan ?sign|video call", re.I)
            posts = [p_ for p_ in got_v if fs_re.search(p_["caption"])]
            pc_posts = [p_ for p_ in got_v if not fs_re.search(p_["caption"])]
            if pc_posts:
                for post in pc_posts:
                    if post["id"] not in store["posts"]:
                        store["posts"][post["id"]] = {"caption": post["caption"], "permalink": post["permalink"],
                                                      "timestamp": post.get("timestamp"), "vendor": names.get(post["author"].lower(), post["author"]),
                                                      "pc_only": True}
            if x_slow:
                print(f"[공지] X 판매처 새 글 {len(posts)}개 · 포카 소식 {len(pc_posts)}개")
            if got_v and not failed_v:  # 한 묶음이라도 실패하면 since_id 그대로 (다음에 다시 읽게)
                vst["since_id"] = max(got_v, key=lambda p: int(p["tweet_id"]))["tweet_id"]
            if posts:
                for post in posts:
                    vendor = names.get(post["author"].lower(), post["author"])
                    # 본문에서 행사 날짜를 못 찾으면 공지 이미지 글자를 읽어 본문 뒤에 붙임
                    # 당첨 발표일도 이미지에만 있는 경우가 많아서, 날짜나 발표일 중 하나라도 없으면 읽음
                    its = rules.fansign_items(post["caption"], post.get("timestamp") or "", vendor)
                    if post.get("images") and (not any(i.get("date") for i in its) or not any(i.get("announce") for i in its)):
                        import ocr
                        txt = ocr.read_images(post["images"])
                        if txt:
                            post["caption"] = f"{post['caption']}\n\n[이미지]\n{txt}"
                            print(f"[OCR] {vendor} {post['permalink']} — 이미지 글자 {len(txt.splitlines())}줄")
                    announce.run([post], store, today, kst_datetime,
                                 lambda c, p_, t_, v=vendor: rules.fansign_items(c, p_, v), limit)
                    if post["id"] in store["posts"]:
                        store["posts"][post["id"]]["vendor"] = vendor
        # 모르는 판매처 찾기 — 목록에 없는 계정이 올린 'A2O SOUL 영통·팬싸 응모' 공지 (예티몰·카운팅스타처럼 놓친 곳)
        # 하루 한 번 (응모 기간이 보통 2~3일이라 이 이상 늘리면 놓침), since_id로 새 글만 (팬싸컷·양도 글은 빼서 읽는 글 수 줄임). 자동으로 일정에 넣진 않고 점검 이슈에 후보로
        dst = store.setdefault("x_vendor_discover", {})
        if vendors and (not dst.get("at") or now - datetime.fromisoformat(dst["at"]) >= timedelta(hours=24)):
            known_v = {v["handle"].lower() for v in vendors}
            q = ("(\"A2O SOUL\" OR A2OSOUL OR 에이투오소울 OR \"에이투오 소울\") (영상통화 OR \"video call\" OR 팬사인회 OR fansign) "
                 "(응모 OR 이벤트 OR EVENT OR 일시) -팬싸컷 -양도 -대리 -분철 -공구 -proxy -jastip -jasa -代行 -買取 -กดลุ้น -is:retweet -is:reply "
                 + " ".join("-from:" + h for h in list(known_v)[:12]))
            try:
                found = xposts.search_posts(q[:500], since_id=dst.get("since_id"), max_results=20)
                if found:
                    dst["since_id"] = max(found, key=lambda p: int(p["tweet_id"]))["tweet_id"]
                cands = dst.setdefault("candidates", {})
                for post in found:
                    if post["author"].lower() in known_v or not re.search(r"응모|EVENT|이벤트", post["caption"], re.I):
                        continue
                    # 대리 응모·구매대행 글, 이미 아는 판매처 행사를 옮긴 글은 빼기
                    if re.search(r"help (you )?(buy|apply)|apply (for you|service)|대행|代购|代行|買取|รับกด|jasa|jastip|proxy|팬싸컷|cut|front view|직캠|fancam", post["caption"], re.I) \
                            or any(v["name"].replace(" ", "").lower() in post["caption"].replace(" ", "").lower() for v in vendors if len(v["name"]) > 3):
                        continue
                    cands[post["id"]] = {"author": post["author"], "permalink": post["permalink"],
                                         "timestamp": post.get("timestamp"), "caption": post["caption"][:300]}
                # 2주 지난 후보는 지움
                cut_ = (now - timedelta(days=14)).isoformat()
                for k_ in [k_ for k_, v_ in cands.items() if (v_.get("timestamp") or "") < cut_]:
                    cands.pop(k_)
                dst["at"] = now.isoformat(timespec="minutes")
                print(f"[판매처 찾기] 새 글 {len(found)}개 · 후보 {len(cands)}개")
            except Exception as e:  # noqa: BLE001
                print(f"[판매처 찾기] 실패: {e}")
        # 매체·콘텐츠 계정 — 목록 계정이 A2O SOUL을 언급한 글 (10분마다, from: 검색이라 읽는 글 수가 적음)
        mst = store.setdefault("x_media", {})
        mposts = mst.setdefault("posts", {})
        mcands = mst.setdefault("candidates", {})
        mknown = {v["handle"].lower() for v in cfg["x_media"]}
        if cfg["x_media"] and (not mst.get("checked") or now - datetime.fromisoformat(mst["checked"]) >= timedelta(days=1)):
            try:  # 없는 아이디 확인 (하루 한 번)
                ok = xposts.users_exist([v["handle"] for v in cfg["x_media"]])
                mst["missing"] = sorted(v["handle"] for v in cfg["x_media"] if not ok.get(v["handle"].lower(), True))
                mst["checked"] = now.isoformat(timespec="minutes")
            except Exception as e:  # noqa: BLE001
                print(f"[매체] 아이디 확인 실패: {e}")
        # 새 매체 계정 자동으로 찾기 (일주일에 한 번, 글 100개 ≈ $0.5): 최근 7일 A2O SOUL을 언급한 인증 계정 중
        #   기업·기관 체크(금색·회색)거나, 팔로워 1만 이상 + 이름에 뉴스·연예·방송·매거진 같은 말이 있는 계정 → 리트윗 목록에 자동 추가
        amed = mst.setdefault("auto_media", {})
        if not mst.get("discover_at") or now - datetime.fromisoformat(mst["discover_at"]) >= timedelta(days=7):
            try:
                j = xposts._get("/tweets/search/recent", {
                    "query": "(\"A2O SOUL\" OR A2OSOUL OR A2O_SOUL OR 에이투오소울 OR \"에이투오 소울\") is:verified -is:retweet -is:reply -from:A2O_SOUL",
                    "max_results": 100, "expansions": "author_id", "user.fields": "username,name,verified_type,public_metrics,description"}, tag="media_find")
                mst["discover_at"] = now.isoformat(timespec="minutes")
                skip_h = ({"a2o_soul"} | mknown | {v["handle"].lower() for v in cfg.get("x_vendors") or []} | {u.lower() for u in cfg["x_vote_accounts"]}
                          | {u.lower() for u in cfg.get("x_show_accounts") or []})
                for u in (j.get("includes") or {}).get("users", []):
                    h, nm, desc = u.get("username", ""), u.get("name", ""), u.get("description", "")
                    fol = (u.get("public_metrics") or {}).get("followers_count", 0)
                    if h.lower() in skip_h or h in amed or MEDIA_FAN.search(nm + " " + h):
                        continue
                    if u.get("verified_type") in ("business", "government") or (fol >= 10000 and MEDIA_WORD.search(f"{nm} {h} {desc}")):
                        amed[h] = {"name": nm, "followers": fol, "added": now.strftime("%Y-%m-%d")}
                        print(f"[매체 찾기] 자동 추가 @{h} {nm} ({fol})")
            except Exception as e:  # noqa: BLE001
                print(f"[매체 찾기] 실패: {e}")
        for h, v in amed.items():  # 자동으로 찾은 계정도 목록처럼 (targets.yml에 옮겨 적으면 됨)
            if h.lower() not in mknown:
                cfg["x_media"].append({"handle": h, "name": v.get("name") or h})
                mknown.add(h.lower())
        # 30분마다(x_slow) — since_id로 새 글만
        if cfg["x_media"] and x_slow and (not mst.get("at") or now - datetime.fromisoformat(mst["at"]) >= timedelta(minutes=8)):
            base = "(\"A2O SOUL\" OR A2OSOUL OR A2O_SOUL OR 에이투오소울 OR \"에이투오 소울\") "
            live = [v["handle"] for v in cfg["x_media"] if v["handle"] not in (mst.get("missing") or [])]
            groups, cur = [], []
            for h in live:
                if cur and len(base) + len(" OR ".join("from:" + x for x in cur + [h])) + 30 > 500:
                    groups.append(cur)
                    cur = []
                cur.append(h)
            if cur:
                groups.append(cur)
            got, failed = [], False
            for g in groups:
                try:
                    got += xposts.search_posts(base + f"({' OR '.join('from:' + h for h in g)}) -is:retweet -is:reply",
                                               since_id=mst.get("since_id"), max_results=100, media=True)
                except Exception as e:  # noqa: BLE001
                    failed = True
                    print(f"[매체] 검색 실패: {e}")
            if not failed:
                mst["at"] = now.isoformat(timespec="minutes")
            if got:
                mst["since_id"] = max(got, key=lambda p_: int(p_["tweet_id"]))["tweet_id"]
            for p_ in got:
                if A2O_MENTION.search(p_["caption"]) and not MEDIA_SKIP.search(p_["caption"]):
                    mposts[p_["tweet_id"]] = {k: p_.get(k) for k in ("caption", "timestamp", "permalink", "author", "author_name", "images", "video")}
            cut = (now - timedelta(days=14)).isoformat()
            for k in [k for k, m in mposts.items() if (m.get("timestamp") or "") < cut]:
                mposts.pop(k)
            print(f"[매체] 새 글 {len(got)}개 · 보관 {len(mposts)}개")
            # 목록에 없는 계정도: 인증 기업·기관 계정(금색·회색 체크)이 A2O SOUL을 언급한 글이면 자동으로 (유통사·방송사·매거진 등)
            #   판매처·매장·투표 앱·공식 계정은 다른 칸에서 보여 주니 뺌. is:verified로 검색해 읽는 글 수를 줄임
            skip = ({"a2o_soul"} | mknown | {v["handle"].lower() for v in cfg.get("x_vendors") or []} | {u.lower() for u in cfg["x_vote_accounts"]}
                    | {str(x.get("handle") or "").lower() for x in cfg["info"].get("offline_stores") or []})
            try:
                # 꺼 둠(11/28): is:verified에 유료 파란 체크 팬 계정까지 걸려 읽기의 90%(하루 ~$7)인데 새로 찾는 기업 글은 거의 없음
                #   → 목록(targets.yml x_media)에 있는 계정만. 다시 켜려면 X_AUTO_VERIFIED = True
                auto = xposts.search_posts(base + "is:verified -from:A2O_SOUL -is:retweet -is:reply",
                                           since_id=mst.get("auto_since"), max_results=100, media=True) if X_AUTO_VERIFIED else []
                if auto:
                    mst["auto_since"] = max(auto, key=lambda p_: int(p_["tweet_id"]))["tweet_id"]
                n_auto = 0
                for p_ in auto:
                    if p_.get("verified_type") in ("business", "government") and p_["author"].lower() not in skip \
                            and A2O_MENTION.search(p_["caption"]) and not MEDIA_SKIP.search(p_["caption"]):
                        mposts[p_["tweet_id"]] = {**{k: p_.get(k) for k in ("caption", "timestamp", "permalink", "author", "author_name", "images", "video")}, "auto": True}
                        n_auto += 1
                print(f"[매체] 인증 계정 검색 {len(auto)}개 · 자동 추가 {n_auto}개")
            except Exception as e:  # noqa: BLE001
                print(f"[매체] 인증 계정 검색 실패: {e}")

        # 음방 공식 사진 — 음방·방송사 인증 계정이 올린 A2O SOUL 무대·대기실 사진 (3시간마다, 음방 당일 방송 전후엔 1시간마다)
        sst = store.setdefault("x_show_photos", {})
        sposts = sst.setdefault("posts", {})
        show_day = rules.SHOW_WEEKDAY and any(v == now.weekday() for v in rules.SHOW_WEEKDAY.values()) and 14 <= now.hour <= 21
        if not sst.get("at") or now - datetime.fromisoformat(sst["at"]) >= (timedelta(hours=1) if show_day else timedelta(hours=3)):
            q = ("(\"A2O SOUL\" OR A2OSOUL OR A2O_SOUL OR 에이투오소울 OR \"에이투오 소울\") "
                 "(더쇼 OR THESHOW OR \"THE SHOW\" OR 쇼챔피언 OR 쇼챔 OR SHOWCHAMPION OR 엠카 OR 엠카운트다운 OR MCOUNTDOWN OR 뮤직뱅크 OR 뮤뱅 OR MUSICBANK "
                 "OR 음악중심 OR 음중 OR MUSICCORE OR 인기가요 OR 인가 OR INKIGAYO) (has:images OR has:videos) is:verified -is:retweet -is:reply")  # 공식(인증) 계정 사진만 쓰니 검색부터 인증 계정만
            try:
                got = xposts.search_posts(q, since_id=sst.get("since_id"), max_results=100, media=True)
                sst["at"] = now.isoformat(timespec="minutes")
                if got:
                    sst["since_id"] = max(got, key=lambda p_: int(p_["tweet_id"]))["tweet_id"]
                known = {u.lower() for u in cfg["x_vote_accounts"] + cfg["x_show_accounts"]} | {v["handle"].lower() for v in cfg["x_media"]}
                n_new = 0
                fcs = sst.setdefault("fancams", {})
                for p_ in got:
                    official = p_.get("verified_type") in ("business", "government") or p_["author"].lower() in known
                    if official and (FANCAM_POST.search(p_["caption"]) or p_.get("video")) and A2O_MENTION.search(p_["caption"]):  # 방송사 직캠·풀캠·영상 글 → 리트윗용
                        fcs[p_["tweet_id"]] = {k: p_.get(k) for k in ("timestamp", "permalink", "author", "author_name")}
                        continue
                    if official and p_.get("images") and not p_.get("video") and A2O_MENTION.search(p_["caption"]) and show_photo_ok(cfg, p_):
                        sposts[p_["tweet_id"]] = {k: p_.get(k) for k in ("caption", "timestamp", "permalink", "author", "author_name", "images")}
                        n_new += 1
                cut = (now - timedelta(days=60)).isoformat()
                for k in [k for k, m in sposts.items() if (m.get("timestamp") or "") < cut]:
                    sposts.pop(k)
                for k in [k for k, m in fcs.items() if (m.get("timestamp") or "") < cut]:
                    fcs.pop(k)
                print(f"[음방 사진] 검색 {len(got)}개 · 새 공식 사진 글 {n_new}개 · 보관 {len(sposts)}개")
                # 최근 2일 글은 다시 확인: 지운 글(정정해서 다시 올린 경우 등)은 빼고, 예전에 4장까지만 받은 글은 사진 전부 채움
                recent = (now - timedelta(days=2)).isoformat()
                redo = [k for k, m in sposts.items() if (m.get("timestamp") or "") >= recent[:10]
                        or (len(m.get("images") or []) == 4 and not m.get("full"))][:100]
                if redo:
                    full = xposts.tweet_images(redo)
                    gone = [k for k in redo if k not in full]
                    for k in redo:
                        if k in full:
                            if len(full[k]) > len(sposts[k].get("images") or []):
                                sposts[k]["images"] = full[k]
                            sposts[k]["full"] = True
                        else:
                            sposts.pop(k)
                    print(f"[음방 사진] 다시 확인 {len(redo)}개 글 · 지워진 글 {len(gone)}개 뺌")
            except Exception as e:  # noqa: BLE001
                print(f"[음방 사진] 검색 실패: {e}")

        def media_cand(p_):
            """인증 기업 계정인데 목록에 없는 계정 → 새 매체 후보 (판매처·매장·투표 앱 제외)."""
            h = p_["author"].lower()
            if p_.get("verified_type") != "business" or h in mknown or h in mcands or h == "a2o_soul":
                return
            if h in {v["handle"].lower() for v in cfg.get("x_vendors") or []} | {u.lower() for u in cfg["x_vote_accounts"]} \
                    | {str(x.get("handle") or "").lower() for x in cfg["info"].get("offline_stores") or []}:
                return
            mcands[h] = {"handle": p_["author"], "name": p_.get("author_name") or p_["author"],
                         "date": (kst_datetime(p_["timestamp"]) or "")[:10], "url": p_["permalink"],
                         "text": re.sub(r"\s+", " ", p_["caption"])[:80]}
            if len(mcands) > 30:
                for k in sorted(mcands, key=lambda k: mcands[k]["date"])[:len(mcands) - 30]:
                    mcands.pop(k)

        # 오프라인 음반 매장 — 'A2O SOUL + 입고' 글 검색(6시간마다): 아는 매장은 입고 확인 날짜 갱신, 모르는 계정은 새 매장 후보로
        sst = store.setdefault("x_stores", {})
        if not sst.get("at") or now - datetime.fromisoformat(sst["at"]) >= timedelta(hours=6):
            query = ("(\"A2O SOUL\" OR A2OSOUL OR A2O_SOUL OR 에이투오소울 OR \"에이투오 소울\") "
                     "(입고 OR 재입고 OR 신보 OR \"NEW RELEASE\" OR 매장) -from:A2O_SOUL -is:retweet -is:reply")
            try:
                posts = xposts.search_posts(query, since_id=sst.get("since_id"), max_results=100, pages=1 if sst.get("since_id") else 3)
                sst["at"] = now.isoformat(timespec="minutes")
                if posts:
                    sst["since_id"] = max(posts, key=lambda p_: int(p_["tweet_id"]))["tweet_id"]
                known = {str(x.get("handle") or "").lower() for x in cfg["info"].get("offline_stores") or []} - {""}
                skip = {v["handle"].lower() for v in cfg.get("x_vendors") or []} | {u.lower() for u in cfg["x_fans"]}
                if sst.get("v") != 2:  # 판별 기준을 좁혀서 예전 후보는 비움
                    sst["candidates"], sst["v"] = {}, 2
                seen, cands = sst.setdefault("seen", {}), sst.setdefault("candidates", {})
                n_new = 0
                for p_ in posts:
                    media_cand(p_)
                    # '교복 입고 나와' 같은 팬 글이 섞이지 않게 매장 입고 공지 표현만 ('입고 공지·완료·안내·되었', 재입고, 신보 입고, NEW RELEASE)
                    if not re.search(r"(신보|음반|앨범|ALBUM)?\s*입고\s*(공지|완료|안내|소식|되었|됐|했)|재입고|신보\s*입고|NEW\s?RELEASE|IN\s?STOCK|RESTOCK",
                                     p_["caption"], re.I):
                        continue
                    h, day = p_["author"], (kst_datetime(p_["timestamp"]) or "")[:10]
                    if h.lower() in known:
                        cur = seen.setdefault(h.lower(), {"date": "", "url": ""})
                        if day >= cur.get("date", ""):
                            cur.update(date=day, url=p_["permalink"])
                        lst = cur.setdefault("posts", [])
                        if not any(x["url"] == p_["permalink"] for x in lst):  # 매장의 입고 글 전부 (최근 12개)
                            lst.append({"date": day, "url": p_["permalink"], "text": store_post_title(p_["caption"])})
                            lst.sort(key=lambda x: x["date"], reverse=True)
                            del lst[12:]
                    elif h.lower() not in skip and h.lower() not in cands:
                        cands[h.lower()] = {"handle": h, "name": p_.get("author_name") or h, "date": day, "url": p_["permalink"],
                                            "text": re.sub(r"\s+", " ", p_["caption"])[:80]}
                        n_new += 1
                if len(cands) > 40:  # 오래된 후보부터 정리
                    for k in sorted(cands, key=lambda k: cands[k]["date"])[:len(cands) - 40]:
                        cands.pop(k)
                print(f"[매장] 입고 글 검색 {len(posts)}개 · 새 매장 후보 {n_new}개")
            except Exception as e:  # noqa: BLE001
                print(f"[매장] 입고 글 검색 실패: {e}")
        # 음방·투표 앱 공식 계정 — 계정 목록 없이, A2O SOUL 투표·1위 후보 글 중 X 금색 인증(기관) 계정 글만 (3시간마다, 읽은 글 수만큼 과금)
        ost = store.setdefault("x_official_votes", {})
        if ost.get("v") != 2:  # 판별 방식이 바뀌어서 예전에 모은 공식 투표 글은 지우고 다시 검색
            for pid in [k for k in store.get("posts", {}) if k.startswith("xo:")]:
                store["posts"].pop(pid)
            ost.clear()
            ost["v"] = 2
        # 음방 당일 방송 1시간 반 전 ~ 방송 1시간 뒤엔 10분마다 (1위 후보·실시간 투표 글을 바로 잡으려고, since_id라 새 글만 읽음)
        air = {"더쇼": "18:00", "쇼챔피언": "18:00", "엠카운트다운": "18:00", "뮤직뱅크": "17:15", "음악중심": "15:15", "인기가요": "15:20"}
        on_air = any(rules.SHOW_WEEKDAY.get(sh) == now.weekday()
                     and -timedelta(minutes=90) <= now - datetime.strptime(f"{now:%Y-%m-%d} {tm}", "%Y-%m-%d %H:%M").replace(tzinfo=now.tzinfo) <= timedelta(hours=1)
                     for sh, tm in air.items())
        gap = timedelta(minutes=10) if on_air else timedelta(hours=3)
        if ost.get("deep") != 1 or not ost.get("at") or now - datetime.fromisoformat(ost["at"]) >= gap:
            query = ("(\"A2O SOUL\" OR A2OSOUL OR A2O_SOUL OR 에이투오소울 OR \"에이투오 소울\") "
                     "(투표 OR 사전투표 OR 1위후보 OR \"1위 후보\" OR vote OR voting OR nominee OR nominees "
                     "OR 라디오 OR RADIO OR 보이는라디오 OR 희망곡 OR 컬투쇼 OR 영스트리트 OR 러브게임 OR 가요광장 OR FM4U OR 파워FM OR 쿨FM) "
                     # X 비용 아끼기: 인증 계정 글만 (투표 앱·방송사는 다 인증) + 인증이 없을 수 있는 투표 앱 계정
                     f"(is:verified OR {' OR '.join('from:' + u for u in cfg['x_vote_accounts'])}) "
                     "-from:A2O_SOUL -is:retweet -is:reply")
            try:
                # 팬 글이 많아서 최신 50개만 보면 며칠 전 공식 글을 놓침 → 처음 한 번은 최근 7일을 5쪽(최대 500개)까지
                deep = ost.get("deep") != 1
                posts = xposts.search_posts(query, since_id=None if deep else ost.get("since_id"),
                                            max_results=100, pages=5 if deep else 1)
                ost["at"] = now.isoformat(timespec="minutes")
                ost["deep"] = 1
                vend = {v["handle"].lower() for v in cfg.get("x_vendors") or []} | {u.lower() for u in cfg["x_fans"]}
                known = {u.lower() for u in cfg["x_vote_accounts"]}  # 파란 인증이라 자동으로 못 가리는 투표 앱·음방 공식 계정
                official = [p_ for p_ in posts if p_["author"].lower() not in vend
                            and (p_.get("verified_type") in ("business", "government") or p_["author"].lower() in known)]
                # 점검용: 마지막 검색에서 몇 개를 읽었고, 인증 계정 중 누가 있었는지 (공개 계정 이름만)
                ost["last"] = {"read": len(posts), "official": sorted({p_["author"] for p_ in official}),
                               "verified": sorted({f"{p_['author']}:{p_.get('verified_type')}" for p_ in posts if p_.get("verified_type") not in (None, "none")})[:30]}
                if posts:
                    ost["since_id"] = max(posts, key=lambda p_: int(p_["tweet_id"]))["tweet_id"]
                for p_ in posts:
                    media_cand(p_)
                for p_ in official:
                    p_["id"] = "xo:" + p_["tweet_id"]
                    p_["caption"] = f"{p_['caption']}\n\n— {p_.get('author_name') or p_['author']}"  # 계정 이름(예: THE SHOW)으로도 음방·앱 찾기
                if official:
                    announce.run(official, store, today, kst_datetime, official_extract, limit)
                print(f"[공지] X 음방 공식 투표 글 {len(official)}개 (검색 {len(posts)}개 중)")
            except Exception as e:  # noqa: BLE001
                print(f"[공지] X 음방 공식 투표 검색 실패: {e}")
        # 투표 앱 계정 타임라인: 후보가 이미지에만 있는 공식 투표 글 (예: 쿠궁 뮤직뱅크 사전투표) → 이미지 글자를 읽어 A2O SOUL이 있으면 공식 투표 글로
        vst = store.setdefault("x_vote_tl", {})
        if not vst.get("at") or now - datetime.fromisoformat(vst["at"]) >= (timedelta(minutes=10) if on_air else timedelta(minutes=30)):
            vst["at"] = now.isoformat(timespec="minutes")
            hits = []
            # 계정마다 타임라인을 부르면 요청이 계정 수(12)만큼 나감 — X는 요청마다 과금 → from: 검색 한 번으로 묶음
            try:
                q_ = "(" + " OR ".join("from:" + u for u in cfg["x_vote_accounts"]) + ") -is:retweet -is:reply"
                allp = xposts.search_posts(q_, since_id=vst.get("since"), max_results=50 if vst.get("since") else 100, media=True)
                if allp:
                    vst["since"] = max(allp, key=lambda p_: int(p_["tweet_id"]))["tweet_id"]
            except Exception as e:  # noqa: BLE001
                print(f"[투표 이미지] 검색 실패: {str(e)[:100]}")
                allp = []
            low = {u.lower(): u for u in cfg["x_vote_accounts"]}
            for u, posts in ((low.get((p_.get("author") or "").lower(), p_.get("author") or ""), [p_]) for p_ in allp):
                for p_ in posts:
                    c_ = p_["caption"]
                    mt = MEMBER_TAG.search(c_)
                    if mt and VOTE_KW.search(c_) and not A2O_MENTION.search(c_):  # 멤버 해시태그만 있는 개인 투표 → A2O SOUL 멤버 후보로 표시
                        if "xo:" + p_["tweet_id"] not in (store.get("posts") or {}):
                            p_.update(id="xo:" + p_["tweet_id"], author=u, caption=f"{c_}\n\n(A2O SOUL {mt.group(1)} 후보)\n\n— {u}")
                            hits.append(p_)
                        continue
                    if A2O_MENTION.search(c_):  # 본문에 A2O SOUL — 투표 검색어(투표·vote 등)가 없어 검색에 안 걸린 글(축하 광고 펀딩 등)도 공식 글로
                        if "xo:" + p_["tweet_id"] not in (store.get("posts") or {}):
                            p_.update(id="xo:" + p_["tweet_id"], author=u, caption=f"{c_}\n\n— {u}")
                            hits.append(p_)
                        continue
                    if not VOTE_KW.search(c_) or not p_.get("images"):
                        continue
                    try:
                        import ocr
                        txt = ocr.read_images(p_["images"])
                    except Exception as e:  # noqa: BLE001 — 이미지 읽기 실패해도 수집은 계속
                        print(f"[투표 이미지] 글자 읽기 실패: {str(e)[:100]}")
                        txt = ""
                    if OCR_A2O.search(txt or ""):
                        p_.update(id="xo:" + p_["tweet_id"], author=u, caption=f"{c_}\n\n[이미지]\n{txt}\n\n— {u}")
                        hits.append(p_)
            if hits:
                announce.run(hits, store, today, kst_datetime, official_extract, limit)
            print(f"[투표 이미지] 투표 앱 새 글 중 이미지에 A2O SOUL {len(hits)}개")
        # 팬 계정(정보 계정) + 음원 총공팀 — 타임라인을 계정마다 부르지 않고 from: 검색 한 번으로 (30분마다)
        #   팬 계정: 일정·투표 후보만 뽑아 전부 '확인 필요' 이슈로 (사이트에 바로 반영 안 함, 새 글 피드에도 안 섞음)
        #   총공팀: 최근 글 보관 (총공 일정은 build에서 글을 읽어 만듦)
        fstate = store.setdefault("x_fans", {})
        sst = store.setdefault("x_stream", {})
        fans_l = {u.lower() for u in cfg["x_fans"]}
        stream_l = {u.lower() for u in cfg["x_stream"]}
        tl = store.setdefault("x_tl", {})
        if x_slow and (fans_l or stream_l):
            if not tl.get("since_id"):  # 처음: 계정별로 저장해 둔 since_id 중 가장 오래된 것부터
                olds = [st_.get("since_id") for st_ in list(fstate.values()) + list(sst.values()) if isinstance(st_, dict) and st_.get("since_id")]
                if olds:
                    tl["since_id"] = min(olds, key=int)
            handles = list(cfg["x_fans"]) + list(cfg["x_stream"])
            try:
                got_t = xposts.search_posts(f"({' OR '.join('from:' + h for h in handles)}) -is:retweet -is:reply",
                                            since_id=tl.get("since_id"), max_results=100, media=True)
            except Exception as e:  # noqa: BLE001
                got_t = None
                print(f"[공지] X 팬 정보·총공팀 검색 실패: {e}")
            if got_t:
                tl["since_id"] = max(got_t, key=lambda p: int(p["tweet_id"]))["tweet_id"]
                fposts = [dict(xp, id="xf:" + xp["tweet_id"]) for xp in got_t if xp["author"].lower() in fans_l]
                if fposts:
                    announce.run(fposts, store, today, kst_datetime, fan_extract, limit)
                for username in cfg["x_stream"]:
                    mine = [xp for xp in got_t if xp["author"].lower() == username.lower()]
                    if not mine:
                        continue
                    st = sst.setdefault(username, {})
                    keep = {p_["tweet_id"]: p_ for p_ in st.get("posts") or []}
                    for xp in mine:
                        keep[xp["tweet_id"]] = {"tweet_id": xp["tweet_id"], "caption": xp["caption"][:1500], "timestamp": xp.get("timestamp"),
                                                "permalink": xp["permalink"], "images": (xp.get("images") or [])[:1]}
                    st["posts"] = sorted(keep.values(), key=lambda p_: int(p_["tweet_id"]), reverse=True)[:40]
                    st["since_id"] = max(mine, key=lambda p: int(p["tweet_id"]))["tweet_id"]
            if got_t is not None:
                print(f"[공지] X 팬 정보·총공팀 새 글 {len(got_t)}개")
        # 🎂 생카·광고·서포트 글 찾기 — 팬 계정을 몰라도 키워드 검색으로 (3시간마다, 한 번에 최대 20개만 읽음)
        #   찾은 글은 팬 계정 글처럼 '자동 수집 확인 필요' 이슈로만 (support.yml엔 확인 후 손으로)
        sn_ = load_json("support_new.json", [])  # 예전에 들어간 투표 독려 글 치우기
        # SUPPORT_NEW_V3 12/23: 이미 support.yml에 넣은 글(주석에 적은 같은 내용 글 포함)도 바로 뺌 — 전엔 새 글이 들어올 때만 정리돼서 넣은 글이 계속 보였음
        import support_add
        in_yml = support_add.known()
        keep_ = [r for r in sn_ if str(r.get("id")) not in in_yml and not not_support(r.get("author"), r.get("text")) and not same_support(r.get("text"), r.get("id"), in_yml)]
        if len(keep_) != len(sn_):
            save_json("support_new.json", keep_)
        sup = store.setdefault("x_support", {})
        if x_slow and (not sup.get("at") or now - datetime.fromisoformat(sup["at"]) >= timedelta(hours=3)):
            # SUPPORT_SEARCH_V2 (12/21): 해외(중국·일본·동남아) 생카·광고도 — 중국어·일본어·영어 키워드 추가
            # SUPPORT_SEARCH_V4 (12/21): 거리 포스터 서포트(인니 블록M 등)도 — poster·포스터·海报·ポスター
            # SUPPORT_SEARCH_V3 (12/21): 투표앱 리워드 광고(빅크 초이스 CM보드·OOH 등)도 — 광고·리워드·OOH·CM보드 추가
            # SUPPORT_SEARCH_V6 (12/23): 개인 굿즈 나눔은 안 모음 (운영자 결정) — 나눔·giveaway·แจก 단어 뺌
            # SUPPORT_SEARCH_V5 (12/23): 응원 키트·가로등 배너·깃발·응원 트럭도 (가요대전 서포트를 여럿 놓침). 새 단어로 늘어나는 글은 하루 2개쯤(12/16~23 실측 15개) — X 검색어는 512자까지
            q_ = ("(A2OSOUL OR A2O_SOUL OR 에이투오소울 OR 에투소) "
                  "(전광판 OR 지하철 OR 생일카페 OR 생카 OR 컵홀더 OR LED OR subway OR \"birthday cafe\" OR cupholder "
                  "OR billboard OR 生咖 OR 生日咖啡 OR 大屏 OR 地铁 OR 灯箱 OR 誕生日カフェ OR センイルカフェ OR 広告 "
                  "OR 광고 OR 리워드 OR 사이니지 OR OOH OR CM보드 OR poster OR 포스터 OR 海报 OR ポスター "
                  "OR 키트 OR \"cheering kit\" OR 배너 OR 가로기 OR 깃발 OR 트럭 OR 응원차 OR truck OR 应援 OR 看板 OR ป้าย OR project OR 네컷 OR 四宫格) "
                  "(has:images OR from:BIGCChoice OR from:THEKPOP OR from:picnic_kr OR from:idolchamp_twt OR from:STARPLAY_kr) "
                  "-대여 -양도 -대리 -is:retweet -is:reply")  # 카메라 대여·양도·대리 광고는 검색부터 뺌 = X 비용 안 나감 (NO_RENTAL_V1 12/24) · 투표앱 공지는 사진 없이 올라오기도 해서 앱 계정은 사진 없어도
            try:
                got_s = xposts.search_posts(q_, since_id=sup.get("since_id"), max_results=20, media=True)
                sup["at"] = now.isoformat(timespec="minutes")
                if got_s:
                    sup["since_id"] = max(got_s, key=lambda p: int(p["tweet_id"]))["tweet_id"]
                    # SELF_SKIP_V1 (12/29): 우리 계정(@A2OSOUL_Tracker) 글이 '확인 필요' 후보로 들어오던 것 — 검색어가 512자 한도라 -from: 대신 여기서 뺌
                    got_s = [xp for xp in got_s if (xp.get("author") or "").lower() != "a2osoul_tracker"]
                    sposts =[dict(xp, id="xs:" + xp["tweet_id"]) for xp in got_s if xp["author"].lower() not in fans_l]
                    if sposts:
                        announce.run(sposts, store, today, kst_datetime, fan_extract, limit)
                    if got_s:
                        # SUPPORT_PUSH_V1 (12/21): 새 생카·광고 글이 잡히면 관리자 기기로 푸시 (support.yml에 이미 있는 글은 빼고)
                        have = support_add.known()
                        fresh, texts = [], set()  # 같은 계정이 똑같은 글을 연달아 올린 건 하나만
                        for xp in got_s:  # SUPPORT_PUSH_V4 (12/23): 팬 정보 계정(x_fans) 글도 — 서하 China Bar 새 광고가 알림에서 빠졌음 (이미 읽은 글이라 추가 비용 없음)
                            tk = (xp["author"].lower(), re.sub(r"https?://\S+|\s+", "", xp.get("caption") or "")[:300])
                            if not_support(xp["author"], xp.get("caption")):
                                continue  # 투표 독려 글(리워드 전광판 언급 등)은 생카·광고 아님 — 투표 후보로는 위 announce.run에서 그대로
                            if same_support(xp.get("caption"), xp["tweet_id"], have):
                                continue
                            if xp["tweet_id"] not in have and tk not in texts:
                                texts.add(tk)
                                fresh.append(xp)
                        # SUPPORT_PUSH_V2 (12/22): 찾은 글을 트윗 초안 페이지에 보여 줌 — 알림에 X 주소를 바로 걸면 아이폰 홈 화면 앱에서 아무것도 안 나옴
                        if fresh:
                            old = [r for r in load_json("support_new.json", []) if r["id"] not in have and r["id"] not in {f["tweet_id"] for f in fresh}
                                   and not not_support(r.get("author"), r.get("text"))]
                            save_json("support_new.json", ([{"id": f["tweet_id"], "author": f["author"], "text": (f.get("caption") or "")[:1500],
                                                             "at": f.get("timestamp"), "url": f.get("permalink"), "img": (f.get("images") or [""])[0]} for f in fresh] + old)[:30])
                print(f"[생카·광고 찾기] 새 글 {len(got_s)}개")
            except Exception as e:  # noqa: BLE001
                print(f"[생카·광고 찾기] 실패: {e}")
        # SUPPORT_ADD_V1 12/23: 새 글마다 종류·멤버·날짜·장소를 미리 채워 둠 → 초안 페이지에서 보고 바로 넣기 (글마다 한 번, 한 번에 6개까지)
        rows_ = load_json("support_new.json", [])
        fill_ = [r_ for r_ in rows_ if "fields" not in r_ or r_.get("again") or (support_add.blank(r_["fields"]) and "try" not in r_)][:6]
        for r_ in fill_:
            support_add.fill(r_)
        # SUPPORT_DUP_V1 (12/28, 운영자 요청): 같은 광고를 다른 계정이 또 올린 글·인증샷·축하 글·해시태그 총공은 목록·알림에서 뺌 (이유는 data/support_skip.json)
        rows_, out_ = support_add.screen(rows_, today)
        for r_ in out_:
            print(f"[생카·광고 찾기] 뺌: @{r_['author']} {r_['id']} — {r_['why']}")
        # SUPPORT_PUSH_V1~V4: 새 글이 남으면 관리자 기기로 푸시 — 거르고 난 뒤에 한 번만(told). 페이지가 올라간 다음 보냄(collector/after_deploy.py)
        tell_ = [r_ for r_ in rows_ if not r_.get("told") and "fields" in r_ and not r_.get("again")]
        priv = os.environ.get("VAPID_PRIVATE_KEY")
        if tell_ and priv:
            try:
                import webpush
                who = ", ".join("@" + r_["author"] for r_ in tell_[:3]) + (f" 외 {len(tell_) - 3}" if len(tell_) > 3 else "")
                first = (tell_[0]["fields"].get("title") or tell_[0].get("text") or "").strip().replace("\n", " ")[:80]
                webpush.alert_later("https://push.a2osoul-tracker.com", priv, f"📍 새 생카·광고 글 {len(tell_)}개", f"{who} — {first}", tag="support-find",
                                    url="https://a2osoul-tracker.com/tweet.html#support")
                for r_ in tell_:
                    r_["told"] = 1
            except Exception as e:  # noqa: BLE001
                print(f"[생카·광고 찾기] 관리자 알림 실패: {type(e).__name__}")
        if fill_ or out_ or tell_:
            save_json("support_new.json", rows_)
        # 🎂 생카·광고(support.yml) 공지 글 사진 — 글마다 처음 한 번만 받아 둠 (support_img.json, 사진 없는 글도 [] 로 기록해 다시 안 읽음)
        if x_slow:
            simg = load_json("support_img.json", {})
            want = []
            for x in support_add.supports():
                m_ = re.search(r"(?:x|twitter)\.com/[^/]+/status/(\d+)", str(x.get("url") or ""))
                if m_ and m_.group(1) not in simg and (x.get("tbd") or str(x.get("end") or x.get("start") or "") >= today):
                    want.append(m_.group(1))
            if want:
                try:
                    got_i = xposts.tweet_images(sorted(set(want))[:100])
                    for k in set(want):
                        simg[k] = got_i.get(k, [])
                    save_json("support_img.json", simg)
                    print(f"[생카·광고 사진] {len(want)}개 글 · 사진 있는 글 {sum(1 for k in want if simg.get(k))}개")
                except Exception as e:  # noqa: BLE001
                    print(f"[생카·광고 사진] 실패: {e}")
    elif cfg["x"]:
        print("[공지] X_BEARER_TOKEN 없음 — X 건너뜀")
    save_json("announcements.json", store)

    try:
        check_yt_shorts(registry)
    except Exception as e:  # noqa: BLE001
        print(f"[쇼츠 확인] 실패: {type(e).__name__}")
    registry["collected_at"] = now.isoformat(timespec="minutes")
    save_json("registry.json", registry)
    save_json("history.json", history)
    print(f"수집 완료: 영상 {len(found)}개, 채널 {len(channels)}개 ({registry['collected_at']})")

    if events:
        print("알림:\n  " + "\n  ".join(e.replace("\n", " ") for e in events))
        notify.send(events)


# ---------- 집계 ----------

def forecast(pts, window_days=7):
    """최근 window_days 평균 일일 증가량과 다음 목표까지 남은 일수."""
    if len(pts) < 2:
        return None
    last_d, last_v = date.fromisoformat(pts[-1][0]), pts[-1][1]
    base = next(((d, v) for d, v in pts if (last_d - date.fromisoformat(d)).days <= window_days), pts[0])
    days = (last_d - date.fromisoformat(base[0])).days
    if days <= 0 or last_v <= base[1]:
        return None
    rate = (last_v - base[1]) / days
    target = next_milestone(last_v)
    if not target:
        return None
    return {"rate": round(rate), "target": target, "days": math.ceil((target - last_v) / rate)}


def now_kst_str():
    return datetime.now(KST).strftime("%Y-%m-%d %H:%M")


def _ics_escape(t):
    return str(t).replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")


def write_pending(pending):
    """확신도 낮은 자동 추출 항목 → data/pending.md (워크플로가 GitHub 이슈로 올림)."""
    path = DATA / "pending.md"
    if not pending:
        path.unlink(missing_ok=True)
        return
    lines = ["공식 인스타·X 공지(와 팬 계정)에서 자동으로 뽑았지만 확신이 낮아 사이트에 바로 넣지 않은 항목이에요.",
             "**맞는 항목은 체크(☑)만 하세요** — 다음 수집(1시간 안) 때 사이트에 자동으로 들어가요. 틀린 건 그냥 두면 돼요.",
             "날짜가 비었거나 틀렸으면 체크하지 말고 `schedule.yml`에 직접 적어 주세요.", ""]
    for p in pending:
        when = " ".join(x for x in [p.get("date") or "", p.get("time") or ""] if x) or "날짜 없음"
        lines.append(f"- [ ] **{p['label']}** {p['title']} · {when}{' · ' + p['place'] if p.get('place') else ''}"
                     f" · 확신 {p['confidence']:.0%} · [원문]({p.get('post')}) <!-- key:{p['key']} -->")
    path.write_text("\n".join(lines) + "\n", "utf-8")


def write_health(cfg, videos, members, today, official=(), store_cands=None, media_state=None):
    """수집 점검 → data/health.md (워크플로가 '수집 점검' 이슈로 올림). 문제가 없으면 파일 삭제."""
    secs = []
    known = {m["name"] for m in cfg["members"]}
    # 1) 멤버를 못 찾았거나 여러 명이 잡힌 개인 직캠
    odd = []
    for v in videos:
        if v["category"] != "fancam" or v["member"]:
            continue
        guess = re.search(r"A2O SOUL\s+([A-Z][A-Z\-]{1,15})\s+(?:FanCam|Fancam|직캠)|A2O SOUL\s+([가-힣]{1,4})\s+직캠", v["title"])
        name = guess and (guess.group(1) or guess.group(2))
        if (name and name.upper() not in known and name not in ("직캠",)) or len(v["members"]) > 1:
            odd.append(f"- [{v['title']}](https://youtu.be/{v['id']}) — 잡힌 멤버: {', '.join(v['members']) or '없음'}")
    if odd:
        secs.append(("멤버를 못 찾은 직캠", "`members.yml`의 `aliases`에 표기를 추가하거나 `targets.yml` `videos:`에서 직접 지정", odd))
    # 2) 공식 채널 업로드가 2주 넘게 없음
    stale = []
    for label, cid, *rest in official:
        last = max((kst_date(v["published_at"]) for v in videos if v.get("channel_id") == cid and v.get("published_at")), default="")
        if last and (date.fromisoformat(today) - date.fromisoformat(last)).days > (rest[0] if rest else 14):  # stale_days (targets.yml)
            stale.append(f"- {label}: 마지막 영상 {last}")
    if stale:
        secs.append(("오래 새 영상이 없는 공식 채널", "채널 ID가 바뀌었거나 수집이 막혔는지 확인", stale))
    # 3) 사진·서명 없는 멤버
    no_photo = [m["name"] for m in members if not m.get("photo")]
    no_sign = [m["name"] for m in members if not m.get("signature")]
    if no_photo or no_sign:
        rows = ([f"- 사진 없음: {', '.join(no_photo)}"] if no_photo else []) + ([f"- 서명 없음: {', '.join(no_sign)}"] if no_sign else [])
        secs.append(("사진·서명이 없는 멤버", "`site/img/members/`에 `라벨_이름` 형식으로 올리기", rows))
    # 4) 번역이 빠진 문구
    tr = cfg.get("tr") or {}
    texts = [x.get("label", "") for x in cfg["group_links"]]
    for m in cfg["members"]:
        texts += [str(m.get("position") or "")] + [str(x) for k in ("nicknames", "career", "notes") for x in m.get(k) or []]
    texts += cfg["info"]["lore"] + [a["type"] for a in cfg["info"]["albums"]]
    texts += [x["label"] for x in cfg["info"]["shops"]] + [x["note"] for x in cfg["info"]["shops"]]
    texts += [x[k] for x in cfg["info"]["chain_stores"] if not x["langs"] for k in ("name", "note")]
    texts += [a["note"] for a in cfg["info"]["albums"]] + [v for a in cfg["info"]["albums"] for v in a["versions"]]
    texts += [cfg["stream_playlist"].get("title", ""), cfg["stream_playlist"].get("desc", "")] + cfg["stream_playlist"].get("tips", [])
    texts += [x["note"] for x in cfg["streaming"]] + [str(v.get(k) or "") for v in cfg["votes"] for k in ("show", "app", "title", "note")]
    texts += ["첫 화면에서 먼저 볼 것", "기본 순서", "다가오는 일정", "내 최애", "최신 영상"]  # HOME_FIRST_V1
    texts += ["HMA 신인상 공식 합산 순위", "후즈팬·엠넷플러스·쿠궁 득표율을 합친 순위예요. 10분마다 바뀌어요", "공식 전체 순위"]  # HMA_RANK_V1
    vg = cfg["howto"].get("vote_guide") or {}
    texts += [str((vg.get("now") or {}).get("title") or "")] + [str(x) for x in (vg.get("now") or {}).get("steps") or []]
    for g in vg.get("apps") or []:
        texts += [str(g.get(k) or "") for k in ("use", "tip")] + [str(x) for x in g.get("max") or []]  # VOTE_GUIDE_V2 그림 카드
        texts += [str(x) for r in (g.get("earn") or []) + (g.get("vote") or []) for x in r[1:]] + [str(x) for r in g.get("exp") or [] for x in r]
    for v in cfg["howto"]["voting"]:
        texts += [v.get(k, "") for k in ("when", "pre", "live", "note")]
    rd = cfg["howto"].get("radio") or {}
    texts += [str(x.get("note") or "") for x in rd.get("programs") or []]  # 프로그램·방송사 이름은 고유명사, 신청 문구는 한국어로 보내는 거라 번역 안 함
    texts += [str(x.get("label") or "") for x in rd.get("situations") or []]
    for g in cfg["howto"]["streaming"]:
        texts += [g["title"]] + [x for c in g["cards"] for x in c[1:]]
    for b in cfg["guide"]["beginner"]:
        texts += [b["title"]] + b["items"]
    texts += [c["note"] for c in cfg["guide"]["course"]]
    texts += [c.get(k, "") for c in cfg.get("collabs") or [] for k in ("title", "with", "note")]
    texts += [x for st in cfg["guide"]["steps"] for x in (st["title"], st["desc"])] + [x for f in cfg["guide"]["faq"] for x in (f["q"], f["a"])]
    texts += [str(x.get(k) or "") for x in cfg.get("supports") or [] for k in ("kind", "title", "place")]  # TR_AUTO_V1: 서포트도 점검
    missing = sorted({x for x in texts if x and re.search(r"[가-힣]", x) and set(tr.get(x, {})) < {"en", "ja", "zh", "es", "id", "th", "pt"}})
    save_json("tr_ui_todo.json", missing)  # TR_AUTO_V1: 다음 수집 때 자동 번역할 목록 (translate.ui_run)
    if missing:
        secs.append(("번역이 없는 문구", "`translations.yml`에 원문 그대로 추가 (en·ja·zh·es·id·th)", [f"- {x}" for x in missing]))
    # 오프라인 매장 후보: 'A2O SOUL 입고' 글을 올린, 목록에 없는 계정
    if store_cands:
        rows = [f"- @{c['handle']} {c['name']} · {c['date']} · [글]({c['url']}) — {c['text']}"
                for c in sorted(store_cands.values(), key=lambda c: c["date"], reverse=True)[:20]]
        secs.append(("새 오프라인 매장 후보", "매장 공식 계정이 맞으면 `info.yml` offline_stores에 추가 (리셀러·팬 계정은 무시)", rows))
    twc = SITE_DIR_TW / "cards.json"  # 트윗 이미지(생일·조회수)가 지금 멤버 프로필 사진(최신 컨셉 포토)으로 만들어졌는지
    if twc.exists():
        made = (json.loads(twc.read_text("utf-8")) or {}).get("photos") or {}
        old = [m["name"] for m in members or [] if m.get("photo") and made.get(m["name"]) != m.get("photo")]
        if old:
            secs.append(("트윗 이미지 다시 만들기", "멤버 프로필 사진이 바뀜 → 다음 수집 때 Actions가 tools/make_tw_cards.py로 다시 만듦", [f"- {n}" for n in old]))
    # 매체·콘텐츠: 없는 아이디, 새 후보
    ms = media_state or {}
    if ms.get("missing"):
        secs.append(("없는 매체 아이디", "`targets.yml` x_media에서 고치거나 빼기 (바뀐 아이디일 수 있어요)", [f"- @{h}" for h in ms["missing"]]))
    if ms.get("candidates"):
        rows = [f"- @{c['handle']} {c['name']} · {c['date']} · [글]({c['url']}) — {c['text']}"
                for c in sorted(ms["candidates"].values(), key=lambda c: c["date"], reverse=True)[:20]]
        secs.append(("새 매체·콘텐츠 계정 후보", "A2O SOUL 글을 올린 인증 기업 계정 — 매체가 맞으면 `targets.yml` x_media에 추가", rows))
    new_auto = [f"- @{h} {v.get('name', '')} · 팔로워 {v.get('followers', 0):,} · {v.get('added', '')}" for h, v in (ms.get("auto_media") or {}).items()
                if (v.get("added") or "") >= (datetime.now(timezone.utc) - timedelta(days=7)).strftime("%Y-%m-%d")]
    if new_auto:
        secs.append(("자동으로 추가한 매체 계정 (리트윗 중)", "매체가 아니면 `data/` 말고 이 이슈에 알려 주세요 — 빼 드림", new_auto))
    # 5) 투표 가이드가 오래됨
    checked = cfg["howto"].get("checked") or ""
    if checked and (date.fromisoformat(today) - date.fromisoformat(checked[:10])).days > 60:
        secs.append(("투표 가이드 점검", "`howto.yml` 음방 투표 앱이 맞는지 확인하고 `checked` 날짜 바꾸기", [f"- 마지막 확인 {checked}"]))

    # 6) 데이터가 멈춘 곳 — 수집은 도는데 날짜가 안 넘어감 (페이지 오류·형식 변경 등)
    stuck = []
    td = date.fromisoformat(today)
    try:
        import sales as _sales
        sd = _sales.load()
        hd = _sales.summary().get("hanteo_daily") or []
        obs = ((sd.get("hanteo_chart") or {}).get("obs") or {}).get("daily") or []
        rkd = ((sd.get("hanteo_chart") or {}).get("ranks") or {}).get("daily") or {}
        # 100위 밖이었던 날(순위 페이지 0)은 판매량이 없는 게 정상 — 그날까지는 확인된 것으로 봄
        known = max([hd[-1]["date"]] + [k for k, v in rkd.items() if v == 0]) if hd else None
        if obs and known and (td - date.fromisoformat(obs[-1]["at"][:10])).days <= 1 and (td - date.fromisoformat(known)).days > 2:
            stuck.append(f"- 한터 일간: 마지막 날짜 {hd[-1]['date']} (관측은 {obs[-1]['at'][:16]}) — `collector/sales.py` resolve_hanteo")
        if rkd and (td - date.fromisoformat(max(rkd))).days > 3:
            stuck.append(f"- 한터 지난 순위 페이지: {max(rkd)} 뒤로 못 받음 — `_ht_rank` 주소·형식 확인")
    except Exception as e:  # noqa: BLE001
        stuck.append(f"- 판매량 점검 실패: {type(e).__name__}")
    for f, key, days, label in (("spotify.json", "days", 2, "Spotify 하루 재생 수"), ("kcharts.json", "counts_at", 1, "국내 음원 차트"),
                                 ("radio.json", "checked", 1, "라디오 선곡표"), ("spotify_country.json", "checked", 1, "Spotify 나라별")):
        try:
            v = json.loads((DATA / f).read_text("utf-8")).get(key)
            last = max(v) if isinstance(v, dict) else str(v or "")[:10]
            if last and (td - date.fromisoformat(last[:10])).days > days:
                stuck.append(f"- {label}: 마지막 {last[:10]} (`data/{f}`)")
        except Exception:  # noqa: BLE001
            pass
    if stuck:
        secs.append(("데이터가 멈춘 곳", "수집은 도는데 날짜가 안 넘어감 — 원본 페이지 오류·형식 변경 확인", stuck))

    try:  # 목록에 없는 계정의 영통·팬싸 공지 후보 (하루 한 번 검색)
        dc = (json.loads((DATA / "announcements.json").read_text("utf-8")).get("x_vendor_discover") or {}).get("candidates") or {}
        noise = re.compile(r"help (you )?(buy|apply)|apply (for you|service)|대행|代购|代行|買取|รับกด|jasa|jastip|proxy|팬싸컷|cut|front view|직캠|fancam", re.I)
        vnames = [x["name"] for x in cfg.get("x_vendors") or [] if len(x["name"]) > 3]
        dc = {k: v for k, v in dc.items() if not noise.search(v["caption"]) and not any(n_.replace(" ", "").lower() in v["caption"].replace(" ", "").lower() for n_ in vnames)}
        rows = [f"- @{v['author']} {str(v.get('timestamp') or '')[:10]} [{re.sub(r'\s+', ' ', v['caption'])[:80]}]({v['permalink']})"
                for v in sorted(dc.values(), key=lambda v: v.get("timestamp") or "", reverse=True)]
        if rows:
            secs.append(("새 판매처 영통·팬싸 공지 후보", "목록에 없는 계정 — 진짜 판매처면 `targets.yml` x_vendors에 추가, 일정은 `schedule.yml` fansign add", rows))
    except Exception:  # noqa: BLE001
        pass
    try:  # 깨진 외부 링크 (주 1회 collector/linkcheck.py → data/links.json)
        lk = json.loads((DATA / "links.json").read_text("utf-8"))
        rows = [f"- `{', '.join(x['where'])}` {x['url']} — {x['why']}" for x in lk.get("broken") or []]
        rows += [f"- `{', '.join(x['where'])}` {x['url']} — {x['weeks']}주째 접속 안 됨({x['why']})" for x in lk.get("down") or [] if x.get("weeks", 1) >= 2]
        if rows:
            secs.append(("깨진 링크", f"{lk.get('checked', '')} 점검 · 주소를 고치거나 지난 항목이면 빼기 (X·인스타 링크는 확인 안 함)", rows))
    except Exception:  # noqa: BLE001
        pass
    if cfg.get("_fs_unpaired"):
        secs.append(("팬싸 짝이 안 맞는 날", "대면·영통은 항상 같이 열려요 — 빠진 쪽 공지를 찾아 `schedule.yml` fansign add에 넣기", cfg["_fs_unpaired"]))
    path = DATA / "health.md"
    if not secs:
        path.unlink(missing_ok=True)
        return
    lines = ["사이트 데이터에서 손봐야 할 것들을 모아 둔 이슈예요. 수집할 때마다 갱신되고, 다 해결되면 자동으로 닫혀요.", ""]
    for title, how, rows in secs:
        lines += [f"### {title} ({len(rows)})", f"_{how}_", "", *rows[:30], *(["- …"] if len(rows) > 30 else []), ""]
    path.write_text("\n".join(lines), "utf-8")


def write_calendar(cfg, extra_events=()):
    """일정·생일·투표 마감·서포트를 iCal(.ics)로 → 휴대폰 캘린더 구독용."""
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//A2O SOUL Tracker//KO", "CALSCALE:GREGORIAN",
             "METHOD:PUBLISH", "X-WR-CALNAME:A2O SOUL", "X-WR-TIMEZONE:Asia/Seoul", "REFRESH-INTERVAL;VALUE=DURATION:PT6H",
             "BEGIN:VTIMEZONE", "TZID:Asia/Seoul", "BEGIN:STANDARD", "DTSTART:19700101T000000",
             "TZOFFSETFROM:+0900", "TZOFFSETTO:+0900", "TZNAME:KST", "END:STANDARD", "END:VTIMEZONE"]

    def event(uid, summary, start, end=None, all_day=False, rrule=None, url=None, desc=None, alarms=()):
        lines.extend(["BEGIN:VEVENT", f"UID:{uid}@a2o-soul-tracker", f"DTSTAMP:{stamp}"])
        if all_day:
            lines.append(f"DTSTART;VALUE=DATE:{start.replace('-', '')}")
            nxt = (date.fromisoformat(end or start) + timedelta(days=1)).isoformat()
            lines.append(f"DTEND;VALUE=DATE:{nxt.replace('-', '')}")
        else:
            fmt = lambda v: v.replace("-", "").replace(" ", "T").replace(":", "") + "00"
            lines.append(f"DTSTART;TZID=Asia/Seoul:{fmt(start)}")
            lines.append(f"DTEND;TZID=Asia/Seoul:{fmt(end or start)}")
        lines.append(f"SUMMARY:{_ics_escape(summary)}")
        if rrule:
            lines.append(f"RRULE:{rrule}")
        if url:
            lines.append(f"URL:{url}")
        if desc:
            lines.append(f"DESCRIPTION:{_ics_escape(desc)}")
        for mins in alarms:  # 마감 전 알림 (구독 캘린더에서 알림을 지원하는 앱만)
            lines.extend(["BEGIN:VALARM", "ACTION:DISPLAY", f"DESCRIPTION:{_ics_escape(summary)}", f"TRIGGER:-PT{mins}M", "END:VALARM"])
        lines.append("END:VEVENT")

    for i, e in enumerate([e for e in cfg["events"] if not e.get("hide")] + list(extra_events)):
        label = f"[{e['type']}] " if e.get("type") else ""
        if e.get("time") and re.fullmatch(r"\d{2}:\d{2}", e["time"]):
            st = f"{e['date']} {e['time']}"
            en = (datetime.strptime(st, "%Y-%m-%d %H:%M") + timedelta(hours=1)).strftime("%Y-%m-%d %H:%M")
            event(f"event-{e['date']}-{i}", label + e["title"], st, en, url=e.get("url"))
        else:
            event(f"event-{e['date']}-{i}", label + e["title"], e["date"], all_day=True, url=e.get("url"))
    for m in cfg["members"]:
        bd = str(m.get("birthday") or "")
        if re.fullmatch(r"\d{2}-\d{2}", bd):
            year = cfg["debut_date"][:4] or "2026"
            event(f"birthday-{m['name']}", f"🎂 {m['name']} 생일", f"{year}-{bd}", all_day=True, rrule="FREQ=YEARLY")
    for i, v in enumerate(cfg["votes"]):
        end = v["end"] if " " in v["end"] else v["end"] + " 23:59"
        event(f"vote-{i}-{end}", f"🗳 {v.get('show', '')} {v.get('title', '투표')} 마감".strip(), end, url=v.get("url"),
              desc=f"앱: {v['app']}" if v.get("app") else None, alarms=(180, 30))
    for i, x in enumerate(cfg["supports"]):
        if x.get("kind") in ("광고", "서포트", "나눔") or x.get("tbd"):
            continue  # AD_NO_SCHED_V1 (12/23): 광고·서포트는 일정·캘린더 구독에서 뺌 (응원 탭엔 그대로)
        who = f"{x['member']} " if x.get("member") else ""
        event(f"support-{i}-{x['start']}", f"☕ {who}{x.get('kind', '')} {x.get('title', '')}".strip(),
              x["start"][:10], x["end"][:10], all_day=True, url=x.get("url"), desc=x.get("place"))
    lines.append("END:VCALENDAR")
    # 75바이트 줄 접기는 생략해도 주요 캘린더 앱에서 정상 동작
    (DATA / "calendar.ics").write_text("\r\n".join(lines) + "\r\n", "utf-8")


def build(cfg):
    registry = load_json("registry.json", {"videos": {}, "channels": {}, "instagram": {}, "handles": {}})
    history = load_json("history.json", {})

    def points(key, metric):
        return sorted(history.get(key, {}).get(metric, {}).items())

    def last_delta(pts):
        if not pts:
            return None, None
        last = pts[-1][1]
        # 비공개·삭제돼 기록이 멈춘 영상은 예전 하루 증가분이 지금 것처럼 보이지 않게 (어제 이전에 멈추면 증가분 없음)
        if pts[-1][0] < (datetime.now(KST).date() - timedelta(days=1)).isoformat():
            return last, None
        return last, (last - pts[-2][1] if len(pts) >= 2 else None)

    def channel_id(c):
        return c.get("id") or registry.get("handles", {}).get(str(c.get("handle", "")).lstrip("@"))

    kpis, accounts = [], []
    for c in cfg["channels"]:
        cid = channel_id(c)
        if not c.get("kpi") or not cid:
            continue
        pts = points(f"ch:{cid}", "subscribers")
        value, delta = last_delta(pts)
        name = registry["channels"].get(cid, {}).get("title", cid)
        kpis.append({"key": "yt_subs", "label": "유튜브 구독자", "sub": name, "value": value, "delta": delta})
        accounts.append({"name": f"유튜브 구독자 · {name}", "points": pts})
    for u in cfg["instagram"]:
        pts = points(f"ig:{u}", "followers")
        if not pts:
            continue
        value, delta = last_delta(pts)
        kpis.append({"key": "ig_followers", "label": "인스타 팔로워", "sub": f"@{u}", "value": value, "delta": delta})
        accounts.append({"name": f"인스타 팔로워 · @{u}", "points": pts})

    # 공식 인스타 피드 (최신순) + 멤버 언급
    ig_feed = []
    for u, posts in (registry.get("ig_posts") or {}).items():
        if u not in cfg["instagram"]:
            continue
        for m in posts:
            text = (m.get("caption") or "").strip()
            ig_feed.append({"account": u, "at": kst_datetime(m.get("timestamp")), "text": text[:300], "tk": translate.reg(text),
                            "more": len(text) > 300, "url": m.get("permalink"), "likes": m.get("likes"),
                            "comments": m.get("comments"), "members": detect_members(cfg, text)})
    for pid, post in (load_json("announcements.json", {}).get("posts") or {}).items():
        if not pid.startswith("x:") or not post.get("caption"):
            continue
        text = re.sub(r"\s*https://t\.co/\S+", "", post["caption"]).strip()
        ig_feed.append({"account": "x", "at": kst_datetime(post.get("timestamp")), "text": text[:300], "more": len(text) > 300, "tk": translate.reg(text),
                        "url": post.get("permalink"), "likes": None, "comments": None, "members": detect_members(cfg, text)})
    ig_feed.sort(key=lambda x: x["at"], reverse=True)
    # 같은 글을 인스타·X에 같이 올린 경우 하나만 (첫 문장이 같고 3시간 안)
    def first_line(t):
        for ln in t.splitlines():
            ln = re.sub(r"^\[[^\]]*\]\s*", "", ln).strip()
            if re.search(r"[가-힣A-Za-z]{2}", ln) and not ln.startswith("#"):
                return re.sub(r"\W+", "", ln.lower())[:40]
        return ""
    kept = []
    for x in ig_feed:
        k = first_line(x["text"])
        dup = k and any(first_line(y["text"]) == k and abs((datetime.fromisoformat(y["at"]) - datetime.fromisoformat(x["at"])).total_seconds()) < 3 * 3600
                        for y in kept)
        if not dup:
            kept.append(x)
    feed_all = ig_feed  # 화면은 인스타 | X 두 칸이라 칸마다 따로 (같은 글이 양쪽에 있어도 OK)
    ig_feed = kept      # 멤버 언급은 중복 없이

    overrides = {v["id"]: v for v in cfg["videos"]}
    tracked = {channel_id(c) for c in cfg["channels"]}
    shows = {channel_id(c): str(c["show"]) for c in cfg["channels"] if c.get("show")}
    videos = []
    for vid, reg in registry["videos"].items():
        ov = overrides.get(vid, {})
        if ov.get("active") is False or "title" not in reg:
            continue
        if reg.get("gone") and (points(f"yt:{vid}", "views") or [("",)])[-1][0] < (
                datetime.now(KST).date() - timedelta(days=1)).isoformat():
            continue  # 비공개·삭제된 영상 (유튜브에서 못 찾고 조회수 기록도 멈춤)
        if vid not in overrides and reg.get("channel_id") not in tracked and not discovered_ok(cfg, reg):
            continue  # 등록 채널 영상 + 자동 찾기로 찾은 방송사 라디오·예능·출근길 영상만
        if vid not in overrides and (other_group_only(reg["title"]) or other_trainee_only(cfg, reg["title"])):
            continue  # A2O LITE 단독 영상, 소울 멤버가 아닌 연습생 개인 영상
        cat, member = resolve_video(cfg, registry, vid, overrides)
        if vid not in overrides and reg.get("channel_id") not in tracked and cat == "fancam":
            cat, member = "content", ""  # 언론사 출근길 '직캠'은 무대 직캠이 아니라 콘텐츠로
        pts = points(f"yt:{vid}", "views")
        value, delta = last_delta(pts)
        videos.append({
            "id": vid,
            "title": ov.get("title") or reg["title"],
            "category": cat,
            "member": member,
            "published_at": reg.get("published_at"),
            "channel": reg.get("channel_title") or registry["channels"].get(reg.get("channel_id"), {}).get("title", ""),
            "channel_id": reg.get("channel_id"),
            "views": value,
            "delta": delta,
            "points": pts,
            "short": is_short(reg["title"], reg.get("duration_s"), reg.get("yt_short")),
            "predebut": bool(cfg["debut_date"] and kst_date(reg.get("published_at")) < cfg["debut_date"]),
            "members": detect_members(cfg, reg["title"]),
            "series": next((name for name, pat in cfg["series"] if pat.search(reg["title"])), ""),
            "show": shows.get(reg.get("channel_id"), ""),
            **({"found": True, "bc": found_bc(cfg, reg)} if vid not in overrides and reg.get("channel_id") not in tracked else {}),
        })

    slim = ("id", "title", "category", "member", "published_at", "channel", "views", "delta", "short", "predebut",
            "series", "show", "era")
    eras = era_list(cfg)
    for v in videos:
        v["fanchant"] = bool(FANCHANT.search(v["title"]))
        v["era"] = "" if v["predebut"] else era_of(eras, v)
    episodes = build_episodes(videos, slim)
    timeline = build_timeline(cfg, videos, episodes, [pts for a in accounts if a['name'].startswith('유튜브') for pts in [a['points']]])

    mvs = sorted((v for v in videos if v["category"] == "mv"), key=lambda v: v["published_at"] or "", reverse=True)
    for v in mvs:
        v["forecast"] = forecast(v["points"])

    fancams = sorted((v for v in videos if v["category"] == "fancam"), key=lambda v: v["published_at"] or "", reverse=True)
    members = []
    for m in cfg["members"]:
        mine = [v for v in fancams if v["member"] == m["name"]]
        auto = auto_photos(m)
        sign_src = read_yml("members.yml").get("signature_sources") or {}
        members.append({
            "name": m["name"],
            "ko": m.get("ko", ""),
            "nationality": m.get("nationality", ""),
            "birth_year": m.get("birth_year"),
            "position": m.get("position") or "",
            "nicknames": m.get("nicknames") or [],
            "aliases": [str(a) for a in m.get("aliases") or [] if re.fullmatch(r"[A-Za-z][A-Za-z -]+", str(a))],
            "career": m.get("career") or [],
            "notes": m.get("notes") or [],
            "instagram_posts": [str(u) for u in (m.get("instagram_posts") or [])],
            "ig_mentions": [{k: x[k] for k in ("at", "text", "more", "url")} for x in ig_feed if m["name"] in x["members"]][:10],
            "photo": local_img(m.get("photo")) or auto["photo"],
            "color": str(m.get("color")) if re.fullmatch(r"#[0-9a-fA-F]{6}", str(m.get("color") or "")) else "",
            "signature": local_img(m.get("signature")) or auto["signature"],
            # 서명 여러 장: 파일 이름 앞 라벨(서명·사인)별 출처·날짜는 members.yml signature_sources
            "signatures": [{"src": rel, **({k: str(v) for k, v in (sign_src.get(label) or {}).items() if k in ("label", "url") and v})}
                           # 최신순: signature_sources의 date가 늦은 것부터, 날짜 없는 것(처음 올린 서명)은 맨 뒤
                           for label, rel in sorted(auto["signs"], key=lambda x: str((sign_src.get(x[0]) or {}).get("date") or ""), reverse=True)],
            "birthday": str(m.get("birthday") or ""),
            # 그해 생일 해시태그: members.yml birthday_tags(손으로) 우선, 없으면 전날 23시 X 검색으로 찾은 것 (announcements.json bday_tags)
            "birthday_tags": {**{k.split("|")[0]: v["tags"] for k, v in (load_json("announcements.json", {}).get("bday_tags") or {}).items()
                                 if k.endswith("|" + m["name"]) and v.get("tags")},
                              **{str(y): [re.sub(r"\s+", "", str(t)).lstrip("#") for t in (ts or []) if str(t).strip()]
                                 for y, ts in (m.get("birthday_tags") or {}).items()}},
            "mbti": str(m.get("mbti") or ""),
            "match": {k: [str(x) for x in ((m.get("match") or {}).get(k) or [])] for k in ("animal", "vibe", "rest")},
            "real_name": str(m.get("real_name") or ""),
            "drawings": [{"src": local_img(x.get("src")), **{k: str(x[k]) for k in ("label", "url") if x.get(k)}}
                         for x in (m.get("drawings") or []) if isinstance(x, dict) and local_img(x.get("src"))],
            "profile_history": profile_history(m) + [{**x, "label": cfg["info"]["photo_labels"].get(x["label"], x["label"])}
                                                     for x in auto["extra"]
                                                     if x["photo"] not in {h.get("photo") for h in profile_history(m)}],
            "fancam_count": len(mine),
            "fancam_views": sum(v["views"] or 0 for v in mine),
            "fancam_delta": sum(v["delta"] or 0 for v in mine) or None,
            "fancams": [{k: v[k] for k in slim} for v in mine],
            "predebut": [{k: v[k] for k in slim}
                         for v in sorted(videos, key=lambda v: v["published_at"] or "", reverse=True)
                         if v["predebut"] and (m["name"] in v["members"] or (not v["members"] and in_unit(m, v)))],
        })

    kpis.append({
        "key": "mv_total", "count": len(mvs), "label": "MV 총 조회수", "sub": f"{len(mvs)}편",
        "value": sum(v["views"] or 0 for v in mvs),
        "delta": sum(v["delta"] or 0 for v in mvs) or None,
    })
    kpis.append({
        "key": "fancam_total", "count": len(fancams), "label": "직캠 총 조회수", "sub": f"{len(fancams)}개",
        "value": sum(v["views"] or 0 for v in fancams),
        "delta": sum(v["delta"] or 0 for v in fancams) or None,
    })

    by_id = {v["id"]: v for v in videos}
    today = datetime.now(KST).date().isoformat()
    auto_events, notices, pending, auto_votes, prerecs = auto_items(today)
    # schedule.yml fansign: 자동으로 읽은 팬싸·영통 공지 고치기(fix)·못 읽은 일정 추가(add)
    fs = read_yml("schedule.yml").get("fansign") or {}
    keys = ("date", "time", "apply_start", "apply_end", "announce", "url", "post")
    for f in fs.get("fix") or []:
        for n in notices:
            if f.get("match") and str(f["match"]) in n["title"] and (not f.get("date") or str(f["date"]) == n.get("date")):
                n.update({k: str(f[k]) for k in keys if f.get(k)})
    # drop: 자동으로 잘못 읽은 공지 빼기 (match 제목 + date) — 공지 카드·일정 둘 다
    for d_ in fs.get("drop") or []:
        hit = lambda x: str(d_.get("match", "")) in x.get("title", "") and (not d_.get("date") or str(d_["date"]) == x.get("date"))  # noqa: E731
        if d_.get("match"):
            notices[:] = [n for n in notices if not hit(n)]
            auto_events[:] = [e for e in auto_events if not hit(e)]
    for a in fs.get("add") or []:
        if not (a.get("date") and a.get("title")):
            continue
        past = str(a["date"]) < today  # 지난 건 공지 카드에서만 빼고 일정에는 남김 (방문 그래프 표시·지난 일정)
        row = {"date": str(a["date"]), "time": str(a.get("time") or ""), "title": str(a["title"]), "short": str(a.get("short") or ""),
               "kind": "event", "label": announce.KINDS.get("event", "행사"), "post": str(a.get("post") or a.get("url") or ""),
               "key": f"manual|{a['date']}|{a['title']}", **{k: str(a[k]) for k in ("apply_start", "apply_end", "announce", "url") if a.get(k)}}
        if not past and not any(n.get("date") == row["date"] and n["title"] == row["title"] for n in notices):
            notices.append(row)
        if not any(e["date"] == row["date"] and e["title"] == row["title"] for e in cfg["events"]):
            cfg["events"].append({"date": row["date"], "time": row["time"] or None, "type": "행사", "title": row["title"],
                                  "url": row["post"] or None, **({"short": row["short"]} if row["short"] else {})})
    # 음원 총공팀 글 → 총공 일정(일정 탭, 팬 주최라 알림·트윗 없음) + 응원 탭 '음원 총공' 블록
    stream_team = {}
    for handle, st in ((load_json("announcements.json", {}).get("x_stream") or {})).items():
        posts = st.get("posts") or []
        pushes = stream_pushes(posts)
        for x in pushes:
            if not any(e["date"] == x["date"] and e["title"] == x["title"] for e in cfg["events"]):
                cfg["events"].append({"date": x["date"], "time": x["start"], "type": "총공", "title": x["title"], "short": "총공",
                                      "url": x["post"] or None, "credit": f"@{handle}"})
        now_s = datetime.now(KST).strftime("%Y-%m-%d %H:%M")
        stream_team = {"handle": handle, "url": f"https://x.com/{handle}",
                       "pushes": [x for x in pushes if f"{x['date']} {x['end']}" >= now_s][:4],
                       "posts": [{"text": "\n".join([ln for ln in (p_.get("caption") or "").splitlines() if ln.strip()][:4])[:220],
                                  "url": p_["permalink"], "at": p_.get("timestamp")} for p_ in posts[:3]]}
    # 같은 행사를 판매처가 다시 올리면(재공지·수정) 같은 날짜·시간·제목이 두 번 생김 → 최신 글 하나만
    uniq = {}
    for n in notices:
        k = (n.get("date"), n.get("time") or "", n.get("title"))
        old_ = uniq.get(k)
        if not old_ or str(n.get("key", "")).split("|")[0] > str(old_.get("key", "")).split("|")[0]:
            uniq[k] = n
    notices = list(uniq.values())
    # VOTE_WIN_NOT_VOTE_V1 (12/31): 'N월 생일의 주인공 축하드립니다 + 광고 시안 접수' 글이 접수 기한 때문에 투표로 잡힘 → 구글 폼(시안 접수)은 투표가 아님
    auto_votes = [v for v in auto_votes if not re.search(r"//(forms\.gle|docs\.google\.com/forms)/", v.get("url") or "")]
    # 제목 끝의 '투표 OPEN!'·'중간 집계 D-1!'은 떼기 ('마감 임박 … 투표 OPEN!'처럼 앞뒤가 안 맞음). 12/31 18:00 마감 투표는 이미 트윗이 나가서 그대로(제목이 바뀌면 또 나감)
    for v in auto_votes:
        if v["end"] > "2026-12-31 18:00":
            t_ = re.sub(r"[\s,·]*(투표\s*)?(OPEN|오픈|(중간\s*집계\s*)?D-\d+)\s*!*\s*$", "", v["title"], flags=re.I).strip()
            v["title"] = t_ if len(t_) >= 6 else v["title"]
    # VOTE_SAME_LINK_V1 (12/31): 같은 투표를 'OPEN'·'중간집계 D-1'처럼 제목만 바꿔 다시 알린 글이 투표 두 개로 잡혀 마감 트윗도 두 번 나감
    #   → 투표 링크와 마감 시각이 같으면 하나로 (맨 처음 올라온 글). 앱 첫 화면처럼 투표마다 다르지 않은 링크는 제외
    by_link, solo = {}, []
    sid = lambda v: int((re.findall(r"/status/(\d+)", v.get("source") or "") or ["0"])[0])
    for v in auto_votes:
        link = re.sub(r"^https?://(www\.)?", "", v.get("url") or "").rstrip("/")
        if len(link.partition("/")[2]) < 5 or "/status/" in link:
            solo.append(v)
        elif (link, v["end"]) not in by_link or sid(v) < sid(by_link[(link, v["end"])]):
            by_link[(link, v["end"])] = v
    auto_votes = [v for v in auto_votes if v in solo or v in by_link.values()]
    have = {(v["end"], v.get("show", ""), v.get("title", "")) for v in cfg["votes"]}
    have_app = {(v["end"][:10], v.get("app", "")) for v in cfg["votes"] if v.get("app")}
    cfg["votes"] += [v for v in auto_votes if (v["end"], v["show"], v["title"]) not in have
                     and not (v["app"] and (v["end"][:10], v["app"]) in have_app)]
    seen = {(e["date"], e["title"]) for e in cfg["events"]}
    annivs = anniversaries(cfg["debut_date"])
    soon = (date.fromisoformat(today) + timedelta(days=120)).isoformat()
    # 지난 일정도 달력에 남김 (PAST_DAYS일 전까지) — 목록·'다가오는 일정'은 화면에서 오늘 이후만
    past_from = (date.fromisoformat(today) - timedelta(days=PAST_DAYS)).isoformat()
    all_events = sorted([e for e in cfg["events"] if e["date"] >= past_from and not e.get("hide")]
                        + [e for e in auto_events + youtube_upcoming(registry, today) if (e["date"], e["title"]) not in seen]
                        + [a for a in annivs if past_from <= a["date"] <= soon],
                        key=lambda e: (e["date"], e.get("time") or ""))
    # 지난 음방 출연: 음방 영상이 올라온 회차 → 달력에 '○○ 출연' (공지로 이미 잡힌 날은 건너뜀)
    have = {(e["date"], e["title"]) for e in all_events}
    for ep in episodes:
        title = f"{ep['show']} 출연"
        if ep["date"] < today and ep["date"] >= past_from and (ep["date"], title) not in have:
            vid = next((v for v in ep["videos"] if v["category"] != "fancam"), ep["videos"][0])
            all_events.append({"date": ep["date"], "time": None, "type": "음방", "title": title,
                               "url": f"https://youtu.be/{vid['id']}", "auto": True, "past": True})
            have.add((ep["date"], title))
    all_events.sort(key=lambda e: (e["date"], e.get("time") or ""))
    write_pending(pending)
    _by_new = sorted(videos, key=lambda v: v["published_at"] or "", reverse=True)  # 최신 영상 칸: 직캠 탭도 있어서 직캠 12개 + 나머지 12개
    recent = sorted([v for v in _by_new if v["category"] != "fancam"][:12] + [v for v in _by_new if v["category"] == "fancam"][:12],
                    key=lambda v: v["published_at"] or "", reverse=True)
    today = datetime.now(KST).date().isoformat()

    stores_state = load_json("announcements.json", {}).get("x_stores") or {}
    media_state = load_json("announcements.json", {}).get("x_media") or {}
    dashboard = {
        "updated_at": registry.get("collected_at"),
        "debut_date": cfg["debut_date"],
        "kpis": kpis,
        "accounts": accounts,
        "ig_feed": [x for x in feed_all if x["account"] != "x"][:15] + [x for x in feed_all if x["account"] == "x"][:15],
        "photos": photo_feed(cfg, registry, load_json("announcements.json", {})),
        "notice_posts": notice_feed(cfg, registry, load_json("announcements.json", {})),
        "media_posts": (mfeed := media_feed(cfg, media_state)),
        "reels": tag_mems(cfg, ig_reels(registry, media_feed(cfg, media_state, limit=200, keep_video=True))),  # 릴스 링크 글은 매체 칸에선 빠지니 따로
        "spotify": spotify_summary(),
        "sales": __import__("sales").summary(),
        "radio_plays": __import__("radio").summary(),
        "kcharts": __import__("kcharts").summary(),
        "spotify_country": __import__("spotify_country").summary(),
        "itunes": __import__("itunes").summary(),
        "media_cams": media_cams(media_state),
        # 리트윗용: 매체·방송사 계정의 A2O SOUL 글 전부 (릴스·영상·유튜브 링크 글 포함)
        "media_posts_tw": tag_mems(cfg, media_feed(cfg, media_state, keep_video=True)),
        "official_x": [{"url": m["permalink"], "at": kst_datetime(m["timestamp"])}
                       for k, m in sorted((load_json("announcements.json", {}).get("posts") or {}).items(), key=lambda kv: kv[1].get("timestamp") or "", reverse=True)
                       if k.startswith("x:") and "/a2o_soul/status/" in (m.get("permalink") or "").lower() and m.get("timestamp")][:20],
        "pc_events": sorted(pc_events(load_json("announcements.json", {})) + [  # info.yml pc_events: 검색 기간(7일)이 지난 공지를 손으로
            {"vendor": "", "place": "", "kind": "lucky", "count": 0, "tags": [], "start": "", "end": "", "url": "", "at": "", **e}
            for e in cfg.get("pc_events") or []
            if (not e.get("until") or str(e["until"]) >= datetime.now(KST).strftime("%Y-%m-%d"))],
            key=lambda e: str(e.get("at") or ""), reverse=True),
        "vote_wins": vote_wins(load_json("announcements.json", {})),
        "show_fancams": sorted(({"url": m["permalink"], "at": kst_datetime(m["timestamp"]), "by": m.get("author_name") or m.get("author")}
                                 for m in ((load_json("announcements.json", {}).get("x_show_photos") or {}).get("fancams") or {}).values()
                                 if m.get("permalink") and m.get("timestamp")), key=lambda x: x["at"], reverse=True)[:20],
        "mvs": mvs,
        "members": [{**m, **({"cheek": _ck[m["photo"]]} if m.get("photo") in _ck else {})} for _ck in [load_json("cheeks.json", {})] for m in members],  # 말랑이 볼 위치
        "group_links": cfg["group_links"],
        "group_posts": [str(u) for u in cfg.get("group_posts") or []],
        # 콘텐츠·MV 중 제목에 멤버가 나오면 mems (멤버 창 '나온 콘텐츠') — 1~5명일 때만 (전원 나열 영상은 빼고)
        "videos": [{**{k: v[k] for k in slim}, **({"mems": ms} if v["category"] != "fancam" and 0 < len(ms := detect_members(cfg, v["title"])) <= 5 else {}),
                    **({"found": True, "bc": v["bc"]} if v.get("found") else {})}  # 자동 찾기 영상: 방송사 채널이면 bc (알림·트윗은 bc만, webpush)
                   for v in sorted(videos, key=lambda v: v["published_at"] or "", reverse=True)],
        "recent": [{k: v[k] for k in slim} for v in recent],
        "fanchants": [{**{k: v[k] for k in slim}, "song": song_of(v["title"])}
                      for v in sorted(videos, key=lambda v: v["published_at"] or "", reverse=True) if v["fanchant"]],
        "episodes": episodes,
        "timeline": timeline,
        "events": all_events,
        "collabs": sorted(cfg["collabs"], key=lambda c: (c["date"], c.get("time") or "")),
        "notices": sorted(notices, key=lambda x: (x.get("date") or "9999", x.get("time") or "99:99")),  # 가까운 날짜부터
        "categories": CATEGORIES,
        "feedback_url": str(cfg.get("feedback_url") or ""),
        "push": {k: str(v) for k, v in (cfg.get("push") or {}).items() if k in ("api", "vapid_public", "google_client_id", "turnstile_sitekey") and v},
        "yt_channels": sorted(registry.get("channels") or {}),  # Cloudflare Worker가 YouTube 새 영상 즉시 알림(WebSub) 구독에 씀
        "votes": [v for v in cfg["votes"] if v["end"] >= now_kst_str()],
        "hma": hma.load(),  # HMA_RANK_V1 신인상 공식 합산 순위
        "prerecs": prerecs,
        "nominees": nominees(today),
        "photocards": photocards(cfg),
        "streaming": cfg["streaming"],
        "stream_playlist": cfg["stream_playlist"],
        "stream_team": stream_team,
        "charts": cfg["charts"],
        "chart_moves": cfg.get("chart_moves", [])[-30:],
        "supports": sorted((x for x in cfg["supports"] if x["end"] >= today), key=lambda x: x["start"]),
        "howto": cfg["howto"],
        "donate": cfg["donate"],
        "tr": cfg["tr"],
        "info": {**cfg["info"], "offline_stores": [  # 입고 글이 더 최근에 잡혔으면 날짜·글 링크 갱신 + 입고 글 목록
            {**x, **({"date": seen["date"], "url": seen["url"]} if (seen := (stores_state.get("seen") or {}).get(x["handle"].lower()) or {})
                      and seen.get("date", "") >= x["date"] else {}),
             "posts": store_posts(x, seen)}
            for x in cfg["info"].get("offline_stores") or []]},
        "guide": {"course": [{**c, **{k: by_id[c["id"]][k] for k in slim}}
                             for c in cfg["guide"]["course"] if c["id"] in by_id],
                  "tips": cfg["guide"]["tips"], "beginner": cfg["guide"]["beginner"],
                  "steps": cfg["guide"]["steps"], "faq": cfg["guide"]["faq"]},
    }
    save_json("dashboard.json", dashboard)
    write_calendar(cfg, [e for e in all_events if e.get("auto") and not e.get("anniv") and not e.get("past")] + annivs)
    official = [(registry["channels"].get(channel_id(c), {}).get("title") or channel_id(c), channel_id(c), int(c.get("stale_days") or 14))
                for c in cfg["channels"] if (c.get("kpi") or c.get("mv")) and channel_id(c)]
    # 팬싸는 항상 대면·영통이 짝으로 열림 (주최는 다를 수 있음) — 앞으로 30일 안에 한쪽만 있는 날짜는 점검에 띄움
    kind_of = lambda x: "대면" if re.search(r"팬싸|대면|(?<!영상통화 )팬사인회", f"{x.get('short', '')} {x.get('title', '')}") and not re.search(r"영통|영상통화", f"{x.get('short', '')} {x.get('title', '')}") \
        else "영통" if re.search(r"영통|영상통화", f"{x.get('short', '')} {x.get('title', '')}") else None  # noqa: E731
    lim = (datetime.fromisoformat(today) + timedelta(days=30)).date().isoformat()
    by_day = {}
    for x in [*cfg["events"], *auto_events, *notices]:
        d_, k_ = str(x.get("date") or ""), kind_of(x)
        if k_ and today <= d_ <= lim:
            by_day.setdefault(d_, {}).setdefault(k_, set()).add(x.get("title", ""))
    # 같은 판매처라도 영통·대면 날짜가 며칠 다를 수 있어서 (위드뮤 11/25·11/27) 앞뒤 3일 안에 반대쪽이 있으면 짝으로 봄
    near = lambda d_, k_: any(k_ in by_day.get((date.fromisoformat(d_) + timedelta(days=o_)).isoformat(), {}) for o_ in range(-3, 4))  # noqa: E731
    cfg["_fs_unpaired"] = [f"- {d_}: {'·'.join(sorted(t_ for t_ in ts))} — 앞뒤 3일 안에 {'영통' if k_ == '대면' else '대면'} 일정이 없음 (주최가 다를 수 있음)"
                           for d_, v in sorted(by_day.items()) for k_, ts in v.items() if not near(d_, "영통" if k_ == "대면" else "대면")]
    write_health(cfg, videos, members, today, official, stores_state.get("candidates") or {}, media_state)
    print(f"dashboard.json 생성: 영상 {len(videos)}개 (MV {len(mvs)}, 직캠 {len(fancams)}), 일정 {len(dashboard['events'])}개")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--build", action="store_true", help="수집 없이 dashboard.json만 생성")
    ap.add_argument("--rescan", action="store_true", help="채널 업로드를 처음부터 다시 훑기 (필터·멤버 표기 바꾼 뒤)")
    args = ap.parse_args()
    cfg = load_config()
    if not args.build:
        collect(cfg, rescan=args.rescan)
        api = (cfg.get("push") or {}).get("api")
        if api:  # 총공팀이 입력한 차트 순위 (chart.html → Worker)
            try:
                r = requests.get(f"{api.rstrip('/')}/charts", timeout=20)
                r.raise_for_status()
                save_json("chart_entries.json", [x for x in r.json() if isinstance(x, dict)])
            except Exception as e:  # noqa: BLE001
                print(f"[차트] 입력 순위 못 받음: {e}")
    if not args.build:  # 멤버 사진 볼 위치 (말랑이) — 사진이 바뀐 멤버만 얼굴 인식, 모델 없으면 건너뜀
        try:
            import cheeks
            cheeks.run(load_json("dashboard.json", {}).get("members") or [])
        except Exception as e:  # noqa: BLE001
            print(f"[볼 위치] 건너뜀: {type(e).__name__} {e}")
    build(cfg)
    # 번역 원문은 화면에 실제로 나오는 글만 (공식 피드·공지·공식 릴스)
    _d = load_json("dashboard.json", {})
    _used = {x.get("tk") for k in ("ig_feed", "notice_posts", "reels") for x in _d.get(k) or [] if x.get("tk")}
    translate.SRC = {k: v for k, v in translate.SRC.items() if k in _used}
    translate.save_src(DATA)
    if not args.build:  # 공식 글 번역 (새 글만, ANTHROPIC_API_KEY 있을 때)
        try:
            translate.run(DATA)
        except Exception as e:  # noqa: BLE001
            print(f"[번역] 건너뜀: {type(e).__name__} {e}")
        try:  # TR_AUTO_V1: 사이트 문구 중 번역 없는 것 (서포트·투표 제목 등) — 다음 빌드부터 화면에 나옴
            translate.ui_run(DATA)
        except Exception as e:  # noqa: BLE001
            print(f"[문구 번역] 건너뜀: {type(e).__name__} {e}")
    if not args.build:  # 매시간 수집 때만 (배포용 --build에선 안 보냄)
        try:
            import webpush
            save_json("push_state.json", webpush.run(load_json("dashboard.json", {}), cfg, load_json("push_state.json", {})))
        except Exception as e:  # noqa: BLE001
            print(f"[푸시] 건너뜀: {type(e).__name__} {e}")


if __name__ == "__main__":
    main()
