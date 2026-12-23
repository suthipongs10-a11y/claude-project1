# ตัวละครซีซั่น 2 ตอนที่ 4 สิบคน · ใช้แบบเดียวกับ chars3.py: python chars4.py <id ...> ตัวอย่าง · a = 8 เฟรม · c = ซ้อนฉากหลังรวมแผ่น
import sys,json,math,random,os
import numpy as np
import bpy
import chars,plib
from chars import *
import chars2,chars3
from chars2 import polo,open_shirt,big_hood,halfrim,stitches,jacket
from chars3 import creases,crook,earrings,wisps,tuck,greyed,coat,keys,pen,plaid
from blib import box,ball,tube,cyl,ring,mat
from PIL import Image
K4=[]
def ch4(k):
    def d(f):chars.C[k]=f;K4.append(k);return f
    return d
def shawl(B,col,dark,gap=.030):
    # ผ้าคลุมไหล่ไหมพรม: พาดสองบ่า ขอบม้วนหนา มีชายพู่สั้นตลอดขอบ
    m=mat(col,'fabric',var=.30,scale=95)
    def open_(x,y,q):return q<.05 and not(math.hypot(x,y-.004)<.082 and q>-.050) and not(y<.02 and abs(x)<gap+max(0,q+.215)*.42)
    sh=shell(B,m,off=.026,neck=open_,seed=9,relax=28,folds=.013,thick=.008);bv=B.bv=bvh_of(sh);z=B.nk[2];e=mat(dark,'fabric',var=.25,scale=110);r=np.random.default_rng(5);X=[]
    for s in(-1,1):
        L=[front(bv,s*(gap+max(0,q+.215)*.42+.008),z+q,.006) for q in np.linspace(-.035,-.42,40)];L=[p for p in L if p is not None];tube([tuple(p) for p in L],.0085,e)
        for p in L:
            for _ in range(7):
                q=np.array(p)+r.normal(0,.002,3);d=np.array([-s*r.uniform(.004,.010),-.003,-r.uniform(.012,.020)]);X.append([q+d*t for t in np.linspace(0,1,5)])
    strands(np.array(X),.0011,e,taper=.6)
    # ลายถักเป็นแนวเฉียง
    for s in(-1,1):
        for k in range(5):
            L=[front(bv,s*(.075+.022*k+.030*t),z-.045-.012*k-.30*t,.0025) for t in np.linspace(0,1,20)];L=[p for p in L if p is not None]
            if len(L)>4:tube([tuple(p) for p in L],.0026,e)
    return bv
def bandage(B,z0=.040,z1=.078,tilt=.10,off=.013):
    # ผ้าพันแผลรอบหัว: สามรอบซ้อนเหลื่อมกัน ทับผม
    for i,(a,b,t,o) in enumerate(((z0,z1-.010,tilt,off),(z0+.008,z1,-tilt*.6,off+.002),(z0+.004,z1-.004,tilt*.2,off+.004))):
        R=[];m=mat(('#d9d6cc','#e6e3da','#efece4')[i],'fabric',var=.12,scale=80)
        for h in np.linspace(a,b,5):
            row=[]
            for g in np.linspace(0,2*math.pi,61):
                d=np.array([math.sin(g),-math.cos(g),0]);c=np.array([0,.088,h+t*math.cos(g+i)*.09]);o_=Vector(B.at(c+d*.20));k=B.bvh.ray_cast(o_,Vector(B.dirv(-d)),.25);row.append(np.array(k[0])+np.array(B.dirv(d))*o if k[0] is not None else np.array(B.at(c+d*(.082+o))))
            R.append(row)
        grid(R,m,.0022)
def necklace(B,bv,col,q=-.085,w=.050):
    L=[front(bv,x,B.nk[2]-.030+(q+.030)*(1-(abs(x)/w)**1.8),.006) for x in np.linspace(-w,w,40)];tube([tuple(p) for p in L if p is not None],.0022,mat(col,'metal',rough=.22,var=0))
