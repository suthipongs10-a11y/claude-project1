"""Knight-deities of the summoning altar: one divine patron per knight family (18).

Each deity is a grand floating figure (no legs: the lower body dissolves into light) built from simple 3D
primitives (oriented ellipsoids, limb chains of spheres, lathed robes, flat polygons for wings, blades and
banners) and rasterised straight to pixels: every primitive writes depth + normal + material, the shading
pass quantises the light into each material's ramp (light from the upper left, Bayer dither only at the band
edges), interior depth breaks get a dark line and the silhouette a 1px dark outline, like the rest of the
game's pixel art (pixel.py / summon_art.py).

Because the figure is 3D, the same model is rendered twice:
  <family>_f.webp  front view, looking down at the altar (the central / primary deity)
  <family>_s.webp  turned 40 degrees to its left (screen right) and smaller: a deity standing left of
                         the altar faces it; the scene mirrors it for the right side
plus a white emblem halo per family (halo_<family>.webp, tinted in-engine) and deity.json with the anchor
points the scene needs (blessing hand, head, chest, halo centre, the hem where the body turns to light).

    python3 art/deity_art.py   ->  game/public/assets/summon/deity/*
"""
from __future__ import annotations

import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from background import BAYER  # noqa: E402
from pixel import dilate4, hex2rgb  # noqa: E402

OUT = os.path.join(HERE, '..', 'game', 'public', 'assets', 'summon', 'deity')
OUTLINE = np.array(hex2rgb('#0d0a12'), np.uint8)
_L = np.array([-0.5, -0.62, 0.6])
LIGHT = _L / np.linalg.norm(_L)
HALF = (LIGHT + np.array([0, 0, 1.0])) / np.linalg.norm(LIGHT + np.array([0, 0, 1.0]))


def ramp(*cols):
    return [np.array(hex2rgb(c), np.float32) for c in cols]


def norm(v):
    v = np.asarray(v, np.float64)
    return v / (np.linalg.norm(v) + 1e-9)


def frame(axis, up=(0, 0, 1)):
    """orthonormal 3x3 (columns) whose first column is `axis`"""
    a = norm(axis)
    u = np.asarray(up, np.float64)
    if abs(np.dot(a, norm(u))) > 0.95:
        u = np.array([1.0, 0, 0]) if abs(a[0]) < 0.9 else np.array([0, 1.0, 0])
    b = norm(np.cross(a, u))
    c = np.cross(a, b)
    return np.stack([a, b, c], 1)


class Mat:
    def __init__(self, cols, kind='metal', rim=None, pat=None, emit=False):
        self.cols = cols                # dark -> light
        self.kind = kind                # metal | cloth | skin | flat
        self.rim = rim                  # rim light colour (np rgb) or None
        self.pat = pat                  # pattern(pm, n) -> brightness delta
        self.emit = emit                # emissive: ignores light (still banded by facing)


class R3:
    """depth-buffered rasteriser for one figure. Model space: x right, y down, z towards the viewer, in design
    units; `k` scales design units to pixels; `yaw` turns the figure about its vertical axis (positive = its
    front turns to screen right)."""

    def __init__(self, w, h, k=1.0, yaw=0.0, ox=None, oy=0.0):
        self.w, self.h, self.k, self.yaw = w, h, k, yaw
        self.ox = w / 2 if ox is None else ox
        self.oy = oy
        self.c, self.s = math.cos(yaw), math.sin(yaw)
        self.R = np.array([[self.c, 0, self.s], [0, 1, 0], [-self.s, 0, self.c]])
        self.z = np.full((h, w), -1e9)
        self.n = np.zeros((h, w, 3))
        self.pm = np.zeros((h, w, 3))
        self.mid = np.full((h, w), -1, np.int32)
        self.mats: list[Mat] = []
        self.mat_ids: dict[int, int] = {}
        self.decals: list = []          # painted after shading (need the final depth and colours)
        self.ys, self.xs = np.mgrid[0:h, 0:w]

    # model (design units) -> view pixels
    def v(self, p):
        p = np.asarray(p, np.float64)
        q = self.R @ p
        return np.array([self.ox + q[0] * self.k, self.oy + q[1] * self.k, q[2] * self.k])

    def m(self, xv, yv, zv):
        """view pixel coords -> model design units (vectorised)"""
        x = (xv - self.ox) / self.k
        y = (yv - self.oy) / self.k
        z = zv / self.k
        return np.stack([x * self.c - z * self.s, y, x * self.s + z * self.c], -1)

    def mat(self, m: Mat) -> int:
        key = id(m)
        if key not in self.mat_ids:
            self.mat_ids[key] = len(self.mats)
            self.mats.append(m)
        return self.mat_ids[key]

    def _write(self, sl, inside, z, n, m: Mat, bias=0.0):
        zz = self.z[sl]
        upd = inside & (z + bias > zz)
        if not upd.any():
            return
        zz[upd] = z[upd] + bias
        self.n[sl][upd] = n[upd]
        ys, xs = self.ys[sl], self.xs[sl]
        self.pm[sl][upd] = self.m(xs[upd] + 0.5, ys[upd] + 0.5, z[upd])
        self.mid[sl][upd] = self.mat(m)

    def _box(self, cx, cy, r):
        x0, x1 = max(0, int(cx - r - 1)), min(self.w, int(cx + r + 2))
        y0, y1 = max(0, int(cy - r - 1)), min(self.h, int(cy + r + 2))
        if x0 >= x1 or y0 >= y1:
            return None
        return (slice(y0, y1), slice(x0, x1))

    def ell(self, c, r, m: Mat, axes=None, bias=0.0):
        """oriented ellipsoid: centre c, radii r (along the columns of `axes`, default model x/y/z)"""
        A = np.eye(3) if axes is None else np.asarray(axes, np.float64)
        r = np.asarray(r, np.float64) * self.k
        Av = self.R @ A
        cv = self.v(c)
        sl = self._box(cv[0], cv[1], r.max())
        if sl is None:
            return
        X = self.xs[sl] + 0.5 - cv[0]
        Y = self.ys[sl] + 0.5 - cv[1]
        # q(t) = q0 + t d  in unit-sphere space
        Ai = (Av.T / r[:, None])
        d = Ai @ np.array([0, 0, 1.0])
        q0 = (Ai[:, 0][None, None, :] * X[..., None] + Ai[:, 1][None, None, :] * Y[..., None]
              + Ai[:, 2][None, None, :] * (-cv[2]))
        a = d @ d
        b = 2 * (q0 @ d)
        cc = (q0 * q0).sum(-1) - 1
        disc = b * b - 4 * a * cc
        inside = disc >= 0
        t = (-b + np.sqrt(np.maximum(disc, 0))) / (2 * a)
        q = q0 + t[..., None] * d
        g = (q / r[None, None, :]) @ Av.T
        nn = g / (np.linalg.norm(g, axis=-1, keepdims=True) + 1e-9)
        self._write(sl, inside, t, nn, m, bias)

    def ball(self, c, r, m: Mat, bias=0.0):
        self.ell(c, (r, r, r), m, bias=bias)

    def limb(self, pts, radii, m: Mat, step=0.35):
        """chain of spheres along a polyline, radius interpolated per point"""
        for (a, ra), (b, rb) in zip(zip(pts, radii), zip(pts[1:], radii[1:])):
            a, b = np.asarray(a, float), np.asarray(b, float)
            L = np.linalg.norm(b - a)
            n = max(2, int(L / (max(0.6, min(ra, rb)) * step)) + 1)
            for i in range(n):
                t = i / (n - 1)
                self.ball(a + (b - a) * t, ra + (rb - ra) * t, m)

    def lathe(self, y0, y1, rfun, m: Mat, cx=0.0, cz=0.0, zk=0.62, front_only=False):
        """a surface of revolution about the vertical axis (x=cx, z=cz): elliptic cross-section rx(y), rx*zk"""
        vy0, vy1 = int(self.oy + y0 * self.k), int(math.ceil(self.oy + y1 * self.k))
        rmax = max(rfun(y) for y in np.linspace(y0, y1, 24))
        cv = self.v((cx, 0, cz))
        sl = self._box(cv[0], (vy0 + vy1) / 2, max(rmax * self.k, (vy1 - vy0) / 2 + 1))
        if sl is None:
            return
        sl = (slice(max(0, vy0), min(self.h, vy1)), sl[1])
        Yv = self.ys[sl] + 0.5
        Xv = self.xs[sl] + 0.5
        ym = (Yv - self.oy) / self.k
        rx = np.vectorize(rfun)(ym[:, 0])[:, None] * np.ones_like(ym)
        dr = (np.vectorize(rfun)(ym[:, 0] + 0.5) - np.vectorize(rfun)(ym[:, 0] - 0.5))[:, None] * np.ones_like(ym)
        rz = rx * zk
        xv = (Xv - self.ox) / self.k
        # model point for view depth t (design units): mx = xv*c - t*s ; mz = xv*s + t*c
        ax, az = xv * self.c - cx, xv * self.s - cz
        A = (self.s / np.maximum(rx, 1e-3)) ** 2 + (self.c / np.maximum(rz, 1e-3)) ** 2
        B = 2 * (-ax * self.s / np.maximum(rx, 1e-3) ** 2 + az * self.c / np.maximum(rz, 1e-3) ** 2)
        C = (ax / np.maximum(rx, 1e-3)) ** 2 + (az / np.maximum(rz, 1e-3)) ** 2 - 1
        disc = B * B - 4 * A * C
        inside = (disc >= 0) & (rx > 0.2)
        t = (-B + np.sqrt(np.maximum(disc, 0))) / (2 * A)
        mx = xv * self.c - t * self.s - cx
        mz = xv * self.s + t * self.c - cz
        nm = np.stack([mx / np.maximum(rx, 1e-3) ** 2, -dr / np.maximum(rx, 1e-3), mz / np.maximum(rz, 1e-3) ** 2], -1)
        nv = nm @ self.R.T
        nv /= np.linalg.norm(nv, axis=-1, keepdims=True) + 1e-9
        self._write(sl, inside, t * self.k, nv, m)

    def poly(self, pts, m: Mat, bias=0.0, two_sided=True):
        """flat polygon through 3D points (model units)"""
        P = np.array([self.v(p) for p in pts])
        n = np.zeros(3)
        for i in range(len(P)):          # Newell normal
            a, b = P[i], P[(i + 1) % len(P)]
            n += [(a[1] - b[1]) * (a[2] + b[2]), (a[2] - b[2]) * (a[0] + b[0]), (a[0] - b[0]) * (a[1] + b[1])]
        n = norm(n)
        if n[2] < 0:
            n = -n
        x0, x1 = max(0, int(P[:, 0].min()) - 1), min(self.w, int(P[:, 0].max()) + 2)
        y0, y1 = max(0, int(P[:, 1].min()) - 1), min(self.h, int(P[:, 1].max()) + 2)
        if x0 >= x1 or y0 >= y1:
            return
        im = Image.new('1', (x1 - x0, y1 - y0), 0)
        ImageDraw.Draw(im).polygon([(p[0] - x0, p[1] - y0) for p in P], fill=1)
        inside = np.array(im, bool)
        sl = (slice(y0, y1), slice(x0, x1))
        X = self.xs[sl] + 0.5
        Y = self.ys[sl] + 0.5
        if abs(n[2]) < 0.08:
            z = np.full(X.shape, P[:, 2].mean())
        else:
            z = P[0, 2] - (n[0] * (X - P[0, 0]) + n[1] * (Y - P[0, 1])) / n[2]
        nn = np.broadcast_to(n, X.shape + (3,)).copy()
        self._write(sl, inside, z, nn, m, bias)

    def blade(self, a, b, w0, w1, m: Mat, up=(0, 0, 1), tip=0.0, bias=0.0):
        """flat tapered strip from a to b, width w0 -> w1, facing `up`-ish; tip = extra pointed length"""
        a, b = np.asarray(a, float), np.asarray(b, float)
        d = norm(b - a)
        side = norm(np.cross(d, np.asarray(up, float)))
        pts = [a + side * w0 / 2, b + side * w1 / 2]
        if tip:
            pts.append(b + d * tip)
        pts += [b - side * w1 / 2, a - side * w0 / 2]
        self.poly(pts, m, bias)

    # -------------------------------------------------------------- post: shade, outline, decals
    def shade(self, dissolve=None, rim_all=None):
        h, w = self.h, self.w
        img = np.zeros((h, w, 3), np.float32)
        alpha = self.mid >= 0
        B = BAYER[self.ys % 4, self.xs % 4]
        ndl = np.clip((self.n * LIGHT).sum(-1), 0, 1)
        ndh = np.clip((self.n * HALF).sum(-1), 0, 1)
        nz = self.n[..., 2]
        for i, m in enumerate(self.mats):
            sel = self.mid == i
            if not sel.any():
                continue
            nc = len(m.cols)
            if m.emit:
                I = 0.55 + 0.45 * nz
            elif m.kind == 'metal':
                I = 0.12 + 0.78 * ndl + 0.5 * (ndh > 0.965)
            elif m.kind == 'skin':
                I = 0.3 + 0.7 * ndl
            else:
                I = 0.2 + 0.75 * ndl
            if m.pat is not None:
                I = I + m.pat(self.pm, self.n)
            v = np.clip(I, 0, 1) * (nc - 1)
            idx = np.clip(np.floor(v + 0.5 + (0.16 - 0.32 * B)), 0, nc - 1).astype(int)
            cols = np.stack(m.cols)
            img[sel] = cols[idx[sel]]
            if m.rim is not None:
                rim = sel & (nz < 0.32) & (self.n[..., 0] > -0.2)
                img[rim] = img[rim] * 0.35 + m.rim * 0.65
        # interior lines: a pixel whose neighbour is clearly in front of it
        z = np.where(alpha, self.z, -1e9)
        line = np.zeros((h, w), bool)
        thr = 3.2 * max(0.75, self.k)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nb = np.roll(np.roll(z, dy, 0), dx, 1)
            line |= alpha & (nb > z + thr)
        img[line] = img[line] * 0.35 + OUTLINE * 0.65
        self.img, self.alpha = img, alpha
        for fn in self.decals:
            fn()
        if dissolve is not None:
            self.dissolve(*dissolve)
        return self

    def dissolve(self, y_from, y_to, glow):
        """the lower body turns to light: lightened towards `glow`, then broken up by the Bayer matrix"""
        yv0, yv1 = self.oy + y_from * self.k, self.oy + y_to * self.k
        f = np.clip((self.ys + 0.5 - yv0) / max(1, yv1 - yv0), 0, 1)
        wav = 0.06 * np.sin(self.xs * 0.21) + 0.05 * np.sin(self.xs * 0.53 + 1.7)
        f = np.clip(f + wav * (f > 0), 0, 1)
        B = BAYER[self.ys % 4, self.xs % 4]
        lit = self.alpha & (f > 0)
        mix = np.clip(f * 1.4, 0, 0.85)[..., None]
        self.img = np.where(lit[..., None], self.img * (1 - mix) + glow * mix, self.img)
        cut = f > (B * 0.75 + 0.2)
        self.alpha = self.alpha & ~cut
        return self

    def decal(self, *a, **kw):
        """paint a line/shape on the visible surface near the given model points (occlusion-tested, deferred)"""
        self.decals.append(lambda: self._decal(*a, **kw))

    def _decal(self, pts_model, col, width=1, closed=False, fill=False, zband=6.0):
        P = [self.v(p) for p in pts_model]
        im = Image.new('1', (self.w, self.h), 0)
        d = ImageDraw.Draw(im)
        xy = [(p[0], p[1]) for p in P]
        if fill and len(xy) > 2:
            d.polygon(xy, fill=1)
        elif len(xy) == 1:
            d.point(xy, fill=1)
        else:
            d.line(xy + ([xy[0]] if closed else []), fill=1, width=max(1, int(round(width * self.k))))
        msk = np.array(im, bool)
        zt = np.mean([p[2] for p in P])
        vis = msk & self.alpha & (np.abs(self.z - zt) < zband * self.k)
        self.img[vis] = np.asarray(col, np.float32)
        return vis

    def dot(self, *a, **kw):
        self.decals.append(lambda: self._dot(*a, **kw))

    def _dot(self, p, col, r=0.6):
        q = self.v(p)
        x, y = q[0], q[1]
        rr = max(0.5, r * self.k)
        m = ((self.xs + 0.5 - x) ** 2 + (self.ys + 0.5 - y) ** 2 <= rr * rr + 0.25)
        vis = m & self.alpha & (np.abs(self.z - q[2]) < 6 * self.k)
        self.img[vis] = np.asarray(col, np.float32)

    def image(self):
        a = self.alpha
        out = dilate4(a) & ~a
        rgba = np.zeros((self.h, self.w, 4), np.uint8)
        rgba[..., :3] = np.clip(self.img, 0, 255).astype(np.uint8)
        rgba[..., 3] = a * 255
        rgba[out] = (*OUTLINE, 255)
        return Image.fromarray(rgba, 'RGBA')


