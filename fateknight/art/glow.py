"""Glow VFX textures: smooth light on pure black, drawn in-game with additive blending.

Pixel-art characters stay crisp; these are deliberately soft (bloom, aura, energy spirits).
White textures are saved greyscale and tinted in-engine; the summoned creatures are baked
in colour so their cores burn white-hot while the rims keep their hue.

usage: python3 art/glow.py [--preview]
"""
from __future__ import annotations

import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'game', 'public', 'assets', 'glow')
SS = 4  # supersampling for antialiased shapes

PALETTES = {
    'gold': (1.0, 0.70, 0.26),
    'fire': (1.0, 0.42, 0.10),
    'dark': (0.78, 0.26, 1.0),
    'holy': (0.62, 0.92, 1.0),
}


# ------------------------------------------------------------------ helpers
def blur(a: np.ndarray, sigma: float) -> np.ndarray:
    if sigma <= 0:
        return a
    p = int(sigma * 3) + 2
    b = np.pad(a, p)
    h, w = b.shape
    y = np.fft.fftfreq(h)[:, None]
    x = np.fft.fftfreq(w)[None, :]
    g = np.exp(-2 * (math.pi ** 2) * (sigma ** 2) * (x ** 2 + y ** 2))
    r = np.real(np.fft.ifft2(np.fft.fft2(b) * g))
    return r[p:-p, p:-p]


class Mask:
    """Antialiased drawing surface returning a float [0,1] mask."""

    def __init__(self, w: int, h: int):
        self.w, self.h = w, h
        self.im = Image.new('L', (w * SS, h * SS), 0)
        self.d = ImageDraw.Draw(self.im)

    def _p(self, pts):
        return [(x * SS, y * SS) for x, y in pts]

    def poly(self, pts, v=255):
        self.d.polygon(self._p(pts), fill=v)

    def ellipse(self, cx, cy, rx, ry, v=255, rot=0.0):
        if rot == 0:
            self.d.ellipse([(cx - rx) * SS, (cy - ry) * SS, (cx + rx) * SS, (cy + ry) * SS], fill=v)
        else:
            pts = [(cx + rx * math.cos(t) * math.cos(rot) - ry * math.sin(t) * math.sin(rot),
                    cy + rx * math.cos(t) * math.sin(rot) + ry * math.sin(t) * math.cos(rot))
                   for t in np.linspace(0, 2 * math.pi, 64)]
            self.poly(pts, v)

    def line(self, pts, width, v=255):
        self.d.line(self._p(pts), fill=v, width=max(1, int(width * SS)), joint='curve')

    def stroke(self, pts, w0, w1, v=255):
        """Tapered stroke along a polyline (w0 at start, w1 at end)."""
        pts = list(pts)
        n = len(pts)
        left, right = [], []
        for i, (x, y) in enumerate(pts):
            ax, ay = pts[max(0, i - 1)]
            bx, by = pts[min(n - 1, i + 1)]
            dx, dy = bx - ax, by - ay
            L = math.hypot(dx, dy) or 1
            nx, ny = -dy / L, dx / L
            w = (w0 + (w1 - w0) * i / max(1, n - 1)) / 2
            left.append((x + nx * w, y + ny * w))
            right.append((x - nx * w, y - ny * w))
        self.poly(left + right[::-1], v)

    def get(self) -> np.ndarray:
        return np.asarray(self.im.resize((self.w, self.h), Image.LANCZOS), dtype=np.float32) / 255.0


def curve(p0, p1, p2, n=24):
    """Quadratic bezier points."""
    out = []
    for i in range(n):
        t = i / (n - 1)
        x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0]
        y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]
        out.append((x, y))
    return out


def edge(m: np.ndarray, w=1.2) -> np.ndarray:
    b = blur(m, w)
    gy, gx = np.gradient(b)
    return np.clip(np.hypot(gx, gy) * 2.4 * w, 0, 1)


