"""PAM sheets from bake_hero -> palettised PNGs in assets/.  usage: pack_sprites.py <bake_dir> <assets_dir>"""
import shutil, sys
from PIL import Image
src, dst = sys.argv[1:3]
def pam(f):
    head, body = open(f, 'rb').read().split(b'ENDHDR\n', 1)
    k = dict(l.split(b' ', 1) for l in head.split(b'\n')[1:] if b' ' in l)
    return Image.frombytes('RGBA', (int(k[b'WIDTH']), int(k[b'HEIGHT'])), body)
for n in ('hero', 'slime'):
    im = pam(f'{src}/{n}.pam'); cols = im.getcolors(100000)
    print(n, im.size, len(cols), 'colours')
    if len(cols) <= 256:
        lut = {c: i for i, (_, c) in enumerate(cols)}
        p = Image.new('P', im.size); p.putdata([lut[c] for c in im.getdata()])
        p.putpalette([v for _, c in cols for v in c[:3]])
        p.save(f'{dst}/{n}.png', optimize=True, transparency=bytes(c[3] for _, c in cols))
    else: im.save(f'{dst}/{n}.png', optimize=True)
shutil.copy(f'{src}/hero.json', f'{dst}/hero.json')
