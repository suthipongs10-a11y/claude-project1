"""Scalable quadruped rig for the tower's beasts: wolves (gray wolf, pup, hellhound, shade wolf, the pack lord
Grayfang and the Moonshadow twins) and boars (tusk boar, the boar king Ironhide); and the deep-floor legend
bosses that are not people: the black dragon Vorthrax (a winged quadruped), the phoenix Solmara (a great fire
bird) and the medusa Sythera (a woman's torso on a coiled serpent body).

Same pose language as beast.py (dx, dy, tilt, head, jaw, tail, paws; CONTACT / AIR shared), but every
coordinate is drawn in body units and scaled by K, so a boss is a genuinely bigger animal drawn at its own
resolution (not an upscaled sprite). Species shape the body; a palette dict colours it.
"""
from __future__ import annotations

import math

from beast import TROT, PROWL, quad_walk, walk_gait as beast_walk_gait
from pixel import RAMPS, GLOW, Canvas, P, disc, ik2, limb, polar, poly, rot, taper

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

# legend bosses (floors 45-80)
# dragon: body = scale plate, dark = dorsal / back, pale = belly plates, horn = horns / claws / teeth,
# mem = wing membrane, eye = glow (also the breath glow in the open mouth)
BLACK_DRAGON = dict(body=['#0a080e', '#1a1424', '#2e2440', '#4a3a64'], dark=['#060408', '#0e0a14', '#1a1426', '#2a2040'],
                    pale=['#241a30', '#43325a', '#6a5288', '#9a80b8'], horn=['#1e1a24', '#3e3848', '#6a6278', '#a89cb8'],
                    mem=['#120a1c', '#2a1440', '#44206a', '#6a3a98'], eye=GLOW['abyss'][1], breath=GLOW['abyss'][2])
# Fire Dragon / Ice Dragon: the black dragon's rig with their own palettes and the optional parts below
#   spines   taller dorsal spines along the back and neck (ramp)          frill  a fan of spines behind the jaw (ramp)
#   antlers  branching horns swept back from the brow (ramp)              tailglow  a lit tip on the tail spade (colour)
#   maw      the open mouth glows in this colour at any jaw opening       (all absent on the black dragon: it is drawn as before)
FIRE_DRAGON = dict(body=['#2a0806', '#661408', '#b8300c', '#ee6418'], dark=['#140403', '#2c0905', '#521208', '#7e1c0a'],
                   pale=['#6a2208', '#b8501a', '#f08a2c', '#ffd070'], horn=['#2a1810', '#5a3a22', '#a07a48', '#e6cc90'],
                   mem=['#340806', '#7a1608', '#c43a0c', '#ff8424'], eye=GLOW['orange'][2], breath=GLOW['orange'][2],
                   spines=['#5a1206', '#b8300c', '#ff7a1c', '#ffd868'], frill=['#4a0e06', '#a02a0a', '#e85a14', '#ffb040'],
                   tailglow='#ff9a30', maw='#ffb040')
ICE_DRAGON = dict(body=['#12243a', '#2a5078', '#5a92c0', '#9ad0ee'], dark=['#08142a', '#14304c', '#2a5478', '#4a7ca8'],
                  pale=['#5a88aa', '#9ccae4', '#d4eefa', '#ffffff'], horn=['#3e5e80', '#7eaccc', '#c4e2f4', '#f6fcff'],
                  mem=['#162a48', '#366494', '#78b2dc', '#c4eafa'], eye=GLOW['ice'][2], breath=GLOW['ice'][2],
                  spines=['#3a6a96', '#78b4de', '#c0e8fa', '#ffffff'], antlers=['#3e5e80', '#86b6d6', '#cce8f8', '#ffffff'],
                  tailglow='#a8ecff', maw='#a8ecff')

# phoenix: body = flame plumage, dark = deep red under-feathers, pale = golden breast / coverts, horn = beak / talons
PHOENIX = dict(body=['#6a1a08', '#c0441a', '#ff8a2a', '#ffd060'], dark=['#3a0a06', '#7a1a0c', '#b8341a', '#ff6a2a'],
               pale=['#a8541a', '#ffa030', '#ffd870', '#fff4c0'], horn=['#5a3a10', '#a8781e', '#e8c040', '#fff0a0'],
               eye=GLOW['storm'][2], flame=GLOW['orange'][2])