def bloom(core: np.ndarray, spread=((3, 0.55), (9, 0.45), (22, 0.35))) -> np.ndarray:
    out = core.copy()
    for s, wgt in spread:
        out += blur(core, s) * wgt
    return out


def tone(I: np.ndarray, gain=(1, 1, 1), k=1.6) -> np.ndarray:
    I = np.maximum(I, 0)
    ch = [1 - np.exp(-I * g * k) for g in gain]
    return np.clip(np.stack(ch, -1) * 255, 0, 255).astype(np.uint8)


def fade_border(I: np.ndarray, px=6) -> np.ndarray:
    h, w = I.shape
    y = np.minimum(np.arange(h), np.arange(h)[::-1])[:, None]
    x = np.minimum(np.arange(w), np.arange(w)[::-1])[None, :]
    return I * np.clip(np.minimum(x, y) / px, 0, 1)


def grid(w, h):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    return x - (w - 1) / 2, y - (h - 1) / 2


def save_grey(name, I, k=1.6):
    I = fade_border(I)
    im = Image.fromarray(tone(I, (1, 1, 1), k)[..., 0], 'L')
    im.save(os.path.join(OUT, f'{name}.png'), optimize=True)
    return im


def save_col(name, I, pal, k=1.6):
    I = fade_border(I)
    im = Image.fromarray(tone(I, PALETTES[pal], k), 'RGB')
    im.save(os.path.join(OUT, f'{name}.png'), optimize=True)
    return im


# ------------------------------------------------------------------ generic (white, tinted in-engine)
def flare():
    x, y = grid(128, 128)
    r = np.hypot(x, y)
    return np.exp(-r / 9) * 2.2 + np.exp(-(r / 30) ** 2) * 0.6


def star():
    x, y = grid(192, 192)
    r = np.hypot(x, y) + 1e-3
    I = np.exp(-r / 6) * 2.5
    for ang, length, wid in ((0, 92, 1.6), (math.pi / 2, 92, 1.6), (math.pi / 4, 44, 1.2), (-math.pi / 4, 44, 1.2)):
        u = x * math.cos(ang) + y * math.sin(ang)
        v = -x * math.sin(ang) + y * math.cos(ang)
        I += np.exp(-(v / (wid * (1 + np.abs(u) / 40))) ** 2) * np.clip(1 - np.abs(u) / length, 0, 1) ** 1.6 * 1.6
    I += np.exp(-(r / 26) ** 2) * 0.35
    return I


def ring():
    x, y = grid(256, 256)
    r = np.hypot(x, y)
    return np.exp(-((r - 112) / 3.2) ** 2) * 1.6 + np.exp(-((r - 108) / 12) ** 2) * 0.5


def slash():
    m = Mask(256, 256)
    # crescent: big disk minus offset disk, tapering naturally at the tips
    outer, inner = Mask(256, 256), Mask(256, 256)
    outer.ellipse(118, 128, 104, 104)
    inner.ellipse(92, 128, 96, 102)
    cres = np.clip(outer.get() - inner.get(), 0, 1)
    x, y = grid(256, 256)
    # brighten toward the outer rim and fade the lower tip (motion direction: top -> bottom)
    rim = np.exp(-((np.hypot(x + 10, y) - 102) / 7) ** 2)
    fall = np.clip(0.35 + (y + 128) / 256 * 0.9, 0, 1)[::-1]
    core = cres * (0.45 + rim * 1.4) * fall
    del m
    return bloom(core, ((2, 0.6), (7, 0.5), (18, 0.3)))


def beam():
    w, h = 96, 384
    x, y = grid(w, h)
    yy = (y + h / 2) / h  # 0 top .. 1 bottom
    prof = np.exp(-(x / 7) ** 2) * 1.8 + np.exp(-(x / 20) ** 2) * 0.6
    I = prof * np.clip(yy * 1.4, 0, 1) ** 1.3
    base = np.exp(-((y - h / 2 + 18) / 10) ** 2 - (x / 30) ** 2) * 1.4
    return I + base


