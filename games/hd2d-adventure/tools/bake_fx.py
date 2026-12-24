"""Draws assets/fx.png: the pieces that the "elements" and "petals" effects are built from.
Red = tone 0..5 (looked up in a colour ramp per aura at run time), alpha = shape. 32 pixels per metre, like the characters.
    python3 tools/bake_fx.py [preview.png]"""
import math, os, random, sys
import numpy as np
from PIL import Image

W, H = 512, 576
tone = np.zeros((H, W), np.uint8); mask = np.zeros((H, W), bool)
rng = np.random.default_rng(7); random.seed(7)

# ---- tools
NZ = rng.random((64, 64))
def noise(x, y):
    xi, yi = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = x - xi, y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
    a = lambda i, j: NZ[(yi + j) % 64, (xi + i) % 64]
    return (a(0, 0) * (1 - fx) + a(1, 0) * fx) * (1 - fy) + (a(0, 1) * (1 - fx) + a(1, 1) * fx) * fy
def clean(m, keep=3):
    """drops specks smaller than `keep` pixels"""
    m = m.copy(); seen = np.zeros_like(m); h, w = m.shape
    for y in range(h):
        for x in range(w):
            if m[y, x] and not seen[y, x]:
                st, blob = [(y, x)], []; seen[y, x] = True
                while st:
                    a, b = st.pop(); blob.append((a, b))
                    for c, d in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                        if 0 <= c < h and 0 <= d < w and m[c, d] and not seen[c, d]: seen[c, d] = True; st.append((c, d))
                if len(blob) < keep:
                    for a, b in blob: m[a, b] = False
    return m
def grow(m):
    o = m.copy(); o[1:] |= m[:-1]; o[:-1] |= m[1:]; o[:, 1:] |= m[:, :-1]; o[:, :-1] |= m[:, 1:]; return o
def put(x, y, t, m):
    h, w = m.shape; tone[y:y + h, x:x + w] = np.where(m, t, 0); mask[y:y + h, x:x + w] = m
def grid(w, h): y, x = np.mgrid[0:h, 0:w]; return x + .5, h - y - .5        # y counts up from the ground

# ---- fire: tongues that rise, split and let go of the ground
def flame(w, h, u, seed, tongues, top):
    x, y = grid(w, h); d = np.full((h, w), -9.); up = min(1, u / .22); up = 1 - (1 - up) ** 2; gone = max(0, (u - .38) / .62)
    for i, (cx, wd, ht, ph) in enumerate(tongues):
        hh = ht * top * up * (1 - .25 * gone) + 2; v = y / hh; sway = np.sin(v * 3.4 - u * 9 + ph) * v * wd * .75
        ww = wd * (np.clip(v * 5 + .55, 0, 1)) * np.clip(1 - v, 0, 1) ** .72 * (1 - .35 * gone) + .01
        d = np.maximum(d, (1 - np.abs(x - w / 2 - cx - sway) / ww) - (v > 1) * 9)
    n = noise(x * .19 + seed * 7.3, y * .13 - u * 6.5 + seed * 3.1) * .65 + noise(x * .37 + seed, y * .27 - u * 11) * .35
    d = d - (n - .42) * 1.0 - gone * (1.35 - y / h * .55) * 1.05
    m = clean(d > .02, 4); heat = d * 1.15 + .34 * (1 - y / (top + 1)) - .15 * u; t = np.full((h, w), 1)
    for k, q in ((2, .22), (3, .48), (4, .76), (5, 1.06)): t = np.where(heat > q, k, t)
    o = grow(m) & ~m; return np.where(m, t, 0), m | o
for v, (tg, top) in enumerate([([(0, 4.6, 1, 0), (-3.6, 2.8, .62, 2)], 17), ([(0, 5.4, 1, 1), (4.2, 3.2, .66, 3), (-4.4, 3, .5, 5)], 23), ([(1, 6.2, 1, 2), (-5, 4, .72, 4), (5.6, 3.4, .52, 0)], 29)]):
    for f in range(10): put(f * 32, v * 32, *flame(32, 32, (f + .6) / 10, v + 1, tg, top))
for f in range(10): put(f * 48, 256, *flame(48, 96, (f + .6) / 10, 9, [(0, 11, 1, 0), (-8, 6.5, .70, 2), (8, 6, .58, 4), (3, 6, .82, 1)], 86))

