"""Painted boss concept sheet -> game-ready boss sprite sheets, with no hand rigging.

usage:
    python3 art/boss_cutout.py <sheet image> [--start 1] [--flip 2,7] [--only 3,4] [--preview DIR] [--no-write]

The owner's concept sheets are one painted image, ten figures on a plain light background (2 rows x 5). This script
  1. finds the figures (background + soft floor shadow removal, connected components; no fixed grid),
  2. turns each into the game's pixel look (downscale to a boss-sized cell, reduced palette, dark outline),
  3. animates the cut-out by transforming it (row / column displacement fields: lean, squash, rise, tilt; the feet
     stay on the pivot line), writing the same animation rows and manifest fields the hand-rigged bosses have,
  4. writes  game/public/assets/sprites/b_new<NN>.webp  (no back sheet any more: the iso arena tints the front figure for a unit walking away, scenes/IsoBattleScene.ts; the front
     facing sheet is the side sheet itself), art/boss_cutout_manifest.json (entries in the shape of sprites.json),
     art/boss_src/new/card_new<NN>.png (512 px portrait / card crop) and, in the preview folder, a contact sheet per
     boss plus a comparison of the idle frames with b_medusa and b_black_dragon at true scale.

--start N   id of the first figure of this sheet (sheet 1 -> 1..10, sheet 2 -> --start 11 ...). The first sheet is kept at
            art/boss_src/new/sheet01.webp; keep later sheets next to it (sheetNN.webp).
--flip a,b  figures (1-based within the sheet) painted facing LEFT: mirrored so every sprite faces RIGHT like the existing
            enemy sheets. Default: the FLIPS table for known sheets (by file name), else none.
--beast a,b figures (1-based) that are four-legged / crab-like: they lunge front-first instead of leaning from the waist.
--only a,b  rebuild only these figures of the sheet (1-based).
--no-write  segment + preview only (no sheets, no manifest).

Needs numpy + Pillow only. Nothing under game/src and no game/public/assets/sprites.json is touched: merge
art/boss_cutout_manifest.json into sprites.json when integrating (the keys are b_new<NN>).
"""
from __future__ import annotations

import json
import math
import os
import re
import sys

import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(HERE, '..', 'game', 'public', 'assets')
SPRITES = os.path.join(ASSETS, 'sprites')
SRC_NEW = os.path.join(HERE, 'boss_src', 'new')
MANIFEST = os.path.join(HERE, 'boss_cutout_manifest.json')
DEFAULT_PREVIEW = '/tmp/claude-0/s/541197090187/scratchpad/newboss'

# figures painted facing left (1-based, per sheet file stem); the engine's sprites all face right
FLIPS = {'sheet01': [2, 7], 'sheet02': [2, 7], 'sheet03': [7], 'sheet06': [4]}
BEASTS = {'sheet01': [2, 9], 'sheet02': [2, 7], 'sheet03': [2, 7, 9], 'sheet04': [2, 4, 5, 7], 'sheet05': [2, 7, 10], 'sheet06': [3, 4, 9, 10]}


# ------------------------------------------------------------------------------------------------ labelling
def label(mask: np.ndarray, conn8: bool = False):
    """connected components of a bool mask -> (labels, count). Plain python flood fill: fine for a few Mpx."""
    h, w = mask.shape
    lab = np.zeros(h * w, np.int32)
    m = mask.ravel()
    n = 0
    nb = [-1, 1, -w, w] + ([-w - 1, -w + 1, w - 1, w + 1] if conn8 else [])
    for s in np.flatnonzero(m):
        if lab[s]:
            continue
        n += 1
        lab[s] = n
        q = [s]
        while q:
            p = q.pop()
            x = p % w
            for d in nb:
                r = p + d
                if r < 0 or r >= h * w or abs(r % w - x) > 1 or not m[r] or lab[r]:
                    continue
                lab[r] = n
                q.append(r)
    return lab.reshape(h, w), n


def _step(a: np.ndarray) -> np.ndarray:
    """largest colour step to a 4-neighbour (paper grain ~1-2, soft shadow < 5, ink and painted edges far above)"""
    d = np.zeros(a.shape[:2], np.float32)
    dx = np.abs(np.diff(a, axis=1)).max(axis=2)
    dy = np.abs(np.diff(a, axis=0)).max(axis=2)
    d[:, :-1] = np.maximum(d[:, :-1], dx)
    d[:, 1:] = np.maximum(d[:, 1:], dx)
    d[:-1] = np.maximum(d[:-1], dy)
    d[1:] = np.maximum(d[1:], dy)
    return d


def _peel(solid: np.ndarray, light: np.ndarray, iters: int) -> np.ndarray:
    s = solid.copy()
    for _ in range(iters):
        p = np.pad(s, 1)
        inner = p[1:-1, 1:-1] & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
        s &= ~(s & ~inner & light)
    return s


def _dilate(mask: np.ndarray, r: int) -> np.ndarray:
    im = Image.fromarray((mask * 255).astype(np.uint8))
    return np.array(im.filter(ImageFilter.MaxFilter(2 * r + 1))) > 0


