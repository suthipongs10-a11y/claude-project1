"""PAM sheets from bake_hero -> palettised PNGs in assets/.  usage: pack_sprites.py <bake_dir> <assets_dir>   (needs numpy, pillow)"""
import shutil, sys
import numpy as np
from PIL import Image
src, dst = sys.argv[1:3]
def pam(f):
    head, body = open(f, 'rb').read().split(b'ENDHDR\n', 1)
    k = dict(l.split(b' ', 1) for l in head.split(b'\n')[1:] if b' ' in l)
    return np.frombuffer(body, np.uint8).reshape(int(k[b'HEIGHT']), int(k[b'WIDTH']), 4)
for n in ('hero', 'shade', 'golem', 'slime'):
    a = pam(f'{src}/{n}.pam'); cols, idx = np.unique(a.reshape(-1, 4).copy().view(np.uint32), return_inverse=True)
    print(n, a.shape[1::-1], len(cols), 'colours'); assert len(cols) <= 256
    pal = cols.view(np.uint8).reshape(-1, 4); p = Image.fromarray(idx.reshape(a.shape[:2]).astype(np.uint8), 'P')
    p.putpalette(pal[:, :3].tobytes()); p.save(f'{dst}/{n}.png', optimize=True, transparency=pal[:, 3].tobytes())
shutil.copy(f'{src}/hero.json', f'{dst}/sprites.json')
