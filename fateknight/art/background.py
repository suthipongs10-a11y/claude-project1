"""Battle backdrops, 640x360, built from seeded layered silhouettes + ordered dithering."""
from __future__ import annotations

import math
import random

import numpy as np
from PIL import Image, ImageDraw

from pixel import hex2rgb

W, H = 640, 360
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0


def gradient(stops: list[tuple[float, str]]) -> np.ndarray:
    """Vertical banded gradient with Bayer dithering between bands."""
    img = np.zeros((H, W, 3), np.uint8)
    cols = [np.array(hex2rgb(c)) for _, c in stops]
    ys, xs = np.mgrid[0:H, 0:W]
    t = ys / (H - 1)
    for i in range(len(stops) - 1):
        a, b = stops[i][0], stops[i + 1][0]
        m = (t >= a) & (t <= b)
        local = (t - a) / max(1e-6, b - a)
        pick = local > BAYER[ys % 4, xs % 4]
        img[m & ~pick] = cols[i]
        img[m & pick] = cols[i + 1]
    return img


def tree(d: ImageDraw.ImageDraw, x, base, h, w, col, rnd):
    d.rectangle([x - max(1, w // 8), base - h * 0.45, x + max(1, w // 8), base], fill=col)
    tiers = rnd.randint(3, 5)
    for i in range(tiers):
        ty = base - h * 0.3 - i * h * 0.7 / tiers
        tw = w * (1 - i / (tiers + 0.5))
        d.polygon([(x - tw / 2, ty), (x + tw / 2, ty), (x + rnd.uniform(-2, 2), ty - h * 0.35)], fill=col)


def whispering_woods(seed=7) -> Image.Image:
    rnd = random.Random(seed)
    sky = gradient([(0, '#0b0a16'), (0.35, '#16152a'), (0.6, '#1d2a33'), (1.0, '#22343a')])
    im = Image.fromarray(sky)
    d = ImageDraw.Draw(im)
    # moon + halo rings
    mx, my = 470, 70
    for r, c in ((30, '#1f2c3c'), (24, '#2a3d4c'), (17, '#9fc2c4')):
        d.ellipse([mx - r, my - r, mx + r, my + r], fill=c)
    d.ellipse([mx - 17 + 6, my - 17 - 3, mx + 17 + 6, my + 17 - 3], fill='#2a3d4c')
    d.ellipse([mx - 15, my - 15, mx + 15, my + 15], fill='#c9e3dc')
    d.ellipse([mx - 9, my - 13, mx + 19, my + 13], fill='#2a3d4c')
    # stars
    for _ in range(70):
        x, y = rnd.randrange(W), rnd.randrange(150)
        d.point((x, y), fill=rnd.choice(['#5a6b8a', '#8ea3b8', '#3c4660']))
    # far tower silhouette (Soulspire)
    tx = 150
    d.polygon([(tx - 14, 230), (tx - 9, 60), (tx - 4, 40), (tx, 18), (tx + 4, 40), (tx + 9, 60), (tx + 14, 230)], fill='#1a1d2e')
    for y in range(70, 220, 22):
        d.rectangle([tx - 1, y, tx + 1, y + 4], fill='#4fd6e0')
    d.point((tx, 24), fill='#bdf8ff')
    # tree layers far -> near
    layers = [
        (210, 40, 70, '#18222b', 16, 30),
        (232, 60, 100, '#121a21', 12, 38),
        (258, 90, 140, '#0c1217', 9, 48),
    ]
    for base, hmin, hmax, col, n, wid in layers:
        x = rnd.randint(-20, 10)
        while x < W + 30:
            tree(d, x, base + rnd.randint(-4, 4), rnd.randint(hmin, hmax), rnd.randint(wid - 8, wid + 8), col, rnd)
            x += rnd.randint(W // n - 10, W // n + 20)
        # fog band
        arr = np.array(im)
        ys, xs = np.mgrid[0:H, 0:W]
        band = (ys > base - 26) & (ys < base + 4)
        k = 1 - np.abs((ys - (base - 11)) / 15.0)
        fog = band & (k * 0.55 > BAYER[ys % 4, xs % 4])
        arr[fog] = (arr[fog] * 0.55 + np.array(hex2rgb('#3a5458')) * 0.45).astype(np.uint8)
        im = Image.fromarray(arr)
        d = ImageDraw.Draw(im)
    # ground
    d.rectangle([0, 262, W, H], fill='#141a17')
    d.rectangle([0, 262, W, 266], fill='#1f2b22')
    for y in range(266, H, 3):
        for _ in range(26):
            x = rnd.randrange(W)
            d.line([(x, y), (x + rnd.randint(2, 8), y)], fill=rnd.choice(['#18201b', '#1b241d', '#10150f']))
    # path
    d.polygon([(0, 300), (W, 292), (W, 326), (0, 334)], fill='#1d211c')
    for _ in range(120):
        x, y = rnd.randrange(W), rnd.randint(296, 330)
        d.point((x, y), fill=rnd.choice(['#2a2e27', '#262a24', '#151813']))
    # grass tufts and stones
    for _ in range(90):
        x, y = rnd.randrange(W), rnd.randint(262, 356)
        c = rnd.choice(['#2b3d2a', '#24361f', '#33482d'])
        for k in range(3):
            d.line([(x + k, y), (x + k + rnd.randint(-1, 1), y - rnd.randint(2, 5))], fill=c)
    for _ in range(14):
        x, y = rnd.randrange(W), rnd.randint(268, 350)
        r = rnd.randint(2, 4)
        d.ellipse([x - r - 1, y - r, x + r + 1, y + r // 2], fill='#2c2f35')
        d.line([(x - r + 1, y - r + 1), (x, y - r + 1)], fill='#4a4f58')
    # glowing spore motes
    for _ in range(30):
        x, y = rnd.randrange(W), rnd.randint(180, 300)
        d.point((x, y), fill=rnd.choice(['#5ff2d6', '#3aa89a', '#bfffef']))
    # foreground framing branches
    for side in (0, 1):
        for i in range(4):
            y0 = rnd.randint(0, 60)
            pts = []
            x = 0 if side == 0 else W
            for s in range(8):
                pts.append((x, y0 + s * 6))
                x += (1 if side == 0 else -1) * rnd.randint(6, 12)
                y0 += rnd.randint(-3, 5)
            d.line(pts, fill='#07090b', width=3 - i // 2)
    return im
