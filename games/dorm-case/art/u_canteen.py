# ร้านข้าวต้มป้าแมวใต้หอ
from blib import *
def pot(x,y,z,r,h,ph,seed):
    m=mat('#c4c8ca','metal',rough=.3,var=.15,scale=4);cyl(x,y,z,r,h,m,seg=40,bev=.015);ring(x,y,z+h,r,.015,m,rot=(0,0,0))
    for s in(-1,1):ring(x+s*(r+.03),y,z+h*.78,.055,.014,m,rot=(0,0,0))
    a=2*math.pi*ph;j=.018*max(0,math.sin(a*2+seed))
    cyl(x,y,z+h+j,r*1.02,.05,m,r2=r*.55,seg=40);ball(x,y,z+h+.065+j,.045,mat('#22242a','gloss'))
def steam(x,y,z,ph,seed,n=14,H=.85):
    r=random.Random(seed)
    for i in range(n):
        t=(ph+i/n)%1;sx=x+math.sin(t*5+seed+i%3)*.1*t+r.uniform(-.04,.04);rad=.05+.13*t
        d=.55*math.sin(math.pi*min(1,t*1.15))*(1-t*.5)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=rad,location=(sx,y,z+t*H));o=bpy.context.object;o.scale=(1,.8,1.3)
        m=bpy.data.materials.new('st');m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();v=nt.nodes.new('ShaderNodeVolumePrincipled');v.inputs['Density'].default_value=max(.01,d*4.5);v.inputs['Color'].default_value=(.95,.95,.95,1);v.inputs['Emission Color'].default_value=(.9,.82,.72,1);v.inputs['Emission Strength'].default_value=d*.35;q=nt.nodes.new('ShaderNodeOutputMaterial');nt.links.new(v.outputs[0],q.inputs['Volume']);o.data.materials.append(m)
