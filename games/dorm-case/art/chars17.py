# ตัวละครซีซั่น 6 บนขบวน 87 เก้าคน ใช้แบบเดียวกับ chars16.py
import sys,json
import chars
from chars15 import *
from chars import hood,apron,badge,mustache,lanyard,cap,pocket,beard,boards,cardigan,tee
from chars12 import greyed,glasses
from blib import tube,ball,box
K17=[]
def ch17(k):
    def d(f):chars.C[k]=f;K17.append(k);return f
    return d
C_=dict(dist=1.58,dz=-.030)
@ch17('narong')
def _(a):# นายตรวจ เนี้ยบทุกกระดุม
    B=body('m',.52,.02,{'head/head-rectangular':.40,'cheek/lr-cheek-bones-incr':.35,'chin/chin-prominent-incr':.20,'nose/nose-scale-vert-incr':.12},a.ex({'mouth-compression':.16,**smile(.10)}),SK['mid'],old=.40,yaw=a.yaw+8,pitch=a.pitch+1,roll=0,**a.k)
    greyed(B,short(-.012,.034,.010,.30,.006),'#1c1614','#8a847c',9000,2600,nclump=480,clump=.80);cap(B,'#22304e');brows(B,'#2a2320',arch=.0026,thick=.0058);creases(B,'#6a3c24',.50);mustache(B,'#2a2421',n=900,w=.024,th=.0060)
    shirt(B,'#c8cfd8',tie='#1c2844',btn='#d8b050',ccol='#d4dae2');pocket(B,B.bv,mat('#b8c0cc','fabric',var=.06),.078,-.140);pocket(B,B.bv,mat('#b8c0cc','fabric',var=.06),-.078,-.140);badge(B,B.bv,-.078,-.100,.056,.018,'#d8b050');B.cam=dict(**C_,rim='#8fb0ff',warm='#ffd098');return 'u_toffice',(.30,.42),1
@ch17('chuen_s30')
def _(a):# ป้าแผนกผ้าปู ผ้าพาดบ่า
    B=body('f',.62,.28,{'head/head-round':.45,'cheek/lr-cheek-volume-incr':.40,'eyes/lr-eye-bag-incr':.45,'chin/chin-width-incr':.12},a.ex({**smile(.16),'eyebrows-left-inner-up':.50,'eyebrows-right-inner-up':.50}),SK['mid'],old=.50,yaw=a.yaw-10,pitch=a.pitch+4,roll=-3,**a.k)
    greyed(B,tied(ln=.16,vol=.012,bang=None),'#2a211e','#a8a098',11000,4200,nclump=420,clump=.66,frizz=.0010);bun(B,r=.040);brows(B,'#3a302a',arch=.0030,thick=.0046);creases(B,'#7a4630',.60)
    tee(B,'#7a9aa8',r=.066,v=.046);apron(B,B.bv,'#eae6da','#b8323a');B.cam=dict(**C_,rim='#a8b8ff',warm='#ffd8a8');return 'u_tlinen',(.64,.40),1
@ch17('sompong')
def _(a):# ช่างเครื่อง คราบน้ำมัน
    B=body('m',.47,.18,{'head/head-square':.30,'cheek/lr-cheek-volume-decr':.10,'nose/nose-scale-horiz-incr':.25,'chin/chin-width-incr':.20},a.ex({**smile(.06),'eyebrows-left-inner-up':.40,'eyebrows-right-inner-up':.40,'mouth-compression':.10}),SK['tan'],old=.32,yaw=a.yaw+11,pitch=a.pitch+3,roll=3,**a.k)
    hair(B,short(.016,.044,.012,.45,.012,messy=.35),'#15100e',n=15000,nclump=430,clump=.76,frizz=.0006);brows(B,'#17110f',arch=.0024,thick=.0068);creases(B,'#54301c',.42);beard(B,'#1a1412',n=1500,ln=.0035)
    shirt(B,'#3f6a5c',btn='#c0c4c4',open_=.016,ccol='#4a7768');pocket(B,B.bv,mat('#386052','fabric',var=.12),.078,-.140);badge(B,B.bv,-.078,-.112,.054,.016,'#e8d8a8');B.cam=dict(**C_,rim='#9ac0ff',warm='#ffbe80');return 'u_tcab',(.34,.40),1
