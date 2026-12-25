"""ต้นแบบแผนที่เปิด: โซนฝั่งใต้ของแม่น้ำ ต่อจากสะพานหมู่บ้าน  ใช้ตัวปั้นดิน ลงสี และป่าชุดเดียวกับ terrain.py
พิกัดช่องของโซน = พิกัดหมู่บ้าน + (2, -14)   d = x-y (ซ้ายขวาบนจอ)  s = x+y (บนลงล่างบนจอ)
รัน: python3 tools/art/zone.py [ground] [props]"""
import json, math, os, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
import terrain as T
import props as P
import chars as C
import build as BD
from mats import vn, hsh
from pix import render, over, shadow_img, sheet
from sdf import Scene, rot

OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../explore/art'))
os.makedirs(OUT, exist_ok=True)
W, H, OX, OY = 1920, 1600, 832, -24
N, CH = 64, 480
at = lambda d, s: ((s + d) / 2, (s - d) / 2)
smooth, fbm = T.smooth, T.fbm

MAIN = T.RIVER + (2, -14)
CREEK = np.array([at(d, s) for d, s in ((24, 50), (18, 54), (12, 55.5), (6, 52), (1, 47.5), (-5, 46.5), (-10, 50), (-14, 56), (-19, 58), (-25, 55), (-40, 60))], float)
CW = np.array([1.1, 1.0, .95, 1.05, .95, .85, 1.0, 1.15, 1.2, 1.3, 1.3])
SHRINE, HILL, LOOK, POND = at(4, 87), at(12, 63), at(13, 83), at(-5, 61)
MOUNDS = [(at(-9, 33), 1.3), (at(9, 38), 1.0), (at(-15, 66), 1.2), (at(-8, 90), 1.4), (at(21, 72), 1.7), (at(3, 58), .8)]   # โขดหินเดี่ยวคั่นทาง


def poly_d(x, y, pts, ws):
    keep = T.RIVER, T.RW
    T.RIVER, T.RW = np.array(pts, float), np.array(ws, float)
    r = T.river_d(x, y)
    T.RIVER, T.RW = keep
    return r


def south(x, y):
    """บวก = อยู่ฝั่งใต้ของแม่น้ำใหญ่"""
    return y - np.interp(x, MAIN[:, 0], MAIN[:, 1])


def box(x, y, c, hw, hh, n):
    dx, dy = np.abs(x - c[0]) - hw, np.abs(y - c[1]) - hh
    e = np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dx, dy), 0)
    return e + (vn(x * 2.2, y * 2.2, n) - .5) * .22


K = 3                                                          # คำนวณหยาบ 1/8 ช่อง แล้วเกลี่ยขึ้นเป็นความละเอียดของ terrain


