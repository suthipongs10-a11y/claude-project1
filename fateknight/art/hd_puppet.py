"""Card-cut knights: the card picture is cut into jointed parts (hd_rigs.py), posed at card resolution and only then
reduced to pixels, so the figure in battle is the figure on the card. Sheets are twice as fine as the old ones
(`res: 2` in sprites.json: one sheet pixel = one screen pixel of the 1280x720 battle).

    python3 art/hd_puppet.py grid  k002 OUT.png      # the card enlarged with a coordinate grid, for writing a rig
    python3 art/hd_puppet.py check k002 OUT.png      # outlines on the card, cut parts and key poses in one picture
    python3 art/hd_puppet.py build k002 OUTDIR       # sheet (+ kNNN.json: cell, pivot, res, stride)

Rigs: art/rigs/kNNN.json (format: art/rigs/README.md); K001, K150, K171 are the first samples in hd_rigs.py.

Numpy + Pillow only. Presentation only: frame counts, contact frames and stride equal the old sheets."""
from __future__ import annotations
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw
from hd_rigs import RIGS as LEGACY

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


FIXED = dict(FX_KINDS=('fire', 'lava', 'shard', 'spark', 'leaf', 'wind', 'rune', 'drop'), MOVES=('swing', 'heavy', 'two', 'spear', 'aim', 'staff', 'cast', 'fist', 'dual'))
CACHE = {}


def load(key):
    """A rig ready for use: legs and the weapon arm split at their joints, scale and ground worked out."""
    if key in CACHE: return CACHE[key]
    f = os.path.join(HERE, 'rigs', key + '.json')
    if os.path.exists(f):
        R = json.load(open(f)); R['key'] = key; J = R['joints'] = {k: tuple(v) for k, v in R['joints'].items()}
        if R.get('move', 'swing') not in FIXED['MOVES']: raise SystemExit(f"{key}: move must be one of {FIXED['MOVES']}")
        if R.get('fx', 'spark') not in FIXED['FX_KINDS']: raise SystemExit(f"{key}: fx must be one of {FIXED['FX_KINDS']}")
        miss = [k for k in ('neck', 'hip', 'shoulder', 'grip', 'tip') if k not in J]
        if miss: raise SystemExit(f'{key}: joints missing {miss}')
        R['parts'] = [(n, [tuple(q) for q in pts]) for n, pts in R['parts']]; R['neck'] = J['neck']; R['hip'] = J['hip']
        J.setdefault('shoulderO', (2 * R['neck'][0] - J['shoulder'][0], J['shoulder'][1])); J.setdefault('cape', R['neck']); J.setdefault('tabard', R['hip']); J.setdefault('pauld', J['shoulder'])
        R['rigid'] = 'elbow' not in J
        if R['rigid']: mid = tuple((a + b) / 2 for a, b in zip(J['shoulder'], J['grip'])); J['elbow'] = mid; J['wrist'] = J['grip']
        J.setdefault('wrist', J['grip'])
        for s in 'NF':
            if 'ank' + s in J: J.setdefault('hip' + s, R['hip']); J.setdefault('knee' + s, tuple((a + b) / 2 for a, b in zip(J['hip' + s], J['ank' + s])))
        if 'twin' in R:      # the other leg is hidden on the card: a darker copy of the one that shows, [dx, dy] away
            for q in ('hip', 'knee', 'ank'):
                if q + 'N' in J: J[q + 'F'] = (J[q + 'N'][0] + R['twin'][0], J[q + 'N'][1] + R['twin'][1])
        P = dict(R['parts']); feet = [y for n, pts in R['parts'] if n[:3] in ('leg', 'foo') for _, y in pts] or [y for n, pts in R['parts'] if n.startswith(('skirt', 'torso')) for _, y in pts]
        top = min(y for _, y in P['head']) + R.get('crest', 0); gy = min(283, max(feet)) - 1; an = [J['ank' + s][0] for s in 'NF' if 'ank' + s in J] or [R['hip'][0]]
        gx = sum(an) / len(an)
        if 'ground' in R: gx, gy = R['ground']      # riders, floating figures: the point that stands on the pivot
        R['ground'] = (gx, gy); R['scale'] = 120 * R.get('bulk', 1) / (gy - top)
        R.setdefault('gain', 1.2); R.get('robe') and (R.setdefault('dip', .45), R.setdefault('reach', 19.3 / R['scale'] * .55), R.setdefault('step', .5)); g = hexc(R.get('glow', '#ffd060')); wh = np.array([255, 255, 255.])
        R['cols'] = ['#%02x%02x%02x' % tuple(int(v) for v in c) for c in (g * .5, g * .92, g * .6 + wh * .4, g * .2 + wh * .8)]
    else:
        R = dict(LEGACY[key]); R['key'] = key; R['parts'] = [('weapon' if n == 'sword' else n, q) for n, q in R['parts']]; R['move'] = {'mace': 'heavy'}.get(R['style'], 'swing'); R['cols'] = FX[R['fx']]; R['rigid'] = False
        for f in ('fxskip', 'steel', 'crimson', 'clean'): R[f] = ['weapon' if n == 'sword' else n for n in R.get(f, ())]
        R['old'] = True
    R['k'] = .46 / R['scale']; R['attach'] = R.get('attach', {}); CACHE[key] = R; return R


def pieces(R, w, h):
    """[(piece, mask, family)] back to front. A limb polygon becomes its segments, overlapping round the joints."""
    J = R['joints']; yy, xx = np.mgrid[0:h, 0:w]; out = []
    unit = lambda a, b: ((b[0] - a[0]) / (math.dist(a, b) or 1), (b[1] - a[1]) / (math.dist(a, b) or 1))
    def past(m, j, d): return m & ((xx - j[0]) * d[0] + (yy - j[1]) * d[1] > 0)
    def disc(m, j, r): return m & ((xx - j[0]) ** 2 + (yy - j[1]) ** 2 < r * r)
    for n, pts in R['parts']:
        m = poly_mask(pts, w, h)
        if n in ('legN', 'legF'):
            s = n[3]; H, K, A = J['hip' + s], J['knee' + s], J['ank' + s]; u, v = unit(H, K), unit(K, A); r = .2 * math.dist(H, K) + 3
            low = past(m, K, (u[0] + v[0], u[1] + v[1])); foot = low & (yy > A[1] - 1); shin = low & ~foot
            out += [('foot' + s, foot | disc(m, A, r * .55), n), ('shin' + s, shin | disc(m, K, r), n), ('thigh' + s, (m & ~low) | disc(m, K, r), n)]
        elif n == 'armW' and not R['rigid']:
            S0, E, W = J['shoulder'], J['elbow'], J['wrist']; u, v = unit(S0, E), unit(E, W); r = .2 * math.dist(S0, E) + 3
            low = past(m, E, (u[0] + v[0], u[1] + v[1])); out += [('foreW', low | disc(m, E, r), n), ('upperW', (m & ~low) | disc(m, E, r), n)]
        else: out.append((n, m, n))
    return out


def base(R, n):
    """What a piece moves with."""
    if n in R['attach']: return R['attach'][n]
    for p in ('cape', 'back', 'skirt', 'tabard', 'off', 'weapon', 'head', 'pauld', 'handW'):
        if n.startswith(p): return p
    return n


