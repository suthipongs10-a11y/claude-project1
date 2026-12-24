# ห้องสมุดโรงเรียนใหม่ที่ครูวสันต์สร้าง: ชั้นหนังสือ ป้ายทองเหลือง โต๊ะเด็ก กล่องใบเสร็จ ฟิล์มเก่า ลูกโลก
from u_s22lib import *
CAM=(.0,-4.1,1.66);LOOK=(.0,1.5,1.12)
def globe(x,y,z,s=1.0,a=0):
    br=mat('#c8a050','metal',rough=.25);cyl(x,y,z,.10*s,.02,mat('#5a3422','wood'),seg=28);tube([(x,y,z+.02),(x,y,z+.07*s)],.012,br);ball(x,y,z+.21*s,.13*s,mat('#4a86a8','gloss',rough=.3,var=.35,scale=6));[ball(x+.10*s*math.cos(q+a),y-.078*s,z+(.17+.05*(q%2))*s,.055*s,mat('#7a9a54','fabric',var=.3),(1,.45,.8)) for q in(0.4,2.0,3.0)];tube([(x+.145*s*math.sin(t),y,z+.21*s+.145*s*math.cos(t)) for t in[i*math.pi/14 for i in range(15)]],.007,br)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=26,sky=('#8a9cae','#dcdcd4',1.0) if day else ('#0b1230','#343a68',1.0),exposure=.25 if day else 1.15,seed=361);r=random.Random(41)
    x0,x1=-3.6,3.6;wl=mat('#c8bfa4','wall',var=.14);H=[(-2.95,-1.75,.95,2.3),(1.75,2.95,.95,2.3)];planks(x0,x1,-5,2.4,('#8a6a48','#7c5e3e','#967552'),.2,4,0,.35);wall(2.4,x0,x1,0,3.1,wl,[(a,c,b,d) for a,b,c,d in H]);[box(q*3.6,-1.3,0,.08,7.4,3.1,wl,0) for q in(-1,1)];gr=mat('#5f7f74','wall',var=.12);[box(a,2.27,0,b,.02,.92,gr,0) for a,b in((-.0,7.1),)]
    wd=mat('#7a5234','wood',rough=.4,var=.3);tw=mat('#a87c4c','wood',rough=.4,var=.25);br=mat('#d0a850','metal',rough=.2);dk=mat('#17181c','gloss',rough=.3);pa=mat('#f0e8d0','fabric',var=.06);box(0,-1,3.1,7.6,7.4,.05,mat('#b0a890','wall',var=.12),0);[box(-3+i*1.5,-1,2.98,.10,7.2,.12,wd,.005) for i in range(5)]
    view21(day,24,-2.6);hills(day,-2);wrain(ph,-3.2,-1.4,2.9,.4,3.2,34,day=day);wrain(ph,1.4,3.2,2.9,.4,3.2,34,8,day=day);[(box(c,2.36,.95,.045,.06,1.35,tw,.005),box(c,2.36,1.66,1.2,.06,.045,tw,.005),[box(c+q*.62,2.34,.90,.06,.12,1.45,tw,.006) for q in(-1,1)],box(c,2.30,.88,1.36,.20,.05,tw,.006)) for c in(-2.35,2.35)]
    # ชั้นหนังสือกลางผนัง ป้ายทองเหลืองเหนือชั้น
    box(0,2.18,0,2.7,.34,2.12,wd,.012);
    for j in range(4):
        z=.10+j*.50;box(0,2.0,z,2.56,.05,.46,mat('#2a1c14','wood'),0);[books(-1.26+i*.86,-.44+i*.86,1.93,z+.02,.36,.20,50+j*3+i,.07) for i in range(3)];box(0,1.98,z-.02,2.6,.10,.035,tw,.004)
    [box(-1.30+i*.866,1.985,.05,.045,.09,2.05,tw,.004) for i in range(4)];box(0,2.22,2.30,1.05,.04,.40,br,.015);box(0,2.195,2.33,.97,.01,.34,mat('#b8923e','metal',rough=.35),.004);[box(0,2.187,2.60-i*.07,.72-.13*(i%2)-.1*(i==0),.004,.022,mat('#4a3210'),0) for i in range(4)];[ball(q*.47,2.19,z,.012,dk) for q in(-1,1) for z in(2.35,2.65)]
    # โต๊ะเด็กกลม เก้าอี้สี ลูกโลก
    cs=('#d8503a','#e8b848','#4a8a9a','#5a9a5a')
    for x,y,s in((-2.1,.55,1),(2.2,.75,2)):
        cyl(x,y,0,.05,.52,wd);cyl(x,y,.52,.52,.04,tw,seg=44,bev=.01);cyl(x,y,0,.28,.03,wd,seg=30)
        for i in range(4):
            a=i*math.pi/2+.5+s;k=grp();c=mat(cs[(i+s)%4],'gloss',rough=.45,var=.15);box(0,0,.30,.30,.30,.03,c,.02);box(0,.14,.33,.30,.03,.30,c,.02);[box(p*.12,q*.12,0,.03,.03,.30,c,.005) for p in(-1,1) for q in(-1,1)];endgrp(k,(x+.72*math.cos(a),y+.72*math.sin(a),0),math.degrees(a)-90)
    pile(-2.25,.55,.56,4,.26,.20,.03,seed=3);globe(2.15,.80,.56,1.15,.0);cand(-1.88,.44,.56,.11,ph,1,16);cand(2.45,.60,.56,.13,ph,2,14)
    # โต๊ะครู กล่องใบเสร็จ ซองฟิล์ม แว่น ตะเกียง หน้าสุด
    box(.12,-.35,.0,1.75,.66,.72,wd,.015);box(.12,-.35,.72,1.90,.76,.04,tw,.01);[box(-.42+i*.54,-.695,.10,.48,.02,.54,tw,.01) for i in range(3)];[ball(-.42+i*.54,-.715,.40,.018,br) for i in range(3)]
    k=grp();ti=mat('#8a3f34','metal',rough=.4,var=.3);box(0,0,0,.40,.28,.16,ti,.015);box(0,.17,.16,.40,.03,.26,ti,.012,rot=(-14,0,0));[box(-.15+i*.034,0,.05,.004,.24,.15+.012*(i%3),pa if i%3 else mat('#d8c090','fabric'),.001,rot=(0,(i-4)*2.2,0)) for i in range(10)];endgrp(k,(-.42,-.30,.76),10)
    k=grp();box(0,0,0,.30,.22,.02,pa,.002);[(box(-.10+i*.066,.0,.022,.055,.16,.004,mat('#2a1a10','gloss',rough=.15),.001),box(-.10+i*.066,.0,.0265,.040,.09,.001,mat('#b8783a','emit',emit=.25),0)) for i in range(4)];endgrp(k,(.20,-.46,.76),-9);[ring(.55+q*.045,-.42,.775,.032,.004,br,rot=(12,0,0)) for q in(-1,1)];plamp(.80,-.20,.76,1.0,ph,62);mug(.02,-.14,.76,'#5a9a5a');[box(-.86+.03*i,-.50+.02*i,.76+.012*i,.07,.012,.012,mat('#f4f0e4'),.004,rot=(0,0,30+i*22)) for i in range(3)]
    # รูปหมู่ ภาพวาดเด็ก ธงราว นาฬิกา
    [(box(x,2.25,z,.56,.03,.42,wd,.008),box(x,2.23,z+.03,.50,.01,.36,mat('#a89a7c','wall',var=.3,scale=9),0),[ball(x-.19+i*.055,2.222,z+.13+.07*(i%2),.018,mat('#3a2c20')) for i in range(8)]) for x,z in((-1.05,.0),) if z];[box(-3.25+i*.0,1.4,1.2,.0,.0,.0,wd) for i in range(0)]
    [box(3.54,-.9+i*.55,1.15+.05*(i%2),.01,.42,.32,mat(('#e8d8a0','#c8dce0','#e8c4b8','#d0e0b8')[i%4],'fabric',var=.3,scale=8),.002) for i in range(5)];[box(-3.54,-.9+i*.55,1.15+.05*(i%2),.01,.42,.32,mat(('#d0e0b8','#e8c4b8','#e8d8a0','#c8dce0')[i%4],'fabric',var=.3,scale=8),.002) for i in range(5)]
    [mesh([(-3.4+i*.42,2.20,2.93-.10*math.sin((i%8)/8*math.pi)),(-3.16+i*.42,2.20,2.93-.10*math.sin((i%8)/8*math.pi)),(-3.28+i*.42+.02*math.sin(a2+i),2.17,2.70-.10*math.sin((i%8)/8*math.pi))],[(0,1,2)],mat(cs[i%4],'fabric',var=.1)) for i in range(17)];clock(-1.62,2.24,2.62,.16,22,15)
    [ball(-1.9+(i*.77%3.9),-.5+(i*.53%1.9),.95+(i*.41%1.2)+.05*math.sin(a2+i),.005,mat('#fff0c8','emit',emit=.8)) for i in range(16)]
    lamp(0,-3.7,2.6,40 if not day else 90,'#8a92e0' if not day else '#e8ece8',2,'AREA',look=(0,1.4,1.1));[lamp(c,2.8,1.8,24 if not day else 140,'#8aa0e8' if not day else '#e8eef2',1,'AREA',look=(0,-1,.6)) for c in(-2.35,2.35)]
if __name__=='__main__':run2('u_dnsch',build,(0,0,640,384),[('lamp',(.80,-.20,.97)),('c1',(-1.88,.44,.72)),('c2',(2.45,.60,.74)),('wl',(-2.35,2.4,1.7)),('wr',(2.35,2.4,1.7))],thr=6,feather=4)
