# ห้องพักสองเตียง 312
from blib import *
def bed(x,side,c,seed):
    wd=mat('#5a3c28','wood',var=.3)
    box(x,.35,.22,1.12,1.95,.14,wd,.02)
    for dx in(-.53,.53):
        for dy,h in((-.6,.55),(1.3,1.05)):box(x+dx,dy+.0,0,.09,.09,h,wd,.015)
    box(x,1.3,.45,1.0,.06,.52,wd,.02);box(x,-.6,.3,1.0,.06,.2,wd,.01)
    box(x,.35,.36,1.02,1.86,.16,mat('#d8d3c6','fabric',var=.08,scale=10),.06)
    bm=mat(c,'fabric',var=.2,scale=5);box(x+.02*side,.02,.47,1.08,1.22,.11,bm,.05);box(x,.66,.55,1.04,.16,.05,mat('#e2ddd0','fabric',var=.06),.025)
    r=random.Random(seed)
    for i in range(14):ball(x+r.uniform(-.4,.4),r.uniform(-.45,.5),.55,r.uniform(.06,.14),bm,(1.7,1,.3))
    box(x,.98,.52,.62,.4,.15,mat('#e9e6dc','fabric',var=.05,scale=12),.075,rot=(0,0,r.uniform(-8,8)))
    for i in range(3):box(x-.3+i*.3,-.2,0,.0,.0,.0,wd)
def desk(x,y):
    wd=mat('#7a5434','wood',var=.3);box(x,y,.72,1.15,.6,.05,wd,.012)
    for dx in(-.53,.53):box(x+dx,y,0,.05,.55,.72,wd)
    box(x+.3,y,.45,.42,.52,.27,wd,.01);box(x+.3,y-.27,.57,.14,.02,.025,mat('#b8a878','metal'))
def guitar(x,y,z):
    b=mat('#b4742e','gloss',rough=.3,var=.3,scale=2);dk=mat('#3a2416','wood',var=.2)
    for dz,r in((.3,.27),(.64,.2),(.48,.17)):cyl(x,y,z+dz,r,.13,b,rot=(90,0,0),seg=40,bev=.025)
    cyl(x,y-.07,z+.58,.072,.01,mat('#120c08','wall',var=0),rot=(90,0,0));ring(x,y-.075,z+.58,.082,.008,mat('#e8dcc0','gloss'))
    box(x,y-.075,z+.27,.17,.02,.035,dk);box(x,y-.04,z+.78,.075,.045,.62,dk,.008);box(x,y-.03,z+1.39,.11,.05,.2,dk,.02,rot=(0,0,0))
    for i in range(3):
        for s in(-1,1):ball(x+s*.075,y-.03,z+1.43+i*.055,.018,mat('#c8ccd0','metal'))
    for i in range(6):tube([(x-.028+i*.011,y-.09,z+.28),(x-.022+i*.009,y-.075,z+1.42)],.0022,mat('#d8d4c8','metal'))
    for i in range(10):box(x,y-.066,z+.84+i*.053,.072,.006,.004,mat('#c8b060','metal'),0)
