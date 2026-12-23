# เครื่องมือปั้นฉากซีซั่น 2 ด้วย Blender (pip install "bpy==5.2.6" pillow) แล้วแปลงเป็นภาพพิกเซล 640x384
# ใช้: from blib import * · scene(...) วางของ แล้ว shot('u_x') หรือ strip(...) ดู u_laundry.py เป็นแบบ
# หน่วยเป็นเมตร แกน x ขวา y ลึกเข้าไป z ขึ้น กล้องอยู่ฝั่ง y ลบ มองไปทาง +y
import bpy,math,os,sys,random
from mathutils import Vector
from PIL import Image,ImageEnhance
OUT=os.environ.get('OUT','/tmp/art');os.makedirs(OUT,exist_ok=True)
W,H=640,384
Q=float(os.environ.get('Q','1.5'))# ขนาดเรนเดอร์ก่อนย่อ
FONT=os.environ.get('THFONT','')
def scene(cam=(0,-9,2.2),look=(0,0,1.8),lens=32,sky=('#0b1330','#3a3f6a',.8),exposure=0.0,seed=1):
    bpy.ops.wm.read_factory_settings(use_empty=True);random.seed(seed);_m.clear()
    s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.device='CPU';c.samples=int(os.environ.get('SPP','96'));c.use_denoising=True;c.max_bounces=6;c.seed=seed;c.sample_clamp_indirect=4
    s.render.resolution_x=int(W*Q);s.render.resolution_y=int(H*Q);s.render.resolution_percentage=100;s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=exposure
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;t=w.node_tree;b=t.nodes['Background'];b.inputs[1].default_value=sky[2]
    # ท้องฟ้าไล่สี: sky=(สีบน, สีขอบฟ้า, ความสว่าง)
    g=t.nodes.new('ShaderNodeTexCoord');x=t.nodes.new('ShaderNodeSeparateXYZ');r=t.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.0;r.color_ramp.elements[0].color=(*hx(sky[1]),1);r.color_ramp.elements[1].position=.42;r.color_ramp.elements[1].color=(*hx(sky[0]),1)
    t.links.new(g.outputs['Generated'],x.inputs[0]);t.links.new(x.outputs[2],r.inputs[0]);t.links.new(r.outputs[0],b.inputs[0])
    cd=bpy.data.cameras.new('c');cd.lens=lens;o=bpy.data.objects.new('c',cd);s.collection.objects.link(o);o.location=cam;o.rotation_euler=(Vector(look)-Vector(cam)).to_track_quat('-Z','Y').to_euler();s.camera=o;return s
_m={}
def hx(c):
    if isinstance(c,str):
        c=c.lstrip('#');c=[int(c[i:i+2],16)/255 for i in (0,2,4)];return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)
    return tuple(c)
