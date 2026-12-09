"""Battle HUD art: magic circles under units (greyscale, additive, tinted in-engine) and the
pixel damage-number font (baked colour rows).

usage: python3 art/hud.py
"""
from __future__ import annotations

import math
import os

import numpy as np
from PIL import Image, ImageDraw

from glow import blur

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.join(HERE, '..', 'game', 'public', 'assets')
N, SS = 160, 4  # circle texture size, supersampling


# ------------------------------------------------------------------ magic circles
class Circle:
    def __init__(self):
        self.im = Image.new('L', (N * SS, N * SS), 0)
        self.d = ImageDraw.Draw(self.im)
        self.c = N * SS / 2

    def P(self, r, a):
        return (self.c + math.cos(a) * r * SS, self.c + math.sin(a) * r * SS)

    def ring(self, r, w=1.0, v=255):
        self.d.ellipse([self.c - r * SS, self.c - r * SS, self.c + r * SS, self.c + r * SS], outline=v, width=max(1, round(w * SS)))

    def arc(self, r, a0, a1, w=1.0, v=255):
        self.d.arc([self.c - r * SS, self.c - r * SS, self.c + r * SS, self.c + r * SS], math.degrees(a0), math.degrees(a1), fill=v, width=max(1, round(w * SS)))

    def line(self, r0, a0, r1, a1, w=1.0, v=255):
        self.d.line([self.P(r0, a0), self.P(r1, a1)], fill=v, width=max(1, round(w * SS)))

    def poly(self, r, n, rot=0.0, w=1.0, step=1, v=255):
        pts = [self.P(r, rot + i * step * 2 * math.pi / n) for i in range(n)]
        for i in range(n):
            self.d.line([pts[i], pts[(i + 1) % n]], fill=v, width=max(1, round(w * SS)))

    def dot(self, r, a, rad, v=255, hollow=False):
        x, y = self.P(r, a)
        box = [x - rad * SS, y - rad * SS, x + rad * SS, y + rad * SS]
        if hollow:
            self.d.ellipse(box, outline=v, width=SS)
        else:
            self.d.ellipse(box, fill=v)

    def glyph(self, r, a, size, seed):
        """a small angular rune made of 3-4 strokes on a 3x3 lattice, upright toward the centre"""
        rng = np.random.default_rng(seed)
        pts = [(i, j) for i in (-1, 0, 1) for j in (-1, 0, 1)]
        cur = pts[rng.integers(9)]
        for _ in range(int(rng.integers(3, 5))):
            nxt = pts[rng.integers(9)]
            if nxt == cur:
                continue
            ends = []
            for (u, v2) in (cur, nxt):
                rr = r + v2 * size
                aa = a + u * size / r
                ends.append(self.P(rr, aa))
            self.d.line(ends, fill=235, width=max(1, round(0.9 * SS)))
            cur = nxt

    def done(self, name, glow=0.55):
        a = np.asarray(self.im.resize((N, N), Image.LANCZOS), dtype=np.float64) / 255
        out = np.clip(a + blur(a, 2.2) * glow * 2.2 + blur(a, 6) * glow, 0, 1)
        y, x = np.mgrid[0:N, 0:N]
        d = np.hypot(x - N / 2 + 0.5, y - N / 2 + 0.5) / (N / 2)
        out *= np.clip((1.0 - d) * 12, 0, 1)  # nothing touches the texture edge
        Image.fromarray((out * 255).astype(np.uint8)).save(os.path.join(GAME, 'glow', f'{name}.png'), optimize=True)


TAU = 2 * math.pi


def mc_knight():
    """order: clean double ring, rune band, eight-point star"""
    c = Circle()
    c.ring(72, 1.6); c.ring(68, 0.7)
    c.ring(54, 0.8)
    for i in range(12):
        c.glyph(61, i * TAU / 12, 3.6, 100 + i)
    c.poly(54, 4, 0, 0.9); c.poly(54, 4, TAU / 8, 0.9)
    c.ring(30, 0.7)
    for i in range(8):
        c.line(30, i * TAU / 8, 38.2, i * TAU / 8, 0.8)
    for i in range(4):
        c.dot(72, i * TAU / 4 + TAU / 8, 3.2)
    c.done('mc_knight')


