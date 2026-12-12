"""Heads and helms for the iso 3/4 facings (see iso.py).

A helm is a stack of elliptic rings in head space (x forward, r to the unit's right, y down; side-view helm
units, so every helm keeps its side-view size and shape), hulled into a shell; the visor slit, face opening,
breaths, trims and eyes are laid on that surface at an azimuth (0 = forward, +90 = the unit's right) and drawn
only where they face the camera. Crests, plumes, horns, wings and halos reuse the side view's shapes, laid in
the plane they really stand in (sagittal for crests and plumes, one per side for horns and wings).
"""
from __future__ import annotations

import math

import numpy as np

from pixel import RAMPS, GLOW, P, disc, poly, rot
from rig import HORNS, CRESTS, PLUMES, DARK


def _ring_at(rings, y):
    if y <= rings[0][0]:
        return rings[0][1:4]
    for r0, r1 in zip(rings, rings[1:]):
        if y <= r1[0]:
            t = (y - r0[0]) / max(1e-6, r1[0] - r0[0])
            return tuple(a + (b - a) * t for a, b in zip(r0[1:4], r1[1:4]))
    return rings[-1][1:4]


def _sq(t, e=0.35):
    c, s = math.cos(t), math.sin(t)
    return (math.copysign(abs(c) ** e, c), math.copysign(abs(s) ** e, s))


# ---- ring stacks (y, half width, half depth, centre forward[, square]) -------------------------------------
GREAT = [(-7.2, 4.4, 4.8, 0.0), (-6.3, 5.9, 6.3, 0.1), (0, 6.3, 6.8, 0.2), (5.5, 6.0, 6.4, 0.2), (7.0, 5.2, 5.5, 0.0)]
BUCKET = [(-7.2, 5.8, 6.4, 0.2, 1), (0, 6.1, 6.8, 0.3, 1), (7.0, 5.9, 6.5, 0.2, 1)]
DOME = [(-8.3, 2.6, 2.8, -0.6), (-7.2, 4.8, 5.0, -0.4), (-4.5, 6.0, 6.3, -0.1), (0, 6.2, 6.6, 0.2), (4, 5.8, 6.2, 0.2),
        (6.8, 4.8, 5.2, 0.0)]
FACE = [(-7.2, 3.2, 3.6, 0.0), (-5.0, 5.0, 5.3, 0.2), (0, 5.3, 5.8, 0.6), (4, 4.6, 5.1, 0.9), (6.6, 3.0, 3.4, 0.8)]
HOOD = [(-8.6, 2.4, 2.6, -1.6), (-7, 5.4, 5.6, -1.0), (-3, 7.0, 7.2, -0.5), (2, 7.2, 7.6, -0.3), (6, 7.4, 7.2, -1.0),
        (8.4, 8.0, 6.4, -1.8)]
COIF = [(-5, 5.2, 5.4, -0.3), (0, 6.0, 6.2, 0.0), (6.6, 5.6, 5.4, -0.6)]


def _scale(rings, k, dy=0.0):
    return [(y * k + dy, a * k, b * k, c * k) + tuple(r[4:]) for r in rings for (y, a, b, c) in [r[:4]]]


