# ร้านซ่อมพัดลมของลุงคำ: พัดลมยี่สิบกว่าตัวหมุนพร้อมกันคนละจังหวะ ตัวเดียวไม่หมุน แผงเครื่องมือ โต๊ะซ่อมกับแว่นที่วางไว้ ประตูม้วนเปิดครึ่ง
from u_s19lib import *
CAM=(.02,-3.35,1.42);LOOK=(-.02,.9,1.16)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=27,sky=NIGHT,exposure=1.35,seed=193);r=random.Random(8);X=2.7;Y=1.9
    wl=mat('#7a8a7c','wall',var=.35,scale=1.6);wd=mat('#8a5f3c','wood',rough=.5,var=.3);w2=mat('#5e4028','wood',rough=.5,var=.3);dk=mat('#17191d','gloss',rough=.4,var=.06);st=mat('#a4aca8','metal',rough=.35,var=.25);ru=mat('#8a5a3c','metal',rough=.55,var=.4)
    tiles(-3,3,-5,2.2,.42,('#6a5a4c','#5e5044','#746454'),'#2c2622',rough=.35,seed=6);wall(Y,-X,X,0,3,wl);[box(s*(X+.05),-1.2,0,.1,6.4,3,wl,0) for s in(-1,1)];box(0,-1.2,3,6,6.6,.06,mat('#3a3a34','wood',var=.3),0)
    # ชั้นไม้สี่ชั้นเต็มผนัง พัดลมบนชั้น
    cs=['#5a9a9a','#d8c49a','#c86a5a','#7aa86a','#e0a848','#6a86b8','#b8b0a4','#a86a90'];n=0
    for j,z in enumerate((.52,1.18,1.84)):
        box(-.35,Y-.24,z-.04,4.3,.46,.045,wd,.008);[box(x,Y-.24,z-.70 if j else 0,.05,.40,.66 if j else .5,w2,.006) for x in(-2.45,-1.05,.35,1.78)]
        for i in range(8):
            x=-2.22+i*.545+(j%2)*.05;R=(.17,.20,.15,.19)[(i+j)%4];sp=(1,2,-1,3)[(i*3+j)%4];dead=(i==5 and j==1);a=i*37+j*20+(0 if dead else ph*90*sp)
            if x>1.72:continue
            fan(x,Y-.26,z,R,a,cs[(i*3+j*5)%8] if not dead else '#e8e0cc',(-6,4,-3,7,0,5,-8,2)[(i+j)%8],.10+.02*(i%3),tag=('#f0d870' if dead else None if (i+j)%3 else '#f4ead0'),blade=['#7ad0cc','#f0e0a8','#f09a84','#a8d890','#ffd070','#94b4f0','#e8e4dc','#e0a0cc'][(i*3+j*5)%8] if not dead else '#c83a2e')
    # พัดลมเพดานใบใหญ่หมุนช้า
    k=grp();cyl(0,0,2.62,.11,.14,ru,seg=24);cyl(0,0,2.72,.02,.3,dk,seg=10);[box(math.cos(math.radians(q*120+ph*120))*.46,math.sin(math.radians(q*120+ph*120))*.46,2.66,.74,.13,.012,wd,.004,rot=(4,0,q*120+ph*120)) for q in range(3)];endgrp(k,(-.9,-.5,0))
    # พัดลมตั้งพื้นสองตัวข้างหน้า
    fan(-1.98,-.30,0,.27,ph*180+20,'#4a7a90',24,.92,tag='#f4ead0',blade='#8ac8f0');fan(1.75,-.55,0,.24,ph*270+50,'#c89a48',-22,.52,blade='#ffd070')
    # โต๊ะซ่อม: โคม แว่น ไขควงเรียง มอเตอร์ผ่าครึ่ง ขดลวดทองแดง โทรศัพท์บ้าน วิทยุ
    T=.76;tx,ty=.35,-.25;box(tx,ty,T-.05,1.75,.72,.05,wd,.012);[box(tx+sx*.80,ty+sy*.28,0,.06,.06,T-.05,w2,.006) for sx in(-1,1) for sy in(-1,1)];box(tx,ty-.33,T-.17,1.6,.03,.11,w2,.006)
    cyl(tx-.12,ty-.02,T+.09,.10,.16,ru,rot=(0,90,0),seg=28);[tube([(tx-.12+.07*math.cos(q)*0+(-.05+.02*(q%5)),ty-.02+.07*math.cos(q*.9),T+.09+.07*math.sin(q*.9)),(tx-.12+(-.03+.02*(q%5)),ty-.02+.072*math.cos(q*.9+.5),T+.09+.072*math.sin(q*.9+.5))],.007,mat('#d88848','metal',rough=.2)) for q in range(14)]
    [cyl(tx-.62+.13*i,ty+.16,T,.045,.07,mat('#d88848','metal',rough=.2,var=.2),seg=22) for i in range(3)]
    for i,c in enumerate(('#c8504a','#e0b04a','#4a7ab0','#5a9a5a')):cyl(tx+.18+i*.05,ty-.20,T+.012,.012,.09,mat(c,'gloss'),rot=(90,0,0),seg=12);cyl(tx+.18+i*.05,ty-.10,T+.012,.004,.12,st,rot=(90,0,0),seg=8)
    [ring(tx-.36+s*.032,ty-.19,T+.026,.024,.0026,dk,rot=(70,0,0)) for s in(-1,1)];tube([(tx-.336,ty-.19,T+.03),(tx-.384,ty-.19,T+.03)],.002,dk);[tube([(tx-.36+s*.056,ty-.19,T+.03),(tx-.36+s*.060,ty-.09,T+.012)],.002,dk) for s in(-1,1)]
    k=grp();box(0,0,0,.22,.19,.07,mat('#c8423a','gloss',rough=.25),.03);[ball(-.045+.045*(i%3),-.03+.045*(i//3)-.02,.075,.013,mat('#f0e8d8','gloss')) for i in range(9)];tube([(-.12,.055,.095),(-.09,.055,.125),(.09,.055,.125),(.12,.055,.095)],.020,mat('#c8423a','gloss',rough=.25));endgrp(k,(tx+.60,ty+.06,T),-12)
    box(tx+.40,ty+.22,T,.26,.10,.16,mat('#6a4630','wood',rough=.35),.02);cyl(tx+.34,ty+.165,T+.08,.045,.01,dk,rot=(90,0,0),seg=22);ball(tx+.47,ty+.165,T+.11,.013,mat('#ffb060','emit',emit=round(6+2*math.sin(a2*2),2)))
    stool(tx-.25,-1.05,'#c8504a',.44,.17);cloth(tx-.25,-1.05,.47,.24,.16,mat('#e8dcc0','fabric',var=.15),0,.02,3,2)
    # แผงเครื่องมือกับปฏิทินบนผนังขวา ใบพัดแขวน สายไฟ
    box(X-.02,.25,1.25,.04,1.5,1.05,mat('#5a4a3a','wood',var=.25),.01)
    for i in range(6):y=-.35+i*.22;tube([(X-.06,y,2.15),(X-.06,y,1.85-.05*(i%3))],.012,[st,ru,dk][i%3]);cyl(X-.06,y,2.14,.026,.09,mat(['#c8504a','#e0b04a','#4a7ab0'][i%3],'gloss'),seg=12)
    for i in range(3):[ball(X-.07,-.15+i*.42+.07*math.cos(q*math.tau/4+i),1.50+.07*math.sin(q*math.tau/4+i),.055,mat(['#9ad0c8','#e8d8a8','#d89a8a'][i],'gloss',rough=.2),(.12,1,.7)) for q in range(4)]
    box(X-.03,1.35,1.55,.01,.40,.55,mat('#f0ead8','wall',var=.05),0);box(X-.036,1.35,1.92,.01,.40,.18,mat('#c8504a','wall',var=.05),0)
    # ประตูม้วนเปิดครึ่ง ถนนกลางคืนด้านขวาไกล (ช่องผนัง) ป้ายร้าน
    box(2.22,Y-.03,0,.80,.05,2.25,mat('#0e1a2c','emit',emit=.30),0);frame(2.22,Y-.06,0,.80,2.25,w2,.06,1,1,.10);[box(2.22,Y-.08,1.52+i*.09,.80,.03,.075,st,.01) for i in range(8)]
    ball(2.40,Y-.055,1.18,.030,mat('#ffc070','emit',emit=16));tube([(2.40,Y-.05,.10),(2.40,Y-.05,1.15)],.010,dk);[box(2.02+i*.13,Y-.055,.55+.12*(i%2),.06,.004,.09,mat('#ffcf80','emit',emit=1.6),0) for i in range(3)];lamp(2.3,Y-.3,1.1,5,'#ffb870',.3)
    thai('พัดลมไม่หมุน เรียกคำ',-.35,Y-.035,2.66,.17,'#fff0c0',emit=.7);box(-.35,Y-.01,2.50,2.3,.02,.34,mat('#8a3a2e','wood',var=.2),.01)
    # โคมแขวนเหนือโต๊ะ แกว่งเบา ๆ ริบบิ้นปลิวหน้าพัดลม
    hanging(tx-.10,ty+.05,3.0,1.10,34,'#ffc88a',.05*math.sin(a2),'#3f7a70')
    for i in range(4):x=-1.75+i*1.02;tube([(x,Y-.44,1.62-.62*(i%2)),(x+.02*math.sin(a2+i),Y-.52,1.60-.62*(i%2)),(x+.05*math.sin(a2*2+i),Y-.62,1.59-.62*(i%2)+.02*math.sin(a2*3+i)),(x+.07*math.sin(a2*2+i+1),Y-.72,1.57-.62*(i%2)+.03*math.sin(a2*3+i+1))],.006,mat(['#ff6a5a','#ffd060','#6ae0c0','#f090d0'][i],'fabric',var=0))
    lamp(-2.2,-3.2,2.4,30,'#7f9ff0',1.3,'AREA',look=(-.8,1,1));lamp(2.4,-3.0,2.3,24,'#ff9a58',1.1,'AREA',look=(.6,1,1));lamp(-.4,.3,2.75,26,'#ffd8a0',(3,.5),'AREA',look=(-.4,1.9,1.1))
LAMPS=[('bulb',(.25,-.2,1.86)),('radio',(.82,-.2,.87)),('street',(2.40,1.85,1.18)),('dead',(.55,1.64,1.45))]
if __name__=='__main__':run2('u_fan',build,(0,0,640,384),LAMPS,thr=6,feather=4)
