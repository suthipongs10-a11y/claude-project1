# อู่ล้างรถทัวร์หลังท่ารถ: รถทัวร์สองชั้นสีฟ้าส้มเปียกฟอง ลานปูนน้ำขังสะท้อนฟ้า สายยางฉีดละออง รุ้งบาง ๆ ห้องแถวไม้เล็ก ๆ ผ้าขนหนูตาก แปรงด้ามยาว
from u_s40lib import *
CAM=(-.35,-6.4,1.72);LOOK=(.25,2.0,1.72)
def coach(x,y,rz,c='#2f8fb8',c2='#f08a3a',s=1.0,ph=0,foam=1,seed=0):
    k=grp();b=mat(c,'gloss',rough=.14,var=.08);o=mat(c2,'gloss',rough=.14,var=.08);w=mat('#f4f0e4','gloss',rough=.14,var=.06);gl=mat('#1e3644','gloss',rough=.04);dk=mat('#17191c','gloss',rough=.45);st=mat('#c8d0d0','metal',rough=.15,var=.15);r=random.Random(seed)
    box(0,0,.42,8.4,2.3,3.05,b,.16);box(0,0,.40,8.42,2.32,.62,w,.06);mesh([(-4.0,-1.165,.98),(.6,-1.165,.98),(2.6,-1.165,2.05),(4.19,-1.165,2.05),(4.19,-1.165,1.62),(2.9,-1.165,1.62),(1.0,-1.165,.98)],[(0,1,2,3,4,5,6)],o);mesh([(-4.0,-1.166,1.06),(.45,-1.166,1.06),(2.45,-1.166,2.13),(4.19,-1.166,2.13),(4.19,-1.166,2.08),(2.55,-1.166,2.08),(.55,-1.166,1.0),(-4.0,-1.166,1.0)],[(0,1,6,7),(1,2,5,6),(2,3,4,5)],w)
    [box(-3.45+i*1.15,-1.155,2.42,1.06,.03,.72,gl,.05) for i in range(7)];[box(-3.45+i*1.15,-1.155,1.36,1.06,.03,.60,gl,.05) for i in range(4)];box(4.18,0,2.30,.05,2.0,.92,gl,.08);box(4.19,0,1.10,.05,2.0,.86,gl,.08);[cyl(4.19,q*.86,.70,.13,.06,mat('#fff6e0','emit',emit=.7),rot=(0,90,0),seg=26) for q in(-1,1)];box(4.2,0,.40,.10,2.2,.20,dk,.03)
    [(cyl(xx,-1.05,.46,.46,.26,dk,rot=(-90,0,0),seg=46,bev=.03),cyl(xx,-1.20,.46,.27,.05,st,rot=(-90,0,0),seg=36),ring(xx,-1.22,.46,.20,.012,st)) for xx in(-2.9,-1.85,2.6)];[box(-.6+i*1.15,-1.165,.52,1.05,.012,.42,mat('#d8d4c6','gloss',rough=.2),.02) for i in range(2)];box(3.45,-1.165,.62,.72,.02,1.6,gl,.03);tube([(3.45,-1.18,.62),(3.45,-1.18,2.2)],.012,st);tube([(4.1,-1.1,2.35),(4.42,-1.32,2.30),(4.42,-1.32,1.98)],.022,dk);box(4.42,-1.32,1.62,.07,.24,.38,dk,.03)
    if foam:
        fm=mat('#ffffff','fabric',rough=.9,var=.02)
        for i in range(1100):u=r.random();X=-3.9+r.random()**1.2*4.6;Z=.55+(1-u*u)*2.5;t=(ph+r.random())%1;ball(X,-1.18-.02*r.random(),max(.45,Z-.12*t),.010+.030*r.random()**2,fm,(1.25,.40,1))
        [tube([(X,-1.18,z),(X+.01,-1.18,z-.5*l),(X,-1.18,z-l)],.012,fm) for X,z,l in[(-3.6+i*.31,1.2+1.3*r.random(),.3+.6*r.random()) for i in range(16)]]
    return endgrp(k,(x,y,0),rz,s)
