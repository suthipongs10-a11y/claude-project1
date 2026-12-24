# ระเบียงหน้าโรงแรมกลางพายุ: เก้าอี้หวาย ราวไม้ ตะเกียงแขวนแกว่ง ฝนสาด ต้นไม้เอน อ่างมืดข้างล่าง
from u_s22lib import *
CAM=(-.35,-4.0,1.58);LOOK=(.15,4,1.42)
def rchair(x,y,rz,c='#b08850',cu='#3f7a70'):
    k=grp();m=mat(c,'fabric',var=.35,scale=14);[tube([(q*.30,-.26,0),(q*.30,-.26,.62),(q*.31,.26,.66),(q*.30,.30,1.02),(0,.36,1.08)],.022,m) for q in(-1,1)];[tube([(q*.28,.28,0),(q*.30,.27,.66)],.022,m) for q in(-1,1)];box(0,0,.36,.58,.56,.05,m,.02);box(0,-.01,.41,.52,.50,.09,mat(cu,'fabric',var=.25),.04)
    [tube([(-.26+i*.065,.28,.42),(-.26+i*.065,.335,1.04)],.008,m) for i in range(9)];[tube([(-.29,.29+j*.012,.50+j*.13),(.29,.29+j*.012,.50+j*.13)],.008,m) for j in range(4)];endgrp(k,(x,y,0),rz)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=25,sky=('#76868f','#c4ccca',1.0) if day else ('#0a1026','#3a4270',1.05),exposure=.2 if day else 1.05,seed=351);r=random.Random(31)
    pl=('#6a4a34','#5c4030','#76543c');planks(-5,5,-5,2.0,pl,.2,5,0,.22);W=[mat(q,'wood',rough=.45,var=.3) for q in('#7a5238','#6a4630','#865c40')];wd=mat('#5a3422','wood',rough=.3,var=.25);wh=mat('#cfc4aa','wood',rough=.5,var=.2);br=mat('#c8a050','metal',rough=.3)
    # อ่าง เนิน ต้นไม้เอน แสงฟ้าไกล ๆ คงที่
    terrain(-40,40,2.4,60,1.0,lambda x,y:-3.2-.10*min(16,y)+.5*fbm(x,y,.12,3)+max(0,abs(x)-20)*.25,mat('#5f6a4a' if day else '#1a2430','concrete',var=.5,scale=.4));w=water_mat('#7a929a' if day else '#141f3c',.08,.08,.8,ph*.3);pool(-3,27,16,8,w,3,-4.2);pool(9,36,14,6,w,5,-4.0);hills(day,-4)
    mist_card(2,34,1.2,46,7,'#8fa0c8' if not day else '#d8e0e0',.42,.45 if not day else .7,seed=3,scale=.12)
    for i,(x,y,h) in enumerate(((-6.4,7,5.2),(6.6,8,5.8),(-9,12,6),(10,13,6.4))):
        sw=.16*math.sin(a2+i*1.3)+.35;tube([(x,y,-4),(x+.1,y,-1.0),(x+sw*1.2,y,h*.30)],.13,mat('#2a1c14','wood',var=.3));leaves(x+sw*1.7,y,h*.42,1.55,1.35,620,.17,('#24442f','#2e5a3a','#1c3626') if not day else ('#3d6a44','#4f7f50','#2f5638'),i,sw)
    # เสา ราว หลังคา
    for x in(-3.3,-1.1,1.1,3.3):box(x,1.8,0,.14,.14,3.0,wh,.012);[mesh([(x+q*.07,1.8,2.48),(x+q*.52,1.8,2.92),(x+q*.07,1.8,2.92)],[(0,1,2)],wh) for q in(-1,1)]
    box(0,1.8,.92,9,.13,.07,wh,.012);box(0,1.8,.16,9,.09,.06,wh,.01);[(cyl(-4.4+i*.20,1.8,.22,.020,.70,wh,seg=10,r2=.026),ball(-4.4+i*.20,1.8,.56,.036,wh)) for i in range(45)]
    box(0,1.9,2.92,10,.30,.16,wh,.01);[box(-4.6+i*.62,-1,3.05,.10,6.2,.14,W[1],.006) for i in range(16)];box(0,-1,3.18,10,6.4,.05,W[0],0)
    # ชายคาน้ำหยด ฝน
    rm=mat('#b8c8f0' if not day else '#e8f0f4','emit',emit=.7);[ (lambda q:tube([(-4.6+i*.17,2.12,2.9-q*4.2),(-4.6+i*.17,2.12,2.9-q*4.2-.20)],.006,rm))((r.random()+ph*(1+i%2))%1) for i in range(54)];rain(300,ph,(-7,7),(2.4,9),5.5,6,'#a8b8e8' if not day else '#dce6ec',.55,.006)
    [ (ring(-4.2+(i*1.37%8.4),1.25+(i*.31%.5),.006,.03+.07*((ph+i*.21)%1),.003,rm,rot=(0,0,0))) for i in range(16)];[pool(x,y,a,b,water_mat('#3a4a5a' if day else '#26304c',.03,.03,2,0),i,.004) for i,(x,y,a,b) in enumerate(((-2.4,1.0,.7,.22),(1.9,1.2,.9,.20),(.2,1.4,.5,.12)))]
    # ตะเกียงแขวนแกว่ง สองดวง
    for q,(x,y,p) in enumerate(((-1.0,.55,70),(2.55,.75,46))):
        s=.10*math.sin(a2+q*1.6);tube([(x,y,3.05),(x+s,y,2.42)],.006,br);plamp(x+s,y,1.98,1.0+q,ph,p,1.0)
    rchair(-2.25,.35,-28);rchair(1.55,.15,34,cu='#8a4a3a');rchair(-3.35,-.9,-62)
    cyl(-.35,.30,0,.030,.52,wd);cyl(-.35,.30,.52,.32,.035,wd,seg=36,bev=.01);cyl(-.35,.30,0,.20,.03,wd,seg=28);cand(-.42,.34,.555,.10,ph,3,12);mug(-.22,.20,.555,'#e8e0d0');mug(-.52,.16,.555,'#4a8a9a')
    k=grp();cyl(0,0,.05,.012,.62,mat('#2f4a6a','fabric',var=.2),r2=.052,seg=14);tube([(0,0,.66),(0,0,.80),(.03,0,.84),(.065,0,.82)],.010,wd);e=endgrp(k,(3.10,1.55,0),30);e.rotation_euler[1]=math.radians(9);[plant(x,1.35,0,.85,s,'#7a4a34') for x,s in((-3.0,2),(.55,8))]
    # โทรศัพท์ถนนขาด: ป้ายไม้ กระสอบทราย
    from u_f2lib import sack
    [sack(-4.1+i*.62,1.45,j*.16,4*i,seed=i+j*3) for j in range(2) for i in range(2)]
    lamp(0,-3.8,2.5,34 if not day else 90,'#8a92e0' if not day else '#dfe6e8',2.4,'AREA',look=(0,1.5,1.0));lamp(3,16,9,1.2 if not day else 2.2,'#94a8f0' if not day else '#dfe8ee',0,'SUN',look=(0,.6,.4))
if __name__=='__main__':run2('u_dver',build,(0,0,640,384),[('l1',(-1.0,.55,2.19)),('l2',(2.55,.75,2.19)),('candle',(-.42,.34,.71))],thr=6,feather=4)
