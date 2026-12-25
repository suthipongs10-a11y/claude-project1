"""Draws assets/wear/goods.png (40 icons of 30 x 30 in a row: food, dishes, lures and what a companion wears) and
assets/petgear.png with petgear.json (what a companion wears on its head, seen from 8 sides, and the charms that float beside it).
    python3 tools/bake_goods.py [preview folder]      (needs numpy, pillow)
Light comes from the upper left. Every shape has 4 or 5 tones and a dark line of its own colour round it."""
import json, math, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); sin, cos, TAU = math.sin, math.cos, math.tau
LIT = np.array((-.56, -.64, .53)); LIT = LIT / np.linalg.norm(LIT)
STEP = {1: (), 2: (.62,), 3: (.52, .80), 4: (.42, .66, .88), 5: (.34, .55, .76, .92)}      # light at which the next tone begins, by number of tones
hexa = lambda s: np.array([[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in s.split()], np.uint8)
def grow(m): o = m.copy(); o[1:] |= m[:-1]; o[:-1] |= m[1:]; o[:, 1:] |= m[:, :-1]; o[:, :-1] |= m[:, 1:]; return o
def bend(pts, n=6):
    """a smooth line through the points"""
    p = [pts[0], *pts, pts[-1]]; o = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for i in range(n): t = i / n; o.append(tuple(.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in range(len(b))))
    return o + [tuple(pts[-1])]
def loop(pts, n=6):
    """the same, closed"""
    k = len(pts); return bend([pts[-1], *pts, pts[0], pts[1 % k]], n)[n:-n - 1]
def spin(pts, a, cx=0, cy=0, k=1): c, s = cos(a) * k, sin(a) * k; return [(cx + x * c - y * s, cy + x * s + y * c) for x, y in pts]

# ---- colours: line, dark ... light
RED = '4a0d24 9c1c3a d8364a f8746a ffc4b0'
GOLD, CREAM = '4a2418 a8641c e0a030 ffd45c fff6c0', '54403c a8927c d8c8a4 f6ecd0 ffffff'
WOOD, BROWN = '351a18 6c3c26 9c6036 c88c50 ecc080', '32161a 66301e 96502c c47a42 eab078'
GREEN, LEAF = '14342e 2a6c40 46a04a 86d05c d4f490', '1c3420 3c6a2a 6a9e34 a6cc4c e4f49a'
SKY, ICE, SNOW = '1b2f58 34609a 5a9cd0 98d4f0 e6fcff', '1e4068 3c80b4 72bce0 b4e8fa ffffff', '3e4a72 8a9cc4 bccfe8 e4f0fc ffffff'
IRON, COAL = '1e2030 444a60 6c7690 a0acc0 e0e8f0', '14101c 2c2636 463e52 6c6478 9a94a4'
TEAL, VIOLET, STRAW = '0c3440 187080 2ab0a8 72e4c8 dcfff0', '241640 4c2e80 7c54b8 b08ae4 e6d0ff', '4a2e1c 9a6e30 cca24c f0d480 fff6c8'

def both(*q):
    """several shapes as one: no line between them"""
    m, l = q[0]; m = m.copy(); l = l.copy()
    for a, b in q[1:]: l = np.where(a & ~m, b, np.where(a, np.maximum(l, b), l)); m |= a
    return m, l

class Pic:
    def __init__(s, w=30, h=30): s.w, s.h = w, h; s.y, s.x = np.mgrid[0:h, 0:w] + .5; s.c = np.zeros((h, w, 3), np.uint8); s.a = np.zeros((h, w), bool)
    # ---- shapes: a mask and the light on it, 0..1
    def lit(s, nx, ny, nz): return .5 + .5 * (nx * LIT[0] + ny * LIT[1] + nz * LIT[2])
    def ball(s, cx, cy, rx, ry=None, a=0):
        c, q = cos(a), sin(a); dx, dy = s.x - cx, s.y - cy; u, v = (dx * c + dy * q) / rx, (dy * c - dx * q) / (ry or rx); d = u * u + v * v
        return d < 1, s.lit(u * c - v * q, u * q + v * c, np.sqrt(np.clip(1 - d, 0, 1)))
    def tube(s, pts, r, shut=False):
        """a round bar along a line; r = one thickness or one per point"""
        pts = list(pts) + ([pts[0]] if shut else []); r = [r] * len(pts) if np.isscalar(r) else np.interp(np.linspace(0, 1, len(pts)), np.linspace(0, 1, len(r)), r); best = np.full((s.h, s.w), 9e9); l = np.zeros((s.h, s.w))
        for (ax, ay), (bx, by), ra, rb in zip(pts, pts[1:], r, r[1:]):
            ex, ey = bx - ax, by - ay; q = np.clip(((s.x - ax) * ex + (s.y - ay) * ey) / (ex * ex + ey * ey + 1e-6), 0, 1); w = ra + (rb - ra) * q + 1e-6; u, v = (s.x - ax - ex * q) / w, (s.y - ay - ey * q) / w; d = np.hypot(u, v)
            n = d < best; best = np.where(n, d, best); l = np.where(n, s.lit(u, v, np.sqrt(np.clip(1 - d * d, 0, 1))), l)
        return best < 1, l
    def poly(s, pts, r=0):
        """a flat face, or with r > 0 one whose edges are rounded over r pixels"""
        m = np.zeros((s.h, s.w), bool); nx = np.zeros((s.h, s.w)); ny, sw, near = nx.copy(), nx.copy(), nx + 9e9
        for (ax, ay), (bx, by) in zip(pts, list(pts[1:]) + [pts[0]]):
            m ^= ((ay > s.y) != (by > s.y)) & (s.x < (bx - ax) * (s.y - ay) / (by - ay + 1e-9) + ax); ex, ey = bx - ax, by - ay
            if r: q = np.clip(((s.x - ax) * ex + (s.y - ay) * ey) / (ex * ex + ey * ey + 1e-6), 0, 1); u, v = ax + ex * q - s.x, ay + ey * q - s.y; d = np.hypot(u, v) + 1e-3; w = math.hypot(ex, ey) / d ** 4; nx += u / d * w; ny += v / d * w; sw += w; near = np.minimum(near, d)
        if not r: return m, np.full(m.shape, .75)
        k = np.clip(1 - near / r, 0, 1) / np.maximum(np.hypot(nx, ny), 1e-9); nx, ny = nx * k, ny * k; return m, s.lit(nx, ny, np.sqrt(np.clip(1 - nx * nx - ny * ny, 0, 1)))
    # ---- paint
    def lay(s, shape, r, line=True, more=0, only=None):
        """shape = (mask, light); a whole number instead of light = one tone. line: the dark edge, also over what lies behind; more = brighter; only = stays inside this mask"""
        m, l = shape; r = hexa(r); k = len(r) - 1; m = m if only is None else m & only
        if isinstance(l, (int, np.integer)): t = np.full(m.shape, l)
        elif l.dtype.kind == 'i': t = l
        else: t = 1 + sum(((l + more > q).astype(int) for q in STEP[k]), np.zeros(m.shape, int))
        t = np.where(m, np.clip(t, 1, k), 0)
        for _ in range(2):       # no pixel stands alone in its tone
            p = np.pad(t, 1); n = np.stack([p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]]); lone = m & ~(n == t).any(0); n = np.where(n == 0, t, n); t = np.where(lone, np.sort(n, 0)[1], t)
        if line:
            o = grow(m) & ~m & (np.ones_like(m) if only is None else only); low = np.zeros_like(m); low[1:] |= m[:-1]; low[:, 1:] |= m[:, :-1]; s.c[o] = np.where((low & ~np.roll(m, -1, 0))[..., None], r[0] * .72, r[0])[o].astype(np.uint8); s.a |= o
        s.c[m] = r[t][m]; s.a |= m; return m
    def dots(s, c, pts):
        """pixels by hand: 'x,y x,y'; x,y-X = a row"""
        for p in pts.split(): x, y = p.split(','); a, b = (x.split('-') * 2)[:2]; s.c[int(y), int(a):int(b) + 1] = hexa(c)[0]; s.a[int(y), int(a):int(b) + 1] = True
        return s
    def stamp(s, x, y, rows, /, **c):
        for j, r in enumerate(rows.split('/')):
            for i, ch in enumerate(r):
                if ch in c and 0 <= y + j < s.h and 0 <= x + i < s.w: s.c[y + j, x + i] = hexa(c[ch])[0]; s.a[y + j, x + i] = True
        return s
    def out(s): return np.dstack([s.c * s.a[..., None], s.a * np.uint8(255)])
    # ---- things used more than once
    def oval(s, cx, cy, rx, ry): return ((s.x - cx) / rx) ** 2 + ((s.y - cy) / ry) ** 2 < 1
    def plate(s, cx, cy, rx, ry, r, deep=2, rim=1.9):
        s.lay((s.oval(cx, cy + deep, rx, ry), 1), r); s.lay((s.oval(cx, cy, rx, ry), np.where((s.x - cx) / rx + (s.y - cy) / ry * 1.3 < -.1, len(r.split()) - 1, len(r.split()) - 2)), r, False)
        s.lay((s.oval(cx, cy + .3, rx - rim, ry - rim * .62), np.where((s.x - cx) / rx + (s.y - cy) / ry * 1.3 < -.35, 2, 3)), r, False)
    def bowl(s, cx, top, rx, ry, deep, r, fill, foot=.42, band=None):
        """seen from a little above; band = a painted ring on its outside"""
        s.lay((s.oval(cx, top + deep, rx * foot, 1.8), 1), r); v = np.clip((s.y - top) / deep, 0, 1); hw = rx * np.sqrt(1 - v ** 2.6 * .82); u = (s.x - cx) / hw
        s.lay(((np.abs(u) < 1) & (s.y > top) & (s.y < top + deep) | s.oval(cx, top, rx, ry), s.lit(u * .95, v * .75, np.sqrt(np.clip(1 - u * u, 0, 1)) * .7)), r); n = len(r.split()) - 1
        if band: s.lay(((np.abs(u) < 1) & (np.abs(s.y - top - deep * .42 - ry * .55 * np.sqrt(np.clip(1 - u * u, 0, 1))) < 1.1), 1), '000000 ' + band, False)
        s.lay((s.oval(cx, top, rx, ry), np.where(s.x - cx < rx * .3, n, n - 1)), r, False); q = s.oval(cx, top + .2, rx - 1.7, ry - 1.1); s.lay((q, np.where((s.y - top) / ry - (s.x - cx) / rx * .3 < -.42, 1, 2)), fill, False)
    def leaf(s, x, y, X, Y, w, r, line=True):
        """from its stalk to its tip"""
        n = math.hypot(X - x, Y - y); ex, ey = (X - x) / n, (Y - y) / n; dx, dy = s.x - x, s.y - y; v = (dx * ex + dy * ey) / n; u = dx * -ey + dy * ex; hw = w * np.clip(np.sin(np.clip(v, 0, 1) ** .8 * math.pi), 0, 1) ** .8; k = 1 if -ey * LIT[0] + ex * LIT[1] > 0 else -1
        return s.lay(((np.abs(u) < hw) & (v > 0) & (v < 1), np.where(np.abs(u) < .5, 4, np.where(u * k > 0, 3, 2))), r, line)

