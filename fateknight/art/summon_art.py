"""Summoning hall art: an open-roofed ancient temple at night, a round rune altar, two winged
god-knight statues with greatswords planted, soul stones, the central crystal, storm clouds and the
soft light textures of the summon cinematic (lightning, spotlight, shockwave, vignette).

Solids are pixel art (flat ramps, 1px dark outline, Bayer dithering) like the battle backdrops;
light is soft greyscale drawn additively and tinted in-engine (filtered LINEAR), like glow.py.

usage: python3 art/summon_art.py [--preview]
writes game/public/assets/summon/*.png + summon.json (anchor points used by SummonScene)
"""
from __future__ import annotations

import json
import math
import os
import random
import sys

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from background import BAYER, H, W, gradient  # noqa: E402
from glow import Mask, blur, bloom, fade_border, grid, tone  # noqa: E402
from pixel import GLOW, RAMPS, dilate4, dilate8, hex2rgb  # noqa: E402
from rig import Rig, Spec, base_pose  # noqa: E402
from tower_bg import bricks, lighten, stone_floor  # noqa: E402

OUT = os.path.join(HERE, '..', 'game', 'public', 'assets', 'summon')
OUTLINE = hex2rgb('#0d0a12')

# world anchors (640x360 world, see SummonScene)
ALTAR_X, ALTAR_TOP = 320, 262          # knight's feet stand here
STATUE_X = (128, 512)
STATUE_FEET = 300
FLOOR_Y = 236


def rgb(h):
    return np.array(hex2rgb(h), np.float32)


