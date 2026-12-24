# ตัวละครเพิ่มของซีซั่น 5 ตอน 3: ครูวัน (เลี้ยงเด็กสิบเอ็ดคน) โอ๊ต (ผู้จัดการร้านทอง) คุณประจักษ์ (เสมียนห้องของกลาง) ใช้แบบเดียวกับ chars13.py
import sys,json
import chars
from chars12 import *
from chars import apron,badge,mustache,lanyard
K14=[]
def ch14(k):
    def d(f):chars.C[k]=f;K14.append(k);return f
    return d
@ch14('wan')
def _(a):
    B=body('f',.36,.12,{**YF_,'head/head-round':.45,'cheek/lr-cheek-volume-incr':.30,'eyes/lr-eye-bag-incr':.30},a.ex({**smile(.24),'eyebrows-left-inner-up':.40,'eyebrows-right-inner-up':.40,'eye-left-slit':.08,'eye-right-slit':.08}),SK['mid'],old=.16,yaw=a.yaw-9,pitch=a.pitch+4,roll=-5,**a.k)
    hair(B,tied(ln=.17,vol=.012,bang=.030),'#251712',n=16000,nclump=400,clump=.62,frizz=.0012);bun(B,r=.040);brows(B,'#2a1a14',arch=.0032,thick=.0046);creases(B,'#7a4430',.24)
    tee(B,'#e8c88a',r=.066,v=.050);apron(B,B.bv,'#4a7a8a','#f4e4b8');B.cam=dict(dist=1.58,dz=-.030,rim='#a8b8ff',warm='#ffd49a');return 'u_bnurse',(.36,.34),1
@ch14('ote')
def _(a):
    B=body('m',.22,.05,{'head/head-oval':.35,'cheek/lr-cheek-volume-incr':.25,'chin/chin-width-decr':.10,'nose/nose-scale-horiz-incr':.15},a.ex({'mouth-compression':.18,**smile(.10),'eyebrows-left-inner-up':.55,'eyebrows-right-inner-up':.55,'eye-left-opened-up':.15}),SK['light'],yaw=a.yaw+12,pitch=a.pitch+2,roll=2,**a.k)
    hair(B,back(.082,.014),'#120d0c',n=15500,nclump=520,clump=.86,frizz=.0003);brows(B,'#15100f',arch=.0030,thick=.0054);creases(B,'#7a4632',.14)
    shirt(B,'#7a2430',btn='#e8b84a',open_=.010,ccol='#8a2c38');pocket(B,B.bv,mat('#6c1e2a','fabric',var=.08),.078,-.140);badge(B,B.bv,-.078,-.118,.054,.018,'#e8b84a');B.cam=dict(dist=1.58,dz=-.030,rim='#ff9a7a',warm='#ffd49a');return 'u_bgold',(.32,.42),1
@ch14('prajak')
def _(a):
    B=body('m',.70,-.05,{'head/head-rectangular':.25,'eyes/lr-eye-bag-incr':.60,'nose/nose-scale-vert-incr':.15,'chin/chin-height-decr':.15,'cheek/lr-cheek-bones-incr':.30},a.ex({'mouth-compression':.16,**smile(.08),'eyebrows-left-up':.25,'eyebrows-right-up':.25,'eye-left-slit':.10,'eye-right-slit':.10}),SK['tan'],old=.55,yaw=a.yaw-6,pitch=a.pitch+1,roll=0,**a.k)
    greyed(B,short(-.018,.040,.008,.35,.008),'#4a443e','#c8c0b4',8000,5200,nclump=460,clump=.74);brows(B,'#7a7068',arch=.0028,thick=.0060);creases(B,'#54301c',.70);glasses(B,'#8a7040',.0200,2.0,.0011,.96)
    shirt(B,'#b8a878',btn='#6a5a34',ccol='#c4b484');pocket(B,B.bv,mat('#a89868','fabric',var=.08),.078,-.140);pocket(B,B.bv,mat('#a89868','fabric',var=.08),-.078,-.140);badge(B,B.bv,-.078,-.100,.056,.016,'#26282c');lanyard(B,B.bv,'#3a5a4a','#efe6cc','#8a7a5a');B.cam=dict(dist=1.58,dz=-.030,rim='#8fb8e8',warm='#ffd098');return 'u_bcoop',(.62,.40),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K14];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
