"""Draws the eggs: assets/eggs.png with eggs.json (14 kinds, 6 pictures each, the same from all 8 sides, packed by pack_sprites.py), and the 20
pictures for the bag that came with them (4 lures, 14 eggs, 2 lamps), which pack_icons.py puts at the end of the strip.
    python3 tools/bake_eggs.py [preview folder]      (needs numpy, pillow)
Pictures of a kind: 0 whole, 1 a first crack, 2 cracks everywhere with light in them, 3 the lower half standing open, 4 the upper half, lying, 5 whole and
glowing. Same light, tones and lines as bake_goods.py. A kind paints itself once, on the whole shell; the halves are cut out of that."""
import json, math, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image
from bake_goods import Pic, hexa, grow, bend, loop, both, spark, sin, cos, TAU, RED, GOLD, CREAM

HERE = os.path.dirname(os.path.abspath(__file__)); W, H, BASE = 40, 48, 42
UP, DOWN, WIDE = 17.0, 11.4, 11.0        # from its widest place: how high, how deep, how wide
TIP = math.radians(27); D = lambda a: a * math.pi / 180

class Egg(Pic):
    """a sheet with an egg on it. X, Y = pixels of the egg itself (0, 0 = middle of its widest place), also when it is tilted or made smaller;
    q = the points of its surface as seen from the camera, 27 degrees above: x to the right, y up, z to the viewer; lat, lon = where that is on the shell"""
    def __init__(s, w=W, h=H, cx=20, cy=None, k=1, a=0):
        super().__init__(w, h); s.o = (cx, cy if cy is not None else BASE - DOWN - .6); s.k, s.t = k, a; dx, dy = (s.x - s.o[0]) / k, (s.y - s.o[1]) / k; s.X, s.Y = dx * cos(a) + dy * sin(a), dy * cos(a) - dx * sin(a)
        v = s.Y / np.where(s.Y < 0, UP, DOWN); s.half = WIDE * (1 + .16 * np.where(s.Y < 0, v, 0)); u = s.X / s.half; d = u * u + v * v; z = np.sqrt(np.clip(1 - d, 0, 1)); s.shell = d < 1
        s.l = s.lit(u * cos(a) - v * sin(a), u * sin(a) + v * cos(a), z); up, front = -v * cos(TIP) + z * sin(TIP), v * sin(TIP) + z * cos(TIP); s.q = np.stack([u, up, front]); s.lat = np.arcsin(np.clip(up, -1, 1)); s.lon = np.arctan2(u, front); s.d = d
    def lay(s, shape, r, *k, **q): return super().lay(shape, '000000' + r[1:] if r[:2] == '0 ' else r, *k, **q)      # 0 = no line, so no colour for it
    def at(s, x, y): return s.o[0] + s.k * (x * cos(s.t) - y * sin(s.t)), s.o[1] + s.k * (x * sin(s.t) + y * cos(s.t))
    def bar(s, pts, r, bent=0): p = [s.at(*q) for q in pts]; return s.tube(bend(p, bent) if bent else p, [i * s.k for i in r] if hasattr(r, '__len__') else r * s.k)
    def lump(s, x, y, rx, ry=None, a=0): return s.ball(*s.at(x, y), rx * s.k, (ry or rx) * s.k, a + s.t)
    def face(s, pts, r=0): return s.poly([s.at(*q) for q in pts], r * s.k)
    def coat(s, r, more=0): s.lay((s.shell, s.l), r, more=more)
    def paint(s, m, r, more=0): s.lay((m & s.shell, s.l + more), r, False)          # on the shell, in its light
    def stones(s, pts):
        """the shell in plates round these points (lon, lat): which plate, and how far from its edge"""
        c = np.array([(sin(D(a)) * cos(D(b)), sin(D(b)), cos(D(a)) * cos(D(b))) for a, b in pts]); d = np.tensordot(c, s.q, 1); o = np.sort(d, 0); return d.argmax(0), (o[-1] - o[-2])
    def scales(s, rows, cols):
        """overlapping scales: how far down on its scale a point is (0 top .. 1 tip), whether it lies on the edge, and a number for the scale"""
        t = (math.pi / 2 - s.lat) / math.pi * rows; j = np.floor(t); f = t - j; g = s.lon / TAU * cols; dx = (g + j * .5) % 1 - .5; low = .42 + .58 * np.sqrt(np.clip(1 - (dx * 2) ** 2, 0, 1)); over = f > low; dx2 = (g + (j + 1) * .5) % 1 - .5
        return np.where(over, f * .5, .3 + f * .7), (~over) & (low - f < .24) | over & (f - low < .02), np.where(over, j + 1, j) * 7 + np.floor(np.where(over, g + (j + 1) * .5, g + j * .5)), np.where(over, np.abs(dx2), np.abs(dx))

# ---- the fourteen shells
def slime(p):
    J = '163a78 2870c8 48a4f0 84d8ff d4f8ff'; q = loop([(-12.6, 11.2), (-9, 8.4), (0, 8), (9, 8.4), (12.8, 11), (9, 12.8), (0, 13.2), (-9, 12.8)]); p.lay(p.face(q, 3), J, more=.06)
    p.coat(J); p.paint(p.d > .80, '0 2870c8 48a4f0 84d8ff', .10); p.paint((p.Y > 3.6) & (p.d < .72), '0 48a4f0 84d8ff a8ecff', .16)       # light comes through from behind
    b = both(p.lump(.6, 2.4, 5.2, 4), p.bar([(.6, 0), (1.4, -2.4), (.6, -4.6)], (2.6, 1.2, .4))); p.lay((b[0], np.where(p.X + p.Y < 0, 2, 1)), '0 1c58ac 2c78cc', False)     # somebody is in there already
    for x in (-1.6, 2.4): p.lay((p.lump(x, 2.4, .9, 1.4)[0], 1), '0 d4f8ff', False)
    for x, y, r in ((-6, -3.4, 1.7), (5, -8.4, 1.4), (7.4, 5.6, 1.4), (-6.6, 6.4, 1.1)): p.lay((p.lump(x, y, r)[0], 1), '0 b8f0ff', False); p.lay((p.lump(x + .3, y + .3, r * .55)[0], 1), '0 48a4f0', False)
    p.lay((p.bar([(-6.4, -7.4), (-3.6, -12)], 1.15)[0], 1), '0 ffffff', False)
