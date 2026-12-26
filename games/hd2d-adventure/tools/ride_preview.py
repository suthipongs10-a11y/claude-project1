"""Puts a rider onto a mount as the game does, to look at them: one row for each frame, one column for each of the 8 directions.
usage: ride_preview.py <kind> <out.png> [layer ...] [from=<dir>] [mounts=<dir>] [show=run:3,act:5,..] [dirs=01234567] [scale=3]
<kind> = a sheet of assets/mount; if there is none yet a plain wooden horse stands in for it. The layers are sheets of assets/wear/ride (bodies, weapons) and assets/wear, from the
skin outwards (body_knight_m hair_m hat_straw arm_iron); from = another folder, with packed sheets or with the .pam files of the baker.
The picture: 1. the whole mount 2. the rider with the seat of the rider on the seat of the mount 3. the fore part of the mount. (needs numpy, pillow)"""
import json, math, os, sys
import sheets
import numpy as np
from PIL import Image
opt = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a); kind, out, *names = [a for a in sys.argv[1:] if '=' not in a]; names = names or ['body_novice_m', 'hair_m']
here = os.path.dirname(os.path.abspath(__file__)); src, stable = opt.get('from', f'{here}/../assets/wear/ride'), opt.get('mounts', f'{here}/../assets/mount'); dirs, scale = [int(c) for c in opt.get('dirs', '01234567')], int(opt.get('scale', 3))
W, H, AX, AY = 132, 122, 66, 66                              # one picture, and where the seat is in it
def sheet(d, n):
    """picture, description; both kinds of sheet: packed ones and those of the baker"""
    if os.path.exists(f'{d}/{n}.pam'):
        head, body = open(f'{d}/{n}.pam', 'rb').read().split(b'ENDHDR\n', 1); k = dict(l.split(b' ', 1) for l in head.split(b'\n')[1:] if b' ' in l)
        return Image.fromarray(np.frombuffer(body, np.uint8).reshape(int(k[b'HEIGHT']), int(k[b'WIDTH']), 4), 'RGBA'), json.load(open(f'{d}/{n}.json'))
    if not os.path.exists(f'{d}/{n}.png'): d = os.path.dirname(d)   # what is worn on the head has its moves in the saddle in the same sheet as those on foot
    p, m = Image.open(f'{d}/{n}.png').convert('RGBA'), sheets.get(f'{d}/{n}.png') or json.load(open(f'{d}/{n}.json')); own = {k[5:]: a for k, a in m['anims'].items() if k.startswith('ride:')}; return p, {**m, 'anims': own} if own else m
def lay(o, s, i, x, y):
    """cell i of a sheet with the corner of its full frame at x, y"""
    p, m = s
    if 'cut' in m: cx, cy, w, h, ox, oy = m['cut'][i * 6:i * 6 + 6]
    else: cx, cy, w, h, ox, oy = i % m['cols'] * m['fw'], i // m['cols'] * m['fh'], m['fw'], m['fh'], 0, 0
    t = Image.new('RGBA', o.size); t.paste(p.crop((cx, cy, cx + w, cy + h)), (x + ox, y + oy)); o.alpha_composite(t)

# ---- the wooden horse, and the rule for what is in front of the rider: nearer than a rough rider where that one is, elsewhere nearer than the seat.
# The barrel itself never is: the sheets of the riders know what it hides
C, S = math.cos(math.radians(27)), math.sin(math.radians(27)); SH = 33
def balls(caps, d):
    """depth and shade of a few capsules (a, b, radius a, radius b), seen from direction d, the seat in the middle"""
    z = np.full((H, W), -1e9); lum = np.zeros((H, W)); a = d * math.pi / 4; yy, xx = np.mgrid[0:H, 0:W]
    for p, q, r0, r1 in caps:
        n = max(1, int(math.dist(p, q) * 2))
        for i in range(n + 1):
            u = i / n; X, Y, Z = (p[k] + (q[k] - p[k]) * u for k in range(3)); r = r0 + (r1 - r0) * u; vx, vz = X * math.cos(a) + Z * math.sin(a), Z * math.cos(a) - X * math.sin(a); dx, dy = xx + .5 - AX - vx, AY - yy - .5 - (Y * C - vz * S); k = r * r - dx * dx - dy * dy
            dep = Y * S + vz * C + np.sqrt(np.maximum(k, 0)); on = (k > 0) & (dep > z); z[on] = dep[on]; lum[on] = ((-.55 * dx + .8 * dy + .4 * np.sqrt(np.maximum(k, 0))) / r)[on]
    return z, lum
