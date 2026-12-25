# ชิ้นส่วนตอน 35: ประตูยืดของลิฟต์เก่า ตัวลิฟต์ เครื่องพิมพ์ดีด ม้วนฟิล์ม รอกลิฟต์ โคมข้าง
from u_s34lib import *
from u_s17lib import ochair,rainwin
GRN='#4c6a5c';BRS='#b08d48'
# ประตูยืด: ซี่ตั้งกับกากบาทต่อกัน x0..x1 ความกว้างรวมหดตาม op
def gatex(x0,x1,y,h,n=9,c='#6a6f6c',z=.03,r=.011):
    m=mat(c,'metal',rough=.42,var=.35);w=(x1-x0)/n
    for i in range(n+1):box(x0+i*w,y,z,.022,.030,h,m,.003)
    k=7;dz=h/k
    for i in range(n):
        for j in range(k):
            a,b=x0+i*w,x0+(i+1)*w;z0,z1=z+j*dz,z+(j+1)*dz
            tube([(a,y-.022,z0),(b,y-.022,z1)],r*.62,m);tube([(a,y+.022,z1),(b,y+.022,z0)],r*.62,m)
    for zz in(z+.02,z+h):box((x0+x1)/2,y,zz,x1-x0+.03,.05,.03,m,.004)
