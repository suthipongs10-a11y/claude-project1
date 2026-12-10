"""Pack a PixelLab character export (unzipped) into a FATEKNIGHT sheet for the ?pl=1 comparison test.
usage: python3 art/pixellab_pack.py <export_dir> <out.webp>   (prints the sheet meta as JSON)
Rows reuse what was generated: the test set has idle / walk / attack / hurt / death only."""
import sys, glob, json
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
CELL = 124
def frames(name, drop_first=False):
    fs = sorted(glob.glob(f'{src}/Idle/animations/{name}/south-east/*.png'))
    ims = []
    for f in fs[1 if drop_first else 0:]:
        im = Image.open(f).convert('RGBA')
        c = Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0))
        c.alpha_composite(im, ((CELL - im.width) // 2, (CELL - im.height) // 2))
        ims.append(c)
    return ims
idle, walk, atk, hurt, death = frames('idle'), frames('walk_pmm', True), frames('attack'), frames('hurt_v3'), frames('death_v3')
rows = [
    ('idle', idle, dict(fps=7)),
    ('walk', walk, dict(fps=12, stride=46.0, plant=[0, 4], hz=[1.3, 1.8])),
    ('attack', atk, dict(fps=12, contact=3)),
    ('hit', hurt[:5], dict(fps=12)),
    ('guard', hurt[:3], dict(fps=10, contact=1)),
    ('death', death, dict(fps=8)),
    ('attack2', atk, dict(fps=12, contact=3)),
    ('skill', atk, dict(fps=12, contact=3)),
    ('cast', atk, dict(fps=12, contact=3)),
    ('ult', atk, dict(fps=8)),
    ('victory', idle[:4], dict(fps=6)),
    ('kneel', hurt[:4], dict(fps=10)),
    ('rise', list(reversed(hurt)), dict(fps=8)),
    ('fall', hurt[2:5], dict(fps=10)),
]
cols = max(len(r[1]) for r in rows)
sheet = Image.new('RGBA', (cols * CELL, len(rows) * CELL), (0, 0, 0, 0))
anims = {}
for y, (name, ims, extra) in enumerate(rows):
    for x, im in enumerate(ims): sheet.alpha_composite(im, (x * CELL, y * CELL))
    anims[name] = dict(row=y, frames=len(ims), **extra)
sheet.save(out, lossless=True)
bb = walk[0].getbbox()
print(json.dumps(dict(cell=CELL, pivot=[(bb[0] + bb[2]) // 2, bb[3] - 1], anims=anims)))
