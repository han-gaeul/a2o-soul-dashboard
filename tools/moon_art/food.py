import random,math
from playwright.sync_api import sync_playwright
K="#45395f"
DEF='''<defs><filter id="ink" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="5" result="a"/><feDisplacementMap in="SourceGraphic" in2="a" scale="3.4" result="b"/><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="4" result="c"/><feDisplacementMap in="b" in2="c" scale="1.1"/></filter>
<filter id="cray" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="5" result="a"/><feDisplacementMap in="SourceGraphic" in2="a" scale="3.4" result="b"/><feTurbulence type="fractalNoise" baseFrequency=".18 1.3" numOctaves="3" seed="7" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -7 4.6" result="m"/><feComposite in="b" in2="m" operator="in"/></filter></defs>'''
def mix(c,t=.35):
    r=[int(c[i:i+2],16) for i in(1,3,5)]; return '#%02x%02x%02x'%tuple(int(v+(255-v)*t) for v in r)
def P(d,c,sw=2,base=None,st=K): return f'<path d="{d}" fill="{base or mix(c)}" filter="url(#ink)"/><path d="{d}" fill="{c}" filter="url(#cray)"/>'+(f'<path d="{d}" fill="none" stroke="{st}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round" filter="url(#ink)"/>' if sw else '')
def E(x,y,rx,ry,c,sw=2,rot=0,**k):
    a=math.radians(rot); dx,dy=rx*math.cos(a),rx*math.sin(a)
    return P(f'M{x-dx:.1f} {y-dy:.1f}A{rx} {ry} {rot} 1 1 {x+dx:.1f} {y+dy:.1f}A{rx} {ry} {rot} 1 1 {x-dx:.1f} {y-dy:.1f}Z',c,sw,**k)
