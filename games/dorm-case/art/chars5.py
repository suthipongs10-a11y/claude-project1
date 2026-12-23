# ตัวละครซีซั่น 2 ตอนที่ 5 เก้าคน · ใช้แบบเดียวกับ chars4.py: python chars5.py <id ...> ตัวอย่าง · a = 8 เฟรม · c = ซ้อนฉากหลังรวมแผ่น
import sys,json,math,random,os
import numpy as np
import bpy
import chars,plib
from chars import *
import chars2,chars3,chars4
from chars2 import polo,open_shirt,big_hood,halfrim,stitches,jacket,towel
from chars3 import creases,crook,earrings,wisps,tuck,greyed,coat,keys,pen,plaid
from chars4 import necklace,shawl
from blib import box,ball,tube,cyl,ring,mat
from PIL import Image
K5=[]
def ch5(k):
    def d(f):chars.C[k]=f;K5.append(k);return f
    return d
def dip(B,P,col,z0,z1,off=.0007,n=5200):
    # ปลายผมย้อมสี: วางเส้นสีทับเฉพาะช่วงปลายของเส้นผมที่ปลูกไว้แล้ว
    L=B.loc(P[:,-1]);i=np.where((L[:,2]<z1))[0];i=i[:n];X=P[i];k=X.shape[1];Q=[]
    for x in X:
        z=B.loc(x)[:,2];j=np.where(z<z1)[0]
        if len(j)<3:continue
        s=x[max(0,j[0]-1):];t=np.linspace(0,len(s)-1,9);a=np.floor(t).astype(int);b=np.minimum(a+1,len(s)-1);Q.append(s[a]*(1-(t-a))[:,None]+s[b]*(t-a)[:,None]+B.dirv((0,-1,0))*off)
    strands(np.array(Q),.00062,hairmat(col,.36))
def braid(B,side=1,c=(.060,.070,-.030),ln=.25,r=.017,band='#e0b452'):
    # เปียข้างพาดไหล่ลงหน้า: สามปอยสลับกัน
    rng=np.random.default_rng(6);p=np.array(B.at((c[0]*side,c[1],c[2])));N_=54;T=np.linspace(0,1,N_)
    cx_=lambda t:np.stack([side*(.020*np.sin(np.minimum(1,t*2)*1.57)),-.160*np.sin(np.minimum(1,t*1.55)*1.57),-ln*t],-1)
    for q in range(3):
        f=T*math.tau*2.6+q*math.tau/3;w=r*(1.08-.45*T);base=p+cx_(T)+np.stack([np.sin(f)*w*.95,-np.abs(np.sin(2*f))*0-.55*w*np.sin(2*f),0*T],-1);n=620;u=rng.normal(0,1,(n,2));u/=np.maximum(1,np.linalg.norm(u,axis=1)/1.35)[:,None];th=w*.60
        X=base[None]+np.stack([u[:,0][:,None]*th[None],u[:,1][:,None]*th[None],.25*u[:,0][:,None]*th[None]],-1);strands(X,.0007,B.hm,taper=.8)
    e=p+cx_(np.array([1.0]))[0];cyl(e[0],e[1],e[2]-.004,.0095,.013,mat(band,'gloss',var=0),seg=18)
    u=rng.normal(0,1,(420,2));strands(np.stack([e+np.stack([u[:,0]*.004*(1+1.3*t),u[:,1]*.004*(1+1.3*t),0*u[:,0]-.045*t],1) for t in np.linspace(0,1,8)],1),.0007,B.hm)
def phones(B,col='#1d2026',pad='#c8553d'):
    # หูฟังครอบหูคล้องคอ
    z=B.nk[2];b=B.bv;L=[]
    for t in np.linspace(-1,1,41):
        a=t*2.35;x=math.sin(a)*.082;y=.070-math.cos(a)*-.062;L.append((x,B.nk[1]+math.cos(a)*.060+.004,z+.004-.012*math.cos(a)))
    tube(L,.0062,mat(col,'gloss',rough=.3,var=0))
    for s in(-1,1):
        p=front(b,s*.056,z-.050,.017)
        if p is None:continue
        o=cyl(p[0],p[1],p[2],.030,.018,mat(col,'gloss',rough=.3,var=0),rot=(80,0,s*22),seg=36,bev=.004);cyl(p[0]+s*.003,p[1]-.010,p[2],.021,.010,mat('#c9ccd6','metal',rough=.25,var=0),rot=(80,0,s*22),seg=30,bev=.002);ring(p[0]-s*.001,p[1]+.006,p[2],.027,.0072,mat(pad,'fabric',var=.1),rot=(80,0,s*22));tube([(p[0],p[1]+.004,p[2]+.028),(s*.070,p[1]+.030,z+.006)],.0040,mat('#c9ccd6','metal',rough=.25,var=0))