# ================================================================== patterns (brightness offsets from model position)
def p_folds(k=0.14, f=0.5):
    return lambda pm, n: k * np.sin(pm[..., 0] * f + pm[..., 1] * 0.04)


def p_bands(step=7.0, k=0.3, y0=0.0):
    return lambda pm, n: -k * (((pm[..., 1] - y0) % step) < 1.1)


def p_scales(s=5.0, k=0.3):
    def f(pm, n):
        row = np.floor(pm[..., 1] / s)
        x = pm[..., 0] + (row % 2) * s / 2
        u = (x % s) / s
        v = (pm[..., 1] % s) / s
        return -k * ((v > 0.72 - 0.5 * np.abs(u - 0.5)) & (v < 0.95))
    return f


def p_stars(k=0.9):
    def f(pm, n):
        h = np.sin(np.floor(pm[..., 0] * 0.9) * 12.9898 + np.floor(pm[..., 1] * 0.9) * 78.233) * 43758.5453
        h = h - np.floor(h)
        return k * (h > 0.955)
    return f


def p_fur(k=0.22):
    return lambda pm, n: (k * (np.sin(pm[..., 0] * 1.7 + np.sin(pm[..., 1] * 0.9) * 2) > 0.55)
                          - k * 0.6 * (np.sin(pm[..., 0] * 1.1 - pm[..., 1] * 0.6) > 0.8))


def p_rivets(step=8.0, k=0.5):
    return lambda pm, n: k * (((pm[..., 0] + 100) % step < 1.2) & ((pm[..., 1]) % step < 1.2))


def p_wing(k=0.3):
    return lambda pm, n: (-k * np.clip(1 - np.hypot(pm[..., 0], pm[..., 1] - 60) / 70, 0, 1)
                          + 0.12 * np.sin(np.arctan2(pm[..., 1] - 60, pm[..., 0]) * 14))


def p_sum(*ps):
    return lambda pm, n: sum(p(pm, n) for p in ps)


# ================================================================== figure parts (design units, figure centre x=0)
HEAD_Y = 34
SH = 24          # shoulder half-width
DARKV = (14, 10, 20)


class Fig:
    """one deity being built: the rasteriser + its anchors (design units)"""

    def __init__(self, r: R3, M: dict, bulk=1.0):
        self.r, self.M, self.bulk = r, M, bulk
        self.anchor: dict[str, tuple] = {'halo': (0, HEAD_Y - 2, -24), 'head': (0, HEAD_Y, 12), 'chest': (0, 66, 13)}
        self.wh = (-36 * bulk, 106, 12)          # weapon hand
        self.bh = (42 * bulk, 92, 26)            # blessing hand


def torso(F: Fig, waist=1.0, collar=True):
    r, M, b = F.r, F.M, F.bulk
    r.ell((0, 47, -1), (6.5, 7, 6), M['under'])                       # neck
    r.ell((0, 66, 0), (24 * b, 19, 14), M['armor'])                    # chest
    r.ell((0, 87, 1), (16 * b * waist, 14, 10), M.get('armor2', M['armor']))
    r.ell((0, 100, 1), (18 * b * waist, 4.5, 12), M['trim'])          # belt
    r.ell((0, 100, 12.5), (4, 4, 2.5), M.get('gem', M['trim']))       # buckle
    if collar:
        r.ell((0, 53, 5), (13 * b, 5, 8), M['trim'])


def robe(F: Fig, y0=100, y1=236, r0=19, r1=44, mat='cloth', zk=0.62, cz=-1.0):
    b = F.bulk
    def rf(y):
        t = min(1.0, max(0.0, (y - y0) / (y1 - y0)))
        return (r0 + (r1 - r0) * (t ** 0.8)) * b
    F.r.lathe(y0, y1, rf, F.M[mat], cz=cz, zk=zk)


def tassets(F: Fig, n=3, y0=101, y1=150, w=12, mat='armor'):
    """armoured plates hanging over the robe front"""
    r, b = F.r, F.bulk
    for i in range(n):
        x = (i - (n - 1) / 2) * w * 1.02 * b
        z = 13.5 - abs(x) * 0.22
        drop = abs(x) * 0.3
        r.poly([(x - w / 2 * b, y0, z), (x + w / 2 * b, y0, z), (x + w / 2.3 * b, y1 - drop, z + 3), (x, y1 + 6 - drop, z + 3.5),
                (x - w / 2.3 * b, y1 - drop, z + 3)], F.M[mat], bias=0.6)


def tabard(F: Fig, mat='tabard', y0=96, y1=196, w0=12, w1=16, emblem=None):
    r = F.r
    r.poly([(-w0, y0, 13.6), (w0, y0, 13.6), (w1, y1, 20), (0, y1 + 8, 21), (-w1, y1, 20)], F.M[mat], bias=1.0)
    if emblem is not None:
        emblem((0, 128, 16.5))


def pauldrons(F: Fig, style='round', mat='armor', size=1.0):
    r, b, M = F.r, F.bulk, F.M
    for sx in (-1, 1):
        x = sx * SH * b
        if style == 'round':
            r.ell((x, 57, 0), (12 * size, 10 * size, 11 * size), M[mat])
            r.ell((x + sx * 2, 61, 1), (11.5 * size, 3, 11 * size), M['trim'])
        elif style == 'layered':
            for j in range(3):
                r.ell((x + sx * j * 1.6, 53 + j * 5.5, 0), ((13.5 - j) * size, 6 * size, (11.5 - j * 0.5) * size), M[mat if j != 1 else 'trim'])
        elif style == 'spiked':
            r.ell((x, 57, 0), (12.5 * size, 10 * size, 11 * size), M[mat])
            for j in range(3):
                base = np.array([x + sx * (2 + j * 3), 50 + j * 2, (j - 1) * 5.0])
                tip = base + np.array([sx * (8 + j * 4), -16 + j * 5, (j - 1) * 3]) * size
                r.limb([base, tip], [3.6, 0.5], M.get('spike', M['trim']))
        elif style == 'sode':          # eastern: flat lamellar shoulder boards
            for j in range(4):
                y = 52 + j * 6.5
                r.poly([(x - sx * 5, y, 7 - j), (x + sx * 17, y + 5, 3 - j), (x + sx * 18, y + 11, 3 - j), (x - sx * 4, y + 8, 7 - j)],
                       M[mat if j % 2 == 0 else 'armor2'], bias=0.4 + j * 0.3)
            r.ell((x, 54, 0), (9, 6, 9), M[mat])
        elif style == 'fur':
            r.ell((x * 0.8, 56, -1), (16 * size, 11 * size, 14 * size), M['fur'])
            r.ell((0, 53, -3), (20 * b, 8, 13), M['fur'])
        elif style == 'block':
            r.ell((x, 57, 0), (14 * size, 10 * size, 12 * size), M[mat])
            r.ell((x + sx * 3, 50, 0), (10 * size, 4 * size, 10 * size), M['trim'])
        elif style == 'epaulette':
            r.ell((x, 57, 0), (11.5 * size, 7 * size, 10.5 * size), M[mat])
            for j in range(6):
                fx = x + sx * (j - 2.5) * 3.2
                r.limb([(fx, 61, 7), (fx + sx * 0.4, 71, 8)], [1.2, 0.9], M['trim'])


def arms(F: Fig, mat='armor', hand='hand', weapon_hand=None, bless_hand=None, upper=7.0, claws=None):
    r, b = F.r, F.bulk
    wh = np.array(weapon_hand if weapon_hand is not None else F.wh, float)
    bh = np.array(bless_hand if bless_hand is not None else F.bh, float)
    F.wh, F.bh = tuple(wh), tuple(bh)
    shL, shR = np.array([-SH * b + 2, 62, 0]), np.array([SH * b - 2, 62, 0])
    elL = np.array([-SH * b - 9, 84, 0]) if wh[1] > 75 else np.array([-SH * b - 14, 66, 4])
    elR = (shR + bh) / 2 + np.array([8, 5, -7])
    r.limb([shL, elL, wh], [upper, 6.2, 5.4], F.M[mat])
    r.limb([shR, elR, bh], [upper, 6.2, 5.4], F.M[mat])
    for e, h in ((elL, wh), (elR, bh)):
        r.ell(e + (h - e) * 0.6, (6.6, 6.0, 6.6), F.M['trim'])           # gauntlet cuffs
    r.ell(wh, (6, 6, 6), F.M[hand])
    # the blessing hand: open, palm towards the altar, fingers spread forward and down
    r.ell(bh, (5.2, 3.8, 5.2), F.M[hand])
    for i in range(4):
        a = -0.55 + i * 0.36
        tip = bh + (math.sin(a) * 6.5 + 2, 3.5, 3 + math.cos(a) * 6)
        r.limb([bh + (0, 0.5, 2), tip], [1.5, 1.1], F.M[hand])
        if claws:
            r.limb([tip, tip + (0, 3, 2)], [0.9, 0.3], F.M[claws])
    r.limb([bh + (-2, 0, 0), bh + (-6.5, -1, 5)], [1.6, 1.2], F.M[hand])
    F.anchor['bless'] = tuple(bh + (2, 6, 8))
    F.anchor['weapon'] = tuple(wh)


def cape(F: Fig, mat='cape', y1=210, w0=24, w1=60, z=-12, tatter=False, sway=0.0):
    b = F.bulk
    pts = [(-w0 * b, 54, z + 4), (w0 * b, 54, z + 4)]
    n = 10
    for i in range(n + 1):
        t = i / n
        x = (w1 - 2 * w1 * t) * b + sway * t * 10
        yy = y1 + (6 * math.sin(t * math.pi * 4) if not tatter else (16 if i % 2 else -8))
        pts.append((x, yy, z - 4 - 8 * math.sin(t * math.pi)))
    F.r.poly(pts, F.M[mat])


