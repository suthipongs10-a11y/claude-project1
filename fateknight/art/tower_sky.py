"""Living tower sky (hub tower tab): data the browser needs to re-light the painted night scene.

Reads game/public/ui-art/bg_tower_exterior.webp (1600x900) and writes to game/public/assets/sky/:
  tower_mask.webp   800x450 greyscale, 255 = open sky (clouds/moon/stars), 0 = tower, cliffs, land.
                    Hand-traced silhouette polygons, refined in a thin band by comparing each pixel with the
                    local sky / stone colour on either side, then feathered by ~1px.
  tower_sky.json    moon centre/radius, warm light points (windows, braziers) for flicker, star seeds,
                    gate + ledge anchor points for event decorations; all in painting pixel coordinates.

Everything is in the painting's own 1600x900 coordinate space; the game maps it with the same
`cover` + background-position the CSS uses.

usage: python3 art/tower_sky.py [--preview]
"""
from __future__ import annotations

import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', 'game', 'public', 'ui-art', 'bg_tower_exterior.webp')
OUT = os.path.join(HERE, '..', 'game', 'public', 'assets', 'sky')

# tower, bridge and flying buttresses (clockwise from the bridge foot, bottom-left)
TOWER = [(470, 900), (560, 860), (720, 788), (735, 745), (748, 712), (766, 676), (790, 690), (796, 690), (800, 620), (808, 585), (828, 560),
         (834, 522), (842, 528), (850, 500), (870, 470), (878, 440), (872, 405), (884, 380), (898, 345), (906, 330),
         (930, 320), (960, 300), (978, 280), (985, 252), (992, 265), (1010, 270), (1040, 250), (1050, 190), (1060, 142),
         (1068, 180), (1095, 170), (1130, 150), (1150, 112), (1162, 88), (1176, 82), (1196, 60), (1212, 30), (1225, 0),
         (1335, 0), (1350, 40), (1360, 72), (1372, 92), (1392, 100), (1400, 130), (1430, 160), (1455, 128), (1470, 160),
         (1478, 215), (1520, 222), (1560, 226), (1566, 190), (1572, 166), (1582, 190), (1600, 196), (1600, 900)]
# cliffs + ruined colonnade (left), mountains and the valley floor
LAND = [(0, 900), (0, 540), (18, 520), (40, 492), (56, 488), (66, 520), (110, 556), (122, 546), (136, 548), (148, 570), (150, 655),
        (180, 662), (230, 655), (290, 640), (330, 660), (380, 672), (420, 690), (470, 700), (540, 688), (600, 706),
        (650, 702), (700, 696), (760, 700), (800, 720), (800, 900)]
# every painted fire, traced by eye at full size: (centre x, flame base y, flame height, flame width, kind);
# main() snaps each to the flame pixels around it. brazier = open fire bowl, torch = wall sconce,
# lamp = small flame on a railing post
FIRES = [
    (780, 722, 44, 40, 'brazier'),   # the big brazier on the bridge wall (hero)
    (947, 735, 29, 26, 'brazier'),   # gate approach, left
    (1027, 743, 18, 22, 'brazier'),
    (1079, 748, 13, 12, 'lamp'), (1111, 751, 11, 10, 'lamp'), (1133, 752, 7, 7, 'lamp'), (1152, 752, 6, 5, 'lamp'),
    (1369, 753, 7, 7, 'lamp'), (1390, 751, 11, 8, 'lamp'), (1423, 747, 15, 14, 'lamp'),
    (1474, 742, 23, 25, 'brazier'),  # gate approach, right
    (1565, 728, 33, 30, 'brazier'),  # right edge
    (1161, 605, 24, 15, 'torch'), (1156, 695, 23, 14, 'torch'),   # sconces left of the gate
    (1372, 605, 25, 15, 'torch'), (1377, 692, 22, 14, 'torch'),   # sconces right of the gate
    (57, 524, 18, 15, 'brazier'), (129, 575, 13, 14, 'brazier'),  # ruined colonnade on the cliff
]
# torches painted on the ornate picture frame (frame_panel.webp, 1152x768) and the tab banner (banner_title.webp, 800x266)
FRAME_FIRES = [(58, 458, 58, 36), (1094, 458, 58, 36)]
BANNER_FIRES = [(248, 90, 25, 23), (551, 90, 25, 23)]

# open sky seen through the right-hand flying-buttress arch
ARCH_HOLES = [[(1490, 250), (1530, 246), (1556, 260), (1560, 330), (1520, 330), (1496, 300)]]


