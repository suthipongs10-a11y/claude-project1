D=106.2667;n=8
for tag,w,h in(('h',1920,1080),('v',1080,1920)):
    F=int(D*60+.5)
    for i in range(n):
        a,b=F*i//n,F*(i+1)//n; print(f'seg/{tag}{i}.mp4 {w} {h} {a/60:.6f} {b/60:.6f} 60')
