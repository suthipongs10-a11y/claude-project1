# หน้าโรงแรมดอนเดือนคืนปิดประตูน้ำ ปี 2548: โรงแรมใหม่ไฟทุกบาน รถเก๋งสีฟ้าใหม่จอดใต้มุข ธงราว โต๊ะงานเลี้ยง คนในเงา
from u_s21lib import *
CAM=(-.6,-7.4,1.75);LOOK=(.25,4,2.15)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=26,sky=('#0b1230','#4a4478',1.0),exposure=1.15,seed=311);r=random.Random(51)
    terrain(-26,26,-10,40,.4,lambda x,y:.03*fbm(x,y,.6,3)+max(0,abs(x)-11)*.3,mat('#7a5a44','concrete',var=.35,scale=1.4,rough=.9));grass(900,(-10,10),(-5,5),lambda x,y:.03*fbm(x,y,.6,3),('#4d6a3c','#3f5a34','#5e7a44'),(.08,.26),4,blades=7,phase=ph,amp=.04,keep=lambda x,y:abs(x)>4.6)
    W=[mat(q,'wood',rough=.4,var=.26) for q in('#96683f','#865a36','#a6764a')];wd=mat('#5a3422','wood',rough=.35,var=.25);wh=mat('#efe4cc','wall',var=.08);rf=mat('#7a3428','concrete',var=.3,scale=3);wl=mat('#ffd08a','emit',emit=1.5);wl2=mat('#ffc070','emit',emit=1.0);br=mat('#c8a050','metal',rough=.25)
    # อาคารไม้สองชั้นครึ่ง
    y0=7.2;box(0,y0+2.2,0,13.0,4.4,.42,mat('#9a9080','concrete',var=.3),.03)
    for fl in range(2):
        z=.42+fl*2.75;box(0,y0+2.4,z,12.4,3.8,2.7,W[1],0);[box(-6.1+i*.245,y0+.48,z,.235,.05,2.65,W[(i*5+fl)%3],.004) for i in range(51)]
        for i in range(6):
            x=-5.2+i*2.08
            if fl==0 and i in(2,3):continue
            box(x,y0+.44,z+.85,1.10,.05,1.30,wl if (i+fl)%4!=1 else wl2,0);[box(x+q,y0+.39,z+.80,.07,.08,1.40,wd,.006) for q in(-.58,0,.58)];[box(x,y0+.39,z+q,1.24,.08,.07,wd,.006) for q in(.78,1.48,2.16)];[box(x+q*.86,y0+.40,z+.82,.46,.05,1.36,wd,.01) for q in(-1,1)]
            if (i*3+fl)%5==0:ball(x+.2,y0+.40,z+1.55,.11,mat('#2a1c14'),(1,.3,1.1));box(x+.2,y0+.40,z+.86,.36,.02,.58,mat('#2a1c14'),.08)
        box(0,y0+.15,z+2.62,12.9,.9,.12,wd,.015)
    [tube([(-6.3,y0-.15,.42+2.75+q),(6.3,y0-.15,.42+2.75+q)],.035,wh) for q in(.85,.15)];[box(-6.2+i*.31,y0-.15,3.27,.05,.05,.75,wh,.004) for i in range(41)]
    mesh([(-7,y0-.7,5.9),(7,y0-.7,5.9),(5.6,y0+2.2,7.5),(-5.6,y0+2.2,7.5)],[(0,1,2,3)],rf);[tube([(-6.9+i*.46,y0-.72,5.91),(-5.55+i*.37,y0+2.18,7.51)],.035,rf) for i in range(31)]
    # มุขรับรถ ประตู บันได ป้าย (ไม่มีตัวหนังสืออ่านได้)
    [cyl(x,y0-2.6,0,.15,3.1,wh,seg=26) for x in(-2.0,2.0)];[box(x,y0-2.6,0,.42,.42,.3,wh,.02) for x in(-2.0,2.0)];box(0,y0-1.3,3.1,4.8,3.4,.16,wd,.02);mesh([(-2.6,y0-3.1,3.26),(2.6,y0-3.1,3.26),(0,y0-3.1,4.35),(-2.6,y0+.4,3.26),(2.6,y0+.4,3.26),(0,y0+.4,4.35)],[(0,1,2),(0,2,5,3),(1,4,5,2)],rf)
    box(0,y0-3.0,3.42,1.7,.06,.36,mat('#3f6a58','gloss',rough=.3),.02);[box(-.55+i*.27,y0-3.05,3.53,.17,.02,.14,br,.01) for i in range(5)];[box(0,y0-.2-.30*i,0,2.9+.2*i,.34,.42-.14*i,mat('#b0a690','concrete',var=.3),.015) for i in range(3)];box(0,y0+.42,.42,1.7,.06,2.25,wl,0);[box(q*.90,y0+.38,.42,.10,.10,2.3,wd,.01) for q in(-1,0,1)];[box(q*1.25,y0+.40,.42,.55,.06,2.2,wd,.015) for q in(-1,1)]
    # โคมใต้มุข ราวธงกระดาษกับไฟราว
    for x in(-1.0,1.0):cyl(x,y0-1.8,2.74,.13,.26,mat('#ffd9a0','emit',emit=7),seg=20,bev=.02);tube([(x,y0-1.8,3.1),(x,y0-1.8,3.0)],.012,br)
    lamp(0,y0-1.9,2.6,240,'#ffbe74',.6);cs=[mat(c,'fabric',var=.1) for c in('#d8503a','#e8b848','#4a8a9a','#efe4cc')];bl=mat('#ffe0a0','emit',emit=14)
    for k,(a,b_) in enumerate((((-7,1.2,3.6),(-2.0,y0-2.6,3.1)),((7,1.6,3.6),(2.0,y0-2.6,3.1)))):
        ps=sag(a,b_,.5,22);tube(ps,.010,wd);cyl(a[0],a[1],0,.06,3.7,wd,seg=12)
        for i in range(1,21):x,y,z=ps[i];sw=.03*math.sin(a2+i);i%2 and mesh([(x-.11,y,z),(x+.11,y,z),(x+sw,y,z-.24)],[(0,1,2)],cs[(i//2+k)%4]);i%2==0 and ball(x,y,z-.05,.030,bl)
    # รถเก๋งสีฟ้าใหม่เอี่ยม จอดใต้มุข คนยืนข้างรถเป็นเงา โต๊ะงานเลี้ยง ลังน้ำ หมา
    e=sedan(.45,2.2,64,'#6fa0a8',head=1.6,tail=.5) if 0 else oldcar(.55,2.6,62,0,.0);person(-1.55,2.9,0,150,.98,'#20242c','#17191f','#0e0c0a');person(2.75,4.6,.0,196,1.02,'#efe8d8','#2a2c34','#14100f',face=1,arm=1)
    for q in(-5.4,5.5):cyl(q,2.6,.72,.62,.04,mat('#efe4d0','fabric'),seg=36);cyl(q,2.6,0,.60,.72,mat('#e6dac4','fabric',var=.1),r2=.56,seg=30);[cyl(q+.32*math.cos(i*1.3),2.6+.32*math.sin(i*1.3),.76,.035,.13,mat('#a8d0d8','gloss',rough=.05) if i%2 else br,seg=16) for i in range(5)]
    b=.02*math.sin(a2);person(-5.1,3.5,0,190,.95,'#c86a7a','#5a3a4a','#17110f',True,face=1,arm=1);person(-6.2,3.2,0,150,1.0,'#5a7a5a','#2a2c34',face=1);person(5.0,3.6,0,170,.96,'#e8b060','#3a3028','#17110f',face=1,arm=1);person(6.4,3.1,abs(b),215,.92,'#8a6aa0','#3a2a3a','#17110f',True,face=1)
    plamp(-1.15,1.9,.02,.2,ph,70,1.2);[tree(x,y,h,1.6,int(x*3)+70,0) for x,y,h in((-9,9,6),(9.4,8.4,6.4),(-11,16,7),(12,17,7))];hills(False,0);stars(150,110,16,60,90,23);ball(20,95,33,2.0,mat('#fff2d8','emit',emit=5))
    [mist_card(-4+i*3+.4*math.sin(a2+i),.5+i*1.5,.5,8,1.0,'#ffb080',.16,.7,seed=i) for i in range(3)]
    lamp(12,-3,11,1.1,'#8aa4ec',0,'SUN',look=(0,3,0));lamp(-1,-8,4,110,'#7a80d0',3,'AREA',look=(0,3,1.5));[lamp(q,3.0,3.3,60,'#ffc684',.4) for q in(-5.4,5.5)]
LAMPS=[('porch',(0,5.4,2.8)),('lamp',(-1.15,1.9,.35)),('bulbL',(-4.5,3,2.9)),('bulbR',(4.5,3,2.9))]
if __name__=='__main__':run2('u_dfront48',build,(0,0,640,384),LAMPS,thr=6,feather=4)
