"""ทะเลสาบ: ต้นแบบโซนท่าเรือ (ขั้นที่ 3)  ฝั่งเหนือกับอู่ร้าง สี่เกาะ น้ำเชี่ยวสองสาย และท่าของเพื่อนบ้านฝั่งไกล
พิกัดบนจอ d = x-y (ซ้ายขวา)  t = x+y-42 (บนลงล่าง)  ใช้ตัวปั้นดิน ป่า และลงสีของ basin.py โดยเปลี่ยนรูปแผนที่
รัน: python3 tools/art/lake.py [ground] [props] [check]   GRID=1 = เขียนเฉพาะ map.js   PREVIEW=โฟลเดอร์ = เก็บภาพเต็มไว้ดู"""
import json, math, os, sys
import numpy as np
import basin as B
import zone as Q
import terrain as T
from mats import vn

OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../world/art/lake'))
os.makedirs(OUT, exist_ok=True)
N, at, pts, tile, smooth, fbm = B.N, B.at, B.pts, B.tile, B.smooth, B.fbm

GATE = tile(-27, 11)
SITES = dict(yard=tile(-3, 13), sail=tile(-8, 46), rudder=tile(27, 34), lair=tile(-14, 70), lamp=tile(9, 60), port=tile(21, 97))
# สายน้ำ: (แนว, ครึ่งความกว้างเป็นช่อง)  น้ำไหลตามลำดับจุด
RAPID = (pts([(33, -6), (32, 10), (24, 18), (14, 26), (10, 36), (14, 47), (26, 51), (40, 49), (54, 46)]), 1.5)
MAIN = (pts([(-52, 75), (-34, 84), (-16, 88), (0, 86), (14, 79), (28, 70), (40, 62), (54, 55)]), 2.6)
# ผืนดิน (d, t, กว้าง, สูง) และแถบดินตามแนว
LAND = [(-25, 11, 25, 12.5), (-2, 9, 19, 9.5), (-27, 50, 7.6, 7), (16, 101, 24, 11), (36, 92, 14, 14)]
ISLE = [(-8, 46, 7.6, 8.6), (27, 34, 6.6, 7.2), (-14, 70, 7.2, 7.4), (9, 60, 3.9, 4.1)]
SPINE = [(pts([(-37, 10), (-37, 34), (-35, 50), (-33, 62)]), 3.6)]
MOUNDS = [(at(-14, 7), .9), (at(10, 6), 1.1), (at(32, 101), 1.2), (at(4, 104), 1.1), (at(-20, 24), .8), (at(-11, 41), .8), (at(30, 30), .85), (at(-18, 67), .85), (at(36, 86), 1.), (at(-37, 60), 1.)]
REED = [(-15, 32, 2.3), (0, 33, 2.1), (3, 50, 2.3), (-19, 59, 2.2), (-3, 63, 2.2), (18, 63, 2.2), (6, 72, 2.)]
ROCK = [(28.5, 14), (17, 23.5), (11, 31), (9, 35), (12.4, 42), (17, 49.4), (23, 49.6), (31, 51), (-24, 85), (-9, 88.5), (6, 84), (20, 75), (31, 67.5)]


def blob(d, t, L):
    a, b, rx, ry = L
    return (1 - np.hypot((d - a) / rx, (t - b) / ry)) * min(rx, ry) * .72


def stream(x, y): return np.minimum(*(Q.poly_d(x, y, L, [w] * len(L)) for L, w in (RAPID, MAIN)))


def rim(x, y):
    d, t = x - y, x + y - 42
    w = (vn(x * .55, y * .55, 4.) - .5) * 4 + (vn(x * .16, y * .16, 7.) - .5) * 4
    cliff = np.maximum(np.maximum(6.5 - t, -40 - d), d - 40) + w
    low = t - 104.5 + w
    gx, gy = GATE[0] + .5, GATE[1] + .5
    bay = np.minimum(np.hypot(x - gx + B.WAY[0][0] * 1.6, y - gy) - 4.9, B.line(x, y, B.WAYS[0][2:]) - 1.75) * 2 + (vn(x * 1.3, y * 1.3, 2.) - .5) * .9
    return np.minimum(np.maximum(cliff, low), bay), np.minimum(cliff, bay)