def feather_wings(F: Fig, mat='wing', span=1.0, y=66, pairs=1, up=0.0, mat2=None, nf=9):
    r = F.r
    for pi in range(pairs):
        yy = y + pi * 34 - (pairs - 1) * 26
        sc = span * (1 - 0.2 * pi)
        for sx in (-1, 1):
            root = np.array([sx * 9, yy, -12.0 - pi * 4])
            for i in range(nf):
                f = i / (nf - 1)
                ang = math.radians(-62 + up + f * 112 + pi * 18)
                L = (80 - 36 * f + 6 * math.sin(f * 3)) * sc
                tip = root + np.array([sx * math.cos(ang) * L * 1.15, math.sin(ang) * L * 0.9, -12 - 10 * f])
                mid = root + (tip - root) * 0.55 + np.array([0, -4 * (1 - f), -3])
                wd = (20 - 8 * f) * sc
                d = norm(tip - root)
                side = norm(np.cross(d, [0, 0, 1])) * sx
                m = F.M[mat2 if (mat2 and i % 2) else mat]
                r.poly([root + side * 2, mid + side * wd / 2, tip, mid - side * wd / 2, root - side * 2], m, bias=-0.15 * i)
            for i in range(5):                          # coverts over the roots
                f = i / 4
                ang = math.radians(-46 + up + f * 92 + pi * 18)
                tip = root + np.array([sx * math.cos(ang) * 34 * sc, math.sin(ang) * 26 * sc, -8])
                r.blade(root, tip, 10 * sc, 7 * sc, F.M[mat], tip=5, bias=0.6)


def membrane_wings(F: Fig, mem='membrane', bone='bone', span=1.0, y=62, rag=False):
    r = F.r
    for sx in (-1, 1):
        root = np.array([sx * 10, y, -10.0])
        elbow = root + np.array([sx * 40, -38, -10]) * span
        wrist = root + np.array([sx * 80, -50, -16]) * span
        fingers = [wrist + np.array([sx * dx, dy, -6]) * span for dx, dy in ((34, 12), (38, 50), (26, 88), (6, 116))]
        pts = [root, elbow, wrist, fingers[0]]
        prev = fingers[0]
        for j, fpt in enumerate(fingers[1:]):
            mid = (prev + fpt) / 2 + np.array([-sx * (11 if not rag else 18), -7 if not rag else -12, 0]) * span
            pts += [mid, fpt]
            prev = fpt
        pts += [root + np.array([sx * 8, 96, -6]) * span]
        r.poly(pts, F.M[mem])
        r.limb([root, elbow, wrist], [4.6, 3.7, 3.0], F.M[bone])
        for fpt in fingers:
            r.limb([wrist, fpt], [2.4, 0.9], F.M[bone])
        r.limb([wrist, wrist + np.array([sx * 4, -13, 0])], [2.6, 0.5], F.M[bone])


def disc(F: Fig, mat, rad=30, y=None, z=-22, spikes=0, spike_len=12, hole=0.0):
    """a solid disc (sun disc, gear, rising sun) behind the head"""
    r = F.r
    y = HEAD_Y - 4 if y is None else y
    n = 48
    if hole:
        for i in range(n):
            a0, a1 = i / n * math.tau, (i + 1.02) / n * math.tau
            r.poly([(math.cos(a0) * rad, y + math.sin(a0) * rad, z), (math.cos(a1) * rad, y + math.sin(a1) * rad, z),
                    (math.cos(a1) * rad * hole, y + math.sin(a1) * rad * hole, z), (math.cos(a0) * rad * hole, y + math.sin(a0) * rad * hole, z)], mat)
    else:
        r.poly([(math.cos(a) * rad, y + math.sin(a) * rad, z) for a in np.linspace(0, math.tau, n, endpoint=False)], mat)
    for i in range(spikes):
        a = i / spikes * math.tau - math.pi / 2
        w = math.pi / spikes * 0.55
        r.poly([(math.cos(a - w) * rad * 0.97, y + math.sin(a - w) * rad * 0.97, z - 0.3),
                (math.cos(a) * (rad + spike_len), y + math.sin(a) * (rad + spike_len), z - 0.3),
                (math.cos(a + w) * rad * 0.97, y + math.sin(a + w) * rad * 0.97, z - 0.3)], mat)
    F.anchor['halo'] = (0, y, z)


def ring3d(F: Fig, mat, c, rad, tilt=0.35, width=2.5, n=56, ball=None):
    """a thin ring around the figure, tilted towards the viewer (front half in front, back half behind)"""
    r = F.r
    cx, cy, cz = c
    for i in range(n):
        a0, a1 = i / n * math.tau, (i + 1.05) / n * math.tau
        p = lambda a, rr: (cx + math.cos(a) * rr, cy + math.sin(a) * rr * tilt, cz + math.sin(a) * rr)
        r.poly([p(a0, rad), p(a1, rad), p(a1, rad - width), p(a0, rad - width)], mat)
    if ball:
        m, a, br = ball
        r.ball((cx + math.cos(a) * rad, cy + math.sin(a) * rad * tilt, cz + math.sin(a) * rad), br, m)


# ------------------------------------------------------------------ heads
def head_great(F: Fig, eyes=None, slit=True, h=None, nose=True):
    r, M = F.r, F.M
    hy = HEAD_Y
    h = h or M.get('helm', M['armor'])
    r.ell((0, hy, 1), (11, 13, 11.5), h)
    r.ell((0, hy + 8, 3), (10.5, 6, 10.5), h)
    if nose:
        r.ell((0, hy, 9.5), (2.6, 12, 2.6), M['trim'])
    if slit:
        r.decal([(-9, hy + 1, 9.5), (-2, hy + 2.5, 11.5)], DARKV, 1.7)
        r.decal([(2, hy + 2.5, 11.5), (9, hy + 1, 9.5)], DARKV, 1.7)
    if eyes is not None:
        eyes_glow(F, eyes, y=hy + 1.8)


def head_face(F: Fig, hair='hair', skin='skin', eyes='closed', long_hair=True, eye_col=None):
    """open face looking down at the altar"""
    r, M = F.r, F.M
    hy = HEAD_Y
    r.ell((0, hy + 1, 1), (9.5, 12, 10), M[skin])
    r.ell((0, hy - 4, -1), (10.8, 10, 10.6), M[hair])                 # hair cap
    r.ell((0, hy - 8.5, 4), (9, 4, 7), M[hair])                        # fringe
    if long_hair:
        for sx in (-1, 1):
            r.limb([(sx * 8, hy - 2, -2), (sx * 12, hy + 14, -4), (sx * 15, 72, -6), (sx * 14, 92, -8)], [5.5, 6, 5, 2.5], M[hair])
    ey = hy + 2.5
    if eyes == 'closed':
        for sx in (-1, 1):
            r.decal([(sx * 2.2, ey, 10.2), (sx * 4, ey + 0.8, 10), (sx * 6, ey, 9.4)], (40, 22, 26), 1.0)
    else:
        eyes_glow(F, eye_col, y=ey, dx=3.8, z=10.2, r_=0.9)
    r.decal([(-1.5, hy + 9, 10), (1.5, hy + 9, 10)], (110, 52, 50), 1.0)   # mouth
    r.dot((0.6, hy + 6, 10.5), tuple(np.array(M[skin].cols[1])), 0.5)


def head_hood(F: Fig, mat='hood', eyes=(255, 255, 255), pointed=0.0, void=(10, 8, 16)):
    r, M = F.r, F.M
    hy = HEAD_Y
    r.ell((0, hy - 1, -1), (13.5, 15, 13), M[mat])
    if pointed:
        r.limb([(0, hy - 12, -4), (0, hy - 12 - pointed * 0.6, -10), (0, hy - 12 - pointed, -18)], [8, 5, 1], M[mat])
    vm = Mat([np.array(void, np.float32) * f for f in (0.6, 1.0, 1.4)], 'cloth')
    r.ell((0, hy + 3, 6.5), (8.5, 10, 6.2), vm)
    eyes_glow(F, eyes, y=hy + 2.5, dx=3.6, z=12.4, r_=1.0)


def eyes_glow(F: Fig, col, y=None, dx=4.2, z=11.8, r_=1.0):
    y = HEAD_Y + 2 if y is None else y
    F.r.dot((-dx, y, z), col, r_)
    F.r.dot((dx, y, z), col, r_)
    F.anchor['eyes'] = (0, y, z)


def plume(F: Fig, mat='plume', pts=None, radii=None):
    pts = pts or [(0, HEAD_Y - 12, 0), (0, HEAD_Y - 22, -6), (0, HEAD_Y - 24, -18), (0, HEAD_Y - 14, -30), (0, HEAD_Y + 6, -34)]
    radii = radii or [4, 6, 6.5, 5.5, 2.5]
    F.r.limb(pts, radii, F.M[mat])


# ------------------------------------------------------------------ weapons
def shaft(F: Fig, top, bottom, mat='shaft', rad=2.2):
    F.r.limb([top, bottom], [rad, rad], F.M[mat])


def sword_blade(F: Fig, hilt, tip, w=7, mat='blade', guard='trim', guard_w=20, grip=12):
    r = F.r
    hilt, tip = np.array(hilt, float), np.array(tip, float)
    d = norm(tip - hilt)
    r.blade(hilt + d * 2, tip - d * 6, w, w * 0.8, F.M[mat], tip=6)
    side = norm(np.cross(d, [0, 0, 1]))
    r.limb([hilt - side * guard_w / 2, hilt + side * guard_w / 2], [2.2, 2.2], F.M[guard])
    r.limb([hilt, hilt - d * grip], [1.8, 1.8], F.M.get('under'))
    r.ball(hilt - d * (grip + 2), 2.8, F.M[guard])
    F.anchor['tip'] = tuple(tip)


def gem3(F: Fig, c, s, m, flat=(0, 0, 1)):
    """a floating diamond crystal (two pyramids as four flat faces)"""
    c = np.array(c, float)
    t, b_ = c + (0, -s * 1.5, 0), c + (0, s * 1.5, 0)
    l, rr, f = c + (-s, 0, 0), c + (s, 0, 0), c + (0, 0, s * 0.8)
    for a, bb in ((l, f), (f, rr)):
        F.r.poly([t, a, bb], m)
        F.r.poly([b_, a, bb], m)


# ================================================================== palettes
def mk(cols, kind='metal', rim=None, pat=None, emit=False):
    return Mat(ramp(*cols), kind, None if rim is None else np.array(hex2rgb(rim), np.float32), pat, emit)


GOLD = ['#3a2208', '#6e4a16', '#a8782a', '#e0b44a', '#fff0a0']
SILVER = ['#1e2232', '#3c4460', '#6a7494', '#a8b2d0', '#eef2ff']
SKIN = ['#4a2a22', '#8a5644', '#c48a6c', '#e8b496', '#ffe0c8']
EMBER = ['#a02a08', '#e0561a', '#ff9a3a', '#ffd070', '#fff6d0']
OBS = ['#08060a', '#16121a', '#262030', '#3a3246', '#56506a']
WOOD = ['#1e1008', '#3e2412', '#64401e', '#8e6232', '#c08a4a']


# ================================================================== the 18 deities
# each builder returns (Fig, look) where look = dict(rim=hex, dissolve=(y0, y1))
def d_dragon(r):
    rim = '#ffb070'
    M = dict(armor=mk(['#1e0608', '#4a1010', '#7e1c18', '#b83a22', '#f07a3a'], rim=rim, pat=p_scales(4.5, 0.3)),
             armor2=mk(['#1a0806', '#3e140c', '#6a2414', '#a0461e', '#d8783a'], rim=rim, pat=p_bands(5, 0.3)),
             trim=mk(GOLD), under=mk(OBS), hand=mk(['#1e0608', '#4a1010', '#7e1c18', '#b83a22', '#f07a3a'], rim=rim),
             cloth=mk(OBS, 'cloth', rim=rim, pat=p_folds(0.18, 0.45)),
             membrane=mk(['#2a0806', '#5a140c', '#9a2a14', '#d8562a', '#ff9a4a'], 'cloth', rim=rim, pat=p_wing(0.45)),
             bone=mk(['#3a2a1a', '#7a6040', '#b89a6a', '#e8d4a0', '#fff4d0']),
             spike=mk(['#3a2a1a', '#7a6040', '#b89a6a', '#e8d4a0', '#fff4d0']),
             gem=mk(EMBER, emit=True), blade=mk(EMBER, emit=True), shaft=mk(OBS))
    F = Fig(r, M, 1.1)
    membrane_wings(F, span=1.12)
    r.limb([(8, 118, -14), (30, 150, -22), (52, 176, -16), (58, 200, -2), (44, 222, 10)], [9, 8, 6, 3.5, 1.2], M['armor'])
    robe(F, r1=46)
    tassets(F, 3, mat='armor')
    torso(F)
    r.ell((0, 68, 11), (5, 6, 3), M['gem'])                                     # molten heart
    pauldrons(F, 'spiked')
    arms(F)
    hy = HEAD_Y
    r.ell((0, hy, 1), (11, 12.5, 11), M['armor'])
    r.ell((0, hy - 3, 7), (10, 3.5, 6), M['armor2'])                          # brow ridge
    r.ell((0, hy + 8, 9), (6.5, 6, 9.5), M['armor'], axes=frame((0, 0.45, 1)))   # snout
    r.ell((0, hy + 13, 6), (5.5, 2.6, 8), M['armor2'])                        # jaw
    for sx in (-1, 1):
        r.limb([(sx * 7, hy - 7, -1), (sx * 15, hy - 19, -8), (sx * 18, hy - 31, -22), (sx * 12, hy - 37, -34)], [3.8, 3, 2, 0.6], M['bone'])
        r.limb([(sx * 9, hy + 4, 0), (sx * 18, hy + 0, -8), (sx * 24, hy - 4, -16)], [2.4, 1.6, 0.5], M['bone'])
        r.dot((sx * 2, hy + 9, 17.5), (30, 6, 4), 0.7)
    eyes_glow(F, (255, 210, 120), y=hy + 0.5, dx=4.6, z=10.6)
    for i in range(4):
        r.limb([(0, hy - 11 + i * 4, -6 - i * 3), (0, hy - 17 + i * 4, -10 - i * 4)], [2.2, 0.4], M['bone'])
    shaft(F, (-39.6, -6, 12), (-39.6, 214, 12))
    for y in (20, 60, 150):
        r.ell((-39.6, y, 12), (3.2, 2, 3.2), M['trim'])
    r.poly([(-42, -4, 12), (-50, -24, 12), (-46, -48, 12), (-38, -64, 12), (-33, -40, 12), (-35, -8, 12)], M['blade'])
    r.limb([(-48, -4, 12), (-31, -4, 12)], [2.4, 2.4], M['trim'])
    F.anchor['tip'] = (-38, -64, 12)
    return F, dict(rim=rim)


