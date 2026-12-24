# ตัวละครแฟ้มลับที่ 2 หกคน · ใช้แบบเดียวกับ chars6.py: python chars7.py <id ...> ตัวอย่าง · a = 8 เฟรม · c = ซ้อนฉากหลังรวม
import sys,json,math
import numpy as np
import bpy
import chars,plib
from chars import *
import chars2,chars3,chars4,chars5,chars6
from chars2 import polo,open_shirt,cap_back,checkcloth,big_hood
from chars3 import creases,crook,earrings,wisps,tuck,greyed,coat,pen
from chars4 import necklace
from chars5 import phones
from blib import box,ball,tube,cyl,ring,mat
from PIL import Image
K7=[]
def ch7(k):
    def d(f):chars.C[k]=f;K7.append(k);return f
    return d
def paw(B,bv,x,z,col,r=.012):
    # ตราอุ้งเท้าบนอกเสื้อ
    m=mat(col,'fabric',var=.05)
    for dx,dz,q in((0,0,1),(-.0135,.012,.42),(-.0050,.0175,.45),(.0050,.0175,.45),(.0135,.012,.42)):
        p=front(bv,x+dx,z+dz,.0035)
        if p is not None:ball(p[0],p[1],p[2],r*q,m,(1,.25,.85))
@ch7('tonlive')
def _(a):
    B=body('m',.08,-.25,{'eyes/lr-eye-scale-incr':.25,'chin/chin-width-decr':.15,'head/head-oval':.2,'eyes/lr-eye-bag-incr':.7},a.ex({'eyebrows-left-inner-up':.35,'eyebrows-right-inner-up':.35,'mouth-compression':.15}),SK['mid'],yaw=a.yaw-7,pitch=a.pitch+1,**a.k)
    hair(B,short(.016,.060,.018,.35,.012,messy=.40),'#0e0c12',n=14000,nclump=330,clump=.62,frizz=.0018);brows(B,'#100d10',arch=.0018,thick=.0056)
    hood(B,'#2c3562','#d8dcee');phones(B,'#3a3d52','#c04ad8')
    B.cam=dict(dist=1.55,dz=-.022,rim='#50c8ff',warm='#ff90b8');return 'u_live',(.35,.3),1
@ch7('mon')
def _(a):
    B=body('f',.0,-.3,{**YF,'eyes/lr-eye-scale-incr':.55,'head/head-round':.3,'chin/chin-width-decr':.25,'eyes/lr-eye-bag-incr':.6},a.ex({'eyebrows-left-inner-up':.95,'eyebrows-right-inner-up':.95,'mouth-depression':.25,'eye-left-slit':.08,'eye-right-slit':.08}),SK['light'],yaw=a.yaw+7,pitch=a.pitch+3,roll=-2,**a.k)
    P=hair(B,long(.006,-.13,bang=.022,vol=.014,ln=.30,out=.42,bw=25),'#120c0c',n=15500,nclump=400,clump=.62,frizz=.0024);tuck(B,P,-1);brows(B,arch=.0024,thick=.0042)
    from blib import box
    p=B.bvh.ray_cast(Vector(B.at((-.050,-.12,.046))),Vector(B.dirv((0,1,0))),.3)[0]
    if p is not None:o=box(p[0]+.004,p[1]-.0135,p[2]+.004,.024,.004,.006,mat('#e8b84a','gloss',var=0),.002,rot=(0,18,-12))
    hood(B,'#c8963c','#f0e8d2');B.cam=dict(dist=1.55,dz=-.028,rim='#8fc0ff',warm='#ffc48c');return 'u_box',(.25,.4),1
@ch7('meng')
def _(a):
    B=body('m',.48,.55,{'head/head-square':.35,'cheek/lr-cheek-volume-incr':.4,'chin/chin-width-incr':.35,'nose/nose-scale-horiz-incr':.35,'eyes/lr-eye-bag-incr':1.0,'neck/neck-scale-horiz-incr':.4},a.ex({'eyebrows-left-down':.35,'eyebrows-right-down':.35,'mouth-compression':.3}),SK['tan'],old=.5,yaw=a.yaw+8,pitch=a.pitch-1,**a.k)
    hair(B,short(.024,.030,.010,.3,.010,messy=.3),'#1a1412',n=9500,nclump=380,clump=.5);brows(B,'#1a1412',arch=.0016,thick=.0076);creases(B,'#5a321e',.8);beard(B,'#1a1412',n=2400,ln=.0036,rad=.00024);mustache(B,'#1a1412',n=800,ln=.0060)
    polo(B,'#2f6f64','#f0c65a');bv=B.bv;paw(B,bv,.078,B.nk[2]-.120,'#f6ecd0');B.cam=dict(dist=1.60,dz=-.034,rim='#7fa4ff',warm='#ffb878');return 'u_lot',(.75,.55),1
