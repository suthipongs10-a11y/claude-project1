# audio: music edit + trailer hits (synth) + the game's own sound effects under the gameplay shots
import subprocess,json,base64,os,sys,numpy as np
os.chdir('/tmp/claude-0/s/541197090187/scratchpad/t2'); SR=44100; BAR=1.6; B=lambda n:.06+n*BAR; DUR=B(61)+8.6; N=int(DUR*SR)
M='/home/user/claude-project1/fateknight/game/public/assets/music/'
def dec(f,ch=2): x=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',f,'-ac',str(ch),'-ar',str(SR),'-f','f32le','-']),np.float32); return x.reshape(-1,ch).astype(np.float64)
ti,bo=dec(M+'title.mp3'),dec(M+'boss.mp3'); mus=np.zeros((N,2)); fx=np.zeros((N,2)); ga=np.zeros((N,2))
def put(dst,x,t,g=1.,pan=0.):
    i=int(t*SR); 
    if x.ndim==1: x=np.stack([x,x],1)
    if i<0: x=x[-i:]; i=0
    x=x[:max(0,N-i)]; dst[i:i+len(x)]+=x*g*np.array([1-max(0,pan),1+min(0,pan)])
def seg(src,s,e,at,fi=.006,fo=.02,g=1.):
    x=src[int(s*SR):int(e*SR)].copy(); a,b=max(1,int(fi*SR)),max(1,int(fo*SR)); x[:a]*=np.linspace(0,1,a)[:,None]; x[-b:]*=np.linspace(1,0,b)[:,None]; put(mus,x,at,g)
# title: intro .. bar 34 ; boss from 8.06 at bar 34 -> bar 45 ; title from 127.66 at bar 45
OV=.03
seg(ti,0,B(34)+OV,0,.3,.05); seg(bo,B(5)-OV,B(16)+OV,B(34)-OV,.03,.05); seg(ti,B(79.75)-OV if False else 127.66-OV,min(len(ti)/SR,127.66+(DUR-B(45))),B(45)-OV,.03,.05)
# half-beat breath before the two drops
for d,l in((8,.36),(37,.36)):
    i=int((B(d)-l)*SR); j=int((B(d)-.004)*SR); r=int(.05*SR); e=np.zeros(j-i); e[:r]=np.linspace(1,0,r); mus[i:j]*=e[:,None]*.96+.04
rng=np.random.default_rng(7); T=lambda s:np.arange(int(s*SR))/SR
def lp(x,fc):
    X=np.fft.rfft(x,axis=0); f=np.fft.rfftfreq(len(x),1/SR); h=1/np.sqrt(1+(f/fc)**6); return np.fft.irfft(X*(h if x.ndim==1 else h[:,None]),len(x),axis=0)
def hp(x,fc): return x-lp(x,fc)
def rev(x,s=2.4,g=.35,fc=3500):
    x=np.asarray(x)
    t=T(s); ir=np.stack([lp(rng.standard_normal(len(t))*np.exp(-t*4.2/s*1.5),fc) for _ in(0,1)],1); ir/=np.sqrt((ir**2).sum(0)); n=len(x)+len(ir); y=np.stack([np.fft.irfft(np.fft.rfft(x if x.ndim==1 else x[:,c],n)*np.fft.rfft(ir[:,c],n),n) for c in(0,1)],1); y[:len(x)]*=1; o=y*g; o[:len(x)]+=(x[:,None] if x.ndim==1 else x); return o
def boom(f0=95,f1=34,s=1.8,cl=.5): t=T(s); ph=2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t*16))/SR; x=np.sin(ph)*np.exp(-t*2.6)+.35*np.sin(2*ph)*np.exp(-t*6); n=lp(rng.standard_normal(len(t)),2600)*np.exp(-t*34)*3; return np.tanh((x+cl*n)*1.5)*.8
def braam(s=2.4,f=36.7):
    t=T(s); o=np.zeros((len(t),2))
    for c in(0,1):
        for m,a in((1,1),(2,.9),(3,.45),(4,.5),(6,.22),(8,.16)):
            for d in(-.006,0,.005): o[:,c]+=a*((t*f*m*(1+d*(1 if c else -1))+rng.random())%1*2-1)
    e=np.minimum(1,t/.05)*np.exp(-t*1.25); o=lp(o,850)*e[:,None]; return np.tanh(o*.5)*.75
def whoosh(s=.9,up=True):
    t=T(s); n=rng.standard_normal((len(t),2)); y=np.zeros_like(n)
    for k,(a,b) in enumerate(((300,900),(900,2400),(2400,7000))):
        c=(k+.5)/3; p=t/s; y+=(lp(n,b)-lp(n,a))*(np.exp(-((p-c if up else 1-p-c)/.33)**2))[:,None]
    e=(t/s)**2.2 if up else np.exp(-t*5/s); return y*e[:,None]*1.2
