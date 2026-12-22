"""The owner's 60 painted creatures (b_new01..60) in high detail: the same rigs and motions as art/boss_puppet.py, but cut and
moved at double the old size and only then brought to the size the lane battle draws them at, one sheet pixel per screen pixel
like the knights of art/hd_puppet.py. Packed: `res`, `size`, `anims.*.each` = one box [x, y, w, h, dx, dy] per frame.

    python3 art/boss_hd.py build OUTDIR 1 [2 ...]     # b_newNN.webp + b_newNN.json in OUTDIR (nothing in the game is touched)
    python3 art/boss_hd.py install OUTDIR [1 2 ...]   # copy into the game and rewrite the entries of sprites.json
"""
import json, os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageFilter
import boss_cutout as bc
import boss_puppet as bp
from boss_rigs import RIGS

MAXT = 4096      # the largest texture side many phones take
K = 2            # sheet px per old px while cutting and moving
# the largest scale core/roster.ts draws each one at (EnemyDef.look); the battle shows 2 screen px per world px
LOOK = {1: 0.754, 3: 0.86, 4: 0.807, 5: 0.83, 6: 0.686, 7: 0.852, 8: 0.814, 9: 0.799, 11: 0.648, 13: 0.678, 14: 0.784, 15: 0.777, 20: 0.769, 21: 0.739, 23: 0.67, 26: 0.761, 28: 0.716, 29: 0.822, 33: 0.64, 34: 0.792, 36: 0.731, 38: 0.663, 41: 0.701, 43: 0.723, 44: 0.693, 48: 0.655, 54: 0.845, 55: 0.837, 56: 0.708, 58: 0.746, 10: 0.6, 16: 0.6, 18: 0.6, 24: 0.6, 30: 0.6, 31: 0.6, 39: 0.6, 40: 0.6, 45: 0.6, 46: 0.6, 49: 0.6, 51: 0.6, 52: 0.6, 57: 0.6, 2: 0.5, 12: 0.5, 17: 0.5, 19: 0.5, 22: 0.5, 25: 0.5, 27: 0.5, 32: 0.5, 35: 0.5, 37: 0.5, 42: 0.5, 47: 0.5, 50: 0.5, 53: 0.5, 59: 0.5, 60: 0.5}


