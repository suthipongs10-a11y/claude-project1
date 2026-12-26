"""The band of the archer: the great bow, its arrows, the eclipse, the hawk of light, the traps and the swarm. Everything that flies points up the cell."""
import math
import numpy as np


def draw(K):
    grid, grow, over, bar, ball, noise, clean, new, put = K.grid, K.grow, K.over, K.bar, K.ball, K.noise, K.clean, K.new, K.put; pi = math.pi
    def quill(t, m, x, y, bx, by, an, L, wide, tones, curl=0):       # one feather: root, direction (0 = up, + = to the right), dark rim, light shaft
        s, c = math.sin(an), math.cos(an); dx, dy = x - bx, y - by; v = dx * s + dy * c; w = dx * c - dy * s + curl * (v / L) ** 2; hw = wide * np.sqrt(np.clip(v / (L * .2), 0, 1)) * np.clip((L - v) / (L * .32), 0, 1) ** .6
        b = (v >= 0) & (v < L) & (np.abs(w) <= hw); t[b] = np.where((np.abs(w) > hw - .95) & (w * (curl or 1) > 0), tones[0], np.where(np.abs(w) < .6, tones[2], tones[1]))[b]; m |= b
    def rim(t, m): o = grow(m) & ~m; t[o] = 0; m |= o
    lit = lambda x, y, cx, cy, s=1: ((x - cx) * -.6 + (y - cy) * .8) / s

    # ---- the hawk of light, looking to the right: 88 x 64, five beats of the wings
    def bird(t, m, x, y, a, k, far):       # one wing: a = the angle of the arm (degrees, 0 = to the right), k = how much of it one sees
        sx, sy = (50, 34) if not far else (54, 36); r = math.radians(a); wx, wy = sx + 13 * k * math.cos(r + .35), sy + 13 * k * math.sin(r + .35); up = math.sin(r) > 0; T = ((1, 2, 3), (2, 3, 4), (3, 4, 4)) if not far else ((1, 1, 2), (1, 2, 3), (2, 2, 3))
        base = pi / 2 - r      # as quill counts
        for i in range(10):      # flight feathers: from the elbow outwards, longest near the tip
            u = i / 9; bx, by = sx + (wx - sx) * min(1, u * 1.5), sy + (wy - sy) * min(1, u * 1.5); back = -1 if up else 1; an = base + back * (1.45 - 1.45 * u); L = (16 + 15 * u ** .8 - (3 if i == 9 else 0)) * (.45 + .55 * k); quill(t, m, x, y, bx, by, an, L, 3.2, T[0] if i % 2 else T[1], -back * 2)
        for i in range(7):
            u = i / 6; bx, by = sx + (wx - sx) * u, sy + (wy - sy) * u; back = -1 if up else 1; quill(t, m, x, y, bx, by, base + back * (1.5 - 1.3 * u), 11 * (.5 + .5 * k), 2.5, T[1] if i % 2 else T[2], -back)
        b, s = bar(x, y, (sx, sy), (wx, wy), 2); t[b] = np.where(s * (1 if up else -1) < 0, T[2][2], T[2][1])[b]; m |= b
    for f, (a, k, dy) in enumerate(((112, .90, -9), (138, .92, -7), (170, .66, -3), (232, .84, 4), (194, .62, 1))):
        x, y, t, m = new(88, 64); y = y - dy; bird(t, m, x, y, a - 26, k * .95, True); rim(t, m); q = np.zeros_like(m); p = np.zeros_like(t)
        for i, an in enumerate((-1.92, -1.42, -1.67)): quill(p, q, x, y, 34, 30, an, 25 - abs(i - 2) * -1, 3.0, ((1, 2, 4), (1, 3, 4), (2, 3, 5))[i])      # tail
        rim(p, q); t[q] = p[q]; m |= q
        u = (x - 50) * .985 + (y - 32) * .17; v = -(x - 50) * .17 + (y - 32) * .985; hw = 7.2 * np.sqrt(np.clip(1 - (u / 19) ** 2, 0, 1)) * (1 + u * .004); b = np.abs(v) < hw; over(t, m, b, np.where(v > hw * .35, 4, np.where(v > -hw * .35, 3, 2))); sp = b & (v < 1) & (((u + np.abs(v) * 1.3) % 4.5) < 1.2) & (u < 14); t[sp] = 4
        for lx in (46, 50):       # feet, tucked in
            b, s = bar(x, y, (lx, 27), (lx - 5, 23), 1.1); over(t, m, b, np.where(s < 0, 5, 3))
        b, l = ball(x, y, 69, 37.5, 6.6, 6); over(t, m, b, np.minimum(4, l + 1)); b = (x > 72) & (x < 80.5) & (y < 39.6 - (x - 73) * .28) & (y > 35.4 - (x > 77) * 2.6 + np.clip(75 - x, 0, 9) * .2); over(t, m, b, np.where(y > 37, 5, 3))      # head and hooked beak
        t[(np.abs(x - 71.5) < 1.1) & (np.abs(y - 38.7) < 1.1)] = 0; b, s = bar(x, y, (68, 41), (73.4, 39.9), .8); t[b] = 5; quill(t, m, x, y, 65, 41, -1.35, 9, 1.4, (2, 4, 5))
        bird(p := np.zeros_like(t), q := np.zeros_like(m), x, y, a, k, False); rim(p, q); t[q] = p[q]; m |= q; put(f * 88, 0, t, m)

    # ---- its dive: 48 x 64, wings laid back, claws first
    for f in range(2):
        x, y, t, m = new(48, 64); X = np.abs(x - 24)
        for i, (an, L) in enumerate(((.30, 26), (.12, 30))): quill(t, m, X, y, 1.5, 24, pi - an, L * .74, 2.4, (1, 2, 4))
        for i in range(8): u = i / 7; quill(t, m, X, y, 3 + 9.5 * u, 44 - 5 * u + f, pi - (.10 + .16 * u + f * .07), 20 + 15 * math.sin(u * 2.4), 2.8, ((1, 2, 3), (1, 3, 4))[i % 2], 2)
        for i in range(6): u = i / 5; quill(t, m, X, y, 2 + 9.5 * u, 46 - 4 * u + f, pi - (.12 + .2 * u + f * .07), 13, 2.5, ((2, 3, 4), (3, 4, 4))[i % 2], 1)
        rim(t, m); b = ((x - 24) / 5.6) ** 2 + ((y - 40) / 15) ** 2 < 1; over(t, m, b, np.where(x < 22, 4, np.where(x < 26, 3, 2))); t[b & (((y + X * 1.2) % 4.6) < 1.2) & (y < 46)] = 4; b, l = ball(x, y, 24, 53, 4.8, 5.4); over(t, m, b, np.minimum(4, l + 1)); over(t, m, (X < (62 - y) * .42) & (y > 56.4) & (y < 62.4), np.where(x < 24, 5, 3)); t[(np.abs(X - 2.9) < .8) & (np.abs(y - 54.4) < .9)] = 0
        for sx in (-1, 1): b, s = bar(x, y, (24 + sx * 5, 42), (24 + sx * (7 + f), 53), 1.2); over(t, m, b, 5)
        put(824 + f * 48, 0, t, m)

    # ---- the great bow: 96 x 64, the arrow would leave it upwards. Three steps of drawing it, then the string has let go
    for f, (pull, bend) in enumerate(((22, 0), (12, 3), (3, 6), (30, -1))):
        x, y, t, m = new(96, 64); X = np.abs(x - 48); s = X / 44
        ty = 29 - bend; mid = 53 - 6 * s ** 1.5 - (18 + bend) * s ** 2.2 + 8 * np.clip((s - .82) / .18, 0, 1) ** 1.6; th = 4.2 - 2.4 * s
        for i in range(60):      # the string, under the limbs
            pass
        b, q = bar(X, y, (43 - bend * .4, ty + 3), (0, pull), .75); t[b] = 4 if f < 3 else 3; m |= b
        for a, L, w in ((.62, 13, 3), (.92, 11, 2.6), (.34, 10, 2.4)): quill(t, m, X, y, 14 + a * 16, 53 - 6 * (.32 + a * .36) ** 1.5 - 20 * (.32 + a * .36) ** 2.2, .25 + a * .5, L, w, (2, 3, 4))      # wing blades on the limbs
        rim(t, m); b = (np.abs(y - mid) < th) & (X < 44); over(t, m, b, np.where(y - mid > th * .35, 5, np.where(y - mid > -th * .4, 3, 2)))
        for g in (10, 19, 28, 36): t[b & (np.abs(X - g) < .9)] = 1
        b = (X < 5) & (np.abs(y - 53) < 5.2); over(t, m, b, np.where(np.abs((x + y) % 4 - 2) < .7, 1, np.where(x < 47, 4, 2))); b, l = ball(x, y, 48, 58, 3.6); over(t, m, b, np.minimum(5, l + 2))
        put(440 + f * 96, 0, t, m)

    # ---- arrows, each in two gleams
    for f in range(2):      # a quarrel of the crossbow: 16 x 32
        x, y, t, m = new(16, 32); X = np.abs(x - 8); over(t, m, (X < .9) & (y > 3) & (y < 24), np.where(x < 8, 4, 2)); over(t, m, (X < 3.6 - np.abs(y - 6.5) * .5) & (y > 2) & (y < 12) & (X > .3), np.where(x < 8, 4, 3)); over(t, m, (X < np.clip((30.4 - y) * .5, 0, 2.9)) & (y > 21.5), np.where(x < 7.6, 4, 4 if f else 3)); t[(X < .6) & (y > 25) & (y < 28)] = 5; put(920 + f * 16, 24, t, m)
        x, y, t, m = new(24, 80); X = np.abs(x - 12)      # the dragon slayer: 24 x 80, a head like a fang with barbs, wings for feathers
        over(t, m, (X < 1.7) & (y > 4) & (y < 62), np.where(((y + x) % 7) < 1.4, 1, np.where(x < 11.6, 4, np.where(x < 12.8, 3, 2))))
        for i in range(4): quill(t, m, X, y, 1.5, 5 + i * 5, .62 - i * .06, 13 - i, 2.2, ((1, 3, 4), (2, 4, 5))[i % 2]); 
        rim(t, m); over(t, m, (X < 1.3) & (y > 2) & (y < 26), np.where(x < 12, 5, 3))
        for yy in (38, 46): over(t, m, (X < 3.4) & (np.abs(y - yy + X * .5) < 1.3), np.where(x < 11, 5, 3))
        b = (X < np.clip((78.5 - y) * .36, 0, 6.2)) & (y > 58) & (y > 58 + np.clip(X - 2, 0, 9) * -.1) & ~((X < 4.2) & (y < 58 + (4.2 - X) * .2)); b |= (X > 4.0) & (X < 8.6) & (y > 50 + (X - 4) * .4) & (y < 60.5 - (X - 4) * 1.9); over(t, m, b, np.where(np.abs(x - 12) < .7, 5, np.where(x < 12, 4 + f * (np.abs(y - 68) < 4), 2))); put(192 + f * 24, 64, t, m)
        x, y, t, m = new(32, 80); X = np.abs(x - 16); n = noise(x * .34 + f * 5, y * .10 + f * 2.7)       # the black arrow: a hole in the air with a burning rim, 32 x 80
        c = np.clip(6.8 - np.abs(y - 60) * .22, 0, 9) * (y > 44); core = (X < np.clip((79 - y) * .52, 0, 8.4)) & (y > 58 - X * 1.2); core |= (X < 2.6) & (y > 14) & (y < 66); core |= (X < 1.2 + (n * 9 - 3) * np.clip((46 - y) / 40, 0, 1)) & (y > 3) & (y < 48)
        core = clean(core, 6); e = grow(core) & ~core; e2 = grow(e | core) & ~e & ~core & (y > 26); t[e2] = 2; t[e] = np.where(y > 50, 5, np.where(y > 24, 4, 3))[e]; m |= e | e2 | core; t[core] = 0; t[core & (np.abs(x - 13.6 + np.abs(y - 64) * .16) < .7) & (y > 58) & (y < 73)] = 2; put(128 + f * 32, 64, t, m)

    # ---- the comet: 32 x 80, a star with a streaming tail
    for f in range(4):
        x, y, t, m = new(32, 80); u = f / 4; X = x - 16; v = np.clip((62 - y) / 60, 0, 1); sw = np.sin(v * 5 - u * 2 * pi) * v * 2.2; w = 8.6 * (1 - v) ** .55 * (1 + .25 * np.sin(v * 9 - u * 2 * pi)) + .3; n = noise(x * .42 + 9, y * .085 + 0 * u) ; st = np.abs(np.sin((y + u * 32) * 2 * pi / 32 + X * .62 + np.sin(y * .2) * .8)); d = 1 - np.abs(X - sw) / w; b = clean((y < 63) & (d > .02 + st * (v * 1.25 - .10)), 4)
        t = np.where(d > .72, 5, np.where(d > .46, 4, np.where(d > .22, 3, 2))); t = np.where(v > .62, np.minimum(t, 3), t); o = grow(b) & ~b & (y < 60); t[o] = 1; m = b | o; b, _ = ball(x, y, 16, 63, 7.6); t[b] = 4; m |= b
        r = np.hypot(X, y - 63); an = np.arctan2(y - 63, X); s = np.sqrt(np.abs(X) + .01) + np.sqrt(np.abs(y - 63) + .01); q = s < math.sqrt(14.6 + (f & 1)); t[q & ~b] = 4; t[(s < 3.1) | (r < 4.6)] = 5; m |= q; put(f * 32, 64, t, m)
    for f in range(4):      # a crumb of it that lies on the ground, 16 x 16
        x, y, t, m = new(16, 16); r = np.hypot(x - 8, y - 8); an = np.arctan2(y - 8, x - 8) + (0, .3, .63, .94)[f] * .5; R = (4.0, 4.8, 5.4, 4.8)[f] * (.72 + .30 * np.cos(an * 5 - pi / 2)); b = r < R; over(t, m, b, np.where(r < R * .45, 5, np.where(lit(x, y, 8, 8) > 0, 4, 3))); put(952 + f * 16, 24, t, m)
    for f in range(6):      # and bursts: a five-pointed star that opens and lets go of its points, 40 x 40
        x, y, t, m = new(40, 40); X, Y = x - 20, y - 20; r = np.hypot(X, Y); an = np.arctan2(Y, X); R = (6, 13, 18, 19.2, 0, 0)[f]; ph = pi / 2 + f * .12; fold = np.abs(((an - ph) * 5 / (2 * pi) + .5) % 1 - .5) * 2
        if R:
            e = R * (1 - .60 * fold ** .8); hole = (0, 0, 6.4, 11)[f] * (1 - .30 * fold); b = (r < e) & (r > hole); t = np.where(r < e * .45, 5, np.where(r < e * .75, 4, 3)); t = np.where(fold < .10, 5, t); t = t * b; m = b.copy(); o = grow(b) & ~b; t[o] = 1; m |= o
        for i in range(5):       # small stars fly off
            if f < 2: break
            a = ph + (i + .5) * 2 * pi / 5; d = (0, 0, 10, 14, 16.4, 17.6)[f]; R2 = (0, 0, 2.6, 3.8, 3.2, 1.8)[f]; s = np.sqrt(np.abs(X - math.cos(a) * d)) + np.sqrt(np.abs(Y - math.sin(a) * d)); b = s < math.sqrt(R2) + .35; t[b] = 5 if f < 4 else 4; m |= b
            if f > 2: a = ph + i * 2 * pi / 5; d = (17.4, 18.4, 18.6)[f - 3]; b = np.hypot(X - math.cos(a) * d, Y - math.sin(a) * d) < (2.2, 1.6, 1.0)[f - 3]; t[b] = 3; m |= b
        put(624 + f * 40, 144, t, m)

    # ---- the eclipse: a crown of light with a hole in it (72 x 72), the sun and the moon (40 x 40)
    for f in range(3):
        x, y, t, m = new(72, 72); X, Y = x - 36, y - 36; r = np.hypot(X, Y); an = np.arctan2(Y, X); wob = f * 2 * pi / 3; ray = 21.5 + 4.2 * np.abs(np.cos(an * 4 + .5)) ** 3 + 2.0 * np.sin(an * 7 + wob) + 6.5 * np.abs(np.cos(an - .55)) ** 14 + 3.4 * np.abs(np.sin(an * 1.0 - .75)) ** 20; b = (r < ray) & (r > 15.5); t = np.where(r < 17.6, 5, np.where(r < 20.4 + .10 * (ray - 20), 4, np.where(r < 20.4 + .50 * (ray - 20), 3, 2))); t = t * b; m = clean(b, 6)
        q = np.hypot(X - 13.2, Y - 12.4); g = np.sqrt(np.abs(X - 13.2)) + np.sqrt(np.abs(Y - 12.4)) < (3.0, 3.3, 2.8)[f]; t[g | (q < 3.4)] = 5; m |= g | (q < 3.4); put(240 + f * 72, 64, t, m)
    x, y, t, m = new(40, 40); r = np.hypot(x - 20, y - 20); an = np.arctan2(y - 20, x - 20); n = noise(x * .3, y * .3); b = r < 16.4; over(t, m, b, np.where(r > 14.6, 2, np.where(n > .62, 4, 3))); b2 = (r > 17.4) & (r < 19.4) & (np.abs(np.sin(an * 6)) > .8); t[b2] = 4; m |= b2; put(792, 64, t, m)
    x, y, t, m = new(40, 40); r = np.hypot(x - 20, y - 20); b = r < 17.4; t[b] = 0; m |= b; q = b & (np.hypot(x - 21.4, y - 18.6) > 17.0); t[q] = 1
    for cx, cy, cr in ((14, 24, 3.4), (25, 15, 4.2), (24, 27, 2.2), (13, 13, 2)): d = np.hypot(x - cx, y - cy); t[(np.abs(d - cr) < .6) & (lit(x, y, cx, cy) < 0)] = 1
    put(832, 64, t, m)
    for f in range(4):      # a tear left in the air where the black arrow went through: 32 x 40, opens and heals
        x, y, t, m = new(32, 40); X = x - 16; w = (2.6, 5.2, 3.2, 1.0)[f]; c = 2.0 * np.sin(y * .33 + f * .4) + 1.2 * np.sin(y * .8); hw = w * np.sqrt(np.clip(1 - ((y - 20) / 19) ** 2, 0, 1)) + .3; b = (np.abs(X - c) < hw) & (y > 1) & (y < 39); t[b] = 0; e = grow(b) & ~b; t[e] = 4 if f < 2 else 3; m |= b | e; put(872 + f * 32, 64, t, m)

    # ---- the skull of a dragon (48 x 48) that is split by an arrow
    def skull(x, y, t, m):
        X = np.abs(x - 24); sh = np.where(x < 24, 1, 0)
        for (ax, ay), (bx, by), (cx, cy), w in (((8, 32), (12, 40), (12.5, 47.5), 3.2), ((12, 27), (18, 33), (20.5, 41), 2.6), ((12, 22), (19, 24), (22.5, 30), 2.2), ((9, 17), (15, 17), (18, 21), 1.7)):      # four pairs of horns, swept back
            for i in range(26): u = i / 25; px = (1 - u) ** 2 * ax + 2 * u * (1 - u) * bx + u * u * cx; py = (1 - u) ** 2 * ay + 2 * u * (1 - u) * by + u * u * cy; q = np.hypot(X - px, y - py) < w * (1 - u) + .5; t[q] = np.where(sh > 0, 4 if i % 5 else 2, 3 if i % 5 else 1)[q]; m |= q
        rim(t, m); b = (X < np.interp(y, (3, 6, 11, 16, 21, 26, 31, 37), (2.6, 4.2, 4.6, 5.6, 10.4, 11.6, 9, 2.4))) & (y > 3) & (y < 37); over(t, m, b, np.where((X < 1.2) & (y > 14), 4, np.where(lit(x, y, 24, 24, 10) > .5, 4, np.where(lit(x, y, 24, 24, 10) > -.7, 3, 2))))
        q = (np.abs(X - 6.6) < 3.6) & (np.abs(y - 23.8 - (X - 6.6) * .62) < 2.5 - np.abs(X - 6.6) * .3); t[q] = 0; t[(np.hypot(X - 6.0, y - 23.4) < 1.3)] = 5       # eyes
        t[(np.hypot(X - 2.6, (y - 8.4) * .6) < 1.1)] = 0; t[b & (np.abs(y - 15.6 - X * .3) < .5) & (X > 2)] = 2
        for g, w in ((5.6, 5), (6.4, 10), (2, 1.2)): b = (np.abs(X - g) < (y - w) * .40) & (y < w + 4.6) & (y > w); over(t, m, b, 5)
    for f, (gap, drop, burn) in enumerate(((0, 0, 0), (0, 0, 0), (2, 0, 0), (5, 2, .22), (7, 5, .46), (8, 8, .64))):
        t, m = np.zeros((48, 48), int), np.zeros((48, 48), bool); X0, Y0 = grid(48, 48); cut = 24 + 1.8 * np.sin(Y0 * .7) + 1.2 * np.sign(np.sin(Y0 * 1.4))
        for sd in (-1, 1):
            a = sd * gap * .035; dx, dy = X0 - 24 - sd * gap, Y0 - 22 + drop; x = dx * math.cos(a) + -dy * math.sin(a) + 24; y = dx * math.sin(a) + dy * math.cos(a) + 22; p, q = np.zeros((48, 48), int), np.zeros((48, 48), bool); skull(x, y, p, q)
            if f: q &= (x - (24 + 1.8 * np.sin(y * .7) + 1.2 * np.sign(np.sin(y * 1.4)))) * sd > -.2
            if burn: q &= noise(X0 * .23 + 3, Y0 * .23 + sd) > burn; q = clean(q, 5)
            t[q] = p[q]; m |= q
        if f in (1, 2): e = (np.abs(X0 - cut) < (.9, 1.7)[f - 1]) & (Y0 < 44) & (Y0 > 3); t[e] = 5; m |= e
        put(f * 48, 144, t, m)

    # ---- the mark on a weak spot, 40 x 40: four hooks close in, lock, and fly apart
    for f in range(8):
        x, y, t, m = new(40, 40); X, Y = x - 20, y - 20; r = np.hypot(X, Y); an = np.arctan2(Y, X); R, turn, w = ((18, .75, .5), (16, .45, .6), (13.4, .18, .7), (11, 0, .85), (10.2, 0, .95), (12, .1, .8), (15, .25, .5), (17.6, .45, .28))[f]; a4 = ((an - turn - pi / 4) / (pi / 2) + .5) % 1 - .5
        b = (np.abs(r - R) < (1.8 if f < 5 else 1.4)) & (np.abs(a4) < .27 * (w + .25)); b |= (np.abs(a4 * r * pi / 2) < 1.4) & (r > R - (5.4 if f in (3, 4) else 2.6)) & (r < R + 1) & (f < 5); c4 = ((an - turn) / (pi / 2) + .5) % 1 - .5
        if f in (3, 4): b |= (np.abs(c4 * r * pi / 2) < 1.2) & (r > R + 1.6) & (r < R + 6.4); b |= r < (1.2 if f == 3 else 2.3)
        if f == 5: b |= np.sqrt(np.abs(X)) + np.sqrt(np.abs(Y)) < 3.5
        k = np.where((np.abs(r - R) < 1.1) & (Y > 0), 5, 4) if f < 6 else np.full(r.shape, 4 if f == 6 else 3); over(t, m, b, k); put(288 + f * 40, 176, t, m)

    # ---- the eye of the hawk, 56 x 32: opens, looks sharply, closes
    for f, op in enumerate((.06, .5, 1, .86, .80, .30)):
        x, y, t, m = new(56, 32); u = (x - 27) / 23; top = 13 + 10.5 * op * np.sqrt(np.clip(1 - np.abs(u + .12) ** 2.2, 0, 1)) - 2.6 * u; bot = 13 - 7.5 * op * np.sqrt(np.clip(1 - np.abs(u - .08) ** 2, 0, 1)) - 2.6 * u; b = (y < top) & (y > bot) & (np.abs(u) < 1); ix = 27 + (1.5 if f > 2 else 0); r = np.hypot(x - ix, y - 14.2)
        t[b] = np.where(r < 8.6, np.where(r > 7.2, 1, np.where(np.abs(np.sin(np.arctan2(y - 14, x - ix) * 7)) > .72, 4, 3)), 1)[b]; m |= b; p = b & (np.abs(x - ix) < (2.4 if f < 3 else 1.5) * np.sqrt(np.clip(1 - ((y - 14.2) / 7.4) ** 2, 0, 1))); t[p] = 0; g = b & (np.hypot(x - ix + 3, y - 17.6) < 1.7); t[g] = 5
        e = (np.abs(y - top) < 1.7 + 1.1 * (1 - np.abs(u))) & (np.abs(u) < 1.06); over(t, m, e, np.where(y > top + .3, 4, 3)); e = (np.abs(y - bot) < .9) & (np.abs(u) < .94) & (op > .2); t[e] = 3; m |= e
        for i in range(4): quill(t, m, x, y, 17 + i * 8, 19 + 7 * op - i * 1.7, .95 + i * .12, 12 - i, 1.6, (2, 3, 4)) if op > .4 else None      # the brow
        b, s = bar(x, y, (45, 9.4), (54, 5.5 - op * 2), 1.0); over(t, m, b, 3); put(288 + f * 56, 144, t, m)

    # ---- what the crossbow spits: 32 x 32, a tongue of light like a lily; and its drum with three, two, one, no bolts
    for f in range(4):
        x, y, t, m = new(32, 32); X = np.abs(x - 16); L = (14, 26, 28, 24)[f]; r0 = (0, 0, 7, 15)[f]
        for a, k, w in ((0, 1, 2.9), (.55, .66, 2.2), (1.05, .42, 1.8)): s, c = math.sin(a), math.cos(a); v = X * s + (y - 3) * c; q = np.abs(X * c - (y - 3) * s); b = (v > r0 * k) & (v < L * k) & (q < w * np.sqrt(np.clip((v - r0 * k) / 4, 0, 1)) * np.clip((L * k - v) / (L * k - r0 * k) * 1.5, 0, 1) * (1 if f < 2 else .8)); t[b] = np.where(q < .8, 5, 4 if f < 2 else 3)[b]; m |= b
        o = grow(m) & ~m; t[o] = 1 if f < 2 else 2; m |= o; put(624 + f * 32, 184, t, m)
        x, y, t, m = new(24, 24); b, l = ball(x, y, 12, 12, 9.6); r = np.hypot(x - 12, y - 12); over(t, m, b, np.where(r > 7.8, np.minimum(4, l + 1), 2)); b, l = ball(x, y, 12, 12, 2.6); t[b] = 5
        for i in range(3):
            a = pi / 2 + (i * 2 + f * 2) * pi / 3; px, py = 12 + 5.2 * math.cos(a), 12 + 5.2 * math.sin(a); d = np.hypot(x - px, y - py); t[d < 2.7] = 0; full = i < 3 - f
            if full: t[d < 1.9] = 4; t[d < .9] = 5
        put(920 + f * 24, 0, t, m)

    # ---- wings at the ankles, 48 x 24, five beats; and the wind they leave, 32 x 16
    for f, a in enumerate((.95, .55, .15, -.25, .30)):
        x, y, t, m = new(48, 24); X = np.abs(x - 24)
        for i in range(5): quill(t, m, X, y, 5 + i * .4, 8 + i * .8, pi / 2 - a + .50 - i * .27, 11 + i * 1.9, 2.3, ((1, 3, 4), (2, 4, 5))[i % 2], 1.2)
        rim(t, m); b = np.hypot(X - 5, y - 8) < 2.4; over(t, m, b, np.where(x < 24, 5, 4)); put(f * 48, 192, t, m)
        x, y, t, m = new(32, 16); u = f / 4
        for yy, L, ph, k in ((11, 22, 0, 4), (7, 28, .15, 5), (3.4, 17, .3, 3)):
            h = 31 - 26 * min(1, u * 1.25 + .25 - ph * .3); e = min(31, h + L * (1 - u * .72)); b = (x > h) & (x < e) & (np.abs(y - yy - .9 * np.sin(x * .28 + f)) < .9 * np.clip((e - x) / L * 2 + .3, 0, 1)); t[b] = np.where(x < h + 7, 5, k)[b]; m |= b
            c = np.abs(np.hypot(x - h - 2.4, y - yy - 2.2) - 2.2) < .75; c &= (x < h + 3.4) & (f > 0) & (f < 4) & (yy < 10); t[c] = 4; m |= c
        put(752 + f * 32, 184, t, m)

    # ---- the trap, 40 x 24: folded, half open, open (its heart dims and glows, three steps), shut
    for f in range(6):
        x, y, t, m = new(40, 24); X = np.abs(x - 20); op = (0, .5, 1, 1, 1, .08)[f]; r = math.radians(82 - 66 * op)
        over(t, m, (X < 13.5 - (y < 4) * 1) & (y > 1) & (y < 5.6), np.where(y > 4.4, 4, np.where(x < 20, 3, 2)))
        for sd in (-1, 1):       # a jaw: a bow with teeth
            Xs = (x - 20) * sd; ex, ey = 2 + 15.4 * math.cos(r), 4.6 + 15.4 * math.sin(r)
            for g in (.40, .68, .95): gx, gy = 2 + (ex - 2) * g, 4.6 + (ey - 4.6) * g; nx, ny = -math.sin(r), math.cos(r); b, s = bar(Xs, y, (gx, gy), (gx + nx * 5, gy + ny * 5), 1.15); b &= (Xs - gx) * nx + (y - gy) * ny > -.5; over(t, m, b, 5)
            b, s = bar(Xs, y, (2, 4.6), (ex, ey), 1.75); over(t, m, b, np.where(s * 1 < 0, 4, 2) if sd < 0 else np.where(s < 0, 3, 2))
        if 0 < f < 5: b, l = ball(x, y, 20, 7.6, 4.2, 4.4); over(t, m, b, np.minimum(5, l + (0, 1, 1, 2, 3)[f]))
        else: b, l = ball(x, y, 20, 6.4, 3, 3); over(t, m, b, l + 1)
        put(456 + f * 40, 120, t, m)
    # ---- it goes off, 56 x 56: a star with torn edges, a ball that breaks up, crumbs of iron
    for f in range(6):
        x, y, t, m = new(56, 56); X, Y = x - 28, y - 22; r = np.hypot(X, Y * 1.05); an = np.arctan2(Y, X); u = f / 5
        if f < 2: R = (15, 24)[f] * (.62 + .38 * np.abs(np.cos(an * 4.5 + .4)) ** 1.6); b = r < R; over(t, m, b & (y > 0), np.where(r < R * .5, 5, np.where(r < R * .78, 4, 3)))
        else:
            d = np.full(r.shape, -9.); hot = np.full(r.shape, -9.)
            for i in range(9): a = i * 2 * pi / 9 + .3; e = (0, 0, 13, 17, 19.5, 21)[f] * (1 + .22 * math.sin(i * 5)); q = (0, 0, 9.4, 8.2, 5.8, 3.0)[f] * (1 + .34 * math.sin(i * 3.1)) - np.hypot(X - math.cos(a) * e * 1.05, Y - math.sin(a) * e * .86 - f * .6); d = np.maximum(d, q)
            b = (d > 0) & (y > 0); L = lit(x, y, 28, 22, 24); k = np.where(d > (3.4, 4.4, 9, 9)[f - 2], 5 if f == 2 else 4, np.where(L > .35, 3, 2 if L.any() else 2)); k = np.where((L < -.45) & (k < 4), 1, k); over(t, m, clean(b, 6), k)
        for i in range(7):       # splinters
            a = .25 + i * .44; e = 8 + 19 * u ** .7; px, py = 28 + math.cos(a) * e * 1.25, 20 + math.sin(a) * e * 1.3 - u * u * 6
            if f and f < 5 and 2 < px < 54 and 2 < py < 54: b, s = bar(x, y, (px, py), (px + 2.4 * math.cos(a + f * 1.3), py + 2.4 * math.sin(a + f * 1.3)), 1); over(t, m, b & (y > 0), 5 if i % 2 else 3)
        put(456 + f * 56, 64, t, m)

    # ---- the claws of the hawk: three cuts, 40 x 40
    for f in range(4):
        x, y, t, m = new(40, 40); h0, h1 = ((.0, .55), (.0, 1), (.30, 1), (.72, 1))[f]
        for i in range(3):
            u = (x * .58 - y * .81 + 4.6) / (34 if i == 1 else 27) + .5; w = (x * .81 + y * .58) - 27.8 - (i - 1) * 8.4 + 5 * (u - .5) ** 2 * 4 - 1; q = np.clip(np.sin(np.clip(u, 0, 1) * pi), 0, 1) ** .7 * (2.7 if i == 1 else 2.1) * (1 if f < 2 else .72); b = (np.abs(w) < q) & (u > h0 + i * .03) & (u < h1 - (2 - i) * .04 * (f == 0)); over(t, m, b, np.where(np.abs(w) < q * .5, 5, 4 if f < 3 else 3))
        put(864 + f * 40, 144, t, m)