def shore(x, y):
    """ระยะจากน้ำ (ช่อง) บวก = บก"""
    d, t = x - y, x + y - 42
    n = (vn(x * .8, y * .8, 8.) - .5) * 1.5 + (vn(x * .3, y * .3, 3.) - .5) * 1.6
    r = np.max([blob(d, t, L) for L in LAND], 0)
    for L, w in SPINE:
        r = np.maximum(r, w - B.line(x, y, L))
    c = np.maximum(np.maximum(6.5 - t, -40 - d), np.maximum(d - 40, t - 104.5))
    r = np.maximum(r, c * .7) + n
    r = np.maximum(r, np.max([blob(d, t, L) for L in ISLE], 0) + n * .55)
    return np.minimum(r, stream(x, y) + .25)


def height():
    T.N = B.GN
    x, y = Q.coarse()
    d, t = x - y, x + y - 42
    rd = shore(x, y)
    n1, n2 = fbm(x * .35, y * .35), fbm(x * 1.1 + 9, y * 1.1)
    w = (n2 - .5) * 2.4
    _, c = rim(x, y)
    m = np.clip(c - .9 + w * .5, 0, 40)
    side = smooth(30, 38, np.abs(d)) * smooth(2, 12, t)
    h = (np.minimum(m * 2.6, 1.5 - .45 * side) + np.clip(m - 2.2, 0, 1) * 1.5 * (1 - side * .7) + np.clip(m - 6, 0, 40) * .22 * (1 - side)) * (.7 + .62 * n1)
    for p, k in MOUNDS:
        q = np.clip(k + (n2 - .5) * 1.1 - np.hypot(x - p[0], y - p[1]), 0, 2)
        h = np.maximum(h, np.minimum(q * 3, .75) + np.clip(q - .6, 0, 1) * 1.1)
    gx, gy = GATE[0] + .5, GATE[1] + .5
    for q in (-3.7, 3.7):
        e = np.clip(1.7 + w * .35 - np.hypot(x - gx + 1.8, (y - gy - q) * .92), 0, 3)
        h = np.maximum(h, np.minimum(e * 3.2, .95) + np.clip(e - .7, 0, 1) * .8)
    h = np.where((rd < 1.1) & (h > 0), np.minimum(h, np.clip(rd - .12 + (n2 - .5) * .4, 0, 2) * 2.6), h)
    bank = smooth(.5, -.02, rd)
    h = np.where(rd < .5, h * (1 - bank) - .16 * bank, h)
    # ก้นทะเลสาบ: สันทรายตื้นเป็นหย่อม ร่องน้ำเชี่ยวลึกกว่า
    deep = np.clip(-rd * .55, 0, 1) * (.5 + .5 * smooth(.38, .62, n1)) + smooth(.4, -.6, stream(x, y)) * .25
    h = np.where(rd < 0, -.16 - np.clip(deep, 0, 1) * .8, h)
    return Q.up(h), Q.up(rd), Q.up(np.full(rd.shape, 50.))


def moods(d, t):
    """สีของเกาะแก่งกับเกาะโจรจบที่ชายน้ำ ไม่ล้นลงทะเลสาบ"""
    on = lambda i: smooth(1.1, 2.3, blob(d, t, ISLE[i]))
    so = smooth(84, 90, t) * smooth(-14, -4, d) + smooth(76, 82, t) * smooth(26, 32, d)
    return np.clip(so, 0, 1), on(1), on(2)


