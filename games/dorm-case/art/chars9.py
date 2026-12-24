# ตัวละครซีซั่น 4 "น้ำลดที่บ้านเก่า" สิบเอ็ดคน · ใช้แบบเดียวกับ chars8.py: python chars9.py <id ...> ตัวอย่าง · a = 8 เฟรม · c = ซ้อนฉากหลังรวม
import sys,json,math
import numpy as np
import bpy
import chars,plib
from chars import *
import chars8
from chars2 import polo,open_shirt,cap_back,checkcloth,big_hood,brimhat,towel
from chars3 import creases,crook,earrings,wisps,tuck,greyed,coat,pen
from chars4 import necklace
from chars8 import scarf_head
from blib import box,ball,tube,cyl,ring,mat
from PIL import Image
K9=[]
def ch9(k):
    def d(f):chars.C[k]=f;K9.append(k);return f
    return d
def shades(B,col='#0c0d10',r=.0235,asp=.80):
    # แว่นดำ: กรอบบวกเลนส์ทึบสะท้อนนิด ๆ
    glasses(B,col,r,2.5,.0017,asp,lens=False);S=B.loc(np.array([e[0] for e in B.eye]));ex=abs(S[:,0]).mean()+.001;g=mat('#0b0d12','gloss',rough=.06,var=0)
    for s in(-1,1):
        L=[]
        for a in np.linspace(0,2*math.pi,40,endpoint=False):c,q=math.cos(a),math.sin(a);L.append(B.at((s*ex+math.copysign(abs(c)**.8,c)*r,-.0225+.004*(c*s*.5+.5)**2,-.002+math.copysign(abs(q)**.8,q)*r*asp)))
        mesh('shade',np.array(L),[list(range(40))],g,sub=0,smooth=False)
def robe(B,col='#c86a22',dark='#a8541a'):
    # จีวรพาดบ่าซ้าย: แถบผ้าเฉียงซ้อนจีบบนอังสะ
    bv=tee(B,dark,r=.066,v=.050);m=mat(col,'fabric',var=.16,scale=8);z=B.nk[2];R=[]
    for t in np.linspace(0,1,26):
        row=[]
        for u in np.linspace(0,1,30):
            x=.150-.340*t;q=z-.030-.13*t-.15*u*(1-.25*t);p=front(bv,max(-.17,min(.17,x+.02*u)),q,.012+.0032*math.sin(u*34+t*5));row.append(p)
        if all(p is not None for p in row):R.append(row)
    len(R)>3 and grid(R,m,.005)
    h=[front(bv,.150-.340*t,z-.030-.13*t,.016) for t in np.linspace(0,1,24)];h=[tuple(p) for p in h if p is not None];len(h)>3 and tube(h,.0062,m);return bv
@ch9('joi')
def _(a):
    B=body('m',.42,.75,{'head/head-square':.25,'cheek/lr-cheek-volume-incr':.35,'chin/chin-width-incr':.30,'nose/nose-scale-horiz-incr':.30,'eyes/lr-eye-bag-incr':.45},a.ex({**smile(.30),'eyebrows-left-inner-up':.22,'eyebrows-right-inner-up':.22,'eye-left-slit':.14,'eye-right-slit':.14}),SK['tan'],old=.22,yaw=a.yaw+8,pitch=a.pitch+2,roll=2,**a.k)
    hair(B,short(.012,.040,.010,.25,.008,messy=.20),'#16110f',n=13500,nclump=330,clump=.60,frizz=.0014);brows(B,'#16110f',arch=.0022,thick=.0074);creases(B,'#54301c',.32);beard(B,'#2a201a',n=900,ln=.0016)
    tee(B,'#d8d2c0',r=.064,v=.046);open_shirt(B,'#4f6a58',off=.028,gap=.066,flare=.20);bv=B.bv;P=[front(bv,s*x,B.nk[2]+z,.030) for s,x,z in((1,.082,-.095),(1,.086,-.125),(1,.076,-.140),(1,.090,-.150),(1,.078,-.165))];P=[tuple(p) for p in P if p is not None];len(P)>2 and tube(P,.0018,mat('#c8ccd0','metal',rough=.25,var=0))
    B.cam=dict(dist=1.64,dz=-.034,rim='#8fb4ff',warm='#ffc27c');return 'u_dlob',(.62,.44),1