class Head:
    """head-space drawing context. The head is turned a little further toward the camera than the body
    (front view) and seen from a flatter angle, so the face reads at game scale."""
    YAW = {'f': 26.0, 'b': 146.0}
    TILT = 0.2

    def __init__(self, R, cv, c, ang):
        self.R, self.cv, self.c, self.ang = R, cv, c, ang
        self.S = R.S
        self.s = R.s
        self.C = R.pj(c, 0)
        th = math.radians(self.YAW[R.facing])
        self.sn, self.cs = math.sin(th), math.cos(th)

    # head space -> side point / screen / depth
    def side(self, x, y):
        return rot([(x * self.S, y * self.S)], self.c, self.ang)[0]

    def H(self, x, r, y):
        sx, sy = self.side(x, y)
        ox, oy = sx - self.c[0], sy - self.c[1]
        w = r * self.S
        return (self.C[0] + ox * self.sn - w * self.cs, self.C[1] + oy + self.TILT * (ox * self.cs + w * self.sn))

    def Hd(self, x, r, y):
        sx, sy = self.side(x, y)
        return (sx - self.c[0]) * self.cs + r * self.S * self.sn

    def vis(self, a, m=0.0):
        t = math.radians(a)
        return math.cos(t) * self.cs + math.sin(t) * self.sn > m

    def vis_range(self, a0, a1, margin=4.0):
        c = math.degrees(math.atan2(self.sn, self.cs))
        lo, hi = c - 90 + margin, c + 90 - margin
        best = None
        for sh in (-360, 0, 360):
            b0, b1 = max(a0, lo + sh), min(a1, hi + sh)
            if b1 > b0 and (best is None or b1 - b0 > best[1] - best[0]):
                best = (b0, b1)
        return best

    # ---- surfaces ----
    def ring_pts(self, ring, n=24, grow=0.0):
        y, Rw, Rd, cx = ring[:4]
        sq = len(ring) > 4 and ring[4]
        out = []
        for i in range(n):
            t = i * 2 * math.pi / n
            co, si = _sq(t) if sq else (math.cos(t), math.sin(t))
            out.append(self.H(cx + (Rd + grow) * co, (Rw + grow) * si, y))
        return out

    def shell(self, rings, ramp, darken=0, sep=True, clouds=(), grow=0.0, flat=None):
        im, d = self.cv.new()
        prev = None
        for r in rings:
            cur = self.ring_pts(r, grow=grow)
            if prev is not None:
                _fill(d, prev + cur)
            prev = cur
        for cl in clouds:
            _fill(d, [self.H(*q) for q in cl])
        self.cv.add(im, ramp, flat=flat, darken=darken, sep=sep)

    def surf(self, rings, a, y, grow=0.3):
        Rw, Rd, cx = _ring_at(rings, y)
        sq = len(rings[0]) > 4 and rings[0][4]
        t = math.radians(a)
        co, si = _sq(t) if sq else (math.cos(t), math.sin(t))
        return self.H(cx + (Rd + grow) * co, (Rw + grow) * si, y)

    def panel(self, rings, a0, a1, y0, y1, ramp=None, flat=None, darken=0, grow=0.3, sep=False, rim=True, ny=4):
        r = self.vis_range(a0, a1, margin=3)
        if not r or r[1] - r[0] < 5:
            return False
        A = np.linspace(r[0], r[1], 9)
        ys = np.linspace(y0, y1, ny)
        top = [self.surf(rings, a, ys[0], grow) for a in A]
        right = [self.surf(rings, A[-1], y, grow) for y in ys[1:-1]]
        bot = [self.surf(rings, a, ys[-1], grow) for a in A[::-1]]
        left = [self.surf(rings, A[0], y, grow) for y in ys[1:-1][::-1]]
        im, d = self.cv.new()
        poly(d, top + right + bot + left)
        self.cv.add(im, ramp, flat=flat, darken=darken, sep=sep, rim=rim)
        return True

    def band(self, rings, y, a0=-180, a1=180, ramp=None, flat=None, grow=0.4, width=1, overlay=None):
        r = self.vis_range(a0, a1, margin=2)
        if not r:
            return
        im, d = self.cv.new()
        d.line([P(*self.surf(rings, a, y, grow)) for a in np.linspace(r[0], r[1], 13)], fill=1, width=width)
        if overlay:
            self.cv.add_overlay(im, overlay)
        else:
            self.cv.add(im, ramp, flat=flat, rim=False)

    def ridge(self, rings, a, y0, y1, ramp=None, flat=None, grow=0.4):
        if not self.vis(a, 0.1):
            return
        im, d = self.cv.new()
        d.line([P(*self.surf(rings, a, y, grow)) for y in np.linspace(y0, y1, 7)], fill=1, width=1)
        self.cv.add(im, ramp, flat=flat, rim=False)

    def dots(self, rings, pts, flat=DARK, grow=0.4, overlay=None, size=1):
        im, d = self.cv.new()
        any_ = False
        for a, y in pts:
            if self.vis(a, 0.12):
                x, yy = P(*self.surf(rings, a, y, grow))
                if size > 1:
                    d.rectangle([x, yy, x + size - 1, yy + size - 1], fill=1)
                else:
                    d.point([(x, yy)], fill=1)
                any_ = True
        if not any_:
            return
        if overlay:
            self.cv.add_overlay(im, overlay)
        else:
            self.cv.add(im, None, flat=flat, rim=False)

    def slit(self, rings, y0, y1, a0=-56, a1=56):
        self.panel(rings, a0, a1, y0, y1, flat=DARK, grow=0.45, rim=False, ny=2)

    # ---- flat shapes laid in a plane ----
    def sag(self, pts, r=0.0):
        """side-view head-space polygon at lateral r (sagittal plane)"""
        return [self.H(x, r, y) for x, y in pts]

    def cor(self, pts, side=1, x=0.0, back=0.0):
        """shape given as (out, y): laid across the head toward `side`, `back` sweeping it backward"""
        return [self.H(x - o * back, side * o, y) for o, y in pts]

    def depth_of(self, pts3):
        return sum(self.Hd(*q) for q in pts3) / len(pts3)


def _fill(d, pts):
    from iso import hull
    h = hull(pts)
    if len(h) >= 3:
        poly(d, h)


# ------------------------------------------------------------------------------------------------- draw
def draw_head(R, cv, c, ang, pose):
    h = Head(R, cv, c, ang)
    s = R.s
    behind, front = [], []

    def put(depth, fn):
        (behind if depth < 0 else front).append(fn)

    _halo(h, put)
    _plume_and_crest(h, put)
    for fn in behind:
        fn()
    eyes = _HELMS.get(s.helm, _great)(h, put)
    for fn in front:
        fn()
    if s.eyes and eyes:
        rings, pts = eyes
        h.dots(rings, pts, overlay=GLOW[s.eyes][1], grow=0.5)
    if s.crown:
        _crown(h)


