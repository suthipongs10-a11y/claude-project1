"""The band of the merchant (forge and war), 1024 x 216. Cells (x, y, w, h x frames), y from the top of the band:
  0,0 48x64x5 fan of sparks (points up)     240,0 64x64x5 brick furnace      560,0 64x64x4 roaring bull       816,0 32x64x6 jet of steam     1008,0 8x24x2 bolt of the turret   1008,24 16x16 small hammer
  0,64 40x64x3 war hammer, long to short    120,64 32x64x4 tail of what falls 248,64 80x64x2 great anvil     408,64 16x40x6 whetted blade   504,64 48x32x4 head of the turret  504,96 32x32x4 its foot   696,64 80x48x4 golden chariot
  0,128 48x48x4 grindstone                  192,128 48x48x4 drum             384,128 48x48x6 stones that fly   696,112 48x48x5 anvil           936,112 88x104 the hammer that splits the earth
  0,176 48x40x4 slabs of ground             192,176 64x40x5 legendary weapons (point right)                    512,176 32x32x4 rocks           696,160 32x16x4 gust at the heels  824,160 16x32x2 arrow of light"""
import math
import numpy as np

def draw(K):
    new, over, ball, bar, grid, grow, noise, clean, outline = K.new, K.over, K.ball, K.bar, K.grid, K.grow, K.noise, K.clean, K.outline
    cos, sin, pi, hyp = math.cos, math.sin, math.pi, np.hypot

    def shape(x, y, pts):       # inside of any polygon
        m = np.zeros(x.shape, bool); n = len(pts)
        for i in range(n):
            (ax, ay), (bx, by) = pts[i], pts[(i + 1) % n]
            if ay == by: continue
            m ^= ((ay > y) != (by > y)) & (x < (bx - ax) * (y - ay) / (by - ay) + ax)
        return m
    def curve(x, y, pts, r0, r1):   # a bent, tapering thing: mask, and the place across it
        m = np.zeros(x.shape, bool); s = np.zeros(x.shape); best = np.full(x.shape, 99.); n = len(pts) - 1
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) + 1e-6; q = np.clip(((x - a[0]) * dx + (y - a[1]) * dy) / L ** 2, 0, 1); d = hyp(x - a[0] - dx * q, y - a[1] - dy * q); r = r0 + (r1 - r0) * (i + q) / n; c = d < best; best = np.where(c, d, best); s = np.where(c, ((x - a[0]) * dy - (y - a[1]) * dx) / L / np.maximum(r, .1), s); m |= d < r
        return m, s
    def cyl(s, hi=4): return np.where(s < -.55, hi, np.where(s < .1, hi - 1, np.where(s < .6, hi - 2, max(1, hi - 3))))

    # ---- a fan of sparks thrown off the stone, pointing up the cell
    rays = [(K.random.gauss(0, .30), K.random.uniform(.55, 1), K.random.uniform(0, .35), K.random.uniform(.7, 1.25)) for _ in range(26)]
    for f in range(5):
        x, y, t, m = new(48, 64); u = (f + .7) / 5
        for a, v, d, w in rays:
            q = (u - d * .5) / (1 - d * .5)
            if q <= 0: continue
            hd = 6 + 56 * v * (1 - (1 - q) ** 2.2); tl = max(2, hd - 20 * (1 - q * .55) * v); s, c = sin(a), cos(a); drop = 5 * q * q * abs(a) / .3
            p0, p1 = (24 + s * tl, c * tl), (24 + s * hd, max(1, c * hd - drop))
            if q > .92 and v < .75: continue
            b, _ = bar(x, y, p0, p1, w * (1.15 - .5 * q)); along = ((x - p0[0]) * (p1[0] - p0[0]) + (y - p0[1]) * (p1[1] - p0[1])) / ((p1[0] - p0[0]) ** 2 + (p1[1] - p0[1]) ** 2 + 1e-6)
            k = np.where(along > .72, 5, np.where(along > .4, 4, np.where(along > .1, 3, 2))); b &= ~(m & (t > k)); t[b] = k[b]; m |= b
            if q > .5 and v > .8: b = (np.abs(x - p1[0]) + np.abs(y - p1[1])) < 2.2; t[b] = 5; m |= b       # a spark that bursts once more
        if f < 2: b = hyp(x - 24, y - 4.5) < 4.5 - f * 1.6; t[b] = 5; m |= b
        K.put(f * 48, 0, t, m)

    # ---- the brick furnace: an arch, a chimney, a mouth full of fire
    for f in range(5):
        x, y, t, m = new(64, 64); X = x - 32
        ch = (np.abs(X - 1) < 9.5 + (y > 54) * 2.2) & (y > 34) & (y < 58); over(t, m, ch, np.where(y > 54, np.where(X < -4, 4, 2), np.where(X < -4, 2, 1)))
        body = (np.abs(X) < 25) & (y > 0) & (y < 24) | ((X / 25) ** 2 + ((y - 23) / 19) ** 2 < 1) & (y >= 23); row = np.floor(y / 5); off = (row % 2) * 5; br = ((x + off) % 10); lit = X * -.6 + (y - 20) * .7
        k = np.where(lit > 9, 3, np.where(lit > -9, 2, 1)); k = np.where((y % 5 < 1) | (br < 1), 0, k); k = np.where(((row * 7 + np.floor((x + off) / 10) * 3) % 5 == 0) & (k > 1), k - 1, k); over(t, m, body, k)
        for sy in (54,): t[ch & (y < sy) & ((y % 5 < 1) | ((x + (np.floor(y / 5) % 2) * 5) % 10 < 1))] = 0
        a = hyp(X / 17.5, (y - 14) / 17.5) < 1; a = a & (y > 14) | (np.abs(X) < 17.5) & (y > 3) & (y <= 14); in_ = hyp(X / 13, (y - 14) / 13) < 1; in_ = in_ & (y > 14) | (np.abs(X) < 13) & (y > 5) & (y <= 14)      # arch stones
        an = np.arctan2(y - 14, X); k = np.where(X * -.6 + (y - 14) * .8 > 4, 4, 3); k = np.where((np.abs(((an / pi * 9) % 1) - .5) > .42) & (y > 14) | (y <= 14) & (y % 5 < 1), 1, k); over(t, m, a, k); t[in_] = 1; t[grow(in_) & ~in_] = 0
        n = noise(x * .22 + 3, y * .16 - f * 1.3) * .6 + noise(x * .5, y * .3 - f * 2.1) * .4; h = (y - 5) / 21 + np.abs(X) / 26; hot = 1.12 - h + (n - .5) * 1.1; t[in_] = np.where(hot > .75, 5, np.where(hot > .5, 4, np.where(hot > .22, 3, np.where(hot > 0, 2, 1))))[in_]
        co = in_ & (y < 8.4 + 1.5 * np.sin(x * 1.3)); t[co] = np.where((x + f) % 5 < 2, 4, 1)[co]      # coals
        lip = (np.abs(X) < 21) & (y > 1) & (y < 5); over(t, m, lip, np.where(y > 3.4, 5, np.where(X < 4, 3, 2)))
        g, gm = K.flame(20, 22, .16 + (f * .37 % 1) * .34, f + 2, [(0, 5.2, 1, f), (3.4, 3, .6, 2 + f)], 19); q = np.zeros_like(m); tt = np.zeros_like(t); ry = 64 - 57 - 1; y0 = max(0, ry - 21)       # out of the chimney
        cut = 22 - (ry - y0 + 1); q[y0:ry + 1, 23:43] = gm[cut:]; tt[y0:ry + 1, 23:43] = g[cut:]; q &= ~m; t[q] = tt[q]; m |= q
        K.put(240 + f * 64, 0, t, m)

    # ---- the bull that roars out of the hammer
    for f in range(4):
        x, y, t, m = new(64, 64); X = np.abs(x - 32); L = x < 32; op = (1, 5, 9, 7)[f]; up = (0, 2, 3, 3)[f]
        for k in range(7):       # a mane of fire behind it
            a = -.35 + k * .42; r = 25 + 4 * sin(k * 2.3 + f * 1.9); b, s = curve(x if False else X + 32, y, [(32 + 9 * cos(a), 30 + 9 * sin(a)), (32 + r * .62 * cos(a) , 30 + r * .7 * sin(a)), (32 + r * cos(a + .22), min(62, 30 + r * sin(a + .22)))], 6, .6); over(t, m, b, np.where(np.abs(s) < .45, 3, 2))
        horn = [(39, 41 + up), (50, 40 + up), (57, 45 + up), (60, 54 + up)]; b, s = curve(X + 32, y, horn, 5.2, 1.0); over(t, m, b, np.where(s < -.25, 5, np.where(s < .4, 4, 3))); t[b & (np.abs(((X + y * .4) % 5) - 2.5) < .5) & (X < 22)] = 2
        b, s = curve(X + 32, y, [(42, 33 + up), (53, 31 + up)], 4.2, 1.2); over(t, m, b, np.where(s < 0, 3, 2))      # ears
        jaw = shape(X, y, [(0, 7.6 - op * .72), (6, 7.6 - op * .72), (9.6, 12 - op * .6), (11, 22), (0, 22)]); over(t, m, jaw, np.where(L & (X > 7), 3, 2))
        head = shape(X, y, [(0, 47 + up), (8, 48 + up), (14, 43 + up), (15, 34 + up), (11, 25 + up), (12, 18 + up * .6), (9, 14 + up * .6), (0, 13 + up * .6)]); over(t, m, head, np.where(L, np.where(X > 9, 4, 3), np.where(X > 9, 1, 2)))
        mu = hyp(X / 11.5, (y - 18.5 - up * .6) / 5.6) < 1; over(t, m, mu, np.where(y > 20 + up * .6, 4, 3)); t[hyp((X - 5) / 2.2, (y - 19 - up * .6) / 1.8) < 1] = 0       # nostrils
        if op > 2:
            mo = shape(X, y, [(0, 15 + up * .6), (8.6, 15 + up * .6), (7, 10.5 - op * .72), (0, 10 - op * .72)]); t[mo] = np.where(hyp(X / 5, (y - 9.4 + op * .3) / 3) < 1, 4, 0)[mo]; tee = mo & ((X > 5) & (X < 7) & (y > 9 + op * .1) | (X % 3.4 < 1.7) & (y < 12.2 - op * .72)); t[tee] = 5
        ri = np.abs(hyp(X / 3.6, (y - 12.5 - up * .4) / 4) - 1) < .28; ri &= y < 15 + up * .6; t[ri] = 5; m |= ri      # the ring in its nose
        brow = shape(X, y, [(2, 32.5 + up), (13, 38 + up), (13, 41 + up), (2, 36 + up)]); t[brow] = 1; eye = shape(X, y, [(3.4, 31 + up), (11.6, 36.4 + up), (10.6, 31.4 + up)]); t[eye] = 5; t[(np.abs(X) < 1.1) & (y > 27) & (y < 44 + up) & m & (y > 24 + up)] = 4; t[hyp(X / 3, (y - 42 - up) / 3) < 1] = 5
        K.put(560 + f * 64, 0, t, m)

    # ---- a jet of steam out of a crack
    for f in range(6):
        x, y, t, m = new(32, 64); u = (f + .6) / 6; top = 60 * (1 - (1 - min(1, u / .5)) ** 2); d = np.full(x.shape, -9.); lo = 0 if u < .55 else (u - .55) / .45 * 40
        for i in range(8):
            v = (i + .5) / 8; cy = v * top + u * 4
            if cy < lo: continue
            r = (2.6 + 8 * v ** .8) * (1 - .72 * max(0, u - .5) * 2 * (1.1 - v * .4)); cx = 16 + 3.0 * sin(i * 2.1 + u * 5) * v; d = np.maximum(d, r - hyp(x - cx, (y - cy) * .9))
        n = noise(x * .3 + 5, y * .22 - f * 1.7); d = d - (n - .4) * 2.2; b = clean(d > .3, 5); lit = np.where((d > 3.4), 5, np.where(d > 1.6, 4, 3)); lit = np.where((n > .6) & (lit > 3), lit - 1, lit); o = grow(b) & ~b; K.put(816 + f * 32, 0, np.where(b, lit, 2), b | o)

    # ---- the bolt of the turret, and a hammer small enough to float round a head
    for f in range(2):
        x, y, t, m = new(8, 24); X = np.abs(x - 4); over(t, m, (X < .9) & (y > 3) & (y < 18), 3); over(t, m, (X < 2.4) & (y > 1.4) & (y < 7 - X * .7), np.where(x < 4, 4, 2)); over(t, m, (y > 14.5) & (X < (22.6 - y) * .42), np.where((x < 4) | (f > 0), 5, 4)); K.put(1008 + f * 8, 0, t, m)
    x, y, t, m = new(16, 16); over(t, m, (np.abs(x - 8) < 1.2) & (y > 1.2) & (y < 9), np.where(x < 8, 3, 2)); over(t, m, (np.abs(x - 8) < 6) & (y > 7.4) & (y < 13.6), np.where(y > 11.6, 5, np.where(x < 9, 4, 3))); t[(np.abs(np.abs(x - 8) - 3) < .6) & (y > 7.4) & (y < 13.6)] = 2; K.put(1008, 24, t, m)

    # ---- the war hammer that goes round: handle up from the hands; three lengths, as it swings past in front, aside and behind
    def warhead(x, y, t, m, cx, cy, w, h):       # the head lies across the handle: a blunt face on the left, a horn on the right
        X, Y = x - cx, y - cy; b = shape(X, Y, [(w * .5, h * .34), (w * .98, h * .02), (w * 1.02, -h * .18), (w * .5, -h * .36)]); over(t, m, b, np.where(Y > 0, 4, 2))
        b = (np.abs(X) < w * .56) & (np.abs(Y) < h * .40); over(t, m, b, np.where(Y > h * .2, 4, np.where(Y > -h * .2, 3, 1)))
        b = shape(X, Y, [(-w * .5, h * .46), (-w * .86, h * .56), (-w, h * .42), (-w, -h * .42), (-w * .86, -h * .56), (-w * .5, -h * .46)]); over(t, m, b, np.where(X < -w * .84, 5, np.where(Y > h * .2, 4, np.where(Y > -h * .25, 3, 2)))); t[b & (np.abs(X + w * .82) < .6)] = 1
        for q in (-.14, .34): b = (np.abs(X - w * q) < max(1.2, w * .07)) & (np.abs(Y) < h * .47); over(t, m, b, np.where(Y > h * .2, 5, 4 if q < 0 else 3))
        b = np.abs(X - w * .10) + np.abs(Y) < h * .24; over(t, m, b, 5)
    for i, L in enumerate((47, 35, 22)):
        x, y, t, m = new(40, 64); X = x - 20; over(t, m, (np.abs(X) < 1.9) & (y > 1) & (y < L), np.where(((y + X) % 6) < 1.5, 1, np.where(X < -.3, 4, 2))); over(t, m, (np.abs(X) < 2.8) & (y > 0) & (y < 3.4), 4); warhead(x, y, t, m, 20, L + 1, 18, 17 - i * 1.5); K.put(i * 40, 64, t, m)

    # ---- the tail of fire behind what falls out of the sky (its foot is the thing itself)
    for f in range(4):
        x, y, t, m = new(32, 64); u = f / 4; X = x - 16; v = y / 64; w = 11.5 * (1 - v) ** .75 * np.clip(.55 + v * 5, 0, 1); n = noise(x * .22 + 9, y * .10 - f * 2.3) * .6 + noise(x * .45, y * .2 - f * 3.7) * .4; d = 1 - np.abs(X + 2 * np.sin(v * 7 + f * 1.57) * v) / (w + .01) - (n - .38) * (.5 + v * 1.2); b = clean((d > 0) & (y < 62), 5); K.put(120 + f * 32, 64, *outline(np.where(d > .72, 5, np.where(d > .46, 4, np.where(d > .22, 3, 2))), b))

    # ---- anvils: red hot, then slowly dark. h = heat 0..1, sq = squashed by the blow
    def anvil(w, h, k, heat, sq=0, crack=0):
        x, y, t, m = new(w, h); X = (x - w / 2) / k; Y = y / (k * (1 - .14 * sq)) ; X = X / (1 + .08 * sq); e = lambda q: np.clip(np.round(q + heat * 1.9 - .7), 0 if heat < .4 else 1, 5).astype(int)
        base = shape(X, Y, [(-13, 0), (13, 0), (13, 4), (8, 7), (-8, 7), (-13, 4)]); over(t, m, base, e(np.where(Y > 4, 3, np.where(X < 0, 2, 1))))
        waist = shape(X, Y, [(-8, 6), (8, 6), (5, 11), (6, 16), (-6, 16), (-5, 11)]); over(t, m, waist, e(np.where(X < -2, 3, np.where(X < 2.4, 2, 1))))
        horn = shape(X, Y, [(-8, 27), (-14, 26.5), (-22, 23.5), (-15, 18.6), (-8, 15.6)]); over(t, m, horn, e(np.where(Y > 23.6, 4, np.where(Y > 20, 3, 2))))
        top = shape(X, Y, [(-10, 15), (13, 15), (16, 19), (18, 19), (18, 27), (-10, 27)]); over(t, m, top, e(np.where(Y > 24.4, 4, np.where(X < 2, 3, 2)))); t[top & (np.abs(Y - 24) < .55)] = 0 if heat < .5 else 1
        hole = (np.abs(X - 14) < 1.3) & (np.abs(Y - 26) < .9); t[hole] = 0; ru = (np.abs(X - 2) + np.abs(Y - 20)) ; b = (np.abs(ru - 3) < .75); t[b & top] = 5 if heat > .3 else 3; t[(np.abs(X - 2) < .7) & (np.abs(Y - 20) < 1.4)] = 5 if heat > .3 else 3        # the mark of the smith
        if heat > .75: b = m & (Y > 24.8) & (Y < 27) & (np.abs(X - 3) < 13); t[b] = 5
        if crack: b = m & (np.abs(X + 1.5 * np.sin(Y * .9) - 1) < .7) & (Y > 3); t[b] = 4 if heat > .2 else 0
        return t, m
    for f, (heat, sq, c) in enumerate(((1, 0, 0), (1, 1.6, 0), (.75, 0, 0), (.4, 0, 0), (.05, 0, 1))): K.put(696 + f * 48, 112, *anvil(48, 48, 1.02, heat, sq, c))
    for f, (heat, sq) in enumerate(((1, 0), (.55, 0))): K.put(248 + f * 80, 64, *anvil(80, 64, 1.76, heat, sq, f))

    # ---- a blade fresh from the stone: a gleam runs up it
    for f in range(6):
        x, y, t, m = new(16, 40); X = x - 8; over(t, m, (np.abs(X) < 1.2) & (y > 2) & (y < 10), np.where(X < 0, 3, 1)); over(t, m, hyp(X, y - 2.6) < 1.9, 4); bl = (np.abs(X) < np.clip((37.6 - y) * .55, 0, 3.1)) & (y > 10); over(t, m, bl, np.where(np.abs(X) < .6, 2, np.where(X < 0, 4, 3))); over(t, m, (np.abs(X) < 5.8) & (np.abs(y - 10.6) < 1.4), np.where(X < 0, 4, 3)); g = 6 + f * 7; b = bl & (np.abs(y + X * .8 - g) < 3.0); t[b] = 5
        if f in (4, 5): c = 36.4; q = ((np.abs(X) < .6) & (np.abs(y - c) < 3.4 - (f - 4) * 1.5) | (np.abs(y - c) < .6) & (np.abs(X) < 6 - (f - 4) * 2.4)); t[q] = 5; m |= q
        K.put(408 + f * 16, 64, t, m)

    # ---- the turret: a head of brass that looks to the right, a foot with a wheel that turns
    for f in range(4):
        x, y, t, m = new(48, 32); r = (0, 1.5, 3.5, 1.5)[f]; X = x + r; dr = (1, 0, .3, .7)[f]       # dr = how far the string is drawn
        tip = 33; bow = 5 if f else 7
        for s in (1, -1):       # the two arms of the bow
            b, q = curve(X, y, [(31, 16), (33.4, 16 + s * 7), (31 - dr * 2.6, 16 + s * 13.4)], 2.6, 1.1); over(t, m, b, np.where(q * s < 0, 4, 3) if s > 0 else np.where(q < 0, 3, 2))
            b, _ = bar(X, y, (30.6 - dr * 2.6, 16 + s * 12.8), (30 - dr * 13, 16), .62); t[b] = 5; m |= b
        over(t, m, (X > 8) & (X < 36) & (np.abs(y - 15.2) < 3.0), np.where(y > 16.6, 4, np.where(y > 14, 3, 2))); over(t, m, (X > 5) & (X < 10) & (np.abs(y - 15) < 4.4), np.where(y > 16, 4, 2))
        b, k = ball(X, y, 16.6, 21.5, 6.4, 6.0); over(t, m, b & (y > 16.8), k); a = np.arctan2(y - 21.5, X - 16.6) + f * .4; t[b & (y > 17.6) & (np.abs(np.sin(a * 3)) < .22) & (hyp(X - 16.6, y - 21.5) > 2)] = 1; t[hyp(X - 16.6, y - 21.8) < 1.8] = 5        # the drum with the bolts
        over(t, m, (np.abs(X - 27) < 1.6) & (np.abs(y - 15.2) < 4), np.where(y > 16, 5, 3))
        if f in (0, 3): b = (np.abs(y - 18.9) < .9) & (X > 30 - dr * 12) & (X < 40); over(t, m, b, 5); b = (np.abs(y - 18.9) < (43.4 - X) * .55) & (X > 38.4) & (X < 43); over(t, m, b, 5)
        if f == 1: q = hyp((X - 41) / 5, (y - 17) / 3.4); b = q < 1; t[b] = np.where(q < .5, 5, 4)[b]; m |= b; b = (np.abs(y - 17) < 1) & (X > 40) & (X < 47.6); t[b] = 5; m |= b
        K.put(504 + f * 48, 64, t, m)
        x, y, t, m = new(32, 32)
        for a, b_ in (((16, 20), (17.6, 2)), ((16, 20), (4, 1)), ((16, 20), (28, 1))): b, s = bar(x, y, a, b_, 2.1); over(t, m, b, cyl(s if b_[0] < 16 else -s, 4 if b_[0] < 20 else 3)); b = (np.abs(x - b_[0]) < 3.2) & (y < 2.8); over(t, m, b, 3)
        over(t, m, (np.abs(x - 16) < 3.4) & (y > 16) & (y < 31), cyl((x - 16) / 3.4, 4)); d = hyp(x - 16, y - 14.5); a = np.arctan2(y - 14.5, x - 16) + f * pi / 16; over(t, m, d < 6.6 + 1.5 * (np.sin(a * 8) > 0), np.where((y - 14.5) - (x - 16) > 1, 5, np.where((y - 14.5) - (x - 16) > -5, 4, 3))); t[(d < 4.6) & (np.abs(np.sin(a * 2)) * d > 1.0)] = 1; t[d < 1.6] = 5; over(t, m, (np.abs(x - 16) < 5) & (y > 28) & (y < 31), np.where(x < 16, 5, 3)); K.put(504 + f * 32, 96, t, m)

    # ---- the golden chariot, a ram at its bow, running to the right; whoever rides stands behind its wall
    for f in range(4):
        x, y, t, m = new(80, 48); bob = (0, .6, 0, -.4)[f]; Y = y - bob
        b, s = bar(x, Y, (17, 24), (12, 45), 1.2); over(t, m, b, np.where(s < 0, 4, 2)); w = np.sin((x - 3) * .75 + f * 1.57) * 1.2 * np.clip((12 - x) / 8, 0, 1); b = (x > .8) & (x < 12.6) & (Y + w < 45.4) & (Y + w > 35.4 + (12.6 - x) * .28) & ~((x < 4.6) & (np.abs(Y + w - 41.2) < (4.6 - x) * .8)); over(t, m, b, np.where((Y + w > 43.6), 5, np.where(((x + f * 3) % 6 < 2), 4, 3)))       # a pennant
        wall = shape(x, Y, [(13, 13), (55, 13), (62, 20), (59, 33), (50, 30), (24, 27), (10, 31), (8, 22)]); k = np.where(Y > 26, 4, np.where(Y > 17, 3, 2)); k = np.where((np.abs((x - 12) % 11 - 5.5) > 4.9), 1, k); over(t, m, wall, k)
        for cx in (18, 29, 40): q = np.abs(x - cx - .5) + np.abs(Y - 22) * .8; t[wall & (np.abs(q - 3.4) < .7)] = 5; t[wall & (q < 1)] = 4
        rim = wall & ~(np.roll(wall, 2, 0)) & (Y > 24); t[rim] = 5; b, s = bar(x, Y, (11, 13.6), (57, 13.6), 1.5); over(t, m, b, np.where(Y > 14, 4, 2))
        head = shape(x, Y, [(52, 13), (60, 12), (66, 14), (74, 11.6), (78, 14.4), (78, 19), (73, 25), (69, 32), (62, 36), (54, 31)]); over(t, m, head, np.where(Y - (x - 66) * .6 > 29, 5, np.where(Y > 20, 4, np.where(Y > 15.6, 3, 2)))); t[head & (np.abs(x - 72.6 + (Y - 14) * .3) < .6) & (Y < 20)] = 2       # the head of a ram, chin low
        t[shape(x, Y, [(68, 27), (73, 24.6), (69, 23.6)])] = 0; t[(np.abs(x - 76.4) < .9) & (np.abs(Y - 18.4) < .8)] = 1
        sp = [(60.4 + (11 - 7.6 * q) * cos(1.25 + q * 7.4), 25.4 + (11 - 7.6 * q) * sin(1.25 + q * 7.4)) for q in [i / 22 for i in range(23)]]; b, s = curve(x, Y, sp, 4.0, 1.2); an = np.arctan2(Y - 25.4, x - 60.4); over(t, m, b, np.where((np.sin(an * 9) > .82), 2, np.where(s < -.35, 3, np.where(s < .35, 4, 5))))      # its horn, rolled up
        b, _ = curve(x, Y, sp, .1, .1); q = hyp(x - 60.4, Y - 25.4) < 1.4; t[q] = 1
        for cx in (21, 48):
            d = hyp(x - cx, y - 9.4); a = np.arctan2(y - 9.4, x - cx) + f * pi / 12; over(t, m, d < 9.2, 1); q = d < 6.6; t[q] = 0; sp = q & (np.abs(np.sin(a * 3)) * d < 1.5) & (d > 1); t[sp] = 4; q = (d < 9.2) & (d >= 6.6); t[q] = np.where((y - 9.4) - (x - cx) > 3, 5, np.where((y - 9.4) - (x - cx) > -5, 4, 2))[q]; over(t, m, d < 2.8, 4); t[d < 1.3] = 5
        K.put(696 + f * 80, 64, t, m)

    # ---- the grindstone in its frame
    for f in range(4):
        x, y, t, m = new(48, 48); cx, cy = 22, 26; wob = f * pi / 16
        for sx in (-1, 1): b, s = bar(x, y, (cx + 5, cy), (cx + 5 + sx * 13, 1.5), 1.9); over(t, m, b, cyl(s * -1, 3))
        d2 = hyp((x - cx - 6) / 14, (y - cy) / 17.5); d = hyp((x - cx) / 14, (y - cy) / 17.5); hull = (d2 < 1) | (d < 1) | (np.abs(y - cy) < 17.5) & (x > cx) & (x < cx + 6); hull &= hyp((x - cx - np.clip(x - cx, 0, 6)) / 14, (y - cy) / 17.5) < 1
        over(t, m, hull, np.where((y + f * 1.4 * np.sign(1)) % 5.6 < 1, 1, np.where(y > cy + 9, 3, 2))); q = d < 1; a = np.arctan2((y - cy) / 17.5, (x - cx) / 14) + wob; k = np.where((y - cy) - (x - cx) > 8, 4, np.where((y - cy) - (x - cx) > -8, 3, 2)); k = np.where((np.abs(np.sin(a * 4)) < .10) & (d > .3) & (d < .86), k - 1, k); k = np.where((noise(np.cos(a) * d * 9 + 20, np.sin(a) * d * 9 + 20) > .72), k - 1, k); t[q] = k[q]; t[q & (d > .93)] = 5; e = grow(q) & ~q & hull; t[e] = 1
        over(t, m, d < .24, 1); t[d < .13] = 4
        for sx in (-1, 1): b, s = bar(x, y, (cx - 3, cy), (cx - 3 + sx * 13, 1.5), 2.2); over(t, m, b, cyl(s * -1, 4))
        over(t, m, hyp(x - cx + 3, y - cy) < 3.0, 4); t[hyp(x - cx + 3.4, y - cy - .4) < 1.2] = 5; ca = f * pi / 2 + .4; ex, ey = cx - 3 + 7 * cos(ca), cy + 7 * sin(ca); b, s = bar(x, y, (cx - 3, cy), (ex, ey), 1.0); over(t, m, b, 4); over(t, m, hyp(x - ex, y - ey) < 1.8, 5)       # the crank
        over(t, m, (np.abs(x - cx + 1) < 17) & (y > 6) & (y < 10), np.where(y > 8.6, 4, 2)); K.put(f * 48, 128, t, m)

    # ---- the war drum: rest, struck, and the ring that runs over its skin
    for f in range(4):
        x, y, t, m = new(48, 48); cx, cy = 24, 26; r = (0, 1, .55, .2)[f]
        for sx in (-1, 1): b, s = bar(x, y, (24 + sx * 5, 14), (24 + sx * 17, 1.5), 2.4); over(t, m, b, cyl(-s, 3))
        over(t, m, (np.abs(x - 24) < 17) & (y > 4) & (y < 7.4), np.where(y > 6, 3, 2)); d = hyp(x - cx, y - cy); lit = (y - cy) - (x - cx); over(t, m, d < 20.6, np.where(lit > 8, 3, np.where(lit > -10, 2, 1)))
        a = np.arctan2(y - cy, x - cx); st = (np.abs(((a / pi * 8) % 1) - .5) < .13) & (d > 17.6) & (d < 20.4); t[st] = 5; sk = d < 16.6; over(t, m, sk, np.where(lit > 11, 4, np.where(lit > -13, 3, 2))); wave = (0, 3.5, 8.5, 13.5)[f]
        if f: q = sk & (np.abs(d - wave) < 1.5); t[q] = 5; q = sk & (np.abs(d - wave - 2.4) < .9); t[q] = 2
        for k in range(3): w = ((a - d * .16 - k * 2.094 + f * .0) % (2 * pi)); q = (d < 9.6) & (d > 2.4) & (w < 1.35 - d * .06); t[q] = 0       # the three commas, dark on the skin
        if f == 1: q = d < 4; t[q] = 5
        K.put(192 + f * 48, 128, t, m)

    # ---- stones thrown up and out by a blow
    st = [(K.random.uniform(-1, 1), K.random.uniform(.45, 1), K.random.uniform(1.5, 4.2), K.random.random() * 6) for _ in range(13)]
    for f in range(6):
        x, y, t, m = new(48, 48); u = (f + .55) / 6
        for i in range(5): cx = 24 + (i - 2) * 4.6 * (1 + u * .9); r = (7.6 - abs(i - 2) * 1.3) * (1 - u) ** .8 * (1.2 if f else .8); b, k = ball(x, y, cx, 1.5 + u * 4 + (i % 2) * 2, r + .1, r * .8 + .1); b &= y > 0; over(t, m, b & (r > 1), np.minimum(k + 1, 3))      # dust at the foot
        for a, v, r, q in st:
            px = 24 + a * 21 * u * (.6 + v * .5); py = 2 + v * 74 * u * (1 - u * .86); rr = r * (1 - max(0, u - .6) * 1.6)
            if py < 1 or rr < .8: continue
            c, s = cos(q + u * 7 * a), sin(q + u * 7 * a); X, Y = (x - px) * c + (y - py) * s, -(x - px) * s + (y - py) * c; b = (np.abs(X) < rr) & (np.abs(Y) < rr * .75) & (np.abs(X) + np.abs(Y) < rr * 1.35); over(t, m, b, np.where((y - py) - (x - px) > .6, 4, np.where((y - py) - (x - px) > -rr * .7, 3, 1)))
        K.put(384 + f * 48, 128, t, m)

    # ---- the hammer that splits the earth: held by the very end of its handle
    x, y, t, m = new(88, 104); X = x - 44; s = X / 3.4; over(t, m, (np.abs(X) < 3.4) & (y > 3) & (y < 66), np.where(((y + X * .8) % 8) < 1.6, 1, cyl(s))); b, k = ball(x, y, 44, 4.6, 4.4); over(t, m, b, k + 1)
    for yy in (22, 44): over(t, m, (np.abs(X) < 4.8) & (np.abs(y - yy) < 1.9), np.where(X < 0, 5, 3))
    over(t, m, (np.abs(X) < 6 + np.clip(y - 58, 0, 8) * .7) & (y > 58) & (y < 68), np.where(X < -4, 4, np.where(X < 4, 3, 2)))
    b = (np.abs(X) < 27) & (y > 67) & (y < 97); over(t, m, b, np.where(y > 90, 4, np.where(y < 73, 1, np.where(X * -.6 + (y - 82) * .8 > 0, 3, 2))))
    for sx in (-1, 1):
        E = X * sx; c = np.clip((E - 37) / 5, 0, 1) * 5; b = (E > 26) & (E < 42.4) & (y > 62 + c) & (y < 102 - c); over(t, m, b, np.where(y > 95, 5, np.where(y < 69, 1, np.where(E > 37, 4 if sx < 0 else 2, 3 if sx < 0 else 2)))); t[b & (np.abs(E - 37) < .6)] = 0; t[b & (np.abs(E - 29) < .6)] = 1
        for yy in (72, 82, 92): b = hyp(E - 33, y - yy) < 2; t[b] = 5; t[hyp(E - 33.6, y - yy + .8) < .9] = 1
        b, _ = curve(X * sx + 44, y, [(44 + 6, 96), (44 + 13, 101), (44 + 22, 102)], 2.6, .8); over(t, m, b, 5)        # horns on its brow
    ru = np.abs(np.abs(X) * 1.0 + np.abs(y - 82) * 1.0 - 11) < 1.1; ru |= (np.abs(X + 1.8 * np.sin((y - 82) * .8)) < 1) & (np.abs(y - 82) < 8); ru |= (np.abs(np.abs(X) - 18 - np.abs(np.abs(y - 82) - 4) * .7) < .9) & (np.abs(y - 82) < 8); q = grow(ru) & ~ru & (np.abs(X) < 24); t[q] = 0; t[ru & (np.abs(X) < 24)] = 5; K.put(936, 112, t, m)

    # ---- slabs of ground pushed up on edge, leaning to the right: grass on what was the top, broken earth below
    for v, pts in enumerate(([(6, 0), (15, 30), (27, 36), (38, 14), (40, 0)], [(8, 0), (12, 22), (22, 31), (33, 17), (38, 0)], [(5, 0), (17, 25), (30, 38), (36, 20), (42, 0)], [(10, 0), (18, 17), (27, 23), (35, 11), (38, 0)])):
        x, y, t, m = new(48, 40); body = shape(x, y, pts); A, B, C, D = pts[0], pts[1], pts[2], pts[3]; k = np.where(x - y * .55 < A[0] + 11, 3, 2); n = noise(x * .3 + v * 7, y * .3); k = np.where(n > .62, k - 1, k); face = shape(x, y, [B, C, D, (B[0] + 9, B[1] - 13)]); k = np.where(face, np.where(n > .6, 3, 4), k); over(t, m, body, k)
        for (a, b_) in ((B, (B[0] + 9, B[1] - 13)), ((B[0] + 9, B[1] - 13), D), ((B[0] + 9, B[1] - 13), (B[0] + 10, 0))): b, _ = bar(x, y, a, b_, .62); t[b & body] = 1
        b, _ = bar(x, y, B, C, 1.3); t[b & body] = 5
        for cx, r in ((A[0] + 1, 3.4), (D[0] + 4, 4.0), (24, 3.0)): b, kk = ball(x, y, cx, r * .5, r); b &= y > 0; over(t, m, b, kk)
        K.put(v * 48, 176, t, m)

    # ---- five weapons out of old tales, each pointing to the right
    def put_w(i, t, m): K.put(192 + i * 64, 176, t, m)
    x, y, t, m = new(64, 40); Y = y - 20       # the sword of the knights
    bl = (np.abs(Y) < np.clip((62.6 - x) * .62, 0, 4.6 + 1.2 * np.clip((30 - x) / 12, 0, 1))) & (x > 18); over(t, m, bl, np.where(np.abs(Y) < 1.2, 2, np.where(Y > 0, 4, 3))); t[bl & (np.abs(Y) < .6) & (x % 6 < 4)] = 5; t[bl & (Y > 3.2)] = 5
    over(t, m, (x > 5) & (x < 17) & (np.abs(Y) < 1.8), np.where((x + Y) % 4 < 1.2, 1, 3)); b, k = ball(x, y, 4.4, 20, 3.2); over(t, m, b, k + 1); b = shape(x, np.abs(Y), [(15, 0), (20, 0), (21, 5), (25, 11), (20, 11.6), (16, 7)]); over(t, m, b, np.where(Y > 0, 4, 3)); b, k = ball(x, y, 18.6, 20, 2.6); over(t, m, b, 5); put_w(0, t, m)
    x, y, t, m = new(64, 40); Y = y - 20       # the staff of the mages: a crescent that holds a crystal
    over(t, m, (x > 2) & (x < 44) & (np.abs(Y + np.sin(x * .25) * .6) < 1.6), np.where(Y > 0, 4, 2))
    for xx in (8, 24, 40): over(t, m, (np.abs(x - xx) < 1.8) & (np.abs(Y) < 2.8), np.where(Y > 0, 5, 3))
    b = (hyp(x - 51, Y) < 11.4) & (hyp(x - 54.4, Y) > 9.4); over(t, m, b, np.where(Y + (50 - x) * .4 > 0, 4, 3)); b = np.abs(x - 53) * .72 + np.abs(Y) < 6; over(t, m, b, np.where(Y - (x - 53) * .5 > 1.4, 5, np.where(Y > -1.4, 4, 3))); put_w(1, t, m)
    x, y, t, m = new(64, 40); Y = y - 20       # the bow of the archers, an arrow on the string
    for s in (1, -1): b, q = curve(x, y, [(40, 20), (39, 20 + s * 8), (32, 20 + s * 15), (24, 20 + s * 18)], 3.2, 1.1); over(t, m, b, np.where(q * s < 0, 5, 3) if s > 0 else np.where(q * s < 0, 4, 2)); b, _ = bar(x, y, (25, 20 + s * 17.6), (15, 20), .6); t[b] = 5; m |= b
    over(t, m, (np.abs(x - 40) < 2.8) & (np.abs(Y) < 4), np.where(Y > 0, 4, 2)); over(t, m, (x > 14) & (x < 54) & (np.abs(Y) < .9), 4); over(t, m, (x > 52) & (np.abs(Y) < (61.6 - x) * .5), 5); over(t, m, (x > 12) & (x < 20) & (np.abs(np.abs(Y) - 1.6) < 1), 4); put_w(2, t, m)
    x, y, t, m = new(64, 40); Y = y - 20       # the mace of the priests: six wings round a sun
    over(t, m, (x > 3) & (x < 42) & (np.abs(Y) < 1.8), np.where((x - Y) % 7 < 1.3, 1, np.where(Y > 0, 4, 2))); b, k = ball(x, y, 4, 20, 3); over(t, m, b, k + 1)
    for s in (0, 1, -1): b = shape(x, y, [(40, 20 + s * 6 - 2.6), (43, 20 + s * 12 - 3.4 + abs(s)), (52, 20 + s * 13.6 - 3), (58, 20 + s * 8 - 1), (58, 20 + s * 7 + 1), (52, 20 + s * 13.6 + 3), (43, 20 + s * 12 + 3.4 - abs(s)), (40, 20 + s * 6 + 2.6)]); over(t, m, b, np.where(Y > s * 11, 4, 3))
    b, k = ball(x, y, 50, 20, 6.4); over(t, m, b, k + 1); b = (np.abs(Y) < 1.0) & (np.abs(x - 50) < 4) | (np.abs(x - 50) < 1) & (np.abs(Y) < 4); t[b] = 5; b = shape(x, y, [(57, 17), (62.6, 20), (57, 23)]); over(t, m, b, 5); put_w(3, t, m)
    x, y, t, m = new(64, 40); Y = y - 20       # the crooked dagger of the assassins
    b = shape(x, y, [(20, 15), (30, 13), (42, 16), (52, 22), (61, 32), (48, 29.4), (38, 26), (28, 25.4), (20, 25)]); over(t, m, b, np.where(y - (13 + ((x - 24) / 37) ** 2 * 15) > 6, 5, np.where(y - (13 + ((x - 24) / 37) ** 2 * 15) > 3, 3, 2)))
    for xx in (28, 35, 42): q = b & (np.abs(x - xx - (y - 20) * .6) < .7) & (np.abs(y - 18 - (xx - 28) * .22) < 2.6); t[q] = 5
    over(t, m, (x > 6) & (x < 20) & (np.abs(Y) < 2.1), np.where((x + Y) % 4 < 1.3, 1, 3)); b, k = ball(x, y, 5, 20, 3.6); over(t, m, b, k); t[hyp(x - 5, Y) < 1.3] = 5; b, q = curve(x, y, [(17, 9), (21, 14), (20.6, 20), (21, 26), (17, 31)], 2.0, 1.2); over(t, m, b, np.where(q < 0, 4, 3)); put_w(4, t, m)

    # ---- rocks that lose their weight
    for v in range(4):
        x, y, t, m = new(32, 32); r = (11, 8.6, 12.4, 7)[v]; X, Y = x - 16, y - 16; a = np.arctan2(Y, X); q = v * 1.7 + np.round((a + v) / .9) * .9; R = r * (.86 + .14 * np.cos((a - q) * 1.0) + .10 * np.sin(np.round((a + v) / .9) * 2.3 + v)); b = hyp(X, Y * 1.15) < R; u = Y - X * .7; k = np.where(u > r * .55, 4, np.where(u > -r * .35, 3, np.where(u > -r * .9, 2, 1))); cr = np.abs(X * .7 + Y * .3 + 2 * np.sin(Y * .6 + v)) < .7; t = np.where(cr, 1, k); t, m = outline(np.where((u > r * .9), 5, t), b); K.put(512 + v * 32, 176, t, m)

    # ---- a gust at the heels, streaming to the left
    for f in range(4):
        x, y, t, m = new(32, 16)
        for i, (yy, L, w) in enumerate(((3, 22, 1.5), (8, 28, 1.9), (12.6, 18, 1.2))): hd = 31 - ((f * 5 + i * 7) % 12); v = np.clip((hd - x) / L, 0, 1); b = (v > 0) & (v < 1) & (np.abs(y - yy - 1.4 * np.sin(v * 5 + i)) < w * (1 - v) ** .6); t[b] = np.where(v < .2, 5, np.where(v < .55, 4, 3))[b]; m |= b
        K.put(696 + f * 32, 160, t, m)
    for f in range(2): x, y, t, m = new(16, 32); X = np.abs(x - 8); over(t, m, (X < 1) & (y > 3) & (y < 24), 4); over(t, m, (y > 21) & (X < (30.4 - y) * .5), 5); over(t, m, (y > 1.4) & (y < 9) & (np.abs(X - 1.9 + (y - 5) * .1) < 1.1), 4 - f); K.put(824 + f * 16, 160, t, m)
