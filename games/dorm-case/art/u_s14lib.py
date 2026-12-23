# ตัวช่วยของฉากหอสมุดกลางคืน (s14): ม่านเหล็ก โคมเขียว ชั้นเหล็ก หนังสือ ป้ายไฟ แสงฟ้าสาง
from blib import *
from u_s13lib import *
import blib
NIGHT=('#0a1230','#26345e',.7);DAWN=('#6a86c0','#ffc9a0',1.0)
def shutter(x,y,z,w,h,m,slot=.09,rib=None):
    # ม่านเหล็กม้วน: ซี่โค้งซ้อนกัน รางสองข้าง กล่องม้วนด้านบน คานล่างมีหูจับ
    r=rib or m
    for i in range(int(h/slot)):cyl(x,y,z+i*slot+slot/2,slot*.52,w,m,rot=(0,90,0),seg=10)
    for s in(-1,1):box(x+s*(w/2+.05),y-.03,z,.1,.16,h+.1,r,.012)
    box(x,y-.02,z+h-.02,w+.3,.34,.36,r,.03);box(x,y-.05,z,w,.09,.1,r,.012)
    for s in(-1,1):tube([(x+s*w*.22-.08,y-.1,z+.05),(x+s*w*.22-.08,y-.15,z+.05),(x+s*w*.22+.08,y-.15,z+.05),(x+s*w*.22+.08,y-.1,z+.05)],.011,mat('#c8ccd0','metal',rough=.3))
def banker(x,y,z,on=1,face=1,col='#1f7a54'):
    # โคมอ่านหนังสือฝาเขียว
    br=mat('#c49a48','metal',rough=.25,var=.1);cyl(x,y,z,.12,.025,br,bev=.006);cyl(x,y,z+.02,.014,.30,br,seg=12);cyl(x,y,z+.32,.10,.42,mat(col,'gloss',rough=.12,var=.15),rot=(0,90,0),seg=24,bev=.03)
    if on:box(x,y-.03*face,z+.225,.34,.1,.012,mat('#ffe2a8','emit',emit=6*on),0);lamp(x,y-.04*face,z+.205,13*on,'#ffb860',(.32,.09),'AREA',look=(x,y-.06*face,0));lamp(x,y-.22*face,z+.3,2.6*on,'#ffb860',.06)
def rack(x,y,z,w,h,n,m,seed=0,d=.36,gap=.09,rot=None,back=True):
    # ชั้นหนังสือเหล็กด้านหน้า
    if back:box(x,y+d/2,z,w,.02,h,m,0)
    for s in(-1,1):box(x+s*w/2,y,z,.05,d,h,m,.006)
    st=h/n
    for i in range(n+1):box(x,y,z+min(h-.035,i*st),w,d,.035,m,.004)
    for i in range(n):books(x-w/2+.05,x+w/2-.05,y-.02,z+i*st+.035,st*.80,d*.66,seed*13+i,gap)
def exitsign(x,y,z,a=1.0,arrow=1):
    # ป้ายทางออก: รูปคนวิ่งกับลูกศร ไม่มีตัวหนังสือ
    box(x,y,z,.62,.07,.26,mat('#1c2422','metal'),.012);box(x,y-.037,z+.02,.57,.006,.22,mat('#1fae6c','emit',emit=2.4*a),0);w=mat('#eafff4','emit',emit=3.0*a);Y=y-.043
    ball(x-.12,Y,z+.195,.02,w,(1,.2,1))
    for p,q in(((-.13,.17),(-.16,.115)),((-.16,.115),(-.12,.075)),((-.12,.075),(-.14,.04)),((-.16,.115),(-.20,.075)),((-.14,.155),(-.09,.13)),((-.145,.155),(-.19,.15))):tube([(x+p[0],Y,z+p[1]),(x+q[0],Y,z+q[1])],.010,w)
    tube([(x+.02,Y,z+.13),(x+.2,Y,z+.13)],.011,w);tube([(x+(.14 if arrow>0 else .08),Y,z+.18),(x+(.2 if arrow>0 else .02),Y,z+.13),(x+(.14 if arrow>0 else .08),Y,z+.08)],.011,w)
def tubelight(x,y,z,w=1.2,e=3,rz=0,p=0,col='#dfeaff',look=0):
    box(x,y,z,w,.14,.05,mat('#c4ccd0','metal'),.01,rot=(0,0,rz));box(x,y,z-.02,w*.93,.07,.024,mat('#f0f6ff','emit',emit=e),0,rot=(0,0,rz))
    if p:lamp(x,y,z-.06,p,col,(w*.9,.12) if rz==0 else (.12,w*.9),'AREA',look=(x,y,look))
def trolley(x,y,z,rz=0,seed=0,m=None,fill=2):
    # รถเข็นหนังสือสองชั้น
    m=m or mat('#5f7a78','metal',rough=.4,var=.3);k=grp()
    for a in(-.42,.42):
        for b in(-.17,.17):tube([(a,b,.1),(a,b,.98)],.018,m);ball(a,b,.055,.055,mat('#14161a','fabric',var=0))
    for q in(.22,.62):box(0,0,q,.92,.4,.03,m,.006);box(0,.19,q+.03,.92,.012,.1,m,0)
    tube([(-.42,-.17,.98),(-.52,-.17,1.03),(-.52,.17,1.03),(-.42,.17,.98)],.018,m)
    for i,q in enumerate((.22,.62)[:fill]):books(-.40,.40,0,q+.03,.28,.24,seed*7+i,.05)
    endgrp(k,(x,y,z),rz)
def rail(pts,m,r=.02):tube(pts,r,m)
