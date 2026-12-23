# ห้องเก็บรถเข็นหลังลิฟต์ขนของ
from blib import *
def bin_(x,y,z,w,d,h,c,seed=0):# ถังผ้าใบปากกว้าง
    m=mat(c,'fabric',var=.3,scale=4);bw,bd=w*.82,d*.82
    v=[(x-bw/2,y-bd/2,z),(x+bw/2,y-bd/2,z),(x+bw/2,y+bd/2,z),(x-bw/2,y+bd/2,z),(x-w/2,y-d/2,z+h),(x+w/2,y-d/2,z+h),(x+w/2,y+d/2,z+h),(x-w/2,y+d/2,z+h)]
    me=bpy.data.meshes.new('bin');me.from_pydata(v,[],[(0,3,2,1),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]);me.materials.append(m);o=bpy.data.objects.new('bin',me);bpy.context.collection.objects.link(o)
    s=mat('#aab0b6','metal',rough=.35,var=.3);tube([v[4],v[5],v[6],v[7]],.028,s,True)
    for a,b in((0,4),(1,5),(2,6),(3,7)):tube([v[a],v[b]],.022,s)
    for i in(0,1,2,3):
        ex,ey,ez=v[i];box(ex,ey,z-.07,.06,.06,.07,s);cyl(ex,ey,z-.11,.075,.05,mat('#14161a','fabric',var=0),rot=(90,0,0),seg=16);cyl(ex,ey,z-.11,.028,.06,s,rot=(90,0,0),seg=12)
    r=random.Random(seed)
    for i in range(22):ball(x+r.uniform(-.38,.38)*w,y+r.uniform(-.3,.3)*d,z+h-.06+r.uniform(-.02,.06),r.uniform(.09,.16),mat(r.choice(['#d9d5ca','#8fa8c0','#c49a8a','#e8e2d2','#56687e']),'fabric',var=.15,scale=12),(1.3,1,.55))
def jug(x,y,z,c,h=.34):
    box(x,y,z,.2,.16,h*.72,mat(c,'gloss',rough=.35,var=.15),.045);cyl(x-.04,y,z+h*.72,.03,h*.14,mat('#e8e2d2','gloss'),seg=12);ring(x+.04,y,z+h*.76,.045,.016,mat(c,'gloss'))
    box(x,y-.085,z+h*.2,.14,.004,h*.28,mat('#ddd6c2','wall',var=.1),0)
