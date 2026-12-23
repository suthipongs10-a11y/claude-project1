# หอผู้ป่วยคลินิกเอกชนเล็ก ๆ ตอนกลางคืน: สามเตียง ม่านกั้นครึ่งราง เสาน้ำเกลือ เกจออกซิเจน เก้าอี้พลาสติกข้างเตียงสาม
from blib import *
BX=(-2.35,0.0,2.2)
def bed(x,state,seed):
    r=random.Random(seed);fr=mat('#d8dee0','metal',rough=.35,var=.15);wh=mat('#e8ece8','fabric',var=.06,scale=10);sh=mat('#dfe6e2','fabric',var=.08,scale=6);bl=mat(('#5a9a9a','#6a86b0','#7aa08a')[seed%3],'fabric',var=.18,scale=8);dk=mat('#2a2e34','gloss',rough=.5);pl=mat('#b8c8c4','gloss',rough=.35,var=.12)
    w=1.06;y0,y1=-.75,1.22
    box(x,(y0+y1)/2,.42,w,y1-y0,.09,fr,.02)
    for dx in(-w/2+.06,w/2-.06):
        for y in(y0+.08,y1-.08):cyl(x+dx,y,.08,.028,.36,fr,seg=12);cyl(x+dx,y,.065,.065,.045,dk,rot=(0,90,0),seg=18)
        tube([(x+dx,y0+.1,.2),(x+dx,y1-.1,.2)],.018,fr)
    # หัวเตียง ท้ายเตียง
    for y,h in((y1+.03,1.18),(y0-.03,.9)):
        tube([(x-w/2,y,.3),(x-w/2,y,h-.08),(x-w/2+.08,y,h),(x+w/2-.08,y,h),(x+w/2,y,h-.08),(x+w/2,y,.3)],.026,fr)
        box(x,y,.62 if y<0 else .72,w-.14,.035,.24 if y<0 else .36,pl,.015)
    # ราวกันตกพับ
    for s in(-1,1):
        xx=x+s*(w/2+.035);tube([(xx,.15,.52),(xx,.15,.76),(xx,.95,.76),(xx,.95,.52)],.017,fr)
        for k in(1,2,3):tube([(xx,.15+k*.2,.52),(xx,.15+k*.2,.76)],.01,fr)
    box(x,.24,.51,w-.08,1.94,.15,wh,.065)
    def quilt(y_a,y_b,z,amp,m,drape,fold=0):
        NX,NY=34,30;V=[];F=[]
        for j in range(NY+1):
            v=j/NY;yy=y_a+(y_b-y_a)*v
            for i in range(NX+1):
                u=i/NX*2-1;e=max(0,abs(u)-.82)/.18
                xx=x+u*(w/2+.03);zz=z-drape*e*e+amp*fbm(u*2.2,yy*2.6,1.0,seed)*(1-e*.5)+amp*.45*fbm(u*6,yy*6,1,seed+4)
                V.append((xx,yy,zz))
        for j in range(NY):
            for i in range(NX):q=j*(NX+1)+i;F.append((q,q+1,q+NX+2,q+NX+1))
        o=mesh(V,F,m,True);mo=o.modifiers.new('s','SOLIDIFY');mo.thickness=.022
    if state=='made':
        quilt(y0+.02,.62,.705,.006,bl,.17)
        box(x,.66,.665,w+.02,.15,.06,sh,.025)
        box(x,1.0,.655,.68,.34,.13,wh,.065,rot=(0,0,r.uniform(-3,3)))
        box(x,y0+.3,.71,.7,.3,.05,mat('#c8d8d4','fabric',var=.12,scale=12),.02)
    else:
        quilt(y0+.02,.05,.71,.075,bl,.2)
        quilt(-.12,.28,.72,.1,mat('#4a8888','fabric',var=.2,scale=8),.14)
        a0=grp();box(0,0,0,.66,.34,.12,wh,.06);
        for i in range(6):ball(r.uniform(-.2,.2),r.uniform(-.08,.08),.11,r.uniform(.05,.09),wh,(1.8,1.1,.28))
        endgrp(a0,(x-.08,.95,.65),-17)
        for i in range(26):ball(x+r.uniform(-.38,.38),r.uniform(.3,.72),.662,r.uniform(.04,.1),sh,(r.uniform(1.4,2.6),r.uniform(.5,1),.16))
