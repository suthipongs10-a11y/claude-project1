"""Stand-in icons for the 18 family stones (หินตระกูล) and the 5 rarity stones (หินระดับ) until the owner's
paintings arrive.

Every stone is the same faceted upright teardrop crystal in a gold setting with a ring on top (as the
prompts in art/prompts/FATEKNIGHT-Family-Stone-Prompts.md ask); only the crystal colours and the simple
luminous emblem inside differ per family.

    python3 art/stone_placeholder.py     -> game/public/ui-art/stone_<family>.webp (128x128, alpha)
                                            game/public/ui-art/rstone_<rarity>.webp (128x128, alpha)

Rarity stones look deliberately different from the family teardrops (prompts in
art/prompts/FATEKNIGHT-Rarity-Stone-Prompts.md): a round star-cut gem seen from above, its core in the
knight-rarity colour, held by four prongs in a dark silver bezel ring, with a small rank mark below
(1 to 4 gold diamonds for Epic .. Divine; there is no Primordial stone).

A family whose painting is already in art/stone_src/stone_<family>.png is skipped: the real art is packed
by art/item_pack.py to the same file name, so it simply replaces the stand-in (drop-in; run item_pack.py
after delivering, which also refreshes the art manifest).
"""
from __future__ import annotations

import math
import os
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'game', 'public', 'ui-art')
SRC = os.path.join(HERE, 'stone_src')
S = 512

# crystal colours (deep, bright) per family, after the prompt sheet
COL: dict[str, tuple[tuple[int, int, int], tuple[int, int, int]]] = {
    'dragon': ((150, 20, 20), (255, 170, 60)),
    'martial': ((120, 20, 36), (220, 226, 240)),
    'guardian': ((40, 90, 160), (255, 214, 110)),
    'ranged': ((24, 96, 48), (150, 220, 120)),
    'holy': ((190, 150, 60), (255, 250, 225)),
    'dark': ((44, 10, 60), (210, 40, 70)),
    'arcane': ((30, 50, 150), (160, 120, 255)),
    'elemental': ((140, 80, 30), (110, 220, 255)),
    'assassin': ((20, 20, 70), (230, 50, 70)),
    'beast': ((140, 80, 20), (255, 200, 90)),
    'spirit': ((10, 100, 100), (220, 255, 250)),
    'summoner': ((80, 20, 130), (80, 240, 240)),
    'mounted': ((160, 30, 40), (240, 240, 250)),
    'eastern': ((150, 10, 20), (255, 210, 120)),
    'mechanical': ((130, 60, 20), (255, 170, 60)),
    'cosmic': ((30, 20, 100), (240, 240, 255)),
    'strategic': ((20, 50, 140), (250, 230, 170)),
    'mythical': ((170, 40, 110), (255, 220, 140)),
}

GOLD = (226, 178, 74)
GOLD_D = (120, 80, 26)
GOLD_L = (255, 236, 160)

# the teardrop: pointed top, round bottom (centre x, top y, bottom y, max half-width)
CX, TOP, BOT, HW = 256, 92, 462, 142


