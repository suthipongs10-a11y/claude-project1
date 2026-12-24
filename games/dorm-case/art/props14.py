# รูปแทนคนที่รู้จักกันแค่เสียง (s27): h1 h2 ไฟสายที่หนึ่งและสองบนโทรศัพท์หลังเคาน์เตอร์ร้านทอง · 192x192 แปดเฟรม
import sys,bpy
from u_s26lib import *
from mathutils import Vector
def cam_(p,l,lens):o=bpy.context.scene.camera;o.location=p;o.rotation_euler=(Vector(l)-Vector(p)).to_track_quat('-Z','Y').to_euler();o.data.lens=lens
def h(ph,c,b,w,bk):
    a2=math.tau*ph;q=.45+.55*max(0,math.sin(a2*2));scene(cam=(.10,-.80,.62),look=(-.005,.0,.055),lens=62,sky=('#0a0508','#140a10',.15),exposure=1.7,seed=78);box(0,0,-.05,4,3,.05,mat('#5a2a1c','wood',rough=.28,var=.3),.01);box(0,1.5,-.1,5,.1,3,mat(bk,'wall',var=.2),0)
    deskphone(0,0,0,-14,1.0,tuple(q if i==b else 0 for i in range(3)),c);lamp(-.7,-.3,.7,8,w,.4,'AREA',look=(0,0,.05));lamp(.6,.5,.5,6,'#ff8a5a',.25);motes(ph,14,-.4,.4,-.2,.5,.05,.5,'#ffe0b0',1.5,.0022)
def h1(ph):h(ph,'#7a2028',0,'#ffd49a','#6e2c2a')
def h2(ph):h(ph,'#24506a',1,'#a8d0ff','#2a3a4a')
def run_(k,f,prev):
    n=1 if prev else 8;st=Image.new('RGB',(192*n,192))
    for i in range(n):
        f(i/8);s=bpy.context.scene;s.render.resolution_x=s.render.resolution_y=192 if prev else 288;s.render.filepath=f'{OUT}/_v_{k}.png';bpy.ops.render.render(write_still=True);st.paste(Image.open(s.render.filepath).convert('RGB').resize((192,192),Image.LANCZOS),(192*i,0))
    q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.crop((0,0,192,192)).save(f'{OUT}/{k}.png',optimize=True)
    if not prev:q.save(f'{OUT}/{k}_a.png',optimize=True)
for k in ('h1','h2'):
    if k in sys.argv:run_(k,dict(h1=h1,h2=h2)[k],'p' in sys.argv)
