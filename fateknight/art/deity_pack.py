"""Knight-deities of the summoning altar: pack the owner's painted art for the game.

Source: art/deity_src/deity_<family>_front.png and deity_<family>_side.png (576x864 RGBA, transparent
background). The front view is the primary deity standing over the altar with its right hand raised in
blessing; the side view is turned towards screen right with the near arm stretched out in blessing (the
scene mirrors it for the deities standing right of the altar).

For every image this script
  * cleans the alpha: the faint haze (alpha < CUT) the painting left around the figure goes, and so do
    stray specks (small islands that are not bright sparkles),
  * trims to the cleaned alpha bounds (plus a small margin for the glow edge),
  * scales (premultiplied, Lanczos) to the in-game texture height: about twice the height the figure has
    in the 640x360 world, so it is 1:1 with the 1280x720 canvas (the scene draws it at 0.5 and lower;
    the canvas never renders above 1280x720, so more pixels would only cost bundle size),
  * writes <family>_f.webp / <family>_s.webp to game/public/assets/summon/deity/,
and regenerates deity.json in the schema scenes/deities.ts reads: per family name, title and per view
`size` plus anchor points in texture px: halo (centre of the painted halo), head, eyes, chest, bless (the
open blessing hand), weapon (the hand holding it), tip (its top), belt, hem (where the robe turns to light).

Anchors: head / halo / hem / belt are estimated from the silhouette, everything is then overridable per
image in ANCHORS below as fractions of the trimmed figure (0..1, so they survive a size change). Check
them with the debug sheet:

    python3 art/deity_pack.py                 ->  game/public/assets/summon/deity/*
    python3 art/deity_pack.py --debug out.png ->  also a sheet with every anchor drawn on every figure
"""
from __future__ import annotations

import json
import os
import sys
from collections import deque

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'deity_src')
OUT = os.path.join(HERE, '..', 'game', 'public', 'assets', 'summon', 'deity')

FAMILIES = ['dragon', 'martial', 'guardian', 'ranged', 'holy', 'dark', 'arcane', 'elemental', 'assassin',
            'beast', 'spirit', 'summoner', 'mounted', 'eastern', 'mechanical', 'cosmic', 'strategic', 'mythical']

# Thai name and title shown over the blessing (app.ts .sm-deity)
NAMES = {
    'dragon': ('ดราโกเนียส', 'เทพมังกรเพลิงกัลป์'),
    'martial': ('วาลอร์', 'เทพแห่งพันดาบ'),
    'guardian': ('ไอเจียส', 'เทพปราการทองคำ'),
    'ranged': ('ซิลวานัส', 'เทพพรานแห่งพงไพร'),
    'holy': ('โซลาเรีย', 'เทพสุริยะสี่ปีก'),
    'dark': ('มอร์เดรด', 'เทพราตรีโลหิต'),
    'arcane': ('อาร์คาเนียส', 'เทพผู้จารึกรูน'),
    'elemental': ('เอเลเมนทาร์', 'เทพผู้คุมสี่ธาตุ'),
    'assassin': ('นิกซ์', 'เทพเงาจันทร์เสี้ยว'),
    'beast': ('ลีโอการ์', 'เทพราชสีห์แห่งป่า'),
    'spirit': ('เอเธอเรีย', 'เทพผู้นำทางวิญญาณ'),
    'summoner': ('เวย์ลา', 'เทพแห่งพันธสัญญา'),
    'mounted': ('เพกาซัส', 'เทพอัศวินม้าเหิน'),
    'eastern': ('เรียวจิน', 'เทพซามูไรจันทร์เสี้ยว'),
    'mechanical': ('แม็กนัสเกียร์', 'เทพจักรกลทองเหลือง'),
    'cosmic': ('แอสเทรีย', 'เทพแห่งดวงดาว'),
    'strategic': ('ทักติคัส', 'เทพแม่ทัพสวรรค์'),
    'mythical': ('ไอริสเซีย', 'เทพตำนานรุ้งพิสุทธิ์'),
}

# texture height per view (px). The scene draws the front at 0.5 (≈ 240 world px, two thirds of the view)
# and the side views at most 170 world px tall (≈ 340 canvas px), so both are 1:1 or finer on the 1280x720 canvas.
HEIGHT = {'f': 460, 's': 360}
QUALITY = {'f': 78, 's': 76}
ALPHA_Q = 60      # webp alpha plane quality (the soft glow edge hides its steps)
CUT = 20          # alpha below this is haze -> 0
SPECK = 40        # islands smaller than this (px, source) go unless they hold a bright sparkle
MARGIN = 4        # source px kept around the trimmed alpha bounds

