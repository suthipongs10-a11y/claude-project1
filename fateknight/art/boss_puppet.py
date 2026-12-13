"""Jointed pixel animation for the owner's 60 painted creatures (b_new01..60).

usage:
    python3 art/boss_puppet.py base            # (once) cut all six sheets into the still pixel figures px_newNN.png
    python3 art/boss_puppet.py grid 1 [2 ...]  # enlarged figure with a coordinate grid, for writing a rig
    python3 art/boss_puppet.py build 1 [2 ...] [--no-write] [--preview DIR]

art/boss_cutout.py turns a painting into ONE pixel figure and animates it by bending the whole picture. This script
keeps that figure but cuts it into parts (art/boss_rigs.py: a polygon, a joint, a role per part) and turns each part
about its joint, frame by frame, the way the hand-rigged bosses move: the weapon arm swings, the head nods and rears,
legs step, a tail or wings sway. The gap a part leaves in the body is painted in from the pixels around it. The
whole-figure bend of boss_cutout (lean, squash, hit flash, dissolve) is still applied on top, so the sheet has the same
rows, frame counts and manifest fields as before; only `cell` and `pivot` change.

Angles are in degrees in "forward" units: + moves the part's free end forward (the figure faces right), or up for a
part that lies flat (tail). A part's own `dir` (+1 / -1) can override the guess, `amp` scales its motion.

Writes game/public/assets/sprites/b_newNN.webp and the b_newNN entries of art/boss_cutout_manifest.json AND
game/public/assets/sprites.json (cell / pivot / anims). Numpy + Pillow only. No game code, no simulation data.
"""
from __future__ import annotations

import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

import boss_cutout as bc

HERE = os.path.dirname(os.path.abspath(__file__))
PX = lambda n: os.path.join(bc.SRC_NEW, f'px_new{n:02d}.png')
SPRITES_JSON = os.path.join(bc.ASSETS, 'sprites.json')
DEFAULT_PREVIEW = '/tmp/claude-0/s/541197090187/scratchpad/px'


# ------------------------------------------------------------------------------------------------ still figures
def write_bases():
    for s in range(1, 7):
        path = os.path.join(bc.SRC_NEW, f'sheet{s:02d}.webp')
        rgb = np.array(Image.open(path).convert('RGB'))
        solid, bg = bc.segment(rgb)
        figs = bc.split_figures(solid)
        flips = set(bc.FLIPS.get(f'sheet{s:02d}', []))
        for n, (x0, y0, x1, y1, m) in enumerate(figs, 1):
            crop = rgb[y0:y1 + 1, x0:x1 + 1]
            sp = bc.pixelize(crop, bc.clean_figure(crop, m, bg), n in flips, outline=False)
            Image.fromarray(sp).save(PX((s - 1) * 10 + n))
        print(f'sheet{s:02d}: {len(figs)} figures')


def is_beast(n: int) -> bool:
    return ((n - 1) % 10 + 1) in bc.BEASTS.get(f'sheet{(n - 1) // 10 + 1:02d}', [])


def grid(n: int, out: str, z: int = 5):
    sp = Image.open(PX(n)).convert('RGBA')
    w, h = sp.size
    m = 26
    im = Image.new('RGB', (w * z + m, h * z + m), '#30343c')
    im.paste(sp.resize((w * z, h * z), Image.NEAREST), (m, m), sp.resize((w * z, h * z), Image.NEAREST))
    d = ImageDraw.Draw(im)
    for x in range(0, w, 10):
        d.line([(m + x * z, m), (m + x * z, m + h * z)], fill='#ffffff' if x % 50 == 0 else '#8a8f9a', width=1)
        d.text((m + x * z + 1, 2 if x % 20 == 0 else 13), str(x), fill='#ffe060')
    for y in range(0, h, 10):
        d.line([(m, m + y * z), (m + w * z, m + y * z)], fill='#ffffff' if y % 50 == 0 else '#8a8f9a', width=1)
        d.text((1, m + y * z + 1), str(y), fill='#ffe060')
    im.save(out)
    print(f'{out}: figure {w}x{h}')


# ------------------------------------------------------------------------------------------------ parts
def poly_mask(shape, poly) -> np.ndarray:
    im = Image.new('L', (shape[1], shape[0]), 0)
    ImageDraw.Draw(im).polygon([(float(x), float(y)) for x, y in poly], fill=255)
    return np.array(im) > 0


