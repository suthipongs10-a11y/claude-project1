# ก่อนสว่างวันที่ 31 ธันวาคม 2548: ทางลงเนินไปหมู่บ้าน ผู้หญิงผ้ากันเปื้อนสีส้มเดินคนเดียว บ้านมีไฟดวงเดียว หมอก ฟ้าเริ่มแดง โรงแรมอยู่ข้างหลัง
from u_s24lib import *
CAM=(1.1,-7.2,2.5);LOOK=(-.1,4.5,.85)
def px_(y):return .55*math.sin(y*.32)+.25
def gz(x,y):
    s=-.055*max(0,y+2);d=abs(x-px_(y));return s+.12*fbm(x,y,.45,6)*min(1,d*.8)+.16*max(0,min(1,(d-.75)/.8))+max(0,abs(x)-9)*.12+max(0,y-34)*.22
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=28,sky=('#16224e','#d87a5a',1.15),exposure=1.55,seed=511);r=random.Random(5)
    terrain(-26,26,-10,50,.34,gz,mat('#3c4a30','concrete',var=.4,scale=2,rough=.95));pm=mat('#8a6e50','concrete',var=.35,scale=3,rough=.9)
    V=[];F=[]
    for i in range(56):y=-8+i*.55;w=.62+.10*math.sin(i);V+=[(px_(y)-w,y,gz(px_(y)-w,y)+.028),(px_(y)+w,y,gz(px_(y)+w,y)+.028)];i and F.append((2*i-2,2*i-1,2*i+1,2*i))
    mesh(V,F,pm);[rock(px_(y)+q*(.75+r.uniform(0,.3)),y,gz(px_(y)+q*.9,y)+.03,r.uniform(.05,.13),mat('#6a6458','concrete',var=.4),i,(1.2,1,.7)) for i,(y,q) in enumerate([(-6+k*.62,1 if k%2 else -1) for k in range(26)])]
    grass(420,(-9,9),(-6,16),gz,('#4a6a38','#5a7a40','#3a5230'),(.12,.34),3,keep=lambda x,y:abs(x-px_(y))>.85,phase=ph)
    # บ้านเลขที่เจ็ดของเธอ ไฟครัวดวงเดียว เรือนอื่นมืด ศาลา
    sthouse(-3.7,6.0,38,0,1.1,seed=7,s=1.0).location.z=gz(-3.7,6.0)-.05
    for i,(x,y,rz,s) in enumerate(((3.9,8.5,-46,1.0),(-6.4,12.5,60,1.05),(5.2,14.5,-60,1.05),(-2.4,17.5,16,1.0),(2.4,20,-12,1.0),(-7.5,20,60,1.1),(7.5,22,-50,1.1))):e=sthouse(x,y,rz,0,0,seed=i*5+3,s=s);e.location.z=gz(x,y)-.05
    # ผู้หญิงเดินลงเนิน เห็นหลัง กอดห่อผ้า ไฟฉายส่องพื้น
    y=1.15;x=px_(y);b=.018*abs(math.sin(a2*2));person(x,y,gz(x,y)+.03+b,8,.80,'#d8743a','#4a3a4a','#17110f',True,arm=1);box(x-.02,y+.21,gz(x,y)+.76+b,.30,.20,.20,mat('#8a7a8a','fabric',var=.35,scale=8),.07);tube([(x-.14,y-.095,gz(x,y)+.80+b),(x,y-.125,gz(x,y)+.79+b),(x+.14,y-.095,gz(x,y)+.80+b)],.011,mat('#f0e4d0','fabric'));[tube([(x+q*.01,y-.125,gz(x,y)+.79+b),(x+q*.07+.01*math.sin(a2),y-.14,gz(x,y)+.62+b)],.010,mat('#f0e4d0','fabric')) for q in(-1,1)]
    sw=.10*math.sin(a2*2);lamp(x+.16,y+.42,gz(x,y)+1.0,150,'#fff0d0',.05,'SPOT',look=(px_(4.0)+sw,4.0,gz(px_(4.0),4.0)),spot=36);ball(x+.17,y+.40,gz(x,y)+1.0,.030,mat('#fff6e0','emit',emit=18));lamp(x+.1,y+.7,gz(x,y)+.5,7,'#ffd8a8',.2)
    [ (box(q,yy,gz(q,yy)-.1,.08,.08,.85,mat('#5a4636','wood',var=.4),.01)) for q,yy in((-1.7,-3.6),(-1.95,-1.6),(-1.6,.6),(-1.0,2.9),(2.2,-3.0),(2.5,-.8),(2.3,1.6))]
    [tube(sag((a[0],a[1],gz(*a)+.62),(b_[0],b_[1],gz(*b_)+.62),.06,8),.012,mat('#6a5a48','wood')) for a,b_ in(((-1.7,-3.6),(-1.95,-1.6)),((-1.95,-1.6),(-1.6,.6)),((-1.6,.6),(-1.0,2.9)),((2.2,-3.0),(2.5,-.8)),((2.5,-.8),(2.3,1.6)))]
    [tree(x_,y_,h,rr,int(x_*3)+70,gz(x_,y_)) for x_,y_,h,rr in((-6.2,1.5,5.0,1.7),(6.6,3.0,5.4,1.8),(-11,9,5.6,1.8),(11,12,6,1.9),(-14,20,6,1.8),(14,24,6,1.8))]
    # ไกล: น้ำเริ่มขึ้นปลายหมู่บ้าน เขา ฟ้าแดง
    box(0,44,-1.55,80,34,.02,water_mat('#c87a68',.05,.03,1.4,ph,stretch=(1,2.6,1)),0);hills(False,-1.5,None,3);ball(-3,120,1.5,9,mat('#ff9a5a','emit',emit=.9),(2.2,1,.6));stars(50,120,24,60,90,14)
    [mist_card(-8+i*5+.6*math.sin(a2+i),9+i*4,-.1-.18*i,15,1.7,'#e0b8c0',.52,.55,seed=i) for i in range(5)]
    [tube([(-7+i*1.3+.3*math.sin(a2),30-i*.6,8.4+.35*(i%3)),(-6.8+i*1.3+.3*math.sin(a2),30-i*.6,8.25+.35*(i%3)+.10*math.sin(a2*2+i)),(-6.6+i*1.3+.3*math.sin(a2),30-i*.6,8.4+.35*(i%3))],.020,mat('#1a1a2a','fabric')) for i in range(5)]
    lamp(-6,30,6,1.5,'#ff9a78',0,'SUN',look=(0,0,0));lamp(4,-9,6,150,'#7a8ce0',4,'AREA',look=(0,2,0))
if __name__=='__main__':run2('u_ddawn48',build,(0,0,640,384),[('torch',(px_(1.15)+.17,1.55,.9)),('house',(-3.6,4.2,2.0)),('sun',(-3,120,3))],thr=6,feather=4)
