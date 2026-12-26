"""The band of the fire and the water mage (1024 x 216): whale, dying sun, ice lance, frozen block, volcano, curtain of fire, great wave, blast, fireball, heart of flame, carp of water, sea.
Cells: whale 0,0 112x80 x4 (swims x2, ice, broken ice) | sun 448,0 72x72 x6 (burns x4, goes out, out) | lance 880,0 16x64 x3 | ice block 928,0 48x56 x2 | frozen sea 928,56 48x24 x2
volcano 0,80 104x72 (rock, then its fire x3) | curtain 416,80 32x64 x8 | great wave 672,80 64x64 x4 | block breaks 928,80 48x56 x2 | splinter 928,136 16x16 x4
blast 0,152 64x64 x6 | fireball 384,152 32x48 x4 | heart 512,152 32x48 x6 | carp 704,152 40x32 x6 | sea 704,184 48x24 x4 | arch of fire 896,184 40x32 x3 | lava bomb 944,152 16x16 x4 | snowflake 944,168 16x16 x2 | splash 384,200 32x16 x4 | drop 512,200 16x16 x4"""
import math
import numpy as np

TAU = math.pi * 2
def blob(d, *steps):       # tone by how deep inside
    t = np.zeros(d.shape, int)
    for k, q in steps: t = np.where(d > q, k, t)
    return t
def segd(x, y, a, b): dx, dy = b[0] - a[0], b[1] - a[1]; q = np.clip(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy + 1e-6), 0, 1); return np.hypot(x - a[0] - dx * q, y - a[1] - dy * q)
def facets(K, x, y, n, box, seed):       # which splinter a pixel belongs to (its light, 0..1), and whether it lies on the edge between two
    r = np.random.default_rng(seed); px, py = r.uniform(0, box[0], n), r.uniform(0, box[1], n); d = np.stack([np.hypot(x - a, (y - b) * .8) for a, b in zip(px, py)]); i = d.argmin(0); s = np.sort(d, 0); lit = r.random(n); return lit[i], s[1] - s[0] < .9

# ---- fire
def curtain(K, f):       # a sheet of fire that burns on and on: eight frames in a circle
    x, y = K.grid(32, 64); u = f / 8; d = np.full((64, 32), -9.)
    for cx, wd, ht, ph, sp in ((15, 8.5, 60, 0, 1), (6.5, 6, 44, 2.1, 1), (25, 6.2, 49, 4.0, 1), (11, 5, 34, 5.2, 2), (21, 5, 31, 1.2, 2)):
        h = ht * (1 + .07 * math.sin(u * TAU * sp + ph)); v = y / h; sway = np.sin(v * 5 - u * TAU + ph) * v * wd * .62; d = np.maximum(d, 1 - np.abs(x - cx - sway) / (wd * np.clip(v * 6 + .7, 0, 1) * np.clip(1 - v, 0, 1) ** .62 + .01) - (v > 1) * 9)
    n = lambda q: K.noise(x * .21 + 3, y * .12 - q * 5 + 40) * .65 + K.noise(x * .40 + 9, y * .22 - q * 5 + 11) * .35
    e = d - (n(u) * (1 - u) + n(u - 1) * u - .42) * 1.15 - .12 * (y / 64); m = K.clean(e > .02, 6); heat = e * 1.05 + .42 * (1 - y / 46); t = np.where(m, np.maximum(1, blob(heat, (1, -9), (2, .24), (3, .50), (4, .80), (5, 1.12))), 0); return K.outline(t, m)
def blast(K, f):       # the ball of fire bursts: a hot core, clouds of fire that push outwards, a hole in the middle, torn rags of smoke
    x, y = K.grid(64, 64); dx, dy = x - 32, y - 30; r = np.hypot(dx, dy); a = np.arctan2(dy, dx); d = np.full((64, 64), -99.); R0 = (6, 14, 19, 22, 24.5, 26)[f]; S = (7, 9.5, 9.5, 8, 5.6, 3.2)[f]
    for i in range(11): q = i * TAU / 11 + .3 * (i % 3) + f * .05; k = .82 + .18 * ((i * 7) % 5) / 4; d = np.maximum(d, S * (.8 + .35 * ((i * 5) % 4) / 3) - np.hypot(dx - math.cos(q) * R0 * k, dy - math.sin(q) * R0 * k))
    if f < 3: d = np.maximum(d, (11, 19, 17)[f] - r)
    if f == 2: d = np.minimum(d, 9 + r * .4)
    if f > 2: d = np.minimum(d, r - (0, 0, 0, 9, 17, 22)[f])
    if f < 2:       # rays
        k = np.abs(((a / TAU * 9 + .2) % 1) - .5) * TAU / 9 * r; d = np.maximum(d, np.where(r < (28, 30)[f], 2.6 * (1 - r / 31) - k, -99))
    n = K.noise(x * .22 + f, y * .22 + 7); d = d - (n - .5) * (1, 3, 4.5, 5.5, 5, 4)[f]; m = K.clean(d > 0, 7); h = d - (dx * .06 - dy * .07) + (5, .4, -.6, -.8, -1.6, -2)[f]; t = blob(h, (1, -99), (2, .9), (3, 2.6), (4, 4.8), (5, 7.6))
    return K.outline(t, m)
