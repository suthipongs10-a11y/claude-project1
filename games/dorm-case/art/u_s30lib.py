# ของใช้ร่วมซีซั่น 6 (s30–s33): รถนอนสายเก่า ม่าน เตียงสองชั้น บันไดเหล็ก หน้าต่างรถที่ข้างนอกวิ่งผ่าน ราง ตู้รถด้านนอก หมอก
from u_s29lib import *
from u_s15lib import rails
from u_s16lib import curtain,valance,flame
from u_s14lib import banker
from u_s21lib import hills,key
from u_s24lib import crate
from u_s19lib import shoes
CR='#a8242c';GR='#2f6a4c';BL='#2c4a86'
def ycur(x,y0,y1,z0,z1,m,folds=8,ph=0,amp=.035,seed=0,gather=0):
    # ม่านขนานกับแนวรถ
    k=grp();curtain(y0,y1,0,z0,z1,m,folds,ph,amp,seed,gather);return endgrp(k,(x,0,0),90)
def ladder(x,y,z0,z1,w=.34,n=5,lean=0,m=None):
    # บันไดเหล็กขึ้นเตียงบน ห้าขั้น
    k=grp();st=m or mat('#aab0b2','metal',rough=.28,var=.22);[tube([(q*w/2,0,z0),(q*w/2,0,z1),(q*w/2,.10,z1+.07)],.016,st) for q in(-1,1)]
    for i in range(n):
        z=z0+(i+.8)*(z1-z0)/n;box(0,-.012,z,w,.055,.018,st,.004);[box(0,-.034+q*.018,z+.018,w-.05,.006,.004,mat('#6a7074','metal',rough=.5),0) for q in range(3)]
    e=endgrp(k,(x,y,0));e.rotation_euler[0]=math.radians(-lean);return e
def passing(ph,y,z=0,day=False,sp=3.2,n=9,lights=1,seed=4,speed=1,kind='wood',hill=1):
    # ข้างนอกหน้าต่าง วิ่งผ่านแล้ววนกลับเนียน (แนวใกล้เลื่อน 3 ช่วงต่อรอบ แนวไกลเลื่อน 1 ช่วง) ห่างกล้องอย่างน้อย y
    r=random.Random(seed);C=('#4a7a48','#5c8c50','#3a6640') if day else ('#16283a','#1c3246','#101e2e');T=[bush(1.0+.2*i,.95+.15*i,620,.15,seed+i,C,6,.5) for i in range(3)]
    if hill:box(0,y+40,z-1.2,220,90,.1,mat('#7a9a58' if day else '#142232','fabric',var=.3,scale=.3,emit=.04),0);hills(day,z+.2,None,3)
    o1=-(ph*speed)%1*3*sp;o2=-(ph*speed)%1*sp*.9
    if kind=='wood':
        for i in range(-n,n+3):k=i%3;inst(T[k],i*sp+o1,y+(.5,0,.9)[k],z-.35*k-.3,(1.35,1.0,1.7)[k],i%3*70)
    for i in range(-2*n,2*n+2):inst(T[(i%2)],i*sp*.9/2*(1)+(o2 if i%2==0 else o2),y+9+(i%2)*1.2,z-.4,1.5+.4*(i%2),(i%2)*90)
    tk=mat('#6a5a48' if day else '#0c141e','wood',var=.2);po=-(ph*speed)%1*6*sp
    for i in range(-2,4):x=i*6*sp+po;cyl(x,y+3.2,z-1,.08,6.2,tk,seg=10);box(x,y+3.2,z+4.6,1.2,.08,.08,tk,0)
    [tube([(-60,y+3.2,z+4.7+q*.0),(60,y+3.2,z+4.7)],.014,tk) for q in(0,)]
    if lights and not day:[ball(i*sp*.9*4+o2*4+r.uniform(-1,1)*0,y+17,z+.5+(i%2)*.5,.13,mat(('#ffc070','#ffe0a8')[i%2],'emit',emit=9)) for i in range(-5,8)]
