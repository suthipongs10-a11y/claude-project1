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
def scarf_head(B,col,dot):
    # ผ้าโพกหัวลายดอก: เปลือกครอบกะโหลกเหนือหน้าผาก ปมผูกด้านข้าง
    e=(B.eye[0][0]+B.eye[1][0])/2;m=mat(col,'fabric',var=.14,scale=9);d=mat(dot,'fabric',var=.05);V=[];F=[];nu,nv=36,14
    at=lambda x,y,z:e+B.dirv(np.array([[x,y,z]]))[0] if np.ndim(B.dirv(np.array([[x,y,z]])))==2 else e+B.dirv((x,y,z))
    C=(0,.088,.020);R=(.095,.119,.112)
    for j in range(nv+1):
        t=j/nv;el=math.radians(90-t*78)
        for i in range(nu):
            az=i*math.tau/nu;fr=max(0,-math.sin(az));l=el+math.radians(18)*fr*t;w=1+.022*math.sin(az*7+t*5)*t
            V.append(tuple(at(C[0]+R[0]*w*math.cos(l)*math.cos(az),C[1]+R[1]*w*math.cos(l)*math.sin(az),C[2]+R[2]*w*math.sin(l))))
    for j in range(nv):
        for i in range(nu):F.append((j*nu+i,j*nu+(i+1)%nu,(j+1)*nu+(i+1)%nu,(j+1)*nu+i))
    me=bpy.data.meshes.new('sc');me.from_pydata(V,[],F);me.materials.append(m);me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));o=bpy.data.objects.new('sc',me);bpy.context.collection.objects.link(o);q=o.modifiers.new('s','SOLIDIFY');q.thickness=.004;q.offset=1
    for k in range(34):
        j=4+(k*5)%(nv-5);i=(k*11)%nu;p=np.array(V[j*nu+i]);c=np.array(at(*C));n=(p-c)/np.linalg.norm(p-c);[ball(*(p+n*.0045+.0055*np.array([math.cos(z*math.tau/5),0,math.sin(z*math.tau/5)])),.0032,d) for z in range(5)];ball(*(p+n*.006),.0026,mat('#f0a030','fabric'))
    p=at(.090,.046,.040);[ball(*(np.array(p)+np.array(v)),r,m,s) for v,r,s in(((0,0,0),.014,(1,1,1)),((.018,-.004,.016),.019,(1.3,.5,.8)),((.020,-.004,-.018),.019,(1.1,.5,1.3)))]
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
# ---------- s18 ----------
@ch8('toey')
def _(a):
    B=body('m',.38,.05,{'head/head-square':.25,'chin/chin-width-incr':.15,'cheek/lr-cheek-volume-incr':.1,'nose/nose-scale-vert-incr':.1},a.ex({**smile(.34),'eyebrows-left-up':.12,'eyebrows-right-up':.12,'eye-left-slit':.12,'eye-right-slit':.12}),SK['light'],old=.15,yaw=a.yaw+8,pitch=a.pitch+1,**a.k)
    hair(B,short(.016,.050,.016,.25,.004,messy=.04),'#15110f',n=13500,nclump=420,clump=.66,frizz=.0007);brows(B,'#15110f',arch=.0024,thick=.0058);creases(B,'#6a3e2a',.30)
    polo(B,'#2f6a86','#f0e8d8');lanyard(B,'#e0a83a','#f4f6f2');bv=B.bv;m=mat('#2f6a86','fabric',var=.06,scale=9);pocket(B,bv,m,.080,-.130);[pen(B,bv,.066+i*.014,-.112) for i in range(2)];B.cam=dict(dist=1.55,dz=-.028,rim='#8fe0ff',warm='#ffd0a0');return 'u_glass',(.6,.4),1
