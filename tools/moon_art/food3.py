import sys; sys.path.insert(0,'/tmp/cat')
from food2 import *
import io
def strip(x,i):
    return P(f'M{x} {38-i%2}Q{x+6} {34-i%2} {x+13} {37-i%2}L{x+10} 64L{x-3} 65Z',"#e09a3a",2)+P(f'M{x-3} 64Q{x+4} 61 {x+10} 63.500L{x+9} 75Q{x+3} 78 {x-3} 76Z',"#f6d9c0",2,base="#fff3e6")+L(f'M{x+2} 43l3 1M{x+5} 49l3 -1M{x+1} 54l3 1M{x+4} 58l2 -1M{x+6} 41l2 1',"#a8662a",1.700)
def kat(x,t,b,k):
    r=random.Random(k+3); l=3 if k==0 else 0; e=3 if k==4 else 0
    o=P(f'M{x+9} {t+1+e}L{x+13} {t+3+e}L{x+9} {b+1-e}L{x+4} {b-e}Z',"#ffe9da",1.700,base="#fff6ef")
    o+=P(f'M{x+3} {t+l}Q{x+6} {t-2} {x+10} {t+e}Q{x+9} {(t+b)/2} {x+5} {b-e}Q{x+1} {b+2} {x-3} {b-l}Q{x-(5 if k==0 else 1)} {(t+b)/2} {x+3} {t+l}Z',"#e09a34",2.100)
    for q in range(5): y=t+5+q*(b-t-9)/4; o+=L(f'M{x+1+r.uniform(0,4)-(y-t)*.12:.1f} {y:.1f}l{r.choice((2,-2))} 1.500',r.choice(("#a8642a","#ffdc9a")),1.900)
    return o
N={
"돈카츠":plate()+P("M10 50Q8 30 26 26Q42 20 50 32Q54 46 40 54Q22 60 10 50Z","#b8e08a",1.900)+"".join(L(f'M{14+i*5} {48-(i%3)*5}q4 -11 11 -8',"#7fbf5a" if i%2 else "#f2fbe0",2.200) for i in range(6))+"".join(kat(x,t,b,k) for k,(x,t,b) in enumerate(((32,45,66),(45,39,72),(58,37,75),(71,38,74),(84,43,69))))+E(23,71,13,7.500,"#fffdfa",1.900,base="#fff")+E(23,70,8.500,4.400,"#5b3024",1)+P("M94 72Q100 60 110 62Q110 72 94 72Z","#ffe45a",1.600),
"보쌈":plate()+P("M10 62Q4 46 16 36Q24 22 42 28Q60 18 78 28Q98 24 104 40Q114 52 104 64Q86 78 58 76Q24 78 10 62Z","#cdeaa0",2.300,base="#f4fbe0")+L("M58 74Q56 52 60 32M50 72Q38 58 26 46M68 72Q82 58 94 44M56 60Q46 48 42 36M62 58Q72 46 78 36","#fffff0",2.800)+meat(44,56,"#d9a68c",1.350,-10)+meat(62,50,"#d9a68c",1.350,8)+P("M56 58Q58 44 74 46Q90 46 88 58Q84 68 70 66Q58 66 56 58Z",RED,2)+L("M62 56q6 -5 12 -1M66 61q8 -4 15 -2","#ffb0a0",2.200)+E(46,49,5,3.600,"#fff0d0",1.300)+L("M80 47l8 -5M82 51l9 -2",GR,3)+dots(["#fff3d0"],5,3,(60,84,49,62)),
"수육":plate()+"".join(f'<g transform="translate({x} {y}) rotate(-16)">'+P("M-15 -10Q0 -14 15 -10Q18 2 14 12Q0 15 -14 12Q-18 0 -15 -10Z","#fbe9dc",2.100,base="#fff8f2")+P("M-15 -10Q0 -14 15 -10L16 -5Q0 -9 -16 -5Z","#a8704e",1.200)+L("M-13 0Q0 -4 13 0M-13 7Q0 4 13 7","#cf9378",4)+'</g>' for x,y in((76,50),(62,54),(48,58),(34,62)))+"".join(L(f'M{84+i*3} {64-i%2*3}q5 -11 14 -8',"#5aa83a",2.600) for i in range(5))+E(72,76,12,6.500,"#fffdfa",1.800,base="#fff")+E(72,75,8,3.800,"#f2b8a0",1)+dots(["#e2603a"],3,2,(68,76,73,76))+steam(50),
"샌드위치":P("M12 40L20 16H100L108 40Z","#b98450",2.200)+P("M8 40H112V60H8Z","#a87442",2)+P("M12 44L18 30L27 38L36 28L47 37L58 28L69 37L80 28L91 38L101 30L108 44V62H12Z","#ffffff",1.700,base="#fffdfa")+"".join(f'<g transform="translate({x} 0) rotate({r} 24 50)">'+P("M0 24Q0 20 4 20H9V72H0Z","#f6dcae",2,base="#fff6e4")+L("M1 25V68","#c98a4a",3)+P("M9 21q5 4 0 9t0 10t0 10t0 10t0 10H16V21Z",GR,1.500)+P("M15 21H21V72H15Z",RED,1.500)+P("M21 21H26V72H21Z",YE,1.500)+m+P("M39 20H44Q48 20 48 24V72H39Z","#f6dcae",2,base="#fff6e4")+L("M47 25V68","#c98a4a",3)+'</g>' for x,r,m in ((11,-3,P("M26 21H39V72H26Z","#f7a6a0",1.500)+L("M32 23V68","#ffd6d0",2)),(62,3,P("M26 21H39V72H26Z","#fffdf6",1.500,base="#fff")+E(32.5,36,5,7,"#ffb52e",1.300)+E(32.5,54,5,6,"#ffb52e",1.300))))+P("M6 58H114L108 92H12Z","#d9a466",2.400)+P("M46 68H74V82H46Z","#fffdfa",1.700,base="#fff")+L("M52 73h16M55 78h10","#a98ff0",2.200),
}
if __name__=="__main__":
    svg=lambda s:f'<svg viewBox="-3 -2 126 102">{DEF}{s}</svg>'; O='/tmp/cat/n3/'; import os; os.makedirs(O,exist_ok=True)
    with sync_playwright() as p:
        b=p.chromium.launch(); g=b.new_page(viewport={"width":1200,"height":300},device_scale_factor=1.5)
        g.set_content('<style>body{margin:0;padding:16px;background:#ddd0ff;display:grid;grid-template-columns:repeat(4,1fr);gap:14px;font:700 22px "Noto Sans CJK KR";text-align:center;color:#45395f}svg{width:100%;display:block}</style>'+"".join(f'<div>{svg(v)}{n}</div>' for n,v in N.items())); g.screenshot(path="/tmp/cat/food_fix4.png")
        for n,v in N.items():
            g=b.new_page(viewport={"width":126,"height":102},device_scale_factor=3); g.set_content('<style>body{margin:0;background:transparent;overflow:hidden}</style>'+svg(v).replace('<svg','<svg style="display:block;width:126px"',1)); Image.open(io.BytesIO(g.screenshot(omit_background=True))).save(O+slug(n)+'.webp',quality=86,method=6)
