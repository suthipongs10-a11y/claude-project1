"""Card-cut knights: the card picture is cut into jointed parts (hd_rigs.py), posed at card resolution and only then
reduced to pixels, so the figure in battle is the figure on the card. Sheets are twice as fine as the old ones
(`res: 2` in sprites.json: one sheet pixel = one screen pixel of the 1280x720 battle).

    python3 art/hd_puppet.py parts k001 OUT.png      # the cut parts laid out, for checking a rig
    python3 art/hd_puppet.py build k001 OUTDIR       # sheet + manifest entry

Numpy + Pillow only. Presentation only: frame counts, contact frames and stride equal the old sheets."""
from __future__ import annotations
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw
from hd_rigs import RIGS

HERE = os.path.dirname(os.path.abspath(__file__))
CARDS = os.path.join(HERE, '../game/public/assets/cards')


def dil(m, n=1):
    for _ in range(n):
        d = m.copy(); d[1:] |= m[:-1]; d[:-1] |= m[1:]; d[:, 1:] |= m[:, :-1]; d[:, :-1] |= m[:, 1:]; m = d
    return m


def poly_mask(pts, w, h):
    im = Image.new('1', (w, h)); ImageDraw.Draw(im).polygon([tuple(p) for p in pts], fill=1, outline=1); return np.array(im)


