"""แผนที่เปิดของเกมจริง: หมู่บ้าน ป่าฝั่งใต้ เหว ภูเขา และป่าลึก เป็นภาพผืนเดียว
พิกัดช่อง = พิกัดหมู่บ้านเดิม (terrain.py) ทุกตัว  ส่วนใต้แม่น้ำปั้นด้วย zone.py ในพิกัดโซน = หมู่บ้าน + (2, -14)
รัน: python3 tools/art/world.py [ground] [props]"""
import json, math, os, sys, time
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from numba import njit, prange
from PIL import Image, ImageDraw, ImageFilter
import terrain as T
import zone as Q
import chars as C
from mats import vn, hsh, MAT, t_leaf, t_none
from pix import over, shadow_img, sheet
from sdf import Scene, rot

MAT.update({'ochreF': ('ochre', t_leaf(12, .9), .1, 0), 'ochreD': ('ochre', t_none, -.9, 0), 'spotF': ('hairb', t_none, -.4, 0), 'creamF': ('cream', t_leaf(12, .8), .2, 0)})

OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../world/art'))
os.makedirs(OUT, exist_ok=True)
W, H, OX, OY, N, CH = 2400, 2880, 1344, 262, 96, 480
GN = 140                                                       # ขนาดตาข่ายความสูง (ช่อง) เริ่มที่ T.LO
ZX, ZY = 2, -14
at = lambda d, s: (Q.at(d, s)[0] - ZX, Q.at(d, s)[1] - ZY)     # พิกัดโซน (ซ้ายขวา บนล่างบนจอ) -> ช่องหมู่บ้าน
smooth, fbm = T.smooth, T.fbm

# แม่น้ำใหญ่ไหลต่อลงใต้เป็นขอบตะวันออกของป่าลึก  อีกฝั่งไปได้ด้วยเรือในขั้นถัดไป
RIVER = np.vstack([T.RIVER, [(59, 41.5), (66, 48.5), (73, 56), (81, 65), (90, 75), (100, 86)]])
RW = np.concatenate([T.RW, [2.5, 2.4, 2.6, 2.7, 2.8, 2.8]])
# เหว: คดไปมา มีช่วงแคบสองจุดที่ขนานแกนช่อง สะพานจึงทอดตรง
GORGE = np.array([at(d, s) for d, s in ((-34, 108), (-23, 103), (-17, 106.5), (-13, 103.5), (-8, 98.5), (-3, 100.5), (3, 106), (9, 105), (15, 100.5), (20, 97), (25, 99.5), (30, 103))], float)
GW = np.array([2.2, 2.2, 2.1, 1.15, 1.15, 1.9, 2.4, 2.0, 1.2, 1.25, 1.9, 1.6])
PEAK = at(4, 124)
CAVE, RUIN, DOCK, THIEF, TIGER = at(3, 134), at(-13, 137), at(28, 130), at(-10, 118), at(18, 118)


def south(x, y): return y - np.interp(x, RIVER[:, 0], RIVER[:, 1])


