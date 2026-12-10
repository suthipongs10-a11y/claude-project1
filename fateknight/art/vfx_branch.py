"""Import the painted skill-branch emblems.

The owner paints one emblem per branch look on pure black (640x640, drawn as light; directional ones point
right):

    art/vfx_src/branch/fx_branch_<key>.png      key: pierce | wound | ... (see BRANCH_KEYS)

    python3 art/vfx_branch.py

writes game/public/assets/vfx/branch/fx_branch_<key>.webp plus branch.json ({key: [w, h]}). The game maps
every skill-tree branch to one of these keys (game/src/scenes/branchFx.ts) and plays the emblem on top of
the family kit FX when a knight casts a branched skill; the skill page uses the same files as card icons.

Unlike the family kits (RGB, drawn with additive blend), an emblem is stored with alpha: the black floor is
crushed and cropped the same way (vfx_import.process), then the light is "un-multiplied" into colour +
alpha (alpha = brightest channel, colour = rgb / alpha). Over black it is pixel-identical to the painting;
over a lit arena or a UI card it stays readable instead of washing out (grey steel, chains, shields), and
the same file works as an <img> icon.
"""
import glob
import json
import os
import sys

from PIL import Image, ImageChops

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from vfx_import import process  # noqa: E402  (crop to content, crush the black floor, downscale)

SRC = os.path.join(HERE, 'vfx_src', 'branch')
OUT = os.path.join(HERE, '..', 'game', 'public', 'assets', 'vfx', 'branch')
BRANCH_KEYS = (
    'pierce', 'wound', 'spread', 'blood', 'exploit', 'execute', 'sunder', 'echo', 'shock',          # DPS
    'bulwark', 'reflect', 'riposte', 'regen', 'fortress', 'ward', 'undying',                        # Tank
    'mend', 'cleanse', 'haste', 'energy', 'valor', 'aegis',                                         # Support
    'bind', 'silence', 'gather', 'blind', 'stagger', 'curse', 'doom', 'fear',                       # Control
)
MAX = 192      # longest side: shown at <= ~120 screen px in battle (world x2) and as ~40-56 px card icons
GAMMA = 0.85   # alpha = max(rgb) ** GAMMA: a little more body behind faint glow (still exact over black)


def unmultiply(im: Image.Image) -> Image.Image:
    """RGB light on black -> RGBA (colour, coverage) that composites over black to the same pixels."""
    r, g, b = im.split()
    m = ImageChops.lighter(ImageChops.lighter(r, g), b)                         # brightest channel
    a = m.point(lambda v: round(255 * (v / 255) ** GAMMA))
    # colour = rgb / alpha (alpha 0 -> black, invisible anyway)
    px_a = a.load()
    src = im.load()
    w, h = im.size
    rgba = Image.new('RGBA', im.size)
    dst = rgba.load()
    for y in range(h):
        for x in range(w):
            al = px_a[x, y]
            if al == 0:
                dst[x, y] = (0, 0, 0, 0)
                continue
            cr, cg, cb = src[x, y]
            k = 255 / al
            dst[x, y] = (min(255, round(cr * k)), min(255, round(cg * k)), min(255, round(cb * k)), al)
    return rgba


def main():
    os.makedirs(OUT, exist_ok=True)
    meta: dict = {}
    skipped = []
    total = 0
    for f in sorted(glob.glob(os.path.join(SRC, '*.png'))):
        name = os.path.splitext(os.path.basename(f))[0]
        key = name[len('fx_branch_'):] if name.startswith('fx_branch_') else ''
        if key not in BRANCH_KEYS:
            skipped.append(name)
            continue
        im = process(f)
        s = min(1.0, MAX / max(im.size))
        if s < 1:
            im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        rgba = unmultiply(im)
        path = os.path.join(OUT, name + '.webp')
        rgba.save(path, quality=72, alpha_quality=60, method=6)
        total += os.path.getsize(path)
        meta[key] = list(rgba.size)
        print(f'branch {key}: {rgba.size} {os.path.getsize(path) // 1024} KB')
    with open(os.path.join(OUT, 'branch.json'), 'w') as fp:
        json.dump(meta, fp, indent=1, sort_keys=True)
    missing = [k for k in BRANCH_KEYS if k not in meta]
    print(f'{len(meta)}/{len(BRANCH_KEYS)} emblems, {total / 1024:.0f} KB')
    if missing:
        print('missing (the game falls back to the family kit look):', ', '.join(missing))
    if skipped:
        print('ignored (expected fx_branch_<key>.png):', ', '.join(skipped))


if __name__ == '__main__':
    main()
