# ใต้เบาะห้องเครื่อง มุมต่ำ: แม่ไก่กกอยู่บนฟาง หัวกระดุกกระดิก ขนปลิว เมล็ดข้าวโพด ไฟเกจเขียวส่องลงมา โคมเพดานแกว่ง
from u_s30lib import *
CAM=(.10,-1.55,.72);LOOK=(-.02,.60,.40)
def hen(ph,x,y,z,rz=0,s=1.0):
    a2=math.tau*ph;k=grp();r=random.Random(3);br=1+.022*math.sin(a2*2);bd=[mat(c,'fabric',rough=.8,var=.22,scale=14) for c in('#a8562a','#8e4522','#bd6a34','#7a3a1e')];dkf=mat('#2a2230','fabric',rough=.55,var=.3)
    ball(0,0,.16,.20,bd[0],(1.32,1.0*br,.86*br))
    q=mesh([(0,0,0),(.022,-.006,.018),(.026,-.010,.05),(0,-.014,.078),(-.026,-.010,.05),(-.022,-.006,.018)],[(0,1,2,3,4,5)],bd[1]);Q=[]
    for m_ in bd:Q.append(drop(mesh([(0,0,0),(.022,-.006,.018),(.026,-.010,.05),(0,-.014,.078),(-.026,-.010,.05),(-.022,-.006,.018)],[(0,1,2,3,4,5)],m_)))
    drop(q)
    for i in range(420):# ขนเรียงตามลำตัว
        u=r.uniform(-1,1);v=r.uniform(-.9,1.35);X=.264*u;R_=math.sqrt(max(0,1-u*u));Y=-.200*R_*math.cos(v)*br;Z=.16+.172*R_*math.sin(v)*br
        e=inst(r.choice(Q[:3]),X,Y,Z,r.uniform(.75,1.15));e.rotation_euler=(math.radians(-28-22*math.sin(v)),math.radians(118+r.uniform(-14,14)),math.radians(r.uniform(-14,14)))
    for i in range(26):e=inst(Q[3 if i%2 else 1],.02+.17*(i%9)/9-.05,-.205*br-.004*(i//9),.20-.036*(i//9)+.012*math.sin(i),1.65);e.rotation_euler=(math.radians(-14),math.radians(112),0)
    for i in range(9):a=math.radians(-36+i*9);t=grp();mesh([(0,0,0),(.03,.0,.05),(.036,.0,.17),(0,.0,.235),(-.036,.0,.17),(-.03,.0,.05)],[(0,1,2,3,4,5)],dkf if i%3 else bd[3]);e=endgrp(t,(.225,(i-4)*.016,.20+.01*abs(4-i)));e.rotation_euler=(math.radians((i-4)*7),math.radians(34+a*8+2.0*math.sin(a2)),0)
    # คอ หัว เอียงดูเป็นจังหวะ
    tl=(0,0,14,14,14,-4,-4,0)[int(ph*8+.5)%8];h=grp();tube([(0,0,-.02),(-.02,0,.07),(-.03,0,.15)],.060,bd[2]);tube([(0,0,-.04),(-.015,0,.03)],.082,bd[2]);ball(-.036,0,.185,.058,bd[2],(1.12,.92,1))
    for i in range(110):a=r.uniform(-2.0,2.0);t=r.random();e=inst(Q[2 if i%3 else 0],-.03*t+.062*(1-.25*t)*math.sin(a),-.062*(1-.25*t)*math.cos(a),.16*t-.03,.72);e.rotation_euler=(math.radians(-172),0,a)
    rd=mat('#e02a22','gloss',rough=.35,var=.12);[ball(-.085+i*.026,0,.245+.014*math.sin(i*1.05),.020,rd,(.9,.42,1.35)) for i in range(5)];[ball(-.092,q_*.012,.128,.016,rd,(.75,.6,1.5)) for q_ in(-1,1)];mesh([(-.092,-.016,.190),(-.092,.016,.190),(-.146,0,.172),(-.092,0,.166)],[(0,1,2),(0,2,3),(1,3,2)],mat('#e8b040','gloss',rough=.3));[ (ball(-.066,q_*.047,.198,.0145,mat('#f0a020','gloss',rough=.1)),ball(-.069,q_*.056,.198,.0085,mat('#0a0808','gloss',rough=.03)),ball(-.074,q_*.0635,.203,.0030,mat('#ffffff','emit',emit=2.4))) for q_ in(-1,1)]
    e=endgrp(h,(-.19,-.03,.24+.004*math.sin(a2*2)),16+tl*.8);e.rotation_euler[0]=math.radians(tl);return endgrp(k,(x,y,z),rz,s)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=('#04060e','#0c1426',.3),exposure=1.20,seed=964);r=random.Random(9);gn=mat('#4a6a5c','metal',rough=.5,var=.25);g2=mat('#3a5248','metal',rough=.45,var=.25);dk=mat('#17191c','gloss',rough=.4,var=.1);st=mat('#b0b6b8','metal',rough=.22,var=.2);br=mat('#c89a4a','metal',rough=.22,var=.12);lt=mat('#7a3a28','gloss',rough=.42,var=.35,scale=7);wd=mat('#7a4a30','wood',rough=.4,var=.3)
    # พื้นเหล็กลายตีนไก่ ผนัง
    box(0,1,-.05,4,6,.05,g2,0);[box(-1.6+i*.135+(j%2)*.066,-1.2+j*.105,.0,.062,.013,.005,st,.001,rot=(0,0,45 if (i+j)%2 else -45)) for i in range(25) for j in range(28)]
    box(0,1.55,0,4,.08,2.4,gn,0);[ball(-1.8+i*.18,1.50,z,.013,st) for i in range(21) for z in(.10,1.42)];[box(q*1.75,.5,0,.08,4,2.4,gn,0) for q in(-1,1)];box(0,1.47,.98,3.5,.05,.06,st,.01)
    # เบาะคนขับ ขาเหล็ก เห็นใต้เบาะ
    z=.86;box(0,.62,z,1.36,.86,.15,lt,.06);box(0,.18,z+.035,1.30,.02,.05,br,.006);[ball(-.6+i*.12,.182,z+.10,.010,br) for i in range(11)];box(0,1.02,z+.10,1.30,.12,.80,lt,.05);[tube([(q*.60,y,0),(q*.60,y,z+.02)],.026,st) for q in(-1,1) for y in(.28,.98)];[tube([(q*.60,.28,.16),(q*.60,.98,.16)],.016,st) for q in(-1,1)];tube([(-.60,.98,.16),(.60,.98,.16)],.016,st)
    # รังฟาง
    sc=[mat(c,'fabric',rough=.85,var=.25) for c in('#d8b050','#c49a3e','#e6c470','#a88434')];ball(-.02,.60,.10,.40,sc[3],(1.18,.88,.42))
    for i in range(620):
        a=r.uniform(0,math.tau);d=.24+.26*r.random()**.7;x=-.02+1.12*d*math.cos(a);y=.60+.84*d*math.sin(a);zz=.24*math.exp(-((d-.33)/.14)**2)*r.uniform(.5,1.12)+.012;t=a+math.pi/2+r.uniform(-.55,.55);L=r.uniform(.05,.14);b=r.uniform(-.045,.05);tube([(x-L*math.cos(t),y-L*math.sin(t)*.84,max(.006,zz-b)),(x,y,zz+.014),(x+L*math.cos(t),y+L*math.sin(t)*.84,max(.006,zz+b))],.0034,r.choice(sc))
    for i in range(60):x=r.uniform(-1.0,1.0);y=r.uniform(-.35,.6);t=r.uniform(0,6.28);L=r.uniform(.04,.10);tube([(x,y,.008),(x+L*math.cos(t),y+L*math.sin(t),.010)],.003,r.choice(sc))
    hen(ph,.0,.56,.20,-14,1.22)
    # ข้าวโพด ถ้วยน้ำ รองเท้าช่าง ปิ่นโต กระป๋องน้ำมัน
    [ball(r.uniform(-.55,.15),r.uniform(-.55,-.05),.010,.011,mat('#f0c030','gloss',rough=.35),(1,.8,.8)) for i in range(34)];cyl(-.72,-.18,0,.10,.055,mat('#e8f0f0','gloss',rough=.15),r2=.13,seg=34);cyl(-.72,-.18,.045,.115,.003,mat('#4a7a98','gloss',rough=.03),seg=32);ring(-.72,-.18,.049,.02+.08*((ph*2)%1),.0010,mat('#d0e8ff','emit',emit=.6*(1-(ph*2)%1)),rot=(0,0,0))
    shoes(.88,.55,.005,rz=-24,s=1.5,c='#2a201c');k=grp();[ (cyl(0,0,i*.105,.115,.098,mat(('#e8e4d8','#d84a3a','#e8e4d8')[i],'gloss',rough=.2,var=.08),seg=36,bev=.012)) for i in range(3)];cyl(0,0,.315,.115,.03,st,r2=.09,seg=36);tube([(-.13,0,.02),(-.13,0,.37),(0,0,.44),(.13,0,.37),(.13,0,.02)],.009,st);endgrp(k,(1.02,.05,0),20);k=grp();cyl(0,0,0,.10,.17,mat('#a8302a','metal',rough=.4,var=.3),seg=30);cyl(0,0,.17,.10,.07,mat('#a8302a','metal',rough=.4,var=.3),r2=.022,seg=30);tube([(0,0,.23),(.05,0,.30),(.17,0,.34)],.011,br);tube([(-.10,0,.05),(-.17,0,.11),(-.09,0,.18)],.009,st);endgrp(k,(-1.12,.55,0),-20)
    # เสื้อผ้าเช็ดมือพาดขา หนังสือคู่มือ
    k=grp();curtain(-.12,.12,0,-.42,0,mat('#c84a3a','fabric',var=.2),3,ph,.018,4);endgrp(k,(.60,.24,.80),0);[box(-.98+.01*i,.98,.0+i*.045,.30,.22,.042,mat(('#2a4a6a','#7a2a2a','#3a5a3a')[i],'fabric',var=.12),.004,rot=(0,0,(-6,4,-2)[i])) for i in range(3)]
    # ไฟ: โคมแกว่ง เกจเขียวส่องจากบน ฝุ่น ขนลอย
    s=.20*math.sin(a2);lamp(-.55+.25*math.sin(s)*2,-.55,1.55,62,'#ffbe78',.14);lamp(.9,-.35,1.45,18*(.9+.1*math.sin(a2*2)),'#7affc0',.3,'AREA',look=(.2,.5,.2));lamp(-1.5,.9,1.8,20,'#8a9cf0',.6,'AREA',look=(0,.6,.2));lamp(.2,-1.6,.9,7,'#ffd0a0',.6,'AREA',look=(0,.5,.3))
    ft=mat('#e0a870','fabric',var=.2,emit=.15)
    for i in range(4):t=(ph+i/4)%1;x=-.75+i*.48+.10*math.sin(a2*2+i);y=-.05+.18*(i%2);zz=1.05-1.0*t;k=grp();mesh([(0,0,-.035),(.012,0,-.01),(.010,0,.022),(0,0,.036),(-.010,0,.022),(-.012,0,-.01)],[(0,1,2,3,4,5)],ft);tube([(0,-.001,-.052),(0,-.001,.03)],.0012,mat('#fff0d8','fabric'));e=endgrp(k,(x,y,zz));e.rotation_euler=(math.radians(50),math.radians(60*math.sin(a2*2+i)),math.radians(40*i))
    for i in range(30):t=(r.random()+ph)%1;ball(r.uniform(-1.2,1.2),r.uniform(-.7,.5),1.3*t,.0038,mat('#ffe0b0','emit',emit=1.6*math.sin(math.pi*t)+.01))
LAMPS=[('hen',(-.2,.5,.75)),('cup',(-.72,-.18,.05))]
if __name__=='__main__':run2('u_tnest',build,(0,0,640,384),LAMPS,thr=6,feather=4)