def flow_at(x, y):
    """ตัวอักษรทิศน้ำของจุดกลางช่อง  เล็ก = น้ำเชี่ยว  ใหญ่ = สายน้ำใหญ่ที่แพข้ามไม่ได้"""
    for (L, w), up in ((MAIN, 1), (RAPID, 0)):
        best = None
        for a, b in zip(L, L[1:]):
            v = b - a
            k = np.clip(((x - a[0]) * v[0] + (y - a[1]) * v[1]) / (v @ v), 0, 1)
            q = math.hypot(x - a[0] - k * v[0], y - a[1] - k * v[1])
            if best is None or q < best[0]:
                best = q, v
        if best[0] < w + .1:
            v = best[1]
            c = ('r' if v[0] > 0 else 'l') if abs(v[0]) > abs(v[1]) else ('d' if v[1] > 0 else 'u')
            return c.upper() if up else c
    return '.'


def save_map(h, rd, gd, o, ent):
    Z = lambda x, y: float(T.samp(h, x, y))
    grid = []
    for ty in range(N):
        row = ''
        for tx in range(N):
            q = [Z(tx + a, ty + b) for a in (.1, .5, .9) for b in (.1, .5, .9)]
            x, y = tx + .5, ty + .5
            ij = int((x - T.LO) * T.RES), int((y - T.LO) * T.RES)
            u, v = int(B.OX + (x - y) * 32), int(B.OY + (x + y) * 16 - max(q[4], T.WL) * T.KZ)
            on = 0 <= u < B.W and 0 <= v < B.H
            vis = on and math.hypot(o[v, u, 0] - x, o[v, u, 1] - y) < .7
            back = -7 < tx - GATE[0] < -.9 and abs(ty - GATE[1]) < 4
            if not on or float(rim(x, y)[0]) > .3 or back or not vis: a = 'x'
            elif float(rd[ij]) < 0: a = 'w'
            elif max(q) - min(q) > .3: a = '.' if max(q) < .25 else 'x'
            elif q[4] > .3: a = 'x'
            else: a = '.'
            row += a
        grid.append(row)
    G = [list(r) for r in grid]
    rocks = [p for p in (tile(*q) for q in ROCK) if G[p[1]][p[0]] == 'w']
    for x, y in rocks: G[y][x] = 'x'
    seen, q = {GATE}, [GATE]
    while q:
        x, y = q.pop()
        for p in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if p not in seen and 0 <= p[0] < N and 0 <= p[1] < N and G[p[1]][p[0]] in '.w':
                seen.add(p)
                q.append(p)
    G = [''.join('x' if c in '.w' and (x, y) not in seen else c for x, c in enumerate(r)) for y, r in enumerate(G)]
    lost = [[k, x + .5, y + .5] for k, x, y in ent if G[y][x] != grid[y][x]]
    ent = [e for e in ent if G[e[2]][e[1]] == '.']
    flow = [''.join(flow_at(x + .5, y + .5) if c == 'w' else '.' for x, c in enumerate(r)) for y, r in enumerate(G)]
    reed = [[x, y] for y in range(N) for x in range(N) if G[y][x] == 'w' and flow[y][x] == '.' and any(math.hypot(x + .5 - at(a, b)[0], y + .5 - at(a, b)[1]) < k + (float(vn(x * .9, y * .9, 5.)) - .5) * 1.2 for a, b, k in REED)]
    d = json.dumps(dict(w=B.W, h=B.H, ox=B.OX, oy=B.OY, kz=round(T.KZ, 3), ch=B.CH, n=N, grid=G, flow=flow, reed=reed, rock=rocks, ent=ent, ramps=[], gate=GATE, sites=SITES), separators=(',', ':'))
    open(OUT + '/map.js', 'w').write('(typeof window!=="undefined"?window:globalThis).LAKE=' + d + ';if(typeof module!=="undefined")module.exports=globalThis.LAKE;\n')
    return lost


