# ลานอ่านชั้นสองตอนดึก: โต๊ะยาวโคมเขียว โซฟายาวหลังฉากกั้น ผ้าห่ม กล่องปฐมพยาบาล หน้าต่างสูงเห็นเมือง ฝนเม็ดเล็ก
from u_s14lib import *
CAM=(-.1,-5.3,2.0);LOOK=(.05,.5,1.25)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=28,sky=('#5f7cc0','#ffb98c',1.1) if day else NIGHT,exposure=.0 if day else .95,seed=83);r=random.Random(3)
    wl=mat('#8e8468','wall',var=.16,scale=1.4);wd=mat('#7a4a2a','wood',rough=.28,var=.3);wd2=mat('#4a2e1c','wood',var=.3);br=mat('#c49a48','metal',rough=.25,var=.1);dk=mat('#24282c','metal',rough=.45)
    X=4.7;Y=2.4;W3=[(-3.9,-2.3),(-1.7,-.1),(.5,2.1)];wall(Y,-X,X,0,4.3,wl,holes=[(a,.75,b,3.75) for a,b in W3])
    for s in(-1,1):box(s*X,-1,0,.2,8,4.3,wl,0)
    box(0,-1,4.3,10,8,.1,mat('#7a7058','wall',var=.1),0);planks(-4.8,4.8,-5.4,2.4,('#5c4030','#64472f','#523829'),.2,3,rough=.22)
    city(y=22,x0=-20,x1=20,base=-6,hmin=5,hmax=10,seed=11,lit=.16 if day else .32,color='#8a90b8' if day else '#121b38')
    for i in range(9):leaves(-4.2+i*.95,4.6,.7+(i%3)*.2,.7,.5,240,.1,('#3f6a48','#587f50') if day else ('#0f201e','#17302a'),seed=i+30,sway=.04*math.sin(a2+i))
    if day:ball(5.2,40,6.5,1.3,mat('#ffe0b0','emit',emit=9))
    for a,b in W3:
        c=(a+b)/2;frame(c,Y+.02,.75,b-a,3.0,wd2,.09,2,3,.18);box(c,Y-.12,.68,b-a+.3,.3,.07,wd2,.012)
        for s in(-1,1):cloth(c+s*((b-a)/2+.02),Y-.12,3.95,.42,3.2,mat('#6a2f36','fabric',var=.18,scale=12),ph,.018,2.2,int(c*7+s))
        tube([(c-1.15,Y-.12,3.98),(c+1.15,Y-.12,3.98)],.022,br)
        # หยดน้ำฝนไหลช้า ๆ บนกระจก
        if not day:
            for k in range(20):
                x=r.uniform(a+.08,b-.08);t=(r.random()+ph)%1;z=3.65-t*2.8;ball(x,Y+.03,z,.007,mat('#8fb0f0','emit',emit=.7),(1,.4,4.5))
    # โต๊ะอ่านยาว โคมเขียวสามดวง หนังสือเปิด โน้ตบุ๊ก แก้วกาแฟ
    tx,ty=-1.35,-.35;box(tx,ty,.74,4.0,1.05,.07,wd,.018);box(tx,ty,.63,3.8,.9,.1,wd2,.01)
    for a in(-1.85,0,1.85):
        for b in(-.4,.4):cyl(tx+a,ty+b,0,.045,.66,wd2,r2=.06,seg=14)
    fl=1+.10*math.sin(a2*2)*math.sin(a2+1)
    for i,x in enumerate((-2.75,-1.35,.05)):banker(x,ty+.12,.81,(1 if i!=1 else fl)*(.45 if day else 1))
    pg=mat('#e8e0c8','wall',var=.05)
    for x,rz in((-2.55,6),(-.5,-9)):
        k=grp()
        for s in(-1,1):
            box(s*.15,0,.0,.29,.38,.022,pg,.008,rot=(0,s*-4,0))
            for i in range(9):box(s*.15,-.14+i*.034,.026,.21,.005,.001,mat('#55586a','wall',var=0),0)
        box(0,0,-.008,.62,.41,.01,mat('#2f4a5a','fabric'),0);endgrp(k,(x,ty-.27,.82),rz)
    lx=-1.7;box(lx,ty-.24,.81,.38,.26,.018,mat('#9aa4ac','metal',rough=.3),.006);k=grp();box(0,0,0,.38,.012,.25,mat('#9aa4ac','metal',rough=.3),.006);box(0,-.008,.015,.35,.004,.215,mat('#8fc4e8','emit',emit=1.4),0)
    for i in range(6):box(-.05+(.0 if i%2 else .02),-.011,.045+i*.028,.2-.04*(i%3),.002,.009,mat('#274a66','emit',emit=.3),0)
    if ph%.5<.26:box(.09,-.011,.045,.008,.002,.016,mat('#0c2030','emit',emit=.2),0)
    endgrp(k,(lx,ty-.10,.825),0);lamp(lx,ty-.3,1.0,2.2,'#9fd0ff',.15)
    mug(-1.05,ty-.3,.81,'#c8553d',.045);cyl(.42,ty-.25,.81,.045,.17,mat('#e8e2d2','gloss'),r2=.055,seg=18);pile(-3.1,ty-.1,.81,4,.3,.22,.045,seed=9);pile(.42,ty+.25,.81,3,.32,.22,.04,seed=12)
    for x,a in((-2.6,4),(-1.5,-6),(-.35,10)):
        box(x,ty-.85,.45,.46,.44,.05,wd,.014,rot=(0,0,a))
        for s in(-.19,.19):tube([(x+s,ty-1.05,0),(x+s,ty-1.08,1.0)],.022,wd2);tube([(x+s,ty-.66,0),(x+s,ty-.66,.46)],.022,wd2)
        for z in(.72,.92):box(x,ty-1.07,z,.42,.028,.09,wd,.012)
    # โซฟายาว หมอน ผ้าห่มพูน เสื้อกันหนาวพาด โคมตั้งพื้นอุ่น
    sx,sy=2.75,.65;sf=mat('#3f6a68','fabric',var=.2,scale=14);box(sx,sy,.14,2.5,.95,.3,sf,.05);box(sx,sy+.42,.3,2.5,.2,.62,sf,.07)
    for s in(-1,1):box(sx+s*1.27,sy,.14,.2,.98,.52,sf,.06)
    for a in(-1.1,1.1):
        for b in(-.38,.38):cyl(sx+a,sy+b,0,.03,.15,wd2,seg=10)
    k=grp();box(0,0,0,.52,.36,.15,mat('#d8d2c2','fabric',var=.1),.07);endgrp(k,(sx+.88,sy-.05,.46),6)
    bm=mat('#a8623c','fabric',var=.22,scale=22);b=.012*math.sin(a2);n1,n2=40,14;vs=[]
    for i in range(n1+1):
        u=i/n1;body=.17*math.exp(-((u-.74)/.17)**2)+.13*math.exp(-((u-.40)/.22)**2)+.10*math.exp(-((u-.09)/.06)**2)+b*math.exp(-((u-.72)/.15)**2)
        for j in range(n2+1):
            v=j/n2;q=math.sin(math.pi*min(1,v*1.25))**.7 if v<.8 else 0;z=.455+.03+body*q+.012*math.sin(u*31+v*9);y=sy+.30-v*.80
            if v>.86:z=.47-(v-.86)*2.6+.02*math.sin(u*22);y=sy-.42-.05*math.sin(u*17)*.4
            vs.append((sx-1.14+u*1.72,y,z))
    mesh(vs,[(i*(n2+1)+j,i*(n2+1)+j+1,(i+1)*(n2+1)+j+1,(i+1)*(n2+1)+j) for i in range(n1) for j in range(n2)],bm,True)
    for q in(.2,.34):tube([(sx-1.14+q*1.72,sy-.47,.44-t*.24) if False else (sx-1.14+q*1.72+.0*t,sy-.485,.42-t*.2) for t in(0,.5,1)],.018,mat('#e8d0a0','fabric',var=0))
    # ฉากกั้นโต๊ะบังหัวโซฟา ไม่เห็นหน้าคนเจ็บ
    for i,(x,rz) in enumerate(((3.58,14),(4.12,-14))):box(x,sy-.72,.05,.58,.05,1.5,mat('#8a7a58','fabric',var=.12,scale=30),.012,rot=(0,0,rz));box(x,sy-.72,1.55,.6,.07,.04,wd2,.01,rot=(0,0,rz))
    fx,fy=1.28,.95;cyl(fx,fy,0,.16,.03,br,seg=28);cyl(fx,fy,0,.014,1.62,br,seg=10);cyl(fx,fy,1.5,.24,.28,mat('#f0c888','emit',emit=1.3 if day else 2.6),r2=.15,seg=32);lamp(fx,fy-.05,1.42,10 if day else 34,'#ffb766',.12)
    # ม้านั่งวางของ กล่องพยาบาล ขวดน้ำ ถ้วย ผ้าพับ
    qx,qy=2.35,-.42;box(qx,qy,.36,.9,.42,.05,wd,.014)
    for a in(-.38,.38):
        for c in(-.15,.15):cyl(qx+a,qy+c,0,.022,.36,wd2,seg=10)
    box(qx-.2,qy,.41,.36,.26,.2,mat('#e6e8ea','gloss',rough=.35,var=.04),.03);rd=mat('#c8382c','gloss',rough=.4);box(qx-.2,qy-.134,.47,.12,.006,.035,rd,0);box(qx-.2,qy-.134,.4275,.035,.006,.12,rd,0);cyl(qx+.12,qy-.05,.41,.034,.2,mat('#9ad4e8','glass'),seg=16);cyl(qx+.12,qy-.05,.61,.018,.03,mat('#2f6fb8','gloss'),seg=12)
    for i in range(3):box(qx+.32,qy,.41+i*.035,.2,.24,.033,mat(('#dfe6ea','#a8c4cc','#dfe6ea')[i],'fabric',var=.08),.012)
    rack(-4.35,.9,0,.6,2.6,6,wd2,seed=21) if False else None
    hanging(3.4,-.6,4.3,.9,0 if day else 9,'#ffc488',.02*math.sin(a2),'#2a3a34',.05,4 if day else 14)
    if day:
        lamp(9,16,7,3.6,'#ffbe8c',0,'SUN',look=(-1.0,-1,.6))
        for a,b_ in W3:lamp((a+b_)/2,Y-.3,2.2,40,'#ffd0b0',(1.4,2.6),'AREA',look=((a+b_)/2,-2,0))
        lamp(0,-5,3.4,60,'#b8ccff',3,'AREA',look=(0,1,1))
    else:
        for a,b_ in W3:lamp((a+b_)/2,Y-.3,2.3,17,'#6f8ef0',(1.4,2.6),'AREA',look=((a+b_)/2+.3,-2,0))
        lamp(-4,-4.2,3.2,26,'#5f7ce0',1.8,'AREA',look=(-2,1,.6));lamp(3.6,-3.8,3.2,16,'#ffb070',1.6,'AREA',look=(2.6,.6,.5))
LAMPS=[('b1',(-2.75,-.26,1.03)),('b2',(-1.35,-.26,1.03)),('b3',(.05,-.26,1.03)),('floor',(1.28,.9,1.62)),('laptop',(-1.7,-.5,.96)),('win1',(-3.1,2.4,2.2)),('win3',(1.3,2.4,2.2)),('sofa',(2.6,.4,.7))]
if __name__=='__main__':run2('u_read',build,(20,0,590,300),LAMPS,thr=6,feather=8)
