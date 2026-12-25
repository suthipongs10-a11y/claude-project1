# วอร์ดเก่าที่กองใช้นอน: เตียงพับเรียงใต้หน้าต่างสูง ม่านวอร์ดไหว มุ้งขาว ผ้าห่มลายคนละสี ไฟราวกับเตาชา คนหลับหายใจ
from u_s35lib import *
CAM=(.1,-3.9,1.72);LOOK=(-.05,3,1.12)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=25,sky=('#0a1420','#1c2c3c',.4) if not day else ('#a8c8dc','#f4ead4',1.1),exposure=1.45 if not day else .72,seed=1103);H=[(-2.7,1.2,-1.6,2.9),(-.55,1.2,.55,2.9),(1.6,1.2,2.7,2.9)];hroom(-3.4,3.4,6.4,3.5,-5,holes=H,seed=52,floor=('#96917e','#6e7a70','#8b8674'),rough=.17);r=random.Random(4);st=mat('#a8aeb0','metal',rough=.3,var=.3);dk=mat('#17191c','gloss',rough=.4)
    [frame((a+c)/2,6.35,b,c-a,d-b,mat('#6a7a70','wood',var=.3),.055,2,4,.1) for a,b,c,d in H]
    # เตียงสองแถว
    for i,(q,y,w,sd) in enumerate(((-1,.6,1,0),(-1,2.5,1,1),(-1,4.4,0,2),(1,.9,0,3),(1,2.8,1,5),(1,4.7,1,7))):
        gx=q*2.1;cot(gx,y,q*-68,('#5a6a4a','#4a5a6a','#6a5a4a')[i%3],w,sd,ph+i*.17)
        if not w:cloth(gx+q*-.1,y-.42,.42,.8,.36,mat(('#a86a5a','#5a7aa0','#8a9a5a')[i%3],'fabric',var=.2),ph+i*.2,.02,4,i)
        box(q*3.1,y+.75,0,.36,.36,.5,mat('#8a9a90','metal',rough=.45,var=.3),.012);mug(q*3.05,y+.68,.5,('#c8553d','#e8e4d8','#4a7a9a')[i%3],.04)
        if w:slip=[box(gx-q*.75+j*.13,y-.55,.0,.09,.24,.03,mat(('#3a6aa0','#c86a4a','#6a8a4a')[i%3],'gloss',var=.1),.012,rot=(0,0,12*j)) for j in range(2)]
    # ราวม่านวอร์ด ม่านไหว
    for q in(-1,1):
        tube([(q*1.18,-.6,2.45),(q*1.18,5.9,2.45)],.016,st);[tube([(q*1.18,y,2.45),(q*1.18,y,3.5)],.010,st) for y in(.2,2.6,5.0)]
        for i,(y,g) in enumerate(((1.55,.75),(3.45,.8),(5.35,.7))):
            m=mat(('#a8c4b4','#b8c8b0','#a0bcc0')[i],'fabric',rough=.9,var=.10);n=20;vs=[]
            for a in range(n+1):
                for b in range(9):t=a/n;v=b/8;vs.append((q*1.18+.055*math.sin(t*26+i)+(.05*math.sin(a2+t*4+i*2)*v)*q,y-g/2+g*t,2.42-1.75*v))
            mesh(vs,[(a*9+b,a*9+b+1,(a+1)*9+b+1,(a+1)*9+b) for a in range(n) for b in range(8)],m,True)
    # มุ้งขาวเหนือเตียงซ้ายไกล ไฟราว
    pts=[(-3.2+i*.32,5.9-.0*i,2.72-.20*math.sin(math.pi*((i%10)/10))) for i in range(21)];tube(pts,.007,dk)
    for i in range(20):p=pts[i];ball(p[0],p[1]-.02,p[2]-.045,.030,mat(('#ffd890','#ffb878','#ffe8b8')[i%3],'emit',emit=(7 if not day else 2.5)*(.75+.25*math.sin(a2+i*1.9))))
    [lamp(x,5.5,2.35,20 if not day else 2,'#ffcf90',.2) for x in(-1.9,0,1.9)]
    # เตากาต้มน้ำกับโต๊ะกลาง
    box(0,3.4,.62,.95,.52,.04,mat('#7a8a80','metal',rough=.45,var=.3),.01);[tube([(a*.42,3.4+b*.2,.62),(a*.42,3.4+b*.2,0)],.016,st) for a in(-1,1) for b in(-1,1)];cyl(-.18,3.4,.66,.13,.05,dk,seg=26);[ball(-.18+math.cos(t)*.07,3.4+math.sin(t)*.07,.72,.016,mat('#6aa8ff','emit',emit=6),(.7,.7,1.6)) for t in[i*math.tau/8 for i in range(8)]];cyl(-.18,3.4,.75,.12,.17,mat('#c8ccca','metal',rough=.2),seg=30,r2=.09);tube([(-.08,3.4,.82),(.02,3.4,.92)],.014,mat('#c8ccca','metal',rough=.2));tube([(-.27,3.4,.92),(-.18,3.4,1.04),(-.09,3.4,.92)],.009,dk);[mist_card(-.02+.03*math.sin(a2+i*2),3.36,.95+.22*((ph+i*.33)%1)*2,.28,.30,'#f0f4f4',.40*(1-((ph+i*.33)%1)),.9,seed=i,scale=1.2) for i in range(3)];[mug(.12+i*.13,3.34+.05*(i%2),.66,('#e8e4d8','#c8553d','#4a7a9a')[i],.042) for i in range(3)]
    lamp(-.1,3.1,1.15,14,'#8ac0ff',.2);hanging(0,2.0,3.5,1.05,52 if not day else 12,'#ffd8a0',.04*math.sin(a2),'#2f5a4a',.055,13)
    # กระเป๋า ผ้าตาก รถเข็น
    rack(-.05,5.7,1.5,9,0,ph,3);[ball(x,y,.18,.24,mat(c,'fabric',var=.2),(1.4,.8,.75)) for x,y,c in((-1.35,-.6,'#3a5a7a'),(1.45,-.35,'#7a4a3a'),(1.35,3.9,'#4a6a4a'))];wires(3,-1,1,-4.6,5.2,5);coil(.75,.15,0,.18);[box(r.uniform(-1,1),r.uniform(-2,5),.004,.12,.10,.002,mat('#d8d0b8','wall',var=.2),0,rot=(0,0,r.uniform(0,90))) for i in range(12)]
    if day:[lamp((a+c)/2,8.0,3.2,520,'#fff0d2',.6,'AREA',look=((a+c)/2*.4,1.5,0)) for a,b,c,d in H]
    else:[lamp((a+c)/2,7.4,2.6,16,'#8ab4e8',.8) for a,b,c,d in H];wrain(ph,-3.4,3.4,7.0,.8,3.4,46,3)
    motes(ph,34,-1.2,1.2,-.5,5.2,.6,2.8,'#ffe8c0',1.1);lamp(0,-4.2,3,24 if not day else 60,'#b0c0e0',1.4,'AREA',look=(0,2,.7))
LAMPS=[('lamp',(0,2.0,2.35)),('kettle',(-.18,3.4,.85)),('s1',(-1.9,5.8,2.6)),('s2',(1.9,5.8,2.6)),('w0',(-2.15,6.3,2.1)),('w1',(0,6.3,2.1)),('w2',(2.15,6.3,2.1))]
if __name__=='__main__':run2('u_fward',build,(0,0,640,384),LAMPS,thr=6,feather=4)