def runes():
    S = 256
    m = Mask(S, S)
    c = S / 2
    for r, w in ((118, 2.2), (104, 1.4), (70, 1.8), (62, 1.0)):
        m.d.ellipse([(c - r) * SS, (c - r) * SS, (c + r) * SS, (c + r) * SS], outline=255, width=int(w * SS))
    # hexagram
    for off in (0, math.pi / 3):
        pts = [(c + 70 * math.cos(off + k * 2 * math.pi / 3 - math.pi / 2), c + 70 * math.sin(off + k * 2 * math.pi / 3 - math.pi / 2)) for k in range(3)]
        m.line(pts + [pts[0]], 1.6)
    # rune glyphs in the outer band
    rng = np.random.default_rng(7)
    for k in range(18):
        a = k / 18 * 2 * math.pi
        gx, gy = c + 111 * math.cos(a), c + 111 * math.sin(a)
        ta, na = (-math.sin(a), math.cos(a)), (math.cos(a), math.sin(a))
        for _ in range(3):
            u0, v0 = rng.uniform(-4, 4), rng.uniform(-4, 4)
            u1, v1 = rng.uniform(-4, 4), rng.uniform(-4, 4)
            m.line([(gx + ta[0] * u0 + na[0] * v0, gy + ta[1] * u0 + na[1] * v0),
                    (gx + ta[0] * u1 + na[0] * v1, gy + ta[1] * u1 + na[1] * v1)], 1.1)
    for k in range(6):
        a = k / 6 * 2 * math.pi - math.pi / 2
        m.ellipse(c + 87 * math.cos(a), c + 87 * math.sin(a), 4, 4)
    m.ellipse(c, c, 6, 6)
    core = m.get()
    return bloom(core * 1.1, ((2, 0.7), (6, 0.45), (16, 0.25)))


def streak():
    x, y = grid(128, 24)
    u = (x + 64) / 128  # 0 tail .. 1 head
    I = np.exp(-(y / (0.6 + 2.6 * u)) ** 2) * u ** 1.6 * 2.0
    I += np.exp(-((x - 52) / 6) ** 2 - (y / 3) ** 2) * 1.5
    return I


def orb():
    x, y = grid(48, 48)
    r = np.hypot(x, y)
    return np.exp(-(r / 6) ** 2) * 2.6 + np.exp(-r / 7) * 0.7


def flame():
    w, h = 64, 96
    x, y = grid(w, h)
    yy = (y + h / 2) / h  # 0 top .. 1 bottom
    width = 4 + 20 * np.sin(np.clip(yy, 0, 1) * math.pi * 0.85) ** 1.2
    I = np.exp(-(x / width) ** 2) * np.clip((yy - 0.05) * 2.2, 0, 1)
    I *= np.exp(-((yy - 0.7) / 0.45) ** 2) * 1.8
    I += np.exp(-(x / 6) ** 2 - ((yy - 0.72) / 0.12) ** 2) * 1.4
    return I


def shard():
    x, y = grid(48, 48)
    I = np.exp(-np.hypot(x, y) / 2.5) * 2
    for ang in (0, math.pi / 2):
        u = x * math.cos(ang) + y * math.sin(ang)
        v = -x * math.sin(ang) + y * math.cos(ang)
        I += np.exp(-(v / 1.1) ** 2) * np.clip(1 - np.abs(u) / 22, 0, 1) ** 2 * 1.8
    return I


def claw():
    m = Mask(160, 160)
    for k, off in enumerate((-26, 0, 26)):
        pts = curve((40 + off, 18), (92 + off, 70), (70 + off, 148))
        m.stroke(pts, 1, 11 - abs(k - 1) * 2)
    core = m.get()
    return bloom(core * 1.3, ((2, 0.6), (6, 0.5), (16, 0.3)))


