# ปลายราง: หัวรถจอดชิดแท่นกันชนแดง แดดเช้าเฉียงผ่านไอน้ำ คนเต็มชานชาลา ธงราวพลิ้ว ดอกไม้ นก สุดรางมีหญ้ากับดอกไม้ขึ้น
from u_s30lib import *
from u_s25lib import flags
CAM=(-2.35,-6.3,1.95);LOOK=(.85,5.0,1.72)
def loco(ph,x,y,z):
    a2=math.tau*ph
    b=.012*math.sin(a2*2);k=grp();gn=mat('#2f6a72','gloss',rough=.32,var=.2,scale=2);crm=mat('#e0d2a6','gloss',rough=.35,var=.12);dk=mat('#14171a','metal',rough=.5,var=.2);ch=mat('#c0c6c8','metal',rough=.2,var=.15)
    box(0,3.0,.42,2.5,6,1.45,gn,.10);box(0,3.0,1.35,2.54,6.02,.24,crm,.04);box(0,3.35,1.85,2.42,5.4,1.15,gn,.12);n=10;V=[]
    for i in range(n+1):a=math.pi*i/n;V+=[(1.24*math.cos(a),.55,2.98+.36*math.sin(a)),(1.24*math.cos(a),6,2.98+.36*math.sin(a))]
    mesh(V+[(0,.55,2.98)],[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n)]+[(2*i,2*i+2,2*n+2) for i in range(n)],gn,True)
    for q in(-1,1):
        box(q*.58,.625,2.05,.88,.05,.70,dk,.05);box(q*.58,.595,2.10,.78,.03,.60,mat('#ffb868','emit',emit=.42+.03*math.sin(a2+q)),.03);a=math.radians(20+14*math.sin(a2));tube([(q*.58,.56,2.66),(q*.58+.5*math.sin(a),.555,2.66-.5*math.cos(a))],.010,dk)
        cyl(q*.88,-.04,.82,.115,.08,ch,rot=(90,0,0),seg=28,bev=.01);cyl(q*.88,-.10,.82,.085,.03,mat('#ff4030','emit',emit=.9),rot=(90,0,0),seg=26);cyl(q*.78,-.32,.40,.17,.34,dk,rot=(90,0,0),seg=28);cyl(q*.78,-.40,.40,.21,.06,ch,rot=(90,0,0),seg=28,bev=.012);tube([(q*1.16,-.05,.55),(q*1.16,-.08,1.7)],.018,ch);[box(q*1.02,-.10,-.12+i*.24,.34,.20,.03,ch,.004) for i in range(3)]
    [box(0,-.03,.90+i*.075,.72,.03,.035,dk,.004) for i in range(5)];box(0,-.06,.28,2.4,.12,.34,mat('#a8302a','gloss',rough=.35,var=.2),.03);[box(-.95+i*.38,-.13,.30,.10,.01,.30,crm,.0,rot=(0,28,0)) for i in range(6)];mesh([(-1.1,-.05,.28),(1.1,-.05,.28),(.55,-.55,-.18),(-.55,-.55,-.18)],[(0,1,2,3)],dk)
    for z_,rd,e in((2.86,.17,2.4),):cyl(0,.50,z_,rd*1.2,.16,ch,rot=(90,0,0),seg=36,bev=.012);cyl(0,.41,z_,rd,.02,mat('#fff2cc','emit',emit=e*(.96+.04*math.sin(a2*3))),rot=(90,0,0),seg=36)
    cyl(0,.0,1.52,.13,.10,ch,rot=(90,0,0),seg=32,bev=.012);cyl(0,-.06,1.52,.10,.02,mat('#fff2cc','emit',emit=2.0),rot=(90,0,0),seg=32);[(cyl(q*.62,.70,.02,.42,.12,dk,rot=(0,90,0),seg=30)) for q in(-1,1)];return endgrp(k,(x,y,z+b),0)
