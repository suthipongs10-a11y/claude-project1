"""Build every sprite sheet + metadata into game/public/assets.

usage: python3 art/build_all.py [--preview] [--no-faces]
       python3 art/build_all.py --only e_gray_wolf,b_grayfang [--preview]     (side sheets of a few units)
       python3 art/build_all.py --faces [--only k001,b_medusa] [--preview]    (iso facing sheets only)

Every unit also gets two iso 3/4 facing sheets, sprites/<key>_f.webp (front, facing down-right) and
sprites/<key>_b.webp (back, facing up-right), described under the unit's manifest entry as
`faces: {f: {...}, b: {...}}` (see iso.py and docs/ISO_FACINGS.md).
"""
from __future__ import annotations

import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from PIL import Image  # noqa: E402

from anims import ANIMS, KNIGHT_ANIMS, BOSS_EXTRA, BOSS_ANIMS, BOSS_GAIT_S, FPS, contact_for, air_for, walk_gait  # noqa: E402
from characters import KNIGHTS, ENEMIES, BOSSES, MINION_SPECS, BOSS_SIZE  # noqa: E402
from pixel import sheet  # noqa: E402
from rig import Rig  # noqa: E402
import beast  # noqa: E402
import background  # noqa: E402
import fx  # noqa: E402

OUT = os.path.join(HERE, '..', 'game', 'public', 'assets')
PREV = os.path.join(HERE, 'preview')


def save_sheet(im, stem):
    """Lossless WebP (pixel-exact, ~25% smaller than the indexed PNG; the deploy bundle has a hard size
    budget and every knight adds a sheet). Any stale PNG of the same sheet is removed."""
    im.convert('RGBA').save(stem + '.webp', lossless=True, quality=100, method=6)
    if os.path.exists(stem + '.png'):
        os.remove(stem + '.png')


def build_humanoid(key, spec, S=1.0, cell=96, extra=None):
    rig = Rig(spec, S=S, cell=cell)
    # ph = frame index, for parts that drift on their own (ghost wisps)
    # `extra` rows (knights: summon kneel / rise / fall) go after the shared rows, so row indices of
    # existing animations never move and enemy sheets are unchanged
    anims = {**ANIMS, **(extra or {})}
    heavy = S >= BOSS_GAIT_S
    if heavy:   # big bosses: heavy gait (same row, same frame count)
        anims.update(BOSS_ANIMS)
    frames = {name: [rig.draw(dict(p, ph=i)) for i, p in enumerate(fn(spec))] for name, fn in anims.items()}
    return frames, cell, walk_gait(S, heavy, mounted=bool(spec.mount))


def save(key, frames, cell, manifest, pivot, spec=None, gait=None):
    img, meta = sheet(frames, cell)
    os.makedirs(os.path.join(OUT, 'sprites'), exist_ok=True)
    save_sheet(img, os.path.join(OUT, 'sprites', key))
    for k in meta:
        meta[k]['fps'] = FPS.get(k, 8)
        # contact = frame the action lands on; air = airborne frames (scene lifts the sprite)
        c = contact_for(k, spec) if spec is not None else beast.CONTACT.get(k)
        air = air_for(k, spec) if spec is not None else beast.AIR.get(k, [])
        if c is not None:
            meta[k]['contact'] = c
        if air:
            meta[k]['air'] = air
    if gait and 'walk' in meta:
        # walk: sheet px the body covers per cycle, foot-strike frames, cadence range (the scene matches the
        # cadence to the unit's ground speed inside that range)
        meta['walk'].update(gait)
    manifest[key] = {'file': f'sprites/{key}.webp', 'cell': cell, 'pivot': pivot, 'anims': meta}
    return img