def build(ph=0):
    scene(cam=(0,-5.6,2.15),look=(0,0,1.28),lens=32,sky=('#0b1028','#2a3050',.45),exposure=.85)
    pl=mat('#8c8f8a','wall',var=.2,scale=1.5);wx0,wx1,wz0,wz1=-.95,.95,1.25,2.75
    wall(1.45,-5,5,0,4.3,pl,holes=[(wx0,wz0,wx1,wz1),(2.55,0,3.55,2.45)]);planks(-5,5,-2.4,1.45,('#7a5638','#6b4a30','#84603e'))
    for x0,x1 in((-5,2.5),(3.6,5)):box((x0+x1)/2,1.42,0,x1-x0,.05,.12,mat('#4a3424','wood'))
    # หน้าต่าง เมืองกลางคืน
    city(y=16,x0=-9,x1=9,base=-4,hmin=4,hmax=7.8,seed=12,lit=.55,color='#2a3660');stars(45,40,3,14,18)
    ball(1.7,18,6.2,.33,mat('#e8efff','emit',emit=4))
    frame(0,1.45,wz0,1.9,1.5,mat('#d8d4c8','gloss',rough=.5,var=.15),.08,2,1,.14);box(0,1.33,1.13,2.2,.24,.05,mat('#d8d4c8','gloss',rough=.5),.012)
    lamp(-.2,2.3,2.6,70,'#7f9ce8',1.2,'AREA',look=(.2,-.5,.6))
    tube([(-1.35,1.3,2.98),(1.35,1.3,2.98)],.022,mat('#6a5a48','metal'))
    cu=mat('#4f7080','fabric',var=.12,scale=7)
    for s,sd in((-1,1.0),(1,3.1)):
        cloth(s*1.0,1.22,2.96,.58,1.82,cu,ph,.17,3.5,sd)
    plant(-.68,1.3,1.18,.55,3);cyl(.62,1.3,1.18,.055,.16,mat('#5fa0c0','gloss'),seg=14);box(.3,1.3,1.18,.2,.14,.09,mat('#a8543c','gloss'),.02)
    # ประตูห้องน้ำแง้ม มีไฟ
    tl=mat('#9ab0ac','tile',var=.2)
    for i in range(6):
        for j in range(12):box(2.0+i*.4,2.6,j*.24,.385,.05,.225,tl,.006)
    box(2.5,2.0,0,.05,1.2,2.6,tl,0);box(3.62,2.0,0,.05,1.2,2.6,tl,0);box(3.05,2.0,-.06,1.1,1.2,.06,mat('#8a9498','tile',var=.3),0)
    tube([(3.35,2.56,2.2),(3.35,2.3,2.2),(3.3,2.2,2.12)],.022,mat('#c8ccd0','metal',rough=.2));cyl(3.29,2.19,2.07,.07,.05,mat('#c8ccd0','metal'),seg=16)
    cloth(3.3,2.5,1.55,.34,.75,mat('#c8785a','fabric',var=.15,scale=14),.2,.02,2,2)
    box(2.85,2.45,1.35,.4,.16,.03,mat('#e8e8e4','gloss'));[cyl(2.72+i*.11,2.45,1.38,.035,.12+i*.03,mat(c,'gloss'),seg=12) for i,c in enumerate(('#4a8ab0','#d8d0c0','#c86a7a'))]
    lamp(3.0,1.85,2.45,75,'#ffe0b0',.25)
    fr=mat('#4a3424','wood',var=.3)
    for x in(2.5,3.6):box(x,1.4,0,.1,.2,2.5,fr)
    box(3.05,1.4,2.45,1.2,.2,.1,fr)
    dm=mat('#8a6444','wood',var=.3,scale=2);a=42;ca,sa=math.cos(math.radians(a)),math.sin(math.radians(a))
    P=lambda u,v:(3.52-u*ca-v*sa,1.33-u*sa+v*ca)
    p=P(.48,0);box(p[0],p[1],.02,.95,.06,2.38,dm,.012,rot=(0,0,a))
    for z,h in((.25,.8),(1.3,.85)):p=P(.48,-.035);box(p[0],p[1],z,.66,.02,h,mat('#7a5638','wood',var=.3),.02,rot=(0,0,a))
    p=P(.85,-.09);ball(p[0],p[1],1.1,.04,mat('#d8b860','metal',rough=.2))
    # เตียง
    bed(-2.75,1,'#38567e',3);bed(1.95,-1,'#8a4446',8)
    # โต๊ะสองตัว หนังสือ โคม
    desk(-.95,.95);desk(.55,.95)
    pile(-1.32,1.0,.77,8,.28,.21,.038,None,2);books(-1.0,-.55,1.12,.77,.3,.16,7,0)
    for s in(-1,1):box(-.92+s*.15,.82,.775,.28,.22,.012,mat('#e6dfca','wall',var=.06),.004,rot=(0,s*-4,0))
    mug(-.55,.8,.77,'#d8d0bc',.045)
    cyl(-.5,1.08,.77,.09,.025,mat('#2a2e34','metal'));tube([(-.5,1.08,.79),(-.42,1.1,1.18),(-.66,.98,1.34)],.015,mat('#2a2e34','metal'));cyl(-.7,.95,1.22,.13,.13,mat('#c88a30','gloss',rough=.4),r2=.06,seg=24);ball(-.7,.95,1.23,.045,mat('#ffd9a0','emit',emit=30));lamp(-.7,.95,1.15,32,'#ffb45e',.06)
    box(.45,.98,.77,.5,.34,.025,mat('#8a9298','metal'),.008);box(.45,1.16,.79,.5,.03,.32,mat('#3a4048','metal'),.008,rot=(-12,0,0));art('lap',160,100,lambda d,w,h:(d.rectangle((0,0,w,h),fill='#24405a'),[d.rectangle((14,16+i*13,60+(i*37)%80,21+i*13),fill='#7fb0d0') for i in range(5)]),.45,1.135,.955,.45,.27,emit=1.2,rot=(-12,0,0))
    books(.75,1.08,1.1,.77,.28,.16,9,0);cyl(.92,.82,.77,.04,.22,mat('#4a8ab0','glass'),seg=14)
    for x in(-.9,.55):
        c=mat('#2e3440','fabric',var=.2);box(x,.25,.45,.45,.42,.08,c,.03,rot=(0,0,x*9));box(x,.04,.62,.43,.07,.36,c,.04,rot=(0,0,x*9))
        for i in range(4):a=i*1.57+.7;tube([(x,.25,.45),(x+math.cos(a)*.25,.25+math.sin(a)*.25,.02)],.022,mat('#8a9096','metal'))
    # กีตาร์โปร่ง พิงผนัง
    guitar(-1.83,1.2,.02)
    # ผนัง โปสเตอร์ ชั้น ปลั๊ก
    sh=mat('#6a4830','wood',var=.3)
    for x,z in((-3.0,2.0),(-2.55,2.55)):box(x,1.33,z,1.25,.24,.045,sh)
    books(-3.55,-2.9,1.33,2.045,.3,.17,30);books(-2.95,-2.0,1.33,2.595,.27,.17,31);plant(-2.55,1.32,2.04,.6,8,'#d8d0c0');box(-2.2,1.33,2.045,.18,.14,.22,mat('#c8782e','gloss'),.03)
    art('post1',200,280,lambda d,w,h:(d.rectangle((0,0,w,h),fill='#d8c8a0'),d.ellipse((40,50,160,170),fill='#c06a38'),d.polygon([(0,230),(70,130),(130,200),(160,160),(200,220),(200,280),(0,280)],fill='#34506a'),d.rectangle((24,245,176,262),fill='#2a2a30')),-1.75,1.43,2.1,.52,.72)
    art('post2',200,260,lambda d,w,h:(d.rectangle((0,0,w,h),fill='#2a3a5a'),[d.ellipse((100-r,120-r,100+r,120+r),outline='#e8c86a',width=6) for r in(20,45,70)],d.rectangle((30,215,170,232),fill='#e8e2d0')),1.55,1.43,2.3,.5,.65)
    art('tt',260,200,lambda d,w,h:(d.rectangle((0,0,w,h),fill='#e8e4d8'),[d.line((0,i*33+20,w,i*33+20),fill='#555866',width=2) for i in range(6)],[d.line((i*52,20,i*52,h),fill='#555866',width=2) for i in range(6)],[d.rectangle((a*52+6,b*33+25,a*52+46,b*33+47),fill=c) for a,b,c in((1,0,'#c86a5a'),(2,2,'#5a8aa8'),(4,1,'#d8a840'),(3,3,'#6a9a6a'),(1,4,'#8a6a9a'))]),1.75,1.43,1.55,.62,.48)
    clock(1.55,1.42,2.92,.19,22,5)
    for x in(-2.0,1.3):box(x,1.43,.95,.16,.02,.1,mat('#e8e4da','gloss'),.006)
    # ของใช้บนพื้น
    for x,y,c,a in((-1.75,-.55,'#3a5a7a',20),(-1.55,-.6,'#3a5a7a',-8),(.95,-.7,'#a8453a',70),(1.15,-.62,'#a8453a',55)):box(x,y,0,.11,.27,.035,mat(c,'gloss',rough=.6),.016,rot=(0,0,a));ring(x,y+.03,.045,.04,.01,mat('#22242a','fabric'),rot=(60,0,a))
    cyl(-.1,-.15,0,.16,.32,mat('#5a6a72','metal',var=.2),r2=.19,seg=24)
    for i in range(3):ball(-.1+random.uniform(-.08,.08),-.15,.33,.06,mat('#e6e2d8','wall',var=.3,scale=10))
    box(.6,-.25,0,.34,.2,.38,mat('#3f4a3a','fabric',var=.25,scale=10),.09);ring(.6,-.25,.4,.07,.015,mat('#2a3026','fabric'))
    cloth(-.9,.0,.8,.34,.34,mat('#c8b48a','fabric',var=.2),.3,.03,2,5)
    lamp(-3.3,-.5,2.5,25,'#ffb060',.8,'AREA',look=(-2.6,.6,.4));lamp(2.5,-2.2,2.8,45,'#6a80d0',1.6,'AREA',look=(.5,.5,.6))
if __name__=='__main__':run('u_room',build,(204,30,232,190),8,[('desk_lamp',(-.7,.95,1.22)),('bath',(3.0,1.85,2.45)),('window',(0,1.45,2.0))],thr=6,feather=4)