# medusa: body = serpent scale, dark = scale bands, pale = belly scutes, skin = the woman's skin (cold jade),
# horn = claws / fangs, metal = bronze breastplate, hair = the snakes, eye = the petrifying gaze
MEDUSA = dict(body=['#0e1c12', '#1e3a24', '#346038', '#5a8a4a'], dark=['#08100a', '#122216', '#1e3424', '#2e4a30'],
              pale=['#4a4a2a', '#8a8a4a', '#bcb86a', '#e8e0a0'], skin=['#1e3428', '#3e6450', '#6a9a7a', '#a8d0aa'],
              horn=RAMPS['bone'], metal=RAMPS['gold'], hair=['#0c1a0e', '#1e3c1c', '#3a6a2a', '#6aa040'],
              eye=GLOW['storm'][1])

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
        if self.sp == 'dragon':
            return self._dragon(p)
        if self.sp == 'phoenix':
            return self._phoenix(p)
        if self.sp == 'naga':
            return self._naga(p)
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


    # ---- legend: black dragon ---------------------------------------------
    def _wing(self, cv, root, ang, span, ramp, bone, darken, rag=False):
        """a bat / dragon wing: an arm bone up to the wrist, four finger bones fanning out, membrane between
        them scalloped along the trailing edge. `ang` is the arm direction (deg, screen space, -90 = straight up)"""
        K = self.K
        wrist = polar(root, ang, span * 0.42)
        tips = [polar(wrist, ang - 30 + i * 38, span * (0.66 - i * 0.09)) for i in range(4)]
        back = (root[0] - span * 0.4, root[1] + span * 0.08)
        im, d = cv.new()
        outline = [root, wrist, tips[0]]
        for i in range(1, 4):
            a, b = tips[i - 1], tips[i]
            mid = ((a[0] + b[0]) / 2 + (wrist[0] - (a[0] + b[0]) / 2) * 0.28, (a[1] + b[1]) / 2 + (wrist[1] - (a[1] + b[1]) / 2) * 0.28)
            outline += [mid, b]
        bm = ((tips[3][0] + back[0]) / 2 + (wrist[0] - (tips[3][0] + back[0]) / 2) * 0.25, (tips[3][1] + back[1]) / 2 + (wrist[1] - (tips[3][1] + back[1]) / 2) * 0.25)
        outline += [bm, back]
        poly(d, self.L(outline))
        cv.add(im, ramp, darken=darken)
        im, d = cv.new()
        taper(d, self.L([root, wrist]), 2.6 * K, 1.8 * K)
        for tp in tips:
            taper(d, self.L([wrist, tp]), 1.5 * K, 0.6 * K)
        cv.add(im, bone, darken=darken, sep=True)
        im, d = cv.new()
        claw = polar(wrist, ang - 80, 3.2)
        taper(d, self.L([wrist, claw]), 1.4 * K, 0.5 * K)
        cv.add(im, self.pal['horn'], darken=darken)

    def _dragon(self, p):
        K, pal = self.K, self.pal
        cv = Canvas(self.cell, self.cell)
        bx, by = p['dx'], -22 + p['dy']
        tilt = p.get('tilt', 0)
        body = lambda pts: [(bx + q[0], by + q[1]) for q in rot(pts, (0, 0), tilt)]
        t, jaw, ha = p.get('tail', 0), p.get('jaw', 0), p.get('head', 0)
        # wing beat: the tail / rear values of every row drive a lift, so idle breathes and the roars spread wide
        lift = max(-14, min(34, t * 5 - tilt * 0.6))
        # far wing (behind everything)
        self._wing(cv, body([(4, -11)])[0], -122 - lift, 54, pal['mem'], pal['dark'], 2)
        # long tail: thick root, sweeping back and down, a spade at the end
        tb = body([(-15, -3)])[0]
        tail = [tb, (tb[0] - 8, tb[1] + 2 - t * 0.4), (tb[0] - 15, tb[1] + 8 - t * 0.9), (tb[0] - 21, tb[1] + 15 - t * 1.4),
                (tb[0] - 28, tb[1] + 18 - t * 2.0)]
        cv.tex = 'scale'
        im, d = cv.new(); taper(d, self.L(tail), 10 * K, 2.4 * K); cv.add(im, pal['body'], darken=1)
        cv.tex = None
        im, d = cv.new()
        e = tail[-1]
        poly(d, self.L([(e[0] + 2, e[1] - 1), (e[0] - 4, e[1] - 5), (e[0] - 8, e[1] + 1), (e[0] - 3, e[1] + 4)]))
        for i in range(1, 4):
            a = tail[i]
            poly(d, self.L([(a[0] - 2.4, a[1] - 3.2 + i * 0.6), (a[0] + 1.6, a[1] - 3.6 + i * 0.6), (a[0] - 1.6, a[1] - 7.5 + i * 0.9)]))
        cv.add(im, pal['dark'], darken=1)
        if pal.get('tailglow'):
            im, d = cv.new()
            er = 2.6 * K
            ex, ey = self.M(e[0] - 3, e[1] + 0.5)
            d.ellipse([ex - er, ey - er, ex + er, ey + er], fill=1)
            cv.add_overlay(im, pal['tailglow'])
        hips = [body([(-11, 3)])[0], body([(10, 4)])[0]]
        self._legs(cv, p, hips, 9.0, 9.5, 7.6, 4.0, near=False)
        # torso: a heavy barrel, scale plated
        cv.tex = 'scale'
        im, d = cv.new()
        poly(d, self.L(body([(-17, -4), (-10, -10), (2, -13), (12, -13), (18, -8), (19, 4), (12, 10), (2, 9), (-8, 7), (-16, 4)])))
        cv.add(im, pal['body'])
        cv.tex = None
        # banded belly plates
        im, d = cv.new()
        poly(d, self.L(body([(-12, 4), (-2, 7), (8, 8), (14, 8), (17, 3), (10, 3), (0, 3), (-10, 1)])))
        cv.add(im, pal['pale'], darken=1)
        im, d = cv.new()
        for x0 in (-8, -3, 2, 7, 12):
            a0, b0 = body([(x0, 2)])[0], body([(x0 + 0.6, 7.5)])[0]
            d.line([P(*self.M(*a0)), P(*self.M(*b0))], fill=1, width=max(1, int(K * 0.5)))
        cv.add(im, None, flat=pal['pale'][0], rim=False)
        # dorsal spikes along the spine
        im, d = cv.new()
        for x0, y0, h in ((-14, -5, 4), (-9, -9, 5), (-3, -11.5, 6), (3, -13, 6.5), (9, -13, 6), (14, -11, 5)):
            poly(d, self.L(body([(x0 - 2.2, y0 + 1), (x0 + 2.2, y0 + 0.6), (x0 - 1.4, y0 - h)])))
        cv.add(im, pal['horn'], darken=1)
        if pal.get('spines'):
            im, d = cv.new()
            for x0, y0, h in ((-12, -7, 7), (-7, -10.5, 9), (-1, -12.5, 10), (5, -13.5, 10.5), (11, -12.5, 9), (16, -9.5, 7)):
                poly(d, self.L(body([(x0 - 1.8, y0 + 1.4), (x0 + 1.8, y0 + 1.0), (x0 + 0.2, y0 - h)])))
            cv.add(im, pal['spines'], darken=0)
        self._legs(cv, p, hips, 9.0, 9.5, 8.2, 4.4, near=True)
        # claws on the near forepaw
        im, d = cv.new()
        for i in (1, 3):
            fx, fy = p['paws'][i]
            fy -= 1
            for k in range(3):
                poly(d, self.L([(fx + 3 + k * 1.5, fy - 0.5), (fx + 5.5 + k * 1.5, fy + 0.8), (fx + 3 + k * 1.5, fy + 0.9)]))
        cv.add(im, pal['horn'])
        # neck: an arched serpent neck up to the head
        n0 = body([(14, -7)])[0]
        na = math.radians(-58 + ha * 0.45)
        n1 = (n0[0] + math.cos(na) * 11 + 1, n0[1] + math.sin(na) * 11)
        n2 = (n0[0] + math.cos(na) * 21 + 5, n0[1] + math.sin(na) * 21)
        cv.tex = 'scale'
        im, d = cv.new(); taper(d, self.L([n0, n1, n2]), 11 * K, 6.5 * K); cv.add(im, pal['body'], sep=True)
        cv.tex = None
        im, d = cv.new()
        for f in (0.15, 0.45, 0.75):
            q = (n0[0] + (n2[0] - n0[0]) * f, n0[1] + (n2[1] - n0[1]) * f)
            poly(d, self.L([(q[0] - 3.4, q[1] - 2), (q[0] - 0.8, q[1] - 3), (q[0] - 4.4, q[1] - 6.5)]))
        cv.add(im, pal['horn'], darken=1)
        # head: long horned skull, a jaw that drops open (the breath glows inside)
        hx, hy = n2
        hs = lambda pts: [(hx + q[0] * 1.2, hy + q[1] * 1.2) for q in rot(pts, (0, 0), ha * 0.6 + 8)]
        im, d = cv.new()
        poly(d, self.L(hs([(0, 2), (6, 3 + jaw * 2.5), (14, 4 + jaw * 5.5), (16, 5.5 + jaw * 6), (12, 7 + jaw * 5), (2, 6)])))
        cv.add(im, pal['body'], darken=1)
        if jaw > (0.2 if pal.get('maw') else 0.45):
            im, d = cv.new()
            poly(d, self.L(hs([(3, 2.6), (14, 2.4 + jaw * 2.2), (12, 4 + jaw * 4.6), (4, 4.6)])))
            cv.add_overlay(im, pal['breath'] if jaw > 0.8 else pal['maw'] if pal.get('maw') else pal['eye'])
        im, d = cv.new()
        poly(d, self.L(hs([(-4, -3), (2, -6), (9, -5), (15, -2.6), (18, -1), (18.5, 1.6), (12, 2.6), (2, 3.4), (-4, 2.5)])))
        cv.add(im, pal['body'])
        im, d = cv.new()
        poly(d, self.L(hs([(6, -5.5), (12, -3.8), (12, -2.6), (5, -3.8)])))
        cv.add(im, pal['dark'], rim=False)
        # horns: two swept back, a small one on the snout
        im, d = cv.new()
        taper(d, self.L(hs([(0, -4), (-5, -7), (-9, -7), (-12, -5)])), 2.8 * K, 0.6 * K)
        taper(d, self.L(hs([(3, -5), (-1, -9), (-4, -11)])), 2.2 * K, 0.5 * K)
        poly(d, self.L(hs([(14, -2.2), (16, -5.5), (16.5, -1.6)])))
        cv.add(im, pal['horn'], sep=True)
        if pal.get('frill'):
            # a fan of spines behind the jaw
            im, d = cv.new()
            for a0, ln in ((-30, 9), (-10, 11), (10, 11), (30, 9)):
                ra = math.radians(a0 + 195)
                b0 = hs([(1, -1)])[0]
                poly(d, self.L([(b0[0] + math.cos(ra + 0.35) * 2.2, b0[1] + math.sin(ra + 0.35) * 2.2), (b0[0] + math.cos(ra - 0.35) * 2.2, b0[1] + math.sin(ra - 0.35) * 2.2),
                                (b0[0] + math.cos(ra) * ln, b0[1] + math.sin(ra) * ln)]))
            cv.add(im, pal['frill'], darken=0)
        if pal.get('antlers'):
            # branching antlers swept back from the brow
            im, d = cv.new()
            taper(d, self.L(hs([(2, -5), (-3, -9), (-9, -12), (-15, -12)])), 2.4 * K, 0.6 * K)
            taper(d, self.L(hs([(-4, -9.6), (-6, -14), (-5, -17.5)])), 1.7 * K, 0.55 * K)
            taper(d, self.L(hs([(-9, -11.8), (-12, -15.5), (-13, -19)])), 1.5 * K, 0.55 * K)
            taper(d, self.L(hs([(0, -5.5), (-3, -12), (-1, -16)])), 1.7 * K, 0.55 * K)
            cv.add(im, pal['antlers'], sep=True)
        im, d = cv.new()
        for x0 in (7, 10.5, 13.5):
            poly(d, self.L(hs([(x0, 2.6), (x0 + 0.8, 5 + jaw * 1.5), (x0 + 1.6, 2.6)])))
        cv.add(im, pal['horn'], rim=False)
        im, d = cv.new()
        ex, ey = self.M(*hs([(8, -2.6)])[0])
        er = max(0.8, K * 0.9)
        d.ellipse([ex - er, ey - er * 0.5, ex + er, ey + er * 0.5], fill=1)
        cv.add_overlay(im, pal['eye'])
        # near wing, half folded over the shoulder so the body still reads
        self._wing(cv, body([(5, -12)])[0], -112 - lift * 0.9, 50, pal['mem'], pal['dark'], 0)
        return cv.render()

    # ---- legend: phoenix -----------------------------------------------------
    def _ribbon(self, pts, w0, prof=None):
        """polygon of a ribbon along a polyline: width w0 at the root, shaped by `prof(f)`, pointed at the end"""
        prof = prof or (lambda f: 1 - f * f)
        n = len(pts) - 1
        left, right = [], []
        for i, (x, y) in enumerate(pts):
            a, b = pts[max(0, i - 1)], pts[min(n, i + 1)]
            dx, dy = b[0] - a[0], b[1] - a[1]
            L = math.hypot(dx, dy) or 1
            nx, ny = -dy / L, dx / L
            w = w0 * prof(i / n) / 2
            left.append((x + nx * w, y + ny * w)); right.append((x - nx * w, y - ny * w))
        return left + right[::-1]

    def _feather_wing(self, cv, root, ang, span, darken):
        """a great flight wing of flame feathers: the arm (root -> wrist -> tip) as the leading edge, long
        flight feathers hanging off it toward the back, longest at the tip, a golden band of coverts on top"""
        K, pal = self.K, self.pal
        wrist = polar(root, ang, span * 0.38)
        tip = polar(wrist, ang + 22, span * 0.5)
        n = 8
        arm = []
        for i in range(n + 1):
            f = i / n
            arm.append((root[0] + (wrist[0] - root[0]) * f * 2, root[1] + (wrist[1] - root[1]) * f * 2) if f <= 0.5
                       else (wrist[0] + (tip[0] - wrist[0]) * (f - 0.5) * 2, wrist[1] + (tip[1] - wrist[1]) * (f - 0.5) * 2))
        back = ang - 100            # the feathers hang back off the arm
        tips = [polar(q, back - f * 34, span * (0.3 + 0.42 * f)) for q, f in zip(arm, [i / n for i in range(n + 1)])]
        im, d = cv.new()
        pts = list(arm)
        for i in range(n, 0, -1):
            pts.append(tips[i])
            a, b = arm[i], arm[i - 1]
            notch = ((tips[i][0] + tips[i - 1][0]) / 2 * 0.75 + (a[0] + b[0]) / 2 * 0.25, (tips[i][1] + tips[i - 1][1]) / 2 * 0.75 + (a[1] + b[1]) / 2 * 0.25)
            pts.append(notch)
        pts.append(tips[0])
        poly(d, self.L(pts))
        cv.add(im, pal['body'], darken=darken)
        # dark quills between the flight feathers
        im, d = cv.new()
        for i in range(2, n + 1):
            q, tp = arm[i], tips[i]
            d.line([P(*self.M(*q)), P(*self.M(q[0] * 0.25 + tp[0] * 0.75, q[1] * 0.25 + tp[1] * 0.75))], fill=1, width=max(1, int(K * 0.45)))
        cv.add(im, None, flat=pal['dark'][1 + darken], rim=False)
        # coverts: golden band along the leading edge
        im, d = cv.new()
        cov = [polar(q, back - 10, span * (0.07 + 0.03 * (i / n))) for i, q in enumerate(arm)]
        poly(d, self.L(arm + cov[::-1]))
        cv.add(im, pal['pale'], darken=darken, sep=True)
        # white-hot flame tips on the longest feathers (overlay: drawn after the outline, reads as fire)
        if not darken:
            im, d = cv.new()
            for tp in tips[-4:]:
                disc(d, self.M(*tp), max(0.6, K * 0.5))
            cv.add_overlay(im, pal['flame'])

    def _phoenix(self, p):
        K, pal = self.K, self.pal
        cv = Canvas(self.cell, self.cell)
        bx, by = p['dx'], -26 + p['dy']
        tilt = p.get('tilt', 0)
        body = lambda pts: [(bx + q[0], by + q[1]) for q in rot(pts, (0, 0), tilt)]
        t, jaw, ha = p.get('tail', 0), p.get('jaw', 0), p.get('head', 0)
        beat = max(-18, min(36, t * 6 - tilt * 0.8))
        self._feather_wing(cv, body([(3, -9)])[0], -72 - beat * 0.7, 40, 1)
        # tail plumes: long flame streamers trailing back and down, curling up at the ends
        root = body([(-10, 1)])[0]
        for i, (dy0, ln, w) in enumerate(((-7, 0.8, 4.0), (-2, 1.0, 5.0), (2, 1.2, 5.8), (6, 1.0, 4.8), (10, 0.75, 3.8))):
            sway = t * (0.5 + i * 0.25) + (i - 2) * 2.5
            pts = [root, (root[0] - 12 * ln, root[1] + 4 + dy0 - sway * 0.4), (root[0] - 24 * ln, root[1] + 9 + dy0 * 1.4 - sway),
                   (root[0] - 33 * ln, root[1] + 6 + dy0 * 1.6 - sway * 1.6), (root[0] - 38 * ln, root[1] - 1 + dy0 - sway * 2)]
            prof = lambda f: 0.55 + 0.9 * math.sin(math.pi * min(1, f * 1.15)) * (1 - f * 0.6) - f * 0.5
            im, d = cv.new(); poly(d, self.L(self._ribbon(pts, w * 1.4, prof))); cv.add(im, pal['body'] if i % 2 == 0 else pal['dark'], darken=1 if i != 2 else 0)
            im, d = cv.new(); poly(d, self.L(self._ribbon(pts[1:], w * 0.6, lambda f: 0.4 + 0.8 * math.sin(math.pi * f)))); cv.add(im, pal['pale'], darken=1, rim=False)
        # legs: two slim legs under the body, talons on the ground
        paws = p['paws']
        for hip, i, dk in ((body([(-2, 6)])[0], 0, 1), (body([(2, 6)])[0], 2, 0)):
            fx, fy = paws[i][0] + 12 + (2 if i == 2 else 0), -1 + paws[i][1]
            knee = ik2(hip, (fx, fy), 9, 10, -1)
            im, d = cv.new(); taper(d, self.L([hip, knee, (fx, fy)]), 2.4 * K, 1.4 * K); cv.add(im, pal['horn'], darken=dk + 1)
            im, d = cv.new()
            for k in (-1, 0, 1):
                poly(d, self.L([(fx, fy - 1), (fx + 3 + k * 1.5, fy + 0.8 - abs(k) * 0.4), (fx + 0.5, fy + 0.6)]))
            poly(d, self.L([(fx, fy - 1), (fx - 3, fy + 0.6), (fx - 0.5, fy + 0.6)]))
            cv.add(im, pal['horn'], darken=dk)
        # body: a deep breast, tapering to the tail
        im, d = cv.new()
        poly(d, self.L(body([(-12, -1), (-6, -9), (3, -12), (10, -9), (13, -2), (10, 6), (2, 9), (-6, 7), (-11, 4)])))
        cv.add(im, pal['body'])
        im, d = cv.new()
        poly(d, self.L(body([(3, -9), (10, -6), (12, 0), (9, 6), (3, 7), (4, 0)])))
        cv.add(im, pal['pale'], rim=False)
        # neck and head: a slender neck, a hooked beak that opens, a crest of flame feathers
        n0 = body([(9, -8)])[0]
        na = math.radians(-70 + ha * 0.4)
        hx, hy = n0[0] + math.cos(na) * 9 + 2, n0[1] + math.sin(na) * 9
        im, d = cv.new(); taper(d, self.L([n0, (hx, hy)]), 6.5 * K, 4.6 * K); cv.add(im, pal['body'])
        hs = lambda pts: [(hx + q[0], hy + q[1]) for q in rot(pts, (0, 0), ha * 0.5)]
        im, d = cv.new()
        for i, (ax, ay, ln) in enumerate(((-2, -3, 9), (-3, -1, 11), (-3, 1, 8))):
            sw = math.sin(t * 0.8 + i) * 1.5
            a0 = hs([(ax, ay)])[0]
            a1 = hs([(ax - ln * 0.5, ay - ln * 0.6 + sw)])[0]
            a2 = hs([(ax - ln, ay - ln * 0.3 + sw * 1.5)])[0]
            taper(d, self.L([a0, a1, a2]), 2.6 * K, 0.6 * K)
        cv.add(im, pal['dark'], sep=True)
        im, d = cv.new(); disc(d, self.M(*hs([(1, 0)])[0]), 4.2 * K); cv.add(im, pal['body'])
        im, d = cv.new()
        poly(d, self.L(hs([(3, 0.6 + jaw * 0.6), (7.5, 1.5 + jaw * 2.4), (4, 2.6 + jaw * 1.4)])))
        cv.add(im, pal['horn'], darken=1)
        im, d = cv.new()
        poly(d, self.L(hs([(3, -2.2), (7, -1.2), (9, 1.2), (7.4, 1.2), (3.4, 0.8)])))
        cv.add(im, pal['horn'])
        im, d = cv.new()
        ex, ey = self.M(*hs([(2.4, -1.4)])[0])
        er = max(0.7, K * 0.7)
        d.ellipse([ex - er, ey - er * 0.6, ex + er, ey + er * 0.6], fill=1)
        cv.add_overlay(im, pal['eye'])
        self._feather_wing(cv, body([(-1, -9)])[0], -122 - beat, 46, 0)
        return cv.render()

    # ---- legend: medusa (naga) --------------------------------------------------
    def _naga(self, p):
        K, pal = self.K, self.pal
        cv = Canvas(self.cell, self.cell, band=True)
        dx, dy = p['dx'], p['dy']
        tilt = p.get('tilt', 0)
        t, jaw, ha = p.get('tail', 0), p.get('jaw', 0), p.get('head', 0)
        paws = p['paws']
        wig = (paws[0][0] + 12) * 0.35   # the walk cycle ripples the coil
        # serpent body: the tail tip far behind, a coil on the ground, rising in an S to the waist
        g = dx * 0.4
        W = (4 + dx, -25 + dy)
        # the tail end loops up behind her in a raised coil, then the body runs along the ground and rises
        loop = [(-13 + g, -12 - t * 0.6), (-18 + g, -18 - t * 0.8 + wig * 0.3), (-25 + g, -15 - wig * 0.3), (-25 + g, -8), (-18 + g, -5)]
        coil = [(-18 + g, -5), (-8 + g * 1.2, -5 + wig * 0.2), (2 + dx * 0.7, -6), (8 + dx * 0.9, -11 + dy * 0.4), (7 + dx, -18 + dy * 0.8), W]
        cv.tex = 'scale'
        im, d = cv.new(); taper(d, self.L(loop), 2.4 * K, 9.5 * K); cv.add(im, pal['body'], darken=1)
        im, d = cv.new(); taper(d, self.L(coil[:3]), 10 * K, 11.5 * K); cv.add(im, pal['body'], sep=True)
        im, d = cv.new(); taper(d, self.L(coil[2:]), 11.5 * K, 8.5 * K); cv.add(im, pal['body'])
        cv.tex = None
        # pale belly scutes along the front of the rising body
        im, d = cv.new()
        belly = [(q[0] + 2.4, q[1] + 0.6) for q in coil[4:]]
        taper(d, self.L(belly), 5 * K, 4 * K)
        cv.add(im, pal['pale'], rim=False)
        im, d = cv.new()
        for i in range(len(belly) - 1):
            a, b = belly[i], belly[i + 1]
            for f in (0.3, 0.7):
                q = (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)
                d.line([P(*self.M(q[0] - 2, q[1])), P(*self.M(q[0] + 2, q[1]))], fill=1, width=max(1, int(K * 0.45)))
        cv.add(im, None, flat=pal['pale'][0], rim=False)
        # dark bands across the coil
        im, d = cv.new()
        for i in range(0, 4):
            a = coil[i]
            d.line([P(*self.M(a[0] - 1, a[1] - 4)), P(*self.M(a[0] + 1, a[1] + 4))], fill=1, width=max(1, int(K * 0.9)))
        cv.add(im, None, flat=pal['dark'][2], rim=False)
        # torso, leaning with the pose
        tr = lambda pts: [(W[0] + q[0], W[1] + q[1]) for q in rot(pts, (0, 0), tilt * 0.8)]
        sh_f, sh_b = tr([(5, -15)])[0], tr([(-4, -15)])[0]

        def arm(sh, paw, dk):
            hand = (W[0] + 7 + (paw[0] - 10) * 0.9, W[1] - 3 + paw[1] * 1.1)
            el = ik2(sh, hand, 7.5, 7.5, -1)
            im, d = cv.new(); taper(d, self.L([sh, el, hand]), 3.6 * K, 2.2 * K); cv.add(im, pal['skin'], darken=dk)
            im, d = cv.new(); disc(d, self.M(*el), 1.0 * K); taper(d, self.L([el, (el[0] * 0.45 + hand[0] * 0.55, el[1] * 0.45 + hand[1] * 0.55)]), 2.8 * K, 2.6 * K)
            cv.add(im, pal['metal'], darken=dk + 1, rim=False)
            im, d = cv.new()
            for k in (-1, 0, 1):
                poly(d, self.L([(hand[0], hand[1] - 0.8), (hand[0] + 3.4, hand[1] + k * 1.4), (hand[0] + 0.4, hand[1] + 0.8)]))
            cv.add(im, pal['horn'], darken=dk)
        arm(sh_b, paws[1], 1)
        im, d = cv.new()
        poly(d, self.L(tr([(-4.5, 1), (4.5, 1), (5, -5), (6.5, -10), (7.5, -14), (5, -16.5), (-4, -16.5), (-6.5, -14), (-6, -10), (-5, -5)])))
        cv.add(im, pal['skin'])
        # bronze breastplate and a scaled girdle where the woman becomes the snake
        im, d = cv.new()
        poly(d, self.L(tr([(-5, -9.5), (6, -9.5), (6.8, -12.5), (4, -15), (0.6, -13.6), (-3, -15), (-5.8, -12.5)])))
        cv.add(im, pal['metal'], sep=True)
        im, d = cv.new()
        poly(d, self.L(tr([(-5.2, 1.5), (5.2, 1.5), (5, -1.5), (0, -0.5), (-5, -1.5)])))
        cv.add(im, pal['metal'], darken=1, sep=True)
        # head: a cold face, eyes that glow, a crown of living snakes
        nk = tr([(0, -17)])[0]
        hx, hy = nk[0] + 1, nk[1] - 5.5
        hs = lambda pts: [(hx + q[0], hy + q[1]) for q in rot(pts, (0, 0), ha * 0.6)]
        im, d = cv.new()
        for i in range(9):
            a = -175 + i * 24 + (t * 4 if i % 2 else -t * 3) - jaw * 15 * (1 if i < 4 else -1)
            base = hs([(math.cos(math.radians(a)) * 3.4, math.sin(math.radians(a)) * 3.4)])[0]
            ln = 9 + (i % 3) * 2 + jaw * 2.5
            m1 = polar(base, a + 28, ln * 0.45)
            m2 = polar(m1, a - 32, ln * 0.35)
            m3 = polar(m2, a + 20, ln * 0.25)
            taper(d, self.L([base, m1, m2, m3]), 2.4 * K, 1.1 * K)
            disc(d, self.M(*m3), 1.25 * K)
        cv.add(im, pal['hair'], sep=True)
        im, d = cv.new(); disc(d, self.M(hx, hy), 4.3 * K); cv.add(im, pal['skin'])
        im, d = cv.new()
        poly(d, self.L(hs([(-4.2, -2.4), (4, -3.6), (4.2, -2.6), (-4, -1.4)])))
        cv.add(im, pal['metal'], rim=False)
        im, d = cv.new()
        poly(d, self.L(hs([(-3.6, -1), (-1, -4.4), (3, -4.2), (4, -2), (1, -2.6), (-2, -1.4), (-3, 1.5)])))
        cv.add(im, pal['hair'], rim=False)
        if jaw > 0.3:
            im, d = cv.new(); poly(d, self.L(hs([(1.8, 1.6), (3.6, 1.6 + jaw * 1.2), (2.2, 2 + jaw)]))); cv.add(im, None, flat='#1a0a10', rim=False)
        im, d = cv.new()
        for ex0 in (1.4, 3.2):
            q = self.M(*hs([(ex0, -0.6)])[0])
            d.rectangle([q[0] - 0.5, q[1] - 0.3, q[0] + 0.5 + (K > 1.8), q[1] + 0.3], fill=1)
        cv.add_overlay(im, pal['eye'])
        arm(sh_f, paws[3], 0)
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
