#!/usr/bin/env python3
"""The slimes that show feelings over the head (src/emotes.js): sixteen of them, one in each row, six pictures of 48 x 48. Everything is drawn from shapes.
usage: bake_emotes.py [emotes.png] [preview.png]     (needs numpy and pillow)"""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'emotes.png')
N, F = 48, 6
PAL = {
 'K':'#111d3a',                                                   # outline
 '1':'#d3f7ff','2':'#86dcff','3':'#4bb9f3','4':'#2c86d6',         # jelly
 'l':'#dcf56c','m':'#8fd03e','n':'#4b9430',                       # leaf
 'a':'#ffc09a','b':'#ff7a55','c':'#e83f45','d':'#a8224a',         # red jelly, hearts
 'p':'#ff9cc0','q':'#f0588f',                                     # blush, tongue
 'e':'#fff6b0','g':'#ffd23f','h':'#f09a1e','i':'#a85a18',         # gold, wood
 'W':'#ffffff','s':'#cfe0f2','t':'#8fa6c9',                       # white, ghost, steam
 'M':'#64163c',                                                   # mouth
 'u':'#f0e2c4','v':'#c9b088','x':'#8f7656',                       # dust, sign
 'D':'#2b3a66','V':'#a77bf0',                                     # glasses, violet note
}
KEYS = list(PAL); IDX = {k:i for i,k in enumerate(KEYS)}
YY, XX = np.mgrid[0:N,0:N] + 0.5
S = lambda f,p=0.0,k=1: math.sin(2*math.pi*(k*f/F+p))
C = lambda f,p=0.0,k=1: math.cos(2*math.pi*(k*f/F+p))
R = lambda v: int(math.floor(v+0.5))

def grow(m, diag=False):
    o = m.copy()
    o[1:]|=m[:-1]; o[:-1]|=m[1:]; o[:,1:]|=m[:,:-1]; o[:,:-1]|=m[:,1:]
    if diag:
        o[1:,1:]|=m[:-1,:-1]; o[1:,:-1]|=m[:-1,1:]; o[:-1,1:]|=m[1:,:-1]; o[:-1,:-1]|=m[1:,1:]
    return o
def sh(m, dx, dy):
    o = np.zeros_like(m); h,w = m.shape
    o[max(0,dy):h+min(0,dy), max(0,dx):w+min(0,dx)] = m[max(0,-dy):h-max(0,dy), max(0,-dx):w-max(0,dx)]
    return o
def ell(cx,cy,rx,ry): return ((XX-cx)/rx)**2+((YY-cy)/ry)**2 <= 1.0
def cap(x0,y0,x1,y1,r0,r1=None):
    r1 = r0 if r1 is None else r1
    dx,dy = x1-x0,y1-y0; q = dx*dx+dy*dy or 1e-6
    t = np.clip(((XX-x0)*dx+(YY-y0)*dy)/q,0,1)
    return (XX-x0-t*dx)**2+(YY-y0-t*dy)**2 <= (r0+(r1-r0)*t)**2
def pline(pts):
    im = Image.new('1',(N,N)); ImageDraw.Draw(im).line([(R(x),R(y)) for x,y in pts],fill=1)
    return np.array(im)

class Cv:
    def __init__(s): s.a = np.full((N,N),-1,int)
    def put(s,m,c): s.a[m] = IDX[c]
    def obj(s,m,c,line='K'):
        if line: s.put(grow(m)&~m,line)
        s.put(m,c)
    def px(s,x,y,c):
        x,y=int(x),int(y)
        if 0<=x<N and 0<=y<N: s.a[y,x]=IDX[c]
    def spr(s,art,x,y,sub=None,line='K',center=True,skew=0):
        """art: rows of palette keys, '.' empty; skew = y shift per column"""
        rows = [r for r in art.strip('\n').split('\n')]
        h,w = len(rows),max(map(len,rows))
        if center: x,y = x-w/2,y-h/2
        x,y = R(x),R(y); m = np.zeros((N,N),bool); pts=[]
        for j,r in enumerate(rows):
            for i,ch in enumerate(r):
                if ch=='.' or ch==' ': continue
                X,Y = x+i, y+j+R(skew*(i-w/2))
                if 0<=X<N and 0<=Y<N: m[Y,X]=True; pts.append((X,Y,ch))
        if line: s.put(grow(m)&~m,line)
        for X,Y,ch in pts: s.px(X,Y,(sub or {}).get(ch,ch))

