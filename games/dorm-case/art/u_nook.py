# หลังชั้น 800: ที่นอนสองที่ซ่อนหลังชั้นหนังสือ ไฟเส้นเล็ก กล่องข้าว ภาพวาดดินสอสี หน้าต่างกลมใต้หลังคา
from u_s14lib import *
CAM=(.15,-4.1,1.95);LOOK=(-.02,.6,.98)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=28,sky=('#7f98d8','#ffc09a',1.1) if day else NIGHT,exposure=.0 if day else .8,seed=88);r=random.Random(2)
    wl=mat('#7f6c56','wall',var=.22,scale=1.5);wd=mat('#7a4c2e','wood',rough=.38,var=.3);wd2=mat('#4a2e1d','wood',var=.3);br=mat('#c89c4c','metal',rough=.28,var=.1);dk=mat('#22262a','metal',rough=.45)
    X=2.9;Y=1.9;wx,wz,WR=-.15,2.05,.52
    wall(Y,-X,X,0,3.3,wl,holes=[(wx-.62,wz-.62,wx+.62,wz+.62)])
    # กรอบหน้าต่างกลมใต้หลังคา
    vs=[];n=48
    for i in range(n):
        q=i*math.tau/n;c,s=math.sin(q),math.cos(q);m_=max(abs(c),abs(s));vs+=[(wx+c*WR,Y-.01,wz+s*WR),(wx+c*.66/m_,Y-.01,wz+s*.66/m_)]
    mesh(vs,[(i*2,i*2+1,(i*2+3)%(2*n),(i*2+2)%(2*n)) for i in range(n)],wl);ring(wx,Y-.03,wz,WR,.045,wd);box(wx,Y-.02,wz-WR,.035,.05,2*WR,wd,0);box(wx,Y-.02,wz-.018,2*WR,.05,.035,wd,0)
    city(y=20,x0=-14,x1=14,base=-5,hmin=5,hmax=8,seed=14,lit=.12 if day else .36,color='#8f94bc' if day else '#141d3a')
    if not day:stars(60,50,4,16,16,3);ball(1.6,45,9.5,1.1,mat('#fff0cc','emit',emit=5))
    for s in(-1,1):box(s*X,0,0,.2,7,3.3,wl,0)
    mesh([(-3.2,-3,3.3),(3.2,-3,3.3),(3.2,1.95,2.85),(-3.2,1.95,2.85)],[(0,1,2,3)],mat('#6a5844','wood',var=.25,scale=2))
    for x in(-2.2,-.7,.8,2.3):tube([(x,-3,3.25),(x,1.9,2.82)],.05,wd2)
    planks(-3,3,-4.2,1.9,('#6a4a32','#5e402a','#74523a'),.17,6,rough=.4)
    # ชั้นหนังสือปิดสองข้าง
    rack(-2.35,1.05,0,1.0,2.5,6,wd2,seed=31,d=.42,back=True);k=grp();rack(0,0,0,1.5,2.5,6,wd2,seed=35,d=.42);endgrp(k,(2.62,.35,0),-78)
    # ที่นอนสองที่ คนละสี หมอน ตุ๊กตา ผ้าห่มพับกับผ้าห่มยับ
    def bed(x,y,w,l,c1,c2,rz,seed,rump):
        k=grp();box(0,0,0,w,l,.10,mat('#d8ccb0','fabric',var=.12,scale=10),.04);box(0,0,.085,w-.04,l-.04,.03,mat(c1,'fabric',var=.12,scale=14),.02)
        box(0,l/2-.22,.115,w*.72,.32,.12,mat('#eae2d0','fabric',var=.08),.06);n1,n2=26,18;vs=[];rr=random.Random(seed)
        for i in range(n1+1):
            for j in range(n2+1):
                u,v=i/n1-.5,j/n2;h=.13+rump*(.05*math.sin(u*13+v*5+seed)+.045*math.sin(v*11-u*6+seed*2))+.012*math.sin(u*30+v*17);e=max(0,abs(u)*2-.86)/.14;h=h*(1-e)+.012*e;vs.append((u*(w+.10)+rump*.05*math.sin(v*7+seed),-l/2+.02+v*l*.64+rump*.05*math.sin(u*6),h))
        mesh(vs,[(i*(n2+1)+j,(i+1)*(n2+1)+j,(i+1)*(n2+1)+j+1,i*(n2+1)+j+1) for i in range(n1) for j in range(n2)],mat(c2,'fabric',var=.16,scale=18),True)
        endgrp(k,(x,y,0),rz)
    bed(-1.15,.55,.95,2.0,'#8fa6b8','#3f6a78',7,1,.7);bed(.45,.75,.78,1.62,'#d8c48a','#c8743c',-6,4,1.0)
    # ตุ๊กตาช้างผ้า
    ex,ey,ez=.62,1.22,.30;eg=mat('#8a9cc0','fabric',var=.12,scale=18);ball(ex,ey,ez,.11,eg,(1,.8,.9));ball(ex-.02,ey-.09,ez+.12,.085,eg);
    for s in(-1,1):ball(ex-.02+s*.085,ey-.07,ez+.13,.055,mat('#b8a0c0','fabric',var=.1),(1,.25,1.1));ball(ex-.05+s*.03,ey-.168,ez+.14,.009,dk)
    tube([(ex-.03,ey-.16,ez+.11),(ex-.035,ey-.20,ez+.05),(ex-.02,ey-.215,ez+.01)],.02,eg)
    # ลังไม้เป็นโต๊ะ โคมดินสอ กล่องข้าว สมุด ดินสอสี นมกล่อง
    tx,ty=-.30,.15;tx,ty=-.36,1.35;box(tx,ty,0,.5,.42,.36,wd,.012)
    for z in(.08,.2):box(tx,ty-.215,z,.5,.012,.05,wd2,.004)
    fl=1+.07*math.sin(a2*2)+.05*math.sin(a2+1);cyl(tx+.12,ty+.05,.36,.055,.02,br,seg=20);cyl(tx+.12,ty+.05,.38,.045,.13,mat('#ffd890','emit',emit=round(3.4*fl*(.4 if day else 1),2)),seg=22);cyl(tx+.12,ty+.05,.51,.055,.025,br,seg=20);lamp(tx+.12,ty-.12,.52,(3 if day else 15)*fl,'#ffb45e',.06)
    box(tx-.12,ty-.04,.36,.2,.15,.07,mat('#c8553d','gloss',rough=.4,var=.05),.015);box(tx-.12,ty-.04,.43,.205,.155,.018,mat('#efe4c8','gloss',rough=.4),.008);box(tx-.0,ty-.13,.36,.05,.05,.10,mat('#e8f0f4','gloss',rough=.5),.004);tube([(tx,ty-.13,.46),(tx+.012,ty-.14,.51)],.004,mat('#e85a5a','gloss'))
    # ภาพวาดดินสอสีแปะบนผนังและข้างชั้น: บ้าน ช้าง ดวงอาทิตย์ พี่กับน้อง
    pp=mat('#efe6d0','wall',var=.04)
    def pic(x,z,kind,rz):
        k=grp();box(0,0,-.13,.34,.006,.26,pp,0);Q=-.006;C=lambda c:mat(c,'wall',var=0)
        if kind==0:
            box(0,Q,-.09,.13,.003,.09,C('#d8763c'),0);mesh([(-.085,Q-.001,0),(.085,Q-.001,0),(0,Q-.001,.07)],[(0,1,2)],C('#a8382c'));box(0,Q-.002,-.09,.03,.002,.055,C('#5a3a22'),0);ball(.12,Q,.08,.026,C('#f0b428'),(1,.1,1));box(0,Q,-.105,.30,.003,.014,C('#5a9a4a'),0)
        elif kind==1:
            ball(0,Q,-.02,.075,C('#7a92c8'),(1.2,.04,.8));ball(.08,Q-.001,.02,.042,C('#7a92c8'),(1,.06,1));tube([(.11,Q-.002,.01),(.135,Q-.002,-.03),(.125,Q-.002,-.06)],.008,C('#7a92c8'))
            for s in(-.05,.0,.04):box(s,Q,-.10,.018,.003,.05,C('#7a92c8'),0)
        else:
            for x_,h,c in((-.05,.12,'#d8a030'),(.055,.085,'#3f7fb8')):ball(x_,Q,-.08+h+.02,.025,C('#c08a64'),(1,.1,1));mesh([(x_-.035,Q-.001,-.08+h*.25),(x_+.035,Q-.001,-.08+h*.25),(x_+.012,Q-.001,-.08+h),(x_-.012,Q-.001,-.08+h)],[(0,1,2,3)],C(c));[tube([(x_+s*.012,Q,-.08+h*.25),(x_+s*.014,Q,-.10)],.004,C('#5a4a3a')) for s in(-1,1)]
            tube([(-.04,Q-.002,-.01),(.045,Q-.002,-.025)],.004,C('#5a4a3a'));ball(-.12,Q,.09,.022,C('#f0b428'),(1,.1,1))
        box(0,-.008,.115,.07,.004,.03,mat('#d8c890','glass'),0);endgrp(k,(x,Y-.012,z),0);[setattr(o,'rotation_euler',o.rotation_euler) for o in ()]
    pic(.78,1.92,0,3);pic(1.24,1.72,2,-4);pic(.86,1.52,1,-2);pic(1.32,1.30,0,4)
    # สายไฟประดับเล็ก ห้อยโค้งจากคานถึงชั้น กะพริบสลับ
    P=sag((-2.1,1.0,2.52),(-.2,1.7,2.72),.26,20)+sag((-.2,1.7,2.72),(2.2,.9,2.5),.34,24)[1:];tube(P,.006,dk)
    for i,p in enumerate(P[1::2]):q=.5+.5*math.sin(a2+i*2.09);c=('#ffc060','#ff9a70','#ffe0a0')[i%3];ball(p[0],p[1]-.01,p[2]-.03,.020,mat(c,'emit',emit=round((2+9*q)*(.4 if day else 1),1)))
    for i in(4,12,20,30,38):p=P[i];lamp(p[0],p[1]-.12,p[2]-.12,(.8 if day else 3.6),'#ffb868',.05)
    # เสื้อนักเรียนตัวเล็กแขวน กระเป๋านักเรียน รองเท้าสองคู่ หนังสือกองพื้น ขวดน้ำ
    q=.02*math.sin(a2);cloth(1.72,1.80,2.12,.42,.56,mat('#e8e6dc','fabric',var=.06,scale=10),ph,.012,1.6,3);tube([(1.50,1.80,2.12),(1.72,1.80,2.22),(1.94,1.80,2.12)],.009,br);tube([(1.72,1.80,2.22),(1.72,1.80,2.31)],.007,br)
    k=grp();box(0,0,0,.36,.18,.38,mat('#3a5a8a','fabric',var=.18,scale=12),.06);box(0,-.10,.04,.28,.05,.18,mat('#c84a3a','fabric',var=.12),.03);tube(sag((-.07,0,.37),(.07,0,.37),-.07,8),.012,mat('#2a4268','fabric',var=0));endgrp(k,(1.42,1.38,0),-12)
    for x,y,rz,c,s in((-.42,-.62,8,'#d8d2c4',1),(.22,-.42,-10,'#3f6fa8',.78)):
        for d in(-.07,.07):k=grp();box(0,0,0,.09*s,.25*s,.03,mat('#2a2a2c','gloss'),.012);tube([(-.04*s,-.02,.03),(0,-.05*s,.07*s),(.04*s,-.02,.03)],.012,mat(c,'fabric',var=0));endgrp(k,(x+d*s*1.05,y,0),rz)
    pile(-1.95,-.15,0,6,.32,.24,.045,seed=7,jit=.03);pile(1.35,.15,0,4,.30,.22,.045,seed=8);box(1.35,.15,.19,.22,.28,.008,pp,0,rot=(0,0,14))
    for i,c in enumerate(('#d8463a','#f0b428','#3f8fc8','#5aa050')):tube([(1.26+i*.05,-.05,.205-(.0)),(1.31+i*.05,.09,.205)],.006,mat(c,'gloss',var=0))
    cyl(-.72,1.62,0,.042,.21,mat('#9ad4e8','glass'),seg=16);cyl(-.72,1.62,.21,.02,.03,mat('#2f6fb8','gloss'),seg=12)
    box(.0,-1.6,.0,1.9,.9,.012,mat('#7a5a3a','fabric',var=.2,scale=10),0)
    if day:lamp(wx,Y-.15,wz,46,'#ffc498',(.9,.9),'AREA',look=(.1,-1.4,0));lamp(.2,-3.8,2.8,58,'#cad8ff',2.4,'AREA',look=(0,1,.8))
    else:lamp(wx,Y-.15,wz,17,'#7f9cff',(.9,.9),'AREA',look=(.2,-1.2,0));lamp(-2.4,-3.0,2.6,18,'#5f7ce0',1.5,'AREA',look=(-.8,.8,.4));lamp(2.2,-2.8,2.4,14,'#ffb070',1.4,'AREA',look=(.8,.8,.4))
LAMPS=[('lantern',(-.24,1.4,.45)),('win',(-.15,1.9,2.05)),('l1',(-1.2,1.35,2.35)),('l2',(1.0,1.3,2.3)),('bed',(-.3,.6,.2))]
if __name__=='__main__':run2('u_nook',build,(60,0,520,330),LAMPS,thr=6,feather=8)
