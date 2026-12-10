"""Animation key poses per weapon style. Each function returns a list of pose dicts.

Every action is authored as strong key poses: anticipation -> contact -> follow-through -> settle.
CONTACT[name] is the index of the frame on which the action lands (the blow connects, the spell
is released, the shield is planted). The battle scene stretches the frames before it over the
engine's wind-up and starts the rest exactly on the `strike` event, so contact always lines up
with the hit. AIR[name] lists frames that are airborne: the scene lifts the sprite during them.

Pose keys (see rig.base_pose): dx/dy hip offset, drop crouch, lean torso, tilt head,
ff/bf feet (relative to the ground pivot), fh/bh hands (relative to the shoulders),
wa weapon angle (0 = forward, -90 = up), oa shield angle, smear=(a0, a1) slash arc around the
shoulder, thrust streak, charge (weapon edge glows), wfront (shield users strike in front).
"""
from __future__ import annotations

import math

from rig import base_pose, stand_drop, Spec, SHIELDS, GUNS, MOUNT_REACH, MOUNT_SCALE, HIP_Y, THIGH, SHIN, ANKLE_Y


def _f(base: dict, **kw) -> dict:
    p = dict(base)
    p.update(kw)
    return p


MELEE = ('melee1h', 'melee2h')


# ----------------------------------------------------------------- locomotion / idle
def idle(spec: Spec) -> list[dict]:
    """Rest stance (base_pose): legs straight, hips over the feet, chest up, chin up. The breath lifts the
    chest, shoulders, arms and head 1 px and lets them settle; hips and knees never move. Cape (and wings /
    tail) sway; the weapon tip rises a touch on the in-breath."""
    b = base_pose(spec)
    breath = [0, 0, 1, 1, 1, 0]
    sway = [0, 1, 2, 2, 1, 0]
    out = []
    for i in range(6):
        p = _f(b, breath=breath[i], cape=sway[i] * 0.7,
               wa=b['wa'] - (breath[i] * 2 if spec.style not in ('staff', 'bow') else 0),
               orb=0.3 * sway[i] if spec.style == 'staff' else 0)
        out.append(p)
    return out


def settle(spec: Spec, give: float = 1.0) -> float:
    """drop of a recovery frame: the rest stance with `give` px of soft knee left in it, so the last frame
    of an action flows into the straight idle without a pop"""
    return base_pose(spec)['drop'] + give


# Walk cycle: 8 frames = one full stride (two steps). Frame 0 = near ('ff') heel strike, 2 = passing
# (body at its highest over a straight stance leg), 4 = far foot strike, 6 = passing again.
# A planted foot slides back WALK_REACH*2 sheet px per step, i.e. the body covers 4*WALK_REACH px per cycle
# (x rig scale S). That number goes to the manifest as walk.stride so the battle scene can match the
# cadence to the unit's real ground speed (feet stay planted instead of skating).
WALK_FRAMES = 8
WALK_REACH = 10.5          # foot reach in front of / behind the hip at a strike (old walk: ~6)
WALK_PLANTS = [0, 4]       # foot-strike frames (the scene puffs dust there)


# cadence range (cycles/s) the battle scene clamps to: brisk for people, slow and heavy for big bosses
WALK_HZ = (1.3, 1.8)
HEAVY_HZ = (0.65, 0.95)


def walk_stride(heavy: bool = False) -> float:
    """sheet px the body travels per walk cycle at rig scale 1"""
    return 4 * (WALK_REACH + (0.5 if heavy else 0))


def walk_gait(S: float = 1.0, heavy: bool = False, mounted: bool = False) -> dict:
    """manifest fields for the walk row: stride (sheet px per cycle), foot-strike frames, cadence range
    (a rider's stride is the mount's: its hooves are what touch the ground)"""
    stride = 4 * MOUNT_REACH * MOUNT_SCALE if mounted else walk_stride(heavy)
    return {'stride': round(stride * S, 1), 'plant': list(WALK_PLANTS), 'hz': list(HEAVY_HZ if heavy else WALK_HZ)}


def _foot_cycle(t: float, reach: float, lift: float) -> tuple[float, float]:
    """foot position over one cycle (t in [0, 1)): planted for the first half (sliding back linearly from
    +reach to -reach, heel peeling up at toe-off), swung forward on an arc for the second half"""
    t %= 1.0
    if t < 0.5:
        k = t / 0.5
        return reach - 2 * reach * k, -1.0 if k > 0.7 else 0.0
    k = (t - 0.5) / 0.5
    # the swing foot passes the stance foot mid-swing; the heel kicks up early (knee folds right after
    # toe-off) and the foot comes down low and long into the next strike
    q = k * 4
    j = min(3, int(q))
    h = _SWING_LIFT[j] + (_SWING_LIFT[j + 1] - _SWING_LIFT[j]) * (q - j)
    return -reach + 2 * reach * k, -lift * h


_SWING_LIFT = [0.0, 0.9, 0.85, 0.3, 0.0]   # foot height over the swing, in quarters (fraction of `lift`)


def walk(spec: Spec, heavy: bool = False) -> list[dict]:
    """Long, upright stride: the front leg lands nearly straight, the back leg pushes off on its toe, the body
    rises over the stance leg at passing and settles on each strike; arms counter-swing the legs and the
    torso rolls a little with each step. heavy (big bosses): slightly longer reach, a deeper settle on every
    foot plant, a higher knee lift and a bigger shoulder roll, so the slow cadence reads as weight."""
    b = base_pose(spec)
    st = spec.style
    reach = WALK_REACH + (0.5 if heavy else 0)
    lift = 4.5 if heavy else 3.5
    # hip height through one step (strike, load, pass, push) as drop from rig.HIP_Y: lowest at the strike
    # (both feet down, the front leg reaching straight), rising over a straight stance leg to its highest
    # at passing (the stance leg as straight as at rest), easing down through the push-off. Upright: the
    # stance leg never folds into a crouch. Heavy: a lower strike and a softer load read as weight.
    bob = [0.2, -1.9, -2.3, -2.0] if not heavy else [0.5, -0.8, -2.2, -1.8]
    if spec.mount:
        # a rider sits the saddle: the mount's back barely rises and falls
        bob = [v * 0.35 for v in [0.4, 0.2, -1.8, -0.8]]
    out = []
    for i in range(WALK_FRAMES):
        t = i / WALK_FRAMES
        ff = _foot_cycle(t, reach, lift)
        bf = _foot_cycle(t + 0.5, reach, lift)
        ph = math.cos(2 * math.pi * t)           # +1 while the near foot is forward
        roll = math.sin(4 * math.pi * t)          # twice per cycle: the shoulders dip into each plant
        p = _f(b, ff=ff, bf=bf, drop=0.0 if not spec.mount else b['drop'], dy=bob[i % 4],
               lean=(3 if not spec.mount else 5) + (1.5 if heavy else 0.8) * (1 if i % 4 == 1 else 0),
               tilt=-roll * (1.5 if heavy else 0.8) - (2 if not spec.mount else 0),
               cape=2.5 + 1.2 * (1 + math.sin(2 * math.pi * t)), mph=t)
        # arms swing against the legs: the near (weapon) hand goes back while the near foot is forward
        sw = 4.0 * ph
        if st == 'melee2h':
            p['fh'] = (b['fh'][0] - 1.0 * ph, b['fh'][1] + 0.5 * abs(ph))
            p['wa'] = b['wa'] + 3 * ph
        elif st == 'melee1h':
            p['fh'] = (b['fh'][0] - sw * 0.8, b['fh'][1] - abs(sw) * 0.25)
            p['wa'] = b['wa'] - 4 * ph
            p['bh'] = (b['bh'][0] + sw, b['bh'][1] - abs(sw) * 0.4)
        elif st == 'shield':
            # shield carried steady in front, the weapon arm swinging behind it
            p['fh'] = (b['fh'][0] - 0.8 * ph, b['fh'][1])
            if not spec.caster:
                p['bh'] = (b['bh'][0] + sw * 0.8, b['bh'][1] - abs(sw) * 0.3)
        elif st == 'bow':
            p['fh'] = (b['fh'][0] - 1.2 * ph, b['fh'][1])
            p['bh'] = (b['bh'][0] + sw, b['bh'][1] - abs(sw) * 0.4)
        elif st == 'staff':
            # the staff swings with the arm like a walking stick
            p['fh'] = (b['fh'][0] - 2.0 * ph, b['fh'][1])
            p['wa'] = b['wa'] + 4 * ph
            p['bh'] = (b['bh'][0] + sw, b['bh'][1] - abs(sw) * 0.4)
        if spec.offhand == 'sigil' or (spec.caster and st != 'shield'):
            p['bh'] = b['bh']
        out.append(p)
    return out


