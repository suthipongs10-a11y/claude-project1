# งานหอพัก: เคาน์เตอร์รับเรื่อง แผงกุญแจทุกหอ ตู้เอกสาร โต๊ะการเงิน พัดลมเพดาน แท่นตราประทับ ถุงขนมวางบนเคาน์เตอร์
from blib import *
from u_s13lib import *
CAM=(.1,-4.9,1.95);LOOK=(.05,.9,1.32)
def key(x,y,z,c,a,m):
    ring(x,y,z-.02,.017,.004,m);s=math.sin(a);box(x+s*.02,y,z-.105,.011,.006,.08,m,0,rot=(0,-math.degrees(a),0));box(x+s*.02+.008,y,z-.1,.014,.005,.012,m,0)
    if c:box(x-.022,y-.006,z-.098,.03,.006,.05,c,.006)
def build(ph=0,day=False):
    a2=math.tau*ph
    if day:scene(cam=CAM,look=LOOK,lens=29,sky=('#7ab4ea','#e8eee8',1.1),exposure=-.05,seed=71)
    else:scene(cam=CAM,look=LOOK,lens=29,sky=('#121b40','#3c4a80',.8),exposure=.5,seed=71)
    r=random.Random(12)
    wl=mat('#d2c49a','wall',var=.16,scale=1.2);dado=mat('#7d9a80','wall',var=.22,scale=2);wd=mat('#8a5832','wood',rough=.32,var=.3,scale=3);wd2=mat('#5e3a22','wood',var=.3,scale=3);st=mat('#8c9a9c','metal',rough=.4,var=.2,scale=3);gs=mat('#7a8f8c','metal',rough=.45,var=.22,scale=3);br=mat('#dcb860','metal',rough=.25,var=.1);pp=mat('#efe9d8','wall',var=.05)
    X=3.5;wx0,wx1,wz0,wz1=1.55,3.0,1.45,2.65
    wall(2.4,-X,X,0,3.5,wl,holes=[(wx0,wz0,wx1,wz1)]);box(0,2.385,0,2*X,.02,1.05,dado,0);box(0,2.37,1.05,2*X,.035,.05,wd2,.006)
    box(-X,0,0,.2,7,3.5,wl,0);box(X,0,0,.2,7,3.5,wl,0);box(0,0,3.5,7.4,7,.12,mat('#c8c0a8','wall',var=.1),0);box(0,-6,0,8,.2,5,mat('#806c50','wall'),0)
    tiles(-3.6,3.6,-4.4,2.4,.5,('#a08a70','#a99378','#968066'),'#5e5040',rough=.2,seed=8)
    # หน้าต่างมู่ลี่
    cx=(wx0+wx1)/2;frame(cx,2.4,wz0,wx1-wx0,wz1-wz0,wd2,.07,2,1,.16);box(cx,2.28,wz0-.12,1.7,.2,.05,wd2,.01)
    for i in range(13):box(cx,2.44,wz1-.06-i*.05,wx1-wx0,.035,.004,mat('#e8e0c8','wall',var=0),0,rot=(24,0,0))
    city(y=18,x0=1,x1=14,base=-4,hmin=5,hmax=8,seed=6,lit=0 if day else .3,color='#94a6ba' if day else '#1a2344')
    for i in range(4):leaves(3.0+i*.7,6,1.5+(i%2)*.2,.6,.45,260,.1,('#4c7c44','#649050') if day else ('#0e1c18','#162a22'),seed=i+4,sway=.03*math.sin(a2+i))
    # แผงกุญแจใหญ่ สิบเอ็ดคอลัมน์
    kx,kz=-.55,1.42;box(kx,2.35,kz,1.75,.06,1.22,wd2,.014);box(kx,2.315,kz+.05,1.64,.02,1.12,mat('#c8a46c','wood',var=.22,scale=4),0)
    tc=[mat(c,'gloss',rough=.4,var=0) for c in('#d8463a','#3a88c8','#f0c840','#5aa872','#f0ecdc','#9a6aaa')]
    for j in range(5):
        box(kx,2.3,kz+1.0-j*.215,1.6,.012,.018,wd2,0)
        for i in range(12):
            x=kx-.72+i*.131;z=kz+.985-j*.215;tube([(x,2.3,z),(x,2.265,z),(x,2.262,z+.014)],.005,br)
            if (i*7+j*5)%11 not in(3,8):key(x,2.27,z,tc[j],r.uniform(-.2,.2)+.04*math.sin(a2+i+j)*(1 if (i+j)%4==0 else 0),br)
    # ป้ายเปล่าเหนือแผง นาฬิกา ปฏิทินเปล่า กระดานประกาศ
    box(kx,2.36,2.76,1.1,.03,.2,mat('#2f5a52','gloss',rough=.4,var=.1),.01);box(kx,2.34,2.83,.8,.004,.05,mat('#e8dcb0','wall',var=0),0)
    clock(.98,2.36,2.62,.19,10,9,a2)
    box(.98,2.375,1.6,.5,.02,.62,mat('#e8e0cc','wall',var=.04),.004);box(.98,2.36,2.06,.5,.01,.14,mat('#c04a38','gloss',rough=.5),.004)
    for i in range(7):
        for j in range(4):box(.79+i*.063,2.362,1.64+j*.09,.03,.004,.03,mat('#56607a' if (i+j*7)%7 else '#c04a38','wall',var=0),0)
    # ตู้เอกสารเหล็กซ้าย ลิ้นชักเปิดหนึ่ง
    for k in range(3):
        x=-3.02+k*.56;hh=1.42;box(x,2.05,0,.54,.62,hh,gs,.012)
        for j in range(4):
            op=.26 if (k==1 and j==2) else 0
            box(x,1.725-op,.06+j*.34,.48,.03,.3,mat('#6c827f','metal',rough=.42,var=.2),.008);box(x,1.7-op,.24+j*.34,.16,.03,.03,br,.006);box(x,1.706-op,.3+j*.34,.12,.006,.045,pp,0)
            if op:
                for s in(-1,1):box(x+s*.225,1.86-op/2-.0,.09+j*.34,.02,.3+op,.24,gs,0)
                for q in range(7):box(x,1.77-op+q*.05,.12+j*.34,.4,.012,.27+.02*(q%3),mat(('#e0c890','#d8b870','#efe6cc')[q%3],'wall',var=.05),0)
    books(-3.26,-2.5,2.1,1.42,.32,.24,3);pile(-2.24,2.05,1.42,6,.36,.27,.04,['#d8b870','#efe6cc','#c87850','#8aa0a0'],4,.02,6)
    box(-1.86,2.05,1.42,.4,.36,.26,mat('#b08a5a','wall',var=.2),.008);plant(-2.7,2.05,1.74,.6,5) if False else None
    # โต๊ะการเงิน จอ เครื่องคิดเลข โคม ลิ้นชัก
    tx,ty=2.05,1.45;box(tx,ty,.74,1.7,.75,.05,wd,.012);box(tx-.52,ty,.0,.5,.66,.74,wd2,.008)
    for j in range(3):box(tx-.52,ty-.345,.06+j*.225,.44,.03,.2,wd,.008);box(tx-.52,ty-.372,.15+j*.225,.14,.02,.02,br,.004)
    cyl(tx-.36,ty-.37,.63,.014,.012,br,rot=(90,0,0),seg=12)
    for y in(-.32,.32):box(tx+.8,ty+y,0,.06,.06,.74,wd2,.008)
    box(tx+.14,ty+.12,.79,.26,.2,.02,mat('#2a2e32','gloss'),.01);box(tx+.14,ty+.16,.8,.05,.04,.16,mat('#2a2e32','gloss'),.006);box(tx+.14,ty+.14,.92,.64,.05,.42,mat('#2a2e32','gloss',rough=.4),.014);box(tx+.14,ty+.112,.95,.58,.006,.35,mat('#6aa8c0' if day else '#4a90b0','emit',emit=.5 if day else 1.5),0)
    for i in range(6):
        for j in range(4):box(tx-.06+j*.13,ty+.107,1.0+i*.045,.1,.002,.018,mat('#d8ecf4' if i==5 else '#8cc4d8','emit',emit=.5 if day else 1.4),0)
    box(tx+.12,ty-.16,.79,.46,.16,.022,mat('#d8d4c4','gloss',rough=.5),.008);box(tx-.34,ty-.12,.79,.16,.22,.03,mat('#38424a','gloss',rough=.4),.01,rot=(0,0,8))
    for i in range(12):box(tx-.385+(i%3)*.043,ty-.18+(i//3)*.04,.82,.03,.026,.008,mat('#e0dccc' if i%5 else '#e07840','gloss'),0,rot=(0,0,8))
    lx=tx+.66;cyl(lx,ty+.1,.79,.09,.025,br,seg=24);tube([(lx,ty+.1,.8),(lx+.06,ty+.1,1.05),(lx-.08,ty,1.24)],.012,br);cyl(lx-.12,ty-.03,1.17,.12,.1,mat('#2f6a5a','gloss',rough=.3),r2=.05,seg=28,rot=(0,24,0));ball(lx-.14,ty-.05,1.14,.04,mat('#ffe0a8','emit',emit=.4 if day else 22))
    if not day:lamp(lx-.16,ty-.08,1.08,20,'#ffb860',.06)
    pile(tx+.5,ty-.2,.79,4,.24,.3,.02,['#efe9d8','#e8dfc8','#f4f0e4'],8,.012,7);mug(tx-.62,ty-.1,.79,'#5a8a9a',.042)
    box(tx+.05,.72,.42,.46,.44,.07,mat('#4a5a64','fabric',var=.15),.03);box(tx+.05,.5,.52,.44,.07,.52,mat('#4a5a64','fabric',var=.15),.03);cyl(tx+.05,.72,.1,.03,.34,st,seg=12)
    for i in range(5):a=i*math.tau/5;tube([(tx+.05,.72,.12),(tx+.05+math.cos(a)*.27,.72+math.sin(a)*.27,.05)],.018,st)
    cloth(tx+.05,.45,1.04,.4,.42,mat('#d88a78','fabric',var=.1,scale=9),0,.008,2,3)# เสื้อคลุมพาดพนัก
    # เคาน์เตอร์ด้านหน้า
    cy=-.75;box(-.35,cy,0,5.0,.5,.98,wd2,.015);box(-.35,cy-.02,.98,5.2,.66,.055,wd,.016)
    for i in range(7):box(-2.53+i*.73,cy-.26,.12,.6,.02,.74,mat('#7a4c2c','wood',rough=.35,var=.25,scale=3),.014)
    box(-.35,cy-.27,0,5.0,.04,.09,mat('#22201c','gloss'),0);box(-.35,cy-.33,.985,5.18,.015,.02,br,0)
    T=1.036
    # แท่นตราประทับหมุน หมึก กระดิ่ง
    sx=-1.95;cyl(sx,cy,T,.13,.025,st,seg=28);cyl(sx,cy,T,.012,.3,br,seg=10);cyl(sx,cy,T+.27,.12,.015,br,seg=28)
    for i in range(6):a=i*math.tau/6+.3+.04*math.sin(a2);x,y=sx+math.cos(a)*.11,cy+math.sin(a)*.11;cyl(x,y,T+.05,.02,.05,mat('#a8382c' if i%2 else '#2f4a7a','gloss',rough=.4),seg=12);cyl(x,y,T+.1,.013,.12,wd,seg=10,r2=.018);ball(x,y,T+.235,.021,wd)
    box(sx+.3,cy-.05,T,.18,.13,.03,mat('#2a2e34','gloss'),.01);box(sx+.3,cy-.05,T+.03,.14,.09,.004,mat('#8a2f38','fabric',var=.1),0)
    cyl(-1.18,cy-.1,T,.075,.018,mat('#22201c','gloss'),seg=24);ball(-1.18,cy-.1,T+.02,.066,br,(1,1,.75));cyl(-1.18,cy-.1,T+.07,.011,.02,br,seg=10)
    # สมุดทะเบียนเปิด ปากกามีสาย กล่องแบบฟอร์ม
    bx=-.55
    box(bx,cy-.04,T,.66,.42,.014,mat('#2c4438','fabric',var=.2),.004)
    for s in(-1,1):
        box(bx+s*.155,cy-.04,T+.014,.3,.38,.016,pp,.005)
        for i in range(9):box(bx+s*.155,cy+.1-i*.034,T+.031,.26*(1 if i<8-2*(s>0)*2 else .35),.004,.001,mat('#46507a','wall',var=0),0)
    tube([(bx+.2,cy-.2,T+.04),(bx+.33,cy-.1,T+.045)],.008,mat('#2a2e34','gloss'));tube(sag((bx+.33,cy-.1,T+.045),(bx+.52,cy+.12,T+.1),.06,12),.003,br);cyl(bx+.52,cy+.12,T,.025,.1,br,seg=12)
    for i,c in enumerate(('#e6b8a0','#a8c8b8','#efe0a8')):
        box(.42+i*.27,cy+.08,T,.24,.3,.05,st,.006);box(.42+i*.27,cy+.08,T+.05,.21,.27,.02+.01*i,mat(c,'wall',var=.04),.004)
    q=.5+.5*math.sin(a2);mesh([(.57,cy-.05,T+.074),(.81,cy-.05,T+.074),(.81,cy+.12,T+.075),(.57,cy+.12,T+.075),(.56,cy+.22,T+.085+.035*q),(.8,cy+.22,T+.08+.05*q)],[(0,1,2,3),(3,2,5,4)],pp,True)
    # ถุงขนมกระดาษ แก้วชา จาน
    gx=1.45;pb=mat('#c89a64','wall',rough=.8,var=.2,scale=6)
    vs=[]
    for j in range(7):
        z=j/6
        for i in range(16):
            a=i*math.tau/16;sq=max(abs(math.cos(a)),abs(math.sin(a)));w=.13/sq*(1-.06*z);d=.085/sq*(1-.35*z*z)
            vs.append((gx+math.cos(a)*w+.006*math.sin(i*3+j*2),cy-.06+math.sin(a)*d,T+z*.34+(.012*math.sin(i*2.1) if j==6 else 0)))
    mesh(vs,[(j*16+i,j*16+(i+1)%16,(j+1)*16+(i+1)%16,(j+1)*16+i) for j in range(6) for i in range(16)]+[tuple(range(96,112))],pb,False);box(gx,cy-.068,T+.3,.255,.12,.045,pb,.012)
    cyl(gx+.32,cy-.1,T,.11,.012,mat('#e8ece8','gloss',rough=.2),r2=.14,seg=32)
    for i in range(4):ball(gx+.32+math.cos(i*1.57)*.05,cy-.1+math.sin(i*1.57)*.045,T+.035,.045,mat('#d8a058','fabric',var=.25,scale=20),(1,1,.62));ball(gx+.32+math.cos(i*1.57)*.05,cy-.1+math.sin(i*1.57)*.045,T+.063,.01,mat('#b8382c','gloss'))
    # ไม้แขวนบัตรคิว กระจกกั้นเตี้ย
    # พัดลมเพดาน
    fx,fy,fz=.15,.55,2.98;cyl(fx,fy,3.12,.02,.4,st,seg=10);cyl(fx,fy,fz,.14,.13,mat('#e8e2cc','gloss',rough=.4),seg=32,bev=.03);cyl(fx,fy,fz-.05,.06,.05,br,seg=20)
    for k in range(3):
        a=ph*math.tau/3+k*math.tau/3+.35;c,s=math.cos(a),math.sin(a);vs=[]
        for d,w in((.13,.05),(.34,.07),(.95,.085),(1.04,.05)):vs+=[(fx+c*d-s*w,fy+s*d+c*w,fz+.05),(fx+c*d+s*w,fy+s*d-c*w,fz+.085)]
        mesh(vs,[(0,1,3,2),(2,3,5,4),(4,5,7,6)],mat('#d8cfae','gloss',rough=.45,var=.1))
    # โคมนีออน
    for x in(-2.1,2.2):box(x,.9,3.42,1.3,.16,.05,mat('#d4d8d0','metal'),.01);box(x,.9,3.4,1.2,.09,.03,mat('#f4f8ff','emit',emit=3 if day else .4),0)
    # ต้นไม้กระถาง ตู้กดบัตร ม้านั่งรอ
    plant(-3.05,-.2,0,1.9,8,'#b86a3a');box(3.0,-.55,0,.36,.34,1.05,st,.02);box(3.0,-.73,.72,.26,.02,.2,mat('#2a3a3e','gloss'),.006);ball(3.0,-.745,.6,.035,mat('#d8463a','emit',emit=.8))
    if day:
        lamp(8,12,8,4.0,'#fff0d0',0,'SUN',look=(1.0,0,.8));lamp(cx,2.2,2.1,40,'#fff6e4',(1.3,1.1),'AREA',look=(0,-1,.7))
        for x in(-2.1,2.2):lamp(x,.9,3.34,46,'#fff6e6',(1.2,.2),'AREA',look=(x,.9,0))
        lamp(0,-4.6,3.0,75,'#fff4e0',3,'AREA',look=(0,1,1))
    else:
        lamp(cx,2.2,2.2,18,'#7f9cf0',(1.3,1.1),'AREA',look=(.2,-1,.4));lamp(-.5,.7,3.1,46,'#ffc988',.7,'AREA',look=(-.6,2.2,1.6));lamp(-1.2,-3.0,2.9,34,'#ffbf80',1.6,'AREA',look=(-.4,-.6,.9));lamp(-2.9,-3,2.6,14,'#7088d8',1.6,'AREA',look=(-2.4,1.4,.8));lamp(2.6,-3.4,2.4,12,'#7890e0',1.6,'AREA',look=(2,.2,.7))
LAMPS=[('fan',(.15,.55,3.0)),('lamp',(2.57,1.4,1.14)),('clock',(.98,2.36,2.62)),('screen',(2.19,1.56,1.12)),('keys',(-.55,2.3,2.0)),('win',(2.27,2.4,2.05))]
if __name__=='__main__':run2('u_regis',build,(10,0,600,230),LAMPS,thr=6,feather=8)
