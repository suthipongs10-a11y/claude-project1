"""One strip of 30 x 30 pictures for the bag, in the order of ICONS in src/wares.js: what bake_wear draws (hats, masks, weapons and the
first materials, 61), behind it what bake_goods.py draws (food, lures and gear for companions, 40), behind that what bake_eggs.py draws
(4 lures, 14 eggs, 2 lamps, 20), then what the four far lands leave behind (LATE in src/wares.js, 16: bake_wear <dir> late), and last the
20 pairs of wings and the 20 hats of the fashion house (bake_wings <dir> icons, bake_wear <dir> fashion).
usage: pack_icons.py <strip of 61.png> [goods.png] [icons.png]      makes the whole strip, what comes behind the 121 is taken from the strip that is there
       pack_icons.py --append [icons.png]                           keeps the first 101 pictures and those behind the 121 as they are and puts the 20
                                                                    of bake_eggs.py between them, or in place of older ones (needs numpy, pillow)
       pack_icons.py --late <late.pam> [icons.png]                  keeps the first 121 as they are and puts the 16 of the far lands behind them
       pack_icons.py --last <dir> [icons.png]                       keeps the first 137 as they are and puts wings and fashion hats behind them, in the
                                                                    order of src/wares.js. In <dir>: wings.pam, fashion.pam, and wings.txt, fashion.txt = what the two bakers say to 'list'
       pack_icons.py --ways <strip> <strip> ... --legend <wings.pam> [--to icons.png]   keeps the first 177 as they are and puts the 75 weapons of the ways behind them
                                                                    (one strip for every baker, together in the order of ARMORY in src/ways.js), then the 6 wings of legend, in wings.pam the last but the 6 of the Gods
       pack_icons.py --gear <gear.pam> [souls.png]                  puts the armour, shields, cloaks, shoes, rings and oils of bake_gear.cpp behind the ores and crystals of bake_souls.py
       pack_icons.py --guild <guildgear.pam> [souls.png] [n]        what the guild shop has and the crystal of the oath, behind the first n pictures (without n: behind all of them); so also <spoils.pam>, what only one land has, and the icons.png of bake_boxes.py (n = 270)
       pack_icons.py --sets <wings.pam> <editions.pam> [souls.png] [n]   the three sets of the shop for diamonds behind the first n pictures (without n: behind all of them):
                                                                    bake_wings <dir> icons dawn,dusk,moon and bake_wear <dir> editions
       pack_icons.py --event <wings.pam> <editions.pam> [souls.png] [n]  behind those (the first n pictures) and before the three boxes: the two pairs of dragon wings of the shop, the two pairs that only the boxes have,
                                                                    and what the closed beta has: bake_wings <dir> icons drake,solar,river,wild,crystal and bake_wear <dir> editions
       pack_icons.py --gods <gods.pam> <wings.pam> <godgear.pam> [souls.png]   the 22 things of the Gods at the very end of that strip: 6 hats and 6 weapons (bake_wear <dir> gods),
                                                                    6 pairs of wings (the last of wings.pam), then armour, shoes, ring and eye (bake_gear <dir> gods)
       pack_icons.py --cash <fashion.pam> <wings.pam> <tonics.png> [souls.png]   the 16 things of the shop for diamonds, behind those of the Gods at the very end of that strip:
                                                                    6 hats (the last of fashion.pam), 4 pairs of wings (the last but 12 of wings.pam), 6 of bake_tonics.py
       pack_icons.py --trophies <trophy.pam> <trophies.pam> [souls.png] [n]   what the great bosses leave behind and the plain things of the smith, behind the first n pictures (without n: behind all of them):
                                                                    bake_gear <dir> trophy and bake_wear <dir> trophies. The second form of a hat is the first in the colours of src/awake.js
In the sheets of the hero magenta stands for the light of the element and is coloured while playing; a picture in the bag is not, so it gets its colour here."""
import sys, os, re
from PIL import Image
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'wear'); WEAR, GOODS, EGGS, LATE = 61, 40, 20, 16; OLD = WEAR + GOODS; ALL = OLD + EGGS
def lit(s, light):
    """gives the light in some pictures of a strip its colour"""
    px = s.load()
    for i, c in light.items():
        for x in range(i * 30, i * 30 + 30):
            for y in range(30):
                r, g, b_, al = px[x, y]
                if al and r == b_ and r > g and g in (0, 96, 192): k = r / 255 * (0.82 if g == 0 and r == 255 else 1); w = 0.5 if g == 192 else 0; px[x, y] = tuple(round((v * (1 - w) + 255 * w) * k * (0.62 if r < 255 else 1)) for v in c) + (al,)
    return s
