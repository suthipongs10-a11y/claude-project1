"""Living tower sky (hub tower tab): the paintings and the data the browser needs to light them.

Night: reads game/public/ui-art/bg_tower_exterior.webp (1600x900, the original painting) and writes
  assets/sky/tower_mask.webp   800x450 alpha mask (white RGB), 255 = open sky (clouds/moon/stars), 0 = tower, cliffs, land.
                               Hand-traced silhouette polygons, refined in a thin band by comparing each pixel with
                               the local sky / stone colour on either side, then feathered by ~1px.
  assets/sky/tower_sky.json    moon centre/radius, warm light points (windows) for flicker, every painted fire,
                               gate + ledge anchor points for event decorations; painting pixel coordinates.

Day, dawn, dusk: the owner's paintings of the same scene, art/sky_src/bg_tower_{day,dawn,dusk}.png (1600x900,
made from the night painting as reference). For each one this script
  - measures how well it lines up with the night painting (edge maps, a grid of local patches matched to
    sub-pixel, a least-squares scale + shift fit) and applies that similarity transform if it is more than
    0.3 px anywhere (so far all three line up to within a fraction of a pixel: nothing is applied);
  - writes ui-art/bg_tower_<t>.webp (1600x900);
  - builds its own sky mask assets/sky/tower_mask_<t>.webp at 1600x900: the tower silhouette is segmented on
    the day painting (blue sky against stone is unambiguous: sky-colour field + white cloud + sun glow,
    the arches included), then refined per painting in a 3 px band; the mountain ridge is found per painting
    by a smooth best-path search (sky above, land below); the mask leans half a pixel toward the sky so no
    painted sky colour is left standing on the tower's edge when the sky is re-graded;
  - finds the painted sun (centre, core radius, glow radius), the painted stars, the brightness range of the
    painted sky (for the overcast grades) and the colours of its painted clouds (for the moving cloud banks);
  - snaps every painted fire again (the flames were repainted) and checks the window flicker points.
All of that goes into tower_sky.json under "paint".<t>.

usage: python3 art/tower_sky.py [--preview]        (--preview writes overlays to art/preview/)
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


def save_mask(m, path, q):
    """the mask is stored as alpha over white: the canvas clips the clouds behind the tower with it
    (destination-in, which an opaque mask would not do) and the grade reads the same alpha"""
    m = m.convert('L')
    w = Image.new('L', m.size, 255)
    Image.merge('RGBA', (w, w, w, m)).save(path, quality=q, alpha_quality=100, method=6)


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
    save_mask(mask.resize((W // 2, H // 2), Image.LANCZOS), os.path.join(OUT, 'tower_mask.webp'), 88)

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


# ======================================================================== day / dawn / dusk paintings
SKY_SRC = os.path.join(HERE, 'sky_src')
UI_ART = os.path.join(HERE, '..', 'game', 'public', 'ui-art')
TIMES = ('day', 'dawn', 'dusk')
# where to look for the painted sun (x, y, search half-size)
SUN_HINT = {'day': (1010, 70, 140), 'dawn': (345, 670, 160), 'dusk': (956, 150, 120)}
RIDGE_X = (150, 800)  # the mountain ridge between the cliff and the bridge


def _poly(polys, holes=(), W=1600, H=900):
    m = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(m)
    for p in polys:
        d.polygon(p, fill=255)
    for h in holes:
        d.polygon(h, fill=0)
    return np.asarray(m) > 127


def _field(rgb, m, sig):
    """smooth colour field from the pixels in m (normalised convolution)"""
    m = m.astype(np.float32)
    w = nd.gaussian_filter(m, sig) + 1e-6
    return np.stack([nd.gaussian_filter(rgb[..., c] * m, sig) / w for c in range(3)], -1), w


def _edges(rgb):
    g = nd.gaussian_filter(rgb.mean(-1), 1.0)
    e = np.hypot(nd.sobel(g, 1), nd.sobel(g, 0))
    return e / (nd.uniform_filter(e, 31) + 1e-3)


def _match(a, b, cx, cy, h, r=4):
    """sub-pixel shift of patch (cx, cy, half-size h) from a to b: (ncc, dx, dy)"""
    t = a[cy - h:cy + h, cx - h:cx + h]
    tt = (t - t.mean()) / (t.std() + 1e-6)
    S = np.full((2 * r + 1, 2 * r + 1), -9.0)
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            s = b[cy - h + dy:cy + h + dy, cx - h + dx:cx + h + dx]
            S[dy + r, dx + r] = ((s - s.mean()) / (s.std() + 1e-6) * tt).mean()
    iy, ix = np.unravel_index(S.argmax(), S.shape)

    def para(m, c, p):
        d = m - 2 * c + p
        return 0.0 if d >= 0 else 0.5 * (m - p) / d
    ox = para(S[iy, ix - 1], S[iy, ix], S[iy, ix + 1]) if 0 < ix < 2 * r else 0.0
    oy = para(S[iy - 1, ix], S[iy, ix], S[iy + 1, ix]) if 0 < iy < 2 * r else 0.0
    return float(S.max()), ix - r + ox, iy - r + oy


def align(night, img, fg):
    """local shifts of img against the night painting on a 40 px grid over the tower and land (patches that
    match well only), and the least-squares scale + shift that explains them"""
    en, e = _edges(night), _edges(img)
    rows = []
    for cy in range(60, 860, 40):
        for cx in range(60, 1560, 40):
            if fg[cy - 24:cy + 24, cx - 24:cx + 24].mean() < 0.9:
                continue
            v, dx, dy = _match(en, e, cx, cy, 24)
            if v > 0.5:
                rows.append((cx, cy, dx, dy))
    R = np.array(rows)
    n = len(R)
    A = np.c_[np.r_[R[:, 0] - 800, R[:, 1] - 450], np.r_[np.ones(n), np.zeros(n)], np.r_[np.zeros(n), np.ones(n)]]
    bvec = np.r_[R[:, 2], R[:, 3]]
    sol, *_ = np.linalg.lstsq(A, bvec, rcond=None)
    res = bvec - A @ sol
    d = np.hypot(R[:, 2], R[:, 3])
    rr = np.hypot(res[:n], res[n:])
    tower = R[:, 0] >= 820
    return {'n': n, 'median': float(np.median(d)), 'p95': float(np.percentile(d, 95)), 'max': float(d.max()),
            'tower_p95': float(np.percentile(d[tower], 95)), 'scale': float(1 + sol[0]), 'tx': float(sol[1]), 'ty': float(sol[2]),
            'resid_p95': float(np.percentile(rr, 95))}


def warp(im, s, tx, ty):
    """similarity about the picture centre: output(p) = input((p - c - t) / s + c)"""
    W, H = im.size
    cx, cy = W / 2, H / 2
    a = 1 / s
    return im.transform((W, H), Image.AFFINE, (a, 0, cx - (cx + tx) * a, 0, a, cy - (cy + ty) * a), Image.BICUBIC)


def day_silhouette(rgb, sun):
    """open sky on the day painting (True = sky): blue sky colour, white cloud and the sun's glow"""
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    tower = _poly([TOWER], ARCH_HOLES)
    land = _poly([LAND])
    blue = (b - r > 70) & (b > 140)
    S, w = _field(rgb, blue, 18)
    sky = (blue | (np.linalg.norm(rgb - S, axis=-1) < 28)) & (w > 0.05)
    cloud = (rgb.min(-1) > 170) & (b >= r - 5) & (b - r < 75) & ~nd.binary_erosion(tower, iterations=14) & ~land
    yy, xx = np.mgrid[0:rgb.shape[0], 0:rgb.shape[1]]
    glow = (np.hypot(xx - sun[0], yy - sun[1]) < 85) & (rgb.mean(-1) > 120) & ~nd.binary_erosion(tower, iterations=4)
    sky = sky | cloud | glow
    sky[~nd.binary_dilation(tower | land, iterations=40)] = True
    return _clean(sky)


