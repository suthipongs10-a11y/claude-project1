# ป้อมยามและจอกล้องวงจรปิด
from blib import *
def feed(k,ph):# ภาพกล้องแบบนามธรรม ไม่มีเหตุการณ์ให้อ่าน
    def draw(d,w,h):
        r=random.Random(40+k);base=[(70,104,110),(62,92,118),(84,104,90),(90,96,108)][k];C=lambda m:tuple(min(255,int(c*m)) for c in base)
        d.rectangle((0,0,w,h),fill=C(.55))
        if k==0:# โถงทางเดิน
            d.polygon([(0,h),(w,h),(w*.62,h*.45),(w*.38,h*.45)],fill=C(1.1));d.rectangle((w*.38,h*.2,w*.62,h*.45),fill=C(.8))
            for i in range(1,4):
                t=i/4
                for s in(-1,1):
                    x=w/2+s*w*(.12+.34*t);d.rectangle((x-6-8*t,h*(.42-.28*t),x+6+8*t,h*(.5+.4*t)),fill=C(.85-.1*i))
        elif k==1:# ลานจอดรถ
            d.rectangle((0,h*.35,w,h),fill=C(.9))
            for i in range(6):d.line((w*.08+i*w*.17,h*.5,w*(-.05)+i*w*.22,h),fill=C(1.5),width=3)
            for i in(0,1,3,4):d.rounded_rectangle((w*.1+i*w*.17,h*.34,w*.23+i*w*.17,h*.56),6,fill=C(.5+.18*i))
        elif k==2:# บันได
            for i in range(9):
                y=h-i*h*.095;d.rectangle((w*.12+i*13,y-h*.09,w*.82+i*4,y),fill=C(.7+.07*(i%2)));d.line((w*.12+i*13,y-h*.09,w*.82+i*4,y-h*.09),fill=C(1.5),width=2)
            d.line((w*.1,h*.7,w*.75,h*.05),fill=C(1.6),width=4)
        else:# หน้าตึก
            d.rectangle((w*.1,h*.1,w*.9,h*.75),fill=C(.85))
            for i in range(5):
                for j in range(3):d.rectangle((w*.14+i*w*.155,h*.15+j*h*.19,w*.22+i*w*.155,h*.28+j*h*.19),fill=C(1.7 if r.random()<.3 else .45))
            d.rectangle((0,h*.75,w,h),fill=C(1.1))
        # เส้นกวาดและสัญญาณรบกวน เปลี่ยนตามจังหวะ
        yy=int(((ph+k*.23)%1)*h)
        for y in range(0,h,4):d.line((0,y,w,y),fill=C(.45),width=1)
        d.rectangle((0,yy,w,yy+5),fill=C(1.35))
        q=random.Random(int(ph*8)*13+k)
        for i in range(35):x,y=q.randrange(w),q.randrange(h);d.rectangle((x,y,x+3,y+1),fill=C(q.uniform(.6,1.8)))
        f=ImageFont.truetype(TH,20);d.text((8,4),'CAM %02d'%(k+1),font=f,fill=(220,235,230));d.text((w-92,h-26),'00:%02d:%02d'%(14,int(ph*8)+10),font=f,fill=(220,235,230))
        if int(ph*8)%2==0:d.ellipse((w-22,8,w-10,20),fill=(230,70,60))
    return draw
