"""Import the painted family FX kits.

The owner paints one image per (family, part) on pure black:

    art/vfx_src/kits/fx_<family>_<part>.png
        family: dragon | martial | guardian | ranged | holy | dark | arcane | elemental | assassin | beast |
                spirit | summoner | mounted | eastern | mechanical | cosmic | strategic | mythical
        part:   strike | burst | guard | bless | bind | ult

    python3 art/vfx_kit.py

writes game/public/assets/vfx/kits/fx_<family>_<part>.webp plus kits.json ({family: {part: [w, h]}}).
The game loads what kits.json lists, per fight and only the families in that fight; any missing (family, part)
falls back to a procedural placeholder tinted to the family palette (game/src/scenes/FxKit.ts). Rebuild the game
after importing (kits.json is bundled).

Like the branch emblems (vfx_branch.py), each painting is stored with alpha: the black floor is crushed and cropped
(vfx_import.process), then the light is un-multiplied into colour + alpha (alpha = brightest channel, colour =
rgb / alpha) and the game draws it with normal blending. Over black it is pixel-identical to the painting; over a lit
arena it keeps its own colours, and several pieces overlapping no longer add up to a white blob.

Orientation conventions (so the choreography places them right):
  strike - travels left -> right (the leading edge / head on the right); a breath is drawn as a cone
           opening to the right. Flipped automatically for enemies.
  burst  - centred radial explosion.            guard - a shield / barrier face, centred, seen front-on.
  bless  - descending light / sigil, centred.    bind  - a circle / seal seen from above (it is flattened
  ult    - the family's signature creature or emblem, large, centred.            onto the floor).
"""
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from vfx_import import process  # noqa: E402  (crop to content, crush the black floor, downscale)

import numpy as np  # noqa: E402

SRC = os.path.join(HERE, 'vfx_src', 'kits')
OUT = os.path.join(HERE, '..', 'game', 'public', 'assets', 'vfx', 'kits')
FAMILIES = ('dragon', 'martial', 'guardian', 'ranged', 'holy', 'dark', 'arcane', 'elemental', 'assassin', 'beast',
            'spirit', 'summoner', 'mounted', 'eastern', 'mechanical', 'cosmic', 'strategic', 'mythical')
PARTS = ('strike', 'burst', 'guard', 'bless', 'bind', 'ult')
MAX = {'ult': 512}   # longest side; everything else 384
GAMMA = 0.85         # alpha = max(rgb) ** GAMMA, as the branch emblems
# per-file handling of a painting that breaks a convention above: name -> note (none needed so far: every strike of
# rounds 1-8 travels left -> right, every ult and guard is upright)
FIXES: dict = {}


def unmultiply(im):
    """RGB light on black -> RGBA (colour, coverage) that composites over black to the same pixels."""
    from PIL import Image
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255
    m = a.max(axis=2)
    al = np.power(m, GAMMA)
    col = np.where(al[..., None] > 0, a / np.maximum(al[..., None], 1e-6), 0)
    out = np.dstack([np.clip(col, 0, 1), al])
    return Image.fromarray(np.round(out * 255).astype(np.uint8), 'RGBA')
NAME = re.compile(r'^fx_([a-z]+)_([a-z]+)$')


def main():
    os.makedirs(OUT, exist_ok=True)
    meta: dict = {}
    skipped = []
    for f in sorted(glob.glob(os.path.join(SRC, '*.png'))):
        name = os.path.splitext(os.path.basename(f))[0]
        m = NAME.match(name)
        if not m or m.group(1) not in FAMILIES or m.group(2) not in PARTS:
            skipped.append(name)
            continue
        fam, part = m.groups()
        im = process(f)
        lim = MAX.get(part, 384)
        s = min(1.0, lim / max(im.size))
        if s < 1:
            from PIL import Image
            im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        unmultiply(im).save(os.path.join(OUT, name + '.webp'), quality=84, alpha_quality=80, method=6)
        meta.setdefault(fam, {})[part] = list(im.size)
        print(f'kit {fam}/{part}: {im.size}')
    with open(os.path.join(OUT, 'kits.json'), 'w') as fp:
        json.dump(meta, fp, indent=1, sort_keys=True)
    have = sum(len(v) for v in meta.values())
    gpu = sum(w * h * 4 for v in meta.values() for (w, h) in v.values())
    print(f'{have}/{len(FAMILIES) * len(PARTS)} kit images ({gpu / 2**20:.1f} MB as RGBA textures if all were loaded at once; '
          'a fight loads only its families); missing parts use procedural placeholders')
    for fam in FAMILIES:
        got = len(meta.get(fam, {}))
        if got < 6:
            print(f'  {fam}: {got}/6')
    if skipped:
        print('ignored (expected fx_<family>_<part>.png):', ', '.join(skipped))


if __name__ == '__main__':
    main()
