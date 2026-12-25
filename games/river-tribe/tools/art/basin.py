"""ลุ่มน้ำ: แผนที่ผืนที่สองที่แปดหมู่บ้านใช้ร่วมกัน  แม่น้ำใหญ่ผ่ากลาง เกาะกลางน้ำ ภูเขาสองลูก เหวสองแห่ง ปากหุบเขาแปดทาง
พิกัดบนจอ d = x-y (ซ้ายขวา)  t = x+y-42 (บนลงล่าง)   ใช้ตัวปั้นดิน แสง ลงสี และป่าชุดเดียวกับ world.py
รัน: python3 tools/art/basin.py [ground] [props] [check]   GRID=1 = เขียนเฉพาะ map.js   PREVIEW=โฟลเดอร์ = เก็บภาพเต็มไว้ดู"""
import json, math, os, sys, time
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
import world as WD
import zone as Q
import terrain as T
import props as P
import chars as C
from mats import vn, hsh, hx, R as RAMP, MAT, t_leaf, t_none, t_brick
from pix import over, shadow_img, sheet
from sdf import Scene, rot

OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../world/art/basin'))
os.makedirs(OUT, exist_ok=True)
W, H, OX, OY, N, CH, GN, PAD = 2880, 1920, 1440, -572, 96, 480, 140, 60
at = lambda d, t: ((t + 42 + d) / 2, (t + 42 - d) / 2)
pts = lambda L: np.array([at(d, t) for d, t in L], float)
smooth, fbm = T.smooth, T.fbm

# แม่น้ำใหญ่แยกเป็นสองสายอ้อมเกาะ  ช่วงแคบของแต่ละสายขนานแกนช่อง จึงข้ามตรงได้สามช่อง
WEST, EAST = [(-62, 67), (-53, 66.5), (-46, 65.5), (-39, 63), (-31, 63.6), (-24, 61.5), (-18.5, 59)], [(18, 53), (25, 51.4), (32, 52.6), (39, 50.2), (46, 47.4), (54, 45), (62, 44)]
BN = [(-13.6, 56.6), (-9.6, 54.4), (-4, 48.9), (.6, 45.4), (5, 46.2), (9.4, 50), (13.5, 53)]
BS = [(-14, 59.6), (-9.6, 62.2), (-5, 66.2), (.5, 66.4), (4.2, 62.9), (9.6, 57.6), (13.4, 55)]
WW, WE = [2.7, 2.6, 2.55, 2.45, 2.65, 2.55, 2.5], [2.5, 2.6, 2.7, 2.5, 2.6, 2.7, 2.7]
RN, RS = (pts(WEST + BN + EAST), WW + [2.2, 1.5, 1.45, 1.95, 2.3, 1.9, 2.2] + WE), (pts(WEST + BS + EAST), WW + [2.1, 2.2, 1.95, 1.75, 1.45, 1.5, 2.1] + WE)
CREEKS = [(pts([(9, -16), (10.5, -8), (12, -2), (14, 4), (18, 9.5), (19.3, 15), (17.4, 21.5), (13.6, 27), (11.6, 33), (13, 39), (12.4, 46), (12.6, 54)]), [.75, .7, .66, .62, .66, .7, .62, .66, .7, .75, .85, .9]),
          (pts([(-9.5, 126), (-11, 118), (-12, 110), (-14.5, 105), (-18.6, 100), (-19.6, 95), (-17.6, 90), (-14.6, 85), (-13, 79), (-14.8, 73), (-13.8, 67), (-13.6, 59)]), [.75, .72, .68, .64, .66, .7, .64, .66, .7, .75, .85, .9])]
# เหว: ช่วงสะพานใหญ่ขนานแกน y กว้างห้าช่องพอดี ที่อื่นข้ามตามแกนช่องไม่ต่ำกว่าสี่ช่อง
CHASM = [(pts([(58, 9), (50, 13), (44, 16), (38, 16.6), (31.5, 20.5), (26.6, 26.4), (22, 31), (18.2, 34.8), (17.4, 40), (19, 46), (20, 56)]), [2.1, 2.1, 1.9, 2.0, 2.2, 2.45, 2.45, 2.45, 2.1, 2.0, 2.0]),
         (pts([(-58, 101), (-50, 97.5), (-44, 94.6), (-38, 94), (-32.5, 91), (-28.4, 85.4), (-23.5, 80.5), (-19.8, 76.8), (-18, 72), (-19.6, 66), (-20.6, 56)]), [2.1, 2.1, 2.0, 1.9, 2.1, 2.45, 2.45, 2.45, 2.1, 2.0, 2.0])]
BIG = [('east', [(x, 25) for x in range(45, 50)], [(44, 25), (50, 25)]), ('west', [(x, 73) for x in range(51, 46, -1)], [(52, 73), (46, 73)])]
tile = lambda d, t: tuple(int(v) for v in at(d, t))
GATES = [tile(*g) for g in ((-37, 34), (-27, 9), (-2, 6), (25, 9), (37, 78), (27, 101), (2, 104), (-25, 101))]
WAY = [(-1, 0)] * 4 + [(1, 0)] * 4                              # ทุกปากหุบเขาออกตามแกน x ประตูจึงใช้ภาพเดียวกันได้
SITES = dict(market=tile(0, 56), shrineN=tile(-22, 24), shrineS=tile(22, 88), towerN=tile(12, 19), towerS=tile(-12, 93), temple=tile(-34, 81), cave=tile(34, 34))
HILLS = [at(-19, 41), at(21, 71)]
POND = [(at(-31, 51), 1.7), (at(33, 65), 1.6)]
MOUNDS = [(at(-32, 43), 1.25), (at(-14, 8.5), .8), (at(-37, 21), 1.2), (at(35, 10), 1.15), (at(-14, 34), .85), (at(29, 73), 1.2), (at(12, 100), 1.15), (at(37, 92), 1.2), (at(-34, 104), 1.2),
          (at(23.4, 38.8), .8), (at(-26, 73), .85), (at(-41.5, 87), 1.2), (at(3, 14.5), .8), (at(-3, 97), .8)]
STEPS = [([(-21.5, 17.8), (-17, 16.4), (-12.5, 17.8)], .9), ([(-9, 41.6), (-3, 39.8), (3.5, 41)], .9), ([(19.6, 80), (24, 81.2), (28.6, 79.6)], .9), ([(-7, 74.4), (-1.5, 73.6), (3.5, 75)], .85), ([(31, 101), (35, 98.6), (39, 99)], .9)]     # สันหินเตี้ยคั่นทาง
LAIR = at(41.4, 26.6)
RELIC = [(tile(*p), k) for p, k in (((-30, 76), 0), ((-38, 79), 1), ((-28.5, 79), 2), ((-37, 86), 0), ((-31, 86), 1), ((-24, 74.5), 2), ((-39.5, 83), 2), ((-17, 82), 1), ((26, 37.5), 0), ((20.4, 26), 2), ((40, 38), 2))]     # ซากหินเตี้ยอบลงพื้น ช่องนั้นเดินไม่ได้
PAVE = [[(54.6, 73.5), (46.5, 73.5), (45.4, 75.5), (44.5, 78.5)], [(43, 26.6), (44.5, 25.5), (50.5, 25.5), (53, 24), (55, 22.5)]]     # ถนนหินเก่าที่ทอดหาสะพานใหญ่
KEEP = [(g, 3.7) for g in GATES] + [(s, 3.7) for s in SITES.values()] + [(e, 3.7) for b in BIG for e in b[2]] + [(at(-8.6, 48.6), 2.6), (at(9, 63.4), 2.6), (POND[0][0], 2.6), (POND[1][0], 2.5)] + [(c, 3.4) for c in HILLS]

riv = lambda d: np.interp(d, *zip(*(WEST + [(0, 56)] + EAST)))


def pave(x, y): return np.minimum(*(line(x, y, np.array(L, float)) for L in PAVE))


def way(i):
    """แนวทางดินของปากหุบเขา: เริ่มในลุ่มน้ำ ลอดประตู แล้วเลี้ยวออกนอกภาพ"""
    (x, y), (a, _) = GATES[i], WAY[i]
    d, t = x - y, x + y + 1 - 42
    L = [(-6.2, -3.4), (-3.4, -2.4), (0, 0), (1.3, 1.3)] + ([(3, 2.2), (6, 3.4), (14, 4.6)] if i in (0, 4) else [(2.5, 2.9), (3.2, 6), (3, 11), (4, 22)])
    return np.array([at(d + a * p, t + a * q) for p, q in L])


WAYS = [way(i) for i in range(8)]
G8 = [(x + .5, y + .5) for x, y in GATES]


def line(x, y, L):
    r = np.full(np.shape(x), 1e9)
    for a, b in zip(L, L[1:]):
        ab = b - a
        k = np.clip(((x - a[0]) * ab[0] + (y - a[1]) * ab[1]) / (ab @ ab), 0, 1)
        r = np.minimum(r, np.hypot(x - a[0] - k * ab[0], y - a[1] - k * ab[1]))
    return r


def rim(x, y):
    """บวก = ขอบลุ่มน้ำ (หน่วยบนจอ)  คืนทั้งรวมทุกด้านและเฉพาะด้านที่เป็นผา  ปากหุบเขาเว้าเป็นอ่าวกับร่องทาง"""
    d, t = x - y, x + y - 42
    w = (vn(x * .55, y * .55, 4.) - .5) * 4 + (vn(x * .16, y * .16, 7.) - .5) * 5
    cliff = np.maximum(np.maximum(7.5 - t, -39.5 - d), d - 39.5) + w
    low = t - 103.5 + w
    bay = np.full(np.shape(x), 1e9)
    for (gx, gy), (a, _), L in zip(G8, WAY, WAYS):
        bay = np.minimum(bay, np.minimum(np.hypot(x - gx + a * 1.6, y - gy) - 4.9, line(x, y, L[2:]) - 1.75) * 2)
    bay = bay + (vn(x * 1.3, y * 1.3, 2.) - .5) * .9
    return np.minimum(np.maximum(cliff, low), bay), np.minimum(cliff, bay)