def boar(p):
    p.coat('2e1a1e 5a3428 885232 b47a48 dcac6c'); w = np.abs(np.abs(p.lon) - .92 - .06 * np.sin(p.lat * 5)); p.paint((w < .16) & (p.lat > -.5) & (p.lat < 1.2), '0 3c221e 5c3626 7a4a30')
    p.paint((np.abs(p.lon) < .13 + .05 * np.sin(p.lat * 7)) & (p.lat > .25), '0 3c221e 5c3626 7a4a30'); p.paint(p.lat < -.42 + .10 * np.sin(p.lon * 9), '0 a07048 cc9c68 f0cc94')
    p.lay(p.lump(0, 3.6, 3.3, 2.5), '5c2a30 a85c58 dc8c7c f8b8a0 ffdcc4', more=.06); p.lay((p.lump(-1.3, 3.7, .7, 1.1)[0] | p.lump(1.3, 3.7, .7, 1.1)[0], 1), '0 5c2a30', False)
    for s in (-1, 1): p.lay(p.bar([(s * 4.4, 6), (s * 7.2, 5.2), (s * 8.4, 1.6), (s * 6.6, -2.4)], (1.4, 1.7, 1.4, .3), 5), CREAM, more=.05)
    for x, y in ((-3, -19), (3, -18.8), (0, -20.8)): p.lay(p.bar([(x * .4, -15.4), (x, y)], (1.8, .3)), '180f16 2c1c22 46302e 664a3e')
def crab(p):
    i, e = p.stones([(0, 62), (-52, 36), (4, 26), (56, 34), (-28, 0), (30, 2), (-78, 4), (80, 2), (0, -28), (-52, -32), (54, -30), (-20, -66), (24, -66), (180, 40)]); S = '241c3c 4c4668 706c8c 9c9ab4 d0d0de'
    p.coat(S); p.paint(p.shell, S, np.array([.06, -.05, .02, -.02, -.04, .05, .02, -.06, .04, 0, -.05, .03, -.03, 0])[i] + np.clip(e, 0, .22) * .5 - .05); p.paint(e < .055, '0 3a3254 4c4668')
    for x, y, b, c in ((-9.6, -5.4, -13.6, -7.6), (9.6, -5.4, 13.6, -7.6), (-10.6, 1, -14.4, 1.6), (10.6, 1, 14.4, 1.6), (-5.2, -13.6, -7.4, -17.4), (5.2, -13.6, 7.4, -17.4)): p.lay(p.bar([(x, y), (b, c)], (1.9, .4)), '5c1418 a02c24 e05a34 ff9a5c ffd4a0')
    p.paint((np.hypot(p.X + 5.6, p.Y - 3) < 1.6) | (np.hypot(p.X - 6, p.Y + 1.4) < 1.3) | (np.hypot(p.X - 1, p.Y - 7.4) < 1.4), '0 a02c24 e05a34 ff9a5c')
def shroom(p):
    p.coat('5a4038 b08e78 dcc4a4 f6e8cc fffaec'); p.paint((p.lon * 7 % 1 < .2) & (p.lat < .04), '0 b08e78 c8ac90 dcc4a4'); hang = lambda o: p.Y < -.6 + o + 3.2 * np.sqrt(np.clip(1 - (p.X / 13.4) ** 2, 0, 1)); w = 13.6 * np.sqrt(np.clip(1 - np.clip((p.Y + 1) / -17, 0, 1) ** 2.1, 0, 1)); C = '4c0c24 981c34 d83a38 f86c50 ffb898'
    p.paint(hang(1.8), '0 8c6a5c b08e78 c8ac90'); cap = (np.abs(p.X) < w) & hang(0); u, v = p.X / 13.6, (p.Y + 1) / 17.6; l = p.lit(u, v, np.sqrt(np.clip(1 - u * u - v * v, 0, 1))); p.lay((cap, l), C)
    for x, y, a, b in ((-1.4, -9.2, 3.1, 2.7), (-8.6, -3.8, 2, 2.4), (6.4, -5, 2.6, 2.4), (6, -12.6, 1.9, 1.5), (-6.4, -13, 1.7, 1.4), (.4, -.6, 2, 1.4), (12.4, -.4, 1.3, 1.7)): p.lay(p.lump(x, y, a, b), '981c34 d8b89c f6e8cc fffaec', False, .08, cap)
    for s in (-1, 1): p.lay((p.bar([(s * 3, 5), (s * 3, 6.6)], .7)[0], 1), '0 5a3028', False)
def cactus(p):
    p.coat('14402c 226638 3a9244 6cbc50 b4e47c'); r = np.abs((p.lon / TAU * 11 + .5) % 1 - .5); p.paint(r > .36, '0 1a5434 2a743c 429848'); p.paint(r < .10, '0 3a9244 6cbc50 a0dc6c d4f49c', .05)
    for a, b in ((-98, 30), (-98, -14), (98, 30), (98, -14), (-65, 58), (65, 58), (-33, 44), (-33, 6), (-33, -30), (0, 24), (0, -14), (33, 44), (33, 6), (33, -30), (-65, 22), (-65, -16), (65, 22), (65, -16)):
        x, y, z = sin(D(a)) * cos(D(b)), sin(D(b)), cos(D(a)) * cos(D(b)); up = y * cos(TIP) - z * sin(TIP); Y = -up * (UP if up > 0 else DOWN); X = x * WIDE * (1 + .16 * min(0, Y / UP)); o = 1 if abs(a) > 60 else 0
        if o: p.lay((p.bar([(X * .96, Y), (X * 1.24, Y * 1.06 - 1.2)], .55)[0], 1), '3c5a2c fff4cc', True)
        else: p.lay((p.bar([(X, Y + .8), (X, Y - 1.4)], .5)[0] | p.bar([(X - 1.2, Y - .4), (X + 1.2, Y - .4)], .5)[0], 1), '0 fff4cc', False)
    for a in (-1.35, 1.35, -.7, .7, 0): p.lay(p.lump(4.8 * sin(a), -16.4 - 3.6 * cos(a), 2, 3.1, a), '8a1838 e84464 ff7c88 ffc0b8')
    p.lay(p.lump(0, -16.4, 1.9, 1.5), '8a5a14 ffd45c fff0a0')