# kind: wall fabric wood metal concrete tile gloss glass emit · var = ความเปื้อน/ลาย
def mat(color,kind='wall',rough=None,var=.25,scale=3,emit=0):
    key=(str(color),kind,rough,var,scale,emit)
    if key in _m:return _m[key]
    m=bpy.data.materials.new('m');m.use_nodes=True;t=m.node_tree;n=t.nodes;p=n['Principled BSDF'];col=hx(color);R={'wall':.85,'fabric':.95,'wood':.5,'metal':.35,'concrete':.9,'tile':.25,'gloss':.15,'glass':.05,'emit':.5}[kind]
    p.inputs['Roughness'].default_value=R if rough is None else rough;p.inputs['Base Color'].default_value=(*col,1)
    if kind=='metal':p.inputs['Metallic'].default_value=.75
    if kind=='glass':p.inputs['Transmission Weight'].default_value=.9;p.inputs['Alpha'].default_value=.35
    if emit:p.inputs['Emission Color'].default_value=(*col,1);p.inputs['Emission Strength'].default_value=emit
    if var and kind not in('glass','emit'):
        tc=n.new('ShaderNodeTexCoord');mp=n.new('ShaderNodeMapping');no=n.new('ShaderNodeTexNoise');rp=n.new('ShaderNodeValToRGB');no.inputs['Scale'].default_value=scale;no.inputs['Detail'].default_value=8;no.inputs['Roughness'].default_value=.65
        if kind=='wood':mp.inputs['Scale'].default_value=(1,1,9) if False else (9,1,1)
        d=tuple(x*(1-var*1.6 if var<.6 else .1) for x in col);l=tuple(min(1,x*(1+var*.7)) for x in col);rp.color_ramp.elements[0].position=.32;rp.color_ramp.elements[1].position=.68;rp.color_ramp.elements[0].color=(*d,1);rp.color_ramp.elements[1].color=(*l,1)
        t.links.new(tc.outputs['Object'],mp.inputs[0]);t.links.new(mp.outputs[0],no.inputs['Vector']);t.links.new(no.outputs[0],rp.inputs[0]);t.links.new(rp.outputs[0],p.inputs['Base Color'])
        bu=n.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.25 if kind in('concrete','wall','wood','fabric') else .05;t.links.new(no.outputs[0],bu.inputs['Height']);t.links.new(bu.outputs[0],p.inputs['Normal'])
    _m[key]=m;return m
def _fin(o,m,bev=0,smooth=False,rot=None):
    if m is not None:o.data.materials.clear();o.data.materials.append(m)
    if rot:o.rotation_euler=[math.radians(a) for a in rot]
    if bev:
        b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=2
    if smooth:
        for f in o.data.polygons:f.use_smooth=True
    return o
# กล่อง: x y z = กลางฐาน (z คือพื้นของกล่อง) · w กว้าง d ลึก h สูง
def box(x,y,z,w,d,h,m,bev=.01,rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z+h/2));o=bpy.context.object;o.scale=(w,d,h);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return _fin(o,m,bev,rot=rot)
# ทรงกระบอก: ไม่หมุน z = ฐาน · หมุน (rot) x y z = จุดกึ่งกลาง
def cyl(x,y,z,r,h,m,rot=None,seg=32,r2=None,bev=0):
    if rot:z-=h/2
    if r2 is None:bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,vertices=seg,location=(x,y,z+h/2))
    else:bpy.ops.mesh.primitive_cone_add(radius1=r,radius2=r2,depth=h,vertices=seg,location=(x,y,z+h/2))
    return _fin(bpy.context.object,m,bev,True if seg>12 else False,rot)