def whole(a, b):
    """the first 101, from what the two older bakers drew"""
    assert a.size == (WEAR * 30, 30) and b.size == (GOODS * 30, 30), (a.size, b.size)
    LIGHT = {24: (255, 214, 120), 31: (240, 228, 200), 32: (176, 255, 200), 33: (196, 236, 255), 34: (255, 204, 104), 35: (255, 240, 140)}
    s = Image.new('RGBA', (OLD * 30, 30)); s.paste(a, (0, 0)); s.paste(b, (WEAR * 30, 0)); return lit(s, LIGHT)
def far(f):
    """the 16 of the far lands from a .pam or .png: the thread of the web and the strings of the two bows are light"""
    s = image(f)
    assert s.size == (LATE * 30, 30), s.size; return lit(s, {2: (238, 132, 228), 4: (125, 240, 176), 5: (205, 232, 74)})
def image(f):
    if not f.endswith('.pam'): return Image.open(f).convert('RGBA')
    head, body = open(f, 'rb').read().split(b'ENDHDR\n', 1); k = dict(l.split(b' ', 1) for l in head.split(b'\n')[1:] if b' ' in l); return Image.frombytes('RGBA', (int(k[b'WIDTH']), int(k[b'HEIGHT'])), body)
def newest(d):
    """the wings and the hats of the fashion house, in the order of src/wares.js"""
    src = open(os.path.join(W, '../../src/wares.js')).read(); out = Image.new('RGBA', (40 * 30, 30)); at = 0
    for f, want in (('wings', re.findall(r"^  (\w+)wing: (?:wing|dear\(wing(?=\('ปีกแสงเหนือ'))\(", src, re.M)), ('fashion', re.findall(r"^  (\w+): chic\(", src, re.M))):
        have = [n for n in (l.split()[0].removeprefix('hat_') for l in open(f'{d}/{f}.txt') if l.strip()) if n in want]; every = [l.split()[0].removeprefix('hat_') for l in open(f'{d}/{f}.txt') if l.strip()]; s = image(f'{d}/{f}.pam'); at0 = every if s.width == len(every) * 30 else have; assert len(want) == 20 and sorted(have) == sorted(want) and s.size == (len(at0) * 30, 30), (f, have, want, s.size)
        for n in want: i = at0.index(n); out.paste(s.crop((i * 30, 0, i * 30 + 30, 30)), (at, 0)); at += 30
    return out
