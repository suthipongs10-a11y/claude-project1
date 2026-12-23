# ห้องผู้ดูแลหอ (ห้องของคุณ): เตียงเดี่ยว โต๊ะมีลิ้นชัก กระจกแคบสูงแขวนตะปูตัวเดียวต่ำไปหน่อย แผงกุญแจข้างประตู โคมหัวเตียง สมุดจดมือ พัดลมตั้งโต๊ะ
from blib import *
from u_s13lib import *
CAM=(.1,-4.5,2.02);LOOK=(.05,.4,1.02)
def fan(x,y,z,ph):
    body=mat('#6f9a96','gloss',rough=.38,var=.15);wire=mat('#d0d4d6','metal',rough=.3,var=.1);dk=mat('#2a2e32','gloss')
    cyl(x,y,z,.13,.045,body,seg=32,bev=.015);cyl(x,y+.03,z+.04,.022,.22,body,seg=14)
    for i,c in enumerate(('#e8e4da','#c8553d','#e8e4da')):cyl(x-.05+i*.05,y-.09,z+.042,.014,.012,mat(c,'gloss'),seg=10)
    zc=z+.37;cyl(x,y+.06,zc,.075,.16,body,rot=(90,0,0),seg=24,bev=.035)
    bl=mat('#b8dcd8','gloss',rough=.2,var=.08)
    for k in range(3):
        a=ph*math.tau/3+k*math.tau/3+.4;vs=[(x,y-.055,zc)]
        for i in range(9):
            t=a+(i/8-.5)*1.2;rr=.165*(1-.2*abs(i/8-.5)*2);vs.append((x+math.cos(t)*rr,y-.06-.02*(i/8-.5),zc+math.sin(t)*rr))
        mesh(vs,[(0,i,i+1) for i in range(1,9)],bl)
    cyl(x,y-.08,zc,.035,.04,body,rot=(90,0,0),seg=18,bev=.012)
    for dy,R in((-.105,.205),(-.01,.205),(-.118,.14),(-.125,.07)):ring(x,y+dy,zc,R,.0042,wire)
    for i in range(30):
        a=i*math.tau/30;c,s=math.cos(a),math.sin(a);tube([(x+c*.035,y-.128,zc+s*.035),(x+c*.14,y-.12,zc+s*.14),(x+c*.205,y-.105,zc+s*.205),(x+c*.212,y-.01,zc+s*.212)],.0022,wire)
def key(x,y,z,tag,a=0,long=.1):
    br=mat('#d0b060','metal',rough=.28,var=.2,scale=12);s=math.sin(a)
    ring(x,y,z-.025,.026,.0055,mat('#c8ccd0','metal',rough=.25))
    x1=x+s*.03;box(x1,y-.004,z-.05-long,.014,.007,long,br,.002,rot=(0,-math.degrees(a)*.5,0));ring(x1,y-.004,z-.05,.018,.007,br)
    box(x1+.01,y-.004,z-.05-long+.012,.02,.006,.014,br,0);box(x1+.008,y-.004,z-.05-long+.04,.014,.006,.01,br,0)
    if tag:box(x1-.035,y-.012,z-.15,.045,.008,.075,mat(tag,'gloss',rough=.4),.01,rot=(0,math.degrees(a)*.4+8,0))
def hand_lines(x0,y0,z,w,n,dy,seed,m,rz=0):# รอยปากกาหยัก ๆ อ่านไม่ได้
    r=random.Random(seed)
    for i in range(n):
        x=x0;end=x0+w*r.uniform(.6,1)
        while x<end:
            L=r.uniform(.02,.055);p=[(x+L*q/6,y0-i*dy+r.uniform(-.005,.005),z) for q in range(7)];tube(p,.0016,m);x+=L+.014