@ch8('joe')
def _(a):
    B=body('m',.18,-.40,{'head/head-oval':.4,'chin/chin-width-decr':.2,'cheek/lr-cheek-volume-decr':.25,'eyes/lr-eye-bag-incr':.9,'nose/nose-scale-horiz-decr':.1},a.ex({'eyebrows-left-inner-up':.50,'eyebrows-right-inner-up':.50,'mouth-compression':.22,'eye-left-slit':.16,'eye-right-slit':.16}),SK['light'],yaw=a.yaw-9,pitch=a.pitch+3,roll=2,**a.k)
    hair(B,short(.024,.066,.020,.45,.010,messy=.30),'#211815',n=13500,nclump=330,clump=.6,frizz=.0018);brows(B,'#211815',arch=.0018,thick=.0050);glasses(B,'#2a2420',.0215,3.2,.0017,.82)
    shirt(B,'#e8dcc4',btn='#b8a888',open_=.012,ccol='#f0e6d0');bl=cardigan(B,'#7a4a3a',gap=.040,flare=.18,v=.070);B.cam=dict(dist=1.55,dz=-.028,rim='#7aeab8',warm='#ffc880');return 'u_acct',(.35,.45),1
@ch8('mee')
def _(a):
    B=body('m',.80,.85,{'head/head-round':.6,'cheek/lr-cheek-volume-incr':.6,'chin/chin-width-incr':.3,'nose/nose-scale-horiz-incr':.35,'eyes/lr-eye-bag-incr':.6},a.ex({**smile(.30),'eyebrows-left-up':.18,'eyebrows-right-up':.18,'eye-left-slit':.18,'eye-right-slit':.18}),SK['tan'],old=.8,yaw=a.yaw+7,pitch=a.pitch+1,**a.k)
    greyed(B,short(.014,.018,.008,.1,.004),'#3a3634','#a8a4a0',6500,2600,nclump=360,clump=.35);brows(B,'#2a2624',arch=.0020,thick=.0080);creases(B,'#5a2e1a',.75);mustache(B,'#4a4440',n=1100,w=.030,th=.008,ln=.0080)
    bv=tee(B,'#f0ece0',r=.070,v=.046);bv=B.bv if getattr(B,'bv',None) else bv
    for s in(-1,1):
        P=[front(bv,s*x,B.nk[2]+z,.006) for x,z in((.070,-.010),(.066,-.050),(.060,-.095),(.056,-.150))];P=[tuple(p) for p in P if p is not None];len(P)>1 and tube(P,.0075,mat('#a83a30','fabric',var=.1))
    P=[front(bv,-.066+i*.011,B.nk[2]-.120,.008) for i in range(13)];Q=[front(bv,-.070+i*.0117,B.nk[2]-.205,.010) for i in range(13)];V=[tuple(p) for p in P+Q if p is not None]
    if len(V)==26:
        import bpy as _b;me=_b.data.meshes.new('ap');me.from_pydata(V,[],[(i,i+1,14+i,13+i) for i in range(12)]);me.materials.append(mat('#b8443a','fabric',var=.12,scale=9));o=_b.data.objects.new('ap',me);_b.context.collection.objects.link(o)
    B.cam=dict(dist=1.62,dz=-.030,rim='#6fa8ff',warm='#ffc070');return 'u_cook',(.40,.42),1
@ch8('noi')
def _(a):
    B=body('f',.90,.10,{'cheek/lr-cheek-bones-incr':.35,'head/head-round':.3,'eyes/lr-eye-bag-incr':.9,'nose/nose-scale-horiz-incr':.2},a.ex({**smile(.20),'eyebrows-right-up':.25,'eye-left-slit':.20,'eye-right-slit':.20}),SK['dark'],old=.95,yaw=a.yaw-8,pitch=a.pitch+2,**a.k)
    greyed(B,long(-.026,.040,vol=.006,ln=.04,out=.10),'#4a4440','#c8c2ba',7000,5500,nclump=400,clump=.6);brows(B,'#6a625a',arch=.0024,thick=.0046);creases(B,'#4a2616',1.10);scarf_head(B,'#c84a5a','#f0d8a0')
    shirt(B,'#6a8f8a',btn='#e0e8dc',open_=.016,ccol='#7a9f98');B.cam=dict(dist=1.56,dz=-.026,rim='#8fc0ff',warm='#ffc890');return 'u_pantry',(.30,.40),1