def ball(x,y,z,r,m,sc=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,segments=32,ring_count=16,location=(x,y,z));o=bpy.context.object;o.scale=sc;return _fin(o,m,0,True)
def tube(pts,r,m,cyc=False):
    cu=bpy.data.curves.new('t','CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=3;sp=cu.splines.new('POLY');sp.points.add(len(pts)-1)
    for i,p in enumerate(pts):sp.points[i].co=(*p,1)
    sp.use_cyclic_u=cyc;o=bpy.data.objects.new('t',cu);bpy.context.collection.objects.link(o);cu.materials.append(m);return o
def ring(x,y,z,R,r,m,rot=(90,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,location=(x,y,z),major_segments=40,minor_segments=10);return _fin(bpy.context.object,m,0,True,rot)
# ผ้าแขวน: ขอบบนอยู่ที่ z ห้อยลง h เมตร phase = จังหวะลม (0–1 วนรอบ) amp = แรงลม
def cloth(x,y,z,w,h,m,phase=0,amp=.10,folds=3,seed=0):
    import bmesh
    me=bpy.data.meshes.new('cl');bm=bmesh.new();nx,nz=36,28;g=[]
    for j in range(nz+1):
        row=[]
        for i in range(nx+1):
            u=i/nx;v=j/nz;a=2*math.pi*phase
            dy=math.sin(u*folds*2*math.pi+seed)*(.025+.035*v)+amp*v*v*math.sin(a+u*2.2+seed)+amp*.5*v*math.sin(a+v*4+seed*2)
            row.append(bm.verts.new((x+(u-.5)*w*(1-.03*v)+amp*.4*v*v*math.cos(a+seed),y+dy,z-v*h-.02*math.sin(u*math.pi)*(1-v))))
        g.append(row)
    for j in range(nz):
        for i in range(nx):bm.faces.new((g[j][i],g[j][i+1],g[j+1][i+1],g[j+1][i]))
    bm.to_mesh(me);bm.free();o=bpy.data.objects.new('cl',me);bpy.context.collection.objects.link(o);me.materials.append(m)
    for f in me.polygons:f.use_smooth=True
    return o
def text(s,x,y,z,size,m,font=None,align='CENTER',rot=(90,0,0),ext=.005):
    cu=bpy.data.curves.new('tx','FONT');cu.body=s;cu.size=size;cu.align_x=align;cu.extrude=ext
    f=font or FONT
    if f:cu.font=bpy.data.fonts.load(f)
    o=bpy.data.objects.new('tx',cu);bpy.context.collection.objects.link(o);o.location=(x,y,z);o.rotation_euler=[math.radians(a) for a in rot];cu.materials.append(m);return o
W1='#ffb45e';C1='#cfe4ff'
def lamp(x,y,z,power,color=W1,size=.15,kind='POINT',look=None,spot=70):
    l=bpy.data.lights.new('l',kind);l.energy=power;l.color=hx(color)
    if kind=='AREA':l.shape='RECTANGLE';l.size=size if not isinstance(size,tuple) else size[0];l.size_y=size if not isinstance(size,tuple) else size[1]
    elif kind=='SPOT':l.spot_size=math.radians(spot);l.spot_blend=.6;l.shadow_soft_size=size
    elif kind=='SUN':l.angle=math.radians(3)
    else:l.shadow_soft_size=size
    o=bpy.data.objects.new('l',l);bpy.context.collection.objects.link(o);o.location=(x,y,z)
    if look is not None:o.rotation_euler=(Vector(look)-Vector((x,y,z))).to_track_quat('-Z','Y').to_euler()
    return o
# เมืองไกล ๆ ด้านหลัง: ตึกมีหน้าต่างไฟติดบางบาน
def city(y=30,x0=-26,x1=26,base=-6,hmin=6,hmax=15,seed=3,lit=.3,color='#141d33',win='#ffc573'):
    r=random.Random(seed);x=x0
    while x<x1:
        w=r.uniform(2.4,5);h=r.uniform(hmin,hmax);yy=y+r.uniform(0,6);box(x+w/2,yy,base,w,3,h,mat(color,'concrete',var=.1),0)
        for i in range(int(w/.7)):
            for j in range(int(h/1.0)):
                if r.random()<lit:box(x+.35+i*.7,yy-1.52,base+.5+j*1.0,.3,.02,.42,mat(win if r.random()<.8 else '#a8d0ff','emit',emit=r.choice((1.2,2.2,3.4))),0)
        x+=w+r.uniform(-.4,.6)
# ดาว: จุดเล็กบนฟ้า
def stars(n=70,y=60,z0=8,z1=34,x=42,seed=5):
    r=random.Random(seed)
    for i in range(n):ball(r.uniform(-x,x),y,r.uniform(z0,z1),r.uniform(.03,.075),mat('#dfe8ff','emit',emit=r.choice((2,4,7))))
def fog(density=.012,color=(.5,.6,.9)):
    bpy.ops.mesh.primitive_cube_add(size=60,location=(0,10,10));o=bpy.context.object;m=bpy.data.materials.new('fog');m.use_nodes=True;t=m.node_tree;t.nodes.clear();v=t.nodes.new('ShaderNodeVolumePrincipled');v.inputs['Density'].default_value=density;v.inputs['Color'].default_value=(*color,1);q=t.nodes.new('ShaderNodeOutputMaterial');t.links.new(v.outputs[0],q.inputs['Volume']);o.data.materials.append(m);return o
def _raw(name,frame=None,border=None):
    s=bpy.context.scene;f=f'{OUT}/_{name}{"" if frame is None else frame}.png';s.render.filepath=f;s.render.image_settings.file_format='PNG'
    if border:
        x,y,w,h=border;s.render.use_border=True;s.render.use_crop_to_border=True;s.render.border_min_x=x/W;s.render.border_max_x=(x+w)/W;s.render.border_min_y=1-(y+h)/H;s.render.border_max_y=1-y/H
    else:s.render.use_border=False;s.render.use_crop_to_border=False
    bpy.ops.render.render(write_still=True);return f
def _down(f,w,h):
    im=Image.open(f).convert('RGB').resize((w,h),Image.LANCZOS);return ImageEnhance.Sharpness(ImageEnhance.Color(im).enhance(1.12)).enhance(1.5)
# เรนเดอร์ฉากเต็ม แล้วลดเหลือ colors สีแบบพิกเซลอาร์ต บันทึก <name>.png
def shot(name,colors=200):
    im=_down(_raw(name),W,H);im.quantize(colors,Image.MEDIANCUT,dither=Image.Dither.NONE).save(f'{OUT}/{name}.png',optimize=True)
# ภาพเคลื่อนไหวเฉพาะกรอบ: build(phase) สร้างฉากใหม่ทั้งฉากที่จังหวะ 0–1 · box = x,y,w,h บนภาพ 640x384 (เลขคู่) · ได้แถบแนวนอน n เฟรม ใช้สีชุดเดียวกับภาพเต็ม
def strip(name,build,box,n=8):
    x,y,w,h=box;base=Image.open(f'{OUT}/{name}.png').convert('P');st=Image.new('RGB',(w*n,h))
    for i in range(n):build(i/n);st.paste(_down(_raw(name+'_a',i,box),w,h),(w*i,0))
    st.quantize(palette=base,dither=Image.Dither.NONE).save(f'{OUT}/{name}_a.png',optimize=True)

# ---------- ตัวช่วยเพิ่ม (ฉากซีซั่น 2 ชุดที่สอง) ----------
import math as _ma
from PIL import ImageDraw,ImageFont,ImageChops,ImageFilter
TH='/usr/share/fonts/opentype/tlwg/Loma-Bold.otf'# ฟอนต์ Loma (TLWG, GPL + font exception)
_im={}
def img_mat(path,emit=0,rough=.7):
    m=bpy.data.materials.new('i');m.use_nodes=True;t=m.node_tree;p=t.nodes['Principled BSDF'];x=t.nodes.new('ShaderNodeTexImage');x.image=bpy.data.images.load(path,check_existing=True)
    t.links.new(x.outputs['Color'],p.inputs['Base Color']);t.links.new(x.outputs['Alpha'],p.inputs['Alpha']);p.inputs['Roughness'].default_value=rough
    if emit:t.links.new(x.outputs['Color'],p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=emit
    return m
# แผ่นรูปหันเข้ากล้อง กลางแผ่นที่ x y z
def plane(x,y,z,w,h,m,rot=None):
    me=bpy.data.meshes.new('pl');v=[(-w/2,0,-h/2),(w/2,0,-h/2),(w/2,0,h/2),(-w/2,0,h/2)];me.from_pydata(v,[],[(0,1,2,3)])
    uv=me.uv_layers.new(name='UVMap')
    for i,c in enumerate(((0,0),(1,0),(1,1),(0,1))):uv.data[i].uv=c
    me.materials.append(m);o=bpy.data.objects.new('pl',me);bpy.context.collection.objects.link(o);o.location=(x,y,z)
    if rot:o.rotation_euler=[_ma.radians(a) for a in rot]
    return o
# ข้อความไทย: วาดด้วย PIL (raqm จัดสระวรรณยุกต์ถูกต้อง) แล้วแปะเป็นแผ่น h = ความสูงตัวอักษรโดยประมาณ (ม.)
def thai(s,x,y,z,h,color='#f2e6c8',emit=.0,rot=None,font=TH):
    f=ImageFont.truetype(font,96,layout_engine=ImageFont.Layout.RAQM);b=f.getbbox(s);W_,H_=b[2]-b[0]+24,200
    im=Image.new('RGBA',(W_,H_),color+'00');ImageDraw.Draw(im).text((12-b[0],45),s,font=f,fill=color+'ff')
    p=f'{OUT}/_t{abs(hash((s,color)))%10**9}.png';im.save(p);k=h/80;return plane(x,y,z,W_*k,H_*k,img_mat(p,emit),rot)
# รูปวาดด้วย PIL บนแผ่น: draw(ImageDraw, w, h)
def art(name,pw,ph_,draw,x,y,z,w,h,emit=0,bg='#000000',rot=None,rough=.7):
    im=Image.new('RGBA',(pw,ph_),bg);draw(ImageDraw.Draw(im),pw,ph_);p=f'{OUT}/_g_{name}.png';im.save(p)
    bpy.data.images.get(f'_g_{name}.png') and bpy.data.images[f'_g_{name}.png'].reload()
    return plane(x,y,z,w,h,img_mat(p,emit,rough),rot)
BOOKC=['#8a3b32','#2f5d78','#c49a4a','#3f6b4e','#6d4a7a','#d9cfb8','#40485c','#a8623c','#7b8a8f','#b5493f']
# แถวหนังสือยืนบนชั้น ตั้งแต่ x0 ถึง x1 ฐาน z
def books(x0,x1,y,z,hmax=.3,d=.18,seed=0,gap=.12):
    r=random.Random(seed);x=x0
    while x<x1-.04:
        if r.random()<gap:x+=r.uniform(.04,.12);continue
        w=r.uniform(.032,.07);h=r.uniform(hmax*.66,hmax);c=r.choice(BOOKC);m=mat(c,'fabric',var=.12,scale=9)
        t=r.uniform(-14,-7) if r.random()<.06 else 0
        box(x+w/2,y+r.uniform(-.015,.015),z,w*.92,d,h,m,.004,rot=(0,t,0) if t else None)
        if r.random()<.6:box(x+w/2,y-d/2-.017,z+h*r.uniform(.6,.75),w*.7,.004,.025,mat('#e3d3a0' if r.random()<.6 else '#f0ece0','wall',var=0),0)
        x+=w+(.03 if t else .004)
# กองหนังสือ/กระดาษวางนอน
def pile(x,y,z,n,w=.3,d=.22,th=.035,colors=None,seed=0,jit=.035,rz=10):
    r=random.Random(seed)
    for i in range(n):
        t=th*r.uniform(.6,1.3);box(x+r.uniform(-jit,jit),y+r.uniform(-jit,jit),z,w*r.uniform(.86,1.05),d,t*.92,mat(r.choice(colors or BOOKC),'fabric',var=.1,scale=8),.004,rot=(0,0,r.uniform(-rz,rz)));z+=t
    return z
def mug(x,y,z,c='#c8553d',r=.05):
    cyl(x,y,z,r,r*2.2,mat(c,'gloss',rough=.35),seg=16);ring(x+r*1.15,y,z+r*1.1,r*.6,r*.18,mat(c,'gloss',rough=.35));cyl(x,y,z+r*2.2,r*.8,.004,mat('#2a1a10','gloss'),seg=16)
def clock(x,y,z,r,hh=21,mm=40,sec=None):
    cyl(x,y,z,r*1.12,.06,mat('#2b2622','wood'),rot=(90,0,0));cyl(x,y-.035,z,r,.02,mat('#eee8d8','wall',var=.05),rot=(90,0,0));k=mat('#14100e','wall',var=0)
    for i in range(12):
        a=i*_ma.pi/6;box(x+_ma.sin(a)*r*.82,y-.05,z+_ma.cos(a)*r*.82-r*.05,r*.04,.005,r*.1,k,0,rot=(0,_ma.degrees(a),0))
    for a,l,w in(((hh%12+mm/60)/12*2*_ma.pi,.5,.08),(mm/60*2*_ma.pi,.75,.05)):
        tube([(x,y-.06,z),(x+_ma.sin(a)*r*l,y-.06,z+_ma.cos(a)*r*l)],r*w*.6,k)
    if sec is not None:tube([(x,y-.07,z),(x+_ma.sin(sec)*r*.8,y-.07,z+_ma.cos(sec)*r*.8)],r*.018,mat('#b83a2e','gloss'))
# ต้นไม้: ลำต้น + พุ่มใบเป็นแผ่นเล็กจำนวนมาก
def leaves(cx,cy,cz,rx,rz,n=500,size=.09,colors=('#2e5a3a','#3d6f44','#24462f'),seed=0,sway=0):
    r=random.Random(seed);ms=[mat(c,'fabric',var=0) for c in colors]
    meshes=[[],[],[]]
    for i in range(n):
        while True:
            a,b,c=r.uniform(-1,1),r.uniform(-1,1),r.uniform(-1,1)
            if a*a+b*b+c*c<=1:break
        px_,py,pz=cx+a*rx+sway*_ma.sin(c*3+r.random()),cy+b*rx*.7,cz+c*rz;s=size*r.uniform(.6,1.4);t=r.uniform(0,6.28);u=r.uniform(-1,1)
        d1=Vector((_ma.cos(t),u*.5,_ma.sin(t))).normalized()*s;d2=Vector((-_ma.sin(t),r.uniform(-.5,.5),_ma.cos(t))).normalized()*s*.5;p=Vector((px_,py,pz))
        meshes[i%len(ms)].append((p-d1,p-d2,p+d1,p+d2))
    for k,q in enumerate(meshes[:len(ms)]):
        me=bpy.data.meshes.new('lv');vs=[v for f in q for v in f];me.from_pydata(vs,[],[(i*4,i*4+1,i*4+2,i*4+3) for i in range(len(q))]);me.materials.append(ms[k]);o=bpy.data.objects.new('lv',me);bpy.context.collection.objects.link(o)
def tree(x,y,h=3.0,r=1.0,seed=0,z=0):
    w=mat('#4a3728','wood',var=.4);cyl(x,y,z,.11,h*.6,w,r2=.07,seg=12)
    for a,b in((-.5,.75),(.45,.82),(.05,.95)):tube([(x,y,z+h*.45),(x+a*r*.8,y,z+h*b)],.04,w)
    for i,(a,b,s) in enumerate(((-.55,.72,.62),(.5,.8,.66),(0,1.0,.8),(-.15,.82,.6),(.2,.66,.5))):leaves(x+a*r,y,z+h*b,r*s,r*s*.75,int(420*s),.085,seed=seed*7+i)
def plant(x,y,z,s=1.0,seed=0,pot='#a8562f'):
    cyl(x,y,z,.11*s,.2*s,mat(pot,'concrete',var=.3),r2=.15*s,seg=20);ring(x,y,z+.2*s,.15*s,.015*s,mat(pot,'concrete'),rot=(0,0,0))
    leaves(x,y,z+.42*s,.22*s,.24*s,int(130),.075*s,seed=seed)
def bicycle(x,y,color='#8a3b32',face=1,z=0):
    k=mat('#15171c','fabric',var=0);f=mat(color,'gloss',rough=.35);s=mat('#aab2ba','metal',rough=.3)
    for dx in(-.52,.52):
        ring(x+dx,y,z+.34,.31,.032,k);ring(x+dx,y,z+.34,.275,.009,s)
        for i in range(8):
            a=i*_ma.pi/8;tube([(x+dx-_ma.cos(a)*.27,y,z+.34-_ma.sin(a)*.27),(x+dx+_ma.cos(a)*.27,y,z+.34+_ma.sin(a)*.27)],.004,s)
    P=lambda a,b:(x+a*face,y,z+b);rw,bb,st,hd,fw=P(-.52,.34),P(-.06,.30),P(-.2,.74),P(.34,.72),P(.52,.34)
    for a,b in((rw,bb),(bb,st),(st,rw),(st,hd),(bb,hd),(hd,fw)):tube([a,b],.022,f)
    tube([st,P(-.23,.84)],.015,s);box(x-.25*face,y,z+.83,.2,.08,.04,k,.015);tube([hd,P(.31,.9),P(.42,.93)],.016,s);ring(*bb,.08,.012,s)
# เก้าอี้สตูลพลาสติก
def stool(x,y,c,h=.45,r=.17,z=0):
    m=mat(c,'gloss',rough=.4,var=.15);cyl(x,y,z+h-.06,r,.06,m,seg=24,bev=.01)
    for a in(-1,1):
        for b in(-1,1):tube([(x+a*r*.6,y+b*r*.6,z+h-.05),(x+a*r*.95,y+b*r*.95,z)],.022,m)
# กระดาษ/โปสเตอร์ติดผนัง มีเส้นตัวหนังสือ
def paper(x,y,z,w,h,c='#e8e2d0',lines=4,rz=0,seed=0,pin=None):
    r=random.Random(seed);box(x,y,z,w,.008,h,mat(c,'wall',var=.06,scale=8),0,rot=(0,rz,0) if rz else None);k=mat('#4a4c58','wall',var=0)
    for i in range(lines):
        l=w*r.uniform(.45,.8);box(x-(w*.8-l)/2,y-.007,z+h*(.72-i*.62/max(1,lines-1)),l,.003,max(.008,h*.035),k,0)
    if pin:ball(x,y-.015,z+h*.9,.022,mat(pin,'gloss'))
# โคมห้อยเปลือย/มีฝาครอบ คืนตำแหน่งหลอด  swing = มุมแกว่ง (เรเดียน)
def hanging(x,y,ztop,L,power,color=W1,swing=0,shade=None,r=.055,glow=40):
    bx,bz=x+_ma.sin(swing)*L,ztop-_ma.cos(swing)*L;tube([(x,y,ztop),(bx,y,bz)],.008,mat('#15161a','fabric',var=0))
    cyl(bx,y,bz-.01,.035,.08,mat('#d8d0c0','metal'),seg=12)
    if shade:cyl(bx,y,bz-.04,.24,.14,mat(shade,'metal',rough=.4),r2=.05,seg=28)
    ball(bx,y,bz-.05,r,mat(color,'emit',emit=glow));lamp(bx,y,bz-(.13 if shade else .14),power,color,.05);return(bx,y,bz)
# หน้าต่าง: วาดกรอบรอบช่อง (x,z = กลางฐานช่อง) ด้านหลังโปร่ง
def frame(x,y,z,w,h,m,t=.07,cols=2,rows=2,d=.12):
    box(x,y,z-t,w+2*t,d,t,m);box(x,y,z+h,w+2*t,d,t,m)
    for s in(-1,1):box(x+s*(w/2+t/2),y,z,t,d,h,m)
    for i in range(1,cols):box(x-w/2+i*w/cols,y,z,t*.55,d*.6,h,m,.004)
    for j in range(1,rows):box(x,y,z+j*h/rows,w,d*.6,t*.55,m,.004)
# ผนังหลังที่มีช่องเปิด: holes = [(x0,z0,x1,z1)]
def wall(y,x0,x1,z0,z1,m,holes=(),t=.2):
    xs=sorted({x0,x1,*[h[0] for h in holes],*[h[2] for h in holes]});zs=sorted({z0,z1,*[h[1] for h in holes],*[h[3] for h in holes]})
    for a,b in zip(xs,xs[1:]):
        for c,d in zip(zs,zs[1:]):
            mx,mz=(a+b)/2,(c+d)/2
            if not any(h[0]<mx<h[2] and h[1]<mz<h[3] for h in holes):box(mx,y+t/2,c,b-a,t,d-c,m,0)
# พื้นแผ่นไม้/กระเบื้อง
def planks(x0,x1,y0,y1,c=('#6b4a32','#5c3f2a','#75523a'),w=.18,seed=2,z=0,rough=.4):
    r=random.Random(seed);x=x0
    while x<x1:
        y=y0-r.uniform(0,1.2)
        while y<y1:
            l=r.uniform(.9,1.8);box(x+w/2,y+l/2,z-.05,w-.008,l-.008,.05,mat(r.choice(c),'wood',rough=rough,var=.3,scale=2.5),0);y+=l
        x+=w
    box((x0+x1)/2,(y0+y1)/2,z-.12,x1-x0,y1-y0+2,.05,mat('#181210','wood',var=0),0)
def tiles(x0,x1,y0,y1,s=.5,c=('#6d6f72','#66686c','#727477'),gap='#2e3034',z=0,rough=.35,seed=4):
    r=random.Random(seed);box((x0+x1)/2,(y0+y1)/2,z-.06,x1-x0,y1-y0,.05,mat(gap,'concrete',var=0),0)
    for i in range(int((x1-x0)/s)+1):
        for j in range(int((y1-y0)/s)+1):box(x0+(i+.5)*s,y0+(j+.5)*s,z-.04,s-.012,s-.012,.04,mat(r.choice(c),'tile',rough=rough,var=.18,scale=2),0)
# ตำแหน่งบนภาพ 640x384 ของจุดในฉาก
def px(x,y,z):
    from bpy_extras.object_utils import world_to_camera_view as w2c
    bpy.context.view_layer.update();s=bpy.context.scene;c=w2c(s,s.camera,Vector((x,y,z)));return(round(c.x*W),round((1-c.y)*H))
# เหมือน strip แต่พิกเซลที่ไม่ขยับใช้ของภาพเต็มตรง ๆ และขอบกรอบเนียนสนิท
def strip2(name,build,box_,n=8,thr=7,feather=10):
    x,y,w,h=box_;base=Image.open(f'{OUT}/{name}.png').convert('P');bc=base.crop((x,y,x+w,y+h));br=bc.convert('RGB');fr=[]
    for i in range(n):build(i/n);fr.append(_down(_raw(name+'_a',i,box_),w,h))
    mask=Image.new('L',(w,h),0)
    for i in range(1,n):
        d=ImageChops.difference(fr[i],fr[0]).convert('L').filter(ImageFilter.BoxBlur(1)).point(lambda v:255 if v>thr else 0);mask=ImageChops.lighter(mask,d)
    mask=mask.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(2))
    edge=Image.new('L',(w,h),0);ImageDraw.Draw(edge).rectangle((feather,feather,w-1-feather,h-1-feather),fill=255);edge=edge.filter(ImageFilter.GaussianBlur(feather/2.5))
    ImageDraw.Draw(edge).rectangle((0,0,w-1,h-1),outline=0,width=1);mask=ImageChops.multiply(mask,edge);still=mask.point(lambda v:255 if v<6 else 0)
    st=Image.new('P',(w*n,h));st.putpalette(base.getpalette())
    for i in range(n):
        f=Image.composite(fr[i],br,mask).quantize(palette=base,dither=Image.Dither.NONE);f.paste(bc,(0,0),still);st.paste(f,(w*i,0))
    st.save(f'{OUT}/{name}_a.png',optimize=True)
    print('STRIP',name,box_,n,'moving px',sum(1 for v in mask.getdata() if v>40))
def run(name,build,box_,n=8,lamps=(),**kw):
    build();shot(name)
    for l,p in lamps:print('LAMP',name,l,px(*p))
    if 'a' in sys.argv:strip2(name,build,box_,n,**kw)