def build(ph=0,day=False):
    a2=math.tau*ph
    if day:scene(cam=CAM,look=LOOK,lens=34.5,sky=('#6aa8e0','#dcecf0',1.1),exposure=-.05,seed=21)
    else:scene(cam=CAM,look=LOOK,lens=34.5,sky=('#111a40','#3a4a80',.9),exposure=.45,seed=21)
    r=random.Random(8)
    wl=mat('#c6b592','wall',var=.2,scale=1.3);dado=mat('#6d8272','wall',var=.3,scale=2);wd=mat('#7a4c2c','wood',var=.35,rough=.35,scale=3);wd2=mat('#5c3822','wood',var=.3,scale=3);trim=mat('#4e3626','wood',var=.3)
    wx0,wx1,wz0,wz1=-2.05,-.85,1.42,2.5
    wall(1.2,-3.3,3.3,0,3.4,wl,holes=[(wx0,wz0,wx1,wz1)])
    for a,b in((-3.3,1.68),(2.66,3.3)):box((a+b)/2,1.19,0,b-a,.02,.92,dado,0);box((a+b)/2,1.175,.92,b-a,.035,.045,trim,.004)
    box(-2.95,-.9,0,.2,4.4,3.4,wl,0);box(3.05,-.9,0,.2,4.4,3.4,wl,0);box(0,-5.6,0,7,.2,6.5,mat('#8a7458','wall',var=.2),0)
    planks(-3.2,3.2,-3.4,1.2,('#8a5c36','#7c5030','#966840'),w=.17,rough=.28,seed=4)
    # หน้าต่าง + ม่านลายปลิว
    cxw=(wx0+wx1)/2
    frame(cxw,1.2,wz0,wx1-wx0,wz1-wz0,trim,.07,2,2,.14);box(cxw,1.07,wz0-.12,1.45,.22,.045,trim,.01)
    for x in(-1.85,-1.65,-1.25,-1.05):tube([(x,1.27,wz0),(x,1.27,wz1)],.006,mat('#2a2e34','metal'))
    city(y=16,x0=-14,x1=3,base=-6,hmin=4,hmax=7.4,seed=12,lit=0 if day else .2,color='#8c9cb4' if day else '#1c2444')
    for i in range(6):leaves(-3.2+i*.45,4+(i%2),1.25+(i%3)*.12,.45,.35,230,.09,('#4a7c40','#628c4c') if day else ('#0c1a18','#152820'),seed=i+3)
    if not day:ball(-3.35,13,4.35,.27,mat('#eef4ff','emit',emit=6));stars(40,30,3,12,22,seed=4)
    tube([(wx0-.22,1.1,2.66),(wx1+.22,1.1,2.66)],.014,mat('#b8a060','metal'))
    cm=mat('#b8684a','fabric',var=.18,scale=9);cm2=mat('#e0b878','fabric',var=.15,scale=9)
    for x,w,s in((wx0-.02,.36,1),(wx1+.02,.36,4)):
        cloth(x,1.085,2.64,w,1.34,cm,ph,.055,3,s)
    # เตียงเดี่ยว
    bx=-1.82
    for x in(-2.75,-.9):
        for y in(.14,1.1):box(x,y,0,.08,.08,.42,wd2,.012)
    box(bx,.62,.24,1.94,1.02,.14,wd,.015);box(-2.79,.62,.3,.07,1.08,.72,wd,.02);box(-.86,.62,.3,.06,1.08,.34,wd,.02)
    box(bx,.62,.38,1.86,.96,.17,mat('#e4dccb','fabric',var=.06,scale=8),.07)
    box(-1.55,.6,.47,1.36,1.0,.11,mat('#3f6a72','fabric',var=.18,scale=7),.05)
    for i in range(5):box(-2.1+i*.3,.6,.485,.07,1.006,.098,mat('#c8a860' if i%2 else '#d8d0bc','fabric',var=.15),.045)
    box(-1.9,.6,.5,.2,1.02,.095,mat('#e8e2d2','fabric',var=.08),.045)
    box(-2.45,.66,.54,.4,.66,.15,mat('#ece8dc','fabric',var=.08,scale=6),.075,rot=(0,0,4))
    box(-1.05,.45,.58,.32,.44,.11,mat('#a8483c','fabric',var=.2,scale=9),.05,rot=(0,0,-9))
    # ชั้นวางเหนือเตียง (ขวาของหน้าต่าง) และรองเท้าแตะ
    box(-2.45,1.1,2.02,.5,.2,.035,wd,.006) if False else None
    for dx in(0,.2):box(-.66+dx*.9,.02-dx*.3,0,.11,.27,.035,mat('#3a6a9a','gloss',rough=.6),.016,rot=(0,0,12+dx*40));tube([(-.7+dx*.9,.04-dx*.3,.035),(-.66+dx*.9,.1-dx*.3,.07),(-.62+dx*.9,.04-dx*.3,.035)],.008,mat('#22262c','gloss'))
    # โต๊ะหัวเตียง + โคม
    nx=-.47
    box(nx,.9,.5,.56,.46,.05,wd,.012);box(nx,.92,.3,.5,.4,.2,wd2,.008);box(nx,.71,.33,.42,.02,.13,wd,.006);ball(nx,.69,.4,.018,mat('#d0b060','metal'))
    for dx in(-.23,.23):
        for dy in(-.17,.17):box(nx+dx,.9+dy,0,.05,.05,.5,wd2,.008)
    pile(nx,.92,.08,3,.3,.24,.04,['#8a3b32','#d9cfb8','#40485c'],3,.015,8)
    lx=nx-.02;cyl(lx,.95,.55,.1,.03,mat('#a8783a','metal',rough=.3),bev=.008);cyl(lx,.95,.58,.018,.24,mat('#a8783a','metal',rough=.3),seg=12);ball(lx,.95,.66,.05,mat('#a8783a','metal',rough=.3))
    cyl(lx,.95,.79,.17,.2,mat('#f0c888','fabric',var=.1,scale=12,emit=.1 if day else 1.5),r2=.11,seg=36);ring(lx,.95,.79,.17,.008,wd2,rot=(0,0,0));ring(lx,.95,.99,.11,.007,wd2,rot=(0,0,0))
    if not day:lamp(lx,.93,1.03,13,'#ffb45e',.05);lamp(lx,.82,.76,16,'#ffa850',.05);lamp(lx,.7,.9,9,'#ffb060',.15)
    mug(nx+.17,.78,.55,'#d8d0bc',.04)
    # กระจกแคบสูง แขวนลวดกับตะปูตัวเดียว ต่ำไปหน่อย เอียงนิดเดียว
    mx,mz0,mh,mw=.2,.36,1.28,.4;tilt=1.8
    a0=grp()
    mf=mat('#8a5a30','wood',var=.35,rough=.28)
    box(0,0,0,mw,.035,mh,wd2,.006)
    box(0,-.025,0,mw,.03,.055,mf,.01);box(0,-.025,mh-.055,mw,.03,.055,mf,.01)
    for s in(-1,1):box(s*(mw/2-.028),-.025,0,.056,.03,mh,mf,.01)
    mm=bpy.data.materials.new('mir');mm.use_nodes=True;p=mm.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(.8,.86,.88,1);p.inputs['Metallic'].default_value=1;p.inputs['Roughness'].default_value=.03
    box(0,-.024,.05,mw-.1,.01,mh-.1,mm,0)
    e=endgrp(a0,(mx,1.16,mz0),0);e.rotation_euler=(math.radians(2.5),math.radians(tilt),0)
    nail=(mx,1.185,mz0+mh+.3);wire=mat('#8a8680','metal',rough=.4)
    for s in(-1,1):tube([(mx+s*.13+math.sin(math.radians(tilt))*mh,1.11,mz0+mh-.01-s*.004),nail],.0035,wire)
    ball(nail[0],nail[1]-.015,nail[2],.022,mat('#4a4440','metal',rough=.45))
    # โต๊ะทำงานมีลิ้นชัก
    tx=1.08;ty=.72
    box(tx,ty,.74,1.22,.66,.055,wd,.014)
    for dx in(-.56,.56):
        for dy in(-.27,.27):box(tx+dx,ty+dy,0,.065,.065,.74,wd2,.008)
    box(tx,ty+.28,.5,1.08,.02,.22,wd2,.004)
    box(tx+.04,ty-.02,.57,1.05,.55,.17,wd2,.008);box(tx+.04,ty-.31,.59,.62,.025,.13,wd,.008);box(tx+.04,ty-.33,.645,.18,.018,.022,mat('#d0b060','metal',rough=.25),.006)
    # สมุดจดเปิดอยู่
    nbx,nby=tx-.08,ty-.14;pm=mat('#f2ead4','wall',var=.04);ink=mat('#27345c','wall',var=0)
    box(nbx,nby,.795,.5,.33,.012,mat('#5a3424','fabric',var=.2),.004)
    for s in(-1,1):box(nbx+s*.118,nby,.807,.228,.3,.014,pm,.006)
    box(nbx,nby,.82,.008,.3,.006,mat('#a89c80','wall'),0)
    hand_lines(nbx-.215,nby+.11,.8225,.19,8,.031,1,ink);hand_lines(nbx+.025,nby+.11,.8225,.19,5,.031,2,ink)
    tube([(nbx+.06,nby-.11,.832),(nbx+.24,nby-.03,.832)],.008,mat('#2a4a9a','gloss'));tube([(nbx+.24,nby-.03,.832),(nbx+.262,nby-.022,.832)],.006,mat('#c8ccd0','metal'))
    pile(tx+.44,ty+.13,.795,4,.24,.19,.032,['#3a5a7a','#c9b17a','#e6e2d6','#8a3b32'],7,.012,9)
    cyl(tx-.5,ty+.17,.795,.042,.1,mat('#7a8a5a','gloss',rough=.35),seg=16)
    for i,c in enumerate(('#2a4a9a','#b83a2e','#22242a','#d0a22e')):tube([(tx-.5+(i-1.5)*.01,ty+.17,.84),(tx-.5+(i-1.5)*.035,ty+.16+(i%2)*.02,1.02)],.006,mat(c,'gloss'))
    a0=grp();fan(0,0,0,ph);endgrp(a0,(tx+.27,ty+.06,.795),-8,1.14)
    tube([(tx+.27,ty+.2,.82),(tx+.45,ty+.38,.8),(tx+.62,ty+.45,.4),(tx+.7,ty+.46,.3)],.007,mat('#e8e4da','gloss'))
    mug(tx-.38,ty-.18,.795,'#c8553d',.045)
    # เก้าอี้ ดึงออกเล็กน้อย
    hx_,hy_=1.0,-.15;a0=grp()
    box(0,0,.44,.44,.42,.045,wd,.014)
    for dx in(-.18,.18):
        box(dx,-.17,0,.045,.045,.92,wd2,.008);box(dx,.17,0,.045,.045,.44,wd2,.008)
    for z in(.62,.78):box(0,-.17,z,.38,.028,.09,wd,.01)
    box(0,0,.485,.38,.36,.045,mat('#a8483c','fabric',var=.2,scale=9),.022)
    endgrp(a0,(hx_,hy_,0),14)
    # แผงกุญแจซ้ายประตู
    kx=1.3;a0=grp();box(0,0,0,.6,.04,.56,wd,.014);box(0,-.023,.045,.52,.012,.47,mat('#b08a5c','wood',var=.3),0)
    br=mat('#e0c070','metal',rough=.25);tags=['#d8463a','#3a88c8',None,'#f0c840','#5aa872',None,'#f0ecdc','#9a6aaa']
    k=0
    for z in(.45,.235):
        for i in range(4):
            x=-.19+i*.127;tube([(x,-.03,z),(x,-.07,z),(x,-.075,z+.018)],.007,br)
            if k!=6:key(x,-.06,z,tags[k],r.uniform(-.18,.18),r.uniform(.07,.1))
            k+=1
    endgrp(a0,(kx,1.17,1.32),0,1.12)
    # ประตูไม้
    dx0=2.17
    box(dx0,1.17,0,.98,.06,2.42,trim,.012);box(dx0,1.135,0,.84,.05,2.35,mat('#8a6038','wood',var=.3,scale=3),.01)
    for z,h in((.2,.78),(1.15,1.0)):
        for s in(-.2,.2):box(dx0+s,1.105,z,.3,.014,h,mat('#7a522e','wood',var=.3),.012)
    ball(dx0-.3,1.06,1.05,.038,br);box(dx0-.3,1.102,.93,.06,.012,.24,br,.006)
    # เสื้อแขวนตะขอบนประตู ร่มพิงมุม ปลั๊กไฟ สายไฟ
    ball(dx0+.05,1.08,1.98,.022,br)
    cloth(dx0+.05,1.05,1.95,.42,.75,mat('#4a5a70','fabric',var=.2,scale=9),0,.012,2,3)
    tube([(dx0-.1,1.05,1.9),(dx0+.05,1.06,1.98),(dx0+.2,1.05,1.9)],.012,wd2)
    cyl(2.82,.95,.12,.07,.62,mat('#2f4a6a','fabric',var=.3),r2=.012,seg=12);tube([(2.82,.95,.72),(2.82,.95,.95),(2.76,.95,.99),(2.72,.95,.94)],.014,wd)
    box(1.62,1.185,.3,.09,.02,.12,mat('#e8e4da','gloss'),.006)
    # พรมทอหน้าเตียง ตะกร้าผ้า กระติกน้ำ
    for i in range(16):cyl(-.95,-.55,.004+i*.0006,.78-i*.048,.006,mat(('#8a4a3a','#c8a878','#4a6a6a')[i%3],'fabric',var=.3,scale=14),seg=40)
    cyl(-2.45,-.45,0,.24,.42,mat('#b0905a','wood',var=.5,scale=14),r2=.29,seg=28);ring(-2.45,-.45,.42,.29,.022,wd,rot=(0,0,0))
    for i in range(7):ball(-2.45+r.uniform(-.14,.14),-.45+r.uniform(-.12,.12),.4+r.uniform(0,.06),r.uniform(.08,.13),mat(r.choice(['#d9d5ca','#8fa8c0','#c49a8a','#56687e']),'fabric',var=.15,scale=12),(1.3,1,.6))
    cyl(2.45,.3,0,.14,.36,mat('#3a7a6a','gloss',rough=.3,var=.15),seg=28,bev=.03);cyl(2.45,.3,.36,.12,.05,mat('#e8e2d2','gloss'),seg=28,bev=.015);ring(2.45,.3,.4,.1,.012,mat('#22262c','gloss'),rot=(90,0,0))
    # ของบนผนัง: รูปวิวกรอบเล็ก หิ้งเล็กมีต้นไม้
    box(-.47,1.185,1.62,.46,.025,.36,trim,.008)
    for c,z,h in(('#9ac0d8',1.82,.13),('#7a9a6a',1.72,.1),('#c8a860',1.65,.07)):box(-.47,1.17,z,.4,.004,h,mat(c,'wall',var=.2,scale=14),0)
    ball(-.37,1.165,1.89,.03,mat('#f0d890','wall'),(1,.2,1))
    box(.78,1.09,2.2,.62,.2,.035,wd,.006)
    for x in(.56,1.0):tube([(x,1.19,2.06),(x,1.02,2.2)],.01,wd2)
    plant(.6,1.08,2.235,.55,9);books(.76,1.07,1.09,2.235,.24,.15,4)
    # เพดาน: หลอดกลม
    if day:
        lamp(-6,7,7,5,'#ffe8c0',0,'SUN',look=(-.6,.4,.5))
        lamp(cxw,1.6,2.0,55,'#fff0d8',(1.2,1.1),'AREA',look=(-.4,-1,.5));lamp(1.4,-3.2,2.9,75,'#fff4e4',2.5,'AREA',look=(0,.8,.8));lamp(-2.2,-2,2.6,18,'#dceaff',1.5,'AREA',look=(-1,.6,.6))
    else:
        lamp(cxw,1.55,2.1,20,'#7f9ce8',(1.2,1.1),'AREA',look=(-.8,-1,.4))
        lamp(1.6,-2.6,2.8,24,'#ffc080',1.6,'AREA',look=(.6,.7,.9));lamp(.9,.1,2.7,14,'#ffb868',.5,'AREA',look=(1.3,1.1,1.0));lamp(-2.6,-3,2.6,10,'#6a80d0',1.5,'AREA',look=(-1,.5,.8))
LAMPS=[('bedlamp',(-.49,.95,.9)),('fan',(1.35,.8,1.165)),('window',(-1.45,1.2,1.96)),('mirror',(.22,1.14,1.0)),('keys',(1.32,1.15,1.7))]
B=(20,20,540,250)
if __name__=='__main__':run2('u_mgr',build,B,LAMPS,thr=6,feather=10)
