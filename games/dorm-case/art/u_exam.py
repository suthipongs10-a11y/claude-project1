# ห้องสอบ 4-12: โต๊ะเดี่ยว 48 ตัว แปดคอลัมน์หกแถว
from blib import *
def desk(x,y,seed):
    r=random.Random(seed);a=r.uniform(-3,3);top=mat(r.choice(['#b98a52','#a87a48','#c29660']),'wood',var=.25,rough=.35);st=mat('#4a5260','metal',var=.2)
    box(x,y,.7,.62,.46,.045,top,.012,rot=(0,0,a));box(x,y+.02,.58,.54,.36,.02,st,0)
    for dx in(-.27,.27):
        for dy in(-.19,.19):tube([(x+dx,y+dy,0),(x+dx,y+dy,.7)],.018,st)
    s=mat(r.choice(['#3d5a66','#44606c','#385260']),'gloss',rough=.45,var=.2)
    cx,cy=x+r.uniform(-.04,.04),y-.42+r.uniform(-.07,.04);box(cx,cy,.43,.4,.36,.035,s,.015,rot=(0,0,a*2));box(cx,cy-.17,.66,.4,.035,.19,s,.02,rot=(0,0,a*2))
    for dx in(-.17,.17):tube([(cx+dx,cy-.17,0),(cx+dx,cy-.17,.72)],.015,st);tube([(cx+dx,cy+.15,0),(cx+dx,cy+.15,.43)],.015,st)
    if r.random()<.55:box(x+r.uniform(-.1,.05),y,.746,.2,.28,.004,mat('#ece8da','wall',var=.05),0,rot=(0,0,r.uniform(-14,14)))
    if r.random()<.3:tube([(x+.14,y-.08,.752),(x+.21,y+.09,.752)],.009,mat(r.choice(['#d8a830','#2a4a8a','#22242a']),'gloss'))
    # ป้ายเลขที่นั่ง
    box(x-.23,y-.16,.746,.09,.07,.004,mat('#e8d88a','wall',var=0),0)
def board(d,w,h):
    d.rectangle((0,0,w,h),fill='#2c4a3c')
    r=random.Random(3)
    for i in range(260):x,y=r.randrange(w),r.randrange(h);d.line((x,y,x+r.randrange(10,80),y+r.randrange(-3,4)),fill=(58,92,76),width=r.randrange(2,9))
    f=ImageFont.truetype(TH,66,layout_engine=ImageFont.Layout.RAQM);g=ImageFont.truetype(TH,44,layout_engine=ImageFont.Layout.RAQM);c='#dfe8da'
    d.text((w/2,62),'สอบปลายภาค',font=f,fill=c,anchor='mm');d.text((w/2,142),'09.00 - 12.00',font=g,fill=c,anchor='mm')
    d.text((60,200),'48',font=g,fill='#e8d890');d.line((140,226,420,226),fill=c,width=5);d.line((60,276,500,276),fill=c,width=5)
    d.rectangle((w-300,196,w-60,290),outline=c,width=4)
    for i in range(1,4):d.line((w-300+i*60,196,w-300+i*60,290),fill=c,width=3)
