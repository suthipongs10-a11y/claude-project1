# ประตูตู้เปิด: มองจากข้างในออกไป ฝน ไฟโซเดียม คนถือไฟฉายมือถือ กับหมาสองตัวรออยู่ท้ายรถ
from u_f2lib import *
from u_box import shellbox
CAM=(-.12,4.0,1.45);LOOK=(.05,-3,1.02)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=25,sky=('#0a1434','#4a4470',.9),exposure=.75,seed=84);r=random.Random(4)
    # ในตู้: ผนัง พื้น เพดาน (ท้ายรถอยู่ y=0 ข้างนอกอยู่ฝั่งลบ)
    w=mat('#7d8890','metal',rough=.45,var=.3,scale=2);w2=mat('#5e686e','metal',rough=.45,var=.35,scale=2);hw=1.12;H_=2.3
    for s in(-1,1):
        box(s*(hw+.04),2.5,0,.06,5,H_,w,0);[box(s*hw,.1+i*.22,0,.045,.10,H_,w2,.012) for i in range(22)];[box(s*(hw-.05),2.5,z,.05,5,.09,mat('#8a6a48','wood',var=.35),.008) for z in(.55,1.25)]
    planks(-hw-.1,hw+.1,0,5,('#6a4e38','#5c4432','#785c44'),.19,rough=.35);box(0,2.5,H_,2*hw+.3,5,.05,w,0);[box(0,.3+i*.6,H_-.06,2*hw,.06,.06,w2,.006) for i in range(8)]
    st=mat('#b0b8bc','metal',rough=.28,var=.2);[box(s*(hw-.0),.02,-.05,.10,.10,H_+.1,st,.012) for s in(-1,1)];box(0,.02,H_-.08,2*hw,.10,.12,st,.012);box(0,.02,-.12,2*hw,.12,.12,st,.012)
    for s in(-1,1):
        k=grp();box(s*.5,0,0,1.02,.05,H_-.1,mat('#dfe3e2','gloss',rough=.35,var=.15),.01);[cyl(s*q,.06,.0,.017,H_-.12,st,seg=14) for q in(.25,.72)];[box(s*(.13+i*.25),.035,.10,.13,.03,H_-.32,mat('#c4cac8','gloss',var=.25),.012) for i in range(4)];endgrp(k,(s*(hw+.02),-.02,0),s*-112)
    C=('#c8a86a','#bfa062','#d2b478')
    for s in(-1,1):
        for q,(y,n) in enumerate(((.75,4),(1.45,6),(2.15,7))):[sack(s*(.78+r.uniform(-.03,.03)),y+r.uniform(-.03,.03),i*.155,90+r.uniform(-7,7),C[(i+q)%3],i+q*9+int(s*50)+60,.56,.66,.17,['#8a3b32','#2f5d78'][q%2]) for i in range(n)]
    # ข้างนอก: พื้นต่ำกว่าพื้นตู้ 1 เมตร
    g=grp();wet(-12,12,-16,0,ph,((-.6,-2.4,1.6,.6),(2.0,-3.6,1.4,.5),(-2.8,-4.2,1.3,.4)),seed=3)
    person(.06,-1.35,.42,0,1.10,'#3a4680','#26304a','#1c1410',arm=1,torch=1,skin='#d09a78',face=1)
    box(.06,-1.35,0,.62,.46,.42,mat('#8a6a44','wood',rough=.6,var=.35),.015);None
    dog(-.52,-.62,.78,188,'#b0824e',1.1,wag=math.sin(a2*2));dog(.60,-.75,.80,170,'#3a322c',1.05,wag=math.sin(a2*2+1),ear=0,face_='#c8b49a')
    box(-.52,-.66,0,.5,.7,.78,mat('#5a6068','concrete'),.02);box(.60,-.75,0,.5,.7,.80,mat('#5a6068','concrete'),.02)
    for x,y,h in((-3.0,-4.6,5.2),(3.4,-6.4,5.2)):
        s=1 if x<0 else -1;m=mat('#5a6068','metal',rough=.5,var=.3);cyl(x,y,0,.07,h,m,seg=16);tube([(x,y,h-.05),(x+s*.5,y,h+.12),(x+s*1.0,y,h+.05)],.04,m);box(x+s*1.1,y,h-.055,.42,.2,.05,mat('#ffb04a','emit',emit=30),.02);lamp(x+s*1.1,y,h-.12,900,'#ff9a38',.14,'SPOT',look=(x*.2,-1.5,0),spot=120)
    city(16,-22,22,-3,7,15,9,.22,'#1a2444');[o.__setattr__('location',o.location) for o in ()]
    drizzle(420,ph,(-5,5),(-8,-.5),6.0,2,.5,.04,.003);endgrp(g,(0,0,-1.02),0)
    for o in list(bpy.data.objects):
        pass
    # เมืองอยู่ฝั่งลบ: กลับด้าน
    lamp(.27,-.80,.42,9,'#f4f8ff',.03);lamp(.27,-.78,.42,190,'#eef4ff',.03,'SPOT',look=(-.05,3,.4),spot=64)
    lamp(0,-3.4,3.6,420,'#ffa860',1.6,'AREA',look=(0,1.5,.2));lamp(0,3.8,2.0,7,'#6a88ff',1.0,'AREA',look=(0,0,.6));lamp(0,-7,3,120,'#7a90ff',4,'AREA',look=(0,-2,0))
    [mist_card(-3+i*2.4+.25*math.sin(a2+i),-6.0-i*.3,.4,5,2.2,'#e0a070',.16,.8,i) for i in range(3)]
LAMPS=[('torch',(.27,-.83,.42)),('lampL',(-1.9,-4.6,4.1)),('lampR',(2.3,-6.4,4.1))]
if __name__=='__main__':run2('u_open',build,(0,0,640,370),LAMPS,thr=6,feather=4)
