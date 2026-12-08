"""Low-level pixel-art toolkit for FATEKNIGHT.

Every sprite is built from *parts*: each part is a binary mask drawn with crisp
(non-antialiased) primitives, shaded with a 4-tone material ramp (light from the
upper-left), then composited back-to-front. A final pass adds a dark selective
outline around the whole silhouette. This keeps every class consistent while
letting us generate many classes / frames from data.
"""
from __future__ import annotations

import math
from dataclasses import dataclass, field

import numpy as np
from PIL import Image, ImageDraw


def hex2rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))  # type: ignore


# Material ramps: [deep shadow, shadow, base, highlight]
RAMPS: dict[str, list[str]] = {
    'steel':     ['#232634', '#3f4559', '#6d7690', '#b4bdd3'],
    'steel_lt':  ['#3a3f52', '#5f6880', '#929cb6', '#dde3f0'],
    'iron_dark': ['#141219', '#24212e', '#3a3648', '#5d5873'],
    'gold':      ['#3d2a12', '#6b4c1f', '#a37b35', '#dcbc68'],
    'gold_lt':   ['#5a4219', '#8f6c2c', '#c9a04a', '#f4dc8e'],
    'blue':      ['#151c3a', '#22306a', '#34509c', '#5a7fcc'],
    'red':       ['#2c0a12', '#55142a', '#86213a', '#b8434f'],
    'blood':     ['#1e0509', '#430b14', '#6e1220', '#a3222e'],
    'white':     ['#5d5a6e', '#9a98ab', '#cfcde0', '#f5f3ff'],
    'leather':   ['#24160f', '#43291a', '#6a4329', '#946540'],
    'forest':    ['#0e1d15', '#1a3324', '#2b5236', '#477a4b'],
    'navy':      ['#0e0f24', '#1a1c40', '#2a2e63', '#434a91'],
    'rust':      ['#241510', '#4a2618', '#7a4024', '#a7643a'],
    'bone':      ['#4a4338', '#7d7362', '#b4aa92', '#e3dcc6'],
    'wood':      ['#26180d', '#47301a', '#6d4b29', '#94693d'],
    'moss':      ['#141d0c', '#26371a', '#3e5627', '#62803a'],
    'thorn':     ['#170e0b', '#2e1d15', '#4b3021', '#6e4b30'],
    'bronze_gr': ['#121a14', '#22302a', '#3a4b3c', '#5d7556'],
    'cloth_dk':  ['#100c14', '#1d1724', '#2e2638', '#463b54'],
    'purple':    ['#1a0e2a', '#2f1a4c', '#4c2c77', '#7448a8'],
}

OUTLINE = hex2rgb('#0d0a12')

GLOW = {
    'cyan': ['#2aa7b8', '#7ff3ff', '#e6ffff'],
    'red': ['#a11a2a', '#ff4a4a', '#ffd0c0'],
    'gold': ['#b0802a', '#ffd86a', '#fff6d0'],
    'purple': ['#6a2fb0', '#c38cff', '#f1e0ff'],
    'green': ['#3c8a2a', '#9cf06a', '#eaffd0'],
}


@dataclass
class Part:
    mask: np.ndarray          # bool HxW
    ramp: list[str] | None    # material ramp, or None for flat colour
    flat: str | None = None   # flat colour (glows, details)
    darken: int = 0           # shift ramp toward shadow (back limbs)
    rim: bool = True          # apply highlight / shadow edges


class Canvas:
    """Collects parts in draw order and renders them to an RGBA image."""

    def __init__(self, w: int, h: int):
        self.w, self.h = w, h
        self.parts: list[Part] = []
        self.overlay: list[tuple[np.ndarray, tuple[int, int, int]]] = []

    # ---- mask helpers -------------------------------------------------
    def new(self) -> tuple[Image.Image, ImageDraw.ImageDraw]:
        im = Image.new('1', (self.w, self.h), 0)
        return im, ImageDraw.Draw(im)

    def add(self, im: Image.Image, ramp=None, flat=None, darken=0, rim=True):
        m = np.array(im, dtype=bool)
        if m.any():
            self.parts.append(Part(m, ramp, flat, darken, rim))

    def add_overlay(self, im: Image.Image, color: str):
        """Pixels drawn after the outline pass (glows, eye lights)."""
        m = np.array(im, dtype=bool)
        if m.any():
            self.overlay.append((m, hex2rgb(color)))

    # ---- render ---------------------------------------------------------
    def render(self, outline=True) -> Image.Image:
        rgb = np.zeros((self.h, self.w, 3), np.uint8)
        alpha = np.zeros((self.h, self.w), bool)
        for p in self.parts:
            col = shade(p)
            rgb[p.mask] = col[p.mask]
            alpha |= p.mask
        if outline:
            dil = dilate4(alpha)
            edge = dil & ~alpha
            rgb[edge] = OUTLINE
            alpha |= edge
        for m, c in self.overlay:
            rgb[m] = c
            alpha |= m
        out = np.dstack([rgb, alpha.astype(np.uint8) * 255])
        return Image.fromarray(out, 'RGBA')


