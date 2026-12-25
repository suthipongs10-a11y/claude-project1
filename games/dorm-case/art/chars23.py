# ตัวละครซีซั่น 8 ตอน 2: ครู ไวยาวัจกร ยายเรือนข้างหอกลอง ช่างไม้ ใช้แบบเดียวกับ chars22.py
import sys,json
import chars,chars2,plib
from chars17 import *
from chars import cap,badge,boards,pocket,tee,cardigan,lanyard,apron
K23=[]
def ch23(k):
    def d(f):chars.C[k]=f;K23.append(k);return f
    return d
def beanie(B,col,band):# หมวกไหมพรมพับขอบ มีจุก
    m=mat(col,'fabric',rough=.95,var=.30,scale=42);n=mat(band,'fabric',rough=.95,var=.24,scale=42)
    R=lambda r,z,t=0:[B.at((math.sin(a)*r*.86,.086-math.cos(a)*r*1.03,z+t*math.cos(a))) for a in np.linspace(0,2*math.pi,60,endpoint=False)]
    grid([R(r,q,.010) for q,r in((.058,.104),(.082,.107),(.108,.102),(.130,.086),(.146,.056),(.150,.008))],m,.004,cyc=True);grid([R(.110,.050,.012),R(.114,.062,.012),R(.114,.080,.012),R(.109,.090,.012)],n,.005,cyc=True);p=B.at((0,.080,.164));ball(p[0],p[1],p[2],.026,n)
@ch23('mali')
def _(a):# ครูบนดอย ผมรวบมีชอล์กแดงเสียบ เสื้อผ้าฝ้ายคราม คิ้วตั้งใจ ยิ้มเหนื่อย
    B=body('f',.26,-.04,{'head/head-oval':.38,'cheek/lr-cheek-bones-incr':.22,'eyes/lr-eye-scale-incr':.14,'eyes/lr-eye-bag-incr':.24},a.ex({**smile(.30),'eyebrows-left-inner-up':.22,'eyebrows-right-inner-up':.22}),SK['mid'],old=.08,yaw=a.yaw+10,pitch=a.pitch+2,roll=3,**a.k)
    hair(B,tied(ln=.10,vol=.012,bang=.02),'#1c1210',n=16500,nclump=460,clump=.78,frizz=.0012);bun(B,(0,.150,.085),.040);brows(B,'#241610',arch=.0044,thick=.0050);creases(B,'#7a4a34',.16);earrings(B,'#d8a848')
    p,q=B.at((.042,-.026,.090)),B.at((.100,.002,.114));tube([tuple(p),tuple(q)],.0078,mat('#d83a34','wall',rough=.9,var=.06));shirt(B,'#33507a',btn='#e8d8b0',ccol='#e8dcc0',open_=.012)
    B.cam=dict(**C_,rim='#9ad0e8',warm='#ffd4a0');return 'u_bschool',(.40,.44),1
@ch23('thid')
def _(a):# ไวยาวัจกร ผมเรียบแสกข้าง หน้าสะอาด เสื้อขาวคอกลม ผ้าพาดบ่าสีน้ำตาลทอง ยิ้มสุภาพ
    B=body('m',.48,.06,{'head/head-oval':.30,'cheek/lr-cheek-volume-incr':.20,'nose/nose-scale-vert-incr':.10,'mouth/mouth-scale-horiz-incr':.10},a.ex({**smile(.36),'eye-left-slit':.16,'eye-right-slit':.16,'eyebrows-left-inner-up':.24,'eyebrows-right-inner-up':.24}),SK['mid'],old=.30,yaw=a.yaw-9,pitch=a.pitch+3,roll=-3,**a.k)
    greyed(B,short(.022,.030,.010,.66,.006),'#2a2220','#8a847c',12500,3600,nclump=560,clump=.88,frizz=.0003);brows(B,'#2a201c',arch=.0034,thick=.0056);creases(B,'#7a4632',.36)
    shirt(B,'#f4f0e6',btn='#d8c89a',ccol='#ffffff',open_=.004);sm=mat('#b07a34','fabric',rough=.8,var=.22,scale=16);[tube([tuple(P) for P in [plib.front(B.bv,-.074+i*.0105+.012*t,B.nk[2]-.020-.165*t,.013) for t in np.linspace(0,1,12)] if P is not None],.0074,sm if i not in(0,4) else mat('#e0b858','fabric',var=.1)) for i in range(5)]
    B.cam=dict(**C_,rim='#b0b8f0',warm='#ffd098');return 'u_bsala',(.60,.42),1