def _beasts():
    import beast_boss as bb
    return [
        ('e_gray_wolf', 'wolf', bb.GRAY, 1.0, 96, 44, 86),
        ('minion_wolf_pup', 'wolf', bb.PUP, 0.72, 96, 44, 86),
        ('e_tusk_boar', 'boar', bb.BOAR, 1.05, 96, 44, 86),
        ('b_grayfang', 'wolf', bb.GRAYFANG, 2.2, 224, 90, 212),
        ('b_ironhide', 'boar', bb.IRONHIDE, 2.3, 224, 90, 212),
        ('e_hellhound', 'wolf', bb.HELLHOUND, 1.0, 96, 44, 86),
        ('e_shade_wolf', 'wolf', bb.SHADE, 1.0, 96, 44, 86),
        ('b_lunar_fang', 'wolf', bb.LUNAR, 1.75, 192, 78, 180),
        ('b_umbral_fang', 'wolf', bb.UMBRAL, 1.75, 192, 78, 180),
        # legend bosses that are not people (floors 50, 75, 80)
        ('b_medusa', 'naga', bb.MEDUSA, 2.3, 224, 120, 212),
        ('b_phoenix', 'phoenix', bb.PHOENIX, 2.1, 240, 128, 226),
        ('b_black_dragon', 'dragon', bb.BLACK_DRAGON, 2.4, 288, 140, 274),
        # the Fire Dragon and the Ice Dragon: the black dragon's rig, their own palettes and optional parts (tower floors 480 / 490, Colosseum tiers 5 / 4)
        ('b_fire_dragon', 'dragon', bb.FIRE_DRAGON, 2.4, 288, 140, 274),
        ('b_ice_dragon', 'dragon', bb.ICE_DRAGON, 2.4, 288, 140, 274),
    ]


BEASTS = _beasts()


def main_only(keys):
    """rebuild just these sheets (knights as knight_<id>_base, enemies, minions, beasts, bosses) into the existing manifest:
    python3 art/build_all.py --only e_gray_wolf,b_grayfang [--preview]"""
    path = os.path.join(OUT, 'sprites.json')
    with open(path) as fh:
        manifest = json.load(fh)
    import beast_boss as bb
    old_faces = {k: v['faces'] for k, v in manifest.items() if 'faces' in v}
    done = []
    for key in keys:
        if key.startswith('knight_'):
            kk = key[len('knight_'):-len('_base')]
            f, cell, sd = build_humanoid(kk, KNIGHTS[kk], extra=KNIGHT_ANIMS)
            im = save(key, f, cell, manifest, [round(cell * 0.42), cell - 10], KNIGHTS[kk], sd)
        elif key in ENEMIES or key in MINION_SPECS:
            spec = ENEMIES.get(key) or MINION_SPECS[key]
            f, cell, sd = build_humanoid(key, spec)
            im = save(key, f, cell, manifest, [round(cell * 0.42), cell - 10], spec, sd)
        elif key in BOSSES:
            S, c = BOSS_SIZE.get(key, (1.5, 144))
            f, cell, sd = build_humanoid(key, BOSSES[key], S=S, cell=c, extra=BOSS_EXTRA)
            im = save(key, f, cell, manifest, [round(c * 0.42), round(c - 10 * S)], BOSSES[key], sd)
        else:
            row = next(b for b in BEASTS if b[0] == key)
            _, sp, pal, K, cell, x0, y0 = row
            f, cell = bb.build(sp, pal, K, cell, x0, y0, boss=key.startswith('b_'))
            im = save(key, f, cell, manifest, [x0, y0], gait=bb.walk_gait(sp, K))
        done.append((key, im))
    for key, _ in done:
        if key in old_faces:
            manifest[key]['faces'] = old_faces[key]
    with open(path, 'w') as fh:
        json.dump(manifest, fh, indent=1)
    if '--preview' in sys.argv:
        os.makedirs(PREV, exist_ok=True)
        for k, im in done:
            bgc = Image.new('RGBA', im.size, (60, 56, 72, 255))
            bgc.alpha_composite(im)
            bgc.resize((im.width * 3, im.height * 3), Image.NEAREST).save(os.path.join(PREV, f'{k}.png'))
    print('rebuilt', len(done), 'sheets')


