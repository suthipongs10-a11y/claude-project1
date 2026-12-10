"""Quadruped rig: Thorn Beast (bark-skinned wolf with a thorn crest)."""
from __future__ import annotations

import math

from pixel import RAMPS, GLOW, Canvas, P, disc, ik2, limb, poly, polar, rot

CELL = 96
# frame on which each action lands, and airborne frames (see anims.py)
CONTACT = {'attack': 2, 'attack2': 2, 'skill': 4, 'stomp': 3, 'howl': 2}
AIR = {'skill': [1, 2, 3]}
THORN = dict(body=RAMPS['thorn'], mane=RAMPS['moss'], horn=RAMPS['bone'], eye=GLOW['red'][1])
# Briar Wolf: ash-grey pelt, poison-green mane and eyes
WOLF = dict(body=['#121215', '#26262c', '#3e3f48', '#62646f'], mane=['#0f1e0c', '#1f3d16', '#3a6e22', '#6aa83a'],
            horn=['#2a2016', '#4a3a26', '#7a6448', '#b09a74'], eye=GLOW['green'][1])
# Bone Wyrm (K083's summoned minion): bone-white skeleton drake, spectral green flame between the ribs
WYRM = dict(body=RAMPS['bone_w'], mane=RAMPS['ghost'], horn=RAMPS['bone'], eye=GLOW['lich'][1], wyrm=True)
PAL = THORN
X0, Y0 = 44, 86


