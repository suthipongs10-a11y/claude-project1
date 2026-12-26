"""Draws assets/fx.png: the flames, ice crystals, lightning and dust that strikes bring out of the ground.
Red = tone 0..5 (looked up in a colour ramp per aura at run time), alpha = shape. 32 pixels per metre, like the characters.
The upper 512 rows are drawn here. Below them every class has a band of 216 rows for the skills of its ways, drawn by tools/fx/<name>.py.
    python3 tools/bake_fx.py [preview.png] [--out fx.png] [--only name]"""
import argparse, importlib.util, math, os, random
import numpy as np
from PIL import Image

W, H = 1024, 2048
BANDS = {'knight': 512, 'mage_a': 728, 'mage_b': 944, 'archer': 1160, 'priest': 1376, 'assassin': 1592, 'merchant': 1808}; BAND = 216      # name: its first row
HERE = os.path.dirname(os.path.abspath(__file__))
AP = argparse.ArgumentParser(); AP.add_argument('preview', nargs='?'); AP.add_argument('--out', default=os.path.join(HERE, '../assets/fx.png')); AP.add_argument('--only'); ARG = AP.parse_args()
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
for f in range(10): put(f * 48, 192, *flame(48, 96, (f + .6) / 10, 9, [(0, 11, 1, 0), (-8, 6.5, .70, 2), (8, 6, .58, 4), (3, 6, .82, 1)], 86))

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
for i, p in enumerate(B): put(i * 64, 288, *cluster(64, 96, p))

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
    draw(t, m, p, .95); put(i * 48, 384, t, m)
for i in range(12):
    t, m = np.zeros((32, 32), int), np.zeros((32, 32), bool); a0 = random.random() * 6.28
    for k in range(3 if i % 3 else 4): a = a0 + k * 2.1 + random.uniform(-.5, .5); r0, r1 = random.uniform(0, 4), random.uniform(9, 14.5); draw(t, m, jag((16 + math.cos(a) * r0, 16 + math.sin(a) * r0), (16 + math.cos(a) * r1, 16 + math.sin(a) * r1), 3, .8), .25)
    put(i * 32, 128, t, clean(m, 3))

# ---- a puff of dust
for f in range(8):
    u = (f + .5) / 8; x, y = grid(32, 32); dx, dy = x - 16, y - 16; d = np.full((32, 32), -9.)
    for k in range(6): b = k * 1.05 + .4; e = 2 + 8 * (1 - (1 - u) ** 2); d = np.maximum(d, (4.6 + k % 3) * (1 - u * .75) - np.hypot(dx - math.cos(b) * e, dy * 1.25 - math.sin(b) * e * .55 - u * 3))
    put(f * 32, 160, np.where(d > 2.6, 4, np.where(d > 1.2, 3, 2)), clean(d > .3, 4))

# ---- pieces of the other classes
def art(rows):
    m = np.array([[ch != '.' for ch in r] for r in rows]); return np.array([[int(ch) if ch.isdigit() else 0 for ch in r] for r in rows]), m
def outline(t, m): o = grow(m) & ~m; return np.where(m, t, 0), m | o
def turn(w, h, a, f):
    """draws f(u, v) turned by a; u, v run from the centre"""
    y, x = np.mgrid[0:h, 0:w]; dx, dy = x + .5 - w / 2, h / 2 - y - .5; c, s = math.cos(a), math.sin(a); return f(dx * c + dy * s, -dx * s + dy * c)
def feather(u, v):       # along v, a little bent
    c = u - .030 * v * v + .6; hw = np.clip(2.9 * np.sqrt(np.clip(1 - ((v - .8) / 6.2) ** 2, 0, 1)), 0, 3); m = (np.abs(c) < hw) | ((np.abs(c) < .6) & (v > -7.2) & (v < 0)); return np.where(np.abs(c) < .6, 5, np.where(c < 0, 4, 3)), m
def leaf(u, v): m = np.abs(u) < 2.5 * np.clip(1 - (v / 5.4) ** 2, 0, 1); return np.where(np.abs(u) < .55, 4, np.where(u < 0, 3, 2)), m
for i in range(4):
    put(320 + i * 16, 0, *outline(*turn(16, 16, i * .8 - .5, feather))); put(320 + i * 16, 16, *outline(*turn(16, 16, i * 1.57 + .5, lambda u, v: leaf(u * (1 + .5 * (i & 1)), v))))