def fill(rgb, known, want):
    """Paint `want & ~known` in from the nearest known pixels, ring by ring."""
    out = rgb.astype(np.float32).copy(); k = known.copy()
    while (want & ~k).any():
        acc = np.zeros_like(out); n = np.zeros(k.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            s = np.roll(np.roll(out, dy, 0), dx, 1); m = np.roll(np.roll(k, dy, 0), dx, 1); acc += s * m[..., None]; n += m
        new = want & ~k & (n > 0)
        if not new.any(): break
        out[new] = acc[new] / n[new][:, None]; k |= new
    return out


def regrade(rgb, crimson):
    """Take the fire light off steel (back to a cool grey) or off the red cloth (orange back to crimson)."""
    f = rgb.astype(np.float32); lum = f @ np.array([.3, .59, .11], np.float32); warm = np.clip((f[..., 0] - f[..., 2] - 26) / 60, 0, 1)
    if crimson: warm = np.clip((f[..., 1] / (f[..., 0] + 1) - 0.36) / 0.2, 0, 1) * (f[..., 0] > 40); to = np.stack([lum * 1.75, lum * .5, lum * .62], 2)
    else:
        red = (f[..., 1] < f[..., 0] * 0.5); warm = np.where(red, 0, warm); to = np.stack([lum * 1.02, lum * .98, lum * 1.04], 2)
    return np.clip(f * (1 - warm[..., None]) + to * warm[..., None], 0, 255).astype(np.uint8)


def hexc(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)


def cloth(col, known, m, ramp):
    """Hidden cloth: vertical folds in the part's own colours instead of smeared pixels."""
    h, w = m.shape; yy, xx = np.mgrid[0:h, 0:w]
    ys = np.where(m.any(1))[0]; t = (yy - ys[0]) / max(1, ys[-1] - ys[0])
    f = np.sin(xx * 0.42 + yy * 0.045 * np.sin(xx * 0.05)) * .6 + np.sin(xx * 0.17 + 1.3) * .4
    c = np.where((f > .38)[..., None], hexc(ramp[2]), np.where((f > -.3)[..., None], hexc(ramp[1]), hexc(ramp[0])))
    c = c * (0.62 + 0.38 * np.clip(t * 1.6, 0, 1))[..., None]
    hid = m & ~known; near = dil(known, 2) & hid
    out = col.copy(); out[hid] = c[hid]; out[near] = (c[near] + col[near]) / 2
    return out


def cut(key):
    R = RIGS[key]
    rgb = np.array(Image.open(os.path.join(CARDS, key.upper() + '.webp')).convert('RGB')); h, w = rgb.shape[:2]
    r, g, b = (rgb[..., i].astype(int) for i in range(3))
    fx = R['fxmask'](r, g, b) if R['fxmask'] else np.zeros((h, w), bool)
    fx = dil(fx, 2)
    bgd = np.abs(rgb.astype(int) - np.array(R['bg'])).max(2) < 15
    masks = {n: poly_mask(p, w, h) for n, p in R['parts']}
    order = [n for n, _ in R['parts']]; out = {}
    for i, n in enumerate(order):
        m = masks[n]
        # card background inside the outline of the polygon: eaten from the polygon edge inwards
        front = np.zeros((h, w), bool)
        for f in order[i + 1:]: front |= masks[f]
        edge = m & dil(~m); eat = edge & bgd & ~front
        while True:
            e2 = dil(eat) & m & bgd & ~front
            if (e2 == eat).all(): break
            eat = e2
        m = m & ~eat
        known = m & ~front
        if n not in R['fxskip']: known &= ~fx
        if not known.any(): raise SystemExit(f'{key}:{n} has no pixels of its own')
        src = rgb
        if n in R.get('steel', ()) or n in R.get('crimson', ()):
            src = regrade(rgb, n in R.get('crimson', ()))
        if n in R.get('clean', ()):   # torn capes: keep the coloured rags, not the shards and armour edges lying over them
            sat = rgb.max(2).astype(int) - rgb.min(2); known &= (sat > 34) & (rgb.max(2) < 176) & ~((r > 150) & (b < 70))
        col = fill(src, known, m)
        if n in R.get('cloth', {}):
            col = cloth(col, known, m, R['cloth'][n])
        out[n] = np.dstack([np.clip(col, 0, 255), m * 255.0]).astype(np.uint8)
    return out


def parts_sheet(key, out):
    ps = cut(key); n = len(ps); cols = 6; W = Image.new('RGB', (cols * 240, -(-n // cols) * 283), (90, 100, 120)); d = ImageDraw.Draw(W)
    for i, (k, a) in enumerate(ps.items()):
        im = Image.fromarray(a); W.paste(im, (i % cols * 240, i // cols * 283), im); d.text((i % cols * 240 + 4, i // cols * 283 + 4), k, fill='yellow')
    W.save(out)


# ------------------------------------------------------------------ posing
def rotm(deg, o):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, o[0] - c * o[0] + s * o[1]], [s, c, o[1] - s * o[0] - c * o[1]], [0, 0, 1]])


def movm(dx, dy): return np.array([[1, 0, dx], [0, 1, dy], [0, 0, 1.]])
def ap(m, p): return (m[0, 0] * p[0] + m[0, 1] * p[1] + m[0, 2], m[1, 0] * p[0] + m[1, 1] * p[1] + m[1, 2])
def angle(a, b): return math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))


PAD = 200   # room around the card while posing


def solve(R, p):
    """Pose -> one matrix per part. Arm and weapon angles are absolute screen angles (0 = forward, 90 = down, 270 = up;
    they may run past 360), everything else is a turn from the card's own pose. Feet are targets (dx, dy, turn)."""
    J = R['joints']; M = {}
    root = movm(p.get('rx', 0), p.get('ry', 0)); hip = R['hip']
    T = root @ rotm(p.get('L', 0), hip); M['torso'] = M['panelB'] = M['panelF'] = M['buckle'] = T
    M['head'] = T @ rotm(p.get('H', 0), R['neck'])
    M['tabard'] = root @ rotm(p.get('L', 0) * .4 + p.get('tab', 0), J['tabard'])
    M['cape'] = M['capeB'] = T @ rotm(p.get('cape', 0), J['cape'])
    if 'capeF' in J: M['capeF'] = T @ rotm(p.get('capeF', p.get('cape', 0) * .5), J['capeF'])
    up0, fo0, sw0 = angle(J['shoulder'], J['elbow']), angle(J['elbow'], J['wrist']), angle(J['grip'], J['tip'])
    A, F, W = p.get('A', up0), p.get('F', fo0), p.get('W', sw0)
    L = p.get('L', 0)
    U = T @ rotm(A - up0 - L, J['shoulder']); M['upperW'] = U
    G = U @ rotm((F - fo0) - (A - up0), J['elbow']); M['foreW'] = G
    M['sword'] = G @ rotm((W - sw0) - (F - fo0), J['grip'])
    turn = ((A - up0 + 180) % 360) - 180
    M['pauld'] = T @ rotm(max(-14, min(26, turn * .22)) + p.get('pd', 0), J['pauld'])
    O = T @ rotm(p.get('O', 0), J['shoulderO']); M['armO'] = M['upperO'] = O
    for s in 'NF':
        h, k, a = J['hip' + s], J['knee' + s], J['ank' + s]; f = p.get('f' + s, (0, 0, 0))
        hw = ap(root @ rotm(L * .25, hip), h); goal = (a[0] + f[0], a[1] + f[1]); l1, l2 = math.dist(h, k), math.dist(k, a)
        d = min(max(math.dist(hw, goal), abs(l1 - l2) + 2), l1 + l2 - .05); base = math.atan2(goal[1] - hw[1], goal[0] - hw[0])
        c = max(-1, min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))); th = base - math.acos(c)      # the knee bends forward
        kn = (hw[0] + math.cos(th) * l1, hw[1] + math.sin(th) * l1); an = (hw[0] + math.cos(base) * d, hw[1] + math.sin(base) * d)
        M['thigh' + s] = movm(hw[0] - h[0], hw[1] - h[1]) @ rotm(math.degrees(th) - angle(h, k), h)
        M['shin' + s] = movm(kn[0] - k[0], kn[1] - k[1]) @ rotm(angle(kn, an) - angle(k, a), k)
        M['foot' + s] = movm(an[0] - a[0], an[1] - a[1]) @ rotm(f[2], a)
    if p.get('B'):
        B = rotm(p['B'], ap(root, hip)); M = {k: B @ v for k, v in M.items()}
    return M


