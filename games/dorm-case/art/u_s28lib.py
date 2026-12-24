# ของใช้ร่วม s28: กล่องกำมะหยี่กับตัวตะกั่ว ตาชั่งสองแขน ตาชั่งดิจิทัล มือถือตั้งชาร์จ หลอดแก้วตวงน้ำ แถวคน หน้าร้านทอง
from u_s27lib import *
from u_s22lib import cand
from u_s23lib import bucket,rphone
RD='#a81828';GD='#e8b23c'
def gmat(c='#cfe4ec',a=.14,r=.02):
    m=bpy.data.materials.new('gm');m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(*hx(c),1);p.inputs['Alpha'].default_value=a;p.inputs['Roughness'].default_value=r;return m
def ltype(x,y,z,ch,s=1.0,rz=0,lie=1,up=0):
    # ตัวหนังสือตะกั่ว: แท่งสี่เหลี่ยม หน้าตัวอักษรกลับด้าน
    k=grp();ld=mat('#8d949a','metal',rough=.42,var=.35,scale=30);w=.030;L=.068
    if lie:
        box(0,0,0,w,L,w,ld,.002);box(0,.018,w-.001,w*1.02,.004,.002,mat('#5a6066','metal',rough=.5),0)
        if ch:o=thai(ch,0,-L/2-.0015,.005,.026,'#f0f4f6',.55);o.scale.x*=-1
    else:
        box(0,0,0,w,w,L,ld,.002)
        if ch:o=thai(ch,0,0,L+.001,.021,'#d8dde0',.25,rot=(-90,0,0))
    e=endgrp(k,(x,y,z),rz,s);e.rotation_euler[0]=math.radians(-up);return e
def redpap(x,y,z,s=1.0,rz=0,c='#c8202c',seed=0):
    # กระดาษแดงคลี่ ขอบยับ มีรอยพับ
    r=random.Random(seed);k=grp();n=5;V=[];w=.075
    for j in range(n):
        for i in range(n):V.append(((i/(n-1)-.5)*2*w+r.uniform(-.004,.004),(j/(n-1)-.5)*2*w+r.uniform(-.004,.004),.002+(.014 if i in(0,4) or j in(0,4) else .004*((i+j)%2))+r.uniform(0,.006)))
    mesh(V,[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(n-1) for i in range(n-1)],mat(c,'fabric',rough=.6,var=.12,scale=14));return endgrp(k,(x,y,z),rz,s)
def vbox(x,y,z,op=1,ch='',c='#8a1626',rz=0,s=1.0,seed=0,tagc='#e8dcc0'):
    # กล่องกำมะหยี่ ฝาบานพับ ข้างในผ้าขาวนวล ห่อแดง ตัวตะกั่ว ป้ายชื่อบนฝา
    k=grp();v=mat(c,'fabric',rough=.9,var=.14,scale=22);inn=mat('#ece0c8','fabric',rough=.7,var=.06);g=mat(GD,'metal',rough=.25,var=.05);w=.15;d=.15;h=.055
    if op:
        [box(q*(w/2-.006),0,0,.012,d,h,v,.004) for q in(-1,1)];[box(0,q*(d/2-.006),0,w,.012,h,v,.004) for q in(-1,1)];box(0,0,0,w,d,.016,v,0);box(0,0,.016,w-.026,d-.026,.018,inn,.006)
        l=grp();box(0,0,0,w,.030,d,v,.008);box(0,-.0155,.012,w-.026,.003,d-.026,inn,.004);box(0,-.0175,.045,.060,.002,.038,mat(tagc,'fabric',var=.05),0);[box(0,-.019,.071-.012*q,.040-.010*q,.001,.0035,mat('#3a342c','wall',var=0),0) for q in range(2)];e=endgrp(l,(0,d/2+.010,h-.004));e.rotation_euler[0]=math.radians(-14);redpap(0,0,.034,.72,rz=8*(seed%3-1),seed=seed);ch and ltype(0,.004,.058,ch,1.55 if s>1.5 else 1.3,rz=(seed*37%24)-12,up=42)
    else:box(0,0,0,w,d,.034,v,.008);box(0,0,.034,w,d,.032,v,.010);box(0,-d/2-.002,.028,.026,.006,.014,g,.002);box(0,.0,.0665,.066,.040,.002,mat(tagc,'fabric',var=.05),0);[box(0,.008-.014*q,.069,.044-.012*q,.0035,.001,mat('#3a342c','wall',var=0),0) for q in range(2)]
    return endgrp(k,(x,y,z),rz,s)