def wolf(p):
    F = '46527c 8296bc b4c8e0 e0ecf8 ffffff'; p.coat(F); f = np.abs((p.lon * 3.4 + 40) % 1 - .5)
    for b in (.62, -.44): p.paint((p.lat > b + f * .34) & (p.lat < b + .16 + f * .34), '0 6c80aa 98aed0 c4d6ea')
    for s in (-1, 1): p.lay(p.face([(s * 2.6, -14.4), (s * 7.4, -20.6), (s * 9, -10.4)], 2.4), F); p.lay((p.face([(s * 5, -14.6), (s * 7, -17.8), (s * 7.6, -12.6)])[0], 1), '0 f0bcb8', False)
    B = '1c4c94 2c74c8 48a8ec 90dcff'
    p.lay(p.face(loop([(0, -1), (2.6, .2), (4, 3.2), (2.6, 5), (0, 4.4), (-2.6, 5), (-4, 3.2), (-2.6, .2)], 4), 2.4), B, False)
    for x, y, a in ((-5.4, -1.6, -.4), (-2.1, -4.8, -.1), (2.1, -4.8, .1), (5.4, -1.6, .4)): p.lay(p.lump(x, y, 1.35, 1.9, a), B, False)
    p.lay((p.lump(-1.2, 1, .9, .7)[0] | p.lump(-2.5, -5.4, .7)[0], 1), '0 e8fcff', False)
def frost(p):
    I = '1c4478 3478bc 68b0e4 a8e0fa ffffff'
    for x, y, a, w, h in ((-8, 10, -.42, 2.3, 15), (8.4, 10, .38, 2.3, 13.4), (-9.6, 11, -.95, 2, 8.6), (10, 11, .92, 2, 7.8)): q = lambda i, j: (x + i * cos(a) - j * sin(a), y + i * sin(a) + j * cos(a)); m = p.lay(p.face([q(-w, 1), q(-w, 2.4 - h), q(0, -h), q(w, 2.4 - h), q(w, 1)]), I); p.lay((m, 2), I, False); p.lay((p.face([q(-w, 1), q(-w, 2.4 - h), q(0, -h), q(0, 1)])[0], 4 if x < 0 else 3), I, False, only=m)
    p.lay(p.face(loop([(-14.6, 11.6), (-10, 9), (0, 8.6), (10, 9.2), (14.8, 11.4), (9, 13), (0, 13.4), (-9, 13)]), 2), '5478ac 98b8dc c8e0f4 ecf8ff ffffff', more=.10)      # snow it stands in
    p.coat(I); P = [(0, 78), (-62, 46), (4, 42), (66, 40), (-36, 12), (24, 8), (-92, 6), (84, 4), (-6, -20), (48, -26), (-58, -28), (0, -60), (180, 20)]; i, e = p.stones(P); tone = np.array([4, 4, 3, 2, 3, 2, 3, 1, 2, 1, 2, 1, 1])[i]
    p.lay((p.shell, tone), I, False); p.paint((e < .045) & (p.X + p.Y < 9), '0 ffffff'); p.paint((e < .045) & (p.X + p.Y >= 9), '0 a8e0fa'); g = p.X * .8 + p.Y * .6; p.paint((np.abs(g + 6.6) < 1) & (e > .07) & (i == 4), '0 ffffff'); p.paint((np.abs(g - 1.4) < .9) & (e > .07) & (i == 5), '0 a8e0fa')
    for x, h in ((-3.8, 4.4), (3.6, 4), (0, 6.8)): q = [(x - 2, -14.2), (x * 1.3 - 1.7, -15 - h * .5), (x * 1.5, -15 - h), (x * 1.3 + 1.7, -15 - h * .5), (x + 2, -14.2)]; m = p.lay(p.face(q), I); p.lay((m, 2), I, False); p.lay((p.face([q[0], q[1], q[2], (x, -14.2)])[0], 4), I, False)
def salamander(p):
    p.coat('100a14 241c2a 3a303e 5a4c5a 8a7c86'); i, e = p.stones([(-8, 70), (-62, 44), (12, 34), (66, 40), (-30, 10), (34, 0), (-84, 0), (88, -2), (-4, -24), (-52, -30), (58, -36), (6, -62), (180, 40)]); p.paint(p.shell, '100a14 241c2a 3a303e 5a4c5a 8a7c86', np.clip(e, 0, .3) * .5 - .08)
    p.paint(e < .11, '0 a02410 d8400c'); p.paint(e < .062, '0 ff7c1c ffa02c'); p.paint((e < .034) & (p.lat < .55), '0 ffd45c ffec98')
    for x, h, k in ((-3.6, 5, 1), (3.8, 5.6, -1), (0, 8.4, 1)): p.lay(p.bar([(x, -14.6), (x + k * 1.2, -15 - h * .5), (x - k * .5, -15 - h)], (2.2, 1.6, .3), 5), '8a1c08 e8501c ff9428 ffd25a fff4b4')
def imp(p):
    p.coat('4c0c18 981c20 d83c24 f87038 ffb070'); p.paint(p.lat < -.30 + .22 * np.abs((p.lon * 2.2 + 40) % 1 - .5) * 2, '0 6c1220 8c1a24 ac2c28'); H = '14101c 2c2230 4a3c50 726a7c aea8b2'
    for s in (-1, 1): p.lay(p.bar([(s * 5.6, -12), (s * 9, -14.8), (s * 9.8, -18.6), (s * 7.4, -22)], (2.7, 2.2, 1.4, .3), 5), H)
    for s in (-1, 1): p.lay((p.face([(s * 1.4, -.6), (s * 6.6, -4), (s * 5.4, .8), (s * 3, 1.4)])[0], np.where(p.Y < -.6, 2, 1)), '4c0c18 ffc43c fff4b4', False)
    p.lay((p.bar([(-3, 4.4), (-1, 5.6), (1, 5.6), (3, 4.4)], .6)[0], 1), '0 4c0c18', False); p.lay((p.lump(-2.4, 5.7, .6, .9)[0] | p.lump(2.4, 5.7, .6, .9)[0], 1), '0 fff4e0', False)
    p.lay(p.bar([(8.6, 9.8), (13, 9.6), (15, 5.4), (13.4, 1.4)], (1.3, 1.1, .9, .8), 5), '4c0c18 981c20 d83c24 f87038'); p.lay(p.face([(13.4, -3.4), (16, 1.6), (13.4, .8), (11, 2)], 1.5), H)
