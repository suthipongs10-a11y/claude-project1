# ตัวละครซีซั่น 8 ตอน 4: น้าจำปี พยาบาลนุช เจ๊แอ๊ว กานดา ใช้แบบเดียวกับ chars24.py
import sys,json
import chars,chars2,plib
from chars17 import *
from chars import cap,badge,boards,pocket,tee,cardigan,apron,tail
from chars2 import polo,checkcloth,brimhat,whistle,open_shirt,towel
from chars24 import pencil
K25=[]
def ch25(k):
    def d(f):chars.C[k]=f;K25.append(k);return f
    return d
def flower(B,p,c='#f8dc70',s=1.0,n=7):# ดอกจำปีเหน็บหู
    x,y,z=B.at(p);m=mat(c,'fabric',var=.08);[ball(x+math.cos(i*math.tau/n)*.011*s,y-.006,z+math.sin(i*math.tau/n)*.011*s,.0072*s,m,(1.0+.5*abs(math.cos(i*math.tau/n)),.6,1.0+.5*abs(math.sin(i*math.tau/n)))) for i in range(n)];ball(x,y-.012,z,.0056*s,mat('#e8a83a','fabric'));ball(x+.016*s,y+.004,z-.016*s,.010*s,mat('#4a8a3e','fabric',var=.2),(1.5,.4,.8))
@ch25('jampi')
def _(a):# ห้าสิบเจ็ด ผมดอกเลาเกล้าต่ำ ดอกจำปีทัดหู เสื้อคอกระเช้าม่วงอ่อนคลุมผ้า ตาบวมแต่ยิ้มให้แขก
    B=body('f',.57,-.02,{'head/head-oval':.40,'eyes/lr-eye-bag-incr':.44,'cheek/lr-cheek-bones-incr':.20},a.ex({**smile(.20),'eyebrows-left-inner-up':.56,'eyebrows-right-inner-up':.56,'eye-left-slit':.12,'eye-right-slit':.12}),SK['tan'],old=.44,yaw=a.yaw+10,pitch=a.pitch+5,roll=6,**a.k)
    greyed(B,tied(ln=.12,vol=.012,bang=.028),'#3a2e2a','#b8aca4',10000,6000,nclump=460,clump=.80,frizz=.0009);bun(B,(0,.150,.010),.038);flower(B,(.084,-.022,.040),s=1.25);brows(B,'#4a3a32',arch=.0044,thick=.0048);creases(B,'#6a4230',.50);earrings(B,'#d8b050');tee(B,'#e8dcc8',r=.066,v=.028);cardigan(B,'#8a6aa8',gap=.040,flare=.24)
    B.cam=dict(**C_,rim='#d8f0d0',warm='#ffe2b0');return 'u_dhouse',(.42,.40),1
@ch25('nut')
def _(a):# พยาบาลสามสิบสาม ผมรวบมีปอยหลุด ชุดขาวปกเขียวมินต์ ป้ายชื่อ ปากกาทัดหู ท่าทางเหนื่อยแต่ตั้งใจ
    B=body('f',.33,.0,{'head/head-round':.30,'eyes/lr-eye-scale-incr':.20,'eyes/lr-eye-bag-incr':.18},a.ex({**smile(.22),'eyebrows-left-up':.18,'eyebrows-right-up':.18}),SK['light'],old=.10,yaw=a.yaw-10,pitch=a.pitch+3,roll=-4,**a.k)
    hair(B,tied(ln=.10,vol=.012,bang=.040),'#1e1512',n=17000,nclump=440,clump=.78,frizz=.0013);bun(B,(0,.140,.075),.040);brows(B,'#241712',arch=.0044,thick=.0056);creases(B,'#94644e',.20);glasses(B,'#3a6a6a') if 0 else None;pencil(B,1,'#2f5fa8','#e8ecf0');shirt(B,'#f4f6f4',btn='#d8e4e0',ccol='#7ac0a8',open_=.006);badge(B,B.bv,.066,-.115,.044,.014,'#7ac0a8')
    B.cam=dict(**C_,rim='#cfe6ff',warm='#ffe8c8');return 'u_aclin',(.40,.42),1