def walk_heavy(spec: Spec) -> list[dict]:
    return walk(spec, heavy=True)


# ----------------------------------------------------------------- basic attacks
def attack(spec: Spec) -> list[dict]:
    """Basic A: big overhead diagonal chop / standard shot / staff thrust."""
    b = base_pose(spec)
    st = spec.style
    if spec.caster:
        # rune bolt: mace raised behind the tablet, then levelled over it at the target
        return [
            _f(b, dx=-1, lean=-4, fh=(7, 5), bh=(-2, -12), wa=-100, oa=-4, orb=1, drop=settle(spec, 1.5)),
            _f(b, dx=-2, lean=-8, fh=(7, 4), bh=(-3, -13), wa=-112, oa=-6, orb=2, charge=True, drop=2, cape=1),
            _f(b, dx=2, lean=10, fh=(9, 6), bh=(12, -5), wa=-14, oa=2, orb=3, wfront=True, charge=True, drop=2,
               ff=(9, 0), cape=3),
            _f(b, dx=2, lean=10, fh=(9, 6), bh=(12, -4), wa=-10, oa=2, orb=2, wfront=True, drop=2, ff=(9, 0), cape=3),
            _f(b, dx=1, lean=6, fh=(8, 7), bh=(6, 2), wa=-40, orb=1, wfront=True, drop=1, cape=1),
            _f(b, lean=5, orb=0.5, drop=settle(spec)),
        ]
    if st in MELEE:
        two = st == 'melee2h'
        return [
            _f(b, dx=-2, lean=-6, fh=(-3, -10), wa=-140, cape=1, drop=settle(spec, 1.5)),
            _f(b, dx=-3, lean=-10, fh=(-5, -12), wa=-170 if not two else -158, cape=2, drop=2, ff=(8, 0)),
            _f(b, dx=6, lean=20, fh=(11, 2), wa=30 if not two else 40, ff=(13, 0), bf=(-6, 0), cape=4, drop=4,
               smear=(-120, 20)),
            _f(b, dx=7, lean=22, fh=(11, 5), wa=65 if not two else 52, ff=(13, 0), bf=(-6, 0), cape=5, drop=4),
            _f(b, dx=4, lean=12, fh=(9, 7), wa=25, ff=(10, 0), cape=3, drop=2),
            _f(b, dx=1, lean=6, fh=(6, 9), wa=-30, cape=1, drop=settle(spec)),
        ]
    if st == 'shield':
        # chop over the top of the shield
        return [
            _f(b, dx=-1, lean=-4, fh=(6, 6), bh=(-1, -12), wa=-120, oa=-4, cape=1, drop=settle(spec, 1.5)),
            _f(b, dx=-2, lean=-8, fh=(5, 6), bh=(-3, -13), wa=-150, oa=-6, cape=2, drop=2, ff=(8, 0)),
            _f(b, dx=7, lean=18, fh=(10, 6), bh=(13, -1), wa=25, oa=4, ff=(13, 0), cape=4, drop=4, wfront=True,
               smear=(-115, 20)),
            _f(b, dx=8, lean=20, fh=(10, 6), bh=(12, 3), wa=55, oa=6, ff=(13, 0), cape=5, drop=4, wfront=True),
            _f(b, dx=4, lean=10, fh=(8, 7), bh=(6, 6), wa=10, ff=(9, 0), cape=3, drop=2, wfront=True),
            _f(b, dx=1, lean=6, fh=(7, 7), cape=1, drop=settle(spec)),
        ]
    if st == 'bow':
        aim = -4
        return [
            _f(b, fh=(11, 1), bh=(6, 2), wa=aim, lean=2, drop=settle(spec, 1.5)),
            _f(b, fh=(12, 0), bh=(1, 1), wa=aim, draw=5, arrow=True, lean=0, drop=2, ff=(9, 0)),
            _f(b, fh=(12, 0), bh=(-4, 1), wa=aim, draw=9, arrow=True, lean=-3, dx=-1, drop=2, ff=(9, 0)),
            # release: string snaps, bow kicks up, draw hand flies back
            _f(b, fh=(12, -1), bh=(-9, -3), wa=aim - 10, draw=0, lean=-6, dx=-3, cape=3, drop=1, ff=(9, 0), tilt=-4),
            _f(b, fh=(11, 1), bh=(-6, 3), wa=aim - 4, lean=-3, dx=-2, cape=2, drop=1),
            _f(b, fh=(8, 7), bh=(-1, 10), wa=b['wa'], lean=2),
        ]
    if st == 'staff':
        return [
            _f(b, dx=-1, fh=(0, 5), wa=172, orb=1, lean=-4, drop=2, bh=(-3, 6), bf=(-8, 0)),
            _f(b, dx=-3, fh=(-4, 4), wa=176, orb=1.8, lean=-8, drop=3, cape=1, bh=(-5, 5), bf=(-9, 0), ff=(8, 0)),
            _f(b, dx=6, fh=(14, -2), wa=-8, orb=2.8, lean=16, ff=(11, 0), cape=4, drop=2, bh=(-6, 4), thrust=True),
            _f(b, dx=6, fh=(14, -1), wa=-6, orb=2.0, lean=16, ff=(11, 0), cape=4, drop=2, bh=(-6, 4)),
            _f(b, dx=3, fh=(10, 2), wa=-50, orb=1.2, lean=8, ff=(8, 0), cape=2),
            _f(b, dx=1, fh=(8, 6), wa=-85, orb=0.6, lean=5),
        ]
    raise ValueError(st)