# what the finer cut needs beside boss_rigs.py, in the same old px: `solid` = polygons never opened (white that belongs to the
# figure), `parts` = other outlines for a part (a pole without the robe behind it), None = the part stays still
ALL = [(-9, -9), (999, -9), (999, 176), (-9, 176)]
FIX = {
    1: dict(solid=[[(63, 36), (77, 36), (77, 58), (63, 58)]], parts=dict(weapon=dict(poly=[(12, 0), (37, 0), (37, 60), (34, 70), (34, 92), (30, 98), (30, 184), (23, 184), (23, 98), (19, 98), (19, 150), (0, 150), (0, 28)]))),
    3: dict(solid=[ALL, [(58, 28), (77, 28), (77, 52), (58, 52)]], bits=True), 10: dict(solid=[[(18, 28), (80, 28), (80, 100), (36, 122), (20, 104)]]), 18: dict(solid=[[(4, 6), (60, 6), (64, 150), (4, 150)]]),
    6: dict(parts=dict(weapon=dict(poly=[(6, 0), (32, 0), (32, 45), (24, 60), (24, 88), (20, 92), (20, 184), (14, 184), (14, 60), (8, 48)]))),
    7: dict(parts=dict(armF=dict(poly=[(0, 92), (31, 92), (31, 132), (4, 132)]))),
    11: dict(parts=dict(weapon=dict(poly=[(0, 0), (46, 0), (46, 48), (36, 60), (36, 88), (28, 92), (28, 184), (21, 184), (21, 92), (16, 92), (16, 140), (0, 140)]))),
    17: dict(parts=dict(tail=dict(poly=[(0, 5), (47, 5), (46, 36), (30, 40), (28, 70), (6, 70)]))),
    20: dict(parts=dict(armF=dict(poly=[(4, 36), (38, 36), (41, 80), (43, 112), (40, 131), (8, 131)]), armB=dict(poly=[(96, 52), (124, 52), (126, 132), (103, 132), (101, 100)]))),
    21: dict(parts=dict(weapon=dict(amp=.3)), solid=[[(4, 146), (12, 158), (22, 163), (34, 163), (46, 155), (51, 146), (58, 146), (56, 162), (38, 173), (18, 173), (4, 162)]]),
    22: dict(back=False, parts=dict(wingF=dict(poly=[(72, 0), (124, 0), (124, 100), (95, 104), (86, 98), (90, 66), (84, 52), (72, 50)]))),
    23: dict(parts=dict(weapon=dict(poly=[(6, 0), (46, 0), (46, 52), (31, 58), (31, 70), (28, 74), (28, 184), (23, 184), (23, 74), (20, 70), (20, 58), (6, 52)]))),
    26: dict(parts=dict(armB=dict(poly=[(0, 0), (40, 0), (40, 100), (34, 125), (28, 150), (26, 184), (0, 184)], fill='band'), armF=dict(poly=[(78, 6), (116, 6), (116, 184), (97, 184), (92, 140), (82, 105)], fill='band'))),
    28: dict(solid=[[(52, 46), (120, 46), (120, 172), (52, 172)]], parts=dict(warp=None)), 29: dict(parts=dict(wingB=dict(amp=.2), head=None)),
    39: dict(solid=[ALL]), 41: dict(solid=[[(20, 60), (74, 60), (76, 172), (20, 172)]]), 42: dict(solid=[ALL], parts=dict(head=None, jaw=None, legM=dict(amp=.5), legB=dict(amp=.5))),
    40: dict(parts=dict(armF=dict(poly=[(2, 66), (28, 66), (24, 84), (20, 100), (20, 128), (2, 128)]), armB=dict(poly=[(100, 66), (124, 66), (126, 128), (105, 128), (105, 90)]))),
    43: dict(solid=[[(34, 0), (110, 0), (110, 165), (34, 165)]], parts=dict(weapon=dict(poly=[(0, 44), (24, 44), (27, 70), (25, 95), (31, 100), (31, 118), (28, 122), (28, 148), (0, 148)], amp=.4))),
    45: dict(parts=dict(legF=None, weapon=dict(poly=[(88, 0), (122, 0), (122, 60), (117, 84), (116, 108), (84, 108), (84, 98), (88, 70)], amp=.45))),
    46: dict(parts=dict(weapon=dict(poly=[(2, 0), (52, 0), (52, 40), (40, 46), (46, 60), (50, 90), (43, 96), (43, 148), (53, 150), (53, 184), (28, 184), (28, 150), (34, 146), (34, 96), (24, 88), (24, 46), (2, 40)]))),
    48: dict(parts=dict(weapon=dict(poly=[(66, 20), (107, 32), (100, 104), (84, 104), (48, 88)]))), 49: dict(parts=dict(armB=dict(poly=[(76, 42), (126, 42), (126, 70), (116, 140), (106, 140), (98, 118), (84, 108), (76, 80)]))),
    50: dict(parts=dict(weapon=dict(amp=.2))), 52: dict(back=False, parts=dict(wingB=dict(amp=.4), wingF=dict(amp=.4))),
    53: dict(parts=dict(legF=dict(poly=[(56, 112), (76, 112), (80, 150), (97, 184), (62, 184), (60, 150)]))), 54: dict(parts=dict(wingB=dict(amp=.25))),
    57: dict(parts=dict(armB=dict(amp=.35), armF=dict(amp=.35))),
    51: dict(solid=[[(60, 82), (95, 82), (95, 114), (60, 114)]]), 58: dict(parts=dict(armB=None, armF=None)), 59: dict(solid=[[(10, 30), (150, 30), (150, 130), (10, 130)]]),
}
# mostly pale figures: slivers of paper at their edges cannot be told from their own colour and stay
PALE = {3, 6, 8, 10, 18, 20, 28, 32, 36, 39, 41, 42, 43, 54, 58, 59}


