"""The six things of the shop for diamonds that make hunting pay more for a while (src/tonic.js): a book for EXP and a clover for drops, each in three sizes.
usage: bake_tonics.py <out.png>     180 x 30: tomea tomeb tomec clovera cloverb cloverc; pack_icons.py --cash puts them into assets/wear/souls.png. (needs numpy, pillow)
Drawn six times as large and brought down to the tones of a short palette, with a dark line round everything, like all pictures of the bag."""
import math, sys
import numpy as np
from PIL import Image, ImageDraw
N, Q = 30, 6; hexa = lambda s: [tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)) for c in s.split()]
BOOK = {1: hexa('1c2a66 2f56b8 4f8cf0 9cc8ff'), 2: hexa('3a1a66 6a34b4 9c62ec d4b0ff'), 3: hexa('6a1230 b8243c f0525a ffb09c')}   # line, dark, middle, light
GOLD, PAGE, LEAF = hexa('6e3a10 c8861e ffd048 fff6c0'), hexa('6a5a70 c8bcb0 f6ecd4 ffffff'), hexa('0c3a28 1c8a48 48cc60 b8ff9c')
class Pic:
    def __init__(s): s.im = Image.new('RGBA', (N, N)); s.p = s.im.load()
    def poly(s, pts, ramp, tone):
        """a shape: tone(x, y) = which of the ramp a pixel takes; whatever it covers for more than half is painted"""
        m = Image.new('L', (N * Q, N * Q)); ImageDraw.Draw(m).polygon([(x * Q, y * Q) for x, y in pts], fill=255); a = np.asarray(m.resize((N, N), Image.BOX))
        for y in range(N):
            for x in range(N):
                if a[y, x] > 127: s.p[x, y] = ramp[max(0, min(3, tone(x + .5, y + .5)))] + (255,)
        return s
    def dot(s, x, y, c): s.p[x, y] = c + (255,)
    def line(s):
        """the dark line round it: the line colour of what stands beside it"""
        a = s.im.copy().load()
        for y in range(N):
            for x in range(N):
                if a[x, y][3]: continue
                near = [a[u, v] for u, v in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)) if 0 <= u < N and 0 <= v < N and a[u, v][3]]
                if near: r, g, b, _ = near[0]; k = .30; s.p[x, y] = (int(r * k + 14), int(g * k + 8), int(b * k + 26), 255)
        return s
def star(cx, cy, r, inner=.42, turn=-math.pi / 2, n=5): return [(cx + math.cos(turn + i * math.pi / n) * r * (inner if i & 1 else 1), cy + math.sin(turn + i * math.pi / n) * r * (inner if i & 1 else 1)) for i in range(n * 2)]
def sparks(p, size):
    for x, y, r in ((25, 4, 2), (4, 6, 1), (26, 24, 1))[:size]:
        for k in range(-r, r + 1): p.dot(x + k, y, GOLD[3 if abs(k) < r else 2]); p.dot(x, y + k, GOLD[3 if abs(k) < r else 2])
def tome(size):
    """a thick book that leans a little: cover, pages at the side and below, corners and a star of gold; the larger ones have a ribbon, and light round them"""
    p, c = Pic(), BOOK[size]; k = (.84, .94, 1.0)[size - 1]; at = lambda *q: [(15 + (x - 15) * k, 15.5 + (y - 15.5) * k) for x, y in q]
    p.poly(at((7, 6), (22, 3), (26, 5), (26, 23), (11, 27), (7, 24)), PAGE, lambda x, y: 2 if int(y * 1.0 + x * .25) % 2 else 1); p.poly(at((22, 3), (25.5, 5), (10.5, 8.5), (7, 6)), PAGE, lambda x, y: 3)
    p.poly(at((5, 7), (20, 3), (23, 4), (23, 21), (8, 25.5), (5, 23)), c, lambda x, y: 2 if x + y < 27 else 1); p.poly(at((5, 7), (8, 6.4), (8, 25.5), (5, 23)), c, lambda x, y: 1 if x > 6.2 else 0); p.poly(at((8, 6.6), (22.6, 3.2), (22.6, 4.6), (8, 8)), c, lambda x, y: 3)
    for q in (((18.6, 4), (23, 3.4), (23, 8)), ((23, 16.4), (23, 21.4), (18.4, 22.6)), ((8, 21), (12, 24.6), (8, 25.6)), ((8, 6.6), (12, 5.6), (8, 10.6))): p.poly(at(*q), GOLD, lambda x, y: 2 if x + y < 30 else 1)
    p.poly(star(15.4, 14.6, 6.0 * k), GOLD, lambda x, y: 3 if x + y < 28 else 2)
    if size > 1: p.poly(at((17, 21.5), (20, 20.6), (20, 29), (18.5, 27), (17, 29.4)), hexa('6a1230 c8283c ff6a5c ffc0a8') if size == 2 else GOLD, lambda x, y: 2 if x < 18.5 else 1)
    if size > 2: p.poly(star(15.4, 14.6, 2.4, 1, 0, 4), hexa('b01430 f03c50 ff8c80 ffffff'), lambda x, y: 3 if x + y < 29 else 2)
    p.line(); sparks(p, size); return p.im
def clover(size):
    """a clover of four hearts that shines: the larger, the more gold there is on it"""
    p = Pic(); R = (5.2, 5.9, 6.5)[size - 1]; cx, cy = 15, 13; ramp = LEAF
    p.poly([(15.2, 14), (17, 19), (20.6, 25), (18.4, 27), (15, 21), (13.8, 15)], LEAF, lambda x, y: 1 if x > 16 + (y - 16) * .4 else 2)
    for i in range(4):
        a = -math.pi / 4 + i * math.pi / 2; X = (math.cos(a), math.sin(a)); Y = (-X[1], X[0]); heart = []
        for t in range(24): u = t / 24 * math.tau; h = 16 * math.sin(u) ** 3 / 17; v = (13 * math.cos(u) - 5 * math.cos(2 * u) - 2 * math.cos(3 * u) - math.cos(4 * u)) / 17; heart.append((cx + X[0] * (v + 1.02) * R * .92 + Y[0] * h * R, cy + X[1] * (v + 1.02) * R * .92 + Y[1] * h * R))
        def tone(x, y, X=X, Y=Y):
            d = (x - cx) * X[0] + (y - cy) * X[1]; s = abs((x - cx) * Y[0] + (y - cy) * Y[1]); l = 2 if (x - cx) * -.6 + (y - cy) * -.8 > -R * .55 else 1
            return 3 if d < R * 1.05 and s < .75 else min(l, 1) if d < R * .5 else 3 if l == 2 and d > R * 1.45 and s > R * .3 and (x - cx) + (y - cy) < 2 else l
        p.poly(heart, ramp, tone)
    if size > 1: p.poly(star(cx, cy, 2.2 + size * .5, 1, 0, 4), GOLD, lambda x, y: 3 if x + y < 28 else 2)
    if size > 2: p.poly([(11.6, 19), (15.4, 20.6), (19.4, 18.6), (19, 23.4), (15.6, 21.8), (12, 24)], hexa('6a1230 c8283c ff6a5c ffc0a8'), lambda x, y: 2 if y < 21 else 1)
    p.line(); sparks(p, size); return p.im
if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    o = Image.new('RGBA', (N * 6, N))
    for i in range(6): o.paste((tome if i < 3 else clover)(i % 3 + 1), (i * N, 0))
    o.save(sys.argv[1]); print(sys.argv[1], o.size)
