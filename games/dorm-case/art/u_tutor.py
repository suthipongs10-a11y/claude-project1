# ห้องติวใต้หลังคาของพี่กฤต
from blib import *
def board(d,w,h):
    d.rectangle((0,0,w,h),fill='#e4e6e2')
    f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',40);k='#1f3a78';r='#b03a30';g='#2f6a48'
    d.text((28,14),'y = ax² + bx + c',font=f,fill=k);d.text((28,76),'f(x) = 2x + 3',font=f,fill=k)
    d.text((28,142),'mean = sum / n',font=f,fill=g);d.text((28,206),'P(A|B) = 0.35',font=f,fill=k);d.rectangle((18,200,330,264),outline=r,width=5)
    ox,oy=470,300;d.line((ox,40,ox,oy+20),fill='#222a38',width=5);d.line((ox-20,oy,ox+290,oy),fill='#222a38',width=5)
    d.line([(ox+i,oy-int(230*math.exp(-((i-140)/62)**2))-4) for i in range(0,280,4)],fill=r,width=7)
    d.line([(ox+i,oy-30-i*.6) for i in range(0,260,10)],fill=g,width=4)
    for i in range(1,6):d.line((ox+i*48,oy-8,ox+i*48,oy+8),fill='#222a38',width=4)
    for i in range(5):d.line((28,300+i*14,28+random.randint(160,380),300+i*14),fill='#8a94a8',width=4)
def chair(x,y,a,c='#3f4a5c'):# เก้าอี้เลคเชอร์พับได้
    ca,sa=math.cos(math.radians(a)),math.sin(math.radians(a))
    P=lambda u,v,z:(x+u*ca-v*sa,y+u*sa+v*ca,z);m=mat('#8b9298','metal',rough=.35,var=.15);s=mat(c,'gloss',rough=.5,var=.2)
    box(x,y,.45,.42,.4,.05,s,.02,rot=(0,0,a));box(*P(0,.2,.72),.42,.045,.26,s,.04,rot=(0,0,a))
    for u in(-.19,.19):tube([P(u,-.24,.02),P(u,.2,.62),P(u,.21,.92)],.016,m);tube([P(u,.26,.02),P(u,-.14,.46)],.016,m)
    tube([P(.2,.18,.62),P(.32,.0,.7)],.016,m);box(*P(.27,-.16,.7),.3,.34,.028,mat('#c7a46a','wood',var=.25),.012,rot=(0,0,a))
def fan(x,y,z,ph,face=0):
    m=mat('#c9ccc8','gloss',rough=.4,var=.1);dk=mat('#4a5a66','metal',rough=.45,var=.2)
    cyl(x,y,0,.24,.05,dk,seg=28,bev=.01);cyl(x,y,.05,.028,z-.1,mat('#aab0b6','metal',rough=.3),seg=12);cyl(x,y+.1,z,.11,.2,m,rot=(90,0,0),seg=24)
    for k in range(3):
        a=ph*2*math.pi/3+k*2*math.pi/3
        v=[(x,y-.03,z)]+[(x+math.cos(a+t)*r,y-.03-.02*t,z+math.sin(a+t)*r) for t,r in((-.18,.2),(-.05,.33),(.3,.35),(.62,.3),(.75,.17))]
        me=bpy.data.meshes.new('bl');me.from_pydata(v,[],[tuple(range(len(v)))]);me.materials.append(mat('#6fb0c4','gloss',rough=.25,var=0));o=bpy.data.objects.new('bl',me);bpy.context.collection.objects.link(o)
    cyl(x,y-.06,z,.07,.05,m,rot=(90,0,0),seg=20)
    g=mat('#d6dade','metal',rough=.3,var=0)
    for R in(.4,.28):ring(x,y-.1,z,R,.007,g)
    ring(x,y-.01,z,.41,.014,g)
    for i in range(16):
        a=i*math.pi/8;tube([(x+math.cos(a)*.07,y-.11,z+math.sin(a)*.07),(x+math.cos(a)*.4,y-.09,z+math.sin(a)*.4),(x+math.cos(a)*.41,y,z+math.sin(a)*.41)],.004,g)
