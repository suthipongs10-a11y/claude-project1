# ตัวละครซีซั่น 6 ตอน 2 สี่คน: เดช ดาหลา ลุงหวังดี ต้นกล้า ใช้แบบเดียวกับ chars17.py
import sys,json
import chars
from chars17 import *
from chars import cap,badge,boards,pocket,tee,cardigan,lanyard
K18=[]
def ch18(k):
    def d(f):chars.C[k]=f;K18.append(k);return f
    return d
@ch18('dech')
def _(a):# พนักงานสัมภาระ ล่ำ ผมเกรียน ทักด้วยน้ำหนัก
    B=body('m',.40,.34,{'head/head-square':.55,'chin/chin-width-incr':.40,'nose/nose-scale-horiz-incr':.25,'cheek/lr-cheek-bones-incr':.20},a.ex({**smile(.22),'eyebrows-left-up':.25}),SK['tan'],old=.22,yaw=a.yaw+10,pitch=a.pitch+2,roll=2,**a.k)
    hair(B,short(-.006,.013,.004,.10,.002),'#17110f',n=9000,nclump=460,clump=.40,frizz=.0003);brows(B,'#1a1210',arch=.0024,thick=.0078);creases(B,'#54301c',.32);beard(B,'#1a1412',n=900,ln=.0026)
    shirt(B,'#4a5a72',btn='#c8b070',open_=.022,ccol='#54667f');tee_=mat('#e08a2c','fabric',var=.12);pocket(B,B.bv,tee_,.078,-.140);badge(B,B.bv,-.078,-.112,.054,.018,'#e8d8a8');B.cam=dict(**C_,rim='#9ab8ff',warm='#ffc488');return 'u_tdech',(.60,.40),1
@ch18('dahla')
def _(a):# หญิงในชุดขาวกับผ้าคลุมไหล่ที่ยืมมา
    B=body('f',.36,-.28,{'head/head-oval':.55,'cheek/lr-cheek-bones-incr':.35,'chin/chin-width-decr':.20,'eyes/lr-eye-scale-incr':.12,'neck/neck-scale-horiz-decr':.15},a.ex({**smile(.16),'eyebrows-left-inner-up':.35,'eyebrows-right-inner-up':.35}),SK['light'],old=.12,yaw=a.yaw-9,pitch=a.pitch+3,roll=-2,**a.k)
    hair(B,long(.012,-.17,None,.010,.34),'#120c0b',n=17000,nclump=520,clump=.80,frizz=.0005);brows(B,'#1c1210',arch=.0036,thick=.0040);creases(B,'#94604a',.22)
    shirt(B,'#f4f0e6',btn='#e0d8c8',ccol='#faf6ee');cardigan(B,'#8a4a5c');B.cam=dict(**C_,rim='#b0c0ff',warm='#ffd8b0');return 'u_tlinen',(.40,.42),1
@ch18('wangdee')
def _(a):# นายสถานีเก่า หมวกแดง เครื่องแบบขาวเก่า
    B=body('m',.74,-.22,{'head/head-oval':.45,'cheek/lr-cheek-volume-decr':.25,'eyes/lr-eye-bag-incr':.45,'nose/nose-scale-vert-incr':.10},a.ex({**smile(.46),'eyebrows-left-inner-up':.50,'eyebrows-right-inner-up':.50,'eye-left-slit':.14,'eye-right-slit':.14}),SK['tan'],old=.72,yaw=a.yaw+8,pitch=a.pitch+2,roll=-3,**a.k)
    greyed(B,short(-.010,.034,.010,.30,.006),'#8a8680','#e4e0d8',8000,7000,nclump=440,clump=.74);cap(B,'#8a2226');brows(B,'#cac4ba',arch=.0030,thick=.0060);creases(B,'#5a3420',.80);mustache(B,'#d8d2c8',n=800,w=.023,th=.0066)
    shirt(B,'#e8e2d0',btn='#c89a44',ccol='#eee8d8');boards(B,B.bv,'#7a2a28',1);pocket(B,B.bv,mat('#ded6c2','fabric',var=.10),-.078,-.140);B.cam=dict(**C_,rim='#ff8a78',warm='#ffd0a0');return 'u_tplat',(.42,.38),1
@ch18('tonkla')
def _(a):# เด็กเก้าขวบ ผมหน้าม้าชี้ เสื้อลายรถไฟ
    B=body('m',-.92,-.12,{'head/head-round':.55,'cheek/lr-cheek-volume-incr':.35,'eyes/lr-eye-scale-incr':.50,'nose/nose-scale-vert-decr':.2,'chin/chin-height-decr':.2},a.ex({**smile(.30),'eyebrows-left-up':.55,'eyebrows-right-up':.55,'eye-left-opened-up':.30,'eye-right-opened-up':.30}),SK['mid'],yaw=a.yaw-8,pitch=a.pitch-1,roll=4,**a.k)
    hair(B,bowl(.022,.014,ln=.070,side=.004,backc=-.034),'#1a1210',n=13000,nclump=300,clump=.62,frizz=.0020);brows(B,'#241814',arch=.0034,thick=.0042)
    tee(B,'#f0c050',r=.054,v=.026);B.cam=dict(dist=1.36,dz=-.018,rim='#a8c8ff',warm='#ffd4a0');return 'u_tseat',(.50,.42),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K18];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
