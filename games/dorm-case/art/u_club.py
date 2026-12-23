# ห้องสโมสรนักศึกษา
from blib import *
def flag(x,y,z,w,h,c,c2,ph,seed):
    o=cloth(x,y,z,w,h,mat(c,'fabric',var=.1,scale=8),ph,.16,2.0,seed)
    o2=cloth(x,y-.012,z-h*.4,w*.99,h*.16,mat(c2,'fabric',var=.05),ph,0,2.0,seed)
    # แถบคาดใช้ผิวเดียวกับผืนธง จึงพลิ้วตามกัน
    bpy.data.objects.remove(o2);me=o.data;me.materials.append(mat(c2,'fabric',var=.05))
    for i,p in enumerate(me.polygons):
        if 9<=i//36<15:p.material_index=1
def cup(x,y,z,s,c='#d8b050'):
    g=mat(c,'metal',rough=.18,var=.08);box(x,y,z,.18*s,.16*s,.08*s,mat('#3a2416','wood'),.008);cyl(x,y,z+.08*s,.02*s,.12*s,g,seg=12);cyl(x,y,z+.2*s,.035*s,.18*s,g,r2=.11*s,seg=24);ring(x,y,z+.38*s,.11*s,.012*s,g,rot=(0,0,0))
    for d in(-1,1):ring(x+d*.11*s,y,z+.3*s,.05*s,.011*s,g)
