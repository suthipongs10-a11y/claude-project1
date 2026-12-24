# ไฟท้าย: รถตู้ทึบวิ่งออกถนนใหญ่กลางฝน น้ำกระเซ็น ไฟถนนไหลผ่าน แสงแดงบนพื้นเปียก
from u_f2lib import *
CAM=(-1.35,-6.6,1.15);LOOK=(.35,3,1.75)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=26,sky=('#060b1e','#3a3460',.8),exposure=1.0,seed=87);r=random.Random(9)
    wet(-14,14,-9,60,ph,(),seed=6,asp='#2f343b',rough=.14)
    # เส้นถนนไหลเข้าหากล้อง ลูปหนึ่งช่วง
    w=mat('#e8e0c0','wall',var=.3,scale=4);P=4.0
    for i in range(-3,14):box(-2.1,i*P-ph*P,.0,.13,1.9,.008,w,0)
    box(3.0,25,.0,.12,70,.008,mat('#e0b040','wall',var=.3),0);box(-7.6,25,.0,.12,70,.008,w,0)
    bob=.02*math.sin(a2*2);k=grp();truck('#cfd4d2','#c4cac8',0,4.2);endgrp(k,(.55,.4,bob),-1.5)
    # น้ำกระเซ็นจากล้อ
    m=mat('#c8d8f0','emit',emit=.5)
    for i in range(170):
        q=(r.random()+ph)%1;s=r.choice((-1,1));x=.55+s*(.85+r.uniform(-.2,.2))+s*q*r.uniform(.1,.9);y=1.0-q*r.uniform(1.5,4.2);z=.08+r.uniform(.4,1.3)*q*(1-q)*2.2;ball(x,y,z,.012*(1.2-q),m,(1,2.6,1))
    [mist_card(.55+s*.9,-.6-1.2*((ph+i/3)%1),.35+.2*((ph+i/3)%1),1.6+1.4*((ph+i/3)%1),1.0,'#d86a60',.40*math.sin(math.pi*((ph+i/3)%1)),.8,i+int(s)) for s in(-1,1) for i in range(3)]
    # เสาไฟริมทาง ไหลผ่านทีละต้น
    st=mat('#4a525a','metal',rough=.5);S_=8.0
    for i in range(-1,7):
        y=i*S_-ph*S_+2
        for s in(-1,1):
            x=4.6 if s>0 else -8.6;cyl(x,y,0,.07,5.6,st,seg=12);tube([(x,y,5.55),(x-s*1.4,y,5.8)],.04,st);box(x-s*1.5,y,5.74,.45,.2,.06,mat('#ffb85a','emit',emit=28),.02)
            if 0<y<26:lamp(x-s*1.5,y,5.6,230*min(1,y/3)*min(1,(26-y)/4),'#ffa04a',.2)
    # ราวกั้น ป้ายสะท้อนแสง ต้นไม้เงาดำ เมือง
    for s,x in((1,4.1),(-1,-8.2)):
        box(x,25,.55,.05,70,.22,mat('#9aa4aa','metal',rough=.35,var=.3),.01)
        for i in range(-2,16):y=i*2.0-ph*2.0;box(x,y,0,.08,.08,.6,st,0);box(x-s*.05,y,.62,.01,.09,.09,mat('#ff8a30','emit',emit=2.2),0)
    for i in range(9):
        y=6+i*5-ph*5
        if y<44:
            for s in(-1,1):x=s*(9.5+(i%3))+(0 if s>0 else -3);yy=y+(0 if s>0 else 2);cyl(x,yy,0,.13,2.2,st,seg=10);[leaves(x+a,yy,b,1.5,1.1,420,.16,('#16261f','#1b3026','#101c18'),i%5+q,0) for q,(a,b) in enumerate(((-.7,2.4),(.7,2.6),(0,3.4)))]
    city(56,-34,34,-3,9,20,11,.28,'#121a34');drizzle(420,ph,(-6,5.5),(-4,10),6.0,3,.42,-.02,.0026)
    # แสงไฟหน้ารถคันที่ตามอยู่ (เรา)
    lamp(-1.9,-6.4,1.0,520,'#fff0d0',.12,'SPOT',look=(.4,1,1.1),spot=52);lamp(0,-7,4,70,'#7a8cff',3,'AREA',look=(0,1,1))
    [ball(-4.6+q*.62,30-22*ph,.72,.10,mat('#fff4d8','emit',emit=34)) for q in(0,1)]
LAMPS=[('tl',(-.35,.3,.84)),('tr',(1.45,.3,.84))]
if __name__=='__main__':run2('u_tail',build,(0,0,640,384),LAMPS,thr=7,feather=4)