# ---------------------------------------------------------------------------------------------- iso facings
# rows of a facing sheet: the shared battle rows; boss sheets add their boss rows; the front sheet of a knight
# adds the summon altar's kneel / rise. ('fall' and other summon-only rows stay side-view only.)
FACE_ROWS = ['idle', 'walk', 'attack', 'hit', 'guard', 'death', 'attack2', 'skill', 'cast', 'ult', 'victory']
FACE_KNIGHT_F = ['kneel', 'rise']
FACES = ('f', 'b')


def face_jobs():
    """(key, kind, args) for every unit sheet that gets facings"""
    jobs = [(f'knight_{k}_base', 'knight', k) for k in KNIGHTS]
    jobs += [(k, 'enemy', k) for k in ENEMIES] + [(k, 'minion', k) for k in MINION_SPECS]
    jobs += [('e_thorn_beast', 'thorn', 'THORN'), ('e_briar_wolf', 'thorn', 'WOLF'), ('minion_bone_wyrm', 'thorn', 'WYRM')]
    jobs += [(row[0], 'beast', row[0]) for row in BEASTS]
    jobs += [(k, 'boss', k) for k in BOSSES]
    return jobs


def _face_meta(frames, cell, spec=None, contact=None, air=None):
    _, meta = sheet(frames, cell)
    for k in meta:
        meta[k]['fps'] = FPS.get(k, 8)
        c = contact_for(k, spec) if spec is not None else contact.get(k)
        a = air_for(k, spec) if spec is not None else air.get(k, [])
        if c is not None:
            meta[k]['contact'] = c
        if a:
            meta[k]['air'] = a
    return meta


def _edge_check(key, img, cell):
    """warn when a frame touches its cell edge (clipped art)"""
    import numpy as np
    a = np.array(img)[:, :, 3] > 0
    rows, cols = a.shape[0] // cell, a.shape[1] // cell
    for r in range(rows):
        for c in range(cols):
            f = a[r * cell:(r + 1) * cell, c * cell:(c + 1) * cell]
            if f.any() and (f[0].any() or f[-1].any() or f[:, 0].any() or f[:, -1].any()):
                print(f'  warning: {key} row {r} col {c} touches the cell edge')
                return


def _fit(frames, pivot, cell, pad):
    """frames rendered on a (cell + 2 pad) canvas -> cropped back to `cell` (grown in steps of 8 when the art
    needs it) so no frame is clipped; the window keeps the pivot where the side sheet has it when it can"""
    import numpy as np
    big = cell + 2 * pad
    acc = np.zeros((big, big), bool)
    for fs in frames.values():
        for im in fs:
            acc |= np.array(im)[:, :, 3] > 0
    ys, xs = np.nonzero(acc)
    x0b, x1b, y0b, y1b = xs.min(), xs.max(), ys.min(), ys.max()
    need = max(x1b - x0b + 3, y1b - y0b + 3)
    if need > cell:
        cell = int(math.ceil(need / 8) * 8)
    want_x = pivot[0] - cell / 2
    want_y = pivot[1] - (cell - pad) if False else pad
    ox = int(round(min(max(want_x, x1b - cell + 2), x0b - 1)))
    oy = int(round(min(max(want_y, y1b - cell + 2), y0b - 1)))
    out = {k: [im.crop((ox, oy, ox + cell, oy + cell)) for im in fs] for k, fs in frames.items()}
    return out, cell, [round(pivot[0] - ox), round(pivot[1] - oy)]


