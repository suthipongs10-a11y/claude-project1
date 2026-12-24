# ห้องคุมประตูน้ำ: แผงมาตรวัดเก่า พวงมาลัยเหล็ก กราฟระดับน้ำ โต๊ะสมุดบันทึก หน้าต่างกระจกเห็นสันเขื่อนกับน้ำที่กำลังไหล
from u_s21lib import *
from u_s14lib import banker
CAM=(.05,-3.9,1.62);LOOK=(.0,1.6,1.32)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=('#6aa6da','#f4e8cc',1.0) if day else ('#0b1430','#33406e',1.0),exposure=.25 if day else .85,seed=301);r=random.Random(41)
    wl=mat('#8aa098','wall',var=.14);wl2=mat('#5a7a72','wall',var=.14);st=mat('#a8b0b0','metal',rough=.3,var=.2);dk=mat('#17191c','gloss',rough=.35);gn=mat('#3f6a5a','metal',rough=.4,var=.2);rd=mat('#b83a2c','gloss',rough=.35,var=.15);br=mat('#c8a050','metal',rough=.3);wd=mat('#7a5236','wood',rough=.45,var=.28);pp=mat('#f0e8d4','fabric',var=.05)
    tiles(-3.6,3.6,-6,2.6,.45,('#7a7c78','#727470','#82847e'),'#3a3c3a');wall(2.5,-3.6,3.6,0,3.0,wl,((-2.9,1.1,1.15,2.45),));[box(q*3.6,-1,0,.1,7.4,3.0,wl,0) for q in(-1,1)];box(0,2.42,0,7.2,.04,.95,wl2,0);box(0,-.6,3.0,7.4,6.6,.08,mat('#6a7a76','wall'),0);[box(-2.9+i*1.0,2.46,1.15,.05,.08,1.30,st,.006) for i in range(5)];[box(-.9,2.46,z,4.0,.08,.06,st,.006) for z in(1.12,2.44)]
    # นอก: สันเขื่อน ประตูน้ำพ่นน้ำ อ่าง เขา
    cn=mat('#a8a498' if day else '#4a5066','concrete',var=.35,scale=.8);wt=water_mat('#3f6a70' if day else '#0c1834',.04,.05,.6,ph);box(0,62,-.6,140,56,.02,wt,0);box(0,18,-6.2,70,20,.02,wt,0);k=grp();box(0,0,-7,34,2.4,8.2,cn,.05);[box(-12+i*4.4,-1.3,-7,.7,1.0,9.4,cn,.04) for i in range(6)];box(0,0,1.2,34,2.6,.3,cn,.02);[tube([(-16,-1.1,1.9),(16,-1.1,1.9)],.05,st)];[box(-9.8+i*4.4,-1.0,-3.5,3.2,.3,4.2,rd,.03) for i in range(5)];fm=mat('#e8f4f8','emit',emit=.9 if day else .5)
    [box(-9.8+i*4.4+q*.24,-1.35-.03*(q%3),-7.0,.20,.12,7.0+.25*math.sin(q*1.7+a2*2+i),fm,.03) for i in(1,2) for q in range(-6,7)]
    [mist_card(-9.8+i*4.4,-2.0-.05*i,-4.4+.15*math.sin(a2+i),3.4,3.4,'#f0f8ff',.85,1.0 if day else .55,seed=i+int(ph*8)*3,scale=.7) for i in(1,2)];endgrp(k,(-1.5,30,.9),-16);hills(day,-1)
    # แผงมาตรวัดหน้าต่าง พวงมาลัย
    box(-.9,1.95,0,3.9,.55,.95,gn,.03);e=box(-.9,1.78,.93,3.9,.62,.06,gn,.02,rot=(18,0,0))
    for i in range(6):
        x=-2.5+i*.62;k=grp();cyl(0,0,0,.17,.05,st,rot=(90,0,0),seg=34,bev=.008);cyl(0,-.026,0,.145,.01,mat('#f0ead8','emit',emit=.22 if not day else .05),rot=(90,0,0),seg=32);[box(.115*math.cos(a),-.035,.115*math.sin(a),.008,.004,.026,dk,0,rot=(0,90-math.degrees(a),0)) for a in[math.pi*(-.2+1.4*q/8) for q in range(9)]];a=math.pi*(.95-.18*i)+.05*math.sin(a2*2+i);tube([(0,-.04,0),(.11*math.cos(a),-.04,.11*math.sin(a))],.006,rd);endgrp(k,(x,1.63,.62),0)
    [(cyl(-2.6+i*.30,1.72,1.02,.028,.03,mat(c,'emit',emit=(7 if (int(ph*8)+i)%3 else 1.2)),seg=18)) for i,c in enumerate(('#5aff8a','#5aff8a','#ffb040','#ff5040','#5aff8a','#ffb040'))]
    for x in(1.75,2.55):
        cyl(x,1.75,0,.10,1.0,gn,seg=24);k=grp();ring(0,0,0,.30,.026,rd,rot=(90,0,0));[tube([(0,0,0),(.29*math.cos(a),0,.29*math.sin(a))],.016,rd) for a in[q*math.tau/5+.12*math.sin(a2) for q in range(5)]];cyl(0,.0,0,.05,.10,br,rot=(90,0,0),seg=20);endgrp(k,(x,1.58,1.12),0)
    # โต๊ะสมุดบันทึก โคมเขียว กระติก กราฟติดผนัง หมวก นาฬิกา ปฏิทิน
    box(.95,-.20,.72,1.7,.75,.06,wd,.012);[box(.95+a*.76,-.20+b*.30,0,.07,.07,.72,wd,.008) for a in(-1,1) for b in(-1,1)];k=grp();box(-.21,0,0,.40,.52,.035,pp,.01,rot=(0,2.5,0));box(.21,0,0,.40,.52,.035,pp,.01,rot=(0,-2.5,0));[box(q,-.19+i*.055,.041,.32,.004,.001,mat('#3a4a6a','emit',emit=.1),0) for q in(-.21,.21) for i in range(8)];endgrp(k,(.80,-.24,.78),6);banker(1.50,-.05,.78,1 if not day else 0,1);cyl(.18,-.02,.78,.075,.26,mat('#c8604a','gloss',rough=.3),seg=26);cyl(.18,-.02,1.04,.06,.06,st,seg=24);mug(.32,-.30,.78,'#e8dcc0')
    def g(d,s):
        w,h=d.im.size
        for i in range(9):d.line([(0,h*i/8),(w,h*i/8)],fill='#b8c4b8')
        for i in range(15):d.line([(w*i/14,0),(w*i/14,h)],fill='#c8d0c4')
        d.line([(w*i/60,h*(.18+.62*min(1,max(0,(i-6)/40))**.8+.02*math.sin(i))) for i in range(48)],fill='#c83a2c',width=4)
    try:art('gr21',560,320,g,1.95,2.44,1.45,1.05,.62,0,'#f4eedc')
    except Exception as ex:print('ART',ex);box(1.95,2.44,1.45,1.05,.02,.62,pp,0)
    clock(3.05,2.44,2.20,.17,14,30);box(2.95,2.44,1.42,.36,.02,.46,pp,.004);box(2.95,2.425,1.74,.36,.02,.14,rd,.002);tube([(3.5,.6,1.9),(3.44,.6,1.86)],.014,st);ball(3.40,.6,1.86,.13,mat('#e8c040','gloss',rough=.3),(.75,1,.75));ochair(.9,-1.05,186,'#3a4a48')
    [mist_card(.32,-.33,1.0+.10*i,.14+.05*i,.30,'#ffffff',.22,.7,seed=i+int(ph*8),scale=2,side=True) for i in range(2)]
    if day:lamp(-7,10,8,4.4,'#ffe8c0',0,'SUN',look=(0,0,0));lamp(-.9,2.2,1.8,130,'#e0ecff',1.8,'AREA',look=(0,-1,.7));lamp(0,-3.8,2.8,80,'#ffe8cc',2.4,'AREA',look=(0,1,1))
    else:lamp(1.50,-.10,1.12,40,'#ffd890',.1);lamp(0,-3.8,2.7,56,'#8a9ae4',2.2,'AREA',look=(0,1.5,1));lamp(-.9,1.0,2.85,60,'#dce8ff',.8,'AREA',look=(-.9,1.6,.8));stars(60,90,6,40,50,17)
LAMPS=[('lamp',(1.5,-.05,1.1)),('leds',(-1.9,1.72,1.05)),('win',(-.9,2.5,1.8)),('fall',(-2,14,-1))]
if __name__=='__main__':run2('u_dgate',build,(0,0,640,384),LAMPS,thr=6,feather=4)
