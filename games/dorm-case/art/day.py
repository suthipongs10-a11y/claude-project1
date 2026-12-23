# ภาพกลางวันของฉากในร่ม: เปลี่ยนฟ้ากลางคืนนอกหน้าต่างเป็นเช้า แล้วปรับแสงในห้อง (ฉากกลางแจ้งเรนเดอร์กลางวันจริงใน u_*.py)
# python day.py [ฉาก...]  อ่านและเขียนใน $OUT: u_x.png -> u_x_d.png และ u_x_a.png -> u_x_d_a.png
import sys,os,re,glob
import numpy as np
from PIL import Image
from scipy import ndimage as nd
OUT=os.environ.get('OUT','.');HERE=os.path.dirname(os.path.abspath(__file__));W,H=640,384
# กรอบหน้าต่าง [x0,y0,x1,y1] · sky สีฟ้ากลางคืนในภาพ · gain ความสว่างห้อง · tree ใบไม้ในกรอบ · ell กรอบกลม
S={'u_room':dict(r=(258,46,386,180),sky=(20,34,65),mn=110),'u_club':dict(r=(36,44,100,184),sky=(15,28,57)),'u_tutor':dict(r=(502,52,592,138),sky=(38,86,160),tol=62,ell=1,black=95),
 'u_guard':dict(r=(434,38,640,184),sky=(11,23,49),tree=1,by=146),'u_office':dict(r=(2,34,162,180),sky=(12,22,42),tol=34,black=70,slat=1),'u_corr':dict(r=(290,154,358,220),sky=(46,46,70),black=50),
 'u_store':dict(),'u_exam':dict(),'u_lib':dict(gain=.55)}
def lin(a,b,t):return np.asarray(a,float)*(1-t)+np.asarray(b,float)*t
def day(im,s,ox=0,oy=0):
    A=np.asarray(im.convert('RGB')).astype(float);h,w=A.shape[:2];Y,X=np.mgrid[0:h,0:w];X=X+ox;Y=Y+oy;g=s.get('gain',1);M=np.zeros((h,w))
    if 'r' in s:
        x0,y0,x1,y1=s['r'];R=(X>=x0)&(X<x1)&(Y>=y0)&(Y<y1)
        if s.get('ell'):R&=((X-(x0+x1)/2)/((x1-x0)/2))**2+((Y-(y0+y1)/2)/((y1-y0)/2))**2<1
        t=np.clip((Y-y0)/(y1-y0),0,1)[...,None];SKY=lin((122,178,226),(226,236,236),t);BLD=lin((150,172,192),(178,192,200),t)
        sky=R&(np.abs(A-np.array(s['sky'])).max(2)<s.get('tol',13))&(A[...,2]>A[...,0]+8);blk=R&(A.sum(2)<s.get('black',36))&~sky
        if s.get('mn'):
            lab,n=nd.label(sky|blk);k=np.asarray(nd.sum(np.ones_like(M),lab,range(n+1)))[lab]>=s['mn'];sky&=k;blk&=k
        L=A.mean(2);lab,n=nd.label(R&(L>105)&~sky);near=nd.binary_dilation(blk|sky,iterations=1);B=np.zeros_like(R)
        for i,sl in enumerate(nd.find_objects(lab),1):
            c=lab[sl]==i;a=c.sum();hh,ww=c.shape
            if a<=260 and hh<=24 and ww<=20 and sl[0].start+oy>=s.get('by',0):
                ring=nd.binary_dilation(lab==i,iterations=2)&~nd.binary_dilation(lab==i,iterations=1)
                if near[ring].mean()>.5:B|=nd.binary_dilation(lab==i,iterations=1)&R
        star=B&nd.binary_dilation(sky,iterations=3)&~nd.binary_dilation(blk,iterations=2);A=np.where(sky[...,None]|star[...,None],SKY,A);A=np.where(blk[...,None],BLD,A);A=np.where((B&~star)[...,None],BLD*.8,A);M=(sky|blk|B).astype(float)
        # เศษขอบเล็ก ๆ รอบดาวและไฟหน้าต่างเดิม: เติมด้วยสีที่ใกล้ที่สุด
        lab,n=nd.label(R&(M==0));sz=nd.sum(np.ones_like(M),lab,range(n+1));bad=(lab>0)&(np.asarray(sz)[lab]<=46)
        if bad.any():ix=nd.distance_transform_edt(M==0,return_distances=False,return_indices=True);A=np.where(bad[...,None],A[ix[0],ix[1]],A);M=np.where(bad,1.,M)
        if s.get('tree'):
            T=R&~sky&~blk&~B&(A[...,0]>A[...,2]+14)&(A[...,0]<170)&(Y<136)&(X>488)&(X<602);A=np.where(T[...,None],np.clip(np.stack([A[...,0]*.75+20,A[...,1]*1.35+38,A[...,2]*.9+18],2),0,255),A)
        if s.get('slat'):
            T=R&(M==0);A=np.where(T[...,None],np.clip(A*1.25+34,0,255),A)
    G=(M>0)[...,None];a=A/255;l=a.mean(2,keepdims=True);room=np.clip(a,0,1)**(1-.2*g);room=room*(1+.05*g)+.035*g;room=lin(room,room*np.array([.97,1.01,1.09])+.0,.6*g);bl=nd.gaussian_filter(M,(26,34))[...,None] if M.any() else 0
    if ox or oy:bl=bl*0+(s['_bl'][oy:oy+h,ox:ox+w,None] if '_bl' in s else 0)
    elif M.any():s['_bl']=bl[...,0]
    room=1-(1-np.clip(room,0,1))*(1-np.asarray([.62,.7,.78])*bl*.55);o=np.where(G,a,room);return Image.fromarray((np.clip(o,0,1)*255).astype('uint8'))
def save(im,f):im.quantize(200,Image.MEDIANCUT,dither=Image.Dither.NONE).save(f,optimize=True)
if __name__=='__main__':
    for k in(sys.argv[1:] or S):
        s=dict(S[k]);save(day(Image.open(f'{OUT}/{k}.png'),s),f'{OUT}/{k}_d.png');f=f'{OUT}/{k}_a.png'
        m=re.search(r"run\('%s',build,\((\d+),(\d+),(\d+),(\d+)\),(\d+)"%k,open(f'{HERE}/{k}.py',encoding='utf8').read())
        if os.path.exists(f) and m:
            x,y,w,h,n=map(int,m.groups());st=Image.open(f).convert('RGB');o=Image.new('RGB',(w*n,h));base=Image.open(f'{OUT}/{k}.png').convert('RGB')
            for i in range(n):
                fr=base.copy();fr.paste(st.crop((i*w,0,i*w+w,h)),(x,y));o.paste(day(fr,dict(S[k])).crop((x,y,x+w,y+h)),(i*w,0))
            save(o,f'{OUT}/{k}_d_a.png')
        print(k)
