# ทางเดินชั้นสองวันนี้: ประตู 11 ผนังเรียบช่วงกว้าง แล้วประตู 13 นั่งร้านทีมช่างฉาบ ผ้าใบกันเปื้อน ถังปูน แสงจากหน้าต่างปลายทางเดิน
from u_s23lib import *
CAM=(-.35,-3.3,1.55);LOOK=(.10,1.6,1.20)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=26,sky=('#8ab4d8','#f0e4c8',1.0) if day else ('#0c1634','#6a4668',.9),exposure=.45 if day else .95,seed=441);r=random.Random(7)
    W=wroom(-3.5,3.5,1.9,2.8,('#7a5c40','#6c5036','#88684a'),seed=9,floor=('#6c4a34','#5e402c','#78543c'),side=False);wd=mat('#5a3422','wood',rough=.35,var=.3);pn=mat('#6a4028','wood',rough=.35,var=.35);br=mat('#c8a050','metal',rough=.35,var=.2)
    planks(-3.5,-3.45,-6,1.9,('#6c5036',)*3,.2);beams(-3.5,3.5,-3,1.8,2.72,W,3);box(0,-.4,2.90,7.2,6,.05,mat('#4c3828','wood',var=.3),0);[box(3.5,-3+i*.22+.1,0,.05,.21,2.8,W[i%3],.005) for i in range(23)]
    for i in range(23):
        y=-3+i*.22+.1
        if -.9<y<.75:box(-3.5,y,0,.05,.21,.75,W[i%3],.005);box(-3.5,y,2.25,.05,.21,.6,W[i%3],.005)
        else:box(-3.5,y,0,.05,.21,2.8,W[i%3],.005)
    rdoor(-2.0,1.86,'11',wd,pn);rdoor(2.28,1.86,'13',wd,pn)
    # แถบผนังตรงกลาง: ไม้สีใหม่กว่าเล็กน้อย ปูนฉาบใหม่ครึ่งหนึ่งยังเปียก รอยเกรียง
    pl=mat('#cfc8b8','concrete',var=.18,scale=2.2);wt=mat('#a8a294','concrete',rough=.35,var=.25,scale=2.6);box(-.62,1.845,.02,1.15,.03,2.72,pl,.004);mesh([(-.05+.06*math.sin(z*5),1.825,z) for z in[.02+i*.135 for i in range(21)]]+[(.74+.10*math.sin(z*3.3+1),1.825,z) for z in[.02+i*.135 for i in range(21)]],[(i,i+21,i+22,i+1) for i in range(20)],wt);box(.35,1.850,.02,.86,.02,2.72,wt,0)
    [tube([(-.02+.36*(i%2),1.818,.5+i*.17),(.18+.36*(i%2),1.816,.58+i*.17),(.36+.36*(i%2),1.818,.53+i*.17)],.004,mat('#c0baac','concrete')) for i in range(12)]
    [(box(x,1.84,1.52,.36,.03,.28,br,.008),box(x,1.822,1.55,.30,.008,.22,mat(c,'wall',var=.35,scale=7),0)) for x,c in((-3.0,'#a8946c'),)]
    # นั่งร้านเหล็ก แผ่นไม้ ช่างหนึ่งคน
    st=mat('#c88a34','metal',rough=.45,var=.35)
    for x in(-.75,1.10):
        [tube([(x,y,0),(x,y,2.15)],.022,st) for y in(.72,1.38)];[tube([(x,.72,z),(x,1.38,z)],.016,st) for z in(.35,.95,1.55,2.1)]
    [tube([(-.75,y,a),(1.10,y,b)],.013,st) for y in(1.38,) for a,b in((.3,1.5),(1.5,.3))];[box(.18,.80+i*.24,.96,2.05,.22,.035,mat('#a88458','wood',rough=.6,var=.35),.005) for i in range(3)]
    person(.52,1.12,1.0,6+4*math.sin(a2),.86,'#4a7a8a','#3a3a40','#1a1614',arm=1,cap_='#d8a040');box(.72+.05*math.sin(a2),1.62,2.05+.05*math.cos(a2),.26,.02,.11,mat('#b0b8bc','metal',rough=.25),.003)
    bucket(-.45,1.02,.995);bucket(-1.05,.95);bucket(1.55,.85,0,'#8a3a2a');from u_f2lib import sack
    sack(1.98,.95,0,14,seed=3);sack(2.02,1.0,.17,-8,seed=5);sack(1.62,1.30,0,80,seed=6)
    # ผ้าใบกันเปื้อนกับพรมทางเดิน เศษปูน
    rd=mat('#6a3432','fabric',var=.5,scale=9);box(0,-.3,.004,7,1.0,.012,rd,.003);[box(0,-.3+q*.44,.010,7,.03,.010,mat('#a8884a','fabric'),0) for q in(-1,1)];mesh([(-1.5+i*.30,.42+j*.30+.02*math.sin(i*2+j),.018+.018*abs(math.sin(i*1.7+j*2.1))) for i in range(12) for j in range(5)],[(i*5+j,(i+1)*5+j,(i+1)*5+j+1,i*5+j+1) for i in range(11) for j in range(4)],mat('#9aa49c','fabric',var=.3,scale=5),True)
    [ball(r.uniform(-1.3,1.7),r.uniform(.3,1.2),.045,r.uniform(.010,.026),pl) for _ in range(30)]
    # หน้าต่างปลายทางเดินซ้าย แสงเฉียง  โคมผนัง
    [box(-3.48,y,.75,.07,.05,1.5,wd,.006) for y in(-.9,-.08,.74)];box(-3.48,-.08,1.48,.07,1.6,.05,wd,.006)
    for x in(-1.28,1.62):box(x,1.85,1.60,.10,.04,.18,br,.01);cyl(x,1.75,1.74,.05,.12,mat('#ffd9a0','emit',emit=8) if not day else mat('#c8c0a8','gloss',rough=.3),r2=.075,seg=22)
    hanging(.05,-.2,2.72,.42,46 if not day else 10,'#ffc27a',.03*math.sin(a2),shade='#3f5a4c',glow=20)
    [ball(-2.6+(i*.77%5.0),-.6+(i*.53%2.2),.5+(i*.41%1.9)+.05*math.sin(a2+i),.006,mat('#fff0d0','emit',emit=1.2)) for i in range(34)]
    if day:lamp(-9,-3.5,5.5,5.0,'#ffe0ac',0,'SUN',look=(1.5,1.0,.3));lamp(-3.3,-.1,1.5,95,'#ffecd0',1.3,'AREA',look=(0,.6,1));lamp(.8,-3.4,2.6,80,'#d8dcf0',2.2,'AREA',look=(.2,1.2,1.1))
    else:[lamp(x,1.62,1.86,26,'#ffbe74',.08) for x in(-1.28,1.62)];lamp(.6,-3.2,2.5,34,'#8a90d8',2.2,'AREA',look=(0,1.2,1.1));lamp(-6,-1,3,1.2,'#d890a0',0,'SUN',look=(0,.8,.6))
if __name__=='__main__':run2('u_dcorr',build,(0,0,640,384),[('bulb',(.05,-.2,2.2)),('w1',(-1.28,1.75,1.8)),('w2',(1.62,1.75,1.8))],thr=6,feather=4)
