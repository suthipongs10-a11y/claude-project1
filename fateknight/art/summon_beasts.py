"""Summoned creatures (ตระกูลอัญเชิญ, docs/SUMMON_BEASTS_TH.md): the owner's painted art -> game sprite sheets.

art/summon_src/sm_<id>_idle|atk|front|back.png   minions and great beasts (side idle / attack, 3/4 front / back)
art/summon_src/sl_<id>_a|b.png                   legends (a = appearing, b = the big move)

Processing (tested by the owner against the knight sprites): crop to the alpha box, downscale with a BOX filter to
the creature's in-game height, alpha cut at 50% (no soft edges), quantise to ~32 colours shared by every view of one
creature (48 for legends), then a 1 px dark outline (8-connected, the knights' own outline colour). Nothing is blurred.

Output (game/public/assets):
  sprites/cr_<id>.webp     side sheet, one column: row 0 idle, row 1 attack (square cell, feet on the pivot)
  sprites/cr_<id>_f.webp   3/4 front (one frame)      sprites/cr_<id>_b.webp   3/4 back (one frame)
  sprites/cl_<id>.webp     legend sheet: row 0 = a (appearing), row 1 = b (the big move)
  creatures.json           manifest in the sprites.json format (file, cell, pivot, anims, faces) + `h` (body
                           height in sheet px) and `tier`; scenes merge it into the sprite manifest

The small phoenix and the shadow self are the owner's paintings (sl_phoenix_small_a/b, sl_shadow_self_a/b; the
shadow knight is drawn ~1.15x the caster's body by scenes/Creatures.ts, which also keeps the older look of a dark copy
of the caster behind SHADE_LOOK). phoenix_standin() below is only used if the phoenix paintings are ever missing.

usage: python3 art/summon_beasts.py [--preview]     (preview sheets go to art/preview/creatures_*.png)
"""
from __future__ import annotations

import json
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from pixel import OUTLINE, dilate4, dilate8  # noqa: E402

SRC = os.path.join(HERE, 'summon_src')
OUT = os.path.join(HERE, '..', 'game', 'public', 'assets')
PREV = os.path.join(HERE, 'preview')

# in-game body height of the side idle pose (sheet px = lane world px; a knight's body is ~62 px in its 96 px cell)
# tier A minions 0.7-1x a knight, tier B great beasts 1.2-1.5x
CREATURES: dict[str, tuple[str, int]] = {
    'wolf_dark': ('A', 44), 'wolf_frost': ('A', 40), 'storm_hawk': ('A', 42), 'bone_archer': ('A', 56),
    'fire_imp': ('A', 40), 'clockwork_doll': ('A', 46), 'ghost_pirate': ('A', 58), 'spirit_legionary': ('A', 60),
    'stone_bear': ('B', 64), 'lava_golem': ('B', 88), 'headless_rider': ('B', 86), 'bog_witch': ('B', 76),
    'ancient_warrior': ('B', 94), 'hydra_small': ('B', 78), 'ghost_captain': ('B', 86),
}
# legends: the longest side of the `a` image in lane world px (they span much of the 640 x 360 field)
LEGENDS: dict[str, int] = {
    'ice_dragon': 330, 'hellfire_lord': 176, 'fate_meteor': 150, 'cave_titan': 184, 'bone_king': 172,
    'moon_goddess': 170, 'kraken': 176, 'phoenix_small': 120, 'shadow_self': 78,
}
# a little light at the rim for creatures that sink into dark floors (the owner's note on the dark wolf)
RIM = {'wolf_dark': '#9a6cff', 'ghost_captain': '#7ff0e0'}
COLOURS, LEGEND_COLOURS = 32, 48
ANIM_NAMES = ['idle', 'walk', 'attack', 'hit', 'guard', 'death', 'attack2', 'skill', 'cast', 'ult', 'victory']
ATTACK_ROW = {'attack', 'attack2', 'skill', 'cast', 'ult'}


def hexrgb(h: str) -> np.ndarray:
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32)


def load_cut(path: str) -> tuple[Image.Image, tuple[int, int, int, int]]:
    im = Image.open(path).convert('RGBA')
    box = im.split()[-1].point(lambda a: 255 if a > 96 else 0).getbbox() or (0, 0, *im.size)
    return im, box


def shrink(im: Image.Image, box, f: float) -> Image.Image:
    """crop to `box` (2 px margin), BOX-downscale by f, cut alpha at 50% (Pillow premultiplies RGBA when resizing)"""
    x0, y0, x1, y1 = box
    m = 2 / f
    c = im.crop((int(max(0, x0 - m)), int(max(0, y0 - m)), int(min(im.width, x1 + m)), int(min(im.height, y1 + m))))
    w, h = max(1, round(c.width * f)), max(1, round(c.height * f))
    s = c.resize((w, h), Image.BOX)
    a = np.array(s)
    a[..., 3] = np.where(a[..., 3] >= 128, 255, 0)
    a[a[..., 3] == 0] = 0
    return Image.fromarray(a, 'RGBA')


