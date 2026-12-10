"""Import hand-generated VFX (black background, drawn with additive blend in-game).

art/vfx_src/<set>/<name>.png  ->  game/public/assets/vfx/<name>.webp
Crop to content, crush the near-black floor to pure black (so ADD leaves no haze/box),
downscale so the longest side is MAX px, save as WebP (black bg compresses well)."""
import glob, json, os
from PIL import Image, ImageChops

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'vfx_src')
OUT = os.path.join(ROOT, '..', 'game', 'public', 'assets', 'vfx')
MAX = 512  # painted VFX display at <= ~320 screen px (world x2)
FLOOR = 14  # 0..255: anything darker becomes black

def process(path):
    im = Image.open(path).convert('RGB')
    # crush black floor: v' = max(0, v - FLOOR) * 255 / (255 - FLOOR)
    lut = [max(0, round((v - FLOOR) * 255 / (255 - FLOOR))) for v in range(256)] * 3
    im = im.point(lut)
    lum = im.convert('L').point(lambda v: 255 if v > 6 else 0)
    box = lum.getbbox() or (0, 0, *im.size)
    pad = 12
    box = (max(0, box[0] - pad), max(0, box[1] - pad), min(im.width, box[2] + pad), min(im.height, box[3] + pad))
    im = im.crop(box)
    s = min(1.0, MAX / max(im.size))
    if s < 1: im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    return im

def main():
    os.makedirs(OUT, exist_ok=True)
    meta = {}
    for f in sorted(glob.glob(os.path.join(SRC, '*', '*.png'))):
        if os.path.basename(os.path.dirname(f)) in ('kits', 'aura'):
            continue  # family FX kits / aura pieces have their own importers (vfx_kit.py, vfx_aura.py)
        name = os.path.splitext(os.path.basename(f))[0]
        im = process(f)
        im.save(os.path.join(OUT, name + '.webp'), quality=86, method=6)
        meta[name] = im.size
        print(f'vfx {name}: {im.size}')
    with open(os.path.join(OUT, 'vfx.json'), 'w') as fp: json.dump(meta, fp, indent=1)

if __name__ == '__main__':
    main()
