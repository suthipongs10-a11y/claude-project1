"""Import the painted family FX kits.

The owner paints one image per (family, part) on pure black (drawn with additive blend in-game):

    art/vfx_src/kits/fx_<family>_<part>.png
        family: dragon | martial | guardian | ranged | holy | dark | arcane | elemental | assassin | beast |
                spirit | summoner | mounted | eastern | mechanical | cosmic | strategic | mythical
        part:   strike | burst | guard | bless | bind | ult

    python3 art/vfx_kit.py

writes game/public/assets/vfx/kits/fx_<family>_<part>.webp plus kits.json ({family: {part: [w, h]}}).
The game loads exactly what kits.json lists; any missing (family, part) falls back to a procedural
placeholder tinted to the family palette (game/src/scenes/FxKit.ts), so kits can arrive one image
at a time. Rebuild the game after importing (kits.json is bundled).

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

SRC = os.path.join(HERE, 'vfx_src', 'kits')
OUT = os.path.join(HERE, '..', 'game', 'public', 'assets', 'vfx', 'kits')
FAMILIES = ('dragon', 'martial', 'guardian', 'ranged', 'holy', 'dark', 'arcane', 'elemental', 'assassin', 'beast',
            'spirit', 'summoner', 'mounted', 'eastern', 'mechanical', 'cosmic', 'strategic', 'mythical')
# a family added after the first seven switches to its own kit in-game only once all six of its parts
# are imported (until then it borrows a painted kit: KIT_BORROW in game/src/scenes/FxKit.ts)
PARTS = ('strike', 'burst', 'guard', 'bless', 'bind', 'ult')
MAX = {'ult': 512}   # longest side; everything else 384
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
        im.save(os.path.join(OUT, name + '.webp'), quality=86, method=6)
        meta.setdefault(fam, {})[part] = list(im.size)
        print(f'kit {fam}/{part}: {im.size}')
    with open(os.path.join(OUT, 'kits.json'), 'w') as fp:
        json.dump(meta, fp, indent=1, sort_keys=True)
    have = sum(len(v) for v in meta.values())
    print(f'{have}/{len(FAMILIES) * len(PARTS)} kit images; the rest use procedural placeholders or a borrowed kit')
    for fam in FAMILIES[7:]:
        got = len(meta.get(fam, {}))
        if got:
            print(f'  {fam}: {got}/6' + ('  (own kit active)' if got == 6 else '  (still borrowing until all 6 exist)'))
    if skipped:
        print('ignored (expected fx_<family>_<part>.png):', ', '.join(skipped))


if __name__ == '__main__':
    main()
