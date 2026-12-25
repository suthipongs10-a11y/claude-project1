# ใต้ต้นจามจุรีหน้าอำเภอ: ร่มไม้แผ่กว้าง ม้านั่งไม้ สุ่มไก่ ตะกร้า ไก่เดินคุ้ย เก้าอี้พับ ที่ว่าการไม้สองชั้นอยู่กลางแดดข้างหลัง
from u_s40lib import *
CAM=(-.15,-5.6,1.62);LOOK=(.10,3,1.72)
def build(ph=0,day=True):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=24,sky=SKY,exposure=.05,seed=1602);r=random.Random(9);gz=lambda x,y:.0+.05*fbm(x,y,.5,3);terrain(-26,26,-8,46,.45,gz,mat('#a8905e','concrete',var=.42,scale=.9));dayvalley(ph,6);amph(3.9,14.5,ph,0);wd=mat('#8a5c38','wood',rough=.5,var=.34);w2=mat('#5e3e28','wood',rough=.5,var=.3)
    raintree(-1.55,2.5,6.0,5.2,2,ph,0,1.15);grass(1500,(-14,14),(-3.6,16),gz,('#6a9a42','#86b050','#548038'),h=(.06,.20),seed=5,keep=lambda x,y:abs(x+1.55)>.9 and not(1.4<x<4.6 and y>2.0) and fbm(x,y,.35,9)>-.10)
    [box(3.0+.25*math.sin(i*1.3),2.4+i*.95,.0,1.7+.1*(i%2),.72,.05,mat(('#c0b498','#b0a488','#ccc0a4')[i%3],'concrete',var=.35),.02) for i in range(9)]
    # ม้านั่งยาวโค้งรอบโคน
    for x,y,rz in((-3.35,1.35,24),(.55,1.35,-22)):
        k=grp();[box(0,q*.13,.42,1.7,.11,.04,wd,.008) for q in(-1,0,1)];[box(p*.66,0,0,.08,.36,.42,w2,.01) for p in(-1,1)];endgrp(k,(x,y,0),rz)
    # ข้าวของตาปลั่ง: สุ่มไก่ ตะกร้าสาน กระติกน้ำ ผ้าขาวม้า หมวกสาน
    coop_(1.75,-.35,.50,.58,1.0,1);hen(1.72,-.30,30,'#c88a4a',ph,1);hen(-.55,-.95,-60,'#e8dcc4',ph+.3,2);hen(-1.35,-.40,120,'#8a4a2c',ph+.6,3);hen(.35,-1.75,20,'#d8a058',ph+.15,4)
    k=grp();loft([(z,0,0,R,R,.02,20,0) for z,R in((0,.17),(.10,.23),(.24,.27),(.27,.275))],mat('#b88a4a','fabric',var=.4,scale=20),40);tube([(-.26,0,.26),(-.16,0,.50),(0,0,.57),(.16,0,.50),(.26,0,.26)],.014,mat('#8a6434','fabric',var=.3));cloth(.05,-.02,.30,.34,.16,mat('#4a7ab0','fabric',var=.15),ph,.02,3,2);endgrp(k,(.58,1.28,.46),20)
    cyl(-3.0,1.25,.46,.10,.26,mat('#3a8a7a','gloss',rough=.35),seg=26,bev=.01);cyl(-3.0,1.25,.72,.07,.05,mat('#f0e8d8','gloss'),seg=22);k=grp();cyl(0,0,0,.24,.012,mat('#d8b468','fabric',var=.35,scale=22),seg=34);loft([(z,0,0,R,R,0,1,0) for z,R in((.01,.13),(.09,.12),(.13,.08),(.14,.02))],mat('#d8b468','fabric',var=.35,scale=22),30);ring(0,0,.03,.128,.012,mat('#a83a2a','fabric'),rot=(0,0,0));endgrp(k,(-3.75,1.15,.46),0)
    bicycle(-4.4,4.4,'#3a7a8a',1);[pchair(4.15+i*.85,1.9+.15*i,-24+i*9,c) for i,c in enumerate(('#c84a3a','#3a8a8a'))]
    # ดอกจามจุรีร่วงกับใบไม้ปลิว
    pk=[mat(c,'fabric',var=.1) for c in('#f0a8b8','#f8d0d4','#d8b050')];[ball(x,y,gz(x,y)+.02,.022,pk[i%3],(1.3,1.3,.5)) for i,(x,y) in enumerate([(r.uniform(-5.5,3.5),r.uniform(-2.6,5)) for _ in range(90)])]
    for i in range(9):t=(ph+i/9)%1;x=-3.6+i*.8+.35*math.sin(math.tau*t+i);box(x,-.6+(i%4)*.7,4.2*(1-t)+.05,.06,.035,.003,pk[2] if i%2 else pk[0],0,rot=(40*math.sin(t*9+i),30,i*40+t*200))
    dog(-.2,-.05,ph) if 0 else None
    sunl(7.5,-5.5,12.5,7.5,(0,3,0));lamp(-1,-5,4.5,130,'#fff2dc',3.2,'AREA',look=(-.6,2,1.2))
LAMPS=[('trunk',(-1.55,2.5,1.6)),('hall',(3.9,14.5,3.4)),('hen',(-.55,-.95,.25)),('coop',(1.75,-.35,.4)),('crown',(-1.5,2.5,5.6)),('bench',(.55,1.35,.6)),('path',(3.0,6,.2))]
if __name__=='__main__':run2('u_ctree',build,(0,0,640,384),LAMPS,thr=6,feather=4)
