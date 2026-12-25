# ใต้ต้นจามจุรี: ต้นใหญ่แผ่กิ่งคลุมทั้งภาพ มอเตอร์ไซค์คันเก่าจอดนิ่ง ใบไม้ทับเบาะ โคมเก่าแขวนกิ่ง หิ่งห้อย ตัวตึกอยู่ไกลขวา หมอกเรี่ยพื้น
from u_s37lib import *
CAM=(-.1,-4.4,1.35);LOOK=(.1,3,1.55)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=25,sky=('#0b1634','#30466e',1.0),exposure=1.5,seed=1304);r=random.Random(41);gm=mat('#4a4a36','concrete',var=.45,scale=.8);terrain(-22,22,-6,40,.5,lambda x,y:.02+.05*fbm(x,y,.5,3)+.05*max(0,abs(x)-7),gm);stars(110,60,8,34,42,3)
    hills(((46,11,'#1e2c50',.7),(36,7.5,'#15203c',.6)),9);hosp(11.5,20,{},'#8a8a80',21)
    # ลำต้น กิ่ง พุ่มใบ
    bk=mat('#4e3a2c','wood',rough=.8,var=.5,scale=5);T=[(.95,2.9,-.1),(.9,2.85,.9),(.75,2.8,1.8),(.65,2.8,2.5)];tube(T,.40,bk);[tube([(.95+math.cos(a)*.25,2.9+math.sin(a)*.25,.42),(.95+math.cos(a)*.62,2.9+math.sin(a)*.55,.10),(.95+math.cos(a)*1.25,2.9+math.sin(a)*1.0,-.03)],.12,bk) for a in[i*math.tau/8+.2 for i in range(8)]]
    BR=[[(.65,2.8,2.4),(-.8,2.6,3.2),(-2.6,2.3,3.7),(-4.6,2.2,3.9)],[(.65,2.8,2.4),(1.9,2.9,3.2),(3.6,3.1,3.7),(5.4,3.2,3.9)],[(.65,2.8,2.4),(.4,3.4,3.7),(.0,4.0,4.7)],[(-.8,2.6,3.2),(-1.6,3.2,3.9),(-2.4,4.0,4.4)],[(1.9,2.9,3.2),(2.4,2.2,3.7),(3.0,1.5,4.0)]]
    [tube(b,w,bk) for b,w in zip(BR,(.19,.18,.17,.11,.10))];lf=[mat(c,'fabric',var=.45,scale=9) for c in('#2e4424','#3a522a','#26381e','#46602f')]
    for i in range(1500):
        a=r.uniform(-5.8,6.2);y=r.uniform(1.2,4.8);z=3.25+1.25*(1-(a/6.4)**2)+r.uniform(-.28,.75)+.02*math.sin(a2+a*2);s=r.uniform(.10,.19);box(a,y,z,s*1.5,s,.012,lf[i%4],0,rot=(r.uniform(-45,45),r.uniform(-45,45),r.uniform(0,180)))
    [ball(-5+i*1.25,3.6+.6*(i%2),4.65+.6*(1-((i-4)/5)**2),1.0,lf[i%4],(1.3,1.1,.55)) for i in range(9)]
    # ไม้เลื้อยห้อย แกว่ง
    for i in range(16):xx=r.uniform(-4.5,5);l=r.uniform(.4,1.1);yy=r.uniform(1.6,3);tube([(xx,yy,3.6),(xx+.03*math.sin(a2+i),yy,3.6-l*.5),(xx+.08*math.sin(a2+i),yy,3.6-l)],.008,lf[i%4])
    # มอเตอร์ไซค์ ใบไม้ทับเบาะและรอบล้อ
    mcycle(-.95,1.05,.05,-20,'#7a2a24',1.0);dl=[mat(c,'fabric',var=.3) for c in('#a8843a','#8a6a2e','#6a6a34','#b89a4a')];ca=math.cos(math.radians(-20));sa=math.sin(math.radians(-20))
    for i in range(46):u=r.uniform(-.58,.04);v=r.uniform(-.10,.10);box(-.95+u*ca-v*sa+.0,1.05+u*sa+v*ca-.09,.835+r.uniform(0,.03),.06,.035,.003,dl[i%4],0,rot=(r.uniform(-20,20),r.uniform(-20,20),r.uniform(0,180)))
    for i in range(420):xx=r.gauss(-.3,2.0);yy=r.gauss(1.4,1.4);box(xx,yy,.075+r.uniform(0,.02),.075,.04,.003,dl[i%4],0,rot=(r.uniform(-22,22),r.uniform(-22,22),r.uniform(0,180)))
    grass(420,(-6,6),(-1.6,6),lambda x,y:.03,h=(.08,.26),colors=('#2c4024','#3a5030','#24341e'),seed=4,phase=ph,amp=.04,keep=lambda x,y:not(-2.1<x<.5 and .2<y<1.9) and abs(x-.95)+abs(y-2.9)>.8)
    # โคมเก่าแขวนกิ่ง แสงอุ่น ม้านั่ง
    s=.08*math.sin(a2);tube([(-.55,1.9,3.2),(-.55+s*.6,1.9,2.35)],.008,mat('#1a1c1e','metal'));lx=-.55+s*.7;cyl(lx,1.9,2.28,.085,.05,mat('#2a3a34','metal',rough=.5),seg=22,r2=.03);cyl(lx,1.9,2.08,.06,.20,mat('#ffa050','emit',emit=.75),seg=22);cyl(lx,1.9,2.03,.08,.04,mat('#2a3a34','metal',rough=.5),seg=22);lamp(lx,1.72,1.86,120,'#ffbe72',.02);lamp(lx,1.2,2.2,30,'#ffbe72',.3)
    wd=mat('#6a4c34','wood',rough=.5,var=.4);[box(2.75,1.7+q*.16,.44,1.45,.13,.045,wd,.008,rot=(0,0,-8)) for q in(-1,0,1)];[box(2.75+q*.55,1.7,0,.09,.42,.44,wd,.01) for q in(-1,1)]
    # ใบไม้ร่วง หิ่งห้อย หมอก
    for i in range(12):t=(ph+i/12)%1;x=-3.6+(i*1.7)%7+.35*math.sin(t*9+i);box(x,.6+(i%4)*.7,.1+3.0*(1-t),.075,.045,.003,dl[i%4],0,rot=(80*math.sin(t*14+i),60*math.cos(t*11+i),t*400+i*40))
    [ball(-3.8+(i*1.37)%7.6+.25*math.sin(a2+i),1.2+(i%5)*.9,.5+(i*.61)%1.7+.12*math.cos(a2+i*2),.016,mat('#d8f07a','emit',emit=14*max(0,math.sin(a2+i*1.9)))) for i in range(18)]
    [mist_card(-5+i*4.5+.4*math.sin(a2+i),6.0+i*.6,.0,7,1.0,'#8aa4d8',.34+.05*math.sin(a2+i),.6,seed=i+2,scale=.4) for i in range(3)];lamp(-9,6,11,1.3,'#8aa8f4',.1,'SUN',look=(1,3,0));lamp(0,-5,3.6,26,'#8aa4e0',2.4,'AREA',look=(0,2,.8))
LAMPS=[('lan',(-.55,1.9,2.18)),('bike',(-.95,1.0,.6)),('mist',(0,6,.5)),('bld',(11.5,18,6))]
if __name__=='__main__':run2('u_ftree',build,(0,0,640,384),LAMPS,thr=6,feather=4)