def dyed(s):
    """the six wings of legend, baked in violet and rose, each in the colour its class has in src/wares.js: the same change as tinted() in src/look.js"""
    import colorsys; css = re.findall(r"legend\('(\w+)', '[^']+', '#(\w{6})'", open(os.path.join(W, '../../src/wares.js')).read()); assert [c for c, _ in css] == ['knight', 'mage', 'archer', 'priest', 'assassin', 'merchant'], css; rgb = lambda v: (v >> 16, v >> 8 & 255, v & 255); rim = lambda c, f: (int(c[0] * f + 10), int(c[1] * f + 6), int(c[2] * f + 16)); p = s.load()
    for i, (_, c) in enumerate(css):
        h, _, k = colorsys.rgb_to_hls(*(int(c[j:j + 2], 16) / 255 for j in (0, 2, 4))); to = {}
        for old, L, turn, m in (((0x3a1c5c, 0x6c3aa0, 0x9c64d4, 0xc89cf4, 0xf0dcff), (0.17, 0.33, 0.5, 0.68, 0.88), 0, 0.72), ((0x5c1c4c, 0xa83c80, 0xe46cb0, 0xffa4d4, 0xffe0f4), (0.36, 0.54, 0.68, 0.82, 0.94), 0.03, 1.15)):
            a = [rgb(v) for v in old]; b = [tuple(round(v * 255) for v in colorsys.hls_to_rgb((h + turn) % 1, l, min(1, k * m))) for l in L]; to |= dict(zip(a, b)); to |= {rim(a[0], f): rim(b[0], f) for f in (0.5, 0.8)}
        for y in range(30):
            for x in range(i * 30, i * 30 + 30):
                if p[x, y][:3] in to: p[x, y] = (*to[p[x, y][:3]], p[x, y][3])
    return s
arg = sys.argv[1:]
if not arg: sys.exit(__doc__)
FULL = [n * 30 for n in (ALL, ALL + LATE, ALL + LATE + 40, ALL + LATE + 40 + 75 + 6)]   # how long the strip may be: it has grown four times
icons = lambda i: arg[i] if len(arg) > i else os.path.join(W, 'icons.png')
SOUL = 6 + len(re.findall(r'\w+: (?:arm|hat|mask|mouth|armor|shield|cape|shoes|ring)\(\{', open(os.path.join(W, '../../src/souls.js')).read()))   # in souls.png: ores and boosts, then the crystals
sharp = lambda g: (g.putdata([(r, a, b, 255 if o > 127 else 0) for r, a, b, o in g.getdata()]), g)[1]
CASH = 16 + 4   # with the four of the welcome set, which stand at the very end
if arg[0] == '--cash':
    to = arg[4] if len(arg) > 4 else os.path.join(W, 'souls.png'); old = Image.open(to).convert('RGBA'); h, w, q = (sharp(image(f)) for f in arg[1:4]); assert h.width >= 180 and w.width >= 480 and q.width == 180, (h.size, w.size, q.size)
    n = len(re.findall(r"^  (?!god|guild|pact|.*own: )\w+: (?:armor|shield|cape|shoes|ring)\(", open(os.path.join(W, '../../src/gear.js')).read(), re.M)) + len(re.findall(r'\bcoat\w+:', open(os.path.join(W, '../../src/kinds.js')).read())); KEEP = SOUL + n + 22; assert old.width // 30 in (KEEP, KEEP + CASH), (old.size, KEEP)
    s = Image.new('RGBA', ((KEEP + CASH) * 30, 30)); s.paste(old.crop((0, 0, KEEP * 30, 30)), (0, 0)); s.paste(h.crop((h.width - 180, 0, h.width, 30)), (KEEP * 30, 0)); s.paste(w.crop((w.width - 480, 0, w.width - 360, 30)), ((KEEP + 6) * 30, 0)); s.paste(q, ((KEEP + 10) * 30, 0)); s.save(to, optimize=True); print(s.size); sys.exit()
if arg[0] == '--sets':   # at the very end; run again it replaces them. A pair of wings and what goes on the face with it, set by set
    to = arg[3] if len(arg) > 3 else os.path.join(W, 'souls.png'); old = Image.open(to).convert('RGBA'); w, f = (sharp(image(q)) for q in arg[1:3]); wings, faces = ['dawn', 'dusk', 'moon'], ['kitsune', 'whiterose', 'kage']; assert w.width == 90 and f.width in (90, 120); ids = re.findall(r'(\w+): rare\(', open(os.path.join(W, '../../src/wares.js')).read()); assert len(ids) == 8 and [ids.pop(), ids.pop()] == ['solarwing', 'drakewing'], ids
    n = int(arg[4]) if len(arg) > 4 else old.width // 30; s = Image.new('RGBA', ((n + 6) * 30, 30)); s.paste(old.crop((0, 0, n * 30, 30)), (0, 0))
    for i, id in enumerate(ids): k = wings.index(id[:-4]) if id.endswith('wing') else faces.index(id); s.paste((w if id.endswith('wing') else f).crop((k * 30, 0, k * 30 + 30, 30)), ((n + i) * 30, 0))
    s.save(to, optimize=True); print(s.size); sys.exit()