def fireball(K, f):       # head up: a burning stone inside a drop of fire with a torn tail
    x, y = K.grid(32, 48); hx, hy = 16, 34; u = f / 4; r = np.hypot(x - hx, y - hy); v = np.clip((hy - y) / 33, 0, 1); d = 11.5 - r
    for ph, w, L in ((0, 9.5, 33), (2.1, 5.5, 26), (4.2, 5.5, 29)): vv = np.clip((hy - y) / L, 0, 1.2); c = np.sin(vv * 6 + u * TAU + ph) * vv * 4 + (0 if ph == 0 else (-4.5 if ph < 3 else 4.5)) * (1 - vv * .4); d = np.maximum(d, np.where((y < hy) & (vv < 1), w * np.clip(1 - vv, 0, 1) ** .75 - np.abs(x - hx - c), -9))
    d = d - (K.noise(x * .3 + 2, y * .2 + f * 1.7) - .5) * 3 * (.3 + v); m = K.clean(d > 0, 5); t = blob(d - v * 3.5, (1, -99), (2, .6), (3, 2.4), (4, 4.6), (5, 7.0)); c = r < 6.8; an = np.arctan2(y - hy, x - hx) + f * TAU / 4; b = np.sin(an * 2 + r * .8) > .2; t = np.where(c, np.where(r > 5.6, 5, np.where(b, 4, 2)), t); t = np.where((r < 2.4), 5, t); return K.outline(t, m)
def heart(K, f):       # catches fire, beats twice, goes up in flames
    x, y = K.grid(32, 48); s = (6.0, 9.2, 11.2, 9.6, 11.8, 10.5)[f]; X, Y = (x - 16) / s, (y - 15) / s + .08; q = (X * X + Y * Y - 1) ** 3 - X * X * Y ** 3; hm = q < 0; d = np.full(x.shape, -9.); H = (10, 17, 24, 21, 27, 30)[f]
    for cx, w, k, ph in ((0, 7, 1, 0), (-6.5, 4.8, .66, 2), (6.5, 4.8, .74, 4)): v = (y - 15) / (H * k + 1); c = 16 + cx * s / 11 + np.sin(v * 4 - f * 1.6 + ph) * 3 * v; d = np.maximum(d, np.where((v > -.2) & (v < 1), w * np.clip(1 - v, 0, 1) ** .7 - np.abs(x - c), -9))
    d -= (K.noise(x * .3, y * .22 - f * 2.1 + 30) - .45) * 3 + np.clip(17 + (x - 16) ** 2 * .05 - y, 0, 9) * .9 * (f == 5); fm = K.clean(d > 0, 5); t = np.where(fm, blob(d, (1, -99), (2, 1.2), (3, 3), (4, 5)), 0); m = fm
    if f < 5: e = np.minimum(1, -q); lit = -X * .6 + Y * .7; t = np.where(hm, np.where(lit > .52, 4, np.where(lit > -.15, 3, np.where(lit > -.65, 2, 1))), t); t = np.where(hm & (np.hypot(X + .42, Y - .46) < .2), 5, t); rim = hm & (K.grow(~hm)); t = np.where(rim, 1, t); m = m | hm
    else: rim = hm & K.grow(K.grow(~hm)) & (K.noise(x * .4, y * .4) > .42); t = np.where(rim, 3, np.where(hm & ~fm, 0, t)); m = K.clean(np.where(hm, rim | fm & (y > 17), fm), 4)
    return K.outline(t, m)
