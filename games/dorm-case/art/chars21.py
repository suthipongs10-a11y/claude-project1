# ตัวละครซีซั่น 7 กองถ่ายหนังผี: คนประจำเจ็ด ป๋อง พี่แหวน คุณบิ๊ก คุณวิว ใช้แบบเดียวกับ chars20.py
import sys,json
import chars,chars2
from chars17 import *
from chars import cap,badge,boards,pocket,tee,cardigan,lanyard
K21=[]
def ch21(k):
    def d(f):chars.C[k]=f;K21.append(k);return f
    return d
@ch21('songyot')
def _(a):# ผู้กำกับ ผมขาวยาวประบ่ามัดหลวม เคราขาวสั้น ผ้าพันคอ ตาใจดี ยิ้มค้าง
    B=body('m',.62,.18,{'head/head-oval':.35,'cheek/lr-cheek-bones-incr':.25,'nose/nose-scale-vert-incr':.22,'eyes/lr-eye-bag-incr':.45,'chin/chin-width-incr':.10},a.ex({**smile(.52),'mouth-open':.05,'eye-left-slit':.20,'eye-right-slit':.20,'eyebrows-left-inner-up':.35,'eyebrows-right-inner-up':.35}),SK['mid'],old=.52,yaw=a.yaw+9,pitch=a.pitch+2,roll=3,**a.k)
    greyed(B,back(.088,.016),'#8a867e','#e4e0d6',7000,10500,nclump=430,clump=.74,frizz=.0012);brows(B,'#a8a298',arch=.0036,thick=.0062);creases(B,'#7a4632',.62);beard(B,'#cfcac0',n=2400,ln=.007);mustache(B,'#d6d2c8',n=800,w=.028,th=.0070)
    shirt(B,'#4a5a4a',btn='#c8b888',open_=.024,ccol='#56684f');tube([tuple(B.at((math.sin(t)*(.068+.012*abs(t)/2.8),.046-math.cos(t)*.072,-.108-.022*math.cos(t)))) for t in np.linspace(-2.8,2.8,32)],.0165,mat('#a8402e','fabric',rough=.9,var=.18,scale=20))
    B.cam=dict(**C_,rim='#9ad0d8',warm='#ffd8a8');return 'u_fcam',(.60,.42),1
@ch21('nabdao')
def _(a):# ผู้ช่วยผู้กำกับ ผมม้าสั้น หูฟังวิทยุ เสื้อยืดดำ ตาโตเหนื่อย
    B=body('f',.16,-.04,{'head/head-round':.35,'eyes/lr-eye-scale-incr':.24,'eyes/lr-eye-bag-incr':.40,'nose/nose-scale-vert-decr':.12},a.ex({**smile(.16),'mouth-compression':.14,'eyebrows-left-inner-up':.50,'eyebrows-right-inner-up':.40}),SK['light'],yaw=a.yaw-9,pitch=a.pitch+3,roll=-3,**a.k)
    hair(B,bowl(.030,.014,.15,-.030,-.075),'#1a1214',n=16500,nclump=480,clump=.80,frizz=.0007);brows(B,'#20140f',arch=.0036,thick=.0046)
    tee(B,'#23262b',r=.060,v=.026);lanyard(B,B.bv,'#e8b03a','#f4f0e4','#e8b03a');dk=mat('#15171a','gloss',rough=.35);tube([tuple(B.at((math.sin(t)*.090,.060,.040+math.cos(t)*.080))) for t in np.linspace(-1.75,1.75,24)],.0062,dk);tube([tuple(B.at(p)) for p in((-.088,.050,-.004),(-.078,-.020,-.044),(-.044,-.066,-.056))],.0028,dk);[tube([tuple(B.at((q*.090,.052,.012))),tuple(B.at((q*.098,.050,-.012)))],.017,dk) for q in(-1,1)]
    B.cam=dict(**C_,rim='#8ad8d0',warm='#ffd4a8');return 'u_fmorgue',(.40,.44),1