def _halo(h: Head, put):
    s, S = h.s, h.S
    if not s.halo:
        return
    g = GLOW[s.halo]
    R = h.R
    a = h.side(-4.5, -3)
    xf = R.face_plane(a, 0)
    at = lambda dx, dy: xf((a[0] + dx * S, a[1] + dy * S))
    cv = h.cv
    # behind the head (a halo floats behind the back of the head: in the back view it is in front)
    dep = -1 if R.front else 1

    def draw():
        if s.halo_shape == 'sun':
            # halo_back: a wide thin ring round the whole head with four long ticks, hidden by the head
            # in the front view (it stands behind it)
            hb = s.halo_back
            lay = cv.add_underlay if hb else cv.add_overlay
            ox, oy, hr = (0.0, 2.5, 10.5) if hb else (0, 0, 7)
            im, d = cv.new()
            for i in range(12):
                if hb and i % 3:
                    continue
                t = i * math.pi / 6
                r0 = hr + 1.5 if hb else 6
                r1 = hr + 4.5 if hb else (12 if i % 2 else 9.5)
                d.line([P(*at(ox + r0 * math.cos(t), oy + r0 * math.sin(t))), P(*at(ox + r1 * math.cos(t), oy + r1 * math.sin(t)))], fill=1, width=1)
            lay(im, g[0])
            im, d = cv.new()
            ring = [at(ox + hr * math.cos(t), oy + hr * math.sin(t)) for t in [i * math.pi / 12 for i in range(25)]]
            d.line([P(*q) for q in ring], fill=1, width=1)
            lay(im, g[1])
        elif s.halo_shape == 'moon':
            im, d = cv.new()
            outer = [at(9 * math.cos(t), 9 * math.sin(t)) for t in [math.pi * (0.55 + i * 0.05) for i in range(19)]]
            inner = [at(1.5 + 7 * math.cos(t), -2 + 7 * math.sin(t)) for t in [math.pi * (1.45 - i * 0.05) for i in range(19)]]
            d.polygon([P(*q) for q in outer + inner], fill=1)
            cv.add(im, None, flat=g[1])
            im, d = cv.new()
            d.line([P(*q) for q in outer], fill=1, width=1)
            cv.add_overlay(im, g[2])
        else:
            im, d = cv.new()
            ring = [at(9.5 * math.cos(t), 9.5 * math.sin(t)) for t in [i * math.pi / 12 for i in range(25)]]
            d.line([P(*q) for q in ring], fill=1, width=max(1, int(1.4 * S)))
            for i in range(0, 24, 3):
                t = i * math.pi / 12
                d.line([P(*at(9.5 * math.cos(t), 9.5 * math.sin(t))), P(*at(11.5 * math.cos(t + 0.15), 11.5 * math.sin(t + 0.15)))], fill=1, width=1)
            cv.add(im, None, flat=g[0])
            im, d = cv.new()
            for q in ring[::2]:
                d.point(P(*q), fill=1)
            cv.add_overlay(im, g[1])
    put(dep, draw)


def _plume_and_crest(h: Head, put):
    s, S, cv = h.s, h.S, h.cv
    if s.plume and s.helm in ('great', 'horned', 'winged', 'thorn', 'kettle', 'bucket', 'armet', 'crest', 'block'):
        pts = PLUMES[s.plume_shape]

        def draw():
            im, d = cv.new(); poly(d, h.sag(pts)); cv.add(im, RAMPS[s.plume])
            if s.plume_shape == 'up':
                im, d = cv.new()
                for a, b in (((-3, -9), (-6, -12)), ((-5, -7), (-9, -10))):
                    d.line([P(*q) for q in h.sag([a, b])], fill=1, width=1)
                cv.add(im, None, flat=RAMPS[s.plume][1])
        put(h.depth_of([(x, 0, y) for x, y in pts]), draw)
    if s.helm == 'crest' and s.crest:
        tris = CRESTS[s.crest]

        def draw():
            im, d = cv.new()
            for a, b, t in tris:
                poly(d, h.sag([a, t, b]))
            cv.add(im, RAMPS[s.crest_ramp or s.armor], sep=True)
        put(h.depth_of([(x, 0, y) for tri in tris for x, y in tri]), draw)


def _crown(h: Head):
    s, S, cv = h.s, h.S, h.cv
    rings = [(-7.6, 5.0, 5.2, 0.0), (-6.0, 5.2, 5.4, 0.0)]
    h.shell(rings, RAMPS['gold_lt'], sep=True)
    im, d = cv.new()
    for i in range(10):
        a = i * 36
        if not h.vis(a, -0.1):
            continue
        b0, b1 = h.surf(rings, a - 10, -7.4, 0.1), h.surf(rings, a + 10, -7.4, 0.1)
        tip = h.surf(rings, a, -7.4 - (4.5 if i % 2 == 0 else 2.5), 0.4)
        poly(d, [b0, tip, b1])
    cv.add(im, RAMPS['gold_lt'], sep=True)
    if h.vis(0, 0.2):
        im, d = cv.new(); d.point(P(*h.surf(rings, 0, -6.8, 0.5)), fill=1); cv.add_overlay(im, GLOW['red'][1])


# ------------------------------------------------------------------------------------------------- helms
def _great(h: Head, put):
    s = h.s
    ra = RAMPS[s.helm_ramp or s.armor]
    tr = RAMPS[s.trim]
    cv = h.cv
    rings = GREAT
    if s.helm == 'winged':
        wing = [(-2, -4), (-6, -12), (-13, -14), (-10, -10), (-14, -9), (-10, -6), (-13, -4), (-7, -1)]
        for side in (-1, 1):
            pts3 = [(x * 0.5, side * (4.5 - x * 0.75), y) for x, y in wing]
            if h.depth_of(pts3) < 0:
                im, d = cv.new(); poly(d, [h.H(*q) for q in pts3]); cv.add(im, RAMPS['white'], darken=1)
    if s.helm == 'horned':
        _horns(h, -1)
    h.shell(rings, ra)
    h.panel(rings, -60, 60, -6.3, 6.5, ramp=ra, grow=0.05) if False else None
    h.band(rings, 0.6, 100, 260, ramp=tr)
    h.ridge(rings, 0, -7.0, -1.9, ramp=tr)
    h.ridge(rings, 0, -0.3, 6.2, flat=ra[1])
    h.slit(rings, -1.8, -0.5)
    h.dots(rings, [(14, 3), (32, 3), (-14, 3), (-32, 3)])
    if s.helm == 'horned':
        _horns(h, 1)
    if s.helm == 'thorn':
        im, d = cv.new()
        for a in range(-165, 180, 45):
            if not h.vis(a, -0.25):
                continue
            b0, b1 = h.surf(rings, a - 12, -6.6, 0), h.surf(rings, a + 12, -6.6, 0)
            t = h.surf(rings, a, -12.5, 2.0)
            poly(d, [b0, t, b1])
        cv.add(im, RAMPS['thorn'])
    if s.helm == 'winged':
        wing = [(-2, -4), (-6, -12), (-13, -14), (-10, -10), (-14, -9), (-10, -6), (-13, -4), (-7, -1)]
        for side in (-1, 1):
            pts3 = [(x * 0.5, side * (4.5 - x * 0.75), y) for x, y in wing]
            if h.depth_of(pts3) >= 0:
                im, d = cv.new(); poly(d, [h.H(*q) for q in pts3]); cv.add(im, RAMPS['white'], sep=True)
    return rings, [(-17, -1.2), (17, -1.2)]