def main(preview=False):
    im = Image.open(SRC).convert('RGB')
    W, H = im.size
    rgb = np.asarray(im).astype(np.float32)

    fg = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(fg)
    d.polygon(TOWER, fill=255)
    d.polygon(LAND, fill=255)
    for hole in ARCH_HOLES:
        d.polygon(hole, fill=0)
    fgm = np.asarray(fg) > 127

    # refine the traced edge: inside a 10px band, a pixel joins whichever side's local mean colour it is closer to
    band = nd.binary_dilation(fgm, iterations=10) & ~nd.binary_erosion(fgm, iterations=10)
    sure_fg = nd.binary_erosion(fgm, iterations=10)
    sure_sky = ~nd.binary_dilation(fgm, iterations=10)

    def local_mean(m):
        w = nd.uniform_filter(m.astype(np.float32), 41) + 1e-4
        return np.stack([nd.uniform_filter(rgb[..., c] * m, 41) / w for c in range(3)], -1), w

    mf, wf = local_mean(sure_fg)
    ms, ws = local_mean(sure_sky)
    df = np.linalg.norm(rgb - mf, axis=-1)
    ds = np.linalg.norm(rgb - ms, axis=-1)
    usable = (wf > 0.02) & (ws > 0.02)
    refined = fgm.copy()
    sel = band & usable
    refined[sel] = df[sel] < ds[sel] * 1.05  # ties go to the tower
    refined = nd.binary_opening(refined, iterations=1)
    refined = nd.binary_closing(refined, iterations=2)
    sky = (~refined).astype(np.float32)
    mask = Image.fromarray((sky * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))
    os.makedirs(OUT, exist_ok=True)
    mask.resize((W // 2, H // 2), Image.LANCZOS).save(os.path.join(OUT, 'tower_mask.webp'), quality=88, method=6)

    # ---- moon: brightest disc in the upper middle
    lum = rgb.mean(-1)
    sub = lum[0:160, 900:1150]
    ys, xs = np.nonzero(sub > 200)
    mx, my = float(xs.mean() + 900), float(ys.mean())
    mr = float(np.sqrt(len(xs) / np.pi))

    # ---- warm lights: windows (small, amber) and braziers (large, orange-white)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    warm = (r > 205) & (r - b > 95) & (g > 120)
    warm &= np.asarray(fg) > 0  # only on the tower/land side
    lab, n = nd.label(warm)
    lights = []
    for i, sl in enumerate(nd.find_objects(lab)):
        area = int((lab[sl] == i + 1).sum())
        if area < 14:
            continue
        cy = (sl[0].start + sl[0].stop) / 2
        cx = (sl[1].start + sl[1].stop) / 2
        hgt = sl[0].stop - sl[0].start
        wid = sl[1].stop - sl[1].start
        bright = float(lum[sl][lab[sl] == i + 1].mean())
        kind = 'fire' if (area > 150 and cy > 480) else 'win'
        rad = min(max(hgt, wid) * (1.0 if kind == 'fire' else 0.8), 34 if kind == 'fire' else 14)
        lights.append({'x': round(cx), 'y': round(cy), 'r': round(max(rad, 4)), 'k': kind, 'a': round(area)})
    # windows only (the biggest 60); fires are animated separately from FIRES below
    lights = sorted([l for l in lights if l['k'] == 'win'], key=lambda l: -l['a'])[:60]
    for l in lights:
        l.pop('a')

    # ---- fires: snap each traced anchor to the flame pixels around it
    flame = (r > 200) & (g > 100) & (b < 150) & (r - b > 100)
    fires = []
    for (fx, fy, fh, fw, kind) in FIRES:
        x0, x1 = int(fx - fw * 0.8), int(fx + fw * 0.8)
        y0, y1 = int(fy - fh * 1.3), int(fy + 3)
        ys_, xs_ = np.nonzero(flame[y0:y1, x0:x1])
        if len(xs_) >= 4:
            xs_ = xs_ + x0
            ys_ = ys_ + y0
            fx = float(np.median(xs_))
            fy = float(np.percentile(ys_, 97))
            fh = max(5.0, fy - float(np.percentile(ys_, 3)))
            fw = max(4.0, float(np.percentile(xs_, 95) - np.percentile(xs_, 5)))
        fires.append({'x': round(fx, 1), 'y': round(fy, 1), 'h': round(fh, 1), 'w': round(fw, 1), 'k': kind})

    meta = {
        'w': W, 'h': H,
        'moon': {'x': round(mx), 'y': round(my), 'r': round(mr)},
        'lights': lights,
        # top of the gate arch (wreath) and the bridge parapet line (string lights), traced by eye
        'gate': {'x': 1266, 'y': 452},
        'ledges': [[[720, 756], [905, 752]], [[905, 752], [1180, 742]], [[1360, 742], [1600, 752]]],
        'tower': {'x': 1270, 'y': 330},
        'fires': fires,
        'frameFires': {'w': 1152, 'h': 768, 'list': [{'x': x, 'y': y, 'h': h_, 'w': w_} for x, y, h_, w_ in FRAME_FIRES]},
        'bannerFires': {'w': 800, 'h': 266, 'list': [{'x': x, 'y': y, 'h': h_, 'w': w_} for x, y, h_, w_ in BANNER_FIRES]},
    }
    with open(os.path.join(OUT, 'tower_sky.json'), 'w') as f:
        json.dump(meta, f, separators=(',', ':'))
    print(f"mask + {len(lights)} window lights, {len(fires)} fires, moon {meta['moon']}")

    if preview:
        pv = rgb.copy()
        edge = sky > 0.5
        pv[edge] = pv[edge] * 0.35 + np.array([255, 40, 160]) * 0.65
        p = Image.fromarray(pv.astype(np.uint8))
        dd = ImageDraw.Draw(p)
        for fi in fires:
            dd.rectangle([fi['x'] - fi['w'] / 2, fi['y'] - fi['h'], fi['x'] + fi['w'] / 2, fi['y']], outline=(0, 255, 255))
        for l in lights:
            dd.ellipse([l['x'] - l['r'], l['y'] - l['r'], l['x'] + l['r'], l['y'] + l['r']], outline=(0, 255, 0) if l['k'] == 'win' else (255, 255, 0))
        dd.ellipse([mx - mr, my - mr, mx + mr, my + mr], outline=(0, 255, 255))
        p.save(os.environ.get('PREVIEW_OUT', os.path.join(HERE, 'preview', 'tower_sky_mask.png')))


if __name__ == '__main__':
    main('--preview' in sys.argv)