def riser(s): t=T(s); p=t/s; n=whoosh(s)*1.1; f=110*2**(p*2.2); ph=2*np.pi*np.cumsum(f)/SR; o=sum(np.sign(np.sin(ph*m))*.1 for m in(1,1.006,1.5)); return n+(lp(o,2600)*p**2*.8)[:,None]
BOOM,BIG,BR=rev(boom(),2.6,.3,1800),rev(boom(110,30,2.6,.8),3.4,.4,2400),rev(braam(),2.6,.3,2400); WH=whoosh(.5); WL=whoosh(.9)
P=lambda x,b,g=1.:put(fx,x,B(b),g); U=lambda x,b,g=1.:put(fx,x,B(b)-len(x)/SR,g)
P(BOOM,0,.34);P(BR,0,.26);P(BOOM,2,.36);P(BR,2,.24);P(BOOM,4,.36);P(BR,4,.24)
for i in range(4):P(BOOM,6+i/4,.34)
for i in range(6):P(BOOM,7+i/8,.28)
U(riser(2.4),7.75,.42); P(BIG,8,1.);P(BR,8,.6)
for i in range(8):U(WH,10+i/2,.22);P(BOOM,10+i/2,.3)
for b in(14,15.5,17.5,19,21,25,26.5,29.5,31,46.9999):U(WL,b,.3);P(BOOM,b,.38)
U(riser(1.6),14,.2);U(riser(1.6),19,.25);P(BIG,28.5,.55)
P(BIG,34,.7);P(BR,34,.6);P(BOOM,35,.6);P(BR,35,.45);P(BOOM,36,.65);P(BR,36,.5);U(riser(2.6),36.77,.5);P(BIG,37,1.);P(BR,37,.65)
for b in range(39,45):U(WH,b,.25);P(BOOM,b,.4)
P(BIG,45,.8);P(BR,45,.4)
for b in(47,48.5,50,51,51.75,52.5,54,55.5,56.5,58):U(WL,b,.28);P(BOOM,b,.36)
for i in range(1,8):P(BOOM,58+i/4,.24)
for i in range(8):P(BOOM,60+i/8,.24)
U(riser(3.2),61,.42);P(BIG,61,1.1);P(BR,61,.55);U(WH,61.7,.2);P(BOOM,62.4,.3)
# game sfx, by shot
TL=json.load(open('tl.json'))  # [bar0,bar1,clip,s0,speed]
S='/home/user/claude-project1/fateknight/game/public/assets/sfx/'
C={}
for b0,b1,n,s0,sp in TL:
    p=f'cap/{n}.sfx.json'
    if not os.path.exists(p): continue
    if n not in C:
        d=json.load(open(p)); C[n]=(d['sfx'],{k:(sr,np.frombuffer(base64.b64decode(v),np.int16)/32768.) for k,sr,v in d['bufs']})
    ev,bufs=C[n]; ev=[e for e in ev if len(bufs[e['b']][1])!=bufs[e['b']][0]]; last={}; t0=ev and 0; d=(b1-b0)*BAR; bus=np.zeros((int((d+.5)*SR),2)); cnt=0
    off=min([e['t'] for e in ev]+[0])
    for e in ev:
        t=(e['t']/1000-s0)/sp+(e.get('d') or 0)
        if t<-.02 or t>d-.08 or t-last.get(e['b'],-9)<.07: continue
        last[e['b']]=t; sr,x=bufs[e['b']]; r=(e.get('r') or 1)*sr/SR; y=np.interp(np.arange(0,len(x)-1,r),np.arange(len(x)),x); k=max(0,int(t*SR)); y=y[:len(bus)-k]; bus[k:k+len(y)]+=y[:,None]*.5; cnt+=1
    m=np.abs(bus).max(); 
    if m>0: bus*=min(1.6,.62/m)
    f=int(.3*SR); q=int(d*SR); bus[q:q+f]*=np.linspace(1,0,len(bus[q:q+f]))[:,None]; bus[q+f:]=0; put(ga,bus,B(b0))
# forge anvil + summon light from the game's files
an=dec(S+'clash3.mp3'); put(ga,rev(an.mean(1),1.8,.5,6000),B(28)+.8,.9)
for f,b,v in(('magic1',15.5,.5),('heal3',16.55,.5),('heal5',17.0,.45),('magic2',17.55,.6),('lightning2',18.05,.55),('fire2',18.1,.4)):
    x=dec(S+f+'.mp3'); put(ga,rev(x/np.abs(x).max()*.6,2,.4,6000),B(b),v)
def env(x,w=.05): k=int(w*SR); c=np.cumsum(np.abs(x).max(1)); c=np.concatenate([np.zeros(k),c]); return (c[k:]-c[:-k])/k
rms=lambda x:np.sqrt((x**2).mean()); mg=.19/rms(mus[int(B(8)*SR):int(B(34)*SR)]); mus*=mg
e=env(fx); duck=1-.42*np.clip(e/.35,0,1); mix=mus*duck[:,None]+fx*.62+ga*.5
f=int(2.2*SR); mix[-f:]*=(np.linspace(1,0,f)**1.3)[:,None]; mix=hp(mix,24); mix=np.tanh(mix*1.15)*.93
mix/=max(1,np.abs(mix).max()/.95); print('rms music',rms(mus),'fx',rms(fx*.62),'game',rms(ga*.5),'peak',np.abs(mix).max(),DUR)
raw=mix.astype(np.float32).tobytes(); base=['ffmpeg','-y','-hide_banner','-f','f32le','-ar',str(SR),'-ac','2','-i','-']
def ff(af,out): return subprocess.run(base+['-af',af]+out,input=raw,capture_output=True).stderr.decode()
import re
L=lambda r:float(re.findall(r'I:\s+(-?[\d.]+) LUFS',r)[-1])
l=L(ff('ebur128',['-f','null','-'])); g=-13.2-l; f=f'volume={g:.2f}dB,alimiter=limit=0.84:attack=3:release=60:level=0'
ff(f,['-ar','48000','mix.wav']); print('lufs',l,'->',L(ff(f+',ebur128',['-f','null','-'])))