def attack2(spec: Spec) -> list[dict]:
    """Basic B (alternates with A): thrust / rising cut / shield bash / snap shot / overhead flick."""
    b = base_pose(spec)
    st = spec.style
    if spec.caster:
        # tablet pulse: mace held high, the glowing slab pushed toward the target
        return [
            _f(b, lean=-2, fh=(6, 6), bh=(0, -10), wa=-90, oa=-6, orb=1, drop=settle(spec, 1.5)),
            _f(b, lean=-5, fh=(5, 5), bh=(0, -12), wa=-92, oa=-8, orb=2, drop=2, cape=1),
            _f(b, dx=3, lean=12, fh=(13, 3), bh=(1, -12), wa=-80, oa=6, orb=3, ff=(10, 0), drop=2, charge=True, cape=3),
            _f(b, dx=3, lean=12, fh=(13, 4), bh=(1, -11), wa=-80, oa=6, orb=2, ff=(10, 0), drop=2, cape=3),
            _f(b, dx=1, lean=8, fh=(9, 6), bh=(0, -4), wa=-80, orb=1, drop=1, cape=1),
            _f(b, lean=5, drop=settle(spec), orb=0.5),
        ]
    if st == 'melee1h':
        # coil back, then a straight lunging thrust
        return [
            _f(b, dx=-3, lean=-4, fh=(-6, 5), wa=172, drop=2, bf=(-8, 0), cape=1),
            _f(b, dx=-4, lean=-7, fh=(-8, 4), wa=176, drop=3, bf=(-9, 0), ff=(7, 0), cape=2),
            _f(b, dx=6, lean=22, fh=(13, -1), wa=-3, ff=(14, 0), bf=(-8, 0), drop=5, cape=5, thrust=True),
            _f(b, dx=7, lean=22, fh=(13, 0), wa=-1, ff=(14, 0), bf=(-8, 0), drop=5, cape=5),
            _f(b, dx=5, lean=12, fh=(9, 5), wa=-25, ff=(10, 0), drop=2, cape=3),
            _f(b, dx=1, lean=6, fh=(6, 9), wa=-40, drop=settle(spec), cape=1),
        ]
    if st == 'melee2h' and spec.weapon in ('scythe', 'halberd', 'spear', 'trident', 'lance'):
        # pole arm: haft drawn back along the hip, then a long two-handed lunging thrust
        return [
            _f(b, dx=-3, lean=-2, fh=(-4, 6), wa=-6, drop=2, bf=(-9, 0), cape=1, tail=0.5),
            _f(b, dx=-5, lean=-6, fh=(-7, 5), wa=-4, drop=4, bf=(-10, 0), ff=(7, 0), cape=2, wing=0.7, tail=0.8),
            _f(b, dx=8, lean=24, fh=(13, 1), wa=-2, ff=(16, 0), bf=(-8, 0), drop=6, cape=5, thrust=True, wing=0.9,
               tail=-0.4),
            _f(b, dx=9, lean=24, fh=(14, 1), wa=0, ff=(16, 0), bf=(-8, 0), drop=6, cape=5, wing=0.8, tail=-0.3),
            _f(b, dx=5, lean=12, fh=(9, 4), wa=-20, ff=(11, 0), drop=3, cape=3, tail=0.1),
            _f(b, dx=1, lean=6, fh=b['fh'], wa=b['wa'], drop=settle(spec), cape=1),
        ]
    if st == 'melee2h':
        # low-back to high-front rising cut
        return [
            _f(b, dx=-3, lean=4, fh=(-2, 10), wa=150, drop=3, bf=(-8, 0), cape=1),
            _f(b, dx=-4, lean=8, fh=(-4, 11), wa=160, drop=4, bf=(-9, 0), ff=(8, 0), cape=2),
            _f(b, dx=7, lean=-6, fh=(10, -8), wa=-60, ff=(14, 0), bf=(-6, 0), drop=2, cape=5, smear=(55, -75)),
            _f(b, dx=8, lean=-10, fh=(7, -12), wa=-95, ff=(14, 0), bf=(-6, 0), drop=2, cape=5),
            _f(b, dx=4, lean=0, fh=(7, -2), wa=-70, ff=(10, 0), drop=1, cape=3),
            _f(b, dx=1, lean=4, fh=(7, 6), wa=-50, drop=settle(spec), cape=1),
        ]
    if st == 'shield':
        # shield bash: tuck, then drive the shield face forward
        return [
            _f(b, dx=-2, lean=-6, fh=(3, 8), oa=-10, cape=1, drop=2),
            _f(b, dx=-3, lean=-8, fh=(1, 9), oa=-14, cape=2, drop=3, ff=(8, 0)),
            _f(b, dx=10, lean=22, fh=(15, 4), oa=10, ff=(15, 0), bf=(-7, 0), cape=5, drop=4),
            _f(b, dx=11, lean=24, fh=(15, 5), oa=12, ff=(15, 0), bf=(-7, 0), cape=5, drop=4),
            _f(b, dx=5, lean=12, fh=(10, 6), oa=4, ff=(10, 0), cape=3, drop=2),
            _f(b, dx=1, lean=6, fh=(8, 7), cape=1, drop=settle(spec)),
        ]
    if st == 'bow':
        # snap shot from a low crouch, aimed slightly up
        aim = -12
        return [
            _f(b, fh=(10, 3), bh=(5, 4), wa=aim, lean=6, drop=4, ff=(10, 0), bf=(-9, 0)),
            _f(b, fh=(11, 1), bh=(-1, 1), wa=aim, draw=6, arrow=True, lean=4, drop=6, ff=(11, 0), bf=(-10, 0)),
            _f(b, fh=(11, 0), bh=(-5, 0), wa=aim, draw=9, arrow=True, lean=2, drop=6, ff=(11, 0), bf=(-10, 0)),
            _f(b, fh=(11, -1), bh=(-10, -4), wa=aim - 10, draw=0, lean=-4, drop=5, dx=-2, ff=(11, 0), bf=(-10, 0), cape=3),
            _f(b, fh=(10, 2), bh=(-6, 4), wa=aim, lean=0, drop=3, dx=-1, cape=2),
            _f(b, fh=(8, 7), bh=(-1, 10), wa=b['wa'], lean=2, drop=settle(spec)),
        ]
    if st == 'staff':
        # overhead flick: staff swings over and points down at the target
        return [
            _f(b, fh=(2, -4), wa=-130, orb=1.2, lean=-6, drop=settle(spec, 1.5), bh=(-3, 6)),
            _f(b, fh=(-1, -10), wa=-150, orb=2.0, lean=-10, dy=-1, cape=1, bh=(-5, 4)),
            _f(b, dx=5, fh=(11, -8), wa=38, orb=2.8, lean=18, ff=(10, 0), drop=3, cape=4, bh=(-6, 6)),
            _f(b, dx=5, fh=(11, -6), wa=42, orb=2.0, lean=18, ff=(10, 0), drop=3, cape=4, bh=(-6, 6)),
            _f(b, dx=3, fh=(9, 1), wa=-40, orb=1.2, lean=8, ff=(8, 0), cape=2),
            _f(b, dx=1, fh=(8, 6), wa=-85, orb=0.6, lean=5),
        ]
    raise ValueError(st)


# ----------------------------------------------------------------- heavy skill
def skill(spec: Spec) -> list[dict]:
    """Heavy skill. Melee / shield: leap slash (crouch, airborne x2, LAND = contact, hold, recover).
    Bow: kneeling power shot. Staff: two-handed overhead charge into a forward blast."""
    b = base_pose(spec)
    st = spec.style
    if spec.caster:
        return cast(spec)
    if st in MELEE:
        two = st == 'melee2h'
        return [
            # 0 crouch: load the legs, blade low behind
            _f(b, dx=-2, drop=8, lean=16, fh=(1, 9), wa=150, ff=(9, 0), bf=(-9, 0), cape=1),
            # 1 take-off (airborne): body stretched, blade swept up
            _f(b, dx=0, dy=-3, lean=-2, fh=(1, -12), wa=-115, ff=(4, -4), bf=(-8, 2), cape=-2),
            # 2 apex (airborne): legs tucked, back arched, blade cocked far behind the head
            _f(b, dx=1, dy=-5, lean=-12, tilt=-6, fh=(-4, -13), wa=-168, ff=(7, -9), bf=(-3, -7), cape=-3),
            # 3 swing down (airborne): blade comes over the top
            _f(b, dx=3, dy=-3, lean=12, fh=(10, -7), wa=-50, ff=(9, -6), bf=(-3, -4), cape=1,
               smear=(-160, -60)),
            # 4 LAND = contact: deep lunge, blade driven down-forward to the ground
            _f(b, dx=6, drop=9, lean=28, fh=(12, 5), wa=40 if not two else 35, ff=(14, 0), bf=(-9, 0), cape=5,
               smear=(-75, 40)),
            # 5 hold the impact
            _f(b, dx=6, drop=10, lean=28, fh=(12, 6), wa=44 if not two else 38, ff=(14, 0), bf=(-9, 0), cape=4),
            # 6 rise
            _f(b, dx=4, drop=4, lean=12, fh=(9, 6), wa=30, ff=(10, 0), cape=2),
            _f(b, dx=1, drop=settle(spec), lean=6, fh=b['fh'], wa=b['wa'], cape=1),
        ]
    if st == 'shield':
        # leap and come down behind the shield, weapon smashing over it
        return [
            _f(b, dx=-2, drop=8, lean=16, fh=(6, 8), bh=(-4, 6), wa=150, oa=-6, ff=(9, 0), bf=(-9, 0), cape=1),
            _f(b, dx=0, dy=-3, lean=-2, fh=(8, 2), bh=(-1, -12), wa=-110, oa=-10, ff=(4, -4), bf=(-8, 2), cape=-2),
            _f(b, dx=1, dy=-5, lean=-10, tilt=-6, fh=(7, 0), bh=(-4, -13), wa=-160, oa=-14, ff=(7, -9), bf=(-3, -7), cape=-3),
            _f(b, dx=3, dy=-3, lean=10, fh=(10, 3), bh=(9, -9), wa=-50, oa=0, ff=(9, -6), bf=(-3, -4), cape=1,
               wfront=True, smear=(-160, -60)),
            _f(b, dx=6, drop=9, lean=26, fh=(12, 7), bh=(13, 3), wa=45, oa=8, ff=(14, 0), bf=(-9, 0), cape=5,
               wfront=True, smear=(-75, 45)),
            _f(b, dx=6, drop=10, lean=26, fh=(12, 8), bh=(13, 4), wa=48, oa=8, ff=(14, 0), bf=(-9, 0), cape=4, wfront=True),
            _f(b, dx=4, drop=4, lean=12, fh=(9, 7), bh=(6, 6), wa=20, ff=(10, 0), cape=2, wfront=True),
            _f(b, dx=1, drop=settle(spec), lean=6, cape=1),
        ]
    if st == 'bow':
        # drop to one knee, long full draw, heavy release with recoil
        aim = -6
        kneel = dict(drop=12, ff=(9, 0), bf=(-14, 0), bend_b=1)
        return [
            _f(b, fh=(10, 3), bh=(5, 4), wa=aim, lean=8, **kneel, cape=1),
            _f(b, fh=(12, 0), bh=(0, 1), wa=aim, draw=5, arrow=True, lean=4, **kneel, cape=1),
            _f(b, fh=(13, -1), bh=(-5, 0), wa=aim, draw=9, arrow=True, lean=0, tilt=4, **kneel, cape=2, charge=True),
            _f(b, fh=(13, -1), bh=(-6, 0), wa=aim, draw=10, arrow=True, lean=-1, tilt=4, **kneel, cape=2, charge=True),
            # 4 release
            _f(b, fh=(12, -3), bh=(-12, -5), wa=aim - 16, draw=0, lean=-8, dx=-4, tilt=-6, **kneel, cape=5),
            _f(b, fh=(11, -1), bh=(-9, 0), wa=aim - 8, lean=-5, dx=-3, **kneel, cape=4),
            _f(b, fh=(10, 3), bh=(-4, 6), wa=aim, lean=0, dx=-1, drop=6, cape=2),
            _f(b, fh=(8, 7), bh=(-1, 10), wa=b['wa'], lean=2, drop=settle(spec)),
        ]
    if st == 'staff':
        return cast(spec)
    raise ValueError(st)


