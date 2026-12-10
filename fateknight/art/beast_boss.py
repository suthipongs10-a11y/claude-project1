"""Scalable quadruped rig for the tower's beasts: wolves (gray wolf, pup, hellhound, shade wolf, the pack lord
Grayfang and the Moonshadow twins) and boars (tusk boar, the boar king Ironhide).

Same pose language as beast.py (dx, dy, tilt, head, jaw, tail, paws; CONTACT / AIR shared), but every
coordinate is drawn in body units and scaled by K, so a boss is a genuinely bigger animal drawn at its own
resolution (not an upscaled sprite). Species shape the body; a palette dict colours it.
"""
from __future__ import annotations

import math

from beast import TROT, PROWL, quad_walk, walk_gait as beast_walk_gait
from pixel import RAMPS, GLOW, Canvas, P, disc, ik2, limb, poly, rot, taper

# ---- palettes -----------------------------------------------------------
# body = pelt / hide, dark = saddle / bristles, pale = belly / muzzle / tail tip, horn = claws / tusks / fangs,
# metal = armour plates (boar king), eye = glow colour; scars = pale scar lines
GRAY = dict(body=['#1a1b22', '#3a3c48', '#5f6272', '#8c90a2'], dark=['#101016', '#1e1f28', '#30323e', '#4a4c5a'],
            pale=['#4a4c58', '#80849a', '#b4b8c8', '#dfe2ec'], horn=RAMPS['bone'], eye=GLOW['orange'][1])
PUP = dict(GRAY, body=['#24252e', '#4a4d5c', '#727688', '#a2a6b8'], eye=GLOW['orange'][2])
GRAYFANG = dict(body=['#181a24', '#363a4c', '#5c6278', '#8e96b0'], dark=['#0c0c14', '#1a1a26', '#2a2a3a', '#424258'],
                pale=['#5a5e74', '#9aa0bc', '#c8cee4', '#f0f2fc'], horn=RAMPS['bone'], eye=GLOW['ice'][1],
                scars=True, ruff=1.25)
BOAR = dict(body=['#1e130c', '#3e2817', '#634026', '#8a5f3a'], dark=['#0e0906', '#1c120b', '#2e1e12', '#44301e'],
            pale=['#3c2a22', '#6a4a3a', '#94705a', '#b89478'], horn=RAMPS['bone'], eye=GLOW['red'][1])
IRONHIDE = dict(body=['#1a100c', '#382216', '#5a3822', '#7e5434'], dark=['#0c0806', '#180f0a', '#281a10', '#3c2a1a'],
                pale=['#3a2620', '#664436', '#8e6a54', '#b08e74'], horn=['#5a4a30', '#a08a60', '#d8c89a', '#f4ecd0'],
                metal=RAMPS['gunmetal'], eye=GLOW['orange'][1], armour=True, scars=True)
# Ember Hollows: a charred hound with ember-lit fur tips and a burning eye
HELLHOUND = dict(body=['#140806', '#3a120a', '#6a2210', '#a8401a'], dark=['#0a0404', '#1a0806', '#2a0e08', '#40160c'],
                 pale=['#6a2a10', '#c0581c', '#ff9a30', '#ffd870'], horn=RAMPS['obsidian'], eye=GLOW['orange'][2])
# Moonlit Crypt: a violet shade wolf, and the Moonshadow Twins (silver moon / umbral shadow)
SHADE = dict(body=['#100c1e', '#241c44', '#3e3270', '#6458a8'], dark=['#08060e', '#120e22', '#1e1838', '#2e2650'],
             pale=['#4a3e80', '#7a6cc0', '#a89ae4', '#d8d0ff'], horn=RAMPS['bone'], eye=GLOW['magenta'][1])
LUNAR = dict(body=['#3a4050', '#7a8498', '#b4bccc', '#e4e8f2'], dark=['#1c2030', '#343a4c', '#525a70', '#767e94'],
             pale=['#8a92a8', '#c4cad8', '#e8ecf4', '#ffffff'], horn=RAMPS['bone'], eye=GLOW['ice'][1], ruff=1.2)
UMBRAL = dict(body=['#0c0a14', '#1e1a2e', '#342c4c', '#54487a'], dark=['#060408', '#0e0c16', '#18142a', '#28223e'],
              pale=['#3a2a5a', '#6a4a9a', '#9a72d0', '#c8a8f4'], horn=RAMPS['bone'], eye=GLOW['magenta'][1],
              scars=True, ruff=1.2)