def build_face(job):
    """render one unit's facing sheets; returns (key, {facing: manifest block}, previews)"""
    import iso
    key, kind, arg = job
    out, prev = {}, {}
    for fac in FACES:
        gait = None
        if kind in ('knight', 'enemy', 'minion', 'boss'):
            spec = {'knight': KNIGHTS, 'enemy': ENEMIES, 'minion': MINION_SPECS, 'boss': BOSSES}[kind][arg]
            S, cell = (BOSS_SIZE.get(arg, (1.5, 144)) if kind == 'boss' else (1.0, 96))
            names = list(FACE_ROWS)
            if kind == 'boss':
                names += list(BOSS_EXTRA)
            if kind == 'knight' and fac == 'f':
                names += FACE_KNIGHT_F
            fns = {**ANIMS, **KNIGHT_ANIMS, **BOSS_EXTRA}
            heavy = S >= BOSS_GAIT_S
            if heavy:
                fns.update(BOSS_ANIMS)
            pad = round(16 * S)
            rig = iso.IsoRig(spec, fac, S=S, cell=cell + 2 * pad, x0=cell * 0.5 + pad, y0=cell - 10 * S + pad)
            frames = {n: [rig.draw(dict(p, ph=i)) for i, p in enumerate(fns[n](spec))] for n in names}
            frames, cell, pivot = _fit(frames, [rig.x0, rig.y0], cell, pad)
            meta = _face_meta(frames, cell, spec)
            gait = walk_gait(S, heavy, mounted=bool(spec.mount))
            yaw = iso.YAW[fac]
        elif kind == 'thorn':
            pad = 16
            frames, _, pivot = iso.build_thorn(getattr(beast, arg), fac, pad=pad)
            frames, cell, pivot = _fit(frames, pivot, beast.CELL, pad)
            meta = _face_meta(frames, cell, None, beast.CONTACT, beast.AIR)
            gait = beast.walk_gait()
            yaw = iso.BEAST_YAW[fac]
        else:
            import beast_boss as bb
            row = next(b for b in BEASTS if b[0] == arg)
            _, sp, pal, K, cell, x0, y0 = row
            pad = round(16 * K)
            frames, _, pivot = iso.build_beast(sp, pal, K, cell, x0 + pad, y0 + pad, key.startswith('b_'), fac,
                                               cell_out=cell + 2 * pad)
            frames, cell, pivot = _fit(frames, pivot, cell, pad)
            meta = _face_meta(frames, cell, None, beast.CONTACT, beast.AIR)
            gait = bb.walk_gait(sp, K)
            yaw = iso.BEAST_YAW[fac]
        if gait and 'walk' in meta:
            meta['walk'].update(gait)
        img, _ = sheet(frames, cell)
        _edge_check(f'{key}_{fac}', img, cell)
        os.makedirs(os.path.join(OUT, 'sprites'), exist_ok=True)
        save_sheet(img, os.path.join(OUT, 'sprites', f'{key}_{fac}'))
        out[fac] = {'file': f'sprites/{key}_{fac}.webp', 'cell': cell, 'pivot': pivot, 'yaw': yaw, 'tilt': iso.TILT,
                    'anims': meta}
        prev[fac] = img
    return key, out, prev


def build_faces(keys=None, preview=False, procs=None):
    """render the facing sheets (all units, or `keys`) and add them to the manifest's unit entries"""
    path = os.path.join(OUT, 'sprites.json')
    with open(path) as fh:
        manifest = json.load(fh)
    jobs = [j for j in face_jobs() if keys is None or j[0] in keys or j[2] in keys]
    if keys is not None:
        missing = set(keys) - {j[0] for j in jobs} - {j[2] for j in jobs}
        if missing:
            print('no such unit:', ', '.join(sorted(missing)))
    import multiprocessing as mp
    procs = procs or min(len(jobs), os.cpu_count() or 1)
    done = []
    with mp.Pool(procs) as pool:
        for key, out, prev in pool.imap_unordered(build_face, jobs):
            manifest[key]['faces'] = out
            done.append((key, prev))
    with open(path, 'w') as fh:
        json.dump(manifest, fh, indent=1)
    if preview:
        os.makedirs(PREV, exist_ok=True)
        for k, prev in done:
            for fac, im in prev.items():
                bgc = Image.new('RGBA', im.size, (60, 56, 72, 255))
                bgc.alpha_composite(im)
                bgc.resize((im.width * 3, im.height * 3), Image.NEAREST).save(os.path.join(PREV, f'{k}_{fac}.png'))
    print('built facings for', len(done), 'units')