@ch9('choei')
def _(a):
    B=body('m',.90,-.75,{'cheek/lr-cheek-bones-incr':.50,'cheek/lr-cheek-volume-decr':.35,'chin/chin-width-decr':.25,'nose/nose-scale-horiz-incr':.25,'eyes/lr-eye-bag-incr':.8,'mouth/mouth-scale-horiz-incr':.35},a.ex({**smile(.46),'eyebrows-left-up':.45,'eyebrows-right-up':.30,'eye-left-slit':.20,'eye-right-slit':.20}),SK['dark'],old=.95,yaw=a.yaw-9,pitch=a.pitch+1,roll=-3,**a.k)
    greyed(B,short(.010,.026,.008,.2,.004,messy=.12),'#5a5450','#e4e0d8',2600,6000,nclump=340,clump=.45);brows(B,'#c0bab0',arch=.0034,thick=.0066);creases(B,'#4a2412',1.15);brimhat(B,'#c8a868','#7a3a30')
    shirt(B,'#4a7f96',btn='#d8e4e8',open_=.032,ccol='#568ca4');checkcloth(B,B.bv,-1,('#a8352c','#eee2cc','#3a5a7a'));B.cam=dict(dist=1.56,dz=-.022,rim='#8fd4e8',warm='#ffcf90');return 'u_drypier',(.35,.46),1
@ch9('loet')
def _(a):
    B=body('m',1.0,-.35,{'cheek/lr-cheek-volume-decr':.55,'cheek/lr-cheek-bones-incr':.45,'chin/chin-jaw-drop-incr':.35,'nose/nose-scale-vert-incr':.35,'eyes/lr-eye-bag-incr':1.2},a.ex({'eyebrows-left-inner-up':.50,'eyebrows-right-inner-up':.50,'eye-left-slit':.26,'eye-right-slit':.26,**smile(.10)}),SK['light'],old=1,yaw=a.yaw+10,pitch=a.pitch+6,roll=4,**a.k)
    greyed(B,short(-.004,.040,.004,.1,.003),'#a8a49e','#f2f0ec',1500,4600,nclump=300,clump=.3);brows(B,'#dcd8d0',arch=.0030,thick=.0080);creases(B,'#6a3a28',1.3);glasses(B,'#b89040',.0215,2.3,.0010,.80,kind='metal')
    shirt(B,'#ece4d0',btn='#b8985a',open_=.012,ccol='#f4eddc');cardigan(B,'#7a4a3a',gap=.050,flare=.24,v=.085);B.cam=dict(dist=1.55,dz=-.032,rim='#9fc4ff',warm='#ffce94');return 'u_loet',(.55,.42),1
@ch9('darani')
def _(a):
    B=body('f',.78,-.05,{**YF,'cheek/lr-cheek-bones-incr':.55,'head/head-oval':.35,'chin/chin-prominent-incr':.25,'nose/nose-scale-vert-incr':.12},a.ex({'mouth-compression':.34,'eyebrows-right-up':.25}),SK['light'],old=.55,yaw=a.yaw-10,pitch=a.pitch-2,**a.k)
    hair(B,long(.012,-.062,vol=.020,ln=.110,out=.20,bw=28),'#241a1c',n=16000,nclump=470,clump=.78,frizz=.0005);brows(B,'#241a1c',arch=.0046,thick=.0042);creases(B,'#6a3a2c',.45);shades(B);earrings(B,'#e8e0d0')
    shirt(B,'#1f2a30',btn='#c8a85a',open_=.020,ccol='#2a383f');coat(B,'#7a2a3a',gap=.046,flare=.26);B.cam=dict(dist=1.55,dz=-.028,rim='#8fe0e8',warm='#ffc890');return 'u_dlob',(.30,.44),1
