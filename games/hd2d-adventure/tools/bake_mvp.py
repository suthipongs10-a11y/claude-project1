# The MVP lettering, drawn as pixel art: a golden frame with wings, laurel and a crown, and three letters of their own so that they can jump one by one.
# Everything is shaded from a height field at 4x and then brought down to whole pixels and a small palette with a dark outline.
#
#   python3 bake_mvp.py [../assets/mvp.png]
import sys
import numpy as np
from PIL import Image
S=4
def sd_poly(P,X,Y):
    P=np.array(P,float); n=len(P); d=np.full(X.shape,1e9); s=np.ones(X.shape)
    for i in range(n):
        a=P[i]; b=P[i-1]; e=b-a; wx=X-a[0]; wy=Y-a[1]; t=np.clip((wx*e[0]+wy*e[1])/(e@e),0,1); bx=wx-e[0]*t; by=wy-e[1]*t; d=np.minimum(d,bx*bx+by*by)
        c1=Y>=a[1]; c2=Y<b[1]; c3=e[0]*wy>e[1]*wx; f=(c1&c2&c3)|(~c1&~c2&~c3); s=np.where(f,-s,s)
    return s*np.sqrt(d)
def grid(w,h):
    y,x=np.mgrid[0:h*S,0:w*S]; return (x+.5)/S,(y+.5)/S
def ramp(cols): return np.array([[int(c[i:i+2],16) for i in (0,2,4)] for c in cols.split()],float)
GOLD=ramp('5a2a08 8a4a10 bd7416 e29f26 f8c94a ffe88a fffbe0')
RUBY=ramp('3c0616 6e0c26 a5162f d92f3a f7604e ffa07c ffe0c4')
NAVY=ramp('0b1030 121a4a 1b2868 26398a 3550ac 4f72cc 8aa8ec')
SKY=ramp('0c2a5a 12478c 1c70c0 2ea2e6 5cd0fa a8f0ff f2ffff')
PINK=ramp('4a0a4e 861484 c42aa6 f050b4 ff86c0 ffc0d8 fff0f4')
SUN=ramp('6a1c04 b03a06 e86a0c ff9a1e ffc53c ffe978 fffde0')
LEAF=ramp('0c3a22 145a30 1f8040 34a852 66cc64 a8ea88 e6ffc8')
WING=ramp('4a5a86 7486b4 9fb2d8 c6d6f0 e2ecfc f6faff ffffff')
def shade(d,bevel=2.2,flat=.62,tilt=(-.45,-.8),curve=1):
    """d: distance inside (positive inside). A rounded edge, light from above left"""
    h=np.clip(d/bevel,0,1); h=np.sin(h*np.pi/2)*bevel*curve; gy,gx=np.gradient(h,1/S); l=flat-(gx*-tilt[0]+gy*-tilt[1])*-1*.36; return l
class Img:
    def __init__(s,w,h): s.w,s.h=w,h; s.c=np.zeros((h*S,w*S,3)); s.a=np.zeros((h*S,w*S)); s.X,s.Y=grid(w,h)
    def put(s,d,R,l,al=1.0):
        """d = distance (negative inside)"""
        m=np.clip(-d*S+.5,0,1)*al; k=np.clip(l,0,.999)*(len(R)-1); i=k.astype(int); f=(k-i)[...,None]; col=R[i]*(1-f)+R[np.minimum(i+1,len(R)-1)]*f; m3=m[...,None]; s.c=s.c*(1-m3)+col*m3; s.a=s.a+(1-s.a)*m
    def down(s,pal,edge=(20,8,24),out=1):
        h,w=s.h,s.w; a=s.a.reshape(h,S,w,S).mean((1,3)); c=(s.c*s.a[...,None]).reshape(h,S,w,S,3).sum((1,3))/np.maximum(s.a.reshape(h,S,w,S).sum((1,3)),1e-6)[...,None]
        on=a>.45; p=np.concatenate(pal); q=p[((c[:,:,None,:]-p[None,None])**2*np.array([.5,1,.35])).sum(-1).argmin(-1)]; o=np.zeros((h,w,4),np.uint8); o[on,:3]=q[on]; o[on,3]=255
        for _ in range(out):
            al=o[...,3]>0; n=np.zeros_like(al); n[1:]|=al[:-1]; n[:-1]|=al[1:]; n[:,1:]|=al[:,:-1]; n[:,:-1]|=al[:,1:]; e=n&~al; o[e]=(*edge,255)
        return o