def _clean(sky):
    sky = nd.binary_opening(sky, iterations=1)
    lab, n = nd.label(sky)
    if n:
        sizes = nd.sum(sky, lab, range(1, n + 1))
        sky = np.isin(lab, 1 + np.nonzero(sizes >= 40)[0])
    lab, n = nd.label(~sky)
    if n:
        sizes = nd.sum(~sky, lab, range(1, n + 1))
        sky = ~np.isin(lab, 1 + np.nonzero(sizes >= 40)[0])
    return sky


def refine(rgb, prior, band=3):
    """move the prior's edge (True = sky) to this painting: inside a `band` px strip each pixel joins the side
    whose local mean colour it is closer to"""
    sure_sky = nd.binary_erosion(prior, iterations=band)
    sure_fg = nd.binary_erosion(~prior, iterations=band)
    strip = ~sure_sky & ~sure_fg

    def lm(m):
        w = nd.uniform_filter(m.astype(np.float32), 15) + 1e-4
        return np.stack([nd.uniform_filter(rgb[..., c] * m, 15) / w for c in range(3)], -1), w
    ms, ws = lm(sure_sky)
    mf, wf = lm(sure_fg)
    ds = np.linalg.norm(rgb - ms, axis=-1)
    df = np.linalg.norm(rgb - mf, axis=-1)
    out = prior.copy()
    sel = strip & (ws > 0.02) & (wf > 0.02)
    out[sel] = ds[sel] < df[sel]
    return _clean(out)


