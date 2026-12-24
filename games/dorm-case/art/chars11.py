# ตัวละครเพิ่มของซีซั่น 4 ตอน 4: คุณกำพล (อดีตเจ้าหน้าที่จ่ายเงิน) กับ ลุงโชติ (ช่างภาพตาฝ้า) ใช้แบบเดียวกับ chars10.py
import sys,json
import chars
from chars9 import *
from chars6 import camera
K11=[]
def ch11(k):
    def d(f):chars.C[k]=f;K11.append(k);return f
    return d
@ch11('kampon')
def _(a):
    B=body('m',.60,.40,{'head/head-oval':.35,'cheek/lr-cheek-volume-incr':.55,'chin/chin-width-incr':.35,'nose/nose-scale-horiz-incr':.20,'eyes/lr-eye-bag-incr':.55},a.ex({**smile(.30),'eyebrows-left-inner-up':.10}),SK['light'],old=.78,yaw=a.yaw-10,pitch=a.pitch+1)
    greyed(B,short(.030,.050,.010,.75,.007),'#1c1816','#8a857e',9600,2200,nclump=460,clump=.70);brows(B,'#2a2420',arch=.0030,thick=.0066);creases(B,'#5e3420',.75);glasses(B,'#b89040',.0215,2.2,.0010,.78,kind='metal')
    shirt(B,'#a39a76',btn='#6a6048',open_=.018,ccol='#b0a784');[pocket(B,B.bv,mat('#978e6a','fabric',var=.1),x,-.150,.052,.054) for x in(-.078,.078)];pen(B,B.bv,.066,-.120);pen(B,B.bv,.082,-.120);B.cam=dict(dist=1.56,dz=-.028,rim='#9fc4ff',warm='#ffce94');return 'u_dlob',(.30,.42),1
@ch11('chot')
def _(a):
    B=body('m',.86,-.10,{'head/head-oval':.40,'cheek/lr-cheek-bones-incr':.45,'cheek/lr-cheek-volume-decr':.30,'nose/nose-scale-vert-incr':.30,'eyes/lr-eye-bag-incr':.80},a.ex({**smile(.24),'eyebrows-left-up':.25,'eyebrows-right-up':.25}),SK['tan'],old=1.0,yaw=a.yaw+16,pitch=a.pitch-4)
    greyed(B,long(-.012,-.020,vol=.012,ln=.11,out=.20),'#8a847c','#eceae4',2600,8600,nclump=420,clump=.62);brows(B,'#c8c2b8',arch=.0036,thick=.0076);creases(B,'#4e2a16',1.2);mustache(B,'#dcd8d0',n=800,w=.026,th=.006,ln=.007);beard(B,'#e0dcd4',n=1500,ln=.007)
    shirt(B,'#3f5a5c',btn='#c8b890',open_=.026,ccol='#4a686a');open_shirt(B,'#8a7450',gap=.050,flare=.22);camera(B,B.bv);B.cam=dict(dist=1.58,dz=-.034,rim='#ff7a60',warm='#ffc890');return 'u_dlost',(.45,.42),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K11];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
