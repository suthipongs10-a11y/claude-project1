# สนามถ่ายรูปหน้าหอประชุม: ซุ้มพระจันทร์ดอกไม้ ขาตั้งกล้องกับร่มไฟ ลูกโป่ง ราวไฟ โดรนลอย หอประชุมโดมไกล ๆ พุ่มศรีตรัง
from u_s16lib import *
CAM=(-.3,-7.4,2.0);LOOK=(.1,2,1.95)
def build(ph=0,day=False):
    a2=math.tau*ph
    if day:scene(cam=CAM,look=LOOK,lens=30,sky=DAY,exposure=-.15,seed=76)
    else:scene(cam=CAM,look=LOOK,lens=30,sky=NIGHT,exposure=.95,seed=76)
    r=random.Random(18);st=mat('#23262e','metal',rough=.35,var=.15);wh=mat('#f0ead8','wall',var=.08);gd=mat('#e0b04a','metal',rough=.22,var=.1);wd=mat('#8a5630','wood',rough=.4,var=.3)
    box(0,8,-.12,60,34,.12,mat('#3c6a30' if day else '#1e3a2c','fabric',var=.35,scale=3),0)
    grass(1700,(-6.5,6.5),(-6.0,3.2),lambda x,y:0,('#56903f','#68a04c','#457a36') if day else ('#2c5a42','#387050','#214a38'),(.04,.10),5,None,7,.08,ph,.025,.010)
    # หอประชุม: บันได เสา หน้าจั่ว โดม แสงข้างใน
    cx,cy=.2,15.5;wa=mat('#ece2cc' if day else '#c8bca4','wall',var=.1);box(cx,cy+2.2,0,12.5,4,3.6,wa,.03);box(cx,cy,0,8.6,1.6,.45,wh,.02);[box(cx,cy-1.0-q*.3,0,7.6,.32,.40-q*.10,wh,.01) for q in range(4)]
    for i in range(8):x=cx-3.5+i*1.0;cyl(x,cy-.45,.45,.20,2.75,wa,r2=.17,seg=24);box(x,cy-.45,3.16,.5,.5,.12,gd,.02)
    box(cx,cy-.1,3.28,8.6,1.4,.42,wa,.02);mesh([(cx-4.4,cy-.8,3.7),(cx+4.4,cy-.8,3.7),(cx,cy-.8,5.0),(cx-4.4,cy+1,3.7),(cx+4.4,cy+1,3.7),(cx,cy+1,5.0)],[(0,1,2),(3,5,4),(0,2,5,3),(1,4,5,2)],wa);moon_emblem(cx,cy-.86,4.15,.33,.6 if day else 2.2)
    for i in range(7):x=cx-3.0+i*1.0;box(x,cy+.19,.5,.62,.04,2.2,mat('#ffcf88','emit',emit=.5 if day else 3.2),0);box(x,cy+.16,.5,.04,.04,2.2,wd,0);box(x,cy+.16,1.7,.62,.04,.05,wd,0)
    for s in(-1,1):[(box(cx+s*(4.75+q*.75),cy+.17,1.2,.42,.04,1.3,mat('#ffcf88' if (q+s)%2 else '#8ab0e8','emit',emit=.4 if day else 1.8),0)) for q in range(2)]
    dm=mat('#c89a3a','metal',rough=.3,var=.15);cyl(cx,cy+2.4,3.6,1.9,.8,wa,seg=40);ball(cx,cy+2.4,4.35,1.85,dm,(1,1,.86));cyl(cx,cy+2.4,5.85,.12,.7,dm,r2=.02,seg=14);[box(cx-1.62+i*.40,cy+.62+abs(i-4)*.06,3.75,.16,.05,.5,mat('#ffcf88','emit',emit=.4 if day else 3),0) for i in range(9)]
    if not day:lamp(cx,cy-3.5,.5,560,'#ffc680',(6,.5),'AREA',look=(cx,cy,2.6));lamp(cx,cy-.6,2.9,260,'#ffc070',(6,.4),'AREA',look=(cx,cy,0));lamp(cx,cy-.4,6.8,120,'#ffd890',.5)
    # ทางเดินขึ้นหอประชุม พุ่มไม้ ต้นศรีตรังสองข้าง
    box(cx,7.0,-.02,2.2,16,.035,mat('#c8b898' if day else '#6a665e','concrete',rough=.4,var=.25),0);B=[bush(1.0,.7,700,.12,i,('#3c7a40','#569448','#2f6236') if day else ('#1f4a3a','#2c5e48','#173a30'),7) for i in range(3)]
    for i in range(9):
        for s in(-1,1):inst(B[i%3],cx+s*(1.75+.03*i),2.6+i*1.4,.32,.62,i*1.3)
    for s in(-1,1):jac(cx+s*6.3,9.5+s,0,5.2,2.6,s+5,day,1500,.04*math.sin(a2))
    for i in range(12):inst(B[i%3],-15+i*2.7+r.uniform(-.4,.4),19,1.2,2.6,r.uniform(0,6))
    ground(420,(-5.5,5.5),(-4,6),.03,5,.045,JAC if day else ('#7a62c4','#9478d8','#5e48a8'))
    petals(26,ph,(-4.5,4.5),(-1.5,3),.02,4.6,21,.045,JAC if day else ('#a890f0','#c0a8ff','#8a70d8'))
    # ซุ้มพระจันทร์วงกลม พันดอกไม้ แท่นยืน
    ax,ay,R=-1.35,1.15,1.28;zc=1.52;ring(ax,ay,zc,R,.045,gd);ring(ax,ay+.12,zc,R,.03,gd);cyl(ax,ay-.1,0,1.05,.14,wh,seg=48,bev=.02);cyl(ax,ay-.1,.14,.85,.10,mat('#8a2e34','fabric',var=.12),seg=48)
    fr=random.Random(3);cf=['#f6f0e4','#f0c4d0','#e8b84a','#c86a9a','#a486ea']
    for i in range(210):
        a=math.radians(-200+i*1.24)+fr.uniform(-.05,.05)
        if not(-3.55<a<.75):continue
        d=fr.gauss(0,.08);ball(ax+math.cos(a)*(R+d),ay-.06+fr.uniform(-.12,.08),zc+math.sin(a)*(R+d),fr.uniform(.035,.075),mat(cf[i%5],'fabric',var=.08),(1,.8,.85))
    for i in range(24):a=math.radians(-195+i*10.5);leaves(ax+math.cos(a)*R,ay+.04,zc+math.sin(a)*R,.20,.17,42,.075,('#2f7a48','#439458','#256038') if day else ('#2a6a48','#3a8058','#1f5038'),i)
    crescent(ax-.10,ay+.02,zc+.05,.78,mat(MOON,'emit',emit=.9 if day else 1.7+.2*math.sin(a2)));
    for i in range(5):a=i*1.1+.3;L=.25+.12*(i%3);x=ax+.25+.17*i;tube([(x,ay,zc+math.sqrt(max(0,R*R-(x-ax)**2))),(x,ay,zc+math.sqrt(max(0,R*R-(x-ax)**2))-L)],.004,gd);ball(x,ay,zc+math.sqrt(max(0,R*R-(x-ax)**2))-L-.03,.04,mat('#ffe0a0','emit',emit=(1.5 if day else 6)*(.65+.35*math.sin(a2+i*1.3))),(1,.4,1))
    if not day:lamp(ax,ay-.7,zc,26,'#ffd070',.5,'AREA',look=(ax,-4,.2))
    # ครุยพาดเก้าอี้สูง หมวก ช่อดอกไม้รอถ่าย
    sx,sy=.42,.75;stool(sx,sy,'#8a5630',.72,.19);cap(sx,sy,.86,20,(0,0,0),1.1,.02*math.sin(a2));bouquet(sx-.42,sy-.2,.0,3,18);bouquet(sx+.40,sy-.05,.0,8,-14)
    # กล้องบนขาตั้ง ร่มไฟ กล่องอุปกรณ์
    tx,ty=1.75,-.75;[tube([(tx,ty,1.12),(tx+math.cos(q*2.09+.5)*.42,ty+math.sin(q*2.09+.5)*.42,.02)],.017,st) for q in range(3)];cyl(tx,ty,1.05,.03,.26,st,seg=14);k=grp();box(0,0,0,.24,.15,.17,mat('#15161a','gloss',rough=.35),.025);box(0,-.0,.17,.10,.09,.05,mat('#15161a','gloss'),.015);cyl(0,.16,.085,.065,.17,st,rot=(90,0,0),seg=28,bev=.01);cyl(0,.255,.085,.055,.01,mat('#2a4a7a','gloss',rough=.03),rot=(90,0,0),seg=28);box(0,-.082,.03,.17,.01,.11,mat('#ffcf90','emit',emit=1.3),0);ball(.09,-.08,.155,.010,mat('#ff3a2a','emit',emit=2+6*max(0,math.sin(a2*2))));endgrp(k,(tx,ty,1.31),42)
    ux,uy=3.15,-.15;tube([(ux,uy,.9),(ux,uy,2.35)],.016,st);[tube([(ux,uy,.95),(ux+math.cos(q*2.09)*.36,uy+math.sin(q*2.09)*.36,.02)],.014,st) for q in range(3)]
    vs=[(0,0,0)];fs=[];N=10
    for j in range(1,5):
        t=j/4*math.radians(62)
        for i in range(N):vs.append((math.sin(t)*math.cos(i*math.tau/N)*.72,math.sin(t)*math.sin(i*math.tau/N)*.72,-(1-math.cos(t))*.72))
    for i in range(N):fs.append((0,1+i,1+(i+1)%N));fs+=[(1+(j-1)*N+i,1+j*N+i,1+j*N+(i+1)%N,1+(j-1)*N+(i+1)%N) for j in range(1,4)]
    fl_=max(0,math.sin(a2+.5))**14;u=mesh(vs,fs,mat('#fff6e6','emit',emit=(1.0 if day else 1.7)+5*fl_));u.location=(ux+.12,uy-.05,2.46);u.rotation_euler=(math.radians(38),math.radians(62),0);box(ux,uy,2.28,.12,.16,.13,st,.02);lamp(ux-.25,uy+.1,2.25,(20 if day else 45)+160*fl_,'#fff0d8',.5,'AREA',look=(ax,ay,1.2))
    box(2.55,-1.15,0,.62,.36,.32,mat('#2c3440','gloss',rough=.4,var=.2),.03);box(2.55,-1.15,.32,.62,.36,.05,mat('#c8553d','gloss',rough=.4),.02);[box(2.50+q*.10,-1.28+q*.03,.375+q*.006,.13,.09,.004,mat(['#f4ecd8','#8ab0d8','#e8c8a0'][q],'wall',var=.05),0,rot=(0,0,q*25-20)) for q in range(3)]
    # แผงรูปตัวอย่างขายรูป มีคลิปหนีบ
    bx,by=-3.75,-.35;[tube([(bx+s*.62,by,.0),(bx+s*.62,by,1.75)],.022,wd) for s in(-1,1)]
    for j in range(3):
        z=.75+j*.42;tube([(bx-.62,by,z+.30),(bx,by-.01,z+.27),(bx+.62,by,z+.30)],.004,wh)
        for i in range(4):x=bx-.45+i*.30;w_=.02*math.sin(a2+i+j);box(x+w_,by-.02,z,.21,.006,.27,mat('#f6f0e4','wall',var=.03),0,rot=(0,w_*90,0));box(x+w_,by-.026,z+.05,.17,.004,.19,mat(['#4a78b0','#6a9a58','#b06a88','#c89a4a'][(i+j)%4],'wall',var=.2),0,rot=(0,w_*90,0));ball(x+w_,by-.03,z+.15,.022,mat('#d8a67e','wall'),(1,.2,1));box(x+w_,by-.032,z+.06,.09,.004,.075,mat('#17181f','wall'),0);box(x+w_,by-.034,z+.172,.06,.004,.012,mat('#17181f','wall'),0)
    # ลูกโป่ง ราวไฟ โดรน
    for i,(x,y,z,c) in enumerate(((3.9,.9,1.9,'#d8a84a'),(4.2,.8,2.25,'#f0e6d8'),(4.45,1.0,1.75,'#8a6ad8'),(3.75,1.05,2.4,'#c86a9a'),(-3.2,1.6,2.0,'#d8a84a'),(-3.5,1.5,2.35,'#8a6ad8'),(-3.75,1.7,1.9,'#f0e6d8'))):balloon(x,y,z,c,ph,i*1.1,1.2)
    for s,(p0,p1) in enumerate((((-5.5,3.2,3.9),(.2,4.0,3.7)),((.2,4.0,3.7),(5.8,3.2,3.9)))):
        q=sag(p0,p1,.55,26,.03*math.sin(a2+s));tube(q,.008,st)
        for i in range(2,26,3):ball(q[i][0],q[i][1],q[i][2]-.06,.05,mat('#ffd890','emit',emit=(1.2 if day else 15)*(.85+.15*math.sin(a2+i))))
    if not day:[lamp(x,3.1,3.2,42,'#ffc878',.3) for x in(-3.6,-1.3,1.6,3.8)]
    for x in(-5.5,5.8):cyl(x,3.2,0,.035,3.95,st,seg=12)
    dx,dy,dz=1.35+.10*math.sin(a2),1.6,3.02+.06*math.sin(a2+1);k=grp();box(0,0,0,.26,.16,.08,mat('#e4e8ea','gloss',rough=.2),.03);ball(0,-.06,-.03,.04,mat('#10131a','gloss',rough=.05))
    for sx_,sy_ in((-1,-1),(1,-1),(-1,1),(1,1)):tube([(0,0,.05),(sx_*.24,sy_*.20,.07)],.014,st);cyl(sx_*.24,sy_*.20,.06,.02,.05,st,seg=12);p=mat('#c8d4e0','gloss',rough=.2);a=a2*2+sx_;box(sx_*.24,sy_*.20,.115,.25,.022,.004,p,0,rot=(0,0,math.degrees(a)));box(sx_*.24,sy_*.20,.115,.25,.022,.004,p,0,rot=(0,0,math.degrees(a)+45))
    on=max(0,math.sin(a2*2));ball(-.12,-.09,.03,.018,mat('#ff3a2a','emit',emit=3+22*on));ball(.12,-.09,.03,.018,mat('#58f08a','emit',emit=3+22*(1-on)));e=endgrp(k,(dx,dy,dz),12);e.rotation_euler=(0,.10*math.cos(a2),math.radians(12))
    if not day:lamp(dx,dy-.3,dz-.1,1.5,'#ff8a70',.05);stars(80,60,12,34,38,9);ball(-13,55,21,1.5,mat('#fff2cc','emit',emit=3.2));ball(-12.4,54,21.35,1.34,mat('#111a3a','emit',emit=.8))
    lamp(-4,-7,5.5,420 if day else 260,'#fff0d8' if day else '#7f98f0',3.0,'AREA',look=(0,1,1.2))
    if day:s=bpy.data.lights.new('sun','SUN');s.energy=3.4;s.color=hx('#fff0d0');s.angle=.02;o=bpy.data.objects.new('sun',s);bpy.context.collection.objects.link(o);o.rotation_euler=(math.radians(48),0,math.radians(-28))
LAMPS=[('arch',(-1.35,1.15,1.6)),('umb',(3.2,-.2,2.4)),('drone',(1.35,1.6,3.0)),('dome',(.2,15,4.6)),('hall',(.2,15,1.8)),('str1',(-2.6,3.6,3.3)),('str2',(3.0,3.6,3.3)),('cam',(1.75,-.75,1.4))]
if __name__=='__main__':run2('u_lawn',build,(10,0,620,350),LAMPS,thr=7,feather=8)
