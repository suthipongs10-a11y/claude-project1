# ตัวละครเพิ่มของซีซั่น 4 ตอน 3: ช่างหวล (ช่างก่ออิฐ) กับ ช่างเอก (หัวหน้าทีมฉาบ) ใช้แบบเดียวกับ chars9.py
import sys,json
import chars
from chars9 import *
from chars9 import K9 as _k
K10=[]
def ch10(k):
    def d(f):chars.C[k]=f;K10.append(k);return f
    return d
@ch10('hwan')
def _(a):
    B=body('m',.88,-.20,{'head/head-square':.35,'cheek/lr-cheek-bones-incr':.55,'cheek/lr-cheek-volume-decr':.35,'chin/chin-width-incr':.25,'nose/nose-scale-horiz-incr':.25,'eyes/lr-eye-bag-incr':.95},a.ex({**smile(.10),'eyebrows-left-inner-up':.35,'eyebrows-right-inner-up':.35,'eye-left-slit':.20,'eye-right-slit':.20}),SK['tan'],old=.92,yaw=a.yaw-7,pitch=a.pitch+4,roll=-3,**a.k)
    greyed(B,short(.004,.045,.010,.25,.006,messy=.22),'#2a2420','#b8b2aa',7600,4200,nclump=380,clump=.6);brows(B,'#4a423c',arch=.0034,thick=.0070);creases(B,'#4e2814',1.25);mustache(B,'#8a837a',n=700,w=.027,th=.006,ln=.006)
    shirt(B,'#8a8468',btn='#4a4434',open_=.030,ccol='#9a9478');checkcloth(B,B.bv,1,('#2f4a6a','#e8dcc4','#a8482c'));B.cam=dict(dist=1.56,dz=-.026,rim='#8fb4ff',warm='#ffb870');return 'u_dkit',(.32,.42),1
@ch10('ek')
def _(a):
    B=body('m',.48,.35,{'head/head-round':.30,'cheek/lr-cheek-volume-incr':.30,'chin/chin-prominent-incr':.25,'nose/nose-scale-vert-incr':.20,'eyes/lr-eye-bag-incr':.3},a.ex({**smile(.36),'eyebrows-right-up':.40}),SK['tan'],old=.28,yaw=a.yaw+12,pitch=a.pitch-1,roll=3,**a.k)
    hair(B,short(.016,.046,.012,.3,.008,messy=.15),'#14100f',n=12000,nclump=360,clump=.62,frizz=.0012);cap_back(B,'#d8a040','#b8842c');brows(B,'#14100f',arch=.0044,thick=.0072);creases(B,'#5a3018',.3);mustache(B,'#1a1412',n=600,w=.022,th=.004,ln=.004)
    bv=polo(B,'#4a7a8a','#e8e2d0');pen(B,B.bv,.080,-.118);B.cam=dict(dist=1.57,dz=-.022,rim='#8fe0e0',warm='#ffcf90');return 'u_dver',(.62,.40),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K10];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