if arg[0] == '--event':   # before the boxes, which are the last three; run again it replaces them. The two pairs of dragon wings, what only the boxes have, then the presents of the closed beta (their hats are the last pictures of the editions)
    to = arg[3] if len(arg) > 3 else os.path.join(W, 'souls.png'); old = Image.open(to).convert('RGBA'); w, f = (sharp(image(q)) for q in arg[1:3]); src = open(os.path.join(W, '../../src/wares.js')).read(); ids = ['drakewing', 'solarwing'] + re.findall(r'(\w+): boxed\(', src) + re.findall(r'(\w+): event\(', src)
    wings, hats = ['drakewing', 'solarwing', 'riverwing', 'wildwing', 'crystalwing'], ['pioneer', 'moonhat', 'plumehat']; assert w.width == 150 and f.width == 180 and sorted(ids) == sorted(wings + hats), (w.size, f.size, ids)
    k = len(ids); n = int(arg[4]) if len(arg) > 4 else old.width // 30 - k - 3; s = Image.new('RGBA', ((n + k + 3) * 30, 30)); s.paste(old.crop((0, 0, n * 30, 30)), (0, 0)); s.paste(old.crop((old.width - 90, 0, old.width, 30)), ((n + k) * 30, 0))
    for i, id in enumerate(ids): g, j = (w, wings.index(id)) if id in wings else (f, 3 + hats.index(id)); s.paste(g.crop((j * 30, 0, j * 30 + 30, 30)), ((n + i) * 30, 0))
    s.save(to, optimize=True); print(s.size); sys.exit()
if arg[0] == '--trophies':   # at the very end; run again with n it replaces them
    to = arg[3] if len(arg) > 3 else os.path.join(W, 'souls.png'); old = Image.open(to).convert('RGBA'); g, h = (sharp(image(q)) for q in arg[1:3]); read = lambda f: open(os.path.join(W, '../../', f)).read()
    hats = [m for q in 'abcd' for m in re.findall(r'\{"hat_(\w+helm)", ', read(f'tools/wear/trophy_{q}.h'))]; goods = re.findall(r'^ *(?://|/\*\*?) ?ORDER: (.*)$', read('tools/wear/trophy_g1.h') + '\n' + read('tools/wear/trophy_g2.h'), re.M); goods = ' '.join(goods).split(); assert (g.width, h.width) == (len(goods) * 30, len(hats) * 30), (g.size, len(goods), h.size, len(hats))
    lair = [b[:-4] for b in re.findall(r'^  (\w+rise): ', read('src/awake.js'), re.M)]; new = arg[5].split(',') if len(arg) > 5 else sys.exit('the order comes from src/wares.js: node --input-type=module -e "import { NEW } from \'../src/wares.js\'; console.log(NEW.slice(n).join())"'); n = int(arg[4]); s = Image.new('RGBA', ((n + len(new)) * 30, 30)); s.paste(old.crop((0, 0, n * 30, 30)), (0, 0))
    hexa = lambda t: [tuple(bytes.fromhex(c)) for c in t.split()]; rim = lambda c, f: (int(c[0] * f) + 10, int(c[1] * f) + 6, int(c[2] * f) + 16)
    def woken(b, i):
        m = {}
        for a, c in re.findall(r"\['([0-9a-f ]+)', '([0-9a-f ]+)'\]", re.search(rf'^  {b}rise: (.*)$', read('src/awake.js'), re.M)[1]): A, C = hexa(a), hexa(c); m.update(zip(A, C)); m.update({rim(A[0], f): rim(C[0], f) for f in (.5, .8)})
        i = i.copy(); i.putdata([(*m.get(p[:3], p[:3]), p[3]) for p in i.getdata()]); return i
    for i, id in enumerate(new):
        if id.endswith('rise') and id[:-4] in lair: k = hats.index(id[:-4] + 'helm'); q = woken(id[:-4], h.crop((k * 30, 0, k * 30 + 30, 30)))
        else: src, L = (h, hats) if id in hats else (g, goods); k = L.index(id); q = src.crop((k * 30, 0, k * 30 + 30, 30))
        s.paste(q, ((n + i) * 30, 0))
    s.save(to, optimize=True); print(s.size); sys.exit()