def height():
    T.N = GN
    x, y = Q.coarse()
    main = np.minimum(Q.poly_d(x, y, *RN), Q.poly_d(x, y, *RS))
    d, t = x - y, x + y - 42
    isle = (1 - np.hypot((d + .2) / 8.3, (t - 56) / 11.5)) * 5 + (vn(x * .8, y * .8, 8.) - .5) * 1.1      # ปลายเกาะมน น้ำสองสายบรรจบกันเป็นวังน้ำ
    lens = (np.abs(d) < 13.5) & (t > np.interp(d, *zip(*BN))) & (t < np.interp(d, *zip(*BS)))
    main = np.where(lens, np.minimum(main, isle), main)
    rd = main
    for c in CREEKS:
        rd = np.minimum(rd, Q.poly_d(x, y, *c))
    for c, k in POND:
        rd = np.minimum(rd, np.hypot(x - c[0], y - c[1]) - k + (vn(x * 1.3, y * 1.3, 8.) - .5) * .8)
    n1, n2 = fbm(x * .35, y * .35), fbm(x * 1.1 + 9, y * 1.1)
    w = (n2 - .5) * 2.4
    # ผารอบลุ่มน้ำ ด้านบนสูงเป็นชั้น ด้านข้างเตี้ยกว่า ด้านล่างเป็นป่าราบ
    _, c = rim(x, y)
    m = np.clip(c - .9 + w * .5, 0, 40)
    side = smooth(30, 38, np.abs(d)) * smooth(2, 12, t)
    h = (np.minimum(m * 2.6, 1.5 - .45 * side) + np.clip(m - 2.2, 0, 1) * 1.5 * (1 - side * .7) + np.clip(m - 6, 0, 40) * .22 * (1 - side)) * (.7 + .62 * n1)
    top = lambda q, a, b, g: (np.minimum(q * 2.6, a) + np.clip(q - 1.2, 0, 1) * b + np.clip(q - 3, 0, 9) * g) * (.75 + .5 * n1)
    # สันเขากลางของแต่ละฝั่ง และภูเขาถ้ำในแดนเสือ
    for (a, b), rx, ry, k in (((-1, 27), 12.6, 6.6, .24), ((1, 84.5), 12.4, 6.4, .2), ((LAIR[0] - LAIR[1], sum(LAIR) - 42), 6.6, 4.8, .2)):
        e = 1 - np.hypot((d - a) / rx, (t - b) / ry) + (n1 - .5) * .55 + (n2 - .5) * .1
        h = np.maximum(h, top(np.clip(e * 6.4, 0, 9), 1.45, 1.0, k))
    for p, k in MOUNDS:
        q = np.clip(k + (n2 - .5) * 1.1 - np.hypot(x - p[0], y - p[1]), 0, 2)
        h = np.maximum(h, np.minimum(q * 3, .75) + np.clip(q - .6, 0, 1) * 1.1)
    for L, k in STEPS:
        L = pts(L)
        end = np.minimum(np.hypot(x - L[0][0], y - L[0][1]), np.hypot(x - L[-1][0], y - L[-1][1]))
        q = k + (n2 - .5) * 1.2 + (n1 - .5) * 1.1 - line(x, y, L) - smooth(1.4, 0, end) * .2
        h = np.maximum(h, np.minimum(np.clip(q, 0, 2) * 3.2, 1.05) * (.7 + .6 * n1))
    # ไหล่หินสองข้างประตู
    for (gx, gy), (a, _) in zip(G8, WAY):
        for q in (-3.7, 3.7):
            low = a > 0 and q > 0                              # ไหล่ที่อยู่หน้าประตูฝั่งใต้เตี้ยลง ไม่บังทาง
            e = np.clip(1.7 + w * .35 - np.hypot(x - gx - a * (2.3 if low else 1.8), (y - gy - q) * .92), 0, 3)
            h = np.maximum(h, np.minimum(e * 3.2, .5 if low else .95) + np.clip(e - .7, 0, 1) * (.3 if low else .8))
    # กำแพงผาริมน้ำของสองแดนที่เหวกั้น
    for q in (d - 15.6, -15.6 - d):
        e = np.minimum(np.minimum(main - .2, 2.4 - main) * 1.7, q * .8) + w * .22
        s = np.where(q > -1, np.where((t < riv(d)) == (d > 0), 1, 0), 0)
        h = np.where(s * e > 0, np.maximum(h, np.minimum(np.clip(e, 0, 3) * 3, 1.05) * (.75 + .5 * n1) + np.clip(e - .7, 0, 2) * .5), h)
    for c_, side_ in zip(HILLS, 'yy'):
        e = Q.box(x, y, c_, 2.1, 2.1, c_[0])
        ry = c_[1] + 2.1
        ramp = np.clip(1 - (y - ry + .1) / 2.0, 0, 1) * smooth(.95, .7, np.abs(x - c_[0] + .5)) * (y > ry - .6)
        h = np.maximum(h, np.maximum(smooth(.42, .12, e), ramp))
    # ผาที่ชิดน้ำลาดลงหาน้ำ  ลำธารผ่าผาออกมา
    h = np.where((main < 1.1) & (h > 0), np.minimum(h, np.clip(main - .12 + (n2 - .5) * .4, 0, 2) * 2.6), h)
    h = np.where((rd < main) & (rd < 1.5), h * smooth(.25, 1.5, rd), h)
    bank = smooth(.5, -.02, rd)
    h = np.where(rd < .5, h * (1 - bank) - .16 * bank, h)
    h = np.where(rd < 0, -.16 - np.clip(-rd, 0, 1) * .8, h)
    # เหว: หยุดก่อนถึงแม่น้ำ มีผนังหินคั่น
    gd = np.maximum(np.minimum(Q.poly_d(x, y, *CHASM[0]), Q.poly_d(x, y, *CHASM[1])), 2.1 - main)
    cut = -np.clip(-gd * 5.5, 0, 3.4) - smooth(.12, -.1, gd) * .1
    h = np.where((gd < .7) & (main > .3), h * smooth(0, .7, gd), h)
    h = np.where(gd < .12, cut, h)
    return Q.up(h), Q.up(rd), Q.up(gd)


KINDS = ['tree1', 'tree2', 'tree3', 'treep', 'bush1', 'bamboo', 'rock1', 'rock3']


def moods(d, t):
    """น้ำหนักอารมณ์สีของแต่ละแถบ: ฝั่งใต้อุ่น  ซากเมืองตะไคร่ฟ้า  แดนเสือม่วงเข้ม"""
    r = riv(d)
    so = smooth(-3, 4, t - np.interp(d, *zip(*(WEST + BS + EAST))))
    ti = smooth(17, 24, d + np.clip(t - 32, 0, 9) * .1) * smooth(17, 25, t + np.clip(d - 24, 0, 20) * .15) * smooth(2.5, -1.5, t - r) * smooth(48, 58, d + t)
    ru = smooth(-17, -24, d) * smooth(95, 87, t) * smooth(-2.5, 1.5, t - r) * smooth(65, 55, d + t)
    return so * (1 - ru), ru, ti