def _horns(h: Head, which):
    """horned great helm: a horn from each side of the dome, curving out and up (far one first)"""
    cv = h.cv
    shape = [(4.5, -3.5), (5.8, -6.5), (8.5, -9), (10, -13), (9.5, -17), (8, -12.5), (6, -9.5), (4, -7)]
    for side in (-1, 1):
        pts3 = [(0.5, side * o, y) for o, y in shape]
        dep = h.depth_of(pts3)
        if (dep < 0) == (which < 0):
            im, d = cv.new(); poly(d, [h.H(*q) for q in pts3])
            cv.add(im, RAMPS[h.s.helm_horns or 'bone'], darken=1 if dep < 0 else 0, sep=dep >= 0)


def _bucket(h: Head, put):
    s = h.s
    ra = RAMPS[s.helm_ramp or s.armor]
    tr = RAMPS[s.trim]
    rings = BUCKET
    h.shell(rings, ra)
    h.band(rings, -6.2, ramp=tr)
    h.ridge(rings, 0, -5.4, 6.4, ramp=tr)
    h.slit(rings, -2.7, -1.4, -60, 60)
    h.dots(rings, [(18, 2), (34, 2), (18, 4), (34, 4), (-18, 2), (-34, 2), (-18, 4), (-34, 4)])
    return rings, [(-18, -2), (18, -2)]


def _armet(h: Head, put):
    s = h.s
    ra = RAMPS[s.helm_ramp or s.armor]
    tr = RAMPS[s.trim]
    rings = DOME
    visor = [(9, 0, 1), (7.4, 1.8, -0.5), (7.4, -1.8, -0.5), (7.4, 1.9, 3), (7.4, -1.9, 3), (5.8, 0, 5)] + \
            [(6.6 * math.cos(math.radians(a)) + 0.2, 6.2 * math.sin(math.radians(a)), y) for a in (-40, 40) for y in (-2, 3)]
    h.shell(rings, ra, clouds=[visor])
    h.ridge(rings, 0, -8.2, -2.6, ramp=tr)
    h.band(rings, 2.0, 95, 265, ramp=tr)
    # the visor's pointed front: a darker lower lame under the slit
    vis = h.vis_range(-60, 60)
    h.slit(rings, -2.6, -1.4, -55, 55)
    if s.tslit:
        # T visor: a taller eye slit, a slot down the face and a low gilded comb over the crown
        h.ridge(rings, 0, -1.4, 4.6, flat=DARK, grow=0.5)
        comb = [(x, 0.0, y) for x, y in ((-6, -6), (-4, -10), (-1, -12), (3, -11), (5, -8), (4, -6))]
        im, d = h.cv.new(); poly(d, [h.H(*q) for q in comb]); h.cv.add(im, tr, sep=True)
    if s.grill:
        h.dots(rings, [(12, 1), (-12, 1), (12, 3), (-12, 3), (26, 2), (-26, 2)], grow=0.9)
    return rings, [(-16, -2), (16, -2)]


def _block(h: Head, put):
    s = h.s
    ra = RAMPS[s.helm_ramp or s.armor]
    tr = RAMPS[s.trim]
    rings = [(-6.3, 6.0, 6.5, 0.3, 1), (0, 6.2, 6.8, 0.3, 1), (7, 6.0, 6.6, 0.3, 1)]
    blocks = []
    for x0_, x1_, top in ((-4, 0, -9), (1, 5, -11)):
        blocks.append([(x, r, y) for x in (x0_, x1_) for r in (-2.6, 2.6) for y in (top, -6)])
    h.shell(rings, ra, clouds=blocks)
    h.band(rings, -5.2, ramp=tr)
    h.ridge(rings, 28, -4.2, 6.2, ramp=tr)
    h.ridge(rings, -28, -4.2, 6.2, ramp=tr)
    if h.vis(0, 0.1):
        im, d = h.cv.new()
        d.line([P(*h.surf(rings, 0, y, 0.45)) for y in (-3, 5)], fill=1, width=max(1, int(1.4 * h.S)))
        r = h.vis_range(-35, 35)
        if r:
            d.line([P(*h.surf(rings, a, -1, 0.45)) for a in np.linspace(r[0], r[1], 7)], fill=1, width=1)
        h.cv.add(im, None, flat=DARK, rim=False)
    return rings, [(-12, -1), (12, -1)]


def _open_face(h: Head, rings, a=48, y0=-2.2, y1=6.0, ramp=None, darken=0):
    s = h.s
    fr = ramp or RAMPS[s.face or 'skin']
    ok = h.panel(rings, -a, a, y0, y1, ramp=fr, darken=darken, grow=0.35, sep=True)
    return ok