# ---- what the kitchen needs
def spark(p, x, y, c='ffffff', d='ffe890', big=False): p.stamp(x - 1 - big, y - 1 - big, '..d../..d../ddcdd/..d../..d..' if big else '.d./dcd/.d.', c=c, d=d)
def meat(p):
    p.lay(both(p.tube([(16, 14.6), (24.4, 6)], 1.8), p.ball(23, 3.8, 2.5), p.ball(26.2, 7, 2.5)), CREAM)
    q = loop([(2.6, 17), (4.6, 11.4), (10, 8.6), (16, 9.4), (20.4, 12), (22.6, 17), (20.4, 22.4), (14, 25), (7, 23.8), (3.4, 21)]); s = [(x, y + 2.6) for x, y in q]
    p.lay(p.poly(s), '4a0d24 8c1a30 b02c3c'); p.lay((p.poly(s)[0] & (p.x < 11), 2), '4a0d24 8c1a30 b02c3c', False); p.lay(p.poly(q, 4), '4a0d24 d8a888 f0d4b4 fff0d8 ffffff', False, .12)
    p.lay(p.poly(spin([(x - 12.6, y - 16.4) for x, y in q], 0, 12.6, 16.6, .78), 6), '9c1c3a a82440 d03850 ec5c60 ff8c80', False, .04)
    p.dots('ffc0b0', '9-11,12 8,13 14-16,13 13,14 7-8,17 9-10,16 13-16,18 12,19 6,20 7-9,21 17,20 16,21'); p.dots('8c1a30', '17-18,16 10-11,19')
def fungus(p):
    p.stamp(3, 24, '..a..../..a.a../a.b.b../ab.bb../abbbb..', a='86d05c', b='46a04a'); p.stamp(14, 25, 'a.../b.a./bab./bbbb', a='86d05c', b='46a04a')
    p.lay(p.tube([(11.5, 17), (12, 21), (11.4, 25.2)], (3, 2.7, 3.8)), CREAM); shade = p.oval(12.2, 16.2, 9.6, 3.2)
    p.lay((shade, 2), '32161a 7a5236 a87c54 c8a074'); p.dots('7a5236', '5,16 8,17 11,18 14,18 17,17 20,16'); m, l = p.ball(12.2, 13.4, 11, 11.4); m = m & ((s := p.y) < 13.6) | p.oval(12.2, 13.4, 11, 2.9)
    p.lay((m, l), BROWN); p.dots('fff0d0', '8-9,5 7-9,6 7-8,7 14-15,8 14-15,9 5,11 4-5,12 18,12 19,12'); p.dots('dca878', '9,7 15,9 19,12')
    p.lay(p.tube([(22.4, 22), (22, 27)], (2, 2.5)), CREAM); p.lay((p.oval(22.6, 21.8, 5, 1.9), 1), '32161a 7a5236 a87c54'); m, l = p.ball(22.6, 20.4, 6, 6.2); p.lay((m & (p.y < 20.6) | p.oval(22.6, 20.4, 6, 1.7), l), BROWN); p.dots('fff0d0', '20-21,17 20,18 24,18 25,18')
def herb(p):
    for a, b in (((14, 21), (6, 9)), ((15, 21), (15, 5)), ((16, 21), (24, 9))): p.lay(p.tube([a, ((a[0] + b[0]) / 2 + (b[0] - 15) * .12, (a[1] + b[1]) / 2), b], .8), LEAF)
    for a in ((10.5, 15, 2.5, 13.5, 2.6), (19.5, 15, 27.5, 13.5, 2.6), (7, 10, 2.8, 3.6, 2.6), (23, 10, 27.2, 3.6, 2.6), (8.5, 11, 12, 5.5, 2.3), (21.5, 11, 18, 5.5, 2.3), (15, 14, 9.4, 11, 2.4), (15, 14, 20.6, 11, 2.4), (15, 9, 15, 1.4, 3)): p.leaf(*a, '14342e 2a6c40 46a04a 86d05c b8e87c')
    for a, b in (((14, 22), (9, 28)), ((15, 22), (15, 28.4)), ((16, 22), (21, 28))): p.lay(p.tube([a, b], 1.1), LEAF)
    p.lay(p.tube([(12, 21.4), (18, 21.4)], 1.7), RED); p.lay(p.ball(19.6, 23.4, 1.7, 1.2, .7), RED); p.dots('ffc4b0', '13-14,20')
def chili(p):
    p.lay(p.tube(bend([(19.6, 8), (22.4, 13), (20, 19.5), (13, 24.4), (3.4, 26.4)]), (3.6, 4.9, 4.7, 3.4, .5)), '8a2408 b41c18 ea3c1c ff7a30 ffd25a')
    p.lay(p.tube(bend([(18, 6.6), (19, 4), (22.6, 2.8)], 4), (1.3, 1.1, 1.5)), GREEN); p.lay(p.poly(loop([(14.8, 8.4), (15.6, 5.4), (19, 4.4), (22.6, 6), (24.6, 10), (22, 8.6), (20.2, 11), (18, 8.4), (16, 10.6)], 4), 3), GREEN)
    p.dots('fff6c0', '18,13 18,14 18,15 17,17 16,18'); p.dots('ffd25a', '19,12 19,13 17,18 15,19 14,20')
    spark(p, 25, 24, 'fff0a0', 'ff7a30'); spark(p, 8, 13, 'fff0a0', 'ff7a30', True)
def flake(p):
    """three lumps of clear ice, wet at the foot"""
    p.lay((p.oval(15, 25.4, 13.6, 3.2), np.where(p.x + p.y * 2 < 62, 3, 2)), '1e4068 2c5c94 3c80b4 5aa4d4')
    for x, y, w, h in ((8.5, 11.5, 6.5, 7.5), (21.5, 11.5, 6.5, 7.5), (15, 2.5, 7, 8)):
        o = [(x, y), (x + w, y + w / 2), (x + w, y + w / 2 + h), (x, y + w + h), (x - w, y + w / 2 + h), (x - w, y + w / 2)]; c = (x, y + w); p.lay(p.poly(o), ICE)
        for q, t in (((o[0], o[1], c, o[5]), 3), ((o[5], c, o[3], o[4]), 2), ((c, o[1], o[2], o[3]), 1)): p.lay((p.poly(q)[0], t), ICE, False)
        m = p.poly(o)[0]; p.lay((p.tube([o[5], c, o[1]], .5)[0] | p.tube([c, o[3]], .5)[0], 1), '000000 e4f8ff', False, only=m) # the edges catch the light
        p.lay((p.poly([(x - w * .5, y + w * .52), (x, y + w * .24), (x + w * .34, y + w * .42), (x - w * .16, y + w * .70)])[0], 1), '000000 ffffff', False, only=m); p.lay((p.poly([(x - w * .8, y + w * .98 + h * .5), (x - w * .3, y + w * 1.2), (x - w * .3, y + w * 1.2 + h * .3), (x - w * .8, y + w * .98 + h * .8)])[0], 1), '000000 98d8f0', False, only=m); p.lay((p.tube([(x + w * .6, y + w * .9 + h * .3), (x + w * .6, y + w * .9 + h * .6)], .6)[0], 1), '000000 5aa4d4', False, only=m)
def flour(p):
    S = '54403c b0906c d6bc90 f0dcb4 fff4dc'; p.lay(p.poly(loop([(6.6, 13), (3, 20), (4.4, 26), (10, 28.4), (20, 28.4), (25.6, 26), (27, 20), (23.4, 13), (15, 10)]), 9), S, more=.02)
    p.lay((p.oval(15, 10.6, 10, 3.2), 1), S); m, l = p.ball(15, 11.4, 8, 9); p.lay((m & (p.y < 13), l), '7c7894 c0c0d8 e4e4f0 ffffff', more=.08); rim = [(15 + 9.4 * cos(a), 11 + 2.9 * sin(a)) for a in np.linspace(math.pi, 0, 17)]; p.lay(p.tube(rim, 1.6), S, more=.04)
    p.dots('b0906c', '6,18 5,19 5,20 24,18 25,19 25,20 9,17 21,17'); p.stamp(12, 18, '...a.../.a.a.a./.aaaaa./..aaa../.a.a.a./.aaaaa./..aaa../...a...', a='b8742c'); p.dots('8c5420', '15,25 15,26'); p.dots('dca04c', '13,20 13,23 14,21 14,24')
def egg(p):
    for cx, cy, r, h, c in ((20.8, 16.4, 6.4, 9.6, '4a2a28 a8643c d08c58 eab484 ffe0b8'), (11.6, 15.6, 7.6, 12.4, '54484c b4a294 e0d2bc faf2e0 ffffff')):
        v = (p.y - cy) / np.where(p.y < cy, h, 8.4); w = r * (1 + .16 * np.where(p.y < cy, v, 0)) + 1e-3; u = (p.x - cx) / w; d = u * u + v * v; p.lay((d < 1, p.lit(u, v, np.sqrt(np.clip(1 - d, 0, 1)))), c, more=.03)
    p.dots('d08c58', '21,12 24,15 19-20,9 22,18'); N = '4a2e1c 9a6e30 cca24c f0d480 fff6c8'; p.lay((p.oval(15, 23.4, 13.4, 4.8) & (p.y > 21), 1), N)
    for a, b, k in (((2.6, 21.4), (13, 26), 3), ((27.4, 21.4), (16, 26), 2), ((4, 25.4), (15, 21.6), 2), ((26, 25.4), (14, 21.8), 3), ((8, 27), (22, 24.4), 2), ((22, 27), (9, 24), 3), ((1.8, 23.4), (7, 20.8), 3), ((28, 23.4), (23, 20.8), 2)): m, l = p.tube([a, b], .75); p.lay((m, k), '6e4a28 ' + N[7:])
