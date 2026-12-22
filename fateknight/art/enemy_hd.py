"""The 47 older foes, bosses and called creatures from the owner's paintings (art/enemy_src/*.webp), jointed (art/enemy_rigs.py)
and packed exactly like the 60 painted bosses (art/boss_hd.py): `res` 2, `size`, `anims.*.each`.

    python3 art/enemy_hd.py build OUTDIR [name ...]     # name.webp + name.json in OUTDIR (nothing in the game is touched)
    python3 art/enemy_hd.py install OUTDIR [name ...]   # copy into the game, rewrite the entries of sprites.json, drop the old views
"""
import json, os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import boss_cutout as bc
import boss_hd as bh
import boss_puppet as bp
from enemy_rigs import UNITS

SRC = os.path.join(bp.HERE, 'enemy_src')
GRID = dict(B1=(6, 3), B2=(6, 3), B3=(4, 2), B4=(3, 3), E1=(10, 5), E2=(10, 5), E3=(8, 4))      # figures, columns
RES = 2          # sheet px per world px: the battle shows 2 screen px per world px

# motion of the roles boss_puppet does not have
def _more(role, **rows):
    for k, v in bp.TRACKS.items(): v[role] = rows.get(k, [0] * len(v['head']))

_more('low', idle=bp._s(6, 2.5), walk=bp._s(8, 6, .1), attack=[-40, -82, 16, 12, 5, 0], attack2=[-48, -104, 22, 16, 6, 0], hit=[10, 15, 7, 0], guard=[-22, -40, -40, -20, 0], death=[4, 12, 22, 32, 38, 40],
      skill=[-28, -66, -98, -108, 22, 15, 6, 0], cast=[-12, -28, -44, -52, -14, -8, -3, 0], ult=[-20, -46, -62, -62, -26, 0], victory=[-22, -58, -58, -22], stomp=[-14, -36, -56, 14, 9, 3, 0], roar=[-12, -26, -38, -38, -15, 0], howl=[-10, -22, -30, -26, -12, 0], charge=[-10, -16, -10, -16])
_more('bow', idle=bp._s(6, 1.2), walk=bp._s(8, 3, .1), attack=[-5, -8, 5, 3, 1, 0], attack2=[-9, -15, 6, 4, 1, 0], hit=[-6, -9, -4, 0], guard=[6, 11, 11, 6, 0], death=[5, 14, 28, 42, 52, 55], skill=[-6, -12, -18, -20, 7, 4, 1, 0],
      cast=[-5, -10, -15, -17, 6, 4, 1, 0], ult=[-8, -16, -22, -22, -9, 0], victory=[-5, -12, -12, -5], stomp=[-3, -8, -12, 6, 4, 1, 0], roar=[-3, -7, -10, -10, -4, 0], howl=[-3, -7, -10, -9, -4, 0], charge=[4, 6, 4, 6])
_more('draw', idle=bp._s(6, -2), walk=bp._s(8, 12), attack=[34, 26, -20, -12, -4, 0], attack2=[40, 30, -26, -15, -5, 0], hit=[10, 15, 7, 0], guard=[12, 22, 22, 10, 0], death=[-5, -13, -25, -36, -43, -45], skill=[30, 38, 34, 28, -28, -16, -6, 0],
      cast=[28, 36, 32, 26, -24, -14, -5, 0], ult=[14, 30, 40, 40, 18, 0], victory=[10, 26, 26, 10], stomp=[-6, -15, -22, 18, 10, 4, 0], roar=[-8, -15, -22, -22, -9, 0], howl=[-5, -11, -14, -12, -6, 0], charge=[-12, -8, -12, -8])
_more('staff', idle=bp._s(6, 1), walk=bp._s(8, 2.5, .1), attack=[-8, -16, 20, 14, 5, 0], attack2=[-10, -22, 26, 19, 7, 0], hit=[-5, -8, -4, 0], guard=[5, 10, 10, 5, 0], death=[4, 12, 24, 38, 48, 50], skill=[-6, -14, -21, -24, 20, 14, 5, 0],
      cast=[-4, -9, -14, -17, 9, 6, 2, 0], ult=[-7, -15, -20, -20, -8, 0], victory=[-4, -9, -9, -4], stomp=[-4, -10, -15, 11, 7, 2, 0], roar=[-3, -7, -10, -10, -4, 0], howl=[-3, -6, -8, -7, -3, 0], charge=[7, 9, 7, 9])
_more('shield', idle=bp._s(6, .8), walk=bp._s(8, 2, .1), attack=[3, 5, -6, -4, -1, 0], attack2=[4, 7, -8, -5, -2, 0], hit=[-4, -6, -3, 0], guard=[-3, -6, -6, -3, 0], death=[3, 8, 15, 21, 25, 26], skill=[3, 7, 10, 11, -8, -5, -1, 0],
      cast=[-2, -4, -6, -7, 4, 2, 1, 0], ult=[-3, -6, -8, -8, -3, 0], victory=[-2, -5, -5, -2], stomp=[-2, -5, -8, 6, 4, 1, 0], roar=[-2, -4, -6, -6, -2, 0], howl=[-2, -4, -5, -4, -2, 0], charge=[-3, -5, -3, -5])

