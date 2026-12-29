"""assets/wear/souls.png: 30 x 30 pictures of what the anvil needs (4 ores, 2 special ones) and of the soul crystals of all creatures, in the order of
NEW in src/wares.js (= the order of SOULS in src/souls.js). A crystal has the colour of its creature and the creature itself inside; those of bosses are
set in gold, those of mini-bosses in silver.
usage: bake_souls.py <dir> [souls.png]     in <dir>: <kind>.png = the first picture of each creature standing, seen from the front, css.json = { kind: '#colour' or '' },
                                           rank.json = { kind: 0 | 1 mini-boss | 2 boss } (all from the running game: reel() of src/errand.js, KINDS, BEASTS)
       bake_souls.py --add <kind[=#colour[=rank]],..> [souls.png]     only these crystals, each put in at its place, or in place of an older one; no other picture changes. For kinds that
                                           stand at the end of SOULS. zenith is drawn here, everybody else comes out of assets/<kind>.png, without a colour in his liveliest one
                                           NEW=4 in the environment: src/ already knows 4 more things to wear whose pictures come after this (pack_icons.py --gear)"""
import sys, os, re, json, colorsys
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); D = sys.argv[1] if len(sys.argv) > 1 else sys.exit(__doc__); MORE = [(q.split('=') + ['', '0'])[:3] for q in sys.argv.pop(2).split(',')] if D == '--add' else []; ADD = {k: c for k, c, _ in MORE}; OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', 'assets', 'wear', 'souls.png')
SRC = open(os.path.join(HERE, '..', 'src', 'souls.js')).read(); KINDS = re.findall(r'(\w+): (?:arm|hat|mask|mouth|armor|shield|cape|shoes|ring)\(\{', SRC); CSS, RANK = (ADD, {k: int(r or 0) for k, _, r in MORE}) if ADD else (json.load(open(D + f'/{n}.json')) for n in ('css', 'rank'))
hexa = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
def tone(rgb, l, s=1.0): h, _, k = colorsys.rgb_to_hls(*(v / 255 for v in rgb)); return tuple(round(v * 255) for v in colorsys.hls_to_rgb(h, l, min(1, k * s)))
def colour(im):
    """the liveliest colour of a picture"""
    b = {}
    for r, g, bl, a in zip(*[iter(im.tobytes())] * 4):
        if a < 200: continue
        h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, bl / 255); w = s * (1 - abs(l - 0.5) * 2); q = b.setdefault(int(h * 12), [0, 0, 0, 0]); q[0] += w; q[1] += r * w; q[2] += g * w; q[3] += bl * w
    w, r, g, bl = max(b.values()); return (r / w, g / w, bl / w) if w > 2 else (150, 190, 230)
def still(kind):
    """how he stands, seen from the front"""
    if not ADD: return Image.open(f'{D}/{kind}.png').convert('RGBA')
    import sheets; f = os.path.join(HERE, '..', 'assets', kind + '.png'); m = sheets.get(f); i = m['anims']['idle']['start'] * 48; x, y, w, h = m['cut'][i:i + 4]; im = Image.open(f).convert('RGBA').crop((x, y, x + w, y + h))
    if CSS[kind]: # what glows on the sheet is purple there, in the game it has the colour of the creature
        c, p = hexa(CSS[kind]), im.load()
        for y in range(im.height):
            for x in range(im.width): r, g, b, a = p[x, y]; p[x, y] = (*(min(255, round(v * r / 255 * 1.05 + g * 1.1)) for v in c), a) if min(r, b) - g > 20 and abs(r - b) < 6 else (r, g, b, a)
    return im
