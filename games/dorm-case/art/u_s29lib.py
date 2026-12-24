# ของใช้ร่วม s29: รถตู้โรงเรียนติดเป็ด สมุดออมทอง ซองน้ำตาล คนยืนอ่านสมุด เรือนไม้เก่า
from u_s28lib import *
from u_s21lib import sthouse
REDS=('#c02a30','#b0222c','#c8383a','#a81e28')
def gbook(x,y,z,rz=0,s=1.0,c=REDS[0],op=0,old=0):
    # สมุดออมทองเล่มแดง op=1 กางอยู่
    k=grp();pg=mat('#f2e8d0','fabric',var=.05);cv=mat(c,'fabric',rough=.6,var=.14,scale=9);gd=mat('#e0b048' if not old else '#b89a70','metal',rough=.35)
    if op:
        for q in(-1,1):
            box(q*.082,0,.0,.165,.225,.006,cv,.002,rot=(0,q*-4,0));box(q*.080,0,.007,.150,.210,.010,pg,.002,rot=(0,q*-5,0));[box(q*.080,.075-i*.020,.0225,.115-.03*((i*3)%4==0),.0022,.001,mat('#5a6a9a','wall',var=0),0,rot=(0,q*-5,0)) for i in range(8)]
    else:
        box(0,0,0,.160,.225,.018,cv,.003);box(.004,-.002,.003,.158,.226,.012,pg,.001);box(0,.045,.0185,.09,.040,.001,gd,0);[box(0,-.02-.020*i,.0185,.085-.02*i,.005,.001,gd,0) for i in range(2)]
    return endgrp(k,(x,y,z),rz,s)
def gstack(x,y,z,n,seed=0,s=1.0):
    r=random.Random(seed);[gbook(x+r.uniform(-.012,.012),y+r.uniform(-.012,.012),z+i*.0185*s,r.uniform(-9,9),s,r.choice(REDS)) for i in range(n)];return z+n*.0185*s
def spines(x0,x1,y,z,h=.22,seed=0,cols=REDS,d=.16,gaps=(),lab=1):
    r=random.Random(seed);x=x0;i=0
    while x<x1-.02:
        t=r.uniform(.026,.034);i+=1
        if i in gaps:x+=t;continue
        hh=h*r.uniform(.95,1.02);box(x+t/2,y+r.uniform(-.004,.004),z,t*.94,d,hh,mat(r.choice(cols),'fabric',rough=.6,var=.13,scale=9),.003,rot=(0,r.choice((0,0,0,0,0,2.5,-2)),0));lab and box(x+t/2,y-d/2-.007,z+hh*.62,t*.66,.003,hh*.18,mat('#f0e4c4','fabric',var=.05),0);x+=t
def reader(x,y,seed=0,rz=0,s=1.0,ph=0,turn=0):
    # คนยืนหันหน้ามา ถือสมุดเปิดสองมือ
    r=random.Random(seed*5+1);old=r.random()<.4;t=1.6*math.sin(math.tau*ph+seed*1.7);k=grp()
    person(0,0,0,0,1.0,r.choice(SHC),r.choice(['#24282e','#3a3230','#2c3444','#4a4238']),r.choice(['#9a968e','#c0bcb2']) if old else r.choice(['#17110f','#241811']),r.random()<.45,arm=2,skin=r.choice(['#c89470','#b07a54','#d8aa82']),face=1)
    b=grp();gbook(0,0,0,0,1.45,r.choice(REDS),1);gd=mat('#e8b84a','metal',rough=.3,emit=.05);[(box(q*.120,.03,-.0075,.11,.060,.002,gd,0),box(q*.120,-.07,-.0075,.09,.010,.002,gd,0)) for q in(-1,1)];e=endgrp(b,(0,.43,1.20));e.rotation_euler=(math.radians(56),0,0);return endgrp(k,(x,y,0),180+rz+t,s)
def duck(d,w,h):
    # เป็ดสติกเกอร์ ยิ้ม
    d.ellipse((w*.02,h*.02,w*.98,h*.98),fill=(120,200,232));d.ellipse((w*.16,h*.46,w*.78,h*.88),fill=(255,214,60));d.ellipse((w*.44,h*.14,w*.84,h*.56),fill=(255,222,80));d.polygon([(w*.80,h*.30),(w*.99,h*.36),(w*.80,h*.44)],fill=(255,138,40));d.ellipse((w*.62,h*.25,w*.70,h*.34),fill=(28,24,30));d.arc((w*.62,h*.36,w*.80,h*.47),10,120,fill=(150,80,20),width=max(2,int(w*.02)));d.pieslice((w*.10,h*.44,w*.46,h*.80),200,350,fill=(244,180,40));d.arc((w*.08,h*.72,w*.92,h*.98),20,160,fill=(240,250,255),width=max(2,int(w*.03)))