def scale3(x,y,z,txt='3.8',s=1.0,rz=0,on=1):
    # ตาชั่งดิจิทัลเล็ก เลขเขียว
    k=grp();box(0,0,0,.17,.20,.030,mat('#2a2e34','gloss',rough=.35,var=.08),.010);cyl(0,.025,.030,.060,.008,mat('#c8ccd0','metal',rough=.18),seg=36);b=box(0,-.070,.030,.095,.040,.004,mat('#0c1a14','gloss',rough=.2,var=0),.002);on and thai(txt,0,-.070,.0375,.040,'#6affb0',2.6,rot=(-90,0,0));return endgrp(k,(x,y,z),rz,s)
def bal(x,y,z,tilt=0,s=1.0,rz=0,left=0,right=0,c='#c89a4a'):
    # ตาชั่งสองแขนทองเหลือง
    k=grp();b=mat(c,'metal',rough=.24,var=.12);w=mat('#5a2f1a','wood',rough=.35,var=.3);box(0,0,0,.42,.17,.05,w,.012);box(0,-.088,.012,.12,.006,.026,b,.002);cyl(0,0,.05,.028,.02,b,seg=22);cyl(0,0,.07,.010,.34,b,seg=16);ball(0,0,.425,.018,b);t=math.radians(tilt);hx_=[]
    P=[(-.17*math.cos(t),0,.40-.17*math.sin(t)),(0,0,.415),(.17*math.cos(t),0,.40+.17*math.sin(t))];tube(P,.0065,b);tube([(0,-.006,.40),(.10*math.sin(t),-.006,.28)],.0028,b)
    for p in(P[0],P[2]):
        for a in range(3):A=a*math.tau/3+.5;tube([p,(p[0]+.068*math.cos(A),.068*math.sin(A),p[2]-.215)],.0016,b)
        cyl(p[0],0,p[2]-.225,.050,.012,b,r2=.075,seg=30)
    if left:q=P[0];[ball(q[0]+.030*math.cos(i*1.7),.026*math.sin(i*1.7),q[2]-.205,.009,mat('#6e747a','metal',rough=.5,var=.3)) for i in range(7)]
    if right:q=P[2];[cyl(q[0]-.02+i*.022,0,q[2]-.213,.010,.026-.006*i,b,seg=14) for i in range(3)]
    return endgrp(k,(x,y,z),rz,s)
def phoneup(x,y,z,name,draw,s=1.0,rz=0,e=1.5,lean=14,cable=1,pw=1):
    # มือถือวางพิงแท่น จอหันหา -y
    k=grp();box(0,0,.02,.080,.010,.165,mat('#14161a','gloss',rough=.25,var=0),.006);draw and art(name,72,150,draw,0,-.0065,.103,.070,.150,emit=e);en=endgrp(k,(0,0,0));en.rotation_euler[0]=math.radians(-lean);g=grp();box(0,.03,0,.09,.09,.016,mat('#3a3e46','gloss',rough=.4),.005);endgrp(g,(0,0,0));
    if cable:tube(sag((0,.005,.02),(.10,.14,.004),.0,8),.0035,mat('#e8e4dc','gloss'))
    pw and lamp(0,-.14,.14,.55*pw,'#a8f0c8',.05);o=set(bpy.data.objects)-g;return k
