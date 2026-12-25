# ในห้องเก็บเลือดเก่า: ชั้นเหล็กสองข้างเต็มขวดแก้วเปล่า คอยล์เย็นบนเพดานที่หยุดทำงาน ประตูหนาเปิดออก แสงจากทางเดินทอดเข้ามา
from u_s36lib import *
CAM=(-.25,-2.35,1.45);LOOK=(.08,3.2,1.12)
def build(ph=0,day=True):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=24,sky=('#0a0f12','#141c20',.12),exposure=1.35,seed=1204);r=random.Random(11);hroom(-1.75,1.75,3.6,2.5,-3.2,seed=91,holes=[(-.62,0,.62,2.05)],mint=('#c4ccc0','#b4c0b6','#ccd2c4'),pl='#b8bcae',floor=('#7a7e76','#6a706a','#74786f'),wains=2.3,rough=.16,pe=0)
    st=mat('#a4acac','metal',rough=.32,var=.4);dk=mat('#1a1c1e','gloss',rough=.5);rs=mat('#7a5a40','metal',rough=.6,var=.5)
    # ประตูเปิดออกไปทางเดิน
    [box(q*.70,3.62,0,.16,.30,2.14,st,.012) for q in(-1,1)];box(0,3.62,2.05,1.56,.30,.16,st,.012);k=grp();colddoor(0,0,0,1.18,2.0,0);e=endgrp(k,(-.62,3.85,0),0);bpy.ops.object.select_all(action='DESELECT') if False else None
    e.location=(-1.42,4.45,0);e.rotation_euler[2]=math.radians(96)
    wall(7.2,-3,3,0,2.7,mat('#8a9484','wall',var=.35));tiles(-3,3,3.6,7.2,.46,('#6e7268','#565e58','#686c62'),'#2e302e',rough=.15,seed=3);box(0,5.4,2.7,6,3.8,.1,mat('#7a776a','concrete',var=.3),0);[box(q*2.6,5.4,0,.1,3.8,2.7,mat('#7f9a8c','tile',var=.25),0) for q in(-1,1)]
    hspot(1.3,6.8,2.4,-.15,1.0,.1,620,'#ffe8bc',46,.05);ray((-.58,3.55,2.0),(.58,3.55,2.0),(-.55,-3.4,-1.75),4,'#fff0cc',1.0,.065,ph,(0,0,-.75));lamp(0,5.2,2.4,60,'#ffeccc',.5)
    # ชั้นสองข้าง ขวดแก้วเปล่า กล่องโลหะ
    gc=[mat(c,'gloss',rough=.08,var=.08) for c in('#6a8a86','#8aa49a','#5a7472','#8a6a48')];cp=mat('#b0483a','gloss',rough=.4);lb=mat('#d8d0b8','fabric',var=.2)
    for q in(-1,1):
        for y in(-1.5,.5,2.5):[tube([(q*xx,y,0),(q*xx,y,2.15)],.017,st) for xx in(1.18,1.66)]
        for j in range(4):
            z=.22+j*.52;box(q*1.42,.5,z,.52,4.1,.022,st,.004);y=-1.4
            while y<2.45:
                if r.random()<.30:
                    w=r.uniform(.26,.36);box(q*1.42,y+w/2,z+.022,.34,w,r.uniform(.14,.24),mat(('#8a9490','#7a8a94','#a09a86')[r.randrange(3)],'metal',rough=.4,var=.4),.01);y+=w+.05
                else:
                    g=gc[r.randrange(4)];h=r.uniform(.19,.27);cyl(q*(1.27+r.uniform(-.02,.03)),y+.055,z+.022,.046,h,g,seg=18);cyl(q*1.27,y+.055,z+.022+h,.020,.045,g,seg=12);
                    if r.random()<.5:cyl(q*1.27,y+.055,z+.064+h,.024,.022,cp,seg=12)
                    if r.random()<.5:cyl(q*1.55,y+.055,z+.022,.046,h*.95,gc[r.randrange(4)],seg=16)
                    y+=.118
    # คอยล์เย็น พัดลมสองใบหยุดนิ่ง หลอดในกรง
    box(0,1.35,2.10,1.55,.52,.36,mat('#98a29e','metal',rough=.45,var=.45),.02)
    for q in(-1,1):cyl(q*.38,1.09,2.28,.145,.03,dk,rot=(90,0,0),seg=30);[ring(q*.38,1.065,2.28,rr,.004,st) for rr in(.05,.10,.145)];[box(q*.38+math.cos(a)*.07,1.075,2.28+math.sin(a)*.07,.11,.006,.045,rs,.002,rot=(0,-math.degrees(a),0)) for a in(.4+q,2.0+q,3.6+q,5.2+q)]
    v=.55+.45*max(0,math.sin(a2*2))*max(0,math.sin(a2+1));ball(0,.05,2.36,.055,mat('#e8f4e4','emit',emit=round(5*v,2)));[ring(0,.05,2.36,.085,.004,dk,rot=(0,q,0)) for q in(0,90)];ring(0,.05,2.36,.085,.004,dk);cyl(0,.05,2.42,.05,.08,st,seg=18);lamp(0,.05,2.22,22*v,'#d8f0e0',.08)
    # ลังล้ม ผ้าใยขาวพาดชั้น ไอเย็นบางๆ ที่พื้น
    crate(.95,-.35,0,.46,.36,.30,-16,'#8a7250',3);box(-.88,.55,0,.36,.30,.24,mat('#8a9490','metal',rough=.4,var=.4),.012,rot=(0,0,14))
    motes(ph,58,-.9,.9,-.8,3.4,.3,2.0,'#fff0d0',1.7);[mist_card(-.2+.12*math.sin(a2+i),.9+i*.8,.22,1.9,.42,'#d8e4dc',.20,.5,seed=i,scale=.8) for i in range(3)];lamp(0,-2.6,2.2,18,'#c8dcd8',1.0,'AREA',look=(0,1.5,.8))
LAMPS=[('bulb',(0,.05,2.36)),('door',(0,3.6,1.2)),('floor',(-.15,1.0,.05)),('coil',(0,1.1,2.28))]
if __name__=='__main__':run2('u_fcold',build,(0,0,640,384),LAMPS,thr=6,feather=4)