def segment(rgb: np.ndarray):
    """-> (foreground mask of the whole sheet, background colour). The background is one flat light colour with a soft grey floor shadow
    under every figure: flood from the border through pixels that look like background / shadow and change
    slowly (ink lines and painted edges stop the flood), then drop enclosed pockets that are exactly background,
    and peel the light anti-aliasing fringe."""
    a = rgb.astype(np.float32)
    border = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
    bg = np.median(border, axis=0)
    k = (a @ bg) / (bg @ bg)                                # brightness relative to the background
    res = np.linalg.norm(a - k[..., None] * bg, axis=2)     # hue / chroma distance from the background colour
    st = _step(a)
    cand = (res < 22) & (k > 0.38) & (k < 1.08) & (st < 5)
    lab, _ = label(cand)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    solid = ~np.isin(lab, list(edge))
    # enclosed background pockets (between legs, inside a curled tail, behind a fan)
    strict = (res < 9) & (k > 0.93) & (k < 1.08) & (st < 8)
    lab2, _ = label(strict & solid)
    sizes = np.bincount(lab2.ravel())
    big = np.flatnonzero(sizes >= 30)
    solid &= ~np.isin(lab2, big[big > 0])
    return _peel(solid, (k > 0.88) & (res < 14), 2), bg


def split_figures(solid: np.ndarray, expect: int = 10, cols: int = 5):
    """-> list of (x0, y0, x1, y1, mask-crop) in reading order. The `expect` largest components are the figures;
    smaller pieces (a floating weapon head, a stray fringe) join the figure whose box they touch or sit within
    ~24 px of, specks and orphans are dropped."""
    solid = solid.copy()
    for _ in range(expect):
        lab, n = label(solid, conn8=True)
        areas = np.bincount(lab.ravel())
        areas[0] = 0
        order = [int(i) for i in np.argsort(areas)[::-1] if areas[i] > 4000]
        if len(order) >= expect:
            break
        # two neighbours touch (a claw over a foot): cut the widest component at its thinnest column near the middle
        wide, wi = 0, None
        for i in order:
            xs = np.nonzero((lab == i).any(axis=0))[0]
            if xs.max() - xs.min() > wide:
                wide, wi = xs.max() - xs.min(), i
        if wi is None or wide < solid.shape[1] / cols * 1.15:
            break
        m = lab == wi
        xs = np.nonzero(m.any(axis=0))[0]
        lo, hi = int(xs.min() + wide * 0.3), int(xs.min() + wide * 0.7)
        cut = lo + int(np.argmin(m[:, lo:hi].sum(axis=0)))
        solid[:, cut - 1:cut + 2] &= ~m[:, cut - 1:cut + 2]
        print(f'  split a merged pair at x={cut}')
    big = order[:expect]
    if len(big) < expect:
        print(f'  warning: found {len(big)} figures, expected {expect}')
    boxes = {}
    for i in range(1, n + 1):
        if areas[i] < 40:
            continue
        ys, xs = np.nonzero(lab == i) if i in big or areas[i] > 40 else (None, None)
        boxes[i] = (xs.min(), ys.min(), xs.max(), ys.max())
    owner = {i: i for i in big}
    for i, b in boxes.items():
        if i in big:
            continue
        best, bd = None, 24
        for j in big:
            c = boxes[j]
            dx = max(c[0] - b[2], b[0] - c[2], 0)
            dy = max(c[1] - b[3], b[1] - c[3], 0)
            d = math.hypot(dx, dy)
            if d < bd:
                best, bd = j, d
        if best is not None:
            owner[i] = best
    figs = []
    for j in big:
        members = [i for i, o in owner.items() if o == j]
        m = np.isin(lab, members)
        ys, xs = np.nonzero(m)
        figs.append((xs.min(), ys.min(), xs.max(), ys.max(), m))
    figs.sort(key=lambda f: f[3])      # rows by feet line, then left to right
    out = []
    for r in range(0, len(figs), cols):
        for x0, y0, x1, y1, m in sorted(figs[r:r + cols], key=lambda f: (f[0] + f[2]) / 2):
            out.append((int(x0), int(y0), int(x1), int(y1), m[y0:y1 + 1, x0:x1 + 1].copy()))
    return out


# ------------------------------------------------------------------------------------------------ pixel look
FIG_H = 184          # tallest figure in the cell (px): the existing bosses stand 150 (medusa) - 190 (black dragon) px tall
FIG_W = 224          # widest figure (the dragon is 245 wide, the boar 130)
PALETTE = 24         # colours per figure (the hand-drawn bosses use ~60 incl. fx, flat shaded)
OUTLINE = (13, 10, 18)   # the dark outline of the existing sprites