# ---- ice: faceted crystals
def poly(x, y, pts):
    m = np.ones(x.shape, bool)
    for (ax, ay), (bx, by) in zip(pts, pts[1:] + pts[:1]): m &= (bx - ax) * (y - ay) - (by - ay) * (x - ax) <= 0
    return m
def crystal(t, m, w, h, cx, base, L, wd, ang, lit=1):
    x, y = grid(w, h); s, c = math.sin(ang), math.cos(ang); px, py = x - cx, y - base; u = px * c - py * s; v = px * s + py * c      # along the crystal
    tip = L - wd * 1.5; hw = np.where(v < tip, wd * (.72 + .28 * np.clip(v / tip, 0, 1)), wd * np.clip((L - v) / (L - tip), 0, 1)); b = (np.abs(u) < hw) & (v > -2) & (v < L); r = -wd * .18
    k = np.where(u < r, 3, 2); k = np.where(u > wd * .42, 1, k); k = np.where((v > tip) & (u < r), 4, k); k = np.where((v > tip) & (u >= r), 3, k)
    k = np.where(np.abs(u - r) < .55, 5 if lit else 4, k); k = np.where((v < L * .28) & (k > 1), k - 1, k); e = b & ~(grow(~b) == 0)
    o = grow(b) & ~b; t[o] = 0; m[o] = True; t[b] = k[b]; m[b] = True; return t, m
def cluster(w, h, parts):
    t, m = np.zeros((h, w), int), np.zeros((h, w), bool)
    for p in parts: crystal(t, m, w, h, *p)
    x, y = grid(w, h); return t, m & (y > 0)
S = [[(16, 0, 17, 3, .0)], [(13, 0, 13, 2.6, -.35), (17, 0, 20, 3.2, .1)], [(20, 0, 12, 2.4, .5), (15, 0, 18, 3.4, -.08)], [(11, 0, 11, 2.2, -.5), (21, 0, 12, 2.4, .5), (16, 0, 23, 3.6, .0)],
     [(16, 0, 26, 3.4, .06)], [(12, 0, 15, 2.6, -.28), (20, 0, 13, 2.6, .4), (16, 0, 22, 3, -.04)], [(19, 0, 16, 2.6, .25), (14, 0, 11, 2.4, -.3)], [(16, 0, 12, 2.6, .12)]]
for i, p in enumerate(S): put(i * 32, 96, *cluster(32, 32, p))
B = [[(20, 0, 36, 5.2, -.38), (44, 0, 34, 5, .40), (25, 0, 62, 7, -.14), (40, 0, 56, 6.5, .17), (32, 0, 88, 9, .02)], [(20, 0, 28, 5, -.44), (43, 0, 46, 6, .27), (22, 0, 54, 6.5, -.2), (33, 0, 74, 8, .05)],
     [(46, 0, 30, 5, .38), (20, 0, 42, 6, -.27), (42, 0, 58, 7, .16), (30, 0, 80, 8.5, -.05)], [(20, 0, 34, 5.5, -.35), (44, 0, 38, 5.5, .33), (32, 0, 56, 7.5, .0)]]
for i, p in enumerate(B): put(i * 64, 352, *cluster(64, 96, p))
for i, (l, w) in enumerate(((58, 5), (52, 6), (46, 4.4))): put(256 + i * 32, 352, *cluster(32, 64, [(16, 2, l, w, 0)]))

# ---- lightning: a broken line with branches
def draw(t, m, pts, wd):
    h, w = m.shape; y, x = np.mgrid[0:h, 0:w]; x = x + .5; y = y + .5; d = np.full((h, w), 99.)
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        ex, ey = bx - ax, by - ay; q = np.clip(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey + 1e-6), 0, 1); d = np.minimum(d, np.hypot(x - ax - ex * q, y - ay - ey * q))
    for r, k in ((wd + 1.5, 2), (wd + .65, 4), (wd, 5)):
        b = d < r; b &= ~(m & (t > k)); t[b] = k; m |= b
def jag(a, b, n, amp):
    p = [a, b]
    for _ in range(n):
        q = [p[0]]
        for s, e in zip(p, p[1:]): dx, dy = e[0] - s[0], e[1] - s[1]; k = (random.random() - .5) * amp; q += [((s[0] + e[0]) / 2 - dy * k, (s[1] + e[1]) / 2 + dx * k), e]
        p = q
    return p
