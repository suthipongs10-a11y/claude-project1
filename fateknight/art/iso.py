"""Isometric 3/4 facings for every unit (iso battle arena).

The side rig (rig.py) draws a unit in profile facing right. The iso arena needs two more views, in the usual
iso convention (the game mirrors each for the other diagonal):

    'f'  front  3/4 view, facing the camera toward down-right (SE)   (mirrored in game: SW)
    'b'  back   3/4 view, facing away toward up-right (NE)            (mirrored in game: NW)

Both views reuse the side poses unchanged (anims.py): a pose's side coordinates are the sagittal plane of the
body (v forward, u up); every joint gets a lateral offset w (positive = the unit's right side, which is the near
side of the side view) and the 3-D point is projected with the unit turned `yaw` degrees from the camera:

    screen x = x0 + v sin(yaw) - w cos(yaw)
    screen y = y  + TILT * (v cos(yaw) + w sin(yaw))        (depth toward the camera tips points down)

Body, legs, arms, cape and head are modelled here as simple 3-D volumes (stacks of elliptic rings, hulled) with
the face, visor, chest and belt laid on their surfaces, so the front view shows the visor, chest and both arms
and the back view the back plate, cape and the back of the helm. Flat side-view parts (weapons, shields, wings,
tails, smears, mounts, quadruped beasts) are drawn by the side code itself through a projecting draw proxy
(`XDraw`): every coordinate it draws is mapped into the plane the part lies in, so the pixels stay crisp and
every weapon / shield / wing variant comes for free.
"""
from __future__ import annotations

import math

import numpy as np

from pixel import RAMPS, GLOW, Canvas, P, disc, limb, poly, polar, rot, taper
from rig import (Rig, Spec, SHIELDS, STAFFS, GUNS, TALL, HORNS, CRESTS, PLUMES, HIP_Y, THIGH, SHIN, ANKLE_Y, BUILD,
                 MOUNT_SEAT, DARK, stance)

YAW = {'f': 36.0, 'b': 144.0}
# body width of side-drawn mounts (px at rig scale 1): far legs and the swept flank
MOUNT_W = {'horse': 6.5, 'pegasus': 6.5, 'unicorn': 6.5, 'nightmare': 6.5, 'griffin': 6.5, 'chariot': 7.0,
           'raptor': 5.0, 'mammoth': 10.0, 'serpent': 6.0}
TILT = 0.36


# ----------------------------------------------------------------------------------------------- geometry
def hull(pts):
    """convex hull (monotone chain), counter-clockwise"""
    pts = sorted(set((round(x, 3), round(y, 3)) for x, y in pts))
    if len(pts) <= 2:
        return pts

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, hi = [], []
    for p in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], p) <= 0:
            lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(hi) >= 2 and cross(hi[-2], hi[-1], p) <= 0:
            hi.pop()
        hi.append(p)
    return lo[:-1] + hi[:-1]


def fill_hull(d, pts):
    h = hull(pts)
    if len(h) >= 3:
        poly(d, h)
    elif h:
        d.line([P(*q) for q in h] + [P(*h[0])], fill=1, width=1)


def _flat(xy):
    """PIL coordinate lists: [(x, y), ...] or [x0, y0, x1, y1, ...] -> [(x, y), ...]"""
    if isinstance(xy, tuple) and len(xy) == 2 and not isinstance(xy[0], (tuple, list)):
        return [xy]
    xy = list(xy)
    if xy and not isinstance(xy[0], (tuple, list)):
        return [(xy[i], xy[i + 1]) for i in range(0, len(xy), 2)]
    return [tuple(q) for q in xy]


class XDraw:
    """ImageDraw proxy that maps every coordinate through `xf` before drawing (side-drawn parts laid into a
    projected plane). Widths and radii are kept: the pixels stay crisp."""

    def __init__(self, d, xf):
        self.d, self.xf = d, xf

    def _m(self, xy):
        return [P(*self.xf(q)) for q in _flat(xy)]

    def line(self, xy, fill=None, width=0, joint=None):
        self.d.line(self._m(xy), fill=fill, width=width)

    def polygon(self, xy, fill=None, outline=None, width=1):
        self.d.polygon(self._m(xy), fill=fill, outline=outline)

    def point(self, xy, fill=None):
        self.d.point(self._m(xy), fill=fill)

    def ellipse(self, xy, fill=None, outline=None, width=1):
        (a, b), (c, e) = _flat(xy)
        cx, cy = self.xf(((a + c) / 2, (b + e) / 2))
        rx, ry = (c - a) / 2, (e - b) / 2
        self.d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=fill, outline=outline, width=width)

    def rectangle(self, xy, fill=None, outline=None, width=1):
        (a, b), (c, e) = _flat(xy)
        if c - a <= 2 and e - b <= 2:   # pixel dots stay dots
            x, y = P(*self.xf((a, b)))
            self.d.rectangle([x, y, x + (c - a), y + (e - b)], fill=fill, outline=outline)
            return
        self.d.polygon(self._m([(a, b), (c, b), (c, e), (a, e)]), fill=fill if fill is not None else None, outline=outline)


def _shift(m: np.ndarray, dx: int, dy: int) -> np.ndarray:
    out = np.zeros_like(m)
    h, w = m.shape
    xs, xd = (slice(0, w - dx), slice(dx, w)) if dx >= 0 else (slice(-dx, w), slice(0, w + dx))
    ys, yd = (slice(0, h - dy), slice(dy, h)) if dy >= 0 else (slice(-dy, h), slice(0, h + dy))
    out[yd, xd] = m[ys, xs]
    return out


class ProjCanvas(Canvas):
    """Canvas whose draw handles project (cv.xf). For side-drawn creatures (mounts, beasts): parts added with
    darken (the far legs / far wing of the side view) are pushed across the body by cv.far = (dx, dy), and with
    cv.extrude = (dx, dy) every solid near-side part is swept across the body's width (one shade down) at
    render time, so a profile drawing reads as a body with volume."""

    def __init__(self, w, h, band=False, rimc=None):
        super().__init__(w, h, band, rimc)
        self.xf = None
        self.far = None
        self.extrude = None
        self.group_far = False     # parts added while set belong to the far group (drawn before the body)
        self.no_eyes = False
        self.eye_px = 6
        self.no_extrude = False

    def new(self):
        im, d = super().new()
        return im, (XDraw(d, self.xf) if self.xf else d)

    def add(self, im, ramp=None, flat=None, darken=0, rim=True, sep=False):
        m = np.array(im, dtype=bool)
        far = self.group_far
        if self.far and darken and not self.group_far:
            m = _shift(m, *self.far)
            far = True
        if m.any():
            from pixel import Part
            p = Part(m, ramp, flat, darken, rim, sep, self.band and ramp is not None and rim,
                     self.tex if ramp is not None else None)
            p.far = far
            p.noext = self.no_extrude
            self.parts.append(p)



    def render(self, outline=True, rim_light=True):
        if self.no_eyes:
            # facing away: the eye lights (tiny overlays) are on the hidden side of the head
            self.overlay = [(m, c) for m, c in self.overlay if m.sum() > self.eye_px]
        if self.extrude:
            self.parts = _extrude(self.parts, *self.extrude)
        return super().render(outline, rim_light)