def mc_crown():
    """outer layer for high rarity: orbiting gems joined by arcs, with rays"""
    c = Circle()
    c.ring(76, 0.8)
    for i in range(6):
        a = i * TAU / 6
        c.arc(70, a + 0.16, a + TAU / 6 - 0.16, 1.4)
        c.dot(70, a, 4.2, hollow=True); c.dot(70, a, 1.8)
        c.line(60, a + TAU / 12, 66, a + TAU / 12, 1.0)
    for i in range(24):
        c.line(76, i * TAU / 24, 78.5, i * TAU / 24, 0.8, 200)
    c.done('mc_crown')


def mc_foe():
    """hostile: broken ring, inward thorns, inverted triangle"""
    c = Circle()
    for i in range(3):
        a = i * TAU / 3 - TAU / 4
        c.arc(72, a + 0.12, a + TAU / 3 - 0.12, 1.8)
    c.ring(62, 0.7)
    for i in range(18):
        a = i * TAU / 18
        c.line(72, a - 0.05, 62 if i % 2 else 56, a, 1.0)
        c.line(72, a + 0.05, 62 if i % 2 else 56, a, 1.0)
    c.poly(50, 3, TAU / 4, 1.2)
    c.poly(50, 3, -TAU / 4, 0.7, v=170)
    c.ring(22, 0.9)
    for i in range(3):
        c.dot(50, TAU / 4 + i * TAU / 3, 3.0)
    c.done('mc_foe')


def mc_boss():
    """boss: wide seal with a hexagram, two rune bands and claw marks"""
    c = Circle()
    c.ring(76, 2.0); c.ring(71, 0.8); c.ring(58, 1.0); c.ring(46, 0.7)
    for i in range(16):
        c.glyph(64.5, i * TAU / 16, 3.8, 300 + i)
    for i in range(10):
        c.glyph(52, i * TAU / 10 + 0.2, 3.0, 400 + i)
    c.poly(46, 6, TAU / 12, 1.3, step=2); c.poly(46, 3, -TAU / 4, 1.3); c.poly(46, 3, TAU / 4, 1.3)
    c.ring(20, 1.2)
    for i in range(6):
        a = i * TAU / 6
        c.line(20, a, 27, a, 1.0)
        c.dot(76, a + TAU / 12, 3.6)
        c.arc(82, a - 0.2, a + 0.2, 1.0, 190)
    c.done('mc_boss', glow=0.7)