@ch23('pan')
def _(a):# ยาย หมวกไหมพรมมีจุก ผมขาวแลบ แว่นหนา เสื้อลายดอก ยิ้มกว้างตาหยี
    B=body('f',.84,.02,{'head/head-round':.45,'cheek/lr-cheek-volume-incr':.24,'eyes/lr-eye-bag-incr':.40,'chin/chin-width-decr':.10},a.ex({**smile(.58),'mouth-open':.05,'eye-left-slit':.24,'eye-right-slit':.24,'eyebrows-left-up':.34,'eyebrows-right-up':.34}),SK['light'],old=.72,yaw=a.yaw+9,pitch=a.pitch+2,roll=6,**a.k)
    greyed(B,bowl(.020,.010,.115,-.034,-.055),'#c0bab2','#f0ece6',5000,9500,nclump=380,clump=.72,frizz=.0016);brows(B,'#c8c2ba',arch=.0044,thick=.0046);creases(B,'#8a5a44',.78);glasses(B,'#7a4a6a',r=.0225,sq=2.2,th=.0013,z=-.004)
    beanie(B,'#3f8a86','#e8b84a');shirt(B,'#7a4a6a',btn='#f0d8a0',ccol='#e8c8b0',open_=.012);cardigan(B,'#4a7a72',gap=.030,flare=.20)
    B.cam=dict(dist=1.62,dz=.012,rim='#a8d8d0',warm='#ffd8a0');return 'u_bpan',(.36,.40),1
@ch23('lao')
def _(a):# ช่างไม้ ผมสั้นเทามีขี้เลื่อย ดินสอทัดหู หนวดเคราบาง เสื้อกันเปื้อนผ้าใบ ตาหลุบ
    B=body('m',.56,.04,{'head/head-rectangular':.34,'cheek/lr-cheek-bones-incr':.30,'nose/nose-scale-horiz-incr':.16,'eyes/lr-eye-bag-incr':.36},a.ex({**smile(.06),'mouth-compression':.14,'eye-left-slit':.20,'eye-right-slit':.20,'eyebrows-left-inner-up':.52,'eyebrows-right-inner-up':.52}),SK['tan'],old=.42,yaw=a.yaw-10,pitch=a.pitch+6,roll=-3,**a.k)
    greyed(B,short(.006,.036,.014,.22,.014,messy=.6),'#4a423c','#a8a096',8500,6500,nclump=380,clump=.70,frizz=.0012);brows(B,'#4a3c34',arch=.0032,thick=.0070);creases(B,'#5a3422',.56);beard(B,'#8a8078',n=1300,ln=.004);mustache(B,'#7a7068',n=620,w=.027,th=.0060)
    sd=mat('#e8c080','fabric',var=.1);r=np.random.RandomState(4);[ball(*B.at((x,y,z)),.0035,sd,(1.4,.6,1)) for x,y,z in((-.040,.010,.112),(.022,-.006,.112),(.054,.022,.098),(-.062,.034,.090))]
    tee(B,'#8a5a3a',r=.062,v=.024);apron(B,B.bv,'#6a6a48','#c8b888');tube([tuple(B.at((-.077,-.030,.020))),tuple(B.at((-.084,.075,.040)))],.0044,mat('#e8a83a','gloss',rough=.35))
    B.cam=dict(**C_,rim='#a0c0e8',warm='#ffcc90');return 'u_blao',(.40,.40),1
@ch23('per')
def _(a):# เด็กวัดสิบเอ็ดขวบ หัวเกรียน เสื้อยืดตัวใหญ่ ขนแมวติดเสื้อ ยิ้มเห็นฟัน
    B=body('m',-.78,-.10,{'head/head-round':.45,'eyes/lr-eye-scale-incr':.30,'nose/nose-scale-horiz-incr':.10},a.ex({**smile(.52),'mouth-open':.10,'eyebrows-left-up':.40,'eyebrows-right-up':.34}),SK['tan'],yaw=a.yaw+10,pitch=a.pitch+3,roll=6,**a.k)
    hair(B,short(-.004,.014,.006,.06,.004),'#17110f',n=13500,nclump=700,clump=.46,frizz=.0003);brows(B,'#1c1310',arch=.0040,thick=.0050);tee(B,'#e8b04a',r=.068,v=.028)
    B.cam=dict(dist=1.38,dz=-.016,rim='#9ac8f0',warm='#ffd090');return 'u_bsala',(.38,.52),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K23];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