def build(ph=0):
    scene(cam=(0,-5.3,2.2),look=(0,0,1.3),lens=31,sky=('#0b1028','#2a3050',.4),exposure=1.05)
    pl=mat('#8e6f62','wall',var=.2,scale=1.5);wall(1.45,-5,5,0,4.3,pl,holes=[(-4.0,1.2,-2.7,2.8)]);planks(-5,5,-2.4,1.45,('#7a5434','#6b462c','#86603c'))
    box(0,1.42,0,10,.05,.12,mat('#3a2418','wood'))
    city(y=14,x0=-16,x1=0,base=-4,hmin=4,hmax=6.8,seed=31,lit=.45,color='#232e54');frame(-3.35,1.45,1.2,1.3,1.6,mat('#4a2e1e','wood'),.08,2,2,.14)
    lamp(-3.35,2.3,2.6,70,'#7f9ce8',1.0,'AREA',look=(-2.4,-.5,.5))
    for i in range(4):cloth(-3.85+i*.12,1.34,2.95,.16,1.85,mat('#7a2f2a','fabric',var=.15),.05,.02,2,i)
    # ป้ายผ้า
    box(0,1.4,2.72,2.9,.03,.46,mat('#8a2a2a','fabric',var=.2,scale=8),.008);thai('สโมสรนักศึกษา',0,1.36,2.95,.26,'#f2e2b0',.25)
    # ธงบนเสา
    pole=mat('#c8a860','metal',rough=.3)
    for x,c,c2,sd in((-2.0,'#2a5a8a','#e8d070',1.0),(2.05,'#3a7a52','#e8e4d8',3.4)):
        tube([(x-.42,1.22,2.62),(x+.42,1.22,2.62)],.022,pole);ball(x-.42,1.22,2.62,.04,pole);ball(x+.42,1.22,2.62,.04,pole)
        flag(x,1.2,2.6,.72,1.25,c,c2,ph,sd)
    # กระดานคอร์ก
    fr=mat('#5a3a22','wood',var=.3);box(0,1.42,1.22,2.5,.05,1.3,fr,.012);box(0,1.38,1.29,2.36,.02,1.16,mat('#a87c4c','concrete',var=.45,scale=18),0)
    r=random.Random(5);pts=[]
    for i,(x,z,w,h) in enumerate(((-.9,1.9,.42,.46),(-.4,2.0,.4,.36),(.1,1.88,.36,.5),(.6,2.02,.44,.34),(.98,1.75,.26,.4),(-.85,1.4,.36,.36),(-.35,1.42,.46,.44),(.3,1.38,.3,.36),(.7,1.45,.34,.4))):
        paper(x,1.36,z,w,h,r.choice(['#e8e4d8','#e8d890','#c9dcc8','#e8c0b8','#d0dce6']),4,r.uniform(-7,7),i,r.choice(['#b83a2e','#2a5a9a','#3a7a4a','#d8a830']))
    for i in range(12):
        x=-1.3+i*.235;z=2.6-.05*math.sin(math.pi*i/11);me=bpy.data.meshes.new('tri');me.from_pydata([(x-.09,1.33,z),(x+.09,1.33,z),(x,1.33,z-.18)],[],[(0,1,2)]);me.materials.append(mat(['#c8553d','#e8c24a','#4a8ab0','#5a9a6a'][i%4],'fabric'));bpy.context.collection.objects.link(bpy.data.objects.new('tri',me))
    # ชั้นถ้วยรางวัล
    sh=mat('#5a3a22','wood',var=.3)
    for z in(1.55,2.15):
        box(3.22,1.3,z,1.4,.3,.05,sh)
        for x in(2.65,3.8):box(x,1.36,z-.14,.04,.16,.14,sh)
    cup(2.75,1.28,2.2,1.25);cup(3.18,1.28,2.2,.95,'#c8ccd0');cup(3.62,1.28,2.2,1.1,'#c8824a');cup(2.95,1.28,1.6,.8,'#c8ccd0');cup(3.45,1.28,1.6,1.05)
    for x,c in((2.68,'#3a5a7a'),(3.75,'#7a2a2a')):box(x,1.33,1.6,.26,.05,.32,mat('#c8a860','metal'),.008);box(x,1.3,1.64,.2,.01,.24,mat(c,'wall'),0)
    lamp(3.2,.7,2.95,18,'#ffd08a',.2)
    # กล่องกองสูง
    cb=('#a8825a','#96744e','#b08c60')
    for i,(x,y,z,w,d,h,a) in enumerate(((3.05,.85,0,.85,.6,.55,4),(3.9,.7,0,.7,.55,.45,-8),(3.0,.88,.55,.7,.5,.42,-5),(3.9,.72,.45,.55,.45,.36,12),(3.15,.86,.97,.45,.4,.3,9),(-3.65,.75,0,.8,.6,.5,-6),(-3.55,.78,.5,.6,.5,.36,10))):
        box(x,y,z,w,d,h,mat(cb[i%3],'wood',rough=.95,var=.2),.012,rot=(0,0,a));box(x,y,z+h,w*.16,d*1.01,.006,mat('#c8b48a','gloss',rough=.4),0,rot=(0,0,a))
        box(x-.05,y-d/2-.04-.02*(i%2),z+h*.4,.22,.005,.13,mat('#e6dfc8','wall',var=.1),0,rot=(0,0,a))
    for i in range(3):cyl(-3.2+i*.1,.55,0,.04,1.1+i*.12,mat(['#e8e2d0','#c8d0d8','#d8c090'][i],'wall',var=.1),seg=12)
    # โต๊ะประชุม
    top=mat('#5e3a22','wood',var=.3,rough=.22)
    box(0,-.3,.72,3.5,1.35,.09,top,.035);box(0,-.3,.64,3.1,1.0,.08,mat('#3a2416','wood'))
    for x in(-1.2,1.2):box(x,-.3,0,.16,.7,.66,mat('#3a2416','wood'),.02);box(x,-.3,0,.34,.9,.07,mat('#3a2416','wood'),.015)
    wh=['#e6e2d6','#efeadc','#cfd8e0','#e8d9a8']
    for i,(x,y) in enumerate(((-1.35,-.5),(-.65,0),(.1,-.65),(.75,-.05),(1.3,-.55))):box(x,y,.812+i*.001,.3,.4,.006,mat(wh[i%4],'wall',var=.08),0,rot=(0,0,random.uniform(-30,30)))
    pile(-1.3,.05,.81,6,.34,.26,.028,wh,7,.02,7);pile(1.35,.05,.81,3,.3,.24,.045,None,8)
    box(.3,-.15,.81,.46,.32,.022,mat('#8a9298','metal'),.008);box(.3,.02,.83,.46,.022,.3,mat('#2c333c','metal'),.008,rot=(-14,0,0))
    cyl(-.4,-.45,.81,.09,.16,mat('#5a8ab0','glass'),seg=16);cyl(-.95,-.6,.81,.05,.11,mat('#e8e2d2','gloss'),seg=14);mug(.85,-.6,.81,'#c8553d',.055);mug(-.15,.1,.81,'#3f8a6a',.05)
    cyl(.65,-.45,.81,.17,.025,mat('#d8d4c8','gloss'),seg=28)
    for i in range(14):a=random.uniform(0,6.28);ball(.65+math.cos(a)*random.random()*.12,-.45+math.sin(a)*random.random()*.12,.85,.035,mat('#d8a050','concrete',var=.3),(1,1,.6))
    for x,y,c,a in((-1.0,-1.25,'#3a5a6a',8),(.15,-1.3,'#6a3a34',-10),(1.2,-1.15,'#3a5a6a',-20),(-2.15,-.35,'#6a3a34',80)):
        s=mat(c,'fabric',var=.2,scale=9);st=mat('#8a9096','metal',rough=.35);ca,sa=math.cos(math.radians(a)),math.sin(math.radians(a))
        P=lambda u,v,z:(x+u*ca-v*sa,y+u*sa+v*ca,z)
        box(x,y,.45,.46,.42,.07,s,.025,rot=(0,0,a));box(*P(0,-.22,.7),.44,.06,.3,s,.04,rot=(0,0,a))
        for u in(-.19,.19):tube([P(u,-.23,0),P(u,-.22,.85)],.018,st);tube([P(u,.19,0),P(u,.18,.47)],.018,st)
    plant(2.25,-.4,0,1.5,9);box(-2.7,-.2,0,.5,.34,.28,mat('#2a3a5a','fabric',var=.3),.11)
    clock(-1.45,1.42,3.05,.2,19,35)
    # โคมห้อยเหนือโต๊ะ
    for x in(-.75,.75):tube([(x,-.3,4.2),(x,-.3,2.23)],.008,mat('#15161a','fabric'))
    box(0,-.3,2.18,1.9,.34,.12,mat('#24483a','metal',rough=.35,var=.15),.04);box(0,-.3,2.165,1.75,.24,.015,mat('#ffd9a0','emit',emit=7),0);lamp(0,-.3,2.12,55,'#ffb45e',(1.75,.24),'AREA',look=(0,-.3,0));lamp(0,-.3,2.43,8,'#ffb45e',.2)
    lamp(3.8,-2.2,2.8,35,'#6f8ae0',1.5,'AREA',look=(2,.5,.6));lamp(-3.8,-2,2.8,30,'#6f8ae0',1.5,'AREA',look=(-2,.5,.6))
if __name__=='__main__':run('u_club',build,(98,62,108,144),8,[('table_lamp',(0,-.3,2.17)),('trophy',(3.2,.7,2.95)),('window',(-3.35,1.45,2.0))],thr=6,feather=4)
