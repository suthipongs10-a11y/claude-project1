"""Import painted aura / crisp FX pieces (optional upgrades of the code-drawn FX vocabulary).

The game draws a small vocabulary of shaped light pieces at boot (game/src/scenes/CrispTex.ts): rings,
shockwaves, rune circles, flame tongues, an aura flame ring, a light pillar, ray bursts, sparks, crescents,
motes, an orb core and a ground crack. Any of them can be replaced by a painted image:

    art/vfx_src/aura/<name>.png        name = one of NAMES below (e.g. auraring.png, sigil_a.png)
    art/vfx_src/aura/boss_<id>.png     optional per-boss rune circle under that boss's telegraph
                                       (id = boss id without B_, lower case: boss_briar_warden.png)

    python3 art/vfx_aura.py

writes game/public/assets/vfx/aura/<name>.webp plus aura.json ({name: [w, h]}). The game loads exactly
what aura.json lists, under the same texture key as the code version (x_<name>), and draws the code
version only for the names that are missing. Rebuild the game after importing (aura.json is bundled).

Rules (see art/prompts/FATEKNIGHT-Aura-FX-Prompts.md):
  * white / light grey light on PURE BLACK (or transparent) - no colour. The game tints every piece per
    family / boss and draws it with additive blend, so black disappears and grey levels become the tint
    ramp (dark grey = deep tint, mid grey = the tint, white = white-hot core).
  * hard, readable shapes with at most a thin glow; no soft fog.
  * keep the anchor the code version uses: tongue / auraring / pillar stand on the BOTTOM edge;
    everything else is centred. Rings / sigils are drawn seen from straight above (the game flattens them).
The image is converted to greyscale (luminance), its black floor crushed, cropped to content (keeping a
centred piece centred) and scaled so its longest side is at most 2x the design size (sharp at phone zoom).
"""
import glob
import json
import os
import re
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from vfx_import import process  # noqa: E402  (crush the black floor, crop to content)

SRC = os.path.join(HERE, 'vfx_src', 'aura')
OUT = os.path.join(HERE, '..', 'game', 'public', 'assets', 'vfx', 'aura')
# design size [w, h] of each code-drawn piece (CRISP in game/src/scenes/CrispTex.ts)
NAMES = {
    'ring': (128, 128), 'shock': (128, 128), 'sigil_a': (256, 256), 'sigil_b': (256, 256), 'sigil_c': (256, 256),
    'tongue': (32, 64), 'auraring': (192, 112), 'pillar': (48, 256), 'rays': (128, 128), 'spark': (64, 64),
    'crescent': (128, 64), 'mote': (16, 16), 'plus': (16, 16), 'orb': (32, 32), 'crack': (128, 64), 'soft': (32, 32),
}
# a boss's own rune circle: boss_<id>.png, id = the boss id without B_, lower case (B_BRIAR_WARDEN -> boss_briar_warden)
BOSS = re.compile(r'^boss_[a-z_]+$')
CENTRED = {'ring', 'shock', 'sigil_a', 'sigil_b', 'sigil_c', 'rays', 'spark', 'mote', 'plus', 'orb', 'crack', 'soft'}


def centre(im: Image.Image) -> Image.Image:
    """pad a cropped radial piece back to a square around its middle (rings / sigils rotate about it)"""
    s = max(im.size)
    out = Image.new('RGB', (s, s))
    out.paste(im, ((s - im.width) // 2, (s - im.height) // 2))
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    meta: dict = {}
    skipped = []
    for f in sorted(glob.glob(os.path.join(SRC, '*.png'))):
        name = os.path.splitext(os.path.basename(f))[0]
        boss = BOSS.match(name)
        if name not in NAMES and not boss:
            skipped.append(name)
            continue
        im = process(f).convert('L').convert('RGB')
        if name in CENTRED or boss:
            im = centre(im)
        lim = 2 * max(NAMES.get(name, (256, 256)))
        s = min(1.0, lim / max(im.size))
        if s < 1:
            im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        im.save(os.path.join(OUT, name + '.webp'), quality=88, method=6)
        meta[name] = list(im.size)
        print(f'aura {name}: {im.size}')
    with open(os.path.join(OUT, 'aura.json'), 'w') as fp:
        json.dump(meta, fp, indent=1, sort_keys=True)
    print(f'{len(meta)}/{len(NAMES)} painted pieces; the rest are drawn by code')
    if skipped:
        print('ignored (expected one of', ', '.join(NAMES), '):', ', '.join(skipped))


if __name__ == '__main__':
    main()