def drop_outline(cx=CX, top=TOP, bot=BOT, hw=HW, n=90) -> list[tuple[float, float]]:
    """the crystal silhouette: two curved flanks meeting at the tip, a half-ellipse bottom"""
    cy = bot - hw  # centre of the bottom round
    pts = []
    for i in range(n + 1):  # right flank: tip -> widest point
        t = i / n
        y = top + (cy - top) * t
        x = cx + hw * math.sin(t * math.pi / 2) ** 1.25
        pts.append((x, y))
    for i in range(1, n):  # bottom half circle, right -> left
        a = i / n * math.pi
        pts.append((cx + hw * math.cos(a), cy + hw * math.sin(a)))
    for i in range(n, -1, -1):
        t = i / n
        y = top + (cy - top) * t
        x = cx - hw * math.sin(t * math.pi / 2) ** 1.25
        pts.append((x, y))
    return pts


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def crystal(fam: str) -> Image.Image:
    deep, bright = COL[fam]
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    mask = Image.new('L', (S, S), 0)
    ImageDraw.Draw(mask).polygon(drop_outline(), fill=255)
    # body: a radial glow from the lower centre (lit from within)
    body = Image.new('RGB', (S, S), deep)
    d = ImageDraw.Draw(body)
    gx, gy = CX, BOT - HW * 0.95
    for r in range(260, 0, -4):
        t = 1 - r / 260
        d.ellipse([gx - r, gy - r * 1.25, gx + r, gy + r * 1.25], fill=lerp(deep, bright, t ** 1.6 * 0.85))
    # facets: lighter / darker wedges from a central keel
    fac = Image.new('L', (S, S), 128)
    fd = ImageDraw.Draw(fac)
    cy = BOT - HW
    keel = [(CX, TOP), (CX + 38, cy - 30), (CX, BOT), (CX - 38, cy - 30)]
    fd.polygon([(CX, TOP), (CX - 38, cy - 30), (CX - HW, cy), (CX - HW * 0.6, TOP + 120)], fill=170)
    fd.polygon([(CX, TOP), (CX + 38, cy - 30), (CX + HW, cy), (CX + HW * 0.6, TOP + 120)], fill=96)
    fd.polygon([(CX - 38, cy - 30), (CX, BOT), (CX - HW, cy + 40)], fill=150)
    fd.polygon([(CX + 38, cy - 30), (CX, BOT), (CX + HW, cy + 40)], fill=104)
    fd.polygon(keel, fill=140)
    fac = fac.filter(ImageFilter.GaussianBlur(1.5))
    body = ImageChops.overlay(body, Image.merge('RGB', [fac] * 3))
    # facet edges: thin bright lines
    edge = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    ed = ImageDraw.Draw(edge)
    lc = lerp(bright, (255, 255, 255), 0.5) + (110,)
    for a, b in [(keel[0], keel[1]), (keel[1], keel[2]), (keel[2], keel[3]), (keel[3], keel[0]),
                 (keel[1], (CX + HW, cy)), (keel[3], (CX - HW, cy)), (keel[0], (CX + HW * 0.6, TOP + 120)), (keel[0], (CX - HW * 0.6, TOP + 120))]:
        ed.line([a, b], fill=lc, width=3)
    im.paste(body, (0, 0), mask)
    im.alpha_composite(Image.composite(edge, Image.new('RGBA', (S, S), (0, 0, 0, 0)), mask))
    return im, mask