def _kettle(h: Head, put):
    s = h.s
    ra = RAMPS[s.helm_ramp or s.armor]
    tr = RAMPS[s.trim]
    h.shell(COIF, ra)
    _open_face(h, FACE, 46, -2.4, 5.6)
    h.dots(FACE, [(-20, 0), (20, 0)], grow=0.5)
    dome = [(-10, 1.6, 1.6, 0), (-8.6, 4.0, 4.0, 0), (-5.2, 5.4, 5.5, 0), (-3, 5.5, 5.6, 0)]
    h.shell(dome, ra)
    h.ridge(dome, 0, -9.6, -3.6, ramp=tr)
    h.ridge(dome, 180, -9.6, -3.6, ramp=tr)
    brim = [(-3.2, 8.0, 8.0, 0.0), (-2.2, 8.3, 8.3, 0.0)]
    h.shell(brim, ra, sep=True)
    return None


def _hood(h: Head, put):
    s = h.s
    cv = h.cv
    cl = RAMPS[s.hood or s.cloth or 'forest']
    rings = HOOD
    clouds = [[(-1, 0, -10.6), (-3, 1.5, -8), (-3, -1.5, -8), (1, 0, -8)]] if s.face else []
    if s.helm == 'mage':
        tip = [(-3, -7), (-8, -13), (-13, -12), (-7, -6)]
        if h.depth_of([(x, 0, y) for x, y in tip]) < 0:
            im, d = cv.new(); poly(d, h.sag(tip)); cv.add(im, RAMPS[s.cloth or 'navy'])
    h.shell(rings, cl, clouds=clouds)
    # the opening, deep in the hood's shadow
    if s.face:
        _open_face(h, FACE, 40, -3.0, 4.6)
        h.band(FACE, -2.6, -40, 40, flat=RAMPS[s.face][0], grow=0.5)
        h.dots(FACE, [(-16, -0.4), (16, -0.4)], grow=0.5)
        eyes = None
    else:
        h.panel(FACE, -42, 42, -3.4, 4.8, flat='#120c18', grow=0.4, rim=False)
        eyes = (FACE, [(-15, -1), (15, -1)])
    if not h.R.front:
        # the hood's back seam
        h.ridge(rings, 180, -8, 4, flat=cl[1])
    if s.helm == 'mage':
        tip = [(-3, -7), (-8, -13), (-13, -12), (-7, -6)]
        if h.depth_of([(x, 0, y) for x, y in tip]) >= 0:
            im, d = cv.new(); poly(d, h.sag(tip)); cv.add(im, RAMPS[s.cloth or 'navy'], sep=True)
    return eyes


HAIRCAP = [(-7.8, 3.0, 3.2, -0.4), (-6.2, 5.5, 5.7, -0.3), (-2, 6.5, 6.7, -0.4), (3, 6.3, 6.1, -1.0), (6.5, 5.0, 4.6, -1.4)]
HAIRFALL = [(3, 6.0, 3.4, -3.2), (9, 6.2, 3.0, -4.2), (15, 5.6, 2.6, -4.8), (21, 4.4, 2.0, -5.2), (23.5, 2.6, 1.4, -5.2)]


def hair_fall(R, cv, c, ang):
    """long hair down the back (helm='hair'): drawn under the torso in the front view, over it in the back view"""
    h = Head(R, cv, c, ang)
    hr = RAMPS[h.s.hair or 'white_w']
    h.shell(HAIRFALL, hr, darken=1 if R.front else 0)
    if not R.front:
        for a in (150, 180, 210):
            h.ridge(HAIRFALL, a, 4, 21, flat=hr[1], grow=0.2)


def _hair(h: Head, put):
    s = h.s
    hr = RAMPS[s.hair or 'white_w']
    h.shell(HAIRCAP, hr)
    _open_face(h, FACE, 44, -2.6, 6.0)
    if s.blind:
        h.band(FACE, -0.4, -60, 60, ramp=RAMPS[s.blind], grow=0.6, width=2)
    else:
        h.dots(FACE, [(-18, 0), (18, 0)], grow=0.5)
    h.band(HAIRCAP, -2.9, -50, 50, flat=hr[1], grow=0.3)   # fringe shadow
    if s.laurel:
        h.band(HAIRCAP, -4.2, flat=RAMPS[s.trim][2], grow=0.5)
        h.dots(HAIRCAP, [(a, -5.6) for a in range(-150, 181, 30)], flat=RAMPS[s.trim][3], grow=0.7)
    return None