def ghost(p):
    G = '4c4678 8c86c4 b4b2e4 dcdcf8 ffffff'
    p.lay(p.bar([(1.6, -14.6), (2.6, -18), (-.6, -20.6), (-4, -19.4)], (3, 2.2, 1.3, .3), 5), G); p.coat(G); w = np.sin(p.lon * 2.6 + p.lat * 5 + .6) + .6 * np.sin(p.lon * 5 - p.lat * 3); p.paint((w > .78) & (np.abs(p.lon) > .55), '0 a4a2d8 c8c8f0 ecf0ff', .05); p.paint((w < -.95), '0 7c78b8 a09cd4 c0c0ec')
    for s in (-1, 1): p.lay((p.lump(s * 3.7, -4.6, 2.1, 3, s * .16)[0], 1), '0 3a3468', False); p.lay((p.lump(s * 3.6, -3.8, .9, 1.2)[0], 1), '0 9cf0f8', False)
    p.lay((p.lump(0, 2.6, 1.9, 2.6)[0], 1), '0 3a3468', False); p.lay((p.lump(0, 4, 1, 1)[0], 1), '0 6c68a8', False)
    p.lay(p.bar([(-10.4, -3.4), (-13, -1), (-12.4, 3.4), (-8, 7), (-1, 9.2), (6.4, 9.6), (11, 7.8), (13.6, 8.6), (15, 6.4)], (.4, 1, 1.5, 1.8, 1.8, 1.7, 1.4, .9, .4), 5), G, more=.12)      # mist winds round it
def steed(p):
    K = '060e16 0e222c 163c44 226064 3c948c'; p.coat(K); f, e, n, a = p.scales(6.2, 10); p.paint(p.shell, K, f * .30 - .20); p.paint(e, '0 1c4c50 2c7874 58b8a8 a8f0dc', .03); G = '4a2c14 a8641c e0a030 ffd45c fff6c0'
    b = np.abs(p.lat + .34); p.paint(b < .19, '0 060e16 0e222c'); p.paint(b < .13, '0 a8641c e0a030 ffd45c fff6c0', .08)
    p.paint((np.abs(p.lat + .34) < .055) & (p.lon * 4 % 1 < .45), '0 187080 2ab0a8 72e4c8'); g = p.lump(0, -2.6, 3.2, 3.9); p.lay(g, G, more=.06); p.lay(p.lump(0, -2.6, 2, 2.6), '0c4a50 187080 2ab0a8 72e4c8 dcfff0', more=.08)
    for s in (-1, 1): p.lay(p.bar([(s * 3.2, -14.2), (s * 6, -16.8), (s * 7, -21.4)], (1.6, 1.3, .6), 4), G, more=.05); p.lay(p.bar([(s * 5.8, -16.8), (s * 9.8, -18.4)], (1.2, .5)), G, more=.05); p.lay(p.bar([(s * 3.8, -4.4), (s * 6.4, -6.4), (s * 7.8, -4.2)], (.8, .8, .3), 4), G, more=.04, only=p.shell)
def elephant(p):
    E_ = '302c38 5c5866 86828c b0aca8 dcd8cc'; p.coat(E_); w = np.abs(np.sin(p.lat * 11 + np.sin(p.lon * 3) * .8)); p.paint((w < .15) & (p.lat < .3), '0 5c5866 74707a 98949a'); R_, G = '4a0c1c 8c1a2c c42c34 e85444 ff9478', '4a2c14 a8641c e0a030 ffd45c fff6c0'
    c = (p.lon / TAU * 7 + .5) % 1 - .5; t = np.abs(c) * 2; hem = .02 + .50 * t ** 1.2; gold = '0 b87420 e8a830 ffd45c fff6c0'; p.paint(p.lat > hem - .22, '0 2c2834 46424e 5c5866'); p.paint(p.lat > hem - .16, gold, .05); p.paint(p.lat > hem + .02, R_)          # a cloth with pointed ends, as on a war elephant
    r = np.abs(c) * 2.6 + np.abs(p.lat - .46) * 2.2; p.paint(r < .52, gold, .08); p.paint(r < .20, '0 187080 2ab0a8 72e4c8'); p.paint(np.abs(p.lat - .86) < .10, gold, .05); p.paint((np.abs(p.lat - .86) < .04) & (p.lon * 4 % 1 < .4), '0 2a6c40 46a04a')
    for y, a, b in ((-15.2, 3.8, 2), (-17.6, 2.6, 1.7), (-20, 1.5, 1.5)): p.lay(p.lump(0, y, a, b), G, more=.04)
    p.lay(p.bar([(0, -20.6), (0, -23.4)], (.9, .3)), G, more=.06)
def dragon(p):
    C = '3c0814 7c1220 b82430 e8483c ff8c5c'
    for s in (-1, 1):      # small wings, still folded
        T = [(s * 8.6, -1), (s * 13.4, -11.4), (s * 15.6, -5.6), (s * 14.4, -4), (s * 15.2, -.4), (s * 13.2, .6), (s * 13, 4), (s * 9, 4)]; p.lay(p.face(T, 1.6), '4a1408 a83818 e06c28 ffa444 ffd890'); p.lay(p.bar([(s * 9, 1), (s * 13.4, -11.4)], (1.2, .7)), C); p.lay((p.bar([(s * 10, 1), (s * 14.6, -4.6)], .5)[0] | p.bar([(s * 10, 2), (s * 13.6, .4)], .5)[0], 1), '0 a83818', False)
    p.coat(C); f, e, n, a = p.scales(5.0, 8); p.paint(p.shell, C, f * .44 - .30); p.paint(e, '0 a83018 e87c30 ffb850 ffe08c', .05); H = '4a3020 a87c4c dcb880 f8e4b4 fffbe4'
    for x, y, h, w in ((-5, -12.6, 4.6, 1.9), (5, -12.6, 4.6, 1.9), (0, -14.6, 7.6, 2.4)): p.lay(p.bar([(x, y), (x * 1.2, y - h * .5), (x * 1.5, y - h)], (w, w * .74, .3), 4), H, more=.04)
