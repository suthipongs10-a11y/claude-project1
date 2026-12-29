"""What SP is made of and the bottles it comes in (BREWS in src/food.js): wild grapes, the blue herb, an empty bottle, the small and the large bottle of SP.
usage: bake_brew.py [souls.png]     puts them at the very end of assets/wear/souls.png, or in place of those that are there already (needs numpy, pillow)
Drawn like tools/bake_tonics.py: six times as large, brought down to a short palette, with a dark line round everything."""
import math, os, sys
from PIL import Image
sys.argv, ARG = sys.argv[:1], sys.argv[1:]
from bake_tonics import Pic, hexa
BEFORE = 205; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = ARG[0] if ARG else os.path.join(HERE, '..', 'assets', 'wear', 'souls.png')
GRAPE, LEAF, WOOD = hexa('4a1a6e 7a30b0 b060e0 f0c4ff'), hexa('14502e 2a8a42 5cc85a c0f58c'), hexa('5a3a20 8a5a30 b98350 e2b880')
BLUE, GLASS, CORK = hexa('1a3a96 2f6ae0 58a8ff c8f0ff'), hexa('6a94a8 a4ccd8 d2eef4 ffffff'), hexa('7a4c28 a8703c d29c60 f2cc92')
SP, GOLD = hexa('1c2fa0 2c5cf0 46a0ff b4e6ff'), hexa('6e3a10 c8861e ffd048 fff6c0')
round_ = lambda cx, cy, rx, ry=None, n=28: [(cx + math.cos(i / n * math.tau) * rx, cy + math.sin(i / n * math.tau) * (ry or rx)) for i in range(n)]
def ball(p, x, y, r, ramp): p.poly(round_(x, y, r), ramp, lambda u, v: 3 if (u - x) + (v - y) < -r * .95 else 2 if (u - x) + (v - y) < r * .25 else 1 if (u - x) + (v - y) < r * 1.05 else 0)
def grape():
    p = Pic(); p.poly([(14, 2), (16, 2), (16.6, 9), (14, 9)], WOOD, lambda x, y: 2 if x < 15 else 1); p.poly([(15.5, 7.5), (18, 3.5), (23, 3), (26, 5.5), (24.5, 9), (20, 10.5)], LEAF, lambda x, y: 3 if y < 5 else 2 if x + y < 29 else 1)
    for x, y in ((8.5, 11.5), (21, 12.5), (14.8, 10.8), (11, 16.8), (18, 17), (14.6, 22)): ball(p, x, y, 4, GRAPE)
    ball(p, 14.8, 14.6, 3.4, GRAPE); return p.line()
def azure():
    p = Pic(); p.poly([(14, 28), (16.4, 28), (15.8, 9), (14.4, 9)], LEAF, lambda x, y: 2 if x < 15 else 1)
    for q in (((15, 24), (9, 23.5), (4, 18.5), (4.5, 16), (10.5, 17.5)), ((15.4, 21), (21.5, 20.5), (26, 15.5), (25.5, 13), (19.5, 14.5))): p.poly(q, LEAF, lambda x, y, m=(q[1][1] + q[4][1]) / 2: 3 if y < m - 1.6 else 2 if y < m + .8 else 1)
    for a in range(5): t = -math.pi / 2 + a * math.tau / 5; ball(p, 15 + math.cos(t) * 4.6, 8.6 + math.sin(t) * 4.6, 3.3, BLUE)
    ball(p, 15, 8.8, 2.1, GOLD); return p.line()
def bottle(fill, big):
    p = Pic(); w, top, r = (9.2, 9, 9.4) if big else (7.6, 11, 7.8); cy = 19.4 if big else 20.2; body = round_(15, cy, w, r if big else 7.4)
    p.poly([(12.4, 4.5 if big else 6.5), (17.6, 4.5 if big else 6.5), (17.6, 14), (12.4, 14)], GLASS, lambda x, y: 3 if x < 14 else 1 if x > 16 else 2); p.poly(body, GLASS, lambda x, y: 3 if x < 15 - w * .55 else 0 if x > 15 + w * .72 else 1 if x > 15 + w * .35 else 2)
    if fill:
        lv = cy - (4.2 if big else 2.6); inner = [(x, max(y, lv)) for x, y in round_(15, cy, w - 1.5, (r if big else 7.4) - 1.5)]; p.poly(inner, SP, lambda x, y: 3 if y < lv + 1.1 else 2 if (x - 15) + (y - cy) < -1 else 1 if (x - 15) + (y - cy) < 7 else 0)
        for x, y in ((12, int(cy) + 2), (17, int(cy) + 4), (15, int(cy) - 1)): p.dot(x, y, SP[3])
    p.dot(int(15 - w * .62), int(cy) - 2, GLASS[3]); p.dot(int(15 - w * .62), int(cy) - 1, GLASS[3]); p.dot(int(15 - w * .5), int(cy) - 4, GLASS[3])
    y0 = 1.6 if big else 3.4; p.poly([(12, y0), (18, y0), (17.4, y0 + 4), (12.6, y0 + 4)], CORK, lambda x, y: 3 if y < y0 + 1 else 2 if x < 15.4 else 1)
    if big: p.poly([(11.4, 8.2), (18.6, 8.2), (18.6, 10.6), (11.4, 10.6)], GOLD, lambda x, y: 3 if y < 9 else 2 if x < 16 else 1)
    return p.line()
five = [grape(), azure(), bottle(False, False), bottle(True, False), bottle(True, True)]; old = Image.open(OUT).convert('RGBA'); assert old.width >= BEFORE * 30, old.size
o = Image.new('RGBA', ((BEFORE + 5) * 30, 30)); o.paste(old.crop((0, 0, BEFORE * 30, 30)), (0, 0))
for i, q in enumerate(five): o.paste(q.im, ((BEFORE + i) * 30, 0))
o.save(OUT, optimize=True); print(o.size)
