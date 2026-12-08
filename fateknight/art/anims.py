"""Animation key poses per weapon style. Each function returns a list of pose dicts."""
from __future__ import annotations

from rig import base_pose, Spec


def _f(base: dict, **kw) -> dict:
    p = dict(base)
    p.update(kw)
    return p


def idle(spec: Spec) -> list[dict]:
    b = base_pose(spec)
    bob = [0, 0, 1, 1, 1, 0]
    sway = [0, 1, 2, 2, 1, 0]
    out = []
    for i in range(6):
        out.append(_f(b, dy=bob[i], cape=sway[i] * 0.7, wa=b['wa'] + (bob[i] * 2 if spec.style != 'staff' else 0),
                      orb=0.3 * sway[i] if spec.style == 'staff' else 0))
    return out


def walk(spec: Spec) -> list[dict]:
    b = base_pose(spec)
    feet = [((7, 0), (-5, 0)), ((3, -1), (-2, 0)), ((-1, 0), (2, -2)), ((-5, 0), (7, 0)), ((-2, 0), (3, -1)), ((2, -2), (-1, 0))]
    bob = [0, -1, 0, 0, -1, 0]
    out = []
    for i, (ff, bf) in enumerate(feet):
        out.append(_f(b, ff=ff, bf=bf, dy=bob[i], lean=8, cape=2 + (i % 3)))
    return out


def attack(spec: Spec) -> list[dict]:
    b = base_pose(spec)
    st = spec.style
    if st in ('melee1h', 'melee2h'):
        two = st == 'melee2h'
        return [
            _f(b, dx=-2, lean=-4, fh=(-3, -10), wa=-140, cape=1),
            _f(b, dx=-3, lean=-7, fh=(-5, -12), wa=-165, cape=2, drop=1),
            _f(b, dx=7, lean=16, fh=(11, 1), wa=25, ff=(12, 0), bf=(-6, 0), cape=4, drop=2),
            _f(b, dx=8, lean=18, fh=(11, 4), wa=50 if not two else 40, ff=(12, 0), bf=(-6, 0), cape=5, drop=2),
            _f(b, dx=4, lean=10, fh=(9, 6), wa=10, ff=(9, 0), cape=3, drop=1),
            _f(b, dx=1, lean=6, fh=(6, 9), wa=-35, cape=1),
        ]
    if st == 'shield':
        return [
            _f(b, dx=-2, lean=-6, fh=(3, 8), oa=-8, cape=1, drop=1),
            _f(b, dx=-3, lean=-8, fh=(1, 9), oa=-12, cape=2, drop=2),
            _f(b, dx=8, lean=18, fh=(12, 5), oa=6, ff=(12, 0), cape=4, drop=2),
            _f(b, dx=9, lean=20, fh=(13, 5), oa=8, ff=(13, 0), cape=5, drop=2),
            _f(b, dx=4, lean=10, fh=(9, 6), oa=2, ff=(9, 0), cape=3, drop=1),
            _f(b, dx=1, lean=6, fh=(8, 7), cape=1),
        ]
    if st == 'bow':
        aim = -4
        return [
            _f(b, fh=(11, 1), bh=(6, 2), wa=aim, lean=2),
            _f(b, fh=(12, 0), bh=(2, 1), wa=aim, draw=4, arrow=True, lean=0),
            _f(b, fh=(12, 0), bh=(-2, 1), wa=aim, draw=8, arrow=True, lean=-2, dx=-1),
            _f(b, fh=(12, 0), bh=(-6, -2), wa=aim, draw=0, lean=-3, dx=-2, cape=2),
            _f(b, fh=(10, 3), bh=(-3, 6), wa=20, lean=0, dx=-1, cape=1),
            _f(b, fh=(7, 8), bh=(-1, 10), wa=45, lean=3),
        ]
    if st == 'staff':
        return [
            _f(b, fh=(5, 2), wa=-100, orb=1, lean=0),
            _f(b, fh=(3, -8), wa=-95, orb=1.6, lean=-6, dy=-1, cape=1),
            _f(b, fh=(3, -9), wa=-92, orb=2.2, lean=-8, dy=-1, cape=2),
            _f(b, dx=5, fh=(11, -3), wa=-30, orb=2.4, lean=12, ff=(10, 0), cape=4),
            _f(b, dx=3, fh=(10, 1), wa=-50, orb=1.2, lean=8, ff=(8, 0), cape=2),
            _f(b, dx=1, fh=(8, 6), wa=-85, orb=0.6, lean=5),
        ]
    raise ValueError(st)


def hit(spec: Spec) -> list[dict]:
    b = base_pose(spec)
    return [
        _f(b, dx=-3, lean=-12, tilt=-8, cape=-1, drop=1),
        _f(b, dx=-4, lean=-15, tilt=-10, cape=-2, drop=2),
        _f(b, dx=-2, lean=-6, tilt=-4, cape=0, drop=1),
        _f(b, dx=-1, lean=0, cape=0),
    ]


def guard(spec: Spec) -> list[dict]:
    b = base_pose(spec)
    if spec.offhand:
        return [_f(b, fh=(9, 4), oa=0, drop=2, lean=8), _f(b, fh=(10, 3), oa=-4, drop=3, lean=10, dx=-1),
                _f(b, fh=(10, 3), oa=-4, drop=3, lean=10, dx=-1), _f(b, fh=(8, 6), drop=1, lean=6)]
    return [_f(b, fh=(6, 1), wa=-100, drop=2, lean=2), _f(b, fh=(6, 0), wa=-105, drop=3, lean=0, dx=-1),
            _f(b, fh=(6, 0), wa=-105, drop=3, lean=0, dx=-1), _f(b, fh=(6, 6), wa=-70, drop=1, lean=3)]


def death(spec: Spec) -> list[dict]:
    b = base_pose(spec)
    return [
        _f(b, dx=-3, lean=-14, tilt=-10, drop=1),
        _f(b, dx=-3, lean=-8, tilt=-4, drop=5, fh=(6, 12), wa=30),
        _f(b, dx=-1, lean=10, tilt=10, drop=9, ff=(8, 0), bf=(-9, 0), fh=(7, 13), wa=70),
        _f(b, dx=0, lean=24, tilt=18, drop=12, ff=(9, 0), bf=(-10, 0), fh=(8, 14), wa=80, dropw=True),
        _f(b, dx=1, lean=38, tilt=24, drop=13, ff=(9, 0), bf=(-10, 0), fh=(9, 14), dropw=True, cape=-2),
        _f(b, dx=1, lean=40, tilt=26, drop=13, ff=(9, 0), bf=(-10, 0), fh=(9, 14), dropw=True, cape=-2),
    ]


ANIMS = {'idle': idle, 'walk': walk, 'attack': attack, 'hit': hit, 'guard': guard, 'death': death}
FPS = {'idle': 6, 'walk': 10, 'attack': 12, 'hit': 12, 'guard': 10, 'death': 8}
