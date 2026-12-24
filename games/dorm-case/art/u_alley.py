# ตลาดปิดแล้ว ฝนปรอย: ซอยแผงคลุมผ้าใบ สายหลอดไฟแกว่ง ร้าน 24 ชั่วโมงสว่างอยู่ปลายซอย แมวหลบฝน
from u_f2lib import *
CAM=(0,-6.4,1.55);LOOK=(.05,3,1.55)
TP=('#3f6c9c','#c86a3a','#4f8a62','#8a4a7a','#c8a23a','#3f8a8a')
def stall(x,y,s,seed,ph):
    # แผง: โต๊ะไม้ เสาเหล็ก ผ้าใบคลุมของ หลังคาผ้าใบลายทาง
    r=random.Random(seed);wd=mat('#6a4c34','wood',rough=.5,var=.35);st=mat('#7c868c','metal',rough=.4,var=.25);c=TP[seed%6];W_=1.5;D=1.8;k=grp()
    box(0,0,.72,W_,D,.05,wd,.01);[box(a*(W_/2-.06),b*(D/2-.06),0,.06,.06,.72,wd,.008) for a in(-1,1) for b in(-1,1)]
    vs=[];fs=[];n=16;m=mat(TP[(seed+2)%6],'fabric',rough=.5,var=.2,scale=4)
    for j in range(n+1):
        for i in range(n+1):
            u=i/n*2-1;v=j/n*2-1;e=max(abs(u),abs(v));z=.80+.42*(1-min(1,(e/.78))**4)*(.7+.5*abs(fbm(u*1.5,v*1.5,1.3,seed)))-(.55*max(0,(e-.8)/.2));vs.append((u*(W_/2+.06),v*(D/2+.06),z))
    for j in range(n):
        for i in range(n):a=j*(n+1)+i;fs.append((a,a+1,a+n+2,a+n+1))
    mesh(vs,fs,m,True);tube([(-W_/2-.07,-.2,.95),(0,-.25,1.22),(W_/2+.07,-.2,.9)],.012,mat('#d8d0b8','fabric'))
    for a in(-1,1):
        for b in(-1,1):cyl(a*(W_/2+.02),b*(D/2),0,.022,2.35 if a*s>0 else 2.1,st,seg=10)
    N=9;hi=2.42;lo=2.05
    for i in range(N):
        y0=-D/2-.15+i*(D+.3)/N;y1=y0+(D+.3)/N;q=s*(W_/2+.35);m2=mat(c if i%2==0 else '#e8e0cc','fabric',rough=.6,var=.18,scale=4);sg=.05*math.sin(math.tau*ph+i*.7+seed)
        mesh([(q,y0,hi),(q,y1,hi),(-q,y1,lo),(-q,y0,lo)],[(0,1,2,3)],m2);mesh([(-q,y0,lo),(-q,y1,lo),(-q*1.02+sg*.3,y1,lo-.20),(-q*1.02+sg*.3,(y0+y1)/2,lo-.25),(-q*1.02+sg*.3,y0,lo-.20)],[(0,1,2,3,4)],m2)
    for i in range(3):box(-s*(W_/2+.25),-.6+i*.5,0,.40,.42,.30+.05*(i%2),mat(['#3a78a0','#c8502f','#4f8a4a'][(i+seed)%3],'gloss',rough=.5,var=.2),.02)
    return endgrp(k,(x,y,0),0)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=25,sky=('#070d24','#2c2c5a',.8),exposure=.7,seed=85);r=random.Random(7)
    wet(-8,8,-8,16,ph,((-.35,-3.6,.95,.55),(.55,-1.3,.9,.5),(-.3,1.6,.9,.6),(.4,-4.9,.8,.3)),seed=4,asp='#3a3d42',rough=.16)
    for i,y in enumerate((-3.0,-.6,1.8,4.2,6.6)):
        for s in(-1,1):stall(s*2.15,y+(0 if s<0 else .3),s,i*2+(0 if s<0 else 5),ph)
    # ตึกแถวสองข้าง ป้ายไฟกล่อง (ไม่มีชื่อจริง)
    for s in(-1,1):
        for i in range(4):
            y=-3.5+i*4;box(s*5.0,y,0,3.2,3.9,5.2+.6*(i%2),mat(['#5a5470','#6a5a54','#4c5a68'][(i+(s>0))%3],'wall',var=.25),.02)
            for q in range(2):
                for z in(2.9,4.2):on=(i+q+int(z)+(s>0))%4==0;box(s*3.385,y-.9+q*1.8,z,.03,.8,.8,mat('#ffc878' if on else '#141c34','emit',emit=3 if on else .3),0)
    for s,y,c,t in((-1,-1.2,'#e85a78','โจ๊ก'),(1,.9,'#4ab8c8','ซ่อมร่ม'),(-1,3.6,'#e8b23a','ยาดี')):
        f=1 if t!='ซ่อมร่ม' else .55+.45*(math.sin(a2*3)>-.3);box(s*3.1,y,2.75,.55,.16,.9,mat(c,'emit',emit=1.0*f),.03);thai(t,s*3.1,y-.09,3.2,.20 if len(t)<5 else .125,'#fff8e8',2.2*f);lamp(s*2.7,y-.3,3.0,26*f,c,.3)
    # สายไฟหลอด ขึงข้ามซอยไปมา
    for i in range(6):y=-4.4+i*2.1;bulbs((-3.0,y,3.15),(3.0,y+.6,3.25),8,ph,i,13 if i<4 else 8,s=.45)
    # ร้านปลายซอย
    Y=9.6;box(0,Y+1.5,0,6,3,4.4,mat('#6a7080','wall',var=.2),0);wh=mat('#eaf6ff','emit',emit=4);box(0,Y-.02,.12,3.6,.04,2.05,mat('#a8dcf0','emit',emit=1.1),0)
    for i in range(4):box(-1.35+i*.9,Y-.06,.12,.05,.05,2.05,mat('#8a949c','metal'),0)
    for i in range(26):box(-1.6+(i%13)*.265,Y-.05,.4+(i//13)*.62,.17,.02,.34,mat(['#e85a4a','#4aa0d8','#f0c040','#5ab070','#e8e8f0'][i%5],'emit',emit=.8),0)
    box(0,Y-.35,2.3,3.9,.65,.55,mat('#2f9a6a','emit',emit=1.1),.03);box(0,Y-.70,2.42,3.7,.02,.10,wh,0);thai('เปิด 24 ชม.',0,Y-.72,2.70,.26,'#ffffff',2.6);lamp(0,Y-1.0,1.5,190,'#c8f0ff',(3.4,1.6),'AREA',look=(0,0,.4))
    # แมวใต้แผง หม้อไอน้ำ ลังโฟม
    k=grp();cm=mat('#d8904a','fabric',var=.3,scale=10);loft([(.0,0,0,.10,.15,0,1,0),(.14,0,-.01,.095,.12,0,1,0),(.25,0,-.06,.06,.07,0,1,0)],cm,24);ball(0,-.10,.31,.070,cm);[mesh([(q*.02,-.10,.365),(q*.065,-.10,.345),(q*.055,-.10,.42)],[(0,1,2)],cm) for q in(-1,1)];[ball(q*.026,-.163,.318,.010,mat('#e8f070','emit',emit=3*(0 if ph==.5 else 1)+.01)) for q in(-1,1)];tube([(0,.14,.04),(.12,.16,.04),(.17,.02+.03*math.sin(a2),.05+.03*math.sin(a2))],.018,cm);endgrp(k,(-.78,-2.5,0),-26,1.35)
    cyl(1.12,-2.7,0,.18,.30,mat('#7a8288','metal',rough=.3),seg=26);cyl(1.12,-2.7,.30,.19,.03,mat('#9aa2a8','metal',rough=.25),seg=26);[mist_card(1.12+.07*math.sin(a2+i*2),-2.75,.5+.55*((ph+i/3)%1),.35+.4*((ph+i/3)%1),.6,'#e8e0f0',.42*math.sin(math.pi*((ph+i/3)%1)),1.0,i) for i in range(3)]
    [box(-1.15+i*.05,-1.9+i*.5,0,.45,.42,.32,mat('#e8ecec','wall',var=.06),.03) for i in range(2)]
    drizzle(420,ph,(-2.8,2.8),(-4.5,8),4.6,3,.36);[mist_card((-1)**i*.8+.25*math.sin(a2+i),1+i*2.2,.5,4.5,1.6,'#90a8d8',.15,.7,i) for i in range(4)]
    lamp(0,-7,4.5,95,'#7a8cff',3,'AREA',look=(0,0,.8))
LAMPS=[('shop',(0,9.2,2.6)),('s1',(-3.1,-1.2,3.2)),('s2',(3.1,.9,3.2)),('s3',(-3.1,3.6,3.2)),('cat',(-.78,-2.6,.4)),('pot',(1.12,-2.7,.5))]
if __name__=='__main__':run2('u_alley',build,(0,0,640,384),LAMPS,thr=7,feather=4)