def build(ph=0,day=True):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=26,sky=('#6aa2e0','#ffdcae',1.0),exposure=.12,seed=974);r=random.Random(14);X=-.55;hills(True,-1,{0:'#5f8a70',1:'#8a9cac',2:'#c8b4b4'})
    # ราง แท่นกันชน หิน หญ้าดอกไม้ปลายราง
    ballast(-3.4,1.2,-1.6,30,-.70,3,560,('#a49a88','#8e8676','#b8ae9a'));track(X,-1.2,32,-.62,mat('#c8ccd0','metal',rough=.15,var=.15));loco(ph,X,3.1,-.36)
    rd=mat('#c83a2c','gloss',rough=.35,var=.25);wt=mat('#f0e8d4','gloss',rough=.4,var=.15);dk=mat('#24282a','metal',rough=.5,var=.2)
    k=grp();[(box(q*.62,0,0,.20,.26,1.36,wt,.02),tube([(q*.62,0,1.0),(q*.62,-1.0,.0)],.06,wt),cyl(q*.62,.32,.92,.16,.10,dk,rot=(90,0,0),seg=28,bev=.012),cyl(q*.62,.24,.92,.08,.24,dk,rot=(90,0,0),seg=22)) for q in(-1,1)];box(0,0,.72,1.9,.24,.40,rd,.03);[box(-.76+i*.38,-.125,.74,.13,.012,.36,wt,0,rot=(0,28,0)) for i in range(5)];cyl(0,-.02,1.14,.11,.12,dk,seg=24);cyl(0,-.02,1.26,.09,.05,mat('#ff5a3a','emit',emit=.8),seg=24);endgrp(k,(X,1.0,-.62))
    G=('#6a9a48','#7aa850','#5a8a40');grass(2300,(-9,3),(-6,.9),lambda x,y:-.72 if x<.55 else -9,G,h=(.10,.36),phase=ph,amp=.06);grass(1500,(-10,-2.6),(0,20),lambda x,y:-.72,G,h=(.10,.34),seed=3,phase=ph,amp=.06);box(-7,8,-.80,13,34,.08,mat('#7a8a50','fabric',var=.35,scale=.6),0)
    F=('#f0c040','#f4f0e4','#e8708a','#e88a3a')
    for i in range(130):x=r.uniform(-7.5,.4);y=r.uniform(-4.5,.6) if x>-2.4 else r.uniform(-4,9);h=r.uniform(.18,.42);sw=.03*math.sin(a2+i);tube([(x,y,-.72),(x+sw,y,-.72+h)],.005,mat('#4a7a38','fabric'));ball(x+sw,y,-.72+h,.032+.012*(i%3),mat(F[(i*3)%4],'fabric',rough=.7,var=.12),(1,1,.55))
    # ชานชาลา หลังคา เสา ธงราว
    box(4.0,10,-.05,6.6,24,.05,mat('#c8bca0','concrete',rough=.75,var=.28,scale=1.6),0);box(.74,10,-.72,.10,24,.70,mat('#b8ac94','concrete',var=.3),0);box(.92,10,.0,.16,24,.008,mat('#e8bc40','gloss',rough=.5,var=.2),0);wd=mat('#8a5c3c','wood',rough=.5,var=.3);gn=mat('#3f7a68','wood',rough=.45,var=.2);rf=mat('#a84a3a','metal',rough=.5,var=.3)
    for i in range(38):y=1.4+i*.46;mesh([(2.0,y,3.05),(2.0,y+.23,3.11),(2.0,y+.46,3.05),(7.6,y+.46,4.1),(7.6,y+.23,4.16),(7.6,y,4.1)],[(0,1,4,5),(1,2,3,4)],rf)
    for y in(1.9,5.4,8.9,12.4):cyl(2.5,y,0,.075,3.05,gn,seg=18);[tube([(2.5,y,2.4),(2.5,y+q*.55,3.0)],.03,gn) for q in(-1,1)]
    [box(2.0,1.9+i*1.0,2.80,.03,.94,.24,mat('#e8dcc0','wood',var=.15),.004) for i in range(13)];box(7.4,9,0,.1,18,3.6,mat('#d8c8a0','wood',rough=.6,var=.2),0);[(box(7.32,y,.9,.05,1.1,1.3,gn,.01),box(7.28,y,.98,.03,.92,1.12,mat('#5a7484','gloss',rough=.08),0)) for y in(3.2,6.4,9.6)]
    flags((2.0,1.6,2.75),(-3.4,7.5,4.3),13,ph,1,.42);flags((2.0,5.6,2.75),(-3.4,13,4.3),13,ph,4,.42);cyl(-3.4,7.5,-.7,.05,5.1,wd,seg=12)
    for y,c in((2.0,'#e85a7a'),(4.8,'#f0c050'),(8.0,'#e87a4a')):cyl(6.9,y,0,.26,.42,mat('#a8562f','wall',var=.25),r2=.33,seg=26);inst(bush(.42,.42,320,.09,3,('#3f7a42','#5a9450','#2f5f38'),5,.1),6.9,y,.62,1.2);[ball(6.9+.4*math.cos(i*2.4),y+.4*math.sin(i*2.4),.85+.16*math.sin(i*1.7),.06,mat(c,'fabric',var=.1)) for i in range(12)]
    # คนเต็มชานชาลา หันมาหากันบ้าง มองรางบ้าง สัมภาระกองกับพื้น
    S=('#c85a5a','#4a8a7a','#e8d8a8','#d8843a','#7a6aa8','#5a8ab8','#e0708a','#9a9a78','#f0ece0','#3f7a5a','#d8b040','#8a4a6a');H=('#1a1412','#241812','#8a857c','#14100f','#c0bab0','#2a1a12')
    for i in range(44):
        w=i%4;y=1.15+i//4*1.0+.35*(w%2)+r.uniform(-.2,.2);x=1.35+w*.92+r.uniform(-.2,.2)+(.35 if y<1.7 else 0);person(x+.008*math.sin(a2+i),y,0,(150,205,120,240,180,95)[i*5%6]+r.uniform(-12,12)+2*math.sin(a2+i),r.uniform(.86,1.02),S[(i*5)%12],('#3a4048','#5a4a40','#3c4860')[i%3],H[(i*7)%6],long_=i%5 in(1,3),arm=(0,1,0,-1)[i%4],face=1,skin=('#c89470','#b88058','#dca884')[i%3])
    [lbag(x,y,0,rz,.8,0,c) for x,y,rz,c in((1.35,.45,20,'#8a5a34'),(2.15,.25,-14,'#4a6a7a'),(1.65,-.45,64,'#8a3a34'))];crate(3.3,.05,0,.6,.42,.34,12)
    # ไอน้ำข้างหัวรถ แดด นก กลีบดอกไม้ปลิว
    for i in range(9):t=(ph+i/9)%1;q=(-1)**i;mist_card(X+q*(.9+1.3*t),3.0-1.3*t,-.15+.75*t+.05*(i%3),1.0+1.8*t,.7+.9*t,'#fff4e4',.34*math.sin(math.pi*t)+.005,1.0,seed=i,scale=.7)
    for i in range(26):t=(r.random()+ph)%1;x=-5+9*t;ball(x,r.uniform(-3.5,3),r.uniform(.2,2.6)+.3*math.sin(a2+i),.020,mat(F[i%4],'fabric',var=.1,emit=.1),(1.3,.8,.35))
    bd=mat('#3a4458','fabric')
    for i in range(8):x=-9+((i*1.5+ph*3)%12);z=8.0+.6*math.sin(i*2.1);f=.30*math.sin(a2*3+i);[mesh([(x,24,z),(x+q*.40,24.1,z+f),(x+q*.85,24.1,z+f*.5),(x+q*.40,23.9,z+f-.03)],[(0,1,2,3)],bd) for q in(-1,1)]
    C=('#4f8a48','#6a9c50','#3f7440');T=[bush(1.6,1.5,900,.17,i+3,C,7,.8) for i in range(2)];[inst(T[i%2],x,y,-.8,s_,i*60) for i,(x,y,s_) in enumerate(((-7,15,2.0),(-11,20,2.6),(-5,26,2.2),(1,34,2.4),(-14,28,3.0),(7,30,2.6)))]
    lamp(-14,-9,7.5,4.6,'#ffd49a',.03,'SUN',look=(0,3,0));lamp(1,-6.5,3.2,120,'#ffe8d0',3,'AREA',look=(1,3,1))
LAMPS=[('hl',(-.55,3.5,2.5)),('buf',(-.55,1.0,.70)),('crowd',(2.4,4,1.4)),('st',(-1.8,2.6,.3))]
if __name__=='__main__':run2('u_tend',build,(0,0,640,384),LAMPS,thr=6,feather=4)
