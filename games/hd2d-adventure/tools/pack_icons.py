"""One strip of 30 x 30 pictures for the bag, in the order of ITEMS in src/wares.js: what bake_wear draws (hats, masks, weapons and the
first materials, 61), behind it what bake_goods.py draws (food, lures and gear for companions, 40), and behind that what bake_eggs.py
draws (4 lures, 14 eggs, 2 lamps, 20).
usage: pack_icons.py <strip of 61.png> [goods.png] [icons.png]      makes the whole strip
       pack_icons.py --append [icons.png]                           keeps the first 101 pictures as they are and puts the last 20 behind them, or
                                                                    in place of older ones (needs numpy, pillow)
In the sheets of the hero magenta stands for the light of the element and is coloured while playing; a picture in the bag is not, so it gets its colour here."""
import sys, os
from PIL import Image
from bake_eggs import strip
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'wear'); WEAR, GOODS, EGGS = 61, 40, 20; OLD = WEAR + GOODS
def whole(a, b):
    """the first 101, from what the two older bakers drew"""
    assert a.size == (WEAR * 30, 30) and b.size == (GOODS * 30, 30), (a.size, b.size)
    LIGHT = {24: (255, 214, 120), 31: (240, 228, 200), 32: (176, 255, 200), 33: (196, 236, 255), 34: (255, 204, 104), 35: (255, 240, 140)}
    s = Image.new('RGBA', (OLD * 30, 30)); s.paste(a, (0, 0)); s.paste(b, (WEAR * 30, 0)); px = s.load()
    for i, c in LIGHT.items():
        for x in range(i * 30, i * 30 + 30):
            for y in range(30):
                r, g, b_, al = px[x, y]
                if al and r == b_ and r > g and g in (0, 96, 192): k = r / 255 * (0.82 if g == 0 and r == 255 else 1); w = 0.5 if g == 192 else 0; px[x, y] = tuple(round((v * (1 - w) + 255 * w) * k * (0.62 if r < 255 else 1)) for v in c) + (al,)
    return s
arg = sys.argv[1:]; image = lambda f: Image.open(f).convert('RGBA')
if not arg: sys.exit(__doc__)
if arg[0] == '--append': out = arg[1] if len(arg) > 1 else os.path.join(W, 'icons.png'); old = image(out); assert old.width in (OLD * 30, (OLD + EGGS) * 30) and old.height == 30, old.size
else: out = arg[2] if len(arg) > 2 else os.path.join(W, 'icons.png'); old = whole(image(arg[0]), image(arg[1] if len(arg) > 1 else os.path.join(W, 'goods.png')))
new = Image.fromarray(strip()); assert new.size == (EGGS * 30, 30), new.size
s = Image.new('RGBA', ((OLD + EGGS) * 30, 30)); s.paste(old.crop((0, 0, OLD * 30, 30)), (0, 0)); s.paste(new, (OLD * 30, 0)); s.save(out, optimize=True); print(out, s.size)
