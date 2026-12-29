"""샤오홍슈(小红书)용 중국어 카드·글 초안 → site/img/xhs/ (*.jpg + xhs.json) — 운영자가 tweet.html '📕 小红书' 탭에서 복사해 직접 올림
- 이번 주 일정 (일~토, 목요일부터 다음 주도 · 일정이 바뀌면 다시) : 음방·행사·생카·광고, 시간은 KST + 베이징 시간
- 판매량: 한터 일간(15위 안·500장 이상)·월간, 써클 주간 10위 안·누적 돌파 (트윗과 같은 기준)
사용: python tools/make_xhs.py [--check]   (Playwright) — update.yml Chart card 단계
"""
import hashlib
import json
import re
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import quote

R = Path(__file__).resolve().parent.parent
OUT = R / "site" / "img" / "xhs"
LIST = OUT / "xhs.json"
KST = timezone(timedelta(hours=9))
sys.path.insert(0, str(R / "collector"))
import sales  # noqa: E402

TAGS = "#A2OSOUL #A2O_SOUL #에이투오소울 #a2osoul成员 #A2OSOUL应援"
WD = "一二三四五六日"
TYPE_ZH = {"음방": "打歌", "방송": "节目", "행사": "活动", "라디오": "电台", "라이브": "直播", "기타": "其他"}


def zh(title, tr):
    """한국어 제목 → 중국어 (translations.yml zh, 'OO 출연' → 'OO 出演', 없으면 그대로)"""
    t = (tr.get(title) or {}).get("zh")
    if t:
        return t
    m = re.match(r"^(.+?) 출연$", title or "")
    if m:
        return f"{(tr.get(m.group(1)) or {}).get('zh') or m.group(1)} 出演"
    return None  # 번역 없는 일정은 카드에서 뺌 (한국어 섞이면 읽기 어려움)


def week_post(d, today, nxt=False):  # nxt: 다음 주 카드 (목요일부터 미리 만들어 둠)
    # 한 주 = 일~토 (운영자 요청). 변수 이름은 예전 그대로 mon=시작일·sun=끝날
    mon = today - timedelta(days=(today.weekday() + 1) % 7) + timedelta(days=7 if nxt else 0)
    sun = mon + timedelta(days=6)
    tr = d.get("tr") or {}
    rows = []
    for e in d.get("events") or []:
        if not (mon.isoformat() <= e["date"] <= sun.isoformat()) or e.get("anniv") or e.get("hide"):
            continue
        if e.get("type") not in ("음방", "방송", "행사", "라이브", "라디오") or "인원 체크" in (e.get("title") or ""):
            continue
        tz = zh(e["title"], tr)
        if not tz:
            continue
        dd = date.fromisoformat(e["date"])
        tm = e.get("time") or ""
        bj = f"{(int(tm[:2]) - 1) % 24:02d}{tm[2:]}" if re.fullmatch(r"\d\d:\d\d", tm) else ""
        rows.append({"k": e["date"] + tm, "d": f"{dd.month}/{dd.day}", "w": f"周{WD[dd.weekday()]}" + (f" {tm}" if tm else ""),
                     "t": tz, "s": f"北京时间 {bj}" if bj else TYPE_ZH.get(e.get("type"), "")})
    for s in d.get("supports") or []:
        if mon.isoformat() <= s["start"] <= sun.isoformat():
            dd = date.fromisoformat(s["start"])
            who = next((m.get("real_name", "").split("(")[-1].rstrip(")") for m in d.get("members") or [] if m.get("name") == s.get("member")), "") if s.get("member") else ""
            rows.append({"k": s["start"] + "~", "d": f"{dd.month}/{dd.day}", "w": f"周{WD[dd.weekday()]}",
                         "t": f"{s.get('member') or 'A2O SOUL'} {(tr.get(s.get('kind')) or {}).get('zh') or s.get('kind')}",
                         "s": "" if re.search(r"[가-힣]", s.get("place") or "") else (s.get("place") or "")[:24]})
    if not rows:
        return None
    rows.sort(key=lambda r: r["k"])
    seen, uniq = set(), []
    for r in rows:  # 같은 날 같은 제목은 한 줄
        if (r["d"], r["t"]) not in seen:
            seen.add((r["d"], r["t"]))
            uniq.append(r)
    rng = f"{mon.month}/{mon.day}-{sun.month}/{sun.day}"
    wk = "下周" if nxt else "本周"
    body = [f"📅 A2O SOUL{wk}行程（{rng}）", ""]
    body += [f"▪️ {r['d']}（{r['w']}）{r['t']}" + (f"｜{r['s']}" if r["s"] else "") for r in uniq]
    body += ["", "时间为韩国时间（北京时间晚1小时）", "行程会更新，以官方公告为准💜", "", TAGS]
    card = {"kicker": "A2O SOUL WEEKLY", "head": f"{wk}行程", "sub": rng, "rows": uniq}
    key = hashlib.md5(json.dumps(uniq, ensure_ascii=False).encode()).hexdigest()[:6]
    return {"id": f"{'wknext' if nxt else 'week'}_{mon.isoformat()}_{key}", "kind": "week", "title": f"{wk}行程{rng}💜A2O SOUL"[:20],
            "body": "\n".join(body), "card": card}