def flora(Z, rd, gd, seen):
    r = np.random.RandomState(41)
    g_ = lambda a, x, y: float(a[int(np.clip((x - T.LO) * T.RES, 0, a.shape[0] - 1)), int(np.clip((y - T.LO) * T.RES, 0, a.shape[1] - 1))])
    flat = lambda x, y: abs(Z(x + .25, y) - Z(x - .25, y)) + abs(Z(x, y + .25) - Z(x, y - .25)) < .16
    ent, bake, grid = [], [], {}

    def vis(x, y, z=0.):                                       # จุดที่ผาบังอยู่ไม่วางของ
        u, v = int(OX + (x - y) * 32), int(OY + (x + y) * 16 - z * T.KZ)
        return 0 <= u < W and 0 <= v < H and math.hypot(seen[v, u, 0] - x, seen[v, u, 1] - y) < .4

    def near(x, y, k):
        i, j = int(x // 2), int(y // 2)
        return any(math.hypot(a - x, b - y) < k for q in range(-1, 2) for p in range(-1, 2) for a, b in grid.get((i + q, j + p), ()))

    def add(L, k, x, y, cx=None, cy=None):
        L.append([k, x, y])
        cx, cy = x if cx is None else cx, y if cy is None else cy
        grid.setdefault((int(cx // 2), int(cy // 2)), []).append((cx, cy))

    def mix(d, t):
        so, ru, ti = (float(v) for v in moods(d, t))
        if ti > .5: return [.05, .14, .03, .42, .03, .14, .12, .07]
        if ru > .5: return [.10, .36, .04, .05, .08, .24, .08, .05]
        return [.22, .12, .30, .10, .10, .06, .06, .04] if so > .5 else [.34, .28, .08, .04, .12, .06, .05, .03]
    for (tx, ty), k in RELIC:
        add(bake, f'relic{k}', tx + .5, ty + .5)
    for tx in range(N):
        for ty in range(N):
            x, y = tx + .5, ty + .5
            d, t = x - y, x + y - 42
            if abs(d) > 45 or not -8 < t < 116 or rim(x, y)[0] > -.4 or g_(rd, x, y) < .6 or g_(gd, x, y) < .8 or not flat(x, y) or abs(Z(x, y)) > .25 or near(x, y, .9) or any(math.hypot(tx - c[0], ty - c[1]) < k for c, k in KEEP):
                continue
            if any(line(x, y, L) < 1.1 for L in WAYS) or pave(x, y) < .8:
                continue
            f = float(vn(x * .33, y * .33, 6.)) * .65 + float(vn(x * .9, y * .9, 2.)) * .35
            if r.rand() > smooth(.33, .54, f) * .95 + .045:
                continue
            add(ent, str(r.choice(KINDS, p=mix(d, t))), tx, ty, x, y)
    for _ in range(60000):
        px, py = r.uniform(-60, W + 60), r.uniform(-30, H + 110)
        z = 0.
        for _ in range(6):                                    # จุดบนจอ -> พื้นจริงที่มองเห็นตรงนั้น
            d, t = (px - OX) / 32, (py - OY + z * T.KZ) / 16 - 42
            z = Z((t + 42 + d) / 2, (t + 42 - d) / 2)
        x, y = (t + 42 + d) / 2, (t + 42 - d) / 2
        o = float(rim(x, y)[0])
        if o < .1 or g_(rd, x, y) < .45 or g_(gd, x, y) < .55 or not flat(x, y) or r.rand() > min(1, .35 + o * .22) or near(x, y, .98 if o > 2 else 1.1):
            continue
        if any(-1 < d - (gx - gy) < 5 and 0 < t - (gx + gy - 42) < 9 for gx, gy in G8[4:]) and o < 4:      # หน้าประตูฝั่งใต้ไม่ให้พุ่มไม้บัง
            continue
        add(bake, str(r.choice(KINDS, p=mix(d, t) if o < 2.5 else [.26, .3, .1, .16, .02, .1, .04, .02])), x, y)
    for _ in range(9000):
        x, y = r.uniform(-6, 100), r.uniform(-6, 100)
        q = g_(rd, x, y)
        if not vis(x, y, T.WL) or any(math.hypot(x - c[0], y - c[1]) < 3 for c in (at(-6.6, 51.6), at(7, 60.4))):
            continue
        if -.35 < q < -.05 and not near(x, y, 1.5):
            add(bake, 'reeds', x, y)
        elif -.95 < q < -.55 and r.rand() < .4 and not near(x, y, 2.2):
            add(bake, 'lotus', x, y)
    for _ in range(2600):                                      # เฟิร์นและกอหญ้าสูง เกาะกลุ่มตามโคนผา ริมน้ำ และแดนป่ามืด
        x, y = r.uniform(-4, 98), r.uniform(-4, 98)
        d, t = x - y, x + y - 42
        if not vis(x, y, Z(x, y)) or g_(rd, x, y) < .35 or g_(gd, x, y) < .3 or not flat(x, y) or abs(Z(x, y)) > .25:
            continue
        rocky = max(abs(Z(x + a, y + b)) for a, b in ((-.8, 0), (.8, 0), (0, -.8), (0, .8))) > .4
        so, ru, ti = (float(v) for v in moods(d, t))
        if r.rand() > (.8 if rocky else .16 + .5 * ti + .25 * ru) * float(smooth(.35, .7, vn(x * .5, y * .5, 21.))) * 1.3 or near(x, y, .75) or any(line(x, y, L) < 1 for L in WAYS) or pave(x, y) < .7 or any(math.hypot(x - .5 - c[0], y - .5 - c[1]) < 2.4 for c, _ in KEEP):
            continue
        add(bake, 'fernD' if ti > .5 else 'fern' if ru > .5 or r.rand() < .5 else 'tuft', x, y)
    return ent, bake


def relic(k):
    """ซากหินเตี้ยของเมืองเก่า: 0 เสาล้ม  1 มุมกำแพง  2 กองแผ่นหิน"""
    s = Scene()
    if k == 0:
        s.cyl((-.42, .1, .15), (.1, -.06, .16), .15, 'stonew', r=.02)
        s.cyl((.2, -.1, .14), (.46, -.02, .14), .145, 'stonew', r=.02)
        s.box((-.3, -.3, .07), (.2, .2, .07), 'stone', rot('z', 14))
        s.ell((-.2, .02, .28), (.16, .1, .05), 'mossr')
    elif k == 1:
        s.box((-.05, -.3, .13), (.42, .13, .13), 'brickw')
        s.box((-.34, .06, .11), (.13, .34, .11), 'brickw')
        s.box((.3, .2, .06), (.14, .1, .06), 'brickw', rot('z', 32))
        s.ell((-.3, -.24, .27), (.2, .16, .05), 'mossr')
    else:
        s.box((0, 0, .05), (.36, .3, .05), 'stone', rot('z', 8))
        s.box((-.06, -.04, .15), (.26, .24, .05), 'stonew', rot('z', -14))
        s.box((.32, .28, .05), (.13, .12, .05), 'stonew', rot('z', 40))
        s.ell((-.12, -.06, .21), (.16, .13, .035), 'mossr')
    return s


def fern(m='frond', n=9, h=.2, seed=3):
    s, r = Scene(), np.random.RandomState(seed)
    for i in range(n):
        a, k = i * 6.283 / n + r.uniform(-.2, .2), r.uniform(.8, 1.15)
        p = [(math.cos(a) * q * k, math.sin(a) * q * k, z * k) for q, z in ((.02, .02), (.12, h), (.25, h * .75))]
        s.cap(p[0], p[1], .022, m, .03)
        s.cap(p[1], p[2], .03, m, .008)
    return s


DECO = {'relic0': lambda: relic(0), 'relic1': lambda: relic(1), 'relic2': lambda: relic(2), 'fern': lambda: fern('frond'), 'fernD': lambda: fern('fernV', 8, .24, 5), 'tuft': lambda: fern('leafY', 11, .26, 8)}


def dress(img, o):
    """ทางดินปากหุบเขา ลานรอบสถานที่ และของจิ๋วบนพื้นหญ้าตามอารมณ์ของแถบ"""
    x, y, z, wat, _, sh = (o[..., i].astype(float) for i in range(6))
    h, w = x.shape
    V, U = np.mgrid[0:h, 0:w]
    lawn = (wat < .5) & (z > -.02) & (z < .13)
    d, t = x - y, x + y - 42
    n = vn(U * .06, V * .11, 3.) - .5
    n2 = vn(U * .23, V * .4, 6.) - .5
    e = np.full(x.shape, 9.)
    for L in WAYS:                                             # ลบ = เนื้อทาง
        q = line(x, y, L)
        fade = np.hypot(x - L[0][0], y - L[0][1])
        e = np.minimum(e, q - .62 + np.clip(2.4 - fade, 0, 3) * .3)
    for c, k in [(s, 1.7) for s in SITES.values()] + [(e_, .95) for b in BIG for e_ in b[2]]:
        e = np.minimum(e, np.hypot(x - c[0] - .5, y - c[1] - .5) - k + (vn(x * .9, y * .9, 8.) - .5) * 1.5)
    e = e + n * .55 + n2 * .22
    k = lawn & (e < 0)
    tt = 3.42 + (vn(U * .16, V * .3, 3.) - .5) * 1.5 + n * .5 + np.where(e > -.07, -.8, 0) - (hsh(U // 3, V // 2, 5) < .035) * 1.1 + (hsh(U // 4, V // 2, 6) < .03) * .8 + np.where(sh < .5, -1.2, 0)
    img[k] = RAMP['dirt'][np.clip(tt, 0, 5).astype(int)][k]
    ring = lawn & (e >= 0) & (e < .16) & (hsh(U // 3, V // 2, 14) < .22)
    img[ring] = RAMP['dirt'][2]
    # แผ่นหินถนนเก่า บางแผ่นหายไป หญ้าขึ้นตามร่อง
    e2 = pave(x, y) + (vn(x * 1.1, y * 1.1, 4.) - .5) * .7
    pi, pj = np.floor(x * 1.9), np.floor(y * 1.9 + (np.floor(x * 1.9) % 2) * .5)
    fx, fy = x * 1.9 - pi, y * 1.9 + (pi % 2) * .5 - pj
    has = lawn & (hsh(pi, pj, 71) < .86 - np.clip(e2 + .45, 0, 2) * .9) & (e2 < .75)
    slab = has & (fx > .1) & (fy > .1)
    st = 3.1 + (hsh(pi, pj, 72) - .5) * 1.7 + (vn(U * .2, V * .35, 8.) - .5) * 1.5 + np.where((fx < .2) | (fy < .2), .8, 0) - np.where((fx > .9) | (fy > .9), .9, 0) + np.where(sh < .5, -1.3, 0)
    moss = vn(x * 3, y * 3, 12.) > .66
    img[slab] = np.where(moss[..., None], RAMP['moss'][np.clip(st - .4, 1, 4).astype(int)], RAMP['stone'][np.clip(st, 0, 5).astype(int)])[slab]
    img[has & ~slab] = T.GRASS[0]
    lawn &= (e > .1) & ~has
    # ดอกไม้เป็นหย่อม กรวด ใบไม้ร่วง
    so, ru, ti = moods(d, t)
    dn = fbm(x * .42 + 60, y * .42, 2)
    cu, cv = (U + (V // 6 % 2) * 4) // 8, V // 6
    a, b = (U + (V // 6 % 2) * 4) % 8 - 2 - np.floor(hsh(cu, cv, 31) * 4), V % 6 - 1 - np.floor(hsh(cu, cv, 32) * 3)
    r1, r2 = hsh(cu, cv, 33), hsh(cu, cv, 34)
    bed = np.clip((dn - .635) * 11, 0, 1) * .5
    on = lawn & (r1 < bed)
    pal = np.where(ti > .5, 0, np.where(ru > .5, 1, np.where(so > .5, 2, 3)))
    C1 = np.array([hx('b98ad8 d8b4ee 8f6ac0'), hx('9fe0d8 e4f6ea 6fbcc8'), hx('ffd45a ffeb9a f79a4a'), hx('ffffff f9b6c4 ffe48a')], np.uint8)
    flower = (np.abs(a) + np.abs(b)) == 1
    core = (a == 0) & (b == 0)
    m = on & flower & (sh > .5)
    img[m] = C1[pal, (r2 * 3).astype(int) % 3][m]
    m = on & core
    img[m] = np.array(hx('f4c84a'), np.uint8)[0]
    m = on & (a == 0) & (b == 2)
    img[m] = T.GRASS[0]
    st = lawn & (r1 > .991) & (np.abs(a) <= 1) & (b >= 0) & (b <= 1)
    img[st] = np.where((b == 0)[..., None], T.ROCK[5], T.ROCK[2])[st]
    return img, k


def ground():
    t0 = time.time()
    lap = lambda k: print(k, round(time.time() - t0, 1), flush=True)
    h, rd, gd = height()
    T.W, T.H, T.OX, T.OY, T.RD = W, 240 + 2 * PAD, OX, OY, rd
    lap('height')
    Z = lambda x, y: float(T.samp(h, x, y))
    o = WD.march(h, gd, W, H + 2 * PAD, float(OX), float(OY + PAD), T.KZ, np.array(T.KEY))
    lap('march')
    img, wm, soil = np.zeros((H, W, 3), np.uint8), np.zeros((H, W), bool), np.zeros((H, W), bool)

    def strip(v):                                              # ลงสีทีละแถบ มีขอบซ้อนให้เงาและหญ้าห้อยต่อกันสนิท
        q = o[v:v + 240 + 2 * PAD]
        i, w = T.paint(q, h)
        i, k = dress(WD.gorge(i, q), q)
        i[:, 0], i[:, -1] = i[:, 1], i[:, -2]                  # ขอบซ้ายขวาของภาพ: ฟองน้ำที่วนมาจากอีกด้าน
        soil[v:v + 240] = k[PAD:PAD + 240]
        img[v:v + 240], wm[v:v + 240] = i[PAD:PAD + 240], w[PAD:PAD + 240]
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(strip, [] if 'GRID' in os.environ else range(0, H, 240)))
    o = o[PAD:-PAD]
    lap('paint')
    ent, bake = flora(Z, rd, gd, o)
    lap('flora')
    bake += save_map(h, rd, gd, o, ent)                        # ต้นไม้ในร่องหลังประตู เดินไปไม่ถึง อบลงพื้นแทน
    if 'GRID' in os.environ:
        return
    V, U = np.mgrid[0:H, 0:W]
    so, ru, ti = moods((U - OX) / 32 + (vn(U * .02, V * .03, 5.) - .5) * 5, (V - OY) / 16 - 42 + (vn(U * .02, V * .03, 9.) - .5) * 6)
    c = img.astype(np.float32)
    g = c.mean(-1, keepdims=True)
    f = lambda k: k[..., None].astype(np.float32)
    A = lambda *v: np.array(v, np.float32)
    c = c * (1 - f(so * ~wm * (1 - soil * .75)) * (1 - A(1.13, 1.0, .84)))
    k = f(ru * .40)
    c = c * (1 - k) + (g * A(.70, 1.0, 1.08) + A(2, 8, 12)) * k
    k = f(ti * .50)
    c = c * (1 - k) + (g * A(.84, .78, 1.06) + A(2, 0, 10)) * k
    base = np.dstack([np.clip(c, 0, 255).astype(np.uint8), np.full((H, W), 255, np.uint8)])
    sp = {a: T.spr(q()) for a, q in {**T.NAT, **DECO}.items()}
    far = {a: T.tint(v[0]) for a, v in sp.items()}
    for a in ('relic0', 'relic1', 'relic2'):                   # หินเก่าหมองกว่าของใหม่
        c = far[a] = sp[a][0].copy()
        c[..., :3] = c[..., :3] * .74 + np.array((58, 82, 78)) * .2
    bake.sort(key=lambda a: a[1] + a[2])
    for a, x, y in bake:
        wet = a in ('reeds', 'lotus')
        px, py = int(round(T.sx(x, y))) - 110, int(round(OY + (x + y) * 16 - (T.WL if wet else Z(x, y)) * T.KZ)) - 176
        over(base, shadow_img(sp[a][1]), px, py)
        over(base, sp[a][0] if wet or a in DECO and 'relic' not in a else far[a], px, py)
        q = sp[a][0][..., 3] > 0
        y0, x0, y1, x1 = max(py, 0), max(px, 0), min(py + 220, H), min(px + 220, W)
        if y1 > y0 and x1 > x0:
            wm[y0:y1, x0:x1] &= ~q[y0 - py:y1 - py, x0 - px:x1 - px]
    lap('bake')
    im = Image.fromarray(base[..., :3])
    if 'PREVIEW' in os.environ:
        im.save(os.environ['PREVIEW'] + '/full.png', compress_level=1)
    mk = np.zeros((H, W, 4), np.uint8)
    mk[wm] = 255
    sheet(Image.fromarray(mk), OUT + '/water')
    pal = im.quantize(256, dither=0).convert('RGB')
    jobs = [(pal.crop((i * CH, j * CH, (i + 1) * CH, (j + 1) * CH)), f'{OUT}/g{i}{j}') for j in range(H // CH) for i in range(W // CH)]
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(lambda a: sheet(*a), jobs))
    n = sum(os.path.getsize(f + '.webp') for _, f in jobs)
    lap('chunks')
    print('ground', n // 1024, 'KB', len(ent), 'ent', len(bake), 'bake')


def save_map(h, rd, gd, o, ent):
    """ช่อง: . เดินได้  w น้ำ  v เหว  h เนิน  r ทางลาด  x ผ่านไม่ได้   ช่องที่ผาบังอยู่ และช่องหลังประตู นับเป็นผ่านไม่ได้"""
    Z = lambda x, y: float(T.samp(h, x, y))
    grid = []
    for ty in range(N):
        row = ''
        for tx in range(N):
            q = [Z(tx + a, ty + b) for a in (.1, .5, .9) for b in (.1, .5, .9)]
            x, y = tx + .5, ty + .5
            ij = int((x - T.LO) * T.RES), int((y - T.LO) * T.RES)
            u, v = int(OX + (x - y) * 32), int(OY + (x + y) * 16 - max(q[4], T.WL) * T.KZ)
            on = 0 <= u < W and 0 <= v < H
            vis = on and math.hypot(o[v, u, 0] - x, o[v, u, 1] - y) < .7
            ramp = any(abs(x - c[0] + .5) < .9 and c[1] + 1.9 < y < c[1] + 4.3 for c in HILLS)
            chasm = sum(a < -.3 for a in q) >= 2 and float(gd[ij]) < .5
            back = any(.9 < (tx - g[0]) * a < 7 and abs(ty - g[1]) < 4 for g, (a, _) in zip(GATES, WAY))
            if not on or float(rim(x, y)[0]) > .3 or back: a = 'x'
            elif chasm: a = 'v'
            elif not vis: a = 'x'
            elif float(rd[ij]) < 0: a = 'w'
            elif max(q) - min(q) > .3: a = 'r' if ramp and .05 < q[4] < 1.05 else '.' if max(q) < .25 else 'x'
            elif .8 < q[4] < 1.2 and any(max(abs(x - c[0]), abs(y - c[1])) < 2.6 for c in HILLS): a = 'h'
            elif q[4] > .3: a = 'x'
            else: a = '.'
            row += a
        grid.append(row)
    ramps = [[round(c[0] - .5, 2), round(c[1] + 2.1, 2)] for c in HILLS]
    shut = {p for p, _ in RELIC}
    grid = [''.join('x' if (x, y) in shut else c for x, c in enumerate(r)) for y, r in enumerate(grid)]
    seen, q = {SITES['market']}, [SITES['market']]
    span = {p for b in BIG for p in b[1]}
    while q:                                                   # ช่องที่เดินไปไม่ถึงเลยนับเป็นผ่านไม่ได้
        x, y = q.pop()
        for p in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if p not in seen and 0 <= p[0] < N and 0 <= p[1] < N and (grid[p[1]][p[0]] in '.hrw' or p in span):
                seen.add(p)
                q.append(p)
    was = grid
    grid = [''.join('x' if c in '.hr' and (x, y) not in seen else c for x, c in enumerate(r)) for y, r in enumerate(grid)]
    lost = [[k, x + .5, y + .5] for k, x, y in ent if grid[y][x] != was[y][x] and not any(math.hypot(x - g[0], y - g[1]) < 4 for g in GATES)]
    ent = [e for e in ent if grid[e[2]][e[1]] == '.']
    isl = [(x, 49) for x in range(40, 48) if grid[49][x] == 'w'] + [(x, 48) for x in range(58, 50, -1) if grid[48][x] == 'w'][::-1]
    d = json.dumps(dict(w=W, h=H, ox=OX, oy=OY, kz=round(T.KZ, 3), ch=CH, n=N, grid=grid, ent=ent, ramps=ramps, gates=GATES, out=WAY, sites=SITES, big=[dict(id=i, tiles=a, ends=b) for i, a, b in BIG], isl=isl, flag=['#' + f for f in FLAG]), separators=(',', ':'))
    open(OUT + '/map.js', 'w').write('(typeof window!=="undefined"?window:globalThis).BASIN=' + d + ';if(typeof module!=="undefined")module.exports=globalThis.BASIN;\n')
    return lost


# ---------- สิ่งของของลุ่มน้ำ
Zr = lambda a: rot('z', a)
FLAG = 'c9283e f07f1e ffd84a 1fae97 4a86dc 9a5fd0 f79ab6 f2efe2'.split()     # แดง ส้ม เหลือง เขียวน้ำทะเล ฟ้า ม่วง ชมพู ขาว
for _i, _c in enumerate(FLAG):                                 # ผ้าธงแต่ละสี: ไล่โทนจากสีเดียว ให้ตรงกับสีใน map.js
    _b = np.array(hx(_c)[0], float)
    RAMP[f'pen{_i}'] = np.array([_b * k + np.array((34, 18, 48)) * (1 - k) if k < 1 else _b + (255 - _b) * (k - 1) for k in (.45, .68, .88, 1., 1.18, 1.42)]).clip(0, 255).astype(np.uint8)
    MAT[f'pen{_i}'] = (f'pen{_i}', t_none, .55, 0)
RAMP['khakir'] = np.array(hx('30242c 4c3a3c 6e574e 927862 b59c7c d6c19c'), np.uint8)
MAT.update({'ragD': ('thatch', MAT['thatchT'][1], -1.3, 0), 'creamA': ('cream', t_none, .5, 0), 'tealA': ('teal', t_none, .6, 0), 'fernV': ('leafb', t_none, -.5, 0), 'mossd': ('moss', t_leaf(8, 1.8), -.8, 0), 'khaki': ('mud', t_leaf(8, .7), .5, 0),
            'beard': ('white', t_leaf(12, .7), .7, 0), 'root': ('khakir', MAT['log'][1], .2, 0), 'sandw': ('stonew', t_brick(.2, .4), -.3, 0), 'bigw': ('stonew', t_brick(.26, .5), -.1, 0)})


def lantern(s, x, y, z, k=1., on=True):
    s.cap((x, y, z + .1 * k), (x, y, z + .26 * k), .012, 'dark')
    s.cyl((x, y, z - .1 * k), (x, y, z + .1 * k), .085 * k, 'lampE' if on else 'woodd')
    for q in (-.11, .11):
        s.cyl((x, y, z + q * k - .015), (x, y, z + q * k + .015), .07 * k, 'woodd')


def gate():
    """ประตูหุบเขา: เสาไม้สลักสองต้น คานมุงแฝก โคมกลางประตู รั้วไม้สั้นสองข้าง  ลอดตามแกน x"""
    s = Scene()
    for q in (-1, 1):
        y = .86 * q
        s.cyl((0, y, 0), (0, y, .16), .24, 'stone', .2, r=.03)
        s.cyl((0, y, .1), (0, y, 1.72), .15, 'log', .13)
        for z, m in ((.36, 'teal'), (1.24, 'gold')):
            s.torus((0, y, z), .145, .035, m)
        s.push((0, y, 0), Zr(38))                             # หน้าสลักผู้เฝ้าทาง หันเข้าหาผู้ดู
        for e in (-1, 1):
            s.ell((.12, .066 * e, .96), (.045, .05, .046), 'cream')
            s.ell((.158, .066 * e, .955), (.02, .024, .026), 'dark')
            s.cap((0, .12 * e, 1.04), (0, .25 * e, 1.16), .042, 'woodl', .02)
        s.cap((.14, 0, .93), (.175, 0, .76), .034, 'woodl', .046)
        s.box((.138, 0, .61), (.03, .078, .026), 'cream', r=.01)
        s.pop()
        for i in range(4):                                    # รั้วสั้น
            h = (.78, .92, .7, .8)[i]
            v = q * (1.1 + i * .16)
            s.cyl((.02 * (i % 2), v, 0), (.02 * (i % 2), v, h), .062, 'log' if i % 2 else 'logd')
            s.cap((.02 * (i % 2), v, h), (.02 * (i % 2), v, h + .12), .06, 'logl', .008)
        s.cap((.05, q * 1.0, .5), (.05, q * 1.64, .5), .028, 'straw')
        s.cap((.05, q * 1.0, .26), (.05, q * 1.64, .26), .028, 'straw')
    s.cap((0, -1.22, 1.62), (0, 1.22, 1.62), .075, 'log')
    s.cap((0, -1.05, 1.42), (0, 1.05, 1.42), .045, 'woodl')
    s.push((0, 0, 1.7), Zr(90))
    s.gable((0, 0, 0), 1.36, .44, .42, 'thatchT', thick=.08, amp=.012, r=.03)
    s.cap((-1.38, 0, .42), (1.38, 0, .42), .055, 'straw')
    s.pop()
    for q in (-1, 1):
        P.finial(s, 0, 1.36 * q, 2.14, axis='y', k=1.15)
    lantern(s, .16, 0, 1.08, 1.45)
    for i in range(9):                                         # ธงสามเหลี่ยมห้อยชายคา
        y = -1.12 + i * .28
        s.conv((.46, y, 1.64), [(1, 0, 0, .012), (-1, 0, 0, .012), (0, 1, -.42, .085), (0, -1, -.42, .085), (0, 0, 1, .02)], .24, ('teal', 'creamA', 'red')[i % 3])
    P.pot(s, .34, .92, 0, .11, 'clay')
    s.ell((.34, .92, .3), (.13, .13, .1), 'leafB', amp=.03, freq=9)
    s.ell((.38, .95, .38), .045, 'pink')
    s.ell((.3, .86, .38), .04, 'gold')
    s.ell((.05, -1.42, .04), (.2, .16, .07), 'mossr')
    return s


def gate0():
    """ปากหุบเขาที่ยังไม่มีใครอยู่: รั้วหักล้ม ตอเสา กับป้ายเปล่า"""
    s = Scene()
    s.cyl((0, -.86, 0), (.03, -.86, .5), .15, 'logd', .14)
    s.cyl((.03, -.86, .5), (.03, -.86, .52), .12, 'logl')
    s.cyl((0, .86, 0), (-.02, .9, .3), .15, 'logd', .13)
    s.cap((.22, .3, .1), (.62, 1.12, .12), .12, 'logd', .1)      # เสาที่ล้ม
    s.cyl((.215, .29, .1), (.2, .26, .1), .11, 'logl', r=.005)
    for i, (y, h, a) in enumerate(((-1.1, .62, 5), (-1.3, .8, -9), (-1.5, .44, 14), (1.14, .7, -12), (1.34, .34, 6), (1.52, .66, 18))):
        s.push((0, y, 0), rot('x', a))
        s.cyl((0, 0, 0), (0, 0, h), .058, 'logd' if i % 2 else 'log')
        s.cap((0, 0, h), (0, 0, h + .1), .055, 'logl', .008)
        s.pop()
    s.cap((.05, -1.02, .36), (.12, -1.56, .3), .024, 'straw')
    s.cap((.05, 1.06, .4), (.3, 1.4, .02), .024, 'straw')
    s.box((.42, -1.1, .04), (.05, .34, .035), 'woodd', Zr(38))
    s.cyl((.1, -.12, 0), (.1, -.12, 1.0), .05, 'log')            # ป้ายเปล่า
    s.push((.1, -.12, .78), Zr(45))
    s.box((.055, 0, 0), (.028, .34, .17), 'woodl', rot('x', -4), r=.02)
    s.box((.088, 0, .1), (.008, .3, .012), 'wood', rot('x', -4), r=.002)
    s.box((.088, 0, -.1), (.008, .3, .012), 'wood', rot('x', -4), r=.002)
    s.pop()
    for x, y, r in ((-.02, -.8, .16), (.1, .82, .18), (.12, -.1, .12), (.35, 1.45, .13)):
        s.ell((x, y, .05), (r, r * .8, .07), 'mossr', amp=.02, freq=9)
    for x, y in ((.3, -.62), (.2, .5), (-.1, 1.7)):
        for i in range(5):
            a = i * 1.257
            s.cap((x, y, 0), (x + math.cos(a) * .11, y + math.sin(a) * .11, .22), .02, 'frond', .006)
    return s


def stall(s, x, y, a, m, goods, on=True):
    """แผงขายของ: โต๊ะไม้ ผ้าใบลายริ้ว"""
    s.push((x, y, 0), Zr(a))
    for q in (-.46, .46):
        s.cyl((-.24, q, 0), (-.24, q, 1.0), .035, 'bamb')
        s.cyl((.3, q, 0), (.3, q, .78), .035, 'bamb')
    s.box((.1, 0, .2), (.2, .44, .2), 'plankv')
    s.box((.1, 0, .41), (.24, .48, .025), 'deck')
    for i in range(7):                                         # ผ้าใบเอียงลงหน้าแผง
        s.box((.07, -.48 + i * .16, .93), (.4, .08, .02), m if i % 2 == 0 else 'creamA', rot('y', 21), r=.006)
        s.ell((.44, -.48 + i * .16, .77), (.02, .078, .06), m if i % 2 == 0 else 'creamA')
    for i, g in enumerate(goods):
        y_ = -.32 + i * .32
        s.cyl((.12, y_, .43), (.12, y_, .52), .11, 'weave', .14)
        for k in range(5):
            b = k * 1.257
            s.ell((.12 + math.cos(b) * .065, y_ + math.sin(b) * .065, .55), .05, g)
        s.ell((.12, y_, .6), .055, g)
    s.pop()


def market1():
    """ตลาดเกาะกลาง ซ่อมแล้ว: ศาลากลางมุงแฝก แผงผ้าใบครีมกับเขียวน้ำทะเล โคมแขวน ตะกร้า เรือขายของ"""
    s = Scene()
    s.box((0, 0, .06), (1.42, 1.42, .07), 'stonew', r=.03)
    s.box((0, 0, .16), (1.34, 1.34, .05), 'deck', r=.02)
    s.push((-.38, -.38, .2))
    for x in (-.72, .72):
        for y in (-.72, .72):
            s.cyl((x, y, 0), (x, y, 1.36), .065, 'log')
            s.torus((x, y, 1.1), .068, .024, 'teal')
    for q in (-.72, .72):
        s.cap((-.8, q, 1.3), (.8, q, 1.3), .045, 'woodl')
        s.cap((q, -.8, 1.3), (q, .8, 1.3), .045, 'woodl')
    s.hip((0, 0, 1.34), 1.06, 1.06, .62, .3, 'thatchT', thick=.08, amp=.015, r=.03)
    s.hip((0, 0, 1.86), .56, .56, .44, .1, 'thatchT', thick=.06, amp=.012, r=.03)
    s.cap((0, 0, 2.26), (0, 0, 2.46), .045, 'gold', .012)
    s.box((-.1, -.1, .22), (.42, .42, .22), 'plankv')
    s.box((-.1, -.1, .46), (.47, .47, .03), 'deck')
    for x, y, m in ((-.25, .15, 'gold'), (.12, .12, 'red'), (.15, -.25, 'leafY')):
        s.cyl((x, y, .48), (x, y, .57), .1, 'weave', .13)
        s.ell((x, y, .61), (.1, .1, .06), m, amp=.02, freq=12)
    lantern(s, .74, .74, .98, 1.1)
    s.pop()
    stall(s, .98, -.62, 0, 'tealA', ('red', 'gold', 'leafY'))
    stall(s, -.62, .98, 90, 'tealA', ('marig', 'leafB', 'pink'))
    for x, y in ((1.3, 1.3), (1.3, -1.3), (-1.3, 1.3)):         # เสาโคมสามมุม
        s.cyl((x, y, .1), (x, y, 1.42), .04, 'logd')
        s.cap((x, y, 1.38), (x - .16 * (x > 0) + .16 * (x < 0), y - .16 * (y > 0) + .16 * (y < 0), 1.4), .022, 'logd')
        lantern(s, x - .16 * (x > 0) + .16 * (x < 0), y - .16 * (y > 0) + .16 * (y < 0), 1.16, 1.)
    for a, b in (((1.3, -1.3), (1.3, 1.3)), ((-1.3, 1.3), (1.3, 1.3))):
        for i in range(8):
            t0, t1 = i / 8, (i + 1) / 8
            p = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 1.44 - .5 * t * (1 - t)) for t in (t0, t1)]
            s.cap(p[0], p[1], .011, 'cream')
            if i % 2:
                x, y, z = p[0]
                n = (1, 0) if a[0] == b[0] else (0, 1)
                s.conv((x, y, z - .02), [(n[0], n[1], 0, .01), (-n[0], -n[1], 0, .01), (n[1], n[0], -.45, .06), (-n[1], -n[0], -.45, .06), (0, 0, 1, .01)], .18, ('red', 'gold', 'teal', 'pink')[i // 2])
    for x, y, r, g in ((1.08, .5, .15, 'gold'), (.62, 1.14, .16, 'red'), (1.12, .82, .12, 'leafY'), (.92, .92, .1, 'lettuce')):
        s.cyl((x, y, .2), (x, y, .2 + r * .9), r * .8, 'weave', r)
        for k in range(6):
            s.ell((x + math.cos(k * 1.047) * r * .5, y + math.sin(k * 1.047) * r * .5, .22 + r), r * .36, g)
        s.ell((x, y, .25 + r), r * .4, g)
    return s


def market0():
    """ตลาดน้ำเก่าที่ถูกทิ้ง: หลังคาโหว่ เสาเอียง พื้นกระดานหาย ผ้าใบขาด เถาวัลย์ขึ้น"""
    s = Scene()
    s.box((0, 0, .06), (1.42, 1.42, .07), 'stonew', r=.03)
    for i in range(12):
        if i in (3, 8):
            continue
        x = -1.24 + i * .226
        L = 1.32 - (.5 if i in (6, 11) else 0)
        s.box((x, -(1.32 - L), .15), (.1, L, .035), 'woodd' if i % 3 else 'wood', Zr((i * 37 % 5 - 2) * .7), r=.015)
    s.push((-.38, -.38, .18))
    for x, y, h, a, b in ((-.72, -.72, 1.36, 0, 0), (-.72, .72, 1.3, -4, 3), (.72, -.72, 1.32, 3, 4), (.72, .72, .78, 9, -7)):
        s.push((x, y, 0), rot('x', a) @ rot('y', b))
        s.cyl((0, 0, 0), (0, 0, h), .065, 'logd')
        s.pop()
    s.push((-.12, -.12, 1.2), rot('x', -7) @ rot('y', 9))
    s.hip((0, 0, -.05), .9, .9, .54, .02, 'dark', thick=.05)
    sl = math.degrees(math.atan(.62))                          # แฝกเรียงเป็นตับ หลุดหายเป็นช่องจนเห็นโครงไม้
    for side in range(4):
        s.push((0, 0, 0), Zr(90 * side))
        for i in range(11):
            y = -.95 + i * .19
            lo, hi = 1.02, abs(y) * .97
            miss = {(0, 6): (.62, .3), (0, 7): (.55, .5), (0, 8): (.8, .8), (1, 3): (.7, .2), (1, 4): (.5, .3), (1, 9): (.98, .98)}.get((side, i))
            for a, b in (((lo, hi),) if not miss else ((lo - .04 * (i % 2), miss[0]), (miss[1], hi))):
                if a - b > .06:
                    m = (a + b) / 2
                    s.box((m, y, .62 * (1 - m)), ((a - b) / 2 * 1.18, .1, .045), 'ragD', rot('y', sl), r=.02, amp=.012, freq=9)
        for y in (-.4, .05, .5):
            s.cap((.98, y, .01), (abs(y) + .04, y, .58 * (1 - abs(y))), .024, 'log')
        s.pop()
    s.ell((-.3, .52, .34), (.24, .2, .06), 'mossd', rot('x', -30))
    s.ell((.55, -.42, .3), (.2, .2, .06), 'mossd', rot('y', 30))
    s.pop()
    s.box((.1, .2, .1), (.3, .2, .12), 'plankv', rot('y', 14) @ Zr(20))
    s.pop()
    for q in (-.46, .46):                                      # แผงที่เหลือแต่โครงกับผ้าขาด
        s.cyl((.74, -.62 + q, .1), (.74, -.62 + q, 1.05 - (q > 0) * .3), .034, 'bamb')
        s.cyl((1.28, -.62 + q, .1), (1.28, -.62 + q, .8 - (q > 0) * .35), .034, 'bamb')
    s.box((1.08, -.62, .3), (.2, .44, .14), 'planky', rot('x', 5))
    for i in (0, 1, 2, 4):
        s.box((1.04 + (i == 4) * .06, -1.1 + i * .16, .96 - i * .035), (.38 - .1 * (i == 2) - .16 * (i == 4), .076, .018), 'teal' if i % 2 == 0 else 'cloth', rot('y', 21 + i * 2), r=.005)
    s.push((-.55, 1.0, .2), Zr(82) @ rot('x', 9))               # เรือคว่ำบนลาน
    s.ell((0, 0, .1), (.62, .24, .2), 'logd')
    s.cap((-.5, 0, .1), (-.72, 0, -.02), .06, 'log', .03)
    s.cap((-.45, 0, .29), (.45, 0, .29), .03, 'log')
    s.pop()
    for x, y, a in ((.7, .9, 30), (1.0, .55, -50), (.3, 1.2, 70)):
        s.box((x, y, .22), (.26, .05, .025), 'woodd', Zr(a), r=.01)
    s.cyl((1.0, 1.05, .16), (1.0, 1.05, .34), .13, 'weave', .16)
    s.ell((1.0, 1.05, .33), (.12, .12, .04), 'dark')
    s.cyl((1.3, 1.3, .1), (1.34, 1.26, .9), .04, 'logd')
    lantern(s, 1.24, 1.2, .3, 1., False)
    for p in (((.36, .36, .95), (.4, .42, .2)), ((-1.1, .34, 1.3), (-1.06, .46, .25)), ((.34, -1.1, 1.3), (.46, -1.06, .3)), ((.2, .5, 1.3), (.26, .58, .5))):
        s.cap(*p, .03, 'leafA')
        s.ell(p[1], (.07, .07, .06), 'leafA', amp=.02, freq=9)
        s.ell(tuple((a + b) / 2 for a, b in zip(*p)), (.07, .06, .06), 'leafB', amp=.02, freq=9)
    for x, y, r in ((1.2, 1.15, .22), (-1.2, 1.25, .26), (1.3, -1.25, .2), (.1, 1.36, .18), (1.36, .2, .18)):
        s.ell((x, y, .13), (r, r * .85, .08), 'mossr', amp=.03, freq=8)
    return s


def big():
    """สะพานใหญ่หนึ่งช่อง ทอดตามแกน y: พื้นไม้หนา ขอบหินมีเสาโคมเตี้ย คานโครงถักใต้พื้น  ต่อกันสนิททุกช่อง"""
    s = Scene()
    for i in range(6):
        s.box((.01 * (i % 2), -.4167 + i / 6, .08), (.6, .079, .045), ('woodl', 'wood', 'woodl', 'wood', 'wood', 'woodl')[i], r=.012)
    for x in (-.66, .66):
        for y in (-.25, .25):                                 # ขอบหิน
            s.box((x, y, .14), (.1, .243, .13), 'stonew' if y > 0 else 'stone', r=.022)
        s.box((x, 0, .2), (.135, .135, .34), 'stonew', r=.03)
        s.box((x, 0, .42), (.115, .115, .025), 'teal', r=.008)
        s.box((x, 0, .56), (.16, .16, .04), 'stone', r=.02)
        s.cap((x, -.5, .4), (x, .5, .4), .038, 'log')
        s.box((x * .82, 0, -.08), (.07, .5, .08), 'log', r=0)
        s.cap((x * .82, -.5, -.62), (x * .82, 0, -.12), .055, 'logd')
        s.cap((x * .82, .5, -.62), (x * .82, 0, -.12), .055, 'logd')
        s.cap((x * .82, -.5, -.66), (x * .82, .5, -.66), .06, 'log')
        s.cap((x * .82, 0, -.62), (x * .82, 0, -.05), .045, 'wood')
    s.cap((-.54, .0, -.66), (.54, .0, -.66), .04, 'logd')
    return s


def scaf():
    """ช่องเดียวกันตอนยังไม่สร้าง: เสาไม้ไผ่สองต้นกับเส้นเชือก มองทะลุได้"""
    s = Scene()
    for x in (-.56, .56):
        s.cyl((x, 0, -.5), (x, 0, .62), .03, 'bamb')
        s.cap((x, -.5, .46), (x, 0, .54), .016, 'straw')
        s.cap((x, 0, .54), (x, .5, .46), .016, 'straw')
        s.cap((x, -.5, .06), (x, .5, .06), .016, 'straw')
        s.torus((x, 0, .54), .035, .014, 'red')
    s.cap((-.56, 0, -.02), (.56, 0, -.02), .024, 'bamb')
    s.cap((-.56, 0, -.42), (.56, 0, .02), .014, 'straw')
    return s


def post():
    """หัวสะพานหิน: เสาหินคู่มีโคม กับธรณีหิน  สะพานทอดตามแกน y"""
    s = Scene()
    s.box((0, 0, .035), (.62, .46, .045), 'stone', r=.02)
    for i in range(3):
        s.box((-.4 + i * .4, .0, .075), (.185, .4, .02), 'stonew', r=.012)
    for x in (-.74, .74):
        s.box((x, 0, .14), (.24, .3, .15), 'bigbrick', r=.02)
        s.box((x, 0, .56), (.17, .17, .32), 'stonew', r=.02)
        s.box((x, 0, .74), (.18, .18, .03), 'teal', r=.008)
        s.box((x, 0, .9), (.23, .23, .045), 'stone', r=.02)
        for a in (-1, 1):
            for b in (-1, 1):
                s.cyl((x + a * .12, b * .12, .93), (x + a * .12, b * .12, 1.2), .022, 'stone')
        s.box((x, 0, 1.07), (.1, .1, .11), 'lampE')
        s.hip((x, 0, 1.21), .27, .27, .2, .03, 'stone', thick=.035)
        s.ell((x, 0, 1.44), .045, 'gold')
        s.ell((x * 1.12, .24, .29), (.13, .1, .04), 'mossr')
    return s


def temple():
    """ซากเทวสถานริมน้ำของเผ่าเก่า: ฐานหินสามชั้น ปรางค์ครึ่งองค์ รากไทรโอบ พญานาคเฝ้าบันได"""
    s = Scene()
    for i, (r, z) in enumerate(((1.46, .1), (1.22, .28), (.98, .46))):
        s.box((0, 0, z), (r, r, .1), 'bigbrick' if i % 2 else 'bigw', r=.02)
    s.box((1.1, 0, .24), (.42, .32, .12), 'stonew', r=.02)       # บันไดหน้า (+x)
    s.box((1.3, 0, .12), (.36, .32, .1), 'stonew', r=.02)
    s.box((.98, 0, .4), (.24, .32, .1), 'stonew', r=.02)
    s.box((-.08, -.08, 1.02), (.62, .62, .48), 'sandw', r=.02)
    for x, y in ((.5, .5), (.5, -.66), (-.66, .5)):
        s.box((x, y, 1.0), (.1, .1, .48), 'stonew', r=.02)
    s.box((-.08, -.08, 1.54), (.74, .74, .06), 'stone', r=.02)
    s.box((-.1, -.1, 1.74), (.56, .56, .16), 'bigbrick', r=.02)
    s.box((-.16, -.16, 2.0), (.44, .44, .13), 'sandw', r=.02)
    s.box((-.2, -.22, 2.22), (.32, .3, .12), 'bigbrick', rot('x', 3), r=.02)
    s.box((-.34, -.3, 2.42), (.16, .2, .12), 'sandw', Zr(8), r=.02)      # ยอดหักไปครึ่งหนึ่ง
    s.box((.55, 0, .98), (.06, .3, .46), 'stonew', r=.02)        # ซุ้มประตู มีแสงเขียวลอดออกมา
    s.box((.6, 0, .9), (.03, .19, .34), 'dark')
    s.box((.63, 0, .72), (.012, .1, .1), 'glowE')
    s.conv((.58, 0, 1.4), [(1, 0, 0, .07), (-1, 0, 0, .07), (0, 1, .9, .3), (0, -1, .9, .3), (0, 0, -1, .04)], .5, 'stonew')
    s.ell((.65, 0, 1.52), (.03, .07, .07), 'glowE')
    s.box((-.08, .56, .92), (.17, .03, .3), 'dark')
    for q in (-1, 1):                                          # พญานาคสองข้างบันได
        y = .5 * q
        s.cap((.5, y, .62), (1.3, y, .3), .085, 'stonew', .08)
        s.cap((1.3, y, .3), (1.5, y, .52), .08, 'stonew', .075)
        s.cap((1.5, y, .52), (1.52, y, .72), .075, 'stonew', .085)
        s.ell((1.55, y, .8), (.13, .09, .1), 'stonew')
        for a in (-.1, 0, .1):
            s.cap((1.47, y + a * .6, .86), (1.42, y + a * 1.5, 1.04 - abs(a)), .045, 'stone', .012)
        s.ell((1.64, y + .05, .84), .022, 'glowE')
        s.ell((1.64, y - .05, .84), .022, 'glowE')
    for x, y, h in ((-.2, 1.22, .55), (.55, 1.24, 1.0), (1.2, -1.2, .8), (.3, -1.24, .4)):      # เสารอบลาน หักบ้าง
        s.cyl((x, y, .2), (x, y, .2 + h), .12, 'stonew', .11, amp=.01, freq=7)
        s.box((x, y, .2), (.17, .17, .06), 'stone', r=.02)
    s.cyl((.8, 1.36, .14), (1.32, 1.02, .16), .12, 'stonew')
    s.box((1.42, .86, .1), (.14, .12, .1), 'stone', Zr(24))
    tr = [[(-.36, .06, 2.5), (-.3, .26, 2.12), (-.14, .5, 1.66), (-.08, .72, 1.5), (-.1, .66, 1.02), (0, .72, .6), (.14, .98, .36)],
          [(-.42, .1, 2.45), (-.42, .3, 2.05), (-.38, .52, 1.64), (-.42, .72, 1.5), (-.36, .66, .95), (-.46, .74, .58), (-.5, 1.0, .36)],
          [(-.3, .0, 2.5), (-.08, .14, 2.02), (.16, .42, 1.66), (.26, .7, 1.52), (.2, .66, 1.1), (.34, .74, .6), (.5, .94, .36)],
          [(-.3, -.05, 2.5), (.02, -.2, 2.1), (.36, -.3, 1.7), (.66, -.42, 1.52), (.6, -.44, 1.0), (.68, -.5, .6)],
          [(-.08, .69, 1.35), (.08, .67, 1.05), (.2, .67, .8)], [(-.1, .67, 1.1), (-.26, .67, .85), (-.36, .67, .7)]]
    for j, L in enumerate(tr):                                 # รากไทรไหลลงมาโอบผนัง
        w = (.105, .085, .085, .075, .045, .045)[j]
        for i, (a, b) in enumerate(zip(L, L[1:])):
            s.cap(a, b, w * (1 - i * .09), 'root', w * (1 - (i + 1) * .09))
    s.cap((-.36, .02, 2.36), (-.36, .02, 2.75), .15, 'root', .12)
    for p in ((-.75, .2, 2.95), (.02, .12, 2.95), (-.4, -.35, 3.0)):
        s.cap((-.36, .02, 2.7), p, .08, 'root', .05)
    s.group(.08)
    for x, y, z, r in ((-.42, -.05, 3.12, .5), (.08, .12, 3.0, .38), (-.82, .3, 2.95, .4), (-.45, -.5, 3.02, .4), (-.36, .1, 3.45, .36), (-.4, .5, 2.98, .34), (.05, -.35, 3.1, .34)):
        s.ell((x, y, z), (r, r, r * .7), 'leafB', amp=.05, freq=7)
    s.end()
    for x, y, z, r in ((.3, -.35, 1.62, .24), (-.45, .5, 1.62, .2), (.95, .85, .4, .3), (.7, -.8, .58, .24), (-.8, .9, .58, .28), (1.2, .75, .22, .2), (.1, 1.36, .22, .22), (1.35, -.7, .21, .2), (-1.2, 1.3, .21, .24)):
        s.ell((x, y, z), (r, r * .85, .06), 'mossr', amp=.03, freq=8)
    for x, y, z0, z1 in ((.45, -.3, 1.5, .8), (.56, .42, 1.5, .95), (-.3, .56, 1.5, .85)):
        s.cap((x + .1, y + .02, z0), (x + .13, y + .04, z1), .026, 'leafA', .012)
    return s


def beacon(on=False):
    """หอไฟหิน: ฐานหินสอบ ชานไม้ กระถางไฟบนยอด"""
    s = Scene()
    s.box((0, 0, .09), (.7, .7, .1), 'bigbrick', r=.02)
    for i, (r, z, h) in enumerate(((.52, .52, .34), (.46, 1.16, .32), (.4, 1.72, .26))):
        s.box((0, 0, z), (r, r, h), 'brickw' if i % 2 else 'sandw', r=.02)
        s.box((0, 0, z + h), (r + .03, r + .03, .03), 'stone', r=.01)
    s.box((.52, 0, .5), (.03, .17, .28), 'dark')
    s.box((.55, 0, .82), (.04, .25, .05), 'woodl')
    for x, y in ((.47, 0), (0, .47)):
        s.box((x, y, 1.2), (.09 if y else .02, .02 if y else .09, .14), 'lampE' if on else 'dark')
    s.box((0, 0, 2.05), (.62, .62, .045), 'planky', r=.01)
    for x in (-.56, .56):
        for y in (-.56, .56):
            s.cyl((x, y, 2.05), (x, y, 2.4), .035, 'log')
            s.cap((x * .72, y * .72, 1.72), (x * .98, y * .98, 2.02), .035, 'log')
    for q in (-.56, .56):
        s.cap((-.56, q, 2.36), (.56, q, 2.36), .024, 'woodl')
        s.cap((q, -.56, 2.36), (q, .56, 2.36), .024, 'woodl')
    s.cyl((0, 0, 2.08), (0, 0, 2.3), .16, 'stone', .2)
    s.cyl((0, 0, 2.3), (0, 0, 2.48), .24, 'metal', .36)
    if on:
        for i in range(6):
            a = i * 1.047
            s.cap((math.cos(a) * .18, math.sin(a) * .18, 2.46), (math.cos(a) * .1, math.sin(a) * .1, 2.74 + .1 * (i % 3)), .11, 'fireE', .02)
        s.cap((0, 0, 2.48), (.03, -.03, 3.08), .19, 'fireE', .02)
        s.box((.555, .3, 1.55), (.012, .11, .3), 'teal')
        s.box((.3, .555, 1.55), (.11, .012, .3), 'teal')
        s.ell((.57, .3, 1.62), (.01, .06, .07), 'gold')
        s.ell((.3, .57, 1.62), (.06, .01, .07), 'gold')
    else:
        for a in (.3, 1.4, 2.6):
            s.cap((math.cos(a) * -.22, math.sin(a) * -.22, 2.5), (math.cos(a) * .22, math.sin(a) * .22, 2.56), .045, 'logd')
        s.ell((.2, -.3, .2), (.3, .24, .06), 'mossr', amp=.03, freq=8)
        s.cap((.44, .4, 1.9), (.55, .5, .5), .03, 'leafA', .02)
        s.cap((.46, -.3, 1.4), (.56, -.36, .4), .03, 'leafB', .02)
        for z in (1.5, 1.1, .7):
            s.ell((.52, .46, z), (.08, .08, .07), 'leafA', amp=.02, freq=9)
    s.ell((.62, .5, .06), (.22, .18, .07), 'mossr', amp=.02, freq=9)
    return s


def flag(i):
    s = Scene()
    s.cyl((0, 0, 0), (0, 0, .05), .1, 'stonew', .07)
    s.cyl((0, 0, 0), (0, 0, .82), .028, 'logl')
    s.ell((0, 0, .85), .042, 'gold')
    s.push((0, 0, .64), Zr(-45))                               # ผ้าสามเหลี่ยมหันหน้าเข้าหาผู้ดู
    s.conv((0, 0, 0), [(0, 1, 0, .014), (0, -1, 0, .014), (-1, 0, 0, 0), (.42, 0, 1, .16), (.42, 0, -1, .16)], .45, f'pen{i}', r=.006)
    s.pop()
    return s


def hut():
    """กระท่อมแฝกหลังเล็กหลังประตู สองหลังเป็นหมู่บ้าน"""
    s = Scene()
    for x in (-.5, .5):
        for y in (-.42, .42):
            s.cyl((x, y, 0), (x, y, .26), .06, 'logd')
    s.box((0, 0, .27), (.66, .56, .04), 'deck', r=.01)
    s.box((-.04, 0, .62), (.5, .42, .34), 'bambw', r=.02)
    for x in (-.54, .46):
        for y in (-.42, .42):
            s.cyl((x, y, .28), (x, y, .98), .045, 'log')
    s.box((.47, -.08, .56), (.02, .14, .26), 'dark')
    s.box((.485, -.08, .84), (.02, .18, .03), 'woodl')
    s.box((-.06, .425, .68), (.15, .015, .11), 'lampE')
    s.box((-.06, .44, .68), (.015, .015, .12), 'woodl')
    s.box((-.06, .44, .56), (.18, .02, .02), 'woodl')
    s.hip((-.04, 0, .94), .82, .74, .66, .3, 'thatchT', thick=.09, amp=.015, r=.03)
    s.cap((-.36, 0, 1.6), (.28, 0, 1.6), .055, 'straw')
    for q in (-1, 1):
        P.finial(s, -.04 + .33 * q, 0, 1.6, axis='x', k=.9)
    s.box((.76, -.08, .14), (.14, .18, .035), 'woodl', r=.01)
    s.box((.68, -.08, .22), (.08, .18, .03), 'woodl', r=.01)
    P.pot(s, .62, .3, .3, .09, 'clay')
    lantern(s, .6, -.36, .74, .8)
    return s


def cartw():
    """สะพานไม้ของถนนหิน หนึ่งช่องตามแกน y: คานคู่ พื้นหนา ขอบหินสองข้าง ตอม่อหิน"""
    s = Scene()
    for x in (-.4, .4):
        s.cap((x, -.52, .03), (x, .52, .03), .065, 'logd')
        s.box((x, 0, -.24), (.1, .15, .24), 'stone', r=.03)
        for i in range(3):
            s.box((x * 1.12, -.345 + i * .345, .17), (.062, .162, .075), 'stonew' if i % 2 else 'stone', r=.02)
    for i in range(6):
        s.box((0, -.43 + i * .172, .12), (.38, .078, .034), 'woodl' if i % 2 else 'wood', r=.01)
    for x in (-.15, .15):                                      # รอยล้อ
        s.box((x, 0, .1535), (.03, .5, .003), 'wood', r=.001)
    return s


def cart():
    """ถนนหินสิบหกแบบ ต่อกันตามบิตเพื่อนบ้านเหมือนทางดิน (1=+x 2=+y 4=-x 8=-y): หินแม่น้ำเรียงชิด ขอบตะไคร่ รอยล้อคู่"""
    V, U = np.mgrid[0:32, 0:64]
    a, b = (U + .5 - 32) / 32, (V + .5) / 16
    x, y = (a + b) / 2, (b - a) / 2
    r = np.random.RandomState(6)
    k = 4                                                      # จุดหินวนซ้ำทุกช่อง หินจึงต่อข้ามช่องได้
    P0 = [((i + .5 + (j % 2) * .5 + r.uniform(-.2, .2)) / k % 1, (j + .5 + r.uniform(-.2, .2)) / k, q) for q, (i, j) in enumerate((i, j) for i in range(k) for j in range(k))]
    C = np.array([(px + dx, py + dy, q) for px, py, q in P0 for dx in (-1, 0, 1) for dy in (-1, 0, 1)])
    D = np.hypot(x[..., None] - C[:, 0], y[..., None] - C[:, 1])
    o = np.argsort(D, -1)
    d1, d2 = np.take_along_axis(D, o[..., :1], -1)[..., 0], np.take_along_axis(D, o[..., 1:2], -1)[..., 0]
    c = C[o[..., 0]]
    who, px, py = c[..., 2], x - c[..., 0], y - c[..., 1]
    gap = d2 - d1
    out = []
    for m in range(16):
        cx, cy = x - .5, y - .5
        d = np.hypot(cx, cy) - .33
        rut = np.zeros(x.shape, bool)
        for bit, (dx, dy) in ((1, (1, 0)), (2, (0, 1)), (4, (-1, 0)), (8, (0, -1))):
            if m & bit:
                t = np.clip(cx * dx + cy * dy, 0, .6)
                d = np.minimum(d, np.hypot(cx - dx * t, cy - dy * t) - .3)
                q = np.abs(cx * dy + cy * dx)
                rut |= (cx * dx + cy * dy > -.12) & (np.abs(q - .135) < .042)
        ins = (x >= 0) & (y >= 0) & (x < 1) & (y < 1)
        n = vn(U * .23, V * .4, 3.) - .5
        d = d + n * .06
        t = 3.15 + (hsh(who, 4) - .5) * 1.5 - (px * .4 + py * -.1) * 3.4 + (vn(U * .5, V * .8, 5.) - .5) * .9 + .35 - rut * .5
        im = np.zeros((32, 64, 4), np.uint8)
        warm = hsh(who, 9) > .62
        col = np.where(warm[..., None], RAMP['stonew'][np.clip(t, 1, 4).astype(int)], RAMP['stone'][np.clip(t, 1, 5).astype(int)])
        col = np.where((gap < .034)[..., None], np.where((hsh(U // 2, V, 3) < .45)[..., None], RAMP['moss'][1], RAMP['stone'][0]), col)
        col = np.where(rut[..., None], col * .68 + RAMP['dirt'][2] * .32, col).astype(np.uint8)
        edge = d > -.075
        mo = 2.5 + (vn(U * .5, V * .9, 7.) - .5) * 2.6
        col = np.where((edge & (hsh(who, 2) + n < .72))[..., None], RAMP['moss'][np.clip(mo, 1, 4).astype(int)], col)
        q = ins & (d < 0)
        lip = q & ~np.roll(q, -1, 0) & (d > -.07)
        col = np.where(lip[..., None], RAMP['moss'][0], col)
        im[q, :3] = col[q]
        im[q, 3] = 255
        out.append(im)
    return out


def keeper(f):
    """ผู้เฒ่าเฝ้าประตู: งอบ หนวดเคราขาว ไม้เท้า ผ้าทอสีน้ำตาล"""
    b = (0, .008, .016, .008)[f]
    s, st = C.human('spear', 0, dict(bob=b, al=10, ar=46, sr=-.5, lean=0, blink=f == 3))
    sub = {'blue': 'khaki', 'cream': 'straw', 'red': 'woodl', 'hairT': 'beard', 'gold': 'woodd'}
    for r, m in zip(s.rows, s.mats):                           # งอบยกขึ้นให้เห็นหน้า
        if m == 'weave':
            r[4] *= .88
            r[25] += .075
        elif m == 'red':
            r[25] += .07
    s.mats = [sub.get(m, m) for m in s.mats]
    s.push((0, 0, b))
    s.group(.03)
    s.ell((.2, 0, .555), (.09, .17, .07), 'beard')
    s.cap((.2, 0, .54), (.215, 0, .33 - .004 * f), .125, 'beard', .03)
    s.end()
    for q in (-1, 1):
        s.cap((.275, .02 * q, .605), (.25, .13 * q, .57), .032, 'beard', .015)
        s.cap((.25, .06 * q, .735), (.225, .15 * q, .73), .024, 'beard', .012)
    s.pop()
    h = np.array((.21, -.27, .33 + b))
    s.cap((.24, -.29, 0), h + (.0, 0, .3), .026, 'logl', .03)
    s.torus(h + (.035, 0, .32), .045, .022, 'logl', rot('x', 90))
    return s, [q for q in st if q[0] != 'mouth']


def seam(mk, swap, w=420, h=400, ax=200, ay=280):
    """ช่องสะพานที่ต่อกันสนิท: เรนเดอร์สามช่องติดกัน แล้วเก็บเฉพาะพิกเซลของช่องกลาง"""
    s = Scene()
    n = 0
    for q in (-1, 0, 1):
        a = mk()
        n = len(a.rows)
        for r, m in zip(a.rows, a.mats):
            r[24] += q
            s.rows.append(r)
            s.mats.append(m)
    if swap:
        Q.BD.xform(s, Q.BD.SWAP)
    from sdf import trace
    from pix import shade
    G, v = trace(s, w, h, ax, ay, clip=False)
    im, _ = shade(G, v, s.mats)
    hit = G[..., 0] > 0
    own = hit & (G[..., 1].astype(int) // n == 1)
    oth = hit & ~own
    r = lambda m: np.any([np.roll(m, a, (0, 1)) for a in ((0, 1), (0, -1), (1, 0), (-1, 0))], 0)
    keep = own | (~hit & r(own) & ~(r(oth) & (np.roll(oth, 1, 0) | np.roll(oth, 1, 1) | np.roll(oth, -1, 1))))
    im[~keep] = 0
    return im


def props():
    """things = สิ่งของของลุ่มน้ำ ลงทะเบียนในชื่อแผ่น basin"""
    A = Q.BD.Atlas('basin', 1024)
    keep, Q.BD.OUT = Q.BD.OUT, OUT
    L = [('gate', gate, 0), ('gate~', gate, 1), ('gate0', gate0, 0), ('gate0~', gate0, 1), ('market0', market0, 0), ('market1', market1, 0), ('temple', temple, 0), ('beacon0', beacon, 0), ('beacon1', lambda: beacon(True), 0),
         ('post', post, 0), ('post~', post, 1), ('hut', hut, 0), ('hut~', hut, 1), ('cartw', cartw, 0), ('cartw~', cartw, 1)] + [(f'flag.{i}', (lambda i: lambda: flag(i))(i), 0) for i in range(8)]
    for k, f, sw in L:
        sc = f()
        if sw:
            Q.BD.xform(sc, Q.BD.SWAP)
        wet = k.startswith('cartw')
        i, sh = Q.render(sc, 420, 400, 200, 280, clip=not wet)
        A.add(k, i, 200, 280)
        if not wet:
            A.add(k + '_s' if '.' not in k else 'flag_s', shadow_img(sh), 200, 280)
    for k, f in (('big', big), ('scaf', scaf)):
        for sw in (0, 1):
            A.add(k + '~' * sw, seam(f, sw), 200, 280)
    for m, im in enumerate(cart()):
        A.add(f'cart{m}', im, 32, 16)
    for f in range(4):
        A.add(f'keeper.{f}', C.frame(*keeper(f), 0, 84, 84, 40, 66)[0], 40, 66)
    A.save()
    Q.BD.OUT = keep
    for e in ('webp', 'js'):
        os.replace(f'{OUT}/basin.{e}', f'{OUT}/things.{e}')


def load():
    return json.loads(open(OUT + '/map.js').read().split('BASIN=', 1)[1].split(';if(typeof', 1)[0])


def check():
    """เดินท่วมทั้งแผนที่: ทุกประตูถึงกัน สองแดนหลังเหวเข้าได้ทางสะพานใหญ่เท่านั้น"""
    from collections import deque
    M = load()
    g, S = M['grid'], M['sites']
    ok = True

    def walk(a, allow, extra=(), shut=()):
        D, q = {tuple(a): 0}, deque([tuple(a)])
        while q:
            x, y = q.popleft()
            for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                p = x + i, y + j
                if p not in D and 0 <= p[0] < N and 0 <= p[1] < N and p not in shut and (g[p[1]][p[0]] in allow or p in extra):
                    D[p] = D[x, y] + 1
                    q.append(p)
        return D

    def say(k, v):
        nonlocal ok
        ok &= bool(v)
        print(('ok  ' if v else 'BAD ') + k)
    nm = ['N1', 'N2', 'N3', 'N4', 'S1', 'S2', 'S3', 'S4']
    G = [tuple(p) for p in M['gates']]
    for k, p in list(zip(nm, G)) + [(k, tuple(p)) for k, p in S.items()] + [(b['id'], tuple(e)) for b in M['big'] for e in b['ends']]:
        bad = [(i, j) for i in range(-3, 4) for j in range(-3, 4) if g[p[1] + j][p[0] + i] != '.' and math.hypot(i, j) <= (3 if k in S else 2.5) and not (k in nm and i * M['out'][nm.index(k)][0] > 0 or k in ('east', 'west') and (i > 0) == ((k == 'east') == (p == tuple(M['big'][k == 'west']['ends'][0]))))]
        near = len(bad)
        c = g[p[1]][p[0]]
        say(f"{k:8s}{p} = '{c}'  ช่องไม่ราบในลาน {near} {bad if near > 2 else ''}", c == '.' and near <= (2 if k != 'cave' else 9))
    A = walk(S['market'], '.hrw')
    say('จุดสำคัญห่างขอบตารางเกินหกช่อง (น้อยสุด ' + str(min(min(*p, N - 1 - p[0], N - 1 - p[1]) for p in G + list(map(tuple, S.values())) + [tuple(e) for b in M['big'] for e in b['ends']])) + ')', all(6 <= v <= N - 7 for p in G + list(S.values()) + [e for b in M['big'] for e in b['ends']] for v in p))
    for k, p in list(zip(nm, G)) + [(k, tuple(p)) for k, p in S.items()]:
        say(f'market -> {k}: {A.get(p)}', (p in A) == (k not in ('temple', 'cave')))
    B = walk(S['market'], '.hrw', {tuple(p) for b in M['big'] for p in b['tiles']})
    say(f"ข้ามสะพานใหญ่แล้วถึงซากเมือง {B.get(tuple(S['temple']))} และถ้ำ {B.get(tuple(S['cave']))}", tuple(S['temple']) in B and tuple(S['cave']) in B)
    te, ca = walk(S['temple'], '.hrw'), walk(S['cave'], '.hrw')
    # น้ำสายใหญ่ = ผืนน้ำที่ต่อกับกลางแม่น้ำ แต่ไม่นับลำธาร
    big = {(x, y) for y in range(N) for x in range(N) if g[y][x] == 'w' and min(Q.poly_d(np.array([x + .5]), np.array([y + .5]), *r)[0] for r in (RN, RS)) < .2}
    north = walk(G[0], '.hrw', (), big)
    south = walk(G[4], '.hrw', (), big)
    say('ประตูเหนือถึงกันโดยไม่ข้ามแม่น้ำใหญ่', all(p in north for p in G[:4]) and not any(p in north for p in G[4:]))
    say('ประตูใต้ถึงกันโดยไม่ข้ามแม่น้ำใหญ่', all(p in south for p in G[4:]))
    isle = walk(S['market'], '.hr')
    say(f'เกาะ {len(isle)} ช่อง ไม่ติดฝั่งใด', len(isle) < 130 and not any(p in isle for p in G))
    dry = lambda D: sum(g[y][x] in '.hr' for x, y in D)
    say(f'ซากเมือง {dry(te)} ช่อง  แดนเสือ {dry(ca)} ช่อง', dry(te) >= 90 and dry(ca) >= 90 and not set(te) & set(A) and not set(ca) & set(A))
    print(f'เดินได้: เหนือ {dry(north)}  ใต้ {dry(south)}  เกาะ {len(isle)}  ซากเมือง {dry(te)}  แดนเสือ {dry(ca)}  ทั้งหมด {sum(c in ".hr" for r in g for c in r)}')
    # เหว: ข้ามตรงตามแกนจากพื้นเดินได้ถึงพื้นเดินได้ ต้องไม่ต่ำกว่าสี่ช่อง
    lo = {}
    for f in (lambda i, j: (i, j), lambda i, j: (j, i)):
        for j in range(N):
            run, start = 0, None
            for i in range(N):
                p = f(i, j)
                if g[p[1]][p[0]] == 'v':
                    run += 1
                else:
                    k = 1 if p in A else 2 if p in te or p in ca else 0
                    if run and k and start and k != start:
                        lo.setdefault(run, []).append(p)
                    run, start = 0, k
    say('ความกว้างเหวตามแกน (ช่อง: จำนวนแนว) ' + str({k: len(v) for k, v in sorted(lo.items())}), min(lo) >= 4)
    # ข้ามเหวแบบเลี้ยวได้: จำนวนช่องเหวน้อยที่สุดระหว่างสองฝั่ง
    for k, D in (('temple', te), ('cave', ca)):
        cost, q = {p: 0 for p in D}, deque(D)
        while q:
            x, y = q.popleft()
            for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                p = x + i, y + j
                if 0 <= p[0] < N and 0 <= p[1] < N and p not in cost and g[p[1]][p[0]] == 'v':
                    cost[p] = cost[x, y] + 1
                    q.append(p)
        say(f'{k}: ช่องเหวน้อยสุดถึงอีกฝั่ง ' + str(min(cost[p] for p in cost if g[p[1]][p[0]] == 'v' and any((p[0] + i, p[1] + j) in A for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))))), True)
    for b in M['big']:
        L = [tuple(p) for p in b['tiles']]
        e = [tuple(p) for p in b['ends']]
        say(f"สะพาน {b['id']} {L[0]}..{L[-1]} ปลาย {e}", all(g[y][x] == 'v' for x, y in L) and e[0] in A and e[1] in B and e[1] not in A)
    I = [tuple(p) for p in M['isl']]
    print('ช่องข้ามเกาะ', I)
    say('ร่องน้ำเกาะกว้าง ' + str([sum(p[1] == q for p in I) for q in sorted({p[1] for p in I}, reverse=True)]) + ' ช่อง', len(I) == 6)
    P_ = G + [tuple(S['market'])]
    T_ = [walk(p, '.hrw') for p in G]
    print('ระยะเดินสั้นสุด (ก้าว)\n     ' + ''.join(f'{k:>7s}' for k in nm + ['ตลาด']))
    for k, D in zip(nm, T_):
        print(f'{k:5s}' + ''.join(f'{D.get(p, -1):7d}' for p in P_))
    c = {}
    for k, *_ in M['ent']: c[k] = c.get(k, 0) + 1
    print(len(M['ent']), 'ent', c)
    say('ของบนพื้นอยู่บนช่องเดินได้ทุกชิ้น', all(g[y][x] == '.' for _, x, y in M['ent']))
    say('สองแดนหลังเหวห่างขอบตารางเกินหกช่อง', all(6 <= v <= N - 7 for p in te | ca if g[p[1]][p[0]] in '.hr' for v in p))
    say('จุดสำคัญโล่ง 3.6 ช่อง', not any(math.hypot(x - p[0], y - p[1]) < 3.6 for _, x, y in M['ent'] for p in G + [tuple(v) for v in S.values()] + [tuple(e) for b in M['big'] for e in b['ends']]))
    print('ผ่านทุกข้อ' if ok else 'ยังไม่ผ่าน')


if __name__ == '__main__':
    for a in sys.argv[1:] or ['ground', 'props', 'check']:
        globals()[a]()