@ch8('may')
def _(a):
    B=body('f',.12,-.45,{**YF,'head/head-oval':.3,'cheek/lr-cheek-volume-decr':.35,'cheek/lr-cheek-bones-incr':.3,'eyes/lr-eye-bag-incr':.9,'eyes/lr-eye-scale-incr':.3},a.ex({'eyebrows-left-inner-up':.40,'eyebrows-right-inner-up':.40,'mouth-compression':.12}),SK['light'],yaw=a.yaw+9,pitch=a.pitch+2,roll=-2,**a.k)
    P=hair(B,long(.000,-.090,vol=.010,ln=.20,out=.30),'#15110f',n=14500,nclump=380,clump=.68,frizz=.0024);tuck(B,P,1);brows(B,'#15110f',arch=.0022,thick=.0046);wisps(B,'#15110f') if False else None
    hood(B,'#5a6470','#aab4bc');B.cam=dict(dist=1.55,dz=-.030,rim='#ffb868',warm='#a8c0e8');return 'u_pipe',(.55,.45),1
@ch8('film')
def _(a):
    B=body('m',.03,-.40,{'head/head-round':.2,'cheek/lr-cheek-volume-decr':.25,'eyes/lr-eye-scale-incr':.35,'eyes/lr-eye-bag-incr':.6,'chin/chin-width-decr':.2},a.ex({'eyebrows-left-inner-up':.60,'eyebrows-right-inner-up':.60,'mouth-depression':.10}),SK['tan'],yaw=a.yaw-8,pitch=a.pitch+2,**a.k)
    hair(B,short(.020,.064,.018,.42,.012,messy=.40),'#1a1310',n=13500,nclump=320,clump=.62,frizz=.0020);brows(B,'#1a1310',arch=.0018,thick=.0054)
    bv=tee(B,'#b8a06a',r=.064,v=.046);open_shirt(B,'#4a5a4a',off=.024,gap=.058,flare=.17);phones(B,'#22262c','#ff7a5a');B.cam=dict(dist=1.55,dz=-.028,rim='#ffce8a',warm='#c8d0e0');return 'u_cell',(.55,.45),1
# ---------- s19 ----------
@ch8('thaen')
def _(a):
    B=body('m',.58,.10,{'head/head-oval':.3,'cheek/lr-cheek-volume-incr':.15,'chin/chin-width-incr':.05,'eyes/lr-eye-bag-incr':.85,'nose/nose-scale-vert-incr':.12},a.ex({**smile(.16),'eyebrows-left-inner-up':.22,'eyebrows-right-inner-up':.22,'eye-left-slit':.18,'eye-right-slit':.18}),SK['mid'],old=.55,yaw=a.yaw+8,pitch=a.pitch+4,**a.k)
    greyed(B,short(.012,.044,.012,.45,.004,messy=.02),'#1c1816','#8a8680',9500,1500,nclump=460,clump=.7);brows(B,'#1c1816',arch=.0020,thick=.0060);creases(B,'#6a3a24',.62)
    shirt(B,'#e4e6e0',btn='#b8bcb4',open_=.010,ccol='#eef0ea');bl=cardigan(B,'#5a5a44',gap=.044,flare=.18,v=.082);m=mat('#e4e6e0','fabric',var=.05,scale=9);pen(B,B.bv,.066,-.112);B.cam=dict(dist=1.56,dz=-.030,rim='#8fd0ff',warm='#ffd0a0');return 'u_inter',(.30,.45),1
@ch8('jiab')
def _(a):
    B=body('f',.44,.05,{**YF,'head/head-oval':.25,'cheek/lr-cheek-bones-incr':.45,'chin/chin-prominent-incr':.10,'mouth/mouth-scale-horiz-incr':.15,'eyes/lr-eye-scale-incr':.2},a.ex({**smile(.10),'eyebrows-left-up':.30,'eyebrows-right-up':.18,'mouth-compression':.10}),SK['light'],old=.25,yaw=a.yaw-8,pitch=a.pitch-1,**a.k)
    P=hair(B,long(-.020,-.022,vol=.020,ln=.09,out=.18,bw=24),'#2a1814',n=15000,nclump=460,clump=.72,frizz=.0007);brows(B,'#2a1814',arch=.0042,thick=.0044);creases(B,'#6a3a28',.25);earrings(B,'#f0ece0')
    shirt(B,'#f0e4d4',btn='#d8c8b0',open_=.018);bl=cardigan(B,'#b8443a',gap=.036,flare=.20,v=.085);lanyard(B,'#e0a83a');B.cam=dict(dist=1.55,dz=-.028,rim='#8fe8d8',warm='#ffc890');return 'u_glass',(.55,.42),1