def volcano(K):       # the mountain of rock, and three pictures of the fire that runs down it
    x, y = K.grid(104, 72); X = x - 52; rimy = 58 + 2.2 * np.sin(x * .55) + 1.2 * np.sin(x * 1.3 + 1); w = 13.5 + 37 * np.clip(1 - y / 60, 0, 1) ** 1.45; edge = w + 1.1 * np.sin(y * .42 + np.sign(X)) + (K.noise(x * .02 + 3, y * .3) - .5) * 3; m = K.clean((np.abs(X) < edge) & (y < rimy), 9)
    # ribs of rock run down from the rim; each one is lit on its left side
    s = X / (w + .1); rib = np.sin(s * 9.5 + np.sin(y * .16) * .9 + (K.noise(x * .12, y * .12 + 9) - .5) * 2.5); l = -s * 1.15 + rib * .55 + (K.noise(x * .33 + 5, y * .33) - .5) * .9; t = blob(l, (0, -9), (1, -.55), (2, .45), (3, 1.25)); t = np.where((y > rimy - 2.4) & (l > -.3), 3, t); t = np.where((np.abs(y - 23 - 3 * np.sin(X * .16)) < .7) & (l < .4), 0, t); t = np.where((np.abs(y - 41 - 2 * np.sin(X * .22 + 2)) < .7) & (l < .4), 0, t)
    bowl = ((X / 12.5) ** 2 + ((y - 57) / 4.6) ** 2 < 1); t = np.where(bowl & m, 0, t)
    for bx, by, br in ((9, 4, 6), (95, 4, 6.5), (22, 3, 5), (82, 3, 5.4), (50, 1, 6)):       # boulders at its foot
        b, k = K.ball(x, y, bx, by, br, br * .9); K.over(t, m, b & (y > 0), np.maximum(0, k - 1))
    K.put(0, 80, *K.outline(t, m)); streams = [[(52, 57), (49, 48), (43, 39), (45, 29), (36, 17), (33, 6), (28, 1)], [(60, 57), (63, 47), (62, 37), (71, 25), (73, 12), (79, 2)], [(55, 55), (55, 44), (57, 33), (54, 21), (57, 10)]]
    for f in range(3):
        t, m = np.zeros((72, 104), int), np.zeros((72, 104), bool); b = ((X / 11.5) ** 2 + ((y - 56.5) / 3.8) ** 2 < 1); t[b] = np.where(np.sin(x * .8 + f * 2.1) + np.sin(y * 1.7 - f * 2.1) > .3, 5, 4)[b]; m |= b
        for j, S in enumerate(streams):
            along = 0
            for i, (a, c) in enumerate(zip(S, S[1:])):
                L = math.hypot(c[0] - a[0], c[1] - a[1]); q = np.clip(((x - a[0]) * (c[0] - a[0]) + (y - a[1]) * (c[1] - a[1])) / L ** 2, 0, 1); d = segd(x, y, a, c); wd = (3.0 - .7 * j * .5) + i * .28; pulse = ((along + q * L + (x - S[0][0]) * .25) / 21 - f / 3) % 1; e = d < wd + .9
                k = np.where(d > wd - .2, 1, np.where(d > wd * .62, 2, np.where(pulse < .20, 5, np.where(pulse < .62, 4, 3)))); new = e & (~m | (t < k)); t[new] = k[new]; m |= e; along += L
        for (ax, ay), (cx, cy) in (((34, 30), (28, 20)), ((28, 20), (24, 18)), ((78, 34), (84, 22)), ((84, 22), (83, 15)), ((66, 20), (62, 13))):       # cracks that glow
            d = segd(x, y, (ax, ay), (cx, cy)); e = (d < .8) & ~m; t[e] = (3, 4, 3)[f]; m |= e
        K.put(104 + f * 104, 80, t, m)
def sun(K, f):       # four pictures burn; then it goes dark from within, and at last there is only a ring round nothing
    x, y = K.grid(72, 72); dx, dy = x - 36, y - 36; r = np.hypot(dx, dy); a = np.arctan2(dy, dx); u = f / 4
    if f < 4:
        R0 = 22; fl = np.zeros(x.shape)
        for i, (n, ph, sp, k) in enumerate(((7, 0, 1, 5.5), (11, 1.3, -1, 3.8), (5, 2.2, 1, 3.2))): fl = np.maximum(fl, k * np.maximum(0, np.sin(a * n + ph + sp * u * TAU + (r - R0) * .22)) ** 1.6)
        c = r < R0 + 2.2 + fl * 1.45; b = r < R0; g = K.noise((dx * 1.0) * .17 + 20, dy * .17 + 20 + 0 * f); w = np.sin(dx * .42 + np.sin(dy * .30 + u * TAU) * 1.7) + np.sin(dy * .46 + np.sin(dx * .33 - u * TAU) * 1.7); l = 1 - (r / R0) ** 2 * .9 + w * .20 + (g - .5) * .5 - (dx - dy) * .008
        t = np.where(b, blob(l, (2, -9), (3, .12), (4, .46), (5, .92)), np.where(r < R0 + 1.6, 1, np.where(r < R0 + 1.8 + fl * .8, 4, 3))); t = np.where(c & ~b & K.grow(~c), 2, t); return K.outline(t, K.clean(c, 4))
    R0 = (20, 15)[f - 4]; fl = np.maximum(0, np.sin(a * 6 + .7)) ** 3 * (6, 3)[f - 4] + np.maximum(0, np.cos(a * 2)) ** 14 * (4, 0)[f - 4]; c = r < R0 + (3.2, 2.6)[f - 4] + fl * np.clip(1.2 - (r - R0) / 26, 0, 1); b = r < R0; cr = np.minimum(np.abs(np.sin(a * 2.5 + r * .22 + K.noise(x * .15, y * .15) * 3)) * r * .32, 9)
    if f == 5: c |= (np.abs(dy) < 3.2 * np.clip(1 - np.abs(dx) / 34, 0, 1)) | (np.abs(dx) < 2.6 * np.clip(1 - np.abs(dy) / 27, 0, 1))
    t = np.where(b, np.where((cr < .9) & (f == 4), 4, np.where((cr < 2) & (f == 4), 2, np.where(r > R0 - 2.5, 1, 0))), np.where(r < R0 + 1.5, 5, 4)); return K.outline(t, c)