def palette_for(ims: list[Image.Image], n: int) -> Image.Image:
    """one palette for every view of a creature (idle / attack / front / back stay the same colours)"""
    px = np.concatenate([np.array(im)[np.array(im)[..., 3] > 0][:, :3] for im in ims])
    strip = Image.fromarray(px.reshape(1, -1, 3).astype(np.uint8), 'RGB')
    return strip.quantize(colors=n, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)


def finish(im: Image.Image, pal: Image.Image, rim: str | None = None) -> Image.Image:
    """quantise to the shared palette, rim light (optional), 1 px dark outline; adds a 1 px border for the outline"""
    a = np.array(im)
    alpha = a[..., 3] > 0
    q = np.array(im.convert('RGB').quantize(palette=pal, dither=Image.Dither.NONE).convert('RGB'))
    rgb = np.where(alpha[..., None], q, 0).astype(np.uint8)
    H, W = alpha.shape
    rgb2 = np.zeros((H + 2, W + 2, 3), np.uint8)
    al2 = np.zeros((H + 2, W + 2), bool)
    rgb2[1:-1, 1:-1] = rgb
    al2[1:-1, 1:-1] = alpha
    if rim:
        # the silhouette's own edge pixels (4-neighbour) toward the rim colour, upper / right side stronger
        edge = al2 & ~(~dilate4(~al2))
        inner = al2 & dilate4(~al2)
        rc = hexrgb(rim)
        col = rgb2[inner].astype(np.float32)
        rgb2[inner] = (col * 0.45 + rc * 0.55).astype(np.uint8)
        del edge
    edge = dilate8(al2) & ~al2
    rgb2[edge] = OUTLINE
    al2 |= edge
    return Image.fromarray(np.dstack([rgb2, al2.astype(np.uint8) * 255]), 'RGBA')


def place(frames: list[tuple[Image.Image, int, int]], pad_up: int = 4, pad_side: int = 3, foot: int = 5):
    """frames = (image, pivot x, pivot y = feet row) -> one square cell they all fit with the pivot shared"""
    left = max(px for _, px, _ in frames) + pad_side
    right = max(im.width - px for im, px, _ in frames) + pad_side
    up = max(py for _, _, py in frames) + pad_up
    down = max(im.height - py for im, _, py in frames) + foot
    cell = max(left + right, up + down)
    cell += (-cell) % 4
    px, py = left + (cell - left - right) // 2, cell - down
    out = []
    for im, fx, fy in frames:
        c = Image.new('RGBA', (cell, cell))
        c.alpha_composite(im, (px - fx, py - fy))
        out.append(c)
    return out, cell, [px, py]


def stack(cells: list[Image.Image]) -> Image.Image:
    cell = cells[0].width
    sh = Image.new('RGBA', (cell, cell * len(cells)))
    for i, c in enumerate(cells):
        sh.alpha_composite(c, (0, i * cell))
    return sh


def save_webp(im: Image.Image, name: str) -> int:
    path = os.path.join(OUT, 'sprites', name + '.webp')
    im.save(path, lossless=True, quality=100, method=6)
    return os.path.getsize(path)


def anims(rows: dict[str, int]) -> dict:
    return {k: {'row': rows.get(k, 0), 'frames': 1, 'fps': 8} for k in ANIM_NAMES}


