"""Modular side-view humanoid rig (facing right).

A character = Spec (materials, helmet, weapons, build) + Pose (joint targets).
Feet are planted with two-bone IK so crouches / lunges / kneels stay grounded.
All lengths are in pixels at scale S=1 (96x96 cell, ~52px tall figure).
"""
from __future__ import annotations

import math
from dataclasses import dataclass, field

import numpy as np

from pixel import RAMPS, GLOW, Canvas, P, dilate4, disc, ik2, limb, poly, polar, rot, taper

DARK = '#0d0a12'

# motion-smear ramps (drawn behind the body on contact frames)
SMEAR = {
    'steel': ['#6f7896', '#a9b3cf', '#dfe5f5', '#ffffff'],
    'blood': ['#5a0e1c', '#a3222e', '#ff6a5a', '#ffd0c0'],
    'gold':  ['#8f6c2c', '#dcbc68', '#fff0b0', '#ffffff'],
    'purple': ['#4c2c77', '#9a6ad8', '#dcc4ff', '#ffffff'],
    'green': ['#26371a', '#5f9a3a', '#b8f08a', '#f0ffd8'],
    'rust':  ['#4a2618', '#a7643a', '#e8b080', '#fff0d8'],
    'teal':  ['#164a44', '#2fa18e', '#8ff5dc', '#e8fff8'],
    'violet': ['#3b1c5c', '#8a4cd0', '#d8b0ff', '#ffffff'],
    'orange': ['#5a2410', '#c4561e', '#ffb060', '#fff0d0'],
    'fire':   ['#7a1a0a', '#e0501a', '#ffb048', '#fff4c0'],
    'ice':    ['#2a5a8a', '#6ab0e0', '#c8f0ff', '#ffffff'],
    'storm':  ['#4a2a8a', '#9a6ae0', '#ffe060', '#fffbe0'],
    'abyss':  ['#2a0e48', '#6a2a9a', '#c070ff', '#f0dcff'],
    'lich':   ['#0e4a3c', '#1f8a70', '#5ff0c8', '#e0fff4'],
    'wyvern': ['#3a4a14', '#8a9a2a', '#e8e070', '#fffbd0'],
    'stone':  ['#3e3220', '#7a6a48', '#c0aa78', '#f4ead0'],
}
# reach of each weapon from the hand (for smears)
WLEN = {'sword': 22, 'shortsword': 15, 'broken': 12, 'greatsword': 29, 'thornblade': 32,
        'mace': 16, 'staff': 19, 'bow': 6,
        'warhammer': 21, 'runemace': 17, 'sabre': 19, 'darkblade': 16, 'crook': 20, 'keystaff': 20,
        'crescent': 21, 'crossbow': 9,
        'runeblade': 23, 'scythe': 27, 'trident': 22, 'greataxe': 22, 'halberd': 28, 'spear': 30,
        'maul': 21, 'orbstaff': 21, 'sceptre': 17,
        'lance': 31, 'greathammer': 22, 'flail': 17, 'fist': 6, 'axe': 25, 'morningstar': 18,
        'longbow': 6, 'rifle': 16, 'cannon': 12, 'ballista': 11, 'javelin': 23, 'chainsickle': 18,
        'banner': 24, 'crystalstaff': 22, 'crossstaff': 17, 'censer': 6, 'scalestaff': 30, 'bellstaff': 30, 'infinitystaff': 32}
# pole weapons that carry a glowing head (orb) instead of a charged edge
STAFFS = ('staff', 'crook', 'keystaff', 'crescent', 'orbstaff', 'banner', 'crystalstaff', 'hourglass', 'scalestaff', 'bellstaff', 'infinitystaff')
# staffs that stand from the floor to above the head (carried at the flank in the 3/4 views)
TALL = ('scalestaff', 'bellstaff', 'infinitystaff')
# mantle ramps drawn as tufted fur collars
FURS = ('fur', 'pelt', 'ermine', 'mane')
# dragon horn shapes in head space (x forward, y down): (near horn, far horn offset)
HORNS = {
    'back': [(0, -6), (3, -7), (0, -9), (-4, -11), (-9, -12), (-5, -9.5), (-3, -7.5)],
    'up':   [(-1, -6), (2, -7), (0, -10), (-3, -14), (-3.5, -10), (-4, -7)],
    'ram':  [(-4, -6), (1, -8), (2, -12), (-1, -15), (-6, -15), (-9, -11), (-8, -6), (-5, -4), (-4, -9), (-6, -11),
             (-3, -12), (-1, -10)],
    'crown': [(-2, -6), (1, -7), (3, -12), (1, -9), (-1, -15), (-3, -9), (-5, -13), (-5, -7)],
}
SHIELDS = ('kite', 'tower', 'round', 'tablet', 'castle', 'door', 'mirror')
# shoulder-braced ranged weapons (aimed like the crossbow, not drawn like a bow)
GUNS = ('crossbow', 'rifle', 'cannon', 'ballista')
# helm crests: lists of (base_a, base_b, tip) triangles in head space (x forward, y down)
CRESTS = {
    'fins':  [((-4, -6), (2, -7), (-7, -16)), ((-6, -4), (-5, 0), (-13, -8)), ((1, -7), (5, -6), (3, -12)),
              ((-2, -7), (1, -7), (-3, -13))],
    'ridge': [((-3, -6), (0, -7), (-3, -12)), ((0, -7), (4, -6), (2, -11)), ((-6, -3), (-6, 1), (-11, -4)),
              ((-6, -5), (-3, -6), (-8, -10))],
    'horns': [((-1, -7), (3, -7), (-3, -18)), ((-6, -4), (-3, -6), (-12, -14)), ((-7, 0), (-6, 3), (-11, 1))],
}
# plume shapes in head space
PLUMES = {
    'back': [(-1, -6), (1, -9), (-3, -12), (-9, -12), (-14, -8), (-11, -7), (-8, -4)],
    'curl': [(0, -9), (2, -12), (0, -15), (-4, -16), (-9, -14), (-12, -10), (-11, -6), (-9, -9), (-6, -12),
             (-3, -12), (-2, -9)],
    'up':   [(-2, -6), (-1, -11), (-3, -16), (-1, -19), (-5, -17), (-6, -13), (-9, -16), (-9, -11), (-12, -12),
             (-10, -7), (-6, -5)],
}


@dataclass
class Spec:
    armor: str = 'steel'
    trim: str = 'gold'
    cloth: str | None = 'blue'      # cape / tabard
    under: str = 'leather'           # gloves, belts, grips
    helm: str = 'great'
    plume: str | None = None
    weapon: str = 'sword'            # held in main hand
    offhand: str | None = None       # shield in front hand
    build: str = 'normal'            # normal | heavy | light | skeleton
    cape: bool = True
    tabard: bool = False
    tattered: bool = False
    eyes: str | None = None          # glow key for eyes
    style: str = 'melee1h'           # animation style
    glow: str = 'cyan'               # weapon/orb glow
    spikes: bool = False
    smear: str = 'steel'             # colour of slash smears
    # ---- card-matched parts (all optional; defaults keep the original look) ----
    face: str | None = None          # skin ramp shown by open helms / hoods
    helm_ramp: str | None = None     # helm metal (defaults to armor)
    hood: str | None = None          # hood cloth (defaults to cloth)
    plume_shape: str = 'back'        # back | curl | up
    crest: str | None = None         # helm fins: fins | ridge | horns (helm='crest')
    crest_ramp: str | None = None
    grill: bool = False              # breathing holes on the visor
    cape_cloth: str | None = None    # cape cloth (defaults to cloth)
    cape_len: float = 0.0            # extra cape length (px)
    tab_cloth: str | None = None     # tabard cloth (defaults to cloth)
    tab_len: float = 8               # tabard reach below the belt
    tab_trim: bool = False           # trimmed tabard edges
    emblem: str | None = None        # cross | sun | rune on tabard / shield (2-4 px)
    skirt: str | None = None         # robe | tattered | jag (long cloth over the legs)
    skirt_cloth: str | None = None
    skirt_len: float = 0.6           # 1 = to the ankles
    mantle: str | None = None        # shoulder capelet ramp
    scarf: bool = False              # trailing scarf tail from the mantle
    pauldron: str = 'round'          # round | layered | spiked | block
    paul: float | None = None        # pauldron radius override
    spike_ramp: str = 'thorn'
    wings: str | None = None         # feathered wings ramp
    wisps: str | None = None         # glow key of ghost wisps circling the body
    offweapon: str | None = None     # second weapon in the back hand (dual wield)
    blade: str | None = None         # blade ramp override
    quiver: bool = False
    caster: bool = False             # shield-style rune caster (ranged): casting poses instead of chops
    # ---- dragon-family parts (all optional) ----
    sleek: bool = False              # tapered limbs, V torso and 3-tone form shading
    rim: str | None = None           # glow key of a coloured rim light on the silhouette
    scales: bool = False             # scale texture on the torso / limbs
    horns: str | None = None         # horn ramp (shape from horn_shape)
    horn_shape: str = 'back'         # back | up | ram | crown
    dwings: str | None = None        # membrane (bat) wing ramp
    wing_bone: str = 'bone'          # wing finger / arm ramp
    wing_size: float = 1.0
    wing_rag: bool = False           # tattered membrane (dracolich)
    tail: str | None = None          # tail ramp
    tail_len: float = 1.0
    tail_tip: str = 'spade'          # spade | curl | spikes
    crown: bool = False              # gold crown above the helm (emperor)
    ribs: str | None = None          # glowing ribcage on the chest (dracolich): glow key
    # ---- martial-family parts ----
    haft: str | None = None          # pole / axe haft ramp override
    pennant: str | None = None       # lance banner cloth ramp
    # ---- guardian-family parts ----
    shield_face: str | None = None   # shield face ramp (defaults per kind)
    shield_rim: str | None = None    # shield rim ramp (defaults per kind)
    # ---- dark-family parts ----
    halo: str | None = None          # glow key of a thorned halo ring behind the head (fallen knight)
    # ---- beast-family parts ----
    beast: str = 'wolf'              # helm='beast' head: lion | wolf | tiger | bear | eagle | cobra
    legs8: str | None = None         # ramp of spider legs fanning from the back
    claws: bool = False              # weapon='fist' as a slim gauntlet with three hooked claws (no power ring)
    # ---- eastern-family parts ----
    maedate: str | None = None       # kabuto crest: crescent | antler | horns (oni)
    mask: str | None = None          # menpo face-mask ramp under a kabuto (None = open face)
    # ---- mechanical-family parts ----
    core: str | None = None          # glow key of a reactor disc set in the chest
    circuit: str | None = None       # glow key of circuit traces on the chest plate
    gear: str | None = None          # ramp of a turning cog standing behind the back shoulder
    stacks: str | None = None        # ramp of twin smokestacks on the back (with steam puffs)
    wisp_shape: str = 'ghost'        # ghost | pixel (square data motes) | shard (floating crystal shards)
    # ---- cosmic-family parts ----
    starry: bool = False             # star-flecked cape / skirt / tabard cloth
    halo_shape: str = 'thorn'        # thorn | sun (rayed disc) | moon (crescent) for `halo`
    # ---- card-detail pass (all optional: a knight redrawn closer to its card art) ----
    halo_back: bool = False          # sun halo stands behind the head (never drawn across the helm)
    tslit: bool = False              # armet: a T-shaped visor slit and a low gilded comb
    ornate: bool = False             # gilded gorget, chest jewel, plate seams and a gilded fauld hem
    cape_trim: bool = False          # gilded hem on the cape
    sigil: str | None = None         # glow key of a faint sigil standing behind the body
    sigil_shape: str = 'hex'         # hex | clock (ring with twelve ticks) | ring
    sparks: str | None = None        # glow key of a few twinkles drifting round the body
    shaggy: bool = False             # cape, skirt and mantle are a shaggy pelt (tufted texture)
    hair: str | None = None          # helm='hair': bare head with long hair of this ramp falling down the back
    hair_short: bool = False         # helm='hair': cropped hair (no fall down the back)
    laurel: bool = False             # helm='hair': a gilded laurel band round the brow
    blind: str | None = None         # helm='hair': a cloth band of this ramp across the eyes
    helm_horns: str | None = None    # helm='horned': horn ramp (defaults to bone)
    crack: str | None = None         # glow key of a lit crack running through the weapon (greatsword / greathammer / spear)
    flank: bool = False              # 3/4 views: an upright staff is carried at the flank, clear of the face
    rest_fh: tuple | None = None     # front-hand rest position (a tall staff planted clear of the body)
    orbit: str | None = None         # glow key of a tilted orbit ring around the body with a circling mote
    # ---- mounted-family parts ----
    mount: str | None = None         # horse | pegasus | unicorn | nightmare | chariot | griffin | raptor | mammoth | serpent
    mount_ramp: str = 'leather'      # coat / hide
    mount_mane: str | None = None     # mane, tail, feathers (defaults to the coat)
    mount_cloth: str | None = None    # barding cloth draped over the flank


BUILD = {
    # torso width factor, leg width, arm width, pauldron radius
    'normal': (1.0, 5, 4, 4),
    'heavy': (1.18, 6, 5, 5),
    'light': (0.88, 4, 4, 3),
    'skeleton': (0.8, 2, 2, 0),
}


# Standing height. `drop` is measured from the old reference hip height (HIP_Y px above the ground), where
# the legs (THIGH + SHIN = 19.5 px, ankle 2 px above the sole) could not reach the floor straight: every
# standing knight stood on bent knees. The rest stance raises the hip until each leg spans STAND_REACH px,
# i.e. straight with no more than a barely visible soft knee (< 1 px of knee bulge at S = 1).
HIP_Y = 19.0
THIGH, SHIN = 10.0, 9.5
ANKLE_Y = 2.0
STAND_REACH = 19.46
# horizontal foot reach from each hip joint at rest: heavy builds stand broad and planted, light builds
# tall and narrow (hip joints sit 1 px either side of the hip centre)
STANCE_SPREAD = {'normal': 3.0, 'heavy': 4.0, 'light': 2.6, 'skeleton': 3.0}


def stance(spec: Spec) -> tuple[tuple[float, float], tuple[float, float], float]:
    """rest stance: (front foot, back foot, drop) with the hips centred over the feet and both legs straight"""
    h = STANCE_SPREAD.get(spec.build, 3.0)
    vert = math.sqrt(STAND_REACH ** 2 - h ** 2)
    return (1 + h, 0), (-(1 + h), 0), round(HIP_Y - ANKLE_Y - vert, 2)


def stand_drop(spec: Spec, reach: float = STAND_REACH, fx: float | None = None) -> float:
    """drop that makes a leg with its foot `fx` px from the hip centre span `reach` px (feet on the floor)"""
    h = abs(fx if fx is not None else stance(spec)[0][0]) - 1
    return round(HIP_Y - ANKLE_Y - math.sqrt(max(0.0, reach ** 2 - h ** 2)), 2)


def base_pose(spec: Spec) -> dict:
    p = dict(dx=0.0, dy=0.0, drop=0.0, lean=4.0, tilt=0.0,
             ff=(6, 0), bf=(-6, 0), fh=(5, 11), bh=(-2, 11),
             wa=-50.0, oa=0.0, cape=0.0, draw=0.0, arrow=False,
             orb=0.0, dropw=False, bend_f=1, bend_b=1,
             smear=None, thrust=False, charge=False, wfront=False, breath=0.0)
    if not spec.mount:
        # straight-kneed, upright rest stance: chest up, chin up (a seated rider keeps the saddle pose)
        ff, bf, drop = stance(spec)
        p.update(ff=ff, bf=bf, drop=drop, lean=2.0, tilt=-3.0)
    st = spec.style
    if spec.offhand == 'sigil':
        p.update(bh=(-9, 3))          # sigil held out behind

    if st == 'shield':
        p.update(fh=(7, 7), bh=(3, 10), wa=-65)
    elif st == 'bow':
        p.update(fh=(8, 7), bh=(-1, 11), wa=-12)
    elif st == 'staff':
        p.update(fh=(7, 8), bh=(-1, 11), wa=-96)
    elif st == 'melee2h':
        p.update(fh=(7, 7), wa=-48)
    if spec.caster:
        # rune caster: mace held up behind the shoulder so its head shows above the tablet
        p.update(bh=(-9, 1), wa=-112)
    if spec.rest_fh:
        p.update(fh=spec.rest_fh)
    return p


# rider hip height above the ground per mount
MOUNT_SCALE = 1.2
# walk: hoof reach in front of / behind its rest spot (mount units): a body travel of 4*reach per cycle
MOUNT_REACH = 5.0
MOUNT_SEAT = {k: v * MOUNT_SCALE for k, v in {'horse': 25, 'pegasus': 25, 'unicorn': 25, 'nightmare': 25, 'griffin': 25,
                                              'chariot': 23, 'raptor': 24, 'mammoth': 31, 'serpent': 18}.items()}