def build(ph=0,day=False):
    if day:scene(cam=(0,-6.2,2.15),look=(0,0,1.45),lens=32,sky=('#5f9fd8','#cfe4ee',.9),exposure=-.15)
    else:scene(cam=(0,-6.2,2.15),look=(0,0,1.45),lens=32,sky=('#0a1232','#4a4a7a',.7),exposure=.55)
    con=mat('#8a8478','concrete',var=.35,scale=1.5);pl=mat('#8f9a8c','wall',var=.3,scale=1.6)
    tiles(-6,6,-3,2.2,.6,('#77736a','#6e6a62','#807c72'),'#3a3834',rough=.25 if not day else .6)
    # ผนังหลังครัว เปิดด้านขวาเห็นลานหน้าหอ
    wall(2.0,-6,1.75,0,3.3,pl);box(-2.1,1.96,0,7.7,.04,1.1,mat('#a8b4b0','tile',var=.2),0)
    for i in range(-20,6):box(-.1+i*.3,1.935,0,.008,.004,1.1,mat('#6a726e','concrete',var=0),0)
    for z in(.37,.74,1.1):box(-2.1,1.935,z,7.7,.004,.008,mat('#6a726e','concrete',var=0),0)
    # ใต้ถุน: เสาคานคอนกรีต
    box(0,1.3,3.2,13,1.9,.6,con,.02);
    for x in(-4.35,1.85):box(x,.8,0,.34,.34,3.2,con,.02)
    # นอกชาน: ถนน ต้นไม้ เมือง
    box(5,8,-.1,10,12,.08,mat('#3a3d44','concrete',rough=.3 if not day else .8,var=.4),0)
    box(5,7.2,0,8,.2,.7,con,.02)
    for i in range(12):box(2.2+i*.45,7.05,.7,.05,.05,.55,mat('#4a525a','metal'))
    tube([(2,7.05,1.25),(8,7.05,1.25)],.03,mat('#4a525a','metal'))
    city(y=22,x0=0,x1=18,base=-2,hmin=4,hmax=7.6,seed=14,lit=0 if day else .35,color='#8a94a8' if day else '#222c50')
    tree(3.4,6.0,3.1,1.05,11);tree(6.2,8.5,3.4,1.2,12)
    cyl(4.55,4.6,0,.05,3.0,mat('#2e343a','metal'),seg=10);ball(4.55,4.6,3.05,.11,mat('#ffc878','emit',emit=.3 if day else 30))
    bicycle(3.6,3.0,'#2a6a6a',1)
    # กันสาดผ้าลายร้าน
    for i in range(20):
        x=-3.55+i*.265;c=mat('#c0453a' if i%2 else '#e8e0cc','fabric',var=.15,scale=8)
        box(x,.25,2.78,.265,.75,.025,c,0,rot=(22,0,0));cyl(x,-.09,2.62,.13,.02,c,rot=(90,0,0),seg=20)
    tube([(-3.7,-.08,2.66),(1.6,-.08,2.66)],.02,mat('#4a4e55','metal'))
    # ป้ายร้าน เมนู
    wd=mat('#5a3a20','wood',var=.35)
    box(-1.35,1.9,2.25,2.5,.08,.52,wd,.015);thai('ข้าวต้มป้าแมว',-1.35,1.84,2.52,.3,'#ffe6a8',.1 if day else .5)
    box(.85,1.93,1.3,1.15,.06,1.32,wd,.015);box(.85,1.89,1.36,1.03,.02,1.2,mat('#24342c','wall',var=.15),0)
    for i,(t,p) in enumerate((('ข้าวต้มปลา','35'),('ข้าวต้มหมู','30'),('ข้าวต้มกุ้ง','45'),('ไข่ลวก','10'),('โอเลี้ยง','15'))):
        z=2.37-i*.2;thai(t,.72,1.87,z,.11,'#eef0e4',.25);thai(p,1.22,1.87,z,.11,'#f0d878',.3)
    # เคาน์เตอร์ร้าน
    cw=mat('#8a5c34','wood',var=.35);ss=mat('#b8bec2','metal',rough=.28,var=.2)
    box(-1.55,.1,.12,3.7,.75,.78,cw,.02);box(-1.55,.08,.9,3.85,.88,.06,ss,.012)
    for i in range(6):box(-3.1+i*.62,-.285,.2,.55,.02,.62,mat('#9a6a3e','wood',var=.3),.012)
    for x in(-3.2,.1):ring(x,-.2,.2,.19,.035,mat('#17191d','fabric'));ring(x,-.2,.2,.12,.008,ss)
    # หม้อข้าวต้ม บนเตา
    for x,r,h,s in((-2.75,.34,.46,0),(-1.9,.27,.38,2)):
        box(x,.15,.96,r*2.1,r*1.8,.1,mat('#2a2e33','metal'),.02);box(x,-.14,.99,.18,.02,.03,mat('#ff7a30','emit',emit=4),0);pot(x,.15,1.06,r,h,ph,s)
    # ตู้กระจกใส่กับข้าว
    for x in(-1.35,-.55,.2):
        for y in(-.2,.36):box(x,y,.96,.025,.025,.62,ss,.003)
    for y in(-.2,.36):
        for z in(.96,1.27,1.56):box(-.575,y,z,1.55,.025,.025,ss,.003)
    box(-.575,.08,1.57,1.6,.62,.035,ss,.008);box(-.575,.08,1.27,1.52,.54,.012,mat('#d0e4e8','metal',rough=.4),0)
    fc=['#c8782a','#4a8a3a','#a83a24','#e0c060','#8a5a30','#d8d0c0']
    for j,z in enumerate((.975,1.29)):
        for i in range(4):
            x=-1.17+i*.39;cyl(x,.06,z,.13,.07,ss,r2=.16,seg=24)
            r=random.Random(i*7+j)
            for k in range(16):ball(x+r.uniform(-.1,.1),.06+r.uniform(-.09,.09),z+.075+r.random()*.04,r.uniform(.028,.05),mat(fc[(i+j*2)%6],'gloss',rough=.4,var=.2),(1,1,.7))
    box(-.575,.3,1.52,1.45,.05,.02,mat('#fff0d0','emit',emit=1.5 if day else 6),0);lamp(-.575,.1,1.5,2 if day else 7,'#ffe0b0',(1.4,.3),'AREA',look=(-.575,0,0))
    # ของบนเคาน์เตอร์: ถ้วยซ้อน ขวดปรุง ช้อน ทัพพี
    for i in range(6):cyl(.62,.15,.96+i*.045,.07,.045,mat('#e8e4d8','gloss'),r2=.11,seg=24)
    for i,c in enumerate(('#b83a2a','#3a2418','#e8d890','#8aa83a')):cyl(.42+i*.11,-.22,.96,.04,.17,mat(c,'gloss',rough=.2),seg=14);cyl(.42+i*.11,-.22,1.13,.018,.05,mat('#c83a30','gloss'),seg=10)
    tube([(-2.35,-.15,.98),(-2.1,-.25,1.0),(-1.95,-.25,.98)],.014,ss);ball(-1.93,-.25,.99,.05,ss,(1,1,.5))
    for i in range(5):cyl(-3.25,-.05,.96+i*.028,.14,.022,mat('#e8e4d8','gloss'),seg=24)
    for x in(-2.9,-2.35,-.9,.55):ball(x,1.75,1.85,.11,ss,(1,.4,1));tube([(x,1.75,1.95),(x,1.9,2.14)],.012,ss)
    box(-1.6,1.85,1.5,2.9,.24,.04,wd)
    r=random.Random(3)
    for i in range(14):
        x=-2.9+i*.2;cyl(x,1.83,1.54,.07,r.uniform(.14,.3),mat(r.choice(['#c8c0a8','#8a5a30','#5a7a4a','#a83a30','#d0d4d8']),'gloss',rough=.35),seg=14)
    # ถังแก๊ส ถังน้ำแข็ง ลังขวด
    g=mat('#4a7a5a','metal',rough=.5,var=.4);cyl(-3.85,.1,0,.23,.6,g,bev=.07);cyl(-3.85,.1,.6,.09,.14,mat('#8a9298','metal'));tube([(-3.85,.1,.74),(-3.55,.3,.8),(-3.0,.35,.96)],.015,mat('#c87a30','gloss'))
    box(1.3,.6,0,.62,.46,.5,mat('#3a6a9a','gloss',rough=.45,var=.2),.05);box(1.3,.6,.5,.66,.5,.07,mat('#d8d8d0','gloss'),.025)
    for i in range(6):cyl(1.12+i%3*.18,.5+i//3*.2,.57,.045,.2,mat(['#6a3a1a','#3a8a4a','#c86a20'][i%3],'gloss',rough=.1),r2=.018,seg=12)
    # โต๊ะสเตนเลสกับสตูล
    def table(x,y,c):
        cyl(x,y,.66,.46,.04,ss,seg=40,bev=.01);cyl(x,y,.03,.04,.63,ss,seg=12);cyl(x,y,0,.26,.04,ss,seg=28)
        for dx,dy in((-.62,.1),(.6,-.15),(.05,.62)):stool(x+dx,y+dy,c)
        for i,h in enumerate((.16,.12,.08)):cyl(x-.12+i*.1,y+.1,.7,.032,h,mat(['#e8e0c0','#a83a28','#6a4a2a'][i],'gloss',rough=.2),seg=12)
        cyl(x+.16,y-.12,.7,.07,.1,mat('#b8d0d8','glass'),seg=16);cyl(x-.2,y-.15,.7,.08,.11,mat('#4a8ac0','gloss',rough=.4),seg=18)
    table(2.45,-.55,'#c8463a');table(.75,-1.75,'#3a78b0')
    cyl(-2.3,-1.35,0,.04,.04,ss);stool(-2.5,-1.0,'#c8463a');stool(-1.55,-1.25,'#3a78b0')
    plant(-3.6,-1.0,0,1.4,13);plant(2.1,1.5,0,1.1,14)
    # หลอดไฟห้อย
    a=2*math.pi*ph
    for i,x in enumerate((-3.0,.08,1.45)):
        sw=math.sin(a)*.1 if i==0 else 0
        hanging(x,-.2,3.55,1.12+.06*(i%2),3 if day else 42,'#ffb050',sw,None,.07,1 if day else 30)
    if day:
        lamp(5,-4,7,3.2,'#fff0d8',0,'SUN',look=(1,1,0));lamp(-1,-3.5,2.8,60,'#dce8ff',3,'AREA',look=(-1,1,1))
    else:
        lamp(4.55,4.5,2.9,150,'#ffa850',.1);lamp(4.5,-2.5,3.2,55,'#7f9ce8',2,'AREA',look=(2,0,.5));lamp(3.5,4,4,100,'#6f88e0',3,'AREA',look=(3,6,0));lamp(-4,-3,2.5,20,'#6f8ae0',1.5,'AREA',look=(-2,0,.5))
    steam(-2.75,.15,1.62,ph,3);steam(-1.9,.15,1.53,(ph+.4)%1,5,11,.7)
def buildd(ph=0):build(ph,True)
if __name__=='__main__':
    run('u_canteen',build,(0,40,208,180),8,[('bulb1',(-3.0,-.2,2.4)),('bulb2',(.08,-.2,2.36)),('bulb3',(1.45,-.2,2.4)),('street',(4.55,4.6,3.05)),('case',(-.57,.1,1.5))],thr=7,feather=8)
    buildd();shot('u_canteen_d')
    if 'a' in sys.argv:strip2('u_canteen_d',buildd,(0,40,208,180),8,thr=7,feather=8)
