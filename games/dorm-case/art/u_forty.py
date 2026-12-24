# โถงชั้นล่างที่มีคนนั่งรออยู่สี่สิบคน: เก้าอี้พลาสติกหกแถว ทุกคนหันมาทางเรา ลังน้ำ โต๊ะกล่องพัสดุ ฝนนอกประตูกระจก
from u_s20lib import *
CAM=(.10,-4.7,2.02);LOOK=(.0,1.4,.90)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=NIGHT,exposure=1.35,seed=201);r=random.Random(11)
    wl=mat('#6a6458','wall',var=.14);mb=mat('#7a7268','tile',rough=.2,var=.25,scale=2);st=mat('#a8b0b4','metal',rough=.22,var=.08);dk=mat('#17191d','gloss',rough=.35,var=.05);X=3.9;Y=4.4
    tiles(-4.1,4.1,-5.6,4.6,.75,('#8a8478','#7e786c','#949084'),'#4a463e',rough=.14,seed=8);wall(Y,-X,X,0,3.1,wl,holes=[(-3.4,0,-1.45,2.5)]);box(1.1,Y-.06,0,5.0,.08,1.05,mb,0);[box(s*(X+.05),-.6,0,.1,10.2,3.1,wl,0) for s in(-1,1)];box(0,-.6,3.1,8.2,10.4,.08,mat('#3a3830','wall'),0)
    # ประตูกระจก ฝน ไฟรถผู้กอง
    rainwin(-2.42,Y+.05,.02,1.95,2.42,ph,mat('#7f8a8c','metal',rough=.3),2,7,.5);box(-2.42,Y-.7,.004,1.5,.9,.014,mat('#3a3f44','fabric',var=.2,scale=14),.004)
    # ลิฟต์สองตัวกับป้าย
    for i,x in enumerate((.35,1.75)):
        box(x,Y-.10,0,1.06,.06,2.22,mat('#4a4a48','metal',rough=.35),.01);[box(x+s*.235,Y-.14,.02,.46,.03,2.08,st,.004) for s in(-1,1)];box(x,Y-.14,2.30,.42,.04,.17,dk,.006)
        art(f'ff{i}',200,82,lambda d,w,h,i=i:(d.rectangle((0,0,w,h),fill=(20,8,6)),d.text((w*.30,-6),'13'[i],font=F(76),fill=(255,120,70)),d.polygon([(w*.68,60),(w*.80,60),(w*.74,24)],fill=(255,120,70))),x,Y-.165,2.385,.38,.145,emit=3)
    clock(3.05,Y-.05,2.35,.26,10,25+int(ph*2),sec=a2/8)
    # คนนั่ง: ห้าแถว เว้นทางเดินกลาง แถวหลังสุดนั่งลังน้ำ
    cc=['#3a6a9a','#a8483a','#3f7a5a','#b8863a'];n=0
    for j in range(6):
        y=-1.35+j*.92
        for i in range(8):
            if i in(3,4) and j<1:continue
            x=(-2.85+i*.72 if i<4 else -2.35+i*.72)+r.uniform(-.05,.05);n+=1;rz=r.uniform(-7,7)-x*3.0
            if j==5 and i%3==1:box(x,y,0,.42,.36,.42,mat('#8aa8b8','gloss',rough=.4,var=.15),.02)
            else:pchair(x,y,rz,cc[(i*3+j)%4])
            q=math.sin(a2+n*1.9);sitter(x,y-.02,n*13+j,ph,rz,turn=(9*q if n%4==0 else 3*q)-x*4,nod=(5*q if n%5==1 else 1.5*q)-4,look=(1 if q>.4 else -1 if q<-.6 else 0) if n%6==2 else 0)
    # โต๊ะกล่องพัสดุกลางทางเดิน: โทรศัพท์เปิดลำโพง สมุดปกเขียว นกหวีด
    g=grp()
    box(.12,-2.95,0,.86,.52,.60,mat('#a87c50','fabric',var=.2),.012);box(.12,-3.215,.08,.10,.004,.52,mat('#d8c89a','gloss',rough=.3),0);box(-.14,-2.92,.602,.26,.34,.028,mat('#3f7a4a','fabric',var=.12),.006,rot=(0,0,9));box(-.14,-3.02,.631,.13,.05,.002,mat('#efe8d4','fabric'),0,rot=(0,0,9))
    k=grp();cyl(0,0,.012,.018,.030,mat('#d8b04a','metal',rough=.2),rot=(90,0,0),seg=20);box(.03,0,.022,.045,.022,.014,mat('#d8b04a','metal',rough=.2),.004);tube([(-.018,0,.02),(-.07,.05,.004),(-.02,.12,.004),(.08,.10,.004)],.0035,mat('#c83a2e','fabric'));endgrp(k,(.16,-3.08,.602),20)
    k=grp();p=1+.5*math.sin(a2*2);box(0,0,0,.085,.170,.010,dk,.006);box(0,0,.0105,.074,.152,.002,mat('#7af0d4','emit',emit=round(2.6*p,2)),0);[ring(0,0,.014+.03*q,.06+.07*q+.05*((ph*2)%1),.0022,mat('#7af0d4','emit',emit=round(max(.02,1.2-.5*q-1.0*((ph*2)%1)),2)),rot=(0,0,0)) for q in range(2)];endgrp(k,(.34,-2.92,.602),-14);lamp(.14,-1.72,.86,round(7*p,2),'#7af0d4',.10)
    endgrp(g,(-.10,1.35,0),0,1.0)
    # ไฟหลอดยาวสองราง แสงข้าง
    for y in(-.6,2.2):box(0,y,3.05,3.2,.20,.04,mat('#fff0d8','emit',emit=1.8),0)
    lamp(0,-.6,3.0,62,'#ffe6c4',(3.0,.5),'AREA',look=(0,-.9,0));lamp(0,2.2,3.0,54,'#ffe2b8',(3.0,.5),'AREA',look=(0,1.9,0));lamp(-2.4,Y-.4,1.9,22,'#8fb0ff',(1.8,2),'AREA',look=(-1.4,0,.4));lamp(-2.9,-3.8,2.6,30,'#ffb878',1.4,'AREA',look=(-.6,0,.8));lamp(3.1,-3.6,2.6,26,'#7fa4ff',1.4,'AREA',look=(1.2,0,.8))
LAMPS=[('phone',(.24,-1.57,.62)),('t1',(0,-.6,3.05)),('t2',(0,2.2,3.05)),('door',(-2.42,4.4,1.4)),('clock',(3.05,4.35,2.35))]
if __name__=='__main__':run2('u_forty',build,(0,0,640,384),LAMPS,thr=6,feather=4)