def paint_in(base: np.ndarray, hole: np.ndarray, reach: int) -> np.ndarray:
    """grow the remaining picture into `hole` by up to `reach` px (nearest neighbour colours, so no new colours)"""
    out = base.copy()
    have = out[..., 3] > 0
    todo = hole & ~have
    for it in range(reach):
        if not todo.any():
            break
        new = np.zeros_like(have)
        shifts = [(1, 0), (0, 1), (-1, 0), (0, -1)]
        for dy, dx in shifts[it % 4:] + shifts[:it % 4]:
            src_ok = np.roll(have, (dy, dx), (0, 1))
            if dy == 1: src_ok[0] = False
            if dy == -1: src_ok[-1] = False
            if dx == 1: src_ok[:, 0] = False
            if dx == -1: src_ok[:, -1] = False
            take = todo & src_ok & ~new
            out[take] = np.roll(out, (dy, dx), (0, 1))[take]
            new |= take
        have |= new
        todo &= ~new
    return out


def cut_parts(sp: np.ndarray, rig: dict):
    """-> (body RGBA, [part dicts with 'img']) ; later parts take pixels first where polygons overlap an earlier one"""
    body = sp.copy()
    free = sp[..., 3] > 0
    parts = []
    for p in reversed(rig['parts']):
        m = poly_mask(sp.shape, p['poly']) & free
        for cut in p.get('minus', []):
            m &= ~poly_mask(sp.shape, cut)
        free &= ~m
        img = np.zeros_like(sp)
        img[m] = sp[m]
        q = dict(p, img=img, mask=m)
        if 'dir' not in q:
            ys, xs = np.nonzero(m)
            cx, cy = xs.mean() - p['pivot'][0], ys.mean() - p['pivot'][1]
            q['dir'] = (1 if cy < 0 else -1) if abs(cy) >= abs(cx) * 0.6 else (1 if cx < 0 else -1)
        parts.append(q)
    parts.reverse()
    hole = np.zeros(sp.shape[:2], bool)
    for q in parts:
        hole |= q['mask']
    body[hole] = 0
    # crumbs the cut leaves behind (a bit of ribbon, the ground under a staff) go with the parts
    lab, cnt = bc.label(body[..., 3] > 0, conn8=True)
    if cnt > 1:
        size = np.bincount(lab.ravel())[1:]
        for k in np.flatnonzero(size < max(12, 0.04 * size.max())):
            body[lab == k + 1] = 0
    for q in parts:
        f = q.get('fill', 'band')
        if f:
            ys, xs = np.nonzero(q['mask'])
            reach = max(np.ptp(ys), np.ptp(xs)) if f == 'all' else (f if isinstance(f, int) else min(7, max(3, int(0.16 * max(np.ptp(ys), np.ptp(xs))))))
            near = q['mask']
            if f != 'all':      # only the end next to the joint is painted in
                jy, jx = q['pivot'][1], q['pivot'][0]
                Y, X = np.mgrid[0:sp.shape[0], 0:sp.shape[1]]
                if not (isinstance(f, int) and f > 7):
                    near = near & ((Y - jy) ** 2 + (X - jx) ** 2 <= (reach * 2.2) ** 2)
            body = paint_in(body, near, reach)
    return body, parts


# ------------------------------------------------------------------------------------------------ motion
def _s(n, amp, ph=0.0, k=1):
    return [amp * math.sin(2 * math.pi * (k * i / n + ph)) for i in range(n)]