class Jelly:
    """Jelly dome. u -1..1 across, v 0..1 from foot to crown."""
    def __init__(s,cv,cx=24,base=46,w=34,h=27,ang=0,lean=0,sway=0,tones='1234',foot=.84,draw=True):
        s.__dict__.update(cv=cv,cx=cx,base=base,w=w,h=h,lean=lean,sway=sway,tones=tones,foot=foot)
        s.a = math.radians(ang)
        if draw: s.draw()
    def off(s,v): return s.lean*v + s.sway*np.sin(np.pi*2*v)
    def P(s,u,v):
        lx = u*s.w/2 + s.off(v); ly = -v*s.h
        c,d = math.cos(s.a),math.sin(s.a)
        return s.cx+lx*c-ly*d, s.base+lx*d+ly*c
    def mask(s):
        X,Y = XX-s.cx, YY-s.base; c,d = math.cos(s.a),math.sin(s.a)
        lx,ly = X*c+Y*d, -X*d+Y*c
        v = -ly/s.h; t = 1-v; k=.62
        up = np.clip((k-t)/k,0,1); lo = np.clip((t-k)/(1-k)*s.foot,0,1)
        pr = np.where(t<k,(1-up**2.15)**(1/2.15),(1-lo**2.6)**(1/2.6))
        x = (lx-s.off(np.clip(v,0,1)))/(s.w/2)
        return (v>=-.2)&(v<=1)&(np.abs(x)<=np.minimum(pr,1-.7/(s.w/2)))&(YY<s.base), x, t
    def draw(s):
        m,x,t = s.mask(); cv=s.cv; T=s.tones
        cv.put(grow(m)&~m,'K')
        y = (t-.5)/.5
        l = -.52*x-.72*y
        cv.put(m,T[2]); cv.put(m&(((x+.26)/1.0)**2+((y+.42)/1.02)**2<1),T[1])
        cv.put(m&(((x+.2)/1.1)**2+((y+.3)/1.18)**2>1)&(x-y*.0>-.35),T[3])
        cv.put(m&(((x+.36)/.34)**2+((y+.52)/.26)**2<1),T[0])       # broad soft shine
        cv.put(m&~sh(m,-1,0)&(l<-.45)&(t>.45)&(t<.8),T[2])         # light shining through the rim
        s.m = m
        gx,gy = s.P(-.44,.79); cv.put(m&ell(gx,gy,2.1,1.3),'W')

def leaf(cv,x,y,ang,L,W,c='lmn'):
    a = math.radians(ang); dx,dy = math.cos(a),-math.sin(a)
    p = (XX-x)*dx+(YY-y)*dy; q = -(XX-x)*dy+(YY-y)*dx
    if dx<0: q=-q
    k = np.clip(p/L,0,1)
    m = (p>=-.4)&(p<=L)&(np.abs(q)<=W*np.sin(np.pi*k**.8)**.75+.35)
    cv.obj(m,c[1]); cv.put(m&(q<-.3),c[0]); cv.put(m&(q>W*.55),c[2])
def sprout(j,a=0,droop=0,size=1.0):
    """two leaves on a stem; a = sway in degrees, droop 0..1 lets them hang"""
    x,y = j.P(0,1.0); tilt = -math.degrees(j.a)
    b = math.radians(90+a*.6+tilt); hs = 3.2
    tx,ty = x+math.cos(b)*hs, y+.6-math.sin(b)*hs
    j.cv.obj(cap(x,y+.8,tx,ty,.9),'n')
    leaf(j.cv,tx,ty,148+a+tilt+droop*60,6.2*size,2.1*size)
    leaf(j.cv,tx,ty,38+a+tilt-droop*60,8.6*size,2.7*size)

# ---------- face parts ----------
def eye(cv,x,y,w=5,h=8,look=(0,0),line=None):
    m = ell(x,y,w/2,h/2); cv.put(m,'K')
    cv.put(ell(x-w*.16+look[0],y-h*.22+look[1],max(1,w*.22),max(1.1,h*.17)),'W')
    cv.put(sh(m,-1,-1)&m&ell(x+w*.15,y+h*.24,.8,.8),'4')
def goggle(cv,x,y,r=5,ry=None,look=(0,0),pr=1.8):
    ry = ry or r; m = ell(x,y,r,ry); cv.obj(m,'W'); cv.put(m&~sh(m,-1,-1)&(YY>y),'s')
    px,py = x+look[0],y+look[1]; cv.put(m&ell(px,py,pr,pr*1.1),'K')
    if pr>=2.4: cv.put(ell(px-1,py-1,1.2,1.2),'W')
def arc(cv,x,y,w,h,up=True,th=2,c='K'):
    """closed eye / thin mouth: an arch (up) or a bowl"""
    for i in range(R(w)):
        k = (i+.5-w/2)/(w/2); d = h*(1-math.sqrt(max(0,1-k*k)))
        Y = y+(d if up else -d)
        for t in range(th): cv.px(R(x-w/2)+i,R(Y)+t,c)
def squeeze(cv,x,y,side,n=5,c='K'):
    """> or < squeezed eye, side=+1 points to the right"""
    k = n//2
    for i in range(-k,k+1):
        X = R(x)+side*(k-abs(i)*1)-side*1
        for t in (0,1,2): cv.px(X-side*t+side*0,R(y)+i,c)
def blush(j,u=.72,v=.34,w=2.6,h=1.5,c='p'):
    for q in (-u,u):
        x,y = j.P(q,v); j.cv.put(j.m&ell(x,y,w,h),c)
def mouth(cv,x,y,w,h,kind='D',teeth=True,tongue=True,tx=0):
    if kind=='D': m = ((XX-x)/(w/2))**2+((YY-y)/h)**2<=1; m &= YY>y
    elif kind=='A': m = ((XX-x)/(w/2))**2+((YY-y-h)/h)**2<=1; m &= YY<y+h
    else: m = ell(x,y+h/2,w/2,h/2)
    cv.obj(m,'M')
    if tongue: 
        ty = y+h*(1.0 if kind!='A' else 1.05)
        cv.put(m&ell(x+tx,ty,w*.34,h*.42),'q'); cv.put(m&ell(x+tx-w*.08,ty-h*.08,w*.14,h*.18),'p')
    if teeth: cv.put(m&(YY<y+max(1.6,h*.24)),'W')
