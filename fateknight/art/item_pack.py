"""Pack the owner's blacksmith and item paintings for the web UI, and regenerate the art manifest.

Sources (PNG, any size: delivered as 384x384 items, 768x1152 smith poses, 768x768 anvil, 640x640 FX):
    art/item_src/item_<name>.png         -> public/ui-art/item_<name>.webp       128x128, alpha
    art/forge_src/forge_smith_<pose>.png -> public/ui-art/forge_smith_<pose>.webp 512x768, alpha (idle, raise, strike)
    art/forge_src/forge_anvil_stage.png  -> public/ui-art/forge_anvil_stage.webp  512x512, alpha
    art/forge_src/fx_forge_<name>.png    -> public/ui-art/fx_forge_<name>.webp    512x512, RGB on black (screen-blended)
    art/stone_src/stone_<family>.png     -> public/ui-art/stone_<family>.webp     128x128, alpha (family stones, packed
                                            like items; they replace art/stone_placeholder.py's stand-ins)
    art/stone_src/rstone_<rarity>.png    -> public/ui-art/rstone_<rarity>.webp    the same, for the rarity stones
    art/stone_src/res_<name>.png         -> public/ui-art/res_<name>.webp         the same, for resource icons (refine ores
                                                                                   and the blacksmith charm: prompts/Refine-Prompts.md)
    art/quest_src/<name>.png             -> public/ui-art/<name>.webp  the quest tab (game/src/ui/questUi.ts), alpha:
        qtype_<type>        mission-type medallions        120x120
        rank_<D..SS>        EMPTY rank frames (the UI draws the letter)   one shared crop, 152x160
        merc_<0..7>         mercenary insignia              one shared crop, 132x160
        quest_seal_<tier>   personal / city / empire seals  one shared crop, 146x192
        writ_<...>          sealed / open writs, found writ 256x256
        chest_weekly        weekly chest                    160x160
        arena_league_<id>   arena league badges (copper .. god)   one shared crop, 138x160
        tab_arena           the arena tab icon              128x128
      A set that shares a crop is cut from the union of its members' boxes, so every member keeps the same
      frame (the letter / emblem centre stays put and SS's wings do not shrink its hexagon).
    art/camp_src/<name>.png              -> public/ui-art/<name>.webp  the living camp (game/src/ui/camp.ts,
                                            prompts/Camp-Prompts.md):
        camp_bg_day|dusk|night  full-frame backgrounds          1280x320 RGB (resized, never cropped)
        camp_<prop>             props, trimmed and set on the bottom-centre of their box (the base / feet line):
                                dummy 64x96, target 64x96, runestone 48x72, anvil 48x36, tent 120x96, board 64x72
        camp_fire               4 flame frames side by side, cut on one shared box -> 192x60 (4 x 48x60)
    art/boss_src/boss_<x>.png            -> public/assets/boss/<x>.webp  battle-HUD boss portraits for sprite b_<x>
                                            (prompts/FATEKNIGHT-Boss-Portrait-Prompts.md): 1024x1024 opaque, facing left ->
                                            256x256 RGB, cut on a square round the face (BOSS_CROP: the painted busts
                                            put the head high and off-centre, and the HUD slot is only ~64 px), so the
                                            HUD plate, the fight banners and the climb screen all show the whole square.
                                            They sit beside the dex card art (same origin as the game, so the HUD can
                                            draw them into its canvas) and are listed in game/src/scenes/boss-art.json;
                                            a boss without one keeps its sprite crop.

Backgrounds: a transparent PNG keeps its alpha; an opaque one is keyed from the border inward over flat
magenta (#FF00FF, with a despill of the pink fringe). FX images keep their black background: the game
draws them with mix-blend-mode: screen, so black adds nothing (additive light).

Item icons are trimmed and centred in the square; smith poses are NOT trimmed (all three keep the same
frame so they swap in place: same scale, feet on the same line) and the anvil keeps its framing so the
anchors in game/src/ui/forgeArt.ts stay valid.

Finally game/src/ui/art-manifest.json is rewritten with every file in public/ui-art: the game reads it at
build time to know which paintings exist (an item without its own icon falls back to its kind picture,
the smith to the generated stand-in, without any 404 at runtime).

usage:
    python3 art/item_pack.py                  pack whatever is in item_src/ and forge_src/, then the manifest
    python3 art/item_pack.py --manifest       only the manifest
    python3 art/item_pack.py --quest          only the quest pictures, then the manifest
    python3 art/item_pack.py --camp           only the camp pictures (art/camp_src), then the manifest
    python3 art/item_pack.py --boss           only the boss portraits (art/boss_src) and their list
    python3 art/item_pack.py --debug out.png  also a sheet of the forge images on a 5% grid with the anchors
                                              game/src/ui/forgeArt.ts uses drawn on them (impact, raised, feet,
                                              anvil top face and floor, FX origins), to re-measure after a repaint
"""
from __future__ import annotations

