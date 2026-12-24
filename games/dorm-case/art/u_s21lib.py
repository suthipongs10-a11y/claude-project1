# ของใช้ร่วมซีซั่น 4: โคลนแตกระแหง เรือนไม้เสาสูง (ปี 2548 / ซากใต้อ่าง) รถเก่าจมโคลน ตะเกียงเจ้าพายุ โรงแรมบนเนิน เรือหางยาว
from u_s20lib import *
from u_s19lib import sedan
def mudm(c='#5a4a38',wet=.35,sc=1.6,crack=.55,seed=0):
    # โคลน: ลายแตกจากโวโรนอย ผิวมันเป็นหย่อม
    m=bpy.data.materials.new('mud');m.use_nodes=True;t=m.node_tree;n=t.nodes;L=t.links.new;p=n['Principled BSDF']
    tc=n.new('ShaderNodeTexCoord');wn=n.new('ShaderNodeTexNoise');wn.inputs['Scale'].default_value=1.4;wn.inputs['Detail'].default_value=3;L(tc.outputs['Object'],wn.inputs['Vector'])
    mx=n.new('ShaderNodeVectorMath');mx.operation='MULTIPLY_ADD';mx.inputs[1].default_value=(.5,.5,0);L(wn.outputs['Color'],mx.inputs[0]);L(tc.outputs['Object'],mx.inputs[2])
    v=n.new('ShaderNodeTexVoronoi');v.feature='DISTANCE_TO_EDGE';v.inputs['Scale'].default_value=sc;L(mx.outputs[0],v.inputs['Vector'])
    r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.0;r.color_ramp.elements[1].position=.075;r.color_ramp.elements[0].color=(1-crack,)*3+(1,);L(v.outputs[0],r.inputs[0])
    b=n.new('ShaderNodeTexNoise');b.inputs['Scale'].default_value=.55;b.inputs['Detail'].default_value=6;L(tc.outputs['Object'],b.inputs['Vector'])
    c2=n.new('ShaderNodeValToRGB');a=hx(c);c2.color_ramp.elements[0].position=.36;c2.color_ramp.elements[1].position=.66;c2.color_ramp.elements[0].color=tuple(q*.50 for q in a)+(1,);c2.color_ramp.elements[1].color=tuple(min(1,q*1.30) for q in a)+(1,);L(b.outputs[0],c2.inputs[0])
    mu=n.new('ShaderNodeMix');mu.data_type='RGBA';mu.blend_type='MULTIPLY';mu.inputs[0].default_value=1;L(c2.outputs[0],mu.inputs[6]);L(r.outputs[0],mu.inputs[7]);L(mu.outputs[2],p.inputs['Base Color'])
    ro=n.new('ShaderNodeMapRange');ro.inputs[1].default_value=.38;ro.inputs[2].default_value=.62;ro.inputs[3].default_value=wet;ro.inputs[4].default_value=.92;L(b.outputs[0],ro.inputs[0]);L(ro.outputs[0],p.inputs['Roughness'])
    bu=n.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.7;bu.inputs['Distance'].default_value=.05;L(r.outputs[0],bu.inputs['Height']);L(bu.outputs[0],p.inputs['Normal']);return m
def pool(x,y,rx,ry,m,seed=0,z=.012):
    c=[(math.cos(i*math.tau/48),math.sin(i*math.tau/48)) for i in range(48)]
    mesh([(x,y,z)]+[(x+p*rx*(1+.45*fbm(p,q,1.2,seed)),y+q*ry*(1+.45*fbm(p,q,1.2,seed+5)),z) for p,q in c],[(0,i+1,(i+1)%48+1) for i in range(48)],m)
