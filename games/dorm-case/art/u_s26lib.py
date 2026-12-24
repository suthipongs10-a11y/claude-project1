# ของใช้ร่วม s26: โทรศัพท์ตู้สาขา หูโทรศัพท์ช่างสีส้ม กลุ่มสายเคเบิล ประตูช่องสาย ฝนนอกระเบียง รองเท้าแตะ
from u_s25lib import *
ORG='#f0641e';TH3=('#d0483a','#e0b040','#4a9a6a','#4a7ac8','#e8e0d0','#b06ac0')
def deskphone(x,y,z,rz=0,s=1.0,on=(0,0,0),c='#26313a'):
    # โทรศัพท์ตู้สาขา: ปุ่มตัวเลข ไฟสามดวงเรียงกัน หูวางอยู่
    k=grp();b=mat(c,'gloss',rough=.32,var=.08);w=mat('#e8e4d6','gloss',rough=.4,var=.05);mesh([(-.17,-.13,0),(.17,-.13,0),(.17,.13,0),(-.17,.13,0),(-.17,-.13,.03),(.17,-.13,.03),(.17,.13,.09),(-.17,.13,.09)],[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)],b)
    [box(.02+.048*i,-.090+.044*j,.040+.0102*j,.036,.030,.012,w,.004,rot=(13,0,0)) for i in range(3) for j in range(4)]
    for i,v in enumerate(on):box(.020+i*.050,.092,.080,.038,.024,.020,mat('#1ee070' if v else '#28483a','emit' if v else 'gloss',rough=.3,emit=round(4.5*v,2) if v else 0),.006,rot=(13,0,0))
    if max(on)>0:lamp(.12,.07,.16,round(.8*max(on),2),'#7affb0',.03)
    box(-.095,0,.115,.055,.26,.034,b,.014);[box(-.095,q*.105,.078,.064,.062,.050,b,.014) for q in(-1,1)]
    P=[(-.12+.012*math.cos(t*2.2),-.13-.004*t+.0,.05-.0012*t+.012*math.sin(t*2.2)) for t in range(26)];tube(P,.0035,b);return endgrp(k,(x,y,z),rz,s)
def lineman(x,y,z,s=1.0,rx=0,ry=0,rz=0):
    # หูโทรศัพท์ช่าง สีส้ม ปากหนีบสองเส้น (แขวนหัวลง)
    k=grp();o=mat(ORG,'gloss',rough=.35,var=.12);d=mat('#1a1a1c','gloss',rough=.45);box(0,0,-.12,.055,.040,.24,o,.018);box(0,-.025,.075,.075,.055,.085,o,.022);box(0,-.025,-.165,.070,.050,.075,o,.020);cyl(0,-.056,.115,.024,.014,d,rot=(90,0,0),seg=18);cyl(0,-.053,-.13,.022,.014,d,rot=(90,0,0),seg=18)
    [box(-.014+.014*i,-.022,-.05+.018*j,.009,.008,.010,d,.002) for i in range(3) for j in range(4)];ring(0,0,.175,.022,.005,mat('#c8ccd0','metal'));return tilted(endgrp(k,(x,y,z),rz,s),rx,ry,rz)
def tilted(e,rx,ry,rz):e.rotation_euler=(math.radians(rx),math.radians(ry),math.radians(rz));return e
def cables(x,y,z0,z1,n,r=.10,seed=0,a2=0,end=0,sw=.02):
    # มัดสายห้อยลงมา ปลายหลุดลุ่ยเหมือนราก
    q=random.Random(seed);cs=['#2a2c30','#3a3a3e','#8a8478','#4a4c52','#6a2a24','#2c4a6a','#a89a70','#24402e']
    for i in range(n):
        a=q.uniform(0,math.tau);R=r*math.sqrt(q.random());bx,by=x+R*math.cos(a),y+R*math.sin(a);L=z0+(q.uniform(0,end) if end else 0);w=q.uniform(.004,.013);f=q.uniform(.3,1.6);P=[]
        for t in range(15):
            u=t/14;z=z1+(L-z1)*u;P.append((bx+.03*math.sin(u*5*f+i)+u*u*(sw*math.sin(a2+i*.3)+(q.uniform(-.0,.0))+.10*math.cos(a)*(1 if end else 0)*u),by+.02*math.cos(u*4*f+i)+.08*math.sin(a)*u*u*(1 if end else 0),z))
        tube(P,w,mat(q.choice(cs),'gloss',rough=.5,var=.08))
        if end and i%3==0:[tube([P[-1],(P[-1][0]+q.uniform(-.05,.05),P[-1][1]+q.uniform(-.04,.04),P[-1][2]-q.uniform(.03,.10))],.0022,mat(q.choice(TH3),'gloss')) for _ in range(4)]
def grate(x,y,z,w,d,n=12,m=None,rot=0):
    m=m or mat('#5a5e60','metal',rough=.5,var=.35);k=grp();[box(0,q*(d/2-.02),0,w,.04,.035,m,.003) for q in(-1,1)];[box(q*(w/2-.02),0,0,.04,d,.035,m,.003) for q in(-1,1)];[box(-w/2+(i+1)*w/(n+1),0,.004,.014,d,.026,m,0) for i in range(n)];[box(0,-d/2+(j+1)*d/5,.010,w,.012,.012,m,0) for j in range(4)];return endgrp(k,(x,y,z),rot)
def slippers(x,y,c,rz=0,z=0):
    k=grp();m=mat(c,'gloss',rough=.6,var=.1);d=mat('#1c1c20','gloss',rough=.5)
    for q in(-1,1):box(q*.055,0,0,.085,.25,.022,m,.010,rot=(0,0,q*5));tube([(q*.055-.036,.0,.022),(q*.055,.06,.052),(q*.055,.085,.022)],.007,d);tube([(q*.055+.036,.0,.022),(q*.055,.06,.052)],.007,d)
    return endgrp(k,(x,y,z),rz)
def sheet_(x,y,z,w,d,lines,rz=0,c='#f4efe0',ink='#2a3a7a',tape=0,seed=0):
    # กระดาษวางราบ มีบรรทัดหมึก
    k=grp();r=random.Random(seed);box(0,0,0,w,d,.003,mat(c,'fabric',var=.04),0);[box(-w*.04-(w*.8-(l:=w*r.uniform(.4,.8)))/2,d/2-(i+1)*d/(lines+1),.004,l,.006,.001,mat(ink,'wall',var=0),0) for i in range(lines)]
    if tape:[box(q*w*.42,d*.46,.005,.05,.025,.001,mat('#d8cfa0','fabric',var=.05),0,rot=(0,0,q*30)) for q in(-1,1)]
    return endgrp(k,(x,y,z),rz)
def motes(ph,n,x0,x1,y0,y1,z0,z1,c='#ffe8c0',e=1.4,r=.0042,seed=1):
    q=random.Random(seed);m=mat(c,'emit',emit=e);[ball(q.uniform(x0,x1)+.03*math.sin(math.tau*ph+i),q.uniform(y0,y1),q.uniform(z0,z1)+.05*math.sin(math.tau*ph+i*1.7),r,m) for i in range(n)]
