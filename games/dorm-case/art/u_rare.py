# หน้าห้องหนังสือหายาก: ผนังกระจกหนา ประตูวงกลมเหล็ก ตู้โชว์สมุดข่อยใบลานไฟอุ่น ถังก๊าซแดง ไฟเตือนอำพันหมุน
from u_s14lib import *
CAM=(-.05,-5.0,1.85);LOOK=(.05,.9,1.42)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=28,sky=DAWN if day else NIGHT,exposure=.05 if day else 1.15,seed=87);r=random.Random(6)
    wl=mat('#5f6a6c','wall',var=.18,scale=1.4);wl2=mat('#8a5a3a','wood',rough=.35,var=.3,scale=2);st=mat('#8a9aa0','metal',rough=.3,var=.2,scale=3);dk=mat('#20272b','metal',rough=.4,var=.2);br=mat('#d8b058','metal',rough=.22,var=.1);rd=mat('#b8352a','gloss',rough=.3,var=.1);gl=mat('#9fd4d0','glass')
    X=4.0;Y=1.6;x0,x1=-2.35,1.15;wall(Y,-X,X,0,3.6,wl,holes=[(x0,.55,x1,2.75),(1.75,.1,3.25,2.5)])
    for s in(-1,1):box(s*X,-1,0,.2,8,3.6,wl,0)
    box(0,0,3.6,8.4,9,.1,mat('#4a5254','wall',var=.1),0);tiles(-4.2,4.2,-5.2,1.6,.6,('#3f484a','#465052','#394244'),'#1e2426',rough=.12,seed=9)
    # ห้องข้างใน: ชั้นไม้ ตู้โชว์กระจก ใบลาน สมุดข่อย หีบพระธรรม
    box(-.4,Y+3.0,0,7.4,.1,3.4,wl2,0);box(-.4,Y+1.5,-.02,7.2,3,.03,mat('#6a2f30','fabric',var=.15,scale=9),0);box(-.4,Y+1.5,3.3,7.2,3,.06,mat('#4a3626','wood',var=.2),0)
    for i in range(5):
        x=-2.6+i*1.2;box(x,Y+2.8,0,1.12,.34,2.7,mat('#4a2c1c','wood',rough=.3,var=.3),.012)
        for j in range(5):
            z=.22+j*.49;box(x,Y+2.62,z,1.0,.04,.44,mat('#ffcf88','emit',emit=.22 if day else .42),0);box(x,Y+2.56,z-.02,1.04,.2,.03,mat('#6a4128','wood',var=.3),0)
            if j%2==0:
                y_=z+.012
                for k in range(3):
                    for q in range(3-(k==2)):box(x-.33+k*.33,Y+2.54,y_+q*.065,.28,.14,.058,mat(('#a8432e','#c8963c','#4a6a54','#7a3a4a')[(i+j+k+q)%4],'fabric',var=.18,scale=20),.014);
                    for s in(-.08,.08):box(x-.33+k*.33+s,Y+2.465,y_,.012,.006,.18 if k<2 else .12,mat('#ecd9a0','fabric',var=0),0)
            else:books(x-.47,x+.47,Y+2.55,z+.012,.36,.18,i*7+j,.05)
    for cx,w in((-1.35,1.35),(.35,1.35)):
        cy=Y+1.05;box(cx,cy,0,w,.62,.78,mat('#5a3420','wood',rough=.3,var=.3),.02);box(cx,cy,.78,w-.06,.56,.05,mat('#7a2430','fabric',var=.12,scale=20),.01)
        for a in(-1,1):
            for b in(-1,1):box(cx+a*(w/2-.02),cy+b*.29,.78,.025,.025,.52,br,0)
        for b in(-1,1):box(cx,cy+b*.29,1.29,w,.025,.025,br,0)
        for a in(-1,1):box(cx+a*(w/2-.02),cy,1.29,.025,.58,.025,br,0)
        box(cx,cy,1.312,w,.6,.008,gl,0);lamp(cx,cy,1.27,5.5 if day else 11,'#ffcc80',(w*.8,.12),'AREA',look=(cx,cy,.8))
    # ใบลานคลี่ และสมุดข่อยพับกางเป็นหน้า
    for i in range(6):box(-1.35,Y+.92+i*.055,.835+i*.004,.95,.045,.006,mat('#d8b878','wood',var=.12,scale=4),.002,rot=(0,0,(i-2.5)*1.6));
    for i in range(6):
        for q in range(3):box(-1.35,Y+.908+i*.055+q*.010,.843+i*.004,.74,.002,.001,mat('#4a2f18','wall',var=0),0,rot=(0,0,(i-2.5)*1.6))
    fv=[];nf=9
    for i in range(nf+1):
        x=-.12+i*.105;z=.84+(.05 if i%2 else 0);fv+=[(x,Y+.86,z),(x,Y+1.22,z)]
    mesh(fv,[(i*2,i*2+2,i*2+3,i*2+1) for i in range(nf)],mat('#1f1c1a','fabric',var=.1));
    for i in range(nf):
        for q in range(5):
            xa=-.12+i*.105+.02;xb=xa+.065;f=lambda x:.846+.05*(1-abs(((x+.12)/.105)%2-1));tube([(xa,Y+.90+q*.06,f(xa)),(xb,Y+.90+q*.06,f(xb))],.003,mat('#e8c868','emit',emit=.7))
    lamp(-.5,Y+2.0,3.1,30 if day else 46,'#ffca8a',(4.5,.7),'AREA',look=(-.5,Y+2.4,.6))
    # ผนังกระจกหนา ขอบเหล็ก เงาสะท้อนเฉียง
    cxg=(x0+x1)/2;frame(cxg,Y-.02,.55,x1-x0,2.2,st,.11,3,1,.22);box(cxg,Y+.06,.55,x1-x0,.03,2.2,gl,0)
    for i in range(3):
        a=x0+.25+i*1.17;mesh([(a,Y-.04,.75),(a+.12,Y-.04,.75),(a+.62,Y-.04,2.6),(a+.5,Y-.04,2.6)],[(0,1,2,3)],mat('#dff4ff','glass'))
    # ประตูเหล็กหนา วงล้อ แผงปุ่ม
    dx=2.5;frame(dx,Y-.02,.1,1.5,2.4,st,.13,1,1,.26);box(dx,Y+.05,.1,1.5,.16,2.4,mat('#6f8086','metal',rough=.34,var=.25,scale=3),.02)
    for z in(.35,1.3,2.15):box(dx-.72,Y-.08,z,.12,.12,.24,dk,.02)
    for i in range(12):
        for q in((-.66,.18+i*.2),(.66,.18+i*.2)):ball(dx+q[0],Y-.035,q[1],.02,st)
    ring(dx,Y-.16,1.2,.25,.026,br);cyl(dx,Y-.09,1.2,.07,.14,br,rot=(90,0,0),seg=24)
    for i in range(5):q=i*math.tau/5+.2;tube([(dx,Y-.16,1.2),(dx+math.sin(q)*.25,Y-.16,1.2+math.cos(q)*.25)],.016,br)
    cyl(dx,Y-.03,1.95,.20,.05,st,rot=(90,0,0),seg=36);cyl(dx,Y-.055,1.95,.16,.02,mat('#ffcf88','emit',emit=.7 if day else 1.4),rot=(90,0,0),seg=36);ring(dx,Y-.06,1.95,.18,.02,dk)
    kx=1.48;box(kx,Y-.05,1.12,.24,.08,.44,dk,.016);box(kx,Y-.095,1.45,.18,.006,.07,mat('#e8a030','emit',emit=2.4+1.2*math.sin(a2)),0)
    for i in range(12):box(kx-.055+(i%3)*.055,Y-.095,1.18+(i//3)*.06,.036,.012,.036,mat('#d8dcd8','gloss',rough=.4),.004)
    # ไฟเตือนอำพันหมุน ลำแสงกวาดผนัง
    bx,bz=1.48,2.62;cyl(bx,Y-.16,bz-.06,.11,.07,dk,seg=26);cyl(bx,Y-.16,bz,.085,.16,mat('#ffa838','emit',emit=2.4),seg=26,bev=.02)
    for s in(0,math.pi):
        q=a2/2+s;c,s_=math.cos(q),math.sin(q);lamp(bx+.13*c,Y-.34,bz+.08,34*(.25+.75*abs(c)),'#ff9a30',.04,'SPOT',look=(bx+3*c,Y-.34+.9*abs(s_)-.3,bz-.3),spot=66)
    # ถังก๊าซแดงเรียงซ้าย ท่อขึ้นเพดาน ป้ายสามเหลี่ยมเตือน
    for i in range(3):
        x=-3.62+i*.40;cyl(x,Y-.32,0,.165,1.35,rd,seg=32,bev=.05);ball(x,Y-.32,1.34,.155,rd,(1,1,.6));cyl(x,Y-.32,1.40,.04,.12,br,seg=16);ring(x,Y-.32,1.54,.055,.012,dk,(0,0,0));tube([(x,Y-.32,1.5),(x,Y-.14,1.62),(x,Y-.12,2.95)],.017,st);cyl(x,Y-.485,1.02,.045,.02,mat('#f0ead8','gloss'),rot=(90,0,0),seg=22);q=-.6+.08*math.sin(a2+i);tube([(x,Y-.50,1.02),(x+math.sin(q)*.034,Y-.50,1.02+math.cos(q)*.034)],.004,rd)
    box(-3.22,Y-.14,.86,1.25,.03,.06,st,.006);tube([(-3.7,Y-.12,2.95),(3.4,Y-.12,2.95)],.032,rd)
    for x in(-1.7,.5,2.5):tube([(x,Y-.12,2.95),(x,Y+.6,2.95)],.02,rd);cyl(x,Y-.12,2.93,.045,.05,br,seg=14)
    ty=Y-.03;tx,tz=-2.72,2.28;mesh([(tx-.24,ty,tz-.18),(tx+.24,ty,tz-.18),(tx,ty,tz+.24)],[(0,1,2)],mat('#1c1c1c','gloss'));mesh([(tx-.195,ty-.01,tz-.155),(tx+.195,ty-.01,tz-.155),(tx,ty-.01,tz+.185)],[(0,1,2)],mat('#f0b428','emit',emit=.9));tube([(tx,ty-.02,tz+.07),(tx,ty-.02,tz-.05)],.017,dk);ball(tx,ty-.02,tz-.10,.02,dk)
    # เชือกกั้นกำมะหยี่ เก้าอี้ยาม พรมทางเดิน
    for x in(-1.9,-.55,.8):cyl(x,-.35,0,.15,.03,br,seg=28);cyl(x,-.35,.03,.02,.88,br,seg=14);ball(x,-.35,.95,.042,br)
    for a,b in((-1.9,-.55),(-.55,.8)):tube(sag((a,-.35,.86),(b,-.35,.86),.24,20,.0),.026,mat('#8a2030','fabric',var=.15,scale=20))
    box(-.4,-1.75,.0,6.2,1.1,.012,mat('#4a2230','fabric',var=.2,scale=8),0)
    for s in(-1,1):box(-.4,-1.75+s*.48,.012,6.2,.03,.003,mat('#c89a4a','fabric',var=0),0)
    stool(3.2,-.35,'#7a4a2c') ;pile(3.2,-.35,.45,2,.26,.2,.04,seed=3)
    exitsign(-3.2,Y-.05,2.98,.8,-1) if False else None
    if day:lamp(0,-4.8,3.2,75,'#c4d4ff',3,'AREA',look=(0,1,1.2));lamp(-3.6,-2,2.8,26,'#ffc49a',1.4,'AREA',look=(-1,1.4,.8))
    else:lamp(-3.4,-3.8,3,34,'#5f82e8',1.8,'AREA',look=(-1.8,1.4,1));lamp(3.6,-3.6,3,22,'#6a80d8',1.6,'AREA',look=(2.2,1.4,1));lamp(-.6,Y-.5,2.4,8,'#ffc080',(3,.3),'AREA',look=(-.6,-1.8,0))
LAMPS=[('beacon',(1.48,1.44,2.7)),('case1',(-1.35,2.65,1.1)),('case2',(.35,2.65,1.1)),('port',(2.5,1.5,1.95)),('pad',(1.48,1.5,1.48)),('gauge',(-3.22,1.1,1.02)),('room',(-.5,3.6,1.8))]
if __name__=='__main__':run2('u_rare',build,(20,20,600,280),LAMPS,thr=6,feather=8)