CONTACT = {'attack': 2, 'attack2': 2, 'skill': 4}
# beasts this big (K) prowl with the heavy four-beat walk; boar legs are drawn with their stride shrunk
PROWL_K = 1.7
BOAR_SHRINK = 0.8


def gait_for(K: float) -> dict:
    return PROWL if K >= PROWL_K else TROT


def walk_gait(species: str, K: float = 1.0) -> dict:
    """manifest fields for the walk row; boar paws are drawn with their stride shrunk"""
    return beast_walk_gait(gait_for(K), K * (BOAR_SHRINK if species == 'boar' else 1.0))
AIR = {'skill': [1, 2, 3]}


class Beast:
    def __init__(self, species: str, pal: dict, K: float, cell: int, X0: float, Y0: float):
        self.sp, self.pal, self.K, self.cell, self.X0, self.Y0 = species, pal, K, cell, X0, Y0

    # local body units -> pixels
    def M(self, x, y):
        return (self.X0 + x * self.K, self.Y0 + y * self.K)

    def L(self, pts):
        return [self.M(x, y) for x, y in pts]

    def draw(self, p: dict):
        if self.sp == 'boar':
            return self._boar(p)
        return self._wolf(p)

    # ---- shared parts ---------------------------------------------------
    def _legs(self, cv, p, hips, upper, lower, w, foot, near: bool, shrink=(1.0, 1.0)):
        """two legs (far pair or near pair): a muscled thigh / shoulder tapering to the paw or hoof"""
        K, pal = self.K, self.pal
        paws = p['paws']
        idx = (2, 3) if near else (0, 1)
        for hip, i in zip(hips, idx):
            paw = paws[i]
            footp = (paw[0] * shrink[0], -1 + paw[1] * shrink[1])
            knee = ik2(hip, footp, upper, lower, 1 if i in (0, 2) else -1)
            im, d = cv.new()
            taper(d, self.L([hip, knee]), w * K, (w * 0.62) * K)
            taper(d, self.L([knee, footp]), (w * 0.6) * K, max(2, w * 0.42 * K))
            cv.add(im, pal['body'], darken=0 if near else 1)
            im, d = cv.new()
            fx, fy = footp
            poly(d, self.L([(fx - foot * 0.4, fy - 1.4), (fx + foot, fy - 1.0), (fx + foot * 1.1, fy + 0.9), (fx - foot * 0.4, fy + 0.9)]))
            cv.add(im, pal['dark'], darken=0 if near else 1)

    # ---- wolf -------------------------------------------------------------
    def _wolf(self, p):
        K, pal = self.K, self.pal
        cv = Canvas(self.cell, self.cell)
        bx, by = p['dx'], -21 + p['dy']
        tilt = p.get('tilt', 0)
        body = lambda pts: [(bx + q[0], by + q[1]) for q in rot(pts, (0, 0), tilt)]
        r = pal.get('ruff', 1.0)
        t = p.get('tail', 0)
        # bushy tail hanging in a curve, thick at the root, pale tip
        tb = body([(-15, -4)])[0]
        tail = [tb, (tb[0] - 5, tb[1] - t * 0.7), (tb[0] - 9, tb[1] + 4 - t * 1.2), (tb[0] - 11, tb[1] + 10 - t * 1.8)]
        im, d = cv.new(); taper(d, self.L(tail), 7.0 * K * r, 3.0 * K); cv.add(im, pal['body'], darken=1)
        tip = (tail[2][0] * 0.4 + tail[3][0] * 0.6, tail[2][1] * 0.4 + tail[3][1] * 0.6)
        im, d = cv.new(); taper(d, self.L([tip, tail[3]]), 3.4 * K, 1.8 * K); cv.add(im, pal['pale'], darken=1)
        hips = [body([(-11, 2)])[0], body([(10, 3)])[0]]
        self._legs(cv, p, hips, 8.5, 9.5, 6.0, 3.4, near=False)
        # torso: deep chest, tucked waist
        im, d = cv.new()
        poly(d, self.L(body([(-17, -5), (-10, -8), (2, -10), (12, -11), (17, -6), (18, 4), (12, 10), (3, 7), (-6, 4), (-15, 4)])))
        cv.add(im, pal['body'])
        # pale underside
        im, d = cv.new()
        poly(d, self.L(body([(-11, 3), (-2, 4), (6, 6), (12, 9), (16, 5), (12, 2), (3, 2), (-8, 1)])))
        cv.add(im, pal['pale'], darken=1, rim=False)
        # dark saddle along the back
        im, d = cv.new()
        poly(d, self.L(body([(-16, -5), (-9, -8), (3, -10), (9, -10), (5, -7), (-6, -5), (-15, -2)])))
        cv.add(im, pal['dark'], rim=False)
        if pal.get('scars'):
            im, d = cv.new()
            for a0, b0 in [((-9, -4), (-5, 1)), ((-6, -5), (-2, 0)), ((-3, -6), (1, -1))]:
                d.line([P(*self.M(*body([a0])[0])), P(*self.M(*body([b0])[0]))], fill=1, width=max(1, int(K * 0.7)))
            cv.add(im, None, flat=pal['pale'][2], rim=False)
        # shoulder ruff: a shaggy mane over the shoulders and down the throat
        im, d = cv.new()
        top = [(-2, -9), (0, -10.5 * r), (2, -10 * r), (4, -11.8 * r), (6, -11 * r), (8, -12.8 * r), (10, -12 * r), (12, -13.5 * r),
               (14, -12.3 * r), (16, -13 * r), (18, -11 * r), (21, -8 * r)]
        poly(d, self.L(body(top + [(23, -3), (23.5, 2), (21.5, 6), (19, 9 * r), (16.5, 6), (14, 4), (12, -2), (5, -6)])))
        cv.add(im, pal['body'], sep=True)
        im, d = cv.new()
        for x0, y0 in ((3, -9), (7, -10), (11, -11), (15, -10), (19, -6), (20, 1)):
            q0 = body([(x0, y0 * r)])[0]
            q1 = body([(x0 + 1.6, y0 * r + 3.2)])[0]
            d.line([P(*self.M(*q0)), P(*self.M(*q1))], fill=1, width=max(1, int(K * 0.6)))
        cv.add(im, None, flat=pal['dark'][2], rim=False)
        self._legs(cv, p, hips, 8.5, 9.5, 6.4, 3.6, near=True)
        # head: long heavy muzzle, ears up, a jaw that opens
        hx, hy = body([(20, -8)])[0]
        ha = p.get('head', 0)
        jaw = p.get('jaw', 0)
        hs = lambda pts: [(hx + q[0], hy + q[1]) for q in rot(pts, (0, 0), ha)]
        im, d = cv.new()
        poly(d, self.L(hs([(-2, -5), (1, -13), (5, -5)])))
        cv.add(im, pal['body'], darken=2)
        im, d = cv.new()
        poly(d, self.L(hs([(1, 5 + jaw * 2), (10, 4.5 + jaw * 4.5), (19, 4.5 + jaw * 6.5), (19, 7 + jaw * 6.5), (4, 9.5)])))
        cv.add(im, pal['body'], darken=1)
        im, d = cv.new()
        poly(d, self.L(hs([(-5, -3), (1, -8), (8, -7), (14, -4), (21, -2), (22.5, 2), (14, 4.5), (2, 7), (-5, 4)])))
        cv.add(im, pal['body'])
        im, d = cv.new()
        poly(d, self.L(hs([(10, -1), (21, -1), (22.5, 2), (13, 4)])))
        cv.add(im, pal['pale'], rim=False)
        im, d = cv.new()
        poly(d, self.L(hs([(2, -6), (5, -15), (8.5, -6)])))
        cv.add(im, pal['body'])
        im, d = cv.new()
        poly(d, self.L(hs([(4, -7), (5, -12), (6.6, -7)])))
        cv.add(im, None, flat=pal['dark'][1], rim=False)
        # nose, fangs
        im, d = cv.new(); disc(d, self.M(*hs([(22, 0)])[0]), 1.2 * K); cv.add(im, None, flat='#0d0a12', rim=False)
        im, d = cv.new()
        poly(d, self.L(hs([(17, 4), (18, 7.5 + jaw * 2), (19, 4)])))
        poly(d, self.L(hs([(12.5, 4.2), (13.5, 6.5 + jaw * 2), (14.5, 4.2)])))
        cv.add(im, pal['horn'])
        if pal.get('scars'):
            im, d = cv.new()
            d.line([P(*self.M(*hs([(6, -8)])[0])), P(*self.M(*hs([(10, 1)])[0]))], fill=1, width=max(1, int(K * 0.6)))
            cv.add(im, None, flat=pal['pale'][3], rim=False)
        im, d = cv.new()
        ex, ey = self.M(*hs([(9, -3.5)])[0])
        er = max(0.6, K * 0.8)
        d.ellipse([ex - er, ey - er * 0.55, ex + er, ey + er * 0.55], fill=1)
        cv.add_overlay(im, pal['eye'])
        return cv.render()

    # ---- boar -------------------------------------------------------------
    def _boar(self, p):
        K, pal = self.K, self.pal
        cv = Canvas(self.cell, self.cell)
        bx, by = p['dx'], -16 + p['dy']
        tilt = p.get('tilt', 0) * 0.6
        body = lambda pts: [(bx + q[0], by + q[1]) for q in rot(pts, (0, 0), tilt)]
        t = p.get('tail', 0)
        tb = body([(-19, -4)])[0]
        im, d = cv.new(); limb(d, self.L([tb, (tb[0] - 3, tb[1] - 2 - t * 0.4), (tb[0] - 4, tb[1] + 1 - t * 0.6)]), 1.6 * K); cv.add(im, pal['dark'])
        hips = [body([(-12, 4)])[0], body([(10, 5)])[0]]
        # boar legs: short and thick; the stride is shrunk so it stays under the barrel
        self._legs(cv, p, hips, 5.8, 6.2, 7.0, 3.0, near=False, shrink=(BOAR_SHRINK, 0.7))
        im, d = cv.new()
        back = [(-20, -3), (-15, -10), (-5, -13), (4, -17), (11, -17), (17, -12)]
        poly(d, self.L(body(back + [(20, -2), (19, 4), (13, 9), (-2, 9), (-14, 8), (-20, 3)])))
        cv.add(im, pal['body'])
        im, d = cv.new()
        poly(d, self.L(body([(-14, 5), (-2, 7), (13, 7), (9, 3), (-6, 3)])))
        cv.add(im, pal['pale'], darken=1, rim=False)
        # bristle crest along the spine, tallest over the shoulder hump
        im, d = cv.new()
        for i in range(12):
            f = i / 11
            x = -16 + f * 31
            k = min(len(back) - 2, int(f * (len(back) - 1)))
            u = f * (len(back) - 1) - k
            yb = back[k][1] * (1 - u) + back[k + 1][1] * u + 1.5
            h = 3 + 4 * math.sin(math.pi * min(1, f * 1.3))
            poly(d, self.L(body([(x - 1.8, yb + 1), (x + 1.8, yb + 0.5), (x - 1.2, yb - h)])))
        cv.add(im, pal['dark'])
        if pal.get('armour'):
            # riveted iron plates: a pauldron over the shoulder and a band over the haunch
            im, d = cv.new()
            poly(d, self.L(body([(3, -14), (13, -14), (18, -8), (18, 2), (8, 2), (3, -6)])))
            poly(d, self.L(body([(-16, -7), (-8, -11), (-6, -2), (-14, 0)])))
            cv.add(im, pal['metal'], sep=True)
            im, d = cv.new()
            for q in [(6, -11), (11, -11), (16, -6), (16, 0), (9, -1), (-12, -6), (-8, -6)]:
                d.point(P(*self.M(*body([q])[0])), fill=1)
            cv.add(im, None, flat='#e0e4ec', rim=False)
        if pal.get('scars'):
            im, d = cv.new()
            for a0, b0 in [((-9, 0), (-4, 5)), ((-3, -7), (1, -1))]:
                d.line([P(*self.M(*body([a0])[0])), P(*self.M(*body([b0])[0]))], fill=1, width=max(1, int(K * 0.7)))
            cv.add(im, None, flat=pal['pale'][3], rim=False)
        self._legs(cv, p, hips, 5.8, 6.2, 7.4, 3.2, near=True, shrink=(BOAR_SHRINK, 0.7))
        # head: a big low wedge, ear, pale snout disc, curved tusks
        hx, hy = body([(18, -4)])[0]
        ha = p.get('head', 0) * 0.6
        jaw = p.get('jaw', 0)
        hs = lambda pts: [(hx + q[0], hy + q[1]) for q in rot(pts, (0, 0), ha)]
        tus = lambda s: [(13 + s, 6), (18 + s, 5), (21 + s, 0), (20.5 + s * 0.5, -5)]
        im, d = cv.new(); taper(d, self.L(hs(tus(-2.5))), 2.4 * K, 1.2 * K); cv.add(im, pal['horn'], darken=1)
        im, d = cv.new()
        poly(d, self.L(hs([(1, 6 + jaw), (9, 7.5 + jaw * 2), (15, 7.5 + jaw * 2.5), (13, 10 + jaw * 2), (3, 10)])))
        cv.add(im, pal['body'], darken=1)
        im, d = cv.new()
        poly(d, self.L(hs([(-7, -7), (2, -11), (10, -8), (16, -3), (19, 2), (17, 7), (8, 9), (-2, 9), (-8, 3)])))
        cv.add(im, pal['body'])
        im, d = cv.new(); poly(d, self.L(hs([(-1, -9), (-3, -16), (4, -10)]))); cv.add(im, pal['body'], darken=1)
        im, d = cv.new(); poly(d, self.L(hs([(15.5, -2), (19.5, -1), (20.5, 4.5), (17, 6)]))); cv.add(im, pal['pale'])
        im, d = cv.new()
        for nx in (17.4, 19.2):
            d.point(P(*self.M(*hs([(nx, 2.2)])[0])), fill=1)
        cv.add(im, None, flat='#0d0a12', rim=False)
        if pal.get('armour'):
            im, d = cv.new()
            poly(d, self.L(hs([(-4, -8), (3, -11), (10, -8), (13, -4), (6, -2.5), (-2, -3.5)])))
            cv.add(im, pal['metal'], sep=True)
            im, d = cv.new()
            poly(d, self.L(hs([(2, -10), (4, -16), (6.5, -10)])))
            cv.add(im, pal['metal'])
        im, d = cv.new(); taper(d, self.L(hs(tus(0))), 3.0 * K, 1.4 * K); cv.add(im, pal['horn'], sep=True)
        im, d = cv.new()
        ex, ey = self.M(*hs([(9, -4)])[0])
        er = max(0.6, K * 0.7)
        d.ellipse([ex - er, ey - er * 0.55, ex + er, ey + er * 0.55], fill=1)
        cv.add_overlay(im, pal['eye'])
        return cv.render()