@ch4('darin')
def _(a):
    B=body('f',.36,.12,{'cheek/lr-cheek-bones-incr':.35,'head/head-oval':.5,'nose/nose-scale-horiz-decr':.3,'nose/nose-scale-vert-incr':.15,'eyes/lr-eye-bag-incr':.3,'mouth/mouth-upperlip-volume-decr':.2,'neck/neck-scale-vert-incr':.2},a.ex({**smile(.30),'eyebrows-left-extern-up':.15,'eyebrows-right-extern-up':.15}),('#b8866a','#a3473f'),old=.32,yaw=a.yaw+7,pitch=a.pitch+1,**a.k)
    s=tied((.0,.170,-.040),vol=.012,over=1.08,up=.35);hair(B,s,'#1b1110',n=14500,nclump=600,clump=.42);hair(B,s,'#8d8582',n=520,nclump=40,clump=.7,seed=14);bun(B,(-.050,.140,-.052),.034)
    brows(B,'#1d1311',arch=.0042,thick=.0040);creases(B,'#7a4a34',.45,brow=False);earrings(B,'#e6e2da')
    shirt(B,'#bfb49c',btn='#8f8468',open_=.006,ccol='#c9bea6');necklace(B,B.bv,'#e6e2da',q=-.062,w=.044);bv=shawl(B,'#6a1a28','#3f0c17',gap=.012)
    pen(B,bv,.088,-.105)
    B.cam=dict(dist=1.54,dz=-.026,rim='#7f9cff',warm='#ffcf9c');return 'u_hall',(.72,.35),-1
@ch4('chet')
def _(a):
    B=body('m',.26,.1,{'head/head-square':.25,'cheek/lr-cheek-volume-decr':.2,'eyes/lr-eye-bag-incr':.9,'nose/nose-scale-horiz-incr':.25,'chin/chin-width-incr':.2,'neck/neck-scale-horiz-incr':.15},a.ex({'eyebrows-left-inner-up':.55,'eyebrows-right-inner-up':.55,**smile(.06)}),SK['tan'],old=.3,yaw=a.yaw-11,pitch=a.pitch+2,gaze=(a.k.pop('gx',0)-.15,-.05),**a.k)
    hair(B,short(-.018,.034,.010,.5,.007,messy=.25),'#100b09',n=11500,nclump=360,clump=.5,frizz=.0014);brows(B,arch=.0012,thick=.0062);creases(B,'#5c301f',.55)
    beard(B,'#1a100c',n=1300,ln=.0018,rad=.0002);mustache(B,'#1a100c',n=200,ln=.0024,rad=.0002)
    polo(B,'#2f5d57','#d8b24a');bv=B.bv;lanyard(B,bv,'#d8b24a','#e8ecf2','#6a7f94');keys(B,bv,-.086,-.110)
    B.cam=dict(dist=1.56,dz=-.030,rim='#79a8ff',warm='#ffc08a');return 'u_ctrl',(.3,.4),1
@ch4('mok')
def _(a):
    B=body('m',.02,-.6,{'eyes/lr-eye-scale-incr':.35,'chin/chin-width-decr':.25,'head/head-oval':.45,'eyes/lr-eye-bag-incr':1.0,'nose/nose-scale-horiz-decr':.35,'cheek/lr-cheek-volume-decr':.35,'neck/neck-scale-horiz-decr':.35,'mouth/mouth-scale-horiz-decr':.2},a.ex({'eyebrows-left-inner-up':.35,'eyebrows-right-inner-up':.35,'eye-left-slit':.15,'eye-right-slit':.15,**a.ex({})}),SK['mid'],yaw=a.yaw+12,pitch=a.pitch+6,roll=-3,gaze=(a.k.pop('gx',0)+.22,-.14),**a.k)
    hair(B,bowl(.012,.022,ln=.115,side=-.018,backc=-.060),'#0c0909',n=15000,nclump=230,clump=.72,frizz=.0030);brows(B,arch=.001,thick=.0050)
    glasses(B,'#1c1d22',.0220,2.6,.0014,.92)
    big_hood(B,'#4a4f5c','#a9b0be')
    B.cam=dict(dist=1.56,dz=-.008,rim='#86a0ff',warm='#ffc79c');return 'u_read',(.2,.4),1
