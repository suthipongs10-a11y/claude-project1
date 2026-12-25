# ห้องแต่งหน้าผีในวอร์ดเก่า: กระจกล้อมหลอดไฟกลม หัวหุ่นหน้าผีเรียงแถว วิกผมไหว ตลับแป้ง พัฟ พัดลมตั้งโต๊ะหมุน เก้าอี้ตัดผม
from u_s34lib import *
from u_s19lib import fan
CAM=(.35,-2.75,1.68);LOOK=(-.05,1.5,1.12)
def headf(x,y,z,seed,ph,rz=0,wig=1,s=1.0):
    r=random.Random(seed*3+1);sk=mat(('#d6dccc','#c8bfae','#a8b4a0','#dcd4c4')[seed%4],'wall',var=.18,scale=6);k=grp();dk=mat('#1a1214','wall',var=0);cyl(0,0,0,.075,.03,mat('#2a2c2e','gloss'),seg=22);cyl(0,0,.03,.045,.10,sk,seg=16);ball(0,0,.215,.105,sk,(.90,1.0,1.22))
    for q in(-1,1):ball(q*.040,-.083,.235,.027,mat('#4a2a30','wall',var=.2),(1.1,.7,.9));ball(q*.040,-.098,.235,.0135,mat('#f4f0e4','gloss',rough=.1),(1,.6,1));ball(q*.040,-.105,.235,.0055,dk,(1,.5,1))
    ball(0,-.104,.195,.016,sk,(1,1,1.4));m=('#7a1a20','#4a3a3a','#8a2a2a','#2a1a1e')[seed%4];tube([(-.034,-.090,.155),(-.012,-.102,.148+.008*(seed%3)),(.012,-.102,.148+.008*(seed%3)),(.034,-.090,.155)],.0075,mat(m,'gloss',rough=.3))
    if seed%3==1:[tube([(-.06+i*.018,-.085,.29-.01*i),(-.052+i*.018,-.092,.262-.01*i)],.004,mat('#8a2028','gloss',rough=.3)) for i in range(5)]
    if wig:
        h=mat(('#120d0e','#1c1416','#b8b4a8','#0e0c10')[seed%4],'fabric',rough=.45,var=.2,scale=18);ball(0,.012,.250,.112,h,(1.0,1.0,1.10));sw=.012*math.sin(math.tau*ph+seed)
        for i in range(26):
            a=math.pi*(.02+.96*i/25);x0,y0=math.cos(a)*.105,math.sin(a)*.100;l=r.uniform(.24,.40)*(1.2 if seed%2 else .7);tube([(x0*.9,y0*.9+.01,.30),(x0*1.1,y0*1.05,.22),(x0*1.15+sw*.6,y0*1.1,.22-l*.6),(x0*1.10+sw,y0*1.1,.22-l)],.014,h)
        [tube([(-.075+i*.03,-.075,.315),(-.080+i*.032,-.110,.27),(-.075+i*.03+sw,-.112,.205-.03*(i%2))],.008,h) for i in range(6)] if seed%2 else None
    return endgrp(k,(x,y,z),rz,s)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=('#0a1218','#1a2632',.4) if not day else ('#a8c8dc','#f0ead8',1.0),exposure=.82 if not day else .55,seed=1003);hroom(-3.0,3.0,2.4,2.9,-4,holes=[(1.75,1.2,2.75,2.3)],seed=9);frame(2.25,2.45,1.2,1.0,1.1,mat('#5a6a62','wood',var=.3),.05,2,2,.1);r=random.Random(4);wd=mat('#6a4a34','wood',rough=.35,var=.3);dk=mat('#1a1c1f','gloss',rough=.35);wh=mat('#ece8dc','gloss',rough=.4)
    # โต๊ะยาว กระจกสองบานล้อมหลอดไฟ
    box(-.35,1.95,.74,3.9,.78,.05,wd,.012);[box(x,1.95,0,.07,.70,.74,wd,.01) for x in(-2.2,-.35,1.5)]
    for gx in(-1.32,.52):
        box(gx,2.35,.98,1.36,.05,1.12,mat('#e8e2d0','wall',var=.12),.015);box(gx,2.318,1.09,1.12,.012,.90,mat('#c8d4d4','metal',rough=.04,var=0),.002);pts=[(-.60,1.06+i*.24) for i in range(5)]+[(.60,1.06+i*.24) for i in range(5)]+[(-.36+i*.24,2.04) for i in range(4)]
        for j,(px_,pz) in enumerate(pts):
            on=1 if (j+int(gx>0)*3)%9!=4 else .15+.85*(math.sin(a2*2+j)>0);cyl(gx+px_,2.32,pz,.024,.03,mat('#c8a860','metal'),rot=(90,0,0),seg=14);ball(gx+px_,2.285,pz,.036,mat('#ffe2b0','emit',emit=round(7*on+.2,2)))
        lamp(gx,1.95,1.62,34,'#ffd8a0',(1.0,.9),'AREA',look=(gx,-1,1.0))
    # หัวหุ่นผีบนโต๊ะกับบนชั้น
    for i,(x,rz,w) in enumerate(((-2.05,16,1),(-1.62,6,0),(-.30,-4,1),(1.22,-20,1))):headf(x,1.98,.79,i+1,ph,rz,w)
    
    # ตลับแป้ง พัฟ ขวดเลือดปลอม แปรง
    for i in range(9):x=-1.35+i*.155+r.uniform(-.02,.02);y=1.72+r.uniform(-.05,.06);cyl(x,y,.79,.040,.022,mat(('#d8c8a8','#e8e4da','#c89a8a','#3a3c40')[i%4],'gloss',rough=.3),seg=22);cyl(x,y,.812,.033,.004,mat(('#f0ece0','#f8f4ec','#d8a08a','#5a2a30')[i%4],'fabric',var=.05),seg=22)
    ball(.10,1.70,.822,.045,mat('#f8f2e6','fabric',var=.05),(1,1,.55));[cyl(.62+i*.11,2.12,.79,.034,.15,mat(('#8a1420','#a8202a','#5a3a20')[i],'glass' if False else 'gloss',rough=.1),seg=18) for i in range(3)];[cyl(.62+i*.11,2.12,.94,.018,.04,dk,seg=12) for i in range(3)];cyl(.95,1.76,.79,.045,.12,mat('#4a7a7a','gloss'),seg=20);[tube([(.95,1.76,.86),(.95+.05*math.cos(i),1.76+.05*math.sin(i),1.06+.02*(i%3))],.006,wd) or ball(.95+.054*math.cos(i),1.76+.054*math.sin(i),1.075+.02*(i%3),.013,mat('#2a2020','fabric')) for i in range(7)]
    # เก้าอี้สองตัว ราวเสื้อศพ พัดลม
    for x,rz in((-1.25,172),(.55,190)):
        k=grp();cyl(0,0,0,.24,.03,mat('#a8b0b2','metal',rough=.25),seg=30);cyl(0,0,.03,.035,.40,mat('#a8b0b2','metal',rough=.25),seg=16);box(0,0,.43,.48,.46,.09,mat('#7a2a30','gloss',rough=.4,var=.2),.03);box(0,.24,.56,.46,.07,.50,mat('#7a2a30','gloss',rough=.4,var=.2),.03,rot=(-6,0,0));endgrp(k,(x,.86,0),rz)
    rack(-2.45,.55,1.25,13,78,ph,3);fcase(2.35,1.35,0,12,.8,.5,.5,'#3a4a5a');headf(2.35,1.32,.50,6,ph,-34,1,1.1);coil(1.55,.35,0,.18,'#c86a1c',4,1)
    try:fan(1.72,1.98,.79,ph,-18,.8)
    except TypeError:pass
    for i in range(4):t=(ph+i/4)%1;mist_card(.12+.10*math.sin(a2+i),1.60,.88+.42*t,.10+.22*t,.16,'#fff4e4',.24*math.sin(math.pi*t),1.0,seed=i,scale=3)
    if day:lamp(2.25,4.2,2.6,420,'#fff0d8',.5,'AREA',look=(.6,.2,.5))
    motes(ph,30,-2,2,-.5,1.8,.9,2.2,'#ffe8c8',1.0);lamp(0,-2.6,2.5,16 if not day else 50,'#c8c4e0',1.0,'AREA',look=(0,1.5,.8))
LAMPS=[('m1',(-1.32,2.3,1.6)),('m2',(.52,2.3,1.6)),('win',(2.25,2.4,1.75)),('puff',(.10,1.7,.85))]
if __name__=='__main__':run2('u_fmake',build,(0,0,640,384),LAMPS,thr=6,feather=4)