def mare(p):
    V = '140c28 2a1c4c 443474 5e54a4 a094d8'; F = '14286c 2458c8 4898f4 98dcff ecfcff'
    for s in (-1, 1): p.lay(p.bar([(s * 7.6, 7.6), (s * 12.6, 3.4), (s * 11.6, -2.6), (s * 14.8, -8.4 + s)], (2.6, 2.6, 1.7, .2), 6), F, more=.06); p.lay(p.bar([(s * 10, 6.8), (s * 14.2, 3.4), (s * 15.6, -.6)], (1.5, 1.3, .2), 5), F, more=.06)
    p.coat(V); n = np.interp((p.lon / TAU * 9) % 1, (0, .3, .5, .62, 1), (0, .55, 1, .4, 0)); g = p.lat + .34 - .52 * n; p.paint(g < .09, '0 2458c8 3474dc'); p.paint(g < -.06, '0 4898f4 70bcfa'); p.paint(g < -.24, '0 98dcff ecfcff')                     # it burns from below
    m = p.lump(0, -6, 4.6, 4.6)[0] & ~p.lump(1.9, -7.2, 3.9, 3.9)[0]; p.lay((m, 1), '0 a8d4ff', False); p.lay((m & (p.X + p.Y < -7), 1), '0 ecfcff', False)
    for x, y in ((6.4, -9.4), (-6.8, -10), (6.4, -3)): p.lay((p.lump(x, y, .8)[0], 1), '0 a8d4ff', False)
    for x, h, k in ((-4.6, 4.6, -1), (4.6, 5.4, -1), (0, 8.6, 1)): p.lay(p.bar([(x, -13.4 - (x == 0)), (x + k * 1.6, -14.4 - h * .5), (x - k * .8, -14.6 - h)], (2.5, 1.8, .3), 5), F)
WARM = 'c87820 ffc84c fff4b8'; EGGS = {      # kind: painter, light inside it (edge, middle, heart), the inside of the shell, how large it is in the bag
    'slime': (slime, '3090e0 98ecff f4ffff', '2870c8 48a4f0', .895), 'boar': (boar, WARM, 'a07850 d4b080', .895), 'crab': (crab, WARM, '706c8c a8a6bc', .895), 'shroom': (shroom, WARM, 'c0a088 e8d4b4', .895), 'cactus': (cactus, '88b428 e4f868 fdffd8', '3a9244 84c464', .805),
    'wolf': (wolf, '3c94e0 a8ecff ffffff', '98aed0 d0e0f0', .895), 'frost': (frost, '3c94e0 a8f0ff ffffff', '74bce8 b4e8fc', .805), 'salamander': (salamander, 'd8400c ffa02c fff0a0', 'a02410 e8501c', .805), 'imp': (imp, 'd8500c ffb03c fff4b8', '8c1a24 c83828', .805), 'ghost': (ghost, '5cb8d8 b0f4f8 ffffff', '8c86c4 c0c0ec', .805),
    'steed': (steed, '18a0a0 88f4dc f4fff8', '1c5054 3c9c90', .805), 'elephant': (elephant, WARM, '86828c c0bcb4', .805), 'dragon': (dragon, 'e05010 ffb83c fff8c0', 'a83828 ec8c50', .805), 'mare': (mare, '2c78e8 90dcff f4ffff', '2c4c9c 4898f4', .805)}

# ---- what happens to every shell
ZIG = [(-13, -5), (-9.4, -1.4), (-6, -6), (-2.4, -1.2), (1.6, -6.4), (5.2, -1.8), (8.2, -5.6), (13, -2)]; REST = [(x, -7.6 - y) for x, y in ZIG]
edge = lambda p, z, y, sag: y + np.interp(p.X, *zip(*z)) + sag * np.sqrt(np.clip(1 - (p.X / 11.2) ** 2, 0, 1))
def tidy(p):
    """crumbs of an outline that was cut through"""
    left = p.a.copy()
    while left.any():
        m = np.zeros_like(left); m[tuple(np.argwhere(left)[0])] = True
        while (n := grow(m) & left).sum() > m.sum(): m = n
        left &= ~m; p.a &= ~m if m.sum() < 9 else True
def crack(p, lines, r, w, mask): m = np.zeros_like(mask); [m.__ior__(p.bar(l, w)[0]) for l in lines]; p.lay((m & mask, 1), '000000 ' + r, False)
FIRST = [[(3.4, -11), (1, -8.6), (3.2, -6), (-.4, -3.6), (1.4, -1)], [(1, -8.6), (-2, -8)], [(-.4, -3.6), (-3.4, -2.2)]]
MORE = [[(4.4, -12.4), (1.6, -9.8), (3.6, -6.6), (1.6, -3.8)], [(1.6, -9.8), (-3.4, -10.6)], [(-2.4, 1.6), (-4.4, 5), (-1.6, 8)], [(5.2, .8), (7, 4.6)]]
def whole(kind, **k): p = Egg(**k); EGGS[kind][0](p); return p
def picture(kind, f):
    make, light, inner = EGGS[kind][:3]; low, mid, heart = light.split(); p = whole(kind, a=(.5 if f == 4 else 0)); seam = [[(x, y + 2.8 * math.sqrt(max(0, 1 - (x / 11.2) ** 2))) for x, y in ZIG]]
    if f == 1: crack(p, [[(x + .7, y + .7) for x, y in l] for l in FIRST], heart, .5, p.shell); crack(p, FIRST, '1c1020', .62, p.shell)
    if f == 2: n = '%02x%02x%02x' % tuple(int(v * .45) for v in hexa(low)[0]); crack(p, seam + MORE, n, 1.5, p.shell); crack(p, seam + MORE, mid, .74, p.shell); crack(p, seam, heart, .7, p.shell)
    if f == 3:      # it stands open: the front rim, the far rim behind it, light in between
        F, B = edge(p, ZIG, 0, 2.8), edge(p, REST, 0, -3.6); hole = p.shell & (p.Y > B) & (p.Y <= F); gone = (p.Y <= F) & ~hole; p.a &= ~gone; p.lay((hole, np.where((F - p.Y) / np.maximum(F - B, 1) > .55, 2, 1)), '000000 ' + inner, False); g = np.hypot(p.X / 8, (p.Y + 3) / 4)
        p.lay((hole & (g < 1), 1), '000000 ' + low, False); p.lay((hole & (g < .74), 1), '000000 ' + mid, False); p.lay((hole & (g < .42), 1), '000000 ' + heart, False); rim = p.shell & (p.Y > F) & (p.Y <= F + 1.25); p.lay((rim, 1), '000000 ' + '%02x%02x%02x' % tuple(int(v * .35 + 255 * .65) for v in hexa(inner)[1]), False); o = grow(hole | p.shell & (p.Y > F)) & ~(hole | p.shell & (p.Y > F)) & ~p.a; p.c[o] = (40, 24, 40); p.a |= o; tidy(p)
    if f == 4:      # it lies on its side and shows its hollow
        U, L = edge(p, ZIG, -.6, -2.8), edge(p, REST, -.6, 4); hole = p.shell & (p.Y > U) & (p.Y <= L); p.a &= ~((p.Y > U) & ~hole); p.lay((hole, np.where((p.Y - U) / np.maximum(L - U, 1) > .62, 2, 1)), '000000 ' + ' '.join('%02x%02x%02x' % tuple(int(v * g) for v in q) for q, g in zip(hexa(inner), (.52, .8))), False); rim = p.shell & (p.Y <= U) & (p.Y > U - 1.25); p.lay((rim, 1), '000000 ' + '%02x%02x%02x' % tuple(int(v * .35 + 255 * .65) for v in hexa(inner)[1]), False)
        s = hole | p.shell & (p.Y <= U); o = grow(s) & ~s & ~p.a; p.c[o] = (40, 24, 40); p.a |= o; tidy(p); ys, xs = np.where(p.a); d, e = BASE - 1 - ys.max(), 20 - (xs.min() + xs.max() + 1) // 2; p.a, p.c = np.roll(p.a, (d, e), (0, 1)), np.roll(p.c, (d, e), (0, 1))
    if f == 5:
        k = np.array([int(mid[i:i + 2], 16) for i in (0, 2, 4)]); p.c = np.where(p.a[..., None], np.clip(p.c * .80 + k * .30, 0, 255), 0).astype(np.uint8)
        for c in (heart, mid): o = grow(p.a) & ~p.a; p.c[o] = hexa(c)[0]; p.a |= o
    return p.out()
