import sys,glob
from PIL import Image
out,cw,n=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);fs=sorted(sum([glob.glob(a) for a in sys.argv[4:]],[]));ch=None
ims=[Image.open(f).convert('RGB') for f in fs];ch=int(cw*ims[0].height/ims[0].width);o=Image.new('RGB',(n*cw,-(-len(ims)//n)*ch))
for k,i in enumerate(ims):o.paste(i.resize((cw,ch),3),(k%n*cw,k//n*ch))
o.save(out,quality=88);print([f.split('/')[-1][:-4] for f in fs])
