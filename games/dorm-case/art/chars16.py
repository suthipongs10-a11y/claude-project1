# ตัวละครเพิ่มของซีซั่น 5 ตอนปิดเรื่อง: ดิว (นักศึกษาปีสอง รับทุกงาน) ใช้แบบเดียวกับ chars15.py
import sys,json
import chars
from chars15 import *
from chars import hood
K16=[]
def ch16(k):
    def d(f):chars.C[k]=f;K16.append(k);return f
    return d
@ch16('diw')
def _(a):
    B=body('m',.19,-.30,{'head/head-oval':.35,'cheek/lr-cheek-volume-decr':.20,'eyes/lr-eye-scale-incr':.25,'eyes/lr-eye-bag-incr':.25,'chin/chin-width-decr':.12,'neck/neck-scale-horiz-decr':.15},a.ex({**smile(.34),'eyebrows-left-inner-up':.42,'eyebrows-right-inner-up':.42,'eye-left-opened-up':.18,'eye-right-opened-up':.18}),SK['light'],yaw=a.yaw+10,pitch=a.pitch+2,roll=-3,**a.k)
    hair(B,short(.030,.074,.017,.42,.026,messy=.4,fwd=1),'#1c1412',n=17000,nclump=420,clump=.80,frizz=.0006);brows(B,'#1c1210',arch=.0030,thick=.0050);creases(B,'#7a4a32',.10)
    hood(B,'#3f6f78','#f0e6d0');B.cam=dict(dist=1.58,dz=-.030,rim='#a8c0ff',warm='#ffd0a0');return 'u_zenv',(.30,.50),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K16];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
