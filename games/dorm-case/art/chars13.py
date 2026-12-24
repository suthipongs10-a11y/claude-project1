# ตัวละครเพิ่มของซีซั่น 5 ตอน 2: พี่ทัศน์ (ผู้ช่วยผู้ดูแลกะดึก) บาส (ขายของหลังเคอร์ฟิว) ละมุน (ทำคลิปเสียงกระซิบ) อาจารย์สดับ (นักภาษาศาสตร์) ใช้แบบเดียวกับ chars12.py
import sys,json
import chars
from chars12 import *
from chars import hood,badge,mustache,cardigan
from chars5 import strap
K13=[]
def ch13(k):
    def d(f):chars.C[k]=f;K13.append(k);return f
    return d
@ch13('tas')
def _(a):
    B=body('m',.30,-.08,{'head/head-oval':.50,'chin/chin-width-decr':.15,'nose/nose-scale-vert-incr':.10,'eyes/lr-eye-bag-incr':.35},a.ex({**smile(.22),'eyebrows-left-inner-up':.25,'eyebrows-right-inner-up':.25,'eye-left-slit':.08,'eye-right-slit':.08}),SK['light'],old=.10,yaw=a.yaw-10,pitch=a.pitch+3,roll=-2,**a.k)
    hair(B,short(.028,.052,.010,.55,.012),'#15100f',n=15500,nclump=430,clump=.70,frizz=.0006);brows(B,'#15100f',arch=.0026,thick=.0054);creases(B,'#7a4632',.22)
    shirt(B,'#8a98a4',btn='#e8ecee',open_=.008,ccol='#96a4b0');pocket(B,B.bv,mat('#7e8c98','fabric',var=.08),.078,-.140);badge(B,B.bv,-.078,-.118,.056,.018,'#e8ecf0');B.cam=dict(dist=1.58,dz=-.030,rim='#8fd8b8',warm='#ffd8a0');return 'u_wdesk',(.58,.40),1
@ch13('bas')
def _(a):
    B=body('m',.06,-.20,{'head/head-round':.35,'cheek/lr-cheek-volume-incr':.25,'mouth/mouth-scale-horiz-incr':.25,'chin/chin-width-decr':.15},a.ex({**smile(.52),'eyebrows-left-up':.45,'eyebrows-right-up':.35,'mouth-open':.08}),SK['tan'],yaw=a.yaw+10,pitch=a.pitch-1,roll=4,**a.k)
    hair(B,short(-.010,.080,.022,.62,.022,messy=.6),'#18110e',n=15500,nclump=300,clump=.74,frizz=.0010);brows(B,'#18110e',arch=.0040,thick=.0056);creases(B,'#54301c',.08)
    tee(B,'#d8a03a',r=.068,v=.046);strap(B,B.bv,1,'#2c5a7a',.034,-.34);B.cam=dict(dist=1.58,dz=-.028,rim='#7ac0f0',warm='#ffd8a0');return 'u_whall',(.62,.46),1
@ch13('lamun')
def _(a):
    B=body('f',.10,-.05,{**YF_,'head/head-round':.35,'eyes/lr-eye-scale-incr':.25,'chin/chin-width-decr':.20},a.ex({'mouth-compression':.10,'eyebrows-left-inner-up':.30,'eyebrows-right-inner-up':.30,'eye-left-slit':.18,'eye-right-slit':.18}),SK['light'],yaw=a.yaw+8,pitch=a.pitch+6,roll=-4,**a.k)
    hair(B,long(.004,-.30,vol=.018,ln=.34,bang=.026),'#3a2420',n=16500,nclump=420,clump=.66,frizz=.0008);brows(B,'#3a2420',arch=.0034,thick=.0044)
    hood(B,'#b8a0c8','#f0e8f4');phones(B,'#e8e0ec','#c890b8');B.cam=dict(dist=1.58,dz=-.026,rim='#c8a0ff',warm='#ffc8b0');return 'u_wmun',(.50,.42),1
@ch13('sadap')
def _(a):
    B=body('m',.60,.05,{'head/head-rectangular':.30,'nose/nose-scale-vert-incr':.20,'eyes/lr-eye-bag-incr':.55,'cheek/lr-cheek-bones-incr':.25},a.ex({**smile(.14),'eyebrows-left-up':.50,'eyebrows-right-up':.15,'eye-left-slit':.10,'eye-right-slit':.10}),SK['mid'],old=.45,yaw=a.yaw-12,pitch=a.pitch-1,roll=3,**a.k)
    greyed(B,back(.070,.016),'#2a221e','#a8a098',9000,4200,nclump=440,clump=.70);brows(B,'#4a4038',arch=.0036,thick=.0066);creases(B,'#6a3822',.62);glasses(B,'#1c1c20',.0215,2.0,.0013,.96);mustache(B,'#5a5048',n=620,w=.026,th=.006)
    shirt(B,'#e8e4d4',btn='#8a7a5a',open_=.006);cardigan(B,'#6a4a3a',.040,.24,.08);B.cam=dict(dist=1.58,dz=-.030,rim='#8fb0ff',warm='#ffd098');return 'u_dorm',(.50,.62),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K13];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
