"""Redraws the flower cells of assets/foliage.png.   python3 tools/bake_flowers.py [preview.png]   (needs numpy, pillow, scipy)
Flowers are drawn at the characters' own pixel size (32 per metre): few, large blossoms with real petals, a heart and a dark
edge. Anything finer turns into sparkling dots once it is a few pixels wide on a phone."""
import math, os, random, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
PATH = os.path.join(os.path.dirname(__file__), '../assets/foliage.png'); N = 32
hexa = lambda s: [tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)) for c in s.split()]
STEM, LEAF, EDGE = hexa('3d6a26 5b8f33'), hexa('2f5a22 4b8030 78ad42'), (30, 48, 26)
# petals: shade, middle, light; then the heart: dark, light; then the outline
DAISY, PANSY = hexa('b9bfd6 e6e6ee fffdf4 c98222 ffd257 4c5674'), hexa('6a3bb0 9560dc c49bf5 d9921f ffe07a 371f63')
GOLD, TULIP = hexa('d98a1c f5bb34 ffe07a 6b3416 a35a22 6e4012'), hexa('a3202f d93c40 ff7d68 7d1424 ffb48c 4f1020')

class Cell:
    def __init__(s, seed): s.c = np.zeros((N, N, 3)); s.a = np.zeros((N, N), bool); s.r = random.Random(seed)
    def dot(s, x, y, col):
        x, y = int(math.floor(x)), int(math.floor(y))
        if 0 <= x < N and 0 <= y < N: s.c[y, x] = col; s.a[y, x] = True
    def stem(s, x0, y0, x1, y1):
        for i in range(60): t = i / 59; x = x0 + (x1 - x0) * t * t; y = y0 + (y1 - y0) * t; s.dot(x, y, STEM[1]); s.dot(x + 1, y, STEM[0])
    def leaf(s, x, y, a, L, w):
        for i in range(int(L * 3)):
            t = i / (L * 3); px, py = x + math.cos(a) * L * t, y - math.sin(a) * L * t + t * t * 3; h = w * math.sin(math.pi * min(1, t * .9 + .1))
            for k in np.arange(-h, h + .01, .5): s.dot(px - math.sin(a) * k, py - math.cos(a) * k, LEAF[2] if k > h * .3 else LEAF[1] if k > -h * .4 else LEAF[0])
    def bloom(s, cx, cy, R, n, pal, heart, turn=0., flat=.80, gap=.42, wide=1.):
        """a face of n petals seen a little from above"""
        lo, mid, hi, h0, h1, edge = pal; m = np.zeros((N, N), int)
        for y in range(N):
            for x in range(N):
                dx, dy = x + .5 - cx, (y + .5 - cy) / flat; d = math.hypot(dx, dy); q = (math.atan2(dx, -dy) + turn) / (2 * math.pi) * n; f = abs(q - round(q)) * 2
                rim = R * (1 - gap * f ** (2.2 * wide))
                if d < heart: m[y, x] = 5 if dy < heart * .1 and dx < heart * .3 else 4
                elif d < rim: m[y, x] = 1 if f > .80 and d < R * .85 else 3 if d > R * .52 and dy < R * .25 else 2
        s.stamp(m, [lo, mid, hi, h0, h1], edge)
    def tulip(s, cx, cy, k=1.):
        rows = ['.o.oo.o.', 'omoohomo', 'ommhhmmo', 'olmhhmmo', 'olmhhmmo', 'ollmmllo', '.ollllo.', '..oooo..']; m = np.zeros((N, N), int); x0, y0 = int(cx - 4), int(cy - 4)
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if 0 <= y0 + j < N and 0 <= x0 + i < N: m[y0 + j, x0 + i] = {'.': 0, 'o': 6, 'l': 1, 'm': 2, 'h': 3}[ch]
        s.stamp(m, list(TULIP[:5]) + [TULIP[5]], None)
    def stamp(s, m, cols, edge):
        if edge is not None:
            b = m > 0; g = b.copy(); g[1:] |= b[:-1]; g[:-1] |= b[1:]; g[:, 1:] |= b[:, :-1]; g[:, :-1] |= b[:, 1:]; o = g & ~b; s.c[o] = edge; s.a |= o
        for k, col in enumerate(cols): s.c[m == k + 1] = col
        s.a |= m > 0
    def done(s):
        b = s.a; g = b.copy(); g[1:] |= b[:-1]; g[:-1] |= b[1:]; g[:, 1:] |= b[:, :-1]; g[:, :-1] |= b[:, 1:]; o = g & ~b; s.c[o] = EDGE; s.a = g; return s