def res(n): return 2 * LOOK[n]


def rig_of(n):
    f = FIX.get(n, {}).get('parts', {}); return dict(RIGS[n], back=FIX.get(n, {}).get('back', True), parts=[dict(p, **f.get(p['name'], {})) for p in RIGS[n]['parts'] if f.get(p['name'], 1) is not None])


def _poly(shape, polys, n, flip):
    """polygons in old-figure px -> mask over the source crop"""
    w, h = Image.open(bp.PX(n)).size; f = np.zeros(shape, bool)
    for q in polys: f |= bp.poly_mask(shape, [((w - x if flip else x) * shape[1] / w, y * shape[0] / h) for x, y in q])
    return f


def open_holes(rgb, mask, bg, polys, solid, pale):
    """sheet paper seen through the figure (between arm and body, through a ring) is still in the mask: flat areas of the
    paper's own colour are cut out, except in `solid` (`polys` = the same outlines one by one, for white wholly inside one)"""
    a = rgb.astype(np.float32); k = (a @ bg) / (bg @ bg); res = np.linalg.norm(a - k[..., None] * bg, axis=2); st = bc._step(a); H = mask.shape[0]
    m = mask & (res < 8) & (k > .9) & (k < 1.07) & (st < 14); core = np.array(Image.fromarray(m.astype(np.uint8) * 255).filter(ImageFilter.MinFilter(3))) > 0
    lab, c = bc.label(core); size = np.bincount(lab.ravel()); h = np.isin(lab, [i for i in range(1, c + 1) if size[i] >= 10]) & ~solid
    out = mask & ~(bc._dilate(h, 3) & (res < 26) & (k > .72) & ~solid)
    if not pale:            # slivers between tufts, fingers, links: near the outline, down to a few px
        near = bc._dilate(~out, 7); sl = out & near & (res < 11) & (k > .86) & (k < 1.08) & ~solid; lab, c = bc.label(sl, conn8=True); size = np.bincount(lab.ravel()); sl = np.isin(lab, [i for i in range(1, c + 1) if size[i] >= 5])
        out &= ~(bc._dilate(sl, 1) & (res < 30) & (k > .68) & ~solid)
    # the shadow on the floor: paper made darker, in the lowest strip, reached from outside
    band = np.zeros_like(mask); band[int(H * .86):] = True; band &= ~solid; paper = band & (res < 26) & (k > .5) & (k < 1.1)
    sh = paper & out & (res < 16) & (st < 34); lab, c = bc.label(sh); size = np.bincount(lab.ravel()); touch = np.unique(lab[bc._dilate(~out, 2) & sh]); out &= ~np.isin(lab, [i for i in touch if i > 0 and size[i] >= 4])
    for _ in range(3): out &= ~(paper & bc._dilate(~out, 1))
    # what is left of it is streaks: nothing under 4 px tall stays there unless it is really coloured
    run = np.zeros(mask.shape, int); up = np.zeros(mask.shape, int)
    for y in range(int(H * .86) - 8, H): run[y] = np.where(out[y], run[y - 1] + 1, 0)
    for y in range(H - 1, int(H * .86) - 9, -1): up[y] = np.where(out[y], np.maximum(run[y], up[y + 1] if y + 1 < H else 0), 0)
    out &= ~(band & (up < 5) & (res < 34) & (k > .3))
    # a hole wholly inside a `solid` polygon was the figure's own white
    for z in polys:
        gap = z & ~out; lab, c = bc.label(gap); rim = np.unique(lab[gap & bc._dilate(~z, 1)]); out |= gap & ~np.isin(lab, rim)
    # crumbs that no longer hang on anything
    lab, c = bc.label(out, conn8=True); size = np.bincount(lab.ravel()); size[0] = 0; near = bc._dilate(lab == size.argmax(), 12)
    return np.isin(lab, [i for i in np.unique(lab[near]) if i and size[i] >= 30])


