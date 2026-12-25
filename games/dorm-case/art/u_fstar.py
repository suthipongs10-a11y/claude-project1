# ห้องพักดารา ชั้นสอง: ห้องพิเศษเก่าทาสีใหม่ ประตูระเบียงเปิด ม่านโปร่งปลิวเข้ามา เตียงใหม่ยังหุ้มพลาสติก โต๊ะเครื่องแป้งว่าง พัดลมหมุน
from u_s36lib import *
CAM=(.1,-3.3,1.60);LOOK=(-.02,2.4,1.12)
def build(ph=0,day=True):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=25,sky=('#8ec4ea','#fff0d8',1.2),exposure=.50,seed=1205);r=random.Random(3);H=[(.25,.0,1.65,2.45),(-2.35,1.0,-1.15,2.4)];hroom(-2.9,2.9,4.0,3.0,-4,holes=H,seed=101,mint=('#d8a8a0','#cf9c96','#e0b4aa'),pl='#f4e6d4',floor=('#d8b48c','#cca67c','#d4ae84'),wains=.92,rough=.24,pe=0)
    wf=mat('#f0e8d8','wood',var=.12);frame(-1.75,3.95,1.0,1.2,1.4,wf,.06,2,2,.1);frame(.95,3.95,0,1.4,2.45,wf,.07,1,1,.12)
    # ระเบียง ราว ต้นไม้ ภูเขา
    box(.95,4.9,-.06,3.4,1.7,.06,mat('#b0a890','concrete',var=.3),0);[tube([(-.6+i*.18,5.6,0),(-.6+i*.18,5.6,.95)],.014,mat('#5a7a6e','metal',rough=.4)) for i in range(18)];tube([(-.7,5.6,.97),(2.7,5.6,.97)],.03,mat('#7a5232','wood',rough=.4));hills(((60,17,'#9ab8c4',.8),(46,11,'#7a9c98',.7),(34,6.5,'#5e8468',.55)),4);[ball(-6+i*2.6,15+(i%3),.8+.5*(i%2),1.9,mat(('#4a7a44','#5a8a4a','#3e6a3c')[i%3],'fabric',var=.4,scale=5),(1.2,1,.9)) for i in range(7)]
    lamp(4.5,16,12.5,8.5,'#ffeac4',.1,'SUN',look=(.3,2.2,.2));ray((.30,3.9,2.4),(1.60,3.9,2.4),(-1.15,-3.3,-2.3),4,'#fff2d4',1.0,.075,ph,(0,0,-1.1));ray((-2.3,3.9,2.35),(-1.2,3.9,2.35),(-1.0,-2.6,-1.9),3,'#fff2d4',1.0,.07,ph+.3,(0,0,-.8))
    # ม่านโปร่งสองข้างปลิว
    br=mat(BRS,'metal',rough=.25);tube([(-.05,3.82,2.62),(1.95,3.82,2.62)],.018,br);[ball(x,3.82,2.62,.035,br) for x in(-.07,1.97)];tm=tmat('#fffaf0',.5,.78)
    for q,x in((-1,.02),(1,1.88)):
        n=26;vs=[];nz=14
        for j in range(nz+1):
            v=j/nz
            for i in range(n+1):u=i/n;bl=v*v*(.42+.22*math.sin(a2+q*.7)+.08*math.sin(a2*2+u*4));vs.append((x-q*u*.52*(1-.25*v)-q*.0,3.82-bl*(.35+.65*u)+.035*math.sin(u*22+a2*.5)*(1-.4*v),2.60-2.48*v+.18*bl*u))
        mesh(vs,[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(nz) for i in range(n)],tm,True)
    # เตียงใหม่หุ้มพลาสติก ป้ายเปล่าห้อย
    wd=mat('#c89a68','wood',rough=.3,var=.25);k=grp();box(0,0,0,1.45,2.05,.26,wd,.015);box(0,1.05,0,1.5,.07,1.05,wd,.02);box(0,0,.26,1.38,1.98,.24,mat('#f2ece0','fabric',var=.05),.05)
    pm=mat('#f8fcff','glass',rough=.06);
    nx,ny=30,30;vs=[(-.73+1.46*i/nx,-1.03+2.06*j/ny,.515+.012*math.sin(i*1.9+j*.7)+.010*math.sin(j*2.3-i*.5)+.006*fbm(i*.4,j*.4,1,2)) for j in range(ny+1) for i in range(nx+1)];mesh(vs,[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(ny) for i in range(nx)],mat('#eaf2f6','gloss',rough=.12,var=.03),True)
    s=.05*math.sin(a2);tube([(.45,-1.02,.44),(.45+s*.5,-1.06,.34),(.45+s,-1.07,.26)],.003,mat('#a8202a','fabric'));box(.45+s,-1.075,.14,.10,.004,.13,mat('#e8c84a','fabric',var=.05),.002);endgrp(k,(-1.75,2.35,0),6)
    # โต๊ะเครื่องแป้งว่าง กระจก เก้าอี้ แจกันดอกไม้ผ้า พัดลม
    box(2.35,1.95,.70,.55,1.25,.045,wd,.01);[box(2.35,1.95+q*.56,0,.48,.05,.70,wd,.008) for q in(-1,1)];k=grp();box(0,0,0,.95,.05,.95,wd,.03);box(0,-.028,.06,.83,.008,.83,mat('#c8d8dc','metal',rough=.03,var=0),.002);[ball(q*.44,-.045,.12+i*.18,.028,mat('#fff0cc','emit',emit=3)) for q in(-1,1) for i in range(5)];endgrp(k,(2.62,1.95,.76),-90)
    fan(2.30,2.42,.745,.17,ph*360*3,'#d8786a',-128,.22);box(2.12,1.10,0,.0,.0,.0,wd,0) if False else None;[tube([(1.72+a*.15,1.75+b*.15,.45),(1.72+a*.17,1.75+b*.17,0)],.014,wd) for a in(-1,1) for b in(-1,1)];cyl(1.72,1.75,.45,.21,.06,mat('#d8786a','fabric',var=.1),seg=30)
    # กระเป๋าเดินทางใบเดียว โซฟาเล็ก โต๊ะข้างเตียง
    k=grp();lc=mat('#2a3a52','gloss',rough=.3,var=.12);box(0,0,.05,.46,.26,.66,lc,.05);[box(-.15+i*.075,-.132,.10,.018,.008,.56,mat('#364a68','gloss',rough=.3),.003) for i in range(5)];[cyl(q*.17,0,.03,.03,.04,mat('#15171a','gloss'),rot=(0,90,0),seg=14) for q in(-1,1)];tube([(-.10,.08,.70),(-.10,.08,.98),(.10,.08,.98),(.10,.08,.70)],.011,mat('#c0c6c8','metal',rough=.2));endgrp(k,(-.42,2.95,0),16)
    box(-2.62,3.45,0,.40,.40,.52,wd,.012);cyl(-2.62,3.45,.52,.075,.20,mat('#6a9aa8','gloss',rough=.15),seg=26,r2=.05);[(tube([(-2.62,3.45,.70),(-2.62+.13*math.cos(i*1.3)+.01*math.sin(a2+i),3.45+.10*math.sin(i*1.3),.98+.05*(i%3))],.005,mat('#4a7a3a','fabric')),ball(-2.62+.13*math.cos(i*1.3)+.01*math.sin(a2+i),3.45+.10*math.sin(i*1.3),1.0+.05*(i%3),.052,mat(('#f0c0c8','#f8f0e0','#e88a98')[i%3],'fabric',var=.1),(1,1,.75))) for i in range(6)]
    mesh([(math.cos(a)*1.25+.35,math.sin(a)*.85+.55,.012) for a in[i*math.tau/44 for i in range(44)]],[tuple(range(44))],mat('#a8c0b4','fabric',var=.15,scale=9));mesh([(math.cos(a)*1.0+.35,math.sin(a)*.66+.55,.015) for a in[i*math.tau/44 for i in range(44)]],[tuple(range(44))],mat('#e8dcc4','fabric',var=.12,scale=9))
    motes(ph,40,-1.8,1.4,.2,3.6,.4,2.4,'#fff4dc',1.4);lamp(0,-3.8,2.7,52,'#fff0e0',2,'AREA',look=(0,2,1))
LAMPS=[('door',(.95,3.9,1.3)),('win',(-1.75,3.9,1.7)),('mirror',(2.55,1.95,1.25)),('fan',(2.3,2.4,1.13)),('bed',(-1.75,2.0,.55))]
if __name__=='__main__':run2('u_fstar',build,(0,0,640,384),LAMPS,thr=6,feather=4)
