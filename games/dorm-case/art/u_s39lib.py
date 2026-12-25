# ชิ้นส่วนวัดบนดอยคืนก่อนงานบุญกระดูก: หอกลองไม้ กลองใหญ่ หลังคาจั่วซ้อนมีช่อฟ้า เสื่อ คนนอนห่มผ้า ดอกบัวกระดาษ ปิ่นโต ตะเกียง
from u_s38lib import *
GO='#d8a848'
def troof(x,y,z,w,d,h,c='#6a3a34',tiers=2,ov=.35,gab='#7a4a2c',cho=1.0,rz=0):
    # จั่วหันไปทาง -y ซ้อน tiers ชั้น มีป้านลมทองกับช่อฟ้า
    k=grp();rf=mat(c,'concrete',rough=.6,var=.42,scale=9);g=mat(GO,'metal',rough=.35,var=.25);gb=mat(gab,'wood',rough=.5,var=.35);ed=mat('#4a5a3e','concrete',rough=.6,var=.35,scale=8)
    for i in range(tiers):
        W=w/2*(1-.30*i)+ov*(1-.3*i);D=d/2*(1-.20*i)+.12;Z=z+h*.40*i;H=h*(1-.18*i);P=[(-W,Z-.10),(-W*.55,Z+H*.34),(0,Z+H)]
        for s in(-1,1):
            q=[(s*a,b) for a,b in P];mesh([(a,yy,b) for yy in(-D,D) for a,b in q]+[(a,yy,b-.07) for yy in(-D,D) for a,b in q],[(0,1,4,3),(1,2,5,4),(6,7,10,9),(7,8,11,10),(0,1,7,6),(1,2,8,7),(3,4,10,9),(4,5,11,10),(0,3,9,6)],rf)
            mesh([(q[0][0],-D-.004,q[0][1]+.012),(q[0][0]*.86,-D-.004,q[0][1]+.075),(q[0][0]*.86,D,q[0][1]+.075),(q[0][0],D,q[0][1]+.012)],[(0,1,2,3)],ed);tube([(q[0][0],-D-.03,q[0][1]),(q[1][0],-D-.03,q[1][1]+.01),(0,-D-.03,q[2][1]+.02)],.040,g);tube([(q[0][0],-D-.03,q[0][1]),(q[0][0]*1.07,-D-.05,q[0][1]+.05),(q[0][0]*1.10,-D-.05,q[0][1]+.20)],.028,g)
            for t in range(9):yy=-D+2*D*(t+.5)/9;tube([(q[0][0],yy,q[0][1]+.012),(q[1][0],yy,q[1][1]+.012),(0,yy,q[2][1]+.012)],.012,rf)
        mesh([(-W*.90,-D+.10,Z-.06),(W*.90,-D+.10,Z-.06),(W*.50,-D+.10,Z+H*.34),(0,-D+.10,Z+H*.94),(-W*.50,-D+.10,Z+H*.34)],[(0,1,2,3,4)],gb);[ball(q*W*.22*j,-D+.08,Z+H*(.12+.16*(1-j*.4)),.045*h,g,(1,.3,1.2)) for q in(-1,1) for j in(1,2)];ball(0,-D+.08,Z+H*.42,.08*h,g,(1,.3,1.5))
    s=cho*h*.36;tube([(0,-D-.03,Z+H),(0,-D-.10,Z+H+s*.5),(0,-D-.04,Z+H+s*.9),(0,-D-.22,Z+H+s*1.25)],.030,g);tube([(0,-D,Z+H+.02),(0,D,Z+H+.02)],.035,g);return endgrp(k,(x,y,0),rz)