@ch8('sing')
def _(a):
    B=body('m',.88,.35,{'head/head-square':.35,'cheek/lr-cheek-bones-incr':.3,'chin/chin-width-incr':.3,'nose/nose-scale-horiz-incr':.4,'eyes/lr-eye-bag-incr':.7},a.ex({**smile(.34),'eyebrows-left-up':.40,'eyebrows-right-up':.12,'eye-left-slit':.10,'eye-right-slit':.24}),SK['dark'],old=.95,yaw=a.yaw+10,pitch=a.pitch+1,roll=4,**a.k)
    greyed(B,short(.020,.034,.012,.2,.006,messy=.20),'#5a5450','#e0dcd4',3800,6500,nclump=340,clump=.45);brows(B,'#a8a49c',arch=.0026,thick=.0085);creases(B,'#4a2412',1.05);mustache(B,'#c8c4bc',n=1200,w=.030,th=.008,ln=.0085)
    shirt(B,'#c86a3a',btn='#f0e0c0',open_=.030,ccol='#d87a48');m=mat('#c86a3a','fabric',var=.08,scale=9);pocket(B,B.bv,m,.080,-.130)
    B.cam=dict(dist=1.60,dz=-.030,rim='#7f9cff',warm='#ffb868');return 'u_row',(.30,.42),1
@ch8('koi')
def _(a):
    B=body('f',.24,-.10,{**YF,'head/head-oval':.35,'cheek/lr-cheek-bones-incr':.25,'chin/chin-prominent-incr':.10,'eyes/lr-eye-bag-incr':.75,'nose/nose-scale-horiz-decr':.1},a.ex({'eyebrows-left-down':.30,'eyebrows-right-down':.30,'mouth-compression':.32,'eye-left-slit':.10,'eye-right-slit':.10}),SK['mid'],old=.05,yaw=a.yaw-8,pitch=a.pitch+2,roll=-2,**a.k)
    P=hair(B,long(-.010,-.075,vol=.008,ln=.16,out=.22),'#1a1210',n=14500,nclump=420,clump=.70,frizz=.0018);tuck(B,P,-1);brows(B,'#1a1210',arch=.0014,thick=.0056)
    shirt(B,'#7a9a6a',btn='#e0e8d0',open_=.020,ccol='#8aaa78');B.cam=dict(dist=1.55,dz=-.028,rim='#ff9ae0',warm='#ffd0b0');return 'u_orch',(.45,.45),1
# ---------- s20 ----------
@ch8('thawat')
def _(a):
    B=body('m',.62,.40,{'head/head-square':.30,'cheek/lr-cheek-volume-incr':.35,'chin/chin-width-incr':.20,'eyes/lr-eye-bag-incr':1.0,'nose/nose-scale-vert-incr':.10},a.ex({'eyebrows-left-inner-up':.55,'eyebrows-right-inner-up':.55,'mouth-compression':.30,'eye-left-slit':.10,'eye-right-slit':.10}),SK['light'],old=.60,yaw=a.yaw-9,pitch=a.pitch+4,roll=-2,**a.k)
    greyed(B,short(.030,.030,.016,.55,.006,messy=.06),'#2a2522','#a8a29a',7600,2600,nclump=440,clump=.68);brows(B,'#2a2420',arch=.0022,thick=.0060);creases(B,'#6a3a28',.75);glasses(B,'#8a8e92',.0205,2.8,.0010,.78,kind='metal')
    shirt(B,'#dfe6ee',btn='#b8c0c8',open_=.012,ccol='#eaf0f4');bv=B.bv;P=[front(bv,x,B.nk[2]+z,.016) for x,z in((.004,-.022),(.007,-.055),(.012,-.085),(.018,-.130),(.022,-.180))];P=[tuple(p) for p in P if p is not None];len(P)>1 and tube(P,.0085,mat('#7a2f3a','fabric',var=.08));cardigan(B,'#3a4254',gap=.052,flare=.22,v=.090);lanyard(B,'#d8b04a') if False else None
    B.cam=dict(dist=1.57,dz=-.030,rim='#86a8ff',warm='#ffca90');return 'u_dir',(.42,.42),1