def arch(K, f):       # an arch of fire that leaps from the rim of the sun and tears
    x, y = K.grid(40, 32); H, w, hole = ((14, 3.4, 0), (24, 3.6, 0), (28, 2.6, 1))[f]; e = np.hypot((x - 20) / 14, np.maximum(0, y) / H); d = w - np.abs(e - 1) * 14 - (K.noise(x * .3, y * .3 + f * 3) - .5) * 3
    if hole: d = np.where(np.abs(x - 22) < 5 + (y - 20) * .2, -9, d)
    m = K.clean(d > 0, 4); return K.outline(blob(d, (1, -9), (3, .7), (4, 1.7), (5, 2.8)), m)

# ---- water and ice
def spine(P, n=90):       # a smooth line through some points: places and directions
    P = np.array(P, float); u = np.linspace(0, len(P) - 1, n); i = np.clip(u.astype(int), 0, len(P) - 2); q = (u - i)[:, None]; g = lambda j: P[np.clip(j, 0, len(P) - 1)]; a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); C = .5 * (2 * b + (c - a) * q + (2 * a - 5 * b + 4 * c - d) * q ** 2 + (3 * b - a - 3 * c + d) * q ** 3); D = np.gradient(C, axis=0); return C, D / np.linalg.norm(D, axis=1)[:, None]
def along(x, y, C, D):       # for every pixel: how far along the line (0..1) and how far to its left
    d = (x[..., None] - C[:, 0]) ** 2 + (y[..., None] - C[:, 1]) ** 2; i = d.argmin(-1); dx, dy = x - C[i, 0], y - C[i, 1]; return i / (len(C) - 1), D[i, 0] * dy - D[i, 1] * dx, D[i, 0] * dx + D[i, 1] * dy
