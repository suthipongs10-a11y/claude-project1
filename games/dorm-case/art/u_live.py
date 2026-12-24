# ห้องต้นตีสอง: โต๊ะไลฟ์ สองจอกับมือถือบนขาตั้ง ไฟวงแหวน ไฟเส้นไล่สี คนใส่หูฟังนั่งหันหลัง หน้าต่างฝน
from u_f2lib import *
import colorsys
CAM=(.38,-3.15,1.66);LOOK=(.14,1.0,1.30)
def ui(name,x,y,z,w,h,ph,kind,e=1.5,rot=None):
    P=(520,300) if kind!='phone' else (180,360)
    def draw(d,W_,H_):
        f=ImageFont.truetype(TH,17,layout_engine=ImageFont.Layout.RAQM);r=random.Random(4)
        if kind=='game':# หน้าจอเกมสมมุติ: ทางเดินมืด ไฟฉาย
            for i in range(20):c=int(12+i*3);d.rectangle((i*13,i*7,W_-i*13,H_-i*7),fill=(c//2,c//2+6,c+12))
            cx=W_/2+46*math.sin(math.tau*ph)
            for i in range(26,0,-1):q=int(150*(1-i/26));d.ellipse((cx-i*7,H_*.5-i*4.6,cx+i*7,H_*.5+i*4.6),fill=(30+q,34+q,30+int(q*.8)))
            d.polygon([(0,H_),(W_*.42,H_*.55),(W_*.58,H_*.55),(W_,H_)],fill=(38,34,32));d.rectangle((W_*.46,H_*.36,W_*.54,H_*.56),fill=(22,20,24));[d.rectangle((12+i*30,H_-26,34+i*30,H_-12),outline=(200,190,150)) for i in range(5)];d.ellipse((W_-60,14,W_-46,28),fill=(230,50,50) if int(ph*8)%4<3 else (90,20,20))
        else:
            d.rectangle((0,0,W_,H_),fill=(18,22,38));d.rectangle((0,0,W_,34),fill=(60,36,96) if kind=='chat' else (120,30,50));C=[(120,190,255),(255,170,120),(150,230,160),(240,140,200),(230,210,120)]
            for i in range(-1,14):
                k=(i+int(ph*8))%16;yy=44+(i+1-(ph*8)%1)*31 if False else 44+i*31;R_=random.Random(k*7+1);d.ellipse((10,yy,30,yy+20),fill=C[k%5]);d.rectangle((40,yy+1,40+R_.randint(40,90),yy+8),fill=C[k%5]);d.rectangle((40,yy+12,40+R_.randint(70,W_-60 if W_>200 else 110),yy+19),fill=(205,212,226))
    return art(f'{name}{int(ph*8)}',P[0],P[1],draw,x,y,z,w,h,emit=e,rot=rot)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=29,sky=NIGHT,exposure=1.0,seed=82);r=random.Random(3)
    hue=lambda o:'#%02x%02x%02x'%tuple(int(255*c) for c in colorsys.hsv_to_rgb((.78+.14*math.sin(a2+o))%1,.72,1))
    wl=mat('#46506c','wall',var=.14,scale=1.2);dk=mat('#17191f','gloss',rough=.35,var=.08);wd=mat('#5a4030','wood',rough=.35,var=.3);st=mat('#7c868c','metal',rough=.3);X=2.5;Y=1.7
    planks(-3,3,-5,2,('#4a3628','#40301f','#54402e'),.17,rough=.3);wx0,wx1,wz0,wz1=1.12,2.2,1.15,2.45;wall(Y,-X,X,0,2.95,wl,holes=[(wx0,wz0,wx1,wz1)]);[box(s*(X+.05),-1.2,0,.1,6.4,2.95,wl,0) for s in(-1,1)];box(0,-1.2,2.95,6,6.6,.08,mat('#3a4056','wall'),0)
    # แผ่นซับเสียงลอนสลับสี
    for i in range(6):
        for j in range(4):
            c='#2c2f4a' if (i+j)%2 else '#4a2f62';x=-2.2+i*.42;z=1.36+j*.40
            if x>.9:continue
            k=grp();[box(-.145+q*.0725,0,-.18,.04,.05,.36,mat(c,'fabric',var=.12),.012) for q in range(5)];box(0,.02,-.19,.38,.03,.38,mat(c,'fabric',var=.1),0);o=endgrp(k,(x,Y-.035,z),0);o.rotation_euler=(0,math.radians(90 if (i+j)%2 else 0),0)
    # นอกหน้าต่าง: ลานรถไฟส้มไกล ๆ ฝนไหลบนกระจก
    box(1.6,Y+6,-1,9,.05,8,mat('#101a3c','emit',emit=.7),0);[box(r.uniform(-1,5),Y+5.8,r.uniform(.2,2.3),.10,.02,.14,mat(r.choice(['#ffc070','#ffd890','#a8c8ff']),'emit',emit=r.uniform(.8,2.4)),0) for i in range(34)]
    for x,z in((1.7,1.55),(2.6,1.42)):ball(x,Y+4,z,.07,mat('#ff9a3a','emit',emit=22))
    fr=mat('#8a94a8','wall',var=.1);frame(1.66,Y,wz0,wx1-wx0,wz1-wz0,fr,.05,2,1,.14)
    for i in range(26):q=(ph*(1+i%2)+i*.29)%1;x=wx0+.06+(i*.417%.98);ball(x,Y+.03,wz1-.05-q*1.18,.011,mat('#cfe0ff','emit',emit=1.0),(1,.5,2.6))
    cloth(1.08,Y-.12,2.62,.34,1.5,mat('#3a2f5a','fabric',var=.12),ph,.05,3,2);tube([(.85,Y-.12,2.64),(2.4,Y-.12,2.64)],.015,st)
    # ชั้นวางฟิกเกอร์ ไฟเส้นใต้ชั้น
    sz=2.42;box(-.75,Y-.16,sz,2.7,.28,.04,wd,.008);h1=hue(0);box(-.75,Y-.10,sz-.02,2.6,.02,.015,mat(h1,'emit',emit=14),0);lamp(-.75,Y-.16,sz-.05,34,h1,(2.4,.05),'AREA',look=(-.75,Y,1.2))
    for i in range(9):
        x=-1.95+i*.30;c=['#d8604a','#4aa0b8','#e0b04a','#7a5ac0','#5aa870'][i%5];t=i%3
        if t==0:ball(x,Y-.16,sz+.13,.055,mat(c,'gloss',rough=.3));cyl(x,Y-.16,sz+.04,.05,.08,mat(c,'gloss',rough=.3),r2=.03,seg=16);[ball(x+q*.03,Y-.212,sz+.14,.010,mat('#f4f4f4','gloss')) for q in(-1,1)]
        elif t==1:[box(x-.05+q*.035,Y-.15,sz+.04,.03,.16,.20+.03*(q%2),mat(BOOKC[(i+q)%10],'fabric'),.004) for q in range(4)]
        else:cyl(x,Y-.16,sz+.04,.055,.10,mat('#a8562f','wall'),r2=.065,seg=18);leaves(x,Y-.16,sz+.22,.10,.09,70,.04,seed=i)
    # โต๊ะ จอสองจอ คีย์บอร์ดไฟ เมาส์ ไมค์แขน มือถือบนขาตั้งกับไฟวงแหวน
    ty=1.2;box(-.2,ty,.72,2.7,.72,.045,wd,.012);[box(x,ty,0,.06,.6,.72,dk,.01) for x in(-1.45,1.05)];h2=hue(1.6);box(-.2,ty-.355,.725,2.66,.015,.02,mat(h2,'emit',emit=9),0);lamp(-.2,ty-.3,.66,16,h2,(2.4,.05),'AREA',look=(-.2,ty-.6,0))
    for x,w,kd,rz in((-.78,1.02,'game',9),(.28,.92,'chat',-10)):
        k=grp();h=w*.58;box(0,.02,.0,w+.05,.04,h+.05,dk,.012);ui(kd,0,-.006,h/2+.025,w,h,ph,kd,1.9);cyl(0,.05,-.20,.022,.25,st,seg=12);box(0,.05,-.215,.30,.20,.018,dk,.006);endgrp(k,(x,ty+.12,.985),rz)
    lamp(-.75,ty-.05,1.3,11,'#a8c0ff',(.9,.5),'AREA',look=(-.4,-2,1.2));lamp(.28,ty-.05,1.3,9,'#c8a0ff',(.8,.5),'AREA',look=(.1,-2,1.2))
    box(-.35,ty-.16,.768,.52,.17,.025,dk,.008);[box(-.58+i*.042,ty-.21+j*.045,.794,.032,.034,.008,mat(hue(i*.4+j),'emit',emit=2.4),0) for i in range(12) for j in range(3)];box(.10,ty-.17,.766,.065,.11,.03,dk,.014)
    tube([(-1.40,ty+.2,.77),(-1.42,ty+.1,1.45),(-.98,ty-.20,1.52),(-.62,ty-.36,1.36)],.014,dk);cyl(-.58,ty-.38,1.24,.035,.16,mat('#22242c','metal',rough=.3),rot=(0,24,0),seg=20,bev=.01);ring(-.58,ty-.38,1.24,.065,.006,st)
    px=.95;[tube([(px,ty,1.12),(px+a,ty+b,.77)],.010,dk) for a,b in((-.13,-.1),(.13,-.1),(0,.15))];box(px,ty-.02,1.14,.17,.02,.33,dk,.014);ui('phone',px,ty-.034,1.305,.15,.30,ph,'phone',2.2);ring(px,ty+.02,1.30,.27,.024,mat('#fff2dc','emit',emit=15));lamp(px,ty-.08,1.32,22,'#ffe8cc',.24,'AREA',look=(-.1,-.6,1.2))
    mug(.55,ty-.20,.766,'#d8604a',.045);[ball(.55+.02*math.sin(a2+i*2),ty-.2,.92+.06*i+.05*((ph*2+i*.3)%1),.018-.003*i,mat('#e0e8ee','emit',emit=.14),(1,.3,1.4)) for i in range(3)];box(-1.20,ty-.14,.766,.16,.12,.21,mat('#e0a83a','fabric',var=.2),.02,rot=(0,0,16))
    # เก้าอี้กับต้น (หันหลัง ใส่หูฟัง)
    k=grp();cm=mat('#22242e','fabric',rough=.5,var=.12);rd=mat('#c83a48','fabric',rough=.5,var=.1);sw=.012*math.sin(a2)
    loft([(.52,0,0,.26,.09,.01,5,0),(.90,0,-.02,.285,.10,.01,5,0),(1.16,0,-.03,.25,.085,.0,5,0),(1.27,0,-.03,.13,.06,0,5,0)],cm,36);[tube([(s*.17,-.10,.56),(s*.20,-.125,.95),(s*.12,-.11,1.2)],.020,rd) for s in(-1,1)];box(0,-.12,1.12,.14,.02,.05,rd,.01);box(0,.24,.43,.54,.52,.10,cm,.04);cyl(0,.22,.12,.035,.32,st,seg=14);[tube([(0,.22,.13),(math.cos(q*math.tau/5)*.32,.22+math.sin(q*math.tau/5)*.32,.06)],.022,dk) for q in range(5)];[box(s*.33,.22,.68,.07,.34,.04,dk,.015) for s in(-1,1)]
    sh=mat('#3a4680','fabric',var=.2,scale=5);loft([(.9,0,.12,.23,.14,.03,6,0),(1.24,sw,.12,.225,.13,.03,6,1),(1.36,sw,.12,.17,.10,.01,6,1),(1.42,sw,.12,.07,.06,0,6,1)],sh,36);[tube([(s*.20,.12,1.30),(s*.33,.22,1.06),(s*.20-.1,.52,.86)],.052,sh) for s in(-1,1)]
    sk=mat('#c89470','wall');cyl(sw,.13,1.40,.05,.10,sk,seg=16);ball(sw,.14,1.585,.10,sk,(.95,1,1.12));hr=mat('#1c1410','fabric',rough=.5,var=.3,scale=14);ball(sw,.10,1.61,.115,hr,(1.02,1.03,1.03));[ball(sw+r.uniform(-.09,.09),.05+r.uniform(-.05,.06),1.63+r.uniform(-.03,.09),.035,hr,(1.3,1,1)) for i in range(16)]
    hp=mat('#2a2c3c','gloss',rough=.25);tube([(sw+math.cos(q*math.pi/14)*.128,.12,1.60+math.sin(q*math.pi/14)*.142) for q in range(15)],.015,hp);[cyl(sw+s*.118,.13,1.585,.052,.045,hp,rot=(0,90,0),seg=24,bev=.012) for s in(-1,1)];[ring(sw+s*.145,.13,1.585,.034,.005,mat(hue(2),'emit',emit=10),rot=(0,90,0)) for s in(-1,1)]
    endgrp(k,(-.22,-.12,0),-5)
    # เตียงมุมซ้ายล่าง กองผ้า ตุ๊กตา ถุงขนม
    box(-2.05,-1.2,.0,.95,2.2,.42,wd,.02);box(-2.05,-1.2,.40,.92,2.16,.14,mat('#3f5c8a','fabric',var=.14),.06);sack(-2.0,-.55,.53,20,'#e8e0d0',3,.5,.34,.14);[ball(1.9+q*.07,.75,.40+.0,.06,mat('#d8b080','fabric')) for q in(-1,1)];ball(1.9,.8,.20,.17,mat('#d8b080','fabric'),(1,1,1.1));ball(1.9,.76,.42,.12,mat('#d8b080','fabric'));[ball(1.9+q*.045,.65,.44,.014,dk) for q in(-1,1)]
    lamp(-2.3,-3.2,2.6,30,'#5a78ff',1.6,'AREA',look=(0,0,1));lamp(1.8,-3,2.4,16,'#ff90c0',1.4,'AREA',look=(0,.4,1));lamp(1.66,Y-.1,1.8,7,'#ff9a48',(.9,1.0),'AREA',look=(.6,-1,.8))
LAMPS=[('ring',(.95,1.2,1.3)),('mon1',(-.78,1.3,1.28)),('mon2',(.28,1.3,1.25)),('win',(1.66,1.7,1.8)),('shelf',(-.75,1.6,2.4)),('head',(-.22,0,1.6))]
if __name__=='__main__':run2('u_live',build,(0,0,640,350),LAMPS,thr=6,feather=4)