def draw(p: dict):
    cv = Canvas(CELL, CELL)
    bx, by = X0 + p['dx'], Y0 - 22 + p['dy']
    tilt = p.get('tilt', 0)
    body = lambda pts: rot([(x - bx, y - by) for x, y in pts], (bx, by), tilt)
    hip_b, hip_f = body([(bx - 11, by + 2)])[0], body([(bx + 10, by + 3)])[0]
    paws = p['paws']  # back-far, front-far, back-near, front-near (x offsets, y offsets)

    def leg(hip, paw, darken):
        foot = (X0 + paw[0], Y0 - 1 + paw[1])
        knee = ik2(hip, foot, 9, 9, 1 if paw is paws[0] or paw is paws[2] else -1)
        im, d = cv.new(); limb(d, [hip, knee, foot], 4); cv.add(im, PAL['body'], darken=darken)
        im, d = cv.new(); poly(d, [(foot[0] - 2, foot[1] - 1), (foot[0] + 4, foot[1] - 1), (foot[0] + 4, foot[1] + 1), (foot[0] - 2, foot[1] + 1)])
        cv.add(im, PAL['body'], darken=darken + 1)

    # tail
    im, d = cv.new()
    tb = body([(bx - 15, by - 2)])[0]
    t = p.get('tail', 0)
    wyrm = PAL.get('wyrm')
    if wyrm:
        # long vertebral tail curling up, a ragged bone wing behind the shoulders
        limb(d, [tb, (tb[0] - 7, tb[1] + 3 - t * 0.5), (tb[0] - 14, tb[1] + 2 - t), (tb[0] - 19, tb[1] - 4 - t * 1.5)], 3)
        cv.add(im, PAL['body'], darken=1)
        wr = body([(bx + 4, by - 8)])[0]
        fl = -p.get('jaw', 0) * 10 - t * 2
        im, d = cv.new()
        poly(d, rot([(0, 0), (-6, -10), (-14, -14), (-12, -8), (-18, -6), (-12, -3), (-14, 1), (-6, 0)], wr, fl))
        cv.add(im, PAL['mane'], darken=1)
        im, d = cv.new()
        q = rot([(0, 0), (-6, -10), (-14, -14)], wr, fl)
        d.line([P(*q[0]), P(*q[1]), P(*q[2])], fill=1, width=2)
        cv.add(im, PAL['body'], darken=1, rim=False)
    else:
        limb(d, [tb, (tb[0] - 6, tb[1] - 4 - t), (tb[0] - 9, tb[1] - 10 - t)], 3)
        cv.add(im, PAL['mane'], darken=1)
    leg(hip_b, paws[0], 1)
    leg(hip_f, paws[1], 1)
    # body
    im, d = cv.new()
    poly(d, body([(bx - 16, by - 4), (bx - 8, by - 9), (bx + 6, by - 10), (bx + 14, by - 7), (bx + 15, by + 2),
                  (bx + 8, by + 7), (bx - 6, by + 7), (bx - 15, by + 4)]))
    cv.add(im, PAL['body'])
    if wyrm:
        # ribcage: dark gaps between the ribs, ghost-flame glowing inside
        im, d = cv.new()
        for x in (-10, -6, -2, 2, 6):
            d.line([P(*q) for q in body([(bx + x, by - 7), (bx + x + 1, by + 5)])], fill=1, width=1)
        cv.add(im, None, flat='#0d1a16')
        im, d = cv.new()
        for x in (-8, -4, 0, 4):
            d.point(P(*body([(bx + x, by + 1)])[0]), fill=1)
        cv.add_overlay(im, GLOW['lich'][1])
    if not wyrm:
        # moss mane
        im, d = cv.new()
        poly(d, body([(bx - 2, by - 10), (bx + 8, by - 11), (bx + 16, by - 7), (bx + 15, by - 1), (bx + 6, by - 5), (bx - 2, by - 6)]))
        cv.add(im, PAL['mane'])
    # thorn crest (wyrm: small vertebral spines)
    im, d = cv.new()
    for i, (x, h) in enumerate([(-12, 6), (-7, 8), (-2, 10), (3, 9), (8, 8), (12, 6)] if not wyrm else
                               [(-12, 3), (-7, 4), (-2, 4), (3, 4), (8, 3)]):
        base = body([(bx + x - 2, by - 8), (bx + x + 2, by - 9), (bx + x - 1 - i * 0.3, by - 9 - h)])
        poly(d, base)
    cv.add(im, PAL['horn'])
    leg(hip_b, paws[2], 0)
    leg(hip_f, paws[3], 0)
    # head
    hx, hy = body([(bx + 17, by - 6)])[0]
    ha = p.get('head', 0)
    jaw = p.get('jaw', 0)
    if wyrm:
        # long serpentine neck of vertebrae rising from the shoulders to a small horned skull
        sh = body([(bx + 10, by - 6)])[0]
        hx, hy = hx + 6 + ha * 0.1, hy - 13 + ha * 0.25
        mid = ((sh[0] + hx) / 2 + 3, (sh[1] + hy) / 2 + 2)
        im, d = cv.new(); limb(d, [sh, mid, (hx - 2, hy + 1)], 4); cv.add(im, PAL['body'], darken=1)
        im, d = cv.new()
        for t in (0.25, 0.5, 0.75):
            q = (sh[0] + (hx - sh[0]) * t + 1, sh[1] + (hy - sh[1]) * t + 1)
            d.point(P(*q), fill=1)
        cv.add(im, None, flat='#0d1a16')
        hs = lambda pts: rot([(x * 0.85, y * 0.8) for x, y in pts], (hx, hy), ha)
        im, d = cv.new()
        poly(d, hs([(0, 3 + jaw * 2), (8, 3 + jaw * 4), (13, 3 + jaw * 5), (13, 5 + jaw * 5), (2, 6)]))
        cv.add(im, PAL['body'], darken=1)
        im, d = cv.new()
        poly(d, hs([(-4, -2), (2, -5), (9, -3), (15, -1), (15, 2), (8, 3), (0, 4), (-4, 3)]))
        cv.add(im, PAL['body'])
        im, d = cv.new()
        poly(d, hs([(-3, -2), (-9, -8), (-1, -4)]))
        cv.add(im, PAL['horn'])
        im, d = cv.new()
        d.point(P(*hs([(5, -1)])[0]), fill=1); d.point(P(*hs([(6, -1)])[0]), fill=1)
        cv.add_overlay(im, PAL['eye'])
        return cv.render()
    hs = lambda pts: rot(pts, (hx, hy), ha)
    im, d = cv.new()
    poly(d, hs([(0, 6 + jaw * 2), (8, 4 + jaw * 4), (14, 4 + jaw * 5), (14, 6 + jaw * 5), (3, 9)]))
    cv.add(im, PAL['body'], darken=1)
    im, d = cv.new()
    poly(d, hs([(-4, -3), (2, -7), (8, -4), (15, -1), (16, 3), (8, 4), (0, 6), (-4, 4)]))
    cv.add(im, PAL['body'])
    im, d = cv.new()
    poly(d, hs([(1, -6), (3, -12), (5, -6)]))
    poly(d, hs([(12, 3), (14, 7 + jaw * 2), (15, 3)]))
    cv.add(im, PAL['horn'])
    im, d = cv.new()
    d.point(P(*hs([(8, -2)])[0]), fill=1); d.point(P(*hs([(9, -2)])[0]), fill=1)
    cv.add_overlay(im, PAL['eye'])
    return cv.render()


