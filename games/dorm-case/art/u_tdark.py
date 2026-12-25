# ตู้เสบียงตอนไฟดับในอุโมงค์: โต๊ะผ้าขาวใกล้กล้อง โซ่เปล่าพาดอยู่ ถ้วยชา โคมดับแกว่ง แสงฟ้าจากผนังอุโมงค์กวาดผ่านหน้าต่าง เตาในครัวไกล ๆ ยังมีไฟ
from u_s30lib import *
import numpy as np
from u_s25lib import glassr
CAM=(-.55,-2.55,1.62);LOOK=(.10,1.6,.98)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=25,sky=('#02040a','#060a18',.2),exposure=.45,seed=963);r=random.Random(5);wd=mat('#6a4028','wood',rough=.28,var=.28);w2=mat('#8a5a38','wood',rough=.28,var=.25);cr=mat('#b0a080','gloss',rough=.42,var=.12);st=mat('#b8bec0','metal',rough=.22,var=.15);wh=mat('#efeadc','fabric',rough=.8,var=.07,scale=5);W=1.75
    tiles(-W,W,-3.5,6.0,.35,('#8a4038','#e0d4b8'),z=0,rough=.12,seed=3);n=14;V=[]
    for i in range(n+1):a=math.pi*i/n;V+=[(W*math.cos(a),-4,2.35+.45*math.sin(a)),(W*math.cos(a),6,2.35+.45*math.sin(a))]
    mesh(V,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n)],cr,True)
    tb=mat('#4a4440','concrete',rough=.8,var=.6,scale=3)
    for q in(-1,1):
        k=grp();box(0,.5,0,.06,11,.92,wd,0);box(0,.5,1.72,.06,11,.75,cr,0);box(0,.5,.92,.10,11,.05,w2,.01)
        for j in range(7):y=-4.4+j*1.5;box(0,y,.92,.09,.40,.85,wd,.01)
        for j in range(6):y=-3.65+j*1.5;g=grp();gm=mat('#c84a3a','fabric',var=.16);[curtain(a*.44-.12,a*.44+.12,0,.98,1.72,gm,2,ph,.035,j+a) for a in(-1,1)];endgrp(g,(-q*.06,y,0),90)
        endgrp(k,(q*W,0,0))
        # ผนังอุโมงค์วิ่งผ่าน กับโคมฉุกเฉินฟ้า ๆ
        box(q*3.0,1,-.5,.1,24,4,tb,0);[box(q*2.92,-9+j*1.05+(ph*2.1)%1.05*q*1.0,.2,.10,.10,3,mat('#2e2a28','concrete',var=.4),0) for j in range(20)]
        for j in range(-1,3):y=-6+j*6+ph*6;box(q*2.85,y,1.75,.05,.35,.13,mat('#9ac0ff','emit',emit=3.2),.02);lamp(q*2.55,y,1.70,190,'#8ab0ff',.35)
    for q in(-1,1):
        for j,y in enumerate((-.35,1.45,3.0) if q>0 else (.55,2.25)):
            x=q*1.14;near=q>0 and j==0;box(x,y,.72,1.02,.92,.03,w2,.01);box(x,y,.748,1.06,.96,.012,wh,.004);[mesh([(x-.53,y+a*.48,.755),(x+.53,y+a*.48,.755),(x+.53,y+a*.49,.50),(x-.53,y+a*.49,.50)],[(0,1,2,3)],wh) for a in(-1,1)];mesh([(x-q*.53,y-.48,.755),(x-q*.53,y+.48,.755),(x-q*.54,y+.48,.50),(x-q*.54,y-.48,.50)],[(0,1,2,3)],wh);cyl(x,y,0,.05,.72,st,seg=14)
            for a in(-1,1):k=grp();box(0,0,.40,.86,.40,.09,mat('#8a2a30','fabric',rough=.5,var=.18),.04);box(0,.18,.44,.86,.09,.62,mat('#8a2a30','fabric',rough=.5,var=.18),.04);box(0,0,0,.80,.34,.40,wd,.01);endgrp(k,(x+q*.05,y+a*.76,0),0 if a>0 else 180)
            cyl(x+q*.36,y+.22,.76,.030,.13,mat('#e8f0f0','glass'),seg=20);[tube([(x+q*.36,y+.22,.80),(x+q*.36+.02*a,y+.22,.98)],.004,mat('#3a6a3a','fabric')) for a in(-1,0,1)];[ball(x+q*.36+.024*a,y+.22+.01*a,1.0,.026,mat(('#e84a5a','#f0c850','#e8a0b8')[a+1],'fabric',var=.1)) for a in(-1,0,1)];near or glassr(x-q*.12,y-.18,.76,.55,'#c87a2a')
    # โต๊ะใกล้: โซ่เปล่า ถ้วยชา ช้อน กระดิ่งโต๊ะ
    tx,ty,tz=1.14,-.35,.775;links([(tx-.36+.62*t+.05*math.sin(t*9),ty+.18-.30*t+.10*math.sin(t*6.5),tz+.012*(i%2)) for i,t in enumerate(np.linspace(0,1,30))],.024,.0062,mat('#d0d6da','metal',rough=.18,var=.15));links([(tx+.26+.04*math.sin(i*.4),ty-.12-.36*min(1,i/5),tz-(max(0,i-5))*.052) for i in range(12)],.024,.0062,mat('#d0d6da','metal',rough=.18,var=.15))
    cyl(tx-.22,ty-.20,tz-.008,.085,.012,mat('#f4f2ea','gloss',rough=.12),seg=34);cyl(tx-.22,ty-.20,tz+.004,.036,.062,mat('#f4f2ea','gloss',rough=.12),r2=.052,seg=34);cyl(tx-.22,ty-.20,tz+.058,.046,.003,mat('#7a3a14','gloss',rough=.05),seg=30);tube([(tx-.17,ty-.20,tz+.05),(tx-.135,ty-.20,tz+.04),(tx-.165,ty-.20,tz+.018)],.006,mat('#f4f2ea','gloss'))
    [ring(tx-.22,ty-.20,tz+.0625,.012+.010*i+.008*((ph*3)%1),.0009,mat('#c88a50','emit',emit=.35),rot=(0,0,0)) for i in range(3)]
    # คนนั่งเป็นเงา
    for x,y,rz,c in((-1.35,1.25,0,'#5a4a6a'),(-1.05,2.95,180,'#4a5a6a'),(1.30,2.35,0,'#6a4a4a')):k=grp();sw=.02*math.sin(a2);ball(0,0,1.06,.125,mat('#1a1412','hair' if False else 'fabric',var=.1),(1,1.05,1.12));cyl(0,0,.86,.05,.12,mat('#a87858','wall'),seg=16);ball(0,.0,.68,.22,mat(c,'fabric',var=.12),(1.05,.66,1.15));e=endgrp(k,(x+sw,y,0),rz)
    # โคมดับแกว่งแรงกว่าปกติ
    for j in range(4):
        y=-1.0+j*1.35;s=.26*math.sin(a2+j*.12);bx,bz=.42*math.sin(s),2.78-.42*math.cos(s);tube([(0,y,2.78),(bx,y,bz)],.008,mat('#15161a','fabric',var=0));k=grp();cyl(0,0,-.04,.24,.14,mat('#a83a2c','metal',rough=.4),r2=.05,seg=28);ball(0,0,-.05,.050,mat('#c8c0a8','gloss',rough=.1));e=endgrp(k,(bx,y,bz));e.rotation_euler[1]=-s
    # ครัวไกล เตามีไฟ
    y=4.1;box(0,y,0,2*W,.55,1.02,w2,.01);box(0,y-.02,1.02,2*W,.64,.04,st,.008);box(0,y+1.55,0,2*W,.08,2.9,mat('#7a8a80','tile',rough=.2,var=.18),0);box(0,y-.05,2.12,2*W,.10,.32,w2,.01);flame(.40,y+.72,1.06,.17,ph,1);flame(.58,y+.72,1.06,.15,ph,2);flame(.49,y+.68,1.06,.19,ph,4);lamp(.5,y+.35,1.40,30*(.8+.2*math.sin(a2*3)),'#ff9040',.15);cyl(.5,y+.85,1.20,.24,.05,mat('#26282c','metal'),r2=.32,seg=32);[cyl(-1.0+i*.33,y+1.44,1.62,.11,.08,st,rot=(90,0,0),seg=24) for i in range(4)]
    for i in range(4):t=(ph+i/4)%1;mist_card(.5+.08*math.sin(a2+i),y+.7,1.30+.7*t,.4+.4*t,.35+.3*t,'#ffc898',.36*math.sin(math.pi*t)+.01,.8,seed=i,scale=1.5)
    lamp(-.3,-3.0,2.3,12,'#8a9cf0',.9,'AREA',look=(.6,0,.8));lamp(1.05,-.9,1.75,9,'#a8c0ff',.25,'AREA',look=(1.1,-.3,.78))
    for i in range(18):t=(r.random()+ph)%1;ball(r.uniform(-1.2,1.4),r.uniform(-1,2.6),.8+1.4*t,.0055,mat('#b8d0ff','emit',emit=1.4*math.sin(math.pi*t)+.01))
LAMPS=[('stove',(.5,4.8,1.25)),('chain',(1.1,-.35,.8))]
if __name__=='__main__':run2('u_tdark',build,(0,0,640,384),LAMPS,thr=6,feather=4)
