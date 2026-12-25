# ตัวละครซีซั่น 8 อำเภอในหุบเขา ใช้แบบเดียวกับ chars21.py
import sys,json
import chars,chars2,plib
from chars17 import *
from chars import cap,badge,boards,pocket,tee,cardigan,lanyard
from chars2 import whistle
from plib import strip_on
K22=[]
def steth(B,col='#1c2a2c'):# หูฟังหมอคล้องคอ
    z=B.nk[2];m=mat(col,'gloss',rough=.3)
    def side(s,q):
        P=[plib.front(B.bv,s*x,z+h,.012) for x,h in q];P=[p for p in P if p is not None]
        for a in(60,90,120,150):c,d,r=plib.neckr(B,math.radians(a*s),z+.004);r=max(.05,min(r,.085));P.append(c+d*(r+.016)+[0,0,-.010+.028*(a-60)/90])
        return P
    L=side(-1,((.020,-.165),(.032,-.12),(.044,-.075),(.056,-.035)));R=side(1,((.050,-.140),(.048,-.11),(.050,-.070),(.058,-.035)));c,d,r=plib.neckr(B,math.pi,z+.03);tube([tuple(p) for p in L+[c+d*(max(.05,min(r,.085))+.016)]+R[::-1]],.0052,m)
    p=L[0];ball(p[0],p[1]-.004,p[2]-.004,.0135,mat('#c8d0d0','metal',rough=.2),(1,.5,1));p=R[0];ball(p[0],p[1]-.003,p[2],.008,m)
def ch22(k):
    def d(f):chars.C[k]=f;K22.append(k);return f
    return d
@ch22('renu')
def _(a):# ทะเบียนอาวุโส ผมมวยเทาแซม แว่นห้อยคอ เสื้อลูกไม้สีครีม ยิ้มอุ่น
    B=body('f',.62,.16,{'head/head-round':.40,'cheek/lr-cheek-volume-incr':.25,'eyes/lr-eye-bag-incr':.30},a.ex({**smile(.46),'eye-left-slit':.18,'eye-right-slit':.18,'eyebrows-left-inner-up':.28,'eyebrows-right-inner-up':.28}),SK['light'],old=.46,yaw=a.yaw+8,pitch=a.pitch+3,roll=4,**a.k)
    greyed(B,tied(ln=.08,vol=.014),'#5a4c44','#b8aca0',9500,6500,nclump=430,clump=.76,frizz=.0010);bun(B,(0,.165,.070),.036);brows(B,'#5a4438',arch=.0040,thick=.0044);creases(B,'#8a5a44',.50);earrings(B,'#e8dcc8');glasses(B,'#8a5a3a',r=.0210,sq=2.4,th=.0010,z=-.004)
    shirt(B,'#e8dcc4',btn='#c8a860',ccol='#f4ecd8',open_=.008);cardigan(B,'#7a4a52');B.cam=dict(**C_,rim='#a8d8c0',warm='#ffd4a0');return 'u_arec',(.56,.42),1
@ch22('met')
def _(a):# ปลัดหนุ่ม ผมแสกเรียบ คอปกติดกระดุมครบ เนกไท สูทใหญ่เกินตัว ตาตั้งใจ
    B=body('m',.12,-.10,{'head/head-oval':.40,'cheek/lr-cheek-volume-decr':.15,'eyes/lr-eye-scale-incr':.14},a.ex({**smile(.12),'mouth-compression':.18,'eyebrows-left-inner-up':.36,'eyebrows-right-inner-up':.36}),SK['light'],yaw=a.yaw-9,pitch=a.pitch+1,roll=-2,**a.k)
    hair(B,short(.020,.034,.012,.62,.008),'#15100f',n=15500,nclump=620,clump=.90,frizz=.0002);brows(B,'#1a1210',arch=.0030,thick=.0056)
    shirt(B,'#f0f0ec',tie='#3a5a8a',btn='#c8ccd0');cardigan(B,'#3c4a44',gap=.032,flare=.26);B.cam=dict(**C_,rim='#9ac8e0',warm='#ffd4a0');return 'u_ahall',(.36,.46),1
