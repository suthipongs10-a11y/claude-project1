"""Put the sample sheets into a COPY of game/ to look at them in the lane battle: hd_try.py <copy of game> <build dir>. Never run it on the real game/."""
import json,re,sys
H=sys.argv[1]; S=sys.argv[2]; import shutil
f=H+'/public/assets/sprites.json'; d=json.load(open(f))
for k,sc in (('k001',.46),('k150',.49),('k171',.48)):
    m=json.load(open(f'{S}/{k}.json')); e=d[f'knight_{k}_base']; e.update(cell=m['cell'],pivot=m['pivot'],res=2)
    e['anims']['walk']['stride']=round(4*{'k001':42,'k150':40,'k171':41}[k]*sc/2,1)
    shutil.copy(f'{S}/knight_{k}_base.webp',H+'/public/assets/sprites/')
json.dump(d,open(f,'w'))
p=H+'/src/scenes/BootScene.ts'; s=open(p).read(); s=s.replace("  pivot: [number, number];","  pivot: [number, number];\n  res?: number;",1); open(p,'w').write(s)
p=H+'/src/scenes/BattleScene.ts'; s=open(p).read()
if 'HDS' not in s:
    s=s.replace("      if (u.look) v.spr.setScale(u.look.scale);","      const HDS = SPRITES[u.sprite].res; if (HDS) v.spr.setScale(1 / HDS);\n      if (u.look) v.spr.setScale(u.look.scale);",1)
    s=s.replace(".setTint(0xff4a4a).setDepth(this.dy(v) - 1);",".setTint(0xff4a4a).setDepth(this.dy(v) - 1).setScale(v.spr.scaleX, v.spr.scaleY);",1)
    s=s.replace("0x9fd8ff).setDepth(u.y - 1);","0x9fd8ff).setDepth(u.y - 1).setScale(v.spr.scaleX, v.spr.scaleY);",1)
open(p,'w').write(s)
