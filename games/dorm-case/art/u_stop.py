# ป้ายรถรางสระบัว: ศาลาไม้หลังคาโค้ง ป้ายไฟฉายหน้าเพจ รางเลียบสระบัว พระจันทร์ในน้ำ กระถางไม้ประดับ หิ่งห้อย
from u_s15lib import *
CAM=(-.6,-7.0,2.75);LOOK=(.35,2,1.42)
def build(ph=0,day=False):
    a2=math.tau*ph
    if day:scene(cam=CAM,look=LOOK,lens=29,sky=DAY,exposure=-.15,seed=61)
    else:scene(cam=CAM,look=LOOK,lens=29,sky=NIGHT,exposure=1.0,seed=61)
    r=random.Random(5);wd=mat('#7a4c2e','wood',rough=.4,var=.35);wd2=mat('#54331f','wood',rough=.45,var=.35);st=mat('#2a3a40','metal',rough=.4,var=.2);pv=mat('#6a6c70','concrete',rough=.32,var=.35,scale=2)
    # ถนนรางฝังปูน ชานชาลา
    box(0,-3.4,-.12,26,5.0,.12,mat('#4a4e56','concrete',rough=.22,var=.4,scale=1.6),0)
    rm=mat('#aab4bc','metal',rough=.18,var=.15)
    for y in(-2.95,-1.75):box(0,y-.05,-.005,26,.05,.012,mat('#1a1c20','metal'),0);box(0,y,-.005,26,.07,.022,rm,.004)
    box(0,.35,0,26,2.5,.28,pv,.02);box(0,-.86,.255,26,.16,.035,mat('#e8b83a','gloss',rough=.5,var=.25),.004)
    for i in range(60):cyl(-7.4+i*.25,-.62,.28,.035,.012,mat('#d8a830','gloss',rough=.5,var=.2),seg=10)
    for i in range(27):box(-7+i*.55,.35,.279,.008,2.3,.004,mat('#3e4146','concrete',var=0),0)
    for y in(-.2,.45,1.1):box(0,y,.279,26,.008,.004,mat('#3e4146','concrete',var=0),0)
    # สระบัว
    wt=water_mat('#071224' if not day else '#2c5a62',.025,.05,1.4,ph);box(0,14,-.42,60,25,.04,wt,0);box(0,1.62,-.4,26,.14,.72,mat('#5a5650','concrete',var=.35),.02)
    for i in range(70):
        x=r.uniform(-9,9);y=2.2+abs(r.gauss(0,3.2));R=r.uniform(.16,.42)*(1 if y<6 else 1.3);b=.012*math.sin(a2+i);n=26;a0=r.uniform(0,6);vs=[(x,y,-.36+b)]+[(x+math.cos(a0+q*6.0/n)*R*(1+.05*math.sin(q*3)),y+math.sin(a0+q*6.0/n)*R,-.355+b+.012*math.sin(q*2+i)) for q in range(n+1)]
        mesh(vs,[(0,q+1,q+2) for q in range(n)],mat(r.choice(['#2f6a46','#3c7a4c','#275a3e']) if not day else r.choice(['#4c9a58','#5aa85e','#3f8a50']),'gloss',rough=.35,var=.2))
    for i in range(15):
        x=r.choice((-1,1))*r.uniform(1.4,6.8);y=r.uniform(2.3,5.5);h=r.uniform(.25,.62);sx=.03*math.sin(a2+i);tube([(x,y,-.4),(x+sx*.5,y,h*.5-.2),(x+sx,y,h-.36)],.012,mat('#3a6a44','fabric',var=0));pk=mat(r.choice(['#e88aa8','#f0a8bc','#f6dce0']),'fabric',var=.08)
        for lay,(k,t,l) in enumerate(((8,55,.14),(7,32,.15),(5,14,.13))):
            for q in range(k):
                a=q*math.tau/k+lay*.4;e=math.radians(t);d=(math.cos(a)*math.sin(e),math.sin(a)*math.sin(e),math.cos(e));o=Vector((x+sx,y,h-.36));D=Vector(d);S=Vector((-math.sin(a),math.cos(a),0));mesh([o,o+D*l*.55+S*.042,o+D*l,o+D*l*.55-S*.042],[(0,1,2,3)],pk)
        ball(x+sx,y,h-.33,.03,mat('#f0c84a','fabric',var=0))
    # ฝั่งตรงข้าม: ต้นไม้ ตึกไกลมีไฟ
    cp=('#3c7048','#548a50','#2f5c3c') if day else ('#1e4048','#2a5458','#183640')
    B=[bush(1.6,1.2,900,.2,i,cp,8,trunk=1.0) for i in range(3)]
    for i in range(26):inst(B[i%3],-16+i*1.3+r.uniform(-.4,.4),17+r.uniform(0,3),-.4,r.uniform(.8,1.5),r.uniform(0,6))
    city(34,-30,30,-1,2.2,5.2,4,.0 if day else .3,'#8aa0b4' if day else '#24345c','#ffc878')
    if not day:
        stars(60,60,9,30,36,8);ball(-6.2,50,17.5,1.7,mat('#fff2cc','emit',emit=3.2));ball(-5.5,49,17.9,1.52,mat('#101a3c','emit',emit=.8))
    # ศาลาป้ายรอรถ: เสาไม้ หลังคาโค้ง ม้านั่ง
    X=1.35
    for x in(X-1.75,X+1.75):
        for y in(.35,1.3):box(x,y,.28,.13,.13,2.35,wd,.015)
    vs=[];n=22
    for i in range(n+1):
        t=i/n;x=X-2.2+4.4*t;z=2.62+.42*math.sin(math.pi*t);vs+=[(x,-.35,z),(x,1.65,z),(x,1.65,z+.07),(x,-.35,z+.07)]
    fs=[]
    for i in range(n):
        for k in range(4):a=i*4;fs.append((a+k,a+(k+1)%4,a+4+(k+1)%4,a+4+k))
    mesh(vs,fs+[(0,1,2,3),(n*4+3,n*4+2,n*4+1,n*4)],mat('#2f6470','metal',rough=.35,var=.25),False)
    for i in range(12):t=(i+.5)/12;x=X-2.2+4.4*t;tube([(x,-.36,2.60+.42*math.sin(math.pi*t)),(x,1.62,2.60+.42*math.sin(math.pi*t))],.022,wd2)
    box(X,.4,2.56,3.6,.1,.12,wd,.015);box(X,1.3,2.56,3.6,.1,.12,wd,.015)
    for i in range(4):box(X-.55,.92+i*.11,.72,2.1,.09,.045,wd,.012)
    for i in range(3):box(X-.55,1.32,.88+i*.14,2.1,.04,.10,wd,.012)
    for x in(X-1.45,X+.35):box(x,1.05,.28,.07,.42,.44,st,.01);box(x,1.33,.6,.07,.05,.7,st,.008)
    for i in range(7):q=X-1.4+i*.47;tube([(q,1.40,.4),(q,1.40,2.5)],.012,st)
    # ป้ายไฟหน้าเพจ ยืนข้างศาลา
    sx,sy=-1.95,.55;box(sx,sy,.28,.5,.24,.12,st,.02);box(sx,sy,.38,1.16,.16,1.98,mat('#1a2228','metal',rough=.35),.04);feed(sx,sy-.09,.52,1.0,1.70,ph,2.9 if not day else 1.5,ph,3);box(sx,sy-.09,2.24,1.0,.02,.05,mat(MOON,'emit',emit=2.5),0)
    if not day:lamp(sx,sy-.3,1.4,36,'#bcd4ff',(.9,1.5),'AREA',look=(sx+.1,-4,.4))
    # เสาป้ายหยุดรถรูปพระจันทร์
    px_=3.75;cyl(px_,-.1,.28,.05,2.5,st,seg=16);cyl(px_,-.15,2.85,.36,.06,mat(NAVY,'gloss',rough=.3),rot=(90,0,0),seg=40,bev=.01);ring(px_,-.19,2.85,.34,.018,mat(MOON,'gloss'));crescent(px_-.03,-.19,2.85,.22,mat(MOON,'emit',emit=1.6 if not day else .6));box(px_,-.12,1.55,.42,.03,.72,mat('#e8e2d2','wall',var=.08),.01)
    for i in range(6):box(px_-.02,-.14,1.65+i*.09,.3-(i%3)*.05,.004,.022,mat('#3a4a66','wall',var=0),0)
    ball(px_-.16,-.142,2.16,.02,mat('#d85a40','gloss'),(1,.2,1))
    # โคมในศาลา
    sw=.05*math.sin(a2);bx=X+.95;L=(bx,.35,2.2)
    if day:hanging(bx,.35,2.62,.34,2,swing=sw,shade='#c8553d',r=.05,glow=2)
    else:hanging(bx,.35,2.62,.34,75,swing=sw,shade='#c8553d',r=.05,glow=40);hanging(X-1.1,.35,2.62,.34,42,swing=-sw,shade='#c8553d',r=.05,glow=30)
    # กระถางบัวกับไม้ประดับโคนเสาป้าย ไฟสนามดวงเล็ก (ไม่มีของไว้อาลัย เพราะฉากนี้ใช้ตั้งแต่คืนแรก)
    for i,(x,y,k) in enumerate(((2.78,-.28,1.15),(3.28,-.40,.95),(4.25,-.34,1.25),(4.72,-.45,.9))):plant(x,y,.28,k,i+3,['#a8562f','#4a7a8a','#a8562f','#c8a04a'][i])
    for i in range(14):x=2.78+(i%4)*.02+[0,.5,1.47,1.94][i%4]+r.uniform(-.16,.16);ball(x,-.36+r.uniform(-.12,.08),.82+r.uniform(-.1,.2),.028,mat(['#f0a8bc','#f6dce0','#f0c84a'][i%3],'fabric',var=.05),(1,1,.8))
    for i,x in enumerate((2.52,3.80,5.0)):
        f=.8+.2*math.sin(a2*2+i*2);cyl(x,-.60,.28,.035,.16,st,seg=14);ball(x,-.60,.47,.042,mat('#ffc878','emit',emit=(.8 if day else 16)*f))
        if not day:lamp(x,-.68,.50,3.2*f,'#ffb860',.12)
    # จักรยานพิง เสาไฟ ถังขยะ
    bicycle(-4.35,.95,'#c04a3a',1,.28);post(-3.35,1.2,3.5,150,1,-.7 if False else .55,m=st,day=day)
    cyl(5.35,.6,.28,.2,.62,mat('#4a7a5a','gloss',rough=.4,var=.3),seg=24,bev=.02);ring(5.35,.6,.9,.2,.02,st,rot=(0,0,0))
    # แอ่งน้ำบนถนน
    w2=water_mat('#0a1428' if not day else '#6a8898',.02,.04,3,ph)
    for k,(x,y,rx,ry_) in enumerate(((-1.6,-4.0,1.5,.4),(2.2,-3.6,1.3,.32),(.4,-2.35,1.1,.2),(4.6,-4.4,1.1,.3))):mesh([(x,y,.004)]+[(x+math.cos(i*math.tau/36)*rx*(1+.35*fbm(math.cos(i*math.tau/36),math.sin(i*math.tau/36),1.4,k)),y+math.sin(i*math.tau/36)*ry_*(1+.3*fbm(math.cos(i*math.tau/36),math.sin(i*math.tau/36),1.4,k+5)),.004) for i in range(36)],[(0,i+1,(i+1)%36+1) for i in range(36)],w2)
    # กิ่งไม้บังมุมบน หิ่งห้อย
    for i in range(6):leaves(-5.2+i*.62,-.6+.2*(i%2),3.55+.25*(i%3),.62,.42,330,.085,('#4c8a4c','#5f9c58','#3a7040') if day else ('#1c3a34','#24463c','#142c2c'),i+20,.05*math.sin(a2+i))
    if not day:
        for i in range(16):q=a2+i*1.7;ball(r.uniform(-6,6)+.16*math.cos(q),r.uniform(2,6)+.1*math.sin(q),r.uniform(.05,1.3)+.12*math.sin(q*2),.016,mat('#e8ff8a','emit',emit=max(.2,9*math.sin(q))))
        lamp(-6,-6,6,130,'#7088e0',4,'AREA',look=(0,0,.5));lamp(4,-6,4,70,'#8aa0f0',3,'AREA',look=(2,1,1));lamp(-5,9,8,900,'#a8bcf4',4,'AREA',look=(0,6,-.4));lamp(8,12,7,700,'#90a8f0',5,'AREA',look=(2,16,0))
    else:lamp(6,-6,10,900,'#fff0d8',2.5,'AREA',look=(0,1,0))
LAMPS=[('led',(-1.95,.46,1.4)),('lampr',(2.3,.35,2.2)),('lampl',(.25,.35,2.2)),('moon',(-6,50,17.6)),('sign',(3.75,-.2,2.85)),('gl1',(2.52,-.6,.47)),('gl2',(3.8,-.6,.47)),('post',(-2.8,1.2,3.4)),('pond',(-.5,4,-.35))]
if __name__=='__main__':run2('u_stop',build,(40,0,590,380),LAMPS,thr=7,feather=8)
