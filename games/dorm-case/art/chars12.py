# ตัวละครเพิ่มของซีซั่น 5 ตอน 1: พี่นวย (พิธีกรสูทเลื่อม) คุณเอื้อ (ประธานตลาด) ปอนด์ (คนคุมเสียง) เรียง (หลานสาวช่างพิมพ์) ใช้แบบเดียวกับ chars11.py
import sys,json
import chars
from chars11 import *
from chars5 import phones
from chars2 import halfrim
from chars3 import wisps
from chars import apron,lanyard as lan
from blib import tube,ball,box
K12=[]
def ch12(k):
    def d(f):chars.C[k]=f;K12.append(k);return f
    return d
YF_=chars.YF if hasattr(chars,'YF') else {}
def sequins(B,bv,n=520,seed=3,x0=.052):
    # เลื่อมเงินบนสูท เม็ดเล็กวาวสลับกันทุกเฟรม
    r=np.random.default_rng(seed);ms=[mat('#eef4ff','metal',rough=.10,var=0),mat('#b8c6dc','metal',rough=.16,var=0),mat('#ffffff','metal',rough=.06,var=0,emit=1.0)]
    for i in range(n):
        x=r.uniform(x0,.24)*(1 if i%2 else -1);z=B.nk[2]+r.uniform(-.27,-.035)
        if abs(x)<x0+max(0,(z-B.nk[2]+.10))*.15:continue
        p=front(bv,x,z,.0045)
        if p is None:continue
        bpy.ops.mesh.primitive_uv_sphere_add(segments=8,ring_count=5,radius=.0034,location=p);o=bpy.context.object;o.scale=(1,.4,1);o.data.materials.append(ms[2] if (i*7)%23==0 else ms[i%2])
def bow(B,bv,col='#c8203a',z=-.034):
    m=mat(col,'gloss',rough=.32,var=.05);p=front(bv,0,B.nk[2]+z,.0);q_=front(bv,0,B.nk[2]-.09,.010);p=np.array([0,min(p[1] if p is not None else 9,q_[1])-.012,B.nk[2]+z-.012])
    if p is None:return
    for s in(-1,1):mesh('bw',np.array([p+np.array(q) for q in((s*.004,0,.006),(s*.036,-.004,.017),(s*.040,-.002,0),(s*.036,-.004,-.017),(s*.004,0,-.006),(s*.018,-.009,0))]),[[0,1,5],[1,2,5],[2,3,5],[3,4,5],[4,0,5]],m,sub=0)
    ball(p[0],p[1]-.004,p[2],.0085,m)
@ch12('nuay')
def _(a):
    B=body('m',.44,.22,{'head/head-oval':.35,'chin/chin-prominent-incr':.25,'cheek/lr-cheek-bones-incr':.30,'mouth/mouth-scale-horiz-incr':.40,'nose/nose-scale-vert-incr':.10},a.ex({**smile(.62),'eyebrows-left-up':.40,'eyebrows-right-up':.30,'mouth-open':.12,'eye-left-slit':.10,'eye-right-slit':.10}),SK['light'],old=.28,yaw=a.yaw+9,pitch=a.pitch-2,roll=-3,**a.k)
    hair(B,back(.085,.022),'#120d0c',n=16000,nclump=480,clump=.80,frizz=.0003);brows(B,'#14100e',arch=.0044,thick=.0062);creases(B,'#7a4430',.45)
    shirt(B,'#f4f2ee',btn='#1c1e26',open_=0);bv0=B.bv;coat(B,'#9aa6ba',gap=.046,flare=.27);sequins(B,B.bv);bow(B,bv0);B.cam=dict(dist=1.58,dz=-.030,rim='#ff8a78',warm='#ffd49a');return 'u_pstage',(.36,.40),1