def strap(B,bv,side,col,w=.030,z1=-.36):
    # สายสะพายกระเป๋าพาดเฉียง
    z=B.nk[2];strip_on(bv,side*.105,z-.010,-side*.125,z+z1,w,w,mat(col,'fabric',var=.12,scale=40),n=34,off=.008,thick=.004)
def crutch(B,side,col='#c8ced4'):
    # ไม้ค้ำรักแร้: เบาะบนยันใต้แขน โครงอะลูมิเนียมสองขา
    z=B.nk[2];x=side*.215;y=B.nk[1]-.030;m=mat(col,'metal',rough=.25,var=0);o=box(x,y,z-.150,.030,.125,.034,mat('#4a4f58','fabric',var=.15),.012)
    for s in(-1,1):tube([(x,y+s*.050,z-.150),(x+side*.004,y+s*.046,z-.30),(x+side*.010,y+s*.030,z-.62)],.0085,m)
@ch5('kong')
def _(a):
    B=body('m',.02,.05,{'chin/chin-width-incr':.25,'mouth/mouth-scale-horiz-incr':.35,'mouth/mouth-dimples-in':.6,'eyes/lr-eye-scale-incr':.25,'nose/nose-scale-horiz-incr':.15,'head/head-square':.15},a.ex({**smile(.48),'eyebrows-left-inner-up':.35,'eyebrows-right-inner-up':.35,'eyebrows-left-up':.2,'eyebrows-right-up':.2}),SK['tan'],yaw=a.yaw-8,pitch=a.pitch+1,roll=4,**a.k)
    hair(B,short(.022,.062,.014,.65,.017,messy=.55),'#120c0a',n=13000,nclump=300,clump=.62,frizz=.0022);brows(B,'#150e0b',arch=.0034,thick=.0064)
    # แผลเล็กปิดพลาสเตอร์ที่โหนกคิ้ว
    p=np.array(B.bvh.ray_cast(Vector(B.at((.040,-.12,.036))),Vector(B.dirv((0,1,0))),.3)[0]);o=box(p[0],p[1]-.0012,p[2]-.0045,.022,.0022,.0085,mat('#d8b08a','fabric',var=.05),.002,rot=(0,24,12))
    bv=tee(B,'#e0dccf',r=.066,v=.046);bv2=open_shirt(B,'#7a2f2c',off=.024,gap=.050,flare=.18);strip_on(bv2,.105,B.nk[2]-.118,.150,B.nk[2]-.128,.022,.022,mat('#f0c65a','fabric',var=.08),n=8,off=.004);crutch(B,-1)
    B.cam=dict(dist=1.58,dz=-.036,rim='#7fa4ff',warm='#ffc890');return 'u_dorm',(.35,.45),1
@ch5('pran')
def _(a):
    B=body('m',.52,.15,{'head/head-oval':.3,'cheek/lr-cheek-volume-decr':.25,'eyes/lr-eye-bag-incr':.6,'nose/nose-scale-depth-incr':.3,'chin/chin-prominent-incr':.25,'neck/neck-scale-vert-incr':.15},a.ex({'mouth-compression':.35,'eyebrows-left-down':.15,'eyebrows-right-down':.15}),SK['mid'],old=.55,yaw=a.yaw+9,pitch=a.pitch-2,**a.k)
    hl=((0,.078),(18,.082),(29,.080),(37,.058),(43,.028),(49,-.006),(58,-.022),(66,.004),(80,.014),(98,.006),(112,-.016),(135,-.052),(180,-.068))
    greyed(B,short(-.026,.040,.010,.15,.008),'#1a1614','#c4c2be',9000,2300,nclump=420,clump=.4,line=hl);brows(B,'#2a2320',arch=.0024,thick=.0058);creases(B,'#653a26',.75)
    halfrim(B,'#2a2e36');polo(B,'#e9e4d4','#22345e');bv=B.bv;z=B.nk[2]
    # ปักรูปรถรางที่อก
    badge(B,bv,.074,-.106,.040,.016,'#22345e');badge(B,bv,.074,-.098,.030,.006,'#f4c25a')
    # มือถือสองเครื่องเสียบกระเป๋าอก
    m=mat('#ddd7c4','fabric',var=.05);pocket(B,bv,m,-.080,-.150,w=.060,h=.058,flap=False)
    for q,c in((-.093,'#17191e'),(-.066,'#8a939c')):
        p=front(bv,q,z-.128,.008);box(p[0],p[1],p[2],.022,.006,.040,mat(c,'gloss',rough=.2,var=0),.003)
    B.cam=dict(dist=1.55,dz=-.030,rim='#86b4ff',warm='#ffd0a0');return 'u_depot',(.35,.35),-1