def build(ph=0):
    scene(cam=(0,-5.3,4.1),look=(0,.7,.95),lens=28,sky=('#4a4a86','#f0985a',.9),exposure=.25)
    pl=mat('#b8ad92','wall',var=.15,scale=1.4)
    tiles(-5.6,5.6,-2.6,4.6,.55,('#8a8478','#827c70','#928c80'),'#4c483f',rough=.22)
    # ผนังหลัง
    wall(4.5,-5.2,5.2,0,3.6,pl);box(0,4.47,0,10.4,.05,.9,mat('#6d7b6e','wall',var=.3,scale=2),0);box(0,4.45,.9,10.4,.05,.05,mat('#5a3e28','wood'))
    box(0,4.46,.98,4.6,.06,1.56,mat('#7a5434','wood',var=.3),.02);art('gb',1100,370,board,0,4.42,1.76,4.45,1.43,rough=.6)
    box(0,4.38,.93,4.4,.16,.035,mat('#7a5434','wood'))
    for i,c in enumerate(('#e8e4da','#e8d070','#e8e4da','#d89090')):cyl(-1.2+i*.17,4.34,.98,.014,.09,mat(c,'wall',var=0),rot=(0,90,0),seg=8)
    box(1.3,4.36,.965,.24,.08,.06,mat('#4a3a30','fabric'),.012)
    clock(3.15,4.44,2.38,.28,17,45)
    # ลูกตุ้มนาฬิกา: กล่องไม้ใต้หน้าปัด
    wd=mat('#5a3a24','wood',var=.35);box(3.15,4.47,1.18,.4,.04,.82,wd,.012);box(3.15,4.44,1.25,.3,.01,.68,mat('#1e1812','wall',var=0),0)
    for x in(2.98,3.32):box(x,4.42,1.18,.05,.1,.82,wd)
    box(3.15,4.42,1.16,.46,.14,.06,wd)
    a=math.sin(ph*2*math.pi)*.3;bx,bz=3.15+math.sin(a)*.56,1.95-math.cos(a)*.56;br=mat('#d8b050','metal',rough=.22,var=0)
    tube([(3.15,4.4,1.95),(bx,4.4,bz)],.012,br);cyl(bx,4.38,bz,.1,.03,br,rot=(90,0,0),seg=28)
    paper(-3.1,4.47,1.55,.55,.75,'#e8e2d0',9,0,3,'#a83a30');paper(-3.8,4.47,1.75,.4,.55,'#d0dce6',6,3,4,'#3a6a9a')
    thai('ห้อง 4-12',-3.45,4.44,2.65,.2,'#2a2620')
    # โต๊ะครู
    tw=mat('#6e4a2e','wood',var=.3);box(-3.2,3.6,.78,1.4,.65,.06,tw,.015);box(-3.2,3.3,.1,1.3,.04,.68,tw)
    for x in(-3.85,-2.55):box(x,3.6,0,.06,.6,.78,tw)
    pile(-3.55,3.6,.84,5,.34,.25,.028,['#d8c090','#c8a868','#e6e2d6'],4,.02,6);mug(-2.75,3.45,.84,'#3f6f8a',.06);box(-3.05,3.55,.84,.26,.19,.05,mat('#8a3a34','fabric'),.008)
    cyl(4.5,4.1,0,.22,.48,mat('#4a6a58','metal',var=.3),r2=.26,seg=24)
    # ผนังซ้าย-ขวา: หน้าต่างสูงรับแสงเย็น
    fm=mat('#5c4632','wood',var=.3)
    for i in range(5):
        y=-1.6+i*1.45
        box(-5.2,y,0,.2,.45,3.6,pl,0);box(-5.2,y+.72,0,.2,1.0,.95,pl,0);box(-5.2,y+.72,2.95,.2,1.0,.65,pl,0)
        box(-5.1,y+.72,.93,.14,1.06,.05,fm);box(-5.16,y+.72,.95,.05,.045,2.0,fm);box(-5.16,y+.72,2.25,.05,1.0,.045,fm)
        box(5.2,y,0,.2,1.45,3.6,pl,0)
    box(-5.2,4.4,0,.2,.6,3.6,pl,0)
    # พัดลมผนัง สวิตช์ หลอดไฟเพดาน
    for x in(-2.6,0,2.6):
        for y in(.6,3.0):box(x,y,3.75,1.2,.14,.06,mat('#e8eef4','emit',emit=1.6),.01)
    for x,y in((5.0,1.2),(5.0,3.3)):
        cyl(x,y,2.4,.3,.05,mat('#8a9aa4','metal'),rot=(0,90,0),seg=24);ring(x-.06,y,2.4,.34,.012,mat('#c8ccd0','metal'),rot=(0,90,0))
    # โต๊ะ 8 x 6
    n=0
    for j in range(6):
        for i in range(8):desk(-3.78+i*1.08,-1.15+j*.86+0.05,n*7+3);n+=1
    # ของที่ลืมไว้
    box(-.6,-1.1,0,.3,.2,.32,mat('#44506a','fabric',var=.3),.08);box(2.7,1.3,0,.28,.2,.3,mat('#8a5a3a','fabric',var=.3),.08)
    lamp(-12,-.5,6.2,5,'#ff9648',0,'SUN',look=(-2,1.0,.4));bpy.context.scene.collection.objects and None
    lamp(0,1.5,3.6,45,'#aab8ff',(5,3),'AREA',look=(0,1.5,0));lamp(3.8,-3,3.5,60,'#6a80e0',2,'AREA',look=(1,0,.5));lamp(0,3.2,3.3,30,'#ffd8a8',1.5,'AREA',look=(0,4.5,1.8))
if __name__=='__main__':run('u_exam',build,(450,54,60,62),8,[('window_sun',(-5.1,1.3,2.0)),('clock',(3.15,4.4,2.38)),('pendulum',(3.15,4.38,1.4)),('board_fill',(0,4.4,2.4))],thr=8,feather=3)
