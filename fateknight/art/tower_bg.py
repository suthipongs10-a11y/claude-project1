"""Tower battle backdrops (640x360): the fight happens *inside / on top of* the Soulspire.

tower_hall(seed)  floors 1-4: stone hall, arched windows onto the night forest far below,
                  pillars with braziers, glowing soul-runes, creeping roots (Whispering Woods floors)
tower_top(seed)   floor 5 (boss): open roof with crenellated parapet, rune circle, sky and clouds

Same pixel language as background.py: flat ramps + 4x4 Bayer dithering, light from torches is
added as dithered falloff so it stays crisp at zoom 2.
"""
from __future__ import annotations

import math
import random

import numpy as np
from PIL import Image, ImageDraw

from background import BAYER, H, W, gradient, tree
from pixel import hex2rgb

FLOOR_Y = 224  # wall/floor seam; units stand at y 238-330


def rgb(h): return np.array(hex2rgb(h), np.float32)


def glow(arr: np.ndarray, cx, cy, r, col, k=0.6, sy=1.0):
    """additive dithered light pool"""
    ys, xs = np.mgrid[0:H, 0:W]
    d = np.sqrt(((xs - cx) / r) ** 2 + ((ys - cy) / (r * sy)) ** 2)
    f = np.clip(1 - d, 0, 1) ** 1.6 * k
    # quantise to 4 steps with dithering for a pixel-art falloff
    q = np.floor(f * 4 + BAYER[ys % 4, xs % 4]) / 4
    arr[:] = np.clip(arr + q[..., None] * rgb(col)[None, None, :] * 0.55, 0, 255)


def shade(arr: np.ndarray, mask: np.ndarray, k: float):
    arr[mask] = arr[mask] * k


