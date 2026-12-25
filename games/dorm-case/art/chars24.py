# ตัวละครซีซั่น 8 ตอน 3: ห้าคนในแถว ลุงยาม ตาปลั่ง ช่างรังวัด ใช้แบบเดียวกับ chars23.py
import sys,json
import chars,chars2,plib
from chars17 import *
from chars import cap,badge,boards,pocket,tee,cardigan,apron,tail
from chars2 import polo,checkcloth,brimhat,whistle,open_shirt,towel
K24=[]
def ch24(k):
    def d(f):chars.C[k]=f;K24.append(k);return f
    return d
def pencil(B,side=1,c='#6a3a20',tip='#e8b87a'):# ดินสอทัดหู
    a,b=B.at((side*.077,-.036,.018)),B.at((side*.085,.066,.040));tube([tuple(a),tuple(b)],.0042,mat(c,'gloss',rough=.35));e=B.at((side*.0765,-.045,.016));ball(e[0],e[1],e[2],.0044,mat(tip,'wood'))
@ch24('k1')
def _(a):# หญิงราวสี่สิบ ผมรวบเรียบ เสื้อลายดอกสีครีม ยิ้มอบอุ่น
    B=body('f',.36,.04,{'head/head-round':.34,'cheek/lr-cheek-volume-incr':.22,'eyes/lr-eye-scale-incr':.10},a.ex({**smile(.46),'eyebrows-left-up':.22,'eyebrows-right-up':.22,'eye-left-slit':.08,'eye-right-slit':.08}),SK['light'],old=.18,yaw=a.yaw+9,pitch=a.pitch+2,roll=4,**a.k)
    hair(B,tied(ln=.10,vol=.010,bang=.03),'#2a1a14',n=16500,nclump=520,clump=.86,frizz=.0005);bun(B,(0,.150,.040),.036);brows(B,'#33221a',arch=.0046,thick=.0050);creases(B,'#8a5a44',.22);earrings(B,'#f0e0c0');shirt(B,'#d87a6a',btn='#f8e8d0',ccol='#f0c8a8',open_=.010);cardigan(B,'#f0e0c0',gap=.032,flare=.22)
    B.cam=dict(**C_,rim='#cfe6ff',warm='#ffe2b8');return 'u_chall',(.40,.40),1
@ch24('k2')
def _(a):# ผมขาวทั้งหัว ผ้ากันเปื้อนชมพู แป้งติดแก้ม ยิ้มบาง ๆ
    B=body('f',.66,.02,{'head/head-oval':.36,'eyes/lr-eye-bag-incr':.30,'cheek/lr-cheek-bones-incr':.16},a.ex({**smile(.26),'eyebrows-left-inner-up':.40,'eyebrows-right-inner-up':.40}),SK['mid'],old=.56,yaw=a.yaw-9,pitch=a.pitch+4,roll=-4,**a.k)
    greyed(B,tied(ln=.12,vol=.012,bang=.03),'#cfc8c0','#f6f2ec',5000,11000,nclump=440,clump=.76,frizz=.0012);bun(B,(0,.150,.060),.036);brows(B,'#b0a498',arch=.0040,thick=.0046);creases(B,'#7a4a34',.62)
    fl=mat('#fbf6ee','fabric',var=.05);[ball(*B.at((x,y,z)),.0036,fl,(1.5,.35,1.1)) for x,y,z in((-.046,-.052,-.018),(-.052,-.046,-.026),(.030,-.066,.052))];tee(B,'#e8dcc4',r=.064,v=.026);apron(B,B.bv,'#d8607a','#fff0e0')
    B.cam=dict(**C_,rim='#cfe6ff',warm='#ffe2b8');return 'u_cstall',(.62,.42),1
@ch24('k3')
def _(a):# แม่บ้านโรงแรม ผมหางม้า เครื่องแบบเขียวน้ำทะเลคอขาว ตาเหนื่อยแต่เด็ดเดี่ยว
    B=body('f',.30,-.03,{'head/head-oval':.42,'eyes/lr-eye-scale-incr':.16,'eyes/lr-eye-bag-incr':.26},a.ex({**smile(.10),'eyebrows-left-inner-up':.40,'eyebrows-right-inner-up':.40}),SK['tan'],old=.10,yaw=a.yaw+12,pitch=a.pitch+3,roll=3,**a.k)
    hair(B,tied(ln=.12,vol=.010,bang=.026),'#17100e',n=16500,nclump=480,clump=.82,frizz=.0008);tail(B,side=-1);brows(B,'#1c120e',arch=.0038,thick=.0052);creases(B,'#5e3826',.18);shirt(B,'#2f8a86',btn='#f0ead8',ccol='#f8f4ea',open_=.008);badge(B,B.bv,.066,-.115,.040,.012,'#e8c860')
    B.cam=dict(**C_,rim='#cfe6ff',warm='#ffe0b8');return 'u_chall',(.58,.42),1
@ch24('k4')
def _(a):# หน้าอ่อน ดินสอเขียนคิ้วทัดหู ผมบ็อบ เสื้อเหลือง ยิ้มเกร็ง
    B=body('f',.12,-.06,{'head/head-round':.36,'eyes/lr-eye-scale-incr':.30,'nose/nose-scale-vert-decr':.14},a.ex({**smile(.24),'mouth-open':.05,'eyebrows-left-up':.42,'eyebrows-right-up':.34}),SK['light'],yaw=a.yaw-11,pitch=a.pitch+2,roll=-6,**a.k)
    hair(B,bowl(.030,.012,.110,-.010,-.066),'#3a211a',n=16500,nclump=460,clump=.80,frizz=.0009);brows(B,'#2a1610',arch=.0060,thick=.0078);creases(B,'#a87868',.10);pencil(B,1,'#7a3a2a');shirt(B,'#f0c04a',btn='#fff6e0',ccol='#fff2d0',open_=.012)
    B.cam=dict(**C_,rim='#cfe6ff',warm='#ffe4c0');return 'u_cback',(.42,.40),1