def dilate4(m: np.ndarray) -> np.ndarray:
    d = m.copy()
    d[1:, :] |= m[:-1, :]
    d[:-1, :] |= m[1:, :]
    d[:, 1:] |= m[:, :-1]
    d[:, :-1] |= m[:, 1:]
    return d


def shifted(m: np.ndarray, dy: int, dx: int) -> np.ndarray:
    """Value of the neighbour at (y+dy, x+dx); outside counts as empty."""
    out = np.zeros_like(m)
    h, w = m.shape
    ys = slice(max(0, -dy), min(h, h - dy))
    yd = slice(max(0, dy), min(h, h + dy))
    xs = slice(max(0, -dx), min(w, w - dx))
    xd = slice(max(0, dx), min(w, w + dx))
    out[ys, xs] = m[yd, xd]
    return out


def shade(p: Part) -> np.ndarray:
    h, w = p.mask.shape
    out = np.zeros((h, w, 3), np.uint8)
    if p.ramp is None:
        out[:] = hex2rgb(p.flat or '#ff00ff')
        return out
    r = [hex2rgb(c) for c in p.ramp]
    d = p.darken
    tone = lambda i: r[max(0, min(3, i - d))]
    out[:] = tone(2)
    if not p.rim:
        return out
    m = p.mask
    up = ~shifted(m, -1, 0)
    left = ~shifted(m, 0, -1)
    down = ~shifted(m, 1, 0)
    right = ~shifted(m, 0, 1)
    down2 = ~shifted(m, 2, 0)
    hi = (up | left) & m
    sh = (down | right) & m
    out[sh] = tone(1)
    out[(down & right) & m] = tone(0)
    out[down2 & ~down & m & ~hi] = tone(1)
    out[hi & ~sh] = tone(3)
    return out


# ---- geometry ---------------------------------------------------------
def P(x, y):
    return (int(round(x)), int(round(y)))


def polar(o, ang_deg, length):
    a = math.radians(ang_deg)
    return (o[0] + math.cos(a) * length, o[1] + math.sin(a) * length)


def ik2(a, b, l1, l2, bend=1):
    """Two-bone IK. Returns joint position. bend=+1/-1 picks the side."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    d = max(1e-3, min(math.hypot(dx, dy), l1 + l2 - 1e-3))
    base = math.atan2(dy, dx)
    c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)
    ang = math.acos(max(-1.0, min(1.0, c)))
    t = base + bend * ang
    return (a[0] + math.cos(t) * l1, a[1] + math.sin(t) * l1)


def limb(dr: ImageDraw.ImageDraw, pts, width):
    for i in range(len(pts) - 1):
        dr.line([P(*pts[i]), P(*pts[i + 1])], fill=1, width=int(width))
    r = width / 2 - 0.5
    for p in pts:
        x, y = p
        dr.ellipse([x - r, y - r, x + r, y + r], fill=1)


def disc(dr, c, r):
    dr.ellipse([c[0] - r, c[1] - r, c[0] + r, c[1] + r], fill=1)


def poly(dr, pts):
    dr.polygon([P(*p) for p in pts], fill=1)


def rot(pts, origin, ang_deg):
    a = math.radians(ang_deg)
    ca, sa = math.cos(a), math.sin(a)
    ox, oy = origin
    return [(ox + x * ca - y * sa, oy + x * sa + y * ca) for x, y in pts]


def sheet(frames_by_anim: dict[str, list[Image.Image]], cell: int):
    cols = max(len(v) for v in frames_by_anim.values())
    rows = len(frames_by_anim)
    out = Image.new('RGBA', (cols * cell, rows * cell), (0, 0, 0, 0))
    meta = {}
    for r, (name, frames) in enumerate(frames_by_anim.items()):
        for c, f in enumerate(frames):
            out.paste(f, (c * cell, r * cell))
        meta[name] = {'row': r, 'frames': len(frames)}
    return out, meta