def tdrum(x,y,z,rz=0,s=1.0,L=1.15,R=.46):
    # กลองเพลตัวใหญ่วางนอน หน้ากลองหันไป -y เมื่อ rz=0 ขาตั้งไม้สองข้าง
    k=grp();b=mat('#8a3a26','wood',rough=.36,var=.42,scale=3);sk=mat('#e0cc9c','fabric',var=.24,scale=3);g=mat(GO,'metal',rough=.3,var=.2);dk=mat('#5a3a20','fabric',var=.3)
    loft([(L*(t-.5),0,0,R*(.80+.20*math.sin(math.pi*t)),R*(.80+.20*math.sin(math.pi*t)),0,1,0) for t in[i/12 for i in range(13)]],b,48)
    for q in(-1,1):
        cyl(0,0,q*L*.5-(.012 if q>0 else .0),R*.785,.012,sk,seg=48);cyl(0,0,q*L*.5+(.0 if q>0 else -.006),R*.24,.006,dk,seg=30);[ball(math.cos(a)*R*.835,math.sin(a)*R*.835,q*L*.455,.019,g) for a in[i*math.tau/30 for i in range(30)]];ring(0,0,q*L*.40,R*.90,.012,g,rot=(0,0,0))
    e=endgrp(k,(0,0,0));e.location=(x,y,z+(.62+0)*s);e.scale=(s,s,s);e.rotation_euler=(math.radians(90),0,math.radians(rz))
    k=grp();wd=mat('#5a3a26','wood',rough=.5,var=.35)
    for q in(-1,1):yy=q*L*.27;[tube([(p*.44,yy,0),(p*.36,yy,.42),(p*.40,yy,.62)],.035,wd) for p in(-1,1)];tube([(-.40,yy,.24),(0,yy,.18),(.40,yy,.24)],.032,wd)
    [box(p*.42,0,.03,.07,L*.80,.07,wd,.01) for p in(-1,1)];return endgrp(k,(x,y,z),rz,s)
def tmatw(x,y,w,d,rz=0,c='#c8a868',c2='#a84a3a',z=0,seed=0):
    # เสื่อกกมีแถบ
    k=grp();box(0,0,z,w,d,.012,mat(c,'fabric',var=.2,scale=26),.003);[box(-w/2+w*t,0,z+.0125,w*.035,d,.002,mat(c2 if i%2==0 else '#3a6a5a','fabric',var=.12),0) for i,t in enumerate((.08,.14,.5,.86,.92))];return endgrp(k,(x,y,0),rz)
def sleeper(x,y,rz=0,c='#7a5a8a',ph=0,k_=0,z=0,hair='#1c1614',l=1.0,hat=None):
    # คนนอนตะแคงห่มผ้า หายใจช้า
    k=grp();b=1+.03*math.sin(math.tau*ph+k_*1.7);r=random.Random(k_);m=mat(c,'fabric',var=.26,scale=10)
    loft([(t*1.45*l,0,h*.5*b,w,h*.55*b,.05,5,k_) for t,w,h in((0,.10,.10),(.06,.16,.18),(.25,.19,.22),(.5,.23,.30),(.72,.25,.34),(.90,.22,.30),(1.0,.10,.16))],m,26);e=endgrp(k,(0,0,0));pl=mat('#e4dac8','fabric',var=.12)
    a=math.radians(rz);ux,uy=-math.sin(a),math.cos(a);e.rotation_mode='XYZ';e.rotation_euler=(math.radians(90),0,a);e.location=(x-ux*0,y-uy*0,z)
    hx,hy=x+math.sin(a)*1.62*l,y-math.cos(a)*1.62*l;box(hx,hy,z,.46,.30,.10,pl,.045,rot=(0,0,rz));ball(hx,hy+.0,z+.19,.105,mat(hair,'fabric',var=.3),(1,1.1,1.0))
    if hat:ball(hx,hy,z+.215,.112,mat(hat,'fabric',var=.3,scale=30),(1.02,1.12,.95));ball(hx,hy,z+.33,.032,mat('#f0e4d0','fabric',var=.2))
def lotus(x,y,z,s=1.0,c='#f8e8ec',n=8,glow=0):
    # ดอกบัวกระดาษพับ
    m=mat(c,'fabric',var=.06,emit=glow) if glow else mat(c,'fabric',var=.06);g=mat('#5a8a5a','fabric',var=.15)
    for L_,(r_,h_,t_) in enumerate(((.10,.05,38),(.075,.085,20),(.045,.10,6))):
        for i in range(n):a=math.tau*(i+L_*.5)/n;cx,cy=math.cos(a),math.sin(a);w=.034*s;mesh([(x+cx*.02*s-cy*w*.4,y+cy*.02*s+cx*w*.4,z+.01*s),(x+cx*.02*s+cy*w*.4,y+cy*.02*s-cx*w*.4,z+.01*s),(x+cx*r_*.7*s+cy*w,y+cy*r_*.7*s-cx*w,z+h_*.6*s),(x+cx*r_*s,y+cy*r_*s,z+h_*s),(x+cx*r_*.7*s-cy*w,y+cy*r_*.7*s+cx*w,z+h_*.6*s)],[(0,1,2,3,4)],m)
    cyl(x,y,z,.045*s,.012*s,g,seg=12)