def panel(x,n,day):
    al=mat('#c8d0d0','metal',rough=.4,var=.15);wh=mat('#eef0ea','gloss',rough=.4);dk=mat('#2a3036','gloss',rough=.3)
    box(x,1.43,1.45,1.25,.06,.16,al,.02)
    for i,c in enumerate(('#3a8a4a','#d8c040','#c8ccd0')):
        xx=x-.48+i*.15;cyl(xx,1.39,1.53,.038,.02,mat(c,'gloss'),rot=(90,0,0),seg=18);cyl(xx,1.375,1.53,.012,.02,dk,rot=(90,0,0),seg=10)
    box(x+.35,1.395,1.485,.2,.012,.09,wh,.004);ball(x+.29,1.385,1.53,.012,dk);ball(x+.4,1.385,1.53,.012,dk)
    # เกจออกซิเจนกับกระบอกน้ำ
    gx=x-.48;cyl(gx,1.33,1.66,.085,.055,al,rot=(90,0,0),seg=28,bev=.01);cyl(gx,1.298,1.66,.07,.006,wh,rot=(90,0,0),seg=28)
    for k in range(9):
        a=-2.2+k*.55;tube([(gx+math.sin(a)*.05,1.293,1.66+math.cos(a)*.05),(gx+math.sin(a)*.064,1.293,1.66+math.cos(a)*.064)],.0035,dk)
    tube([(gx,1.29,1.66),(gx-.035,1.29,1.695)],.004,mat('#c83a2a','gloss'));tube([(gx,1.33,1.58),(gx,1.33,1.55)],.02,al)
    cyl(gx+.14,1.32,1.52,.042,.17,mat('#a8d8e8','glass'),seg=16);cyl(gx+.14,1.32,1.69,.045,.04,mat('#3a8a4a','gloss'),seg=16)
    tube([(gx,1.33,1.64),(gx+.14,1.32,1.73)],.011,al);tube([(gx+.14,1.31,1.52),(gx+.2,1.28,1.3),(gx+.34,1.22,1.12),(gx+.3,1.2,.85)],.006,mat('#b8e0d0','gloss'))
    # โคมหัวเตียง
    box(x,1.4,2.02,.7,.1,.07,al,.02);box(x,1.37,2.0,.6,.05,.025,mat('#eef6ff','emit',emit=.6 if day else (2.2 if n==3 else .25)),0)
    box(x+.03,1.46,2.2,.19,.015,.19,mat('#e8e4d8','wall',var=.05),.004);text(str(n),x+.03,1.448,2.245,.13,mat('#2a6a64','wall',var=0))
def curtain(x,y0,y1,ph,seed,amp,half,at=None):
    cu=mat('#7fb4a8','fabric',var=.1,scale=6,emit=.02);al=mat('#c8d0d4','metal',rough=.3)
    tube([(x,y0,2.72),(x,y1,2.72)],.016,al)
    for y in(y0,y1):tube([(x,y,2.72),(x,y,3.6)],.01,al)
    a0=grp()
    L=(y1-y0)*half;cloth(0,0,2.68,L,2.3,cu,ph,amp,6,seed)
    for i in range(14):ring(-L/2+L*i/13,0,2.7,.026,.005,al)
    e=endgrp(a0,(x,y1-L/2-.02 if at is None else at,0),90)