put(384, 0, *outline(*[np.pad(q, 4) for q in art(['...55...', '...55...', '...55...', '55555555', '55555555', '...55...', '...55...', '...55...'])])); put(400, 0, *[np.pad(q, 4) for q in art(['...4....', '...5....', '..454...', '4555554.', '..454...', '...5....', '...4....', '........'])])
for f in range(6):       # a small whirl of wind
    x, y = grid(32, 32); t, m = np.zeros((32, 32), int), np.zeros((32, 32), bool)
    for k in range(5):
        yy = 3 + k * 5.4; r = 3.5 + k * 2.0; ph = f / 6 * 6.283 + k * 1.1; e = ((x - 16 - math.sin(ph * .5) * 1.2) / r) ** 2 + ((y - yy) / (r * .34)) ** 2; an = np.arctan2((y - yy) / .34, x - 16); b = (np.abs(np.sqrt(e) - 1) < 1.0 / r * (1.5 if k < 3 else 1.1)) & (((an - ph) % 6.283) < 3.9); q = ((an - ph) % 6.283) / 3.9; t[b] = np.where(q > .75, 5, np.where(q > .4, 4, 3))[b]; m |= b
    put(320 + f * 32, 32, t, clean(m, 3))
for f in range(4):       # a burning rock from the sky
    x, y = grid(32, 32); d = np.hypot(x - 16, y - 16); an = np.arctan2(y - 16, x - 16); r = 8.6 + 1.3 * np.sin(an * 3 + 1) + .8 * np.sin(an * 5 + 2); m = d < r; a = f * 1.57 + .6; lit = (x - 16) * -.5 + (y - 16) * .7; t = np.where(lit > 3.4, 3, np.where(lit > -1, 2, 1)); cr = np.abs(np.sin((x - 16) * .55 * math.cos(a) + (y - 16) * .55 * math.sin(a) + 1.2 * np.sin(y * .5 + a))) < .22; t = np.where(cr & (d < r - 1), 5, t); put(352 + f * 32, 64, *outline(t, m))
put(320, 64, *outline(*turn(32, 32, .78, lambda u, v: (np.where(np.abs(u) < .7, 5, np.where(u < 0, 4, 2)), (np.abs(u) < np.clip((13 - v) * .32, 0, 1.9)) & (v > -5) | (np.abs(u) < 3.2) & (np.abs(v + 5.6) < .9) | (np.abs(u) < .9) & (v < -5) & (v > -11)))))        # a thrown knife
for f in range(8):       # a tendril of shadow: up, curl, gone
    x, y = grid(32, 32); u = (f + .5) / 8; top = 27 * min(1, u / .35) * (1 - max(0, u - .7) * 2.2); d = np.full((32, 32), -9.); b = np.full((32, 32), 9.)
    for cx, k, sg in ((16, 1, 1), (10, .62, -1), (22, .55, 1)):
        h = max(1, top * k); v = np.clip(y / h, 0, 1.2); cxv = cx + sg * (2.8 * np.sin(v * 3.6 + u * 4) + v ** 3 * 5 * (u + .3)); w = 3.6 * k ** .5 * np.clip(1 - v, 0, 1) ** .6; e = w - np.abs(x - cxv); d = np.where(y < h, np.maximum(d, e), d); b = np.minimum(b, np.where(e > 0, np.abs(x - cxv + sg * w * .55), 9))
    m = clean(d > 0, 4); t = np.where(b < .8, 4, np.where(d > 1.5, 1, 2)); put(256 + f * 32, 96, *outline(t, m))
for f in range(8):       # a shaft of holy light, 24 x 96
    x, y = grid(24, 96); u = (f + .5) / 8; hw = 6.5 * (1 - (1 - min(1, u / .2)) ** 2) * (1 - max(0, (u - .55) / .45) ** 1.3); d = np.abs(x - 12); fade = y / 96; n = noise(x * .6 + 3, y * .10 - f * .9); m = (d < hw) & (n > fade * 1.25 - .42 + u * .1); t = np.where(d < hw * .30, 5, np.where(d < hw * .62, 4, 3)); t = np.where(fade > .62, np.minimum(t, 4), t); base = (np.hypot((x - 12) / 11.5, (y - 2) / 3.6) < 1) & (u < .85); t = np.where(base & ~m, 3, t); put(256 + f * 24, 288, t, clean(m | base, 4))