def clean_figure(rgb: np.ndarray, mask: np.ndarray, bg: np.ndarray) -> np.ndarray:
    """drop the floor shadow left under the feet and the pale fringe round the silhouette, then keep only the
    figure's own pieces. Shadow = pixels that are the background colour merely darkened (same hue), smooth, in the
    bottom band and open to the outside: a grey robe lining has a different hue and stays."""
    h = mask.shape[0]
    a = rgb.astype(np.float32)
    k = (a @ bg) / (bg @ bg)
    res = np.linalg.norm(a - k[..., None] * bg, axis=2)
    st = _step(a)
    band = np.zeros_like(mask)
    band[int(h * 0.86):] = True
    sh = band & mask & (res < 9) & (k > 0.45) & (k < 1.1) & (st < 12)
    lab, n = label(sh)
    if n:
        outside = _dilate(~mask, 2)
        sizes = np.bincount(lab.ravel())
        touch = np.unique(lab[outside & sh])
        drop = [i for i in touch if i > 0 and sizes[i] >= 10]
        sh = np.isin(lab, drop)
    out = mask & ~sh
    out = _peel(out, (k > 0.80) & (res < 24), 2)
    lab, n = label(out, conn8=True)
    if n > 1:
        sizes = np.bincount(lab.ravel())
        sizes[0] = 0
        big = int(np.argmax(sizes))
        near = _dilate(lab == big, 14)
        out = np.isin(lab, [i for i in range(1, n + 1) if sizes[i] >= 25 and (near & (lab == i)).any()])
    return out


def _kmeans(px: np.ndarray, k: int, iters: int = 10) -> np.ndarray:
    px = px.astype(np.float32)
    rng = np.random.default_rng(7)
    # start from a median-cut-like spread: random distinct samples, then refine
    c = px[rng.choice(len(px), k, replace=False)]
    for _ in range(iters):
        d = ((px[:, None, :] - c[None]) ** 2).sum(-1)
        idx = d.argmin(1)
        for j in range(k):
            sel = px[idx == j]
            if len(sel):
                c[j] = sel.mean(0)
    return c


def _mode_filter(idx: np.ndarray, sil: np.ndarray, passes: int = 2) -> np.ndarray:
    """a pixel none of whose 8 neighbours share its colour takes the commonest neighbour colour (kills single-pixel
    noise so the shading reads as pixel art, not as a resampled painting)"""
    idx = idx.copy()
    h, w = idx.shape
    for _ in range(passes):
        p = np.pad(idx, 1, constant_values=-1)
        ps = np.pad(sil, 1)
        nbs = [p[1 + dy:1 + dy + h, 1 + dx:1 + dx + w] for dy in (-1, 0, 1) for dx in (-1, 0, 1) if dy or dx]
        nsil = [ps[1 + dy:1 + dy + h, 1 + dx:1 + dx + w] for dy in (-1, 0, 1) for dx in (-1, 0, 1) if dy or dx]
        same = sum((n == idx) & s for n, s in zip(nbs, nsil))
        lonely = sil & (same == 0)
        ys, xs = np.nonzero(lonely)
        for y, x in zip(ys, xs):
            vals = [int(n[y, x]) for n, s in zip(nbs, nsil) if s[y, x] and n[y, x] >= 0]
            if vals:
                idx[y, x] = max(set(vals), key=vals.count)
    return idx


def pixelize(rgb: np.ndarray, mask: np.ndarray, flip: bool, outline: bool = True):
    """painted cut-out -> pixel sprite (H, W, 4) uint8 with binary alpha, outline included"""
    if flip:
        rgb, mask = rgb[:, ::-1], mask[:, ::-1]
    h, w = mask.shape
    s = min(FIG_H / h, FIG_W / w)
    tw, th = max(8, round(w * s)), max(8, round(h * s))
    # colour is averaged over foreground pixels only (premultiplied), so the painted background never bleeds in
    m = mask.astype(np.float32)
    pm = np.dstack([rgb.astype(np.float32) * m[..., None], m])
    chans = [Image.fromarray(np.ascontiguousarray(pm[..., i]), 'F').resize((tw, th), Image.BOX) for i in range(4)]
    P = np.dstack([np.array(c) for c in chans])
    al = P[..., 3]
    col = P[..., :3] / np.maximum(al[..., None], 1e-4)
    sil = al >= 0.5
    # crisp the shading up a little, then a limited palette and a single-pixel noise filter
    fill = col[sil].mean(0) if sil.any() else np.zeros(3)
    base = np.where(sil[..., None], col, fill).astype(np.uint8)
    arr = np.array(Image.fromarray(base).filter(ImageFilter.UnsharpMask(1.0, 35, 3))).astype(np.float32)
    cent = _kmeans(arr[sil], PALETTE)
    idx = ((arr[:, :, None, :] - cent[None, None]) ** 2).sum(-1).argmin(-1)
    idx = _mode_filter(idx, sil)
    q = cent[idx]
    # a touch more punch: the hand-drawn sprites are flat and saturated, the paintings soft
    g = q.mean(-1, keepdims=True)
    q = np.clip(g + (q - g) * 1.12, 0, 255)
    q = np.clip((q - 128) * 1.06 + 128, 0, 255)
    out = np.zeros((th, tw, 4), np.uint8)
    out[..., :3] = np.where(sil[..., None], q, 0).astype(np.uint8)
    out[..., 3] = sil * 255
    return add_outline(out) if outline else out


def _nb4(m: np.ndarray) -> np.ndarray:
    p = np.pad(m, 1)
    return p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]


