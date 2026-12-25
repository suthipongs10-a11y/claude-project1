# โลงบนตาชั่งพื้นตู้สัมภาระ: โลงขาวลายทอง ฝาเลื่อนเปิดครึ่ง ผ้าขาวข้างใน พวงหรีด ตะเกียงแกว่ง ประตูข้างแง้ม คืนวิ่งผ่าน ตาชั่งพิมพ์กระดาษ
from u_s30lib import *
from u_s26lib import motes
CAM=(-1.55,-2.75,1.95);LOOK=(.10,1.0,.72)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=25,sky=('#7ab0e0','#f8dcb8',1.0) if day else ('#0a1430','#2a3a68',.8),exposure=.55 if day else 1.25,seed=951);r=random.Random(5);wd=mat('#64442f','wood',rough=.6,var=.35);w2=mat('#785540','wood',rough=.6,var=.35);st=mat('#8a9498','metal',rough=.35,var=.3);go=mat('#d8a83c','metal',rough=.24,var=.15);wh=mat('#f0ebdc','gloss',rough=.32,var=.06);W=1.95
    planks(-W,W,-3.6,3.4,('#54412f','#4a392b','#5f4a37'),.20,4,0,.65);box(0,0,2.80,2*W,7.2,.05,mat('#4a3a2e','wood',var=.3),0);[box(0,-3+i*1.1,2.70,2*W,.09,.10,wd,.01) for i in range(6)]
    [box(-W-.02,-.2,j*.20,.05,6.8,.185,(wd,w2)[j%2],.006) for j in range(14)];[box(-W+.03,-2.6+i*1.5,0,.07,.10,2.75,st,.008) for i in range(4)];[box(0,3.3,j*.20,2*W,.05,.185,(wd,w2)[(j*3)%2],.006) for j in range(14)];[box(x,3.24,0,.10,.07,2.75,st,.008) for x in(-1.2,0,1.2)]
    # ฝั่งขวา ประตูเลื่อนเปิดกว้าง เห็นคืนวิ่งผ่าน
    for y0,y1 in((-3.6,.45),(2.15,3.4)):[box(W+.02,(y0+y1)/2,j*.20,.05,y1-y0,.185,(wd,w2)[(j*3+1)%2],.006) for j in range(14)]
    box(W+.02,1.3,2.3,.06,1.8,.5,wd,0);d=.02*math.sin(a2);[box(W-.06,-.25+i*.145+d,0,.05,.138,2.24,(wd,w2)[i%2],.006) for i in range(5)];box(W-.10,.05+d,1.95,.03,.72,.10,st,.006);box(W-.10,.05+d,.25,.03,.72,.10,st,.006);tube([(W-.05,.42,1.05),(W-.05,2.18,1.05)],.016,st);k=grp();passing(ph,4.6,-.9,day,3.0,7,1);endgrp(k,(W,1.3,0),-90)
    # ตาชั่งพื้น + เสาหน้าปัด กระดาษม้วน
    box(.20,1.15,.0,2.5,1.15,.045,mat('#6a7478','metal',rough=.35,var=.35,scale=5),.012);[box(.20-1.1+i*.2,1.15,.046,.05,1.05,.004,st,0) for i in range(12)];cyl(1.58,1.80,0,.05,1.32,mat('#2f5a4a','metal',rough=.4),seg=20);cyl(1.58,1.74,1.50,.23,.09,mat('#2f5a4a','gloss',rough=.35),rot=(90,0,0),seg=40,bev=.012);cyl(1.58,1.685,1.50,.200,.012,mat('#f2ead4','gloss',rough=.5),rot=(90,0,0),seg=40);[box(1.58+math.sin(i*math.tau/24)*.17,1.676,1.50+math.cos(i*math.tau/24)*.17-.006,.007,.004,.012+(i%6==0)*.012,mat('#2a2622','wall',var=0),0) for i in range(24)];q=1.1+.03*math.sin(a2*2);tube([(1.58,1.67,1.50),(1.58+.15*math.sin(q),1.67,1.50+.15*math.cos(q))],.005,mat('#c02a20','gloss'));box(1.58,1.74,1.18,.16,.12,.11,mat('#2f5a4a','gloss',rough=.35),.01);mesh([(1.53,1.66,1.24),(1.62,1.66,1.24),(1.62+.01*math.sin(a2),1.60,1.02),(1.53+.01*math.sin(a2),1.60,1.02),(1.63,1.55,.86),(1.54,1.55,.86)],[(0,1,2,3),(3,2,4,5)],mat('#f4ecd8','fabric',var=.04))
    # โลง บนขาตั้ง: สอบหัวท้าย ลายทอง
    z=.40;[box(.20+q*.72,1.15,.05,.08,.66,.34,w2,.012) for q in(-1,1)];k=grp();L=1.02
    def hexa(z0,z1,s0,s1,m,l=L):
        P=[(-l,-.20),(-l,.20),(-.42*l/L,.33),(l,.21),(l,-.21),(-.42*l/L,-.33)];V=[(x*s0,y*s0,z0) for x,y in P]+[(x*s1,y*s1,z1) for x,y in P];return mesh(V,[(5,4,3,2,1,0)]+[(i,(i+1)%6,6+(i+1)%6,6+i) for i in range(6)],m)
    hexa(0,.06,1.05,1.05,go);hexa(.06,.42,.99,1.04,wh);hexa(.42,.46,1.07,1.07,go)
    # แผงลายทองด้านหน้า
    for i in range(9):x=-.80+i*.20;y=-.345+(abs(x+.40)*.105 if x>-.4 else abs(x+.40)*.21);cyl(x,y-.008,.24,.058,.012,go,rot=(90,0,0),seg=6);cyl(x,y-.016,.24,.030,.012,mat('#a8242c','gloss',rough=.3),rot=(90,0,0),seg=24);[ball(x+q*.075,y-.004,.24+w*.09,.014,go) for q in(-1,1) for w in(-1,1)]
    # ข้างในผ้าขาวจับจีบ
    P=mat('#fbf6ea','fabric',rough=.8,var=.08,scale=8);hexa(.445,.452,.93,.93,mat('#d8cfc0','fabric',var=.1));[tube([(-.90+i*.15,-.20-.05*(i in(2,3,4)),.462),(-.90+i*.15+.03,0,.474+.006*(i%2)),(-.90+i*.15,.20+.05*(i in(2,3,4)),.462)],.032,P) for i in range(13)];box(-.70,0,.47,.28,.32,.07,P,.034)
    e=endgrp(k,(.20,1.15,z),0)
    # ฝาเลื่อนไปครึ่ง
    k=grp()
    P2=[(-L,-.20),(-L,.20),(-.42,.33),(L,.21),(L,-.21),(-.42,-.33)];V=[(x*1.05,y*1.08,0) for x,y in P2]+[(x*.90,y*.58,.17) for x,y in P2];mesh(V,[(5,4,3,2,1,0),(6,7,8,9,10,11)]+[(i,(i+1)%6,6+(i+1)%6,6+i) for i in range(6)],wh);V=[(x*1.08,y*1.13,-.012) for x,y in P2]+[(x*1.08,y*1.13,.022) for x,y in P2];mesh(V,[(5,4,3,2,1,0),(6,7,8,9,10,11)]+[(i,(i+1)%6,6+(i+1)%6,6+i) for i in range(6)],go);tube([(-.80,0,.185),(.80,0,.185)],.014,go);[ball(-.7+i*.35,0,.195,.026,go) for i in range(5)]
    e=endgrp(k,(.66,1.52,z+.475),9);e.rotation_euler[0]=math.radians(-13)
    # พวงหรีด กระถางธูป ดอกไม้
    k=grp();ring(0,0,0,.27,.075,mat('#2f5a34','fabric',var=.35,scale=9));r=random.Random(9)
    for i in range(46):t=i*2.4;R=.27+r.uniform(-.07,.07);ball(R*math.cos(t),-.075+r.uniform(-.03,.01),R*math.sin(t),r.uniform(.024,.044),mat(r.choice(('#f4f0e6','#f4f0e6','#f0d878','#d8a8c8')),'fabric',var=.12),(1,.7,1))
    e=endgrp(k,(-1.25,2.35,.55));e.rotation_euler[0]=math.radians(-14);[tube([(-1.25+q*.42,2.62,0),(-1.25,2.44,.95)],.018,wd) for q in(-1,1)]
    cyl(-.98,.40,0,.20,.46,w2,seg=26);cyl(-.98,.40,.46,.10,.09,go,r2=.12,seg=26);[(tube([(-.98+.03*math.cos(i*2.1),.40+.03*math.sin(i*2.1),.53),(-.98+.05*math.cos(i*2.1),.40+.05*math.sin(i*2.1),.80)],.0045,mat('#8a3a2a','wood')),ball(-.98+.05*math.cos(i*2.1),.40+.05*math.sin(i*2.1),.80,.0075,mat('#ff5a28','emit',emit=5+3*math.sin(a2*2+i)))) for i in range(3)];smoke(-.95+.03*math.sin(a2),.40,.82,.30,.95,ph,3)
    crate(-1.45,-.85,0,.66,.60,.46,6);[sack(1.40,-1.0,.0+i*.16,90+(-1)**i*6,('#c8a86a','#b89a60')[i],i+2,.72,.48,.18,'#3a6a5a') for i in range(2)];lbag(-1.42,-.85,.46,64,.72,0,'#6a4a3a')
    # ตะเกียงแกว่ง
    s=.17*math.sin(a2);x=-.25+.62*math.sin(s);zz=2.70-.62*math.cos(s);tube([(-.25,.75,2.70),(x,.75,zz)],.007,st);k=grp();cyl(0,0,-.30,.075,.03,st,seg=24);cyl(0,0,-.27,.062,.17,mat('#ffb860','emit',emit=2.4),seg=24);cyl(0,0,-.10,.080,.05,st,r2=.03,seg=24);[tube([(q*.070,0,-.28),(q*.070,0,-.08)],.005,st) for q in(-1,1)];e=endgrp(k,(x,.75,zz));e.rotation_euler[1]=-s;lamp(x,.50,zz-.40,(72 if not day else 22)*(.93+.07*math.sin(a2*3)),'#ffbe70',.07)
    [mist_card(.9+.1*math.sin(a2+i),1.6-.5*i,.12,1.5,.5,'#a8b8e0' if not day else '#fff0d8',.14,.9,seed=i,scale=.8) for i in range(2)];motes(ph,26,-1.3,1.3,-.3,2.2,.5,2.2,'#ffe0b0',1.0)
    lamp(2.6,1.3,1.7,46 if not day else 240,'#8aa8f8' if not day else '#ffe4bc',.7,'AREA',look=(0,1.0,.5));lamp(-.5,-3.0,2.3,18,'#8aa0e8' if not day else '#ffe8d0',.9,'AREA',look=(0,1,.6))
LAMPS=[('lamp',(-.25,.75,1.86)),('door',(1.95,1.3,1.4)),('dial',(1.58,1.68,1.5)),('smoke',(-.95,.4,1.1))]
if __name__=='__main__':run2('u_tcoffin',build,(0,0,640,384),LAMPS,thr=6,feather=4)
