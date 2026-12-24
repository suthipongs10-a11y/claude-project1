# ตัวละครซีซั่น 3 ตอน 1 สิบคน · ใช้แบบเดียวกับ chars7.py: python chars8.py <id ...> ตัวอย่าง · a = 8 เฟรม · c = ซ้อนฉากหลังรวม
import sys,json,math
import numpy as np
import bpy
import chars,plib
from chars import *
import chars2,chars3,chars4,chars5,chars6,chars7
from chars2 import polo,open_shirt,cap_back,checkcloth,big_hood
from chars3 import creases,crook,earrings,wisps,tuck,greyed,coat,pen
from chars4 import necklace
from chars5 import phones
from blib import box,ball,tube,cyl,ring,mat
from PIL import Image
K8=[]
def ch8(k):
    def d(f):chars.C[k]=f;K8.append(k);return f
    return d
def lanyard(B,col='#2f7f74',card='#f2f4f0'):
    # สายคล้องคอกับบัตรพนักงาน แนบอก
    bv=B.bv;L=[]
    for s in(-1,1):
        P=[front(bv,s*x,B.nk[2]+z,.0035) for x,z in((.052,-.020),(.044,-.060),(.030,-.105),(.012,-.150))];P=[p for p in P if p is not None];len(P)>1 and tube([tuple(p) for p in P],.0032,mat(col,'fabric',var=.05));L+=P
    p=front(bv,0,B.nk[2]-.170,.006)
    if p is not None:box(p[0],p[1]-.002,p[2]-.030,.040,.003,.050,mat(card,'gloss',rough=.3,var=0),.002);box(p[0],p[1]-.0042,p[2]-.004,.022,.001,.020,mat(col,'fabric',var=0),0)
@ch8('wari')
def _(a):
    B=body('f',.62,-.05,{**YF,'cheek/lr-cheek-bones-incr':.35,'eyes/lr-eye-bag-incr':.8,'chin/chin-prominent-incr':.15,'head/head-oval':.25},a.ex({'mouth-compression':.35,'eyebrows-left-down':.18,'eyebrows-right-down':.18}),SK['light'],old=.55,yaw=a.yaw+7,pitch=a.pitch,**a.k)
    P=hair(B,long(-.018,-.055,vol=.020,ln=.15,out=.40),'#2a1c18',n=14000,nclump=420,clump=.62,frizz=.0012);tuck(B,P,1);brows(B,'#2a1a14',arch=.0036,thick=.0044);creases(B,'#6a3a28',.55);earrings(B,'#e8d8a8');glasses(B,'#5a2a30',.0205,2.6,.0014,.72)
    shirt(B,'#eceae2',btn='#c8c4b8',open_=.016);bl=cardigan(B,'#46324e',gap=.040,flare=.20,v=.075);lanyard(B,'#8a2f44');B.cam=dict(dist=1.54,dz=-.030,rim='#8fd8ff',warm='#ffc896');return 'u_glass',(.45,.4),1
@ch8('pat')
def _(a):
    B=body('m',.40,-.45,{'head/head-oval':.45,'chin/chin-width-decr':.2,'cheek/lr-cheek-volume-decr':.2,'nose/nose-scale-horiz-decr':.15,'eyes/lr-eye-bag-incr':.45},a.ex({**smile(.20),'eyebrows-left-inner-up':.22,'eyebrows-right-inner-up':.22,'eye-left-slit':.10,'eye-right-slit':.10}),SK['light'],old=.25,yaw=a.yaw-7,pitch=a.pitch+1,roll=-2,**a.k)
    hair(B,short(.030,.062,.022,.5,.006,messy=.10),'#1a1412',n=13000,nclump=360,clump=.6,frizz=.0010);brows(B,'#1a1412',arch=.0022,thick=.0056);creases(B,'#6a3e2a',.25)
    shirt(B,'#c4d6d0',btn='#eef4f0',open_=.010,ccol='#d4e4de');phones(B,'#5a3a28','#8fe060');m=mat('#c4d6d0','fabric',var=.06,scale=9);pocket(B,B.bv,m,.078,-.130);pen(B,B.bv,.078,-.112);B.cam=dict(dist=1.55,dz=-.026,rim='#7ae0b0',warm='#ffd0a0');return 'u_qa',(.35,.45),1
