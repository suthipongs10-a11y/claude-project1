# ชิ้นส่วนตอน 36 (ฉากกลางวันทั้งตอน): ลำแดด ม่านขาวแสงทะลุ หน้าตึกโรงพยาบาล ประตูห้องเย็น แผ่นสะท้อนแสง หุ่นลองเสื้อ
from u_s35lib import *
from u_s20lib import sewing,pchair
from u_s19lib import shoe,shoes,fan
def tmat(c,tr=.62,a=1.0):
    # ผ้าบางที่แสงด้านหลังส่องทะลุ
    m=bpy.data.materials.new('tl');m.use_nodes=True;t=m.node_tree;n=t.nodes;n.clear();L=t.links.new
    d=n.new('ShaderNodeBsdfDiffuse');d.inputs[0].default_value=(*hx(c),1);s=n.new('ShaderNodeBsdfTranslucent');s.inputs[0].default_value=(*hx(c),1);x=n.new('ShaderNodeMixShader');x.inputs[0].default_value=tr;L(d.outputs[0],x.inputs[1]);L(s.outputs[0],x.inputs[2]);last=x.outputs[0]
    if a<1:
        q=n.new('ShaderNodeBsdfTransparent');y=n.new('ShaderNodeMixShader');y.inputs[0].default_value=a;L(q.outputs[0],y.inputs[1]);L(last,y.inputs[2]);last=y.outputs[0]
    o=n.new('ShaderNodeOutputMaterial');L(last,o.inputs[0]);return m
def smat(c,e,a):
    # แสงล้วนโปร่ง จางตามแกน U (ขอบ) และ V (ปลาย)
    m=bpy.data.materials.new('sb');m.use_nodes=True;t=m.node_tree;n=t.nodes;n.clear();L=t.links.new;tc=n.new('ShaderNodeUVMap');sp=n.new('ShaderNodeSeparateXYZ');L(tc.outputs[0],sp.inputs[0])
    def mt(op,p,q=None):
        o=n.new('ShaderNodeMath');o.operation=op
        for i,v in enumerate((p,q)):
            if v is None:continue
            if isinstance(v,(int,float)):o.inputs[i].default_value=v
            else:L(v,o.inputs[i])
        return o.outputs[0]
    u=mt('POWER',mt('SINE',mt('MULTIPLY',sp.outputs[0],math.pi)),.7);v=mt('POWER',mt('SUBTRACT',1.0,sp.outputs[1]),.8);f=mt('MULTIPLY',mt('MULTIPLY',u,v),a)
    q=n.new('ShaderNodeBsdfTransparent');em=n.new('ShaderNodeEmission');em.inputs[0].default_value=(*hx(c),1);em.inputs[1].default_value=e;x=n.new('ShaderNodeMixShader');L(f,x.inputs[0]);L(q.outputs[0],x.inputs[1]);L(em.outputs[0],x.inputs[2]);o=n.new('ShaderNodeOutputMaterial');L(x.outputs[0],o.inputs[0]);return m
def ray(a,b,d,n=5,c='#fff0cc',e=1.0,al=.10,ph=0,sp=(0,0,1)):
    # ลำแดดจากช่อง a-b (ขอบบนล่างหรือซ้ายขวาของช่อง) พุ่งไปทาง d · ซ้อน n แผ่นตาม sp
    a,b,d,sp=map(Vector,(a,b,d,sp))
    for i in range(n):
        t=i/max(1,n-1)-.5;o=sp*t;m=smat(c,e,al*(1+.25*math.sin(math.tau*ph+i*1.7)));me=bpy.data.meshes.new('ry');me.from_pydata([a+o,b+o,b+o+d,a+o+d],[],[(0,1,2,3)]);uv=me.uv_layers.new();[setattr(uv.data[k],'uv',v) for k,v in enumerate(((0,0),(1,0),(1,1),(0,1)))];ob=bpy.data.objects.new('ry',me);bpy.context.collection.objects.link(ob);me.materials.append(m)
        ob.visible_shadow=False;ob.visible_diffuse=False;ob.visible_glossy=False