# ---- walk (shared with beast_boss.py) ----------------------------------------------------------------
# 8 frames per cycle. A planted paw slides back 2*reach over the stance fraction `duty` of the cycle, so the
# body covers 2*reach/duty px per cycle; build_all writes that to the manifest (walk.stride) and the battle
# scene matches the cadence to the ground speed. Light beasts trot (diagonal pairs, short airborne float);
# heavy (boss) beasts walk four-beat with more paws on the ground, a lower prowling body and a head that
# nods into every front-paw plant.
WALK_FRAMES = 8
TROT = dict(reach=7.0, duty=0.4, lift=3.0, phases=(0.0, 0.5, 0.5, 0.0), sink=1.5, plant=(0, 4), hz=(1.7, 2.6))
PROWL = dict(reach=8.0, duty=0.6, lift=3.5, phases=(0.0, 0.25, 0.5, 0.75), sink=2.0, plant=(0, 2, 4, 6), hz=(0.75, 1.05))


def gait_stride(g: dict) -> float:
    return 2 * g['reach'] / g['duty']


def _paw_cycle(t: float, reach: float, duty: float, lift: float) -> tuple[float, float]:
    t %= 1.0
    if t < duty:
        return reach - 2 * reach * t / duty, 0.0
    k = (t - duty) / (1 - duty)
    e = k * k * (3 - 2 * k)
    return -reach + 2 * reach * e, -lift * math.sin(math.pi * k)


def quad_walk(mk, g: dict, base=((-11, 0), (9, 0), (-10, 0), (10, 0)), tail=2.0) -> list[dict]:
    """paws: back-far, front-far, back-near, front-near (x offsets from the rest stance)"""
    heavy = g is PROWL
    out = []
    for i in range(WALK_FRAMES):
        t = i / WALK_FRAMES
        paws = []
        for (bx0, by0), ph in zip(base, g['phases']):
            x, y = _paw_cycle(t + ph, g['reach'], g['duty'], g['lift'])
            paws.append((bx0 + x, by0 + y))
        n = math.cos(4 * math.pi * t) if not heavy else math.cos(2 * math.pi * (t - g['phases'][3]) * 2)
        # body sinks a little into each plant and rides up between them; the head nods with it
        out.append(mk(dy=g['sink'] + 0.7 * max(0.0, n), tilt=(1.5 if heavy else 0.8) * n, head=(4 if heavy else 2) * n,
                      paws=paws, tail=tail + math.sin(2 * math.pi * t) * (1.5 if heavy else 1.0)))
    return out