def brow(cv,x0,y0,x1,y1):
    m = pline([(x0,y0),(x1,y1)]); cv.put(m|sh(m,0,1),'K')
def hand(cv,x,y,r=3.6,tones='123',ax=None,ay=None,ar=2.0):
    m = ell(x,y,r,r)
    if ax is not None: m = m|cap(ax,ay,x,y,ar)
    cv.obj(m,tones[1]); cv.put(m&~sh(m,-1,-1),tones[2])
    cv.put(ell(x-r*.3,y-r*.35,max(.8,r*.34),max(.8,r*.3)),tones[0])
def drop(cv,x,y,r=2.4,tail=(0,-1),L=2.2,line='K'):
    m = ell(x,y,r,r)|cap(x,y,x+tail[0]*r*L,y+tail[1]*r*L,r*.8,.3)
    cv.obj(m,'2',line); cv.put(m&ell(x-r*.25,y-r*.1,r*.55,r*.6),'W')
def puff(cv,x,y,r,c=('W','s','t')):
    m = ell(x,y,r,r*.92); cv.obj(m,c[1]); cv.put(m&ell(x-r*.25,y-r*.3,r*.72,r*.66),c[0])
    if r>2.5: cv.put(m&~sh(m,-1,-1),c[2])
def cloud(cv,blobs,c=('W','s','t')):
    """several puffs fused under one outline, each lump lit from the upper left"""
    m = np.zeros((N,N),bool)
    for x,y,r in blobs: m |= ell(x,y,r,r*.94)
    cv.obj(m,c[1])
    for x,y,r in blobs:
        b = ell(x,y,r,r*.94)
        if r>2.2: cv.put(b,c[2]); cv.put(b&ell(x-.7,y-.7,r,r*.94),c[1])
        cv.put(b&ell(x-r*.28,y-r*.3,r*.78,r*.72),c[0])

def heart(cv,x,y,r):
    m = ell(x-r*.5,y-r*.28,r*.56,r*.56)|ell(x+r*.5,y-r*.28,r*.56,r*.56)
    d = (YY-(y-r*.2))/(r*1.15); m |= (d>=0)&(d<=1)&(np.abs(XX-x)<=r*1.02*np.clip(1-d,0,1)**.9+.3)
    cv.obj(m,'c'); cv.put(m&~sh(m,-1,-1),'d'); cv.put(m&ell(x-r*.5,y-r*.34,r*.34,r*.3),'p'); cv.px(x-r*.55,y-r*.45,'W')
TEAR='''
..W..
.WW1.
WWW12
WW112
.122.'''
TEARF='''
..WW1
.WWW1
.WW12
WW12.
W....'''
def tear(cv,x,y,side=0,line='K'):
    """side 0 hangs, +1 flies up to the right, -1 up to the left"""
    a=TEARF if side else TEAR
    if side<0: a='\n'.join(r[::-1] for r in a.strip('\n').split('\n'))
    cv.spr(a,min(max(x,4.5),43.5),max(y,4.5),line=line)
def coin(cv,x,y,r,k=1.0,mark=True):
    """k = visible width while the coin turns"""
    rx = max(1.0,r*abs(k)); m = ell(x,y,rx,r)
    cv.obj(m,'g'); cv.put(m&~sh(m,-1,-1),'h'); cv.put(m&~sh(m,1,1),'e')
    if mark and rx>r*.55:
        i = ell(x,y,rx*.56,r*.62); cv.put(i,'h'); cv.put(i&sh(i,1,1),'g')
        cv.put((abs(XX-x)<.9)&(abs(YY-y)<r*.42),'i')

HEART9='''
.cc...cc.
cabc.cbcc
cWpcccccc
ccccccccd
.ccccccd.
..ccccd..
...ccd...
....d....'''
HEART7='''
.cc.cc.
cpccccc
cpccccd
.ccccd.
..ccd..
...d...'''
HEART5='''
.b.b.
bbbbc
bbbcc
.bcc.
..c..'''
QUES='''
..eggggg..
.egggggggh
eggghhgggh
egg...eggh
......eggh
.....eggh.
....eggh..
...eggh...
...eggh...
..........
...eggh...
...eggh...'''
Z7='''
WWWWWWW
WWWWWWs
....WWs
...WWs.
..WWs..
.WWWWWW
Wssssss'''
Z5='''
WWWWW
sssWW
..WW.
.WWss
WWWWW'''
NOTE1='''
..gg..
..ggg.
..gggg
..g.gg
..g..g
..g...
ggg...
gggg..
ggh...'''
NOTE2='''
..VVVVVV
..VVVVVV
..V....V
..V....V
..V....V
VVV..VVV
VVV..VVV
VV...VV.'''
STAR='''
...W...
...W...
..WWW..
WWWeWWW
..WWW..
...W...
...W...'''
GLASSES='''
DDDDDDDDDDDDDDDDDDDDDDDDDDDDDD
KKKKKKKKKKKKKKKKKKKKKKKKKKKKKK
.KKKKKKKKKKKKKKKKKKKKKKKKKKKK.
.KKKKKKKKKKKK....KKKKKKKKKKKK.
.KKKKKKKKKKKK....KKKKKKKKKKKK.
.KKKKKKKKKKKK....KKKKKKKKKKKK.
..KKKKKKKKKK......KKKKKKKKKK..
...KKKKKKKK........KKKKKKKK...'''
G='''
..KKKKKKK..
.KKKKKKKKK.
KKKK...KKKK
KKK.....KKK
KKK........
KKK..KKKKKK
KKK..KKKKKK
KKK.....KKK
KKKK...KKKK
.KKKKKKKKK.
..KKKKKKK..'''

