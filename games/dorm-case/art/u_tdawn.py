# เช้านอกหน้าต่างรถ: ทุ่งนา แม่น้ำสะท้อนแสงแรก ดวงอาทิตย์หลังเขา นกบิน โต๊ะเล็กริมหน้าต่างมีแก้วกาแฟมีไอ ม่านไหว ผ้าห่มพับไว้บนที่นั่ง
from u_s30lib import *
CAM=(.0,-2.05,1.50);LOOK=(.0,3.0,1.30)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=25,sky=('#5a86c8','#ffd0a0',1.0),exposure=.30,seed=940);r=random.Random(13);wd=mat('#7a4e32','wood',rough=.3,var=.28);cr=mat('#d8cdb0','gloss',rough=.42,var=.12);st=mat('#b8bec0','metal',rough=.22,var=.15);zg=-.72
    # ทุ่งนาเป็นแถว แม่น้ำ แนวไม้ เลื่อนผ่าน
    def sky(d,w,h):
        for y in range(h):t=y/h;d.line((0,y,w,y),fill=tuple(int(a+(b-a)*t) for a,b in zip((88,132,200),(255,206,150))))
    C=[mat(c,'fabric',var=.3,scale=.8,emit=.10) for c in('#7a9a48','#8aa850','#6a8a40','#a8a850')];sp=5.0;off=-ph*sp
    for j in range(7):
        for i in range(-9,11):y=5+j*2.4;box(i*sp+off*(1)+.0,y,zg-.1,sp-.22,2.18,.10+.0,C[(i*0+j*3)%4],0)
    box(0,20,zg-.24,140,34,.10,mat('#5a4a34','concrete',var=.3),0);box(0,29,zg-.02,220,12,.05,water_mat('#d8a888',.06,.05,.8,ph,stretch=(1,3,1)),0)
    T=[bush(1.6,1.5,900,.17,i+3,('#3f6e42','#5a8848','#335a38'),7,.8) for i in range(2)];[inst(T[i%2],i*sp*1.5+off*1.5*1,31+(i%2)*2,zg-.2,1.3+.4*(i%2),0 if i%2 else 70) for i in range(-10,12)] if 0 else [inst(T[0],i*sp*3+off*3,24.0+0*i,zg-.2,.8,40) for i in range(-10,12)];[inst(T[1],i*sp+off+2.2,39,zg-.2,1.5,40) for i in range(-16,18)];box(0,52,zg-.06,240,32,.1,C[1],0);hills(True,-2,{0:'#5a7a78',1:'#8a90a8',2:'#c8a8a8'},3)
    [(cyl(i*sp*3+ph*-sp*3,6.5,zg,.09,6.4,mat('#5a4a3a','wood',var=.3),seg=10),box(i*sp*3+ph*-sp*3,6.5,zg+5.7,1.3,.09,.09,mat('#5a4a3a','wood'),0)) for i in range(-2,4)];[tube([(-30,6.5+q*.1,zg+5.85),(30,6.5+q*.1,zg+5.85)],.014,mat('#3a3a3a','gloss')) for q in(-1,1)]
    ball(-5.5,100,13.2,3.0,mat('#ffe8c0','emit',emit=9));lamp(-12,40,16,4.2,'#ffc890',0,'SUN',look=(0,0,0))
    bd=mat('#2a2a34','fabric')
    for i in range(7):x=-7+((i*.9+ph*4)%6.3)*1.0;z=4.4+.35*math.sin(i*2.1)+.12*math.sin(a2+i);f=.22*math.sin(a2*3+i);y=22;[mesh([(x,y,z),(x+q*.30,y+.1,z+f),(x+q*.62,y+.12,z+f*.5+.02),(x+q*.30,y-.12,z+f-.02)],[(0,1,2,3)],bd) for q in(-1,1)]
    # ผนังรถ หน้าต่างบานใหญ่ ม่าน
    wall(.95,-3,3,0,2.9,cr,[(-1.22,.84,1.22,2.12)],.08);box(0,.93,0,6,.06,.76,wd,0);frame(0,.93,.84,2.44,1.28,wd,.08,2,1,.10);box(0,.84,.76,2.7,.22,.05,wd,.012);cm=mat(CR,'fabric',rough=.75,var=.2,scale=7);[curtain(q*1.36-.24,q*1.36+.24,.78,.80,2.32,cm,4,ph,.05,q+3) for q in(-1,1)];tube([(-1.75,.78,2.33),(1.75,.78,2.33)],.014,st);[ring(q*(1.16+i*.10),.78,2.33,.022,.004,st,rot=(0,90,0)) for q in(-1,1) for i in range(5)]
    tube([(-1.1,.80,1.00),(1.1,.80,1.00)],.012,st)
    # โต๊ะพับ แก้วกาแฟ หนังสือพิมพ์พับ ส้ม
    box(0,.50,.70,.86,.60,.035,wd,.014);tube([(0,.40,.74),(0,.80,.30)],.022,st);mug(-.20,.42,.737,'#e8e4d8',.048);cyl(-.20,.42,.825,.040,.004,mat('#4a2a18','gloss',rough=.1),seg=22)
    for i in range(4):t=(ph+i/4)%1;mist_card(-.20+.02*math.sin(a2+i),.42,.89+.30*t,.07+.07*t,.13,'#fff4e4',.42*math.sin(math.pi*t)+.01,1.1,seed=i,scale=4)
    k=grp();[box(.01*i,0,i*.007,.30,.21,.006,mat('#e8e2d0','fabric',var=.08),.002) for i in range(3)];[box(-.03,.06-i*.028,.0205,.20-.05*(i%2),.008,.001,mat('#8a8478','wall',var=0),0) for i in range(5)];endgrp(k,(.16,.52,.737),-14);[ball(.33+i*.055,.36+.03*(i%2),.767,.032,mat('#e88a28','fabric',rough=.5,var=.12,scale=30)) for i in range(2)]
    # ที่นั่งสองฝั่ง ผ้าห่มพับ หมอน กระเป๋า
    se=mat('#8a2a30','fabric',rough=.6,var=.18)
    for q in(-1,1):box(q*1.32,.20,.32,1.05,1.40,.16,se,.05);box(q*1.32,.20,0,.98,1.30,.32,wd,.01);box(q*1.95,.20,.44,.16,1.40,.95,se,.05);box(q*.80,-.46,.40,.06,.06,.30,wd,.01)
    fold(-1.36,.20,.48,.52,.42,4,('#f4f0e4','#ebe6d8'),seed=3,h=.055);box(-1.36,.20,.71,.46,.32,.11,mat('#f8f4ea','fabric',var=.05),.05);lbag(1.38,.18,.48,8,.85,0,'#6a4022')
    lamp(0,1.6,1.8,46,'#ffcc98',(2.2,1.0),'AREA',look=(0,-1.2,.3));lamp(0,-1.9,2.2,24,'#ffe0c8',1.0,'AREA',look=(0,1,1.0))
LAMPS=[('sun',(-5.5,100,13.2)),('cup',(-.20,.42,.95)),('win',(0,.95,1.5)),('riv',(0,29,-.72))]
if __name__=='__main__':run2('u_tdawn',build,(0,0,640,384),LAMPS,thr=6,feather=4)
