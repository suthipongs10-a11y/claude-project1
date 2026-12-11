"""Home-screen / app icon, favicon and launch images for the installable web app.

Default: composes a knight emblem from art already in the repo (two crossed squire swords behind the
knight helm, on a navy gothic medallion with a gold ring) on a 1024x1024 master, then writes every size
the manifest and index.html ask for to game/public/pwa/.

The owner's painted icon lives in art/icon_src/fateknight_icon.png and is used whenever it is there (another
painting can be given with --from; 1024x1024 opaque, no text, emblem in the middle ~70%):

    python3 art/app_icon.py [--from ~/Downloads/fateknight_icon.png]

A painted icon is cut three ways round its emblem (PAINT_CENTRE, the centre of its gold ring):
    home-screen icons (192, 512, apple-touch 180) and the splash: a square of PAINT_HOME of the side, so the ring
        fills ~80% of the icon (the painting leaves wide navy margins that look empty on a home screen)
    maskable 512: the whole painting (the ring stays inside the 80% circle Android may crop to)
    favicons 32 / 48: a square of PAINT_FAV, just outside the ring, so the helm still reads in a browser tab

Everything is opaque (iOS draws transparency as black and rounds the corners itself). The maskable icon
keeps the emblem inside the central 80% circle that Android may crop to.

Outputs (game/public/pwa/):
    icon-192.png, icon-512.png          manifest "any"
    icon-maskable-512.png               manifest "maskable" (emblem shrunk into the safe zone)
    apple-touch-icon.png                180x180, iOS home screen
    favicon-32.png, favicon-48.png      browser tab
    splash-<w>x<h>.png                  iOS launch images (apple-touch-startup-image), portrait + landscape

usage: python3 art/app_icon.py [--from painted.png] [--no-splash]
"""
from __future__ import annotations

import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.join(HERE, '..', 'game', 'public')
OUT = os.path.join(GAME, 'pwa')
S = 1024
NAVY = (7, 11, 24)        # --bg of the UI (#070b18)
NAVY2 = (22, 34, 72)
GOLD = (240, 200, 96)
GOLD_D = (150, 104, 36)

# iOS launch images: (css width, css height, device pixel ratio) in portrait; landscape is the same swapped.
# 375x667@2 SE/8, 414x896@2 XR/11, 414x896@3 XS Max/11 Pro Max, 390x844@3 12-14, 393x852@3 14 Pro-16, 430x932@3 Pro Max/Plus
# (keep in step with the apple-touch-startup-image links in game/index.html)
SPLASH = [(375, 667, 2), (414, 896, 2), (414, 896, 3), (390, 844, 3), (393, 852, 3), (430, 932, 3)]


PAINTED = os.path.join(HERE, 'icon_src', 'fateknight_icon.png')
PAINT_CENTRE = (0.494, 0.478)   # the gold ring's centre in the delivered painting (fractions of the side)
PAINT_HOME, PAINT_FAV = 0.80, 0.66


def rgba(path: str) -> Image.Image:
    return Image.open(path).convert('RGBA')


def radial(size: int, inner, outer, r0=0.0, r1=0.75, cy=0.45) -> Image.Image:
    y, x = np.mgrid[0:size, 0:size].astype(np.float32) / size
    d = np.sqrt((x - 0.5) ** 2 + (y - cy) ** 2)
    t = np.clip((d - r0) / (r1 - r0), 0, 1)[..., None]
    a, b = np.array(inner, np.float32), np.array(outer, np.float32)
    return Image.fromarray((a * (1 - t) + b * t).astype(np.uint8), 'RGB').convert('RGBA')


def shadow(im: Image.Image, blur: int, alpha: float, off=(0, 0), col=(0, 0, 0)) -> Image.Image:
    a = im.getchannel('A').point(lambda v: int(v * alpha))
    sh = Image.new('RGBA', im.size, col + (0,))
    sh.putalpha(a)
    sh = sh.filter(ImageFilter.GaussianBlur(blur))
    out = Image.new('RGBA', im.size, (0, 0, 0, 0))
    out.alpha_composite(sh, off)
    return out


def background() -> Image.Image:
    bg = radial(S, (38, 56, 112), NAVY, 0.05, 0.72, 0.46)
    c = S / 2
    # soft gothic rays (cathedral window light) fanning from behind the helm
    rays = Image.new('L', (S, S), 0)
    rd = ImageDraw.Draw(rays)
    for i in range(12):
        a0 = math.radians(i * 30 - 90 + 15)
        a1 = a0 + math.radians(11)
        rd.polygon([(c, c), (c + math.cos(a0) * S, c + math.sin(a0) * S), (c + math.cos(a1) * S, c + math.sin(a1) * S)], fill=34)
    rays = rays.filter(ImageFilter.GaussianBlur(10))
    glow = Image.new('RGBA', (S, S), (150, 175, 255, 0))
    glow.putalpha(rays)
    bg.alpha_composite(glow)
    d = ImageDraw.Draw(bg, 'RGBA')
    # gold double ring, inside the maskable safe circle (r = 0.4 S)
    for r, w, col in ((0.395, 14, GOLD_D + (255,)), (0.392, 7, GOLD + (255,)), (0.355, 4, (200, 160, 70, 200))):
        rr = r * S
        d.ellipse((c - rr, c - rr, c + rr, c + rr), outline=col, width=w)
    # four small gold studs on the ring (N, E, S, W)
    for k in range(4):
        a = math.radians(k * 90 - 90)
        x, y = c + math.cos(a) * 0.392 * S, c + math.sin(a) * 0.392 * S
        d.regular_polygon((x, y, 20), 4, rotation=45, fill=GOLD + (255,), outline=GOLD_D + (255,))
    # darken the very edge so iOS' rounding reads as a bevel
    vign = radial(S, (0, 0, 0), (0, 0, 0), 0.4, 0.72, 0.5)
    m = Image.fromarray((np.clip((np.sqrt(((np.mgrid[0:S, 0:S] / S - 0.5) ** 2).sum(0)) - 0.42) / 0.3, 0, 1) * 150).astype(np.uint8))
    vign.putalpha(m)
    bg.alpha_composite(vign)
    return bg