def cast(spec: Spec) -> list[dict]:
    """Spell / support: raise, hold (charging), RELEASE = contact, follow, settle."""
    b = base_pose(spec)
    st = spec.style
    if spec.caster:
        # mace raised to the sky while the tablet's runes fill with light, then levelled to release
        return [
            _f(b, fh=(8, 4), bh=(1, -6), wa=-90, oa=-4, lean=2, drop=settle(spec, 1.5), orb=1),
            _f(b, fh=(9, 1), bh=(0, -14), wa=-88, oa=-8, lean=-6, dy=-1, cape=1, tilt=-4, orb=2),
            _f(b, fh=(9, 0), bh=(0, -15), wa=-88, oa=-8, lean=-8, dy=-2, cape=2, tilt=-6, charge=True, orb=2.6),
            _f(b, fh=(9, 0), bh=(0, -15), wa=-88, oa=-8, lean=-8, dy=-2, cape=3, tilt=-6, charge=True, orb=3),
            # 4 release: mace levelled over the tablet at the target
            _f(b, dx=2, fh=(10, 5), bh=(13, -6), wa=-12, oa=4, lean=12, drop=2, ff=(10, 0), cape=5, wfront=True,
               charge=True, orb=3),
            _f(b, dx=2, fh=(10, 5), bh=(13, -5), wa=-10, oa=4, lean=12, drop=2, ff=(10, 0), cape=4, wfront=True, orb=2),
            _f(b, dx=1, fh=(8, 6), bh=(6, 0), wa=-50, lean=7, drop=1, cape=2, wfront=True, orb=1),
            _f(b, lean=5, drop=settle(spec), orb=0.5),
        ]
    if st == 'staff':
        return [
            _f(b, fh=(5, 0), wa=-98, orb=1.2, lean=0, bh=(-2, 6)),
            _f(b, fh=(3, -11), wa=-92, orb=2.0, lean=-8, dy=-1, cape=1, bh=(-5, -6)),
            _f(b, fh=(3, -12), wa=-90, orb=2.6, lean=-10, dy=-2, cape=2, bh=(-6, -9), tilt=-6, charge=True),
            _f(b, fh=(3, -12), wa=-90, orb=3.0, lean=-10, dy=-2, cape=3, bh=(-6, -10), tilt=-6, charge=True),
            # 4 release: staff swept down to point at the target, off hand thrown back
            _f(b, dx=6, fh=(14, -3), wa=-18, orb=3.0, lean=18, ff=(12, 0), drop=3, cape=5, bh=(-9, 1)),
            _f(b, dx=6, fh=(14, -2), wa=-15, orb=2.0, lean=18, ff=(12, 0), drop=3, cape=4, bh=(-8, 3)),
            _f(b, dx=3, fh=(10, 2), wa=-50, orb=1.2, lean=8, ff=(8, 0), drop=1, cape=2),
            _f(b, dx=1, fh=(8, 6), wa=-85, orb=0.6, lean=5),
        ]
    if spec.helm == 'drake' and st in MELEE:
        # dragon breath: rear up, chest swelling, head thrown back -> neck and head thrust forward and down
        # on the release (contact), wings flared, tail lashing for balance
        wa0 = b['wa']
        return [
            _f(b, dx=-1, lean=-4, tilt=-6, fh=(5, 4), wa=wa0 - 10, drop=2, wing=0.5, tail=0.3, cape=1),
            _f(b, dx=-3, lean=-12, tilt=-16, fh=(2, 3), wa=wa0 - 20, drop=3, dy=-1, wing=0.9, tail=0.7, cape=2,
               bf=(-9, 0)),
            _f(b, dx=-4, lean=-15, tilt=-20, fh=(1, 2), wa=wa0 - 24, drop=4, dy=-1, wing=1.0, tail=0.9, cape=3,
               bf=(-10, 0), charge=True),
            _f(b, dx=-4, lean=-15, tilt=-21, fh=(1, 2), wa=wa0 - 24, drop=4, dy=-1, wing=1.0, tail=0.9, cape=3,
               bf=(-10, 0), charge=True),
            # 4 release: head thrust forward, jaws toward the target
            _f(b, dx=5, lean=24, tilt=18, fh=(6, 8), wa=wa0 + 30, drop=6, ff=(13, 0), bf=(-10, 0), wing=1.0,
               tail=-0.5, cape=5, charge=True),
            _f(b, dx=5, lean=24, tilt=16, fh=(6, 8), wa=wa0 + 30, drop=6, ff=(13, 0), bf=(-10, 0), wing=0.9,
               tail=-0.4, cape=4),
            _f(b, dx=3, lean=12, tilt=6, fh=(7, 6), wa=wa0 + 10, drop=3, ff=(10, 0), wing=0.5, tail=0, cape=2),
            _f(b, dx=1, lean=5, fh=b['fh'], wa=wa0, drop=settle(spec), cape=1),
        ]
    if st == 'melee2h':
        # raise the blade overhead, then plunge it point-first into the ground (root / drain magic)
        return [
            _f(b, fh=(6, -2), wa=-95, lean=0, drop=settle(spec, 1.5)),
            _f(b, fh=(5, -11), wa=-88, lean=-6, dy=-1, cape=1, tilt=-4),
            _f(b, fh=(5, -12), wa=-86, lean=-8, dy=-2, cape=2, tilt=-6, charge=True),
            _f(b, fh=(5, -12), wa=-86, lean=-8, dy=-2, cape=3, tilt=-6, charge=True),
            # 4 release: point driven into the earth
            _f(b, dx=4, fh=(11, 0), wa=72, lean=22, drop=7, ff=(12, 0), bf=(-9, 0), cape=5, charge=True),
            _f(b, dx=4, fh=(11, -1), wa=70, lean=22, drop=7, ff=(12, 0), bf=(-9, 0), cape=4),
            _f(b, dx=2, fh=(9, 6), wa=40, lean=10, drop=3, ff=(9, 0), cape=2),
            _f(b, dx=1, fh=b['fh'], wa=b['wa'], lean=5, drop=settle(spec)),
        ]
    if st == 'melee1h':
        # raise the weapon to the sky, then point it at the target (blessing / command)
        return [
            _f(b, fh=(5, 0), wa=-80, lean=0, drop=settle(spec, 1.5), orb=1),
            _f(b, fh=(3, -12), wa=-88, lean=-6, dy=-1, cape=1, tilt=-4, orb=2, bh=(-4, 2)),
            _f(b, fh=(3, -13), wa=-90, lean=-8, dy=-2, cape=2, tilt=-6, orb=2.5, charge=True, bh=(-5, 0)),
            _f(b, fh=(3, -13), wa=-90, lean=-8, dy=-2, cape=3, tilt=-6, orb=3, charge=True, bh=(-5, -1)),
            _f(b, dx=5, fh=(14, -4), wa=-12, lean=16, drop=3, ff=(12, 0), cape=5, orb=3, charge=True, bh=(-8, 4)),
            _f(b, dx=5, fh=(14, -3), wa=-10, lean=16, drop=3, ff=(12, 0), cape=4, orb=2, bh=(-7, 5)),
            _f(b, dx=3, fh=(9, 4), wa=-30, lean=8, drop=1, ff=(9, 0), cape=2),
            _f(b, dx=1, fh=b['fh'], wa=b['wa'], lean=5),
        ]
    if st == 'shield':
        # shield up, weapon raised behind it, then thrust the shield forward
        return [
            _f(b, fh=(8, 4), bh=(1, -4), wa=-90, oa=-4, lean=2, drop=settle(spec, 1.5)),
            _f(b, fh=(9, 0), bh=(0, -13), wa=-88, oa=-8, lean=-6, dy=-1, cape=1, tilt=-4),
            _f(b, fh=(9, -1), bh=(0, -14), wa=-88, oa=-8, lean=-8, dy=-2, cape=2, tilt=-6, charge=True),
            _f(b, fh=(9, -1), bh=(0, -14), wa=-88, oa=-8, lean=-8, dy=-2, cape=3, tilt=-6, charge=True),
            _f(b, dx=6, fh=(14, 3), bh=(4, -10), wa=-70, oa=8, lean=18, drop=4, ff=(13, 0), cape=5),
            _f(b, dx=6, fh=(14, 4), bh=(4, -9), wa=-70, oa=8, lean=18, drop=4, ff=(13, 0), cape=4),
            _f(b, dx=3, fh=(10, 6), bh=(3, 6), wa=-65, lean=8, drop=2, ff=(9, 0), cape=2),
            _f(b, dx=1, lean=5, drop=settle(spec)),
        ]
    if st == 'bow':
        return attack(spec)
    raise ValueError(st)


