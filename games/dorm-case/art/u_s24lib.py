# ของใช้ร่วม s24: คืนสุดท้ายก่อนหมู่บ้านจม น้ำกลางคืน ตะเกียงแขวน คนถือเทียน ลังไม้ เรือนโผล่พ้นน้ำ
from u_s22lib import *
def nwater(y,z,ph,w=70,d=70,c='#0e2a4e',x=0,rough=.09,sc=1.6):box(x,y,z,w,d,.02,water_mat(c,rough,.03,sc,ph,stretch=(1,2.6,1)),0)
def sunk(x,y,rz,seed,z,s=1.0,old=1,lit=0):
    # เรือนที่น้ำท่วมถึงผนัง หรือเหลือแต่จั่ว
    e=sthouse(x,y,rz,old,0,seed=seed,s=s);e.location.z+=z;return e
def hlamp(x,y,z,ph,k,power=0,s=1.0,L=.22):
    tube([(x,y,z+.44*s),(x,y,z+.44*s+L)],.006,mat('#2a2622','metal'));plamp(x,y,z,k,ph,power,s)
def holder(x,y,z,rz,s,shirt,ph,k,old=0,long_=False,pw=0,**kw):
    # คนยืนถือเทียน เทียนอยู่ที่มือขวาที่ยกขึ้น
    person(x,y,z,rz,s,shirt,'#2a2a34','#b8b4aa' if old else '#17110f',long_,face=1,arm=1,**kw);a=math.radians(rz);dx,dy=.19,.47;px_,py_=x+s*(dx*math.cos(a)-dy*math.sin(a)),y+s*(dx*math.sin(a)+dy*math.cos(a));fl=1+.12*math.sin(math.tau*(ph*2+k*.37))
    cyl(px_,py_,z+1.22*s,.016,.13,mat('#f4ecd8','wall',emit=.25),seg=12);ball(px_,py_,z+1.39*s,.020,mat('#ffd890','emit',emit=22*fl),(1,1,2.0));pw and lamp(px_,py_-.05,z+1.44*s,pw*fl,'#ffb866',.04)
def crate(x,y,z,w=.6,d=.42,h=.36,rz=0,c='#8a6844',n=3,top=1):
    k=grp();W=[mat(q,'wood',rough=.65,var=.35,scale=5) for q in (c,'#7a5a3a','#96744e')];t=h/n
    for i in range(n):
        for q in(-1,1):box(0,q*d/2,i*t+.005,w,.022,t-.014,W[i%3],.004);box(q*w/2,0,i*t+.005,.022,d,t-.014,W[(i+1)%3],.004)
    for a in(-1,1):
        for b in(-1,1):box(a*(w/2-.03),b*(d/2+.012),0,.05,.02,h,W[1],.004);ball(a*(w/2-.03),b*(d/2+.026),h*.25,.008,mat('#b8b4aa','metal'));ball(a*(w/2-.03),b*(d/2+.026),h*.78,.008,mat('#b8b4aa','metal'))
    if top:[box(0,-d/2+(i+.5)*d/4,h,w+.03,d/4-.010,.020,W[i%3],.004) for i in range(4)]
    return endgrp(k,(x,y,z),rz)
def bigrain(ph,n=90,x=5,y0=-2,y1=9,top=4.6,seed=3,e=.35):
    r=random.Random(seed);m=mat('#a8c0ec','emit',emit=e)
    for i in range(n):
        xx=r.uniform(-x,x);y=r.uniform(y0,y1);L=r.uniform(.14,.30);z=top-((r.random()+ph*r.choice((1,2)))%1)*top;tube([(xx,y,z),(xx-.03,y,z+L)],.0032*(1+.12*max(0,y)),m)
