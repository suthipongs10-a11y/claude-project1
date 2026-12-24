# ของใช้ร่วม s27: โต๊ะหิน แบบฟอร์มสี่แผ่นจากแท่นเดียว ถ้วยชา กาน้ำชา เครื่องอัด กล่องของกลางล่ามโซ่ ไฟหิ้ง หมา ที่นอนเด็ก
from u_s26lib import *
import u_s25lib as _L
from u_copy import copier
_L.clock=lambda *a,**k:None
INK='#1c3a9a'
def sign_(x,y,z,w=.12,seed=0,c=INK,r=.0022):
    q=random.Random(seed);P=[(x-w/2+w*i/22,y+.016*math.sin(i*1.25+seed)*(1.2-i/26)+q.uniform(-.003,.003),z) for i in range(23)];tube(P,r,mat(c,'gloss',rough=.35,var=0))
def form(x,y,z,kind,rz=0,s=1.0,c='#efe4c8',seed=0):
    # kind 1 รอยพับ 2 สนิมคลิป 3 รอยกด 4 ขอบโดนแดด 5 ว่าง 0 พิมพ์แล้วยังไม่เซ็น
    k=grp();w,d=.30,.42;pm=mat(c,'fabric',var=.07,scale=9);pr=mat('#3a342c','wall',var=0);bk=mat('#1a1c22','wall',var=0);r=random.Random(seed*7+kind)
    if kind==1:
        for q in(-1,1):box(0,q*d/4,.008,w,d/2,.0025,pm,0,rot=(q*5,0,0))
        box(0,0,.019,w,.003,.0012,mat('#a89468','wall',var=0),0)
    else:box(0,0,0,w,d,.0025,pm,0)
    zf=lambda yy:.004+(.008+.022*(1-abs(yy)/(d/2)) if kind==1 else 0)
    box(0,d*.40,zf(d*.40),w*.44,.016,.001,pr,0);ring(-w*.36,d*.40,zf(d*.40),.014,.0022,pr,rot=(0,0,0))
    for i in range(5):yy=d*.27-i*.040;[box(-w*.40+j*.0205,yy,zf(yy),.012,.0022,.001,pr,0) for j in range(13)]
    if kind in(1,2,3,4):
        for i in range(5):yy=d*.27-i*.040+.010;l=w*r.uniform(.35,.68);box(-w*.38+l/2,yy,zf(yy)+.001,l,.0075,.001,bk,0)
    if kind:sign_(w*.17,-d*.32,zf(-d*.32)+.003,.11,kind if kind<5 else 9)
    if kind==2:tube([(.02,.02-.17,.006),(.02,-.08-.0,.006),(.05,-.08,.006),(.05,-.16,.006),(.03,-.16,.006),(.03,-.10,.006)],.0032,mat('#a8562a','wall',var=.4))
    if kind==3:[sign_(r.uniform(-.06,.06),-d*r.uniform(.10,.44),.0035,.12,20+i,'#cdbf9c',.0018) for i in range(9)]
    if kind==4:box(0,-d*.455,.0028,w,d*.09,.0008,mat('#d8a83e','wall',var=.1),0)
    return endgrp(k,(x,y,z),rz,s)
def stone(x,y,rz=0,w=2.3,d=1.15,h=.86):
    # โต๊ะหินเรียงหน้าพิมพ์: แผ่นหินขัดบนโครงเหล็ก ลิ้นชักไม้
    k=grp();st=mat('#b8b4aa','tile',rough=.16,var=.45,scale=2.2);ir=mat('#2c3432','metal',rough=.45,var=.3);wd=mat('#5e4129','wood',rough=.45,var=.3);br=mat('#c89a4a','metal',rough=.3)
    box(0,0,h-.10,w,d,.10,st,.012);box(0,0,h-.17,w-.06,d-.06,.07,ir,.01);[box(a*(w/2-.10),b*(d/2-.10),0,.09,.09,h-.17,ir,.012) for a in(-1,1) for b in(-1,1)];box(0,.05,.12,w-.2,d-.3,.03,wd,.005)
    for i in range(4):cx=-w*.36+i*w*.24;box(cx,-d/2+.06,h-.34,w*.22,.06,.16,wd,.008);cyl(cx,-d/2+.022,h-.26,.018,.02,br,rot=(90,0,0),seg=16)
    return endgrp(k,(x,y,0),rz)
def cup(x,y,z,ink=0,tea=.7,s=1.0,rz=0,c='#eef0ea'):
    k=grp();w=mat(c,'gloss',rough=.18,var=.04);cyl(0,0,0,.022,.052,w,r2=.038,seg=26);ring(0,0,.052,.0375,.0030,w,rot=(0,0,0));ring(0,0,.036,.0342,.0022,mat('#3a5aa8','gloss'),rot=(0,0,0));cyl(0,0,.0525,.034,.001,mat('#8a4a18','gloss',rough=.06,var=0),seg=22) if tea else None
    if ink:[ball(-.012+.012*i,-.034+.002*abs(i-1),.028+.004*i,.0072,mat('#101114','wall',var=0),(.85,.35,1.25)) for i in range(3)]
    return endgrp(k,(x,y,z),rz,s)