def d_martial(r):
    rim = '#ffd8dc'
    steel = ['#1c2030', '#3a4258', '#66708c', '#a4aec6', '#e8eefa']
    crim = ['#2a0610', '#561020', '#8a1c30', '#c03848', '#ff7080']
    M = dict(armor=mk(steel, rim=rim), armor2=mk(steel, rim=rim, pat=p_bands(5.5, 0.3)), trim=mk(GOLD), under=mk(OBS),
             hand=mk(steel, rim=rim), cloth=mk(crim, 'cloth', rim=rim, pat=p_folds()), cape=mk(crim, 'cloth', rim=rim, pat=p_folds(0.2, 0.35)),
             tabard=mk(crim, 'cloth', pat=p_folds(0.1)), plume=mk(crim, 'cloth', rim=rim, pat=p_fur(0.2)),
             blade=mk(['#3a4258', '#66708c', '#a4aec6', '#e8eefa', '#ffffff']))
    F = Fig(r, M, 1.08)
    # a sunburst of blades stands behind the god of war
    for i in range(9):
        a = math.radians(-172 + i * (164 / 8))
        d = np.array([math.cos(a), math.sin(a) * 0.95, 0])
        hilt = np.array([0, 66, -34]) + d * 50
        sword_blade(F, tuple(hilt), tuple(hilt + d * 56), w=6, guard_w=12, grip=6)
    cape(F, y1=214, w1=64)
    robe(F, mat='cloth', r1=40)
    tassets(F, 4, w=10, mat='armor2')
    torso(F)
    tabard(F, emblem=lambda c: (r.decal([(c[0] - 5, c[1] - 6, c[2]), (c[0] + 5, c[1] + 6, c[2])], hex2rgb('#e0b44a'), 1.4),
                                r.decal([(c[0] + 5, c[1] - 6, c[2]), (c[0] - 5, c[1] + 6, c[2])], hex2rgb('#e0b44a'), 1.4)))
    pauldrons(F, 'layered')
    arms(F, weapon_hand=(-46, 52, 14))
    head_great(F, eyes=(255, 236, 236))
    plume(F, pts=[(0, HEAD_Y - 11, 2), (0, HEAD_Y - 24, -2), (0, HEAD_Y - 30, -14), (0, HEAD_Y - 22, -28), (0, HEAD_Y - 2, -34), (0, HEAD_Y + 20, -30)],
          radii=[4, 6.5, 7, 6, 4.5, 2])
    sword_blade(F, (-46, 46, 14), (-66, -72, 8), w=11, guard_w=24, grip=10)
    return F, dict(rim=rim)


def d_guardian(r):
    rim = '#fff4d0'
    gold = ['#2e1e08', '#5e4214', '#9a7424', '#d8ac44', '#fff0a0']
    cream = ['#3e3428', '#7a6c58', '#b8a888', '#e8dcc0', '#fffaf0']
    M = dict(armor=mk(gold, rim=rim), armor2=mk(cream, rim=rim, pat=p_bands(6, 0.25)), trim=mk(cream), under=mk(OBS), hand=mk(gold, rim=rim),
             helm=mk(cream, rim=rim), cloth=mk(cream, 'cloth', rim=rim, pat=p_folds()), cape=mk(['#1a1a3a', '#2a2e63', '#3a4891', '#5a6cc0', '#8aa0e8'], 'cloth', rim=rim, pat=p_folds(0.2, 0.35)),
             face=mk(cream, rim=rim), rimg=mk(gold), gem=mk(['#103060', '#2060c0', '#50a0ff', '#a0d8ff', '#ffffff'], emit=True))
    F = Fig(r, M, 1.22)
    cape(F, w1=70, y1=212)
    robe(F, mat='cloth', r1=48)
    tassets(F, 3, w=13, mat='armor')
    torso(F)
    pauldrons(F, 'block', size=1.25)
    arms(F, weapon_hand=(-44, 112, 16))
    head_great(F, eyes=(255, 240, 190), h=M['helm'])
    hy = HEAD_Y
    r.ell((0, hy - 9, 0), (11.5, 3, 11.5), M['armor'])
    for ang in np.linspace(0, math.tau, 8, endpoint=False):                 # battlement crown
        r.ell((math.cos(ang) * 10.5, hy - 13, math.sin(ang) * 10.5), (2.7, 4.2, 2.7), M['armor'])
    # the tower shield
    sx0, sx1, sy0, sy1, sz = -84, -30, 64, 188, 22
    shape = [(sx0, sy0 + 10), (sx0 + 10, sy0), (sx1 - 10, sy0), (sx1, sy0 + 10), (sx1, sy1 - 26), ((sx0 + sx1) / 2, sy1), (sx0, sy1 - 26)]
    r.poly([(x + (-2 if x < -57 else 2), y + (-2 if y < 120 else 2), sz - 1) for x, y in shape], M['rimg'])
    r.poly([(x, y, sz) for x, y in shape], M['face'])
    cxs, cys = (sx0 + sx1) / 2, 118
    r.decal([(cxs, cys - 30, sz), (cxs, cys + 34, sz)], hex2rgb('#d8ac44'), 4)
    r.decal([(cxs - 20, cys - 8, sz), (cxs + 20, cys - 8, sz)], hex2rgb('#d8ac44'), 4)
    r.dot((cxs, cys - 8, sz), (80, 160, 255), 4)
    F.anchor['weapon'] = (cxs, cys, sz)
    return F, dict(rim=rim)


def d_ranged(r):
    rim = '#b8ffc8'
    em = ['#06180e', '#0e3a20', '#1c6a38', '#38a058', '#8ae08a']
    lea = ['#1e120a', '#3e2614', '#6a4424', '#9a6c3a', '#d0a060']
    M = dict(armor=mk(lea, rim=rim), trim=mk(GOLD), under=mk(lea), hand=mk(lea, rim=rim),
             hood=mk(em, 'cloth', rim=rim, pat=p_folds(0.12, 0.8)), cloth=mk(em, 'cloth', rim=rim, pat=p_folds(0.2, 0.45)),
             cape=mk(['#04120a', '#0a2a16', '#164e2a', '#2a7a40', '#5ab868'], 'cloth', rim=rim, pat=p_folds(0.2, 0.3)),
             wood=mk(WOOD), leaf=mk(['#0a2a10', '#1a5a20', '#2e9a34', '#6ad050', '#c0ff90'], 'cloth', emit=True))
    F = Fig(r, M, 0.98)
    cape(F, tatter=True, w1=58, y1=206)
    robe(F, r1=40)
    tassets(F, 3, w=11, mat='armor')
    torso(F)
    pauldrons(F, 'round')
    r.limb([(16, 50, -15), (26, 112, -15)], [5.5, 5], M['armor'])                     # quiver
    for i in range(4):
        r.blade((15 + i * 2.5, 50, -14), (13 + i * 3, 36, -12), 3, 3, M['leaf'], tip=3)
    arms(F, weapon_hand=(-50, 106, 13))
    head_hood(F, eyes=(230, 255, 170))
    hy = HEAD_Y
    for sx in (-1, 1):                                                          # antlers of living wood
        a0 = (sx * 6, hy - 12, -2)
        a1 = (sx * 13, hy - 28, -6)
        a2 = (sx * 22, hy - 42, -8)
        r.limb([a0, a1, a2], [2.6, 2, 1], M['wood'])
        r.limb([a1, (sx * 24, hy - 30, -6)], [1.6, 0.8], M['wood'])
        r.limb([(sx * 17, hy - 35, -7), (sx * 12, hy - 48, -8)], [1.4, 0.7], M['wood'])
        for p in (a2, (sx * 24, hy - 30, -6), (sx * 12, hy - 48, -8)):
            r.ball(p, 2.4, M['leaf'])
    bow = [(-36, -14, 12), (-47, 34, 13), (-50, 106, 14), (-47, 178, 13), (-36, 226, 12)]
    r.limb(bow, [1.4, 2.8, 3.4, 2.8, 1.4], M['wood'])
    for p in (bow[0], bow[-1]):
        r.ball(p, 2.2, M['trim'])
    r.ell((-50, 106, 14), (3.8, 6, 3.8), M['trim'])
    r.limb([(-35, -12, 12), (-35, 224, 12)], [0.55, 0.55], M['leaf'])
    F.anchor['tip'] = (-36, -14, 12)
    return F, dict(rim=rim)


def d_holy(r):
    rim = '#fff6d8'
    white = ['#4a4660', '#8a88a8', '#c8c6e0', '#eeeefa', '#ffffff']
    hair = ['#5a3a10', '#9a6a20', '#d8a840', '#f8dc80', '#fff4c0']
    M = dict(armor=mk(white, rim=rim), armor2=mk(GOLD, rim=rim), trim=mk(GOLD), under=mk(white), hand=mk(white, rim=rim),
             cloth=mk(white, 'cloth', rim=rim, pat=p_folds(0.16)), tabard=mk(GOLD, 'cloth'), skin=mk(SKIN, 'skin'), hair=mk(hair, 'cloth', rim=rim, pat=p_folds(0.18, 1.1)),
             wing=mk(['#6a6880', '#a8a6c4', '#dcdaf0', '#f6f6ff', '#ffffff'], 'cloth', rim=rim, pat=p_wing(0.3)),
             wing2=mk(['#7a6440', '#b89a60', '#e8cc88', '#fff0c0', '#ffffff'], 'cloth', rim=rim),
             sun=mk(['#c08020', '#f0b840', '#ffe080', '#fff6c8', '#ffffff'], emit=True))
    F = Fig(r, M, 0.98)
    feather_wings(F, 'wing', span=1.05, pairs=2, mat2='wing2', up=-6)
    robe(F, r1=46, r0=18)
    tabard(F, emblem=lambda c: (r.decal([(c[0], c[1] - 9, c[2]), (c[0], c[1] + 9, c[2])], hex2rgb('#fff6d0'), 2),
                                r.decal([(c[0] - 6, c[1] - 3, c[2]), (c[0] + 6, c[1] - 3, c[2])], hex2rgb('#fff6d0'), 2)))
    torso(F)
    pauldrons(F, 'layered', mat='armor')
    arms(F, weapon_hand=(-40, 104, 13))
    head_face(F)
    hy = HEAD_Y
    r.ell((0, hy - 6, 0.5), (11.2, 2, 11), M['trim'])                          # circlet
    r.ell((0, hy - 6, 11.2), (1.8, 1.8, 1), M['sun'])
    shaft(F, (-40, -8, 13), (-40, 220, 13), mat='trim', rad=2.1)
    c = np.array([-40, -24, 13])
    r.ball(c, 7, M['sun'])
    for i in range(12):
        a = i / 12 * math.tau
        d = np.array([math.cos(a), math.sin(a), 0])
        r.blade(c + d * 7, c + d * (15 if i % 2 == 0 else 11), 3.2, 1.6, M['sun'], tip=2)
    F.anchor['tip'] = tuple(c)
    return F, dict(rim=rim)


