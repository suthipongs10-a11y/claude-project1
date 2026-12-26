"""assets/wear/souls.png: 30 x 30 pictures of what the anvil needs (4 ores, 2 special ones) and of the soul crystals of all creatures, in the order of
NEW in src/wares.js (= the order of SOULS in src/souls.js). A crystal has the colour of its creature and the creature itself inside; those of bosses are
set in gold, those of mini-bosses in silver.
usage: bake_souls.py <dir> [souls.png]     in <dir>: <kind>.png = the first picture of each creature standing, seen from the front, css.json = { kind: '#colour' or '' },
                                           rank.json = { kind: 0 | 1 mini-boss | 2 boss } (all from the running game: reel() of src/errand.js, KINDS, BEASTS)"""
import sys, os, re, json, colorsys
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); D = sys.argv[1] if len(sys.argv) > 1 else sys.exit(__doc__); OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', 'assets', 'wear', 'souls.png')
SRC = open(os.path.join(HERE, '..', 'src', 'souls.js')).read(); KINDS = re.findall(r'(\w+): (?:arm|hat|mask|mouth)\(\{', SRC); CSS = json.load(open(D + '/css.json')); RANK = json.load(open(D + '/rank.json'))
hexa = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
def tone(rgb, l, s=1.0): h, _, k = colorsys.rgb_to_hls(*(v / 255 for v in rgb)); return tuple(round(v * 255) for v in colorsys.hls_to_rgb(h, l, min(1, k * s)))
def colour(im):
    """the liveliest colour of a picture"""
    b = {}
    for r, g, bl, a in zip(*[iter(im.tobytes())] * 4):
        if a < 200: continue
        h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, bl / 255); w = s * (1 - abs(l - 0.5) * 2); q = b.setdefault(int(h * 12), [0, 0, 0, 0]); q[0] += w; q[1] += r * w; q[2] += g * w; q[3] += bl * w
    w, r, g, bl = max(b.values()); return (r / w, g / w, bl / w) if w > 2 else (150, 190, 230)
GEM = [(14, 1), (15, 1), (25, 8), (25, 21), (15, 28), (14, 28), (4, 21), (4, 8)]
def gem(kind):
    pic = Image.open(f'{D}/{kind}.png').convert('RGBA'); c = hexa(CSS[kind]) if CSS[kind] else colour(pic); r = RANK[kind]; im = Image.new('RGBA', (30, 30)); d = ImageDraw.Draw(im)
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
STRIP = [ore('#c98242', vein='#ffd9a0'), ore('#9db4dc', shine=1, vein='#f4faff'), ore('#5a6fe0', shine=2, vein='#ffe9a0'), ore('#4fc7b4', spikes=True, shine=1), ore('#ea4a34', spikes=True, shine=2), ore('#f4c23c', spikes=True, shine=4)] + [gem(k) for k in KINDS]
out = Image.new('RGBA', (30 * len(STRIP), 30)); [out.paste(s, (i * 30, 0)) for i, s in enumerate(STRIP)]; out.save(OUT, optimize=True); print(len(STRIP), 'pictures', out.size, os.path.getsize(OUT), 'bytes')