def plamp(x,y,z,k=1.0,ph=0,power=60,s=1.0,on=1):
    # ตะเกียงเจ้าพายุ: ถังทองเหลือง ก้นวงแหวน แก้ว ฝาครอบ หูหิ้ว
    g=grp();br=mat('#b8924a','metal',rough=.28,var=.18);gn=mat('#3f6a58','metal',rough=.35,var=.2);fl=1+.10*math.sin(math.tau*(ph*2+k))+.05*math.sin(math.tau*(ph*3+k*2))
    ring(0,0,.012,.082,.010,br,rot=(0,0,0));cyl(0,0,.012,.088,.085,br,r2=.080,seg=34,bev=.01);cyl(.055,-.055,.085,.012,.05,br,rot=(35,0,-30),seg=12);cyl(0,0,.10,.050,.03,gn,seg=28)
    cyl(0,0,.13,.062,.13,mat('#ffe6b0','emit',emit=(1.6*fl if on else .02)),seg=30);on and ball(0,0,.195,.030,mat('#fff2d0','emit',emit=26*fl),(1,1,1.35))
    [tube([(.066*math.cos(a),.066*math.sin(a),.13),(.066*math.cos(a),.066*math.sin(a),.265)],.0035,br) for a in(0,1.05,2.1,3.14,4.2,5.25)];cyl(0,0,.262,.095,.016,gn,seg=34);cyl(0,0,.278,.070,.05,gn,r2=.045,seg=30);cyl(0,0,.328,.030,.025,br,seg=18)
    tube([(-.085,0,.25),(-.09,0,.36),(-.05,0,.43),(0,0,.45),(.05,0,.43),(.09,0,.36),(.085,0,.25)],.005,br)
    for o in bpy.data.objects:
        if o not in g:o.visible_shadow=False
    e=endgrp(g,(x,y,z),0,s)
    if on and power:lamp(x,y,z+.21*s,power*fl,'#ffc27a',.05)
    return e
def sthouse(x,y,rz=0,old=0,lit=0,seed=0,s=1.0,w=4.2,d=3.4,fz=1.55,day=False,c=('#7a5638','#6a4a30','#8a6442')):
    # เรือนไม้เสาสูง old: ซากหลังจมน้ำยี่สิบปี (ไม้ขาด หลังคาโหว่ คราบโคลน สาหร่าย)
    g=grp();r=random.Random(seed+3)
    if old:c=('#5a5246','#4c463c','#665c4c')
    W=[mat(q,'wood',rough=.82 if old else .6,var=.45 if old else .3,scale=5) for q in c];mud=mat('#5e4e3a','concrete',var=.5,scale=3,rough=.85);al=mat('#48562e','fabric',var=.5,scale=8);rf=mat('#7a4a38' if not old else '#5c443a','metal',rough=.6,var=.55,scale=4);dkm=mat('#120e0c','wall',var=0)
    for a in(-1,0,1):
        for b in(-1,1):
            t=r.uniform(-4,4) if old else 0;box(a*w/2*.94,b*d/2*.9,-.1,.17,.17,fz+.15,W[1],.02,rot=(t*.5,t,0))
            if old:box(a*w/2*.94,b*d/2*.9,-.05,.21,.21,r.uniform(.4,.95),mud,.05)
    box(0,0,fz-.02,w+.25,d+.25,.12,W[1],.02)
    H=1.75;n=int(w/.2)
    for i in range(n):
        xx=-w/2+.1+i*w/n;door=abs(xx+w*.22)<.40;win=abs(xx-w*.20)<.50
        if old and r.random()<.24 and not door:continue
        if door:continue
        z0=fz+.1;h=H-(r.uniform(0,.5) if old and r.random()<.3 else 0);m=W[(i*7+seed)%3];tl=(r.uniform(-3,3) if old else 0)
        if win:box(xx,-d/2,z0,w/n-.012,.045,.62,m,.005,rot=(0,tl,0));box(xx,-d/2,z0+1.32,w/n-.012,.045,H-1.32,m,.005)
        else:box(xx,-d/2,z0,w/n-.012,.045,h,m,.005,rot=(0,tl,0))
    for i in range(int(d/.22)):
        yy=-d/2+.11+i*.22
        for q in(-1,1):
            if old and r.random()<.28:continue
            box(q*w/2,yy,fz+.1,.045,.208,H-(r.uniform(0,.4) if old else 0),W[(i+seed)%3],.005)
    box(0,d/2,fz+.1,w,.05,H,W[1],0)
    ie=mat('#d88a48','emit',emit=.42*lit) if lit else dkm
    (box(0,-d/2+.9,fz+.1,w*.96,.02,H-.05,ie,0),box(w*.24,-d/2+.8,fz+.1,.8,.12,1.15,mat('#4a2c1a','wood'),.01),box(w*.10,-d/2+.8,fz+.98,.28,.04,.36,mat('#c8b48a','fabric'),0),box(-w*.27,-d/2+.8,fz+.95,.22,.04,.55,mat('#5a7a8a','fabric'),0),box(-w*.18,-d/2+.8,fz+.1,.34,.12,.5,mat('#6a4a2a','wood'),.01),ball(w*.13,-d/2+.42,fz+1.32,.05,mat('#fff0c8','emit',emit=16*lit))) if lit else box(0,-d/2+.9,fz+.1,w*.96,.02,H-.05,dkm,0)
    [box(w*.20+q*.50,-d/2-.02,fz+.70,.06,.07,.74,W[2],.005) for q in(-1,1)];[box(w*.20,-d/2-.02,fz+.70+q*.72,1.06,.07,.05,W[2],.005) for q in(0,1)]
    if not old:[box(w*.20+q*.76,-d/2-.05,fz+.72,.46,.035,.68,W[0],.005) for q in(-1,1)]
    # หลังคาจั่วสังกะสี
    rh=1.25;ov=.42;z1=fz+H+.05
    for q in(-1,1):
        N=14
        for i in range(N):
            x0=-w/2-ov+i*(w+2*ov)/N
            if old and r.random()<.30:continue
            x1=x0+(w+2*ov)/N*1.03;k=r.uniform(-.05,.05) if old else 0
            mesh([(x0,q*(d/2+ov),z1-.28+k),(x1,q*(d/2+ov),z1-.28+k),(x1,0,z1+rh),(x0,0,z1+rh)],[(0,1,2,3)],rf)
        [tube([(-w/2-ov+.05,q*(d/2+ov)*t,z1-.34+(rh+.28)*(1-t)),(w/2+ov-.05,q*(d/2+ov)*t,z1-.34+(rh+.28)*(1-t))],.03,W[1]) for t in(1,.66,.33)]
    for e_ in(-1,1):
        mesh([(e_*w/2,-d/2,z1-.1),(e_*w/2,d/2,z1-.1),(e_*w/2,0,z1+rh-.12)],[(0,1,2)],W[1]);[tube([(e_*(w/2+ov-.02),q*(d/2+ov),z1-.30),(e_*(w/2+ov-.02),0,z1+rh)],.035,W[2]) for q in(-1,1)]
    # บันได
    for i in range(7):
        if old and i in(1,4):continue
        box(-w*.22,-d/2-.16-(6-i)*.20,.10+i*(fz-.05)/7,.80,.22,.045,W[i%3],.006,rot=(0,r.uniform(-4,4) if old else 0,0))
    [tube([(-w*.22+q*.40,-d/2-1.5,-.02),(-w*.22+q*.40,-d/2-.05,fz+.02)],.045,W[1]) for q in(-1,1)]
    if old:
        for i in range(26):xx=r.uniform(-w/2,w/2);h=r.uniform(.12,.5);box(xx,-d/2-.035,fz+.1+r.uniform(-.1,1.0)-h*.3,r.uniform(.02,.05),.012,h,al,.004)
        for i in range(16):a=r.uniform(-w/2,w/2);b=-d/2-r.uniform(.2,1.6);box(a,b,.0,r.uniform(.4,1.2),.13,.035,W[i%3],.006,rot=(r.uniform(-6,6),r.uniform(-8,8),r.uniform(0,180)))
    if lit:lamp(x+0,y-d/2*s-.3,(fz+1.1)*s,26*lit,'#ffb468',.4)
    return endgrp(g,(x,y,0),rz,s)
