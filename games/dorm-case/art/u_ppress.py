# โรงพิมพ์พร้อมพิมพ์หลังเกิดเรื่อง: แท่นพิมพ์เก่าล้อหมุน ถาดตัวตะกั่วคว่ำ ตัวพิมพ์หกเป็นแพ แท่นเรียงพิมพ์เจ็ดอันบนชั้น ข่าวตัดแปะ โคมเขียว
from u_s25lib import *
CAM=(.05,-3.7,1.75);LOOK=(.05,1.4,.86)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=26,sky=('#0b1230','#3f3a6c',.8),exposure=1.5,seed=516);r=random.Random(11);pressroom(ph);wd=mat('#6a4a30','wood',rough=.45,var=.3);st=mat('#a8b0b4','metal',rough=.3,var=.25);ink=mat('#101114','gloss',rough=.12,var=.05)
    platen(.10,1.25,0,ph,-14,1,1.12)
    # โต๊ะเรียงพิมพ์ขวา โคมเขียว ถาดเอียงล้น ตัวตะกั่วหกลงพื้นเป็นแพ
    box(2.05,.55,.80,1.45,.72,.05,wd,.012);[box(2.05+a*.66,.55+b*.28,0,.07,.07,.80,wd,.008) for a in(-1,1) for b in(-1,1)];typecase(1.95,.62,.86,-8,.92,.50,11,6,6,12,.6);banker(2.55,.75,.85,1,1,'#2a7a54');lamp(2.40,.45,1.35,34,'#ffe0a0',.15)
    e=typecase(1.12,-.18,.13,24,.95,.58,11,6,9,0,.35);e.rotation_euler=(math.radians(22),math.radians(-16),math.radians(24))
    for i in range(210):
        a=r.gauss(0,1);b=r.gauss(0,1);slug(.62+a*.60-.12*b,-.62+b*.32,.0+.012*(i%4),r.uniform(.8,1.05),rot=(r.choice((0,0,90,12)),r.choice((0,0,90)),r.uniform(0,180)))
    ld=mat('#c0c6ca','metal',rough=.3,var=.15)
    for i,ch in enumerate('รนวย๖๓'):x=-.02+i*.17;y=-1.18+.05*((i*3)%4);slug(x,y,0,2.1,rz=(-14,9,22,-6,15,-20)[i]);thai(ch,x,y-.005,.115,.085,'#14161a',0,(0,0,(-14,9,22,-6,15,-20)[i]))
    # หมึกหก ลูกกลิ้งมือ เลื่อมเงินหนึ่งเม็ด
    mesh([(-.92+.38*math.cos(i*math.tau/36)*(1+.5*fbm(math.cos(i*.174)*2,math.sin(i*.174)*2,1.1,3)),-.60+.20*math.sin(i*math.tau/36)*(1+.5*fbm(math.sin(i*.174)*2,math.cos(i*.174)*2,1.1,5)),.004) for i in range(36)],[tuple(range(36))],ink);cyl(-1.30,-.45,.055,.05,.24,ink,rot=(0,90,20),seg=24);tube([(-1.42,-.49,.055),(-1.55,-.68,.06),(-1.61,-.78,.06)],.014,wd)
    tw=1.5+2.5*max(0,math.sin(a2));ball(-.80,-.66,.010,.016,mat('#f4f8ff','emit',emit=round(tw*2,1)),(1,1,.3));lamp(-.80,-.69,.10,.5*tw,'#dfe8ff',.02)
    # ชั้นแท่นเรียงพิมพ์เจ็ดอัน อันสุดท้ายเงาวับ
    box(.75,2.66,1.72,1.35,.16,.03,wd,.005);[(box(.20+i*.18,2.60,1.75,.05,.10,.30,mat('#26282a','metal',rough=.7,var=.4) if i<6 else mat('#e0e6ea','metal',rough=.12,var=.03),.006),box(.225+i*.18,2.54,1.78,.012,.02,.24,mat('#1a1c1e','metal') if i<6 else mat('#f4f8fa','metal',rough=.1),0)) for i in range(7)]
    # ข่าวตัดแปะสี่ชิ้น วงแดง
    for i in range(4):
        x=-.95+i*.31;z=1.62+.05*(i%2);box(x,2.76,z,.25,.006,.34,mat('#d8ceb0','fabric',var=.12),0,rot=(0,(-4,3,-2,5)[i],0));[box(x,2.754,z+.28-q*.04,.19 if q else .14,.002,.016 if q else .03,mat('#4a4640','wall'),0,rot=(0,(-4,3,-2,5)[i],0)) for q in range(7)];ring(x+.03,2.75,z+.12,.035,.004,mat('#d8282a','gloss'))
    # กองกระดาษ รถเข็น ถังหมึก เก้าอี้ลุง ผ้ากันเปื้อน
    pile(-2.35,-.10,.0,14,.52,.40,.045,('#efe6d0','#d8c8a0','#e8e0cc','#c8b890'),3,.02,6);[cyl(-1.62+.20*i,2.1,0+.0*i,.09,.16,mat(c,'metal',rough=.4),seg=22) for i,c in enumerate(('#c83a3a','#2a2c30','#3a6a9a'))];stool(1.35,.05,'#7a5636',.55,.17);tube([(-3.35,.9,1.7),(-3.25,.9,1.72)],.012,st);cloth(-3.22,.9,1.68,.5,.9,mat('#3a4a6a','fabric',var=.35),ph,.05,2,2)
    # แสงไฟงานลอดหน้าต่าง โคมกลางห้อง
    for i in range(9):ball(1.5+i*.15,6,2.0+.12*math.sin(i*1.2)+.03*math.sin(a2+i),.06,mat(('#ffc573','#ff7a5a','#7ac8ff')[i%3],'emit',emit=7))
    box(2,8,.0,6,.1,5,mat('#241c3a','emit',emit=.5),0);lamp(2.1,3.6,2.1,52,'#ff9a6a',.5,'SPOT',look=(.4,-.6,.2),spot=60);hanging(-.35,.35,3.05,.66,64,'#ffd8a0',.05*math.sin(a2),'#2a6a50',.055,26);lamp(-2.0,-2.6,2.4,24,'#7a94d8',1.6,'AREA',look=(-.4,1,.6))
    [ball(-2+(i*.71%4.2),-.8+(i*.43%2.6),.7+(i*.37%1.7)+.05*math.sin(a2+i),.0045,mat('#ffe8c0','emit',emit=1.5)) for i in range(34)]
LAMPS=[('lamp',(-.35,.35,2.3)),('bank',(2.45,.65,1.25)),('sequin',(-.80,-.66,.02)),('win',(2.05,2.8,1.7)),('wheel',(.8,1.2,.9)),('stick7',(1.28,2.6,1.9))]
if __name__=='__main__':run2('u_ppress',build,(0,0,640,384),LAMPS,thr=6,feather=4)