# ------------------------------------------------------------------ energy creatures (baked colour)
def spirit(fill: np.ndarray, details: np.ndarray, body=0.30) -> np.ndarray:
    """Energy-spirit look: translucent swirling body, white-hot outline and inner detail lines."""
    e = edge(fill, 1.3)
    h, w = fill.shape
    rng = np.random.default_rng(h * 31 + w)
    swirl = blur(rng.random((h, w)).astype(np.float32), 5)
    swirl = (swirl - swirl.min()) / (np.ptp(swirl) + 1e-6)
    inner = fill * (0.25 + 0.75 * swirl) * body * 0.55
    inner += blur(fill, 10) * fill * body * 0.35  # brighter toward the thick middle
    lines = e * 1.25 + details * 1.35
    return bloom(lines, ((2, 0.6), (6, 0.5), (16, 0.42), (34, 0.3))) + blur(inner, 1.5) + blur(fill, 20) * 0.25


def lion():
    W, H = 420, 270
    f, d = Mask(W, H), Mask(W, H)
    # hind legs (stretched back)
    f.stroke([(150, 150), (110, 180), (70, 200), (34, 214)], 34, 12)
    f.stroke([(140, 140), (100, 160), (60, 166), (28, 176)], 30, 11)
    # body + chest
    f.ellipse(180, 134, 100, 40, rot=-0.12)
    f.ellipse(268, 120, 52, 50)
    # front legs (reaching forward, paws spread)
    f.stroke([(286, 140), (330, 160), (372, 168), (398, 160)], 30, 12)
    f.stroke([(268, 152), (300, 186), (344, 204), (372, 204)], 28, 12)
    # tail with flame tuft
    tail = curve((92, 122), (40, 120), (18, 64), 30)
    f.stroke(tail, 9, 5)
    f.ellipse(18, 60, 13, 17, rot=0.5)
    # mane: flame spikes sweeping back
    cx, cy = 300, 96
    spikes = []
    for k in range(17):
        a = -math.pi * 0.95 + k / 16 * math.pi * 1.6
        r0 = 40
        r1 = 72 + 14 * math.sin(k * 2.3)
        sweep = -0.32
        spikes += [(cx + r0 * math.cos(a - 0.12), cy + r0 * math.sin(a - 0.12)),
                   (cx + r1 * math.cos(a + sweep), cy + r1 * math.sin(a + sweep)),
                   (cx + r0 * math.cos(a + 0.12), cy + r0 * math.sin(a + 0.12))]
    f.poly(spikes)
    f.ellipse(cx, cy, 52, 50)
    # head + muzzle + open jaw
    f.ellipse(322, 92, 32, 28)
    f.poly([(330, 78), (376, 84), (384, 96), (352, 106), (332, 108)])
    f.poly([(334, 110), (370, 114), (376, 124), (338, 126)])
    f.poly([(312, 66), (300, 44), (326, 60)])  # ear
    fill = f.get()
    # details: mane strands, eye, mouth, muscle arcs, claws
    for k in range(9):
        a = -math.pi * 0.85 + k / 8 * math.pi * 1.4
        d.stroke(curve((cx + 30 * math.cos(a), cy + 30 * math.sin(a)),
                       (cx + 50 * math.cos(a + 0.1), cy + 50 * math.sin(a + 0.1)),
                       (cx + 66 * math.cos(a - 0.3), cy + 66 * math.sin(a - 0.3)), 12), 3, 0.5)
    d.poly([(336, 84), (350, 82), (346, 88)])  # eye
    d.line([(352, 108), (376, 110)], 2)  # mouth gap
    d.line([(370, 104), (372, 112)], 2)  # fang
    d.line(curve((150, 112), (190, 100), (240, 108)), 2)
    d.line(curve((240, 136), (262, 152), (290, 150)), 1.6)
    d.line(curve((110, 140), (130, 156), (150, 150)), 1.6)
    for px, py in ((398, 160), (372, 204)):
        for k in range(3):
            d.line([(px - 4, py - 6 + k * 5), (px + 8, py - 4 + k * 5)], 1.4)
    det = d.get()
    return spirit(fill, det)


