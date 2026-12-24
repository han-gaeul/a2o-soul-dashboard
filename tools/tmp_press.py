import hashlib, sys, time, requests
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
Q = ['"A2O SOUL"', '"A2O SOUL" best songs 2026', '"A2O SOUL" best albums 2026', '"A2O SOUL" ranked', '"A2O SOUL" review', '"A2O SOUL" interview', '"A2O SOUL" rookie', '"A2O SOUL" "Dancing in the Dark"', '"A2O SOUL" SUPERSTAR', '"A2O SOUL" "Lee Soo Man"']
out = {}
for w in ("when:3d", "after:2026-10-01"):
    for q in Q:
        try:
            r = requests.get("https://news.google.com/rss/search", params={"q": f"{q} {w}", "hl": "en-US", "gl": "US", "ceid": "US:en"}, headers={"User-Agent": "Mozilla/5.0"}, timeout=20)
            r.raise_for_status(); its = list(ET.fromstring(r.content).iter("item"))
        except Exception as e:
            print("ERR", q, w, type(e).__name__, str(e)[:100]); continue
        print("Q", w, q, len(its))
        for it in its:
            t = it.findtext("title") or ""
            d = parsedate_to_datetime(it.findtext("pubDate")).strftime("%Y-%m-%d")
            out.setdefault(t.lower(), (d, it.findtext("source") or "", t, it.findtext("link") or ""))
        time.sleep(1)
print("TOTAL", len(out))
for d, s, t, u in sorted(out.values(), reverse=True):
    print("ROW\t" + "\t".join((d, s, t)))