def spice(p):
    p.lay((((np.abs(p.x - 14) < 9.4) & (np.abs(p.y - 20) < 7.8) & (np.hypot(np.clip(np.abs(p.x - 14) - 5.4, 0, 9), np.clip(np.abs(p.y - 20) - 3.8, 0, 9)) < 4)), p.lit((p.x - 14) / 9.6, (p.y - 20) / 22, np.sqrt(np.clip(1 - ((p.x - 14) / 9.6) ** 2, 0, 1)))), '3a1c2c c0501c ec7c24 ffa83c ffd878')
    m = (np.abs(p.x - 14) < 8.4) & (p.y > 12) & (p.y < 15.2 + np.sin(p.x * .5) * .8); p.lay((m, np.where(p.x < 12, 4, 3)), '3a1c2c 5a7890 88a8bc b8d4e0 e4f6fc', False); p.lay(((np.abs(p.x - 14) < 6) & (np.abs(p.y - 10.6) < 1.7), np.where(p.x < 12, 4, np.where(p.x < 17, 3, 2))), '26344a 5a7890 88a8bc b8d4e0 e4f6fc')
    p.lay(((np.abs(p.x - 14) < 4.6 + (6 - p.y) * .12) & (p.y > 2) & (p.y < 9), p.lit((p.x - 14) / 5.4, -.25, .8)), WOOD); p.lay((p.oval(14, 3, 5, 1.7), 5), WOOD, False); p.dots('9c6036', '12,6 15,5 16,7 13,8')
    p.lay(((np.abs(p.x - 14.5) < 5) & (np.abs(p.y - 21) < 4), np.where(p.x < 17, 3, 2)), '6b3020 d8b890 f0dcb4 fff6dc'); p.stamp(11, 18, '..g..../.rr..../rrr..../.rrr.../..rrrr./....rr.', r='d8364a', g='46a04a'); p.dots('fff8e0', '7,16 7,17 7,18 7,19 6,20 6,21'); p.dots('ffffff', '7,13 8,13')
    m, l = p.ball(24, 27.6, 4.6, 3.4); p.lay((m & (p.y < 28.6), l), '6b2410 c0501c ec7c24 ffa83c ffd878')
def core(p):
    p.lay(p.ball(15, 20, 12, 8.6), '0c0a18 241e3a 3c3458 5c5080 8c80b0')
    for s in (-1, 1): p.lay(p.tube(bend([(15 + s * 8, 24), (15 + s * 11, 17), (15 + s * 10.8, 9), (15 + s * 6.8, 3)]), (4, 3, 2.3, .4)), '0c0a18 241e3a 3c3458 5c5080 8c80b0')
    o = spin([(0, -13), (7.2, -5), (7.2, 5), (0, 11.4), (-7.2, 5), (-7.2, -5)], 0, 15, 14); i = spin([(0, -6.4), (3.6, -2.6), (3.6, 2.8), (0, 5.6), (-3.6, 2.8), (-3.6, -2.6)], 0, 15, 14); p.lay(p.poly(o), '2a1430 ffffff')
    for k, c in enumerate(('ff6c50', 'c84ce0', '5a50e0', '30a0f0', '50dca0', 'ffd860')): p.lay((p.poly([o[k], o[(k + 1) % 6], i[(k + 1) % 6], i[k]])[0], 1), '000000 ' + c, False)
    for k, c in enumerate(('ffd0b0', 'f0b0ff', 'b0b8ff', 'b8ecff', 'd0ffe0', 'fffbd0')): p.lay((p.poly([(15, 13.6), i[k], i[(k + 1) % 6]])[0], 1), '000000 ' + c, False)
    p.dots('ffffff', '14,12 15,12 13,13 14,13 15,13 14,14 9,8 10,7')
    p.lay(p.poly([(3.6, 21), (7, 18.4), (9.6, 21.6), (12.6, 20), (15.4, 23), (18.6, 20.4), (21, 22), (23.4, 18.6), (26.4, 21), (23.4, 26.4), (15, 28.8), (6.6, 26.4)], 6), '0c0a18 241e3a 3c3458 5c5080 8c80b0'); p.dots('ff8c50', '10,24 11,25 11,26'); p.dots('50c8f0', '19,24 18,25 19,26'); p.dots('c880ff', '15,26 15,27')

# ---- dishes, each in its own plate, bowl or leaf
CHINA, BLUEW, CLAY, GILT = '3c3c5c 8088b0 c0c8e0 eceffa ffffff', '26305c 4460a4 88a8dc dce8fa ffffff', '3a1a1c 7a3426 b05a34 d88a50 f4c088', '4a2418 a8641c dc9c30 fcd060 fff4b8'
MEAT = '32121a 6c2c20 a04c2a cc7a3c f0b468'
def steam(p, *at):
    for x, y in at: p.stamp(x, y, '.a./a../a../.a./..a/..a/.a.', a='c8d4e8')
def skewer(p):
    p.leaf(2.4, 27.6, 27.6, 2.4, 7.6, '14342e 2a6c40 3c9048 6cbc54 b0e070')
    for x, y, k in ((1.8, 21.4, 1), (8, 28, 2)):
        a = lambda t: (x + 20.4 * t, y - 20.4 * t); p.lay(p.tube([a(0), a(1)], (1, .8, .7, .35)), STRAW)
        for i in range(4): q = spin([(-1.7, -3), (1.7, -3), (1.7, 3), (-1.7, 3)], -TAU / 8, *a(.24 + i * .195)); p.lay(p.poly(loop(q, 3), 3), (RED if k == 1 else GREEN) if i == k else MEAT, more=.05)
def soup(p):
    p.bowl(15, 13.4, 13.6, 5.2, 13, CLAY, '3a1a1c d8b078 f2dcaa fff2d0')
    for x, y in ((5, 11), (13, 12), (19, 10)): p.stamp(x, y, '.bbbb./bwwwwb/bbwwbb/.bwwb.', w='fffaf0', b='9c6a44')
    p.dots('46a04a', '11,11 12,10 17,16 12,15'); p.dots('86d05c', '12,11 18,16 11,15'); steam(p, (9, 1), (18, 1))
def pancake(p):
    p.plate(15, 22.8, 13.8, 4.6, CHINA, 1.6)
    for y, x in ((22.6, 15.4), (18.4, 14.6), (14.2, 15.2)): p.lay((p.oval(x, y, 10.4, 4) | p.oval(x, y - 2.6, 10.4, 4) | (np.abs(p.x - x) < 10.4) & (p.y < y) & (p.y > y - 2.6), np.where(p.x < x - 5, 3, np.where(p.x < x + 6, 2, 1))), '5a2a18 c07830 e8ac54 f8d488'); p.lay((p.oval(x, y - 2.6, 10.4, 4), np.where((p.x - x) / 10 + (p.y - y + 2.6) / 4 < -.2, 3, 2)), '5a2a18 a85e24 cc8434 e8ac54', False)
    H = '8a4210 d87c14 f4a828 ffd05c fff0a0'; q = p.oval(14.8, 11.4, 8.4, 2.9) | p.tube([(8.4, 12), (8.4, 17.4)], 1.7)[0] | p.tube([(20.6, 12), (20.6, 21)], 1.9)[0] | p.tube([(16.4, 13), (16.4, 14.6)], 1.8)[0]
    p.lay((q, np.where(p.y < 13, np.where(p.x < 15, 4, 3), 2)), H); p.dots('ffd05c', '7,14 7,15 7,16 19,14 19,15 19,16 19,17 19,18 19,19 15,15'); p.dots('d87c14', '9,18 21,21 22,20')
    p.lay(p.poly([(11, 8.6), (15.4, 6.4), (20, 8.4), (20, 11), (15.6, 13.4), (11, 11)]), 'a86a1c e8b83c'); p.lay((p.poly([(11, 8.6), (15.4, 6.4), (20, 8.4), (15.6, 11)])[0], 1), 'a86a1c fff4b0', False); p.lay((p.poly([(11, 8.8), (15.6, 11), (15.6, 13.4), (11, 11)])[0], 1), 'a86a1c ffe07c', False)
def crabrice(p):
    p.plate(15, 22.4, 14, 5.2, BLUEW); C = '4a1018 a82a20 e0502c ff8a4c ffd0a0'
    p.lay(p.tube(bend([(24.4, 12), (27, 8.4), (25.6, 3.6)]), (2.6, 2, .4)), C); p.lay(p.ball(21, 14, 5.6, 5.4), C); p.lay(p.tube(bend([(19, 12), (16.4, 7), (18, 4), (22.6, 2.8)]), (4, 3.6, 2.6, .4)), C); p.lay(p.ball(20.6, 13.4, 4.4, 4), C, False)
    m, l = p.ball(12.6, 21, 10.4, 10.6); p.lay((m & (p.y < 20) | p.oval(12.6, 20, 10.4, 3.6), l), '5a3418 c08430 e8b84c fcdc80 fff6c8', more=.02)
    p.dots('fffbe4', '8-9,14 12,12 6-7,17 11,16 15-16,14 9,20 14,18'); p.dots('c88c34', '10,15 13,14 17,17 8,18 12,19 16,20 19,19 6,20'); p.dots('3f9a48', '10-11,13 7,16 14,16 10,18 18,18 15,21'); p.dots('8cd860', '11,12 14,15 18,17'); p.dots('f0603c', '9-10,17 16,18 12,21')
def curry(p):
    p.bowl(15, 15, 13.6, 5, 12, COAL, '4a0d10 c82c10 f05a18 ff9a34', band='c83418')
    for x, h, k in ((8, 9, 1), (21.6, 10, -1), (15, 13.4, 1)): p.lay(p.tube(bend([(x, 14.6), (x + k * 1.8, 14.6 - h * .45), (x - k * .6, 14.6 - h)]), (2.7, 2, .3)), 'c82c10 f0641c ff9428 ffc84c fff0a0')
    p.dots('ff9a34', '4-5,16 8-10,18 20-22,18'); p.dots('ffd25a', '9,18 21,18'); p.lay(p.tube(bend([(9.6, 14.4), (13, 16.6), (17.4, 16.6), (21.4, 13.6)]), (2, 2, 1.6, .4)), '6a0c14 b41c22 e8382c ff7a4c ffd0a0'); p.lay(p.tube([(9.4, 14), (7.2, 11.8)], .8), GREEN)
def sorbet(p):
    p.lay((p.oval(15, 26.8, 7, 2), np.where(p.x < 14, 4, 3)), SKY); p.lay(((np.abs(p.x - 15) < 1.4) & (p.y > 21) & (p.y < 27), np.where(p.x < 15, 4, 2)), SKY)
    m, l = p.ball(15, 13.6, 10.8, 9.4); m &= p.y < 15; p.lay((m, l), SNOW, more=.03); p.lay((m & (p.y < 8.6 + np.array((0, 0, 0, 0, 0, 0, 1, 2, 2, 0, 0, 1, 3, 4, 3, 1, 0, 0, 1, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0))[p.x.astype(int)]), l), 'a02648 c03058 e85878 ff94a0 ffd8d8', False)
    v = np.clip((p.y - 14) / 8.6, 0, 1); hw = 12.4 * np.sqrt(1 - v ** 2.2); g = (np.abs(p.x - 15) < hw) & (p.y > 14); p.lay((g, np.where(p.x < 15 - hw * .6, 4, np.where(p.x < 15 + hw * .3, 3, 2))), '1b2f58 6c9cd0 98c8ec c8e8fa ffffff'); p.lay((g & (np.abs(p.y - 18.4 - np.sin(p.x * .8) * .7) < 1.4) & (np.abs(p.x - 15) < hw - 1), np.where(p.x < 12, 2, 1)), '000000 e0587c ff90a4', False)
    p.lay((p.oval(15, 14.2, 13, 1.5), np.where(p.x < 18, 4, 3)), '1b2f58 34609a 7cb4e0 b8e0f8 f4ffff')
    p.leaf(18.6, 4.4, 25.6, 2.4, 1.9, GREEN)
    for x, y in ((11.4, 5.6), (18.6, 6), (15, 3.8)): p.lay(p.ball(x, y, 2.6), RED)
