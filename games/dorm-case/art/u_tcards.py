# โต๊ะบัตรของดาบสมคิด: บัตรสามสิบหกใบเรียงเก้าแถวสี่บนผ้าเขียว โคมแกว่ง กระเป๋าหนัง ตรายาง แก้วชามีไอ แสงนอกหน้าต่างวิ่งผ่านโต๊ะ (บัตรไม่มีตัวหนังสือที่อ่านได้)
from u_s30lib import *
from u_s26lib import motes
CAM=(.05,-1.48,2.02);LOOK=(.02,.20,.86)
def card(x,y,z,i,rz=0,rx=0):
    r=random.Random(i*7+1);k=grp();box(0,0,0,.158,.104,.0035,mat(('#e8f0ee','#eef2ea','#e4ecf2')[i%3],'gloss',rough=.32,var=.04),.004);box(0,.041,.0036,.150,.016,.0008,mat(('#4a86a8','#5a94a0')[i%2],'gloss',rough=.4),0)
    box(-.048,-.008,.0036,.046,.066,.0008,mat(('#a8c4d8','#c0ccd8','#b0c8c4')[i%3],'fabric',var=.05),0);sk=mat(r.choice(('#c89470','#b88058','#dca884')),'fabric',var=.05);hr=mat(r.choice(('#1a1412','#241812','#8a857c','#c0bab0')),'fabric',var=.1);sh=mat(r.choice(('#8a4a4a','#4a7a6a','#a86a3a','#6a5a8a','#5a7a9a','#8a8a72')),'fabric',var=.05)
    z0=.0046;[cyl(px,py,z0+dz,rr,.0006,m,seg=18) for px,py,rr,m,dz in((-.048,.006,.0165,hr,0),(-.048,-.001,.0128,sk,.0007))];mesh([(-.066,-.040,z0),(-.030,-.040,z0),(-.034,-.022,z0),(-.048,-.016,z0),(-.062,-.022,z0)],[(0,1,2,3,4)],sh)
    [box(.026-.008*(j%2)*r.random(),.016-j*.015,.0036,.074-.020*((i+j)%3==0),.0055,.0006,mat('#6a7a88','fabric',var=0),0) for j in range(4)];e=endgrp(k,(x,y,z),rz);e.rotation_euler[0]=math.radians(rx);return e
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=29,sky=('#0a1430','#26345e',.6),exposure=1.18,seed=972);r=random.Random(5);wd=mat('#6a4028','wood',rough=.28,var=.28);w2=mat('#85552f','wood',rough=.28,var=.25);cr=mat('#c8bc98','gloss',rough=.42,var=.12);br=mat('#c89a4a','metal',rough=.25,var=.12);st=mat('#b8bec0','metal',rough=.22,var=.15);dk=mat('#16181c','gloss',rough=.35)
    planks(-2.2,2.2,-2.6,1.6,('#5a4030','#4e3626','#644834'),.14,2);wall(1.30,-2.2,2.2,.9,2.9,cr,[(-.95,1.06,.95,1.80)],.07);box(0,1.33,0,4.4,.08,.96,wd,0);frame(0,1.28,1.06,1.90,.74,w2,.07,3,1,.08);passing(ph,6.5,.1,day,3.0,9,1);[curtain(q*1.10-.16,q*1.10+.16,1.21,1.00,1.95,mat(BL,'fabric',var=.18),3,ph,.03,q+2) for q in(-1,1)]
    # โต๊ะ ผ้าเขียว ขอบไม้
    box(0,.20,.74,2.35,1.36,.05,w2,.02);box(0,.17,.79,1.92,1.02,.006,mat('#2f5e4c','fabric',rough=.95,var=.14,scale=9),.003)
    for i in range(36):
        c=i%9;w=i//9;x=(c-4)*.196+r.uniform(-.008,.008);y=.545-w*.235+r.uniform(-.008,.008);t=max(0,math.sin(a2-c*.5-w*.4))**6;card(x,y,.797+.004*t,i,r.uniform(-7,7),-3*t)
    # ของรอบโต๊ะ: กระเป๋าหนัง ตรายาง แก้วชา แว่น กองแบบฟอร์ม ไม้บรรทัด
    lbag(-1.02,.70,.80,24,.62,0,'#6a4022');k=grp();[box(r.uniform(-.004,.004),0,i*.0045,.20,.27,.004,mat('#f2ead2','fabric',var=.05),0,rot=(0,0,r.uniform(-2,2))) for i in range(14)];[box(0,.10-i*.022,.0635,.15-.03*((i*5)%3),.002,.0008,mat('#4a5a7a','wall',var=0),0) for i in range(8)];endgrp(k,(1.06,.12,.79),-10)
    box(1.05,.16,.862,.028,.30,.004,mat('#d8b468','wood',var=.2),.001,rot=(0,0,-24));mug(1.03,.62,.79,'#e8e4d8',.046);cyl(1.03,.62,.872,.038,.004,mat('#8a4a18','gloss',rough=.1),seg=22)
    for i in range(4):t=(ph+i/4)%1;mist_card(1.03+.02*math.sin(a2+i),.62,.93+.28*t,.06+.07*t,.12,'#f4ecdc',.36*math.sin(math.pi*t)+.01,1.0,seed=i,scale=4)
    for x,c in((-1.06,'#2a3a8a'),(-.98,'#8a2a2a')):cyl(x,.20,.79,.026,.032,dk,seg=20);cyl(x,.20,.822,.010,.05,wd,seg=14);ball(x,.20,.882,.021,mat(c,'gloss',rough=.3))
    g=mat('#2a2420','gloss',rough=.2);k=grp();[ring(q*.036,0,.026,.030,.0032,g) for q in(-1,1)];tube([(-.006,0,.03),(.006,0,.03)],.003,g);[tube([(q*.066,0,.03),(q*.068,.10,.018)],.0028,g) for q in(-1,1)];endgrp(k,(-1.02,-.10,.79),-30);tube([(-1.0,-.32,.797),(-.90,-.20,.797)],.007,mat('#1c2c5a','gloss'))
    # โคมแกว่งกลางโต๊ะ เงาบัตรขยับตาม
    s=.10*math.sin(a2);hanging(0,.42,2.9,.74,58,'#ffd098',s,'#2f5a4a',.05,16);motes(ph,34,-.9,.9,-.4,.9,.9,1.9,'#ffe8c0',1.1)
    q=max(0,math.sin(a2+.6))**2;lamp(-1.8+ph*3.6,2.4,1.9,24*q+.1,'#b8ccff',.3);lamp(0,-1.6,2.6,10,'#a8b0e8',.8,'AREA',look=(0,.1,.5))
LAMPS=[('bulb',(0,.42,2.12)),('mug',(1.03,.62,.95)),('mid',(0,.2,.8)),('win',(0,1.3,1.4))]
if __name__=='__main__':run2('u_tcards',build,(0,0,640,384),LAMPS,thr=6,feather=4)