import glob
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.join(HERE, '..', 'game')
OUT = os.path.join(GAME, 'public', 'ui-art')
MANIFEST = os.path.join(GAME, 'src', 'ui', 'art-manifest.json')
ITEM_SRC = os.path.join(HERE, 'item_src')
FORGE_SRC = os.path.join(HERE, 'forge_src')
STONE_SRC = os.path.join(HERE, 'stone_src')
QUEST_SRC = os.path.join(HERE, 'quest_src')
CAMP_SRC = os.path.join(HERE, 'camp_src')
BOSS_SRC = os.path.join(HERE, 'boss_src')
BOSS_OUT = os.path.join(GAME, 'public', 'assets', 'boss')
BOSS_LIST = os.path.join(GAME, 'src', 'scenes', 'boss-art.json')
BOSS_SIZE = 256
# face-centred square per portrait, as fractions of the painting: (centre x, centre y, side); measured on the
# delivered 1024 busts (head and horns / crown inside, eyes a little above the middle). Clamped to the picture.
BOSS_CROP: dict[str, tuple[float, float, float]] = {
    'thorn_knight': (0.50, 0.34, 0.62), 'briar_warden': (0.40, 0.34, 0.64), 'ironhide': (0.42, 0.52, 0.70),
    'grayfang': (0.40, 0.43, 0.66), 'gargoyle': (0.42, 0.38, 0.64), 'broodmother': (0.42, 0.30, 0.60),
    'lunar_fang': (0.35, 0.40, 0.66), 'umbral_fang': (0.34, 0.40, 0.66), 'contract_fiend': (0.62, 0.30, 0.62),
    'headless_knight': (0.40, 0.45, 0.80), 'medusa': (0.42, 0.30, 0.62), 'death_reaper': (0.42, 0.42, 0.66),
    'bone_king': (0.42, 0.32, 0.64), 'vampire_lord': (0.42, 0.30, 0.60), 'fallen_angel': (0.42, 0.28, 0.60),
    'phoenix': (0.40, 0.40, 0.70), 'black_dragon': (0.33, 0.42, 0.60),
}
# every boss portrait the prompts file asks for (prompts/FATEKNIGHT-Boss-Portrait-Prompts.md), so --boss can say
# which are still missing; the game itself only lists what arrived (boss-art.json)
BOSS_EXPECTED = [
    'boss_thorn_knight', 'boss_briar_warden', 'boss_ironhide', 'boss_grayfang', 'boss_gargoyle', 'boss_broodmother',
    'boss_lunar_fang', 'boss_umbral_fang', 'boss_contract_fiend',
    # legend bosses (floors 45-80)
    'boss_headless_knight', 'boss_medusa', 'boss_death_reaper', 'boss_bone_king', 'boss_vampire_lord',
    'boss_fallen_angel', 'boss_phoenix', 'boss_black_dragon',
]

sys.path.insert(0, HERE)
from ui_assets import flood, trim  # noqa: E402  (same keying helpers as the other UI art)


def key_magenta(im: Image.Image) -> Image.Image:
    """alpha from the image if it has any transparency, else flood the flat magenta in from the border"""
    im = im.convert('RGBA')
    a = np.asarray(im).astype(np.int32)
    if (a[..., 3] < 250).mean() > 0.01:
        return im
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mag = (r > 150) & (b > 150) & (g < 110) & (np.abs(r - b) < 90)
    h, w = mag.shape
    border = [(0, x) for x in range(w)] + [(h - 1, x) for x in range(w)] + [(y, 0) for y in range(h)] + [(y, w - 1) for y in range(h)]
    bg = flood(mag, border)
    alpha = np.where(bg, 0, 255).astype(np.uint8)
    al = Image.fromarray(alpha).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    near = np.asarray(Image.fromarray(alpha).filter(ImageFilter.MinFilter(7))) < 255
    spill = near & (np.minimum(r, b) > g + 30)
    m = np.minimum(np.minimum(r, b), g + 30)
    rgb = np.stack([np.where(spill, m, r), g, np.where(spill, m, b)], -1).astype(np.uint8)
    out = Image.fromarray(rgb).convert('RGBA')
    out.putalpha(al)
    return out