@ch8('bird')
def _(a):
    B=body('m',.10,.15,{'head/head-round':.4,'cheek/lr-cheek-volume-incr':.45,'eyes/lr-eye-scale-incr':.3,'mouth/mouth-scale-horiz-incr':.2},a.ex({**smile(.42),'eyebrows-left-up':.25,'eyebrows-right-up':.25}),SK['mid'],yaw=a.yaw+9,pitch=a.pitch+1,roll=3,**a.k)
    hair(B,short(.020,.058,.014,.35,.012,messy=.45),'#5a3420',n=13000,nclump=300,clump=.62,frizz=.0020);brows(B,'#2a1a12',arch=.0030,thick=.0058)
    bv=tee(B,'#e8b04a',r=.062,v=.044);open_shirt(B,'#3f6f9a',off=.022,gap=.060,flare=.16);phones(B,'#2a2e36','#5ee0c0');B.cam=dict(dist=1.55,dz=-.028,rim='#6fe0e0',warm='#ffc890');return 'u_desk',(.4,.4),1
@ch8('sasi')
def _(a):
    B=body('f',.26,.05,{**YF,'head/head-square':.2,'chin/chin-width-incr':.1,'nose/nose-scale-depth-incr':.15,'eyes/lr-eye-bag-incr':.7},a.ex({'eyebrows-right-up':.30,'mouth-compression':.18,'eye-left-slit':.22,'eye-right-slit':.22}),SK['mid'],yaw=a.yaw-9,pitch=a.pitch+2,**a.k)
    P=hair(B,long(.004,.045,vol=.010,ln=.05,out=.25,bw=22),'#1c1a24',n=13500,nclump=420,clump=.6,frizz=.0022);tuck(B,P,-1);brows(B,'#17141a',arch=.0016,thick=.0054);glasses(B,'#22262c',.0225,2.0,.0016,.90)
    tee(B,'#22303a',r=.062,v=.046);coat(B,'#5a6a74') if False else open_shirt(B,'#6a7a48',off=.026,gap=.058,flare=.18);lanyard(B,'#e0a83a');B.cam=dict(dist=1.55,dz=-.028,rim='#7fc0ff',warm='#ffcf9c');return 'u_srv',(.5,.4),1
@ch8('chalit')
def _(a):
    B=body('m',.95,.15,{'cheek/lr-cheek-bones-incr':.3,'eyes/lr-eye-bag-incr':1.1,'nose/nose-scale-horiz-incr':.3,'chin/chin-jaw-drop-incr':.2},a.ex({**smile(.26),'eyebrows-left-inner-up':.35,'eyebrows-right-inner-up':.35,'eye-left-slit':.22,'eye-right-slit':.22}),SK['dark'],old=1,yaw=a.yaw+8,pitch=a.pitch+1,**a.k)
    greyed(B,short(.016,.022,.008,.1,.004),'#6a6662','#dcd8d2',5200,4800,nclump=360,clump=.35);brows(B,'#8a857e',arch=.0020,thick=.0072);creases(B,'#4a2616',1.15);mustache(B,'#c8c2ba',n=1000,w=.028,th=.008,ln=.0085)
    bv=shirt(B,'#34507a',btn='#d8c88a',open_=.014,ccol='#3e5c88');bv=B.bv;m=mat('#34507a','fabric',var=.08,scale=9);[pocket(B,bv,m,s*.080,-.130) for s in(-1,1)];p=front(bv,-.080,B.nk[2]-.100,.004)
    if p is not None:cyl(p[0],p[1],p[2]-.002,.013,.003,mat('#d8ae54','metal',rough=.2),rot=(90,0,0),seg=8)
    B.cam=dict(dist=1.58,dz=-.030,rim='#8fb0ff',warm='#ffc27a');return 'u_lob',(.65,.45),1
@ch8('nik')
def _(a):
    B=body('m',.09,-.35,{'head/head-oval':.3,'cheek/lr-cheek-volume-decr':.3,'eyes/lr-eye-bag-incr':.8,'chin/chin-width-decr':.15},a.ex({'eyebrows-left-inner-up':.65,'eyebrows-right-inner-up':.65,'mouth-depression':.18}),SK['tan'],yaw=a.yaw-8,pitch=a.pitch+3,roll=-2,**a.k)
    hair(B,short(.018,.070,.016,.45,.012,messy=.50),'#12100f',n=13500,nclump=310,clump=.62,frizz=.0022);brows(B,'#120f0e',arch=.0014,thick=.0058);big_hood(B,'#4a5a48') if False else hood(B,'#54684c','#d8e0cc');B.cam=dict(dist=1.55,dz=-.026,rim='#8fb0ff',warm='#ffc48c');return 'u_lob',(.25,.45),1
