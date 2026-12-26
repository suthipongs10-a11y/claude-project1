"""The priest's two ways: marble, bells, wings and a dove for the blessings; lance, chains, seal, scales and a book for the judgement."""
import math
import numpy as np


def draw(K):
    new, over, bar, ball, outline, grow, noise = K.new, K.over, K.bar, K.ball, K.outline, K.grow, K.noise
    S, C, R = math.sin, math.cos, math.radians

    def quill(t, m, x, y, bx, by, an, L, wide, tones=(2, 4, 5), curl=0., lit=-1):
        """one feather: root, direction (0 = up, + = to the right), dark rim on the lower side, light shaft"""
        s, c = S(an), C(an); dx, dy = x - bx, y - by; v = dx * s + dy * c; w = dx * c - dy * s + curl * (v / L) ** 2
        hw = wide * np.sqrt(np.clip(v / (L * .22), 0, 1)) * np.clip((L - v) / (L * .30), 0, 1) ** .6; q = (v >= 0) & (v < L) & (np.abs(w) <= hw)
        t[q] = np.where((np.abs(w) > hw - 1) & (w * lit < 0), tones[0], np.where(np.abs(w) < .6, tones[2], tones[1]))[q]; m |= q

    def dim(t): return np.where(t > 1, t - 1, t)        # a shade darker, so that the shape still shows in full sunlight

    def ell(x, y, cx, cy, rx, ry): return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2

    # ---- the angel of the dawn, 112 x 104: wings closed, opening, open, breathing
    for f, u in enumerate((.04, .34, .70, 1., .92)):
        x, y, t, m = new(112, 104); X = np.abs(x - 56); sgn = np.where(x < 56, -1, 1)
        arm = lambda q: (5 + 27 * q * (.30 + .70 * u), 57 + (17 * S(q * 2.1)) * (.55 + .45 * u))
        for k in range(12):      # flight feathers, the innermost first
            q = k / 11; bx, by = arm(q); an = R(172 - 20 * q) * (1 - u) + R(168 - 130 * q ** 1.15) * u; quill(t, m, X, y, bx, by, an, (21 + 13 * q - 3 * (q > .95)) * (.80 + .20 * u), 3.7, (1 if k % 2 else 2, 3 if k % 2 else 4, 5), 3 * u, 1)
        for k in range(9):       # coverts
            q = k / 8; bx, by = arm(q); an = R(174 - 18 * q) * (1 - u) + R(164 - 116 * q) * u; quill(t, m, X, y, bx, by + 1, an, 11 + 4 * q, 3.0, (2, 4, 5), 1 * u, 1)
        for k in range(50):      # the leading edge
            bx, by = arm(k / 49); q = np.hypot(X - bx, y - by) < 2.4 - .9 * k / 49; t[q] = np.where(y > by - .2, 5, 3)[q]; m |= q
        t[:], m[:] = outline(t, m)
        over(t, m, (ell(x, y, 56, 69, 6.8, 6.4) < 1) | (np.abs(x - 56) < 6.2 - (70 - y) * .10) & (y > 56) & (y < 70), np.where(x < 53, 3, 2))       # hair
        hem = 5 + 2.2 * np.sin(x * .62 + f * 1.1) + (np.abs(x - 56) > 9) * 3; Y = np.clip((44 - y) / 38, 0, 1); hw = np.where(y > 44, 4.6 + (y - 44) * .11, 4.6 + 8.6 * Y ** .8); s = (x - 56 - np.sin(y * .10 + f) * 1.2 * Y) / hw      # the robe, blown a little to and fro
        fold = np.sin(s * 6.2 + y * .05 + .6); k = np.where(s > .62, 2, np.where(fold > .45, 5, np.where(fold > -.35, 4, 3))); k = np.where((s > .2) & (fold < -.35), 2, k); over(t, m, (np.abs(s) < 1) & (y > hem) & (y < 60.5), k)
        b = (np.abs(x - 56) < 2.2) & (y > hem + 7) & (y < 43); t[b] = np.where(np.abs(x - 56) < 1.1, 1, 2)[b]; b = (np.abs(x - 56) < 5) & (np.abs(y - 44) < 1.4); t[b] = 1; b = ((np.abs(x - 56) < .6) & (np.abs(y - 28) < 4) | (np.abs(x - 56) < 1.9) & (np.abs(y - 29.5) < .6)); t[b] = 5      # stole, girdle, cross
        hx, hy = (2.2, 51) if f == 0 else (2.2 + 17 * u, 51 - 6 * u + 5 * S(u * 3.1))
        for sd in (-1, 1):       # sleeves and open hands
            b, l = bar(x, y, (56 + sd * 5.4, 57), (56 + sd * hx, hy), 2.7); b2 = np.hypot(x - 56 - sd * hx, y - hy + 1) < 3.2; over(t, m, b | b2, np.where((l * sd < -.1) if sd < 0 else (l > .2), 3, 4) if u > .1 else np.where(x < 56, 4, 3)); over(t, m, np.hypot(x - 56 - sd * (hx + 1.8 * u), y - hy - .8) < 1.7, 5)
        b, k = ball(x, y, 56, 68, 4.7, 5.2, .3); over(t, m, b, k + 1); b = (y > 69.4 + np.abs(x - 55) * -.3 + 1.6) & (ell(x, y, 56, 69, 5.6, 5.9) < 1); t[b] = np.where(x < 55, 3, 2)[b]
        for ex in (54, 58): t[(np.abs(x - ex) < 1.1) & (np.abs(y - 67.5) < .6)] = 1       # closed eyes
        d = ell(x, y, 56, 80, 8.6, 2.9); b = (d < 1.25) & (d > .52); over(t, m, b, np.where((x < 57) | (y < 80), 5, 4)); K.put(f * 112, 0, t, m)

    # ---- light that falls through a gap: two bundles of slanting rays, 56 x 104, without a rim
    for f in range(2):
        x, y, t, m = new(56, 104); u = 1 - y / 104
        for cx, sp, wd, k, lo in (((0, 0, 1.6, 5, 4), (-5, -11, 2.2, 4, 16), (5, 12, 1.9, 4, 10), (-9, -17, 1.0, 5, 30), (9, 16, 1.2, 3, 24), (2.4, 5, .8, 3, 0)) if f == 0 else ((-1, 0, 2.4, 4, 8), (4.6, 9, 1.2, 5, 2), (-5, -9, 1.4, 5, 12), (-8, -18, 1.8, 3, 26), (8.5, 17, 1.5, 4, 20), (-2.6, -4, .8, 3, 0))):
            c = 28 + cx + sp * u; b = (np.abs(x - c) < wd * (.55 + u * .8)) & (y > lo + 5 * np.sin(x * 1.7 + f)) & (noise(x * .5 + f * 9, y * .12) > .16 + .55 * np.clip((y - 84) / 20, 0, 1)); t[b] = k; m |= b
        K.put(560 + f * 56, 0, t, K.clean(m, 5))

    # ---- the sun behind the hills, 160 x 80: its rays breathe
    for f in range(2):
        x, y, t, m = new(160, 80); d = np.hypot(x - 80, y + 1); a = np.arctan2(y + 1, x - 80)
        for k in range(17):
            an = math.pi * (k + .0) / 16; L = (75 - f * 4 if k % 2 == 0 else 58 + f * 5); w = 3.2 if k % 2 == 0 else 2.2; v = (x - 80) * C(an) + (y + 1) * S(an); q = -(x - 80) * S(an) + (y + 1) * C(an); hw = np.clip((L - v) / (L - 42), 0, 1) * w; b = (v > 42) & (v < L) & (np.abs(q) < hw); over(t, m, b, np.where(np.abs(q) < .8, 5, np.where(q > 0, 4, 3)))
        over(t, m, (d < 38) & (d > 35), np.where(x < 80, 5, 4)); b = d < 32; over(t, m, b, np.where(d > 29.5, 4, np.where(d > 27.8, 2, np.where(d < 14, 4, 3)))); b = (d < 27) & (d > 15) & (np.abs(np.sin(a * 8)) * d < 3.4); t[b] = 2; t[(d < 14) & (d > 12.6)] = 5; K.put(672 + f * 160, 0, t, m)

    # ---- the lance of judgement, 16 x 80, point up; a gleam runs over the blade
    for f in range(2):
        x, y, t, m = new(16, 80); X = x - 8; over(t, m, (np.abs(X) < 1.3) & (y > 4) & (y < 56), np.where(((y + X) % 6) < 1.2, 1, np.where(X < 0, 4, 2)))
        b = (np.abs(X) < 3 - np.abs(y - 44) * .8); over(t, m, b, np.where(X < 0, 5, 3)); b = (np.abs(X) < 2.4 - np.abs(y - 4) * .5) & (y > 1); over(t, m, b, np.where(X < 0, 4, 2))
        b = (np.abs(X) < 7) & (np.abs(y - 50.5 - np.abs(X) ** 1.6 * .16) < 1.7); over(t, m, b, np.where(y > 51 + np.abs(X) * .3, 5, 3)); w = np.where(y < 60, 2.4 + (y - 52) * .22, 4.2 * np.clip((78.6 - y) / 18.6, 0, 1) ** .8); b = (np.abs(X) < w) & (y > 52); g = np.abs(y - 60 - f * 9 + X) < 2.2
        over(t, m, b, np.where(np.abs(X) < .7, 5, np.where(g, 5, np.where(X < 0, 4, 2)))); K.put(992 + f * 16, 0, t, m)

    # ---- a white dove that beats its wings, 32 x 24, flying to the right
    for f, (wa, wl) in enumerate(((-6, 12.4), (30, 13.4), (84, 12), (150, 11.4), (116, 11), (48, 13))):
        x, y, t, m = new(32, 24)
        for k in range(4): quill(t, m, x, y, 9.5, 10, R(252 + k * 12), 9.4, 1.5, (2, 4, 4))      # tail
        w = np.zeros_like(m); tw = np.zeros_like(t)
        for k in range(4): quill(tw, w, x, y, 13.5 + k * .6, 12, R(-wa * .9 + 26 - (3 - k) * 11 if wa < 100 else -wa + 24 + (3 - k) * 10), wl * .8 - (3 - k), 1.9, (1, 2, 3))       # the far wing
        t[w] = tw[w]; m |= w; t[:], m[:] = outline(t, m); b, k = ball(x, y, 15, 9.8, 7.6, 3.2, .25); over(t, m, b, k + 1); b, k = ball(x, y, 21.6, 12.2, 2.5, 2.5, .5); over(t, m, b, k + 1); t[b & (x < 21)] = 4; b = (np.abs(y - 11.6 + (x - 24) * .3) < .9) & (x > 23.8) & (x < 26.4); t[b] = 2; m |= b; t[(np.abs(x - 22.5) < .6) & (np.abs(y - 12.5) < .6)] = 0
        w = np.zeros_like(m); tw = np.zeros_like(t); lo = wa > 100
        for k in range(6): quill(tw, w, x, y, 12.4 + k * 1.2, 11.5, R(-wa + (5 - k) * (9 if lo else -12)), (wl - (5 - k) * 1.3) * (1 if lo or wa > 60 else 1.0), 1.8, (2, 4, 5))
        o = grow(w) & ~w; t[o] = 0; m |= o | w; t[w] = tw[w]; K.put(672 + f * 32, 80, t, m)

    # ---- ten letters of the scripture, 16 x 24
    L = [[(3, 4, 3, 20), (3, 20, 11, 15), (11, 15, 3, 11)], [(8, 3, 8, 21), (3, 15, 13, 15), (4, 8, 12, 8)], [(3, 4, 8, 20), (8, 20, 13, 4), (5, 10, 11, 10)], [(4, 4, 4, 20), (12, 4, 12, 20), (4, 14, 12, 10)], [(8, 3, 8, 13), (8, 13, 3, 20), (8, 13, 13, 20)],
         [(4, 20, 12, 20), (12, 20, 4, 4), (4, 4, 12, 4)], [(8, 3, 8, 21), (8, 21, 13, 16), (8, 13, 3, 9)], [(3, 12, 8, 19), (8, 19, 13, 12), (13, 12, 8, 5), (8, 5, 3, 12)], [(4, 3, 4, 20), (4, 20, 12, 17), (4, 12, 11, 12), (11, 12, 11, 4)], [(3, 4, 13, 20), (13, 4, 3, 20), (8, 12, 8, 21)]]
    for i, p in enumerate(L):
        x, y, t, m = new(16, 24); b = np.zeros_like(m)
        for (ax, ay, bx, by) in p: b |= bar(x, y, (ax, ay), (bx, by), 1.35)[0]
        over(t, m, b, np.where(b & ~np.roll(b, 1, 1), 5, np.where(y > 12, 3, 2))); K.put(864 + i * 16, 80, t, m)

    # ---- the front of the temple, 112 x 112: two pillars, an arch, a gable with the sun in it
    x, y, t, m = new(112, 112); X = x - 56; A = np.abs(X)
    for hw, a, b_ in ((54, 0, 4), (49, 4, 8)): b = (A < hw) & (y > a) & (y < b_) & (A > 26); over(t, m, b, np.where(y > b_ - 1.2, 5, 3))       # steps on both sides
    def pillar(cx, hw, a, b_):
        q = (x - cx) / hw; over(t, m, (np.abs(q) < 1) & (y > a) & (y < b_), np.where(np.abs((q * 3.5) % 1 - .5) > .36, 2, np.where(q < -.2, 5, np.where(q < .45, 4, 3)))); over(t, m, (np.abs(x - cx) < hw + 2.6) & (y > a - 1) & (y < a + 4), np.where(y > a + 2.6, 5, 3)); over(t, m, (np.abs(x - cx) < hw + 1.6 + np.clip(y - b_ + 5, 0, 5) * .5) & (y > b_ - 5) & (y < b_ + 1), np.where(y > b_ - 1, 5, np.where(x < cx, 4, 3)))
        for sd in (-1, 1): over(t, m, np.hypot(x - cx - sd * (hw + 1.6), y - b_ + 3.4) < 2.3, np.where(np.hypot(x - cx - sd * (hw + 1.6), y - b_ + 3.4) < 1, 1, 4))
    pillar(16, 6.6, 9, 66); pillar(96, 6.6, 9, 66); pillar(33, 4, 9, 60); pillar(79, 4, 9, 60)
    r = np.hypot(X, y - 50); b = (y > 50) & (y < 69) & (A < 39) & (r > 19); over(t, m, b, np.where(r < 22, 5, np.where((np.abs(np.arctan2(y - 50, X) * 7 % 1.57 - .78) < .09) | (y > 66.5), 2, np.where(X < 0, 4, 3))))       # the arch
    over(t, m, (A < 52) & (y > 68) & (y < 77), np.where(y > 75.2, 5, np.where(y < 70, 2, np.where(((x + 1) % 9) < 5.2, 4, 2)))); over(t, m, (A < 55) & (y > 77) & (y < 80.5), np.where(y > 79, 5, 3)); g = 80.5 + (54 - A) * .47; over(t, m, (y > 80.5) & (y < g) & (A < 54), np.where(y > g - 3.6, np.where(X < 0, 5, 3), 2))
    d = np.hypot(X, y - 89); a = np.arctan2(y - 89, X); over(t, m, d < 6.5 + 1.8 * np.cos(a * 8), np.where(d < 3.2, 5, np.where(X < 0, 4, 3)))
    for sd in (-1, 1): b, k = ball(x, y, 56 + sd * 51, 84, 3, 3.6); over(t, m, b, k + 1)
    over(t, m, (np.abs(X) < 1.2) & (y > 104.5) & (y < 111) | (A < 3.4) & (np.abs(y - 108.4) < 1), 5); K.put(0, 104, t, m)

    # ---- one pillar, whole and broken, 24 x 80; three candles and a bowl on a foot, 24 x 32
    for f in range(2):
        x, y, t, m = new(24, 80); q = (x - 12) / 6.2; top = 65 if f == 0 else 27 + 4 * np.sin(x * 1.1) - (x - 12) * .7
        over(t, m, (np.abs(q) < 1) & (y > 6) & (y < top), np.where(np.abs((q * 3) % 1 - .5) > .35, 2, np.where(q < -.15, 5, np.where(q < .45, 4, 3)))); over(t, m, (np.abs(x - 12) < 10.6) & (y > 0) & (y < 4), np.where(y > 2.6, 5, 3)); over(t, m, (np.abs(x - 12) < 8.4) & (y > 4) & (y < 8), np.where(y > 6.6, 5, np.where(x < 12, 4, 2)))
        if f == 0:
            over(t, m, (np.abs(x - 12) < 6.4 + np.clip(y - 64, 0, 9) * .42) & (y > 62) & (y < 73), np.where(np.abs((x * .5) % 2 - 1) < .4, 2, np.where(x < 12, 5, 3)))
            for sd in (-1, 1): r = np.hypot(x - 12 - sd * 7.4, y - 70); over(t, m, r < 3, np.where(r < 1, 1, np.where(sd < 0, 5, 3)))
            over(t, m, (np.abs(x - 12) < 11) & (y > 73) & (y < 77.5), np.where(y > 76, 5, 3))
        else: b = (np.abs(q) < 1) & (y > top - 2.2) & (y < top); t[b] = np.where(x < 14, 5, 4)[b]
        K.put(112 + f * 24, 104, t, m)
    x, y, t, m = new(24, 32)
    for cx, h, r in ((12, 21, 2.6), (5.4, 13, 2.4), (18.6, 16, 2.4)): over(t, m, (np.abs(x - cx) < r) & (y > 3) & (y < h), np.where(x < cx - .4, 5, np.where(x < cx + 1, 4, 2))); fl = y - h - 1; over(t, m, (np.abs(x - cx) < 2.2 * np.sqrt(np.clip(fl / 2, 0, 1)) * np.clip((7.5 - fl) / 5.5, 0, 1)) & (fl > 0), np.where(fl < 3.4, 5, 3))
    over(t, m, (np.abs(x - 12) < 10.6) & (y > 0) & (y < 4), np.where(y > 2.6, 5, 3)); K.put(112, 184, t, m)
    x, y, t, m = new(24, 32); over(t, m, (np.abs(x - 12) < 1.9 + np.clip(5 - y, 0, 5) * 1.0) & (y > 0) & (y < 16), np.where(x < 12, 4, 2)); b, k = ball(x, y, 12, 12, 3.2, 2.2); over(t, m, b, k + 1); b = (((x - 12) / 9.6) ** 2 + ((y - 23) / 7.5) ** 2 < 1) & (y < 23); over(t, m, b, np.where(x < 9, 4, np.where(x < 15, 3, 2))); over(t, m, (np.abs(x - 12) < 10.8) & (np.abs(y - 23.6) < 1.5), np.where(x < 13, 5, 3)); K.put(136, 184, t, m)

    # ---- the scales, 96 x 72: a sword is their pillar. They swing
    for f, tilt in enumerate((0, 6, 0, -6)):
        x, y, t, m = new(96, 72); X = x - 48; b, l = bar(x, y, (9, 57 - tilt), (87, 57 + tilt), 1.8); lean_ = (y - 57 - X / 39 * tilt)
        for sd in (-1, 1):       # threads and pans
            ex, ey = 48 + sd * 38, 57 + sd * tilt; py = ey - 32
            for dx in (-10, 0, 10): q, _ = bar(x, y, (ex, ey), (ex + dx, py), .62); q &= ~m; t[q] = 4 if dx <= 0 else 3; m |= q
            q = (((x - ex) / 11.6) ** 2 + ((y - py) / 6.6) ** 2 < 1) & (y < py); over(t, m, q, np.where(x < ex - 4, 4, np.where(x < ex + 4, 3, 2))); over(t, m, (np.abs(x - ex) < 12.6) & (np.abs(y - py) < 1.3), np.where(x < ex + 2, 5, 3)); q, k = ball(x, y, ex, ey, 2.4); over(t, m, q, k + 1)
            q = np.hypot(x - ex, y - py - 4.4) < 3.4; over(t, m, q, np.where(np.hypot(x - ex + 1, y - py - 5.2) < 1.8, 5, 4)) if sd < 0 else over(t, m, (np.abs(x - ex) < .9) & (y > py + 1.3) & (y < py + 9) | (np.abs(x - ex) < 2.6) & (np.abs(y - py - 6.2) < .9), 5)      # a pearl against a cross
        w = np.where(y < 12, np.clip((y - 1) / 11, 0, 1) * 3.6, 3.6); over(t, m, (np.abs(X) < w) & (y > 1) & (y < 50), np.where(np.abs(X) < .7, 5, np.where(X < 0, 4, 2))); over(t, m, b, np.where(lean_ > .4, 5, np.where(lean_ > -.8, 4, 2)))
        over(t, m, (np.abs(X) < 9) & (np.abs(y - 51 + np.abs(X) * .16) < 1.8), np.where(y > 50.6 - np.abs(X) * .16, 5, 3)); over(t, m, (np.abs(X) < 1.7) & (y > 58) & (y < 65), np.where(((y + X) % 3) < 1, 1, 3)); q, k = ball(x, y, 48, 57, 4.4); over(t, m, q, np.where(np.hypot(X, y - 57) < 1.8, 5, k)); q, k = ball(x, y, 48, 67.4, 3.2); over(t, m, q, k + 1); K.put(160 + f * 96, 104, t, m)

    # ---- the seal that is pressed on the ground, 96 x 72
    x, y, t, m = new(96, 72); X = x - 48; A = np.abs(X); s = X / 40
    over(t, m, (A < 5.4 + np.clip(34 - y, 0, 12) ** 1.35 * .9) & (y > 22) & (y < 52), np.where(X < -7, 4, np.where(X < -1, 5, np.where(X < 5, 3, 2)))); over(t, m, (A < 8.6) & (np.abs(y - 41) < 2.2), np.where(X < 2, 5, 3))
    over(t, m, (A < 41 + (y > 9) * 2) & (y > 3) & (y < 25 - np.clip(A - 38, 0, 9) * .9), np.where(y > 21, 5, np.where(y < 8, np.where(s < 0, 3, 1), np.where(s < -.55, 4, np.where(s < .35, 3, 2))))); t[(A < 43) & (np.abs(y - 8.4) < .6)] = 1; t[(A < 41) & (np.abs(y - 20.6) < .6)] = 1
    for cx in (-32, -19, 0, 19, 32): b = (np.abs(X - cx) < 1.1) & (np.abs(y - 14.5) < 4.4) | (np.abs(X - cx) < 3.4) & (np.abs(y - 15.6) < 1.1); t[b] = 5 if cx < 10 else 4
    b, k = ball(x, y, 48, 58, 9.4, 9); over(t, m, b, k + 0); b, k = ball(x, y, 48, 58, 4, 4); over(t, m, b, k + 2)
    for sd in (-1, 1):
        w = np.zeros_like(m); tw = np.zeros_like(t); XX = X * sd
        for k in range(5): quill(tw, w, XX, y, 7.5, 53 + k * .8, R(104 - k * 13), 22 - k * 2.0 - (k == 0) * 4, 2.6, (1, 3 if sd > 0 else 4, 5), 1)
        o = grow(w) & ~w & ~m; t[o] = 0; w &= ~m; t[w] = tw[w]; m |= w | o
    K.put(544, 104, t, m)

    # ---- the open book, 48 x 40; a leaf turns over
    for f in range(6):
        x, y, t, m = new(48, 40); X = x - 24; A = np.abs(X); q = A / 21; lo = 8 + 3.2 * np.sin(np.clip(q, 0, 1) * 2.4); hi = lo + 21 - q * 1.5
        over(t, m, (A < 22.6) & (y > 4.6 + q * 1.6) & (y < 29.4 + q * 1.2), np.where(y < 7 + q * 1.6, 1, 2)); over(t, m, (A < 21) & (y > lo) & (y < hi), np.where(A < 1.6, 2, np.where(A > 19.8, 3, np.where(X < 0, 5, 4)))); ln = (np.abs((hi - y) % 4 - 2.2) < .55) & (A > 4) & (A < 17.5) & (y > lo + 2) & (y < hi - 2) & (noise(x * .6, np.floor((hi - y) / 4) * 5.3) > .30); t[ln] = 2
        b = (np.abs(X + 11.5) < 2.6) & (np.abs(y - hi + 5.4) < 2.4); t[b & (y > lo)] = 1; t[(np.abs(X + 11.5) < .7) & (np.abs(y - hi + 5.4) < 1.6)] = 5       # a painted letter
        th = math.pi * (f + .5) / 6; ex = 20 * C(th); up = 13 * S(th); k = np.clip(X / ex, 0, 1) if abs(ex) > .5 else np.zeros_like(X); in_ = (X * ex >= 0) & (np.abs(X) < abs(ex)); l2 = 8 + 3 * np.sin(k * 2) + up * k ** .8 * .6; b = in_ & (y > l2) & (y < l2 + 20.5 - k * 1); over(t, m, b, np.where(k > .92, 5, np.where((np.abs((l2 + 20 - y) % 4 - 2) < .5) & (k > .2) & (k < .85), 3, 4 if ex < 0 else 5)))
        over(t, m, (np.abs(X - 3) < 1.1) & (y > 1.2) & (y < 7), 3); K.put(160 + f * 48, 176, np.where((t == 5) | (t < 3), t, t - 1), m)

    # ---- a shield seen from the front, from the side, from its edge, 32 x 40
    for f, (sq, off) in enumerate(((1, 0), (.62, 1.4), (.24, 1.6))):
        x, y, t, m = new(32, 40); X = (x - 16) / sq
        def heat(g): return np.abs(X) < (13.4 - g) * np.where(y > 19, 1, np.sqrt(np.clip(1 - ((19 - y) / (17.4 - g)) ** 2, 0, 1)))
        top = 36.5 - np.abs(np.abs(X) - 6.7) * .34
        if f: over(t, m, (np.abs((x - 16 + off * 1.4) / sq) < 13.4 * np.where(y > 19, 1, np.sqrt(np.clip(1 - ((19 - y) / 17.4) ** 2, 0, 1)))) & (y < top) & (y > 2), 1)
        over(t, m, heat(0) & (y < top), np.where(X < 0, 5, 3)); b = heat(2.6) & (y < top - 2.6); t[b] = np.where(X < 0, 3, 2)[b]; b = heat(2.6) & ~heat(3.7) & (y < top - 2.6); t[b] = 1; b = heat(3.2) & (y < top - 3) & ((np.abs(X) < 1.9 / max(.6, sq)) | (np.abs(y - 23) < 1.9)); t[b] = np.where((X < .5) | (y > 24), 5, 4)[b]; b, k = ball(x, y, 16, 23, max(1.2, 4.2 * sq), 4.2); over(t, m, b, k + 1) if f < 2 else None; K.put(448 + f * 32, 176, t, m)

    # ---- banks of cloud
    def cloud(w, h, balls, X, Y):
        x, y, t, m = new(w, h); hgt = np.full((h, w), -9.)
        for cx, cy, r in balls:
            d, k = ball(x, y, cx, cy, r, r * .86, .1); z = np.where(d, np.sqrt(np.clip(1 - ((x - cx) / r) ** 2 - ((y - cy) / (r * .86)) ** 2, 0, 1)) * r + cy * .3, -9); b = d & (z > hgt) & (y > 3); t[b] = (k + 1)[b]; hgt[b] = z[b]; m |= b
        t = np.where(m & (y < 7), np.minimum(t, 2), t); K.put(X, Y, *outline(t, m & (x > 1) & (x < w - 1) & (y < h - 1)))
    cloud(96, 40, [(14, 10, 10), (30, 16, 14), (48, 21, 17), (66, 16, 14), (82, 10, 10), (40, 9, 12), (58, 8, 12)], 544, 176); cloud(96, 32, [(16, 8, 10), (34, 15, 13), (54, 13, 13), (72, 9, 11), (84, 6, 7), (44, 7, 9)], 832, 184); cloud(96, 32, [(12, 6, 8), (28, 10, 11), (50, 15, 14), (68, 12, 12), (82, 8, 9), (60, 6, 9)], 928, 184)

    # ---- the winged sword over a head, 64 x 48: the wings open
    for f, u in enumerate((.08, .45, .82, 1., .93)):
        x, y, t, m = new(64, 48); X = np.abs(x - 32)
        for k in range(7): q = k / 6; quill(t, m, X, y, 3 + 4 * q * u, 15 + 5 * q, R(112 - 74 * q) * u + R(18) * (1 - u), (15 + 11 * q - 5 * (q > .9)) * (.7 + .3 * u), 2.7, (1, 3 if k % 2 else 4, 5), 2 * u, 1)
        t[:], m[:] = outline(t, m); XX = x - 32; w = np.where(y > 39, np.clip((46.6 - y) / 7.6, 0, 1) * 3, 3); over(t, m, (np.abs(XX) < w) & (y > 14) & (y < 46.6), np.where(np.abs(XX) < .7, 3, np.where(XX < 0, 5, 4))); over(t, m, (np.abs(XX) < 8.4) & (np.abs(y - 13.6 - np.abs(XX) * .18) < 1.6), np.where(y > 13.6 + np.abs(XX) * .18, 5, 3)); over(t, m, (np.abs(XX) < 1.5) & (y > 5) & (y < 12), np.where((y % 2.6) < 1, 1, 3)); b, k = ball(x, y, 32, 3.6, 2.5); over(t, m, b, k + 1); K.put(640 + f * 64, 104, np.where(np.abs(XX) < 3, t, dim(t)), m)

    # ---- a bell that hangs from its ring, 32 x 32
    x, y, t, m = new(32, 32); X = x - 16; over(t, m, np.hypot(X, y - 3.6) < 2.5, np.where(X < 0, 4, 2)); r = np.hypot(X, y - 28); over(t, m, (r < 3) & (r > 1.1), 4); w = 5.4 + np.clip((24 - y) / 17, 0, 1) ** 2.2 * 6.2; top = 26 - np.abs(X) ** 2 * .13
    s = X / w; over(t, m, (np.abs(s) < 1) & (y > 6) & (y < top), np.where(s < -.62, 3, np.where(s < -.2, 5, np.where(s < .3, 4, np.where(s < .7, 3, 2))))); over(t, m, (np.abs(X) < 13) & (np.abs(y - 6.4) < 1.6), np.where(X < 2, 5, 3)); t[(np.abs(s) < .96) & ((np.abs(y - 11.4) < .6) | (np.abs(y - 19.6) < .6))] = 1; K.put(960, 104, t, m)
    x, y, t, m = new(32, 8); d = ell(x, y, 16, 4, 13, 2.6); over(t, m, (d < 1.1) & (d > .46), np.where((x < 18) | (y < 4), 5, 4)); K.put(960, 136, t, m)       # a halo

    # ---- a length of chain, 8 x 48: a gleam runs along the links
    for f in range(4):
        x, y, t, m = new(8, 48); X = x - 4
        for j in range(4): v = y - j * 12 - 6; e = (X / 3.0) ** 2 + (v / 4.6) ** 2; b = (e < 1) & (e > .24); g = (j + f) % 4 == 0; over(t, m, b, np.where((X < 0) | (v > 2.4), 5 if g else 4, 4 if g else 2))
        for j in range(5): v = y - j * 12; b = (np.abs(X) < 1.2) & (np.abs(v) < 3.4); g = (j + f) % 4 == 0; over(t, m, b, np.where(X < 0, 5 if g else 3, 4 if g else 2))
        K.put(992 + f * 8, 104, t, m)

    # ---- a lily like a spearhead that shoots out of the ground, 32 x 64
    for f, (h, o) in enumerate(((16, 0), (44, .35), (61, .85), (61, 1), (60, 1), (58, 1))):
        x, y, t, m = new(32, 64); X = x - 16; A = np.abs(X); u = h / 61
        if o:
            for sd in (-1, 1):       # two petals that curl outwards
                q = np.clip((y - 16 * u) / (20 * u), 0, 1.2); cx = 2.5 + 9.5 * o * np.sin(q * 2.1) ** 1.2 * (q < 1.05); b = (np.abs(X * sd - cx) < 2.9 * np.clip(1.08 - q, 0, 1) ** .5) & (y > 15 * u) & (q < 1.08); over(t, m, b, np.where(X * sd - cx < 0, 4 if sd < 0 else 3, 3 if sd < 0 else 2)); b = np.hypot(X * sd - 11.4 * o, y - 33 * u) < 2.3; over(t, m, b, 5 if sd < 0 else 4)
        w = np.where(y < 18 * u, 1.6 + y * .05, 1.9 + 3.6 * np.sin(np.clip((y - 18 * u) / (h - 18 * u), 0, 1) * math.pi) ** .8); w = np.where(y > h - 5, np.minimum(w, np.clip((h - y) * .5, 0, 3)), w); over(t, m, (A < w) & (y < h), np.where(A < .8, 5, np.where(X < 0, 4, 2))); over(t, m, (A < 6.4 * u + 1) & (np.abs(y - 16 * u) < 1.7), np.where(X < 1, 5, 3)) if f else None
        if f > 3: n = noise(x * .34 + 5, y * .30 + 9); keep = n > (.40 if f == 4 else .66); m &= keep; m = K.clean(m, 4)
        K.put(640 + f * 32, 152, t, m)

    # ---- a water lily of light opens, 48 x 32
    for f, u in enumerate((.12, .5, .85, 1.)):
        x, y, t, m = new(48, 32)
        for row, (n, L, wd, dy) in enumerate(((5, 25, 4.0, 4), (4, 22, 4.4, 3), (3, 15, 4.6, 2.4))):
            for k in sorted(range(n), key=lambda k: -abs(k - (n - 1) / 2)):
                a = (k / (n - 1) * 2 - 1); an = a * R(14 + 66 * u); q = np.zeros_like(m); tq = np.zeros_like(t); quill(tq, q, x, y, 24 + a * 2.6, dy, an, L * (1 - .16 * abs(a) * u) * (.78 + .22 * u), wd, (2, 4 if a <= 0 else 3, 5), 0, 1 if a <= 0 else 1)
                o = grow(q) & ~q; t[o] = 0; m |= o | q; t[q] = tq[q]
            if row == 1 and u > .4: b, k = ball(x, y, 24, 11, 4.6, 4.2); over(t, m, b, 5)
        K.put(832 + f * 48, 152, t, m)
