"""The box with lures in it: a wooden crate with a leaf-green lid, a straw ribbon and the print of a paw.
    python3 bake_lurebox.py            (needs numpy, pillow) adds its picture to assets/wear/souls.png (place AT) and its row to assets/boxes.png
    python3 bake_lurebox.py folder     writes only a preview there
It is the gift box of bake_boxes.py in other materials, with a badge instead of dots."""
import os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bake_boxes as B
AT, ROW = 295, 3; HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
hexa = lambda v: np.array([[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in v.split()], np.uint8)
B.RAMP.update(mint=hexa('2a1410 6a3c20 94592e b97c42 d9a262 f2cb90'), cream=hexa('10281c 1f6b3c 35934a 5cbb57 93dc74 d2f7a8'), coral=hexa('3c2410 a8701c d49a30 f2c454 ffe38c fff8cc'),
              warm=hexa('10301c 3aa860 7ade7c c0f78e ecffb8 fdfff0'), plum=hexa('2a1410 4a2412 6c381c 8a4c28 ab6a3c cf9460'), navy=hexa('2a1410 b89a6c dcc49a f6e6c4 fff8e4 ffffff'))
PAW = dict(o=('plum', 0), i=('navy', 4), j=('navy', 3), k=('navy', 2), p=('plum', 2), q=('plum', 3), r=('plum', 1))
BIG = '....ooooooo..../..ooiiiiiiioo../.oiiiqpiqpiijo./.oiiippippiijo./oiiqiiiiiiqpijo/oiippiqppippijo/oiippqpppippjjo/oiiiipppppiijko/oiiiqppppppijko/.oiipppprppjko./.oiijjjjjjjjko./..oojjjjjkkoo../....ooooooo....'
SMALL = '..ooooo../.oqiiiqo./oiiqiqiio/oqiiiiiqo/oiiqqqiio/oiqqqqqio/.oiqiqio./..ooooo..'
stamp = B.Scene.stamp; B.Scene.stamp = lambda s, *a, **k: s      # the paper has dots; wood has none
def crate(s, W, D, H, state, big):
    B.gift(s, W, D, H, state, big); z = D / 2; brown = ('mint',)
    if big:
        for y in (H * .36, H * .68):                             # the boards
            s.rule((-W / 2, y, z), (W / 2, y, z), None, -1, brown, parts=(1,)); s.rule((W / 2, y, z), (W / 2, y, -z), None, -1, brown, parts=(1,))
    s.hinge(); return s.badge((0, H * (.45 if big else .42), z), BIG if big else SMALL, PAW, dy=(1 if state < 2 else 0), fall=False)
def draw(n, dim, state, big, foot, cx):
    s = B.Scene(n, cx, 0); s.oy = foot - (dim['W'] / 2 * B.sy + dim['D'] / 2 * B.cy) * B.sp; return crate(s, **dim, state=state, big=big).out()
icon = draw(30, B.SMALL[0][1], 0, False, 27.2, 15); row = Image.new('RGBA', (216, 72)); [row.paste(draw(72, B.KINDS[0][1], k, True, 65, 34.5), (k * 72, 0)) for k in range(3)]
if len(sys.argv) > 1:
    os.makedirs(sys.argv[1], exist_ok=True); o = Image.new('RGBA', (216 * 5 + 300, 72 * 5), (190, 226, 226, 255)); o.alpha_composite(row.resize((216 * 5, 360), 0)); o.alpha_composite(icon.resize((240, 240), 0), (216 * 5 + 20, 20)); o.alpha_composite(icon, (216 * 5 + 20, 300)); o.save(sys.argv[1] + '/lurebox.png'); sys.exit()
f = HERE + '/wear/souls.png'; old = Image.open(f).convert('RGBA'); assert old.width >= AT * 30, old.size; o = Image.new('RGBA', ((AT + 1) * 30, 30)); o.paste(old.crop((0, 0, AT * 30, 30)), (0, 0)); o.paste(icon, (AT * 30, 0)); o.save(f, optimize=True); print(o.size)
f = HERE + '/boxes.png'; old = Image.open(f).convert('RGBA'); o = Image.new('RGBA', (216, 72 * (ROW + 1))); o.paste(old.crop((0, 0, 216, 72 * ROW)), (0, 0)); o.paste(row, (0, 72 * ROW)); o.save(f, optimize=True); print(o.size)