if arg[0] == '--guild':   # at the very end; run again it replaces them
    to = arg[2] if len(arg) > 2 else os.path.join(W, 'souls.png'); old = Image.open(to).convert('RGBA'); g = sharp(image(arg[1])); n = int(arg[3]) if len(arg) > 3 else old.width // 30; s = Image.new('RGBA', (n * 30 + g.width, 30)); s.paste(old.crop((0, 0, n * 30, 30)), (0, 0)); s.paste(g, (n * 30, 0)); s.save(to, optimize=True); print(s.size); sys.exit()
if arg[0] == '--gods':
    to = arg[4] if len(arg) > 4 else os.path.join(W, 'souls.png'); old = Image.open(to).convert('RGBA'); a, w, g = (sharp(image(f)) for f in arg[1:4]); KEEP = SOUL + len(re.findall(r"^  (?!god|guild|pact|.*own: )\w+: (?:armor|shield|cape|shoes|ring)\(", open(os.path.join(W, '../../src/gear.js')).read(), re.M)) + len(re.findall(r'\bcoat\w+:', open(os.path.join(W, '../../src/kinds.js')).read()))
    assert a.width == 12 * 30 and g.width == 4 * 30 and w.width >= 180 and old.width // 30 in (KEEP, KEEP + 22, KEEP + 22 + CASH), (a.size, w.size, g.size, old.size, KEEP, 'a crystal is missing? bake_souls.py --add'); lit(a, {6: (255, 196, 96), 7: (124, 206, 255), 8: (128, 255, 170), 9: (255, 240, 176), 10: (160, 112, 255), 11: (255, 140, 52)})
    rest = old.crop(((KEEP + 22) * 30, 0, max(old.width, (KEEP + 22) * 30), 30)); s = Image.new('RGBA', ((KEEP + 22) * 30 + rest.width, 30)); s.paste(rest, ((KEEP + 22) * 30, 0)) if rest.width else 0; s.paste(old.crop((0, 0, KEEP * 30, 30)), (0, 0)); s.paste(a, (KEEP * 30, 0)); s.paste(w.crop((w.width - 180, 0, w.width, 30)), ((KEEP + 12) * 30, 0)); s.paste(g, ((KEEP + 18) * 30, 0)); s.save(to, optimize=True); print(s.size); sys.exit()
if arg[0] == '--gear':
    to = arg[2] if len(arg) > 2 else os.path.join(W, 'souls.png'); old = Image.open(to).convert('RGBA'); g = image(arg[1]); n = g.width // 30; src = lambda f: open(os.path.join(W, '../../src', f)).read()
    want = len(re.findall(r"^  (?!god|guild|pact|.*own: )\w+: (?:armor|shield|cape|shoes|ring)\(", src('gear.js'), re.M)) + len(re.findall(r'\bcoat\w+:', src('kinds.js'))); KEEP = SOUL; end = (22 + CASH) * 30 if old.width >= (KEEP + 22 + CASH) * 30 else 0; tail = old.crop((old.width - end, 0, old.width, 30))   # what the Gods have and the shop for diamonds stays behind it, also when there is more to wear than before
    assert n == want, (n, want); assert old.width >= KEEP * 30 and (tail.width in (0, 660, 660 + CASH * 30)), (old.size, KEEP, 'a crystal is missing? bake_souls.py --add')
    sharp(g); s = Image.new('RGBA', ((KEEP + n) * 30 + tail.width, 30)); s.paste(tail, ((KEEP + n) * 30, 0)) if tail.width else 0; s.paste(old.crop((0, 0, KEEP * 30, 30)), (0, 0)); s.paste(g, (KEEP * 30, 0)); s.save(to, optimize=True); print(s.size); sys.exit()
