# ชิ้นส่วนตอน 40 (กลางวันทั้งตอน): หุบเขาแดดจ้า ต้นจามจุรี พัดลมตั้งพื้น ไก่ สุ่มไก่ ร่มสนาม รถทัวร์
from u_s39lib import *
from u_b2548 import hen
SKY=('#5ea4dc','#f4ead0',1.0)
def dayvalley(ph,seed=4,mist=2,lift=0,**kw):
    hills(((52,14,'#86aec4',.95),(41,9.5,'#6c9a90',.80),(31,5.6,'#5c8a50',.62)),seed);a2=math.tau*ph
    [mist_card(-24+i*13+.8*math.sin(a2+i),58+i,17+3.2*(i%3)+lift,15+4*(i%2),3.6,'#fffaf0',.75,1.25,seed=i+seed,scale=.16) for i in range(5)];[mist_card(-10+i*18+.4*math.sin(a2+i),29,1.8,18,2.2,'#e8f0ea',.25,1.0,seed=i+30,scale=.2) for i in range(mist)]
def sunl(x,y,z,p=8.5,look=(0,2,0),c='#ffe8bc'):return lamp(x,y,z,p,c,.08,'SUN',look=look)
def raintree(x,y,h=6.2,r=4.6,seed=2,ph=0,z=0,n=1.0):
    # จามจุรีใหญ่ โคนพูพอน กิ่งแผ่กว้างเป็นร่ม
    w=mat('#5a4636','wood',rough=.8,var=.45,scale=4);r_=random.Random(seed);loft([(z+h*t,x+.10*math.sin(t*5),y,.62*(1-.55*t)+.55*max(0,.12-t)*4,.58*(1-.55*t)+.5*max(0,.12-t)*4,.10,7,seed) for t in(0,.04,.10,.2,.32,.44)],w,40)
    B=[(math.cos(a)*r*q,math.sin(a)*r*.7*q,h*(.78+.16*r_.random())) for a,q in[(i*math.tau/9+r_.uniform(-.2,.2),r_.uniform(.55,.95)) for i in range(9)]];[tube([(x,y,z+h*.36),(x+a*.25,y+b*.25,z+h*.56),(x+a*.65,y+b*.65,z+c*.94),(x+a,y+b,z+c)],.10,w) for a,b,c in B]
    sw=.05*math.sin(math.tau*ph)
    for i,(a,b,c) in enumerate(B+[(0,0,h*1.02),(r*.3,-.4,h*.98),(-r*.35,.3,h*1.0)]):leaves(x+a*.92+sw,y+b*.92,z+c+.15,r*.40,r*.145,int(1500*n),.115,('#4a7a34','#6a9a3e','#355e2c'),seed*11+i)
def gfan(x,y,ph,rz=0,h=1.15,R=.27,c='#4a8a94',sw=22,k_=0):
    # พัดลมตั้งพื้น ส่ายหน้า
    st=mat('#c0c8c8','metal',rough=.25,var=.2);k=grp();cyl(0,0,0,.20,.035,mat(c,'gloss',rough=.35),seg=32,bev=.01);cyl(0,0,.035,.018,h-.10,st,seg=14);g=grp();[ring(0,-.07,0,R*q,.0045,st) for q in(1,.72,.42)];[ring(0,.05,0,R*q,.0045,st) for q in(1,.6)]
    [tube([(0,-.095,0),(R*math.cos(i*math.tau/18),-.07,R*math.sin(i*math.tau/18))],.0032,st) for i in range(18)];ball(0,.07,0,.075,mat(c,'gloss',rough=.35),(1,1.25,1));bl=mat('#d8e8e4','glass')
    [mesh([(math.cos(a)*.03,-.01,math.sin(a)*.03),(math.cos(a-.35)*R*.85,-.03,math.sin(a-.35)*R*.85),(math.cos(a+.35)*R*.9,.015,math.sin(a+.35)*R*.9)],[(0,1,2)],bl) for a in[ph*math.tau*2+i*math.tau/3 for i in range(3)]]
    e=endgrp(g,(0,0,h));e.rotation_euler[2]=math.radians(sw*math.sin(math.tau*ph+k_));return endgrp(k,(x,y,0),rz)
def coop_(x,y,R=.46,h=.52,s=1.0,seed=0,rz=0):
    # สุ่มไก่ไม้ไผ่
    m=mat('#c09a5a','fabric',var=.35,scale=18);k=grp();n=20
    P=lambda a,t:(math.cos(a)*R*(1-.62*t**2.2),math.sin(a)*R*(1-.62*t**2.2),h*t)
    [tube([P(i*math.tau/n+q*t*1.1,t) for t in[j/8 for j in range(9)]],.009,m) for q in(-1,1) for i in range(n//2)];[ring(0,0,h*t,R*(1-.62*t**2.2),.011,m,rot=(0,0,0)) for t in(0,.32,.66,1)];return endgrp(k,(x,y,0),rz,s)
def parasol(x,y,z,R=1.5,h=2.5,c=('#d8583a','#f4ead0'),ph=0,tilt=0,n=8):
    k=grp();cyl(0,0,0,.024,h,mat('#c8ccc8','metal',rough=.3),seg=14);sg=.02*math.sin(math.tau*ph)
    for i in range(n):
        a,b=i*math.tau/n,(i+1)*math.tau/n;m=mat(c[i%2],'fabric',var=.12);P=lambda t,q:(math.cos(t)*R*q,math.sin(t)*R*q,h-.55*q**1.6*(R/1.5)+sg*q);mesh([P(a,0),P(a,.5),P(b,.5),P(a,1),P(b,1)],[(0,1,2),(1,3,4,2)],m);e1,e2=P(a,1),P(b,1);mid=((e1[0]+e2[0])/2,(e1[1]+e2[1])/2,e1[2]-.16);mesh([e1,e2,(e2[0],e2[1],e2[2]-.10),mid,(e1[0],e1[1],e1[2]-.10)],[(0,1,2,3,4)],m);tube([P(a,0),P(a,.5),P(a,1)],.008,mat('#c8ccc8','metal'))
    ball(0,0,h+.03,.035,mat('#c8ccc8','metal'));e=endgrp(k,(x,y,z));e.rotation_euler[1]=math.radians(tilt);return e
