# ตัวช่วยของฉากวันรับปริญญา (s16): เก้าอี้หอประชุม ครุย หมวก ม่าน บัณฑิตจากด้านหลัง ต้นศรีตรัง กลีบร่วง เปลวไฟ เรือนกองทุน
from u_s15lib import *
from u_s14lib import exitsign,trolley,tubelight,rack
import blib
def joined(fn):
    # รวมของที่ fn สร้างเป็นชิ้นเดียว (นอกฉาก) ไว้ใช้กับ inst
    a=grp();fn();bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();vs=[];fs=[];ms=[];mi=[];sm=[]
    for o in [o for o in bpy.data.objects if o not in a]:
        if o.type in('MESH','CURVE'):
            e=o.evaluated_get(dg);me=e.to_mesh();k=len(vs);mw=o.matrix_world;vs+=[tuple(mw@v.co) for v in me.vertices];loc=[]
            for m in o.data.materials:
                if m not in ms:ms.append(m)
                loc.append(ms.index(m))
            for f in me.polygons:fs.append(tuple(k+i for i in f.vertices));mi.append(loc[f.material_index] if loc else 0);sm.append(f.use_smooth)
            e.to_mesh_clear()
        bpy.data.objects.remove(o,do_unlink=True)
    me=bpy.data.meshes.new('j');me.from_pydata(vs,[],fs);[me.materials.append(m) for m in ms];me.polygons.foreach_set('material_index',mi);me.polygons.foreach_set('use_smooth',sm);me.update();return bpy.data.objects.new('j',me)
def loft(secs,m,n=40,cap=True):
    # secs = [(z,cx,cy,rx,ry,พับ,จำนวนพับ,เฟส)]
    vs=[];fs=[]
    for z,cx,cy,rx,ry,f,k,p in secs:
        for i in range(n):a=i*math.tau/n;q=1+f*math.sin(k*a+p);vs.append((cx+math.cos(a)*rx*q,cy+math.sin(a)*ry*q,z))
    for j in range(len(secs)-1):
        for i in range(n):b=(i+1)%n;fs.append((j*n+i,j*n+b,(j+1)*n+b,(j+1)*n+i))
    if cap:fs+=[tuple(range(n-1,-1,-1)),tuple((len(secs)-1)*n+i for i in range(n))]
    return mesh(vs,fs,m,True)
def chair(col,wood):
    # เก้าอี้หอประชุม เบาะกำมะหยี่ หันหน้าไป -y ฐานที่ z=0
    v=mat(col,'fabric',rough=.7,var=.18,scale=4);w=mat(wood,'wood',rough=.3,var=.25);d=mat('#1c1a1c','metal',rough=.4)
    box(0,.02,.40,.46,.46,.10,v,.04);box(0,.25,.46,.46,.09,.52,v,.04,rot=(-9,0,0));box(0,.32,.44,.48,.03,.58,w,.02,rot=(-9,0,0));tube([(-.19,.24,1.0),(0,.27,1.03),(.19,.24,1.0)],.02,v)
    for s in(-1,1):box(s*.27,.03,.56,.055,.42,.045,w,.016);box(s*.27,.06,0,.04,.30,.57,d,.01)
def cap(x,y,z,rz=0,tilt=(0,0,0),s=1.0,sway=0,tas='#e8b84a',col='#14141a'):
    a=grp();m=mat(col,'fabric',rough=.75,var=.08);cyl(0,0,-.10,.115,.10,m,r2=.10,seg=30);box(0,0,0,.31,.31,.014,m,.004);ball(0,0,.018,.013,m)
    t=mat(tas,'fabric',rough=.6,var=.1);tube([(0,0,.02),(.09,-.09,.022),(.155,-.155,.014),(.165+sway,-.165,-.04),(.165+sway*1.8,-.165,-.09)],.004,t);cyl(.165+sway*1.8,-.165,-.17,.017,.085,t,r2=.009,seg=12)
    e=endgrp(a,(x,y,z),rz,s);e.rotation_euler=tuple(math.radians(q) for q in tilt[:2])+(math.radians(rz),);return e
