# ตัวละครซีซั่น 2 ตอนที่ 6 แปดคน · ใช้แบบเดียวกับ chars5.py: python chars6.py <id ...> ตัวอย่าง · a = 8 เฟรม · c = ซ้อนฉากหลังรวมแผ่น
import sys,json,math
import numpy as np
import bpy
import chars,plib
from chars import *
import chars2,chars3,chars4,chars5
from chars2 import polo,open_shirt,halfrim,stitches
from chars3 import creases,crook,earrings,wisps,tuck,greyed,coat,pen
from chars4 import necklace,shawl
from chars5 import strap,ch5
from blib import box,ball,tube,cyl,ring,mat
from PIL import Image
K6=[]
def ch6(k):
    def d(f):chars.C[k]=f;K6.append(k);return f
    return d
def posy(B,bv,x,z,col,leaf='#3f6b44',r=.012):
    # ดอกไม้ติดอกเสื้อ: กลีบซ้อนสองชั้นกับใบสองใบ
    p=front(bv,x,z,.012)
    if p is None:return
    m=mat(col,'fabric',var=.15,scale=40);l=mat(leaf,'fabric',var=.2)
    for n,q,s in((6,r*.95,.62),(5,r*.50,.55)):
        for i in range(n):
            g=i*math.tau/n+(.4 if n==5 else 0);ball(p[0]+math.cos(g)*q,p[1]-(.004 if n==5 else 0),p[2]+math.sin(g)*q,r*s,m)
    ball(p[0],p[1]-.009,p[2],r*.36,mat('#f0c860','fabric'))
    for s in(-1,1):tube([(p[0]+s*.004,p[1]+.002,p[2]-r*.8),(p[0]+s*.016,p[1],p[2]-r*2.1)],.0036,l)
def pearls(B,bv,q=-.062,w=.056,col='#efe6d8',r=.0052):
    L=[front(bv,x,B.nk[2]-.026+(q+.026)*(1-(abs(x)/w)**1.9),.007) for x in np.linspace(-w,w,120)];L=[np.array(p) for p in L if p is not None];d=0;last=None;m=mat(col,'gloss',rough=.18,var=0)
    for p in L:
        if last is None or np.linalg.norm(p-last)>=r*1.9:ball(p[0],p[1],p[2],r,m);last=p
def tapeneck(B,bv,col='#e8c94a'):
    # สายวัดคล้องคอ ปลายสองข้างลงหน้าอก มีขีดบอกระยะ
    z=B.nk[2];m=mat(col,'gloss',rough=.5,var=.04);k=mat('#3a3020','fabric',var=0)
    for s,l in((-1,-.37),(1,-.33)):
        strip_on(bv,s*.066,z-.014,s*.076,z+l,.015,.015,m,n=30,off=.010,thick=.0016)
        for i in range(24):
            q=-.050-.0125*i
            if q<l+.01:break
            x=s*(.066+.010*(-.014-q)/(-.014-l));w=.008 if i%4 else .013;strip_on(bv,x-w/2,z+q,x+w/2,z+q,.0016,.0016,k,n=3,off=.0125,thick=.0006)
class Both:
    # ยิงใส่สองผิวแล้วเอาจุดที่อยู่หน้าสุด (เสื้อคลุมเปิดอกทับเสื้อยืด)
    def __init__(s,*b):s.b=b
    def ray_cast(s,o,d,l):
        h=[k for k in (b.ray_cast(o,d,l) for b in s.b) if k[0] is not None];return min(h,key=lambda k:k[3]) if h else (None,)*4
def camera(B,bv):
    # กล้องถ่ายรูปคล้องคอ
    z=B.nk[2];m=mat('#17181c','gloss',rough=.42,var=.05);st=mat('#23252b','fabric',var=.1);y=mat('#e0a83a','fabric',var=.08)
    c=front(bv,0,z-.116,.034)
    for s in(-1,1):strip_on(bv,s*.066,z-.012,s*.052,z-.094,.017,.012,st,n=22,off=.007,thick=.0024);strip_on(bv,s*.066,z-.012,s*.052,z-.094,.0036,.0030,y,n=22,off=.0095,thick=.0010)
    x,Y,Z=c;box(x,Y,Z,.122,.050,.076,m,.010);box(x,Y,Z+.044,.046,.044,.022,m,.007);cyl(x+.002,Y-.040,Z-.002,.033,.048,m,rot=(90,0,0),seg=44,bev=.003)
    for q,rr in((-.054,.0338),(-.034,.0342)):ring(x+.002,Y+q,Z-.002,rr,.0020,mat('#c9ccd6','metal',rough=.25,var=0),rot=(90,0,0))
    cyl(x+.002,Y-.063,Z-.002,.026,.004,mat('#14203c','gloss',rough=.03,var=0),rot=(90,0,0),seg=40);cyl(x+.045,Y-.004,Z+.041,.009,.010,mat('#8a8f99','metal',rough=.3,var=0),seg=26);ball(x+.012,Y-.066,Z+.010,.0050,mat('#dfe8ff','emit',emit=1.1))