for i in range(8):
    t, m = np.zeros((128, 48), int), np.zeros((128, 48), bool); p = [(0, 0)]
    while min(a for a, _ in p) < 5 or max(a for a, _ in p) > 43: p = jag((24 + random.uniform(-9, 9), 1), (24, 126), 5, .5)
    for _ in range(4):
        s = random.choice(p[5:26]); e = (s[0] + random.choice((-1, 1)) * random.uniform(8, 17), s[1] + random.uniform(14, 30)); draw(t, m, jag(s, (min(46, max(2, e[0])), min(124, e[1])), 3, .7), .15)
    draw(t, m, p, .95); put(i * 48, 448, t, m)
for i in range(12):
    t, m = np.zeros((32, 32), int), np.zeros((32, 32), bool); a0 = random.random() * 6.28
    for k in range(3 if i % 3 else 4): a = a0 + k * 2.1 + random.uniform(-.5, .5); r0, r1 = random.uniform(0, 4), random.uniform(9, 14.5); draw(t, m, jag((16 + math.cos(a) * r0, 16 + math.sin(a) * r0), (16 + math.cos(a) * r1, 16 + math.sin(a) * r1), 3, .8), .25)
    put(i * 32, 128, t, clean(m, 3))

# ---- impacts and dust
for f in range(8):
    u = (f + .5) / 8; x, y = grid(32, 32); dx, dy = x - 16, y - 16; r, a = np.hypot(dx, dy), np.arctan2(dy, dx); t, m = np.zeros((32, 32), int), np.zeros((32, 32), bool)
    for k in range(9):                                                         # ice breaking apart: slivers fly out from the middle
        b = k * .698 + .3 + (k % 3) * .14; c = 3 + (1 - (1 - u) ** 2) * (8.5 + k % 3 * 1.8); q = dx * math.cos(b) + dy * math.sin(b) - c; s = -dx * math.sin(b) + dy * math.cos(b); L = (5.2 - k % 2 * 1.4) * (1 - u * .72); w = 1.75 * (1 - u * .55)
        z = np.abs(q) / L + np.abs(s) / w < 1; o = grow(z) & ~z & ~m; t[o] = 1; m |= o; t[z] = np.where(s < 0, 5, 3)[z]; m |= z
    if f < 2: z = r < 5 - f * 2; t[z] = 5; m |= z
    put(f * 32, 160, t, m)
    n = noise(a * 1.6 + 9, r * .16 - u * 3) * .6 + noise(dx * .22 + 5, dy * .22 - u * 2) * .4; R = 5 + 6.5 * (1 - (1 - u) ** 2); d = np.minimum(1 - r / R + (n - .5) * .9, (14.6 - r) * .4); hole = np.clip((u - .25) / .75, 0, 1) * 1.15; z = clean((d > 0) & (d < 1.25 - hole + n * .3) & (n > hole * .72 - .12), 5); h0 = d * 1.2 - u * .55
    t = np.select([h0 > .62, h0 > .40, h0 > .2, h0 > -.02], [5, 4, 3, 2], 1); o = grow(z) & ~z; put(f * 32, 192, np.where(z, t, 0), z | o)   # fire bursting open
    d = np.full((32, 32), -9.)
    for k in range(6): b = k * 1.05 + .4; e = 2 + 8 * (1 - (1 - u) ** 2); d = np.maximum(d, (4.6 + k % 3) * (1 - u * .75) - np.hypot(dx - math.cos(b) * e, dy * 1.25 - math.sin(b) * e * .55 - u * 3))
    z = clean(d > .3, 4); put(256 + f * 32, 192, np.where(d > 2.6, 4, np.where(d > 1.2, 3, 2)), z)                                  # a puff of dust

