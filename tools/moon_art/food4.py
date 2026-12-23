# MENU_PLUS_V1 (12/23): 메뉴 보강 — food2.py 그림 도구로 그린 새 메뉴 35개. python3 tools/moon_art/food4.py [저장폴더]
import sys,os,io; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from food2 import *
def G(x,y,s,r,b): return f'<g transform="translate({x} {y}) rotate({r}) scale({s})">{b}</g>'
def bone(x,y,r=0,s=1): return G(x,y,s,r,P("M-14 -3Q-20 -9 -21 -3Q-26 0 -21 3Q-20 9 -14 3H14Q20 9 21 3Q26 0 21 -3Q20 -9 14 -3Z","#fff6e6",1.8,base="#fffdf6"))
def ribm(x,y,r=0,s=1,c="#9a4a2a"): return G(x,y,s,r,P("M12 -4L30 -5Q34 -9 36 -3Q39 1 35 3Q32 7 29 3L12 4Z","#fff6e6",1.7,base="#fffdf6")+P("M-20 -9Q-2 -14 16 -9Q19 0 15 9Q-2 13 -20 9Q-24 0 -20 -9Z",c,2)+L("M-14 -5q12 -4 24 0M-15 3q12 -3 26 0",mix(c,.45),1.9))
def salmon(x,y,r=0,s=1): return G(x,y,s,r,P("M-14 -7Q0 -11 14 -7Q17 1 13 8Q0 11 -13 8Q-17 0 -14 -7Z","#ff8a5c",1.8)+L("M-10 -6q5 5 2 12M-2 -8q5 6 2 15M7 -7q4 5 1 12","#ffe0d0",1.9))
def chick(x,y,r=0,s=1): return G(x,y,s,r,P("M-7 -14Q3 -17 9 -11Q11 2 6 14Q-2 17 -8 12Q-11 0 -7 -14Z","#ffe9c8",1.9,base="#fffaf0")+L("M-6 -8l13 -2M-7 0l15 -2M-6 8l12 -2","#b5763a",2.3))
def tom(x,y,s=1): return E(x,y,7*s,6*s,RED,1.6)+L(f'M{x-3*s} {y-2*s}q3 -2 5 0',"#ffc0b0",1.5)
def pasta(c,d): return "".join(L(f'M{30+i%3*3} {48+i*4}q10 -11 20 0t20 0t16 0',c,5.2)+L(f'M{30+i%3*3} {48+i*4}q10 -11 20 0t20 0t16 0',d,1) for i in range(6))
def greens(): return leaf(32,44,-35,GR,1.1)+leaf(52,35,-70,"#8fd06a",1)+leaf(76,36,-110,GR,1)+leaf(90,46,-150,"#8fd06a",1)+leaf(46,50,10,"#b8e06a",1)+leaf(76,52,-10,"#b8e06a",.95)
def bun(x,y,s=1): return G(x,y,s,0,P("M-15 9Q-19 -5 -8 -10Q0 -15 8 -10Q19 -5 15 9Q0 14 -15 9Z","#fff6e6",2,base="#fffdf6")+L("M0 -11q-6 3 -9 9M0 -11q0 4 0 9M0 -11q6 3 9 9",K,1.3))
def shumai(x,y,s=1): return G(x,y,s,0,P("M-10 10L-12 -4Q-7 -8 -4 -4Q0 -9 4 -4Q8 -8 12 -4L10 10Q0 14 -10 10Z","#ffe28a",1.9)+E(0,-4,5,3.4,"#ff9a5c",1.2))
def ball(x,y,c="#c97a34",r=12): return E(x,y,r,r-1,c,2)+P(f'M{x-r+3} {y-3}Q{x-5} {y-r+1} {x+3} {y-r+2}Q{x+r-1} {y-6} {x+r-3} {y+1}Q{x+4} {y+4} {x} {y-1}Q{x-5} {y+3} {x-r+3} {y-3}Z',"#6b3520",1.2)
zig=lambda d,c="#fff8e6",w=2.4:L(d,c,w)
def tray(): return P("M6 42H114L106 88H14Z","#e9e4f7",2.3,base="#fffdfa")
F4={
"설렁탕":pot("#fffaf0")+L("M34 46q9 -6 18 0t18 0M38 52q9 -6 18 0t16 0","#d9c9a8",3.6)+L("M34 46q9 -6 18 0t18 0M38 52q9 -6 18 0t16 0","#fffef8",2)+meat(74,48,"#b98a70",.95,8)+meat(56,42,"#b98a70",.85,-8)+onion([(44,54),(62,54),(66,40),(84,52),(50,48),(88,45)])+steam(),
"뼈해장국":pot("#c9502a")+bone(64,40,-18,.95)+meat(46,46,"#8a4a34",1.1,-14)+meat(72,50,"#8a4a34",1.1,10)+leaf(54,55,8,"#6b8a3a",.85)+leaf(88,46,40,"#6b8a3a",.6)+dots(["#7a4a20"],9,5,(36,86,42,58))+onion([(40,54),(64,55)])+steam(),
"삼계탕":pot("#f7ecc8")+P("M34 50Q32 34 50 33Q60 28 72 34Q88 36 86 50Q76 58 60 57Q42 58 34 50Z","#ffe6c0",2.1,base="#fff6e2")+P("M38 46Q28 40 32 34Q40 30 46 40Z","#ffe6c0",1.9,base="#fff6e2")+P("M82 46Q93 40 89 33Q80 30 75 40Z","#ffe6c0",1.9,base="#fff6e2")+L("M60 36q-3 7 0 14","#c9a070",1.8)+E(46,56,4.4,3.4,"#b5382a",1.3)+E(76,56,4.4,3.4,"#b5382a",1.3)+L("M56 55l11 3M62 53q6 0 9 5","#e0b878",2.8)+onion([(66,43),(52,45),(60,31)])+steam(),
"떡국":bowl("#b9c4da","#f7f0da")+"".join(E(x,y,8.5,5.4,"#fffaf2",1.7,-14,base="#fff") for x,y in((34,44),(50,40),(76,42),(88,48),(44,52),(74,53)))+P("M50 46l16 -5l5 6l-16 5Z",YE,1.6)+P("M60 40l12 -4l3 5l-12 4Z","#fffdf6",1.4,base="#fff")+L("M54 54l9 -3M58 56l9 -3","#2f4034",3)+meat(62,52,"#9a5a38",.55)+onion([(40,47),(82,45)])+steam(),
"생선구이":plate()+P("M14 60Q30 36 62 38Q82 40 92 56L110 42Q113 58 110 74L92 64Q80 78 56 77Q28 78 14 60Z","#8fa3b8",2.3)+P("M20 62Q36 74 60 74Q80 74 90 62Q60 66 20 62Z","#e6edf3",1)+L("M42 46l8 16M56 43l8 18M70 45l7 16","#6b4a34",3)+E(26,56,3,3,"#fff",1.3,base="#fff")+E(26,56,1.2,1.2,K,.5)+L("M34 50q5 8 0 18",K,1.6)+lime(96,82).replace("#b8e06a","#ffe45a").replace("#5a9a3a","#c99a20"),
"오징어볶음":plate()+"".join(E(x,y,11,8.5,"#f2603a",2,r)+E(x,y,5,3.4,"#fffaf5",1.4,r,base="#fff") for x,y,r in((36,54,-15),(62,48,10),(84,57,-8),(50,68,12),(74,70,-6)))+L("M44 44q7 -8 13 0q3 5 8 2M66 60q7 -7 13 -1q3 5 9 2","#f2603a",5)+L("M44 60l10 4M70 54l9 -3","#cdeaa0",3.4)+L("M54 57l8 3",OR,3.4)+onion([(56,56),(80,48),(40,64)])+dots(["#fff3d0"],8,7,(32,90,46,72)),
"쌈밥":plate()+leaf(34,58,-20,"#7fc95a",1.9)+leaf(84,54,200,"#7fc95a",1.9)+leaf(60,70,5,"#9ad86a",2)+E(35,54,12,9,"#fffaf0",1.8,base="#fff")+E(84,51,12,9,"#fffaf0",1.8,base="#fff")+E(60,65,12,9,"#fffaf0",1.8,base="#fff")+meat(36,49,"#b5563a",.75)+meat(83,46,"#b5563a",.75)+meat(60,60,"#b5563a",.75)+E(36,45,4,2.8,RED,1)+E(83,42,4,2.8,RED,1)+E(60,56,4,2.8,RED,1),
"비빔국수":bowl("#ffd9e4","#f08a5a")+nd("#ffb08a","#c9502a",4.2)+P("M44 42Q52 32 66 35Q78 40 70 47Q56 53 44 42Z",RED,1.8)+L("M76 40l11 5M74 45l11 5M79 36l9 4",GR,3.2)+egg(56,39,.85)+L("M32 46l9 4M34 42l8 3","#9a6bd0",3)+dots(["#fff3d0"],7,4,(38,84,44,56)),
"막국수":bowl("#c9a07a","#a8643a")+nd("#9a7a5c","#5e4430",4)+P("M46 41Q54 33 66 36Q76 41 68 47Q56 51 46 41Z",RED,1.7)+egg(70,42,.9)+L("M34 45l10 3M36 41l9 3",GR,3.2)+L("M50 54l12 -3M54 57l11 -3","#2f4034",3.2)+dots(["#fff3d0"],9,9,(36,86,42,56)),
"돼지갈비":P("M6 50H114L104 82Q60 92 16 82Z","#5a5566",2.3)+E(60,52,54,19,"#7a7488",2)+L("M22 46H98M16 53H104M24 60H96","#4b4658",1.8)+ribm(42,46,-8,1,"#b5602f")+ribm(68,58,6,1,"#a8522a")+E(28,60,6,4.6,"#fff0d0",1.4)+E(92,46,6,4.6,"#fff0d0",1.4)+leaf(94,60,15,GR,.6)+steam(),
"갈비찜":pan("#7a3a1e","#6b5a63")+ribm(42,50,-10,.85,"#7a3a22")+ribm(70,62,6,.85,"#7a3a22")+E(80,46,7,5.4,OR,1.6)+E(38,65,7,5.4,OR,1.6)+E(62,45,6,5,"#fff0c8",1.6)+E(92,60,6,5,"#fff0c8",1.6)+E(56,58,4.5,3.4,"#a83a2a",1.2)+onion([(54,50),(76,55),(48,60)])+dots(["#fff3d0"],7,5,(38,88,44,66))+steam(),
"토마토달걀볶음":plate()+"".join(P(f'M{x-13} {y+2}q3 -11 13 -9q12 -2 13 7q-2 9 -13 7q-12 2 -13 -5Z',YE,1.9) for x,y in((38,54),(66,48),(84,60),(54,67)))+"".join(P(f'M{x-9} {y+3}Q{x-6} {y-9} {x+4} {y-8}Q{x+12} {y-3} {x+8} {y+5}Q{x} {y+8} {x-9} {y+3}Z',RED,1.8)+L(f'M{x-4} {y}q4 -4 8 -2',"#ffc0b0",1.6) for x,y in((50,53),(76,54),(40,65),(70,66)))+onion([(58,44),(46,45),(88,51),(62,60),(34,60)]),
"우육면":bowl("#b9443a","#a8562c")+nd("#ffe9b8","#c99a50",4.6)+meat(42,42,"#7a3f28",1,-10)+meat(62,37,"#7a3f28",1,6)+leaf(80,43,20,GR,.9)+leaf(86,49,40,GR,.7)+dots([RED],5,6,(40,80,48,56))+onion([(54,48),(70,49),(38,50)])+steam(),
"딤섬":P("M8 58H112L106 86H14Z","#d9a868",2.3)+L("M12 66H108M14 76H106","#a8753a",2)+E(60,58,53,18,"#f0d0a0",2)+bun(34,52,.95)+shumai(60,46,.95)+dump(86,52,"#ffd9d0",.9,4)+shumai(46,64,.9)+bun(74,64,.9)+steam(),
"훠궈":P("M6 52Q8 86 34 90H86Q112 86 114 52Z","#8a8fa8",2.3)+P("M60 33A53 20 0 0 0 60 73Z","#d9321a",2)+P("M60 33A53 20 0 0 1 60 73Z","#fff0d0",2,base="#fffaf0")+P("M60 34q-10 9 0 19t0 19","none".replace("none","#c9cfde"),2.4)+dots(["#7a1a0c","#ff8a5a"],10,3,(18,52,42,64))+meat(34,50,"#c97a6a",.85,-10)+leaf(26,60,20,GR,.6)+E(78,46,8,5.4,"#ffe6c0",1.6)+leaf(94,54,-20,GR,.75)+tofu(78,61,.75)+E(98,46,3.2,2.6,"#b5382a",1.1)+E(66,54,3.2,2.6,"#b5382a",1.1)+L("M92 46L116 14M97 48L119 20","#c98a4a",3.4)+steam(48),
"꿔바로우":plate()+"".join(P(f'M{x-19} {y+3}Q{x-17} {y-9} {x-2} {y-9}Q{x+17} {y-10} {x+19} {y+1}Q{x+13} {y+9} {x} {y+8}Q{x-14} {y+10} {x-19} {y+3}Z',"#f0b04a",2.1)+L(f'M{x-11} {y-1}q9 -5 20 -1',"#ffe6a8",2.2) for x,y in((36,52),(60,46),(84,54),(50,66),(74,68)))+L("M46 40l9 -5M52 44l9 -5",GR,3.2)+L("M64 41l9 -4M80 62l9 -3",OR,3.2)+L("M36 66q10 5 18 5","#e8a020",3),
"연어덮밥":rbowl("#4b6fa8")+rice(60,46,1.35)+salmon(38,43,-18)+salmon(58,37,-6)+salmon(79,42,14)+salmon(60,50,4,.9)+leaf(92,48,-60,GR,.6)+E(34,53,5,3.6,"#a8d86a",1.3)+onionr(74,53)+L("M50 47l6 2","#2f4034",2.6),
"카츠동":rbowl("#8a3a3a")+rice(60,46,1.3)+P("M26 46Q32 34 60 34Q88 33 94 46Q86 58 60 57Q34 58 26 46Z","#ffdf7a",1.9)+"".join(P(f'M{x} {34+k%2}L{x+11} {33+k%2}L{x+8} {55-k%2}L{x-4} {56-k%2}Z',"#d98f35",2)+L(f'M{x+2} {39}l4 1M{x+1} {47}l4 1',"#8a5420",1.8) for k,x in enumerate((34,48,62,76)))+onion([(44,58),(58,33),(72,58),(88,42)])+steam(),
"오코노미야키":plate("#6b6678")+E(60,57,42,22,"#c98a4a",2.3)+E(60,55,37,18,"#8a4a24",1.6)+zig("M28 50L42 64L46 42L60 70L64 40L78 68L80 44L93 60","#fff8e0",2.6)+"".join(P(f'M{x} {y}q4 -7 9 -3q3 5 -2 7q-6 1 -7 -4Z',"#e8b890",1.3) for x,y in((40,50),(58,46),(74,52),(54,62),(70,64)))+dots(["#4a8a3a"],14,8,(34,86,44,66)),
"타코야키":P("M8 52H112L104 84H16Z","#d9a868",2.3)+P("M8 52H112L108 62H12Z","#b98450",1.4)+"".join(ball(x,y) for x,y in((28,46),(52,43),(76,43),(98,47),(40,56),(64,56),(86,57)))+zig("M22 44q8 6 14 -1M46 41q8 6 14 -1M70 41q8 6 14 -1M34 54q8 6 14 -1M58 54q8 6 14 -1M80 55q8 6 14 -1")+dots(["#5aa83a"],12,4,(24,100,40,60))+L("M64 54L82 14","#e0b070",3)+steam(40),
"로제 파스타":plate()+pasta("#ffb58f","#d9774a")+shrimp(48,50,.85,-8)+shrimp(76,58,.8,16)+tom(62,44,.8)+leaf(64,62,-15,GR,.65)+dots([GR,"#fff6e0"],9,5,(38,84,46,70)),
"알리오 올리오":plate()+pasta("#ffe9a8","#c9a04a")+"".join(P(f'M{x-6} {y+2}Q{x-4} {y-6} {x+2} {y-5}Q{x+7} {y-2} {x+5} {y+3}Q{x} {y+5} {x-6} {y+2}Z',"#fff6dc",1.5,base="#fffdf4") for x,y in((44,48),(68,50),(56,62),(82,62)))+dots([RED],8,6,(38,86,46,70))+dots([GR],8,2,(38,86,46,70)),
"써브웨이":P("M8 56Q6 36 26 32Q60 22 96 32Q114 36 112 56Z","#d9983f",2.3)+L("M30 40l8 -5M50 36l8 -5M70 36l8 -5M89 40l7 -4","#fbe0a8",2.6)+P("M8 54q7 -6 13 0t13 0t13 0t13 0t13 0t13 0t13 0t13 0v8H8Z",GR,1.9)+"".join(E(x,62,9,3.6,RED,1.6) for x in(26,50,74,97))+P("M10 63H110L98 71L84 65L70 71L56 65L42 71L28 65Z",YE,1.6)+P("M10 66q12 6 25 1t25 1t25 0t24 -1v7H10Z","#f2a090",1.7)+P("M10 72H110Q110 88 92 88H28Q10 88 10 72Z","#d9983f",2.3)+E(38,57,5,2.6,"#cfe8a0",1.2)+E(86,57,5,2.6,"#cfe8a0",1.2),
"토스트":P("M22 40Q20 26 34 24H86Q100 26 98 40V44H22Z","#f0c070",2.2,base="#fff0cc")+L("M30 32h58","#c98a3a",2.4)+P("M20 44q8 -5 16 0t16 0t16 0t16 0t16 0v7H20Z",GR,1.7)+P("M20 51Q60 46 100 51V60Q60 63 20 60Z",YE,1.8)+P("M22 60H98V66H22Z","#f2a090",1.6)+P("M20 66H100V72Q98 82 88 82H32Q22 82 20 72Z","#f0c070",2.2,base="#fff0cc")+zig("M34 57q6 4 12 0t12 0t12 0t12 0",RED,2.6)+P("M14 62H106L98 94H22Z","#fffdfa",2.1,base="#fff")+L("M30 72h60M32 80h56","#c9b8fa",2.4),
"핫도그":P("M8 62Q6 44 22 42H98Q114 44 112 62Q108 84 90 84H30Q12 84 8 62Z","#e8b05a",2.3)+P("M14 54Q18 46 30 46H90Q102 46 106 54L104 62H16Z","#fff0cc",1.6)+P("M4 52Q4 40 18 40H102Q116 40 116 52Q116 63 102 63H18Q4 63 4 52Z","#d9542e",2.3)+L("M16 46q40 -4 86 0","#ffb090",2)+zig("M14 54q6 -9 12 0t12 0t12 0t12 0t12 0t12 0t12 0t10 0",YE,3.4)+onion([(30,58),(56,45),(82,58)]),
"브런치":plate()+fried(38,54,1.05)+"".join(P(f'M{x} {y}q6 -6 12 0t12 0v6q-6 6 -12 0t-12 0Z',"#e2705a",1.7)+L(f'M{x+2} {y+3}q5 -5 10 0t10 0',"#ffd9c8",1.8) for x,y in((62,42),(66,51)))+P("M58 62Q56 56 62 55H84Q90 56 88 62L86 76H60Z","#f0c070",2,base="#fff0cc")+P("M66 60l9 -2l3 6l-9 3Z",YE,1.4)+tom(34,71,.85)+tom(46,74,.85)+leaf(96,64,-60,GR,.8)+leaf(24,63,-60,GR,.6),
"로제 떡볶이":bowl("#ffd9e4","#ff9f7a")+tteok(40,42,-20,"#ffc9a8")+tteok(62,38,15,"#ffc9a8")+tteok(80,45,-30,"#ffc9a8")+tteok(52,51,10,"#ffc9a8")+P("M66 53l13 -9l4 11Z","#f0c98a",1.6)+E(46,37,8,5,"#e2705a",1.5)+E(74,54,8,5,"#e2705a",1.5)+zig("M34 48q10 5 20 -1t22 3","#fff6ee",2.6)+onion([(56,45),(71,40),(86,50)])+steam(),
"주먹밥":plate()+"".join(E(x,y,17,16,"#fffaf0",2.1,base="#fff")+dots(["#2f4034","#e2703a",YE],12,s,(x-12,x+12,y-10,y+10)) for x,y,s in((36,56,3),(84,56,5),(60,64,8)))+E(60,40,15,13,"#fffaf0",2.1,base="#fff")+dots(["#2f4034","#e2703a",YE],10,9,(50,70,33,47)),
"모둠 튀김":P("M10 56Q14 88 34 90H86Q106 88 110 56Z","#e0b070",2.3)+L("M18 68H102M22 79H98","#a8753a",2)+E(60,56,51,16,"#fffaf0",2,base="#fff")+P("M26 58Q18 34 28 24Q38 20 42 32Q46 48 40 60Z","#f3b04a",2.1)+P("M46 60Q42 30 54 20Q64 20 64 34Q66 50 60 62Z","#eaa03a",2.1)+P("M54 20l-6 -9l9 4l3 -9l5 10Z","#ff8a5c",1.6)+P("M66 60Q64 38 74 28Q86 26 86 40Q86 54 80 61Z","#f3b04a",2.1)+E(94,50,11,10,"#eaa03a",2.1)+L("M30 32l5 3M29 42l6 2M52 32l6 2M51 43l6 2M72 40l6 2M90 46l6 3","#fff0c0",2.4),
"닭가슴살 샐러드":bowl("#d9f0c8","#a8dc7a")+greens()+tom(36,51)+tom(90,41,.85)+"".join(chick(x,44+i%2,14,.95) for i,x in enumerate((48,59,70,81)))+E(58,57,6,3.4,"#cfe8a0",1.3)+dots([YE],6,5,(34,88,50,58)),
"연어 샐러드":bowl("#cfe6f5","#a8dc7a")+greens()+salmon(44,46,-14,.9)+salmon(64,41,4,.9)+salmon(80,49,16,.9)+onionr(56,53)+onionr(74,38)+tom(34,52,.85)+dots(["#4a8a5a"],7,4,(40,86,40,56))+L("M58 48q6 -4 10 0","#fffdf6",2.4),
"두부 샐러드":bowl("#e9e4f7","#a8dc7a")+greens()+tofu(42,46,1.15)+tofu(64,41,1.15)+tofu(82,49,1.05)+tofu(58,54,1)+tom(36,54,.8)+tom(90,41,.8)+L("M50 40q5 -3 8 1","#8a5a2a",2.4)+dots(["#4b4a63"],9,6,(38,86,38,56)),
"그릭요거트볼":bowl("#c9b8fa","#fffdfa")+P("M28 48Q40 34 60 40Q80 32 92 47Q78 58 60 57Q40 58 28 48Z","#ffffff",1.7,base="#fff")+L("M42 47q10 -6 18 0q8 5 16 0","#e0d8f0",2.4)+"".join(E(x,y,4.2,3.8,"#5a5ab8",1.3) for x,y in((38,44),(45,41),(40,51),(50,53)))+"".join(P(f'M{x-6} {y-3}Q{x} {y-8} {x+6} {y-3}Q{x+5} {y+5} {x} {y+8}Q{x-5} {y+5} {x-6} {y-3}Z',"#f0405a",1.6)+L(f'M{x-3} {y-5}l3 2l3 -2',GR,2) for x,y in((62,42),(73,40)))+dots(["#c98a4a","#e0b070"],16,5,(66,92,46,55))+E(56,48,6,4,"#fff0a8",1.3),
"닭가슴살 도시락":tray()+P("M14 48H58V66H17Z","#fffaf0",1.5,base="#fff")+P("M62 48H106L103 66H62Z","#eaf7dc",1.5)+P("M18 70H102L100 83H20Z","#fff3dc",1.5)+rice(36,59,.62).replace("#fffaf0","#d9b8a0")+"".join(chick(x,57,16,.68) for x in(72,83,94))+E(32,76,7,5,"#8fd06a",1.5)+E(41,75,6,4.6,GR,1.5)+tom(56,76,.8)+egg(74,76,.8)+P("M86 71l9 -1l1 9l-9 1Z","#ff9a3c",1.4),
"랩 샌드위치":G(50,42,1.02,-20,P("M-34 -13H20V13H-34Q-42 0 -34 -13Z","#f6e0b0",2.1)+dots(["#d9a868"],7,3,(-28,12,-9,9))+E(21,0,8,13.5,"#fff6e0",2)+E(20,-6,4,3.4,GR,1.1)+E(22,0,4,3.4,"#ffe9c8",1.1)+E(20,6,4,3.2,RED,1.1)+P("M-38 -14H-8V14H-38Q-45 0 -38 -14Z","#a8d8b0",1.8))+G(66,68,1.02,-20,P("M-34 -13H20V13H-34Q-42 0 -34 -13Z","#f6e0b0",2.1)+dots(["#d9a868"],7,6,(-28,12,-9,9))+E(21,0,8,13.5,"#fff6e0",2)+E(20,-6,4,3.4,GR,1.1)+E(22,0,4,3.4,YE,1.1)+E(20,6,4,3.2,"#c97ad0",1.1)+P("M-38 -14H-8V14H-38Q-45 0 -38 -14Z","#a8d8b0",1.8)),
}
EN4=dict(x.split("|") for x in """설렁탕|Seolleongtang
뼈해장국|Ppyeo-haejangguk
삼계탕|Samgyetang
떡국|Tteokguk
생선구이|Grilled fish
오징어볶음|Ojingeo-bokkeum
쌈밥|Ssambap
비빔국수|Bibim-guksu
막국수|Makguksu
돼지갈비|Dwaeji-galbi
갈비찜|Galbi-jjim
토마토달걀볶음|Tomato egg stir-fry
우육면|Beef noodle soup
딤섬|Dim sum
훠궈|Hot pot
꿔바로우|Guobaorou
연어덮밥|Salmon rice bowl
카츠동|Katsudon
오코노미야키|Okonomiyaki
타코야키|Takoyaki
로제 파스타|Rose pasta
알리오 올리오|Aglio e olio
써브웨이|Subway sandwich
토스트|Toast
핫도그|Hot dog
브런치|Brunch plate
로제 떡볶이|Rose tteokbokki
주먹밥|Jumeokbap
모둠 튀김|Assorted twigim
닭가슴살 샐러드|Chicken breast salad
연어 샐러드|Salmon salad
두부 샐러드|Tofu salad
그릭요거트볼|Greek yogurt bowl
닭가슴살 도시락|Chicken breast lunchbox
랩 샌드위치|Wrap sandwich""".split("\n"))
if __name__=="__main__":
    out=sys.argv[1] if len(sys.argv)>1 else ""
    assert set(F4)==set(EN4),set(F4)^set(EN4)
    svg=lambda s:f'<svg viewBox="-3 -2 126 102">{DEF}{s}</svg>'
    with sync_playwright() as p:
        b=p.chromium.launch(); g=b.new_page(viewport={"width":1500,"height":100},device_scale_factor=1.2)
        g.set_content('<style>body{margin:0;padding:16px;background:#ddd0ff;display:grid;grid-template-columns:repeat(7,1fr);gap:10px;font:700 19px "Noto Sans CJK KR";text-align:center;color:#45395f}svg{width:100%;display:block}</style>'+"".join(f'<div>{svg(v)}{n}</div>' for n,v in F4.items())); g.screenshot(path="/tmp/cat/food4.png",full_page=True)
        if out:
            for n,v in F4.items():
                g=b.new_page(viewport={"width":126,"height":102},device_scale_factor=3); g.set_content('<style>body{margin:0;background:transparent;overflow:hidden}</style>'+svg(v).replace('<svg','<svg style="display:block;width:126px"',1)); Image.open(io.BytesIO(g.screenshot(omit_background=True))).save(os.path.join(out,re.sub(r"[^a-z0-9]+","-",EN4[n].lower()).strip("-")+'.webp'),quality=86,method=6); g.close()
    print(len(F4))
