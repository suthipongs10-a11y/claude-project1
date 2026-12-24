# ห้องเก็บแฟ้มสหกรณ์ตอนดึก: ตู้เหล็กเปิดค้าง สมุดบัญชีเล่มเก่าห่อกระดาษแดงที่เจาะช่องสี่เหลี่ยม หลอดไฟเปลือย ปลวก แฟ้มมัดเชือก
from u_s20lib import *
CAM=(.05,-2.45,1.62);LOOK=(.02,.75,.98)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=28,sky=NIGHT,exposure=1.45,seed=204);r=random.Random(7)
    wl=mat('#7a8268','wall',var=.26,scale=1.2);gm=mat('#5a7268','metal',rough=.4,var=.25);dk=mat('#17191d','gloss',rough=.35,var=.05);st=mat('#9aa4a6','metal',rough=.32,var=.2);rs=mat('#8a5030','metal',rough=.7,var=.5);wd=mat('#7a5236','wood',rough=.45,var=.3);w2=mat('#5e3d28','wood',rough=.55,var=.3);X=2.3;Y=1.75
    tiles(-2.6,2.6,-4,2,.42,('#7a6a56','#6e5f4c','#84745e'),'#3e362c',rough=.35,seed=6);wall(Y,-X,X,0,2.7,wl,holes=[(-1.92,1.28,-1.22,2.0)]);[box(s*(X+.05),-1,0,.1,6,2.7,wl,0) for s in(-1,1)];box(0,-1,2.7,4.8,6,.08,mat('#3a382e','wall'),0)
    # คราบน้ำท่วมเก่าบนผนัง: เส้นระดับน้ำ
    [box(0,Y-.012,z,2*X,.010,h,mat(c,'wall',var=.35,scale=3),0) for z,h,c in((0,.62,'#5c5a44'),(.62,.022,'#46412e'))]
    # หน้าต่างบานเกล็ดเล็ก แสงจันทร์
    box(-1.57,Y+1.2,.6,3,.05,2.2,mat('#24386e','emit',emit=.9),0);[box(-1.57,Y+.02,1.30+i*.088,.70,.10,.010,mat('#a8c0c8','glass',rough=.1),0,rot=(-32,0,0)) for i in range(8)];[box(x,Y-.02,1.26,.05,.12,.78,w2,.006) for x in(-1.94,-1.20)];[box(-1.57,Y-.02,z,.80,.12,.05,w2,.006) for z in(1.25,2.0)]
    # ชั้นไม้แฟ้มมัดเชือกฟาง
    sx=1.42;[box(sx,Y-.24,z,1.56,.42,.035,w2,.006) for z in(.10,.62,1.14,1.66,2.16)];[box(sx+s*.78,Y-.24,0,.04,.42,2.2,w2,.006) for s in(-1,1)]
    for j,z in enumerate((.135,.655,1.175,1.695)):
        x=sx-.72
        while x<sx+.60:
            w=r.uniform(.10,.20);h=r.uniform(.30,.42);c=r.choice(['#c8b48a','#b89a68','#d8cca8','#a8885a','#8a9a8a']);t=r.uniform(-4,4) if r.random()<.3 else 0;box(x+w/2,Y-.26,z,w*.95,.30,h,mat(c,'fabric',var=.18,scale=6),.006,rot=(0,t,0));[box(x+w/2,Y-.415,z+.02+q*.02,w*.88,.004,.010,mat('#efe6cc','fabric',var=.05),0) for q in range(int(h/.02)-2)] if r.random()<.45 else None
            for q in(.3,.7):box(x+w/2,Y-.26,z+h*q,w*.97,.306,.006,mat('#d85a6a' if r.random()<.5 else '#e8e0c8','gloss'),0)
            x+=w+.006
    # ตู้เหล็กเขียวเปิดบาน แม่กุญแจสนิม ชั้นข้างในมีสมุดเรียง
    cx=-.10;box(cx,Y-.28,0,.98,.05,1.92,gm,.008);[box(cx+s*.48,Y-.50,0,.03,.44,1.92,gm,.008) for s in(-1,1)];[box(cx,Y-.50,z,.96,.44,.03,gm,.006) for z in(.02,.50,.98,1.44,1.89)]
    for s,a in((-1,-112),(1,118)):k=grp();box(-s*.235,0,0,.47,.025,1.86,mat('#647e72','metal',rough=.38,var=.22),.008);[box(-s*.235,-.018 ,1.35+q*.07,.26,.012,.020,dk,.004) for q in range(4)];endgrp(k,(cx+s*.48,Y-.73,.03),a if s<0 else a-0)
    for j,z in enumerate((.05,.53,1.01,1.47)):
        x=cx-.44
        while x<cx+.36:w=r.uniform(.035,.06);h=r.uniform(.26,.34);(x<cx+.0 or j!=1) and box(x+w/2,Y-.50,z,w*.92,.28,h,mat(r.choice(['#2f5a8a','#7a3a34','#3f6b4e','#6a5a3a','#40485c']),'fabric',rough=.6,var=.15),.004);x+=w+.003
    k=grp();box(0,0,0,.075,.035,.075,rs,.010);tube([(-.024,0,.07),(-.024,0,.115),(0,0,.135),(.024,0,.115),(.024,0,.095)],.007,st);cyl(0,-.019,.036,.008,.004,dk,rot=(90,0,0),seg=12);e=endgrp(k,(.70,-.17,.762),28);e.rotation_euler=(math.radians(84),0,math.radians(28))
    # โต๊ะไม้: สมุดห่อกระดาษแดงเจาะช่องสี่เหลี่ยม ไฟฉาย หม้อต้มน้ำ ตะกรุดกุญแจ
    ty=-.18;box(0,ty,.71,1.72,.86,.05,wd,.012);[box(a*.78,ty+b*.36,0,.07,.07,.71,w2,.006) for a in(-1,1) for b in(-1,1)];box(0,ty-.38,.58,1.6,.03,.12,w2,.006)
    red=mat('#c8262a','fabric',rough=.45,var=.10,scale=7);gd=mat('#e0b04a','metal',rough=.25,var=.1);k=grp();box(0,0,0,.36,.25,.028,mat('#2f5a8a','fabric',var=.15),.004);box(0,0,.004,.345,.24,.024,mat('#ece0bc','fabric',var=.08),.002)
    for a,b,w,d in((-.115,0,.135,.255),(.140,0,.085,.255),(.022,.098,.145,.060),(.022,-.090,.145,.075)):box(a,b,.026,w,d,.0045,red,.001)
    [box(0,s*.120,.0305,.34,.004,.001,gd,0) for s in(-1,1)];[tube([(-.16+q*.04,.108,.0315),(-.14+q*.04,.115,.0315),(-.12+q*.04,.108,.0315)],.0012,gd) for q in range(8)];box(.022,.008,.0285,.145,.125,.0015,mat('#e8dcb8','fabric',var=.1),0);[box(.022,.046-q*.022,.0302,.10-.02*(q%2),.005,.0008,mat('#4a4a6a','fabric',var=0),0) for q in range(4)]
    box(.19,-.02,.0,.06,.20,.004,red,0,rot=(0,12,4));endgrp(k,(-.06,ty-.14,.761),-9)
    box(.16,ty+.02,.762,.05,.09,.003,red,0,rot=(0,0,30));box(.20,ty-.02,.762,.05,.05,.003,red,0,rot=(0,0,12))
    fl=.92+.08*math.sin(a2*3);k=grp();cyl(0,0,0,.024,.16,dk,rot=(0,90,0),seg=20);cyl(-.10,0,0,.034,.05,st,rot=(0,90,0),seg=22);cyl(-.128,0,0,.029,.006,mat('#fffbe8','emit',emit=36),rot=(0,90,0),seg=22);endgrp(k,(.52,ty-.10,.796),8);lamp(.38,ty-.12,.82,round(9*fl,2),'#fff0cc',.03,'SPOT',look=(-.06,ty-.14,.77),spot=70)
    k=grp();ring(0,0,0,.045,.004,st,rot=(0,0,0));[(tube([(.045*math.cos(q),.045*math.sin(q),0),(.105*math.cos(q),.105*math.sin(q),-.001)],.005,[st,gd,rs][int(q*2)%3])) for q in(.2,.7,1.2,1.7,2.3,2.9,3.6,4.4)];endgrp(k,(-.55,ty-.20,.768),0)
    cyl(-.58,ty+.18,.76,.085,.13,mat('#c84a3e','gloss',rough=.3,var=.15),r2=.075,seg=30,bev=.008);cyl(-.58,ty+.18,.89,.070,.020,st,seg=28);ball(-.58,ty+.18,.918,.013,dk);tube([(-.51,ty+.18,.80),(-.46,ty+.18,.85),(-.44,ty+.18,.885)],.012,mat('#c84a3e','gloss',rough=.3));tube([(-.66,ty+.18,.87),(-.70,ty+.18,.95),(-.58,ty+.18,1.0),(-.46,ty+.18,.95),(-.50,ty+.18,.88)],.006,dk);[mist_card(-.43,ty+.18,.97+.09*((ph+q*.5)%1),.16,.26,'#e4ecee',.55*math.sin(((ph+q*.5)%1)*math.pi),.5,seed=q+4,scale=2.2) for q in range(2)]
    # หลอดไฟเปลือยแกว่ง แมลงเม่า ฝุ่น กองแฟ้มบนพื้น ร่มเปียก
    sw=.04*math.sin(a2);tube([(.05,.05,2.7),(.05+sw,.05,2.02)],.005,dk);cyl(.05+sw,.05,1.96,.020,.06,gd,seg=16);ball(.05+sw,.05,1.92,.040,mat('#ffd894','emit',emit=32),(1,1,1.2));lamp(.05+sw,.05,1.84,26,'#ffc880',.06)
    for i in range(4):q=a2*(1+i%2)+i*1.7;mx,my,mz=.05+sw+.15*math.cos(q),.05+.12*math.sin(q),1.93+.08*math.sin(q+i);w=.016*(1 if (int(ph*8)+i)%2 else .4);mesh([(mx,my,mz),(mx-w,my,mz+.012),(mx-w,my,mz-.009),(mx+w,my,mz+.012),(mx+w,my,mz-.009)],[(0,1,2),(0,4,3)],mat('#e8dcc0','emit',emit=.8))
    z=0
    for i in range(7):h=r.uniform(.06,.10);box(-1.55+r.uniform(-.03,.03),.55,z,.46,.32,h,mat(['#c8b48a','#b89a68','#d8cca8'][i%3],'fabric',var=.2,scale=6),.006,rot=(0,0,r.uniform(-8,8)));box(-1.55,.55,z+h*.5,.05,.335,.006,mat('#d85a6a','gloss'),0);z+=h
    [ball(-.6+1.6*r.random(),-.5+1.2*r.random(),.9+.9*((r.random()-ph*.5)%1),.0022,mat('#ffe8c0','emit',emit=.9)) for i in range(20)]
    lamp(-1.57,Y-.1,1.7,14,'#8fb0ff',(.7,.7),'AREA',look=(-.8,-.4,.4));lamp(-1.9,-2.0,2.2,15,'#ffb070',1,'AREA',look=(-.8,1,.9));lamp(2.0,-1.9,2.2,13,'#7f9cff',1,'AREA',look=(1.2,1,.9))
LAMPS=[('bulb',(.05,.05,1.92)),('torch',(.39,-.30,.80)),('win',(-1.57,1.75,1.65))]
if __name__=='__main__':run2('u_coop',build,(0,0,640,384),LAMPS,thr=6,feather=4)
