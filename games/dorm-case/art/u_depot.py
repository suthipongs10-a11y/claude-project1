# โรงเก็บรถรางจันทร์เจ้า: รถจอดชาร์จ สายไฟห้อย พื้นเพิ่งล้างสะท้อนเงา สายยางขดบนผนัง โต๊ะช่าง วิทยุของยาม ไฟหมุนสีส้ม
from u_s15lib import *
CAM=(-.75,-6.3,1.75);LOOK=(.1,1.5,1.42)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=28,sky=DAY if day else NIGHT,exposure=.0 if day else .55,seed=62);r=random.Random(4)
    wl=mat('#75858a','metal',rough=.5,var=.25,scale=2);st=mat('#5c6a70','metal',rough=.42,var=.25);dk=mat('#1c2226','metal',rough=.4,var=.2);yl=mat('#d8a32c','gloss',rough=.45,var=.25);wd=mat('#6e4a2e','wood',rough=.4,var=.35);X=4.6;Y=3.4
    box(0,-.5,-.12,12,9,.12,mat('#50565c','concrete',rough=.12,var=.35,scale=1.2),0)
    # ผนังลอนเหล็ก หน้าต่างสูง โครงหลังคา
    wins=[(-3.4,2.75,-1.5,3.75),(-.95,2.75,.95,3.75),(1.5,2.75,3.4,3.75)]
    wall(Y,-X,X,0,4.6,wl,holes=wins)
    for i in range(62):
        x=-X+.075+i*.15
        for z0,z1 in(((0,2.72),(3.78,4.6)) if any(a-.05<x<b+.05 for a,_,b,_ in wins) else ((0,4.6),)):cyl(x,Y+.005,z0,.045,z1-z0,wl,seg=10)
    for a,z,b,z1 in wins:
        frame((a+b)/2,Y-.02,z,b-a,z1-z,dk,.06,4,2,.12);box((a+b)/2,Y+.5,z-.2,b-a+.6,.02,z1-z+.4,mat('#bcd8ec' if day else '#1c2f5c','emit',emit=2.2 if day else .7),0)
    if not day:
        crescent(2.7,Y+.45,3.32,.2,mat('#fff0c8','emit',emit=5))
    for s in(-1,1):
        box(s*X,-.5,0,.15,8,4.6,wl,0)
        for y in(-2.4,-.2,2):box(s*(X-.14),y,0,.2,.16,4.6,mat('#8a4a34','metal',rough=.5,var=.35),.01)
    for y in(-2.4,-.2,2):
        rd=mat('#8a4a34','metal',rough=.5,var=.35);box(0,y,4.2,9.2,.12,.16,rd,.01);box(0,y,4.62,9.2,.12,.1,rd,.01)
        for i in range(12):x=-4.2+i*.76;tube([(x,y,4.36),(x+.38,y,4.62),(x+.76,y,4.36)],.018,rd)
    box(0,-.5,4.74,9.4,8,.06,mat('#3c464c','metal',var=.2),0)
    # รางในพื้น บ่อซ่อม เส้นเหลือง
    rm=mat('#b4bec4','metal',rough=.16,var=.15)
    for y in(.0,1.2):box(0,y-.05,-.005,12,.05,.014,dk,0);box(0,y,-.005,12,.07,.02,rm,.004)
    for y in(-.75,1.95):box(0,y,.0,9.0,.09,.004,yl,0)
    for i in range(20):box(-4.4+i*.46,-1.02,.0,.22,.16,.004,yl if i%2 else dk,0,rot=(0,0,30))
    # รถราง
    k=grp();tram(lit=.75 if not day else .5,day=day,beacon=4+20*max(0,math.sin(a2*2))**3 if not day else 3);endgrp(k,(.35,.6,.0),0)
    if not day:lamp(1.95,.6,2.85,26*max(0,math.sin(a2*2))**3,'#ffa030',.1)
    # แท่นชาร์จ สายห้อยโค้ง ไฟวิ่งบนตัวแท่น
    cx,cy=-2.75,1.15;box(cx,cy,0,.62,.42,1.72,mat(CREAM,'gloss',rough=.3,var=.08),.05);box(cx,cy-.215,1.02,.44,.02,.44,dk,.02);crescent(cx,cy-.23,1.25,.12,mat(MOON,'emit',emit=2.4))
    for i in range(6):on=((ph*6-i)%6)<1.6;box(cx,cy-.22,.24+i*.115,.34,.014,.07,mat('#5ce0a0','emit',emit=5 if on else .5),.008)
    tube([(cx+.22,cy-.2,.9),(cx+.55,cy-.45,.38),(cx+.85,cy-.5,.12),(cx+1.05,cy-.62,.35),(-1.52,-.32,.62)],.035,mat('#e07a2a','gloss',rough=.4));box(-1.52,-.31,.55,.14,.12,.16,dk,.02);box(-1.52,-.38,.66,.05,.02,.03,mat('#5ce0a0','emit',emit=3+3*math.sin(a2*2)),0)
    # สายยางขดบนผนัง กับหัวฉีด หยดน้ำ แอ่งน้ำบนพื้น
    hx_,hz=-3.55,2.05;cyl(hx_,Y-.12,hz,.10,.2,dk,rot=(90,0,0),seg=20)
    for i in range(6):ring(hx_+r.uniform(-.012,.012),Y-.12-i*.028,hz-.05,.29+.016*(i%3),.026,mat('#3f8a5a','gloss',rough=.35,var=.1))
    tube([(hx_+.29,Y-.2,hz-.1),(hx_+.30,Y-.25,.6),(hx_+.4,Y-.55,.06),(hx_+1.1,Y-1.2,.03),(hx_+.9,Y-2.2,.03),(hx_+1.5,Y-3.3,.03)],.027,mat('#3f8a5a','gloss',rough=.35,var=.1));cyl(hx_+1.6,Y-3.36,.04,.034,.2,mat('#d0a040','metal',rough=.25),rot=(0,90,20),seg=14)
    cyl(hx_-.42,Y-.1,.9,.02,.2,dk,rot=(90,0,0));q=(ph*2)%1;ball(hx_-.42,Y-.21,.88-.85*q*q,.014,mat('#cfe4f8','emit',emit=.8),(1,1,2))
    wt=water_mat('#0c1624' if not day else '#4a5c68',.015,.05,3,ph)
    for k_,(x,y,rx,ry_) in enumerate(((.6,-1.55,2.0,.36),(-2.2,-.6,1.0,.3),(2.7,1.7,.9,.35),(-.9,-2.7,1.1,.3),(3.0,-.9,.8,.3))):
        n=40;f=lambda i,s:1+.4*fbm(math.cos(i*math.tau/n),math.sin(i*math.tau/n),1.5,k_*3+s);mesh([(x,y,.004)]+[(x+math.cos(i*math.tau/n)*rx*f(i,1),y+math.sin(i*math.tau/n)*ry_*f(i,2),.004) for i in range(n)],[(0,i+1,(i+1)%n+1) for i in range(n)],wt)
    cyl(3.0,.05,.0,.17,.02,dk,seg=24);[box(3.0-.12+i*.06,.05,.02,.02,.26,.01,st,0) for i in range(5)]
    # โต๊ะช่างซ้าย แผงเครื่องมือ วิทยุ กาน้ำ เก้าอี้ยาม
    tx,ty=-3.75,-.35;k=grp();box(0,0,.80,1.5,.62,.06,wd,.01);[box(a,b,0,.07,.07,.8,st,.006) for a in(-.68,.68) for b in(-.25,.25)];box(0,.02,.28,1.4,.52,.04,wd,.008)
    for i,(x,c,w,h) in enumerate(((-.45,'#c0483a',.4,.24),(.05,'#3a6a94',.36,.2),(.45,'#d8a32c',.3,.26))):box(x,.02,.32,w,.36,h,mat(c,'gloss',rough=.4,var=.2),.02);box(x,-.17,.32+h-.05,.1,.02,.03,dk,.004)
    box(-.42,.06,.86,.46,.16,.26,mat('#7a3428','wood',rough=.35,var=.2),.03);cyl(-.54,-.03,1.0,.075,.02,dk,rot=(90,0,0),seg=24);[ring(-.54,-.042,1.0,.02+i*.02,.003,st) for i in range(3)];box(-.32,-.025,1.02,.18,.012,.05,mat('#ffce80','emit',emit=3 if not day else 1.2),.004);box(-.32+.07*math.sin(a2),-.034,1.02,.008,.008,.05,mat('#d83a2a','emit',emit=2),0);cyl(-.36,-.03,.93,.022,.03,mat('#d8b870','metal',rough=.25),rot=(90,0,0),seg=16);cyl(-.27,-.03,.93,.022,.03,mat('#d8b870','metal',rough=.25),rot=(90,0,0),seg=16);tube([(-.24,.08,1.12),(-.02,.12,1.5)],.005,st)
    cyl(.18,.02,.86,.1,.17,mat('#b8c2c6','metal',rough=.2),seg=26,bev=.02);tube([(.28,.02,.92),(.38,.02,1.02)],.016,st);mug(.5,-.12,.86,'#4a88a0',.045);box(.0,-.2,.862,.2,.14,.012,mat('#ece4d0','wall',var=.05),0)
    for i in range(3):qx=.18+.02*math.sin(a2+i*2);ball(qx,.02,1.12+.09*i+.05*((ph*2+i*.3)%1),.03-.005*i,mat('#c8d4dc','emit',emit=.12),(1,.3,1.3))
    endgrp(k,(tx,ty,0),52)
    box(-X+.12,.9,1.55,.03,1.7,.9,mat('#8a6a48','wood',var=.3),.01)
    for i in range(6):z=1.8+(i%2)*.3;y=.3+i*.24;tube([(-X+.16,y,z),(-X+.16,y,z+.3)],.016,st);ring(-X+.17,y,z+.33,.035,.012,st,rot=(0,90,0))
    k=grp();box(0,0,.45,.46,.44,.05,mat('#c04a3a','gloss',rough=.35,var=.15),.03);box(0,.21,.52,.46,.04,.42,mat('#c04a3a','gloss',rough=.35,var=.15),.03);[tube([(a*.2,b*.18,.45),(a*.23,b*.21,0)],.016,st) for a in(-1,1) for b in(-1,1)];box(.02,.16,.60,.36,.10,.24,mat('#3a5a7a','fabric',var=.2),.05,rot=(10,0,8));endgrp(k,(-2.55,-1.55,0),62)
    # ล็อกเกอร์ทีม ตู้ ลังอะไหล่ ยาง กรวย
    for i in range(4):
        x=2.35+i*.0;xx=1.75+i*.42;box(xx-3.55,Y-.24,0,.40,.4,1.86,mat(['#3d6f86','#3d6f86','#b85a3c','#3d6f86'][i],'metal',rough=.42,var=.25),.01)
        [box(xx-3.55,Y-.445,1.5+q*.06,.24,.006,.016,dk,0) for q in range(4)];box(xx-3.42,Y-.45,1.0,.03,.03,.1,st,.006)
    for x,y,s in((3.85,-1.6,.5),(3.8,-1.1,.42),(3.88,-1.62,.0)):
        if s:box(x,y,0,.62,s,.46,mat('#a87c4c','wood',var=.25),.01);box(x-.32,y,.16,.012,s*.7,.12,mat('#e8dcc0','wall',var=.05),0)
    for i in range(3):ring(3.8,-.1,.1+i*.19,.27,.09,mat('#1a1b1e','fabric',var=.15),rot=(0,0,0))
    for x,y in((-1.95,-1.35),(2.9,-1.5)):cyl(x,y,.03,.14,.48,mat('#e4682a','gloss',rough=.45,var=.2),r2=.03,seg=22);box(x,y,0,.34,.34,.035,dk,.01);cyl(x,y,.25,.092,.085,mat('#efeae0','gloss'),r2=.07,seg=22)
    # ไฟหลังคา
    for i,x in enumerate((-2.4,.4,3.1)):
        cyl(x,-.4,3.72,.30,.2,mat('#2f5a62','metal',rough=.35),r2=.08,seg=30);tube([(x,-.4,3.92),(x,-.4,4.2)],.012,dk);on=(1 if i!=2 else (0 if .4<ph<.5 else .55));ball(x,-.4,3.72,.12,mat('#ffe6b8','emit',emit=(1.2 if day else 20)*on),(1,1,.6))
        if not day:lamp(x,-.4,3.6,[90,120,70][i]*on,'#ffcf90',.16)
    # ฝุ่นในลำแสง
    if not day:
        for i in range(24):ball(r.uniform(-3.4,3.6)+.1*math.sin(a2+i),r.uniform(-2,1),r.uniform(1.2,3.4)+.1*math.cos(a2+i),.007,mat('#ffe8c0','emit',emit=1.4))
        for a,z,b,z1 in wins:lamp((a+b)/2,Y-.15,(z+z1)/2,14,'#8aa8ff',(b-a,z1-z),'AREA',look=((a+b)/2,-1,.4))
        lamp(-2.5,-6,3.4,60,'#7f98e8',2.5,'AREA',look=(0,1,1))
    else:
        for a,z,b,z1 in wins:lamp((a+b)/2,Y-.15,(z+z1)/2,70,'#e4f0ff',(b-a,z1-z),'AREA',look=((a+b)/2,-1,.4))
        lamp(0,-6,3.6,260,'#fff0dc',4,'AREA',look=(0,1,1))
LAMPS=[('l1',(-2.4,-.4,3.7)),('l2',(.4,-.4,3.7)),('l3',(3.1,-.4,3.7)),('charge',(-2.75,.9,.6)),('beacon',(1.95,.6,2.6)),('radio',(-3.6,-.5,1.05)),('drip',(3.13,3.2,.5)),('cabin',(.3,-.2,1.6)),('win',(0,3.4,3.3))]
if __name__=='__main__':run2('u_depot',build,(20,30,600,340),LAMPS,thr=7,feather=8)
