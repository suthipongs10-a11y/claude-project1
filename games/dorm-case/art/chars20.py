# ตัวละครซีซั่น 6 ตอน 4 สามคน: ลำดวน น้าเฟื่อง ธันวา ใช้แบบเดียวกับ chars19.py
import sys,json
import chars
from chars17 import *
from chars import cap,badge,boards,pocket,tee,cardigan,lanyard
K20=[]
def ch20(k):
    def d(f):chars.C[k]=f;K20.append(k);return f
    return d
@ch20('lamduan_s33')
def _(a):# หญิงสี่สิบแปด หัวเราะก่อนมุกจบ มวยผมหลวม เสื้อคลุมไหมพรมสีข้าวโพด
    B=body('f',.46,.16,{'head/head-round':.45,'cheek/lr-cheek-volume-incr':.40,'mouth/mouth-scale-horiz-incr':.20,'eyes/lr-eye-bag-incr':.25},a.ex({**smile(.58),'mouth-open':.06,'eye-left-slit':.18,'eye-right-slit':.18,'eyebrows-left-inner-up':.30,'eyebrows-right-inner-up':.30}),SK['mid'],old=.34,yaw=a.yaw+9,pitch=a.pitch+3,roll=-4,**a.k)
    hair(B,tied(ln=.10,vol=.014,bang=.020),'#241612',n=15000,nclump=430,clump=.72,frizz=.0011);bun(B,(0,.165,.045),.046);brows(B,'#241612',arch=.0038,thick=.0044);creases(B,'#8a5038',.42);earrings(B,'#d8b060')
    tee(B,'#f0e6d0',r=.070,v=.040);cardigan(B,'#d8a030');B.cam=dict(**C_,rim='#8ab0ff',warm='#ffd4a0');return 'u_tcrowd',(.60,.42),1
@ch20('fueang')
def _(a):# อดีตนักพากย์หนังกลางแปลง หนวดเรียว ผมหวีเปิดหงอก เสื้อกั๊กสีเหลืองแก่ คิ้วยกข้างเดียว
    B=body('m',.60,.04,{'head/head-oval':.35,'cheek/lr-cheek-bones-incr':.35,'mouth/mouth-scale-horiz-incr':.35,'nose/nose-scale-vert-incr':.25,'chin/chin-width-decr':.10},a.ex({**smile(.36),'mouth-open':.16,'eyebrows-left-up':.80,'eyebrows-right-up':.15}),SK['tan'],old=.50,yaw=a.yaw-10,pitch=a.pitch-2,roll=4,**a.k)
    greyed(B,back(.082,.012),'#3a3430','#c8c2b8',11000,5600,nclump=500,clump=.84,frizz=.0005);brows(B,'#4a423c',arch=.0044,thick=.0058);creases(B,'#5a3420',.62);mustache(B,'#4a423c',n=700,w=.024,th=.0040)
    shirt(B,'#5a3a6a',btn='#e0c070',open_=.020,ccol='#66447a');cardigan(B,'#c8923a')
    B.cam=dict(**C_,rim='#8ab0ff',warm='#ffd0a0');return 'u_tcrowd',(.40,.42),1
@ch20('thanwa')
def _(a):# ชายหนุ่มเพิ่งวิ่งมาถึง ผมยุ่งจากหมวกกันน็อก ยิ้มมุมปากข้างเดียว เสื้อแจ็กเก็ต
    B=body('m',.12,-.10,{'head/head-oval':.40,'cheek/lr-cheek-bones-incr':.15,'eyes/lr-eye-scale-incr':.12,'nose/nose-scale-vert-incr':.08},a.ex({'mouth-corner-puller':.34,'mouth-open':.08,'eyebrows-left-inner-up':.45,'eyebrows-right-inner-up':.45}),SK['mid'],yaw=a.yaw+8,pitch=a.pitch+2,roll=2,**a.k)
    hair(B,short(.026,.050,.014,.50,.014,messy=.70),'#17100e',n=15500,nclump=400,clump=.70,frizz=.0014);brows(B,'#1c1210',arch=.0030,thick=.0056)
    tee(B,'#e8e4da',r=.062,v=.030);cardigan(B,'#3a5a7a');B.cam=dict(**C_,rim='#ffd8a0',warm='#ffe0b8');return 'u_tend',(.62,.40),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K20];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