def tcar(ph,cur=CR,y0=-5,y1=12.4,day=False,bays=7,lit=1,seed=3,closed=(),sway=1,open_=()):
    # ข้างในตู้นอน มองตามแนวรถ เตียงสองชั้นสองฝั่ง ม่าน หลังคาโค้ง ไฟแถวกลาง ประตูกระจกปลายตู้
    r=random.Random(seed);a2=math.tau*ph;W=1.72;A=.62;cr=mat('#d8cdb0' if not day else '#e4dcc4','gloss',rough=.42,var=.12);wd=mat('#6a4028','wood',rough=.3,var=.28);st=mat('#b0b6b8','metal',rough=.25,var=.15);cm=mat(cur,'fabric',rough=.75,var=.20,scale=7);cd=mat('#7a1a22' if cur==CR else cur,'fabric',rough=.8,var=.2);L=y1-y0;ym=(y0+y1)/2
    # พื้นเสื่อน้ำมัน แถบกลาง
    box(0,ym,-.05,2*W,L,.05,mat('#5a4a3e','tile',rough=.22,var=.25,scale=2),0);box(0,ym,0,A*1.35,L,.006,mat('#7a2a2c' if cur==CR else '#3a5a4a','fabric',rough=.7,var=.18,scale=6),0);[box(q*A*.70,ym,.004,.025,L,.006,mat('#d8b468','fabric',var=.1),0) for q in(-1,1)]
    # หลังคาโค้ง
    n=14;V=[];F=[]
    for i in range(n+1):a=math.pi*i/n;V+=[(W*math.cos(a),y0,2.30+.48*math.sin(a)),(W*math.cos(a),y1,2.30+.48*math.sin(a))]
    mesh(V,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n)],cr,True);by=(y1-.4-0)/bays;[tube([(W*.99*math.cos(math.pi*i/12),j*by,2.29+.47*math.sin(math.pi*i/12)) for i in range(13)],.014,wd) for j in range(-1,bays+1)]
    for q in(-1,1):
        box(q*(W+.02),ym,0,.05,L,2.32,cr,0);box(q*A,ym,2.18,.05,L,.05,wd,.008);tube([(q*(A-.01),y0,2.13),(q*(A-.01),y1,2.13)],.011,st);tube([(q*(A-.01),y0,1.36),(q*(A-.01),y1,1.36)],.011,st);box(q*A,ym,1.38,.06,L,.10,wd,.010);box(q*A,ym,0,.05,L,.40,wd,.010);box(q*(A+.5),ym,.40,.98,L,.05,mat('#8a3038','fabric',var=.2),.01);box(q*(A+.5),ym,1.42,.98,L,.04,wd,0)
        for j in range(-2,bays):
            ya=j*by+.05;yb=(j+1)*by-.05;box(q*(A+.02),j*by,0,.07,.07,2.3,wd,.010)
            for lv,(z0,z1) in enumerate(((.44,1.34),(1.50,2.11))):
                g=(q,j,lv);op=g in open_;s=seed+j*3+lv*7+q
                if op:ycur(q*A,ya,ya+(yb-ya)*.42,z0,z1,cm,5,ph,.040,s);box(q*(A+.45),(ya+yb)/2,z0+.02,.80,yb-ya-.1,.12,mat('#e8e4d8','fabric',var=.08),.04);box(q*(A+.45),yb-.25,z0+.14,.5,.34,.12,mat('#f4f0e6','fabric',var=.05),.05)
                else:ycur(q*A,ya,yb,z0,z1,cm,9,ph,.030*sway,s)
                if (lit and r.random()<.30) or op:lamp(q*(A+.55),(ya+yb)/2+.3,z1-.16,5.5,'#ffbe78',.08)
            box(q*(A-.012),ya+.35,1.395,.018,.13,.07,mat('#e8dcb8','gloss',rough=.3),.004);k=grp();[tube([(0,w_*.13,.44),(0,w_*.13,1.52)],.012,st) for w_ in(-1,1)];[box(0,0,.52+i*.21,.03,.26,.014,st,.003) for i in range(5)];(j%2==0) and endgrp(k,(q*(A-.045),j*by+.24,0)) if j%2==0 else endgrp(k,(q*(A-.045),40,-9))
    # รองเท้าใต้เตียง กระเป๋า
    for i in range(8):q=r.choice((-1,1));shoes(q*(A-.10),.4+i*1.25+r.uniform(-.2,.2),.006,rz=90*q+r.uniform(-15,15),s=1.0,c=r.choice(('#3a2016','#1c1c22','#8a6a4a','#a04a4a')))
    # ไฟแถวกลาง ห่วงจับแกว่งพร้อมกัน
    sw=.13*math.sin(a2)*sway
    for j in range(bays):
        y=j*by+by/2;f=lit*(.9+.1*math.sin(a2*2+j*2.1));cyl(0,y,2.74,.10,.03,st,seg=26);cyl(0,y,2.71,.080,.035,mat('#ffe0a8','emit',emit=round((7 if j%2==0 else .8)*f*(.25 if day else 1),2)),seg=26)
        if j%2==0:lamp(0,y,2.55,(17 if not day else 6)*f,'#ffc888',.16)
    for q in(-1,1):
        tube([(q*.40,y0,2.60),(q*.40,y1,2.60)],.012,st)
        for j in range(bays*2):y=.35+j*by/2;b=sw+.03*math.sin(j);tube([(q*.40,y,2.60),(q*.40+.17*math.sin(b),y,2.60-.17*math.cos(b))],.007,mat('#6a4028','fabric'));ring(q*.40+.225*math.sin(b),y,2.60-.225*math.cos(b),.052,.008,mat('#f0ead8','gloss',rough=.3),rot=(90,0,0))
    # ปลายตู้: ประตูเลื่อนกระจก
    y=y1;[box(q*(W+A)/2,y,0,W-A+.1,.07,2.8,wd,.01) for q in(-1,1)];box(0,y,2.06,2*A+.1,.07,.75,wd,.01);d=.02*math.sin(a2);box(0,y+.09,0,1.4,.04,2.1,wd,0);box(d,y+.05,0,1.02,.05,2.05,mat('#7a4a30','wood',rough=.3,var=.25),.01);box(d,y+.015,1.02,.62,.02,.80,mat('#c8d4e0' if day else '#26406e','emit',emit=.9 if day else .5),0);[box(d+q*.32,y+.01,1.0,.03,.03,.84,st,.004) for q in(-1,1)];cyl(d+.42,y,.98,.022,.05,st,rot=(90,0,0),seg=16)