def oldcar(x,y,rz=0,mud=1,z=-.16,c='#6f8f92',door=0):
    g=grp();sedan(0,0,0,c if not mud else '#66706a',head=-.31 if mud else 0,tail=-.12 if mud else 0)
    if mud:
        r=random.Random(5);mm=mat('#5e4e3a','concrete',var=.5,scale=4,rough=.7);al=mat('#48562e','fabric',var=.5,scale=9);rs=mat('#7a4428','concrete',var=.6,scale=6)
        for i in range(150):
            a=r.uniform(-2.0,2.05);q=r.choice((-1,1));h=r.uniform(.05,.30);box(q*(.862+r.uniform(0,.02)),a,r.uniform(.28,.70)-h*.2,.018,r.uniform(.03,.16),h,r.choice([mm,mm,rs,al]),.006)
        for i in range(90):ball(r.uniform(-.72,.72),r.uniform(-2.0,-.85),.855+r.uniform(-.01,.01),r.uniform(.03,.12),r.choice([mm,mm,al]),(1.4,1.2,.10))
        for i in range(60):ball(r.uniform(-.6,.6),r.uniform(-.28,.92),1.425,r.uniform(.03,.13),r.choice([mm,mm,al]),(1.4,1.2,.12))
        for i in range(34):yy=r.uniform(-.75,-.35);t=(yy+.80)/.52;box(r.uniform(-.62,.62),yy,.87+.50*t,r.uniform(.02,.06),.012,r.uniform(.05,.18),mm,.004,rot=(-46,0,0))
        for i in range(26):a=i*math.tau/26;ball(1.0*math.cos(a),2.15*math.sin(a),.16+r.uniform(-.05,.05),r.uniform(.16,.34),mm,(1.2,1.4,.55))
        for i in range(70):box(r.uniform(-.85,.85),-2.20-r.uniform(0,.03),r.uniform(.30,.78),r.uniform(.04,.16),.02,r.uniform(.03,.14),r.choice([mm,mm,rs]),.006)
        for i in range(10):q=r.uniform(-.8,.8);tube([(q,-2.12,.70),(q+r.uniform(-.05,.05),-2.18,.40),(q+r.uniform(-.1,.1),-2.24,.16)],.012,al)
    return endgrp(g,(x,y,z),rz)