def pinto(x,y,z,n=4,s=1.0,c='#c8d0d2',hang=0,rz=0):
    k=grp();m=mat(c,'metal',rough=.22,var=.3);b=mat('#5a8ab0','gloss',rough=.35,var=.1);[(cyl(0,0,i*.075,.088,.070,m,seg=32,bev=.004),ring(0,0,i*.075+.068,.089,.004,m,rot=(0,0,0))) for i in range(n)];cyl(0,0,n*.075,.088,.016,b,seg=32,r2=.06);h=n*.075
    [tube([(q*.100,0,-.005),(q*.100,0,h+.05)],.007,m) for q in(-1,1)];tube([(-.100,0,h+.05),(0,0,h+.10),(.100,0,h+.05)],.010,mat('#7a5236','wood'));return endgrp(k,(x,y,z),rz,s)
def oillamp(x,y,z,ph=0,k=0,s=1.0,pw=22):
    # ตะเกียงแก้วแบบเก่า
    f=1+.08*math.sin(math.tau*ph*3+k*2);m=mat('#a87838','metal',rough=.3,var=.3);cyl(x,y,z,.062*s,.018*s,m,seg=24);loft([(z+.018*s,x,y,.045*s,.045*s,0,1,0),(z+.05*s,x,y,.060*s,.060*s,0,1,0),(z+.085*s,x,y,.030*s,.030*s,0,1,0),(z+.10*s,x,y,.036*s,.036*s,0,1,0)],m,24);loft([(z+.10*s,x,y,.032*s,.032*s,0,1,0),(z+.15*s,x,y,.052*s,.052*s,0,1,0),(z+.21*s,x,y,.034*s,.034*s,0,1,0),(z+.28*s,x,y,.026*s,.026*s,0,1,0)],mat('#ffd8a0','glass',rough=.05),24,cap=False);ball(x,y,z+.145*s,.016*s,mat('#ffd070','emit',emit=7*f),(1,1,1.9));lamp(x,y-.05,z+.30*s,pw*f,'#ffb45e',.07)
def moon(x=3.2,y=42,z=13.5,r=1.4,e=3.6):ball(x,y,z,r,mat('#f8f0d4','emit',emit=e))
def tower(x,y,ph=0,s=1.0,rz=0,lit=1):
    # หอกลองสองชั้นเสาไม้สี่ต้น บันไดด้านหน้า ชั้นบนเปิดโล่งเห็นกลอง
    a2=math.tau*ph;k=grp();wd=mat('#7a5034','wood',rough=.5,var=.38);w2=mat('#54362a','wood',rough=.5,var=.34);cc=mat('#a8a294','concrete',var=.35);F=2.55;W=1.15
    box(0,0,0,3.1,3.1,.22,cc,.03);[(box(p*W,q*W,.2,.18,.18,4.55,w2,.02),box(p*W,q*W,.2,.30,.30,.18,cc,.02)) for p in(-1,1) for q in(-1,1)]
    for q in(-1,1):tube([(-W,q*W,.5),(W,q*W,2.3)],.045,wd);tube([(q*W,-W,2.3),(q*W,W,.5)],.045,wd)
    box(0,0,F-.12,2.9,2.9,.12,wd,.02);[box(-1.38+i*.23,0,F,.21,2.86,.03,mat(('#7a5034','#6a452c','#885c3c')[i%3],'wood',rough=.5,var=.35),.004) for i in range(13)]
    rl=lambda a,b:([tube([(a[0],a[1],F+h),(b[0],b[1],F+h)],.028,wd) for h in(.32,.70)],[tube([(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,F),(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,F+.70)],.020,w2) for t in[i/9 for i in range(10)]])
    rl((-1.38,-1.38),(.35,-1.38));rl((-1.38,-1.38),(-1.38,1.38));rl((1.38,-1.38),(1.38,1.38));rl((-1.38,1.38),(1.38,1.38))
    # บันได
    for i in range(11):t=i/10;box(.88,-1.45-1.55*(1-t),.22+t*(F-.24),.86,.24,.045,wd,.006)
    [tube([(.88+q*.44,-3.10,.10),(.88+q*.44,-1.42,F+.02)],.050,w2) for q in(-1,1)];[(tube([(.88+q*.46,-3.05,.95),(.88+q*.46,-1.42,F+.72)],.026,wd),[tube([(.88+q*.46,-3.0+j*.40,.22+j*.60),(.88+q*.46,-3.0+j*.40,1.0+j*.60)],.018,w2) for j in range(5)]) for q in(-1,1)]
    tdrum(-.10,.10,F+.02,14,1.0);[tube([(p*W,q*W,4.70),(p*(W+.5),q*(W+.5),4.66)],.035,wd) for p in(-1,1) for q in(-1,1)];[box(0,q*W,4.62,2.7,.10,.14,w2,.01) for q in(-1,1)];[box(q*W,0,4.62,.10,2.7,.14,w2,.01) for q in(-1,1)];e=endgrp(k,(x,y,0),rz,s)
    troof(x,y,4.80*s,2.9*s,3.1*s,1.35*s,tiers=2,rz=rz)
    if lit:lant(x-.0*s,y-.95*s,4.05*s,1.05*s,'#ff9a34',1.6*(1+.06*math.sin(a2*2)),.05*math.sin(a2),60,4.62*s);lamp(x+.2,y,3.9*s,70*s,'#ffb060',.4)
    return e