# ------------------------------------------------------------------ damage numbers
GLYPHS = {
    '0': ['.XXXX.', 'XX..XX', 'XX..XX', 'XX..XX', 'XX..XX', 'XX..XX', 'XX..XX', '.XXXX.'],
    '1': ['..XX..', '.XXX..', 'XXXX..', '..XX..', '..XX..', '..XX..', '..XX..', 'XXXXXX'],
    '2': ['.XXXX.', 'XX..XX', '....XX', '...XX.', '..XX..', '.XX...', 'XX....', 'XXXXXX'],
    '3': ['.XXXX.', 'XX..XX', '....XX', '..XXX.', '....XX', '....XX', 'XX..XX', '.XXXX.'],
    '4': ['...XXX', '..XXXX', '.XX.XX', 'XX..XX', 'XXXXXX', '....XX', '....XX', '....XX'],
    '5': ['XXXXXX', 'XX....', 'XX....', 'XXXXX.', '....XX', '....XX', 'XX..XX', '.XXXX.'],
    '6': ['.XXXX.', 'XX..XX', 'XX....', 'XXXXX.', 'XX..XX', 'XX..XX', 'XX..XX', '.XXXX.'],
    '7': ['XXXXXX', '....XX', '...XX.', '...XX.', '..XX..', '..XX..', '.XX...', '.XX...'],
    '8': ['.XXXX.', 'XX..XX', 'XX..XX', '.XXXX.', 'XX..XX', 'XX..XX', 'XX..XX', '.XXXX.'],
    '9': ['.XXXX.', 'XX..XX', 'XX..XX', 'XX..XX', '.XXXXX', '....XX', 'XX..XX', '.XXXX.'],
    '+': ['......', '..XX..', '..XX..', 'XXXXXX', 'XXXXXX', '..XX..', '..XX..', '......'],
    '-': ['......', '......', '......', 'XXXXXX', 'XXXXXX', '......', '......', '......'],
    '!': ['..XX..', '..XX..', '..XX..', '..XX..', '..XX..', '......', '..XX..', '..XX..'],
}
ORDER = '0123456789+-!'
CW, CH = 12, 13  # cell: 6 glyph px + 2 slant + 2px outline each side
# rows: (top colour, bottom colour, highlight, outline)
ROWS = {
    'white': ((255, 255, 255), (196, 204, 226), (255, 255, 255), (22, 16, 34)),
    'crit': ((255, 250, 190), (255, 138, 28), (255, 255, 240), (96, 16, 10)),
    'hurt': ((255, 196, 186), (232, 58, 66), (255, 236, 230), (52, 8, 18)),
    'heal': ((214, 255, 200), (62, 208, 108), (244, 255, 240), (10, 46, 26)),
}


def dmgfont():
    sheet = Image.new('RGBA', (CW * len(ORDER), CH * len(ROWS)), (0, 0, 0, 0))
    px = sheet.load()
    for ri, (top, bot, hi, out) in enumerate(ROWS.values()):
        for gi, ch in enumerate(ORDER):
            g = GLYPHS[ch]
            fill = set()
            for y, row in enumerate(g):
                slant = (7 - y) // 3  # italic: upper rows lean right
                for x, cx in enumerate(row):
                    if cx == 'X':
                        fill.add((2 + x + slant, 2 + y))
            ox, oy = gi * CW, ri * CH
            for (x, y) in fill:  # outline (2px) and a drop shadow below
                for dx in range(-2, 3):
                    for dy in range(-2, 4):
                        if abs(dx) + abs(dy) > 3 and dy < 3:
                            continue
                        p = (x + dx, y + dy)
                        if p in fill or not (0 <= p[0] < CW and 0 <= p[1] < CH):
                            continue
                        near = abs(dx) <= 1 and abs(dy) <= 1
                        a = 255 if near else 150 if dy < 3 else 90
                        cur = px[ox + p[0], oy + p[1]]
                        if cur[3] < a:
                            px[ox + p[0], oy + p[1]] = (*out, a)
            for (x, y) in fill:
                t = (y - 2) / 7
                col = tuple(round(top[i] + (bot[i] - top[i]) * t) for i in range(3))
                if (x, y - 1) not in fill and y - 2 < 3:
                    col = hi  # lit top edge
                if (x, y + 1) not in fill:
                    col = tuple(round(c * 0.82) for c in col)  # shaded underside
                px[ox + x, oy + y] = (*col, 255)
    os.makedirs(os.path.join(GAME, 'ui'), exist_ok=True)
    sheet.save(os.path.join(GAME, 'ui', 'dmgfont.png'), optimize=True)
    return sheet


if __name__ == '__main__':
    mc_knight(); mc_crown(); mc_foe(); mc_boss()
    s = dmgfont()
    prev = Image.new('RGB', (N * 4 + s.width * 4, max(N, s.height * 4)), (20, 16, 28))
    for i, n in enumerate(['mc_knight', 'mc_crown', 'mc_foe', 'mc_boss']):
        prev.paste(Image.open(os.path.join(GAME, 'glow', f'{n}.png')).convert('RGB'), (i * N, 0))
    big = s.resize((s.width * 4, s.height * 4), Image.NEAREST)
    prev.paste(big, (N * 4, 0), big)
    prev.save('/tmp/claude-0/s/799442478107/scratchpad/hud_prev.png')