# ตัวลิฟต์ พื้น ผนังแผงไม้ หลอดเพดาน เปิดด้านหน้า
def liftcar(x,y,z,w=1.5,d=1.5,h=2.15,lit=1,c='#7a8a80',ph=0,roof=1,p=40):
    k=grp();pn=mat(c,'metal',rough=.30,var=.18);tr=mat('#c0b89a','metal',rough=.28,var=.2);fl=mat('#5a4a3a','wood',rough=.35,var=.3)
    box(0,0,-.06,w,d,.06,fl,.004);box(0,d/2,0,w,.05,h,pn,.004);[box(q*w/2,0,0,.05,d,h,pn,.004) for q in(-1,1)];box(0,0,h,w+.06,d+.06,.07,mat('#56605c','metal',rough=.5,var=.35),.006)
    for i in range(4):box(-w/2+(i+.5)*w/4,d/2-.035,.18,w/4-.05,.012,h*.36,mat('#8a9a8e','metal',rough=.28,var=.15),.006);box(-w/2+(i+.5)*w/4,d/2-.035,.18+h*.42,w/4-.05,.012,h*.42,mat('#8a9a8e','metal',rough=.28,var=.15),.006)
    tube([(-w/2+.06,d/2-.09,.98),(w/2-.06,d/2-.09,.98)],.018,tr);[tube([(q*(w/2-.07),-d/2+.1,.98),(q*(w/2-.07),d/2-.06,.98)],.018,tr) for q in(-1,1)]
    box(w/2-.045,-d*.18,1.12,.02,.16,.42,tr,.006);[ball(w/2-.06,-d*.18+(.035 if i%2 else -.035),1.20+(i//2)*.09,.018,mat('#e8dcb8','gloss',rough=.2)) for i in range(6)]
    cyl(0,0,h-.05,.17,.05,mat('#fff0cc','emit',emit=6*lit) if lit else mat('#8a8678','gloss'),seg=28);ring(0,0,h-.05,.18,.014,tr,rot=(0,0,0))
    e=endgrp(k,(x,y,z))
    if lit:lamp(x,y,z+h-.14,p*lit,'#ffe2ac',.2)
    if roof:
        st=mat('#6a706e','metal',rough=.45,var=.4);[box(x+q*w*.32,y,z+h+.07,.07,d+.04,.07,st,.004) for q in(-1,1)];box(x,y,z+h+.14,w*.9,.12,.12,st,.006);[tube([(x+q*.11,y,z+h+.20),(x+q*.11,y,z+h+4)],.013,mat('#3a3e40','metal',rough=.35)) for q in(-1.2,-.4,.4,1.2)]
    return e
# เครื่องพิมพ์ดีด หน้าเข้าหา -y ; pg = มีกระดาษ
def typer(x,y,z,rz=0,s=1.0,c='#2b4a48',pg='#f0e8d4',ph=0,lines=5):
    k=grp();b=mat(c,'gloss',rough=.32,var=.12);dk=mat('#15171a','gloss',rough=.35);ch=mat('#c0c6c8','metal',rough=.22)
    box(0,.02,0,.36,.34,.075,b,.018);box(0,.09,.07,.35,.19,.075,b,.022);box(0,-.02,.074,.22,.06,.045,dk,.012,rot=(28,0,0))
    for r_ in range(4):
        n=11-(r_%2)
        for i in range(n):cyl(-.142+(i+.5*(r_%2))*.0285,-.135+r_*.034,.083+r_*.012,.0108,.010,mat('#e8e2d0','gloss',rough=.35) if (i+r_)%9 else mat('#b8402e','gloss'),seg=14)
    box(0,-.168,.078,.16,.018,.010,mat('#d8d2c0','gloss'),.004)
    o=.03*math.sin(math.tau*ph);cyl(o-.21,.10,.175,.026,.42,dk,rot=(0,90,0),seg=24);[cyl(o+q*.225-.01,.10,.175,.032,.022,ch,rot=(0,90,0),seg=20) for q in(-1,1)];tube([(o-.215,.09,.19),(o-.255,.02,.215),(o-.262,-.015,.21)],.006,ch);box(o,.135,.155,.40,.03,.02,ch,.004)
    if pg:
        n=10;W=.135;vs=[]
        for i in range(n+1):t=i/n;vs+=[(o-W,.105+.055*t+.02*math.sin(math.tau*ph+t*2)*t,.200+.26*t),(o+W,.105+.055*t+.02*math.sin(math.tau*ph+t*2)*t,.200+.26*t)]
        mesh(vs,[(i*2,i*2+1,i*2+3,i*2+2) for i in range(n)],mat(pg,'fabric',var=.04),True);[box(o-.02*(i%2),.098+.055*(.80-i*.12)-.001,.200+.26*(.80-i*.12),.19-.05*((i*3)%4)/2,.002,.006,mat('#4a4650','wall',var=0),0) for i in range(lines)]
    return endgrp(k,(x,y,z),rz,s)
# ม้วนฟิล์ม แกนตั้ง (ax='z') หรือหันหน้าเข้ากล้อง
def freel(x,y,z,R=.16,a=0,c='#a8adb0',film='#3a2a22',fill=.8,rot=None,th=.030):
    k=grp();m=mat(c,'metal',rough=.28,var=.2);cyl(0,0,.006,R*fill,th-.010,mat(film,'gloss',rough=.25),seg=40);[ring(0,0,zz,R,.006,m,rot=(0,0,0)) for zz in(0,th)];cyl(0,0,-.003,R*.22,th+.008,m,seg=26)
    for i in range(5):q=a+i*math.tau/5;box(math.cos(q)*R*.6,math.sin(q)*R*.6,th-.002,R*.82,R*.13,.005,m,.002,rot=(0,0,math.degrees(q)))
    e=endgrp(k,(x,y,z))
    if rot:e.rotation_euler=[math.radians(v) for v in rot]
    return e
# ฟิล์มแขวนเป็นริ้ว
def fstrip(x,y,z,l,ph=0,seed=0,w=.050):
    r=random.Random(seed);n=16;vs=[];p=r.uniform(0,6)
    for i in range(n+1):
        t=i/n;s=(.030*math.sin(math.tau*ph+p)+.012*math.sin(t*7+p))*t;tw=.7*t*math.sin(p)+.16*math.sin(math.tau*ph+p)*t;vs+=[(x+s-math.cos(tw)*w/2,y-math.sin(tw)*w/2+s*.5,z-l*t),(x+s+math.cos(tw)*w/2,y+math.sin(tw)*w/2+s*.5,z-l*t)]
    mesh(vs,[(i*2,i*2+1,i*2+3,i*2+2) for i in range(n)],mat(('#2c1c16','#3a2418','#241a1e')[seed%3],'gloss',rough=.2),True)
    for i in range(int(l/.062)):
        t=(i+.5)*.062/l;s=(.030*math.sin(math.tau*ph+p)+.012*math.sin(t*7+p))*t;tw=.7*t*math.sin(p)+.16*math.sin(math.tau*ph+p)*t;box(x+s,y-.003+s*.5,z-l*t,w*.62*max(.35,abs(math.cos(tw))),.004,.044,mat(('#d8985a','#c87a48','#e0b070')[(i//3+seed)%3],'emit',emit=.85),.001,rot=(0,0,math.degrees(tw)))
# รอกลิฟต์กับมอเตอร์
def sheave(x,y,z,a,s=1.0,rz=0):
    k=grp();ir=mat('#4f6a62','metal',rough=.42,var=.3);dk=mat('#1c1f21','metal',rough=.4,var=.2);br=mat(BRS,'metal',rough=.25)
    box(0,0,-.72,1.9,.95,.16,mat('#6e6c62','concrete',var=.35),.02);[box(q*.10-.42,0,-.56,.10,.55,.62,ir,.03) for q in(-1.9,1.9)]
    g=grp();ring(0,0,0,.50,.055,ir,rot=(0,0,0));[ring(0,0,zz,.515,.012,dk,rot=(0,0,0)) for zz in(-.035,0,.035)];cyl(0,0,-.07,.11,.14,ir,seg=28);[box(math.cos(q)*.28,math.sin(q)*.28,-.03,.36,.085,.06,ir,.02,rot=(0,0,math.degrees(q))) for q in[a+i*math.tau/5 for i in range(5)]];ball(math.cos(a)*.43,math.sin(a)*.43,.06,.022,mat('#e8dcb0','gloss'));e=endgrp(g,(-.42,0,0));e.rotation_euler=(0,math.radians(90),0)
    tube([(-.62,0,0),(.12,0,0)],.05,dk);cyl(.12,0,0,.21,.66,ir,rot=(0,90,0),seg=34);[ring(.18+i*.07,0,0,.217,.012,dk,rot=(0,90,0)) for i in range(8)];cyl(.78,0,0,.13,.09,br,rot=(0,90,0),seg=26);box(.42,0,.19,.20,.16,.10,dk,.012);[box(.45,q*.17,-.56,.60,.07,.40,ir,.012) for q in(-1,1)]
    return endgrp(k,(x,y,z),rz,s)
def sconce(x,y,z,p=26,c='#ffd49a',e=9):
    br=mat(BRS,'metal',rough=.3);cyl(x,y,z-.04,.07,.03,br,rot=(90,0,0),seg=22);tube([(x,y-.03,z-.04),(x,y-.14,z-.02),(x,y-.16,z+.05)],.012,br);ball(x,y-.16,z+.12,.065,mat(c,'emit',emit=e))
    if p:lamp(x,y-.24,z+.12,p,c,.10)