# ------------------------------------------------------------------ emblems (white shapes, centred near (256, 300))
def emblem(fam: str) -> Image.Image:
    e = Image.new('L', (S, S), 0)
    d = ImageDraw.Draw(e)
    cx, cy = CX, 305
    W = 255

    def star(x, y, r1, r2, n=5, rot=-math.pi / 2):
        pts = []
        for i in range(n * 2):
            r = r1 if i % 2 == 0 else r2
            a = rot + i * math.pi / n
            pts.append((x + r * math.cos(a), y + r * math.sin(a)))
        d.polygon(pts, fill=W)

    def blade(x0, y0, x1, y1, w=10):
        ang = math.atan2(y1 - y0, x1 - x0)
        nx, ny = -math.sin(ang) * w / 2, math.cos(ang) * w / 2
        tip = (x1 + math.cos(ang) * 18, y1 + math.sin(ang) * 18)
        d.polygon([(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), tip, (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)], fill=W)
        gx, gy = x0 + math.cos(ang) * 14, y0 + math.sin(ang) * 14
        d.line([(gx - nx * 3, gy - ny * 3), (gx + nx * 3, gy + ny * 3)], fill=W, width=8)

    if fam == 'dragon':  # a flame
        d.polygon([(cx, cy - 80), (cx + 50, cy - 10), (cx + 42, cy + 45), (cx, cy + 70), (cx - 42, cy + 45), (cx - 50, cy - 10), (cx - 14, cy - 30)], fill=W)
        d.polygon([(cx, cy - 10), (cx + 20, cy + 30), (cx, cy + 55), (cx - 20, cy + 30)], fill=0)
    elif fam == 'martial':  # crossed swords
        blade(cx - 60, cy + 60, cx + 45, cy - 55)
        blade(cx + 60, cy + 60, cx - 45, cy - 55)
    elif fam == 'guardian':  # tower shield with a cross
        d.polygon([(cx - 55, cy - 65), (cx + 55, cy - 65), (cx + 55, cy + 15), (cx, cy + 75), (cx - 55, cy + 15)], fill=W)
        d.rectangle([cx - 8, cy - 50, cx + 8, cy + 45], fill=0)
        d.rectangle([cx - 38, cy - 22, cx + 38, cy - 8], fill=0)
    elif fam == 'ranged':  # bow and arrow
        d.arc([cx - 90, cy - 75, cx + 10, cy + 75], -70, 70, fill=W, width=12)
        d.line([(cx - 10, cy - 70), (cx - 10, cy + 70)], fill=W, width=3)
        blade(cx - 40, cy, cx + 55, cy, 8)
    elif fam == 'holy':  # winged sun
        d.ellipse([cx - 28, cy - 28, cx + 28, cy + 28], fill=W)
        for i in range(12):
            a = i * math.pi / 6
            d.line([(cx + 38 * math.cos(a), cy + 38 * math.sin(a)), (cx + 58 * math.cos(a), cy + 58 * math.sin(a))], fill=W, width=6)
        for s in (-1, 1):
            for k in range(3):
                d.polygon([(cx + s * 60, cy - 6 + k * 14), (cx + s * (110 - k * 12), cy - 30 + k * 18), (cx + s * 66, cy + 6 + k * 14)], fill=W)
    elif fam == 'dark':  # horned skull under an eclipse
        d.ellipse([cx - 60, cy - 95, cx + 60, cy - 25], outline=W, width=6)
        d.ellipse([cx - 36, cy - 30, cx + 36, cy + 40], fill=W)
        d.rectangle([cx - 22, cy + 30, cx + 22, cy + 60], fill=W)
        d.ellipse([cx - 24, cy - 8, cx - 6, cy + 12], fill=0)
        d.ellipse([cx + 6, cy - 8, cx + 24, cy + 12], fill=0)
        for s in (-1, 1):
            d.polygon([(cx + s * 26, cy - 22), (cx + s * 66, cy - 52), (cx + s * 36, cy - 6)], fill=W)
    elif fam == 'arcane':  # rune circle with a book
        d.ellipse([cx - 72, cy - 72, cx + 72, cy + 72], outline=W, width=5)
        d.ellipse([cx - 58, cy - 58, cx + 58, cy + 58], outline=W, width=2)
        d.polygon([(cx - 44, cy - 20), (cx, cy - 8), (cx, cy + 34), (cx - 44, cy + 22)], fill=W)
        d.polygon([(cx + 44, cy - 20), (cx, cy - 8), (cx, cy + 34), (cx + 44, cy + 22)], fill=W)
        star(cx, cy - 46, 12, 5, 4)
    elif fam == 'elemental':  # four orbs in a ring
        d.ellipse([cx - 64, cy - 64, cx + 64, cy + 64], outline=W, width=4)
        for a in range(4):
            x, y = cx + 64 * math.cos(a * math.pi / 2), cy + 64 * math.sin(a * math.pi / 2)
            d.ellipse([x - 20, y - 20, x + 20, y + 20], fill=W)
        d.ellipse([cx - 14, cy - 14, cx + 14, cy + 14], fill=W)
    elif fam == 'assassin':  # twin daggers over a crescent
        d.ellipse([cx - 70, cy - 70, cx + 70, cy + 70], fill=W)
        d.ellipse([cx - 40, cy - 85, cx + 95, cy + 60], fill=0)
        blade(cx - 30, cy + 60, cx + 10, cy - 50, 9)
        blade(cx + 30, cy + 60, cx - 10, cy - 50, 9)
    elif fam == 'beast':  # claw marks under a mane
        d.ellipse([cx - 60, cy - 80, cx + 60, cy + 10], fill=W)
        d.ellipse([cx - 36, cy - 60, cx + 36, cy - 4], fill=0)
        d.ellipse([cx - 22, cy - 46, cx + 22, cy - 14], fill=W)
        for k in (-1, 0, 1):
            d.line([(cx + k * 28 - 18, cy + 20), (cx + k * 28 + 14, cy + 78)], fill=W, width=10)
    elif fam == 'spirit':  # lantern with a soul flame
        d.rectangle([cx - 40, cy - 50, cx + 40, cy + 55], outline=W, width=7)
        d.polygon([(cx - 50, cy - 50), (cx, cy - 85), (cx + 50, cy - 50)], fill=W)
        d.ellipse([cx - 10, cy - 100, cx + 10, cy - 80], outline=W, width=4)
        d.polygon([(cx, cy - 32), (cx + 20, cy + 10), (cx, cy + 40), (cx - 20, cy + 10)], fill=W)
    elif fam == 'summoner':  # interlocked circles
        for dx in (-30, 30):
            d.ellipse([cx + dx - 52, cy - 52, cx + dx + 52, cy + 52], outline=W, width=6)
        star(cx, cy, 22, 9, 4)
    elif fam == 'mounted':  # horseshoe and lance
        d.arc([cx - 60, cy - 50, cx + 60, cy + 70], 160, 380, fill=W, width=18)
        blade(cx, cy + 75, cx, cy - 80, 9)
    elif fam == 'eastern':  # katana across a rising sun
        d.pieslice([cx - 70, cy - 40, cx + 70, cy + 100], 180, 360, fill=W)
        d.rectangle([cx - 70, cy + 30, cx + 70, cy + 34], fill=W)
        d.line([(cx - 80, cy + 5), (cx + 80, cy - 45)], fill=0, width=18)
        blade(cx - 80, cy + 5, cx + 70, cy - 42, 8)
    elif fam == 'mechanical':  # cogwheel with a lens
        n = 10
        pts = []
        for i in range(n * 4):
            a = i * math.pi * 2 / (n * 4)
            r = 72 if (i % 4) in (0, 1) else 56
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
        d.polygon(pts, fill=W)
        d.ellipse([cx - 34, cy - 34, cx + 34, cy + 34], fill=0)
        d.ellipse([cx - 20, cy - 20, cx + 20, cy + 20], fill=W)
    elif fam == 'cosmic':  # star with orbits
        star(cx, cy, 34, 13)
        d.ellipse([cx - 80, cy - 30, cx + 80, cy + 30], outline=W, width=4)
        d.ellipse([cx + 66, cy - 16, cx + 90, cy + 8], fill=W)
        d.ellipse([cx - 92, cy + 2, cx - 74, cy + 20], fill=W)
    elif fam == 'strategic':  # chess rook with a banner
        d.rectangle([cx - 36, cy - 30, cx + 36, cy + 50], fill=W)
        d.rectangle([cx - 50, cy + 50, cx + 50, cy + 70], fill=W)
        for k in (-36, -9, 18):
            d.rectangle([cx + k, cy - 56, cx + k + 18, cy - 30], fill=W)
        d.line([(cx + 52, cy - 90), (cx + 52, cy + 10)], fill=W, width=6)
        d.polygon([(cx + 55, cy - 90), (cx + 100, cy - 75), (cx + 55, cy - 60)], fill=W)
    elif fam == 'mythical':  # feather fan around a prism
        for k in range(7):
            a = -math.pi / 2 + (k - 3) * 0.32
            x, y = cx + 85 * math.cos(a), cy + 30 + 85 * math.sin(a)
            d.line([(cx, cy + 40), (x, y)], fill=W, width=12)
        d.polygon([(cx, cy - 10), (cx + 30, cy + 45), (cx - 30, cy + 45)], fill=0)
        d.polygon([(cx, cy), (cx + 22, cy + 40), (cx - 22, cy + 40)], fill=W)
    return e


