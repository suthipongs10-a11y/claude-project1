"""The ways of the great knight: what the two-handed sword and the shield bring with them. Every cell, x y w h x frames, counted from the corner of the band:
    0   0 144 88 x1  hilt of the sword from the sky (point down)     144   0 48 96 x5  war banner in the wind        384 0 56 96 x1  tower      440 0 40 72 x3  tall shield of the wall
  560   0  48 64 x3  its blade, light runs down it                   704   0 48 64 x1  its point                     752 0 56 64 x2  knight's shield from the front
  864   0  40 64 x2  the same from the side, looks to the right      944   0 24 80 | 968 0 24 64 | 992 0 24 52       two-handed sword, long, a little and much foreshortened
  560  64  96 32 x4  the sky tears open                                0  96 56 56 x5  horned helm of the warrior's blood      280 96 56 48 x3  bow wave of a charge, to the right
  448  96  56 56 | 504 96 32 48 x3 | 600 96 32 48   the judge's sword: hilt, blade, point (upwards)                  632 96 48 48 x4  slabs of broken ground
  824  96  32 32 x6  a breastplate cracks and falls apart            824 128 24 24 x4  small crest                   920 128 16 24 x3  mark of anger
    0 152  64 64 x2  battlement, the second with a gate              128 152 48 48 x6  the thrown shield, spinning   416 152 40 40 x5  blow of the shield
  128 200  16 16 x4  bricks                                          416 192 40 20 x4  stars round a dizzy head      616 152 80 64 x5  a heavy cut from above, to the right"""
import math
import numpy as np