def figure(n, S):
    s = (n - 1) // 10 + 1; name = f'sheet{s:02d}'
    rgb = np.array(Image.open(os.path.join(bc.SRC_NEW, name + '.webp')).convert('RGB')); solid, bg = bc.segment(rgb)
    x0, y0, x1, y1, m = bc.split_figures(solid)[(n - 1) % 10]; crop = rgb[y0:y1 + 1, x0:x1 + 1]; mask = bc.clean_figure(crop, m, bg)
    flip = (n - 1) % 10 + 1 in bc.FLIPS.get(name, []); own = FIX.get(n, {}).get('solid', [])
    mask = open_holes(crop, mask, bg, [_poly(mask.shape, [q], n, flip) for q in own if q is not ALL], _poly(mask.shape, own, n, flip), n in PALE)
    if (n - 1) % 10 + 1 in bc.FLIPS.get(name, []): crop, mask = crop[:, ::-1], mask[:, ::-1]
    w, h = Image.open(bp.PX(n)).size; tw, th = round(w * S), round(h * S)          # exactly S times the old figure, so its rig fits
    ma = mask.astype(np.float32); ch = [np.array(Image.fromarray(np.ascontiguousarray(q), 'F').resize((tw, th), Image.LANCZOS if tw > mask.shape[1] else Image.BOX)) for q in [crop[..., i].astype(np.float32) * ma for i in range(3)] + [ma]]
    al = ch[3]; col = np.dstack(ch[:3]) / np.maximum(al[..., None], .05); sil = al >= .5
    col = np.where(sil[..., None], col, col[sil].mean(0)).clip(0, 255).astype(np.uint8)
    q = np.array(Image.fromarray(col).filter(ImageFilter.UnsharpMask(1.2, 70, 2))).astype(np.float32); g = q.mean(-1, keepdims=True)
    q = ((g + (q - g) * 1.12 - 128) * 1.06 + 128).clip(0, 255); out = np.zeros((th, tw, 4), np.uint8); out[..., :3] = np.where(sil[..., None], q, 0); out[..., 3] = sil * 255
    return out


def scaled(rig, S):
    r = dict(rig, parts=[]); k = lambda q: [(x * S, y * S) for x, y in q]
    for p in rig['parts']:
        p = dict(p, poly=k(p['poly']), pivot=(p['pivot'][0] * S, p['pivot'][1] * S))
        if 'minus' in p: p['minus'] = [k(c) for c in p['minus']]
        if isinstance(p.get('fill'), int) and not isinstance(p.get('fill'), bool): p['fill'] = round(p['fill'] * S)
        r['parts'].append(p)
    return r


def box(q, r):
    """mean over a (2r+1) px square; the picture library blurs no float images"""
    for ax in (0, 1):
        c = np.cumsum(np.pad(q.astype(np.float64), [(r + 1, r) if a == ax else (0, 0) for a in (0, 1)]), axis=ax); n = c.shape[ax]
        q = (np.take(c, range(2 * r + 1, n), ax) - np.take(c, range(0, n - 2 * r - 1), ax)) / (2 * r + 1)
    return q.astype(np.float32)


