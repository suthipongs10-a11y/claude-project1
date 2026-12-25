# ตัวละครซีซั่น 8 ตอน 5: ยายทองสาย (panb) ครูสังข์ (sangk) ปู่เกริก (kerk) ใช้แบบเดียวกับ chars25.py
import sys,json
import chars,chars2,plib
from chars17 import *
from chars import mustache,cap,badge,boards,pocket,tee,cardigan,apron,tail
from chars2 import polo,checkcloth,brimhat,whistle,open_shirt,towel
from chars24 import pencil
from chars25 import flower
K26=[]
def ch26(k):
    def d(f):chars.C[k]=f;K26.append(k);return f
    return d
@ch26('panb')
def _(a):# แปดสิบหก หมอตำแย ผมขาวสั้นเหน็บดอกไม้ เสื้อคอกระเช้าขาว ผ้าขาวม้าพาดบ่าแดงเขียว ตาหยียิ้มเอียงหูฟัง
    B=body('f',.86,-.08,{'head/head-oval':.36,'cheek/lr-cheek-bones-incr':.34,'eyes/lr-eye-bag-incr':.42,'chin/chin-width-decr':.12},a.ex({**smile(.44),'mouth-open':.04,'eye-left-slit':.34,'eye-right-slit':.34,'eyebrows-left-up':.26,'eyebrows-right-up':.26}),SK['tan'],old=.74,yaw=a.yaw+14,pitch=a.pitch+2,roll=10,**a.k)
    greyed(B,bowl(.018,.006,.052,-.030,-.052),'#cfcac2','#f8f5ee',4000,10500,nclump=360,clump=.74,frizz=.0016);flower(B,(-.084,-.018,.046),'#f0a0b0',1.2,6);brows(B,'#d8d0c8',arch=.0040,thick=.0044);creases(B,'#6a4230',.82);tee(B,'#f4efe4',r=.072,v=.030);checkcloth(B,B.bv,-1,('#a83a34','#ece2cc','#3f7a5a'))
    B.cam=dict(**C_,rim='#a8c4f0',warm='#ffcf90');return 'u_lbank',(.40,.40),1
@ch26('sangk')
def _(a):# เจ็ดสิบเก้า ครูใหญ่เก่า ผมหวีแสกขาวเรียบ แว่นกลม เสื้อเชิ้ตฟ้าซีดติดกระดุมคอ ชอล์กในกระเป๋า ยืดตัวตรง
    B=body('m',.80,-.14,{'head/head-rectangular':.30,'cheek/lr-cheek-volume-decr':.28,'nose/nose-scale-vert-incr':.16,'ears/l-ear-scale-incr':.25,'ears/r-ear-scale-incr':.25},a.ex({**smile(.18),'eyebrows-left-up':.40,'eyebrows-right-up':.40}),SK['light'],old=.62,yaw=a.yaw-8,pitch=a.pitch-1,roll=-3,**a.k)
    greyed(B,short(part=-.030,top=.045,vol=.012),'#a8a49e','#f0ede8',4000,9000,nclump=420,clump=.80,frizz=.0008);brows(B,'#c8c4bc',arch=.0050,thick=.0056);creases(B,'#8a5a48',.66);glasses(B,'#3a3230',r=.0205,sq=2.0,th=.0012,z=-.003);shirt(B,'#9ab8d0',btn='#f0f0ea',ccol='#a8c4d8',open_=0);pocket(B,B.bv,mat('#8cacc6','fabric',var=.1),x=.064,w=.046,h=.050,z=-.125)
    p=B.at((.060,-.112,-.150)) if 0 else None
    B.cam=dict(**C_,rim='#a8c4f0',warm='#ffd8a0');return 'u_lbank',(.60,.38),1
@ch26('kerk')
def _(a):# แปดสิบสี่ ปลัดเก่า ศีรษะล้านกลาง ผมข้างขาว หนวดขาว เสื้อซาฟารีกากีเก่ามีบ่า ปากกาในกระเป๋า ตาหวาน
    B=body('m',.85,.10,{'head/head-round':.40,'cheek/lr-cheek-volume-incr':.22,'eyes/lr-eye-bag-incr':.50,'nose/nose-scale-horiz-incr':.22},a.ex({**smile(.40),'eyebrows-left-inner-up':.44,'eyebrows-right-inner-up':.44,'eye-left-slit':.10,'eye-right-slit':.10}),SK['mid'],old=.70,yaw=a.yaw+8,pitch=a.pitch+3,roll=5,**a.k)
    greyed(B,short(top=.006,vol=.003,side=.018),'#c8c4bc','#f6f3ee',3000,7000,nclump=300,clump=.72,frizz=.0012);brows(B,'#e0dcd4',arch=.0036,thick=.0068);creases(B,'#7a4a38',.74);mustache(B,'#e8e4dc');shirt(B,'#b0a070',btn='#7a6a40',ccol='#a89868',open_=.008);boards(B,'#8a7a4a') if 0 else None;badge(B,B.bv,.066,-.115,.044,.014,'#c8a84a')
    B.cam=dict(**C_,rim='#a8c4f0',warm='#ffcf90');return 'u_lbank',(.30,.40),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K26];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