@ch4('wee')
def _(a):
    B=body('m',.20,-.1,{'head/head-oval':.4,'chin/chin-bones-incr':.35,'cheek/lr-cheek-bones-incr':.25,'nose/nose-scale-depth-incr':.2,'mouth/mouth-dimples-in':.6,'eyes/lr-eye-scale-incr':.2},a.ex({**smile(.40),**crook(.35),'eyebrows-left-up':.35,'eyebrows-right-inner-up':.25}),SK['light'],old=.15,yaw=a.yaw-7,pitch=a.pitch-1,roll=3,**a.k)
    hair(B,short(.026,.070,.018,.55,.019,messy=.30),'#1f130d',n=13000,nclump=300,clump=.62,frizz=.0018);brows(B,'#20140e',arch=.0036,thick=.0058)
    beard(B,'#22150e',n=2100,ln=.0026,rad=.00022);mustache(B,'#22150e',n=320,ln=.0034,rad=.00023);glasses(B,'#7a4a26',.0225,2.0,.0015,1.0)
    tee(B,'#7f8f86',r=.062,v=.040);bv=coat(B,'#6e4c30',gap=.034,flare=.34,off=.022,lap=.040,var=.22,depth=.21);z=B.nk[2]
    pocket(B,bv,mat('#6d4e33','fabric',var=.3,scale=30),.096,-.165,w=.052,h=.050,flap=False)
    B.cam=dict(dist=1.54,dz=-.024,rim='#7fb0ff',warm='#ffcf9a');return 'u_spiral',(.72,.4),-1
@ch4('tin')
def _(a):
    B=body('m',.04,.1,{'chin/chin-width-incr':.25,'chin/chin-bones-incr':.3,'eyes/lr-eye-scale-incr':.3,'nose/nose-scale-horiz-decr':.2,'cheek/lr-cheek-volume-incr':.1,'mouth/mouth-lowerlip-volume-incr':.3},a.ex({**smile(.22),'eyebrows-left-up':.5,'eyebrows-right-up':.5}),('#b9846a','#a04f49'),yaw=a.yaw+8,pitch=a.pitch-2,roll=-2,**a.k)
    hair(B,short(-.030,.082,.010,.9,.024),'#2a170d',n=13000,nclump=380,clump=.55);brows(B,'#1c100a',arch=.0036,thick=.0056)
    bv=tee(B,'#b9b8b4',r=.066,v=.044);necklace(B,bv,'#e0b452');bv2=open_shirt(B,'#2b3a6b',off=.024,gap=.058,flare=.16)
    for s in(-1,1):strip_on(bv2,s*.118,B.nk[2]-.030,s*.128,B.nk[2]-.33,.016,.016,mat('#e2a33a','fabric',var=.08),n=18,off=.004)
    # หูฟังไร้สายข้างหนึ่ง
    i,d=plib._tg('ears/l-ear-scale-incr');n=np.linalg.norm(d,axis=1);c=B.P[i[n>.3*n.max()]].mean(0);p=c+B.dirv((.006,-.016,-.004));w=mat('#f2f4f8','gloss',var=0);ball(*p,.0062,w);q=p+B.dirv((.001,-.004,-.018));tube([tuple(p),tuple(q)],.0028,w)
    B.cam=dict(dist=1.52,dz=-.018,rim='#ff8ad0',warm='#ffd0a0');return 'u_hall',(.2,.4),1