def _p(**kw):
    p = dict(dx=0, dy=0, tilt=0, head=0, jaw=0, tail=0, paws=[(-12, 0), (8, 0), (-9, 0), (11, 0)])
    p.update(kw)
    return p


def poses(gait=TROT):
    """the beast.py motion set (idle, walk, attack, hit, guard, death, attack2, pounce skill, howl victory)"""
    idle = [_p(dy=b, tail=t, jaw=j) for b, t, j in zip([0, 0, 1, 1, 1, 0], [0, 1, 2, 2, 1, 0], [0, 0, 0.2, 0.3, 0.2, 0])]
    walk = quad_walk(_p, gait)
    attack = [
        _p(dx=-3, dy=2, tilt=6, head=8, jaw=0.2, paws=[(-14, 0), (6, 0), (-11, 0), (8, 0)]),
        _p(dx=-5, dy=3, tilt=8, head=10, jaw=0.4, paws=[(-15, 0), (5, 0), (-12, 0), (7, 0)]),
        _p(dx=10, dy=-4, tilt=-10, head=-12, jaw=1, tail=4, paws=[(-8, -2), (18, -4), (-5, -1), (20, -3)]),
        _p(dx=12, dy=-1, tilt=-4, head=-4, jaw=1, tail=4, paws=[(-6, 0), (20, 0), (-3, 0), (22, 0)]),
        _p(dx=5, dy=0, tilt=0, head=0, jaw=0.5, tail=2, paws=[(-9, 0), (13, 0), (-6, 0), (15, 0)]),
        _p(dx=1, jaw=0.1),
    ]
    hit = [_p(dx=-5, dy=-1, tilt=-12, head=-18, jaw=0.8, tail=-2, paws=[(-15, 0), (5, -2), (-12, 0), (8, -3)]),
           _p(dx=-6, dy=0, tilt=-14, head=-20, jaw=0.9, tail=-3, paws=[(-16, 0), (5, -1), (-13, 0), (7, -2)]),
           _p(dx=-3, tilt=-5, head=-6, jaw=0.3), _p(dx=-1)]
    attack2 = [
        _p(dx=-2, dy=-1, tilt=-14, head=-12, jaw=0.4, tail=2, paws=[(-14, 0), (10, -8), (-11, 0), (12, -10)]),
        _p(dx=-2, dy=-3, tilt=-22, head=-18, jaw=0.7, tail=3, paws=[(-14, 0), (12, -13), (-11, 0), (14, -15)]),
        _p(dx=8, dy=1, tilt=8, head=12, jaw=1, tail=4, paws=[(-6, 0), (20, 0), (-3, 0), (23, -1)]),
        _p(dx=9, dy=2, tilt=10, head=14, jaw=0.8, tail=4, paws=[(-5, 0), (21, 0), (-2, 0), (24, 0)]),
        _p(dx=4, tilt=3, head=4, jaw=0.3, tail=2, paws=[(-9, 0), (13, 0), (-6, 0), (15, 0)]),
        _p(dx=1, jaw=0.1),
    ]
    skill = [
        _p(dx=-4, dy=4, tilt=8, head=8, jaw=0.2, tail=1, paws=[(-14, 0), (5, 0), (-11, 0), (7, 0)]),
        _p(dx=2, dy=-4, tilt=-18, head=-12, jaw=0.5, tail=5, paws=[(-24, 0), (16, -12), (-21, -1), (18, -13)]),
        _p(dx=6, dy=-8, tilt=-2, head=-6, jaw=1, tail=7, paws=[(-24, -12), (32, -16), (-21, -11), (34, -15)]),
        _p(dx=10, dy=-5, tilt=12, head=12, jaw=1, tail=7, paws=[(-2, -13), (28, -3), (1, -12), (31, -4)]),
        _p(dx=13, dy=4, tilt=10, head=16, jaw=1, tail=4, paws=[(-4, 0), (25, 0), (-1, 0), (29, 0)]),
        _p(dx=12, dy=4, tilt=9, head=12, jaw=0.8, tail=4, paws=[(-4, 0), (24, 0), (-1, 0), (26, 0)]),
        _p(dx=6, dy=1, tilt=3, head=4, jaw=0.4, tail=2, paws=[(-8, 0), (15, 0), (-5, 0), (17, 0)]),
        _p(dx=1, jaw=0.1),
    ]
    victory = [_p(dy=-1, tilt=-12, head=-50 - k * 2, jaw=1.0, tail=3 + k % 2, paws=[(-13, 0), (8, 0), (-10, 0), (11, 0)]) for k in (0, 2, 3, 1)]
    guard = [_p(dy=2, head=10), _p(dy=3, head=12, dx=-1), _p(dy=3, head=12, dx=-1), _p(dy=1, head=4)]
    death = [
        _p(dx=-3, tilt=-8, head=-12, jaw=0.8),
        _p(dx=-3, dy=3, tilt=-4, head=-6, jaw=0.6),
        _p(dx=-2, dy=7, tilt=4, head=10, jaw=0.4, paws=[(-14, 0), (10, 0), (-11, 0), (13, 0)]),
        _p(dx=-1, dy=10, tilt=8, head=20, jaw=0.3, paws=[(-16, 0), (12, 0), (-13, 0), (15, 0)]),
        _p(dx=0, dy=12, tilt=10, head=26, jaw=0.2, paws=[(-17, 0), (13, 0), (-14, 0), (16, 0)]),
        _p(dx=0, dy=12, tilt=10, head=28, jaw=0.2, paws=[(-17, 0), (13, 0), (-14, 0), (16, 0)]),
    ]
    return dict(idle=idle, walk=walk, attack=attack, hit=hit, guard=guard, death=death, attack2=attack2, skill=skill, victory=victory)