def draw(K):
    new, over, grow, noise, clean, bar, ball, poly = K.new, K.over, K.grow, K.noise, K.clean, K.bar, K.ball, K.poly
    TAU = math.tau; DEEP = np.array([0, 1, 1, 2, 3, 5])
    def put(x, y, t, m): K.put(x, y, DEEP[np.clip(t, 0, 5)], m)       # large things keep the colour of their element: only the rims are white

    # ---- the sword from the sky: a broad blade with a groove full of runes, and a hilt with wings
    def blade(x, y, t, m, hw, lo=-1, run=9.0, tall=64, hi=99):       # hw = half its width at every height, run = where the light is just now
        X = x - 24; b = (np.abs(X) < hw) & (y > lo) & (y < hi); k = np.where(X < -hw + 2, 5, np.where(X < -5.2, 4, np.where(X < 5.2, 3, np.where(X < hw - 3.2, 2, 1)))); over(t, m, b, k)
        g = (np.abs(X) < np.minimum(4.2, hw - 5)) & b; t[g] = np.where(X < -3, 0, 1)[g]; r = y % 16 - 8
        ru = g & (np.abs(X) < 3) & ((np.abs(np.abs(X) + np.abs(r) * .8 - 2.6) < .75) | (np.abs(X) < .6) & (np.abs(r) > 3) & (np.abs(r) < 6.4)); t[ru] = 4; t[ru & (np.abs((y - run + tall / 2) % tall - tall / 2) < 11)] = 5
        s = b & (X < hw - 1) & (np.abs((X * .5 + y - run + tall / 2) % tall - tall / 2) < 2.6) & (t > 1) & (t < 5); t[s] += 1
    x, y, t, m = new(144, 88); X = x - 72; A = np.abs(X)
    x2 = x - 48; blade(x2, y, t, m, np.full(x.shape, 15.), run=99, hi=26)
    for i, (L, y0, up) in enumerate(((36, 18, .1), (50, 21, .30), (63, 25, .52))):       # three feathers on each side, the uppermost the longest
        yy = y0 + (A / 10) ** 2 * up * 1.05; w = 4.6 * np.clip((L - A) / 16, 0, 1) ** .7; b = (A < L) & (A > 6) & (np.abs(y - yy) < w); s = (y - yy) / (w + .01); over(t, m, b, np.where(s > .35, 5 if i > 1 else 4, np.where(s > -.4, np.where(X < 0, 4, 3), np.where(X < 0, 2, 1))))
    b = (A < 17 - np.abs(y - 25) * .55) & (np.abs(y - 25) < 13); over(t, m, b, np.where(y - X * .6 > 32, 4, np.where(y - X * .6 > 20, 3, 2)))
    b, k = ball(x, y, 72, 25, 7.4); over(t, m, b, k); b, k = ball(x, y, 72, 25, 5, up=.35); t[b] = np.maximum(k, 3)[b]; t[np.hypot(x - 69.6, y - 27.6) < 1.5] = 5       # the jewel
    b = (A < 5.4 - .9 * np.sin((y - 38) / 34 * math.pi)) & (y > 37) & (y < 73); over(t, m, b, np.where((y + X * .9) % 7 < 1.5, 0, np.where(X < -2.4, 4, np.where(X < 1.4, 3, np.where(X < 3.4, 2, 1)))))
    for yy in (39.5, 71.5): b = (A < 6.8) & (np.abs(y - yy) < 1.9); over(t, m, b, np.where(X < -3, 5, np.where(X < 2, 4, 2)))
    b, k = ball(x, y, 72, 79, 7); over(t, m, b, k); t[(A + np.abs(y - 79) < 3.2)] = 5; put(0, 0, t, m)
    for f in range(3): x, y, t, m = new(48, 64); blade(x, y, t, m, np.full(x.shape, 15.), run=64 - (f + .5) * 64 / 3); put(560 + f * 48, 0, t, m)
    x, y, t, m = new(48, 64); blade(x, y, t, m, 15 * np.clip((y - 2) / 38, 0, 1) ** .78, lo=2, run=30); put(704, 0, t, m)
    for f in range(4):       # the sky tears open: a dark gap with stars behind it, ragged white rims
        x, y, t, m = new(96, 32); X, Y = x - 48, y - 16; L = (20, 36, 45, 46)[f]; h = (1.2, 4.2, 8.6, 10)[f]; q = np.clip(1 - np.abs(X) / L, 0, 1); rag = (noise(x * .33 + 5, y * 0 + (Y > 0) * 9.) - .5) * h * .8
        hh = h * q ** .62 + rag * q ** .5 * (q > .06); d = hh - np.abs(Y); b = d > 0; t[b] = np.where(d < 1.3, 5, np.where(d < 2.6, 4, np.where(d < 4, 2, 0)))[b]; m |= b
        c = (np.abs(X) < L + 2) & (np.abs(Y) < .8) & (q <= .12); t[c] = 5; m |= c
        if f > 1:
            for i in range(9): px, py = K.random.uniform(20, 76), K.random.uniform(12, 20); s = (np.abs(x - px) < .8) & (np.abs(y - py) < .8) & (d > 4); t[s] = 4
        for i in range(5 + f * 2):       # splinters of sky
            a = K.random.uniform(-.9, .9); px = 48 + a * L; py = 16 + (1 if i % 2 else -1) * (h * (1 - abs(a)) ** .62 + 2.5 + f * .8); s = (np.abs(x - px) + np.abs(y - py) * 1.4 < 1.7); t[s & ~m] = 4; m |= s
        K.put(560 + f * 96, 64, t, clean(m, 2))

    # ---- the judge's sword: one broad edge, a dark back with holes, a point cut off at a slant. Pieces of it laid end to end make it as long as it has to be
    def judge(x, y, t, m, c, lo, hi, run=99.):
        X = x - c; b = (np.abs(X) < 13.4) & (y > lo) & (y < hi); k = np.where(X < -11, 5, np.where(X < -7.6, 4, np.where(X < -6.4, 2, np.where(X < 3.4, 3, np.where(X < 4.6, 1, np.where(X < 11, 2, 1)))))); over(t, m, b, k)
        r = (y % 24) - 12; h = b & (np.hypot(X - 8, r) < 2.3); t[h] = 0; h = b & (np.abs(np.hypot(X - 8, r) - 2.9) < .6) & (r < 0); t[h] = 4
        ru = b & (((np.abs(X + 1.4) < .7) & (np.abs(r) < 7.5)) | (np.abs(r - 3.5) < .7) & (np.abs(X + 1.4) < 3.2) | (np.abs(np.abs(X + 1.4) + (r + 5.5) * .8 - .6) < .8) & (r < -3.5) & (r > -8.5)); t[ru] = 5
        s = b & (np.abs((y - X * .6 - run + 24) % 48 - 24) < 2.4) & (t > 1) & (t < 5); t[s] += 1
    x, y, t, m = new(56, 56); X = x - 28; judge(x, y, t, m, 28, 38, 60)
    b = (np.abs(X) < 3.8) & (y > 9) & (y < 33); over(t, m, b, np.where((y - X * .8) % 6 < 1.4, 0, np.where(X < -1.4, 4, np.where(X < 1.6, 3, 1)))); b, k = ball(x, y, 28, 6.6, 5.6); over(t, m, b, k); t[np.hypot(X, y - 6.6) < 1.6] = 5
    b = (np.abs(X) < 25) & (np.abs(y - 36 + (np.abs(X) / 14) ** 2 * 1.6) < 3.6 + (np.abs(X) > 20) * 1.6); over(t, m, b, np.where(y - 36 + (np.abs(X) / 14) ** 2 * 1.6 > 1.4, 5, np.where(X < 4, 3, 2))); b, k = ball(x, y, 28, 36, 6); over(t, m, b, k); t[np.abs(X) + np.abs(y - 36) < 2.6] = 5; put(448, 96, t, m)
    for f in range(3): x, y, t, m = new(32, 48); judge(x, y, t, m, 16, -2, 60, run=(f + .5) * 16); put(504 + f * 32, 96, t, m)
    x, y, t, m = new(32, 48); judge(x, y, t, m, 16, -2, 44 - (x - 2) * .85, run=10); b = m & (y > 40.4 - (x - 2) * .85) & (t > 0); t[b] = 5; put(600, 96, t, m)

    # ---- the two-handed sword that whirls round him, at three lengths
    for px, h in ((944, 80), (968, 64), (992, 52)):
        x, y, t, m = new(24, h); X = x - 12; g = 16 * h / 80; hw = 5.4 * np.clip((h - 2 - y) / 11, 0, 1) ** .7; b = (np.abs(X) < hw) & (y > g) & (y < h - 2); over(t, m, b, np.where(X < -hw + 1.5, 5, np.where(X < -.6, 4, np.where(X < .9, 1, np.where(X < hw - 1.4, 3, 2)))))
        b = (np.abs(X) < 1.9) & (y > 3) & (y < g); over(t, m, b, np.where(y % 3 < 1, 1, np.where(X < 0, 4, 2))); b, k = ball(x, y, 12, 3.6, 2.7); over(t, m, b, k + 1); b = (np.abs(X) < 9.6) & (np.abs(y - g - .4 * np.abs(X) * .5) < 1.8); over(t, m, b, np.where(X < 0, 5, 3)); put(px, 0, t, m)

    # ---- warrior's blood: a horned helm whose eyes light up; it opens its jaws, then it drifts apart
    for f in range(5):
        x, y, t, m = new(56, 56); X, S = np.abs(x - 28), x - 28; jaw = (0, 0, 2.5, 5, 6)[f]; lit = np.where(S < -4, 1, np.where(S > 7, -1, 0))
        for i in range(26):       # horns: out, then up
            u = i / 25; hx, hy = 10 + 15.5 * math.sin(u * 1.75), 32 + 20 * u ** 1.5; r = 4.3 * (1 - u) ** .8 + .7; b = np.hypot(X - hx, y - hy) < r; k = np.where(X - hx + (y - hy) < -r * .25, 4, np.where(X - hx + (y - hy) < r * .55, 3, 1)); o = grow(b) & ~b & ~m; t[o] = 0; m |= o | b; t[b] = np.where(i % 5 == 0, np.maximum(k - 1, 1), k)[b]
        b = (X < 1.2 + (y - 1.5 + jaw * .5) * .9) & (X < 10.4) & (y > 1.5 - jaw * .5) & (y < 17 - jaw); over(t, m, b, np.clip(np.where(X > 5.4 - jaw * .2, 3, 2) + lit, 1, 4))       # the lower jaw, a pointed beard of iron
        c = (np.abs(X - 3.4) < .7) & (y > 5 - jaw * .5) & (y < 13 - jaw); t[c & m] = 0
        dome = (X / 13.6) ** 2 + ((y - 27) / 18.5) ** 2 < 1; b = dome & (y > 25) | (X < 13.6 - np.clip(20 - y, 0, 20) * .30) & (y > 15.5) & (y < 26); over(t, m, b, np.clip(np.where(y > 36, 3, 2) + lit, 1, 4))
        if jaw: b = (X < 8.4) & (y > 15.5 - jaw * 1.3) & (y < 16.4); t[b] = 0; m |= b; b = (np.abs(X - 6.6) < 1.5 * np.clip((y - 16.2 + jaw * 1.1) / 4, 0, 1)) & (y < 17) & (y > 16.2 - jaw * 1.1); t[b] = 5; m |= b; b = (np.abs(X - 4) < 1.5 * np.clip((15.6 - y) / 5, 0, 1) + .2) & (y > 14.4 - jaw * 1.3) & (y < 16.4 - jaw * .4); t[b] = 4
        b = (X < 1.9) & (y > 15) & (y < 47); over(t, m, b, np.where(S < 0, 5, 3)); b = (np.abs(y - 28.5 - X * .22) < 1.7) & (X < 13.6); over(t, m, b, np.where(S < 3, 4, 3))       # nose guard, brow
        b = (X > 2.4) & (X < 11) & (y < 26.4 + X * .18) & (y > 20.4 + X * .34); t[b] = 0; e = (X > 3.4) & (X < 9.6) & (y < 25.6 + X * .16) & (y > 21.4 + X * .30)
        t[e] = (2, 5, 5, 5, 4)[f]; b = (X > 4) & (X < 11) & (np.abs(y - 18.6) < .7); t[b & m & (t < 5)] = 1
        if f in (2, 3):       # fire out of the eyes
            fl = (np.abs(X - 8.6 - (y - 24) * .55 - np.sin(y * .7 + f * 2) * 1.0) < 2.6 * np.clip((40 + f * 2 - y) / 15, 0, 1)) & (y > 24) & (y < 40 + f * 2); t[fl] = np.where(np.abs(X - 8.6 - (y - 24) * .55) < 1, 5, 4)[fl]; m |= fl
        if f in (0, 4): n = noise(x * .24 + 3, y * .22 + 1 + f) * .7 + noise(x * .6, y * .5) * .3; m &= (n > .47) if f == 4 else (n > .36) | e; m = clean(m, 5)
        put(f * 56, 96, t, m)

    # ---- the ground: slabs of stone that stand up where it breaks
    def stone(t, m, x, y, pts, lean, s=0):
        b = poly(x, y, pts); cx = sum(p[0] for p in pts) / len(pts); u = x - cx - (y - 10) * lean; n = noise(x * .3 + s, y * .3 + s * 2); k = np.where(u + n * 5 < -1.5, 4, np.where(u + n * 5 < 5.2, 3, np.where(u + n * 5 < 9.5, 2, 1))); over(t, m, b, k)
        rim = b & ~np.roll(b, 1, axis=0); t[rim & b & (k > 1)] = 5; c = b & (np.abs(u * .7 + (y % 13 - 6) * .7 + n * 4 - 3) < .55); t[c] = 1; t[b & (y < 5)] = np.minimum(t, 2)[b & (y < 5)]
    P4 = [[([(8, 0), (3, 30), (11, 44), (23, 39), (31, 0)], -.12), ([(26, 0), (24, 18), (31, 25), (41, 0)], .1)], [([(12, 0), (6, 14), (13, 20), (22, 0)], -.2), ([(18, 0), (23, 37), (34, 46), (43, 32), (39, 0)], .12)],
          [([(10, 0), (13, 24), (24, 33), (35, 21), (37, 0)], .02)], [([(6, 0), (3, 13), (12, 19), (19, 0)], -.2), ([(17, 0), (20, 22), (29, 25), (33, 0)], .05), ([(30, 0), (33, 12), (42, 14), (45, 0)], .2)]]
    for i, L in enumerate(P4):
        x, y, t, m = new(48, 48)
        for j, (p, l) in enumerate(L): stone(t, m, x, y, p, l, i * 3 + j)
        K.put(632 + i * 48, 96, t, m & (y > 0))

    # ---- armour that breaks
    for f in range(6):
        x, y, t, m = new(32, 32); gap = (0, 0, 1.4, 3.2, 5.4, 7.4)[f]; fall = (0, 0, 0, 1.5, 4.5, 9)[f]; zig = lambda Y: np.where((Y // 3) % 2 == 0, 1.4, -1.4) * (1 - np.abs((Y % 3) - 1.5) * .3)
        for sd in (-1, 1):
            a = sd * gap * .055; X, Y = x - 16 - sd * gap, y - 16 + fall; X, Y = X * math.cos(a) - Y * math.sin(a), X * math.sin(a) + Y * math.cos(a); w = np.where(Y > 5, 11.4, np.where(Y > 0, 9.4 + (Y - 3) ** 2 * .06, 9.2 + Y * .16)); b = (np.abs(X) < w) & (Y > -11.5 + np.abs(X) * .25) & (Y < 11 - np.clip(np.abs(X) - 7, 0, 9) * .5) & (np.hypot(X, Y - 12.5) > 5) & ((X - zig(Y)) * sd > 0)
            k = np.where(X < -4.5, 4, np.where(X < 2.5, 3, np.where(X < 6, 2, 1))); k = np.where((np.abs(Y + 1.6 - np.abs(np.abs(X) - 4.6) * .32) < .7), 1, k); k = np.where((np.abs(X) < 3.4) & (np.abs(Y - 1.4 + np.abs(X) * .5) < .7), 5, k); k = np.where(np.abs(Y + 6.4) < .7, 1, k); k = np.where((w - np.abs(X) < 1.6) & (X < 0), 5, k); over(t, m, b, k)
        if f == 1: c = (np.abs(x - 16 - zig(y - 16)) < 1.3) & (np.abs(y - 16) < 12); t[c] = 5; m |= c
        if f > 1:
            for i in range(5): px, py = 16 + (i - 2) * (2 + f * 1.2), 17 + (i % 3) * 3 - (f - 2) ** 2 * .6 * (1 + i % 2) + 4; s = np.abs(x - px) + np.abs(y - py) < 1.5; t[s] = 5 if f < 4 else 3; m |= s
        if f == 5: m &= noise(x * .5, y * .5) > .42; m = clean(m, 4)
        put(824 + f * 32, 96, t, m)

    # ---- the knight's shield: u, v from its middle, both about -1..1
    def heater(u, v): top = .86 + .14 * np.clip(1 - np.abs(u), 0, 1) ** 1.5; s = np.where(v > .05, 1, np.sqrt(np.clip(1 - np.clip((.05 - v) / 1.02, 0, 2) ** 1.75, 0, 1))); return np.minimum((s - np.abs(u)) * 1.0, top - v)       # how deep inside
    def shield(x, y, cx, cy, rx, ry, t, m, gleam=9., thick=0):
        u, v = (x - cx) / rx, (y - cy) / ry
        if thick: b = heater((x - cx + thick) / rx, v) > 0; over(t, m, b, np.where(v > .3, 2, 1))
        d = heater(u, v); over(t, m, d > 0, np.where(d < .075, np.where(u + v * -1 < .3, 5, 3), np.where(d < .17, np.where(u - v < .2, 4, 2), np.where(u - v < .1, 1, 0)))); f = d > .21; q = (u < 0) ^ (v < .12)
        t[f] = np.where(q, np.where(u < .05, 3, 2), np.where(u < .05, 2, 1))[f]; c = f & ((np.abs(u) < .12) | (np.abs(v - .12) < .105)); t[c] = np.where(u - v * .4 < 0, 5, 4)[c]; o = grow(c) & f & ~c; t[o] = 0       # quarters and a cross
        r = np.hypot(u, (v - .12) * ry / rx); b = r < .30; t[b] = np.where(r > .23, 0, np.where(u - (v - .12) < -.06, 5, np.where(u - (v - .12) < .16, 4, 2)))[b]
        for su in (-1, 1):
            for vv in (.55, -.25): b = f & (np.abs(u - su * .46) / .17 + np.abs(v - vv) / .16 < 1); t[b] = 4 if su < 0 else 3
        g = (d > .08) & (np.abs(u + v * .6 - gleam) < .13) & (t > 0) & (t < 5); t[g] += 1
    for f in range(2):
        x, y, t, m = new(56, 64); shield(x, y, 28, 32, 24, 30, t, m, gleam=(-.5, .45)[f]); put(752 + f * 56, 0, t, m)
        x, y, t, m = new(40, 64); shield(x, y, 23, 32, 14, 30, t, m, gleam=(-.5, .45)[f], thick=4.5); put(864 + f * 40, 0, t, m)
    for f in range(4):       # a crest: the shield, very small, turning once
        x, y, t, m = new(24, 24); k = (9, 6.4, 2.2, 6.4)[f]; u, v = (x - 12) / k, (y - 12) / 10; d = heater(u, v); over(t, m, d > 0, np.where(d < .2, 5, np.where((np.abs(u) < .22) | (np.abs(v - .1) < .16), 4, np.where(u < 0, 3, 2)))); put(824 + f * 24, 128, t, m)
    for f in range(3):       # a mark of anger: stamped, then it shakes
        x, y, t, m = new(16, 24); q = (0, 1, -1)[f]; X = x - 8 - q * (y - 8) * .08; b = (np.abs(X) < 1.3 + (y - 8) * .17) & (y > 8) & (y < 21.4) | (np.abs(X) + np.abs(y - 4) * .9 < 2.9); over(t, m, b, np.where(X < 1.2, 4, 3)); put(920 + f * 16, 128, t, m)
    for f in range(4):       # stars round a dizzy head
        x, y, t, m = new(40, 20); L = []
        for i in range(4): a = i * TAU / 4 + f * TAU / 16; L.append((math.sin(a), 20 + math.cos(a) * 15, 10 - math.sin(a) * 5.4))
        for s, px, py in sorted(L): r = 4.4 + s * 1.1; dx, dy = np.abs(x - px), y - py; an = np.arctan2(x - px, dy); st = np.hypot(x - px, dy) < r * (.50 + .50 * np.abs(((an / TAU * 5) % 1) - .5) * 2) if s > -.4 else dx + np.abs(dy) < 2; over(t, m, st, 5 if s > 0 else 4)
        K.put(416 + f * 40, 192, t, m)

    # ---- war banner: a pole with a point, a cloth with two tails that beats in the wind
    for f in range(5):
        x, y, t, m = new(48, 96); ph = f / 5 * TAU; b = (np.abs(x - 7) < 1.8) & (y > 0) & (y < 86); over(t, m, b, np.where(x < 6.6, 4, np.where(x < 7.8, 3, 1)))
        w = np.clip((x - 9) / 36, 0, 1); wave = np.sin(w * 6.2 - ph) * 3.4 * w ** .6; sl = np.cos(w * 6.2 - ph); Y = y - wave + w * 3; tail = 33 + 0 * w; L = 45 - 9 * np.clip(1 - np.abs(Y - 59) / 21, 0, 1)
        b = (x > 8) & (x < L) & (Y > 38 + 1.5 * w) & (Y < 80 - 1.5 * w); k = np.where(sl > .35, 3, np.where(sl > -.45, 2, 1)); e = np.minimum(np.minimum(Y - 38 - 1.5 * w, 80 - 1.5 * w - Y), L - x); k = np.where(e < 2.4, np.where(sl > -.3, 5, 4), np.where(e < 3.6, 0, k)); over(t, m, b, k)
        d = heater((x - 24) / 9, (Y - 59) / 12); q = (d > 0) & b; t[q] = np.where(d < .18, 5, np.where((np.abs(x - 24) < 1.6) | (np.abs(Y - 60) < 1.5), 5, np.where(sl > 0, 4, 3)))[q]; o = grow(q) & ~q & b; t[o] = 0
        b = (np.abs(x - 7) < 4.2 * np.clip((95 - y) / 8, 0, 1) * (y > 85)) & (y > 85); over(t, m, b, np.where(x < 7, 5, 3)); b = (np.abs(x - 7) < 4) & (np.abs(y - 84) < 1.3); over(t, m, b, np.where(x < 7, 5, 3)); b = (np.abs(x - 7) < 3) & (y < 3) & (y > 0); over(t, m, b, 2); put(144 + f * 48, 0, t, m)

    # ---- the wall: a tall shield with a rounded top, light climbs over it
    for f in range(3):
        x, y, t, m = new(40, 72); X = x - 20; top = 67 - (np.abs(X) / 18) ** 2 * 8; e = np.minimum(np.minimum(18 - np.abs(X), top - y), y - 1); over(t, m, e > 0, np.where(e < 2.2, np.where(X < 9, 5, 3), np.where(e < 3.2, 0, np.where(e < 5, np.where(X < 6, 4, 2), np.where(X < -7, 3, np.where(X < 8, 2, 1))))))
        i = e > 5; c = i & (np.abs(X) < 2.2); t[c] = np.where(X < 0, 5, 3)[c]; r = np.hypot(X, y - 38); b = r < 9; t[b] = np.where(r > 7.8, 0, np.where(r > 5.6, np.where(X - (y - 38) < 2, 5, 3), np.where(X - (y - 38) < -1, 4, 2)))[b]
        for yy in (17, 57): c = i & (np.abs(y - yy - np.abs(X) * .45) < 1.2); t[c] = np.where(X < 3, 4, 3)[c]; o = i & (np.abs(y - yy + 1.7 - np.abs(X) * .45) < .6); t[o] = 0
        g = i & (np.abs((y - X * .5 - 12 - f * 24 + 36) % 72 - 36) < 3.4) & (t > 0) & (t < 5); t[g] += 1; put(440 + f * 40, 0, t, m)

    # ---- the bow wave of a charge: two wings of pressed air that meet in a point
    for f in range(3):
        x, y, t, m = new(56, 48); Y = y - 24
        for i in range(3):
            n = 52 - i * 11 - f * 1.2; c = n - (np.abs(Y) / (3.4 + i * .5)) ** 1.55; w = (5 - i) * np.clip(1 - np.abs(Y) / (21 - i * 3), 0, 1) ** .55; b = (x < c) & (x > c - w) & (np.abs(Y) < 21 - i * 3); q = (c - x) / (w + .01); o = grow(b) & ~b & ~m; t[o] = 0; m |= o | b; t[b] = np.where(q < .3, 5, np.where(q < .65, 4 - (i > 1), 3 - (i > 0)))[b]
        for i in range(7):       # what it leaves behind
            yy = -17 + i * 5.7; a = (i * 17 + f * 9) % 27; b = (np.abs(Y - yy) < .8) & (x > a) & (x < a + 9 - abs(yy) * .2); b &= ~m; t[b] = 4 if i % 2 else 3; m |= b
        K.put(280 + f * 56, 96, t, clean(m, 3))

    # ---- the thrown shield: round, seen at a slant, four spokes that turn; and the blow it strikes
    for f in range(6):
        x, y, t, m = new(48, 48); X, Y = x - 24, y - 24; a = -.32; u, v = X * math.cos(a) - Y * math.sin(a), X * math.sin(a) + Y * math.cos(a); v = v / .62; r = np.hypot(u, v); an = (np.arctan2(v, u) + f * TAU / 24) % (TAU / 4)
        low = np.hypot(u, v + 4.4) < 21; over(t, m, low, np.where(u < 0, 2, 1)); b = r < 21; l = -u * .5 + v * .75; k = np.where(r > 18.8, np.where(l > -4, 5, 3), np.where(r > 17.6, 0, np.where(r > 14.4, np.where(l > 3, 4, 3), np.where(r > 13.4, 0, 2)))); over(t, m, b, k)
        s = (r < 13.4) & (r > 4) & (np.minimum(an, TAU / 4 - an) * r < 2.6); t[s] = np.where(np.minimum(an, TAU / 4 - an) * r < 1.4, 5, 3)[s]; s = (r < 17.6) & (r > 14.4) & (np.abs(an - TAU / 8) * r < 1.7); t[s] = 5
        s = r < 5.8; t[s] = np.where(r > 4.6, 0, np.where(l > 1, 5, np.where(l > -2, 4, 3)))[s]; put(128 + f * 48, 152, t, m)
    for f in range(5):
        x, y, t, m = new(40, 40); X, Y = x - 20, y - 20; r = np.hypot(X, Y); an = np.arctan2(X, Y); R0, R1 = ((0, 9), (0, 16), (7, 19), (12, 19.4), (16, 19.6))[f]
        q = (an / TAU * 8) % 1; long = (np.floor(an / TAU * 8 + .5) % 2 == 0); q = np.minimum(q, 1 - q) / 8 * TAU * r; L = np.where(long, R1, R1 * .68 if R0 == 0 else (R0 + R1) / 2 + 1); w = (3.4, 3.2, 2.2, 1.6, 1)[f] * np.clip((L - r) / (L - R0 + .01), 0, 1) ** (.8 if f < 3 else .5); b = (q < w) & (r > R0) & (r < L)
        if f < 2: b |= r < (4.5, 5)[f]
        t = np.where(q < w * .5, 5, 4) if f < 3 else np.full(t.shape, 5 - (f - 2)); ring = np.abs(r - (0, 11, 14.5, 17, 0)[f]) < (.0, 1.4, 1.1, .7, 0)[f]; ring &= ((an / TAU * 8 + .5) % 1 > .12 * f); t = np.where(ring & ~b, 3, t); m = b | ring; o = grow(m) & ~m if f < 3 else np.zeros_like(m); t = np.where(o, 1, t); K.put(416 + f * 40, 152, t, clean(m | o, 3))

    # ---- the fortress
    def bricks(t, b, x, y, h=6, w=11, s=0): row = np.floor(y / h); j = (y % h < 1) | ((x + (row % 2) * w / 2 + s) % w < 1); c = b & j; t[c] = np.maximum(t - 2, 0)[c]; id_ = (row * 7 + np.floor((x + (row % 2) * w / 2 + s) / w) * 5) % 9; g = b & ~j & (id_ == 2); t[g] = np.minimum(t + 1, 4)[g]; g = b & ~j & (id_ == 5); t[g] = np.maximum(t - 1, 1)[g]
    x, y, t, m = new(56, 96); X = x - 28; b = (np.abs(X) < 17 + np.clip(9 - y, 0, 9) * .5) & (y < 66); over(t, m, b, np.where(X < -11, 4, np.where(X < 3, 3, np.where(X < 11, 2, 1)))); bricks(t, b, x, y)
    for yy in (24, 48): b = (np.abs(X) < 2.2) & (np.abs(y - yy) < 6) | (np.abs(X) < 4.4) & (np.abs(y - yy) < 1.3); over(t, m, b, 5)       # loopholes with light behind them
    b = (np.abs(X) < 17 + np.clip((y - 58) * .7, 0, 5)) & (y > 58) & (y < 73); over(t, m, b, np.where(y > 70, 5, np.where(X < -12, 4, np.where(X < 4, 3, 2))))
    for i in range(6): b = (np.abs(X + 18 - i * 7.2) < 1.3) & (y > 60) & (y < 65); t[b] = 0
    for i in range(4): c = -17.4 + i * 11.6; b = (np.abs(X - c) < 3.9) & (y > 72) & (y < 81); over(t, m, b, np.where(y > 78.6, 5, np.where(X < c, 4, 2)))
    b = (np.abs(X) < 1) & (y > 73) & (y < 95); over(t, m, b, 3); b = (X > 1) & (X < 15) & (np.abs(y - 89 - np.sin(X * .45) * 1.2) < 4.6 * (1 - (X - 1) / 15)); over(t, m, b, np.where(y > 89, 5, 4)); put(384, 0, t, m)
    for f in range(2):
        x, y, t, m = new(64, 64); b = (y < 42) & (x > -9); over(t, m, b, np.where(y > 37, 4, np.where(x < 20, 3, np.where(y < 12, 2, 3)))); bricks(t, b, x, y, s=f * 4); b = (np.abs(y - 42) < 2) & (x > -9); over(t, m, b, np.where(y > 42, 5, 3))
        for i in range(4): c = 8 + i * 16; b = (np.abs(x - c) < 5.4) & (y > 43) & (y < 55); over(t, m, b, np.where(y > 52.4, 5, np.where(x < c - 1, 4, np.where(x < c + 3, 3, 2))))
        if f: X = x - 32; g = lambda r, h: (np.abs(X) < r) & (y < h) | (np.hypot(X, y - h) < r); b = g(16, 17); over(t, m, b, np.where(X < 0, 5, 3)); b = g(12.4, 17); t[b] = np.where((np.abs(X % 6 - 3) < 1) | (np.abs(y % 7 - 3) < .9), 4, 0)[b]
        else:
            for c in (16, 48): b = (np.abs(x - c) < 1.9) & (np.abs(y - 23) < 6.5); over(t, m, b, 5)
        K.put(f * 64, 152, t, m)
    for i, (w, h, a) in enumerate(((5.4, 3.6, .3), (4.4, 4.2, -.5), (3.6, 2.6, .9), (2.6, 2.4, .1))): t, m = K.turn(16, 16, a, lambda u, v: (np.where(v > h - 1.6, 5, np.where(u < -w * .2, 4, np.where(u < w * .55, 3, 1))), (np.abs(u) < w) & (np.abs(v) < h))); K.put(128 + i * 16, 200, *K.outline(t, m))

    # ---- a heavy cut from above, to the right: the head runs ahead, the tail tears off
    for f in range(5):
        x, y, t, m = new(80, 64); X, Y = x - 26, y - 14; r = np.hypot(X / 1.02, Y); an = np.arctan2(Y, X); a = (2.45 - an); head, tail = ((1.35, 0), (2.62, .05), (2.88, .35), (2.94, .95), (2.96, 1.7))[f]; u = (head - a) / (head - tail); R = 46 - 9 * np.clip(a / 2.9, 0, 1) * 0; R = np.where(X > 0, 47, 45)
        th = 13.5 * np.clip(u / .22, 0, 1) ** .7 * np.clip(1 - u, 0, 1) ** .75 * (1, 1.15, 1, .66, .36)[f] + .01; d = (R - r) / th; n = noise(a * 3 + f, r * .22); b = (u > 0) & (u < 1) & (d > 0) & (d < 1) & (n > (f - 1) * .11 * (.4 + u)); k = np.where(d < .20, 5, np.where(d < .45, 4, np.where(d < .74, 3, 2))); m = clean(b, 5); o = grow(m) & ~m if f < 3 else np.zeros_like(m); t = np.where(o, 1, k); put(616 + f * 80, 152, t, m | o)
