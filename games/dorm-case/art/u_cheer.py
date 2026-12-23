# ห้องเชียร์ชมรม: กลองซ้อน ธงม้วน ตู้ล็อกเกอร์ กระดานขาว เสื่อ เชือกบนตะขอ หน้าต่างสูง หลอดไฟ พัดลม
from blib import *
def drum(x,y,z,r,h,col,head='#e8ddc0',seed=0):
    sh=mat(col,'gloss',rough=.28,var=.2,scale=2);ch=mat('#c8ccd2','metal',rough=.25,var=.15)
    cyl(x,y,z,r,h,sh,seg=48)
    for zz in(z+.025,z+h-.025):ring(x,y,zz,r*1.015,.024,ch,rot=(0,0,0))
    cyl(x,y,z+h-.002,r*.95,.012,mat(head,'wall',var=.18,scale=4),seg=48);cyl(x,y,z-.008,r*.95,.01,mat(head,'wall',var=.2),seg=48)
    for i in range(10):
        a=i*math.pi/5+seed*.3;c,s=math.cos(a),math.sin(a);tube([(x+c*r*1.04,y+s*r*1.04,z+.04),(x+c*r*1.04,y+s*r*1.04,z+h-.04)],.008,ch)
        box(x+c*r*1.02,y+s*r*1.02,z+h*.42,.035,.035,h*.16,ch,.006,rot=(0,0,math.degrees(a)))
def fan(x,y,ph):
    iron=mat('#c8ccd0','metal',rough=.35,var=.2);body=mat('#5a7a92','gloss',rough=.4,var=.2);dk=mat('#2a2e34','gloss')
    cyl(x,y,0,.24,.05,dk,seg=32,bev=.012);cyl(x,y,.05,.028,1.0,iron,seg=14);cyl(x,y,.5,.045,.1,dk,seg=14)
    zc=1.26;box(x,y+.02,1.02,.1,.1,.2,body,.03);cyl(x,y+.06,zc,.1,.2,body,rot=(90,0,0),seg=24,bev=.04)
    bl=mat('#9ac0d8','gloss',rough=.25,var=.1)
    for k in range(3):
        a=ph*2*math.pi/3+k*2.0944;vs=[(x,y-.08,zc)]
        for i in range(9):
            t=a+(i/8-.5)*1.15;rr=.25*(1-.18*abs(i/8-.5)*2);vs.append((x+math.cos(t)*rr,y-.085-.022*(i/8-.5),zc+math.sin(t)*rr))
        mesh(vs,[(0,i,i+1) for i in range(1,9)],bl)
    cyl(x,y-.11,zc,.05,.05,body,rot=(90,0,0),seg=20,bev=.015)
    for dy,R in((-.15,.3),(-.02,.3),(-.17,.2),(-.18,.09)):ring(x,y+dy,zc,R,.005,iron)
    for i in range(28):
        a=i*math.pi/14;c,s=math.cos(a),math.sin(a);tube([(x+c*.05,y-.19,zc+s*.05),(x+c*.2,y-.175,zc+s*.2),(x+c*.3,y-.15,zc+s*.3),(x+c*.31,y-.02,zc+s*.31)],.0028,iron)