def ridge(rgb, sky_prior):
    """the mountain ridge for x in RIDGE_X: best smooth path (|dy| <= 2 per column) with sky-coloured pixels
    above and land below; returns {x: y}"""
    x0, x1 = RIDGE_X
    land = _poly([LAND])
    top = np.array([np.nonzero(land[:, x])[0].min() for x in range(x0, x1)])
    sure = sky_prior & (np.arange(rgb.shape[0])[:, None] < (np.r_[np.full(x0, 0), top - 45, np.full(rgb.shape[1] - x1, 900)])[None, :])
    sure[:, :x0] = False
    sure[:, x1:] = False
    S, _ = _field(rgb, sure, 25)
    dist = np.linalg.norm(rgb - S, axis=-1)
    ylo, yhi = int(top.min() - 70), int(top.max() + 30)
    cs = np.cumsum(np.r_[np.zeros((1, rgb.shape[1])), dist], 0)
    k = 5
    ys = np.arange(ylo, yhi)
    below = (cs[ys + 1 + k] - cs[ys + 1]) / k
    above = (cs[ys] - cs[ys - k]) / k
    score = (below - above)[:, x0:x1]  # (len ys, columns)
    # stay within 28 px of the traced ridge
    off = ys[:, None] - top[None, :]
    score = np.where((off > -28) & (off < 22), score, -1e6)
    nY, nX = score.shape
    acc = score[:, 0].copy()
    back = np.zeros((nY, nX), np.int16)
    for j in range(1, nX):
        best = np.full(nY, -1e9)
        arg = np.zeros(nY, np.int16)
        for d in range(-2, 3):
            sh = np.roll(acc, d)
            if d > 0:
                sh[:d] = -1e9
            elif d < 0:
                sh[d:] = -1e9
            better = sh > best
            best[better] = sh[better]
            arg[better] = d
        acc = best + score[:, j]
        back[:, j] = arg
    y = int(acc.argmax())
    path = np.zeros(nX, int)
    for j in range(nX - 1, -1, -1):
        path[j] = y
        y -= back[y, j]
    return {x0 + j: int(ys[path[j]]) for j in range(nX)}


def apply_ridge(sky, rid):
    out = sky.copy()
    for x, y in rid.items():
        out[:y, x] |= ~_tower_col(x)[:y]
        out[y:, x] = False
    return out


_TOWER = None


def _tower_col(x):
    global _TOWER
    if _TOWER is None:
        _TOWER = nd.binary_dilation(_poly([TOWER], ARCH_HOLES), iterations=6)
    return _TOWER[:, x]


def find_sun(rgb, hint):
    hx, hy, hs = hint
    lum = rgb.mean(-1)
    y0, x0 = max(0, hy - hs), max(0, hx - hs)
    sub = lum[y0:hy + hs, x0:hx + hs]
    thr = np.percentile(sub, 99.6)
    lab, n = nd.label(sub >= thr)
    sizes = nd.sum(np.ones_like(sub), lab, range(1, n + 1))
    k = int(np.argmax(sizes)) + 1
    ys, xs = np.nonzero(lab == k)
    cx, cy = float(xs.mean() + x0), float(ys.mean() + y0)
    core = float(np.sqrt(len(xs) / np.pi))
    # glow radius: where the ring-mean brightness has fallen to within 6 of the background beyond it
    yy, xx = np.mgrid[0:rgb.shape[0], 0:rgb.shape[1]]
    d = np.hypot(xx - cx, yy - cy)
    prof = [float(lum[(d >= rr) & (d < rr + 6)].mean()) for rr in range(0, 400, 6)]
    bg = float(np.median(prof[-15:]))
    R = next((i * 6 for i, v in enumerate(prof) if i * 6 > core and v < bg + 6), 300)
    return {'x': round(cx), 'y': round(cy), 'r': round(core), 'R': int(R)}