B.OUT, B.SITES, B.GATES, B.WAY, B.BIG, B.HILLS, B.POND, B.MOUNDS, B.RELIC = OUT, SITES, [GATE], [(-1, 0)], [], [], [], MOUNDS, []
B.WAYS = [B.way(0)]
B.G8 = [(GATE[0] + .5, GATE[1] + .5)]
B.KEEP = [(GATE, 3.7)] + [(s, 3.7) for s in SITES.values()]
B.PAVE = [[at(-60, -60), at(-61, -60)], [at(-60, -60), at(-61, -60)]]
B.height, B.rim, B.moods, B.save_map = height, rim, moods, save_map


# ---------- เรือและของริมน้ำ  หัวเรือชี้ +x แล้วหมุนเป็นสี่ทิศ (0 = +x  1 = +y  2 = -x  3 = -y)
from sdf import Scene, rot
import props as P
from build import Atlas, SWAP, xform
import build as BD


def hull(s, L, W, z, side, rim, deck, n=9):
    """ลำเรือเปิดดาดฟ้า: ข้างเรือซ้อนแผ่น ขอบเรือโค้งขึ้นหัวท้าย"""
    f = lambda u: W * math.sqrt(max(0, 1 - abs(u) ** 2.6))                 # ครึ่งความกว้างตามแนวเรือ
    up = lambda u: .30 * abs(u) ** 3.2 * L / 1.4
    s.group(.05)
    s.ell((0, 0, z * .30), (L * .98, W * .98, z * .95), side)
    s.end()
    q = [i / n * 2 - 1 for i in range(n + 1)]
    for a, b in zip(q, q[1:]):
        for k in (-1, 1):
            A, C = (a * L, k * f(a), z + up(a)), (b * L, k * f(b), z + up(b))
            s.cap(A, C, .05, rim)
            s.cap((A[0], A[1] * .97, A[2] - .1), (C[0], C[1] * .97, C[2] - .1), .06, side)
    m = 12
    for i in range(m):
        u = (i + .5) / m * 1.72 - .86
        s.box((u * L, 0, z - .06), (L * .86 / m * .92, max(.05, f(u) - .03), .03), deck if i % 2 else 'wood', r=.008)
    return f, up


def raft(f=0):
    s = Scene()
    for i in range(7):
        y = -.6 + i * .2
        s.cap((-.72 - .05 * (i % 2), y, 0), (.74 + .06 * (i % 3 == 1), y, 0), .1, 'logl' if i % 2 else 'log', amp=.006)
    for x in (-.5, .05, .55):
        s.cap((x, -.68, .11), (x, .68, .11), .035, 'woodl')
        for y in (-.5, -.1, .3, .62):
            s.torus((x, y, .1), .05, .018, 'straw')
    s.cyl((-.62, -.55, .1), (-.62, -.55, .78), .026, 'bamb')
    s.box((-.45, -.55, .66), (.16, .012, .09), 'teal')
    s.cyl((-.55, .48, .1), (-.55, .48, .27), .1, 'weave')
    s.cap((-.86, .1, .12), (-1.12, .18, -.05), .024, 'woodl')
    return s


def oars(s, xs, W, z, f, mat='woodl'):
    """พายสองข้าง f = 0 ยก  1 จุ่ม  2 ดึง"""
    fw, dn = ((.16, .10), (.12, -.20), (-.20, -.20))[f]
    for x in xs:
        for k in (-1, 1):
            a, b = (x, k * W * .8, z + .12), (x + fw, k * (W + .52), z - .22 + dn)
            s.cap(a, b, .02, mat)
            s.ell((b[0], b[1], b[2]), (.05, .13, .045), mat, rot('x', -28 * k))


