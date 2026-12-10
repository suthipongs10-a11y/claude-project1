"""One small atlas with the first idle frame of every 96 px sheet, for the DOM portraits.

The hub lists up to 180 knights; pointing each card at its full sheet made the browser decode
hundreds of megabytes of images. Run after build_all.py (which calls this itself).
Writes game/public/assets/portraits.webp and game/src/ui/portraits.json.
"""
import json
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(HERE, '..', 'game', 'public', 'assets')
OUT_JSON = os.path.join(HERE, '..', 'game', 'src', 'ui', 'portraits.json')
CELL, COLS = 96, 16


def build():
    with open(os.path.join(ASSETS, 'sprites.json')) as fh:
        man = json.load(fh)
    keys = [k for k, v in man.items() if v['cell'] == CELL and 'idle' in v['anims']]
    rows = (len(keys) + COLS - 1) // COLS
    atlas = Image.new('RGBA', (COLS * CELL, rows * CELL), (0, 0, 0, 0))
    for i, k in enumerate(keys):
        v = man[k]
        with Image.open(os.path.join(ASSETS, v['file'])) as im:
            y = v['anims']['idle']['row'] * CELL
            atlas.paste(im.convert('RGBA').crop((0, y, CELL, y + CELL)), ((i % COLS) * CELL, (i // COLS) * CELL))
    atlas.save(os.path.join(ASSETS, 'portraits.webp'), lossless=True, method=6, exact=True)
    with open(OUT_JSON, 'w') as fh:
        json.dump({'cell': CELL, 'cols': COLS, 'index': {k: i for i, k in enumerate(keys)}}, fh, separators=(',', ':'))
    print(f'portraits: {len(keys)} cells, {atlas.size[0]}x{atlas.size[1]}')


if __name__ == '__main__':
    build()