def autoramp(rgb, known):
    px = rgb[known].astype(np.float32); l = px.mean(1); q = np.quantile(l, (.12, .45, .8)); return ['#%02x%02x%02x' % tuple(int(v) for v in px[np.argsort(np.abs(l - t))[:max(6, len(l) // 12)]].mean(0)) for t in q]


def glowmask(rgb, hx):
    f = rgb.astype(np.float32); g = hexc(hx); mx, mn = f.max(2), f.min(2); v = (f - mn[..., None]) / (mx - mn + 1)[..., None]; gv = (g - g.min()) / (g.max() - g.min() + 1)
    return (mx > 120) & (mx - mn > 60) & (np.abs(v - gv).sum(2) < .55)


def cut(key):
    R = load(key)
    rgb = np.array(Image.open(os.path.join(CARDS, key.upper() + '.webp')).convert('RGB')); h, w = rgb.shape[:2]
    r, g, b = (rgb[..., i].astype(int) for i in range(3)); old = R.get('old')
    if old: fx = dil(R['fxmask'](r, g, b), 2) if R['fxmask'] else np.zeros((h, w), bool); bg = R['bg']
    else: fx = dil(glowmask(rgb, R.get('glow', '#ffd060')), 1); bg = np.median(np.concatenate([rgb[:14, :14].reshape(-1, 3), rgb[:14, -14:].reshape(-1, 3)]), 0)
    bgd = np.abs(rgb.astype(int) - np.array(bg).astype(int)).max(2) < 15; clean = R.get('clean', ())
    P = pieces(R, w, h); out = {}
    for i, (n, m, fam) in enumerate(P):
        front = np.zeros((h, w), bool)
        for _, q, f2 in P[i + 1:]:
            if f2 != fam: front |= q
        gone = bgd if old or fam not in clean or not fam.startswith(('cape', 'skirt', 'tabard')) else bgd | fx      # card background (and stray light) is eaten from the polygon edge inwards
        edge = m & dil(~m); eat = edge & gone & ~front
        if fam in R.get('solid', ()): eat &= False
        while fam not in R.get('solid', ()):
            e2 = dil(eat) & m & gone & ~front
            if (e2 == eat).all(): break
            eat = e2
        m = m & ~eat; known = m & ~front
        if (n not in R['fxskip']) if old else (fam in clean): known &= ~fx
        if R.get('robe') and fam in ('legN', 'legF') and (m & ~front).sum() > 30: m = m & dil(known, 5)   # under a long skirt: no more leg than shows
        if fam in R.get('erase', {}): known &= ~poly_mask(R['erase'][fam], w, h)
        if known.sum() < 12:
            known = m & ~front if (m & ~front).sum() >= 12 else m
        if not m.any(): raise SystemExit(f'{key}:{n} is empty')
        src = regrade(rgb, n in R['crimson']) if old and (n in R['steel'] or n in R['crimson']) else rgb
        if not old and fam in clean and not fam.startswith(('cape', 'skirt', 'tabard')):   # light still lying on armour: its shape stays, its colour goes
            f = rgb.astype(np.float32); gl = hexc(R.get('glow', '#ffd060')); mx, mn = f.max(2), f.min(2); v = (f - mn[..., None]) / (mx - mn + 1)[..., None]; gv = (gl - gl.min()) / (gl.max() - gl.min() + 1)
            tinted = known & (mx - mn > 22) & (np.abs(v - gv).sum(2) < .75); rest = known & ~tinted
            if tinted.any() and rest.sum() > 30: md = f[rest].mean(0); src = rgb.copy(); src[tinted] = np.clip(f[tinted].mean(1)[:, None] * md / md.mean() * .9, 0, 255)
        if old and n in R['clean']:   # torn capes: keep the coloured rags, not the shards and armour edges lying over them
            sat = rgb.max(2).astype(int) - rgb.min(2); known &= (sat > 34) & (rgb.max(2) < 176) & ~((r > 150) & (b < 70))
        col = fill(src, known, m); ramp = R.get('cloth', {}).get(n)
        if not old and fam.startswith(('cape', 'skirt')) and known.sum() > 40 and (m & ~known).sum() > 60: ramp = autoramp(rgb, known)
        if ramp: col = cloth(col, known, m, ramp)
        out[n] = np.dstack([np.clip(col, 0, 255), m * 255.0]).astype(np.uint8)
    if 'twin' in R:
        dx, dy = R['twin']; tw = {}
        for n in [q for q in out if q[:-1] in ('thigh', 'shin', 'foot') and q[-1] == 'N']:
            im = Image.new('RGBA', (w + max(0, dx), h)); im.paste(Image.fromarray(out[n]), (dx, dy)); a = np.array(im); a[..., :3] = (a[..., :3] * .68).astype(np.uint8); tw[n[:-1] + 'F'] = a
        out = {**{k: v for k, v in out.items() if k.startswith(('cape', 'back'))}, **tw, **{k: v for k, v in out.items() if not k.startswith(('cape', 'back'))}}
    return out


def parts_sheet(key):
    ps = cut(key); n = len(ps); cols = 7; W = Image.new('RGB', (cols * 240, -(-n // cols) * 283), (90, 100, 120)); d = ImageDraw.Draw(W)
    for i, (k, a) in enumerate(ps.items()):
        im = Image.fromarray(a); W.paste(im, (i % cols * 240, i // cols * 283), im); d.text((i % cols * 240 + 4, i // cols * 283 + 4), k, fill='yellow')
    return W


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
    J = R['joints']; M = {}; k0 = R['k']
    root = movm(p.get('rx', 0) * k0, p.get('ry', 0) * k0 * R.get('dip', 1)); hip = R['hip']; L = p.get('L', 0) * R.get('lean', 1)
    T = root @ rotm(L, hip); M['torso'] = M['panelB'] = M['panelF'] = M['buckle'] = T; M['root'] = root
    M['back'] = T @ rotm(p.get('cape', 0) * .25 + 2.5 * math.sin(p.get('ph', 0)), J.get('back', R['neck']))
    M['head'] = T @ rotm(p.get('H', 0), R['neck'])
    M['tabard'] = root @ rotm(L * .4 + p.get('tab', 0), J['tabard']); M['skirt'] = root @ rotm(L * .3 + p.get('tab', 0) * .4, hip)
    M['cape'] = M['capeB'] = T @ rotm(p.get('cape', 0), J['cape'])
    if 'capeF' in J: M['capeF'] = T @ rotm(p.get('capeF', p.get('cape', 0) * .5), J['capeF'])
    up0, fo0, sw0 = angle(J['shoulder'], J['elbow']), angle(J['elbow'], J['wrist']), angle(J['grip'], J['tip'])
    A, F, W = p.get('A', up0), p.get('F', fo0), p.get('W', sw0); gx, gy = p.get('G', (0, 0))
    U = movm(gx * k0, gy * k0) @ T @ rotm(A - up0 - L, J['shoulder']); M['upperW'] = M['armW'] = U
    G = U @ rotm((F - fo0) - (A - up0), J['elbow']) if not R['rigid'] else U; M['foreW'] = M['handW'] = G
    M['weapon'] = G @ rotm((W - sw0) - ((F - fo0) if not R['rigid'] else (A - up0)), J['grip'])
    turn = ((A - up0 + 180) % 360) - 180
    M['pauld'] = T @ rotm((max(-14, min(26, turn * .22)) if not R['rigid'] else 0) + p.get('pd', 0), J['pauld'])
    ox, oy = p.get('OG', (0, 0)); O = movm(ox * k0, oy * k0) @ T @ rotm(p.get('O', 0), J['shoulderO']); M['armO'] = M['upperO'] = O
    M['off'] = O @ rotm(p.get('OW', 0 if R.get('move') == 'dual' else -.65 * p.get('O', 0)), J['gripO']) if 'gripO' in J else O
    for s in 'NF':
        if 'ank' + s not in J: continue
        h, k, a = J['hip' + s], J['knee' + s], J['ank' + s]; f = p.get('f' + s, (0, 0, 0)); rb = .35 if R.get('robe') else 1; f = (f[0] * k0 * rb, f[1] * k0 * (.6 if rb < 1 else 1), f[2] * (.6 if rb < 1 else 1)) if not p.get('abs') else f
        hw = ap(root @ rotm(L * .25, hip), h); goal = (a[0] + f[0], a[1] + f[1]); l1, l2 = math.dist(h, k), math.dist(k, a)
        d = min(max(math.dist(hw, goal), abs(l1 - l2) + 2), l1 + l2 - .05); base_ = math.atan2(goal[1] - hw[1], goal[0] - hw[0])
        c = max(-1, min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))); side = 1
        th = base_ - side * math.acos(c)      # the knee bends forward
        kn = (hw[0] + math.cos(th) * l1, hw[1] + math.sin(th) * l1); an = (hw[0] + math.cos(base_) * d, hw[1] + math.sin(base_) * d)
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
    k = S * sc; acc = Image.new('RGBA', (W, W)); toS = np.array([[k, 0, piv[0] * sc - k * R['ground'][0]], [0, k, piv[1] * sc - k * R['ground'][1]], [0, 0, 1.]]); J = R['joints']
    for n, a in parts.items():
        b = base(R, n)
        if b not in M: raise SystemExit(f"{R['key']}: part '{n}' has nothing to move with (attach it, or give its joints)")
        if b.startswith('cape') or b in ('tabard', 'skirt'):
            top = J.get('capeF' if n == 'capeF' and 'capeF' in J else 'cape' if b.startswith('cape') else b, R['hip'])[1]
            a = wave(a, int(top), p.get('w', 5) * (1 if b.startswith('cape') else .5), p.get('ph', 0) + (1.4 if n in ('capeF', 'skirt') else 0))
        al = a[..., 3] > 0; ys, xs = np.where(al.any(1))[0], np.where(al.any(0))[0]
        if not len(ys): continue
        x0, y0, x1, y1 = max(0, xs[0] - 2), max(0, ys[0] - 2), xs[-1] + 3, ys[-1] + 3; m = toS @ M[b]
        c = [ap(m, q) for q in ((x0, y0), (x1, y0), (x0, y1), (x1, y1))]; X0, Y0 = max(0, int(min(q[0] for q in c)) - 2), max(0, int(min(q[1] for q in c)) - 2); X1, Y1 = min(W, int(max(q[0] for q in c)) + 3), min(W, int(max(q[1] for q in c)) + 3)
        if X1 <= X0 or Y1 <= Y0: continue
        inv = np.linalg.inv(movm(-X0, -Y0) @ m @ movm(x0, y0)); im = Image.fromarray(a[y0:y1, x0:x1]).convert('RGBa')
        im = im.transform((X1 - X0, Y1 - Y0), Image.AFFINE, tuple(inv[:2].ravel()), Image.BICUBIC).convert('RGBA'); acc.alpha_composite(im, (X0, Y0))
    im = acc.convert('RGBa').resize((cell, cell), Image.BOX).convert('RGBA'); a = np.array(im); a[..., 3] = np.where(a[..., 3] > 118, 255, 0)
    return a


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


def glyph(d, kind, x, y, s, c, ph):
    x, y = round(x), round(y)
    if kind == 'spark': d.line([x - s, y, x + s, y], fill=c[2]); d.line([x, y - s, x, y + s], fill=c[2]); d.point((x, y), fill=c[3])
    elif kind == 'leaf': a = ph * 5; d.polygon([(x - s * 1.4 * math.cos(a), y - s * .8), (x + s * .5, y - s * .6), (x + s * 1.4 * math.cos(a), y + s * .8), (x - s * .5, y + s * .6)], fill=c[1]); d.line([x - s * math.cos(a), y - s * .5, x + s * math.cos(a), y + s * .5], fill=c[2])
    elif kind == 'rune': d.rectangle([x - s, y - s, x + s, y + s], outline=c[1]); d.point((x, y), fill=c[3])
    elif kind == 'drop': d.ellipse([x - s * .7, y - s * .7, x + s * .7, y + s * .7], outline=c[2]); d.point((x - 1, y - 1), fill=c[3])
    else: d.rectangle([x, y, x + s - 1, y + s], fill=c[2])


def ambient(d, R, i, n, S, piv, H, power=1):
    """The card's own light around the standing figure; loops over the row."""
    c = R['cols']; r = np.random.RandomState(7); x0, y0 = piv; k = R['fx']
    if k == 'fire':
        for j in range(int(9 * power)):
            u = (i / n + r.rand()) % 1; x = x0 + r.uniform(-46, 46) + 4 * math.sin(6.28 * u + j); y = y0 - 8 - u * H * 1.05; s = 2 if u < .55 else 1
            d.rectangle([x, y, x + s - 1, y + s], fill=c[2 if u < .6 else 1])
    elif k == 'lava':
        for j in range(int(4 * power)):
            if (i + j * 2) % 3 != 2:
                a = r.uniform(0, 6.28); q = (x0 + math.cos(a) * 68, y0 - H * .5 + math.sin(a) * H * .42); bolt(d, q, (q[0] + r.uniform(-15, 15), q[1] + r.uniform(12, 26)), 31 * j + i, c, 5)
            else: r.rand(4)
    elif k == 'shard':
        for j in range(int(7 * power)):
            a = 6.28 * (j / 7 + i / n / 7); q = (x0 + math.cos(a) * (50 + 8 * (j % 3)), y0 - H * .52 + math.sin(a) * H * .46); crystal(d, *q, 5 + (j * 5 % 4), 90 + 40 * math.cos(a) + 20 * j, c)
    elif k == 'wind':
        for j in range(int(3 * power)):
            a0 = 360 * (i / n + j / 3); y = y0 - H * (.18 + .3 * j); rx = 46 + 6 * j; d.arc([x0 - rx, y - 9, x0 + rx, y + 9], a0, a0 + 95, fill=c[1], width=2); d.arc([x0 - rx, y - 9, x0 + rx, y + 9], a0 + 45, a0 + 95, fill=c[3], width=1)
    else:
        for j in range(int(7 * power)):
            u = (i / n + r.rand()) % 1; x = x0 + r.uniform(-54, 54) + 5 * math.sin(6.28 * u + j); y = y0 - 6 - u * H * 1.02; s = 2 + (j % 2) if .12 < u < .8 else 1
            glyph(d, k, x, y, s, c, u)


def impact(d, x, y, r, R, k):
    """The blow lands: ground cracks, a flash ring and thrown pieces; k = 1 at the hit, fading after."""
    c = R['cols']; rs = np.random.RandomState(3)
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


def norm(a): return (a + 180) % 360 - 180


def arms(R):
    """Named positions of the weapon arm for each way of fighting -> dict(A, F, W[, G])."""
    J = R['joints']; up0, fo0, sw0 = angle(J['shoulder'], J['elbow']), angle(J['elbow'], J['wrist']), angle(J['grip'], J['tip']); mv = R['move']; rg = R['rigid']
    ab = lambda A, F, W, G=(0, 0): dict(A=A, F=F, W=W, G=G)
    def turn(D, a=.6, G=(0, 0)): return ab(up0 + D * a, fo0 + D * a, sw0 + D, G)      # both hands on it: the arms follow part of the way
    P = dict(rest=turn(0), mid=turn(0), limp=ab(256, 258, 260) if not rg else turn(20, .5))
    if rg and mv in ('swing', 'heavy', 'two', 'dual'):
        w = norm(246 - sw0); s = w + 152
        P.update(wind=turn(w * .9), wind2=turn(w), wind3=turn(w + 8), hit=turn(s, .45, (8, 0)), hit2=turn(s + 14, .45, (8, 2)), after=turn(s * .5, .5), low=turn(norm(165 - sw0) * .5), low2=turn(norm(182 - sw0) * .7), rise=turn(norm(182 - sw0) * .7 + 150, .45, (8, 0)), rise2=turn(norm(182 - sw0) * .7 + 195, .45, (6, 0)),
                 up=turn(norm(272 - sw0), .55), guard=turn(norm(-78 - sw0), .3, (6, 0)), plant=turn(norm(90 - sw0), .3))
        if 95 < norm(sw0) <= 180:      # the head hangs behind: it sweeps forward under the body instead of going over the arms
            z = norm(sw0) - 28; P.update(wind=turn(18, .5, (-6, 0)), wind2=turn(30, .5, (-10, 0)), wind3=turn(38, .5, (-10, -4)), hit=turn(-z, .3, (12, 0)), hit2=turn(-z - 16, .3, (12, -2)), after=turn(-z * .55, .3, (6, 0)), low=turn(14, .5, (-6, 2)), low2=turn(24, .5, (-8, 2)), rise=turn(-z - 30, .32, (12, -4)), rise2=turn(-z - 62, .36, (10, -8)))
    elif mv == 'spear':
        if rg:
            z = norm(-2 - sw0); a = .25 if abs(z) > 50 else .6
            P.update(wind=turn(z, a, (-10, 0)), wind2=turn(z, a, (-18, 0)), wind3=turn(z + 6, a, (-20, -2)), hit=turn(z + 4, a, (30, 2)), hit2=turn(z + 4, a, (24, 2)), after=turn(z * .5, a, (6, 0)), low=turn(z + 16, a, (-12, 4)), low2=turn(z + 18, a, (-18, 4)), rise=turn(z - 10, a, (30, -4)), rise2=turn(z - 14, a, (24, -4)), up=turn(norm(272 - sw0), .3, (2, -14)), guard=turn(norm(-60 - sw0), .3, (4, 0)), plant=turn(norm(-88 - sw0), .3))
        else: P.update(wind=ab(150, 40, 2), wind2=ab(162, 30, 0), wind3=ab(170, 24, 2), hit=ab(6, 2, 2), hit2=ab(10, 4, 4), after=ab(50, 10, 8), low=ab(150, 60, 10), low2=ab(160, 50, 12), rise=ab(-14, -10, -10), rise2=ab(-18, -14, -14), up=ab(292, 278, 272), guard=ab(60, -30, -62), plant=ab(50, -10, -88))
    elif mv == 'aim':
        Z = norm(-4 - sw0) if abs(norm(sw0)) > 30 else 0; q = .55 if Z else 1      # carried slanted: it is brought level to shoot
        P.update({n: turn(Z + D, q, G) for n, D, G in (('wind', -3, (-3, 0)), ('wind2', -2, (-6, 0)), ('wind3', -8, (-6, 0)), ('hit', -5, (-14, 0)), ('hit2', -3, (-9, 0)), ('low', 5, (-3, 0)), ('low2', 6, (-6, 0)), ('rise', 0, (-14, 0)), ('rise2', 1, (-9, 0)))})
        P.update(after=turn(Z * .5, q, (-3, 0)), up=turn(-38 if not Z else -14, 1), guard=turn(26, 1, (-4, 2)), plant=turn(22, 1), limp=turn(30, 1))
    elif mv == 'staff':
        if rg:
            u = norm(264 - sw0) if abs(norm(264 - sw0)) < 100 else 0
            P.update(wind=turn(u * .6 - 14, .5, (-6, -2)), wind2=turn(u * .8 - 24, .5, (-10, -6)), wind3=turn(u * .8 - 26, .5, (-10, -10)), hit=turn(u * .5 + 36, .4, (18, 0)), hit2=turn(u * .5 + 32, .4, (16, 0)), after=turn(12, .4, (6, 0)), low=turn(-10, .5, (-6, 0)), low2=turn(-16, .5, (-8, -2)), rise=turn(30, .4, (16, -4)), rise2=turn(26, .4, (14, -4)), up=turn(u, .3, (2, -16)), guard=turn(u * .5 + 14, .3, (8, 0)), plant=turn(0))
        else: P.update(wind=ab(190, 250, 262), wind2=ab(220, 270, 254), wind3=ab(236, 280, 256), hit=ab(376, 350, 318), hit2=ab(380, 354, 322), after=ab(410, 370, 300), low=ab(150, 200, 250), low2=ab(170, 230, 250), rise=ab(352, 338, 306), rise2=ab(356, 342, 310), up=ab(292, 278, 270), guard=ab(60, -20, -80), plant=ab(50, -5, -90))
    elif mv in ('cast', 'fist'):
        d = 1 if mv == 'fist' else 0
        if rg: P.update(wind=turn(-12, 1, (-8, 0)), wind2=turn(-18, 1, (-12, 0)), wind3=turn(-24, 1, (-12, -4)), hit=turn(-4, 1, (22, 0)), hit2=turn(-2, 1, (18, 0)), after=turn(0, 1, (6, 0)), low=turn(14, 1, (-8, 0)), low2=turn(18, 1, (-12, 0)), rise=turn(-14, 1, (22, -4)), rise2=turn(-16, 1, (18, -4)), up=turn(-34, 1, (0, -8)), guard=turn(-14, 1, (4, 0)), plant=turn(10, 1))
        else: P.update(wind=ab(150, 20, 20) if d else ab(190, 280, 280), wind2=ab(165, 8, 8) if d else ab(200, 290, 290), wind3=ab(170, 0, 0) if d else ab(230, 290, 290), hit=ab(2, -2, -2) if d else ab(372, 350, 350), hit2=ab(6, 0, 0) if d else ab(374, 352, 352), after=ab(50, 10, 10) if d else ab(400, 372, 372), low=ab(140, 50, 50) if d else ab(150, 230, 230), low2=ab(150, 60, 60) if d else ab(160, 250, 250), rise=ab(-30, -50, -50) if d else ab(350, 330, 330), rise2=ab(-40, -60, -60) if d else ab(352, 334, 334), up=ab(284, 276, 276), guard=ab(50, -60, -60), plant=ab(70, 60, 60))
    else:
        H = mv == 'heavy'
        P.update(wind=ab(214, 262, 236), wind2=ab(244, 286, 246), wind3=ab(262, 304, 268), hit=ab(400, 410, 426) if H else ab(376, 388, 398), hit2=ab(403, 412, 428) if H else ab(398, 410, 416), after=ab(408, 398, 436), low=ab(132, 146, 160), low2=ab(140, 164, 184), rise=ab(8, -10, -24), rise2=ab(-34, -52, -70), up=ab(292, 278, 272), guard=ab(52, -24, -86), plant=ab(30, -22, 88))
    if R['rigid'] and mv not in ('aim',): P['limp'] = turn(max(-60, min(60, norm(200 - sw0))), .4)
    n = norm(P['after']['W'] - sw0); P['mid'] = ab(*(P['after'][q] + .55 * norm(z - P['after'][q]) for q, z in (('A', up0), ('F', fo0), ('W', sw0))))
    return P


def poses(R):
    J = R['joints']; mv = R['move']; P = arms(R); heavy = mv in ('heavy', 'two') or R.get('style') == 'great'; big = 1.25 if heavy else 1; D = {}
    hold = mv == 'aim'; soft = .45 if hold else 1; kind = {'spear': 'stab', 'fist': 'stab', 'aim': 'shot', 'staff': 'burst', 'cast': 'burst'}.get(mv, 'trail')
    wide = dict(fN=(-10, 0, 0), fF=(10, 0, 0)) if R.get('old') else {}; r0 = P['rest']
    def f(arm='rest', dA=0, dF=0, dW=0, **k):
        a = P[arm]; b = dict(ry=5, L=1, A=a['A'] + dA, F=a['F'] + dF, W=a['W'] + dW, G=a.get('G', (0, 0)), **wide); b.update(k); return b
    r9 = dict(dA=9, dF=2, dW=10) if R.get('old') else {}; s6 = lambda i, p=0: math.sin(6.28 * i / 6 + p); sh = 1.0 if not R['rigid'] else .4
    D['idle'] = [f(ry=5 + 2.2 * s6(i), L=1 + .8 * s6(i), H=-1 + 1.2 * s6(i, -.8), dA=r9.get('dA', 0) + 2.5 * sh * s6(i, .6), dF=r9.get('dF', 0) + (0 if R.get('old') else 2 * sh * s6(i, .6)), dW=r9.get('dW', 0) + 3 * sh * s6(i), O=2.5 * s6(i), w=6, ph=6.28 * i / 6, amb=1) for i in range(6)]
    w = []; robe = 'ankN' not in J or 'kneeN' not in J; an = [J['ank' + s][0] for s in 'NF' if 'ank' + s in J]; cx = sum(an) / len(an) if an else 0; reach = R.get('reach', 19.3 / R['scale'])
    for i in range(8):
        d = {}
        for s, o in (('N', 0), ('F', .5)):
            if 'ank' + s not in J: continue
            t = (i / 8 + o) % 1
            if t < .5: x, y, r = reach * (1 - 4 * t), 0, (-14 if t < .06 else 0) + (12 if t > .4 else 0)
            else: v = (t - .5) * 2; x, y, r = -reach + 2 * reach * v, -20 * math.sin(math.pi * v) * R.get('step', 1), 26 * (1 - v) - 10 * v
            hx = (J['hipN'][0] + J['hipF'][0]) / 2 if 'hipN' in J and 'hipF' in J else cx
            d['f' + s] = (hx + (-5 if s == 'N' else 5) + x - J['ank' + s][0], y + R['ground'][1] - 21 * R['k'] - J['ank' + s][1] if False else y, r)
        z = math.cos(4 * math.pi * i / 8); q = math.cos(6.28 * i / 8 + 3.14); m = sh * soft
        w.append(f(**d, abs=1, ry=R.get('walkdrop', 10) + 3.5 * z, L=5 * soft, H=-3, dA=r9.get('dA', 0) + (5 if not hold else 0) * m + 9 * m * q, dF=(6 if R.get('old') else 9) * m * q, dW=r9.get('dW', 0) + 4 * m + 9 * m * q, O=9 * soft * math.cos(6.28 * i / 8), cape=9, w=8, ph=6.28 * i / 8, tab=6 * math.sin(6.28 * i / 8)))
    D['walk'] = w
    lunge = dict(fN=(-26, 0, 8), fF=(34, 0, 0)) if not hold else dict(fN=(-6, 0, 0), fF=(6, 0, 0)); hv = mv == 'heavy' or (mv == 'two'); K = {kind: 1}; K5 = {kind: .5}; lean = .4 if hold else 1; adv = .3 if hold else 1
    D['attack'] = [f('wind', L=-7 * lean, H=4 * lean, rx=-9 * adv, ry=8, cape=6, O=14 * soft), f('wind2', L=-11 * big * lean, H=7 * lean, rx=-13 * adv, ry=5, cape=10, O=22 * soft, **({} if hold else dict(fF=(6, -6, -8)))),
                   f('hit', L=15 * big * (-.45 if hold else 1), H=-8 * lean, rx=20 * (-.4 if hold else 1), ry=(30 if hv else 20) if not hold else 8, cape=-12, O=-20 * soft, hit=hv, **K, **lunge), f('hit2', L=17 * big * (-.3 if hold else 1), H=-8 * lean, rx=21 * (-.3 if hold else 1), ry=(32 if hv else 23) if not hold else 8, cape=-4, O=-22 * soft, hit=hv * .5, **K5, **lunge),
                   f('after', L=9 * lean, H=-4 * lean, rx=12 * adv, ry=15 if not hold else 7, cape=6, O=-8 * soft, **({} if hold else dict(fN=(-20, 0, 4), fF=(24, 0, 0)))), f('mid' if not hold else 'rest', L=3 * lean, rx=3 * adv, ry=8, cape=6)]
    D['hit'] = [f(L=-13, H=-14, rx=-10, ry=10, O=-24 * soft, dA=30 * sh * soft, dF=26 * sh * soft, dW=34 * soft * sh, cape=-14, white=1), f(L=-15, H=-9, rx=-14, ry=12, O=-18 * soft, dA=34 * sh * soft, dF=30 * sh * soft, dW=36 * soft * sh, cape=-9), f(L=-7, H=-2, rx=-7, ry=9, O=-8 * soft, dA=20 * sh * soft, dF=12 * sh * soft, dW=16 * sh * soft, cape=4), f(L=-1, rx=-2, ry=6, cape=5)]
    g = dict(L=4, H=3, ry=18, fN=(-22, 0, 4), fF=(20, 0, 0), O=-12 * soft)
    if any(n.startswith('off') for n, _ in R['parts']) and mv not in ('dual', 'aim'): g.update(OG=(14, -8), O=-6)
    D['guard'] = [f('rest', L=1, ry=10), f('guard', **g, spark=1), f('guard', **{**g, 'rx': -5, 'ry': 21}, spark=.5), f('guard', **{**g, 'rx': -3, 'ry': 19}), f('rest', L=2, ry=9)]
    lie = 'limp'
    D['death'] = [f(L=-15, H=-18, rx=-8, ry=10, O=-26 * soft, dA=40 * sh * soft, dF=40 * sh * soft, dW=50 * sh * soft, white=1), f(L=8, H=14, ry=44, fN=(-28, 3, 44), fF=(12, 0, 0), dA=20 * sh * soft, dF=30 * sh * soft, dW=50 * sh * soft, cape=4),
                  f(L=-6, H=-10, ry=60, fN=(-34, 6, 68), fF=(12, 0, 0), dA=30 * sh * soft, dF=40 * sh * soft, dW=60 * sh * soft, cape=2), f(lie, L=1, H=-8, B=-40, rx=-4, auto=1, O=-20 * soft, dA=-50 * sh, dF=-40 * sh, dW=-36 * sh, fF=(16, -16, -10)), f(lie, B=-72, H=4, rx=6, auto=1, O=16 * soft, dA=-18 * sh, dF=-8 * sh, dW=-7 * sh, w=3, fF=(6, -10, 0), fN=(4, -4, 10)), f(lie, B=-88, H=4, rx=10, auto=1, O=30 * soft, w=2, fF=(-4, -14, 0), fN=(6, 0, 14))]
    if mv == 'dual' and 'tipO' in J:   # the other blade strikes
        D['attack2'] = [f(L=8, H=-4, rx=-6, ry=16, O=40, fN=(-16, 0, 0), fF=(14, 0, 0)), f(L=-6, H=-4, rx=-8, ry=18, O=70, cape=8, fN=(-18, 0, 0), fF=(18, 0, 0)), f(L=10, H=-4, rx=20, ry=15, O=-70, cape=-12, trailO=1, **lunge), f(L=8, H=-4, rx=20, ry=14, O=-88, cape=-4, trailO=.5, **lunge), f(L=2, rx=10, ry=9, O=-50, cape=6, fN=(-18, 0, 0), fF=(20, 0, 0)), f(L=2, rx=2, ry=7, O=-14)]
    else:
        D['attack2'] = [f('low', L=8 * lean, H=-4 * lean, rx=-6 * adv, ry=18 if not hold else 9, O=10 * soft, **({} if hold else dict(fN=(-16, 0, 0), fF=(14, 0, 0)))), f('low2', L=10 * lean, H=-6 * lean, rx=-8 * adv, ry=24 if not hold else 11, O=16 * soft, cape=8, **({} if hold else dict(fN=(-18, 0, 0), fF=(18, 0, 0)))),
                        f('rise', L=-8 * lean, H=4 * lean, rx=20 * adv, ry=11, O=-26 * soft, cape=-12, **K, **lunge), f('rise2', L=-13 * lean, H=7 * lean, rx=20 * adv, ry=8, O=-30 * soft, cape=-4, **K5, **lunge), f('rise2', L=-4 * lean, rx=10 * adv, ry=9, O=-12 * soft, cape=6, dA=14 * sh, dF=30 * sh, dW=40 * sh, **({} if hold else dict(fN=(-18, 0, 0), fF=(20, 0, 0)))) if not hold else f('after', ry=8), f('rest', L=2 * lean, rx=2 * adv, ry=7)]
    air = [dict(ry=34, fN=(-20, 0, 0), fF=(16, 0, 0)), dict(ry=-14, fN=(-22, -14, 30), fF=(12, -30, 14)), dict(ry=-20, fN=(-26, -22, 36), fF=(16, -44, 10)), dict(ry=-14, fN=(-24, -20, 34), fF=(22, -36, 6))]
    far = dict(fN=(-36, 0, 16), fF=(38, 0, 0)); land = 1.5 if kind == 'trail' else 0
    D['skill'] = [f('wind', L=12, H=-4, rx=-6, O=18 * soft, gather=1, **air[0]), f('wind2', L=-4, O=26 * soft, cape=12, gather=1, **air[1]), f('wind2', L=-12 * big * lean, H=6, O=30 * soft, cape=18, dA=8 * sh, dF=6 * sh, dW=12 * sh, **air[2]), f('wind3', L=-14 * big * lean, H=6, O=32 * soft, cape=20, **air[3]),
                  f('hit', L=21 * (-.3 if hold else 1), H=-12 * lean, rx=22 * adv, ry=36, O=-26 * soft, cape=-18, hit=land, dA=6 * sh, dF=8 * sh, dW=(10 if kind == 'trail' and not hv else 0) * sh, **{kind: 1.4}, **far), f('hit2', L=23 * (-.2 if hold else 1), H=-12 * lean, rx=23 * adv, ry=39, O=-28 * soft, cape=-6, hit=land * .53, **{kind: .6}, **far), f('after', L=13 * lean, rx=14 * adv, ry=22, O=-12 * soft, cape=6, fN=(-24, 0, 4), fF=(28, 0, 0)), f('mid' if not hold else 'rest', L=3 * lean, rx=3 * adv, ry=8, cape=6)]
    U = dict(L=-4, H=-6, O=-16 * soft, cape=9)
    D['cast'] = [f('low', L=2, ry=9), f('wind', L=-2, ry=10, gather=1), f('up', **U, ry=8, gather=1), f('up', **U, ry=9, gather=1.3), f('up', **{**U, 'L': 5, 'O': -30 * soft}, ry=12, ring=1), f('up', **{**U, 'L': 4, 'O': -28 * soft}, ry=12, ring=.6), f('wind', L=1, ry=8), f('rest', ry=6)]
    D['ult'] = [f('low2', L=9, ry=22, gather=1), f('wind2', L=-3, ry=14, gather=1.3), *[f('up', **U, dA=2 + z, ry=7 + z, ring=1 if j % 2 else .7, gather=1.3, ph=j * 1.57, w=11, amb=1.6) for j, z in enumerate((0, 1, 2, 1))]]
    D['victory'] = [f('up', **{**U, 'H': -8}, dA=-2 + 2 * z, ry=5 + z, ph=j * 1.57, w=7, amb=1) for j, z in enumerate((0, 1, 2, 1))]
    kn = dict(L=9, H=18, rx=0, ry=60, fN=(-34, 6, 68), fF=(16, 0, 0), O=6 * soft); mk = lambda **k: f('plant', **{**kn, **k})
    D['kneel'] = [mk(ry=63, L=17, cape=-14, hit=1), mk(ry=61, L=13, cape=-4, hit=.5), mk(w=4), mk(ry=61, w=4, ph=1.5)]
    D['rise'] = [mk(), mk(H=-2, L=8), mk(ry=40, H=0, fN=(-26, 2, 40)), f('plant', L=6, ry=20, fN=(-18, 0, 14), fF=(14, 0, 0)), f('rest', ry=6), f('up', **U, ry=4, amb=1.5, gather=1), f('up', **U, ry=5, amb=1), f('up', **U, ry=5, amb=1, ph=1.5)]
    D['fall'] = [f('wind3', L=8, H=6, ry=-6, O=24 * soft, fN=(-26, -24, 38), fF=(14, -34, 12), cape=26 + 4 * j, w=10, ph=j * 2.1) for j in range(3)]
    return D


def lerp(a, b, u):
    o = {}
    for k in set(a) | set(b):
        x, y = a.get(k, 0 if k not in ('A', 'F', 'W') else None), b.get(k, 0 if k not in ('A', 'F', 'W') else None)
        if x is None: x = y
        if y is None: y = x
        if isinstance(x, tuple) or isinstance(y, tuple):
            x = x or (0,) * len(y); y = y or (0,) * len(x); o[k] = tuple(p + (q - p) * u for p, q in zip(x, y))
        elif isinstance(x, (int, float)) and isinstance(y, (int, float)): o[k] = x + (y - x) * u
    return o


def burst(d, o, x, y, r, c, k, seed):
    """Magic lands at the end of a staff or a hand: a hot core, a ring and rays."""
    rs = np.random.RandomState(seed); q = r * (1 if k > .8 else 1.35)
    d.ellipse([x - q, y - q, x + q, y + q], outline=c[1], width=2); o.ellipse([x - q * .7, y - q * .7, x + q * .7, y + q * .7], outline=c[2], width=1)
    for j in range(12):
        a = 6.283 * (j + rs.rand() * .5) / 12; l0, l1 = q * (.55 if k > .8 else .9), q * rs.uniform(1.1, 1.8); o.line([x + math.cos(a) * l0, y + math.sin(a) * l0, x + math.cos(a) * l1, y + math.sin(a) * l1], fill=c[2 + j % 2 if k > .8 else 1], width=2 if k > .8 and j % 3 == 0 else 1)
    if k > .8: o.ellipse([x - r * .5, y - r * .5, x + r * .5, y + r * .5], fill=c[2]); o.ellipse([x - r * .28, y - r * .28, x + r * .28, y + r * .28], fill=c[3])


def streak(d, x, y, ang, L, w, c, k):
    """A thrust or a shot: a spindle of light along the line of the weapon."""
    a = math.radians(ang); ux, uy = math.cos(a), math.sin(a)
    for i, (s, l) in enumerate(((1, 1), (.72, .9), (.42, .78), (.18, .6)) if k > .8 else ((.5, 1), (.25, .8))):
        P = lambda u, v: (x + ux * u - uy * v, y + uy * u + ux * v)
        d.polygon([P(-L * .8 * l, 0), P(-L * .1, -w * s), P(L * .45 * l, 0), P(-L * .1, w * s)], fill=c[i])


def frame(R, parts, D, name, i, n, cell, piv):
    S = R['scale']; H = R['ground'][1] * S; p = dict(D[name][i]); c = R['cols']; J = R['joints']
    at = lambda q, m: ((ap(m, q)[0] - R['ground'][0]) * S + piv[0], (ap(m, q)[1] - R['ground'][1]) * S + piv[1])
    if p.pop('auto', 0):   # lying: rest the lowest pixel on the ground
        a = paint(parts, R, p, S, cell, (piv[0], piv[1] - 60)); y = np.where((a[..., 3] > 0).any(1))[0][-1]; p['ry'] = p.get('ry', 0) + (piv[1] + 1 - (y + 60)) / S / R['k'] / R.get('dip', 1)
    tx = at(J['tip'], solve(R, p)['weapon'])[0]; lim = cell - (34 if p.get('stab') or p.get('burst') else 6)
    if tx > lim: p['rx'] = p.get('rx', 0) - (tx - lim) / S / R['k']      # a long weapon must not leave the cell
    a = grade(paint(parts, R, p, S, cell, piv), R)
    if 'blade' in R and name in ('attack', 'attack2', 'skill', 'victory', 'guard'):      # sheathed on the card: the blade is drawn when it fights
        m = solve(R, p)['weapon']; x0, y0 = at(R['blade'], m); x1, y1 = at(J['tip'], m); L0 = math.hypot(x1 - x0, y1 - y0) or 1; ux, uy = (x1 - x0) / L0, (y1 - y0) / L0; b = Image.new('RGBA', (cell, cell)); bd = ImageDraw.Draw(b)
        cv = lambda t, o: (x0 + ux * L0 * t - uy * (o + math.sin(t * 3.14) * L0 * .05), y0 + uy * L0 * t + ux * (o + math.sin(t * 3.14) * L0 * .05)); T = [j / 12 for j in range(13)]
        for w0, w1, col in ((-3.4, 3.4, '#14121c'), (-2.2, 2.2, '#8d93a8'), (-2.2, .2, '#dfe4ef'), (-2.2, -1.2, '#ffffff')):
            e = 1.2 if col == '#14121c' else 0; bd.polygon([cv(t, w0 * (1 - .75 * max(0, t - .85) / .15)) for t in T] + [cv(1, 0) if not e else (x1 + ux * 2, y1 + uy * 2)] + [cv(t, w1 * (1 - .75 * max(0, t - .85) / .15)) for t in reversed(T)], fill=col)
        b.alpha_composite(Image.fromarray(a)); a = np.array(b)
    if p.get('white'): m = a[..., 3] > 0; a[m, :3] = (a[m, :3] * .45 + 255 * .55).astype(np.uint8)
    U = Image.new('RGBA', (cell, cell)); d = ImageDraw.Draw(U); O = Image.new('RGBA', (cell, cell)); o = ImageDraw.Draw(O); sw = solve(R, p)['weapon']; g0, t0 = at(J['grip'], sw), at(J['tip'], sw)
    if p.get('amb'): ambient(d, R, i, n, S, piv, H, p['amb'])
    for tk, part, qg, qt in (('trail', 'weapon', 'grip', 'tip'), ('trailO', 'off', 'gripO', 'tipO')):
        if not p.get(tk): continue
        k = next(j for j in range(i, -1, -1) if D[name][j].get(tk) and not D[name][j - 1].get(tk)); path = []; P0, P1, P2 = D[name][k - 1], D[name][k], D[name][i]; M = 26
        for u in range(M):
            v = u / (M - 1); z = lerp(P0, P1, v) if i == k else (lerp(P0, P1, .45 + 1.1 * v) if v < .5 else lerp(P1, P2, (v - .5) * 2)); m = solve(R, z)[part]; path.append((at(J[qg], m), at(J[qt], m)))
        crescent(d, path, c if i == k else c[:3], (.62 if i == k else .3) * R.get('trailw', 1)); r = np.random.RandomState(i * 9 + 1)
        for j in range(16):
            g, t = path[r.randint(5, M)]; e = r.uniform(-.16, .3); x, y = t[0] + (t[0] - g[0]) * e + r.uniform(-4, 4), t[1] + (t[1] - g[1]) * e + r.uniform(-4, 4)
            if R['fx'] == 'shard' and j % 2: crystal(o, x, y, r.uniform(3, 7), r.uniform(0, 360), c)
            elif R['fx'] in ('spark', 'leaf', 'rune', 'drop') and j % 3 == 0: glyph(o, R['fx'], x, y, r.randint(2, 4), c, r.rand())
            else: z = r.randint(1, 3); x, y = int(x), int(y); o.rectangle([x, y, x + z, y + z - 1], fill=c[r.randint(1, 4)])
    if p.get('stab'):
        k = p['stab']; streak(d, t0[0] + 4, t0[1], p['W'], 62 * min(1.3, k + .25), 11 * min(1.3, k + .2), c, k)
        if k > .8: burst(d, o, t0[0] + 8, t0[1], 9, c, .5, i)
    if p.get('shot'):
        k = p['shot']; burst(d, o, t0[0] + 3, t0[1], 10 * min(1.4, k + .2), c, k, i); e = p['W']; L = min(74, cell - t0[0] - 8)
        if k > .8 and L > 12: streak(d, t0[0] + L * .45, t0[1] + math.sin(math.radians(e)) * L * .45, e, L, 7, c, 1)
    if p.get('burst'): burst(d, o, min(t0[0] + 8, cell - 34), t0[1], 15 * min(1.4, p['burst'] + .2), c, p['burst'], i)
    if p.get('hit'): impact(d, min(max(t0[0], piv[0] + 18), cell - 34), piv[1] - 1, 17 * (1.35 if p['hit'] > 1.2 else 1), R, p['hit'])
    if p.get('gather'):
        r = np.random.RandomState(i + 40); x0, y0 = t0
        for j in range(int(12 * p['gather'])):
            a0 = r.uniform(0, 6.28); L0 = r.uniform(8, 26); x, y = x0 + math.cos(a0) * L0, y0 + math.sin(a0) * L0; o.line([x, y, x + (x0 - x) * .3, y + (y0 - y) * .3], fill=c[r.randint(1, 4)])
        o.ellipse([x0 - 3, y0 - 3, x0 + 3, y0 + 3], fill=c[2]); o.ellipse([x0 - 1, y0 - 1, x0 + 1, y0 + 1], fill=c[3])
    if p.get('ring'):
        rr = 50 + 16 * (1 - p['ring']); d.ellipse([piv[0] - rr, piv[1] - rr * .3, piv[0] + rr, piv[1] + rr * .3], outline=c[2], width=2); d.ellipse([piv[0] - rr * .8, piv[1] - rr * .24, piv[0] + rr * .8, piv[1] + rr * .24], outline=c[1], width=1); r = np.random.RandomState(i + 5)
        for j in range(14): x = piv[0] + r.uniform(-rr, rr); y = piv[1] - r.uniform(0, 70); d.line([x, y, x, y - r.uniform(5, 16)], fill=c[r.randint(1, 4)])
    if p.get('spark'):
        x0, y0 = (g0[0] + t0[0]) / 2 + 6, (g0[1] + t0[1]) / 2
        if any(q.startswith('off') for q in parts): x0, y0 = piv[0] + 46, piv[1] - H * .5
        for j in range(8): a0 = .785 * j; L0 = (18 if j % 2 else 11) * p['spark']; o.line([x0 + math.cos(a0) * 3, y0 + math.sin(a0) * 3, x0 + math.cos(a0) * L0, y0 + math.sin(a0) * L0], fill=c[3 - j % 2])
    return finish(a, U, O)


def pack(rows, W=2048, pad=2):
    """Each row keeps one cell size, cut to what the row really uses, and the rows are laid side by side: the full
    288 px grid would be 37 MB of texture per knight, this is about 9. -> sheet, [[x, y, w, h, dx, dy] per row]"""
    box = []
    for r in rows:
        b = [im.getbbox() or (0, 0, 1, 1) for im in r]; box.append((min(q[0] for q in b), min(q[1] for q in b), max(q[2] for q in b), max(q[3] for q in b)))
    size = [((b[2] - b[0] + pad) * len(r), b[3] - b[1] + pad) for b, r in zip(box, rows)]; at = [None] * len(rows); shelves = []; y = 0
    for i in sorted(range(len(rows)), key=lambda i: -size[i][1]):
        w, h = size[i]; s = next((s for s in shelves if s[0] + w <= W), None)
        if s is None: s = [0, y]; shelves.append(s); y += h
        at[i] = (s[0], s[1]); s[0] += w
    sh = Image.new('RGBA', (max(s[0] for s in shelves), y)); meta = []
    for r, b, (x, y0) in zip(rows, box, at):
        w, h = b[2] - b[0], b[3] - b[1]; meta.append([x, y0, w + pad, h + pad, b[0], b[1]])
        for j, im in enumerate(r): sh.paste(im.crop(b), (x + j * (w + pad), y0))
    return sh, meta


def build(key, out, colours=80):
    R = load(key); cell = R.get('cell', 288); piv = R.get('pivot', (132, 252)); parts = cut(key); D = poses(R)
    rows = [[frame(R, parts, D, name, i, n, cell, piv) for i in range(n)] for name, n in ROWS]
    sh, at = pack(rows)
    A = np.array(sh); al = A[..., 3] > 0; q = Image.fromarray(A[al][None, :, :3]).quantize(colours, Image.Quantize.MEDIANCUT, dither=0).convert('RGB'); A[al, :3] = np.array(q)[0]; A[~al] = 0; A[al, 3] = 255
    os.makedirs(out, exist_ok=True); f = os.path.join(out, f'knight_{key}_base.webp'); Image.fromarray(A).save(f, lossless=True, quality=100, method=6)
    json.dump(dict(size=list(sh.size), at={n: a for (n, _), a in zip(ROWS, at)}, cell=cell, pivot=list(piv), res=2, stride=round(4 * (19.3 / R['scale'] if R.get('robe') else R.get('reach', 19.3 / R['scale'])) * R['scale'] / 2, 1)), open(os.path.join(out, f'{key}.json'), 'w')); print(key, A.shape, os.path.getsize(f) // 1024, 'KB')


def grid(key, out, z=5):
    im = Image.open(os.path.join(CARDS, key.upper() + '.webp')).convert('RGB'); W = Image.new('RGB', (im.width * z + 30, im.height * z + 20), (0, 0, 0)); W.paste(im.resize((im.width * z, im.height * z), 0), (30, 20)); d = ImageDraw.Draw(W, 'RGBA')
    for x in range(0, im.width, 10): d.line([30 + x * z, 20, 30 + x * z, W.height], fill=(255, 255, 255, 110 if x % 50 == 0 else 55 if x % 20 == 0 else 22)); (x % 20 == 0) and d.text((32 + x * z, 5), str(x), fill='yellow')
    for y in range(0, im.height, 10): d.line([30, 20 + y * z, W.width, 20 + y * z], fill=(255, 255, 255, 110 if y % 50 == 0 else 55 if y % 20 == 0 else 22)); (y % 20 == 0) and d.text((3, 14 + y * z), str(y), fill='yellow')
    W.save(out)


KEYS = [('idle', 0), ('walk', 1), ('walk', 4), ('attack', 1), ('attack', 2), ('attack2', 2), ('skill', 2), ('guard', 1), ('victory', 0), ('kneel', 2), ('hit', 1), ('death', 5)]


def check(key, out):
    R = load(key); im = Image.open(os.path.join(CARDS, key.upper() + '.webp')).convert('RGB').resize((480, 566), 0); d = ImageDraw.Draw(im); C = ['#ff5050', '#50ff50', '#5090ff', '#ffff50', '#ff50ff', '#50ffff', '#ffa040', '#ffffff']
    for i, (n, pts) in enumerate(R['parts']): d.line([(x * 2, y * 2) for x, y in pts + pts[:1]], fill=C[i % 8], width=1)
    for n, (x, y) in R['joints'].items(): d.ellipse([x * 2 - 3, y * 2 - 3, x * 2 + 3, y * 2 + 3], outline='#00ff00'); d.text((x * 2 + 4, y * 2 - 6), n, fill='#80ff80')
    ps = parts_sheet(key); ps = ps.resize((ps.width * 566 // ps.height, 566)) if ps.height > 566 else ps; parts = cut(key); D = poses(R); cell = R.get('cell', 288); piv = R.get('pivot', (132, 252)); cnt = dict(ROWS)
    if ps.width > 1260: ps = ps.resize((1260, ps.height * 1260 // ps.width))
    W = Image.new('RGB', (1740, 570 + 2 * 290), (58, 60, 74)); W.paste(im, (0, 0)); W.paste(ps, (482, 0)); d = ImageDraw.Draw(W)
    for j, (n, i) in enumerate(KEYS): fr = frame(R, parts, D, n, i, cnt[n], cell, piv); W.paste(fr, (j % 6 * 290, 570 + j // 6 * 290), fr); d.text((j % 6 * 290 + 6, 574 + j // 6 * 290), f'{n} {i}', fill='yellow')
    W.save(out)


if __name__ == '__main__':
    cmd, key, out = sys.argv[1:4]; {'grid': grid, 'check': check, 'build': build}[cmd](key, out)
