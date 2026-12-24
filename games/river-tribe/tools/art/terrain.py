"""วาดหุบเขาริมธารทั้งผืนเป็นภาพเดียวจาก heightfield แล้วส่งออกข้อมูลไทล์ให้เกม"""
import json, math, sys
import numpy as np
from numba import njit, prange
from PIL import Image
from mats import vn, hsh, hx, R
from sdf import KEY, norm
from pix import render, over, shadow_img
import props as P

W, H, OX, OY = 1920, 1216, 960, 262
KZ = 32 * math.sqrt(2) * math.cos(math.radians(30))
RES, LO, N = 24, -34, 104
WL = -.14
RIVER = np.array([(-1, 9.6), (1.2, 10.4), (2.7, 11.6), (3.4, 14), (4.6, 16.6), (7.4, 19), (10.4, 20.3), (13.4, 20.5), (16.4, 20.3), (19.6, 21.2), (23, 23.6), (28, 26), (36, 29), (50, 34)], float)
RW = np.array([.8, 1.25, 1.5, 1.15, 1.35, 1.45, 1.25, 1.1, 1.2, 1.5, 1.7, 1.9, 2.2, 2.5])


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def fbm(x, y, o=4):
    return sum(vn(x * 2 ** i, y * 2 ** i, i * 5.) / 2 ** i for i in range(o)) / (2 - 2 ** (1 - o))


def river_d(x, y):
    """ระยะจากขอบน้ำ (ลบ = ในน้ำ)"""
    # catmull-rom
    pts, ws = [], []
    for i in range(len(RIVER) - 1):
        p0, p1, p2, p3 = (RIVER[min(max(j, 0), len(RIVER) - 1)] for j in (i - 1, i, i + 1, i + 2))
        for t in np.linspace(0, 1, 9)[:-1]:
            pts.append(.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t ** 2 + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
            ws.append(RW[i] * (1 - t) + RW[i + 1] * t)
    d = np.full(x.shape, 1e9)
    for (a, b), wa, wb in zip(zip(pts, pts[1:]), ws, ws[1:]):
        ab = b - a
        t = np.clip(((x - a[0]) * ab[0] + (y - a[1]) * ab[1]) / (ab @ ab), 0, 1)
        d = np.minimum(d, np.hypot(x - a[0] - t * ab[0], y - a[1] - t * ab[1]) - (wa * (1 - t) + wb * t))
    return d + (vn(x * 1.7, y * 1.7, 3.) - .5) * .35


def build_h():
    q = LO + (np.arange(N * RES) + .5) / RES
    x, y = np.meshgrid(q, q, indexing='ij')
    rd = river_d(x, y)
    n1, n2 = fbm(x * .35, y * .35), fbm(x * 1.1 + 9, y * 1.1)
    ex = x + (n2 - .5) * 1.4
    ey = y + (n2 - .5) * 1.4
    # เทือกเขา: ด้านซ้ายบน (x น้อย) และขวาบน (y น้อย)
    ml = np.clip(1.2 - ex, 0, 40) * smooth(24, 12, y)
    mr = np.clip(.6 - ey, 0, 40)
    m = np.maximum(ml, mr)
    step = np.minimum(m * 3.2, 1.5) + np.clip(m - 1.6, 0, 1) * 1.8 + np.clip(m - 4, 0, 40) * .55
    h = step * (.72 + .6 * n1) + smooth(0, 1.5, m) * (n2 - .5) * .7
    # ร่องน้ำตก
    gap = smooth(1.7, .6, np.abs(y - 10.1)) * (x < 1.6)
    h = np.where(gap > 0, h * (1 - gap) + gap * 3.1 * smooth(.82, .7, x), h)
    # เนินสำหรับหอสังเกตการณ์
    hx_, hy_ = 17., 4.0
    dx, dy = np.abs(x - hx_) - 2.05, np.abs(y - hy_) - 2.05
    e = np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dx, dy), 0)
    e = e + (vn(x * 2.2, y * 2.2, 7.) - .5) * .22
    hill = 1.0 * smooth(.42, .12, e)
    ramp = np.clip(1 - (y - 6.0) / 2.0, 0, 1) * smooth(.85, .6, np.abs(x - 16.5)) * (y > 5.5)
    h = np.maximum(h, np.maximum(hill, ramp))
    # โขดหินเตี้ยนอกพื้นที่สร้าง
    out = np.maximum(np.maximum(3 - x, 3 - y), np.maximum(x - 21, y - 21))
    h += smooth(0, 5, out) * (n2 - .5) * .5 * (h < .3)
    bank = smooth(.5, -.02, rd)
    h = np.where(rd < .5, np.where(h < .6, h * (1 - bank) + bank * -.16, h), h)
    h = np.where((rd < 0) & (h < .6), -.16 - np.clip(-rd, 0, 1) * .8, h)
    return x, y, h.astype(np.float32), rd.astype(np.float32)