@ch24('k5')
def _(a):# ผมสั้นยุ่ง ผิวแดด เสื้อโปโลอู่ฟ้าส้มซีด ผ้าขนหนูพาดคอ มองตรง
    B=body('f',.36,-.02,{'head/head-square':.22,'cheek/lr-cheek-bones-incr':.28,'eyes/lr-eye-scale-incr':.12,'nose/nose-scale-horiz-incr':.10},a.ex({**smile(.16),'eyebrows-left-inner-up':.26,'eyebrows-right-inner-up':.26}),SK['dark'],old=.20,yaw=a.yaw+9,pitch=a.pitch+3,roll=5,**a.k)
    hair(B,short(.020,.040,.022,.34,.014,messy=.8),'#1d1512',n=14500,nclump=380,clump=.74,frizz=.0016);brows(B,'#1c1310',arch=.0036,thick=.0064);creases(B,'#4a2a1c',.30);polo(B,'#4a98b8','#f0a050');towel(B,B.bv,'#f4e8cc','#e88a4a')
    B.cam=dict(**C_,rim='#cfe6ff',warm='#ffdcb0');return 'u_cdepot',(.62,.46),1
@ch24('yam')
def _(a):# ยามอาวุโส หมวกยาม หนวดเรียบ เครื่องแบบกรมท่า นกหวีด
    B=body('m',.60,.10,{'head/head-round':.30,'cheek/lr-cheek-volume-incr':.26,'nose/nose-scale-horiz-incr':.18,'eyes/lr-eye-bag-incr':.30},a.ex({**smile(.18),'eyebrows-left-up':.36,'eyebrows-right-up':.36}),SK['tan'],old=.46,yaw=a.yaw-8,pitch=a.pitch+1,roll=0,**a.k)
    greyed(B,short(-.004,.018,.008,.10,.005),'#3a3230','#a8a098',7000,5000,nclump=520,clump=.62,frizz=.0004);brows(B,'#4a3e36',arch=.0034,thick=.0076);creases(B,'#5e3826',.56);mustache(B,'#6a5e56',n=900,w=.030,th=.0072);shirt(B,'#38506e',btn='#d8b050',ccol='#2c405a',open_=.004);boards(B,B.bv,'#24344a',2);whistle(B,B.bv);cap(B,'#38506e','#101418','#e8c050')
    B.cam=dict(dist=1.60,dz=.012,rim='#cfe6ff',warm='#ffe0b8');return 'u_cguard',(.30,.40),1
@ch24('pla')
def _(a):# ตาอายุเจ็ดสิบแปด ผมขาวบาง ผ้าขาวม้าพาดบ่า ตาหยี
    B=body('m',.80,-.10,{'head/head-oval':.36,'cheek/lr-cheek-bones-incr':.36,'eyes/lr-eye-bag-incr':.40,'ears/l-ear-scale-incr':.3,'ears/r-ear-scale-incr':.3},a.ex({**smile(.50),'mouth-open':.08,'eye-left-slit':.26,'eye-right-slit':.26,'eyebrows-left-up':.30,'eyebrows-right-up':.30}),SK['dark'],old=.80,yaw=a.yaw+10,pitch=a.pitch+3,roll=6,**a.k)
    greyed(B,short(.010,.024,.012,.20,.008,messy=.5),'#b8b0a8','#f4f0ea',3500,5500,nclump=360,clump=.62,frizz=.0014);brows(B,'#d0c8c0',arch=.0042,thick=.0076);creases(B,'#4a2a1c',.86);beard(B,'#e8e2d8',n=700,ln=.006);tee(B,'#e8dcc0',r=.070,v=.034);checkcloth(B,B.bv,-1,('#3f6fa8','#f4ead0','#c84a3a'))
    B.cam=dict(**C_,rim='#d8f0d0',warm='#ffe2b0');return 'u_ctree',(.60,.40),1
@ch24('sur')
def _(a):# ช่างรังวัดหนุ่ม หมวกปีก หนวดตัดตรง เสื้อกากีติดกระดุมครบ คิ้วตรงเป๊ะ
    B=body('m',.26,.0,{'head/head-rectangular':.42,'nose/nose-scale-vert-incr':.14},a.ex({**smile(.04),'mouth-compression':.16,'eyebrows-left-inner-up':.12,'eyebrows-right-inner-up':.12}),SK['mid'],old=.06,yaw=a.yaw-10,pitch=a.pitch+2,roll=0,**a.k)
    hair(B,short(-.004,.020,.008,.12,.005),'#17110f',n=13000,nclump=600,clump=.60,frizz=.0002);brows(B,'#1c1310',arch=.0010,thick=.0072);creases(B,'#7a4a34',.14);mustache(B,'#1f1512',n=1000,w=.026,th=.0064);shirt(B,'#c8a868',btn='#6a4a2a',ccol='#b8945a',open_=.002);pocket(B,B.bv,mat('#b8945a','fabric',var=.1),.070,-.150);brimhat(B,'#d8c49a','#5a7a4a')
    B.cam=dict(dist=1.62,dz=.012,rim='#d8f0d0',warm='#ffe2b0');return 'u_csurv',(.40,.44),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K24];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