# ----------------------------------------------------------------- defence
def guard(spec: Spec) -> list[dict]:
    """Shield users: step in front of an ally and plant the shield (contact = planted).
    Everyone else: a braced weapon block."""
    b = base_pose(spec)
    if spec.offhand in SHIELDS:
        return [
            _f(b, dx=3, lean=10, fh=(11, 2), oa=-8, ff=(11, 0), drop=2, cape=3, bh=(-2, -6), wa=-110),
            # 1 planted: low wide stance, shield driven into the ground in front
            _f(b, dx=6, lean=16, fh=(14, 5), oa=2, ff=(14, 0), bf=(-11, 0), drop=8, cape=4, bh=(-1, -8), wa=-105,
               charge=True, tilt=8),
            _f(b, dx=6, lean=16, fh=(14, 5), oa=2, ff=(14, 0), bf=(-11, 0), drop=9, cape=3, bh=(-1, -8), wa=-105,
               tilt=8),
            _f(b, dx=5, lean=13, fh=(13, 6), oa=0, ff=(13, 0), bf=(-10, 0), drop=7, cape=2, bh=(-1, -8), wa=-105),
            _f(b, dx=2, lean=8, fh=(9, 5), ff=(9, 0), drop=2, cape=1),
        ]
    wide = dict(ff=(12, 0), bf=(-11, 0))
    if spec.style == 'bow':
        # bow (or crossbow) thrust out crosswise before the face, crouched behind it
        return [_f(b, fh=(8, 1), wa=-70, drop=3, lean=-2, dx=-1, bh=(4, 0), ff=(9, 0)),
                _f(b, fh=(11, -3), wa=-86, drop=7, lean=6, dx=1, bh=(9, -2), cape=3, tilt=6, **wide),
                _f(b, fh=(11, -3), wa=-86, drop=8, lean=6, dx=1, bh=(9, -2), cape=2, tilt=6, **wide),
                _f(b, fh=(10, -2), wa=-84, drop=6, lean=4, dx=0, bh=(8, -1), cape=1, **wide),
                _f(b, drop=settle(spec))]
    if spec.style == 'staff' and spec.offhand == 'ward':
        # plant the staff upright and raise the open palm: the dome goes up (contact = planted)
        return [_f(b, fh=(8, 4), wa=-88, drop=2, lean=2, dx=1, orb=1.5, bh=(4, -2)),
                _f(b, fh=(9, 8), wa=-90, drop=4, lean=-4, dx=2, orb=3, ff=(10, 0), bf=(-8, 0), bh=(9, -9), cape=3, tilt=-4),
                _f(b, fh=(9, 8), wa=-90, drop=4, lean=-4, dx=2, orb=2.6, ff=(10, 0), bf=(-8, 0), bh=(9, -10), cape=2, tilt=-4),
                _f(b, fh=(9, 8), wa=-90, drop=3, lean=-3, dx=2, orb=2.0, ff=(10, 0), bf=(-8, 0), bh=(8, -9), cape=1),
                _f(b, drop=settle(spec))]
    if spec.style == 'staff':
        # staff held crosswise before the body in both hands, leaning into the blow, orb flaring
        return [_f(b, fh=(9, 2), wa=-60, drop=3, lean=-2, dx=-1, orb=1.5, bh=(4, 4)),
                _f(b, fh=(12, -3), wa=-55, drop=7, lean=6, dx=1, orb=3, bh=(6, 4), cape=3, tilt=6, charge=True, **wide),
                _f(b, fh=(12, -3), wa=-55, drop=8, lean=6, dx=1, orb=2.6, bh=(6, 4), cape=2, tilt=6, **wide),
                _f(b, fh=(11, -2), wa=-58, drop=6, lean=4, dx=0, orb=1.8, bh=(6, 4), cape=1, **wide),
                _f(b, drop=settle(spec))]
    if spec.style == 'melee2h' and spec.weapon in ('scythe', 'halberd', 'spear', 'trident', 'lance'):
        # pole arm: haft braced diagonally across the body like a bar, both hands wide
        return [_f(b, fh=(8, 0), wa=-110, drop=3, lean=0, dx=-1, ff=(9, 0)),
                _f(b, fh=(12, -2), wa=-122, drop=8, lean=8, dx=1, cape=3, tilt=6, charge=True, **wide),
                _f(b, fh=(12, -2), wa=-122, drop=9, lean=8, dx=1, cape=2, tilt=6, **wide),
                _f(b, fh=(11, -1), wa=-118, drop=7, lean=6, dx=0, cape=1, **wide),
                _f(b, fh=b['fh'], wa=b['wa'], drop=settle(spec), lean=3)]
    if spec.style == 'melee2h':
        # big blade / axe / maul stood up before the body as a wall, shoulder pressed behind it
        return [_f(b, fh=(8, 0), wa=-100, drop=3, lean=0, dx=-1, ff=(9, 0)),
                _f(b, fh=(13, 1), wa=-92, drop=8, lean=10, dx=1, cape=3, tilt=8, charge=True, **wide),
                _f(b, fh=(13, 1), wa=-92, drop=9, lean=10, dx=1, cape=2, tilt=8, **wide),
                _f(b, fh=(12, 2), wa=-94, drop=7, lean=8, dx=0, cape=1, **wide),
                _f(b, fh=b['fh'], wa=b['wa'], drop=settle(spec), lean=3)]
    # one-handed: blade raised across the face, off hand bracing the flat, leaning into the blow
    bh = (11, -6) if not spec.offweapon and spec.offhand != 'sigil' else (9, -1)
    return [_f(b, fh=(8, 0), wa=-115, drop=3, lean=0, dx=-1, ff=(9, 0), bh=(4, 2)),
            _f(b, fh=(11, -3), wa=-128, drop=8, lean=8, dx=1, bh=bh, wb=-60, cape=3, tilt=8, charge=True, **wide),
            _f(b, fh=(11, -3), wa=-128, drop=9, lean=8, dx=1, bh=bh, wb=-60, cape=2, tilt=8, **wide),
            _f(b, fh=(10, -2), wa=-124, drop=7, lean=6, dx=0, bh=bh, wb=-62, cape=1, **wide),
            _f(b, fh=(6, 6), wa=-70, drop=settle(spec), lean=3)]