@ch22('dam')
def _(a):# สัปเหร่อ ผมขาวสั้น หน้าคม เสื้อขาวรีดเรียบกลีบโง้ง ยิ้มมุมปาก
    B=body('m',.68,-.16,{'head/head-rectangular':.35,'cheek/lr-cheek-bones-incr':.40,'cheek/lr-cheek-volume-decr':.30,'nose/nose-scale-vert-incr':.16},a.ex({**smile(.20),'eye-left-slit':.18,'eye-right-slit':.18,'eyebrows-left-up':.20,'eyebrows-right-up':.20}),SK['dark'],old=.60,yaw=a.yaw+10,pitch=a.pitch+2,roll=2,**a.k)
    greyed(B,short(.004,.026,.010,.12,.008),'#8a847c','#e4e0d8',7500,8500,nclump=440,clump=.74);brows(B,'#c0bab0',arch=.0030,thick=.0064);creases(B,'#3a2014',.76)
    shirt(B,'#f4f4f0',btn='#d8d4c8',ccol='#ffffff');pocket(B,B.bv,mat('#e8e8e2','fabric',var=.03),.078,-.140);B.cam=dict(**C_,rim='#b0a8f0',warm='#ffc890');return 'u_acrem',(.62,.44),1
@ch22('kok')
def _(a):# คนขับรถโคม ผมยุ่งมีเศษกระดาษสี เสื้อช่างสีส้ม ผ้าพันคอ ตากลมตกใจง่าย
    B=body('m',.08,-.06,{'head/head-round':.40,'eyes/lr-eye-scale-incr':.26,'nose/nose-scale-horiz-incr':.12},a.ex({**smile(.42),'mouth-open':.10,'eyebrows-left-up':.48,'eyebrows-right-up':.40}),SK['tan'],yaw=a.yaw-10,pitch=a.pitch+3,roll=-6,**a.k)
    hair(B,short(.026,.062,.018,.52,.020,messy=1.0),'#17100e',n=16500,nclump=330,clump=.70,frizz=.0016);brows(B,'#1c1210',arch=.0044,thick=.0058)
    shirt(B,'#c8642a',btn='#f0dcb0',ccol='#d87434',open_=.026);[ball(*B.at(p),.0075,mat(c,'fabric',var=.05),(1.5,.5,1)) for p,c in(((-.050,.020,.098),'#ffd060'),((.030,.010,.112),'#ff7a5a'),((.066,.050,.070),'#8ad0b0'))];chars2.towel(B,B.bv,'#3f7f8a','#f0dcb0')
    B.cam=dict(**C_,rim='#8ab8f0',warm='#ffc070');return 'u_atruck',(.34,.44),1
@ch22('puek')
def _(a):# จ่าเวร หัวเกรียน หนวดหนา แก้มย้อย เหงื่อ เสื้อสีกากี ตาง่วงใจดี
    B=body('m',.50,.46,{'head/head-round':.45,'cheek/lr-cheek-volume-incr':.45,'nose/nose-scale-horiz-incr':.22,'chin/chin-width-incr':.20},a.ex({**smile(.18),'mouth-open':.04,'eye-left-slit':.34,'eye-right-slit':.34,'eyebrows-left-up':.40,'eyebrows-right-up':.40}),SK['tan'],old=.30,yaw=a.yaw+9,pitch=a.pitch+4,roll=5,**a.k)
    hair(B,short(-.006,.010,.004,.05,.003),'#1a1412',n=12500,nclump=700,clump=.50,frizz=.0002);brows(B,'#1e1612',arch=.0028,thick=.0074);creases(B,'#5a3220',.40);mustache(B,'#1c1512',n=1100,w=.030,th=.0082)
    shirt(B,'#a08a5c',btn='#d8c898',ccol='#ac9668',open_=.010);boards(B,B.bv,'#6a2a26',stars=0);[pocket(B,B.bv,mat('#94804f','fabric',var=.06),q*.078,-.140) for q in(-1,1)];badge(B,B.bv,.080,-.112,.040,.012,'#d8b860');B.cam=dict(**C_,rim='#9ac0e8',warm='#ffcf98');return 'u_ahall',(.62,.46),1
