# ปลายถนนเก่า: ถนนตรงหายลงไปในน้ำดำ รถจอดไฟเบรกแดง หลังคาศาลาโผล่กลางอ่างเก็บน้ำ เสาไฟฟ้าเอนในน้ำ ฝน หมอก
from u_s26lib import *
CAM=(1.35,-7.6,2.15);LOOK=(-.25,4.0,1.05)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=29,sky=('#0a1128','#33406c',.95) if not day else ('#8ab0c8','#e8e0d0',1.1),exposure=1.55,seed=607);r=random.Random(8);G=random.Random(11)
    st=mat('#8a9496','metal',rough=.45,var=.3);wd=mat('#5a4030','wood',rough=.6,var=.35);dk=mat('#17181c','gloss',rough=.4)
    W=water_mat('#060c16',.04,.08,.9,ph,(1,2.2,1));box(0,42,-.16,160,76,.02,W,0)
    # ถนนลาดลงน้ำ เส้นกลางหายใต้ผิวน้ำ ไหล่ทางหญ้า
    mesh([(-2.7,-10,.0),(2.7,-10,.0),(2.7,2.0,.0),(-2.7,2.0,.0),(2.7,12,-.62),(-2.7,12,-.62)],[(0,1,2,3),(3,2,4,5)],mat('#2c3036','gloss',rough=.24,var=.35,scale=2));[box(0,-8+i*2.1,.006,.14,1.1,.005,mat('#d8d4c0','emit',emit=.16),0) for i in range(5)];[box(q*2.35,-4,.006,.10,12,.005,mat('#c8b880','emit',emit=.10),0) for q in(-1,1)]
    for q in(-1,1):terrain(*((-14,-2.7) if q<0 else (2.7,14)),-10,3.2,.55,lambda x,y:-.05+.35*min(1,(abs(x)-2.7)/2.5)*max(0,min(1,(2.6-y)/3))+.05*math.sin(x*2+y)-.25*max(0,(y-1.6)),mat('#2a3626','concrete',var=.45,scale=3))
    for i in range(620):
        q=G.choice((-1,1));x=q*(2.8+G.random()**1.6*8);y=G.uniform(-6.5,2.6);h=G.uniform(.16,.62);b=.04*math.sin(a2+x+y);z0=.10 if y<1.4 else -.12;tube([(x,y,z0),(x+b*.5+G.uniform(-.05,.05),y,z0+h*.6),(x+b*2+G.uniform(-.14,.14),y,z0+h)],.010,mat(G.choice(['#3c5a34','#4c6a3a','#2c462c','#6a6a3c']),'fabric'))
    # รถจอดห่างน้ำแค่ช่วงหนึ่ง ไฟเบรกแดง ไฟหน้าส่องผิวน้ำ
    sedan(-.55,-1.05,180,'#8a6a4a',2.4,5.5,3.2);[lamp(-.55+q*.62,-3.35,.62,20+2*math.sin(a2*2),'#ff3020',.14) for q in(-1,1)];[lamp(-.55+q*.60,1.25,.60,520,'#ffe8c0',.08,'SPOT',look=(-.4+q*.5,11,-.4),spot=44) for q in(-1,1)];[mist_card(-.5+q*.6,5.0,-.1,2.8,1.4,'#ffe8c0',.20,.55,seed=q+5,scale=.5) for q in(-1,1)]
    [mist_card(-1.05-.12*q-.25*((ph+q/3)%1),-3.55,.18+.35*((ph+q/3)%1),.6,.36,'#ff9a88',.40*math.sin(((ph+q/3)%1)*math.pi),.5,seed=q,scale=.9) for q in range(3)]
    # ศาลากลางน้ำ เหลือหลังคากับเสาท่อนบน ป้ายเอียง
    k=grp();[box(a*1.5,b*1.0,-1.2,.13,.13,2.35,wd,.01) for a in(-1,1) for b in(-1,1)];rf=mat('#7a3a2c','wood',rough=.55,var=.35);mesh([(-2.1,-1.5,1.05),(2.1,-1.5,1.05),(2.1,1.5,1.05),(-2.1,1.5,1.05),(-1.2,0,2.05),(1.2,0,2.05)],[(0,1,5,4),(1,2,5),(2,3,4,5),(3,0,4),(0,3,2,1)],rf);[tube([(-2.05+i*.32,-1.49,1.07),(-1.18+i*.182,-.02,2.05)],.022,mat('#5e2c22','wood')) for i in range(14)];tube([(-1.25,0,2.08),(1.25,0,2.08)],.055,rf);[tube([(q*1.2,0,2.06),(q*1.5,0,2.25),(q*1.45,0,2.42)],.035,rf) for q in(-1,1)];box(0,-1.02,.66,2.9,.05,.20,wd,.008);endgrp(k,(-3.7,17,.0),9,1.25)
    [ring(-3.7+a*1.8,17+b*1.2,-.13,.34+.10*math.sin(a2+a*2+b),.010,mat('#a8b8d8','emit',emit=.35),rot=(0,0,0)) for a in(-1,1) for b in(-1,1)]
    # เสาไฟฟ้าเอนจมน้ำ สายหย่อน เสาหลักถนนโผล่
    PP=[(4.6,5.5,-6),(4.3,12.5,7),(4.0,20,-10),(3.6,28,4)]
    for i,(x,y,t) in enumerate(PP):k=grp();cyl(0,0,-1.6,.10,6.0-i*.5,mat('#6a6a64','concrete',var=.3),r2=.075,seg=16);box(0,0,3.9-i*.5,1.3,.09,.09,wd,.006);[cyl(q*.55,0,3.98-i*.5,.03,.10,mat('#d8dcd8','gloss'),seg=12) for q in(-1,1)];tilted(endgrp(k,(x,y,0),0),0,t,0)
    T=[(x+3.9*math.sin(math.radians(t))*.95,y,(3.95-i*.5)*math.cos(math.radians(t))) for i,(x,y,t) in enumerate(PP)];[tube(sag(T[i],T[i+1],.5,22,.05*math.sin(a2+i)),.014,dk) for i in range(3)];tube(sag((6,-9,5.2),T[0],.5,22,.05*math.sin(a2)),.014,dk)
    for i in range(6):
        y=-1.5+i*2.4;z=.0 if y<2 else -.06*(y-2)
        for q in(-1,1):box(q*2.95,y,z-.1,.13,.13,.78,mat('#d8d4c8','concrete',var=.25),.012);box(q*2.95,y-.004,z+.46,.136,.136,.12,mat('#c83a30','gloss',rough=.5),0)
    # ป้ายเตือนเก่าเอียงข้างทาง ไม่มีใครอ่านในความมืด
    k=grp();[box(q*.45,0,-.2,.07,.07,1.5,st,0) for q in(-1,1)];box(0,-.05,.75,1.25,.04,.62,mat('#c8a030','gloss',rough=.5,var=.35),.01);[box(-.05,-.075,.90+i*.17,.80-.2*i,.006,.06,dk,0) for i in range(2)];tilted(endgrp(k,(3.75,-.6,.12),0),0,9,-12)
    # ฝั่งไกล เขา แสงดวงเดียว วงน้ำฝน ใบไม้ลอย
    hills(day,-.3)if 0 else None
    for i in range(3):
        c=('#141c34','#101730','#0c1228')[i];n=44;V=[]
        for t in range(n+1):x=-60+t*120/n;V+=[(x,58-i*8,-1),(x,58-i*8,2.6+1.8*fbm(x*.07+i*9,i*3.1,1,i)*2.0-i*.7)]
        mesh(V,[(t*2,t*2+2,t*2+3,t*2+1) for t in range(n)],mat(c,'emit',emit=.55))
    q=random.Random(4);m=mat('#b8c8ec','emit',emit=.5)
    for i in range(60):x=q.uniform(-9,9);y=3+q.random()**1.4*20;t=(q.random()+ph)%1;ring(x,y,-.135,.05+.26*t,.006*(1-t)+.0015,m,rot=(0,0,0))
    bigrain(ph,150,7,-4.5,10,5.2,5,.45);[mist_card(-8+i*5+1.0*math.sin(a2+i),14+i*3,-.2,8,1.5,'#8a9ac8',.32,.6,seed=i+9,scale=.3) for i in range(4)]
    lamp(5,-7,5,90,'#7a94d8',2.5,'AREA',look=(0,1,0));lamp(-3,18,6,90,'#8aa4e0',3,'AREA',look=(-3.7,17,0));stars(20,60,10,24,40,5)
LAMPS=[('tailL',(-1.17,-3.2,.60)),('tailR',(.07,-3.2,.60)),('beam',(-.45,6,-.1)),('sala',(-3.7,17,1.5)),('water',(3,9,-.14)),('pole',(4.6,5.5,4))]
if __name__=='__main__':run2('u_wroad',build,(0,0,640,384),LAMPS,thr=6,feather=4)
