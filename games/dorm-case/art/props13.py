# รูปแทนคนที่รู้จักกันแค่เสียง (s26): v1 มือถือบนหน้ารถ · v3 ไฟดวงที่สามบนตู้โทรศัพท์ในความมืด · 192x192 แปดเฟรม
import sys,bpy
from u_s26lib import *
import u_wcar
from mathutils import Vector
def cam_(p,l,lens):o=bpy.context.scene.camera;o.location=p;o.rotation_euler=(Vector(l)-Vector(p)).to_track_quat('-Z','Y').to_euler();o.data.lens=lens
def v1(ph):u_wcar.build(ph);cam_((.02,.12,1.08),(.095,.75,1.012),44);lamp(-.15,.2,1.3,3.5,'#a8c8ff',.2);bpy.context.scene.view_settings.exposure=1.9
def v3(ph):
    a2=math.tau*ph;scene(cam=(.10,-.80,.62),look=(-.005,.0,.055),lens=62,sky=('#03050a','#070b14',.15),exposure=1.7,seed=77);b=.55+.45*math.sin(a2)
    box(0,0,-.05,4,3,.05,mat('#4a2e1e','wood',rough=.3,var=.3),.01);box(0,1.5,-.1,5,.1,3,mat('#2a3a3c','concrete',var=.2),0);deskphone(0,0,0,-14,1.0,(0,0,b),'#3a4650');lamp(-.7,-.3,.7,7,'#8ab0ff',.4,'AREA',look=(0,0,.05));lamp(.6,.5,.5,5,'#ffb870',.25);motes(ph,16,-.4,.4,-.2,.5,.05,.5,'#a8c8ff',1.6,.0022)
def run_(k,f,prev):
    n=1 if prev else 8;st=Image.new('RGB',(192*n,192))
    for i in range(n):
        f(i/8);s=bpy.context.scene;s.render.resolution_x=s.render.resolution_y=192 if prev else 288;s.render.filepath=f'{OUT}/_v_{k}.png';bpy.ops.render.render(write_still=True);st.paste(Image.open(s.render.filepath).convert('RGB').resize((192,192),Image.LANCZOS),(192*i,0))
    q=st.quantize(160,Image.MEDIANCUT,dither=Image.Dither.NONE);q.crop((0,0,192,192)).save(f'{OUT}/{k}.png',optimize=True)
    if not prev:q.save(f'{OUT}/{k}_a.png',optimize=True)
for k in ('v1','v3'):
    if k in sys.argv:run_(k,dict(v1=v1,v3=v3)[k],'p' in sys.argv)