if arg[0] == '--ways':
    import argparse; a = argparse.ArgumentParser(); a.add_argument('--ways', nargs='+'); a.add_argument('--legend'); a.add_argument('--to', default=os.path.join(W, 'icons.png')); a = a.parse_args(arg); KEEP = ALL + LATE + 40; old = image(a.to); assert old.width >= KEEP * 30, old.size
    css = re.findall(r"\['[^']+', (?:null|'\w+'), [\d.]+, '#(\w{6})'\]", open(os.path.join(W, '../../src/ways.js')).read()); L = [image(f) for f in a.ways]; n = sum(i.width for i in L) // 30; assert n == len(css) == 75, (n, len(css)); s = Image.new('RGBA', ((KEEP + 75 + 6) * 30, 30)); at = 0; arms = Image.new('RGBA', (75 * 30, 30))
    for i in L: arms.paste(i, (at, 0)); at += i.width
    s.paste(old.crop((0, 0, KEEP * 30, 30)), (0, 0)); s.paste(lit(arms, {i: tuple(int(c[j:j + 2], 16) for j in (0, 2, 4)) for i, c in enumerate(css)}), (KEEP * 30, 0)); w = image(a.legend) if a.legend else old.crop((max(0, old.width - 180), 0, old.width, 30)); w = w.crop((w.width - 360, 0, w.width - 180, 30)) if a.legend else w; s.paste(dyed(w) if a.legend else w, ((KEEP + 75) * 30, 0)); s.save(a.to, optimize=True); sys.exit(f'{a.to} {s.size}')
if arg[0] == '--late': out = icons(2); old = image(out); assert old.width in FULL and old.height == 30, old.size; f = far(arg[1]); rest = old.crop(((ALL + LATE) * 30, 0, max(old.width, (ALL + LATE) * 30), 30)); last = Image.new('RGBA', (f.width + rest.width, 30)); last.paste(f, (0, 0)); last.paste(rest, (f.width, 0)) if rest.width else 0; new = old.crop((OLD * 30, 0, ALL * 30, 30))
elif arg[0] == '--last': out = icons(2); old = image(out); assert old.width in FULL[1:], old.size; tail = old.crop(((ALL + LATE + 40) * 30, 0, max(old.width, (ALL + LATE + 40) * 30), 30)); last = Image.new('RGBA', ((LATE + 40) * 30 + tail.width, 30)); last.paste(tail, ((LATE + 40) * 30, 0)) if tail.width else 0; last.paste(old.crop((ALL * 30, 0, (ALL + LATE) * 30, 30)), (0, 0)); last.paste(newest(arg[1]), (LATE * 30, 0)); new = old.crop((OLD * 30, 0, ALL * 30, 30))
else:
    from bake_eggs import strip
    out = icons(1 if arg[0] == '--append' else 2); was = image(out) if os.path.exists(out) else None; last = was.crop((ALL * 30, 0, was.width, 30)) if was and was.width > ALL * 30 else None   # what is behind stays as it is
    if arg[0] == '--append': old = was; assert old and old.width in (OLD * 30, *FULL) and old.height == 30, out
    else: old = whole(image(arg[0]), image(arg[1] if len(arg) > 1 else os.path.join(W, 'goods.png')))
    new = Image.fromarray(strip()); assert new.size == (EGGS * 30, 30), new.size
s = Image.new('RGBA', (ALL * 30 + (last.width if last else 0), 30)); s.paste(old.crop((0, 0, OLD * 30, 30)), (0, 0)); s.paste(new, (OLD * 30, 0))
if last: s.paste(last, (ALL * 30, 0))
s.save(out, optimize=True); print(out, s.size)
