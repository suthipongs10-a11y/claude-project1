#!/usr/bin/env python3
"""The small heads on the buttons of the page where a traveller is made (src/title.js): assets/wear/hairs.png, a row for each sex, first the
bare head, then every style of hair as it hangs from the front. They are cut out of the baked sheets, so run this after them:

    python3 tools/bake_heads.py
"""
import json, os, struct, zlib
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); WEAR = os.path.join(HERE, '..', 'assets', 'wear'); HEAD = 30; STYLES = 8

def sheet(name):
    path = os.path.join(WEAR, name + '.png'); raw = open(path, 'rb').read(); p = 8; meta = None
    while p + 12 <= len(raw):
        n, kind = struct.unpack('>I4s', raw[p:p + 8])
        if kind == b'cuTs': meta = json.loads(zlib.decompress(raw[p + 8:p + 8 + n]))
        p += 12 + n
    return Image.open(path).convert('RGBA'), meta

def front(name):
    """the first picture of standing still, seen from the front, on a card of the size of its body"""
    pic, m = sheet(name); a = m['anims']['idle']; k = a['start'] * 8 * 6; x, y, w, h, ox, oy = m['cut'][k:k + 6]; card = Image.new('RGBA', (96, 96)); card.paste(pic.crop((x, y, x + w, y + h)), (ox + 8, oy + 8)); return card

out = Image.new('RGBA', (HEAD * (STYLES + 1), HEAD * 2))
for row, sex in enumerate('mf'):
    hair = [front(f"hair{'_%d' % n if n > 1 else ''}_{sex}") for n in range(1, STYLES + 1)]
    boxes = [h.getbbox() for h in hair]; top = min(b[1] for b in boxes); mid = (boxes[0][0] + boxes[0][2]) // 2; x, y = mid - HEAD // 2, top
    print(sex, 'cut at', x, y, 'styles', boxes)
    for i, card in enumerate([front(f'body_novice_{sex}')] + hair): out.paste(card.crop((x, y, x + HEAD, y + HEAD)), (i * HEAD, row * HEAD))
out.save(os.path.join(WEAR, 'hairs.png'), optimize=True)
