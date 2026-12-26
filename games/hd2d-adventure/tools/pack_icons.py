"""One strip of 30 x 30 pictures for the bag, in the order of ICONS in src/wares.js: what bake_wear draws (hats, masks, weapons and the
first materials, 61), behind it what bake_goods.py draws (food, lures and gear for companions, 40), behind that what bake_eggs.py draws
(4 lures, 14 eggs, 2 lamps, 20), and last what the four far lands leave behind (LATE in src/wares.js, 16: bake_wear <dir> late).
usage: pack_icons.py <strip of 61.png> [goods.png] [icons.png]      makes the whole strip, the last 16 are taken from the strip that is there
       pack_icons.py --append [icons.png]                           keeps the first 101 pictures and the last 16 as they are and puts the 20
                                                                    of bake_eggs.py between them, or in place of older ones (needs numpy, pillow)
       pack_icons.py --late <late.pam> [icons.png]                  keeps the first 121 as they are and puts the 16 of the far lands behind them
In the sheets of the hero magenta stands for the light of the element and is coloured while playing; a picture in the bag is not, so it gets its colour here."""
import sys, os
from PIL import Image
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'wear'); WEAR, GOODS, EGGS, LATE = 61, 40, 20, 16; OLD = WEAR + GOODS; ALL = OLD + EGGS
def lit(s, light):
    """gives the light in some pictures of a strip its colour"""
    px = s.load()
    for i, c in light.items():
        for x in range(i * 30, i * 30 + 30):
            for y in range(30):
                r, g, b_, al = px[x, y]
                if al and r == b_ and r > g and g in (0, 96, 192): k = r / 255 * (0.82 if g == 0 and r == 255 else 1); w = 0.5 if g == 192 else 0; px[x, y] = tuple(round((v * (1 - w) + 255 * w) * k * (0.62 if r < 255 else 1)) for v in c) + (al,)
    return s
def whole(a, b):
    """the first 101, from what the two older bakers drew"""
    assert a.size == (WEAR * 30, 30) and b.size == (GOODS * 30, 30), (a.size, b.size)
    LIGHT = {24: (255, 214, 120), 31: (240, 228, 200), 32: (176, 255, 200), 33: (196, 236, 255), 34: (255, 204, 104), 35: (255, 240, 140)}
    s = Image.new('RGBA', (OLD * 30, 30)); s.paste(a, (0, 0)); s.paste(b, (WEAR * 30, 0)); return lit(s, LIGHT)
def far(f):
    """the 16 of the far lands from a .pam or .png: the thread of the web and the strings of the two bows are light"""
    if f.endswith('.pam'): head, body = open(f, 'rb').read().split(b'ENDHDR\n', 1); k = dict(l.split(b' ', 1) for l in head.split(b'\n')[1:] if b' ' in l); s = Image.frombytes('RGBA', (int(k[b'WIDTH']), int(k[b'HEIGHT'])), body)
    else: s = Image.open(f).convert('RGBA')
    assert s.size == (LATE * 30, 30), s.size; return lit(s, {2: (238, 132, 228), 4: (125, 240, 176), 5: (205, 232, 74)})
arg = sys.argv[1:]; image = lambda f: Image.open(f).convert('RGBA')
if not arg: sys.exit(__doc__)
icons = lambda i: arg[i] if len(arg) > i else os.path.join(W, 'icons.png')
if arg[0] == '--late': out = icons(2); old = image(out); assert old.width in (ALL * 30, (ALL + LATE) * 30) and old.height == 30, old.size; last = far(arg[1]); new = old.crop((OLD * 30, 0, ALL * 30, 30))
else:
    from bake_eggs import strip
    out = icons(1 if arg[0] == '--append' else 2); was = image(out) if os.path.exists(out) else None; last = was.crop((ALL * 30, 0, (ALL + LATE) * 30, 30)) if was and was.width == (ALL + LATE) * 30 else None   # the far lands stay as they are
    if arg[0] == '--append': old = was; assert old and old.width in (OLD * 30, ALL * 30, (ALL + LATE) * 30) and old.height == 30, out
    else: old = whole(image(arg[0]), image(arg[1] if len(arg) > 1 else os.path.join(W, 'goods.png')))
    new = Image.fromarray(strip()); assert new.size == (EGGS * 30, 30), new.size
s = Image.new('RGBA', ((ALL + (LATE if last else 0)) * 30, 30)); s.paste(old.crop((0, 0, OLD * 30, 30)), (0, 0)); s.paste(new, (OLD * 30, 0))
if last: s.paste(last, (ALL * 30, 0))
s.save(out, optimize=True); print(out, s.size)
