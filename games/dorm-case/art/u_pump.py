# ในโรงสูบน้ำเก่าที่เลิกใช้: ปั๊มสนิม ท่อ พวงมาลัยวาล์ว โต๊ะไม้กับสตูล หน้าต่างเกล็ดแตก หลอดไฟเปลือย
from blib import *
BULB=(.85,-.15,3.45,1.32)   # x y จุดแขวน ความยาว
PUD=(-.25,-.95)
def valve(x,y,z,R,m,rot=(90,0,0),a=0):
    ring(x,y,z,R,R*.11,m,rot=rot)
    for i in range(3):
        q=a+i*math.pi/3;c,s=math.cos(q)*R,math.sin(q)*R
        if rot[0]:tube([(x-c,y,z-s),(x+c,y,z+s)],R*.07,m)
        else:tube([(x-c,y-s,z),(x+c,y+s,z)],R*.07,m)
def flange(x,y,z,r,axis,m,bm_):
    rot={'x':(0,90,0),'y':(90,0,0),'z':None}[axis];cyl(x,y,z if rot else z-.035,r,.07,m,rot=rot,seg=28,bev=.012)
    for i in range(8):
        a=i*math.pi/4;c,s=math.cos(a)*r*.78,math.sin(a)*r*.78
        d={'x':(0,c,s),'y':(c,0,s),'z':(c,s,0)}[axis];o={'x':(-.045,0,0),'y':(0,-.045,0),'z':(0,0,.04)}[axis]
        ball(x+d[0]+o[0],y+d[1]+o[1],z+d[2]+o[2],.018,bm_)