@ch5('mew')
def _(a):
    B=body('f',.0,-.35,{**YF,'eyes/lr-eye-scale-incr':.55,'chin/chin-width-decr':.2,'head/head-round':.25,'nose/nose-scale-vert-decr':.2,'eyes/lr-eye-bag-incr':.55},a.ex({'eyebrows-left-inner-up':.65,'eyebrows-right-inner-up':.65,'eye-left-slit':.15,'eye-right-slit':.15,'mouth-depression':.15}),SK['light'],yaw=a.yaw+6,pitch=a.pitch+4,roll=-3,gaze=(a.k.pop('gx',0)+.12,-.12),**a.k)
    P=hair(B,long(.016,-.066,bang=.018,vol=.018,ln=.19,out=.7,bw=24),'#100c0d',n=15000,nclump=430,clump=.58,frizz=.0018);dip(B,P,'#1fa06a',-.07,-.018);brows(B,arch=.002,thick=.0042)
    bv=tee(B,'#3f5f78',r=.062,v=.044);apron_=mat('#d8c8a4','fabric',var=.12,scale=26);z=B.nk[2];R=[]
    for t in np.linspace(0,1,14):
        w=.080+.03*max(0,t-.3);row=[front(bv,x,z-.075-.27*t,.009) for x in np.linspace(-w,w,18)]
        if all(p is not None for p in row):R.append(row)
    grid(R,apron_,.004)
    for s in(-1,1):strip_on(bv,s*.052,z-.012,s*.068,z-.080,.014,.014,apron_,n=12,off=.008)
    pen(B,bv,.050,-.112);badge(B,bv,-.040,-.112,.036,.018,'#2f7d86')
    B.cam=dict(dist=1.52,dz=-.030,rim='#7fe0c0',warm='#ffd2a4');return 'u_copy',(.75,.4),-1
@ch5('peem')
def _(a):
    B=body('m',.10,-.05,{'chin/chin-bones-incr':.3,'cheek/lr-cheek-bones-incr':.3,'eyes/lr-eye-scale-decr':.1,'mouth/mouth-lowerlip-volume-incr':.4,'head/head-oval':.3},a.ex({**smile(.28),**crook(.45),'eyebrows-right-up':.35,'eye-left-slit':.18,'eye-right-slit':.18}),('#b9866a','#9a4f48'),yaw=a.yaw+10,pitch=a.pitch-1,roll=-3,**a.k)
    P=hair(B,long(-.014,-.075,vol=.018,ln=.20,out=.55),'#1d1310',n=14500,nclump=380,clump=.6,curl=.003,frizz=.0022);tuck(B,P,1);tuck(B,P,-1);brows(B,'#1a110d',arch=.003,thick=.0058)
    beard(B,'#1c120d',n=2300,ln=.0034,rad=.00024);mustache(B,'#1c120d',n=620,ln=.0048,rad=.00025)
    tee(B,'#20232b',r=.064,v=.046);bv=cardigan(B,'#7c4a5a',gap=.040,flare=.26,v=.07) or B.bv;B.bv=bv if hasattr(bv,'ray_cast') else B.bv;phones(B)
    B.cam=dict(dist=1.55,dz=-.030,rim='#ff7a68',warm='#ffc890');return 'u_radio',(.3,.4),1