@ch7('hom')
def _(a):
    B=body('f',.18,-.15,{**YF,'cheek/lr-cheek-volume-incr':.25,'head/head-oval':.3,'mouth/mouth-scale-horiz-incr':.12,'eyes/lr-eye-scale-incr':.3},a.ex({**smile(.36),'eyebrows-left-inner-up':.25,'eyebrows-right-inner-up':.25}),SK['light'],yaw=a.yaw-8,pitch=a.pitch,**a.k)
    P=hair(B,long(-.020,-.085,vol=.018,ln=.22,out=.45),'#3a2118',n=15000,nclump=440,clump=.6,curl=.004,frizz=.0014);tuck(B,P,1);brows(B,'#2c1a13',arch=.0040,thick=.0048);earrings(B,'#f2e6d0')
    tee(B,'#f4efe4',r=.066,v=.050);bv=cardigan(B,'#c87a86',gap=.044,flare=.24,v=.07) or B.bv;bv=bv if hasattr(bv,'ray_cast') else B.bv;paw(B,bv,.092,B.nk[2]-.130,'#fff4e0',.010);B.cam=dict(dist=1.54,dz=-.028,rim='#a8b0ff',warm='#ffd0a4');return 'u_alley',(.5,.45),1
@ch7('chok')
def _(a):
    B=body('m',.14,.05,{'chin/chin-bones-incr':.3,'cheek/lr-cheek-bones-incr':.35,'nose/nose-scale-horiz-incr':.25,'mouth/mouth-lowerlip-volume-incr':.25,'eyes/lr-eye-bag-incr':.6},a.ex({**crook(.3),'eyebrows-right-up':.35,'eye-left-slit':.15,'eye-right-slit':.15}),SK['dark'],yaw=a.yaw+9,pitch=a.pitch+1,roll=3,**a.k)
    hair(B,short(.02,.030,.010,.1,.006),'#100c0b',n=8500);cap_back(B,'#c8503a','#8a2f24');brows(B,'#120d0b',arch=.0022,thick=.0066);mustache(B,'#1c1512',n=420,ln=.0045)
    bv=tee(B,'#33475c',r=.064,v=.046);bv2=open_shirt(B,'#5c6a3e',off=.024,gap=.056,flare=.18);checkcloth(B,bv2 if hasattr(bv2,'ray_cast') else B.bv,-1,('#2f6f8e','#e6dccb','#c8503a'))
    B.cam=dict(dist=1.58,dz=-.034,rim='#6fb0ff',warm='#ffc080');return 'u_alley',(.15,.5),-1
@ch7('soem')
def _(a):
    B=body('m',.92,-.15,{'cheek/lr-cheek-volume-decr':.45,'cheek/lr-cheek-bones-incr':.3,'eyes/lr-eye-bag-incr':1.2,'nose/nose-scale-depth-incr':.2,'chin/chin-prominent-incr':.2},a.ex({**smile(.22),'eyebrows-left-inner-up':.5,'eyebrows-right-inner-up':.5,'eye-left-slit':.25,'eye-right-slit':.25}),SK['dark'],old=1,yaw=a.yaw-8,pitch=a.pitch+1,**a.k)
    greyed(B,short(.018,.026,.010,.1,.005),'#8a8682','#e6e2dc',2200,7500,nclump=360,clump=.35);brows(B,'#a8a29c',arch=.0022,thick=.0070);creases(B,'#4a2616',1.25);mustache(B,'#dcd8d2',n=900,w=.027,th=.008,ln=.0085);glasses(B,'#8a6a3a',.0220,2.2,.0010,.88,kind='metal')
    bv=shirt(B,'#6f7f5c',btn='#d8d4c4',open_=.018,ccol='#7c8c68');m=mat('#6f7f5c','fabric',var=.08,scale=9);[pocket(B,bv,m,s*.080,-.130) for s in(-1,1)];pen(B,bv,.080,-.112)
    B.cam=dict(dist=1.58,dz=-.030,rim='#6fc0ff',warm='#ffc070');return 'u_post',(.3,.35),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K7];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