def d_dark(r):
    rim = '#ff5070'
    M = dict(armor=mk(['#0a080e', '#1c1622', '#30263a', '#4e3e5e', '#7a6890'], rim=rim), armor2=mk(['#0a080e', '#1c1622', '#30263a', '#4e3e5e', '#7a6890'], rim=rim, pat=p_bands(5, 0.3)),
             trim=mk(['#1a0408', '#3a0a14', '#661424', '#9a2234', '#d04050']), under=mk(OBS), hand=mk(['#0a080e', '#1c1622', '#30263a', '#4e3e5e', '#7a6890'], rim=rim),
             cloth=mk(['#0c0610', '#1c0e20', '#2e1832', '#46264a', '#663a66'], 'cloth', rim=rim, pat=p_folds(0.2, 0.4)),
             cape=mk(['#18040a', '#3a0a16', '#661424', '#9a2234', '#d04050'], 'cloth', rim=rim, pat=p_folds(0.2, 0.3)),
             membrane=mk(['#0e0818', '#24123a', '#40205e', '#663a8a', '#9a66c0'], 'cloth', rim=rim, pat=p_wing(0.45)),
             bone=mk(['#1a161e', '#3a3240', '#5e5468', '#8a8094', '#c0b8c8']), spike=mk(['#1a161e', '#3a3240', '#5e5468', '#8a8094', '#c0b8c8']),
             gem=mk(['#600010', '#a00818', '#ff2040', '#ff8a9a', '#ffe0e8'], emit=True), shaft=mk(OBS),
             blade=mk(['#1a161e', '#3a3240', '#6a6074', '#b0a4bc', '#f0e8ff'], rim='#ff2040'))
    F = Fig(r, M, 1.08)
    membrane_wings(F, span=1.05, rag=True, y=60)
    cape(F, tatter=True, w1=62, y1=214)
    robe(F, r1=44)
    tassets(F, 3, w=12, mat='armor2')
    torso(F)
    r.ell((0, 68, 11.5), (4, 5, 2.5), M['gem'])
    pauldrons(F, 'spiked', size=1.1)
    arms(F)
    head_great(F, eyes=(255, 40, 70), nose=False)
    hy = HEAD_Y
    for sx in (-1, 1):
        r.limb([(sx * 8, hy - 6, 0), (sx * 18, hy - 15, -4), (sx * 25, hy - 6, -3), (sx * 22, hy + 6, 3), (sx * 16, hy + 8, 6)], [3.8, 3.2, 2.6, 1.8, 0.7], M['bone'])
    for i in range(5):
        x = (i - 2) * 4.5
        r.limb([(x, hy - 10, 6 - abs(x) * 0.3), (x * 1.3, hy - 19 - (4 if i == 2 else 0), 4)], [2, 0.4], M['bone'])
    shaft(F, (-39.6, -16, 12), (-39.6, 214, 12))
    pts = [(-38, -16), (-52, -32), (-78, -34), (-104, -20), (-118, 4), (-100, -6), (-78, -16), (-56, -14), (-40, -6)]
    r.poly([(x, y, 12) for x, y in pts], M['blade'])
    r.decal([(x, y + 1.5, 12) for x, y in pts[4:]], (255, 40, 70), 1.2)
    F.anchor['tip'] = (-118, 4, 12)
    return F, dict(rim=rim)


def d_arcane(r):
    rim = '#a8d0ff'
    blue = ['#080c28', '#121e52', '#1e3488', '#3a5cc0', '#7aa0f0']
    glow = ['#2050c0', '#3a80f0', '#70c0ff', '#c0ecff', '#ffffff']
    M = dict(armor=mk(SILVER, rim=rim), trim=mk(['#1c0e30', '#3a1c5e', '#5c2e90', '#8a52c8', '#c090f8']), under=mk(blue), hand=mk(SILVER, rim=rim),
             hood=mk(blue, 'cloth', rim=rim, pat=p_folds(0.12, 0.8)), cloth=mk(blue, 'cloth', rim=rim, pat=p_sum(p_folds(0.16), p_stars(0.5))),
             cape=mk(['#10062a', '#200e4a', '#341a72', '#5432a4', '#8a62d8'], 'cloth', rim=rim, pat=p_folds(0.2, 0.3)),
             glow=mk(glow, emit=True), page=mk(['#4a4034', '#8a7c66', '#cbbd9f', '#f2e8d2', '#ffffff'], 'cloth'),
             cover=mk(['#1c0e30', '#3a1c5e', '#5c2e90', '#8a52c8', '#c090f8']))
    F = Fig(r, M, 0.98)
    cape(F, w1=58, y1=216)
    robe(F, r1=46)
    torso(F)
    r.decal([(-12, 104, 14), (-14, 200, 22)], hex2rgb('#70c0ff'), 1)
    r.decal([(12, 104, 14), (14, 200, 22)], hex2rgb('#70c0ff'), 1)
    pauldrons(F, 'round')
    arms(F)
    head_hood(F, eyes=(140, 220, 255), pointed=30)
    hy = HEAD_Y
    for i in range(5):
        a = math.radians(200 + i * 35)
        r.dot((math.cos(a) * 12, hy - 8 + math.sin(a) * 1.5, 12), hex2rgb('#70c0ff'), 0.8)
    shaft(F, (-40, -10, 13), (-40, 214, 13), mat='trim')
    c = np.array([-40, -22, 13])
    r.ball(c, 7.5, M['glow'])
    for sx in (-1, 1):
        r.limb([c + (0, 10, 0), c + (sx * 10, 4, 0), c + (sx * 11, -6, 0), c + (sx * 6, -14, 0)], [2, 1.8, 1.4, 0.5], M['armor'])
    # the floating grimoire, open above the blessing hand
    bc = np.array([46, 66, 34])
    for sx in (-1, 1):
        r.poly([bc + (0, -1, 0), bc + (sx * 12, -4, -3), bc + (sx * 12, 10, -3), bc + (0, 12, 0)], M['cover'], bias=-0.5)
        r.poly([bc + (0, 0, 0.6), bc + (sx * 11, -3, -2), bc + (sx * 11, 9, -2), bc + (0, 11, 0.6)], M['page'])
        for j in range(3):
            r.decal([bc + (sx * 3, 2 + j * 3, 0), bc + (sx * 9, 1 + j * 3, -2)], hex2rgb('#3a80f0'), 0.8)
    for i, (x, y) in enumerate(((-64, 30), (62, 30), (-58, 132), (60, 140))):
        gem3(F, (x, y, 4), 3.5, M['glow'])
    F.anchor['tip'] = tuple(c)
    return F, dict(rim=rim)


def d_elemental(r):
    rim = '#ffd8a0'
    bronze = ['#1e1208', '#4a2c14', '#7e5228', '#b8823e', '#f0bc6a']
    M = dict(armor=mk(bronze, rim=rim), armor2=mk(bronze, rim=rim, pat=p_bands(6, 0.28)), trim=mk(GOLD), under=mk(OBS), hand=mk(bronze, rim=rim),
             cloth=mk(['#061c22', '#0e3a44', '#1a6470', '#30a0a8', '#7ae0e0'], 'cloth', rim=rim, pat=p_folds(0.2, 0.4)),
             fire=mk(EMBER, emit=True), ice=mk(['#1a3048', '#3a6a98', '#6aa8d8', '#b8e6ff', '#ffffff'], rim='#e0f8ff'),
             water=mk(['#0a2a80', '#1a50c0', '#3a8af0', '#90d0ff', '#ffffff'], emit=True),
             earth=mk(['#1a3a10', '#2e6a1a', '#4ea02a', '#9ad860', '#e8ffc0'], emit=True),
             wind=mk(['#8a98b0', '#b8c4d8', '#e0e8f4', '#f8fcff', '#ffffff'], emit=True))
    F = Fig(r, M, 1.04)
    robe(F, r1=46)
    tassets(F, 3, mat='armor2')
    torso(F)
    r.ell((0, 68, 11.5), (4.5, 5, 2.5), M['water'])
    pauldrons(F, 'round')
    # ice crystals on the left shoulder, flame tongues on the right
    for i, (dx, dy, L) in enumerate(((-4, -2, 20), (2, -4, 26), (8, 0, 18), (-8, 4, 14))):
        base = np.array([-SH * F.bulk + dx, 52 + dy, 2.0])
        F.r.blade(base, base + np.array([-L * 0.5 - i * 2, -L, -2 + i]), 7, 3, M['ice'], tip=4)
    for i, (dx, L) in enumerate(((-6, 18), (0, 26), (6, 20), (10, 14))):
        base = np.array([SH * F.bulk + dx, 52, 2.0])
        F.r.poly([base + (-4, 0, 0), base + (L * 0.2, -L * 0.5, 0), base + (L * 0.5 + 2, -L, -1), base + (L * 0.3 + 3, -L * 0.4, 0), base + (5, 0, 0)], M['fire'])
    arms(F)
    head_great(F, eyes=(200, 250, 255))
    hy = HEAD_Y
    for (x, y), key in zip(((-16, hy - 20), (-6, hy - 27), (6, hy - 27), (16, hy - 20)), ('fire', 'water', 'earth', 'wind')):
        r.ball((x, y, 2), 3.8, M[key])
    shaft(F, (-39.6, -10, 12), (-39.6, 214, 12), mat='armor')
    c = np.array([-39.6, -24, 12])
    r.poly([c + (0, -16, 0), c + (-7, 0, 0), c + (0, 14, 0)], M['fire'])
    r.poly([c + (0, -16, 0), c + (7, 0, 0), c + (0, 14, 0)], M['ice'])
    F.anchor['tip'] = tuple(c)
    return F, dict(rim=rim)


def d_assassin(r):
    rim = '#c8d0ff'
    ind = ['#06061a', '#10103a', '#1e1e62', '#34349a', '#6464d0']
    blk = ['#05040a', '#0e0c16', '#1a1626', '#2a2438', '#40384e']
    moon = ['#4a5068', '#8890b0', '#c4cce8', '#eef2ff', '#ffffff']
    M = dict(armor=mk(blk, rim=rim), trim=mk(['#1a1a30', '#30305a', '#50508a', '#8080c0', '#c0c0f0']), under=mk(blk), hand=mk(blk, rim=rim),
             hood=mk(ind, 'cloth', rim=rim, pat=p_folds(0.12, 0.8)), cloth=mk(ind, 'cloth', rim=rim, pat=p_folds(0.22, 0.5)),
             scarf=mk(['#1a0610', '#3a0c20', '#661834', '#9a2a50', '#d05080'], 'cloth', rim=rim, pat=p_folds(0.2, 0.9)),
             blade=mk(moon, rim='#ffffff'), glow=mk(moon, emit=True))
    F = Fig(r, M, 0.86)
    # a crescent of floating blades, all pointing at the altar below
    for i in range(7):
        a = math.radians(-170 + i * (160 / 6))
        p = np.array([0, 78, -26]) + np.array([math.cos(a) * 74, math.sin(a) * 66, 0])
        d = norm(np.array([0, 260, 0]) - p)
        r.blade(p, p + d * 20, 4, 3, M['blade'], tip=6)
        r.limb([p - d * 1, p - d * 7], [1.3, 1.3], M['scarf'])
        r.ball(p - d * 8, 1.8, M['trim'])
    robe(F, r1=36, r0=16)
    torso(F, waist=0.9)
    for sx, sw in ((1, 1.0), (1, 0.7)):
        pts = [(4, 50, 12), (30 * sw, 60, 8), (54 * sw, 74, 4), (70 * sw, 98 + 10 * sw, 0), (64 * sw, 104 + 10 * sw, 0), (50 * sw, 82, 4), (26 * sw, 66, 8), (2, 56, 12)]
        r.poly(pts, M['scarf'])
    r.ell((0, 52, 4), (13, 6, 9), M['scarf'])
    pauldrons(F, 'round', size=0.85)
    arms(F)
    head_hood(F, eyes=(220, 230, 255))
    hy = HEAD_Y
    r.decal([(-4, hy - 9, 12.5), (-1, hy - 11.5, 13), (2.5, hy - 11, 13), (4, hy - 8.5, 12.5)], (238, 242, 255), 1.1)
    wh = np.array(F.wh)
    r.blade(wh + (0, 4, 2), wh + (-12, 34, 6), 4, 2.5, M['blade'], tip=5)
    r.limb([wh + (0, -2, 0), wh + (1, -9, 0)], [1.5, 1.5], M['scarf'])
    F.anchor['tip'] = tuple(wh + (-12, 34, 6))
    return F, dict(rim=rim)


def d_beast(r):
    rim = '#ffe0a0'
    fur = ['#2a1406', '#5a3010', '#94561e', '#d08a38', '#f8c070']
    mane = ['#1e0c04', '#4a200a', '#7a3a12', '#b0601e', '#e09040']
    M = dict(armor=mk(['#1a1008', '#3e2614', '#6a4628', '#9a6c42', '#d0a070'], rim=rim), trim=mk(GOLD), under=mk(OBS), hand=mk(fur, rim=rim),
             fur=mk(mane, 'cloth', rim=rim, pat=p_fur(0.3)), head=mk(fur, 'cloth', rim=rim), muzzle=mk(['#4a3020', '#8a6440', '#c8a070', '#f0d8a8', '#fff4dc'], 'cloth'),
             cloth=mk(['#140c06', '#2e1a0c', '#4e3018', '#74502a', '#a87840'], 'cloth', rim=rim, pat=p_folds(0.2, 0.45)),
             claw=mk(['#3a3228', '#7a6c58', '#c8b898', '#f4ecd8', '#ffffff']), blade=mk(SILVER, rim=rim), shaft=mk(WOOD))
    F = Fig(r, M, 1.14)
    robe(F, r1=46)
    tassets(F, 3, w=13, mat='armor')
    torso(F)
    pauldrons(F, 'fur', size=1.05)
    arms(F, claws='claw')
    hy = HEAD_Y
    for i in range(18):                                                          # the mane
        a = i / 18 * math.tau
        d = np.array([math.cos(a), math.sin(a) * 1.05, 0])
        L = 23 + 4 * math.sin(i * 2.3) + (5 if math.sin(a) > 0.3 else 0)
        r.limb([np.array([0, hy + 2, -3]) + d * 9, np.array([0, hy + 4, -7]) + d * L], [6.5, 1.5], M['fur'])
    r.ell((0, hy + 1, 2), (10.5, 12, 11), M['head'])
    for sx in (-1, 1):
        r.ell((sx * 8, hy - 10, 1), (3.2, 3.8, 2.2), M['head'])
    r.ell((0, hy + 8, 9.5), (6.5, 5.2, 5), M['muzzle'])
    r.ell((0, hy + 4.5, 13.6), (2.4, 1.6, 1.4), Mat(ramp('#140808', '#2a1410', '#3e2018'), 'cloth'))
    r.decal([(0, hy + 6, 14), (0, hy + 9, 14.4)], (40, 20, 14), 1)
    r.decal([(-3, hy + 10.5, 14), (0, hy + 9.5, 14.3), (3, hy + 10.5, 14)], (40, 20, 14), 1)
    eyes_glow(F, (150, 255, 110), y=hy - 0.5, dx=4.2, z=10.8)
    shaft(F, (-40, -6, 12), (-40, 214, 12), rad=2.4)
    for sx in (-1, 1):
        r.poly([(-40, -8, 12), (-40 + sx * 10, -16, 12), (-40 + sx * 22, -22, 12), (-40 + sx * 26, 2, 12), (-40 + sx * 22, 24, 12),
                (-40 + sx * 10, 16, 12), (-40, 12, 12)], M['blade'])
    r.limb([(-40, -10, 12), (-40, 14, 12)], [3.4, 3.4], M['trim'])
    F.anchor['tip'] = (-40, -12, 12)
    return F, dict(rim=rim)