def dragon_head():
    W, H = 300, 210
    f, d = Mask(W, H), Mask(W, H)
    # neck mane fins (behind the skull, pointing back)
    for k in range(6):
        bx, by = 96 - k * 8, 76 + k * 14
        f.poly([(bx + 14, by - 6), (bx - 46 - k * 4, by - 18 + k * 6), (bx + 6, by + 12)])
    # horns
    f.stroke(curve((112, 70), (70, 30), (14, 26), 28), 16, 2)
    f.stroke(curve((98, 82), (60, 64), (18, 72), 28), 12, 2)
    # skull, brow, snout, jaw
    f.ellipse(122, 104, 50, 40)
    f.poly([(120, 72), (180, 76), (262, 92), (286, 100), (284, 112), (252, 116), (150, 126)])
    f.poly([(140, 124), (236, 138), (266, 152), (258, 160), (220, 158), (140, 148)])
    f.ellipse(268, 96, 14, 10)  # nose bulb
    fill = f.get()
    # whiskers (long, flowing back) drawn into details so they glow hard
    d.stroke(curve((262, 112), (200, 170), (110, 196), 36), 4, 0.6)
    d.stroke(curve((256, 92), (210, 30), (140, 8), 36), 4, 0.6)
    d.poly([(170, 86), (196, 88), (186, 96)])  # eye
    d.line(curve((140, 84), (170, 74), (200, 84)), 2.2)  # brow ridge
    for k in range(6):  # teeth
        tx = 170 + k * 15
        d.poly([(tx, 118 + k * 0.6), (tx + 6, 118 + k * 0.6), (tx + 3, 128)])
        d.poly([(tx + 4, 140 + k * 2), (tx + 10, 140 + k * 2), (tx + 7, 132 + k * 2)])
    d.line(curve((60, 110), (90, 130), (120, 128)), 1.6)
    det = d.get()
    return spirit(fill, det, 0.34)


def dragon_seg():
    W, H = 110, 110
    f, d = Mask(W, H), Mask(W, H)
    f.ellipse(55, 60, 32, 28)
    f.poly([(30, 44), (62, 8), (66, 14), (72, 42)])  # dorsal fin (swept back)
    fill = f.get()
    d.line(curve((34, 76), (55, 88), (78, 76)), 2)  # belly plate
    d.line(curve((40, 52), (52, 60), (40, 70)), 1.4)  # scale chevrons
    d.line(curve((58, 50), (70, 60), (58, 72)), 1.4)
    det = d.get()
    return spirit(fill, det, 0.28)


def dragon_tail():
    W, H = 140, 110
    f, d = Mask(W, H), Mask(W, H)
    f.stroke([(130, 56), (90, 56), (50, 54)], 34, 10)
    f.poly([(60, 54), (8, 14), (30, 54), (6, 96)])
    fill = f.get()
    d.stroke(curve((56, 54), (30, 40), (10, 18)), 2, 0.5)
    d.stroke(curve((56, 54), (30, 70), (8, 92)), 2, 0.5)
    det = d.get()
    return spirit(fill, det, 0.3)


def dragon_claw():
    W, H = 90, 90
    f, d = Mask(W, H), Mask(W, H)
    f.stroke([(20, 20), (40, 48), (56, 62)], 16, 10)
    for k in range(3):
        f.stroke(curve((54, 60), (72 + k * 4, 52 + k * 10), (82, 68 + k * 9), 10), 6, 1)
    fill = f.get()
    return spirit(fill, d.get(), 0.3)


