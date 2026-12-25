# ตู้ที่ถูกปลดทิ้งไว้บนราวข้างทาง: ไฟในตู้ยังเปิด ประตูท้ายเปิด ม่านแดงไหว ข้อต่อห้อย ฟ้าก่อนสว่าง หมอกเรี่ยทุ่ง รางหลักโล่ง โคมที่บันไดแกว่ง
from u_s30lib import *
CAM=(-2.75,-5.9,1.75);LOOK=(.75,5.2,1.75)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=('#1c2c58','#c88a78',.75),exposure=1.0,seed=973);r=random.Random(6);hills(False,-1,{0:'#1c2a40',1:'#2c3854',2:'#54506a'});box(0,40,-.16,160,110,.1,mat('#26382e','fabric',rough=.95,var=.4,scale=.7),0);ballast(-3.6,3.6,-7,30,-.02,3,680);track(-1.35,-8,40,.05,mat('#d0d4dc','metal',rough=.12,var=.1));track(1.75,-3.6,40,.05,mat('#8a6a58','metal',rough=.5,var=.35))
    # ปลายราวจอด แผงกั้น
    rd=mat('#b83a2e','gloss',rough=.4,var=.3);wt=mat('#e8e0cc','gloss',rough=.4,var=.2);dk=mat('#16181b','metal',rough=.5,var=.2);st=mat('#a8b0b4','metal',rough=.3,var=.25)
    # ตู้: ด้านข้างจาก traincar + หน้าท้ายตู้เปิดประตู
    k=grp();traincar(0,0,0,0,9.5,'#7a2a2a','#e0d0a8',1.4,4,9,1.12,False,ph);x=-5.32-.04
    lit=mat('#ffc884','emit',emit=1.1);box(x,0,1.02,.05,.92,2.14,mat('#3a2018','wood',var=.2),0);box(x-.03,0,1.06,.03,.82,2.04,lit,0);[box(x-.08,q*.47,1.0,.10,.08,2.2,st,.01) for q in(-1,1)];box(x-.08,0,3.16,.10,1.04,.10,st,.01)
    for q in(-1,1):box(x-.03,q*1.02,2.10,.05,.62,.78,dk,.02);box(x-.06,q*1.02,2.14,.03,.54,.70,mat('#ffc070','emit',emit=.7) if q<0 else mat('#2a3650','gloss',rough=.08),0);cyl(x-.10,q*1.22,1.42,.085,.08,mat('#ff3a2a','emit',emit=.9),rot=(0,90,0),seg=24)
    # คนไม่อยู่: ทางเดินว่างในช่องประตู เห็นม่านสองข้างไหว
    [mesh([(x-.06-.03*abs(math.sin(a2+j*.8)),q*(.40-.05*j)+.02*math.sin(a2+j*1.1+q),z) for z in(1.10,3.02) for j in range(4)],[(j,j+1,j+5,j+4) for j in range(3)],mat(CR,'fabric',var=.25,scale=6,emit=.06),True) for q in(-1,1)];[(box(x-.05,0,1.10,.012,.34,1.56,mat('#e8a860','emit',emit=.75),0),box(x-.058,0,1.10,.012,.20,1.30,mat('#8a5434','wood',var=.2,emit=.25),0),box(x-.064,0,1.86,.012,.12,.38,mat('#2c4478','emit',emit=.5),0),ball(x-.06,0,2.88,.045,mat('#fff0c8','emit',emit=4),(.4,1,.6)),ball(x-.055,0,2.74,.030,mat('#fff0c8','emit',emit=3),(.4,1,.6)))]
    box(x-.35,0,.92,.66,1.9,.07,dk,.01);[box(x-.55-.0*i,1.05-.0*i,.62-i*.26,.42,.34,.04,st,.004) for i in range(3)];[tube([(x-.62,q*.92,.98),(x-.62,q*.92,1.92),(x-.05,q*.92,1.92)],.022,st) for q in(-1,1)]
    s=.18*math.sin(a2);links([(x-.62-.02*math.sin(s*2+i*.5),.10*math.sin(s)*i/6+.0,.84-i*.075) for i in range(8)],.05,.013,st);box(x-.30,0,.70,.62,.26,.16,dk,.03);endgrp(k,(1.75,8.0,.10),90)
    lamp(1.75,1.55,2.1,120*(.95+.05*math.sin(a2*2)),'#ffc070',(.7,1.6),'AREA',look=(1.45,-4,-.4));lamp(.1,6.5,2.4,46,'#ffc070',.5,'AREA',look=(-3,6,0))
    # โคมที่ราวบันได
    s=.16*math.sin(a2+.5);px,py=.76,1.95;tube([(px,py,2.02),(px+.26*math.sin(s),py,2.02-.26*math.cos(s))],.006,st);k=grp();cyl(0,0,-.26,.075,.03,dk,seg=24);cyl(0,0,-.23,.060,.15,mat('#ffb050','emit',emit=2.0),seg=24);cyl(0,0,-.08,.080,.05,dk,r2=.02,seg=24);e=endgrp(k,(px+.26*math.sin(s),py,2.02-.26*math.cos(s)));e.rotation_euler[1]=-s;lamp(px-.1,py-.3,1.7,26*(.93+.07*math.sin(a2*3)),'#ffb050',.08)
    # ไม้รองล้อ หญ้า ต้นไม้ เสาโทรเลข หมอก หิ่งห้อย นกเช้า
    [box(1.75+q*.55,1.86,.14,.16,.30,.16,mat('#c8a050','wood',var=.3),.02,rot=(-16,0,0)) for q in(-1,1)];K=('#2c4438','#38543f','#223a30');grass(1900,(-9,-2.9),(-6,16),lambda x,y:-.04,K,h=(.12,.42),phase=ph,amp=.06);grass(1500,(3.3,9),(-3,16),lambda x,y:-.04,K,h=(.12,.42),seed=3,phase=ph,amp=.06);grass(420,(.6,2.9),(-5,1.4),lambda x,y:-.02,K,h=(.08,.24),seed=8,phase=ph,amp=.05)
    C=('#1f3440','#2a4450','#182a36');T=[bush(1.6,1.5,900,.17,i+3,C,7,.8) for i in range(2)];[inst(T[i%2],x,y,-.1,s_,i*60) for i,(x,y,s_) in enumerate(((-9,20,2.0),(-13,26,2.8),(9.5,18,2.2),(13,24,2.6),(-6,34,2.2),(3,40,2.4),(9,34,2.8)))]
    tk=mat('#2a241e','wood',var=.3);[(cyl(-5.2,y,0,.08,6.2,tk,seg=12),box(-5.2,y,5.5,1.4,.08,.09,tk,0)) for y in(3.5,15,27)];[tube(sag((-5.2+q*.55,-7,6.0),(-5.2+q*.55,15,5.6),.7,14,.04*math.sin(a2+q)),.011,tk) for q in(-1,1)]
    for i in range(9):mist_card(-6+((i*3.1)%12)+.4*math.sin(a2+i*1.3),1.0+i*2.6,.42+.1*(i%3),7.5,1.3+.12*i,'#c8bcd4',.26,.75,seed=i,scale=.32)
    for i in range(10):f=max(0,math.sin(a2+i*2.39));f>.12 and ball(r.choice((r.uniform(-5,-2.6),r.uniform(3.2,5.5))),r.uniform(-1,7),r.uniform(.2,1.5),.017,mat('#d8ff7a','emit',emit=4*f))
    bd=mat('#14182a','fabric')
    for i in range(6):x=-9+((i*1.7+ph*3)%10.2);z=8.6+.5*math.sin(i*2.1);f=.26*math.sin(a2*3+i);[mesh([(x,24,z),(x+q*.36,24.1,z+f),(x+q*.75,24.1,z+f*.5),(x+q*.36,23.9,z+f-.03)],[(0,1,2,3)],bd) for q in(-1,1)]
    stars(26,95,30,60,80,7);lamp(-8,-7,10,900,'#8a9cf0',4,'AREA',look=(0,5,1));lamp(8,30,6,700,'#ffb090',6,'AREA',look=(0,4,1))
LAMPS=[('door',(1.75,2.1,2.0)),('tl',(.53,2.2,1.7)),('lan',(.76,1.95,1.6)),('win',(.30,4.5,2.6))]
if __name__=='__main__':run2('u_tcut',build,(0,0,640,384),LAMPS,thr=6,feather=4)