def icon(kind): k = EGGS[kind][3]; return whole(kind, w=30, h=30, cx=15, cy=28.85 - DOWN * k, k=k).out()

# ---- the other six pictures for the bag
def lsteed(p):
    """grass from the forest springs, a pearl of light at every tip"""
    B = '08303a 14646c 24a098 60dcc0 c4ffec'; P = '0c4a5c 48c8c0 98f4e0 e4fff6 ffffff'; T = (((13, 21), (8.4, 13), (3.4, 10.4)), ((17, 21), (21.4, 13), (26.4, 11)), ((14, 21), (11, 11), (8.6, 4.4)), ((16, 21), (19.6, 11), (21.6, 5)), ((15, 21), (15, 10), (15, 2.8)))
    for a, b, c in T: p.lay(p.tube(bend([a, b, c]), (1.5, 1.7, 1.2, .4)), B)
    for a, b in (((13.4, 21), (8, 27.6)), ((16.6, 21), (22, 27.6)), ((14.4, 21), (12, 28.4)), ((15.6, 21), (18, 28.4)), ((15, 21), (15, 28.8))): p.lay(p.tube([a, b], (1.5, 1.3)), B)
    p.lay(p.tube(bend([(10.4, 20), (15, 21.4), (19.6, 20)]), 1.7), GOLD, more=.05); p.lay(p.tube([(18.4, 21.6), (21.6, 24.4)], (1.2, .8)), GOLD)
    for (_, _, (x, y)), r in zip(T, (2.4, 2.3, 2.5, 2.5, 2.7)): p.lay(p.ball(x, y + .6, r), P, more=.10)
    spark(p, 27, 4, 'ffffff', '60dcc0'); spark(p, 2, 17, 'ffffff', '60dcc0'); spark(p, 26, 18, 'ffffff', '60dcc0')
def lelephant(p):
    """a bundle of golden cane"""
    C = '4a2c10 a87018 dca428 fcd858 fff8c0'
    for a in ((18, 9, 11, 2.4, 2.1), (22, 7, 27.6, 8.8, 2.1), (21.6, 6.4, 17.6, 1.2, 2), (22.6, 6.4, 26.4, 1.4, 2)): p.leaf(*a, '1c3420 3c7a2a 6aae34 a6d84c e4f49a')
    for d, k in ((-4.4, 0), (4.4, 1), (0, 0)):
        a = lambda t: (4.4 + d * .72 + 18 * t, 25.4 + d * .72 - 18 * t); p.lay(p.tube([a(0 if d else -.06), a(1 if d else 1.04)], 2.7), C, more=.02)
        for t in (.12, .38, .64, .90): x, y = a(t + k * .1 + (.05 if d == 0 else 0)); m = p.tube([a(-.1), a(1.1)], 2.7)[0]; p.lay((m & p.tube([(x - 2.4, y - 2.4), (x + 2.4, y + 2.4)], .62)[0], 1), '000000 a87018', False); x, y = a(t + k * .1 + (.05 if d == 0 else 0) + .055); p.lay((m & p.tube([(x - 2.2, y - 2.2), (x - .2, y - .2)], .55)[0], 1), '000000 fff8c0', False)
    p.lay(p.tube([(7.2, 14.2), (15.4, 22.4)], 1.8), RED, more=.04); p.lay(p.tube([(14.8, 22.6), (18, 27)], (1.4, 1)), RED); p.lay(p.tube([(15.6, 21.8), (20.6, 24)], (1.4, 1)), RED); spark(p, 4, 8, big=True); spark(p, 25, 18)