def height():
    T.N = GN
    x, y = Q.coarse()
    hf = np.zeros((GN * T.RES,) * 2, np.float32)
    n = T.HF.shape[0]
    hf[:n, :n] = T.HF
    hf[n:, :n], hf[:n, n:] = T.HF[-1:], T.HF[:, -1:]
    hf = hf[1::Q.K, 1::Q.K]
    main = Q.poly_d(x, y, RIVER, RW)
    zx, zy = x + ZX, y + ZY
    d, s = zx - zy, zx + zy
    h, rd = Q.relief(zx, zy, main, deep=True)
    n1, n2 = fbm(zx * .35, zy * .35), fbm(zx * 1.1 + 9, zy * 1.1)
    w = (n2 - .5) * 2.4
    # ภูเขากลางป่าลึก และสันหินชิดแม่น้ำที่ปิดปลายเหวไว้
    e = 1 - np.hypot((d - 4) / 11.5, (s - 124) / 7.2) + (n1 - .5) * .55 + (n2 - .5) * .1
    m = np.clip(e * 7, 0, 9)
    peak = (np.minimum(m * 2.6, 1.5) + np.clip(m - 1.2, 0, 1) * 1.1 + np.clip(m - 3, 0, 9) * .36) * (.75 + .5 * n1)
    h = np.where(peak > 0, np.maximum(h, peak), h)
    e = np.clip(4.2 - np.hypot(d - 29.5, (s - 100) * .62) + w * .8, 0, 6)
    h = np.where(e > 0, np.maximum(h, np.minimum(e * 3, 1.6) * (.7 + .6 * n1) + np.clip(e - 1.5, 0, 9) * .3), h)
    for c, k in ((at(-3, 111), 1.1), (at(12, 139), 1.2), (at(23, 111), 1.3), (at(-16, 127), 1.5), (at(-5, 141), 1.0), (at(24, 139), 1.2)):
        q = np.clip(k + (n2 - .5) * 1.1 - np.hypot(x - c[0], y - c[1]), 0, 2)
        h = np.where(q > 0, np.maximum(h, np.minimum(q * 3, .75) + np.clip(q - .6, 0, 1) * 1.1), h)
    # ผาที่ชิดแม่น้ำลาดลงหาน้ำ
    h = np.where((main < 1.1) & (h > 0), np.minimum(h, np.clip(main - .15 + (n2 - .5) * .5, 0, 2) * 2.4), h)
    h = np.where(main < 0, -.16 - np.clip(-main, 0, 1) * .8, h)
    # ฝั่งหมู่บ้านใช้ความสูงเดิมทุกจุด  ฝั่งใต้ใกล้น้ำตกคงผาเดิมไว้
    north = south(x, y) < 0
    h = np.where(north, hf, np.where((x < 4) & (rd > .1), np.maximum(h, hf), h))
    rd = np.where(north, main, rd)
    h = np.where((x > 30) & (main < .5) & (h < .6), np.where(main < 0, -.16 - np.clip(-main, 0, 1) * .8, h * smooth(-.02, .5, main) - .16 * smooth(.5, -.02, main)), h)
    # เหว
    gd = np.maximum(Q.poly_d(x, y, GORGE, GW), 1.6 - main)        # หยุดก่อนถึงแม่น้ำ มีผนังหินคั่น
    cut = -np.clip(-gd * 5.5, 0, 3.4) - smooth(.12, -.1, gd) * .1
    h = np.where((gd < .7) & (main > .3), h * smooth(0, .7, gd), h)
    h = np.where(gd < .12, np.minimum(h, 0) * 0 + cut, h)
    return Q.up(h), Q.up(rd), Q.up(gd)


@njit(cache=True, fastmath=True, parallel=True)
def march(h, gd, W, H, OX, OY, KZ, L):
    """เหมือน terrain.march แต่ในเหวไม่มีผิวน้ำ จึงมองลงไปได้ลึก"""
    WL = -.14
    o = np.zeros((H, W, 6), np.float32)
    for v in prange(H):
        for u in range(W):
            d = (u + .5 - OX) / 32
            z = 16.
            wat = 0.
            while True:
                s = (v + .5 - OY + z * KZ) / 16
                x, y = (s + d) / 2, (s - d) / 2
                g = T.samp(h, x, y)
                if g >= z or z < -3.6:
                    break
                if z <= WL and T.samp(gd, x, y) > .3:
                    wat = 1.
                    break
                z -= max(.012, min(.3, (z - g) * .22))
            o[v, u, 0], o[v, u, 1], o[v, u, 2], o[v, u, 3] = x, y, z, wat
            o[v, u, 4] = g
            sh, t = 1., .06
            while t < 9:
                if T.samp(h, x + L[0] * t, y + L[1] * t) > z + .02 + L[2] * t:
                    sh = 0.
                    break
                t += .05 + t * .03
            o[v, u, 5] = sh
    return o


def gorge(img, o):
    """ผนังเหว: ชั้นหินไล่มืดลงจนหายไปในหมอก"""
    x, y, z = (o[..., i].astype(float) for i in range(3))
    m = (o[..., 3] < .5) & (z < -.1)
    x, y, z = x[m], y[m], z[m]
    st = z * 2.6 + fbm(x * 1.2, y * 1.2, 2) * 1.6
    blk = hsh(np.floor(st), np.floor((x - y) * .9 + np.floor(st) * .5), 5)
    t = 4.4 + z * 1.5 + (blk - .5) * 1.6 + (vn(x * 7, y * 7, z * 7) - .5) * 1.5 - np.where(st % 1 < .16, 1.5, 0) + np.where(st % 1 > .84, .7, 0)
    c = T.ROCK[np.clip(t, 0, 6).astype(int)].astype(float) * np.array((.82, .84, 1.0))
    k = smooth(-1.1, -3.1, z + (vn(x * 1.1, y * 1.1, 3.) - .5) * 1.1)[:, None]
    k = np.floor(k * 5 + hsh(np.floor(x * 24), np.floor(y * 24), 4)[:, None] * .5) / 5
    img[m] = np.clip(c * (1 - k) + np.array((62, 92, 122)) * k, 0, 255)
    return img