@ch8('wa')
def _(a):
    B=body('f',.05,-.25,{**YF,'head/head-round':.25,'eyes/lr-eye-scale-incr':.4,'cheek/lr-cheek-volume-incr':.15},a.ex({'eyebrows-left-inner-up':.55,'eyebrows-right-inner-up':.55,'mouth-compression':.12,'eye-left-slit':.10,'eye-right-slit':.10}),SK['light'],yaw=a.yaw+8,pitch=a.pitch+2,**a.k)
    P=hair(B,long(-.004,-.20,vol=.016,ln=.30,out=.42),'#3a241c',n=15500,nclump=420,clump=.62,curl=.003,frizz=.0018);tuck(B,P,1);brows(B,'#2a1a14',arch=.0030,thick=.0044);earrings(B,'#d8e8f0')
    tee(B,'#f0ece4',r=.064,v=.048);cardigan(B,'#6a9a9e',gap=.046,flare=.24,v=.070);B.cam=dict(dist=1.55,dz=-.030,rim='#a0b8ff',warm='#ffcfa0');return 'u_pantry',(.5,.4),1
@ch8('ampai')
def _(a):
    B=body('f',.80,-.10,{'cheek/lr-cheek-volume-incr':.2,'head/head-round':.2,'eyes/lr-eye-bag-incr':1.0,'mouth/mouth-scale-horiz-incr':.05},a.ex({**smile(.16),'eyebrows-left-inner-up':.55,'eyebrows-right-inner-up':.55,'eye-left-slit':.12,'eye-right-slit':.12}),SK['mid'],old=.85,yaw=a.yaw-6,pitch=a.pitch+2,**a.k)
    P=greyed(B,long(-.026,.030,vol=.016,ln=.06,out=.28),'#3a322e','#b8b0a8',9500,4500,nclump=400,clump=.6);brows(B,'#5a4a40',arch=.0026,thick=.0044);creases(B,'#6a3a24',.95);wisps(B,'#a8a098')if False else None
    shirt(B,'#c8a4a0',btn='#f0e4d8',open_=.018,ccol='#d4b4ae');B.cam=dict(dist=1.55,dz=-.028,rim='#7fa4ff',warm='#ffb870');return 'u_mom',(.35,.35),1
@ch8('sajee')
def _(a):
    B=body('f',.32,.05,{**YF,'head/head-square':.25,'chin/chin-prominent-incr':.2,'cheek/lr-cheek-bones-incr':.3},a.ex({'mouth-compression':.28,'eyebrows-left-down':.22,'eyebrows-right-down':.12}),SK['mid'],old=.1,yaw=a.yaw+8,pitch=a.pitch,**a.k)
    P=hair(B,long(-.028,.060,vol=.006,ln=.04,out=.15),'#120f10',n=13500,nclump=420,clump=.7,frizz=.0008);brows(B,'#120f10',arch=.0026,thick=.0056)
    polo(B,'#26304a','#c8a85a');lanyard(B,'#22262c','#e8d8a8');B.cam=dict(dist=1.55,dz=-.030,rim='#ff9a6a',warm='#ffd8b0');return 'u_lob',(.55,.4),1
@ch8('phat')
def _(a):
    B=body('f',.48,.20,{**YF,'head/head-round':.35,'cheek/lr-cheek-volume-incr':.4,'eyes/lr-eye-bag-incr':.5},a.ex({**smile(.14),'eyebrows-left-up':.2,'eyebrows-right-up':.2}),SK['light'],old=.3,yaw=a.yaw-8,pitch=a.pitch+1,**a.k)
    P=hair(B,long(-.010,-.030,vol=.024,ln=.12,out=.45),'#4a2a1e',n=14500,nclump=420,clump=.6,curl=.004,frizz=.0014);tuck(B,P,-1);brows(B,'#3a221a',arch=.0036,thick=.0046);glasses(B,'#c8a04a',.0215,2.2,.0010,.85,kind='metal')
    shirt(B,'#f0e8d8',btn='#c8b890',open_=.014);cardigan(B,'#2f5a6a',gap=.044,flare=.22,v=.072);B.cam=dict(dist=1.55,dz=-.030,rim='#8fe0ff',warm='#ffd0a0');return 'u_glass',(.2,.5),-1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K8];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