def build(ph=0):
    scene(cam=(0,-5.4,1.95),look=(0,0,1.33),lens=33,sky=('#0b1028','#2a3050',.4),exposure=.45)
    pl=mat('#8a7f70','wall',var=.22,scale=1.5)
    # ผนังหน้าจั่ว มีหน้าต่างกลม
    wall(1.4,-5,5,0,4.4,pl);planks(-5,5,-2.4,1.4,('#6b4a32','#5c3f2a','#75523a'))
    wx,wz=2.55,2.3
    cyl(wx,1.37,wz,.5,.02,mat('#2c3f72','emit',emit=.9),rot=(90,0,0),seg=40);ball(wx+.16,1.35,wz+.17,.09,mat('#e8efff','emit',emit=5),(1,.2,1))
    for i in range(9):box(wx-.4+i*.1,1.345,wz-.46,.085,.01,.12+random.random()*.2,mat('#10172c','wall',var=0),0)
    for i in range(14):box(wx-.34+random.random()*.66,1.335,wz-.42+random.random()*.18,.025,.005,.03,mat('#ffc573','emit',emit=3),0)
    wd=mat('#4a3020','wood',var=.35)
    ring(wx,1.34,wz,.52,.055,wd);box(wx,1.33,wz-.5,.045,.05,1.0,wd);box(wx,1.33,wz-.022,1.0,.05,.045,wd);lamp(wx,1.0,wz,18,'#8aa8f0',.3)
    # จันทันหลังคา
    for s in(-1,1):
        tube([(s*4.9,1.25,1.75),(0,1.25,3.95)],.11,wd);tube([(s*4.9,.2,1.95),(0,.2,4.15)],.09,wd)
        v=[(s*5.2,1.38,1.75),(0,1.38,4.05),(0,1.38,5),(s*5.2,1.38,5)];me=bpy.data.meshes.new('r');me.from_pydata(v,[],[(0,1,2,3)]);me.materials.append(mat('#3c2d22','wood',var=.4));bpy.context.collection.objects.link(bpy.data.objects.new('r',me))
    box(0,1.28,3.55,2.2,.12,.14,wd);box(0,1.28,3.66,.14,.12,.45,wd)
    for x in(-4.15,4.15):box(x,1.3,0,.16,.16,2.1,wd)
    # ไฟราว
    for seg_,(x0,z0,x1,z1) in enumerate(((-4.3,2.65,-.2,2.95),(-.2,2.95,4.3,2.55))):
        pts=[(x0+(x1-x0)*i/20,1.0,z0+(z1-z0)*i/20-.28*math.sin(math.pi*i/20)) for i in range(21)];tube(pts,.008,mat('#1c1c1e','fabric',var=0))
        for i in range(1,20,2):
            p=pts[i];cyl(p[0],p[1],p[2]-.05,.018,.05,mat('#2a2a2a','metal'),seg=8);ball(p[0],p[1],p[2]-.085,.038,mat(['#ffc060','#ffd890','#ff9a50'][i%3],'emit',emit=14))
        for i in(4,10,16):lamp(pts[i][0],.85,pts[i][2]-.12,9,'#ffb45e',.1)
    # ไวท์บอร์ด
    random.seed(4)
    al=mat('#aeb4ba','metal',rough=.35,var=.1)
    box(-.55,1.3,1.02,2.62,.07,1.62,al,.015);art('wb',800,440,board,-.55,1.258,1.83,2.5,1.5,rough=.35)
    box(-.55,1.22,.99,2.4,.12,.035,al)
    for i,c in enumerate(('#24408a','#a83028','#1f6a44','#222428')):cyl(-1.2+i*.2,1.2,1.045,.018,.15,mat(c,'gloss'),rot=(0,90,0),seg=10)
    box(.2,1.2,1.02,.22,.09,.07,mat('#3a3f48','fabric'),.02)
    for x in(-1.7,.6):tube([(x,1.3,0),(x,1.3,1.05)],.025,al);tube([(x,.95,.02),(x,1.38,.02)],.025,al)
    lamp(-.55,.3,3.0,42,'#ffd9a8',.9,'AREA',look=(-.55,1.3,1.6))
    # ชีทถ่ายเอกสารเป็นตั้ง
    wh=['#e6e2d6','#d8d6cc','#efeadc','#cfd6dc','#e8d9a8','#c9d8c4']
    for x,y,n,sd in((-3.35,.85,30,1),(-2.82,.75,19,2),(-3.1,.25,11,3),(-3.75,.4,23,4),(3.55,.3,9,8),(.95,1.0,14,9)):pile(x,y,0,n,.36,.28,.03,wh,sd,.025,9)
    for i in range(16):box(random.uniform(-3,3),random.uniform(-1.5,.3),.002+i*.0004,.21,.3,.003,mat(random.choice(wh),'wall',var=.08),0,rot=(0,0,random.uniform(0,180)))
    # โต๊ะเตี้ยติว
    top=mat('#8a5f38','wood',var=.3)
    box(-2.45,-.1,.62,1.3,.66,.05,top,.015)
    for x in(-3.0,-1.9):
        for y in(-.35,.15):box(x,y,0,.06,.06,.62,mat('#33383e','metal'))
    pile(-2.85,-.05,.67,7,.3,.23,.028,wh,11,.02,6);pile(-2.45,0,.67,3,.26,.2,.04,None,12)
    box(-2.05,-.2,.671,.23,.31,.006,mat('#efeadc','wall',var=.08),0,rot=(0,0,12));tube([(-2.14,-.3,.69),(-1.96,-.2,.69)],.009,mat('#2a4a9a','gloss'))
    mug(-1.95,.12,.67,'#c8553d',.055);box(-2.55,-.3,.67,.1,.16,.03,mat('#2c333c','gloss'),.008,rot=(0,0,-20))
    # ตู้ข้าง หนังสือ กาน้ำ
    for z in(.0,.45,.9):box(3.45,1.15,z,1.1,.4,.04,top)
    for x in(2.9,4.0):box(x,1.15,0,.05,.4,.95,top)
    books(2.95,3.95,1.13,.04,.36,.25,21);books(2.95,3.95,1.13,.49,.34,.25,22)
    cyl(3.2,1.12,.94,.12,.24,mat('#c9ccce','metal',rough=.25),r2=.09,seg=24);ball(3.2,1.12,1.2,.03,mat('#22242a','gloss'))
    for i in range(4):cyl(3.55+i*.12,1.12,.94+0,.045,.1,mat(wh[i],'gloss'),seg=14)
    chair(-.95,-.35,8);chair(.2,-.75,-6,'#5a3f48');chair(1.35,-.2,-22);chair(-.05,.35,4,'#46584a')
    paper(-2.45,1.37,1.7,.5,.7,'#e8d9a8',9,-3,31,'#a83a30');paper(-3.05,1.37,1.45,.4,.5,'#d8dce0',6,4,32,'#3a6a9a');paper(1.25,1.37,1.9,.34,.44,'#e6e2d6',5,5,33,'#3a7a4a')
    clock(1.35,1.36,2.6,.2,19,20)
    for x,z,c in((-2.3,2.35,'#e8c24a'),(1.2,1.45,'#7fc8a0'),(1.45,1.3,'#e89a8a')):box(x,1.38,z,.14,.006,.14,mat(c,'wall',var=.05),0)
    fan(2.25,-.15,1.3,ph)
    lamp(-4,-2,2.6,45,'#6a80d0',1.5,'AREA',look=(-1.5,.5,.6));lamp(3.6,-1.8,2.8,40,'#7f9ce8',1,'AREA',look=(2,0,.8))
if __name__=='__main__':run('u_tutor',build,(520,138,110,116),6,[('string_mid',(-.2,1,2.9)),('window',(2.55,1.35,2.3)),('board_light',(-.55,.3,3.0))],thr=6,feather=6)