def dhotel(x,y,z,rz=0,s=1.0,day=False,lit=1.0,new=0):
    # โรงแรมไม้สามชั้น ระเบียงรอบ หลังคาปั้นหยา
    g=grp();wl=mat('#d8c8a4' if not new else '#ece0c0','wood',rough=.6,var=.18);tr=mat('#6a3f2a','wood',var=.3);rf=mat('#7a3b2c','wall',var=.35,scale=6);gl=mat('#ffcf86','emit',emit=lit) if lit else mat('#33454e','gloss',rough=.1);off=mat('#2a3a44','gloss',rough=.12);r=random.Random(3)
    for f in range(3):
        z0=f*2.5;box(0,0,z0,11.5,5,2.5,wl,0);box(0,-3.05,z0-.06,12.6,1.3,.12,tr,.01)
        for i in range(9):xx=-5.0+i*1.25;box(xx,-2.52,z0+.35,.72,.05,1.55,gl if (i*5+f*3)%4 and lit else off,.01);[box(xx+q*.40,-2.54,z0+.30,.06,.06,1.65,tr,.004) for q in(-1,1)]
        for i in range(11):box(-6.1+i*1.22,-3.6,z0,.11,.11,2.45,tr,.01)
        if f:[tube([(-6.1,-3.6,z0+q),(6.1,-3.6,z0+q)],.03,tr) for q in(.45,.95)];[box(-6.0+i*.3,-3.6,z0+.1,.04,.04,.85,tr,0) for i in range(41)]
    mesh([(-7,-4.3,7.5),(7,-4.3,7.5),(7,3.3,7.5),(-7,3.3,7.5),(-4,-.5,10.0),(4,-.5,10.0)],[(0,1,5,4),(1,2,5),(2,3,4,5),(3,0,4)],rf)
    if lit:lamp(x,y-5*s,z+3*s,220*lit*s*s,'#ffbe78',2)
    return endgrp(g,(x,y,z),rz,s)
def longboat(x,y,rz=0,c='#3a7a8a',z=0,seed=0,tilt=0):
    g=grp();h=mat(c,'wood',rough=.45,var=.25,scale=4);i_=mat('#8a6a48','wood',var=.35);re=mat('#c8503a','fabric',var=.15)
    N=20;V=[];F_=[]
    for k in range(N+1):
        t=k/N*2-1;w=.62*(1-abs(t)**3.2)+.03;zz=.10+.55*max(0,-t)**4+.22*max(0,t)**4;yy=t*3.1;V+=[(-w,yy,zz+.42),(-w*.62,yy,zz),(w*.62,yy,zz),(w,yy,zz+.42),(w-.05,yy,zz+.42),(w*.58,yy,zz+.06),(-w*.58,yy,zz+.06),(-w+.05,yy,zz+.42)]
    for k in range(N):F_+=[(k*8+q,k*8+(q+1)%8,(k+1)*8+(q+1)%8,(k+1)*8+q) for q in range(8)]
    mesh(V,F_,h);[box(0,-1.6+k*.95,.34,1.0,.22,.04,i_,.006) for k in range(4)]
    tube([(0,2.4,.6),(0,4.2,.15)],.03,mat('#9aa0a2','metal'));box(0,2.35,.62,.36,.5,.34,mat('#4a5056','metal',rough=.4,var=.3),.04);[tube([(-.02+k*.03,-2.95,.95),(-.04+k*.04,-3.05,.55)],.02,mat(q,'fabric')) for k,q in enumerate(('#d8503a','#e8c040','#5a9a6a'))]
    return endgrp(g,(x,y,z),rz)