@ch21('pkan')
def _(a):# ช่างแต่งหน้าผี ผมสั้นม่วงเข้ม พัฟแป้งเหน็บหู ผ้ากันเปื้อนเลอะสี ยิ้มกว้าง
    B=body('f',.50,.26,{'head/head-round':.50,'cheek/lr-cheek-volume-incr':.40,'mouth/mouth-scale-horiz-incr':.28},a.ex({**smile(.60),'mouth-open':.10,'eyebrows-left-up':.45,'eyebrows-right-up':.45,'eye-left-slit':.12,'eye-right-slit':.12}),SK['light'],old=.28,yaw=a.yaw+10,pitch=a.pitch+1,roll=6,**a.k)
    hair(B,short(.030,.066,.030,.60,.020,messy=.45),'#4a2350',n=16500,nclump=420,clump=.72,frizz=.0012);brows(B,'#3a1c34',arch=.0050,thick=.0040);creases(B,'#8a5038',.34);earrings(B,'#e0506a')
    tee(B,'#e8c0c8',r=.066,v=.036);apron(B,B.bv,'#2f5a5a','#e8d8a8');w=mat('#f8efe0','fabric',rough=.95,var=.06,scale=30);p=B.at((-.090,.020,.052));k=ball(p[0],p[1],p[2],.030,w,(.62,1,1))
    B.cam=dict(**C_,rim='#ffb0c8',warm='#ffe0b0');return 'u_fmake',(.60,.40),1
@ch21('mike')
def _(a):# ตากล้อง ผมยาวมัดจุก หนวดบาง เสื้อกั๊กช่างภาพ ตาปรือมองนิ่ง
    B=body('m',.26,.06,{'head/head-square':.30,'cheek/lr-cheek-bones-incr':.25,'nose/nose-scale-vert-incr':.12},a.ex({**smile(.04),'mouth-compression':.10,'eye-left-slit':.26,'eye-right-slit':.26}),SK['tan'],old=.06,yaw=a.yaw-11,pitch=a.pitch+2,roll=-3,**a.k)
    hair(B,tied(ln=.09,vol=.008),'#181110',n=15000,nclump=440,clump=.78,frizz=.0009);bun(B,(0,.150,.105),.030);brows(B,'#1a1210',arch=.0024,thick=.0068);beard(B,'#1c1412',n=1500,ln=.004);mustache(B,'#1c1412',n=420,w=.024,th=.0050)
    tee(B,'#c8c2b0',r=.062,v=.030);cardigan(B,'#5a5a42');pass
    B.cam=dict(**C_,rim='#8ad0d8',warm='#ffcf98');return 'u_fcam',(.40,.40),1
@ch21('plaifon')
def _(a):# ตัวแทนนักแสดง ผมยาวตรงปล่อย หน้าเรียบสะอาด ชุดขาว ไฝหลังหู
    B=body('f',.13,-.10,{'head/head-oval':.45,'eyes/lr-eye-scale-incr':.16},a.ex({**smile(.20),'eyebrows-left-inner-up':.22,'eyebrows-right-inner-up':.22}),SK['light'],yaw=a.yaw+8,pitch=a.pitch+2,roll=2,**a.k)
    hair(B,long(.012,-.24,None,.014,.40),'#1a1012',n=19000,nclump=470,clump=.80,frizz=.0006);brows(B,'#24160f',arch=.0034,thick=.0044)
    tee(B,'#e8e6de',r=.072,v=.046);B.cam=dict(**C_,rim='#a8d8e8',warm='#ffd8b0');return 'u_fcorr',(.44,.40),1
@ch21('tasud')
def _(a):# ยามแก่ หมวกไหมพรม ไฟฉายคาดคอ หน้าย่น ยิ้มฟันหลอ
    B=body('m',.74,-.10,{'head/head-oval':.30,'cheek/lr-cheek-volume-decr':.35,'eyes/lr-eye-bag-incr':.60,'nose/nose-scale-vert-incr':.18},a.ex({**smile(.38),'mouth-open':.06,'eyebrows-left-inner-up':.60,'eyebrows-right-inner-up':.60}),SK['dark'],old=.72,yaw=a.yaw-8,pitch=a.pitch+4,roll=-4,**a.k)
    greyed(B,short(-.004,.020,.012,.10,.006),'#6a645c','#d0cabe',6000,4800,nclump=420,clump=.72);brows(B,'#a09a90',arch=.0030,thick=.0064);creases(B,'#3e2216',.80);mustache(B,'#c0bab0',n=520,w=.026,th=.0056)
    shirt(B,'#5a6a52',btn='#c8b888',ccol='#65765c');pocket(B,B.bv,mat('#4e5e48','fabric',var=.08),.078,-.140);pocket(B,B.bv,mat('#4e5e48','fabric',var=.08),-.078,-.140);cap(B,'#3e4c3c','#1a2018','#a8a078');B.cam=dict(**C_,rim='#8aa8e8',warm='#ffc070');return 'u_fgate',(.24,.44),1
