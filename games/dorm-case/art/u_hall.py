# โถงชั้นหนึ่งหอสมุดหลังม่านเหล็กลง: ม่านเหล็กเต็มผนัง เครื่องยืมหนังสือเอง ประตูหมุน เคาน์เตอร์ บันไดใหญ่ ไฟฉุกเฉินเขียว
from u_s14lib import *
CAM=(.1,-6.0,1.95);LOOK=(.1,.6,1.45)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=28,sky=DAWN if day else NIGHT,exposure=.05 if day else 1.0,seed=81);r=random.Random(4)
    wl=mat('#c9b892','wall',var=.14,scale=1.3);st=mat('#7e8f94','metal',rough=.38,var=.22,scale=3);sh=mat('#93a3a6','metal',rough=.42,var=.28,scale=2);dk=mat('#2a3338','metal',rough=.4,var=.2);wd=mat('#7a4a2a','wood',rough=.3,var=.3);wd2=mat('#4c2f1d','wood',var=.3);br=mat('#d8b45c','metal',rough=.25,var=.1)
    X=5.2;Y=2.2;wall(Y,-X,X,0,4.6,wl,holes=[(-2.7,0,.0,2.75),(.4,0,3.1,2.75)])
    for s in(-1,1):box(s*X,-1,0,.2,8,4.6,wl,0)
    box(0,-1,4.6,11,8,.12,mat('#b8ab8c','wall',var=.1),0);tiles(-5.4,5.4,-6,2.2,.62,('#6f6a60','#77726a','#666158'),'#3a3832',rough=.12,seed=5)
    # กระเบื้องลายวงกลมกลางโถง
    for R,c in((1.55,'#8a4636'),(1.25,'#cdb98a'),(1.05,'#37625c'),(.35,'#d8b45c')):cyl(.1,-1.9,.001+.003*(1.7-R),R,.003,mat(c,'tile',rough=.12,var=.15),seg=64)
    # ม่านเหล็กสองบาน แสงลอดซี่จากข้างนอก
    for cx in(-1.35,1.75):shutter(cx,Y+.12,0,2.7,2.75,sh,.095,st);frame(cx,Y-.02,0,2.7,2.75,wd2,.1,1,1,.12)
    for cx in(-1.35,1.75):
        for i in(7,15,22):
            for k in range(9):box(cx-1.1+k*.275,Y+.055,.1+i*.095,.09,.01,.014,mat('#ffd2a0' if day else '#5f8ae0','emit',emit=7 if day else 2.2),0)
    # คานกับชั้นลอย ราวกันตก ชั้นหนังสือเหนือโถง
    box(0,1.35,3.05,10.4,1.7,.16,mat('#a8987a','wall',var=.12),.02);box(0,.5,3.2,10.4,.06,.05,br,.01)
    for i in range(41):box(-5+i*.25,.5,3.21,.02,.02,.72,dk,0)
    box(0,.5,3.92,10.4,.09,.06,wd,.02)
    for i in range(5):rack(-4.0+i*2.0,1.9,3.21,1.8,1.35,3,wd2,seed=i+3)
    exitsign(.2,2.12,2.78,1.0 if not day else .8)
    # เครื่องยืมเอง: ตู้โค้ง จอเรือง ถาดวางหนังสือ สลิปโผล่
    x,y=-3.45,.55;tl=mat('#2f7a78','gloss',rough=.3,var=.12)
    box(x,y,0,.78,.5,.95,mat('#e4dcc4','gloss',rough=.4,var=.06),.05);box(x,y-.03,.95,.92,.62,.06,tl,.02);box(x,y+.16,1.0,.62,.12,.72,mat('#e4dcc4','gloss',rough=.4,var=.06),.04);p=.5+.5*math.sin(a2)
    box(x,y+.094,1.14,.5,.012,.46,mat('#7fd8d4','emit',emit=(1.0 if day else 2.6)*(1+.10*p)),0);Q=y+.086
    box(x,Q,1.47,.42,.004,.07,mat('#1b5a62','emit',emit=.8),0);
    for i in range(3):box(x-.13,Q,1.2+i*.075,.12,.004,.045,mat('#f4fffb','emit',emit=2.2),0);box(x+.08,Q,1.21+i*.075,.2,.004,.02,mat('#1b5a62','emit',emit=.6),0)
    ball(x+.36,y+.09,1.2,.018,mat('#58ff9a','emit',emit=2+8*p));box(x-.12,y-.12,1.012,.4,.32,.008,mat('#3a4a50','fabric',var=.1),0);box(x-.12,y-.12,1.02,.24,.32,.04,mat('#a8382c','fabric',var=.15),.004,rot=(0,0,8))
    box(x+.31,y+.06,1.02,.16,.18,.13,dk,.01);mesh([(x+.26,y-.03,1.13),(x+.36,y-.03,1.13),(x+.36,y-.10,1.10+.01*p),(x+.26,y-.10,1.10+.01*p),(x+.36,y-.13,1.03),(x+.26,y-.13,1.03)],[(0,1,2,3),(3,2,4,5)],mat('#f4eedc','wall',var=0),True)
    box(x,y-.26,.18,.5,.02,.5,tl,.02);lamp(x,y-.35,1.35,9 if not day else 4,'#7fe0da',.2)
    # ประตูหมุนสามขาสองชุด
    for k,gx in enumerate((-.55,.65,1.85)):
        box(gx,-.35,0,.24,1.0,.92,st,.04);box(gx,-.35,.92,.27,1.04,.04,dk,.02);ball(gx,-.72,.97,.024,mat('#ff5a40' ,'emit',emit=3+3*(1-p)))
        if k<2:
            c=(gx+.14,-.35,.78)
            for j in range(3):q=.5+j*math.tau/3;tube([c,(c[0]+.40,c[1]+.22*math.cos(q),c[2]+.22*math.sin(q))],.018,mat('#d4d8dc','metal',rough=.2))
    # เคาน์เตอร์บริการขวา โคมเขียว กระดิ่ง ตะกร้า
    cx,cy=3.75,.2;box(cx,cy,0,2.0,.7,.96,wd,.02);box(cx,cy-.04,.96,2.2,.86,.06,wd2,.02)
    for i in range(4):box(cx-.74+i*.49,cy-.36,.14,.42,.02,.68,mat('#8a5632','wood',rough=.35,var=.25),.015)
    banker(cx-.35,cy+.05,1.02,1.0 if not day else .5);pile(cx+.45,cy,1.02,5,.3,.23,.045,seed=4);cyl(cx+.05,cy-.22,1.02,.06,.016,dk,seg=20);ball(cx+.05,cy-.22,1.035,.052,br,(1,1,.75))
    box(cx-.78,cy-.1,1.02,.3,.4,.02,mat('#7a2230','fabric',var=.1),.004);box(cx-.78,cy-.1,1.04,.27,.36,.01,mat('#efe8d4','wall',var=.03),0)
    for i in range(7):box(cx-.78,cy+.03-i*.04,1.051,.2*(1 if i%3 else .7),.005,.001,mat('#3a4470' if i%2 else '#a83a30','wall',var=0),0)
    # ชั้นหนังสือใหม่หน้าโถง ต้นไม้ ม้านั่ง
    plant(-4.6,1.2,0,2.4,5);plant(4.75,1.45,0,2.1,9,'#3a6a66')
    for bx in(-2.35,):
        box(bx,-1.5,.42,.55,1.5,.09,mat('#7a3a2c','fabric',var=.15),.03)
        for s in(-.6,.6):box(bx,-1.5+s,0,.46,.06,.42,dk,.01)
    # กระเป๋าเป้กับขวดน้ำของคนที่ติดอยู่
    box(-2.35,-1.75,.51,.34,.26,.42,mat('#3f5f8a','fabric',var=.2),.07);box(-2.35,-1.9,.56,.24,.08,.2,mat('#35507a','fabric',var=.2),.04);cyl(-2.25,-1.15,.51,.04,.2,mat('#9ad4e8','glass'),seg=16);cyl(-2.25,-1.15,.71,.02,.03,mat('#e8ecee','gloss'),seg=12)
    # ผ้าคลุมกับหมอนรองคอบนพื้น รองเท้าแตะ
    trolley(2.75,-1.35,0,24,5)
    # โคมใหญ่กลางโถง แกว่งแผ่วจากลมแอร์
    hx_,hz=hanging(.1,-.6,4.6,1.22,34 if not day else 12,'#ffc98a',.02*math.sin(a2),None,.05,10)[0::2]
    for i in range(12):
        a=i*math.tau/12;tube([(hx_+.34*math.cos(a),-.6+.34*math.sin(a),hz+.1),(hx_+.30*math.cos(a),-.6+.30*math.sin(a),hz-.2)],.012,br)
    ring(hx_,-.6,hz+.1,.34,.016,br,(0,0,0));ring(hx_,-.6,hz-.2,.30,.016,br,(0,0,0))
    if day:
        lamp(-1.35,1.9,1.5,42,'#ffc090',(2.4,2.2),'AREA',look=(-1.0,-2,0));lamp(1.75,1.9,1.5,42,'#ffc090',(2.4,2.2),'AREA',look=(1.6,-2,0));lamp(0,-5.6,3.6,120,'#c4d4ff',3,'AREA',look=(0,1,1.4));lamp(0,.9,4.4,40,'#ffd8b0',(8,.4),'AREA',look=(0,1.7,3.5))
    else:
        lamp(.2,1.9,2.7,9,'#3fe090',.3);lamp(-4,-4.6,3.4,70,'#5f7ce0',1.8,'AREA',look=(-1.4,1,.8));lamp(4.4,-4.4,3.4,52,'#6a86e0',1.8,'AREA',look=(1.8,1,.8));lamp(0,.95,4.45,18,'#ffc080',(8,.3),'AREA',look=(0,1.8,3.4))
LAMPS=[('kiosk',(-3.45,.63,1.35)),('banker',(3.4,.22,1.25)),('chand',(.1,-.6,3.33)),('exit',(.2,2.08,2.9)),('gate',(.65,-.72,.97))]
if __name__=='__main__':run2('u_hall',build,(60,30,420,220),LAMPS,thr=6,feather=8)