def L(d,c=K,w=2): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" filter="url(#ink)"/>'
def bowl(c,soup): return P("M13 46Q17 86 44 91H76Q103 86 107 46Z",c)+E(60,46,47,17,mix(c,.55))+E(60,47,40,13,soup,1.4)
def plate(c="#e9e4f7"): return E(60,64,54,25,c,2,base="#fffdfa")+E(60,62,42,17,"#f4f0fc",1.2,base="#fffdfa")
def noodles(c="#f3cf6b",y=46,n=7,w=2.6,s=1):
    r=random.Random(s); return "".join(L(f'M{26+i*2} {y-8+i*2.6:.0f}q{10} {r.choice([-6,6])} 20 0t20 0t{24-i*3} 0',c,w+1.6)+L(f'M{26+i*2} {y-8+i*2.6:.0f}q{10} {r.choice([-6,6])} 20 0t20 0',mix(c,.0),.0) for i in range(n))
def egg(x,y,s=1,rot=0): return E(x,y,11*s,8*s,"#ffffff",1.8,rot,base="#fff")+E(x+1,y,5*s,4.4*s,"#ffb52e",1.2)
def fried(x,y,s=1): return P(f'M{x-17*s} {y}q{2*s} {-11*s} {13*s} {-9*s}q{9*s} {-6*s} {16*s} {1*s}q{9*s} {5*s} {1*s} {11*s}q{-6*s} {8*s} {-15*s} {5*s}q{-14*s} {2*s} {-15*s} {-8*s}Z',"#ffffff",1.8,base="#fff")+E(x-1*s,y-1*s,6*s,5*s,"#ffb52e",1.4)
def tteok(x,y,rot,c="#ef5a35",l=11): 
    a=math.radians(rot);dx,dy=l*math.cos(a),l*math.sin(a);n=(-4.6*math.sin(a),4.6*math.cos(a))
    return P(f'M{x-dx+n[0]:.1f} {y-dy+n[1]:.1f}L{x+dx+n[0]:.1f} {y+dy+n[1]:.1f}Q{x+dx+4*math.cos(a):.1f} {y+dy+4*math.sin(a):.1f} {x+dx-n[0]:.1f} {y+dy-n[1]:.1f}L{x-dx-n[0]:.1f} {y-dy-n[1]:.1f}Q{x-dx-4*math.cos(a):.1f} {y-dy-4*math.sin(a):.1f} {x-dx+n[0]:.1f} {y-dy+n[1]:.1f}Z',c,1.7)
onion=lambda pts:"".join(E(x,y,3,2,"#6cc04a",1.1) for x,y in pts)
def slices(xs,y,c,fat,w=11,h=15,rot=-14): return "".join(E(x,y+(i%2)*2,w,h,fat,1.8,rot)+E(x+1.5,y+1+(i%2)*2,w-4.5,h-4.5,c,1,rot) for i,x in enumerate(xs))
def mound(c): return P("M22 62Q26 28 60 27Q94 28 98 62Q80 74 60 74Q38 74 22 62Z",c)
def dots(cs,n,s,box=(32,88,36,66)):
    r=random.Random(s); return "".join(E(r.uniform(box[0],box[1]),r.uniform(box[2],box[3]),2.6,2.2,r.choice(cs),.9) for _ in range(n))
steam=lambda x=60:"".join(L(f'M{x+d} 24q-5 -5 0 -10t0 -10',"#a98ff0",2.4) for d in(-14,2,18))
RED,BR="#e2402a","#5b3a2a"
sprout="".join(L(f'M{36+i*4} {34+i%3*2}q6 -6 12 0',"#f5e6a8",2.4) for i in range(5))
F={
"짜장면":bowl("#7aa7e0","#f3cf6b")+noodles()+P("M34 44Q38 32 58 33Q82 31 86 45Q78 57 60 56Q42 57 34 44Z",BR,1.8,base="#7a5240")+L("M50 38l14 -8M56 41l15 -7M62 43l13 -6","#6cc04a",3)+dots(["#a8d86a"],4,3,(42,78,46,52)),
"짬뽕":bowl("#e9e4f7",RED)+noodles("#ffd98a",48,5,2.2,4)+P("M34 42q8 -14 22 -4q-4 12 -22 4Z","#4b4a63",1.8)+P("M66 36q16 -8 22 4q-2 10 -12 8q4 -6 -10 -12Z","#ff9a5c",1.8)+onion([(56,54),(48,51),(72,53)])+steam(),
"냉면":bowl("#b9c4da","#e3ecf3")+noodles("#b08a63",47,6,2,8)+egg(62,38)+L("M36 44l12 -5M38 48l12 -5M41 51l11 -5","#6cc04a",3)+P("M76 42l9 -4l5 5l-9 5Z","#d9f0ff",1.4)+P("M70 53l8 -3l4 4l-8 4Z","#d9f0ff",1.4),
"쫄면":bowl("#9ad0c0","#f3cf6b")+noodles("#f0c35a",47,7,2.6,2)+P("M42 42Q50 31 66 35Q80 40 72 49Q56 56 42 42Z",RED,1.8)+sprout+L("M76 40l10 6M74 45l10 6M78 36l9 5","#9a6bd0",3)+egg(56,40,.8),
"비빔밥":bowl("#c98a4a","#fffaf0")+P("M60 47L22 44Q28 35 46 34Z","#6cc04a",1.4)+P("M60 47L46 34Q60 31 76 34Z","#ff9a3c",1.4)+P("M60 47L76 34Q94 36 99 45Z","#8a5a3a",1.4)+P("M60 47L99 46Q94 57 76 60Z","#f5e6a8",1.4)+P("M60 47L76 60Q58 62 42 59Z","#b5563a",1.4)+P("M60 47L42 59Q26 56 21 47Z","#7fc36a",1.4)+fried(61,46,.95)+E(74,40,4,3.4,RED,1.2),
"김치볶음밥":plate()+mound("#ef7a3c")+dots([RED,"#6cc04a","#ffd257"],13,5)+fried(60,36,1.05)+L("M48 27l3 5M70 25l-2 5M60 23v5","#3d4a3a",2.4),
"볶음밥":plate()+mound("#ffdf8a")+dots(["#6cc04a","#ff9a3c","#ffd257","#f28aa0"],24,9)+L("M86 40l22 -18","#c98a4a",4)+E(84,43,8,6,"#c9cfde",1.8,-40),
"김밥":plate()+"".join(E(x,y,17,17,"#2f4034",2.2)+E(x,y,13.500,13.500,"#ffffff",.8,base="#fff")+E(x-4,y-3,4,4,"#ffd257",1)+E(x+4,y-3,4,4,"#ff8a3c",1)+E(x-3,y+4,4,3.600,"#6cc04a",1)+E(x+4.500,y+4,3.800,3.600,"#f28aa0",1) for x,y in((30,54),(90,54),(60,60))),
"떡볶이":bowl("#ffd257",RED)+tteok(40,42,-20)+tteok(62,38,15)+tteok(80,45,-30)+tteok(52,51,10)+P("M66 53l13 -9l4 11Z","#f0c98a",1.6)+onion([(48,46),(71,42),(60,55)])+steam(),
"떡볶이+튀김 세트":P("M6 50Q9 80 28 84H48Q67 80 70 50Z","#ffd257")+E(38,50,32,12,RED)+tteok(28,48,-20,l=8)+tteok(46,46,15,l=8)+tteok(38,54,5,l=8)+onion([(36,47),(52,53)])+P("M70 78q-6 -30 8 -44q10 -4 12 8q2 22 -8 38Z","#f3b04a",2)+P("M88 80q0 -26 14 -36q10 0 9 12q-4 18 -14 26Z","#eaa03a",2)+P("M76 33l-4 -10l9 5l3 -9l5 11Z","#ff8a5c",1.6)+dots(["#fff0c0"],8,3,(76,104,46,72)),
"라볶이":bowl("#8fb7ea",RED)+noodles("#ffd05a",46,5,2.4,6)+tteok(38,42,-25)+tteok(80,42,25)+egg(60,40)+onion([(48,52),(72,53),(60,55)])+steam(),
"치즈 라볶이":bowl("#f2a0b5",RED)+noodles("#ffd05a",46,5,2.4,6)+tteok(34,45,-25)+tteok(86,45,25)+P("M38 38Q50 28 68 31Q86 33 82 44Q80 58 74 50Q70 46 66 54Q62 64 56 54Q52 46 46 52Q34 52 38 38Z","#ffe28a",1.8,base="#fff3c4")+onion([(52,40),(68,41)])+steam(),
"돈카츠":plate()+"".join(L(f'M{24+i*3} {52-(i%3)*3}q5 -12 10 0',"#8fd06a",3) for i in range(7))+P("M36 62Q34 44 52 42L88 40Q104 42 100 56Q98 68 80 69L48 71Q37 71 36 62Z","#d98a35",2.2)+L("M52 43l-3 27M65 42l-2 28M78 41l-1 28M90 42l0 25",K,1.7)+dots(["#ffd98a"],12,2,(44,94,46,65))+E(28,72,11,7,"#fffdfa",1.8,base="#fff")+E(28,71,7.500,4,BR,1),
"탕수육":plate()+"".join(P(f'M{x-13} {y}q0 -10 11 -9q12 -2 14 7q2 9 -9 10q-15 2 -16 -8Z',"#e39a3c",1.9) for x,y in((36,56),(58,48),(82,54),(48,67),(72,68)))+P("M50 40l12 -4l3 9l-11 3Z","#6cc04a",1.5)+P("M74 42l11 -2l1 9l-10 2Z",RED,1.5)+P("M58 60l10 -5l5 8l-10 4Z","#ffd84a",1.5)+P("M30 66l9 2l-2 7l-10 -3Z","#6cc04a",1.5)+L("M26 60q34 14 70 -2","#ffb95c",2.4),
"보쌈":P("M8 60L22 42H104L114 60L104 80H18Z","#c98a55")+P("M10 58Q8 38 26 38Q34 28 44 38Q52 48 40 60Q22 70 10 58Z","#7fc34a",1.9)+slices([48,59,70,81],58,"#c9886a","#ffe9df")+P("M84 66Q86 48 100 50Q112 56 106 70Q94 78 84 66Z",RED,1.9)+L("M90 58l10 4M92 66l9 -1","#ffb0a0",2),
"수육":plate()+slices([32,44,56,68,80],56,"#b98a72","#fff0e8")+onion([(48,50),(62,56),(74,50),(54,64)])+E(96,72,12,8,"#fffdfa",1.8,base="#fff")+E(96,71,8,4.500,"#e85a3c",1),
"족발":plate()+"".join(E(x,y,12,13,"#8a4a2c",1.900,-12)+E(x+1,y+1,6,7,"#d99a7a",1,-12) for x,y in((30,60),(42,55),(54,60),(66,55),(78,60)))+P("M84 48L98 32Q98 22 106 25Q114 24 111 32Q118 38 109 41Q104 42 102 38L92 56Z","#fff6e6",2,base="#fffdf6")+onion([(46,68),(62,70)])+dots(["#fff3d0"],7,6,(28,80,50,66)),
"순대":plate()+"".join(E(x,y,13,12,"#4a3540",2)+dots(["#fffaf0","#fffaf0","#c9a0a0"],8,int(x+y),(x-7,x+7,y-6,y+6)) for x,y in((30,54),(54,50),(78,54),(42,66),(66,67)))+E(97,70,11,7,"#fffdfa",1.8,base="#fff")+E(97,69,7,3.600,"#e8a05a",1),
}
def svg(n): return f'<svg viewBox="-3 -2 126 102">{DEF}{F[n]}</svg>'
KEY={"짜장면":"jajang","짬뽕":"jjamppong","냉면":"naengmyeon","쫄면":"jjolmyeon","비빔밥":"bibimbap","김치볶음밥":"kimchirice","볶음밥":"friedrice","김밥":"gimbap","떡볶이":"tteokbokki","떡볶이+튀김 세트":"tteokset","라볶이":"rabokki","치즈 라볶이":"cheeserabokki","돈카츠":"tonkatsu","탕수육":"tangsuyuk","보쌈":"bossam","수육":"suyuk","족발":"jokbal","순대":"sundae"}
if __name__=="__main__":
    with sync_playwright() as p:
        b=p.chromium.launch(); g=b.new_page(viewport={"width":1200,"height":660},device_scale_factor=1.6)
        g.set_content('<style>body{margin:0;padding:16px;background:#ddd0ff;display:grid;grid-template-columns:repeat(6,1fr);gap:10px;font:700 17px "Noto Sans CJK KR";text-align:center;color:#45395f}svg{width:100%;display:block}</style>'+"".join(f'<div>{svg(n)}{n}</div>' for n in F)); g.screenshot(path="/tmp/cat/food.png")