# pale all over (fur, bone, skin, steel): specks at their edge may be their own
LIGHT = {'b_lunar_fang', 'b_ice_dragon', 'b_bone_king', 'b_medusa', 'e_grave_archer', 'e_bone_guard', 'e_crypt_archer', 'e_ghoul', 'e_moon_howler', 'e_gray_wolf', 'e_shade_wolf', 'b_grayfang', 'minion_spirit', 'minion_wolf_pup', 'minion_bone_wyrm'}
_sheets = {}


def sheet(name):
    if name not in _sheets:
        rgb = np.array(Image.open(os.path.join(SRC, name + '.webp')).convert('RGB')); solid, bg = bc.segment(rgb); _sheets[name] = rgb, bg, bc.split_figures(solid, *GRID[name])
    return _sheets[name]


def tears(rgb, mask, bg, solid):
    """small rents in capes and wings: every patch of the paper's own colour goes, wherever it lies outside `solid`, with its pale rim"""
    a = rgb.astype(np.float32); k = (a @ bg) / (bg @ bg); res = np.linalg.norm(a - k[..., None] * bg, axis=2)
    lab, c = bc.label(mask & ~solid & (res < 14) & (k > .84) & (k < 1.12), conn8=True); size = np.bincount(lab.ravel()); h = np.isin(lab, [i for i in range(1, c + 1) if size[i] >= 3])
    for r, dark in ((40, .66), (44, .5)): h |= bc._dilate(h, 1) & mask & ~solid & (res < r) & (k > dark)
    return mask & ~h


def figure(key, raw=False):
    """-> the figure off its paper at working size, its px per sheet px, its corner on the sheet"""
    u = UNITS[key]; rgb, bg, figs = sheet(u['at'][0]); x0, y0, x1, y1, m = figs[u['at'][1] - 1]; crop = rgb[y0:y1 + 1, x0:x1 + 1].copy(); at = lambda q: [(x - x0, y - y0) for x, y in q]
    polys = [bp.poly_mask(m.shape, at(q)) for q in u.get('solid', [])]; solid = np.zeros(m.shape, bool)
    for q in polys: solid |= q
    mask = bh.open_holes(crop, bc.clean_figure(crop, m, bg), bg, polys, solid, u.get('pale', False))
    z = np.zeros(m.shape, bool)         # where rents are looked for: capes, hems, skirts, wings
    for p in u['parts']:
        if p['name'] in ('cape', 'hem', 'skirt', 'wingF'): z |= bp.poly_mask(m.shape, at(p['poly']))
    for p in u['parts']:
        if p['name'] in ('armB', 'legB', 'legF', 'head', 'weapon', 'claw'): z &= ~bp.poly_mask(m.shape, at(p['poly']))
    for q in u.get('open', []): z |= bp.poly_mask(m.shape, at(q)); solid &= ~bp.poly_mask(m.shape, at(q))
    if key not in LIGHT: z |= bc._dilate(~mask, 4)
    mask = tears(crop, mask, bg, ~z | solid)
    for q in u.get('keep', []): mask |= bp.poly_mask(m.shape, at(q))        # the figure's own white at its very edge: paws, a toe, a blade
    for q in u.get('drop', []): mask &= ~bp.poly_mask(m.shape, at(q))
    if 'string' in u:
        im = Image.new('L', m.shape[::-1]); ImageDraw.Draw(im).line(at(u['string']), fill=255, width=4); line = (np.array(im) > 0) & ~mask; crop[line] = (150, 138, 116); mask |= line
    if raw: return mask, (x0, y0)
    final = u['size'][2] * RES / (u['size'][1] - u['size'][0]); w = min(1.0, final * 2); H, W = m.shape; tw, th = round(W * w), round(H * w)
    ma = mask.astype(np.float32); ch = [np.array(Image.fromarray(np.ascontiguousarray(q), 'F').resize((tw, th), Image.BOX)) for q in [crop[..., i].astype(np.float32) * ma for i in range(3)] + [ma]]
    al = ch[3]; col = np.dstack(ch[:3]) / np.maximum(al[..., None], .05); sil = al >= .5
    col = np.where(sil[..., None], col, col[sil].mean(0)).clip(0, 255).astype(np.uint8)
    q = np.array(Image.fromarray(col).filter(ImageFilter.UnsharpMask(1.2, 70, 2))).astype(np.float32); g = q.mean(-1, keepdims=True)
    q = ((g + (q - g) * 1.12 - 128) * 1.06 + 128).clip(0, 255); out = np.zeros((th, tw, 4), np.uint8); out[..., :3] = np.where(sil[..., None], q, 0); out[..., 3] = sil * 255
    return out, w, (x0, y0), final