# หน้าตึกโรงพยาบาลสี่ชั้น (ใช้ร่วมกับฉากเช้า) lit = {(ช่อง,ชั้น):ความสว่าง}
def hosp(x0=1.6,y=13,lit={},wc='#d8cba8',seed=14,glow=0):
    r=random.Random(seed);b=mat(wc,'concrete',var=.30,scale=.6);t2=mat('#b8a988','concrete',var=.3);wn=mat('#3a4a52','gloss',rough=.08);wf=mat('#8aa090','wood',var=.3);f=y-2.5
    box(x0,y,0,17,5,10.2,b,.02);[box(x0,f-.06,2.5+i*2.5,17.2,.18,.18,t2,.01) for i in range(4)];box(x0,f,10.2,17.5,.5,.45,t2,.02)
    for i in range(12):
        for j in range(4):
            x=x0-7.8+i*1.42
            if j==0 and abs(x-x0)<2.2:continue
            box(x,f-.04,.72+j*2.5,.92,.08,1.45,mat('#ffd890','emit',emit=lit[(i,j)]) if (i,j) in lit else wn,0);[box(x+w,f-.09,.72+j*2.5,.05,.05,1.45,wf,0) for w in(-.46,0,.46)];box(x,f-.09,1.42+j*2.5,.92,.05,.05,wf,0)
            if r.random()<.35:box(x+r.uniform(-.1,.1),f-.065,.2+j*2.5-.2,.5,.01,r.uniform(.3,.7),mat('#8a8064','concrete',var=.4),0)
    box(x0,f-1.3,2.9,5.2,2.8,.28,t2,.02);[cyl(x0+q,f-2.4,0,.17,2.9,b,seg=24) for q in(-2.2,-.8,.8,2.2)];box(x0,f-.15,0,2.6,.1,2.5,mat('#2a3436','gloss',rough=.15) if not glow else mat('#ffcf88','emit',emit=glow),0);[box(x0,f-2.9-i*.3,0,5.4+i*.2,.35,.30-i*.10,t2,.01) for i in range(3)]
def hills(rows,seed=3,x=60):
    for i,(y,h,c,e) in enumerate(rows):
        n=60;vs=[];[vs.extend([(-x+2*x*j/n,y,-1),(-x+2*x*j/n,y,h*(.55+.45*fbm(j*.09,i,1,i+seed)+.25*math.sin(j*.21+i*2)))]) for j in range(n+1)];mesh(vs,[(j*2,j*2+2,j*2+3,j*2+1) for j in range(n)],mat(c,'emit',emit=e))
# แผ่นสะท้อนแสงกลมบนขาตั้ง
def reflector(x,y,h=1.4,rz=0,rx=20,R=.52,c='#e8e6da',s=1.0):
    k=grp();dk=mat('#1c1f22','metal',rough=.45);tube([(0,0,.02),(0,0,h)],.014,dk);[tube([(0,0,.5),(math.cos(a)*.38,math.sin(a)*.38,.02)],.011,dk) for a in(.5,2.6,4.7)];g=grp();cyl(0,-.02,0,R,.014,mat(c,'metal',rough=.22,var=.08),rot=(90,0,0),seg=48);ring(0,-.027,0,R,.016,dk);e=endgrp(g,(0,0,h+.1));e.rotation_euler[0]=math.radians(-rx);return endgrp(k,(x,y,0),rz,s)
# จอมอนิเตอร์กองถ่ายบนขาตั้ง หันหลังหรือหน้าให้กล้อง (ภาพบนจอ = แสงเรียบ)
def fmon(x,y,rz=0,h=1.05,s=1.0,c='#c8d8d4'):
    k=grp();dk=mat('#17191c','gloss',rough=.4);st=mat('#8a9092','metal',rough=.3);tube([(0,0,.04),(0,0,h)],.018,st);[tube([(0,0,.35),(math.cos(a)*.34,math.sin(a)*.34,.02)],.012,st) for a in(.4,2.5,4.6)];box(0,0,h,.58,.06,.38,dk,.012);box(0,-.034,h+.03,.52,.004,.31,mat(c,'emit',emit=1.0),0);[box(q*.32,-.10,h-.02,.02,.24,.42,dk,.003) for q in(-1,1)];box(0,-.10,h+.40,.66,.24,.012,dk,.003);return endgrp(k,(x,y,0),rz,s)