def whale(K, f):       # leaps to the right, its back arched; f 2 = the same whale of ice, 3 = that breaks
    x, y, t, m = K.new(112, 80); k = 1 if f == 1 else 0; C, D = spine([(17, 14 + k * 2), (29, 26), (46, 39), (65, 48), (84, 52), (101, 49)]); s, v, e = along(x, y, C, D); W = np.interp(s, [0, .12, .3, .5, .7, .85, .95, 1], [2.2, 3.2, 7.5, 12, 14.5, 13, 9, 4]); up, dn = W * .86, W * 1.06
    for a, b, c in (((17, 15 + k * 2), (3, 25 + k * 3), 4.2), ((17, 15 + k * 2), (14, 1 + k), 4.2)):        # the two halves of its tail
        dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy); q = ((x - a[0]) * dx + (y - a[1]) * dy) / L; p = ((x - a[0]) * dy - (y - a[1]) * dx) / L - (q / L - .5) ** 2 * 5 + 1; b2 = (q > -2) & (q < L) & (np.abs(p) < c * np.clip((L - q) / L * 2.2, 0, 1) ** .6 * np.clip(q / L * 1.6 + .45, 0, 1)); K.over(t, m, b2, np.where(p > .6, 3, np.where(p > -2, 2, 1)))
    b = np.where(v > 0, v < up, -v < dn) & (np.abs(e) < 2.5); n = v / W; belly = n < -.12 + .16 * np.sin(s * 5); l = np.where(belly, np.where(np.abs(((-n * W + s * 3) % 3.1) - 1.5) < .75, 3, 5), np.where(n > .58, 4, np.where(n > .22, 3, np.where(n > .02, 2, 1)))); l = np.where(belly & (s < .42), np.where(n < -.55, 2, 3), l); K.over(t, m, b, l)
    K.over(t, m, (segd(x, y, (45, 50), (41, 55)) < 2.6 - (y - 48) * .22) & (v > up - 1), 3)      # fin on its back
    mouth = (np.abs(n + .10 - (s - .86) * .9) < .075) & (s > .74); t[mouth & b] = 0; ey = np.hypot(x - 84.5, y - 48.5); t[ey < 1.9] = 5; t[ey < 1.1] = 0
    for i in range(5): t[(np.hypot(x - (74 + i * 6.2), y - (60.5 + (i % 2) * 1.6 - i * i * .22)) < .9) & b] = 5     # knots on its head
    F = [(72, 40), (64, 28 - k * 3), (54 - k * 2, 16 - k * 2)]; C2, D2 = spine(F, 40); s2, v2, e2 = along(x, y, C2, D2); b = (np.abs(v2) < np.interp(s2, [0, .4, .8, 1], [4.2, 5, 3.6, 1])) & (np.abs(e2) < 2); K.over(t, m, b, np.where(v2 < -1.6, 4, np.where(v2 < 1.4, 3, 1)))      # the long flipper
    if f < 2:
        for i in range(20): q = i * .37 + k * .2; px, py = 14 + (i * 37 % 84), 6 + (i * 23 % 30) - k * 3; g = (np.hypot(x - px, (y - py) * .7) < 1.2) & ~m & ~K.grow(m); t[g] = 4 if i % 3 else 5; m |= g        # water runs off it
        return t, m
    lit, ed = facets(K, x, y, 46, (112, 80), 12); q = m & (t > 0); t2 = np.clip(np.round(t * .55 + lit * 2.6 + .5), 1, 5).astype(int); t2 = np.where(ed, np.where(lit > .5, 5, 2), t2); t = np.where(q, np.where(belly & (np.abs(e) < 2) & ed, 2, t2), t); t[(ey < 1.7)] = 0
    for i, (px, h) in enumerate(((30, 12), (37, 8), (50, 9), (62, 7), (76, 11), (85, 8), (93, 10))):       # icicles hang from its belly
        yy = y[:, 0]; col = m[:, px]; low = yy[col].min() if col.any() else 20; b = (np.abs(x - px - .5) < 2.4 * np.clip((y - low + h) / h, 0, 1)) & (y > low - h) & (y < low + 1); K.over(t, m, b & ~m, np.where(x < px + .5, 5, 3))
    if f == 3:
        _, e1 = facets(K, x, y, 15, (112, 80), 21); lit3, _ = facets(K, x, y, 15, (112, 80), 21); gap = K.grow(e1); t[gap & m] = 0; m &= ~(e1 & (lit3 > .35)); t[K.grow(gap) & ~gap & m] = 5
    return K.outline(np.where(m, t, 0), m) if f == 3 else (t, m)
def lance(K, f):       # point up: a long blade of ice on a twisted shaft, a gleam runs up it
    x, y, t, m = K.new(16, 64); X = x - 8
    K.over(t, m, (np.abs(X) < 1.5) & (y > 2) & (y < 34), np.where(((y + X * 1.6) % 6) < 2.4, 4, np.where(X < 0, 3, 2)))
    for yy, w in ((29, 6.6), (33, 5)): K.over(t, m, (np.abs(X) < w) & (y > yy + np.abs(X) * .8 - 2) & (y < yy + np.abs(X) * .95 + 1.6), np.where(X < 0, 4, 2))
    w = np.where(y < 40, 2.2 + (y - 31) * .22, 4.2 * np.clip((62.5 - y) / 22.5, 0, 1) ** .8); b = (np.abs(X) < w) & (y > 31); K.over(t, m, b, np.where(np.abs(X + .4) < .6, 5, np.where(X < 0, 4, np.where(X > w - 1.3, 1, 2)))); g = m & (t > 0) & (np.abs(y + X * .8 - (12, 32, 52)[f]) < 3); t[g] = 5; K.over(t, m, (np.abs(X) + np.abs(y - 3) < 3), np.where(X < 0, 5, 3)); return t, m