@ch8('imjai')
def _(a):
    B=body('f',.72,-.05,{'head/head-oval':.25,'cheek/lr-cheek-bones-incr':.40,'chin/chin-prominent-incr':.15,'eyes/lr-eye-bag-incr':.8,'nose/nose-scale-vert-incr':.08},a.ex({'mouth-compression':.38,'eyebrows-left-down':.20,'eyebrows-right-down':.20,'eyebrows-right-up':.18}),SK['mid'],old=.75,yaw=a.yaw+8,pitch=a.pitch,**a.k)
    greyed(B,long(-.030,.052,vol=.012,ln=.045,out=.16),'#3a3430','#d0cac2',7200,6000,nclump=420,clump=.66);brows(B,'#5a4e46',arch=.0036,thick=.0046);creases(B,'#6a3a26',.85);glasses(B,'#7a2f3a',.0215,2.2,.0015,.76);earrings(B,'#f0ece0')
    shirt(B,'#e8dcc0',btn='#c8b48a',open_=.014,ccol='#f2e8d0');bv=B.bv;m=mat('#e8dcc0','fabric',var=.06,scale=9);cardigan(B,'#4a7a52',gap=.048,flare=.22,v=.080)
    L=[front(bv,s*x,B.nk[2]+z,.0050) for s,x,z in((-1,.050,-.020),(-1,.040,-.060),(-1,.022,-.105),(1,.0,-.138),(1,.022,-.105),(1,.040,-.060),(1,.050,-.020))];L=[tuple(p) for p in L if p is not None];len(L)>2 and tube(L,.0022,mat('#c83a2e','fabric',var=.05));p=front(bv,0,B.nk[2]-.150,.012)
    if p is not None:g=mat('#d8b04a','metal',rough=.18);cyl(p[0]-.010,p[1]+.008,p[2]-.006,.0125,.018,g,rot=(90,0,0),seg=20);box(p[0]+.012,p[1]-.002,p[2]-.0,.026,.012,.009,g,.002);ring(p[0]-.010,p[1]-.002,p[2]+.010,.005,.0012,g)
    B.cam=dict(dist=1.55,dz=-.032,rim='#8fd0ff',warm='#ffd0a0');return 'u_forty',(.55,.44),1
@ch8('taew')
def _(a):
    B=body('f',.10,-.20,{**YF,'head/head-round':.35,'cheek/lr-cheek-volume-incr':.20,'eyes/lr-eye-scale-incr':.45,'eyes/lr-eye-bag-incr':.4},a.ex({'eyebrows-left-inner-up':.35,'eyebrows-right-inner-up':.45,'mouth-compression':.10,'eyebrows-right-up':.20}),SK['light'],yaw=a.yaw-9,pitch=a.pitch+3,roll=3,**a.k)
    P=hair(B,long(-.004,-.012,vol=.018,ln=.075,out=.20,bw=26),'#241614',n=15000,nclump=430,clump=.66,frizz=.0012);tuck(B,P,-1);brows(B,'#1f1412',arch=.0026,thick=.0044);earrings(B,'#7ad0c0')
    tee(B,'#f4efe2',r=.064,v=.046);open_shirt(B,'#d87a6a',off=.031,gap=.056,flare=.18);bv=B.bv
    for i,c in enumerate(('#3a7ad8','#e8b83a','#4aa86a','#d84a8a')):
        p=front(bv,.074+i*.0115,B.nk[2]-.118,.026)
        if p is not None:cyl(p[0],p[1],p[2]-.030,.0036,.050,mat('#f0ece4','gloss',rough=.2,var=0),seg=12);cyl(p[0],p[1],p[2]+.012,.0040,.018,mat(c,'gloss',rough=.2,var=0),seg=12)
    B.cam=dict(dist=1.55,dz=-.028,rim='#7fe0d0',warm='#ffd0a8');return 'u_forty',(.25,.46),1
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
