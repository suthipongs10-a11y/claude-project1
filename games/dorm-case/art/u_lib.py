# หอสมุด: ตู้ล็อกเกอร์เหล็ก ชั้นหนังสือ โต๊ะอ่านโคมเขียว
from blib import *
def shelf(x,w,y,seed):
    wd=mat('#5a3a22','wood',var=.35);box(x,y+.18,0,w,.03,3.1,mat('#2a1a10','wood',var=.2),0)
    for dx in(-w/2,w/2):box(x+dx,y,0,.07,.38,3.1,wd)
    for i,z in enumerate((.08,.56,1.04,1.52,2.0,2.48,3.06)):
        box(x,y,z,w,.38,.045,wd,.006)
        if i<6:
            books(x-w/2+.05,x+w/2-.05,y,z+.045,.38,.24,seed*11+i,.07)
            r=random.Random(seed+i*7)
            if r.random()<.3:box(x+r.uniform(-.3,.3),y-.17,z+.005,.1,.008,.04,mat('#e8e0c8','wall',var=0),0)
    box(x,y-.02,3.1,w+.14,.44,.09,wd,.02)
def build(ph=0):
    scene(cam=(0,-5.6,2.05),look=(0,0,1.42),lens=32,sky=('#0b1028','#2a3050',.4),exposure=.8)
    pl=mat('#6a6050','wall',var=.2,scale=1.5);wall(1.4,-5,5,0,4.3,pl);planks(-5,5,-2.4,1.4,('#6a4a30','#5a3c26','#765236'))
    # ล็อกเกอร์เหล็กเล็ก
    fr=mat('#3c4648','metal',rough=.45,var=.3);x0,z0=-3.72,.12;cw,ch=.52,.46
    box(x0+cw*3,1.2,0,cw*6+.08,.36,z0,fr);box(x0+cw*3,1.2,z0+ch*6,cw*6+.1,.4,.07,fr)
    r=random.Random(6)
    for i in range(6):
        for j in range(6):
            cx=x0+cw*(i+.5);z=z0+ch*j;dm=mat(r.choice(['#77908e','#70898a','#7f9692','#6c8280']),'metal',rough=.42,var=.25,scale=5)
            box(cx,1.2,z,cw,.34,ch,fr,0);box(cx,1.0,z+.018,cw-.045,.035,ch-.036,dm,.01)
            for k in range(3):box(cx,.979,z+ch-.09-k*.035,cw*.45,.005,.012,fr,0)
            box(cx-.03,.975,z+.17,.17,.006,.1,mat('#d8d0b8','wall',var=.1),0);text(str((5-j)*6+i+39),cx-.03,.968,z+.19,.08,mat('#22242a','wall',var=0))
            cyl(cx+.17,.97,z+.2,.028,.03,mat('#c8b068','metal',rough=.3),rot=(90,0,0),seg=14)
            if r.random()<.12:paper(cx-.08,.97,z+.04,.14,.1,'#e8d070',2,r.uniform(-9,9),i*9+j)
    # ชั้นหนังสือ
    shelf(.55,1.55,1.18,2);shelf(2.2,1.55,1.18,3);shelf(3.85,1.55,1.18,4)
    thai('ล็อกเกอร์ฝากของ',-2.25,1.36,3.1,.17,'#efe4c4',.25)
    thai('กรุณางดใช้เสียง',1.4,.95,3.23,.13,'#efe4c4',.2)
    # บันไดเลื่อนชั้น
    w=mat('#8a6038','wood',var=.3)
    for x in(3.05,3.52):tube([(x,.45,0),(x,.92,2.45)],.028,w)
    for i in range(1,8):t=i/8;tube([(3.05,.45+.47*t,2.45*t),(3.52,.45+.47*t,2.45*t)],.022,w)
    # โต๊ะอ่านกับโคมเขียว
    top=mat('#6e4426','wood',var=.3,rough=.3);x=.75;y=-.45
    box(x,y,.74,2.7,.95,.07,top,.018);box(x,y,.66,2.5,.8,.08,mat('#4a2e1a','wood',var=.3))
    for dx in(-1.22,1.22):
        for dy in(-.36,.36):cyl(x+dx,y+dy,0,.05,.68,mat('#4a2e1a','wood',var=.3),r2=.065,seg=14)
    br=mat('#c49a48','metal',rough=.25,var=.1);fl=1+.07*math.sin(ph*4*math.pi)*math.sin(ph*2*math.pi+1)
    cyl(.55,-.3,.81,.17,.035,br,bev=.008);cyl(.55,-.3,.84,.022,.4,br,seg=12);cyl(.55,-.3,1.22,.035,.06,br,seg=12)
    cyl(.55,-.3,1.25,.14,.6,mat('#1f7a54','gloss',rough=.12,var=.15),rot=(0,90,0),seg=28,bev=.04);box(.55,-.34,1.12,.5,.14,.015,mat('#ffe2a8','emit',emit=7*fl),0)
    lamp(.55,-.36,1.1,26*fl,'#ffb860',(.46,.12),'AREA',look=(.55,-.4,0));lamp(.55,-.6,1.2,8*fl,'#ffb860',.1)
    # หนังสือเปิด หน้าหนึ่งพลิก
    pg=mat('#e8e0c8','wall',var=.05,scale=12);ink=mat('#55586a','wall',var=0)
    for s in(-1,1):
        box(-.08+s*.19,-.58,.82,.37,.46,.03,pg,.012,rot=(0,s*-4,0))
        for i in range(11):box(-.08+s*.19,-.77+i*.036,.853,.27,.006,.002,ink,0)
    box(-.08,-.58,.81,.8,.5,.012,mat('#5a2a28','fabric',var=.2),.004)
    t=max(0,math.sin(ph*math.pi))**2;a=t*1.9+.14
    for k in range(6):
        u0,u1=k/6,(k+1)/6;P=lambda u:(-.08+math.cos(a*(.55+.45*u))*u*.37,.87+math.sin(a*(.55+.45*u))*u*.37)
        (xa,za),(xb,zb)=P(u0),P(u1);me=bpy.data.meshes.new('pg');me.from_pydata([(xa,-.81,za),(xb,-.81,zb),(xb,-.35,zb),(xa,-.35,za)],[],[(0,1,2,3)]);me.materials.append(pg);bpy.context.collection.objects.link(bpy.data.objects.new('pg',me))
    pile(1.55,-.35,.81,5,.36,.27,.045,None,3,.025,12);pile(1.75,-.75,.81,2,.3,.22,.035,None,5);box(1.1,-.72,.813,.25,.34,.01,pg,0,rot=(0,0,-14));tube([(1.02,-.84,.83),(1.2,-.68,.83)],.01,mat('#2a3a6a','gloss'))
    ring(-.75,-.6,.815,.06,.006,br,rot=(0,0,0));ring(-.6,-.6,.815,.06,.006,br,rot=(0,0,0));mug(-.8,-.2,.81,'#d8d0bc',.05)
    for x,y,a in((-.1,-1.15,6),(1.45,-1.1,-12)):
        c=mat('#5a3820','wood',var=.3);box(x,y,.46,.46,.42,.05,c,.012,rot=(0,0,a));box(x,y-.2,.95,.46,.04,.13,c,.02,rot=(0,0,a))
        for dx in(-.19,.19):
            tube([(x+dx,y-.2,0),(x+dx,y-.2,1.05)],.026,c);tube([(x+dx,y+.17,0),(x+dx,y+.17,.46)],.026,c)
    # รถเข็นคืนหนังสือ
    m=mat('#56656e','metal',var=.3)
    for dx in(-.45,.45):
        for dy in(-.18,.18):tube([(2.85+dx,-.1+dy,.1),(2.85+dx,-.1+dy,1.0)],.022,m);ball(2.85+dx,-.1+dy,.07,.07,mat('#14161a','fabric',var=0))
    for z in(.28,.72):box(2.85,-.1,z,1.0,.42,.035,m);books(2.4,3.3,-.1,z+.035,.32,.26,int(z*50),.04)
    plant(-3.85,.3,0,2.0,4,'#6a5848')
    clock(-.45,1.37,3.15,.2,20,45)
    paper(-.52,1.37,1.75,.3,.44,'#e8e2d0',7,-2,8,'#a83a30');paper(-.5,1.37,1.15,.34,.26,'#c9d8c4',4,3,9,'#3a6a9a')
    # โคมเพดาน
    for x in(-2.4,2.2):hanging(x,.1,4.2,1.12,30,'#ffc878',0,'#2a3a34',.06,25)
    lamp(-4,-2,3,60,'#6f8ae0',1.6,'AREA',look=(-2,1,.8));lamp(4.5,-1.5,3.2,45,'#7f9ce8',1.2,'AREA',look=(2.5,1,1.2))
if __name__=='__main__':run('u_lib',build,(264,192,112,96),8,[('green_lamp',(.55,-.34,1.12)),('pendant_l',(-2.4,.1,3.1)),('pendant_r',(2.2,.1,3.1))],thr=5,feather=10)