def ship(f=0):
    s = Scene()
    L, W, z = 1.75, .56, .34
    hull(s, L, W, z, 'plankv', 'woodl', 'woodl')
    s.cap((1.62, 0, .6), (2.0, 0, 1.12), .075, 'plankv', .04)              # หัวเรือเชิด ผูกผ้ากับพวงมาลัย
    s.cap((-1.6, 0, .58), (-1.86, 0, .98), .07, 'plankv', .035)
    s.ell((2.02, 0, 1.17), .06, 'gold')
    for i, c in enumerate(('red', 'marig', 'teal')):
        s.torus((1.75 + i * .075, 0, .78 + i * .1), .085, .036, c, rot('y', 36))
        s.cap((1.77 + i * .075, .07, .74 + i * .1), (1.72 + i * .08, .12, .5 + i * .1), .026, c, .012)
    s.cyl((.1, 0, .3), (.1, 0, 2.3), .05, 'log')
    s.cap((.12, -.78, 2.08), (.12, .78, 2.08), .034, 'woodl')
    s.cap((.16, -.7, 1.02), (.16, .7, 1.02), .028, 'woodl')
    for i in range(7):                                                     # ใบเรือป่องลม
        q = i / 6
        s.box((.16 + .24 * math.sin(q * 3.14), 0, 1.05 + q * 1.02), (.018, .7 + .03 * math.sin(q * 3.14), .098), 'teal' if i in (1, 5) else 'cream', rot('y', 24 * math.cos(q * 3.14)))
    s.cap((.1, 0, 2.28), (1.6, 0, .72), .01, 'straw')
    s.cap((.1, 0, 2.28), (-1.55, 0, .68), .01, 'straw')
    s.box((.1, .16, 2.36), (.012, .17, .07), 'red')
    for x, y, c in ((-1.05, .2, 'weave'), (-.95, -.2, 'wood')):
        s.box((x, y, .44), (.13, .12, .12), c)
    oars(s, (-.75, -.35, .55, .95), W, z, f)
    s.cap((-1.6, .2, .6), (-2.0, .32, -.1), .03, 'woodl')
    s.box((-1.96, .31, -.02), (.09, .02, .16), 'woodl')
    return s


def pirate(f=0):
    s = Scene()
    L, W, z = 1.3, .5, .3
    hull(s, L, W, z, 'logd', 'woodd', 'wood', 8)
    s.cap((1.2, 0, .5), (1.55, 0, .86), .06, 'logd', .02)
    s.cap((-1.2, 0, .5), (-1.4, 0, .8), .06, 'logd', .03)
    s.ell((1.5, 0, .92), (.09, .08, .1), 'white')                          # หัวกะโหลกสัตว์ที่หัวเรือ
    for k in (-1, 1):
        s.ell((1.57, .035 * k, .94), .02, 'dark')
        s.cap((1.46, .06 * k, 1.0), (1.4, .17 * k, 1.12), .022, 'white', .006)
    s.cyl((-.1, 0, .25), (-.1, 0, 1.75), .042, 'logd')
    s.cap((-.08, -.56, 1.6), (-.08, .56, 1.6), .028, 'log')
    for i in range(5):
        q = i / 4
        s.box((-.05 + .16 * math.sin(q * 3.14), 0, .84 + q * .72), (.016, .5, .095), 'purple' if i != 2 else 'indigo', rot('y', 20 * math.cos(q * 3.14)))
    for k in (-1, 1):                                                      # ตาอีเห็นบนใบเรือ
        s.ell((.135, .17 * k, 1.24), (.02, .1, .06), 'slyeye', rot('x', 22 * k))
        s.ell((.155, .15 * k, 1.23), (.012, .025, .04), 'dark')
    oars(s, (-.55, .5), W, z, f, 'woodd')
    return s