@ch4('bua')
def _(a):
    B=body('f',.0,-.2,{**YF,'eyes/lr-eye-scale-incr':.40,'head/head-oval':.45,'cheek/lr-cheek-bones-incr':.2,'eyes/lr-eye-bag-incr':.4,'mouth/mouth-scale-horiz-decr':.1},a.ex({'eyebrows-left-down':.22,'eyebrows-right-down':.22,**smile(.05)}),SK['mid'],yaw=a.yaw-5,pitch=a.pitch,**a.k)
    hair(B,tied((0,.150,.060),vol=.006,over=1.0,up=.25),'#120c0b',n=15000,nclump=640,clump=.4,frizz=.0007);bun(B,(.004,.140,.078),.036);brows(B,arch=.0018,thick=.0046)
    ball(*B.at((.052,.120,.075)),.006,mat('#d7dbe6','metal',var=0))
    bv=shirt(B,'#b4c0d2',btn='#7f8da4',open_=.004,ccol='#c3cede');m=mat('#aab7cb','fabric',var=.05);pocket(B,bv,m,.078,-.112,w=.05,h=.055,flap=False);badge(B,bv,-.078,-.092,.058,.017,'#1f4f8a')
    pen(B,bv,.074,-.094);strip_on(bv,.110,B.nk[2]-.012,.142,B.nk[2]-.028,.020,.020,mat('#2f6fb8','fabric',var=.05),n=10,off=.006)
    B.cam=dict(dist=1.54,dz=-.034,rim='#84b8ff',warm='#ffd2a8');return 'u_read',(.75,.4),-1
@ch4('fang')
def _(a):
    B=body('f',.0,-.35,{**YF,'eyes/lr-eye-scale-incr':.65,'head/head-round':.45,'nose/nose-scale-vert-decr':.2,'mouth/mouth-scale-horiz-incr':.1,'chin/chin-height-decr':.2},a.ex({'eyebrows-left-inner-up':.5,'eyebrows-right-inner-up':.5,**smile(.16)}),SK['tan'],yaw=a.yaw+9,pitch=a.pitch+1,roll=3,**a.k)
    hair(B,long(0,-.092,bang=.020,vol=.013,ln=.20),'#1a0e09',n=15500,nclump=420,clump=.55,frizz=.0022);brows(B,'#170d08',arch=.002,thick=.0046)
    bv=tee(B,'#c9a24a',r=.064,v=.048);m=mat('#2f6b4f','fabric',var=.14,scale=20);z=B.nk[2];R=[]
    for t in np.linspace(0,1,14):
        w=.078+.03*max(0,t-.3);row=[front(bv,x,z-.066-.27*t,.009) for x in np.linspace(-w,w,18)]
        if all(p is not None for p in row):R.append(row)
    grid(R,m,.004)
    for s in(-1,1):strip_on(bv,s*.050,z-.012,s*.066,z-.072,.020,.020,m,n=12,off=.008);stitches(bv,B,(-.070 if s<0 else .020),-.078,6,'#d8c48a')
    badge(B,bv,.0,-.104,.060,.020,'#e8e0c8')
    B.cam=dict(dist=1.52,dz=-.034,rim='#7fd0b8',warm='#ffcf98');return 'u_stack',(.3,.4),1
@ch4('lamai')
def _(a):
    B=body('f',.80,.45,{'cheek/lr-cheek-volume-incr':.45,'head/head-round':.5,'nose/nose-scale-horiz-incr':.3,'eyes/lr-eye-bag-incr':.5,'mouth/mouth-angles-up':.4,'mouth/mouth-laugh-lines-out':.6},a.ex({**smile(.60),'eye-left-slit':.15,'eye-right-slit':.15,'eyebrows-left-up':.25,'eyebrows-right-up':.25,**a.ex({})}),('#9a694e','#80443c'),old=.9,yaw=a.yaw-6,pitch=a.pitch,roll=-3,**a.k)
    s=tied((0,.165,.010),vol=.012,over=1.05,up=.4);hair(B,s,'#3a3432',n=9000,nclump=420,clump=.5,frizz=.002);hair(B,s,'#c9c6c2',n=5200,nclump=260,clump=.6,seed=12,frizz=.002);bun(B,(.0,.165,.030),.032)
    wisps(B,[((-.044,.010,.056),(-.076,-.002,.030),(-.070,.002,-.030)),((.040,.012,.060),(.076,.000,.028),(.066,.006,-.024))],'#c9c6c2');brows(B,'#5a504c',arch=.003,thick=.0040);creases(B,'#633420',1.0)
    bv=shirt(B,'#6f9fb6',btn='#e8eef2',open_=.012,ccol='#e8eef2');m=mat('#6f9fb6','fabric',var=.06)
    for q in(-1,1):pocket(B,bv,m,q*.080,-.140,flap=False)
    towel_=chars2.towel(B,bv,'#a89c7e','#8a3f2c')
    B.cam=dict(dist=1.56,dz=-.028,rim='#8ab8ff',warm='#ffd6a4');return 'u_nook',(.7,.4),-1