def add_outline(sp: np.ndarray) -> np.ndarray:
    """dark 1 px outline round the silhouette (the sprite grows by 1 px each side); the silhouette's own edge row is
    darkened a little so any pale fringe from the painting sits in shadow"""
    p = np.pad(sp, ((1, 1), (1, 1), (0, 0)))
    sil = p[..., 3] > 0
    ring = _nb4(sil) & ~sil
    q = np.pad(sil, 1)
    inner = sil & q[:-2, 1:-1] & q[2:, 1:-1] & q[1:-1, :-2] & q[1:-1, 2:] & ~ring
    edge = sil & ~inner
    p[edge, :3] = (p[edge, :3].astype(np.float32) * 0.66).astype(np.uint8)
    p[ring, :3] = OUTLINE
    p[ring, 3] = 255
    return p


# ------------------------------------------------------------------------------------------------ animation
# rows of the sheet: the union of what the humanoid bosses and the beast bosses carry, so every pose a boss skill can
# ask for exists (BattleScene.windUp: stomp / roar / howl / charge; 'cast' and 'ult' for casters and ultimates).
# (name, frames, fps, contact frame, airborne frames) - the numbers of the existing boss sheets (art/anims.py)
ROWS = [
    ('idle', 6, 6, None, None), ('walk', 8, 12, None, None), ('attack', 6, 12, 2, None), ('hit', 4, 12, None, None),
    ('guard', 5, 10, 1, None), ('death', 6, 8, None, None), ('attack2', 6, 12, 2, None),
    ('skill', 8, 12, 4, [1, 2, 3]), ('cast', 8, 12, 4, None), ('ult', 6, 8, None, None), ('victory', 4, 6, None, None),
    ('stomp', 7, 10, 3, None), ('roar', 6, 10, 3, None), ('howl', 6, 10, 2, None), ('charge', 4, 10, None, None),
]
WALK_PLANT = [0, 2, 4, 6]
WALK_HZ = [0.7, 1.0]
YAW = {'f': 42.0, 'b': 138.0}
TILT = 0.36
COLS = 8   # widest animation
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], np.float32) / 16.0


def _f(**k):
    return k