def find_stars(rgb, sky, sun):
    lum = rgb.mean(-1)
    loc = nd.median_filter(lum, 7)
    yy, xx = np.mgrid[0:rgb.shape[0], 0:rgb.shape[1]]
    far = np.hypot(xx - sun['x'], yy - sun['y']) > sun['R'] + 20
    cand = (lum - loc > 40) & nd.binary_erosion(sky, iterations=3) & (yy < 480) & far
    lab, n = nd.label(cand)
    stars = []
    for i, sl in enumerate(nd.find_objects(lab)):
        area = int((lab[sl] == i + 1).sum())
        if area > 12:
            continue
        cy = (sl[0].start + sl[0].stop - 1) / 2
        cx = (sl[1].start + sl[1].stop - 1) / 2
        stars.append({'x': round(cx), 'y': round(cy), 'b': round(float((lum - loc)[sl].max()))})
    stars.sort(key=lambda s: -s['b'])
    return stars[:70]


def snap_fires(rgb, sky):
    """the night anchors snapped to this painting's flames: a wider search than at night (some flames were
    repainted bigger) but only on the tower / land side, so a warm dawn or dusk sky is never taken for fire"""
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    flame = (r > 215) & (g > 120) & (b < 170) & (r - b > 90) & ~nd.binary_erosion(sky, iterations=2)
    out = []
    for (fx, fy, fh, fw, kind) in FIRES:
        x0, x1 = int(fx - fw * 1.1), int(fx + fw * 1.1)
        y0, y1 = int(fy - fh * 1.7), int(fy + 3)
        win = flame[y0:y1, x0:x1]
        # only flame blobs standing on the anchor's base (gold trim and lit stone nearby are not fire)
        lab, n = nd.label(win)
        keep = np.zeros_like(win)
        for k, sl in enumerate(nd.find_objects(lab)):
            bx = (sl[1].start + sl[1].stop) / 2 + x0
            if sl[0].stop + y0 >= fy - max(4, fh * 0.35) and abs(bx - fx) <= fw * 0.7:
                keep |= lab == k + 1
        ys_, xs_ = np.nonzero(keep)
        if len(xs_) >= 4:
            xs_ = xs_ + x0
            ys_ = ys_ + y0
            fx = float(np.median(xs_))
            fy = float(np.percentile(ys_, 97))
            fh = max(5.0, fy - float(np.percentile(ys_, 3)))
            fw = max(4.0, float(np.percentile(xs_, 95) - np.percentile(xs_, 5)))
        out.append({'x': round(fx, 1), 'y': round(fy, 1), 'h': round(fh, 1), 'w': round(fw, 1), 'k': kind})
    return out


def sky_stats(rgb, sky, sun):
    """painted sky brightness range (sun and its glow left out) and the painted clouds' light and shadow colours"""
    lum = rgb @ np.array([0.30, 0.59, 0.11])
    yy, xx = np.mgrid[0:rgb.shape[0], 0:rgb.shape[1]]
    m = nd.binary_erosion(sky, iterations=4) & (np.hypot(xx - sun['x'], yy - sun['y']) > sun['R'])
    L = lum[m]
    p = {q: float(np.percentile(L, q)) for q in (30, 99.5)}
    # clouds stand out from the sky row they sit in: detrend by the row mean, then take the brightest
    rows = np.array([lum[y][m[y]].mean() if m[y].any() else 0 for y in range(lum.shape[0])])
    det = lum - rows[:, None]
    q = np.percentile(det[m], [80, 90, 98])
    hi = m & (det > q[2])
    mid = m & (det > q[0]) & (det < q[1])
    top = rgb[hi].mean(0)
    bot = rgb[mid].mean(0)
    hexc = lambda c: '#%02x%02x%02x' % tuple(int(max(0, min(255, round(v)))) for v in c)
    return {'lo': round(p[30]), 'hi': round(p[99.5]), 'cloudTop': hexc(top), 'cloudBot': hexc(bot)}


def check_lights(rgb, lights):
    """fraction of the window flicker points that sit on a lit (warm, bright) painted window"""
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    warm = (r > 170) & (r - b > 60) & (g > 100)
    hit = 0
    for l in lights:
        y0, x0 = max(0, l['y'] - 4), max(0, l['x'] - 4)
        if warm[y0:l['y'] + 5, x0:l['x'] + 5].any():
            hit += 1
    return hit / max(1, len(lights))