for i, a in enumerate((-.22, .20, .02, -.40)):       # an arrow left standing
    f = lambda u, v: (np.where(np.abs(v - 9.5) < 2.6, np.where(np.abs(u) < .5, 2, 4), 3), (np.abs(u) < .75) & (v > -14) & (v < 11) | (np.abs(u) < 2.2 - np.abs(v - 9.5) * .25) & (np.abs(v - 9.5) < 2.6)); t, m = turn(16, 32, a, f); put(448 + i % 2 * 16 + 0, 288 + i // 2 * 32, *outline(t, m))
for f in range(4):       # the storm bird, seen from above, flying up the cell; layers of feathers on an arm that folds a little with each beat
    x, y = grid(128, 128); X, Y = np.abs(x - 64), y - 66; t = np.zeros((128, 128), int); m = np.zeros((128, 128), bool); fold = (0, .4, 1, .4)[f]
    def quill(bx, by, an, L, wide, tones, curl=0):       # one feather: root, direction (0 = up the cell, + = outwards), dark rim, light shaft
        global t, m; s_, c_ = math.sin(an), math.cos(an); dx, dy = X - bx, Y - by; v = dx * s_ + dy * c_; w = dx * c_ - dy * s_ + curl * (v / L) ** 2; hw = wide * np.sqrt(np.clip(v / (L * .22), 0, 1)) * np.clip((L - v) / (L * .30), 0, 1) ** .6; q = (v >= 0) & (v < L) & (np.abs(w) <= hw)
        t = np.where(q, np.where((np.abs(w) > hw - 1) & (w > 0), tones[0], np.where(np.abs(w) < .6, tones[2], tones[1])), t); m |= q
    for k, (an, L) in enumerate(((.50, 32), (.27, 41), (0, 46))):       # tail plumes, each ending in an eye
        ex, ey = 1.5 + L * math.sin(an), -12 - L * math.cos(an); quill(1.0 if k < 2 else 0, -10, math.pi - an, L, 2.2, (1, 2, 4)); r = np.hypot(X - ex, (Y - ey) * .8); q = r < 3.2; t = np.where(q, np.where(r < 1.6, 5, 3), t); m |= q
    arm = lambda u: (4 + 29 * u * (1 - .30 * fold), 8 + 17 * math.sin(u * 2.3) * (1 - .35 * fold) - 3 * u)
    for k in range(13):      # flight feathers: the outer ones reach out, the inner ones hang back
        u = k / 12; bx, by = arm(min(1, u * 1.05)); an = math.pi * (.97 - .42 * u ** 1.6 + .14 * fold * u); quill(bx, by, an, (23 + 8 * u ** 1.2 - 4 * (u > .95)) * (1 - .06 * fold), 3.6, (1, 2 if k % 2 else 3, 4), 3)
    for k in range(9):       # coverts
        u = k / 8; bx, by = arm(u); quill(bx, by + 1, math.pi * (.95 - .38 * u ** 1.5 + .10 * fold * u), 11 + 3 * u, 3.0, (2, 3, 4), 1)
    for k in range(60):      # leading edge
        bx, by = arm(k / 59); q = np.hypot(X - bx, Y - by) < 2.3 - 1.1 * k / 59; t = np.where(q, np.where(Y > by + .3, 5, 4), t); m |= q
    q = np.hypot(X / 7, (Y + 1) / 17) < 1; t = np.where(q, np.where(np.abs(((Y + X * .8) % 5) - 2.5) > 1.9, 2, np.where(X < 2, 4, 3)), t); m |= q
    for an, L in ((.9, 12), (.5, 14)): quill(2, 24, math.pi - an, L, 1.6, (3, 4, 5))       # crest
    q = np.hypot(X / 4.6, (Y - 21) / 6.4) < 1; t = np.where(q, np.where(X < 1.4, 4, 3), t); m |= q; q = (X < (34 - Y) * .34) & (Y > 26) & (Y < 34); t = np.where(q, 5, t); m |= q; t = np.where((np.abs(X - 3) < 1) & (np.abs(Y - 23.5) < 1.1), 0, t)
    put(512 + f * 128, 0, *outline(t, m))
for f in range(5):       # wings of light opening behind a shoulder: 96 x 80
    x, y = grid(96, 80); X = np.abs(x - 48); u = (.34, .58, .8, 1.0, .94)[f]; t = np.zeros((80, 96), int); m = np.zeros((80, 96), bool)
    for k in range(9):       # nine feathers fan out from the shoulder, longest on top
        an = math.radians(8 + (k * 13.5 - 34) * (.35 + .65 * u) + 14); L = (41 - k * 2.7 - (k < 2) * (3 - k) * 3) * (.45 + .55 * u); bx, by = 5 + 9 * u * math.cos(math.radians(60 - k * 9)) * (1 - k / 14), 44 - k * 1.6 + 8 * u * (1 - k / 8); s_, c_ = math.sin(math.radians(62) - an), math.cos(math.radians(62) - an); dx, dy = X - bx, y - by; v = dx * c_ + dy * s_; w = -dx * s_ + dy * c_; w = w + (v / 30) ** 2 * 3
        hw = np.clip(3.6 * np.sqrt(np.clip(v / 7, 0, 1)) * np.clip((L - v) / 9, 0, 1) ** .55, 0, 4); b = (v > 0) & (v < L) & (np.abs(w) < hw); t = np.where(b, np.where(np.abs(w) < .7, 5, np.where(w > 0, 4, 3)), t); m |= b
    put(512 + f * 96, 128, *outline(t, m))
# ---- what a merchant throws, pulls and calls, and what a companion brings: coins, a colossal hammer, the cart, the sphere of a catch, a heart, a twinkle
def over(t, m, b, k): o = grow(b) & ~b; t[o] = 0; m |= o | b; t[b] = np.broadcast_to(k, t.shape)[b]
def ball(x, y, cx, cy, rx, ry=None, up=0):       # tones of a round thing lit from the upper left
    u, v = (x - cx) / rx, (y - cy) / (ry or rx); d = u * u + v * v; l = -.56 * u + .64 * v + .53 * np.sqrt(np.clip(1 - d, 0, 1)) + up; return d < 1, 1 + (l > -.1) * 1 + (l > .42) + (l > .84)
def bar(x, y, a, b, r):       # a straight bar from a to b: mask, and the place across it, -1..1
    dx, dy = b[0] - a[0], b[1] - a[1]; q = np.clip(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1); s = ((x - a[0]) * dy - (y - a[1]) * dx) / math.hypot(dx, dy) / r; return np.hypot(x - a[0] - dx * q, y - a[1] - dy * q) < r, s
new = lambda w, h: (*grid(w, h), np.zeros((h, w), int), np.zeros((h, w), bool))
for f in range(6):       # a coin, half a turn in six frames: both sides look the same, so it runs on for ever
    x, y, t, m = new(16, 16); k = (6.4, 5.6, 3.2, 1.1, 3.2, 5.6)[f]; e = (0, .8, 1.3, 0, -1.3, -.8)[f]; face = ((x - 8 + e) / k) ** 2 + ((y - 8) / 6.4) ** 2; b = (face < 1) | (((x - 8 - e) / k) ** 2 + ((y - 8) / 6.4) ** 2 < 1) | (np.abs(x - 8) < abs(e)) & (np.abs(y - 8) < 6.4)
    over(t, m, b, 1 if f != 3 else np.where(x < 8, 4, 2))
    if f != 3:
        u, v = (x - 8 + e) / k, (y - 8) / 6.4; q = face < 1; t[q] = np.where(face > .56, np.where(v - u > -.1, 4, 2), 3)[q]; g = q & (np.abs(x - 8 + e) < max(.8, k * .22)) & (np.abs(y - 8) < 2.8); t[g] = 1; g = q & (face < .95) & (np.abs(v - u * .7 - (.72, .45, .1, 0, -.3, 9)[f]) < .14); t[g] = 5
    put(832 + f * 16, 208, t, m)
for f in range(2):       # a hammer for a giant, head down, 96 x 128; the runes on it breathe
    x, y, t, m = new(96, 128); X = x - 48; s = X / 5
    over(t, m, (np.abs(X) < 5) & (y > 40) & (y < 118), np.where(((y + X * .7) % 9) < 1.6, 1, np.where(s < -.55, 4, np.where(s < .2, 3, np.where(s < .65, 2, 1)))))       # handle, bound with leather
    for yy in (64, 92): b = (np.abs(X) < 6.6) & (np.abs(y - yy) < 2.6); over(t, m, b, np.where(X < -3, 5, np.where(X < 2, 4, np.where(X < 5, 3, 2))))
    b, k = ball(x, y, 48, 118, 8.4); over(t, m, b, k); b, k = ball(x, y, 48, 118, 3.9); over(t, m, b, np.where(k > 2, 5, 4) if f else np.where(k > 3, 5, k + 1))
    over(t, m, (np.abs(X) < 8.6 + np.clip(50 - y, 0, 9) * .9) & (y > 38) & (y < 50), np.where(X < -8, 4, np.where(X < 3, 3, np.where(X < 10, 2, 1))))      # collar
    over(t, m, (np.abs(X) < 33) & (y > 7) & (y < 42), np.where(y > 35, 4, np.where(y < 13, 1, np.where(X + (24.5 - y) * .8 < 0, 3, 2)))); t[(np.abs(X) < 33) & ((np.abs(y - 35) < .6) | (np.abs(y - 13) < .6))] = 0
    for sx in (-1, 1):       # bands with rivets, then the two faces that strike
        b = (np.abs(X - sx * 25) < 3.2) & (y > 5.6) & (y < 43.4); over(t, m, b, np.where(y > 36, 5, np.where(y < 12, 2, np.where(X - sx * 25 < -1, 4, 3))))
        for yy in (17.5, 24.5, 31.5): t[np.hypot(X - sx * 25, y - yy) < 1.3] = 1; t[(np.abs(X - sx * 25 + .5) < .6) & (np.abs(y - yy - .5) < .6)] = 5
        E = np.abs(X); c = np.clip((E - 41) / 4, 0, 1) * 3.4; b = (E > 32) & (E < 45.4) & (X * sx > 0) & (y > 3.4 + c) & (y < 45.6 - c); k = np.where(y > 39.6, 4, np.where(y < 9.4, 1, 3 if sx < 0 else 2)); k = np.where(E > 41.6, np.where(np.abs(y - 24.5) > 16, k, 4 if sx < 0 else 1), k); over(t, m, b, k); t[b & (np.abs(E - 41.6) < .6)] = 0 if sx > 0 else 2; t[b & (np.abs(E - 35.4) < .6)] = 1
    ru = np.abs(np.abs(X) + np.abs(y - 24.5) * 1.05 - 8.6) < .95; ru |= (np.abs(X) < .9) & (np.abs(y - 24.5) < 4.6) | (np.abs(np.abs(X) - (y - 24.5) * .9 - .2) < .8) & (y > 24) & (y < 28.6); ru |= (np.abs(np.abs(X) - 15.4 - np.abs(np.abs(y - 24.5) - 3) * .8) < .8) & (np.abs(y - 24.5) < 6.4)      # runes
    q = grow(ru) & ~ru & (np.abs(X) < 21) & (y > 13.6) & (y < 34.4); t[q] = 0 if f else 1; t[ru] = 5 if f else 4
    g = (np.abs((X + (y - 24.5) * .5) - (-13 if f else 40)) < 1.6) & (np.abs(X) < 33) & (y > 13.6) & (y < 34.4) & (t > 1) & (t < 4); t[g] += 1       # a gleam
    put(512 + f * 96, 208, t, m)
for f in range(2):       # the merchant's cart, full to the brim, pulled to the right; 64 x 48
    x, y, t, m = new(64, 48); over(t, m, (np.abs(x - 14) < 1.4 + np.abs(y - 39.6) * .75) & (y > 38) & (y < 43.4), np.where(x < 14, 4, 2)); b, k = ball(x, y, 14, 31, 7.8, 8.2, .08); over(t, m, b, k); over(t, m, (np.abs(x - 14) < 2.6) & (np.abs(y - 39.5) < .9), np.where(x < 14, 5, 4)); t[(np.abs(x - 14 + (y - 30) * .1) < .6) & (y > 30) & (y < 35)] = 2       # a sack, tied
    s = np.abs(x - 28.5) / (6.4 + 1.2 * np.clip(1 - ((y - 32) / 9) ** 2, 0, 1)); b = (s < 1) & (y > 22) & (y < 42.6); q = (x - 28.5) / 7.6; over(t, m, b, np.where((np.abs(y - 37.6) < 1.1) | (np.abs(y - 28) < 1.1), np.where(q < .1, 5, 3), np.where(np.abs((x - 28.5) % 4) < .9, 1, np.where(q < -.3, 4, np.where(q < .4, 3, 2)))))        # a barrel
    b = (x > 36.4) & (x < 49.6) & (y > 22) & (y < 38.4); r = np.minimum(np.minimum(x - 36.4, 49.6 - x), 38.4 - y); over(t, m, b, np.where(r < 2, np.where(y > 36.4, 5, np.where(x < 40, 4, 3)), np.where(np.abs((x - 37.4) - (y - 25)) < 1.4, 4, 2)))      # a crate
    b, k = ball(x, y, 40.4, 41.6, 3); over(t, m, b, k + 1); b, k = ball(x, y, 46, 41.4, 2.8); over(t, m, b, k)      # fruit on it
    b, l = bar(x, y, (22, 34), (18.6, 46), 1.3); over(t, m, b, np.where(l < 0, 4, 2))       # a roll of cloth
    top = 25.4 + .008 * (x - 30) ** 2; b = (y > 13 - (x - 30) * .02) & (y < top) & (x > 7 - (y - 13) * .18) & (x < 52 + (y - 13) * .18); pl = (y - 13) % 4.8
    b2, l = bar(x, y, (50, 17), (62, 24.4), 1.35); over(t, m, b2, np.where(l < 0, 4, 2)); over(t, m, (np.abs(x - 61.4) < 1.6) & (np.abs(y - 24.4) < 1.6), 5)      # the handle
    over(t, m, b, np.where(pl < .9, 1, np.where(pl > 3.9, 4, 3))); e = b & ((y > top - 2) | (y < 14.6)); t[e] = np.where(y > top - 2, 4, 2)[e]
    for xx in (11.5, 30.5, 48.5): q = b & (np.abs(x - xx) < 1.5); t[q] = np.where(x < xx - .5, 4, np.where(x < xx + .5, 3, 1))[q]; t[b & (np.abs(x - xx) < .6) & ((np.abs(y - 16.5) < .6) | (np.abs(y - 23.5) < .6))] = 5
    for cx in (17.5, 41.5):
        d = np.hypot(x - cx, y - 9.6); a = np.arctan2(y - 9.6, x - cx) + f * math.pi / 8; over(t, m, d < 8.6, 1); q = (d < 6.4); t[q] = 0; sp = q & (np.abs(np.sin(a * 4)) * d < 2.7) & (d > 1); t[sp] = 3; q = (d < 8.6) & (d >= 6.4); t[q] = np.where((y - 9.6) - (x - cx) > 2, 4, np.where((y - 9.6) - (x - cx) > -6, 3, 2))[q]; t[d < 2.5] = 4; t[d < 1.1] = 1
    put(704 + f * 64, 208, t, m)
for f in range(4):       # the sphere a creature is caught in: two arms of light turn inside a shell of glass
    x, y, t, m = new(32, 32); dx, dy = x - 16, y - 16; d = np.hypot(dx, dy); an = np.arctan2(dy, dx); b, k = ball(x, y, 16, 16, 14); over(t, m, b, np.where(d > 12.3, 3, np.where(k > 2, 2, 1)))
    w = ((an - d * .23 + f * math.pi / 4) % math.pi) / math.pi; q = (d < 11.4) & (w < .44 - d * .012); t[q] = np.where(w < .10, 3, np.where(w < .30 - d * .010, 4, 3))[q]; t[d < 3.9] = 4; t[d < 2.6] = 5
    q = (np.abs(d - 11) < 1.1) & (np.abs(an - 2.36) < .52); t[q] = 5; q = (np.abs(d - 11.2) < .9) & (np.abs(an + .80) < .40); t[q] = 4; t[(d > 12.3) & b & (dy - dx > 9)] = 4; t[(d > 12.3) & b & (dy - dx < -9)] = 2
    put(704 + f * 32, 256, t, m)
put(928, 208, *art(['................', '...000....000...', '..04440..04330..', '.04554400443330.', '.04554444443330.', '.04544444333320.', '.04444433333220.', '.03444333332220.', '..034433332220..', '...0333332220...', '....03332220....', '.....032220.....', '......0220......', '.......00.......', '................', '................']))
for f in range(4):       # a twinkle: opens, shines, turns over and closes
    x, y = grid(16, 16); u, v = np.abs(x - 8), np.abs(y - 8); r, c = ((3.6, 0), (7.6, 1.6), (5.6, 3.4), (1.2, 2.4))[f]; s = np.sqrt(np.maximum(u - .5, 0)) + np.sqrt(np.maximum(v - .5, 0)); m = s < math.sqrt(r); q = (np.abs(u - v) < .6) & (u < c + .6) & (c > 0); put(944 + f * 16, 208, np.where((s < math.sqrt(r) * .62) | (u + v < 2.2), 5, 4), m | q)

# ---- the ways: each file has draw(K), and K.put(x, y, tone, mask) counts from the corner of its own band
class Kit:
    def __init__(self, name, top):
        self.name, self.top, self.rng, self.random = name, top, np.random.default_rng(top), random.Random(top)
        for k in ('noise', 'clean', 'grow', 'grid', 'poly', 'flame', 'crystal', 'cluster', 'draw', 'jag', 'art', 'outline', 'turn', 'new', 'over', 'bar', 'ball'): setattr(self, k, globals()[k])
    def put(self, x, y, t, m):
        h, w = m.shape; assert x >= 0 and y >= 0 and x + w <= W and y + h <= BAND, f'{self.name}: {x},{y} {w}x{h} leaves its band'
        assert not mask[self.top + y:self.top + y + h, x:x + w].any(), f'{self.name}: {x},{y} {w}x{h} lies over another picture'; put(x, self.top + y, np.clip(t, 0, 5), m.astype(bool))
for name, top in BANDS.items():
    p = os.path.join(HERE, 'fx', name + '.py')
    if os.path.exists(p) and ARG.only in (None, name): q = importlib.util.spec_from_file_location('fx_' + name, p); mod = importlib.util.module_from_spec(q); random.seed(top); q.loader.exec_module(mod); mod.draw(Kit(name, top))

out = np.zeros((H, W, 4), np.uint8); out[..., 0] = out[..., 1] = out[..., 2] = tone * 51; out[..., 3] = mask * 255
Image.fromarray(out).save(ARG.out, optimize=True)
if ARG.preview:
    hexa = lambda s: [[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in s.split()]
    fire, ice, bolt, gold = hexa('4a0d05 b32608 f0570f ff9a26 ffd75e fff6cf'), hexa('123a68 2a6fb0 58b4e6 9fe2fa d8f7ff ffffff'), hexa('2a1260 5b2ec2 8f5cff bfa0ff e6dcff ffffff'), hexa('5a3106 a8640c e8a21d ffcf4a ffeb9a fffbe6')
    pic = np.zeros((H, W, 3), np.uint8); pic[:] = (86, 120, 60); rows = range(BANDS[ARG.only], BANDS[ARG.only] + BAND) if ARG.only else range(H); tint = {'knight': gold, 'mage_a': fire, 'mage_b': bolt, 'archer': gold, 'priest': gold, 'assassin': bolt, 'merchant': fire}
    for y in rows:
        for x in range(W):
            if mask[y, x]:
                p = tint[[k for k in BANDS if BANDS[k] <= y][-1]] if y > 511 else gold if x > 511 and y > 207 else fire if y < 96 or 192 <= y < 288 else ice if y < 128 or 288 <= y < 384 else bolt if y < 160 or y >= 384 else [(150 + 18 * i, 140 + 18 * i, 115 + 18 * i) for i in range(6)]
                pic[y, x] = p[tone[y, x]]
    Image.fromarray(pic[rows[0]:rows[-1] + 1]).resize((W * 2, len(rows) * 2), Image.NEAREST).save(ARG.preview)
