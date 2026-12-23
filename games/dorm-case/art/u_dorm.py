# หน้าหอเจ็ด ห้าชั้น
from blib import *
CL=['#d9dde0','#7fa0bc','#d9b98a','#a98aa6','#c8553d','#5a8a6a','#e8c86a','#3f5a80']
def build(ph=0,day=False):
    if day:scene(cam=(0,-17.5,3.0),look=(0,0,3.85),lens=38,sky=('#5898d8','#cde2ee',.85),exposure=-.2)
    else:scene(cam=(0,-17.5,3.0),look=(0,0,3.85),lens=38,sky=('#0a1232','#514c80',.75),exposure=.45)
    r=random.Random(17)
    wl=mat('#b9ab92','wall',var=.22,scale=.8);trim=mat('#7d4a3a','wall',var=.25,scale=1.5);con=mat('#8d877c','concrete',var=.3,scale=2)
    rail=mat('#3d464e','metal',rough=.45,var=.2);fr=mat('#3a3430','wood',var=.2)
    X0,X1=-5.4,5.4;GF=2.0;FH=1.38;TOP=GF+4*FH
    box(0,1.2,0,X1-X0,1.6,TOP,wl,0)
    for x in(X0,-1.8,1.8,X1):box(x,.3,0,.28,.3,TOP+.1,trim,.02)
    # หน้าต่างระเบียง 4 ชั้น
    wins=['#ffc06a','#ffd99a','#ff9a50','#bfe0ff','#ffc06a','#9ae0c8','#ffb0a0']
    bays=(-4.5,-2.7,-.9,.9,2.7,4.5)
    for f in range(4):
        z=GF+f*FH
        box(0,.0,z-.07,X1-X0+.4,.95,.14,con,.015)
        for i,x in enumerate(bays):
            lit=r.random()<.55 and not day
            gl=mat(r.choice(wins),'emit',emit=r.choice((.9,1.5,2.4))) if lit else mat('#7fa4bc' if day else '#121a2c','gloss',rough=.12,var=.1)
            cur=r.choice(['#a8604a','#4f7080','#c8b48a','#6a5a80','#5a7a5a']);
            # ประตูกระจก + หน้าต่าง
            for cx,w,h,b in((x-.36,.55,1.05,0),(x+.3,.6,.66,.39)):
                box(cx,.39,z+b+.07,w,.04,h,gl,0)
                for s in(-1,1):box(cx+s*(w/2+.025),.37,z+b+.04,.05,.06,h+.06,fr,.005)
                box(cx,.37,z+b+.07+h,w+.1,.06,.05,fr,.005);box(cx,.37,z+b+.03,w+.1,.08,.04,fr,.005);box(cx,.36,z+b+.07,.025,.03,h,fr,0)
                if r.random()<.7:
                    sd=r.choice((-1,1));ww=w*r.uniform(.25,.55);box(cx+sd*(w-ww)/2,.355,z+b+.07,ww,.008,h,mat(cur,'fabric',var=.2,scale=10,emit=.25 if lit else 0),0)
            # ราว
            tube([(x-.83,-.45,z+.56),(x+.83,-.45,z+.56)],.025,rail);tube([(x-.83,-.45,z+.16),(x+.83,-.45,z+.16)],.012,rail)
            for k in range(12):box(x-.8+k*.145,-.45,z+.06,.018,.018,.5,rail,0)
            box(x-.88,-.0,z+.06,.07,.9,.56,wl,.01)
            q=r.random()
            if q<.62:# ผ้าตาก
                tube([(x-.8,-.3,z+1.08),(x+.8,-.3,z+1.08)],.008,mat('#c8ccd0','metal'))
                for k in range(r.randint(2,4)):
                    cx=x-.55+k*.36+r.uniform(-.04,.04);w=r.uniform(.22,.34);h=r.uniform(.3,.6)
                    cloth(cx,-.34,z+1.07,w,h,mat(r.choice(CL),'fabric',var=.1,scale=9),ph,.11,1.3,i+f*7+k)
            elif q<.8:box(x+r.uniform(-.4,.4),.05,z+.07,.5,.3,.34,mat('#c8ccc8','gloss',rough=.5,var=.2),.03);ring(x,-.12,z+.24,.12,.012,rail)
            if r.random()<.45:plant(x+r.choice((-.6,.55)),-.2,z+.07,.8,i*5+f)
            if r.random()<.35:cloth(x+.5,-.49,z+.57,.36,.42,mat(r.choice(CL),'fabric',var=.15,scale=9),ph,.08,1.5,i*3+f)
        box(X1+.12,.0,z+.06,.07,.9,.56,wl,.01)
    # ดาดฟ้า
    box(0,.2,TOP-.07,X1-X0+.6,1.4,.16,con,.02);box(0,-.4,TOP+.08,X1-X0+.5,.12,.34,wl,.015);box(0,-.4,TOP+.42,X1-X0+.6,.2,.06,trim,.012)
    po=mat('#525c66','metal')
    for x in(-5.0,-2.6,-.2):cyl(x,.2,TOP,.03,1.2,po,seg=8)
    tube([(-5,.2,TOP+1.1),(-.2,.2,TOP+1.1)],.012,po)
    for i in range(7):cloth(-4.55+i*.66,.2,TOP+1.08,r.uniform(.4,.56),r.uniform(.45,.65),mat(CL[(i*3)%8],'fabric',var=.1,scale=8),ph,.12,2,i*2)
    cyl(3.6,.5,TOP+.25,.62,.75,mat('#8a98a0','metal',rough=.45,var=.3),seg=32);ring(3.6,.5,TOP+.62,.63,.02,po,rot=(0,0,0))
    for dx in(-.4,.4):box(3.6+dx,.5,TOP,.08,.5,.25,po)
    tube([(1.6,.2,TOP),(1.6,.2,TOP+.9)],.02,po);[tube([(1.35,.2,TOP+h),(1.85,.2,TOP+h)],.01,po) for h in(.62,.75,.86)]
    tube([(X1-.25,.25,.0),(X1-.25,.25,TOP)],.06,po)
    # ชั้นล่าง: โถงทางเข้าสว่าง
    box(0,-.25,GF-.3,X1-X0+.4,1.5,.24,trim,.02)
    hall=mat('#d8b888','wall',var=.15)
    box(0,.38,0,3.1,.04,1.7,mat('#ffcc80','emit',emit=.35 if day else 1.3),0)
    box(-1.0,.33,.1,.7,.03,1.0,mat('#7a5030','wood',var=.3),.01)
    for i in range(3):
        for j in range(4):box(.6+i*.24,.34,.45+j*.22,.2,.03,.18,mat('#8a6440','wood',var=.4),.008)
    box(-.1,.34,1.15,.5,.02,.36,mat('#2a4a3a','wall'),0);clock(.35,.36,1.45,.14,20,30)
    dk=mat('#2c2a2c','metal',rough=.4)
    for x in(-1.55,-.75,0,.75,1.55):box(x,-.05,0,.07,.08,1.72,dk,.008)
    box(0,-.05,1.66,3.18,.1,.08,dk);box(0,-.05,0,3.18,.1,.09,dk)
    for x in(-.1,.1):box(x,-.11,.68,.025,.03,.36,mat('#c8b068','metal',rough=.25),0)
    lamp(0,-.6,1.55,4 if day else 55,'#ffb45e',(2.6,.3),'AREA',look=(0,-1.8,0))
    box(0,-.95,GF-.22,2.5,.14,.62,mat('#6a2420','wood',var=.25),.025);box(0,-1.03,GF-.17,2.38,.02,.52,mat('#7a2c26','wall',var=.2),0)
    thai('หอ 7',0,-1.07,GF+.1,.38,'#ffe4a0',.1 if day else 1.6)
    for x in(-1.05,1.05):cyl(x,-.95,GF+.42,.07,.1,dk,seg=10);ball(x,-1.04,GF+.4,.045,mat('#ffd9a0','emit',emit=.3 if day else 20))
    for i,(w,d) in enumerate(((3.6,1.5),(3.3,1.2))):box(0,-.5,i*.08,w,d,.08,con,.015)
    # ซ้าย: ม้านั่ง จักรยาน / ขวา: ร้านป้าแมว
    for x in(-4.5,-2.75):
        box(x,.36,.55,1.2,.05,.9,mat('#141a28' if not day else '#7fa4bc','gloss',rough=.15),0);frame(x,.36,.55,1.2,.9,fr,.05,3,1,.06)
    if not day:box(-2.75,.33,.57,1.15,.01,.86,mat('#ffd08a','emit',emit=.45),0)
    frame(-2.75,.3,.55,1.2,.9,fr,.03,5,2,.04)
    bicycle(-4.6,-1.0,'#8a3b32',1);bicycle(-3.5,-1.25,'#2a5a7a',-1);bicycle(-2.5,-.95,'#4a7a4a',1)
    box(3.55,.3,0,3.2,.1,1.65,mat('#5a3c28','wood',var=.3),0)
    box(3.55,.2,.35,2.7,.05,1.0,mat('#ffb868','emit',emit=.2 if day else 1.1),0)
    box(3.3,-.45,0,2.3,.6,.75,mat('#8a5c34','wood',var=.3),.02);box(3.3,-.47,.75,2.4,.7,.05,mat('#b8bec2','metal',rough=.3),.01)
    for x in(2.5,3.0):cyl(x,-.45,.8,.21,.32,mat('#c4c8ca','metal',rough=.3),seg=24,bev=.02);ball(x,-.45,1.15,.04,dk)
    for i in range(4):box(3.55+i*.27,-.5,.8,.2,.3,.22,mat(['#c8782a','#4a8a3a','#a83a24','#e0c060'][i],'gloss',var=.3),.04)
    for i in range(15):
        x=1.9+i*.235;c=mat('#c0453a' if i%2 else '#e8e0cc','fabric',var=.15);box(x,-.72,1.55,.235,.75,.03,c,0,rot=(24,0,0));cyl(x,-1.06,1.39,.115,.02,c,rot=(90,0,0),seg=16)
    lamp(3.3,-1.0,1.3,3 if day else 40,'#ffb050',.08);ball(3.3,-1.0,1.34,.05,mat('#ffc878','emit',emit=1 if day else 30))
    stool(4.9,-1.4,'#c8463a');stool(2.0,-1.5,'#3a78b0');cyl(4.3,-1.35,.62,.32,.04,mat('#b8bec2','metal'),seg=24);cyl(4.3,-1.35,0,.03,.62,po,seg=8)
    # ทางเท้า ถนนเปียก
    box(0,-.8,-.14,30,3.0,.14,mat('#6d6a66','concrete',rough=.45 if day else .22,var=.4,scale=1.2),0)
    for i in range(-20,21):box(i*.7,-.8,.001,.014,3.0,.003,mat('#38373a','concrete',var=0),0)
    box(0,-2.36,-.14,30,.14,.2,con,.02)
    box(0,-8,-.3,34,11,.12,mat('#2e3038','concrete',rough=.55 if day else .09,var=.35,scale=.8),0)
    for i in range(-6,7):box(i*1.9,-4.6,-.179,.9,.1,.004,mat('#c8b060','wall',var=.3),0)
    for i in range(22):cyl(r.uniform(-7,7),r.uniform(-4,-2.6),-.178,r.uniform(.08,.3),.004,mat('#141822','gloss',rough=.02,var=0),seg=18)
    for i in range(90):box(r.uniform(-7,7),r.uniform(-2.2,.0),.002,.07,.04,.004,mat(r.choice(['#6a5a2a','#4a5a2a','#7a4a22']),'fabric',var=0),0,rot=(0,0,r.uniform(0,180)))
    # เสาไฟถนน
    sp=mat('#343a42','metal',var=.2);cyl(5.85,-2.0,0,.07,4.6,sp,seg=14);tube([(5.85,-2.0,4.6),(5.6,-2.0,4.9),(5.05,-2.0,4.95)],.045,sp)
    cyl(4.98,-2.0,4.8,.26,.16,sp,r2=.1,seg=20);ball(4.98,-2.0,4.77,.1,mat('#ffd9a0','emit',emit=.3 if day else 60))
    if not day:lamp(4.95,-2.0,4.55,430,'#ffa040',.1)
    # สายไฟ
    for z,s in((5.6,.25),(5.3,.35)):tube([(-9+i*.9,-1.9,z-s*math.sin(math.pi*i/20)+i*.01) for i in range(21)],.009,mat('#101218','fabric',var=0))
    tree(-6.45,-.6,4.4,1.25,21);tree(6.9,.4,4.2,1.3,22);tree(-7.6,1.5,5.2,1.4,23)
    plant(-1.9,-1.0,0,1.3,31);plant(1.75,-1.1,0,1.3,32)
    for i in range(14):x=r.choice((r.uniform(-7,-5.6),r.uniform(5.3,7.2)));leaves(x,-.3,.22,.4,.3,70,.08,seed=i+50)
    city(y=16,x0=-18,x1=18,base=-2,hmin=5,hmax=9.5,seed=44,lit=0 if day else .25,color='#8c9cb4' if day else '#222a4e')
    if day:
        lamp(8,-10,12,3.4,'#fff0d4',0,'SUN',look=(1,1,1))
    else:
        stars(80,40,7,22,28);ball(-10.5,30,14.6,.7,mat('#e8efff','emit',emit=3.5))
        lamp(-9,-9,9,650,'#7f9ce8',4,'AREA',look=(-2,0,3));lamp(3,-7,7,120,'#8a90d0',3,'AREA',look=(1,0,4))
def buildd(ph=0):build(ph,True)
if __name__=='__main__':
    B=(96,104,280,140)
    run('u_dorm',build,B,8,[('entrance',(0,-.6,1.55)),('street_lamp',(4.98,-2.0,4.77)),('shop_bulb',(3.3,-1.0,1.34)),('sign',(0,-1.07,2.1)),('hall_glass',(0,.4,.9)),('moon',(-10.5,30,14.6))],thr=8,feather=3)
    buildd();shot('u_dorm_d')
    if 'a' in sys.argv:strip2('u_dorm_d',buildd,B,8,thr=8,feather=3)
