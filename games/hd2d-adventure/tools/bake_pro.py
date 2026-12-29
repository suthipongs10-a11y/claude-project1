"""The four things of the professional traveller for the bag: hat, knuckles, tunic and shoes. No new drawings, only the pictures of the ordinary ones in other colours,
the same as in src/pro.js (they are read from there).
usage: bake_pro.py [dir of assets/wear]     puts them at the very end of souls.png, or in place of those that are there already (needs pillow)"""
import os, re, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); W = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'assets', 'wear'); BEFORE = 180
src = open(os.path.join(HERE, '..', 'src', 'pro.js'), encoding='utf8').read(); rgb = lambda s: tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))
RAMP = {k: [([rgb(c) for c in a.split()], [rgb(c) for c in b.split()]) for a, b in re.findall(r"\['([0-9a-f ]+)', '([0-9a-f ]+)'\]", v)] for k, v in re.findall(r"^  (\w+): \[(.*)\]", src, re.M)}
line = lambda c, f: (int(c[0] * f) + 10, int(c[1] * f) + 6, int(c[2] * f) + 16)
def paint(im, kind):
    m = {}
    for a, b in RAMP[kind]:
        m.update(zip(a, b))
        for f in (.5, .8): m[line(a[-1], f)] = line(b[-1], f)
    im = im.convert('RGBA'); p = im.load()
    for y in range(im.height):
        for x in range(im.width):
            q = p[x, y]
            if q[3] and q[:3] in m: p[x, y] = m[q[:3]] + (q[3],)
    return im
# the two pictures that are not in the colours of the sheets
RAMP['tunic'] = [([rgb(c) for c in a.split()], [rgb(c) for c in b.split()]) for a, b in (('e4d2a3 beb49d a49676 857978 74655d 524256 483748', 'c9fff0 7fe3d2 56cabd 35a09f 2f9ea2 1d4f66 1f6f80'), ('d59459 9f6b40 71492c 52312c', 'ffe07a f2b63c c07c22 744312'))]
RAMP['boots'] = [([rgb(c) for c in a.split()], [rgb(c) for c in b.split()]) for a, b in (('e39f5e aa7344 79502f 57352e 402628 563927 7c5539', 'ff9a78 d9574a a83a3c 7c2834 5c1c2a 6e2430 a04a40'), ('ffffde fee4ac b7a47c 816e62', 'fff6c4 ffe07a f2b63c c07c22'))]
if __name__ == '__main__':
    icons, souls = (Image.open(os.path.join(W, n)).convert('RGBA') for n in ('icons.png', 'souls.png')); at = lambda s, i: s.crop((i * 30, 0, i * 30 + 30, 30))
    # straw 0 and knuckle 16 of icons.png, tunic 89 and trailboots 117 of souls.png: icon() in src/wares.js
    four = [paint(at(icons, 0), 'hat'), paint(at(icons, 16), 'arm'), paint(at(souls, 89), 'tunic'), paint(at(souls, 117), 'boots')]
    o = Image.new('RGBA', ((BEFORE + 4) * 30, 30)); o.paste(souls.crop((0, 0, BEFORE * 30, 30)), (0, 0))
    for i, q in enumerate(four): o.paste(q, ((BEFORE + i) * 30, 0))
    o.save(os.path.join(W, 'souls.png'), optimize=True); print(o.size)