def hulk():
    """เรือใหญ่เก่าบนคานไม้ที่อู่ร้าง: ไม่มีใบ ไม่มีหางเสือ ข้างเรือแตก"""
    s = Scene()
    for x in (-1.1, -.2, .8):
        s.cap((x, -.75, .08), (x, .75, .08), .08, 'log')
        for k in (-1, 1):
            s.cap((x, .8 * k, .05), (x, .42 * k, .5), .05, 'logd')
    s.push((0, 0, .3), rot('x', 6))
    hull(s, 1.75, .56, .34, 'wood', 'woodd', 'woodd')
    s.cap((1.62, 0, .6), (2.0, 0, 1.12), .075, 'wood', .04)
    s.cap((-1.6, 0, .58), (-1.86, 0, .98), .07, 'wood', .035)
    s.cyl((.1, 0, .3), (.14, .02, 1.35), .05, 'logd')
    s.box((.6, .56, .12), (.26, .06, .13), 'dark', rot('z', -8))
    s.cap((.3, .6, .02), (.95, .52, .24), .035, 'woodl')
    s.ell((-.7, .5, .3), (.3, .1, .08), 'mossr')
    s.ell((1.1, -.2, .4), (.22, .16, .07), 'mossr')
    s.pop()
    for i in range(3):
        s.box((-1.7 + i * .06, 1.05 + i * .13, .05 + i * .05), (.42, .07, .024), 'woodl', rot('z', i * 5 - 4))
    return s


def pier():
    """สะพานท่าหนึ่งช่อง ทอดตามแกน y"""
    s = Scene()
    for x in (-.4, .4):
        s.cyl((x, 0, -.5), (x, 0, .40), .06, 'logd')
        s.torus((x, 0, .34), .066, .022, 'straw')
        s.cap((x, -.5, .1), (x, .5, .1), .05, 'log')
    for i in range(7):
        s.box((.01 * (i % 3 - 1), -.43 + i * .1435, .17), (.47, .064, .026), 'woodl' if i % 2 else 'planky', r=.008)
    return s


def pierend():
    """หัวท่า: หลักผูกเรือกับโคม"""
    s = pier()
    for x in (-.4, .4):
        s.cyl((x, .4, -.5), (x, .4, .58), .066, 'log')
        s.ell((x, .4, .6), .075, 'woodl')
    s.cyl((.4, -.34, .2), (.4, -.34, 1.15), .03, 'log')
    s.cap((.4, -.34, 1.12), (.2, -.34, 1.12), .02, 'woodl')
    s.cyl((.2, -.34, .88), (.2, -.34, 1.04), .07, 'lampE')
    s.cyl((.2, -.34, 1.04), (.2, -.34, 1.08), .09, 'red', .03)
    return s


def crate(f=0):
    s = Scene()
    s.push((0, 0, .02 + .03 * f), rot('z', 24) @ rot('x', 9 - 6 * f))
    s.box((0, 0, .1), (.27, .23, .19), 'planks', r=.02)
    for x in (-.27, .27):
        s.box((x, 0, .1), (.03, .25, .21), 'woodl')
    s.cap((-.29, 0, .3), (.29, 0, .3), .026, 'straw')
    s.cap((0, -.25, .3), (0, .25, .3), .026, 'straw')
    s.box((.05, .235, .1), (.09, .01, .08), 'red')
    s.pop()
    return s


def sailp():
    s = Scene()
    s.cap((-.6, 0, .16), (.6, .1, .16), .15, 'cream')
    for x in (-.35, .05, .4):
        s.torus((x, .03 + x * .08, .16), .155, .024, 'straw', rot('y', 90))
    s.cap((-.75, -.02, .2), (.78, .12, .2), .03, 'woodl')
    s.box((.16, .14, .1), (.2, .1, .02), 'teal', rot('z', 14))
    return s


def rudder():
    s = Scene()
    s.push((0, .1, .02), rot('z', 18) @ rot('x', -16) @ np.eye(3) * 1.0)
    s.box((0, 0, .5), (.24, .045, .42), 'plankv', r=.02)
    s.box((0, .0, .82), (.26, .06, .04), 'metal')
    s.box((0, .0, .28), (.26, .06, .04), 'metal')
    s.cyl((-.2, 0, .05), (-.2, 0, 1.35), .05, 'log')
    s.pop()
    return s


