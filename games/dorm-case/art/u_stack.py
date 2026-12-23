# ชั้นหนังสือเลื่อนชั้นสี่: ตู้ชั้นเหล็กสูงบนราง มือหมุนสามขา ช่องเดินเปิดอยู่ช่องเดียว หลอดไฟกะพริบ ฝุ่นลอย
from u_s14lib import *
CAM=(0,-5.3,2.0);LOOK=(.05,1.2,1.20)
def wheel(x,y,z,m,k,a,R=.19):
    cyl(x,y,z,.045,.09,m,rot=(90,0,0),seg=20);ring(x,y-.05,z,R,.013,m)
    for i in range(3):
        q=a+i*math.tau/3;tube([(x,y-.05,z),(x+R*math.sin(q),y-.05,z+R*math.cos(q))],.012,m);px_,pz=x+R*math.sin(q),z+R*math.cos(q);cyl(px_,y-.10,pz,.026,.11,k,rot=(90,0,0),seg=14)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=28,sky=DAWN if day else NIGHT,exposure=.1 if day else 1.05,seed=84);r=random.Random(7)
    pa=[mat(c,'metal',rough=.42,var=.2,scale=2.4) for c in('#8a9c8c','#94a594','#809282')];ed=mat('#4a5a50','metal',rough=.42,var=.2);dk=mat('#24302c','metal',rough=.45,var=.2);br=mat('#c8a050','metal',rough=.28,var=.12);bk=mat('#1c1f22','gloss',rough=.35);pp=mat('#ece4cc','wall',var=.04)
    X=3.9;box(0,5.2,0,8,.2,3.6,mat('#7d7a68','wall',var=.2),0);box(-X-.1,1,0,.2,10,3.6,mat('#8c8872','wall',var=.2),0);box(X+.1,1,0,.2,10,3.6,mat('#8c8872','wall',var=.2),0);box(0,.4,3.35,8,11,.1,mat('#6c6a5c','wall',var=.15),0)
    tiles(-4,4,-5,5.2,.5,('#5a5f58','#626760','#525750'),'#2a2d2a',rough=.18,seed=4)
    for y in(-.05,.9,1.9,2.9):box(0,y,-.002,7.8,.05,.012,mat('#9aa4a0','metal',rough=.25),0);box(0,y+.07,-.002,7.8,.02,.01,dk,0)
    # ตู้ชั้นเลื่อน: หน้าตู้กว้าง .62 ลึก 3.4 สูง 2.55 ช่องเปิดอยู่กลางค่อนขวา
    H=2.55;D=3.4;w=.66;xs=[-3.52,-2.83,-2.14,-1.45,-.76];xr=[1.0,1.69,2.38,3.07,3.76]
    for i,x in enumerate(xs+xr):
        m=pa[i%3];box(x,-.1+D/2,.09,w,D,H,m,.02);box(x,-.125,.22,w-.12,.03,H-.32,pa[(i+1)%3],.014)
        for s in(-1,1):box(x+s*(w/2-.02),-.13,.1,.03,.03,H-.02,ed,.006)
        box(x,-.13,.09,w,.05,.1,dk,.01);box(x,-.13,H+.02,w,.05,.08,dk,.01)
        for y in(.0,1.2,2.4,3.1):cyl(x-.2,y,.045,.045,.05,ed,rot=(90,0,0),seg=16) if y==0 else None
        # มือหมุน บานช่องป้าย (เว้นว่าง) ไฟสถานะ
        a=.35*i+(0);wheel(x,-.16,1.18,br if i==5 else ed,bk,a)
        box(x,-.148,1.78,.32,.014,.24,ed,.008);box(x,-.157,1.8,.27,.006,.2,pp,0)
        for q in range(3):box(x-.02*(q%2),-.161,1.94-q*.05,.2-.05*(q%2),.002,.014,mat('#5a5f72','wall',var=0),0)
        ball(x+.22,-.15,2.24,.018,mat('#50e890' if i!=5 else '#ffb040','emit',emit=3+(4*(.5+.5*math.sin(a2)) if i==5 else 0)))
    # ช่องเดิน: ชั้นหนังสือสองข้าง หนังสือแน่นเรียบ
    gx0,gx1=-.76+w/2,1.0-w/2
    for s,gx in((1,gx0),(-1,gx1)):
        for j in range(6):
            z=.18+j*.40;box(gx+s*.015,D/2-.1,z-.03,.05,D-.1,.025,dk,0);y=.0
            while y<D-.35:
                t=r.uniform(.034,.075);h=r.uniform(.24,.335);box(gx+s*r.uniform(.05,.075),y+t/2,z,.13,t*.93,h,mat(r.choice(blib.BOOKC),'fabric',var=.12,scale=9),.004)
                if r.random()<.5:box(gx+s*.142 if False else gx+s*.139,y+t/2,z+h*.68,.004,t*.7,.03,mat('#e3d3a0','wall',var=0),0)
                y+=t+.004
    # แสงปลายช่อง หน้าต่างเล็กปลายทาง
    gx=(gx0+gx1)/2;box(gx,5.08,.9,.66,.04,1.5,mat('#ffc894' if day else '#2f4a90','emit',emit=2.8 if day else 1.0),0);frame(gx,5.02,.9,.66,1.5,dk,.06,2,3,.08)
    tubelight(gx,1.6,3.27,.0001+1.5,(1.6 if day else 3.4)*(1-.75*(1 if ph in(.25,.5) else 0)),90,(16 if day else 30)*(1-.75*(1 if ph in(.25,.5) else 0)),'#d4f0e0')
    tubelight(-2.4,-1.6,3.3,1.4,1.6 if day else .35,0,14 if day else 3);tubelight(2.5,-1.6,3.3,1.4,1.8 if day else 2.6,0,16 if day else 22,'#d8ecdf')
    # ฝุ่นลอยในลำแสง
    for i in range(34):
        x0,y0,z0=r.uniform(gx0+.05,gx1-.05),r.uniform(-.4,2.4),r.uniform(.5,2.9);ball(x0+.03*math.sin(a2+i),y0,z0+.05*math.cos(a2+i*1.7),r.uniform(.003,.0055),mat('#f2ffe8','emit',emit=1.0))
    # รถเข็น บันไดเหยียบ ถังน้ำกับไม้ถูพื้น ป้ายพื้นเปียก
    trolley(-2.65,-1.05,0,-18,8);cyl(2.05,-.85,0,.26,.09,mat('#a8402f','gloss',rough=.4),seg=30,bev=.02);cyl(2.05,-.85,.09,.20,.16,mat('#a8402f','gloss',rough=.4),r2=.17,seg=30,bev=.02);cyl(2.05,-.85,.25,.175,.02,bk,seg=30)
    cyl(3.05,-1.0,0,.19,.32,mat('#d8b030','gloss',rough=.4),r2=.23,seg=28);cyl(3.05,-1.0,.28,.205,.012,mat('#6a8a90','gloss',rough=.05),seg=28);tube([(3.0,-1.0,.2),(3.42,-.35,1.7)],.016,mat('#b08850','wood'));
    for i in range(16):a=i*.4;tube([(3.0,-1.0,.42),(3.0+.09*math.cos(a),-1.0+.09*math.sin(a),.24)],.01,mat('#d8d4c4','fabric',var=.1))
    # หนังสือวางบนพื้นหน้าช่อง โคมมือถือที่วางหงาย
    box(.12,-.62,0,.09,.05,.012,mat('#22262a','gloss'),.004);pile(-1.15,-.75,0,3,.32,.23,.05,seed=6)
    exitsign(-2.0,-.2,2.78,.9)
    if day:lamp(gx,4.8,1.7,40,'#ffc090',(.6,1.4),'AREA',look=(gx,-2,.2));lamp(0,-4.2,3.1,100,'#cfdcff',3,'AREA',look=(0,1,1.2))
    else:lamp(gx,4.8,1.7,14,'#6f94ff',(.6,1.4),'AREA',look=(gx,-2,.2));lamp(-3.4,-3.8,2.9,26,'#5f7ce0',1.8,'AREA',look=(-2,0,1.2));lamp(3.2,-3.8,2.9,14,'#ffc088',1.6,'AREA',look=(2.0,0,1.2));lamp(-2.0,-.4,2.75,3.5,'#3fe090',.2)
LAMPS=[('tube',(.12,1.2,3.2)),('exit',(-2.0,-.24,3.08)),('tubeR',(2.5,-1.6,3.28)),('led',(1.22,-.15,2.24)),('aisle',(.12,1.5,1.6)),('win',(.12,5,1.6))]
if __name__=='__main__':run2('u_stack',build,(120,0,420,330),LAMPS,thr=6,feather=8)