def build(ph=0,day=False):
    a2=2*math.pi*ph
    if day:scene(cam=(0,-5.7,2.25),look=(0,0,1.45),lens=31,sky=('#5b9ada','#d4e8f0',1.0),exposure=-.05,seed=5)
    else:scene(cam=(0,-5.7,2.25),look=(0,0,1.45),lens=31,sky=('#141f46','#3a467a',.9),exposure=.2,seed=5)
    r=random.Random(41)
    wl=mat('#c9b48e','wall',var=.18,scale=1.2);dado=mat('#8a3f3a','wall',var=.25,scale=2);trim=mat('#5a3a2a','wood',var=.3)
    wins=[(-3.0,2.55,-1.7,3.22),(-1.45,2.55,-.15,3.22),(.15,2.55,1.45,3.22)]
    wall(1.5,-5.5,5.5,0,4.4,wl,holes=wins)
    box(0,1.49,0,11,.02,.82,dado,0);box(0,1.47,.82,11,.04,.05,trim,.004);box(0,1.46,0,11,.05,.09,trim,.004)
    box(-3.9,0,0,.3,3.4,4.4,wl,0);box(3.9,0,0,.3,3.4,4.4,wl,0)
    for x0,z0,x1,z1 in wins:frame((x0+x1)/2,1.5,z0,x1-x0,z1-z0,mat('#e0d8c4','gloss',rough=.5,var=.2),.07,3,1,.14);box((x0+x1)/2,1.4,z0-.11,x1-x0+.24,.2,.04,trim,.008)
    for x in(-2.6,-.9,.8):
        for q in range(3):tube([(x+q*.3,1.56,2.55),(x+q*.3,1.56,3.22)],.008,mat('#3a3a40','metal'))
    for i in range(9):leaves(-3.0+i*.55+(i%3)*.1,4.4,2.45+(i%4)*.09,.42,.36,260,.09,('#3c6a3c','#4e7e44') if day else ('#0e1c18','#16281e'),seed=i)
    if not day:stars(50,40,6,22,20,seed=12)
    planks(-5.5,5.5,-2.6,1.5,('#8a6038','#7a5430','#96693e'),w=.16,rough=.3)
    # เสื่อยางต่อกัน
    for i in range(6):
        for j in range(4):
            x=-1.85+i*.62;y=-1.55+j*.62
            box(x,y,.0,.605,.605,.028,mat('#2f5080' if (i+j)%2 else '#a03c36','fabric',rough=.8,var=.22,scale=7),.008,rot=(0,0,r.uniform(-.7,.7)))
    # กลองซ้อนฝั่งซ้าย
    drum(-3.05,.85,0,.5,.62,'#a82e28',seed=1);drum(-3.07,.86,.625,.37,.46,'#d8a830',seed=2);drum(-3.04,.84,1.09,.27,.34,'#2c5a8a',seed=3)
    drum(-2.12,.55,0,.34,.72,'#2c5a8a',seed=4);drum(-2.12,.55,.725,.25,.3,'#a82e28',seed=5)
    drum(-3.0,-.35,0,.3,.34,'#d8a830',seed=6)
    for x,y in((-1.95,.4),(-2.2,.5)):tube([(x,y,1.05),(x+.33,y-.14,1.05)],.012,mat('#c8a060','wood'));ball(x+.34,y-.145,1.05,.028,mat('#e8e0d0','fabric'))
    # กลองใบใหญ่ตะแคงบนขาตั้ง
    sh=mat('#8a2a26','gloss',rough=.25,var=.25,scale=3);ch=mat('#c8ccd2','metal',rough=.3)
    bx,by=-1.05,.95;cyl(bx,by,.68,.46,.42,sh,rot=(90,0,0),seg=48)
    for dy in(-.2,.2):ring(bx,by+dy,.68,.465,.028,ch)
    cyl(bx,by-.21,.68,.435,.012,mat('#ece2c8','wall',var=.2,scale=3),rot=(90,0,0),seg=48)
    for i in range(12):a=i*math.pi/6;tube([(bx+math.cos(a)*.475,by-.2,.68+math.sin(a)*.475),(bx+math.cos(a)*.475,by+.2,.68+math.sin(a)*.475)],.007,ch)
    for s in(-1,1):tube([(bx+s*.3,by-.08,0),(bx-s*.18,by-.08,.42)],.02,trim);tube([(bx+s*.3,by+.2,0),(bx-s*.18,by+.2,.42)],.02,trim)
    # กระดานขาว มีแค่รอยลบจาง ๆ
    def wb(d,w,h):
        d.rectangle((0,0,w,h),fill='#e9ece8');q=random.Random(7)
        for i in range(60):
            x=q.uniform(20,w-90);y=q.uniform(15,h-30);c=q.choice(['#dde1df','#d6dcdc','#e1ded9','#d9dfe0'])
            d.line([(x+k*9,y+q.uniform(-7,7)) for k in range(q.randint(3,8))],fill=c,width=q.randint(3,8))
        for a,b,c,e in((80,60,190,120),(250,150,330,200)):d.arc((a,b,c,e),20,300,fill='#cdd4d6',width=4)
    art('wb',460,240,wb,.62,1.46,1.64,1.8,.94,rough=.25,emit=.02)
    al=mat('#aab0b8','metal',rough=.35)
    for z in(1.14,2.11):box(.62,1.45,z,1.9,.05,.04,al,.006)
    for x in(-.3,1.54):box(x,1.45,1.14,.04,.05,1.0,al,.006)
    box(.62,1.4,1.1,1.5,.09,.025,al,.006);box(.2,1.39,1.125,.16,.06,.05,mat('#3a4a6a','fabric'),.012)
    for i,c in enumerate(('#2a4a9a','#b83a2e','#22242a')):cyl(.65+i*.17,1.39,1.14,.014,.13,mat(c,'gloss'),rot=(0,90,0),seg=10)
    # นาฬิกา
    clock(-1.58,1.47,2.25,.17,19,10)
    # ตู้ล็อกเกอร์เหล็กฝั่งขวา สองแถว
    fr=mat('#46545c','metal',rough=.45,var=.3)
    x0=1.82;cw=.36
    for i in range(6):
        cx=x0+cw*(i+.5);dm=mat(['#5c7f8a','#557782','#648792'][i%3],'metal',rough=.4,var=.3,scale=4)
        for j,(z,h) in enumerate(((.1,1.0),(1.11,1.0))):
            box(cx,1.3,z,cw,.36,h,fr,0);op=(i,j)==(3,1)
            if op:
                box(cx,1.112,z+.03,cw-.05,.01,h-.06,mat('#161c20','wall'),0);box(cx,1.12,z+.5,cw-.06,.05,.02,fr,0);cloth(cx,1.1,z+.92,.22,.45,mat('#c8a840','fabric',var=.2,scale=9),0,.015,2,3)
                box(cx+cw/2+.02,.95,z+.03,.02,.33,h-.06,dm,.008,rot=(0,0,-14))
            else:
                box(cx,1.105,z+.02,cw-.035,.03,h-.045,dm,.012)
                for k in range(5):box(cx,1.087,z+h-.14-k*.035,cw*.55,.005,.013,fr,0)
                box(cx+cw*.27,1.082,z+h*.45,.028,.022,.09,al,.008)
                if (i*3+j)%5==1:box(cx-.04,1.086,z+.5,.12,.005,.09,mat('#e8d070','wall',var=.2),0,rot=(0,r.uniform(-8,8),0))
        for k in(-.11,.11):box(cx+k,1.3,0,.04,.3,.1,fr,.005)
    box(x0+cw*3,1.3,2.11,cw*6+.06,.4,.05,fr,.008)
    for x,z,w,h,c in((2.1,2.16,.34,.24,'#8a6444'),(2.55,2.16,.4,.18,'#a83a30'),(3.45,2.16,.3,.3,'#8a6444')):box(x,1.3,z,w,.3,h,mat(c,'wall',var=.3,scale=8),.02)
    ball(3.0,1.27,2.3,.14,mat('#e8e4da','fabric',var=.3,scale=9),(1,1,1));
    for k in range(26):a=k*2.4;leaves(3.0+math.cos(a)*.1,1.25+math.sin(a)*.06,2.3+math.sin(k*1.7)*.09,.07,.06,10,.05,('#e0b83a','#c84a3a'),seed=k)
    # ธงม้วนพิงมุม ผืนธงแขวน และผ้าพับซ้อน
    gold=mat('#d8b860','metal',rough=.3)
    for i,(x,c) in enumerate(((1.42,'#a82e28'),(1.55,'#d8a830'),(1.68,'#2c5a8a'))):
        p0=(x-.12,.95+i*.06,0);p1=(x+.04,1.42,2.3+i*.09)
        tube([p0,p1],.018,mat('#c8b48a','wood'));ball(p1[0],p1[1],p1[2]+.03,.035,gold)
        q=lambda u:tuple(p0[k]+(p1[k]-p0[k])*u for k in range(3))
        tube([q(.35),q(.62),q(.9)],.055,mat(c,'fabric',var=.25,scale=8));tube([q(.6),q(.72)],.064,mat(c,'fabric',var=.3))
    tube([(-.2,1.38,2.42),(1.4,1.38,2.42)],.016,trim) if False else None
    tube([(-3.72,.0,2.45),(-3.72,1.2,2.45)],.018,trim)
    # ผืนธงหน้าต่างซ้าย ชายปลิว
    V=[];F=[];NX,NY=16,20;bw,bh=.72,1.4;bx0=-2.62
    for j in range(NY+1):
        for i in range(NX+1):
            u=i/NX;v=j/NY;V.append((bx0+u*bw+.03*v*v*math.sin(a2+v*3),1.36-.035*math.sin(u*9)*v-.12*v*u*(.5+.5*math.sin(a2+v*2+u)),2.4-v*bh-(.14*(1-abs(u*2-1)) if j==NY else 0)*-1))
    for j in range(NY):
        for i in range(NX):q=j*(NX+1)+i;F.append((q,q+1,q+NX+2,q+NX+1))
    mesh(V,F,[mat('#a82e28','fabric',var=.18,scale=6),mat('#e0b840','fabric',var=.15,scale=6)],True,[1 if abs((i+.5)/NX-.5)/.36+abs((j+.5)/NY-.45)/.22<1 or j in(2,16,17) else 0 for j in range(NY) for i in range(NX)])
    tube([(bx0-.05,1.37,2.41),(bx0+bw+.05,1.37,2.41)],.022,gold)
    for x,y,n in((.95,1.05,5),(1.3,.55,3)):
        z=.0
        for i in range(n):box(x+r.uniform(-.03,.03),y+r.uniform(-.03,.03),z,.55-i*.02,.36,.075,mat(['#a82e28','#e0b840','#2c5a8a','#e8e4da'][(i+n)%4],'fabric',var=.2,scale=7),.03,rot=(0,0,r.uniform(-9,9)));z+=.076
    # เชือกขดบนตะขอ ผนังซ้ายของกระดาน
    rp=mat('#c8a870','fabric',var=.4,scale=25)
    hx_,hz=-.55,2.0;box(hx_,1.45,hz,.14,.04,.14,trim,.01);tube([(hx_,1.44,hz+.07),(hx_,1.3,hz+.04),(hx_,1.27,hz+.12)],.022,mat('#3a3a40','metal'))
    for k in range(13):
        R1=r.uniform(.14,.23);R2=r.uniform(.3,.48);ox=r.uniform(-.06,.06);y=1.36+r.uniform(-.05,.05)
        tube([(hx_+ox*math.sin(a)+math.sin(a)*R1*(.3+.7*(1-math.cos(a))/2),y+.02*math.sin(3*a+k),hz+.06-R2*(1-math.cos(a))) for a in[i*.2618 for i in range(25)]],.012,rp)
    tube([(hx_+.04,1.34,hz-.6),(hx_+.1,1.3,hz-1.1),(hx_+.02,1.25,hz-1.55),(hx_-.15,1.1,.06),(hx_+.1,.95,.05),(hx_+.35,1.05,.05)],.013,rp)
    for k in range(8):ring(hx_+r.uniform(-.1,.1),1.33,hz-.3-k*.02,.05,.011,rp,rot=(90+r.uniform(-30,30),r.uniform(-30,30),0))
    # พัดลมตั้งพื้น
    fan(1.95,-.25,ph)
    # ม้านั่งยาว ขวดน้ำ กระเป๋าผ้า พู่เชียร์ โทรโข่ง
    bn=mat('#7a5232','wood',var=.35,scale=4)
    box(2.9,.35,.4,1.5,.4,.06,bn,.012)
    for x in(2.3,3.5):box(x,.35,0,.07,.34,.4,mat('#3c444c','metal'),.008)
    for i,x in enumerate((2.4,2.56,2.66)):cyl(x,.3+.05*i,.46,.042,.22,mat(['#9ad0e8','#e8a0a0','#a8e0b0'][i],'glass'),seg=14);cyl(x,.3+.05*i,.68,.022,.03,mat('#2a4a9a','gloss'),seg=10)
    box(3.32,.35,.46,.42,.3,.24,mat('#2e3a4a','fabric',var=.3,scale=10),.09);ring(3.32,.35,.72,.11,.014,mat('#20262e','fabric'))
    cyl(2.95,.35,.56,.1,.3,mat('#e8e4da','gloss',rough=.35,var=.2),rot=(0,90,20),r2=.035,seg=24);box(2.93,.35,.46,.05,.05,.07,mat('#b83a2e','gloss'),.01)
    def pom(x,y,c1,c2,s):
        ms=(c1,c2)
        leaves(x,y,.14,.17,.12,420,.055,ms,seed=s);cyl(x,y,.0,.03,.08,mat('#e8e4da','gloss'))
    pom(.9,-.9,'#e8b830','#f0d868',3);pom(1.2,-.68,'#c83a30','#e86a50',4);pom(2.75,-.6,'#e8b830','#f0d868',5)
    for i,(x,y) in enumerate(((-2.45,-.95),(-2.2,-1.1))):box(x,y,0,.12,.28,.05,mat('#c8c4b8','fabric',var=.3),.02,rot=(0,0,20+i*25)) if False else None
    for k,c in enumerate(('#a82e28','#e0b840','#2c5a8a')):cyl(-2.55+k*.16,-.85-k*.1,.05,.05,.7,mat(c,'fabric',var=.2,scale=10),rot=(0,90,35),seg=14)
    box(-3.25,-1.05,0,.6,.5,.42,mat('#9a7850','wall',var=.3,scale=9),.02,rot=(0,0,12))
    for k in range(7):tube([(-3.25+r.uniform(-.2,.2),-1.05+r.uniform(-.15,.15),.2),(-3.25+r.uniform(-.35,.35),-1.05+r.uniform(-.2,.2),r.uniform(.6,.95))],.016,mat('#d8c090','wood',var=.2))
    # โคมหลอดยาว
    for x in(-1.9,1.7):
        box(x,.55,3.33,1.5,.2,.07,mat('#c8d0d8','metal'),.01)
        for q in(-.06,.06):cyl(x,.55+q,3.31,.022,1.36,mat('#eaf6ff','emit',emit=1.0 if day else 9),rot=(0,90,0),seg=10)
        for s in(-.6,.6):tube([(x+s,.55,3.4),(x+s,.55,4.4)],.006,mat('#2a2e34','metal'))
    if day:
        lamp(-4,7,8,3.2,'#fff0d0',0,'SUN',look=(-.8,0,1.0))
        for x in(-2.35,-.8,.8):lamp(x,1.25,2.85,26,'#e8f2ff',(1.1,.55),'AREA',look=(x+.3,-1.2,.2))
        lamp(0,-3.2,3.0,75,'#fff4e4',3,'AREA',look=(0,.6,.8));lamp(3.5,-.8,2.6,25,'#ffe8c8',1.2,'AREA',look=(1,1,.5))
    else:
        for x in(-1.9,1.7):lamp(x,.45,3.22,42,'#dcecff',(1.4,.18),'AREA',look=(x,.3,0))
        lamp(-3.2,-2.2,2.6,30,'#ffb878',1.5,'AREA',look=(-1.5,.5,.5));lamp(3.4,-2.2,2.6,22,'#6a80d0',1.5,'AREA',look=(1.5,.8,.8));lamp(-.8,2.2,3.2,30,'#8aa0e8',1.0,'AREA',look=(-.8,0,1))
if __name__=='__main__':
    run2('u_cheer',build,(74,64,460,276),[('tubeL',(-1.9,.55,3.3)),('tubeR',(1.7,.55,3.3)),('fan',(1.95,-.25,1.26)),('banner',(-2.3,1.3,1.5)),('clock',(-1.58,1.47,2.25)),('win',(-.8,1.5,2.9))],thr=8,feather=6)