def frames_for(name: str, beast: bool) -> list[dict]:
    """per-frame transform parameters of one animation, in px of a 184 px tall figure (scaled by the caller).
    dx/dy translate (dy + = down); lean = sideways shift of the top vs the feet (waist-up bend); reach = forward shift
    of the front columns (a beast's lunge); rise = lift of the front columns; sy/sx = stretch of the upper body /
    width; rot = tilt in degrees about the feet (+ = forward); flash / glow / dis = hit-white, warm light, dissolve."""
    L = (lambda v: v * 0.45) if beast else (lambda v: v)       # a beast leans less, lunges instead
    R = (lambda v: v) if beast else (lambda v: 0.0)
    if name == 'idle':
        return [_f(dy=dy, sy=sy, lean=L(ln)) for dy, sy, ln in
                [(0, 1.0, 0), (0, 1.008, 0.6), (-1, 1.016, 1.0), (-1, 1.016, 0.6), (0, 1.008, 0), (0, 1.0, -0.4)]]
    if name == 'walk':
        out = []
        for i in range(8):
            even = i % 2 == 0
            out.append(_f(dy=1 if even else -2, lean=L(3), rot=1.0 * math.cos(math.pi * i / 2) if even else 0.0,
                          sy=1.0 if even else 1.012, reach=R(2.0 if even else 0.0), dx=0))
        return out
    if name == 'attack':
        return [_f(dy=1, lean=L(-6), rot=-3, sy=0.985, reach=R(-4), rise=R(-5)),
                _f(dy=2, dx=-3, lean=L(-10), rot=-5, sy=0.97, reach=R(-6), rise=R(-8)),
                _f(dx=9, lean=L(15), rot=6, sy=1.03, reach=R(15), rise=R(2)),
                _f(dx=7, lean=L(11), rot=4, reach=R(10)),
                _f(dx=3, lean=L(4), rot=1, reach=R(3)), _f(dx=1, lean=L(1))]
    if name == 'attack2':
        return [_f(dy=-3, lean=L(-4), sy=1.04, rot=-2, rise=R(-8)),
                _f(dy=-7, lean=L(-8), sy=1.07, rot=-4, rise=R(-14)),
                _f(dy=2, dx=4, lean=L(11), sy=0.94, rot=5, reach=R(9)),
                _f(dy=4, dx=3, lean=L(7), sy=0.9, sx=1.04, reach=R(5)),
                _f(dy=2, lean=L(2), sy=0.97), _f(dy=0, lean=L(0.5))]
    if name == 'hit':
        return [_f(dx=-5, lean=L(-6), rot=-3, flash=1.0, sy=0.985), _f(dx=-8, lean=L(-9), rot=-4, flash=0.55),
                _f(dx=-4, lean=L(-4), rot=-2), _f(dx=-1, lean=L(-1))]
    if name == 'guard':
        return [_f(dy=2, sy=0.97, lean=L(-2)), _f(dy=5, sy=0.93, sx=1.04, lean=L(-5), rot=-2),
                _f(dy=5, sy=0.93, sx=1.04, lean=L(-5), rot=-2, dx=1), _f(dy=5, sy=0.935, sx=1.04, lean=L(-5), rot=-2, dx=-1),
                _f(dy=2, sy=0.97, lean=L(-2))]
    if name == 'death':
        out = []
        for i in range(6):
            t = i / 5
            e = t ** 0.85
            out.append(_f(rot=-26 * e, dx=-6 * t, dy=int(round(88 * t ** 1.5)), lean=L(-4 * t), sy=1 - 0.05 * t,
                          dis=0.35 * max(0.0, (t - 0.6) / 0.4), sink=1))
        return out
    if name == 'skill':
        return [_f(dy=4, sy=0.94, sx=1.04, lean=L(-3), rise=R(-4)), _f(dy=-2, sy=1.05, lean=L(3), rise=R(-6)),
                _f(dy=-3, lean=L(5), rot=3, reach=R(6)), _f(dy=-2, lean=L(9), rot=6, reach=R(10)),
                _f(dy=3, dx=4, sy=0.92, sx=1.06, lean=L(13), rot=3, reach=R(12)), _f(dy=2, dx=2, sy=0.96, lean=L(6)),
                _f(dy=1, lean=L(2)), _f(dy=0, lean=L(0.5))]
    if name == 'cast':
        return [_f(lean=L(-2), rise=R(-2)), _f(dy=-2, sy=1.02, lean=L(-3), glow=0.12, rise=R(-4)),
                _f(dy=-4, sy=1.04, lean=L(-5), rot=-2, glow=0.25, rise=R(-7)),
                _f(dy=-5, sy=1.05, lean=L(-6), rot=-3, glow=0.4, rise=R(-8)),
                _f(dy=-3, sy=1.03, lean=L(7), rot=3, glow=0.7, reach=R(8)),
                _f(dy=-2, lean=L(4), glow=0.38, reach=R(4)), _f(dy=-1, lean=L(2), glow=0.14), _f(lean=L(0.5))]
    if name == 'ult':
        return [_f(dy=-3, sy=1.05, lean=L(-3), glow=0.22, rise=R(-8)), _f(dy=-4, sy=1.06, lean=L(-4), glow=0.45, dx=1, rise=R(-10)),
                _f(dy=-3, sy=1.05, lean=L(-3), glow=0.25, dx=-1, rise=R(-8)), _f(dy=-4, sy=1.06, lean=L(-4), glow=0.5, dx=1, rise=R(-10)),
                _f(dy=-3, sy=1.05, lean=L(-3), glow=0.3, dx=-1, rise=R(-8)), _f(dy=-4, sy=1.06, lean=L(-4), glow=0.42, rise=R(-10))]
    if name == 'victory':
        return [_f(dy=0), _f(dy=-2, sy=1.025, lean=L(1)), _f(dy=-3, sy=1.04, lean=L(-1)), _f(dy=-1, sy=1.015)]
    if name == 'stomp':
        return [_f(dy=2, sy=0.97), _f(dy=-3, sy=1.04, lean=L(-3), rise=R(-4)), _f(dy=-8, sy=1.06, lean=L(-5), rise=R(-8)),
                _f(dy=4, sy=0.9, sx=1.07, lean=L(4)), _f(dy=2, dx=1, sy=0.96), _f(dy=1, dx=-1), _f(dy=0)]
    if name in ('roar', 'howl'):
        seq = [_f(dy=1, sy=0.97), _f(lean=L(-6), sy=1.04, rot=-4, rise=R(-6)), _f(lean=L(-9), sy=1.06, rot=-6, rise=R(-10)),
               _f(lean=L(-10), sy=1.07, rot=-7, dx=1, rise=R(-11)), _f(lean=L(-9), sy=1.07, rot=-6, dx=-1, rise=R(-10)),
               _f(lean=L(-2), sy=1.01, rot=-1)]
        return seq
    if name == 'charge':
        return [_f(dy=3, sy=0.95, lean=L(3), reach=R(2)), _f(dy=3, sy=0.94, lean=L(5), reach=R(5), dx=1),
                _f(dy=4, sy=0.93, lean=L(4), dx=-1), _f(dy=3, sy=0.94, lean=L(6), rot=3, reach=R(4))]
    raise KeyError(name)