def steak(p):
    p.lay((p.oval(15, 21, 14, 7.6), 1), WOOD); p.lay((p.oval(15, 19, 14, 7.6), np.where(p.x + p.y < 32, 4, 3)), WOOD, False); p.dots('9c6036', '3-5,22 4-7,23 23-26,22 6-9,24')
    p.lay((p.oval(15, 18.4, 12, 6.4), np.where(p.x + p.y < 29, 4, 3)), '10121c 2a2e3e 40465a 6c7690 c0ccd8'); p.lay((p.oval(15, 18.8, 10.7, 5.3), 2), '10121c 2a2e3e 40465a', False); p.dots('5c647a', '19-22,22 17-20,23 23-24,20')
    q = loop([(5.4, 14.4), (8, 11), (13, 10), (18.4, 11), (22, 13.6), (21, 17.2), (15.6, 18.8), (9.4, 18)]); p.lay(p.poly([(x, y + 2) for x, y in q]), '28101a 7a2028 b83c38 d85c4c'); p.lay(p.poly(q, 5), '28101a 5c2620 8c402c b4603c dc9460', False, .05)
    for a, b in (((8.6, 16.8), (11.8, 11.4)), ((12.6, 17.8), (16.2, 11.4)), ((16.8, 17.6), (20, 12.8))): p.lay((p.tube([a, b], .62)[0], 1), '28101a 3c1418', False)
    p.stamp(12, 12, '..yy../yyyyyy/gyyyyg/.gggg.', y='fff0a0', g='e8b43c'); p.lay(both(p.ball(22.4, 18, 1.9), p.ball(24, 19.8, 1.6), p.ball(21.4, 20, 1.7)), GREEN); steam(p, (8, 1), (13, 1), (19, 1))
def tea(p):
    p.plate(14, 24.4, 12.4, 3.2, CHINA, 1.4, 2); p.lay(p.tube([(21, 10), (25.4, 10.4), (27, 13.6), (24.8, 17), (20.4, 18)], 1.4), SKY)
    v = (p.y - 6) / 18; hw = 9.6 - 3.4 * np.clip(v, 0, 1) ** 2; g = (np.abs(p.x - 13) < hw) & (p.y > 6) & (p.y < 24); p.lay((g | p.oval(13, 6, 9.6, 2.8), np.where(p.x < 13 - hw * .55, 4, 3)), '1b2f58 5a9cd0 98d4f0 c4ecfa e6fcff')
    i = (np.abs(p.x - 13) < hw - 1.4) & (p.y > 7.4) & (p.y < 22.6) | p.oval(13, 7.4, 8.2, 2); w = p.y + 1.6 * np.sin(p.x * .55); p.lay((i, np.digitize(w, (9.6, 13, 16.6, 20)) + 1), '1b2f58 1c1c58 2c2c84 4c38ac 7c4cc8 b46cdc', False); p.lay((p.oval(13, 7.2, 8, 1.8), np.where(p.x < 12, 2, 1)), '1b2f58 34348c 5454b8', False)
    p.stamp(14, 11, '..y../..y../yywyy/..y../..y..', y='ffd45c', w='ffffff'); p.dots('fff0a0', '8,12 10,17 17,20 9,21'); p.dots('ffffff', '6,9 6,10 6,11 7,13 12,7 17,7')
def bun(p):
    for s in (-1, 1): p.lay(p.poly(loop([(15 + s * x, y) for x, y in ((3, 24), (13, 22), (14, 15), (12.4, 7), (8, 12), (4, 18))], 5), 5), GREEN); p.lay((p.tube([(15 + s * 12.2, 10), (15 + s * 11.4, 20)], .5)[0], 1), '000000 2a6c40', False)
    p.lay(p.ball(15, 14.4, 10, 10.6), '5a4a54 c0a89c e6d4c0 faf0e0 ffffff', more=.04)
    for a in (-1.15, -.6, 0, .6, 1.15): p.lay((p.tube(bend([(15 + .8 * a, 6), (15 + 5 * a, 7.8), (15 + 6.6 * a, 11.4)], 4), .5)[0], 1), '5a4a54 c8b0a0', False)
    p.lay(p.ball(15, 4.8, 2.6, 2), '5a4a54 c0a89c e6d4c0 faf0e0 ffffff'); p.stamp(10, 12, '......tt../.....t..t./........t./tttttttt../........../.ttttttt../........t./......tt..', t='2cb0a0')
    p.lay(p.poly(loop([(1.4, 16), (5, 20), (10.4, 20.4), (15, 22.6), (19.6, 20.4), (25, 20), (28.6, 16), (27, 23.6), (21, 27.6), (15, 28.6), (9, 27.6), (3, 23.6)], 5), 6), GREEN); p.dots('2a6c40', '15,24 15,25 15,26 15,27 10,23 9,24 8,25 20,23 21,24 22,25'); p.dots('d4f490', '14,24 14,25 14,26')
def congee(p):
    p.bowl(14, 13.6, 12.8, 5, 12.8, BLUEW, '4a2418 e0a030 fcd060 ffec9c', band='f0f6ff'); p.dots('fff6c8', '4-5,13 7-8,16 12-13,17 18-19,16 21-22,13'); p.dots('dc9c30', '6,15 10-11,17 16,17 20,15 22,14')
    p.lay(p.ball(10, 12.8, 4, 2.7), 'c88828 e4dcd8 ffffff'); p.lay(p.ball(10, 12.8, 2.3, 1.7), '000000 f08018 ffac30 ffe080', False); p.dots('46a04a', '15,13 17,12 18,14 16,15 14,11'); p.dots('86d05c', '16,13 17,14 15,11')
    p.lay(p.tube([(19.4, 12.6), (27.2, 3.6)], (1.2, 1.5)), GILT); spark(p, 5, 5, big=True); spark(p, 14, 3)
def sashimi(p):
    p.leaf(12, 16, 3, 2.6, 5, GREEN); p.lay(p.poly([(1.6, 17), (4, 13), (26, 13), (28.4, 17), (28.4, 27.4), (1.6, 27.4)]), '14161f 2a2e3e'); p.lay((p.poly([(1.6, 17), (4, 13), (26, 13), (28.4, 17), (28.4, 25), (1.6, 25)])[0], np.where(p.x + p.y < 24, 3, 2)), '14161f 2a2e3e 40465a 5c647a', False); p.dots('8c94a8', '2-15,24')
    m = p.ball(20.6, 8, 6.4)[0] & ~p.ball(17.6, 5.8, 5.4)[0]; p.lay((m, np.where(p.y > 11, 2, np.where(p.x > 24.6, 3, 4))), '6a5430 d8b05c f0d890 fff0b8 fffbe4')
    for i in range(4): x, y = 5.8 + i * 4.8, 17.4; q = loop(spin([(-1.8, -5.6), (1.8, -5.6), (2.8, 0), (1.6, 5), (-1.8, 5), (-2.8, 0)], .24, x, y), 4); p.lay(p.poly(q, 2.4), ('54122e e07890 f8a4b4 ffc8d0', '241640 8068b8 b4a0e0 dcd0f8')[i % 2]); p.lay((both(*[p.tube(bend([(x - 2.2, y + d + 1.6), (x + .4, y + d - .6), (x + 2.4, y + d - .4)]), .5) for d in (-3, 0, 3)])[0], 1), '000000 fff8f8', False, only=p.poly(q)[0])
    p.lay(p.ball(25.2, 20.6, 2.5), '263c14 5a8a1c 9ccc34 d4f46c')
def bento(p):
    p.lay(p.poly([(1.4, 6), (28.6, 6), (28.6, 22), (27.4, 28), (2.6, 28), (1.4, 22)]), '32101a 8c1c2c'); p.lay((p.poly([(1.4, 6), (28.6, 6), (28.6, 22), (1.4, 22)])[0], np.where(p.x + p.y < 24, 3, 2)), '32101a 8c1c2c d8444a ff8c80', False); p.lay((p.poly([(1.6, 22), (28.4, 22), (27.2, 28), (2.8, 28)])[0], np.where(p.x < 14, 2, 1)), '32101a a42434 b83040', False); p.dots('32101a', '2-27,22')
    p.lay((p.poly([(3.4, 8), (26.6, 8), (26.6, 21), (3.4, 21)])[0], 1), '32101a 28141c')
    p.lay(((p.x > 4) & (p.x < 14) & (p.y > 9) & (p.y < 20), np.where((p.y > 18) | (p.x > 13), 1, np.where(p.x + p.y < 22, 3, 2))), '5c5470 c0bcd0 e8e6f0 ffffff'); p.lay(p.ball(9, 14.4, 2.4), RED); p.dots('4a4050', '5,11 7,11 10,11 12,11 5,17 7,18 10,18 12,17')
    for x in (17.8, 23): p.lay(p.ball(x, 11.4, 2.7, 2.7), '7a4a14 e8a828 ffd45c fff0a0'); p.stamp(int(x) - 1, 10, '.o./o.o/.oo', o='c88420')
    for x, y in ((16.8, 18), (20, 16.8)): p.lay(p.ball(x, y, 2.3), GREEN)
    p.lay(p.tube([(24, 16.4), (24, 18.8)], 1.8), RED); p.lay(p.ball(15, 25, 2.6), '4a2418 a8641c e0a030 ffd45c fff6c0'); p.lay(p.tube([(3, 3.6), (27, 2.4)], .8), WOOD)
def feast(p):
    p.lay((p.oval(15, 26.6, 6.4, 2), 1), GILT); p.plate(15, 21.4, 14.2, 5.4, GILT, 2.2, 1.8)
    for x, y in ((4.6, 19), (8.4, 22), (13, 23.4), (18, 23.4), (22.6, 21.8), (25.6, 18.8)): p.lay(p.ball(x, y, 2.9, 2.2), GREEN)
    p.lay(p.ball(14, 14.6, 10, 7.4), '3a141a 86361c c4642a ec9a48 ffd898', more=.03)
    p.lay(p.tube([(19.4, 16.6), (24, 11.4)], (4.2, 2.2)), '3a141a 86361c c4642a ec9a48 ffd898'); p.lay(both(p.tube([(24, 11), (26.6, 8.2)], 1.2), p.ball(26, 7, 1.6), p.ball(27.4, 8.6, 1.5)), CREAM)
    p.lay(p.ball(6, 18.8, 2.9), RED); p.dots('46a04a', '6,15 7,15')
    for x, y in ((9.8, 19.4), (12.8, 20.2), (11.2, 22.4)): p.lay(p.ball(x, y, 1.9), VIOLET)
    p.leaf(12, 8.6, 8, 2.4, 1.8, GREEN); p.leaf(13.6, 8.4, 15, 1.4, 1.8, GREEN); p.leaf(15, 8.6, 20.6, 3.4, 1.8, GREEN)