def tubew(x,y,z,lv,red=0,s=1.0,h=.40,r=.040,ph=0):
    # หลอดแก้วตวงน้ำ มีขีด น้ำใส ห่อแดงจมก้น
    k=grp();g=gmat('#dff2f8',.20,.01);cyl(0,0,0,.062,.014,mat('#c8d8dc','gloss',rough=.1),seg=30);cyl(0,0,.012,r,h,g,seg=36);ring(0,0,.012+h,r,.0035,mat('#e8f6fa','gloss',rough=.05,emit=.10),rot=(0,0,0));cyl(0,0,.016,r*.92,lv,gmat('#2f9be0',.38,.03),seg=32);cyl(0,0,.016+lv,r*.92,.002,mat('#a8dcf8','gloss',rough=.04,var=0,emit=.12),seg=32)
    [box(0,-r-.001,.05+i*.024,.030 if i%5==0 else .016,.001,.0026,mat('#f4f8fa','emit',emit=.5),0) for i in range(int((h-.06)/.024))]
    if red:box(0,0,.020,.052,.048,.048,mat('#e01e2a','fabric',var=.1,emit=.8),.008,rot=(0,0,20));[ball(.012*math.cos(i*2.4),.012*math.sin(i*2.4),.06+(lv-.05)*((ph+i/4)%1),.0032,mat('#e8f8ff','emit',emit=.6)) for i in range(4)]
    return endgrp(k,(x,y,z),0,s)
def gas(x,y,s=1.0,c='#2a6a8a'):
    k=grp();m=mat(c,'metal',rough=.4,var=.2);cyl(0,0,.03,.15,.42,m,seg=36,bev=.05);cyl(0,0,0,.12,.04,mat('#3a3e44','metal'),seg=30);ring(0,0,.50,.085,.012,m,rot=(0,0,0));[tube([(q*.085,0,.44),(q*.085,0,.50)],.010,m) for q in(-1,1)];cyl(0,0,.45,.022,.06,mat('#c89a4a','metal',rough=.3),seg=16);return endgrp(k,(x,y,0),0,s)
SHC=['#8a4a3e','#3f6a8a','#5a7a52','#a8803a','#6a5a86','#b86a5a','#4a7a78','#8a8478','#9a5a78','#3a4a6a']
def queue(P,ph=0,seed=0,umb=0,hold=None,rz0=0):
    # แถวคนยืนหันหน้ามา เอนตัวสลับช้า ๆ
    r=random.Random(seed)
    for i,(x,y) in enumerate(P):
        old=r.random()<.35;t=2.2*math.sin(math.tau*ph+i*1.9);person(x,y,0,rz=180+rz0+r.uniform(-28,28)+t,s=r.uniform(.90,1.04),shirt=r.choice(SHC),pants=r.choice(['#24282e','#3a3230','#2c3444','#4a4238']),hair=r.choice(['#9a968e','#6a6660']) if old else r.choice(['#17110f','#241811']),long_=r.random()<.45,arm=r.choice((0,0,1)),face=1,skin=r.choice(SK),umb=(r.choice(['#e8e0f0','#f0b0b8','#a8d0f0','#f0e0a0']) if umb and i%umb==0 else None))
def qstool(x,y,c='#c83a3a'):
    k=grp();m=mat(c,'gloss',rough=.35,var=.1);box(0,0,.40,.32,.32,.035,m,.015);[tube([(a*.12,b*.12,.40),(a*.16,b*.16,0)],.018,m) for a in(-1,1) for b in(-1,1)];return endgrp(k,(x,y,0),0)