# role -> per-frame angle, per animation (frame counts = boss_cutout.ROWS). Roles a rig does not have are ignored.
TRACKS = {
    'idle': dict(weapon=_s(6, 2.5), armF=_s(6, 2.5), armB=_s(6, -2.5), head=_s(6, 1.8, 0.2), tail=_s(6, 7), cloth=_s(6, 3, 0.3),
                 wingF=_s(6, 7), wingB=_s(6, 5, 0.1), jaw=_s(6, 1.5), prop=_s(6, 3, 0.4)),
    'walk': dict(legF=_s(8, 22), legB=_s(8, -22), weapon=_s(8, 4, 0.1), armF=_s(8, -10), armB=_s(8, 14), head=_s(8, 2.5, 0, 2),
                 tail=_s(8, 9), cloth=_s(8, 6, 0.2), wingF=_s(8, 9), wingB=_s(8, 7, 0.1), prop=_s(8, 4)),
    'attack': dict(weapon=[-28, -52, 62, 46, 20, 0], armF=[-28, -52, 62, 46, 20, 0], armB=[10, 16, -22, -12, -4, 0],
                   head=[-3, -7, 9, 6, 2, 0], legF=[0, -6, 12, 7, 2, 0], legB=[0, 4, -8, -4, 0, 0], tail=[5, 12, -16, -8, -2, 0],
                   jaw=[0, 8, 26, 12, 3, 0], cloth=[3, 8, -10, -6, -2, 0], wingF=[6, 18, -14, -6, 0, 0], wingB=[5, 14, -10, -4, 0, 0],
                   prop=[-6, -14, 20, 12, 4, 0]),
    'attack2': dict(weapon=[-20, -72, 78, 62, 26, 0], armF=[-20, -72, 78, 62, 26, 0], armB=[14, 26, -30, -18, -6, 0],
                    head=[-4, -10, 12, 8, 3, 0], legF=[0, -8, 14, 8, 2, 0], legB=[0, 5, -9, -5, 0, 0], tail=[8, 18, -22, -10, -3, 0],
                    jaw=[0, 12, 30, 14, 4, 0], cloth=[4, 10, -12, -7, -2, 0], wingF=[10, 26, -18, -8, 0, 0], wingB=[8, 20, -14, -6, 0, 0],
                    prop=[-8, -20, 26, 14, 5, 0]),
    'hit': dict(weapon=[-12, -18, -8, 0], armF=[-12, -18, -8, 0], armB=[12, 18, 8, 0], head=[-10, -15, -7, 0], tail=[10, 14, 6, 0],
                jaw=[6, 10, 4, 0], cloth=[-6, -10, -4, 0], wingF=[-8, -14, -6, 0], wingB=[-6, -10, -4, 0], legF=[-4, -6, -2, 0],
                prop=[-8, -12, -5, 0]),
    'guard': dict(weapon=[18, 34, 34, 18, 0], armF=[18, 34, 34, 18, 0], armB=[14, 26, 26, 12, 0], head=[-3, -6, -6, -3, 0],
                  wingF=[10, 20, 20, 10, 0], wingB=[8, 16, 16, 8, 0], tail=[-4, -8, -8, -4, 0], cloth=[2, 4, 4, 2, 0]),
    'death': dict(weapon=[8, 24, 46, 70, 86, 90], armF=[8, 24, 46, 70, 86, 90], armB=[-6, -16, -30, -44, -52, -54],
                  head=[5, 12, 20, 28, 32, 32], jaw=[4, 10, 16, 20, 20, 20], tail=[-4, -10, -18, -24, -28, -28],
                  wingF=[-8, -20, -34, -46, -52, -54], wingB=[-6, -16, -28, -38, -44, -46], cloth=[-3, -8, -14, -18, -20, -20],
                  legF=[2, 6, 12, 16, 18, 18], prop=[6, 16, 30, 44, 54, 56]),
    'skill': dict(weapon=[-20, -50, -78, -88, 72, 56, 24, 0], armF=[-20, -50, -78, -88, 72, 56, 24, 0],
                  armB=[10, 22, 32, 36, -30, -20, -8, 0], head=[-3, -8, -12, -14, 12, 8, 3, 0], legF=[-4, -12, -18, -18, 14, 8, 2, 0],
                  legB=[4, 10, 14, 14, -10, -5, 0, 0], tail=[6, 14, 22, 24, -20, -12, -4, 0], jaw=[0, 4, 10, 16, 30, 16, 5, 0],
                  cloth=[-4, -10, -14, -14, 10, 6, 2, 0], wingF=[10, 24, 36, 40, -20, -10, -2, 0], wingB=[8, 18, 28, 30, -14, -6, 0, 0],
                  prop=[-8, -18, -28, -30, 26, 16, 6, 0]),
    'cast': dict(weapon=[-8, -18, -28, -34, 14, 9, 4, 0], armF=[-8, -18, -28, -34, 14, 9, 4, 0], armB=[-10, -24, -38, -46, 16, 10, 4, 0],
                 head=[-2, -5, -8, -10, 5, 3, 1, 0], tail=[3, 7, 11, 13, -6, -3, 0, 0], cloth=[-3, -7, -10, -12, 6, 4, 1, 0],
                 wingF=[6, 14, 22, 26, -8, -4, 0, 0], wingB=[5, 11, 17, 20, -6, -3, 0, 0], jaw=[0, 2, 5, 8, 16, 8, 2, 0],
                 prop=[-10, -22, -34, -40, 18, 10, 4, 0]),
    'ult': dict(weapon=[-20, -44, -60, -60, -28, 0], armF=[-20, -44, -60, -60, -28, 0], armB=[-18, -40, -54, -54, -24, 0],
                head=[-5, -10, -14, -14, -6, 0], tail=[8, 18, 26, 26, 10, 0], jaw=[4, 12, 22, 22, 8, 0], cloth=[-5, -11, -15, -15, -6, 0],
                wingF=[12, 28, 40, 40, 16, 0], wingB=[10, 22, 32, 32, 12, 0], prop=[-12, -28, -40, -40, -16, 0]),
    'victory': dict(weapon=[-10, -26, -26, -10], armF=[-10, -26, -26, -10], armB=[-8, -20, -20, -8], head=[-3, -7, -7, -3],
                    tail=[6, 12, 12, 6], wingF=[8, 18, 18, 8], wingB=[6, 14, 14, 6], jaw=[3, 9, 9, 3], prop=[-6, -14, -14, -6]),
    'stomp': dict(legF=[-10, -26, -36, 16, 9, 3, 0], weapon=[-10, -26, -38, 32, 22, 8, 0], armF=[-10, -26, -38, 32, 22, 8, 0],
                  armB=[-8, -20, -30, 24, 14, 5, 0], head=[-3, -7, -10, 10, 6, 2, 0], tail=[6, 14, 20, -14, -8, -2, 0],
                  cloth=[-3, -8, -12, 10, 6, 2, 0], wingF=[8, 20, 30, -12, -6, 0, 0], wingB=[6, 15, 22, -8, -4, 0, 0],
                  prop=[-6, -16, -24, 20, 12, 4, 0]),
    'roar': dict(head=[-4, -10, -16, -16, -8, 0], jaw=[5, 15, 28, 28, 12, 0], armB=[-10, -20, -30, -30, -12, 0],
                 weapon=[-8, -16, -24, -24, -10, 0], armF=[-8, -16, -24, -24, -10, 0], tail=[6, 14, 20, 20, 8, 0],
                 wingF=[10, 24, 36, 36, 14, 0], wingB=[8, 18, 28, 28, 10, 0], cloth=[-3, -7, -10, -10, -4, 0], prop=[-5, -12, -18, -18, -7, 0]),
    'howl': dict(head=[-8, -18, -22, -20, -10, 0], jaw=[8, 20, 24, 20, 8, 0], weapon=[-6, -14, -18, -16, -8, 0],
                 armF=[-6, -14, -18, -16, -8, 0], armB=[-6, -14, -18, -16, -8, 0], tail=[5, 12, 16, 14, 6, 0],
                 wingF=[8, 18, 24, 22, 10, 0], wingB=[6, 14, 18, 16, 7, 0], prop=[-5, -11, -14, -12, -6, 0]),
    'charge': dict(legF=[22, 0, -22, 0], legB=[-22, 0, 22, 0], weapon=[24, 28, 24, 28], armF=[24, 28, 24, 28], armB=[-16, -10, -16, -10],
                   head=[6, 8, 6, 8], tail=[-10, -6, -10, -6], cloth=[-8, -5, -8, -5], wingF=[-12, 6, -12, 6], wingB=[-10, 4, -10, 4],
                   prop=[10, 14, 10, 14]),
}