@ch6('tham_s16')
def _(a):
    # เค้าหน้า ผม แว่น เหมือนรูปเดิมทุกค่า เปลี่ยนแค่ชุดงานเลี้ยง
    B=body('m',.1,.0,{'cheek/lr-cheek-volume-incr':.2,'eyes/lr-eye-scale-incr':.2},a.ex(smile(.42)),SK['light'],yaw=a.yaw-6,pitch=a.pitch,**a.k);hair(B,short(-.03,.06,.016,.3,.013,fwd=.25),BK,n=12000);brows(B,arch=.003,thick=.0056);glasses(B,'#4a3524',.0215,2.0,.0014,.94)
    shirt(B,'#eef0f4',tie='#4a6a4a');bv=coat(B,'#1f2638',gap=.026,flare=.31,off=.021,lap=.036,var=.10,depth=.20);posy(B,bv,.082,-.108+B.nk[2],'#b9a0d8')
    B.cam=dict(dist=1.54,dz=-.030,rim='#8fb0ff',warm='#ffd2a0');return 'u_fund',(.42,.55),1
@ch6('prang')
def _(a):
    B=body('f',.12,-.25,{**YF,'head/head-oval':.35,'eyes/lr-eye-bag-incr':.95,'chin/chin-width-decr':.2,'cheek/lr-cheek-bones-incr':.25,'mouth/mouth-scale-horiz-decr':.12},a.ex({'eyebrows-left-inner-up':.75,'eyebrows-right-inner-up':.75,'mouth-compression':.25,'eye-left-slit':.15,'eye-right-slit':.15}),SK['mid'],yaw=a.yaw+9,pitch=a.pitch+3,gaze=(a.k.pop('gx',0),-.14),**a.k)
    P=hair(B,long(.012,-.052,vol=.012,ln=.16,out=.30,bw=26),'#1a1110',n=15000,nclump=520,clump=.5,frizz=.0010);tuck(B,P,1);brows(B,'#1c120f',arch=.0024,thick=.0044);earrings(B,'#d8dce4')
    # กิ๊บดำตัวเดียว
    p=B.bvh.ray_cast(Vector(B.at((-.052,-.12,.052))),Vector(B.dirv((0,1,0))),.3)[0]
    if p is not None:
        for q in(0,.006):tube([(p[0]-.014,p[1]-.013,p[2]+.006-q),(p[0]+.012,p[1]-.015,p[2]+.010-q)],.0013,mat('#c9b27a','metal',rough=.25,var=0))
    shirt(B,'#f1ece0',btn='#d8cfc0',open_=.004);B.bv=bvh_of(shell(B,mat('#6b86a8','fabric',var=.24,scale=80),off=.019,neck=neckline(r=.070,v=.115,w=.52,low=True),seed=6,folds=.007,thick=.004));bv=B.bv;lanyard(B,bv,'#5f8f7a','#e8ecf2','#5f8f7a')
    B.cam=dict(dist=1.53,dz=-.030,rim='#8fb0ff',warm='#ffcf9c');return 'u_fund',(.62,.6),1
@ch6('viroj')
def _(a):
    B=body('m',.68,.62,{'chin/chin-width-incr':.35,'cheek/lr-cheek-volume-incr':.45,'head/head-square':.35,'eyes/lr-eye-bag-incr':.85,'nose/nose-scale-horiz-incr':.3,'neck/neck-scale-horiz-incr':.35,'mouth/mouth-scale-horiz-incr':.15},a.ex({'mouth-compression':.55,'eyebrows-left-down':.35,'eyebrows-right-down':.35,'eyebrows-right-extern-up':.25}),SK['mid'],old=.8,yaw=a.yaw-8,pitch=a.pitch-3,**a.k)
    hl=((0,.074),(18,.078),(29,.074),(37,.054),(43,.026),(49,-.006),(58,-.022),(66,.004),(80,.014),(98,.006),(112,-.016),(135,-.052),(180,-.068))
    greyed(B,short(.030,.030,.012,.04,.011),'#17120f','#8d8a86',11000,1100,nclump=520,clump=.5,line=hl);brows(B,'#26201c',arch=.0020,thick=.0072);creases(B,'#6a3b26',.95);glasses(B,'#c8a24c',.0225,2.8,.0010,.80,kind='metal')
    shirt(B,'#f4f4f2',tie='#7a2434');bv=coat(B,'#4a4e58',gap=.026,flare=.30,off=.022,lap=.040,var=.12,depth=.20);p=front(bv,.080,B.nk[2]-.108,.006)
    ring(p[0],p[1]-.003,p[2],.0095,.0024,mat('#d9b04a','metal',rough=.2,var=0),rot=(90,0,0));cyl(p[0],p[1],p[2],.0085,.003,mat('#22345e','gloss',var=0),rot=(90,0,0),seg=26)
    strip_on(bv,-.108,B.nk[2]-.150,-.062,B.nk[2]-.146,.016,.016,mat('#f1eee6','fabric',var=.05),n=8,off=.004)
    B.cam=dict(dist=1.58,dz=-.032,rim='#7aa0ff',warm='#ffc892');return 'u_regis',(.3,.4),1
