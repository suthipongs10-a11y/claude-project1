"""Pack the iso arena paintings (art/iso_src, prompts: art/prompts/FATEKNIGHT-Iso-Arena-Prompts.md).

    python3 art/iso_backdrops.py            pack everything in art/iso_src that it knows, then the manifests

1. Backdrops (2560x1440 opaque, group A) -> game/public/assets/iso/<name>.webp, 1920x1080 RGB q82, listed in
   game/public/assets/iso/iso.json {"backdrops": {name: [w, h]}}. The iso scene (scenes/isoArt.ts) loads only the one
   the fight stands on and paints the code version for the names that are missing.
       iso_trial_hall  iso_colosseum_night  iso_colosseum_royal  iso_colosseum_final  iso_escort_road  iso_city_square
   Geometry: the whole 16:9 frame is the battle canvas; the floor diamond the units stand on has its corners at
   (640, 172) top, (1164, 434) right, (640, 696) bottom and (116, 434) left of a 1280x720 frame (centre 50% x 60%).
   The painted floor ellipse must contain it (it does on all six as delivered); the game draws the kerb, rings and
   team arcs over the painting by code.
2. Props (transparent, group B) -> game/public/assets/iso/<name>.webp, trimmed (alpha or flat magenta keyed like
   art/item_pack.py), set on the bottom-centre of their box (the foot line), listed in iso.json "props" {name: [w, h]}:
       iso_prop_wagon 256x256 (the escort's cart)   iso_prop_gate 256x256 (the convoy's exit)
       iso_prop_brazier 96x192   iso_prop_banner_gold / _crimson 96x192   iso_prop_royal_box 384x256
3. DOM pictures (groups C, D) -> game/public/ui-art/<name>.webp, then game/src/ui/art-manifest.json (item_pack.py):
       tourney_banner_champion 256x512   tourney_herald_scroll 1024x256   tourney_trophy 192x192
       tourney_title_crest 64x64   tourney_bracket_bg 1600x900 RGB   tourney_king 320x320 RGB
       arena_mode_lane / _field / _tourney / _brawl 128x128   arena_wager 96x96
   Trimmed and centred in their box like the item icons (the banner, the scroll and the opaque ones keep their frame).
Rebuild the game after packing (iso.json and art-manifest.json are bundled).
"""
import glob
import json
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from item_pack import key_magenta, premul_resize, write_manifest, OUT as UI_OUT  # noqa: E402
from ui_assets import trim  # noqa: E402

SRC = os.path.join(HERE, 'iso_src')
OUT = os.path.join(HERE, '..', 'game', 'public', 'assets', 'iso')
BACKDROPS = ['iso_trial_hall', 'iso_colosseum_night', 'iso_colosseum_royal', 'iso_colosseum_final', 'iso_escort_road', 'iso_city_square']
BACK_SIZE = (1920, 1080)
# props: box (w, h); the painting is fitted inside and set on the box's bottom-centre
PROPS = {'iso_prop_wagon': (256, 256), 'iso_prop_gate': (256, 256), 'iso_prop_brazier': (96, 192),
         'iso_prop_banner_gold': (96, 192), 'iso_prop_banner_crimson': (96, 192), 'iso_prop_royal_box': (384, 256)}
# DOM pictures: box, 'fit' (trim + centre, alpha) / 'frame' (keep the frame, alpha) / 'rgb' (opaque, resized)
UI = {'tourney_banner_champion': ((256, 512), 'frame'), 'tourney_herald_scroll': ((1024, 256), 'frame'),
      'tourney_trophy': ((192, 192), 'fit'), 'tourney_title_crest': ((64, 64), 'fit'),
      'tourney_bracket_bg': ((1600, 900), 'rgb'), 'tourney_king': ((320, 320), 'rgb'),
      'arena_mode_lane': ((128, 128), 'fit'), 'arena_mode_field': ((128, 128), 'fit'), 'arena_mode_tourney': ((128, 128), 'fit'),
      'arena_mode_brawl': ((128, 128), 'fit'),
      'arena_wager': ((96, 96), 'fit')}


def cover(im: Image.Image, w: int, h: int) -> Image.Image:
    """crop to w:h round the centre, then scale to w x h"""
    r = w / h
    if im.width / im.height > r:
        cw = round(im.height * r)
        im = im.crop(((im.width - cw) // 2, 0, (im.width - cw) // 2 + cw, im.height))
    elif im.width / im.height < r:
        ch = round(im.width / r)
        im = im.crop((0, (im.height - ch) // 2, im.width, (im.height - ch) // 2 + ch))
    return im.resize((w, h), Image.LANCZOS) if im.size != (w, h) else im


def place(cut: Image.Image, W: int, H: int, bottom: bool) -> Image.Image:
    k = min(W / cut.width, H / cut.height)
    small = premul_resize(cut, (max(1, round(cut.width * k)), max(1, round(cut.height * k))))
    c = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    c.paste(small, ((W - small.width) // 2, H - small.height if bottom else (H - small.height) // 2), small)
    return c


def webp(im: Image.Image, path: str, q: int) -> int:
    im.save(path, quality=q, method=6, alpha_quality=90)
    return os.path.getsize(path)


def main():
    os.makedirs(OUT, exist_ok=True)
    meta: dict = {'backdrops': {}, 'props': {}}
    total = {'backdrops': 0, 'props': 0, 'ui': 0}
    seen = set()
    for f in sorted(glob.glob(os.path.join(SRC, '*.png'))):
        name = os.path.splitext(os.path.basename(f))[0].lower()
        seen.add(name)
        if name in BACKDROPS:
            im = cover(Image.open(f).convert('RGB'), *BACK_SIZE)
            n = webp(im, os.path.join(OUT, name + '.webp'), 82)
            meta['backdrops'][name] = list(BACK_SIZE)
            total['backdrops'] += n
        elif name in PROPS:
            W, H = PROPS[name]
            im = place(trim(key_magenta(Image.open(f)), 2), W, H, True)
            n = webp(im, os.path.join(OUT, name + '.webp'), 86)
            meta['props'][name] = [W, H]
            total['props'] += n
        elif name in UI:
            (W, H), how = UI[name]
            src = Image.open(f)
            if how == 'rgb':
                im = cover(src.convert('RGB'), W, H)
            elif how == 'frame':
                im = premul_resize(key_magenta(src), (W, H))
            else:
                im = place(trim(key_magenta(src), 2), W, H, False)
            os.makedirs(UI_OUT, exist_ok=True)
            n = webp(im, os.path.join(UI_OUT, name + '.webp'), 80 if how == 'rgb' else 86)
            total['ui'] += n
        else:
            print('ignored', name)
            continue
        print(f'{name}: {n:,} bytes')
    with open(os.path.join(OUT, 'iso.json'), 'w') as fp:
        json.dump(meta, fp, indent=1, sort_keys=True)
    write_manifest()
    missing = [n for n in BACKDROPS + list(PROPS) + list(UI) if n not in seen]
    print('bytes:', ', '.join(f'{k} {v:,}' for k, v in total.items()), f'= {sum(total.values()):,}')
    if missing:
        print('not delivered yet (code versions stay):', ', '.join(missing))


if __name__ == '__main__':
    main()