# per image overrides, fractions of the trimmed figure (x from the left, y from the top).
# Front: the raised blessing hand is the deity's right hand (screen left). Side: the outstretched hand (right).
# Values are percent; order: halo, head, chest, bless, weapon, tip, belt (eyes = head; hem stays estimated).
# halo = centre of the painted halo, head = the face, weapon = the hand holding it, tip = its top (a sword
# held point-down: the pommel). Tuned by eye on the --debug sheet.
_TUNED = {
    'dragon_f': [(51, 15), (51, 22), (51, 33), (27, 29), (73, 38), (75, 5), (51, 47)],
    'martial_f': [(51, 19), (51, 23), (51, 33), (26, 30), (52, 43), (52, 40), (51, 50)],
    'guardian_f': [(50, 13), (50, 19), (50, 30), (24, 28), (73, 40), (72, 37), (50, 47)],
    'ranged_f': [(50, 15), (50, 22), (50, 32), (24, 26), (79, 43), (82, 4), (50, 47)],
    'holy_f': [(50, 14), (50, 19), (50, 30), (26, 24), (76, 38), (75, 18), (50, 46)],
    'dark_f': [(51, 16), (51, 24), (51, 32), (27, 30), (79, 42), (80, 8), (51, 46)],
    'arcane_f': [(49, 15), (49, 21), (49, 32), (22, 27), (85, 40), (88, 11), (49, 48)],
    'elemental_f': [(50, 10), (50, 22), (50, 34), (27, 33), (84, 40), (85, 10), (50, 48)],
    'assassin_f': [(50, 17), (50, 21), (50, 32), (25, 28), (74, 62), (77, 67), (50, 48)],
    'beast_f': [(51, 14), (50, 22), (50, 32), (20, 31), (82, 42), (83, 26), (50, 47)],
    'spirit_f': [(50, 14), (50, 20), (50, 33), (27, 29), (76, 40), (78, 12), (50, 47)],
    'summoner_f': [(50, 14), (51, 23), (51, 32), (26, 28), (83, 40), (84, 26), (51, 48)],
    'mounted_f': [(51, 14), (52, 22), (52, 32), (27, 28), (73, 32), (76, 4), (52, 46)],
    'eastern_f': [(50, 17), (50, 25), (50, 33), (28, 32), (80, 46), (87, 8), (50, 48)],
    'mechanical_f': [(50, 14), (50, 20), (50, 30), (23, 29), (82, 40), (86, 14), (50, 48)],
    'cosmic_f': [(50, 13), (50, 19), (50, 31), (25, 29), (83, 38), (85, 15), (50, 47)],
    'strategic_f': [(50, 18), (51, 25), (51, 33), (26, 31), (80, 42), (80, 6), (51, 48)],
    'mythical_f': [(51, 16), (51, 20), (51, 30), (26, 27), (77, 40), (78, 22), (51, 46)],
    'dragon_s': [(57, 17), (57, 24), (60, 33), (89, 35), (37, 40), (36, 3), (58, 47)],
    'martial_s': [(55, 22), (56, 27), (55, 35), (92, 33), (55, 47), (55, 45), (55, 50)],
    'guardian_s': [(47, 12), (47, 17), (46, 30), (92, 26), (30, 35), (28, 35), (47, 47)],
    'ranged_s': [(39, 17), (44, 24), (48, 33), (93, 33), (68, 43), (77, 4), (48, 47)],
    'holy_s': [(52, 14), (59, 21), (58, 32), (93, 32), (40, 36), (39, 25), (57, 46)],
    'dark_s': [(51, 21), (51, 24), (51, 33), (90, 35), (28, 40), (36, 7), (48, 47)],
    'arcane_s': [(49, 15), (54, 21), (55, 32), (92, 33), (21, 40), (16, 10), (53, 46)],
    'elemental_s': [(43, 10), (47, 22), (47, 32), (90, 38), (19, 41), (16, 10), (48, 47)],
    'assassin_s': [(49, 21), (52, 23), (52, 32), (90, 36), (24, 62), (21, 68), (50, 47)],
    'beast_s': [(42, 13), (50, 21), (47, 33), (91, 36), (35, 45), (30, 26), (44, 47)],
    'spirit_s': [(51, 13), (55, 21), (54, 32), (88, 32), (26, 37), (25, 6), (52, 47)],
    'summoner_s': [(51, 13), (51, 20), (52, 32), (92, 32), (25, 30), (26, 22), (50, 46)],
    'mounted_s': [(48, 14), (49, 20), (47, 32), (88, 32), (37, 33), (37, 3), (50, 50)],
    'eastern_s': [(45, 18), (47, 23), (47, 32), (92, 34), (17, 46), (18, 8), (47, 48)],
    'mechanical_s': [(50, 14), (48, 21), (47, 32), (92, 33), (18, 32), (15, 14), (47, 48)],
    'cosmic_s': [(52, 15), (55, 20), (57, 32), (92, 34), (29, 37), (24, 12), (56, 46)],
    'strategic_s': [(43, 17), (49, 26), (49, 34), (90, 38), (63, 46), (68, 4), (52, 50)],
    'mythical_s': [(60, 17), (61, 22), (61, 32), (92, 33), (38, 31), (38, 22), (60, 47)],
}
ANCHORS: dict[str, dict[str, tuple[float, float]]] = {
    k: {n: (x / 100, y / 100) for n, (x, y) in zip(['halo', 'head', 'chest', 'bless', 'weapon', 'tip', 'belt'], v)}
    | {'eyes': (v[1][0] / 100, v[1][1] / 100)}
    for k, v in _TUNED.items()
}


