# บันไดหนีไฟหอเจ็ด: ผนังครึ่งล่างทาสีเขียวใหม่เงาวับ ถังสี ลูกกลิ้ง ผ้าคลุมพื้น โซ่เหลืองดำ ไฟฉุกเฉินกะพริบ หน้าต่างบานเกล็ดฝนเกาะ
from u_s15lib import *
CAM=(-.15,-4.9,1.75);LOOK=(.1,1,1.62)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=DAY if day else NIGHT,exposure=.0 if day else .7,seed=64);r=random.Random(7)
    up=mat('#c9c2ac','wall',var=.22,scale=1.4);old=mat('#8f9a86','wall',var=.4,scale=1.2);gr=mat('#2f8f74','gloss',rough=.09,var=.06,scale=2);cc=mat('#8b887e','concrete',rough=.5,var=.35,scale=2);st=mat('#3a464a','metal',rough=.4,var=.25);yl=mat('#e0a92c','gloss',rough=.4,var=.15);dk=mat('#17191c','gloss',rough=.4);X=2.9;Y=2.5
    wx,wz,ww,wh=-.42,2.2,1.3,1.25;wall(Y,-X,X,0,4.6,up,holes=[(wx-ww/2,wz,wx+ww/2,wz+wh)])
    for s in(-1,1):box(s*X,-.8,0,.16,7,4.6,up,0)
    box(0,-.8,4.6,6,7,.1,mat('#a8a28e','wall',var=.2),0);tiles(-3,3,-5,2.5,.42,('#7a776c','#726f65','#837f74'),'#3c3a35',rough=.25,seed=6)
    # สีใหม่ครึ่งล่าง ขอบเรียบด้วยเทป ผนังขวาทาแล้วครึ่งเดียว
    box(0,Y-.012,0,5.8,.02,1.28,gr,0);box(-X+.095,-.8,0,.02,7,1.28,gr,0);box(X-.095,.9,0,.02,3.2,1.28,gr,0);box(X-.095,-2.4,0,.02,3.4,1.28,old,0)
    tp=mat('#e8e0c4','wall',var=.05);box(0,Y-.02,1.28,5.8,.012,.035,tp,0);box(-X+.10,-.8,1.28,.012,7,.035,tp,0);box(X-.10,-.8,1.28,.012,7,.035,tp,0)
    # ชานพัก และบันไดสองช่วง ขึ้นขวา ลงซ้าย
    n=9
    for i in range(n):
        x=.35+i*.26;z=i*.185;box(x+.13,1.72,z,.27,1.5,.185,cc,.008);box(x+.015,1.72,z+.165,.045,1.5,.026,yl,.004)
    box(2.85,1.72,n*.185-.02,.6,1.5,.14,cc,.01)
    # ช่วงบนกลับทิศ เห็นใต้ท้อง
    vs=[];k=11
    for i in range(k):
        x=2.7-i*.26;z=n*.185+.12+i*.185;box(x-.13,2.02,z,.27,.92,.05,cc,.006)
    mesh([(2.75,1.56,1.62),(2.75,2.48,1.62),(-.12,2.48,3.66),(-.12,1.56,3.66),(2.75,1.56,1.74),(2.75,2.48,1.74),(-.12,2.48,3.78),(-.12,1.56,3.78)],[(0,1,2,3),(7,6,5,4),(0,3,7,4)],mat('#b4ae9a','wall',var=.2))
    # ราวจับทาสีใหม่
    def rail_(a,b,ps):
        tube([a,b],.032,gr)
        for t in ps:x,y,z=[a[q]+(b[q]-a[q])*t for q in range(3)];tube([(x,y,z),(x,y,z-.86)],.018,st)
    rail_((.38,.98,.95),(2.72,.98,2.60),(0,.25,.5,.75,1));rail_((2.72,1.56,2.62),(-.1,1.56,4.62),(.05,.2,.35,.5,.65,.8))
    # ประตูทางเข้าชั้น ซ้าย บานเหล็กมีคานผลัก ช่องกระจก แสงทางเดิน
    dx=-1.7;box(dx,Y-.03,0,1.12,.08,2.22,st,.01);box(dx,Y-.08,.02,.98,.05,2.14,mat('#b8543c','gloss',rough=.35,var=.2),.012);box(dx,Y-.12,1.0,.8,.05,.07,mat('#c0c8cc','metal',rough=.2),.012);box(dx+.16,Y-.11,1.35,.3,.012,.55,mat('#ffe0a0','emit',emit=1.0 if day else 2.6),.004)
    for q in(-1,1):tube([(dx+.16+q*.05,Y-.12,1.36),(dx+.16+q*.05,Y-.12,1.89)],.004,st)
    exitsign_(dx,Y-.06,2.42,1 if not(.52<ph<.6) else .25)
    # หน้าต่างบานเกล็ด หยดฝน ไฟเมืองเบลอ
    frame(wx,Y,wz,ww,wh,mat('#5e6a6a','metal',rough=.4),.05,2,1,.16);box(wx,Y+1.6,wz-1,4.6,.02,wh+3,mat('#a8c8dc' if day else '#1c3058','emit',emit=1.8 if day else .8),0)
    if not day:
        for i in range(34):ball(wx+r.uniform(-1.4,1.4),Y+1.5,wz+r.uniform(-.7,1.1),r.uniform(.03,.075),mat(r.choice(['#ffc070','#ffd890','#90b8ff','#ff8a60']),'emit',emit=r.uniform(1,3.4)),(1,.2,1))
    for i in range(9):box(wx,Y+.05,wz+.04+i*.135,ww-.04,.12,.012,mat('#a8c4d0','glass'),0,rot=(32,0,0))
    for i in range(16):
        q=(ph*(1+i%2)+i*.31)%1;x=wx-.6+(i*.61%1.2);ball(x,Y-.03,wz+wh-q*wh,.011,mat('#dcecff','emit',emit=1.0),(1,.6,2.2))
    # ผ้าใบคลุมพื้น ถังสี ลูกกลิ้ง ถาด แปรง บันไดพับ
    vs=[];fs=[];N=22
    for j in range(N+1):
        for i in range(N+1):x=-2.6+2.7*i/N;y=-1.55+2.55*j/N;vs.append((x+.05*fbm(y,1,1.5,3),y+.06*fbm(x,2,1.5,4),.012+.035*abs(fbm(x,y,2.2,5))))
    for j in range(N):
        for i in range(N):a=j*(N+1)+i;fs.append((a,a+1,a+N+2,a+N+1))
    mesh(vs,fs,mat('#c9bf9f','fabric',var=.18,scale=4),True)
    for i in range(26):ball(r.uniform(-2.4,0),r.uniform(-1.4,.9),.05,r.uniform(.012,.04),mat('#2f8f74','gloss',rough=.15,var=0),(1,1,.12))
    def bucket(x,y,h=.36,R=.17,open_=1,c='#e6e8e4'):
        cyl(x,y,.03,R*.92,h,mat(c,'metal',rough=.3,var=.12),r2=R,seg=32);ring(x,y,.03+h,R,.012,mat('#c0c8ca','metal',rough=.2),rot=(0,0,0));cyl(x,y,.02+h-.03,R*.95,.012,mat('#2f8f74','gloss',rough=.05,var=0),seg=32) if open_ else cyl(x,y,.03+h,R*1.03,.02,mat('#c0c8ca','metal',rough=.2),seg=32)
        box(x,y-R*.97,.12,R*1.1,.012,h*.5,mat('#2f8f74','wall',var=.05),.004);tube([(x-R,y,.03+h),(x-R*.9,y-.13,.03+h*.72),(x,y-R-.05,.03+h*.6),(x+R*.9,y-.13,.03+h*.72),(x+R,y,.03+h)],.006,st)
    bucket(-1.05,-.15);bucket(-.62,.22,.3,.15,0);bucket(-.98,.42,.36,.17,0)
    for q in range(4):tube([(-1.2+q*.035,-.33,.36),(-1.2+q*.035,-.345,.36-.08-.05*(q%3))],.008,mat('#2f8f74','gloss',rough=.08,var=0))
    box(-1.75,-.55,.05,.42,.62,.06,mat('#2a2e32','gloss',rough=.4),.015);box(-1.75,-.5,.10,.36,.5,.012,mat('#2f8f74','gloss',rough=.06,var=0),0);cyl(-1.75,-.42,.17,.055,.30,mat('#3a9a7c','fabric',var=.15),rot=(0,90,0),seg=26);tube([(-1.58,-.42,.17),(-1.54,-.42,.2),(-1.54,-.62,.25),(-1.68,-.68,.27),(-1.68,-1.1,.33)],.010,st);cyl(-1.68,-1.18,.345,.024,.24,mat('#d85a3a','gloss'),rot=(78,0,0),seg=16)
    k=grp()
    for s in(-1,1):
        tube([(s*.24,-.32,0),(s*.17,0,1.55)],.022,mat('#b8c2c6','metal',rough=.25));tube([(s*.24,.34,0),(s*.17,.02,1.55)],.018,mat('#b8c2c6','metal',rough=.25))
    for i in range(5):z=.28+i*.28;w=.46-.024*i;box(0,-.32+.206*z,z,w,.10,.025,mat('#b8c2c6','metal',rough=.3),.004)
    box(0,0,1.54,.42,.24,.04,mat('#e0a92c','gloss'),.01);endgrp(k,(-2.28,1.55,0),24)
    # โซ่กั้นเหลืองดำกับป้ายห้ามเข้ารูปมือ
    for x in(.42,2.35):cyl(x,.55,0,.16,.05,dk,seg=24,bev=.01);cyl(x,.55,.05,.028,.92,yl,seg=14);[cyl(x,.55,.2+i*.22,.030,.09,dk,seg=14) for i in range(4)];ball(x,.55,.99,.04,yl)
    sw=.02*math.sin(a2);P=sag((.42,.55,.92),(2.35,.55,.92),.24,26,sw)
    for i in range(len(P)-1):m=tuple((P[i][q]+P[i+1][q])/2 for q in range(3));o=ring(*m,.036,.010,yl if i%2 else dk,rot=(90 if i%2 else 0,0,0))
    sx,sz=1.385,.30+0;k=grp();box(0,0,0,.44,.02,.36,mat('#f0ead8','wall',var=.05),.015);cyl(0,-.016,.185,.135,.008,mat('#d23c30','gloss',rough=.3),rot=(90,0,0),seg=34);cyl(0,-.021,.185,.105,.008,mat('#f0ead8','wall',var=0),rot=(90,0,0),seg=34);box(0,-.028,.172,.21,.004,.026,mat('#d23c30','gloss',rough=.3),0,rot=(0,45,0));endgrp(k,(sx+sw*2,.53+sw,.28),0)
    for t in(-.17,.17):tube([(sx+t+sw*2,.53+sw,.62),(sx+t*.9,.55,.68+.02)],.004,st)
    # หลอดไฟเพดานกับไฟฉุกเฉิน
    fl=1 if not(.18<ph<.28 or .42<ph<.47) else .25
    box(.1,-.6,4.5,1.3,.18,.07,mat('#c8d0d0','metal'),.01);box(.1,-.6,4.48,1.2,.08,.03,mat('#f0f8ff','emit',emit=(2 if day else 9)*fl),0)
    ex,ez=2.2,3.55;box(ex,Y-.1,ez,.42,.16,.2,mat('#d8d4c4','gloss',rough=.4,var=.1),.02);[cyl(ex+q*.11,Y-.2,ez+.24,.062,.08,mat('#ffe8b8','emit',emit=1 if day else 9),rot=(70,0,q*18),seg=20) for q in(-1,1)];ball(ex+.16,Y-.19,ez+.06,.012,mat('#5cf08a','emit',emit=5 if math.sin(a2*2)>0 else .4))
    if day:lamp(wx,Y-.1,wz+wh/2,90,'#eaf4ff',(ww,wh),'AREA',look=(0,-1,.4));lamp(0,-4.4,3.6,120,'#fff2e0',2.6,'AREA',look=(0,1,1.3))
    else:
        lamp(.1,-.6,4.4,95*fl,'#e4f0ff',(1.2,.2),'AREA',look=(.1,-.3,0));lamp(ex,Y-.35,ez+.1,30,'#ffdc98',.1);lamp(dx+.16,Y-.25,1.62,9,'#ffd890',(.3,.55),'AREA',look=(dx,-2,.3));lamp(wx,Y-.12,wz+wh/2,22,'#86a8ff',(ww,wh),'AREA',look=(0,-1,.3));lamp(-2.2,-4.2,2.6,30,'#ffbe80',1.6,'AREA',look=(-.8,1,1))
def exitsign_(x,y,z,a):
    from u_s14lib import exitsign
    exitsign(x,y,z,a)
LAMPS=[('tube',(.1,-.6,4.5)),('exit',(-1.7,2.4,2.55)),('emer',(2.2,2.3,3.75)),('win',(-.42,2.4,2.8)),('door',(-1.54,2.35,1.6)),('chain',(1.38,.5,.5)),('paint',(-1.05,-.15,.4))]
if __name__=='__main__':run2('u_fire',build,(20,0,600,350),LAMPS,thr=7,feather=8)