# ---- what each creature cannot resist
def lslime(p):
    r = '2c2a5c c84c94'; m = p.lay(p.poly([(13.4, 2.2), (16.6, 2.2), (26, 7), (27.2, 9), (26.6, 21), (25, 23), (17, 27.4), (13, 27.4), (5, 23), (3.4, 21), (2.8, 9), (4, 7)]), r); left = p.x < 15; h = p.y - np.where(left, 9 + (p.x - 3) * .5, 15 - (p.x - 15) * .5); k = np.clip((h / 2.2).astype(int), 0, 5)
    a, b = hexa('ff9ccc ffbc84 fff09c a8f0a0 90d8ff bcaaff'), hexa('dc5c9c ec8c44 e4c43c 58bc68 4094d8 7058c8'); f = m & (h > 0); p.c[f] = np.where(left[..., None], a[k], b[k])[f]; e = p.x + p.y * 1.9; p.lay((m & (h <= 0), np.digitize(e, (17, 27, 35)) + 1), '000000 ffffff ffd8ee ffb4dc f890c8', False)
    p.dots('ffffff', '4,12 4,13 4,14 4,15 5,11 5,12 14,16 14,17 14,18 14,19 15,16 8-9,8 7,9'); p.dots('ffe4f4', '21-22,16 21,17 9,19 10,20'); spark(p, 26, 3)
def lboar(p):
    p.lay(p.ball(14.6, 15.4, 12.6, 11.8), GOLD, more=.02)
    for x, y, r in ((14, 6, 3.6), (7.6, 9, 3.4), (20.6, 8.2, 3.6), (4.6, 15.4, 3), (11, 13, 3.6), (17.8, 14, 3.4), (24.6, 14, 2.8), (7.8, 20, 3.4), (14, 20, 3.4), (12.6, 25.4, 3), (19, 25, 3)): p.lay(p.ball(x, y, r), 'a8641c c08020 e0a030 ffd45c fff6c0', more=.06 - (x + y - 26) * .009, only=p.a)
    p.lay(p.ball(21.6, 20.4, 6, 5.6, -.3), '4a2418 fff0c8'); p.lay((p.ball(21.6, 20.4, 5, 4.6, -.3)[0], 1), '4a2418 8c5a28', False); p.dots('f0d498', '19,17 20,18 20,19 21,19 22,18 23,17 18,20 19,21 20,21 21,22 21,23 23,20 24,20 25,19 24,21 24,22 23,23 17,21'); spark(p, 4, 5, big=True); spark(p, 26, 7)
def lcrab(p):
    c = (15, 19.4)
    p.lay(p.poly(loop([(3, 14), (4, 7), (9, 2.6), (15, 1.4), (21, 2.6), (26, 7), (27, 14), (23, 20), (7, 20)], 5), 9), '4a2048 a8588c d888a8 f4b4c4 ffe0e4')
    for k in range(-3, 4): a = -TAU / 4 + k * .37; p.lay((p.tube([(15 + 7 * cos(a), 19.4 + 7 * sin(a)), (15 + 17 * cos(a), 19.4 + 17 * sin(a))], .5)[0] & p.a, 1), '4a2048 b8648c', False, only=p.oval(15, 13, 11.6, 11.2))
    p.lay((p.oval(15, 19, 11.4, 5), np.where(p.y < 18, 1, 2)), '4a2048 7c3c70 c07898'); p.lay(p.ball(15, 14.4, 6, 6), '5a5a8c b4a8d4 dcd4f0 f8f4ff ffffff', more=.02); p.dots('ffd8ec', '17,17 18,16 18,15 17,16'); p.dots('c8f0ff', '12,17 13,18 14,18')
    q = p.poly(loop([(2.4, 18.4), (8, 21.4), (15, 22.4), (22, 21.4), (27.6, 18.4), (25, 24.4), (20, 27.6), (15, 28.6), (10, 27.6), (5, 24.4)], 5), 6); m = p.lay(q, '4a2048 a8588c d888a8 f4b4c4 ffe0e4')
    for k in (-2, -1, 0, 1, 2): p.lay((p.tube([(15 + k * 5, 22 - abs(k) * .9), (15 + k * 3, 28)], .5)[0], 1), '4a2048 b8648c', False, only=m)
def lshroom(p):
    p.lay(p.tube(bend([(15, 20), (15.4, 24), (14.6, 28)]), (3, 2, 2.4)), LEAF); p.leaf(14, 27.8, 3.6, 23, 2.4, GREEN); p.leaf(16, 27.8, 26.4, 23, 2.4, GREEN)
    for s in (-1, 1): p.lay(p.poly(loop([(15 + s * x, y) for x, y in ((2, 12), (5, 6.4), (10.6, 2.8), (10.4, 7.6), (8, 12))], 4), 3), '241640 4c2e80 7c54b8 b08ae4 e6d0ff')
    p.lay((p.oval(15, 9.4, 6, 4), 1), '241640 5a8a1c'); p.lay(p.ball(15, 8, 4, 4.2), '3c6414 9ccc34 d4f46c fbffd0', more=.12)
    p.lay(p.poly(loop([(6, 10.6), (9.4, 9.4), (12, 11.6), (15, 9.8), (18, 11.6), (20.6, 9.4), (24, 10.6), (24.6, 16.4), (20.4, 21.8), (15, 23.2), (9.6, 21.8), (5.4, 16.4)], 4), 7), VIOLET)
    for x, y, r in ((18.2, 15, 2.7), (10.4, 13.8, 1.5), (12.4, 19, 2), (20.8, 19.6, 1.2)): p.lay(p.ball(x, y, r), '3a2060 9ccc34 d4f46c fbffd0', more=.12)
    spark(p, 14, 2, 'fbffd0', '9ccc34'); spark(p, 3, 13, 'fbffd0', '9ccc34'); spark(p, 26, 12, 'fbffd0', '9ccc34')
def lcactus(p):
    p.lay(p.ball(15, 24, 10, 5), GREEN); p.dots('2a6c40', '10,24 10,25 10,26 11,27 20,24 20,25 20,26 19,27'); p.dots('f4ffd8', '7,24 13,26 17,26 23,24 15,24')
    def petal(a, l, w, r):
        x, y = 15 + 2 * sin(a), 20.6; X, Y = x + l * sin(a), y - l * cos(a); n, c = cos(a), sin(a); q = loop([(x, y), (x - n * w * .8 + (X - x) * .4, y - c * w * .8 + (Y - y) * .4), (x - n * w + (X - x) * .68, y - c * w + (Y - y) * .68), (X, Y), (x + n * w + (X - x) * .68, y + c * w + (Y - y) * .68), (x + n * w * .8 + (X - x) * .4, y + c * w * .8 + (Y - y) * .4)], 4); p.lay(p.poly(q, 3.4), r, more=.04)
    for a in (0, -.5, .5, -.98, .98, -1.42, 1.42): petal(a, 18.6 - abs(a) * 4, 3.5, '4a0d24 8c1838 c82c44 e8505c ff9088')
    p.lay(p.poly(loop([(9, 11.4), (12, 9), (15, 8.2), (18, 9), (21, 11.4), (19, 16), (11, 16)], 4), 3), '4a2418 a8641c e0a030 ffd45c'); p.dots('fff6c0', '10,11 12,9 14,8 16,8 18,9 20,11 13,11 17,11 15,10'); p.dots('a8641c', '11,12 14,11 16,12 19,12 12,13')
    for a in (-.98, .98, -.36, .36): petal(a, 9.4 - abs(a) * .6, 3.2, '6a1028 b8283c ec4c58 ff8a84 ffd0c0')
    petal(0, 7.4, 2.8, '6a1028 b8283c ec4c58 ff8a84 ffd0c0')
def lwolf(p):
    p.lay(both(p.tube([(8.4, 21.6), (21.6, 8.4)], (3.2, 2.8, 3.2)), *[p.ball(x, y, 4.1) for x, y in ((5.4, 19.6), (10.4, 24.6), (19.6, 5.4), (24.6, 10.4))]), ICE)
    for t in (.26, .5, .74): x, y = 8.4 + 13.2 * t, 21.6 - 13.2 * t; p.lay((p.poly([(x - 2.6, y - .6), (x + .6, y - .6), (x + .6, y + 2.6)])[0], 1), '000000 3c80b4', False, only=p.a)
    p.dots('ffffff', '3,18 4,17 17,4 18,3 23,8 24,8 11,17 13,15 15,13 17,11'); p.dots('3c80b4', '6-7,20 21,6 21,7'); spark(p, 6, 7, 'ffffff', '98dcff', True); spark(p, 24, 22, 'ffffff', '98dcff', True)
def lfrost(p):
    G = '3c3a78 9c9ce0 c4d4fa ecf6ff ffffff'; A = [k * TAU / 6 + TAU / 4 for k in range(6)]; at = lambda a, r: (15 + r * cos(a), 15 + r * sin(a)); bars = [p.tube([at(a, 0), at(a, 13.2)], .95) for a in A]
    for a in A: x, y = at(a, 7.4); bars += [p.tube([(x, y), (x + 5 * cos(a + s * .98), y + 5 * sin(a + s * .98))], .85) for s in (-1, 1)]
    m, l = both(*bars, *[p.poly(spin([(2.6, 0), (0, 1.9), (-2.6, 0), (0, -1.9)], a, *at(a, 11.4))) for a in A]); m = m | m[::-1] | m[:, ::-1] | m[::-1, ::-1]; an = np.arctan2(p.y - 15, p.x - 15); p.lay((m, np.where(-np.cos(an) * .66 - np.sin(an) * .75 > .3, 4, np.where(-np.cos(an) * .66 - np.sin(an) * .75 > -.6, 3, 2))), G)
    h = [at(k * TAU / 6, 5) for k in range(6)]; p.lay(p.poly(h), G)
    for k, t in enumerate(('d8a0f0', 'b890f0', '98bcff', 'ffffff', 'ffe8ff', 'ffc4f0')): p.lay((p.poly([(15, 15), h[k], h[(k + 1) % 6]])[0], 1), '000000 ' + t, False)
    p.dots('ffffff', '14-15,14 14,15')
