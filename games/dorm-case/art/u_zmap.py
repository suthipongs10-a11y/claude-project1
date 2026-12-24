# ทั้งซอยจากข้างบนตอนไฟดับ: หลังคาเรียงสองฝั่งถนน บางบ้านเริ่มติดเทียนกับตะเกียงไล่กันไปเหมือนคลื่น คนถือไฟฉายเดินกลางซอย หมอกบาง ดาว
from u_s29lib import *
CAM=(-.8,-14.0,11.6);LOOK=(.15,1.7,.2)
def house(x,y,w,d,h,rf,wl,k,ph,face,seed):
    r=random.Random(seed);g=max(0,math.sin(math.tau*(ph-k)));e=round(.25+3.4*g**1.5,2);lt=mat('#ffbe62','emit',emit=e);dk=mat('#1a1410','wood',var=.3)
    box(x,y,0,w,d,h,mat(wl,'concrete',var=.35,scale=2),.02);t=mat(rf,'metal',rough=.5,var=.4,scale=5)
    if seed%4==0:
        box(x,y,h,w+.12,d+.12,.14,mat('#7a7468','concrete',var=.35),.02);box(x-w*.2,y+d*.15,h+.12,.55,.5,.45,mat('#6a6458','concrete',var=.3),.02);cyl(x+w*.24,y-.1,h+.12,.22,.46,mat('#a8b4bc','metal',rough=.35),seg=24);[tube([(x+w*.4,y-d*.4+i*.3,h+.14),(x+w*.4,y-d*.4+i*.3,h+.7)],.012,t) for i in range(3)]
        cloth(x+w*.12,y-d*.36,h+.72,.34,.42,mat(r.choice(('#c8b48a','#7a9ab8','#c87a6a')),'fabric'),ph,.08,1.2,seed)
    else:
        rh=.62+.12*(seed%3)
        for q in(-1,1):
            n=int((w+.5)/.26)
            for i in range(n):x0=x-w/2-.25+i*(w+.5)/n;x1=x0+(w+.5)/n*.92;mesh([(x0,y+q*(d/2+.28),h-.16),(x1,y+q*(d/2+.28),h-.16),(x1,y,h+rh),(x0,y,h+rh)],[(0,1,2,3)],t)
        tube([(x-w/2-.25,y,h+rh),(x+w/2+.25,y,h+rh)],.045,t);[mesh([(x+q*w/2,y-d/2,h-.02),(x+q*w/2,y+d/2,h-.02),(x+q*w/2,y,h+rh-.04)],[(0,1,2)],mat(wl,'concrete',var=.3)) for q in(-1,1)]
    # หน้าต่างด้านหน้า (หันหากล้อง) กับด้านถนน
    for i in range(2):box(x-w*.24+i*w*.48,y-d/2-.012,h*.45,w*.22,.03,h*.30,lt if (i+seed)%3 else dk,0)
    fx=x+face*(w/2+.012);box(fx,y,0,.03,.52,1.05,mat('#4a2c1a','wood',var=.3),0);[box(fx,y+q*d*.30,h*.42,.03,d*.20,h*.32,lt,0) for q in(-1,1)];g>.02 and lamp(x+face*(w/2+.42),y,.75,round(26*g**1.5,1),'#ffb050',.12)
    return g
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=33,sky=('#060c22','#1c2650',.7),exposure=2.25,seed=915);r=random.Random(11)
    box(0,8,-.1,60,60,.1,mat('#2c3228','concrete',var=.5,scale=.6),0);box(0,8,0,2.5,46,.02,mat('#4a484c','concrete',rough=.3,var=.35,scale=1.2),0);[box(q*1.36,8,0,.22,46,.05,mat('#6a675e','concrete',var=.3),.01) for q in(-1,1)]
    RF=('#7a4a38','#5c6a70','#8a5a3a','#4e6a5c','#6a4a50','#7a7a72');WL=('#8a7a62','#6f7a72','#8a6a5a','#94866a','#6a5a48');s=0
    for q in(-1,1):
        y=-7.2 if q<0 else -6.6;i=0
        while y<20:
            d=r.uniform(2.1,2.9);w=r.uniform(2.5,3.3);h=r.uniform(1.7,2.7);s+=1;house(q*(1.75+w/2),y+d/2,w,d,h,RF[s%6],WL[s%5],(y+8)/30+.06*(q>0),ph,-q,s)
            if r.random()<.75:w2=r.uniform(2.2,3.0);s+=1;house(q*(1.75+w+.5+w2/2),y+d/2+.3,w2,d*.9,r.uniform(1.6,2.4),RF[(s+2)%6],WL[(s+1)%5],(y+8)/30+.16,ph,-q,s+20)
            y+=d+r.uniform(.45,.9);i+=1
    for i in range(9):q=(-1,1)[i%2];tree(q*r.uniform(8.6,10.5),-3+i*2.5,r.uniform(2.6,3.8),r.uniform(1.0,1.4),i)
    # เสาไฟดับ สายไฟ คนถือไฟฉาย หมา รถเข็น
    pl=mat('#8a8a84','concrete',var=.3);P=[]
    for i in range(6):y=-6+i*4.2;cyl(1.32,y,0,.07,3.6,pl,seg=14);box(1.32,y,3.3,.9,.06,.06,pl,0);P.append(y)
    [tube(sag((1.32+q*.36,a,3.36),(1.32+q*.36,b,3.36),.22,12,.02*math.sin(a2)),.014,mat('#15161a','gloss')) for a,b in zip(P,P[1:]) for q in(-1,1)]
    for i,(x,y0,c) in enumerate(((-.45,-4.4,'#8a4a3e'),(.35,.2,'#3f6a8a'),(-.2,5.5,'#5a7a52'))):
        y=y0+.5*math.sin(a2+i*2);person(x,y,.02,0,1.05,c,umb=None,torch=0,arm=1);lamp(x+.2,y+.55,1.25,42,'#fff0c8',.05,'SPOT',look=(x+.2+.5*math.sin(a2+i),y+3.0,0),spot=52);ball(x+.2,y+.47,1.29,.035,mat('#ffffff','emit',emit=30))
    dog(.7,-3.2,30,'#a8743e',1,1.0,ph,0)
    [mist_card(-5+i*3.6+.3*math.sin(a2+i),9+i*2.2,.6,9,2.2,'#7a8ad0',.16,.5,seed=i,scale=.3) for i in range(4)];lamp(-10,-8,18,1900,'#8a9cf0',6,'AREA',look=(0,4,0));lamp(9,14,14,500,'#8aa0f0',5,'AREA',look=(0,4,0))
LAMPS=[('t1',(-.25,-3.9,1.3)),('t2',(.55,.7,1.3)),('t3',(0,6,1.3)),('h1',(-1.75,-5.8,1.0)),('h2',(1.75,-2,1.0)),('h3',(-1.75,3,1.0)),('h4',(1.75,7,1.0))]
if __name__=='__main__':run2('u_zmap',build,(0,0,640,384),LAMPS,thr=6,feather=4)
