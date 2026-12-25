# แผงขนมถ้วยฟูข้างอำเภอ: ซึ้งควันขาว ถ้วยฟูสามสีเรียงบนใบตอง ผ้าใบลาย โถน้ำกระเจี๊ยบ ถุงกระดาษ สมุดเล่มเล็ก ตลาดกลางวันข้างหลัง
from u_s40lib import *
CAM=(.05,-3.0,1.72);LOOK=(-.02,1.2,1.06)
def cup(x,y,z,c,s=1.0,k=0):
    m=mat(c,'fabric',rough=.75,var=.12,scale=14);cyl(x,y,z,.034*s,.035*s,mat('#f4f0e6','gloss',rough=.3,var=.04),seg=20,r2=.047*s);[ball(x+math.cos(a)*.017*s,y+math.sin(a)*.017*s,z+.046*s,.027*s,m,(1,1,.95)) for a in[q*math.pi/2+k for q in range(4)]]
def build(ph=0,day=True):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=25,sky=SKY,exposure=.05,seed=1603);r=random.Random(4);terrain(-22,22,-6,44,.5,lambda x,y:.03*fbm(x,y,.6,3),mat('#b09a70','concrete',var=.4,scale=.9));dayvalley(ph,9);raintree(-6.4,12,6.4,4.6,5,ph,0,.6);amph(7.6,15,ph,0,.9);wd=mat('#9a683e','wood',rough=.45,var=.34);w2=mat('#5e3e28','wood',rough=.5,var=.3);al=mat('#ccd2d0','metal',rough=.22,var=.22);lf=mat('#3f8a3a','gloss',rough=.45,var=.25,scale=6)
    # แผงไกล
    stall(-4.3,6.4,34,'#3f8f7a','#f4ead0',2.0,ph,1.05,3,1,0);stall(3.9,7.2,-30,'#d89a3a','#f4ead0',2.0,ph+.4,1.05,6,1,0);stall(.2,9.6,0,'#5a7ab0','#f4ead0',2.0,ph+.2,1.05,8,1,0)
    # แผงหน้า
    [tube([(p*1.95,q,0),(p*1.95,q,2.35)],.032,w2) for p in(-1,1) for q in(.05,1.55)];n=16
    for i in range(n):
        X=-2.15+(i+.5)*4.3/n;m=mat('#e0607a' if i%2 else '#fbf2e0','fabric',var=.1);ww=4.3/n;P=[(-.62,2.10),(-.2,2.27),(.5,2.42),(1.2,2.50),(1.75,2.46)];vs=[(X+q*ww/2,y,z+.012*math.sin(a2+i*.6+y)) for y,z in P for q in(-1,1)];mesh(vs,[(a*2,a*2+1,a*2+3,a*2+2) for a in range(4)],m);vs=[(X-ww/2,-.62,2.10),(X+ww/2,-.62,2.10),(X+ww/2,-.64,1.96),(X,-.645,1.90+.01*math.sin(a2+i)),(X-ww/2,-.64,1.96)];mesh(vs,[(0,1,2,3,4)],m)
    box(0,.55,.80,3.9,1.15,.055,wd,.014);box(0,.02,.10,3.86,.05,.70,mat('#4a9a8a','wood',rough=.5,var=.25),.01);[box(-1.6+i*.8,-.012,.16,.68,.02,.58,mat('#3f8678','wood',rough=.5,var=.25),.01) for i in range(5)];box(0,1.38,1.20,3.7,.24,.035,wd,.008);box(0,1.38,1.62,3.7,.24,.035,wd,.008)
    # ถาดถ้วยฟูบนใบตอง
    PK=('#f7a8b8','#fbf6ea','#a8d8a0','#f8d890')
    for t,(x,y,rz) in enumerate(((-.62,.36,-4),(.12,.36,2),(.86,.38,5))):
        k=grp();box(0,0,0,.66,.50,.022,mat('#b88a50','fabric',var=.35,scale=18),.01);mesh([(-.34,-.24,.026),(.34,-.26,.026),(.36,.25,.026),(-.33,.24,.026)],[(0,1,2,3)],lf)
        [cup(-.255+i*.102,-.17+j*.112,.028,PK[(t+(i+j)%2*(t==1)+(0 if t!=1 else 0))%4],1.0,i*.5+j) for i in range(6) for j in range(4)];endgrp(k,(x,y,.858),rz)
    # ซึ้งกับเตา
    x,y=-1.42,.62;cyl(x,y,.855,.27,.16,mat('#b8583a','concrete',var=.3),seg=34);[cyl(x,y,1.02+j*.155,.27,.145,al if j%2 else mat('#b8c0be','metal',rough=.28,var=.25),seg=44,bev=.006) for j in range(3)];loft([(1.485+z,x,y,R,R,0,1,0) for z,R in((0,.275),(.06,.25),(.12,.14),(.14,.02))],al,40);ball(x,y,1.65,.03,mat('#1a1c1e','gloss'));smoke(x+.05,y,1.58,8,ph,1.5,.22,.25,'#ffffff',.55,5,1.0)
    # โหลน้ำกระเจี๊ยบ แก้ว ถุงกระดาษ ผ้าขาวม้า สมุดเล่มเล็ก
    cyl(1.42,.50,.858,.135,.33,mat('#d8f0f0','glass'),seg=34);cyl(1.42,.50,.862,.125,.25,mat('#a81e38','gloss',rough=.08),seg=32);cyl(1.42,.50,1.188,.14,.035,mat('#e0607a','gloss'),seg=32);[cyl(1.68+.10*(i%2),.34+.12*i,.858,.036,.10,mat('#e8f4f0','glass'),seg=18) for i in range(3)]
    [box(1.05+.02*i,.86,.858+i*.012,.26,.20,.011,mat('#d8b888','fabric',var=.12),.002,rot=(0,0,i*3)) for i in range(6)];gbook(-.18,.80,.858,8,.8,c='#3a7a6a');cloth(-1.90,.02,1.30,.05,.52,mat('#c84a4a','fabric',var=.2),ph,.02,3,1)
    # ชั้นหลัง: โหลแป้ง น้ำตาล ถ้วยซ้อน กระจกบานเล็ก กระถาง
    for i in range(9):X=-1.55+i*.36;h=.22+.05*(i%3);cyl(X,1.36,1.237,.075,h,mat(('#fbf6ea','#f7a8b8','#d8a860','#a8d8a0','#f8e8c0')[i%5],'gloss',rough=.3,var=.08),seg=26);cyl(X,1.36,1.237+h,.078,.028,mat('#c8804a','wood',rough=.4),seg=24)
    [[cyl(-1.4+i*.30,1.36,1.657+j*.022,.052,.035,mat('#f4f0e6','gloss',rough=.3),seg=20,r2=.062) for j in range(6)] for i in range(5)];ring(.72,1.33,1.86,.15,.018,wd);cyl(.72,1.335,1.86,.145,.008,mat('#cfe4ec','metal',rough=.03,var=0),rot=(90,0,0),seg=36);plant(1.35,1.36,1.655,.9,4,'#4a7ab0');plant(1.72,1.36,1.237,.8,6,'#c86a4a')
    [lant(-1.2+i*1.2,-.05,1.90,.62,LC[i],.0+.35,.02*math.sin(a2+i),0,2.22,i%2) for i in range(3)];pchair(2.55,-.35,-150,'#3a8a8a');[ball(x,y,.0,.02,mat('#f0a8b8','fabric')) for x,y in[(r.uniform(-3,3),r.uniform(-1.6,-.2)) for _ in range(10)]]
    sunl(-6.5,-5.0,10.5,7.2,(0,1.5,.6));lamp(.3,-3.0,2.6,60,'#fff2dc',2.0,'AREA',look=(0,1,1.0))
LAMPS=[('pot',(-1.42,.62,1.62)),('t1',(-.62,.36,.92)),('t2',(.12,.36,.92)),('t3',(.86,.38,.92)),('jar',(1.42,.5,1.05)),('mir',(.72,1.33,1.86)),('back',(0,9.6,1.5)),('l2',(0,-.05,1.9))]
if __name__=='__main__':run2('u_cstall',build,(0,0,640,384),LAMPS,thr=6,feather=4)