def gown(x,y,z,h=1.25,col='#15151c',trim='#c8323e',edge='#e0b04a',rz=0,sway=0,seed=0,hang=True,s=1.0):
    # ครุยแขวน: ตัวผ้าเป็นจีบ แขนกว้าง แถบคาดหน้า · z = ระดับไหล่
    a=grp();m=mat(col,'fabric',rough=.62,var=.12,scale=5);t=mat(trim,'fabric',rough=.5,var=.1);e_=mat(edge,'fabric',rough=.4,var=.1);r=random.Random(seed);S=[]
    for i in range(9):
        k=i/8;S.append((-h*k,sway*k*k,0,.13+.12*min(1,k*4)+.07*k,.055+.05*min(1,k*3)+.05*k,.02+.11*k,9,seed+k*.6))
    loft(S,m,72);loft([(.05,0,0,.06,.05,0,1,0),(0,0,0,.13,.055,0,1,0)],m,24)
    for q in(-1,1):
        tube([(q*.05,-.05,.03),(q*.075,-.095,-.12),(q*.07+sway*.25,-.155,-h*.5),(q*.075+sway*.95,-.20,-h*.98)],.024,t);tube([(q*.075,-.045,.03),(q*.105,-.09,-.12),(q*.105+sway*.25,-.150,-h*.5),(q*.112+sway*.95,-.19,-h*.98)],.008,e_)
        L=[]
        for i in range(7):k=i/6;L.append((-.03-.62*h*.8*k,q*(.17+.17*k**.8)+sway*k*.6,.0,.052+.085*k,.05+.03*k,.03+.09*k,5,seed+q))
        loft(L,m,36);b=L[-1];ring(b[1],0,b[0]+.05,b[3]*.99,.011,t,rot=(0,0,0))
    if hang:
        ch=mat('#c4ccd2','metal',rough=.2);tube([(0,0,.05),(0,0,.15),(.035,0,.185),(.03,0,.225),(-.01,0,.235)],.006,ch);tube([(-.17,0,-.015),(0,0,.055),(.17,0,-.015)],.012,mat('#a87444','wood'))
    return endgrp(a,(x,y,z),rz,s)
def curtain(x0,x1,y,z0,z1,m,folds=10,ph=0,amp=.10,seed=0,gather=0):
    nx=int(folds*12);nz=14;vs=[];fs=[];a=math.tau*ph
    for j in range(nz+1):
        v=j/nz;z=z1+(z0-z1)*v
        for i in range(nx+1):
            u=i/nx;w=math.sin(u*folds*math.tau+seed+.35*math.sin(u*9+seed));g=1-gather*math.sin(math.pi*min(1,v*1.25))*.5
            vs.append((x0+(x1-x0)*(u*g if gather>=0 else u)+.03*v*math.sin(a+u*7+seed),y+amp*(w*.8+.2*math.sin(3*w))*(.7+.3*v)+.04*v*math.sin(a+u*11+seed),z))
    for j in range(nz):
        for i in range(nx):p=j*(nx+1)+i;fs.append((p,p+1,p+nx+2,p+nx+1))
    return mesh(vs,fs,m,True)
def valance(x0,x1,y,z,h,n,m,tr):
    # ระบายม่านโค้งเป็นช่อ
    w=(x1-x0)/n
    for i in range(n):
        vs=[];fs=[];N=16;M=7
        for j in range(M+1):
            for q in range(N+1):u=q/N;d=math.sin(math.pi*u);vs.append((x0+w*(i+u),y-.10*math.sin(j*1.9)*d-.05,z-h*(j/M)*(.35+.65*d)))
        for j in range(M):
            for q in range(N):p=j*(N+1)+q;fs.append((p,p+1,p+N+2,p+N+1))
        mesh(vs,fs,m,True);tube([(x0+w*(i+q/N),y-.06-.1*math.sin(M*1.9)*math.sin(math.pi*q/N),z-h*(.35+.65*math.sin(math.pi*q/N))) for q in range(N+1)],.022,tr)