def block(K, f):       # the ice that closes round a foe: 0, 1 a gleam wanders over it; 2 cracks; 3 falls apart
    x, y = K.grid(48, 56); P = [(8, 1), (3, 18), (8, 40), (18, 54), (31, 50), (42, 41), (45, 16), (40, 1)]; m = K.poly(x, y, P); t = np.full(x.shape, 2); L = x + (y - 28) * .22
    t = np.where(L < 14, 3, np.where(L < 32, 2, 1)); t = np.where(y > 43 + np.abs(x - 22) * .1, 4, t); t = np.where((np.abs(L - 14) < .7) & (y < 44), 5, t); t = np.where((np.abs(L - 32) < .7) & (y < 44), 3, t); t = np.where(np.abs(y - 43.5 - np.abs(x - 22) * .1) < .7, 5, t); t = np.where((np.abs(L - 8) < .6) & (y > 9) & (y < 27), 4, t); t = np.where((np.abs(L - 25.5) < 1) & (np.abs(y - 30) < 6), 3, t)
    g = (np.abs(x + y - (38, 62)[f % 2]) < 3) | (np.abs(x + y - (38, 62)[f % 2] - 6.5) < 1); t = np.where(m & g & (f < 2), np.minimum(5, t + 1), t)
    for bx, h, w in ((5, 14, 4), (44, 12, 4), (15, 9, 4), (33, 10, 4)): b = (np.abs(x - bx) < w * np.clip(1 - y / h, 0, 1)) & (y > 0); o = K.grow(b) & ~b; t[o & m] = 0; m |= o; t[o & ~b] = 0; t[b] = np.where(x < bx, 5, 3)[b]; m |= b
    if f > 1:
        lit, e = facets(K, x, y, 12, (48, 56), 3); t[e & m] = 5 if f == 2 else 0
        if f == 3:       # every piece slides away from the middle
            T, M = np.zeros_like(t), np.zeros_like(m); r = np.random.default_rng(3); px, py = r.uniform(0, 48, 12), r.uniform(0, 56, 12); i = np.stack([np.hypot(x - a, (y - b) * .8) for a, b in zip(px, py)]).argmin(0)
            for j in range(12): dx, dy = int(round((px[j] - 24) * .28)), int(round((py[j] - 24) * .22)) - 3; q = (i == j) & m & ~e; a = np.roll(np.where(q, t, 0), (-dy, dx), (0, 1)); b = np.roll(q, (-dy, dx), (0, 1)); T = np.where(b, a, T); M |= b
            M &= (x > 1) & (x < 47) & (y > 0) & (y < 55); return K.outline(T, K.clean(M, 9))
    return K.outline(np.where(m, t, 0), m)
def wave(K, f):       # the great wave, seen from its side, breaking to the right: stripes run up its back, the crest ends in claws of foam
    x, y, t, m = K.new(64, 64); u = f / 4; cx, cy = 45, 25; r = np.hypot(x - cx, (y - cy) * 1.02); a = np.arctan2(y - cy, x - cx); R1, R2 = 15.5, np.interp(a, [-3.15, .2, .75, 1.6, 2.4, 3.15], [44, 17, 24, 31, 34, 40]); b = (r > R1) & (r < R2) & ((a > .42) | (a < -2.2)); foot = (y < 8 + 2.5 * np.sin(x * .33 - u * TAU)) & (x < 60) & (x > 1); back = (x < cx) & (y < 11 + (x + 3) ** 1.22 * .62) & (r > R1) & ((r < R2) | (a < -2.2) | (a > 2.8)); b = (b & (y < 12 + (x + 3) ** 1.25 * .66)) | back | foot
    q = (r - R1) / np.maximum(1, R2 - R1); s = (q * 3.6 + a * .55 - u + 20) % 1; k = np.where(s < .26, 1, np.where(s < .72, 2, 3)); k = np.where(q < .10, 4, k); k = np.where(foot & (y < 6), np.where(((x * .16 + u * 1.0 + y * .1) % 1) < .35, 4, 2), k); K.over(t, m, b, k)
    ft, fm = np.zeros_like(t), np.zeros_like(m)       # foam along the crest: one mass of lumps, big and small
    for i in range(19):
        q = i / 18; an = 2.66 - q * 2.2; rr = np.interp(an, [.2, .75, 1.6, 2.4, 3.15], [19, 24, 31, 34, 40]) - .5; px, py = cx + math.cos(an) * rr, cy + math.sin(an) * rr; w = (1.7 + 2.9 * q) * (1.15 if i % 2 else .8) * (1 + .14 * math.sin(i * 2.4 + u * TAU)); bb, kk = K.ball(x, y, px + .8 * math.sin(i * 1.7 + u * TAU), py - (1.5 if i % 2 else 0), w); ft[bb] = np.where(kk > 2, 5, np.where(kk > 1, 4, 3))[bb]; fm |= bb
    K.over(t, m, fm, ft)
    for i, (px, py, L) in enumerate(((59, 40, 9), (55, 37.5, 7), (61, 45, 7), (50.5, 40, 5))):       # claws
        e = (px + 1.5 + math.sin(u * TAU + i), py - L); d = segd(x, y, (px, py), e); w = 2.3 * np.clip((y - e[1]) / L, .1, 1); bb = d < w; K.over(t, m, bb & (x < 63), np.where(x < px, 5, 4))
    for i in range(9): px, py = 34 + (i * 11 + f * 5) % 28, 42 + (i * 7 + f * 3) % 20; g = (np.abs(x - px) < 1) & (np.abs(y - py) < 1) & ~m & ~K.grow(m); t[g] = 5; m |= g      # spray
    ft, fm = np.zeros_like(t), np.zeros_like(m)       # foam where it runs
    for i in range(7): bb, kk = K.ball(x, y, 33 + i * 4.3, 3.6 + 1.5 * math.sin(i * 2 + u * TAU), 2.6 + 1.3 * (i % 2)); bb &= y > 0; ft[bb] = np.where(kk > 2, 5, np.where(kk > 1, 4, 3))[bb]; fm |= bb
    K.over(t, m, fm, ft)
    return t, m
