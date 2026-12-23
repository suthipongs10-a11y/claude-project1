# ตัวช่วยของฉากเพจรู้ก่อน (s15): รถรางจันทร์เจ้า ราง เสาไฟ ป้ายไฟหน้าเพจ (ไม่มีตัวหนังสือที่อ่านได้) เทียน พวงดอกไม้
from blib import *
from u_s13lib import *
import blib
NIGHT=('#0a1230','#2a3a6a',.7);DAY=('#5f9ad8','#dcebf0',1.05)
CREAM='#f1e6cc';MOON='#f4c25a';NAVY='#22345e'
def crescent(x,y,z,R,m,rot=(90,0,0)):
    # พระจันทร์เสี้ยวแบน หันหน้าเข้ากล้อง
    n=22;vs=[];fs=[]
    for i in range(n+1):
        a=math.pi*(.28+1.44*i/n);b=math.pi*(.28+1.44*i/n);o=(math.cos(a)*R,math.sin(a)*R);q=(R*.36+math.cos(b)*R*.78,math.sin(b)*R*.78)
        k=min(1,min(i,n-i)/3);q=(o[0]*(1-k)+q[0]*k,o[1]*(1-k)+q[1]*k);vs+=[(x+o[0],y,z+o[1]),(x+q[0],y,z+q[1])]
    for i in range(n):a=i*2;fs.append((a,a+1,a+3,a+2))
    return mesh(vs,fs,m)
def tram(lit=1,head=0,day=False,open_=0,beacon=0):
    # รถรางเล็กไร้คนขับ ยาวตามแกน x หน้ารถอยู่ทาง +x ด้านประตูอยู่ -y ฐานล้อที่ z=0
    cr=mat(CREAM,'gloss',rough=.2,var=.05,scale=2);nv=mat(NAVY,'gloss',rough=.22,var=.08);yl=mat(MOON,'gloss',rough=.25,var=.05);dk=mat('#14181e','gloss',rough=.3,var=.05);gl=mat('#16263a','gloss',rough=.04,var=0);ch=mat('#b4bec4','metal',rough=.22);rb=mat('#17181b','fabric',var=.1)
    L=2.05;hw=.88
    def shell(prof,m,ins=.12):
        n=len(prof);vs=[]
        for y,k in((-hw,0),(-hw+ins,1),(hw-ins,1),(hw,0)):
            for x,z in prof:cx=x*(1-.015*(1-k));vs.append((cx,y,z if k or z<1.9 else z-.10))
        fs=[tuple(range(n)),tuple(range(4*n-1,3*n-1,-1))]
        for a in range(3):
            for i in range(n):j=(i+1)%n;fs.append((a*n+i,(a+1)*n+i,(a+1)*n+j,a*n+j))
        o=mesh(vs,fs,m);o.modifiers.new('b','BEVEL').width=.035;return o
    shell([(-L,.22),(-L-.05,.5),(-L-.02,.92),(L+.02,.92),(L+.05,.5),(L,.22)],nv)          # กระโปรงล่างสีกรม
    shell([(-L-.02,.90),(-L+.02,1.08),(L-.02,1.08),(L+.02,.90)],yl,.05)                   # คาดเหลือง
    shell([(-L+.10,2.12),(-L+.2,2.34),(-L+.6,2.42),(L-.6,2.42),(L-.2,2.34),(L-.10,2.12)],cr) # หลังคา
    inn=mat('#ffe2ac','emit',emit=(.35 if day else 2.4)*lit) if lit else mat('#2a3442','wall',var=.1)
    box(0,.5,1.02,3.7,.02,1.1,mat('#d8c8a2' if lit else '#28323e','wall',var=.1),0);box(0,-.1,2.10,3.5,1.2,.02,inn,0);box(0,-.1,.96,3.8,1.4,.04,mat('#4a5460','wall'),0)
    for x in(-1.25,-.35,.95):
        box(x,.28,1.0,.72,.34,.18,mat('#2f7d86','fabric',var=.15),.04);box(x,.44,1.14,.72,.09,.48,mat('#2f7d86','fabric',var=.15),.04)
    for x in(-1.7,-.8,.3,1.4):tube([(x,-.2,.98),(x,-.2,2.1)],.016,yl)
    for x in(-1.4,-.55,.75):tube([(x,-.12,2.05),(x,-.12,1.86)],.008,rb);ring(x,-.12,1.80,.055,.012,cr)
    # เสากรอบ และกระจก
    for s in(-1,1):
        for x in(-L+.08,-.9,.02,1.02,L-.08):box(x,s*(hw-.05),1.06,.07,.05,1.1,cr,.012)
        box(0,s*(hw-.05),1.06,3.95,.05,.05,cr,.01)
    gx=bpy.data.materials.new('gx');gx.use_nodes=True;p=gx.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(*hx('#9fc0d8'),1);p.inputs['Roughness'].default_value=.03;p.inputs['Alpha'].default_value=.14
    for a,b in((-L+.12,-.94),(-.86,-.02),(1.06,L-.12)):box((a+b)/2,-hw+.03,1.10,b-a,.008,1.0,gx,0)
    # ประตูคู่
    for i,x in enumerate((.27,.77)):
        dx=(x-.24*open_ if i==0 else x+.24*open_);box(dx,-hw-.005,.36,.47,.03,1.72,cr if False else mat('#e6dabd','gloss',rough=.25,var=.05),.012);box(dx,-hw-.024,.98,.36,.01,.98,gl if not lit else mat('#c8a870','emit',emit=.30 if not day else .1),0);tube([(dx+(.17 if i==0 else -.17),-hw-.045,.75),(dx+(.17 if i==0 else -.17),-hw-.045,1.2)],.012,ch)
    # หน้ารถ: กระจกโค้ง แถบไฟหน้ารูปรอยยิ้ม กันชน
    for s,xx in((1,L),(-1,-L)):
        mesh([(xx+s*.0,-hw+.1,1.08),(xx+s*.0,hw-.1,1.08),(xx-s*.10,hw-.14,2.12),(xx-s*.10,-hw+.14,2.12)],[(0,1,2,3) if s>0 else (3,2,1,0)],gl)
        box(xx+s*.05,0,.24,.10,1.5,.17,dk,.035)
        e=(16 if head else .05) if s>0 else (5 if lit else .05);c='#fff4d8' if s>0 else '#ff4a3a'
        for t in(-1,1):box(xx+s*.055,t*.62,.60,.03,.30,.07,mat(c,'emit',emit=e) if e>.1 else mat('#8a9098' if s>0 else '#5a1e1c','gloss',rough=.1),.014)
        tube([(xx+s*.06,-.44,.60),(xx+s*.065,-.2,.52),(xx+s*.065,.2,.52),(xx+s*.06,.44,.60)],.012,mat(c,'emit',emit=e*.5) if e>.1 else dk)
    crescent(-1.0,-hw-.008,.57,.17,yl);[ball(-1.0+a,-hw-.008,.57+b,.018,yl,(1,.2,1)) for a,b in((.24,.1),(.34,-.02),(.44,.12))]
    crescent(1.45,-hw-.008,.57,.10,yl)
    # ล้อครึ่งซ่อน เซนเซอร์บนหลังคา เสารับไฟ
    for x in(-1.35,1.35):
        for s in(-1,1):cyl(x,s*.78,.20,.20,.12,mat('#6a7278','metal',rough=.3),rot=(90,0,0),seg=30,bev=.01);cyl(x,s*.845,.2,.07,.02,dk,rot=(90,0,0),seg=16)
    box(0,0,2.42,1.7,.9,.10,mat('#c9c2ac','gloss',rough=.3),.03);cyl(L-.45,0,2.40,.11,.13,dk,seg=24,bev=.02);cyl(-L+.45,0,2.40,.08,.10,dk,seg=24,bev=.02)
    if beacon:ball(L-.45,0,2.57,.05,mat('#ffb030','emit',emit=beacon))
    if lit and not day:lamp(0,-.15,2.0,34*lit,'#ffd898',(3.0,.8),'AREA',look=(0,-.2,0));lamp(.1,-1.25,1.5,9*lit,'#ffc878',.4)
