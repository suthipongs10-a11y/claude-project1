# ห้องเครื่อง: ตู้เซิร์ฟเวอร์สองแถวเป็นทางเดิน ไฟกะพริบ หมอกเย็นเรี่ยพื้น สายระโยง คอนโซลเข็น
from u_s17lib import *
CAM=(.0,-4.2,1.62);LOOK=(.05,2.0,1.10)
def rk(ph,seed):
    r=random.Random(seed);c=mat('#1b2126','metal',rough=.4,var=.12);u=mat('#2a333a','metal',rough=.38,var=.1);box(0,.42,0,.66,.86,2.12,c,.012)
    for j in range(17):
        z=.10+j*.115;k=r.random();box(0,-.022,z,.56,.03,.100,u,.005)
        if k<.55:
            for i in range(8):box(-.22+i*.050,-.040,z+.018,.036,.006,.062,mat('#141a1f','metal',rough=.5),0)
            for i in range(8):
                b=(int(ph*8)*(1+(i+j)%3)+i*3+j*5+seed)%8;box(-.22+i*.050,-.045,z+.084,.013,.004,.007,mat(TEAL if (i+j)%5 else AMB,'emit',emit=3.2 if b<4 else .2),0)
        elif k<.8:
            [box(-.24+i*.022,-.040,z+.02,.010,.004,.058,mat('#11161a','metal'),0) for i in range(16)];ball(.20,-.042,z+.05,.008,mat('#6fa8ff','emit',emit=round(10+6*math.sin(math.tau*ph+j),1)))
        else:
            for i in range(9):tube(sag((-.23+i*.048,-.045,z+.06),(-.20+i*.048,-.05,z-.02),-.03,6),.005,mat(['#3a7fd0','#e0a83a','#c84a4a','#58b080'][(i+seed)%4],'gloss',rough=.4))
    [box(s*.31,-.03,.04,.035,.04,2.05,mat('#39444c','metal',rough=.35),.004) for s in(-1,1)]
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=26,sky=NIGHT,exposure=1.25,seed=173)
    wl=mat('#36454c','wall',var=.14);st=mat('#7f8b90','metal',rough=.3);dk=mat('#15181c','gloss',rough=.35,var=.05);X=2.7;Y=4.4
    tiles(-3,3,-5,4.6,.6,('#4d5a5e','#475458','#536165'),'#20282b',rough=.18,seed=5);wall(Y,-X,X,0,2.9,wl);[box(s*(X+.05),-.2,0,.1,9.6,2.9,wl,0) for s in(-1,1)];box(0,-.2,2.9,6,9.8,.08,mat('#222b30','wall'),0)
    for s in(-1,1):
        for i in range(6):k=grp();rk(ph,i*7+(3 if s>0 else 0));endgrp(k,(s*1.30,-1.70+i*.86,0),90 if s<0 else -90)
    # รางสายบนเพดาน ไฟแถบ
    for s in(-1,1):
        box(s*1.45,1.2,2.46,.46,6.4,.03,st,0);[tube([(s*1.45+q*.05,-2,2.52),(s*1.45+q*.05,4.2,2.52)],.018,mat(['#3a7fd0','#e0a83a','#c84a4a','#58b080'][q%4],'gloss')) for q in range(-3,4)]
    for y in(-1.0,1.2,3.2):box(0,y,2.86,.16,1.3,.03,mat('#cfeaff','emit',emit=1.5 if y!=1.2 or int(ph*8)!=5 else .5),0);lamp(0,y,2.8,24,'#bfe4ff',(.2,1.2),'AREA',look=(0,y,0))
    # ท้ายทางเดิน: ประตูเหล็กมีช่องกระจก แผงควบคุมอุณหภูมิ
    box(0,Y-.06,0,1.0,.08,2.1,mat('#5f7076','metal',rough=.42,var=.15),.012);box(.22,Y-.11,1.35,.24,.02,.42,mat('#ffd9a0','emit',emit=1.1),.004);box(-.36,Y-.13,1.0,.05,.05,.20,st,.008);box(-.86,Y-.08,1.32,.30,.06,.40,dk,.010)
    def tmp(d,w,h):d.rectangle((0,0,w,h),fill=(8,26,30));d.text((22,18),'18°',font=F(80),fill=(94,224,192));[d.rectangle((20+i*26,140,38+i*26,148+6*((i+int(ph*8))%4)),fill=(255,180,90)) for i in range(6)]
    art(f'tp{int(ph*8)}',200,190,tmp,-.86,Y-.115,1.52,.25,.24,emit=2)
    # คอนโซลเข็นกลางทางเดิน จอบันทึก
    k=grp();box(0,0,.80,.66,.46,.035,st,.008);box(0,0,.18,.62,.42,.025,st,.006);[tube([(x,y,.06),(x,y,.82)],.014,st) for x in(-.30,.30) for y in(-.2,.2)];[ball(x,y,.04,.036,dk) for x in(-.30,.30) for y in(-.2,.2)];monitor(0,.10,1.01,.56,ph,'log','sv',0,2.0);box(0,-.12,.836,.38,.12,.018,dk,.006);box(-.05,0,.205,.40,.30,.13,mat('#2a333a','metal'),.008)
    [box(-.16+q*.08,-.155,.23,.05,.006,.07,mat('#4a565e','metal',rough=.3),.003) for q in range(4)];endgrp(k,(.42,.35,0),-14);lamp(.36,.18,1.25,7,'#9fd8ff',(.5,.3),'AREA',look=(.2,-2,1))
    # สายหล่น กล่องดิสก์เก่า
    tube([(-.98,-1.5,.02),(-.5,-1.1,.02),(-.62,-.4,.02),(-.1,.1,.02),(.2,.4,.02)],.014,mat('#3a7fd0','gloss'));k=grp();box(0,0,0,.46,.34,.24,mat('#a87c50','fabric',var=.15),.008);[box(-.15+q*.075,0,.10,.022,.24,.17,mat('#8f9a9e','metal',rough=.3),.003) for q in range(5)];endgrp(k,(-.62,-1.55,0),18)
    # หมอกเย็นเรี่ยพื้น
    for i in range(6):q=(ph+i/6)%1;mist_card(-.2+.5*math.sin(i*2.2+a2),-1.4+i*.85,.16+.04*math.sin(a2+i),2.6,.42,'#9fc8e0',.30*math.sin(q*math.pi)+.08,.55,seed=i)
    lamp(-2,-3.6,2.4,14,'#4f8fe0',1.2,'AREA',look=(-.6,0,1));lamp(1.2,-3.8,2.0,16,'#ffb070',1.0,'AREA',look=(.8,-.5,.9))
LAMPS=[('con',(.42,.4,1.17)),('door',(.22,4.3,1.56)),('left',(-.9,0,1.2)),('right',(.9,0,1.2))]
if __name__=='__main__':run2('u_srv',build,(0,0,640,384),LAMPS,thr=6,feather=4)
