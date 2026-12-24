# เรือนผู้ใหญ่บ้านที่จม: ชานบ้านปูโคลน เสาจารึกระดับน้ำ โต๊ะเขียนหนังสือล้ม หีบเหล็ก กรอบรูปว่าง บันไดหน้า มองออกไปเห็นถนนกับโรงแรม
from u_s21lib import *
CAM=(-.35,-4.1,1.78);LOOK=(.15,1.6,1.10)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=26,sky=('#6aa6da','#f6e4c0',1.0) if day else ('#0b1534','#4a4a80',1.05),exposure=.2 if day else 1.1,seed=281);r=random.Random(21)
    W=wroom(-3.6,3.6,2.5,2.9,('#6e6250','#5c5242','#7c6e5a'),holes=[(-.75,1.55,0,2.35)],old=1,seed=11,floor=('#5e5240','#524636','#6a5c48'));beams(-3.6,3.6,-3,2.4,2.82,W,5)
    mm=mudm('#7a6448' if day else '#5a4c3e',.25,3.2,.45);terrain(-3.6,3.6,-5,2.5,.18,lambda x,y:-.04+.13*max(0,fbm(x,y,.7,6)+.15)+.12*max(0,abs(x)-2.5),mm);[box(-3.2+i*1.3,-.3+(i%2)*.4,2.95+.03*(i%3),.95,3.8,.03,mat('#5c443a','metal',rough=.6,var=.55,scale=4),0,rot=(0,r.uniform(-7,7),0)) for i in range(6) if i not in(2,)]
    # นอกประตู: ถนน เรือน รถ เนินโรงแรม
    terrain(-34,34,2.8,46,.5,lambda x,y:-1.7+.12*fbm(x,y,.4,2)+max(0,y-26)*.14,mudm('#86704e' if day else '#5a4c3e',.25,1.8,.4));pool(.6,8,1.6,.9,water_mat('#2c3230' if day else '#0a1424',.02,.05,2,ph),2,-1.60)
    for i,(x,y,rz) in enumerate(((-5.6,12,64),(6.4,13,-64),(-6.2,19,76),(6.6,20,-76))):e=sthouse(x,y,rz,1,0,i*7+1,.95);e.location[2]=-1.7
    e=oldcar(1.35,11.0,-24,1);e.location[2]=-1.82;dhotel(-1.2,46,1.2,6,.5,day,0 if day else 1.4);hills(day,-1)
    wd=mat('#5a5044','wood',var=.5,scale=6);rs=mat('#7a4a30','metal',rough=.7,var=.6,scale=5);al=mat('#48562e','fabric',var=.5,scale=8);pp=mat('#d8ccaa','fabric',var=.3)
    # โต๊ะเขียนหนังสือเอียง ลิ้นชักเปิด ขวดหมึก
    k=grp();box(0,0,.70,1.35,.66,.06,wd,.015);[box(a*.60,b*.27,0,.08,.08,.70,wd,.01) for a in(-1,1) for b in(-1,1)];box(.36,-.20,.44,.50,.50,.20,wd,.01);box(.36,-.52,.46,.46,.06,.16,W[2],.01);ball(.36,-.57,.54,.02,rs);cyl(-.35,.05,.76,.05,.08,mat('#2a3a48','gloss',rough=.1),r2=.04,seg=22);[box(-.05+i*.05,-.02,.765+.004*i,.26,.20,.004,pp,0,rot=(0,0,i*17)) for i in range(3)];e=endgrp(k,(-2.15,.95,-.05),24);e.rotation_euler[1]=.10
    # หีบเหล็ก กรอบรูปว่าง ปฏิทินเปื่อย เก้าอี้ล้ม โอ่งแตก
    k=grp();box(0,0,0,.95,.55,.46,rs,.03);k2=box(0,.0,.46,.98,.58,.10,mat('#5a3a28','metal',rough=.7,var=.6),.03);[box(q*.30,-.285,.08,.05,.015,.46,mat('#3a2a20','metal'),0) for q in(-1,1)];box(0,-.295,.36,.12,.03,.14,mat('#b08a40','metal',rough=.5,var=.4),.01);endgrp(k,(2.45,.70,.02),-22)
    for x,z,w,h in((-2.65,1.50,.50,.62),(-1.75,1.62,.38,.48),(2.55,1.55,.62,.46)):[box(x,2.44,z+q*(h-.05),w,.04,.05,mat('#8a6a3a','wood',var=.4),.005) for q in(0,1)];[box(x+q*(w/2-.025),2.44,z,.05,.04,h,mat('#8a6a3a','wood',var=.4),.005) for q in(-1,1)];box(x,2.46,z,w-.06,.01,h-.03,mat('#4a4438','concrete',var=.6,scale=5),0)
    k=grp();box(0,0,.42,.42,.42,.04,wd,.01);[box(a*.17,b*.17,0,.045,.045,.42,wd,0) for a in(-1,1) for b in(-1,1)];box(0,.19,.46,.42,.04,.48,wd,.01);e=endgrp(k,(.95,-.55,.24),40);e.rotation_euler[0]=1.45
    # เสามีขีดระดับน้ำทาสีขาว ผ้าสามสีซีด
    cyl(-1.02,2.05,0,.13,2.85,wd,seg=20);[box(-1.02,1.915,.35+i*.28,.16 if i%2 else .10,.01,.022,mat('#e0dcc8','wall',var=.2),0) for i in range(8)];[ring(-1.02,2.05,1.55+i*.06,.135,.020,mat(c,'fabric',var=.3),rot=(0,0,0)) for i,c in enumerate(('#a86a5a','#b8a468','#6a8a78'))]
    [tube([(x,y,.02),(x+.04*math.sin(a2+x),y,.2),(x+.09*math.sin(a2+x*2),y,h)],.009,al) for x,y,h in[(r.uniform(-3.3,3.3),r.uniform(-2,2.3),r.uniform(.2,.45)) for _ in range(24)]];[ball(-2+(i*.71%4.4),-1+(i*.47%2.6),.7+(i*.39%1.5)+.05*math.sin(a2+i),.0065,mat('#fff0c8','emit',emit=.9)) for i in range(18)]
    if day:lamp(-6,9,8,4.8,'#ffe2b0',0,'SUN',look=(1,-1,0));lamp(.4,2.2,1.6,130,'#ffe8c8',1.8,'AREA',look=(0,-2,.4));lamp(0,-4,2.7,80,'#d8e4f4',2.6,'AREA',look=(0,1,1))
    else:lamp(-6,10,8,2.0,'#a4b8f8',0,'SUN',look=(1,-1,0));lamp(0,-4,2.6,66,'#7f92e0',2.4,'AREA',look=(0,1,1));stars(90,90,8,40,60,14);lamp(-.4,-3.4,1.5,140,'#fff0d0',.08,'SPOT',look=(-2.0,1.2,.7),spot=50)
LAMPS=[('chest',(2.45,.7,.4)),('desk',(-2.15,.95,.8)),('door',(.4,2.5,1.4))]
if __name__=='__main__':run2('u_dhead',build,(0,0,640,384),LAMPS,thr=6,feather=4)