def setting(im: Image.Image, mask: Image.Image):
    """gold rim around the crystal, a crown cap and ring on top, side clasps and a finial below"""
    d = ImageDraw.Draw(im)
    rim = mask.filter(ImageFilter.MaxFilter(15))
    ring = ImageChops.subtract(rim, mask.filter(ImageFilter.MinFilter(5)))
    gold = Image.new('RGBA', (S, S), GOLD + (255,))
    shade = Image.new('L', (S, S), 0)
    ImageDraw.Draw(shade).polygon([(0, 0), (S, 0), (S, S * 0.4), (0, S * 0.7)], fill=255)
    gl = Image.composite(Image.new('RGBA', (S, S), GOLD_L + (255,)), Image.new('RGBA', (S, S), GOLD_D + (255,)), shade.filter(ImageFilter.GaussianBlur(60)))
    gold = Image.blend(gold, gl, 0.45)
    im.alpha_composite(Image.composite(gold, Image.new('RGBA', (S, S), (0, 0, 0, 0)), ring))
    # crown cap over the tip
    cap = [(CX - 46, TOP + 34), (CX - 30, TOP - 14), (CX - 14, TOP + 6), (CX, TOP - 30), (CX + 14, TOP + 6), (CX + 30, TOP - 14), (CX + 46, TOP + 34), (CX, TOP + 50)]
    d.polygon(cap, fill=GOLD, outline=GOLD_D)
    d.polygon([(CX - 20, TOP + 26), (CX, TOP - 6), (CX + 20, TOP + 26), (CX, TOP + 40)], fill=GOLD_L)
    # ring on top
    d.ellipse([CX - 20, TOP - 72, CX + 20, TOP - 32], outline=GOLD_D, width=12)
    d.ellipse([CX - 20, TOP - 72, CX + 20, TOP - 32], outline=GOLD, width=8)
    # side clasps at the widest point
    cy = BOT - HW
    for s in (-1, 1):
        x = CX + s * (HW + 2)
        d.polygon([(x - s * 14, cy - 34), (x + s * 18, cy), (x - s * 14, cy + 34), (x - s * 4, cy)], fill=GOLD, outline=GOLD_D)
        d.ellipse([x + s * 10 - 9, cy - 9, x + s * 10 + 9, cy + 9], fill=GOLD_L, outline=GOLD_D)
    # finial below
    d.polygon([(CX - 30, BOT - 4), (CX + 30, BOT - 4), (CX, BOT + 40)], fill=GOLD, outline=GOLD_D)
    d.ellipse([CX - 9, BOT + 2, CX + 9, BOT + 20], fill=GOLD_L)