def wall3(X,Y,H,wc,hx=None,hz=(.95,1.95),lv=None,sidew=1,y0=-4,rough=.55):
    # ผนังไม้สามด้าน hx = ช่องหน้าต่างหลัง (x0,x1) lv = ช่องหน้าต่างซ้าย (y0,y1)
    n=round(2*X/.17)
    for i in range(n):
        x=-X+.085+i*.17;m=mat(wc[(i*5+i//4)%len(wc)],'wood',rough=rough,var=.4)
        if hx and hx[0]<x<hx[1]:box(x,Y,0,.164,.05,hz[0],m,.004);box(x,Y,hz[1],.164,.05,H-hz[1],m,.004)
        else:box(x,Y,0,.164,.05,H,m,.004)
    for q in(-1,1):
        for i in range(round((Y-y0)/.17)):
            y=Y-.085-i*.17;m=mat(wc[(i*3+q)%len(wc)],'wood',rough=rough,var=.4)
            if lv and q==-1 and lv[0]<y<lv[1]:box(-X,y,0,.05,.164,hz[0],m,.004);box(-X,y,hz[1],.05,.164,H-hz[1],m,.004)
            else:box(q*X,y,0,.05,.164,H,m,.004)
def roofin(X,Y,H,R=1.0,c='#5a3a2a',bm='#6e4a30',y0=-4,wood=True):
    m=mat(c,'wood' if wood else 'fabric',var=.45,scale=8);b=mat(bm,'wood',rough=.5,var=.34)
    [mesh([(q*(X+.1),y0,H-.25),(q*(X+.1),Y+.2,H-.25),(0,Y+.2,H+R-.25),(0,y0,H+R-.25)],[(0,1,2,3)],m) for q in(-1,1)];[tube([(q*X,-2+i*1.1,H-.28),(0,-2+i*1.1,H+R-.32)],.042,b) for q in(-1,1) for i in range(5)];[box(0,y,H-.34,2*X,.11,.13,b,.01) for y in(-.9,Y-.1)]
def ember(x,y,z,R,ph,n=16,seed=3):
    r=random.Random(seed);[ball(x+R*math.sqrt(r.random())*math.cos(a),y+R*.8*math.sqrt(r.random())*math.sin(a),z+r.uniform(0,.03),r.uniform(.022,.04),mat('#ff6a20','emit',emit=1.6+1.4*(.5+.5*math.sin(math.tau*ph*2+i)))) if i%3 else ball(x+R*.7*math.cos(a),y+R*.6*math.sin(a),z,.034,mat('#3a3230','concrete')) for i,a in enumerate([r.uniform(0,6.28) for _ in range(n)])]
def pot(x,y,z,R=.3,h=.34,c='#a8b0b0',lid=1,s=1.0):
    m=mat(c,'metal',rough=.32,var=.4);loft([(z,x,y,R*.82,R*.82,0,1,0),(z+h*.15,x,y,R*.98,R*.98,0,1,0),(z+h*.8,x,y,R,R,0,1,0),(z+h,x,y,R*1.03,R*1.03,0,1,0)],m,40,cap=False);cyl(x,y,z,R*.82,.01,m,seg=36);[tube([(x+q*R*.99,y-.05,z+h*.8),(x+q*(R+.06),y,z+h*.82),(x+q*R*.99,y+.05,z+h*.8)],.012,m) for q in(-1,1)]
    if lid:cyl(x,y,z+h,R*1.02,.05*s,m,seg=40,r2=R*.35);ball(x,y,z+h+.07,.026,mat('#3a2a20','wood'))