@ch17('kee')
def _(a):# พ่อครัวเมนูเดียว
    B=body('m',.66,.62,{'head/head-round':.55,'cheek/lr-cheek-volume-incr':.60,'chin/chin-width-incr':.30,'nose/nose-scale-horiz-incr':.30},a.ex({**smile(.58),'eyebrows-left-up':.45,'eyebrows-right-up':.45,'mouth-open':.10,'eye-left-slit':.18,'eye-right-slit':.18}),SK['light'],old=.55,yaw=a.yaw-8,pitch=a.pitch-1,roll=-4,**a.k)
    greyed(B,short(-.028,.024,.004,.15,.003),'#5a5450','#c8c2ba',7000,4200,nclump=420,clump=.70);brows(B,'#6a625a',arch=.0034,thick=.0066);creases(B,'#8a5038',.55)
    tee(B,'#f0ece2',r=.068,v=.044);apron(B,B.bv,'#a8302a','#f0c860')
    n=36;[tube([tuple(B.at((math.sin(t+.1*0)*.094*.86,.085-math.cos(t)*.099*1.03,.052+z))) for t in np.linspace(0,2*math.pi,n)],.0062,mat('#c83a30','fabric',var=.12)) for z in(0,.008,.016)];B.cam=dict(**C_,rim='#ff9a70',warm='#ffd090');return 'u_tdine',(.52,.36),1
@ch17('kaj')
def _(a):# เซลส์เครื่องนวด ผมเจล ยิ้มกว้าง
    B=body('m',.32,-.05,{'head/head-oval':.40,'chin/chin-prominent-incr':.15,'mouth/mouth-scale-horiz-incr':.35,'cheek/lr-cheek-bones-incr':.20},a.ex({**smile(.60),'eyebrows-left-up':.60,'eyebrows-right-up':.40,'mouth-open':.10,'eye-left-opened-up':.15,'eye-right-opened-up':.15}),SK['light'],old=.10,yaw=a.yaw+10,pitch=a.pitch-2,roll=5,**a.k)
    hair(B,back(.084,.012),'#120b09',n=15500,nclump=540,clump=.90,frizz=.0002);brows(B,'#1a100c',arch=.0044,thick=.0056);creases(B,'#8a4e36',.20)
    shirt(B,'#e8a83a',btn='#7a3a1a',open_=.020,ccol='#f0b84a');lanyard(B,B.bv,'#2a6a8a','#f0ece0','#e85a3a');B.cam=dict(**C_,rim='#a8b0ff',warm='#ffd0a0');return 'u_tsleep',(.36,.42),1
@ch17('sayut')
def _(a):# ครูเกษียณ แว่น สายห้อย คาร์ดิแกน
    B=body('f',.72,-.10,{'head/head-oval':.40,'cheek/lr-cheek-bones-incr':.30,'chin/chin-width-decr':.15,'eyes/lr-eye-bag-incr':.40},a.ex({'mouth-compression':.14,**smile(.14),'eyebrows-left-up':.50,'eyebrows-right-up':.20}),SK['light'],old=.68,yaw=a.yaw-9,pitch=a.pitch+5,roll=2,**a.k)
    greyed(B,bowl(.030,.016,.13,-.010,-.070),'#8a8480','#e0dcd6',9000,8000,nclump=430,clump=.66,frizz=.0010);brows(B,'#7a726c',arch=.0034,thick=.0042);creases(B,'#8a5a44',.70);glasses(B,'#8a2a30',.0215,2.2,.0013,.90);earrings(B,'#e8e0d4')
    shirt(B,'#f0e8dc',btn='#b8a890',ccol='#f4eee4');cardigan(B,'#5a6a8a');B.cam=dict(**C_,rim='#b0b8ff',warm='#ffd8b0');return 'u_tsleep',(.66,.40),1