def teapot(x,y,z,rz=0,s=1.0,c='#8a4028'):
    k=grp();m=mat(c,'gloss',rough=.28,var=.14);b=mat('#c89a4a','metal',rough=.3);ball(0,0,.075,.088,m,(1.12,1,.85));cyl(0,0,.0,.052,.02,m,seg=26);cyl(0,0,.138,.046,.012,m,seg=26);ball(0,0,.162,.014,b);tube([(.085,0,.070),(.135,0,.095),(.165,0,.145)],.0145,m);tube([(-.075,0,.125),(-.085,0,.215),(0,0,.265),(.085,0,.215),(.075,0,.125)],.0065,b);return endgrp(k,(x,y,z),rz,s)
def recorder(x,y,z,ph,rz=0,s=1.0):
    # เครื่องอัดเล็ก ม้วนเทปหมุน ไฟแดง
    k=grp();b=mat('#2a2f36','gloss',rough=.35,var=.08);box(0,0,0,.17,.105,.032,b,.008);box(-.018,.008,.032,.112,.060,.003,mat('#6a7278','gloss',rough=.1),.002)
    for q in(-1,1):
        ring(-.018+q*.028,.008,.037,.016,.0032,mat('#e8e0cc','gloss'),rot=(0,0,0));[tube([(-.018+q*.028,.008,.037),(-.018+q*.028+.015*math.cos(math.tau*(ph+i/3)),.008+.015*math.sin(math.tau*(ph+i/3)),.037)],.002,mat('#e8e0cc','gloss')) for i in range(3)]
    [box(-.050+i*.026,-.040,.032,.019,.014,.008,mat('#c8ccd0' if i else '#c83028','gloss',rough=.4),.002) for i in range(4)];e=9 if int(ph*8)%4<2 else 1.2;ball(.064,.030,.036,.0065,mat('#ff3a28','emit',emit=e));lamp(.064,.030,.07,.12*e,'#ff4a30',.02);return endgrp(k,(x,y,z),rz,s)
def links(P,r=.017,t=.0045,m=None):
    # โซ่: ห่วงสลับแนวไปตามจุด
    m=m or mat('#a8aeb2','metal',rough=.3,var=.2);o=[];d=0;pts=[]
    for a,b in zip(P,P[1:]):
        L=math.dist(a,b);n=max(1,int(L/(r*1.35)));pts+=[tuple(a[j]+(b[j]-a[j])*i/n for j in range(3)) for i in range(n)]
    for i,p in enumerate(pts):
        q=pts[min(i+1,len(pts)-1)];an=math.degrees(math.atan2(q[1]-p[1],q[0]-p[0]));ring(*p,r,t,m,rot=(90 if i%2 else 12,0,an))
def ebox(x,y,z,rz=0,s=1.0):
    # กล่องของกลางเหล็กเปิดฝา
    k=grp();m=mat('#5a6a72','metal',rough=.42,var=.25);d=mat('#22282c','metal',rough=.5);box(0,0,0,.50,.34,.20,m,.012);box(0,0,.17,.45,.29,.032,d,0);box(0,.185,.20,.50,.03,.32,m,.010,rot=(-12,0,0));[box(q*.16,-.175,.12,.05,.018,.07,mat('#c8ccd0','metal',rough=.25),.004) for q in(-1,1)];box(0,-.173,.03,.20,.006,.07,mat('#e8dcb8','fabric'),0);[box(-.05+q*.075,-.178,.05,.045,.003,.010,mat('#3a342c','wall'),0) for q in range(2)];return endgrp(k,(x,y,z),rz,s)
def redlamp(x,y,z,ph,k=0,p=6,s=1.0):
    f=1+.16*math.sin(math.tau*(ph*2+k*.3))+.08*math.sin(math.tau*(ph*3+k));b=mat('#c89a4a','metal',rough=.3);cyl(x,y,z,.045*s,.02*s,b,r2=.03*s,seg=22);cyl(x,y,z+.02*s,.034*s,.085*s,mat('#d01408','gloss',rough=.2,var=0,emit=round(.9*f,2)),r2=.040*s,seg=24);ring(x,y,z+.105*s,.040*s,.005*s,b,rot=(0,0,0));p and lamp(x,y-.20*s,z+.17*s,round(p*f,2),'#ff3a26',.05)