def _mat(pivot, deg, shift=(0, 0)):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    px, py = pivot
    # rotate clockwise on screen about the pivot, then shift
    return np.array([[c, -s, px - c * px + s * py + shift[0]], [s, c, py - s * px - c * py + shift[1]], [0, 0, 1]], np.float64)


def compose(body: np.ndarray, parts: list[dict], anim: str, i: int, pad: int) -> np.ndarray:
    H, W = body.shape[:2]
    ch, cw = H + pad, W + 2 * pad
    tr = TRACKS[anim]
    world = {}
    def M(q):
        if q['name'] in world:
            return world[q['name']]
        role = q.get('role', q['name'])
        deg = tr.get(role, [0] * 99)[i] * q.get('amp', 1.0) * q['dir'] + q.get('rest', 0)
        m = _mat(q['pivot'], deg)
        par = q.get('parent')
        if par:
            m = M(next(x for x in parts if x['name'] == par)) @ m
        world[q['name']] = m
        return m
    out = np.zeros((ch, cw, 4), np.uint8)
    Y, X = np.mgrid[0:ch, 0:cw]
    sx, sy = (X - pad).astype(np.float64), (Y - pad).astype(np.float64)
    def draw(img, m):
        inv = np.linalg.inv(m)
        u = np.rint(inv[0, 0] * sx + inv[0, 1] * sy + inv[0, 2]).astype(np.int64)
        v = np.rint(inv[1, 0] * sx + inv[1, 1] * sy + inv[1, 2]).astype(np.int64)
        ok = (u >= 0) & (u < W) & (v >= 0) & (v < H)
        px = np.zeros((ch, cw, 4), np.uint8)
        px[ok] = img[v[ok], u[ok]]
        a = px[..., 3] > 0
        out[a] = px[a]
    order = sorted(parts, key=lambda q: q.get('z', 1))
    for q in order:
        if q.get('z', 1) < 0:
            draw(q['img'], M(q))
    draw(body, np.eye(3))
    for q in order:
        if q.get('z', 1) >= 0:
            draw(q['img'], M(q))
    return out