def wave(a, top, amp, ph):
    """Cloth: rows slide sideways, more and more towards the free end."""
    out = np.zeros_like(a); h = a.shape[0]; n = max(1, h - top)
    for y in range(h):
        t = max(0, (y - top) / n); d = int(round(amp * t ** 1.3 * math.sin(ph - t * 3.2))); out[y] = np.roll(a[y], d, 0)
    return out


def paint(parts, R, p, S, cell, piv):
    """Body at final resolution: RGBA with hard edges, no outline yet."""
    M = solve(R, p); sc = 2; W = cell * sc   # sampled at twice the sheet, then reduced
    k = S * sc; acc = Image.new('RGBA', (W, W)); toS = np.array([[k, 0, piv[0] * sc - k * R['ground'][0]], [0, k, piv[1] * sc - k * R['ground'][1]], [0, 0, 1.]])
    order = [n for n, _ in R['parts']]
    if p.get('front'):   # weapon arm swung across: nothing to reorder, it already draws in front
        pass
    for n in order:
        a = parts[n]
        if n.startswith('cape') or n == 'tabard': a = wave(a, int(R['joints'].get('tabard' if n == 'tabard' else ('capeF' if n == 'capeF' and 'capeF' in R['joints'] else 'cape'))[1]), p.get('w', 5) * (.5 if n == 'tabard' else 1), p.get('ph', 0) + (1.4 if n == 'capeF' else 0))
        m = np.linalg.inv(toS @ movm(0, 0) @ M[n]); im = Image.fromarray(a).convert('RGBa')
        im = im.transform((W, W), Image.AFFINE, tuple(m[:2].ravel()), Image.BICUBIC).convert('RGBA'); acc.alpha_composite(im)
    im = acc.convert('RGBa').resize((cell, cell), Image.BOX).convert('RGBA'); a = np.array(im); a[..., 3] = np.where(a[..., 3] > 118, 255, 0)
    pts = {q: ap(toS @ M['sword'], R['joints'][q]) for q in ('grip', 'tip')}
    return a, {q: (v[0] / sc, v[1] / sc) for q, v in pts.items()}


def grade(a, R):
    f = a[..., :3].astype(np.float32); g = R.get('gain', 1.16); lum = f.mean(2, keepdims=True)
    f = lum + (f - lum) * 1.14; f = 255 * (np.clip(f / 255, 0, 1) ** (1 / g)); f = (f - 128) * 1.08 + 130
    a[..., :3] = np.clip(f, 0, 255); return a


# ------------------------------------------------------------------ effects (final resolution, hard pixels)
FX = {'fire': ['#8a2a0c', '#e8781a', '#ffc23c', '#fff3b8'], 'lava': ['#7a1a08', '#e0420e', '#ff962a', '#ffe9a0'], 'shard': ['#5a0f4a', '#c81e6e', '#ff5a96', '#ffd8ea']}


def crescent(d, path, cols, width):
    """A weapon trail along (grip, tip) samples: nested crescents, hot at the edge and growing towards the blade."""
    n = len(path)
    for c, (o0, o1) in zip(cols, ((0.0, 1.0), (0.0, .7), (.02, .42), (.04, .2))):
        out, inn = [], []
        for i, (g, t) in enumerate(path):
            u = i / (n - 1); w = width * (u ** 1.25) * min(1, (1 - u) * 6 + .55)
            pt = lambda q: (t[0] + (g[0] - t[0]) * w * q, t[1] + (g[1] - t[1]) * w * q)
            out.append(pt(o0)); inn.append(pt(o1))
        s = int(n * (0, .12, .28, .45)[cols.index(c)]); d.polygon(out[s:] + inn[s:][::-1], fill=c)