def bricks(d: ImageDraw.ImageDraw, x0, y0, x1, y1, rnd, cols, bw=22, bh=10, mortar='#0f0e17'):
    d.rectangle([x0, y0, x1, y1], fill=mortar)
    row = 0
    y = y0
    while y < y1:
        off = (bw // 2) * (row % 2)
        x = x0 - off
        while x < x1:
            c = rnd.choice(cols)
            d.rectangle([max(x0, x + 1), y + 1, min(x1, x + bw - 1), min(y1, y + bh - 1)], fill=c)
            # top-left bevel
            d.line([(max(x0, x + 1), y + 1), (min(x1, x + bw - 2), y + 1)], fill=lighten(c, 14))
            if rnd.random() < 0.08:  # chipped brick
                cx = rnd.randint(x + 3, x + bw - 4)
                d.line([(cx, y + 2), (cx + rnd.randint(-2, 2), y + bh - 2)], fill=mortar)
            x += bw
        y += bh
        row += 1


def lighten(h, n):
    r, g, b = hex2rgb(h)
    return '#%02x%02x%02x' % (min(255, r + n), min(255, g + n), min(255, b + n))


def night_view(w, h, seed, moon=True) -> Image.Image:
    """what you see through a window: sky, moon, the forest canopy far below in fog"""
    rnd = random.Random(seed)
    sky = gradient([(0, '#0a0a18'), (0.5, '#141a30'), (1.0, '#223844')])
    im = Image.fromarray(sky).resize((W, H)).crop((0, 0, w, h)) if False else Image.fromarray(sky)
    im = im.crop((0, 0, w, h))
    d = ImageDraw.Draw(im)
    for _ in range(w * h // 140):
        d.point((rnd.randrange(w), rnd.randrange(int(h * 0.6))), fill=rnd.choice(['#5a6b8a', '#8ea3b8', '#3c4660', '#c8d6ee']))
    if moon:
        mx, my = w * 0.66, h * 0.24
        d.ellipse([mx - 13, my - 13, mx + 13, my + 13], fill='#2a3d4c')
        d.ellipse([mx - 10, my - 10, mx + 10, my + 10], fill='#c9e3dc')
        d.ellipse([mx - 5, my - 9, mx + 13, my + 9], fill='#2a3d4c')
    # far canopy, seen from high above: tiny tree tips in layered bands with fog
    for base, col, hh in ((h * 0.72, '#16222a', 10), (h * 0.84, '#101a20', 14), (h * 0.98, '#0b1216', 18)):
        x = rnd.randint(-6, 0)
        while x < w + 6:
            tree(d, x, base + rnd.randint(-2, 2), rnd.randint(hh - 4, hh + 4), rnd.randint(6, 11), col, rnd)
            x += rnd.randint(4, 9)
        arr = np.array(im).astype(np.float32)
        ys, xs = np.mgrid[0:h, 0:w]
        band = np.clip(1 - np.abs(ys - (base - 4)) / 8.0, 0, 1) * 0.5
        fog = band > BAYER[ys % 4, xs % 4]
        arr[fog] = arr[fog] * 0.55 + rgb('#3a5458') * 0.45
        im = Image.fromarray(arr.astype(np.uint8))
        d = ImageDraw.Draw(im)
    return im


def arch_mask(w, h):
    m = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(m)
    r = w // 2
    d.rectangle([0, r, w - 1, h - 1], fill=255)
    d.ellipse([0, 0, w - 1, 2 * r], fill=255)
    return m


def stone_floor(im: Image.Image, rnd, top=FLOOR_Y, cols=('#201e2a', '#24222f', '#1d1b27', '#282634'), vx=320, vy=-260):
    """perspective flagstones: rows grow toward the viewer, joints converge to a vanishing point"""
    d = ImageDraw.Draw(im)
    d.rectangle([0, top, W, H], fill='#14131c')
    ys = [top]
    hgt = 7
    while ys[-1] < H:
        ys.append(ys[-1] + hgt)
        hgt = int(hgt * 1.22) + 1
    for i in range(len(ys) - 1):
        y0, y1 = ys[i], ys[i + 1]
        # tile width grows with distance from the vanishing point
        k0 = (y0 - vy) / (top - vy)
        tw = 44 * k0
        off = (i % 2) * tw / 2
        x = vx - (math.ceil((vx + off) / tw) + 1) * tw + off
        while x < W + tw:
            # project the tile's top edge (at y0) and bottom edge (at y1) toward the vanishing point
            def px(xx, yy):
                return vx + (xx - vx) * (yy - vy) / (y0 - vy)
            a, b = x, x + tw
            poly = [(px(a, y0) + 1, y0 + 1), (px(b, y0) - 1, y0 + 1), (px(b, y1) - 1, y1 - 1), (px(a, y1) + 1, y1 - 1)]
            c = rnd.choice(cols)
            d.polygon(poly, fill=c)
            d.line([poly[0], poly[1]], fill=lighten(c, 12))
            if rnd.random() < 0.10:
                cx = (poly[0][0] + poly[2][0]) / 2
                d.line([(cx, y0 + 2), (cx + rnd.randint(-6, 6), y1 - 2)], fill='#16151e')
            x += tw
    # moss in the joints near the walls, a few loose pebbles
    for _ in range(70):
        x, y = rnd.randrange(W), rnd.randint(top + 2, H - 2)
        if rnd.random() < 0.5 and 80 < x < W - 80:
            continue
        d.point((x, y), fill=rnd.choice(['#2b3d2a', '#24361f', '#33482d']))
    for _ in range(16):
        x, y = rnd.randrange(W), rnd.randint(top + 8, H - 4)
        d.rectangle([x, y, x + 1, y], fill='#3e3b4c')
        d.point((x, y + 1), fill='#121118')


def brazier(d: ImageDraw.ImageDraw, x, y):
    """iron bowl on a wall bracket with a pixel flame; y = bowl rim"""
    d.rectangle([x - 1, y + 3, x + 1, y + 12], fill='#1b1820')
    d.line([(x - 6, y + 10), (x, y + 6), (x + 6, y + 10)], fill='#1b1820')
    d.polygon([(x - 7, y), (x + 7, y), (x + 4, y + 5), (x - 4, y + 5)], fill='#3a3648')
    d.line([(x - 7, y), (x + 7, y)], fill='#5d5873')
    for c, s in (('#ff5a1e', 1.3), ('#ffa83a', 0.9), ('#fff0a0', 0.45)):
        hh = int(16 * s)
        d.polygon([(x - 6 * s, y), (x + 6 * s, y), (x + 2 * s, y - hh * 0.6), (x, y - hh), (x - 2 * s, y - hh * 0.6)], fill=c)


def pillar(d: ImageDraw.ImageDraw, x, top, bottom, w=26):
    d.rectangle([x - w // 2, top, x + w // 2, bottom], fill='#24222f')
    d.rectangle([x - w // 2, top, x - w // 2 + 3, bottom], fill='#34313f')  # lit edge
    d.rectangle([x + w // 2 - 4, top, x + w // 2, bottom], fill='#191822')  # shadow edge
    for yy in range(top + 14, bottom, 16):
        d.line([(x - w // 2, yy), (x + w // 2, yy)], fill='#1a1923')
    # capital + base
    d.rectangle([x - w // 2 - 4, top - 6, x + w // 2 + 4, top], fill='#3a3648')
    d.line([(x - w // 2 - 4, top - 6), (x + w // 2 + 4, top - 6)], fill='#5d5873')
    d.rectangle([x - w // 2 - 5, bottom - 8, x + w // 2 + 5, bottom], fill='#2e2b3a')
    d.line([(x - w // 2 - 5, bottom - 8), (x + w // 2 + 5, bottom - 8)], fill='#4a4658')


def roots(d: ImageDraw.ImageDraw, rnd, x, y, length, down=True):
    """creeping vine/root with a few leaves (the forest is swallowing the tower's lower floors)"""
    pts = [(x, y)]
    for _ in range(length):
        x += rnd.randint(-3, 3)
        y += rnd.randint(3, 6) if down else -rnd.randint(3, 6)
        pts.append((x, y))
    d.line(pts, fill='#1d2a1c', width=2)
    d.line(pts, fill='#2b3d2a', width=1)
    for px, py in pts[1::2]:
        if rnd.random() < 0.6:
            s = rnd.choice((-1, 1))
            d.polygon([(px, py), (px + 4 * s, py - 2), (px + 5 * s, py + 1)], fill=rnd.choice(['#33482d', '#3f5a33', '#24361f']))


def soul_rune(d: ImageDraw.ImageDraw, x, y, rnd):
    """small glowing cyan glyph carved into the wall (the Soulspire's veins)"""
    c = '#4fd6e0'
    k = rnd.randrange(4)
    if k == 0:
        d.line([(x, y - 4), (x, y + 4)], fill=c); d.line([(x - 3, y - 1), (x + 3, y - 1)], fill=c)
    elif k == 1:
        d.polygon([(x, y - 4), (x + 3, y), (x, y + 4), (x - 3, y)], outline=c)
    elif k == 2:
        d.line([(x - 3, y - 3), (x + 3, y + 3)], fill=c); d.line([(x + 3, y - 3), (x - 3, y + 3)], fill=c)
    else:
        d.ellipse([x - 3, y - 3, x + 3, y + 3], outline=c); d.point((x, y), fill='#bdf8ff')


def tower_hall(seed=11, deep=False) -> Image.Image:
    """deep=True: floors 6-9, the forest has swallowed the hall (more roots, moss, poison-green light)"""
    rnd = random.Random(seed)
    im = Image.new('RGB', (W, H), '#0e0d15')
    d = ImageDraw.Draw(im)
    wall_cols = ['#1f2427', '#222a2a', '#1c2123', '#25302d', '#1a1f20'] if deep else ['#232131', '#262435', '#211f2e', '#29273a', '#1f1d2b']
    bricks(d, 0, 0, W, FLOOR_Y, rnd, wall_cols)
    # vertical darkening toward the ceiling (vaulted gloom)
    arr = np.array(im).astype(np.float32)
    ys, xs = np.mgrid[0:H, 0:W]
    dark = np.clip(1 - ys / 150, 0, 1) * 0.75
    m = (dark > BAYER[ys % 4, xs % 4] * 0.9) & (ys < FLOOR_Y)
    arr[m] *= 0.62
    im = Image.fromarray(arr.astype(np.uint8))
    d = ImageDraw.Draw(im)
    # arched windows looking out over the forest far below
    for wx in (180, 460):
        ww, wh, wy = 92, 150, 34
        view = night_view(ww, wh, seed + wx, moon=(wx == 460))
        fr = 9
        im.paste(Image.new('RGB', (ww + 2 * fr, wh + fr), '#34313f'), (wx - ww // 2 - fr, wy - fr), arch_mask(ww + 2 * fr, wh + fr))
        im.paste(Image.new('RGB', (ww + 2 * fr - 4, wh + fr - 2), '#2a2735'), (wx - ww // 2 - fr + 2, wy - fr + 2), arch_mask(ww + 2 * fr - 4, wh + fr - 2))
        im.paste(view, (wx - ww // 2, wy), arch_mask(ww, wh))
        d = ImageDraw.Draw(im)
        # stone frame: outer arch ring of voussoirs
        r = ww // 2
        for t in range(0, 181, 12):
            a = math.radians(180 + t)
            x0, y0 = wx + math.cos(a) * (r + 1), wy + r + math.sin(a) * (r + 1)
            x1, y1 = wx + math.cos(a) * (r + 8), wy + r + math.sin(a) * (r + 8)
            d.line([(x0, y0), (x1, y1)], fill='#17161f', width=2)
        d.arc([wx - r - 8, wy - 8, wx + r + 8, wy + 2 * r + 8], 180, 360, fill='#3a3648', width=2)
        d.arc([wx - r - 1, wy - 1, wx + r + 1, wy + 2 * r + 1], 180, 360, fill='#4a4658', width=1)
        d.rectangle([wx - r - 8, wy + r, wx - r - 1, wy + wh + 2], fill='#2e2b3a')
        d.rectangle([wx + r + 1, wy + r, wx + r + 8, wy + wh + 2], fill='#26232f')
        # mullion + transom bars
        d.rectangle([wx - 1, wy + 6, wx + 1, wy + wh], fill='#14131b')
        d.rectangle([wx - r, wy + 70, wx + r, wy + 71], fill='#14131b')
        # sill
        d.rectangle([wx - r - 12, wy + wh, wx + r + 12, wy + wh + 6], fill='#3a3648')
        d.line([(wx - r - 12, wy + wh), (wx + r + 12, wy + wh)], fill='#5d5873')
        d.rectangle([wx - r - 12, wy + wh + 6, wx + r + 12, wy + wh + 8], fill='#15141c')
    # hanging banner between the windows (soul-cyan sigil on deep violet)
    bx = 320
    d.rectangle([bx - 22, 18, bx + 22, 20], fill='#3a3648')
    d.polygon([(bx - 18, 20), (bx + 18, 20), (bx + 18, 128), (bx, 142), (bx - 18, 128)], fill='#2c1f44')
    d.polygon([(bx - 18, 20), (bx - 14, 20), (bx - 14, 130), (bx - 18, 128)], fill='#3a2a5a')
    d.line([(bx - 18, 30), (bx + 18, 30)], fill='#a37b35')
    d.line([(bx - 18, 120), (bx + 18, 120)], fill='#a37b35')
    d.ellipse([bx - 9, 56, bx + 9, 74], outline='#4fd6e0')
    d.polygon([(bx, 50), (bx + 4, 65), (bx, 82), (bx - 4, 65)], fill='#4fd6e0')
    d.point((bx, 65), fill='#bdf8ff')
    # pillars with braziers
    for px in (40, 320 - 0, 600):
        if px == 320:
            continue
        pillar(d, px, 24, FLOOR_Y + 2)
    for px in (40, 600):
        brazier(d, px, 120)
    # soul runes carved along a band
    for x in range(70, W - 60, 37):
        if any(abs(x - c) < 60 for c in (180, 460)):
            continue
        soul_rune(d, x + rnd.randint(-3, 3), 176 + rnd.randint(-2, 2), rnd)
    # roots spilling down from the ceiling and up from the floor seam
    for x in rnd.sample(range(20, W - 20, 12 if not deep else 6), 9 if not deep else 26):
        roots(d, rnd, x, 0, rnd.randint(5, 14) + (8 if deep else 0), True)
    for x in rnd.sample(range(20, W - 20, 16 if not deep else 8), 6 if not deep else 18):
        roots(d, rnd, x, FLOOR_Y, rnd.randint(3, 6) + (4 if deep else 0), False)
    if deep:
        # moss carpets on sills and the skirting, glowing spore pods
        for _ in range(140):
            x, y = rnd.randrange(W), rnd.choice([FLOOR_Y - 7, FLOOR_Y - 6, 184, 185, rnd.randint(0, FLOOR_Y)])
            d.point((x, y), fill=rnd.choice(['#2b3d2a', '#3f5a33', '#24361f']))
        for _ in range(10):
            x, y = rnd.randrange(30, W - 30), rnd.randint(20, 200)
            d.ellipse([x - 2, y - 2, x + 2, y + 2], fill='#6aa83a'); d.point((x, y), fill='#d0ff90')
    # skirting ledge where wall meets floor
    d.rectangle([0, FLOOR_Y - 6, W, FLOOR_Y], fill='#2e2b3a')
    d.line([(0, FLOOR_Y - 6), (W, FLOOR_Y - 6)], fill='#4a4658')
    stone_floor(im, rnd, cols=('#1d2224', '#20272a', '#1a1f21', '#242c2c') if deep else ('#201e2a', '#24222f', '#1d1b27', '#282634'))
    d = ImageDraw.Draw(im)
    if deep:
        for _ in range(60):  # moss creeping over the flagstones
            x, y = rnd.randrange(W), rnd.randint(FLOOR_Y + 2, H - 2)
            d.line([(x, y), (x + rnd.randint(1, 5), y)], fill=rnd.choice(['#22351c', '#2b3d2a', '#1d2a1c']))
    # moonlight shafts from the windows onto the floor (dithered)
    arr = np.array(im).astype(np.float32)
    for wx in (180, 460):
        poly = Image.new('L', (W, H), 0)
        ImageDraw.Draw(poly).polygon([(wx - 40, 190), (wx + 40, 190), (wx + 120, H), (wx - 10, H)], fill=255)
        pm = np.array(poly) > 0
        k = np.clip((ys - 150) / 260, 0, 1) * 0.0 + 0.28
        mm = pm & (k > BAYER[ys % 4, xs % 4]) & (ys > FLOOR_Y)
        arr[mm] = np.clip(arr[mm] * 1.0 + rgb('#2a3d4c') * 0.45, 0, 255)
    # warm brazier light on wall + floor, cool rune glow
    glow(arr, 40, 112, 90, '#ff8a3a', 0.7)
    glow(arr, 600, 112, 90, '#ff8a3a', 0.7)
    glow(arr, 40, FLOOR_Y + 20, 110, '#ff8a3a', 0.35, sy=0.35)
    glow(arr, 600, FLOOR_Y + 20, 110, '#ff8a3a', 0.35, sy=0.35)
    glow(arr, 320, 66, 40, '#4fd6e0', 0.35)
    if deep:
        for gx, gy in ((120, 250), (520, 270), (320, 300)):
            glow(arr, gx, gy, 120, '#6aa83a', 0.22, sy=0.4)
    # vignette at the bottom corners
    vig = np.clip((np.abs(xs - 320) / 320) ** 2 * 0.6 + np.clip((ys - 300) / 60, 0, 1) * 0.3, 0, 0.7)
    vm = vig > BAYER[ys % 4, xs % 4] * 1.2
    arr[vm] *= 0.72
    im = Image.fromarray(arr.astype(np.uint8))
    d = ImageDraw.Draw(im)
    # drifting embers / soul motes
    for _ in range(26):
        x, y = rnd.randrange(W), rnd.randint(30, 300)
        d.point((x, y), fill=rnd.choice(['#ffb060', '#ff7a30', '#5ff2d6', '#bfffef']))
    return im


def tower_top(seed=23) -> Image.Image:
    """open roof of the segment: boss arena under the sky"""
    rnd = random.Random(seed)
    sky = gradient([(0, '#07060f'), (0.3, '#141228'), (0.55, '#2a2240'), (0.72, '#3d2b46')])
    im = Image.fromarray(sky)
    d = ImageDraw.Draw(im)
    for _ in range(140):
        d.point((rnd.randrange(W), rnd.randrange(150)), fill=rnd.choice(['#5a6b8a', '#8ea3b8', '#3c4660', '#e0e8ff']))
    def cloud_band(y0, col, hi, n):
        x = rnd.randint(-120, -20)
        while x < W + 40:
            ln = rnd.randint(70, 170)
            for k in range(n):  # stacked puffs, shorter toward the top
                inset = k * rnd.randint(10, 22)
                yy = y0 - k * 5
                if ln - 2 * inset < 16: break
                d.rounded_rectangle([x + inset, yy, x + ln - inset, yy + 8], 4, fill=col)
                d.line([(x + inset + 4, yy), (x + ln - inset - 4, yy)], fill=hi)
            x += ln + rnd.randint(30, 110)
    cloud_band(70, '#1c1830', '#2a2444', 2)
    # huge moon low on the horizon
    mx, my = 470, 112
    for r, c in ((52, '#2a2240'), (46, '#3a3050'), (40, '#cfd8e6')):
        d.ellipse([mx - r, my - r, mx + r, my + r], fill=c)
    for _ in range(9):
        cx, cy, cr = mx + rnd.randint(-28, 28), my + rnd.randint(-28, 28), rnd.randint(3, 7)
        if (cx - mx) ** 2 + (cy - my) ** 2 < 34 ** 2:
            d.ellipse([cx - cr, cy - cr, cx + cr, cy + cr], fill='#b3bdcc')
    cloud_band(150, '#2c2342', '#3f3358', 3)
    cloud_band(172, '#382b4e', '#4d3d66', 2)
    # the forest canopy far, far below (seen past the parapet)
    for base, col in ((200, '#1a1a2c'), (210, '#141526')):
        x = -4
        while x < W + 4:
            tree(d, x, base + rnd.randint(-2, 2), rnd.randint(6, 12), rnd.randint(6, 10), col, rnd)
            x += rnd.randint(4, 8)
    # parapet: crenellated wall in front of the drop
    top = 178
    bricks(d, 0, top + 14, W, FLOOR_Y, rnd, ['#2a2738', '#2e2b3e', '#272434', '#322f43'], bw=20, bh=9)
    x = 0
    while x < W:
        bricks(d, x, top, x + 22, top + 14, rnd, ['#2e2b3e', '#322f43'], bw=11, bh=7)
        d.line([(x, top), (x + 22, top)], fill='#5d5873')
        x += 38
    d.line([(0, top + 14), (W, top + 14)], fill='#4a4658')
    # broken pillars and torn banners at the sides
    for px, ht in ((52, 150), (590, 120)):
        pillar(d, px, FLOOR_Y - ht, FLOOR_Y + 4, w=24)
        d.polygon([(px - 14, FLOOR_Y - ht - 6), (px - 4, FLOOR_Y - ht - 14), (px + 6, FLOOR_Y - ht - 8), (px + 16, FLOOR_Y - ht - 6)], fill='#0e0d15')
        brazier(d, px, FLOOR_Y - ht - 18)
    stone_floor(im, rnd, cols=('#24212f', '#282535', '#211e2b', '#2c2939'))
    d = ImageDraw.Draw(im)
    # boss sigil: big flattened rune circle in the middle of the roof
    cx, cy, rx, ry = 380, 285, 150, 40
    for k, col in ((0, '#1f5a63'), (8, '#2c8994'), (16, '#1f5a63')):
        d.ellipse([cx - rx + k, cy - ry + k * ry / rx, cx + rx - k, cy + ry - k * ry / rx], outline=col)
    for i in range(12):
        a = i / 12 * math.tau
        x, y = cx + math.cos(a) * (rx - 8), cy + math.sin(a) * (ry - 3)
        d.point((x, y), fill='#4fd6e0')
        d.point((x + 1, y), fill='#4fd6e0')
    arr = np.array(im).astype(np.float32)
    ys, xs = np.mgrid[0:H, 0:W]
    glow(arr, cx, cy, 170, '#4fd6e0', 0.22, sy=0.28)
    glow(arr, mx, my, 120, '#cfd8e6', 0.18)
    for px, ht in ((52, 150), (590, 120)):
        glow(arr, px, FLOOR_Y - ht - 22, 80, '#ff8a3a', 0.6)
    vig = np.clip(((xs - 320) / 320) ** 2 * 0.5 + np.clip((ys - 300) / 60, 0, 1) * 0.3, 0, 0.7)
    arr[vig > BAYER[ys % 4, xs % 4] * 1.2] *= 0.72
    im = Image.fromarray(arr.astype(np.uint8))
    d = ImageDraw.Draw(im)
    for _ in range(30):
        x, y = rnd.randrange(W), rnd.randint(20, 320)
        d.point((x, y), fill=rnd.choice(['#ffb060', '#5ff2d6', '#bfffef', '#ffffff']))
    return im


if __name__ == '__main__':
    import os
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game', 'public', 'assets', 'bg')
    os.makedirs(out, exist_ok=True)
    tower_hall().save(os.path.join(out, 'bg_tower_hall.png'))
    tower_top().save(os.path.join(out, 'bg_tower_top.png'))
    tower_hall(seed=29, deep=True).save(os.path.join(out, 'bg_tower_deep.png'))
    print('tower backdrops ok')