def traincar(x,y,z=0,rz=0,L=9,c='#7a2a2a',c2='#e0d0a8',lit=1,seed=0,win=9,s=1.0,day=False,ph=0):
    # ตู้รถด้านนอก ยาวตาม x เห็นด้าน -y
    k=grp();r=random.Random(seed);p=mat(c,'gloss',rough=.38,var=.18,scale=1.5);p2=mat(c2,'gloss',rough=.4,var=.14);dk=mat('#16181b','metal',rough=.5,var=.2);W=1.35
    box(0,0,.95,L,2*W,1.0,p,.03);box(0,0,1.95,L,2*W,.95,p2,.03);box(0,0,2.90,L,2*W,.12,p,.02);n=10;V=[]
    for i in range(n+1):a=math.pi*i/n;V+=[(-L/2,W*math.cos(a),3.0+.42*math.sin(a)),(L/2,W*math.cos(a),3.0+.42*math.sin(a))]
    mesh(V,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n)],mat('#5a6064','metal',rough=.5,var=.25),True);box(0,-W-.01,1.90,L,.03,.05,mat('#d8b050','metal',rough=.3),0)
    for i in range(win):
        q=-L/2+(i+.5)*L/win;on=r.random()<lit*.7;box(q,-W-.012,2.02,L/win*.62,.03,.72,dk,.02);box(q,-W-.028,2.06,L/win*.55,.02,.64,mat('#ffca80','emit',emit=1.1) if on and not day else mat('#1a2634' if not day else '#5a7484','gloss',rough=.08),0)
        if on:box(q-L/win*.14,-W-.041,2.06,L/win*.20,.006,.64,mat('#a83038','fabric',var=.2,emit=.25),0)
    box(0,0,.62,L-.1,2.2,.34,dk,.03);[cyl(a*(L/2+.12),b*.8,.92,.14,.22,dk,rot=(0,90,0),seg=24) for a in(-1,1) for b in(-1,1)]
    for a in(-1,1):
        box(a*L*.33,0,.42,2.0,2.0,.34,dk,.04);[(cyl(a*L*.33+b*.62,-.86,.44,.42,.12,dk,rot=(90,0,0),seg=32,bev=.02),cyl(a*L*.33+b*.62,-.94,.44,.16,.06,mat('#8a9094','metal',rough=.4),rot=(90,0,0),seg=22)) for b in(-1,1)]
    box(0,0,.60,L*.3,1.6,.34,dk,.03);return endgrp(k,(x,y,z),rz,s)
