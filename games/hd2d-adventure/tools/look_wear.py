"""Lay baked layers over each other, as the game does, to look at them: one row for each frame, one column for each of the 8 directions.
usage: look_wear.py <dir with .pam/.json> <out.png> <anim:frame,anim:frame,..> <body>+<layer>+<layer>[,<another figure>...] [scale=4] [dirs=01234567] [crop x0,y0,x1,y1]
Names are sheet names (body_mage_m, hair_m, mask_fox ...); a layer that is not in its sheet is looked up in <sheet>_x. Direction 0 faces the viewer.
Several figures: the rows repeat for each. (needs numpy, pillow)"""
import json, os, sys
import numpy as np
from PIL import Image
d, out, frames, figs = sys.argv[1:5]; scale = int(sys.argv[5]) if len(sys.argv) > 5 else 4; dirs = [int(c) for c in (sys.argv[6] if len(sys.argv) > 6 else '01234567')]; X0, Y0, X1, Y1 = map(int, sys.argv[7].split(',')) if len(sys.argv) > 7 else (0, 0, 80, 80); W, H = X1 - X0, Y1 - Y0
mem = {}; OWN = ('hat_helm', 'hat_witch', 'hat_ranger', 'hat_coif', 'hat_hood', 'hat_trader', 'hat_warcrown', 'hat_starcrown', 'hat_galecrown', 'hat_suncrown', 'hat_nightcrown', 'hat_forgecrown')   # sheets that hold the moves of one class under its own names
def sheet(n):
    if n not in mem:
        if not os.path.exists(f'{d}/{n}.pam'): mem[n] = None; return None
        head, body = open(f'{d}/{n}.pam', 'rb').read().split(b'ENDHDR\n', 1); k = dict(l.split(b' ', 1) for l in head.split(b'\n')[1:] if b' ' in l)
        mem[n] = (Image.fromarray(np.frombuffer(body, np.uint8).reshape(int(k[b'HEIGHT']), int(k[b'WIDTH']), 4), 'RGBA'), json.load(open(f'{d}/{n}.json')))
    return mem[n]
def cell(n, anim, f, k):
    s = sheet(n)
    if not s or anim not in s[1]['anims']: return None
    a = s[1]['anims'][anim]; i = (a['start'] + f % a['frames']) * 8 + k; c = s[1]['cols']; back = 'back' in s[1] and s[1]['back'][i] == '1'
    return s[0].crop((i % c * 80, i // c * 80, i % c * 80 + 80, i // c * 80 + 80)), back
F = [q.split(':') for q in frames.split(',')]; G = [g.split('+') for g in figs.split(',')]; o = Image.new('RGBA', (W * len(dirs), H * len(F) * len(G)), (104, 128, 92, 255)); y = 0
for g in G:
    for anim, f in F:
        f = int(f); body = sheet(g[0]); a = body[1]['anims'][anim]; other = a.get('as', anim); lf = f + a.get('skip', 0)
        for x, k in enumerate(dirs):
            under, over = [], []
            for i, n in enumerate(g):
                c = cell(n, anim, f, k) if i == 0 else cell(n, anim, lf, k) if (n.startswith('arm') or n.startswith('hair_') and '2_' in n or n in OWN) and cell(n, anim, lf, k) else cell(n, other, lf, k) or cell(n + '_x', other, lf, k) or cell(n, anim, lf, k)
                if c is None: print('missing', n, anim); continue
                (over if i and n.startswith('arm') and not c[1] else under).append((i, n, c[0]))
            order = [q for q in under if q[0] == 0] + [q for q in under if q[1].startswith('arm')] + [q for q in under if q[0] and not q[1].startswith('arm')] + over
            for q in order: o.alpha_composite(q[2].crop((X0, Y0, X1, Y1)), (x * W, y * H))
        y += 1
o.resize((o.width * scale, o.height * scale), 0).convert('RGB').save(out)