def build(ph=0):
    scene(cam=(0,-5.2,2.05),look=(0,0,1.36),lens=33,sky=('#0b1028','#2a3050',.4),exposure=.8)
    pl=mat('#6f7a72','wall',var=.3,scale=1.6)
    wall(1.4,-5,5,0,4.2,pl,holes=[(1.25,1.3,3.65,2.85)]);tiles(-5,5,-2.4,1.4,.45,('#5a5a56','#55534e','#626058'),'#2a2a28')
    box(0,1.37,0,.02,.02,.0,pl);
    for x0,x1 in((-5,1.18),(3.72,5)):box((x0+x1)/2,1.37,0,x1-x0,.04,.95,mat('#46564e','wall',var=.4,scale=2),0);box((x0+x1)/2,1.36,.95,x1-x0,.05,.06,mat('#3a2e22','wood'))
    # หน้าต่างเห็นไม้กั้นรถ
    frame(2.45,1.4,1.3,2.4,1.55,mat('#3a4248','metal',var=.2),.08,3,1,.16)
    box(3,7,-.1,12,11,.05,mat('#2a2e36','concrete',rough=.35,var=.4),0)
    for i in range(12):a=i*.34;box(1.2+a,3.2,1.62,.34,.1,.13,mat('#d9d6cc' if i%2 else '#c0433a','gloss',rough=.5,var=.1),.01)
    box(1.1,3.2,0,.34,.34,1.78,mat('#c8a43a','gloss',rough=.5,var=.25),.04);box(5.2,3.2,0,.12,.12,1.7,mat('#4a4e55','metal'))
    for x in(1.8,2.6,3.6):box(x,3.9,0,.05,.05,.0,pl)
    city(y=14,x0=-4,x1=14,base=-1,hmin=2.5,hmax=4.6,seed=8,lit=.28,color='#1c2642')
    tree(4.6,7,3.0,.9,5);cyl(3.55,5,0,.05,2.95,mat('#2c3036','metal'),seg=10);tube([(3.55,5,2.95),(3.15,4.8,3.0)],.03,mat('#2c3036','metal'));ball(3.1,4.8,2.93,.09,mat('#ffc070','emit',emit=25));lamp(3.05,4.6,2.8,700,'#ffa448',.1)
    lamp(1.6,2.2,3.0,35,'#8aa8f0',.6)
    # จอกล้อง 4 จอบนแขน
    bz=mat('#16181c','gloss',rough=.4,var=.1)
    for i,(x,z) in enumerate(((-2.45,2.2),(-.99,2.2),(-2.45,1.32),(-.99,1.32))):
        box(x,1.2,z,1.36,.1,.82,bz,.02);art('cam%d'%i,320,192,feed(i,ph),x,1.14,z+.42,1.25,.72,emit=1.5,rough=.3);ball(x+.6,1.14,z+.025,.012,mat('#5dff9a','emit',emit=6))
    box(-1.72,1.33,1.1,.12,.12,2.0,mat('#2a2e33','metal'));lamp(-1.72,.55,1.9,20,'#86c8d8',1.4,'AREA',look=(-1.72,-1,1.2))
    # โต๊ะ
    top=mat('#7a5232','wood',var=.3);sd=mat('#4a3a2c','wood',var=.3)
    box(-1.45,.55,.82,3.9,1.0,.08,top,.02)
    for x in(-3.3,.4):box(x,.55,0,.08,.9,.82,sd)
    box(-.15,.6,.1,.9,.8,.72,sd,.015)
    for z in(.2,.44,.62):box(-.15,.19,z,.78,.02,.16,top,.008);box(-.15,.17,z+.07,.2,.02,.025,mat('#b8a878','metal'))
    # สมุดบันทึกเปิด
    for s in(-1,1):
        box(-1.55+s*.27,.3,.9,.52,.42,.025,mat('#e6dfca','wall',var=.06),.006,rot=(0,s*-3,0))
        for i in range(9):box(-1.55+s*.27,.15+i*.037,.928,.42,.006,.002,mat('#57607a','wall',var=0),0)
    box(-1.55,.3,.89,1.12,.46,.012,mat('#5a2a24','fabric',var=.2),.004);tube([(-1.2,.14,.94),(-.98,.3,.94)],.012,mat('#2a3a8a','gloss'))
    # กระติกน้ำร้อน แก้ว วิทยุ พวงกุญแจ
    cyl(-2.75,.45,.9,.14,.46,mat('#8a2c2a','metal',rough=.3,var=.15),seg=28,bev=.02);cyl(-2.75,.45,1.36,.11,.07,mat('#c8ccd0','metal',rough=.25),seg=24);cyl(-2.75,.45,1.43,.085,.08,mat('#c8ccd0','metal',rough=.25),seg=24);ring(-2.6,.45,1.15,.1,.018,mat('#c8ccd0','metal'))
    mug(-2.35,.25,.9,'#d8d0bc',.07);mug(.15,.35,.9,'#3f6f8a',.06)
    box(-3.15,.6,.9,.3,.14,.2,mat('#2c3038','gloss'),.02);tube([(-3.25,.6,1.1),(-3.3,.6,1.55)],.008,mat('#aab0b6','metal'))
    box(-.55,.5,.9,.1,.07,.24,mat('#1c1e22','gloss'),.015);cyl(-.52,.5,1.14,.012,.12,mat('#1c1e22','gloss'),seg=8);ball(-.55,.46,1.08,.012,mat('#5dff9a','emit',emit=8))
    ring(-.75,.15,.91,.05,.008,mat('#c8b060','metal'),rot=(0,0,0));box(-.66,.12,.9,.1,.03,.012,mat('#c8b060','metal'))
    pile(-.15,.75,.9,4,.34,.26,.025,['#e6e2d6','#c9b17a','#8fa0b8'],3,.02,5)
    # โคมตั้งโต๊ะ
    cyl(.28,.85,.9,.11,.03,mat('#23262a','metal'));tube([(.28,.85,.93),(.4,.9,1.42),(.12,.6,1.62)],.018,mat('#23262a','metal'));cyl(.1,.55,1.5,.14,.14,mat('#2f5a46','gloss',rough=.35),r2=.07,seg=24);ball(.1,.55,1.51,.05,mat('#ffd9a0','emit',emit=25));lamp(.1,.55,1.44,70,'#ffa850',.07)
    # เก้าอี้ยาม
    ch=mat('#2b3348','fabric',var=.25,scale=10)
    box(-1.75,-.5,.5,.58,.55,.11,ch,.05,rot=(0,0,14));box(-1.82,-.76,.72,.54,.1,.5,ch,.06,rot=(-6,0,14));cyl(-1.75,-.5,.1,.04,.4,mat('#8a9096','metal'),seg=10)
    for i in range(5):a=i*1.2566+.4;tube([(-1.75,-.5,.12),(-1.75+math.cos(a)*.34,-.5+math.sin(a)*.34,.05)],.025,mat('#22252a','metal'));ball(-1.75+math.cos(a)*.34,-.5+math.sin(a)*.34,.035,.04,mat('#101114','gloss'))
    # ตู้กุญแจ เปิดฝา
    kc=mat('#8f969a','metal',rough=.45,var=.25);box(1.55,1.34,.28,1.0,.08,.86,mat('#3c3026','wood',var=.3));
    for x in(1.04,2.06):box(x,1.29,.26,.04,.12,.9,kc)
    for z in(.24,1.14):box(1.55,1.29,z,1.06,.12,.04,kc)
    box(2.34,1.13,.28,.5,.03,.86,kc,.008,rot=(0,0,-35))
    br=mat('#c9a860','metal',rough=.3)
    for j in range(3):
        for i in range(6):
            x=1.14+i*.165;z=.95-j*.25
            tube([(x,1.3,z+.08),(x,1.25,z+.08)],.008,br)
            if (i*3+j)%7:ring(x,1.25,z+.05,.03,.006,br);box(x,1.25,z-.09,.022,.01,.11,br if (i+j)%3 else mat('#b8bec4','metal'),.003);box(x+.015,1.25,z-.02,.05,.012,.06,mat(BOOKC[(i+j*2)%10],'gloss'),.008)
    # ของบนผนัง
    clock(.35,1.36,2.75,.22,0,15);paper(.35,1.37,1.75,.5,.66,'#e8e2d0',8,2,5,'#a83a30');paper(.86,1.37,1.5,.28,.36,'#c9d8e4',5,-6,6,'#3a6a9a')
    art('cal',200,240,lambda d,w,h:(d.rectangle((0,0,w,h),fill='#e8e4d8'),d.rectangle((0,0,w,52),fill='#9a3a34'),[d.text((18+i%7*25,66+i//7*30),str(i+1),font=ImageFont.truetype(TH,19),fill='#33333c') for i in range(31)]),.92,1.37,2.42,.46,.55)
    box(-3.55,1.36,1.35,.5,.14,.04,sd)
    for i,c in enumerate(('#c8782e','#3a5a7a','#2a2e34')):box(-3.72+i*.17,1.32,1.39,.13,.1,.22,mat(c,'gloss',rough=.4),.03)
    ball(3.95,1.2,2.2,.17,mat('#e8e2d2','gloss',rough=.35),(1,1,.75));cyl(3.95,1.2,2.12,.2,.025,mat('#e8e2d2','gloss'))
    box(-.6,.3,3.55,1.5,.16,.07,mat('#b8c0c8','metal'));box(-.6,.3,3.52,1.4,.1,.03,mat('#dfeeff','emit',emit=3));lamp(-.6,.1,3.35,28,'#cfe0ff',(1.4,.2),'AREA',look=(-.6,.5,0))
    lamp(2.4,-.2,2.6,28,'#ffa850',.5,'AREA',look=(1.6,1.4,.8));lamp(-3.6,-1.2,2.2,30,'#ffb45e',.8,'AREA',look=(-2,.4,.8));lamp(3,-2,2.8,30,'#6a80d0',1.5,'AREA',look=(1,.5,.8))
if __name__=='__main__':run('u_guard',build,(26,18,268,166),8,[('street',(3.1,4.8,2.93)),('desk_lamp',(.1,.55,1.5)),('monitors',(-1.72,1.14,2.15)),('tube',(-.6,.3,3.5))],thr=6,feather=4)