def hit(spec: Spec) -> list[dict]:
    b = base_pose(spec)
    st = spec.style
    # arms fly back on impact; weapon stays in hand
    fling = dict(fh=(b['fh'][0] - 6, b['fh'][1] - 4)) if st != 'shield' else dict(fh=(b['fh'][0] - 3, b['fh'][1] - 2), oa=-14)
    wa = b['wa'] - 30 if st in MELEE else b['wa']
    return [
        _f(b, dx=-4, lean=-16, tilt=-14, cape=-2, drop=2, wa=wa, **fling),
        _f(b, dx=-5, lean=-19, tilt=-12, cape=-3, drop=3, wa=wa - 5, bf=(-8, 0), **fling),
        _f(b, dx=-3, lean=-8, tilt=-4, cape=-1, drop=2),
        _f(b, dx=-1, lean=0, cape=0, drop=settle(spec)),
    ]


def death(spec: Spec) -> list[dict]:
    b = base_pose(spec)
    out = [
        _f(b, dx=-4, lean=-18, tilt=-14, drop=2, fh=(b['fh'][0] - 6, b['fh'][1] - 4)),
        _f(b, dx=-3, lean=-8, tilt=-4, drop=6, fh=(6, 10), wa=20),
        _f(b, dx=-1, lean=10, tilt=10, drop=10, ff=(8, 0), bf=(-9, 0), fh=(7, 12), wa=10),
        _f(b, dx=0, lean=24, tilt=18, drop=12, ff=(9, 0), bf=(-10, 0), fh=(8, 14), wa=80, dropw=True),
        _f(b, dx=1, lean=38, tilt=24, drop=13, ff=(9, 0), bf=(-10, 0), fh=(9, 14), dropw=True, cape=-2),
        _f(b, dx=1, lean=40, tilt=26, drop=13, ff=(9, 0), bf=(-10, 0), fh=(9, 14), dropw=True, cape=-2),
    ]
    if spec.offhand in SHIELDS:   # keep the shield above the floor as the body folds
        for p in out[2:]:
            p['fh'] = (p['fh'][0] + 2, 6)
            p['oa'] = 70
    return out


# ----------------------------------------------------------------- ultimate / win
def ult(spec: Spec) -> list[dict]:
    """Held power stance for the ultimate wind-up: gather, rise, then a trembling hold."""
    b = base_pose(spec)
    st = spec.style
    wide = dict(ff=(11, 0), bf=(-11, 0))
    if st == 'melee1h':
        gather = _f(b, drop=6, lean=12, fh=(2, 8), wa=140, cape=1, **wide)
        hold = dict(drop=3, lean=-6, tilt=-6, fh=(3, -14), wa=-88, bh=(-5, -2), charge=True, **wide)
    elif st == 'melee2h':
        gather = _f(b, drop=6, lean=12, fh=(0, 9), wa=150, cape=1, **wide)
        # blade levelled overhead, point forward: a coiled two-handed guard
        hold = dict(drop=4, lean=-4, tilt=-6, fh=(2, -9), wa=-14, charge=True, **wide)
    elif st == 'shield':
        gather = _f(b, drop=6, lean=12, fh=(8, 6), oa=-6, cape=1, **wide)
        hold = dict(drop=4, lean=-4, tilt=-6, fh=(10, -2), oa=-10, bh=(0, -14), wa=-88, charge=True, **wide)
        if spec.caster:
            gather['orb'] = 1.5
            hold['orb'] = 3
    elif st == 'bow':
        gather = _f(b, drop=6, lean=8, fh=(10, 3), bh=(5, 4), wa=-10, cape=1, **wide)
        hold = dict(drop=3, lean=-10, tilt=-10, fh=(9, -10), bh=(-4, -1), wa=-45, draw=10, arrow=True, charge=True, **wide)
    else:  # staff
        gather = _f(b, drop=6, lean=10, fh=(6, 4), wa=-100, orb=1.5, cape=1, **wide)
        hold = dict(drop=2, dy=-2, lean=-8, tilt=-8, fh=(3, -13), wa=-90, orb=3, bh=(-6, -10), charge=True, **wide)
    rise = _f(b, **{**hold, 'drop': hold['drop'] + 2, 'charge': False, 'cape': 2})
    out = [gather, rise]
    for i in range(4):
        p = _f(b, **hold)
        p['cape'] = 3 + (i % 2) * 2
        p['dx'] = (i % 2) * 0.6           # tremble with power
        if 'orb' in hold:
            p['orb'] = hold['orb'] + (i % 2) * 0.5
        out.append(p)
    return out


def victory(spec: Spec) -> list[dict]:
    """Short loop for the win moment: standing tall on straight legs, chest swelling with each breath."""
    b = base_pose(spec)
    st = spec.style
    out = []
    for i, (bob, cape) in enumerate([(0, 1), (-1, 2), (-1, 3), (0, 2)]):
        if st == 'melee1h':
            p = _f(b, fh=(3, -14 + bob), wa=-84, bh=(-1, 4), lean=-3, tilt=-8, cape=cape)
        elif st == 'melee2h':
            # greatsword resting on the shoulder, chin up, feet set a little wider
            p = _f(b, fh=(4, 0), wa=-150, lean=-4, tilt=-10, cape=cape, ff=(6, 0), bf=(-6, 0),
                   drop=stand_drop(spec, fx=6) if not spec.mount else b['drop'])
        elif st == 'shield':
            p = _f(b, fh=(8, 5), oa=-4, bh=(0, -14 + bob), wa=-86, lean=-3, tilt=-8, cape=cape)
        elif st == 'bow':
            p = _f(b, fh=(4, -14 + bob), wa=-12, bh=(-2, 6), lean=-3, tilt=-8, cape=cape)
        else:
            p = _f(b, fh=(3, -12 + bob), wa=-90, orb=2 + (i % 2), bh=(-5, -8), lean=-4, tilt=-8, cape=cape)
        # the lift is in the chest (the hips stay on straight legs)
        p['breath'] = -bob
        if spec.mount:
            p['dy'] = bob
        out.append(p)
    return out


# ----------------------------------------------------------------- summoning (knights only)
# The summon altar stages a knight kneeling (head bowed, weapon planted or signature item held),
# rising into a proud stance, and plunging from the sky. Weapons are planted by solving for the hand
# height that puts the weapon's tip on the floor, so every weapon length lands on the ground.
def _plant_y(spec: Spec, reach: float, wa: float, drop: float, lean: float, sink: float = 1.0) -> float:
    """hand height (relative to the shoulder) that puts a tip `reach` px along angle `wa` on the floor"""
    import math
    tip = reach * math.sin(math.radians(wa))
    shoulder = -19 + drop - 12.5 * math.cos(math.radians(lean))     # shoulder y relative to the ground line
    return round(sink - tip - shoulder, 1)


