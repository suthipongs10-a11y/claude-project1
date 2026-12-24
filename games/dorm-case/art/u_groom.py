# ห้องโอ๊ต ชั้นสาม: ห้องเล็ก มือถือสามเครื่องเสียบชาร์จบนโต๊ะ จอกราฟเขียว จอแชต พัดลมใบเบี้ยว เตียงยับ หน้าต่างเห็นไฟแถวข้างล่าง กล่องพัสดุเปล่า
from u_s28lib import *
from u_s25lib import fan as _fan
CAM=(-.02,-.95,1.52);LOOK=(-.02,1.4,1.02)
def _graph(ph):
    def f(d,w,h):
        d.rectangle((0,0,w,h),fill=(4,26,20));[d.line((0,y,w,y),fill=(20,60,50)) for y in range(20,h,22)];r=random.Random(4);P=[];y=h*.80
        for i in range(10):P.append((4+i*(w-8)/9,y));y-=r.uniform(-4,h*.12)
        s=max(2,int(3+ph*7));d.line(P[:s+1],fill=(90,255,150),width=7);x,y=P[min(s,9)];d.ellipse((x-5,y-5,x+5,y+5),fill=(220,255,230));[d.rectangle((6,8+i*9,6+30-i*8,12+i*9),fill=(120,220,170)) for i in range(2)]
    return f
def _chat(ph):
    def f(d,w,h):
        d.rectangle((0,0,w,h),fill=(24,30,44));d.rectangle((0,0,w,16),fill=(50,66,96))
        for i in range(8):L=34-(i%3)*5;d.rounded_rectangle((5,22+i*15,5+L,22+i*15+10),4,fill=(214,222,236)) if i%3<2 else d.rounded_rectangle((w-5-L,22+i*15,w-5,22+i*15+10),4,fill=(120,214,150))
        if int(ph*8)%4<2:[d.ellipse((8+j*8,h-10,12+j*8,h-6),fill=(200,210,230)) for j in range(3)]
    return f
