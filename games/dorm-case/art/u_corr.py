# ทางเดินหอเจ็ด ชั้นสาม กลางคืน
from blib import *
FL=[1,1,.12,.9,.3,1,1,1]
def build(ph=0):
    scene(cam=(.12,-3.0,1.68),look=(.02,9,1.42),lens=28,sky=('#0b1232','#3c4270',.6),exposure=.55)
    r=random.Random(12);W2=1.75;END=9.6;CH=2.9
    up=mat('#b9b29a','wall',var=.2,scale=1.3);low=mat('#557066','wall',var=.35,scale=2);wd=mat('#6e4a30','wood',var=.35);fr=mat('#3e2a1c','wood',var=.3)
    tiles(-W2,W2,-3.2,END,.42,('#8a8274','#827a6c','#928a7c'),'#48443c',rough=.2,seed=9)
    for s in(-1,1):
        box(s*(W2+.1),3.2,0,.2,13,CH,up,0);box(s*(W2-.005),3.2,0,.012,13,1.05,low,0);box(s*(W2-.01),3.2,1.05,.02,13,.05,fr,0)
    box(0,3.2,CH,2*W2+.4,13,.12,mat('#8f8a7c','concrete',var=.3),0)
    for y in(.4,2.8,5.2,7.6):box(0,y,CH-.14,2*W2,.2,.14,mat('#837e70','concrete',var=.3),.01)
    for x,z in((-1.45,2.76),(-1.33,2.79)):tube([(x,-3,z-.02),(x,END,z-.02)],.018,mat('#44484c','metal'))
    # ประตูห้องสองฝั่ง
    ys=(.55,2.45,4.35,6.25,8.15)
    for s,first in((-1,321),(1,322)):
        for i,yy in enumerate(ys):
            y=yy+(.45 if s>0 else 0);x=s*W2;n=first-i*2-(0 if s<0 else 0)
            dm=mat(r.choice(['#7a5234','#6e482c','#83593a']),'wood',var=.3,scale=2)
            box(x-s*.02,y,0,.06,.92,2.1,dm,.008)
            for dy in(-.49,.49):box(x-s*.035,y+dy,0,.09,.07,2.16,fr,.008)
            box(x-s*.035,y,2.1,.09,1.05,.07,fr,.008)
            for z,h in((.22,.68),(1.12,.75)):box(x-s*.056,y,z,.02,.66,h,dm,.015)
            ball(x-s*.09,y-.33,1.02,.038,mat('#d0b060','metal',rough=.22));box(x-s*.055,y-.33,1.1,.015,.06,.14,mat('#b8bec4','metal'))
            # ป้ายเลขห้อง
            box(x-s*.065,y,1.91,.012,.38,.19,mat('#e8e0c8','wall',var=.05),.004);text(str(n),x-s*.074,y,1.85,.17,mat('#1c2438','wall',var=0),rot=(90,0,-90*s),ext=.001)
            # ช่องลมเหนือประตู บางห้องเปิดไฟ
            lit=(i+(s>0))%3==0
            box(x-s*.01,y,2.24,.03,.8,.34,mat('#ffc878','emit',emit=1.6) if lit else mat('#1c222c','gloss'),0)
            for k in range(4):box(x-s*.04,y,2.26+k*.085,.05,.82,.02,fr,0,rot=(0,s*25,0))
            if lit:box(x-s*.06,y,.004,.05,.8,.012,mat('#ffc070','emit',emit=3),0);lamp(x-s*.35,y,2.35,7,'#ffb45e',.15)
            if r.random()<.5:box(x-s*.068,y+r.uniform(-.15,.15),r.uniform(1.35,1.55),.006,.22,.28,mat(r.choice(['#e8d890','#c9dcc8','#e8c0b8','#d0dce6']),'wall',var=.08),0,rot=(r.uniform(-8,8),0,0))
            # รองเท้าแตะหน้าประตู
            for p in range(r.randint(1,3)):
                c=mat(r.choice(['#3a5a8a','#a8453a','#3a3c42','#c8a040','#4a7a5a','#d8d4c8']),'gloss',rough=.6)
                bx=x-s*(.2+r.random()*.1);by=y+r.uniform(-.35,.4);a=90*s+r.uniform(-25,25)
                for d in(-.075,.075):
                    qy=by+d;box(bx,qy,0,.12,.27,.03,c,.015,rot=(0,0,a));ring(bx,qy,.036,.04,.01,mat('#202226','fabric'),rot=(0,0,0))
    # ตู้เย็นรวม
    fg=mat('#c8ccc4','gloss',rough=.3,var=.15);x,y=-1.42,3.45
    box(x,y,.04,.62,.66,1.5,fg,.05);box(x+.315,y,1.02,.012,.62,.015,mat('#4a5058','wall',var=0),0)
    for z,h in((.62,.3),(1.12,.3)):box(x+.335,y-.24,z,.025,.035,h,mat('#8a9298','metal'),.006)
    for i in range(7):box(x+.316,y+r.uniform(-.18,.22),r.uniform(.3,1.4),.005,r.uniform(.07,.13),r.uniform(.07,.11),mat(r.choice(['#e8d890','#c8553d','#e8e4d8','#4a8ab0']),'wall',var=.05),0)
    paper_y=y-.336;paper(x,paper_y,1.18,.3,.22,'#e8e4d8',3,-4,2)
    for i,c in enumerate(('#3a8a4a','#c86a20','#d8d8d0')):cyl(x-.1+i*.13,y-.05,1.54,.045,.2-i*.02,mat(c,'gloss',rough=.2),r2=.025,seg=12)
    # ถังดับเพลิง
    rd=mat('#b02a22','gloss',rough=.25,var=.15);ex,ey=1.64,1.9
    cyl(ex,ey-.35,.55,.1,.46,rd,seg=24,bev=.04);cyl(ex,ey-.35,1.01,.035,.09,mat('#2a2c30','metal'),seg=12);tube([(ex,ey-.35,1.1),(ex-.12,ey-.42,1.06),(ex-.12,ey-.45,.72)],.016,mat('#17181a','fabric'))
    box(1.735,ey-.35,1.28,.012,.3,.22,mat('#c03028','wall',var=.05),0);text('119',1.724,ey-.35,1.34,.11,mat('#f4f0e8','wall',var=0),rot=(90,0,-90),ext=.001)
    # บอร์ดประกาศ
    box(1.73,4.0-.55,1.2,.04,.9,.75,fr,.008);box(1.705,3.45,1.25,.015,.82,.66,mat('#a87c4c','concrete',var=.45,scale=18),0)
    for i,(dy,z) in enumerate(((-.25,1.58),(.05,1.6),(.28,1.52),(-.22,1.3),(.14,1.29))):box(1.692,3.45+dy,z,.006,.2,.26 if z>1.4 else .2,mat(r.choice(['#e8e4d8','#e8d890','#c9dcc8','#d0dce6']),'wall',var=.05),0,rot=(r.uniform(-7,7),0,0))
    # ของวางทางเดิน: ราวตากผ้า ถังขยะ กล่อง ไม้กวาด
    m=mat('#aab0b6','metal',rough=.3)
    for yy in(5.2,6.0):
        for dx in(-.18,.18):tube([(1.45+dx,yy,0),(1.45,yy,.95)],.014,m)
    for dx,z in((0,.95),(-.09,.55),(.09,.55)):tube([(1.45+dx,5.2,z),(1.45+dx,6.0,z)],.012,m)
    for i in range(3):box(1.45,5.32+i*.27,.5,.03,.22,.46,mat(['#7fa0bc','#d9b98a','#a98aa6'][i],'fabric',var=.1),.005)
    cyl(-1.5,1.55,0,.17,.42,mat('#3a6a5a','gloss',rough=.5,var=.3),r2=.2,seg=24);cyl(-1.5,1.55,.42,.21,.04,mat('#2a4a40','gloss'),seg=24)
    box(1.45,7.2,0,.45,.5,.4,mat('#a8825a','wood',rough=.9,var=.25),.012,rot=(0,0,7));box(1.48,7.2,.4,.34,.38,.28,mat('#96744e','wood',rough=.9,var=.25),.012,rot=(0,0,-10))
    tube([(-1.45,7.15,.05),(-1.72,7.2,1.35)],.018,mat('#9a7448','wood'));box(-1.45,7.15,0,.12,.3,.12,mat('#b89a50','fabric',var=.4,scale=20),.01)
    plant(-1.4,8.95,0,1.5,7);water=mat('#7fb8d8','glass');cyl(1.45,8.9,.45,.16,.4,water,seg=20);box(1.45,8.9,0,.36,.36,.45,mat('#d8d8d0','gloss'),.03)
    clock(0,END-.02,2.62,.17,23,10)
    # ปลายทาง: หน้าต่างบานใหญ่ เมือง ราวบันได ม่าน
    wall(END,-W2,W2,0,CH,up,holes=[(-1.05,.75,1.05,2.3)])
    frame(0,END,.75,2.1,1.55,mat('#cfc8b4','gloss',rough=.5,var=.2),.07,3,1,.12);box(0,END-.1,.66,2.35,.2,.05,fr,.01)
    city(y=22,x0=-8,x1=8,base=-5,hmin=4.8,hmax=8,seed=52,lit=.55,color='#283462');ball(.55,19,3.35,.22,mat('#e8efff','emit',emit=4))
    for i in range(14):ball(r.uniform(-3,3),21,r.uniform(2.6,5),.035,mat('#dfe8ff','emit',emit=5))
    lamp(0,END+.5,1.8,140,'#7f9ce8',1.8,'AREA',look=(0,4,0))
    tube([(-1.45,END-.14,2.45),(1.45,END-.14,2.45)],.02,m)
    cu=mat('#8a4a40','fabric',var=.15,scale=8)
    cloth(-.95,END-.2,2.44,.58,1.9,cu,ph,.2,3,1.0);cloth(1.08,END-.2,2.44,.42,1.9,cu,ph,.13,3,3.2)
    # หลอดไฟเพดาน
    for i,y in enumerate((.9,3.2,5.45,8.0)):
        k=FL[int(ph*8)%8] if i==2 else 1
        cyl(0,y,CH-.07,.11,.07,mat('#c8c4b4','gloss'),seg=20);tube([(0,y,CH-.07),(0,y,CH-.17)],.012,fr)
        cyl(0,y,CH-.24,.04,.07,m,seg=12);ball(0,y,CH-.3,.07,mat('#ffd294','emit',emit=1.5+34*k));lamp(0,y,CH-.44,(26 if i else 16)*k,'#ffb45e',.09)
    lamp(-1,-2.6,2.4,45,'#5f80f0',1.5,'AREA',look=(0,2,.8))
if __name__=='__main__':run('u_corr',build,(226,92,188,168),8,[('bulb1',(0,.9,2.6)),('bulb2',(0,3.2,2.6)),('bulb3_flicker',(0,5.45,2.6)),('bulb4',(0,8,2.6)),('end_window',(0,9.6,1.5))],thr=6,feather=4)
