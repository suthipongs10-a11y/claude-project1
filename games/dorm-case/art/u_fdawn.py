# ลานหน้าตึกตอนเช้า: ตัวตึกเก่าสี่ชั้นแดดแรกแตะยอด หมอกขอบเขา รถตู้ตัวประกอบจอดเปิดประตู คนในชุดศพยืนถือแก้วกาแฟ แอ่งน้ำสะท้อนฟ้า
from u_s34lib import *
CAM=(-.8,-5.2,1.75);LOOK=(.6,5,2.75)
F4=0  # 1 = ไฟชั้นสี่ติดหนึ่งบาน (ใช้กับตอนหลังเท่านั้น)
def build(ph=0,day=True):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=23,sky=('#6a9ad0','#ffd0a0',1.0),exposure=.62,seed=1011);r=random.Random(14);gm=mat('#7a745c','concrete',var=.35,scale=.7);terrain(-26,26,-6,40,.6,lambda x,y:.02+.05*fbm(x,y,.4,3)+.10*max(0,abs(x)-11),gm)
    # ภูเขาซ้อนชั้น หมอก
    for i,(y,h,c) in enumerate(((46,11,'#8aa4b8'),(38,8,'#6f8c98'),(30,5.2,'#587668'))):
        n=60;vs=[];[vs.extend([(-60+120*j/n,y,-1),(-60+120*j/n,y,h*(.55+.45*fbm(j*.09,i,1,i+3)+.25*math.sin(j*.21+i*2)))]) for j in range(n+1)];mesh(vs,[(j*2,j*2+2,j*2+3,j*2+1) for j in range(n)],mat(c,'emit',emit=.55))
    [mist_card(-14+i*11,27-i,2.0,18,3.4,'#fff0dc',.55+.08*math.sin(a2+i),.9,seed=i,scale=.2) for i in range(4)]
    # ตึกสี่ชั้น หน้าต่างแถว มุขหน้า
    b=mat('#d8cba8','concrete',var=.30,scale=.6);t2=mat('#b8a988','concrete',var=.3);wn=mat('#3a4a52','gloss',rough=.08);wf=mat('#8aa090','wood',var=.3);x0=1.6
    box(x0,13,0,17,5,10.2,b,.02);[box(x0,10.44,2.5+i*2.5,17.2,.18,.18,t2,.01) for i in range(4)];box(x0,10.5,10.2,17.5,.5,.45,t2,.02)
    for i in range(12):
        for j in range(4):
            x=x0-7.8+i*1.42
            if j==0 and abs(x-x0)<2.2:continue
            box(x,10.46,.72+j*2.5,.92,.08,1.45,wn if (i,j)!=(8,3) or not F4 else mat('#ffd890','emit',emit=1.3+.3*math.sin(a2)),0);[box(x+q*.0+w,10.41,.72+j*2.5,.05,.05,1.45,wf,0) for q in(0,) for w in(-.46,0,.46)];box(x,10.41,1.42+j*2.5,.92,.05,.05,wf,0)
            if r.random()<.35:box(x+r.uniform(-.1,.1),10.435,.2+j*2.5-.2,.5,.01,r.uniform(.3,.7),mat('#8a8064','concrete',var=.4),0)
    box(x0,9.2,2.9,5.2,2.8,.28,t2,.02);[cyl(x0+q,8.1,0,.17,2.9,b,seg=24) for q in(-2.2,-.8,.8,2.2)];box(x0,10.35,0,2.6,.1,2.5,mat('#2a3436','gloss',rough=.15),0);[box(x0,7.6-i*.3,0,5.4+i*.2,.35,.30-i*.10,t2,.01) for i in range(3)]
    # รถตู้ตัวประกอบ คนในชุดขาวถือแก้ว
    van(-3.7,3.3,-62,1.0,'#e8e6dc','#4a7a72',0,0,0,ph)
    for i,(x,y,rz,s) in enumerate(((-1.9,2.6,160,.98),(-1.15,3.2,190,.92),(-.25,2.7,205,1.0),(1.0,3.8,150,.95),(-2.6,1.6,140,.94))):
        person(x,y,.03,rz+4*math.sin(a2+i),s,'#e4e4dc','#dcdcd2',('#1a1412','#8a857c','#241812','#2a1a12','#c0bab0')[i],long_=i in(1,3),arm=1,face=1,skin='#dcd6c6');k=grp();cyl(0,0,0,.035,.09,mat('#c8553d','gloss'),seg=16);endgrp(k,(x,y,0),0)
        a=math.radians(rz);hx_,hy_=x+math.cos(a)*.19*s-math.sin(a)*.42*s,y+math.sin(a)*.19*s+math.cos(a)*.42*s;cyl(hx_,hy_,1.24*s,.035,.09,mat(('#c8553d','#e8e4d8','#3a6a9a','#e8b03a','#4a7a5a')[i],'gloss'),seg=16);t=(ph+i*.2)%1;mist_card(hx_,hy_,1.40*s+.25*t,.14+.12*t,.2,'#fff8ec',.30*math.sin(math.pi*t),1.0,seed=i,scale=3)
    # ลังอุปกรณ์ สายไฟ แอ่งน้ำ ต้นจามจุรี
    fcase(3.1,1.6,0,-14,1.0,.6,.55);fcase(3.1,1.6,.55,-8,.8,.5,.4,'#5a2a26');fresnel(4.2,2.4,1.8,150,0,0,1);coil(2.2,1.0,0,.22,'#c86a1c',4);gurney(4.4,4.6,70,2,ph,0)
    [mesh([(xx+math.cos(a)*rx,yy+math.sin(a)*rx*.45,.085) for a in[i*math.tau/22 for i in range(22)]],[tuple(range(22))],water_mat('#6a88a8',.02,.04,3,ph)) for xx,yy,rx in((-.4,.4,1.1),(1.7,2.6,.8),(-2.6,-.8,.9))]
    [ball(8.6+dx,7+dy,4.4+dz,rr,mat(('#4a6a34','#5a7a3a','#3e5c30')[i%3],'fabric',var=.4,scale=6),(1.2,1.1,.6)) for i,(dx,dy,dz,rr) in enumerate(((0,0,0,1.7),(1.6,.4,.3,1.5),(-1.6,-.3,-.1,1.4),(.4,-.8,.6,1.3),(2.8,.2,-.2,1.2)))];tube([(8.8,7.2,0),(8.7,7.1,2),(8.5,7.0,3.6)],.28,mat('#5a4636','wood',var=.3))
    lamp(-9,-4,7.5,4.2,'#ffcf98',.1,'SUN',look=(3,8,2));lamp(0,-5,5,60,'#c8dcff',3,'AREA',look=(0,3,1));motes(ph,22,-3,4,0,5,.8,3,'#ffe8c0',.9)
LAMPS=[('sun',(-9,20,8)),('win',(5.2,10.4,8.9)),('van',(-3.7,3.3,1.4)),('mist',(0,26,2.5)),('door',(1.6,10,1.5))]
if __name__=='__main__':run2('u_fdawn',build,(0,0,640,384),LAMPS,thr=6,feather=4)