def _hat(h: Head, put):
    s = h.s
    cv = h.cv
    fr = RAMPS[s.face or 'skin']
    h.shell(FACE, fr)
    if s.helm == 'hat':
        h.panel(FACE, 95, 265, -4, 5.6, ramp=RAMPS[s.plume or 'cloth_dk'], grow=0.5, rim=False)
        h.dots(FACE, [(-18, -1.2), (18, -1.2)], grow=0.5)
        crown = [(-12.5, 2.6, 2.6, 0), (-11, 4.2, 4.3, 0), (-5.4, 4.8, 4.9, 0)]
        hc = RAMPS[s.hood or s.cloth or 'cloth_dk']
        h.shell(crown, hc)
        h.band(crown, -6.6, flat=RAMPS[s.trim][2], grow=0.3, width=max(1, int(1.2 * h.S)))
        brim = [(-5.9, 10.8, 11.0, 0.5), (-5.0, 10.8, 11.0, 0.5)]
        h.shell(brim, hc, sep=True)
        return None
    # bandana: beard, knotted cloth, brass goggles on the brow
    h.dots(FACE, [(-18, -1), (18, -1)], grow=0.5)
    beard = RAMPS[s.plume or 'rust']
    h.panel(FACE, -68, 68, 1.4, 6.4, ramp=beard, grow=0.7, sep=True)
    if h.vis(0, 0.1):
        im, d = cv.new(); poly(d, [h.surf(FACE, -30, 5, 0.6), h.surf(FACE, 30, 5, 0.6), h.H(4.5, 0, 9)]); cv.add(im, beard)
    cap = [(-9.6, 2.4, 2.4, 0), (-8, 5.0, 5.2, 0), (-4.2, 5.7, 6.0, 0.3), (-2.4, 5.8, 6.1, 0.4)]
    cc = RAMPS[s.hood or s.cloth or 'rust_cl']
    h.shell(cap, cc)
    knot = [(-6, -4), (-11, -2), (-10, 1), (-7, -1)]
    im, d = cv.new(); poly(d, h.sag(knot)); cv.add(im, cc, darken=0 if not h.R.front else 1, sep=True)
    im, d = cv.new()
    gs = []
    for a in (-22, 22):
        if h.vis(a, 0.1):
            q = h.surf(FACE, a, -4.6, 1.0)
            disc(d, q, 1.5 * h.S)
            gs.append(q)
    if gs:
        cv.add(im, RAMPS['bronze'], rim=False)
        im, d = cv.new()
        for q in gs:
            d.point(P(*q), fill=1)
        cv.add_overlay(im, GLOW['cyan'][2])
    return None


def _kabuto(h: Head, put):
    s = h.s
    cv = h.cv
    ra = RAMPS[s.helm_ramp or s.armor]
    fr = RAMPS[s.mask] if s.mask else RAMPS[s.face or 'skin']
    shikoro = [(-3.6, 6.4, 5.8, -0.9), (0.5, 8.6, 6.8, -1.8), (4.6, 10.0, 7.2, -2.6)]
    h.shell(COIF, RAMPS[s.cloth or 'cloth_dk'], darken=1)
    h.shell(shikoro, ra, darken=0 if not h.R.front else 1)
    if not h.R.front:
        for y in (0.8, 3.0):
            h.band(shikoro, y, 60, 300, ramp=RAMPS[s.trim], grow=0.2)
    _open_face(h, FACE, 46, -2.2, 6.0, ramp=fr)
    if s.mask:
        im, d = cv.new()
        r = h.vis_range(-28, 28)
        if r:
            d.line([P(*h.surf(FACE, a, 3.6, 0.6)) for a in np.linspace(r[0], r[1], 5)], fill=1, width=1)
            d.line([P(*h.surf(FACE, a, 1.8 + abs(a) / 30, 0.6)) for a in np.linspace(r[0], r[1], 5)], fill=1, width=1)
            cv.add(im, None, flat=DARK, rim=False)
    h.dots(FACE, [(-20, 0), (20, 0)], grow=0.5)
    bowl = [(-10.6, 1.8, 1.8, -0.5), (-9.2, 4.4, 4.6, -0.3), (-6.2, 6.0, 6.2, 0.0), (-3.0, 6.4, 6.6, 0.3)]
    h.shell(bowl, ra)
    for a in (-60, -30, 0, 30, 60, 150, 180, 210):
        h.ridge(bowl, a, -10, -3.4, flat=ra[1], grow=0.3)
    brim = [(-3.1, 7.4, 7.8, 0.8), (-2.2, 7.6, 8.0, 0.8)]
    h.shell(brim, ra, sep=True)
    if s.maedate:
        fx = 4.6
        im, d = cv.new()
        if s.maedate == 'crescent':
            arc = [(6.5 * math.sin(math.radians(t)), -10.2 - 4.5 * math.sin(math.radians(t)) ** 2) for t in range(-90, 91, 15)]
            pts = [h.H(fx, o, y) for o, y in arc]
            d.line([P(*q) for q in pts], fill=1, width=max(1, int(1.6 * h.S)))
            d.line([P(*h.H(fx, 0, -9)), P(*h.H(fx, 0, -10.6))], fill=1, width=1)
        elif s.maedate == 'antler':
            for k in (-1, 1):
                pts = [h.H(fx, k * o, y) for o, y in ((1, -9), (4, -14), (6, -18))]
                d.line([P(*q) for q in pts], fill=1, width=max(1, int(1.4 * h.S)))
                d.line([P(*h.H(fx, k * 4, -14)), P(*h.H(fx, k * 1.5, -17))], fill=1, width=1)
        elif s.maedate == 'horns':
            for k in (-1, 1):
                poly(d, [h.H(fx, k * o, y) for o, y in ((1, -9), (4, -14), (6, -17), (4.5, -12.5), (3, -8.5))])
        cv.add(im, RAMPS['gold_lt' if s.maedate != 'horns' else (s.horns or 'bone')], sep=True)
    return (FACE, [(-20, 0), (20, 0)]) if s.mask else None


