# ห้องผู้อำนวยการ: กระบองเพชรสามต้นติดป้ายชื่อ ลังกระดาษที่ลอกเทปสองรอบ ตู้เซฟเล็ก กรอบรางวัล หน้าต่างฝน โคมตั้งพื้น
from u_s20lib import *
CAM=(-.10,-3.2,1.66);LOOK=(.05,.9,1.02)
def cactus(x,y,z,h,seed,name,fl=0,sw=0):
    k=grp();r=random.Random(seed);g=mat('#4f8a56','fabric',rough=.6,var=.25,scale=4);sp=mat('#f0ead0','fabric');pt=mat(['#b8683e','#4a7a8a','#c8a04a'][seed%3],'wall',rough=.4,var=.2);cyl(0,0,0,.070,.115,pt,r2=.095,seg=30,bev=.004);cyl(0,0,.108,.088,.008,mat('#4a3626','concrete',var=.4),seg=26)
    def body(cx,cy,z0,R,H,n=12):
        secs=[(z0+H*t,cx+sw*t*t,cy,R*(math.sin(min(1,t*4+.35)*math.pi/2) if t<.75 else math.sqrt(max(.02,1-((t-.75)/.25)**2))),R*(math.sin(min(1,t*4+.35)*math.pi/2) if t<.75 else math.sqrt(max(.02,1-((t-.75)/.25)**2))),.10,n,0) for t in(0,.12,.3,.5,.75,.86,.94,.99,1)];loft(secs,g,n*4)
        for j in range(int(H/.030)):
            for i in range(n):
                a=(i+.25)*math.tau/n;t=(j+.7)*.030/H
                if t<.93:q=R*1.06*(1 if t<.75 else math.sqrt(max(.02,1-((t-.75)/.25)**2)));px,py,pz=cx+sw*t*t+math.cos(a)*q,cy+math.sin(a)*q,z0+t*H;tube([(px,py,pz),(px+math.cos(a)*.016,py+math.sin(a)*.016,pz+.006)],.0011,sp)
    body(0,0,.112,.050 if h>.2 else .068,h)
    if h>.2:body(.062,0,.112+h*.42,.026,h*.36,8);body(-.058,0,.112+h*.26,.024,h*.30,8)
    if fl:[ball(.018*math.cos(i*1.05)+sw,.018*math.sin(i*1.05),.112+h+.006,.013,mat('#f06a9a','fabric',var=.1),(1,1,1.3)) for i in range(6)];ball(sw,0,.112+h+.016,.009,mat('#f8d860','fabric'))
    box(0,-.100,.030,.090,.004,.046,mat('#f4eedc','fabric',var=.03),0);thai(name,0,-.104,.053,.030,'#2a2a30');return endgrp(k,(x,y,z),r.uniform(-6,6),1.55)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=28,sky=NIGHT,exposure=1.65,seed=202);r=random.Random(5)
    wl=mat('#5c5a50','wall',var=.14);pn=mat('#5e3b26','wood',rough=.3,var=.28);wd=mat('#6e4228','wood',rough=.22,var=.3);dk=mat('#17191d','gloss',rough=.35,var=.05);st=mat('#9aa4a6','metal',rough=.3,var=.12);br=mat('#d8ae54','metal',rough=.2,var=.08);X=2.9;Y=2.0
    box(0,-1.4,-.05,6.4,7.2,.05,mat('#3a4a52','fabric',var=.18,scale=16),0);box(0,-.4,.0,3.6,2.6,.012,mat('#7a3a34','fabric',var=.16,scale=18),.004);wall(Y,-X,X,0,2.8,wl,holes=[(.10,.95,1.90,2.35)]);[box(-X+.30+i*.58,Y-.03,.04,.52,.03,.86,pn,.010) for i in range(10)];box(0,Y-.04,.92,2*X,.05,.05,pn,.008);[box(s*(X+.05),-1.4,0,.1,7,2.8,wl,0) for s in(-1,1)];box(0,-1.4,2.8,6,7.2,.08,mat('#2c2a26','wall'),0)
    rainwin(1.0,Y+.04,.95,1.78,1.40,ph,pn,3,17,.46);cloth(.0,Y-.10,2.45,.42,1.60,mat('#8a5a3a','fabric',var=.15),ph,.05,5,2);cloth(1.62,Y-.10,2.45,.42,1.60,mat('#8a5a3a','fabric',var=.15),(ph+.3)%1,.05,5,4)
    # กระบองเพชรสามต้นบนขอบหน้าต่าง
    box(1.0,Y-.18,.93,1.95,.36,.04,wd,.010);sw=.006*math.sin(a2);cactus(.46,Y-.20,.97,.26,1,'งบ',0,sw);cactus(1.0,Y-.20,.97,.13,2,'แผน',1,-sw);cactus(1.56,Y-.20,.97,.30,3,'ตัวชี้วัด',0,sw)
    # กรอบรางวัล นาฬิกา รูปหมู่ รอยกรอบที่ปลดไปแล้ว
    def cert(c):
        def d(g,w,h):g.rectangle((0,0,w,h),fill=(244,236,214));g.rectangle((8,8,w-8,h-8),outline=c,width=4);[g.rectangle((40+q*8,40+q*22,w-40-q*8,46+q*22),fill=(120,110,96)) for q in range(4)];g.ellipse((w/2-16,h-52,w/2+16,h-20),fill=c)
        return d
    for i,(x,z,w,h) in enumerate(((-2.35,1.72,.46,.36),(-1.78,1.80,.40,.50),(-1.22,1.68,.46,.36))):
        if i==1:box(x,Y-.012,z-h/2,w,.006,h,mat('#737063','wall',var=.08),0);cyl(x,Y-.01,z+h/2-.03,.006,.03,st,rot=(90,0,0),seg=10)
        else:box(x,Y-.03,z-h/2,w,.03,h,br if i else dk,.006);art(f'ce{i}',240,180,cert((180,60,50) if i else (60,110,150)),x,Y-.050,z,w-.05,h-.05)
    clock(-.45,Y-.04,2.10,.22,2,18+int(ph*2),sec=a2/8)
    # ตู้เซฟหลังโต๊ะ ชั้นเตี้ย แฟ้มวางเรียง
    box(-1.75,Y-.34,0,1.50,.46,.78,wd,.012);[box(-2.12+i*.75,Y-.58,.06,.70,.02,.66,pn,.008) for i in range(2)];k=grp();box(0,0,0,.44,.38,.42,mat('#38424a','metal',rough=.35,var=.15),.020);box(0,-.195,.035,.36,.02,.35,mat('#4a565e','metal',rough=.3,var=.12),.010);cyl(-.08,-.215,.24,.045,.028,br,rot=(90,0,0),seg=28);[tube([(-.08,-.232,.24),(-.08+.038*math.cos(q*math.tau/3+a2/8),-.232,.24+.038*math.sin(q*math.tau/3+a2/8))],.005,dk) for q in range(3)];art('kp'+str(int(ph*8)//4),120,40,lambda d,w,h:(d.rectangle((0,0,w,h),fill=(8,26,22)),d.text((18,-4),'----',font=F(34),fill=(94,224,192) if int(ph*8)<4 else (30,80,70))),.08,-.207,.30,.12,.04,emit=2.6);tube([(.12,-.215,.12),(.12,-.235,.12),(.12,-.235,.21),(.12,-.215,.21)],.010,st);endgrp(k,(-2.15,Y-.36,.78),6)
    for i in range(6):box(-1.62+i*.075,Y-.34,.78,.066,.27,.35,mat(['#8a3b32','#2f4a6a','#3f6b4e','#b8863a','#40485c','#7a5a8a'][i],'gloss',rough=.5,var=.08),.004)
    # โต๊ะทำงาน: ป้ายชื่อ จดหมายลาออก บัวรดน้ำจิ๋ว ปากกา
    ty=.05;box(-.10,ty,.72,2.10,.92,.055,wd,.016);box(-.10,ty-.36,.08,1.96,.04,.62,pn,.012);[box(-.10+s*.94,ty,0,.10,.84,.72,wd,.010) for s in(-1,1)];[box(-.72+i*.62,ty-.385,.14,.54,.02,.50,mat('#734a30','wood',var=.2),.010) for i in range(3)]
    box(-.72,ty-.26,.776,.42,.06,.085,br,.006,rot=(-14,0,0));thai('ผู้อำนวยการ',-.72,ty-.305,.822,.046,'#241a10');box(.06,ty-.14,.777,.40,.30,.010,dk,.004);box(.06,ty-.14,.788,.24,.31,.003,mat('#f6f0e0','fabric',var=.03),0,rot=(0,0,-5));[box(.06,ty-.04-i*.026,.792,.17,.005,.001,mat('#6a7078','fabric',var=0),0,rot=(0,0,-5)) for i in range(6)];tube([(.20,ty-.26,.795),(.30,ty-.14,.80)],.0055,mat('#2a4a8a','gloss',rough=.2))
    k=grp();gm=mat('#5aa080','gloss',rough=.25,var=.1);cyl(0,0,0,.055,.085,gm,r2=.046,seg=28);tube([(.045,0,.02),(.10,0,.07),(.135,0,.105)],.010,gm);cyl(.140,0,.100,.013,.014,gm,r2=.021,seg=18,rot=(0,38,0));tube([(-.045,0,.08),(-.085,0,.10),(-.085,0,.05),(-.05,0,.025)],.006,gm);endgrp(k,(.62,ty+.08,.776),-28)
    cyl(-.98,ty+.18,.776,.105,.02,br,seg=30);tube([(-.98,ty+.18,.79),(-.98,ty+.18,1.10)],.012,br);cyl(-.98,ty+.18,1.08,.155,.17,mat('#ffcf90','emit',emit=1.8),r2=.10,seg=34);lamp(-.98,ty+.18,1.02,16,'#ffc27a',.12);ochair(-.10,ty+.62,184,'#4a2e24',1.22)
    # ลังกระดาษที่แกะปิดสองรอบ ของโผล่ ลังเปิดฝา
    for i,(x,y,z,w,h,rz,op) in enumerate(((1.55,-.42,0,.62,.40,10,0),(1.62,-.38,.40,.50,.32,-8,1),(2.25,.10,0,.56,.44,-16,1),(1.12,-1.12,0,.46,.30,20,0))):
        cb=mat(['#a87c50','#b0855a','#9a7048','#a87c50'][i],'fabric',var=.18,scale=6);k=grp();box(0,0,0,w,.42,h,cb,.006);box(0,0,h-.002,.07,.425,.004,mat('#d8c89a','gloss',rough=.25),0);box(.03,-.213,h*.45,.075,.004,h*.55,mat('#d8c89a','gloss',rough=.25),0,rot=(0,3,0));box(-w*.24,-.213,h*.25,.15,.004,.09,mat('#f0ead8','fabric'),0)
        if op:
            [box(s*(w/2+.07),0,h+.045,.16,.40,.006,cb,0,rot=(0,s*-35,0)) for s in(-1,1)];box(-.08,.04,h-.02,.20,.05,.24,br,.004,rot=(8,6,0));box(.10,-.02,h-.02,.05,.24,.26,mat('#3a5a7a','fabric'),.004);box(.17,-.02,h-.02,.05,.24,.22,mat('#8a3b32','fabric'),.004)
        endgrp(k,(x,y,z),rz)
    # โคมตั้งพื้น เงาอุ่น ฝุ่น
    [ball(-1.2+2.6*r.random(),-1+2*r.random(),.9+.9*((r.random()+ph*.5)%1),.0022,mat('#ffe8c0','emit',emit=.8)) for i in range(16)]
    lamp(1.0,Y-.2,1.8,24,'#86a8ff',(1.6,1.3),'AREA',look=(.6,-.4,.5));lamp(-2.4,-2.7,2.3,20,'#ffb070',1.2,'AREA',look=(-1.2,1,.9));lamp(2.5,-2.5,2.3,20,'#ffb884',1.2,'AREA',look=(1.5,.4,.4));lamp(-.2,.2,2.7,18,'#ffe2b8',1.4,'AREA',look=(-.1,0,.6))
LAMPS=[('lamp',(-.98,.23,1.16)),('win',(1.0,2.0,1.65)),('safe',(-2.05,1.44,1.08))]
if __name__=='__main__':run2('u_dir',build,(0,0,640,384),LAMPS,thr=6,feather=4)