def ldragon(p):
    """a ruby grown in the shape of a flame"""
    K = '4a0818 8c1024 d02434 f8584c ffb89c'; o = [(15, 1.2), (19.4, 7), (20.4, 12), (24, 9.4), (25.6, 17), (23, 24), (15, 28.6), (7, 24), (4.4, 16.6), (6.4, 10.4), (9.4, 13.4), (11.6, 7.4)]; i = [(15.4, 10), (18.6, 15), (19, 20), (15, 24), (11, 20), (11.6, 15)]; p.lay(p.poly(o), K)
    for q, t in (((o[0], o[1], i[0]), 3), ((o[0], i[0], o[11]), 4), ((o[1], o[2], i[1], i[0]), 2), ((o[11], i[0], i[5], o[10]), 4), ((o[2], o[3], o[4], i[1]), 2), ((i[1], o[4], o[5], i[2]), 1), ((i[2], o[5], o[6], i[3]), 1), ((i[4], i[3], o[6], o[7]), 2), ((o[8], i[4], o[7]), 2), ((o[8], o[9], o[10], i[5]), 4), ((o[8], i[5], i[4]), 3)): p.lay((p.poly(q)[0], t), K, False)
    p.lay((p.poly(i)[0], np.where(p.y < 15.4, 4, np.where(p.y < 20, 3, 2))), '000000 d84020 ff7c30 ffb84c fff0a8', False, only=p.poly(i)[0]); m = p.poly(o)[0]
    for a, b in ((o[0], i[0]), (i[0], i[1]), (i[0], i[5]), (i[5], o[10]), (i[1], o[2]), (i[5], i[4]), (i[1], i[2])): p.lay((p.tube([a, b], .5)[0], 1), '000000 ffd8c0', False, only=m)
    p.dots('ffffff', '13,10 13,11 12,12 7,14 6,15 14,16 14,17'); spark(p, 25, 4, 'ffffff', 'ff9a5c', True); spark(p, 4, 4, 'ffffff', 'ff9a5c'); spark(p, 27, 26, 'ffffff', 'ff9a5c')
def lmare(p):
    """black wax, and a flame that is cold"""
    N = '0c0a18 241e38 3c3458 5c5080 9088b8'; S_ = '1e2030 444a60 6c7690 a0acc0 e0e8f0'
    p.lay((p.oval(15, 25.8, 10.6, 3.4), np.where(p.x < 12, 4, np.where(p.x < 19, 3, 2))), S_); p.lay((p.oval(15, 25.2, 8, 2.2), 1), S_, False); p.lay(p.tube([(24.4, 24.6), (27.4, 23), (26.6, 20.4), (24, 21.4)], .95), S_)
    p.lay(((np.abs(p.x - 15) < 4.4) & (p.y > 15.6) & (p.y < 25) | p.oval(15, 25, 4.4, 1.5), p.lit((p.x - 15) / 4.8, -.1, np.sqrt(np.clip(1 - ((p.x - 15) / 4.8) ** 2, 0, 1)))), N, more=.05); p.lay((p.oval(15, 15.8, 4.4, 1.6), np.where(p.x < 15, 4, 3)), N)
    for x, y, r in ((11, 21, 1.4), (14, 19, 1.2), (18.4, 22.4, 1.4)): p.lay(p.tube([(x, 16.4), (x, y)], (1, r)), N, more=.10)
    f = p.poly(loop([(15, 14.6), (11, 12.6), (10, 9), (12.4, 5), (13, .8), (16.6, 3.4), (19.6, 8), (19.2, 12.2)], 5)); p.lay((f[0], np.where(p.x + p.y * .2 < 15.6, 2, 1)), '14286c 2458c8 4898f4'); p.lay((p.poly(loop([(15, 14), (12, 12), (12.2, 8.8), (14.4, 5), (17.4, 9), (17.6, 12)], 5))[0], np.where(p.x < 15.4, 2, 1)), '000000 70bcfa 98dcff', False, only=f[0]); p.lay((p.poly(loop([(15, 13.6), (13.2, 11.8), (14.6, 8.6), (16.4, 11.8)], 5))[0], 1), '000000 f4ffff', False)
    p.dots('0c0a18', '15,14 15,13'); p.dots('4898f4', '7,6 7,7 6,8 23,4 23,5 24,6'); p.dots('98dcff', '9,3 22,9 5,12 25,13')
def egglet(p, x, y, k, r): v = (p.y - y) / np.where(p.y < y, 5.4 * k, 3.7 * k); w = 3.6 * k * (1 + .16 * np.where(p.y < y, v, 0)) + 1e-3; u = (p.x - x) / w; d = u * u + v * v; p.lay((d < 1, p.lit(u, v, np.sqrt(np.clip(1 - d, 0, 1)))), r, more=.06)
def lamp(p):
    """brass and glass, a bed of straw, and warmth for one egg"""
    B = '3c1c18 84481c bc7c2c e4b04c fff0a8'; p.lay(p.tube([(15 + 5 * cos(a), 5.6 + 4.2 * sin(a)) for a in np.linspace(math.pi * .95, TAU * 1.025, 12)], .95), B)
    u = (p.x - 15) / 9; g = (np.abs(p.x - 15) < 8.4 + .8 * np.sin((p.y - 10) / 14 * math.pi)) & (p.y > 9.4) & (p.y < 24); p.lay((g, 1), '3c1c18 b85c18'); d = np.hypot((p.x - 15) / 9, (p.y - 17) / 8.4); p.lay((g, np.digitize(-d, (-.92, -.72, -.50)) + 1), '000000 d8741c f8a834 ffd668 fff4bc', False)
    egglet(p, 15, 18.2, 1.12, '94401c c07c54 e4b08c fce4c8 ffffff'); m, l = p.ball(15, 23.6, 8.2, 3); p.lay((m & (p.y < 24), 2), '6e4a28 9a6e30 cca24c', False)
    for a, b, k in (((7.6, 21.6), (13, 23.4), 3), ((22.4, 21.6), (17, 23.4), 3), ((10, 23.6), (15, 21.8), 4), ((20, 23.6), (15.6, 22.2), 4)): p.lay((p.tube([a, b], .6)[0], k), '6e4a28 9a6e30 cca24c f0d480 fff6c8', False)
    for x in (6.6, 23.4): p.lay(p.tube(bend([(x, 9.6), (x + (.8 if x > 15 else -.8), 16.6), (x, 24)]), 1.05), B)
    p.lay(p.poly([(4.8, 10.6), (9.4, 6.6), (20.6, 6.6), (25.2, 10.6)], 3), B, more=.04); p.lay(p.ball(15, 5.8, 3, 1.6), B, more=.04); p.lay(p.poly([(5.4, 24), (24.6, 24), (26, 28.2), (4, 28.2)], 2.4), B, more=.03); p.lay(p.ball(15, 26, 1.7, 1.4), '3c1c18 a83020 e8583c ffb89c')
    p.dots('fffbe8', '9,12 9,13 9,14 10,11'); p.dots('ffd668', '2,14 1,15 2,16 27,14 28,15 27,16'); p.dots('fff4bc', '4,5 25,5 3,20 26,20')
