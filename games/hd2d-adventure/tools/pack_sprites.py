"""PAM sheets from the bakers -> trimmed, palettised sheets in assets/.
usage: pack_sprites.py <assets_dir> name=<file.pam|png>:<file.json> ...   (needs numpy, pillow)
Every frame is cut to its own outline and packed on shelves, which leaves a quarter of the memory a plain grid takes on a phone.
<name>.json: fw, fh, base = the full frame, anims, and cut = [x, y, w, h, ox, oy] per frame (ox, oy: where the cut sits inside the full frame);
back (weapons only) = one 0 or 1 per frame, 1 when the weapon is behind the head; gem = the colours that shine;
half, seat (mounts, riders) = where the parts in front of the rider begin, and where the rider sits.
In assets/wear and assets/mount the list is inside the picture instead of beside it, see sheets.py.
--add before the names: a sheet that is there keeps all its pictures, and only the moves it does not have yet are put behind them."""
import json, os, sys
import numpy as np
from PIL import Image
import sheets
PAD = 1
def load(f):
    if f.endswith('.png'): return np.array(Image.open(f).convert('RGBA'))
    head, body = open(f, 'rb').read().split(b'ENDHDR\n', 1); k = dict(l.split(b' ', 1) for l in head.split(b'\n')[1:] if b' ' in l)
    return np.frombuffer(body, np.uint8).reshape(int(k[b'HEIGHT']), int(k[b'WIDTH']), 4)
def pack(boxes, W):
    x = y = h = 0; at = {}
    for i in sorted(range(len(boxes)), key=lambda i: (-boxes[i][3], -boxes[i][2])):
        w, bh = boxes[i][2] + PAD, boxes[i][3] + PAD
        if x + w > W: x, y, h = 0, y + h, 0
        at[i] = (x, y); x += w; h = max(h, bh)
    return at, y + h
def grow(name, s, m):   # the old sheet laid out in a grid again, with the new moves of s at the end
    file = f'{dst}/{name}.png'; old = sheets.get(file) if inside else json.load(open(f'{dst}/{name}.json')); p = np.array(Image.open(file).convert('RGBA')); fw, fh, cols = m['fw'], m['fh'], m['cols']; assert (fw, fh, m['base']) == (old['fw'], old['fh'], old['base'])
    n = len(old['cut']) // 6; add = {k: q for k, q in m['anims'].items() if k not in old['anims']}; total = n + 8 * sum(q['frames'] for q in add.values()); g = np.zeros(((total + cols - 1) // cols * fh, cols * fw, 4), np.uint8); anims, back = dict(old['anims']), old.get('back', '')
    def put(i, c, x=0, y=0): g[i // cols * fh + y:i // cols * fh + y + c.shape[0], i % cols * fw + x:i % cols * fw + x + c.shape[1]] = c
    for i in range(n): x, y, w, h, ox, oy = old['cut'][i * 6:i * 6 + 6]; put(i, p[y:y + h, x:x + w], ox, oy)
    for k, q in add.items():
        for i in range(q['frames'] * 8): j = q['start'] * 8 + i; put(n + i, s[j // cols * fh:j // cols * fh + fh, j % cols * fw:j % cols * fw + fw])
        if 'back' in m: back += m['back'][q['start'] * 8:(q['start'] + q['frames']) * 8]
        anims[k] = {**q, 'start': n // 8}; n += q['frames'] * 8
    return g, {**m, 'anims': anims, **{k: old[k] for k in ('gem', 'half', 'seat') if k in old}, **({'back': back} if 'back' in m else {})}
dst = sys.argv[1]; inside = os.path.abspath(dst).endswith(('assets/wear', 'assets/wear/ride', 'assets/mount')); names = sys.argv[2:]; add = '--add' in names
for a in names:
    if a == '--add': continue
    name, f = a.split('='); img, meta = f.split(':'); meta, key = (meta.split('#') + [None])[:2]; s = load(img); m = json.load(open(meta)); m = m[key] if key else m
    if add: s, m = grow(name, s, m)
    fw, fh, cols = m['fw'], m['fh'], m['cols']; n = max(2 * m.get('half', 0), *(q['start'] + q['frames'] for q in m['anims'].values())) * 8 if m['anims'] else (s.shape[0] // fh) * cols; boxes, cells, same, seen = [], [], [], {}
    for i in range(n):
        c = s[i // cols * fh:i // cols * fh + fh, i % cols * fw:i % cols * fw + fw]; b = c[..., 3] > 0; ys, xs = np.where(b.any(1))[0], np.where(b.any(0))[0]
        x0, y0, x1, y1 = (xs[0], ys[0], xs[-1] + 1, ys[-1] + 1) if len(ys) else (0, 0, 1, 1); q = c[y0:y1, x0:x1]; k = q.tobytes() + bytes([x1 - x0]); same.append(seen.setdefault(k, len(cells)))
        if same[-1] == len(cells): cells.append(q)
        boxes.append((int(x0), int(y0), int(x1 - x0), int(y1 - y0)))
    u = [(0, 0, q.shape[1], q.shape[0]) for q in cells]; W, (at, H) = min(((W, pack(u, W)) for W in (512, 768, 1024, 1280, 1536, 2048)), key=lambda t: (max(t[0], t[1][1]) > 2048, t[0] * t[1][1]))
    o = np.zeros((H, W, 4), np.uint8)
    for i, q in enumerate(cells): x, y = at[i]; o[y:y + q.shape[0], x:x + q.shape[1]] = q
    cut = []; [cut.extend((*at[same[i]], b[2], b[3], b[0], b[1])) for i, b in enumerate(boxes)]
    for step in (1, 4, 6, 8, 10, 12, 16):   # a crowd in one sheet can hold more than 256 colours: near ones are merged
        q = o.copy(); q[..., :3] = np.where((o[..., 0] == o[..., 2])[..., None], o[..., :3], np.clip((o[..., :3].astype(int) + step // 2) // step * step, 0, 255)) if step > 1 else o[..., :3]; pal, idx = np.unique(q.reshape(-1, 4).copy().view(np.uint32), return_inverse=True)
        if len(pal) <= 256: break
    assert len(pal) <= 256; pal = pal.view(np.uint8).reshape(-1, 4); p = Image.fromarray(idx.reshape(H, W).astype(np.uint8), 'P'); p.putpalette(pal[:, :3].tobytes()); p.save(f'{dst}/{name}.png', optimize=True, transparency=pal[:, 3].tobytes())
    out = {'fw': fw, 'fh': fh, 'base': m['base'], 'anims': m['anims'], 'cut': cut, **{k: m[k] for k in ('back', 'gem', 'half', 'seat') if k in m}}
    if inside: sheets.put(f'{dst}/{name}.png', out)
    else: json.dump(out, open(f'{dst}/{name}.json', 'w'), separators=(',', ':'))
    print(f'{name}: {n} frames, {len(cells)} drawn, {W}x{H} = {W * H * 4 / 1e6:.1f} MB on the card (grid: {s.shape[0] * s.shape[1] * 4 / 1e6:.1f}), {len(pal)} colours')