def lsalamander(p):
    for x, h, w, k in ((7, 9.6, 3, 1), (22.4, 11, 3, -1), (14.6, 14, 4.4, 1)): p.lay(p.tube(bend([(x, 16), (x + k * 1.8, 16 - h * .5), (x - k * .8, 15.4 - h)]), (w, w * .74, .3)), '7a1808 d8400c ff8420 ffc84c fff4b0')
    o = [(2.6, 20), (5, 14.6), (10.4, 12), (17, 13.4), (22, 12.2), (26.4, 16), (27.4, 21.6), (23.6, 26.6), (16, 28.4), (8.4, 27.4), (3.6, 24.6)]; C = '180c14 2c2230 463848 6c5a6c a08c9c'; p.lay(p.poly(o), C); c = [(11.6, 19), (18.6, 18.2), (19.6, 23), (12, 23.6)]
    for q, t in (((o[1], o[2], c[0]), 4), ((o[0], o[1], c[0]), 4), ((o[2], o[3], c[1], c[0]), 3), ((o[3], o[4], c[1]), 4), ((o[4], o[5], c[1]), 3), ((o[5], o[6], c[2], c[1]), 2), (c, 3), ((o[0], c[0], c[3], o[10]), 2), ((o[10], c[3], o[9]), 1), ((c[3], c[2], o[8], o[9]), 1), ((c[2], o[6], o[7], o[8]), 1)): p.lay((p.poly(q)[0], t), C, False)
    b = p.poly(o)[0]; L = [[o[0], (7, 20.4), c[0], (15, 18), c[1], (22, 20.4), (25, 19.4), o[6]], [c[0], (11, 21.4), c[3], (10, 26), o[9]], [c[1], (19.8, 21), c[2], (21.4, 25.4), o[7]], [o[3], (17.4, 15.6), c[1]]]
    for w, q in ((1.15, 'd8400c'), (.5, 'ffd25a')):
        for l in L: p.lay((p.tube(l, w)[0], 1), '000000 ' + q, False, only=b)
def limp(p):
    for x, y, h, w, k in ((6, 15, 11, 3, 1), (11, 11, 9.4, 3.4, -1), (18, 10, 9, 3.4, 1), (24, 15, 11.4, 3, -1), (3.6, 21, 7, 2, 1), (26.4, 21, 7, 2, -1)): p.lay(p.tube(bend([(x, y), (x + k * 1.6, y - h * .5), (x - k * .6, y - h)]), (w, w * .7, .3)), '7a1808 e04a10 ff8c24 ffc84c fff0a0')
    p.lay(p.ball(15.6, 18.8, 10.2), '4a2418 7a4414'); p.lay((p.ball(15, 18, 10)[0], np.where(p.x + p.y < 30, 3, 2)), '4a2418 a8641c e8a830 ffe07c', False); d = np.hypot(p.x - 15, p.y - 18); g = np.abs(d - 7.4) < .6; p.lay((g & (p.x + p.y < 34), 1), '000000 a8641c', False); p.lay((g & (p.x + p.y >= 34), 1), '000000 ffe07c', False); p.lay((d < 6.8, np.where(p.x + p.y < 30, 2, 1)), '000000 e8ac3c fccc58', False)
    p.stamp(11, 14, 'd.....d/dd...dd/ddddddd/d.ddd.d/ddddddd/.ddddd./..d.d..', d='8c4c14'); p.dots('fff8d0', '6,15 6,16 6,17 7,13 7,14 8,12')
def lghost(p):
    I = '1a1630 3a3460 5c5490 8c84c4 c8c0f0'
    p.lay(p.tube([(15 + 4 * cos(a), 5.4 + 4 * sin(a)) for a in np.linspace(math.pi, TAU, 9)], .8), I); p.lay(((np.abs(p.x - 15) < 7.4) & (p.y > 10) & (p.y < 24), 1), '1a1630 14405c')
    q = (np.abs(p.x - 15) < 6.6) & (p.y > 10) & (p.y < 24); d = np.hypot((p.x - 15) / 6.4, (p.y - 17.4) / 7.4); p.lay((q, np.digitize(-d, (-1, -.8)) + 1), '1a1630 1c5878 2c88a4 50bccc', False)
    p.lay((p.poly(loop([(11, 17), (12, 13.6), (14.4, 12), (16.4, 10.6), (17.6, 12.6), (19, 16), (18.6, 20), (19.4, 23), (17, 21.8), (15, 23.4), (13, 21.8), (10.8, 23)], 4), 4)), '1c5878 7ce0ec b8f8f8 ffffff', False, .12); p.dots('1a3a5c', '13,16 13,17 16,16 16,17 14-15,19')
    p.lay(p.poly([(6, 11), (10, 6.4), (20, 6.4), (24, 11)], 4), I); p.lay(p.poly([(7, 23), (23, 23), (24.4, 27.6), (5.6, 27.6)], 4), I); p.lay((((np.abs(p.x - 8) < 1) | (np.abs(p.x - 22) < 1)) & (p.y > 11) & (p.y < 23), np.where(p.x < 15, 4, 2)), I); p.dots('ffd45c', '14-15,8 14-15,25')
    p.dots('7ce0ec', '3,13 3,14 2,15 26,17 26,18 27,16'); p.dots('b8f8f8', '4,20 26,9')

# ---- what a companion wears
def ribbon(p):
    for s in (-1, 1):
        f = lambda q: [(15 + s * (x - 15), y) for x, y in q]; p.lay(p.poly(loop(f([(16, 15), (20, 18), (24.6, 24), (22, 24.6), (20.6, 28), (16.4, 22)]), 3), 3), RED); p.lay(p.poly(loop(f([(16, 12), (20, 6.6), (25, 4), (28, 7), (28.4, 13), (26.4, 18.4), (22, 18.6), (17, 15)]), 5), 6), RED); p.lay((p.tube(bend(f([(18.6, 13), (21.6, 11.6), (24, 11.8)])), (.9, .7, .3))[0], 1), '4a0d24 7a142e', False)
    p.lay(p.ball(15, 13, 3.6, 3.9), RED, more=.05)
def topper(p):
    H = '18142e 3a3460 565090 7c78b8 b4b0e4'; p.lay((p.oval(15, 24, 13.6, 4), np.where(p.x + p.y * 2 < 58, 4, np.where(p.x + p.y < 43, 3, 2))), H); p.lay((p.oval(15, 24.8, 13.6, 3.6) & ~p.oval(15, 23.4, 13.6, 3.8), 1), H, False)
    c = 1.7 * np.sqrt(np.clip(1 - ((p.x - 15) / 8) ** 2, 0, 1)); hw = 7.4 + 1.6 * np.clip((13 - p.y) / 9, 0, 1) ** 1.6; u = (p.x - 15) / hw; body = (np.abs(u) < 1) & (p.y > 4) & (p.y < 21.6 + c); l = p.lit(u * .98, -.05, np.sqrt(np.clip(1 - u * u, 0, 1)))
    p.lay((body, l), H); p.lay((p.oval(15, 4.4, 9, 2.4), np.where(p.x < 15, 4, 3)), H); p.lay((body & (p.y > 16.4 + c) & (p.y < 21.4 + c), l), RED); p.lay(p.poly([(17, 16.6), (22, 16), (22, 22), (17, 22.6)]), GOLD); p.lay((p.poly([(18.4, 18.4), (20.6, 18), (20.6, 20.6), (18.4, 21)])[0], 1), '4a2418 9c1c3a', False); p.dots('fff6c0', '17,17 17,18 18,17')
def viking(p):
    for s in (-1, 1): p.lay(p.tube(bend([(15 + s * 8, 14.8), (15 + s * 11, 12.8), (15 + s * 12, 7.6), (15 + s * 10.4, 2)]), (3, 2.6, 1.8, .4)), CREAM); p.lay(p.tube([(15 + s * 7.4, 12.6), (15 + s * 9.6, 16.4)], 1.5), GOLD)
    m, l = p.ball(15, 17.6, 10, 11.6); p.lay((m & (p.y < 21.6), l), IRON); p.lay((((np.abs(p.x - 15) < 1.8) & (p.y > 6) & (p.y < 21)), np.where(p.x < 15, 4, 2)), GOLD)
    c = 1.8 * np.clip(1 - ((p.x - 15) / 11) ** 2, 0, 1); b = (np.abs(p.x - 15) < 10.8) & (p.y > 18.2 + c) & (p.y < 22 + c); p.lay((b, p.lit((p.x - 15) / 11, -.2, .7)), GOLD); p.lay(p.poly([(13, 22.6), (17, 22.6), (16.6, 27), (15, 28.6), (13.4, 27)], 2), GOLD); p.dots('fff6c0', '8,21 21,21'); p.dots('8c5a1c', '9,21 22,21')
def halo(p):
    R = [(15 + 12 * cos(k * TAU / 28), 16 + 5.4 * sin(k * TAU / 28)) for k in range(28)]; p.lay(p.tube(R, 1.75, True), 'a8641c e8a830 ffd45c fff0a0 ffffff', more=.10); p.lay((p.tube(R, .55, True)[0] & (p.y > 16), 1), '000000 ffffff', False)
    spark(p, 15, 5, big=True); spark(p, 7, 6); spark(p, 23, 6); spark(p, 9, 26); spark(p, 21, 26)
def bell(p):
    for s in (-1, 1): p.lay(p.poly(loop([(15 + s * x, y) for x, y in ((1, 6), (5, 2.6), (9.4, 2), (10.4, 6), (8, 9.6), (3, 8.4))], 4), 4), RED); p.lay(p.poly([(15 + s * 1.6, 8), (15 + s * 5, 8.6), (15 + s * 9.4, 13.4), (15 + s * 6.6, 13.2), (15 + s * 6, 15.6)], 2), RED)
    p.lay(p.ball(15, 26, 2.6, 2.6), '4a2418 7a4414 a8641c e0a030'); v = np.clip((p.y - 9) / 15, 0, 1); hw = 3.4 + 4.6 * np.clip(v * 2.4, 0, 1) ** .7 + 3.4 * np.clip(v - .55, 0, 1) ** 1.2 * 2; u = (p.x - 15) / hw
    p.lay(((np.abs(u) < 1) & (p.y > 9) & (p.y < 23.4), p.lit(u * .95, -.12, np.sqrt(np.clip(1 - u * u, 0, 1)))), GOLD); p.lay((p.oval(15, 23.2, 11.4, 2.4), np.where(p.x < 12, 4, np.where(p.x < 20, 3, 2))), GOLD); p.lay((p.oval(15, 23.8, 8.4, 1.2), 1), '4a2418 7a4414', False); p.lay(p.ball(15, 6.4, 2.9), RED, more=.05)
