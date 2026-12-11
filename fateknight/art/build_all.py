"""Build every sprite sheet + metadata into game/public/assets.

usage: python3 art/build_all.py [--preview]
"""
from __future__ import annotations

import json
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
    ]


BEASTS = _beasts()


def main_only(keys):
    """rebuild just these sheets (enemies, minions, beasts, bosses) into the existing manifest:
    python3 art/build_all.py --only e_gray_wolf,b_grayfang [--preview]"""
    path = os.path.join(OUT, 'sprites.json')
    with open(path) as fh:
        manifest = json.load(fh)
    import beast_boss as bb
    done = []
    for key in keys:
        if key in ENEMIES or key in MINION_SPECS:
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
    with open(path, 'w') as fh:
        json.dump(manifest, fh, indent=1)
    if '--preview' in sys.argv:
        os.makedirs(PREV, exist_ok=True)
        for k, im in done:
            bgc = Image.new('RGBA', im.size, (60, 56, 72, 255))
            bgc.alpha_composite(im)
            bgc.resize((im.width * 3, im.height * 3), Image.NEAREST).save(os.path.join(PREV, f'{k}.png'))
    print('rebuilt', len(done), 'sheets')


def main():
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
    if preview:
        os.makedirs(PREV, exist_ok=True)
        for k, im in zip(manifest, previews):
            bgc = Image.new('RGBA', im.size, (60, 56, 72, 255))
            bgc.alpha_composite(im)
            bgc.resize((im.width * 3, im.height * 3), Image.NEAREST).save(os.path.join(PREV, f'{k}.png'))
        bg.resize((1280, 720), Image.NEAREST).save(os.path.join(PREV, 'bg.png'))


if __name__ == '__main__':
    main()