@ch17('maiprom')
def _(a):# เด็กฝึก ตาโต ผมมัด
    B=body('f',.19,-.05,{**YF_,'head/head-round':.35,'cheek/lr-cheek-volume-incr':.25,'eyes/lr-eye-scale-incr':.30},a.ex({**smile(.20),'eyebrows-left-inner-up':.55,'eyebrows-right-inner-up':.55,'eye-left-opened-up':.35,'eye-right-opened-up':.35}),SK['mid'],yaw=a.yaw+9,pitch=a.pitch+2,roll=-4,**a.k)
    hair(B,tied(ln=.17,vol=.014,bang=.034),'#1c1210',n=16500,nclump=420,clump=.66,frizz=.0012);tail(B,1);brows(B,'#1e1412',arch=.0036,thick=.0044);creases(B,'#8a5038',.06)
    shirt(B,'#b8d0d8',btn='#f0f0ea',ccol='#c8dce2');badge(B,B.bv,-.078,-.112,.054,.018,'#f0c84a');lanyard(B,B.bv,'#c83a4a','#f4f0e4','#c83a4a');B.cam=dict(**C_,rim='#a8c0ff',warm='#ffd0a8');return 'u_tsleep',(.50,.40),1
@ch17('somkid')
def _(a):# ตำรวจรถไฟ เมารถ
    B=body('m',.55,.42,{'head/head-square':.35,'cheek/lr-cheek-volume-incr':.35,'eyes/lr-eye-bag-incr':.60,'chin/chin-width-incr':.25},a.ex({'mouth-compression':.30,'eyebrows-left-inner-up':.60,'eyebrows-right-inner-up':.60,'eye-left-slit':.14,'eye-right-slit':.14}),SK['tan'],old=.46,yaw=a.yaw-10,pitch=a.pitch+5,roll=4,**a.k)
    greyed(B,short(-.004,.022,.008,.10,.004),'#1a1614','#7a746c',8500,1800,nclump=460,clump=.74);brows(B,'#1f1a17',arch=.0022,thick=.0074);creases(B,'#54301c',.55)
    shirt(B,'#8a7a58',btn='#d8c078',ccol='#94845f');pocket(B,B.bv,mat('#7e6e4e','fabric',var=.08),.078,-.140);pocket(B,B.bv,mat('#7e6e4e','fabric',var=.08),-.078,-.140);badge(B,B.bv,-.078,-.100,.056,.016,'#26282c');boards(B,B.bv,'#5a4a30',2);B.cam=dict(**C_,rim='#8fb0ff',warm='#ffd098');return 'u_tbag',(.52,.36),1
@ch17('box')
def _(a):# คนขายข้าวกล่อง หน้าเรียบ สุภาพ หมวกผ้าเก่า
    B=body('m',.60,-.02,{'head/head-oval':.35,'cheek/lr-cheek-volume-decr':.12,'eyes/lr-eye-bag-incr':.35},a.ex({**smile(.16)}),SK['tan'],old=.48,yaw=a.yaw+6,pitch=a.pitch+4,roll=0,**a.k)
    greyed(B,short(-.006,.030,.010,.35,.008),'#4a4440','#aaa49a',8000,5200,nclump=440,clump=.72);brows(B,'#5a524c',arch=.0026,thick=.0054);creases(B,'#5a3420',.55)
    tee(B,'#8a8a7a',r=.066,v=.044);apron(B,B.bv,'#4a5a6a','#c8c4b4');B.cam=dict(**C_,rim='#a8b8ff',warm='#ffd0a0');return 'u_tsleep',(.44,.42),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K17];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
