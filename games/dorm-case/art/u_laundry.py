from blib import *
def build(ph=0,day=False):
    if day:scene(cam=(.2,-6.6,2.2),look=(.2,1,1.95),lens=30,sky=('#5898d8','#d0e4ee',.85),exposure=-.15)
    else:scene(cam=(.2,-6.6,2.2),look=(.2,1,1.95),lens=30,sky=('#0a1232','#56507e',.75),exposure=.75)
    con=mat('#5b6068','concrete',var=.35,scale=2.2);wal=mat('#7d7468','concrete',var=.3,scale=1.6)
    box(0,2,-.2,16,12,.2,mat('#4b5058','concrete',rough=.35,var=.45,scale=1.4),0)
    for i in range(-5,6):box(i*1.5,2,.001,.025,12,.004,mat('#2c3038','concrete',var=0),0)
    for j in range(-2,6):box(0,j*1.5,.001,16,.025,.004,mat('#2c3038','concrete',var=0),0)
    # กำแพงกันตก ราวเหล็ก เมืองข้างหลัง
    box(0,6,0,16,.25,1.0,wal);box(0,6,1.0,16,.4,.1,mat('#9a9080','concrete'))
    for i in range(-7,8):cyl(i*1.1,6,1.1,.025,.5,mat('#5a6470','metal'),seg=8)
    tube([(-8,6,1.6),(8,6,1.6)],.035,mat('#5a6470','metal'))
    if day:city(y=24,base=-9,hmin=10,hmax=16.5,lit=0,color='#8c9cb4')
    else:city(y=24,base=-9,hmin=10,hmax=16.5,lit=.3,color='#2a3354');stars()
    # เพิงสังกะสี เครื่องซักผ้าหยอดเหรียญ
    st=mat('#6b5a48','wood')
    for x in(-6.2,-1.3):box(x,2.0,0,.12,.12,2.75,st)
    box(-3.75,2.0,2.72,5.2,.1,.12,st)
    for i in range(26):cyl(-6.35+i*.21,3.0,2.95,.085,2.6,mat('#7c8a92' if i%7 else '#7a5a44','metal',rough=.5,var=.4),rot=(94,0,0),seg=10)
    box(-3.75,4.15,0,5.3,.12,2.95,mat('#6f7d78','wall',var=.4,scale=1.2))
    for k in range(4):
        x=-5.65+k*1.22;b=mat('#d5d8d4','gloss',rough=.35,var=.12);box(x,3.45,.06,1.08,.95,1.35,b,.05)
        box(x,2.965,1.16,1.0,.03,.2,mat('#39495a','gloss'),.01);box(x+.28,2.94,1.22,.2,.02,.08,mat('#7dffb0' if k!=2 else '#ffcf5a','emit',emit=5),0)
        for q in(-.3,-.12):cyl(x+q,2.95,1.235,.045,.04,mat('#e8e2d2','metal'),rot=(90,0,0),seg=16)
        ring(x,2.96,.68,.33,.05,mat('#9aa4ac','metal'));cyl(x,2.95,.68-.02,.3,.04,mat('#0d1722','gloss',rough=.05,var=0),rot=(90,0,0))
        if k==2:
            for q in range(5):
                a=q*1.26+ph*2*math.pi;ball(x+math.cos(a)*.15,2.92,.68+math.sin(a)*.15,.09,mat(['#c8553d','#e8e2d2','#4a78a8','#e8c86a','#8a6a9a'][q],'fabric'),(1,.3,1))
        text(str(k+1),x-.42,2.94,1.42-.13,.12,mat('#e8e2d2','emit',emit=.6),rot=(90,0,0))
    box(-3.75,3.0,2.5,1.3,.12,.08,mat('#eaf4ff','emit',emit=.4 if day else 9),.01);lamp(-3.75,2.6,2.4,0 if day else 75,'#cfe6ff',(1.3,.2),'AREA',look=(-3.75,2.4,0))
    # ตะกร้า ผงซักฟอก
    for x,y,c in((-1.7,2.3,'#3f7fa0'),(-4.4,1.9,'#c86a4a')):
        cyl(x,y,.02,.24,.34,mat(c,'gloss',rough=.5),r2=.32,seg=20)
        for q in range(5):ball(x+random.uniform(-.14,.14),y+random.uniform(-.14,.1),.38+random.uniform(0,.08),.13,mat(random.choice(['#e8e2d2','#8fa8c0','#caa0a0']),'fabric'),(1,1,.6))
    # อ่างปูนซักผ้า ก๊อก
    cc=mat('#8c9196','concrete',var=.4);box(4.6,4.3,0,3.4,.9,.5,cc,.02);box(4.6,4.72,.5,3.4,.12,.55,cc,.02);box(4.6,3.9,.5,3.4,.12,.34,cc,.02)
    for x in(2.96,4.6,6.24):box(x,4.3,.5,.12,.9,.34,cc,.02)
    box(3.78,4.3,.52,1.5,.7,.2,mat('#24404e','gloss',rough=.05,var=0),0)
    for x in(3.78,5.4):tube([(x,4.68,1.05),(x,4.68,1.32),(x,4.45,1.36),(x,4.4,1.26)],.03,mat('#c8ccd0','metal',rough=.2));ball(x,4.68,1.38,.05,mat('#a83a30','gloss'))
    box(5.6,3.85,.84,.3,.18,.09,mat('#e8c24a','gloss'),.02);cyl(6.0,3.9,.84,.07,.24,mat('#5fa0d0','gloss'),seg=16)
    # เสาและราวผ้า ผ้าไหวตามลม
    po=mat('#4c5660','metal')
    for x in(-.4,6.6):cyl(x,2.6,0,.045,2.9,po,seg=12)
    for y,z in((2.6,2.85),(3.0,2.8)):tube([(-.4+7*i/14,y,z-.10*math.sin(math.pi*i/14)) for i in range(15)],.012,mat('#b8c0c8','metal'))
    S=[(.55,1.15,1.5,'#dfe3e6'),(1.85,1.05,1.25,'#7fa0bc'),(3.0,.85,.95,'#d9b98a'),(4.15,1.15,1.55,'#e6e2d8'),(5.45,.95,1.1,'#a98aa6')]
    for i,(x,w,h,c) in enumerate(S):
        z=2.83-.10*math.sin(math.pi*(x+.4)/7);cloth(x,2.6,z,w,h,mat(c,'fabric',var=.08,scale=6),ph,.13,2.5+i%3,i*1.7)
        for q in(-.4,.4):box(x+q*w,2.6,z-.05,.03,.05,.1,mat(['#d8553d','#4aa06a','#e8c24a'][i%3],'gloss'),0)
    # โคมเสา แสงโซเดียมเฉียงผ่านผ้า
    cyl(6.9,3.6,0,.05,3.7,po,seg=12);tube([(6.9,3.6,3.7),(6.6,3.5,3.85),(6.1,3.4,3.85)],.035,po);cyl(6.0,3.4,3.7,.22,.14,mat('#2a323a','metal'),r2=.08,seg=20);ball(6.0,3.4,3.68,.08,mat('#ffd9a0','emit',emit=.3 if day else 60));lamp(6.0,3.4,3.55,0 if day else 420,'#ffa850',.08)
    if day:lamp(7,-6,9,3.6,'#fff0d4',0,'SUN',look=(1,3,0));lamp(-3,-3,3.5,50,'#dce8ff',3,'AREA',look=(-3,3,1))
    else:
        lamp(4,-5,5.5,190,'#8fa6e8',3,'AREA',look=(2.6,3,1.6));lamp(-6,-4,5,70,'#5f84d8',2.5,'AREA',look=(-3,3,1));lamp(4.2,4.6,2.6,60,'#ffa850',1.2,'AREA',look=(3,2.4,2))
    cyl(-7.1,4.6,0,.9,2.6,mat('#4d6f86','metal',rough=.45,var=.3),seg=40)
def buildd(ph=0):build(ph,True)
if __name__=='__main__':
    build();shot('u_laundry')
    if 'a' in sys.argv:strip('u_laundry',build,(290,110,300,190),8)
    buildd();shot('u_laundry_d')
    if 'a' in sys.argv:strip2('u_laundry_d',buildd,(290,110,300,190),8,thr=8,feather=4)
