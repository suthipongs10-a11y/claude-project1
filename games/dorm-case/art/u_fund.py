# เรือนกองทุน: บ้านไม้สองชั้นใต้ต้นศรีตรังบานเต็มต้น ระเบียงมีโคม ลังกระดาษซ้อน ถังเผากระดาษหลังเรือน กลีบม่วงร่วง (ใช้ร่วมกับฉากไฟไหม้)
from u_s16lib import *
CAM=(-.4,-8.8,2.3);LOOK=(.1,2,2.35)
def build(ph=0,day=False,fire=0):
    a2=math.tau*ph
    if fire:scene(cam=CAM,look=LOOK,lens=31,sky=('#120c1e','#5a2a2c',.55),exposure=.35,seed=73)
    elif day:scene(cam=CAM,look=LOOK,lens=31,sky=DAY,exposure=-.10,seed=73)
    else:scene(cam=CAM,look=LOOK,lens=31,sky=NIGHT,exposure=.95,seed=73)
    r=random.Random(9);wl=mat('#e4dcc4' if not fire else '#8a7a68','wood',rough=.5,var=.18,scale=2);tk=mat('#7a4a2c','wood',rough=.4,var=.35);tk2=mat('#55331f','wood',rough=.45,var=.35);gr=mat('#2f6a5e','wood',rough=.45,var=.2);rf=mat('#9a4c36','concrete',rough=.6,var=.3,scale=4)
    warm=mat('#ffbe68','emit',emit=(.5 if day else .85));fw=lambda k:mat('#ff8a2a','emit',emit=2.0*(.7+.3*math.sin(a2*(1+k%2)+k*1.7)))
    # สนามหญ้า ทางเดินหิน กลีบม่วงบนพื้น
    box(0,2,-.12,40,26,.12,mat('#33502c' if day else '#1e3428','fabric',var=.35,scale=3),0)
    grass(1500,(-7,7),(-7.2,.9),lambda x,y:0,('#4c7a3c','#5d8c46','#3c6632') if day else ('#2c5040','#37604a','#224236'),(.05,.13),3,lambda x,y:abs(x-.35*math.sin(y*.6)-.3)>.75,7,.08,ph,.03,.010)
    for i in range(12):y=-6.6+i*.66;box(.3+.35*math.sin(y*.6)+r.uniform(-.06,.06),y,-.01,1.05,.52,.05,mat(r.choice(['#8a8a86','#7c7c7a','#96948c']),'concrete',rough=.5,var=.3),.03,rot=(0,0,r.uniform(-8,8)))
    ground(1500,(-6.5,3.5),(-6.8,1.1),.012,5,.05,JAC if day else ('#7a62c4','#9478d8','#5e48a8','#a894e8'))
    # ตัวเรือน: ใต้ถุนเตี้ย ระเบียงหน้า สองชั้น
    X=.9;y0=1.3
    box(X,3.6,.55,6.2,3.6,2.45,wl,0);box(X,3.6,3.0,6.2,3.6,2.0,wl,0)
    for z in[.62+i*.17 for i in range(14)]+[3.08+i*.17 for i in range(11)]:box(X,1.785,z,6.2,.02,.012,mat('#a89c80' if not fire else '#5a4c40','wood',var=0),0)
    box(X,1.35,.42,6.9,1.75,.14,tk,.015);[cyl(X-3.2+i*1.6,.62,0,.10,.44,mat('#b8b0a0','concrete',var=.2),seg=16) for i in range(5)];box(X,.55,.18,6.6,.02,.24,mat('#1a1512','wood'),0)
    for q in range(3):box(X-.6,.36-q*.28,0,1.5,.30,.40-q*.13,tk2,.012)
    xs=[X-3.3,X-1.45,X+.25,X+1.75,X+3.3]
    for x in xs:box(x,.60,.55,.13,.13,2.35,mat('#f0ead6' if not fire else '#7a6a5a','wood',rough=.4,var=.1),.012);box(x,.60,2.55,.22,.22,.10,gr,.012)
    for a,b in zip(xs,xs[1:]):
        if a<X-.6<b:continue
        box((a+b)/2,.60,1.22,b-a,.07,.06,gr,.008);n=int((b-a)/.13);[box(a+.08+i*(b-a-.16)/max(1,n-1),.60,.62,.028,.028,.60,mat('#f0ead6' if not fire else '#7a6a5a','wood',var=.05),0) for i in range(n)]
    for a,b in zip(xs,xs[1:]):
        for s,x in((1,a+.07),(-1,b-.07)):
            for q in range(5):box(x+s*(.05+q*.07),.60,2.82-.012*(5-q)**2-.05,.06,.03,.05+.012*(5-q)**2,gr,.004)
    # กันสาดชั้นล่าง หลังคาจั่วใหญ่ กระเบื้อง
    def roof(cx,cy,w,d,z,h,both=True):
        nx=int(w/.20);nr=int(d/.20)
        for j in range(nr):
            t=j/nr;y=cy-d/2+d*t if not both else cy-d*(1-t);zz=z+h*t
            box(cx,y+d/nr/2,zz-.02,w,d/nr*1.35,.035,rf,.0,rot=(math.degrees(math.atan2(h,d)),0,0))
            for i in range(nx):
                if (i+j)%1==0:cyl(cx-w/2+.1+i*.2,y+.02,zz+.012,.085,.03,rf,rot=(90-math.degrees(math.atan2(h,d)),0,0),seg=10)
    roof(X,1.05,7.1,1.5,2.86,.50,False);box(X,.33,2.80,7.2,.06,.13,gr,.01)
    roof(X,4.2,7.2,3.1,4.92,1.65);box(X,1.08,4.86,7.3,.07,.15,gr,.01);box(X,4.2,6.55,7.3,.2,.12,rf,.05)
    for i in range(36):box(X-3.55+i*.203,1.04,4.75,.12,.02,.12,mat('#f0ead6' if not fire else '#6a5a4c','wood',var=0),.03,rot=(0,45,0))
    # หน้าต่างบานเกล็ด ประตูคู่ แสงข้างใน
    def win(x,z,w,h,k,sh=True):
        box(x,1.775,z,w,.03,h,fw(k) if fire else warm if (not day and k%5!=3) else mat('#3a4a58' if day else '#121a2a','gloss',rough=.08),0);frame(x,1.76,z,w,h,gr,.05,2,2,.08)
        for s in(-1,1):
            if sh:
                box(x+s*(w*.75+.05),1.74,z-.02,w*.48,.04,h+.04,gr,.01);[box(x+s*(w*.75+.05),1.71,z+.04+q*.085,w*.38,.02,.035,mat('#3f8272','wood',var=.1),.004,rot=(25,0,0)) for q in range(int((h-.05)/.085))]
        if not day and not fire and k%5!=3:
            box(x+w*(.28 if k%2 else -.28),1.755,z,w*.36,.01,h,mat('#e8c890','fabric',emit=.6,var=.1),0)
    win(X-2.3,1.15,.78,1.15,1);win(X+1.05,1.15,.72,1.15,2);win(X+2.55,1.15,.72,1.15,4)
    for i,x in enumerate((X-2.3,X-.6,X+1.05,X+2.55)):win(x,3.35,.74,1.10,i+(6 if i!=1 else 8))
    box(X-.6,1.775,.56,1.15,.03,2.0,fw(3) if fire else warm if not day else mat('#4a5a60','gloss',rough=.1),0);[box(X-.6+s*.30,1.74,.56,.54,.05,1.98,tk,.012,rot=(0,0,0)) for s in((-1,1) if not fire else (-1,))]
    for s in(-1,1):
        if fire and s>0:continue
        box(X-.6+s*.30,1.71,1.45,.36,.02,.86,warm if not day else mat('#7a8a90','gloss',rough=.1),0);[box(X-.6+s*.30,1.70,.72+q*.32,.38,.02,.24,tk2,.01) for q in range(2)];ball(X-.6+s*.07,1.68,1.42,.026,mat('#e0b04a','metal',rough=.2))
    # ป้ายพระจันทร์เหนือบันได โคมแขวน ไม้กระถาง เก้าอี้โยก
    box(X-.6,.42,2.62,1.15,.05,.42,tk2,.02);moon_emblem(X-.6,.385,2.83,.15,.6 if fire or day else 2.4)
    if not fire:
        for i,x in enumerate((X-2.35,X+1.0,X+2.55)):
            sw=.06*math.sin(a2+i*1.3);hanging(x,.95,2.80,.42,3 if day else 26,swing=sw,shade='#c8553d',r=.05,glow=3 if day else 30)
        if not day:lamp(X-.6,1.0,2.5,30,'#ffc070',.2)
    for i,(x,y,s) in enumerate(((X-1.55,.12,1.0),(X+.32,.12,1.1),(X+3.65,.3,1.5),(X-3.75,.35,1.6))):plant(x,y,0,s,i+2,['#a8562f','#3f7a86','#a8562f','#c8a04a'][i])
    # ลังกระดาษเก่ากองบนระเบียงและบนสนาม แฟ้มโผล่
    bx=mat('#b48a5a','concrete',rough=.7,var=.18,scale=3);tp=mat('#d8c090','gloss',rough=.4)
    def crate(x,y,z,w,d,h,rz,op=0):
        k=grp();box(0,0,0,w,d,h,bx,.012);box(0,-d/2-.003,h*.42,w*1.0,.004,.055,tp,0);box(0,-d/2-.004,h*.62,w*.34,.004,h*.2,mat('#f0e8d4','wall',var=0),0)
        if op:
            box(0,0,h-.004,w*.9,d*.9,.006,mat('#3a2a1e','wall'),0);[box(-w*.38+q*w*.085,0,h-.06,w*.05,d*.75,r.uniform(.08,.14),mat(r.choice(['#e8dfc8','#4a6a8a','#a8503c','#d8b060']),'wall',var=.05),0) for q in range(9)];[box(s*w*.56,0,h-.05,.012,d*.96,.16,bx,0,rot=(0,s*32,0)) for s in(-1,1)]
        endgrp(k,(x,y,z),rz)
    i=0
    for x,y,n in((X-2.95,1.0,3),(X-2.42,1.15,3),(X+1.55,1.12,4),(X+2.05,1.0,2),(X+2.95,1.05,3)):
        for q in range(n):crate(x+r.uniform(-.03,.03),y,.56+q*.335,.46,.40,.33,r.uniform(-7,7),op=(q==n-1));i+=1
    for x,y,rz,o in((2.75,-.55,14,1),(3.35,-.35,-8,0),(3.05,-.42,4,1)):crate(x,y,.0 if i<99 and x!=3.05 else .33,.5,.42,.33,rz,o)
    # ถังเผากระดาษ ควันบาง (ขวาล่าง) กระดาษไหม้ปลิว
    dx,dy=3.95,-1.0;cyl(dx,dy,0,.30,.80,mat('#6a3e2e','metal',rough=.6,var=.5),seg=32);[ring(dx,dy,z,.305,.014,mat('#4a2c22','metal'),rot=(0,0,0)) for z in(.05,.28,.52,.79)]
    if not fire:
        for q in range(9):a=q*.7;ball(dx+.17*math.cos(a),dy+.17*math.sin(a),.76,.045,mat('#ff6a2a','emit',emit=(2 if day else 6)*(.6+.4*math.sin(a2+q*2))),(1,1,.5))
        smoke(dx,dy+.1,1.0,.75,1.7,ph,3,'#c8c4cc' if day else '#8a88a8',.20,.6)
        if not day:lamp(dx,dy-.2,1.05,8+3*math.sin(a2*2),'#ff8a40',.1)
        petals(5,(ph*1)%1,(dx-.2,dx+.3),(dy-.1,dy+.2),.9,2.6,77,.035,('#2a2422','#ff8a3a','#4a403a'))
    # ต้นศรีตรังใหญ่ซ้ายคลุมเรือน กลีบร่วง ฉากหลัง
    jac(-4.0,1.2,0,6.3,3.3,3,day,3400,.05*math.sin(a2));
    if not fire:petals(46,ph,(-6.2,3.5),(-3.4,.7),.02,5.4,21,.05,JAC if day else ('#a890f0','#c0a8ff','#8a70d8','#d0c0ff'))
    B=[bush(1.6,1.2,800,.2,i,('#3c7048','#548a50','#2f5c3c') if day else ('#1c3a40','#264c50','#163238'),8,trunk=1.2) for i in range(3)]
    for i in range(22):inst(B[i%3],-13+i*1.3+r.uniform(-.4,.4),11+r.uniform(0,3),-.2,r.uniform(1.0,1.9),r.uniform(0,6))
    if not day and not fire:stars(70,60,10,34,38,9);ball(23.2,55,20.6,1.35,mat('#fff2cc','emit',emit=3.2));ball(23.8,54,20.6,1.2,mat('#111a3a','emit',emit=.8))
    # ไฟสนาม
    if not day and not fire:
        for x,y in((-1.0,-2.2),(1.75,-2.6),(-.9,-4.4)):cyl(x,y,0,.03,.34,mat('#26343a','metal'),seg=12);ball(x,y,.38,.055,mat('#ffd890','emit',emit=16));lamp(x,y,.48,7,'#ffc070',.12)
        lamp(-4.4,-1.6,.25,140,'#c8a8ff',.3,'SPOT',look=(-3.9,1.0,4.8),spot=75)
    if fire:
        # ไฟลามจากชั้นล่างขวาขึ้นหลังคา ควันหนา ประกายไฟ
        for i,(x,y,z,s) in enumerate(((X+2.55,1.42,1.35,1.75),(X+1.05,1.42,1.40,1.45),(X+2.55,1.40,3.10,2.15),(X+1.05,1.40,3.12,1.80),(X-.45,1.45,.66,1.35),(X+3.1,.42,.62,1.25),(X+1.75,.40,.62,1.05),(X+1.7,1.15,5.05,2.3),(X+2.95,1.15,5.00,2.0),(X+.55,1.2,5.10,1.5),(X-.6,1.42,3.14,1.35),(2.75,-.62,.34,.75),(3.25,-.62,.20,.55))):flame(x,y,z,s,ph,i*3+1)
        lamp(X+2.2,-.2,2.4,520*(1+.15*math.sin(a2*2)),'#ff7a30',.7);lamp(X+1.6,.3,4.8,330*(1+.15*math.sin(a2+1)),'#ff8a3a',.7);lamp(X-.6,.4,1.4,110,'#ff9a48',.4)
        for i,(x,z) in enumerate(((X+2.4,6.3),(X+.9,5.9),(X+3.2,5.4))):smoke(x,3.2,z,3.6,3.4,(ph+i*.33)%1,i*5+2,'#3a2a34',.85,.35)
        sparks(110,ph,(X-2.4,X+4.4),(-.9,2.2),1.0,7.6,31)
    lamp(-5,-8,6,420 if day else 60 if fire else 330,'#fff0d8' if day else '#7f98f0',3.0,'AREA',look=(0,1,1.5))
    if day:
        s=bpy.data.lights.new('sun','SUN');s.energy=3.2;s.color=hx('#fff0d0');s.angle=.02;o=bpy.data.objects.new('sun',s);bpy.context.collection.objects.link(o);o.rotation_euler=(math.radians(52),0,math.radians(-32))
LAMPS=[('l1',(-1.45,.95,2.33)),('l2',(1.9,.95,2.33)),('l3',(3.45,.95,2.33)),('gl1',(-1.0,-2.2,.38)),('gl2',(1.75,-2.6,.38)),('gl3',(-.9,-4.4,.38)),('drum',(3.95,-1.0,.85)),('moon',(.3,.38,2.83)),('tree',(-4.0,1.2,5.0)),('w1',(-1.4,1.77,3.9))]
if __name__=='__main__':run2('u_fund',build,(0,0,640,380),LAMPS,thr=7,feather=8)