def build(ph=0,day=False):
    a2=2*math.pi*ph
    if day:scene(cam=(0,-5.4,2.3),look=(0,0,1.22),lens=30,sky=('#5b9ada','#dceaf0',1.0),exposure=-.35,seed=2)
    else:scene(cam=(0,-5.4,2.3),look=(0,0,1.22),lens=30,sky=('#141e42','#3c4878',.8),exposure=.4,seed=2)
    r=random.Random(19)
    mint=mat('#a8d2c0','wall',var=.09,scale=1.4);mint2=mat('#6fa898','wall',var=.14,scale=2);wht=mat('#e4e8e4','wall',var=.08,scale=3);al=mat('#c8d0d4','metal',rough=.35,var=.15)
    wx0,wx1,wz0,wz1=-1.78,-.6,1.82,2.82
    wall(1.5,-5.5,5.5,0,4.4,mint,holes=[(wx0,wz0,wx1,wz1)]);box(0,1.49,0,11,.02,1.0,mint2,0);box(0,1.47,1.0,11,.05,.07,wht,.008);box(0,1.46,0,11,.06,.1,mat('#4a6a64','wall',var=.2),.004)
    box(-3.75,0,0,.3,3.4,4.4,mint,0);box(3.75,0,0,.3,3.4,4.4,mint,0)
    tiles(-4,4,-2.6,1.5,.42,('#b8b8a8','#c0beb0','#acaea0'),'#6a6c66',rough=.14,seed=8)
    # หน้าต่างเห็นถนน
    frame(-1.19,1.5,wz0,1.18,1.0,wht,.07,2,1,.16);box(-1.19,1.38,wz0-.12,1.42,.22,.05,wht,.01)
    for i in range(14):
        leaves(-3.6+i*.3+r.uniform(-.1,.1),7.5+r.uniform(-.5,.5),1.3+r.uniform(-.2,.35),.42,.4,200,.11,('#3c6a3c','#54804a') if day else ('#10201c','#182a22'),seed=i+3)
    if day:city(y=19,x0=-12,x1=4,base=-3,hmin=5,hmax=6.8,seed=8,lit=0,color='#b0bcc8')
    else:
        stars(30,30,5,12,12,seed=2)
        for i in range(7):
            x=-3.6+i*.55+r.uniform(-.1,.1);y=9+r.uniform(-1,1)
            if i%2==0:cyl(x,y,-1,.04,3.6,mat('#141a24','metal'),seg=6);ball(x,y,2.65+i*.04,.09,mat('#ffb050','emit',emit=18))
        for x,c in((-2.9,'#ffffff'),(-2.55,'#ffffff'),(-1.5,'#ff4030'),(-1.25,'#ff4030')):ball(x,8,1.95,.06,mat(c,'emit',emit=12))
    # ม่านม้วนหน้าต่าง
    cyl(-1.19,1.38,2.93,.05,1.34,mat('#d8d4c4','fabric',var=.1),rot=(0,90,0),seg=16)
    for i,x in enumerate(BX):
        bed(x,'open' if i==2 else 'made',i);panel(x,i+1,day)
    # รางม่านและม่านกั้นครึ่ง
    curtain(-1.45,-.7,1.45,ph,1.3,.05,.38,-.2);curtain(1.04,-.7,1.45,ph,4.0,.06,.42);curtain(-3.45,-.4,1.45,ph,2.2,.03,.55)
    tube([(-3.55,-.55,2.72),(3.55,-.55,2.72)],.016,al) if False else None
    # เสาน้ำเกลือ
    def iv(x,y,ph_,drip):
        for q in range(5):a=q*1.2566+.3;tube([(x,y,.1),(x+math.cos(a)*.26,y+math.sin(a)*.26,.05)],.018,al);ball(x+math.cos(a)*.26,y+math.sin(a)*.26,.035,.035,mat('#2a2e34','gloss'))
        tube([(x,y,.1),(x,y,2.02)],.016,al)
        for s in(-1,1):tube([(x,y,2.02),(x+s*.11,y,2.04),(x+s*.13,y,1.99)],.009,al)
        box(x+.12,y,1.6,.17,.07,.3,mat('#d8f0f4','glass'),.03);box(x+.12,y,1.61,.14,.05,.17,mat('#b8e4f0','gloss',rough=.1,var=0),.02);box(x+.12,y-.037,1.72,.09,.004,.1,mat('#f0f0ea','wall',var=.1),0)
        cyl(x+.12,y,1.44,.026,.13,mat('#d8f0f4','glass'),seg=14);cyl(x+.12,y,1.57,.02,.035,mat('#3a6aa8','gloss'),seg=10);cyl(x+.12,y,1.42,.018,.022,mat('#e8ecec','gloss'),seg=10)
        tube([(x+.12,y,1.42),(x+.14,y,1.1),(x+.05,y,.8),(x-.14,y+.02,.72),(x-.3,y+.05,.7)],.006,mat('#cfe8ec','gloss'))
        if drip:
            q=(ph_*2)%1;ball(x+.12,y-.028,1.545-.085*q*q,.012,mat('#eaffff','emit',emit=2.2),(1,1,1.4))
    iv(1.52,.3,ph,True);iv(-3.1,.55,ph,False)
    # จอสัญญาณชีพบนแขนผนัง เตียงสาม
    mx,my,mz=2.95,1.22,1.62
    tube([(mx+.15,1.5,1.75),(mx+.1,1.35,1.75),(mx,my+.08,1.75)],.022,al)
    box(mx,my,mz,.56,.14,.42,mat('#d8dcd8','gloss',rough=.4,var=.1),.035)
    def mon(d,w,h):
        d.rectangle((0,0,w,h),fill='#04140f')
        for y in range(0,h,24):d.line((0,y,w,y),fill='#0c2a20',width=1)
        for x_ in range(0,w,24):d.line((x_,0,x_,h),fill='#0c2a20',width=1)
        pts=[]
        for i in range(0,200,3):
            k=(i+ph*96)%96;v=0
            if 30<=k<36:v=-10*(1-abs(k-33)/3)
            elif 40<=k<46:v=46*(1-abs(k-43)/3)
            elif 46<=k<52:v=-14*(1-abs(k-49)/3)
            elif 62<=k<76:v=12*math.sin((k-62)/14*math.pi)
            pts.append((i+6,66-v))
        d.line(pts,fill='#5affa0',width=4)
        d.line([(i+6,126-13*max(0,math.sin((i+ph*96)/96*6.283*2))) for i in range(0,200,3)],fill='#60d0ff',width=3)
        for k,c in enumerate(('#5affa0','#60d0ff')):
            for q in range(2):d.rectangle((216+q*18,44+k*66,230+q*18,72+k*66),fill=c)
    art('mon',260,160,mon,mx,my-.075,mz+.215,.49,.33,emit=1.25,rough=.15)
    ball(mx+.22,my-.075,mz+.025,.012,mat('#5affa0','emit',emit=4))
    lamp(mx,my-.3,mz+.2,3,'#60ffb0',.3,'AREA',look=(mx,my-2,mz))
    tube([(mx-.2,my,mz),(mx-.35,my-.1,1.2),(mx-.5,my-.15,.95),(mx-.6,my-.2,.75)],.005,mat('#3a4248','gloss'))
    # เก้าอี้พลาสติกว่างข้างเตียงสาม
    ch=mat('#3a78b8','gloss',rough=.35,var=.15)
    a0=grp()
    box(0,0,.43,.44,.42,.035,ch,.015)
    for sx in(-.19,.19):
        for sy in(-.18,.18):tube([(sx*.9,sy*.9,.44),(sx*1.2,sy*1.2,0)],.022,ch)
        tube([(sx,.19,.44),(sx*1.02,.23,.86)],.024,ch)
    box(0,.235,.68,.44,.035,.2,ch,.04,rot=(-6,0,0))
    for k in(-.1,0,.1):box(k,.215,.73,.05,.012,.09,mat('#24507c','gloss'),.01)
    endgrp(a0,(1.22,-.55,0),62)
    # ตู้ข้างเตียง โต๊ะคร่อม
    cab=mat('#e0d8c0','gloss',rough=.45,var=.15)
    for x,y in((-1.62,1.15),(.72,1.15)):
        box(x,y,0,.36,.4,.68,cab,.02);box(x,y-.205,.42,.3,.015,.18,cab,.006);box(x,y-.22,.5,.09,.015,.02,al,.004);box(x,y,.68,.4,.44,.03,mat('#8a9a96','gloss'),.008)
    cyl(-1.68,1.1,.71,.045,.2,mat('#a8d8f0','glass'),seg=14);cyl(-1.68,1.1,.91,.022,.03,mat('#3a6aa8','gloss'),seg=10);mug(-1.55,1.05,.71,'#d8d0bc',.04)
    plant(.72,1.15,.71,.5,4,'#e8e4d8')
    for x,y,a in((-.28,-1.05,8),):box(x,y,0,.11,.27,.035,mat('#6a7a86','gloss',rough=.6),.016,rot=(0,0,a)) if False else None
    # ประตูกับไฟทางออกสีเขียว (ไม่มีตัวอักษร)
    dm=mat('#c8c4b0','wood',var=.2,scale=3)
    box(-3.02,1.47,0,.0,.0,.0,dm)
    box(3.45,1.47,0,.58,.05,2.25,dm,.01);box(3.45,1.44,1.35,.3,.012,.55,mat('#1c2c3c' if not day else '#b8d8e8','gloss',rough=.08),0);box(3.24,1.43,1.05,.04,.03,.14,al,.008)
    for x in(3.13,3.76):box(x,1.46,0,.07,.08,2.3,wht,.008)
    box(3.45,1.46,2.3,.7,.08,.07,wht,.008)
    box(3.45,1.43,2.45,.46,.07,.19,mat('#1c3a2c','gloss'),.02);box(3.45,1.39,2.475,.38,.012,.13,mat('#18c060','emit',emit=.6 if day else 1.1),0)
    lamp(3.3,1.1,2.4,2 if not day else .6,'#40ff90',.3,'AREA',look=(3.2,0,1.2))
    # ผนัง: นาฬิกา เจลล้างมือ กล่องถุงมือ ปลั๊ก ถังขยะ
    clock(1.12,1.47,2.45,.17,1,35)
    box(-2.95,1.45,1.2,.11,.08,.24,wht,.02);box(-2.95,1.39,1.22,.04,.02,.05,mat('#3a6aa8','gloss'),.006)
    for k,c in enumerate(('#3a78b8','#8a6aa8')):box(1.04+k*.0,1.4,1.55+k*.14,.24,.11,.12,mat(c,'wall',var=.15),.012)
    for x,c in((1.0,'#c8a830'),(-1.0,'#8a9498')):cyl(x,1.25,0,.13,.34,mat(c,'gloss',rough=.4,var=.2),r2=.15,seg=24);cyl(x,1.25,.34,.155,.035,mat(c,'gloss'),seg=24,bev=.01)
    # รถเข็นเครื่องมือด้านหน้าซ้าย
    a0=grp()
    for z in(.28,.74):box(0,0,z,.62,.42,.03,al,.008);tube([(-.31,-.21,z+.07),(.31,-.21,z+.07),(.31,.21,z+.07),(-.31,.21,z+.07),(-.31,-.21,z+.07)],.01,al)
    for sx in(-.29,.29):
        for sy in(-.19,.19):tube([(sx,sy,.07),(sx,sy,.82)],.013,al);ball(sx,sy,.05,.045,mat('#2a2e34','gloss'))
    for i,(x,c,h) in enumerate(((-.2,'#e8e4d8',.14),(-.06,'#a86a3a',.19),(.06,'#e8e4d8',.11))):cyl(x,.02,.77,.045,h,mat(c,'gloss',rough=.3),seg=14,bev=.01);cyl(x,.02,.77+h,.025,.03,mat('#3a6aa8','gloss'),seg=10)
    box(.2,0,.77,.18,.28,.04,mat('#c8ccd0','metal',rough=.2),.012);box(-.12,0,.31,.26,.3,.11,mat('#e8ece8','fabric',var=.1),.035);box(.17,0,.31,.22,.28,.08,mat('#7fb4a8','fabric',var=.1),.025)
    endgrp(a0,(-3.02,-.9,0),24)
    # โคมเพดาน
    for x in(-1.2,1.2):
        box(x,.15,3.4,1.1,.34,.06,wht,.01);box(x,.15,3.385,1.0,.26,.02,mat('#eaf4ff','emit',emit=2.5 if day else .35),0)
    if day:
        lamp(-3,6,7,3.0,'#fff0d0',0,'SUN',look=(-.5,0,.6));lamp(-1.19,1.25,2.4,30,'#eef6ff',(1.1,.9),'AREA',look=(-.6,-1.2,.3))
        for x in(-1.2,1.2):lamp(x,0,3.3,34,'#f4f8ff',(1.0,.4),'AREA',look=(x,.2,0))
        lamp(0,-3.4,3.0,60,'#fff4e4',3,'AREA',look=(0,.6,.6))
    else:
        for x in(-1.2,1.2):lamp(x,0,3.3,9,'#a8c4ff',(1.0,.4),'AREA',look=(x,.2,0))
        lamp(2.2,1.05,1.95,9,'#ffdcaa',(.6,.12),'AREA',look=(2.3,.1,0));lamp(-1.19,1.35,2.35,16,'#8aa0f0',(1.0,.8),'AREA',look=(-.7,-1.0,.2))
        lamp(-3.2,-2.4,2.8,32,'#7a90e0',1.8,'AREA',look=(-1,.4,.6));lamp(2.8,-2.6,2.9,26,'#8aa0e8',1.8,'AREA',look=(1,.4,.6))
if __name__=='__main__':
    run2('u_clinic',build,(170,40,430,250),[('exit',(3.45,1.4,2.54)),('mon',(2.95,1.15,1.83)),('lampbed',(2.2,1.37,2.0)),('win',(-1.19,1.5,2.3)),('iv',(1.64,.3,1.5)),('clock',(1.12,1.47,2.45))],thr=7,feather=6)