def crystal(d, x, y, r, ang, cols):
    a = math.radians(ang); ux, uy = math.cos(a), math.sin(a); px, py = -uy, ux
    P = lambda u, v: (x + ux * r * u + px * r * v, y + uy * r * u + py * r * v)
    d.polygon([P(1.3, 0), P(0, .5), P(-1.1, 0), P(0, -.5)], fill=cols[1]); d.polygon([P(1.3, 0), P(0, -.5), P(-1.1, 0), P(0, 0)], fill=cols[2])
    d.line([P(1.2, 0), P(-1, 0)], fill=cols[3])


def bolt(d, a, b, seed, cols, amp=6):
    r = np.random.RandomState(seed); n = max(3, int(math.dist(a, b) / 7)); pts = []
    for i in range(n + 1):
        u = i / n; j = 0 if i in (0, n) else r.uniform(-amp, amp); pts.append((a[0] + (b[0] - a[0]) * u + j, a[1] + (b[1] - a[1]) * u + j * .6 * (-1) ** i))
    d.line(pts, fill=cols[1], width=3); d.line(pts, fill=cols[3], width=1)


def ambient(d, R, i, n, S, piv, H, power=1):
    """The card's own light around the standing figure; loops over the row."""
    c = FX[R['fx']]; r = np.random.RandomState(7); x0, y0 = piv
    if R['fx'] == 'fire':
        for j in range(int(9 * power)):
            u = (i / n + r.rand()) % 1; x = x0 + r.uniform(-46, 46) + 4 * math.sin(6.28 * u + j); y = y0 - 8 - u * H * 1.05; s = 2 if u < .55 else 1
            d.rectangle([x, y, x + s - 1, y + s], fill=c[2 if u < .6 else 1])
    elif R['fx'] == 'lava':
        for j in range(int(4 * power)):
            if (i + j * 2) % 3 != 2:
                a = r.uniform(0, 6.28); q = (x0 + math.cos(a) * 68, y0 - H * .5 + math.sin(a) * H * .42); bolt(d, q, (q[0] + r.uniform(-15, 15), q[1] + r.uniform(12, 26)), 31 * j + i, c, 5)
            else: r.rand(4)
    else:
        for j in range(int(7 * power)):
            a = 6.28 * (j / 7 + i / n / 7); q = (x0 + math.cos(a) * (50 + 8 * (j % 3)), y0 - H * .52 + math.sin(a) * H * .46); crystal(d, *q, 5 + (j * 5 % 4), 90 + 40 * math.cos(a) + 20 * j, c)


def impact(d, x, y, r, R, k):
    """The blow lands: ground cracks, a flash ring and thrown pieces; k = 1 at the hit, fading after."""
    c = FX[R['fx']]; rs = np.random.RandomState(3)
    d.ellipse([x - r * 1.5, y - r * .3, x + r * 1.5, y + r * .3], outline=c[1], width=2)
    if k > .6: d.ellipse([x - r, y - r * .2, x + r, y + r * .2], fill=c[2]); d.ellipse([x - r * .6, y - r * .12, x + r * .6, y + r * .12], fill=c[3])
    for j in range(9):
        a = math.pi * (1.06 + .11 * j * 8 / 8 * 1.0); a = math.pi + (j + .5) / 9 * math.pi; L = r * rs.uniform(.7, 1.5) * (1.25 if k > .6 else 1.5)
        b = (x + math.cos(a) * L * 1.2, y + math.sin(a) * L)
        if R['fx'] == 'shard': crystal(d, *b, 4 + 5 * k, math.degrees(a), c)
        elif k > .6: d.polygon([(x + math.cos(a) * r * .3 - 3, y), (x + math.cos(a) * r * .3 + 3, y), b], fill=c[1 + j % 2])
        else: d.rectangle([b[0] - 1, b[1] - 1, b[0] + 2, b[1] + 1], fill=c[1 + j % 2])


def finish(body, under, over, glow=None):
    a = body.copy(); m = a[..., 3] > 0; e = dil(m) & ~m; a[e] = (13, 10, 18, 255)
    out = Image.new('RGBA', (a.shape[1], a.shape[0])); out.alpha_composite(under); out.alpha_composite(Image.fromarray(a)); out.alpha_composite(over); return out