def build_creature(cid: str, tier: str, height: int):
    views = {}
    for v in ('idle', 'atk', 'front', 'back'):
        views[v] = load_cut(os.path.join(SRC, f'sm_{cid}_{v}.png'))
    im0, b0 = views['idle']
    f = height / (b0[3] - b0[1])
    small = {v: shrink(im, box, f) for v, (im, box) in views.items()}
    pal = palette_for(list(small.values()), COLOURS)
    done = {v: finish(im, pal, RIM.get(cid)) for v, im in small.items()}
    # side: idle pivot at its box centre, the attack keeps the same distance from its rear (left) edge, so a lunge
    # reaches forward from where the body stood; both stand on their own lowest row
    idle, atk = done['idle'], done['atk']
    ipx = idle.width // 2
    cells, cell, pivot = place([(idle, ipx, idle.height - 1), (atk, ipx, atk.height - 1)])
    sheet = stack(cells)
    size = save_webp(sheet, f'cr_{cid}')
    entry = {'file': f'sprites/cr_{cid}.webp', 'cell': cell, 'pivot': pivot, 'anims': anims({k: 1 for k in ATTACK_ROW}),
             'tier': tier, 'h': height + 2, 'faces': {}}
    prev = [sheet]
    for fk, v, yaw in (('f', 'front', 36.0), ('b', 'back', 144.0)):
        im = done[v]
        fc, fcell, fpv = place([(im, im.width // 2, im.height - 1)])
        size += save_webp(fc[0], f'cr_{cid}_{fk}')
        entry['faces'][fk] = {'file': f'sprites/cr_{cid}_{fk}.webp', 'cell': fcell, 'pivot': fpv, 'yaw': yaw, 'tilt': 0.36,
                              'anims': anims({})}
        prev.append(fc[0])
    return entry, prev, size


def phoenix_standin() -> list[Image.Image]:
    """the small phoenix until its painted art arrives: the tower's phoenix rig in a young-phoenix palette (gold
    plumage shading to scarlet), drawn at legend size; a = gliding in (idle), b = wings raised in the rebirth blaze"""
    import beast_boss as bb
    from pixel import GLOW
    pal = dict(bb.PHOENIX, body=['#8a2a0c', '#d8581c', '#ffa83a', '#ffe08a'], dark=['#5a1208', '#a8241a', '#e04a24', '#ff8a3a'],
               pale=['#c8781e', '#ffc048', '#ffe89a', '#fffbe0'], eye=GLOW['storm'][2], flame=GLOW['orange'][2])
    frames, cell = bb.build('phoenix', pal, 1.8, 208, 110, 196, boss=True)
    pick = []
    for name, i in (('idle', 0), ('skill', 3)):
        fr = frames.get(name) or frames['idle']
        pick.append(fr[min(i, len(fr) - 1)])
    return pick


def build_legend(lid: str, longest: int):
    pa, pb = os.path.join(SRC, f'sl_{lid}_a.png'), os.path.join(SRC, f'sl_{lid}_b.png')
    if os.path.exists(pa) and os.path.exists(pb):
        (ia, ba), (ib, bbx) = load_cut(pa), load_cut(pb)
        f = longest / max(ba[2] - ba[0], ba[3] - ba[1])
        sa, sb = shrink(ia, ba, f), shrink(ib, bbx, f)
        pal = palette_for([sa, sb], LEGEND_COLOURS)
        da, db = finish(sa, pal), finish(sb, pal)
        stand = False
    else:
        if lid != 'phoenix_small':
            raise SystemExit(f'missing legend art sl_{lid}_a/b.png')
        da, db = [im.crop(im.getbbox()) for im in phoenix_standin()]
        stand = True
    # both frames centred, standing on their lowest row (a flying legend is placed in the air by the scene)
    cells, cell, pivot = place([(da, da.width // 2, da.height - 1), (db, db.width // 2, db.height - 1)])
    sheet = stack(cells)
    size = save_webp(sheet, f'cl_{lid}')
    entry = {'file': f'sprites/cl_{lid}.webp', 'cell': cell, 'pivot': pivot,
             'anims': {'a': {'row': 0, 'frames': 1, 'fps': 8}, 'b': {'row': 1, 'frames': 1, 'fps': 8}},
             'tier': 'C', 'h': max(da.height, db.height), 'w': max(da.width, db.width), **({'standin': True} if stand else {})}
    return entry, [sheet], size


def main():
    os.makedirs(os.path.join(OUT, 'sprites'), exist_ok=True)
    man: dict = {}
    prevs: list[tuple[str, list[Image.Image]]] = []
    total = 0
    gpu = 0
    for cid, (tier, h) in CREATURES.items():
        e, p, n = build_creature(cid, tier, h)
        man[f'cr_{cid}'] = e
        prevs.append((cid, p))
        total += n
        gpu += e['cell'] ** 2 * 2 * 4 + sum(fc['cell'] ** 2 * 4 for fc in e['faces'].values())
        print(f'cr_{cid}: cell {e["cell"]} pivot {e["pivot"]} faces {[fc["cell"] for fc in e["faces"].values()]}')
    for lid, L in LEGENDS.items():
        e, p, n = build_legend(lid, L)
        man[f'cl_{lid}'] = e
        prevs.append((lid, p))
        total += n
        gpu += e['cell'] ** 2 * 2 * 4
        print(f'cl_{lid}: cell {e["cell"]} ({e["w"]}x{e["h"]}){" (stand-in)" if e.get("standin") else ""}')
    with open(os.path.join(OUT, 'creatures.json'), 'w') as fh:
        json.dump(man, fh, indent=1)
    print(f'{len(man)} sheets, {total / 1024:.0f} KB on disk, {gpu / 1048576:.2f} MB as RGBA textures if all were loaded at once')
    if '--preview' in sys.argv:
        os.makedirs(PREV, exist_ok=True)
        for name, ims in prevs:
            W = sum(i.width for i in ims) + 4 * len(ims)
            H = max(i.height for i in ims)
            bg = Image.new('RGBA', (W, H), (60, 56, 72, 255))
            x = 0
            for i in ims:
                bg.alpha_composite(i, (x, 0))
                x += i.width + 4
            bg.resize((W * 2, H * 2), Image.NEAREST).save(os.path.join(PREV, f'creatures_{name}.png'))


if __name__ == '__main__':
    main()