def plant(seed, heads, draw, leaves):
    c = Cell(seed)
    for x, y in heads: c.stem(16 + (x - 16) * .35, 31, x, y)
    for x, a, L, w in leaves: c.leaf(x, 30, math.radians(a), L, w)
    for x, y in sorted(heads, key=lambda p: p[1]): draw(c, x, y)
    return c.done()
R1 = [(13, 128, 11, 1.9), (19, 50, 11, 1.9), (15, 158, 9, 1.6), (17, 22, 9, 1.6)]; BLADES = [(14, 112, 17, 1.6), (18, 68, 16, 1.6), (12, 132, 12, 1.5), (20, 48, 12, 1.5)]
daisy = lambda c, x, y: c.bloom(x, y, 6.1, 8, DAISY, 2.1, c.r.random(), gap=.36)
pansy = lambda c, x, y: c.bloom(x, y, 6.0, 5, PANSY, 1.6, 0, gap=.52, wide=.9)
gold = lambda c, x, y: c.bloom(x, y, 6.0, 6, GOLD, 2.3, 0, gap=.46, wide=.9)
tulip = lambda c, x, y: c.tulip(x, y)
CELLS = {6: plant(1, [(9, 14), (22, 9), (19, 21)], daisy, R1), 13: plant(2, [(16, 11), (24, 19), (8, 20)], daisy, R1), 7: plant(3, [(8, 15), (17, 8), (24, 17), (15, 21)], pansy, R1), 14: plant(4, [(11, 10), (22, 13), (15, 21)], pansy, R1),
         8: plant(5, [(9, 12), (21, 8), (23, 20), (12, 22)], gold, R1), 15: plant(6, [(16, 9), (8, 18), (23, 18)], gold, R1), 11: plant(7, [(8, 13), (16, 7), (24, 14)], tulip, BLADES)}

im = np.array(Image.open(PATH).convert('RGBA'))
for i, c in CELLS.items():
    rgb = c.c.copy(); wt = c.a.astype(float)      # colour bled outwards, so smaller copies keep clean edges
    for g in (1, 2, 4, 8):
        w = gaussian_filter(c.a.astype(float), g); q = np.stack([gaussian_filter(c.c[..., k] * c.a, g) for k in range(3)], -1); e = (wt == 0) & (w > 1e-3); rgb[e] = q[e] / w[e][:, None]; wt[e] = 1
    big = np.concatenate([rgb, c.a[..., None] * 255.], -1).astype(np.uint8).repeat(2, 0).repeat(2, 1); im[i // 4 * 64:i // 4 * 64 + 64, i % 4 * 64:i % 4 * 64 + 64] = big
Image.fromarray(im).save(PATH, optimize=True)
if len(sys.argv) > 1:
    o = Image.new('RGBA', (N * 7, N), (74, 104, 30, 255))
    for k, c in enumerate(CELLS.values()): o.alpha_composite(Image.fromarray(np.concatenate([c.c, c.a[..., None] * 255.], -1).astype(np.uint8)), (k * N, 0))
    o.resize((N * 7 * 6, N * 6), Image.NEAREST).convert('RGB').save(sys.argv[1])