def outside(x, y):
    """บวก = นอกพื้นที่เดิน ปลูกป่าทึบ  (พิกัดหมู่บ้าน)"""
    if south(x, y) < 0:
        return .6
    zx, zy = x + ZX, y + ZY
    d, s = zx - zy, zx + zy
    w = (vn(zx * .55, zy * .55, 4.) - .5) * 4
    return max(-17.5 - d + w, (d - 23.5 + w) if s < 105 else -9, s - 145 + w)


KEEP = [((c[0] - ZX, c[1] - ZY), r) for c, r in Q.KEEP] + [(CAVE, 3.6), (RUIN, 3.4), (DOCK, 3.6), (THIEF, 4.2), (TIGER, 3.8), (at(-11, 101), 2.2), (at(17, 99), 2.2), ((13.5, 22.5), 2.6)]
KINDS = ['tree1', 'tree2', 'tree3', 'treep', 'bush1', 'bamboo', 'rock1', 'rock3']


def flora(Z, rd, gd):
    r = np.random.RandomState(23)
    g_ = lambda a, x, y: float(a[int(np.clip((x - T.LO) * T.RES, 0, a.shape[0] - 1)), int(np.clip((y - T.LO) * T.RES, 0, a.shape[1] - 1))])
    flat = lambda x, y: abs(Z(x + .25, y) - Z(x - .25, y)) + abs(Z(x, y + .25) - Z(x, y - .25)) < .16
    vill = [(a[1], a[2]) for a in VILL[0]]
    ent, bake, grid = [], [], {}

    def near(x, y, k):
        i, j = int(x // 2), int(y // 2)
        return any(math.hypot(a - x, b - y) < k for q in range(-1, 2) for p in range(-1, 2) for a, b in grid.get((i + q, j + p), ()))

    def add(L, k, x, y, cx=None, cy=None):
        L.append([k, x, y])
        cx, cy = x if cx is None else cx, y if cy is None else cy
        grid.setdefault((int(cx // 2), int(cy // 2)), []).append((cx, cy))
    for x, y in vill:
        add([], '', x, y)
    for k, x, y in VILL[1]:                                    # ป่ารอบหมู่บ้านฝั่งเหนือคงต้นเดิมทุกต้น
        if south(x, y) < 0:
            add(bake, k, x, y)
    for tx in range(N):
        for ty in range(N):
            x, y = tx + .5, ty + .5
            if outside(x, y) > -.4 or g_(rd, x, y) < .55 or g_(gd, x, y) < .8 or not flat(x, y) or abs(Z(x, y)) > .25 or near(x, y, .9) or any(math.hypot(x - c[0], y - c[1]) < k for c, k in KEEP):
                continue
            zx, zy, s = x + ZX, y + ZY, x + y - 12
            f = float(vn(zx * .33, zy * .33, 6.)) * .65 + float(vn(zx * .9, zy * .9, 2.)) * .35
            deep = s > 103
            if r.rand() > smooth(.36 if deep else .42, .62 if deep else .66, f) * .85 + .015:
                continue
            p = [.08, .16, .16, .30, .04, .12, .09, .05] if deep else [.14, .22, .05, .3, .05, .12, .08, .04] if s > 72 else [.33, .26, .13, .02, .1, .08, .05, .03]
            add(ent, str(r.choice(KINDS, p=p)), tx, ty, x, y)
    for _ in range(46000):
        px, py = r.uniform(-50, W + 50), r.uniform(-30, H + 90)
        d, s = (px - OX) / 32, (py - OY) / 16
        x, y = (s + d) / 2, (s - d) / 2
        if g_(rd, x, y) < .4 or g_(gd, x, y) < .5 or not flat(x, y):
            continue
        if south(x, y) < 0:
            if 0 < px - 384 < 1920 and py < 1216 + 60 and x < 32:                   # กรอบภาพหมู่บ้านเดิม ป่าชุดเดิมปลูกไว้แล้ว
                continue
            o = 1.5
        else:
            o = outside(x, y)
        if o < .1 or r.rand() > min(1, .3 + o * .2) or near(x, y, .98 if o > 2 else 1.12):
            continue
        s -= 12
        p = [.06, .2, .16, .4, .02, .1, .04, .02] if s > 103 else [.16, .34, .05, .28, .04, .1, .03, 0] if s > 72 else [.36, .32, .1, .03, .06, .1, .03, 0]
        add(bake, str(r.choice(KINDS, p=p)), x, y)
    for _ in range(5200):
        x, y = r.uniform(-4, 100), r.uniform(8, 90)
        q = g_(rd, x, y)
        if x < 24 and south(x, y) < 3 or math.hypot(x - DOCK[0], y - DOCK[1]) < 5:
            continue
        if -.35 < q < -.05 and not near(x, y, 1.5):
            add(bake, 'reeds', x, y)
        elif -.95 < q < -.55 and r.rand() < .5 and not near(x, y, 1.9):
            add(bake, 'lotus', x, y)
    return ent, bake


VILL = T.scenery(T.HF)                                         # ต้นไม้ของหมู่บ้านเดิม: (ในเขตเล่น วาดโดยเกม, อบลงพื้น)


def mend(img, mask):
    """หลังน้ำตก: ความสูงเก่ากับใหม่ต่อกันไม่สนิท ใช้ภาพพื้นเดิมของหมู่บ้านทับตรงนั้น ขอบเหลื่อมกันแบบจุดเพื่อไม่ให้เห็นรอย"""
    old = os.path.join(os.path.dirname(OUT), '..', 'assets')
    a, w = Image.open(f'{old}/ground.webp').convert('RGB'), Image.open(f'{old}/watermask.webp').convert('RGBA')
    m = Image.new('L', a.size, 0)
    ImageDraw.Draw(m).polygon([(556, 250), (690, 262), (692, 440), (660, 474), (596, 474), (566, 440), (562, 300)], fill=255)
    f = np.asarray(m.filter(ImageFilter.BoxBlur(7))).astype(float) / 255
    r = np.random.default_rng(5).random((a.size[1] // 2, a.size[0] // 2)).repeat(2, 0).repeat(2, 1)
    k, at = Image.fromarray(((f > .25 + r * .5) * 255).astype(np.uint8)), (OX - 960, 0)
    img.paste(a, at, k)
    mask.paste(w, at, k)


def ground():
    t0 = time.time()
    lap = lambda k: print(k, round(time.time() - t0, 1), flush=True)
    h, rd, gd = height()
    T.W, T.H, T.OX, T.OY, T.RD = W, H, OX, OY, rd
    lap('height')
    Z = lambda x, y: float(T.samp(h, x, y))
    o = march(h, gd, W, H, float(OX), float(OY), T.KZ, np.array(T.KEY))
    lap('march')
    img, wm = np.zeros((H, W, 3), np.uint8), np.zeros((H, W), bool)
    for v in range(0, H, 960):                                 # ลงสีทีละแถบ มีขอบซ้อนให้เงาและหญ้าห้อยต่อกันสนิท
        a, b = max(0, v - 60), min(H, v + 1020)
        T.H = b - a
        i, w = T.paint(o[a:b], h)
        img[v:v + 960], wm[v:v + 960] = i[v - a:v - a + 960], w[v - a:v - a + 960]
    T.H = H
    img = gorge(img, o)
    lap('paint')
    ent, bake = flora(Z, rd, gd)
    lap('flora')
    V, U = np.mgrid[0:H, 0:W]
    sv = (V - OY) / 16 - 12 + (vn(U * .02, V * .03, 5.) - .5) * 14
    # ยิ่งลึกยิ่งเย็นและขลัง  พ้นเหวไปแล้วเป็นป่ามืดอมม่วง
    # ฝั่งหมู่บ้านกับอีกฝั่งแม่น้ำใช้สีเดียวกับตำแหน่งบนจอ ภาพจึงไม่มีรอยต่อ
    c = img.astype(np.float32)
    g = c.mean(-1, keepdims=True)
    k = (smooth(66, 92, sv) * .34 * (1 - smooth(98, 112, sv)))[..., None].astype(np.float32)
    c = c * (1 - k) + (g * np.array((.74, .92, 1.16), np.float32) + np.array((4, 6, 14), np.float32)) * k
    k = (smooth(98, 112, sv) * .42)[..., None].astype(np.float32)
    c = c * (1 - k) + (g * np.array((.86, .82, 1.02), np.float32) + np.array((2, 0, 8), np.float32)) * k
    base = np.dstack([np.clip(c, 0, 255).astype(np.uint8), np.full((H, W), 255, np.uint8)])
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
    im = Image.fromarray(base[..., :3])
    mk = np.zeros((H, W, 4), np.uint8)
    mk[wm] = 255
    mk = Image.fromarray(mk)
    mend(im, mk)
    if 'PREVIEW' in os.environ:
        im.resize((W // 2, H // 2)).save(os.environ['PREVIEW'], 'PNG')
        np.savez(os.environ['PREVIEW'] + '.npz', o=o[::4, ::4])
    pal = im.quantize(192, dither=0).convert('RGB')
    jobs = [(pal.crop((i * CH, j * CH, (i + 1) * CH, (j + 1) * CH)), f'{OUT}/g{i}{j}') for j in range(H // CH) for i in range(W // CH)]
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(lambda a: sheet(*a), jobs))
    n = sum(os.path.getsize(f + '.webp') for _, f in jobs)
    lap('chunks')
    sheet(mk, OUT + '/water')
    # ช่อง: . เดินได้  w น้ำ  v เหว  h เนิน  r ทางลาด  x ผ่านไม่ได้   ช่องที่ผาบังอยู่นับเป็นผ่านไม่ได้
    grid, hills = [], [(c[0] - ZX, c[1] - ZY) for c in (Q.HILL, Q.LOOK)]
    vb = {(int(a), int(b)) for k, a, b in VILL[0] if k not in ('reeds', 'lotus')}
    for ty in range(N):
        row = ''
        for tx in range(N):
            q = [Z(tx + a, ty + b) for a in (.1, .5, .9) for b in (.1, .5, .9)]
            x, y = tx + .5, ty + .5
            ij = int((x - T.LO) * T.RES), int((y - T.LO) * T.RES)
            u, v = int(T.sx(x, y)), int(T.sy(x, y, max(q[4], T.WL)))
            on = 0 <= u < W and 0 <= v < H
            vis = on and math.hypot(o[v, u, 0] - x, o[v, u, 1] - y) < .7
            ramp = any(abs(x - c[0] + .5) < .9 and c[1] + 1.9 < y < c[1] + 4.3 for c in hills)
            chasm = sum(a < -.3 for a in q) >= 2 and float(gd[ij]) < .5
            if not on or outside(x, y) > .3 or (tx, ty) in vb: a = 'x'
            elif chasm: a = 'v'
            elif not vis: a = 'x'
            elif float(rd[ij]) < 0: a = 'w'
            elif max(q) - min(q) > .3: a = 'r' if ramp and .05 < q[4] < 1.05 else '.' if max(q) < .25 else 'x'
            elif .8 < q[4] < 1.2: a = 'h'
            elif q[4] > .3: a = 'x'
            else: a = '.'
            row += a
        grid.append(row)
    ramps = [[16.5, 8]] + [[round(c[0] - .5, 2), round(c[1] + 2.1, 2)] for c in hills]
    d = json.dumps(dict(w=W, h=H, ox=OX, oy=OY, kz=round(T.KZ, 3), ch=CH, n=N, grid=grid, ent=ent, ramps=ramps), separators=(',', ':'))
    open(OUT + '/world.js', 'w').write('(typeof window!=="undefined"?window:globalThis).WORLD=' + d + ';if(typeof module!=="undefined")module.exports=globalThis.WORLD;\n')
    print('ground', n // 1024, 'KB', len(ent), 'ent', len(bake), 'bake')


# ---------- ตัวละครและสิ่งของที่เพิ่มในป่าลึก
def tiger(q):
    """เสือลายเมฆ: ตัวเตี้ยยาว หางหนา ลายก้อนเมฆขอบเข้ม  ง้างแล้วหมอบ ตีแล้วโผน"""
    s = Scene()
    k, a, w = q['sq'], q['att'], q['walk']
    low = .10 * max(0, a)
    s.push((q['dx'] * 1.5, 0, q['up']))
    for i, (x, y) in enumerate(((.24, .12), (.24, -.12), (-.27, .12), (-.27, -.12))):
        L = math.sin(w + (0, math.pi, math.pi, 0)[i]) * .13 if w is not None else (-.16 * min(0, a) if i < 2 else .1 * min(0, a))
        z = .16 * max(0, -a) if i < 2 else 0
        s.cap((x, y, .3 - low), (x + L * .9, y * 1.06, .08 + z), .072, 'ochreF', .052)
        s.ell((x + L + .035, y * 1.06, .045 + z), (.07, .055, .045), 'creamF')
        s.torus((x + L * .7, y * 1.05, .15 + z), .056, .016, 'spotF')
    s.ell((-.02, 0, .37 - k * .5 - low), (.38, .165, .155), 'ochreF')
    s.ell((.2, 0, .39 - k * .4 - low), (.18, .175, .165), 'ochreF')
    s.ell((-.02, 0, .28 - k * .5 - low), (.3, .12, .09), 'creamF')
    for x, y, z, r in ((-.24, .13, .43, .06), (-.08, .145, .42, .068), (.09, .15, .43, .06), (-.16, .1, .5, .055), (.02, .09, .515, .06), (.2, .12, .5, .05)):
        for sg in (1, -1):
            s.ell((x, y * sg, z - k * .5 - low), (r, .03, r * .72), 'spotF')
            s.ell((x + .004, (y + .012) * sg, z - k * .5 - low), (r * .6, .03, r * .4), 'ochreD')
    sway = math.sin((w or 0) + a * 1.5) * .12
    pts = [(-.36, 0, .4 - low), (-.52, sway * .4, .34), (-.66, sway, .4), (-.74, sway * 1.4, .56 + .06 * a)]
    for i, (p0, p1) in enumerate(zip(pts, pts[1:])):
        s.cap(p0, p1, .06, 'ochreF', .055)
        m = tuple((u + v) / 2 for u, v in zip(p0, p1))
        s.ell(m, .064, 'spotF')
    s.ell(pts[-1], .06, 'spotF')
    s.push((.42 + .05 * max(0, -a), 0, .5 - k * .4 - low * 1.2))
    s.ell((0, 0, 0), (.165, .165, .145), 'ochreF')
    for sg in (1, -1):
        s.ell((-.05, .115 * sg, .125), (.045, .055, .06), 'ochreF')
        s.ell((-.025, .115 * sg, .125), (.03, .035, .04), 'dark')
        s.ell((.05, .1 * sg, -.045), (.08, .075, .06), 'creamF')
        s.ell((.02, .135 * sg, .0), (.05, .025, .018), 'spotF')
        s.ell((-.02, .06 * sg, .135), (.07, .02, .02), 'spotF')
        s.cap((.145, .04 * sg, -.07), (.15, .04 * sg, -.135), .016, 'eggD', .005)
    s.ell((.1, 0, -.04), (.09, .06, .05), 'creamF')
    s.ell((.18, 0, -.015), (.022, .032, .02), 'pink')
    if a > .3 or a < -.3:
        s.ell((.13, 0, -.1), (.05, .05, .035), 'red')
    s.pop()
    s.pop()
    b = np.array((q['dx'] * 1.5 + .05 * max(0, -a), 0, q['up'] - k * .4 - low * 1.2))
    return s, [(kk, p + b, d) for kk, p, d in C.eyes(.545, .075, .54, (.85, .45, .15), q['blink'])]


def rope(broken=False):
    """สะพานเชือกข้ามเหวหนึ่งช่อง ทอดตามแกน y"""
    s = Scene()
    for x in (-.4, .4):
        s.cap((x, -.52, .1), (x, .52, .1), .026, 'straw')
        for y in (-.5, 0, .5):
            s.cap((x, y, .06), (x, y, .52), .03, 'logd')
        s.cap((x, -.5, .5), (x, 0, .42), .022, 'straw')
        s.cap((x, 0, .42), (x, .5, .5), .022, 'straw')
        s.cap((x, -.25, .1), (x, -.25, .45), .012, 'straw')
        s.cap((x, .25, .1), (x, .25, .45), .012, 'straw')
    for i in range(7):
        s.box((.012 * (i % 3 - 1), -.44 + i * .147, .13), (.4, .06, .022), 'woodl' if i % 2 else 'wood', rot('z', (i * 37 % 5 - 2) * 1.4))
    return s


def stump():
    """หลักสะพานเก่าริมเหว: บอกจุดที่คนเคยข้าม"""
    s = Scene()
    for y, h in ((-.36, .95), (.36, .7)):
        s.cyl((0, y, 0), (.03, y, h), .075, 'logd')
        s.torus((.02, y, h * .6), .08, .025, 'straw')
    s.cap((.02, -.36, .58), (.4, -.5, -.1), .02, 'straw')
    s.cap((.02, .36, .42), (.35, .3, .03), .02, 'straw')
    s.box((.22, .02, .05), (.2, .07, .025), 'woodd', rot('z', 24))
    s.ell((.05, -.05, .04), (.2, .16, .06), 'mossr')
    return s


def cave():
    """ปากถ้ำใต้ภูเขา หันหาผู้ดู"""
    s = Scene()
    s.push((-.35, -.35, 0), rot('z', 45))                         # x = เข้าหาผู้ดู  y = ซ้ายจอ
    for x, y, z, r in ((-.5, -1.15, .5, .8), (-.5, 1.15, .5, .85), (-.6, 0, 1.55, .95), (-.55, -.7, 1.3, .7), (-.55, .75, 1.35, .72), (.1, -1.35, .2, .45), (.12, 1.4, .2, .42)):
        s.ell((x, y, z), (r * .8, r, r * .85), 'rock', amp=.06, freq=4)
    s.ell((.16, 0, .45), (.3, .62, .8), 'dark')
    s.ell((.05, -.4, 1.55), (.5, .5, .18), 'mossr')
    s.ell((0, .6, 1.72), (.5, .42, .16), 'mossr')
    for y, h in ((-.42, .3), (-.2, .2), (.15, .34), (.4, .22)):
        s.cap((.42, y, 1.12 - abs(y) * .4), (.46, y, 1.12 - abs(y) * .4 - h), .07, 'rockw', .012)
    for y, z in ((-.2, .62), (.02, .8), (.22, .5)):                # ตาวาวในความมืด
        for q in (-.035, .035):
            s.ell((.45, y + q, z), .02, 'lampE')
    for a, b, r in ((.55, -.75, .15), (.7, .62, .18), (.62, .85, .1)):
        s.ell((a, b, .06), (r, r, r * .8), 'rockw', amp=.02, freq=8)
    s.pop()
    return s


def oldtower():
    """ซากหอเฝ้าทางของเผ่าเก่า: ครึ่งบนพังลงมา มีตะเกียงค้างอยู่"""
    s = Scene()
    s.box((0, 0, .12), (.85, .85, .13), 'bigbrick')
    s.box((-.1, -.1, .85), (.55, .55, .72), 'brick')
    s.box((-.35, -.35, 1.75), (.3, .3, .3), 'brick')
    s.box((.15, -.45, 1.62), (.2, .2, .12), 'brick', rot('z', 9))
    s.box((.46, -.1, .55), (.03, .2, .36), 'dark')
    s.box((-.1, .46, .95), (.13, .03, .18), 'dark')
    for x, y, a in ((.85, .5, 20), (.6, .95, 50), (1.05, -.3, 70), (.1, 1.05, 10)):
        s.box((x, y, .1), (.17, .13, .1), 'brickw', rot('z', a))
    s.ell((-.1, .1, 1.58), (.42, .4, .09), 'mossr')
    s.ell((.7, .75, .06), (.4, .3, .07), 'mossr')
    s.cap((.45, .45, 1.5), (.52, .5, .4), .03, 'leafA')
    s.cap((.45, .1, 1.55), (.5, .16, .8), .028, 'leafB')
    s.cyl((-.35, -.35, 2.05), (-.35, -.35, 2.3), .06, 'logd')
    s.ell((-.35, -.35, 2.38), .1, 'lampE')
    return s


def olddock():
    """ท่าเรือร้าง: พื้นไม้หัก กับเรือใหญ่ครึ่งลำที่ซ่อมได้ในวันหน้า  ตัวท่ายื่นไปทาง +x"""
    s = Scene()
    for x in (-.7, .1, .9, 1.7):
        for y in (-.45, .45):
            s.cyl((x, y, -.5), (x, y, .34 if (x + y) % 1 > .5 else .5), .055, 'logd')
    for i in range(16):
        if i in (6, 11, 12):
            continue
        s.box((-.78 + i * .165, .02 * (i % 3 - 1), .2 - (.05 if i in (7, 13) else 0)), (.07, .5, .028), 'wood' if i % 3 else 'woodd', rot('z', (i * 53 % 9 - 4) * 1.3))
    s.push((1.0, 1.35, -.1), rot('z', 8) @ rot('x', 12))
    s.ell((0, 0, .16), (1.15, .42, .3), 'log')
    s.ell((0, 0, .34), (.98, .3, .2), 'dark')
    for x in (-.55, -.1, .4):
        s.box((x, 0, .37), (.05, .36, .02), 'woodl')
    s.cap((1.0, 0, .35), (1.42, 0, .78), .07, 'logd', .03)
    s.cap((-1.0, 0, .35), (-1.3, 0, .62), .06, 'logd', .03)
    s.cyl((.12, 0, .3), (.2, .05, 1.3), .04, 'logd')
    s.box((.17, .28, 1.0), (.012, .22, .2), 'cream', rot('x', 10))
    s.pop()
    s.ell((-.6, .3, .25), (.2, .14, .06), 'mossr')
    return s


def props():
    """things = สิ่งของบนแผนที่ (รวมของต้นแบบ)  clash = ทุกตัวละครในท่าสู้ครบสี่ทิศ ขนาดเดียวกับชาวบ้านในหมู่บ้าน"""
    A = Q.BD.Atlas('things', 1024)
    keep, Q.BD.OUT = Q.BD.OUT, OUT
    P = Q.P
    L = [('plank', Q.plank, 0, 0), ('plank~', Q.plank, 1, 0), ('tent', Q.tent, 0, 1), ('shrine', Q.shrine, 0, 1), ('shrine1', lambda: Q.shrine(True), 0, 1), ('chest', Q.chest, 0, 1), ('chest1', lambda: Q.chest(True), 0, 1),
         ('logs', lambda: (lambda s: (P.logpile(s, 0, 0, 3, .4, .1), s)[1])(Scene()), 0, 1), ('sign', Q.sign, 0, 1), ('berry', Q.berries, 0, 1), ('boulder', lambda: P.rock(9, 2.15), 0, 1), ('den', P.den, 0, 1),
         ('rope', rope, 0, 0), ('rope~', rope, 1, 0), ('stump', stump, 0, 1), ('stump~', stump, 1, 1), ('cave', cave, 0, 1), ('tower', oldtower, 0, 1), ('dock', olddock, 0, 0)]
    L += [(f'tent.{f}', (lambda f: lambda: Q.tent(f))(f), 0, 1) for f in range(4)]
    for k, f, sw, sd in L:
        sc = f()
        if sw:
            Q.BD.xform(sc, Q.BD.SWAP)
        i, sh = Q.render(sc, 420, 400, 200, 280, clip=bool(sd))
        A.add(k, i, 200, 280)
        if sd and '.' not in k:
            A.add(k + '_s', shadow_img(sh), 200, 280)
    A.save()
    A = Q.BD.Atlas('clash', 2048)
    pose = lambda fn: lambda an, f: fn(C.bodypose(an, f))
    U = dict(monkey=pose(C.monkey), shroom=pose(C.shroom), toad=pose(C.toad), golem=pose(C.golem), tiger=pose(tiger), bat=pose(C.bat), heron=pose(C.heron), civet=lambda an, f: C.civet(C.civetpose(an, f, bare=True)))
    for nm, fn in U.items():
        w = dict(golem=220, tiger=160, heron=140).get(nm, 110)
        for d in range(4):
            for an, n in (('idle', 4), ('walk', 0 if nm in ('monkey', 'bat') else 6), ('attack', 6), ('hurt', 1), ('ko', 1)) + ((('pack', 4),) if nm == 'civet' else ()):
                for f in range(n):
                    A.add(f'{nm}.{an}.{d}.{f}', C.frame(*fn(an, f), d * 90, w, w, w // 2, int(w * .74), **(dict(scale=Q.BD.S * 1.25) if nm == 'tiger' else {}))[0], w // 2, int(w * .74))
    for job in ('scout', 'guard', 'spear', 'sling', 'heal'):
        for look in range(3):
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
    i, _ = C.frame(*tiger(C.bodypose('idle', 0)), 52, 300, 300, 130, 215, 150, 16)
    Image.fromarray(np.asarray(i)).crop((140, 70, 270, 200)).resize((72, 72), Image.LANCZOS).save(OUT + '/f_tiger.png')
    Q.BD.OUT = keep


if __name__ == '__main__':
    for a in sys.argv[1:] or ['ground', 'props']:
        globals()[a]()