def make(fam: str) -> Image.Image:
    im, mask = crystal(fam)
    deep, bright = COL[fam]
    e = emblem(fam).filter(ImageFilter.GaussianBlur(1.2))
    glow = e.filter(ImageFilter.GaussianBlur(14))
    gc = lerp(bright, (255, 255, 255), 0.35)
    im.alpha_composite(Image.composite(Image.new('RGBA', (S, S), gc + (200,)), Image.new('RGBA', (S, S), (0, 0, 0, 0)), ImageChops.multiply(glow, mask)))
    im.alpha_composite(Image.composite(Image.new('RGBA', (S, S), lerp(bright, (255, 255, 255), 0.75) + (255,)), Image.new('RGBA', (S, S), (0, 0, 0, 0)), ImageChops.multiply(e, mask)))
    # a highlight streak on the upper left facet
    hl = Image.new('L', (S, S), 0)
    ImageDraw.Draw(hl).polygon([(CX - 20, TOP + 40), (CX - 70, TOP + 170), (CX - 92, TOP + 160), (CX - 30, TOP + 36)], fill=120)
    im.alpha_composite(Image.composite(Image.new('RGBA', (S, S), (255, 255, 255, 255)), Image.new('RGBA', (S, S), (0, 0, 0, 0)), ImageChops.multiply(hl.filter(ImageFilter.GaussianBlur(6)), mask)))
    setting(im, mask)
    # soft outer glow in the family colour
    a = im.split()[3].filter(ImageFilter.GaussianBlur(10))
    halo = Image.new('RGBA', (S, S), bright + (0,))
    halo.putalpha(a.point(lambda v: int(v * 0.45)))
    out = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    out.alpha_composite(halo)
    out.alpha_composite(im)
    return out


# ------------------------------------------------------------------ rarity stones (หินระดับ)
# knight-rarity colours (game/src/ui/ui.css --r3..--r7), name used in the file name
RCOL: dict[str, tuple[int, int, int]] = {
    'epic': (192, 124, 255),
    'legendary': (255, 176, 64),
    'mythic': (255, 90, 138),
    'divine': (255, 242, 160),
}
SILVER = (178, 186, 204)
SILVER_D = (60, 64, 82)
SILVER_L = (236, 242, 255)