def d_spirit(r):
    rim = '#e8dcff'
    ghost = ['#04201e', '#0a4440', '#147a70', '#34b4a4', '#a0f8e8']
    M = dict(armor=mk(ghost, rim=rim), trim=mk(['#1a1428', '#3a2e58', '#62548e', '#9a8cc4', '#dcd4ff']), under=mk(ghost), hand=mk(ghost, rim=rim),
             hood=mk(['#062420', '#0c3e38', '#16645a', '#2c9484', '#6cd8c4'], 'cloth', rim=rim, pat=p_folds(0.14, 0.8)),
             cloth=mk(['#062420', '#0c3e38', '#16645a', '#2c9484', '#6cd8c4'], 'cloth', rim=rim, pat=p_folds(0.26, 0.4)),
             cape=mk(['#1a1428', '#2e2648', '#4a3e74', '#7466a8', '#b0a4e0'], 'cloth', rim=rim, pat=p_folds(0.24, 0.3)),
             chain=mk(['#2a2a34', '#4e4e5e', '#7a7a8e', '#b0b0c4', '#e8e8f8']), gold=mk(GOLD),
             glow=mk(['#108a78', '#30d0b0', '#80ffe0', '#d0fff4', '#ffffff'], emit=True))
    F = Fig(r, M, 0.98)
    cape(F, tatter=True, w1=66, y1=200)
    robe(F, r1=46, y1=236)
    torso(F, collar=False)
    pauldrons(F, 'round', size=0.95)
    for a0, a1 in (((-24, 62, 11), (20, 98, 13)), ((22, 64, 11), (-18, 100, 13))):
        r.limb([a0, a1], [1.6, 1.6], M['chain'])
        for t in np.linspace(0, 1, 8):
            r.ball(np.array(a0) + (np.array(a1) - np.array(a0)) * t + (0, 0, 1), 1.7, M['chain'])
    arms(F, weapon_hand=(-44, 70, 13))
    head_hood(F, mat='hood', eyes=(180, 255, 235), pointed=12, void=(4, 10, 12))
    # the soul lantern on a crook
    shaft(F, (-44, 6, 13), (-44, 214, 13), mat='chain', rad=1.8)
    r.limb([(-44, 6, 13), (-42, -6, 13), (-32, -12, 13), (-24, -6, 13)], [1.8, 1.8, 1.6, 1.4], M['chain'])
    r.limb([(-24, -6, 13), (-24, 2, 13)], [0.8, 0.8], M['chain'])
    r.ell((-24, 12, 13), (6, 8, 6), M['gold'])
    r.ell((-24, 12, 13.5), (4.6, 6.5, 5.6), M['glow'])
    r.ell((-24, 3.5, 13), (4, 1.6, 4), M['gold'])
    for (x, y) in ((-62, 60), (58, 40), (66, 120), (-60, 150), (50, 176)):
        r.ball((x, y, 6), 3, M['glow'])
    F.anchor['tip'] = (-24, 12, 13)
    return F, dict(rim=rim, dissolve=(140, 230))


def d_summoner(r):
    rim = '#a0ffd8'
    vio = ['#14061e', '#300e48', '#561c7c', '#8a3cb8', '#c880f0']
    jade = ['#0a5a40', '#1a9a70', '#40e0a8', '#a0ffd8', '#ffffff']
    M = dict(armor=mk(GOLD, rim=rim), trim=mk(GOLD), under=mk(vio), hand=mk(['#1a0a24', '#34164a', '#562a74', '#8048a8', '#b880e0'], rim=rim),
             hood=mk(vio, 'cloth', rim=rim, pat=p_folds(0.12, 0.8)), cloth=mk(vio, 'cloth', rim=rim, pat=p_sum(p_folds(0.18), p_bands(14, 0.35, 4))),
             cape=mk(['#0a0414', '#1a0a2a', '#2e1448', '#4a2470', '#7a44a8'], 'cloth', rim=rim, pat=p_folds(0.2, 0.3)),
             jade=mk(jade, emit=True), orb=mk(['#4010a0', '#7020e0', '#b060ff', '#e0b0ff', '#ffffff'], emit=True))
    F = Fig(r, M, 1.0)
    cape(F, w1=60, y1=214)
    robe(F, r1=48)
    torso(F)
    pauldrons(F, 'round', mat='armor', size=0.95)
    arms(F, mat='hand')
    head_hood(F, eyes=(160, 255, 210))
    hy = HEAD_Y
    r.poly([(-10, hy - 8, 12), (10, hy - 8, 12), (13, hy - 26, 8), (5, hy - 22, 9), (0, hy - 34, 8), (-5, hy - 22, 9), (-13, hy - 26, 8)], M['armor'], bias=1)
    r.ball((0, hy - 15, 11.5), 2.6, M['jade'])
    shaft(F, (-40, -8, 13), (-40, 214, 13), mat='trim', rad=2)
    c = np.array([-40, -20, 13])
    r.ball(c, 7, M['orb'])
    for i in range(4):
        a = i / 4 * math.tau + 0.4
        r.limb([c + (0, 9, 0), c + (math.cos(a) * 10, 2, math.sin(a) * 10), c + (math.cos(a) * 5, -10, math.sin(a) * 5)], [1.6, 1.3, 0.5], M['trim'])
    # the summoning circle the hand opens towards the altar
    bh = np.array(F.bh)
    cc = bh + (6, 18, 10)
    u, v = np.array([1.0, 0, 0]), norm(np.array([0, 0.45, 1.0]))
    for i in range(36):
        a0, a1 = i / 36 * math.tau, (i + 1.1) / 36 * math.tau
        for rad, w in ((15, 2.2), (9, 1.4)):
            p = lambda a, rr: cc + u * math.cos(a) * rr + v * math.sin(a) * rr
            r.poly([p(a0, rad), p(a1, rad), p(a1, rad - w), p(a0, rad - w)], M['jade'])
    # familiars: little spirit beasts of jade
    for (x, y, z) in ((-66, 40, 0), (64, 22, -4)):
        r.ball((x, y, z), 5, M['jade'])
        for sx in (-1, 1):
            r.blade((x + sx * 3, y, z), (x + sx * 13, y - 6, z - 2), 6, 2, M['jade'], tip=3)
        r.blade((x, y + 3, z), (x, y + 14, z - 2), 4, 1, M['jade'], tip=2)
    F.anchor['tip'] = tuple(c)
    return F, dict(rim=rim)


def d_mounted(r):
    rim = '#fff0c8'
    plate = ['#5e5246', '#a8977f', '#e2d5bc', '#fff8ea', '#ffffff']
    horse = ['#4a4a5a', '#8a8aa0', '#c4c4d8', '#eaeaf6', '#ffffff']
    red = ['#2a0608', '#5a1010', '#9a2018', '#d84a30', '#ff8a60']
    M = dict(armor=mk(plate, rim=rim), trim=mk(GOLD), under=mk(OBS), hand=mk(plate, rim=rim), horse=mk(horse, 'cloth', rim=rim),
             mane=mk(GOLD, 'cloth', rim=rim, pat=p_fur(0.25)), plume=mk(red, 'cloth', rim=rim, pat=p_fur(0.2)), red=mk(red, 'cloth', rim=rim, pat=p_folds(0.18, 0.6)),
             wing=mk(['#6a6880', '#a8a6c4', '#dcdaf0', '#f6f6ff', '#ffffff'], 'cloth', rim=rim, pat=p_wing(0.3)), lance=mk(SILVER, rim=rim),
             dark=Mat(ramp('#100a10', '#241820', '#3a2830'), 'cloth'))
    F = Fig(r, M, 1.0)
    feather_wings(F, 'wing', span=1.0, y=136, up=-10)
    # the winged steed, seen head-on beneath its rider
    r.ell((0, 152, 0), (25, 24, 28), M['horse'])
    r.ell((0, 158, 14), (21, 22, 16), M['horse'])
    r.ell((0, 160, 20), (20, 6, 8), M['trim'])                                          # barding collar
    r.ell((0, 124, 26), (12, 20, 12), M['horse'], axes=frame((0, -0.75, 0.66), (1, 0, 0)))
    r.ell((0, 108, 42), (10, 17, 10), M['horse'], axes=frame((0, 0.82, 0.57), (1, 0, 0)))
    r.ell((0, 121, 50), (7.5, 5, 6), M['horse'])
    for sx in (-1, 1):
        r.limb([(sx * 6, 96, 34), (sx * 9, 84, 30)], [3.2, 0.6], M['horse'])
        r.dot((sx * 6.5, 102, 45), (40, 30, 60), 1.3)
        r.dot((sx * 3, 118, 51.5), (60, 50, 70), 0.9)
        r.limb([(sx * 14, 112, 8), (sx * 28, 132, 14), (sx * 26, 162, 18)], [5, 4.5, 4], M['armor'])    # rider's legs
    r.limb([(0, 96, 30), (0, 112, 20), (0, 132, 12)], [3.5, 4.5, 3], M['mane'])
    r.ell((0, 101, 45), (2.6, 9, 1.5), M['trim'], axes=frame((0, 0.82, 0.57), (1, 0, 0)))  # chanfron
    torso(F)
    pauldrons(F, 'round')
    arms(F, weapon_hand=(-38, 98, 14))
    head_great(F, eyes=(255, 240, 200))
    plume(F, mat='plume')
    # lance and pennant
    r.limb([(-38, -70, 13), (-38, 60, 13), (-38, 92, 13)], [0.6, 4.6, 3], M['lance'])
    r.ell((-38, 90, 13), (6, 3, 6), M['trim'])
    r.poly([(-38, -54, 12), (-78, -48, 12), (-66, -40, 12), (-80, -30, 12), (-38, -32, 12)], M['red'])
    F.anchor['tip'] = (-38, -70, 13)
    return F, dict(rim=rim, dissolve=(176, 232))


def d_eastern(r):
    rim = '#ffd8c0'
    lac = ['#200406', '#4a0a0e', '#801818', '#c03028', '#f06850']
    blk = ['#08060a', '#16121a', '#2a2230', '#40364a', '#5e5268']
    M = dict(armor=mk(lac, rim=rim, pat=p_bands(4.5, 0.35)), armor2=mk(blk, rim=rim, pat=p_bands(4.5, 0.3)), trim=mk(GOLD), under=mk(blk), hand=mk(blk, rim=rim),
             helm=mk(blk, rim=rim), mask=mk(lac, rim=rim), cloth=mk(['#3a3228', '#6e6450', '#a89a7c', '#dcd0b0', '#fff8e0'], 'cloth', rim=rim, pat=p_folds(0.22, 0.5)),
             sun=mk(['#5a0808', '#8a1010', '#c02020', '#e84a3a', '#ff8a70'], 'cloth'), blade=mk(['#3a4258', '#66708c', '#a4aec6', '#e8eefa', '#ffffff']),
             petal=mk(['#c06080', '#e890b0', '#ffc0d8', '#ffe8f0', '#ffffff'], emit=True))
    F = Fig(r, M, 1.06)
    disc(F, M['sun'], rad=36, y=HEAD_Y - 2, z=-26)
    robe(F, r1=50, r0=21)
    tassets(F, 5, y1=146, w=9, mat='armor')
    torso(F)
    pauldrons(F, 'sode')
    arms(F, weapon_hand=(-44, 100, 16))
    hy = HEAD_Y
    r.ell((0, hy + 2, 2), (9.5, 11.5, 10), M['mask'])                              # menpo face mask
    r.decal([(-7, hy + 1, 10.5), (-2, hy + 2, 11.5)], DARKV, 2)
    r.decal([(2, hy + 2, 11.5), (7, hy + 1, 10.5)], DARKV, 2)
    eyes_glow(F, (255, 220, 120), y=hy + 1.6, dx=4.4, z=11.6)
    r.ell((0, hy - 8, -1), (12.5, 8, 12.5), M['helm'])                              # kabuto bowl
    r.lathe(hy - 4, hy + 12, lambda y: 13 + (y - hy + 4) * 0.6, M['armor2'], cz=-4, zk=0.8)  # shikoro
    for sx in (-1, 1):
        r.poly([(sx * 11, hy - 4, 6), (sx * 20, hy - 8, 2), (sx * 21, hy + 2, 1), (sx * 12, hy + 3, 5)], M['armor'], bias=0.5)
    outer = [(math.cos(a) * 24, hy + 2 + math.sin(a) * 24, 13) for a in np.linspace(math.radians(200), math.radians(340), 14)]
    inner = [(math.cos(a) * 20, hy + 6 + math.sin(a) * 20, 13) for a in np.linspace(math.radians(340), math.radians(200), 14)]
    r.poly(outer + inner, M['trim'], bias=1)
    # katana, raised
    hilt = np.array([-44, 94, 16])
    pts = [hilt + (-4 * t * t - 14 * t, -128 * t, -6 * t) for t in np.linspace(0, 1, 9)]
    for a, b_ in zip(pts, pts[1:]):
        r.blade(a, b_, 3.8, 3.6, M['blade'])
    r.blade(pts[-1], pts[-1] + (-2, -6, 0), 3.6, 0.6, M['blade'])
    r.ell(hilt, (5, 1.5, 5), M['trim'])
    r.limb([hilt, hilt + (1, 14, 0)], [1.8, 1.8], M['armor2'])
    for (x, y) in ((-70, 70), (60, 30), (74, 110), (-56, 160), (40, 150), (-80, 20)):
        r.ball((x, y, 8), 1.6, M['petal'])
    F.anchor['tip'] = tuple(pts[-1])
    return F, dict(rim=rim)