def rails(pts,m,sl=None,z=.02,g=.62,w=.035):
    # รางคู่ตามแนวจุด (x,y) กับไม้หมอน
    P=pts;n=len(P);out=[]
    for s in(-1,1):
        l=[]
        for i in range(n):
            a=P[max(0,i-1)];b=P[min(n-1,i+1)];dx,dy=b[0]-a[0],b[1]-a[1];q=math.hypot(dx,dy) or 1;l.append((P[i][0]-dy/q*g*s,P[i][1]+dx/q*g*s,z))
        tube(l,w,m);out.append(l)
    if sl:
        acc=0;last=P[0]
        for i in range(1,n):
            acc+=math.hypot(P[i][0]-last[0],P[i][1]-last[1]);last=P[i]
            if acc>.55:acc=0;a=P[i-1];ang=math.degrees(math.atan2(P[i][1]-a[1],P[i][0]-a[0]));box(P[i][0],P[i][1],z-.09,.2,g*2+.5,.07,sl,.01,rot=(0,0,ang))
    return out
def post(x,y,h,power,on=1,arm=.7,col='#ffc070',m=None,day=False,face=1):
    # เสาไฟทางเดิน แขนโค้ง โคมกลม
    m=m or mat('#26343a','metal',rough=.4,var=.2);cyl(x,y,0,.09,.28,m,seg=16,bev=.02);cyl(x,y,.28,.045,h-.28,m,r2=.035,seg=14)
    tube([(x,y,h),(x+face*arm*.3,y,h+.18),(x+face*arm*.7,y,h+.2),(x+face*arm,y,h+.08)],.025,m);bx=x+face*arm;cyl(bx,y,h-.06,.17,.13,m,r2=.05,seg=26);ball(bx,y,h-.09,.085,mat('#ffe0a4','emit',emit=0.4 if day else 26*on))
    if not day and on:lamp(bx,y,h-.24,power*on,col,.1)
    return(bx,y,h-.09)
