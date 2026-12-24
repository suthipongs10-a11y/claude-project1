# ของใช้ร่วม s23: อิฐมอญ แถวอิฐ ถังปูน เกรียง ประตูห้องมีเลขทองเหลือง ตะแกรงช่องลม โทรศัพท์หมุน
from u_s22lib import *
BK=('#a8583c','#96492f','#b86a48','#8a4230')
def brk(x,y,z,i=0,rz=0,s=1.0,m=None):box(x,y,z,.225*s,.11*s,.062*s,m or mat(BK[i%4],'concrete',var=.35,scale=9),.006,rot=(0,0,rz))
def bricks(x0,x1,y,z0,rows,seed=0,skip=lambda c,r:False,old=0,mort='#b8b0a0'):
    # กำแพงอิฐสลับแนว ปูนยาแนว skip(คอลัมน์,แถว) = เว้น
    r=random.Random(seed);M=[mat(q,'concrete',var=.4,scale=8) for q in (BK if not old else ('#7a4836','#6c3e2c','#845440','#64382a'))];n=int((x1-x0)/.235)+1
    for j in range(rows):
        for i in range(-1,n+1):
            x=x0+(i+.5*(j%2))*.235+.117
            if x<x0+.03 or x>x1-.03 or skip(i,j):continue
            box(x,y+r.uniform(-.008,.008),z0+j*.074,.222,.11,.062,M[r.randrange(4)],.007,rot=(0,0,r.uniform(-1.2,1.2)));box(x,y+.012,z0+j*.074+.060,.232,.085,.016,mat(mort,'concrete',var=.2),0)
def bucket(x,y,z=0,c='#2f3a40',fill='#a8a49a'):
    cyl(x,y,z,.12,.24,mat(c,'gloss',rough=.5),r2=.155,seg=30);cyl(x,y,z+.215,.142,.02,mat(fill,'concrete',var=.3,scale=6),seg=30);tube([(x-.15,y,z+.23),(x-.12,y-.03,z+.12),(x,y-.17,z+.05),(x+.12,y-.03,z+.12),(x+.15,y,z+.23)],.005,mat('#8a9094','metal'))
def trowel(x,y,z,rz=0,s=1.0):
    g=grp();mesh([(0,0,0),(.05,.10,0),(0,.24,0),(-.05,.10,0),(0,.0,.004),(.05,.10,.004),(0,.24,.004),(-.05,.10,.004)],[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],mat('#a8b0b4','metal',rough=.3));tube([(0,0,.004),(0,-.05,.03),(0,-.07,.03)],.006,mat('#a8b0b4','metal'));cyl(0,-.13,.03,.016,.12,mat('#8a5a34','wood'),rot=(90,0,0),seg=16);return endgrp(g,(x,y,z),rz,s)
def rdoor(x,y,num,wd,pan,w=.92,h=2.05,fr=None,ajar=0):
    # บานไม้ลูกฟัก กรอบ ลูกบิด เลขทองเหลือง
    br=mat('#c8a050','metal',rough=.25);fr=fr or wd
    for q in(-1,1):box(x+q*(w/2+.055),y,0,.11,.14,h+.06,fr,.010)
    box(x,y,h+.05,w+.24,.15,.11,fr,.012);box(x,y+.03,.01,w,.05,h+.03,wd,.008)
    for z,hh in((.18,.62),(.92,.30),(1.34,.60)):[box(x+q*.215,y-.003,z,.33,.03,hh,pan,.014) for q in(-1,1)]
    ball(x+w/2-.09,y-.055,1.02,.034,br);cyl(x+w/2-.09,y-.012,1.02,.030,.02,br,rot=(90,0,0),seg=22);box(x+w/2-.09,y-.008,.90,.04,.012,.10,br,.004)
    if num:box(x,y-.020,1.70,.30,.020,.21,mat('#2a1a12','wood',rough=.3),.008);text(num,x,y-.036,1.74,.18,mat('#f0cc78','emit',emit=.9))
def grille(x,y,z,w=.5,h=.34,n=8,c='#8a8f88',face='y'):
    m=mat(c,'metal',rough=.5,var=.3);box(x,y+.02,z,w,.03,h,mat('#050607','wall',var=0),0);[box(x,y-.005,zz,w+.08,.04,.04,m,.005) for zz in(z-.04,z+h)];[box(x+q*(w/2+.02),y-.005,z-.02,.04,.04,h+.04,m,.005) for q in(-1,1)];[box(x,y-.005,z+(i+.35)*h/n,w,.012,.022,m,.002,rot=(32,0,0)) for i in range(n)]
def rphone(x,y,z,rz=0,c='#16181c',s=1.0,up=0):
    # โทรศัพท์หมุน หูโทรศัพท์วางข้างเครื่องถ้า up
    g=grp();m=mat(c,'gloss',rough=.22,var=.08);loft([(0,0,0,.115,.10,0,4,0),(.03,0,0,.115,.10,0,4,0),(.10,0,.02,.075,.055,0,4,0),(.125,0,.025,.070,.045,0,4,0)],m,36);cyl(0,-.030,.078,.062,.012,mat('#c8c4b4','gloss'),rot=(62,0,0),seg=34);cyl(0,-.036,.086,.024,.010,mat('#e8e0c8','gloss'),rot=(62,0,0),seg=22)
    [ball(.043*math.cos(a),-.040-.043*math.sin(a)*-.47,.084+.043*math.sin(a)*.88,.0075,mat('#0a0a0c','gloss')) for a in[.6+i*.52 for i in range(10)]]
    if up:e=(.20,-.06,.022,20)
    else:e=(0,.025,.150,0);[box(q*.05,.025,.12,.018,.04,.030,m,.005) for q in(-1,1)]
    k=grp();tube([(-.085,0,0),(-.05,0,.018),(.05,0,.018),(.085,0,0)],.013,m);[cyl(q*.092,0,-.028,.026,.034,m,r2=.022,seg=22) for q in(-1,1)];endgrp(k,e[:3],e[3]);tube([(-.10,.04,.02),(-.17,.06,.012),(-.20,-.02,.010),(-.14,-.07,.010)] if not up else [(-.10,.04,.02),(-.16,-.05,.012),(-.02,-.14,.010),(.12,-.12,.012),(.12,-.06,.022)],.005,m);return endgrp(g,(x,y,z),rz,s)
