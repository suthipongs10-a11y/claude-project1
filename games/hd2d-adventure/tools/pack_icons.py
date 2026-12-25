"""One strip of 30 x 30 pictures for the bag, in the order of ITEMS in src/wares.js: what bake_wear draws (hats, masks, weapons and the
first materials, 61) and behind it what bake_goods.py draws (food, lures and gear for companions, 40).
usage: pack_icons.py <strip of 61.png> [goods.png] [icons.png]   (needs pillow)"""
import sys, os
from PIL import Image
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'wear')
a = Image.open(sys.argv[1]).convert('RGBA'); b = Image.open(sys.argv[2] if len(sys.argv) > 2 else os.path.join(W, 'goods.png')).convert('RGBA'); out = sys.argv[3] if len(sys.argv) > 3 else os.path.join(W, 'icons.png')
assert a.size == (61 * 30, 30) and b.size == (40 * 30, 30), (a.size, b.size)
s = Image.new('RGBA', (101 * 30, 30)); s.paste(a, (0, 0)); s.paste(b, (61 * 30, 0)); s.save(out, optimize=True); print(out, s.size)