def feed(x,y,z,w,h,ph=0,e=2.2,scroll=0,seed=0):
    # หน้าเพจบนจอ: การ์ดโพสต์ ขีดแทนตัวหนังสือ พระจันทร์เป็นรูปโปรไฟล์
    bg=mat('#e9eef4','emit',emit=e*.42);cd=mat('#ffffff','emit',emit=e*.75);tx=mat('#54627a','emit',emit=e*.10);nv=mat('#2f4a86','emit',emit=e*.6);yl=mat(MOON,'emit',emit=e*.9)
    box(x,y,z,w,.01,h,bg,0);r=random.Random(seed);ch=h*.40;top=z+h*.86
    for i in range(-1,4):
        q=top-(i+1)*(ch+h*.045)+((scroll%1)*(ch+h*.045));a,b=max(z+.004,q),min(top,q+ch)
        if b-a<.01:continue
        box(x,y-.008,a,w*.9,.004,b-a,cd,0)
        def ln(zz,x0,l,t=.03,m=tx):
            if a<zz<b-h*t:box(x0+l/2,y-.012,zz,l,.003,h*t,m,0)
        k=(i-int(scroll))%7;rr=random.Random(k*9+seed)
        cz=q+ch*.78
        if a+.02<cz<b-.01:ball(x-w*.38,y-.012,cz,h*.045,nv,(1,.1,1));ball(x-w*.38+h*.012,y-.017,cz+h*.008,h*.026,yl,(1,.1,1))
        ln(q+ch*.76,x-w*.29,w*.34,.032,nv);ln(q+ch*.50,x-w*.4,w*rr.uniform(.55,.8),.036);ln(q+ch*.34,x-w*.4,w*rr.uniform(.3,.62),.036);ln(q+ch*.10,x-w*.4,w*.13,.03,nv);ln(q+ch*.10,x-w*.12,w*.13,.03,nv)
    box(x,y-.014,z+h*.88,w,.006,h*.12,nv,0);ball(x-w*.42,y-.02,z+h*.94,h*.035,yl,(1,.15,1));box(x-w*.18,y-.02,z+h*.925,w*.3,.004,h*.032,cd,0)
def candle(x,y,z,h,ph,k,day=False):
    cyl(x,y,z,.028,h,mat('#f4e8cc','wall',var=.05),seg=12);f=.5+.5*math.sin(math.tau*(ph*2+k*.37));ball(x+.004*math.sin(math.tau*(ph+k*.2)),y,z+h+.03,.013,mat('#ffc860','emit',emit=(6 if day else 24)*(.75+.35*f)),(1,1,2.1+.5*f))
def garland(x,y,z,R,seed=0):
    r=random.Random(seed)
    for i in range(26):a=i*math.tau/26;ball(x+math.cos(a)*R,y-.01,z+math.sin(a)*R,.021,mat(r.choice(['#f8f4e8','#f8f4e8','#f0c040']),'fabric',var=0))
    for i in range(6):ball(x+r.uniform(-.015,.015),y-.015,z-R-.03-i*.03,.018,mat('#c83a4a' if i>3 else '#f8f4e8','fabric',var=0))
def bouquet(x,y,z,seed=0,rz=0):
    r=random.Random(seed);a=grp();mesh([(-.09,0,.0),(.09,0,.0),(.17,.0,.34),(-.17,0,.34),(0,-.09,.3)],[(0,1,2,3),(0,4,3),(1,2,4),(0,1,4)],mat(r.choice(['#e8dcc4','#d8b8c4','#b8ccd8']),'fabric',var=.1))
    for i in range(18):ball(r.uniform(-.15,.15),r.uniform(-.08,.03),.33+r.uniform(0,.12),r.uniform(.024,.042),mat(r.choice(['#f6f0e4','#f2d6dc','#f4e2a0','#c86a86']),'fabric',var=.1),(1,1,.8))
    leaves(0,.02,.32,.17,.08,40,.05,('#3a6a44','#4c8052','#2c5236'),seed);endgrp(a,(x,y,z),rz)
def rain(n,ph,xr,yr,top,seed=3,c='#a8bce0',e=.3,w=.0022):
    r=random.Random(seed);m=mat(c,'emit',emit=e)
    for i in range(n):
        x=r.uniform(*xr);y=r.uniform(*yr);q=(r.random()+ph*r.choice((1,2)))%1;z=top*(1-q);L=r.uniform(.2,.42);tube([(x+z*.04,y,z),(x+(z+L)*.04,y,z+L)],w,m)