@ch25('ae')
def _(a):# เจ้าของบ้านเช่าห้าสิบเอ็ด ผมดัดฟู ลิปแดง สร้อยพระหลายเส้น เสื้อลายสด คิ้วเขียนโก่ง ตาโต
    B=body('f',.52,.24,{'head/head-round':.50,'cheek/lr-cheek-volume-incr':.42,'eyes/lr-eye-scale-incr':.24},a.ex({**smile(.10),'mouth-open':.10,'eyebrows-left-up':.62,'eyebrows-right-up':.62}),SK['mid'],old=.28,yaw=a.yaw-12,pitch=a.pitch+1,roll=5,**a.k)
    hair(B,bowl(.022,.040,.075,-.030,-.055),'#4a2018',n=19000,nclump=260,clump=.86,frizz=.0022,curl=.014);brows(B,'#2a1410',arch=.0084,thick=.0060);creases(B,'#7a4a34',.30);earrings(B,'#e8c050');shirt(B,'#d8407a',btn='#f8e060',ccol='#f0a040',open_=.022);bd=mat('#c89a4a','metal',rough=.3)
    for r_,n,c in((.066,26,bd),(.082,30,mat('#8a3a2a','gloss',rough=.3))):
        for i in range(n):t=-1.15+2.3*i/(n-1);x=math.sin(t)*r_;ZZ=-.105-.55*r_*math.cos(t);p=B.at((x,-.030-.034*math.cos(t),ZZ));ball(p[0],p[1],p[2],.0040,c)
    B.cam=dict(**C_,rim='#cfe6ff',warm='#ffe2b8');return 'u_droom',(.60,.40),1
@ch25('kan')
def _(a):# กานดา ยี่สิบเก้า ผมยาวประบ่าเปียกฝน เสื้อกันหนาวสีฟ้าอ่อน หน้าซีด ตามองตรงมาที่คนขับ
    B=body('f',.28,-.08,{'head/head-oval':.36,'eyes/lr-eye-scale-incr':.26,'eyes/lr-eye-bag-incr':.36},a.ex({**smile(.08),'mouth-open':.06,'eyebrows-left-inner-up':.60,'eyebrows-right-inner-up':.60,'eye-left-slit':.18,'eye-right-slit':.18}),SK['light'],old=.04,yaw=a.yaw+14,pitch=a.pitch+6,roll=9,**a.k)
    hair(B,long(part=.022,cut=-.17,bang=.050,vol=.012,ln=.32),'#120d0c',n=20000,nclump=260,clump=.93,frizz=.0004);brows(B,'#1a100e',arch=.0038,thick=.0054);creases(B,'#8a6054',.16);dr=mat('#e0f0ff','glass',rough=.02);[ball(*B.at(p),.0030,dr,(1,.6,1.4)) for p in((-.030,-.074,.050),(.044,-.062,-.010),(-.046,-.056,-.030),(.014,-.082,-.050))];shirt(B,'#e8ecf0',btn='#c8d4dc',ccol='#dfe8ee',open_=.010);cardigan(B,'#7aa8c8',gap=.030,flare=.22)
    B.cam=dict(**C_,rim='#9ac0ff',warm='#ffd8a0');return 'u_droad',(.44,.44),1
if __name__=='__main__':
    K=[x for x in sys.argv[1:] if x in K25];an='a' in sys.argv
    if 'c' not in sys.argv:
        for k in K:
            for i in range(8 if an else 1):chars.render(k,i,1.5 if an else 1.25).save(f'{OUT}/{k}.png')
            json.dump(chars.BG[k],open(f'{OUT}/_{k}.json','w'))
    else:
        for k in K:
            bg,at=json.load(open(f'{OUT}/_{k}.json'));st=Image.new('RGB',(N*8,N))
            for i in range(8):st.paste(chars.comp(f'{OUT}/_p_{k}_{i}.png',bg,at),(N*i,0))
            q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.save(f'{OUT}/{k}_a.png',optimize=True);q.crop((0,0,N,N)).save(f'{OUT}/{k}.png',optimize=True)