def grad(seed,sway=0,skin=None,sit=True):
    # บัณฑิตนั่ง หันหลังให้กล้อง (หันหน้าไป +y) เห็นไหล่ ผม หมวก
    r=random.Random(seed);bk=mat('#16161e','fabric',rough=.65,var=.12);tr=mat(['#c8323e','#d8902e','#2f8f86','#6a5ac0','#c84a86'][seed%5],'fabric',rough=.5);sk=mat(skin or r.choice(['#c08a62','#a8724c','#d8a67e']),'wall',var=.05);hr=mat(r.choice(['#17120f','#2a1b14','#120f12']),'fabric',rough=.45,var=.1)
    loft([(.42,0,.02,.25,.19,.03,7,seed),(.62,0,0,.24,.17,.04,7,seed),(.86,0,0,.235,.135,.03,6,seed),(.98,0,0,.20,.11,.01,6,seed),(1.05,0,.01,.10,.075,0,1,0)],bk,40)
    for s in(-1,1):loft([(.44,s*.29,.10,.085,.08,.05,5,seed),(.70,s*.275,.03,.078,.075,.04,5,seed),(.93,s*.225,.0,.06,.07,.02,5,seed),(.99,s*.18,0,.03,.04,0,5,seed)],bk,24)
    tube([(-.12,-.09,1.02),(-.05,-.14,.86),(0,-.15,.74),(.05,-.14,.86),(.12,-.09,1.02)],.022,tr);cyl(0,.01,1.02,.05,.10,sk,seg=16)
    q=grp();ball(0,.02,.13,.105,sk,(.92,1,1.12))
    if seed%2:ball(0,-.005,.135,.115,hr,(1.0,1.0,1.08));loft([(-.16-.05*(seed%3),0,-.06,.09,.05,.06,9,seed),(0,0,-.045,.115,.075,.03,9,seed),(.12,0,-.01,.118,.10,0,9,seed)],hr,30)
    else:ball(0,-.004,.15,.110,hr,(1.0,1.0,1.0));[ball(s*.105,.02,.12,.022,sk,(.5,1,1.3)) for s in(-1,1)]
    cap(0,.0,.245,r.uniform(-14,14)+180,(0,0,0),1,0,r.choice(['#e8b84a','#e8b84a','#f0f0e8']));e=endgrp(q,(sway,0,1.10),0);e.rotation_euler=(math.radians(r.uniform(-4,4)),math.radians(sway*180),math.radians(r.uniform(-10,10)))
