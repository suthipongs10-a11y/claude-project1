# ห้องอาจารย์ใหญ่: โต๊ะเหล็กสิบสองตัวคลุมผ้าขาวเรียบร้อย พานพวงมาลัยมะลิประจำโต๊ะ หน้าต่างสูง หลอดไฟขาว
from blib import *
from u_s13lib import *
from mathutils import noise as mnoise
TX=(-1.5,1.5);TY=(-.45,2.15,4.75,7.35,9.95,12.55);END=15.0;HW=4.3;HT=4.5
CAM=(0,-5.0,2.82);LOOK=(0,4.4,.9)
# ผ้าขาวคลุมเรียบ: เนินอ่อนยาว ชายผ้าทิ้งรอบโต๊ะ (ไม่มีรูปร่างรายละเอียดใด ๆ)
def shroud(x,y,z,m,seed=0,w=.42,l=1.02,drop=.36):
    nx,ny=44,84;vs=[];fs=[]
    def sm(a):a=max(0,min(1,a));return a*a*(3-2*a)
    for j in range(ny+1):
        v=-1.24+2.48*j/ny
        for i in range(nx+1):
            u=-1.42+2.84*i/nx
            ou=max(0,abs(u)-1)/.42;ov=max(0,abs(v)-1)/.24;o=min(1,math.hypot(ou,ov))
            cu=max(-1,min(1,u));cv=max(-1,min(1,v))
            h=0.0
            if abs(cu)<.93 and abs(cv)<.93:
                a=1-(cu/.93)**2;b=1-abs(cv/.93)**4
                h=.19*a**.8*b**.75*(1+.12*math.exp(-((cv-.35)/.45)**2))
            # ขอบมน ชายผ้าพับเป็นลอนตามแนวดิ่ง
            fold=.022*math.sin((u*5.2 if ov>ou else v*11)+seed*1.7)+.012*math.sin((u*11 if ov>ou else v*23)+seed)
            r=min(1,o*5);px_=cu*w;py=cv*l
            if ou>0:px_+=math.copysign(.028*r+fold*sm(o*1.6),u)
            if ov>0:py+=math.copysign(.028*r+fold*sm(o*1.6),v)
            wr=.006*mnoise.noise(Vector((u*2.6+seed*3,v*4.5,0)))
            zz=z+.012+h+wr-drop*o**.85*(1+.07*math.sin(u*3+v*4+seed))
            vs.append((x+px_,y+py,zz))
    for j in range(ny):
        for i in range(nx):a=j*(nx+1)+i;fs.append((a,a+1,a+nx+2,a+nx+1))
    return mesh(vs,fs,m,True)
def table(x,y,seed):
    st=mat('#aab4bc','metal',rough=.26,var=.12,scale=3)
    box(x,y,.82,.84,2.04,.05,st,.012)
    for dx in(-.34,.34):
        for dy in(-.9,.9):cyl(x+dx,y+dy,.07,.026,.76,st,seg=12);cyl(x+dx,y+dy,.035,.04,.05,mat('#20242a','gloss'),rot=(0,90,0),seg=12)
        tube([(x+dx,y-.9,.24),(x+dx,y+.9,.24)],.016,st)
    for dy in(-.9,.9):tube([(x-.34,y+dy,.24),(x+.34,y+dy,.24)],.016,st)
    shroud(x,y,.87,mat('#eef0ee','fabric',rough=.85,var=.035,scale=7),seed)
# พานเล็กบนขาตั้ง กับพวงมาลัยมะลิ
def garland(x,y,seed=0):
    st=mat('#c2cad0','metal',rough=.22,var=.08);r=random.Random(seed)
    cyl(x,y,0,.14,.025,st,seg=24);cyl(x,y,0,.018,.82,st,seg=10);cyl(x,y,.82,.19,.018,st,seg=36,bev=.006);ring(x,y,.842,.19,.011,st,rot=(0,0,0))
    cyl(x,y,.838,.15,.006,mat('#2f5138','fabric',var=.3,scale=14),seg=24)
    w=mat('#f7f4e6','wall',rough=.6,var=0,emit=.10);R=.103
    for i in range(46):
        a=i*math.tau/46
        for k in range(3):
            b=k*math.tau/3+i*1.1
            ball(x+math.cos(a)*(R+.016*math.cos(b)),y+math.sin(a)*(R+.016*math.cos(b)),.862+.014*math.sin(b),.0135,w,(1,1,1.15))
    red=mat('#c0303c','fabric',var=0,emit=.12);yl=mat('#e8a420','fabric',var=0,emit=.14)
    for i in range(3):ball(x+(i-1)*.028,y-R,.882,.021,red if i==1 else yl)
    for dx in(-.032,.032):
        tube([(x+dx*.4,y-R,.868),(x+dx,y-R-.075,.858),(x+dx*1.5,y-R-.1,.79)],.0045,w)
        for i in range(4):ball(x+dx*(1+i*.14),y-R-.085-i*.005,.835-i*.022,.012,w)
        cyl(x+dx*1.5,y-R-.1,.74,.02,.055,red,r2=.006,seg=10)
