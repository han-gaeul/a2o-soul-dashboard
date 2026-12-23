import json,urllib.request as u,urllib.parse as p,os
ids={"bigc":1575835045,"higher":1672001935,"upick":6443780271,"idolchamp":1185735018,"mnetplus":6443405421,"coogoong":1641638840,"kiwing":6749723550,"muniverse":6749677921,"mubeat":1320789688,"linc":6467824343,"picnic":6504887262,"ktopstar":6503354936,"my1pick":1496135213}
g=lambda x:u.urlopen(u.Request(x,headers={"User-Agent":"Mozilla/5.0"}),timeout=20).read()
os.makedirs("icons_tmp",exist_ok=True);R={}
def save(k,r):
    R[k]=[r["trackName"],r["sellerName"],r["trackId"]];open(f"icons_tmp/{k}.png","wb").write(g(r["artworkUrl512"]))
for k,i in ids.items():
    for c in("kr","us"):
        try:
            r=json.loads(g(f"https://itunes.apple.com/lookup?id={i}&country={c}"))["results"]
            if r: save(k,r[0]);break
        except Exception as e: R[k]=str(e)
for k,q in {"whosfan":"whosfan","starvibe":"starvibe","thekpop":"더 케이팝 THE K-POP"}.items():
    try:
        r=json.loads(g("https://itunes.apple.com/search?entity=software&country=kr&limit=4&term="+p.quote(q)))["results"]
        for n,x in enumerate(r[:3]): save(f"{k}_{n}",x)
    except Exception as e: R[k]=str(e)
json.dump(R,open("icons_tmp/r.json","w"),ensure_ascii=False,indent=1)