def hills(day,z=0,cols=None,layers=3):
    for k,(yy,zz,c) in enumerate(((44,6.5,'#4c6e5e' if day else '#16264a'),(70,11,'#6a8c94' if day else '#1f3160'),(110,19,'#94b0c0' if day else '#2c4078'))[:layers]):
        n=90;vs=[];fs=[]
        for i in range(n+1):
            x=-110+220*i/n;t=min(1,abs(x-6)/60);top=z+zz*(.45+.55*t)+3.6*fbm(x,k*9,.05,3+k)+.9*fbm(x,k,.3,4);vs+=[(x,yy,-10),(x,yy,top)]
        for i in range(n):a=i*2;fs.append((a,a+2,a+3,a+1))
        mesh(vs,fs,mat((cols or {}).get(k,c),'wall',var=.16,scale=.12,emit=.22 if day else .20))

def wroom(x0,x1,y1,h,c=('#8a6442','#7a5638','#96704c'),y0=-6,holes=(),old=0,seed=0,floor=('#7a5638','#6a4a30','#8a6442'),side=True,sh=()):
    # ห้องไม้: พื้นกระดาน ผนังหลังมีช่อง (x0,x1,z0,z1) ผนังข้าง ไม้เพดานไม่มี (แสงลงได้) old: ไม้หลุด คราบโคลน
    r=random.Random(seed+9);W=[mat(q,'wood',rough=.8 if old else .5,var=.45 if old else .28,scale=5) for q in c];planks(x0,x1,y0,y1,floor,.2,seed+2,0,.75 if old else .38)
    w=.22;n=int((x1-x0)/w)
    for i in range(n+1):
        xx=x0+w/2+i*w
        if old and r.random()<.12:continue
        cut=sorted([(z0,z1) for a,b,z0,z1 in holes if a<xx<b]);z=0
        for z0,z1 in cut+[(h,h)]:
            if z0-z>.02:box(xx,y1,z,w-.01,.05,z0-z-(r.uniform(0,.3) if old and z0==h else 0),W[(i*5+seed)%3],.005,rot=(0,r.uniform(-1.5,1.5) if old else 0,0))
            z=z1
    if side:
        m=int((y1-y0)/w)
        for q,xx in((0,x0),(1,x1)):
            for i in range(m):
                yy=y0+w/2+i*w
                if old and r.random()<.2:continue
                cut=sorted([(z0,z1) for k,a,b,z0,z1 in sh if k==q and a<yy<b]);z=0
                for z0,z1 in cut+[(h,h)]:
                    if z0-z>.02:box(xx,yy,z,.05,w-.01,z0-z,W[(i*3+q+seed)%3],.005)
                    z=z1
    for a,b,z0,z1 in holes:
        [box(q,y1-.03,z0,.07,.10,z1-z0,W[1],.006) for q in(a,b)];box((a+b)/2,y1-.03,z1,b-a+.14,.10,.07,W[1],.006);z0>.05 and box((a+b)/2,y1-.05,z0-.06,b-a+.18,.16,.06,W[1],.006)
    box((x0+x1)/2,y1-.04,0,x1-x0,.04,.14,W[1],.005);return W
def beams(x0,x1,y0,y1,z,W,n=4):
    [box((x0+x1)/2,y0+(y1-y0)*i/(n-1),z,x1-x0,.14,.18,W[1],.012) for i in range(n)]
def key(x,y,z,s=1.0,m=None,tag=None,rz=0,sw=0):
    # กุญแจห้อยตะขอ มีป้าย
    g=grp();m=m or mat('#c8a050','metal',rough=.25);tube([(0,0,0),(sw*.3,0,-.03)],.003,m);ring(sw*.5,0,-.05,.020,.005,m);box(sw,0,-.135,.010,.006,.07,m,.001);box(sw+.010,0,-.130,.016,.005,.010,m,0);box(sw+.010,0,-.112,.012,.005,.008,m,0)
    if tag:box(sw+.022,.006,-.15,.036,.006,.075,mat(tag,'wood',var=.2),.004,rot=(0,8,0))
    return endgrp(g,(x,y,z),rz,s)
def view21(day,y=26,z=-4.5):
    # อ่างที่น้ำลดมองจากโรงแรม ใช้หลังหน้าต่างและระเบียง
    terrain(-40,40,y-16,y+34,1.0,lambda x,yy:z+.5*fbm(x,yy,.12,3)+max(0,abs(x)-22)*.22+max(0,yy-y-14)*.12,mat('#8a7354' if day else '#2e3040','concrete',var=.5,scale=.35))
    w=water_mat('#6f9aa4' if day else '#101c38',.05,.03,.5,0);[pool(a,b,c,d,w,k,z+.30) for k,(a,b,c,d) in enumerate(((-8,y+3,9,2.6),(9,y+9,11,3.2),(2,y-6,5,1.6)))]
