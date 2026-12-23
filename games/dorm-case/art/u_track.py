# ทางรางโค้งใต้ต้นจามจุรียักษ์: รางโค้งหายเข้าหมอก โคมทางเดินเรียงดวง ไฟสัญญาณกะพริบ ใบไม้ร่วง เก้าอี้ยาว ป้ายรูปพระจันทร์
from u_s15lib import *
CAM=(0,-7.2,1.9);LOOK=(.35,4,1.75)
def cx(y):return -.5+.0*y+max(0,y+3)**2*.030-max(0,y-12)**2*.012
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=28,sky=DAY if day else NIGHT,exposure=-.05 if day else .95,seed=63);r=random.Random(12)
    st=mat('#26343a','metal',rough=.4,var=.2);G=lambda x,y:.06*fbm(x,y,.5,2)*min(1,max(0,abs(x-cx(y))-1.6))
    terrain(-22,24,-8,34,.4,G,mat('#3f5c30' if day else '#2c4434','concrete',var=.5,scale=1.4))
    pts=[(cx(y),y) for y in[-8+i*.4 for i in range(100)]]
    # พื้นหินโรยใต้ราง ทางเดินอิฐซ้าย
    def band(off,w,z,m,n=100):
        vs=[];fs=[]
        for i in range(n):
            y=-8+i*.4;x=cx(y)+off;vs+=[(x-w/2,y,z),(x+w/2,y,z)]
        for i in range(n-1):a=i*2;fs.append((a,a+1,a+3,a+2))
        mesh(vs,fs,m,True)
    band(0,2.5,.05,mat('#5a5852','concrete',var=.5,scale=9));band(-2.9,1.5,.06,mat('#8a5e48' if day else '#7a5444','tile',rough=.35,var=.35,scale=4))
    rails(pts,mat('#b8c4cc','metal',rough=.15,var=.1),mat('#5a4030','wood',rough=.6,var=.4),z=.14)
    for i in range(420):
        y=r.uniform(-6.5,14);x=cx(y)+r.uniform(-1.3,1.3);rock(x,y,.06,r.uniform(.02,.055),mat(r.choice(['#7a766c','#625e56','#8c877a']),'concrete',var=.15),i)
    for s in(-1,1):
        for i in range(70):y=-7+i*.36;box(cx(y)-2.9+s*.78,y,.02,.09,.33,.11,mat('#8f8a80','concrete',var=.25),.01)
    cp=('#3f7a3e','#58923f','#2f6034') if day else ('#24503c','#30624a','#1a3e34')
    grass(3600,(-12,14),(-6,16),lambda x,y:G(x,y)+.02,cp,h=(.06,.2),seed=3,keep=lambda x,y:abs(x-cx(y))>1.35 and not(-3.8<x-cx(y)<-2.05),blades=8,phase=ph,amp=.012)
    for i in range(150):y=r.uniform(-5.5,12);x=cx(y)+r.uniform(-6,5);box(x,y,G(x,y)+.09 if abs(x-cx(y))<3.7 else .05,.07,.03,.004,mat(r.choice(['#c89a3a','#a86a2e','#d8b860']),'fabric',var=.1),0,rot=(r.uniform(-20,20),r.uniform(-20,20),r.uniform(0,180)))
    # ต้นจามจุรียักษ์สองฝั่ง กิ่งประสานเป็นอุโมงค์
    bk=mat('#5a4636' if day else '#4a3e3a','wood',rough=.8,var=.45,scale=2.5)
    trees=[(-5.6,-.6,1.15),(4.2,.6,1.2),(-5.4,5.2,1.1),(6.2,6.6,1.1),(-4.2,11.5,1.05),(9.2,12.5,1.1),(-1.8,18,1.0),(14.5,17,1.1)]
    for k,(x,y,s) in enumerate(trees):
        n=9;base=[(x+.10*math.sin(i*1.1+k),y,i*.36*s) for i in range(n)]
        for i in range(n-1):R0=(.42-.022*i)*s*(1.45 if i==0 else 1);tube([base[i],base[i+1]],R0,bk);ball(*base[i+1],(.42-.022*i)*s*.97,bk)
        for q in range(7):a=q*math.tau/7+k;tube([(x+math.cos(a)*.2,y+math.sin(a)*.2,.5*s),(x+math.cos(a)*.55*s,y+math.sin(a)*.5*s,.12),(x+math.cos(a)*1.05*s,y+math.sin(a)*.9*s,-.02)],.10*s,bk)
        top=base[-1]
        for q in range(8):
            a=q*math.tau/8+k*.7;L=r.uniform(2.2,3.6)*s;p1=(top[0]+math.cos(a)*L*.35,top[1]+math.sin(a)*L*.3,top[2]+.75*s);p2=(top[0]+math.cos(a)*L*.75,top[1]+math.sin(a)*L*.6,top[2]+1.25*s);p3=(top[0]+math.cos(a)*L*1.15,top[1]+math.sin(a)*L*.9,top[2]+1.45*s);tube([top,p1],.17*s,bk);tube([p1,p2],.11*s,bk);tube([p2,p3],.06*s,bk)
            sw=.05*math.sin(a2+k+q);cnt=520 if y<8 else 300
            for p,rx in((p2,1.0),(p3,1.05)):leaves(p[0],p[1],p[2]+.35,rx*s,.42*s,cnt,.10 if y<8 else .15,cp,k*20+q,sw)
        # รากอากาศกับเฟินเกาะกิ่ง
        for q in range(5):z=1.3+q*.35;a=r.uniform(3.6,5.8);leaves(x+math.cos(a)*.42*s,y+math.sin(a)*.42*s,z,.15,.12,40,.06,('#4a8a4a','#3a7440','#5fa05a') if day else ('#2c6a48','#3a7a54','#225540'),q+k)
    BF=[bush(1.6,1.3,900,.2,i,cp,8,trunk=1.0) for i in range(3)]
    for i in range(58):
        x=-26+i*1.0+r.uniform(-.4,.4);y=27+r.uniform(0,5)-abs(x)*.12
        if abs(x-cx(y))>2.2:inst(BF[i%3],x,y,-.1,r.uniform(1.0,2.0),r.uniform(0,6))
    if not day:stars(46,60,12,32,36,8);ball(-9.5,55,20.5,1.7,mat('#fff2cc','emit',emit=3));ball(-8.8,54,20.9,1.52,mat('#0f1c44','emit',emit=.75))
    # โคมทางเดินเรียงตามโค้ง
    for i,y in enumerate((-1.4,2.8,7.4,12.6,18)):post(cx(y)-3.95,y,2.9,[120,150,190,240,240][i],1,.6,m=st,day=day)
    # เสาสัญญาณรถราง ไฟสองดวงกะพริบสลับ
    sx=cx(1.2)+1.85;sy=1.2;cyl(sx,sy,0,.05,2.2,st,seg=14);box(sx,sy-.02,1.72,.26,.14,.62,mat('#1a2024','metal'),.03)
    for j,(c,z,p) in enumerate((('#ff5a3a',2.18,0),('#ffc040',1.90,math.pi))):
        e=max(0,math.sin(a2*2+p));cyl(sx,sy-.13,z,.085,.10,mat('#12161a','metal'),rot=(90,0,0),seg=22);ball(sx,sy-.15,z,.062,mat(c,'emit',emit=(.5+14*e**2)),(1,.5,1))
        if not day and e>.1:lamp(sx,sy-.35,z,14*e*e,c,.08)
    cyl(sx,sy-.03,2.62,.24,.05,mat(NAVY,'gloss',rough=.3),rot=(90,0,0),seg=36);crescent(sx-.02,sy-.065,2.62,.15,mat(MOON,'emit',emit=1.6 if not day else .6));ring(sx,sy-.06,2.62,.225,.014,mat(MOON,'gloss'))
    box(sx,sy-.03,.95,.4,.03,.4,mat('#f0a020','gloss',rough=.6,var=.12),.01,rot=(0,45,0));tube([(sx,sy-.055,1.05),(sx,sy-.055,1.27)],.02,mat('#1c1c1e','gloss'))
    # กล่องวัดข้างราง สายไฟ
    bx=cx(-.6)+1.6;box(bx,-.6,0,.4,.32,.62,mat('#8a969a','metal',rough=.4,var=.25),.03);box(bx,-.765,.36,.18,.012,.12,mat('#6ff0b0','emit',emit=1.1+.7*math.sin(a2*2)),0);box(bx,-.77,.12,.24,.01,.16,mat('#6c787c','metal'),.004);tube([(bx-.2,-.6,.08),(bx-.6,-.62,.07),(bx-.95,-.6,.10)],.022,mat('#1a1c1f','fabric',var=0))
    # เก้าอี้ยาว ถังขยะ
    k=grp()
    for i in range(4):box(0,-.2+i*.13,.44,1.5,.10,.04,mat('#7a4c2e','wood',rough=.45,var=.35),.01)
    for i in range(3):box(0,.30,.56+i*.14,1.5,.035,.10,mat('#7a4c2e','wood',rough=.45,var=.35),.01)
    [box(a,.02,0,.06,.5,.44,st,.01) for a in(-.62,.62)];endgrp(k,(cx(.6)-4.3+.0,.7,0),74)
    # หมอกและใบไม้ร่วง หิ่งห้อย
    for i in range(16):
        q=(ph+i*.0625*3)%1;x=-5+i*.68+.35*math.sin(a2+i*2);y=-3.4+(i*37%10)*.75;z=4.2*(1-q);box(x,y,z,.085,.035,.004,mat(['#d8a83a','#c07a30','#7a9a48'][i%3],'fabric',var=0),0,rot=(40*math.sin(a2*2+i),50*math.cos(a2*2+i),i*40+ph*360))
    if not day:
        for k_,(y,a) in enumerate(((9,.22),(14,.32),(20,.42),(26,.5))):mist_card(cx(y)+.5*math.sin(a2+k_),y,-.2,26,3.6+k_*.9,'#7890c0',a,.55,k_,.18)
        for i in range(16):q=a2+i*1.7;ball(r.uniform(-6,7)+.16*math.cos(q),r.uniform(-1,7)+.1*math.sin(q),r.uniform(.3,1.6)+.12*math.sin(q*2),.017,mat('#e8ff8a','emit',emit=max(.2,9*math.sin(q))))
        lamp(-7,-7,7,260,'#7a94ec',5,'AREA',look=(0,1,1));lamp(6,-6,6,420,'#7f98ec',4,'AREA',look=(3,3,1.0));lamp(3.2,-4,3.4,60,'#ffc890',1.5,'AREA',look=(4,2,.6));lamp(5,24,9,900,'#9ab4f8',8,'AREA',look=(2,6,0))
    else:
        for k_,(y,a) in enumerate(((18,.16),(26,.3))):mist_card(cx(y),y,-.2,30,6,'#e8f2e0',a,.8,k_,.16)
        lamp(5,-4,13,2600,'#ffeccc',1.2,'AREA',look=(0,3,0));lamp(-4,14,12,1800,'#fff0d0',2,'AREA',look=(0,8,0))
LAMPS=[('p1',(cx(-1.4)-3.35,-1.4,2.8)),('p2',(cx(2.8)-3.35,2.8,2.8)),('p3',(cx(7.4)-3.35,7.4,2.8)),('sigr',(cx(1.2)+1.85,1.0,2.18)),('sigy',(cx(1.2)+1.85,1.0,1.9)),('box',(cx(-.6)+1.6,-.77,.42)),('curve',(cx(14),14,.5))]
if __name__=='__main__':run2('u_track',build,(30,20,580,340),LAMPS,thr=7,feather=8)