# ---- petals and leaves, turning in the air: eight steps of a tumble
def outline(kind, u, v):
    """signed inside-ness of a flat shape in -1..1, and which half or vein it is on"""
    r, a = np.hypot(u, v), np.arctan2(u, v)
    if kind == 0: lobes = np.abs(np.cos(a * 2.5)) ** 1.3; e = .34 + .66 * lobes * (.80 + .2 * np.cos(a)); s = np.where((np.abs(u) < .13) & (v < -.2) & (v > -1.05), .2, e - r); vein = np.minimum(np.abs(np.sin(a * 2.5)), 9) < .22   # maple
    elif kind == 1: s = np.minimum(1 - np.hypot(u * (1.5 - .42 * v), v * .98), np.hypot(u * 1.1, v - 1.08) - .36); vein = np.abs(u) < .12                                           # plum, notched
    elif kind == 2: s = 1 - np.hypot(u * (1.55 - .35 * v), v); vein = v < -.5                                                                                    # wisteria
    elif kind == 3: s = .30 - np.abs(u - .55 * v * v + .22) + .06 * (1 - v * v); s = np.where(np.abs(v) > .98, -1, s); vein = np.abs(u - .55 * v * v + .22) < .1           # spider lily
    elif kind == 4: q = np.hypot(u, v + .45); b = np.arctan2(u, v + .45); s = np.minimum(1.42 - q, (1.02 - np.abs(b)) * q * 1.2); s = np.where((np.abs(u) < .12) & (v > .45), -1, s); s = np.where((np.abs(u) < .12) & (v < -.3) & (v > -1.15), .3, s); vein = (np.abs(b) < .12) | (np.abs(np.abs(b) - .6) < .1)    # ginkgo
    else: s = 1 - np.abs(u) * (1.9 + .8 * v) - np.abs(v) ** 2.2 * .98; vein = np.abs(u) < .11                                                                         # leaf
    return s, vein
SIZE = [6.9, 5.8, 4.9, 6.2, 5.2, 5.6]
for kind in range(6):
    for f in range(8):
        ph = f / 8 * 2 * math.pi; spin = f * .55 + kind; tilt = math.cos(ph); flat = max(.26, abs(tilt)); x, y = grid(16, 16); dx, dy = x - 8, y - 8; c, s = math.cos(spin), math.sin(spin); k = SIZE[kind]
        u, v = (dx * c + dy * s) / k, (-dx * s + dy * c) / (k * flat); ins, vein = outline(kind, u + (0 if flat > .5 else .15 * v * v), v); m = ins > 0; back = tilt < 0
        t = np.where(dx * .5 + dy > 1.2, 4, 3) - (1 if back else 0); t = np.where(ins < .22, t - 1, t); t = np.where(vein, t + (1 if kind in (0, 4) else -1), t); t = np.where((dy < -1.6) & (t > 1), t - 1, t)
        if flat < .5: t = np.where(m, 4 if not back else 2, 0)
        put((kind * 8 + f) % 32 * 16, 224 + (kind * 8 + f) // 32 * 16, np.clip(t, 1, 5), clean(m, 2))

out = np.zeros((H, W, 4), np.uint8); out[..., 0] = out[..., 1] = out[..., 2] = tone * 51; out[..., 3] = mask * 255
Image.fromarray(out).save(os.path.join(os.path.dirname(__file__), '../assets/fx.png'), optimize=True)
if len(sys.argv) > 1:
    hexa = lambda s: [[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in s.split()]
    fire, ice, bolt = hexa('4a0d05 b32608 f0570f ff9a26 ffd75e fff6cf'), hexa('123a68 2a6fb0 58b4e6 9fe2fa d8f7ff ffffff'), hexa('2a1260 5b2ec2 8f5cff bfa0ff e6dcff ffffff')
    pet = [hexa(s) for s in ('5a0f08 8e1f12 d0421c f37a2a ffc36a ffe9b8', '3f6fa8 6ea3d6 a9d4f2 e0f3ff ffffff ffffff', '35206e 5c3cab 8a63d6 b893f2 e0ccff ffffff', '3d0b1e 6e0f2c b01c40 e8406a ff9db0 ffe0e6', '7a540e a8761a dca423 f7cf45 fff0a0 fffbe0', '123f1e 1f6a30 3f9e46 7fce5a c8f59a f0ffd8')]
    pic = np.zeros((H, W, 3), np.uint8); pic[:] = (86, 120, 60)
    for y in range(H):
        for x in range(W):
            if mask[y, x]:
                p = fire if y < 96 or 256 <= y < 352 or (192 <= y < 224 and x < 256) else ice if y < 128 or 160 <= y < 192 or 352 <= y < 448 else bolt if y < 160 or y >= 448 else [(150 + 18 * i, 140 + 18 * i, 115 + 18 * i) for i in range(6)] if y < 224 else pet[((y - 224) // 16 * 32 + x // 16) // 8]
                pic[y, x] = p[tone[y, x]]
    Image.fromarray(pic).resize((W * 3, H * 3), Image.NEAREST).save(sys.argv[1])