def _smooth(x, lo, hi):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def render(sp: np.ndarray, p: dict, sc: float, canvas: tuple[int, int], pivot: tuple[int, int], beast: bool, split: float,
           fig: tuple[int, int] | None = None) -> np.ndarray:
    """one frame: the sprite transformed by `p`, drawn on a (ch, cw) canvas with the feet at `pivot`. Inverse mapping with
    nearest sampling (hard pixels, no resampling blur); the feet row stays on the pivot line."""
    AH, AW = sp.shape[:2]
    H, W = fig or (AH, AW)        # the figure's own size drives the bend; `sp` may carry empty margins (art/boss_puppet.py)
    ch, cw = canvas
    px, py = pivot
    Y, X = np.mgrid[0:ch, 0:cw].astype(np.float32)
    u = X - px
    v = py - Y
    u = u - p.get('dx', 0) * sc
    v = v + p.get('dy', 0) * sc
    th = math.radians(p.get('rot', 0.0))
    if th:
        c, s = math.cos(th), math.sin(th)
        u, v = u * c - v * s, u * s + v * c           # inverse of a clockwise tilt about the feet
    hfrac = np.clip(v / H, 0, 1.2)
    wy = _smooth(hfrac, 0.12 if beast else 0.28, 1.0)
    wx = np.clip(0.5 + 0.5 * u / (W / 2), 0, 1) ** 1.4
    u = u - p.get('lean', 0) * sc * wy - p.get('reach', 0) * sc * wx
    v = v - p.get('rise', 0) * sc * wx
    sy, sx = p.get('sy', 1.0), p.get('sx', 1.0)
    hs = split * H
    v = np.where(v <= hs, v, hs + (v - hs) / sy)
    u = u / sx
    col = np.rint(u + (AW - 1) / 2).astype(np.int64)
    row = np.rint((AH - 1) - v).astype(np.int64)
    ok = (col >= 0) & (col < AW) & (row >= 0) & (row < AH)
    if p.get('sink'):
        ok &= (Y <= py)
    out = np.zeros((ch, cw, 4), np.uint8)
    cc, rr = col[ok], row[ok]
    out[ok] = sp[rr, cc]
    a = out[..., 3] > 0
    if p.get('flash'):
        f = p['flash']
        out[a, :3] = (out[a, :3] * (1 - f) + 255 * f).astype(np.uint8)
        # the outline turns white-ish too so the whole body flashes
    if p.get('glow'):
        g = p['glow']
        warm = np.array([255, 236, 190], np.float32)
        out[a, :3] = np.clip(out[a, :3] * (1 + 0.2 * g) + warm * g * 0.22, 0, 255).astype(np.uint8)
    if p.get('dis'):
        thr = BAYER[(np.arange(ch)[:, None] % 4), (np.arange(cw)[None, :] % 4)]
        out[..., 3] = np.where(thr < p['dis'], 0, out[..., 3])
    return out