# หุ่นลองเสื้อ มีชุด
def dform(x,y,rz=0,c='#f0ece2',ph=0,l=.95,s=1.0,seed=0):
    k=grp();cr=mat('#c8b08a','fabric',var=.12);wd=mat('#5a3a26','wood',rough=.35);sw=.012*math.sin(math.tau*ph+seed);cyl(0,0,.03,.022,.85,wd,seg=14);[tube([(0,0,.20),(math.cos(a)*.24,math.sin(a)*.24,.02)],.016,wd) for a in[i*math.tau/3 for i in range(3)]]
    loft([(.84,0,0,.155,.11,.02,3,1),(1.02,0,0,.12,.09,.02,3,1),(1.22,0,0,.165,.115,.02,3,1),(1.36,0,0,.165,.085,.01,3,1),(1.43,0,0,.055,.05,0,3,1),(1.50,0,0,.05,.045,0,3,1)],cr,30);ball(0,0,1.52,.045,wd,(1,1,.7))
    m=mat(c,'fabric',var=.08,scale=6);loft([(1.34-l,sw,0,.30,.25,.10,11,seed),(1.34-l*.6,sw*.5,0,.23,.19,.08,11,seed),(1.03,0,0,.135,.105,.03,9,seed),(1.22,0,0,.178,.128,.02,5,seed),(1.35,0,0,.175,.095,.01,5,seed)],m,48);return endgrp(k,(x,y,0),rz,s)
# ประตูห้องเย็นหนา มุมมน ขอบยาง คันโยก (บานพับอยู่ซ้าย เปิดเข้าหากล้องตาม op องศา)
def colddoor(x,y,z=0,w=1.15,h=2.0,op=0,c='#b8c0b4',s=1.0):
    st=mat('#a8b0b0','metal',rough=.28,var=.3);pn=mat(c,'metal',rough=.42,var=.32);rb=mat('#15171a','gloss',rough=.6,var=.1);[box(x+q*(w/2+.08),y,z,.16,.24,h+.16,st,.012) for q in(-1,1)];box(x,y,z+h,w+.32,.24,.16,st,.012)
    k=grp();box(w/2,-.05,.03,w-.02,.17,h-.05,pn,.045);box(w/2,.045,.05,w-.08,.03,h-.09,rb,.01);[box(w/2,-.142,.22+j*.86,w-.26,.012,.70,mat('#c8d0c6','metal',rough=.38,var=.25),.02) for j in range(2)]
    for zz in(.30,1.62):box(.10,-.16,zz,.34,.05,.09,st,.014);cyl(-.045,-.13,zz-.04,.032,.18,st,seg=18)
    box(w-.16,-.16,.94,.13,.06,.22,st,.014);tube([(w-.16,-.20,1.05),(w-.16,-.26,1.05),(w-.44,-.27,1.01),(w-.50,-.27,.99)],.018,st);ball(w-.50,-.27,.99,.030,mat('#8a2a24','gloss',rough=.3))
    return endgrp(k,(x-w/2,y-.12,z),-op,1)
def vent(x,y,z,w,h,rz=0,c='#fff4d4',e=9,n=4):
    k=grp();box(0,.02,0,w,.02,h,mat(c,'emit',emit=e),0);m=mat('#3a403c','metal',rough=.5,var=.3);frame(0,0,0,w,h,m,.045,1,1,.08);[box(0,-.01,(i+.5)*h/n-.01,w,.05,.018,m,0,rot=(28,0,0)) for i in range(n)];return endgrp(k,(x,y,z),rz)