def _lock(ph):
    def f(d,w,h):d.rectangle((0,0,w,h),fill=(40,28,70));d.ellipse((w*.2,h*.45,w*.8,h*.73),fill=(90,60,130));d.rectangle((w*.22,24,w*.78,38),fill=(235,230,250));d.rectangle((w*.34,44,w*.66,49),fill=(200,190,230))
    return f
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=26,sky=('#1a2450','#5a4a78',.8),exposure=1.65,seed=805);r=random.Random(5);X=1.85
    wl=mat('#6a7a8a','wall',var=.2);wd=mat('#8a6a48','wood',rough=.4,var=.3);w2=mat('#5a4230','wood',rough=.45,var=.3);dk=mat('#16181c','gloss',rough=.35);wh=mat('#e8e4da','gloss',rough=.35,var=.06)
    planks(-X,X,-3,2.3,('#6b5442','#5c4738','#75604c'),.16,rough=.35);wall(2.2,-X,X,0,2.6,wl,holes=[(-1.25,1.15,-.10,2.15)]);[box(q*(X+.05),-.4,0,.1,5.4,2.6,mat('#5e6c7c','wall',var=.2),0) for q in(-1,1)];box(0,-.4,2.58,4,5.4,.06,mat('#4a5562','wall'),0)
    frame(-.675,2.14,1.15,1.15,1.0,wh,.05,2,1,.10);box(-.675,9,-3,16,.2,4.4,mat('#1a2238','concrete',var=.2),0);[box(-.675+r.uniform(-4,4),8.85,-.6+r.uniform(0,1.6),.35,.05,.45,mat('#ffc573','emit',emit=1.6),0) for i in range(16)];[ball(-2.6+i*.55,6.5,1.18+.12*math.sin(i*1.7),.05,mat(('#ffcf80','#ff9a6a','#ffe8b0')[i%3],'emit',emit=5)) for i in range(9)];[ball(r.uniform(-3,2),8.6,r.uniform(1.8,3.0),.016,mat('#e8eeff','emit',emit=3)) for i in range(14)]
    cl=mat('#4a5a8a','fabric',var=.2);curtain(-1.40,-1.12,2.05,1.0,2.28,cl,4,ph,.04,2);curtain(-.24,.0,2.05,1.0,2.28,cl,4,ph+.4,.04,4)
    # โต๊ะ มือถือสามเครื่อง คีย์บอร์ด ใบสมัคร แก้วบะหมี่
    T=.74;box(.38,1.45,T-.04,1.75,.68,.04,wd,.01);[box(.38+q*.82,1.45,0,.05,.60,T-.04,w2,.006) for q in(-1,1)];box(.38,1.74,T,1.70,.10,.10,w2,.006)
    for x,n,f,rz,c in((-.18,'gl%d'%int(ph*8),_graph(ph),12,'#7affb0'),(.36,'ch%d'%(int(ph*8)%4<2),_chat(ph),0,'#b8d0ff'),(.88,'lk',_lock(ph),-12,'#c0a8ff')):
        k=grp();box(0,.02,0,.13,.10,.02,dk,.006);b=grp();box(0,0,0,.118,.012,.225,dk,.010);art(n,72,144,f,0,-.0075,.1125,.104,.208,emit=2.6);e=endgrp(b,(0,.0,.015));e.rotation_euler[0]=math.radians(-13);endgrp(k,(x,1.50,T),rz*.4,1.3);lamp(x,1.28,T+.18,1.5,c,.10);tube(sag((x,1.53,T+.02),(x+.12,1.70,T+.012),.0,8),.0045,wh);tube([(x+.12,1.70,T+.012),(.70+.05*x,1.78,T+.10),(.80+.05*x,2.15,.95)],.0045,wh)
    box(.82,2.17,.88,.26,.03,.10,wh,.006);ball(.72,2.15,.95,.006,mat('#ff5a3a','emit',emit=8));k=grp();box(0,0,0,.42,.15,.018,mat('#2a2e36','gloss',rough=.4),.006);[box(-.18+i*.030,-.05+j*.033,.018,.025,.026,.008,mat('#4a505a' if (i+j)%7 else '#c86a4a','gloss',rough=.5),.003) for i in range(13) for j in range(4)];endgrp(k,(.36,1.26,T),-4);box(.60,1.27,T+.001,.20,.28,.002,mat('#f2ead6','fabric',var=.05),0,rot=(0,0,-16));[box(.70+.003*q,1.215+.024*q,T+.0035,.06,.003,.001,mat('#8a7a66','wall',var=0),0,rot=(0,0,-16)) for q in range(4)]
    k=grp();cyl(0,0,0,.040,.10,mat('#e8e0d0','gloss',rough=.4),r2=.058,seg=30);cyl(0,0,.035,.0465,.035,mat('#c8402a','gloss'),r2=.0525,seg=30);tube([(-.03,0,.09),(.07,.03,.19)],.004,wd);tube([(-.02,.01,.09),(.08,.01,.19)],.004,wd);endgrp(k,(1.10,1.30,T),0)
    # เก้าอี้เบี่ยงออก เตียงขวา กล่องพัสดุเปล่า รองเท้า พัดลมใบเบี้ยว
    pchair(-.52,.72,150,'#4a6a8a');box(1.50,.55,.0,.95,2.0,.30,w2,.01);box(1.50,.55,.30,.92,1.95,.16,mat('#c8ccd8','fabric',var=.08),.05);loft([(.46,1.42,.35,.38,.85,.06,7,2),(.55,1.45,.30,.33,.72,.08,7,3),(.60,1.50,.25,.20,.45,.06,7,4)],mat('#3a4a7a','fabric',var=.2,scale=5),36);ball(1.50,1.32,.52,.20,mat('#e0e4ee','fabric',var=.06),(1.4,.8,.45))
    for x,y,z,rz in((-1.42,1.72,0,8),(-1.40,1.70,.20,-6),(-1.46,1.74,.40,14)):box(x,y,z,.44,.32,.19,mat('#b88a58','fabric',var=.14,scale=9),.006,rot=(0,0,rz));box(x,y,z+.191,.05,.32,.001,mat('#d8b888','gloss',rough=.3),0,rot=(0,0,rz))
    [box(-.95+q*.12,.30,0,.09,.26,.05,mat('#e0e4ea','gloss',rough=.4),.03,rot=(0,0,q*12)) for q in(0,1)]
    k=grp();cyl(0,0,0,.17,.03,wh,seg=36);cyl(0,0,.03,.014,.92,mat('#c8ccd0','metal',rough=.3),seg=14);h=grp();cyl(0,.05,0,.055,.10,wh,rot=(90,0,0),seg=24);[ring(0,-.07,0,R,.003,mat('#d0d8dc','metal')) for R in(.07,.14,.205)];[tube([(0,-.10,0),(.20*math.cos(q*math.tau/10),-.07,.20*math.sin(q*math.tau/10))],.0022,mat('#d0d8dc','metal')) for q in range(10)]
    for q in range(3):
        a=a2*2+q*math.tau/3;tl=.05 if q==0 else 0;P=[(.03*math.cos(a-.5),-.045,.03*math.sin(a-.5)),(.18*math.cos(a-.35),-.05-tl,.18*math.sin(a-.35)),(.19*math.cos(a+.25),-.03-tl,.19*math.sin(a+.25)),(.03*math.cos(a+.5),-.04,.03*math.sin(a+.5))];mesh(P,[(0,1,2,3)],mat('#5aa0c8','gloss',rough=.3,var=0))
    endgrp(h,(0,-.02,1.02),0);endgrp(k,(-1.18,1.05,0),24)
    box(1.10,2.185,1.55,.40,.008,.55,mat('#2a3a5a','fabric',var=.1),0);thai('สู้',1.10,2.175,1.85,.20,'#ffd86a',.15);[box(.58,2.18,1.72+q*.11,.09,.004,.09,mat(('#f0d870','#f0a0a0','#a0e0c0')[q],'fabric'),0,rot=(0,(-4,5,-2)[q],0)) for q in range(3)]
    ball(.05,1.0,2.52,.05,mat('#fff0d0','emit',emit=0.01)) if 0 else None;lamp(-.7,1.8,1.7,10,'#7a94e8',.9,'AREA',look=(.3,.6,.6));lamp(1.3,-1.2,2.2,20,'#ffc090',1.0,'AREA',look=(.2,1.3,.8));lamp(-1.3,-1.1,2.1,18,'#8aa4e8',1.0,'AREA',look=(0,1.4,.9));motes(ph,12,-.9,.9,.7,1.6,1.0,1.9)
LAMPS=[('p1',(-.18,1.48,.88)),('p2',(.36,1.48,.88)),('p3',(.88,1.48,.88)),('plug',(.72,2.15,.95)),('win',(-.67,2.1,1.65)),('fan',(-1.18,1.0,1.02))]
if __name__=='__main__':run2('u_groom',build,(0,0,640,384),LAMPS,thr=6,feather=4)