def van(x,y,rz=0,s=1.0,c='#f0ead8',c2='#f0b83a',lit=0,head=0,tail=0,ph=0):
    # รถตู้ หันข้างให้กล้อง หัวรถไปทาง -x
    k=grp();p=mat(c,'gloss',rough=.22,var=.06);b=mat(c2,'gloss',rough=.25,var=.08);dk=mat('#15171b','gloss',rough=.35,var=.05);gl=mat('#1a2834' if not lit else '#5a4630','gloss',rough=.06,var=0,emit=lit);ch=mat('#c0c6c8','metal',rough=.2);rb=mat('#121316','fabric',var=.12);W=.92
    P=[(-2.45,.62),(-2.47,.95),(-1.95,1.18),(-1.45,1.92),(-1.15,2.02),(2.30,2.04),(2.44,1.90),(2.48,.62)];n=len(P);V=[(a,q*W*(1 if z<1.3 else .93),z) for q in(-1,1) for a,z in P];F=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)];o=mesh(V,F,p);m=o.modifiers.new('b','BEVEL');m.width=.06;m.segments=3
    box(0,-W-.012,.66,4.86,.03,.30,b,.01);box(0,0,.40,4.80,1.80,.24,dk,.04)
    for x0,w in((-1.20,.62),(-.32,.90),(.72,.98),(1.80,.90)):box(x0,-W*.965-.012,1.24,w,.03,.54,dk,.05,rot=(3,0,0));box(x0,-W*.965-.030,1.27,w-.07,.02,.48,gl,.04,rot=(3,0,0))
    mesh([(-2.02,-.72,1.20),(-2.02,.72,1.20),(-1.52,.66,1.84),(-1.52,-.66,1.84)],[(0,1,2,3)],gl);[box(q,-W-.020,.74,.012,.012,1.10,dk,0) for q in(-1.58,-.82,.20)];[box(q,-W-.035,1.08,.16,.03,.035,ch,.006) for q in(-1.0,-.68)];box(-.10,-W-.032,1.10,1.0,.02,.020,ch,0)
    for a in(-1.62,1.55):cyl(a,-.70,.36,.36,.24,rb,rot=(90,0,0),seg=40,bev=.02);cyl(a,-.832,.36,.21,.03,ch,rot=(90,0,0),seg=30,bev=.006);[ball(a+.12*math.cos(i*math.tau/5),-.852,.36+.12*math.sin(i*math.tau/5),.022,dk) for i in range(5)];ring(a,-W+.02,.36,.40,.035,dk)
    [box(-2.46,q*.66,.72,.06,.34,.18,mat('#fff0c8','emit',emit=.4+head),.03) for q in(-1,1)];box(2.47,-.78,.80,.05,.16,.34,mat('#d82a20','emit',emit=.25+tail),.02);box(-2.50,0,.44,.10,1.84,.16,dk,.04);box(2.50,0,.44,.10,1.84,.16,dk,.04);box(-1.92,-W-.12,1.34,.10,.14,.20,dk,.04)
    art('duck',220,220,duck,1.13,-W-.040,.86,.74,.74,emit=.10,bg='#f8f4e8');return endgrp(k,(x,y,0),rz,s)
def envl(x,y,z,rz=0,s=1.0,c='#b8854c',glow=0,up=0):
    # ซองน้ำตาลปิดผนึก เชือกแดงพันกระดุม
    k=grp();m=mat(c,'fabric',rough=.75,var=.10,scale=12,emit=glow);box(0,0,0,.34,.24,.010,m,.003);mesh([(-.168,.119,.0105),(.168,.119,.0105),(.06,.035,.0125),(-.06,.035,.0125)],[(0,1,2,3)],mat('#c8965c','fabric',rough=.7,var=.08,emit=glow));rd=mat('#c01e2a','gloss',rough=.35)
    for yy in(.055,-.005):cyl(0,yy,.012,.016,.004,rd,seg=22)
    tube([(0,.055,.018),(.014,.03,.018),(-.012,.02,.018),(0,-.005,.018),(.03,-.02,.016),(.07,-.05,.014),(.09,-.045,.013)],.0022,rd);box(-.10,-.075,.0105,.09,.035,.001,mat('#f0e6cc','fabric'),0)
    e=endgrp(k,(x,y,z),rz,s);e.rotation_euler[0]=math.radians(up);return e