@ch5('pin')
def _(a):
    B=body('f',.02,-.15,{**YF,'cheek/lr-cheek-bones-incr':.35,'chin/chin-width-decr':.25,'eyes/lr-eye-scale-incr':.35,'mouth/mouth-upperlip-volume-incr':.2,'eyes/lr-eye-bag-incr':.35},a.ex({'eyebrows-left-down':.35,'eyebrows-right-down':.35,'eyebrows-left-extern-up':.35,'eyebrows-right-extern-up':.35,'mouth-compression':.25}),('#c69a80','#b8383e'),yaw=a.yaw-10,pitch=a.pitch-2,**a.k)
    s=tied((0,.175,.075),vol=.006,over=1.05,up=.2);hair(B,s,'#1a0f0d',n=15000,nclump=560,clump=.42,frizz=.0007);tail(B,1,(0,.165,.070),ln=.30)
    wisps(B,[((-.036,.008,.058),(-.072,-.004,.030),(-.066,.000,-.046)),((.040,.010,.058),(.074,-.002,.026),(.068,.004,-.040))],'#1a0f0d');brows(B,'#1a100d',arch=.0044,thick=.0044);earrings(B,'#d8b24a')
    shirt(B,'#d6dbe6',btn='#8a93a8',open_=.010,ccol='#e2e6ee');bv=coat(B,'#7a1f2e',gap=.030,flare=.30,off=.021,lap=.036,var=.08,depth=.19);badge(B,bv,.088,-.104,.022,.022,'#c9ccd6','metal')
    B.cam=dict(dist=1.54,dz=-.030,rim='#a08cff',warm='#ffcfa0');return 'u_club',(.65,.4),1
@ch5('dream')
def _(a):
    B=body('m',.03,-.75,{'eyes/lr-eye-scale-incr':.45,'eyes/lr-eye-bag-incr':1.3,'cheek/lr-cheek-volume-decr':.5,'chin/chin-width-decr':.35,'neck/neck-scale-horiz-decr':.45,'nose/nose-scale-horiz-decr':.2},a.ex({'eyebrows-left-inner-up':.55,'eyebrows-right-inner-up':.55,'eye-left-slit':.25,'eye-right-slit':.25}),('#c49a80','#a06058'),yaw=a.yaw-9,pitch=a.pitch+4,roll=2,**a.k)
    hair(B,short(-.012,.088,.014,.9,.026,messy=.8),'#15100e',n=14000,nclump=260,clump=.68,frizz=.0036);brows(B,arch=.0012,thick=.0050);creases(B,'#6b4232',.3,brow=False)
    glasses(B,'#3a5f94',.0228,3.0,.0018,.84);bv=tee(B,'#c9c3b2',r=.064,v=.046);bv2=open_shirt(B,'#30455c',off=.024,gap=.062,flare=.12)
    lanyard(B,bv,'#f4c25a','#e8ecf2','#22345e')
    B.cam=dict(dist=1.55,dz=-.018,rim='#6fe0b0',warm='#ffc890');return 'u_depot',(.28,.35),1
@ch5('wang')
def _(a):
    B=body('m',.72,.55,{'cheek/lr-cheek-volume-incr':.5,'head/head-round':.45,'nose/nose-scale-horiz-incr':.45,'eyes/lr-eye-bag-incr':1.1,'chin/chin-width-incr':.3,'neck/neck-scale-horiz-incr':.35},a.ex({**smile(.18),'eyebrows-left-inner-up':.4,'eyebrows-right-inner-up':.4,'eye-left-slit':.35,'eye-right-slit':.35}),SK['dark'],old=.9,yaw=a.yaw+7,pitch=a.pitch+1,roll=-3,**a.k)
    greyed(B,short(.018,.022,.012,.1,.004),'#26211f','#a8a6a4',6500,2600,nclump=360,clump=.3);brows(B,'#4a423e',arch=.0022,thick=.0074);creases(B,'#4a2616',1.1);mustache(B,'#3a322e',n=700,w=.027,th=.009,ln=.009);mustache(B,'#a29e9a',n=280,w=.026,th=.008,ln=.009)
    bv=shirt(B,'#5e6f7c',btn='#c8ccd4',open_=.022,ccol='#6a7b88');m=mat('#5e6f7c','fabric',var=.07,scale=9)
    for s in(-1,1):pocket(B,bv,m,s*.082,-.128)
    boards(B,bv,'#2c3844');badge(B,bv,-.082,-.100,.046,.012,'#d8dce4')
    # วิทยุเครื่องเล็กโผล่จากกระเป๋าเสื้อ
    z=B.nk[2];p=front(bv,.082,z-.116,.012);box(p[0],p[1],p[2]-.008,.044,.014,.042,mat('#8a3428','gloss',rough=.35,var=.05),.004);cyl(p[0]-.008,p[1]-.008,p[2]+.012,.010,.003,mat('#1c1e22','gloss',var=0),rot=(90,0,0),seg=24);box(p[0]+.012,p[1]-.008,p[2]+.006,.012,.002,.014,mat('#ffd890','emit',emit=1.4),0);tube([(p[0]+.018,p[1],p[2]+.030),(p[0]+.034,p[1]+.004,p[2]+.110)],.0012,mat('#c9ccd6','metal',rough=.2,var=0))
    towel(B,bv,'#c8ccc0','#4a7a94')
    B.cam=dict(dist=1.58,dz=-.032,rim='#7aa4ff',warm='#ffc284');return 'u_depot',(.6,.4),-1
