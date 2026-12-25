# ชิ้นส่วนคืนลอยโคม (ตอน 42): โคมลอยน้ำบนแพใบตอง เรือพายไม้ลำเล็ก เสื่อของหมู่บ้าน แม่น้ำกลางคืน โคมบนน้ำไกล ๆ
from u_s41lib import *
from u_s21lib import longboat
from u_s24lib import nwater
def flant(x,y,z,ph=0,i=0,s=1.0,c=None,pw=0,e=1.25,glow=1):
    # โคมกระดาษบนแพกลีบบัว ลอยขึ้นลงตามน้ำ glow = เงาไฟยาวบนผิวน้ำเข้าหากล้อง
    a2=math.tau*ph;b=.016*math.sin(a2+i*1.7);X=x+.03*math.sin(a2+i);k=grp();lf=mat(('#4a7a3a','#5a8a44','#3e6a34')[i%3],'fabric',var=.25);cyl(0,0,0,.20,.035,mat('#6a4a2c','wood',var=.3),seg=22)
    for j in range(10):
        a=j*math.tau/10+i*.3;mesh([(math.cos(a-.30)*.17,math.sin(a-.30)*.17,.02),(math.cos(a+.30)*.17,math.sin(a+.30)*.17,.02),(math.cos(a)*.31,math.sin(a)*.31,.10)],[(0,1,2)],lf)
    lant(0,0,.25,.92,c or LC[i%5],e*(1+.07*math.sin(a2*2+i*2.3)),0,0,0,1);endgrp(k,(X,y,z+b),i*37,s)
    if glow:[box(X+.02*math.sin(a2+i+j),y-(.42+.20*j)*s,z+.0125,(.20-.035*j)*s,.030*s,.001,mat('#ff9a40','emit',emit=.50-.09*j),0) for j in range(4)]
    if pw:lamp(X,y-.1,z+.75*s,pw,'#ffb45e',.15)
def fardots(P,z,ph,e=5):
    # โคมไกล ๆ บนน้ำเป็นจุดไฟ กับเงาสั้น ๆ
    for i,(x,y) in enumerate(P):
        q=.10*math.sin(math.tau*ph+i);r=.075+.012*(i%3);ball(x+q,y,z+.16,r,mat(LC[i%5],'emit',emit=e*(1+.15*math.sin(math.tau*ph*2+i*2))),(1,1,1.25))
def skiff(x,y,rz=0,z=0,ph=0,s=1.0,c='#7a5234',lit=1,tilt=0):
    # เรือพายไม้ หัวท้ายเชิด มีม้านั่งสองแผ่น พาย และโคมหัวเรือ
    k=grp();w=mat(c,'wood',rough=.45,var=.4,scale=3);w2=mat('#4a3020','wood',rough=.5,var=.3);n=14;V=[];F=[]
    for i in range(n+1):
        t=i/n;q=2*t-1;hw=.46*(1-abs(q)**2.6)+.02;zz=.10+.42*abs(q)**3;X=q*1.9
        V+=[(X,-hw,zz+.30),(X,-hw*.62,zz),(X,hw*.62,zz),(X,hw,zz+.30)]
    for i in range(n):
        for j in range(3):a=i*4+j;F.append((a,a+1,a+5,a+4))
    o=mesh(V,F,w);m=o.modifiers.new('s','SOLIDIFY');m.thickness=.035;[tube([V[i*4+j] for i in range(n+1)],.030,w2) for j in(0,3)];[box(q*.62,0,.30,.22,.78,.035,w2,.01) for q in(-1,1)]
    tube([(-.5,-.30,.44),(1.0,.34,.50)],.018,w2);box(1.18,.42,.48,.40,.13,.02,w2,.01,rot=(0,0,23))
    if lit:tube([(1.62,0,.5),(1.66,0,1.35),(1.86,0,1.45)],.018,w2);lant(1.88,0,1.16,.8,LC[0],1.7*(1+.06*math.sin(math.tau*ph*2)),.03*math.sin(math.tau*ph),26,1.44)
    e=endgrp(k,(x,y,z+.025*math.sin(math.tau*ph+x)),rz,s);e.rotation_euler[0]=math.radians(tilt+1.6*math.sin(math.tau*ph+y));return e
def basket(x,y,z=0,s=1.0,c='#a8824a',f='#d8a04a',seed=0):
    r=random.Random(seed);loft([(z,x,y,.17*s,.17*s,.02,14,0),(z+.12*s,x,y,.24*s,.24*s,.02,14,0),(z+.20*s,x,y,.25*s,.25*s,.02,14,0)],mat(c,'fabric',var=.4,scale=30),28,cap=False);[ball(x+r.uniform(-.14,.14)*s,y+r.uniform(-.14,.14)*s,z+.18*s+r.uniform(0,.05),.062*s,mat(f,'gloss',var=.3)) for _ in range(11)]
