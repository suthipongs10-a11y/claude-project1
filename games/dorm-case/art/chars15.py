# ตัวละครเพิ่มของซีซั่น 5 ตอน 4: มุก (พนักงานขายร้านทอง) ช่างเชิด (ช่างทองอายุหกสิบสี่) ใช้แบบเดียวกับ chars14.py
import sys,json
import chars
from chars14 import *
from chars import apron,badge,mustache,lanyard
K15=[]
def ch15(k):
    def d(f):chars.C[k]=f;K15.append(k);return f
    return d
@ch15('muk_s28')
def _(a):
    B=body('f',.20,.0,{**YF_,'head/head-oval':.40,'cheek/lr-cheek-volume-incr':.22,'chin/chin-width-decr':.12},a.ex({'mouth-compression':.14,'eyebrows-left-inner-up':.62,'eyebrows-right-inner-up':.62,'eye-left-opened-up':.45,'eye-right-opened-up':.45}),SK['light'],yaw=a.yaw+7,pitch=a.pitch+3,roll=3,**a.k)
    P=hair(B,long(-.012,-.075,vol=.018,ln=.20,out=.32,bang=.036),'#2a1712',n=16000,nclump=450,clump=.70,curl=.002,frizz=.0010);tuck(B,P,1);brows(B,'#22130f',arch=.0036,thick=.0042);earrings(B,'#f0c860');creases(B,'#a05a48',.08)
    shirt(B,'#a83040',btn='#f0c860',open_=.012,ccol='#c04454');badge(B,B.bv,-.078,-.112,.054,.018,'#f0c860');lanyard(B,B.bv,'#d8a83a','#f4ead0','#a83040');B.cam=dict(dist=1.58,dz=-.030,rim='#a8b8ff',warm='#ffc898');return 'u_gfront',(.42,.50),1
@ch15('chert')
def _(a):
    B=body('m',.64,-.08,{'head/head-rectangular':.35,'eyes/lr-eye-bag-incr':.55,'nose/nose-scale-horiz-incr':.25,'cheek/lr-cheek-bones-incr':.45,'chin/chin-height-incr':.12},a.ex({'mouth-compression':.10,**smile(.12),'eyebrows-left-inner-up':.22,'eyebrows-right-inner-up':.22,'eye-left-slit':.16,'eye-right-slit':.16}),SK['tan'],old=.50,yaw=a.yaw-12,pitch=a.pitch+5,roll=-2,**a.k)
    greyed(B,short(-.004,.046,.010,.35,.010),'#54504a','#b8b2a6',9000,4600,nclump=480,clump=.70);brows(B,'#6a6058',arch=.0026,thick=.0068);mustache(B,'#8a847a') if 0 else None;creases(B,'#4e2a18',.62)
    tee(B,'#6a7a6a',r=.064,v=.030);apron(B,B.bv,'#5a3a26','#c89a4a');B.cam=dict(dist=1.58,dz=-.030,rim='#ffb888',warm='#ffd098');return 'u_gchert',(.40,.40),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K15];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
