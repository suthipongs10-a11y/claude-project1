# สถานีเล็กริมทาง: ชานชาลาไม้ โคมสองดวงมีแมลงบิน รถนอนจอดเปิดประตู หมอก ม้านั่ง ระฆังรถ กระถางดอกไม้ ต้นปาล์ม
from u_s30lib import *
CAM=(-.8,-5.6,1.75);LOOK=(.4,6.0,1.55)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=26,sky=('#6aa6e0','#fbe0b8',1.0) if day else ('#081026','#2a3868',.85),exposure=.35 if day else 1.35,seed=938);r=random.Random(11);cn=mat('#a8a290' if day else '#8a8678','concrete',rough=.7,var=.3,scale=1.6);wd=mat('#7a5438','wood',rough=.5,var=.3);w2=mat('#c8b48a','wood',rough=.55,var=.2);gn=mat('#3a6a5a','wood',rough=.45,var=.2)
    # ชานชาลา ขอบเหลือง ราง
    box(-1.6,10,-.05,5.2,34,.05,cn,0);[box(-4.1+i*.66,10,-.004,.012,34,.006,mat('#6a6658','wall',var=0),0) for i in range(8)];[box(-1.6,-6+i*1.3,-.004,5.2,.012,.006,mat('#6a6658','wall',var=0),0) for i in range(22)];box(.86,10,.0,.14,34,.008,mat('#e8bc40','gloss',rough=.5,var=.2),0);box(1.0,10,-.85,.10,34,.84,cn,0);box(9,10,-1.0,16,34,.08,mat('#6a6450' if day else '#3a3a34','concrete',var=.45,scale=6),0);track(2.45,-6,26,-.92)
    # ขบวนรถจอด ประตูเปิด
    k=grp();traincar(0,0,0,0,10,'#7a2a2a','#e0d0a8',.95,3,10,1,day,ph);traincar(-10.3,0,0,0,10,'#7a2a2a','#e0d0a8',.7,6,10,1,day,ph);endgrp(k,(2.75,4.0,-.92),-90);lt=mat('#ffd9a0','emit',emit=1.2 if not day else .35);box(1.37,-.35,.10,.05,.86,1.95,lt,0);[box(1.34,-.35+q*.47,.08,.07,.07,2.0,mat('#c0c4c4','metal',rough=.3),.01) for q in(-1,1)];box(1.22,-.35,-.10,.34,.82,.05,mat('#8a9094','metal',rough=.4),.01);box(1.22,-.35,-.36,.34,.82,.05,mat('#8a9094','metal',rough=.4),.01);day or lamp(1.2,-.35,1.7,55,'#ffd090',(.5,1.2),'AREA',look=(-2,-.35,-.6))
    # อาคารสถานีไม้ ชายคา
    k=grp();box(-1.0,0,0,2.0,11,3.0,w2,0);[box(.02,-5.4+i*.36,.0,.02,.03,3.0,mat('#a8926a','wood',var=.15),0) for i in range(30)];box(.02,0,0,.05,11,.75,gn,0)
    for y,on in((-3.6,1),(-.6,0),(3.0,1)):
        box(.03,y,.95,.06,1.1,1.25,gn,.01);box(.055,y,1.03,.03,.92,1.08,mat('#ffcf88','emit',emit=1.1) if on and not day else mat('#1a2636' if not day else '#5a7484','gloss',rough=.1),0);[box(.08,y+q,1.03,.02,.03,1.08,gn,0) for q in(-.2,.2)]
    box(.04,1.2,0,.08,.95,2.15,mat('#5a3a28','wood',rough=.4,var=.25),.01);ball(.10,.85,1.0,.035,mat('#c8a050','metal'))
    n=30
    for i in range(n):y=-5.8+i*.39;mesh([(-.2,y,3.25),(-.2,y+.195,3.31),(-.2,y+.39,3.25),(2.15,y+.39,2.72),(2.15,y+.195,2.78),(2.15,y,2.72)],[(0,1,4,5),(1,2,3,4)],mat('#8a4a3a','metal',rough=.5,var=.3))
    for i in range(12):y=-5.8+i*1.0;box(2.14,y,2.50,.03,.94,.22,w2,.004);[cyl(2.14,y-.3+q*.3,2.49,.09,.035,w2,rot=(0,90,0),seg=18) for q in range(3)]
    for y in(-4.2,-1.0,2.2,5.0):cyl(2.0,y,0,.07,2.75,gn,seg=18);[tube([(2.0,y,2.2),(2.0,y+q*.45,2.70)],.028,gn) for q in(-1,1)]
    endgrp(k,(-4.05,4.6,0),0)
    # โคม ม้านั่ง ระฆัง กระถาง ถังดับเพลิงทราย
    for i,(x,y) in enumerate(((-1.55,.9),(-1.55,5.6))):
        s=.05*math.sin(a2+i);hanging(x,y,2.68,.26,0 if day else (60 if i==0 else 46),'#ffc878',s,'#2f5a4a',.06,2 if day else 24)
        if not day:[ball(x+.22*math.cos(a2*2+j*1.7+i),y+.18*math.sin(a2+j*2.3),2.18+.12*math.sin(a2*2+j),.011,mat('#fff0c0','emit',emit=3)) for j in range(6)]
    for y in(-.2,3.2):k=grp();[box(0,q*.10,.44,1.5,.085,.03,wd,.006) for q in(-1.5,-.5,.5,1.5)];[box(0,.22,.60+q*.13,1.5,.03,.10,wd,.006,rot=(-8,0,0)) for q in range(3)];[tube([(a*.62,-.20,0),(a*.62,-.18,.44),(a*.62,.20,.44),(a*.62,.28,.95)],.022,mat('#2a2e30','metal')) for a in(-1,1)];endgrp(k,(-3.45,y,0),90)
    k=grp();br=mat('#d0a448','metal',rough=.2,var=.12);tube([(0,0,0),(0,0,.10)],.014,br);loft([(-.24,0,0,.125,.125,0,4,0),(-.20,0,0,.105,.105,0,4,0),(-.08,0,0,.080,.080,0,4,0),(0,0,0,.040,.040,0,4,0)],br,30);tube([(0,0,-.2),(.02*math.sin(a2),0,-.42)],.006,mat('#c8302a','fabric'));endgrp(k,(-2.02,2.7,2.35),0)
    for x,y,c in((-2.05,-1.9,'#e85a7a'),(-2.05,2.1,'#f0c050'),(-2.05,5.2,'#e87a4a')):cyl(x,y,0,.17,.30,mat('#a8562f','wall',var=.25),r2=.22,seg=26);inst(bush(.30,.30,260,.07,3,('#3a6a40','#4a8048','#2c5434'),5,.1),x,y,.42,1.0);[ball(x+.22*math.cos(i*2.4),y+.22*math.sin(i*2.4),.55+.12*math.sin(i*1.7),.035,mat(c,'fabric',var=.1)) for i in range(9)]
    # ต้นไม้ เขา หมอก คนโบกธงไกล ๆ
    C=('#3f6e42','#4f8048','#335a38') if day else ('#16283a','#1c3246','#101e2e');T=[bush(1.6,1.5,900,.17,i+3,C,7,.8) for i in range(2)];[inst(T[i%2],x,y,-.8,s,i*60) for i,(x,y,s) in enumerate(((-5,24,2.0),(-9,22,2.6),(8,22,2.4),(12,16,2.4),(0,34,2.0),(5,36,2.4)))];hills(day,-1);day or stars(50,95,18,52,80,7)
    k=grp();person(0,0,0,180,1.0,'#3a4658','#1c2026','#1a1412',cap_='#24304a' if 0 else None,arm=1,face=1);endgrp(k,(-.7,9.5,0),10);b=.10*math.sin(a2);tube([(-.92,9.05,1.24),(-1.02,8.95,1.75)],.010,wd);mesh([(-1.02,8.95,1.75),(-1.0,8.96,1.45),(-.62,8.95+b,1.42-b*.3),(-.64,8.95-b,1.72+b*.3)],[(0,1,2,3)],mat('#3aa060','fabric',var=.1))
    for i in range(6):mist_card(-2+((i*2.7)%7)+.3*math.sin(a2+i*1.3),4+i*3.0,.45,6.5,1.3+.1*i,'#fff0d8' if day else '#a8b8e4',.22,.9 if day else .5,seed=i,scale=.32)
    if day:lamp(10,-6,8,3.4,'#ffe0b0',0,'SUN',look=(0,3,0));lamp(-1,-5.2,2.6,80,'#ffe8d0',2,'AREA',look=(0,2,1))
    else:lamp(-7,-7,10,520,'#8a9cf0',4,'AREA',look=(0,4,0));lamp(.5,-5.4,2.2,24,'#b0b8f0',1.2,'AREA',look=(0,2,1))
LAMPS=[('l0',(-1.55,.9,2.36)),('l1',(-1.55,5.6,2.36)),('door',(1.3,-.35,1.1)),('w',(-4.0,1.0,1.5)),('w2',(1.35,3,1.4))]
if __name__=='__main__':run2('u_tstat',build,(0,0,640,384),LAMPS,thr=6,feather=4)