def sea(K, f):       # a low swell, as it runs over the field
    x, y, t, m = K.new(48, 24); u = f / 4 * TAU; c = np.sin((x - 24) / 24 * 1.57 + 1.57); h = 1 + c * (12 + 2.5 * np.sin(x * .34 + u) + 1.5 * np.sin(x * .7 - u)); b = (y < h) & (h > 2); d = h - y; k = np.where(d < 1.7, 5, np.where(d < 3.1, 4, np.where(((d + np.sin(x * .3 + u) * 1.8) % 5) < 1.5, 3, np.where(d < 8, 2, 1)))); K.over(t, m, b, k)
    ft, fm = np.zeros_like(t), np.zeros_like(m)
    for i in range(8): px = 7 + i * 4.8 + math.sin(u + i) * 1.2; py = 1 + math.sin(px / 48 * math.pi) * 13.4 + math.sin(u + i * 2); bb, kk = K.ball(x, y, px, py, 1.7 + 1.2 * ((i * 3 + f) % 4 > 1)); bb &= y > 0; ft[bb] = np.where(kk > 1, 5, 4)[bb]; fm |= bb
    K.over(t, m, fm, ft)
    return t, m
def frozen(K, f):       # the same swell the moment it stands still: sharp teeth and flat faces; 1 = cracked
    x, y, t, m = K.new(48, 24)
    for px, h, w, le in ((8, 9, 6, -2), (39, 11, 6.5, 3), (17, 16, 7, -2), (31, 18, 7.5, 2), (24, 22, 7, 1)): q = np.clip(y / h, 0, 1); c = px + le * q; b = (np.abs(x - c) < w * (1 - q) ** .8) & (y < h); K.over(t, m, b, np.where(np.abs(x - c + 1) < .6, 5, np.where(x < c - 1, 4, np.where(x > c + w * (1 - q) * .5, 2, 3))))
    if f: _, e = facets(K, x, y, 9, (48, 24), 8); t[e & m] = 0; t[K.grow(e) & ~e & m & (t > 2)] = 5
    return t, m
def carp(K, f):       # a carp made of water swims to the right
    x, y, t, m = K.new(40, 32); u = f / 6 * TAU; X = np.linspace(9, 36, 60); A = 3.4 * (1 - (X - 9) / 30) ** 1.2 + .5; C = np.stack([X, 16 + A * np.sin((X - 9) * .22 + u)], 1); D = np.gradient(C, axis=0); D /= np.linalg.norm(D, axis=1)[:, None]; s, v, e = along(x, y, C, D); W = np.interp(s, [0, .15, .45, .7, .9, 1], [1.4, 2.2, 5.2, 6.0, 4.4, 2.4])
    tx, ty = C[0]; w = math.sin(u + 1) * 2.5
    for a in ((1.5, ty + 7 - w), (2, ty - 6.5 - w), (4.5, ty - w)): d = segd(x, y, (tx + 1, ty), a); K.over(t, m, d < np.interp(x, [1, 5, 11], [2.4, 2.0, 1.2]), np.where(y > ty, 3, 2))      # a tail like a veil
    K.over(t, m, (segd(x, y, (22, C[28][1] + 4), (15, C[28][1] + 9.5)) < 1.8), 3); K.over(t, m, (segd(x, y, (25, C[34][1] - 3), (18, C[34][1] - 10 + w * .6)) < 2), 2)
    b = (np.abs(v) < W) & (np.abs(e) < 1.6); n = v / W; k = np.where(n > .45, 3, np.where(n > -.35, 2, 4)); k = np.where((np.abs(((s * 12) % 2) - 1 - np.abs(n) * .5) < .22) & (s < .74) & (np.abs(n) < .7), 1, k); K.over(t, m, b, k); sp = b & ((np.hypot((s - .52) * 26, v - 2.2) < 3) | (np.hypot((s - .84) * 26, v - 2.6) < 2.2)); t[sp] = 5; hx, hy = C[52]; t[np.hypot(x - hx, y - hy - 1.2) < 1.05] = 0; return t, m
