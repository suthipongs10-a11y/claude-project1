"""The band of the wind, the earth and the souls (arts_mage_b.js). x, y, w, h x frames, counted from the band's corner:
gate 0,0 112x112 | what is seen in it 112,0 48x72 x6 | lightning, a metre at a time 112,72 24x40 x8 | stone plates 304,72 24x24 x4 | clods 304,96 16x16 x6
tornado 400,0 64x104 x5 | the torn-off land 720,0 176x104 | wind blade 896,0 32x32 x4 | winged heels 896,32 40x28 x3 | dragon's head 896,60 56x40 x2
golem 0,112 72x72 x7 | hand 504,112 32x48 x6 | lantern bearer, wailing one 696,112 40x44 x4 +4
soul 0,184 32x32 x4 | chain 128,184 56x28 x4 | stone fang 504,160 36x56 x4 | slab 648,160 40x28 x3 | drum 768,160 28x28 x3 | cloud 872,160 64x40 x2"""
import math
import numpy as np


def draw(K):
    grid, new, over, bar, ball, grow, clean, outline, noise = K.grid, K.new, K.over, K.bar, K.ball, K.grow, K.clean, K.outline, K.noise
    sin, cos, pi = math.sin, math.cos, math.pi

    def hewn(x, y, cx, cy, rx, ry, sd, n=7, a0=0.):       # a boulder with flat sides, lit from the upper left: mask, tones
        r = np.random.default_rng(sd); A = a0 + (np.arange(n) + r.uniform(-.22, .22, n)) / n * 2 * pi; B = r.uniform(.86, 1.02, n); u, v = (x - cx) / rx, (y - cy) / ry
        q = np.stack([(u * cos(a) + v * sin(a)) / b for a, b in zip(A, B)]); i = q.argmax(0); q = q.max(0); lit = np.array([-.62 * cos(a) + .78 * sin(a) for a in A])[i]
        side = np.where(lit > .66, 4, np.where(lit > .12, 3, np.where(lit > -.5, 2, 1))); face = np.where(-u * .8 + v > .42, 3, 2); return q < 1, np.where(q > .66, side, face)

    def crack(t, b, x, y, pts, k=1):       # a thin line along the points, only on what b covers
        for a, c in zip(pts, pts[1:]): m, _ = bar(x, y, a, c, .62); t[m & b] = k

    # ------------------------------------------------------------ wind
    for f in range(4):       # a sickle of wind flying up the cell: a hard bright edge, behind it threads that tear off
        x, y = grid(32, 32); t, m = np.zeros((32, 32), int), np.zeros((32, 32), bool); d0 = np.hypot(x - 16, (y - 12) * .95); d1 = np.hypot(x - 16, (y - 4.6) * .92); b = (d0 < 15) & (d1 > 14.2) & (y > 7); e = 15 - d0
        t[b] = np.where(e < 1.2, 5, np.where(e < 2.3, 4, np.where(e < 4.2, 3, 2)))[b]; m |= b
        for i, (cx, l) in enumerate(((5, 7), (10, 11), (16, 9), (22, 12), (27, 6))):
            top = 25.5 - (cx - 16) ** 2 * .115 - 6; s = (f * 3 + i * 5) % 12; q = (np.abs(x - cx - .5 - .6 * np.sin(y * .5 + f * 1.6 + i)) < .8) & (y < top - s * .35) & (y > top - l + s * .2); t[q & ~m] = np.where(y > top - l * .5, 3, 2)[q & ~m]; m |= q
        K.put(896 + f * 32, 0, *outline(t, clean(m, 4)))
    for f in range(3):       # two small wings, one on each heel
        x, y = grid(40, 28); t, m = np.zeros((28, 40), int), np.zeros((28, 40), bool); X = np.abs(x - 20); up = (.95, .45, -.05)[f]
        for k in range(5):
            a = up + .62 - k * .30; L = (15.5, 14, 12, 9.5, 7)[k]; dx, dy = X - 4.2, y - 9 + k * .7; v = dx * cos(a) + dy * sin(a); w = -dx * sin(a) + dy * cos(a) + (v / 12) ** 2 * 1.6; hw = 2.15 * np.sqrt(np.clip(v / 3, 0, 1)) * np.clip((L - v) / 5, 0, 1) ** .6; b = (v > 0) & (v < L) & (np.abs(w) < hw)
            o = grow(b) & ~b & m; t[o] = 1; t[b] = np.where(np.abs(w) < .55, 5, np.where(w > 0, 4, 3))[b]; m |= b
        K.put(896 + f * 40, 32, *outline(t, m))
    for f in range(5):       # the whirlwind, 2 m wide and more than 3 m high: bands running round it, and through the gaps the far side
        x, y = grid(64, 104); t, m = np.zeros((104, 64), int), np.zeros((104, 64), bool); ph = f / 5
        def skin(yy): return 32 + 3.4 * np.sin(yy * .065 + ph * 2 * pi) * (1 - yy / 130), 3.4 + 25 * np.clip(yy / 100, 0, 1) ** 1.45
        cx, R = skin(y); u = np.clip((x - cx) / R, -1, 1); inn = np.abs(x - cx) < R; bend = np.sqrt(1 - u * u) * R * .30
        for back in (1, 0):
            yy = y - bend * .9 if back else y + bend; cy, Ry = skin(yy); uu = np.clip((x - cy) / Ry, -1, 1); inn = (np.abs(x - cy) < Ry) & (yy > 0) & (yy < 101); an = np.arcsin(uu) / pi * (-1 if back else 1)
            h = np.clip(yy, 0, 101) ** .72 / 27.7 * 8 - an * .8 - ph; g = h % 1; sw = (an + ph + yy * .013) % 1       # one climbing ribbon; a gleam runs round it the other way
            if back: b = inn & (g < .34); k = np.where(uu > .1, 2, 1)
            else: b = inn & (g < .60); k = np.where(uu < -.5, 3, np.where(uu < .35, 2, 1)); k = np.where(g > .47, k + 1, np.where(g < .13, k - 1, k)); k = np.where((sw < .10) & (g > .13), 5, np.where((sw < .20) & (g > .13), 4, k))
            t[b] = np.broadcast_to(k, t.shape)[b]; m |= b
        for i in range(7):       # leaves and splinters caught in it
            a = (i * .39 + ph) % 1 * 2 * pi; yy = 14 + i * 12; c, r = skin(np.array(float(yy))); q = (np.abs(x - c - cos(a) * (r + 2)) + np.abs(y - yy - sin(a) * r * .28) * 1.3 < 1.9) & (sin(a) < .5); t[q] = 4; m |= q
        K.put(400 + f * 64, 0, *outline(t, clean(m, 4)))

    # ------------------------------------------------------------ storm
    for i in range(8):       # one metre of lightning: enters at the bottom in the middle, leaves at the top in the middle
        t, m = np.zeros((40, 24), int), np.zeros((40, 24), bool); p = [(0, 0)]
        while min(a for a, _ in p) < 4 or max(a for a, _ in p) > 20: p = K.jag((12, 40), (12, 0), 3, .85)
        if i % 2 == 0: s = p[3 + i // 2 % 3]; e = (3 if s[0] > 12 else 21, max(2, s[1] - 13)); K.draw(t, m, K.jag(s, e, 2, .7), .2)
        K.draw(t, m, p, 1.0); K.put(112 + i * 24, 72, t, m)
    for f in range(3):       # a drum of the thunder god: asleep, awake, struck
        x, y, t, m = new(28, 28); d = np.hypot(x - 14, y - 14); a = np.arctan2(y - 14, x - 14); over(t, m, d < 12.4, np.where((x - 14) * -.6 + (y - 14) * .8 > 2, 3 + (f > 1), 2)); t[(d < 12.4) & (np.abs(((a * 12 / (2 * pi)) % 1) - .5) < .13) & (d > 10.4)] = 5 if f else 4
        q = d < 9.6; t[q] = 0; q = d < 8.8; t[q] = (1, 2, 4)[f]
        for k in range(3):       # three commas chasing each other
            c = k * 2 * pi / 3 + .4; X, Y = (x - 14) * cos(c) + (y - 14) * sin(c), -(x - 14) * sin(c) + (y - 14) * cos(c); head = np.hypot(X - 4.4, Y) < 2.3; tail = (np.abs(np.hypot(X, Y) - 6.3 + np.arctan2(Y, X) * .5) < .95) & (np.arctan2(Y, X) > -.1) & (np.arctan2(Y, X) < 1.6); t[(head | tail) & (d < 8.8)] = (3, 5, 0)[f]
        K.put(768 + f * 28, 160, t, m)
    for f in range(2):       # a thundercloud, dark below, its rim alight
        x, y = grid(64, 40); d = np.full((40, 64), -9.); T = np.zeros((40, 64), int)
        for cx, cy, r in ((12, 15, 9), (23, 22, 12), (37, 24, 13.5), (51, 17, 10), (30, 13, 10), (44, 12, 9)):
            e = r - np.hypot(x - cx - (f * 1.2 - .6), (y - cy) * 1.12); q = e > np.maximum(d, 0); L = (-(x - cx) * .6 + (y - cy) * .8) / r; T = np.where(q | ((e > 0) & (e > d)), np.where(L > .62, 4, np.where(L > .2, 3, np.where(L > -.3, 2, 1))), T); d = np.maximum(d, e)
        m = clean((d > 0) & (y > 5), 5); q = m & (np.abs(np.sin(x * .41 + f * 2) * 4 + 12 - y) < .8) & (np.abs(x - 32) < 21); T[q] = 5; K.put(872 + f * 64, 160, *outline(T, m))
    for f in range(2):       # the head of a dragon made of lightning, looking to the right; the jaw opens
        x, y, t, m = new(56, 40); o = (1.2, 4.0)[f]
        for (a, b, r, k) in (((16, 24), (1, 36), 2.2, 4), ((18, 22), (0, 27), 2.0, 3), ((16, 17), (1, 15), 2.0, 3), ((18, 14), (5, 5), 1.8, 2)): q, s = bar(x, y, a, b, r); q &= np.abs(s) < np.clip((x - b[0] + 2) / 12, .15, 1); over(t, m, q, np.where(s < 0, 4, max(2, k - 1)))       # mane
        lo = (y < 17 - o * .5 - (x - 22) * .03 * o) & (y > 11.5 - o - (x - 22) * .05 * o + np.clip(x - 40, 0, 9) * .5) & (x > 20) & (x < 45); over(t, m, lo, np.where(y > 14 - o * .8, 2, 1))       # jaw
        up = (y > 17.5 + np.clip(x - 30, 0, 30) * .02) & (y < 31.5 - np.clip(x - 27, 0, 40) * .48 + np.where(x > 44, (x - 44) * .32, 0)) & (x > 13 + np.abs(y - 23) * .3) & (x < 51); over(t, m, up, np.where(y > 29.2 - np.clip(x - 27, 0, 40) * .47, 5, np.where(y > 24.5 - np.clip(x - 27, 0, 40) * .2, 3, 2)))
        for hx, hy, ex, ey in ((24, 30, 8, 38), (28, 29, 17, 38.5)): q, s = bar(x, y, (hx, hy), (ex, ey), 1.9); q &= np.abs(s) < np.clip((x - ex + 3) / 9, .2, 1); over(t, m, q, np.where(s < 0, 5, 4))       # horns
        for tx in (33, 38, 43, 47): q = (np.abs(x - tx) < (y - 13.2) * .38) & (y < 18) & (y > 13.2); t[q] = 5; m |= q       # teeth
        e = (np.hypot((x - 32) / 3.4, (y - 24.3) / 1.9) < 1); t[e] = 0; t[(np.abs(x - 32.8) < 1.1) & (np.abs(y - 24.3) < 1.1)] = 5; t[(np.abs(x - 47.5) < 1) & (np.abs(y - 20.6) < .8)] = 1
        q, s = bar(x, y, (47, 18.5), (36 - 4 * f, 5), .8); q |= bar(x, y, (36 - 4 * f, 5), (26, 3 + 3 * f), .8)[0]; t[q & ~m] = 4; m |= q; K.put(896 + f * 56, 60, t, m)

    # ------------------------------------------------------------ earth
    for i, L in enumerate(([(12, 13, 24, 6), (20, 24, 46, 9)], [(25, 28, 21, 6), (8, 5, 19, 5), (15, 14, 50, 9.5)], [(9, 4, 27, 6.5), (27, 32, 25, 5.5), (18, 21, 53, 8.5)], [(22, 27, 36, 8), (11, 9, 30, 7)])):       # fangs of rock: (foot x, tip x, height, half its width)
        x, y, t, m = new(36, 56)
        for n, (bx, tx, H, wd) in enumerate(L):
            v = np.clip(y / H, 0, 1); c = bx + (tx - bx) * v ** 1.3 + np.sin(v * 6 + i + n) * .8; st = np.floor(v * 5 + .3 * np.sin(i * 3 + n)); hw = wd * (1 - v) ** .72 * (1 + .13 * np.cos(st * 2.6 + i)); u = (x - c) / np.maximum(hw, .4); b = (np.abs(u) < 1) & (y < H); rd = -.18 + .22 * np.sin(st * 1.9 + n + i)
            k = np.where(u < rd, np.where(u < -.70, 2, 3), 1); k = np.where(np.abs(u - rd + .12) < .14, 4, k); fr = (v * 5 + .3 * np.sin(i * 3 + n) + u * .35) % 1; k = np.where((fr < .13) & (v < .85), np.maximum(0, k - 1), k); k = np.where((v > .86) & (u < rd + .2), 5, k); k = np.where(v < .13, np.minimum(k, 2), k); over(t, m, b, k)
        for cx, r in ((6, 4), (30, 4.4), (18, 3.4)): b, k = hewn(x, y, cx, r * .5, r, r * .9, i * 7 + cx, 6); over(t, m, b, k)
        K.put(504 + i * 36, 160, t, m)
    for i, (rise, sk) in enumerate(((11, .55), (14, -.5), (8, .2))):       # paving of the earth tipped up on its edge: the light upper face and the thick broken rim
        x, y, t, m = new(40, 28); X = x - 20; edge = 4.5 + X * sk * .32 + 1.1 * np.sin(x * .9 + i); top = edge + 7.5; b = (np.abs(X) < 16.5 - np.abs(y - 8) * .12) & (y > np.maximum(0, edge - 4.5)) & (y < top); over(t, m, b, np.where((np.abs((x * 1 + i * 3) % 9 - 4.5) < .8) | (y < 3 + np.sin(x)), 0, np.where(X < -3, 2, 1)))
        lx = X - (y - top) * sk * .55; b = (np.abs(lx) < 16.5 - (y - top) * .22 + 1.2 * np.sin(y * 1.1 + i * 2)) & (y >= top - .5) & (y < top + rise + 1.3 * np.sin(x * .7 + i)); over(t, m, b, np.where(y > top + rise - 1.6, 4, np.where(lx < 3 + 4 * np.sin(y * .7 + i), 3, 2))); crack(t, b, x, y, [(12 + i * 3, top.min()), (17 + i * 2, 16), (15 + i * 5, 26)], 1); crack(t, b, x, y, [(17 + i * 2, 16), (30, 19)], 1)
        K.put(648 + i * 40, 160, t, m)
    for i in range(4):       # plates of the stone skin, turning, a rune cut into them
        x, y, t, m = new(24, 24); wd = (10, 8, 5, 8)[i]; b, k = hewn(x, y, 12 + (1.4, 0, -1.4, 0)[i], 11.4, wd + 1.6, 11, 40, 6, pi / 6); over(t, m, b, np.minimum(k, 2)); b, k = hewn(x, y, 12, 12, wd, 10.4, 41, 6, pi / 6); over(t, m, b, k); u = (x - 12) / wd * 10
        r = (np.abs(u) + np.abs(y - 12) < 5.4) & (np.abs(u) + np.abs(y - 12) > 3.4) | (np.abs(u) < 1) & (np.abs(y - 12) < 1); t[r & b] = 5; K.put(304 + i * 24, 72, t, m)
    for i in range(6): x, y, t, m = new(16, 16); r = (6.4, 5.4, 4.4, 5.8, 3.6, 5)[i]; b, k = hewn(x, y, 8, 8, r, r * .86, 60 + i, 6, i); over(t, m, b, k); K.put(304 + i * 16, 96, t, m)

    def golem(sway, l1, l2, near, far, head=0.):       # seen half from the side, looking to the right. near, far: the fists
        x, y, t, m = new(72, 72); bx, by = 33 + sway, 33 + sway * .1
        def limb(a, c, r0, r1, sd, dim=0):
            for j in range(3): v = (j + .3) / 3; b, k = hewn(x, y, a[0] + (c[0] - a[0]) * v, a[1] + (c[1] - a[1]) * v, r0 + (r1 - r0) * v, r0 + (r1 - r0) * v, sd + j, 6, j); over(t, m, b, np.maximum(1, k - dim))
        limb((bx + 11, by + 11), far, 5.5, 5.5, 5, 1); b, k = hewn(x, y, far[0], far[1], 8.2, 7.6, 21, 7); over(t, m, b, np.maximum(1, k - 1))
        for (fx, fy), dim, sd in ((l2, 1, 11), (l1, 0, 14)): b, k = hewn(x, y, (fx + bx + (4 if dim else -5)) / 2, 13 + fy, 6.6, 9, sd, 6); over(t, m, b, np.maximum(1, k - dim)); b, k = hewn(x, y, fx + 1.5, 4.6 + fy, 8.8, 5, sd + 1, 6); over(t, m, b, np.maximum(1, k - dim))
        b, k = hewn(x, y, bx, by - 9, 11, 9, 31, 7); over(t, m, b, np.minimum(k, 3)); b, k = hewn(x, y, bx + 1, by + 4, 17, 14, 32, 8, .3); over(t, m, b, k)       # hips and chest
        crack(t, b, x, y, [(bx - 8, by + 14), (bx - 4, by + 6), (bx - 9, by), (bx - 6, by - 7)]); d = np.abs(x - bx - 6) + np.abs(y - by - 4) * .9; t[b & (d < 6.4) & (d > 4.2)] = 5; t[b & (d < 1.9)] = 5; t[b & (d < 4.2) & (d > 1.9)] = 1       # the rune that keeps it awake
        hx, hy = bx + 11 + head, by + 20 - abs(head) * .3; b, k = hewn(x, y, hx, hy, 9, 7.6, 33, 7, .2); over(t, m, b, k); t[b & (np.abs(y - hy + .3) < 1.7) & (x > hx - 3.5) & (x < hx + 7.6)] = 0; t[b & (np.abs(y - hy + .3) < 1.1) & ((np.abs(x - hx + 1) < 1.3) | (np.abs(x - hx - 4.6) < 1.3))] = 5       # a slit with two eyes
        q = b & (y > hy + 4.6); t[q] = 4
        limb((bx - 13, by + 10), near, 6.2, 6.4, 8); b, k = hewn(x, y, bx - 13, by + 13, 9.8, 8.4, 34, 7, .5); over(t, m, b, k); b, k = hewn(x, y, near[0], near[1], 10, 9, 35, 8); over(t, m, b, k); crack(t, b, x, y, [(near[0] + 1, near[1] + 5), (near[0] + 3, near[1] - 5)]); return t, m
    G = [(0, (24, 0), (43, 0), (15, 17), (55, 20)), (.4, (24, 0), (43, 0), (14.6, 15.8), (55, 18.8)), (1, (20, 0), (48, 2.4), (22, 19), (51, 21)), (1, (28, 2.4), (39, 0), (11, 18), (58, 19)), (-3, (22, 0), (43, 0), (17, 60), (42, 60), -2), (4, (24, 0), (46, 0), (52, 26), (62, 25), 1), (5, (24, 0), (46, 0), (54, 9.5), (61, 10.5), 2)]
    for i, g in enumerate(G): K.put(i * 72, 112, *golem(*g))

    x, y, t, m = new(176, 104); X = x - 88       # a piece of the land torn out of the ground: roots of rock below, meadow, two trees and a standing stone above
    for n in range(26):
        s = K.rng.uniform(-1, 1) if n > 12 else (-1) ** n * (1 - n / 13); cx = 88 + s * 74; L = (56 * (1 - abs(s) ** 1.7) + 9) * K.rng.uniform(.72, 1); wd = 9 + 5 * (1 - abs(s)); v = np.clip((64 - y) / L, 0, 1); st = np.floor(v * 4 + n * .3); hw = wd * (1 - v) ** .7 * (1 + .12 * np.cos(st * 2.4 + n)); u = (x - cx - s * -7 * v) / np.maximum(hw, .5); b = (np.abs(u) < 1) & (y < 66) & (y > 64 - L)
        k = np.where(u < -.25 + .2 * np.sin(st + n), np.where(u < -.75, 2, 3), np.where(u < .3, 2, 1)); k = np.where(((v * 4 + n * .3 + u * .3) % 1) < .12, 1, k); over(t, m, b, k)
    rim = np.sqrt(np.clip(1 - (X / 84) ** 2, 0, 1)); fr = 1.5 * np.sin(x * .55) + 1.2 * np.sin(x * .23 + 1); b = (y > 72 - 13 * rim + fr * .5) & (y < 72 + 11 * rim) & (np.abs(X) < 84); over(t, m, b, 3); n = noise(x * .09, y * .22); t[b] = np.where(n > .60, 3, np.where(n < .28, 1, 2))[b]
    e = b & (y < 75.5 - 13 * rim + fr); t[e] = np.where(e & (y > 73.8 - 13 * rim + fr), 4, 1)[e]; q = b & (np.abs(X) < 78) & (np.sin(x * 1.9 + y * 3.1) > .96) & (y > 70); t[q] = 4
    for tx, ty, s in ((48, 74, 1), (62, 78, .8), (132, 76, .9)):       # little pines
        q, l = bar(x, y, (tx, ty), (tx, ty + 6), 1.2); over(t, m, q, 1)
        for j in range(3): yy = ty + 4 + j * 5.2 * s; h = 8.5 * s; b2 = (y > yy) & (y < yy + h) & (np.abs(x - tx) < (yy + h - y) * .86 * (1 - j * .14)); over(t, m, b2, np.where(x < tx - .5, 3, 1)); t[b2 & (y < yy + 1.4)] = 0
    for sx, w, h, sd in ((100, 5, 14, 3), (110, 4, 9, 4)): b2, k = hewn(x, y, sx, 74 + h / 2, w, h * .62, sd, 7); over(t, m, b2, k)
    K.put(720, 0, t, m)

    # ------------------------------------------------------------ souls
    for f in range(4):       # a soul on its way to the right: a small skull in a flame that streams behind it
        x, y = grid(32, 32); d = np.full((32, 32), -9.); ph = f * pi / 2
        for k, (l, w, o) in enumerate(((22, 6.8, 0), (16, 3.6, 5), (17, 3.4, -5))): v = np.clip((22.5 - x) / l, 0, 1.3); c = 16 + o * v ** .7 + 2.8 * np.sin(v * 5.2 - ph + k) * v; d = np.maximum(d, np.where((v <= 1) & (x < 23), w * np.clip(1 - v, 0, 1) ** .75 - np.abs(y - c), -9))
        r = np.hypot((x - 22) / 1.05, y - 16.2); d = np.maximum(d, 7.6 - r); m = clean(d > 0, 4); t = np.where(d > 4.4, 4, np.where(d > 2, 3, np.where(d > .9, 2, 1))); s = (r < 5.6) | (np.abs(x - 23.4) < 3) & (y > 8.8) & (y < 13); t[s & m] = 5; t[s & m & (np.hypot(x - 20.6, y - 17.8) > 6.6) & (x > 24)] = 4; q = grow(s) & ~s & m; t[q] = 1
        for ex in (21, 26): t[np.hypot(x - ex, (y - 16.4) * .85) < 1.75] = 0
        t[(np.abs(x - 23.6) < .6) & (np.abs(y - 13.2) < .8)] = 1; t[(np.abs(y - 10.4) < 1.0) & (np.abs(((x - 20.5) % 2) - 1) < .3) & s] = 1; K.put(f * 32, 184, *outline(t, m))
    for f in range(4):       # a chain of light laid round somebody: only the half in front of him; the links walk on
        x, y = grid(56, 28); t, m = np.zeros((28, 56), int), np.zeros((28, 56), bool); N = 9
        for k in range(-1, N + 1):
            a = pi + (k + f / 2 * 1.0) / N * pi * 1.0; 
            if a < pi * .97 or a > pi * 2.03: continue
            cx, cy = 28 + 24 * cos(a), 19 + 13 * sin(a); tx, ty = -24 * sin(a), 13 * cos(a); l = math.hypot(tx, ty); tx, ty = tx / l, ty / l; u, v = (x - cx) * tx + (y - cy) * ty, -(x - cx) * ty + (y - cy) * tx
            if (k + f) % 2 == 0: e = (u / 5.6) ** 2 + (v / 3.7) ** 2; b = (e < 1) & (((u / 3.5) ** 2 + (v / 1.6) ** 2) > 1); over(t, m, b, np.where(v > .8, 5, np.where(v > -1.4, 4, 3)))
            else: b = (np.abs(u) < 5) & (np.abs(v) < 1.35); over(t, m, b, np.where(v > 0, 4, 2))
        K.put(128 + f * 56, 184, t, m)
    H = [(-20, .30, 0), (-9, .22, 1), (0, .10, -1), (.6, .30, 1), (-1, .62, .5), (-2.5, .95, 1.5)]       # how far out of the ground, how bent the fingers are, sway
    for f, (dy, bend, sw) in enumerate(H):       # a lean claw out of the other world: it bends over to the right and hooks its long fingers into what stands there
        x, y, t, m = new(32, 48); px, py = 12.5 + sw, 29 + dy; el = (6.2, 13 + dy)
        for p0, p1, r in (((9.5, -8), el, 3.0), (el, (px - .4, py - 1), 2.5)): q, s = bar(x, y, p0, p1, r); over(t, m, q, np.where(s < -.35, 3, np.where(s < .35, 2, 1)))
        q, k = ball(x, y, el[0], el[1], 3.3, 3.3); over(t, m, q, np.where(k > 3, 3, np.where(k > 1, 2, 1)))
        def finger(ox, oy, an, L, r, k, turn=1):       # three joints, each bent a bit more, then a pale claw
            ax, ay = px + ox, py + oy
            for j, ln in enumerate((L * .40, L * .32, L * .24, 3.4)):
                qx, qy = ax + sin(an) * ln, ay + cos(an) * ln; q, s = bar(x, y, (ax, ay), (qx, qy), max(.75, r - j * .3)); over(t, m, q, np.where(s < 0, k + 1, k) if j < 3 else 5); ax, ay = qx, qy; an += turn * (.42 + bend)
        finger(2.6, -3.0, 1.95, 10.5, 1.55, 1, -1)       # the thumb, from below
        finger(3.4, .6, 1.0, 14.5, 1.6, 1); q, k = ball(x, y, px + .4, py, 4.9, 5.2); over(t, m, q, np.where(k > 3, 3, np.where(k > 1, 2, 1)))
        finger(2.8, 2.8, .52, 16, 1.6, 2); finger(.8, 4.0, .08, 16, 1.6, 2); finger(-1.8, 3.4, -.42, 14.5, 1.5, 2); K.put(504 + f * 32, 112, t, m)
    def robe(x, y, f, cx, hw, top, low, lag):       # cloth that streams away to the left and ends in rags
        v = np.clip((top - y) / (top - low), 0, 1); c = cx - lag * v ** 1.6 + 1.6 * np.sin(v * 5 - f * pi / 2) * v; w = hw * (.45 + .75 * v ** .6); rag = low + 4 + 4.5 * np.sin(x * .75 + f * pi / 2 + 1) * np.sin(x * .31 + 2); return (np.abs(x - c) < w) & (y < top) & (y > rag), (x - c) / w, v
    for f in range(4):
        bob = (0, .8, 0, -.8)[f]; x, y, t, m = new(40, 44); b, u, v = robe(x, y, f, 23, 9, 30 + bob, 2, 9); fold = np.sin(u * 7 + v * 3 - f * pi / 2); over(t, m, b, np.where(fold > .45, 3, np.where(fold > -.5, 2, 1)))       # the one with the lantern: hood, two eyes
        q, s = bar(x, y, (22, 23 + bob), (32, 21 + bob), 2.3); over(t, m, q, np.where(s < 0, 3, 2)); b = (np.hypot((x - 23) / 7.6, (y - 32 - bob) / 8.4) < 1) | (np.abs(x - 18 + (y - 40 - bob) * .8) < 2.4) & (y > 34 + bob) & (y < 42 + bob); over(t, m, b, np.where(x + (32 - y) * .3 < 20, 4, np.where(x < 25, 3, 2))); q = np.hypot((x - 25.4) / 4.6, (y - 31 - bob) / 5.4) < 1; t[q] = 0
        for ex in (24, 28): t[(np.abs(x - ex) < 1.05) & (np.abs(y - 32 - bob) < 1.3) & q] = 5
        sw = (0, 1, 0, -1)[f]; q, s = bar(x, y, (32.6, 27 + bob), (32.6, 17 + bob), .7); over(t, m, q, 2); q = (np.abs(x - 33.4 - sw) < 3.6 - np.abs(y - 13 - bob) * .16) & (np.abs(y - 13 - bob) < 4.8); over(t, m, q, np.where(np.abs(y - 13 - bob) > 3.6, 2, np.where(np.abs(x - 33.4 - sw) < 1.7, 5, 4))); K.put(696 + f * 40, 112, t, m)
        x, y, t, m = new(40, 44); b, u, v = robe(x, y, f, 21, 6.5, 27 + bob, 3, 13); fold = np.sin(u * 6 + v * 4 - f * pi / 2); over(t, m, b, np.where(fold > .3, 3, np.where(fold > -.6, 2, 1)))       # the wailing one: arms stretched out, hair flying
        for k in range(4): q, s = bar(x, y, (20, 34 + bob - k), (6 + k * 1.5, 38 - k * 5 + 1.6 * sin(f * pi / 2 + k)), 1.5); over(t, m, q, 2 if k % 2 else 1)
        for ay, ey, k in ((25, 28, 2), (22, 20, 3)): q, s = bar(x, y, (21, ay + bob), (33, ey + bob + sin(f * pi / 2 + ay)), 1.8); over(t, m, q, np.where(s < 0, k + 1, k)); w = ey + bob + sin(f * pi / 2 + ay); q = (np.abs(np.abs(y - w) - (x - 32) * .55) < .75) & (x > 32) & (x < 38) | (np.abs(y - w) < .75) & (x > 32) & (x < 38.6); t[q] = 5; m |= q
        b, k = ball(x, y, 24, 32 + bob, 7, 7.4); jaw = (np.abs(x - 25.5) < 4) & (y > 21.6 + bob) & (y < 28 + bob); over(t, m, jaw, 3); over(t, m, b, np.maximum(3, k)); 
        for ex in (23, 28): t[np.hypot((x - ex) / 1.7, (y - 33 - bob) / 2.1) < 1] = 0
        t[np.hypot((x - 26) / 2.1, (y - 26.5 - bob) / 3) < 1] = 0; K.put(856 + f * 40, 112, t, m)
    x, y, t, m = new(112, 112); X = x - 56; E = np.abs(X); lit = X < 0       # the gate: two pillars bound with chains, two beams with rising ends, a horned skull in the middle
    for sx in (-1, 1):
        b = (np.abs(X - sx * 31.5 - sx * (74 - y) * .035) < 6.6) & (y < 84); s = (X - sx * 31.5) / 6.6; over(t, m, b, np.where(s < -.55, 3, np.where(s < .25, 2, 1))); r = b & (np.abs(y % 15 - 7) < .7); t[r] = 0
        for yy in (22, 37, 52): q = (np.abs(np.abs(X - sx * 32) + np.abs(y - yy) * .8 - 3.6) < .8) & b; t[q] = 4; t[(np.abs(X - sx * 32) < .9) & (np.abs(y - yy) < .9)] = 5       # signs that glow
        b = (np.abs(X - sx * 32.6) < 9.6) & (y < 7); over(t, m, b, np.where(y > 5, 3, np.where(X - sx * 32.6 < -3, 2, 1)))
    lift = (E / 54) ** 2.6 * 9
    b = (E < 45) & (y > 73) & (y < 80); over(t, m, b, np.where(y > 78.6, 3, np.where(np.abs(E % 9 - 4.5) < .7, 0, 1)))
    b = (np.abs(X) < 5) & (y > 79) & (y < 90); over(t, m, b, 1)
    b = (E < 54.4 - (y - 88) * .3) & (y > 86 + lift) & (y < 96 + lift); over(t, m, b, np.where(y > 94.6 + lift, 3, np.where(y > 90.6 + lift, 2, 1))); t[b & (np.abs(y - 90.4 - lift) < .6)] = 0
    for sx in (-1, 1):       # horns and lanterns
        for a, c, r in (((sx * 6, 91), (sx * 15, 97), 3.0), ((sx * 15, 97), (sx * 19, 107), 2.1), ((sx * 19, 107), (sx * 17, 111), 1.2)): q, s = bar(X, y, a, c, r); over(t, m, q, np.where(s * sx < -.2, 3, 2))
        q = (np.abs(X - sx * 43) < .7) & (y > 66) & (y < 88); over(t, m, q, 2); q = np.hypot((X - sx * 43) / 4, (y - 62) / 5) < 1; over(t, m, q, np.where(np.abs(X - sx * 43) < 1.7, 5, np.where(np.abs(y - 62) > 3.6, 2, 4)))
    b, k = ball(x, y, 56, 89, 9.6, 9); jaw = (E < 5.6) & (y > 74) & (y < 84); over(t, m, jaw, np.where(X < 1, 3, 2)); over(t, m, b, np.maximum(2, np.minimum(4, k)))
    for sx in (-1, 1): t[np.hypot((X - sx * 4) / 2.9, (y - 87.4 + X * sx * .3) / 2.8) < 1] = 0; t[(np.abs(X - sx * 4) < .9) & (np.abs(y - 87) < .9)] = 5
    t[(E < (84.6 - y) * .7) & (y > 82) & (y < 84.6)] = 0; t[jaw & (y < 80) & (np.abs(X % 2.8 - 1.4) < .55)] = 1; K.put(0, 0, t, m)
    for f in range(6):       # behind it: the leaves shut, ajar, and then the whirl of the other side
        x, y, t, m = new(48, 72); X, Y = x - 24, y - 34; gap = (0, 6, 15, 15, 15, 15)[f]; ins = np.abs(X) < 23.9
        if f: r = np.hypot(X * 1.35, Y * .86); a = np.arctan2(Y, X); s = ((a / (2 * pi)) * 2 + np.log(r + 3) * .95 + f * .25) % 1; k = np.where(s < .16, 4, np.where(s < .34, 3, np.where(s < .62, 2, 1))); k = np.where(r > 27, np.minimum(k, 2), k); k = np.where(r < 4.2, 5, np.where(r < 6.4, 4, k)); m |= ins; t[ins] = k[ins]
        b = ins & (np.abs(X) > gap); e = (np.abs(X) - gap) / (24 - gap); k = np.where(np.abs((np.abs(X) - gap) % (7 if f < 2 else 4.4) - .6) < .7, 0, np.where(X < 0, 2, 1)); k = np.where((np.abs(y % 22 - 11) < 1.9), np.where(np.abs(y % 22 - 11.6) < .8, 4, 3), k); over(t, m, b, k); t[ins & (np.abs(np.abs(X) - gap) < (1.0 if f == 1 else .6))] = 4 if f else 0
        if not f:
            for sx in (-1, 1): q = np.abs(np.hypot(X - sx * 6, y - 30) - 3.4) < 1; t[q] = 5
        K.put(112 + f * 48, 0, t, m & ins)
