# ชิ้นส่วนตอน 41: โลงขาวขอบทอง พวงหรีด รูปหน้าศพ ศาลาเสาขาว ช่องอัฐิ ตู้โทรศัพท์ โต๊ะหน้าศาลา กล่องข้าว หม้อแกง
from u_s40lib import *
from u_wake import wreath
from u_temple import spire
from u_s15lib import rain
GOLD=lambda:mat(GO,'metal',rough=.32,var=.22)
def coffin(x,y,z,L=1.95,rz=0,s=1.0):
    # โลงไม้ขาวลายทองบนแท่นผ้าขาว
    k=grp();w=mat('#f0ece0','wood',rough=.4,var=.08);g=GOLD()
    loft([(0,0,0,L*.47,.27,0,4,0),(.05,0,0,L*.50,.30,0,4,0),(.10,0,0,L*.485,.285,0,4,0)],w,4) if 0 else 0
    box(0,0,0,L,.62,.10,w,.02);box(0,0,.10,L*.95,.56,.36,w,.015);box(0,0,.46,L,.62,.06,w,.02);box(0,0,.52,L*.96,.54,.09,w,.03);box(0,0,.61,L*.80,.38,.05,w,.02)
    [box(0,-.313,zz,L*1.005,.012,.018,g,.002) for zz in(.03,.085,.475,.505)];[box(q*L*.5,0,.475,.012,.63,.018,g,.002) for q in(-1,1)]
    for i in range(6):X=-L*.40+i*L*.16;[ball(X+math.cos(a)*.05,-.284,.28+math.sin(a)*.05,.020,g,(1,.35,1)) for a in[j*math.tau/6 for j in range(6)]];ball(X,-.286,.28,.020,g,(1,.5,1));tube([(X+L*.08,-.284,.14),(X+L*.055,-.286,.28),(X+L*.08,-.284,.42)],.008,g)
    return endgrp(k,(x,y,z),rz,s)
def pframe(x,y,z,s=1.0,rz=0,rx=0,w=.42,h=.54):
    # รูปหน้าศพ: เห็นแค่เงาครึ่งตัวสีเทาอ่อน ไม่มีหน้า
    k=grp();g=GOLD();box(0,0,0,w,.03,h,g,.01);box(0,-.018,.035,w-.07,.006,h-.07,mat('#b9cbd2','fabric',var=.10),0);ball(0,-.023,h*.58,.085,mat('#6c7c86','fabric',var=.06),(1,.05,1.18));ball(0,-.023,h*.22,.15,mat('#6c7c86','fabric',var=.06),(1,.04,.72));e=endgrp(k,(x,y,z),rz,s);e.rotation_euler[0]=math.radians(rx);return e
def bouquet(x,y,z,rz=0,s=1.0,c=('#f4eee4','#f0c4d0'),seed=0,lay=1):
    k=grp();r=random.Random(seed);p=mat('#d8c8a8' if seed%2 else '#b8d0c8','fabric',var=.12);[tube([(q*.012,0,0),(q*.004,0,.10),(q*.03,0,.22)],.006,mat('#5a8a42','fabric')) for q in range(-3,4)];loft([(.08,0,0,.030,.026,0,1,0),(.18,0,0,.075,.05,.03,6,0),(.27,0,0,.13,.08,.06,7,0)],p,26,cap=False);tube([(-.034,-.03,.10),(0,-.04,.11),(.034,-.03,.10)],.010,mat('#c84a5a','gloss'));leaves(0,0,.29,.17,.10,150,.07,('#3f7e4e','#2f6a42','#5a9a4e'),seed);[ball(.15*math.sqrt(r.random())*math.cos(a),.09*math.sin(a),.31+r.uniform(0,.10),r.uniform(.026,.040),mat(c[i%len(c)],'fabric',var=.1),(1,1,.8)) for i,a in enumerate([r.uniform(0,6.28) for _ in range(26)])];e=endgrp(k,(x,y,z),rz,s);e.rotation_euler[0]=math.radians(78 if lay else 0);return e
def boxmeal(x,y,z,rz=0,s=1.0,op=0):
    k=grp();f=mat('#f2efe4','gloss',rough=.55,var=.05);box(0,0,0,.21,.17,.05,f,.016);box(0,0,.05,.215,.175,.016,mat('#e8e4d6','gloss',rough=.5),.01);[tube([(-.112,yy,.02),(0,yy,.071),(.112,yy,.02)],.0035,mat('#4aa05a','gloss')) for yy in(-.012,.012)];return endgrp(k,(x,y,z),rz,s)
def salapost(x,y,h=3.1,s=1.0):
    w=mat('#ece6d8','concrete',var=.12);g=GOLD();box(x,y,0,.42,.42,.28,w,.03);cyl(x,y,.28,.145,h-.28,w,seg=30);[ring(x,y,z,.152,.018,g,rot=(0,0,0)) for z in(.34,h-.30,h-.18)];box(x,y,h-.12,.36,.36,.12,w,.02)