@ch21('jeporn')
def _(a):# ผู้จัดการกอง ผมดัดฟู แว่นห้อยสาย เสื้อลายสด ปากกาเหน็บผม
    B=body('f',.54,.34,{'head/head-square':.25,'cheek/lr-cheek-volume-incr':.45,'mouth/mouth-scale-horiz-incr':.18,'chin/chin-width-incr':.14},a.ex({**smile(.14),'mouth-compression':.16,'eyebrows-left-up':.55,'eyebrows-right-up':.10}),SK['mid'],old=.34,yaw=a.yaw+8,pitch=a.pitch+3,roll=-3,**a.k)
    hair(B,short(.034,.060,.044,.70,.036,messy=.60),'#3a1f16',n=17500,nclump=300,clump=.62,frizz=.0022);brows(B,'#3a2016',arch=.0050,thick=.0042);creases(B,'#7a4430',.42);earrings(B,'#48a0a0');glasses(B,'#8a2a3a',r=.0215,sq=3,th=.0012,z=-.004)
    shirt(B,'#d8702a',btn='#f4e8c0',ccol='#e08038',open_=.014);lanyard(B,B.bv,'#2a6a6a','#f4f0e4','#2a6a6a')
    B.cam=dict(**C_,rim='#a8c8e8',warm='#ffd498');return 'u_foffice',(.34,.40),1
@ch21('bpong')
def _(a):# คนหาตัวประกอบ ผมเปียกเรียบ เสื้อโปโลปกตั้ง สร้อยทอง เคี้ยวหมากฝรั่ง ยิ้มเร็ว
    B=body('m',.42,.22,{'head/head-round':.30,'cheek/lr-cheek-volume-incr':.25,'mouth/mouth-scale-horiz-incr':.22,'nose/nose-scale-horiz-incr':.18},a.ex({**smile(.46),'mouth-open':.05,'eyebrows-left-up':.35,'eyebrows-right-up':.35}),SK['mid'],old=.24,yaw=a.yaw-9,pitch=a.pitch-1,roll=4,**a.k)
    hair(B,back(.076,.006),'#140e0e',n=14500,nclump=560,clump=.92,frizz=.0002);brows(B,'#1a1210',arch=.0034,thick=.0060);creases(B,'#7e4632',.30)
    shirt(B,'#2f7a8a',btn='#e8e4d8',ccol='#f0ece0',open_=.022);tube([tuple(B.at((math.sin(t)*.060,-.010-math.cos(t)*.052,-.118-.030*math.cos(t)))) for t in np.linspace(-1.5,1.5,26)],.0034,mat('#e8b840','metal',rough=.2,var=.05))
    B.cam=dict(**C_,rim='#9ad0d8',warm='#ffd4a0');return 'u_fhall',(.36,.42),1
@ch21('waen')
def _(a):# ตัวประกอบเบอร์ 11 วินมอเตอร์ไซค์ แป้งเต็มหน้า ผมยุ่ง ตาปรือ ผ้าคลุมพาดไหล่
    B=body('m',.24,.12,{'head/head-round':.45,'cheek/lr-cheek-volume-incr':.25},a.ex({**smile(.22),'mouth-open':.12,'eye-left-slit':.46,'eye-right-slit':.46,'eyebrows-left-up':.50,'eyebrows-right-up':.50}),('#cfc6b6','#8a6a62'),yaw=a.yaw+9,pitch=a.pitch+5,roll=8,**a.k)
    hair(B,short(.022,.050,.014,.45,.014,messy=.95),'#17100e',n=15500,nclump=360,clump=.70,frizz=.0016);brows(B,'#1c1210',arch=.0034,thick=.0062)
    tee(B,'#dcdcd2',r=.074,v=.044)
    B.cam=dict(**C_,rim='#a8e0e0',warm='#ffe0b8');return 'u_fmorgue',(.62,.42),1
@ch21('big')
def _(a):# คนดูแลเงินของกอง ผมแสกข้างเรียบ แว่นใส เสื้อสูทลำลอง ยิ้มประชุม
    B=body('m',.36,.10,{'head/head-oval':.45,'nose/nose-scale-vert-incr':.10,'chin/chin-width-incr':.12},a.ex({**smile(.40),'eyebrows-left-up':.25,'eyebrows-right-up':.25}),SK['light'],old=.14,yaw=a.yaw-8,pitch=a.pitch+0,roll=-2,**a.k)
    hair(B,short(.034,.056,.010,.52,.016),'#1a1412',n=15500,nclump=520,clump=.86,frizz=.0004);brows(B,'#1f1612',arch=.0030,thick=.0054);creases(B,'#8a4e36',.18);glasses(B,'#c8ccd0',r=.0215,sq=4,th=.0010,z=-.003)
    shirt(B,'#e4e8f0',btn='#c0c8d8',open_=.016);cardigan(B,'#38425e');B.cam=dict(**C_,rim='#a8c8ff',warm='#ffd8b0');return 'u_foffice',(.62,.40),1