def _extrude(parts, dx, dy):
    """far-group parts, then every solid near part swept across the body (one shade down), then the near parts"""
    from pixel import Part
    n = max(abs(dx), abs(dy)) + 1
    far = [p for p in parts if getattr(p, 'far', False)]
    main = [p for p in parts if not getattr(p, 'far', False)]
    sweeps = []
    for p in main:
        if p.ramp is None or not p.rim or p.darken or p.mask.sum() < 24 or getattr(p, 'noext', False):
            continue
        core = p.mask.copy()
        for _ in range(2):      # thin limbs (legs, tails) are not swept: they stay legs, not slabs
            core = core & _shift(core, 1, 0) & _shift(core, -1, 0) & _shift(core, 0, 1) & _shift(core, 0, -1)
        if core.sum() < 0.3 * p.mask.sum():
            continue
        m = np.zeros_like(p.mask)
        for i in range(1, n):
            t = i / (n - 1)
            m |= _shift(p.mask, int(round(dx * t)), int(round(dy * t)))
        sweeps.append(Part(m, p.ramp, None, 1, True, False, p.band, p.tex))
    return far + sweeps + main


# ----------------------------------------------------------------------------------------------- the rig
def _lerp(a, b, t):
    return a + (b - a) * t


def _ring_at(rings, y):
    """(Rw, Rd, cx) of a ring stack at height y (rings sorted by y)"""
    if y <= rings[0][0]:
        return rings[0][1:]
    for r0, r1 in zip(rings, rings[1:]):
        if y <= r1[0]:
            t = (y - r0[0]) / max(1e-6, r1[0] - r0[0])
            return tuple(_lerp(a, b, t) for a, b in zip(r0[1:], r1[1:]))
    return rings[-1][1:]


# torso cross-sections in torso-local units: (u up from the hip, half width, half depth, centre forward)
TORSO = [(-1, 5.0, 3.9, -0.3), (3, 4.5, 3.8, 0.0), (7, 5.7, 4.3, 0.4), (10.5, 6.5, 4.5, 0.6),
         (13, 6.7, 4.1, 0.2), (15, 5.0, 3.2, -0.4), (16, 2.8, 2.4, -0.4)]
TORSO_SLEEK = [(-1, 4.6, 3.6, -0.3), (3, 3.9, 3.4, 0.0), (7, 5.6, 4.1, 0.4), (10.5, 7.2, 4.6, 0.6),
               (13, 7.4, 4.2, 0.2), (15, 5.2, 3.2, -0.4), (16, 2.8, 2.4, -0.4)]