def make_rstone(name: str, rank: int) -> Image.Image:
    bright = RCOL[name]
    deep = lerp(bright, (8, 6, 20), 0.72)
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    cx, cy, R = 256, 236, 168
    # bezel ring (dark silver) behind the gem
    d = ImageDraw.Draw(im)
    d.ellipse([cx - R - 26, cy - R - 26, cx + R + 26, cy + R + 26], fill=SILVER_D + (255,))
    d.ellipse([cx - R - 18, cy - R - 18, cx + R + 18, cy + R + 18], fill=SILVER + (255,))
    d.ellipse([cx - R - 6, cy - R - 6, cx + R + 6, cy + R + 6], fill=SILVER_D + (255,))
    # the gem: a 16-sided round brilliant seen from above
    n = 16
    girdle = [(cx + R * math.cos(-math.pi / 2 + i * 2 * math.pi / n), cy + R * math.sin(-math.pi / 2 + i * 2 * math.pi / n)) for i in range(n)]
    mask = Image.new('L', (S, S), 0)
    ImageDraw.Draw(mask).polygon(girdle, fill=255)
    body = Image.new('RGB', (S, S), deep)
    bd = ImageDraw.Draw(body)
    for r in range(R, 0, -3):  # glowing core
        t = 1 - r / R
        bd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=lerp(deep, bright, min(1, t ** 1.3 * 1.15)))
    # facets: the 8-point star around the table, alternating light / dark wedges out to the girdle
    T = R * 0.46
    table = [(cx + T * math.cos(-math.pi / 2 + (i + 0.5) * 2 * math.pi / 8), cy + T * math.sin(-math.pi / 2 + (i + 0.5) * 2 * math.pi / 8)) for i in range(8)]
    star = [(cx + R * 0.78 * math.cos(-math.pi / 2 + i * 2 * math.pi / 8), cy + R * 0.78 * math.sin(-math.pi / 2 + i * 2 * math.pi / 8)) for i in range(8)]
    fac = Image.new('L', (S, S), 128)
    fd = ImageDraw.Draw(fac)
    for i in range(8):
        a, b = table[i - 1], table[i]
        fd.polygon([a, star[i], b], fill=176 if i % 2 else 84)  # star facets
        g0, g1, g2 = girdle[(2 * i - 1) % n], girdle[2 * i], girdle[(2 * i + 1) % n]
        fd.polygon([star[i], g0, g1], fill=150 if i % 2 else 100)
        fd.polygon([star[i], g1, g2], fill=110 if i % 2 else 160)
    fd.polygon(table, fill=150)
    fac = fac.filter(ImageFilter.GaussianBlur(1.2))
    body = ImageChops.overlay(body, Image.merge('RGB', [fac] * 3))
    gem = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    gem.paste(body, (0, 0), mask)
    # facet edges
    ed = ImageDraw.Draw(gem)
    lc = lerp(bright, (255, 255, 255), 0.6) + (150,)
    ed.polygon(table, outline=lc, width=3)
    for i in range(8):
        ed.line([table[i - 1], star[i], table[i]], fill=lc, width=3)
        ed.line([star[i], girdle[2 * i]], fill=lc, width=2)
        ed.line([star[i], girdle[(2 * i - 1) % n]], fill=lc, width=2)
        ed.line([star[i], girdle[(2 * i + 1) % n]], fill=lc, width=2)
    ed.polygon(girdle, outline=lerp(bright, (255, 255, 255), 0.3) + (220,), width=4)
    # a four-point sparkle in the table and a highlight on the upper left
    sp = Image.new('L', (S, S), 0)
    sd = ImageDraw.Draw(sp)
    for ang in (0, math.pi / 2):
        ca, sa = math.cos(ang), math.sin(ang)
        sd.polygon([(cx + 58 * ca, cy + 58 * sa), (cx - 9 * sa, cy + 9 * ca), (cx - 58 * ca, cy - 58 * sa), (cx + 9 * sa, cy - 9 * ca)], fill=255)
    sd.ellipse([cx - 16, cy - 16, cx + 16, cy + 16], fill=255)
    gem.alpha_composite(Image.composite(Image.new('RGBA', (S, S), (255, 255, 255, 235)), Image.new('RGBA', (S, S), (0, 0, 0, 0)), sp.filter(ImageFilter.GaussianBlur(2))))
    hl = Image.new('L', (S, S), 0)
    ImageDraw.Draw(hl).pieslice([cx - R + 22, cy - R + 22, cx + R - 22, cy + R - 22], 200, 250, fill=110)
    gem.alpha_composite(Image.composite(Image.new('RGBA', (S, S), (255, 255, 255, 255)), Image.new('RGBA', (S, S), (0, 0, 0, 0)), ImageChops.multiply(hl.filter(ImageFilter.GaussianBlur(8)), mask)))
    im.alpha_composite(gem)
    # four prongs over the girdle (diagonals)
    for k in range(4):
        a = -math.pi / 4 + k * math.pi / 2
        px, py = cx + (R + 4) * math.cos(a), cy + (R + 4) * math.sin(a)
        d.ellipse([px - 20, py - 20, px + 20, py + 20], fill=SILVER_D)
        d.ellipse([px - 16, py - 16, px + 16, py + 16], fill=SILVER)
        d.ellipse([px - 9, py - 11, px + 3, py - 1], fill=SILVER_L)
    # rank mark: a dark plaque below with `rank` gold diamonds
    py = cy + R + 50
    w = 34 + rank * 34
    d.rounded_rectangle([cx - w / 2 - 6, py - 26, cx + w / 2 + 6, py + 26], radius=18, fill=SILVER_D, outline=SILVER, width=4)
    for i in range(rank):
        x = cx - (rank - 1) * 17 + i * 34
        d.polygon([(x, py - 16), (x + 13, py), (x, py + 16), (x - 13, py)], fill=GOLD, outline=GOLD_D)
        d.polygon([(x, py - 9), (x + 6, py - 1), (x, py + 2), (x - 6, py - 1)], fill=GOLD_L)
    # soft outer glow in the rarity colour
    a = im.split()[3].filter(ImageFilter.GaussianBlur(12))
    halo = Image.new('RGBA', (S, S), bright + (0,))
    halo.putalpha(a.point(lambda v: int(v * 0.55)))
    out = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    out.alpha_composite(halo)
    out.alpha_composite(im)
    return out


