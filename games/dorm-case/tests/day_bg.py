"""สร้างภาพฉากกลางวัน bg/<id>_d.png จากภาพกลางคืนด้วยโค้ด (ไม่ใช้บริการวาดภาพ): python3 tests/day_bg.py [id ...]
แยกท้องฟ้า (ต่อเนื่องจากขอบบน สีใกล้ตัวอย่าง) ดับไฟหน้าต่างและแสงโคม แล้วปรับแสงส่วนที่เหลือ"""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
B = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'bg')
# sky: จุดตัวอย่างสีท้องฟ้า (x,y) · tol ระยะสี · lim แถวล่างสุดของฟ้า · g แกมมายกความสว่าง · m ตัวคูณสี · dim ลดแสงอุ่น · hor สีขอบฟ้า
C = {
 'ext':    dict(sky=[(20,10),(10,100),(20,60),(290,60),(200,8),(262,20)], tol=26, lim=150, g=.62, m=(1.13,1.02,.90), dim=1),
 'park':   dict(sky=[], g=.50, m=(1.10,1.04,.92), dim=0),
 'roof':   dict(sky=[(120,45),(60,40),(200,30),(20,70)], tol=30, lim=100, g=.60, m=(1.14,1.05,.92), dim=1, city=(0,55,228,68)),
 'shop':   dict(sky=[], g=.60, m=(1.10,1.05,.96), dim=0),
 'market': dict(sky=[(165,40),(160,70),(165,20)], tol=26, lim=100, g=.58, m=(1.10,1.05,.92), dim=.55),
 'booth':  dict(sky=[(100,20),(250,40),(20,60),(300,20)], tol=20, lim=172, g=.52, m=(1.25,1.12,.86), dim=1),
 'lot':    dict(sky=[(40,10),(200,10),(300,40),(260,20)], tol=16, lim=110, g=.66, m=(1.10,1.07,.90), dim=1),
 'stair':  dict(sky=[], g=.50, m=(1.10,1.05,.95), dim=.7),
 'nuanh':  dict(sky=[(100,10),(60,15),(290,20),(20,5),(255,60)], tol=30, lim=75, g=.60, m=(1.12,1.05,.88), dim=1),
 'wat':    dict(sky=[(100,10),(200,10),(300,10)], tol=16, lim=26, g=.56, m=(1.12,1.06,.92), dim=.6),
 'tank':   dict(sky=[(60,8),(160,20),(300,8)], tol=14, lim=190, g=.72, m=(1.14,1.05,.92), dim=1),
}
BAY = np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16.
def lum(a): return a[...,0]*.3+a[...,1]*.59+a[...,2]*.11
def run(k):
    c = C[k]; a = np.array(Image.open(f'{B}/{k}.png').convert('RGB')).astype(float); H,W,_ = a.shape
    r,g,b = a[...,0],a[...,1],a[...,2]; L = lum(a)
    out = 255*(a/255)**c['g']*np.array(c['m'])
    sky = np.zeros((H,W),bool)
    if c['sky']:
        near = np.zeros((H,W),bool)
        for x,y in c['sky']:
            near |= np.abs(a-a[y,x]).max(axis=2) < c['tol']
        near[c['lim']:] = False
        im = Image.fromarray((near*255).astype('uint8'))
        cl = np.array(im.filter(ImageFilter.MaxFilter(3)))>0   # ข้ามเส้นสายไฟบาง ๆ
        seen = np.zeros((H,W),bool); st=[(0,x) for x in range(W) if cl[0,x]]+[(y,x) for x,y in c['sky']]
        while st:
            y,x = st.pop()
            if not(0<=y<H and 0<=x<W) or seen[y,x] or not cl[y,x]: continue
            seen[y,x]=True; st += [(y+1,x),(y-1,x),(y,x+1),(y,x-1)]
        sky = seen & near
    # แสงอุ่น: หน้าต่างเปลี่ยนเป็นกระจกสะท้อนฟ้า วงแสงบนผนังลดความอิ่มสี
    if c['dim']:
        lit = (r>185)&(g>105)&(r-b>50); warm = (r-b>28)&~lit
        glass = np.stack([95+(L-150)*.35,125+(L-150)*.35,142+(L-150)*.35],2)
        yy,xx = np.mgrid[0:H,0:W]; glass += (((xx+yy)%17<4)*26)[...,None]
        d = c['dim']; out[lit] = out[lit]*(1-d)+glass[lit]*d
        gl = lum(out); grey = np.stack([gl*.92,gl*.90,gl*.86],2); w = .92*d; out[warm] = out[warm]*(1-w)+grey[warm]*w
        soft = (r-b>8)&~lit&~warm; out[soft] = out[soft]*(1-.5*d)+grey[soft]*.5*d
    if 'city' in c:
        x,y,w,h = c['city']; s = out[y:y+h,x:x+w]; q = L[y:y+h,x:x+w]
        haze = np.array([178,200,208]); s[:] = s*.45+haze*.55; s[q>110] = (208,220,222)
    if sky.any():
        Hs = c['lim']; yy = np.clip(np.arange(H)/Hs,0,1)[:,None]; bay = np.tile(BAY,(H//4+1,W//4+1))[:H,:W]
        t = np.floor(np.repeat(yy,W,1)*7+bay)/7
        top,hor = np.array([112,178,212.]),np.array(c.get('hor',(250,222,178)),float)
        sk = top+(hor-top)*np.clip(t,0,1)[...,None]
        # เมฆเดิมของภาพ (สีต่างจากสีฟ้าหลัก) กลายเป็นเมฆสว่าง
        base = a[c['sky'][0][1],c['sky'][0][0]]; cloud = np.abs(a-base).max(axis=2)>12
        if k in ('ext','nuanh'): sk[cloud] = sk[cloud]*.45+np.array([255,250,240])*.55
        out[sky] = sk[sky]
    out = np.clip(out,0,255).astype('uint8')
    Image.fromarray(out).quantize(64,dither=0).save(f'{B}/{k}_d.png',optimize=True)
for k in (sys.argv[1:] or C): run(k)