def walk_gait(g: dict = TROT, scale: float = 1.0) -> dict:
    """manifest fields for the walk row (see anims.walk_gait); scale = body units -> sheet px"""
    return {'stride': round(gait_stride(g) * scale, 1), 'plant': list(g['plant']), 'hz': list(g['hz'])}


def _p(**kw):
    p = dict(dx=0, dy=0, tilt=0, head=0, jaw=0, tail=0,
             paws=[(-12, 0), (8, 0), (-9, 0), (11, 0)])
    p.update(kw)
    return p


def build_thorn_beast(pal=None):
    global PAL
    PAL = pal or THORN
    idle = [_p(dy=b, tail=t, jaw=j) for b, t, j in zip([0, 0, 1, 1, 1, 0], [0, 1, 2, 2, 1, 0], [0, 0, 0.2, 0.3, 0.2, 0])]
    cyc = [(-12, 8, -9, 11), (-9, 11, -12, 8)]
    walk = quad_walk(_p, TROT)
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
    # rear up and rake down with the forepaws
    attack2 = [
        _p(dx=-2, dy=-1, tilt=-14, head=-12, jaw=0.4, tail=2, paws=[(-14, 0), (10, -8), (-11, 0), (12, -10)]),
        _p(dx=-2, dy=-3, tilt=-22, head=-18, jaw=0.7, tail=3, paws=[(-14, 0), (12, -13), (-11, 0), (14, -15)]),
        _p(dx=8, dy=1, tilt=8, head=12, jaw=1, tail=4, paws=[(-6, 0), (20, 0), (-3, 0), (23, -1)]),
        _p(dx=9, dy=2, tilt=10, head=14, jaw=0.8, tail=4, paws=[(-5, 0), (21, 0), (-2, 0), (24, 0)]),
        _p(dx=4, tilt=3, head=4, jaw=0.3, tail=2, paws=[(-9, 0), (13, 0), (-6, 0), (15, 0)]),
        _p(dx=1, jaw=0.1),
    ]
    # pounce: crouch, spring (airborne x3), land jaws-first = contact
    skill = [
        _p(dx=-4, dy=4, tilt=8, head=8, jaw=0.2, tail=1, paws=[(-14, 0), (5, 0), (-11, 0), (7, 0)]),
        # 1 spring: hind legs driving straight back off the ground, forepaws folded up
        _p(dx=2, dy=-4, tilt=-18, head=-12, jaw=0.5, tail=5, paws=[(-24, 0), (16, -12), (-21, -1), (18, -13)]),
        # 2 apex: fully stretched, forepaws thrown forward, hind legs trailing, jaws wide
        _p(dx=6, dy=-8, tilt=-2, head=-6, jaw=1, tail=7, paws=[(-24, -12), (32, -16), (-21, -11), (34, -15)]),
        # 3 dive: nose and claws down at the target, hind legs tucked
        _p(dx=10, dy=-5, tilt=12, head=12, jaw=1, tail=7, paws=[(-2, -13), (28, -3), (1, -12), (31, -4)]),
        # 4 LAND = contact: forepaws planted wide, jaws clamped low
        _p(dx=13, dy=4, tilt=10, head=16, jaw=1, tail=4, paws=[(-4, 0), (25, 0), (-1, 0), (29, 0)]),
        _p(dx=12, dy=4, tilt=9, head=12, jaw=0.8, tail=4, paws=[(-4, 0), (24, 0), (-1, 0), (26, 0)]),
        _p(dx=6, dy=1, tilt=3, head=4, jaw=0.4, tail=2, paws=[(-8, 0), (15, 0), (-5, 0), (17, 0)]),
        _p(dx=1, jaw=0.1),
    ]
    # howl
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
    frames = {k: [draw(p) for p in v] for k, v in
              dict(idle=idle, walk=walk, attack=attack, hit=hit, guard=guard, death=death,
                   attack2=attack2, skill=skill, victory=victory).items()}
    return frames, CELL