def fit128(im: Image.Image) -> Image.Image:
    im = im.crop(im.getbbox())
    k = 124 / max(im.size)
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    c = Image.new('RGBA', (128, 128), (0, 0, 0, 0))
    c.paste(im, ((128 - im.width) // 2, (128 - im.height) // 2), im)
    return c


def main(argv: list[str]):
    os.makedirs(OUT, exist_ok=True)
    sheet = Image.new('RGBA', (6 * 128, 3 * 128), (34, 30, 44, 255)) if '--sheet' in argv else None
    n = 0
    for i, fam in enumerate(COL):
        if os.path.exists(os.path.join(SRC, f'stone_{fam}.png')):
            print('painted art present, skip:', fam)
            continue
        im = make(fam)
        bb = im.getbbox()
        im = im.crop(bb)
        k = 124 / max(im.size)
        im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
        c = Image.new('RGBA', (128, 128), (0, 0, 0, 0))
        c.paste(im, ((128 - im.width) // 2, (128 - im.height) // 2), im)
        c.save(os.path.join(OUT, f'stone_{fam}.webp'), quality=86, method=6, alpha_quality=90)
        n += 1
        if sheet:
            sheet.alpha_composite(c, ((i % 6) * 128, (i // 6) * 128))
    rsheet = Image.new('RGBA', (len(RCOL) * 128, 128), (34, 30, 44, 255)) if '--rsheet' in argv else None
    m = 0
    for i, name in enumerate(RCOL):
        if os.path.exists(os.path.join(SRC, f'rstone_{name}.png')):
            print('painted art present, skip:', name)
            continue
        c = fit128(make_rstone(name, i + 1))
        c.save(os.path.join(OUT, f'rstone_{name}.webp'), quality=86, method=6, alpha_quality=90)
        m += 1
        if rsheet:
            rsheet.alpha_composite(c, (i * 128, 0))
    print(f'{n} stand-in family stones, {m} rarity stones -> {os.path.relpath(OUT)}')
    if rsheet:
        rsheet.save(argv[argv.index('--rsheet') + 1])
    if sheet:
        sheet.save(argv[argv.index('--sheet') + 1])


if __name__ == '__main__':
    main(sys.argv[1:])
