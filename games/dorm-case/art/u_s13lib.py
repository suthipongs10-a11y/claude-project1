# ตัวช่วยของฉากตอน s13: รูปทรงพื้นฐานแบบสร้างข้อมูลตรง (ไม่ผ่าน bpy.ops ซึ่งช้าลงตามจำนวนของในฉาก) ใช้แทนของ blib เฉพาะในสคริปต์ที่ import ไฟล์นี้
import blib
from blib import *
_C={}
def _obj(me,loc,rot=None,scale=None):
    o=bpy.data.objects.new('o',me);bpy.context.collection.objects.link(o);o.location=loc
    if rot:o.rotation_euler=[math.radians(a) for a in rot]
    if scale:o.scale=scale
    return o
def _bev(o,w):
    if w:b=o.modifiers.new('b','BEVEL');b.width=w;b.segments=2
def box(x,y,z,w,d,h,m,bev=.01,rot=None):
    a,b,c=w/2,d/2,h/2;me=bpy.data.meshes.new('b')
    me.from_pydata([(-a,-b,-c),(a,-b,-c),(a,b,-c),(-a,b,-c),(-a,-b,c),(a,-b,c),(a,b,c),(-a,b,c)],[],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
    if m is not None:me.materials.append(m)
    o=_obj(me,(x,y,z+c),rot);_bev(o,bev);return o
def cyl(x,y,z,r,h,m,rot=None,seg=32,r2=None,bev=0):
    if rot:z-=h/2
    r2=r if r2 is None else r2;vs=[];fs=[]
    for rr,zz in((r,-h/2),(r2,h/2)):
        for i in range(seg):a=i*math.tau/seg;vs.append((math.cos(a)*rr,math.sin(a)*rr,zz))
    for i in range(seg):j=(i+1)%seg;fs.append((i,j,seg+j,seg+i))
    fs.append(tuple(range(seg-1,-1,-1)));fs.append(tuple(range(seg,2*seg)))
    me=bpy.data.meshes.new('c');me.from_pydata(vs,[],fs);me.materials.append(m)
    if seg>12:
        for f in list(me.polygons)[:seg]:f.use_smooth=True
        me.set_sharp_from_angle(angle=math.radians(40))
    o=_obj(me,(x,y,z+h/2),rot);_bev(o,bev);return o
def ball(x,y,z,r,m,sc=(1,1,1)):
    n=(32,16) if r>.06 else (12,8);k=('s',m.name,n)
    me=_C.get(k)
    try:me and me.name
    except ReferenceError:me=None
    if not me:
        ns,nr=n;vs=[(0,0,1)];fs=[]
        for j in range(1,nr):
            t=math.pi*j/nr
            for i in range(ns):p=math.tau*i/ns;vs.append((math.sin(t)*math.cos(p),math.sin(t)*math.sin(p),math.cos(t)))
        vs.append((0,0,-1));L=len(vs)-1
        for i in range(ns):
            j=(i+1)%ns;fs.append((0,1+i,1+j));fs.append((L,1+(nr-2)*ns+j,1+(nr-2)*ns+i))
            for q in range(nr-2):a=1+q*ns;fs.append((a+i,a+ns+i,a+ns+j,a+j))
        me=bpy.data.meshes.new('s');me.from_pydata(vs,[],fs);me.materials.append(m)
        for f in me.polygons:f.use_smooth=True
        _C[k]=me
    return _obj(me,(x,y,z),None,(r*sc[0],r*sc[1],r*sc[2]))
def ring(x,y,z,R,r,m,rot=(90,0,0)):
    n1,n2=40,10;vs=[];fs=[]
    for i in range(n1):
        a=math.tau*i/n1
        for j in range(n2):b=math.tau*j/n2;q=R+r*math.cos(b);vs.append((q*math.cos(a),q*math.sin(a),r*math.sin(b)))
    for i in range(n1):
        for j in range(n2):a=i*n2+j;b=((i+1)%n1)*n2+j;c=((i+1)%n1)*n2+(j+1)%n2;d=i*n2+(j+1)%n2;fs.append((a,b,c,d))
    me=bpy.data.meshes.new('r');me.from_pydata(vs,[],fs);me.materials.append(m)
    for f in me.polygons:f.use_smooth=True
    return _obj(me,(x,y,z),rot)
for _n in('box','cyl','ball','ring'):setattr(blib,_n,globals()[_n])
_scene=blib.scene
def scene(*a,**k):
    _C.clear();s=_scene(*a,**k);s.render.threads_mode='FIXED';s.render.threads=2;return s
blib.scene=scene