@ch4('lin')
def _(a):
    B=body('f',.30,-.1,{'cheek/lr-cheek-bones-incr':.2,'head/head-oval':.45,'eyes/lr-eye-bag-incr':.5,'nose/nose-scale-horiz-decr':.15},{**{k:v for k,v in a.ex({}).items() if k=='x'},'eye-left-closure':1,'eye-right-closure':1,'eyebrows-left-inner-up':.15,'eyebrows-right-inner-up':.15,'mouth-open':.06+(.03 if 'breath' in a.k else 0)},('#c39a82','#a3685e'),old=.28,yaw=13,pitch=4,roll=13,**a.k)
    hair(B,long(.018,-.150,vol=.010,ln=.24,out=.10),'#1a1211',n=15000,nclump=480,clump=.5,frizz=.0016);brows(B,'#1c1412',arch=.0028,thick=.0042);creases(B,'#7a4a34',.35,brow=False);bandage(B,z0=.026,z1=.070,tilt=.16)
    bv=shirt(B,'#74876d',btn='#c2c8b8',open_=.012,ccol='#82947a')
    # เสื้อกันหนาวของเจ้าหน้าที่คลุมถึงอก
    m=mat('#2b3f5c','fabric',var=.16,scale=18);R=[]
    for t in np.linspace(0,1,12):
        w=.20;row=[front(bv,x,B.nk[2]-.070-.02*math.sin(x*18+1)-.24*t,.016+.006*math.sin(x*34+t*5)) for x in np.linspace(-w,w,30)];row=[p for p in row if p is not None]
        if len(row)>=20:R.append(row)
    n=min(map(len,R));grid([r[(len(r)-n)//2:(len(r)-n)//2+n] for r in R],m,.008)
    B.cam=dict(dist=1.54,dz=-.034,rim='#8fb4ff',warm='#ffd6b0');return 'u_read',(.5,.55),1
@ch4('tonkhao')
def _(a):
    # เด็กสิบเอ็ดขวบ เค้าหน้าเดียวกับข้าวฟ่าง
    B=body('m',-.86,-.30,{'eyes/lr-eye-scale-incr':.55,'head/head-round':.45,'nose/nose-scale-vert-decr':.2,'chin/chin-height-decr':.2},a.ex({**smile(.18),'eyebrows-left-up':.25,'eyebrows-right-up':.25}),SK['tan'],yaw=a.yaw-8,pitch=a.pitch-3,roll=-5,**a.k)
    hair(B,bowl(.022,.018,ln=.080,side=.004,backc=-.034),'#1a0e09',n=13000,nclump=260,clump=.62,frizz=.0026);brows(B,'#170d08',arch=.0024,thick=.0044)
    bv=tee(B,'#3f6f9e',r=.054,v=.026);strip_on(bv,-.10,B.nk[2]-.085,.10,B.nk[2]-.085,.022,.022,mat('#f0d060','fabric',var=.08),n=24,off=.005)
    B.cam=dict(dist=1.36,dz=-.018,rim='#8ad0ff',warm='#ffd8a4');return 'u_rare',(.3,.4),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K4];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
