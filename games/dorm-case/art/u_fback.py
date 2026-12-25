# บันไดหลัง: มองขึ้นไปตามขั้น ช่องแสงสูงบนชานพัก แดดบ่ายตกพาดขั้นบันได ราวเหล็ก ตะกร้าผ้าของห้องเสื้อผ้า ผนังกระเบื้องครึ่งล่าง
from u_s36lib import *
CAM=(-.15,-3.2,1.55);LOOK=(.0,2.4,1.85)
def build(ph=0,day=True):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=25,sky=('#a8c8e4','#fff0d0',1.0),exposure=.95,seed=1202);r=random.Random(8);hroom(-1.75,1.75,5.4,4.9,-4.2,holes=[(-.95,2.95,.95,4.35)],seed=71,floor=('#8f8a78','#6a736a','#86806e'),wains=1.15,ceil=1,rough=.24);frame(0,5.35,2.95,1.9,1.4,mat('#5a6a62','wood',var=.3),.06,4,2,.1)
    cs=mat('#b4ab92','concrete',var=.30,scale=2.2);ns=mat('#6a655a','concrete',var=.25);gm=mat('#7f9f92','tile',var=.2)
    # ขั้นบันได 11 ขั้น ชานพัก
    n=11;rs=.165;dp=.30;y0=.55
    for i in range(n):box(-.12,y0+i*dp+.6,0,2.75,dp+1.2 if i==n-1 else dp+.02,(i+1)*rs,cs,.008);box(-.12,y0+i*dp+.462,(i+1)*rs-.03,2.75,.05,.034,ns,.004)
    top=n*rs;box(0,y0+n*dp+.9,0,3.5,1.9,top,cs,.006)
    # ขอบบันไดกับราวเหล็ก
    ir=mat('#3f5a52','metal',rough=.4,var=.35);wd=mat('#7a4e30','wood',rough=.28,var=.3)
    for q in(-1.42,1.18):
        pts=[(q,y0+.45+i*dp,.92+(i+1)*rs) for i in range(-1,n)];tube(pts,.030,wd);[tube([(q,y0+.45+i*dp,(i+1)*rs-.02),(q,y0+.45+i*dp,.92+(i+1)*rs)],.011,ir) for i in range(0,n)];cyl(q,y0+.45-dp,0,.045,.98,ir,seg=16);ball(q,y0+.45-dp,1.03,.06,wd)
    # แดด
    lamp(-3.0,15,12.0,9.5,'#ffe6b4',.1,'SUN',look=(.25,2.0,.6));ray((-.9,5.3,4.3),(.9,5.3,4.3),(1.05,-4.6,-3.6),4,'#fff0c8',1.0,.06,ph,(0,0,-1.25))
    vent(1.73,1.05,2.75,.95,1.15,-90,'#fff2d0',11,4);hspot(1.55,.98,3.45,-.55,2.7,.95,640,'#ffdf9c',34,.03);ray((1.68,.60,3.85),(1.68,1.50,3.85),(-2.35,1.75,-2.75),4,'#fff0c4',1.0,.12,ph+.4,(0,0,-.95))
    # ประตูเล็กบนชานพักด้านซ้าย ตะกร้าผ้า กองผ้า ถังไม้ถูพื้น
    box(-1.70,4.65,top,.06,.86,1.95,mat('#6a8478','wood',rough=.4,var=.35),.012);box(-1.655,4.98,top+.95,.03,.05,.14,mat(BRS,'metal',rough=.25),.008)
    bk=mat('#b88a54','fabric',rough=.8,var=.35,scale=14);cyl(.78,.52,0,.27,.44,bk,seg=30,r2=.32);ring(.78,.52,.44,.32,.02,bk,rot=(0,0,0));cols=('#d8d4c4','#a8b4a8','#7a3a3a','#e8e4d8','#5a6a7a');[ball(.78+r.uniform(-.13,.13),.52+r.uniform(-.12,.12),.45+.05*(i%3),.15,mat(cols[i%5],'fabric',var=.2),(1.15,1.0,.55)) for i in range(6)];cloth(.78-.05,.52-.31,.50,.34,.34,mat('#e8e4d8','fabric',var=.12),ph,.02,3,2)
    cyl(-1.05,.62,0,.16,.30,mat('#4a7aa0','gloss',rough=.4),seg=26,r2=.19);tube([(-1.07,.64,.12),(-1.36,.80,1.45)],.014,wd);hanging(0,-.6,4.9,1.75,0,'#ffe0b0',.05*math.sin(a2),'#2f5a4a',.05,0)
    cables(-1.62,5.25,2.2,4.8,4,.03,2,a2);[box(r.uniform(-1.4,1.3),r.uniform(-1.6,.6),.004,.05,.08,.002,mat('#8a7a4a','fabric',var=.3),0,rot=(0,0,r.uniform(0,180))) for _ in range(12)]
    motes(ph,54,-1.0,1.5,-.4,4.6,.6,3.9,'#fff0cc',1.7);lamp(0,-3.4,3.2,34,'#ffe8d0',1.4,'AREA',look=(0,2,1.2))
LAMPS=[('win',(0,5.3,3.65)),('step',(.35,2.4,1.1)),('mid',(.4,3.4,2.4)),('foot',(.4,.3,.3))]
if __name__=='__main__':run2('u_fback',build,(0,0,640,384),LAMPS,thr=6,feather=4)
