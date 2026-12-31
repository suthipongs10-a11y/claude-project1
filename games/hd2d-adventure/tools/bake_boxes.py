"""Mystery boxes: the Lucky Ribbon Box, the Ancient Azure Chest and the Royal Violet Chest.
    python3 bake_boxes.py [folder]      (needs numpy, pillow) writes icons.png (90 x 30), boxes.png (216 x 216), sheet.png (preview)
Every box is a small 3D model: surfaces are sampled as points at 6 x the size, seen from above and a little from the right, light from the upper left.
Each pixel then takes the material that fills most of it, its light is brought down to the 5 tones of that material, and a dark line is drawn round
everything. Runes, scrolls and gems are pixels set by hand on top, sheared along the wall they sit on. Nothing is random."""
import os, sys
import numpy as np
from PIL import Image
S = 6; YAW, PITCH = np.arctan(.5), np.radians(30)          # with these two the front edges step 4:1 and the side edges 1:1: clean pixel lines
cy, sy, cp, sp = np.cos(YAW), np.sin(YAW), np.cos(PITCH), np.sin(PITCH)
RIGHT, UP, EYE = np.array((cy, 0, -sy)), np.array((-sy * sp, cp, -cy * sp)), np.array((sy * cp, sp, cy * cp))
SUN = np.array((-.35, .76, .55)); SUN = SUN / np.linalg.norm(SUN)
# line, then dark ... light
RAMP = {k: np.array([[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in v.split()], np.uint8) for k, v in dict(
    mint='2c1a30 2f7c7c 52b09c 86dcb8 bdf5d4 effff2', cream='3e1f30 b08474 d9b795 f3dfb8 fff6dc ffffff', coral='4a0f2a 98203e cc3850 f25f62 ff958a ffd0bc',
    blue='1a1230 1a2a66 234690 2f68bc 4d94de 9ad2fa', bronze='2a161e 5a3428 8c5834 bc8444 e2b468 fbe6a8', patina='2a161e 2c5a58 3f8478 60ae98 94d4b8 c8f0d8',
    violet='1a0a26 270e42 3c1a68 552a8e 7a48bc b68cf0', gold='38161a 8a4a1c c4802a f0b63c ffdf74 fffbd0', plum='1a0a26 4a1450 7a2470 a83c90 d468b0 f8b0d8',
    navy='1a1230 141c48 1c2f6c 284a94 3c70bc 78b4ec', warm='4a1a20 d8742c f4a83c ffd35c ffee9c fffde4', cyan='1a1230 2c74c8 44a8ec 7ed8fc bdf4ff f6ffff',
    glow='1a0a26 8a3cd8 b868f4 dc9cff f6d0ff fffaff', gem='1a1230 3c88d0 70c0f0 aee6ff e0faff ffffff', ame='1a0a26 7a1cb8 b03ce8 d878ff f4bcff ffffff').items()}
MATS = list(RAMP); ID = {k: i for i, k in enumerate(MATS)}

class Scene:
    def __init__(s, size, ox, oy): s.n, s.ox, s.oy, s.q = size, ox, oy, []; s.turn = None; s.weight = np.ones(len(MATS)); [s.weight.__setitem__(ID[k], 1.35) for k in ('gold', 'bronze', 'coral', 'gem', 'ame')]
    def hinge(s, y=0, z=0, a=0): s.turn = (y, z, np.cos(a), np.sin(a)) if a else None
    def world(s, P, N=None):
        if s.turn is None: return P if N is None else (P, N)
        y0, z0, c, k = s.turn; r = lambda y, z: (y * c + z * k, z * c - y * k); y, z = r(P[..., 1] - y0, P[..., 2] - z0); P = np.stack([P[..., 0], y + y0, z + z0], -1)
        if N is None: return P
        return P, np.stack([N[..., 0], *r(N[..., 1], N[..., 2])], -1)
    def put(s, P, N, mat, bias=0, flat=None, part=0, keep=None):
        """points with normals. mat: a name or an array of numbers; bias: tones more or less; flat: a tone that does not hear of the sun"""
        P, N = s.world(P, np.broadcast_to(N, P.shape)); sh = P.shape[:-1]; m = np.broadcast_to(ID[mat] if isinstance(mat, str) else mat, sh)
        t = np.broadcast_to(flat, sh) if flat is not None else np.interp(N @ SUN, (-1, -.35, .15, .55, .76, 1), (1, 1.9, 2.4, 3, 4, 4.5)) + bias
        k = np.ones(sh, bool) if keep is None else np.broadcast_to(keep, sh); s.q.append((P[k] @ RIGHT, P[k] @ UP, P[k] @ EYE, m[k], t[k], np.full(int(k.sum()), part)))
    def quad(s, o, u, v, tex, part=0, n=None, **kw):
        """a flat face from o along u and v; tex(a, b) gets distances in pixels and gives material, bias (, keep)"""
        o, u, v = (np.array(q, float) for q in (o, u, v)); lu, lv = np.linalg.norm(u), np.linalg.norm(v)
        if lu < .02 or lv < .02: return
        a, b = np.meshgrid(np.linspace(0, 1, int(lu * 10) + 2), np.linspace(0, 1, int(lv * 10) + 2)); P = o + a[..., None] * u + b[..., None] * v; n = np.cross(u, v) if n is None else np.array(n, float); n = n / np.linalg.norm(n)
        r = tex(a * lu, b * lv) if callable(tex) else (tex, 0); s.put(P, n, r[0], r[1], part=part, keep=r[2] if len(r) > 2 else None, **kw)
    def block(s, x0, x1, y0, y1, z0, z1, mat, part=0, bias=0):
        t = lambda a, b: (mat, bias); X, Y, Z = x1 - x0, y1 - y0, z1 - z0
        s.quad((x0, y0, z1), (X, 0, 0), (0, Y, 0), t, part); s.quad((x1, y0, z1), (0, 0, -Z), (0, Y, 0), t, part); s.quad((x0, y1, z1), (X, 0, 0), (0, 0, -Z), t, part)
        s.quad((x0, y0, z0), (0, 0, Z), (0, Y, 0), t, part); s.quad((x0, y0, z1), (X, 0, 0), (0, 0, -Z), t, part, n=(0, -1, 0))
    def ball(s, c, r, mat, part=0, bias=0):
        a, b = np.meshgrid(np.linspace(0, 2 * np.pi, int(max(r) * 64)), np.linspace(-np.pi / 2, np.pi / 2, int(max(r) * 32))); n = np.stack([np.cos(b) * np.cos(a), np.sin(b), np.cos(b) * np.sin(a)], -1); m = n / np.array(r); s.put(np.array(c) + n * np.array(r), m / np.linalg.norm(m, axis=-1, keepdims=True), mat, bias, part=part)
    def strip(s, path, wide, mat, part=0, bias=0, inside=-1.6):
        """a ribbon along a path; the side that lies inwards is darker"""
        t = np.linspace(0, 1, len(path)); T = np.linspace(0, 1, 420); p = np.stack([np.interp(T, t, path[:, i]) for i in range(3)], -1); w = np.stack([np.interp(T, t, wide[:, i]) for i in range(3)], -1); n = np.cross(np.gradient(p, axis=0), w); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
        b = np.linspace(-.5, .5, int(np.linalg.norm(w, axis=1).max() * 10) + 2)[:, None, None]; P = p + b * w; N = np.broadcast_to(n, P.shape); W = s.world(P, N)[1]; back = W @ EYE < 0; s.put(P, np.where(back[..., None], -N, N), mat, bias + np.where(back, inside, 0) + np.where(np.abs(b[..., 0]) > .5 - .9 / max(1, np.linalg.norm(w, axis=1).max()), .5, 0), part=part)
    # ---- from points to pixels
    def spot(s, p): p = s.world(np.array(p, float)); return s.ox + p @ RIGHT, s.oy - p @ UP
    def pixels(s):
        x, y, d, m, t, g = (np.concatenate(q) for q in zip(*s.q)); n = s.n * S; i, j = np.floor((x + s.ox) * S).astype(int), np.floor((s.oy - y) * S).astype(int); ok = (i >= 0) & (j >= 0) & (i < n) & (j < n); at = (j * n + i)[ok]; o = np.argsort(d[ok], kind='stable'); at = at[o]
        M, T, G, Z = np.full(n * n, -1), np.zeros(n * n), np.zeros(n * n, int), np.full(n * n, -999.)
        for A, q in ((M, m), (T, t), (G, g), (Z, d)): A[at] = q[ok][o]
        cell = lambda A: A.reshape(s.n, S, s.n, S).swapaxes(1, 2).reshape(s.n, s.n, S * S); M, T, G, Z = map(cell, (M, T, G, Z)); votes = np.stack([(M == k).sum(-1) * s.weight[k] for k in range(len(MATS))], -1)
        s.m = votes.argmax(-1); own = M == s.m[..., None]; c = np.maximum(own.sum(-1), 1); s.a = (M >= 0).sum(-1) >= S * S / 2; s.t = np.clip(np.floor((T * own).sum(-1) / c + .5), 1, 5).astype(int); s.z = np.where(s.a, (Z * own).sum(-1) / c, -999); s.g = np.where(own, G, -1).max(-1); s.t[~s.a] = 0
        return s
    def tidy(s):
        """no pixel stands alone in its tone"""
        k = np.where(s.a, s.m * 8 + s.t, -1); p = np.pad(k, 1, constant_values=-1); n = np.stack([p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]]); lone = s.a & ~(n == k).any(0)
        for y, x in zip(*np.nonzero(lone)):
            q = [v for v in n[:, y, x] if v >= 0 and v // 8 == s.m[y, x]]
            if q: s.t[y, x] = max(q, key=q.count) % 8
        q = np.pad(np.where(s.a, s.m, -1), 1, constant_values=-1); q = np.stack([q[:-2, 1:-1], q[2:, 1:-1], q[1:-1, :-2], q[1:-1, 2:]])      # nor in its material
        for y, x in zip(*np.nonzero(s.a & ~(q == s.m).any(0))):
            v = [k for k in q[:, y, x] if k >= 0]
            if v: s.m[y, x] = max(v, key=v.count)
        return s
    def lines(s, step=2.2, seam=None):
        """a dark line where something stands well in front of something else; seam = (material, tone) of the joint below a shut lid"""
        p = np.pad(s.z, 1, constant_values=-999); g = np.pad(s.g, 1, constant_values=-1); hit = np.zeros_like(s.a); n = s.n
        for dy, dx in ((0, 1), (2, 1), (1, 0), (1, 2)):
            z, o = p[dy:dy + n, dx:dx + n], g[dy:dy + n, dx:dx + n]; same = (o % 10 == s.g % 10) | np.isin(o, (1, 2, 11, 12)) & np.isin(s.g, (1, 2, 11, 12)) | (s.g == 30); tie = (o >= 5) & (o < 10); mine = (s.g >= 5) & (s.g < 10); hit |= s.a & (o != s.g) & ~same & (tie & ~mine & (z > -900) | tie & mine & (z > s.z + 1.6) & (o != 8) | ~tie & (z > s.z + step))
        s.t[hit & (s.g != 40)] = 0; q = np.pad(s.t == 0, 1); q = q[:-2, 1:-1].astype(int) + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:]; s.t[(q >= 3) & s.a & (s.g < 4)] = 0          # no crumbs between two lines
        if seam: q = s.a & (s.g == 1) & (g[0:n, 1:n + 1] == 2); s.t[q] = seam[1]; s.m[q] = np.where(seam[0] is None, s.m[q], ID.get(seam[0], 0))
        return s
    def rule(s, p, q, mat, tone, on=(), dx=0, dy=0, parts=None, to=None):
        """a line one pixel wide between two places of the model; mat None = what is there, tone then counts from the one it has, to = the tone itself"""
        (x0, y0), (x1, y1) = s.spot(p), s.spot(q); on = [ID[k] for k in on]; k = abs(x1 - x0) >= abs(y1 - y0) - 1e-6
        for i in range(int(np.ceil(min(x0, x1) - .5)), int(np.floor(max(x0, x1) - .5)) + 1) if k else range(int(np.ceil(min(y0, y1) - .5)), int(np.floor(max(y0, y1) - .5)) + 1):
            x, y = (i, int(np.floor(y0 + (i + .5 - x0) * (y1 - y0) / (x1 - x0)))) if k else (int(np.floor(x0 + (i + .5 - y0) * (x1 - x0) / (y1 - y0))), i); x += dx; y += dy
            if 0 <= x < s.n and 0 <= y < s.n and s.a[y, x] and s.t[y, x] > 0 and (not on or s.m[y, x] in on) and (parts is None or s.g[y, x] in parts): s.t[y, x] = tone if mat else to if to else np.clip(s.t[y, x] + tone, 1, 5); s.m[y, x] = ID[mat] if mat else s.m[y, x]
        return s
    def stamp(s, p, rows, key, on=(), slope=.25, dx=0, dy=0):
        """pixels by hand round the place p of the model; slope: how the wall falls to the right; on = only over these materials"""
        X, Y = s.spot(p); rows = rows.split('/'); w = max(map(len, rows)); x0 = int(np.floor(X)) - w // 2 + dx; y0 = int(np.floor(Y)) - len(rows) // 2 + dy; on = [ID[k] for k in on]
        for j, r in enumerate(rows):
            for i, c in enumerate(r):
                x = x0 + i; y = y0 + j + int(np.floor((x + .5 - X) * slope + .5))
                if c in key and 0 <= x < s.n and 0 <= y < s.n and s.a[y, x] and (not on or s.m[y, x] in on): k, t = key[c]; s.m[y, x] = ID[k]; s.t[y, x] = t; s.g[y, x] = 40 if not on else s.g[y, x]
        return s
    def badge(s, p, rows, key, dx=0, dy=0, fall=True, mirror=False, on=(), free=False):
        """pixels by hand that keep their form: the wall falls one pixel every four, counted from the middle. free: they may stand out over the box"""
        X, Y = s.spot(p); rows = rows.split('/'); w = max(map(len, rows)); x0 = int(np.floor(X + .5)) - w // 2 + dx; y0 = int(np.floor(Y + .5)) - len(rows) // 2 + dy; on = [ID[k] for k in on]
        for j, r in enumerate(rows):
            for i, c in enumerate(r[::-1] if mirror else r):
                x = x0 + i; y = y0 + j + ((i - w // 2 + 2) // 4 if fall else 0)
                if c in key and 0 <= x < s.n and 0 <= y < s.n and (s.a[y, x] or free) and (not on or s.m[y, x] in on): s.m[y, x], s.t[y, x] = ID[key[c][0]], key[c][1]; s.a[y, x] = True; s.g[y, x] = 40
        return s
    def out(s):
        q = np.pad(s.a, 1).astype(int); s.a = s.a & (q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:] > 1)      # no lone tips
        P = np.stack([RAMP[k] for k in MATS]); c = np.zeros((s.n, s.n, 4), np.uint8); c[s.a, :3] = P[s.m, s.t][s.a]; c[s.a, 3] = 255; a, m = np.pad(s.a & ((s.t > 0) | (s.g < 40)), 1), np.pad(s.m, 1); n = s.n      # what is set by hand brings its own line
        for dy, dx in ((1, 0), (1, 2), (0, 1), (2, 1)): e = a[dy:dy + n, dx:dx + n] & (c[..., 3] == 0) & ~s.a; c[e, :3] = P[m[dy:dy + n, dx:dx + n][e], 0]; c[e, 3] = 255
        return Image.fromarray(c)

pick = lambda *q: np.select([c for c, _ in q[:-1]], [ID[k] for _, k in q[:-1]], ID[q[-1]])
def shell(s, W, D, H, th, tex, light, lining, part=1, deep=None):
    """an open box with thick walls: four outsides, the rim, and what one sees inside: light that lies at the bottom"""
    w, d = W / 2, D / 2; s.quad((-w, 0, d), (W, 0, 0), (0, H, 0), tex('front', W, H), part); s.quad((w, 0, d), (0, 0, -D), (0, H, 0), tex('side', D, H), part); s.quad((-w, 0, -d), (W, 0, 0), (0, H, 0), tex('front', W, H), part, n=(0, 0, -1)); s.quad((-w, 0, d), (0, 0, -D), (0, H, 0), tex('side', D, H), part, n=(-1, 0, 0))
    rim = tex('rim', W, th); s.quad((-w, H, d), (W, 0, 0), (0, 0, -th), rim, part); s.quad((-w, H, -d + th), (W, 0, 0), (0, 0, -th), rim, part); s.quad((-w, H, d), (th, 0, 0), (0, 0, -D), rim, part); s.quad((w - th, H, d), (th, 0, 0), (0, 0, -D), rim, part)
    i, k = w - th, d - th; deep = deep or H * .8
    def wall(dark):
        def f(a, b): q = (H - b) / deep; return np.where(q < .17, ID[lining], ID[light]), 0, None, np.where(q < .17, 2.2 - dark, np.select([q < .33, q < .52, q < .74], [2, 3, 4], 5) - dark)
        return f
    for o, u, dark, n in (((-i, 0, -k), (2 * i, 0, 0), 0, (0, 0, 1)), ((-i, 0, k), (0, 0, -2 * k), 1, (1, 0, 0))):
        o, u = np.array(o, float), np.array(u, float); L = np.linalg.norm(u); a, b = np.meshgrid(np.linspace(0, 1, int(L * 10)), np.linspace(0, 1, int(H * 10))); m, _, _, t = wall(dark)(a * L, b * H); s.put(o + a[..., None] * u + b[..., None] * np.array((0, H, 0)), np.array(n, float), m, flat=t, part=part + 10)
    s.quad((-i, .4, k), (2 * i, 0, 0), (0, 0, -2 * k), light, part + 10, flat=5)
def lid(s, W, prof, y0, th, tex, lining, light=None, part=2, lift=0, tab=0):
    """a hollow lid: the profile (z, y) from the front to the back, drawn out along x. light = colour that falls into it from below"""
    w = W / 2; prof = np.array(prof, float); L = np.r_[0, np.cumsum(np.hypot(*np.diff(prof, axis=0).T))]; n = int(L[-1] * 10); q = np.linspace(0, L[-1], n); z, y = np.interp(q, L, prof[:, 0]), np.interp(q, L, prof[:, 1]); dz, dy = np.interp(q, (L[1:] + L[:-1]) / 2, np.diff(prof[:, 0])), np.interp(q, (L[1:] + L[:-1]) / 2, np.diff(prof[:, 1]))
    if len(prof) < 8: i = np.clip(np.searchsorted(L, q, 'right') - 1, 0, len(prof) - 2); dz, dy = np.diff(prof[:, 0])[i], np.diff(prof[:, 1])[i]
    N = np.stack([0 * z, -dz, dy], -1); N /= np.linalg.norm(N, axis=1, keepdims=True); xs = np.linspace(-w, w, int(W * 10)); a, b = np.meshgrid(xs + w, q); P = np.stack([a - w, y0 + np.broadcast_to(y[:, None], a.shape), np.broadcast_to(z[:, None], a.shape)], -1); r = tex('top', W, L[-1])(a, b); s.put(P, np.broadcast_to(N[:, None], P.shape), r[0], r[1], part=part)
    mid = (prof[0, 0] + prof[-1, 0]) / 2; R = np.hypot(z - mid, y); t = np.linspace(0, 1, int(R.max() * 11))[:, None]; f = tex('cap', prof[0, 0] - prof[-1, 0], prof[:, 1].max()); cz, cy_ = mid + t * (z - mid), t * y
    for sx in (-1, 1): r = f(prof[0, 0] - cz, cy_, (1 - t) * R); s.put(np.stack([np.full(cz.shape, sx * w), y0 + cy_, cz], -1), np.array((sx, 0., 0)), r[0], r[1], part=part)
    k = 1 - th / (abs(prof[0, 0] - prof[-1, 0]) / 2); iz, iy = mid + (z - mid) * k, y * (1 - th / prof[:, 1].max()); xi = np.linspace(-w + th, w - th, int(W * 10)); a, b = np.meshgrid(xi, q); P = np.stack([a, y0 + np.broadcast_to(iy[:, None], a.shape), np.broadcast_to(iz[:, None], a.shape)], -1); h = 1 - b / L[-1] # 1 at the front of the lid, 0 at the hinge
    e = np.minimum(w - th - np.abs(a), np.minimum(b, L[-1] - b)); s.put(P, np.array((0, 0, 1.)), np.where(np.abs(a) < tab, ID['coral'], ID[lining]), flat=np.select([h < .2, h < .45, h < .8], [4, 3, 2], 2) + lift * (h < .999) - (e < 1.5), part=part + 10)
    cz, cy_ = mid + t * (iz - mid), t * iy; s.put(np.stack([np.full(cz.shape, -w + th), y0 + cy_, cz], -1), np.array((1., 0, 0)), lining, flat=1. + lift, part=part + 10)
    r = tex('rim', W, th); F, B = prof[0, 0], prof[-1, 0]
    for o, u, v in (((-w, y0, F), (W, 0, 0), (0, 0, -th)), ((-w, y0, B + th), (W, 0, 0), (0, 0, -th)), ((-w, y0, F), (th, 0, 0), (0, 0, B - F)), ((w - th, y0, F), (th, 0, 0), (0, 0, B - F))): s.quad(o, u, v, r, part, n=(0, -1, 0), flat=3.6)
def gap(s, W, D, y, a, light, th, less=0):
    """what shines between box and lid when it is lifted by the angle a"""
    w, d = W / 2 - th, D / 2 - th * .6; top = lambda z: (z + D / 2) * np.tan(a) + 1.5
    for o, u in (((-w, y - 1, d), (2 * w, 0, 0)), ((w, y - 1, d), (0, 0, -2 * d))):
        o, u = np.array(o, float), np.array(u, float); p, q = np.meshgrid(np.linspace(0, 1, int(np.abs(u).sum() * 10)), np.linspace(0, 1, 160)); h = top(o[2] + p * u[2]); P = o + p[..., None] * u; P[..., 1] += q * h; e = np.minimum(p, 1 - p) * np.abs(u).sum(); s.put(P, np.array((0, 0, 1.)), light, flat=4. - less + (np.abs(q - .36) < .2) * (e > 7) - (e < 2.4) - (q > .70) - (q > .86), part=30)

# ---- the three
SILK = dict(zip('o12345', [('coral', i) for i in range(6)]))
LOOP = '....ooooo..../..oo55444oo../.o55444433333/o5544444333333/o5444oooo33332/o444o1111o3322/o443o11112o322/o433o1112oo222/.o33322222222./.o2333222222o./..oo22222ooo../....ooooo....'
KNOT = '..oooo../.o5544o./o544433o/o444333o/o443332o/o433322o/.o3222o./..oooo..'
TAIL = '...oooo/..o444o/..o443o/.o443o./.o433o./o4433o./o433o../o3oo3o./oo..oo.'
def bow(s, c, big, ends):
    """two plump loops, a knot and two ends, set by hand; it is the same bow in every picture"""
    f = dict(key=SILK, fall=False, free=True)
    if not big: return s.badge(c, '..oooo...oooo../.o5554ooo4433o./o5544255424433o/o4411254321133o/o4411244321132o/o4333233223222o/.o3322o2o2222o./..oooo.o.oooo..', dx=-1, dy=-4, **f)
    s.badge(c, TAIL, dx=-7, dy=4, **f); s.badge(c, TAIL, dx=7, dy=5, mirror=True, **f)
    s.badge(c, LOOP, dx=-8, dy=-5, **f); s.badge(c, LOOP.replace('5', '4'), dx=8, dy=-4, mirror=True, **f); return s.badge(c, KNOT, dy=-3, **f)
def gift(s, W, D, H, state, big):
    lip, over, rw = (6.4, 1.4, 6.2) if big else (4.4, .9, 3.6); a = (0, .34, 2.12)[state]; th = 1.6 if big else 1.1; half = rw / 2
    def tex(face, w, h):
        def f(p, q, *_):
            r = np.abs(p - w / 2) < half
            if face == 'rim': return pick((r & (w > 9), 'coral'), 'mint'), 0
            return pick((r, 'coral'), 'mint'), -1. * (q > h - lip - .6) * (state == 0) + 0 * p
        return f
    def cover(face, w, h):
        def f(p, q, e=None):
            r = np.abs(p - w / 2) < half
            if face == 'rim': return pick((r & (w > 9), 'coral'), 'cream'), 0
            return pick((r | (np.abs(q - h / 2) < half) & (face == 'top'), 'coral'), 'cream'), 0 * p
        return f
    shell(s, W, D, H, th, tex, 'warm', 'mint'); w, d = W + 2 * over, D / 2 + over; y0 = H - lip + 1.6 if state < 2 else H - .5; x, z = W / 2, D / 2; up = y0 + lip
    if state == 1: gap(s, W, D, H, a, 'warm', th, 1)
    y0 += (state == 1) * 1.2; up = y0 + lip; turn = (y0 + (lip - 1.6 if state == 1 else 0), -D / 2 - (over if state == 2 else 0), a); s.hinge(*turn); lid(s, w, [(d, 0), (d, lip), (-d, lip), (-d, 0)], y0, th, cover, 'cream', lift=1, tab=half)
    s.hinge(); s.pixels().tidy(); mint, body = ('mint',), (1,)
    if big: # dots, set by hand so that all have the same shape
        for i in range(-3, 4):
            for j in range(3):
                if (i + j) % 2 == 0: s.stamp((i * 5.4 + (1.6 if i > 0 else -1.6), 3.2 + j * 6, z), 'ab/bb', dict(a=('cream', 4), b=('cream', 3)), mint, 0)
        for i in (-9.4, -5.4, 5.6, 9.4):
            for j in (0, 1): s.stamp((x, 4.6 + j * 9 + (3 if abs(i) > 6 else 0), -i), 'b/b', dict(b=('cream', 2)), mint, 0)
    s.rule((x, 0, z), (x, H, z), None, 1, parts=body, dx=-1); s.rule((-x, 0, z), (x, 0, z), None, -1, parts=body, dy=-1); s.rule((x, 0, z), (x, 0, -z), None, -1, parts=body, dy=-1)
    for k in (-1, 1): s.rule((k * half, 0, z), (k * half, H, z), 'coral', 4 if k < 0 else 2, parts=body, dx=-(k > 0)); s.rule((x, 0, -k * half), (x, H, -k * half), 'coral', 2 if k < 0 else 1, parts=body, dx=-(k > 0))
    if state: s.rule((-x, H, z), (x, H, z), None, 0, parts=body, to=5); s.rule((-x, H, z), (x, H, z), None, 0, parts=body, dy=1, to=4)
    if state < 2:
        s.hinge(*turn); L = (2,); e = w / 2
        s.rule((-e, up, d), (e, up, d), None, 0, parts=L, to=5); s.rule((e, up, d), (e, up, -d), None, 0, parts=L, to=5 if big else 4); s.rule((e, y0, d), (e, up, d), None, 0, parts=L, dx=-1, to=4)
        if 1: s.rule((-e, y0, d), (e, y0, d), None, 0, parts=L, dy=-1, to=2); s.rule((e, y0, d), (e, y0, -d), None, 0, parts=L, dy=-1, to=1)
        s.rule((half, up, d), (half, up, -d), None, -1, ('coral',), parts=L, dx=-1); s.rule((-e, up, half), (e, up, half), None, -1, ('coral',), parts=L, dy=-1); s.rule((half, y0, d), (half, up, d), None, -1, ('coral',), parts=L, dx=-1)
        s.hinge()
    s.lines(seam=(None, 0) if state == 0 else None)
    if state < 2: s.hinge(*turn); bow(s, (0, up, 0), big, big); s.hinge()
    return s

def plates(w, h, c):
    """corner plates with a cut corner"""
    return lambda p, q: (np.minimum(p, w - p) + np.minimum(q, h - q) < c)
METAL = dict(zip('o12345', [('bronze', i) for i in range(6)])) | dict(zip('abcde', [('gem', i) for i in range(1, 6)]))
ROYAL = dict(zip('o12345', [('gold', i) for i in range(6)])) | dict(zip('abcde', [('ame', i) for i in range(1, 6)]))
def edges(s, W, D, H, part, metal, y0=0, state=0):
    """light on the edges that one sees, dark at the foot"""
    x, z = W / 2, D / 2; P = (part,); s.rule((x, y0, z), (x, y0 + H, z), None, 1, parts=P, dx=-1); s.rule((-x, y0, z), (x, y0, z), None, -1, parts=P, dy=-1); s.rule((x, y0, z), (x, y0, -z), None, -1, parts=P, dy=-1)
def rim(s, mat):
    """the upper edge of a lid that stands open keeps one tone, and its side has no nubs"""
    up, k = np.pad(s.a, 1)[:-2, 1:-1], ID[mat]; q = np.pad(s.a, ((1, 2), (0, 1))); n = s.n; nub = s.a & q[2:n + 2, :n] & ~q[:n, :n] & ~q[3:n + 3, :n] & ~q[1:n + 1, 1:] & ~q[2:n + 2, 1:] & (s.g == 2)
    s.a[nub | np.roll(nub, 1, 0)] = False; s.t[s.a & ~up & (s.m == k) & (s.t == 3) & (s.g == 2) & (np.roll(s.t, -1, 0) == 4) & (np.roll(s.m, -1, 0) == k)] = 4
def rivets(s, W, D, H, c, mat):
    for x, y in ((-1, 0), (1, 0), (-1, 1), (1, 1)): s.stamp((x * (W / 2 - c), H - c if y else c, D / 2), 'a', dict(a=(mat, 5)), (mat,)); s.stamp((x * (W / 2 - c), H - c if y else c, D / 2), 'a', dict(a=(mat, 1)), (mat,), dx=1, dy=1)

def azure(s, W, D, H, state, big):
    a = (0, .32, 2.10)[state]; c, th = (8.6, 2) if big else (5, 1.4); o = .9 if big else .5; x, z = W / 2, D / 2; d = z + o; e = x + o
    def tex(face, w, h):
        P = plates(w, h, c)
        def f(p, q, *_):
            if face == 'rim': return 'bronze', 0.
            m = P(p, q); return pick((m, 'bronze'), 'blue'), -1. * (~m & plates(w, h, c + (1.5 if big else 1.2))(p, q)) - .0 * q
        return f
    up = 11 if big else 6.6; lo = 4.4 if big else 2.6; cut = D * .27; prof = [(d, 0), (d, lo), (d - cut, up), (-d + cut, up), (-d, lo), (-d, 0)]; slope = np.hypot(cut, up - lo); bw = 3 if big else 1.9
    def cover(face, w, h):
        def f(p, q, e=None):
            if face == 'rim': return 'bronze', 0.
            if face == 'top': r = np.minimum(p, w - p); m = (r < bw) | (r + np.abs(q - lo) < c * .82) | (r + q < c * .82); return pick((m, 'bronze'), 'blue'), -1. * (~m & ((r < bw + 1.1) | (r + np.abs(q - lo) < c * .82 + 1.4))) * (p < w / 2)
            m = (e < (2.6 if big else 1.6)) | (np.minimum(p, w - p) + q < c * .8); return pick((m, 'bronze'), 'blue'), -1. * (~m & (e < 3.8) & big)
        return f
    shell(s, W, D, H, th, tex, 'cyan', 'navy')
    if big: [s.block(i - 2.4, i + 2.4, -2, .4, k - 2.4, k + 2.4, 'bronze', 1, -.6) for i in (-x + 2.6, x - 2.6) for k in (-z + 2.6, z - 2.6)]
    if state == 1: gap(s, W, D, H, a, 'cyan', th)
    turn = (H, -z, a); s.hinge(*turn); lid(s, W + 2 * o, prof, H, th, cover, 'navy'); s.hinge(); s.pixels().tidy(); wood = ('blue',)
    if big: # boards, and what time did to them
        s.rule((-x, H * .5, z), (x, H * .5, z), 'blue', 2, wood, parts=(1,)); s.rule((x, H * .5, z), (x, H * .5, -z), 'blue', 1, wood, parts=(1,)); s.rule((-x, H * .5, z), (x, H * .5, z), 'blue', 4, wood, parts=(1,), dy=1)
        s.rule((-W * .22, 0, z), (-W * .22, H * .5 - .5, z), 'blue', 2, wood, parts=(1,), dy=1); s.rule((W * .27, H * .5, z), (W * .27, H, z), 'blue', 2, wood, parts=(1,))
        rivets(s, W, D, H, 2.6, 'bronze')
        for i, y, k in ((-x + 4.2, 1.6, 'pq/.p'), (x - 3.2, H - 4.6, 'p/pq'), (x - 5.4, 1.4, 'qp')): s.stamp((i, y, z), k, dict(p=('patina', 3), q=('patina', 4)), ('bronze',))
    edges(s, W, D, H, 1, 'bronze')
    if state: s.rule((-x, H, z), (x, H, z), 'bronze', 5, ('bronze',), parts=(1,)); s.rule((-x, H, z), (x, H, z), None, 1, wood, parts=(1,), dy=1)
    if state: s.badge((0, H - 3, z), '.oooooo./o554443o/o43oo32o/o33oo22o/.o3222o./..oooo..', METAL)
    if state < 2:
        s.hinge(*turn); T = (2,); s.rule((-e, H + lo, d), (e, H + lo, d), None, 0, parts=T, to=4); s.rule((-e, H + up, d - cut), (e, H + up, d - cut), None, 0, parts=T, to=5); s.rule((-e, H, d), (e, H, d), None, 0, parts=T, dy=-1, to=4 if state else 2); s.rule((e, H, d), (e, H + lo, d), None, 1, parts=T, dx=-1)
        s.rule((e, H + lo, d), (e, H + up, d - cut), None, 1, parts=T, dx=-1)
        m = lo + (up - lo) * .5; f = d - cut * .5
        if big:
            s.rule((-e, H + up, 0), (e, H + up, 0), 'blue', 3, wood, parts=T)
            s.badge((0, H + m + 1.4, f - .6), '..ggggg../.ggg#ggg./ggg#g#ggg/gg#g5g#gg/ggg#g#ggg/g#gg#gg#g/gg#g#g#gg/.gg###gg./..ggggg..', {'g': ('blue', 2), '#': ('cyan', 4), '5': ('cyan', 5)}, on=wood, fall=False, dy=state)
            s.stamp((-e + 1.6, H + m, f), 'p/q/p', dict(p=('patina', 4), q=('patina', 3)), ('bronze',)); s.stamp((e - 3, H + 2, d), 'pq', dict(p=('patina', 4), q=('patina', 3)), ('bronze',))
        else: s.badge((0, H + m + 1, f), '..g../.g#g./g#5#g/.g#g./..g..', {'g': ('blue', 2), '#': ('cyan', 4), '5': ('cyan', 5)}, on=wood, fall=False)
        if big: s.badge((0, H - 1.4, d), '...oooo.../.oo5544oo./o54oooo43o/o5oeedco3o/o4oeddco3o/o4oddcbo2o/o4occbbo2o/o33oooo22o/.oo3322oo./...oooo...', METAL)
        else: s.stamp((0, H - .8, d), '.ooooo./o54443o/o4edb2o/o4dba2o/o33222o/.ooooo.', METAL, slope=0)
        s.hinge()
    if state == 2: rim(s, 'bronze')
    return s.lines(seam=(None, 0) if state == 0 else None)

def royal(s, W, D, H, state, big):
    a = (0, .32, 2.16)[state]; bw, c, th = (2.2, 7.6, 2) if big else (1.3, 4.2, 1.4); o = .9 if big else .5; rib = W * .28; x, z = W / 2, D / 2; d = z + o; e = x + o
    def tex(face, w, h):
        def f(p, q, *_):
            if face == 'rim': return 'gold', .3
            u, v = np.minimum(p, w - p), np.minimum(q, h - q); m = (u < bw) | (v < bw) | plates(w, h, c)(p, q); n = 1.3; k = (u < bw + n) | (v < bw + n) | plates(w, h, c + n * 1.3)(p, q); return pick((m, 'gold'), 'violet'), -1. * (~m & k) - (m & (q > bw - .1) & (q < h / 2)) * 0.
        return f
    lo, up = (4, 12.6) if big else (2.4, 7.8); A = np.linspace(0, np.pi, 40); prof = [(d, 0)] + [(d * np.cos(t), lo + (up - lo) * np.sin(t)) for t in A] + [(-d, 0)]
    def cover(face, w, h):
        def f(p, q, e=None):
            if face == 'rim': return 'gold', .3
            if face == 'top': u = np.minimum(p, w - p); g = np.abs(np.abs(p - w / 2) - rib); m = (u < (3 if big else 1.8)) | (q < bw + .3) | big & (g < 1.5) | (u + q < c * 1.1); k = (q < bw + 1.6) | big & (g < 2.7) & (p > w / 2 - rib) | (u < 4.2) & (p < w / 2) & big; return pick((m, 'gold'), 'violet'), -1. * (~m & k)
            m = (e < bw + .2) | (q < bw) | (np.minimum(p, w - p) + q < c * .8); return pick((m, 'gold'), 'violet'), -1. * (~m & (e < bw + 1.5))
        return f
    shell(s, W, D, H, th, tex, 'glow', 'plum')
    if big: [s.ball((i, -.6, k), (2.7, 2.1, 2.7), 'gold', 1, 0) for i in (-x + 2, x - 2) for k in (-z + 2, z - 2)]
    if state == 1: gap(s, W, D, H, a, 'glow', th)
    turn = (H, -z, a); s.hinge(*turn); lid(s, W + 2 * o, prof, H, th, cover, 'plum'); s.hinge(); s.pixels().tidy(); wood = ('violet',); G = ('gold',)
    edges(s, W, D, H, 1, 'gold')
    for y, t in ((bw, -1), (H, 1)): s.rule((-x, y, z), (x, y, z), None, t if state or y < H else 0, G, parts=(1,), dy=-(y < H)); s.rule((x, y, z), (x, y, -z), None, t if state or y < H else 0, G, parts=(1,), dy=-(y < H))
    if big:
        rivets(s, W, D, H, 2.9, 'gold'); K = {'g': ('gold', 3), 'h': ('gold', 4), 'k': ('gold', 2), 'x': ('ame', 4), 'y': ('ame', 3)}; y = H * .47
        for i in (-1, 1): s.badge((i * W * .26, y + .2, z), '.hh....hh./h..h..h..g/h.h.xy.h.g/.h..yy..g./..hg..gg../....gk....', K, on=wood)
        s.stamp((x, y, 0), '.g./gxk/.k.', K, wood, slope=-1)
    if state: s.badge((0, H - 3, z), '.oooooo./o554443o/o43oo32o/o33oo22o/.o3222o./..oooo..', ROYAL)
    if state < 2:
        s.hinge(*turn); T = (2,); at = lambda t: (H + lo + (up - lo) * np.sin(t), d * np.cos(t)); s.rule((-e, H, d), (e, H, d), None, 0, parts=T, dy=-1, to=4 if state else 2); s.rule((e, H, d), (e, H + lo, d), None, 1, parts=T, dx=-1); s.rule((-e, H + bw, d), (e, H + bw, d), None, 0, G, parts=T, to=4)
        y, f = at(1.05); s.rule((-e, y, f), (e, y, f), None, 0, parts=T, to=5)                                  # the lacquer shines
        if big:
            s.rule((-e, y, f), (e, y, f), None, 0, wood, parts=T, dy=1, to=4)
        if big: s.badge((0, H + 1.4, d), '.....oo...../....o55o..../oo..o54o..oo/o5o.o44o.o4o/o54oo44oo43o/o5444444433o/o444oooo333o/o44oeddco33o/o44oddcbo32o/o43odcbbo22o/.o33obbo22o./..o322222o../...oooooo...', ROYAL)
        else: s.stamp((0, H + 1.2, d), '.o..o..o./o5oo5oo4o/o54o5o43o/o5544433o/o44edb33o/o43dba32o/.o33222o./..ooooo..', ROYAL, slope=0)
        s.hinge()
    if state == 2: rim(s, 'gold')
    return s.lines(seam=('glow', 2) if state == 0 else None)

KINDS = [(gift, dict(W=41, D=23.4, H=20.4)), (azure, dict(W=40.5, D=25, H=18.4)), (royal, dict(W=40.5, D=25, H=18.2))]
SMALL = [(gift, dict(W=19.4, D=15.4, H=11.2)), (azure, dict(W=20.6, D=13.4, H=11)), (royal, dict(W=20.6, D=13.4, H=10.6))]
def draw(kind, n, dim, state, big, foot, cx):
    s = Scene(n, cx, 0); s.oy = foot - (dim['W'] / 2 * sy + dim['D'] / 2 * cy) * sp - (0 if kind is gift or not big else 1.8); return kind(s, **dim, state=state, big=big).out()
def main(out):
    os.makedirs(out, exist_ok=True); icons, boxes = Image.new('RGBA', (90, 30)), Image.new('RGBA', (216, 216))
    for r, (k, d) in enumerate(SMALL): icons.paste(draw(k, 30, d, 0, False, 27.2, 15), (r * 30, 0))
    for r, (k, d) in enumerate(KINDS): [boxes.paste(draw(k, 72, d, st, True, 65, 34.5), (st * 72, r * 72)) for st in range(3)]
    icons.save(out + '/icons.png', optimize=True); boxes.save(out + '/boxes.png', optimize=True)
    z = lambda im, k: im.resize((im.width * k, im.height * k), 0); W = 216 * 6; sheet = Image.new('RGBA', (W * 2, W + 220)); 
    for i, bg in enumerate(((206, 238, 222, 255), (26, 58, 48, 255))):
        t = Image.new('RGBA', (W, W + 220), bg); t.alpha_composite(z(boxes, 6)); t.alpha_composite(z(icons, 6), (20, W + 20)); t.alpha_composite(z(icons, 2), (620, W + 60)); t.alpha_composite(icons, (860, W + 75)); t.alpha_composite(boxes, (1010, W + 2)); sheet.paste(t, (i * W, 0))
    sheet.save(out + '/sheet.png')
if __name__ == '__main__': main(sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.abspath(__file__)))