@ch6('saeng')
def _(a):
    B=body('f',.93,.05,{'eyes/lr-eye-bag-incr':1.1,'head/head-round':.25,'cheek/lr-cheek-bones-incr':.45,'mouth/mouth-scale-horiz-decr':.1,'chin/chin-prominent-incr':.15,'neck/neck-scale-vert-decr':.1},a.ex({**smile(.40),'eyebrows-left-inner-up':.45,'eyebrows-right-inner-up':.45,'eye-left-slit':.32,'eye-right-slit':.32}),SK['light'],iris='#7d8794',old=1.0,yaw=a.yaw+7,pitch=a.pitch+2,roll=2,gaze=(a.k.pop('gx',0)-.10,.03),**a.k)
    s=tied((0,.170,.020),vol=.007,over=1.05,up=.28);greyed(B,s,'#b9b4b0','#f1eeea',5200,10500,nclump=460,clump=.42);bun(B,(.012,.165,.040),.034)
    # ปิ่นเงินหัวพระจันทร์ปักมวย
    q=np.array(B.at((.066,.150,.074)));tube([tuple(np.array(B.at((-.022,.170,.028)))),tuple(q)],.0020,mat('#dfe4ec','metal',rough=.18,var=0));ball(q[0],q[1],q[2],.0085,mat('#f2ead8','gloss',rough=.12,var=0))
    brows(B,'#8d8782',arch=.0030,thick=.0040);creases(B,'#8a5a46',1.25);earrings(B,'#f2ead8')
    m=mat('#5c3f74','gloss',rough=.42,var=.16,scale=26);sh=shell(B,m,off=.013,neck=neckline(r=.056,v=.036,low=False),seed=7,folds=.007);iv=B.bv=bvh_of(sh);pearls(B,iv,q=-.088,w=.066);shawl(B,'#cfc3ae','#a8977c',gap=.058)
    B.cam=dict(dist=1.55,dz=-.030,rim='#a8b8ff',warm='#ffd8ae');return 'u_lawn',(.78,.55),-1
@ch6('ball')
def _(a):
    B=body('m',.08,.10,{'chin/chin-bones-incr':.25,'mouth/mouth-scale-horiz-incr':.25,'eyes/lr-eye-scale-decr':.05,'head/head-oval':.2,'nose/nose-scale-horiz-incr':.1},a.ex({**smile(.42),**crook(.35),'eyebrows-left-up':.45,'eyebrows-left-extern-up':.2}),('#a87455','#8d4840'),yaw=a.yaw-9,pitch=a.pitch-1,roll=4,**a.k)
    hair(B,short(.010,.070,.016,.75,.022,messy=.6),'#14100e',n=12000,nclump=280,clump=.66,frizz=.0028);chars2.cap_back(B,'#c98a2e','#8a5a1c');brows(B,'#17110e',arch=.0036,thick=.0060);mustache(B,'#1a1310',n=420,ln=.0045,rad=.00024)
    tv=tee(B,'#e4e2dc',r=.066,v=.048);bv=chars5.open_shirt(B,'#4e5a44',off=.024,gap=.058,flare=.16);m=mat('#4e5a44','fabric',var=.14,scale=20)
    for s in(-1,1):pocket(B,bv,m,s*.100,-.116,w=.050,h=.046)
    camera(B,Both(tv,bv));B.cam=dict(dist=1.78,dz=-.030,rim='#8fb4ff',warm='#ffca90');return 'u_lawn',(.30,.6),1