def goldfront(y,ph,lit=1,half=.0,boards=1):
    # หน้าร้านทองบุญเรือน: เสาแดง คานทอง ป้ายใหญ่ กระจกหน้าร้าน ประตูเหล็กครึ่งบาน กระดานราคาทอง ป้ายกระดาษ
    rd=mat('#8a1c22','wall',rough=.45,var=.18);gd=mat(GD,'metal',rough=.22,var=.08);wd=mat('#5a2a1c','wood',rough=.3,var=.25);W=2.6
    [box(q*W,y,0,.46,.44,3.35,rd,.02) for q in(-1,1)];[box(q*W,y-.225,z,.50,.04,.07,gd,.01) for q in(-1,1) for z in(.30,2.55)];box(0,y,2.60,2*W+.5,.44,1.02,rd,.02);[box(0,y-.225,z,2*W+.5,.05,.05,gd,.008) for z in(2.62,3.55)]
    box(0,y-.24,2.74,3.9,.06,.72,mat('#5a0c14','wall',var=.12),.02);thai('ห้างทองบุญเรือน',0,y-.285,3.10,.44,'#ffd76a',1.0*lit);[tube([(q*1.95,y-.28,2.76),(q*1.95,y-.28,3.44)],.014,gd) for q in(-1,1)];box(0,y-.02,3.62,2*W+.7,.6,.10,mat('#5a0c14','wall'),.02)
    # ข้างใน
    box(0,y+2.7,0,2*W+.3,.1,3.0,mat('#7a2a26','wall',var=.2),0);[box(q*(W+.1),y+1.4,0,.1,2.7,3.0,mat('#6a2422','wall',var=.2),0) for q in(-1,1)];box(0,y+1.4,-.03,2*W+.2,2.8,.05,mat('#b8a890','tile',rough=.15),0);box(.2,y+1.6,0,3.2,.5,.95,wd,.01);box(.2,y+1.6,.95,3.2,.52,.02,gmat(),0);box(.2,y+1.34,.62,3.1,.01,.30,mat(RD,'fabric',var=.1,emit=.12),0)
    for u in range(4):box(-.4,y+2.52,1.05+u*.36,2.6,.26,.03,wd,0);books(-1.65,.85,y+2.50,1.08+u*.36,.26,.18,seed=40+u,gap=.0)
    lamp(0,y+1.5,2.6,95*lit,'#ffd090',(3.4,1.6),'AREA',look=(0,y+1.6,0));[cyl(q,y+1.2,2.62,.16,.03,mat('#ffe2a8','emit',emit=7*lit),seg=26) for q in(-1.3,0,1.3)];lamp(0,y-.1,2.3,26*lit,'#ffc880',(3.0,.3),'AREA',look=(0,y-1.6,0))
    # ประตูเหล็กม้วนลงมาครึ่ง กระจกข้าง
    sh=mat('#8a9296','metal',rough=.45,var=.22);n=int((2.6-half)/.11) if half else 3;[box(0,y-.10,2.56-j*.11,2*W-.5,.05,.100,sh,.012) for j in range(n)]
    if boards:
        # กระดานราคาทอง เลขชอล์ก · ป้ายกระดาษแข็ง
        box(-2.03,y-.40,1.02,.92,.05,1.10,mat('#23382e','wall',rough=.8,var=.2),.004);[box(-2.03+q*.45,y-.42,1.0,.05,.06,1.14,wd,.006) for q in(-1,1)];[box(-2.03,y-.42,z,.95,.06,.05,wd,.006) for z in(.98,2.10)];[tube([(-2.03+q*.36,y-.38,1.0),(-2.03+q*.40,y-.50,0)],.02,wd) for q in(-1,1)]
        thai('ราคาทองวันนี้',-2.03,y-.432,1.93,.10,'#f4f0e0',.35)
        for i,(a) in enumerate(('412 x 1 สลึง','= 103 บาท','x 69,900','= 7,199,700')):thai(a,-2.03,y-.432,1.70-i*.17,.088,'#f8f4e8' if i<3 else '#ffe08a',.35)
        box(1.86,y-.42,1.18,.92,.025,.60,mat('#c8a070','fabric',var=.12,scale=9),.003,rot=(0,2,0));thai('วันนี้ปิด',1.86,y-.440,1.60,.13,'#1a1c22',0,rot=(0,2,0));thai('บ่ายสาม',1.86,y-.440,1.38,.17,'#a81820',0,rot=(0,2,0));[box(1.86+a*.43,y-.436,1.21+b*.52,.10,.003,.045,mat('#e8e0c0','gloss',rough=.3),0,rot=(0,a*b*38 if b else -a*38,0)) for a in(-1,1) for b in(0,1)]