JAC=('#8a6ad8','#a486ea','#7252c0','#b8a0f0')
def jac(x,y,z,h,rx,seed=0,day=False,n=2600,sway=0):
    # ต้นศรีตรังดอกม่วงเต็มต้น
    w=mat('#4a3a34','wood',var=.4);r=random.Random(seed);tube([(x,y,z),(x+.10,y,z+h*.22),(x-.04,y,z+h*.42)],.13,w)
    for i in range(7):a=i*math.tau/7+.3;q=(math.cos(a)*rx*.55,math.sin(a)*rx*.4,r.uniform(.70,.92)*h);tube([(x-.04,y,z+h*.38),(x+q[0]*.5,y+q[1]*.5,z+h*.58),(x+q[0],y+q[1],z+q[2])],.045,w)
    c=JAC if day else ('#6a52b0','#8468cc','#523c94','#9a84dc')
    for i in range(9):a=i*math.tau/8;k=0 if i==8 else 1;leaves(x+k*math.cos(a)*rx*.58,y+k*math.sin(a)*rx*.42,z+h*(.80+.10*math.sin(i*2.1)+(0 if k else .12)),rx*.52,h*.17,n//9,.085,c[:3],seed*11+i,sway)
def petals(n,ph,xr,yr,z0,top,seed=0,size=.045,cols=JAC):
    # กลีบร่วงวนลูปพอดี
    r=random.Random(seed)
    for i in range(n):
        x=r.uniform(*xr);y=r.uniform(*yr);q=(r.random()+ph)%1;z=top-(top-z0)*q;a=math.tau*(ph+r.random());b=a*r.choice((1,2));X=x+.22*math.sin(a+q*5);s=size*r.uniform(.7,1.3)
        d=Vector((math.cos(b),.3,math.sin(b)))*s;e=Vector((-math.sin(b)*.4,.8,math.cos(b)*.4)).normalized()*s*.55;p=Vector((X,y,z));mesh([p-d,p-e,p+d,p+e],[(0,1,2,3)],mat(cols[i%len(cols)],'fabric',var=0))
def ground(n,xr,yr,z,seed=0,size=.05,cols=JAC,keep=None):
    r=random.Random(seed)
    for c in cols:
        vs=[];fs=[]
        for i in range(n//len(cols)):
            x=r.uniform(*xr);y=r.uniform(*yr)
            if keep and not keep(x,y):continue
            a=r.uniform(0,6.28);s=size*r.uniform(.6,1.3);k=len(vs);d=(math.cos(a)*s,math.sin(a)*s);h=r.uniform(.004,.02);vs+=[(x-d[0],y-d[1],z+.004),(x+d[1]*.5,y-d[0]*.5,z+h),(x+d[0],y+d[1],z+.004),(x-d[1]*.5,y+d[0]*.5,z+h)];fs.append((k,k+1,k+2,k+3))
        mesh(vs,fs,mat(c,'fabric',var=0))
def flame(x,y,z,s,ph,seed=0,w=1.0,asp=1.35):
    # เปลวไฟเป็นแผ่นหันเข้ากล้อง รูปทรงกับสีมาจากลายสุ่มที่ไหลขึ้น (วนลูปด้วยการซ้อนสองจังหวะ) ซ้อนสามแผ่นให้มีเนื้อ
    for q in range(3):fire_card(x+(q-1)*.10*s,y-.05*q,z-.05*s,s*w*(1.15,.95,.62)[q],s*asp*(1.0,.82,.55)[q],(ph+q*.37)%1,seed+q*7,(1.05,1.25,1.6)[q])
def fire_card(x,y,z,w,h,ph,seed=0,emit=2.6):
    m=bpy.data.materials.new('fc');m.use_nodes=True;t=m.node_tree;n=t.nodes;n.clear();L=t.links.new
    def mth(op,*A,clamp=False):
        o=n.new('ShaderNodeMath');o.operation=op;o.use_clamp=clamp
        for i,v in enumerate(A):
            if isinstance(v,(int,float)):o.inputs[i].default_value=v
            else:L(v,o.inputs[i])
        return o.outputs[0]
    sp=n.new('ShaderNodeSeparateXYZ');L(n.new('ShaderNodeTexCoord').outputs['UV'],sp.inputs[0]);u=mth('SUBTRACT',mth('MULTIPLY',sp.outputs[0],2.0),1.0);v=sp.outputs[1]
    def noise(sx,sy,rise,det,off):
        # สองจังหวะที่เลื่อนต่างกันหนึ่งรอบ ผสมตามเวลา ภาพสุดท้ายต่อภาพแรกพอดี
        R=[]
        for k in(0,1):
            c=n.new('ShaderNodeCombineXYZ');L(mth('MULTIPLY',u,sx*w),c.inputs[0]);L(mth('SUBTRACT',mth('MULTIPLY',v,sy*h),rise*(ph+k-1)+off),c.inputs[1]);c.inputs[2].default_value=seed*3.7+off
            o=n.new('ShaderNodeTexNoise');o.inputs['Scale'].default_value=1;o.inputs['Detail'].default_value=det;o.inputs['Roughness'].default_value=.52;L(c.outputs[0],o.inputs['Vector']);R.append(o.outputs[0])
        a=.5-.5*math.cos(math.pi*(1-ph));return mth('ADD',mth('MULTIPLY',R[0],1-a),mth('MULTIPLY',R[1],a))
    wob=mth('MULTIPLY',mth('MULTIPLY',mth('SUBTRACT',noise(.9,1.1,1.1,2,2.3),.5),1.9),v);U=mth('ADD',u,wob)
    t1=noise(3.1,1.0,1.5,4,0.0);t2=noise(1.5,.55,.8,2,5.1)
    # ลิ้นไฟ: สูงไม่เท่ากันตามแนวนอน แคบลงเมื่อสูงขึ้น
    body_=mth('SUBTRACT',mth('SUBTRACT',1.06,v),mth('MULTIPLY',mth('POWER',mth('ABSOLUTE',U),2.4),mth('ADD',.45,mth('MULTIPLY',v,1.5))))
    f=mth('ADD',body_,mth('MULTIPLY',mth('SUBTRACT',mth('ADD',mth('MULTIPLY',t1,.62),mth('MULTIPLY',t2,.38)),.5),mth('ADD',.7,mth('MULTIPLY',v,3.1))))
    f=mth('SUBTRACT',f,mth('MULTIPLY',v,.22))
    cr=n.new('ShaderNodeValToRGB');E=cr.color_ramp.elements;P=((.06,'#5a0a04'),(.20,'#c42206'),(.42,'#f05208'),(.72,'#ff8610'),(1.0,'#ffbe2c'))
    while len(E)<len(P):E.new(.5)
    for e,(p,c) in zip(E,P):e.position=p;e.color=(*blib.hx(c),1)
    L(f,cr.inputs[0]);st=mth('MULTIPLY',mth('ADD',.35,mth('MINIMUM',mth('MAXIMUM',f,0.0),1.0)),emit)
    al=mth('MULTIPLY',mth('SUBTRACT',f,.05),5.5,clamp=True);ft=mth('MULTIPLY',v,6.0,clamp=True);ed=mth('MULTIPLY',mth('SUBTRACT',1.0,mth('ABSOLUTE',u)),7.0,clamp=True);al=mth('MULTIPLY',mth('MULTIPLY',mth('MULTIPLY',al,ft),ed),.93)
    tr=n.new('ShaderNodeBsdfTransparent');em=n.new('ShaderNodeEmission');L(cr.outputs[0],em.inputs[0]);L(st,em.inputs[1]);mx=n.new('ShaderNodeMixShader');L(al,mx.inputs[0]);L(tr.outputs[0],mx.inputs[1]);L(em.outputs[0],mx.inputs[2]);L(mx.outputs[0],n.new('ShaderNodeOutputMaterial').inputs[0])
    o=blib.plane(x,y,z+h/2,w,h,m);o.visible_shadow=False;o.visible_diffuse=False;o.visible_glossy=False;return o
def smoke(x,y,z,w,h,ph,seed=0,c='#2a2430',a=.6,e=.5):
    for i in range(3):q=((ph+i/3)%1);mist_card(x+.3*math.sin(i*2+q*3),y+i*.12,z+h*q,w*(.6+.8*q),h*.8,c,a*math.sin(math.pi*q),e,seed+i)
def moon_emblem(x,y,z,R,e=2.0,day=False):
    m=mat(MOON,'emit',emit=e);ring(x,y,z,R,R*.035,m);ring(x,y,z,R*1.14,R*.015,m);crescent(x-R*.12,y-.01,z,R*.70,m)
    for a,b,q in((.42,.30,.06),(.56,.02,.045),(.38,-.26,.035)):ball(x+a*R,y-.01,z+b*R,q*R,m,(1,.3,1))
def flowers(x,y,z,w,h,seed=0,cols=('#f4eee4','#f0c4d0','#e8b84a','#c86a9a'),d=.25,n=60):
    r=random.Random(seed);leaves(x,y,z+h*.42,w*.52,h*.46,int(n*3),.075,('#2f6a42','#3f7e4e','#25543a'),seed)
    for i in range(n):a=r.uniform(-1,1);b=r.random();ball(x+a*w*.5,y-d*.5*r.uniform(.4,1),z+h*(.18+.80*b*(1-.45*a*a)),r.uniform(.03,.055),mat(cols[i%len(cols)],'fabric',var=.08),(1,.8,.8))
def balloon(x,y,z,c,ph,k,l=1.0):
    a=math.tau*ph+k;dx=.05*math.sin(a);dz=.03*math.sin(a*1+1);m=mat(c,'gloss',rough=.12,var=.03);ball(x+dx,y,z+dz,.17,m,(1,1,1.18));cyl(x+dx,y,z+dz-.225,.022,.03,m,r2=.006,seg=10);tube([(x+dx,y,z+dz-.22),(x+dx*.4,y,z-.22-l*.5),(x,y,z-.22-l)],.004,mat('#e8e4dc','fabric',var=0))
def sparks(n,ph,xr,yr,z0,top,seed=0):
    # ประกายไฟลอยขึ้น วนลูปพอดี
    r=random.Random(seed);m=[mat(c,'emit',emit=e) for c,e in(('#ff8a2a',12),('#ffc050',18),('#ff5a1a',8))]
    for i in range(n):
        x=r.uniform(*xr);y=r.uniform(*yr);q=(r.random()+ph)%1;a=math.tau*(ph+r.random());ball(x+.35*math.sin(a+q*4)+.5*q,y,z0+(top-z0)*q,.018*(1.2-q)*r.uniform(.6,1.5),m[i%3],(1,1,1.7))