def under(body, hole, reach):
    """paint the body on into the hole a part leaves, up to `reach` px: colours spread softly from the edge, a little darker (the
    part's own shade lies there), with the grain of the painting so it does not read as a blur"""
    have = body[..., 3] > 0; grow = have.copy()
    for _ in range(reach): grow |= bp_nb(grow) & hole
    new = grow & ~have
    if not new.any(): return body
    v = body[..., :3].astype(np.float32) * have[..., None]; w = have.astype(np.float32); acc = np.zeros_like(v); aw = np.zeros_like(w); left = np.ones_like(w)
    for r in (2, 5, 11, 24, 50):
        b = [box(q, r) for q in (v[..., 0], v[..., 1], v[..., 2], w)]; t = np.clip(b[3] * 6, 0, 1) * left; acc += t[..., None] * np.dstack(b[:3]) / np.maximum(b[3], 1e-4)[..., None]; aw += t; left *= 1 - np.clip(b[3] * 6, 0, 1)
    c = acc / np.maximum(aw, 1e-4)[..., None]; g = np.random.default_rng(5).normal(0, 9, (have.shape[0] // 2 + 1, have.shape[1] // 2 + 1)).repeat(2, 0).repeat(2, 1)[:have.shape[0], :have.shape[1]]
    out = body.copy(); out[new, :3] = np.clip(c[new] * .72 + g[new][:, None], 0, 255); out[new, 3] = 255
    return out


def bp_nb(m):
    q = np.pad(m, 1); return q[:-2, 1:-1] | q[2:, 1:-1] | q[1:-1, :-2] | q[1:-1, 2:]


def cut(sp, rig, S):
    """bp.cut_parts, but the body goes on under every part along the whole cut (rig part `fill`: px, 'all' or 0; default 9 old px)"""
    bare = dict(rig, parts=[dict(p, fill=0) for p in rig['parts']]); body, parts = bp.cut_parts(sp, bare)
    back = np.zeros_like(sp)
    for q, p in zip(parts, rig['parts']):
        if q.get('z', 1) < 0:       # a part behind the body: what shows when it swings away lies behind it too, never over it
            if not p.get('back', True): continue
            u = under(np.where(q['mask'][..., None], 0, sp).astype(np.uint8), q['mask'], round(9 * S)); m = (u[..., 3] > 0) & q['mask']; back[m] = u[m]; continue
        if 'over' in p:         # an arm hanging in front of the cape: the cape goes on under it
            c = next(c for c in parts if c['name'] == p['over']); u = under(np.where(c['mask'][..., None], sp, 0).astype(np.uint8), q['mask'], 400); m = q['mask'] & (u[..., 3] > 0); c['img'] = c['img'].copy(); c['img'][m] = u[m]
        f = p.get('fill', 'band'); f = 9 * S if f == 'band' else 400 if f == 'all' else f
        if f: body = under(body, q['mask'], round(max(f, 5 * S)))
        # and the part goes on a little under its neighbours at the joint, so a turn does not tear it off
        jy, jx = q['pivot'][1], q['pivot'][0]; Y, X = np.mgrid[0:sp.shape[0], 0:sp.shape[1]]; ys, xs = np.nonzero(q['mask'])
        if len(ys):
            ext = max(np.ptp(ys), np.ptp(xs)); near = (sp[..., 3] > 0) & ~q['mask'] & ((Y - jy) ** 2 + (X - jx) ** 2 < (min(.3 * ext, 16 * S)) ** 2); more = q['mask'].copy()
            for _ in range(round(4 * S)): more |= bp_nb(more) & near
            q['img'] = q['img'].copy(); k = more & ~q['mask']; q['img'][k] = sp[k]
    if back.any() and rig.get('back', True): parts.append(dict(name='back', z=-99, img=back, pivot=(0, 0), dir=1, mask=back[..., 3] > 0))
    return body, parts


def tidy(f, least=700):
    """drop the crumbs a turning part tears loose: pieces under `least` px that touch nothing else (joined row runs)"""
    a = f[..., 3] > 0; h, w = a.shape; e = np.diff(np.pad(a, ((0, 0), (1, 1))).astype(np.int8).ravel()); flat = np.flatnonzero(e)
    run = np.stack([flat[::2], flat[1::2]], 1); wide = w + 2; ys = run[:, 0] // wide; x0, x1 = run[:, 0] % wide, run[:, 1] % wide; x1[x1 == 0] = wide
    top = list(range(len(run)))
    def find(i):
        while top[i] != i: top[i] = top[top[i]]; i = top[i]
        return i
    at = np.searchsorted(ys, np.arange(h + 1)); X0, X1 = x0.tolist(), x1.tolist()
    for y in range(1, h):
        i, ie, j, je = at[y - 1], at[y], at[y], at[y + 1]
        while i < ie and j < je:
            if X0[i] < X1[j] and X0[j] < X1[i]: top[find(i)] = find(j)
            if X1[i] < X1[j]: i += 1
            else: j += 1
    root = np.array([find(i) for i in range(len(run))], int); size = np.bincount(root, weights=x1 - x0) if len(run) else []
    for y, l, r, k in zip(ys, x0, x1, root):
        if size[k] < least: f[y, l:r] = 0
    return f


def render(sp, p, *a, **k):
    """bc.render with its sampling put right: it rounds half pixels to even, which doubles every second column of an even figure"""
    r = np.rint; np.rint = lambda x, *q: np.floor(x + .4999)
    try: return bc.render(sp, p, *a, **k)
    finally: np.rint = r


def shrink(f, pivot, r, out, op):
    """a frame at K brought to its final size, pivot on a whole pixel; soft inside, hard at the edge"""
    a = f.astype(np.float32); al = a[..., 3] / 255; x0, y0 = pivot[0] - op[0] / r, pivot[1] - op[1] / r; box = (x0, y0, x0 + out[1] / r, y0 + out[0] / r)
    ch = [np.array(Image.fromarray(q, 'F').resize((out[1], out[0]), Image.BICUBIC, box=box)) for q in (a[..., 0] * al, a[..., 1] * al, a[..., 2] * al, al)]
    m = ch[3] >= .5; o = np.zeros((*out, 4), np.uint8); o[..., :3] = np.where(m[..., None], np.dstack(ch[:3]) / np.maximum(ch[3], .05)[..., None], 0).clip(0, 255); o[..., 3] = m * 255
    return o


def frames(n, only=None):
    sp = figure(n, K); rig = scaled(rig_of(n), K); beast = rig.get('beast', bp.is_beast(n)); body, parts = cut(sp, rig, K); H, W = sp.shape[:2]; r = res(n) / K
    pad = int(.5 * H); sc = (H + 2) / 184; rp = int(.55 * H) + 30; canvas = (H + pad + 2 + rp + 40, W + 2 * pad + 2 + 2 * rp); pivot = (canvas[1] // 2, canvas[0] - 34); raw = {}
    out = (int((canvas[0] - 8) * r), int((canvas[1] - 8) * r)); op = (out[1] // 2, int((pivot[1] - 4) * r))
    for name, cnt, *_ in bc.ROWS:
        if only and name not in only: continue
        raw[name] = []
        for i, p in enumerate(bc.frames_for(name, beast)):
            if only and i not in only[name]: continue
            p = {k: v * rig.get('bend', .6) if k in ('lean', 'reach', 'rise', 'rot') else v for k, v in p.items()}
            f = render(bc.add_outline(bc.add_outline(tidy(bp.compose(body, parts, name, i, pad), 90 if FIX.get(n, {}).get('bits') else 700))), p, sc, canvas, pivot, beast, .42, fig=(H + 2, W + 2))
            raw[name].append(shrink(f, pivot, r, out, op))
    return raw, op


def pack(raw, pivot):
    """every frame trimmed to its own box (a drawing used twice is kept once), on shelves, the smallest texture whose sides stay
    under MAXT. -> image, {row: [[x, y, w, h, dx, dy] per frame]}, cell, pivot in the cell"""
    uniq, use = {}, {}
    for k, fs in raw.items():
        use[k] = []
        for f in fs:
            ys, xs = np.where((f[..., 3] > 0).any(1))[0], np.where((f[..., 3] > 0).any(0))[0]; b = (int(xs[0]), int(ys[0]), int(xs[-1]) + 1, int(ys[-1]) + 1); c = f[b[1]:b[3], b[0]:b[2]]; key = (c.shape, c.tobytes())
            uniq.setdefault(key, c); use[k].append((key, b))
    bs = [b for u in use.values() for _, b in u]; L, T, R, B = min(b[0] for b in bs), min(b[1] for b in bs), max(b[2] for b in bs), max(b[3] for b in bs)
    left, right, up, down = pivot[0] - L, R - pivot[0], pivot[1] - T, max(24, B - pivot[1] + 2)
    cell = int(-(-max(left + right + 8, up + down + 8) // 16) * 16); pv = (left + 4 + (cell - left - right - 8) // 2, cell - down); ox, oy = pivot[0] - pv[0], pivot[1] - pv[1]
    order = sorted(uniq, key=lambda q: (-q[0][0], -q[0][1])); best = None
    for W in range(1200, MAXT + 1, 40):
        shelves, pos = [], {}                                   # [y, height, x used]
        for q in order:
            h, w = q[0][0] + 2, q[0][1] + 2; fit = [s for s in shelves if s[2] + w <= W]; s = min(fit, key=lambda s: (s[1] - h, W - s[2] - w)) if fit else None
            if s is None: s = [sum(t[1] for t in shelves), h, 0]; shelves.append(s)
            pos[q] = (s[2], s[0]); s[2] += w
        H = sum(t[1] for t in shelves); W1 = max(t[2] for t in shelves)
        if H <= MAXT and (best is None or W1 * H < best[0]): best = (W1 * H, W1, H, pos)
    if not best: return None
    _, W, H, pos = best; im = Image.new('RGBA', (W, H))
    for q, c in uniq.items(): im.paste(Image.fromarray(c), pos[q])
    at = {k: [[*pos[q], b[2] - b[0], b[3] - b[1], int(b[0] - ox), int(b[1] - oy)] for q, b in u] for k, u in use.items()}
    return im, at, cell, [int(pv[0]), int(pv[1])]


def build(out, n):
    raw, pivot = frames(n); im, at, cell, pv = pack(raw, pivot); key = f'b_new{n:02d}'; os.makedirs(out, exist_ok=True); p = os.path.join(out, key + '.webp')
    im.save(p, quality=90, method=6, alpha_quality=100)
    json.dump(dict(cell=cell, pivot=pv, res=round(res(n), 4), size=list(im.size), at=at), open(os.path.join(out, key + '.json'), 'w')); print(key, res(n), im.size, cell, pv, os.path.getsize(p) // 1024, 'KB', flush=True)


def _lighter(job):
    Image.open(job[0]).convert('RGBA').save(job[1], quality=78, method=5, alpha_quality=100)      # no visible loss on screen, 30% less to download


def install(src, ns):
    man = json.load(open(bp.SPRITES_JSON)); jobs = []
    for n in ns:
        key = f'b_new{n:02d}'; e = man[key]; m = json.load(open(os.path.join(src, key + '.json'))); jobs.append((os.path.join(src, key + '.webp'), os.path.join(bc.ASSETS, e['file']))); e.update(cell=m['cell'], pivot=m['pivot'], res=m['res'], size=m['size'])
        for k, a in e['anims'].items(): a['each'] = m['at'][k]
    with Pool(4) as pool: pool.map(_lighter, jobs)
    json.dump(man, open(bp.SPRITES_JSON, 'w'), separators=(',', ':'))


if __name__ == '__main__':
    cmd, d, *ids = sys.argv[1:]; ids = [int(i) for i in ids] or sorted(RIGS)
    if cmd == 'install': install(d, ids)
    else:
        for n in ids: build(d, n)