def amulet(p):
    p.lay(p.tube([(15 + 10 * cos(a), 10.4 + 8.4 * sin(a)) for a in np.linspace(TAU * .38, TAU * 1.12, 26)], .95), WOOD)
    for x, y, r in ((7.2, 16.2, TEAL), (22.8, 16.2, TEAL), (10, 18, RED), (20, 18, RED)): p.lay(p.ball(x, y, 1.9), r)
    p.lay(p.tube(bend([(15, 19), (15.6, 22), (14.4, 26), (11, 28.6)]), (3.8, 3.3, 2, .3)), CREAM); p.lay((((np.abs(p.x - 15) < 4.6) & (p.y > 15) & (p.y < 20)), p.lit((p.x - 15) / 5, (p.y - 17.5) / 5, .7)), GOLD); p.stamp(13, 16, '.tt./thtt/.dd.', t='2ab0a8', h='dcfff0', d='187080')
def plume(p):
    q = bend([(5, 26.6), (9.4, 20.6), (14.6, 13.4), (21, 6.6), (27.6, 2)], 8); n = len(q)
    for s in (1, -1):
        e = []
        for i in range(5, n): x, y = q[i]; t = (i - 5) / (n - 6); w = 6.4 * math.sin(min(1, t ** .75) * math.pi) ** .7 * (.62 if i % 8 == 6 else 1); X, Y = q[i - 1]; dx, dy = x - X, y - Y; d = math.hypot(dx, dy); e.append((x - dy / d * w * s, y + dx / d * w * s))
        g = np.abs((p.x + p.y * (-.35 if s > 0 else .35) + p.y) % 5.2) < 1.3; p.lay((p.poly(q[5:] + e[::-1])[0], np.where(g, 2, 3) if s > 0 else np.where(g, 3, 4)), TEAL)
    p.lay(p.tube([(2.6, 28.4)] + q[:-1], (1.1, .9, .75, .6)), '0c3440 b0f0e0 ffffff', False); p.lay(p.tube([(2.6, 28.4), (6.6, 24.4)], 1.1), '0c3440 b0f0e0 ffffff'); p.stamp(19, 20, '..ttt../.t...t./.....t./ttttt..', t='8cecd8'); p.stamp(3, 6, '..tt./.t..t/....t/tttt.', t='8cecd8')
def heart(p):
    o = [(15, 27.8), (4, 17.4), (1.8, 11.4), (3.4, 5.8), (8, 3), (12.4, 4), (15, 7.4), (17.6, 4), (22, 3), (26.6, 5.8), (28.2, 11.4), (26, 17.4)]; i = [(15 + (x - 15) * .56, 13.4 + (y - 13.4) * .54) for x, y in o]; H = '5a0c30 b01c50 e0386c ff6c90 ffacc0 ffe4ec'; p.lay(p.poly(o), H); n = len(o)
    for k in range(n): a, b = o[k], o[(k + 1) % n]; nx, ny = b[1] - a[1], a[0] - b[0]; d = math.hypot(nx, ny); p.lay((p.poly([a, b, i[(k + 1) % n], i[k]])[0], 1 + int(np.digitize((nx * LIT[0] + ny * LIT[1]) / d, (-.45, -.05, .35, .7)))), H, False)
    p.lay((p.poly(i)[0], np.where(p.x + p.y * .8 < 22, 4, np.where(p.x + p.y * .5 < 24, 3, 2))), H, False); p.dots('ffffff', '10-11,10 10,11 9,11 6,6 7,5'); spark(p, 25, 23, 'ffffff', 'ffacc0')

# ---- what a companion wears on its head: small solid models seen from 8 sides, in the light and at the angle of the monsters.
# The 8 cells of a row stand in the order of the monster sheets (sprite.js reads frame * 8 + dir): 0 looks at the viewer, 1 = front right,
# 2 = right, 3 = back right, 4 = back, 5 = back left, 6 = left, 7 = front left. Nothing is mirrored: every side is drawn.
CW, CH, PITCH = 20, 16, math.radians(27)
unit = lambda v: np.array(v, float) / np.linalg.norm(v)
def ell(c, h, a=0):
    """x right, y up, z to the front; a = turned about z"""
    return lambda p: (lambda q: (lambda k0, k1: k0 * (k0 - 1) / np.maximum(k1, 1e-6))(np.linalg.norm(q / h, axis=-1), np.linalg.norm(q / np.square(h), axis=-1)))((lambda d: np.stack([d[..., 0] * cos(a) + d[..., 1] * sin(a), d[..., 1] * cos(a) - d[..., 0] * sin(a), d[..., 2]], -1))(p - np.array(c, float)))
def cone(a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float); e = b - a
    def f(p): q = np.clip(((p - a) @ e) / (e @ e), 0, 1); return np.linalg.norm(p - a - q[..., None] * e, axis=-1) - ra - (rb - ra) * q
    return f
def drum(y0, y1, r0, r1, soft=.3):
    def f(p): q = np.clip((p[..., 1] - y0) / (y1 - y0), 0, 1); dx, dy = np.hypot(p[..., 0], p[..., 2]) - (r0 + (r1 - r0) * q) + soft, np.abs(p[..., 1] - (y0 + y1) / 2) - (y1 - y0) / 2 + soft; return np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dx, dy), 0) - soft
    return f
ring = lambda y, R, r: lambda p: np.hypot(np.hypot(p[..., 0], p[..., 2]) - R, p[..., 1] - y) - r
box = lambda c, h: lambda p: (lambda d: np.linalg.norm(np.maximum(d, 0), axis=-1) + np.minimum(d.max(-1), 0))(np.abs(p - np.array(c, float)) - np.array(h, float))
def solid(parts, yaw, base, line=99, SS=4):
    """parts = (shape, ramp, brighter); base = the row the point 0, 0, 0 stands on; line = how far a part must lie behind another to get a dark line there"""
    cp, sp, cy, sy = cos(PITCH), sin(PITCH), cos(yaw), sin(yaw); model = lambda v: np.stack([v[..., 0] * cy - (v[..., 2] * cp - v[..., 1] * sp) * sy, v[..., 1] * cp + v[..., 2] * sp, v[..., 0] * sy + (v[..., 2] * cp - v[..., 1] * sp) * cy], -1)
    y, x = np.mgrid[0:CH * SS, 0:CW * SS]; o = model(np.stack([(x + .5) / SS - CW / 2, base - (y + .5) / SS, np.full(x.shape, 40.)], -1)); D, L, B = (model(unit(v)) for v in ((0, 0, -1), (-.55, .80, .55), (.75, .35, -.45))); t = np.zeros(x.shape); near = lambda p: np.stack([f[0](p) for f in parts])
    for _ in range(60): t += near(o + D * t[..., None]).min(0) * .9
    p = o + D * t[..., None]; d = near(p); hit = d.min(0) < .06; part = d.argmin(0); e = .1; n = sum(np.array(k)[None, None] * near(p + np.array(k) * e).min(0)[..., None] for k in ((1, -1, -1), (-1, -1, 1), (-1, 1, -1), (1, 1, 1))); n /= np.maximum(np.linalg.norm(n, axis=-1), 1e-6)[..., None]
    light = .10 + .98 * np.clip(n @ L * .62 + .38, 0, 1) + np.clip(n @ B, 0, 1) ** 2 * .22; tone = np.full((CH, CW), -1); who = tone.copy(); far = np.zeros((CH, CW)); lum = np.zeros((CH, CW))
    for j in range(CH):
        for i in range(CW):
            q = np.s_[j * SS:j * SS + SS, i * SS:i * SS + SS]
            if hit[q].sum() * 2 < SS * SS: continue
            k = np.bincount(part[q][hit[q]]).argmax(); s = hit[q] & (part[q] == k); who[j, i] = k; lum[j, i] = light[q][s].mean() + parts[k][2]; far[j, i] = t[q][s].mean(); tone[j, i] = 0
    m = who >= 0; tone = np.where(m, 1 + sum((lum > k).astype(int) for k in (.34, .60, .86)), 0); g = np.pad(who, 1, constant_values=-1), np.pad(tone, 1), np.pad(far, 1); side = lambda a: np.stack([a[:-2, 1:-1], a[2:, 1:-1], a[1:-1, :-2], a[1:-1, 2:]])
    w, nt, z = (side(a) for a in g); lone = m & ~((w == who) & (nt == tone)).any(0); own = np.where(w == who, nt, tone); tone = np.where(lone, np.sort(own, 0)[1], tone); over = (w >= 0) & (w != who); behind = (over & (far - z > .7)).any(0) * 1; ink = m & (over & (far - z > line)).any(0)      # a part behind another gets a darker edge
    tone = np.where(m, np.clip(tone - behind, 1, 4), 0); out = np.zeros((CH, CW, 4), np.uint8); R = [hexa(q[1]) for q in parts]
    for j in range(CH):
        for i in range(CW):
            if m[j, i]: out[j, i] = (*R[who[j, i]][0 if ink[j, i] else tone[j, i]], 255)
            elif (w[:, j, i] >= 0).any(): out[j, i] = (*(R[w[:, j, i].max()][0] * (.72 if w[0, j, i] >= 0 or w[2, j, i] >= 0 else 1)).astype(int), 255)
    return out