def d_mechanical(r):
    rim = '#a8e8ff'
    brass = ['#241604', '#523410', '#8a5e1e', '#c8923a', '#f8d080']
    copper = ['#200c06', '#4a1e10', '#7e3a1e', '#b8643a', '#f09a6a']
    glow = ['#104a8a', '#2a84d0', '#60c8ff', '#b8f0ff', '#ffffff']
    M = dict(armor=mk(brass, rim=rim, pat=p_rivets(9, 0.5)), armor2=mk(copper, rim=rim, pat=p_bands(6, 0.3)), trim=mk(SILVER), under=mk(OBS), hand=mk(SILVER, rim=rim),
             copper=mk(copper, rim=rim), steel=mk(SILVER, rim=rim), dark=mk(OBS), glow=mk(glow, emit=True), cloth=mk(['#14161e', '#262a36', '#3c4254', '#5a6278', '#8a94b0'], rim=rim, pat=p_bands(9, 0.3)))
    F = Fig(r, M, 1.2)
    disc(F, M['armor'], rad=44, y=58, z=-30, spikes=18, spike_len=8, hole=0.62)
    for sx in (-1, 1):
        r.limb([(sx * 16, 64, -16), (sx * 19, 20, -18)], [4.6, 4.6], M['steel'])
        r.ell((sx * 19, 18, -18), (5.8, 2.4, 5.8), M['copper'])
        r.limb([(sx * 12, 66, -12), (sx * 20, 44, -6), (sx * 30, 52, 4)], [2.4, 2.4, 2.4], M['copper'])
    robe(F, mat='cloth', r1=46)
    tassets(F, 5, w=10, mat='armor')
    torso(F)
    r.ball((0, 68, 12), 5.6, M['glow'])
    for i in range(8):
        a = i / 8 * math.tau
        r.ball((math.cos(a) * 7.5, 68 + math.sin(a) * 7.5, 11.5), 1.9, M['armor'])
    pauldrons(F, 'block', size=1.2)
    arms(F, mat='armor2')
    hy = HEAD_Y
    r.ell((0, hy, 1), (12.5, 12.5, 10.5), M['armor'])
    r.ell((0, hy + 1, 4), (13, 4.4, 9.5), M['dark'])
    r.ball((0, hy + 1, 13), 3.6, M['glow'])
    for sx in (-1, 1):
        r.limb([(sx * 10, hy - 8, 0), (sx * 15, hy - 24, -4)], [1.8, 1], M['copper'])
        r.ball((sx * 15, hy - 25, -4), 2.2, M['glow'])
        r.ell((sx * 12.5, hy + 2, 0), (2, 5, 5), M['copper'])
    eyes_glow(F, (255, 255, 255), y=hy + 1, dx=0.01, z=16.4, r_=1.2)
    shaft(F, (-40, -4, 12), (-40, 214, 12), mat='steel', rad=2.6)
    r.ell((-40, -10, 12), (20, 11, 11), M['armor'])
    for sx in (-1, 1):
        r.ell((-40 + sx * 20, -10, 12), (4, 12.5, 12.5), M['steel'])
    r.ball((-40, -10, 22.5), 3, M['glow'])
    F.anchor['tip'] = (-40, -10, 22)
    return F, dict(rim=rim)


def d_cosmic(r):
    rim = '#d0c8ff'
    night = ['#04041a', '#0a0a34', '#16165a', '#2a2a8a', '#5050c0']
    vio = ['#120a26', '#28164e', '#462a80', '#7050b8', '#b090f0']
    star = ['#8080ff', '#a8a8ff', '#d0d0ff', '#f0f0ff', '#ffffff']
    M = dict(armor=mk(vio, rim=rim), trim=mk(SILVER), under=mk(night), hand=mk(vio, rim=rim), gold=mk(GOLD),
             cloth=mk(night, 'cloth', rim=rim, pat=p_sum(p_folds(0.16, 0.4), p_stars(0.9))),
             cape=mk(night, 'cloth', rim=rim, pat=p_sum(p_folds(0.2, 0.3), p_stars(0.9))), star=mk(star, emit=True),
             planet=mk(['#2a1050', '#5a2a90', '#9a5ad0', '#e0a0ff', '#ffffff']))
    F = Fig(r, M, 1.0)
    cape(F, w1=64, y1=216)
    robe(F, r1=46)
    ring3d(F, M['gold'], (0, 104, 0), 62, tilt=0.28, width=2.6, ball=(M['planet'], 0.5, 6))
    ring3d(F, M['trim'], (0, 98, 0), 74, tilt=-0.16, width=1.6, ball=(M['star'], 3.6, 3))
    tassets(F, 3, w=12, mat='armor')
    torso(F)
    r.ell((0, 68, 11.5), (4, 4, 2.5), M['star'])
    pauldrons(F, 'round')
    arms(F)
    head_great(F, eyes=(230, 230, 255))
    hy = HEAD_Y
    for i in range(7):
        a = math.radians(-160 + i * (140 / 6))
        L = 26 if i % 2 == 0 else 18
        base = np.array([0, hy - 3, -2])
        d = np.array([math.cos(a), math.sin(a), 0])
        r.blade(base + d * 10, base + d * L, 3.4, 1.2, M['star'], tip=3)
    shaft(F, (-40, -8, 12), (-40, 214, 12), mat='trim')
    c = np.array([-40, -24, 12])
    for i in range(4):
        a = i / 4 * math.tau
        d = np.array([math.cos(a), math.sin(a), 0])
        r.blade(c, c + d * 13, 6, 1, M['star'], tip=3)
    r.ball(c, 4, M['star'])
    F.anchor['tip'] = tuple(c)
    return F, dict(rim=rim)


def d_strategic(r):
    rim = '#ffe8b0'
    blue = ['#060c24', '#0e1c4e', '#1a3484', '#2e58c0', '#6a94f0']
    steel = ['#141a2c', '#2a3654', '#4a5a84', '#7a8cb8', '#c0ccec']
    M = dict(armor=mk(steel, rim=rim), trim=mk(GOLD), under=mk(OBS), hand=mk(steel, rim=rim), helm=mk(steel, rim=rim),
             cloth=mk(blue, 'cloth', rim=rim, pat=p_folds(0.18, 0.45)), cape=mk(blue, 'cloth', rim=rim, pat=p_folds(0.2, 0.3)),
             plume=mk(['#5a5a6a', '#9a9aae', '#d4d4e4', '#f4f4fc', '#ffffff'], 'cloth', rim=rim, pat=p_fur(0.2)),
             sash=mk(['#2a0608', '#5a1010', '#9a2018', '#d84a30', '#ff8a60'], 'cloth'), flag=mk(blue, 'cloth', pat=p_folds(0.18, 0.4)))
    F = Fig(r, M, 1.06)
    cape(F, w1=62, y1=214)
    robe(F, r1=44)
    tassets(F, 4, w=10, mat='armor')
    torso(F)
    r.poly([(-22, 52, 12.6), (-14, 50, 13), (24, 96, 12.5), (16, 100, 12.2)], M['sash'], bias=1.4)
    pauldrons(F, 'epaulette', mat='trim')
    arms(F)
    head_great(F, eyes=(255, 230, 150), h=M['helm'])
    hy = HEAD_Y
    r.limb([(-17, hy - 4, 0), (-13, hy - 17, 0), (0, hy - 23, 0), (13, hy - 17, 0), (17, hy - 4, 0)], [3, 5, 6.5, 5, 3], M['plume'])
    r.limb([(-12, hy - 9, 0), (0, hy - 13.5, 0), (12, hy - 9, 0)], [1.6, 1.8, 1.6], M['trim'])
    # the war standard
    shaft(F, (-40, -62, 12), (-40, 214, 12), mat='trim', rad=2)
    r.limb([(-40, -52, 12), (-84, -52, 12)], [1.6, 1.6], M['trim'])
    r.blade((-40, -62, 12), (-40, -72, 12), 5, 4, M['trim'], tip=6)
    r.poly([(-40, -51, 11), (-84, -51, 11), (-84, 8, 11), (-62, -4, 11), (-40, 8, 11)], M['flag'])
    cx, cy, cz = -62, -30, 11.5
    for x0, y0, x1, y1 in ((-6, 10, 6, 10), (-4, 10, -4, -6), (4, 10, 4, -6), (-6, -6, 6, -6), (-6, -6, -6, -10), (0, -6, 0, -10), (6, -6, 6, -10)):
        r.decal([(cx + x0, cy + y0, cz), (cx + x1, cy + y1, cz)], hex2rgb('#e0b44a'), 1.6)
    # a floating golden rook, the piece it is about to move
    r.lathe(14, 40, lambda y: 7 if y > 35 else (4.6 if y > 20 else 6.4), M['trim'], cx=60, cz=-4, zk=1.0)
    for ang in np.linspace(0, math.tau, 5, endpoint=False):
        r.ell((60 + math.cos(ang) * 5, 11, -4 + math.sin(ang) * 5), (1.6, 2.6, 1.6), M['trim'])
    F.anchor['tip'] = (-40, -72, 12)
    return F, dict(rim=rim)


def d_mythical(r):
    rim = '#ffd8f0'
    rose = ['#2a0618', '#5a1038', '#9a2a64', '#d85a98', '#ffa8d8']
    hair = ['#6a5a7a', '#a898c0', '#dcd0f0', '#f8f0ff', '#ffffff']
    prism = ['#a01870', '#e040a0', '#ff80d0', '#ffd0f0', '#ffffff']
    M = dict(armor=mk(['#3a1a1e', '#76404a', '#bb7680', '#ecb4b8', '#fff0f0'], rim=rim), trim=mk(GOLD), under=mk(rose), hand=mk(['#3a1a1e', '#76404a', '#bb7680', '#ecb4b8', '#fff0f0'], rim=rim),
             cloth=mk(rose, 'cloth', rim=rim, pat=p_folds(0.18, 0.5)), skin=mk(SKIN, 'skin'), hair=mk(hair, 'cloth', rim=rim, pat=p_folds(0.18, 1.1)),
             wing=mk(rose, 'cloth', rim=rim), wing2=mk(['#5a3008', '#a06010', '#e0a030', '#ffd870', '#fff4c0'], 'cloth', rim=rim, pat=p_wing(0.3)), prism=mk(prism, emit=True),
             flower=mk(['#a06080', '#e0a0c0', '#fff0f8', '#ffffff', '#ffffff'], 'cloth'))
    F = Fig(r, M, 0.98)
    feather_wings(F, 'wing', span=1.12, mat2='wing2', up=-22, nf=11)
    robe(F, r1=46)
    tassets(F, 3, w=11, mat='armor')
    torso(F)
    r.ell((0, 68, 11.5), (4, 5, 2.5), M['prism'])
    pauldrons(F, 'layered')
    arms(F)
    head_face(F, eyes='open', eye_col=(255, 150, 220))
    hy = HEAD_Y
    pts = [(0, hy - 9, 9), (0, hy - 20, 11.5), (0, hy - 31, 14)]
    r.limb(pts, [2.8, 1.8, 0.4], M['trim'])
    for t in (0.2, 0.45, 0.7):
        r.decal([(-2, hy - 9 - 22 * t + 1, 10 + 5 * t), (2, hy - 9 - 22 * t - 1.5, 10 + 5 * t)], hex2rgb('#6e4a16'), 0.8)
    for i in range(9):
        a = math.radians(180 + i * 22.5)
        r.ball((math.cos(a) * 11, hy - 6 + math.sin(a) * 1.5, -math.sin(a) * 4 + 2), 2.3, M['flower'] if i % 2 else M['prism'])
    shaft(F, (-40, -8, 12), (-40, 214, 12), mat='trim')
    c = np.array([-40, -22, 12])
    gem3(F, c, 6, M['prism'])
    for sx in (-1, 1):
        r.limb([c + (0, 12, 0), c + (sx * 9, 8, 0), c + (sx * 10, -4, 0)], [1.8, 1.6, 0.5], M['trim'])
    for (x, y) in ((-70, 40), (68, 52), (-62, 150), (64, 138)):
        gem3(F, (x, y, 4), 3.4, M['prism'])
    F.anchor['tip'] = tuple(c)
    return F, dict(rim=rim)