@ch5('nim')
def _(a):
    # แม่ของเอม เค้าหน้าเดียวกัน
    B=body('f',.62,.25,{'eyes/lr-eye-scale-incr':.30,'head/head-oval':.35,'cheek/lr-cheek-bones-incr':.35,'nose/nose-scale-horiz-incr':.15,'eyes/lr-eye-bag-incr':1.0,'mouth/mouth-scale-horiz-decr':.1},a.ex({'eyebrows-left-inner-up':.8,'eyebrows-right-inner-up':.8,**smile(.10),'eye-left-slit':.22,'eye-right-slit':.22}),SK['tan'],old=.7,yaw=a.yaw-7,pitch=a.pitch+4,gaze=(a.k.pop('gx',0),-.10),**a.k)
    s=tied((0,.170,-.030),vol=.010,over=1.06,up=.35);greyed(B,s,'#1c1412','#a8a4a0',12500,1500,nclump=520,clump=.45);bun(B,(.030,.150,-.045),.032)
    wisps(B,[((-.040,.010,.056),(-.076,-.002,.032),(-.070,.002,-.030)),((.040,.012,.058),(.076,.000,.026),(.068,.006,-.030))],'#3a302c');brows(B,'#2a201c',arch=.0026,thick=.0040);creases(B,'#663824',.85)
    m=plaid(B,'#8a5a78','#5a3650','#d8b0b8',.024,.024);sh=shell(B,m,off=.012,neck=neckline(v=.070,low=True),seed=3);bv=B.bv=bvh_of(sh);collar(B,m,gap=30,bv=bv,drop=.050,flare=.022);strip_on(bv,0,B.nk[2]-.085,0,B.nk[2]-.40,.022,.022,m,off=.003,thick=.002);buttons(bv,B,mat('#f0e8e0','gloss',var=0),z0=-.105)
    necklace(B,bv,'#c9a24a',q=-.050,w=.036)
    B.cam=dict(dist=1.54,dz=-.028,rim='#8ab0ff',warm='#ffd4a8');return 'u_409',(.25,.45),1
@ch5('em')
def _(a):
    B=body('f',.0,-.30,{**YF,'eyes/lr-eye-scale-incr':.60,'head/head-oval':.35,'cheek/lr-cheek-bones-incr':.2,'chin/chin-width-decr':.15,'mouth/mouth-scale-horiz-decr':.1},a.ex({**smile(.34),'eyebrows-left-inner-up':.35,'eyebrows-right-inner-up':.35}),SK['tan'],yaw=a.yaw+8,pitch=a.pitch,roll=3,**a.k)
    s=tied((.070,.110,-.035),vol=.010,over=1.10,up=.45,bang=.012,bw=26);hair(B,s,'#17100e',n=15000,nclump=520,clump=.46,frizz=.0010);braid(B,1);brows(B,'#17100d',arch=.0026,thick=.0044)
    glasses(B,'#d8e4ec',.0232,2.3,.0014,.96,kind='gloss')
    bv=tee(B,'#e6b8a8',r=.060,v=.042);bv2=cardigan(B,'#4a6a94',gap=.044,flare=.22,v=.06);b=bv2 if hasattr(bv2,'ray_cast') else B.bv;strap(B,b,-1,'#e8dcc0')
    B.cam=dict(dist=1.53,dz=-.030,rim='#ffd070',warm='#ffd6b0');return 'u_stop',(.35,.4),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K5];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
