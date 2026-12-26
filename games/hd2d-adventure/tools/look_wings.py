"""Wings on the back of somebody, as the game puts them together, to look at them: one row for each picture, one column for each of the 8 directions.
usage: look_wings.py <dir with wing_*.pam/.json and pins.js, or - for what is in the game> <out.png> <move:frame,move:frame,..> <name[,name..]> [body=novice_m] [hat] [scale=3] [dirs=01234567]
move is one of the wings (idle, beat, glide, run, dash, fold, rest, open, back, face); the body takes a pose that goes with it. Direction 0 faces the viewer. (needs numpy, pillow)"""
import json, math, os, re, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sheets
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/wear/')
d, out, frames, names = sys.argv[1:5]; opt = dict(enumerate(sys.argv[5:])); body = opt.get(0) or 'novice_m'; hat = opt.get(1) or ''; scale = int(opt.get(2) or 3); dirs = [int(c) for c in opt.get(3) or '01234567']
POSE = {'idle': ('idle', 0), 'beat': ('jump', 1), 'glide': ('fall', 0), 'run': ('run', 2), 'dash': ('dash', 0), 'fold': ('climb', 3), 'rest': ('rest', 0), 'open': ('land', 5), 'back': ('die', 6), 'face': ('die', 6)}
if d == '-': d = os.path.join(A, '../../src')   # there are pins.js and no .pam
pins = dict(re.findall(r"P\['([^']+)'\] = `([^`]*)`", open(d + '/pins.js').read())); same = dict(re.findall(r"P\['([^']+)'\] = P\['([^']+)'\]", open(d + '/pins.js').read()))
def pam(n):
    head, b = open(f'{d}/{n}.pam', 'rb').read().split(b'ENDHDR\n', 1); k = dict(l.split(b' ', 1) for l in head.split(b'\n')[1:] if b' ' in l); return Image.fromarray(np.frombuffer(b, np.uint8).reshape(int(k[b'HEIGHT']), int(k[b'WIDTH']), 4), 'RGBA')
def png(n): return Image.open(A + n + '.png').convert('RGBA'), sheets.get(A + n + '.png')
def solid(im): a = np.array(im); a[..., 3] = np.where(a[..., 3] > 127, 255, 0); return Image.fromarray(a, 'RGBA')
CW, CH = 128, 112; rows = []; cp, sp = math.cos(math.radians(27)), math.sin(math.radians(27))
for name in names.split(','):
    packed = not os.path.exists(f'{d}/wing_{name}.pam'); w, wm = png('wing_' + name) if packed else (pam('wing_' + name), json.load(open(f'{d}/wing_{name}.json'))); half = wm['half'] * 8
    for mv, f in (q.split(':') for q in frames.split(',')):
        job, sex = body.rsplit('_', 1); who = body if mv != 'face' else 'merchant_' + sex; anim, bf = POSE[mv]; if_ = png('body_' + who); B, bm = if_; bi = bm['anims'][anim]['start'] + bf; pin = pins[same.get(who, who)][bi * 5:bi * 5 + 5]; X, Y, Z = (( ord(pin[0]) - 79) / 2, (ord(pin[1]) - 79) / 2 + 20, (ord(pin[2]) - 79) / 2); turn = int(pin[3])
        row = Image.new('RGBA', (CW * len(dirs), CH), (104, 128, 92, 255))
        for x, k in enumerate(dirs):
            yaw = k * math.pi / 4; px = X * math.cos(yaw) + Z * math.sin(yaw); py = Y * cp - (-X * math.sin(yaw) + Z * math.cos(yaw)) * sp; ox, oy = x * CW + CW // 2, 78; at = (ox + round(px) - 64, oy - round(py) - 60); i = (wm['anims'][mv]['start'] + int(f)) * 8 + (k + turn) % 8
            tile = Image.new('RGBA', row.size)
            def cell(j):
                if packed: c = wm['cut'][j * 6:j * 6 + 6]; t = Image.new('RGBA', (128, 112)); t.paste(w.crop((c[0], c[1], c[0] + c[2], c[1] + c[3])), (c[4], c[5])); return solid(t)
                c = wm['cols']; return solid(w.crop((j % c * 128, j // c * 112, j % c * 128 + 128, j // c * 112 + 112)))
            def layer(n, fr):
                p, m = png(n); c = m['cut'][(fr * 8 + k) * 6:(fr * 8 + k) * 6 + 6]; t = Image.new('RGBA', row.size); t.paste(p.crop((c[0], c[1], c[0] + c[2], c[1] + c[3])), (ox - 40 + c[4], oy - 68 + c[5])); return t
            t = Image.new('RGBA', row.size); t.paste(cell(i), at); tile.alpha_composite(t); tile.alpha_composite(layer('body_' + who, bi))
            a = bm['anims'][anim]; other = a.get('as', anim); heads = ['hair_' + sex if not hat or hat in ('wolf', 'dragon', 'stripes', 'headset', 'bunny', 'floral', 'tiara', 'nimbus', 'devil') else 'flat_' + sex] + (['hat_' + hat] if hat else [])
            for h in heads:
                if other in png(h)[1]['anims']: tile.alpha_composite(layer(h, png(h)[1]['anims'][other]['start'] + bf + a.get('skip', 0)))
            t = Image.new('RGBA', row.size); t.paste(cell(i + half), at); tile.alpha_composite(t); row.alpha_composite(tile.crop((x * CW, 0, x * CW + CW, CH)), (x * CW, 0))
        rows.append(row)
o = Image.new('RGBA', (rows[0].width, CH * len(rows)))
for i, r in enumerate(rows): o.paste(r, (0, i * CH))
o.resize((o.width * scale, o.height * scale), 0).convert('RGB').save(out)
