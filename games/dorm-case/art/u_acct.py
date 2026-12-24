# ห้องบัญชีชั้นห้า: โคมเขียวดวงเดียว กองใบเบิกสูงเท่าศอก เครื่องคิดเลขมีม้วนกระดาษ พัดลมส่าย ตู้เอกสารเรียงตามชั้น หน้าต่างเมือง
from u_s17lib import *
CAM=(.05,-3.35,1.72);LOOK=(-.02,.9,1.02)
def papers(x,y,z,n,seed,w=.30,d=.21,flut=0):
    r=random.Random(seed)
    for i in range(n):box(x+r.uniform(-.012,.012),y+r.uniform(-.012,.012),z+i*.013,w,d,.0118,mat(r.choice(['#ece6d4','#e4dcc4','#f2eee2','#d8e0dc','#ecd8c4']),'fabric',var=.05),.001,rot=(0,0,r.uniform(-5,5)))
    return z+n*.013
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=28,sky=NIGHT,exposure=1.75,seed=182);r=random.Random(3)
    wl=mat('#6b5f50','wall',var=.16);wd=mat('#6e452c','wood',rough=.3,var=.28);w2=mat('#8a5c3c','wood',rough=.35,var=.25);dk=mat('#17191d','gloss',rough=.35,var=.05);st=mat('#9aa4a6','metal',rough=.3,var=.12);br=mat('#d8ae54','metal',rough=.2,var=.08);gm=mat('#5f7468','metal',rough=.4,var=.14);X=2.8;Y=1.9
    planks(-3.2,3.2,-5,2.1,('#4e3626','#5a3f2c','#443022'),.17,rough=.3);wall(Y,-X,X,0,2.8,wl,holes=[(-.35,1.12,1.05,2.36)]);[box(s*(X+.05),-1.2,0,.1,6.4,2.8,wl,0) for s in(-1,1)];box(0,-1.2,2.8,6,6.6,.08,mat('#332c26','wall'),0)
    rainwin(.35,Y,1.12,1.40,1.24,ph,w2,2,31,.40);[box(.35,Y-.05,2.30-i*.045,1.36,.03,.008,mat('#c8b894','wood',var=.1),0,rot=(24,0,0)) for i in range(7)];tube([(1.0,Y-.08,2.3),(1.0+.015*math.sin(a2),Y-.08,1.6)],.004,mat('#e8e0c8','fabric'))
    # ตู้เอกสารซ้าย ป้ายชั้น
    for i in range(3):
        x=-2.32+i*.60;box(x,Y-.36,0,.56,.62,1.62,gm,.012)
        for j in range(4):box(x,Y-.685,.07+j*.385,.50,.03,.35,mat('#6b8275','metal',rough=.36,var=.12),.010);tube([(x-.07,Y-.715,.25+j*.385),(x+.07,Y-.715,.25+j*.385)],.010,st);box(x,Y-.704,.305+j*.385,.17,.006,.055,mat('#e8e0c4','fabric'),0);j<3 and thai('ชั้น '+str(5-(j+i)%5),x,Y-.709,.332+j*.385,.032,'#3a3228')
    top=1.62;papers(-2.36,Y-.36,top,14,4);box(-1.75,Y-.36,top,.36,.30,.22,mat('#a87c50','fabric',var=.15),.008);plant(-1.16,Y-.40,top,.42,7);[box(-2.05+i*.05,Y-.30,top,.04,.24,.30,mat(['#3a5a7a','#8a3b32','#3f6b4e'][i%3],'fabric'),.004) for i in range(4)]
    # ชั้นแฟ้มขวา
    sx=2.08;[box(sx,Y-.22,z,1.15,.34,.03,wd,.006) for z in(.02,.50,.98,1.46,1.94)];[box(sx+s*.58,Y-.22,0,.03,.34,1.98,wd,.006) for s in(-1,1)]
    for j,z in enumerate((.53,1.01,1.49)):
        x=sx-.53
        while x<sx+.48:c=r.choice(['#2f4a6a','#8a3b32','#3f6b4e','#b8863a','#40485c','#7a5a8a']);w=.062;box(x+w/2,Y-.24,z,w*.93,.26,.34,mat(c,'gloss',rough=.5,var=.08),.004);box(x+w/2,Y-.374,z+.18,w*.6,.004,.10,mat('#ece4cc','fabric',var=.03),0);cyl(x+w/2,Y-.374,z+.07,.012,.006,st,rot=(90,0,0),seg=14);x+=w+(.02 if r.random()<.15 else .003)
    papers(sx-.2,Y-.22,1.97,9,8);box(sx+.3,Y-.22,1.97,.30,.26,.16,mat('#8a6a48','fabric',var=.15),.008)
    # โต๊ะใหญ่: แผ่นหนัง โคมแบงเกอร์ กองใบเบิก เครื่องคิดเลข
    ty=-.35;box(0,ty,.70,2.7,1.02,.055,wd,.014);box(-.98,ty+.05,0,.56,.80,.70,w2,.012);box(.98,ty+.05,0,.56,.80,.70,w2,.012);box(0,ty+.40,.18,1.5,.03,.52,w2,.01);[box(s*.98,ty-.37,.08+i*.21,.50,.02,.18,wd,.008) for s in(-1,1) for i in range(3)];[ball(s*.98,ty-.39,.17+i*.21,.016,br) for s in(-1,1) for i in range(3)]
    box(-.02,ty-.12,.756,.86,.56,.008,mat('#2f5a48','fabric',var=.12),.004)
    lx=-.62;cyl(lx,ty+.24,.756,.085,.022,br,seg=30);tube([(lx,ty+.24,.77),(lx,ty+.24,1.10),(lx+.10,ty+.18,1.16)],.012,br);cyl(lx+.12,ty+.12,1.155,.072,.34,mat('#1f8a5c','emit',emit=.75),rot=(0,90,0),seg=30);cyl(lx+.12,ty+.12,1.115,.030,.24,mat('#ffe8b8','emit',emit=14),rot=(0,90,0),seg=16);lamp(lx+.14,ty+.06,1.06,24,'#ffd090',(.30,.08),'AREA',look=(lx+.42,ty-.2,.7));lamp(lx+.12,ty+.12,1.26,3,'#7affc0',.1)
    z=papers(.98,ty+.10,.756,34,11,.31,.22);box(.98,ty+.10,z,.30,.21,.004,mat('#f6f0de','fabric',var=.03),0,rot=(1.2+1.2*math.sin(a2),-4*max(0,math.sin(a2)),3));[box(.98,ty+.15-i*.028,z+.006,.22,.004,.001,mat('#7a7468','fabric',var=0),0,rot=(0,0,3)) for i in range(5)];cyl(.90,ty+.04,z+.008,.030,.026,mat('#b8c8cc','glass'),seg=20)
    papers(.60,ty+.22,.756,17,12,.30,.21);papers(-1.08,ty+.16,.756,24,13,.31,.22);papers(-1.10,ty-.22,.756,7,14,.30,.21)
    # เครื่องคิดเลขพิมพ์ม้วน กระดาษไหลออกมาขด
    k=grp();box(0,.01,0,.23,.27,.045,mat('#b8ae98','gloss',rough=.4,var=.06),.012);[box(-.066+(i%4)*.044,-.085+(i//4)*.038,.050,.034,.028,.012,mat('#e85a3a' if i==19 else '#3f4a50' if i%4==3 else '#f0ece0','gloss',rough=.4,var=0),.004) for i in range(20)];box(0,.115,.055,.17,.03,.035,dk,.004);art('ac'+str(int(ph*8)//4),160,34,lambda d,w,h:(d.rectangle((0,0,w,h),fill=(6,24,20)),d.text((44,-2),['0.00','1.00'][0],font=F(28),fill=(94,224,192))),0,.097,.073,.15,.028,emit=2.4)
    cyl(0,.17,.070,.024,.13,mat('#f0ece0','fabric'),rot=(0,90,0),seg=20);pr=mat('#f4f0e4','fabric',var=.02);n=16;vs=[];q=.012*math.sin(a2)
    for i in range(n+1):
        t=i/n;yy=.17+.10*math.sin(t*3.0);zz=.085+.05*math.sin(t*3.1)-.16*t*t+q*t;xx=.16*t*t
        vs+=[(-.055+xx,yy+.22*t,max(.004,zz-.02*t)),(.055+xx,yy+.22*t,max(.004,zz-.02*t))]
    mesh(vs,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n)],pr,True);endgrp(k,(.36,ty-.18,.764),-12)
    # สมุดงบเปิดอยู่ ดินสอแดง ยาดม แก้วชา ไอ
    k=grp();[box(s*.115,0,0,.225,.30,.018,mat('#f2ead4','fabric',var=.05),.004,rot=(0,s*3,0)) for s in(-1,1)];[box(s*.115,.11-i*.024,.026,.18,.0035,.001,mat('#8a9aa8' if i%4 else '#c87a6a','fabric',var=0),0,rot=(0,s*3,0)) for s in(-1,1) for i in range(10)];endgrp(k,(-.12,ty-.20,.766),7)
    tube([(.04,ty-.32,.80),(.20,ty-.38,.785)],.006,mat('#c83a2e','gloss'));cyl(-.44,ty-.30,.756,.012,.062,mat('#58a878','gloss',rough=.2),seg=14);cyl(-.44,ty-.30,.818,.011,.016,mat('#f0ece0','gloss'),seg=14);mug(-.76,ty-.24,.756,'#c8604a',.042);[ball(-.76+.014*math.sin(a2+i*1.8),ty-.24,.885+.05*i+.05*ph,.013+.002*i,mat('#f0e8dc','emit',emit=round(.16-.03*i,2)),(1,.3,1.5)) for i in range(4)]
    ochair(.05,ty+.70,186,'#5a3a30',1.12)
    # พัดลมตั้งพื้นส่าย ใบหมุน ตู้เซฟเล็กมีหมวกยาม ปฏิทินเปล่า
    fx=-2.15;fy=-.55;cyl(fx,fy,0,.17,.03,dk,seg=30);cyl(fx,fy,.03,.018,1.05,st,seg=14);k=grp();ring(0,0,0,.205,.008,st);[ring(0,-.03,0,.05+.05*i,.0025,st) for i in range(3)];[tube([(0,-.045,0),(.2*math.cos(i*math.tau/16),-.02,.2*math.sin(i*math.tau/16))],.0022,st) for i in range(16)];cyl(0,.09,0,.06,.15,dk,rot=(90,0,0),seg=22);cyl(0,-.045,0,.035,.02,mat(TEAL,'gloss'),rot=(90,0,0),seg=20)
    for i in range(3):b=box(.095*math.cos(a2*2+i*math.tau/3),0,.095*math.sin(a2*2+i*math.tau/3)-.045,.15,.012,.09,mat('#7ab8b0','gloss',rough=.2),.02,rot=(14,-math.degrees(a2*2+i*math.tau/3),0))
    endgrp(k,(fx,fy-.02,1.20),38+16*math.sin(a2))
    box(-.62,Y-.03,1.42,.30,.02,.40,mat('#efe8d4','fabric',var=.06),.003);[box(-.72+(i%5)*.05,Y-.045,1.70-(i//5)*.05,.03,.003,.025,mat('#a89a84' if i%7 else '#c8604a','fabric',var=0),0) for i in range(25)];box(-.62,Y-.045,1.77,.28,.004,.045,mat('#8a3b32','fabric'),0)
    box(1.28,.98,0,.46,.42,.52,mat('#3a4248','metal',rough=.35,var=.15),.02);cyl(1.24,.755,.28,.055,.03,br,rot=(90,0,0),seg=26);tube([(1.38,.74,.22),(1.38,.74,.34)],.012,st);papers(1.28,.98,.52,10,17,.28,.2)
    lamp(.35,Y-.15,1.8,16,'#86a8ff',(1.3,1.1),'AREA',look=(.35,0,.6));lamp(-2.4,-2.9,2.3,16,'#ffb070',1.2,'AREA',look=(-1.6,1,1));lamp(2.4,-2.7,2.3,14,'#7f9cff',1.2,'AREA',look=(1.7,1,1))
LAMPS=[('lamp',(-.50,-.23,1.13)),('win',(.35,1.9,1.75)),('calc',(.34,-.44,.84))]
if __name__=='__main__':run2('u_acct',build,(0,0,640,370),LAMPS,thr=6,feather=4)