def tubelamp(x,y,z,glow,power,color):
    box(x,y,z+.02,.2,1.5,.06,mat('#aeb8c2','metal',rough=.4),.01)
    for q in(-.055,.055):cyl(x+q,y,z+.005,.022,1.4,mat('#e8f4ff','emit',emit=glow),rot=(90,0,0),seg=10)
    for s in(-.6,.6):tube([(x,y+s,z+.08),(x,y+s,HT+.1)],.006,mat('#2a2e34','metal'))
    if power:lamp(x,y,z-.05,power,color,(.18,1.4),'AREA',look=(x,y,0))
# ม่านขาวบาง ชายพลิ้ว
def drape(x0,x1,y,z0,z1,ph,seed=0,pull=1,axis='x'):
    nx,nz=30,30;vs=[];fs=[];a=math.tau*ph
    for j in range(nz+1):
        v=j/nz
        for i in range(nx+1):
            u=i/nx;xx=x0+(x1-x0)*u*(1-.35*pull*math.sin(math.pi*min(1,v*1.15))*0)
            d=.07*math.sin(u*9*math.pi+seed)*(.4+.6*v)+.16*v*v*math.sin(a+u*2+seed)+.06*v*math.sin(a*2+v*5+u*3)
            s=.11*v*v*math.sin(a+seed+u)
            vs.append((xx+s,y-abs(d) if False else y+d,z1-v*(z1-z0)))
    for j in range(nz):
        for i in range(nx):q=j*(nx+1)+i;fs.append((q,q+1,q+nx+2,q+nx+1))
    m=bpy.data.materials.new('sheer');m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(*hx('#e4e8ec'),1);p.inputs['Roughness'].default_value=.9;p.inputs['Alpha'].default_value=.78
    p.inputs['Transmission Weight'].default_value=.35
    mesh(vs,fs,m,True)
