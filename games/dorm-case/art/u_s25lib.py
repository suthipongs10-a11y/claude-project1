# ของใช้ร่วม s25: งานเลี้ยงตลาด หมวกกระดาษ เวทีม่านแดง โต๊ะกลมผ้าขาว บอร์ดสอยดาว เหยือกน้ำแดง ตึกแถวในซอย โรงพิมพ์ตัวตะกั่ว
from u_s24lib import *
from u_s16lib import curtain,valance,balloon
from u_s19lib import fan
from u_s14lib import banker
RED='#b8283a';GOLD='#e8b84a'
BC=('#e85a4a','#f0c04a','#4aa8a0','#5a8ad8','#e88ab0','#8ac05a')
def phat(x,y,z,c=RED,s=1.0,rz=0,tilt=0,wet_=0,seed=0):
    # หมวกกระดาษทรงกรวย ลายแถบ พู่บนยอด ใบที่เปียกยุบเบี้ยว
    k=grp();n=28;H=.25;R=.098;vs=[];fs=[];r=random.Random(seed)
    for j in range(9):
        v=j/8;q=R*(1-v)+.004;bx=wet_*.12*v*v*math.sin(seed*1.7+1);by=wet_*.09*v*v*math.cos(seed*2.3)
        for i in range(n):a=i*math.tau/n;w=1+wet_*.10*math.sin(a*3+j*.9+seed);vs.append((bx+q*w*math.cos(a),by+q*w*math.sin(a),H*v*(1-.14*wet_)))
    for j in range(8):
        for i in range(n):p=j*n+i;p2=j*n+(i+1)%n;fs.append((p,p2,p2+n,p+n))
    a_=mat(c,'fabric',rough=.55,var=.10+.18*wet_,scale=9);b_=mat('#f4e8cc','fabric',rough=.55,var=.08) if c!=GOLD else mat('#ffd24a','metal',rough=.3,var=.08);a_=a_ if c!=GOLD else mat('#d8941c','metal',rough=.3,var=.1)
    mesh(vs,[f for i,f in enumerate(fs) if (i//n)%3!=1],a_,True);mesh(vs,[f for i,f in enumerate(fs) if (i//n)%3==1],b_,True)
    ring(0,0,.004,R,.005,b_,rot=(0,0,0));bx=wet_*.12*math.sin(seed*1.7+1);by=wet_*.09*math.cos(seed*2.3);zt=H*(1-.14*wet_)
    [tube([(bx,by,zt),(bx+.028*math.cos(q*.8),by+.028*math.sin(q*.8),zt+.018-.012*(q%2))],.0035,mat(GOLD if c!=GOLD else RED,'fabric')) for q in range(8)]
    tube([(R,0,.005),(R*.7,-.05,-.07),(0,-.06,-.10),(-R*.7,-.05,-.07),(-R,0,.005)],.002,b_)
    e=endgrp(k,(x,y,z),rz,s);e.rotation_euler[0]=math.radians(tilt);return e
def glassr(x,y,z,fill=.6,c='#c8202c',s=1.0):
    # แก้วพลาสติกใส น้ำแดง
    g=mat('#dfe8ee','glass');cyl(x,y,z,.030*s,.115*s,g,r2=.038*s,seg=22);ring(x,y,z+.115*s,.038*s,.0022*s,mat('#e8f0f4','gloss'),rot=(0,0,0))
    if fill:cyl(x,y,z+.006*s,.028*s,.10*s*fill,mat(c,'gloss',rough=.08,var=.05,emit=.12),r2=(.028+.007*fill)*s,seg=22)
def jug(x,y,z,num='',fill=.7,s=1.0,rz=0,c='#c8202c'):
    k=grp();g=mat('#dfe8ee','glass');cyl(0,0,0,.075,.26,g,r2=.088,seg=30);cyl(0,0,.008,.070,.24*fill,mat(c,'gloss',rough=.08,var=.05,emit=.14),r2=.070+.013*fill,seg=30);ring(0,0,.26,.088,.005,mat('#f0f4f4','gloss'),rot=(0,0,0))
    tube([(.085,0,.23),(.15,0,.21),(.155,0,.11),(.082,0,.06)],.011,mat('#e8f0f4','gloss',rough=.2));[box(.02*math.cos(i*2.1),.03*math.sin(i*2.1),.24*fill-.02,.035,.035,.03,mat('#f4faff','glass'),.006,rot=(20*i,10,30*i)) for i in range(3)]
    if num:box(0,-.081,.10,.075,.004,.075,mat('#f4ecd8','fabric',var=.05),.002);thai(num,0,-.0845,.137,.052,'#2a3a6a')
    return endgrp(k,(x,y,z),rz,s)
def rtable(x,y,seed,ph=0,people=5,sc=1.0,cl='#e8e0d0',lampz=0):
    # โต๊ะกลมผ้าขาว จานแกง แก้ว แขกนั่งรอบ (เว้นด้านหน้ากล้องให้เห็นของ)
    r=random.Random(seed);k=grp();R=.72;c=mat(cl,'fabric',var=.12,scale=4);n=48
    cyl(0,0,.71,R,.02,c,seg=48);vs=[]
    for j in range(5):
        for i in range(n):a=i*math.tau/n;w=1+.05*(j/4)*math.sin(a*11+seed);vs.append((R*w*math.cos(a),R*w*math.sin(a),.725-.11*j))
    mesh(vs,[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(4) for i in range(n)],c,True);cyl(0,0,0,.05,.7,mat('#5a5048','metal'),seg=14)
    for i in range(6):
        a=i*1.047+seed;q=.44;cyl(q*math.cos(a),q*math.sin(a),.73,.075,.018,mat('#f0f0ea','gloss',rough=.2),r2=.11,seg=26);ball(q*math.cos(a),q*math.sin(a),.748,.06,mat(r.choice(['#c86a2a','#8a9a3a','#a8402a','#e8dcc0']),'fabric',var=.4,scale=20),(1,1,.35));glassr(.58*math.cos(a+.4),.58*math.sin(a+.4),.73,r.uniform(.2,.9),r.choice(['#c8202c','#c8202c','#8a4a1c']))
    cyl(0,0,.73,.12,.05,mat('#c8ccd0','metal',rough=.25),r2=.15,seg=28);ball(0,0,.775,.12,mat('#b85a24','fabric',var=.4,scale=16),(1,1,.3));mug(.18,.12,.73,'#4a8a8a',.035)
    for i in range(people):
        a=math.radians(20+i*(140/max(1,people-1)));sx,sy=1.12*math.cos(a),1.02*math.sin(a);sitter(sx,sy,seed*5+i,ph,math.degrees(a)-90,.44,nod=r.uniform(-4,8),hold='none');pchair(sx,sy+.03,math.degrees(a)-90,r.choice(['#b83a3a','#3a6a9a']))
        if (i+seed)%2==0:hx_=.98;phat(sx*hx_,sy*hx_,1.31,r.choice(BC),1.0,0,-6,0,seed+i)
    return endgrp(k,(x,y,0),0,sc)
def stage25(x,y,ph,rz=0,lit=1,s=1.0,w=4.6,sign='งานเลี้ยงคนดีของซอย',mic=1,front=1):
    # เวทีไม้ ม่านแดงระบายทอง ป้ายชื่องาน ไฟดวงเรียงขอบ ลำโพงสองข้าง
    k=grp();wd=mat('#5a3a26','wood',rough=.35,var=.3);rd=mat(RED,'fabric',rough=.7,var=.16);gd=mat(GOLD,'fabric',rough=.4,var=.1);dk=mat('#17181c','gloss',rough=.4);H=.62;st=mat('#9aa2a8','metal',rough=.35)
    box(0,.9,0,w,2.4,H,wd,.01)
    if front:curtain(-w/2,w/2,-.32,.02,H-.02,rd,22,ph,.035,3);[tube([(-w/2+i*w/12+w/24*(q/6)*2,-.38,H-.02-.10*math.sin(math.pi*q/6)) for q in range(7)],.012,gd) for i in range(12)]
    curtain(-w/2,w/2,1.95,H,3.35,rd,20,ph,.07,1);[curtain(q*w/2-(.0 if q<0 else .62),q*w/2+(.62 if q<0 else .0),1.55,H,3.35,mat('#8a1c2c','fabric',var=.2),5,ph,.08,q) for q in(-1,1)]
    valance(-w/2-.05,w/2+.05,.15,3.48,.42,7,rd,gd);[tube([(q*(w/2+.05),.1,0),(q*(w/2+.05),.1,3.6)],.045,st) for q in(-1,1)];tube([(-w/2-.1,.1,3.55),(w/2+.1,.1,3.55)],.045,st)
    box(0,.02,3.52,w*.92,.06,.86,mat('#1c3a5a','wall',var=.08,emit=.25*lit),.02);thai(sign,0,-.02,3.95,.40,'#ffe6a0',1.3*lit+.15);a2=math.tau*ph
    for i in range(26):
        f=(1 if (i+int(ph*8))%4 else .25)*lit;q=i/25;ball(-w*.45+q*w*.90,-.03,3.55 if i%2 else 4.35,.028,mat('#ffd070','emit',emit=round(12*f+.2,2)))
    for q in(-1,1):box(q*(w/2+.42),.2,0,.62,.55,1.25,dk,.03);[cyl(q*(w/2+.42),-.08,z,R,.03,mat('#2e3036','fabric'),rot=(90,0,0),seg=28) for z,R in((.36,.23),(.86,.17),(1.12,.07))]
    if mic:tube([(0,.35,H),(0,.35,H+1.18),(0,.27,H+1.32)],.012,st);cyl(0,.35,H,.14,.02,dk,seg=24);ball(0,.24,H+1.36,.035,mat('#b8bcc2','metal',rough=.5))
    if lit:lamp(0,.6,3.3,120*lit,'#ffcf98',.5,'AREA',look=(0,1.0,.6));lamp(-1.6,-.6,2.6,46*lit,'#ff9a6a',.3);lamp(1.6,-.6,2.6,46*lit,'#ffd070',.3)
    return endgrp(k,(x,y,0),rz,s)
def starboard(x,y,z,n,rz=0,s=1.0,e=.5):
    # บอร์ดสอยดาว ดาวเหลือ n จาก 24
    k=grp();wd=mat('#c89a4a','wood',rough=.4,var=.2);box(0,.02,0,1.35,.05,1.02,mat('#1c3a6a','fabric',var=.12),.01);[box(0,-.01,q,1.42,.07,.05,wd,.01) for q in(-.03,1.0)];[box(q,-.01,0,.05,.07,1.02,wd,.01) for q in(-.69,.69)]
    g=mat('#ffd860','gloss',rough=.3,var=.08,emit=e)
    for i in range(24):
        cx=-.55+(i%6)*.22;cz=.86-(i//6)*.24;ball(cx,-.012,cz+.075,.008,mat('#c8ccd0','metal'))
        if i<n:
            P=[(cx+(R:=.085 if q%2==0 else .036)*math.sin(q*math.pi/5),-.022-.012*(q%2==0),cz+R*math.cos(q*math.pi/5)) for q in range(10)];mesh([(cx,-.045,cz)]+P,[(0,1+q,1+(q+1)%10) for q in range(10)],g)
    [tube([(q*.6,.05,0),(q*.66,.10,-1.0)],.02,wd) for q in(-1,1)];return endgrp(k,(x,y,z),rz,s)
def shoprow(y,ph=0,x0=-14,x1=14,seed=3,lit=.35,day=False,z=0,signs=1):
    # ตึกแถวเก่าสามชั้น หน้าต่างไม้ กันสาดผ้าใบ ประตูเหล็กม้วน
    r=random.Random(seed);x=x0;i=0
    while x<x1:
        w=r.uniform(2.6,3.4);h=r.uniform(6.4,8.4);c=r.choice(['#8a7a62','#6f7a72','#8a6a5a','#7a7468','#94866a']);cx=x+w/2;m=mat(c,'concrete',var=.3,scale=2);box(cx,y+1,z,w-.04,2,h,m,.02);box(cx,y-.06,z+h-.1,w,.2,.18,mat('#a89a80','concrete',var=.2),.02)
        for f in range(2):
            for q in range(3):
                on=r.random()<lit;wx=cx-w*.3+q*w*.3;wz=z+3.1+f*2.0;box(wx,y-.03,wz,w*.2,.05,1.15,mat('#ffc573','emit',emit=1.5) if on and not day else mat('#1a2230' if not day else '#4a5a62','gloss',rough=.2),0);[box(wx+a*w*.13,y-.07,wz,w*.075,.03,1.15,mat(r.choice(['#4a6a5a','#6a4a34','#5a6a7a']),'wood',var=.3),.004) for a in(-1,1)]
        sh=mat(r.choice(['#7a8488','#8a8a80','#6a7a80']),'metal',rough=.5,var=.25);[box(cx,y-.04,z+.05+j*.11,w*.84,.05,.095,sh,.012) for j in range(20)]
        aw=r.choice(['#c8502f','#3a78a0','#4f8a4a','#c8a23a']);sg=.04*math.sin(math.tau*ph+i);N=7
        for j in range(N):mesh([(x+j*w/N,y-.05,z+2.65),(x+(j+1)*w/N,y-.05,z+2.65),(x+(j+1)*w/N,y-1.0,z+2.25+sg),(x+j*w/N,y-1.0,z+2.25+sg)],[(0,1,2,3)],mat(aw if j%2 else '#e8e0cc','fabric',var=.2))
        x+=w;i+=1
def pole25(x,y,h=3.9):cyl(x,y,0,.045,h,mat('#c8ccd0','metal',rough=.35,var=.2),seg=18);cyl(x,y,0,.16,.10,mat('#8a8a84','concrete',var=.3),seg=20)
def flags(p0,p1,n,ph,seed=0,s=.35):
    P=sag(p0,p1,s,n*3,.04*math.sin(math.tau*ph+seed));tube(P,.005,mat('#e8e0cc','fabric'))
    for i in range(n):
        a=P[i*3+1];b=P[min(len(P)-1,i*3+3)];d=.05*math.sin(math.tau*ph+i*.8+seed);mesh([a,b,((a[0]+b[0])/2,(a[1]+b[1])/2+d,(a[2]+b[2])/2-.22)],[(0,1,2)],mat(BC[(i+seed)%6],'fabric',var=.1))
def sign25(s,x,y,z,h,c='#ffd890',e=1.2,bg='#6a1c24',w=1.0):box(x,y,z-h*.62,w,.05,h*1.35,mat(bg,'wall',var=.1),.015);thai(s,x,y-.032,z+.03,h*.62,c,e)
# ---- โรงพิมพ์ ----
LET='กขคงจชดตถนบปผพมยรลวสหอ'
def typecase(x,y,z,rz=0,w=1.0,d=.62,cols=12,rows=7,seed=0,tilt=18,fill=.9):
    # ถาดตัวตะกั่วแบ่งช่อง
    k=grp();wd=mat('#6a4a30','wood',rough=.5,var=.3);ld=[mat(c,'metal',rough=.45,var=.25) for c in('#8a9096','#6e747a','#a2a8ac')];r=random.Random(seed);box(0,0,0,w,d,.02,wd,.004)
    [box(0,-d/2+j*d/rows,.02,w,.010,.035,wd,0) for j in range(rows+1)];[box(-w/2+i*w/cols,0,.02,.010,d,.035,wd,0) for i in range(cols+1)]
    for i in range(cols):
        for j in range(rows):
            if r.random()<fill:[box(-w/2+(i+.5)*w/cols+r.uniform(-.018,.018),-d/2+(j+.5)*d/rows+r.uniform(-.018,.018),.02+.008*q,.013,.030,.013,ld[q%3],0,rot=(r.uniform(-20,20),0,r.uniform(0,180))) for q in range(5)]
    e=endgrp(k,(x,y,z),rz);e.rotation_euler[0]=math.radians(tilt);return e
def slug(x,y,z,s,ch=None,rz=0,rot=None):
    # ตัวตะกั่วหนึ่งตัว หน้าตัวอักษรนูน
    ld=mat('#9aa0a6','metal',rough=.38,var=.3);box(x,y,z,.045*s,.075*s,.045*s,ld,.004*s,rot=rot or (0,0,rz))
def platen(x,y,z,ph,rz=0,run=1,s=1.0,on=1):
    # แท่นพิมพ์เก่า ล้อหนักหมุน ลูกกลิ้งหมึก แท่นอ้าหุบ
    k=grp();ir=mat('#2c3a38','metal',rough=.45,var=.3);ir2=mat('#1c2624','metal',rough=.4,var=.25);br=mat('#c89a4a','metal',rough=.3);st=mat('#b0b8bc','metal',rough=.25);ik=mat('#0c0d10','gloss',rough=.12,var=0);a=math.tau*ph*run
    [loft([(0,q*.42,.05,.12,.42,.0,4,1),(.35,q*.40,.05,.07,.30,.0,4,1),(.80,q*.40,.10,.06,.24,.0,4,1),(1.30,q*.40,.22,.05,.13,.0,4,1)],ir,28) for q in(-1,1)];box(0,.05,.0,1.0,1.0,.08,ir2,.02)
    ring(.66,.10,.80,.52,.045,ir,rot=(0,90,0));[tube([(.66,.10,.80),(.66,.10+.50*math.cos(a+q*math.pi/3),.80+.50*math.sin(a+q*math.pi/3))],.022,ir) for q in range(6)];cyl(.66,.10,.80,.08,.10,br,rot=(0,90,0),seg=24);ball(.72,.10+.44*math.cos(a),.80+.44*math.sin(a),.035,br);cyl(-.52,.10,.80,.07,.06,br,rot=(0,90,0),seg=24)
    t=10+16*(.5+.5*math.cos(a));box(0,-.20,.72,.62,.05,.52,ir2,.012,rot=(-t,0,0));box(0,-.245,.76,.48,.012,.40,mat('#f0e8d4','fabric',var=.05),0,rot=(-t,0,0));box(0,.16,.80,.64,.05,.52,ir,.012,rot=(14,0,0));box(0,.125,.86,.50,.03,.38,mat('#7a8088','metal',rough=.45,var=.4,scale=30),.004,rot=(14,0,0))
    cyl(0,.30,1.36,.24,.03,ik,rot=(-62,0,0),seg=44);cyl(0,.32,1.33,.25,.03,ir,rot=(-62,0,0),seg=44);rr=.98+.22*(.5+.5*math.sin(a));[cyl(0,.02+.05*i,rr+.07*i,.032,.58,ik,rot=(0,90,0),seg=24) for i in range(3)];[tube([(q*.33,.12,.70),(q*.33,.04,rr+.14)],.014,st) for q in(-1,1)]
    box(0,-.52,.62,.80,.30,.03,mat('#6a4a30','wood',rough=.4,var=.3),.008);[box(-.16+.004*i,-.52,.65+.004*i,.30,.21,.004,mat('#f0e8d4' if i%2 else '#e8dfc8','fabric',var=.03),0,rot=(0,0,i*1.3)) for i in range(9)];[box(.24,-.52,.65+.004*i,.22,.21,.004,mat('#f4ecd8','fabric',var=.03),0,rot=(0,0,-i)) for i in range(5)]
    tube([(.45,.30,.35),(.80,.20,.35),(.80,.20,.55)],.02,st);return endgrp(k,(x,y,z),rz,s)
def pressroom(ph,day=False,lit=1,win=1):
    # ห้องโรงพิมพ์: ผนังปูนสีเขียวซีด ชั้นกระดาษ ราวตากกระดาษ ตู้ลิ้นชักตัวพิมพ์ นาฬิกา
    wl=mat('#7f9082','concrete',var=.25,scale=2);wd=mat('#6a4a30','wood',rough=.45,var=.3);planks(-3.4,3.4,-4.2,2.8,('#4e3e32','#44362b','#58473a'),.2,rough=.35);wall(2.8,-3.4,3.4,0,3.1,wl,holes=[(1.35,1.0,2.75,2.35)] if win else ());[box(q*3.45,-.6,0,.1,7,3.1,wl,0) for q in(-1,1)];box(0,-.6,3.1,7,7,.06,mat('#4a4038','wood',var=.3),0);box(0,2.68,0,6.8,.03,.95,mat('#4c6a5c','wall',var=.2),0)
    if win:frame(2.05,2.78,1.0,1.40,1.35,wd,.07,2,2,.14)
    # ตู้ลิ้นชักตัวพิมพ์
    for j in range(7):
        box(-2.45,2.35,.06+j*.13,1.35,.62,.115,wd,.006);[(box(-2.45+q*.40,2.03,.085+j*.13,.12,.012,.05,mat('#e8dcb8','fabric',var=.1),0),tube([(-2.45+q*.40-.05,2.015,.075+j*.13),(-2.45+q*.40,1.995,.07+j*.13),(-2.45+q*.40+.05,2.015,.075+j*.13)],.006,mat('#c89a4a','metal'))) for q in(-1,1)]
    typecase(-2.45,2.30,1.02,0,1.25,.62,13,7,3)
    # ชั้นกระดาษรีม
    [box(-2.2+q*1.05,2.62,1.62,.04,.32,1.15,wd,.005) for q in(-.5,.5)];
    for j in range(3):box(-2.2,2.62,1.60+j*.36,1.08,.32,.03,wd,.005);pile(-2.48,2.60,1.63+j*.36,6,.38,.26,.036,('#efe6d0','#d8c8a0','#c8d8d0','#e8c8b8'),j,.01,3);pile(-1.95,2.60,1.63+j*.36,5-j,.38,.26,.036,('#e8e0cc','#c83a3a','#efe6d0'),j+5,.01,3)
    # กระดาษตากบนราว ไหวตามลม
    for u in range(2):
        yy=1.7-u*.8;tube(sag((-3.3,yy,2.72),(3.3,yy,2.72),.09,16),.005,mat('#d8d0b8','fabric'))
        for i in range(10):
            x=-2.7+i*.60+u*.2;sw=.035*math.sin(math.tau*ph+i*.9+u);zt=2.70-.09*(1-(x/3.3)**2);mesh([(x-.11,yy,zt),(x+.11,yy,zt),(x+.11+.01,yy+sw,zt-.32),(x-.11+.01,yy+sw,zt-.32)],[(0,1,2,3)],mat('#efe6d0','fabric',var=.05));[box(x,yy+sw*.4-.004,zt-.08-.045*q,.14,.002,.012,mat('#4a4a52','wall'),0) for q in range(4)];box(x,yy-.006,zt-.01,.018,.012,.045,mat('#d8a84a','wood'),0)
    clock(.35,2.74,2.45,.19,19 if lit==2 else 1,50 if lit==2 else 15)
