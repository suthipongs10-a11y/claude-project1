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
    # --- card-matched materials (Aura Knights art) ---
    'steel_w':   ['#26242b', '#4d4950', '#86808a', '#d2cbcc'],   # warm steel plate
    'pale':      ['#3e3430', '#7d6a5e', '#bea893', '#efe0c8'],   # cream-white plate (shield knight)
    'cream':     ['#4a4034', '#8a7c66', '#cbbd9f', '#f2e8d2'],   # robes / sashes
    'white_w':   ['#5e5246', '#a8977f', '#e2d5bc', '#fff8ea'],   # warm white tabard
    'olive':     ['#171b10', '#2c3520', '#47562f', '#6c7d45'],   # ranger leathers
    'rust_cl':   ['#2a1210', '#5a2a1c', '#94452c', '#c66a40'],   # rust-orange hood / mantle
    'crimson':   ['#1c070d', '#43131e', '#722634', '#a8505a'],   # dark-knight plate
    'rose':      ['#3a1d16', '#76402f', '#bb765c', '#e8b394'],   # rose-gold plate
    'feather':   ['#6e5c4e', '#b6a089', '#e8d9c2', '#fffaf0'],
    'gunmetal':  ['#141420', '#29273a', '#484460', '#7a7292'],   # violet-grey plate
    'violet':    ['#1c0e22', '#3a1f42', '#633a60', '#936487'],   # arcane robes
    'violet_br': ['#25102f', '#4c2463', '#7c42a0', '#b07ad8'],   # bright violet scarf
    'dark_plate': ['#17131a', '#2d2529', '#55434a', '#83706f'],  # death-knight plate
    'bronze':    ['#2a1a13', '#5c3c2c', '#956849', '#d09c6c'],   # rune-knight plate
    'stone':     ['#25221f', '#46413d', '#6e6861', '#a29a90'],
    'ochre':     ['#2b190d', '#5a381b', '#93652f', '#c8964e'],
    'skin':      ['#4a2c22', '#8a5a44', '#c48e70', '#e6b896'],
    'navy_cl':   ['#0d1228', '#1a2550', '#2b3c78', '#4560a8'],   # deep blue tabard
    'skin_sh':   ['#2e1a16', '#5a3a2e', '#8c6450', '#b08a70'],   # face in hood shadow
    'rust_dk':   ['#1e0e0b', '#3f1d14', '#6a3020', '#94492c'],   # shadowed ranger hood
    'teal_dk':   ['#0b1a1c', '#163234', '#244d4e', '#3a6f6c'],   # aegis panel
}

OUTLINE = hex2rgb('#0d0a12')
SEP = hex2rgb('#1a1424')       # inner separation line (slightly lifted from the outline)

GLOW = {
    'cyan': ['#2aa7b8', '#7ff3ff', '#e6ffff'],
    'red': ['#a11a2a', '#ff4a4a', '#ffd0c0'],
    'gold': ['#b0802a', '#ffd86a', '#fff6d0'],
    'purple': ['#6a2fb0', '#c38cff', '#f1e0ff'],
    'green': ['#3c8a2a', '#9cf06a', '#eaffd0'],
    'teal': ['#1f8a78', '#5ff0c8', '#dcfff4'],
    'orange': ['#a8451a', '#ff9a3a', '#ffe0b0'],
}


@dataclass
class Part:
    mask: np.ndarray          # bool HxW
    ramp: list[str] | None    # material ramp, or None for flat colour
    flat: str | None = None   # flat colour (glows, details)
    darken: int = 0           # shift ramp toward shadow (back limbs)
    rim: bool = True          # apply highlight / shadow edges
    sep: bool = False         # draw a dark separation line where it overlaps earlier parts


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

    def add(self, im: Image.Image, ramp=None, flat=None, darken=0, rim=True, sep=False):
        m = np.array(im, dtype=bool)
        if m.any():
            self.parts.append(Part(m, ramp, flat, darken, rim, sep))

    def add_mask(self, m: np.ndarray, ramp=None, flat=None, darken=0, rim=True, sep=False):
        if m.any():
            self.parts.append(Part(m, ramp, flat, darken, rim, sep))

    def add_overlay(self, im: Image.Image, color: str):
        """Pixels drawn after the outline pass (glows, eye lights)."""
        m = np.array(im, dtype=bool)
        if m.any():
            self.overlay.append((m, hex2rgb(color)))

    # ---- render ---------------------------------------------------------
    def render(self, outline=True, rim_light=True) -> Image.Image:
        rgb = np.zeros((self.h, self.w, 3), np.uint8)
        alpha = np.zeros((self.h, self.w), bool)
        for p in self.parts:
            col = shade(p)
            if p.sep:
                # inner contour: where this part sits on top of something already drawn,
                # darken the pixels just outside it so overlapping limbs / weapons read apart
                ring = dilate4(p.mask) & ~p.mask & alpha
                rgb[ring] = SEP
            rgb[p.mask] = col[p.mask]
            alpha |= p.mask
        if rim_light:
            # key-light rim along the top / front-top edge of the whole silhouette: lifts dark
            # armour off the dark outline so every character reads against the arena
            top = alpha & ~shifted(alpha, -1, 0)
            col = rgb[top].astype(np.float32)
            rgb[top] = (col + (255 - col) * 0.36).astype(np.uint8)
            side = alpha & ~shifted(alpha, 0, -1) & ~top
            col = rgb[side].astype(np.float32)
            rgb[side] = (col + (255 - col) * 0.18).astype(np.uint8)
        if outline:
            # 8-connected dilation: a solid outline with no diagonal gaps (reads better at 2x)
            dil = dilate8(alpha)
            edge = dil & ~alpha
            rgb[edge] = OUTLINE
            alpha |= edge
        for m, c in self.overlay:
            rgb[m] = c
            alpha |= m
        out = np.dstack([rgb, alpha.astype(np.uint8) * 255])
        return Image.fromarray(out, 'RGBA')


def dilate8(m: np.ndarray) -> np.ndarray:
    d = dilate4(m)
    d[1:, 1:] |= m[:-1, :-1]
    d[1:, :-1] |= m[:-1, 1:]
    d[:-1, 1:] |= m[1:, :-1]
    d[:-1, :-1] |= m[1:, 1:]
    return d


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


def save_png(im: Image.Image, path: str):
    """Save losslessly as an indexed PNG when the sheet allows it (<=255 colours, binary alpha):
    roughly 2.5x smaller than RGBA for these sprite sheets. Falls back to optimised RGBA."""
    a = np.array(im.convert('RGBA'))
    op = a[:, :, 3] > 0
    cols = np.unique(a[op][:, :3], axis=0) if op.any() else np.zeros((0, 3), np.uint8)
    if not set(np.unique(a[:, :, 3]).tolist()) <= {0, 255} or len(cols) > 255:
        im.save(path, optimize=True)
        return
    key = lambda x: (x[..., 0].astype(np.int64) << 16) | (x[..., 1].astype(np.int64) << 8) | x[..., 2].astype(np.int64)
    ck = key(cols)
    order = np.argsort(ck)
    ind = np.searchsorted(ck[order], key(a[:, :, :3])) + 1
    ind[~op] = 0
    p = Image.fromarray(ind.astype(np.uint8), 'P')
    p.putpalette([0, 0, 0] + [int(v) for c in cols[order] for v in c])
    p.save(path, 'PNG', optimize=True, transparency=0)