# ------------------------------------------------------------------ the rows
ROWS = [('idle', 6), ('walk', 8), ('attack', 6), ('hit', 4), ('guard', 5), ('death', 6), ('attack2', 6), ('skill', 8), ('cast', 8), ('ult', 6), ('victory', 4), ('kneel', 4), ('rise', 8), ('fall', 3)]


def poses(R):
    J = R['joints']; up0, fo0, sw0 = angle(J['shoulder'], J['elbow']), angle(J['elbow'], J['wrist']), angle(J['grip'], J['tip'])
    st = R['style']; heavy = st != 'sword'; q = R['foot'] / R['scale'] * .46   # stride correction for the figure's size
    wide = dict(fN=(-10, 0, 0), fF=(10, 0, 0)); D = {}
    rest = dict(A=up0 + 9, F=fo0 + 2, W=sw0 + 10, ry=5, L=1, **wide)
    f = lambda b=rest, **k: {**b, **k}
    D['idle'] = [f(ry=5 + 2.2 * math.sin(6.28 * i / 6), L=1 + .8 * math.sin(6.28 * i / 6), H=-1 + 1.2 * math.sin(6.28 * i / 6 - .8), A=up0 + 9 + 2.5 * math.sin(6.28 * i / 6 + .6), W=sw0 + 10 + 3 * math.sin(6.28 * i / 6), O=2.5 * math.sin(6.28 * i / 6), w=6, ph=6.28 * i / 6, amb=1) for i in range(6)]
    w = []
    cx = (J['hipN'][0] + J['hipF'][0]) / 2
    for i in range(8):
        d = {}; 
        for s, o in (('N', 0), ('F', .5)):
            t = (i / 8 + o) % 1; reach = R['reach']
            if t < .5: x, y, r = reach * (1 - 4 * t), 0, (-14 if t < .06 else 0) + (12 if t > .4 else 0)
            else: v = (t - .5) * 2; x, y, r = -reach + 2 * reach * v, -20 * math.sin(math.pi * v), 26 * (1 - v) - 10 * v
            d['f' + s] = (cx + (-5 if s == 'N' else 5) + x - J['ank' + s][0], y, r)
        z = math.cos(4 * math.pi * i / 8)
        w.append(f(**d, ry=R['walkdrop'] + 3.5 * z, L=5, H=-3, A=up0 + 14 + 9 * math.cos(6.28 * i / 8 + 3.14), F=fo0 - 2 + 6 * math.cos(6.28 * i / 8 + 3.14), W=sw0 + 14 + 9 * math.cos(6.28 * i / 8 + 3.14), O=9 * math.cos(6.28 * i / 8), cape=9, w=8, ph=6.28 * i / 8, tab=6 * math.sin(6.28 * i / 8)))
    D['walk'] = w
    lunge = dict(fN=(-26, 0, 8), fF=(34, 0, 0))
    big = 1.25 if heavy else 1
    mace = st == 'mace'
    D['attack'] = [f(A=214, F=262, W=236, L=-7, H=4, rx=-9, ry=8, cape=6, O=14), f(A=244, F=286, W=246, L=-11 * big, H=7, rx=-13, ry=5, cape=10, O=22, fF=(6, -6, -8)),
                   f(A=400 if mace else 376, F=410 if mace else 388, W=426 if mace else 398, L=15 * big, H=-8, rx=20, ry=30 if mace else 20, cape=-12, O=-20, trail=1, hit=mace, **lunge),
                   f(A=403 if mace else 398, F=412 if mace else 410, W=428 if mace else 416, L=17 * big, H=-8, rx=21, ry=32 if mace else 23, cape=-4, O=-22, trail=.5, hit=mace * .5, **lunge),
                   f(A=408, F=398, W=436, L=9, H=-4, rx=12, ry=15, cape=6, O=-8, fN=(-20, 0, 4), fF=(24, 0, 0)), f(A=up0 + 366, F=fo0 + 364, W=sw0 + 366, L=3, rx=3, ry=8, cape=6)]
    D['hit'] = [f(L=-13, H=-14, rx=-10, ry=10, O=-24, A=up0 + 30, F=fo0 + 26, W=sw0 + 34, cape=-14, white=1), f(L=-15, H=-9, rx=-14, ry=12, O=-18, A=up0 + 34, F=fo0 + 30, W=sw0 + 36, cape=-9), f(L=-7, H=-2, rx=-7, ry=9, O=-8, A=up0 + 20, cape=4), f(L=-1, rx=-2, ry=6, cape=5)]
    g = dict(A=52, F=-24, W=-86, L=4, H=3, ry=18, fN=(-22, 0, 4), fF=(20, 0, 0), O=-12)
    D['guard'] = [f(A=84, F=30, W=0, L=1, ry=10), f(**g, spark=1), f(**{**g, 'rx': -5, 'ry': 21}, spark=.5), f(**{**g, 'rx': -3, 'ry': 19}), f(A=90, F=52, W=30, ry=9)]
    D['death'] = [f(L=-15, H=-18, rx=-8, ry=10, O=-26, A=up0 + 40, F=fo0 + 40, W=sw0 + 50, white=1), f(L=8, H=14, ry=44, fN=(-28, 3, 44), fF=(12, 0, 0), A=112, F=120, W=160, cape=4),
                  f(L=-6, H=-10, ry=60, fN=(-34, 6, 68), fF=(12, 0, 0), A=128, F=138, W=172, cape=2), f(H=-8, B=-40, rx=-4, auto=1, O=-20, A=206, F=214, W=222, fF=(16, -16, -10)), f(B=-72, H=4, rx=6, auto=1, O=16, A=246, F=250, W=253, w=3, fF=(6, -10, 0), fN=(4, -4, 10)), f(B=-88, H=4, rx=10, auto=1, O=30, A=264, F=267, W=268, w=2, fF=(-4, -14, 0), fN=(6, 0, 14))]
    D['attack2'] = [f(A=132, F=146, W=160, L=8, H=-4, rx=-6, ry=18, O=10, fN=(-16, 0, 0), fF=(14, 0, 0)), f(A=140, F=164, W=184, L=10, H=-6, rx=-8, ry=24, O=16, cape=8, fN=(-18, 0, 0), fF=(18, 0, 0)),
                    f(A=8, F=-10, W=-24, L=-8, H=4, rx=20, ry=11, O=-26, cape=-12, trail=1, **lunge), f(A=-34, F=-52, W=-70, L=-13, H=7, rx=20, ry=8, O=-30, cape=-4, trail=.5, **lunge), f(A=-20, F=-20, W=-20, L=-4, rx=10, ry=9, O=-12, cape=6, fN=(-18, 0, 0), fF=(20, 0, 0)), f(A=62, F=26, W=58, L=2, rx=2, ry=7)]
    D['skill'] = [f(A=200, F=240, W=226, L=12, H=-4, ry=34, rx=-6, O=18, fN=(-20, 0, 0), fF=(16, 0, 0), gather=1), f(A=236, F=280, W=250, L=-4, ry=-14, O=26, fN=(-22, -14, 30), fF=(12, -30, 14), cape=12, gather=1), f(A=252, F=292, W=258, L=-12 * big, H=6, ry=-20, O=30, fN=(-26, -22, 36), fF=(16, -44, 10), cape=18), f(A=262, F=304, W=268, L=-14 * big, H=6, ry=-14, O=32, fN=(-24, -20, 34), fF=(22, -36, 6), cape=20),
                  f(A=396 if mace else 382, F=406 if mace else 396, W=424 if mace else 408, L=21, H=-12, rx=22, ry=36, O=-26, cape=-18, trail=1.4, hit=1.5, fN=(-36, 0, 16), fF=(38, 0, 0)), f(A=399 if mace else 388, F=409 if mace else 400, W=426 if mace else 412, L=23, H=-12, rx=23, ry=39, O=-28, cape=-6, trail=.6, hit=.8, fN=(-36, 0, 16), fF=(38, 0, 0)), f(A=402, F=394, W=430, L=13, rx=14, ry=22, O=-12, cape=6, fN=(-24, 0, 4), fF=(28, 0, 0)), f(A=up0 + 366, F=fo0 + 364, W=sw0 + 366, L=3, rx=3, ry=8, cape=6)]
    up = dict(A=292, F=278, W=272, L=-4, H=-6, O=-16, cape=9)
    D['cast'] = [f(A=160, F=190, W=200, L=2, ry=9), f(A=230, F=250, W=246, L=-2, ry=10, gather=1), f(**up, ry=8, gather=1), f(**up, ry=9, gather=1.3), f(**{**up, 'L': 5, 'O': -30}, ry=12, ring=1), f(**{**up, 'L': 4, 'O': -28}, ry=12, ring=.6), f(A=236, F=244, W=240, L=1, ry=8), f(A=150, F=140, W=150, ry=6)]
    D['ult'] = [f(A=160, F=200, W=210, L=9, ry=22, gather=1), f(A=236, F=264, W=256, L=-3, ry=14, gather=1.3), *[f(**{**up, 'A': 294 + z}, ry=7 + z, ring=1 if j % 2 else .7, gather=1.3, ph=j * 1.57, w=11, amb=1.6) for j, z in enumerate((0, 1, 2, 1))]]
    D['victory'] = [f(**{**up, 'A': 290 + 2 * z, 'H': -8}, ry=5 + z, ph=j * 1.57, w=7, amb=1) for j, z in enumerate((0, 1, 2, 1))]
    kn = dict(A=30, F=-22, W=88, L=9, H=18, rx=0, ry=60, fN=(-34, 6, 68), fF=(16, 0, 0), O=6)
    D['kneel'] = [f(**{**kn, 'ry': 63, 'L': 17}, cape=-14, hit=1), f(**{**kn, 'ry': 61, 'L': 13}, cape=-4, hit=.5), f(**kn, w=4), f(**{**kn, 'ry': 61}, w=4, ph=1.5)]
    D['rise'] = [f(**kn), f(**{**kn, 'H': -2, 'L': 8}), f(**{**kn, 'ry': 40, 'H': 0, 'fN': (-26, 2, 40)}), f(A=50, F=14, W=90, L=6, ry=20, fN=(-18, 0, 14), fF=(14, 0, 0)), f(A=100, F=96, W=104, ry=6), f(**up, ry=4, amb=1.5, gather=1), f(**up, ry=5, amb=1), f(**up, ry=5, amb=1, ph=1.5)]
    D['fall'] = [f(A=250, F=288, W=256, L=8, H=6, ry=-6, O=24, fN=(-26, -24, 38), fF=(14, -34, 12), cape=26 + 4 * j, w=10, ph=j * 2.1) for j in range(3)]
    return D