@njit(cache=True, fastmath=True)
def samp(h, x, y):
    u, v = (x - LO) * RES - .5, (y - LO) * RES - .5
    i, j = int(math.floor(u)), int(math.floor(v))
    if i < 0 or j < 0 or i >= h.shape[0] - 1 or j >= h.shape[1] - 1:
        return 0.
    a, b = u - i, v - j
    return (h[i, j] * (1 - a) + h[i + 1, j] * a) * (1 - b) + (h[i, j + 1] * (1 - a) + h[i + 1, j + 1] * a) * b


@njit(cache=True, fastmath=True, parallel=True)
def march(h, W, H, OX, OY, KZ, WL, L):
    o = np.zeros((H, W, 6), np.float32)
    for v in prange(H):
        for u in range(W):
            d = (u + .5 - OX) / 32
            z = 16.
            while True:
                s = (v + .5 - OY + z * KZ) / 16
                x, y = (s + d) / 2, (s - d) / 2
                g = samp(h, x, y)
                if g >= z or z <= WL:
                    break
                z -= max(.012, min(.3, (z - g) * .22))
            wat = 1. if g < z else 0.
            o[v, u, 0], o[v, u, 1], o[v, u, 2], o[v, u, 3] = x, y, z, wat
            o[v, u, 4] = g
            sh, t = 1., .06
            while t < 9:
                if samp(h, x + L[0] * t, y + L[1] * t) > z + .02 + L[2] * t:
                    sh = 0.
                    break
                t += .05 + t * .03
            o[v, u, 5] = sh
    return o


GRASS = np.array(hx('35663c 47803e 5d9841 75ac47 8ebe50 a8cf5f c3de78'), np.uint8)
ROCK = np.array(hx('453d52 5e5262 7a6a70 988679 b5a187 d1bd9a e9dab5'), np.uint8)
WATER = np.array(hx('176078 1f7a8c 2b959e 45b1ae 70cbbd a6e2cc'), np.uint8)
SAND = np.array(hx('7d6547 9d8156 bb9d68 d3b87c e8d49a'), np.uint8)


