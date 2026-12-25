# ตัวละครซีซั่น 6 ตอน 3 สามคน: มนตรี ปราง โจ้ ใช้แบบเดียวกับ chars18.py
import sys,json
import chars
from chars17 import *
from chars import cap,badge,boards,pocket,tee,cardigan,lanyard
K19=[]
def ch19(k):
    def d(f):chars.C[k]=f;K19.append(k);return f
    return d
@ch19('montri')
def _(a):# ผู้โดยสารผูกเนกไทแม้ตอนนอน ผมเรียบ ตัวใหญ่
    B=body('m',.48,.40,{'head/head-oval':.40,'cheek/lr-cheek-volume-incr':.30,'chin/chin-width-incr':.20,'nose/nose-scale-vert-incr':.10,'eyes/lr-eye-bag-incr':.45},a.ex({**smile(.14),'mouth-compression':.12,'eyebrows-left-inner-up':.55,'eyebrows-right-inner-up':.55}),SK['light'],old=.34,yaw=a.yaw+9,pitch=a.pitch+3,roll=-2,**a.k)
    greyed(B,back(.070,.004),'#1a1412','#8a8078',13000,1800,nclump=560,clump=.92,frizz=.0002);brows(B,'#241a16',arch=.0030,thick=.0060);creases(B,'#8a4e36',.46)
    shirt(B,'#dcd8e4',tie='#5a2a4a',btn='#b8b0c0',ccol='#e6e2ee');pocket(B,B.bv,mat('#d0ccd8','fabric',var=.06),.078,-.140);B.cam=dict(**C_,rim='#a8b8ff',warm='#ffd0a0');return 'u_tberth',(.62,.40),1
@ch19('prang')
def _(a):# นักร้องงานวัด ผมเกล้าสูง ต่างหู เสื้อสีสด
    B=body('f',.27,.02,{'head/head-round':.30,'cheek/lr-cheek-bones-incr':.30,'mouth/mouth-scale-horiz-incr':.30,'eyes/lr-eye-scale-incr':.22},a.ex({**smile(.62),'mouth-open':.12,'eyebrows-left-up':.50,'eyebrows-right-up':.50}),SK['mid'],yaw=a.yaw-9,pitch=a.pitch-2,roll=5,**a.k)
    hair(B,tied(ln=.16,vol=.020,bang=.030),'#3a1a14',n=16000,nclump=430,clump=.70,frizz=.0010);bun(B,(0,.150,.115),.056);brows(B,'#2a1612',arch=.0046,thick=.0044);creases(B,'#8a5038',.10);earrings(B,'#f0c040')
    tee(B,'#e0387a',r=.074,v=.040);pass
    B.cam=dict(**C_,rim='#ff9ac8',warm='#ffd4a0');return 'u_tseat',(.40,.42),1
@ch19('jo')
def _(a):# เซลส์หมอนรองคอ ใส่เองซ้อนสามใบ ตาปรือ
    B=body('m',.34,.20,{'head/head-round':.50,'cheek/lr-cheek-volume-incr':.45,'nose/nose-scale-horiz-incr':.15},a.ex({**smile(.26),'eye-left-slit':.42,'eye-right-slit':.42,'eyebrows-left-up':.45,'eyebrows-right-up':.45}),SK['light'],old=.10,yaw=a.yaw+7,pitch=a.pitch+4,roll=7,**a.k)
    hair(B,short(.020,.056,.016,.55,.016,messy=.75),'#181010',n=15500,nclump=400,clump=.72,frizz=.0012);brows(B,'#1c1210',arch=.0036,thick=.0058);creases(B,'#8a4e36',.20)
    tee(B,'#7ac0b0',r=.060,v=.030);n=34
    for i,(c,rr,z) in enumerate((('#4a7ad0',.108,-.158),('#e8a03a',.100,-.128),('#d85a6a',.092,-.100))):tube([tuple(B.at((math.sin(t)*rr,.052-math.cos(t)*rr*.92,z-.020+.012*math.cos(t)))) for t in np.linspace(-2.75,2.75,n)],.0235,mat(c,'fabric',rough=.9,var=.16,scale=22))
    # ที่ปิดตาดันขึ้นหน้าผาก
    tube([tuple(B.at((math.sin(t)*.082,.080-math.cos(t)*.104,.070+.004*math.cos(t)))) for t in np.linspace(-1.05,1.05,26)],.0125,mat('#2a2a48','fabric',rough=.8,var=.14))
    B.cam=dict(**C_,rim='#a8c8ff',warm='#ffd4a0');return 'u_tseat',(.62,.40),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K19];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