def _kneel_hold(spec: Spec, drop=11.0, lean=10.0, tilt=16.0, cape=1.0, impact=False) -> dict:
    """one-knee kneel: back knee on the floor, front shin upright, weapon / item per style"""
    from rig import WLEN
    b = base_pose(spec)
    st = spec.style
    p = _f(b, drop=drop, lean=lean, tilt=tilt, ff=(9, 0), bf=(-14, 0), cape=cape)
    L = WLEN.get(spec.weapon, 15)
    if spec.caster:
        # tablet held upright before the chest, rune mace planted head-down at the side
        p.update(fh=(10, 4 + (2 if impact else 0)), oa=0, bh=(6, _plant_y(spec, 17, 90, drop, lean)), wa=90, wfront=False)
    elif st == 'shield':
        # tower shield planted in front, sword planted point-down behind it
        p.update(fh=(11, _plant_y(spec, 15, 90, drop, lean, 0)), oa=0, bh=(5, _plant_y(spec, L, 90, drop, lean)), wa=90)
    elif st in MELEE:
        wa = 90 if st == 'melee1h' else 84
        y = _plant_y(spec, L, wa, drop, lean, 2 if impact else 1)
        p.update(fh=(8, y), bh=(6, y - 1), wa=wa)
        if spec.offweapon:   # dual blades: both points driven into the floor, crossed
            p.update(bh=(4, y + 1), wb=98)
        if spec.offhand == 'sigil':
            p.update(bh=(-7, 4))
    elif st == 'bow':
        if spec.weapon in GUNS:
            # crossbow resting across the raised knee, bolt pointed at the sky
            p.update(fh=(9, 7), wa=-58, bh=(3, 9))
        else:
            # longbow stood upright on its lower tip, the free hand on the raised knee
            p.update(fh=(9, _plant_y(spec, 13, 90, drop, lean)), wa=0, bh=(4, 9))
    else:  # staff: planted upright, head above the bowed helm
        p.update(fh=(8, _plant_y(spec, 13, 90, drop, lean)), wa=-90, bh=(4, 7), orb=0.4)
    return p


def _proud(spec: Spec, cape=3.0) -> dict:
    """standing tall: weapon raised to the sky (shield / tablet before the body), chin up"""
    b = base_pose(spec)
    st = spec.style
    # on the rest stance's straight legs, shoulders back, chest out
    p = _f(b, lean=-3, tilt=-8, cape=cape, breath=1)
    if spec.caster:
        p.update(fh=(9, 2), oa=-4, bh=(0, -15), wa=-88, orb=2.6, charge=True)
    elif st == 'melee1h':
        p.update(fh=(3, -14), wa=-84, bh=(-2, 4) if not spec.offweapon else (-6, -10), wb=-120, charge=True)
        if spec.offhand == 'sigil':
            p.update(bh=(-9, 1), orb=2)
    elif st == 'melee2h':
        # greatsword raised point-up in both hands before the face
        p.update(fh=(6, -6), wa=-86, charge=True)
    elif st == 'shield':
        p.update(fh=(9, 5), oa=-4, bh=(0, -14), wa=-86, charge=True)
    elif st == 'bow':
        if spec.weapon in GUNS:
            p.update(fh=(9, -3), wa=-42, bh=(-2, 4), arrow=True)
        else:
            p.update(fh=(4, -14), wa=-12, bh=(-2, 6))
    else:
        p.update(fh=(3, -12), wa=-90, orb=3, bh=(-5, -8), charge=True)
    return p


def kneel(spec: Spec) -> list[dict]:
    """0 impact (landing from the sky: deep, weapon driven down) -> 1 settle -> 2/3 kneeling hold"""
    return [
        _kneel_hold(spec, drop=13, lean=22, tilt=22, cape=5, impact=True),
        _kneel_hold(spec, drop=12, lean=15, tilt=19, cape=3),
        _kneel_hold(spec, drop=11, lean=10, tilt=16, cape=1),
        _kneel_hold(spec, drop=11.5, lean=10, tilt=17, cape=1.6),
    ]


def rise(spec: Spec) -> list[dict]:
    """kneel -> head lifts -> push up off the front leg -> up -> stand (legs straighten, feet come together
    into the rest stance) -> proud stance (weapon to the sky, chest out) -> hold -> settle"""
    b = base_pose(spec)
    k = _kneel_hold(spec, drop=11, lean=10, tilt=16, cape=1)
    lift = _kneel_hold(spec, drop=10.5, lean=4, tilt=-4, cape=1.5)
    push = _f(_kneel_hold(spec, drop=8, lean=14, tilt=-2, cape=2.5), bf=(-10, 0), ff=(9, 0))
    up = _f(_kneel_hold(spec, drop=3, lean=6, tilt=-4, cape=3), bf=(-6, 0), ff=(7, 0))
    stand = _f(b, drop=settle(spec, 0.6), lean=1, tilt=-5, cape=3.5)
    proud = _proud(spec, cape=4.5)
    proud2 = _f(proud, cape=3)
    proud3 = _f(proud, cape=2, charge=False)
    # carry the planted weapon up with the body on the way to standing
    for p in (up, stand):
        p['fh'] = (p['fh'][0], p['fh'][1] - 3)
    return [k, lift, push, up, stand, proud, proud2, proud3]


def fall(spec: Spec) -> list[dict]:
    """plunging from the sky: legs tucked, cape streaming, weapon cocked overhead (loops)"""
    b = base_pose(spec)
    st = spec.style
    out = []
    for i, cape in enumerate((5, 7, 6)):
        p = _f(b, lean=6, tilt=6, ff=(6, -7), bf=(-5, -4), cape=cape, dy=0)
        if spec.caster:
            p.update(fh=(10, 6), oa=6, bh=(-2, -14), wa=-100, orb=1.5)
        elif st in MELEE:
            p.update(fh=(-2, -12), wa=-150 if st == 'melee1h' else -140)
            if spec.offweapon:
                p.update(bh=(-6, -10), wb=-160)
        elif st == 'shield':
            p.update(fh=(10, 7), oa=8, bh=(-1, -13), wa=-120)
        elif st == 'bow':
            p.update(fh=(8, 2), wa=-30 if spec.weapon in GUNS else -20, bh=(-3, 6))
        else:
            p.update(fh=(2, -12), wa=-90, orb=2, bh=(-6, -6))
        p['ff'] = (6, -7 + (i == 1))
        out.append(p)
    return out


def _dragon(name, fn):
    """Wings and tail follow the action for dragon-family rigs (no effect on other knights):
    wings fold at rest, spread on leaps / power, wrap forward on guard; the tail lifts on the
    wind-up and sweeps through on contact."""
    WING = {'idle': [0.3, 0.32, 0.36, 0.38, 0.34, 0.3], 'walk': [0.25] * 6, 'hit': [0.7, 0.8, 0.5, 0.35],
            'death': [0.6, 0.4, 0.2, 0.0, 0.0, 0.0], 'victory': [1.0, 0.95, 1.0, 0.95],
            'skill': [0.4, 1.0, 1.0, 0.9, 0.6, 0.5, 0.4, 0.3], 'guard': [0.2, -0.45, -0.45, -0.35, 0.3],
            'attack': [0.6, 0.75, 0.4, 0.35, 0.3, 0.3], 'ult': [0.5, 0.9, 1.0, 1.0, 1.0, 1.0],
            'cast': [0.4, 0.8, 0.95, 1.0, 0.9, 0.8, 0.5, 0.35], 'fall': [1.0, 1.0, 1.0],
            'kneel': [0.6, 0.3, 0.1, 0.1], 'rise': [0.1, 0.1, 0.3, 0.4, 0.5, 1.0, 0.95, 0.9]}
    TAIL = {'idle': [0, 0.05, 0.1, 0.1, 0.05, 0], 'attack': [0.4, 0.6, -0.4, -0.5, -0.1, 0],
            'skill': [0.2, 0.7, 0.9, 0.6, -0.5, -0.4, -0.1, 0], 'guard': [0.1, 0.6, 0.6, 0.5, 0.1],
            'hit': [0.5, 0.6, 0.2, 0], 'ult': [0.3, 0.6, 0.8, 0.9, 0.8, 0.9], 'victory': [0.6, 0.7, 0.6, 0.7]}

    def wrapped(spec):
        out = fn(spec)
        if not (spec.dwings or spec.tail or spec.wings):
            return out
        for i, p in enumerate(out):
            w, t = WING.get(name), TAIL.get(name)
            if w and 'wing' not in p:
                p['wing'] = w[min(i, len(w) - 1)]
            if t and 'tail' not in p:
                p['tail'] = t[min(i, len(t) - 1)]
        return out
    wrapped.__name__ = fn.__name__
    return wrapped


