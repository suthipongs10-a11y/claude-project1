# ถนนกลางหมู่บ้านตอนน้ำขึ้น: คันถนนแคบ สองข้างเป็นน้ำ ลังรูปกับแผ่นไม้ชื่อบ้านกองกลางทาง ฝนหนัก แสงดวงเดียวไกลที่ท่าเรือ
from u_s24lib import *
CAM=(.25,-6.4,1.75);LOOK=(-.05,4.5,1.05)
def gz(x,y):
    d=abs(x+.12*math.sin(y*.5));return .42*max(0,min(1,(2.05-d)/.75))-.18+.05*fbm(x,y,.8,4)+max(0,y-30)*.12
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=('#0a1026','#2c3660',.95),exposure=1.9,seed=441);r=random.Random(31)
    terrain(-24,24,-9,46,.26,gz,mudm('#6a5644',.20,2.4,.5));nwater(18,-.015,ph,60,60,'#0c2442')
    wt=water_mat('#0a1828',.03,.06,2.2,ph);[pool(x,y,a,b,wt,k,.245) for k,(x,y,a,b) in enumerate(((-.4,-2.8,.7,.30),(.6,.6,.55,.30),(-.5,4.0,.6,.4),(.4,8.0,.7,.6)))]
    for i,(x,y,rz,z,s) in enumerate(((-5.6,3.2,64,-.75,1.05),(5.7,2.6,-60,-.8,1.05),(-6.0,9.4,76,-.95,1.05),(6.1,10.2,-72,-.95,1.05),(-6.8,16.6,80,-1.1,1.1),(7.0,17.4,-78,-1.1,1.1))):sunk(x,y,rz,i*5+4,z,s)
    ow=mat('#5a4c3c','wood',var=.5,scale=6);W=[mat(q,'wood',rough=.6,var=.35) for q in('#8a6a48','#7a5a3a','#9a7a54')]
    # รั้วล้มครึ่งจม เสาไฟไม้เอียง สายหย่อน
    for q in(-1,1):
        for i in range(7):
            y=-3.4+i*2.0;t=r.uniform(-14,14);box(q*(2.75+.1*math.sin(i)),y,-.15,.09,.09,r.uniform(.6,.95),ow,.012,rot=(r.uniform(-8,8),t,0))
            if i<6 and r.random()<.75:tube([(q*2.75,y,.42),(q*2.78,y+2.0,.36)],.022,ow)
    [box(x,y,-.1,.15,.15,h,ow,.02,rot=(0,t,0)) for x,y,h,t in((-2.5,6.4,4.6,-6),(2.6,14.5,4.6,5))];tube(sag((-3.0,6.4,4.3),(3.0,14.5,4.3),.7,16,.04*math.sin(a2)),.012,ow)
    # ลังรูป สมุด แผ่นไม้ชื่อบ้าน ผ้าใบคลุมครึ่งหนึ่ง
    z=.235;crate(-.78,-1.15,z,.72,.48,.34,12,top=0);crate(-.12,-.75,z,.66,.46,.34,-8);crate(-.20,-.74,z+.365,.58,.42,.28,6,top=0);crate(-1.05,-.35,z,.6,.44,.32,28)
    pm=[mat(q,'fabric',var=.15) for q in('#e8dcc0','#c8b48a','#d8c8a4')];[box(-.78+.02*i-.16,-1.15+r.uniform(-.1,.1),z+.12+.03*(i%4),.20,.15,.004,pm[i%3],.001,rot=(r.uniform(-20,20),r.uniform(-60,-30),r.uniform(-20,20))) for i in range(12)]
    [box(-.36+i*.055,-.74,z+.40,.030,.30,.27,mat(('#3f5a6a','#8a4a3a','#5a6a4a','#a8803a')[i%4],'fabric',var=.2),.004,rot=(0,r.uniform(-6,6),0)) for i in range(7)]
    [box(.72+.03*(i%3),-1.25+.05*i,z+.035*i,.95,.20,.03,W[i%3],.008,rot=(0,0,r.uniform(-10,10))) for i in range(6)];[box(.55+j*.09,-1.15,z+.212,.05,.010,.002,mat('#e8dcc0','wall'),0) for j in range(5)]
    [box(q,yy,z,.95,.16,.03,W[0],.008,rot=(64,0,rz)) for q,yy,rz in((1.05,-.62,6),(1.15,-.50,-4))]
    # หมวดตะวันยืนเฝ้าของ ไฟฉายกวาดน้ำ
    person(.95,.55,.24,150,.98,'#7a6a48','#4a4034','#14100f',face=1,arm=1,torch=0);sw=.35*math.sin(a2);lamp(.62,.05,1.45,360,'#fff0d0',.06,'SPOT',look=(-1.2+sw,-1.8,.2),spot=44);ball(.70,.12,1.43,.035,mat('#fff6e0','emit',emit=24))
    # แสงดวงเดียวที่ปลายถนน ท่าเรือบนตลิ่ง
    fl=1+.10*math.sin(a2*2);[ (box(0,30+i*.8,1.0+i*.1,3.2,.5,.10,ow,.01)) for i in range(4)];ball(.1,27,1.95,.20,mat('#ffcf80','emit',emit=26*fl));lamp(.1,26.4,2.1,900*fl,'#ffb866',.3);[ball(.1,27.2+i*.02,1.95,.34+.22*i,mat('#ffb866','emit',emit=.0)) for i in range(0)]
    [tube([(.1+.10*math.sin(a2+i*2),25-i*1.8,.02),(.1+.12*math.sin(a2+i*2+1),24.4-i*1.8,.02)],.05,mat('#ffb060','emit',emit=1.0)) for i in range(4)]
    dhotel(11,44,1.5,-14,.62,False,1.2);hills(False);[tree(x,y,h,1.6,int(x*3)+40,0) for x,y,h in((-15,30,6),(17,33,6),(-19,36,6))]
    bigrain(ph,150,6,-3.5,10,5.4,5,.42);fm=mat('#6a86b8','emit',emit=.22)
    for i in range(16):
        x,y=r.uniform(-4.5,4.5),r.uniform(-3,7);t=(ph+i*.37)%1;R=.05+.16*t;z=.255 if abs(x)<1.5 else .012;tube([(x+R*math.cos(q*math.tau/18),y+R*.7*math.sin(q*math.tau/18),z) for q in range(19)],.005*(1-t)+.001,fm)
    [mist_card(-7+i*4.6+.4*math.sin(a2+i),7+i*4,.6,13,1.4,'#7a8cc0',.40,.55,seed=i) for i in range(4)]
    lamp(-8,8,10,1.3,'#92a8e8',0,'SUN',look=(1,2,0));lamp(-1.6,-4.6,1.9,240,'#fff0d0',.08,'SPOT',look=(-.35+.12*math.sin(a2),-.7,.4),spot=46);lamp(-3,-7,4,120,'#6a80d8',3,'AREA',look=(0,2,.6))
if __name__=='__main__':run2('u_dvroad',build,(0,0,640,384),[('far',(.1,27,1.95)),('torch',(.70,.12,1.43)),('wl',(-3.4,2,0)),('wr',(3.4,2,0))],thr=6,feather=4)
