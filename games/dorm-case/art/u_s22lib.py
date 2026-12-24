# ของใช้ร่วม s22: เทียนในจานรอง กระเป๋าหนังของนายช่าง ป้ายผูกของหาย ฝนนอกหน้าต่าง
from u_s21lib import *
def cand(x,y,z,h=.13,ph=0,k=0,power=16,cup=1,s=1.0):
    # เทียนบนจานรอง เปลวส่ายทุกเฟรม พร้อมแสง
    f=1+.12*math.sin(math.tau*(ph*2+k*.31))+.06*math.sin(math.tau*(ph*3+k*.7));sw=.006*math.sin(math.tau*(ph+k*.23))
    cup and (cyl(x,y,z,.070*s,.010,mat('#d8dcd8','gloss',rough=.2),r2=.088*s,seg=30),ball(x+.02,y-.015,z+.014,.030*s,mat('#efe4cc','wall',var=0),(1.3,1,.35)))
    cyl(x,y,z+.008,.021*s,h,mat('#f4ead0','wall',var=.05,emit=.10),r2=.018*s,seg=20);tube([(x,y,z+h),(x+sw,y,z+h+.025)],.0022,mat('#1a1410'))
    ball(x+sw*1.5,y,z+h+.045,.0135*s,mat('#ffd070','emit',emit=30*f),(1,1,2.3+.3*f));ball(x+sw,y,z+h+.026,.0085*s,mat('#6a90ff','emit',emit=4),(1,1,1.1))
    if power:lamp(x+sw*2,y-.02,z+h+.07,power*f,'#ffae5c',.03)
def lbag(x,y,z,rz=0,s=1.0,open_=0,c='#6a4022',tag=0):
    # กระเป๋าหนังทรงหมอ ปากกรอบทองเหลือง สายรัดสองเส้น หูหิ้ว
    g=grp();m=mat(c,'fabric',rough=.42,var=.35,scale=7);d=mat('#3a2010','fabric',rough=.5,var=.3);br=mat('#c8a050','metal',rough=.28,var=.2);W=.27
    loft([(0,0,0,W,.125,0,5,0),(.05,0,0,W+.012,.135,.004,5,0),(.18,0,0,W,.115,.006,6,1),(.27,0,0,W-.02,.075 if not open_ else .10,.004,6,1),(.315,0,0,W-.05,.028 if not open_ else .095,0,6,0)],m,56,not open_)
    for q in(-1,1):
        t=.10 if open_ else .012;tube([(-W+.05,q*t*.3,.285),(-W+.07,q*t,.325),(W-.07,q*t,.325),(W-.05,q*t*.3,.285)],.0095,br)
        box(q*.13,-.128,.02,.034,.012,.22,d,.004,rot=(-9,0,0));box(q*.13,-.122,.165,.044,.014,.034,br,.004,rot=(-14,0,0));ball(q*(W-.03),-.105,.035,.016,br)
        tube([(-.09,q*.05,.325),(-.085,q*.055,.40),(-.04,q*.04,.435),(.04,q*.04,.435),(.085,q*.055,.40),(.09,q*.05,.325)],.012,d)
    if open_:box(0,0,.20,.40,.13,.01,mat('#1a100a','fabric',var=.1),0);[box(-.10+i*.055,.01-.02*i,.20,.17,.004,.14+.01*i,mat(q,'fabric',var=.08),.001,rot=(0,(i-1.5)*7,(i-1)*5)) for i,q in enumerate(('#efe6cc','#d8c8a0','#e8dcc0'))]
    else:box(0,-.030,.305,.050,.024,.036,br,.006)
    if tag:tube([(.09,-.05,.36),(.16,-.12,.31),(.17,-.145,.25)],.0028,mat('#d8c8a0'));box(.17,-.150,.15,.085,.005,.115,mat('#e8d8b0','fabric',var=.12),.004,rot=(0,9,0));[box(.17+.003*i,-.1545,.235-i*.022,.055,.002,.004,mat('#4a4038'),0,rot=(0,9,0)) for i in range(3)]
    return endgrp(g,(x,y,z),rz,s)
def ptag(x,y,z,s=1.0,sw=0,c='#e8d8b0'):
    tube([(x,y,z+.09*s),(x+sw*.5,y-.004,z+.03*s)],.0018,mat('#d8c8a0'));box(x+sw,y-.006,z-.035*s,.052*s,.004,.068*s,mat(c,'fabric',var=.15),.002,rot=(0,sw*90,0))
def wrain(ph,x0,x1,y,z0=-1,top=4.5,n=60,seed=3,day=False):
    rain(n,ph,(x0,x1),(y,y+3.5),top,seed,'#c8d8e8' if day else '#8aa0d0',.5 if day else .55,.0032)
def hum(x,y,z,s=.09,seed=0):return None