def coarse():
    q = T.LO + (np.arange(T.N * T.RES // K) + .5) * K / T.RES
    return np.meshgrid(q, q, indexing='ij')


def up(a):
    n = a.shape[0]
    p = np.clip((np.arange(n * K) + .5) / K - .5, 0, n - 1.001)
    i, f = p.astype(int), (p % 1).astype(np.float32)
    a = a.astype(np.float32)
    a = a[i] * (1 - f)[:, None] + a[i + 1] * f[:, None]
    return a[:, i] * (1 - f) + a[:, i + 1] * f


def height():
    x, y = coarse()
    h, rd = relief(x, y, poly_d(x, y, MAIN, T.RW))
    return up(h), up(rd)


def relief(x, y, rd, deep=False):
    """rd = ระยะจากแม่น้ำใหญ่  deep = มีป่าลึกต่อลงไปทางใต้ (world.py) ผาขวาจึงเปิดออกหาแม่น้ำ"""
    d, s = x - y, x + y
    rd = np.minimum(rd, poly_d(x, y, CREEK, CW))
    pond = np.hypot((x - POND[0]) * 1., (y - POND[1]) * 1.) - 1.75 + (vn(x * 1.3, y * 1.3, 8.) - .5) * .8
    rd = np.minimum(rd, pond)
    n1, n2 = fbm(x * .35, y * .35), fbm(x * 1.1 + 9, y * 1.1)
    w = (n2 - .5) * 2.4
    # ผาสองข้าง และสันหินขวางก่อนถึงศาลา มีช่องผ่านกลางกับช่องลับซ้าย
    side = np.maximum(-20.5 - d + w + (n1 - .5) * 5, d - 29 + w)
    side = np.where(s < 40, np.minimum(side, -20.5 - d + w), side)
    if deep:
        side = np.where(s > 104, np.minimum(side, -20.5 - d + w + (n1 - .5) * 5), side)
    m = np.clip(side, 0, 40)
    ridge = 1.35 + .5 * np.sin(d * .7) - np.abs(s - 75 - 2.6 * np.sin(d * .23 + .6) - (n1 - .5) * 4) * .8 + (n2 - .5) * .5
    gap = np.minimum(np.abs(d - 1.5) - 2.3, np.abs(d + 13) - 1.7)
    ridge = np.minimum(ridge, gap + (n2 - .5) * .8)
    m2 = np.clip(ridge, 0, 1.4)
    h = (np.minimum(m * 3.2, 1.5) + np.clip(m - 1.6, 0, 1) * 1.6 + np.clip(m - 4, 0, 40) * .4) * (.72 + .6 * n1)
    h = np.maximum(h, np.minimum(m2 * 3.4, 1.35) * (.7 + .7 * n1))
    for c, k in MOUNDS:
        q_ = np.clip(k + (n2 - .5) * 1.1 - np.hypot(x - c[0], y - c[1]), 0, 2)
        h = np.maximum(h, np.minimum(q_ * 3, .75) + np.clip(q_ - .6, 0, 1) * 1.1)
    # เนินสองลูก ขึ้นได้ทางลาดด้านเดียว
    for c, hw, hh, side_ in ((HILL, 2.1, 2.1, 'y'), (LOOK, 1.6, 2.1, 'y')):
        e = box(x, y, c, hw, hh, c[0])
        up = smooth(.42, .12, e)
        ry = c[1] + hh
        ramp = np.clip(1 - (y - ry + .1) / 2.0, 0, 1) * smooth(.95, .7, np.abs(x - c[0] + .5)) * (y > ry - .6)
        h = np.maximum(h, np.maximum(up, ramp))
    bank = smooth(.5, -.02, rd)
    h = np.where(rd < .5, np.where(h < .6, h * (1 - bank) + bank * -.16, h), h)
    return np.where((rd < 0) & (h < .6), -.16 - np.clip(-rd, 0, 1) * .8, h), rd


def outside(x, y):
    """บวก = นอกพื้นที่เดิน ปลูกป่าทึบ"""
    d, s = x - y, x + y
    w = (vn(x * .55, y * .55, 4.) - .5) * 4
    o = max(-17.5 - d + w, d - 23.5 + w, s - 97 + w)
    if south(x, y) < 0:
        o = max(o, .6)                                         # ฝั่งหมู่บ้านดูได้ เดินไม่ได้
    return o


KEEP = [(at(6, 26), 3.2), (at(-5, 47), 3.4), (at(4, 87), 4.6), (HILL, 3.6), (LOOK, 3.4), (at(1.5, 75), 2.8), (at(-13, 74), 1.9), (at(9, 44), 1.8), (POND, 3.1), (at(-14, 82), 2)]


def flora(Z, rd):
    """ต้นไม้ในพื้นที่เดิน (ตัดได้) กับป่ารอบนอกที่อบลงพื้น"""
    r = np.random.RandomState(23)
    ent, bake, used = [], [], set()
    RDV = lambda x, y: float(rd[int(np.clip((x - T.LO) * T.RES, 0, rd.shape[0] - 1)), int(np.clip((y - T.LO) * T.RES, 0, rd.shape[1] - 1))])
    flat = lambda x, y: abs(Z(x + .25, y) - Z(x - .25, y)) + abs(Z(x, y + .25) - Z(x, y - .25)) < .16
    for tx in range(N):
        for ty in range(N):
            x, y = tx + .5, ty + .5
            if outside(x, y) > -.4 or RDV(x, y) < .55 or not flat(x, y) or abs(Z(x, y)) > .25 or any(math.hypot(x - c[0], y - c[1]) < k for c, k in KEEP):
                continue
            f = float(vn(x * .33, y * .33, 6.)) * .65 + float(vn(x * .9, y * .9, 2.)) * .35
            if r.rand() > smooth(.42, .66, f) * .85 + .015:
                continue
            far = (x + y) > 72
            k = r.choice(['tree1', 'tree2', 'tree3', 'treep', 'bush1', 'bamboo', 'rock1', 'rock3'], p=[.14, .22, .05, .3, .05, .12, .08, .04] if far else [.33, .26, .13, .02, .1, .08, .05, .03])
            ent.append([str(k), tx, ty])
            used.add((tx, ty))
    for _ in range(12000):
        x, y = r.uniform(-14, 72), r.uniform(-18, 70)
        px, py = OX + (x - y) * 32, OY + (x + y) * 16
        if not (-60 < px < W + 60 and -40 < py < H + 90) or RDV(x, y) < .4 or not flat(x, y):
            continue
        o = outside(x, y)
        if south(x, y) < 0:
            o = 1.5 if -1.6 > south(x, y) and not (4 < x < 26 and -16 < y < 6) else -1
        if o < .1 or r.rand() > min(1, .3 + o * .2) or T.occupied(bake + ent, x, y, .98 if o > 2 else 1.12):
            continue
        k = r.choice(['tree1', 'tree2', 'tree3', 'treep', 'bamboo', 'bush1', 'rock1'], p=[.16, .34, .05, .28, .1, .04, .03] if x + y > 72 else [.36, .32, .1, .03, .1, .06, .03])
        bake.append([str(k), x, y])
    n = 0
    for _ in range(1600):
        x, y = r.uniform(-4, 60), r.uniform(-2, 62)
        q = RDV(x, y)
        if abs(x - 15.5) < 1.5 and 3 < y < 9 or math.hypot(x - 20.7, y - 25.8) < 2.6:
            continue
        if -.35 < q < -.05 and not T.occupied(bake + ent, x, y, 1.5):
            bake.append(['reeds', x, y])
        elif -.95 < q < -.55 and r.rand() < .5 and not T.occupied(bake + ent, x, y, 1.9):
            bake.append(['lotus', x, y])
    return ent, bake


def ground():
    import time
    t0 = time.time()
    lap = lambda k: print(k, round(time.time() - t0, 1), flush=True)
    T.W, T.H, T.OX, T.OY = W, H, OX, OY
    h, rd = height()
    T.RD = rd
    lap('height')
    Z = lambda x, y: float(T.samp(h, x, y))
    o = T.march(h, W, H, float(OX), float(OY), T.KZ, T.WL, np.array(T.KEY))
    lap('march')
    img, wm = T.paint(o, h)
    lap('paint')
    ent, bake = flora(Z, rd)
    lap('flora')
    # ยิ่งลึกยิ่งเย็นและขลัง
    V, U = np.mgrid[0:H, 0:W]
    k = (smooth(66, 92, (V - OY) / 16 + (vn(U * .02, V * .03, 5.) - .5) * 14) * .34)[..., None]
    c = img.astype(float)
    g = c.mean(-1, keepdims=True)
    img = np.clip(c * (1 - k) + (g * np.array((.74, .92, 1.16)) + (4, 6, 14)) * k, 0, 255).astype(np.uint8)
    base = np.dstack([img, np.full((H, W), 255, np.uint8)])
    sp = {a: T.spr(f()) for a, f in T.NAT.items()}
    far = {a: T.tint(v[0]) for a, v in sp.items()}
    bake.sort(key=lambda a: a[1] + a[2])
    for a, x, y in bake:
        wet = a in ('reeds', 'lotus')
        px, py = int(round(T.sx(x, y))) - 110, int(round(T.sy(x, y, T.WL if wet else Z(x, y)))) - 176
        over(base, shadow_img(sp[a][1]), px, py)
        over(base, sp[a][0] if wet else far[a], px, py)
        q = sp[a][0][..., 3] > 0
        y0, x0, y1, x1 = max(py, 0), max(px, 0), min(py + 220, H), min(px + 220, W)
        if y1 > y0 and x1 > x0:
            wm[y0:y1, x0:x1] &= ~q[y0 - py:y1 - py, x0 - px:x1 - px]
    lap('bake')
    pal = Image.fromarray(base[..., :3]).quantize(176, dither=0).convert('RGB')
    lap('quant')
    jobs = []
    for j in range(-(-H // CH)):
        for i in range(W // CH):
            f = f'{OUT}/g{i}{j}'
            jobs.append((pal.crop((i * CH, j * CH, (i + 1) * CH, min(H, (j + 1) * CH))), f))
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(lambda a: sheet(*a), jobs))
    n = sum(os.path.getsize(f + '.webp') for _, f in jobs)
    lap('chunks')
    mk = np.zeros((H, W, 4), np.uint8)
    mk[wm] = 255
    sheet(Image.fromarray(mk), OUT + '/water')
    pal.resize((W // 2, H // 2)).save(os.environ.get('PREVIEW', '/dev/null') if 'PREVIEW' in os.environ else os.devnull, 'PNG')
    # ข้อมูลช่อง: . เดินได้  w น้ำ  h เนิน  r ทางลาด  x ผ่านไม่ได้   ช่องที่ผาบังอยู่นับเป็นผ่านไม่ได้
    grid = []
    for ty in range(N):
        row = ''
        for tx in range(N):
            q = [Z(tx + a, ty + b) for a in (.1, .5, .9) for b in (.1, .5, .9)]
            x, y = tx + .5, ty + .5
            u, v = int(T.sx(x, y)), int(T.sy(x, y, max(q[4], T.WL)))
            on = 0 <= u < W and 0 <= v < H
            vis = on and math.hypot(o[v, u, 0] - x, o[v, u, 1] - y) < .7
            r_ = float(rd[int((x - T.LO) * T.RES), int((y - T.LO) * T.RES)])
            onramp = any(abs(x - c[0] + .5) < .9 and c[1] + 1.9 < y < c[1] + 4.3 for c in (HILL, LOOK))
            if not on or not vis or outside(x, y) > .3: a = 'x'
            elif r_ < 0: a = 'w'
            elif max(q) - min(q) > .3: a = 'r' if onramp and .05 < q[4] < 1.05 else '.' if max(q) < .25 else 'x'
            elif .8 < q[4] < 1.2: a = 'h'
            elif q[4] > .3: a = 'x'
            else: a = '.'
            row += a
        grid.append(row)
    ramps = [[round(c[0] - .5, 2), round(c[1] + 2.1, 2)] for c in (HILL, LOOK)]
    json.dump(dict(w=W, h=H, ox=OX, oy=OY, kz=round(T.KZ, 3), ch=CH, n=N, grid=grid, ent=ent, ramps=ramps, water=[]), open(OUT + '/zone.json', 'w'), separators=(',', ':'))
    d = open(OUT + '/zone.json').read()
    os.remove(OUT + '/zone.json')
    open(OUT + '/zone.js', 'w').write('(typeof window!=="undefined"?window:globalThis).MAPDATA=' + d + ';if(typeof module!=="undefined")module.exports=globalThis.MAPDATA;\n')
    print('ground', n // 1024, 'KB', len(ent), 'ent', len(bake), 'bake')
    print('\n'.join(grid))


def plank():
    """สะพานไม้หนึ่งช่อง ทอดตามแกน y"""
    s = Scene()
    for x in (-.34, .34):
        s.cap((x, -.52, .06), (x, .52, .06), .05, 'log')
        for y in (-.36, .36):
            s.cyl((x, y, -.42), (x, y, .3), .042, 'logd')
            s.ell((x, y, .31), .05, 'straw')
    for i in range(7):
        s.box((.012 * (i % 3 - 1), -.44 + i * .147, .125), (.42, .064, .024), 'woodl' if i % 2 else 'wood', rot('z', (i * 37 % 5 - 2) * 1.2))
    return s


def tent(f=None):
    """แคมป์เผ่า: กระโจมผ้าลายริ้ว กองไฟ ฟืน ธงเผ่า"""
    s = Scene()
    s.push((-.3, -.3, 0), rot('z', 45))
    for q in (-1, 1):
        s.box((0, .3 * q, .42), (.62, .03, .52), 'cream', rot('x', 35 * q), r=.02)
        s.box((.0, .315 * q, .42), (.16, .03, .525), 'teal', rot('x', 35 * q), r=.02)
        for x in (-.6, .62):
            s.cap((x, .64 * q, 0), (x, -.07 * q, .96), .028, 'woodl')
    s.cap((-.68, 0, .88), (.7, 0, .88), .03, 'log')
    s.box((-.56, 0, .3), (.02, .3, .3), 'dirt')
    s.box((.1, 0, .05), (.4, .3, .035), 'red')
    s.pop()
    for i in range(7):
        a = i * .898
        s.ell((.5 + math.cos(a) * .2, .5 + math.sin(a) * .2, .04), .062, 'rock')
    s.cap((.38, .4, .06), (.62, .6, .1), .035, 'logd')
    s.cap((.6, .38, .06), (.42, .62, .1), .035, 'logd')
    if f is not None:
        for i in range(3):
            a = i * 2.09 + f * .8
            s.cap((.5 + math.cos(a) * .07, .5 + math.sin(a) * .07, .08), (.5 + math.cos(a) * .04, .5 + math.sin(a) * .04, .26 + .06 * math.sin(f * 1.571 + i * 2)), .07, 'fireE', .015)
        s.cap((.5, .5, .1), (.5 + .03 * math.cos(f * 1.571), .5, .42 + .05 * math.sin(f * 1.571)), .1, 'fireE', .015)
    s.cyl((.78, -.62, 0), (.78, -.62, 1.25), .032, 'logd')
    s.box((.78, -.44, 1.03), (.012, .17, .16), 'teal', r=.003)
    s.ell((.795, -.44, 1.05), (.012, .07, .07), 'cream')
    P.logpile(s, -.62, .72, 2, .24, .07)
    return s


def shrine(on=False):
    """ศาลาธารหมอก: ฐานหินสามชั้น เสาสี่ต้น หลังคาทรงสูง ลูกแก้วกลางศาลา"""
    s = Scene()
    for i, (r, z) in enumerate(((1.5, .09), (1.2, .25), (.95, .4))):
        s.box((0, 0, z), (r, r, .09), 'stonew' if i % 2 else 'stone', r=.03)
    for x in (-.7, .7):
        for y in (-.7, .7):
            s.cyl((x, y, .45), (x, y, 1.55), .085, 'stonew', r=.02)
            s.box((x, y, .54), (.14, .14, .07), 'stone', r=.02)
            s.torus((x, y, 1.42), .09, .03, 'gold' if on else 'stone')
    s.box((0, 0, 1.6), (.86, .86, .07), 'woodd', r=.02)
    s.conv((0, 0, 1.6), [(.72, 0, .69, .8), (-.72, 0, .69, .8), (0, .72, .69, .8), (0, -.72, .69, .8), (0, 0, -1, 0)], 1.3, 'tileT')
    s.cap((0, 0, 2.3), (0, 0, 2.62), .05, 'gold', .012)
    s.cyl((0, 0, .45), (0, 0, .72), .2, 'stone', .13)
    s.ell((0, 0, .96), .2, 'glowE' if on else 'rock')
    s.torus((0, 0, .78), .15, .035, 'gold' if on else 'stone')
    for q in (-1, 1):
        s.cyl((1.32, .95 * q, .1), (1.32, .95 * q, .62), .07, 'stonew')
        s.box((1.32, .95 * q, .7), (.11, .11, .09), 'glowE' if on else 'dark')
        s.conv((1.32, .95 * q, .84), [(.6, 0, .8, .1), (-.6, 0, .8, .1), (0, .6, .8, .1), (0, -.6, .8, .1), (0, 0, -1, .05)], .5, 'stone')
    return s


def chest(op=False):
    s = Scene()
    s.push((0, 0, 0), rot('z', 45))
    s.box((0, 0, .16), (.2, .29, .15), 'wood', r=.02)
    for y in (-.2, .2):
        s.box((0, y, .16), (.215, .03, .16), 'gold', r=.01)
    if op:
        s.box((-.22, 0, .42), (.05, .29, .17), 'woodl', rot('y', -18), r=.03)
        for i in range(7):
            s.ell((math.cos(i * 2.4) * .1, math.sin(i * 1.7) * .19, .32), .062, 'gold')
    else:
        s.push((0, 0, .31), rot('x', 90))
        s.cyl((0, 0, -.29), (0, 0, .29), .2, 'woodl', r=.02)
        for y in (-.2, .2):
            s.cyl((0, 0, y - .03), (0, 0, y + .03), .212, 'gold')
        s.pop()
        s.box((.21, 0, .3), (.03, .06, .07), 'gold', r=.01)
    s.pop()
    return s


def sign():
    s = Scene()
    s.cyl((0, 0, 0), (0, 0, .82), .045, 'log')
    s.push((0, 0, .66), rot('z', 45))
    s.box((.04, .06, 0), (.025, .3, .11), 'woodl', r=.02)
    s.cap((.07, -.12, 0), (.07, .2, 0), .02, 'dark')
    s.cap((.07, .2, 0), (.07, .1, .06), .02, 'dark')
    s.cap((.07, .2, 0), (.07, .1, -.06), .02, 'dark')
    s.pop()
    return s


def berries():
    return P.bush(5, 'leafB', 'red')


def props():
    A = BD.Atlas('things', 1024)
    BD.OUT, keep = OUT, BD.OUT
    q = [('plank', plank, 0, False), ('plank~', plank, 1, False), ('tent', tent, 0, True), ('shrine', shrine, 0, True), ('shrine1', lambda: shrine(True), 0, True),
         ('chest', chest, 0, True), ('chest1', lambda: chest(True), 0, True), ('logs', lambda: (lambda s: (P.logpile(s, 0, 0, 3, .4, .1), s)[1])(Scene()), 0, True), ('sign', sign, 0, True), ('berry', berries, 0, True),
         ('boulder', lambda: P.rock(9, 2.15), 0, True)] + [(f'tent.{f}', (lambda f: lambda: tent(f))(f), 0, True) for f in range(4)]
    for k, f, sw, sd in q:
        sc = f()
        if sw:
            BD.xform(sc, BD.SWAP)
        i, sh = render(sc, 340, 320, 150, 230, clip=sd)
        A.add(k, i, 150, 230)
        if sd and '.' not in k:
            A.add(k + '_s', shadow_img(sh), 150, 230)
    A.save()
    A = BD.Atlas('fight', 1024)
    # ศัตรูและทีมห้าคน ท่าสู้ครบสี่ทิศ ขนาดเดียวกับชาวบ้านในหมู่บ้าน
    for nm, fn in dict(monkey=C.monkey, shroom=C.shroom, toad=C.toad, golem=C.golem).items():
        big = nm == 'golem'
        for d in range(4):
            for an, n in (('idle', 4), ('walk', 6), ('attack', 6), ('hurt', 1), ('ko', 1)):
                if nm == 'monkey' and an in ('walk',):
                    continue
                for f in range(n):
                    w = 220 if big else 110
                    A.add(f'{nm}.{an}.{d}.{f}', C.frame(*fn(C.bodypose(an, f)), d * 90, w, w, w // 2, int(w * .74))[0], w // 2, int(w * .74))
    for job, look in TEAM:
        for d in range(4):
            def go(an, f, p):
                A.add(f'{job}{look}.{an}.{d}.{f}', C.frame(*C.human(job, look, p), d * 90, 120, 110, 60, 80)[0], 60, 80)
            for f in range(4):
                go('bidle', f, C.pose_human('bidle', f, 4))
            for f in range(6):
                go('attack', f, C.pose_attack(job, f))
            go('hurt', 0, dict(lean=-16, al=70, ar=40, blink=True, dx=-.08, wa=-30, tool='weapon', legs=16))
            go('ko', 0, dict(lie=1, al=20, ar=20, blink=True))
    A.save()
    BD.OUT = keep


TEAM = (('scout', 0), ('guard', 1), ('spear', 2), ('sling', 0), ('heal', 1))


if __name__ == '__main__':
    for a in sys.argv[1:] or ['ground', 'props']:
        globals()[a]()