def emblem() -> Image.Image:
    """crossed swords + helm, transparent, 1024 square"""
    em = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    sword = rgba(os.path.join(HERE, 'item_src', 'item_sword_squire.png'))  # 384, blade to the upper right
    sw = sword.resize((800, 800), Image.LANCZOS)
    swords = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    swords.alpha_composite(sw.transpose(Image.FLIP_LEFT_RIGHT), (S // 2 - 400 - 40, S // 2 - 400 + 50))
    swords.alpha_composite(sw, (S // 2 - 400 + 40, S // 2 - 400 + 50))
    em.alpha_composite(shadow(swords, 10, 0.8, (0, 10)))
    em.alpha_composite(swords)
    helm = rgba(os.path.join(GAME, 'ui-art', 'item_helm.webp'))  # 128
    hm = helm.resize((640, 640), Image.LANCZOS).filter(ImageFilter.UnsharpMask(3, 80, 2))
    pos = (S // 2 - 320, S // 2 - 320 - 10)
    layer = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    layer.alpha_composite(hm, pos)
    em.alpha_composite(shadow(layer, 26, 0.9, (0, 0), (255, 214, 120)).filter(ImageFilter.GaussianBlur(6)))  # gold halo
    em.alpha_composite(shadow(layer, 14, 0.9, (0, 16)))
    em.alpha_composite(layer)
    return em


def compose(scale: float = 1.0) -> Image.Image:
    bg = background()
    em = emblem()
    if scale != 1.0:
        n = int(S * scale)
        small = em.resize((n, n), Image.LANCZOS)
        em = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        em.alpha_composite(small, ((S - n) // 2, (S - n) // 2))
    bg.alpha_composite(em)
    return bg.convert('RGB')


def painted(path: str, side: float = 1.0) -> Image.Image:
    """the painting as an opaque S x S master; side < 1 cuts a square of that fraction round PAINT_CENTRE"""
    im = Image.open(path).convert('RGBA')
    w, h = im.size
    s = min(w, h)
    im = im.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s))
    if side < 1.0:
        n = round(s * side)
        x0 = min(max(0, round(s * PAINT_CENTRE[0] - n / 2)), s - n)
        y0 = min(max(0, round(s * PAINT_CENTRE[1] - n / 2)), s - n)
        im = im.crop((x0, y0, x0 + n, y0 + n))
    im = im.resize((S, S), Image.LANCZOS)
    flat = Image.new('RGBA', (S, S), NAVY + (255,))
    flat.alpha_composite(im)
    return flat.convert('RGB')


def save(im: Image.Image, size: int, name: str):
    out = im.resize((size, size), Image.LANCZOS)
    if size <= 64:
        out = out.filter(ImageFilter.UnsharpMask(1, 60, 1))
    if size >= 180:  # 256-colour PNG: a third of the bytes, no visible loss at icon sizes (the game ships as one worker)
        out = out.quantize(256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG)
    out.save(os.path.join(OUT, name), optimize=True)


def splash(master: Image.Image):
    """navy launch screen with the emblem in a soft-edged circle (kept small: these ship inside the worker)"""
    for w, h, dpr in SPLASH:
        for pw, ph in ((w * dpr, h * dpr), (h * dpr, w * dpr)):
            bg = Image.new('RGB', (pw, ph), NAVY)
            n = int(min(pw, ph) * 0.3)
            m = Image.new('L', (n, n), 0)
            ImageDraw.Draw(m).ellipse((n * 0.06, n * 0.06, n * 0.94, n * 0.94), fill=255)
            bg.paste(master.resize((n, n), Image.LANCZOS), ((pw - n) // 2, (ph - n) // 2), m.filter(ImageFilter.GaussianBlur(n * 0.03)))
            bg.quantize(64, dither=Image.Dither.NONE).save(os.path.join(OUT, f'splash-{pw}x{ph}.png'), optimize=True)


def main(argv):
    os.makedirs(OUT, exist_ok=True)
    src = argv[argv.index('--from') + 1] if '--from' in argv else PAINTED if os.path.exists(PAINTED) else None
    master = painted(src, PAINT_HOME) if src else compose()
    mask = painted(src) if src else compose(0.82)  # the whole painting keeps the ring in the safe zone; the composed one shrinks
    fav = painted(src, PAINT_FAV) if src else master
    save(master, 512, 'icon-512.png')
    save(master, 192, 'icon-192.png')
    save(mask, 512, 'icon-maskable-512.png')
    save(master, 180, 'apple-touch-icon.png')
    save(fav, 48, 'favicon-48.png')
    save(fav, 32, 'favicon-32.png')
    if '--no-splash' not in argv:
        splash(master)
    print('wrote', OUT)


if __name__ == '__main__':
    main(sys.argv[1:])
