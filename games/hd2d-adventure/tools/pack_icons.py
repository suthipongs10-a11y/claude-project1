"""One strip of 30 x 30 pictures for the bag, in the order of ITEMS in src/wares.js: what bake_wear draws (hats, masks, weapons and the
first materials, 61) and behind it what bake_goods.py draws (food, lures and gear for companions, 40).
usage: pack_icons.py <strip of 61.png> [goods.png] [icons.png]   (needs pillow)
In the sheets of the hero magenta stands for the light of the element and is coloured while playing; a picture in the bag is not, so it gets its colour here."""
import sys, os
from PIL import Image
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'wear')
a = Image.open(sys.argv[1]).convert('RGBA'); b = Image.open(sys.argv[2] if len(sys.argv) > 2 else os.path.join(W, 'goods.png')).convert('RGBA'); out = sys.argv[3] if len(sys.argv) > 3 else os.path.join(W, 'icons.png')
assert a.size == (61 * 30, 30) and b.size == (40 * 30, 30), (a.size, b.size)
LIGHT = {24: (255, 214, 120), 31: (240, 228, 200), 32: (176, 255, 200), 33: (196, 236, 255), 34: (255, 204, 104), 35: (255, 240, 140)}
s = Image.new('RGBA', (101 * 30, 30)); s.paste(a, (0, 0)); s.paste(b, (61 * 30, 0)); px = s.load()
for i, c in LIGHT.items():
    for x in range(i * 30, i * 30 + 30):
        for y in range(30):
            r, g, b_, al = px[x, y]
            if al and r == b_ and r > g and g in (0, 96, 192): k = r / 255 * (0.82 if g == 0 and r == 255 else 1); w = 0.5 if g == 192 else 0; px[x, y] = tuple(round((v * (1 - w) + 255 * w) * k * (0.62 if r < 255 else 1)) for v in c) + (al,)
s.save(out, optimize=True); print(out, s.size)