def build(ph=0):
    scene(cam=(0,-5.6,2.0),look=(0,0,1.35),lens=33,sky=('#0b1028','#232a48',.35),exposure=.75)
    wl=mat('#77786f','concrete',var=.38,scale=1.3);low=mat('#4f6660','wall',var=.4,scale=1.7)
    wall(1.4,-5,5,1.25,4.2,wl,holes=[(-3.55,2.75,-2.65,3.2)]);wall(1.38,-5,5,0,1.25,low)
    box(0,1.37,1.25,10,.03,.05,mat('#3a3f3c','wall',var=.3),0)
    box(0,-.6,-.1,10,4.4,.1,mat('#5d5b56','concrete',rough=.5,var=.45,scale=1.5),0)
    for i in range(160):box(random.uniform(-4,4),random.uniform(-2,1.3),0,random.uniform(.01,.05),random.uniform(.008,.03),.006,mat(random.choice(['#8a857a','#35322c','#b0a890']),'concrete',var=0),0)
    # ช่องระบายลม แสงจันทร์
    frame(-3.1,1.42,2.75,.9,.45,mat('#41474d','metal'),cols=6,rows=1);box(-3.1,2.4,2.4,2,.05,1.2,mat('#30436e','emit',emit=1.2),0);lamp(-3.1,1.9,3.1,45,'#7f9ce8',.3)
    lamp(-3.6,-1.6,3.3,55,'#6d88d8',1.4,'AREA',look=(-1,1,.8))
    lamp(3.9,-1.8,2.6,60,'#8fa6e8',1.2,'AREA',look=(2.2,1,.9));lamp(1.9,-.3,3.2,22,'#d8c8a0',.6,'AREA',look=(2.4,1.3,1))
    # ประตูลิฟต์เหล็ก
    fr=mat('#3d434a','metal',rough=.45,var=.3);st=mat('#a6adb2','metal',rough=.45,var=.2,scale=1.2);x0=.55
    box(x0,1.33,0,2.08,.1,2.72,fr,.02)
    for s in(-1,1):
        box(x0+s*.455,1.27,.04,.89,.05,2.44,st,.01);box(x0+s*.455,1.235,.1,.74,.02,.035,fr,0);box(x0+s*.455,1.235,.75,.74,.015,.02,fr,0)
        for k in range(3):box(x0+s*.455+random.uniform(-.25,.25),1.243,.35+random.random()*.5,random.uniform(.1,.3),.004,.006,mat('#c8ccd0','metal',rough=.2,var=0),0,rot=(0,random.uniform(-25,25),0))
    box(x0,1.25,.04,.014,.04,2.44,mat('#111316','wall',var=0),0);box(x0,1.2,.0,1.95,.2,.04,mat('#b4b8bc','metal',rough=.4,var=.3))
    box(x0,1.26,2.82,.62,.08,.26,fr,.02);text('5',x0-.1,1.21,2.87,.2,mat('#ff8a3c','emit',emit=5));text('▼',x0+.13,1.21,2.875,.17,mat('#ff8a3c','emit',emit=3))
    box(x0+1.27,1.34,1.0,.2,.06,.42,st,.02)
    for k,z in enumerate((1.31,1.13)):cyl(x0+1.27,1.3,z,.047,.04,mat('#ffcf7a' if k else '#d8d8d0','emit',emit=2.5 if k else .2),rot=(90,0,0),seg=16)
    # ลายเหลืองดำหน้าลิฟต์
    for i in range(14):box(x0-.98+i*.15,.95,.0,.09,.16,.008,mat('#c9a234' if i%2==0 else '#23211c','wall',var=.3),0,rot=(0,0,-30))
    # ชั้นเหล็กฉาก
    up=mat('#4a5866','metal',rough=.5,var=.35);bd=mat('#6b5638','wood',var=.35)
    for x in(-3.75,-1.45):
        for y in(.75,1.28):box(x,y,0,.06,.06,2.5,up)
    for z in(.18,.8,1.42,2.04):box(-2.6,1.02,z,2.36,.6,.05,bd);box(-2.6,.71,z,2.36,.025,.06,up)
    r=random.Random(9)
    for z in(.85,1.47):
        x=-3.6
        while x<-1.6:
            k=r.random()
            if k<.45:jug(x+.1,.95,z,r.choice(['#3f6f9e','#d6d2c6','#4f8a62','#c87a3a']),r.uniform(.3,.42));x+=.25
            elif k<.68:
                for i in range(r.randint(3,6)):cyl(x+.2,.95,z+i*.055,.17,.052,mat(r.choice(['#d9d5ca','#b9c6d2','#d8c8a8']),'fabric',var=.1),seg=20,bev=.015)
                x+=.42
            elif k<.85:
                cyl(x+.09,.95,z,.075,.2,mat('#8a9298','metal',var=.3),seg=18);cyl(x+.09,.95,z+.2,.08,.02,mat('#a83a30','gloss'),seg=18);x+=.2
            else:box(x+.19,.98,z,.34,.4,r.uniform(.22,.4),mat('#9c7a50','wood',rough=.9,var=.2),.008);box(x+.19,.775,z+.08,.14,.004,.07,mat('#e6dfc8','wall',var=0),0);x+=.4
    for x,w,h in((-3.4,.55,.45),(-2.75,.6,.36),(-2.05,.5,.5)):box(x,.98,.23,w,.45,h,mat('#8f6f48','wood',rough=.9,var=.3),.012);box(x,.75,.23+h*.55,w*.4,.004,.06,mat('#d8cfb4','wall',var=0),0)
    for x,c in((-3.3,'#5a7a5a'),(-2.55,'#a8543c'),(-1.95,'#56607a')):box(x,.98,2.09,.55,.45,.24,mat(c,'gloss',rough=.5,var=.3),.04);box(x,.98,2.32,.59,.49,.04,mat('#20242a','gloss'),.01)
    # รถเข็นผ้าใบ
    bin_(2.45,.5,.2,1.1,.7,.8,'#5b6d86',1);bin_(2.75,-.6,.2,.95,.66,.62,'#8a7a5e',2)
    # รถลากแบน กล่อง
    box(-1.5,-.35,.16,1.15,.62,.07,mat('#3a4046','metal',var=.3))
    for x in(-1.98,-1.02):
        for y in(-.6,-.1):cyl(x,y,.08,.08,.06,mat('#15171a','fabric',var=0),rot=(90,0,0),seg=16)
    tube([(-.95,-.62,.2),(-.86,-.62,1.0),(-.86,-.08,1.0),(-.95,-.08,.2)],.022,mat('#9aa2aa','metal'))
    box(-1.7,-.35,.23,.55,.45,.36,mat('#9c7a50','wood',rough=.9,var=.25),.01,rot=(0,0,8));box(-1.62,-.33,.59,.4,.36,.26,mat('#a8865a','wood',rough=.9,var=.2),.01,rot=(0,0,-12))
    # ม็อบ ไม้กวาด ถังน้ำ
    wd=mat('#9a7448','wood',var=.3)
    for bx_,tx_,kind in((1.93,1.86,0),(2.18,2.1,1),(2.0,2.32,2)):
        yy=1.05+kind*.04;tube([(bx_,yy,.18),(tx_,1.35,1.85)],.02,wd)
        if kind==1:box(bx_,yy,.02,.34,.1,.09,mat('#a8453a','gloss',rough=.6));box(bx_,yy,.0,.3,.08,.04,mat('#b89a50','fabric',var=.4,scale=20))
        else:
            for i in range(46):a=random.uniform(0,6.28);tube([(bx_,yy,.2),(bx_+math.cos(a)*.1,yy+math.sin(a)*.07,.1),(bx_+math.cos(a)*random.uniform(.14,.22),yy+math.sin(a)*.12-.03,.01)],.009,mat('#b8b2a0' if kind==0 else '#7f94a8','fabric',var=.2))
    cyl(1.6,.5,0,.17,.34,mat('#d0a22e','gloss',rough=.45,var=.2),r2=.22,seg=24);ring(1.6,.5,.34,.22,.016,mat('#d0a22e','gloss'),rot=(0,0,0));cyl(1.6,.5,.31,.2,.006,mat('#34505a','gloss',rough=.05,var=0),seg=24);ring(1.6,.5,.34,.23,.008,mat('#9aa2aa','metal'),rot=(60,0,0))
    # ท่อ ตู้ไฟ ป้าย สายไฟ
    pm=mat('#6e5c48','metal',rough=.55,var=.45,scale=5)
    for x in(2.95,3.12):tube([(x,1.34,0),(x,1.34,3.3),(x+1.9,1.34,3.3)],.055,pm)
    for z in(.5,1.7,2.8):box(3.035,1.34,z,.3,.06,.05,mat('#2e3338','metal'))
    tube([(-4.6,1.33,3.45),(-1,1.33,3.45),(-.6,1.33,3.3),(.55,1.33,3.3),(.55,1.33,3.1)],.025,mat('#22262b','metal'))
    box(2.3,1.33,1.7,.6,.1,.75,mat('#8a9094','metal',rough=.5,var=.3),.015);box(2.3,1.275,1.76,.5,.01,.63,mat('#767d82','metal',var=.3),0);ball(2.48,1.26,2.05,.025,mat('#23262a','metal'))
    paper(2.3,1.265,2.1,.24,.2,'#e2c23c',2)
    paper(-.82,1.37,1.62,.34,.46,'#e8e2d0',7,-3,3,'#a83a30');paper(-.84,1.37,1.14,.26,.2,'#cfd8e0',3,6,4)
    # กุญแจ/ไม้แขวน บนผนัง
    box(3.75,1.35,2.2,1.0,.06,.09,wd)
    for i,x in enumerate((3.4,3.62,3.95)):
        ball(x,1.3,2.24,.025,pm);cloth(x,1.27,2.2,.24,.7,mat(['#4a5a72','#7a7468','#5a6a52'][i],'fabric',var=.15),.1,.02,2,i*2)
    # หลอดไส้แกว่ง
    sw=math.sin(ph*2*math.pi)*.16
    hanging(-.35,.0,4.0,1.22,95,'#ffac52',sw,None,.07,35)
    box(-.35,0,3.75,4,.14,.14,mat('#2f2a26','wood',var=.3))
if __name__=='__main__':run('u_store',build,(170,0,300,200),8,[('bulb',(-.35,0,2.7)),('vent',(-3.1,1.4,2.97)),('lift_indicator',(.55,1.2,2.95))],thr=6,feather=26)