def rot(X,Y,cx,cy,a): c,s=np.cos(a),np.sin(a); return (X-cx)*c+(Y-cy)*s,-(X-cx)*s+(Y-cy)*c
def ell(X,Y,rx,ry): k=np.sqrt((X/rx)**2+(Y/ry)**2); return (k-1)*min(rx,ry)
def rbox(X,Y,hx,hy,r): qx=np.abs(X)-hx+r; qy=np.abs(Y)-hy+r; return np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-r
# ---- the letters: 30 x 34 cells
LET={ 'M':[(1,31),(1,2),(9,2),(15,14),(21,2),(29,2),(29,31),(21,31),(21,17),(15,28),(9,17),(9,31)],
 'V':[(0.5,2),(9.5,2),(15,19),(20.5,2),(29.5,2),(19.5,31),(10.5,31)] }
def letter(ch,R):
    I=Img(36,40); X=I.X-3; Y=I.Y-3.5
    if ch=='P':
        out=np.minimum(rbox(X-6,Y-16.5,4.4,14.5,.5),rbox(X-14,Y-11,12.6,9,7.5)); hole=rbox(X-15.4,Y-11,4.6,2.9,2.4); d=np.maximum(out,-hole)
    else: d=sd_poly(LET[ch],X,Y)
    d=d+.2
    # a thick dark and white rim, then the face
    I.put(d-2.3,ramp('1a0a26 1a0a26'),np.zeros_like(X)); I.put(d-1.25,ramp('ffffff ffffff'),np.zeros_like(X)); I.put(d,R,np.full_like(X,.15))
    t=np.clip((Y-2)/29,0,1); band=np.where(t<.46,.98-t*.62,.44+(t-.46)*.62); l=band+(shade(-d,2.4,.5)-.5)*.75; I.put(d+.7,R,l)
    return I,d
out={}
for ch,R in (('M',PINK),('V',SUN),('P',SKY)):
    I,d=letter(ch,R); o=I.down([R,ramp('ffffff ffffff'),ramp('1a0a26 1a0a26')],edge=(26,10,38),out=0); out[ch]=o
# ---- the frame: 156 x 96
W,H=172,104; F=Img(W,H); X,Y=F.X,F.Y; cx=W/2; cy=56
def feather(ax,ay,a,L,w,R,l0):
    for s in (1,-1):
        u,v=rot(X if s>0 else W-X,Y,ax,ay,a); t=np.clip(u/L,0,1); half=w*np.sqrt(np.clip(np.sin(np.pi*np.clip(t*.86+.1,0,1)),0,1)); d=np.maximum(np.abs(v-1.6*np.sin(t*np.pi)*.8)-half,np.maximum(-u,u-L)); l=l0+.24*(1-np.clip(np.abs(v)/w,0,1))-.32*t+np.where(np.abs(v)<.35,-.16,0)-(v>0)*.08; F.put(d-.55,ramp('232a4c 232a4c'),np.zeros_like(X)); F.put(d,R,l)
# wings of three rows, on either side behind the plate
for i in range(7): feather(33+i*1.3,58-i*3.1,np.pi+.02+i*.155,31-i*1.6+(3 if 1<i<5 else 0),3.6,WING,.72)
for i in range(6): feather(36+i*1.2,57-i*3.4,np.pi+.10+i*.17,20-i*.7,3.2,WING,.84)
for i in range(5): feather(38+i*1.0,55-i*3.5,np.pi+.2+i*.2,11,2.7,WING,.98)
# the plate
P=rbox(X-cx,Y-cy,54,23.5,9); F.put(P-1.2,ramp('1a0a26 1a0a26'),np.zeros_like(X)); F.put(P,GOLD,.55+(shade(-P,3.2,.5)-.5)*1.1+ .06*np.sin(X*.55)); I2=P+4.2; F.put(I2-.9,ramp('4a1c06 4a1c06'),np.zeros_like(X)); t=np.clip((Y-(cy-20))/40,0,1); rays=.05*np.sign(np.sin(np.arctan2(Y-cy-20,X-cx)*22)); F.put(I2,NAVY,.62-.42*t+rays+.12*np.exp(-((X-cx)/34)**2-((Y-cy)/12)**2)*3)
# small golden beads along the rim
for i in range(9):
    for yy in (cy-21.5,cy+21.5):
        x=cx-40+i*10
        if yy<cy and abs(x-cx)<16: continue
        d=np.hypot(X-x,Y-yy)-1.5; F.put(d-.5,ramp('6a3208 6a3208'),np.zeros_like(X)); F.put(d,GOLD,.9-(Y-yy+X-x)*.12)