MODELS = {      # shapes, row of its foot, inner lines
    'topper': ([(drum(0, 1, 6.7, 6.7), '18142e 3a3460 565090 7c78b8 b4b0e4', .02), (drum(.8, 7.7, 4.3, 5.1), '18142e 3a3460 565090 7c78b8 b4b0e4', 0), (drum(.9, 3.5, 4.65, 4.7), RED, .02), (box((0, 2.2, 4.6), (1.3, 1.3, .6)), GOLD, .12)], 11.8, 99),
    'viking': ([(lambda p: np.maximum(ell((0, 1, 0), (5.2, 6, 5.2))(p), .6 - p[..., 1]), IRON, 0), (drum(0, 2.2, 5.7, 5.6), GOLD, 0), (lambda p: np.maximum(np.maximum(ell((0, 1, 0), (5.7, 6.6, 5.7))(p), np.abs(p[..., 0]) - 1.05), 1 - p[..., 1]), GOLD, .06), (box((0, -.2, 5.6), (1, 1.6, .5)), GOLD, .04)]
        + [(lambda p, s=s: np.minimum(np.minimum(cone((s * 4.6, 3.2, .6), (s * 7.3, 4.0, .4), 1.9, 1.7)(p), cone((s * 7.3, 4.0, .4), (s * 7.9, 6.4, -1), 1.7, 1.15)(p)), cone((s * 7.9, 6.4, -1), (s * 7.4, 8.6, -3.4), 1.15, .3)(p)), CREAM, .04) for s in (-1, 1)], 11.8, 2.4),
    'halo': ([(ring(3.4, 6.1, 1.05), 'a8641c e8a830 ffd45c ffec90 fffbe4', .22), (ell((0, 3.5, 6.3), (1.6, 1.2, .9)), 'a8641c ffd45c ffec90 fffbe4 ffffff', .5)], 11.9, 99),
}
def bow(d):
    """the ribbon is cloth, so it is drawn and not modelled: two loops that turn round the knot, the tails hang in front"""
    p = Pic(CW, CH); c, q = cos(d * TAU / 8), sin(d * TAU / 8); o = [(.4, .4), (3, -3), (6, -4.4), (8, -3), (8.2, .4), (7, 2.8), (3.4, 2.4)]
    if d in (2, 6): p.stamp(5 - (d == 6), 2, ('...kkkkk.../.kkhhhllk../khhhhllmk../khhllllmkkk/khhlkmmkhlk/khllkmmkllk/kkllkmmkmmk/.klllmmkmdk/..kmmmdkkk./...kkkkkmk./.......klmk/.......kmmk/........kkk' if d == 2 else '...kkkkk.../..khhhhlkk./..khhhhllmk/.kkkhhlllmk/khlkhlkllmmk/khlkhlkllmmk/klmkllkmmmk./klmkllmmmdk./.kkkkmmmdk../.kmkkkkkk../.klmk....../.kmmk....../..kk.......'), k='4a0d24', h='ffc4b0', l='f8746a', m='d8364a', d='9c1c3a'); return p.out()
    if c > 0: [p.lay(p.tube([(10 + q + s * 1.2 * c, 9), (10 + q + s * 3.8 * c, 13.2)], (1, 1.75)), RED) for s in (-1, 1)]
    for s in sorted((-1, 1), key=lambda s: -s * q):      # the far loop first
        z = -s * q; k = c * s * (1 + .12 * z); y = 7.6 + z * 1.1; p.lay(p.poly(loop([(10 + x * k, y + v * (1 + .08 * z)) for x, v in o], 4), 3.4), RED); p.lay((p.tube([(10 + 3.4 * k, y), (10 + 5.4 * k, y - .6)], .55)[0], 1), '4a0d24 7a142e', False)
    p.lay(p.ball(10 + q, 8, 2.2 if c > 0 else 1.7, 2.5), RED, more=.06); return p.out()
def bellf(p, f):
    s = (0, -1, 0, 1)[f]; p.stamp(1, 0, '..kk..kk../.krrkkrRk./.krRrRRRk./..kohmok../..ohlmdo../..ohlmdo../.ohllmmdo./.ohllmmdo./ohhllmmmdo/oooooooooo', k='4a0d24', r='f8746a', R='c02c44', o='4a2418', h='fff6c0', l='ffd45c', m='e0a030', d='a8641c'); p.stamp(4 + s, 10, 'odmo/.oo.', o='4a2418', d='a8641c', m='e0a030')
    if f: x = (0, 5, 6, 7)[f]; p.dots('fffdf0', f'{x},4 {x},5 {x},6 {x},7 {x},8')      # a gleam runs across
def fangf(p, f):
    a = ('....wwww..../...w....w.../...w....w.../..oooooooo../..ohlttldo../..oooooooo../...khhcsk.../...khhcsk.../....khcsk.../....khcsk.../.....khk..../......k.....', '....wwww..../....w..w..../....w..w..../...oooooo.../...ohttdo.../...oooooo.../...khhcsk.../...khhcsk.../....khck..../....khck..../.....kk...../............', '.....ww...../.....ww...../.....ww...../....oooo..../....ohdo..../....oooo..../....khck..../....khck..../....khck..../.....kk...../.....kk...../............')
    p.stamp(0, 0, a[(0, 1, 2, 1)[f]].replace('ohttdo', 'ohttdo' if f < 3 else 'olttdo'), w='c88c50', o='4a2418', h='fffdf0', l='ffd45c', t='2ab0a8', d='c88424', k='54403c', c='f0e4c4', s='b8a482')
def plumef(p, f):
    a = ('.........kkk/.......kkhhk/......khhhqk/.....khhhqlk/....khhhqlmk/...khhhqlkk./...kkhqlmk../..khhqlmk.../..khqllk..../..kqkkk...../.q........../q...........', '..........kk/........kkhk/.......khqk./......khhqk./.....khhqlk./....khhqlk../...khhqlk.../...khqlk..../..khqlk...../..qkkk....../.q........../q...........', '..........kk/.........klk/........klqk/.......klqmk/......klqmk./.....klqmk../....klqmk.../...klqmk..../...kqmk...../..qkkk....../.q........../q...........')
    p.stamp(0, 0, a[(0, 1, 2, 1)[f]], k='0c3440', q='ffffff', h=('b8f4e4', 'b8f4e4', 'b8f4e4', '72e4c8')[f], l=('4cccb8', '4cccb8', '8cecd8', 'b8f4e4')[f], m='2ab0a8')
def heartf(p, f):
    if f == 2: p.stamp(3, 1, '.kkkk./kwllmk/kwllmk/klllmk/klmmmk/klmmdk/kmmddk/.kmdk./.kmdk./..kk..', k='5a0c30', w='fff0ee', l='ff8cac', m='e0386c', d='b01c50'); return
    k = (1, .74, 0, .74)[f]; o = [(0, 5), (-4.9, .2), (-4.9, -2.6), (-3, -4.4), (-1.4, -4.4), (0, -3), (1.4, -4.4), (3, -4.4), (4.9, -2.6), (4.9, .2)]; H = '5a0c30 b01c50 e0386c ff6c90 ffacc0 fff0ee'; c = (0, 1.2, 0, -1.2)[f]
    m = p.lay(p.poly([(6 + x * k, 6 + y) for x, y in o]), H); t = np.where(p.x < 6 + c, np.where(p.y < 5.4, 4, 3), np.where(p.y < 5.4, 3, 2)); p.lay((m, np.where(p.y > 7.4, t - 1, t)), H, False); p.dots('ffffff', ('2,3 3,3 2,4', '3,3 3,4', '', '3,3 4,3')[f])
model = lambda k: lambda d: solid(MODELS[k][0], d * TAU / 8, *MODELS[k][1:])
def helmet(d):
    """from the side one horn hides the other and only a drawing shows its curve"""
    if d not in (2, 6): return model('viking')(d)
    p = Pic(CW, CH); p.stamp(0, 0, '.....nnn............/....nWwcn.........../....nWwcn.........../....nWwwcnkkk......./.....nWwcnhggkk...../.....knWwwcniGGk..../....kgnWwwwcniGGk.../...khgInWwwcnisGk.../...kgIinWwwwcnsGk.../...kgIiinWwwccnsGk../...kgiiisnwwcdnsGk../...khhggggnnnnggGk../...khggggggggGGGGk../....kkgGGGGGGGGkGk../......kkkkkkkkk.kk..' if d == 2 else '............nnn...../...........nWwcn..../...........nWwcn..../.......kkknWwwcn..../.....kkhhgnWwcn...../....khhInWwwcnk...../...khgInWwwwcnGk..../...khIinWwwcnsGk..../...khInWwwwcnssGk.../..khIinWwwccnssGk.../..khiisnwwcdnssGk.../..khggnnnnggggGGk.../..khhggggggGGGGGk.../..kgkGGGGGGGGkk...../..kk.kkkkkkkkk......', k='4a2418', h='fff6c0', g='ffd45c', G='d8942a', n='54403c', W='ffffff', w='f6ecd0', c='d8c8a4', d='a8927c', I='e0e8f0', i='a0acc0', s='6c7690'); return p.out()
HATS = {'ribbon': (4, bow), 'topper': (3, model('topper')), 'viking': (4, helmet), 'halo': (0, model('halo'))}      # how many pixels it may sink into the head, and its 8 views
CHARMS = {'bell': bellf, 'amulet': fangf, 'plume': plumef, 'heart': heartf}

ICONS = [meat, fungus, herb, chili, flake, flour, egg, spice, core, skewer, soup, pancake, crabrice, curry, sorbet, steak, tea, bun, congee, sashimi, bento, feast,
         lslime, lboar, lcrab, lshroom, lcactus, lwolf, lfrost, lsalamander, limp, lghost, ribbon, topper, viking, halo, bell, amulet, plume, heart]
def bake():
    strip = []
    for f in ICONS: p = Pic(); f(p); strip.append(p.out())
    n = len(HATS); sheet = np.zeros((n * CH + len(CHARMS) * 12, 8 * CW, 4), np.uint8); cells = {}
    for i, (k, (sink, view)) in enumerate(HATS.items()):
        for d in range(8): sheet[i * CH:i * CH + CH, d * CW:d * CW + CW] = view(d)
        cells[k] = {'x': 0, 'y': i * CH, 'w': CW, 'h': CH, 'n': 8, 'at': [CW // 2, CH], 'sink': sink}
    for i, (k, f) in enumerate(CHARMS.items()):
        for j in range(4): p = Pic(12, 12); f(p, j); sheet[n * CH + i * 12:n * CH + i * 12 + 12, j * 12:j * 12 + 12] = p.out()
        cells[k] = {'x': 0, 'y': n * CH + i * 12, 'w': 12, 'h': 12, 'n': 4, 'at': [6, 6], 'fps': 4}
    c = np.where(sheet[..., :3] / 255 < .04045, sheet[..., :3] / 255 / 12.92, ((sheet[..., :3] / 255 + .055) / 1.055) ** 2.4); r, g, b = c[..., 0], c[..., 1], c[..., 2]; assert not ((np.minimum(r, b) - g > .04) & (np.abs(r - b) < .22) & (sheet[..., 3] > 0)).any()      # such a colour would glow in the aura of its owner (sprite.js)
    return np.concatenate(strip, 1), sheet, cells
if __name__ == '__main__':
    strip, sheet, cells = bake(); A = os.path.join(HERE, '../assets'); Image.fromarray(strip).save(f'{A}/wear/goods.png', optimize=True); Image.fromarray(sheet).save(f'{A}/petgear.png', optimize=True)
    json.dump({'about': 'cell i of a thing = [x + i * w, y, w, h]; hats: i = direction as in the monster sheets, at = the point of the cell that goes on top of the head, sink = pixels it may go lower; charms: i = frame', **cells}, open(f'{A}/petgear.json', 'w'), separators=(',', ':'))
    print(f'goods.png {strip.shape[1]} x {strip.shape[0]}, petgear.png {sheet.shape[1]} x {sheet.shape[0]}')
    if len(sys.argv) > 1:
        for n, q, k in (('goods', np.concatenate([np.pad(strip[:, i * 300:i * 300 + 300], ((1, 1), (0, 0), (0, 0))) for i in range(4)]), 6), ('petgear', sheet, 8)): b = Image.new('RGBA', (q.shape[1], q.shape[0]), (24, 22, 34, 255)); b.alpha_composite(Image.fromarray(q)); b.resize((b.width * k, b.height * k), 0).save(f'{sys.argv[1]}/{n}_big.png')