LAMPS=[('tube_breathe',(-1.5,4.7,3.3)),('endwin',(0,END,2.6)),('moon',(.54,END+9,3.8)),('altar',(0,END-.35,.9))]
def build(ph=0,day=False):
    a2=math.tau*ph
    if day:scene(cam=CAM,look=LOOK,lens=29,sky=('#86b8e4','#eef2ee',1.1),exposure=.12,seed=13)
    else:scene(cam=CAM,look=LOOK,lens=29,sky=('#0f1a3a','#3c5288',1.0),exposure=.25,seed=13)
    r=random.Random(5)
    wl=mat('#c4cdc8','wall',var=.1,scale=1.1);low=mat('#7e958e','wall',var=.18,scale=1.6);trim=mat('#e2e4de','gloss',rough=.45,var=.08);wd=mat('#4c5a58','wood',var=.2)
    # พื้นกระเบื้องขัดเงา
    tiles(-HW,HW,-5.2,END,.62,('#8f989a','#889193','#969ea0'),'#60686c',rough=.09 if not day else .14,seed=8)
    # ผนังท้าย: หน้าต่างสูงสามบาน
    holes=[(-2.35,.95,-1.25,3.55),(-.72,.95,.72,3.85),(1.25,.95,2.35,3.55)]
    wall(END,-HW-.4,HW+.4,0,HT,wl,holes=holes)
    box(0,END-.01,0,2*HW,.02,.9,low,0);box(0,END-.03,.9,2*HW,.06,.05,trim,.004)
    for x0,z0,x1,z1 in holes:
        frame((x0+x1)/2,END,z0,x1-x0,z1-z0,trim,.09,2,4,.16);box((x0+x1)/2,END-.11,z0-.12,x1-x0+.3,.24,.05,trim,.008)
    ball(0,END,3.85,.02,trim)
    # ผนังซ้าย: หน้าต่างสูงเรียงยาว
    ys=[1.0,3.9,6.8,9.7,12.6]
    seg=[-5.2]
    for y in ys:seg+= [y-.7,y+.7]
    seg.append(END)
    for k in range(0,len(seg),2):box(-HW-.1,(seg[k]+seg[k+1])/2,0,.2,seg[k+1]-seg[k],HT,wl,0)
    for y in ys:
        box(-HW-.1,y,0,.2,1.4,.95,wl,0);box(-HW-.1,y,3.7,.2,1.4,HT-3.7,wl,0)
        for dy in(-.7,0,.7):box(-HW-.02,y+dy,.95,.09,.07,2.75,trim,.004)
        for z in(.95,1.95,2.95,3.66):box(-HW-.02,y,z,.09,1.4,.05,trim,.004)
        box(-HW+.07,y,.9,.22,1.6,.05,trim,.008)
    box(-HW+.01,(END-5.2)/2,0,.02,END+5.2,.9,low,0)
    for y in(-.45,2.45,5.35,8.25,11.15,14.1):box(-HW+.06,y,0,.14,.4,HT,wl,.015)
    # ผนังขวา: เสา บานตู้กระจกเก็บผ้าพับ ประตูไม้
    box(HW+.1,(END-5.2)/2,0,.2,END+5.2,HT,wl,0);box(HW-.01,(END-5.2)/2,0,.02,END+5.2,.9,low,0)
    for y in(-.45,2.45,5.35,8.25,11.15,14.1):box(HW-.06,y,0,.14,.4,HT,wl,.015)
    for y in(3.9,9.7,12.6):
        box(HW-.2,y,0,.4,1.9,2.2,trim,.015)
        box(HW-.405,y,.95,.01,1.74,1.15,mat('#26343c','gloss',rough=.08,var=0),0)
        for z in(1.0,1.38,1.76):
            box(HW-.43,y,z,.05,1.74,.025,trim,0)
            for k in range(5):
                for i in range(r.randint(2,4)):box(HW-.43,y-.66+k*.33,z+.025+i*.062,.04,.26,.056,mat(r.choice(['#e6e8e4','#d4ddda','#c8d8dc']),'fabric',var=.06),.014)
        for dy in(-.87,0,.87):box(HW-.45,y+dy,.95,.03,.05,1.15,trim,.004)
        box(HW-.41,y,.12,.02,1.74,.72,low,.008);box(HW-.43,y-.08,.5,.03,.03,.16,mat('#c8ccd0','metal',rough=.25),.004);box(HW-.43,y+.08,.5,.03,.03,.16,mat('#c8ccd0','metal',rough=.25),.004)
    dm=mat('#54706a','wood',var=.2,rough=.4)
    box(HW-.03,6.8,0,.08,1.5,2.7,trim,.01)
    for s in(-.34,.34):
        box(HW-.09,6.8+s,.05,.05,.66,2.5,dm,.012);box(HW-.125,6.8+s,1.55,.01,.3,.62,mat('#32464c','gloss',rough=.08),0);box(HW-.14,6.8+s*.35,1.15,.04,.04,.24,mat('#c8ccd0','metal',rough=.25),.008)
    # เพดานกับคาน
    box(0,(END-5.2)/2,HT,2*HW+.6,END+5.2,.2,mat('#cdd4d2','wall',var=.08),0)
    for y in(1.0,3.9,6.8,9.7,12.6):box(0,y,HT-.24,2*HW,.22,.24,mat('#aab6b2','wall',var=.15),.01)
    # โต๊ะสิบสองตัว กับพวงมาลัย
    k=0
    for y in TY:
        for x in TX:
            table(x,y,k);a0=grp();garland(0,0,k);endgrp(a0,(x+(.7 if x<0 else -.7),y-.68,-.2),0,1.28);k+=1
    # โต๊ะหมู่เล็กใต้หน้าต่างกลาง: แจกันดอกไม้ขาว เทียนคู่
    box(0,END-.42,0,1.5,.5,.72,mat('#e8eae6','fabric',var=.05),.05);box(0,END-.42,.72,1.56,.56,.03,mat('#f0efe8','fabric',var=.05),.01);box(0,END-.71,.5,1.56,.02,.24,mat('#d8b860','fabric',var=.15),.006)
    for x in(-.48,.48):
        cyl(x,END-.42,.75,.09,.3,mat('#c8d4dc','gloss',rough=.15),r2=.13,seg=20)
        leaves(x,END-.42,1.2,.2,.16,150,.055,('#3c6a48','#4e7c54'),seed=int(x*9)+20)
        for i in range(26):
            a=i*2.4;d=.17*math.sqrt((i+.5)/26);ball(x+math.cos(a)*d,END-.5+math.sin(a)*d*.6,1.3-d*.5+.02*math.sin(i*3),.036,mat('#f6f4ea','fabric',var=0,emit=.1))
    for x in(-.17,.17):
        cyl(x,END-.55,.75,.05,.02,mat('#c8a850','metal',rough=.25),seg=16);cyl(x,END-.55,.77,.017,.22,mat('#f0e8d0','gloss'),seg=10)
        ball(x,END-.55,1.03+.006*math.sin(a2*2+x*9),.02,mat('#ffb858','emit',emit=18),(1,1,1.7));lamp(x,END-.7,1.08,3,'#ffa850',.03)
    # ม่านขาวบางข้างหน้าต่างท้าย
    drape(-2.6,-1.95,END-.2,.45,3.75,ph,1);drape(-.98,-.42,END-.22,.4,4.02,ph,3);drape(.42,.98,END-.22,.4,4.02,ph,4.6);drape(1.95,2.6,END-.2,.45,3.75,ph,6)
    for x0,x1,z in((-2.65,-1.0,3.76),(-1.05,1.05,4.04),(1.0,2.65,3.76)):tube([(x0,END-.2,z),(x1,END-.2,z)],.022,mat('#8a9298','metal'))
    # ม่านรวบข้างหน้าต่างซ้าย
    for i,y in enumerate(ys):
        m=mat('#c2d0cc','fabric',var=.1,scale=6)
        for dy in(-.74,.74):
            for q in range(5):
                yy=y+dy+(q-2)*.052;tube([(-HW+.16,yy,3.82),(-HW+.17+.02*(q%2),y+dy+(q-2)*.028,2.0),(-HW+.17,y+dy+(q-2)*.05,1.0)],.034,m)
            ring(-HW+.17,y+dy,2.0,.085,.022,low,rot=(0,0,0))
        tube([(-HW+.16,y-.9,3.84),(-HW+.16,y+.9,3.84)],.018,mat('#8a9298','metal'))
    # ต้นไม้นอกหน้าต่าง
    fol=('#4a7c4c','#60905a') if day else ('#0c1a1e','#14282a')
    for i in range(11):leaves(-3.6+i*.72,END+2.6+(i%3)*.5,.9+(i%4)*.22+(.6 if abs(-3.6+i*.72)>1.4 else 0),.62,.55,420,.13,fol,seed=i)
    for i in range(12):leaves(-HW-2.2-(i%2)*.6,-.4+i*1.3,.8+(i%3)*.3,.6,.6,300,.13,fol,seed=40+i)
    # หลอดไฟขาวสองแถว (ดวงกลางซ้ายหายใจ)
    br=.5+.5*math.sin(a2)
    for i,y in enumerate((-.45,2.45,5.35,8.25,11.15)):
        for x in TX:
            f=1.0
            if x<0 and i==2:f=.22+.98*br
            if day:tubelamp(x,y,3.35,.8,0,C1)
            else:tubelamp(x,y,3.35,5.5*f,(11 if i else 7)*f,'#e0ecff')
    if day:
        lamp(-12,-1,10,11,'#ffe2b0',0,'SUN',look=(-4,3.2,2.2))
        for y in ys:lamp(-HW-.3,y,2.4,62,'#fff0d8',(1.3,2.6),'AREA',look=(0,y+.4,1.2))
        lamp(0,END+.3,2.6,90,'#f4f4ff',(4,2.6),'AREA',look=(0,8,.8))
        lamp(.5,-4.4,3.8,45,'#fff2dc',2.5,'AREA',look=(0,3,.5))
    else:
        ball(.54,END+9,3.8,.23,mat('#eef4ff','emit',emit=6));stars(90,END+14,2,14,18,seed=9)
        lamp(-12,3,9,5.5,'#88a8f0',0,'SUN',look=(-4,4.6,2.4))
        for y in ys:lamp(-HW-.3,y,2.4,22,'#6f90e8',(1.3,2.6),'AREA',look=(0,y+.6,.8))
        lamp(0,END+.3,2.8,110,'#7a9cf0',(4,2.6),'AREA',look=(0,9,.2))
        lamp(.6,-4.4,3.6,18,'#9ab0e0',2.5,'AREA',look=(0,3,.5))
B=(120,0,400,250)
if __name__=='__main__':
    run2('u_anat',build,B,LAMPS,thr=6,feather=10)