# ------------------------------------------------------------------ cleaning
def islands(mask: np.ndarray) -> tuple[np.ndarray, int]:
    """8-connected component labels of a boolean mask (plain BFS: numpy + PIL only, like the other art scripts)"""
    h, w = mask.shape
    lab = np.zeros((h, w), np.int32)
    n = 0
    ys, xs = np.nonzero(mask)
    for y0, x0 in zip(ys.tolist(), xs.tolist()):
        if lab[y0, x0]:
            continue
        n += 1
        lab[y0, x0] = n
        q = deque([(y0, x0)])
        while q:
            y, x = q.popleft()
            for dy in (-1, 0, 1):
                yy = y + dy
                if yy < 0 or yy >= h:
                    continue
                for dx in (-1, 0, 1):
                    xx = x + dx
                    if 0 <= xx < w and mask[yy, xx] and not lab[yy, xx]:
                        lab[yy, xx] = n
                        q.append((yy, xx))
    return lab, n


def clean(rgba: np.ndarray) -> np.ndarray:
    a = rgba[..., 3].astype(np.int32)
    a[a < CUT] = 0
    lab, n = islands(a > 0)
    if n > 1:
        flat = lab.ravel()
        size = np.bincount(flat, minlength=n + 1)
        peak = np.zeros(n + 1, np.int32)
        np.maximum.at(peak, flat, a.ravel())
        main = int(np.argmax(size[1:])) + 1
        keep = (size >= SPECK) | (peak >= 200) & (size >= 6)
        keep[0] = False
        keep[main] = True
        a[~keep[lab]] = 0
    # the remaining soft edge: ease the lowest alphas down so no grey rim shows on the dark temple
    a = np.where(a < 64, (a - CUT).clip(0) * 64 // (64 - CUT), a)
    out = rgba.copy()
    out[..., 3] = a.astype(np.uint8)
    return out


def bounds(a: np.ndarray) -> tuple[int, int, int, int]:
    ys, xs = np.nonzero(a > 0)
    h, w = a.shape
    return (max(0, xs.min() - MARGIN), max(0, ys.min() - MARGIN), min(w, xs.max() + 1 + MARGIN), min(h, ys.max() + 1 + MARGIN))


# ------------------------------------------------------------------ anchors
def estimate(a: np.ndarray) -> dict[str, tuple[float, float]]:
    """silhouette estimates, as fractions of the trimmed figure"""
    h, w = a.shape
    solid = a > 200
    rows = solid.sum(1)
    top = int(np.argmax(rows > 0))
    # hem: the lowest row still at least a fifth of the widest row (below it the robe frays into light)
    wide = rows.max()
    hem_y = int(np.nonzero(rows >= wide * 0.2)[0].max())
    hx = float(np.nonzero(solid[hem_y])[0].mean())
    # head: the centre of mass of the top quarter's middle band (wings / weapons sit at the sides)
    band = solid[top:top + int(h * 0.25), int(w * 0.25):int(w * 0.75)]
    ys, xs = np.nonzero(band)
    cx = (xs.mean() + int(w * 0.25)) / w if len(xs) else 0.5
    return {
        'halo': (cx, (top + h * 0.13) / h),
        'head': (cx, (top + h * 0.15) / h),
        'eyes': (cx, (top + h * 0.155) / h),
        'chest': (cx, (top + h * 0.3) / h),
        'belt': (cx, (top + h * 0.46) / h),
        'hem': (hx / w, hem_y / h),
        'bless': (cx - 0.25, 0.3),
        'weapon': (cx + 0.25, 0.42),
        'tip': (cx + 0.25, 0.08),
    }


KEYS = ['halo', 'head', 'eyes', 'chest', 'bless', 'weapon', 'tip', 'belt', 'hem']


def pack(fam: str, view: str):
    src = os.path.join(SRC, f'deity_{fam}_{"front" if view == "f" else "side"}.png')
    rgba = clean(np.array(Image.open(src).convert('RGBA')))
    x0, y0, x1, y1 = bounds(rgba[..., 3])
    fig = rgba[y0:y1, x0:x1]
    fh, fw = fig.shape[:2]
    th = HEIGHT[view]
    tw = round(fw * th / fh)
    img = Image.fromarray(fig, 'RGBA').convert('RGBa').resize((tw, th), Image.LANCZOS).convert('RGBA')
    an = estimate(fig[..., 3])
    an.update(ANCHORS.get(f'{fam}_{view}', {}))
    m = {'size': [tw, th]}
    for k in KEYS:
        fx, fy = an[k]
        m[k] = [round(fx * tw, 1), round(fy * th, 1)]
    return img, m


def debug_sheet(figs: dict[str, tuple[Image.Image, dict]], path: str, cols: int = 9):
    COL = {'halo': (255, 230, 0), 'head': (255, 140, 0), 'eyes': (255, 0, 255), 'chest': (255, 40, 40), 'bless': (0, 255, 80),
           'weapon': (0, 200, 255), 'tip': (80, 120, 255), 'belt': (255, 255, 255), 'hem': (160, 160, 160)}
    cw, chh = 250, 330
    keys = list(figs)
    rows = (len(keys) + cols - 1) // cols
    sheet = Image.new('RGB', (cw * cols, chh * rows + 20), (36, 34, 52))
    d = ImageDraw.Draw(sheet)
    for i, key in enumerate(keys):
        img, m = figs[key]
        k = min((cw - 10) / img.width, (chh - 24) / img.height)
        im = img.resize((round(img.width * k), round(img.height * k)), Image.LANCZOS)
        ox, oy = (i % cols) * cw + 5, (i // cols) * chh + 18
        # 10% grid of the figure
        for g in range(1, 10):
            gx, gy = ox + im.width * g / 10, oy + im.height * g / 10
            d.line([(gx, oy), (gx, oy + im.height)], fill=(52, 50, 72))
            d.line([(ox, gy), (ox + im.width, gy)], fill=(52, 50, 72))
        sheet.paste(im, (ox, oy), im)
        d.text((ox, oy - 15), key, fill=(255, 255, 0))
        for name in KEYS:
            x, y = m[name]
            px, py = ox + x * k, oy + y * k
            c = COL[name]
            d.ellipse([px - 4, py - 4, px + 4, py + 4], outline=(0, 0, 0), width=3)
            d.ellipse([px - 4, py - 4, px + 4, py + 4], outline=c, width=2)
            d.text((px + 5, py - 5), name[:2], fill=c)
    y = chh * rows + 4
    for j, (name, c) in enumerate(COL.items()):
        d.text((6 + j * 90, y), name, fill=c)
    sheet.save(path)


def main():
    os.makedirs(OUT, exist_ok=True)
    meta, figs, total = {}, {}, 0
    for fam in FAMILIES:
        name, title = NAMES[fam]
        meta[fam] = {'name': name, 'title': title}
        for view in ('f', 's'):
            img, m = pack(fam, view)
            out = os.path.join(OUT, f'{fam}_{view}.webp')
            img.save(out, 'WEBP', quality=QUALITY[view], method=6, alpha_quality=ALPHA_Q)
            total += os.path.getsize(out)
            meta[fam][view] = m
            figs[f'{fam}_{view}'] = (img, m)
    with open(os.path.join(OUT, 'deity.json'), 'w', encoding='utf-8') as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'{len(figs)} figures, {total / 1024:.0f} KiB webp')
    if '--debug' in sys.argv:
        path = sys.argv[sys.argv.index('--debug') + 1]
        for view in ('f', 's'):
            debug_sheet({k: v for k, v in figs.items() if k.endswith('_' + view)}, path.replace('.png', f'_{view}.png'))


if __name__ == '__main__':
    main()