def build(ph=0,day=True):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=24,sky=SKY,exposure=.12,seed=1608);r=random.Random(6);box(0,8,-.10,60,40,.10,mat('#a8a294','concrete',rough=.5,var=.35,scale=.8),0);dayvalley(ph,12);wt=water_mat('#8a9a98',.03,.02,.6,ph);[mesh([(x+math.cos(a)*w*(.86+.16*math.sin(a*3+k_)+.08*math.sin(a*5+2*k_)),y+math.sin(a)*d*(.86+.16*math.sin(a*2+k_)+.08*math.cos(a*5)),.004) for a in[i*math.tau/48 for i in range(48)]],[tuple(range(48))],wt) for k_,(x,y,w,d) in enumerate(((-1.0,-.6,3.4,.95),(2.5,-2.3,1.7,.62),(-3.4,-2.9,1.3,.5),(4.6,.6,1.5,.5)))];wd=mat('#9a683e','wood',rough=.5,var=.34);w2=mat('#5e3e28','wood',rough=.5,var=.3);st=mat('#b8c0c0','metal',rough=.25,var=.2)
    coach(-.9,2.0,3,ph=ph,seed=4);coach(7.0,9.5,-32,'#d8583a','#f4c04a',1.0,ph,0,8)
    # ห้องแถวไม้คนงานด้านขวา ราวผ้าขนหนู
    k=grp();cs=('#5a9a8a','#e0a848','#c86a5a');rf=mat('#8a9498','metal',rough=.45,var=.35,scale=3)
    for i in range(3):
        x=i*2.0;[box(x-.92+j*.205,0,0,.198,.06,2.35,mat(cs[i],'wood',rough=.5,var=.25),.003) for j in range(10)];box(x-.38,-.05,0,.78,.05,1.95,w2,.008);box(x-.38,-.08,.04,.68,.02,1.85,mat('#e8dcc0','wood',rough=.5,var=.2),.006);ball(x-.10,-.11,.95,.022,st);frame(x+.50,-.05,1.05,.52,.72,w2,.05,2,2,.06);box(x+.50,.02,1.05,.50,.02,.70,mat('#2a3a40','gloss',rough=.1),0);box(x-.38,-.42,0,.9,.45,.12,mat('#c0b8a4','concrete',var=.3),.01)
    [box(-1.2+i*.21,-.45,2.42-.0*i,.20,1.7,.02,rf,0,rot=(9,0,0)) for i in range(32)];[box(x,-1.18,0,.07,.07,2.30,w2,.006) for x in(-1.1,1.0,3.0,5.0)];tube([(-1.1,-1.22,1.86),(1.0,-1.22,1.80),(3.0,-1.22,1.86),(5.0,-1.22,1.80)],.007,st)
    [cloth(-.70+i*.58,-1.24,1.84,.44,.62+.12*(i%2),mat(c,'fabric',var=.15),ph+i*.17,.05,3,i+3) for i,c in enumerate(('#f0b83a','#e8e4d4','#4aa0c0','#e87a8a','#7ab060','#f4f0e4','#d8683a','#5a7ab8','#f0d070'))];[plant(x,-.75,.0,.9,s,c) for x,s,c in((-1.0,2,'#c86a4a'),(1.05,4,'#4a7ab0'))]
    endgrp(k,(4.4,4.2,0),-30,1.0)
    # สายยางฉีดน้ำจากหัวก๊อกบนขาตั้ง ละอองโค้ง รุ้งจาง
    tube([(-4.8,-1.5,.02),(-4.2,-2.2,.03),(-3.3,-1.7,.03),(-2.7,-2.1,.03),(-2.3,-1.7,.25),(-2.2,-1.5,.95)],.024,mat('#3aa05a','gloss',rough=.3,var=.1));[tube([(-2.2,-1.5,.95),(-2.2+.30*math.cos(a),-1.5+.30*math.sin(a),0)],.014,st) for a in(.4,2.5,4.6)];tube([(-2.2,-1.5,.95),(-2.02,-1.32,1.12)],.030,mat('#d8a03a','metal',rough=.25));wm=mat('#e8f8ff','glass',rough=.05)
    for i in range(170):t=((i*.6180)%1+ph)%1;sp=r.uniform(-1,1);q=t;ball(-2.02+1.1*q+.35*sp*q,-1.32+2.05*q,1.12+2.5*q-1.75*q*q+.35*r.uniform(-1,1)*q,.014+.014*r.random(),wm)
    [mist_card(-1.3+.25*i,.3+.1*i,2.0+.12*math.sin(a2+i),1.6,1.3,'#f8fdff',.30,1.0,seed=i+3,scale=.8) for i in range(3)]
    RB=('#ff7a7a','#ffc060','#f8f080','#8ae08a','#7ac0ff','#b08aff')
    for i,c in enumerate(RB):R0=1.55+.05*i;m=smat(c,1.4,.34);mesh([(-1.0+math.cos(a)*(R0+d),-.6,.6+math.sin(a)*(R0+d)) for a in[math.pi*(.12+.70*j/24) for j in range(25)] for d in(0,.05)],[(j*2,j*2+1,j*2+3,j*2+2) for j in range(24)],m)
    # ถังฟอง แปรงด้ามยาว ผ้าขนหนูพับ กรวยส้ม
    k=grp();cyl(0,0,0,.19,.32,mat('#e8583a','gloss',rough=.35,var=.08),r2=.23,seg=34);[ball(r.uniform(-.15,.15),r.uniform(-.15,.15),.33+r.uniform(0,.07),.05,mat('#ffffff','fabric',var=.02)) for _ in range(26)];endgrp(k,(.75,-1.55,0));k=grp();cyl(0,0,0,.015,1.9,wd,rot=(0,68,0),seg=12);box(0,0,-.05,.10,.34,.10,mat('#4aa0c0','fabric',var=.3,scale=30),.02);endgrp(k,(1.05,-1.25,.08),14);[box(1.75,-1.75,.0+i*.055,.42,.30,.05,mat(('#f4f0e4','#4aa0c0','#f0b83a')[i],'fabric',var=.12),.02) for i in range(3)]
    [(cyl(x,y,.03,.13,.42,mat('#f07a2a','gloss',rough=.4),r2=.025,seg=26),box(x,y,0,.34,.34,.03,mat('#f07a2a','gloss',rough=.4),.01),cyl(x,y,.20,.088,.07,mat('#f8f4e8','gloss'),r2=.070,seg=26)) for x,y in((3.3,-.55),(-4.6,-.6))]
    sunl(-6.0,-6.0,10.0,7.0,(0,1.5,.8));lamp(0,-6,3.2,120,'#fff2dc',3.0,'AREA',look=(0,2,1.4))
LAMPS=[('spray',(-1.2,.2,1.9)),('foam',(-2.8,.8,1.7)),('w1',(-.6,-.9,0)),('w2',(2.2,-2.4,0)),('door',(4.4,4.0,1.2)),('bucket',(.75,-1.55,.35)),('bus2',(7,9.5,2)),('towel',(3.6,3.2,1.6))]
if __name__=='__main__':run2('u_cdepot',build,(0,0,640,384),LAMPS,thr=6,feather=4)