class Rig:
    def __init__(self, spec: Spec, S: float = 1.0, cell: int = 96,
                 x0: float | None = None, y0: float | None = None):
        self.s = spec
        self.S = S
        self.cell = cell
        self.x0 = x0 if x0 is not None else cell * 0.42
        self.y0 = y0 if y0 is not None else cell - 10 * S

    # local (v front, u up) -> world, relative to origin o with torso axis
    def _frame(self, o, lean):
        ax = polar((0, 0), -90 + lean, 1)     # up along torso
        pr = polar((0, 0), lean, 1)           # forward
        S = self.S

        def f(v, u):
            return (o[0] + (pr[0] * v + ax[0] * u) * S,
                    o[1] + (pr[1] * v + ax[1] * u) * S)
        return f

    def draw(self, pose: dict) -> 'Image':
        s, S = self.s, self.S
        cv = Canvas(self.cell, self.cell, band=s.sleek or s.ornate, rimc=GLOW[s.rim][0] if s.rim else None)
        wf, legw, armw, paul = BUILD[s.build]
        if s.paul is not None:
            paul = s.paul
        x0, y0 = self.x0, self.y0
        lean = pose['lean']
        hip = (x0 + pose['dx'] * S, y0 - HIP_Y * S + (pose['drop'] + pose['dy']) * S)
        if s.mount:
            seat = MOUNT_SEAT[s.mount]
            lean *= 0.6
            hip = (x0 + pose['dx'] * S, y0 - seat * S + (pose['drop'] * 0.25 + pose['dy']) * S)
        T = self._frame(hip, lean)
        br = pose.get('breath', 0.0)
        if br:
            # breathing: chest, shoulders, arms and head lift together while the hips (and so the legs)
            # stay put; the lift fades to nothing at the belt
            T0 = T

            def T(v, u, _T=T0):
                x, y = _T(v, u)
                return (x, y - br * min(1.0, max(0.0, u / 12.5)) * S)
        neck = T(0, 14)
        shoulder = T(0, 12.5)
        head = polar(neck, -90 + lean * 0.6 + pose['tilt'], 7.5 * S)
        sh_f, sh_b = T(1, 12.5), T(-2, 12.5)
        ramp_a = RAMPS[s.armor]
        shield = s.offhand in SHIELDS

        # ---------------- slash smear (behind everything) ----------------
        if pose.get('smear'):
            back = s.style == 'shield'
            self._smear(cv, sh_b if back else sh_f, pose['bh'] if back else pose['fh'], pose['smear'])

        # ---------------- mount (under the rider) ----------------
        if s.mount:
            self._mount(cv, (hip[0] + 1 * S, y0 + pose['dy'] * S), pose)
        if s.sigil:
            self._sigil_bg(cv, T(-0.5, 11), pose)

        # ---------------- wings (behind everything but the smear) ----------------
        if s.wings:
            self._wings(cv, T(-3, 11), pose)
        if s.dwings:
            self._dwings(cv, T(-3, 11), pose)
        if s.tail:
            self._tail(cv, T(-4, 1), pose)

        # ---------------- cape (behind everything) ----------------
        if s.cape and s.cloth:
            sw = pose['cape']
            im, d = cv.new()
            bottom = y0 - 4 * S + s.cape_len * 0.4 * S
            if s.mount:   # a rider's cape falls to the saddle, not the ground
                bottom = hip[1] + (2 + s.cape_len * 0.6) * S
            ext = s.cape_len
            pts = [T(-1, 15), T(-6, 12), T(-8, 4), (hip[0] - (11 + sw + ext) * S, bottom),
                   (hip[0] - (5 + sw * 0.5) * S, bottom + 1 * S), (hip[0] - 1 * S, hip[1])]
            poly(d, pts)
            if s.tattered:   # notch the hem
                for i in range(3):
                    t = i / 3
                    cx = hip[0] - (10 + sw + ext) * S + t * (7 + ext * 0.5) * S
                    d.polygon([P(cx, bottom + 2), P(cx + 2 * S, bottom - 3 * S), P(cx + 3 * S, bottom + 2)], fill=0)
            cv.tex = 'stars' if s.starry else ('fur' if s.shaggy else None)
            cv.add(im, RAMPS[s.cape_cloth or s.cloth], darken=1)
            cv.tex = None
            if s.cape_trim:
                im, d = cv.new()
                d.line([P(*T(-8, 4)), P(hip[0] - (11 + sw + ext) * S + 1, bottom - 1), P(hip[0] - (5 + sw * 0.5) * S - 1, bottom)],
                       fill=1, width=1)
                cv.add(im, RAMPS[s.trim], darken=1, rim=False)
                im, d = cv.new()   # folds
                for f in (0.35, 0.7):
                    xa = T(-6, 12)[0] + (T(-1, 13)[0] - T(-6, 12)[0]) * f
                    xb = hip[0] - (11 + sw + ext) * S + ((6 + sw * 0.5 + ext) * S) * f
                    d.line([P(xa - 2 * S, T(-6, 9)[1]), P(xb, bottom - 3 * S)], fill=1, width=1)
                cv.add(im, None, flat=RAMPS[s.cape_cloth or s.cloth][0])
        if s.scarf and s.mantle:
            # scarf tail streaming back from the neck; length follows the cape swing
            sw = pose['cape']
            im, d = cv.new()
            a = T(-3, 14)
            tail = (a[0] - (10 + sw * 1.5) * S, a[1] + (3 - sw * 0.6) * S)
            mid = ((a[0] + tail[0]) / 2, (a[1] + tail[1]) / 2 + 1.5 * S)
            poly(d, [T(-1, 15), a, mid, tail, (tail[0] + 2 * S, tail[1] + 3 * S),
                     (mid[0] + 1 * S, mid[1] + 3 * S), T(-4, 10)])
            cv.add(im, RAMPS[s.mantle], darken=1)

        # ---------------- quiver on the back hip ----------------
        if s.quiver:
            im, d = cv.new()
            poly(d, [T(-4, 7), T(-8, 8), T(-10, -3), T(-6, -4)])
            cv.add(im, RAMPS['leather'], darken=1)
            im, d = cv.new()
            for v in (-5, -7, -9):
                d.line([P(*T(v + 0.5, 7.5)), P(*T(v - 0.5, 10))], fill=1, width=1)
            cv.add(im, RAMPS['white'], rim=False)

        # ---------------- clockwork cog / smokestacks on the back (mechanical) ----------------
        if s.gear:
            ph = pose.get('ph', 0)
            c0 = T(-9, 9)
            im, d = cv.new()
            disc(d, c0, 5 * S)
            for i in range(8):
                a = math.degrees(ph * 0.6) + i * 45
                q = polar(c0, a, 6 * S)
                d.rectangle([q[0] - 1, q[1] - 1, q[0] + 1, q[1] + 1], fill=1)
            r0 = 1.4 * S
            d.ellipse([c0[0] - r0, c0[1] - r0, c0[0] + r0, c0[1] + r0], fill=0)
            cv.add(im, RAMPS[s.gear], sep=True)
        if s.stacks:
            ph = pose.get('ph', 0)
            tops = []
            im, d = cv.new()
            for v, h in ((-5.5, 9), (-8.5, 6)):
                poly(d, [T(v + 1.3, 9), T(v - 1.3, 9), T(v - 1.3, 14 + h), T(v + 1.3, 14 + h)])
                tops.append(T(v, 14 + h))
            cv.add(im, RAMPS[s.stacks], darken=1, sep=True)
            im, d = cv.new()
            for (tx, ty) in tops:
                d.rectangle([tx - 2 * S, ty - 1 * S, tx + 2 * S, ty], fill=1)
            cv.add(im, RAMPS[s.trim], rim=False)
            im, d = cv.new()
            for i, (tx, ty) in enumerate(tops):
                for j in range(2):
                    t = (ph / (2 * math.pi) + i * 0.35 + j * 0.5) % 1
                    disc(d, (tx - (1 + 5 * t) * S, ty - (2 + 7 * t) * S), (1.2 + 1.6 * t) * S)
            cv.add(im, RAMPS['smoke'], rim=False)

        # ---------------- spider legs fanning from the back ----------------
        if s.legs8:
            im, d = cv.new()
            sw = pose['cape'] * 0.8
            for i, (a, r) in enumerate(((-165, 20), (-140, 22), (-115, 20), (-95, 17))):
                root = T(-3, 11 - i * 1.5)
                knee = polar(root, a + sw * 4, r * 0.8 * S)
                tip = polar(knee, a + 75 + sw * 6, r * 0.9 * S)
                d.line([P(*root), P(*knee)], fill=1, width=max(2, int(2 * S)))
                d.line([P(*knee), P(*tip)], fill=1, width=max(1, int(1.3 * S)))
            cv.add(im, RAMPS[s.legs8], sep=True)
            im, d = cv.new()
            for i, (a, r) in enumerate(((-165, 20), (-140, 22), (-115, 20), (-95, 17))):
                root = T(-3, 11 - i * 1.5)
                knee = polar(root, a + sw * 4, r * 0.8 * S)
                d.rectangle([knee[0] - 1, knee[1] - 1, knee[0] + 1, knee[1] + 1], fill=1)
            cv.add(im, None, flat=RAMPS[s.trim][2])

        # ---------------- back arm (+ back-hand weapon) ----------------
        hand_b = self._hand(sh_b, pose['bh'], pose, back=True)
        elb_b = ik2(sh_b, hand_b, 8 * S, 7.5 * S, 1)
        im, d = cv.new()
        if s.sleek:
            taper(d, [sh_b, elb_b, hand_b], (armw + 0.5) * S, (armw - 0.5) * S)
        else:
            limb(d, [sh_b, elb_b, hand_b], armw * S if s.build != 'skeleton' else 2 * S)
        cv.add(im, RAMPS['bone'] if s.build == 'skeleton' else ramp_a, darken=1)
        if s.style == 'shield' and not pose.get('wfront'):
            self._weapon(cv, s.weapon, hand_b, pose['wa'], pose, darken=1)
        if s.offweapon:
            # a pole carried in the back hand (banner) stands upright instead of trailing like a blade
            # (gripped low on the pole so the cloth flies clear above the shoulders)
            if s.offweapon in STAFFS:
                self._weapon(cv, s.offweapon, (hand_b[0] - 1 * S, hand_b[1] - 11 * S), -94 + lean * 0.5, pose, darken=1)
            else:
                self._weapon(cv, s.offweapon, hand_b, pose.get('wb', 112 + lean), pose, darken=1)
        if s.style != 'skeleton' and s.build != 'skeleton':
            im, d = cv.new(); disc(d, hand_b, 2 * S); cv.add(im, RAMPS[s.under], darken=1)
        if s.offweapon == 'fist':
            self._fist(cv, hand_b, pose.get('wb', 112 + lean), pose, darken=1)

        # ---------------- legs ----------------
        ankles = {}
        legs = (('b', pose['bf'], 1), ('f', pose['ff'], 0))
        if s.mount:
            # seated: only the near leg shows, thigh along the flank and the boot in the stirrup
            hj = T(1, 0)
            knee = T(6, -3)
            ankle = T(3.5, -10)
            ankles = {'f': ankle, 'b': (ankle[0] - 4 * S, ankle[1])}
            im, d = cv.new(); limb(d, [hj, knee, ankle], legw * S)
            cv.add(im, ramp_a, sep=True)
            im, d = cv.new()
            ax, ay = ankle
            poly(d, [(ax - 2.5 * S, ay - 2 * S), (ax + 2 * S, ay - 2 * S), (ax + 5.5 * S, ay + 1 * S),
                     (ax + 5.5 * S, ay + 2 * S), (ax - 3 * S, ay + 2 * S)])
            cv.add(im, ramp_a, darken=1)
            im, d = cv.new(); disc(d, knee, 1.8 * S); cv.add(im, RAMPS[s.trim])
            legs = ()
        for which, foot, darken in legs:
            hj = T(1 if which == 'f' else -1, 0)
            ankle = (x0 + foot[0] * S, y0 + foot[1] * S - ANKLE_Y * S)
            ankles[which] = ankle
            knee = ik2(hj, ankle, THIGH * S, SHIN * S, -1)
            im, d = cv.new()
            if s.sleek:
                taper(d, [hj, knee, ankle], (legw + 1) * S, (legw - 0.5) * S)
                if s.scales:
                    cv.tex = 'scale'
            else:
                limb(d, [hj, knee, ankle], legw * S)
            leg_ramp = RAMPS['bone'] if s.build == 'skeleton' else ramp_a
            cv.add(im, leg_ramp, darken=darken, sep=which == 'f')
            cv.tex = None
            im, d = cv.new()
            ax, ay = ankle
            if s.build == 'skeleton':
                poly(d, [(ax - 1 * S, ay - 1 * S), (ax + 1 * S, ay - 1 * S), (ax + 4 * S, ay + 2 * S), (ax - 2 * S, ay + 2 * S)])
                cv.add(im, RAMPS['bone'], darken=darken)
            elif s.sleek:
                # clawed sabaton: pointed toe and a heel spur
                poly(d, [(ax - 2 * S, ay - 2 * S), (ax + 1.5 * S, ay - 2 * S), (ax + 6.5 * S, ay + 1.5 * S),
                         (ax + 6 * S, ay + 2 * S), (ax - 2 * S, ay + 2 * S), (ax - 4 * S, ay + 2.5 * S)])
                cv.add(im, ramp_a, darken=darken + 1)
            else:
                poly(d, [(ax - 2.5 * S, ay - 2 * S), (ax + 2 * S, ay - 2 * S), (ax + 5.5 * S, ay + 1 * S),
                         (ax + 5.5 * S, ay + 2 * S), (ax - 3 * S, ay + 2 * S)])
                cv.add(im, ramp_a, darken=darken + 1)
                im, d = cv.new(); disc(d, knee, 1.8 * S); cv.add(im, RAMPS[s.trim], darken=darken)

        if s.mount == 'chariot':
            self._chariot_front(cv)

        # ---------------- torso ----------------
        im, d = cv.new()
        if s.build == 'skeleton':
            limb(d, [T(-1, 0), T(-1.5, 7), T(-0.5, 14)], 2 * S)
            for u in (8, 10.5, 13):
                d.line([P(*T(-1, u)), P(*T(3.5, u - 1.5)), P(*T(4, u - 3))], fill=1, width=max(1, int(S)))
            poly(d, [T(-3, 1), T(3, 1), T(4, -2), T(-3, -2)])
            cv.add(im, RAMPS['bone'])
            if s.cloth:
                im, d = cv.new()
                poly(d, [T(-4, 0), T(4, 0), T(5, -7), T(2, -5), T(0, -8), T(-3, -5), T(-5, -7)])
                cv.add(im, RAMPS[s.cloth])
        else:
            k = wf
            if s.sleek:
                # V torso: broad chest and shoulders over a pinched waist
                poly(d, [T(-5 * k, -1), T(4 * k, -1), T(5 * k, 4), T(7.2 * k, 9), T(6.4 * k, 13.5),
                         T(3 * k, 15.5), T(-4.4 * k, 15.5), T(-6.6 * k, 12.5), T(-6.2 * k, 6), T(-5 * k, 2)])
                cv.tex = 'scale' if s.scales else None
            else:
                poly(d, [T(-5 * k, -1), T(4 * k, -1), T(5 * k, 4), T(7 * k, 9), T(6 * k, 13), T(3 * k, 15),
                         T(-4 * k, 15), T(-6 * k, 12), T(-6 * k, 6), T(-5 * k, 2)])
            cv.add(im, ramp_a, sep=True)
            cv.tex = None
            if s.ribs:
                # glowing ribcage seen through the broken chest plate (dracolich)
                im, d = cv.new()
                for u in (6.5, 9, 11.5):
                    d.line([P(*T(-1, u)), P(*T(4.5 * k, u - 1)), P(*T(5.5 * k, u - 2.5))], fill=1, width=1)
                d.line([P(*T(-0.5, 5)), P(*T(-0.5, 13))], fill=1, width=1)
                cv.add_overlay(im, GLOW[s.ribs][1])
            if s.circuit:
                # glowing circuit traces etched into the chest plate (cyber / nano / quantum)
                im, d = cv.new()
                for path in (((-3, 3), (-3, 8), (0, 10), (0, 13)), ((2, 2), (2, 6), (4.5 * k, 8)),
                             ((-1, 5), (1, 5))):
                    d.line([P(*T(*q)) for q in path], fill=1, width=1)
                cv.add_overlay(im, GLOW[s.circuit][1])
                im, d = cv.new()
                for q in ((0, 13), (4.5 * k, 8), (-3, 3)):
                    x, y = P(*T(*q)); d.point([(x, y)], fill=1)
                cv.add_overlay(im, GLOW[s.circuit][2])
            if s.core:
                # reactor disc in the chest (steam gauge / titan heart / omega core)
                c1 = T(1.5 * k, 10)
                im, d = cv.new(); disc(d, c1, 2.6 * S); cv.add(im, RAMPS[s.trim], sep=True)
                im, d = cv.new(); disc(d, c1, 1.6 * S); cv.add_overlay(im, GLOW[s.core][1])
                im, d = cv.new(); disc(d, c1, 0.7 * S); cv.add_overlay(im, GLOW[s.core][2])
            # faulds / skirt
            im, d = cv.new()
            poly(d, [T(-6 * k, 1), T(6 * k, 1), T(7 * k, -5), T(2, -7), T(-6 * k, -6)])
            cv.add(im, ramp_a, darken=0)
            if s.ornate:
                tr = RAMPS[s.trim]
                im, d = cv.new()   # plate seams: under the breastplate, between the fauld lames
                d.line([P(*T(-5.5 * k, 5.5)), P(*T(5.2 * k, 5.5))], fill=1, width=1)
                d.line([P(*T(-5.8 * k, -2.5)), P(*T(6.3 * k, -2))], fill=1, width=1)
                d.line([P(*T(-5.2 * k, 3)), P(*T(4.8 * k, 3))], fill=1, width=max(2, int(2 * S)))   # mail at the waist
                cv.add(im, None, flat=ramp_a[0])
                im, d = cv.new()   # gilded gorget and fauld hem
                d.line([P(*T(-3.6 * k, 14)), P(*T(3.2 * k, 14))], fill=1, width=1)
                d.line([P(*T(-5.8 * k, -5.5)), P(*T(2, -6.4)), P(*T(6.6 * k, -4.6))], fill=1, width=1)
                cv.add(im, tr, rim=False)
                im, d = cv.new()   # chest jewel
                x, y = P(*T(3.4 * k, 11))
                d.point([(x, y - 1), (x - 1, y), (x + 1, y), (x, y + 1)], fill=1)
                cv.add(im, None, flat=tr[2])
                im, d = cv.new(); d.point([(x, y)], fill=1); cv.add(im, None, flat=tr[3])
            cv.tex = 'stars' if s.starry else ('fur' if s.shaggy else None)
            if s.skirt:
                self._skirt(cv, T, k, ankles)
            if s.tabard and s.cloth:
                self._tabard(cv, T, k)
            cv.tex = None
            # belt
            im, d = cv.new()
            d.line([P(*T(-5.5 * k, 1)), P(*T(5.5 * k, 1))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS[s.under])
            im, d = cv.new(); disc(d, T(4.5 * k, 1), 1.2 * S); cv.add(im, RAMPS[s.trim], rim=False)
            if s.mantle:
                im, d = cv.new()
                poly(d, [T(-6.5 * k, 15.5), T(3.5 * k, 16), T(6 * k, 12), T(4 * k, 8.5), T(-1, 8), T(-7 * k, 9.5)])
                cv.tex = 'fur' if s.shaggy or s.mantle in FURS else None
                cv.add(im, RAMPS[s.mantle], sep=True)
                cv.tex = None
                if s.emblem and not s.tabard:
                    self._emblem(cv, T(0.5 * k, 11.5), s.emblem, 0.8)

        # ---------------- head ----------------
        self._helm(cv, head, lean * 0.6 + pose['tilt'])

        # ---------------- front arm + weapons ----------------
        hand_f = self._hand(sh_f, pose['fh'], pose)
        elb_f = ik2(sh_f, hand_f, 8 * S, 7.5 * S, 1)
        main_in_front = s.style != 'shield'
        if main_in_front and s.style != 'bow':
            self._weapon(cv, s.weapon, hand_f, pose['wa'], pose)
        im, d = cv.new()
        limb(d, [sh_f, elb_f, hand_f], armw * S if s.build != 'skeleton' else 2 * S)
        cv.add(im, RAMPS['bone'] if s.build == 'skeleton' else ramp_a, sep=True)
        if paul:
            self._pauldron(cv, T, paul, lean)
        if s.style == 'bow':
            self._weapon(cv, s.weapon, hand_f, pose['wa'], pose, string_to=hand_b)
        if s.build != 'skeleton':
            im, d = cv.new(); disc(d, hand_f, 2 * S); cv.add(im, RAMPS[s.under])
        if s.weapon == 'fist':
            self._fist(cv, hand_f, pose['wa'], pose)
        if shield:
            self._shield(cv, s.offhand, hand_f, pose['oa'], pose)
        if s.style == 'shield' and pose.get('wfront'):
            # shield users bring the weapon round over the shield to strike
            self._weapon(cv, s.weapon, hand_b, pose['wa'], pose)
            if s.build != 'skeleton':
                im, d = cv.new(); disc(d, hand_b, 2 * S); cv.add(im, RAMPS[s.under], sep=True)
        if s.offhand == 'sigil':
            self._sigil(cv, hand_b, pose)
        if s.wisps:
            self._wisps(cv, hip, pose)
        if s.orbit:
            self._orbit(cv, T(0, 8), pose)
        if s.sparks:
            self._sparks(cv, hip, pose)
        return cv.render()

    def _sigil_bg(self, cv: Canvas, c, pose):
        """A faint hexagon sigil standing behind the body (the order knight's card): thin unlit lines that
        only show past the silhouette. Gone once the knight has fallen."""
        if pose.get('dropw'):
            return
        S = self.S
        g = GLOW[self.s.sigil]
        ph = pose.get('ph', 0)
        dim = tuple(int(int(g[0][i:i + 2], 16) * 0.62) for i in (1, 3, 5))
        dimc = '#%02x%02x%02x' % dim
        n = {'hex': 6, 'clock': 12, 'ring': 8}[self.s.sigil_shape]
        rr = 27 if self.s.sigil_shape == 'hex' else 26
        seg = 6 if self.s.sigil_shape == 'hex' else 36
        loop = [polar(c, -90 + 360 / seg * i, rr * S) for i in range(seg + 1)]
        pts = [polar(c, -90 + 360 / n * i, rr * S) for i in range(n)]
        im, d = cv.new()
        d.line([P(*q) for q in loop], fill=1, width=1)
        cv.add_underlay(im, dimc)
        im, d = cv.new()   # a small node on every corner / hour, one lit in turn
        for i, q in enumerate(pts):
            if self.s.sigil_shape == 'clock':
                d.line([P(*polar(c, -90 + 30 * i, (rr - (3 if i % 3 == 0 else 1.5)) * S)), P(*q)], fill=1, width=1)
            else:
                x, y = P(*q); d.point([(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1), (x, y)], fill=1)
        cv.add_underlay(im, g[0])
        im, d = cv.new()
        x, y = P(*pts[int(ph) % n]); d.point([(x, y)], fill=1)
        cv.add_underlay(im, g[2])

    def _sparks(self, cv: Canvas, hip, pose):
        """A few four-point twinkles blinking round the body, each on its own beat."""
        if pose.get('dropw'):
            return
        S = self.S
        g = GLOW[self.s.sparks]
        ph = int(pose.get('ph', 0))
        im1, d1 = cv.new(); im2, d2 = cv.new()
        for k, (bx, by) in enumerate(((-17, -27), (16, -34), (-14, -3), (19, -9), (-5, -43))):
            st = (ph + k * 2) % 6          # 0..5: off, dot, plus, big plus, plus, dot
            if st == 0:
                continue
            x = int(round(hip[0] + bx * S)); y = int(round(hip[1] + by * S))
            arm = (0, 0, 1, 2, 1, 0)[st]
            for i in range(1, arm + 1):
                d1.point([(x - i, y), (x + i, y), (x, y - i), (x, y + i)], fill=1)
            d2.point([(x, y)], fill=1)
        cv.add_overlay(im1, g[1]); cv.add_overlay(im2, g[2])

    def _orbit(self, cv: Canvas, c, pose):
        """Tilted orbit ring around the knight with a bright mote running along it (cosmic family)."""
        S = self.S
        g = GLOW[self.s.orbit]
        ph = pose.get('ph', 0)
        rx, ry, tilt = 15 * S, 4.5 * S, math.radians(-14)

        def at(a):
            x, y = rx * math.cos(a), ry * math.sin(a)
            return (c[0] + x * math.cos(tilt) - y * math.sin(tilt), c[1] + x * math.sin(tilt) + y * math.cos(tilt))
        im, d = cv.new()
        pts = [at(i * math.pi / 24) for i in range(49)]
        for k, (a_, b_) in enumerate(zip(pts, pts[1:])):
            if k % 6 != 5:          # dashed: gaps keep the body readable through the ring
                d.line([P(*a_), P(*b_)], fill=1, width=1)
        cv.add_overlay(im, g[0])
        im, d = cv.new()
        for j in range(2):
            q = at(ph * 0.9 + j * math.pi)
            x, y = P(*q)
            d.rectangle([x - 1, y - 1, x + 1, y + 1], fill=1)
        cv.add_overlay(im, g[1])
        im, d = cv.new()
        q = at(ph * 0.9)
        d.point([P(*q)], fill=1)
        cv.add_overlay(im, g[2])

    # ----------------------------------------------------------------- parts
    def _fist(self, cv: Canvas, hand, ang, pose, darken=0):
        """oversized plated gauntlet with knuckle studs and a glowing power ring around the wrist"""
        s, S = self.s, self.S
        dv = polar((0, 0), ang, 1.25); pv = polar((0, 0), ang + 90, 1.25)
        at = lambda a, b: (hand[0] + dv[0] * a * S + pv[0] * b * S, hand[1] + dv[1] * a * S + pv[1] * b * S)
        if s.claws:
            im, d = cv.new()
            poly(d, [at(-2, -2.4), at(2, -2.8), at(3.2, 0), at(2, 2.8), at(-2, 2.4)])
            cv.add(im, RAMPS[s.armor], darken=darken, sep=not darken)
            im, d = cv.new()
            for b in (-2, 0, 2):
                d.line([P(*at(2.5, b)), P(*at(6, b * 1.3)), P(*at(8, b * 1.3 + 1.5))], fill=1, width=1)
            cv.add(im, RAMPS['steel_w'], darken=darken, rim=False)
            return
        im, d = cv.new()
        poly(d, [at(-2.5, -4), at(2.5, -4.6), at(5.4, -3), at(5.8, 2.6), at(3, 4.6), at(-2.5, 4.2), at(-3.6, 0)])
        cv.add(im, RAMPS[s.armor], darken=darken, sep=not darken)
        im, d = cv.new()
        d.line([P(*at(4.4, -3.2)), P(*at(4.8, 3))], fill=1, width=max(1, int(1.4 * S)))
        d.line([P(*at(-2, -4)), P(*at(-2, 4))], fill=1, width=max(1, int(1.2 * S)))
        cv.add(im, RAMPS[s.trim], darken=darken, rim=False)
        g = GLOW[s.glow]
        im, d = cv.new()
        r = (5.6 + (1.2 if pose.get('charge') else 0)) * S
        c = at(0.5, 0)
        d.ellipse([c[0] - r, c[1] - r, c[0] + r, c[1] + r], outline=1, width=1)
        if darken:
            cv.add_overlay(im, g[0])
        else:
            cv.add_overlay(im, g[1])

    def _pauldron(self, cv: Canvas, T, paul, lean):
        s, S = self.s, self.S
        ramp_a = RAMPS[s.armor]
        kind = s.pauldron
        c = T(0, 12)
        im, d = cv.new()
        if kind == 'shell':
            disc(d, c, (paul + 1) * S)
            cv.add(im, RAMPS[s.trim], sep=True)
            im, d = cv.new()
            pts = [polar(c, -90 + t * 50, (paul + 0.5) * S * (1 - t / 9)) for t in range(9)]
            d.line([P(*q) for q in pts], fill=1, width=1)
            cv.add(im, None, flat=RAMPS[s.trim][0])
            return
        if kind == 'block':
            poly(d, [T(-paul, 12 + paul * 0.7), T(paul + 0.5, 12 + paul * 0.7), T(paul + 1, 12 - paul * 0.9),
                     T(-paul - 0.5, 12 - paul * 0.9)])
        else:
            disc(d, c, paul * S)
        cv.add(im, ramp_a, sep=True)
        if kind == 'layered':
            # a second lame below the cap gives the big stacked pauldron of the cards
            im, d = cv.new()
            poly(d, [T(-paul - 0.5, 12 - paul * 0.3), T(paul + 0.5, 12 - paul * 0.3), T(paul, 12 - paul * 1.15),
                     T(-paul, 12 - paul * 1.15)])
            cv.add(im, ramp_a, sep=True)
            im, d = cv.new()
            d.line([P(*T(-paul, 12 - paul * 1.1)), P(*T(paul, 12 - paul * 1.1))], fill=1, width=max(1, int(S)))
            cv.add(im, RAMPS[s.trim], rim=False)
        im, d = cv.new()
        d.line([P(*T(-paul + 1, 12 - paul * 0.4)), P(*T(paul - 1, 12 - paul * 0.4))], fill=1, width=max(1, int(S)))
        cv.add(im, RAMPS[s.trim], rim=False)
        if s.spikes or kind == 'spiked':
            im, d = cv.new()
            angs = (-130, -90, -50) if kind != 'spiked' else (-150, -112, -75)
            ln = 4 if kind != 'spiked' else 5
            for a in angs:
                b = polar(c, a + lean, paul * S)
                poly(d, [polar(b, a + lean - 90, 1.5 * S), polar(b, a + lean, ln * S), polar(b, a + lean + 90, 1.5 * S)])
            cv.add(im, RAMPS[s.spike_ramp])

    def _tabard(self, cv: Canvas, T, k):
        s, S = self.s, self.S
        L = s.tab_len
        im, d = cv.new()
        pts = [T(1, 8), T(5.5 * k, 8), T(7 * k, -L), T(1.5, -L)]
        if s.tab_trim:   # pointed hem, like a hanging banner
            pts = [T(1, 8), T(5.5 * k, 8), T(7 * k, -L + 1.5), T(4.3 * k, -L - 1), T(1.5, -L + 1.5)]
        poly(d, pts)
        cv.add(im, RAMPS[s.tab_cloth or s.cloth], sep=s.tab_trim)
        if s.tab_trim:
            im, d = cv.new()
            d.line([P(*T(5.8 * k, 7)), P(*T(7 * k, -L + 1.5)), P(*T(4.3 * k, -L - 1))], fill=1, width=1)
            cv.add(im, RAMPS[s.trim], rim=False)
        if s.emblem:
            self._emblem(cv, T(4.3 * k, -L * 0.45), s.emblem, 1.0)

    def _emblem(self, cv: Canvas, c, kind, sz):
        """Tiny 2-4 px suggestion of a card emblem."""
        S = self.S
        im, d = cv.new()
        x, y = P(*c)
        if kind == 'cross':
            d.line([(x, y - 1), (x, y + 2)], fill=1)
            d.line([(x - 1, y), (x + 1, y)], fill=1)
        elif kind == 'sun':
            d.point([(x, y), (x + 1, y), (x, y + 1), (x + 1, y + 1), (x, y - 1), (x - 1, y + 1), (x + 2, y), (x + 1, y + 2)], fill=1)
        elif kind == 'crown':
            d.line([(x - 2, y + 1), (x + 2, y + 1)], fill=1)
            d.point([(x - 2, y), (x, y), (x + 2, y), (x - 2, y - 1), (x, y - 1), (x + 2, y - 1), (x, y - 2)], fill=1)
        elif kind == 'order':
            # the order's mark: a ring with a centre dot on a vertical line
            d.ellipse([x - 2, y - 2, x + 2, y + 2], outline=1)
            d.point([(x, y)], fill=1)
            d.line([(x, y + 3), (x, y + 6)], fill=1)
            d.point([(x - 1, y + 4), (x + 1, y + 4)], fill=1)
        elif kind == 'rune':
            d.line([(x - 1, y - 1), (x + 1, y + 1)], fill=1)
            d.line([(x + 1, y - 1), (x - 1, y + 1)], fill=1)
            d.point([(x, y - 2), (x, y + 2)], fill=1)
        cv.add(im, None, flat=RAMPS[self.s.trim][3])

    def _skirt(self, cv: Canvas, T, k, ankles):
        """Cloth hanging from the belt; its hem follows the feet so it moves with every stride."""
        s, S = self.s, self.S
        L = s.skirt_len
        lerp = lambda a, b, t: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
        tf, tb = T(6.2 * k, 1), T(-6.5 * k, 1)
        af = (ankles['f'][0] + 4 * S, ankles['f'][1] + 1 * S)
        ab = (ankles['b'][0] - 4 * S, ankles['b'][1] + 1 * S)
        bf, bb = lerp(tf, af, L), lerp(tb, ab, L)
        im, d = cv.new()
        poly(d, [tb, tf, bf, bb])
        n = 4 if s.skirt != 'robe' else 3
        depth = 3 if s.skirt == 'tattered' else 2.5
        if s.skirt in ('tattered', 'jag', 'robe'):
            for i in range(n):
                t = (i + 0.5) / n
                c = lerp(bb, bf, t)
                w = 1.0 if s.skirt != 'jag' else 1.4
                d.polygon([P(c[0] - w * S, c[1] + 2), P(c[0], c[1] - depth * S), P(c[0] + w * S, c[1] + 2)], fill=0)
        cv.add(im, RAMPS[s.skirt_cloth or s.cloth or s.armor], sep=True)
        if s.skirt == 'jag':   # gold hem line on the arcane robes
            im, d = cv.new()
            d.line([P(*lerp(tf, bf, 0.85)), P(*bf)], fill=1, width=1)
            cv.add(im, RAMPS[s.trim], rim=False)

    def _mount(self, cv: Canvas, o, pose):
        """The rider's beast, facing +x, standing on the ground line under the rider (o = ground point)."""
        s, S = self.s, self.S * MOUNT_SCALE
        kind = s.mount
        coat = RAMPS[s.mount_ramp]
        mane = RAMPS[s.mount_mane or s.mount_ramp]
        sw = pose['cape']
        ph = pose.get('ph', 0)
        gait = max(-0.7, min(0.7, math.sin(ph * 1.3) * 0.4 + sw * 0.3))
        mph = pose.get('mph')   # walk cycle phase (0..1): hooves plant and swing in a real stride

        def stride(phase):
            """hoof offset and lift for a leg pair (phase sign picks the pair) at the walk phase"""
            t = (mph + (0.0 if phase > 0 else 0.5)) % 1.0
            if t < 0.5:
                return MOUNT_REACH - 4 * MOUNT_REACH * t, 0.0
            k = (t - 0.5) / 0.5
            return -MOUNT_REACH + 2 * MOUNT_REACH * k, 2.5 * math.sin(math.pi * k)
        ox = o[0] + (13 * S if kind == 'chariot' else 0)
        vy = 0.85 if kind == 'mammoth' else 1.0
        M = lambda x, y: (ox + x * S, o[1] + y * vy * S)
        Ms = lambda pts: [M(x, y) for x, y in pts]

        def leg(x, top, phase, dk, w=2.4, talon=False, hoof=True, ramp=None):
            a = gait * phase
            hipp = M(x, top)
            if mph is not None:
                fo, up = stride(phase)
                knee = M(x + fo * 0.45 + up * 0.4, top * 0.45 - up * 0.5)
                foot = M(x + fo - 0.5, -1 - up)
            else:
                knee = M(x + a * 2, top * 0.45)
                foot = M(x + a * 3.5 - 0.5, -1)
            im, d = cv.new(); limb(d, [hipp, knee, foot], w * S)
            cv.add(im, ramp or coat, darken=dk, sep=not dk)
            im, d = cv.new()
            fx, fy = foot
            if talon:
                for k in (-1, 0, 1):
                    d.line([P(fx, fy), P(fx + (2.5 + k) * S, fy + (1 + k * 0.3) * S)], fill=1, width=1)
                cv.add(im, RAMPS['gold'], darken=dk)
            elif hoof:
                poly(d, [(fx - 1.6 * S, fy - 0.5 * S), (fx + 1.8 * S, fy - 0.5 * S), (fx + 2 * S, fy + 1.2 * S), (fx - 1.8 * S, fy + 1.2 * S)])
                cv.add(im, None, flat=DARK if dk else RAMPS['iron_dark'][1])

        if kind in ('horse', 'pegasus', 'unicorn', 'nightmare', 'chariot', 'griffin'):
            griffin = kind == 'griffin'
            if kind == 'pegasus' or griffin:
                self._wings(cv, M(-1, -24), pose, ramp=s.mount_mane or s.mount_ramp, scale=0.9)
            # far legs
            leg(8, -15, 1, 1, talon=griffin, ramp=RAMPS['gold'] if griffin else None)
            leg(-10, -15, -1, 1, hoof=not griffin)
            # tail
            im, d = cv.new()
            if griffin:
                taper(d, Ms([(-15, -20), (-20, -17), (-23, -11)]), 1.4 * S, 1.2 * S)
                disc(d, M(-23, -10), 1.8 * S)
            else:
                tw = sw * 1.5
                taper(d, Ms([(-15, -21), (-19 - tw, -18), (-21 - tw, -12), (-20 - tw, -7)]), 3 * S, 1 * S)
            cv.add(im, mane, sep=True)
            # body
            im, d = cv.new()
            poly(d, Ms([(-16, -21), (-12, -25), (4, -25), (12, -24), (15, -20), (13, -14), (4, -13), (-10, -13), (-16, -16)]))
            cv.add(im, coat, sep=True)
            # neck + head
            im, d = cv.new()
            if griffin:
                poly(d, Ms([(9, -24), (12, -31), (16, -35), (20, -34), (21, -30), (18, -27), (15, -20)]))
            else:
                poly(d, Ms([(9, -24), (13, -33), (17, -37), (20, -36), (25, -30), (24, -28), (19, -30), (16, -27), (15, -20)]))
                poly(d, Ms([(15.5, -36), (15, -40), (17.5, -37)]))
            cv.add(im, coat if not griffin else mane, sep=True)
            if griffin:
                # hooked gold beak and a feather ruff
                im, d = cv.new()
                poly(d, Ms([(20, -34), (24, -33), (25, -30), (23, -29), (22.5, -31), (20, -31)]))
                cv.add(im, RAMPS['gold'], sep=True)
                im, d = cv.new()
                for a, b in (((11, -30), (7, -32)), ((10, -27), (6, -28)), ((13, -33), (10, -36))):
                    d.line([P(*M(*a)), P(*M(*b))], fill=1, width=max(1, int(1.4 * S)))
                cv.add(im, mane, darken=1)
            else:
                # mane down the crest of the neck
                im, d = cv.new()
                taper(d, Ms([(16, -37), (13, -33), (10, -27), (8, -24)]), 2.2 * S, 1.2 * S)
                cv.add(im, mane, sep=True)
                # bridle
                im, d = cv.new()
                d.line([P(*M(18, -34)), P(*M(22, -29)), P(*M(14, -24))], fill=1, width=1)
                cv.add(im, RAMPS['leather'], darken=1, rim=False)
            im, d = cv.new(); d.point(P(*M(20 if griffin else 19.5, -33 if griffin else -34)), fill=1)
            if kind == 'nightmare':
                cv.add_overlay(im, GLOW['red'][1])
            else:
                cv.add(im, None, flat=DARK)
            if kind == 'unicorn':
                im, d = cv.new()
                d.line([P(*M(19, -37)), P(*M(25, -44))], fill=1, width=max(1, int(1.4 * S)))
                cv.add(im, RAMPS['gold_lt'], rim=False)
            if kind == 'nightmare':
                im, d = cv.new()
                for a, b in (((14, -36), (11, -41)), ((11, -31), (7, -35)), ((-19, -16), (-23, -19))):
                    d.line([P(*M(*a)), P(*M(*b))], fill=1, width=max(1, int(1.4 * S)))
                cv.add_overlay(im, GLOW['red'][0])
            # barding / caparison over the flank
            if s.mount_cloth:
                im, d = cv.new()
                poly(d, Ms([(-12, -24), (9, -24), (11, -13), (6, -10), (1, -13), (-4, -10), (-9, -13), (-13, -12)]))
                cv.add(im, RAMPS[s.mount_cloth], sep=True)
                im, d = cv.new()
                d.line([P(*M(-12, -23)), P(*M(9, -23))], fill=1, width=1)
                d.line([P(*M(-13, -12)), P(*M(-9, -13)), P(*M(-4, -10)), P(*M(1, -13)), P(*M(6, -10)), P(*M(11, -13))], fill=1, width=1)
                cv.add(im, RAMPS[s.trim], rim=False)
                if s.emblem and kind != 'chariot':
                    self._emblem(cv, M(-1, -18), s.emblem, 0.8)
            # saddle
            im, d = cv.new()
            poly(d, Ms([(-5, -27), (4, -27), (5, -24), (-6, -24)]))
            cv.add(im, RAMPS['leather'], sep=True)
            # near legs
            leg(11, -15, -1, 0, talon=griffin, ramp=RAMPS['gold'] if griffin else None)
            leg(-13, -15, 1, 0, hoof=not griffin)
            if kind == 'chariot':
                # the rider's car: a gilded box on a big spoked wheel, hitched to the horse
                C = lambda x, y: (o[0] + x * S, o[1] + y * S)
                im, d = cv.new()
                d.line([P(*C(4, -14)), P(*M(-12, -18))], fill=1, width=max(1, int(1.5 * S)))
                cv.add(im, RAMPS['wood'], darken=1)
                self._chariot = C
        elif kind == 'raptor':
            # bipedal hunting lizard: long counterweight tail, forward-thrust neck and toothy jaw
            leg(-3, -17, 1, 1, w=3, talon=True, ramp=coat)
            im, d = cv.new()
            taper(d, Ms([(-10, -20), (-18, -22), (-26, -23), (-32, -21)]), 4 * S, 1.2 * S)
            cv.add(im, coat, sep=True)
            im, d = cv.new()
            poly(d, Ms([(-12, -18), (-8, -24), (4, -25), (10, -22), (9, -16), (0, -13), (-9, -14)]))
            cv.add(im, coat, sep=True)
            im, d = cv.new()
            poly(d, Ms([(6, -23), (11, -30), (14, -33), (22, -33), (24, -31), (19, -29), (22, -28), (18, -27), (14, -26), (10, -19)]))
            cv.add(im, coat, sep=True)
            im, d = cv.new()
            for a, b in (((12, -33), (9, -37)), ((10, -31), (6, -34)), ((9, -28), (5, -30))):
                d.line([P(*M(*a)), P(*M(*b))], fill=1, width=max(1, int(1.5 * S)))
            cv.add(im, mane, sep=True)
            im, d = cv.new(); d.point(P(*M(17, -32)), fill=1); cv.add(im, None, flat=DARK)
            im, d = cv.new(); d.line([P(*M(18, -29)), P(*M(22, -29))], fill=1, width=1); cv.add(im, RAMPS['bone_w'], rim=False)
            if s.mount_cloth:
                im, d = cv.new()
                poly(d, Ms([(-7, -24), (5, -24), (6, -16), (1, -14), (-4, -16), (-8, -15)]))
                cv.add(im, RAMPS[s.mount_cloth], sep=True)
            im, d = cv.new()
            poly(d, Ms([(-5, -26), (4, -26), (5, -23), (-6, -23)]))
            cv.add(im, RAMPS['leather'], sep=True)
            # near leg: a big digitigrade hind leg with a sickle claw
            a = gait
            hipp, knee, hock, foot = M(0, -18), M(4 + a, -11), M(1 + a * 2, -4), M(4 + a * 3, -1)
            if mph is not None:   # the near leg strides half a cycle against the far one
                fo, up = stride(-1)
                knee, hock, foot = M(4 + fo * 0.35, -11 - up * 0.3), M(1 + fo * 0.7, -4 - up * 0.8), M(4 + fo, -1 - up)
            im, d = cv.new(); taper(d, [hipp, knee, hock, foot], 4 * S, 1.6 * S)
            cv.add(im, coat, sep=True)
            im, d = cv.new()
            fx, fy = foot
            for k in (-1, 0, 1):
                d.line([P(fx, fy), P(fx + (2.5 + k) * S, fy + (0.8 + k * 0.3) * S)], fill=1, width=1)
            cv.add(im, RAMPS['bone_w'])
        elif kind == 'mammoth':
            leg(9, -16, 0.5, 1, w=5)
            leg(-11, -16, -0.5, 1, w=5)
            im, d = cv.new()
            poly(d, Ms([(-19, -24), (-15, -33), (-4, -37), (8, -36), (16, -32), (19, -24), (17, -14), (6, -12), (-10, -12), (-18, -15)]))
            cv.add(im, coat, sep=True)
            im, d = cv.new()
            for x in range(-15, 16, 4):
                d.line([P(*M(x, -15)), P(*M(x - 1, -10))], fill=1, width=max(1, int(1.4 * S)))
            cv.add(im, coat, darken=1)
            # head, ear, trunk
            im, d = cv.new()
            poly(d, Ms([(13, -32), (20, -36), (25, -32), (26, -24), (23, -18), (17, -18), (14, -24)]))
            cv.add(im, coat, sep=True)
            im, d = cv.new()
            taper(d, Ms([(24, -22), (26, -14), (26, -7), (28, -4)]), 3.2 * S, 1.4 * S)
            cv.add(im, coat, sep=True)
            im, d = cv.new()
            poly(d, Ms([(14, -31), (10, -27), (11, -20), (15, -22)]))
            cv.add(im, coat, darken=1)
            im, d = cv.new()
            taper(d, Ms([(22, -19), (27, -15), (31, -16), (33, -21)]), 2.2 * S, 1.2 * S)
            cv.add(im, RAMPS['bone_w'], sep=True)
            im, d = cv.new(); d.point(P(*M(22, -28)), fill=1); cv.add(im, None, flat=DARK)
            if s.mount_cloth:
                im, d = cv.new()
                poly(d, Ms([(-10, -35), (8, -35), (10, -20), (5, -17), (0, -20), (-5, -17), (-11, -20)]))
                cv.add(im, RAMPS[s.mount_cloth], sep=True)
                if s.emblem:
                    self._emblem(cv, M(-1, -27), s.emblem, 0.8)
            im, d = cv.new()
            poly(d, Ms([(-5, -37), (4, -37), (5, -33), (-6, -33)]))
            cv.add(im, RAMPS['leather'], sep=True)
            leg(12, -16, -0.5, 0, w=5.2)
            leg(-14, -16, 0.5, 0, w=5.2)
        elif kind == 'serpent':
            # sea serpent: a coil on the ground, a hump under the saddle, the neck rearing forward
            im, d = cv.new()
            taper(d, Ms([(-28, -3), (-18, -2), (-8, -3), (4, -3), (14, -4)]), 4 * S, 6 * S)
            cv.add(im, coat, darken=1)
            im, d = cv.new()
            taper(d, Ms([(-24, -4), (-14, -8), (-6, -15), (2, -16), (9, -12), (16, -16), (21, -26), (23, -32)]), 5 * S, 6.5 * S)
            cv.tex = 'scale'
            cv.add(im, coat, sep=True)
            cv.tex = None
            im, d = cv.new()
            for x, y in ((-14, -9), (-6, -16), (3, -17), (17, -18), (21, -28)):
                poly(d, Ms([(x - 2, y - 2), (x, y - 6), (x + 2, y - 2)]))
            cv.add(im, mane, sep=True)
            im, d = cv.new()
            poly(d, Ms([(20, -34), (24, -38), (30, -36), (35, -33), (33, -30), (28, -31), (31, -28), (25, -28), (20, -29)]))
            cv.add(im, coat, sep=True)
            im, d = cv.new()
            poly(d, Ms([(21, -36), (18, -42), (23, -37)]))
            poly(d, Ms([(23, -38), (22, -43), (26, -38)]))
            cv.add(im, mane, sep=True)
            im, d = cv.new(); d.point(P(*M(27, -34)), fill=1); cv.add_overlay(im, GLOW[s.glow or 'teal'][1])
            im, d = cv.new()
            poly(d, Ms([(-5, -19), (4, -19), (5, -15), (-6, -15)]))
            cv.add(im, RAMPS['leather'], sep=True)

    def _chariot_front(self, cv: Canvas):
        """Gilded car box and wheel drawn over the rider's legs."""
        C = getattr(self, '_chariot', None)
        if not C:
            return
        s, S = self.s, self.S * MOUNT_SCALE
        im, d = cv.new()
        poly(d, [C(-11, -27), C(5, -27), C(7, -14), C(-11, -12)])
        cv.add(im, RAMPS[s.mount_cloth or 'blood'], sep=True)
        im, d = cv.new()
        d.line([P(*C(-11, -27)), P(*C(5, -27))], fill=1, width=max(1, int(1.4 * S)))
        d.line([P(*C(-11, -12)), P(*C(7, -14))], fill=1, width=1)
        cv.add(im, RAMPS['gold'], rim=False)
        if s.emblem:
            self._emblem(cv, C(-3, -20), 'sun', 0.8)
        c = C(-3, -8)
        r = 7.5 * S
        im, d = cv.new()
        d.ellipse([c[0] - r, c[1] - r, c[0] + r, c[1] + r], outline=1, width=max(2, int(1.8 * S)))
        for k in range(4):
            a = k * 45 + 10
            d.line([P(*polar(c, a, r)), P(*polar(c, a + 180, r))], fill=1, width=1)
        cv.add(im, RAMPS['gold'], sep=True)
        im, d = cv.new(); disc(d, c, 1.6 * S); cv.add(im, RAMPS['bronze'])
        self._chariot = None

    def _wings(self, cv: Canvas, root, pose, ramp=None, scale=1.0):
        """Feathered wings swept up behind the shoulders; the cape swing drives the flap."""
        S = self.S * scale
        wing = [(0, 0), (-2, -7), (-6, -13), (-11, -17), (-16, -18), (-14, -14), (-18, -12), (-15, -9), (-19, -6),
                (-15, -4), (-18, 0), (-13, 0), (-15, 4), (-9, 2), (-9, 6), (-5, 3)]
        flap = -pose['cape'] * 3.5 + pose['lean'] * 0.4
        for off, dk in ((-14, 1), (0, 0)):
            pts = rot([(x * S, y * S) for x, y in wing], root, flap + off)
            im, d = cv.new(); poly(d, pts)
            cv.add(im, RAMPS[ramp or self.s.wings], darken=dk + 0, sep=dk == 0)
            # feather rows: two shaded grooves
            im, d = cv.new()
            for a, b in (((-4, -5), (-15, -9)), ((-5, -1), (-15, -3))):
                q = rot([(a[0] * S, a[1] * S), (b[0] * S, b[1] * S)], root, flap + off)
                d.line([P(*q[0]), P(*q[1])], fill=1, width=1)
            cv.add(im, None, flat=RAMPS[ramp or self.s.wings][0 if dk else 1])

    def _dwings(self, cv: Canvas, root, pose):
        """Membrane (bat) wings: arm bone, three fingers, scalloped membrane.
        pose['wing']: 0 folded down the back, 1 spread wide (leaps / dives), -1 wrapped forward (guard)."""
        S, s = self.S, self.s
        sp = pose.get('wing', 0.35)
        k = s.wing_size
        wrap = max(0.0, -sp)
        sp = max(0.0, sp)
        # local coords: x back (negative), y up (negative)
        arm = [(0, 0), (-6, -9), (-12, -16)]
        tips = [(-25, -19), (-25, -9), (-18, -1)]
        sx = (0.5 + 0.5 * sp) * k
        sy = (0.8 + 0.25 * sp) * k
        fold = -(1 - sp) * 28 - pose['cape'] * 2.5 + pose['lean'] * 0.3 + wrap * 120
        for off, dk in ((14, 1), (0, 0)):
            sc = lambda pts: rot([(x * sx * S, y * sy * S) for x, y in pts], root, fold + off)
            mem = [arm[0], arm[1], arm[2], tips[0], (-21, -14), tips[1], (-17, -6), tips[2], (-9, -1), (-3, 3)]
            im, d = cv.new(); poly(d, sc(mem))
            if s.wing_rag:
                for a, b, c in (((-20, -16), (-23, -12), (-17, -12)), ((-14, -5), (-16, -2), (-11, -3))):
                    d.polygon([P(*q) for q in sc([a, b, c])], fill=0)
            cv.add(im, RAMPS[s.dwings], darken=dk, sep=dk == 0)
            im, d = cv.new()
            q = sc(arm)
            d.line([P(*q[0]), P(*q[1]), P(*q[2])], fill=1, width=max(2, int(2 * S)))
            for t in tips:
                a, b = sc([arm[2], t])
                d.line([P(*a), P(*b)], fill=1, width=1)
            cv.add(im, RAMPS[s.wing_bone], darken=dk, rim=False)
            im, d = cv.new()
            a, b = sc([arm[2], (-14, -20)])
            poly(d, [a, b, sc([(-11, -17)])[0]])
            cv.add(im, RAMPS[s.wing_bone], darken=dk)

    def _tail(self, cv: Canvas, root, pose):
        """Scaled tail sweeping from the hips; pose['tail'] (-1..1) lifts / sweeps the tip."""
        S, s = self.S, self.s
        L = s.tail_len
        tw = pose.get('tail', 0.0)
        sway = pose['cape'] * 0.5
        base = [(0, 0), (-4, 3), (-8, 4), (-12, 3), (-15, 0), (-16, -3)]
        if s.tail_tip == 'sting':   # scorpion: arcs up over the back
            base = [(0, 0), (-5, -1), (-9, -5), (-11, -11), (-9, -17), (-4, -20)]
        pts = []
        for i, (x, y) in enumerate(base):
            f = i / (len(base) - 1)
            pts.append((root[0] + (x * L - sway * f * 2 + tw * f * 6) * S,
                        root[1] + (y * (1 - 0.6 * max(0, tw)) - tw * f * f * 12 + sway * f) * S))
        im, d = cv.new()
        taper(d, pts, 3.5 * S, 1 * S)
        tip, prev = pts[-1], pts[-2]
        a = math.degrees(math.atan2(tip[1] - prev[1], tip[0] - prev[0]))
        if s.tail_tip == 'spade':
            poly(d, [polar(tip, a - 90, 2.5 * S), polar(tip, a, 4 * S), polar(tip, a + 90, 2.5 * S), polar(tip, a + 180, 1 * S)])
        elif s.tail_tip == 'sting':
            poly(d, [polar(tip, a - 90, 1.6 * S), polar(tip, a + 30, 4.5 * S), polar(tip, a + 90, 1.2 * S)])
        elif s.tail_tip == 'curl':
            c = polar(tip, a - 60, 2.5 * S)
            d.ellipse([c[0] - 2.5 * S, c[1] - 2.5 * S, c[0] + 2.5 * S, c[1] + 2.5 * S], outline=1, width=max(1, int(1.5 * S)))
        cv.tex = 'scale' if s.scales else None
        cv.add(im, RAMPS[s.tail], darken=1, sep=True)
        cv.tex = None
        if s.tail_tip == 'sting':   # segment bands instead of spines
            im, d = cv.new()
            for i in range(1, len(pts) - 1):
                p0, p1 = pts[i - 1], pts[i + 1]
                aa = math.degrees(math.atan2(p1[1] - p0[1], p1[0] - p0[0]))
                w = (3.4 - i * 0.4) * S * 0.5
                d.line([P(*polar(pts[i], aa - 90, w)), P(*polar(pts[i], aa + 90, w))], fill=1, width=1)
            cv.add(im, None, flat=RAMPS[s.tail][0])
            return
        # dorsal spines
        im, d = cv.new()
        for i in (1, 2, 3):
            p0, p1 = pts[i], pts[i + 1]
            m = ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2)
            aa = math.degrees(math.atan2(p1[1] - p0[1], p1[0] - p0[0]))
            w = (3.2 - i * 0.6) * S
            poly(d, [polar(m, aa, 1.5 * S), polar(polar(m, aa - 90, w), aa + 180, 1.5 * S), polar(m, aa + 180, 1.5 * S)])
        cv.add(im, RAMPS[s.crest_ramp or s.trim], darken=1)

    def _sigil(self, cv: Canvas, hand, pose):
        """Glowing blood sigil floating at the off hand."""
        S = self.S
        g = GLOW[self.s.glow]
        c = (hand[0] - 2 * S, hand[1] - 2 * S)
        r = (3.2 + min(pose['orb'], 3) * 0.4) * S
        im, d = cv.new()
        d.ellipse([c[0] - r, c[1] - r, c[0] + r, c[1] + r], outline=1, width=1)
        cv.add_overlay(im, g[1])
        im, d = cv.new()
        x, y = P(*c)
        d.point([(x, y), (x, y - 1), (x, y + 1), (x - 1, y), (x + 1, y)], fill=1)
        cv.add_overlay(im, g[2])

    def _wisps(self, cv: Canvas, hip, pose):
        """Little ghost wisps drifting around the body (death knight)."""
        S = self.S
        g = GLOW[self.s.wisps]
        ph = pose.get('ph', 0)
        im0, d0 = cv.new(); im1, d1 = cv.new(); im2, d2 = cv.new()
        if self.s.wisp_shape == 'pixel':
            # square data motes blinking around the body (nano swarm / quantum cubes)
            for k, (bx, by) in enumerate(((-15, -26), (12, -33), (-11, -5), (14, -14), (-6, -38))):
                wob = math.sin(ph * 1.3 + k * 1.7)
                x = int(round(hip[0] + (bx + wob) * S)); y = int(round(hip[1] + (by - wob * 2) * S))
                sz = 2 if (k + int(ph * 2)) % 3 else 1
                (d1 if sz == 2 else d0).rectangle([x, y, x + sz, y + sz], fill=1)
                d2.point([(x, y)], fill=1)
            cv.add_overlay(im0, g[0]); cv.add_overlay(im1, g[1]); cv.add_overlay(im2, g[2])
            return
        if self.s.wisp_shape == 'shard':
            # jagged crystal shards drifting around the body (chaos / godslayer)
            for k, (bx, by) in enumerate(((-16, -24), (13, -34), (-12, -6), (15, -12), (-7, -40))):
                wob = math.sin(ph * 0.9 + k * 1.9)
                x = hip[0] + (bx + wob * 0.8) * S; y = hip[1] + (by - wob * 1.5) * S
                tilt = 0.5 if k % 2 else -0.5
                pts = [(x + tilt * 3 * S, y - 3 * S), (x + 1.3 * S, y), (x - tilt * 3 * S, y + 3 * S), (x - 1.3 * S, y)]
                d1.polygon([P(*q) for q in pts], fill=1)
                d2.line([P(*pts[0]), P(*pts[2])], fill=1, width=1)
            cv.add_overlay(im1, g[1]); cv.add_overlay(im2, g[2])
            return
        for k, (bx, by) in enumerate(((-15, -26), (12, -33), (-11, -5))):
            wob = math.sin(ph * 1.1 + k * 2.1)
            x, y = hip[0] + bx * S, hip[1] + (by + wob * 2) * S
            x, y = int(round(x)), int(round(y))
            sway = 1 if wob > 0 else -1
            d1.rectangle([x, y, x + 1, y + 1], fill=1)               # head
            d0.point([(x, y + 2), (x + sway, y + 3), (x, y + 4), (x - sway, y + 5)], fill=1)   # tail
            d2.point([(x + 1, y)], fill=1)
        cv.add_overlay(im0, g[0]); cv.add_overlay(im1, g[1]); cv.add_overlay(im2, g[2])


    # -----------------------------------------------------------------
    def _hand(self, shoulder, rel, pose, back=False):
        S = self.S
        if self.s.style == 'melee2h' and back:
            # back hand grips the hilt just behind the front hand
            sh_f = None
            fh = pose['fh']
            return (shoulder[0] + (fh[0] - 1) * S + math.cos(math.radians(pose['wa'])) * -4 * S,
                    shoulder[1] + fh[1] * S + math.sin(math.radians(pose['wa'])) * -4 * S)
        if self.s.weapon == 'crossbow' and back:
            # back hand cradles the stock just behind the trigger hand
            fh = pose['fh']
            a = math.radians(pose['wa'])
            return (shoulder[0] + (fh[0] + 3) * S - math.cos(a) * 6 * S,
                    shoulder[1] + fh[1] * S - math.sin(a) * 6 * S + 1 * S)
        return (shoulder[0] + rel[0] * S, shoulder[1] + rel[1] * S)

    def _weapon(self, cv: Canvas, kind, hand, ang, pose, darken=0, string_to=None):
        n0 = len(cv.parts)
        if pose.get('thrust') and not darken:
            # speed streak trailing the blade on a thrust contact frame
            S = self.S
            dv = polar((0, 0), ang, 1); pv = polar((0, 0), ang + 90, 1)
            at = lambda a, b: (hand[0] + dv[0] * a * S + pv[0] * b * S, hand[1] + dv[1] * a * S + pv[1] * b * S)
            L = WLEN.get(kind, 15)
            im, d = cv.new()
            poly(d, [at(-14, 0), at(L * 0.6, -3.5), at(L + 4, 0), at(L * 0.6, 3.5)])
            cv.add(im, SMEAR[self.s.smear], rim=True)
        self._weapon_body(cv, kind, hand, ang, pose, darken, string_to)
        if pose.get('charge') and kind not in STAFFS and len(cv.parts) > n0:
            m = np.zeros_like(cv.parts[n0].mask)
            for p in cv.parts[n0:]:
                m |= p.mask
            edge = dilate4(m) & ~m
            cv.overlay.append((edge, tuple(int(GLOW[self.s.glow][1][i:i + 2], 16) for i in (1, 3, 5))))

    def _smear(self, cv: Canvas, shoulder, rel, sm):
        """Crescent motion smear swept by the weapon tip around the shoulder, a0 -> a1 (deg)."""
        S = self.S
        a0, a1 = sm[0], sm[1]
        L = WLEN.get(self.s.weapon, 15)
        hand = (shoulder[0] + rel[0] * S, shoulder[1] + rel[1] * S)
        R = math.hypot(hand[0] - shoulder[0], hand[1] - shoulder[1]) + L * 0.85 * S
        R = sm[2] * S if len(sm) > 2 else R
        w = (L * 0.5 + 1.5) * S
        n = 14
        outer, inner = [], []
        for i in range(n + 1):
            t = i / n
            a = a0 + (a1 - a0) * t
            outer.append(polar(shoulder, a, R))
            inner.append(polar(shoulder, a, R - 1 * S - w * (t ** 1.6)))
        im, d = cv.new()
        poly(d, outer + inner[::-1])
        cv.add(im, SMEAR[self.s.smear])

    def _weapon_body(self, cv: Canvas, kind, hand, ang, pose, darken=0, string_to=None):
        S = self.S
        if pose.get('dropw'):
            # dropped weapon lies on the floor beside the body, pointing back (stays inside the cell)
            hand = (hand[0] + 10 * S, self.y0 - 1.5 * S)
            ang = 182 if kind != 'bow' else 92
        dirv = polar((0, 0), ang, 1)
        perp = polar((0, 0), ang + 90, 1)
        at = lambda a, b: (hand[0] + dirv[0] * a * S + perp[0] * b * S, hand[1] + dirv[1] * a * S + perp[1] * b * S)

        def blade(length, hw, ramp, guard=3.5, grip=3, guard_ramp='gold', jag=False):
            im, d = cv.new()
            d.line([P(*at(-grip, 0)), P(*at(1, 0))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS[self.s.under], darken=darken)
            im, d = cv.new(); disc(d, at(-grip - 1, 0), 1.3 * S); cv.add(im, RAMPS[guard_ramp], darken=darken)
            im, d = cv.new()
            pts = [at(2.5, -hw), at(2 + length - hw * 2, -hw), at(2 + length, 0), at(2 + length - hw * 2, hw), at(2.5, hw)]
            if jag:
                pts = [at(2.5, -hw), at(2 + length * 0.5, -hw - 1), at(2 + length * 0.55, -hw + 0.5),
                       at(2 + length - hw * 2, -hw), at(2 + length, 0), at(2 + length - hw, hw + 0.5),
                       at(2 + length * 0.6, hw), at(2 + length * 0.4, hw + 1), at(2.5, hw)]
            poly(cv_draw := d, pts)
            cv.add(im, RAMPS[ramp], darken=darken, sep=not darken)
            im, d = cv.new()
            d.line([P(*at(2, -guard)), P(*at(2, guard))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS[guard_ramp], darken=darken)

        if kind == 'sword':
            blade(20, 1.5, 'steel_lt')
        elif kind == 'shortsword':
            blade(13, 1.5, 'steel_lt', guard=3)
        elif kind == 'dagger':
            # assassin's dagger: short leaf blade, small guard, a glint on the edge
            blade(9, 1.4, self.s.blade or 'steel_lt', guard=2.5, grip=2.5)
            if pose.get('charge') or pose['orb'] > 1:
                im, d = cv.new(); d.line([P(*at(3, 0)), P(*at(9, 0))], fill=1, width=1); cv.add_overlay(im, GLOW[self.s.glow][1])
        elif kind == 'needle':
            # fate needle: a long thin gilded rapier with a ring guard and a trailing gold thread
            blade(21, 0.9, self.s.blade or 'gold_lt', guard=2.5)
            im, d = cv.new()
            d.line([P(*at(21, 0)), P(*at(14, 3)), P(*at(6, 2)), P(*at(-2, 5))], fill=1, width=1)
            cv.add_overlay(im, GLOW[self.s.glow][1 if not darken else 0])
        elif kind == 'broken':
            blade(10, 1.5, 'rust', guard=3, guard_ramp='rust', jag=True)
        elif kind == 'greatsword':
            blade(27, 2.5, self.s.blade or 'iron_dark', guard=5, grip=6,
                  guard_ramp='blood' if not self.s.blade else self.s.trim, jag=not self.s.blade)
            im, d = cv.new()
            d.line([P(*at(4, 2.2)), P(*at(25, 1))], fill=1, width=1)
            cv.add_overlay(im, GLOW['red' if not self.s.blade else self.s.glow][0])
            if self.s.crack and not pose.get('dropw'):
                im, d = cv.new()
                d.line([P(*at(a_, b_)) for a_, b_ in ((5, -1), (9, 1), (12, -1.5), (16, 1), (19, -1), (23, 1), (27, 0))], fill=1, width=1)
                cv.add_overlay(im, GLOW[self.s.crack][1 if not darken else 0])
        elif kind == 'thornblade':
            blade(30, 3, 'bronze_gr', guard=6, grip=7, guard_ramp='thorn', jag=True)
            im, d = cv.new()
            for t in (8, 14, 20, 26):
                poly(d, [at(t, -3), at(t + 1.5, -6), at(t + 2.5, -3)])
            cv.add(im, RAMPS['thorn'], darken=darken)
        elif kind == 'mace':
            im, d = cv.new()
            d.line([P(*at(-3, 0)), P(*at(11, 0))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS['wood'], darken=darken)
            im, d = cv.new()
            c = at(13, 0)
            disc(d, c, 3.5 * S)
            for a in range(0, 360, 90):
                b = polar(c, ang + a + 45, 3 * S)
                poly(d, [polar(b, ang + a + 45 - 90, 1.2 * S), polar(b, ang + a + 45, 2.5 * S), polar(b, ang + a + 135, 1.2 * S)])
            cv.add(im, RAMPS['gold_lt'], darken=darken)
            if pose['orb'] > 0:
                im, d = cv.new(); disc(d, c, 1.5 * S); cv.add_overlay(im, GLOW['gold'][1])
        elif kind == 'morningstar':
            # iron-banded haft and a big spiked iron ball
            im, d = cv.new()
            d.line([P(*at(-3, 0)), P(*at(13, 0))], fill=1, width=max(2, int(2.2 * S)))
            cv.add(im, RAMPS[self.s.haft or 'wood'], darken=darken)
            c = at(16, 0)
            im, d = cv.new()
            for a in range(0, 360, 45):
                b = polar(c, ang + a, 3.6 * S)
                poly(d, [polar(b, ang + a - 90, 1.1 * S), polar(b, ang + a, 2.4 * S), polar(b, ang + a + 90, 1.1 * S)])
            cv.add(im, RAMPS['steel_lt'], darken=darken, rim=False)
            im, d = cv.new()
            disc(d, c, 3.9 * S)
            cv.add(im, RAMPS[self.s.blade or 'iron_dark'], darken=darken, sep=not darken)
            im, d = cv.new()
            d.line([P(*at(10.5, -1.4)), P(*at(10.5, 1.4))], fill=1, width=max(1, int(1.4 * S)))
            cv.add(im, RAMPS[self.s.trim], darken=darken, rim=False)
            if pose['orb'] > 0 or pose.get('charge'):
                im, d = cv.new(); disc(d, c, 1.6 * S); cv.add_overlay(im, GLOW[self.s.glow][1])
        elif kind == 'staff':
            im, d = cv.new()
            d.line([P(*at(-13, 0)), P(*at(16, 0))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS['wood'], darken=darken)
            im, d = cv.new()
            c = at(19, 0)
            d.ellipse([c[0] - 3.5 * S, c[1] - 3.5 * S, c[0] + 3.5 * S, c[1] + 3.5 * S], outline=1, width=max(1, int(1.5 * S)))
            poly(d, [at(15, -2), at(16.5, 0), at(15, 2), at(14, 0)])
            cv.add(im, RAMPS['gold'], darken=darken)
            g = GLOW[self.s.glow]
            im, d = cv.new(); disc(d, c, (1.5 + pose['orb'] * 1.0) * S); cv.add_overlay(im, g[1])
            im, d = cv.new(); disc(d, c, 0.6 * S); cv.add_overlay(im, g[2])
            if pose['orb'] >= 1.5:   # sparks
                im, d = cv.new()
                for a in range(0, 360, 60):
                    q = polar(c, a + pose['orb'] * 20, 6 * S)
                    d.point(P(*q), fill=1)
                cv.add_overlay(im, g[2])
        elif kind == 'warhammer':
            # long haft, big squared head with a sun boss (paladin)
            im, d = cv.new()
            d.line([P(*at(-5, 0)), P(*at(16, 0))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS['wood'], darken=darken)
            im, d = cv.new()
            for t in (-5, 5):
                disc(d, at(t, 0), 1.1 * S)
            cv.add(im, RAMPS['gold_lt'], darken=darken, rim=False)
            im, d = cv.new()
            poly(d, [at(15, -5), at(21, -5), at(21.5, -3.5), at(21.5, 4.5), at(21, 6), at(15, 6), at(14.5, 4.5), at(14.5, -3.5)])
            cv.add(im, RAMPS['steel_w'], darken=darken, sep=not darken)
            im, d = cv.new()
            d.line([P(*at(14.8, -4)), P(*at(14.8, 5))], fill=1, width=1)
            d.line([P(*at(21.2, -4)), P(*at(21.2, 5))], fill=1, width=1)
            cv.add(im, RAMPS['gold_lt'], darken=darken, rim=False)
            im, d = cv.new(); disc(d, at(18, 0.5), 1.2 * S)
            if pose['orb'] > 0 or pose.get('charge'):
                cv.add_overlay(im, GLOW['gold'][1])
            else:
                cv.add(im, RAMPS['gold_lt'], darken=darken, rim=False)
        elif kind == 'runemace':
            # gilded haft with a carved block head; its rune lights when casting
            im, d = cv.new()
            d.line([P(*at(-4, 0)), P(*at(12, 0))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS['gold'], darken=darken)
            im, d = cv.new(); disc(d, at(-4.5, 0), 1.3 * S); cv.add(im, RAMPS['gold_lt'], darken=darken)
            im, d = cv.new()
            poly(d, [at(11, -4), at(17, -4), at(17, 4), at(11, 4)])
            cv.add(im, RAMPS['bronze'], darken=darken, sep=not darken)
            im, d = cv.new()
            d.line([P(*at(11, -4)), P(*at(11, 4))], fill=1, width=1)
            cv.add(im, RAMPS['gold_lt'], darken=darken, rim=False)
            im, d = cv.new()
            d.line([P(*at(12.5, -1.5)), P(*at(15.5, 1.5))], fill=1, width=1)
            d.line([P(*at(15.5, -1.5)), P(*at(12.5, 1.5))], fill=1, width=1)
            if pose['orb'] > 0.5 or pose.get('charge'):
                cv.add_overlay(im, GLOW['gold'][1])
            else:
                cv.add(im, None, flat=RAMPS['gold_lt'][2])
        elif kind == 'sabre':
            # curved single-edged blade (dualblade)
            im, d = cv.new()
            d.line([P(*at(-3, 0)), P(*at(1, 0))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS[self.s.under], darken=darken)
            im, d = cv.new()
            top, bot = [], []
            for i in range(9):
                t = i / 8
                a = 2.5 + t * 16
                bend = -t * t * 4.5
                hw = 1.6 * (1 - t * 0.7)
                top.append(at(a, bend - hw)); bot.append(at(a, bend + hw * 0.6))
            poly(d, top + [at(19.5, -5)] + bot[::-1])
            cv.add(im, RAMPS[self.s.blade or 'steel_lt'], darken=darken, sep=not darken)
            im, d = cv.new()
            d.line([P(*at(2, -2.5)), P(*at(2, 2.5))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS['gold'], darken=darken)
        elif kind == 'runeblade':
            # broad dragon-blade with a fanged guard and a glowing fuller
            blade(21, 2.0, self.s.blade or 'ember', guard=4, grip=4, guard_ramp=self.s.trim)
            im, d = cv.new()
            d.line([P(*at(4, 0)), P(*at(19, 0))], fill=1, width=1)
            cv.add_overlay(im, GLOW[self.s.glow][1 if not darken else 0])
            im, d = cv.new()
            poly(d, [at(2, -4), at(5, -5), at(3, -2.5)]); poly(d, [at(2, 4), at(5, 5), at(3, 2.5)])
            cv.add(im, RAMPS[self.s.trim], darken=darken)
        elif kind in ('scythe', 'halberd', 'spear', 'trident', 'lance'):
            # pole arms: long haft, a head per kind
            hr = self.s.blade or 'steel_lt'
            im, d = cv.new()
            d.line([P(*at(-12, 0)), P(*at(22, 0))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS[self.s.haft or ('wood' if kind != 'trident' else 'bone_w')], darken=darken)
            if kind in ('lance', 'spear') and self.s.pennant:
                # swallow-tailed banner hanging from below the head, fluttering with the cape swing
                sw = pose['cape'] * 0.6
                im, d = cv.new()
                poly(d, [at(19, -1), at(19, -8 - sw), at(12 - sw, -9 - sw), at(14.5, -5.5), at(11 - sw, -3), at(13, -1)])
                cv.add(im, RAMPS[self.s.pennant], darken=darken)
                im, d = cv.new()
                d.line([P(*at(16.5, -2.5)), P(*at(16.5, -6.5))], fill=1, width=1)
                cv.add(im, None, flat=RAMPS[self.s.trim][2])
            im, d = cv.new()
            for t in (-12, 4, 20):
                disc(d, at(t, 0), 1.1 * S)
            cv.add(im, RAMPS[self.s.trim], darken=darken, rim=False)
            im, d = cv.new()
            if kind == 'scythe':
                # hooked scythe blade sweeping back from the head + a short spike
                poly(d, [at(20, -1), at(24, -2), at(27, -1), at(26, 3), at(22, 8), at(16, 11), at(20, 6), at(21, 2)])
                poly(d, [at(22, -1), at(27, -1.2), at(22, 1)])
            elif kind == 'halberd':
                # axe blade + top spike; icicles on the edge
                poly(d, [at(18, -1), at(26, -1), at(29, 0), at(26, 1), at(23, 1), at(24, 6), at(20, 7), at(17, 5)])
                poly(d, [at(19, -1), at(21, -4), at(22, -1)])
            elif kind == 'lance':
                # long tapering lance head with a cross-bar
                poly(d, [at(21, -1.8), at(25, -2.2), at(33, 0), at(25, 2.2), at(21, 1.8)])
                d.line([P(*at(20.5, -3)), P(*at(20.5, 3))], fill=1, width=max(2, int(2 * S)))
            elif kind == 'spear':
                # long leaf head with a cross-guard
                poly(d, [at(22, -1.6), at(26, -2.4), at(31, 0), at(26, 2.4), at(22, 1.6)])
                d.line([P(*at(21, -3.5)), P(*at(21, 3.5))], fill=1, width=max(2, int(2 * S)))
            else:  # trident
                d.line([P(*at(20, -4)), P(*at(20, 4))], fill=1, width=max(2, int(2 * S)))
                for b_ in (-4, 0, 4):
                    poly(d, [at(20, b_ - 1), at(25 + (b_ == 0) * 2, b_ - 0.3), at(26.5 + (b_ == 0) * 2, b_), at(20, b_ + 1)])
            cv.add(im, RAMPS[hr], darken=darken, sep=not darken)
            if kind == 'spear':
                if self.s.crack and not pose.get('dropw'):
                    im, d = cv.new()
                    d.line([P(*at(a_, b_)) for a_, b_ in ((22, 0), (26, -1), (28, 0.5), (31, 0))], fill=1, width=1)
                    cv.add_overlay(im, GLOW[self.s.crack][1 if not darken else 0])
            if pose.get('charge') or pose['orb'] > 1:
                im, d = cv.new(); disc(d, at(24, 0), 1.2 * S); cv.add_overlay(im, GLOW[self.s.glow][1])
        elif kind == 'cleaver':
            # black cleaver: short grip, broad single-edged slab of a blade, squared notched tip
            im, d = cv.new()
            d.line([P(*at(-4, 0)), P(*at(3, 0))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS[self.s.haft or 'leather'], darken=darken)
            im, d = cv.new()
            poly(d, [at(3, -2), at(18, -2.6), at(21, -1.5), at(21.5, 2.5), at(19, 6.5), at(6, 5), at(3, 2.5)])
            cv.add(im, RAMPS[self.s.blade or 'iron_dark'], darken=darken, sep=not darken)
            im, d = cv.new()
            d.line([P(*at(6, 4.6)), P(*at(18.5, 6.1))], fill=1, width=1)
            cv.add(im, None, flat=RAMPS['steel_lt'][2] if not darken else RAMPS['steel'][1])
            im, d = cv.new()
            for q in (at(10, 5.4), at(14.5, 5.9), at(8, 0.5), at(16, 1)):
                d.point(P(*q), fill=1)
            cv.add(im, None, flat=DARK)
            im, d = cv.new()
            poly(d, [at(2, -3), at(4, -3), at(4, 3.5), at(2, 3.5)])
            cv.add(im, RAMPS[self.s.trim], darken=darken, rim=False)
            if pose.get('charge') or pose['orb'] > 1:
                im, d = cv.new()
                d.line([P(*at(7, 5)), P(*at(19, 6.4))], fill=1, width=1)
                cv.add_overlay(im, GLOW[self.s.glow][1])
        elif kind == 'flask':
            # alchemist's flask held out: a round glass belly on a short neck, a glowing brew inside
            g = GLOW[self.s.glow]
            im, d = cv.new()
            d.line([P(*at(0, 0)), P(*at(4.5, 0))], fill=1, width=max(2, int(1.8 * S)))
            disc(d, at(7, 0), 3.4 * S)
            cv.add(im, RAMPS['white'], darken=darken, sep=not darken)
            im, d = cv.new()
            d.line([P(*at(-0.5, -1.4)), P(*at(-0.5, 1.4))], fill=1, width=max(1, int(1.4 * S)))
            cv.add(im, RAMPS['wood'], darken=darken, rim=False)
            im, d = cv.new(); disc(d, at(7.6, 0), 2.3 * S); cv.add_overlay(im, g[1])
            im, d = cv.new(); d.point([P(*at(6, -1.5)), P(*at(8.5, 1))], fill=1); cv.add_overlay(im, g[2])
        elif kind == 'lute':
            # bard's lute swung by the neck: a pear-shaped wooden body, a sound hole, strings and a bent peg head
            im, d = cv.new()
            d.line([P(*at(-3, 0)), P(*at(7, 0))], fill=1, width=max(2, int(1.8 * S)))
            d.line([P(*at(-3, 0)), P(*at(-5, -1.5))], fill=1, width=max(2, int(1.6 * S)))
            cv.add(im, RAMPS['wood'], darken=darken + 1, sep=not darken)
            im, d = cv.new()
            poly(d, [at(5, 0), at(7.5, -4.5), at(11.5, -6.5), at(16, -6), at(19, -3), at(19.5, 0), at(19, 3),
                     at(16, 6), at(11.5, 6.5), at(7.5, 4.5)])
            cv.add(im, RAMPS['ochre'], darken=darken, sep=not darken)
            im, d = cv.new(); disc(d, at(13.5, 0), 1.8 * S); cv.add(im, None, flat=DARK)
            im, d = cv.new()
            d.line([P(*at(-3, 0)), P(*at(18, 0))], fill=1, width=1)
            cv.add(im, None, flat=RAMPS['white'][2])
        elif kind == 'horn':
            # dread war horn: a curved banded horn swung like a club, bell forward
            im, d = cv.new()
            pts = []
            for i in range(9):
                t = i / 8
                pts.append((-2 + 15 * t, -3.5 * t * t, 0.7 + 3.2 * t ** 1.6))
            top = [at(a_, b_ - w_) for a_, b_, w_ in pts]
            bot = [at(a_, b_ + w_) for a_, b_, w_ in reversed(pts)]
            poly(d, top + bot)
            cv.add(im, RAMPS['bone'], darken=darken, sep=not darken)
            im, d = cv.new()
            for i in (3, 6):
                a_, b_, w_ = pts[i]
                d.line([P(*at(a_, b_ - w_)), P(*at(a_, b_ + w_))], fill=1, width=max(1, int(1.3 * S)))
            a_, b_, w_ = pts[8]
            d.line([P(*at(a_, b_ - w_)), P(*at(a_, b_ + w_))], fill=1, width=max(1, int(1.6 * S)))
            cv.add(im, RAMPS[self.s.trim], darken=darken, rim=False)
            im, d = cv.new()
            d.line([P(*at(a_ + 0.3, b_ - w_ + 1)), P(*at(a_ + 0.3, b_ + w_ - 1))], fill=1, width=1)
            cv.add(im, None, flat=DARK)
            if pose.get('charge') or pose['orb'] > 1:
                im, d = cv.new(); disc(d, at(a_ + 1.5, b_), 1.5 * S); cv.add_overlay(im, GLOW[self.s.glow][1])
        elif kind == 'greataxe':
            im, d = cv.new()
            d.line([P(*at(-7, 0)), P(*at(18, 0))], fill=1, width=max(2, int(2.4 * S)))
            cv.add(im, RAMPS[self.s.haft or 'obsidian'], darken=darken)
            im, d = cv.new()
            # huge crescent bit on the leading side, back spike behind
            poly(d, [at(12, -1), at(13, -6), at(17, -10), at(22, -9), at(23, -3), at(23, 4), at(21, 9), at(17, 10),
                     at(13, 6), at(12, 1)])
            cv.add(im, RAMPS[self.s.blade or 'lava'], darken=darken, sep=not darken)
            if self.s.haft:
                # forged bit: a dark cheek near the haft so the edge reads as a blade, not a block
                im, d = cv.new()
                poly(d, [at(12, -1), at(13.5, -5), at(16.5, -6), at(17, 5), at(13.5, 5), at(12, 1)])
                cv.add(im, None, flat=RAMPS['steel'][1] if not darken else RAMPS['steel'][0])
            im, d = cv.new()
            poly(d, [at(14, 0), at(14, 1), at(10, 8), at(12, 2)])
            cv.add(im, RAMPS[self.s.haft or 'obsidian'], darken=darken)
            im, d = cv.new()
            d.line([P(*at(22, -7)), P(*at(23, 0)), P(*at(21, 7))], fill=1, width=1)
            cv.add_overlay(im, GLOW[self.s.glow][1 if not darken else 0])
        elif kind == 'axe':
            # long-hafted bearded axe: one broad bit flaring off the leading side, spike on top
            im, d = cv.new()
            d.line([P(*at(-7, 0)), P(*at(20, 0))], fill=1, width=max(2, int(2.4 * S)))
            cv.add(im, RAMPS[self.s.haft or 'wood'], darken=darken)
            im, d = cv.new()
            poly(d, [at(13, -1.5), at(19, -1.5), at(21, -4), at(25, -6), at(26, 0), at(25, 7), at(21, 9), at(17, 4), at(13, 1.5)])
            cv.add(im, RAMPS[self.s.blade or 'steel_lt'], darken=darken, sep=not darken)
            im, d = cv.new()
            d.line([P(*at(25, -5)), P(*at(25.8, 0)), P(*at(24.8, 6.5))], fill=1, width=1)
            cv.add(im, None, flat='#ffffff' if not darken else RAMPS['steel'][2])
            im, d = cv.new()
            poly(d, [at(13, -1.5), at(17, -1.5), at(17, 1.5), at(13, 1.5)])
            cv.add(im, RAMPS[self.s.trim], darken=darken, rim=False)
            if pose.get('charge'):
                im, d = cv.new()
                d.line([P(*at(21, -3)), P(*at(24, -1)), P(*at(22, 2)), P(*at(25, 5))], fill=1, width=1)
                cv.add_overlay(im, GLOW[self.s.glow][1])
        elif kind == 'greathammer':
            # two-handed war hammer: long haft, a big squared steel head banded in trim, back spike
            im, d = cv.new()
            d.line([P(*at(-7, 0)), P(*at(16, 0))], fill=1, width=max(2, int(2.4 * S)))
            cv.add(im, RAMPS[self.s.haft or 'wood'], darken=darken)
            im, d = cv.new()
            poly(d, [at(14, -7), at(22, -7), at(23, -5.5), at(23, 6.5), at(22, 8), at(14, 8), at(13, 6.5), at(13, -5.5)])
            cv.add(im, RAMPS[self.s.blade or 'steel'], darken=darken, sep=not darken)
            im, d = cv.new()
            d.line([P(*at(15.5, -6.5)), P(*at(15.5, 7.5))], fill=1, width=max(1, int(1.5 * S)))
            d.line([P(*at(20.5, -6.5)), P(*at(20.5, 7.5))], fill=1, width=max(1, int(1.5 * S)))
            poly(d, [at(17, 8), at(19, 8), at(18, 12)])
            cv.add(im, RAMPS[self.s.trim], darken=darken, rim=False)
            if self.s.crack and not pose.get('dropw'):
                im, d = cv.new()
                d.line([P(*at(a_, b_)) for a_, b_ in ((14, -5), (17, -2), (16, 1), (19, 3), (18, 6), (22, 7))], fill=1, width=1)
                cv.add_overlay(im, GLOW[self.s.crack][1 if not darken else 0])
            if pose.get('charge') or pose['orb'] > 0.5:
                im, d = cv.new(); disc(d, at(18, 0.5), 1.6 * S); cv.add_overlay(im, GLOW[self.s.glow][1])
        elif kind == 'flail':
            # short haft, a sagging chain and a spiked iron ball
            im, d = cv.new()
            d.line([P(*at(-3, 0)), P(*at(7, 0))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS['wood'], darken=darken)
            im, d = cv.new(); disc(d, at(7.5, 0), 1.3 * S); cv.add(im, RAMPS[self.s.trim], darken=darken, rim=False)
            sag = 3 + pose['cape'] * 0.5
            ball = at(16, sag)
            im, d = cv.new()
            for i in range(1, 6):
                t = i / 6
                q = at(7.5 + t * 8.5, sag * t * t)
                d.ellipse([q[0] - 0.8 * S, q[1] - 0.8 * S, q[0] + 0.8 * S, q[1] + 0.8 * S], outline=1)
            cv.add(im, None, flat=RAMPS['steel_lt'][2] if not darken else RAMPS['steel'][2])
            im, d = cv.new()
            disc(d, ball, 3.6 * S)
            for a in range(0, 360, 60):
                b = polar(ball, a + 15, 3.2 * S)
                poly(d, [polar(b, a + 15 - 90, 1.2 * S), polar(b, a + 15, 2.5 * S), polar(b, a + 105, 1.2 * S)])
            cv.add(im, RAMPS['steel_lt'], darken=darken, sep=not darken)
            if pose.get('charge'):
                im, d = cv.new(); disc(d, ball, 1.2 * S); cv.add_overlay(im, GLOW[self.s.glow][1])
        elif kind == 'fist':
            return  # the gauntlet itself is drawn over the hand (_fist)
        elif kind == 'maul':
            im, d = cv.new()
            d.line([P(*at(-6, 0)), P(*at(15, 0))], fill=1, width=max(2, int(2.4 * S)))
            cv.add(im, RAMPS['wood'], darken=darken)
            im, d = cv.new()
            # rough stone block head, chipped corners
            poly(d, [at(13, -6), at(19, -7), at(23, -5), at(23, 6), at(20, 8), at(13, 7), at(12, 3), at(12, -3)])
            cv.add(im, RAMPS['stone'], darken=darken, sep=not darken)
            im, d = cv.new()
            d.line([P(*at(15, -4)), P(*at(17, 0)), P(*at(16, 4))], fill=1, width=1)
            d.line([P(*at(12, -1)), P(*at(23, -1))], fill=1, width=1)
            cv.add(im, None, flat=RAMPS['stone'][1] if not pose.get('charge') else GLOW['gold'][1])
        elif kind == 'orbstaff':
            # long staff whose clawed head cradles a glowing orb (rings orbit it when charged)
            g = GLOW[self.s.glow]
            shaft = 'bone_w' if self.s.armor == 'bone_w' else 'gold'
            im, d = cv.new()
            d.line([P(*at(-13, 0)), P(*at(16, 0))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS[shaft], darken=darken)
            im, d = cv.new()
            for b_ in (-3, 3):
                d.line([P(*at(15, 0)), P(*at(18, b_)), P(*at(22, b_ * 0.6))], fill=1, width=1)
            cv.add(im, RAMPS[self.s.trim], darken=darken, rim=False)
            c = at(19.5, 0)
            im, d = cv.new(); disc(d, c, 2.4 * S); cv.add(im, None, flat=g[0])
            im, d = cv.new(); disc(d, c, (1.4 + pose['orb'] * 0.5) * S); cv.add_overlay(im, g[1])
            im, d = cv.new(); disc(d, c, 0.6 * S); cv.add_overlay(im, g[2])
            if pose['orb'] >= 1.5:
                im, d = cv.new()
                r = 5.5 * S
                d.ellipse([c[0] - r, c[1] - r * 0.45, c[0] + r, c[1] + r * 0.45], outline=1, width=1)
                cv.add_overlay(im, g[1])
        elif kind == 'hourglass':
            # chrono staff: gilded pole crowned by an hourglass in a cage, a gear ring below it
            g = GLOW[self.s.glow]
            im, d = cv.new()
            d.line([P(*at(-13, 0)), P(*at(15, 0))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS[self.s.haft or 'gold'], darken=darken)
            im, d = cv.new()
            poly(d, [at(15, -3), at(15, 3), at(18.5, 0.6), at(22, 3), at(22, -3), at(18.5, -0.6)])
            cv.add(im, None, flat=RAMPS['white'][1] if not darken else RAMPS['steel'][1])
            im, d = cv.new()
            poly(d, [at(15.5, -1.8), at(15.5, 1.8), at(17.8, 0.4), at(17.8, -0.4)])
            poly(d, [at(21.5, -1.2), at(21.5, 1.2), at(20.2, 0)])
            cv.add_overlay(im, g[1])
            im, d = cv.new()
            for a_ in (14.5, 22.5):
                d.line([P(*at(a_, -3.6)), P(*at(a_, 3.6))], fill=1, width=max(1, int(1.4 * S)))
            d.line([P(*at(14.5, -3.6)), P(*at(22.5, -3.6))], fill=1, width=1)
            d.line([P(*at(14.5, 3.6)), P(*at(22.5, 3.6))], fill=1, width=1)
            c = at(11, 0)
            d.ellipse([c[0] - 2 * S, c[1] - 2 * S, c[0] + 2 * S, c[1] + 2 * S], outline=1, width=1)
            cv.add(im, RAMPS[self.s.trim], darken=darken, rim=False)
            if pose['orb'] >= 1.5:
                im, d = cv.new()
                for a_ in range(0, 360, 60):
                    d.point(P(*polar(at(18.5, 0), a_ + pose['orb'] * 20, 6 * S)), fill=1)
                cv.add_overlay(im, g[2])
        elif kind == 'tome':
            # eldritch grimoire held open-handed: a thick bound book, gilded corners, a glowing eye sigil
            g = GLOW[self.s.glow]
            c = (hand[0] + 1.5 * S, hand[1] - 3 * S)
            im, d = cv.new()
            d.rectangle([c[0] - 3.5 * S, c[1] - 4.5 * S, c[0] + 3.5 * S, c[1] + 4.5 * S], fill=1)
            cv.add(im, RAMPS['leather'], darken=darken, sep=not darken)
            im, d = cv.new()
            d.rectangle([c[0] - 3.5 * S, c[1] - 4.5 * S, c[0] + 3.5 * S, c[1] + 4.5 * S], outline=1, width=1)
            cv.add(im, RAMPS[self.s.trim], darken=darken, rim=False)
            im, d = cv.new()
            d.line([P(c[0] + 2.4 * S, c[1] - 3.5 * S), P(c[0] + 2.4 * S, c[1] + 3.5 * S)], fill=1, width=1)
            cv.add(im, None, flat=RAMPS['white_w'][2] if not darken else RAMPS['white_w'][1])
            im, d = cv.new()
            d.point(P(c[0] - 0.5 * S, c[1]), fill=1)
            d.point(P(c[0] - 1.5 * S, c[1]), fill=1); d.point(P(c[0] + 0.5 * S, c[1]), fill=1)
            cv.add_overlay(im, g[1] if pose['orb'] < 1.5 else g[2])
            if pose['orb'] >= 1.5:
                im, d = cv.new()
                for k_ in range(3):
                    d.point(P(c[0] - 2 * S + k_ * 2 * S, c[1] - (6 + k_) * S), fill=1)
                cv.add_overlay(im, g[1])
        elif kind == 'gravorb':
            # gravity orb cupped in the gauntlet: a dark sphere ringed by a tilted orbit and a few floating stones
            g = GLOW[self.s.glow]
            c = (hand[0] + dirv[0] * 3 * S, hand[1] + dirv[1] * 3 * S - 1 * S)
            im, d = cv.new(); disc(d, c, 4.4 * S); cv.add(im, RAMPS['abyss'], darken=darken, sep=not darken)
            im, d = cv.new(); disc(d, (c[0] - 1.2 * S, c[1] - 1.2 * S), 1.6 * S); cv.add_overlay(im, g[1])
            im, d = cv.new()
            r = (6.5 + (pose['orb'] >= 1.5) * 1.5) * S
            d.ellipse([c[0] - r, c[1] - r * 0.35, c[0] + r, c[1] + r * 0.35], outline=1, width=1)
            cv.add_overlay(im, g[0] if darken else g[1])
            im, d = cv.new()
            for a_ in (40, 160, 260):
                q = polar(c, a_ + pose['cape'] * 15, 6.5 * S)
                d.rectangle([q[0] - 0.8 * S, q[1] - 0.8 * S, q[0] + 0.8 * S, q[1] + 0.8 * S], fill=1)
            cv.add(im, RAMPS['stone'], darken=darken, rim=False)
        elif kind == 'banner':
            # sun banner: tall pole, cross-bar and a long swallow-tailed cloth hanging beside the pole
            im, d = cv.new()
            d.line([P(*at(-13, 0)), P(*at(24, 0))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS[self.s.haft or 'gold'], darken=darken)
            sw = pose['cape'] * 0.5
            cloth = self.s.pennant or self.s.cloth or 'cream'
            im, d = cv.new()
            poly(d, [at(21.5, 0.5), at(21.5, 9), at(8 - sw, 9 + sw * 0.5), at(10.5 - sw, 5.5), at(7 - sw, 2), at(9, 0.5)])
            cv.add(im, RAMPS[cloth], darken=darken)
            im, d = cv.new()
            o = at(16, 4.8)
            disc(d, o, 1.6 * S)
            for a_, b_ in ((19.5, 4.8), (12.5, 4.8), (16, 8), (16, 1.6)):
                d.line([P(*o), P(*at(a_, b_))], fill=1, width=1)
            cv.add(im, None, flat=RAMPS[self.s.trim][2])
            im, d = cv.new()
            d.line([P(*at(22, -2)), P(*at(22, 10))], fill=1, width=max(1, int(1.5 * S)))
            disc(d, at(25, 0), 1.3 * S)
            cv.add(im, RAMPS[self.s.trim], darken=darken, rim=False)
            if pose['orb'] > 0.5 or pose.get('charge'):
                im, d = cv.new(); disc(d, o, (1.2 + pose['orb'] * 0.4) * S); cv.add_overlay(im, GLOW[self.s.glow][1])
        elif kind == 'crystalstaff':
            # slender staff crowned with a long glowing crystal
            g = GLOW[self.s.glow]
            im, d = cv.new()
            d.line([P(*at(-13, 0)), P(*at(16, 0))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS[self.s.haft or 'gold'], darken=darken)
            im, d = cv.new()
            poly(d, [at(15, 0), at(18, -2.4), at(24, 0), at(18, 2.4)])
            cv.add(im, None, flat=g[0])
            im, d = cv.new()
            poly(d, [at(16, 0), at(18, -1.4), at(22.5, 0), at(18, 1.4)])
            cv.add_overlay(im, g[1] if pose['orb'] < 1.5 else g[2])
            if pose['orb'] >= 1.5:
                im, d = cv.new()
                for a_ in range(0, 360, 45):
                    q = polar(at(19, 0), a_, 4.5 * S)
                    d.point(P(*q), fill=1)
                cv.add_overlay(im, g[2])
        elif kind == 'crossstaff':
            # short gilded rod topped by a ring and a cross
            im, d = cv.new()
            d.line([P(*at(-5, 0)), P(*at(12, 0))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS['gold'], darken=darken)
            im, d = cv.new()
            c = at(14.5, 0)
            d.ellipse([c[0] - 2.6 * S, c[1] - 2.6 * S, c[0] + 2.6 * S, c[1] + 2.6 * S], outline=1, width=max(1, int(1.2 * S)))
            d.line([P(*at(12, 0)), P(*at(19, 0))], fill=1, width=max(1, int(1.4 * S)))
            d.line([P(*at(14.5, -3.5)), P(*at(14.5, 3.5))], fill=1, width=max(1, int(1.4 * S)))
            cv.add(im, RAMPS['gold_lt'], darken=darken, rim=False)
            if pose['orb'] > 0 or pose.get('charge'):
                im, d = cv.new(); disc(d, c, 1.3 * S); cv.add_overlay(im, GLOW[self.s.glow][1])
        elif kind == 'scalestaff':
            # tall staff of judgement: a gilded pole from the floor to above the head, a cross-beam with a
            # scale pan hanging from each end (the pans hang straight down whatever the staff's angle), a jewel
            # where beam and pole cross and a diamond finial
            g = GLOW[self.s.glow]
            hr = RAMPS[self.s.haft or 'gold']
            im, d = cv.new()
            d.line([P(*at(-22, 0)), P(*at(31, 0))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, hr, darken=darken)
            im, d = cv.new()
            for a in (-19, -8, 9, 20):
                d.line([P(*at(a, -1.6)), P(*at(a, 1.6))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS['gold_lt'], darken=darken, sep=not darken)
            im, d = cv.new()
            d.line([P(*at(27, -5.5)), P(*at(27, 5.5))], fill=1, width=max(2, int(1.6 * S)))
            poly(d, [at(30, -2), at(35, 0), at(30, 2), at(28.5, 0)])
            cv.add(im, RAMPS['gold_lt'], darken=darken, sep=not darken)
            for sg in (-1, 1):
                e = at(27, sg * 5.5)
                ex, ey = P(*e)
                if pose.get('dropw'):   # fallen: the pans lie on the floor beside the beam
                    im, d = cv.new()
                    d.polygon([(ex - 3, ey - 1), (ex + 3, ey - 1), (ex + 2, ey + 1), (ex - 2, ey + 1)], fill=1)
                    cv.add(im, RAMPS['gold_lt'], darken=darken)
                    continue
                im, d = cv.new()
                d.line([(ex, ey + 1), (ex - 2, ey + 5)], fill=1, width=1)
                d.line([(ex, ey + 1), (ex + 2, ey + 5)], fill=1, width=1)
                cv.add(im, None, flat=hr[2] if not darken else hr[1])
                im, d = cv.new()
                d.polygon([(ex - 3, ey + 5), (ex + 3, ey + 5), (ex + 2, ey + 7), (ex - 2, ey + 7)], fill=1)
                cv.add(im, RAMPS['gold_lt'], darken=darken)
            c = at(27, 0)
            im, d = cv.new(); disc(d, c, (1.2 + pose['orb'] * 0.5) * S); cv.add_overlay(im, g[1])
            if pose['orb'] >= 1.5 or pose.get('charge'):
                im, d = cv.new()
                for a_ in range(0, 360, 45):
                    d.point(P(*polar(c, a_, 4 * S)), fill=1)
                cv.add_overlay(im, g[2])
            im, d = cv.new(); d.point(P(*c), fill=1); cv.add_overlay(im, g[2])
        elif kind == 'bellstaff':
            # tall crook of doom: the head curls forward and a bronze bell hangs from it (straight down
            # whatever the staff's angle), its mouth glowing when it tolls
            g = GLOW[self.s.glow]
            hr = RAMPS[self.s.haft or 'bronze']
            im, d = cv.new()
            d.line([P(*at(-22, 0)), P(*at(29, 0)), P(*at(32, 3)), P(*at(31, 7)), P(*at(28, 8))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, hr, darken=darken)
            im, d = cv.new()
            for a in (-19, -6, 10, 22):
                d.line([P(*at(a, -1.6)), P(*at(a, 1.6))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS['gold'], darken=darken, sep=not darken)
            ex, ey = P(*at(28, 8))
            if pose.get('dropw'):
                ey -= 6
            im, d = cv.new()
            d.polygon([(ex - 1, ey + 1), (ex + 1, ey + 1), (ex + 3, ey + 4), (ex + 4, ey + 9), (ex - 4, ey + 9), (ex - 3, ey + 4)], fill=1)
            cv.add(im, RAMPS['bronze'], darken=darken, sep=not darken)
            im, d = cv.new(); d.line([(ex - 4, ey + 9), (ex + 4, ey + 9)], fill=1, width=1); cv.add(im, RAMPS['gold'], darken=darken, rim=False)
            im, d = cv.new(); disc(d, (ex, ey + 10.5), (1.0 + pose['orb'] * 0.5) * S); cv.add_overlay(im, g[1])
            if pose['orb'] >= 1.5 or pose.get('charge'):
                im, d = cv.new()
                for r_ in (7, 10):
                    d.line([P(*polar((ex, ey + 6), a_, r_ * S)) for a_ in range(25, 160, 15)], fill=1, width=1)
                cv.add_overlay(im, g[1])
        elif kind == 'infinitystaff':
            # tall pale staff crowned with a lemniscate: two linked rings, a mote running round them
            g = GLOW[self.s.glow]
            hr = RAMPS[self.s.haft or 'white_w']
            im, d = cv.new()
            d.line([P(*at(-22, 0)), P(*at(23, 0))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, hr, darken=darken)
            im, d = cv.new()
            for cc in (at(26, 0), at(31.5, 0)):
                d.ellipse([cc[0] - 3.2 * S, cc[1] - 3.2 * S, cc[0] + 3.2 * S, cc[1] + 3.2 * S], outline=1, width=max(1, int(1.5 * S)))
            cv.add(im, None, flat=g[1] if not darken else g[0])
            ph = pose.get('ph', 0)
            t = ph * 1.05
            m = at(28.75 + 5.5 * math.sin(t), 3 * math.sin(2 * t))
            im, d = cv.new(); disc(d, m, (0.9 + pose['orb'] * 0.5) * S); cv.add_overlay(im, g[2])
            im, d = cv.new(); d.point(P(*at(28.75, 0)), fill=1); cv.add_overlay(im, g[2])
        elif kind == 'censer':
            # thurible: a chain hanging straight down from the hand, a pierced gold censer, incense smoke
            sw = pose['cape'] * 0.6
            top = (hand[0], hand[1] + 1 * S)
            bot = (hand[0] + sw * S, hand[1] + 11 * S)
            im, d = cv.new()
            for i in range(1, 6):
                t = i / 6
                q = (top[0] + (bot[0] - top[0]) * t, top[1] + (bot[1] - top[1]) * t)
                d.point(P(*q), fill=1)
            cv.add(im, None, flat=RAMPS['gold_lt'][2] if not darken else RAMPS['gold'][1])
            c = (bot[0], bot[1] + 3.2 * S)
            im, d = cv.new()
            poly(d, [(c[0] - 3.4 * S, c[1] - 1.6 * S), (c[0], c[1] - 4.2 * S), (c[0] + 3.4 * S, c[1] - 1.6 * S),
                     (c[0] + 2.8 * S, c[1] + 2.6 * S), (c[0] - 2.8 * S, c[1] + 2.6 * S)])
            cv.add(im, RAMPS['gold'], darken=darken, sep=not darken)
            im, d = cv.new()
            d.point(P(c[0] - 0.8 * S, c[1]), fill=1); d.point(P(c[0] + 0.8 * S, c[1]), fill=1)
            for k_ in range(3):
                d.point(P(c[0] + (k_ - 1) * 1.5 * S, c[1] - (4 + k_ * 2) * S), fill=1)
            cv.add_overlay(im, GLOW[self.s.glow][1])
        elif kind == 'sceptre':
            # gilded dragon sceptre: haft, a dragon head with a red gem in its jaws
            im, d = cv.new()
            d.line([P(*at(-6, 0)), P(*at(12, 0))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS['gold'], darken=darken)
            im, d = cv.new()
            poly(d, [at(11, -2), at(13, -4), at(17, -4), at(20, -2), at(19, 0), at(17, 1), at(16, 3), at(12, 3)])
            poly(d, [at(12, -3), at(10, -7), at(14, -4)])
            cv.add(im, RAMPS['gold_lt'], darken=darken, sep=not darken)
            im, d = cv.new(); disc(d, at(15.5, -1), (1.2 + min(pose['orb'], 3) * 0.3) * S)
            cv.add_overlay(im, GLOW['red'][1] if not darken else GLOW['red'][0])
        elif kind == 'darkblade':
            blade(14, 1.4, 'steel_lt', guard=3.5, guard_ramp='gold')
            im, d = cv.new(); d.point(P(*at(2, 0)), fill=1)
            cv.add_overlay(im, GLOW['red'][1]) if not darken else cv.add(im, None, flat='#a11a2a')
        elif kind in ('crook', 'keystaff', 'crescent'):
            g = GLOW[self.s.glow]
            im, d = cv.new()
            d.line([P(*at(-13, 0)), P(*at(16, 0))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS['gold' if kind != 'crook' else 'gold'], darken=darken)
            im, d = cv.new()
            for t in (-13, 4):
                disc(d, at(t, 0), 1.1 * S)
            cv.add(im, RAMPS['gold_lt'], darken=darken, rim=False)
            if kind == 'crook':
                # shepherd's hook bending forward, a lantern swinging from its tip
                hook = [at(15, 0), at(18, 0.5), at(20, 2.5), at(20, 5), at(18.5, 6.5)]
                im, d = cv.new()
                for a, b in zip(hook, hook[1:]):
                    d.line([P(*a), P(*b)], fill=1, width=max(2, int(2 * S)))
                cv.add(im, RAMPS['gold_lt'], darken=darken)
                tip = hook[-1]
                swing = pose['cape'] * 0.4
                lc = (tip[0] - swing * S, tip[1] + 5 * S)
                im, d = cv.new()
                d.line([P(*tip), P(lc[0], lc[1] - 3 * S)], fill=1, width=1)
                poly(d, [(lc[0] - 2 * S, lc[1] - 3 * S), (lc[0] + 2 * S, lc[1] - 3 * S), (lc[0] + 2.5 * S, lc[1] + 2 * S),
                         (lc[0] - 2.5 * S, lc[1] + 2 * S)])
                cv.add(im, RAMPS['gold'], darken=darken)
                im, d = cv.new()
                d.rectangle([P(lc[0] - 1 * S, lc[1] - 2 * S), P(lc[0] + 1 * S, lc[1] + 1 * S)], fill=1)
                cv.add_overlay(im, g[1] if pose['orb'] < 1.5 else g[2])
                c = lc
            elif kind == 'keystaff':
                # key-bow ring with a bar through it
                c = at(19, 0)
                im, d = cv.new()
                d.ellipse([c[0] - 3 * S, c[1] - 3 * S, c[0] + 3 * S, c[1] + 3 * S], outline=1, width=max(2, int(1.6 * S)))
                d.line([P(*at(15.5, -2.5)), P(*at(15.5, 2.5))], fill=1, width=max(1, int(S)))
                cv.add(im, RAMPS['gold_lt'], darken=darken)
                im, d = cv.new(); disc(d, c, (0.8 + pose['orb'] * 0.5) * S); cv.add_overlay(im, g[1])
            else:
                # crescent moon head, horns pointing forward
                c = at(19.5, 0)
                im, d = cv.new()
                disc(d, c, 4.8 * S)
                cut = at(21.5, 2.6)
                d.ellipse([cut[0] - 4.2 * S, cut[1] - 4.2 * S, cut[0] + 4.2 * S, cut[1] + 4.2 * S], fill=0)
                cv.add(im, RAMPS['gold_lt'], darken=darken, sep=not darken)
                c = at(22, 2.5)
                im, d = cv.new()
                x, y = P(*c)
                r = 1 + int(pose['orb'] >= 1.5)
                d.line([(x - r, y), (x + r, y)], fill=1); d.line([(x, y - r), (x, y + r)], fill=1)
                cv.add_overlay(im, g[1])
                im, d = cv.new(); d.point((x, y), fill=1); cv.add_overlay(im, g[2])
            if pose['orb'] >= 1.5:   # sparks
                im, d = cv.new()
                for a in range(0, 360, 72):
                    q = polar(c, a + pose['orb'] * 20, 6 * S)
                    d.point(P(*q), fill=1)
                cv.add_overlay(im, g[2])
        elif kind == 'rifle':
            # long rune rifle: wooden stock, steel barrel with glowing rune bands
            im, d = cv.new()
            poly(d, [at(-8, -1), at(2, -1.4), at(2, 1.4), at(-6, 3.2), at(-9, 2.6)])
            cv.add(im, RAMPS['wood'], darken=darken)
            im, d = cv.new()
            d.line([P(*at(1, -0.4)), P(*at(17, -0.4))], fill=1, width=max(3, int(2.6 * S)))
            cv.add(im, RAMPS['steel'], darken=darken)
            im, d = cv.new()
            for t in (5, 9, 13):
                d.line([P(*at(t, -1.4)), P(*at(t, 0.8))], fill=1, width=1)
            if pose.get('charge') or pose['draw'] > 0 or pose['orb'] > 0:
                cv.add_overlay(im, GLOW[self.s.glow][1])
            else:
                cv.add(im, None, flat=RAMPS[self.s.trim][2])
            im, d = cv.new(); disc(d, at(17.5, -0.4), 1.0 * S); cv.add(im, RAMPS[self.s.trim], darken=darken, rim=False)
        elif kind == 'cannon':
            # shoulder hand-cannon: thick bronze tube, flared muzzle, iron bands
            im, d = cv.new()
            poly(d, [at(-7, -3.2), at(10, -3.6), at(10, 3.6), at(-7, 3.2)])
            cv.add(im, RAMPS[self.s.haft or 'bronze'], darken=darken, sep=not darken)
            im, d = cv.new()
            poly(d, [at(10, -4.8), at(13, -5), at(13, 5), at(10, 4.8)])
            cv.add(im, RAMPS[self.s.trim], darken=darken)
            im, d = cv.new()
            for t in (-4, 3):
                d.line([P(*at(t, -3.4)), P(*at(t, 3.4))], fill=1, width=max(1, int(1.3 * S)))
            d.line([P(*at(5, -1.5)), P(*at(5, 1.5))], fill=1, width=1)
            d.line([P(*at(4, 0)), P(*at(6, 0))], fill=1, width=1)
            cv.add(im, RAMPS['iron_dark'], darken=darken, rim=False)
            if pose.get('charge') or pose['draw'] > 0 or pose['arrow']:
                im, d = cv.new(); disc(d, at(13.5, 0), 2.6 * S); cv.add_overlay(im, GLOW[self.s.glow][1])
        elif kind == 'ballista':
            # heavy siege crossbow: long stock, iron-capped prod, winch and a big bolt
            im, d = cv.new()
            d.line([P(*at(-9, 0)), P(*at(9, 0))], fill=1, width=max(3, int(3 * S)))
            cv.add(im, RAMPS['wood'], darken=darken)
            pts = []
            for i in range(-5, 6):
                t = i / 5
                pts.append(at(9 - t * t * 4, t * 10))
            im, d = cv.new()
            for a, b in zip(pts, pts[1:]):
                d.line([P(*a), P(*b)], fill=1, width=max(2, int(2.4 * S)))
            cv.add(im, RAMPS['wood'], darken=darken)
            im, d = cv.new()
            for q in (pts[0], pts[-1], at(9, 0)):
                disc(d, q, 1.3 * S)
            disc(d, at(-6, 0), 2 * S)
            cv.add(im, RAMPS['iron_dark'], darken=darken, rim=False)
            im, d = cv.new()
            nock = at(0 if pose['arrow'] or pose['draw'] > 0 else 4, 0)
            d.line([P(*pts[0]), P(*nock), P(*pts[-1])], fill=1, width=1)
            cv.add_overlay(im, '#d9d2bf')
            if pose['arrow']:
                im, d = cv.new()
                d.line([P(*nock), P(*at(13, 0))], fill=1, width=max(1, int(1.5 * S)))
                cv.add(im, RAMPS['wood'], rim=False)
                im, d = cv.new()
                poly(d, [at(12, -2), at(16, 0), at(12, 2)])
                cv.add(im, RAMPS['steel_lt'])
            if pose.get('charge') or pose['orb'] > 0:
                im, d = cv.new(); disc(d, at(9, 0), 1.6 * S); cv.add_overlay(im, GLOW[self.s.glow][1])
        elif kind == 'javelin':
            # light throwing spear: thin shaft, leaf head, binding near the grip
            im, d = cv.new()
            d.line([P(*at(-9, 0)), P(*at(18, 0))], fill=1, width=max(1, int(1.6 * S)))
            cv.add(im, RAMPS[self.s.haft or 'wood'], darken=darken)
            im, d = cv.new()
            poly(d, [at(17, -1.4), at(20, -2), at(24, 0), at(20, 2), at(17, 1.4)])
            cv.add(im, RAMPS[self.s.blade or 'steel_lt'], darken=darken, sep=not darken)
            im, d = cv.new()
            d.line([P(*at(1, -1.2)), P(*at(1, 1.2))], fill=1, width=1)
            d.line([P(*at(3, -1.2)), P(*at(3, 1.2))], fill=1, width=1)
            cv.add(im, RAMPS[self.s.trim], darken=darken, rim=False)
            if pose.get('charge') or pose['orb'] > 1:
                im, d = cv.new(); disc(d, at(21, 0), 1.3 * S); cv.add_overlay(im, GLOW[self.s.glow][1])
        elif kind == 'chainsickle':
            # short grip, a sagging chain and a hooked sickle blade
            im, d = cv.new()
            d.line([P(*at(-3, 0)), P(*at(6, 0))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS[self.s.haft or 'wood'], darken=darken)
            sag = 3 + pose['cape'] * 0.5
            tip = at(16, sag)
            im, d = cv.new()
            for i in range(1, 7):
                t = i / 7
                q = at(6.5 + t * 9.5, sag * t * t)
                d.ellipse([q[0] - 0.8 * S, q[1] - 0.8 * S, q[0] + 0.8 * S, q[1] + 0.8 * S], outline=1)
            if darken:
                cv.add(im, None, flat=RAMPS['steel'][2])
            elif pose.get('charge'):
                cv.add_overlay(im, GLOW[self.s.glow][1])
            else:
                cv.add(im, None, flat=RAMPS['steel_lt'][2])
            im, d = cv.new()
            # crescent hook curling back over the chain
            poly(d, [polar(tip, ang - 90, 1.0 * S), polar(tip, ang + 10, 4.5 * S), polar(tip, ang + 60, 6.5 * S),
                     polar(tip, ang + 100, 5.5 * S), polar(tip, ang + 55, 4 * S), polar(tip, ang + 15, 2 * S)])
            cv.add(im, RAMPS[self.s.blade or 'steel_lt'], darken=darken, sep=not darken)
            if pose.get('charge'):
                im, d = cv.new(); disc(d, tip, 1.2 * S); cv.add_overlay(im, GLOW[self.s.glow][1])
        elif kind == 'crossbow':
            # stock along the aim, steel prod across the front, bolt in the groove
            im, d = cv.new()
            d.line([P(*at(-7, 0)), P(*at(7, 0))], fill=1, width=max(2, int(2.4 * S)))
            d.line([P(*at(-7, 0)), P(*at(-8, 2))], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS['wood'], darken=darken)
            pts = []
            for i in range(-5, 6):
                t = i / 5
                pts.append(at(7 - t * t * 3, t * 7))
            im, d = cv.new()
            for a, b in zip(pts, pts[1:]):
                d.line([P(*a), P(*b)], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS['steel_w'], darken=darken)
            im, d = cv.new()
            nock = at(1 if pose['arrow'] or pose['draw'] > 0 else 3, 0)
            d.line([P(*pts[0]), P(*nock), P(*pts[-1])], fill=1, width=1)
            cv.add_overlay(im, '#d9d2bf')
            im, d = cv.new(); disc(d, at(7, 0), 1.2 * S); cv.add(im, RAMPS['gold'], darken=darken, rim=False)
            if pose['arrow']:
                im, d = cv.new()
                d.line([P(*nock), P(*at(10, 0))], fill=1, width=1)
                cv.add(im, RAMPS['wood'], rim=False)
                im, d = cv.new()
                poly(d, [at(9.5, -1.5), at(12.5, 0), at(9.5, 1.5)])
                cv.add(im, RAMPS['steel_lt'])
        elif kind in ('bow', 'longbow'):
            half, bend = (17, 5) if kind == 'longbow' else (13, 4)
            pts = []
            for i in range(-6, 7):
                t = i / 6
                pts.append(at(-t * t * bend, t * half))
            im, d = cv.new()
            for a, b in zip(pts, pts[1:]):
                d.line([P(*a), P(*b)], fill=1, width=max(2, int(2 * S)))
            cv.add(im, RAMPS[self.s.haft or 'wood'], darken=darken)
            if self.s.haft and self.s.haft != 'wood':
                # ornate limbs: a grip wrap and glowing tips
                im, d = cv.new()
                d.line([P(*at(-0.5, -2)), P(*at(-0.5, 2))], fill=1, width=max(2, int(2.4 * S)))
                cv.add(im, RAMPS[self.s.trim], darken=darken, rim=False)
                im, d = cv.new()
                for q in (pts[0], pts[-1]):
                    disc(d, q, 1.1 * S)
                cv.add_overlay(im, GLOW[self.s.glow][1])
            tip1, tip2 = pts[0], pts[-1]
            nock = at(-4 - pose['draw'], 0)
            if pose['draw'] > 0.5 and string_to is not None:
                nock = string_to
            im, d = cv.new()
            d.line([P(*tip1), P(*nock), P(*tip2)], fill=1, width=1)
            cv.add_overlay(im, '#d9d2bf')
            if pose['arrow']:
                im, d = cv.new()
                d.line([P(*nock), P(*at(6, 0))], fill=1, width=1)
                cv.add(im, RAMPS['wood'], rim=False)
                im, d = cv.new()
                poly(d, [at(5, -2), at(9.5, 0), at(5, 2)])
                cv.add(im, RAMPS['steel_lt'])

    def _shield(self, cv: Canvas, kind, hand, ang, pose=None):
        S, s = self.S, self.s
        c = (hand[0] + 2 * S, hand[1] - 1 * S)
        sc = lambda pts: rot([(x * S, y * S) for x, y in pts], c, ang)
        if kind == 'tablet':
            # carved stone slab with a rounded top; its runes glow gold while casting
            slab = [(-6, -9), (-4.5, -12), (-1, -13.5), (2, -13.5), (5, -12), (6.5, -9), (7, 12), (-6.5, 12)]
            im, d = cv.new(); poly(d, sc(slab)); cv.add(im, RAMPS['stone'], sep=True)
            im, d = cv.new()
            # chipped bevel and a crack
            d.line([P(*p) for p in sc([(-4, -9), (4.5, -9.5)])], fill=1, width=1)
            d.line([P(*p) for p in sc([(-5, 4), (-2, 6), (-3, 9)])], fill=1, width=1)
            cv.add(im, None, flat=RAMPS['stone'][1])
            im, d = cv.new()
            glyph = [[(-2, -7), (2, -7), (2, -4), (-1, -4), (-1, -1), (3, -1)],
                     [(-3, 2), (-1, 5)], [(-1, 2), (-3, 5)], [(1, 2), (1, 5)], [(3, 2), (3, 5), (4, 4)],
                     [(-3, 8), (-1, 8)], [(1, 8), (3, 9)]]
            for g in glyph:
                d.line([P(*p) for p in sc(g)], fill=1, width=1)
            lit = pose is not None and (pose['orb'] >= 0.8 or pose.get('charge'))
            if lit:
                cv.add_overlay(im, GLOW['gold'][1] if pose['orb'] < 2.5 else GLOW['gold'][2])
            else:
                cv.add(im, None, flat=RAMPS['gold'][3])
            return
        if kind in ('castle', 'door', 'mirror'):
            self._big_shield(cv, kind, sc, pose)
            return
        if kind == 'kite':
            outer = [(-6, -11), (6, -11), (7, -4), (0, 12), (-7, -4)]
            inner = [(-4.5, -9.5), (4.5, -9.5), (5.5, -4), (0, 9.5), (-5.5, -4)]
        elif kind == 'tower':
            outer = [(-6, -12), (0, -14), (6, -12), (7, 10), (0, 13), (-7, 10)]
            inner = [(-4.5, -10.5), (0, -12), (4.5, -10.5), (5.5, 9), (0, 11), (-5.5, 9)]
        else:  # round
            outer = [polar((0, 0), a, 8) for a in range(0, 360, 15)]
            inner = [polar((0, 0), a, 6.5) for a in range(0, 360, 15)]
        im, d = cv.new(); poly(d, sc(outer))
        cv.add(im, RAMPS[s.shield_rim or ('steel' if kind == 'round' else s.trim)], sep=True)
        im, d = cv.new(); poly(d, sc(inner))
        face = s.shield_face or ('wood' if kind == 'round' else (s.cloth or s.armor))
        cv.add(im, RAMPS[face])
        im, d = cv.new()
        if kind == 'round' and s.emblem == 'fleur':
            # gold fleur-de-lis: centre petal, two curled side petals and a band
            poly(d, sc([(0, -5.5), (1.3, -2.5), (0.8, 1), (-0.8, 1), (-1.3, -2.5)]))
            poly(d, sc([(-1, -0.5), (-4, -3), (-4.8, -0.5), (-3, 2), (-1, 1.5)]))
            poly(d, sc([(1, -0.5), (4, -3), (4.8, -0.5), (3, 2), (1, 1.5)]))
            d.line([P(*p) for p in sc([(-2.5, 2.2), (2.5, 2.2)])], fill=1, width=max(1, int(1.4 * S)))
            poly(d, sc([(-0.8, 2.5), (0.8, 2.5), (0, 5)]))
            cv.add(im, RAMPS[s.trim], rim=False)
        elif kind == 'round':
            disc(d, sc([(0, 0)])[0], 2.2 * S)
            cv.add(im, RAMPS['steel_lt'])
        elif kind == 'tower' and s.emblem == 'sun':
            # gold sun: boss and eight rays
            o = sc([(0, -1)])[0]
            disc(d, o, 2.3 * S)
            for a in range(0, 360, 45):
                L = 6 if a % 90 == 0 else 4.5
                q = rot([(0, 0), (L * S * math.cos(math.radians(a)), L * S * math.sin(math.radians(a)))], o, ang)
                d.line([P(*q[0]), P(*q[1])], fill=1, width=1)
            cv.add(im, RAMPS[s.trim], rim=True)
            im, d = cv.new()
            for p in sc([(-4.5, -10), (4.5, -10), (-5, 8.5), (5, 8.5)]):
                d.point(P(*p), fill=1)
            cv.add(im, None, flat=RAMPS[s.trim][3])
        elif s.emblem == 'crack':
            # glowing gold cracks splitting the face
            for seg in (((-1, -9), (1, -4), (-1, 0), (2, 4), (0, 9)), ((1, -4), (4, -2)), ((-1, 0), (-4, 2), (-4, 5))):
                d.line([P(*q) for q in sc(list(seg))], fill=1, width=1)
            cv.add(im, None, flat=GLOW[s.glow][0])
        elif s.emblem == 'lock':
            # gold padlock: shackle arc over a square body with a keyhole
            for p0, p1 in (((-2.2, -2), (-2.2, -5)), ((2.2, -2), (2.2, -5)), ((-2.2, -5), (0, -7)), ((0, -7), (2.2, -5))):
                d.line([P(*q) for q in sc([p0, p1])], fill=1, width=max(1, int(1.3 * S)))
            poly(d, sc([(-3.5, -2), (3.5, -2), (3.5, 4), (-3.5, 4)]))
            cv.add(im, RAMPS[s.trim], rim=False)
            im, d = cv.new()
            d.point(P(*sc([(0, 0.5)])[0]), fill=1); d.point(P(*sc([(0, 1.8)])[0]), fill=1)
            cv.add(im, None, flat=DARK)
        else:
            a, b = sc([(0, -8), (0, 7)])
            e, f = sc([(-4, -3), (4, -3)])
            d.line([P(*a), P(*b)], fill=1, width=max(1, int(2 * S)))
            d.line([P(*e), P(*f)], fill=1, width=max(1, int(2 * S)))
            cv.add(im, RAMPS[s.trim], rim=False)

    def _big_shield(self, cv: Canvas, kind, sc, pose):
        """Guardian shields that cover most of the body: castle wall, plank door, octagonal mirror."""
        s, S = self.s, self.S
        line = lambda pts, w=1: d.line([P(*p) for p in sc(pts)], fill=1, width=w)
        if kind == 'castle':
            # crenellated wall slab: battlements on top, a gate arch and rivets
            outer = [(-8, -12), (-8, -16), (-5, -16), (-5, -13.5), (-1.5, -13.5), (-1.5, -16), (1.5, -16),
                     (1.5, -13.5), (5, -13.5), (5, -16), (8, -16), (8, -12), (8.5, 13), (-8.5, 13)]
            inner = [(-6.5, -11.5), (6.5, -11.5), (7, 11.5), (-7, 11.5)]
            im, d = cv.new(); poly(d, sc(outer)); cv.add(im, RAMPS[s.shield_rim or 'iron_dark'], sep=True)
            im, d = cv.new(); poly(d, sc(inner)); cv.add(im, RAMPS[s.shield_face or 'rust_dk'])
            im, d = cv.new()
            line([(-6.5, -4), (6.5, -4)]); line([(-7, 4), (7, 4)])
            line([(0, -11.5), (0, -4)]); line([(-3.5, -4), (-3.5, 4)]); line([(3.5, -4), (3.5, 4)])
            line([(-4, 9), (-1, 6), (3, 7.5)])   # crack
            cv.add(im, None, flat=RAMPS[s.shield_face or 'rust_dk'][0])
            im, d = cv.new()
            for p in sc([(-6.5, -14.5), (0, -14.5), (6.5, -14.5), (-7, 11.5), (7, 11.5), (-7, -11.5), (7, -11.5), (0, 11.5)]):
                disc(d, p, 0.9 * S)
            cv.add(im, RAMPS[s.trim], rim=False)
            return
        if kind == 'door':
            # tall arched plank door bound with iron straps
            arch = [polar((0, -9), a, 7) for a in range(180, 361, 20)]
            outer = [(-7.5, 14), (-7.5, -9)] + arch[1:-1] + [(7.5, -9), (7.5, 14)]
            inner = [(-6, 12.5), (-6, -9)] + [polar((0, -9), a, 5.6) for a in range(200, 341, 20)] + [(6, -9), (6, 12.5)]
            im, d = cv.new(); poly(d, sc(outer)); cv.add(im, RAMPS[s.shield_rim or 'iron_dark'], sep=True)
            im, d = cv.new(); poly(d, sc(inner)); cv.add(im, RAMPS[s.shield_face or 'wood'])
            im, d = cv.new()
            for x in (-3, 0, 3):
                line([(x, -13 if x == 0 else -12), (x, 12.5)])
            cv.add(im, None, flat=RAMPS[s.shield_face or 'wood'][0])
            im, d = cv.new()
            for y in (-6, 2.5, 10):
                line([(-6.5, y), (6.5, y)], max(1, int(1.6 * S)))
            line([(-2.5, -11), (0, -13), (2.5, -11)])   # gothic tracery at the top
            cv.add(im, RAMPS[s.shield_rim or 'iron_dark'], rim=False)
            im, d = cv.new()
            for y in (-6, 2.5, 10):
                for x in (-5, 5):
                    d.point(P(*sc([(x, y)])[0]), fill=1)
            cv.add(im, None, flat=RAMPS[s.trim][2])
            return
        # mirror: octagonal steel frame round a bright glass face with glare streaks
        R0, R1 = 9.5, 7.8
        outer = [polar((0, 0), a, R0) for a in range(22, 382, 45)]
        inner = [polar((0, 0), a, R1) for a in range(22, 382, 45)]
        im, d = cv.new(); poly(d, sc(outer)); cv.add(im, RAMPS[s.shield_rim or 'steel_w'], sep=True)
        im, d = cv.new(); poly(d, sc(inner)); cv.add(im, RAMPS[s.shield_face or 'ice'])
        im, d = cv.new()
        line([(-4.5, 1), (1, -4.5)], max(1, int(1.5 * S))); line([(-2, 4.5), (4.5, -2)]); line([(-5.5, -1.5), (-1.5, -5.5)])
        lit = pose is not None and (pose['orb'] >= 0.8 or pose.get('charge'))
        if lit:
            cv.add_overlay(im, GLOW[s.glow][2])
        else:
            cv.add(im, None, flat=RAMPS['white'][3] if 'white' in RAMPS else '#ffffff')
        im, d = cv.new()
        for p in sc([polar((0, 0), a, (R0 + R1) / 2) for a in range(22, 382, 45)]):
            d.point(P(*p), fill=1)
        cv.add(im, None, flat=RAMPS[s.trim][3])

    def _helm(self, cv: Canvas, c, ang):
        s, S = self.s, self.S
        sc = lambda pts: rot([(x * S, y * S) for x, y in pts], c, ang)
        ra = RAMPS[s.helm_ramp or s.armor]
        eyes = None
        if s.halo and s.halo_shape == 'sun':
            # rayed sun disc standing behind the head (solar knight)
            g = GLOW[s.halo]
            im, d = cv.new()
            # halo_back: a wide thin ring round the whole head with four long ticks (the card's halo)
            hx, hy, hr = (-0.5, -0.5, 10.5) if s.halo_back else (-4, -2, 7)
            for i in range(12):
                if s.halo_back and i % 3:
                    continue
                a = i * math.pi / 6
                r0 = hr + 1.5 if s.halo_back else 6
                r1 = hr + 4.5 if s.halo_back else (12 if i % 2 else 9.5)
                q0 = (hx + r0 * math.cos(a), hy + r0 * math.sin(a))
                q1 = (hx + r1 * math.cos(a), hy + r1 * math.sin(a))
                d.line([P(*q) for q in sc([q0, q1])], fill=1, width=1)
            (cv.add_underlay if s.halo_back else cv.add_overlay)(im, g[0])
            im, d = cv.new()
            ring = [(hx + hr * math.cos(a), hy + hr * math.sin(a)) for a in [i * math.pi / 12 for i in range(25)]]
            for a_, b_ in zip(ring, ring[1:]):
                d.line([P(*q) for q in sc([a_, b_])], fill=1, width=1)
            (cv.add_underlay if s.halo_back else cv.add_overlay)(im, g[1])
        elif s.halo and s.halo_shape == 'moon':
            # pale crescent moon hanging behind the head (lunar knight)
            g = GLOW[s.halo]
            im, d = cv.new()
            outer = [(-5 + 9 * math.cos(a), -3 + 9 * math.sin(a)) for a in [math.pi * (0.55 + i * 0.05) for i in range(19)]]
            inner = [(-3.5 + 7 * math.cos(a), -5 + 7 * math.sin(a)) for a in [math.pi * (1.45 - i * 0.05) for i in range(19)]]
            d.polygon([P(*q) for q in sc(outer + inner)], fill=1)
            cv.add(im, None, flat=g[1])
            im, d = cv.new()
            for a_, b_ in zip(outer, outer[1:]):
                d.line([P(*q) for q in sc([a_, b_])], fill=1, width=1)
            cv.add_overlay(im, g[2])
        elif s.halo:
            # tilted thorned ring standing behind the head
            g = GLOW[s.halo]
            im, d = cv.new()
            ring = [(-5 + 11 * math.cos(a) * 0.5, -3 + 11 * math.sin(a)) for a in [i * math.pi / 10 for i in range(21)]]
            for a_, b_ in zip(ring, ring[1:]):
                d.line([P(*q) for q in sc([a_, b_])], fill=1, width=max(1, int(1.4 * S)))
            for i in range(0, 20, 3):
                a = i * math.pi / 10
                q0 = (-5 + 11 * math.cos(a) * 0.5, -3 + 11 * math.sin(a))
                q1 = (-3 + 12.5 * math.cos(a) * 0.5, -1 + 12.5 * math.sin(a))
                d.line([P(*q) for q in sc([q0, q1])], fill=1, width=1)
            cv.add(im, None, flat=g[0])
            im, d = cv.new()
            for a_, b_ in zip(ring[::2], ring[1::2]):
                d.point(P(*sc([a_])[0]), fill=1)
            cv.add_overlay(im, g[1])
        if s.plume and s.helm in ('great', 'horned', 'winged', 'thorn', 'kettle', 'bucket', 'armet', 'crest', 'block'):
            im, d = cv.new()
            poly(d, sc(PLUMES[s.plume_shape]))
            cv.add(im, RAMPS[s.plume])
            if s.plume_shape == 'up':   # feather barbs
                im, d = cv.new()
                for a, b in (((-3, -9), (-6, -12)), ((-5, -7), (-9, -10))):
                    d.line([P(*p) for p in sc([a, b])], fill=1, width=1)
                cv.add(im, None, flat=RAMPS[s.plume][1])
        if s.helm in ('great', 'horned', 'winged', 'thorn'):
            if s.helm == 'winged':
                im, d = cv.new()
                poly(d, sc([(-2, -4), (-6, -12), (-13, -14), (-10, -10), (-14, -9), (-10, -6), (-13, -4), (-7, -1)]))
                cv.add(im, RAMPS['white'])
            im, d = cv.new()
            poly(d, sc([(-6, -6), (3, -7), (6, -5), (7, 2), (6, 7), (-5, 7), (-7, 2)]))
            cv.add(im, ra, sep=True)
            im, d = cv.new()
            d.line([P(*p) for p in sc([(-6, 0.5), (-1, 0.5)])], fill=1, width=max(1, int(S)))
            cv.add(im, RAMPS[s.trim], rim=False)
            im, d = cv.new()
            d.line([P(*p) for p in sc([(1, -1), (6.5, -1)])], fill=1, width=max(1, int(1.4 * S)))
            for x in (3, 5):
                d.point(P(*sc([(x, 3)])[0]), fill=1)
            cv.add(im, None, flat=DARK)
            eyes = [(4, -1), (6, -1)]
            if s.helm == 'horned':
                im, d = cv.new()
                poly(d, sc([(0, -6), (4, -6), (8, -11), (8, -17), (6, -12)]))
                poly(d, sc([(-5, -5), (-2, -6), (-6, -11), (-8, -15), (-8, -9)]))
                cv.add(im, RAMPS[s.helm_horns or 'bone'])
            if s.helm == 'thorn':
                im, d = cv.new()
                for (a, b, t) in [((-5, -6), (-2, -7), (-5, -13)), ((-1, -7), (2, -7), (1, -14)),
                                  ((3, -6), (6, -5), (8, -11)), ((-7, -2), (-7, 3), (-12, -1))]:
                    poly(d, sc([a, t, b]))
                cv.add(im, RAMPS['thorn'])
        elif s.helm == 'kabuto':
            # samurai helm: lacquered bowl, flared neck guard (shikoro), side flaps, a crest and a face mask
            fr = RAMPS[s.mask] if s.mask else RAMPS[s.face or 'skin']
            im, d = cv.new()
            poly(d, sc([(-6, -4), (0, -5), (5, -3), (6, 2), (5, 7), (-5, 7), (-7, 2)]))
            cv.add(im, RAMPS[s.cloth or 'cloth_dk'], darken=1)
            im, d = cv.new()
            poly(d, sc([(1, -2), (6, -2), (7, 2), (5, 6), (1, 6)]))
            cv.add(im, fr, sep=True)
            # shikoro: stepped lames flaring back and down
            im, d = cv.new()
            poly(d, sc([(-4, -5), (-9, -1), (-12, 3), (-10, 5), (-6, 3), (-3, 1)]))
            cv.add(im, ra, sep=True)
            im, d = cv.new()
            for a, b in (((-6, -2), (-10, 1.5)), ((-5, 0), (-9, 3.5))):
                d.line([P(*q) for q in sc([a, b])], fill=1, width=1)
            cv.add(im, RAMPS[s.trim], rim=False)
            # bowl + brim + fukigaeshi
            im, d = cv.new()
            poly(d, sc([(-6, -3), (-5, -8), (-1, -10.5), (3, -9.5), (6, -6), (6.5, -3)]))
            d.line([P(*q) for q in sc([(-7, -2.5), (8, -2.5)])], fill=1, width=max(2, int(2 * S)))
            poly(d, sc([(2, -3), (5, -3), (4.5, 1), (2.5, 0)]))
            cv.add(im, ra, sep=True)
            im, d = cv.new()
            d.line([P(*q) for q in sc([(-1, -10.5), (-1, -3)])], fill=1, width=1)
            cv.add(im, RAMPS[s.trim], rim=False)
            if s.maedate:
                im, d = cv.new()
                if s.maedate == 'crescent':
                    arc = [(3 + 6 * math.cos(math.radians(a)), -12 + 5 * math.sin(math.radians(a))) for a in range(110, 290, 20)]
                    for a_, b_ in zip(arc, arc[1:]):
                        d.line([P(*q) for q in sc([a_, b_])], fill=1, width=max(1, int(1.6 * S)))
                    d.line([P(*q) for q in sc([(3, -9), (3, -12)])], fill=1, width=1)
                elif s.maedate == 'antler':
                    for k in (-1, 1):
                        pts = [(1 + k, -9), (0 + k * 4, -14), (-1 + k * 6, -18)]
                        d.line([P(*q) for q in sc(pts)], fill=1, width=max(1, int(1.4 * S)))
                        d.line([P(*q) for q in sc([(k * 4, -14), (3 + k * 3, -16)])], fill=1, width=1)
                elif s.maedate == 'horns':
                    poly(d, sc([(-2, -9), (-5, -14), (-4, -17), (-1, -12), (1, -9)]))
                    poly(d, sc([(3, -9), (5, -14), (8, -16), (6, -12), (5, -8)]))
                cv.add(im, RAMPS['gold_lt' if s.maedate != 'horns' else (s.horns or 'bone')], sep=True)
            im, d = cv.new()
            if s.mask:
                # menpo: snarling mouth and moustache
                d.line([P(*q) for q in sc([(3, 3.5), (7, 3.5)])], fill=1, width=1)
                d.line([P(*q) for q in sc([(3, 1.5), (5, 2.5), (7, 1.5)])], fill=1, width=1)
            d.point([P(*q) for q in sc([(4, 0), (5.5, 0)])], fill=1)
            cv.add(im, None, flat=DARK)
            eyes = [(4, 0), (5.5, 0)] if s.mask else None
        elif s.helm == 'kasa':
            # wanderer's conical straw hat over a shadowed face
            im, d = cv.new()
            poly(d, sc([(-6, -4), (0, -5), (5, -3), (6, 2), (5, 7), (-5, 7), (-7, 2)]))
            cv.add(im, RAMPS[s.hood or s.cloth or 'cloth_dk'], sep=True)
            im, d = cv.new()
            poly(d, sc([(1, -2), (6, -2), (7, 2), (5, 6), (1, 6)]))
            cv.add(im, RAMPS[s.face or 'skin'], darken=1)
            im, d = cv.new()
            poly(d, sc([(-12, -1), (-1, -10), (1, -10), (12, -1), (0, -2.5)]))
            cv.add(im, RAMPS['ochre'], sep=True)
            im, d = cv.new()
            for x in (-6, 0, 6):
                d.line([P(*q) for q in sc([(0, -9.5), (x, -2)])], fill=1, width=1)
            cv.add(im, RAMPS['ochre'], darken=1, rim=False)
            im, d = cv.new()
            d.point([P(*q) for q in sc([(4, 1), (5.5, 1)])], fill=1)
            cv.add(im, None, flat=DARK)
            eyes = None
        elif s.helm == 'kettle':
            # open kettle hat over a mail coif: the face shows
            im, d = cv.new()
            poly(d, sc([(-6, -4), (0, -5), (5, -3), (6, 2), (5, 7), (-5, 7), (-7, 2)]))
            cv.add(im, ra, sep=True)
            im, d = cv.new()
            poly(d, sc([(1, -2), (6, -2), (7, 2), (5, 6), (1, 6)]))
            cv.add(im, RAMPS[s.face or 'skin'])
            im, d = cv.new()
            poly(d, sc([(-5, -3), (-4, -8), (0, -10), (4, -8), (5, -3)]))
            d.line([P(*p) for p in sc([(-8, -2.5), (8, -2.5)])], fill=1, width=max(2, int(2 * S)))
            cv.add(im, ra, sep=True)
            im, d = cv.new()
            d.line([P(*p) for p in sc([(0, -10), (0, -4)])], fill=1, width=1)
            cv.add(im, RAMPS[s.trim], rim=False)
            im, d = cv.new()
            d.point([P(*p) for p in sc([(4, 0), (5, 0)])], fill=1)
            cv.add(im, None, flat=DARK)
            eyes = None
        elif s.helm == 'bucket':
            # flat-topped great helm with an eye slit and a gilded brow
            im, d = cv.new()
            poly(d, sc([(-6, -7), (6, -7), (7, -5), (7, 7), (-6, 7), (-7, -5)]))
            cv.add(im, ra, sep=True)
            im, d = cv.new()
            d.line([P(*p) for p in sc([(-6, -6), (6, -6)])], fill=1, width=1)
            d.line([P(*p) for p in sc([(6, -5), (6, 6)])], fill=1, width=1)
            cv.add(im, RAMPS[s.trim], rim=False)
            im, d = cv.new()
            d.line([P(*p) for p in sc([(0, -2), (7, -2)])], fill=1, width=max(1, int(1.4 * S)))
            for x, y in ((3, 2), (5, 2), (3, 4), (5, 4)):
                d.point(P(*sc([(x, y)])[0]), fill=1)
            cv.add(im, None, flat=DARK)
            eyes = [(4, -2), (6, -2)]
        elif s.helm in ('armet', 'crest'):
            # rounded skull with a pointed visor; 'crest' adds fins / horns from CRESTS
            if s.helm == 'crest' and s.crest:
                im, d = cv.new()
                for a, b, t in CRESTS[s.crest]:
                    poly(d, sc([a, t, b]))
                cv.add(im, RAMPS[s.crest_ramp or s.armor], sep=False)
            if s.tslit:   # low gilded comb along the crown
                im, d = cv.new()
                poly(d, sc([(-6, -6), (-4, -10), (-1, -12), (3, -11), (5, -8), (4, -6)]))
                cv.add(im, RAMPS[s.trim])
            im, d = cv.new()
            poly(d, sc([(-6, -5), (-4, -8), (2, -8), (5, -6), (6, -3), (9, 1), (6, 5), (-5, 7), (-7, 2)]))
            cv.add(im, ra, sep=True)
            im, d = cv.new()
            d.line([P(*p) for p in sc([(-4, -8), (3, -8)])], fill=1, width=1)
            d.line([P(*p) for p in sc([(-6, 2), (-1, 2)])], fill=1, width=1)
            cv.add(im, RAMPS[s.trim], rim=False)
            im, d = cv.new()
            d.line([P(*p) for p in sc([(2, -2), (7, -2)])], fill=1, width=max(1, int(1.4 * S)))
            if s.grill:
                for x, y in ((4, 1), (6, 1), (4, 3), (6, 3)):
                    d.point(P(*sc([(x, y)])[0]), fill=1)
            if s.tslit:
                d.line([P(*p) for p in sc([(1, -2), (8, -2)])], fill=1, width=max(2, int(2 * S)))
                d.line([P(*p) for p in sc([(5, -2), (5, 5)])], fill=1, width=max(2, int(2 * S)))
            cv.add(im, None, flat=DARK)
            eyes = [(4, -2), (6, -2)]
        elif s.helm == 'block':
            # squared stone-plate helm with a stepped crown and a gilded slit
            im, d = cv.new()
            poly(d, sc([(-6, -6), (6, -6), (7, -4), (7, 7), (-6, 7), (-7, -4)]))
            poly(d, sc([(-4, -9), (0, -9), (0, -6), (-4, -6)]))
            poly(d, sc([(1, -11), (5, -11), (5, -6), (1, -6)]))
            cv.add(im, ra, sep=True)
            im, d = cv.new()
            d.line([P(*p) for p in sc([(-6, -5), (6, -5)])], fill=1, width=1)
            d.line([P(*p) for p in sc([(3, -4), (3, 6)])], fill=1, width=1)
            cv.add(im, RAMPS[s.trim], rim=False)
            im, d = cv.new()
            d.line([P(*p) for p in sc([(5, -3), (5, 5)])], fill=1, width=max(1, int(1.4 * S)))
            d.line([P(*p) for p in sc([(4, -1), (7, -1)])], fill=1, width=1)
            cv.add(im, None, flat=DARK)
            eyes = [(5, -1), (6, -1)]
        elif s.helm == 'hair':
            # bare head: long hair falling down the back, a face in profile, an optional laurel / blindfold
            hr = RAMPS[s.hair or 'white_w']
            fr = RAMPS[s.face or 'skin']
            im, d = cv.new()
            if s.hair_short:
                poly(d, sc([(-6, -5), (-3, -8), (3, -8.5), (6.5, -6), (6.5, -3), (2, -3), (1, 2), (-2, 5), (-6, 5), (-7.5, 1)]))
            else:
                poly(d, sc([(-6, -5), (-3, -8), (3, -8.5), (6, -6), (6, -3), (2, -3), (1, 3), (-1, 8), (-2, 14), (-4, 21),
                            (-8, 23), (-10, 14), (-9, 3)]))
            cv.add(im, hr, sep=True)
            im, d = cv.new()
            poly(d, sc([(1.5, -3), (6, -3), (7, 1), (6, 4), (4, 6.5), (1.5, 6)]))
            cv.add(im, fr, sep=True)
            im, d = cv.new()   # strands
            for a, b in (() if s.hair_short else (((-4, -2), (-6, 12)), ((-1, 0), (-4, 16)))):
                d.line([P(*p) for p in sc([a, b])], fill=1, width=1)
            cv.add(im, None, flat=hr[1])
            if s.blind:
                im, d = cv.new()
                d.line([P(*p) for p in sc([(-6, 0), (7, 0)])], fill=1, width=max(2, int(2 * S)))
                cv.add(im, RAMPS[s.blind], rim=False)
            else:
                im, d = cv.new(); d.point(P(*sc([(5, 0)])[0]), fill=1); cv.add(im, None, flat=DARK)
            if s.laurel:
                im, d = cv.new()
                d.line([P(*p) for p in sc([(-6, -4), (0, -5), (6, -4)])], fill=1, width=1)
                for x, y in ((-4, -6), (-1, -7), (2, -7), (5, -6)):
                    d.point(P(*sc([(x, y)])[0]), fill=1)
                cv.add(im, None, flat=RAMPS[s.trim][3])
            eyes = None
        elif s.helm in ('hood', 'mage'):
            if s.helm == 'mage':
                im, d = cv.new()
                poly(d, sc([(-3, -7), (-8, -13), (-13, -12), (-7, -6)]))
                cv.add(im, RAMPS[s.cloth or 'navy'])
            im, d = cv.new()
            hood = [(-7, -4), (-3, -8), (3, -8), (7, -3), (7, 4), (4, 8), (-7, 8), (-10, 3)]
            if s.face:   # peaked hood so a visible face does not read as hair
                hood = [(-7, -4), (-5, -8), (-7, -10), (-2, -9), (3, -8), (7, -3), (7, 4), (4, 8), (-7, 8), (-10, 3)]
            poly(d, sc(hood))
            cv.add(im, RAMPS[s.hood or s.cloth or 'forest'])
            im, d = cv.new()
            poly(d, sc([(2, -3), (6, -2), (6, 4), (3, 4)]))
            if s.face:
                # face in the hood's shadow: hair fringe, skin, one eye
                cv.add(im, RAMPS[s.face], rim=False)
                im, d = cv.new()
                d.line([P(*p) for p in sc([(2, -3), (6, -2)])], fill=1, width=1)
                d.line([P(*p) for p in sc([(2, -3), (2, 3)])], fill=1, width=1)
                cv.add(im, None, flat=RAMPS[s.face][0])
                im, d = cv.new(); d.point(P(*sc([(5, 0)])[0]), fill=1); cv.add(im, None, flat=DARK)
                eyes = None
            else:
                cv.add(im, None, flat='#120c18')
                eyes = [(5, -1)]
        elif s.helm in ('hat', 'bandana'):
            fr = RAMPS[s.face or 'skin']
            im, d = cv.new()
            poly(d, sc([(-6, -4), (5, -4), (6.5, 2), (4, 6.5), (-3, 7), (-7, 2)]))
            cv.add(im, fr)
            if s.helm == 'hat':
                # hair under a wide-brimmed hat; the brim shades the eyes
                im, d = cv.new()
                poly(d, sc([(-7, -3), (-2, -3), (-3, 5), (-7.5, 6), (-8.5, 1)]))
                cv.add(im, RAMPS[s.plume or 'cloth_dk'], rim=False)
                im, d = cv.new()
                poly(d, sc([(-5, -5), (-4, -11), (0, -12.5), (4, -11), (5, -5)]))
                cv.add(im, RAMPS[s.hood or s.cloth or 'cloth_dk'])
                im, d = cv.new()
                poly(d, sc([(-11, -5.5), (11, -5.5), (12, -4), (-11, -3.8)]))
                cv.add(im, RAMPS[s.hood or s.cloth or 'cloth_dk'], sep=True)
                im, d = cv.new()
                d.line([P(*p) for p in sc([(-4.8, -6.5), (4.8, -6.5)])], fill=1, width=max(1, int(1.2 * S)))
                cv.add(im, None, flat=RAMPS[s.trim][2])
                im, d = cv.new(); d.point(P(*sc([(4, -1.5)])[0]), fill=1); cv.add(im, None, flat=DARK)
            else:
                # beard, a knotted bandana and brass goggles pushed up on the brow
                im, d = cv.new()
                poly(d, sc([(-1, 1.5), (6.5, 1.5), (6, 6), (2, 9), (-3, 8), (-4, 3)]))
                cv.add(im, RAMPS[s.plume or 'rust'])
                im, d = cv.new()
                poly(d, sc([(-7, -2.5), (-6, -8), (0, -9.5), (5, -8), (6.5, -3.5)]))
                poly(d, sc([(-6, -4), (-11, -2), (-10, 1), (-7, -1)]))
                cv.add(im, RAMPS[s.hood or s.cloth or 'rust_cl'])
                im, d = cv.new()
                for g in ((1, -5), (4.2, -5)):
                    disc(d, sc([g])[0], 1.5 * S)
                cv.add(im, RAMPS['bronze'], rim=False)
                im, d = cv.new()
                for g in ((1, -5), (4.2, -5)):
                    d.point(P(*sc([g])[0]), fill=1)
                cv.add_overlay(im, GLOW['cyan'][2])
                im, d = cv.new(); d.point(P(*sc([(4, -1)])[0]), fill=1); cv.add(im, None, flat=DARK)
        elif s.helm == 'drake':
            # dragon knight's great helm: a rounded armet whose visor is shaped like a short dragon
            # muzzle, a brow ridge, swept cheek fins and horns; the eye slit glows (it is a knight, not a lizard)
            scd = lambda pts: sc([(x * 0.88, y * 0.88 + 0.5) for x, y in pts])
            if s.horns:
                im, d = cv.new()
                far = [(x - 2.5, y + 0.5) for x, y in HORNS[s.horn_shape]]
                poly(d, scd(far))
                cv.add(im, RAMPS[s.horns], darken=1)
            im, d = cv.new()
            for a, b, t in [((-6, -2), (-6, 2), (-11, -1)), ((-6, 2), (-5, 5), (-10, 5))]:
                poly(d, scd([a, t, b]))
            cv.add(im, RAMPS[s.crest_ramp or s.trim], darken=1)
            im, d = cv.new()
            poly(d, scd([(-6, -5), (-4, -8), (2, -8), (5, -6), (7, -3), (9.5, 0), (8, 2), (6, 5), (-5, 7), (-7, 2)]))
            cv.add(im, ra, sep=True)
            im, d = cv.new()
            # brow ridge + gilded crest line over the dome, a gorget band
            d.line([P(*p) for p in scd([(-4, -8), (3, -7.5), (6.5, -3.5)])], fill=1, width=1)
            d.line([P(*p) for p in scd([(-6, 3), (0, 3)])], fill=1, width=1)
            cv.add(im, RAMPS[s.trim], rim=False)
            im, d = cv.new()
            d.line([P(*p) for p in scd([(2, -2.5), (8, -1)])], fill=1, width=max(1, int(1.4 * S)))
            for x, y in ((5, 2), (7, 1.5)):
                d.point(P(*scd([(x, y)])[0]), fill=1)
            cv.add(im, None, flat=DARK)
            if s.horns:
                im, d = cv.new()
                poly(d, scd(HORNS[s.horn_shape]))
                cv.add(im, RAMPS[s.horns], sep=True)
            eyes = [(4, -2), (5, -2), (6, -1.5)]
        elif s.helm == 'beast':
            # beast-head great helm: a dome with an animal muzzle and the animal's crown (mane, ears, beak, hood)
            kind = s.beast
            scd = lambda pts: sc([(x * 0.88, y * 0.88 + 0.5) for x, y in pts])
            fur = RAMPS[s.crest_ramp or s.trim]
            if kind == 'lion':
                im, d = cv.new()
                poly(d, scd([(-11, -6), (-9, -12), (-4, -15), (1, -15), (5, -12), (7, -9), (3, -6), (1, 2), (-1, 11), (-6, 13), (-11, 11), (-15, 6), (-14, 0)]))
                cv.add(im, fur, sep=True)
                im, d = cv.new()
                for a, b in (((-9, -7), (-12, -3)), ((-6, -10), (-10, -8)), ((-8, 4), (-12, 6))):
                    d.line([P(*q) for q in scd([a, b])], fill=1, width=1)
                cv.add(im, None, flat=fur[1])
            elif kind == 'cobra':
                im, d = cv.new()
                poly(d, scd([(-11, -3), (-8, -11), (-2, -13), (1, -9), (-2, 6), (-7, 11), (-12, 6)]))
                cv.add(im, fur, sep=True)
                im, d = cv.new()
                for y in (-7, -3, 1, 5):
                    d.line([P(*q) for q in scd([(-9, y), (-4, y - 1)])], fill=1, width=1)
                cv.add(im, None, flat=RAMPS[s.trim][2])
            snout = {'wolf': 11.5, 'tiger': 10, 'bear': 9.5, 'lion': 10, 'eagle': 8, 'cobra': 9}[kind]
            im, d = cv.new()
            poly(d, scd([(-6, -5), (-4, -8), (2, -8), (5, -6), (7, -3), (snout, -0.5), (snout - 0.5, 2), (6, 5), (-5, 7), (-7, 2)]))
            cv.add(im, ra, sep=True)
            im, d = cv.new()
            if kind == 'wolf':
                poly(d, scd([(-3, -7), (-1.5, -13), (1, -7.5)]))
                poly(d, scd([(-6, -6), (-6, -11), (-3, -7)]))
            elif kind == 'tiger':
                poly(d, scd([(-3, -7.5), (-1.5, -11), (0.5, -7.5)]))
            elif kind == 'bear':
                poly(d, scd([(-4, -8), (-4.5, -10), (-3, -11.5), (-1, -11.5), (0.5, -10), (0, -7.5)]))
            elif kind == 'eagle':
                poly(d, scd([(-6, -5), (-10, -10), (-7, -6), (-12, -6), (-7, -3), (-11, -1), (-6, 0)]))
            cv.add(im, fur if kind != 'bear' else ra, sep=True)
            if kind == 'eagle':
                im, d = cv.new()
                poly(d, scd([(6, -3), (11, -2), (12, 1), (10, 3), (9, 0.5), (6, 1)]))
                cv.add(im, RAMPS['gold'], sep=True)
            if kind == 'tiger':
                im, d = cv.new()
                for a, b in (((-2, -8), (-1, -5)), ((1, -7.5), (2, -4.5)), ((-5, -4), (-3, -2)), ((-5, 1), (-3, 2))):
                    d.line([P(*q) for q in scd([a, b])], fill=1, width=1)
                cv.add(im, None, flat=DARK)
            im, d = cv.new()
            d.line([P(*p) for p in scd([(-4, -8), (3, -7.5), (6.5, -3.5)])], fill=1, width=1)
            d.line([P(*p) for p in scd([(-6, 3), (0, 3)])], fill=1, width=1)
            cv.add(im, RAMPS[s.trim], rim=False)
            im, d = cv.new()
            d.line([P(*p) for p in scd([(2, -2.5), (7.5, -1.5)])], fill=1, width=max(1, int(1.4 * S)))
            if kind in ('wolf', 'tiger', 'lion', 'bear'):
                for x, y in ((snout - 4, 2.5), (snout - 2, 2)):
                    d.point(P(*scd([(x, y)])[0]), fill=1)
            cv.add(im, None, flat=DARK)
            eyes = [(4, -2), (5, -2)]
        elif s.helm == 'sallet':
            im, d = cv.new()
            poly(d, sc([(-7, -3), (-4, -7), (3, -7), (6, -3), (7, 3), (-2, 3), (-6, 4), (-9, 5), (-8, 1)]))
            cv.add(im, ra)
            im, d = cv.new()
            d.line([P(*p) for p in sc([(1, -1), (7, -1)])], fill=1, width=max(1, int(1.4 * S)))
            cv.add(im, None, flat=DARK)
            im, d = cv.new()
            poly(d, sc([(-1, 3), (6, 3), (5, 7), (0, 7)]))
            cv.add(im, RAMPS['bone'])
            eyes = [(4, -1), (6, -1)]
        elif s.helm == 'skull':
            im, d = cv.new()
            disc(d, sc([(0, -1)])[0], 5.5 * S)
            poly(d, sc([(-1, 2), (5, 2), (5, 6), (0, 6)]))
            cv.add(im, RAMPS['bone'])
            im, d = cv.new()
            poly(d, sc([(2, -3), (5, -3), (5, 0), (2, 0)]))
            d.point(P(*sc([(5, 2)])[0]), fill=1)
            cv.add(im, None, flat=DARK)
            eyes = [(4, -2)]
        elif s.helm == 'headless':
            # dullahan: an empty gorget with a ghost flame licking up where the head should be
            g = GLOW[s.eyes or s.glow or 'red']
            im, d = cv.new()
            poly(d, sc([(-5, 6), (-4, 3), (4, 3), (5, 6)]))
            cv.add(im, ra, sep=True)
            im, d = cv.new()
            poly(d, sc([(-3, 3.5), (-4, -1), (-2, 0.5), (-1, -4), (1, -0.5), (3, -2.5), (3, 3.5)]))
            cv.add(im, None, flat=g[0])
            im, d = cv.new()
            poly(d, sc([(-1.5, 3.5), (-1, 0.5), (0.5, 1.5), (1.5, 3.5)]))
            cv.add_overlay(im, g[1])
        elif s.helm == 'skull_helm':
            im, d = cv.new()
            poly(d, sc([(-1, 2), (5, 2), (5, 6), (0, 6)]))
            cv.add(im, RAMPS['bone'])
            im, d = cv.new()
            poly(d, sc([(-7, -2), (-5, -7), (3, -7), (6, -3), (6, 2), (-6, 2)]))
            cv.add(im, ra)
            im, d = cv.new()
            d.line([P(*p) for p in sc([(1, -1), (6.5, -1)])], fill=1, width=max(1, int(1.4 * S)))
            cv.add(im, None, flat=DARK)
            eyes = [(4, -1)]
        if s.eyes and eyes:
            im, d = cv.new()
            for e in eyes:
                d.point(P(*sc([e])[0]), fill=1)
            cv.add_overlay(im, GLOW[s.eyes][1])
        if s.crown:
            # spiked gold crown riding over the horns
            im, d = cv.new()
            poly(d, sc([(-6, -6), (5, -7), (6, -9), (4, -12), (2, -9), (0, -14), (-2, -9), (-4, -12), (-5, -9), (-7, -10)]))
            cv.add(im, RAMPS['gold_lt'], sep=True)
            im, d = cv.new(); d.point(P(*sc([(0, -9)])[0]), fill=1); cv.add_overlay(im, GLOW['red'][1])