@ch9('klin')
def _(a):
    B=body('f',1.0,.40,{'head/head-round':.45,'cheek/lr-cheek-volume-incr':.55,'eyes/lr-eye-bag-incr':1.0,'nose/nose-scale-horiz-incr':.35,'mouth/mouth-scale-horiz-incr':.20},a.ex({**smile(.40),'eyebrows-left-up':.25,'eyebrows-right-up':.25,'eye-left-slit':.24,'eye-right-slit':.24}),SK['tan'],old=1,yaw=a.yaw+8,pitch=a.pitch+1,roll=2,**a.k)
    greyed(B,long(-.030,.060,vol=.010,ln=.05,out=.14),'#8a847e','#eeeae4',3000,8800,nclump=400,clump=.6);brows(B,'#b0aaa2',arch=.0034,thick=.0050);creases(B,'#5a3018',1.2);scarf_head(B,'#3f7a6a','#f0d8a0')
    shirt(B,'#d89a5a',btn='#f4e8d0',open_=.018,ccol='#e2a868');apron(B,B.bv,'#5a2f3a','#e8d090');B.cam=dict(dist=1.60,dz=-.030,rim='#8fd4c0',warm='#ffc484');return 'u_drypier',(.86,.40),1
@ch9('wasan')
def _(a):
    B=body('m',.96,-.15,{'head/head-oval':.45,'cheek/lr-cheek-bones-incr':.35,'chin/chin-width-decr':.15,'nose/nose-scale-vert-incr':.25,'eyes/lr-eye-bag-incr':.9},a.ex({**smile(.14),'eyebrows-left-up':.40,'eyebrows-right-inner-up':.30}),SK['mid'],old=.95,yaw=a.yaw-8,pitch=a.pitch+3,**a.k)
    greyed(B,short(.026,.050,.014,.65,.005),'#6a645e','#ece8e2',2400,7400,nclump=430,clump=.66);brows(B,'#a8a29a',arch=.0036,thick=.0062);creases(B,'#5e3420',1.0);glasses(B,'#3a2418',.0230,2.0,.0018,.92);mustache(B,'#d8d4cc',n=900,w=.026,th=.006,ln=.0075)
    bv=shirt(B,'#c8b48a',btn='#7a5a3a',open_=.010,ccol='#d4c298');bv=B.bv;m=mat('#c8b48a','fabric',var=.06,scale=9);[pocket(B,bv,m,s*.078,-.130) for s in(-1,1)];pen(B,bv,.078,-.112);B.cam=dict(dist=1.56,dz=-.028,rim='#a0d0ff',warm='#ffcc98');return 'u_dsch',(.50,.36),1
@ch9('nammon')
def _(a):
    B=body('f',.03,-.20,{**YF,'head/head-round':.30,'cheek/lr-cheek-volume-incr':.30,'eyes/lr-eye-scale-incr':.55},a.ex({**smile(.44),'eyebrows-left-up':.35,'eyebrows-right-up':.35,'mouth-open':.08}),SK['mid'],yaw=a.yaw+10,pitch=a.pitch,roll=4,**a.k)
    P=hair(B,long(.020,-.150,vol=.018,ln=.26,out=.30,bang=.034),'#3a1e18',n=16000,nclump=440,clump=.66,curl=.002,frizz=.0014);tuck(B,P,-1);brows(B,'#241410',arch=.0034,thick=.0046);earrings(B,'#ff9a5a')
    shirt(B,'#f4eee0',btn='#d8a040',open_=.014,ccol='#3f8a8a');coat(B,'#3f8a8a',gap=.040,flare=.22) if False else cardigan(B,'#3f8a8a',gap=.040,flare=.20,v=.085);badge(B,B.bv,-.092,-.120,.040,.013,'#e8c060','metal') if False else None;B.cam=dict(dist=1.55,dz=-.022,rim='#6fe8e0',warm='#ffd0a0');return 'u_dlob',(.45,.44),1