def build(ph=0,day=False):
    a2=2*math.pi*ph
    if day:scene(cam=(0,-5.6,2.3),look=(0,0,1.32),lens=31,sky=('#7ab0e0','#e4eee8',1.1),exposure=.25,seed=3)
    else:scene(cam=(0,-5.6,2.3),look=(0,0,1.32),lens=31,sky=('#1a2650','#46568c',.9),exposure=1.15,seed=3)
    r=random.Random(31)
    wl=mat('#7e7b70','concrete',var=.42,scale=1.1);wl2=mat('#64665a','concrete',var=.5,scale=2.3);fl=mat('#66625a','concrete',var=.5,scale=1.6,rough=.7)
    rust=mat('#7a4a2e','metal',rough=.62,var=.55,scale=7);rust2=mat('#5c382a','metal',rough=.7,var=.5,scale=11);grn=mat('#47655a','metal',rough=.55,var=.55,scale=4);dk=mat('#2e2a28','metal',rough=.5,var=.3);br=mat('#8a6a3a','metal',rough=.4,var=.45,scale=8);wd=mat('#7a5634','wood',var=.45,scale=4)
    wx0,wx1,wz0,wz1=-2.65,-1.05,2.0,3.15
    wall(1.5,-5.5,5.5,0,4.6,wl,holes=[(wx0,wz0,wx1,wz1)]);box(0,-.7,-.1,11,4.4,.1,fl,0)
    box(-3.95,0,0,.3,3.2,4.6,wl2,0);box(3.95,0,0,.3,3.2,4.6,wl2,0)
    # คราบน้ำไหล รอยร้าว สีลอก ฐานผนังชื้น
    box(0,1.485,0,11,.02,.55,mat('#4a5044','concrete',var=.55,scale=3),0)
    for i in range(60):
        x=r.uniform(-3.8,3.8);z=r.uniform(1.2,3.6);h=r.uniform(.15,1.0)
        if wx0-.1<x<wx1+.1:continue
        mesh([(x-r.uniform(.01,.05),1.494-i*.0001,z),(x+r.uniform(.01,.05),1.494-i*.0001,z),(x+r.uniform(-.02,.02),1.494-i*.0001,z-h)],[(0,1,2)],mat(r.choice(['#5c5a4a','#66584a','#54564a']),'concrete',var=.3,scale=5))
    for i in range(12):
        x=r.uniform(-3.7,3.7);z=r.uniform(.7,3.5);p=[(x,1.486,z)]
        if wx0-.3<x<wx1+.3 and z>1.6:continue
        for q in range(6):x+=r.uniform(-.14,.14);z-=r.uniform(.02,.15);p.append((x,1.486,z))
        tube(p,.004,mat('#3a3830','concrete',var=0))
    # หน้าต่างเกล็ดไม้ หักสองสามใบ
    frame(-1.85,1.5,wz0,1.6,1.15,mat('#4c5a50','wood',var=.5,scale=6),.09,2,1,.16)
    lv=mat('#8a9488','wood',var=.45,scale=5)
    for i in range(8):
        z=wz0+.07+i*.14
        for k,x in enumerate((-2.25,-1.45)):
            if (i,k) in((3,0),(4,0),(5,1)):continue
            t=(0,14,0) if (i,k)==(2,0) else (0,-22,0) if (i,k)==(6,1) else None
            box(x,1.56,z-(.05 if t else 0),.76,.11,.018,lv,0,rot=(-34,t[1] if t else 0,0))
    box(-2.3,1.38,.012,.45,.09,.018,lv,0,rot=(0,0,27))
    city(y=18,x0=-12,x1=4,base=-6,hmin=4,hmax=6.5,seed=5,lit=0,color='#5a7a5a' if day else '#141c38')
    leaves(-3.0,4.5,2.1,.9,.7,500,.11,('#3c6a3c','#4e7e44') if day else ('#12261e','#1a3226'),seed=4)
    if not day:
        ball(-3.9,14,6.6,.34,mat('#eef3ff','emit',emit=7))
        lamp(-3.55,4.6,4.9,900,'#9ab8ff',.12,'SPOT',look=(-.9,-.5,.0),spot=36)
        lamp(-1.85,1.9,2.65,35,'#8aa8f4',1.4,'AREA',look=(-1.2,0,1.2))
    else:
        lamp(-3.55,4.6,4.9,2600,'#ffe8c0',.06,'SPOT',look=(-.9,-.5,.0),spot=36)
        lamp(-1.85,1.9,2.65,110,'#fff2d8',1.4,'AREA',look=(-1.2,0,1.2))
    # ปั๊มตัวใหญ่สองตัวบนแท่นคอนกรีต
    def pump(x,y,s,col,seed):
        a0=grp();box(0,0,0,1.55,.8,.22,wl2,.03)
        for dx in(-.62,.62):
            for dy in(-.3,.3):cyl(dx,dy,.22,.045,.06,dk,seg=8)
        cyl(-.38,0,.68,.36,.34,col,rot=(90,0,0),seg=40,bev=.06)
        for q in range(10):a=q*math.pi/5;ball(-.38+math.cos(a)*.29,-.19,.68+math.sin(a)*.29,.026,rust2)
        cyl(-.38,-.2,.68,.14,.07,rust,rot=(90,0,0),seg=28,bev=.015);cyl(-.38,-.25,.68,.05,.07,br,rot=(90,0,0),seg=12)
        box(-.38,0,.22,.3,.28,.16,col,.02)
        cyl(.02,0,.68,.07,.22,br,rot=(0,90,0),seg=16);cyl(.02,0,.68,.11,.06,dk,rot=(0,90,0),seg=16,bev=.01)
        cyl(.4,0,.68,.26,.56,col,rot=(0,90,0),seg=32,bev=.05)
        for q in range(8):cyl(.17+q*.064,0,.68,.29,.016,rust if q%3==0 else col,rot=(0,90,0),seg=32)
        cyl(.71,0,.68,.18,.08,dk,rot=(0,90,0),seg=24,bev=.02);box(.4,0,.22,.4,.3,.22,col,.02);box(.4,-.03,.95,.18,.18,.08,dk,.02)
        tube([(-.38,0,.99),(-.38,0,1.42),(-.38,.12,1.56),(-.38,.55,1.56)],.1,rust)
        flange(-.38,0,1.02,.15,'z',rust2,br);flange(-.38,0,1.36,.14,'z',rust2,br)
        cyl(-.38,-.15,1.2,.025,.12,br,rot=(90,0,0),seg=10);valve(-.38,-.22,1.2,.13,mat('#8a3428','metal',rough=.5,var=.5,scale=9),a=.3+seed)
        cyl(-.12,-.1,1.5,.09,.05,br,rot=(90,0,0),seg=24,bev=.008);cyl(-.12,-.13,1.5,.072,.008,mat('#d8d0b8','wall',var=.2,scale=12),rot=(90,0,0),seg=24);tube([(-.12,-.14,1.5),(-.16,-.14,1.54)],.005,dk);tube([(-.12,-.1,1.42),(-.12,0,1.3),(-.36,0,1.3)],.014,br)
        endgrp(a0,(x,y,0),0,s)
    pump(-2.55,.6,1.05,grn,0);pump(2.55,.72,.95,mat('#6a5a48','metal',rough=.6,var=.6,scale=5),2)
    # แนวท่อใหญ่ตามผนัง
    for z,rr,m in((3.55,.13,rust),(1.62,.075,grn),(.42,.1,rust2)):
        x0,x1=(-4,4) if z>3 else ((-1.55,1.9) if z>1 else (-1.75,1.8))
        cyl((x0+x1)/2,1.32,z,rr,x1-x0,m,rot=(0,90,0),seg=24)
        for k in range(int((x1-x0)/1.25)+1):
            x=x0+.15+k*1.25;flange(x,1.32,z,rr*1.45,'x',rust2,br);box(x+.3,1.42,z-rr*1.15,.05,.16,rr*2.3,dk,.005)
    tube([(3.2,1.32,3.55),(3.2,1.32,2.4),(3.2,1.32,1.2),(3.2,1.1,1.05),(3.2,.8,1.0)],.1,rust)
    tube([(-3.3,1.32,3.55),(-3.3,1.32,1.9),(-3.0,1.25,1.62),(-2.93,.95,1.6)],.1,rust)
    tube([(.35,1.32,3.55),(.35,1.32,1.62)],.065,rust);flange(.35,1.32,2.2,.12,'z',rust2,br);flange(.35,1.32,2.9,.12,'z',rust2,br)
    tube([(-.45,1.32,1.62),(-.45,1.32,.42)],.065,grn);valve(.35,1.16,2.55,.24,mat('#9a3c2a','metal',rough=.5,var=.55,scale=10));valve(-.45,1.17,1.02,.2,br,a=.5);valve(1.75,1.17,1.62,.17,mat('#9a3c2a','metal',rough=.5,var=.5,scale=10),a=.8)
    # ตู้ไฟเก่า ฝาเปิด กับสวิตช์คันโยก
    box(1.3,1.42,1.95,.56,.14,.72,grn,.02);box(1.3,1.345,2.0,.46,.02,.62,dk,0);box(1.73,1.32,1.95,.05,.46,.72,grn,.015,rot=(0,0,28))
    for i in range(3):
        for j in range(2):box(1.17+j*.24,1.33,2.08+i*.17,.1,.04,.1,mat('#c8c0a8','gloss',var=.3),.012);box(1.17+j*.24,1.3,2.14+i*.17,.025,.04,.04,dk,.006)
    for k,c in enumerate(('#22242a','#6a2a22','#22242a')):tube([(1.15+k*.14,1.4,2.67),(1.05+k*.2,1.42,3.1+k*.05),(.9+k*.35,1.4,3.45)],.012,mat(c,'gloss'))
    # โซ่ห้อยกับรอก
    for x,L in((-.55,1.0),(2.05,1.35)):
        for i in range(int(L/.075)):ring(x,.9,3.5-i*.07,.034,.008,dk,rot=(90,0,0) if i%2 else (90,0,90))
        tube([(x,.9,3.5-L),(x+.07,.9,3.42-L),(x+.02,.9,3.34-L),(x-.05,.9,3.4-L)],.018,dk)
    box(0,.9,3.52,8,.12,.16,rust2,.01)
    # โต๊ะไม้กับสตูลสองตัว
    tx,ty=1.15,-.2
    for k in range(5):box(tx-.56+k*.28,ty,.76,.27,.82,.05,mat(r.choice(['#7a5634','#6c4a2c','#855f3a']),'wood',var=.45,scale=4),.008)
    for dx in(-.6,.6):
        for dy in(-.32,.32):box(tx+dx,ty+dy,0,.08,.08,.76,wd,.008)
        box(tx+dx,ty,.3,.05,.64,.06,wd,.006)
    box(tx,ty+.32,.66,1.2,.04,.09,wd,.006);box(tx,ty-.32,.66,1.2,.04,.09,wd,.006)
    for x,y,h in((.25,-.55,.46),(2.1,-.4,.46)):
        cyl(x,y,h-.05,.2,.06,wd,seg=28,bev=.012)
        for i in range(4):a=i*1.571+.6;tube([(x+math.cos(a)*.11,y+math.sin(a)*.11,h-.05),(x+math.cos(a)*.21,y+math.sin(a)*.21,0)],.024,wd)
        ring(x,y,.16,.17,.012,dk,rot=(0,0,0))
    # บนโต๊ะ: ตะเกียงเก่า กระป๋อง ถ้วยเคลือบ รอยเทียน
    cyl(1.55,-.05,.81,.09,.05,dk,seg=20);cyl(1.55,-.05,.86,.055,.14,mat('#b8c8c0','glass'),seg=16);cyl(1.55,-.05,1.0,.07,.04,dk,r2=.03,seg=16);ring(1.55,-.05,1.06,.06,.006,dk)
    mug(.72,-.35,.81,'#c8c4b8',.05);cyl(.95,.05,.81,.06,.1,rust,seg=18,bev=.008)
    for x,y in((1.25,-.3),(1.33,-.22)):cyl(x,y,.81,.025,.035,mat('#e0d4b4','gloss',rough=.5),seg=12);cyl(x,y,.81,.045,.006,mat('#d8cca8','gloss',rough=.5),seg=14)
    # ของรก: ถังน้ำมันสนิม ลังไม้ เศษอิฐ ท่อนท่อ ถังพลาสติก กระสอบ
    for x,y,c in((3.55,-.35,rust),(-3.55,.0,mat('#355a70','metal',rough=.55,var=.55,scale=5))):
        cyl(x,y,0,.3,.82,c,seg=36,bev=.02)
        for z in(.04,.28,.55,.79):ring(x,y,z,.303,.016,c,rot=(0,0,0))
        cyl(x,y,.82,.26,.01,rust2,seg=32)
    for x,y,z,a in((-3.2,-.75,0,14),(-3.15,-.72,.4,-8),(3.15,-.95,0,-18)):
        box(x,y,z+.02,.56,.46,.36,mat('#7a5a38','wood',var=.45,scale=6),.008,rot=(0,0,a))
        for q in(.07,.3):box(x,y-.0,z+q,.6,.49,.04,wd,.004,rot=(0,0,a))
    brick=mat('#8a4a38','concrete',var=.45,scale=7)
    for i in range(16):
        x=r.choice((r.uniform(-2.3,-1.4),r.uniform(2.0,3.0)));y=r.uniform(-1.25,-.55);box(x,y,0,r.uniform(.08,.2),.09,.06,brick,.008,rot=(0,r.uniform(-8,8),r.uniform(0,180)))
    for i in range(240):
        x=r.uniform(-3.7,3.7);y=r.uniform(-1.7,1.4);rock(x,y,.006,r.uniform(.008,.028),r.choice((wl2,wl,brick)),i)
    for x,y,a in((-1.3,-1.25,15),(2.45,-1.35,-25)):cyl(x,y,.06,.055,.7,rust2,rot=(0,90,a),seg=16);flange(x+.34*math.cos(math.radians(a)),y+.34*math.sin(math.radians(a)),.09,.09,'x',rust,br)
    for i in range(70):# ใบไม้แห้งปลิวเข้ามาใต้หน้าต่าง
        x=r.gauss(-1.9,.55);y=r.gauss(.8,.4);a=r.uniform(0,6.28);s=r.uniform(.03,.06);z=.008+r.uniform(0,.02)
        mesh([(x+math.cos(a)*s,y+math.sin(a)*s,z),(x-math.sin(a)*s*.45,y+math.cos(a)*s*.45,z+.012),(x-math.cos(a)*s,y-math.sin(a)*s,z),(x+math.sin(a)*s*.45,y-math.cos(a)*s*.45,z+.004)],[(0,1,2,3)],mat(r.choice(['#8a6a2a','#a8782e','#6a5024']),'fabric',var=0))
    # เถาวัลย์เลื้อยจากหน้าต่าง
    vn=mat('#3a4a2a','wood',var=.3)
    for k,(x,z) in enumerate(((-2.62,3.1),(-1.1,3.15),(-2.7,2.9))):
        p=[(x,1.45,z)]
        for q in range(9):x+=r.uniform(-.14,.1)*(1 if k!=1 else -1);z-=r.uniform(.04,.22);p.append((x,1.46,z))
        tube(p,.008,vn)
        for q in p[1:]:leaves(q[0],q[1]-.03,q[2],.08,.08,14,.045,('#3c5a2c','#4e6c34'),seed=k*9+int(q[2]*50))
    # แอ่งน้ำบนพื้น วงกระเพื่อมจากน้ำหยด
    wm=water_mat('#1a1c20',.02,.012,3.0,0,(1,1,1))
    def blob(cx_,cy_,rx,ry,seed,z=.004):
        vs=[(cx_,cy_,z)]+[(cx_+math.cos(i/40*6.283)*rx*(1+.3*fbm(math.cos(i/40*6.283),math.sin(i/40*6.283),1.2,seed)),cy_+math.sin(i/40*6.283)*ry*(1+.3*fbm(math.cos(i/40*6.283),math.sin(i/40*6.283),1.2,seed+1)),z) for i in range(40)]
        mesh(vs,[(0,i+1,(i+1)%40+1) for i in range(40)],wm)
    blob(PUD[0],PUD[1],.85,.5,3);blob(-.95,-.7,.28,.16,9,.0045);blob(.55,-1.45,.2,.13,11)
    rip=mat('#5a6478','gloss',rough=.15,var=0)
    for k in range(3):
        q=(ph+k/3)%1
        if q>.04:ring(PUD[0]+.05,PUD[1],.0042,.04+q*.42,.004*(1-q)+.0008,rip,rot=(0,0,0))
    if ph<.6:ball(PUD[0]+.05,PUD[1],1.55*(1-(ph/.6)**2)+.03,.016,mat('#cfe4ff','emit',emit=1.6),(1,1,1.8))
    ball(PUD[0]+.05,1.32 if False else PUD[1],1.62,.011,mat('#cfe4ff','glass'))
    tube([(PUD[0]+.05,1.2,3.55),(PUD[0]+.05,.2,3.3),(PUD[0]+.05,PUD[1],3.0),(PUD[0]+.05,PUD[1],1.68)],.038,rust);flange(PUD[0]+.05,PUD[1],1.7,.06,'z',rust2,br)
    # หลอดไฟเปลือยแกว่งช้า ๆ
    sw=.085*math.sin(a2)
    if day:
        hanging(BULB[0],BULB[1],BULB[2],BULB[3],0,'#c8c0a8',sw,None,.05,.05)
        lamp(1.5,-3.0,3.2,90,'#e8f0ff',3,'AREA',look=(0,.5,.6));lamp(3.3,-.8,3.4,35,'#fff0d8',1.5,'AREA',look=(1.5,.8,1))
    else:
        hanging(BULB[0],BULB[1],BULB[2],BULB[3],62,'#ffb45e',sw,None,.055,30)
        lamp(1.0,-3.6,2.8,28,'#5a70c0',2.5,'AREA',look=(0,.5,.8));lamp(-3.0,-1.5,2.8,14,'#5a78c8',1.2,'AREA',look=(-2.4,.8,.6))
if __name__=='__main__':
    run2('u_pump',build,(150,24,330,336),[('bulb',(.85,-.15,2.08)),('pud',(-.2,-.95,.0)),('window',(-1.85,1.5,2.55)),('drip',(-.2,-.95,1.62))],thr=8,feather=8)
