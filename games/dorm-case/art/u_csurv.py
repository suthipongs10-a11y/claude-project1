# ร่มไผ่ข้างอำเภอ: กระบะช่างรังวัด ท้ายรถเรียงของตามความยาวเป๊ะ ไม้หลักหัวแดง เชือกขดเท่ากัน กล้องรังวัดบนขาตั้ง โต๊ะพับกับแผนที่ม้วน กอไผ่ แดดลอดใบ
from u_s40lib import *
CAM=(.25,-3.7,1.86);LOOK=(.12,2.4,1.02)
def bamboo(x,y,n,ph,seed,h=5.4,lean=.9):
    r=random.Random(seed);cs=('#6a8a3a','#7a9a42','#88a850','#5c7a34');sw=.05*math.sin(math.tau*ph+seed)
    for i in range(n):
        a=r.uniform(0,math.tau);d=r.uniform(.05,.55);bx,by=x+math.cos(a)*d,y+math.sin(a)*d;H=h*r.uniform(.75,1.05);lx=math.cos(a)*lean*r.uniform(.4,1.1);ly=math.sin(a)*lean*.6;m=mat(cs[i%4],'gloss',rough=.4,var=.2,scale=3);P=[(bx+lx*t**2.4+sw*t*t,by+ly*t**2.4,H*t-.55*t**4) for t in[j/12 for j in range(13)]];tube(P,.036,m);[ring(p[0],p[1],p[2],.038,.006,mat('#c8c890','gloss',rough=.5),rot=(0,0,0)) for p in P[1:9:2]]
        if i%2==0:leaves(P[-1][0],P[-1][1],P[-1][2]-.15,.75,.40,260,.12,('#6a9a3a','#86b04c','#4f7a2e'),seed*9+i)