def _kasa(h: Head, put):
    s = h.s
    cv = h.cv
    h.shell(COIF, RAMPS[s.hood or s.cloth or 'cloth_dk'])
    _open_face(h, FACE, 44, -1.6, 6.0, darken=1)
    h.dots(FACE, [(-18, 1), (18, 1)], grow=0.5)
    cone = [(-10, 0.8, 0.8, 0), (-1.4, 11.6, 11.6, 0), (-0.7, 11.8, 11.8, 0)]
    h.shell(cone, RAMPS['ochre'])
    im, d = cv.new()
    apex = h.H(0, 0, -9.6)
    for a in range(-180, 180, 40):
        if h.vis(a, -0.3):
            d.line([P(*apex), P(*h.surf(cone, a, -1.6, -0.6))], fill=1, width=1)
    cv.add(im, RAMPS['ochre'], darken=1, rim=False)
    return None


def _drake(h: Head, put):
    s = h.s
    cv = h.cv
    ra = RAMPS[s.helm_ramp or s.armor]
    tr = RAMPS[s.trim]
    k = 0.88
    rings = _scale(DOME, k, 0.5)
    muzzle = [(9.4 * k, 0, 0.6), (8.4 * k, 1.9, 0.2), (8.4 * k, -1.9, 0.2), (7.2 * k, 2.0, 3.0), (7.2 * k, -2.0, 3.0),
              (5.6 * k, 0, 5.2)] + [(5.2, r, y) for r in (-4.2, 4.2) for y in (-2.5, 3)]
    fins = [((-6, -2), (-6, 2), (-11, -1)), ((-6, 2), (-5, 5), (-10, 5))]
    horns = HORNS[s.horn_shape] if s.horns else None

    def side_parts(which):
        for side in (-1, 1):
            r = side * 4.6
            tri3 = [(x * k, r, y * k + 0.5) for tri in fins for x, y in tri]
            dep = h.depth_of(tri3)
            if (dep < 0) == (which < 0):
                im, d = cv.new()
                for tri in fins:
                    poly(d, [h.H(x * k, r, y * k + 0.5) for x, y in tri])
                cv.add(im, RAMPS[s.crest_ramp or s.trim], darken=1 if dep < 0 else 0, sep=dep >= 0)
            if horns:
                r = side * 3.4
                h3 = [(x * k, r, y * k + 0.5) for x, y in horns]
                dep = h.depth_of(h3)
                if (dep < 0) == (which < 0):
                    im, d = cv.new(); poly(d, [h.H(*q) for q in h3])
                    cv.add(im, RAMPS[s.horns], darken=1 if dep < 0 else 0, sep=dep >= 0)
    side_parts(-1)
    h.shell(rings, ra, clouds=[muzzle])
    h.ridge(rings, 0, -7.0, -2.6, ramp=tr)
    h.band(rings, 3.0, 95, 265, ramp=tr)
    h.slit(rings, -2.4, -1.3, -50, 50)
    h.dots(rings, [(10, 2.2), (-10, 2.2)], grow=1.6)
    side_parts(1)
    return rings, [(-14, -1.9), (14, -1.9)]


def _beast(h: Head, put):
    s = h.s
    cv = h.cv
    kind = s.beast
    ra = RAMPS[s.helm_ramp or s.armor]
    tr = RAMPS[s.trim]
    fur = RAMPS[s.crest_ramp or s.trim]
    k = 0.88
    rings = _scale(DOME, k, 0.5)
    snout = {'wolf': 11.5, 'tiger': 10, 'bear': 9.5, 'lion': 10, 'eagle': 8, 'cobra': 9}[kind]
    muz = [(snout * k, 0, 0.0), (snout * k - 0.6, 2.0, 0.4), (snout * k - 0.6, -2.0, 0.4), (snout * k - 0.8, 0, 2.4),
           (6.0, 2.6, 4.0), (6.0, -2.6, 4.0)] + [(5.2, r, y) for r in (-4.2, 4.2) for y in (-2.5, 3)]
    if kind == 'lion':
        mane = [(-12.5, 3.5, 3.0, -3.2), (-8, 8.6, 6.4, -3.0), (0, 10.2, 7.0, -3.4), (7.5, 8.8, 6.0, -3.6), (11.5, 4.5, 3.4, -3.2)]
        h.shell(mane, fur)
        im, d = cv.new()
        for a in (-150, -100, -60, 60, 100, 150, 180):
            if h.vis(a, 0.1):
                d.line([P(*h.surf(mane, a, -4, 0.2)), P(*h.surf(mane, a, 3, 0.4))], fill=1, width=1)
        cv.add(im, None, flat=fur[1], rim=False)
    elif kind == 'cobra':
        hood = [(-11, 2.6, 2.0, -2.4), (-6, 8.6, 2.6, -2.6), (2, 7.8, 2.6, -2.6), (8, 3.6, 2.0, -2.2)]
        h.shell(hood, fur)
        if not h.R.front:
            for y in (-7, -3, 1, 5):
                h.band(hood, y, 120, 240, flat=RAMPS[s.trim][2], grow=0.2)

    def ears(which):
        for side in (-1, 1):
            if kind == 'wolf':
                shp = [(-3, -7), (-1.5, -13), (1, -7.5)]
            elif kind == 'tiger':
                shp = [(-3, -7.5), (-1.5, -11), (0.5, -7.5)]
            elif kind == 'bear':
                shp = [(-4, -8), (-4.5, -10), (-3, -11.5), (-1, -11.5), (0.5, -10), (0, -7.5)]
            elif kind == 'eagle':
                shp = [(-6, -5), (-10, -10), (-7, -6), (-12, -6), (-7, -3), (-11, -1), (-6, 0)]
            else:
                return
            r = side * (3.4 if kind != 'eagle' else 2.6)
            p3 = [(x * k, r, y * k + 0.5) for x, y in shp]
            dep = h.depth_of(p3)
            if (dep < 0) == (which < 0):
                im, d = cv.new(); poly(d, [h.H(*q) for q in p3])
                cv.add(im, fur if kind != 'bear' else ra, darken=1 if dep < 0 else 0, sep=dep >= 0)
    ears(-1)
    h.shell(rings, ra, clouds=[muz])
    if kind == 'eagle':
        beak = [(snout * k + 3, 0, 1.4), (snout * k, 1.6, 0), (snout * k, -1.6, 0), (snout * k - 1, 0, 3.4), (snout * k + 1.5, 0, 3)]
        im, d = cv.new(); poly(d, [h.H(*q) for q in beak]) if False else None
        from iso import hull
        poly(d, hull([h.H(*q) for q in beak]))
        cv.add(im, RAMPS['gold'], sep=True)
    if kind == 'tiger':
        for a in (-35, -15, 15, 35, 160, 200):
            h.ridge(rings, a, -7, -4, flat=DARK, grow=0.4)
    h.ridge(rings, 0, -7.0, -2.8, ramp=tr)
    h.band(rings, 3.0, 95, 265, ramp=tr)
    h.slit(rings, -2.6, -1.5, -50, 50)
    if kind in ('wolf', 'tiger', 'lion', 'bear'):
        h.dots(rings, [(9, 1.2), (-9, 1.2)], grow=(snout - 7) * k)
    ears(1)
    return rings, [(-14, -2.1), (14, -2.1)]


