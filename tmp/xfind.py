# 임시: 최근 7일 A2O SOUL 언급한 인증 계정 찾기 (한 번만, 최대 100글)
import os, json, requests, collections, yaml
H = {"Authorization": "Bearer " + os.environ["X_BEARER_TOKEN"]}
q = '(A2OSOUL OR "A2O SOUL" OR 에이투오소울 OR "에이투오 소울") is:verified -is:retweet -is:reply'
r = requests.get("https://api.x.com/2/tweets/search/recent", headers=H, params={"query": q, "max_results": 100, "expansions": "author_id", "user.fields": "username,name,verified_type,public_metrics", "tweet.fields": "created_at"}, timeout=30)
j = r.json()
users = {u["id"]: u for u in (j.get("includes") or {}).get("users", [])}
known = {str(x.get("handle", "")).lower() for x in (yaml.safe_load(open("targets.yml")).get("x_media") or [])}
c = collections.Counter(t["author_id"] for t in j.get("data", []))
out = []
for uid, n in c.most_common():
    u = users.get(uid, {})
    out.append(f'{n}\t{u.get("username")}\t{u.get("name")}\t{u.get("verified_type")}\t{(u.get("public_metrics") or {}).get("followers_count")}\t{"known" if str(u.get("username","")).lower() in known else ""}')
open("xfind.txt", "w").write("\n".join(out) + f"\n\nstatus {r.status_code} count {len(j.get('data', []))}\n")
print(open("xfind.txt").read())
