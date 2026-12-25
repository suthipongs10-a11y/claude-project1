# มุมพนักงานสัมภาระ: ผนังตาชั่งสปริงแขวนเรียงแกว่งพร้อมกัน ตุ้มเหล็กเรียงขนาด ตาชั่งแป้น ป้ายผูกของ เป้ผ้าใบ โคมต่ำ
from u_s30lib import *
from u_s26lib import motes
CAM=(-.35,-2.35,1.62);LOOK=(.05,1.6,1.20)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=('#7ab0e0','#f8dcb8',1.0) if day else ('#0a1430','#2a3a68',.8),exposure=.50 if day else 1.05,seed=954);r=random.Random(2);wd=mat('#6a4a34','wood',rough=.6,var=.35);w2=mat('#8a6446','wood',rough=.5,var=.3);st=mat('#9aa2a4','metal',rough=.3,var=.25);br=mat('#c89a44','metal',rough=.24,var=.2);ir=mat('#2c3032','metal',rough=.5,var=.35);gn=mat('#3a6a54','gloss',rough=.4,var=.2)
    planks(-1.8,1.8,-3,2.2,('#5a4636','#4e3c2e','#66503c'),.20,4,0,.65);[box(0,2.05,j*.19,3.6,.05,.178,(wd,mat('#745238','wood',rough=.6,var=.35))[j%2],.006) for j in range(15)];[box(q*1.72,-.4,j*.19,.05,5,.178,(wd,w2)[j%2],.006) for q in(-1,1) for j in range(15)];box(0,-.4,2.72,3.6,5,.05,mat('#4a3a2e','wood',var=.3),0)
    # คานแขวนตาชั่งสปริง
    tube([(-1.55,1.86,2.32),(1.45,1.86,2.32)],.020,ir);sw=.10*math.sin(a2)
    for i in range(8):
        x=-1.32+i*.36;l=.10+.05*(i%3);s=.030+.008*(i%3);b=sw*(1+.2*math.sin(i));k=grp();ring(0,0,-.02,.026,.006,ir);tube([(0,0,-.045),(0,0,-l)],.004,ir);cyl(0,0,-l-.02-.11,.105,.05,(gn,br,mat('#a83a30','gloss',rough=.4))[i%3],rot=(90,0,0),seg=36,bev=.008);cyl(0,-.028,-l-.13,.088,.006,mat('#f2ead4','gloss',rough=.3),rot=(90,0,0),seg=36);[box(math.sin(j*math.tau/16)*.074,-.034,-l-.13+math.cos(j*math.tau/16)*.074-.004,.004,.003,.009,ir,0) for j in range(16)];t=.35*math.sin(a2+i)+i;tube([(0,-.036,-l-.13),(.06*math.sin(t),-.036,-l-.13+.06*math.cos(t))],.003,mat('#c02a20','gloss'));tube([(0,0,-l-.235),(0,0,-l-.31)],.005,ir);tube([(0,0,-l-.31),(.030,0,-l-.335),(.022,0,-l-.375),(-.012,0,-l-.385),(-.026,0,-l-.36)],.006,st);e=endgrp(k,(x,1.86,2.31));e.rotation_euler[1]=b
    # ชั้นตุ้มเหล็ก
    box(-.62,1.90,1.22,1.6,.26,.045,w2,.008);x=-1.32
    for i,s in enumerate((.050,.062,.076,.0,.108,.128)):
        if s:cyl(x,1.86,1.265,s,s*1.25,ir,seg=30,bev=.008);cyl(x,1.86,1.265+s*1.25,s*.40,s*.35,ir,seg=20);ring(x,1.86,1.265+s*1.85,s*.34,s*.12,ir)
        else:cyl(x,1.86,1.2655,.092,.002,mat('#b89470','wood',var=.2),seg=30)
        x+=.19+.045*i*.8
    # โต๊ะ ตาชั่งแป้นมีเสา
    box(.05,1.30,.78,2.7,.72,.05,w2,.012);[box(q*1.2+.05,1.30,0,.09,.62,.78,wd,.01) for q in(-1,1)]
    k=grp();box(0,0,0,.52,.36,.09,gn,.02);box(0,0,.09,.46,.32,.025,st,.008);cyl(.0,.20,0,.03,.62,gn,seg=18);cyl(0,.16,.66,.165,.07,gn,rot=(90,0,0),seg=40,bev=.01);cyl(0,.118,.66,.142,.008,mat('#f6eed8','gloss',rough=.3,emit=.08),rot=(90,0,0),seg=40);[box(math.sin(j*math.tau/20)*.122,.110,.66+math.cos(j*math.tau/20)*.122-.005,.005,.003,.012,ir,0) for j in range(20)];t=.8+.05*math.sin(a2*2);tube([(0,.106,.66),(.10*math.sin(t),.106,.66+.10*math.cos(t))],.004,mat('#c02a20','gloss'));box(.02,-.02,.115,.26,.20,.15,mat('#b8895a','fabric',var=.15),.012);tube([(.02-.13,-.02,.268),(.02+.13,-.02,.268)],.006,mat('#e8dcc0','fabric'));tube([(.02,-.12,.268),(.02,.08,.268)],.006,mat('#e8dcc0','fabric'));endgrp(k,(.62,1.32,.83),-10)
    k=grp();box(0,0,0,.34,.25,.03,mat('#3a2a5a','fabric',rough=.5,var=.15),.006);box(0,0,.03,.32,.235,.012,mat('#f0e6cc','fabric',var=.06),.003);[box(0,.085-i*.026,.043,.22-.05*(i%3),.0025,.001,mat('#4a5a7a','wall',var=0),0) for i in range(7)];tube([(.03,-.08,.052),(.13,.05,.052)],.006,mat('#e0a030','gloss'));endgrp(k,(-.10,1.18,.83),12)
    # ป้ายผูกของเป็นพวง ผูกเชือก
    for i in range(7):b=sw*.8+.05*math.sin(i*1.9);k=grp();tube([(0,0,0),(0,0,-.10)],.003,mat('#d8c8a0','fabric'));box(0,0,-.24,.085,.005,.14,mat(('#e8d8ae','#dcc898','#f0e2c0')[i%3],'fabric',var=.12),.004);[box(-.005,-.004,-.15-q*.024,.05,.001,.005,mat('#5a4a3a','wall',var=0),0) for q in range(3)];e=endgrp(k,(.52+i*.115,1.98,1.52+.05*(i%2)));e.rotation_euler[1]=b
    tube([(.42,1.98,1.56),(1.36,1.98,1.60)],.006,mat('#d8c8a0','fabric'))
    # เป้ผ้าใบ ลังใต้โต๊ะ แก้วกาแฟ ม้วนเชือก
    crate(-.72,1.30,0,.62,.52,.42,5);sack(.55,1.30,0,8,'#c8a86a',3,.70,.46,.18,'#3a6a5a');sack(.60,1.28,.17,-5,'#b89a60',5,.66,.44,.17,'#8a3b32');mug(-.98,1.12,.83,'#e8e0d0');k=grp();[ring(0,0,i*.022,.085-.004*(i%2),.013,mat('#d0b078','fabric',var=.15),rot=(0,0,0)) for i in range(5)];endgrp(k,(-.62,1.42,.845));steam=[mist_card(-.98+.01*math.sin(a2+i),1.12,.98+i*.05,.10,.16,'#fff0e0',.10,.9,seed=i,scale=2) for i in range(2)]
    # หน้าต่างเล็กด้านขวา
    box(1.68,.55,1.05,.05,.80,.72,mat('#4a3626','wood'),.01);box(1.665,.55,1.10,.03,.70,.62,mat('#c8dcec' if day else '#2a4478','emit',emit=1.0 if day else .55),0);o=(ph*2)%1;[box(1.645,.20+((i/3+o)%1)*.70,1.10,.01,.035,.62,mat('#5a6a5a' if day else '#0c1626','wall',var=0),0) for i in range(3)]
    s=.12*math.sin(a2);x=-.10+.55*math.sin(s);z=2.70-.55*math.cos(s);tube([(-.10,.95,2.70),(x,.95,z)],.007,ir);k=grp();cyl(0,0,-.12,.17,.13,gn,r2=.05,seg=34);cyl(0,0,-.125,.15,.01,mat('#ffd890','emit',emit=3.2 if not day else 1.2),seg=34);e=endgrp(k,(x,.95,z));e.rotation_euler[1]=-s;lamp(x,.92,z-.18,(62 if not day else 24)*(.95+.05*math.sin(a2*3)),'#ffc47c',.10);motes(ph,22,-1.2,1.2,.2,1.7,.9,2.2,'#ffe0b0',.9)
    lamp(1.4,.5,1.5,14 if not day else 110,'#8aa8f8' if not day else '#ffe4bc',.5,'AREA',look=(-.5,1.4,1.0));lamp(-.3,-2.5,2.2,18,'#8aa0e8' if not day else '#ffe8d0',.9,'AREA',look=(0,1.4,1.2))
LAMPS=[('lamp',(-.10,.95,2.02)),('win',(1.66,.55,1.4)),('mug',(-.98,1.12,.95)),('scale',(.62,1.4,1.45))]
if __name__=='__main__':run2('u_tdech',build,(0,0,640,384),LAMPS,thr=6,feather=4)
