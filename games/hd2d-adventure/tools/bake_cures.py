"""What came with the balance of life and SP: the strong bottle of SP, the three bottles that heal, nectar, a drop of dew and the moon fruit (`cure` in src/wares.js).
usage: bake_cures.py --more [souls.png]   the four bottles that came later (`cure: 2`): the steps between those three and one above them; at the end of the strip, behind the ticket of bake_borer.py
       bake_cures.py [souls.png]     puts them at the very end of assets/wear/souls.png, or in place of those that are there already (needs numpy, pillow)
Drawn like tools/bake_brew.py."""
import math, os, sys
from PIL import Image
sys.argv, ARG = sys.argv[:1], sys.argv[1:]
from bake_tonics import Pic, hexa
BEFORE = 210; HERE = os.path.dirname(os.path.abspath(__file__)); MORE = ARG[:1] == ['--more']; ARG = ARG[MORE:]; OUT = ARG[0] if ARG else os.path.join(HERE, '..', 'assets', 'wear', 'souls.png')
GLASS, CORK, GOLD = hexa('6a94a8 a4ccd8 d2eef4 ffffff'), hexa('7a4c28 a8703c d29c60 f2cc92'), hexa('6e3a10 c8861e ffd048 fff6c0')
LEAF, AMBER, RED, STAR = hexa('14502e 2a9a48 62d45c c8f89a'), hexa('7a3c08 d07a14 ffb32e ffe89a'), hexa('7a1226 cc2440 ff5a64 ffc0b4'), hexa('3a1a96 6a3cf0 9a86ff e0d8ff')
DEW, MOON, HONEY = hexa('1a5a96 3c9ae0 8ad8ff f0ffff'), hexa('5a5aa0 a0a8e0 dfe6ff ffffff'), hexa('8a4a08 dc8a14 ffc83c fff2b0')
round_ = lambda cx, cy, rx, ry=None, n=28: [(cx + math.cos(i / n * math.tau) * rx, cy + math.sin(i / n * math.tau) * (ry or rx)) for i in range(n)]
def ball(p, x, y, r, ramp): p.poly(round_(x, y, r), ramp, lambda u, v: 3 if (u - x) + (v - y) < -r * .95 else 2 if (u - x) + (v - y) < r * .25 else 1 if (u - x) + (v - y) < r * 1.05 else 0)
def leaf(p, x, y, k=1, ramp=LEAF): p.poly([(x, y), (x + 2 * k, y - 3.4), (x + 6 * k, y - 4.4), (x + 6.6 * k, y - 1.6), (x + 3.6 * k, y + .6)], ramp, lambda u, v: 3 if v < y - 3 else 2 if v < y - 1.2 else 1)
def shine(p, x, y): p.dot(x, y, GLASS[3]); p.dot(x, y + 1, GLASS[3]); p.dot(x + 1, y - 2, GLASS[3])
def squat(ramp, sprig, cross=None):
    """a low round jar for what heals: another outline than the bottles of SP"""
    p = Pic(); sprig(p); p.poly([(9.6, 8), (20.4, 8), (20.4, 12), (9.6, 12)], GLASS, lambda x, y: 3 if x < 12 else 1 if x > 18 else 2)
    body = [(8, 12), (22, 12), (25.4, 16), (25.4, 24), (22, 28), (8, 28), (4.6, 24), (4.6, 16)]; p.poly(body, GLASS, lambda x, y: 3 if x < 7.4 else 0 if x > 23.6 else 2)
    p.poly([(8, 15), (22, 15), (23.6, 17), (23.6, 23.4), (21.4, 26.4), (8.6, 26.4), (6.4, 23.4), (6.4, 17)], ramp, lambda x, y: 3 if y < 16.2 else 2 if x + y < 34 else 1 if x + y < 43 else 0)
    p.poly([(9, 5.6), (21, 5.6), (21.6, 9), (8.4, 9)], CORK, lambda x, y: 3 if y < 6.6 else 2 if x < 16 else 1)
    p.poly([(14, 18), (16, 18), (16, 20), (18, 20), (18, 22), (16, 22), (16, 24), (14, 24), (14, 22), (12, 22), (12, 20), (14, 20)], cross or hexa('ffffff ffffff ffffff ffffff'), lambda x, y: 3); shine(p, 7, 18); return p.line()
def tall():
    p = Pic(); p.poly([(12.6, 5), (17.4, 5), (17.4, 11), (25, 24.6), (22.6, 28.4), (7.4, 28.4), (5, 24.6), (12.6, 11)], GLASS, lambda x, y: 3 if x < 12.6 else 0 if x > 20 and y > 14 else 2)
    p.poly([(11.4, 15.6), (18.6, 15.6), (23, 24.4), (21.6, 26.8), (8.4, 26.8), (7, 24.4)], STAR, lambda x, y: 3 if y < 16.8 else 2 if x + y < 36 else 1 if x + y < 43 else 0)
    p.poly([(15, 18.4), (16.2, 21), (19, 21.4), (16.8, 23.2), (17.4, 26), (15, 24.6), (12.6, 26), (13.2, 23.2), (11, 21.4), (13.8, 21)], GOLD, lambda x, y: 3 if y < 21 else 2)
    p.poly([(11.8, 1.8), (18.2, 1.8), (17.6, 6), (12.4, 6)], CORK, lambda x, y: 3 if y < 2.8 else 2 if x < 15.4 else 1); p.poly([(11.6, 8.4), (18.4, 8.4), (18.4, 10.6), (11.6, 10.6)], GOLD, lambda x, y: 3 if y < 9.2 else 2 if x < 16 else 1); shine(p, 9, 21); return p.line()
