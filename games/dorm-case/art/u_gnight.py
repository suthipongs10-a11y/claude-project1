# แถวหน้าร้านทองตอนดึก ฝนตก: ประตูเหล็กครึ่งบานแสงลอดออกมา ร่มหลายสี ผ้าพลาสติกขึง เทียนในแก้วบนโต๊ะพับ คนนั่งเก้าอี้ พื้นเปียกสะท้อนไฟ
from u_s28lib import *
CAM=(.05,-4.2,1.62);LOOK=(.05,2.0,1.42)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=25,sky=('#070c20','#1c2450',.6),exposure=1.55,seed=810);r=random.Random(5);wet(-9,9,-6,2.6,ph,(),seed=9,asp='#3e3c42',rough=.09);goldfront(2.4,ph,.55,1.35)
    for q in(-1,1):
        box(q*4.75,3.0,0,3.8,1.4,5.6,mat(('#5a5a5e','#4c5458')[q>0],'concrete',var=.3),0);sh=mat('#5a646a','metal',rough=.45,var=.25);[box(q*4.75,2.27,.05+j*.11,2.9,.05,.095,sh,.012) for j in range(23)];[box(q*(4.2+i*1.1),2.28,3.7,.7,.05,1.0,mat('#ffc573','emit',emit=1.3) if (i+(q>0))%2==0 else mat('#141c2c','gloss',rough=.15),0) for i in range(2)]
    # ผ้าพลาสติกขึงจากหน้าร้าน
    n=12;V=[]
    for j in range(5):
        for i in range(n+1):x=-3.2+i*6.4/n;y=2.15-j*.52;V.append((x,y,2.58-j*.10-.10*math.sin(math.pi*((i%3)/3))-.03*math.sin(a2+i*.8+j)))
    mesh(V,[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(4) for i in range(n)],gmat('#7ab8e0',.30,.15),True);[tube([(x,.07,2.18),(x,.07,0)],.018,mat('#9aa2a8','metal')) for x in(-3.2,3.2)]
    # โต๊ะพับ เทียนในแก้ว กล่อง
    wt=mat('#c8c8c4','gloss',rough=.35,var=.1);st=mat('#9aa2a8','metal',rough=.35)
    for x in(-.68,.72):
        box(x,1.05,.70,1.32,.58,.035,wt,.01);[tube([(x+a*.58,1.05+b*.22,.70),(x+a*.52,1.05-b*.22,0)],.014,st) for a in(-1,1) for b in(-1,1)]
        [vbox(x-.52+i*.17,1.14+j*.0,.735,1 if i%3==0 else 0,LET[i],seed=i,c=('#8a1626','#1c2c5a')[i%3==1]) for i in range(7) for j in range(1)];[cand(x-.42+i*.42,.86,.735,.10,ph,i+x,9,1,1.0) for i in range(3)]
    [cand(x,y,0,.10,ph,i,7,1,1.1) for i,(x,y) in enumerate(((-1.9,.30),(1.75,.15),(-2.9,-.35),(2.9,-.2)))]
    queue([(-1.75,1.5),(-2.3,1.2),(-3.0,1.25),(-3.6,.8),(1.9,1.5),(2.45,1.25),(3.05,1.3),(3.7,.9)],ph,4,2);sitter(-2.35,.05,5,ph,26,hold='phone');pchair(-2.35,.10,26,'#c8503a');sitter(-1.35,.45,11,ph,14,hold='none');pchair(-1.35,.50,14,'#3a8a6a');sitter(2.25,.05,9,ph,-24,hold='bag');pchair(2.25,.10,-24,'#3a6a9a');dog(1.25,.10,-24,'#a8743e',0,1.0,ph,1)
    [tube(sag((-7,3+i*.2,5.0+i*.3),(7,3.4,5.1+i*.3),.4,16,.03*math.sin(a2+i)),.010,mat('#17181c','gloss')) for i in range(2)];bigrain(ph,120,4.5,-2.5,2.0,4.4,5,.42)
    for i in range(9):t=(ph+i*.37)%1;ring(r.uniform(-3.2,3.2),r.uniform(-2.4,-.4),.012,.03+.16*t,.0035,mat('#cfe0ff','emit',emit=round(.7*(1-t),2)),rot=(0,0,0))
    lamp(-4.2,-2.5,4.6,150,'#ffb060',.35);lamp(4.5,-3.5,4.2,90,'#7a94e8',2.2,'AREA',look=(0,1.4,1));lamp(0,-3.6,2.6,34,'#a8b4f0',1.8,'AREA',look=(0,1.4,1.1))
LAMPS=[('sign',(0,2.1,3.1)),('c1',(-.68,.86,.90)),('c2',(.72,.86,.90)),('c3',(-1.9,.3,.15)),('c4',(1.75,.15,.15)),('in',(0,3.6,1.0)),('win',(-4.2,2.2,4.2))]
if __name__=='__main__':run2('u_gnight',build,(0,0,640,384),LAMPS,thr=6,feather=4)