def dog(x,y,rz=0,c='#a8743e',sit=1,s=1.0,ph=0,k=0):
    # หมาซอย นั่งหรือนอน หันหน้าไป -y
    g=grp();m=mat(c,'fabric',rough=.85,var=.3,scale=14);n=mat('#17120e','gloss',rough=.3,var=0);w=mat('#e8dcc4','fabric',var=.15);t=.03*math.sin(math.tau*(ph*2+k))
    if sit:
        loft([(.02,0,.10,.115,.15,.03,6,1),(.18,0,.06,.105,.125,.03,6,1),(.36,0,-.02,.080,.090,.03,6,1),(.47,0,-.05,.055,.060,.02,6,1)],m,28);[tube([(q*.055,-.10,.34),(q*.055,-.13,.16),(q*.055,-.14,.02)],.026,m) for q in(-1,1)];[ball(q*.10,.05,.07,.075,m,(.7,1.3,1)) for q in(-1,1)];hz=.56;hy=-.09;tube([(0,.22,.04),(.08+t,.32,.05),(.18+t*2,.32,.12)],.022,m)
    else:ball(0,.10,.10,.13,m,(1.0,2.0,.80));[tube([(q*.07,-.10,.05),(q*.08,-.28,.03)],.026,m) for q in(-1,1)];hz=.16;hy=-.24;tube([(0,.34,.06),(.12+t,.42,.04),(.22+t,.36,.04)],.020,m)
    ball(0,hy,hz,.072,m,(1,1.05,.95));ball(0,hy-.075,hz-.018,.036,w,(1,1.3,.8));ball(0,hy-.120,hz-.008,.012,n);[ball(q*.030,hy-.062,hz+.022,.0085,n) for q in(-1,1)];[mesh([(q*.030,hy+.01,hz+.050),(q*.075,hy+.015,hz+.035),(q*.068,hy-.01,hz+.125)],[(0,1,2)],m) for q in(-1,1)];return endgrp(g,(x,y,0),rz,s)
def kidbed(x,y,i=0,rz=0,ph=0,kid=1,s=1.0):
    # ที่นอนเล็กกับเด็กหลับ ผ้าห่มขยับตามลมหายใจ
    g=grp();r=random.Random(i*5+2);C=['#e88a9a','#5aa0c8','#f0c860','#8ac09a','#b89ad8','#f0a070'];w=mat('#a87848','wood',rough=.4,var=.2);box(0,0,.02,.50,1.02,.10,w,.012);box(0,0,.11,.46,.98,.075,mat('#f0e8d8','fabric',var=.06),.03);ball(0,.36,.205,.125,mat(C[(i+2)%6],'fabric',var=.1),(1.25,.72,.36))
    if kid:
        b=1+.05*math.sin(math.tau*ph+i);loft([(.0,0,0,.20,.40,.05,7,i),(.07*b,0,.0,.17,.35,.05,7,i),(.12*b,.0,.02,.09,.24,.04,7,i)],mat(C[i%6],'fabric',var=.14,scale=6),30).location if 0 else None
        q=grp();loft([(0,0,0,.215,.36,.04,7,i),(.07*b,.01,0,.17,.31,.05,7,i),(.115*b,.02,.03,.09,.20,.05,7,i)],mat(C[i%6],'fabric',var=.14,scale=6),30);endgrp(q,(0,-.10,.175),0);ball(.01,.33,.265,.072,mat('#c89470','wall',var=.07),(.95,1.05,.95));ball(.01,.355,.282,.075,mat('#17110f','fabric',rough=.5,var=.2),(1,1,.92))
    return endgrp(g,(x,y,0),rz,s)
def cat(x,y,z,c='#e0a860',rz=0,ph=0,s=1.0):
    # แมวขดนอน หางพันตัว หันหน้าเข้ากล้อง
    g=grp();m=mat(c,'fabric',var=.30,scale=9);d=mat('#a8662c','fabric',var=.2);w=mat('#f0e2c8','fabric',var=.1);n=mat('#2a1a12','gloss',var=0);b=1+.03*math.sin(math.tau*ph)
    ball(0,.02,.085,.150,m,(1.15,1,.62*b));[tube([(-.12+i*.055,.10,.140),(-.115+i*.055,.0,.178),(-.12+i*.055,-.08,.135)],.009,d) for i in range(4)];ball(.09,-.13,.085,.066,m,(1.05,.95,.92));ball(.09,-.185,.070,.026,w,(1.3,.7,.8));ball(.09,-.205,.080,.006,mat('#d07a7a','gloss'))
    for q in(-1,1):mesh([(.09+q*.022,-.13,.135),(.09+q*.064,-.125,.115),(.09+q*.052,-.135,.178)],[(0,1,2)],d);tube([(.09+q*.040,-.187,.094),(.09+q*.028,-.194,.089),(.09+q*.016,-.193,.094)],.0035,n)
    tube([(-.14,.06,.05),(-.17,-.08,.045),(-.08,-.17,.040),(.02+.02*math.sin(math.tau*ph),-.19,.035)],.024,m);return endgrp(g,(x,y,z),rz,s)
