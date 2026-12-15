# 임시: 미리보기 스크린샷 + 다른 언어 화면에 남은 한국어 찾기 (PR 머지 전에 지움)
import re, json, sys
from playwright.sync_api import sync_playwright

HANGUL = re.compile(r"[가-힣]")
out = {"hangul": {}}
with sync_playwright() as p:
    b = p.chromium.launch()
    for lang in ["zh", "en"]:
        for vw, tag in [((390, 844), "m"), ((1400, 900), "pc")]:
            pg = b.new_page(viewport={"width": vw[0], "height": vw[1]}, device_scale_factor=2, timezone_id="Asia/Seoul")
            errs = []; pg.on("pageerror", lambda e, errs=errs: errs.append(str(e)))
            pg.goto(f"http://localhost:8000/site/?lang={lang}#cheer")
            pg.wait_for_timeout(5000)
            pg.evaluate("localStorage.setItem('hsPicked','true')")
            for sec in ["chartsSec", "showSchedSec"]:
                if not pg.query_selector(f"#{sec}"):
                    out["hangul"][f"{lang}-{tag}-{sec}-missing"] = []
                    continue
                pg.evaluate(f"document.getElementById('{sec}').scrollIntoView()"); pg.wait_for_timeout(600)
                btns = pg.query_selector_all(f"#{sec} .now-tabs button") or [None]
                for i, bt in enumerate(btns):
                    if bt:
                        bt.evaluate("b => b.click()"); pg.wait_for_timeout(1200)
                    txt = pg.inner_text(f"#{sec}")
                    lines = sorted({l.strip() for l in txt.splitlines() if HANGUL.search(l)})
                    out["hangul"][f"{lang}-{tag}-{sec}-{i}"] = lines
                    pg.locator(f"#{sec}").screenshot(path=f"shots/{lang}-{tag}-{sec}-{i}.png")
            out.setdefault("errors", {})[f"{lang}-{tag}"] = errs
            pg.close()
    b.close()
json.dump(out, open("shots/hangul.json", "w"), ensure_ascii=False, indent=1)