@ch21('wiw')
def _(a):# ผู้จัดการส่วนตัวดารา ผมบ็อบตรงกริบ ลิปแดง แว่นกันแดดคาดผม ผ้าพันคอไหม
    B=body('f',.42,-.02,{'head/head-oval':.40,'cheek/lr-cheek-bones-incr':.35,'chin/chin-width-decr':.20},a.ex({**smile(.24),'mouth-compression':.10,'eyebrows-left-up':.30,'eyebrows-right-up':.42}),('#c49478','#b0243a'),old=.16,yaw=a.yaw+9,pitch=a.pitch-1,roll=-3,**a.k)
    hair(B,bowl(.012,.010,.16,-.055,-.095),'#120c0e',n=17000,nclump=560,clump=.90,frizz=.0003);brows(B,'#1c1210',arch=.0052,thick=.0040);creases(B,'#8a5038',.18);earrings(B,'#f0e8d8')
    shirt(B,'#f0e8dc',btn='#d8b060',open_=.020);cardigan(B,'#8a2038');dk=mat('#101216','gloss',rough=.10);[tube([tuple(B.at((q*.034+math.cos(t)*.026,-.060+.012*math.sin(t),.074+math.sin(t)*.018))) for t in np.linspace(0,math.tau,22)],.0050,dk) for q in(-1,1)]
    B.cam=dict(**C_,rim='#ffb0b8',warm='#ffe0b8');return 'u_fhall',(.60,.42),1
@ch21('chang')
def _(a):# ช่างลิฟต์จากในอำเภอ หมวกแก๊ปน้ำเงินตุ่น ไรหนวด ชุดหมีช่างสีเทาอมฟ้า ผ้าเช็ดน้ำมันพาดบ่า
    B=body('m',.52,.18,{'head/head-square':.40,'nose/nose-scale-horiz-incr':.25,'chin/chin-width-incr':.20},a.ex({**smile(.10),'eyebrows-left-up':.40,'eyebrows-right-up':.34,'mouth-open':.06}),SK['tan'],old=.34,yaw=a.yaw+7,pitch=a.pitch+3,roll=3,**a.k)
    hair(B,short(.012,.020,.010,.50,.010),'#2a2422',n=12000,nclump=420,clump=.7,frizz=.0008);brows(B,'#241c18',arch=.0020,thick=.0070);creases(B,'#6a3a24',.40)
    shirt(B,'#5a7080',btn='#c8ccd0',ccol='#4a5e6e',open_=.024);chars2.cap_back(B,'#38506a','#24364a');mustache(B,'#2a2422',n=420,w=.024,th=.0050);B.cam=dict(**C_,rim='#ffd08a',warm='#ffe0b0');return 'u_fpit',(.40,.44),1
@ch21('kring')
def _(a):# ช่างเสื้อของกอง ผมดัดสั้นแซมขาว แว่นอ่านห้อยคอ เสื้อลายดอกสีพีช สายวัดเหลืองพาดคอ
    B=body('f',.60,.26,{'head/head-round':.55,'cheek/lr-cheek-volume-incr':.40,'nose/nose-scale-horiz-incr':.22},a.ex({**smile(.46),'eyebrows-left-up':.18,'eyebrows-right-up':.30}),SK['tan'],old=.44,yaw=a.yaw+8,pitch=a.pitch+2,roll=4,**a.k)
    hair(B,bowl(.020,.024,.06,-.035,-.055),'#4a3c38',n=15000,nclump=300,clump=.72,frizz=.0022,curl=.010);brows(B,'#3a2c26',arch=.0044,thick=.0044);creases(B,'#7a4630',.42);earrings(B,'#e8c060');glasses(B,'#8a2a34',r=.0205,sq=3,th=.0011,z=-.004)
    shirt(B,'#e8a088',btn='#fff0e0',ccol='#d88a74',open_=.022);ye=mat('#f0cc3a','fabric',var=.06)
    for q in(-1,1):tube([tuple(B.at((q*(.062+.010*t),.004-.052*min(1,t*1.6)-.010*t,-.128-.215*t))) for t in [i/10 for i in range(11)]],.0062,ye)
    B.cam=dict(**C_,rim='#ffd8b0',warm='#ffe4c0');return 'u_fcloth',(.52,.42),1
