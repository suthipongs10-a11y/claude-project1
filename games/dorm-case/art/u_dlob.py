# โถงโรงแรมดอนเดือน: เคาน์เตอร์ไม้ ตู้กุญแจสิบสามตะขอ โทรศัพท์หมุน นาฬิกาลูกตุ้ม พัดลม หน้าต่างเห็นอ่าง
from u_s21lib import *
CAM=(.10,-4.25,1.62);LOOK=(-.02,1.6,1.38)
def build(ph=0,day=False,cd=0):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=('#86b8e0','#f4e8cc',1.1) if day else ('#0b1430','#33406e',1.0),exposure=.35 if day else (1.25 if cd==1 else .75),seed=221);r=random.Random(7)
    W=wroom(-3.5,3.5,2.4,3.1,('#7a5238','#6a4630','#865c40'),holes=[(-3.0,-1.55,.95,2.35),(2.35,3.25,0,2.2)]);br=mat('#c8a050','metal',rough=.25,var=.15);dk=mat('#191512','gloss',rough=.3,var=.05);wd=mat('#5a3422','wood',rough=.3,var=.25);cr=mat('#e8dcc0','wall',var=.08)
    beams(-3.5,3.5,-3,2.3,2.98,W,5);box(0,-.4,3.17,7.4,6.2,.05,mat('#5a3a26','wood',var=.3,scale=5),0);view21(day,24,-3.6);hills(day,-3);box(2.8,4.6,0,1.6,.05,2.6,mat('#c89a5a','wall',emit=.10),0);[box(2.8,2.9+i*.28,.0+i*.18,.95,.30,.18,wd,.01) for i in range(6)]
    # ตู้กุญแจ: สองแถว ตะขอ 1-11 แถวบน/ล่าง แล้วตะขอสุดท้ายห่างออกไป
    bx,bz=.35,1.48;box(bx,2.33,bz-.06,2.35,.07,1.12,wd,.02);box(bx,2.29,bz,2.22,.03,1.0,mat('#2f4a40','fabric',var=.12),.005);r2=random.Random(5)
    for i in range(13):
        row=0 if i<7 else 1;xx=bx-.96+(i if i<7 else i-7)*.32;zz=bz+.86-row*.46;ball(xx,2.26,zz,.014,br)
        if i in(2,5,8):continue
        key(xx,2.25,zz,1.5,br if i!=11 else mat('#d8dce0','metal',rough=.12),'#c8b890' if i!=11 else '#8a3a2c',0,.012*math.sin(a2+i) if i==11 else 0)
        box(xx,2.265,zz+.03,.07,.006,.05,cr,.002)
    # เคาน์เตอร์ สมุดลงชื่อ กระดิ่ง โทรศัพท์ แจกันบัว ตะเกียงไฟฟ้า
    box(.25,.95,0,3.9,.62,1.02,W[0],.02);[box(-1.5+i*.62,.62,.12,.50,.03,.74,W[1],.015) for i in range(6)];box(.25,.93,1.02,4.1,.78,.06,wd,.015)
    k=grp();box(-.19,0,0,.36,.48,.03,mat('#f4ecd8','fabric',var=.05),.01,rot=(0,3,0));box(.19,0,0,.36,.48,.03,mat('#f4ecd8','fabric',var=.05),.01,rot=(0,-3,0));[box(q*.19,-.17+i*.07,.036,.28,.004,.001,mat('#4a5a7a','emit',emit=.1),0) for q in(-1,1) for i in range(6)];tube([(.10,-.05,.05),(.28,.10,.06)],.007,dk);endgrp(k,(.15,.80,1.085),4)
    cyl(.85,.72,1.08,.06,.015,br,seg=28);ball(.85,.72,1.10,.050,br,(1,1,.8));ball(.85,.72,1.145,.010,br)
    k=grp();box(0,0,0,.24,.20,.09,dk,.03);cyl(0,-.03,.09,.075,.02,mat('#d8ccb0','gloss'),seg=30);[ball(.05*math.cos(i*.6),-.03+.05*math.sin(i*.6),.111,.009,dk) for i in range(10)];tube([(-.15,.03,.15),(-.08,.03,.17),(.08,.03,.17),(.15,.03,.15)],.020,dk);[ball(q*.15,.03,.135,.034,dk) for q in(-1,1)];endgrp(k,(-1.15,.92,1.08),14)
    cyl(1.55,.98,1.08,.07,.18,mat('#5a8a9a','gloss',rough=.2),r2=.05,seg=28);[(tube([(1.55,.98,1.24),(1.55+q*.10,.98,1.44+abs(q)*.02)],.006,mat('#4a7a44','fabric')),ball(1.55+q*.11,.98,1.47,.040,mat('#e8a0b4','fabric'),(1,1,1.3))) for q in(-1,0,1)]
    k=grp();cyl(0,0,0,.09,.03,br,seg=26);cyl(0,0,.03,.012,.26,br,seg=12);mesh([(math.cos(i*math.tau/24)*rr,math.sin(i*math.tau/24)*rr,zz) for rr,zz in((.17,.24),(.10,.42)) for i in range(24)],[(i,(i+1)%24,24+(i+1)%24,24+i) for i in range(24)],mat('#e8c888','fabric',emit=.9 if not day and cd!=1 else .15 if cd!=1 else 0));endgrp(k,(-1.72,1.02,1.08),0)
    # นาฬิกาลูกตุ้ม รูปเก่า โซฟาหวาย พัดลมเพดาน กระเป๋า
    clock(-1.05,2.34,2.42,.21,5 if not day else 10,20);box(-1.05,2.34,1.70,.30,.09,.52,wd,.02);box(-1.05,2.29,1.75,.22,.02,.42,mat('#1a2024','gloss',rough=.05),0);k=grp();tube([(0,0,0),(0,0,-.26)],.006,br);cyl(0,0,-.31,.045,.012,br,rot=(90,0,0),seg=26);e=endgrp(k,(-1.05,2.27,2.10));e.rotation_euler[1]=.22*math.sin(a2)
    [(box(x,2.35,z,w,.03,h,wd,.008),box(x,2.33,z+.03,w-.07,.01,h-.06,mat(c,'wall',var=.35,scale=6),0)) for x,z,w,h,c in((1.83,1.62,.34,.44,'#b8a888'),(1.83,2.18,.34,.30,'#8a98a0'),(2.10,.95,.0,.0,'#000000')) if w]
    cyl(.2,.6,2.72,.05,.33,br,seg=16);[box(.2+.62*math.cos(a2/4*1+i*math.pi/2),.6+.62*math.sin(a2/4+i*math.pi/2),2.70,1.05,.17,.018,wd,.006,rot=(6,0,math.degrees(a2/4+i*math.pi/2))) for i in range(4)]
    rt=mat('#b08850','fabric',var=.35,scale=12);cu=mat('#3f7a70','fabric',var=.2);k=grp();box(0,0,.28,1.25,.62,.10,rt,.04);box(0,.30,.36,1.25,.08,.50,rt,.05);[box(q*.62,0,.36,.08,.62,.24,rt,.04) for q in(-1,1)];[box(q*.30,-.03,.38,.54,.52,.11,cu,.05) for q in(-1,1)];[box(a*.56,b*.25,0,.06,.06,.30,rt,.01) for a in(-1,1) for b in(-1,1)];endgrp(k,(-2.72,.55,0),72)
    box(2.15,-.35,0,.62,.28,.46,mat('#8a5a34','fabric',rough=.5,var=.25),.05,rot=(0,0,-20));tube([(2.03,-.31,.46),(2.06,-.32,.54),(2.24,-.38,.54),(2.27,-.39,.46)],.013,dk)
    box(0,-1.3,.005,2.9,1.9,.012,mat('#8a3a30','fabric',var=.3,scale=10),.004);box(0,-1.3,.012,2.6,1.6,.010,mat('#c89a58','fabric',var=.3,scale=12),.004);box(0,-1.3,.018,2.35,1.36,.010,mat('#7a2f2a','fabric',var=.3,scale=9),.004)
    if cd==1:
        from u_s22lib import cand,lbag,wrain
        wrain(ph,-3.4,-1.2,2.9,.4,3.2,40,day=day);wrain(ph,2.2,3.4,3.1,-.2,3.0,24,7,day=day)
        for i,(x,y,z,h) in enumerate(((-.62,.86,1.08,.16),(1.18,.80,1.08,.12),(2.02,.78,1.08,.15),(-1.42,.80,1.08,.10))):cand(x,y,z,h,ph,i,20 if not day else 6)
        cand(-2.05,-.35,0,.20,ph,7,14 if not day else 4,s=1.3);lbag(.52,.92,1.08,-8,.92,1,'#6e4224',1);[box(.98+.13*i,.62+.04*i,1.082,.10,.15,.003,mat('#efe6cc','fabric',var=.1),0,rot=(0,0,i*13-10)) for i in range(3)]
    if day:
        lamp(-9,7,5,5.0,'#ffe8c0',0,'SUN',look=(1,-1,0));lamp(-2.3,1.9,1.8,90,'#dcecff',1.2,'AREA',look=(.6,-1,.6));lamp(0,-4,3,90,'#ffe4c0',2.4,'AREA',look=(0,2,1.2))
    elif cd==1:lamp(0,-3.8,2.8,40,'#7f92e0',2,'AREA',look=(0,1.5,1.2));lamp(-2.3,2.7,1.8,26,'#8aa0e8',1,'AREA',look=(.4,-1,.4))
    else:
        lamp(-1.72,1.0,1.42,30,'#ffbe74',.08);lamp(.35,1.55,2.75,60,'#ffc684',.3,'SPOT',look=(.35,2.4,1.7),spot=95);lamp(0,-3.8,2.8,50,'#7f92e0',2,'AREA',look=(0,1.5,1.2));lamp(2.9,3.6,2.3,30,'#ffb468',.3);lamp(.2,.5,2.6,34,'#ffc890',.2)
    [ball(-2+(i*.77%4.2),-1+(i*.53%2.6),.9+(i*.41%1.5)+.05*math.sin(a2+i),.006,mat('#fff0c8','emit',emit=.7)) for i in range(16)]
LAMPS=[('lamp',(-1.72,1.0,1.4)),('keys',(.35,2.3,2.0)),('win',(-2.3,2.4,1.7))]
if __name__=='__main__':run2('u_dlob',build,(0,0,640,384),LAMPS,thr=6,feather=4)