def nectar():
    p = Pic(); P2 = hexa('8a1a5a d04a8e ff8cc0 ffd8ec')
    for a in range(6): t = a * math.tau / 6; ball(p, 15 + math.cos(t) * 7, 11.4 + math.sin(t) * 6, 4.6, P2)
    ball(p, 15, 11.2, 4.4, HONEY); p.poly([(13.4, 14), (16.8, 14), (19, 22), (15, 28.6), (11.2, 22)], HONEY, lambda x, y: 3 if x < 14 and y < 24 else 2 if x < 16 else 1); p.dot(13, 21, HONEY[3]); return p.line()
def drop():
    p = Pic(); p.poly([(15, 1.6), (19.2, 9), (23.4, 15.4), (24, 20), (21.6, 25), (17.6, 27.8), (12.4, 27.8), (8.4, 25), (6, 20), (6.6, 15.4), (10.8, 9)], DEW, lambda x, y: 3 if (x - 12) ** 2 + (y - 14) ** 2 < 11 else 2 if x + y < 33 else 1 if x + y < 42 else 0)
    p.poly([(15, 14.4), (16.2, 18.2), (20, 19.4), (16.2, 20.6), (15, 24.4), (13.8, 20.6), (10, 19.4), (13.8, 18.2)], GOLD, lambda x, y: 3); return p.line()
def moon():
    p = Pic(); p.poly([(14, 2), (16, 2), (16.8, 8), (14, 8)], hexa('5a3a20 8a5a30 b98350 e2b880'), lambda x, y: 2 if x < 15 else 1); leaf(p, 16.4, 7.4); ball(p, 15, 17.8, 10, MOON)
    p.poly([(16.6, 10.6), (20.4, 13), (21.8, 17.6), (20.4, 22.4), (16.6, 25), (18.6, 21), (19, 17.8), (18.6, 14.4)], GOLD, lambda x, y: 3 if y < 14 else 2 if y < 21 else 1)
    for x, y in ((11, 15), (13, 21), (9, 19)): p.dot(x, y, MOON[1])
    return p.line()
def bloom(p):
    for a in range(5): t = -math.pi / 2 + (a - 2) * .62; ball(p, 15 + math.cos(t) * 5.6, 7 + math.sin(t) * 4.2, 2.6, RED)
def root(p): p.poly([(14, 6), (9, 3.6), (7.4, .8), (11, 1.8), (14.4, 3.6), (15.4, .6), (17, 3.8), (21, 1.4), (22, 3), (17.6, 6)], AMBER, lambda x, y: 3 if x < 12 else 2 if x < 17 else 1)
def fruit(p): ball(p, 15, 4.6, 4.2, ORANGE); leaf(p, 16, 3.4, .8)
def lotus(p):
    for x, h, k in ((8.6, 4.4, 2), (21.4, 4.4, 2), (11.6, 2.2, 2.4), (18.4, 2.2, 2.4), (15, .8, 2.8)): p.poly([(x, h), (x + k, h + 3.4), (x + k * .5, 7.6), (x - k * .5, 7.6), (x - k, h + 3.4)], PINK, lambda u, v, x=x: 3 if u < x - .4 else 2 if u < x + 1 else 1)
def lily(p):
    for a in range(6): t = a * math.tau / 6 + .3; ball(p, 15 + math.cos(t) * 4.2, 4.6 + math.sin(t) * 2.4, 2.3, WHITE)
    ball(p, 15, 4.6, 1.8, GOLD)
def orchid(p):
    for x, y, r in ((10.4, 4.8, 2.8), (19.6, 4.8, 2.8), (15, 2.8, 2.8)): ball(p, x, y, r, VIOLET)
    ball(p, 15, 5.6, 1.9, GOLD)
if MORE:
    ORANGE, PINK, WHITE, VIOLET = hexa('7a2c04 e0620c ff8c2a ffd09a'), hexa('8a2a5c d8589a ff92c4 ffdcec'), hexa('8a8c9c ccd0dc f4f6fc ffffff'), hexa('3e0e5c 8a2cc0 c060f0 ecc4ff'); AT = 291
    old = Image.open(OUT).convert('RGBA'); assert old.width >= AT * 30, old.size; L = [squat(ORANGE, fruit), squat(PINK, lotus), squat(WHITE, lily, hexa('e0485c') * 4), squat(VIOLET, orchid)]; o = Image.new('RGBA', ((AT + len(L)) * 30, 30)); o.paste(old.crop((0, 0, AT * 30, 30)), (0, 0))
    for i, q in enumerate(L): o.paste(q.im, ((AT + i) * 30, 0))
    o.save(OUT, optimize=True); print(o.size); sys.exit()
seven = [tall(), squat(LEAF, lambda p: (leaf(p, 15, 6), leaf(p, 15, 6, -1))), squat(AMBER, root), squat(RED, bloom), nectar(), drop(), moon()]; old = Image.open(OUT).convert('RGBA'); assert old.width >= BEFORE * 30, old.size
o = Image.new('RGBA', ((BEFORE + len(seven)) * 30, 30)); o.paste(old.crop((0, 0, BEFORE * 30, 30)), (0, 0))
for i, q in enumerate(seven): o.paste(q.im, ((BEFORE + i) * 30, 0))
o.save(OUT, optimize=True); print(o.size)
