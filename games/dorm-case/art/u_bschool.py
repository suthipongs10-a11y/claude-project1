# ห้องเรียนไม้ห้องเดียวบนดอย: กระดานดำที่ลบแล้วเหลือฝุ่นชอล์ก โต๊ะนักเรียนตัวเล็กเรียงแถว ลูกโลก ภาพวาดเด็ก กระถางต้นกล้า หน้าต่างบานกระทุ้งเห็นหุบเขา โคมสองดวง
from u_s39lib import *
CAM=(-.25,-3.7,1.60);LOOK=(.10,2.4,1.12)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=23,sky=('#181c48','#5a5080',.9),exposure=1.25,seed=1504);r=random.Random(12);wc=('#a07c54','#8e6c48','#b08a60');wd=mat('#8a6240','wood',rough=.42,var=.36);w2=mat('#5e402c','wood',rough=.48,var=.34);X=3.3;Y=3.2
    planks(-X,X,-4.5,Y,('#8a6442','#7a5638','#9a7450'),.20,rough=.32,seed=4);pw=mat('#8aa88a','wood',rough=.55,var=.30);cw=mat('#e0d4b4','wood',rough=.55,var=.22)
    [box(-X+.11+i*.22,Y,0,.212,.05,1.0,pw,.004) for i in range(30)];[box(-X+.11+i*.22,Y,1.0,.212,.05,2.4,cw,.004) for i in range(30)];box(0,Y-.04,.98,2*X,.05,.07,w2,.01)
    for q in(-1,1):
        x=q*X
        for i in range(36):
            y=Y-.11-i*.22;hole=.2<y<1.9
            box(x,y,0,.05,.212,1.0,pw,.004)
            if hole:box(x,y,2.25,.05,.212,1.1,cw,.004)
            else:box(x,y,1.0,.05,.212,2.4,cw,.004)
        [box(x-q*.03,y,.98,.08,.07,1.30,w2,.01) for y in(.16,1.05,1.94)];[box(x-q*.03,1.05,z,.08,1.84,.07,w2,.01) for z in(.96,2.24)];k=grp();box(0,0,0,.03,1.72,1.2,mat('#6a8a78','wood',var=.3),.006);e=endgrp(k,(x+q*.05,1.05,2.26));e.rotation_euler[1]=math.radians(q*-122)
    [mesh([(q*3.5,-4.5,3.05),(q*3.5,3.4,3.05),(0,3.4,4.2),(0,-4.5,4.2)],[(0,1,2,3)],mat('#7a5a3e','wood',var=.42,scale=7)) for q in(-1,1)];[box(0,y,3.05,2*X,.13,.16,w2,.012) for y in(-1.2,1.0,3.05)];[box(0,y,3.2,.10,.10,.95,w2,.01) for y in(-1.2,1.0,3.05)]
    # กระดานดำ ลบแล้วเป็นปื้นชอล์ก รางชอล์ก แปรงลบ
    bd=mat('#24443a','wall',rough=.75,var=.26,scale=2);box(.05,Y-.07,1.12,2.75,.04,1.28,wd,.012);box(.05,Y-.095,1.18,2.60,.02,1.16,bd,.002)
    for i in range(16):x=-.9+r.uniform(0,1.95);z=1.35+r.uniform(0,.8);mist_card(x,Y-.115-i*.0006,z,.75,.20,'#d8e4d8',.16+.05*r.random(),.20,seed=i,scale=1.4)
    box(.05,Y-.14,1.10,2.75,.09,.03,wd,.006);[tube([(-.8+i*.20,Y-.15,1.14),(-.72+i*.20,Y-.145,1.14)],.009,mat(('#f4f0e4','#e8867a','#f0d070','#f4f0e4','#8ab8d8')[i%5],'wall',var=.03)) for i in range(6)];box(.95,Y-.15,1.13,.16,.06,.05,mat('#5a3a2a','wood',var=.3),.01)
    # ภาพวาดเด็กเรียงหนีบเชือก
    tube(sag((-3.1,Y-.06,2.42),(-1.55,Y-.06,2.46),.06,12),.005,w2);C_=('#e87a5a','#6ab0c8','#f0c04a','#8ac07a')
    for i in range(4):x=-2.92+i*.40;sw=.8*math.sin(a2+i);box(x,Y-.075,2.02,.32,.006,.34,mat('#f6f0de','fabric',var=.04),0,rot=(0,sw,0));ball(x+(.07 if i%2 else -.07),Y-.085,2.28,.032,mat(C_[(i+2)%4],'fabric',var=.1),(1,.1,1));mesh([(x-.13,Y-.084,2.07),(x+.13,Y-.084,2.07),(x+.04,Y-.084,2.21),(x-.06,Y-.084,2.17)],[(0,1,2,3)],mat(C_[i],'fabric',var=.15))
    # โต๊ะครู ลูกโลก กองสมุด แจกันดอกหญ้า ชอล์กแดง
    tx,ty=1.95,2.05;box(tx,ty,.72,1.15,.60,.045,wd,.012);box(tx,ty-.26,.18,1.05,.03,.54,w2,.008);[box(tx+p*.52,ty+q*.25,0,.06,.06,.72,w2,.008) for p in(-1,1) for q in(-1,1)];k=grp();cyl(0,0,0,.09,.02,w2,seg=24);tube([(0,.0,.02),(0,.0,.07)],.012,w2);ball(0,0,.215,.135,mat('#4a8ab0','gloss',rough=.3,var=.15));[ball(.09*math.cos(a+a2*0),-.06-.03*math.sin(a*2),.22+.07*math.sin(a*3),.055,mat('#8ab070','fabric',var=.3),(1.2,.9,.8)) for a in(.4,1.6,2.8)];ring(0,0,.215,.155,.007,mat(GO,'metal',rough=.3),rot=(90,0,20));endgrp(k,(tx+.34,ty+.05,.765));gstack(tx-.36,ty+.06,.765,5,3,.75);cyl(tx+.02,ty+.12,.765,.045,.13,mat('#c8dce0','glass',rough=.1),seg=20);[tube([(tx+.02,ty+.12,.78),(tx+.02+.06*math.sin(i*2.1)+.01*math.sin(a2+i),ty+.12+.04*math.cos(i*2.1),1.02+.05*(i%3))],.005,mat('#6a8a4a','fabric')) for i in range(7)];[ball(tx+.02+.06*math.sin(i*2.1)+.01*math.sin(a2+i),ty+.12+.04*math.cos(i*2.1),1.03+.05*(i%3),.022,mat(('#fff0d0','#ffd070','#f0a0b0')[i%3],'fabric',var=.1)) for i in range(7)];oillamp(tx-.05,ty-.12,.765,ph,2,1.25,30)
    # โต๊ะนักเรียนสามแถว
    for j,y in enumerate((-1.05,.05,1.15)):
        for i,x in enumerate((-2.15,-.95,.25,1.45 if j<2 else 9)):
            if x>8:continue
            c=('#a87a4c','#98703f','#b48858')[(i+j)%3];m=mat(c,'wood',rough=.4,var=.36);rz=r.uniform(-5,5);k=grp();box(0,0,.52,.78,.40,.030,m,.010);box(0,.02,.40,.70,.34,.02,w2,.005);[box(p*.34,q*.16,0,.04,.04,.52,w2,.006) for p in(-1,1) for q in(-1,1)];box(0,-.52,.30,.72,.24,.028,m,.008);[box(p*.30,-.52,0,.04,.20,.30,w2,.006) for p in(-1,1)]
            if (i+j)%3==0:gbook(-.12,.02,.55,8,.55,op=1) if j else gstack(-.18,.03,.55,2,i,.5)
            if (i*2+j)%3==1:cyl(.24,.06,.55,.032,.075,mat(C_[(i+j)%4],'gloss',rough=.4),seg=16);[tube([(.24+.01*q,.06,.58),(.24+.03*q,.06,.70)],.006,mat(('#f0c04a','#d85a4a','#4a8ab0')[q+1],'gloss')) for q in(-1,0,1)]
            endgrp(k,(x,y,0),rz)
    [(cyl(-3.05,-.9+i*.34,.98,.07,.11,mat('#b8683e','concrete',var=.3),seg=20,r2=.09),[tube([(-3.05,-.9+i*.34,1.08),(-3.05+.05*math.cos(q),-.9+i*.34+.05*math.sin(q)+.01*math.sin(a2+i),1.24)],.010,mat('#6a9a4a','fabric',var=.2)) for q in range(0,7,2)]) for i in range(0)]
    lant(-1.35,.55,2.45,1.2,'#ff9a34',1.6*(1+.05*math.sin(a2*2)),.05*math.sin(a2),82,3.1);lant(1.25,-.05,2.52,1.05,LC[2],1.6*(1+.05*math.sin(a2*2+2)),.05*math.sin(a2+2),62,3.1)
    k=grp();moonvalley(0,5,mist=0,cols=('#54507e','#363462','#201e46'));e=endgrp(k,(-22,12,0),62);[mist_card(q*(7+i),2+i*2,.2,6,1.4,'#b8a8d0',.4,.6,seed=i,scale=.4,side=True) for q in(-1,1) for i in range(2)];moon(-24,17,8.5,1.3,3.4);[ball(q*(8+i),1.0+i*1.2,.9+.2*i,.05,mat('#ffc070','emit',emit=3)) for q in(-1,1) for i in range(4)];G=bush(1.4,1.1,1700,.15,8,('#2a4632','#365a3c','#1e342a'),9);[inst(G,x,y,.4,s,x) for x,y,s in((-6.5,4.6,1.1),(6.2,3.8,1.2),(7.5,.2,1.0))]
    motes(ph,34,-2.4,2.4,-1,2.6,.8,2.6,'#ffe0b0',1.1);lamp(-4.4,1.0,2.4,34,'#8a98f0',1.0,'AREA',look=(0,.6,.4));lamp(0,-3.4,2.6,24,'#d0b8b8',1.4,'AREA',look=(0,1.4,.8))
LAMPS=[('l1',(-1.35,.55,2.45)),('l2',(1.25,-.05,2.52)),('oil',(1.9,1.93,.98)),('board',(.05,3.1,1.75)),('win',(-3.3,1.05,1.6)),('winr',(3.3,1.05,1.6)),('pic',(-2.3,3.1,2.2))]
if __name__=='__main__':run2('u_bschool',build,(0,0,640,384),LAMPS,thr=6,feather=4)