def boar_poses(gait=TROT):
    """boars do not rear or howl: the howl becomes a snorting toss of the tusks"""
    ps = poses(gait)
    ps['victory'] = [_p(dy=0, tilt=-4, head=-14 + k * 6, jaw=0.6, tail=2 + k % 2) for k in (0, 2, 3, 1)]
    ps['attack2'] = [dict(x, tilt=x['tilt'] * 0.4, paws=[(px, max(py, -3)) for px, py in x['paws']]) for x in ps['attack2']]
    return ps


def boss_poses(species: str) -> dict:
    """extra rows for the beast bosses only (appended after the shared rows, so no existing row moves):
    howl (rear the head back and bellow; boars toss the tusks and snort), stomp (rear onto the hind legs and
    slam the forepaws down, contact 3) and charge (a low wind-up: head down, a hind paw scraping the ground)"""
    boar = species == 'boar'
    if boar:
        howl = [_p(dy=2, tilt=4, head=10, jaw=0.2),
                _p(dy=0, tilt=-6, head=-18, jaw=0.7, tail=2),
                _p(dy=-1, tilt=-8, head=-26, jaw=1.0, tail=3),
                _p(dy=-1, tilt=-8, head=-22, jaw=1.0, tail=4, dx=0.6),
                _p(dy=-1, tilt=-7, head=-26, jaw=0.9, tail=3),
                _p(dy=0, tilt=-2, head=-6, jaw=0.2)]
    else:
        howl = [_p(dy=2, tilt=4, head=10, jaw=0.2),
                _p(dy=-1, tilt=-10, head=-35, jaw=0.6, tail=2),
                _p(dy=-2, tilt=-14, head=-52, jaw=1.0, tail=3),
                _p(dy=-2, tilt=-14, head=-55, jaw=1.0, tail=4, dx=0.6),
                _p(dy=-2, tilt=-13, head=-50, jaw=0.9, tail=3),
                _p(dy=0, tilt=-3, head=-10, jaw=0.2)]
    r = 0.5 if boar else 1.0       # boars rear only a little
    up = -7 if boar else -16
    stomp = [
        _p(dx=-3, dy=2, tilt=6, head=8, jaw=0.2, paws=[(-14, 0), (6, 0), (-11, 0), (8, 0)]),
        _p(dx=-2, dy=-3 * r, tilt=-22 * r, head=-16 * r, jaw=0.6, tail=3, paws=[(-14, 0), (12, up + 2), (-11, 0), (14, up)]),
        _p(dx=-2, dy=-4 * r, tilt=-26 * r, head=-18 * r, jaw=0.7, tail=4, paws=[(-14, 0), (12, up), (-11, 0), (14, up - 2)]),
        _p(dx=6, dy=3, tilt=10, head=14, jaw=1, tail=5, paws=[(-8, 0), (18, 0), (-5, 0), (21, 0)]),
        _p(dx=6, dy=4, tilt=11, head=16, jaw=0.9, tail=4, paws=[(-8, 0), (18, 0), (-5, 0), (21, 0)]),
        _p(dx=3, dy=1, tilt=3, head=4, jaw=0.3, tail=2, paws=[(-10, 0), (12, 0), (-7, 0), (14, 0)]),
        _p(dx=1, jaw=0.1),
    ]
    charge = [
        _p(dx=-4, dy=3, tilt=6, head=14, jaw=0.3, tail=-1, paws=[(-15, 0), (5, 0), (-12, 0), (8, 0)]),
        _p(dx=-4, dy=3, tilt=6, head=15, jaw=0.4, tail=-1, paws=[(-18, -2), (5, 0), (-12, 0), (8, 0)]),
        _p(dx=-5, dy=4, tilt=7, head=14, jaw=0.3, tail=-2, paws=[(-15, 0), (5, 0), (-13, 0), (8, 0)]),
        _p(dx=-5, dy=4, tilt=7, head=15, jaw=0.5, tail=-2, paws=[(-15, 0), (5, 0), (-16, -3), (8, 0)]),
    ]
    return dict(howl=howl, stomp=stomp, charge=charge)


def build(species: str, pal: dict, K: float = 1.0, cell: int = 96, X0: float = 44, Y0: float = 86, boss: bool = False):
    b = Beast(species, pal, K, cell, X0, Y0)
    g = gait_for(K)
    ps = boar_poses(g) if species == 'boar' else poses(g)
    if boss:
        ps.update(boss_poses(species))
    return {k: [b.draw(p) for p in v] for k, v in ps.items()}, cell