# ---------- the sixteen ----------
def lol(cv,f):
    up = [1,.6,0,.3,.55,.85][f]                       # how high the fist is
    h = [29,27,20,24,28,30][f]; w = [31,32,35,33,32,30][f]
    j = Jelly(cv,cx=19,w=w,h=h,ang=[-9,-5,2,-2,-6,-9][f])
    sprout(j,a=[10,25,-25,-10,15,0][f]); blush(j,.76,.40)
    for q in (-1,1):
        x,y = j.P(q*.5,.68); squeeze(cv,x,y,-q,7)
    x,y = j.P(.02,.55); mouth(cv,R(x),R(y),17,[14,13,9,11,13,14][f])
    x,y = j.P(.9,.35); hy = 41.5-20*up
    hand(cv,40.5,hy-(1 if f==2 else 0),4.3,ax=x-1,ay=y,ar=2.3)
    if f in (2,3):
        g=f-2; cloud(cv,[(35-g*1.5,43+g*.5,2.9-.7*g)]+[(37.5,44,2)]*(1-g),('u','u','v')); cloud(cv,[(43.2+g*.3,43+g*.5,2.7-.5*g)]+[(40.8,44,2)]*(1-g),('u','u','v'))
    for k in range(4):                                # tears spray out of both eyes
        sd=-1 if k%2 else 1; t=((f+(k//2)*3)%6)/6
        X=19+sd*((13,11.5)[k//2]+(5,2.5)[k//2]*t); Y=(21,18)[k//2]-26*t+27*t*t
        tear(cv,X,Y,sd if t<.6 else 0)

def love(cv,f):
    b=[1,.6,.2,1,.6,.2][f]; h=[25,28,30,25,28,30][f]; w=[38,34,32,38,34,32][f]
    for x,sp,r in ((6.5,0,4.4),(41,3,4.4),(8,3,3),(39.5,0,3)):
        t=((f+sp)%6)/6; cv.spr(HEART5 if t<.1 else HEART9 if r>4 and t>.3 else HEART7,min(max(x+S(f,x)*.8,6.5),41.5),26-20*t,sub={'b':'c'})
    j=Jelly(cv,w=w,h=h,lean=S(f)*2); sprout(j,a=S(f,.1)*14); blush(j,.78,.32,3,1.7)
    for q in (-1,1):
        x,y=j.P(q*.47,.62); heart(cv,R(x)+.5,R(y)+.5,4.9+2*b)
    x,y=j.P(0,.33); y=R(y)-1; mouth(cv,R(x),y,13,6,teeth=False,tongue=False)
    m=cap(R(x)+2,y+4,R(x)+2+S(f),y+5+2*(1-b),2.6); cv.obj(m,'q'); cv.put(m&ell(R(x)+1,y+5,1,2),'p')

def cry(cv,f):
    h=[26,27,29,27,26,27][f]; w=[36,35,34,35,36,35][f]; dx=[0,1,0,0,-1,0][f]
    p=ell(24,43,22,3.4); cv.obj(p,'2','4')
    j=Jelly(cv,cx=24+dx,base=43,w=w,h=h); sprout(j,a=S(f)*6,droop=1.0)
    cv.put(grow(p)&~p&(YY>43),'4'); cv.put(p&(YY>42.2),'2')
    rg=ell(24,43.4,12+3*(f%3),1.2+.7*(f%3)); cv.put(rg&~sh(rg,0,-1)&(YY>43)&p,'W')
    x0,y0=j.P(0,.46); mouth(cv,R(x0),R(y0),14,[9,11,12,11,9,10][f],'A',teeth=False)
    for q in (-1,1):
        x,y=j.P(q*.56,.66); x,y=R(x),R(y)
        for Y in range(y+1,44):
            for X in range(x-4,x+5):
                e=abs(X-x); cv.px(X,Y,'4' if e==4 else 'W' if (Y-2*f+e)%6<3 else '1')
        for X in range(x-5,x+6): cv.px(X,43,'W' if (X+f)%4<2 else '1')
        for X in range(x-4,x+5): cv.px(X,44,'1')
        for i in range(-5,6):                          # squeezed lids, sad slant
            Y=y-1+R(abs(i)*.28+ (q*i)*.28)
            for t in range(3): cv.px(x+i,Y+t-1,'K')
        t=((f+(q>0)*3)%6)/6                            # fountain drops
        tear(cv,24+q*(14+6*t),19-22*t+26*t*t,q if t<.6 else 0)

FL=['''
...b...
..bb...
..bgb..
.bggbb.
.bgggb.
bbgegbb
bgeeegb
.geeeg.''','''
....b..
..b.b..
..bbb..
.bbgbb.
.bgggb.
bbgeggb
bgeeegb
.geeeg.''','''
..b....
..bb.b.
..bbb..
.bgbb..
bbggbb.
bggeggb
bgeeegb
.geeeg.''']
def rage(cv,f):
    g=[0,1,2,3,2,1][f]; dx=[0,1,-1,1,-1,0][f]
    for q in (-1,1):                                     # steam jets
        for k in (0,3):
            t=((f+k)%6)/6; r=(2.2,3.2,4,4.3,3.6,2.4)[(f+k)%6]; X=min(45.6-r,42.5-t); Y=27-17.5*t
            cloud(cv,[(24+q*(X-24-r*.75),Y-r*.35,r*.66),(24+q*(X-24),Y,r)])
    j=Jelly(cv,cx=24+dx,w=30+g,h=26+g,tones='abcd')
    x,y=j.P(0,1); cv.spr(FL[f%3],x,y-2.5)
    for q in (-1,1):
        x,y=j.P(q*.5,.56); x,y=R(x),R(y); goggle(cv,x,y,4.5,4,(-q*1,1),1.6)
        for i in range(-6,6):                            # heavy angry lids
            Y=y-4+R(-q*i*.45)
            for t in range(3): cv.px(x+i,Y+t-1,'K')
    x,y=j.P(0,.27); x,y=R(x),R(y)
    m=(abs(XX-x)<9)&(abs(YY-y)<3.1)&~((abs(XX-x)>8)&(abs(YY-y)>2)); cv.obj(m,'W')
    cv.put(m&(abs(YY-y-.5)<.6),'K')
    for i in range(-6,7,3): cv.put(m&(abs(XX-x-i-.5)<.6),'K')

def wow(cv,f):
    e=[0,-.15,.85,1.1,1,.55][f]; h=[25,19,29,28,26,25][f]; w=[34,40,31,32,33,34][f]
    base=[46,46,44,45,46,46][f]
    j=Jelly(cv,base=base,w=w,h=h); sprout(j,a=[0,0,0,10,-8,0][f],droop=[0,.5,-.4,-.3,-.1,0][f],size=.9)
    mh=[7,5,14,17,16,11][f]; x,y=j.P(0,.5); mouth(cv,24,46-2-mh-(46-base),[11,15,15,17,16,13][f],mh,'O',teeth=False)
    for q in (-1,1):
        x,y=j.P(q*.5,.64); X,Y=x+q*6*max(0,e),y-9*max(0,e); r=4.6+1.9*max(0,e)
        if e>.2: 
            m=cap(x,y,X,Y,2.2); cv.obj(m,'p'); cv.put(m&sh(m,2,0)&~sh(m,3,1),'q')
        X=min(max(X,8.5),39.5); goggle(cv,R(X),R(Y),r,r*1.08,(0,0),1.6 if e>.2 else 3)

def huh(cv,f):
    a=[1,9,17,19,14,6][f]
    j=Jelly(cv,cx=23,w=33,h=[28,27,26,27,28,29][f],ang=-a,lean=-a*.12,foot=.75); sprout(j,a=[10,4,-10,-8,4,12][f])
    x,y=j.P(-.48,.62); goggle(cv,R(x),R(y),5.6,6.2,(1,-1),3)
    x,y=j.P(.42,.62); goggle(cv,R(x),R(y),3.6,3.6,(0,-1),1.6)
    x,y=j.P(.42,.62); cv.put((abs(XX-R(x))<5)&(abs(YY-R(y)+4)<1),'K')
    x,y=j.P(.0,.28); x,y=R(x),R(y)
    for i in range(-5,6):
        Y=y+R(1.3*math.sin(i*.95)-i*a*.017)
        cv.px(x+i,Y,'K'); cv.px(x+i,Y+1,'K')
    cv.spr(QUES,40,[14,11,9,8.4,10,13][f])

def zzz(cv,f):
    b=.5-.5*C(f)                                         # 0..1 breath
    j=Jelly(cv,cx=23,w=R(42-3*b),h=R(21+5*b)); sprout(j,a=S(f)*6,droop=.75)
    blush(j,.74,.3)
    for q in (-1,1):
        x,y=j.P(q*.5,.56); arc(cv,x,y,10,4,up=False,th=2)
    x,y=j.P(-.12,.3); x,y=R(x),R(y); mouth(cv,x,y,8,5,'O',teeth=False,tongue=False)
    cv.obj((abs(XX-x+3)<1.1)&(YY>y+3)&(YY<min(46,y+6+R(2*b))),'W','4')
    x,y=j.P(.1,.46); r=1.9+5.3*b; X,Y=x+r*.8,y+r*.35
    m=ell(X,Y,r,r); cv.put(grow(m)&~m,'K'); up={'K':'3','4':'2','3':'1','2':'1','p':'1','M':'2'}
    old=cv.a.copy()
    for a_,b_ in up.items(): cv.a[m&(old==IDX[a_])]=IDX[b_]
    cv.put(m&~sh(m,-1,-1),'3'); cv.put(m&~sh(m,1,1),'W')
    if r>3: cv.put(ell(X-r*.35,Y-r*.35,r*.28,r*.24),'W')
    for k in range(2):
        t=(f/6+k/2)%1; cv.spr(Z5 if t<.34 else Z7,32+9*t,21-15*t)

def rich(cv,f):
    h=[23,26,28,27,26,24][f]; w=[38,35,33,34,35,37][f]
    j=Jelly(cv,cx=22,w=w,h=h); sprout(j,a=S(f)*12,size=.85)
    for q in (-1,1):
        x,y=j.P(q*.47,.62); x,y=R(x),R(y); coin(cv,x,y,6)
        cv.put(ell(x,y,5,5)&(abs((XX-x)+(YY-y)-(-9+f*3.4))<1.3),'W')
    x,y=j.P(0,.34); x,y=R(x),R(y); mouth(cv,x,y,16,8); cv.put((abs(XX-x-3)<1)&(abs(YY-y-1)<1),'g')
    for X,n in ((6.5,3),(40.5,2)):
        for i in range(n):
            m=(abs(XX-X)<4.6)&(abs(YY-(44.5-i*3))<1.1); cv.obj(m,'g'); cv.put(m&(XX<X-2),'e'); cv.put(m&(XX>X+2),'h')
    hy=[30,27,29,30,30,31][f]; x,y=j.P(.85,.3); hand(cv,41.5,hy,3.3,ax=x,ay=y,ar=2)
    coin(cv,40,[20,12,7.5,7.5,12,20][f],5.5,[1,.5,.12,.5,1,.6][f])

def cool(cv,f):
    d=[-10,-4,1,0,0,0][f]; h=[28,29,23,26,28,29][f]; w=[34,33,38,35,34,33][f]
    j=Jelly(cv,w=w,h=h,lean=[-1,-1,0,1,2,1][f]); sprout(j,a=[0,8,-20,-6,0,4][f])
    if f<1:
        for q in (-1,1):
            x,y=j.P(q*.46,.5); x,y=R(x),R(y); goggle(cv,x,y,5,5,(1,1),3)
            lid=ell(x,y,6,6)&(YY<y); cv.put(lid,'2'); cv.put((abs(XX-x)<6)&(abs(YY-y-.5)<1),'K')
    x,y=j.P(.08,.27); x,y=R(x),R(y)
    for i,Y in enumerate((0,1,1,2,2,2,2,1,0,-1,-3)): cv.px(x-4+i,y+Y,'K'); cv.px(x-4+i,y+Y+1,'K')
    cv.px(x+7,y-4,'K'); cv.px(x+6,y-4,'K'); cv.px(x+5,y-4,'K')
    x,y=j.P(0,.62); x,y=R(x),R(y)+d
    cv.spr(GLASSES,x,y,line=None)
    if f>=2:
        o=(-4,-1,2,4)[f-2]
        for q in (-9,8):
            for i in range(5): cv.px(x+q+o-i+1,y-2+i,'t'); cv.px(x+q+o-i+2,y-2+i,'W'); cv.px(x+q+o-i+3,y-2+i,'W') if o<4 else None
    if f>=3: cv.spr(STAR if f==4 else '.W.\nWWW\n.W.',x+14,y-5)

def oops(cv,f):
    h=[25,25,26,27,26,25][f]; w=[36,36,35,34,35,36][f]
    j=Jelly(cv,cx=23,w=w,h=h,lean=-1); sprout(j,a=S(f)*6,droop=.35); blush(j,.72,.32,4.6,2.4)
    for q in (-1,1):
        x,y=j.P(q*.46,.6); goggle(cv,R(x),R(y),5,5.4,([-2,-2,-2,0,2,1][f],1),3)
    x,y=j.P(0,.25); x,y=R(x),R(y); g=(0,0,1,1,1,0)[f]
    m=ell(x,y,7.5+g*.6,2.7); cv.obj(m,'W'); cv.put(m&(abs(YY-y-.5)<.6),'K')
    for i in (-4,0,4): cv.put(m&(abs(XX-x-i-.5)<.6),'K')
    hx=[10,12,10,12,10,12][f]; hand(cv,hx,18+(hx<11),3.9,ax=5.5,ay=33,ar=1.9)
    drop(cv,38.5,[19,19.5,21,23,26,30][f],[2.6,3.6,4.3,4.3,4,3.3][f],(-.12,-1),2.2)

def dead(cv,f):
    j=Jelly(cv,cx=22.5,w=R(41+S(f)),h=14,foot=.7)
    for q in (-1,1):
        x,y=j.P(q*.5,.54); x,y=R(x),R(y)
        for i in range(-3,4):
            for t in (0,1): cv.px(x+i+t,y+i,'K'); cv.px(x+i+t,y-i,'K')
    x,y=j.P(0,.4); x,y=R(x),R(y); cv.put((abs(XX-x)<4)&(abs(YY-y)<1),'K')
    m=cap(x+1,y+1,x+2,y+3.4,2.1); cv.obj(m,'q'); cv.put(m&(abs(XX-x-.5)<.6)&(YY<y+4),'p')
    leaf(cv,38.5,43,16,6.6,2.3)
    gy=R(17+S(f)*2); gx=R(24+C(f)*2.5)
    m=np.zeros((N,N),bool)
    for i in range(0,26):                               # tail still stuck to the body
        t=i/25; X=gx+(23-gx)*t+math.sin(t*5+f/6*2*math.pi)*3*t*(1-t*.6); Y=gy+4+(31-gy-4)*t
        m|=ell(X,Y,6.5*(1-t)**1.1+1,1.4)
    m|=ell(gx,gy,8.3,8); m&=YY<32
    cv.obj(m,'W'); cv.put(m&~sh(m,-1,-1),'t'); cv.put(m&sh(m,-1,-1)&~sh(m,-3,-2),'s')
    for q in (-1,1):
        arc(cv,gx+q*3.5,gy-1,5,2,False,1); cv.put(ell(gx+q*5.5,gy+2.5,1.2,.8),'p')
        hand(cv,gx+q*10,gy+1+(q*S(f,.2)*3),2.4,'WWs')
    cv.put(ell(gx,gy+3,1.6,1.6),'M')
    hl=ell(gx,gy-11.5,6,2); cv.put(grow(hl)&~hl,'K'); cv.put(hl&~ell(gx,gy-11.5,4,.9),'g')

def gg(cv,f):
    k=[0,1,2,2,1,0][f]; h=[19,21,24,24,21,19][f]; w=[39,36,33,33,36,39][f]
    sk=[-.10,-.05,0,.10,.05,0][f]; sy=15-k*1.6
    for q in (-1,1): hand(cv,24+q*16,sy+9+q*16*sk,3.4,ax=24+q*14,ay=34,ar=2)
    j=Jelly(cv,w=w,h=h); blush(j,.76,.4)
    x,y=j.P(-.46,.62); arc(cv,x,y-1,8,3,True)
    x,y=j.P(.46,.62); eye(cv,R(x),R(y),6,8)
    x,y=j.P(0,.42); mouth(cv,R(x),R(y),13,7)
    m=np.zeros((N,N),bool)
    for X in range(6,42):
        o=sy+R(sk*(X-23.5)); m[max(0,R(o)-8):R(o)+8,X]=True
    m[:,6]&=sh(m,0,1)[:,6]&sh(m,0,-1)[:,6]; m[:,41]&=sh(m,0,1)[:,41]&sh(m,0,-1)[:,41]
    cv.obj(m,'u'); cv.put(m&~sh(m,1,1),'W'); cv.put(m&~sh(m,-1,-1),'v')
    sub={'K':'c'}
    cv.spr(G,16.5,sy,sub={'K':'c'},line=None,skew=sk); cv.spr(G,31.5,sy,sub={'K':'c'},line=None,skew=sk)
    for q in (-1,1):
        hand(cv,24+q*18,sy+5+R(q*17*sk),2.8)

def hi(cv,f):
    a=[-14,2,20,28,14,-2][f]; h=[27,28,27,26,27,28][f]
    j=Jelly(cv,cx=19,w=[32,31,32,33,32,31][f],h=h,lean=S(f)*-2,ang=-4); sprout(j,a=S(f,.1)*14); blush(j,.74,.40)
    for q in (-1,1):
        x,y=j.P(q*.48,.66); arc(cv,x,y-1,8,4,True,3)
    x,y=j.P(0,.5); mouth(cv,R(x),R(y),15,11)
    b=math.radians(a); sx,sy=34,34; L=13
    hx,hy=sx+math.sin(b)*L*.62,sy-math.cos(b)*L
    m=cap(sx-2,sy+1,hx,hy,2.6,3)|ell(hx,hy,4.8,4.6)
    for d,r,w in ((-78,6.2,1.7),(-26,7,2),(12,7.2,2),(50,6.4,1.9)):
        c=b+math.radians(d); m|=cap(hx,hy,hx+math.sin(c)*r,hy-math.cos(c)*r,w)
    cv.obj(m,'2'); cv.put(m&~sh(m,-1,-1),'3'); cv.put(ell(hx-1.2,hy-1,2.2,1.9),'1')

def plead(cv,f):
    o=[0,1,2,2,1,0][f]; j=Jelly(cv,w=39-2*o,h=30+o); sprout(j,a=S(f)*9,droop=[1,.9,.6,.6,.8,1][f]); blush(j,.84,.19,2.8,1.7)
    for q in (-1,1):
        x,y=24+q*8,31-o; m=ell(x,y,6.9,7+.5*o); cv.put(m,'K')
        i=m&sh(m,1,0)&sh(m,-1,0)&sh(m,0,1)&sh(m,0,-1); cv.put(i&(YY>y+1),'D'); cv.put(i&(YY>y+3),'4'); cv.put(i&(YY>y+5),'3')
        cv.put(ell(x-2,y-2,3.1,3.1),'W'); cv.put(ell(x+3,y+2+o*.5,1.5,1.5),'W')
        cv.put(ell(x-2+o*.5,y+4,1,1),'1')
        for k in range(-3,3):
            for t in (0,1): cv.px(R(x+q+k),R(y-11-o*.5+q*(k+.5)*.5)+t,'K')
        t=(f+(3 if q>0 else 0))%6                     # a tear wells up and rolls
        if t<4: tear(cv,x+q*4,min(41.5,y+7+t*1.5),line='4')
    arc(cv,24+(0,1,0,0,-1,0)[f],38.5-o,6,2,True)
    for q in (-1,1): hand(cv,24+q*2.9,42.5-o*.8,2.9)

def dance(cv,f):
    s=S(f); h=[26,23,26,28,23,26][f]
    j=Jelly(cv,cx=24,w=[32,35,32,31,35,32][f],h=h,lean=s*6,sway=C(f)*3.0)
    sprout(j,a=-s*26); blush(j,.72,.42)
    for q in (-1,1):
        x,y=j.P(q*.46,.64); arc(cv,x,y-1,8,3,True)
    x,y=j.P(0,.45); mouth(cv,R(x),R(y),9,7,'O',teeth=False)
    for q in (-1,1):
        x,y=j.P(q*.85,.45); k=q*s
        hand(cv,24+q*19,31-9*k,3.5,ax=x,ay=y,ar=1.9)
    cv.spr(NOTE1,7+S(f,.2),[14,12,9,7,8,11][f]); cv.spr(NOTE2,41,[7,8,10,13,11,8][f])

def run(cv,f):
    for n in (f%2+4,f%2+2,f%2):                         # dust puffs roll away and up behind
        X,Y,r=[(13,41.5,4.4),(10,40,4.7),(7.5,36.5,4.4),(6,33,3.7),(5,29.5,2.8),(4.5,26.5,1.7)][n]
        cloud(cv,[(X,Y,r)]+([(X+r*.8,Y+r*.35,r*.6)] if n>1 else []),('u','u','v'))
    cx,cy=27.5,40; ph=2*math.pi*f/6; an=np.arctan2((YY-cy)/4,(XX-cx)/10)
    ring=ell(cx,cy,12.6,5.4)&~ell(cx,cy,9.4,2.8)
    for k in (1,0):                                     # two legs whirl, each drags a white swoosh
        a=ph+math.pi*k; d=((a-an)/(2*math.pi))%1
        sw=ring&(d<.30)&(YY<46); cv.obj(sw,'W'); cv.put(sw&(d>.17),'1')
    for k in (1,0):
        a=ph+math.pi*k; X,Y=cx+math.cos(a)*9.5,cy+math.sin(a)*3.4; hx=cx+(-3 if k else 3)
        lg=cap(hx,36,X-.5,Y,1.7); cv.obj(lg,'3')
        fm=(ell(X+.8,Y+.6,3.7,2.1)|ell(X-1,Y-.6,2.2,2))&(YY<46); cv.obj(fm,'3'); cv.put(fm&~sh(fm,-1,-1),'4'); cv.put(ell(X,Y-.3,1.6,1),'1')
    j=Jelly(cv,cx=26,base=[37,36,37,38,37,36][f],w=29,h=[25,25,24,23,24,25][f],lean=3,foot=.55); sprout(j,a=58+S(f,0,2)*9,size=.85)
    for q in (-1,1):
        x,y=j.P(q*.38,.64); goggle(cv,R(x),R(y),5,5.6,(1,0),1.6)
    x,y=j.P(.02,.42); mouth(cv,R(x),R(y),14,8,'A',teeth=False)
    for q in (-1,1):
        x,y=j.P(q*.9,.35); k=q*S(f,0,2); hand(cv,26.5+q*16.3,17.5-k*3.5,3.3,ax=x,ay=y,ar=1.8)
    t=(f%6)/6; tear(cv,13-7*t,9-4*t+6*t*t,1)

ROWS=[lol,love,cry,rage,wow,huh,zzz,rich,cool,oops,dead,gg,hi,plead,dance,run]
def rgba(a):
    lut=np.array([[int(PAL[k][i:i+2],16) for i in (1,3,5)]+[255] for k in KEYS]+[[0,0,0,0]],np.uint8)
    return lut[a]
def main():
    sheet=np.full((N*len(ROWS),N*F),-1,int); bad=[]
    for r,fn in enumerate(ROWS):
        for f in range(F):
            cv=Cv(); fn(cv,f); a=cv.a
            edge=[n for n,e in zip('TBLR',(a[0],a[-1],a[:,0],a[:,-1])) if (e>=0).any()]
            if edge: bad.append(f'{fn.__name__}{f}:{"".join(edge)}')
            a[0]=a[-1]=-1; a[:,0]=a[:,-1]=-1
            sheet[r*N:r*N+N,f*N:f*N+N]=a
    im=Image.fromarray(rgba(sheet),'RGBA'); im.save(OUT)
    if len(sys.argv) > 2:
        bg=Image.new('RGBA',im.size,'#4f7a3a'); bg.paste('#22304a',(im.width//2,0,im.width,im.height)); bg.alpha_composite(im)
        bg.convert('RGB').resize((im.width*3,im.height*3),0).save(sys.argv[2])
    print('size',im.size,'colours',len(np.unique(sheet))-1,'edge hits:',bad or 'none')
if __name__=='__main__': main()