def paintings(preview=False):
    with open(os.path.join(OUT, 'tower_sky.json')) as f:
        meta = json.load(f)
    night = np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32)
    fg_prior = _poly([TOWER, LAND], ARCH_HOLES)
    imgs, report = {}, {}
    for t in TIMES:
        im = Image.open(os.path.join(SKY_SRC, f'bg_tower_{t}.png')).convert('RGB')
        if im.size != (W_, H_):
            im = im.resize((W_, H_), Image.LANCZOS)
        a = align(night, np.asarray(im).astype(np.float32), fg_prior)
        if abs(a['scale'] - 1) * 800 > 0.3 or abs(a['tx']) > 0.3 or abs(a['ty']) > 0.3:
            im = warp(im, a['scale'], -a['tx'], -a['ty'])
            a['applied'] = True
            a['after'] = align(night, np.asarray(im).astype(np.float32), fg_prior)
        report[t] = a
        imgs[t] = im
        im.save(os.path.join(UI_ART, f'bg_tower_{t}.webp'), quality=84, method=6)
    arr = {t: np.asarray(imgs[t]).astype(np.float32) for t in TIMES}
    suns = {t: find_sun(arr[t], SUN_HINT[t]) for t in TIMES}
    base = day_silhouette(arr['day'], (suns['day']['x'], suns['day']['y']))
    paint = {}
    for t in TIMES:
        sky = base if t == 'day' else refine(arr[t], base, 3)
        sky = apply_ridge(sky, ridge(arr[t], sky))
        sky = _clean(sky)
        # lean half a pixel toward the sky, then feather
        soft = nd.gaussian_filter(sky.astype(np.float32), 0.8)
        soft = np.clip((soft - 0.5) * 1.6 + 0.5 + 0.12, 0, 1)
        save_mask(Image.fromarray((soft * 255).astype(np.uint8)), os.path.join(OUT, f'tower_mask_{t}.webp'), 90)
        fires = snap_fires(arr[t], sky)
        st = sky_stats(arr[t], sky, suns[t])
        stars = find_stars(arr[t], sky, suns[t]) if t != 'day' else []
        lit = check_lights(arr[t], meta['lights'])
        paint[t] = {'src': f'/ui-art/bg_tower_{t}.webp', 'mask': f'assets/sky/tower_mask_{t}.webp', 'sun': suns[t],
                    'sky': st, 'stars': [[s['x'], s['y']] for s in stars], 'fires': fires}
        moved = max(np.hypot(f['x'] - g['x'], f['y'] - g['y']) for f, g in zip(fires, meta['fires']))
        a = report[t]
        print(f"{t}: align n={a['n']} shift median {a['median']:.2f}px p95 {a['p95']:.2f} (tower p95 {a['tower_p95']:.2f}) max {a['max']:.2f}; "
              f"fit scale {a['scale']:.5f} t=({a['tx']:+.2f},{a['ty']:+.2f}) residual p95 {a['resid_p95']:.2f}"
              f"{' -> applied' if a.get('applied') else ' (no transform needed)'}")
        print(f"   sun {suns[t]}  sky {st}  stars {len(stars)}  fires moved up to {moved:.1f}px  windows lit {lit:.0%}")
        if preview:
            pv = arr[t].copy()
            e = sky ^ nd.binary_erosion(sky)
            pv[e] = [255, 0, 255]
            p = Image.fromarray(pv.astype(np.uint8))
            dd = ImageDraw.Draw(p)
            s = suns[t]
            dd.ellipse([s['x'] - s['r'], s['y'] - s['r'], s['x'] + s['r'], s['y'] + s['r']], outline=(0, 255, 255))
            dd.ellipse([s['x'] - s['R'], s['y'] - s['R'], s['x'] + s['R'], s['y'] + s['R']], outline=(255, 255, 0))
            for fi in fires:
                dd.rectangle([fi['x'] - fi['w'] / 2, fi['y'] - fi['h'], fi['x'] + fi['w'] / 2, fi['y']], outline=(0, 255, 255))
            for l in meta['lights']:
                dd.ellipse([l['x'] - 3, l['y'] - 3, l['x'] + 3, l['y'] + 3], outline=(0, 255, 0))
            for x, y in paint[t]['stars']:
                dd.ellipse([x - 4, y - 4, x + 4, y + 4], outline=(255, 255, 0))
            os.makedirs(os.path.join(HERE, 'preview'), exist_ok=True)
            p.save(os.path.join(HERE, 'preview', f'tower_sky_{t}.png'))
            np.save(os.path.join(HERE, 'preview', f'tower_sky_{t}.npy'), sky)
    meta['paint'] = paint
    with open(os.path.join(OUT, 'tower_sky.json'), 'w') as f:
        json.dump(meta, f, separators=(',', ':'))


W_, H_ = 1600, 900


if __name__ == '__main__':
    main('--preview' in sys.argv)
    paintings('--preview' in sys.argv)