def lerp(a, b, u):
    o = {}
    for k in set(a) | set(b):
        x, y = a.get(k, 0 if k not in ('A', 'F', 'W') else None), b.get(k, 0 if k not in ('A', 'F', 'W') else None)
        if x is None: x = y
        if y is None: y = x
        if isinstance(x, tuple) or isinstance(y, tuple): x = x or (0, 0, 0); y = y or (0, 0, 0); o[k] = tuple(p + (q - p) * u for p, q in zip(x, y))
        elif isinstance(x, (int, float)) and isinstance(y, (int, float)): o[k] = x + (y - x) * u
    return o


def build(key, out):
    R = RIGS[key]; S = R['scale']; cell = R.get('cell', 288); piv = R.get('pivot', (132, 252)); parts = cut(key)
    H = (R['ground'][1]) * S; D = poses(R); rows = []
    for name, n in ROWS:
        fr = []
        for i, p in enumerate(D[name]):
            p = dict(p)
            if p.pop('auto', 0):   # lying: rest the lowest pixel on the ground
                a, _ = paint(parts, R, p, S, cell + 0, (piv[0], piv[1] - 60)); y = np.where((a[..., 3] > 0).any(1))[0][-1]; p['ry'] = p.get('ry', 0) + (piv[1] + 1 - 0 - (y + 60)) / S
            a, _ = paint(parts, R, p, S, cell, piv); a = grade(a, R)
            if p.get('white'): m = a[..., 3] > 0; a[m, :3] = (a[m, :3] * .45 + 255 * .55).astype(np.uint8)
            U = Image.new('RGBA', (cell, cell)); d = ImageDraw.Draw(U); O = Image.new('RGBA', (cell, cell)); o = ImageDraw.Draw(O); c = FX[R['fx']]
            if p.get('amb'): ambient(d, R, i, n, S, piv, H, p['amb'])
            if p.get('trail'):
                k = next(j for j in range(i, -1, -1) if D[name][j].get('trail') and not D[name][j - 1].get('trail')); path = []
                P0, P1 = D[name][k - 1], D[name][k]; P2 = D[name][i]
                M = 26
                for u in range(M):
                    v = u / (M - 1); z = lerp(P0, P1, v) if i == k else (lerp(P0, P1, .45 + 1.1 * v) if v < .5 else lerp(P1, P2, (v - .5) * 2))
                    m = solve(R, z)['sword']; tr = lambda q: ((ap(m, R['joints'][q])[0] - R['ground'][0]) * S + piv[0], (ap(m, R['joints'][q])[1] - R['ground'][1]) * S + piv[1]); path.append((tr('grip'), tr('tip')))
                wd = (.62 if i == k else .3) * R.get('trailw', 1)
                crescent(d, path, c if i == k else c[:3], wd)
                r = np.random.RandomState(i * 9 + 1)
                for j in range(16):
                    g, t = path[r.randint(5, M)]; e = r.uniform(-.16, .3); x, y = t[0] + (t[0] - g[0]) * e + r.uniform(-4, 4), t[1] + (t[1] - g[1]) * e + r.uniform(-4, 4)
                    if R['fx'] == 'shard' and j % 2: crystal(o, x, y, r.uniform(3, 7), r.uniform(0, 360), c)
                    else: z = r.randint(1, 3); o.rectangle([x, y, x + z, y + z - 1], fill=c[r.randint(1, 4)])
            if p.get('hit'):
                m = solve(R, p)['sword']; tx = (ap(m, R['joints']['tip'])[0] - R['ground'][0]) * S + piv[0]; impact(d, min(tx, cell - 34), piv[1] - 1, 17 * (1.35 if p['hit'] > 1.2 else 1), R, p['hit'])
            if p.get('gather'):
                r = np.random.RandomState(i + 40); m = solve(R, p)['sword']; q = ap(m, R['joints']['tip']); x0, y0 = (q[0] - R['ground'][0]) * S + piv[0], (q[1] - R['ground'][1]) * S + piv[1]
                for j in range(int(12 * p['gather'])):
                    a0 = r.uniform(0, 6.28); L0 = r.uniform(8, 26); x, y = x0 + math.cos(a0) * L0, y0 + math.sin(a0) * L0; o.line([x, y, x + (x0 - x) * .3, y + (y0 - y) * .3], fill=c[r.randint(1, 4)])
                o.ellipse([x0 - 3, y0 - 3, x0 + 3, y0 + 3], fill=c[2]); o.ellipse([x0 - 1, y0 - 1, x0 + 1, y0 + 1], fill=c[3])
            if p.get('ring'):
                rr = 50 + 16 * (1 - p['ring']); d.ellipse([piv[0] - rr, piv[1] - rr * .3, piv[0] + rr, piv[1] + rr * .3], outline=c[2], width=2); d.ellipse([piv[0] - rr * .8, piv[1] - rr * .24, piv[0] + rr * .8, piv[1] + rr * .24], outline=c[1], width=1)
                r = np.random.RandomState(i + 5)
                for j in range(14):
                    x = piv[0] + r.uniform(-rr, rr); y = piv[1] - r.uniform(0, 70); d.line([x, y, x, y - r.uniform(5, 16)], fill=c[r.randint(1, 4)])
            if p.get('spark'):
                m = solve(R, p)['sword']; g, t = ap(m, R['joints']['grip']), ap(m, R['joints']['tip']); x0, y0 = ((g[0] + t[0]) / 2 - R['ground'][0]) * S + piv[0] + 6, ((g[1] + t[1]) / 2 - R['ground'][1]) * S + piv[1]
                for j in range(8): a0 = .785 * j; L0 = (18 if j % 2 else 11) * p['spark']; o.line([x0 + math.cos(a0) * 3, y0 + math.sin(a0) * 3, x0 + math.cos(a0) * L0, y0 + math.sin(a0) * L0], fill=c[3 - j % 2])
            fr.append(finish(a, U, O))
        rows.append(fr)
    cols = max(len(r) for r in rows); sh = Image.new('RGBA', (cols * cell, len(rows) * cell))
    for y, r in enumerate(rows):
        for x, im in enumerate(r): sh.paste(im, (x * cell, y * cell))
    A = np.array(sh); al = A[..., 3] > 0; q = Image.fromarray(A[al][None, :, :3]).quantize(96, Image.Quantize.MEDIANCUT, dither=0).convert('RGB'); A[al, :3] = np.array(q)[0]; A[~al] = 0; A[al, 3] = 255
    os.makedirs(out, exist_ok=True); f = os.path.join(out, f'knight_{key}_base.webp'); Image.fromarray(A).save(f, lossless=True, quality=100, method=6)
    meta = dict(cell=cell, pivot=list(piv), res=2); json.dump(meta, open(os.path.join(out, f'{key}.json'), 'w')); print(key, A.shape, os.path.getsize(f) // 1024, 'KB'); return A, cell


if __name__ == '__main__':
    if sys.argv[1] == 'parts': parts_sheet(sys.argv[2], sys.argv[3])
    elif sys.argv[1] == 'build': build(sys.argv[2], sys.argv[3])
