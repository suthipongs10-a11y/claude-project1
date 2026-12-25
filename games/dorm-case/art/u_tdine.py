# ตู้เสบียง: โต๊ะผ้าขาวสองฝั่ง โคมแขวนแกว่งไปทางเดียวกัน กระทะมีไฟมีไอหลังเคาน์เตอร์ ใบสั่งเสียบตะปู หน้าต่างต้นไม้วิ่งผ่าน
from u_s30lib import *
from u_s25lib import glassr
CAM=(.0,-3.75,1.74);LOOK=(.0,2.4,1.20)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=25,sky=('#0a1430','#26345e',.7),exposure=.95,seed=933);r=random.Random(5);wd=mat('#6a4028','wood',rough=.28,var=.28);w2=mat('#8a5a38','wood',rough=.28,var=.25);cr=mat('#b0a080','gloss',rough=.42,var=.12);st=mat('#b8bec0','metal',rough=.22,var=.15);wh=mat('#efeadc','fabric',rough=.8,var=.07,scale=5);W=1.75
    tiles(-W,W,-4.5,6.0,.35,('#8a4038','#e0d4b8'),z=0,rough=.18,seed=3);n=14;V=[]
    for i in range(n+1):a=math.pi*i/n;V+=[(W*math.cos(a),-5,2.35+.45*math.sin(a)),(W*math.cos(a),6,2.35+.45*math.sin(a))]
    mesh(V,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n)],cr,True)
    # ผนังข้าง หน้าต่าง ม่านสั้น
    for q in(-1,1):
        k=grp();box(0,.5,0,.06,11,.92,wd,0);box(0,.5,1.72,.06,11,.75,cr,0);box(0,.5,.92,.10,11,.05,w2,.01)
        for j in range(7):y=-4.4+j*1.5;box(0,y,.92,.09,.40,.85,wd,.01)
        for j in range(6):y=-3.65+j*1.5;g=grp();gm=mat('#c84a3a' if j%2 else '#c84a3a','fabric',var=.16);[curtain(a*.44-.12,a*.44+.12,0,.98,1.72,gm,2,ph,.025,j+a) for a in(-1,1)];endgrp(g,(-q*.06,y,0),90)
        endgrp(k,(q*W,0,0));k=grp();passing(ph if q<0 else 1-ph,0,.1,0,3.0,4,1,seed=q+5,hill=0);endgrp(k,(q*5.2,2,0),-90*q)
    # โต๊ะ เก้าอี้ ของบนโต๊ะ
    for q in(-1,1):
        for j,y in enumerate((-1.55,.15,1.85)):
            x=q*1.20;box(x,y,.72,.98,.80,.03,w2,.01);box(x,y,.748,1.02,.84,.012,wh,.004);[mesh([(x-.51,y+a*.42,.755),(x+.51,y+a*.42,.755),(x+.51,y+a*.43,.52),(x-.51,y+a*.43,.52)],[(0,1,2,3)],wh) for a in(-1,1)];mesh([(x-q*.51,y-.42,.755),(x-q*.51,y+.42,.755),(x-q*.52,y+.42,.52),(x-q*.52,y-.42,.52)],[(0,1,2,3)],wh);cyl(x,y,0,.05,.72,st,seg=14)
            cyl(x+q*.28,y+.1,.76,.030,.13,mat('#e8f0f0','glass'),seg=20);[tube([(x+q*.28,y+.1,.80),(x+q*.28+.02*a,y+.1,.98)],.004,mat('#3a6a3a','fabric')) for a in(-1,0,1)];[ball(x+q*.28+.024*a,y+.1+.01*a,1.0,.026,mat(('#e84a5a','#f0c850','#e8a0b8')[a+1],'fabric',var=.1)) for a in(-1,0,1)];glassr(x-q*.12,y-.18,.76,.55,'#c87a2a')
            if (j+q)%2:cyl(x-q*.05,y+.10,.76,.08,.012,mat('#f4f2ea','gloss',rough=.15),r2=.13,seg=30);ball(x-q*.05,y+.10,.775,.095,mat('#d89a48','fabric',var=.4,scale=30),(1,1,.42));[ball(x-q*.05+.05*math.cos(i*2),y+.10+.05*math.sin(i*2),.805,.012,mat(('#4a8a3a','#d84a2a','#f4e0a0')[i%3],'fabric')) for i in range(6)]
            for a in(-1,1):k=grp();box(0,0,.40,.86,.40,.09,mat('#8a2a30','fabric',rough=.5,var=.18),.04);box(0,.18,.44,.86,.09,.62,mat('#8a2a30','fabric',rough=.5,var=.18),.04);box(0,0,0,.80,.34,.40,wd,.01);endgrp(k,(x+q*.05,y+a*.70,0),0 if a>0 else 180)
    [lamp(q*7,2,6,260,'#8aa4f0',3,'AREA',look=(q*5.6,2,1)) for q in(-1,1)]
    # โคมแขวนแกว่งทางเดียวกัน
    for j in range(4):
        y=-1.9+j*1.35;s=.16*math.sin(a2);hanging(0,y,2.78,.42,(8 if j else 4)*(.95+.05*math.sin(a2*2+j)),'#ffc478',s,'#a83a2c',.050,22)
    [hanging(q*1.15,y,2.62,.30,5,'#ffc478',.16*math.sin(a2),'#a83a2c',.040,18) for q in(-1,1) for y in(.15,1.85)]
    # เคาน์เตอร์ครัว เตา กระทะ ใบสั่ง
    y=3.05;box(0,y,0,2*W,.55,1.02,w2,.01);box(0,y-.02,1.02,2*W,.64,.04,st,.008);[box(-1.3+i*.65,y-.285,.12,.56,.02,.76,wd,.01) for i in range(5)];box(0,y+1.75,0,2*W,.08,2.9,mat('#7a8a80','tile',rough=.2,var=.18),0);[tube([(-W,y+1.69,1.0+i*.22),(W,y+1.69,1.0+i*.22)],.004,mat('#8a8678','wall',var=0)) for i in range(8)]
    box(0,y-.05,2.12,2*W,.10,.32,w2,.01);[tube([(q*1.66,y,1.04),(q*1.66,y,2.15)],.03,st) for q in(-1,1)];k=grp();slips(-.62,y-.12,2.05,7,ph,3);slips(-.30,y-.12,2.05,4,ph,6);slips(.05,y-.12,2.05,5,ph,9)
    box(.75,y+.85,.0,.95,.70,.88,st,.01);cyl(.75,y+.85,.90,.13,.05,mat('#1a1a1c','metal'),seg=26);k=grp();fr=mat('#26282c','metal',rough=.3,var=.2);loft([(0,0,0,.10,.10,0,4,0),(.05,0,0,.22,.22,0,4,0),(.13,0,0,.30,.30,0,4,0)],fr,40,False);tube([(-.28,0,.12),(-.52,-.05,.20)],.018,wd);[ball(.13*math.cos(i*1.9),.13*math.sin(i*1.9),.08+.09*max(0,math.sin(a2+i*1.3)),.030,mat(('#e8b860','#f0d890','#5a9a3a','#e06a3a')[i%4],'fabric',var=.2)) for i in range(16)];endgrp(k,(.75,y+.85,.98+.02*math.sin(a2*2)),0)
    flame(.68,y+.62,.92,.12,ph,1);flame(.84,y+.62,.92,.10,ph,2);lamp(.75,y+.4,1.05,16*(.8+.2*math.sin(a2*3)),'#ff9a4a',.15)
    for i in range(5):t=(ph+i/5)%1;mist_card(.75+.08*math.sin(a2+i),y+.75,1.25+.75*t,.35+.4*t,.35+.3*t,'#ffe8c8',.42*math.sin(math.pi*t)+.01,1.1,seed=i,scale=1.5)
    # หม้อ ทัพพี ขวดเครื่องปรุง
    tube([(-1.5,y+1.6,1.95),(1.5,y+1.6,1.95)],.012,st);[(cyl(-1.2+i*.33,y+1.56,1.62-.02*(i%2),.11+.02*(i%3),.10,st,rot=(90,0,0),seg=26),tube([(-1.2+i*.33,y+1.55,1.95),(-1.2+i*.33,y+1.55,1.72)],.010,st)) for i in range(7)];cyl(-.85,y+.85,.9,.21,.30,st,seg=34,bev=.01);box(-.85,y+.85,0,.7,.7,.9,st,.01);[cyl(-1.45+i*.12,y-.10,1.06,.028,.15,mat(('#8a2a1a','#e8d8a0','#4a2a14','#c84a2a')[i],'gloss',rough=.15),r2=.018,seg=16) for i in range(4)];cyl(1.35,y-.08,1.06,.12,.02,mat('#f4f2ea','gloss'),seg=28);[cyl(1.35,y-.08,1.08+i*.016,.12,.012,mat('#f4f2ea','gloss'),seg=28) for i in range(7)]
    lamp(0,y+1.0,2.6,20,'#ffe0b0',(2.2,.5),'AREA',look=(0,y+1.1,0));lamp(0,-3.9,2.4,18,'#c8b0e0',1.0,'AREA',look=(0,1,1))
LAMPS=[('h0',(0,-1.9,2.3)),('h1',(0,-.55,2.3)),('h2',(0,.8,2.3)),('h3',(0,2.15,2.3)),('wok',(.75,3.9,1.1))]
if __name__=='__main__':run2('u_tdine',build,(0,0,640,384),LAMPS,thr=6,feather=4)