@ch9('tawan')
def _(a):
    B=body('m',.36,.25,{'head/head-square':.30,'chin/chin-prominent-incr':.20,'cheek/lr-cheek-bones-incr':.25,'nose/nose-scale-vert-incr':.10},a.ex({'eyebrows-left-inner-up':.40,'eyebrows-right-inner-up':.40,'mouth-compression':.26}),SK['tan'],old=.10,yaw=a.yaw-8,pitch=a.pitch-1,**a.k)
    hair(B,short(.024,.028,.006,.3,.004),'#14100e',n=12500,nclump=360,clump=.5,frizz=.0006);brows(B,'#14100e',arch=.0026,thick=.0072);creases(B,'#54301c',.20)
    bv=shirt(B,'#a08a5e',btn='#c8a850',open_=.010,ccol='#a8926a');bv=B.bv;m=mat('#a08a5e','fabric',var=.05,scale=9);[pocket(B,bv,m,s*.080,-.130) for s in(-1,1)];boards(B,bv,'#3a2a22',2);badge(B,bv,.080,-.106,.044,.011,'#22201c');badge(B,bv,-.080,-.106,.030,.011,'#c8a24a','metal');B.cam=dict(dist=1.58,dz=-.026,rim='#90b8ff',warm='#ffcc94');return 'u_muds',(.60,.50),1
@ch9('theem')
def _(a):
    B=body('m',.38,.0,{'head/head-oval':.40,'chin/chin-width-decr':.15,'nose/nose-scale-horiz-decr':.20,'cheek/lr-cheek-bones-incr':.20},a.ex({**smile(.36),'eyebrows-right-up':.35,'eye-left-slit':.12,'eye-right-slit':.12}),SK['light'],old=.10,yaw=a.yaw+9,pitch=a.pitch-1,roll=-2,**a.k)
    hair(B,short(.034,.058,.016,.75,.005),'#2a1a14',n=14500,nclump=460,clump=.76,frizz=.0004);brows(B,'#2a1a14',arch=.0030,thick=.0054);glasses(B,'#c8ccd2',.0210,2.6,.0009,.76,kind='metal')
    shirt(B,'#f2f4f8',btn='#c8ccd4',open_=.018);coat(B,'#33506a',gap=.040,flare=.26);pen(B,B.bv,.082,-.118);B.cam=dict(dist=1.56,dz=-.028,rim='#8fc8ff',warm='#ffd4a8');return 'u_lakev',(.55,.62),1
@ch9('nipa')
def _(a):
    B=body('f',.70,-.05,{'head/head-oval':.30,'cheek/lr-cheek-volume-decr':.10,'eyes/lr-eye-bag-incr':.9,'chin/chin-width-decr':.10},a.ex({'eyebrows-left-inner-up':.60,'eyebrows-right-inner-up':.60,'mouth-compression':.14,'eye-left-slit':.10,'eye-right-slit':.10}),SK['mid'],old=.70,yaw=a.yaw-7,pitch=a.pitch+4,roll=-2,**a.k)
    P=greyed(B,long(-.010,-.040,vol=.012,ln=.13,out=.24),'#3a302c','#bcb4ac',9800,3200,nclump=420,clump=.66);brows(B,'#4a3c34',arch=.0030,thick=.0042);creases(B,'#6a3a26',.75);earrings(B,'#e8e0d0')
    tee(B,'#efe6d6',r=.064,v=.048);cardigan(B,'#8a7a9a',gap=.050,flare=.24,v=.075);B.cam=dict(dist=1.55,dz=-.030,rim='#a8b8ff',warm='#ffc894');return 'u_mom',(.40,.38),1
@ch9('luangsuk')
def _(a):
    B=body('m',.98,.10,{'head/head-round':.35,'cheek/lr-cheek-bones-incr':.25,'nose/nose-scale-horiz-incr':.30,'eyes/lr-eye-bag-incr':.9,'mouth/mouth-scale-horiz-incr':.10},a.ex({**smile(.20),'eyebrows-left-inner-up':.20,'eyebrows-right-inner-up':.20,'eye-left-slit':.22,'eye-right-slit':.22}),SK['tan'],old=.98,yaw=a.yaw+7,pitch=a.pitch+3,**a.k)
    brows(B,'#a8a098',arch=.0026,thick=.0060);creases(B,'#54301c',1.1);robe(B);B.cam=dict(dist=1.57,dz=-.030,rim='#a0b0ff',warm='#ffbe78');return 'u_dwat',(.46,.34),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K9];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