def sword():
    W, H = 120, 420
    f, d = Mask(W, H), Mask(W, H)
    f.poly([(48, 120), (72, 120), (70, 380), (60, 414), (50, 380)])  # blade (pointing down)
    f.poly([(14, 104), (106, 104), (96, 122), (24, 122)])  # crossguard
    f.ellipse(14, 112, 10, 12)
    f.ellipse(106, 112, 10, 12)
    f.poly([(53, 30), (67, 30), (66, 104), (54, 104)])  # grip
    f.ellipse(60, 22, 14, 14)  # pommel
    fill = f.get()
    d.line([(60, 130), (60, 380)], 2.4)  # fuller
    for k in range(6):
        y = 150 + k * 38
        d.line([(56, y), (64, y + 8), (56, y + 16)], 1.4)
    det = d.get()
    return spirit(fill, det, 0.36)


# ------------------------------------------------------------------ skill VFX shapes (phase 2)
def arc():
    """thin swing trail: a quarter-circle band, bright leading edge (angle 0 = +x), fading tail"""
    S = 192
    x, y = grid(S, S)
    r = np.hypot(x, y)
    a = np.arctan2(y, x)  # -pi..pi
    # band from -100deg (tail) to 0deg (head)
    t = np.clip((a + math.radians(100)) / math.radians(100), 0, 1) * (a <= 0.02) * (a >= -math.radians(100))
    width = 2.0 + 9.0 * t ** 1.4
    band = np.exp(-((r - 80) / width) ** 2) * (t ** 1.2)
    edge_ = np.exp(-((r - 80 - width * 0.6) / 1.6) ** 2) * t ** 2
    return bloom(band * 1.2 + edge_ * 1.4, ((2, 0.6), (6, 0.4)))


def thorn():
    """upright spike, base at the bottom (roots, bone spikes, thorn lances)"""
    m = Mask(48, 128)
    m.poly([(24, 4), (33, 120), (24, 126), (15, 120)])
    m.poly([(27, 52), (40, 40), (29, 62)])
    m.poly([(21, 78), (8, 66), (19, 88)])
    core = m.get()
    return bloom(core * 1.1 + edge(core, 1.0) * 0.6, ((2, 0.5), (5, 0.3)))


def feather():
    m = Mask(32, 72)
    pts = curve((16, 4), (26, 36), (16, 68))
    pts2 = curve((16, 68), (5, 36), (16, 4))
    m.poly(pts + pts2)
    core = m.get() * 0.8
    d = Mask(32, 72)
    d.line(curve((16, 8), (17, 38), (16, 70)), 1.2)
    for k in range(6):
        yy = 16 + k * 8
        d.line([(16, yy), (24, yy - 5)], 0.8)
        d.line([(16, yy), (8, yy - 5)], 0.8)
    return bloom(core + d.get() * 0.8, ((2, 0.5), (5, 0.3)))


def wing():
    """one spread wing (left side of the body), feathers fanning out to the left"""
    m = Mask(160, 128)
    for k in range(7):
        a = math.radians(200 + k * 14)
        L = 70 + 10 * math.sin(k / 6 * math.pi)
        x0, y0 = 150, 100
        x1, y1 = x0 + math.cos(a) * L * 1.4, y0 + math.sin(a) * L
        m.stroke(curve((x0, y0), ((x0 + x1) / 2, (y0 + y1) / 2 - 10), (x1, y1)), 16, 4)
    core = m.get() * 0.7
    return bloom(core + edge(core, 1.2) * 0.9, ((2, 0.5), (6, 0.35), (14, 0.2)))


def hexcell():
    """hexagon shield cell outline with a faint fill"""
    m, f = Mask(96, 96), Mask(96, 96)
    pts = [(48 + 40 * math.cos(math.pi / 3 * k + math.pi / 6), 48 + 40 * math.sin(math.pi / 3 * k + math.pi / 6)) for k in range(6)]
    m.line(pts + [pts[0]], 3.0)
    f.poly(pts)
    return bloom(m.get() * 1.3 + f.get() * 0.18, ((2, 0.6), (6, 0.4)))


def leaf():
    m = Mask(32, 48)
    m.poly(curve((16, 2), (30, 22), (16, 46)) + curve((16, 46), (2, 22), (16, 2)))
    d = Mask(32, 48)
    d.line([(16, 6), (16, 44)], 1.0)
    return bloom(m.get() * 0.9 + d.get() * 0.5, ((2, 0.5), (4, 0.3)))