GEM = [(14, 1), (15, 1), (25, 8), (25, 21), (15, 28), (14, 28), (4, 21), (4, 8)]
def gem(kind):
    pic = still(kind); c = hexa(CSS[kind]) if CSS[kind] else colour(pic); r = RANK[kind]; im = Image.new('RGBA', (30, 30)); d = ImageDraw.Draw(im)
    inside = Image.new('L', (30, 30)); ImageDraw.Draw(inside).polygon(GEM, fill=255); p, m = im.load(), inside.load()
    for y in range(30):
        for x in range(30):
            if not m[x, y]: continue
            f = 0 if y - 1 < abs(x - 14.5) * 0.72 + 3 else 1 if x < 9 else 2 if x > 20 else 3; p[x, y] = (*tone(c, (0.74, 0.46, 0.24, 0.30)[f] + (0.05 if f == 3 and (x + y) % 9 < 3 else 0), 1.1), 255)
    k = min(20 / pic.width, 20 / pic.height, 1); s = pic.convert('RGBa').resize((max(1, round(pic.width * k)), max(1, round(pic.height * k))), Image.BOX).convert('RGBA'); q = s.load(); X, Y = 15 - s.width // 2, 15 - s.height // 2
    glow = [(x, y) for x in range(-1, s.width + 1) for y in range(-1, s.height + 1) if any(0 <= x + i < s.width and 0 <= y + j < s.height and q[x + i, y + j][3] > 120 for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in glow:
        if 0 <= X + x < 30 and 0 <= Y + y < 30 and m[X + x, Y + y]: p[X + x, Y + y] = (*tone(c, 0.13), 255)
    for x in range(s.width):
        for y in range(s.height):
            if q[x, y][3] > 120 and 0 <= X + x < 30 and 0 <= Y + y < 30 and m[X + x, Y + y]: p[X + x, Y + y] = (*(min(255, round(v * 1.12 + 14)) for v in q[x, y][:3]), 255)
    rim, light = [(tone(c, 0.10), tone(c, 0.82)), ((58, 66, 80), (232, 240, 250)), ((92, 52, 8), (255, 214, 96))][r]
    d.line(GEM + GEM[:1], fill=(*rim, 255))
    if r: inner = [(14, 2), (15, 2), (24, 8), (24, 20), (15, 27), (14, 27), (5, 20), (5, 8)]; d.line(inner + inner[:1], fill=(*light, 255)); [d.rectangle((x, y, x + 1, y + 1), fill=(255, 250, 226, 255)) for x, y in ((14, 0), (24, 7), (4, 7), (14, 27))[:4 if r == 2 else 1]]
    else: d.line([(6, 9), (14, 3)], fill=(*light, 255)); d.line([(6, 9), (6, 14)], fill=(*tone(c, 0.66), 255))
    return im
def godgem():
    """the crystal of the god who fell: no colour of its own but the empty night with stars in it, hung in white gold, a crown of blades on top; he looks out of it, head and shoulders"""
    im = Image.new('RGBA', (30, 30)); d = ImageDraw.Draw(im); G = [(14, 5), (15, 5), (25, 10), (25, 22), (15, 28), (14, 28), (4, 22), (4, 10)]; d.polygon(G, fill=(16, 12, 44, 255)); p = im.load()
    for y in range(30):
        for x in range(30):
            if p[x, y][3]: p[x, y] = (*((40, 34, 104) if y < abs(x - 14.5) * 0.6 + 9 else (30, 24, 80) if x < 8 else (10, 8, 30) if x > 21 else (18, 14, 50)), 255)
    BUST = """..w....gg....w..
..w.g..gg..g.w..
.wW.gg.gg.gg.Ww.
.wW.gGgrrgGg.Ww.
..W.wwwwwwww.W..
....wweWWeww....
....wWcWWcWw....
.gg..wWWWWw..gg.
gwwg..wWWw..gwwg
wwWWgwwwwwwgwwWW
wWW.gwwccwwg.WWw
WW...wwccww...WW
.....gwwwwg.....
......gGGg......""".split()   # by hand: his own picture is far too fine for sixteen pixels. Crowned and masked, eyes of light, swords beside him
    INK = {'w': (255, 252, 240), 'W': (190, 184, 200), 'g': (255, 214, 96), 'G': (190, 126, 36), 'r': (226, 44, 52), 'e': (255, 255, 255), 'c': (110, 226, 255)}
    for y, l in enumerate(BUST):
        for x, k in enumerate(l):
            if k in INK and p[7 + x, 11 + y][3]: p[7 + x, 11 + y] = (*INK[k], 255)
    for x, y, c in ((7, 13, (255, 255, 255)), (22, 12, (190, 226, 255)), (8, 21, (150, 200, 255)), (21, 20, (255, 255, 255)), (6, 17, (120, 130, 230)), (23, 16, (120, 130, 230)), (12, 25, (150, 200, 255)), (18, 25, (120, 130, 230))): p[x, y] = (*c, 255)
    d.line(G + G[:1], fill=(74, 42, 12, 255)); g = [(14, 6), (15, 6), (24, 11), (24, 21), (15, 27), (14, 27), (5, 21), (5, 11)]; d.line(g + g[:1], fill=(255, 226, 138, 255)); d.line([(5, 21), (5, 11), (13, 7)], fill=(255, 252, 232, 255))
    for x, top in ((4, 5), (9, 2), (14, 0), (20, 2), (25, 5)): # the crown: five blades of white gold on a band
        for y in range(top, 9 if x in (9, 14, 20) else 12):
            for k in (0, 1): p[x + k, y] = ((255, 255, 246, 255) if k == 0 else (255, 220, 120, 255)) if y < top + 4 else ((255, 226, 138, 255) if k == 0 else (206, 146, 48, 255))
        for y in range(max(0, top - 1), 8):
            for k in (-1, 2):
                if 0 <= x + k < 30 and not p[x + k, y][3]: p[x + k, y] = (74, 42, 12, 255)
    for x in range(8, 22): p[x, 7] = (255, 236, 160, 255); p[x, 8] = (190, 128, 40, 255)
    for x, y, c in ((14, 7, (120, 226, 255)), (15, 7, (200, 246, 255)), (14, 8, (60, 160, 240)), (15, 8, (120, 226, 255))): p[x, y] = (*c, 255)
    for x, y in ((4, 22), (24, 22), (14, 27)): d.rectangle((x, y, x + 1, y + 1), fill=(255, 250, 226, 255))
    return im
if ADD: # the strip: 6 ores and boosts, the crystals, and whatever else stands in NEW. How many crystals it has already follows from its length
    import subprocess; rest = int(subprocess.check_output(['node', '--input-type=module', '-e', "import { ITEMS, recent, icon } from './wares.js'; console.log(Math.max(...Object.keys(ITEMS).filter(recent).map(icon)) + 1)"], cwd=os.path.join(HERE, '..', 'src'))) - len(KINDS) - int(os.environ.get('NEW', 0))
    old = Image.open(OUT).convert('RGBA'); n = old.width // 30; had = n - rest; L = [old.crop((i * 30, 0, i * 30 + 30, 30)) for i in range(n)]
    for i, k in sorted((KINDS.index(k), k) for k in ADD): assert i <= had, k + ' would leave a hole'; L[6 + i:6 + i + (i < had)] = [godgem() if k == 'zenith' else gem(k)]; had += i == had
    new = Image.new('RGBA', (len(L) * 30, 30)); [new.paste(t, (i * 30, 0)) for i, t in enumerate(L)]; new.save(OUT, optimize=True); print(OUT, new.size); sys.exit()
def lump(d, pts, c, dark):
    """one stone: pts = its outline from the top, clockwise; the left side lies in the light"""
    x0 = min(p[0] for p in pts); x1 = max(p[0] for p in pts); mid = pts[0]; low = max(pts, key=lambda p: p[1]); core = (round((x0 + x1) / 2), round((mid[1] + low[1]) / 2) - 1)
    for i in range(len(pts)): a, b = pts[i], pts[(i + 1) % len(pts)]; mx, my = (a[0] + b[0]) / 2 - core[0], (a[1] + b[1]) / 2 - core[1]; d.polygon([a, b, core], fill=(*tone(c, max(0.2, min(0.86, 0.5 - mx * 0.024 - my * 0.026))), 255))
    d.line(pts + pts[:1], fill=(*dark, 255))
ROCKS = [[(20, 9), (26, 13), (27, 21), (22, 25), (16, 23), (15, 14)], [(10, 6), (17, 11), (18, 21), (13, 26), (5, 24), (3, 14)]]
SPIKES = [[(22, 9), (26, 15), (25, 25), (19, 26), (18, 14)], [(7, 11), (11, 16), (12, 26), (5, 25), (3, 17)], [(15, 2), (20, 9), (20, 25), (14, 28), (9, 24), (10, 9)]]
def ore(c, spikes=False, shine=0, vein=None):
    im = Image.new('RGBA', (30, 30)); d = ImageDraw.Draw(im); c = hexa(c)
    for q in SPIKES if spikes else ROCKS: lump(d, q, c, tone(c, 0.1))
    if vein: [d.point((x, y), fill=(*hexa(vein), 255)) for x, y in ((7, 13), (8, 14), (8, 15), (9, 16), (12, 12), (13, 13), (12, 20), (11, 21), (21, 14), (22, 15), (22, 16), (20, 20))]
    for x, y in ((8, 8), (24, 6), (5, 20), (25, 22))[:shine]: d.line([(x - 2, y), (x + 2, y)], fill=(255, 252, 232, 255)); d.line([(x, y - 2), (x, y + 2)], fill=(255, 252, 232, 255))
    return im
STRIP = [ore('#c98242', vein='#ffd9a0'), ore('#9db4dc', shine=1, vein='#f4faff'), ore('#5a6fe0', shine=2, vein='#ffe9a0'), ore('#4fc7b4', spikes=True, shine=1), ore('#ea4a34', spikes=True, shine=2), ore('#f4c23c', spikes=True, shine=4)] + [godgem() if k == 'zenith' else gem(k) for k in KINDS]
out = Image.new('RGBA', (30 * len(STRIP), 30)); [out.paste(s, (i * 30, 0)) for i, s in enumerate(STRIP)]; out.save(OUT, optimize=True); print(len(STRIP), 'pictures', out.size, os.path.getsize(OUT), 'bytes')