def build_frames(sp: np.ndarray, beast: bool):
    """all rows of one boss: {anim: [RGBA frame arrays]} on a common cell, plus (cell, pivot)"""
    H, W = sp.shape[:2]
    sc = H / 184.0
    split = 0.42
    pad = int(0.55 * H) + 30
    cw, ch = W + 2 * pad, H + pad + 30
    pivot = (cw // 2, ch - 12)
    raw = {}
    for name, n, *_ in ROWS:
        ps = frames_for(name, beast)
        assert len(ps) == n, name
        raw[name] = [render(sp, p, sc, (ch, cw), pivot, beast, split) for p in ps]
    return pack_cells(raw, pivot)


def pack_cells(raw: dict, pivot: tuple[int, int]):
    """frames drawn on one big canvas -> the same frames cut to the smallest common square cell, (cell, pivot)"""
    ch, cw = next(iter(raw.values()))[0].shape[:2]
    # union box of everything drawn, relative to the pivot
    acc = np.zeros((ch, cw), bool)
    for fs in raw.values():
        for f in fs:
            acc |= f[..., 3] > 0
    ys, xs = np.nonzero(acc)
    left, right = pivot[0] - xs.min(), xs.max() - pivot[0]
    top = pivot[1] - ys.min()
    cell = int(math.ceil(max(left + right + 6, top + 12 + 4) / 8) * 8)
    px = int(round(left + 3 + (cell - (left + right + 6)) / 2))
    ox, oy = pivot[0] - px, pivot[1] - (cell - 12)
    def cut(f):
        g = np.zeros((cell, cell, 4), np.uint8)
        sx0, sy0 = max(ox, 0), max(oy, 0)
        sub = f[sy0:oy + cell, sx0:ox + cell]
        g[sy0 - oy:sy0 - oy + sub.shape[0], sx0 - ox:sx0 - ox + sub.shape[1]] = sub
        return g
    out = {k: [cut(f) for f in fs] for k, fs in raw.items()}
    return out, cell, [px, cell - 12]


def darken_back(frames):
    """the painting has no back view: the back facing sheet is the front, darkened and cooled"""
    out = {}
    for k, fs in frames.items():
        o = []
        for f in fs:
            g = f.copy()
            a = g[..., 3] > 0
            c = g[..., :3].astype(np.float32)
            c = c * np.array([0.52, 0.55, 0.66], np.float32)
            g[..., :3] = np.where(a[..., None], np.clip(c, 0, 255), 0).astype(np.uint8)
            o.append(g)
        out[k] = o
    return out


def assemble(frames: dict, cell: int) -> Image.Image:
    sheet = Image.new('RGBA', (COLS * cell, len(ROWS) * cell), (0, 0, 0, 0))
    for r, (name, *_rest) in enumerate(ROWS):
        for c, f in enumerate(frames[name]):
            sheet.paste(Image.fromarray(f), (c * cell, r * cell))
    return sheet


def save_sheet(im: Image.Image, path: str):
    """lossless WebP like the other sheets; <= 255 colours + binary alpha go through a palette (much smaller)"""
    a = np.array(im)
    op = a[..., 3] > 0
    cols = np.unique(a[op][:, :3], axis=0)
    if len(cols) <= 255:
        key = lambda x: (x[..., 0].astype(np.int64) << 16) | (x[..., 1].astype(np.int64) << 8) | x[..., 2].astype(np.int64)
        ck = key(cols)
        order = np.argsort(ck)
        ind = np.searchsorted(ck[order], key(a[..., :3])) + 1
        ind[~op] = 0
        pim = Image.fromarray(ind.astype(np.uint8), 'P')
        pim.putpalette([0, 0, 0] + [int(v) for c in cols[order] for v in c])
        pim.info['transparency'] = 0
        im = pim
    im.save(path, lossless=True, quality=100, method=6)


def anim_meta(cell: int, H: int) -> dict:
    meta = {}
    for r, (name, n, fps, contact, air) in enumerate(ROWS):
        m = {'row': r, 'frames': n, 'fps': fps}
        if name == 'walk':
            m.update({'stride': round(0.36 * H, 1), 'plant': list(WALK_PLANT), 'hz': list(WALK_HZ)})
        if contact is not None:
            m['contact'] = contact
        if air:
            m['air'] = list(air)
        meta[name] = m
    return meta


# ------------------------------------------------------------------------------------------------ cards / previews
def card(rgb: np.ndarray, mask: np.ndarray, size: int = 512) -> Image.Image:
    """portrait / card crop: the figure's head and chest (the whole figure when it is wider than tall) on a dark
    vignette, opaque RGB, in the painting's own orientation"""
    h, w = mask.shape
    side = int(min(max(h, w), max(w * 1.06, 0.6 * h)))
    cx = w / 2
    ys, xs = np.nonzero(mask[:max(side, 1)])
    if len(xs):
        cx = (xs.min() + xs.max()) / 2
    x0 = int(round(cx - side / 2))
    y0 = -int(side * 0.03)
    bg = np.zeros((side, side, 3), np.float32)
    yy, xx = np.mgrid[0:side, 0:side].astype(np.float32)
    d = np.sqrt(((xx - side / 2) / side) ** 2 + ((yy - side * 0.42) / side) ** 2)
    base = np.array([58, 50, 70], np.float32)
    edge = np.array([12, 10, 20], np.float32)
    t = np.clip(d / 0.75, 0, 1)[..., None]
    bg[:] = base * (1 - t) + edge * t
    # paste the cut-out (rgb + soft alpha)
    al = np.array(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))).astype(np.float32) / 255
    for yy0 in range(side):
        sy = yy0 + y0
        if sy < 0 or sy >= h:
            continue
        xa, xb = max(x0, 0), min(x0 + side, w)
        if xb <= xa:
            continue
        a = al[sy, xa:xb][:, None]
        bg[yy0, xa - x0:xb - x0] = bg[yy0, xa - x0:xb - x0] * (1 - a) + rgb[sy, xa:xb].astype(np.float32) * a
    return Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8)).resize((size, size), Image.LANCZOS)


def contact_sheet(frames: dict, cell: int, path: str, title: str):
    """every animation row on a dark background, frames cropped to the union box (1:1 pixels), rows labelled"""
    from PIL import ImageDraw
    acc = np.zeros((cell, cell), bool)
    for fs in frames.values():
        for f in fs:
            acc |= f[..., 3] > 0
    ys, xs = np.nonzero(acc)
    x0, x1, y0, y1 = xs.min() - 2, xs.max() + 3, ys.min() - 2, ys.max() + 3
    fw, fh = x1 - x0, y1 - y0
    lab = 64
    im = Image.new('RGBA', (lab + COLS * (fw + 4), 16 + len(ROWS) * (fh + 4)), (46, 42, 58, 255))
    d = ImageDraw.Draw(im)
    d.text((4, 2), title, fill=(230, 220, 200, 255))
    for r, (name, n, fps, contact, air) in enumerate(ROWS):
        y = 16 + r * (fh + 4)
        d.text((4, y + 4), f'{name}\n{n}f c={contact}', fill=(200, 200, 220, 255))
        d.line([(0, y + fh + 2), (im.width, y + fh + 2)], fill=(70, 66, 86, 255))
        for c, f in enumerate(frames[name]):
            # ground line = the pivot row
            fx = lab + c * (fw + 4)
            d.rectangle([fx, y, fx + fw - 1, y + fh - 1], fill=(60, 56, 72, 255))
            im.alpha_composite(Image.fromarray(f[y0:y1, x0:x1]), (fx, y))
            gy = y + (cell - 12) - y0
            if 0 <= gy < y + fh:
                d.line([(fx, gy), (fx + 5, gy)], fill=(255, 80, 80, 255))
    im.convert('RGB').save(path)