@ch22('term')
def _(a):# เจ้าของโรงหีบ ผมเสยเงิน หน้าอิ่ม เสื้อไหมทอง สร้อยพระ ยิ้มใจบุญ
    B=body('m',.66,.40,{'head/head-square':.30,'cheek/lr-cheek-volume-incr':.36,'mouth/mouth-scale-horiz-incr':.20,'chin/chin-width-incr':.22},a.ex({**smile(.56),'mouth-open':.04,'eye-left-slit':.24,'eye-right-slit':.24}),SK['mid'],old=.48,yaw=a.yaw-9,pitch=a.pitch-1,roll=3,**a.k)
    greyed(B,back(.080,.014),'#6a645e','#d8d4cc',8000,9000,nclump=520,clump=.86,frizz=.0004);brows(B,'#6a625a',arch=.0034,thick=.0066);creases(B,'#7a4a34',.54)
    shirt(B,'#c89a3a',btn='#fff0c0',ccol='#d8ac4c',open_=.014);tube([tuple(B.at((math.sin(t)*.064,-.012-math.cos(t)*.054,-.120-.034*math.cos(t)))) for t in np.linspace(-1.5,1.5,26)],.0036,mat('#f0c850','metal',rough=.18,var=.05));p=B.at((0,-.070,-.158));ball(p[0],p[1],p[2],.012,mat('#f0c850','metal',rough=.2),(1,.5,1.3))
    B.cam=dict(**C_,rim='#e8b0a0',warm='#ffd498');return 'u_aterm',(.42,.42),1
@ch22('phueng')
def _(a):# คนเลี้ยงผึ้ง หมวกสานเก่า เคราขาวบาง เสื้อม่อฮ่อม ตาอ่อนโยน
    B=body('m',.70,-.10,{'head/head-oval':.35,'cheek/lr-cheek-bones-incr':.28,'eyes/lr-eye-bag-incr':.40},a.ex({**smile(.24),'eyebrows-left-inner-up':.56,'eyebrows-right-inner-up':.56,'eye-left-slit':.12,'eye-right-slit':.12}),SK['tan'],old=.64,yaw=a.yaw+9,pitch=a.pitch+4,roll=-4,**a.k)
    greyed(B,short(.0,.024,.016,.14,.010),'#8a8278','#e0dace',6500,6500,nclump=420,clump=.72);brows(B,'#b8b0a4',arch=.0034,thick=.0066);creases(B,'#4a2a1a',.70);beard(B,'#d8d2c6',n=1500,ln=.007);mustache(B,'#dcd6ca',n=620,w=.027,th=.0062)
    shirt(B,'#33507a',btn='#e8dcc0',ccol='#3c5c88',open_=.018);chars2.brimhat(B,'#c8a860','#7a5a30');B.cam=dict(**C_,rim='#8ad0d8',warm='#ffc878');return 'u_abee',(.70,.44),1
@ch22('soi')
def _(a):# หมออนามัย ผมสั้นประคาง เสื้อกาวน์ หูฟังคล้องคอ ขอบตาคล้ำ
    B=body('f',.34,-.02,{'head/head-oval':.30,'eyes/lr-eye-bag-incr':.46,'chin/chin-width-decr':.10},a.ex({**smile(.22),'eyebrows-left-inner-up':.44,'eyebrows-right-inner-up':.44,'eye-left-slit':.12,'eye-right-slit':.12}),SK['mid'],old=.18,yaw=a.yaw-8,pitch=a.pitch+3,roll=3,**a.k)
    hair(B,bowl(.024,.016,.17,-.030,-.090),'#1c1412',n=17000,nclump=440,clump=.78,frizz=.0009);brows(B,'#241812',arch=.0036,thick=.0048);creases(B,'#7a4a34',.24)
    tee(B,'#4a8a7a',r=.064,v=.032);cardigan(B,'#f0f2ee',gap=.034,flare=.20);steth(B)
    B.cam=dict(**C_,rim='#a0e0c8',warm='#ffe0b0');return 'u_aclin',(.48,.42),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K22];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
