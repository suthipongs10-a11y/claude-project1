# น้ำขึ้นคืนนี้: ถนนใต้อ่างกำลังจม รถเก่าน้ำถึงประตู ไฟฉายกวาด ไฟหมู่บ้านไม่มีแล้ว แสงจันทร์บนน้ำ ตะเกียงลอย
from u_s21lib import *
from u_muds import CAM,LOOK,gz,village
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=('#6fa8d8','#f0e4c8',1.0) if day else ('#0a1230','#3c4478',1.0),exposure=.05 if day else 1.45,seed=213);r=random.Random(77)
    terrain(-26,26,-9,46,.4,gz,mudm('#7a6448' if day else '#5a4c3e',.5,2.2,.45));village(1,0,day);e=oldcar(.35,4.6,-24,1)
    wz=.44+.012*math.sin(a2);box(0,18,wz,60,60,.02,water_mat('#4f7f88' if day else '#12305a',.09,.03,1.6,ph,stretch=(1,2.4,1)),0)
    # วงคลื่นรอบรถและเสา เศษไม้ ใบไม้ ตะเกียงลอย
    fm=mat('#dcebea' if day else '#9ab4e0','emit',emit=.5 if day else .35)
    for i,(x,y,R) in enumerate(((.35,4.6,1.7),(.35,4.6,2.3),(-3.1,3.0,.35),(3.2,3.6,.4),(-1.0,-.6,.30),(-1.0,-.6,.52))):
        R=R*(1+.06*math.sin(a2+i));tube([(x+R*math.cos(q*math.tau/40),y+R*.7*math.sin(q*math.tau/40),wz+.025) for q in range(41)],.007,fm)
    wd=mat('#6a5a48','wood',var=.4,scale=6);[box(x+.05*math.sin(a2+i),y,wz-.01,w,.12,.05,wd,.01,rot=(0,0,q)) for i,(x,y,w,q) in enumerate(((-1.9,1.0,.9,24),(2.3,.6,.7,-34),(1.2,-1.6,.5,12),(-3.0,6.8,1.2,60)))]
    b=.02*math.sin(a2);box(-1.0,-.6,wz+b,.36,.36,.07,wd,.03,rot=(0,0,15));plamp(-1.0,-.6,wz+.07+b,.2,ph,0 if day else 90,.12 if day else 1.1)
    # เรือของลุงเชยกับสลิง และคนสองคนบนเรือ ไฟฉายส่องที่รถ
    e=longboat(-2.4,7.6,-28,'#2f7a8a',wz-.12+b,1);person(-2.0,7.3,wz+.05+b,150,.86,'#5a7a8a','#3a3a34','#b8b4aa',arm=1);tube(sag((-1.6,6.9,wz+.6),(-.2,5.6,wz+.12),.12,14),.022,mat('#c8a860','metal',rough=.4))
    if not day:
     lamp(-1.75,6.8,1.7,320,'#fff0d0',.08,'SPOT',look=(.5,4.4,.7),spot=34+3*math.sin(a2));ball(-1.75,6.75,1.62,.05,mat('#fff6e0','emit',emit=30))
     lamp(3.4,-4.6,1.9,260,'#fff0d0',.08,'SPOT',look=(.4+.3*math.sin(a2),4.4,.6),spot=26)
    dhotel(9.5,40,5.2,-14,.62,day,0 if day else 2.2);[tree(x,y,h,1.6,int(x*3)+40,gz(x,y)) for x,y,h in((-13,30,5),(16.5,36,5.6),(20,31,6),(-17,34,6))];hills(day)
    if day:
        lamp(8,-6,12,4.4,'#ffe2b0',0,'SUN',look=(-1,5,0));lamp(-4,-6,5,90,'#c8dcf4',4,'AREA',look=(0,2,1));[mist_card(-10+i*9+.5*math.sin(a2+i),30+i*3,5+i,20,2.4,'#fff4dc',.30,1.0,seed=i) for i in range(3)];return
    stars(170,120,14,60,100,48);ball(-16,95,25,2.0,mat('#fff2d8','emit',emit=5))
    [mist_card(-6+i*4+.5*math.sin(a2+i),5+i*4,.9,12,1.3,'#8fa4d8',.34,.6,seed=i) for i in range(4)]
    lamp(-10,16,11,2.1,'#a4b8f8',0,'SUN',look=(1,0,0));lamp(-3,-7,4,70,'#6a80d8',3,'AREA',look=(0,2,1))
LAMPS=[('lamp',(-1.0,-.6,.7)),('torch',(-1.75,6.75,1.62)),('moon',(-16,95,25)),('hotel',(9.5,38,8))]
if __name__=='__main__':run2('u_dtide',build,(0,0,640,384),LAMPS,thr=6,feather=4)
