# ห้องคืนหนังสือ: สายพานลำเลียงเดินไม่หยุด ช่องคืนหนังสือบนผนัง ม่านยางเส้น ถังคัดแยก เครื่องทำลายกระดาษ ไฟหมุนส้ม
from u_s14lib import *
CAM=(.35,-4.9,2.25);LOOK=(-.05,.6,1.15)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=28,sky=DAWN if day else NIGHT,exposure=.1 if day else 1.0,seed=82);r=random.Random(9)
    wl=mat('#9fae9e','wall',var=.2,scale=1.6);dado=mat('#4e6b62','wall',var=.25,scale=2);st=mat('#8b989a','metal',rough=.38,var=.25,scale=3);dk=mat('#262c30','metal',rough=.45,var=.2);yl=mat('#e0a82c','metal',rough=.45,var=.25);bl=mat('#1c1e22','fabric',var=.12,scale=20);rd=mat('#b8402f','gloss',rough=.4,var=.1)
    X=3.6;Y=2.1;sx0,sz0,sx1,sz1=-2.55,1.25,-1.15,1.95
    wall(Y,-X,X,0,3.4,wl,holes=[(sx0,sz0,sx1,sz1)]);box(1.23,Y-.012,0,4.75,.02,1.1,dado,0);box(-3.08,Y-.012,0,1.05,.02,1.1,dado,0);box(-1.85,Y-.012,0,1.4,.02,1.1,dado,0)
    for s in(-1,1):box(s*X,-.5,0,.2,6,3.4,wl,0)
    box(0,-.5,3.4,7.4,6,.1,mat('#8f988c','wall',var=.1),0);tiles(-3.7,3.7,-5,2.1,.45,('#5c625e','#646a66','#555b57'),'#2c302e',rough=.22,seed=6)
    # ช่องคืนหนังสือ กรอบเหล็ก บานพับ ม่านยาง ข้างนอกมีแสงถนน
    cx=(sx0+sx1)/2;frame(cx,Y-.03,sz0,sx1-sx0,sz1-sz0,st,.09,1,1,.14);box(cx,Y+.6,sz0-.3,2.4,.05,1.6,mat('#ffcfa0' if day else '#3f62b8','emit',emit=2.6 if day else .9),0)
    for i in range(9):
        q=.06*math.sin(a2+i*.8)*(1 if 2<i<7 else .4);cloth(cx-.62+i*.155,Y-.06-abs(q),sz1,.145,.52,mat('#30403c','gloss',rough=.4,var=.1),ph,.012,.5,i)
    # สายพานลาดลงจากช่อง แล้วยาวไปขวา หนังสือวิ่ง
    L=[(cx,Y-.1,1.22),(cx,.75,.92)];W=.92;n=14
    for s in(-1,1):tube([(cx+s*W/2,Y-.08,1.27),(cx+s*W/2,.35,.96)],.04,yl)
    mesh([(cx-W/2,Y-.05,1.21),(cx+W/2,Y-.05,1.21),(cx+W/2,.3,.90),(cx-W/2,.3,.90)],[(0,1,2,3)],bl)
    for i in range(n):
        t=((i+ph)/n);y=Y-.1-t*1.7;z=1.225-t*.305;box(cx,y,z-.004,W-.04,.018,.012,dk,0,rot=(10,0,0))
    by=.0;x0,x1=-2.9,2.35;bz=.80
    box((x0+x1)/2,by,bz-.12,x1-x0,.96,.12,dk,.02);box((x0+x1)/2,by,bz,x1-x0,.86,.02,bl,.006)
    for s in(-1,1):box((x0+x1)/2,by+s*.48,bz-.1,x1-x0,.05,.2,yl,.012)
    m=26
    for i in range(m):
        t=(i+ph*2)/m%1;box(x0+t*(x1-x0),by,bz+.02,.02,.84,.008,dk,0)
    for x in(-2.6,-.9,.8,2.1):
        for s in(-.4,.4):box(x,by+s,0,.07,.07,bz-.1,st,.006)
        box(x,by,.2,.05,.8,.05,st,0)
    for x in(x0,x1):cyl(x,by,bz-.09,.1,.9,st,rot=(90,0,0),seg=24)
    # หนังสือบนสายพาน ระยะห่างเท่ากัน วนต่อเนื่อง
    BC=('#8a2f2a','#2f5f7a','#c49a48','#4a6a3a','#6a4a7a')
    for i in range(5):
        x=x0+.35+((i+ph)/5)*(x1-x0-.55)*1.0;random.seed(i);c=BC[0];h=.045;box(x,by-.08+.10*math.sin(i*2.1*0),bz+.028,.30,.23,h,mat(c,'fabric',var=.1,scale=8),.006,rot=(0,0,12));box(x+.004,by-.084,bz+.036,.29,.225,h*.62,mat('#efe6cc','wall',var=.04),0,rot=(0,0,12))
    # ถังคัดแยกปลายสายพาน เต็มหนังสือ
    for k,(gx,gy,c) in enumerate(((2.85,-.2,'#2f6a86'),(2.9,-1.15,'#a8402f'))):
        g=mat(c,'gloss',rough=.4,var=.12);box(gx,gy,.12,.8,.72,.05,g,.01)
        for s in(-1,1):box(gx+s*.39,gy,.12,.03,.72,.58,g,.01);box(gx,gy+s*.35,.12,.8,.03,.58,g,.01)
        for i in range(9):box(gx+r.uniform(-.24,.24),gy+r.uniform(-.2,.2),.5+i*.022,.3,.21,.045,mat(r.choice(blib.BOOKC),'fabric',var=.1,scale=8),.005,rot=(r.uniform(-14,14),r.uniform(-14,14),r.uniform(0,180)))
        for a in(-.33,.33):
            for b in(-.3,.3):ball(gx+a,gy+b,.06,.06,dk)
    # ชั้นพักหนังสือด้านหลังขวา
    rack(1.0,1.82,0,2.1,2.25,5,mat('#6d7a78','metal',rough=.45,var=.25),seed=6,d=.42)
    pile(.5,1.8,2.25,4,.34,.25,.05,seed=3);box(1.45,1.8,2.25,.5,.36,.3,mat('#b08a5a','wall',var=.2),.01);tube([(1.45-.25,1.615,2.4),(1.45+.25,1.615,2.4)],.012,mat('#d8c89a','wall',var=0))
    # เครื่องทำลายกระดาษ ถุงเศษกระดาษ
    qx,qy=-1.75,-1.15;box(qx,qy,0,.56,.42,.62,mat('#3a444a','gloss',rough=.35,var=.1),.03);box(qx,qy,.62,.6,.46,.16,mat('#20262a','gloss',rough=.3),.03);box(qx,qy-.02,.775,.42,.02,.008,mat('#0a0c0e','gloss'),0);box(qx,qy-.225,.08,.4,.01,.42,mat('#9ab4b8','glass'),0)
    q=.5+.5*math.sin(a2);ball(qx+.22,qy-.23,.72,.016,mat('#58ff9a','emit',emit=2+7*q));box(qx-.04,qy-.02,.77,.3,.006,.13,mat('#d86a58','wall',var=.05),0,rot=(-10,0,0))
    pc=[mat(c,'wall',var=0) for c in('#f0e8d4','#d86a58','#e6dcc0','#c84a3c')]
    for i in range(90):
        a=r.uniform(0,6.28);d=abs(r.gauss(0,.26));box(qx+.25+math.cos(a)*d,qy-.42+math.sin(a)*d*.5,.005+r.uniform(0,.05),.10,.007,.004,r.choice(pc),0,rot=(r.uniform(-30,30),r.uniform(-25,25),r.uniform(0,180)))
    for i in range(60):box(qx+r.uniform(-.17,.17),qy-.19+r.uniform(0,.05),.10+r.uniform(0,.24),.09,.007,.004,r.choice(pc),0,rot=(r.uniform(-60,60),r.uniform(-60,60),r.uniform(0,180)))
    # แผงปุ่มควบคุมสายพาน ไฟหมุนส้มบนเสา สายไฟ
    box(-.35,Y-.07,1.35,.5,.12,.66,st,.02)
    for i,(c,e) in enumerate((('#3fd07a',5),('#d8463a',1.5),('#f0c040',1.2))):cyl(-.5+i*.15,Y-.14,1.86,.035,.04,mat(c,'emit',emit=e),rot=(90,0,0),seg=16)
    box(-.35,Y-.135,1.46,.34,.01,.2,mat('#1c2a2e','gloss'),.004)
    for i in range(6):box(-.49+i*.055,Y-.142,1.49,.035,.004,.03+.10*abs(math.sin(a2+i*.9)),mat('#5fe0a0','emit',emit=2.4),0)
    tube([(-.35,Y-.05,2.02),(-.35,Y-.05,2.46)],.018,bl);tube([(-.35,Y-.05,2.7),(-.35,Y-.05,3.4)],.018,bl);tube([(-.1,Y-.05,1.5),(-.0,Y-.05,.9),(-.0,.6,.7)],.02,bl)
    lx,lz=-.35,2.55;cyl(lx,Y-.12,lz-.1,.10,.1,dk,seg=24);cyl(lx,Y-.12,lz,.085,.16,mat('#ff9a30','emit',emit=1.8),seg=24,bev=.02);co=(math.cos(a2),math.sin(a2))
    for s in(1,-1):lamp(lx+.14*co[0]*s,Y-.24+.0*co[1],lz+.08,16*(.35+.65*max(0,s*co[0])),'#ff9430',.05,'SPOT',look=(lx+3*co[0]*s,Y-.24-1.2*abs(co[1]),lz-.4),spot=75)
    # ป้ายสัญลักษณ์ห้ามปีน (ไม่มีตัวหนังสือ)
    ring(-3.05,Y-.03,1.75,.17,.018,rd);cyl(-3.05,Y-.02,1.75,.17,.01,mat('#efe9d8','gloss',rough=.5),rot=(90,0,0),seg=36);tube([(-3.17,Y-.045,1.87),(-2.93,Y-.045,1.63)],.015,rd);ball(-3.03,Y-.04,1.84,.026,dk,(1,.3,1));tube([(-3.04,Y-.038,1.81),(-3.07,Y-.038,1.73),(-3.02,Y-.038,1.67)],.016,dk)
    for x in(-1.6,1.7):tubelight(x,.3,3.32,1.4,(2.6 if not day else 2.0),0,(30 if not day else 26)*(1 if x>0 else .82+.18*math.cos(a2*2)),'#cfe6dc')
    if day:lamp(cx,Y-.25,1.6,30,'#ffb888',(1.2,.6),'AREA',look=(cx+.6,-1,.6));lamp(1,-4.4,3,80,'#cfe0ff',2.6,'AREA',look=(0,1,1))
    else:lamp(cx,Y-.25,1.6,14,'#6f94ff',(1.2,.6),'AREA',look=(cx+.6,-1,.6));lamp(-3,-3.8,2.8,20,'#5f7ce0',1.6,'AREA',look=(-1,1,.8));lamp(3,-3.6,2.8,24,'#ffb878',1.4,'AREA',look=(1.5,.6,.8))
LAMPS=[('flap',(-1.85,2.0,1.6)),('beacon',(-.35,1.98,2.63)),('tube',(1.7,.3,3.3)),('shred',(-1.53,-1.38,.72)),('panel',(-.35,1.96,1.56)),('belt',(0,0,.85))]
if __name__=='__main__':run2('u_slot',build,(20,20,560,280),LAMPS,thr=6,feather=8)