def ballast(x0,x1,y0,y1,z=0,seed=1,n=500,c=('#5a5650','#4a4844','#6a645a')):
    r=random.Random(seed);terrain(x0,x1,y0,y1,.6,lambda x,y:z-.06+.05*fbm(x,y,.8,seed),mat('#46423e','concrete',rough=.9,var=.4,scale=5));o=[drop(rock(0,0,0,.075,mat(q,'concrete',var=.3),i,(1,1,.7))) for i,q in enumerate(c)]
    for i in range(n):inst(r.choice(o),r.uniform(x0,x1),y0+(y1-y0)*r.random()**1.7,z-.01,r.uniform(.6,1.5),r.uniform(0,360))
def track(x,y0,y1,z=0,m=None,sl=None,g=.55,off=0):
    # รางตรงตามแนว y หมอนเลื่อนได้ (off 0–1)
    st=m or mat('#a8b0b8','metal',rough=.16,var=.2);w=sl or mat('#4a3626','wood',rough=.7,var=.35);[ (box(x+q*g,(y0+y1)/2,z+.05,.065,y1-y0,.09,st,.01),box(x+q*g,(y0+y1)/2,z,.13,y1-y0,.05,mat('#6a4a38','metal',rough=.7,var=.3),0)) for q in(-1,1)];y=y0+(.7*(1-off))%.7
    while y<y1:box(x,y,z-.06,2*g+.75,.26,.10,w,.01);y+=.7
def signal(x,y,h=3.6,red=1,ph=0,s=1.0):
    # เสาสัญญาณ ไฟแดง/เขียว
    k=grp();st=mat('#c0c4c4','metal',rough=.45,var=.25);dk=mat('#121316','gloss',rough=.4);cyl(0,0,0,.055,h,st,seg=16);box(0,-.06,h-.15,.30,.16,.80,dk,.05)
    for i,(c,on) in enumerate((('#ff3a2a',red),('#38e080',not red))):z=h+.45-i*.34;cyl(0,-.17,z,.092,.05,mat(c,'emit',emit=(.95+.10*math.sin(math.tau*ph)) if on else .03),rot=(90,0,0),seg=26);cyl(0,-.22,z+.04,.125,.16,dk,rot=(90,0,0),seg=26,r2=.125) if 0 else ring(0,-.20,z,.108,.016,dk);on and lamp(0,-.9,z,26,c,.15)
    [tube([(.10,.02,.3+i*.32),(-.10,.02,.3+i*.32)],.010,st) for i in range(int(h/.34))];return endgrp(k,(x,y,0),0,s)
def slips(x,y,z,n,ph,seed=0,rz=0):
    # ใบสั่งอาหารเสียบตะปู
    r=random.Random(seed);k=grp();tube([(0,.02,.16),(0,-.10,.17)],.005,mat('#b0b4b4','metal'))
    for i in range(n):g=grp();box(0,0,-.17,.095,.0025,.17,mat(r.choice(('#f4ecd4','#f0e4c0','#e8dcc0')),'fabric',var=.05),0);[box(-.01,-.002,-.05-q*.022,.06-.012*(q%3),.001,.005,mat('#4a5a7a','wall',var=0),0) for q in range(4)];e=endgrp(g,(r.uniform(-.006,.006),-.012-i*.007,.168),r.uniform(-9,9));e.rotation_euler[1]=math.radians(r.uniform(-14,14)+3*math.sin(math.tau*ph+i))
    return endgrp(k,(x,y,z),rz)
def fold(x,y,z,w=.36,d=.28,n=6,c='#f2eee2',seed=0,h=.045):
    # ผ้าพับซ้อน
    r=random.Random(seed)
    for i in range(n):q=c if isinstance(c,str) else r.choice(c);box(x+r.uniform(-.012,.012),y+r.uniform(-.008,.008),z+i*h,w*r.uniform(.94,1.02),d,h*.94,mat(q,'fabric',rough=.85,var=.08,scale=9),h*.40,rot=(0,0,r.uniform(-2.5,2.5)))
    return z+n*h