def save_indexed(im: Image.Image, path: str, colors=255):
    """RGBA with binary alpha (or RGB) -> palette PNG; quantises if there are too many colours"""
    im = im.convert('RGBA')
    a = np.array(im)
    alpha = a[:, :, 3] > 127
    rgbim = Image.fromarray(a[:, :, :3])
    q = rgbim.quantize(colors=colors - 1, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    idx = np.array(q).astype(np.int32) + 1
    idx[~alpha] = 0
    pal = q.getpalette()[:3 * (colors - 1)]
    out = Image.fromarray(idx.astype(np.uint8), 'P')
    out.putpalette([0, 0, 0] + pal)
    if alpha.all():
        out.save(path, 'PNG', optimize=True)
    else:
        out.save(path, 'PNG', optimize=True, transparency=0)


def light(arr: np.ndarray, cx, cy, r, col, k=0.6, sy=1.0, mask=None):
    """additive dithered light pool (quantised falloff keeps the pixel-art look)"""
    h, w = arr.shape[:2]
    ys, xs = np.mgrid[0:h, 0:w]
    d = np.sqrt(((xs - cx) / r) ** 2 + ((ys - cy) / (r * sy)) ** 2)
    f = np.clip(1 - d, 0, 1) ** 1.6 * k
    q = np.floor(f * 4 + BAYER[ys % 4, xs % 4]) / 4
    add = q[..., None] * rgb(col)[None, None, :] * 0.55
    if mask is not None:
        add *= mask[..., None]
    arr[:, :, :3] = np.clip(arr[:, :, :3] + add, 0, 255)


# ------------------------------------------------------------------ sky (behind the clouds)
def sky() -> Image.Image:
    rnd = random.Random(41)
    im = Image.fromarray(gradient([(0, '#05040b'), (0.25, '#0b0a1a'), (0.5, '#16142c'), (0.62, '#221d3a'), (1.0, '#2a2240')]))
    d = ImageDraw.Draw(im)
    # faint star river crossing the sky
    for _ in range(420):
        t = rnd.random()
        x = t * W
        y = 30 + t * 90 + rnd.gauss(0, 16)
        d.point((x, y), fill=rnd.choice(['#2a2a48', '#33335a', '#232340']))
    for _ in range(170):
        x, y = rnd.randrange(W), rnd.randrange(200)
        d.point((x, y), fill=rnd.choice(['#5a6b8a', '#8ea3b8', '#3c4660', '#c8d6ee', '#e8f0ff']))
    for _ in range(10):   # brighter crossed stars
        x, y = rnd.randrange(20, W - 20), rnd.randrange(10, 150)
        d.point((x, y), fill='#ffffff')
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            d.point((x + dx, y + dy), fill='#7e8bb0')
    # moon, high on the right, with a halo
    mx, my = 512, 58
    for r, c in ((34, '#1d1a33'), (28, '#2a2644'), (22, '#3a3658')):
        d.ellipse([mx - r, my - r, mx + r, my + r], fill=c)
    d.ellipse([mx - 17, my - 17, mx + 17, my + 17], fill='#d6e2ea')
    for cx, cy, cr in ((mx - 6, my - 4, 3), (mx + 5, my + 6, 2), (mx + 7, my - 7, 1), (mx - 3, my + 8, 1)):
        d.ellipse([cx - cr, cy - cr, cx + cr, cy + cr], fill='#b8c6d2')
    d.arc([mx - 17, my - 17, mx + 17, my + 17], 300, 120, fill='#f4fbff')
    arr = np.array(im).astype(np.float32)
    light(arr, mx, my, 110, '#9fb4d8', 0.35)
    light(arr, 320, 230, 260, '#3a2f5a', 0.35, sy=0.45)
    return Image.fromarray(arr.astype(np.uint8))


# ------------------------------------------------------------------ temple (in front of the clouds)
def column(d: ImageDraw.ImageDraw, x, top, bottom, w, rnd, broken=True):
    """fluted stone column with a broken top"""
    d.rectangle([x - w // 2, top, x + w // 2, bottom], fill='#25222f')
    for fx in range(x - w // 2 + 3, x + w // 2 - 1, 4):    # flutes
        d.line([(fx, top + 2), (fx, bottom - 10)], fill='#1d1b26')
    d.rectangle([x - w // 2, top, x - w // 2 + 2, bottom], fill='#383447')   # moonlit edge (right)
    d.rectangle([x + w // 2 - 3, top, x + w // 2, bottom], fill='#1a1822')
    d.rectangle([x + w // 2 - 1, top, x + w // 2, bottom], fill='#3f3b52')   # rim from the moon
    # base
    d.rectangle([x - w // 2 - 4, bottom - 9, x + w // 2 + 4, bottom], fill='#2c293a')
    d.line([(x - w // 2 - 4, bottom - 9), (x + w // 2 + 4, bottom - 9)], fill='#4a4660')
    if broken:
        pts = [(x - w // 2, top)]
        for i in range(5):
            pts.append((x - w // 2 + (i + 1) * w / 5, top - rnd.randint(-2, 7)))
        pts += [(x + w // 2, top + 6), (x - w // 2, top + 6)]
        d.polygon(pts, fill='#25222f')
        d.line(pts[:6], fill='#4a4660')
    else:
        d.rectangle([x - w // 2 - 5, top - 8, x + w // 2 + 5, top], fill='#2e2b3c')
        d.line([(x - w // 2 - 5, top - 8), (x + w // 2 + 5, top - 8)], fill='#57526e')
    # cracks and moss
    for _ in range(3):
        cy = rnd.randint(top + 10, bottom - 14)
        cx = rnd.randint(x - w // 2 + 2, x + w // 2 - 2)
        d.line([(cx, cy), (cx + rnd.randint(-3, 3), cy + rnd.randint(4, 9))], fill='#14131b')
    for _ in range(6):
        d.point((rnd.randint(x - w // 2, x + w // 2), rnd.randint(bottom - 30, bottom - 8)), fill=rnd.choice(['#2b3d2a', '#24361f']))


def temple() -> Image.Image:
    rnd = random.Random(17)
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # far mountains behind the walls
    for base, col, amp, seed in ((196, '#14132a', 46, 3), (210, '#191832', 30, 5)):
        r2 = random.Random(seed)
        pts = [(0, H)]
        x, y = 0, base - r2.randint(0, amp)
        while x <= W:
            pts.append((x, y))
            x += r2.randint(14, 34)
            y = max(base - amp - 10, min(base + 4, y + r2.randint(-16, 16)))
        pts += [(W, H)]
        d.polygon(pts, fill=col)
        # moonlit ridges
        for (x0, y0), (x1, y1) in zip(pts[1:-2], pts[2:-1]):
            if y1 < y0:
                d.line([(x0, y0), (x1, y1)], fill=lighten(col, 12))
    # back wall: ruined top edge
    wall_top = 172
    bricks(d, 0, wall_top, W, FLOOR_Y, rnd, ['#211f2d', '#24222f', '#1f1d2a', '#282535', '#1c1a26'], bw=20, bh=9)
    # bite the wall top into a ruined skyline
    x = 0
    while x < W:
        w = rnd.randint(10, 40)
        drop = rnd.choice([0, 0, 4, 9, 14, 20])
        if drop:
            d.rectangle([x, wall_top, x + w, wall_top + drop], fill=(0, 0, 0, 0))
        d.line([(x, wall_top + drop), (x + w, wall_top + drop)], fill='#45415a')
        x += w
    # the central portal: two pylons and a pointed arch framing the sky above the altar
    px0, px1, ptop = 252, 388, 62
    for cx in (px0, px1):
        d.rectangle([cx - 12, ptop + 20, cx + 12, FLOOR_Y], fill='#26232f')
        d.rectangle([cx - 12, ptop + 20, cx - 10, FLOOR_Y], fill='#3c3850')
        d.rectangle([cx + 10, ptop + 20, cx + 12, FLOOR_Y], fill='#1a1822')
        for yy in range(ptop + 30, FLOOR_Y, 14):
            d.line([(cx - 12, yy), (cx + 12, yy)], fill='#1b1924')
        d.rectangle([cx - 16, ptop + 12, cx + 16, ptop + 20], fill='#302d3e')
        d.line([(cx - 16, ptop + 12), (cx + 16, ptop + 12)], fill='#57526e')
    # pointed (gothic) arch: two circular arcs, each centred on the opposite pylon, meeting at the apex
    cx_mid = (px0 + px1) / 2
    R = px1 - px0
    base_y = ptop + 14
    for side in (-1, 1):
        ocx = px1 if side < 0 else px0
        pts_o = []
        for k in range(0, 31):
            th = math.radians(k / 30 * 60)
            pts_o.append((ocx + side * R * math.cos(th), base_y - R * math.sin(th) * 0.55))
        for (x0, y0), (x1, y1) in zip(pts_o, pts_o[1:]):
            d.line([(x0, y0), (x1, y1)], fill='#2b2838', width=10)
        for (x0, y0), (x1, y1) in zip(pts_o, pts_o[1:]):
            d.line([(x0, y0 - 5), (x1, y1 - 5)], fill='#4e4966', width=1)
            d.line([(x0, y0 + 4), (x1, y1 + 4)], fill='#1a1822', width=1)
    apex = int(base_y - R * math.sin(math.radians(60)) * 0.55)
    # keystone with a soul-rune
    ky = apex - 6
    d.polygon([(cx_mid - 7, ky - 2), (cx_mid + 7, ky - 2), (cx_mid + 5, ky + 12), (cx_mid - 5, ky + 12)], fill='#34304a')
    d.line([(cx_mid, ky + 1), (cx_mid, ky + 9)], fill='#4fd6e0')
    d.line([(cx_mid - 3, ky + 4), (cx_mid + 3, ky + 4)], fill='#4fd6e0')
    # colonnade in front of the wall
    for x, top, w in ((30, 64, 26), (100, 96, 22), (206, 120, 18), (434, 116, 18), (540, 90, 22), (612, 56, 26)):
        column(d, x, top, FLOOR_Y + 2, w, rnd, broken=x not in (30, 612))
    # skirting where wall meets floor
    d.rectangle([0, FLOOR_Y - 5, W, FLOOR_Y], fill='#2e2b3a')
    d.line([(0, FLOOR_Y - 5), (W, FLOOR_Y - 5)], fill='#4a4658')
    # floor
    floor = Image.new('RGB', (W, H), '#000000')
    stone_floor(floor, rnd, top=FLOOR_Y, cols=('#1f1d29', '#23212e', '#1c1a25', '#272533'))
    fl = np.array(floor)
    a = np.array(im)
    a[FLOOR_Y:, :, :3] = fl[FLOOR_Y:]
    a[FLOOR_Y:, :, 3] = 255
    im = Image.fromarray(a)
    d = ImageDraw.Draw(im)
    # the dais: an inlaid flattened circle around the altar, with spokes and rune studs
    cx, cy = ALTAR_X, 286
    for rx, ry, c, w in ((214, 58, '#14131c', 3), (210, 56, '#3a3550', 1), (196, 51, '#2c283d', 1), (150, 38, '#332f46', 1)):
        d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], outline=c, width=w)
    for k in range(16):
        a_ = k / 16 * math.tau
        x0, y0 = cx + math.cos(a_) * 152, cy + math.sin(a_) * 39
        x1, y1 = cx + math.cos(a_) * 194, cy + math.sin(a_) * 50
        d.line([(x0, y0), (x1, y1)], fill='#2a2639')
        xm, ym = cx + math.cos(a_ + 0.2) * 202, cy + math.sin(a_ + 0.2) * 53
        d.point((xm, ym), fill='#2f8b95')
    # tall iron braziers at the front corners (flames are animated in-engine)
    for bx in (40, 600):
        by = 318
        d.line([(bx, by - 50), (bx, by)], fill='#14121a', width=3)
        d.line([(bx - 9, by), (bx, by - 18), (bx + 9, by)], fill='#14121a', width=2)
        d.polygon([(bx - 11, by - 56), (bx + 11, by - 56), (bx + 6, by - 48), (bx - 6, by - 48)], fill='#2c2936')
        d.line([(bx - 11, by - 56), (bx + 11, by - 56)], fill='#5d5873')
        d.ellipse([bx - 9, by - 59, bx + 9, by - 54], fill='#ff8a3a')
        d.ellipse([bx - 6, by - 58, bx + 6, by - 55], fill='#ffd27a')
    # light: moon from the upper right on the wall tops, braziers, soul glow on the dais
    arr = np.array(im).astype(np.float32)
    op = (arr[:, :, 3] > 0).astype(np.float32)
    light(arr, 40, 262, 110, '#ff8a3a', 0.65, mask=op)
    light(arr, 600, 262, 110, '#ff8a3a', 0.65, mask=op)
    light(arr, 40, 318, 120, '#ff8a3a', 0.35, sy=0.35, mask=op)
    light(arr, 600, 318, 120, '#ff8a3a', 0.35, sy=0.35, mask=op)
    light(arr, ALTAR_X, 288, 230, '#4fd6e0', 0.22, sy=0.3, mask=op)
    light(arr, 420, 140, 260, '#5a6a9a', 0.18, mask=op)
    # vignette into the bottom corners
    ys, xs = np.mgrid[0:H, 0:W]
    vig = np.clip((np.abs(xs - 320) / 320) ** 2 * 0.55 + np.clip((ys - 310) / 50, 0, 1) * 0.35, 0, 0.75)
    vm = (vig > BAYER[ys % 4, xs % 4] * 1.2) & (arr[:, :, 3] > 0)
    arr[vm, :3] *= 0.7
    im = Image.fromarray(arr.astype(np.uint8))
    d = ImageDraw.Draw(im)
    for _ in range(30):
        x, y = rnd.randrange(W), rnd.randint(FLOOR_Y + 4, H - 2)
        d.point((x, y), fill=rnd.choice(['#3e3b4c', '#2b3d2a']))
    return im


# ------------------------------------------------------------------ altar
RUNE_LINES = [
    [((1, 0), (1, 8)), ((1, 2), (4, 0)), ((1, 4), (4, 2))],
    [((1, 0), (1, 8)), ((1, 0), (4, 3)), ((4, 3), (4, 8))],
    [((1, 0), (1, 8)), ((1, 2), (4, 4)), ((4, 4), (1, 6))],
    [((2, 0), (2, 8)), ((0, 2), (2, 0)), ((2, 0), (4, 2)), ((0, 5), (2, 3)), ((2, 3), (4, 5))],
    [((0, 0), (0, 8)), ((4, 0), (4, 8)), ((0, 2), (4, 6))],
    [((2, 0), (2, 8)), ((0, 3), (4, 5))],
    [((0, 0), (4, 8)), ((4, 0), (0, 8))],
    [((2, 0), (0, 4)), ((0, 4), (2, 8)), ((2, 8), (4, 4)), ((4, 4), (2, 0))],
]
RW, RH = 7, 11   # rune cell


def rune_mask(i) -> np.ndarray:
    im = Image.new('1', (RW, RH), 0)
    d = ImageDraw.Draw(im)
    for a, b in RUNE_LINES[i]:
        d.line([(a[0] + 1, a[1] + 1), (b[0] + 1, b[1] + 1)], fill=1)
    return np.array(im, bool)


def ell(cx, cy, rx, ry):
    ys, xs = np.mgrid[0:AH, 0:AW]
    return ((xs - cx) / rx) ** 2 + ((ys - cy) / ry) ** 2 <= 1


AW, AH = 184, 86
A_CX, A_TOP = 92, 24            # top surface centre in the altar image (= world ALTAR_X, ALTAR_TOP)


def altar():
    """round altar drum on a wide step, carved with 8 runes on its front face"""
    stone = [hex2rgb(c) for c in ('#1b1923', '#2a2735', '#3b3749', '#504b62', '#6c6682', '#8e88a6')]
    img = np.zeros((AH, AW, 3), np.float32)
    alpha = np.zeros((AH, AW), bool)
    ys, xs = np.mgrid[0:AH, 0:AW]

    def drum(cy_top, rx, ry, hgt, base_tone):
        # side band (front half) with cylindrical shading lit from the upper left
        side = ((ell(A_CX, cy_top + hgt, rx, ry)) | ((np.abs(xs - A_CX) <= rx) & (ys >= cy_top) & (ys <= cy_top + hgt))) & ~ell(A_CX, cy_top, rx, ry)
        side &= ys >= cy_top - 1
        u = np.clip((xs - A_CX) / rx, -1, 1)
        shade = base_tone + 1.2 * (-u) - 0.5 * np.clip((ys - cy_top) / max(1, hgt + ry), 0, 1)
        q = np.clip(np.floor(shade + BAYER[ys % 4, xs % 4] * 0.9), 0, 5).astype(int)
        for k in range(6):
            m = side & (q == k)
            img[m] = stone[k]
        alpha[side] = True
        # vertical block joints
        for ang in range(15, 180, 22):
            jx = A_CX + rx * math.cos(math.radians(ang + 3))
            m = side & (np.abs(xs - round(jx)) < 0.5)
            img[m] = stone[max(0, int(base_tone) - 2)]
        # top face
        top = ell(A_CX, cy_top, rx, ry)
        tq = np.clip(np.floor(base_tone + 1.4 - 0.7 * u + BAYER[ys % 4, xs % 4] * 0.8), 0, 5).astype(int)
        for k in range(6):
            img[top & (tq == k)] = stone[k]
        alpha[top] = True
        rim = top & ~ell(A_CX, cy_top, rx - 1, ry - 1) & (ys < cy_top)
        img[rim] = stone[5]
        return top

    drum(52, 88, 20, 9, 2.2)           # wide low step
    top = drum(A_TOP, 60, 15, 24, 2.6)  # the altar drum
    # carved rings and a seal on the top face
    for rx, ry, k in ((50, 12.2, 1), (36, 8.8, 1)):
        ring = ell(A_CX, A_TOP, rx, ry) & ~ell(A_CX, A_TOP, rx - 1, ry - 0.8)
        img[ring & top] = stone[k]
    for k in range(8):
        a = k / 8 * math.tau
        x, y = A_CX + math.cos(a) * 43, A_TOP + math.sin(a) * 10.5
        img[int(round(y)), int(round(x))] = stone[1]
    # crack across the step
    rnd = random.Random(5)
    x, y = 30, 58
    for _ in range(9):
        nx, ny = x + rnd.randint(2, 4), y + rnd.randint(-1, 1)
        for t in np.linspace(0, 1, 6):
            px, py = int(round(x + (nx - x) * t)), int(round(y + (ny - y) * t))
            if alpha[py, px]:
                img[py, px] = stone[0]
        x, y = nx, ny
    # runes: carved into the front face of the drum (8 sockets spread across the visible half)
    runes = []
    for i in range(8):
        ang = 160 - i * (140 / 7)          # left -> right
        rx_ = A_CX + 60 * math.cos(math.radians(ang)) * 0.86
        ry_ = A_TOP + 15 * math.sin(math.radians(ang)) * 0.86 + 11
        m = rune_mask(i)
        x0, y0 = int(round(rx_ - RW / 2)), int(round(ry_ - RH / 2))
        sub = (slice(y0, y0 + RH), slice(x0, x0 + RW))
        img[sub][m] = stone[0]
        # chiselled highlight on the lower-right of each stroke
        hl = np.zeros_like(m)
        hl[1:, 1:] = m[:-1, :-1]
        img[sub][hl & ~m] = stone[4]
        runes.append([x0 + RW / 2 - A_CX, y0 + RH / 2 - A_TOP])
    # outline
    out = dilate8(alpha) & ~alpha
    img[out] = OUTLINE
    alpha |= out
    a = np.dstack([img.astype(np.uint8), alpha.astype(np.uint8) * 255])
    return Image.fromarray(a, 'RGBA'), runes


def rune_sheet():
    """8 rune glyphs, white on transparent, drawn ADD + tinted when a rune lights"""
    sheet = np.zeros((RH, RW * 8, 4), np.uint8)
    for i in range(8):
        m = rune_mask(i)
        sheet[:, i * RW:(i + 1) * RW][m] = (255, 255, 255, 255)
    return Image.fromarray(sheet, 'RGBA')


# ------------------------------------------------------------------ god-knight statue (shared rig, in stone)
RAMPS['statue'] = ['#22202a', '#3a3746', '#5a5668', '#8a849a']
RAMPS['statue_lt'] = ['#2c2a36', '#4a4658', '#6e6a80', '#a8a2b8']
RAMPS['statue_gd'] = ['#3a2f22', '#5e4c34', '#86704c', '#b49c6c']   # worn gilding


def statue():
    S = 2.9
    cell = 300
    spec = Spec(armor='statue', trim='statue_gd', cloth='statue', under='statue', helm='winged', weapon='greatsword',
                blade='statue_lt', style='melee2h', build='normal', cape=True, cape_len=6, wings='statue_lt',
                tabard=True, tab_cloth='statue_lt', tab_len=12, tab_trim=True, emblem='sun', pauldron='layered',
                paul=5.5, glow='cyan', eyes='cyan')
    rig = Rig(spec, S=S, cell=cell, x0=cell * 0.55, y0=cell - 6 * S)
    b = base_pose(spec)
    # standing guard: both hands on the pommel, greatsword planted point-down, head bowed a little
    pose = dict(b, fh=(9, 5.5), wa=90, lean=2, tilt=10, ff=(6, 0), bf=(-6, 0), cape=0.5, drop=0)
    white = RAMPS['white']
    RAMPS['white'] = RAMPS['statue_lt']        # winged helm feathers are carved stone too
    try:
        base = rig.draw(dict(pose, charge=False))
        lit = rig.draw(dict(pose, charge=True))
    finally:
        RAMPS['white'] = white
    a0, a1 = np.array(base), np.array(lit)
    gl = [hex2rgb(c) for c in GLOW['cyan']]
    gmask = np.zeros(a1.shape[:2], bool)
    for c in gl:
        gmask |= (a1[:, :, 0] == c[0]) & (a1[:, :, 1] == c[1]) & (a1[:, :, 2] == c[2]) & (a1[:, :, 3] > 0)
    # the dormant statue: eyes and blade rune are dark grooves
    em = gmask & (a0[:, :, 3] > 0)
    for c in gl:
        m = (a0[:, :, 0] == c[0]) & (a0[:, :, 1] == c[1]) & (a0[:, :, 2] == c[2])
        a0[m, :3] = hex2rgb('#1b1924')
    # weathering: cracks and moss on the stone
    rnd = random.Random(9)
    op = a0[:, :, 3] > 0
    yy, xx = np.nonzero(op)
    for _ in range(26):
        i = rnd.randrange(len(yy))
        y, x = yy[i], xx[i]
        for _ in range(rnd.randint(2, 6)):
            if 0 <= y < cell and 0 <= x < cell and op[y, x] and tuple(a0[y, x, :3]) != OUTLINE:
                a0[y, x, :3] = (a0[y, x, :3] * 0.55).astype(np.uint8)
            y += 1
            x += rnd.choice((-1, 0, 0, 1))
    for _ in range(90):
        i = rnd.randrange(len(yy))
        y, x = yy[i], xx[i]
        if y > cell * 0.55 and tuple(a0[y, x, :3]) != OUTLINE:
            a0[y, x, :3] = hex2rgb(rnd.choice(['#2b3d2a', '#33482d', '#24361f']))
    # crop
    ys, xs = np.nonzero(a1[:, :, 3])
    x0, x1, y0, y1 = xs.min() - 1, xs.max() + 2, ys.min() - 1, ys.max() + 2
    feet = (rig.x0, rig.y0 + 2 * S)
    img = Image.fromarray(a0[y0:y1, x0:x1])
    g = np.zeros((y1 - y0, x1 - x0, 4), np.uint8)
    g[gmask[y0:y1, x0:x1]] = (255, 255, 255, 255)
    # pedestal under the feet
    ped_w, ped_h = 80, 28
    fx, fy = feet[0] - x0, feet[1] - y0
    Wt = max(img.width, int(fx + ped_w / 2 + 4))
    Ht = int(fy + ped_h)
    full = Image.new('RGBA', (Wt, Ht), (0, 0, 0, 0))
    d = ImageDraw.Draw(full)
    px0, px1 = fx - ped_w / 2, fx + ped_w / 2
    d.rectangle([px0, fy - 2, px1, fy + ped_h - 10], fill='#2a2735')
    d.rectangle([px0, fy - 2, px1, fy + 1], fill='#57526e')
    d.rectangle([px0 - 6, fy + ped_h - 10, px1 + 6, fy + ped_h - 1], fill='#24212f')
    d.rectangle([px0 - 6, fy + ped_h - 10, px1 + 6, fy + ped_h - 8], fill='#4a4660')
    d.rectangle([px0, fy + 2, px0 + 3, fy + ped_h - 10], fill='#3c3850')
    d.rectangle([px1 - 4, fy + 2, px1, fy + ped_h - 10], fill='#1d1b26')
    # carved panel with a soul rune on the pedestal face
    d.rectangle([fx - 18, fy + 6, fx + 18, fy + ped_h - 14], outline='#1d1b26')
    d.line([(fx, fy + 8), (fx, fy + ped_h - 16)], fill='#1d1b26')
    d.line([(fx - 4, fy + 10), (fx + 4, fy + 10)], fill='#1d1b26')
    full.alpha_composite(img, (0, 0))
    fa = np.array(full)
    al = fa[:, :, 3] > 0
    out = dilate8(al) & ~al
    fa[out] = (*OUTLINE, 255)
    full = Image.fromarray(fa)
    gfull = Image.new('RGBA', full.size, (0, 0, 0, 0))
    gfull.paste(Image.fromarray(g), (0, 0))
    # anchor = feet point (centre of the pedestal top)
    return full, gfull, [fx / full.width, (fy + ped_h - 1) / full.height], [fx, fy]


# ------------------------------------------------------------------ soul stone + central crystal
def gem(w, h, g, cols):
    """faceted gem: point top, girdle at row g, point bottom. cols = deep, dark, mid, light, highlight"""
    C = [np.array(hex2rgb(c)) for c in cols]
    a = np.zeros((h + 2, w + 2, 4), np.uint8)
    cx = (w + 1) / 2
    hw = w / 2
    for y in range(h):
        half = hw * (y + 0.5) / g if y < g else hw * (h - y - 0.5) / (h - g)
        for x in range(w):
            dx = x + 0.5 - w / 2
            if abs(dx) > half:
                continue
            upper = y < g
            if abs(dx) < 0.8:
                c = C[4] if upper or y < g + 2 else C[3]
            elif dx < 0:
                c = C[3] if upper else C[2]
                if dx < -half + 1.2:
                    c = C[2] if upper else C[1]
            else:
                c = C[2] if upper else C[0]
                if dx > half - 1.2:
                    c = C[1] if upper else C[0]
            a[y + 1, x + 1] = (*c, 255)
    al = a[:, :, 3] > 0
    out = dilate4(al) & ~al
    a[out] = (*OUTLINE, 255)
    return Image.fromarray(a, 'RGBA')


SOUL = ('#10283a', '#1c5a78', '#2fa6c4', '#7fe8f6', '#e6feff')


def soul_stone():
    return gem(11, 17, 7, SOUL)


def crystal():
    big = gem(21, 43, 16, ('#141a3c', '#24407e', '#3c7cc6', '#8ad6ff', '#f0fcff'))
    side = gem(9, 21, 8, SOUL)
    W2, H2 = big.width + 14, big.height + 4
    im = Image.new('RGBA', (W2, H2), (0, 0, 0, 0))
    im.alpha_composite(side.rotate(18, expand=True, resample=Image.NEAREST), (0, 18))
    im.alpha_composite(side.rotate(-14, expand=True, resample=Image.NEAREST).transpose(Image.FLIP_LEFT_RIGHT), (W2 - side.width - 4, 16))
    im.alpha_composite(big, (7, 0))
    return im


# ------------------------------------------------------------------ storm clouds (pixel, greyscale, tinted in-engine)
def cloud(seed, w=420, h=120):
    rnd = random.Random(seed)
    m = np.zeros((h, w), np.float32)
    ys, xs = np.mgrid[0:h, 0:w]
    lit = np.zeros((h, w), np.float32)
    for _ in range(46):
        cx = rnd.uniform(20, w - 20)
        edge = min(cx, w - cx) / (w / 2)
        r = rnd.uniform(14, 34) * (0.55 + 0.45 * edge)
        cy = h * 0.62 - rnd.uniform(0, 34) * edge
        dd = ((xs - cx) / r) ** 2 + ((ys - cy) / (r * 0.72)) ** 2
        inside = dd <= 1
        m = np.maximum(m, inside.astype(np.float32))
        # puffs are lit on top
        lit = np.maximum(lit, np.where(inside, np.clip(1 - (ys - (cy - r * 0.72)) / (r * 1.1), 0, 1), 0))
    m[int(h * 0.78):] *= 0   # flat-ish underside
    under = (ys > h * 0.62) & (m > 0)
    al = m > 0
    v = 0.35 + 0.65 * lit
    v[under] *= 0.75
    q = np.clip(np.floor(v * 4 + BAYER[ys % 4, xs % 4] * 0.9), 0, 4) / 4
    g = (70 + q * 185).astype(np.uint8)
    # ragged dithered underside edge
    rag = (ys > h * 0.70) & (BAYER[ys % 4, xs % 4] > 0.5)
    al &= ~rag
    a = np.dstack([g, g, g, al.astype(np.uint8) * 255])
    return Image.fromarray(a, 'RGBA')


# ------------------------------------------------------------------ soft light (greyscale, additive)
def bolt(seed, w=176, h=360):
    """forked lightning: crisp white core with bloom; strike point at the bottom centre"""
    rnd = random.Random(seed)
    m = Mask(w, h)
    br = Mask(w, h)
    x, y = w / 2 + rnd.uniform(-40, 40), 0.0
    pts = [(x, y)]
    while y < h - 6:
        y += rnd.uniform(10, 24)
        t = y / h
        x += rnd.uniform(-14, 14) * (1 - t) + (w / 2 - x) * 0.25 * t
        pts.append((x, min(y, h - 4)))
    pts[-1] = (w / 2, h - 3)
    m.stroke(pts, 1.4, 3.6)
    for _ in range(4):
        i = rnd.randrange(1, len(pts) - 3)
        bx, by = pts[i]
        side = rnd.choice((-1, 1))
        bp = [(bx, by)]
        for k in range(rnd.randint(2, 5)):
            bx += side * rnd.uniform(6, 16)
            by += rnd.uniform(8, 18)
            bp.append((bx, by))
        br.stroke(bp, 1.6, 0.4)
    core = m.get() * 1.5 + br.get() * 0.9
    I = bloom(core, ((1.5, 0.8), (5, 0.5), (16, 0.35)))
    return I


def cone(w=200, h=360):
    """spotlight from the sky: narrow at the top, wide at the bottom, soft edges, brighter at its heart"""
    x, y = grid(w, h)
    yy = (y + h / 2) / h
    half = 10 + 80 * yy
    edge = np.clip(1 - np.abs(x) / half, 0, 1)
    I = edge ** 1.4 * (0.35 + 0.9 * yy) * 0.9
    I += np.exp(-(x / (3 + 10 * yy)) ** 2) * 0.6 * (0.3 + yy)          # bright shaft core
    I *= np.clip(yy * 6, 0, 1)                                          # fade in from the top edge
    # dust bands drifting in the shaft
    I *= 0.85 + 0.15 * np.sin(yy * 40 + x * 0.08)
    return I


def shock():
    """shockwave: sharp bright leading rim with a soft trailing fill inside"""
    x, y = grid(256, 256)
    r = np.hypot(x, y)
    rim = np.exp(-((r - 116) / 2.6) ** 2) * 2.0
    trail = np.clip((r - 60) / 56, 0, 1) ** 2 * (r < 116) * 0.55
    return rim + blur(trail, 3) + np.exp(-((r - 112) / 9) ** 2) * 0.5


def rays():
    """god rays fanning down from the top centre"""
    w, h = 256, 256
    x, y = grid(w, h)
    yy = (y + h / 2) / h
    a = np.arctan2(x, (y + h / 2) + 1)
    rnd = np.random.default_rng(3)
    I = np.zeros_like(x)
    for k in range(9):
        c = rnd.uniform(-0.75, 0.75)
        wdt = rnd.uniform(0.02, 0.06)
        I += np.exp(-((a - c) / wdt) ** 2) * rnd.uniform(0.4, 1.0)
    I *= np.clip(1 - yy, 0, 1) ** 0.7 * np.clip(yy * 5, 0, 1)
    return I


def vignette(w=320, h=180):
    x, y = grid(w, h)
    d = np.hypot(x / (w / 2), y / (h / 2))
    a = np.clip((d - 0.45) / 0.75, 0, 1) ** 1.6
    out = np.zeros((h, w, 4), np.uint8)
    out[:, :, 3] = (a * 255).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


def save_soft(name, I, k=1.6):
    I = fade_border(I, 4)
    im = Image.fromarray(tone(I, (1, 1, 1), k)[..., 0], 'L')
    im.save(os.path.join(OUT, f'{name}.png'), optimize=True)
    return im


def main():
    os.makedirs(OUT, exist_ok=True)
    save_indexed(sky(), os.path.join(OUT, 'sky.png'))
    save_indexed(temple(), os.path.join(OUT, 'temple.png'))
    al, runes = altar()
    save_indexed(al, os.path.join(OUT, 'altar.png'))
    rune_sheet().save(os.path.join(OUT, 'runes.png'), optimize=True)
    st, sg, origin, feet = statue()
    save_indexed(st, os.path.join(OUT, 'statue.png'))
    sg.save(os.path.join(OUT, 'statue_glow.png'), optimize=True)
    soul_stone().save(os.path.join(OUT, 'stone.png'), optimize=True)
    crystal().save(os.path.join(OUT, 'crystal.png'), optimize=True)
    for i in range(2):
        cloud(11 + i * 7).save(os.path.join(OUT, f'cloud{i}.png'), optimize=True)
    for i in range(3):
        save_soft(f'bolt{i}', bolt(100 + i * 13))
    save_soft('cone', cone())
    save_soft('shock', shock())
    save_soft('rays', rays(), 1.4)
    vignette().save(os.path.join(OUT, 'vignette.png'), optimize=True)
    meta = {
        'altar': {'x': ALTAR_X, 'y': ALTAR_TOP, 'origin': [A_CX / AW, A_TOP / AH], 'runes': runes, 'rune': [RW, RH]},
        'statues': {'x': list(STATUE_X), 'y': STATUE_FEET, 'origin': origin, 'size': [st.width, st.height]},
        'floor': FLOOR_Y,
    }
    with open(os.path.join(OUT, 'summon.json'), 'w') as fh:
        json.dump(meta, fh, indent=1)
    total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print(f'summon art: {len(os.listdir(OUT))} files, {total / 1024:.0f} KB')
    if '--preview' in sys.argv:
        preview(al, st)


def preview(al, st):
    """flat composite of the idle scene (what SummonScene builds) for a quick look"""
    im = Image.open(os.path.join(OUT, 'sky.png')).convert('RGBA')
    im.alpha_composite(Image.open(os.path.join(OUT, 'temple.png')).convert('RGBA'))
    ox, oy = STATUE_X, STATUE_FEET
    meta = json.load(open(os.path.join(OUT, 'summon.json')))
    o = meta['statues']['origin']
    for i, x in enumerate(STATUE_X):
        s = st if i == 0 else st.transpose(Image.FLIP_LEFT_RIGHT)
        oxp = o[0] if i == 0 else 1 - o[0]
        im.alpha_composite(s, (int(x - oxp * s.width), int(oy - o[1] * s.height)))
    im.alpha_composite(al, (ALTAR_X - A_CX, ALTAR_TOP - A_TOP))
    cr = Image.open(os.path.join(OUT, 'crystal.png'))
    im.alpha_composite(cr, (ALTAR_X - cr.width // 2, 150))
    stn = Image.open(os.path.join(OUT, 'stone.png'))
    for k in range(7):
        a = k / 7 * math.tau
        im.alpha_composite(stn, (int(ALTAR_X + math.cos(a) * 128 - 6), int(244 + math.sin(a) * 30 - 8)))
    im.convert('RGB').resize((1280, 720), Image.NEAREST).save('/tmp/claude-0/s/799442478107/scratchpad/summon/art_prev.png')


if __name__ == '__main__':
    main()