def premul_resize(im: Image.Image, size: tuple[int, int]) -> Image.Image:
    """Lanczos without dark fringes: resize premultiplied, then un-premultiply"""
    a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255
    pm = a.copy()
    pm[..., :3] *= pm[..., 3:4]
    chans = [Image.fromarray((pm[..., i] * 255).astype(np.uint8)).resize(size, Image.LANCZOS) for i in range(4)]
    out = np.stack([np.asarray(c).astype(np.float32) / 255 for c in chans], -1)
    al = np.maximum(out[..., 3:4], 1e-4)
    out[..., :3] = np.clip(out[..., :3] / al, 0, 1)
    return Image.fromarray((out * 255).astype(np.uint8), 'RGBA')


def save(im: Image.Image, name: str, q=84) -> int:
    os.makedirs(OUT, exist_ok=True)
    p = os.path.join(OUT, f'{name}.webp')
    im.save(p, quality=q, method=6, alpha_quality=90)
    return os.path.getsize(p)


def pack_item(path: str, name: str) -> int:
    cut = trim(key_magenta(Image.open(path)), 2)
    s = 128
    k = s / max(cut.width, cut.height)
    small = premul_resize(cut, (max(1, round(cut.width * k)), max(1, round(cut.height * k))))
    c = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    c.paste(small, ((s - small.width) // 2, (s - small.height) // 2), small)
    return save(c, name, 86)


def pack_forge(path: str, name: str) -> int:
    im = Image.open(path)
    if name.startswith('fx_'):
        return save(im.convert('RGB').resize((512, 512), Image.LANCZOS), name, 80)
    cut = key_magenta(im)
    if name.startswith('forge_smith_'):
        # keep the frame (poses swap in place); fit into 2:3 by padding, never cropping
        w, h = cut.size
        tw = max(w, round(h * 2 / 3))
        th = round(tw * 3 / 2)
        c = Image.new('RGBA', (tw, th), (0, 0, 0, 0))
        c.paste(cut, ((tw - w) // 2, th - h), cut)
        return save(premul_resize(c, (512, 768)), name, 82)
    # anvil stage: square, framing kept
    w, h = cut.size
    s = max(w, h)
    c = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    c.paste(cut, ((s - w) // 2, (s - h) // 2), cut)
    return save(premul_resize(c, (512, 512)), name, 84)


# quest pictures: prefix -> (shared crop?, output height, aspect w/h or None for square, quality)
QUEST_SETS = {
    'qtype_': (True, 120, None, 80),
    'rank_': (True, 160, 0.95, 86),
    'merc_': (True, 160, 0.825, 80),
    'quest_seal_': (True, 192, 0.76, 80),
    'writ_': (False, 256, None, 78),
    'chest_': (False, 160, None, 80),
    # the arena tab (game/src/ui/arenaUi.ts, prompts/Arena-Prompts.md): seven league badges on one shared crop,
    # and the arena's own tab icon (the same 128x128 as the other tab_* icons)
    'arena_league_': (True, 160, 0.86, 84),
    'tab_arena': (False, 128, None, 82),
}


def pack_quest() -> tuple[int, int]:
    """the quest tab's pictures (see the module doc); returns (count, bytes)"""
    groups: dict[str, list[tuple[str, Image.Image]]] = {}
    for f in sorted(glob.glob(os.path.join(QUEST_SRC, '*.png'))):
        name = os.path.splitext(os.path.basename(f))[0]
        pre = next((p for p in QUEST_SETS if name.startswith(p)), None)
        if not pre:
            print('skip (not a quest picture):', f)
            continue
        groups.setdefault(pre, []).append((name, key_magenta(Image.open(f))))
    n = total = 0
    for pre, ims in groups.items():
        shared, H, aspect, q = QUEST_SETS[pre]
        boxes = [im.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox() for _, im in ims]
        union = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
        W = H if aspect is None else round(H * aspect)
        for (name, im), box in zip(ims, boxes):
            x0, y0, x1, y1 = union if shared else box
            pad = 3
            cut = im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))
            k = min(W / cut.width, H / cut.height)
            small = premul_resize(cut, (max(1, round(cut.width * k)), max(1, round(cut.height * k))))
            c = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            c.paste(small, ((W - small.width) // 2, (H - small.height) // 2), small)
            total += save(c, name, q)
            n += 1
    return n, total


# pictures for the result card, the guide, chat and the leaderboard: art/hub_src/<name>.png -> ui-art/<name>.webp
HUB_SRC = os.path.join(HERE, 'hub_src')
HUB_BOX = {'result_mvp': (128, 128), 'result_first_clear': (128, 128), 'result_banner_victory': (768, 256),
           'result_banner_defeat': (768, 256), 'guide_npc': (384, 384), 'icon_guide': (96, 96), 'icon_chat': (96, 96),
           'board_podium': (1024, 512), 'board_trophy_1': (128, 128), 'board_trophy_2': (128, 128), 'board_trophy_3': (128, 128)}
# full-frame pictures keep their composition (the podium's steps are placed by percentage); the rest are cut to the art
HUB_FULL = {'result_banner_victory', 'result_banner_defeat', 'board_podium'}


def pack_hub() -> tuple[int, int]:
    n = total = 0
    for f in sorted(glob.glob(os.path.join(HUB_SRC, '*.png'))):
        name = os.path.splitext(os.path.basename(f))[0]
        if name not in HUB_BOX:
            print('skip (not a hub picture):', f)
            continue
        W, H = HUB_BOX[name]
        im = key_magenta(Image.open(f))
        if name in HUB_FULL:
            c = premul_resize(im, (W, H))
        else:
            box = im.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox()
            cut = im.crop(box)
            k = min((W - 4) / cut.width, (H - 4) / cut.height)
            small = premul_resize(cut, (max(1, round(cut.width * k)), max(1, round(cut.height * k))))
            c = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            c.paste(small, ((W - small.width) // 2, (H - small.height) // 2), small)
        total += save(c, name, 86)
        n += 1
    return n, total


# the living camp's props: box (w, h) in packed pixels = 2x the camp's 640x160 world
CAMP_PROPS = {'camp_dummy': (64, 96), 'camp_target': (64, 96), 'camp_runestone': (48, 72), 'camp_anvil': (48, 36),
              'camp_tent': (120, 96), 'camp_board': (64, 72)}


def fit_bottom(cut: Image.Image, W: int, H: int) -> Image.Image:
    k = min(W / cut.width, H / cut.height)
    small = premul_resize(cut, (max(1, round(cut.width * k)), max(1, round(cut.height * k))))
    c = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    c.paste(small, ((W - small.width) // 2, H - small.height), small)
    return c


def pack_camp() -> tuple[int, int]:
    """the living camp's backgrounds and props (see the module doc); returns (count, bytes)"""
    n = total = 0
    for f in sorted(glob.glob(os.path.join(CAMP_SRC, '*.png'))):
        name = os.path.splitext(os.path.basename(f))[0]
        im = Image.open(f)
        if name in ('camp_bg_day', 'camp_bg_dusk', 'camp_bg_night'):
            total += save(im.convert('RGB').resize((1280, 320), Image.LANCZOS), name, 82)
        elif name in CAMP_PROPS:
            total += save(fit_bottom(trim(key_magenta(im), 1), *CAMP_PROPS[name]), name, 86)
        elif name == 'camp_fire':
            cut = key_magenta(im)
            fw = cut.width // 4
            frames = [cut.crop((i * fw, 0, (i + 1) * fw, cut.height)) for i in range(4)]
            boxes = [fr.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox() or (0, 0, fw, cut.height) for fr in frames]
            u = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
            strip = Image.new('RGBA', (192, 60), (0, 0, 0, 0))
            for i, fr in enumerate(frames):
                part = fit_bottom(fr.crop(u), 48, 60)
                strip.paste(part, (i * 48, 0), part)
            total += save(strip, name, 86)
        else:
            print('skip (not a camp picture):', f)
            continue
        n += 1
    return n, total


def pack_boss() -> tuple[int, int]:
    """battle-HUD boss portraits (see the module doc), then their list; returns (count, bytes)"""
    n = total = 0
    os.makedirs(BOSS_OUT, exist_ok=True)
    for f in sorted(glob.glob(os.path.join(BOSS_SRC, '*.png'))):
        name = os.path.splitext(os.path.basename(f))[0]
        if not name.startswith('boss_'):
            print('skip (not boss_*):', f)
            continue
        im = Image.open(f).convert('RGB')
        full = min(im.width, im.height)  # a square is expected; anything else is cut round its centre
        cx, cy, k = BOSS_CROP.get(name[5:], (0.5, 0.5, 1.0))
        side = round(full * k)
        x0 = min(max(0, round(im.width * cx - side / 2)), im.width - side)
        y0 = min(max(0, round(im.height * cy - side / 2)), im.height - side)
        im = im.crop((x0, y0, x0 + side, y0 + side))
        p = os.path.join(BOSS_OUT, f'{name[5:]}.webp')
        im.resize((BOSS_SIZE, BOSS_SIZE), Image.LANCZOS).save(p, quality=84, method=6)
        total += os.path.getsize(p)
        n += 1
    files = sorted(os.path.splitext(f)[0] for f in os.listdir(BOSS_OUT) if f.endswith('.webp'))
    with open(BOSS_LIST, 'w', encoding='utf-8') as f:
        json.dump({'_': 'generated by art/item_pack.py --boss: every portrait in public/assets/boss (sprite b_<name>)',
                   'files': files}, f, ensure_ascii=False, indent=0)
        f.write('\n')
    return n, total


def write_manifest() -> list[str]:
    files = sorted(os.path.splitext(f)[0] for f in os.listdir(OUT) if f.endswith('.webp'))
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump({'_': 'generated by art/item_pack.py: every file in public/ui-art (build-time fallbacks, no runtime probing)',
                   'files': files}, f, ensure_ascii=False, indent=0)
        f.write('\n')
    return files


def read_anchors() -> dict[str, tuple[float, float]]:
    """the anchors as game/src/ui/forgeArt.ts has them (so the sheet shows what the game uses)"""
    import re
    src = open(os.path.join(GAME, 'src', 'ui', 'forgeArt.ts'), encoding='utf-8').read()
    num = r'([0-9.]+)'
    out: dict[str, tuple[float, float]] = {}
    for key in ('impact', 'raised', 'strikeAt', 'plusAt'):
        m = re.search(key + r': \{ x: ' + num + r', y: ' + num, src)
        if m:
            out[key] = (float(m.group(1)), float(m.group(2)))
    m = re.search(r'feet: ' + num, src)
    if m:
        out['feet'] = (0, float(m.group(1)))
    m = re.search(r'face: \{ x: ' + num + r', y: ' + num + r', w: ' + num + r', d: ' + num + r' \}, base: ' + num, src)
    if m:
        x, y, w, d, base = map(float, m.groups())
        out['face'] = (x, y)
        out['face_wd'] = (w, d)
        out['base'] = (0, base)
    return out


def debug_sheet(path: str):
    """every forge image on a 5% grid with the anchors from forgeArt.ts drawn in green"""
    names = [n for n in ('forge_smith_idle', 'forge_smith_raise', 'forge_smith_strike', 'forge_anvil_stage',
                         'fx_forge_strike', 'fx_forge_plus') if os.path.exists(os.path.join(OUT, f'{n}.webp'))]
    A = read_anchors()
    marks = {'forge_smith_raise': ['raised'], 'forge_smith_strike': ['impact'], 'forge_anvil_stage': ['face'],
             'fx_forge_strike': ['strikeAt'], 'fx_forge_plus': ['plusAt']}
    tiles = []
    for n in names:
        im = Image.open(os.path.join(OUT, f'{n}.webp')).convert('RGBA')
        k = 576 / im.height
        im = im.resize((round(im.width * k), 576), Image.LANCZOS)
        bg = Image.new('RGBA', im.size, (48, 52, 72, 255))
        bg.alpha_composite(im)
        d = ImageDraw.Draw(bg)
        W, H = bg.size
        for i in range(1, 20):
            col = (255, 80, 80, 150) if i % 2 == 0 else (255, 80, 80, 60)
            d.line([(0, i * H / 20), (W, i * H / 20)], fill=col)
            d.line([(i * W / 20, 0), (i * W / 20, H)], fill=col)
        green = (60, 255, 90, 255)
        for key in marks.get(n, []):
            if key in A:
                x, y = A[key][0] * W, A[key][1] * H
                d.ellipse([x - 7, y - 7, x + 7, y + 7], outline=green, width=3)
                d.text((x + 9, y - 6), key, fill=green)
        if n.startswith('forge_smith') and 'feet' in A:
            d.line([(0, A['feet'][1] * H), (W, A['feet'][1] * H)], fill=green, width=2)
        if n == 'forge_anvil_stage' and 'face_wd' in A:
            (x, y), (w, dd) = A['face'], A['face_wd']
            d.rectangle([(x - w / 2) * W, (y - w * dd / 2) * H, (x + w / 2) * W, (y + w * dd / 2) * H], outline=green, width=2)
            d.line([(0, A['base'][1] * H), (W, A['base'][1] * H)], fill=green, width=2)
        d.text((4, 4), n, fill=(255, 255, 255, 255))
        tiles.append(bg)
    if not tiles:
        return
    sheet = Image.new('RGBA', (sum(t.width for t in tiles) + 8 * len(tiles), 576), (0, 0, 0, 255))
    x = 0
    for t in tiles:
        sheet.paste(t, (x, 0))
        x += t.width + 8
    sheet.save(path)
    print('debug sheet (red lines every 5%, anchors from forgeArt.ts in green):', path)


def main(argv: list[str]):
    total = n = 0
    if '--quest' in argv:
        n, total = pack_quest()
        print(f'quest pictures: {n}, {total / 1024:.1f} KB')
    elif '--camp' in argv:
        n, total = pack_camp()
        print(f'camp pictures: {n}, {total / 1024:.1f} KB')
    elif '--boss' in argv:
        n, total = pack_boss()
        print(f'boss portraits: {n}, {total / 1024:.1f} KB')
        have = {os.path.splitext(f)[0] for f in os.listdir(BOSS_OUT) if f.endswith('.webp')}
        missing = [b for b in BOSS_EXPECTED if b[5:] not in have]
        if missing:
            print('still to paint (the HUD keeps the sprite crop):', ', '.join(f'{b}.png' for b in missing))
    elif '--manifest' not in argv:
        for f in sorted(glob.glob(os.path.join(ITEM_SRC, '*.png'))):
            name = os.path.splitext(os.path.basename(f))[0]
            if not name.startswith('item_'):
                print('skip (not item_*):', f)
                continue
            total += pack_item(f, name)
            n += 1
        for f in sorted(glob.glob(os.path.join(FORGE_SRC, '*.png'))):
            name = os.path.splitext(os.path.basename(f))[0]
            if not (name.startswith('forge_') or name.startswith('fx_forge_')):
                print('skip (not forge_* / fx_forge_*):', f)
                continue
            total += pack_forge(f, name)
            n += 1
        for f in sorted(glob.glob(os.path.join(STONE_SRC, '*.png'))):
            name = os.path.splitext(os.path.basename(f))[0]
            if not (name.startswith('stone_') or name.startswith('rstone_') or name.startswith('res_')):
                print('skip (not stone_* / rstone_* / res_*):', f)
                continue
            total += pack_item(f, name)
            n += 1
        qn, qb = pack_quest()
        n += qn
        total += qb
        print(f'quest pictures: {qn}, {qb / 1024:.1f} KB')
        hn, hb = pack_hub()
        n += hn
        total += hb
        print(f'hub pictures: {hn}, {hb / 1024:.1f} KB')
        cn, cb = pack_camp()
        n += cn
        total += cb
        print(f'camp pictures: {cn}, {cb / 1024:.1f} KB')
        bn, bb = pack_boss()
        n += bn
        total += bb
        print(f'boss portraits: {bn}, {bb / 1024:.1f} KB')
        print(f'packed {n} images, {total / 1024:.0f} KB')
    files = write_manifest()
    print(f'manifest: {len(files)} files -> {os.path.relpath(MANIFEST)}')
    if '--debug' in argv:
        debug_sheet(argv[argv.index('--debug') + 1])


if __name__ == '__main__':
    main(sys.argv[1:])
