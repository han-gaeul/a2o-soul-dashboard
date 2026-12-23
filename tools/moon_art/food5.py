# MENU_PLUS_V2 (12/23): 메뉴 보강 2차 — 배달에서 흔한 메뉴. python3 tools/moon_art/food5.py [저장폴더]
import sys,os,io; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from food4 import *
BL,PK="#4b4a63","#ffb3a0"
def st(soup,b): return pot(soup)+b+steam()
def pn(soup,b,c="#8a8fa8"): return pan(soup,c)+b+steam()
def nb(bc,sp,nc,nl,b,w=4.2,s=True): return bowl(bc,sp)+nd(nc,nl,w)+b+(steam() if s else "")
def don(bc,b): return rbowl(bc)+rice(60,46,1.32)+b
def many(f,pts,*a): return "".join(f(*p,*a) for p in pts)
def seed(n=9,s=3,b=(36,86,42,58)): return dots(["#fff3d0"],n,s,b)
def gim(x,y,s=1): return L(f'M{x} {y}l{8*s} -3M{x+2} {y+4}l{8*s} -2',"#2f4034",3)
def nug(x,y,c,r=0,s=1): return G(x,y,s,r,P("M-13 3Q-15 -7 -5 -9Q2 -13 9 -8Q16 -4 13 4Q9 11 0 9Q-9 11 -13 3Z",c,2)+L("M-6 -3q4 -4 9 -1",mix(c,.55),2.2))
def octo(x,y,c="#e2503a",r=0,s=1): return G(x,y,s,r,P("M-7 2Q-9 -12 0 -13Q9 -12 7 2Z",c,1.9)+L("M-6 2q-6 6 -10 2M-2 3q-2 9 -7 9M2 3q2 9 7 9M6 2q6 6 10 2",K,5.2)+L("M-6 2q-6 6 -10 2M-2 3q-2 9 -7 9M2 3q2 9 7 9M6 2q6 6 10 2",c,3))
def rolls(xs,out,fills,y=60): return "".join(E(x,yy,15.5,15.5,out,2.1)+E(x,yy,12,12,"#ffffff",.8,base="#fff")+"".join(E(x+dx,yy+dy,3.8,3.6,f,1) for (dx,dy),f in zip(((-4,-3),(4,-3),(-3,4),(4,4)),fills)) for x,yy in((30,y-6),(90,y-6),(60,y)))
def pancake(c,b): return plate()+E(60,58,46,21,"#e8b85a",2.3)+E(60,56,41,17,c,1.2)+b
def fishc(x,y,r=0): return G(x,y,1,r,P("M-14 -8Q0 -12 14 -8L12 8Q0 11 -12 8Z","#c9b8a8",1.9,base="#fff6ea")+P("M-14 -8Q0 -12 14 -8L13 -3Q0 -7 -13 -3Z","#5a6b80",1.2))
def katset(cheese=False,c="#e09a34"): return "".join(kat5(x,t,b,k,cheese,c) for k,(x,t,b) in enumerate(((34,44,70),(48,39,74),(62,37,76),(76,39,75),(90,44,70))))
def kat5(x,t,b,k,ch,c): return P(f'M{x+3} {t}Q{x+7} {t-3} {x+10} {t}L{x+6} {b}Q{x+1} {b+2} {x-3} {b}Z',c,2.1)+(P(f'M{x+1} {(t+b)/2-6}L{x+8} {(t+b)/2-7}L{x+6} {(t+b)/2+6}Q{x+3} {b+7} {x} {(t+b)/2+7}Z',"#fff0a0",1.5) if ch else P(f'M{x+1} {(t+b)/2-6}L{x+8} {(t+b)/2-7}L{x+6} {(t+b)/2+6}L{x-1} {(t+b)/2+7}Z',"#f2a0a0",1.3))
def wing(c): return plate()+many(lambda x,y,r:drum(x,y,r,c,.82),((42,50,-10),(72,48,8),(50,66,4),(80,65,-6)))
def curry_(c,b): return plate()+rice(38,55,.8)+P("M54 50Q80 40 100 56Q102 74 78 77Q52 78 50 66Z",c,1.9)+b
def stick(b): return plate()+b
def burgerp(mid): return P("M16 40Q18 10 60 10Q102 10 104 40Z","#e8a24a",2.3)+dots(["#fff3d0"],9,8,(34,88,17,32))+P("M12 44q8 -7 16 0t16 0t16 0t16 0t16 0t16 0v8H12Z",GR,1.8)+mid+P("M16 72H104Q104 90 88 90H32Q16 90 16 72Z","#e8a24a",2.3)
F5={
"떡만둣국":bowl("#b9c4da","#f7f0da")+many(lambda x,y:E(x,y,8,5,"#fffaf2",1.7,-14,base="#fff"),((32,46),(52,55),(88,49)))+dump(46,44,WH,.75,-6)+dump(72,48,WH,.8,6)+gim(56,40)+onion([(62,57),(36,53),(84,42)])+steam(),
"전복죽":bowl("#8fb8a0","#e3e0a8")+many(lambda x,y,r:G(x,y,1,r,P("M-12 0Q-10 -8 0 -8Q12 -7 12 1Q8 8 -2 7Q-12 7 -12 0Z","#fff0d0",1.8,base="#fffaf0")+L("M-7 0q6 -4 13 0","#b89a60",1.7)),((42,46,-12),(66,42,8),(76,52,-6)))+E(54,54,5,4,"#ffb52e",1.4)+onion([(34,52),(60,50),(88,46)])+seed(8,2)+steam(),
"돌솥비빔밥":pot("#fffaf0")+P("M60 48L26 45Q30 38 46 36Z",GR,1.3)+P("M60 48L46 36Q60 33 76 36Z",OR,1.3)+P("M60 48L76 36Q92 38 96 46Z","#8a5a3a",1.3)+P("M60 48L96 47Q92 57 76 60Z","#f5e6a8",1.3)+P("M60 48L76 60Q58 62 42 59Z","#b5563a",1.3)+P("M60 48L42 59Q28 56 25 48Z","#7fc36a",1.3)+fried(61,47,.85)+steam(),
"육회비빔밥":don("#4b6b5a",P("M40 44Q42 30 60 30Q80 30 82 45Q70 54 58 53Q44 54 40 44Z","#c9343e",2)+L("M48 40q8 -5 15 0M54 46q9 -5 18 0M58 36q7 -3 13 1","#ff9aa0",2.2)+E(61,41,5.5,4.8,"#ffb52e",1.6)+L("M28 46l8 3M88 44l8 4",GR,3.4)+L("M32 52l8 1",OR,3)+seed(7,4)),
"청국장":st("#b98a4a",tofu(44,46)+tofu(76,50)+dots(["#7a4a20","#a86a30"],18,6,(34,88,42,58))+leaf(60,42,-10,"#f0784a",.7)+onion([(56,54),(84,44),(36,53)])),
"김치찜":pn("#c9381f",leaf(40,52,-12,"#e8623a",1.5)+leaf(76,50,14,"#e8623a",1.4)+leaf(54,64,6,"#f0784a",1.4)+meat(64,56,"#c98a70",1.05,-6)+meat(46,58,"#c98a70",.8,14)+onion([(60,46),(86,60),(34,60)]),"#6b5a63"),
"동태탕":st("#e2602e",fishc(42,47,-10)+fishc(72,51,8)+tofu(58,42,.8)+E(86,46,7,4.6,"#fff8ea",1.4)+L("M50 56l8 -3M62 58l9 -2",GR,3.2)+onion([(56,50),(34,54)])),
"추어탕":st("#a8743a",L("M34 46q12 -7 24 0t24 0M40 53q12 -7 24 0t18 0","#6b8a3a",4)+L("M44 43q8 -4 16 0M62 56q8 -4 16 0","#7a4a24",3)+dots(["#4a3a2a"],8,5,(38,84,42,56))+onion([(50,49),(70,45),(82,52)])),
"돼지국밥":st("#f3e6cc",meat(44,45,"#d9a890",.9,-10)+meat(66,42,"#d9a890",.9,8)+meat(56,52,"#d9a890",.9,-4)+E(80,50,6,4,RED,1.2)+L("M34 53l8 -3M72 56l8 -2",GR,3.2)+onion([(54,46),(76,42),(38,50)])),
"소고기국밥":st("#d9502a",meat(46,45,"#8a4a30",.95,-10)+meat(70,48,"#8a4a30",.95,8)+E(58,54,8,5,"#fff8ea",1.5)+L("M52 41q8 -4 16 0","#fff0c8",3)+onion([(60,46),(82,44),(38,54),(74,56)])),
"고등어조림":pn("#a83a1e",fishc(42,50,-12)+fishc(72,48,10)+E(56,64,12,7,"#ffe6c0",1.9)+E(84,62,11,6.5,"#ffe6c0",1.9)+L("M38 62l8 3M64 56l8 -3",GR,3.4)+dots([RED],5,4,(40,88,46,66)),"#6b5a63"),
"간장게장":plate()+"".join(L(f'M{60+d*30} {y}q{d*12} -4 {d*16} {b}',"#8a5a2a",4.4) for d in(-1,1) for y,b in((54,2),(60,6),(66,9)))+"".join(L(f'M{60+d*26} 46Q{60+d*38} 40 {60+d*38} 30',"#8a5a2a",5.6)+G(60+d*38,24,1,d*16,P("M-9 6Q-13 -8 -2 -13L0 -4L4 -13Q14 -7 8 6Q0 11 -9 6Z","#c9803a",2)) for d in(-1,1))+P("M26 58Q28 40 60 39Q92 40 94 58Q84 74 60 74Q36 74 26 58Z","#c9803a",2.3)+E(60,58,24,11,"#ffb52e",1.7)+dots(["#e2702a","#fff0a0"],9,5,(44,76,52,64))+L("M52 40v-6M68 40v-6",K,2)+E(52,32,2.8,2.8,K,.5)+E(68,32,2.8,2.8,K,.5)+onion([(48,57),(70,60)]),
"콩국수":nb("#cfe0d0","#fffbee","#fff3cc","#cdb47a",L("M46 40l12 -3M48 44l12 -3M52 37l10 -2",GR,3.2)+egg(74,42,.9)+tom(40,48,.8)+seed(6,4),s=False),
"닭칼국수":nb("#c9b8fa","#fbf0cc","#fff6dc","#cfae70",P("M44 42q6 -7 16 -4q8 5 0 10q-12 3 -16 -6Z","#ffe6c8",1.7,base="#fff6e8")+P("M66 46q7 -6 15 -2q5 6 -3 9q-10 2 -12 -7Z","#ffe6c8",1.7,base="#fff6e8")+E(58,54,7,4,"#cfe8a0",1.4)+onion([(38,48),(62,42),(84,44)])),
"물회":bowl("#7fb8d9","#f0705a")+salmon(42,46,-14,.8)+P("M58 38q9 -6 16 0l-3 9q-8 3 -14 -1Z","#fff0ea",1.7,base="#fff")+P("M66 50q9 -5 16 1l-3 7q-8 2 -14 -2Z","#fff0ea",1.7,base="#fff")+L("M50 52l12 2M80 42l10 4",GR,3.2)+L("M34 52l9 2",OR,3)+P("M50 40l8 -3l4 4l-8 4Z","#d9f0ff",1.4)+P("M84 52l7 -3l4 4l-7 3Z","#d9f0ff",1.4)+seed(7,7),
"주꾸미볶음":plate()+octo(38,54,"#e2503a",-15)+octo(62,48,"#e2503a",8)+octo(84,56,"#e2503a",18)+octo(52,68,"#d9422e",-6,.9)+octo(74,70,"#d9422e",10,.85)+L("M46 46l8 3M72 60l8 -3","#cdeaa0",3.2)+seed(10,5,(32,90,46,74)),
"낙지볶음":pn("#c9341f",L("M30 52q8 -12 18 -2q8 9 18 0q8 -10 16 0q5 6 10 0M36 64q8 -10 17 -1q9 8 17 -1q7 -8 14 0","#8a2414",8.4)+L("M30 52q8 -12 18 -2q8 9 18 0q8 -10 16 0q5 6 10 0M36 64q8 -10 17 -1q9 8 17 -1q7 -8 14 0","#f2704a",5.4)+L("M48 58l8 2M70 48l8 3","#cdeaa0",3.4)+onion([(60,58),(40,56),(84,62)])+seed(9,4,(32,90,44,68)),"#5a5566"),
"오삼불고기":plate()+many(lambda x,y,r:meat(x,y,"#e2603a",.95,r),((38,56,-12),(70,50,8),(56,68,4)))+many(lambda x,y,r:E(x,y,9,7,"#f2805a",1.9,r)+E(x,y,4,2.8,"#fffaf5",1.2,r,base="#fff"),((54,50,-8),(84,60,10),(72,70,-6),(40,68,8)))+L("M60 58l8 -3M46 60l8 3",GR,3.2)+seed(9,3,(34,90,46,74)),
"아귀찜":plate("#e9e4f7")+P("M16 60Q18 40 60 38Q102 40 104 60Q92 80 60 80Q28 80 16 60Z","#d9422a",2.2)+many(lambda x,y,r:L(f'M{x} {y}q7 -7 15 0q3 4 7 1',"#b89a50",4.4)+L(f'M{x} {y}q7 -7 15 0q3 4 7 1',"#fffbe8",2.6)+E(x,y,3,2.6,"#ffd02e",1.1),((26,58,0),(44,50,0),(66,52,0),(38,68,0),(62,66,0),(76,62,0)))+nug(52,60,"#fff0e2",-8,.75)+nug(82,54,"#fff0e2",10,.7)+L("M54 46l9 2M72 72l9 -2",GR,3.4)+seed(8,5,(28,94,46,74)),
"쟁반국수":plate()+"".join(L(f'M{32+i%3*3} {50+i*4}q10 -10 19 0t19 0t14 0',"#8a5a3e",5)+L(f'M{32+i%3*3} {50+i*4}q10 -10 19 0t19 0t14 0',"#b5846a",2.6) for i in range(6))+leaf(24,56,-60,GR,.9)+leaf(97,58,-120,"#b8e06a",.9)+L("M44 44l9 3M50 41l9 3","#9a6bd0",3.4)+L("M72 44l9 -3M76 48l9 -3",OR,3.4)+P("M50 50Q56 42 66 46Q72 52 62 56Q52 57 50 50Z",RED,1.8)+egg(80,60,.85)+seed(9,6,(36,88,48,72)),
"로제 찜닭":plate("#ffd9e4")+E(60,62,42,18,"#ffa07a",1.6)+drum(44,54,-8,"#e8905a",.9)+drum(68,65,8,"#e8905a",.8)+tteok(82,54,-20,"#fff0e2",8)+tteok(36,68,20,"#fff0e2",8)+E(60,46,7,5,"#ffdf9a",1.6)+zig("M44 64q8 4 16 -1t16 2","#fff6ee",2.8)+leaf(88,64,-20,GR,.55)+dots([GR],5,4,(38,84,50,72)),
"닭한마리":pn("#fbf0c8",P("M32 54Q30 38 48 38Q60 32 74 39Q90 42 86 56Q74 66 58 65Q40 66 32 54Z","#ffe6c0",2.1,base="#fff6e2")+P("M40 46Q28 42 32 36Q42 34 48 42Z","#ffe6c0",1.8,base="#fff6e2")+P("M80 46Q92 42 88 36Q78 34 72 42Z","#ffe6c0",1.8,base="#fff6e2")+E(34,64,8,5.4,"#ffdf9a",1.6)+tteok(90,60,20,"#fffaf0",7)+L("M54 66l9 2M68 65l9 -2",GR,3.6)),
"곱창전골":pn("#e2502e",many(lambda x,y:E(x,y,8,6.5,"#e8b07a",1.9)+E(x,y,3.4,2.4,"#fff0d0",1),((36,52),(54,46),(76,48),(46,63),(68,62)))+leaf(88,58,20,"#cdeaa0",.9)+L("M60 53q8 -5 15 0t12 0","#c9a07a",2.8)+E(60,55,6,4,"#b98a5a",1.4)+onion([(44,56),(84,48),(58,66)])),
"막창":P("M6 50H114L104 82Q60 92 16 82Z","#5a5566",2.3)+E(60,52,54,19,"#7a7488",2)+L("M22 46H98M16 53H104M24 60H96","#4b4658",1.8)+many(lambda x,y,r:G(x,y,1,r,P("M-13 -6H11Q16 0 11 6H-13Q-17 0 -13 -6Z","#d98f55",2)+E(12,0,3.6,5,"#fff0d8",1.4)+L("M-8 -2h14","#ffd9a8",1.8)),((32,48,-8),(62,44,6),(88,52,-6),(44,61,8),(74,62,-4)))+E(26,60,5,4,"#fff0d0",1.3)+steam(),
"육회":plate()+P("M24 62Q26 38 58 36Q92 36 96 60Q84 74 60 74Q34 74 24 62Z","#c9343e",2.2)+L("M34 56q9 -7 18 0M42 64q10 -6 20 0M60 48q10 -5 20 2M66 62q9 -5 18 0M46 46q8 -4 14 0","#ff9aa0",2.6)+E(60,51,8,6.6,"#ffb52e",1.8)+E(58,49,2.4,1.8,"#fff3c0",.6)+L("M88 46l12 -4M90 50l13 -3M90 54l12 -1","#fff6d8",3.6)+seed(12,4,(34,88,44,70)),
"김치전":pancake("#e8683a",leaf(44,54,-12,"#c9381f",.9)+leaf(72,58,14,"#c9381f",.9)+leaf(62,48,4,"#f0906a",.8)+onion([(52,62),(82,50),(36,58),(60,55)])+L("M28 50q6 -5 12 -7","#fff0c0",2.4)),
"간짜장":bowl("#7aa7e0","#f3cf6b")+nd("#ffe08a","#c99a3a",4.8)+fried(72,41,.78)+P("M30 45Q32 34 46 35Q58 38 54 47Q44 55 34 52Z",BR,1.8,base="#7a5240")+onion([(40,42),(48,46),(38,48)]),
"쟁반짜장":plate()+"".join(L(f'M{30+i%3*3} {49+i*4}q10 -10 20 0t20 0t16 0',"#3e261c",5.4)+L(f'M{30+i%3*3} {49+i*4}q10 -10 20 0t20 0t16 0',"#8a5a42",2.8) for i in range(6))+shrimp(46,50,.85,-10)+shrimp(76,60,.8,18)+E(66,46,8,6,"#f2a080",1.7)+E(66,46,3.4,2.4,"#fffaf5",1,base="#fff")+onion([(54,58),(84,52),(40,64),(62,68)]),
"고추잡채":plate()+"".join(L(f'M{30+i*7} {60+i%2*4}q8 -14 20 -12',c,4.4) for i,c in enumerate(("#5aa83a","#a8603a","#7fc95a","#a8603a","#5aa83a","#e2502e","#a8603a")))+"".join(L(f'M{34+i*8} {68-i%2*3}q8 -8 18 -6',c,4) for i,c in enumerate(("#a8603a","#7fc95a","#a8603a","#5aa83a","#a8603a")))+bun(24,62,.75)+bun(98,62,.75),
"깐풍기":plate()+many(lambda x,y,r:nug(x,y,"#c9702e",r,1.05),((36,54,-8),(62,48,6),(86,56,-6),(48,68,10),(74,69,-8)))+dots([RED,GR],14,6,(30,92,44,72))+onion([(50,56),(76,56)]),
"유린기":plate()+L("M28 60q8 -8 16 0t16 0t16 0t16 0M34 68q8 -7 16 0t16 0t16 0","#b8e06a",5)+"".join(P(f'M{x} {44+k%2*2}L{x+14} {42+k%2*2}L{x+11} {64+k%2}L{x-4} {65+k%2}Z',"#e8a840",2.1)+L(f'M{x+2} 50l6 1M{x+1} 57l6 1',"#b5702a",2) for k,x in enumerate((28,44,60,76)))+dots([RED,GR],12,4,(30,88,42,60)),
"양장피":plate()+"".join(P(f'M60 60L{60+44*math.cos(a):.0f} {60+18*math.sin(a):.0f}A44 18 0 0 1 {60+44*math.cos(a+.75):.0f} {60+18*math.sin(a+.75):.0f}Z',c,1.6) for a,c in zip([i*math.pi/4 for i in range(8)],(GR,"#ffe28a",OR,PK,"#cfe8a0","#4b4a63","#f28aa0","#fff0c8")))+E(60,59,19,9.5,"#d9e8e0",1.8,base="#f6fffa")+L("M48 58q6 -5 12 0t12 0M50 62q6 -4 10 0t10 0","#a86a3a",2.6),
"탄탄면":nb("#4b4a63","#e0703a","#ffe9b8","#c99a50",P("M42 43Q50 34 64 36Q76 40 70 48Q56 53 42 43Z","#8a4a2c",1.8)+dots(["#6b341c"],8,3,(48,68,40,47))+leaf(80,46,20,GR,.8)+leaf(84,51,40,GR,.6)+onion([(56,40),(62,45),(38,50)])+seed(7,6)),
"칠리새우":plate()+many(lambda x,y,r:shrimp(x,y,1,r),((38,54,-10),(64,48,8),(86,57,16),(50,68,-4),(74,70,10)))+dots(["#e2402a"],12,3,(30,92,44,74))+onion([(52,54),(76,56),(62,62)])+L("M28 66q10 6 20 6","#e2502e",3.4),
"크림새우":plate()+many(lambda x,y,r:nug(x,y,"#fff0b8",r,.95)+P(f'M{x+11} {y-2}l8 -6l0 7l6 2l-9 5Z',"#ff9a72",1.5),((34,54,-8),(60,48,4),(84,56,-4),(46,67,8),(72,69,-6)))+zig("M28 50q10 6 20 0t20 0t22 2","#ffffff",3)+dots([GR],8,4,(30,90,46,72)),
"치즈돈가스":plate()+P("M10 52Q8 34 24 30Q38 26 42 40Q42 54 28 58Q14 60 10 52Z","#b8e08a",1.8)+katset(True)+E(22,72,11,6,"#fffdfa",1.8,base="#fff")+E(22,71,7,3.4,"#5b3024",1),
"부타동":don("#3e4a63",many(lambda x,y,r:G(x,y,1,r,P("M-14 -6Q0 -10 14 -6Q17 1 13 7Q0 10 -13 7Q-17 0 -14 -6Z","#b5653a",1.9)+L("M-10 -3q9 -4 20 0","#ffd9b8",2.4)+L("M-11 3q10 -3 21 0","#7a3a1c",2)),((38,44,-14),(60,37,2),(82,44,14),(60,49,0)))+egg(60,44,.75)+onion([(46,52),(76,53)])),
"장어덮밥":P("M8 42H112L106 88H14Z","#8a2a2a",2.3)+P("M14 46H106L102 62H18Z","#fffaf0",1.6,base="#fff")+"".join(P(f'M{x} 44Q{x+12} 38 {x+25} 43L{x+23} 61Q{x+11} 65 {x-2} 61Z',"#a85426",2.1)+L(f'M{x+3} 48l18 -1M{x+2} 53l19 -1M{x+2} 58l18 0',"#6b2e12",1.7) for x in(20,48,76))+seed(9,3,(26,96,44,58))+L("M20 74H100","#e0a030",2.6)+steam(),
"모츠나베":pn("#f3dfae",L("M32 50q8 -9 16 0t16 0t16 0M38 58q8 -8 16 0t16 0","#cfe8a0",6)+many(lambda x,y:E(x,y,7,5.4,"#ffe0cc",1.8),((40,52),(60,48),(80,52),(50,62),(72,62)))+L("M44 44l24 4M50 41l24 5M56 66l20 -4",GR,3.4)+dots([RED],5,4,(44,80,44,62)),"#3e3a4c"),
"가라아게":plate()+leaf(28,60,-50,"#b8e06a",1.1)+leaf(94,58,-130,"#b8e06a",1.1)+many(lambda x,y,r:nug(x,y,"#d98f3a",r,1.1),((42,52,-6),(66,46,8),(82,58,-8),(54,66,6)))+lime(88,74).replace("#b8e06a","#ffe45a").replace("#5a9a3a","#c99a20")+E(26,74,8,4,"#fffdf0",1.6,base="#fff"),
"나가사키 짬뽕":nb("#e9e4f7","#fff6e4","#ffeeb8","#cfae60",shrimp(44,44,.85,-8)+clam(70,42)+E(82,50,7,5,"#f2a080",1.6)+E(82,50,3,2,"#fffaf5",.9,base="#fff")+L("M54 50q7 -5 14 0","#cfe8a0",4)+L("M56 40l9 -3",OR,3)+onion([(38,51),(62,47)])),
"규카츠":plate()+"".join(P(f'M{x} {t}Q{x+6} {t-3} {x+11} {t}L{x+7} {b}Q{x+1} {b+2} {x-4} {b}Z',"#c98438",2)+P(f'M{x+1} {t+5}L{x+8} {t+5}L{x+5} {b-5}L{x-1} {b-5}Z',"#e0506a",1.4)+L(f'M{x+4} {t+9}L{x+2} {b-9}',"#ffb0b8",2) for x,t,b in((38,44,68),(52,40,71),(66,38,72),(80,40,71),(93,44,68)))+P("M12 66Q10 46 26 42Q36 42 36 54Q30 66 12 66Z","#b8e08a",1.8)+E(22,75,9,4.4,"#8fd06a",1.5),
"마제소바":nb("#c96a4a","#e8c07a","#ffe9b0","#b98a40",P("M36 46Q36 38 48 38Q54 44 48 50Q40 52 36 46Z","#8a4a2c",1.6)+onion([(58,38),(63,40),(60,43),(67,38),(65,44)])+gim(74,44,1.1)+L("M52 54q8 -4 16 0","#d9a860",3.4)+E(60,48,6,5.2,"#ffb52e",1.6),s=False),
"치킨버거":burgerp(P("M10 54Q8 46 22 47Q40 42 60 46Q84 41 98 47Q112 47 110 56Q112 68 98 68Q78 73 60 69Q38 73 22 68Q8 67 10 54Z","#e09a3a",2.2)+L("M26 55l8 2M46 52l8 2M66 56l8 1M86 52l8 2M36 63l8 1M74 64l8 -1","#a8622a",2.4)+zig("M22 49q8 5 16 0t16 0t16 0t16 0t12 0","#fffdf0",3)),
"양념치킨":wing("#d9422a")+seed(16,5,(28,92,42,72))+L("M36 46q5 -4 11 -3M66 44q5 -4 11 -3","#ffb090",2.6),
"간장치킨":wing("#9a5626")+seed(14,7,(28,92,42,72))+L("M36 46q5 -4 11 -3M66 44q5 -4 11 -3","#e8b880",2.6)+dots([GR,RED],7,3,(34,90,46,70)),
"파닭":wing("#e0a040")+"".join(L(f'M{34+i*6} {46-i%3*4}q8 -6 16 -1',c,2.8) for i,c in enumerate(("#6cc04a","#fffff0","#8fd06a","#6cc04a","#fffff0","#8fd06a","#6cc04a")))+L("M46 56q8 -5 15 0M58 62q8 -5 15 0","#8fd06a",2.8),
"치즈오븐스파게티":P("M6 50h10v9h-8ZM114 50h-10v9h8Z","#e2703a",2)+P("M10 48Q12 84 32 88H88Q108 84 110 48Z","#e2703a",2.3)+E(60,49,50,18,"#f0a070")+E(60,49,43,14,"#d9422a",1.5)+L("M26 48q9 -7 18 0t18 0t18 0t14 0M30 55q9 -6 18 0t18 0t18 0","#ffd98a",3.4)+P("M28 46Q34 36 50 38Q62 33 74 38Q92 39 92 49Q84 55 76 52Q74 62 68 55Q56 58 50 53Q46 62 40 53Q30 54 28 46Z","#ffe88a",1.9)+dots(["#e09a3a"],7,4,(36,86,40,51))+dots([GR],5,2,(36,86,40,51))+steam(),
"봉골레 파스타":plate()+pasta("#ffefb8","#c9a04a")+clam(42,48)+clam(64,46)+clam(82,57)+clam(52,64)+dots([GR],9,3,(36,86,46,70))+dots([RED],5,6,(36,86,46,70)),
"라자냐":plate()+P("M20 46L66 38L100 46L56 56Z","#ffe08a",2.1)+P("M20 46L56 56V78L20 67Z","#d9502e",2.1)+P("M56 56L100 46V67L56 78Z","#c9421f",2.1)+L("M20 53L56 63L100 53M20 60L56 70L100 60","#ffedb0",3.6)+dots(["#e2902e",RED],9,5,(36,86,42,50))+leaf(60,45,-10,GR,.7),
"필라프":plate()+mound("#ffd98a")+shrimp(42,48,.85,-10)+shrimp(72,44,.85,12)+shrimp(60,62,.75,0)+dots([GR,OR,RED],16,8,(32,88,38,68)),
"감바스":pn("#f0b84a",many(lambda x,y,r:shrimp(x,y,.9,r),((38,52,-10),(62,48,6),(84,56,14),(52,64,0)))+many(lambda x,y:E(x,y,5,3.8,"#fff6dc",1.4,base="#fffdf4"),((50,54),(74,62),(72,46)))+dots([RED,GR],12,5,(32,90,44,68)),"#3e3a4c"),
"폭립":plate("#c98a55")+P("M12 60Q12 42 34 40Q60 34 92 40Q108 44 106 60Q102 74 60 76Q16 76 12 60Z","#a8431f",2.3)+"".join(L(f'M{x} 44q-3 14 1 28',"#6b2410",2.6)+P(f'M{x+4} 73h8v9q-4 4 -8 0Z',"#fff6e6",1.6,base="#fffdf6") for x in(26,42,58,74,90))+L("M22 48q8 -4 16 -4M52 44q12 -2 24 0","#ffb070",3),
"피시앤칩스":plate()+"".join(P(f'M{x} {y}l5 -2l{7+i%2*3} 22l-5 2Z',"#ffd257",1.7) for i,(x,y) in enumerate(((60,42),(68,40),(76,41),(84,44),(92,47),(70,50),(80,52))))+P("M12 60Q16 42 38 40Q60 40 66 54L74 50L72 68L62 64Q48 74 30 72Q14 70 12 60Z","#e8a640",2.3)+L("M24 54l8 -4M36 62l9 -3M44 50l8 0","#fff0c0",2.6)+E(28,77,9,4.4,"#fffdf0",1.6,base="#fff")+lime(52,80).replace("#b8e06a","#ffe45a").replace("#5a9a3a","#c99a20"),
"뇨끼":plate()+E(60,60,40,16,"#ffe9c0",1.6)+many(lambda x,y,r:G(x,y,1,r,E(0,0,8.5,6,"#fff0c0",1.8,base="#fffaf0")+L("M-3 -4v8M1 -5v9M5 -4v7","#d9b870",1.4)),((40,54,-10),(58,50,8),(78,54,-6),(48,64,10),(68,65,-8),(86,62,6),(34,63,0)))+leaf(60,57,-10,GR,.6)+dots(["#8a6a4a"],7,5,(38,84,50,68)),
"케밥":G(66,52,1.28,-24,P("M-34 -13H20V13H-34Q-42 0 -34 -13Z","#f0d49a",2)+dots(["#c98a4a"],8,3,(-10,14,-9,9))+E(21,0,8,13.5,"#fff0d0",1.8)+E(19,-7,4.4,3.4,GR,1)+E(23,-2,4,3.2,"#8a4a2c",1)+E(20,3,4.2,3.2,"#8a4a2c",1)+E(21,8,3.8,3,RED,1)+P("M-38 -14H-6V14H-38Q-45 0 -38 -14Z","#fffdfa",1.7,base="#fff")+L("M-30 -8v16M-20 -8v16","#a98ff0",1.8)),
"매운 떡볶이":bowl(BL,"#b5180e")+tteok(40,42,-20,"#d9281a")+tteok(62,38,15,"#d9281a")+tteok(80,45,-30,"#d9281a")+tteok(52,51,10,"#d9281a")+egg(70,53,.85)+G(92,34,1,-35,P("M-12 0Q-4 -8 10 -4Q14 0 8 3Q-2 6 -12 0Z",RED,1.7)+L("M11 -1l6 -4",GR,3))+onion([(48,46),(71,42)])+steam(),
"참치김밥":plate()+rolls((30,90,60),"#2f4034",("#e8c8a8","#6cc04a","#ffd257","#ff8a3c")),
"치즈볼":plate()+many(lambda x,y:E(x,y,14,12.5,"#eaa640",2.1)+L(f'M{x-6} {y-5}q4 -4 9 -3',"#fff0c0",2.6),((34,52),(62,46),(88,54),(46,67)))+P("M62 66Q62 54 76 55Q90 57 88 68Q84 78 74 78Q62 77 62 66Z","#eaa640",2.1)+P("M66 66Q70 58 80 61Q86 66 80 72Q76 86 72 74Q64 73 66 66Z","#fff0a0",1.6),
"어묵탕":pn("#f0dca8","".join(L(f'M{x} 60L{x+a} 18',"#d9a860",3.4)+P(f'M{x-5} 58q-6 -4 1 -8q-6 -4 2 -8q-5 -5 4 -8l7 1q5 5 -1 8q6 4 0 8q5 5 -2 8Z',"#e8bf80",1.9) for x,a in((38,4),(60,2),(82,-2)))+E(50,64,8,5,"#fffaf0",1.6,base="#fff")+onion([(72,64),(30,56),(92,56)])),
"떡꼬치":plate()+"".join(L(f'M8 {y}L112 {y+8}',"#c98a4a",3.4)+"".join(tteok(x,y+2+(x-20)*.08,78,"#e2482a",9) for x in(28,43,58,73,88)) for y in(42,62))+seed(14,5,(26,92,38,74)),
"반쎄오":plate()+P("M12 66Q10 36 58 32Q106 36 108 66Q60 58 12 66Z","#ffc93a",2.3)+P("M12 66Q60 56 108 66Q96 76 60 76Q24 76 12 66Z","#ffe08a",2.1)+shrimp(40,66,.75,-6)+shrimp(74,66,.75,8)+L("M54 66q5 -6 10 0M86 68q5 -5 10 0","#fff8e0",3)+leaf(24,72,-20,GR,.7)+leaf(96,74,20,GR,.7)+L("M34 48q10 -7 22 -8","#fff3b0",3),
"하이난 치킨라이스":plate()+rice(36,54,.9)+"".join(P(f'M{x} {48+k%2}Q{x+7} {44} {x+13} {47}L{x+10} {66}Q{x+3} {69} {x-3} {66}Z',"#ffe9cc",1.9,base="#fffaf0")+L(f'M{x+1} {50}q5 -3 10 -1',"#e8b878",2.8) for k,x in enumerate((60,73,86)))+many(lambda x,y:E(x,y,6,3.6,"#cfe8a0",1.4)+E(x,y,3,1.7,"#f0fadc",.7),((62,74),(76,76),(90,73)))+E(24,73,8,4,RED,1.6),
"팟끄라파오":plate()+rice(38,52,.85)+P("M52 58Q56 44 78 44Q100 46 102 60Q98 76 76 76Q54 76 52 58Z","#8a4a2a",2)+dots(["#6b341c","#b5703e"],18,4,(58,96,50,70))+leaf(66,54,-10,GR,.75)+leaf(88,62,20,GR,.75)+dots([RED],6,3,(58,96,50,70))+fried(38,44,.8),
"짜조":plate()+many(lambda x,y,r:G(x,y,1,r,P("M-18 -7H16Q21 0 16 7H-18Q-22 0 -18 -7Z","#e0a040",2.1)+L("M-12 -3l8 1M0 -3l8 1M-6 3l8 0","#fff0c0",2.2)),((40,50,-10),(76,48,8),(44,64,-6),(80,63,6)))+E(60,77,11,5,"#e2502e",1.7)+leaf(98,72,-20,GR,.7)+leaf(20,70,20,GR,.7),
"미고랭":plate()+"".join(L(f'M{30+i%3*3} {49+i*4}q10 -10 20 0t20 0t16 0',"#a8642a",5)+L(f'M{30+i%3*3} {49+i*4}q10 -10 20 0t20 0t16 0',"#e8a850",2.8) for i in range(6))+fried(62,46,.85)+shrimp(38,62,.75,-8)+shrimp(84,62,.75,10)+L("M46 66l9 -2M70 66l9 2",GR,3.2),
"파히타":pn("#8a5a40","".join(L(f'M{26+i*10} {62-i%2*6}q8 -14 18 -10',c,6) for i,c in enumerate(("#f0503a","#7fd05a","#ffd23e","#f0503a","#7fd05a","#ffd23e","#f0503a")))+many(lambda x,y,r:meat(x,y,"#d98a50",.95,r),((42,56,-10),(66,62,8),(84,52,-6)))+E(56,47,7,4.6,"#f3e6fb",1.5)+E(56,47,3.4,2,"#c9a8e6",.8),"#3e3a4c"),
"엔칠라다":plate("#e2703a")+"".join(P(f'M{x} 44Q{x+9} 38 {x+18} 44V70Q{x+9} 77 {x} 70Z',"#e8b060",2.1) for x in(24,43,62,81))+P("M22 50Q60 42 102 50V64Q60 72 22 64Z","#d9422a",1.7)+zig("M24 56q8 -6 16 0t16 0t16 0t16 0t14 0","#ffe88a",3.6)+dots([GR,"#ffffff"],9,4,(30,96,48,66)),
"사모사":plate()+many(lambda x,y,r:G(x,y,1.05,r,P("M0 -17Q14 2 20 13Q0 18 -20 13Q-14 2 0 -17Z","#e0a040",2.2)+L("M-13 9q13 4 26 0M-4 -4l4 -4","#fff0c0",2.3)),((36,50,-6),(74,48,8),(54,66,2)))+E(94,68,9,5,GR,1.7)+E(20,72,8,4.4,"#c9542a",1.6),
"키토김밥":plate()+"".join(E(x,yy,16.5,16.5,"#2f4034",2.1)+E(x,yy,13,13,"#ffe28a",1)+"".join(L(f'M{x-8+k*3.4:.1f} {yy-6+k%2*3}q3 5 1 9',"#fff3b8",2.2) for k in range(5))+E(x-3,yy-1,4,3.8,OR,1)+E(x+4,yy-3,3.8,3.6,GR,1)+E(x+3,yy+5,3.8,3.4,PK,1) for x,yy in((30,54),(90,54),(60,60))),
"치킨마요덮밥":don("#ffb52e",many(lambda x,y,r:nug(x,y,"#d98f3a",r,.75),((42,42,-8),(62,37,6),(80,44,-6),(58,49,4)))+L("M30 49q6 -4 12 0M78 53q6 -4 12 0","#ffe28a",3)+zig("M34 40L44 50L50 36L62 52L68 36L80 50L86 40","#fffdf0",2.6)+gim(56,42)),
"참치마요덮밥":don("#6fa8d9",P("M38 45Q40 32 60 31Q82 32 84 46Q72 54 60 54Q46 54 38 45Z","#f0d9b8",1.9)+L("M46 42q7 -5 14 0M56 48q8 -4 16 0M62 37q6 -3 12 1","#c9a070",2.4)+zig("M40 38q7 6 13 0t13 0t13 1","#fffdf0",2.8)+gim(54,42)+dots([YE],6,4,(34,88,46,55))+onion([(30,49),(88,50)])),
"스팸마요덮밥":don("#ff8a9a","".join(P(f'M{x} {y}l12 -4l5 7l-12 5Z',"#f28a80",1.8)+L(f'M{x+3} {y+1}l8 -2',"#ffc8c0",2) for x,y in((32,42),(50,37),(68,40),(42,51),(62,50)))+egg(82,49,.7)+zig("M34 38q8 6 15 0t15 0t15 1","#fffdf0",2.6)+gim(54,46)),
"콥 샐러드":bowl("#ffe0a8","#a8dc7a")+"".join(P(f'M{x} {40-k%2}L{x+14} {38-k%2}L{x+15} {54+k%2}L{x+1} {56+k%2}Z',c,1.6) for k,(x,c) in enumerate(((24,RED),(38,YE),(52,"#fff6e6"),(66,"#e2705a"),(80,"#8fd06a"))))+dots(["#ffe9a0"],6,3,(40,52,42,54))+dots(["#6cc04a"],5,5,(82,94,42,54)),
"아사이볼":bowl("#fffaf0","#6b3a8a")+"".join(E(x,y,6.4,4.6,"#fff3b0",1.5)+E(x,y,1.6,1.2,"#d9b050",.6) for x,y in((32,44),(40,40),(50,38),(60,37)))+many(lambda x,y:E(x,y,3.8,3.4,"#4a4ab0",1.2),((74,40),(81,42),(77,46),(86,46)))+P("M42 50Q48 44 54 50Q53 57 48 60Q43 56 42 50Z","#f0405a",1.6)+P("M56 51Q62 45 68 51Q67 58 62 60Q57 57 56 51Z","#f0405a",1.6)+dots(["#e0b070","#c98a4a"],13,4,(70,92,50,56)),
}
EN5=dict(x.split("|") for x in """떡만둣국|Tteok-manduguk
전복죽|Abalone porridge
돌솥비빔밥|Dolsot bibimbap
육회비빔밥|Yukhoe bibimbap
청국장|Cheonggukjang
김치찜|Kimchi-jjim
동태탕|Dongtae-tang
추어탕|Chueotang
돼지국밥|Dwaeji-gukbap
소고기국밥|Beef gukbap
고등어조림|Braised mackerel
간장게장|Ganjang-gejang
콩국수|Kongguksu
닭칼국수|Dak-kalguksu
물회|Mulhoe
주꾸미볶음|Jukkumi-bokkeum
낙지볶음|Nakji-bokkeum
오삼불고기|Osam-bulgogi
아귀찜|Agwi-jjim
쟁반국수|Jaengban-guksu
로제 찜닭|Rose jjimdak
닭한마리|Dakhanmari
곱창전골|Gopchang-jeongol
막창|Makchang
육회|Yukhoe
김치전|Kimchi-jeon
간짜장|Gan-jajang
쟁반짜장|Jaengban-jajang
고추잡채|Gochu-japchae
깐풍기|Kkanpunggi
유린기|Yuringi
양장피|Yangjangpi
탄탄면|Dandan noodles
칠리새우|Chili shrimp
크림새우|Cream shrimp
치즈돈가스|Cheese tonkatsu
부타동|Butadon
장어덮밥|Eel rice bowl
모츠나베|Motsunabe
가라아게|Karaage
나가사키 짬뽕|Nagasaki champon
규카츠|Gyukatsu
마제소바|Mazesoba
치킨버거|Chicken burger
양념치킨|Yangnyeom chicken
간장치킨|Soy garlic chicken
파닭|Padak
치즈오븐스파게티|Baked cheese spaghetti
봉골레 파스타|Vongole pasta
라자냐|Lasagna
필라프|Pilaf
감바스|Gambas al ajillo
폭립|Pork ribs
피시앤칩스|Fish and chips
뇨끼|Gnocchi
케밥|Kebab
매운 떡볶이|Extra spicy tteokbokki
참치김밥|Tuna gimbap
치즈볼|Cheese balls
어묵탕|Eomuk-tang
떡꼬치|Tteok-kkochi
반쎄오|Banh xeo
하이난 치킨라이스|Hainanese chicken rice
팟끄라파오|Pad krapao
짜조|Cha gio
미고랭|Mie goreng
파히타|Fajitas
엔칠라다|Enchiladas
사모사|Samosa
키토김밥|Keto gimbap
치킨마요덮밥|Chicken mayo rice bowl
참치마요덮밥|Tuna mayo rice bowl
스팸마요덮밥|Spam mayo rice bowl
콥 샐러드|Cobb salad
아사이볼|Acai bowl""".split("\n"))
if __name__=="__main__":
    out=sys.argv[1] if len(sys.argv)>1 else ""
    assert set(F5)==set(EN5),set(F5)^set(EN5)
    svg=lambda s:f'<svg viewBox="-3 -2 126 102">{DEF}{s}</svg>'
    with sync_playwright() as p:
        b=p.chromium.launch(); ns=list(F5)
        for k in range(0,len(ns),40):
            g=b.new_page(viewport={"width":1700,"height":100},device_scale_factor=1.1)
            g.set_content('<style>body{margin:0;padding:14px;background:#ddd0ff;display:grid;grid-template-columns:repeat(8,1fr);gap:8px;font:700 18px "Noto Sans CJK KR";text-align:center;color:#45395f}svg{width:100%;display:block}</style>'+"".join(f'<div>{svg(F5[n])}{n}</div>' for n in ns[k:k+40])); g.screenshot(path=f"/tmp/cat/food5_{k//40}.png",full_page=True); g.close()
        if out:
            for n,v in F5.items():
                g=b.new_page(viewport={"width":126,"height":102},device_scale_factor=3); g.set_content('<style>body{margin:0;background:transparent;overflow:hidden}</style>'+svg(v).replace('<svg','<svg style="display:block;width:126px"',1)); Image.open(io.BytesIO(g.screenshot(omit_background=True))).save(os.path.join(out,re.sub(r"[^a-z0-9]+","-",EN5[n].lower()).strip("-")+'.webp'),quality=86,method=6); g.close()
    print(len(F5))