# planted legs may straighten but never stretch: a hip lifted higher than straight legs reach (an authored
# rise onto the toes from the old crouched stance, e.g. dy=-2 while raising a spell) is held at full leg
# length and the remaining lift goes into the chest instead
LEG_MAX = THIGH + SHIN + 0.1
LIFT_MAX = 1.5


def _grounded(fn):
    def wrapped(spec):
        out = fn(spec)
        if spec.mount:
            return out
        for p in out:
            _ground(p)
        return out
    wrapped.__name__ = fn.__name__
    return wrapped


def _ground(p: dict) -> dict:
    lean = math.radians(p['lean'])
    H = HIP_Y - p['drop'] - p['dy']
    Hmax = math.inf
    for s, foot in ((1, p['ff']), (-1, p['bf'])):
        if foot[1] < 0:      # lifted foot: free
            continue
        h = foot[0] - (p['dx'] + s * math.cos(lean))
        if abs(h) >= LEG_MAX:
            continue
        Hmax = min(Hmax, math.sqrt(LEG_MAX ** 2 - h * h) + ANKLE_Y - foot[1] + s * math.sin(lean))
    if H > Hmax + 1e-6:
        ex = H - Hmax
        p['dy'] = p['dy'] + ex
        p['breath'] = p.get('breath', 0.0) + min(LIFT_MAX, ex)
    return p


# ----------------------------------------------------------------- boss moves (boss sheets only)
def _raised(spec: Spec, b: dict) -> dict:
    """weapon / fists / tome lifted high for a slam or a roar"""
    st = spec.style
    if st == 'melee2h':
        return dict(fh=(1, -14), wa=-100)
    if st == 'melee1h':
        return dict(fh=(2, -15), wa=-80, bh=(-4, -14), wb=-110)
    return dict(fh=(4, -12), wa=-90, orb=2.5, bh=(-6, -12))


def _driven(spec: Spec) -> dict:
    """weapon / fists driven down into the ground in front"""
    st = spec.style
    if st == 'melee2h':
        return dict(fh=(9, 8), wa=70)
    if st == 'melee1h':
        return dict(fh=(10, 9), wa=60, bh=(6, 9), wb=70)
    return dict(fh=(9, 6), wa=40, orb=3.5, bh=(4, 8))


def stomp(spec: Spec) -> list[dict]:
    """ground slam: knee up with the weapon raised, a trembling hold through the telegraph, then the foot and
    the weapon come down together (contact 3) with a deep crouch, and a slow recovery"""
    b = base_pose(spec)
    up = _raised(spec, b)
    gather = _f(b, drop=5, lean=8, tilt=4, ff=(7, -6), bf=(-10, 0), cape=1, **{k: v for k, v in up.items() if k != 'orb'})
    lift = _f(b, drop=2, lean=-6, tilt=-6, ff=(9, -13), bf=(-10, 0), cape=2, charge=True, **up)
    hold = _f(lift, dx=0.6, cape=3)
    slam = _f(b, drop=13, lean=18, tilt=12, ff=(13, 0), bf=(-12, 0), cape=5, charge=True, **_driven(spec))
    shake = _f(slam, drop=12, lean=16, dx=0.5, cape=4, charge=False)
    rec = _f(b, drop=7, lean=8, tilt=4, ff=(11, 0), bf=(-11, 0), cape=3, **_driven(spec))
    rec['fh'] = (rec['fh'][0] - 2, rec['fh'][1] - 4)
    back = _f(b, drop=settle(spec, 0.6), lean=2, cape=2)
    return [gather, lift, hold, slam, shake, rec, back]


def roar(spec: Spec) -> list[dict]:
    """roar / war cry: rear back with the chest open and the arms flung wide, hold the bellow (trembling)
    through the telegraph, then lurch forward as the cry is released (contact 3)"""
    b = base_pose(spec)
    st = spec.style
    wide = dict(ff=(12, 0), bf=(-12, 0))
    if st == 'melee2h':
        arms = dict(fh=(-2, -6), wa=-140)
    elif st == 'melee1h':
        arms = dict(fh=(9, -8), wa=-40, bh=(-9, -8), wb=-150)
    else:
        arms = dict(fh=(10, -6), wa=-60, orb=3, bh=(-9, -9))
    draw = _f(b, drop=6, lean=10, tilt=10, cape=1, **wide)
    rear = _f(b, drop=3, lean=-10, tilt=-14, cape=3, breath=1.5, **wide, **arms)
    hold = _f(rear, dx=0.6, cape=4)
    bellow = _f(b, drop=6, lean=12, tilt=-2, cape=6, charge=True, breath=1, **wide, **arms)
    bellow2 = _f(bellow, dx=0.6, cape=5)
    back = _f(b, drop=settle(spec, 0.6), lean=2, cape=2)
    return [draw, rear, hold, bellow, bellow2, back]


ANIMS = {'idle': idle, 'walk': walk, 'attack': attack, 'hit': hit, 'guard': guard, 'death': death,
         'attack2': attack2, 'skill': skill, 'cast': cast, 'ult': ult, 'victory': victory}
# extra rows appended to knight sheets only (enemy / boss sheets keep their layout byte-for-byte)
KNIGHT_ANIMS = {'kneel': kneel, 'rise': rise, 'fall': fall}
# extra rows appended to humanoid boss sheets only (after the shared rows: no existing row moves)
BOSS_EXTRA = {'stomp': stomp, 'roar': roar}
# (walk is authored against the leg lengths and keeps its stride exactly)
ANIMS = {k: _dragon(k, f if k == 'walk' else _grounded(f)) for k, f in ANIMS.items()}
KNIGHT_ANIMS = {k: _dragon(k, _grounded(f)) for k, f in KNIGHT_ANIMS.items()}
BOSS_EXTRA = {k: _dragon(k, _grounded(f)) for k, f in BOSS_EXTRA.items()}
# big humanoid bosses (rig scale >= BOSS_GAIT_S) swap in the heavy gait
BOSS_GAIT_S = 1.4
BOSS_ANIMS = {'walk': _dragon('walk', walk_heavy)}
# walk fps is only the default: the battle scene drives the walk cadence from the unit's ground speed
FPS = {'idle': 6, 'walk': 12, 'attack': 12, 'hit': 12, 'guard': 10, 'death': 8,
       'attack2': 12, 'skill': 12, 'cast': 12, 'ult': 8, 'victory': 6, 'kneel': 10, 'rise': 8, 'fall': 10,
       'stomp': 10, 'roar': 10, 'howl': 10, 'charge': 10}
# frame on which the action lands (see module doc)
CONTACT = {'attack': 2, 'attack2': 2, 'skill': 4, 'cast': 4, 'guard': 1, 'stomp': 3, 'roar': 3}
# airborne frames (the scene lifts the sprite while these play)
AIR = {'skill': [1, 2, 3]}


def contact_for(name: str, spec: Spec) -> int | None:
    if name == 'skill' and spec.style == 'bow':
        return 4
    if name == 'cast' and spec.style == 'bow':
        return CONTACT['attack']
    return CONTACT.get(name)


def air_for(name: str, spec: Spec) -> list[int]:
    if name == 'skill' and (spec.style in ('bow', 'staff') or spec.caster):
        return []
    return AIR.get(name, [])