def sunlamp(p):
    """the sun of the volcano folk: gold, rubies, and it never goes out"""
    G = '5a2410 b86414 f0a424 ffdc5c fffad0'; c = (15, 16)
    for k in range(12):
        a = k * TAU / 12 - TAU / 4; L = 13.6 if k % 2 == 0 else 11.4; w = .20 if k % 2 == 0 else .15; q = [(c[0] + r * cos(a + o), c[1] + r * sin(a + o)) for r, o in ((7, -w * 1.7), (L, 0), (7, w * 1.7))]
        if k == 0: q = [(12.6, 9), (15, 5.4), (17.4, 9)]
        p.lay(p.poly(q), G if k % 2 == 0 else '5a2410 d84c1c ff8430 ffc04c'); t = -cos(a) * .6 - sin(a) * .75; n = 4 if k % 2 == 0 else 3; p.lay((p.poly(q)[0], np.where((p.x - c[0]) * -sin(a) + (p.y - c[1]) * cos(a) < 0, min(n, 3 + (t > .2)), 2 if t > -.5 else 1)), G if k % 2 == 0 else '5a2410 d84c1c ff8430 ffc04c', False)
    p.lay(p.tube([(15 + 2.7 * cos(a), 3.2 + 2.3 * sin(a)) for a in np.linspace(0, TAU, 14)], .85), G, more=.06); p.lay(p.ball(*c, 8.2), G, more=.05); d = np.hypot(p.x - 15, p.y - 16); p.lay((d < 6.3, 1), '5a2410 d87c14'); p.lay((d < 6.3, np.digitize(-d, (-5.6, -4.6, -3.2)) + 1), '000000 ffb030 ffd65c fff2a4 ffffff', False); egglet(p, 15, 17, .9, 'c8701c e8a858 f8d090 fff0c8 ffffff')
    for k in range(4): a = k * TAU / 4 + TAU / 8; x, y = c[0] + 7.4 * cos(a), c[1] + 7.4 * sin(a); p.lay(p.ball(x, y, 1.5), '5a0c18 c0242c f85848 ffc0a8', more=.1)
    spark(p, 4, 4, 'ffffff', 'ffe070', True); spark(p, 26, 5, 'ffffff', 'ffe070'); spark(p, 27, 26, 'ffffff', 'ffe070'); p.dots('fff8d0', '2,24 6,27')
def drawn(f): p = Pic(); f(p); return p.out()
def strip():
    """what pack_icons.py appends: 20 pictures of 30 x 30"""
    return np.concatenate([drawn(f) for f in (lsteed, lelephant, ldragon, lmare)] + [icon(k) for k in EGGS] + [drawn(f) for f in (lamp, sunlamp)], 1)

def fewer(a, n):
    """at most n colours: the rarer one of the closest two becomes the other, until it fits. No new colour is made, so none can land on the magenta key"""
    c, idx, cnt = np.unique(a[a[..., 3] > 0][:, :3], axis=0, return_inverse=True, return_counts=True); to = np.arange(len(c)); f = c.astype(float); mean = f[:, None] + f[None]; e = f[:, None] - f[None]; r = mean[..., 0] / 512
    d = np.sqrt((2 + r) * e[..., 0] ** 2 + 4 * e[..., 1] ** 2 + (3 - r) * e[..., 2] ** 2); np.fill_diagonal(d, 1e9); left, worst = len(c), 0
    while left > n:
        w = d * np.sqrt(np.minimum(cnt[:, None], cnt[None])); i, j = np.unravel_index(np.argmin(w), w.shape); i, j = (i, j) if cnt[i] >= cnt[j] else (j, i); worst = max(worst, d[i, j]); to[to == j] = i; cnt[i] += cnt[j]; d[j] = d[:, j] = 1e9; left -= 1
    a[a[..., 3] > 0] = np.concatenate([c[to[idx.reshape(-1)]], np.full((len(idx), 1), 255, np.uint8)], 1); return worst

if __name__ == '__main__':
    sheet = np.zeros((len(EGGS) * H, 6 * W, 4), np.uint8)
    for i, n in enumerate(EGGS):
        for f in range(6): sheet[i * H:i * H + H, f * W:f * W + W] = picture(n, f)
    print('farthest step to a neighbour colour: %.0f' % fewer(sheet, 255))
    lin = np.where(sheet[..., :3] / 255 < .04045, sheet[..., :3] / 255 / 12.92, ((sheet[..., :3] / 255 + .055) / 1.055) ** 2.4); r, g, b = lin[..., 0], lin[..., 1], lin[..., 2]; assert not ((np.minimum(r, b) - g > .04) & (np.abs(r - b) < .22) & (sheet[..., 3] > 0)).any()      # such a colour would glow in the aura of its owner (sprite.js)
    with tempfile.TemporaryDirectory() as t:      # the same picture for each of the 8 sides: pack_sprites keeps it once
        Image.fromarray(np.repeat(sheet.reshape(len(EGGS), H, 6, W, 4), 8, 2).reshape(len(EGGS) * H, 48 * W, 4)).save(f'{t}/eggs.png'); json.dump({'fw': W, 'fh': H, 'base': BASE, 'cols': 48, 'anims': {k: {'start': i * 6, 'frames': 6, 'fps': 0, 'loop': False} for i, k in enumerate(EGGS)}}, open(f'{t}/eggs.json', 'w'))
        subprocess.run([sys.executable, os.path.join(HERE, 'pack_sprites.py'), os.path.join(HERE, '../assets'), f'eggs={t}/eggs.png:{t}/eggs.json'], check=True)
    if len(sys.argv) > 1:
        def big(a, k, f): b = Image.new('RGBA', (a.shape[1], a.shape[0]), (74, 104, 72, 255)); b.alpha_composite(Image.fromarray(a)); b.resize((b.width * k, b.height * k), 0).save(f'{sys.argv[1]}/{f}')
        big(sheet[:7 * H], 5, 'eggs_a.png'); big(sheet[7 * H:], 5, 'eggs_b.png'); t = strip(); big(np.concatenate([np.concatenate([np.pad(t[:, i * 30:i * 30 + 30], ((1, 1), (1, 1), (0, 0))) for i in range(j, j + 10)], 1) for j in (0, 10)]), 5, 'egg_icons_big.png')