def main():
    if '--faces' in sys.argv:
        keys = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
        return build_faces(keys, preview='--preview' in sys.argv)
    if '--only' in sys.argv:
        return main_only(sys.argv[sys.argv.index('--only') + 1].split(','))
    preview = '--preview' in sys.argv
    manifest: dict = {}
    previews = []
    for key, spec in KNIGHTS.items():
        f, cell, sd = build_humanoid(key, spec, extra=KNIGHT_ANIMS)
        previews.append(save(f'knight_{key}_base', f, cell, manifest, [round(cell * 0.42), cell - 10], spec, sd))
    for key, spec in ENEMIES.items():
        f, cell, sd = build_humanoid(key, spec)
        previews.append(save(key, f, cell, manifest, [round(cell * 0.42), cell - 10], spec, sd))
    for key, spec in MINION_SPECS.items():
        f, cell, sd = build_humanoid(key, spec)
        previews.append(save(key, f, cell, manifest, [round(cell * 0.42), cell - 10], spec, sd))
    f, cell = beast.build_thorn_beast()
    previews.append(save('e_thorn_beast', f, cell, manifest, [48, 86], gait=beast.walk_gait()))
    f, cell = beast.build_thorn_beast(beast.WOLF)
    previews.append(save('e_briar_wolf', f, cell, manifest, [48, 86], gait=beast.walk_gait()))
    f, cell = beast.build_thorn_beast(beast.WYRM)
    previews.append(save('minion_bone_wyrm', f, cell, manifest, [48, 86], gait=beast.walk_gait()))
    # tower beasts (scalable quadruped rig): regular foes at K=1, the pup smaller, the beast bosses big
    import beast_boss as bb
    for key, sp, pal, K, cell, x0, y0 in BEASTS:
        f, cell = bb.build(sp, pal, K, cell, x0, y0, boss=key.startswith('b_'))
        previews.append(save(key, f, cell, manifest, [x0, y0], gait=bb.walk_gait(sp, K)))
    for key, spec in BOSSES.items():
        S, c = BOSS_SIZE.get(key, (1.5, 144))
        f, cell, sd = build_humanoid(key, spec, S=S, cell=c, extra=BOSS_EXTRA)
        previews.append(save(key, f, cell, manifest, [round(c * 0.42), round(c - 10 * S)], spec, sd))
    os.makedirs(os.path.join(OUT, 'bg'), exist_ok=True)
    bg = background.whispering_woods()
    bg.save(os.path.join(OUT, 'bg', 'bg_whispering_woods.png'))
    import tower_bg
    tower_bg.tower_hall().save(os.path.join(OUT, 'bg', 'bg_tower_hall.png'))
    tower_bg.tower_top().save(os.path.join(OUT, 'bg', 'bg_tower_top.png'))
    tower_bg.tower_hall(seed=29, deep=True).save(os.path.join(OUT, 'bg', 'bg_tower_deep.png'))
    fximg, fxmeta = fx.build()
    save_sheet(fximg, os.path.join(OUT, 'sprites', 'fx'))
    manifest['fx'] = {'file': 'sprites/fx.webp', 'cell': fx.C, 'pivot': [16, 16], 'anims': {k: dict(v, fps=16) for k, v in fxmeta.items()}}
    lim, lmeta = fx.build_large()
    save_sheet(lim, os.path.join(OUT, 'sprites', 'fxl'))
    manifest['fxl'] = {'file': 'sprites/fxl.webp', 'cell': fx.L, 'pivot': [32, 50], 'anims': {k: dict(v, fps=14) for k, v in lmeta.items()}}
    with open(os.path.join(OUT, 'sprites.json'), 'w') as fh:
        json.dump(manifest, fh, indent=1)
    print('built', len(manifest), 'sheets')
    import portrait_atlas  # the DOM portraits read one small atlas, not the full sheets
    portrait_atlas.build()
    if '--no-faces' not in sys.argv:
        build_faces(preview=preview)
    if preview:
        os.makedirs(PREV, exist_ok=True)
        for k, im in zip(manifest, previews):
            bgc = Image.new('RGBA', im.size, (60, 56, 72, 255))
            bgc.alpha_composite(im)
            bgc.resize((im.width * 3, im.height * 3), Image.NEAREST).save(os.path.join(PREV, f'{k}.png'))
        bg.resize((1280, 720), Image.NEAREST).save(os.path.join(PREV, 'bg.png'))


if __name__ == '__main__':
    main()
