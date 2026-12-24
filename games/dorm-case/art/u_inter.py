# โต๊ะแปดตอนมีคนนั่งข้าง ๆ: รูปสามใบใต้โคม ตารางขีดเส้น ไม้บรรทัด แฟ้มสามเล่มขอบเสมอกัน เก้าอี้ว่างตัวที่สองกับหมอนรองหลัง
from u_s19lib import *
CAM=(.05,-2.15,1.86);LOOK=(.05,.35,.86)
def face(seed,hat=None,hair=(30,22,20),sh=(90,130,150),sk=(206,156,120),bg=(120,150,160)):
    def d(g,w,h):
        g.rectangle((0,0,w,h),fill=(240,236,224));g.rectangle((10,10,w-10,h-34),fill=bg);cx=w/2;g.ellipse((cx-58,h-112,cx+58,h+30),fill=sh);g.rectangle((0,h-34,w,h),fill=(240,236,224));g.rectangle((cx-13,h-138,cx+13,h-100),fill=sk);g.ellipse((cx-36,h-206,cx+36,h-116),fill=sk)
        if seed==2:g.pieslice((cx-44,h-218,cx+44,h-110),170,370,fill=hair);g.rectangle((cx-44,h-166,cx-30,h-84),fill=hair);g.rectangle((cx+30,h-166,cx+44,h-84),fill=hair)
        elif seed==1:g.pieslice((cx-39,h-212,cx+39,h-130),180,360,fill=hair);g.arc((cx-18,h-150,cx+18,h-128),200,340,fill=(150,140,130),width=4)
        else:g.pieslice((cx-40,h-216,cx+40,h-124),175,365,fill=hair)
        for s in(-1,1):g.ellipse((cx+s*14-4,h-168,cx+s*14+4,h-160),fill=(30,20,18))
        g.arc((cx-14,h-158,cx+14,h-134),25,155,fill=(140,70,60),width=3);g.rectangle((24,h-22,w-24-seed*12,h-16),fill=(110,110,120))
    return d
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=NIGHT,exposure=1.25,seed=192);r=random.Random(3)
    ds=mat('#b08a5e','wood',rough=.35,var=.22);dk=mat('#17191d','gloss',rough=.4,var=.06);st=mat('#93a09f','metal',rough=.32,var=.15);wl=mat('#3c5258','wall',var=.14);pp=mat('#f2ece0','fabric',var=.03);X=3.4;Y=2.6
    tiles(-3.6,3.6,-3,2.7,.55,('#2c3c40','#28373b','#314246'),'#1c2628',rough=.4,seed=2);wall(Y,-X,X,0,3,wl,holes=[(-2.9,1.0,.3,2.5)]);rainwin(-1.3,Y,1.0,3.2,1.5,ph,mat('#6d7a7c','metal',rough=.4),4,9,.4);box(0,.2,3.0,7,6,.08,mat('#26343a','wall'),0)
    # แถวหลัง: คนรับสายหันหลัง จอเรือง บอร์ดเวลา
    box(1.35,1.75,.70,1.7,.6,.04,mat('#c9b79a','wood',rough=.4),.01);partition(1.35,2.08,1.76,1.1);monitor(1.5,1.86,.92,.56,ph,'call','ib',-4,1.7);agent(1.05,1.12,-4,'#e0a03a','#5a3420',False,.010*math.sin(a2));box(-1.9,1.75,.70,1.7,.6,.04,mat('#c9b79a','wood',rough=.4),.01);partition(-1.9,2.08,1.76,1.02);monitor(-1.75,1.86,.92,.56,(ph+.4)%1,'log','ic',5,1.6);ochair(-2.0,1.05,16)
    clock(1.75,Y-.04,2.25,.23,1,20+int(ph*2),sec=a2/8);box(.85,Y-.03,1.78,.62,.03,.72,mat('#b89a68','fabric',var=.2),.01);[note(.65+.20*(i%3),Y-.06,2.0+.22*(i//3),['#f0d870','#9fd8c4','#f0a07a','#e8e2d0','#f0d870'][i],.12,(4,-5,3,-3,6)[i]) for i in range(5)]
    # โต๊ะใหญ่ตรงหน้า
    T=.74;box(0,-.10,T-.05,2.9,1.35,.05,ds,.014);box(0,-.10,0,2.7,1.1,.68,mat('#5a4632','wood',var=.2),.01)
    # รูปสามใบวางห่างเท่ากัน ตารางขีดเส้น ไม้บรรทัด ดินสอ
    for i,(sd,kw) in enumerate(((1,dict(hair=(170,168,164),sh=(120,140,110),bg=(150,120,90))),(2,dict(hair=(34,24,26),sh=(200,130,160),bg=(110,150,130))),(3,dict(hair=(26,20,18),sh=(60,110,160),bg=(90,130,170),sk=(170,116,80))))):art(f'ph{i}',170,230,face(sd,**kw),-.42+i*.33,-.02,T+.004,.255,.345,rot=(0,0,(-1.5,.5,-1)[i]) and (-90,0,0))
    def gridd(d,w,h):
        d.rectangle((0,0,w,h),fill=(246,242,232))
        for i in range(8):d.line((20,30+i*28,w-20,30+i*28),fill=(60,70,110),width=2)
        for x in(20,190,270,350,w-20):d.line((x,30,x,30+7*28),fill=(60,70,110),width=2)
        for i in range(7):d.rectangle((30,40+i*28,30+[120,90,110,70,96,104,80][i],46+i*28),fill=(110,110,120))
        for i,(c,k) in enumerate(((0,1),(2,1),(1,2),(0,3),(1,4),(2,5))):x=200+c*80;y=36+k*28;d.line((x,y,x+36,y+16),fill=(200,60,50),width=4);d.line((x+36,y,x,y+16),fill=(200,60,50),width=4)
    art('gr',460,260,gridd,-.02,-.46,T+.005,.62,.35,rot=(-90,0,0));o=box(.02,-.268,T+.004,.66,.034,.005,mat('#d8b85a','gloss',rough=.2,var=.05),.001);[box(-.29+i*.026,-.262,T+.0095,.0014,.012 if i%5 else .02,.0006,dk,0) for i in range(24)]
    tube([(.36,-.50,T+.012),(.50,-.36,T+.012)],.0055,mat('#c8504a','gloss'));ball(.505,-.355,T+.012,.006,mat('#e8c8a0','fabric'))
    # แฟ้มสามเล่มขอบเสมอกัน กล่องดินสอเหลาเท่ากัน หูฟังของคุณ แก้วสองใบ
    for i,c in enumerate(('#8a5a3a','#6a7a4a','#4a6a8a')):box(-1.05,.16-i*0,T+i*.034,.34,.46,.030,mat(c,'fabric',var=.12),.004);box(-1.05,-.072,T+.006+i*.034,.32,.004,.018,pp,0)
    box(-1.05,.10,T+.104,.13,.13,.002,mat('#d8c8a0','fabric'),0);headset(.98,-.28,T+.06,28,'#22262c',1.15,TEAL if int(ph*8)%4<2 else '#1c5a4c',True)
    mug(.78,.26,T,'#d8604a',.045);cyl(-.66,.36,T,.036,.10,mat('#f0ece0','fabric',var=.05),r2=.044,seg=26);cyl(-.66,.36,T+.10,.046,.012,mat('#f4f0e8','gloss'),seg=26);[mist_card(.78,.24,T+.20+.05*((ph+q*.5)%1),.16,.26,'#dfe8ee',.55*math.sin(((ph+q*.5)%1)*math.pi),.5,seed=q,scale=2.2,side=True) for q in range(2)]
    monitor(1.28,.28,T+.19,.62,ph,'wave','im',-24,1.8)
    # โคมไฟก้มลงบนรูป
    cyl(-.62,.60,T,.095,.022,dk,seg=28);tube([(-.62,.60,T+.02),(-.66,.62,T+.46),(-.18,.38,T+.72)],.012,dk);sw=.006*math.sin(a2);cyl(-.12+sw,.32,T+.66,.13,.12,mat('#2f7f74','gloss',rough=.25),r2=.045,seg=30,rot=(16,-14,0));ball(-.11+sw,.29,T+.625,.034,mat('#ffe2b0','emit',emit=26));lamp(-.10+sw,.26,T+.57,17,'#ffcf90',.05)
    # เก้าอี้ของคนที่มานั่ง หมอนรองหลัง เสื้อแจ็กเก็ตพาดเรียบ
    k=grp();ochair(0,0,0,'#5a4a3a',1.02);box(0,.06,.56,.34,.10,.26,mat('#c8a86a','fabric',var=.15,scale=9),.05);endgrp(k,(-1.62,.62,0),-128)
    # ฝุ่นในแสงโคม
    for i in range(18):q=(ph+r.random())%1;ball(-.35+r.random()*.7,.02+r.random()*.35,T+.05+.5*((r.random()+ph*.5*(1+i%2))%1),.0016,mat('#ffe8c0','emit',emit=.7))
    lamp(-2.8,-1.6,2.5,20,'#5f90e0',1.3,'AREA',look=(-.6,.4,.7));lamp(2.6,-1.4,2.4,18,'#ff9a68',1.2,'AREA',look=(.8,.4,.8));lamp(1.3,1.1,2.4,16,'#ffd8a8',.7,'AREA',look=(1.1,1.4,1));lamp(-1.6,1.2,2.3,12,'#8ff0dc',.7,'AREA',look=(-1.8,1.6,.9));lamp(1.05,.0,T+.45,4,'#8ff0dc',.2)
LAMPS=[('lamp',(-.11,.29,1.36)),('mon',(1.28,.28,1.12)),('back',(1.5,1.86,1.08)),('win',(-1.3,2.6,1.75))]
if __name__=='__main__':run2('u_inter',build,(0,0,640,384),LAMPS,thr=6,feather=4)
