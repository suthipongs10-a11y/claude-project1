# ตัวช่วยของซีซั่น 3 (s17 ห้องสายดึก): จอรับสาย หูฟังพร้อมไมค์ เก้าอี้สำนักงาน คนนั่งรับสาย เมืองฝนนอกกระจก ฉากกั้นโต๊ะ
from u_f2lib import *
import colorsys
TEAL='#5ee0c0';AMB='#ffb45a';RED='#ff5a4a'
F=lambda n:ImageFont.truetype(TH,n,layout_engine=ImageFont.Layout.RAQM)
def wave(d,x0,y0,w,h,seed,ph=0,col=(94,224,192),live=0,n=46):
    # คลื่นเสียงแท่ง · live = ขยับ
    r=random.Random(seed)
    for i in range(n):
        a=abs(math.sin(i*.55+seed))*.6+r.random()*.4;a*=.25+.75*abs(math.sin(i*.16+seed*.7))
        if live:a*=.55+.45*abs(math.sin(math.tau*(ph*2+i*.09)))
        x=x0+i*w/n;d.rectangle((x,y0+h/2-a*h/2,x+w/n*.55,y0+h/2+a*h/2),fill=col)
def screen(name,x,y,z,w,h,ph,kind,e=1.6,rot=None):
    P=(480,280)
    def draw(d,W_,H_):
        r=random.Random(5);d.rectangle((0,0,W_,H_),fill=(9,24,30))
        if kind=='call':# แผงรับสาย: แถวสายรอ แถบเวลา คลื่นเสียงสด
            d.rectangle((0,0,W_,26),fill=(16,58,58));d.ellipse((10,7,22,19),fill=(255,90,74) if int(ph*8)%4<2 else (90,30,30));d.rectangle((32,10,120,16),fill=(150,230,214))
            for i in range(4):
                y0=36+i*32;on=i==0;d.rectangle((10,y0,186,y0+26),fill=(24,92,84) if on else (18,42,48));d.ellipse((16,y0+7,28,y0+19),fill=(94,224,192) if on else (255,180,90) if (int(ph*8)+i)%4<2 else (120,80,40));d.rectangle((36,y0+7,36+[96,70,110,60][i],y0+11),fill=(214,240,234));d.rectangle((36,y0+16,36+[50,90,40,76][i],y0+19),fill=(96,140,140))
            wave(d,204,40,262,96,3,ph,live=1);d.rectangle((204,150,466,156),fill=(24,54,58));d.rectangle((204,150,204+int(262*(1-ph*.35)),156),fill=(255,180,90))
            for i in range(6):d.rectangle((204+(i%3)*90,170+(i//3)*46,286+(i%3)*90,206+(i//3)*46),fill=(20,60,62),outline=(52,120,112))
            d.rectangle((10,170,186,262),fill=(14,36,42));[d.rectangle((18,180+i*13,18+r.randint(60,150),184+i*13),fill=(110,170,164)) for i in range(6)]
        elif kind=='wave':# จอฟังเทป: คลื่นยาวสองช่อง มีรอยตัดและหัวอ่าน
            for k in range(2):
                y0=20+k*112;d.rectangle((8,y0,W_-8,y0+98),fill=(12,38,40));wave(d,12,y0+6,W_-24,86,7+k*5,0,(94,224,192) if k==0 else (255,180,90),n=84)
                for q in(.18,.37,.52,.74,.88):d.rectangle((12+q*(W_-24),y0,14+q*(W_-24),y0+98),fill=(150,240,120))
            x=12+ph*(W_-24);d.rectangle((x,14,x+3,H_-40),fill=(255,250,230));[d.rectangle((14+i*58,H_-28,58+i*58,H_-12),fill=(22,66,66)) for i in range(8)]
        elif kind=='log':
            d.rectangle((0,0,W_,26),fill=(40,52,84))
            for i in range(9):
                y0=36+i*27;d.rectangle((10,y0,W_-10,y0+20),fill=(20,32,46) if i%2 else (26,42,58));[d.rectangle((18+q*88,y0+7,18+q*88+r.randint(24,64),y0+12),fill=(176,200,222)) for q in range(5)]
            y0=36+(int(ph*8)%9)*27;d.rectangle((10,y0,W_-10,y0+20),outline=(94,224,192),width=2)
        else:# map: แผนผังเงินวิ่ง
            N=[(50,140),(150,70),(150,200),(270,50),(270,140),(270,226),(400,96),(400,190)];L=[(0,1),(0,2),(1,3),(1,4),(2,4),(2,5),(4,6),(3,6),(5,7),(4,7)]
            for a,b in L:
                d.line((*N[a],*N[b]),fill=(40,100,100),width=3);q=(ph+a*.21+b*.13)%1;x=N[a][0]+(N[b][0]-N[a][0])*q;y=N[a][1]+(N[b][1]-N[a][1])*q;d.ellipse((x-6,y-6,x+6,y+6),fill=(255,200,90))
            for i,(x,y) in enumerate(N):d.ellipse((x-15,y-15,x+15,y+15),fill=(16,60,62),outline=(255,90,74) if i in(4,7) else (94,224,192),width=3)
    return art(f'{name}{int(ph*8)}',P[0],P[1],draw,x,y,z,w,h,emit=e,rot=rot)
def monitor(x,y,z,w,ph,kind,name,rz=0,e=1.6,stand=True):
    k=grp();h=w*.585;dk=mat('#15181c','gloss',rough=.35,var=.05);box(0,.02,-.012,w+.03,.035,h+.03,dk,.010);screen(name,0,-.002,h/2+.003,w,h,ph,kind,e)
    if stand:cyl(0,.05,-.16,.018,.17,dk,seg=12);box(0,.05,-.172,.24,.16,.014,dk,.006)
    return endgrp(k,(x,y,z),rz)
def headset(x,y,z,rz=0,c='#22262c',s=1.0,led=TEAL,lay=True):
    k=grp();m=mat(c,'gloss',rough=.3,var=.05);f=mat('#3a3f46','fabric',var=.1)
    tube([(math.cos(q*math.pi/14)*.088,0,math.sin(q*math.pi/14)*.098) for q in range(15)],.010,m)
    for q in(-1,1):cyl(q*.088,0,-.012,.036,.030,f,rot=(0,90,0),seg=24,bev=.008);cyl(q*.106,0,-.012,.030,.014,m,rot=(0,90,0),seg=24)
    tube([(-.10,0,-.02),(-.095,-.06,-.055),(-.05,-.105,-.066)],.005,m);ball(-.046,-.108,-.066,.012,f);ball(-.116,0,-.012,.006,mat(led,'emit',emit=14))
    e=endgrp(k,(x,y,z),rz,s)
    if lay:e.rotation_euler=(math.radians(78),0,math.radians(rz))
    return e
def ochair(x,y,rz=0,c='#2c3a42',h=1.0):
    k=grp();m=mat(c,'fabric',rough=.6,var=.15);dk=mat('#17191d','gloss',rough=.4,var=.06)
    loft([(.52,0,0,.23,.045,0,5,0),(.80,0,-.03,.245,.05,0,5,0),(h,0,-.05,.20,.04,0,5,0)],m,32);box(0,.24,.44,.48,.46,.09,m,.035);cyl(0,.22,.12,.03,.34,dk,seg=12);[tube([(0,.22,.13),(math.cos(q*math.tau/5)*.30,.22+math.sin(q*math.tau/5)*.30,.05)],.020,dk) for q in range(5)];[tube([(s*.25,.06,.50),(s*.29,.08,.68),(s*.29,.36,.68)],.018,dk) for s in(-1,1)]
    return endgrp(k,(x,y,0),rz)
def agent(x,y,rz=0,shirt='#3a5a7a',hair='#17110f',long_=False,sw=0,skin='#c89470',chair='#2c3a42'):
    # คนนั่งรับสาย หันหลังให้กล้อง ใส่หูฟัง
    k=grp();ochair(0,-.22,0,chair,.98);a=mat(shirt,'fabric',var=.18,scale=5);sk=mat(skin,'wall',var=.08);h=mat(hair,'fabric',rough=.5,var=.25,scale=14);hp=mat('#22262c','gloss',rough=.3)
    loft([(.55,0,.05,.17,.12,.03,6,0),(.90,sw*.5,.05,.185,.12,.03,6,0),(1.10,sw,.05,.185,.11,.03,6,1),(1.20,sw,.05,.14,.085,.01,6,1),(1.26,sw,.05,.06,.055,0,6,1)],a,36)
    for s in(-1,1):tube([(sw+s*.17,.05,1.14),(s*.27,.14,.92),(s*.17,.40,.82)],.044,a);ball(s*.16,.44,.82,.038,sk)
    cyl(sw,.06,1.23,.045,.09,sk,seg=16);ball(sw,.07,1.40,.092,sk,(.95,1,1.12));ball(sw,.035,1.425,.106,h,(1.02,1.03,1.03));r=random.Random(int(x*100)+7)
    [ball(sw+r.uniform(-.08,.08),r.uniform(-.02,.06),1.45+r.uniform(-.03,.07),.030,h,(1.3,1,1)) for i in range(12)]
    if long_:loft([(1.02,sw,-.035,.10,.045,.06,9,0),(1.24,sw,-.015,.11,.065,.04,9,0),(1.42,sw,.02,.105,.095,0,9,0)],h,30)
    tube([(sw+math.cos(q*math.pi/14)*.116,.06,1.41+math.sin(q*math.pi/14)*.128) for q in range(15)],.012,hp);[cyl(sw+s*.108,.07,1.395,.042,.036,hp,rot=(0,90,0),seg=24,bev=.010) for s in(-1,1)];ball(sw+.132,.07,1.395,.008,mat(TEAL,'emit',emit=12))
    tube([(sw-.115,.08,1.38),(sw-.112,.15,1.33),(sw-.07,.185,1.315)],.005,hp)
    return endgrp(k,(x,y,0),rz)
def rainwin(x,y,z0,w,h,ph,fr,cols=3,seed=0,lit=.34,deep=9):
    # กระจกบานใหญ่ เมืองกลางคืน ฝนไหลบนกระจก
    r=random.Random(seed);box(x,y+deep+1,z0-4,w*7,.05,h+16,mat('#0d1630','emit',emit=.55),0)
    for i in range(16):
        bw=r.uniform(.8,1.8);bx=x-w*1.6+i*w*3.2/16+r.uniform(-.2,.2);bh=r.uniform(1.2,4.6);yy=y+deep-r.uniform(0,3);box(bx,yy,z0-3,bw,.4,3+bh,mat(r.choice(['#1a2240','#161d38','#20294a']),'emit',emit=.26),0)
        for a in range(int(bw/.22)):
            for b in range(int((bh+1)/.30)):
                if r.random()<lit:box(bx-bw/2+.14+a*.22,yy-.21,z0-.8+b*.30,.10,.01,.15,mat(r.choice(['#ffc573','#ffd9a0','#9fd0ff','#ffb060']),'emit',emit=r.choice([.8,1.4,2.4])),0)
    for i in range(int(w*13)):
        q=(ph*(1+i%2)+r.random())%1;xx=x-w/2+.04+r.random()*(w-.08);zz=z0+h-.03-q*(h-.06);ball(xx,y-.01,zz,.0085,mat('#cfe0ff','emit',emit=1.1),(1,.4,2.8+2*(i%3)))
    frame(x,y,z0,w,h,fr,.05,cols,1,.12)
def partition(x,y,w,h=1.18,c='#33565a',rz=0):
    k=grp();f=mat(c,'fabric',var=.12,scale=10);t=mat('#9aa6a8','metal',rough=.35);box(0,0,.05,w,.05,h-.05,f,.008);box(0,0,h,w+.02,.065,.03,t,.008);[box(s*w/2,0,0,.035,.065,h,t,.008) for s in(-1,1)];return endgrp(k,(x,y,0),rz)
def note(x,y,z,c='#f0d870',s=.07,rz=0):
    o=box(x,y,z,s,.004,s,mat(c,'fabric',var=.05),0,rot=(0,rz,0));[box(x-.004*i,y-.003,z+s*.22+i*s*.18,s*(.7-.12*i),.002,s*.05,mat('#4a4438','fabric',var=0),0,rot=(0,rz,0)) for i in range(3)];return o