def hut():
    """ท่าของเพื่อนบ้าน: ศาลาขายของริมน้ำ หลังคาสองชั้น ธงผ้า ถังกับลังสินค้า"""
    s = Scene()
    s.box((0, 0, .1), (1.25, 1.0, .1), 'stone', r=.03)
    s.box((0, 0, .22), (1.15, .9, .03), 'woodl')
    for x in (-1.0, 0, 1.0):
        for y in (-.75, .75):
            s.cyl((x, y, .2), (x, y, 1.3), .055, 'log')
    s.hip((0, 0, 1.3), 1.38, 1.12, .62, .55, 'thatchr', thick=.08, amp=.02, freq=8)
    s.hip((0, 0, 1.82), .74, .58, .44, .3, 'thatchG', thick=.06, amp=.02, freq=8)
    s.ell((0, 0, 2.3), .07, 'gold')
    s.box((.1, .7, .5), (.72, .14, .26), 'planks')
    for i, c in enumerate(('marig', 'red', 'leafy', 'purple')):
        s.ell((-.4 + i * .34, .7, .8), (.13, .11, .09), c)
    s.cyl((-.95, 1.05, 0), (-.95, 1.05, .42), .17, 'weave')
    s.box((1.0, 1.1, .2), (.2, .2, .2), 'planks', rot('z', 15))
    s.box((1.05, 1.06, .55), (.15, .15, .14), 'wood', rot('z', -12))
    for i in range(6):
        s.box((-1.15 + i * .46, .98, 1.15), (.09, .012, .1), ('red', 'cream', 'teal')[i % 3])
    s.cap((-1.35, .98, 1.32), (1.35, .98, 1.32), .014, 'straw')
    return s


def turned(sc, q):
    return xform(sc, rot('z', 90 * q)) if q else sc


def props():
    A = Atlas('dock', 1024)
    keep, BD.OUT = BD.OUT, OUT
    L = [(f'raft.{d}', raft, d, 1) for d in range(4)]
    L += [(f'ship.{d}.{f}', (lambda f: lambda: ship(f))(f), d, 1) for d in range(4) for f in range(3)]
    L += [(f'pir.{d}.{f}', (lambda f: lambda: pirate(f))(f), d, 1) for d in range(4) for f in range(3)]
    L += [('hulk', hulk, 0, 0), ('pier', pier, 0, 1), ('pier~', pier, -1, 1), ('sail', sailp, 0, 0), ('rudder', rudder, 0, 0), ('hut', hut, 0, 0), ('den', P.den, 0, 0),
          ('beacon0', B.beacon, 0, 0), ('beacon1', lambda: B.beacon(True), 0, 0)]
    L += [(f'end.{d}', pierend, (d - 1) % 4, 1) for d in range(4)] + [(f'crate.{f}', (lambda f: lambda: crate(f))(f), 0, 1) for f in range(2)]
    pick = os.environ.get('ONLY')

    def one(a):
        k, f, d, wet = a
        sc = f()
        sc = xform(sc, SWAP) if d == -1 else turned(sc, d)
        return k, wet, Q.render(sc, 420, 400, 200, 280, clip=False if wet else True)
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(4) as ex:
        R = list(ex.map(one, [a for a in L if not pick or a[0].split('.')[0] in pick.split(',')]))
    for k, wet, (i, sh) in R:
        A.add(k, i, 200, 280)
        if not wet:
            A.add(k + '_s', B.shadow_img(sh), 200, 280)
    if pick:
        BD.OUT = os.environ['PREVIEW']
    A.save()
    BD.OUT = keep


def ground(): B.ground()


def load(): return json.loads(open(OUT + '/map.js').read().split('LAKE=', 1)[1].split(';if(typeof', 1)[0])


if __name__ == '__main__':
    for a in sys.argv[1:] or ['ground', 'props']:
        globals()[a]()