def bits(K):
    for f in range(4):
        a = f * TAU / 4 + .4; x, y, t, m = K.new(16, 16); b, k = K.ball(x, y, 8, 8, 5.4); b &= np.hypot(x - 8, y - 8) < 5.6 + .7 * np.sin(np.arctan2(y - 8, x - 8) * 4 + a); c = np.abs((x - 8) * math.cos(a) + (y - 8) * math.sin(a) + np.sin(y + a)) < 1.0; K.over(t, m, b, np.where(c, 5, np.maximum(1, k - 1))); t[K.grow(c) & ~c & b] = 3; K.put(944 + f * 16, 152, t, m)      # lava bomb
        x, y, t, m = K.new(16, 16); L, w = ((13, 3.2), (10, 3.8), (12, 2.4), (8, 3))[f]; tt, mm = K.turn(16, 16, f * .9 + .3, lambda u, v: (np.where(u < -.4, 4, np.where(u < .5, 5, 2)), (np.abs(u) < w * np.clip(1 - np.abs(v) / (L / 2 + 1), 0, 1) + .2) & (np.abs(v) < L / 2))); K.put(928 + f * 16, 136, *K.outline(tt, mm))      # splinter of ice
        x, y, t, m = K.new(32, 16); H = (5, 11, 10, 4)[f]
        for i in range(5): q = (i - 2) / 2; a0 = (16 + q * 2, 0); a1 = (16 + q * (5, 9, 13, 14)[f], H * (1 - .35 * abs(q)) + 1); d = segd(x, y, a0, a1); b = d < (1.8, 1.7, 1.2, .8)[f]; b &= (f < 2) | (np.hypot(x - 16, y) > (0, 0, 6, 9)[f]); K.over(t, m, b, np.where(y > a1[1] - 1.6, 5, np.where(y > a1[1] * .5, 4, 2)))
        b = (((x - 16) / (6, 10, 13, 15)[f]) ** 2 + ((y - 1) / 2.4) ** 2 < 1); K.over(t, m, b, np.where(y > 2, 4, 2)); K.put(384 + f * 32, 200, t, m)       # splash
        x, y, t, m = K.new(16, 16); r = (3.6, 4.2, 3.4, 2)[f]; b = np.hypot(x - 8, (y - 6)) < r; b |= (np.abs(x - 8) < r * np.clip(1 - (y - 6) / (r * 2.1), 0, 1)) & (y >= 6); K.over(t, m, b, np.where(x - 8 < -.6, 4, 2)); t[np.hypot(x - 7, y - 5.5) < 1.2] = 5; K.put(512 + f * 16, 200, t, m)       # drop
    for f in range(2):
        x, y = K.grid(16, 16); dx, dy = x - 8, y - 8; m = np.zeros((16, 16), bool)
        for i in range(3): a = i * TAU / 6 + f * .52; q = np.abs(dx * math.cos(a) + dy * math.sin(a)); p = np.abs(-dx * math.sin(a) + dy * math.cos(a)); m |= (p < .75) & (q < 6.4) | (np.abs(p - np.abs(q - 3.4)) < .55) & (q > 3.3) & (q < 5.4)
        K.put(944 + f * 16, 168, np.where(np.hypot(dx, dy) < 3, 5, 4), m)

def draw(K):
    for f in range(4): K.put(f * 112, 0, *whale(K, f)); K.put(672 + f * 64, 80, *wave(K, f)); K.put(704 + f * 48, 184, *sea(K, f)); K.put(384 + f * 32, 152, *fireball(K, f))
    for f in range(6): K.put(448 + f * 72, 0, *sun(K, f)); K.put(f * 64, 152, *blast(K, f)); K.put(512 + f * 32, 152, *heart(K, f)); K.put(704 + f * 40, 152, *carp(K, f))
    for f in range(3): K.put(880 + f * 16, 0, *lance(K, f)); K.put(896 + f * 40, 184, *arch(K, f))
    for f in range(2): K.put(928 + f * 48, 0, *block(K, f)); K.put(928 + f * 48, 80, *block(K, f + 2)); K.put(928 + f * 48, 56, *frozen(K, f))
    for f in range(8): K.put(416 + f * 32, 80, *curtain(K, f))
    volcano(K); bits(K)
