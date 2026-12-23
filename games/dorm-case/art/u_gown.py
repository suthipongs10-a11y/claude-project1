# ร้านครุยป้าส้ม: ราวครุยเต็มร้าน หุ่นลองชุด จักรเย็บผ้าหมุน กระจกโค้งมีไฟดวงกลม เตารีดไอน้ำ กรรไกร ด้ายหลอดสี
from u_s16lib import *
CAM=(0,-4.5,1.9);LOOK=(0,1.4,1.32)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=DAY if day else NIGHT,exposure=.35 if day else .5,seed=75);r=random.Random(15)
    wd=mat('#8a5630','wood',rough=.35,var=.3);wd2=mat('#57341f','wood',rough=.4,var=.3);gd=mat('#d8a84a','metal',rough=.22,var=.1);dk=mat('#17161a','gloss',rough=.3);wl=mat('#3f7a78','wall',var=.15,scale=2);dd=mat('#2c5654','wood',rough=.4,var=.2);X=3.1;Y=2.3
    planks(-3.4,3.4,-5,2.4,('#8a5c38','#7a5030','#98683f'),.15,rough=.2)
    wx0,wx1,wz0,wz1=1.45,2.75,1.05,2.45;wall(Y,-X,X,0,3.2,wl,holes=[(wx0,wz0,wx1,wz1)]);box(0,Y-.02,0,2*X,.03,.78,dd,0);box(0,Y-.04,.78,2*X,.05,.05,wd,.008)
    for i in range(20):
        x=-2.95+i*.31
        if not(wx0-.1<x<wx1+.1):ball(x,Y-.006,2.0+.42*((i%2)),.022,mat('#d8b860','gloss',rough=.4),(1,.2,1))
    for s in(-1,1):box(s*(X+.05),-1,0,.1,7,3.2,mat('#386c6a','wall',var=.15),0)
    box(0,-1,3.2,7,7,.08,mat('#d8ccb0','wall',var=.08),0)
    # หน้าต่าง: ซอยร้านค้า ไฟราว
    if day:box(2.1,4.2,.6,4,.05,2.4,mat('#a8c4b0','emit',emit=.9),0)
    else:city(9,-3,7,-1,2.5,4.6,3,.35,'#243058','#ffc878')
    for i in range(3):leaves(1.3+i*.75,3.3,1.15,.45,.3,150,.09,('#3c7048','#4e8a50') if day else ('#1c3a40','#2a5458'),i)
    for i in range(12):t=i/11;ball(1.35+1.5*t,Y+.35,2.42-.22*math.sin(math.pi*t),.028,mat(['#ffcf70','#ff8a6a','#8ad0ff'][i%3],'emit',emit=(1.5 if day else 7)*(.6+.4*math.sin(a2+i*1.05))))
    frame((wx0+wx1)/2,Y,wz0,wx1-wx0,wz1-wz0,wd,.07,2,2,.16);curtain(wx0-.18,wx0+.25,Y-.12,wz0-.12,wz1+.10,mat('#f0e0c0','fabric',var=.08),3,ph,.04,1);curtain(wx1-.25,wx1+.18,Y-.12,wz0-.12,wz1+.10,mat('#f0e0c0','fabric',var=.08),3,ph,.04,3);tube([(wx0-.3,Y-.12,wz1+.13),(wx1+.3,Y-.12,wz1+.13)],.016,gd)
    # ราวครุยยาวสองชั้นด้านหลัง
    cols=[('#15151c','#c8323e'),('#15151c','#d8902e'),('#1a1c2e','#2f8f86'),('#15151c','#6a5ac0'),('#1c1518','#c84a86'),('#15151c','#4a7ac8')]
    tube([(-2.95,1.75,2.42),(1.15,1.75,2.42)],.022,gd);[tube([(x,1.75,2.42),(x,1.75,3.2)],.012,gd) for x in(-2.8,-.9,1.05)]
    for i in range(13):
        x=-2.80+i*.305;c=cols[(i*5)%6]
        if i==8:tube([(x,1.75,2.42),(x+.03,1.75,2.38),(x,1.75,2.33),(x,1.75,2.27)],.006,gd);tube([(x-.17,1.75,2.19),(x,1.75,2.27),(x+.17,1.75,2.19)],.012,wd);continue
        gown(x,1.72,2.18,1.34,c[0],c[1],rz=62+r.uniform(-7,7),sway=.02*math.sin(a2+i*.8),seed=i)
    box(-.9,1.75,.28,4.1,.5,.05,wd2,.01);[cap(-2.6+i*.42,1.62,.44+.015*(i%2),r.uniform(-30,30),(0,0,0),.95,0,['#e8b84a','#f0f0e8','#c8323e'][i%3]) for i in range(9)]
    # หุ่นลองชุดสวมครุยเต็มยศ บนแท่นกลม
    mx,my=-1.75,.35;cyl(mx,my,0,.44,.10,wd,seg=40,bev=.02);cyl(mx,my,.10,.03,.75,gd,seg=16)
    loft([(1.44,mx,my,.05,.05,0,1,0),(1.56,mx,my,.05,.05,0,1,0),(1.60,mx,my,.06,.06,0,1,0),(1.66,mx,my,.02,.02,0,1,0)],wd,24);gown(mx,my,1.44,1.22,'#15151c','#c8323e',rz=8,sway=.015*math.sin(a2),seed=5,hang=False,s=1.08);cap(mx,my,1.80,24,(-5,0,0),1.15,.02*math.sin(a2))
    tube([(mx-.14,my-.13,1.48),(mx-.10,my-.20,1.15),(mx-.12,my-.24,.86)],.012,mat('#f0d860','fabric'));tube([(mx+.12,my-.13,1.50),(mx+.11,my-.19,1.22)],.012,mat('#f0d860','fabric'))
    # กระจกโค้งมีไฟ
    gx=2.55;gy=.75;k=grp();box(0,0,.10,.92,.06,1.85,gd,.03);box(0,-.035,.16,.80,.01,1.72,mat('#7d8fa0','metal',rough=.20,var=0),0);cyl(0,-.0,1.88,.40,.05,gd,rot=(90,0,0),seg=40);cyl(0,-.032,1.88,.345,.01,mat('#7d8fa0','metal',rough=.20,var=0),rot=(90,0,0),seg=40)
    for i in range(9):a=math.pi*i/8;ball(math.cos(a)*.43,-.05,1.92+math.sin(a)*.43,.036,mat('#ffe6b4','emit',emit=(5 if day else 13)*(.9+.1*math.sin(a2+i))))
    for s in(-1,1):[ball(s*.43,-.05,.55+q*.30,.036,mat('#ffe6b4','emit',emit=(5 if day else 13)*(.9+.1*math.sin(a2+q+s)))) for q in range(5)]
    endgrp(k,(gx,gy,0),-26);lamp(gx-.30,gy-.5,1.7,34 if day else 30,'#ffdca0',(.7,1.2),'AREA',look=(-.4,-.6,.9))
    # โต๊ะจักร: จักรดำลายทอง ล้อหมุน เข็มขึ้นลง ผ้าไหลผ่าน
    tx,ty=.35,-.15;box(tx,ty,.72,1.75,.72,.05,wd,.015)
    for s in(-1,1):
        for q in(-1,1):tube([(tx+s*.72,ty+q*.26,.72),(tx+s*.60,ty+q*.26,.36),(tx+s*.74,ty+q*.26,.02)],.018,dk)
        ring(tx+s*.66,ty,.36,.15,.012,dk,rot=(90,0,90))
    tube([(tx-.70,ty,.22),(tx+.70,ty,.22)],.014,dk);box(tx,ty-.04,.16,.55,.30,.02,dk,.006)
    k=grp();box(0,0,0,.52,.20,.05,dk,.015);loft([(.05,.19,0,.055,.06,0,1,0),(.18,.19,0,.045,.05,0,1,0),(.30,.18,0,.055,.055,0,1,0),(.34,.17,0,.03,.04,0,1,0)],dk,24);cyl(-.20,0,.29,.052,.40,dk,rot=(0,90,0),seg=24,bev=.02);cyl(-.20,0,.17,.030,.15,dk,seg=18);nz=.03*math.sin(a2*3);tube([(-.20,0,.19+nz*.5),(-.20,0,.065+nz*.5)],.006,gd);box(-.20,-.01,.055,.05,.05,.008,gd,.002)
    wa=a2*2;cyl(.285,0,.28,.085,.03,gd,rot=(0,90,0),seg=30);[tube([(.305,0,.28),(.305,math.cos(wa+q*math.tau/4)*.08,.28+math.sin(wa+q*math.tau/4)*.08)],.008,dk) for q in range(4)];ball(.31,math.cos(wa)*.06,.28+math.sin(wa)*.06,.014,mat('#c8323e','gloss'))
    [tube([(-.10+q*.09,-.054,.27),(-.06+q*.09,-.056,.31),(-.02+q*.09,-.054,.27)],.004,gd) for q in range(3)];cyl(-.02,0,.345,.022,.06,mat('#c8323e','fabric',var=.05),seg=16);ball(-.27,-.05,.27,.018,mat('#fff0c0','emit',emit=20));endgrp(k,(tx+.10,ty,.77),0);lamp(tx-.18,ty-.10,.98,3.2,'#ffe8b8',.05)
    # ผ้าครุยที่กำลังเย็บ ไหลลงหน้าโต๊ะ
    vs=[];fs=[];N=30;pr=[(-.03,.785),(-.18,.783),(-.33,.782),(-.40,.75),(-.43,.60),(-.45,.42),(-.47,.26)]
    for j,(dy,z) in enumerate(pr):
        for i in range(N+1):u=i/N;f=max(0,j-3)*.022;vs.append((tx-.62+u*.78,ty+dy-f*math.sin(u*22+j*.4)*1.0,z+(.012*math.sin(u*9+a2) if j<3 else 0)))
    for j in range(len(pr)-1):
        for i in range(N):p=j*(N+1)+i;fs.append((p,p+1,p+N+2,p+N+1))
    mesh(vs,fs,mat('#1a1a24','fabric',rough=.6,var=.12),True);tube([(vs[j*(N+1)][0]+.03,vs[j*(N+1)][1]-.012,vs[j*(N+1)][2]+.006) for j in range(len(pr))],.018,mat('#c8323e','fabric'))
    # ของบนโต๊ะ: กรรไกร ด้าย หมอนเข็ม สายวัด แก้ว
    for i,c in enumerate(('#c8323e','#e8b84a','#2f8f86','#6a5ac0','#f0f0e8','#c84a86')):cyl(tx+.52+(i%3)*.075,ty+.16-(i//3)*.09,.77,.026,.075,mat(c,'fabric',var=.05),seg=18);cyl(tx+.52+(i%3)*.075,ty+.16-(i//3)*.09,.845,.03,.008,wd,seg=18)
    [tube([(tx+.42,ty-.20,.78),(tx+.62,ty-.20+s*.05,.782)],.007,mat('#c8d0d4','metal',rough=.15)) for s in(-1,1)];[ring(tx+.39,ty-.20+s*.032,.78,.026,.007,mat('#c8323e','gloss'),rot=(0,0,0)) for s in(-1,1)]
    ball(tx+.72,ty-.18,.80,.055,mat('#c8323e','fabric',var=.1),(1,1,.75));[ball(tx+.72+.035*math.cos(q),ty-.18+.035*math.sin(q),.855,.008,mat(['#ffffff','#ffd040','#6ad0ff'][q%3],'gloss')) for q in range(6)]
    # โต๊ะรีด เตารีด ไอน้ำ ขวาหน้า
    ix,iy=1.75,-.85;loft([(.80,ix,iy,.62,.17,0,1,0),(.84,ix,iy,.63,.175,0,1,0)],mat('#d8c8a0','fabric',var=.12),40);tube([(ix-.35,iy,.80),(ix+.3,iy,.0)],.016,gd);tube([(ix+.35,iy,.80),(ix-.3,iy,.0)],.016,gd)
    loft([(.845,ix+.05,iy,.155,.075,0,1,0),(.90,ix+.05,iy,.145,.07,0,1,0),(.95,ix+.03,iy,.09,.045,0,1,0)],mat('#c8553d','gloss',rough=.2),30);tube([(ix-.06,iy,.93),(ix-.04,iy,1.02),(ix+.09,iy,1.01),(ix+.12,iy,.94)],.014,dk)
    for i in range(7):q=(ph+i/7)%1;mist_card(ix-.12+.07*math.sin(a2+i*2),iy+.05,.97+q*.45,.20+.22*q,.26,'#e8eef6',.55*math.sin(math.pi*q),.7,i,1.2)
    # นาฬิกา โคมผ้า พรม
    clock(-2.55,Y-.05,2.76,.17,21,40,ph*0)
    for x,y in((-1.15,.1),(1.05,.35)):sw=.04*math.sin(a2+x);hanging(x,y,3.2,.62,60 if day else 58,swing=sw,shade='#e0a040',r=.055,glow=12 if day else 26)
    loft([(.0,.2,-1.35,1.75,.62,0,1,0),(.012,.2,-1.35,1.75,.62,0,1,0)],mat('#a8403a','fabric',var=.2,scale=8),60);ring(.2,-1.35,.012,1.0,.02,mat('#e8c878','fabric'),rot=(0,0,0)).scale=(1.62,.55,.4)
    stool(.15,-.95,'#c8553d',.46,.18);plant(-2.75,-.35,0,1.35,3,'#c8a04a')
    lamp(0,-4.2,2.8,170 if day else 62,'#ffe8cc' if day else '#8aa0f0',2.4,'AREA',look=(0,1,.8));lamp(-2.5,.9,3.0,80 if day else 60,'#ffd4a0',(1.6,.3),'AREA',look=(-1.2,1.8,1))
    if day:lamp(2.1,3.0,2.4,240,'#fff0d8',(1.2,1.0),'AREA',look=(.4,-.6,.4))
LAMPS=[('h1',(-1.15,.1,2.5)),('h2',(1.05,.35,2.5)),('mir',(2.3,.4,1.5)),('sew',(.17,-.2,1.0)),('win',(2.1,2.3,1.75)),('iron',(1.7,-.85,1.0)),('man',(-1.75,.35,1.2))]
if __name__=='__main__':run2('u_gown',build,(20,0,600,350),LAMPS,thr=7,feather=8)