def _sallet(h: Head, put):
    s = h.s
    ra = RAMPS[s.helm_ramp or s.armor]
    rings = DOME[1:]
    tail = [(-9.5, 3.2, 5), (-9.5, -3.2, 5), (-8, 5.2, 3.6), (-8, -5.2, 3.6), (-10, 0, 5.6), (-4, 6, 3), (-4, -6, 3)]
    h.shell(rings[:4], ra, clouds=[tail])
    h.slit(rings, -1.6, -0.5, -56, 56)
    bevor = [(3, 5.6, 5.6, 0.6), (7.6, 4.0, 4.4, 1.0)]
    h.panel(bevor, -75, 75, 3.0, 7.6, ramp=RAMPS['bone'], grow=0.2, sep=True)
    if h.vis(0, 0.05):
        h.shell(bevor, RAMPS['bone'], sep=True) if False else None
    return rings, [(-16, -1), (16, -1)]


def _skull(h: Head, put):
    s = h.s
    cv = h.cv
    rings = [(-6.6, 3.4, 3.4, 0), (-4.2, 5.2, 5.4, 0), (-0.5, 5.5, 5.7, 0), (2, 5.0, 5.3, 0.4)]
    jaw = [(2, 3.6, 4.0, 1.6), (6, 2.8, 3.2, 2.2)]
    h.shell(jaw, RAMPS['bone'], darken=1)
    h.shell(rings, RAMPS['bone'])
    h.dots(rings, [(-26, -2.2), (26, -2.2)], size=2, grow=0.2)
    h.dots(rings, [(0, 1.0)], grow=0.2)
    h.dots(jaw, [(-24, 3.8), (-8, 3.8), (8, 3.8), (24, 3.8)], grow=0.1)
    return rings, [(-26, -1.7), (26, -1.7)]


def _skull_helm(h: Head, put):
    s = h.s
    ra = RAMPS[s.helm_ramp or s.armor]
    jaw = [(1.4, 4.2, 4.4, 1.0), (6, 3.2, 3.6, 1.6)]
    h.shell(jaw, RAMPS['bone'])
    h.dots(jaw, [(-20, 4), (0, 4), (20, 4)], grow=0.2)
    dome = [(-7.4, 3.0, 3.2, -0.5), (-6, 5.2, 5.4, -0.3), (-3, 6.0, 6.4, 0.0), (2, 6.2, 6.6, 0.2)]
    h.shell(dome, ra)
    h.slit(dome, -1.6, -0.4, -56, 56)
    return dome, [(-16, -1), (16, -1)]


def _headless(h: Head, put):
    s = h.s
    cv = h.cv
    ra = RAMPS[s.helm_ramp or s.armor]
    g = GLOW[s.eyes or s.glow or 'red']
    gorget = [(3, 4.0, 4.2, 0), (6.2, 5.2, 5.4, 0)]
    h.shell(gorget, ra, sep=True)
    if h.R.front:
        h.panel(gorget, -180, 180, 3, 3.6, flat=DARK, grow=-0.6, rim=False, ny=2)
    flame = [(-3, 3.5), (-4, -1), (-2, 0.5), (-1, -4), (1, -0.5), (3, -2.5), (3, 3.5)]
    core = [(-1.5, 3.5), (-1, 0.5), (0.5, 1.5), (1.5, 3.5)]
    im, d = cv.new(); poly(d, [h.H(0.5, o, y) for o, y in flame]); cv.add(im, None, flat=g[0])
    im, d = cv.new(); poly(d, [h.H(0.5, o, y) for o, y in core]); cv.add_overlay(im, g[1])
    return None


_HELMS = {
    'great': _great, 'horned': _great, 'winged': _great, 'thorn': _great,
    'bucket': _bucket, 'armet': _armet, 'crest': _armet, 'block': _block, 'kettle': _kettle,
    'hood': _hood, 'mage': _hood, 'hat': _hat, 'bandana': _hat, 'kabuto': _kabuto, 'kasa': _kasa,
    'drake': _drake, 'beast': _beast, 'sallet': _sallet, 'skull': _skull, 'skull_helm': _skull_helm,
    'headless': _headless, 'hair': _hair,
}
