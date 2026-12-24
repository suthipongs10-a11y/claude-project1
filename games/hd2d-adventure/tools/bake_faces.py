"""Draws assets/faces.png for the class picker: every class standing at ease, 12 frames of 56x72 in a row, one row per class.
    python3 tools/bake_faces.py      (after pack_sprites.py; reads the packed sheets in assets/)"""
import json, os
import numpy as np
from PIL import Image
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets'); CW, CH = 56, 72
LOOK = [('hero', '5fcbff'), ('mage', 'ff8b3d'), ('archer', '7df0b0'), ('priest', 'ffe08a'), ('assassin', 'f06ad0')]        # class sheet, colour of the glowing parts
out = Image.new('RGBA', (CW * 12, CH * len(LOOK)))
for row, (name, css) in enumerate(LOOK):
    sheet = Image.open(f'{A}/{name}.png').convert('RGBA'); m = json.load(open(f'{A}/{name}.json')); q = m['anims']['idle']; glow = np.array([int(css[i:i + 2], 16) for i in (0, 2, 4)], float)
    for f in range(12):
        x, y, w, h, ox, oy = m['cut'][(q['start'] + f) * 8 * 6:][:6]; full = Image.new('RGBA', (m['fw'], m['fh'])); full.paste(sheet.crop((x, y, x + w, y + h)), (ox, oy))
        c = full.crop((m['fw'] // 2 - CW // 2, m['base'] - CH + 6, m['fw'] // 2 + CW // 2, m['base'] + 6)); p = np.array(c).astype(float); r, g, b = p[..., 0], p[..., 1], p[..., 2]; key = ((np.minimum(r, b) - g > 20) & (np.abs(r - b) < 6)).astype(float)[..., None]
        lit, core = (r / 255)[..., None], (g / 255)[..., None]; p[..., :3] = p[..., :3] * (1 - key) + np.clip(glow * lit * 1.05 + 255 * core * 1.1, 0, 255) * key; out.paste(Image.fromarray(p.astype(np.uint8)), (f * CW, row * CH))
a = np.array(out); pal, idx = np.unique(a.reshape(-1, 4).copy().view(np.uint32), return_inverse=True)
if len(pal) <= 256:
    pal = pal.view(np.uint8).reshape(-1, 4); p = Image.fromarray(idx.reshape(a.shape[:2]).astype(np.uint8), 'P'); p.putpalette(pal[:, :3].tobytes()); p.save(f'{A}/faces.png', optimize=True, transparency=pal[:, 3].tobytes())
else: out.save(f'{A}/faces.png', optimize=True)
print(out.size, len(pal), 'colours', os.path.getsize(f'{A}/faces.png'), 'bytes')