RIDER = [((0, 3, 0), (0, 16, 0), 5.5, 5.5), ((0, 23.6, .7), (0, 23.6, .7), 7, 7), ((0, 28, 0), (0, 30, 0), 5, 4)] + [c for s in (1, -1) for c in [((s * 2.7, 2.6, 0), (s * 7.5, .8, 4.6), 3, 2.6), ((s * 7.5, .8, 4.6), (s * 8.5, -6.4, 2.6), 2.6, 2.4), ((s * 5.7, 13.8, 0), (s * 3, 7, 8), 2.4, 2)]]
def horse(move, i, N, d):
    """the stand-in: (whole, fore) for one frame"""
    t = i / N * 2 * math.pi; run = move in ('run', 'air'); bob = (1.5 if run else .6) * math.sin(t); y = lambda v: v - SH + bob; caps = [((0, -7.2, -11), (0, -7.2, 10), 6.7, 6.9), ((0, -5, 10), (0, 7, 17), 5, 3.2), ((0, 7, 17), (0, 3, 24), 3.4, 2.2), ((0, -5, -15), (0, -20, -19), 2, 1), ((0, -.8, -5), (0, -.8, 4), .9, .9)]
    for s in (1, -1):
        for z, ph in ((9, 0), (-10, .5)): st = (9 if run else 5) * math.sin(t + math.pi * 2 * ph + (s > 0) * (.6 if run else math.pi)) * (move != 'idle'); caps.append(((s * 3.6, -9, z), (s * 3.6, -SH + 2.2 + (max(0, st) * .3 if run else 0), z + st), 2.9, 1.7))
    z, l = balls(caps, d); ramp = np.array([[58, 60, 72], [92, 98, 108], [132, 140, 146], [172, 180, 180], [212, 218, 212]]); on = z > -1e8; o = np.zeros((H, W, 4), np.uint8); o[..., :3] = ramp[np.digitize(l, (-.3, .1, .45, .75))]; o[..., 3] = on * 255
    pad = np.pad(on, 1); line = ~on & (pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]); o[line] = (34, 32, 44, 255)
    zz = np.where(line, np.maximum.reduce([np.roll(z, 1, 0), np.roll(z, -1, 0), np.roll(z, 1, 1), np.roll(z, -1, 1)]), z); r, _ = balls(RIDER, d); cover = r > -1e8; trunk, _ = balls(caps[:1], d)
    f = o.copy(); f[~((zz > np.where(cover, r, 0)) & (zz > trunk) & (on | line))] = 0; return Image.fromarray(o, 'RGBA'), Image.fromarray(f, 'RGBA'), round(-bob * C)
mount = sheet(stable, kind) if any(os.path.exists(f'{stable}/{kind}.{e}') for e in ('pam', 'png')) else None
COUNT = {'idle': 8, 'walk': 8, 'run': 12, 'air': 4, 'act': 8}; count = lambda m: mount[1]['anims'][m]['frames'] if mount else COUNT[m]
def pose(m, i):
    """which frame of the rider goes with frame i of a move"""
    n = count(m); return ('gallop', i * 6 // n) if m == 'run' else ('gallop', 1 + i * 2 // n) if m == 'air' else ('cheer', min(3, i * 4 // n)) if m == 'act' else ('sit', i * 4 // n)
show = [(q.split(':')[0], int(q.split(':')[1])) for q in opt['show'].split(',')] if 'show' in opt else [('idle', 2), ('walk', 6), ('run', 3), ('run', 7), ('run', 11), ('air', count('air') // 2), ('act', 1), ('act', 3), ('act', 5)]
L = [(n, sheet(src, n)) for n in names]; pics = []
for move, f in show:
    who, g = pose(move, f)
    for d in dirs:
        c = Image.new('RGBA', (W, H)); fore = None
        if mount: m = mount[1]; i = (m['anims'][move]['start'] + f) * 8 + d; sx, sy = m['seat'][i * 2:i * 2 + 2]; lay(c, mount, i, AX - sx, AY - sy); up = 0
        else: whole, fore, up = horse(move, f, count(move), d); c.alpha_composite(whole)
        under, over = [], []
        for n, s in L: a = s[1]['anims'][who]; i = (a['start'] + g) * 8 + d; (over if n.startswith('arm') and s[1]['back'][i] != '1' else under).append((0 if n.startswith('body') else 1 if n.startswith('arm') else 2, s, i))
        for _, s, i in sorted(under, key=lambda q: q[0]) + over: sx, sy = s[1].get('seat', (40, 56)); lay(c, s, i, AX - sx, AY - sy + up)
        if mount: i = (m['anims'][move]['start'] + f + m['half']) * 8 + d; sx, sy = m['seat'][(i - m['half'] * 8) * 2:][:2]; lay(c, mount, i, AX - sx, AY - sy)
        else: c.alpha_composite(fore)
        pics.append(c)
boxes = [b for b in (c.getbbox() for c in pics) if b]; X0, Y0, X1, Y1 = (min(b[0] for b in boxes) - 2, min(b[1] for b in boxes) - 2, max(b[2] for b in boxes) + 2, max(b[3] for b in boxes) + 2); w, h = X1 - X0, Y1 - Y0; o = Image.new('RGBA', (w * len(dirs), h * len(show)), (104, 128, 92, 255))
for k, c in enumerate(pics): o.alpha_composite(c.crop((X0, Y0, X1, Y1)), (k % len(dirs) * w, k // len(dirs) * h))
o.resize((o.width * scale, o.height * scale), 0).convert('RGB').save(out); print(f'{out}: {" ".join(names)} on {kind if mount else "a wooden horse"}, rows', ' '.join(f'{m}:{f}' for m, f in show))