@ch6('som')
def _(a):
    B=body('f',.72,.55,{'cheek/lr-cheek-volume-incr':.55,'head/head-round':.4,'eyes/lr-eye-bag-incr':.7,'nose/nose-scale-horiz-incr':.3,'neck/neck-scale-horiz-incr':.25},a.ex({**smile(.24),'eyebrows-left-inner-up':.40,'eyebrows-right-inner-up':.40,'eyebrows-right-up':.25}),SK['tan'],old=.75,yaw=a.yaw+8,pitch=a.pitch+2,**a.k)
    s=tied((0,.165,.000),vol=.020,over=1.12,up=.5,bang=.030,bw=24);greyed(B,s,'#2a1712','#8f7a70',12500,1700,nclump=420,clump=.5,curl=.004);bun(B,(-.020,.150,-.010),.030)
    brows(B,'#2c1c16',arch=.0040,thick=.0042);creases(B,'#6a3a24',.85);glasses(B,'#b8433a',.0215,2.6,.0013,.72,y=-.034,z=-.017)
    bv=shirt(B,'#e2b85e',btn='#fff2d8',open_=.012,ccol='#f0ce82');z=B.nk[2];m=mat('#3e5f58','fabric',var=.16,scale=30);R=[]
    for t in np.linspace(0,1,14):
        w=.074+.05*max(0,t-.25);row=[front(bv,x,z-.105-.24*t,.010) for x in np.linspace(-w,w,18)]
        if all(p is not None for p in row):R.append(row)
    grid(R,m,.004)
    for s in(-1,1):strip_on(bv,s*.050,z-.012,s*.066,z-.112,.013,.013,m,n=12,off=.008)
    tapeneck(B,bv)
    # หมอนเข็มหมุดที่อก
    p=front(bv,-.030,z-.150,.016)
    if p is not None:
        ball(p[0],p[1],p[2],.0135,mat('#c0392b','fabric',var=.2,scale=60));r=np.random.default_rng(4)
        for i in range(9):
            d=np.array([r.uniform(-.8,.8),-1,r.uniform(-.7,.8)]);d/=np.linalg.norm(d);e=np.array(p)+d*.022;tube([tuple(np.array(p)+d*.012),tuple(e)],.0004,mat('#dfe4ec','metal',rough=.2,var=0));ball(e[0],e[1],e[2],.0022,mat(('#f4f0e6','#f0c65a','#7ac0e0')[i%3],'gloss',var=0))
    B.cam=dict(dist=1.57,dz=-.034,rim='#7fd8b8',warm='#ffd29c');return 'u_gown',(.35,.35),1
@ch6('win')
def _(a):
    # น้องชายของศรัณย์: เค้าเดียวกัน อ่อนกว่า โทรมกว่า
    B=body('m',.0,-.55,{'eyes/lr-eye-scale-incr':.40,'eyes/lr-eye-bag-incr':.95,'head/head-oval':.35,'chin/chin-width-decr':.25,'nose/nose-scale-vert-incr':.10,'mouth/mouth-lowerlip-volume-incr':.2,'neck/neck-scale-horiz-decr':.35},a.ex({'eyebrows-left-inner-up':.55,'eyebrows-right-inner-up':.55,'eyebrows-left-down':.25,'eyebrows-right-down':.25,'mouth-compression':.35,'mouth-depression':.25}),SK['mid'],yaw=a.yaw+10,pitch=a.pitch+5,gaze=(a.k.pop('gx',0)+.08,-.10),**a.k)
    hair(B,short(-.016,.082,.015,.85,.022,messy=.55),'#15100e',n=14000,nclump=300,clump=.62,frizz=.0026);brows(B,'#17110e',arch=.0014,thick=.0058)
    bv=chars.hood(B,'#7a3e3a','#e8dcc8');bv=bv if hasattr(bv,'ray_cast') else B.bv;strap(B,bv,1,'#2e3440')
    B.cam=dict(dist=1.54,dz=-.026,rim='#7fa4ff',warm='#ffc890');return 'u_corr',(.35,.4),-1
@ch6('saran')
def _(a):
    B=body('m',.12,-.25,{'eyes/lr-eye-scale-incr':.35,'head/head-oval':.35,'chin/chin-width-decr':.15,'nose/nose-scale-vert-incr':.10,'mouth/mouth-lowerlip-volume-incr':.2,'cheek/lr-cheek-bones-incr':.2},a.ex(smile(.52)),SK['mid'],yaw=a.yaw-6,pitch=a.pitch-1,roll=-2,**a.k)
    hair(B,short(.026,.050,.013,.15,.015),'#15100e',n=13000,nclump=460,clump=.5);brows(B,'#17110e',arch=.0028,thick=.0058)
    shirt(B,'#f4f5f7',tie='#22345e');bv=coat(B,'#15161b',gap=.024,flare=.27,off=.023,lap=.010,var=.10,depth=.24);z=B.nk[2]
    # แถบครุยพาดสองข้างกับเข็มพระจันทร์
    for s in(-1,1):
        for w,c,o in((.034,'#c8553d',.012),(.012,'#f4c25a',.017)):strip_on(bv,s*.092,z-.026,s*.108,z-.40,w,w,mat(c,'fabric',var=.10,scale=60),n=30,off=o,thick=.0022)
    badge(B,bv,.136,-.110,.020,.020,'#e8c25a','metal')
    B.cam=dict(dist=1.54,dz=-.028,rim='#ffd070',warm='#ffd8b0');return 'u_cerem',(.5,.35),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K6];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