def build(ph=0,day=True):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=25,sky=SKY,exposure=.12,seed=1605);r=random.Random(5);gz=lambda x,y:.03*fbm(x,y,.6,3);terrain(-24,24,-7,44,.45,gz,mat('#a8925e','concrete',var=.42,scale=.9));dayvalley(ph,8);amph(-6.6,16,ph,0,.9);wd=mat('#9a6a3e','wood',rough=.45,var=.34);w2=mat('#5e3e28','wood',rough=.5,var=.3);rd=mat('#d83a2a','gloss',rough=.4);yl=mat('#f0b82a','gloss',rough=.4,var=.06);st=mat('#b8c0c0','metal',rough=.28,var=.2)
    bamboo(-3.6,3.6,15,ph,2);bamboo(3.7,4.4,15,ph+.2,3);bamboo(.6,6.6,10,ph+.4,4,5.8);grass(900,(-12,12),(-2.5,16),gz,('#6a9a42','#86b050','#548038'),h=(.08,.24),seed=8,keep=lambda x,y:not(-2.4<x<2.6 and y<3.4))
    lf=[mat(c,'fabric',var=.2) for c in('#c8b45a','#a89a48','#d8c878')];[box(x,y,gz(x,y)+.008,.10,.018,.003,lf[i%3],0,rot=(0,0,r.uniform(0,180))) for i,(x,y) in enumerate([(r.uniform(-4.5,4.5),r.uniform(-2.5,4)) for _ in range(120)])]
    # กระบะหันท้ายหาเรา ฝาท้ายเปิด
    k=grp();bd=mat('#e8e4d4','gloss',rough=.3,var=.14);dk=mat('#1a1c1e','gloss',rough=.55);gl=mat('#4a6a78','gloss',rough=.06)
    box(0,.0,.52,1.72,2.05,.06,mat('#8a9290','metal',rough=.4,var=.3),.01);[box(q*.86,0,.52,.07,2.05,.50,bd,.02) for q in(-1,1)];box(0,1.02,.52,1.72,.06,.52,bd,.01);box(0,-1.26,.50,1.66,.50,.05,bd,.02);[tube([(q*.80,-1.02,.92),(q*.80,-1.44,.55)],.008,st) for q in(-1,1)]
    loft([(z,0,y,w,d,.10,5,0) for z,y,w,d in((.40,1.95,.87,.92),(.95,1.95,.87,.92),(1.02,1.95,.85,.90),(1.52,2.05,.72,.66),(1.60,2.05,.66,.58))],bd,44);box(0,1.045,1.07,1.18,.035,.46,gl,.02,rot=(-33,0,0));[cyl(q*.80,y,.33,.33,.20,dk,rot=(0,90,0),seg=40,bev=.03) for q in(-.93,.72) for y in(-.35,2.35)];[box(q*.80,-1.05,.62,.10,.05,.24,mat('#d8301e','gloss',rough=.2,emit=.2),.01) for q in(-1,1)];box(0,-1.06,.34,1.7,.10,.12,dk,.02);box(0,-1.045,.60,.34,.012,.12,mat('#f0ead8','gloss'),.004)
    # ของเรียงตามความยาวเป๊ะ
    for i in range(9):x=-.70+i*.095;L=1.9-i*.16;cyl(x,.92-L,.62,.024,L-.10,wd,rot=(-90,0,0),seg=14);cyl(x,.92-L,.62,.025,.10,rd,rot=(-90,0,0),seg=14)
    for i in range(3):[ring(.30+.0*i,.70-i*.42,.60+j*.020,.165,.010,mat(('#f0e4c0','#e8904a','#5a9ac0')[i],'fabric',var=.15),rot=(0,0,0)) for j in range(4)]
    [box(.62,.78-i*.20,.58,.24-.022*i,.14,.10,mat(('#3a7a6a','#c86a3a','#e0b040','#5a7ab0','#a84a5a','#6a8a4a')[i],'gloss',rough=.35),.012) for i in range(6)];[cyl(-.52+i*.17,-1.30,.57,.022-.0015*i,.12-.012*i,yl,seg=16) for i in range(7)]
    endgrp(k,(-.62,1.35,0),6)
    # กล้องรังวัดบนขาตั้ง ลูกดิ่ง
    k=grp();[tube([(0,0,1.18),(.40*math.cos(a),.40*math.sin(a),0)],.020,yl) for a in(.6,2.7,4.7)];cyl(0,0,1.16,.09,.04,st,seg=26);box(0,0,1.20,.15,.12,.05,mat('#3a5a6a','gloss',rough=.3),.01);[box(q*.075,0,1.25,.03,.10,.18,yl,.01) for q in(-1,1)];cyl(0,.13,1.36,.045,.27,mat('#2a4a5a','gloss',rough=.25),rot=(90,0,0),seg=26,bev=.008);cyl(0,-.142,1.36,.038,.01,mat('#8ac8e0','gloss',rough=.03),rot=(90,0,0),seg=24);sw=.02*math.sin(a2);tube([(0,0,1.15),(sw,0,.42)],.003,mat('#e8e0cc','fabric'));cyl(sw,0,.32,.002,.10,mat('#d8a84a','metal',rough=.2),r2=.03,seg=18);endgrp(k,(1.75,.55,0),-24)
    # โต๊ะพับ แผนที่ ม้วนแบบ ไม้ฉาก กระติก เก้าอี้พับ
    k=grp();box(0,0,.70,1.25,.62,.035,mat('#c8d0c8','metal',rough=.35,var=.15),.01);[tube([(p*.55,q*.26,.70),(p*.55,-q*.26,0)],.014,st) for p in(-1,1) for q in(-1,1)];box(-.08,-.02,.737,.80,.50,.003,mat('#f4eedc','fabric',var=.05),0,rot=(0,0,3));[tube([(-.42+i*.17,-.24,.742),(-.36+i*.16,.21,.742)],.0022,mat(('#5a8ac0','#c84a3a')[i%2],'gloss')) for i in range(5)];[cyl(.46,-.24+i*.09,.765,.026,.40,mat('#efe6cc','fabric',var=.06),rot=(0,-90,0),seg=16) for i in range(0)];[(cyl(.50,-.20+i*.10,.77,.030,.001,wd),tube([(.36,-.20+i*.10,.768),(.62,-.18+i*.10,.768)],.028,mat(('#f0e8d0','#dce8ec','#f0e0c0')[i],'fabric',var=.05))) for i in range(3)];mesh([(-.40,.02,.745),(-.12,.05,.745),(-.38,.24,.745)],[(0,1,2)],mat('#f0c040','glass',rough=.1));cyl(-.52,.20,.735,.055,.20,mat('#4a8a6a','gloss',rough=.35),seg=24,bev=.01);endgrp(k,(2.75,1.75,0),-14)
    pchair(3.55,.85,150,'#5a7ab0');[(cyl(x,y,0,.018,.62,wd,seg=12),cyl(x,y,.50,.020,.12,rd,seg=12)) for x,y in((-2.75,-.6),(-2.75,1.0),(-2.75,2.6))];tube([(-2.75,-.6,.55),(-2.75,1.0,.55+.01*math.sin(a2)),(-2.75,2.6,.55)],.005,mat('#f8f0d8','fabric'))
    for i in range(8):t=(ph+i/8)%1;box(-3+i*.85+.3*math.sin(math.tau*t+i),.2+(i%3)*.6,3.6*(1-t)+.03,.11,.02,.003,lf[i%3],0,rot=(50*math.sin(t*9+i),40*math.cos(t*7+i),i*50+t*220))
    sunl(5.8,-5.0,12.0,7.0,(0,2,0));ray((1.2,2.2,4.6),(2.1,2.2,4.6),(-1.6,.3,-4.6),3,'#fff4c8',1.0,.06,ph,(1.2,0,0));lamp(-.4,-4.6,3.4,110,'#fff2dc',3.0,'AREA',look=(0,2,1.0))
LAMPS=[('bed',(-.62,1.2,.9)),('cam',(1.75,.55,1.36)),('table',(2.75,1.75,.8)),('b1',(-3.6,3.6,3)),('b2',(3.7,4.4,3)),('hall',(-6.6,16,3)),('bob',(1.75,.55,.38))]
if __name__=='__main__':run2('u_csurv',build,(0,0,640,384),LAMPS,thr=6,feather=4)
