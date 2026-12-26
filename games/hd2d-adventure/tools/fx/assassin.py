"""The band of the assassin: what the twin knives and the katar bring with them. Cells are listed in src/arts_assassin.js."""
import math
import numpy as np

def draw(K):
    new, over, bar, ball, noise, clean, grow = K.new, K.over, K.bar, K.ball, K.noise, K.clean, K.grow
    lerp = lambda a, b, u: a + (b - a) * u
    def limb(x, y, t, m, pts, r0, r1, k):       # a bent thing that grows thinner: a tail, an arm, a neck
        b = np.zeros(x.shape, bool); s = np.zeros(x.shape); D = np.full(x.shape, 99.); n = len(pts) - 1
        for i, (p, q) in enumerate(zip(pts, pts[1:])):
            r = lerp(r0, r1, (i + .5) / n); dx, dy = q[0] - p[0], q[1] - p[1]; l = math.hypot(dx, dy) or 1e-6; u = np.clip(((x - p[0]) * dx + (y - p[1]) * dy) / l / l, 0, 1); d = np.hypot(x - p[0] - dx * u, y - p[1] - dy * u) / r; hit = d < D; D = np.where(hit, d, D); s = np.where(hit, ((x - p[0]) * dy - (y - p[1]) * dx) / l / r, s); b |= d < 1
        over(t, m, b, k(s) if callable(k) else k); return b
    def tatter(m, x, y, f, k, sc=.22, up=1):       # eaten away from one side: k = 0 whole .. 1 gone
        n = noise(x * sc + f * 3.1, y * sc - f * 1.7) * .62 + noise(x * sc * 2.3, y * sc * 2.3 + f) * .38; return clean(m & (n > k), 4)

    # ---- the twin knives -----------------------------------------------------------------------------------------
    for f in range(6):       # a crescent the blade leaves in the air, seen from the side: runs over from left to right and thins out
        x, y, t, m = new(64, 40); u = (.30, .62, .92, 1, 1, 1)[f]; tail = (0, 0, .10, .34, .60, .80)[f]; ex, ey = (x - 32) / 30, (y - 5) / 32; r = np.hypot(ex, ey); a = (math.pi + .18 - np.arctan2(ey, ex) % 6.283) / (math.pi + .36)
        inside = (a > tail) & (a < u); v = np.clip((a - tail) / max(.05, u - tail), 0, 1); th = .30 * np.sin(np.clip(v, 0, 1) * math.pi * .86 + .10) ** .8 * (1, 1, 1, .72, .42, .22)[f]; b = inside & (r < 1) & (r > 1 - th); w = (1 - r) / np.maximum(th, .02)
        if f > 2: b &= ~((np.abs(np.sin(a * 21 + f)) < (.10, .28, .5)[f - 3]) & (w > .30))
        k = np.where(w < .24, 5, np.where(w < .48, 4, np.where(w < .76, 3, 2))); k = np.where(v < .25, np.minimum(k, 3), k); b = clean(b, 3); over(t, m, b, k); K.put(f * 64, 152, t, m)
    for f in range(4):       # a shadow that runs: bent forward, both blades drawn back, scarf and coat-tails flying; to the right
        x, y, t, m = new(56, 40); p = f * math.pi / 2; w1, w2 = math.sin(p) * 1.6, math.cos(p) * 1.6
        limb(x, y, t, m, [(33, 27), (25, 28 + w1), (17, 26 - w1), (8, 28.5 + w2), (2, 26.5)], 2.9, .8, lambda s: np.where(s < 0, 3, 2)); limb(x, y, t, m, [(31, 24), (23, 23 - w2), (15, 21 + w1), (7, 21 + w2)], 2.8, .8, 1)      # scarf
        st = ((13, -9), (7, -4), (-6, 6), (-1, 11))[f]
        for sx, k in ((st[1], 1), (st[0], 2)): kx = 27 + sx * .55 + 3; limb(x, y, t, m, [(27, 15), (kx, 9.5), (27 + sx, 3.4 if sx > 0 else 5.5)], 2.6, 1.5, k); limb(x, y, t, m, [(27 + sx, 3 if sx > 0 else 5.2), (30 + sx, 2.4 if sx > 0 else 4)], 1.5, 1.2, k)      # legs
        limb(x, y, t, m, [(33, 22), (27, 17), (22, 18.5 + w1 * .4)], 2, 1.5, 1); b, s = bar(x, y, (21, 19 + w1 * .4), (9, 14.5 + w1 * .5), 1.25); over(t, m, b, np.where(s < 0, 5, 3))       # the far arm and its knife
        limb(x, y, t, m, [(26, 14.5), (30, 19), (36, 24)], 4.6, 4.2, lambda s: np.where(s < -.35, 3, np.where(s < .45, 2, 1)))      # body
        limb(x, y, t, m, [(35, 24), (32, 17), (27, 13.5 - w1 * .4)], 2.1, 1.5, 2); b, s = bar(x, y, (26, 13.5 - w1 * .4), (13, 8 - w1 * .6), 1.35); over(t, m, b, np.where(s < 0, 5, 4))      # the near one
        b, k = ball(x, y, 40, 28.4, 5, 4.8); over(t, m, b, np.where(k > 2, 3, np.where(k > 1, 2, 1))); over(t, m, (np.abs(y - 26.4 - (x - 40) * .1) < 1.2) & (x > 36) & (x < 45), 3); t[(np.abs(y - 28.9) < .7) & (x > 41) & (x < 44.6)] = 5; K.put(384 + f * 56, 152, t, m)
    for f in range(3):       # a throwing knife, point up; a gleam runs along it
        x, y, t, m = new(16, 32); X = x - 8; hw = np.clip((31 - y) * .42, 0, 2.7) * np.where(y < 17, np.clip(.62 + (y - 11) * .06, 0, 1), 1); b = (np.abs(X) < hw) & (y > 11); k = np.where(np.abs(X) < .55, 2, np.where(X < 0, 5, 3)); g = np.abs(y - X * .6 - (14, 20, 26)[f]) < 1.8; k = np.where(g & (X > .5), 5, np.where(g & (X < -.5), 5, np.where((X < -.5) & (y < 15), 4, k))); over(t, m, b, k)
        over(t, m, (np.abs(X) < 4.2 - np.abs(y - 10.6) * .8) & (np.abs(y - 10.6) < 1.3), np.where(X < 0, 4, 3)); over(t, m, (np.abs(X) < 1.25) & (y > 4) & (y < 9.4), np.where((y % 2.2) < .9, 1, np.where(X < 0, 3, 2))); r = np.hypot(X, y - 2.9); over(t, m, (r < 2.7) & (r > .9), np.where(X < 0, 4, 2)); m[r < .8] = False; K.put(960 + f * 16, 0, t, m)
    for f in range(4):       # a chip of a blade that turns over in the air
        x, y, t, m = new(8, 8); a = f * .785; u, v = (x - 4) * math.cos(a) + (y - 4) * math.sin(a), -(x - 4) * math.sin(a) + (y - 4) * math.cos(a); b = (np.abs(u) < (1.5, 1.1, .8, 1.1)[f] * np.clip(1 - np.abs(v) / 4.2, 0, 1) + .35) & (np.abs(v) < 3.4); K.put(960 + f * 8, 48, np.where(u < 0, 5, 3 + f % 2), b)
    for f in range(5):       # the wish to kill has a face: horns, slits of light for eyes, a grin. It rises, looks, and drifts apart
        x, y, t, m = new(64, 56); X = np.abs(x - 32); s = (0, .55, .95, 1, 1)[f]; dy = (-8, -4, 0, 1, 3)[f]; Y = y - dy
        for wx, wy, ph in ((9, 8, 0), (17, 13, 1.4), (24, 21, 2.2)): limb(X, y, t, m, [(wx, Y.min() * 0 + 13 + dy), (wx + 3 * math.sin(f * 1.1 + ph), wy * .5 + dy * .5), (wx + 2.5 * math.sin(f * 1.1 + ph + 1.2), .5)], 4.2, 1, 1)       # smoke it stands on
        if f:
            limb(X, y, t, m, [(12, 38 + dy), (19, 44 + dy), (22, 50 + dy), (20, 54.5 + dy * .3)], 4.2, .8, lambda q: np.where(q < -.1, 4, 2))      # horns
            b = (np.hypot(X / 19.5, (Y - 28) / 16.5) < 1) | (X < 13 - np.abs(Y - 14) * .45) & (Y > 5) & (Y < 24); over(t, m, b, np.where((x < 27) & (Y > 32 - (x - 20) * .3), 3, np.where(X + (Y - 28) * .2 < 14, 2, 1)))
            over(t, m, (np.abs(Y - 33.5 - X * .32) < 1.7) & (X > 2.5) & (X < 17), np.where(x < 32, 4, 3)); t[(X < 2) & (Y > 22) & (Y < 33)] = 3; t[(np.abs(X - 1.6) < .9) & (np.abs(Y - 21.6) < .9)] = 0; t[(np.abs(X - 13 - (Y - 22) * .3) < .7) & (Y > 16) & (Y < 25)] = 1       # brow, nose, cheeks
        op = (1.2, 2.2, 3.4, 3.1, 1.8)[f]; ec = 28.8 + dy + (X - 9) * .42; b = (X > 3.6) & (X < 15.2) & (y < ec + op * .55) & (y > ec - op * np.clip(1 - np.abs(X - 9) / 6.4, 0, 1) ** .6); over(t, m, b, np.where((np.abs(X - 8.6) < 1) & (f in (2, 3)), 0, 5))      # eyes
        if f:
            g = (1, 2.2, 4.8, 5.2, 3.6)[f]; mc = 13.5 + dy + X * X * .030; b = (X < 12.4) & (np.abs(y - mc) < g * np.clip(1 - (X / 12.4) ** 2, 0, 1) ** .5 + .4); over(t, m, b, 0); q = ((x - 32) % 4.2) / 4.2; h = (1 - np.abs(q - .5) * 2) * g * .95; tooth = b & ((y > mc + g * np.clip(1 - (X / 12.4) ** 2, 0, 1) ** .5 - h) | (y < mc - g * np.clip(1 - (X / 12.4) ** 2, 0, 1) ** .5 + h * .8)); t[tooth] = 4
        if f == 4: m &= tatter(m, x, y, 2, .42)
        K.put(f * 64, 96, t, m & (y > 0))
    for f in range(3):       # the face of a clock: whole with its hands moving to twelve, then cracked through
        x, y, t, m = new(64, 64); dx, dy = x - 32, y - 32; r = np.hypot(dx, dy); an = np.arctan2(dx, dy) % 6.283; gone = (r > 0) & False
        if f == 2:       # breaks into five pieces that move apart
            pi = (an + .4) // 1.2566; pa = pi * 1.2566 + .23; dx = dx - np.sin(pa) * 3.4; dy = dy - np.cos(pa) * 3.4; r = np.hypot(dx, dy); an = np.arctan2(dx, dy) % 6.283; gone = np.abs(((an + .4) % 1.2566) - .628) > .628 - 1.3 / np.maximum(r, 1); gone |= (an + .4) // 1.2566 != pi
        b = (np.abs(r - 26.6) < 1.9) & ~gone; over(t, m, b, np.where(dy - dx > 14, 5, np.where(dy - dx > -18, 4, 2))); b = (np.abs(r - 21.6) < .55) & ~gone; t[b] = 3; m |= b
        q = (an + .2618) % .5236 - .2618; big = np.abs((an + .7854) % 1.5708 - .7854) < .2; b = (np.abs(q * r) < np.where(big, 1.4, .7)) & (r > np.where(big, 14.5, 17.4)) & (r < 20) & ~gone; over(t, m, b, np.where(big, 5, 3))
        for a, L, w in (((-.5, 0, 0)[f], 11, 1.7), ((-1.3, 0, .5)[f], 16.5, 1.1)): b = (np.abs(dx * math.cos(a) - dy * math.sin(a)) < w * np.clip((L + 1 - (dx * math.sin(a) + dy * math.cos(a))) / 6, .3, 1)) & (dx * math.sin(a) + dy * math.cos(a) > -3.5) & (dx * math.sin(a) + dy * math.cos(a) < L) & ~gone; over(t, m, b, 5 if w > 1.5 else 4)
        over(t, m, (r < 2.3) & ~gone, 5); K.put(768 + f * 64, 0, t, m)
    for f in range(4):       # the moon goes out: crescent, sliver, hairline, a black disc with a dying rim
        x, y, t, m = new(48, 48); r = np.hypot(x - 24, y - 24); o = (13, 7.4, 3.4, 0)[f]; q = np.hypot(x - 24 + o * .80, y - 24 - o * .45); disc = r < 20; lit = disc & (q > (19, 19.6, 19.4, 99)[f]); cr = (np.hypot(x - 37, y - 15) < 2.3) | (np.hypot(x - 31, y - 8.4) < 1.7) | (np.hypot(x - 40, y - 24) < 1.5)
        over(t, m, disc, np.where(r > 18.8, 1, 0)); t[lit] = np.where(cr & (f < 2), 3, np.where(r > 17.6, 5, 4))[lit]
        if f == 3: b = (np.abs(r - 20) < .9) & (x + noise(x * .3, y * .3) * 14 > y + 6); t[b] = 3; m |= b
        K.put(608 + f * 48, 152, t, m)
    for f in range(4):       # a slit in the night: a hair, it opens on something bright, closes
        x, y, t, m = new(96, 16); h = (1.1, 4.6, 6.2, 1.9)[f]; L = (30, 45, 47, 44)[f]; q = np.clip(1 - (np.abs(x - 48) / L) ** 1.7, 0, 1); w = np.abs(y - 8 - np.sin(x * .13) * .5) / np.maximum(h * q, .01); b = (w < 1) & (np.abs(x - 48) < L)
        k = np.where(w > .66, 5, np.where(w > .42, 3, 1)) if f in (1, 2) else np.where(w < .7, 5, 4)
        if f == 2: k = np.where((w < .42) & (np.abs(x - 48) < 4.6 - np.abs(y - 8) * .35), 5, k)
        over(t, m, b, k); K.put(384 + f * 96, 80, t, m)

    # ---- the katar -----------------------------------------------------------------------------------------------
    for f in range(5):       # three claws tear down from the upper right; the wound glows, then closes from the top
        x, y, t, m = new(48, 48); go, end = ((.45, 0), (1.05, 0), (1.05, .06), (1.05, .36), (1.05, .70))[f]
        for j, (ox, L, wd) in enumerate(((-13, 32, 2.6), (0, 45, 3.2), (13, 31, 2.5))):
            cx, cy = 24 + ox * .80, 24 - ox * .60; u, v = -(x - cx) * .60 - (y - cy) * .80, (x - cx) * .80 - (y - cy) * .60; q = (u + L / 2) / L; v = v - 2.6 * np.sin(q * 2.6); hw = wd * np.clip(np.sin(np.clip(q, 0, 1) * math.pi) ** .7, 0, 1) * (1, 1.12, 1, .8, .5)[f]; b = (q > end) & (q < go) & (np.abs(v) < hw); z = v / np.maximum(hw, .01)
            k = np.where(z < -.35, 5, np.where(z < .25, 4, 2)) if f < 2 else np.where(np.abs(z) < .34, (4, 3, 3)[f - 2], np.where(z < 0, 3, 2)); over(t, m, clean(b, 3), k)
        K.put(656 + f * 48, 96, t, m)
    for f in range(4):       # a drop that falls and breaks
        x, y, t, m = new(8, 8); b = (np.hypot(x - 4, y - 3) < 2.2) | (np.abs(x - 4) < (6.6 - y) * .45) & (y > 3) & (y < 7) if f < 2 else (np.abs(y - 1.5) < .8) & (np.abs(x - 4) < 3.4) if f == 2 else (np.abs(np.abs(x - 4) - 2.6) < .7) & (np.abs(y - 2.4) < .7); K.put(992 + f * 8, 48, np.where((x < 4) & (y > 2.6), 4, 3 if f < 3 else 2), b)
    for f in range(2):       # the print of a boot, dark and rimmed with light
        x, y, t, m = new(8, 8); b = (np.hypot((x - 4) / 1.5, (y - 5) / 2.3) < 1) | (np.hypot((x - 4) / 1.2, (y - 1.4) / 1) < 1); K.put(960 + f * 8, 56, np.where(x < 4, 3 + f, 1), b)
    for f in range(6):       # a cloak thrown open, wrapped round, wrung thin, poured into the ground
        x, y, t, m = new(56, 56); X = x - 28
        if f < 2: S, H, F = (27, 47, 0) if f == 0 else (20, 50, 1); w = 7 + (S - 7) * np.clip((44 - y) / 30, 0, 1) ** (.55 if f == 0 else .8) * np.clip(1.1 - np.clip(8 - y, 0, 8) * .05, 0, 1); hem = 4 + 3.4 * np.abs(np.sin(X * .30 + F)); b = (np.abs(X) < w) & (y > hem) & (y < H - np.abs(X) * (.10 if f else .22) ** 1); fold = np.sin(X * (.52 if f == 0 else .7) * (1 + (44 - y) * .008) + F * 2 + y * .02)
        elif f < 4: tw = (0, 0, 11, 6.4)[f]; H = (0, 0, 49, 40)[f]; c = 2.2 * np.sin(y * .16 + f * 1.6); w = tw * (.75 + .42 * np.sin(y * .13 + f) ** 2) + np.clip(9 - y, 0, 9) * (.7, 1.25)[f - 2]; b = (np.abs(X - c) < w * np.clip((H - y) / 8, 0, 1) ** .6) & (y > 1.4); fold = np.sin((X - c) * (.62, .9)[f - 2] + y * .33 + f * 2)
        else: r = (17, 22)[f - 4]; h = (15, 5.2)[f - 4]; w = r * np.clip(1 - y / h, 0, 1) ** (.9 if f == 4 else .6); b = (np.abs(X) < w + 1.4 * np.sin(y * .9)) & (y > 1) & (y < h - 1); fold = np.sin(X * .5 + y * .4)
        over(t, m, b, np.where(fold > .62, 3, np.where(fold > -.25, 2, 1)))
        if f < 2: over(t, m, (np.abs(X) < 9.5) & (np.abs(y - (43.5 if f == 0 else 46)) < 2.7 - np.abs(X) * .1), np.where(y > (43.5 if f == 0 else 46), 4, 3)); t[b & (np.abs(np.abs(X) - w) < 1.6) & (X < 0)] = 4
        if f in (2, 3): t[b & (np.abs(fold - .9) < .07)] = 4
        if f == 5: m &= tatter(m, x, y, 5, .40)
        for i in range((0, 0, 3, 5, 6, 5)[f]): a = i * 2.4 + f; px, py = 28 + math.sin(a) * (13 + 2 * f), 10 + (i * 7.3 + f * 5) % 34 * (1 if f < 4 else .6); over(t, m, np.hypot(x - px, (y - py) * 1.2) < 1.9 - .1 * i, 2)
        K.put(320 + f * 56, 96, t, m)
    for f in range(4):       # the thrust: a head of light drives a cone of air to the right
        x, y, t, m = new(96, 24); tip = (52, 92, 94, 94)[f]; st = (4, 6, 34, 66)[f]; Y = y - 12; q = np.clip((x - st) / (tip - st), 0, 1)
        hw = np.where(q < .72, .6 + 3.6 * q ** 1.4, 3.4 * np.clip((1 - q) / .28, 0, 1)) * (1, 1.15, .8, .45)[f]; b = (np.abs(Y) < hw) & (x > st) & (x < tip); k = np.where(np.abs(Y) < hw * .38, 5, np.where(Y > 0, 4, 3)); over(t, m, b, k)
        for i, cx in enumerate(((36,), (40, 66), (52, 74, 88), (62, 80))[f]):
            R = (6.4, 9.4, 8, 6)[f] * (1 - i * .24); e = np.hypot((x - cx) / (R * .36), Y / R); b = (np.abs(e - 1) < (.30, .26, .22, .16)[f]) & ((x < cx) | (np.abs(Y) > R * .5)) & (np.abs(Y) > hw + .8); b = clean(b, 3); over(t, m, b, np.where(Y > 0, 4, 2))
        K.put(f * 96, 192, t, m)
    for f in range(6):       # a heart of glass: beats, is struck, cracks, falls in two
        x, y, t, m = new(32, 32); sc = (.88, 1.10, 1.02, 1, 1, .92)[f]; sp = (0, 0, 0, 1.6, 4.4, 7)[f]; dr = (0, 0, 0, 0, 1.5, 5)[f]; zig = 1.9 * (np.abs(((y * .9) % 6) - 3) - 1.5)
        for sd in (-1, 1) if sp else (0,):
            X, Y = (x - 16 - sd * sp) / sc, (y - 15 + dr) / sc
            if sd: a = sd * -.05 * sp; X, Y = X * math.cos(a) + Y * math.sin(a), -X * math.sin(a) + Y * math.cos(a)
            A = np.abs(X); b = ((np.hypot(A - 5, Y - 4.4) < 6) | (A * 1.02 - (Y + 11.2) * .92 < .4) & (Y < 5) & (A < 11.4)) & (Y > -11.4)
            if sd: b &= (X * sd > (zig if sd > 0 else -zig) * .9 - .0)
            if f == 5: b &= tatter(b, x, y, 3, .46, .34)
            l = -X * .6 + Y * .7; k = np.where(l > 6.4, 4, np.where(l > 0, 3, np.where(l > -6, 2, 1))); k = np.where((np.hypot(X + 5.6, Y - 6) < 1.8), 5, k); k = np.where(np.abs(X * .5 + Y - 1) < .5, np.minimum(k + 1, 5), k); over(t, m, b, k)
        if f == 2: b = m & (np.abs(x - 16 - zig) < 1.1) & (y > 5) & (y < 24); t[b] = 5
        if f == 1: r = np.hypot(x - 16, y - 15); b = (np.abs(r - 14.6) < .7) & (np.abs(np.sin(np.arctan2(y - 15, x - 16) * 4)) > .75); t[b] = 4; m |= b
        K.put(768 + f * 32, 64, t, m)
    for f in range(6):       # the king of snakes rises out of a pool, spreads his hood, looks down, and bites
        x, y, t, m = new(64, 80); h = (16, 30, 44, 56, 62, 50)[f]; hood = (0, .25, .6, .9, 1.12, .7)[f]; lean = (0, 2, 3, 2, 0, -8)[f]
        b = np.hypot((x - 32) / 25, (y - 4.6) / 4.4) < 1; over(t, m, b, np.where(np.hypot((x - 31) / 17, (y - 5) / 2.6) < 1, 2, 1))       # the pool
        if f > 1: limb(x, y, t, m, [(14, 6), (18, 11), (30, 13), (44, 11.5), (50, 7)], 5, 4, lambda s: np.where(s < -.2, 3, np.where(s < .5, 2, 1)))      # a coil behind
        P = [(32 + math.sin(v * 4.6 + .3) * 8 * (1 - v * .55) + lean * v, 4 + h * v) for v in np.linspace(0, 1, 12)]; b = limb(x, y, t, m, P, 6.4, 4.8, lambda s: np.where(s < -.45, 4, np.where(s < .25, 3, 2))); cx, cy = P[-1]
        cl = np.interp(y, [p[1] for p in P], [p[0] for p in P]); belly = b & (np.abs(x - cl - .6) < 2.6); t[belly] = np.where((y % 3.4) < 1, 1, 4)[belly]
        if f > 2: limb(x, y, t, m, [(12, 4.4), (22, 6.6), (34, 6), (47, 4)], 4.4, 1.4, lambda s: np.where(s < -.1, 4, 2))      # and one before
        X, Y = x - cx, y - cy
        if hood: q = np.clip((Y + 21) / 24, 0, 1); hw = 14.5 * hood * np.sin(q * math.pi) ** .62 * (.70 + .3 * q); b = (np.abs(X) < hw) & (Y > -21) & (Y < 3.5); over(t, m, b, np.where(np.abs(X) > hw - 1.7, np.where(X < 0, 4, 2), np.where(np.abs(X) < 3, np.where((Y % 3.4) < 1, 2, 4), 1))); e = np.hypot(np.abs(X) - 7.4 * hood, Y + 6.5); t[b & (e < 2.6) & (e > 1.2)] = 4
        if f < 5:       # the head from the front
            b = (np.hypot(X / 6.4, (Y - 3) / 5.6) < 1) | (np.abs(X) < 4.2) & (Y > -5) & (Y < 1); over(t, m, b, np.where(X < -2, 4, np.where(X < 3, 3, 2))); t[(np.abs(np.abs(X) - 3.4) < 1.3) & (np.abs(Y - 3 - np.abs(X) * .3) < 1)] = 5; t[(np.abs(np.abs(X) - 3.2) < .6) & (np.abs(Y - 4) < .6)] = 0; t[(np.abs(X) < 3) & (np.abs(Y + 1.6) < .6)] = 0
            for sx in (-1, 0, 1): b = (np.abs(X - sx * 3.4) < (12.6 - np.abs(sx) * 1.6 - Y) * .34) & (Y > 7.4) & (Y < 12.6 - np.abs(sx) * 1.6); over(t, m, b, 5 if sx < 1 else 4)       # a crown
            if f in (2, 3): b = (np.abs(X) < .6) & (Y > -8) & (Y < -4) | (np.abs(np.abs(X) - (-8 - Y) * .8) < .6) & (Y > -10.4) & (Y < -8); t[b] = 5; m |= b
        else:       # mouth wide open, fangs
            b = np.hypot(X / 9.4, (Y - 1) / 9.6) < 1; over(t, m, b, np.where(X < -4, 4, np.where(X < 5, 3, 2))); q = np.hypot(X / 6.4, (Y + 1.8) / 6.6) < 1; t[q] = 0; t[(np.hypot(X / 3.4, (Y + 5.6) / 2.4) < 1)] = 2
            for sx in (-1, 1): t[(np.abs(X - sx * 3.6) < (Y + 4.4) * .24) & (Y > -4.4) & (Y < 3.4)] = 5; t[(np.abs(X - sx * 5.6) < 1.3) & (np.abs(Y - 6.4 - (np.abs(X) - 5.6) * .4) < 1)] = 5; b = (np.abs(X - sx * 4) < (15 - Y) * .3) & (Y > 9.2) & (Y < 14.4); over(t, m, b, 5)
        K.put(384 + f * 64, 0, t, m)
    for f in range(3):       # a snake's head that shoots out to the right: open, wide open, shut
        x, y, t, m = new(42, 32); g = (.42, .62, .04)[f]; hx = (17, 21, 25)[f]
        limb(x, y, t, m, [(1, 17), (8, 13 + f * 2), (hx - 7, 18 - f), (hx, 16)], 3.2, 4.8, lambda s: np.where(s < -.3, 4, np.where(s < .4, 3, 2)))
        if g > .1: over(t, m, (np.abs(np.arctan2(y - 16, x - hx + 3)) < g) & (np.hypot(x - hx, y - 16) < 11) & (x > hx - 1), 0)
        for sg in (-1, 1):
            c, s = math.cos(g * sg), math.sin(g * sg); u, v = (x - hx) * c + (y - 16) * s, (-(x - hx) * s + (y - 16) * c) * sg; b = (u > -4) & (u < 15) & (v > -.2) & (v < (6.2 if sg > 0 else 3.8) * np.clip((15.6 - u) / 11, 0, 1) ** .6); over(t, m, b, np.where(v > 2.6, 4, 3) if sg > 0 else np.where(v > 2, 2, 3))
            if sg > 0: over(t, m, (np.abs(u - 3.6) < 1.5) & (np.abs(v - 3.4) < 1.2), 5)
            if g > .1:
                for fu, L in (((11.4, 6), (7.6, 2.8)) if sg > 0 else ((10, 3.4),)): q = (np.abs(u - fu + (v < 0) * -v * .1) < (L + v) * .3) & (v < .2) & (v > -L); t[q] = 5; m |= q
        K.put(896 + f * 42, 120, t, m)
    for f in range(4):       # a bubble of poison: swells, shines, bursts
        x, y, t, m = new(16, 16); r = np.hypot(x - 8, y - 8); R = (3, 5, 6.4, 6.6)[f]
        if f < 3: over(t, m, r < R, np.where(r > R - 1.3, 3, np.where(np.hypot(x - 8 + R * .4, y - 8 - R * .4) < R * .3, 5, 2)))
        else: a = np.arctan2(y - 8, x - 8); b = (np.abs(r - 6.2) < 1) & (np.sin(a * 6) > .1); t[b] = 4; m |= b
        K.put(960 + f * 16, 32, t, m)
    for f in range(4):       # poison thrown up in a crown
        x, y, t, m = new(56, 24); h = (9, 17, 20, 11)[f]; w = (12, 19, 24, 26)[f]; X = (x - 28) / w; n = np.abs(((x - 28) / w * 4.5 + 100) % 1 - .5) * 2; rim = h * (.35 + .65 * (1 - n) ** 1.3) * np.clip(.35 + np.abs(X) * .75, 0, 1); b = (np.abs(X) < 1) & (y < rim) & (y > (0, 1, 3 + 5 * (1 - X[0] ** 2).clip(0, 1), 4 * (1 - X[0] ** 2).clip(0, 1))[f]); k = np.where(y > rim - 2.2, 4, np.where(y > rim * .45, 3, 2)); over(t, m, clean(b, 4), k)
        for i in range(5): a = (i - 2) / 2; px, py = 28 + a * (w + 1), h * (.75 + .2 * (i % 2)) + (0, 1, 2.4, -1)[f]; over(t, m, np.hypot(x - px, y - py) < (1, 1.7, 1.5, 1.1)[f], 5 if i % 2 else 4)
        K.put(384 + f * 56, 192, t, m & (y > 0))
    for f in range(4):       # a raven flying to the right
        x, y, t, m = new(32, 24); wy = (9, 4, -6, -1)[f]
        limb(x, y, t, m, [(15, 12), (12, 12 + wy * .7), (6, 12 + wy)], 2.9, .8, 1); limb(x, y, t, m, [(3, 11), (10, 11.4), (19, 13), (24, 14)], 1.6, 3.2, lambda s: np.where(s < -.2, 3, 1)); over(t, m, (np.abs(y - 14 + (x - 27) * .3) < (30.4 - x) * .42) & (x > 26) & (x < 30.4), 4)
        limb(x, y, t, m, [(17, 13), (15.5, 13 + wy * .75), (10, 13 + wy * 1.02)], 3.5, .9, lambda s: np.where(np.abs(s) < .3, 3, 2)); t[(np.abs(x - 25) < .6) & (np.abs(y - 15) < .6)] = 5; K.put(896 + f * 32, 96, t, m & (y > 0) & (y < 24))
    for f in range(3):       # the reaper: a hood with two lights in it, a torn coat that never stands still, sleeves of bone
        x, y, t, m = new(96, 96); p = f * 2.094; X = x - 48; sway = 2.4 * np.sin(y * .10 + p) * np.clip((50 - y) / 40, 0, 1); Xs = X - sway; w = 11 + 21 * np.clip((66 - y) / 56, 0, 1) ** .8; hem = 6 + 6 * np.abs(np.sin(Xs * .23 + p * .5)) + 3 * np.sin(Xs * .5 + p); b = (np.abs(Xs) < w) & (y > hem) & (y < 68); fold = np.sin(Xs * .42 * (1 + (y - 20) * .012) + .8 * np.sin(y * .07 + p)); over(t, m, b, np.where(fold > .72, 3, np.where(fold > -.1, 2, 1)))
        for sx in (-1, 1): limb(x, y, t, m, [(48 + sx * 10, 63), (48 + sx * 22, 55), (48 + sx * 27, 45 + 1.4 * math.sin(p))], 6, 7.4, lambda s, sx=sx: np.where(s * sx < -.2, 3, np.where(s * sx < .5, 2, 1))); hx, hy = 48 + sx * 28, 40 + 1.4 * math.sin(p); [limb(x, y, t, m, [(hx + q * 2.1, hy + 2), (hx + q * 2.6, hy - 4), (hx + q * 1.4 - sx * 1.5, hy - 7.4)], 1.05, .75, 4) for q in (-1, 0, 1)]
        b = (np.hypot(X / 13.6, (y - 74) / 14.6) < 1) | (np.abs(X + 1) < (93 - y) * .55) & (y > 80) & (y < 93) | (np.abs(X) < 15) & (np.abs(y - 63) < 4.6 - np.abs(X) * .12); over(t, m, b, np.where((X < -5) & (y > 70 + X * .2), 4, np.where(X < 3, 3, 2))); q = np.hypot(X / 8.4, (y - 72) / 10) < 1; t[q] = 0
        b = (np.hypot(X / 5.6, (y - 73) / 5.4) < 1) | (np.abs(X) < 3.2) & (y > 64.6) & (y < 70); t[b] = np.where(X < -1, 3, 2)[b]; e = np.hypot(np.abs(X) - 2.7, y - 73.4) < 1.9; t[e] = 0; e = np.hypot(np.abs(X) - 2.7, y - 73.4) < 1.15; t[e] = 5; t[(np.abs(X) < .7) & (np.abs(y - 70) < .8)] = 0; t[(np.abs(X) < 2.8) & (np.abs(y - 66.6) < .6)] = 0; t[(np.abs(X) < 2.8) & (np.abs(y - 67.6) < .6) & ((x % 2) < 1)] = 0
        K.put(f * 96, 0, t, m)
    x, y, t, m = new(96, 96)       # his scythe, held in the middle: the shaft stands, the blade reaches out to the left
    limb(x, y, t, m, [(50, 2), (48, 24), (48, 48), (50, 70), (54, 88)], 2, 2.2, lambda s: np.where(s < -.1, 4, np.where(s < .5, 2, 1)))
    for yy in (30, 48, 64): over(t, m, (np.abs(x - 48.6) < 3) & (np.abs(y - yy) < 1.6), np.where(x < 48, 5, 3))
    r0, r1 = np.hypot(x - 46, y - 40) / 1, np.hypot(x - 52, y - 30); b = (np.hypot((x - 50) / 46, (y - 44) / 46) < 1) & (np.hypot((x - 54) / 48, (y - 32) / 45) > 1) & (x < 55) & (y > 45); d = np.hypot((x - 54) / 48, (y - 32) / 45) - 1; o = 1 - np.hypot((x - 50) / 46, (y - 44) / 46); q = d / np.maximum(d + o, .01); over(t, m, b, np.where(q < .22, 5, np.where(q < .42, 4, np.where(q < .72, 3, 2)))); over(t, m, (np.abs(x - 54) < 5) & (np.abs(y - 86) < 3.6), np.where(x < 53, 4, 2)); b = (np.abs(y - 86) < (68 - x) * .28) & (x > 58) & (x < 68); over(t, m, b, 4)
    K.put(288, 0, t, m)
    # what the great scythe leaves in the air: one wide crescent with torn streaks behind the edge
    x, y, t, m = new(128, 64); ex, ey = (x - 64) / 62, (y - 3) / 58; r = np.hypot(ex, ey); a = np.arctan2(ey, ex) / math.pi; th = .30 * np.clip(np.sin(np.clip(a, 0, 1) * math.pi), 0, 1) ** .7; b = (r < 1) & (r > 1 - th) & (y > 3); w = (1 - r) / np.maximum(th, .01); streak = noise(a * 5, r * 46); b &= (w < .5) | (streak > .30 + (w - .5) * .9); over(t, m, clean(b, 6), np.where(w < .12, 5, np.where(w < .28, 4, np.where(w < .60, 3, 2)))); K.put(800, 152, t, m)
    for f in range(4):       # a soul on its way out: a small bright face with a tail
        x, y, t, m = new(24, 32); p = f * math.pi / 2; q = np.clip(y / 20, 0, 1); cx = 12 + 3.4 * np.sin(y * .30 + p) * (1 - q); w = np.where(y < 20, 6.2 * q ** .8, 6.2 * np.sqrt(np.clip(1 - ((y - 20) / 8) ** 2, 0, 1))); X = x - cx; b = (np.abs(X) < w) & (y > 2); over(t, m, b, np.where(X < -w * .3, 5, np.where(X < w * .4, 4, 3))); e = (np.hypot((np.abs(X) - 2.5) / 1.2, (y - 21.6) / 1.8) < 1) | (np.hypot(X / 1.1, (y - 17) / 1.4) < 1); t[e] = 0; K.put(928 + f * 24, 152, t, m)