DEITIES = {
    'dragon': (d_dragon, 'ดราโกเนียส', 'เทพมังกรเพลิงกัลป์'),
    'martial': (d_martial, 'วาลอร์', 'เทพแห่งพันดาบ'),
    'guardian': (d_guardian, 'ไอเจียส', 'เทพปราการทองคำ'),
    'ranged': (d_ranged, 'ซิลวานัส', 'เทพพรานแห่งพงไพร'),
    'holy': (d_holy, 'โซลาเรีย', 'เทพสุริยะสี่ปีก'),
    'dark': (d_dark, 'มอร์เดรด', 'เทพราตรีโลหิต'),
    'arcane': (d_arcane, 'อาร์คาเนียส', 'เทพผู้จารึกรูน'),
    'elemental': (d_elemental, 'เอเลเมนทาร์', 'เทพผู้คุมสี่ธาตุ'),
    'assassin': (d_assassin, 'นิกซ์', 'เทพเงาจันทร์เสี้ยว'),
    'beast': (d_beast, 'ลีโอการ์', 'เทพราชสีห์แห่งป่า'),
    'spirit': (d_spirit, 'เอเธอเรีย', 'เทพผู้นำทางวิญญาณ'),
    'summoner': (d_summoner, 'เวย์ลา', 'เทพแห่งพันธสัญญา'),
    'mounted': (d_mounted, 'เพกาซัส', 'เทพอัศวินม้าเหิน'),
    'eastern': (d_eastern, 'เรียวจิน', 'เทพซามูไรจันทร์เสี้ยว'),
    'mechanical': (d_mechanical, 'แม็กนัสเกียร์', 'เทพจักรกลทองเหลือง'),
    'cosmic': (d_cosmic, 'แอสเทรีย', 'เทพแห่งดวงดาว'),
    'strategic': (d_strategic, 'ทักติคัส', 'เทพแม่ทัพสวรรค์'),
    'mythical': (d_mythical, 'ไอริสเซีย', 'เทพตำนานรุ้งพิสุทธิ์'),
}

# view settings: front = the primary deity at the centre; side = turned 40 degrees towards screen right
VIEWS = {'f': dict(k=0.82, yaw=0.0), 's': dict(k=0.62, yaw=math.radians(40))}
CANVAS = (330, 340)      # design units
TOP = 92                 # design y at the top of the canvas


def render(fam, view):
    fn = DEITIES[fam][0]
    k, yaw = VIEWS[view]['k'], VIEWS[view]['yaw']
    w, h = int(CANVAS[0] * k), int(CANVAS[1] * k)
    r = R3(w, h, k=k, yaw=yaw, ox=w / 2, oy=TOP * k)
    F, look = fn(r)
    rim = np.array(hex2rgb(look['rim']), np.float32)
    y0, y1 = look.get('dissolve', (168, 234))
    r.shade(dissolve=(y0, y1, rim))
    im = r.image()
    bb = im.getbbox()
    im = im.crop(bb)
    anchors = {}
    for key, p in F.anchor.items():
        q = r.v(p)
        anchors[key] = [round(float(q[0] - bb[0]), 1), round(float(q[1] - bb[1]), 1)]
    q = r.v((0, 100, 0))
    anchors['belt'] = [round(float(q[0] - bb[0]), 1), round(float(q[1] - bb[1]), 1)]
    anchors['hem'] = [anchors['belt'][0], round(float(r.v((0, y0, 0))[1] - bb[1]), 1)]
    return im, anchors


# ================================================================== emblem halos (white, drawn additive + tinted in-engine)
HS = 4            # supersampling
HW = 192          # halo texture size


def halo(fam) -> Image.Image:
    S = HW * HS
    im = Image.new('L', (S, S), 0)
    d = ImageDraw.Draw(im)
    c = S / 2
    R = S * 0.36

    def P(a, rr):
        return (c + math.cos(a) * rr, c + math.sin(a) * rr)

    def ring(rr, w, v=255):
        d.ellipse([c - rr, c - rr, c + rr, c + rr], outline=v, width=int(w * HS))

    def spokes(n, r0, r1, w, v=255, off=0.0):
        for i in range(n):
            a = i / n * math.tau + off
            d.line([P(a, r0), P(a, r1)], fill=v, width=int(w * HS))

    def tri(a, r0, r1, half, v=255):
        d.polygon([P(a - half, r0), P(a, r1), P(a + half, r0)], fill=v)

    ring(R, 2.2)
    ring(R * 0.86, 1, 150)
    T = math.tau
    if fam == 'dragon':
        for i in range(12):
            a = i / 12 * T
            d.polygon([P(a - 0.12, R), P(a + 0.05, R * 1.22), P(a + 0.02, R * 1.1), P(a + 0.16, R * 1.32), P(a + 0.14, R)], fill=230)
    elif fam == 'martial':
        for i in range(8):
            a = i / 8 * T
            tri(a, R * 1.02, R * 1.36, 0.05)
            d.line([P(a - 0.1, R * 1.04), P(a + 0.1, R * 1.04)], fill=255, width=2 * HS)
    elif fam == 'guardian':
        for i in range(16):
            a0 = i / 16 * T
            d.polygon([P(a0, R), P(a0, R * 1.14), P(a0 + T / 32, R * 1.14), P(a0 + T / 32, R)], fill=230)
        ring(R * 1.14, 1.2)
    elif fam == 'ranged':
        for i in range(4):
            a = i / 4 * T
            tri(a, R * 1.0, R * 1.42, 0.07)
            d.line([P(a, R * 0.5), P(a, R)], fill=200, width=HS)
        for i in range(8):
            a = (i + 0.5) / 8 * T
            d.ellipse([P(a, R * 1.12)[0] - 4 * HS, P(a, R * 1.12)[1] - 2.2 * HS, P(a, R * 1.12)[0] + 4 * HS, P(a, R * 1.12)[1] + 2.2 * HS], fill=200)
    elif fam == 'holy':
        for i in range(24):
            a = i / 24 * T
            tri(a, R * 1.0, R * (1.42 if i % 2 == 0 else 1.2), 0.045, 255 if i % 2 == 0 else 190)
    elif fam == 'dark':
        rnd = np.random.default_rng(5)
        for i in range(20):
            a = i / 20 * T + rnd.uniform(-0.05, 0.05)
            tri(a, R * 1.0, R * rnd.uniform(1.12, 1.32), 0.035, 220)
            tri(a + 0.15, R * 0.86, R * 0.74, 0.03, 160)
    elif fam == 'arcane':
        ring(R * 1.16, 1.2)
        for i in range(16):
            a = i / 16 * T
            x, y = P(a, R * 1.08)
            k = i % 4
            if k == 0:
                d.line([(x, y - 4 * HS), (x, y + 4 * HS)], fill=255, width=HS)
            elif k == 1:
                d.line([(x - 3 * HS, y - 3 * HS), (x + 3 * HS, y + 3 * HS)], fill=255, width=HS)
            elif k == 2:
                d.ellipse([x - 2 * HS, y - 2 * HS, x + 2 * HS, y + 2 * HS], outline=255, width=HS)
            else:
                d.polygon([(x, y - 4 * HS), (x + 3 * HS, y), (x, y + 4 * HS), (x - 3 * HS, y)], outline=255)
    elif fam == 'elemental':
        for i in range(4):
            a = i / 4 * T - T / 4
            x, y = P(a, R)
            d.ellipse([x - 9 * HS, y - 9 * HS, x + 9 * HS, y + 9 * HS], fill=255)
            d.ellipse([x - 13 * HS, y - 13 * HS, x + 13 * HS, y + 13 * HS], outline=180, width=HS)
    elif fam == 'assassin':
        d.ellipse([c - R * 1.25, c - R * 1.25, c + R * 1.25, c + R * 1.25], fill=230)
        d.ellipse([c - R * 1.25 + R * 0.35, c - R * 1.3, c + R * 1.25 + R * 0.35, c + R * 1.2], fill=0)
        ring(R, 2.2)
        for i in range(6):
            a = (i + 0.5) / 6 * T
            tri(a, R * 0.9, R * 1.2, 0.03)
    elif fam == 'beast':
        for i in range(10):
            a = i / 10 * T
            tri(a, R * 1.0, R * 1.3, 0.09, 220)
            tri(a + T / 20, R * 0.86, R * 0.7, 0.06, 170)
    elif fam == 'spirit':
        for i in range(14):
            a = i / 14 * T
            x, y = P(a, R * 1.14)
            rr = (3 + 3 * (i % 3 == 0)) * HS
            d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=200 + 55 * (i % 3 == 0))
            d.line([P(a, R * 1.14), P(a - 0.15, R * 1.26)], fill=120, width=2 * HS)
    elif fam == 'summoner':
        for k in range(2):
            pts = [P(k * math.pi / 3 + i / 3 * T - T / 4, R * 0.98) for i in range(3)]
            d.polygon(pts, outline=255, width=int(1.6 * HS))
        ring(R * 1.15, 1.2)
        spokes(6, R * 1.15, R * 1.3, 1.6, 220, T / 12)
    elif fam == 'mounted':
        d.arc([c - R * 1.16, c - R * 1.16, c + R * 1.16, c + R * 1.16], 130, 50, fill=255, width=int(5 * HS))
        for i in range(7):
            a = math.radians(130 + i * (280 / 6))
            x, y = P(a, R * 1.16)
            d.ellipse([x - 1.8 * HS, y - 1.8 * HS, x + 1.8 * HS, y + 1.8 * HS], fill=0)
        for i in range(5):
            a = math.radians(-150 + i * 30)
            x, y = P(a, R * 1.4)
            d.polygon([(x, y - 5 * HS), (x + 1.5 * HS, y - 1.5 * HS), (x + 5 * HS, y), (x + 1.5 * HS, y + 1.5 * HS), (x, y + 5 * HS),
                       (x - 1.5 * HS, y + 1.5 * HS), (x - 5 * HS, y), (x - 1.5 * HS, y - 1.5 * HS)], fill=230)
    elif fam == 'eastern':
        d.arc([c - R * 1.18, c - R * 1.18, c + R * 1.18, c + R * 1.18], -60, 230, fill=255, width=int(7 * HS))
        d.arc([c - R * 1.3, c - R * 1.3, c + R * 1.3, c + R * 1.3], -40, 190, fill=150, width=int(2 * HS))
        for i in range(5):
            a = math.radians(-150 + i * 30)
            x, y = P(a, R * 1.45)
            for j in range(5):
                b = j / 5 * T
                d.ellipse([x + math.cos(b) * 3 * HS - 2 * HS, y + math.sin(b) * 3 * HS - 2 * HS, x + math.cos(b) * 3 * HS + 2 * HS, y + math.sin(b) * 3 * HS + 2 * HS], fill=200)
    elif fam == 'mechanical':
        for i in range(20):
            a0 = i / 20 * T
            d.polygon([P(a0, R), P(a0 + 0.06, R * 1.16), P(a0 + T / 40 + 0.06, R * 1.16), P(a0 + T / 20 - 0.02, R)], fill=230)
        spokes(6, R * 0.5, R * 0.86, 2.2, 200)
        ring(R * 0.5, 1.6, 200)
    elif fam == 'cosmic':
        rnd = np.random.default_rng(11)
        stars = [P(rnd.uniform(0, T), R * rnd.uniform(1.05, 1.4)) for _ in range(9)]
        for a_, b_ in zip(stars, stars[1:]):
            if rnd.random() < 0.6:
                d.line([a_, b_], fill=110, width=HS)
        for x, y in stars:
            for ang in (0, math.pi / 2):
                d.line([(x - math.cos(ang) * 6 * HS, y - math.sin(ang) * 6 * HS), (x + math.cos(ang) * 6 * HS, y + math.sin(ang) * 6 * HS)], fill=255, width=HS)
            d.ellipse([x - 2 * HS, y - 2 * HS, x + 2 * HS, y + 2 * HS], fill=255)
    elif fam == 'strategic':
        for i in range(8):
            a = i / 8 * T
            tri(a, R * 0.92, R * (1.45 if i % 2 == 0 else 1.22), 0.12, 230 if i % 2 == 0 else 170)
        ring(R * 1.0, 2)
    elif fam == 'mythical':
        for i in range(10):
            a = i / 10 * T
            x, y = P(a, R * 1.2)
            d.ellipse([x - 9 * HS, y - 5 * HS, x + 9 * HS, y + 5 * HS], outline=230, width=int(1.6 * HS))
            tri(a + T / 20, R * 1.0, R * 1.36, 0.03, 255)
    im = im.resize((HW, HW), Image.LANCZOS)
    return im


def main():
    os.makedirs(OUT, exist_ok=True)
    meta = {}
    total = 0
    for fam, (_, name, title) in DEITIES.items():
        m = {'name': name, 'title': title}
        for view in VIEWS:
            im, anchors = render(fam, view)
            path = os.path.join(OUT, f'{fam}_{view}.webp')
            im.save(path, lossless=True, quality=100, method=6)
            total += os.path.getsize(path)
            m[view] = {'size': [im.width, im.height], **anchors}
        hp = os.path.join(OUT, f'halo_{fam}.png')
        halo(fam).save(hp, optimize=True)
        total += os.path.getsize(hp)
        meta[fam] = m
    with open(os.path.join(OUT, 'deity.json'), 'w', encoding='utf-8') as fh:
        json.dump(meta, fh, ensure_ascii=False, indent=1)
    print(f'deities: {len(meta)} families, {total / 1024:.0f} KB')


if __name__ == '__main__':
    main()