def frames(key, only=None):
    u = UNITS[key]; sp, w, (x0, y0), final = figure(key); H, W = sp.shape[:2]; S = H / 184; beast = u.get('beast', False); r = final / w
    rig = dict(parts=[]); caped = u.get('caped', any(p['name'] in ('cape', 'hem') for p in u['parts'])); k = lambda q: [((x - x0) * w, (y - y0) * w) for x, y in q]
    for p in u['parts']:
        p = dict(p, poly=k(p['poly']), pivot=k([p['pivot']])[0])
        if isinstance(p.get('fill'), int) and p['fill']: p['fill'] = round(p['fill'] * w)
        # what a part leaves behind when it swings: an arm or weapon held clear of the body nothing (behind it is air), the near arm of a
        # caped figure the whole cape; only cloth leaves its own shade behind it
        role = p.get('role', p['name'])
        if role in ('low', 'bow', 'staff') or (role == 'weapon' and p.get('dir') == 1): p.setdefault('fill', 0)
        if p['name'] in ('armB', 'weapon') and 'dir' not in p and caped:
            if any(q['name'] == 'cape' for q in u['parts']): p.setdefault('over', 'cape')
            else: p.setdefault('fill', 'all')
        if p['name'] in ('legB', 'legF') and not caped: p.setdefault('fill', 1)
        if role == 'low': p.setdefault('dir', 1)
        p.setdefault('back', role == 'cloth'); rig['parts'].append(p)
    body, parts = bh.cut(sp, rig, S)
    pad = int(.5 * H); sc = (H + 2) / 184; rp = int(.55 * H) + 30; canvas = (H + pad + 2 + rp + 40, W + 2 * pad + 2 + 2 * rp); pivot = (canvas[1] // 2, canvas[0] - 34); raw = {}
    out = (int((canvas[0] - 8) * r), int((canvas[1] - 8) * r)); op = (out[1] // 2, int((pivot[1] - 4) * r)); rows = MAN[key]['anims']
    for name, cnt, *_ in bc.ROWS:
        if name not in rows or (only and name not in only): continue
        raw[name] = []
        for i, p in enumerate(bc.frames_for(name, beast)):
            if only and i not in only[name]: continue
            p = {a: v * .6 if a in ('lean', 'reach', 'rise', 'rot') else v for a, v in p.items()}
            f = bp.compose(body, parts, name, i, pad)
            f = bh.render(bc.add_outline(bc.add_outline(bh.tidy(f, round(260 * S * S / 2)))), p, sc, canvas, pivot, beast, .42, fig=(H + 2, W + 2))
            raw[name].append(bh.shrink(f, pivot, r, out, op))
    return raw, op


MAN = json.load(open(bp.SPRITES_JSON))


def build(out, key):
    raw, pivot = frames(key); im, at, cell, pv = bh.pack(raw, pivot); os.makedirs(out, exist_ok=True); p = os.path.join(out, key + '.webp')
    im.save(p, quality=90, method=6, alpha_quality=100)
    json.dump(dict(cell=cell, pivot=pv, res=RES, tall=UNITS[key]['size'][2], size=list(im.size), at=at), open(os.path.join(out, key + '.json'), 'w')); print(key, im.size, cell, pv, os.path.getsize(p) // 1024, 'KB', flush=True)


def install(src, keys):
    """same rows as before; frame counts and beats from boss_cutout.ROWS, the walk's stride kept"""
    man = json.load(open(bp.SPRITES_JSON)); jobs = []
    for key in keys:
        e = man[key]; m = json.load(open(os.path.join(src, key + '.json'))); jobs.append((os.path.join(src, key + '.webp'), os.path.join(bc.ASSETS, e['file'])))
        e.update({k: m[k] for k in ('cell', 'pivot', 'res', 'tall', 'size')}); anims = {}
        for name, cnt, fps, contact, air in bc.ROWS:
            if name not in e['anims']: continue
            a = dict(e['anims'][name], row=len(anims), frames=cnt, fps=fps, each=m['at'][name])
            if contact is not None: a['contact'] = contact
            anims[name] = a
        e['anims'] = anims
        for f in (e.pop('faces', None) or {}).values():
            p = os.path.join(bc.ASSETS, f['file'])
            if os.path.exists(p): os.remove(p)
    with Pool(4) as pool: pool.map(bh._lighter, jobs)
    json.dump(man, open(bp.SPRITES_JSON, 'w'), separators=(',', ':'))


if __name__ == '__main__':
    cmd, d, *keys = sys.argv[1:]; keys = keys or list(UNITS)
    if cmd == 'install': install(d, keys)
    else:
        for k in keys: build(d, k)