class IsoRig(Rig):
    def __init__(self, spec: Spec, facing: str, S: float = 1.0, cell: int = 96,
                 x0: float | None = None, y0: float | None = None):
        super().__init__(spec, S, cell, x0 if x0 is not None else cell * 0.5, y0)
        self.facing = facing
        th = math.radians(YAW[facing])
        self.sn, self.cs = math.sin(th), math.cos(th)
        self.front = facing == 'f'

    # ---- projection -----------------------------------------------------------------------------------
    def pj(self, p, w=0.0):
        """side-view point p (pixels) with lateral offset w (pixels, + = the unit's right) -> screen"""
        v = p[0] - self.x0
        return (getattr(self, 'xc', self.x0) + v * self.sn - w * self.cs, p[1] + TILT * (v * self.cs + w * self.sn))

    def dp(self, p, w=0.0):
        """depth toward the camera"""
        return (p[0] - self.x0) * self.cs + w * self.sn

    def plane(self, a, w0, hv=1.0, hw=0.0):
        """xf laying a side-drawn shape (anchored at side point a) into the vertical plane through a at lateral
        w0 whose horizontal axis is the body direction (hv forward, hw right)"""
        def xf(q):
            dx = q[0] - a[0]
            return self.pj((a[0] + dx * hv, q[1]), w0 + dx * hw)
        return xf

    def face_plane(self, a, w0):
        """a plane turned mostly toward the camera (shields, halos): its horizontal axis runs across the view"""
        k = 1 if self.front else -1
        return self.plane(a, w0, 0.38, -0.92 * k)

    def vis(self, a_deg, margin=0.0):
        """is a surface direction (azimuth: 0 forward, +90 the unit's right) turned toward the camera?"""
        a = math.radians(a_deg)
        return math.cos(a) * self.cs + math.sin(a) * self.sn > margin

    def vis_range(self, a0, a1, margin=4.0):
        """the part of an azimuth range [a0, a1] (deg) that faces the camera, or None"""
        c = math.degrees(math.atan2(self.sn, self.cs))
        lo, hi = c - 90 + margin, c + 90 - margin
        best = None
        for sh in (-360, 0, 360):
            b0, b1 = max(a0, lo + sh), min(a1, hi + sh)
            if b1 > b0 and (best is None or b1 - b0 > best[1] - best[0]):
                best = (b0, b1)
        return best

    # ---- drawing helpers --------------------------------------------------------------------------------
    def _side(self, cv, xf, fn, *a, **kw):
        """run a side-view drawing routine with its coordinates mapped through xf"""
        old = cv.xf
        cv.xf = xf
        try:
            return fn(*a, **kw)
        finally:
            cv.xf = old

    def draw(self, pose: dict):
        s, S = self.s, self.S
        cv = ProjCanvas(self.cell, self.cell, band=s.sleek or s.ornate, rimc=GLOW[s.rim][0] if s.rim else None)
        self.cv = cv
        wf, legw, armw, paul = BUILD[s.build]
        if s.paul is not None:
            paul = s.paul
        k = wf
        x0, y0 = self.x0, self.y0
        if s.rest_fh and abs(pose['fh'][0] - s.rest_fh[0]) < 1.5 and abs(pose['fh'][1] - s.rest_fh[1]) < 2.5:
            # a staff planted well forward (clear of the body in profile) would cross the chest in a 3/4 view:
            # at rest the hand stays at the flank instead
            pose = dict(pose, fh=(7 + pose['fh'][0] - s.rest_fh[0], 8 + pose['fh'][1] - s.rest_fh[1]))
        lean = pose['lean']
        hip = (x0 + pose['dx'] * S, y0 - HIP_Y * S + (pose['drop'] + pose['dy']) * S)
        if s.mount:
            lean *= 0.6
            hip = (x0 + pose['dx'] * S, y0 - MOUNT_SEAT[s.mount] * S + (pose['drop'] * 0.25 + pose['dy']) * S)
        T = self._frame(hip, lean)
        br = pose.get('breath', 0.0)
        if br:
            T0 = T

            def T(v, u, _T=T0):
                x, y = _T(v, u)
                return (x, y - br * min(1.0, max(0.0, u / 12.5)) * S)
        self.T = T
        T3 = lambda v, w, u: self.pj(T(v, u), w * S)
        D3 = lambda v, w, u: self.dp(T(v, u), w * S)
        self.T3, self.D3 = T3, D3
        neck = T(0, 14)
        head = polar(neck, -90 + lean * 0.6 + pose['tilt'], 7.5 * S)
        hang = lean * 0.6 + pose['tilt']
        ramp_a = RAMPS[s.armor]
        bone = s.build == 'skeleton'
        limb_ramp = RAMPS['bone'] if bone else ramp_a
        SHW = 6.1 * k if not bone else 4.2
        HIPW = 2.6 * k if not bone else 1.8
        FOOTW = 4.2 * k if not bone else 3.0
        ops = []

        def op(depth, fn):
            ops.append((depth, len(ops), fn))

        # ---------------- smear (behind the weapon arm) ----------------
        if pose.get('smear'):
            back = s.style == 'shield'
            shp = T(0, 12.5)
            w = (-SHW if back else SHW) * S
            op(-5000 if self.front != back else -0.2,
               lambda: self._side(cv, self.plane(shp, w), self._smear, cv, shp, pose['bh'] if back else pose['fh'], pose['smear']))

        # ---------------- legs ----------------
        legs_far, legs_near = [], []
        if s.mount:
            self._mount_rider_legs(T, T3, D3, ramp_a, legw, op, k)
        else:
            sp = stance(s)[0][0] * 0.8
            for which, foot, near in (('b', pose['bf'], 0), ('f', pose['ff'], 1)):
                sg = 1 if near else -1
                fv = foot[0] - sg * sp
                ankle = (x0 + fv * S, y0 + foot[1] * S - ANKLE_Y * S)
                hj = T(0, 0)
                wa_, wh = sg * FOOTW * S, sg * HIPW * S
                dw = (wa_ - wh) / 2
                l1 = math.sqrt(max(1.0, (THIGH * S) ** 2 - dw * dw))
                l2 = math.sqrt(max(1.0, (SHIN * S) ** 2 - dw * dw))
                from pixel import ik2
                knee = ik2(hj, ankle, l1, l2, -1)
                wk = (wa_ + wh) / 2 + sg * 0.4 * S
                dep = self.dp(knee, wk)
                op(-1000 + dep, lambda hj=hj, knee=knee, ankle=ankle, wh=wh, wk=wk, wa_=wa_, near=near:
                   self._leg(cv, hj, knee, ankle, wh, wk, wa_, 0 if near else 1, legw, limb_ramp, near))

        # ---------------- cape / scarf / quiver / back gear ----------------
        if s.cape and s.cloth:
            if s.mount:
                dcape = -1450 if self.front else 0.2
            else:
                dcape = -2000 if self.front else 0.2
            op(dcape, lambda: self._cape(cv, T, T3, hip, pose, SHW))
        if s.scarf and s.mantle:
            op(-1900 if self.front else 0.25, lambda: self._scarf(cv, T, pose))
        if s.quiver:
            op(self.D3(-6, 3, 4) - (60 if self.front else -0.3), lambda: self._quiver(cv, T))
        if s.gear:
            op(-1950 if self.front else 0.3, lambda: self._gear(cv, T3, pose))
        if s.stacks:
            op(-1950 if self.front else 0.3, lambda: self._stacks(cv, T3, pose))
        if s.legs8:
            op(-2100 if self.front else 0.3, lambda: self._legs8(cv, T, pose))
        # ---------------- wings / tail ----------------
        if s.wings or s.dwings:
            op(-3000 if self.front else 0.28, lambda: self._wingpair(cv, T, pose))
        if s.tail:
            op(-2500 if self.front else 0.22, lambda: self._side(cv, self.plane(T(-4, 1), 0), self._tail, cv, T(-4, 1), pose))
        if s.mount:
            op(-1500, lambda: self._mount_iso(cv, (hip[0] + 1 * S, y0 + pose['dy'] * S), pose))

        # ---------------- torso ----------------
        op(0.0, lambda: self._torso(cv, T, T3, pose, k, SHW))
        # ---------------- head ----------------
        op(0.5, lambda: self._head(cv, head, hang, pose))
        if s.helm == 'hair' and not s.hair_short:
            from iso_head import hair_fall
            op(-0.1 if self.front else 0.6, lambda: hair_fall(self, cv, head, hang))

        # ---------------- arms ----------------
        shp = T(0, 12.5)
        st = s.style
        # a hand held a little forward at rest sits in front of the chest in a 3/4 view: pull rest-range
        # hands back toward the flank (reaching strikes keep their full reach)
        def sq(rel):
            v = rel[0]
            if v > 0:
                v *= 0.55 + 0.45 * min(1.0, max(0.0, (v - 2) / 10))
            return (v, rel[1])
        hp = dict(pose, fh=sq(pose['fh']), bh=sq(pose['bh']))
        hand_f = self._hand(shp, hp['fh'], hp)
        hand_b = self._hand(shp, hp['bh'], hp, back=True)

        def hw(rel, near, base=0.9):
            fwd = max(0.0, min(1.0, rel[0] / 11.0))
            return (1 if near else -1) * SHW * (base - 0.5 * fwd)
        wf_ = hw(pose['fh'], True)
        wb_ = hw(pose['bh'], False)
        if st == 'melee2h' or s.weapon == 'crossbow' or s.weapon in GUNS:
            wf_ = SHW * 0.35
            wb_ = SHW * 0.15
        elif st == 'bow':
            wf_, wb_ = SHW * 0.55, SHW * 0.2
        elif s.offhand in SHIELDS:
            wf_ = SHW * 0.95
        self.tall_up = 0.0
        if s.weapon in TALL or s.flank:
            # a tall staff held upright is carried out at the flank, clear of the body, and its cross-beam
            # turns across the view (see _arm); as it tips into a strike it comes back to the sagittal plane
            self.tall_up = max(0.0, min(1.0, 1.4 - abs(pose['wa'] + 93) / 22))
            wf_ = wf_ + (SHW * 2.15 - wf_) * self.tall_up
        wf_, wb_ = wf_ * S, wb_ * S
        self._arm(op, cv, shp, hand_f, SHW * S, wf_, True, armw, limb_ramp, pose, paul, T, hand_b, wb_)
        self._arm(op, cv, shp, hand_b, -SHW * S, wb_, False, armw, limb_ramp, pose, paul, T, hand_f, wf_)

        # ---------------- floating extras ----------------
        if s.offhand == 'sigil':
            op(self.dp(hand_b, wb_) + 0.2, lambda: self._sigil(cv, self.pj(hand_b, wb_), pose))
        if s.wisps:
            op(10000, lambda: self._wisps(cv, self.pj(hip, 0), pose))
        if s.orbit:
            op(10001, lambda: self._orbit(cv, self.pj(T(0, 8), 0), pose))
        if s.sigil:
            op(-9000, lambda: self._sigil_bg(cv, self.pj(T(-0.5, 11), 0), pose))
        if s.sparks:
            op(10002, lambda: self._sparks(cv, self.pj(hip, 0), pose))

        for _, _, fn in sorted(ops, key=lambda o: (o[0], o[1])):
            fn()
        return cv.render()

    # ---- legs -------------------------------------------------------------------------------------------
    def _leg(self, cv, hj, knee, ankle, wh, wk, wa_, darken, legw, lramp, near):
        s, S = self.s, self.S
        a, b, c = self.pj(hj, wh), self.pj(knee, wk), self.pj(ankle, wa_)
        im, d = cv.new()
        if s.sleek:
            taper(d, [a, b, c], (legw + 1) * S, (legw - 0.5) * S)
            if s.scales:
                cv.tex = 'scale'
        else:
            limb(d, [a, b, c], legw * S)
        cv.add(im, lramp, darken=darken, sep=near)
        cv.tex = None
        # boot: the side profile extruded across the foot's width
        ax, ay = ankle
        if s.build == 'skeleton':
            prof = [(-1, -1), (1, -1), (4, 2), (-2, 2)]
            half = 1.0
        elif s.sleek:
            prof = [(-2, -2), (1.5, -2), (6.5, 1.5), (6, 2), (-2, 2), (-4, 2.5)]
            half = 1.9
        else:
            prof = [(-2.5, -2), (2, -2), (5.5, 1), (5.5, 2), (-3, 2)]
            half = 2.0
        pts = []
        for px, py in prof:
            for sg in (-1, 1):
                pts.append(self.pj((ax + px * S, ay + py * S), wa_ + sg * half * S))
        im, d = cv.new()
        fill_hull(d, pts)
        if s.build == 'skeleton':
            cv.add(im, RAMPS['bone'], darken=darken)
        else:
            cv.add(im, RAMPS[s.armor], darken=darken + 1, sep=near)
            im, d = cv.new(); disc(d, b, 1.8 * S); cv.add(im, RAMPS[s.trim], darken=darken)

    def _mount_rider_legs(self, T, T3, D3, ramp_a, legw, op, k):
        s, S = self.s, self.S
        for sg in (1, -1):
            hj = T(1, 0)
            knee = T(6, -3)
            ankle = T(3.5, -10)
            wh, wk, wa_ = sg * 2.5 * S, sg * 7.5 * S, sg * 7.0 * S
            near = sg > 0

            def go(hj=hj, knee=knee, ankle=ankle, wh=wh, wk=wk, wa_=wa_, near=near):
                cv = self.cv
                a, b, c = self.pj(hj, wh), self.pj(knee, wk), self.pj(ankle, wa_)
                im, d = cv.new(); limb(d, [a, b, c], legw * S)
                cv.add(im, ramp_a, darken=0 if near else 1, sep=near)
                ax, ay = ankle
                pts = []
                for px, py in [(-2.5, -2), (2, -2), (5.5, 1), (5.5, 2), (-3, 2)]:
                    for g in (-1, 1):
                        pts.append(self.pj((ax + px * S, ay + py * S), wa_ + g * 1.8 * S))
                im, d = cv.new(); fill_hull(d, pts); cv.add(im, ramp_a, darken=1 if near else 2)
                im, d = cv.new(); disc(d, b, 1.8 * S); cv.add(im, RAMPS[s.trim], darken=0 if near else 1)
            op(-1400 if near else -1600, go)

    # ---- arms -------------------------------------------------------------------------------------------
    def _arm(self, op, cv, shp, hand, wsh, wh, near, armw, lramp, pose, paul, T, other_hand, w_other):
        s, S = self.s, self.S
        from pixel import ik2
        dw = (wh - wsh) / 2
        l1 = math.sqrt(max(1.0, (8 * S) ** 2 - dw * dw))
        l2 = math.sqrt(max(1.0, (7.5 * S) ** 2 - dw * dw))
        elb = ik2(shp, hand, l1, l2, 1)
        sg = 1 if wsh > 0 else -1
        we = (wsh + wh) / 2 + sg * 1.0 * S
        a, b, c = self.pj(shp, wsh), self.pj(elb, we), self.pj(hand, wh)
        d_up = (self.dp(shp, wsh) + self.dp(elb, we)) / 2
        d_lo = (self.dp(elb, we) + self.dp(hand, wh)) / 2
        d_hand = self.dp(hand, wh)
        width = armw * S if s.build != 'skeleton' else 2 * S
        dk = 0 if near else 1
        bias = 0.0

        def seg(p0, p1, sep):
            im, d = cv.new()
            if s.sleek:
                taper(d, [p0, p1], (armw + 0.5) * S, (armw - 0.2) * S)
            else:
                limb(d, [p0, p1], width)
            cv.add(im, lramp, darken=dk, sep=sep)
        op(d_up + bias, lambda: seg(a, b, near))
        op(d_lo + bias, lambda: seg(b, c, near))
        if paul and s.build != 'skeleton':
            op(self.dp(shp, wsh) + 0.6, lambda: self._pauldron_iso(cv, shp, wsh, paul, dk))
        st = s.style
        # what this hand holds
        wsep = 0.05
        if near:
            if st == 'bow':
                tgt = self._unproject(self.pj(other_hand, w_other), shp, wh)
                op(d_hand + wsep, lambda: self._side(cv, self.plane(hand, wh), self._weapon, cv, s.weapon, hand,
                                                     pose['wa'], pose, 0, tgt))
            elif st != 'shield':
                pl = self.face_plane(hand, wh) if getattr(self, 'tall_up', 0) > 0.5 else self.plane(hand, wh)
                op(d_hand - wsep, lambda: self._side(cv, pl, self._weapon, cv, s.weapon, hand,
                                                     pose['wa'], pose))
            if s.weapon == 'fist':
                op(d_hand + 2 * wsep, lambda: self._side(cv, self.plane(hand, wh), self._fist, cv, hand, pose['wa'], pose))
            if s.offhand in SHIELDS:
                op(d_hand + 3 * wsep, lambda: self._shield_iso(cv, hand, wh, pose))
        else:
            if st == 'shield':
                dd = d_hand - wsep
                if pose.get('wfront'):
                    dd = max(dd, 3.0) if self.front else dd
                op(dd, lambda: self._side(cv, self.plane(hand, wh), self._weapon, cv, s.weapon, hand, pose['wa'],
                                          pose, 0 if pose.get('wfront') else 1))
            if s.offweapon:
                if s.offweapon in STAFFS:
                    h2 = (hand[0] - 1 * S, hand[1] - 11 * S)
                    op(d_hand - wsep, lambda: self._side(cv, self.plane(h2, wh), self._weapon, cv, s.offweapon, h2,
                                                         -94 + pose['lean'] * 0.5, pose, 1))
                elif s.offweapon == 'fist':
                    op(d_hand + wsep, lambda: self._side(cv, self.plane(hand, wh), self._fist, cv, hand,
                                                         pose.get('wb', 112 + pose['lean']), pose, 1))
                else:
                    op(d_hand - wsep, lambda: self._side(cv, self.plane(hand, wh), self._weapon, cv, s.offweapon, hand,
                                                         pose.get('wb', 112 + pose['lean']), pose, 1))
        if s.build != 'skeleton' and s.style != 'skeleton':
            def hd():
                im, d = cv.new(); disc(d, c, 2 * S); cv.add(im, RAMPS[s.under], darken=dk, sep=near)
            op(d_hand + 0.5 * wsep, hd)

    def _unproject(self, scr, anchor, w0):
        """side point that the sagittal plane at lateral w0 maps onto screen point scr"""
        X, Y = scr
        x = self.x0 + (X - self.x0 + w0 * self.cs) / self.sn
        v = x - self.x0
        y = Y - TILT * (v * self.cs + w0 * self.sn)
        return (x, y)

    def _pauldron_iso(self, cv, shp, wsh, paul, dk):
        s, S = self.s, self.S
        ramp_a = RAMPS[s.armor]
        sg = 1 if wsh > 0 else -1
        c3 = (shp[0], shp[1] + 0.5 * S)
        c = self.pj(c3, wsh + sg * 0.6 * S)
        kind = s.pauldron
        im, d = cv.new()
        if kind == 'shell':
            disc(d, c, (paul + 1) * S)
            cv.add(im, RAMPS[s.trim], darken=dk, sep=True)
            return
        if kind == 'block':
            pts = []
            for dx in (-paul, paul + 0.5):
                for dy in (-paul * 0.9, paul * 0.7):
                    for dz in (-paul * 0.8, paul * 0.8):
                        pts.append(self.pj((c3[0] + dx * S, c3[1] + dy * S), wsh + sg * 0.6 * S + dz * S))
            fill_hull(d, pts)
        else:
            # a dome over the shoulder: wider than tall
            pts = [(c[0] + math.cos(a) * paul * 1.15 * S, c[1] + math.sin(a) * paul * 0.95 * S) for a in
                   [i * math.pi / 12 for i in range(24)]]
            poly(d, pts)
        cv.add(im, ramp_a, darken=dk, sep=True)
        if kind == 'layered':
            im, d = cv.new()
            pts = [(c[0] + math.cos(a) * (paul + 0.6) * S, c[1] + paul * 0.55 * S + math.sin(a) * paul * 0.5 * S)
                   for a in [i * math.pi / 12 for i in range(13)]]
            poly(d, pts)
            cv.add(im, ramp_a, darken=dk, sep=True)
            im, d = cv.new()
            d.line([P(c[0] - paul * S, c[1] + paul * 0.6 * S), P(c[0] + paul * S, c[1] + paul * 0.6 * S)], fill=1, width=1)
            cv.add(im, RAMPS[s.trim], darken=dk, rim=False)
        im, d = cv.new()
        d.line([P(c[0] - (paul - 1) * S, c[1] + paul * 0.15 * S), P(c[0] + (paul - 1) * S, c[1] + paul * 0.15 * S)],
               fill=1, width=max(1, int(S)))
        cv.add(im, RAMPS[s.trim], darken=dk, rim=False)
        if s.spikes or kind == 'spiked':
            im, d = cv.new()
            ln = 5 if kind == 'spiked' else 4
            for a in (-150, -112, -75) if kind == 'spiked' else (-130, -90, -50):
                # spikes fan up and out from the shoulder
                aa = a if sg < 0 or not self.front else -180 - a
                if not self.front:
                    aa = -180 - a if sg < 0 else a
                b = polar(c, aa, paul * S)
                poly(d, [polar(b, aa - 90, 1.5 * S), polar(b, aa, ln * S), polar(b, aa + 90, 1.5 * S)])
            cv.add(im, RAMPS[s.spike_ramp], darken=dk)

    # ---- shields ----------------------------------------------------------------------------------------
    def _shield_iso(self, cv, hand, wh, pose):
        s, S = self.s, self.S
        k = 1 if self.front else -1
        xf = self.face_plane(hand, wh + 1.2 * S)
        n0, o0 = len(cv.parts), len(cv.overlay)
        self._side(cv, xf, self._shield, cv, s.offhand, hand, pose['oa'], pose)
        if not self.front:
            # seen from behind: the plain back of the shield with its arm straps
            m = np.zeros((self.cell, self.cell), bool)
            for p in cv.parts[n0:]:
                m |= p.mask
            del cv.parts[n0:]
            del cv.overlay[o0:]
            from pixel import Part
            back = 'stone' if s.offhand == 'tablet' else (s.shield_rim or 'wood')
            cv.parts.append(Part(m, RAMPS[back], None, 1, True, True))
            ys, xs = np.nonzero(m)
            if len(xs):
                cx, cy = xs.mean(), ys.mean()
                im, d = cv.new()
                for dy in (-3, 3):
                    d.line([P(cx - 3 * S, cy + dy * S), P(cx + 3 * S, cy + dy * S)], fill=1, width=max(1, int(1.3 * S)))
                cv.add(im, RAMPS['leather'], darken=1, rim=False)

    # ---- torso ------------------------------------------------------------------------------------------
    def _rings(self, k):
        rs = TORSO_SLEEK if self.s.sleek else TORSO
        return [(u, W * k, D * k, c * k) for u, W, D, c in rs]

    def _surf(self, rings, a_deg, u, grow=0.0):
        W, D, c = _ring_at(rings, u)
        a = math.radians(a_deg)
        return self.T3(c + (D + grow) * math.cos(a), (W + grow) * math.sin(a), u)

    def _stack(self, d, rings, n=28, grow=0.0):
        """fill a ring stack: union of hulls of consecutive rings"""
        ring = lambda r: [self.T3(r[3] + (r[2] + grow) * math.cos(t), (r[1] + grow) * math.sin(t), r[0])
                          for t in [i * 2 * math.pi / n for i in range(n)]]
        prev = None
        for r in rings:
            cur = ring(r)
            if prev is not None:
                fill_hull(d, prev + cur)
            prev = cur

    def _panel(self, d, rings, a0, a1, u0, u1, grow=0.2, nu=4):
        """fill the camera-facing part of a surface patch (azimuth a0..a1 deg, height u0..u1); False if hidden"""
        r = self.vis_range(a0, a1)
        if not r or r[1] - r[0] < 6:
            return False
        A = np.linspace(r[0], r[1], 9)
        us = np.linspace(u0, u1, nu)
        top = [self._surf(rings, a, us[-1], grow) for a in A]
        bot = [self._surf(rings, a, us[0], grow) for a in A[::-1]]
        left = [self._surf(rings, A[0], u, grow) for u in us[1:-1][::-1]]
        right = [self._surf(rings, A[-1], u, grow) for u in us[1:-1]]
        poly(d, top + right + bot + left)
        return True

    def _band(self, d, rings, u, a0=-180, a1=180, grow=0.3, width=1):
        r = self.vis_range(a0, a1, margin=2)
        if not r:
            return False
        pts = [self._surf(rings, a, u, grow) for a in np.linspace(r[0], r[1], 13)]
        d.line([P(*q) for q in pts], fill=1, width=width)
        return True

    def _torso(self, cv, T, T3, pose, k, SHW):
        s, S = self.s, self.S
        ramp_a = RAMPS[s.armor]
        rings = self._rings(k)
        if s.build == 'skeleton':
            self._skel_torso(cv, T, T3, k)
            return
        # faulds (armour skirt), flaring over the hips
        frings = [(-6.5, 6.4 * k, 5.0 * k, 0.4 * k), (-3, 5.6 * k, 4.6 * k, 0.2 * k), (1.5, 5.2 * k, 4.2 * k, -0.2 * k)]
        im, d = cv.new(); self._stack(d, frings); cv.add(im, ramp_a, darken=1, sep=True)
        im, d = cv.new()
        if self._panel(d, frings, -50, 50, -6.5, 1.5, grow=0.1):
            cv.add(im, ramp_a)
        if s.ornate:
            im, d = cv.new()   # seam between the fauld lames
            self._band(d, frings, -2.6, grow=0.2)
            cv.add(im, None, flat=ramp_a[0])
            im, d = cv.new()   # gilded fauld hem
            self._band(d, frings, -6.0, grow=0.3)
            cv.add(im, RAMPS[s.trim], rim=False)
        if s.skirt:
            self._skirt_iso(cv, T3, k, pose)
        # body: the far / side faces one shade down, the facing panel lit
        cv.tex = 'scale' if s.scales else None
        im, d = cv.new(); self._stack(d, rings); cv.add(im, ramp_a, darken=1, sep=True)
        im, d = cv.new()
        if self.front:
            ok = self._panel(d, rings, -62, 62, -1, 15.2, grow=0.05, nu=6)
        else:
            ok = self._panel(d, rings, 118, 242, -1, 15.2, grow=0.05, nu=6)
        if ok:
            cv.add(im, ramp_a)
        cv.tex = None
        # plate seams: a centre ridge down the chest / spine and the lower edge of the breastplate
        im, d = cv.new()
        mid = 0 if self.front else 180
        if self.vis(mid):
            d.line([P(*self._surf(rings, mid, u, 0.3)) for u in (14.5, 11, 7.5, 4.5)], fill=1, width=1)
        self._band(d, rings, 4.2, -70, 70) if self.front else None
        cv.add(im, None, flat=ramp_a[1])
        if self.front:
            im, d = cv.new()
            self._band(d, rings, 14.6, -55, 55, grow=0.2)
            cv.add(im, RAMPS[s.trim], rim=False)
        if s.ornate:
            im, d = cv.new()   # mail at the waist, under the breastplate
            self._band(d, rings, 2.6, grow=0.3, width=max(2, int(2 * S)))
            cv.add(im, None, flat=ramp_a[0])
            if self.front and self.vis(0):
                x, y = P(*self._surf(rings, 0, 11.5, 0.4))
                im, d = cv.new(); d.point([(x, y - 1), (x - 1, y), (x + 1, y), (x, y + 1)], fill=1)
                cv.add(im, None, flat=RAMPS[s.trim][2])
                im, d = cv.new(); d.point([(x, y)], fill=1); cv.add(im, None, flat=RAMPS[s.trim][3])
        if s.ribs and self.front:
            im, d = cv.new()
            for u in (6.5, 9, 11.5):
                for sg in (-1, 1):
                    q = [self._surf(rings, a * sg, u - abs(a) / 40, 0.3) for a in (8, 30, 55)]
                    q = [p for p, a in zip(q, (8, 30, 55)) if self.vis(a * sg)]
                    if len(q) > 1:
                        d.line([P(*p) for p in q], fill=1, width=1)
            d.line([P(*self._surf(rings, 0, u, 0.3)) for u in (5, 13)], fill=1, width=1)
            cv.add_overlay(im, GLOW[s.ribs][1])
        if s.circuit and self.front:
            im, d = cv.new()
            for path in (((-25, 3), (-25, 8), (0, 10), (0, 13)), ((18, 2), (18, 6), (40, 8)), ((-10, 5), (10, 5))):
                d.line([P(*self._surf(rings, a, u, 0.3)) for a, u in path], fill=1, width=1)
            cv.add_overlay(im, GLOW[s.circuit][1])
        if s.core and self.front:
            c1 = self._surf(rings, 10, 10, 0.4)
            im, d = cv.new(); disc(d, c1, 2.6 * S); cv.add(im, RAMPS[s.trim], sep=True)
            im, d = cv.new(); disc(d, c1, 1.6 * S); cv.add_overlay(im, GLOW[s.core][1])
            im, d = cv.new(); disc(d, c1, 0.7 * S); cv.add_overlay(im, GLOW[s.core][2])
        cv.tex = 'stars' if s.starry else ('fur' if s.shaggy else None)
        if s.tabard and s.cloth and (self.front or not (s.cape and s.cloth)):
            self._tabard_iso(cv, T3, rings, k)
        cv.tex = None
        # belt + buckle
        im, d = cv.new()
        self._band(d, rings, 0.6, grow=0.5, width=max(2, int(2 * S)))
        cv.add(im, RAMPS[s.under])
        if self.front and self.vis(8):
            im, d = cv.new(); disc(d, self._surf(rings, 8, 0.6, 0.8), 1.2 * S); cv.add(im, RAMPS[s.trim], rim=False)
        if s.mantle:
            self._mantle(cv, T3, k, SHW)

    def _skel_torso(self, cv, T, T3, k):
        s, S = self.s, self.S
        im, d = cv.new()
        limb(d, [T3(-1, 0, 0), T3(-1.5, 0, 7), T3(-0.5, 0, 14)], 2 * S)
        rings = [(u, 4.2, 3.2, 0.2) for u in (6, 16)]
        for u in (8, 10.5, 13):
            for sg in (-1, 1):
                q = [self._surf(rings, a * sg, u - abs(a) / 60, 0.0) for a in range(0, 181, 30)]
                d.line([P(*p) for p in q], fill=1, width=max(1, int(S)))
        pel = [(-2, 3.2, 2.5, 0), (1, 3.6, 2.8, 0)]
        self._stack(d, pel, 12)
        cv.add(im, RAMPS['bone'])
        if s.cloth:
            im, d = cv.new()
            fr = [(-7, 4.4, 3.4, 0.3), (0, 4.0, 3.2, 0)]
            self._stack(d, fr, 16)
            cv.add(im, RAMPS[s.cloth], sep=True)

    def _skirt_iso(self, cv, T3, k, pose):
        s, S = self.s, self.S
        L = s.skirt_len
        # hem height follows the feet (the ankles sit ~HIP_Y below the hip)
        hip_u = 0
        hem_u = -(HIP_Y - pose['drop'] - pose['dy'] - ANKLE_Y) * L - 1
        sw = pose.get('cape', 0) * 0.3
        rings = [(hem_u, 6.8 * k + L * 2.5, 5.6 * k + L * 1.5, -0.5 * k - sw), (1.5, 5.4 * k, 4.4 * k, -0.2 * k)]
        im, d = cv.new()
        self._stack(d, rings)
        if s.skirt in ('tattered', 'jag', 'robe'):
            n = 9 if s.skirt != 'robe' else 6
            depth = 3 if s.skirt == 'tattered' else 2.5
            for i in range(n):
                a = -180 + (i + 0.5) * 360 / n
                if not self.vis(a, -0.2):
                    continue
                c = self._surf(rings, a, hem_u, 0.2)
                w = 1.0 if s.skirt != 'jag' else 1.4
                d.polygon([P(c[0] - w * S, c[1] + 3), P(c[0], c[1] - depth * S), P(c[0] + w * S, c[1] + 3)], fill=0)
        cv.add(im, RAMPS[s.skirt_cloth or s.cloth or s.armor], sep=True)
        im, d = cv.new()
        # fold lines down the front
        for a in (-35, 0, 35) if self.front else (145, 180, 215):
            if self.vis(a, 0.15):
                d.line([P(*self._surf(rings, a, -2, 0.3)), P(*self._surf(rings, a, hem_u + 2, 0.3))], fill=1, width=1)
        cv.add(im, None, flat=RAMPS[s.skirt_cloth or s.cloth or s.armor][1])
        if s.skirt == 'jag':
            im, d = cv.new()
            self._band(d, rings, hem_u + 1.2, grow=0.3)
            cv.add(im, RAMPS[s.trim], rim=False)

    def _tabard_iso(self, cv, T3, rings, k):
        s, S = self.s, self.S
        L = s.tab_len
        a = 34
        mid = 0 if self.front else 180
        if not self.vis(mid):
            return
        W, D, c = _ring_at(rings, 8)
        g = 0.6
        top = [self._surf(rings, mid - a, 8, g), self._surf(rings, mid + a, 8, g)]
        belt = [self._surf(rings, mid + a, 0.5, g + 0.4), self._surf(rings, mid - a, 0.5, g + 0.4)]
        fwd = (D + 1.2) * (1 if self.front else -1)
        hw = W * 0.55
        sgn = 1 if self.front else -1
        bot = [T3(c + fwd, sgn * hw, -L), T3(c + fwd, -sgn * hw, -L)]
        if s.tab_trim:
            bot = [T3(c + fwd, sgn * hw, -L + 1.5), T3(c + fwd, 0, -L - 1), T3(c + fwd, -sgn * hw, -L + 1.5)]
        im, d = cv.new()
        poly(d, top + belt[:1] + bot + belt[1:])
        cv.add(im, RAMPS[s.tab_cloth or s.cloth], sep=True)
        if s.tab_trim:
            im, d = cv.new()
            d.line([P(*q) for q in belt[:1] + bot + belt[1:]], fill=1, width=1)
            cv.add(im, RAMPS[s.trim], rim=False)
        if s.emblem and self.front:
            self._emblem(cv, T3(c + fwd, 0, -L * 0.45 + 1), s.emblem, 1.0)

    def _mantle(self, cv, T3, k, SHW):
        s, S = self.s, self.S
        rings = [(8.5, SHW + 2.2, 5.6 * k, 0.1), (12, SHW + 2.6, 5.4 * k, 0.1), (15.5, 5.0 * k, 3.6 * k, -0.3),
                 (16.3, 3.2, 2.6, -0.3)]
        im, d = cv.new(); self._stack(d, rings)
        cv.tex = 'fur' if s.shaggy or s.mantle in ('fur', 'pelt', 'ermine', 'mane') else None
        cv.add(im, RAMPS[s.mantle], sep=True)
        cv.tex = None
        im, d = cv.new()
        for a in ((-50, -15, 20, 55) if self.front else (130, 165, 200, 235)):
            if self.vis(a, 0.2):
                d.line([P(*self._surf(rings, a, 14.5, 0.2)), P(*self._surf(rings, a, 9.2, 0.2))], fill=1, width=1)
        cv.add(im, None, flat=RAMPS[s.mantle][1])
        if s.emblem and not s.tabard and self.front:
            self._emblem(cv, self._surf(rings, 5, 11.5, 0.4), s.emblem, 0.8)

    # ---- cape and back gear -----------------------------------------------------------------------------
    def _cape(self, cv, T, T3, hip, pose, SHW):
        s, S = self.s, self.S
        sw = pose['cape']
        ext = s.cape_len
        y0 = self.y0
        bottom_y = y0 - 4 * S + ext * 0.4 * S
        if s.mount:
            bottom_y = hip[1] + (2 + ext * 0.6) * S
        rows = 6
        cols = 7
        grid = []
        topw = SHW * 0.95
        botw = SHW + 2.2 + ext * 0.25
        for r in range(rows):
            t = r / (rows - 1)
            row = []
            for c in range(cols):
                f = c / (cols - 1) * 2 - 1
                wv = _lerp(topw, botw, t) * f
                curl = (1 - f * f) * 1.6 * t
                v = -2.2 - (4.5 + sw * 0.9 + ext * 0.5) * t ** 1.4 - curl
                if t == 0:
                    side = T(-1.6 - (1 - f * f) * 1.0, 15.2)
                else:
                    # the cloth falls from the shoulders toward the floor whatever the lean
                    top = T(-1.6, 15.2)
                    side = (_lerp(top[0], hip[0] + v * S, t ** 0.6), _lerp(top[1], bottom_y, t))
                row.append(self.pj(side, wv * S))
            grid.append(row)
        outline = grid[0] + [r[-1] for r in grid[1:]] + grid[-1][::-1][1:] + [r[0] for r in grid[::-1][1:-1]]
        im, d = cv.new()
        poly(d, outline)
        if s.tattered:
            for i in range(4):
                q = grid[-1][1 + i * (cols - 2) // 4]
                d.polygon([P(q[0] - 1.5 * S, q[1] + 2), P(q[0], q[1] - 3 * S), P(q[0] + 1.5 * S, q[1] + 2)], fill=0)
        cv.tex = 'stars' if s.starry else ('fur' if s.shaggy else None)
        ramp = RAMPS[s.cape_cloth or s.cloth]
        cv.add(im, ramp, darken=1 if self.front else 0, sep=True)
        cv.tex = None
        if s.cape_trim:
            im, d = cv.new()
            hem = [(q[0], q[1] - 1) for q in grid[-1]]
            d.line([P(*q) for q in [grid[-3][0], grid[-2][0]] + hem + [grid[-2][-1], grid[-3][-1]]], fill=1, width=1)
            cv.add(im, RAMPS[s.trim], darken=1 if self.front else 0, rim=False)
        if not self.front:
            im, d = cv.new()
            for c in (2, 4):
                d.line([P(*grid[1][c]), P(*grid[-1][c])], fill=1, width=1)
            cv.add(im, None, flat=ramp[1])
            im, d = cv.new()
            d.line([P(*q) for q in grid[0]], fill=1, width=max(1, int(S)))
            cv.add(im, RAMPS[s.trim], rim=False)

    def _scarf(self, cv, T, pose):
        s, S = self.s, self.S
        sw = pose['cape']
        a = T(-3, 14)
        tail = (a[0] - (10 + sw * 1.5) * S, a[1] + (3 - sw * 0.6) * S)
        mid = ((a[0] + tail[0]) / 2, (a[1] + tail[1]) / 2 + 1.5 * S)
        im, d = cv.new()
        xf = self.plane(a, 2.5 * S)
        pts = [T(-1, 15), a, mid, tail, (tail[0] + 2 * S, tail[1] + 3 * S), (mid[0] + 1 * S, mid[1] + 3 * S), T(-4, 10)]
        poly(d, [xf(q) for q in pts])
        cv.add(im, RAMPS[s.mantle], darken=1, sep=True)

    def _quiver(self, cv, T):
        s, S = self.s, self.S
        w = 3.0 * S
        xf = self.plane(T(-6, 4), w)
        im, d = cv.new()
        poly(d, [xf(q) for q in [T(-2, 9), T(-6, 10), T(-8, -2), T(-4, -3)]])
        cv.add(im, RAMPS['leather'], darken=0 if not self.front else 1, sep=True)
        im, d = cv.new()
        for v in (-3, -4.5, -6):
            d.line([P(*xf(T(v + 0.5, 9.5))), P(*xf(T(v - 0.8, 12.5)))], fill=1, width=1)
        cv.add(im, RAMPS['white'], rim=False)

    def _gear(self, cv, T3, pose):
        s, S = self.s, self.S
        ph = pose.get('ph', 0)
        c3 = (-5.5, 0, 9)
        c = T3(*c3)
        xf = self.face_plane(self.T(c3[0], c3[2]), 0)
        old = cv.xf
        cv.xf = xf
        sc = self.T(c3[0], c3[2])
        im, d = cv.new()
        disc(d, sc, 5 * S)
        for i in range(8):
            a = math.degrees(ph * 0.6) + i * 45
            q = polar(sc, a, 6 * S)
            d.polygon([(q[0] - 1, q[1] - 1), (q[0] + 1, q[1] - 1), (q[0] + 1, q[1] + 1), (q[0] - 1, q[1] + 1)], fill=1)
        r0 = 1.4 * S
        d.ellipse([sc[0] - r0, sc[1] - r0, sc[0] + r0, sc[1] + r0], fill=0)
        cv.add(im, RAMPS[s.gear], sep=True)
        cv.xf = old

    def _stacks(self, cv, T3, pose):
        s, S = self.s, self.S
        ph = pose.get('ph', 0)
        tops = []
        for w, h in ((-2.6, 9), (2.6, 6)):
            im, d = cv.new()
            pts = []
            for u in (9, 14 + h):
                for a in range(0, 360, 45):
                    pts.append(T3(-5.5 + 1.4 * math.cos(math.radians(a)), w + 1.4 * math.sin(math.radians(a)), u))
            fill_hull(d, pts)
            cv.add(im, RAMPS[s.stacks], darken=1, sep=True)
            tops.append(T3(-5.5, w, 14 + h))
        im, d = cv.new()
        for (tx, ty) in tops:
            d.rectangle([tx - 2 * S, ty - 1 * S, tx + 2 * S, ty], fill=1)
        cv.add(im, RAMPS[s.trim], rim=False)
        im, d = cv.new()
        for i, (tx, ty) in enumerate(tops):
            for j in range(2):
                t = (ph / (2 * math.pi) + i * 0.35 + j * 0.5) % 1
                disc(d, (tx - (1 + 4 * t) * S * (1 if self.front else -1), ty - (2 + 7 * t) * S), (1.2 + 1.6 * t) * S)
        cv.add(im, RAMPS['smoke'], rim=False)

    def _legs8(self, cv, T, pose):
        s, S = self.s, self.S
        sw = pose['cape'] * 0.8
        for side, dk in ((-1, 1), (1, 0)):
            root = T(-3, 11)
            xf = self.plane(root, side * 2 * S, 0.45, -0.9 * side)
            im, d = cv.new()
            for i, (a, r) in enumerate(((-165, 20), (-140, 22), (-115, 20), (-95, 17))):
                rt = T(-3, 11 - i * 1.5)
                knee = polar(rt, a + sw * 4, r * 0.8 * S)
                tip = polar(knee, a + 75 + sw * 6, r * 0.9 * S)
                d.line([P(*xf(rt)), P(*xf(knee))], fill=1, width=max(2, int(2 * S)))
                d.line([P(*xf(knee)), P(*xf(tip))], fill=1, width=max(1, int(1.3 * S)))
            cv.add(im, RAMPS[s.legs8], darken=dk, sep=True)

    def _wingpair(self, cv, T, pose):
        """the side view's wing, laid out once to each side of the back (far wing first, one shade down)"""
        s, S = self.s, self.S
        root = T(-3, 11)
        for side in (-1, 1) if self.front else (1, -1):
            # the side wing extends toward -x (back); here -x runs out to this side and a little back
            k = side
            xf = self.plane(root, k * 2.2 * S, 0.42, -0.91 * k)
            n0 = len(cv.parts)
            if s.wings:
                self._side(cv, xf, self._wings, cv, root, pose)
            if s.dwings:
                self._side(cv, xf, self._dwings, cv, root, pose)
            near = (k > 0) == self.front or (not self.front and k < 0)
            if self.vis(90 * k):
                pass
            far = not ((k > 0 and self.front) or (k < 0 and not self.front))
            if far:
                for p in cv.parts[n0:]:
                    p.darken = min(3, p.darken + 1)

    # ---- mount ------------------------------------------------------------------------------------------
    def _mount_iso(self, cv, o, pose):
        S = self.S
        xf = self.plane(o, 0)
        old = cv.xf
        cv.xf = xf
        # the far legs sit across the body's width; the body is swept across it
        w = -MOUNT_W.get(self.s.mount, 6.0) * S
        a, b = self.pj(o, 0), self.pj(o, w)
        far = (int(round(b[0] - a[0])), int(round(b[1] - a[1])))
        cv.far = far
        n0 = len(cv.parts)
        try:
            self._mount(cv, o, pose)
            if self.s.mount == 'chariot':
                self._chariot_front(cv)
        finally:
            cv.xf = old
            cv.far = None
        cv.parts[n0:] = _extrude(cv.parts[n0:], *far)
        for p in cv.parts[n0:]:
            p.far = False

    # ---- head -------------------------------------------------------------------------------------------
    def _head(self, cv, c, ang, pose):
        from iso_head import draw_head
        draw_head(self, cv, c, ang, pose)


# ----------------------------------------------------------------------------------------------- beasts
class View:
    """projection for side-drawn creatures: side origin (X0, Y0) lands on the cell centre line"""
    pj, dp, plane, face_plane, vis, vis_range = (IsoRig.pj, IsoRig.dp, IsoRig.plane, IsoRig.face_plane,
                                                 IsoRig.vis, IsoRig.vis_range)

    def __init__(self, facing, X0, xc, yaw=None):
        self.facing, self.front = facing, facing == 'f'
        th = math.radians(yaw if yaw is not None else BEAST_YAW[facing])
        self.sn, self.cs = math.sin(th), math.cos(th)
        self.x0, self.xc = X0, xc


# long bodies read better turned the full 45 degrees
BEAST_YAW = {'f': 42.0, 'b': 138.0}
# half... full body width (body units) per species: far legs / far wing sit this far across
BEAST_W = {'wolf': 7.0, 'boar': 9.0, 'dragon': 13.0, 'phoenix': 7.0, 'naga': 9.0, 'thorn': 7.0}


def _beast_canvas(view, Y0, wpx, K=1.0):
    a, b = view.pj((view.x0, Y0)), view.pj((view.x0, Y0), -wpx)
    off = (int(round(b[0] - a[0])), int(round(b[1] - a[1])))
    sweep = (int(round(off[0] * 0.7)), int(round(off[1] * 0.7)))

    def make(w, h, band=False, rimc=None):
        cv = ProjCanvas(w, h, band, rimc)
        cv.xf = lambda q: view.pj(q, 0)
        cv.far = off
        cv.extrude = sweep
        cv.no_eyes = not view.front
        cv.eye_px = int(6 * K * K)
        return cv
    return make


def build_beast(species, pal, K, cell, X0, Y0, boss, facing, cell_out=None):
    """beast_boss creatures in a 3/4 facing: (frames, cell, pivot)"""
    import beast_boss as bb
    cell_out = cell_out or cell
    xc = cell_out * 0.5
    view = View(facing, X0, xc)
    wpx = BEAST_W[species] * K

    class IsoBeast(bb.Beast):
        def _lateral(self, cv, root, darken, fn, *a):
            k = -1 if darken else 1
            r = self.M(*root)
            old = (cv.xf, cv.far, cv.group_far, cv.no_extrude)
            cv.xf = view.plane(r, k * wpx * 0.45 - (wpx * 0.5 if k < 0 else 0), 0.42, -0.91 * k)
            cv.far = None
            cv.group_far = bool(darken)
            cv.no_extrude = True
            try:
                fn(*a)
            finally:
                cv.xf, cv.far, cv.group_far, cv.no_extrude = old

        def _wing(self, cv, root, ang, span, ramp, bone, darken, rag=False):
            self._lateral(cv, root, darken, super()._wing, cv, root, ang, span, ramp, bone, darken, rag)

        def _feather_wing(self, cv, root, ang, span, darken):
            self._lateral(cv, root, darken, super()._feather_wing, cv, root, ang, span, darken)

    b = IsoBeast(species, pal, K, cell_out, X0, Y0)
    g = bb.gait_for(K)
    ps = bb.boar_poses(g) if species == 'boar' else bb.poses(g)
    if boss:
        ps.update(bb.boss_poses(species))
    orig = bb.Canvas
    bb.Canvas = _beast_canvas(view, Y0, wpx, K)
    try:
        frames = {k: [b.draw(p) for p in v] for k, v in ps.items()}
    finally:
        bb.Canvas = orig
    return frames, cell_out, [round(xc), Y0]


def build_thorn(pal, facing, pad=0):
    """beast.py thorn beasts in a 3/4 facing, on a canvas grown by `pad` on every side: (frames, cell, pivot)"""
    import beast
    cell = beast.CELL + 2 * pad
    keep = (beast.CELL, beast.X0, beast.Y0, beast.Canvas)
    beast.CELL, beast.X0, beast.Y0 = cell, beast.X0 + pad, beast.Y0 + pad
    view = View(facing, beast.X0, cell * 0.5)
    beast.Canvas = _beast_canvas(view, beast.Y0, BEAST_W['thorn'])
    try:
        frames, c = beast.build_thorn_beast(pal)
        pivot = [round(cell * 0.5), beast.Y0]
    finally:
        beast.CELL, beast.X0, beast.Y0, beast.Canvas = keep
    return frames, c, pivot