def crack():
    """ground cracks radiating from a point (flattened in engine)"""
    m = Mask(128, 128)
    rng = np.random.default_rng(11)
    for k in range(7):
        a = k / 7 * 2 * math.pi + rng.uniform(-0.3, 0.3)
        x, y, w = 64.0, 64.0, 3.2
        pts = [(x, y)]
        for _ in range(5):
            a += rng.uniform(-0.5, 0.5)
            x += math.cos(a) * rng.uniform(8, 13); y += math.sin(a) * rng.uniform(8, 13)
            pts.append((x, y))
        m.stroke(pts, w, 0.6)
    core = m.get()
    return bloom(core * 1.4, ((2, 0.6), (5, 0.35)))


def petal():
    m = Mask(40, 64)
    m.poly(curve((20, 62), (40, 26), (20, 2)) + curve((20, 2), (0, 26), (20, 62)))
    core = m.get()
    return bloom(core * 0.8 + edge(core, 1.0) * 0.8, ((2, 0.5), (5, 0.3)))


GREY = {
    'flare': (flare, 1.4), 'star': (star, 1.6), 'ring': (ring, 1.6), 'slash': (slash, 1.5), 'beam': (beam, 1.4),
    'runes': (runes, 1.5), 'streak': (streak, 1.6), 'orb': (orb, 1.5), 'flame': (flame, 1.6), 'shard': (shard, 1.7),
    'claw': (claw, 1.5),
    'arc': (arc, 1.6), 'thorn': (thorn, 1.6), 'feather': (feather, 1.6), 'wing': (wing, 1.5), 'hexcell': (hexcell, 1.6),
    'leaf': (leaf, 1.6), 'crack': (crack, 1.6), 'petal': (petal, 1.6),
}
COLOUR = {
    'lion_gold': (lion, 'gold'),
    'dhead_gold': (dragon_head, 'gold'), 'dseg_gold': (dragon_seg, 'gold'), 'dtail_gold': (dragon_tail, 'gold'), 'dclaw_gold': (dragon_claw, 'gold'),
    'dhead_fire': (dragon_head, 'fire'), 'dseg_fire': (dragon_seg, 'fire'), 'dtail_fire': (dragon_tail, 'fire'), 'dclaw_fire': (dragon_claw, 'fire'),
    'sword_dark': (sword, 'dark'),
}


def main():
    os.makedirs(OUT, exist_ok=True)
    cache, ims = {}, {}
    for k, (fn, kk) in GREY.items():
        ims[k] = save_grey(k, fn(), kk)
    for k, (fn, pal) in COLOUR.items():
        if fn not in cache:
            cache[fn] = fn()
        ims[k] = save_col(k, cache[fn], pal)
    keys = list(GREY) + list(COLOUR)
    with open(os.path.join(OUT, 'glow.json'), 'w') as fh:
        import json
        json.dump(keys, fh)
    if '--preview' in sys.argv:
        prev = os.path.join(HERE, 'preview')
        os.makedirs(prev, exist_ok=True)
        cols, cw, ch = 6, 430, 430
        sheet = Image.new('RGB', (cols * cw, math.ceil(len(ims) / cols) * ch), (8, 6, 14))
        for i, (k, im) in enumerate(ims.items()):
            im = im.convert('RGB')
            sheet.paste(im, ((i % cols) * cw + (cw - im.width) // 2 if im.width < cw else (i % cols) * cw,
                             (i // cols) * ch + max(0, (ch - im.height) // 2)))
        sheet.save(os.path.join(prev, 'glow_sheet.png'))
    total = sum(os.path.getsize(os.path.join(OUT, f'{k}.png')) for k in keys)
    print(f'{len(keys)} glow textures, {total / 1024:.0f} KB')


if __name__ == '__main__':
    main()