@ch21('toon')
def _(a):# นักข่าวบันเทิง ผมสั้นข้างไถย้อมน้ำตาลทอง หูฟังคล้องคอ เสื้อลายใบไม้ (กลืนกับพุ่มไม้)
    B=body('m',.22,.04,{'head/head-oval':.42,'chin/chin-width-decr':.18,'nose/nose-scale-vert-incr':.08},a.ex({**smile(.52),'eyebrows-left-up':.46,'eyebrows-right-up':.40,'mouth-open':.05}),SK['light'],old=.03,yaw=a.yaw-10,pitch=a.pitch+1,roll=-4,**a.k)
    hair(B,short(.040,.066,.008,.48,.018),'#6a4426',n=15500,nclump=440,clump=.80,frizz=.0008);brows(B,'#3a261a',arch=.0036,thick=.0052)
    shirt(B,'#5a8a4a',btn='#e8e0c8',ccol='#4a7a3e',open_=.026);hp=mat('#1c1f24','gloss',rough=.3);tl=mat('#48c0b0','gloss',rough=.25)
    pts=[tuple(B.at((math.sin(t)*.074,.020+.062*math.cos(t)*-1,-.128-.030*math.cos(t)))) for t in np.linspace(-2.3,2.3,26)];tube(pts,.0060,hp)
    for q in(-1,1):
        p=B.at((q*.058,-.030,-.160));ball(p[0],p[1],p[2],.026,hp,(.9,.6,1.05));ball(p[0]+q*.002,p[1]-.012,p[2],.017,tl,(.9,.5,1.05))
    B.cam=dict(**C_,rim='#c0f0b0',warm='#ffe8c0');return 'u_fgate',(.72,.44),1
@ch21('plerng')
def _(a):# คนทำไฟ ไม่มีคิ้ว คิ้ววาดด้วยดินสอสูงไม่เท่ากัน ผมเกรียนไหม้เป็นหย่อม นกหวีดคล้องคอ เสื้อกันไฟสีหม่น
    B=body('m',.48,.10,{'head/head-square':.35,'cheek/lr-cheek-bones-incr':.30,'nose/nose-scale-vert-incr':.16,'eyes/lr-eye-bag-incr':.25},a.ex({**smile(.18),'eyebrows-left-up':.70,'eyebrows-right-up':.45,'mouth-compression':.08}),SK['tan'],old=.30,yaw=a.yaw+9,pitch=a.pitch+3,roll=3,**a.k)
    hair(B,short(.006,.016,.008,.12,.004,messy=.30),'#3a322e',n=13500,nclump=520,clump=.60,frizz=.0010);brows(B,'#7a4a2c',arch=.0092,thick=.0024);creases(B,'#6a3a24',.52);beard(B,'#4a4038',n=900,ln=.0026)
    shirt(B,'#8a7a3a',btn='#d8d4c0',ccol='#6a5e30',open_=.016);pocket(B,B.bv,mat('#7a6c32','fabric',var=.08),.078,-.140);st=mat('#c0c8c8','metal',rough=.2,var=.1);tube([tuple(B.at((math.sin(t)*.058,-.012-math.cos(t)*.050,-.118-.062*math.cos(t)*(1 if abs(t)<1.2 else .6)))) for t in np.linspace(-1.5,1.5,26)],.0026,mat('#c8281e','fabric',rough=.8));p=B.at((0,-.070,-.188));ball(p[0],p[1],p[2],.012,st,(1.5,.8,.9))
    B.cam=dict(**C_,rim='#8aa8f0',warm='#ffc078');return 'u_fburnset',(.40,.42),1
@ch21('metee')
def _(a):# คนซื้อหนัง ผมเสยเรียบ แว่นกรอบบาง เสื้อเชิ้ตสีเปลือกไข่ สูทคลุม ยิ้มแบบคนคิดเลขอยู่
    B=body('m',.30,-.02,{'head/head-oval':.35,'nose/nose-scale-vert-incr':.10,'chin/chin-width-decr':.10},a.ex({**smile(.34),'eyebrows-left-up':.42,'eyebrows-right-up':.12,'eye-left-slit':.10,'eye-right-slit':.10}),SK['light'],old=.10,yaw=a.yaw-10,pitch=a.pitch+2,roll=-4,**a.k)
    hair(B,back(.070,.010),'#1c1614',n=15000,nclump=600,clump=.90,frizz=.0003);brows(B,'#241a14',arch=.0034,thick=.0054);creases(B,'#8a5a40',.20);glasses(B,'#c8a858',r=.0205,sq=4,th=.0009,z=-.003)
    shirt(B,'#efe6d2',btn='#c8b078',ccol='#f6efe0',open_=.012);cardigan(B,'#3a2f4a')
    B.cam=dict(**C_,rim='#a8c0e8',warm='#ffd0a0');return 'u_fgate',(.52,.42),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K21];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
