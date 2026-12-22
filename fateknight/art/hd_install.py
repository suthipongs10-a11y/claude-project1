"""Put the high detail knight sheets into the game.

    python3 art/hd_install.py OUTDIR [k001 k002 ...]    # OUTDIR as filled by `hd_puppet.py build kNNN OUTDIR`

Copies each sheet over the old one, rewrites its entry in sprites.json (cell, pivot, res, size, anims.*.at, walk
stride; rows, frame counts, speeds and contact frames stay as they were) and removes the old front / back facing
sheets, which show the old small figure. Then writes the knights' portrait atlas (portraits_hd.webp + .json).
"""
import json, os, shutil, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ASSETS = os.path.join(HERE, '..', 'game', 'public', 'assets'); MAN = os.path.join(ASSETS, 'sprites.json')


def install(src, keys):
    man = json.load(open(MAN))
    for k in keys:
        e = man[f'knight_{k}_base']; m = json.load(open(os.path.join(src, k + '.json')))
        shutil.copyfile(os.path.join(src, f'knight_{k}_base.webp'), os.path.join(ASSETS, e['file']))
        for f in e.pop('faces', {}).values():
            p = os.path.join(ASSETS, f['file'])
            if os.path.exists(p): os.remove(p)
        e.update(cell=m['cell'], pivot=m['pivot'], res=m['res'], size=m['size'])
        for n, a in e['anims'].items(): a['at'] = m['at']['attack' if n == 'cast' and a['frames'] == 6 else n]      # archers cast with their shot
        e['anims']['walk']['stride'] = m['stride']
    json.dump(man, open(MAN, 'w'), separators=(',', ':'))


def portraits(C=120, cols=16):
    """The figure of the first idle frame, C sheet px square round the body, one cell per knight."""
    man = json.load(open(MAN)); ks = [k for k, v in man.items() if v.get('res') and k.startswith('knight_')]
    A = Image.new('RGBA', (cols * C, -(-len(ks) // cols) * C))
    for i, k in enumerate(ks):
        v = man[k]; x, y, w, h, dx, dy = v['anims']['idle']['at']; f = Image.new('RGBA', (v['cell'],) * 2); f.paste(Image.open(os.path.join(ASSETS, v['file'])).convert('RGBA').crop((x, y, x + w, y + h)), (dx, dy))
        cx, cy = v['pivot'][0], v['pivot'][1] - 68; A.paste(f.crop((cx - C // 2, cy - C // 2, cx + C // 2, cy + C // 2)), (i % cols * C, i // cols * C))
    A.save(os.path.join(ASSETS, 'portraits_hd.webp'), quality=84, method=6, alpha_quality=100)
    json.dump(dict(cell=C, cols=cols, index={k: i for i, k in enumerate(ks)}), open(os.path.join(HERE, '..', 'game', 'src', 'ui', 'portraitsHd.json'), 'w'), separators=(',', ':'))


if __name__ == '__main__':
    src = sys.argv[1]; keys = sys.argv[2:] or sorted(f[:-5] for f in os.listdir(src) if f.endswith('.json')); install(src, keys); portraits(); print(len(keys), 'installed')
