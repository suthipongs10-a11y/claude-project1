# ขอบไร่อ้อยก่อนสาง: กำแพงอ้อยสองข้างถนนดิน เสาเชือกกั้น โคมถือวางริมทาง หมอกคลาน ดวงจันทร์หลังภูเขา หิ่งห้อย ไฟหน้าอำเภอไกล ๆ
from u_s38lib import *
CAM=(-.15,-5.0,1.45);LOOK=(.25,4,1.75)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=24,sky=('#0b1a38','#486890',1.0),exposure=1.45,seed=1403);r=random.Random(9);gm=mat('#6a5038','concrete',var=.42,scale=1.1);rx=lambda y:.25+.35*math.sin(y*.16)
    terrain(-14,14,-7,34,.35,lambda x,y:.02+.035*fbm(x,y,1.1,3)+(.09 if abs(x-rx(y))>1.75 else 0)-(.055 if .42<abs(x-rx(y))<.78 else 0),gm);moonvalley(ph,9,mist=4,cols=('#2a4468','#1c3050','#122238'));ball(5.5,50,19.5,1.9,mat('#f8f0d4','emit',emit=3.8));lamp(6,30,15,2.6,'#a8c4f8',.1,'SUN',look=(0,3,0))
    P=[]
    for i in range(330):
        q=-1 if i%2 else 1;y=-3.4+27*(r.random()**1.25);d=2.05+abs(r.gauss(0,1.0))*1.5
        if y<-.6 and q*d+rx(y)>-1 and d<2.5:d+=.5
        P.append((rx(y)+q*d,y))
    canes(P,ph,3,2.75,2.6,.08);grass(900,(-7,7),(-3.6,12),lambda x,y:.07,h=(.10,.34),colors=('#4a5a2e','#5a6a34','#3a4a26'),seed=4,phase=ph,amp=.05,keep=lambda x,y:1.35<abs(x-rx(y))<2.5)
    # แอ่งน้ำในรอยล้อ ใบอ้อยแห้งบนทาง
    for x,y,a,b in((.80,-.9,.13,.52),(-.32,1.5,.12,.60),(.95,3.3,.14,.7)):pool(x+rx(y)-.25,y,a,b,mat('#7a90b0','gloss',rough=.04,var=0),int(y*3+9),.030)
    dl=[mat(c,'fabric',var=.2) for c in('#a89a5a','#8a7a42','#b8aa6a')];[box(rx(y)+r.uniform(-1.5,1.5),y,.055+r.uniform(0,.02),r.uniform(.2,.5),.022,.004,dl[i%3],0,rot=(0,r.uniform(-6,6),r.uniform(0,180))) for i,y in enumerate([r.uniform(-2.6,8) for _ in range(120)])]
    # เสาไม้ไผ่ เชือกกั้นห้อย โคมถือกับโคมแขวนปลายไม้
    bm=mat('#a89858','wood',rough=.45,var=.3);S=[(-1.55,1.1),(-1.15,2.9),(.10,3.7),(1.55,3.0),(2.05,1.3)];[cyl(x,y,0,.026,1.12,bm,seg=14) for x,y in S];rp=mat('#d8cfb0','fabric',var=.2)
    for i,((x,y),(u,v)) in enumerate(zip(S,S[1:])):tube([(x+(u-x)*t+.02*math.sin(a2+i)*math.sin(math.pi*t),y+(v-y)*t,.98-.20*math.sin(math.pi*t)) for t in[j/12 for j in range(13)]],.011,rp)
    tube([(-1.95,.35,0),(-1.86,.35,1.75),(-1.62,.33,2.02)],.020,bm);lant(-1.60,.32,1.62,1.15,'#ff9a34',1.7*(1+.06*math.sin(a2*2)),.05*math.sin(a2),58,2.0);lamp(-1.5,-.2,1.5,18,'#ffb868',.4)
    x,y=1.15,.25;dk=mat('#2a2e30','metal',rough=.45);cyl(x,y,.05,.085,.05,dk,seg=24);cyl(x,y,.10,.062,.16,mat('#ffc878','emit',emit=5*(1+.07*math.sin(a2*2+1))),seg=24);[tube([(x+.075*math.cos(q),y+.075*math.sin(q),.09),(x+.075*math.cos(q),y+.075*math.sin(q),.28)],.006,dk) for q in(.4,2,3.6,5.2)];cyl(x,y,.26,.085,.06,dk,seg=24,r2=.03);ring(x,y,.36,.07,.007,dk);lamp(x,y-.12,.34,36,'#ffb868',.06)
    # ปลายถนน: ไฟดวงเล็กของตลาดกับโคมที่แขวนรอไว้
    [ball(rx(24)-1.6+i*.42,25+.3*(i%3),1.6+.25*math.sin(i*1.3),.075,mat(LC[i%5],'emit',emit=5*(1+.2*math.sin(a2+i*2)))) for i in range(9)];lamp(rx(24),23,2.0,60,'#ffb050',.5)
    [ball(-3.4+(i*1.37)%7+.22*math.sin(a2+i),.6+(i%6)*.9,.4+(i*.53)%1.6+.10*math.cos(a2+i*2),.014,mat('#d8f07a','emit',emit=13*max(0,math.sin(a2+i*1.9)))) for i in range(18)];[mist_card(-3.5+i*2.6+.35*math.sin(a2+i),4.5+i*2.2,.20,6.5,1.1,'#a8c0e0',.34+.05*math.sin(a2+i),.65,seed=i+5,scale=.4) for i in range(5)];lamp(0,-5.2,3.4,26,'#8aa4e0',2.2,'AREA',look=(0,2,.8))
LAMPS=[('lan',(-1.60,.32,1.62)),('hand',(1.15,.25,.18)),('moon',(5.5,50,19.5)),('town',(.3,25,1.7)),('mist',(0,7,.6))]
if __name__=='__main__':run2('u_afield',build,(0,0,640,384),LAMPS,thr=6,feather=4)