# corner jewels
for s in (-1,1):
    for yy in (cy-17,cy+17):
        q=np.abs(X-(cx+s*49))*.95+np.abs(Y-yy)-4.4; F.put(q-1.6,GOLD,.75-(Y-yy)*.07); F.put(q-.4,ramp('3c0616 3c0616'),np.zeros_like(X)); F.put(q,RUBY,.62-(Y-yy)*.1-(X-cx-s*49)*.05)
# laurel under the plate
for s in (-1,1):
    for i in range(6):
        a0=.32+i*.2; bx=cx+s*(15+i*7.0); by=cy+29.5-(i**1.75)*.62; u,v=rot((X-bx)*s,Y-by,0,0,-.42-i*.07); 
        for k in (-1,1):
            uu,vv=rot(u,v,0,0,k*.62); d=ell(uu-4.3,vv,4.6,1.9); F.put(d-.6,ramp('0a2616 0a2616'),np.zeros_like(X)); F.put(d,LEAF,.66-vv*.16+uu*.03-(.14 if k>0 else 0))
# ribbon for the name
for s in (-1,1):
    x0=(X-cx)*s; tail=sd_poly([(36,cy+22),(55,cy+25),(50,cy+30.5),(56,cy+37),(36,cy+35)],x0,Y); F.put(tail-.8,ramp('2a0410 2a0410'),np.zeros_like(X)); F.put(tail,RUBY,.36+(Y-cy-22)*-.012)
rb=rbox(X-cx,Y-(cy+27.5+((X-cx)/46)**2*-1.6),43,6.8,2.2); F.put(rb-1,ramp('2a0410 2a0410'),np.zeros_like(X)); F.put(rb,GOLD,.72-(Y-cy-27)*.05); F.put(rb+1.6,RUBY,.56-(Y-cy-27.5)*.045)
# the crown on top
cr=[(cx-15,cy-21),(cx-18.5,cy-38),(cx-9.5,cy-30),(cx,cy-44),(cx+9.5,cy-30),(cx+18.5,cy-38),(cx+15,cy-21)]; d=sd_poly(cr,X,Y); F.put(d-1.4,ramp('1a0a26 1a0a26'),np.zeros_like(X)); F.put(d,GOLD,.56+(shade(-d,2.6,.5)-.5)*1.0+(cy-24-Y)*.012)
b=rbox(X-cx,Y-(cy-22.5),16.5,3,1.4); F.put(b-.8,ramp('4a1c06 4a1c06'),np.zeros_like(X)); F.put(b,GOLD,.85-(Y-cy+22.5)*.14)
for x,y,r,R in ((cx-18.5,cy-39,2.6,SKY),(cx,cy-45,3.2,RUBY),(cx+18.5,cy-39,2.6,SKY),(cx,cy-29,3.4,RUBY),(cx-10,cy-22.5,1.8,SKY),(cx+10,cy-22.5,1.8,SKY),(cx,cy-22.5,1.9,LEAF)):
    d=np.hypot(X-x,Y-y)-r; F.put(d-1,ramp('3a1608 3a1608'),np.zeros_like(X)); F.put(d,R,.72-(Y-y)*.12-(X-x)*.1); F.put(np.hypot(X-x+r*.35,Y-y+r*.38)-r*.24,ramp('ffffff ffffff'),np.zeros_like(X))
out['F']=F.down([GOLD,RUBY,NAVY,SKY,WING,LEAF,ramp('1a0a26 ffffff')],edge=(18,8,28),out=1)
# one sheet: the frame, then M V P below it
sheet=np.zeros((H+40,W,4),np.uint8); sheet[:H,:W]=out['F']
for i,ch in enumerate('MVP'): sheet[H:H+40,i*38:i*38+36]=out[ch]
Image.fromarray(sheet).save(sys.argv[1] if len(sys.argv)>1 else '../assets/mvp.png',optimize=True)