def paint(o, h):
    x, y, z, wat, bed, sh = (o[..., i].astype(float) for i in range(6))
    gx = np.gradient(h, axis=0) * RES
    gy = np.gradient(h, axis=1) * RES
    i = np.clip(((x - LO) * RES).astype(int), 0, h.shape[0] - 1)
    j = np.clip(((y - LO) * RES).astype(int), 0, h.shape[1] - 1)
    nx, ny = -gx[i, j], -gy[i, j]
    ln = np.sqrt(nx ** 2 + ny ** 2 + 1)
    slope = 1 - 1 / ln
    lam = np.clip((nx * KEY[0] + ny * KEY[1] + KEY[2]) / ln, 0, 1)
    face = np.clip((nx * -.1 + ny * .9) / ln, 0, 1)
    V, U = np.mgrid[0:H, 0:W]
    img = np.zeros((H, W, 3), np.uint8)
    # หญ้า
    big = fbm(x * .22 + 40, y * .22, 3)
    mid = fbm(x * .9, y * .9 + 20, 3)
    t = 2.45 + (big - .5) * 3.4 + (mid - .5) * 2.0 + (lam - KEY[2]) * 3
    t += np.where(sh < .5, -1.5, 0)
    # ใบหญ้าเป็นกอ
    cw, ch = 9, 6
    cy = V // ch
    cx = (U + (cy % 2) * 4) // cw
    r1, r2, r3 = hsh(cx, cy, 1), hsh(cx, cy, 2), hsh(cx, cy, 3)
    px = (U + (cy % 2) * 4) % cw - (2 + np.floor(r2 * 4))
    py = V % ch - (1 + np.floor(r3 * 2))
    den = fbm(x * .5 + 7, y * .5 + 3, 2)
    tuft = ((py == 0) & (np.abs(px) == 1)) | ((py == 1) & ((px == 0) | (np.abs(px) == 2))) | ((py == 2) & (np.abs(px) <= 1))
    on = r1 < np.clip(den * 1.2 - .25, .05, .75)
    t = np.where(on & tuft, np.floor(t) + np.where(r1 * 97 % 1 < .5, 1.5, -.9), np.floor(t) + .5)
    g = GRASS[np.clip(t, 0, 6).astype(int)]
    # ดอกไม้จิ๋ว
    fl = (hsh(U // 7, V // 5, 9) < .02 * (den > .5)) & (U % 7 == 3) & ((V % 5 == 2))
    fc = np.array(hx('fff4c4 ffd86a f7b3b0 ffffff'), np.uint8)[(hsh(U // 7, V // 5, 11) * 4).astype(int) % 4]
    flw = fl | np.roll(fl, 1, 1)
    g[flw & (z < .5)] = fc[flw & (z < .5)]
    img[:] = g
    # หิน
    st = z * 2.6 + fbm(x * 1.2, y * 1.2, 2) * 2.2
    crack = np.abs(vn(x * 2.6 + y * 2.6, z * 1.6, 1.) - .5)
    blk = hsh(np.floor(st), np.floor((x - y) * .9 + np.floor(st) * .5), 5)
    rt = 1.35 + lam * 2.6 + face * 2.1 + (blk - .5) * 1.5 + (vn(x * 7, y * 7, z * 7) - .5) * 1.7
    rt += np.where(st - np.floor(st) < .14, -1.4, 0) + np.where((st - np.floor(st) > .84), .7, 0) - (crack < .035) * 1.3
    rt += np.where(sh < .5, -.55, 0)
    rock = slope > .30 + (vn(x * 4, y * 4, 2.) - .5) * .25
    rock &= (z > .06)
    img[rock] = ROCK[np.clip(rt, 0, 6).astype(int)][rock]
    # หญ้าห้อยขอบผา
    for k in range(1, 6):
        up = np.roll(~rock & (wat < .5), k, 0)
        m = rock & up & (hsh(U // 2, 3) * 5.5 > k - .5) & (z > .3)
        img[m] = GRASS[np.clip(t, 1, 6).astype(int) - 1][m]
    # ชายฝั่ง
    rd = RD[i, j]
    sand = (wat < .5) & (rd < .30 + (vn(x * 3, y * 3, 9.) - .5) * .4) & (z < .3)
    sn = 2.4 + (vn(x * 5, y * 5, 4.) - .5) * 2.4 + np.where(rd < .08, -1.3, 0)
    img[sand] = SAND[np.clip(sn, 0, 4).astype(int)][sand]
    peb = sand & (hsh(U // 4, V // 3, 21) < .07) & (U % 4 < 3) & (V % 3 < 2)
    img[peb] = np.where((V % 3 == 0)[..., None], ROCK[5], ROCK[3])[peb]
    # น้ำ
    w = wat > .5
    dep = np.clip((WL - bed) / .8, 0, 1)
    wt = 4.0 - dep * 3.9 + (fbm(x * .8, y * .8 + 60, 2) - .5) * 1.6 + np.where(sh < .5, -.9, 0)
    wt += ((U + V) % 2 - .5) * .25
    img[w] = WATER[np.clip(wt, 0, 5).astype(int)][w]
    edge = w & (np.roll(~w, 1, 0) | np.roll(~w, 2, 0))
    img[edge] = np.array(hx('14505f'), np.uint8)[0]
    foam = w & ~edge & (np.roll(edge, 1, 0) | np.roll(~w, 1, 1) | np.roll(~w, -1, 1) | np.roll(~w, -1, 0))
    img[foam & (vn(x * 3, y * 3, 1.) > .33)] = (206, 240, 222)
    # เส้นขอบหน้าผา
    zz = np.where(w, WL, z)
    dz = (np.roll(zz, 1, 0) - zz)
    rim = (np.roll(zz, -2, 0) < zz - .22) & (np.roll(rock, -2, 0)) & ~rock
    img[rim] = GRASS[6]
    ed = (zz > np.roll(zz, 1, 0) + .35)
    img[ed] = (44, 36, 48)
    return img, w


def spr(sc, k=1.):
    w, h = 220, 220
    img, sh = render(sc, w, h, 110, 176)
    return img, sh


def sx(x, y): return OX + (x - y) * 32
def sy(x, y, z=0): return OY + (x + y) * 16 - z * KZ


FOREST = []   # วัตถุธรรมชาติในพื้นที่เล่น [ชนิด, x, y]
r = np.random.RandomState(11)


def occupied(L, x, y, d): return any(math.hypot(a[1] - x, a[2] - y) < d for a in L)


def scenery(h):
    """คืนรายการ entity ในเขตเล่น และรายการที่อบลงพื้นหลัง"""
    ent, bake = [], []
    Z = lambda x, y: float(samp(h, x, y))
    rv = lambda x, y: float(RD[int((x - LO) * RES), int((y - LO) * RES)])
    # แนวป่าขวา (แหล่งไม้)
    for x, y, k in ((19.5, 9.5, 'tree1'), (20.5, 8.5, 'tree2'), (19.5, 11.5, 'tree3'), (20.5, 10.5, 'tree1'), (18.5, 10.5, 'bush1'), (20.5, 12.5, 'tree2'),
                    (19.5, 13.5, 'tree1'), (20.5, 14.5, 'tree3'), (21.5, 9.5, 'tree1'), (21.5, 11.5, 'tree2'), (21.5, 13.5, 'tree1'), (18.5, 13.5, 'bush2'),
                    (21.5, 15.5, 'tree2'), (20.5, 16.5, 'tree1'), (22.5, 12.5, 'tree1'), (22.5, 10.5, 'tree3'), (22.5, 14.5, 'tree1'),
                    # โขดหิน (แหล่งหิน)
                    (8.5, 3.5, 'rock2'), (10.5, 2.5, 'rock2'), (9.5, 4.5, 'rock1'), (7.5, 2.5, 'rock3'), (11.5, 3.5, 'rock1'), (6.5, 3.5, 'rock1'), (12.5, 2.5, 'rock3'),
                    # ต้นไม้ประดับ
                    (4.5, 5.5, 'treep'), (5.5, 7.5, 'bush1'), (13.5, 3.5, 'tree1'), (13.5, 5.5, 'bush2'), (3.5, 7.5, 'tree2'), (4.5, 9.5, 'palm'), (18.5, 17.5, 'palm'),
                    (16.5, 18.5, 'bush1'), (6.5, 16.5, 'palm'), (9.5, 18.5, 'bamboo'), (19.5, 18.5, 'treep'), (20.5, 6.5, 'tree1'), (21.5, 5.5, 'tree2'), (20.5, 4.5, 'tree3'),
                    (18.7, 2.4, 'treep'), (15.3, 2.4, 'bush1'), (3.5, 3.5, 'tree1'), (5.5, 2.5, 'tree2'), (2.5, 5.5, 'tree3'), (14.5, 7.5, 'rock1'), (18.5, 7.5, 'bush1'),
                    (8.6, 23.4, 'bamboo'), (9.9, 24, 'tree2'), (16.3, 22.8, 'tree1') , (15.4, 22.6, 'bush2'), (3.4, 21.4, 'tree1'), (1.4, 16.8, 'tree2'), (.8, 18.6, 'tree1'), (4.9, 21.2, 'bush1')):
        if rv(x, y) > .25:
            ent.append([k, x, y])
    r2 = np.random.RandomState(5)
    # กอกกและบัว
    for _ in range(900):
        x, y = r2.uniform(-2, 30), r2.uniform(8, 34)
        d = rv(x, y)
        if abs(x - 13) < 1.6 and abs(y - 20.4) < 3 or math.hypot(x - 1.2, y - 10.4) < 2:
            continue
        inn = 2 < x < 23 and 8 < y < 23
        if -.35 < d < -.05 and len([1 for a in ent if a[0] == 'reeds']) < 26 and not occupied(ent + bake, x, y, 1.1):
            (ent if inn else bake).append(['reeds', x, y])
        elif -.9 < d < -.6 and len([1 for a in ent if a[0] == 'lotus']) < 13 and not occupied(ent + bake, x, y, 1.6):
            (ent if inn else bake).append(['lotus', x, y])
    # ป่ารอบนอกอบลงภาพ
    for _ in range(9000):
        x, y = r2.uniform(-26, 48), r2.uniform(-26, 48)
        px, py = sx(x, y), sy(x, y, max(0, Z(x, y)))
        if not (-60 < px < W + 60 and 40 < py < H + 90):
            continue
        out = max(1.2 - x, .2 - y, x - 23.3, y - 24)
        if x < 7 and y > 17:
            out = max(out, y - 22.5 if x > 0 else 0)
        if 9 < x < 17 and y > 21:
            out = y - 25.5
        if out < 0 or rv(x, y) < .4:
            continue
        g = Z(x, y)
        if abs(Z(x + .2, y) - g) + abs(Z(x, y + .2) - g) > .16:
            continue
        dn = min(1, .25 + out * .16)
        if r2.rand() > dn or occupied(bake + ent, x, y, .98 if out > 2 else 1.15):
            continue
        k = r2.choice(['tree1', 'tree2', 'tree1', 'tree2', 'tree3', 'bamboo', 'treep', 'bush1', 'rock1'], p=[.3, .3, .1, .1, .06, .05, .02, .05, .02])
        bake.append([str(k), x, y])
    return ent, bake


NAT = {'tree1': lambda: P.tree(1, big=1.12), 'tree2': lambda: P.tree(2, 'leafB', 1.3), 'tree3': lambda: P.tree(3, 'leafY', 1.1), 'treep': lambda: P.tree(5, 'leafP', 1.1),
       'palm': P.palm, 'bamboo': P.bamboo, 'bush1': lambda: P.bush(1, 'leafA', 'pink'), 'bush2': lambda: P.bush(3, 'leafY'),
       'rock1': lambda: P.rock(1, 1.1), 'rock2': lambda: P.rock(3, 1.7), 'rock3': lambda: P.rock(7, 1.35), 'reeds': P.reeds, 'lotus': P.lotus}

def cached():
    """heightfield คำนวณนาน เก็บผลไว้ตามเนื้อโค้ดของ build_h/river_d"""
    import hashlib, inspect, os
    key = hashlib.md5((inspect.getsource(build_h) + inspect.getsource(river_d) + str(RIVER) + str(RW)).encode()).hexdigest()[:10]
    f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '__pycache__', f'hf-{key}.npz')
    if not os.path.exists(f):
        os.makedirs(os.path.dirname(f), exist_ok=True)
        _, _, a, b = build_h()
        np.savez(f, a=a, b=b)
    d = np.load(f)
    return d['a'], d['b']


HF, RD = cached()


def waterfall(f, n=6):
    """เฟรมน้ำตก: ระนาบ x=.86"""
    w, h = 150, 220
    x0, y0 = int(sx(.86, 10.1)) - 75, int(sy(.86, 10.1)) - 178
    V, U = np.mgrid[0:h, 0:w]
    d = (U + .5 + x0 - OX) / 32
    y = .86 - d
    z = ((.86 + y) * 16 + OY - (V + .5 + y0)) / KZ
    im = np.zeros((h, w, 4), np.uint8)
    c = np.abs(y - 10.1)
    ragged = (hsh(np.floor(y * 9), 2) - .5) * .2
    top = 3.12 - c * c * .25
    m = (c < .78 + ragged) & (z > -.15) & (z < top)
    ph = f / n
    a = vn(y * 6, z * .9 + ph * 4 * 0, 1)
    k = z * 1.2 + hsh(np.floor(y * 11), 3) * 7
    s = vn(np.floor(y * 11) * 3.1, (k + ph * 4) % 4 * 1.0, 2.)
    t = 2.2 + (s - .5) * 4.6 + np.where(np.floor(y * 11) % 3 == 0, .7, 0) + smooth(.9, 0, z) * 1.5 + smooth(2.7, 3.1, z) * 1.2 - (c > .62) * 1.2
    im[m, :3] = np.array(hx('1f7a8c 3aa3ac 6cc8c2 a4e2d4 d6f4e6 ffffff'), np.uint8)[np.clip(t, 0, 5).astype(int)][m]
    im[m, 3] = 255
    rr = np.random.RandomState(3)
    for i in range(26):                                      # ละอองฟอง
        q = (rr.rand() + ph) % 1
        yy = 10.1 + rr.uniform(-.95, .95)
        cx = OX + (1.0 - yy) * 32 - x0 + rr.uniform(-4, 14) * q
        cy = OY + (1.0 + yy) * 16 - y0 + 4 - math.sin(q * 3.14) * rr.uniform(3, 14)
        R_ = (1 - abs(q - .4)) * rr.uniform(3, 7.5)
        dd = (U - cx) ** 2 + ((V - cy) * 1.25) ** 2
        b = dd < R_ * R_
        im[b] = (236, 250, 242, 255)
        im[b & (V - cy > R_ * .3)] = (184, 228, 220, 255)
    return im, x0, y0


def tint(im):
    """ป่าฉากหลัง: ลดคอนทราสต์ให้หมู่บ้านเด่น"""
    im = im.copy()
    c = im[..., :3].astype(float)
    g = c.mean(-1, keepdims=True)
    im[..., :3] = np.clip((c * .78 + g * .22) * .70 + np.array((58, 112, 92)) * .30, 0, 255)
    return im


def tiles():
    """ข้อมูลไทล์ 24x24: . ราบ  h เนิน  r ทางลาด  w น้ำ  s ริมน้ำตื้น  b ตลิ่ง (วางท่าน้ำได้)  x ผ่านไม่ได้"""
    grid = []
    for ty in range(24):
        row = ''
        for tx in range(24):
            q = [float(samp(HF, tx + a, ty + b)) for a in (.1, .5, .9) for b in (.1, .5, .9)]
            rd = [float(RD[int((tx + a - LO) * RES), int((ty + b - LO) * RES)]) for a in (.15, .5, .85) for b in (.15, .5, .85)]
            if rd[4] < 0: c = 'w'
            elif max(q) - min(q) > .3: c = 'r' if 15.5 <= tx < 17.5 and 6 <= ty < 8 else 'b' if max(q) < .25 else 'x'
            elif .8 < q[4] < 1.2: c = 'h'
            elif q[4] > .3: c = 'x'
            elif min(rd) < -.05: c = 's'
            else: c = '.'
            row += c
        grid.append(row)
    return grid


def main(out):
    o = march(HF, W, H, float(OX), float(OY), KZ, WL, np.array(KEY))
    img, wm = paint(o, HF)
    ent, bake = scenery(HF)
    sp = {k: spr(f()) for k, f in NAT.items()}
    base = np.dstack([img, np.full((H, W), 255, np.uint8)])
    bake.sort(key=lambda a: a[1] + a[2])
    far = {k: tint(v[0]) for k, v in sp.items()}
    for k, x, y in bake:
        z = 0 if k in ('reeds', 'lotus') else float(samp(HF, x, y))
        px, py = int(round(sx(x, y))) - 110, int(round(sy(x, y, WL if k in ('reeds', 'lotus') else z))) - 176
        over(base, shadow_img(sp[k][1]), px, py)
        over(base, far[k] if k not in ('reeds', 'lotus') else sp[k][0], px, py)
        a = sp[k][0][..., 3] > 0                              # ต้นไม้บังน้ำ
        y0, x0 = max(py, 0), max(px, 0)
        y1, x1 = min(py + 220, H), min(px + 220, W)
        if y1 > y0 and x1 > x0:
            wm[y0:y1, x0:x1] &= ~a[y0 - py:y1 - py, x0 - px:x1 - px]
    # ระยะไกลจางเข้าหมอก
    Image.fromarray(base[..., :3]).quantize(160, dither=0).save(out + '/ground.png', optimize=True)
    mk = np.zeros((H, W, 4), np.uint8)
    mk[wm] = 255
    Image.fromarray(mk).quantize(2).save(out + '/watermask.png', optimize=True)
    return tiles(), ent


if __name__ == '__main__':
    g, e = main(sys.argv[1])
    import pickle
    pickle.dump((g, e), open(sys.argv[1] + '/terr.pkl', 'wb'))