def build(n: int, rig: dict, preview: str, write: bool):
    key = f'b_new{n:02d}'
    sp = np.array(Image.open(PX(n)).convert('RGBA'))
    beast = rig.get('beast', is_beast(n))
    body, parts = cut_parts(sp, rig)
    H, W = sp.shape[:2]
    pad = int(0.5 * H)
    sc = (H + 2) / 184.0
    rpad = int(0.55 * H) + 30
    ch, cw = H + pad + 2 + rpad + 30, W + 2 * pad + 2 + 2 * rpad
    pivot = (cw // 2, ch - 12)
    raw = {}
    for name, cnt, *_ in bc.ROWS:
        ps = bc.frames_for(name, beast)
        fr = []
        for i, p in enumerate(ps):
            p = dict(p)
            for k in ('lean', 'reach', 'rise', 'rot'):      # the joints now carry most of the motion
                if k in p:
                    p[k] *= rig.get('bend', 0.6)
            f = bc.add_outline(compose(body, parts, name, i, pad))
            fr.append(bc.render(f, p, sc, (ch, cw), pivot, beast, 0.42, fig=(H + 2, W + 2)))
        raw[name] = fr
    frames, cell, pv = bc.pack_cells(raw, pivot)
    print(f'{key}: figure {W}x{H}, parts {[q["name"] for q in parts]}, cell {cell}, pivot {pv}, beast={beast}')
    os.makedirs(preview, exist_ok=True)
    bc.contact_sheet(frames, cell, os.path.join(preview, f'{key}_puppet.png'), f'{key}  cell {cell}  pivot {pv}')
    gif(frames, cell, os.path.join(preview, f'{key}.gif'))
    if write:
        bc.save_sheet(bc.assemble(frames, cell), os.path.join(bc.SPRITES, f'{key}.webp'))
        anims = bc.anim_meta(cell, H + 2)
        for path in (bc.MANIFEST, SPRITES_JSON):
            m = json.load(open(path))
            m[key] = dict(m.get(key, {'file': f'sprites/{key}.webp', 'faces': {}}), cell=cell, pivot=pv, anims=anims)
            with open(path, 'w') as fh:
                json.dump(m, fh, indent=1)
        print(f'  {key}.webp {os.path.getsize(os.path.join(bc.SPRITES, key + ".webp")) // 1024} KB')
    return frames, cell


def gif(frames: dict, cell: int, path: str, z: int = 2):
    """a looping preview: idle, walk, attack, attack2, skill, cast, roar, hit, death"""
    seq = []
    for name, rep in (('idle', 2), ('walk', 2), ('attack', 1), ('idle', 1), ('attack2', 1), ('skill', 1), ('cast', 1), ('roar', 1),
                      ('hit', 1), ('death', 1)):
        fps = next(r[2] for r in bc.ROWS if r[0] == name)
        for _ in range(rep):
            for f in frames[name]:
                bgc = Image.new('RGBA', (cell, cell), (44, 40, 58, 255))
                bgc.alpha_composite(Image.fromarray(f))
                seq.append((bgc.convert('RGB').resize((cell * z, cell * z), Image.NEAREST), int(1000 / fps)))
    seq[0][0].save(path, save_all=True, append_images=[s for s, _ in seq[1:]], duration=[d for _, d in seq], loop=0)


def main(argv):
    if not argv:
        print(__doc__)
        return 1
    cmd, rest = argv[0], argv[1:]
    preview, write = DEFAULT_PREVIEW, True
    ids = []
    i = 0
    while i < len(rest):
        if rest[i] == '--preview':
            preview = rest[i + 1]; i += 1
        elif rest[i] == '--no-write':
            write = False
        else:
            ids.append(int(rest[i]))
        i += 1
    if cmd == 'base':
        write_bases()
    elif cmd == 'grid':
        os.makedirs(preview, exist_ok=True)
        for n in ids:
            grid(n, os.path.join(preview, f'grid{n:02d}.png'))
    elif cmd == 'build':
        from boss_rigs import RIGS
        for n in ids or sorted(RIGS):
            build(n, RIGS[n], preview, write)
    else:
        raise SystemExit(f'unknown command {cmd}')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