def sales_posts():
    out = []
    h = sales.hanteo_highlight()
    if h and (datetime.now(KST).date() - date.fromisoformat(h["date"])).days <= 2:
        dd = date.fromisoformat(h["date"])
        pills = [f"单日 {h['sales']:,}张"] if h.get("sales", 0) >= 500 else []
        out.append({"id": f"ht_{h['date']}", "kind": "sales", "title": f"Hanteo日榜第{h['rank']}名🎉",
                    "body": f"💿 {h['album']} Hanteo专辑日榜第{h['rank']}名（{dd.month}/{dd.day}统计）\n" + (f"单日{h['sales']:,}张（按门店登记销售计）\n" if pills else "")
                            + f"\n谢谢大家的支持💜\n\n{TAGS}",
                    "card": {"kicker": f"Hanteo 专辑日榜 · {dd.month}/{dd.day}统计", "head": "", "rank": h["rank"], "album": h["album"], "pills": pills}})
    m = sales.hanteo_monthly_highlight()
    if m:
        mo = int(m["date"][5:7])
        out.append({"id": f"htm_{m['date']}", "kind": "sales", "title": f"Hanteo{mo}月榜第{m['rank']}名🎉"[:20],
                    "body": f"💿 {m['album']} Hanteo专辑月榜第{m['rank']}名（{mo}月）\n{mo}月共{m['sales']:,}张\n\n谢谢大家的支持💜\n\n{TAGS}",
                    "card": {"kicker": f"Hanteo 专辑月榜 · {mo}月", "rank": m["rank"], "album": m["album"], "pills": [f"{mo}月 {m['sales']:,}张"]}})
    c = sales.circle_highlight()
    if c:
        f_, t_ = c["from"], c["to"]
        wk = f"{int(f_[5:7])}/{int(f_[8:10])}-{int(t_[5:7])}/{int(t_[8:10])}"
        if c.get("milestone", True):
            body = f"💿 {c['album']} Circle榜累计销量突破{c['man']}万张\n累计{c['cum']:,}张 · {wk}周销量{c['week_sales']:,}张（按出货量计）"
            card = {"kicker": "Circle 累计销量", "rank": c["man"], "unit": "万张", "album": c["album"], "pills": [f"累计 {c['cum']:,}张"]}
            title = f"Circle累计破{c['man']}万张🎉"
        else:
            body = f"💿 {c['album']} Circle专辑周榜第{c['rank']}名（{wk}）\n周销量{c['week_sales']:,}张 · 累计{c['cum']:,}张（按出货量计）"
            card = {"kicker": f"Circle 专辑周榜 · {wk}", "rank": c["rank"], "album": c["album"], "pills": [f"周出货 {c['week_sales']:,}张", f"累计 {c['cum']:,}张"]}
            title = f"Circle周榜第{c['rank']}名🎉"
        out.append({"id": f"cc_{c['week']}", "kind": "sales", "title": title[:20], "body": body + f"\n\n谢谢大家的支持💜\n\n{TAGS}", "card": card})
    return out


def wanted():
    d = json.loads((R / "data" / "dashboard.json").read_text(encoding="utf-8"))
    today = datetime.now(KST).date()
    posts = [p for p in [week_post(d, today)] + ([week_post(d, today, nxt=True)] if today.weekday() >= 3 else []) + sales_posts() if p]
    have = {x["id"] for x in (json.loads(LIST.read_text(encoding="utf-8")) if LIST.exists() else [])}
    return [p for p in posts if p["id"] not in have]


def main():
    todo = wanted()
    if "--check" in sys.argv:
        print("1" if todo else "0")
        return
    if not todo:
        return
    OUT.mkdir(parents=True, exist_ok=True)
    items = json.loads(LIST.read_text(encoding="utf-8")) if LIST.exists() else []
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1080, "height": 1440})
        for x in todo:
            pg.goto("about:blank")  # 해시만 바뀌면 다시 안 그려져서 매번 새로 열기
            pg.goto((R / "tools" / "xhs_card.html").as_uri() + "?" + x["id"] + "#" + quote(json.dumps(x["card"], ensure_ascii=False)))
            pg.wait_for_timeout(1200)
            pg.screenshot(path=str(OUT / f"{x['id']}.jpg"), type="jpeg", quality=90)
            if x["kind"] == "week":  # 같은 주 예전 판은 지움
                for old in [i for i in items if i["kind"] == "week" and i["id"].rsplit("_", 1)[0] == x["id"].rsplit("_", 1)[0]]:
                    items.remove(old)
                    (OUT / old["image"]).unlink(missing_ok=True)
            items.insert(0, {"id": x["id"], "kind": x["kind"], "title": x["title"], "body": x["body"], "image": f"{x['id']}.jpg",
                             "at": datetime.now(KST).isoformat(timespec="minutes")})
            print("xhs", x["id"])
        b.close()
    for old in items[20:]:  # 최근 20개만
        (OUT / old["image"]).unlink(missing_ok=True)
    LIST.write_text(json.dumps(items[:20], ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