@ch12('eua')
def _(a):
    B=body('m',.62,.55,{'head/head-round':.45,'cheek/lr-cheek-volume-incr':.55,'chin/chin-width-incr':.20,'eyes/lr-eye-bag-incr':.75,'nose/nose-scale-horiz-incr':.25},a.ex({**smile(.18),'eyebrows-left-inner-up':.75,'eyebrows-right-inner-up':.75,'eye-left-slit':.10,'eye-right-slit':.10}),SK['mid'],old=.55,yaw=a.yaw-9,pitch=a.pitch+4,roll=3,**a.k)
    greyed(B,short(-.020,.044,.008,.70,.005),'#241c18','#8a827a',9800,1500,nclump=440,clump=.72);brows(B,'#241c18',arch=.0024,thick=.0062);creases(B,'#6a3822',.70);glasses(B,'#7a5a3a',.0220,2.1,.0014,.84)
    shirt(B,'#e8c86a',btn='#fff4d8',open_=.010,ccol='#f0d47c');pocket(B,B.bv,mat('#dcba5a','fabric',var=.08),.078,-.140);pen(B,B.bv,.070,-.120);pen(B,B.bv,.086,-.120);lan(B,B.bv,'#b8283a','#f4eee0','#e0a840');B.cam=dict(dist=1.58,dz=-.030,rim='#ff9a80',warm='#ffd098');return 'u_poffice',(.60,.30),1
@ch12('pond')
def _(a):
    B=body('m',.12,-.40,{'head/head-oval':.45,'chin/chin-width-decr':.25,'cheek/lr-cheek-volume-decr':.30,'eyes/lr-eye-bag-incr':.45},a.ex({'mouth-compression':.32,'eyebrows-left-inner-up':.40,'eyebrows-right-inner-up':.40,'eye-left-slit':.16,'eye-right-slit':.16}),SK['tan'],old=.02,yaw=a.yaw+12,pitch=a.pitch+5,roll=2,**a.k)
    hair(B,long(.030,-.030,vol=.016,ln=.120,out=.24,bang=.020),'#1a1412',n=15500,nclump=380,clump=.66,frizz=.0016);brows(B,'#1a1412',arch=.0020,thick=.0058);creases(B,'#54301c',.10)
    tee(B,'#2c3a4a',pr='#5affa0' if False else None,r=.066,v=.048);phones(B,'#23262d','#3fb88a');B.cam=dict(dist=1.60,dz=-.030,rim='#62f0b0',warm='#ffc890');return 'u_psound',(.55,.42),1
@ch12('riang')
def _(a):
    B=body('f',.18,-.05,{**YF_,'head/head-oval':.30,'chin/chin-prominent-incr':.12,'nose/nose-scale-vert-incr':.08},a.ex({'mouth-compression':.22,'eyebrows-left-inner-up':.45,'eyebrows-right-inner-up':.30,'eye-left-slit':.06,'eye-right-slit':.06}),SK['light'],yaw=a.yaw-11,pitch=a.pitch+2,roll=-2,**a.k)
    hair(B,tied(ln=.16,vol=.010,bang=.030),'#17100f',n=15000,nclump=420,clump=.68,frizz=.0010);tail(B,1,ln=.24);brows(B,'#17100f',arch=.0034,thick=.0048)
    shirt(B,'#7a9a94',btn='#e8dcc0',open_=.020,ccol='#8aaaa4');apron(B,B.bv,'#2c3448','#2c3448');ik=mat('#0c0d12','gloss',rough=.2,var=0)
    for x,z,q in((.052,-.150,.012),(.070,-.166,.008),(.060,-.182,.006),(-.040,-.175,.009)):
        p=front(B.bv,x,B.nk[2]+z,.006)
        if p is not None:ball(p[0],p[1],p[2],q,ik,(1,.18,.8))
    B.cam=dict(dist=1.56,dz=-.026,rim='#8fd8b8',warm='#ffd08a');return 'u_ppress',(.86,.44),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K12];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