def comparison(idles: list[tuple[str, Image.Image, tuple[int, int]]], path: str):
    """idle frames side by side at true scale, feet on one line (image, pivot)"""
    from PIL import ImageDraw
    gap = 24
    H = max(im.height for _, im, _ in idles) + 40
    W = sum(im.width for _, im, _ in idles) + gap * (len(idles) + 1)
    cv = Image.new('RGBA', (W, H), (48, 44, 60, 255))
    d = ImageDraw.Draw(cv)
    ground = H - 24
    x = gap
    for name, im, pv in idles:
        cv.alpha_composite(im, (x, ground - pv[1]))
        d.text((x + 4, ground + 6), name, fill=(220, 220, 230, 255))
        x += im.width + gap
    d.line([(0, ground), (W, ground)], fill=(90, 86, 110, 255))
    cv.convert('RGB').save(path)


def crop_frame(f: np.ndarray):
    ys, xs = np.nonzero(f[..., 3] > 0)
    return xs.min(), xs.max() + 1, ys.min(), ys.max() + 1


# ------------------------------------------------------------------------------------------------ main
def main(argv: list[str]):
    if not argv or argv[0].startswith('-'):
        print(__doc__)
        return 1
    path = argv[0]
    opt = {'start': 1, 'flip': None, 'beast': None, 'only': None, 'preview': DEFAULT_PREVIEW, 'write': True}
    i = 1
    while i < len(argv):
        a = argv[i]
        if a == '--start':
            opt['start'] = int(argv[i + 1]); i += 1
        elif a in ('--flip', '--beast', '--only'):
            opt[a[2:]] = [int(x) for x in argv[i + 1].split(',') if x]; i += 1
        elif a == '--preview':
            opt['preview'] = argv[i + 1]; i += 1
        elif a == '--no-write':
            opt['write'] = False
        else:
            raise SystemExit(f'unknown option {a}')
        i += 1
    stem = os.path.splitext(os.path.basename(path))[0]
    flips = set(opt['flip'] if opt['flip'] is not None else FLIPS.get(stem, []))
    beasts = set(opt['beast'] if opt['beast'] is not None else BEASTS.get(stem, []))
    os.makedirs(opt['preview'], exist_ok=True)
    os.makedirs(SRC_NEW, exist_ok=True)
    os.makedirs(SPRITES, exist_ok=True)
    rgb = np.array(Image.open(path).convert('RGB'))
    print(f'{path}: {rgb.shape[1]}x{rgb.shape[0]}')
    solid, bg = segment(rgb)
    figs = split_figures(solid)
    manifest = json.load(open(MANIFEST)) if os.path.exists(MANIFEST) else {}
    idles = []
    for n, (x0, y0, x1, y1, m) in enumerate(figs, 1):
        if opt['only'] and n not in opt['only']:
            continue
        key = f'b_new{opt["start"] + n - 1:02d}'
        crop = rgb[y0:y1 + 1, x0:x1 + 1]
        mask = clean_figure(crop, m, bg)
        sp = pixelize(crop, mask, n in flips)
        beast = n in beasts
        frames, cell, pivot = build_frames(sp, beast)
        side = assemble(frames, cell)
        print(f'  {key}: sprite {sp.shape[1]}x{sp.shape[0]}, cell {cell}, pivot {pivot}, flip={n in flips}, beast={beast}')
        contact_sheet(frames, cell, os.path.join(opt['preview'], f'{key}_contact.png'), f'{key}  cell {cell}  pivot {pivot}')
        card(crop, mask).save(os.path.join(SRC_NEW, f'card_{key[2:]}.png'))
        if opt['write']:
            save_sheet(side, os.path.join(SPRITES, f'{key}.webp'))
            anims = anim_meta(cell, sp.shape[0])
            fa = {k: dict(v) for k, v in anims.items()}
            manifest[key] = {
                'file': f'sprites/{key}.webp', 'cell': cell, 'pivot': pivot, 'anims': anims,
                'faces': {}}
            for f in (f'{key}.webp',):
                print(f'    {f}: {os.path.getsize(os.path.join(SPRITES, f)) // 1024} KB')
        idles.append((key, Image.fromarray(frames['idle'][0]), tuple(pivot)))
    if opt['write']:
        with open(MANIFEST, 'w') as fh:
            json.dump(dict(sorted(manifest.items())), fh, indent=1)
    # comparison with the existing big bosses at true scale
    ref = []
    for k in ('b_medusa', 'b_black_dragon'):
        p = os.path.join(SPRITES, f'{k}.webp')
        mp = os.path.join(ASSETS, 'sprites.json')
        if os.path.exists(p) and os.path.exists(mp):
            meta = json.load(open(mp))[k]
            c = meta['cell']
            ref.append((k, Image.open(p).convert('RGBA').crop((0, 0, c, c)), tuple(meta['pivot'])))
    if idles:
        # centre every cell on its own box so the cells' empty margins do not spread the row
        tight = []
        for name, im, pv in idles + ref:
            arr = np.array(im)
            a, b, c, d = crop_frame(arr)
            tight.append((name, im.crop((a, 0, b, im.height)), (pv[0] - a, pv[1])))
        comparison(tight[len(idles):] + tight[:len(idles)], os.path.join(opt['preview'], f'compare_idle_{opt["start"]:02d}.png'))
    print('done')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
