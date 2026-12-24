"""Tiling pixel-grained ground/rock/wood textures with normal maps, and the foliage atlas.
usage: bake_textures.py <assets_dir>     (needs numpy, scipy, pillow)"""
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
out = sys.argv[1]; N = 512; rng = np.random.default_rng(7)

def spec(n, lo, hi, beta=1.6, ax=1.0, ay=1.0):
    """periodic noise: white noise band-passed in frequency space, normalised to 0..1"""
    f = np.fft.fft2(rng.standard_normal((n, n)))
    fy, fx = np.meshgrid(np.fft.fftfreq(n) * n * ay, np.fft.fftfreq(n) * n * ax, indexing='ij')
    r = np.hypot(fx, fy); w = np.where((r >= lo) & (r <= hi), 1 / np.maximum(r, 1) ** beta, 0)
    v = np.fft.ifft2(f * w).real; v = v / v.std() * 0.22 + 0.5
    return np.clip(v, 0, 1)
def worley(n, k, ax=1.0, ay=1.0):
    p = rng.random((k, 2)) * n; pts = np.concatenate([p + [i * n, j * n] for i in (-1, 0, 1) for j in (-1, 0, 1)])
    s = np.array([ay, ax]); t = cKDTree(pts * s)
    g = np.stack(np.meshgrid(np.arange(n), np.arange(n), indexing='ij'), -1).reshape(-1, 2) * s
    d, i = t.query(g, k=2); return d[:, 0].reshape(n, n), d[:, 1].reshape(n, n), (i[:, 0] % k).reshape(n, n)
def hexs(*h): return np.array([[int(x[i:i + 2], 16) for i in (0, 2, 4)] for x in h], float)
def ramp(v, cols, dither=0.0):
    k = len(cols); x = np.clip(v, 0, 0.9999) * k + (rng.random(v.shape) - 0.5) * dither * 2
    return cols[np.clip(x.astype(int), 0, k - 1)]
def normal(h, s):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * s; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * s
    n = np.stack([-dx, -dy, np.ones_like(h)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True)
def save(name, rgb, h, s):
    n = normal(h, s); hh = (h - h.min()) / (np.ptp(h) + 1e-9)
    Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).save(f'{out}/{name}.webp', quality=88, method=6)
    nm = np.concatenate([n[..., :2] * 0.5 + 0.5, hh[..., None]], -1)   # xy normal + height
    Image.fromarray((nm * 255).astype(np.uint8)).save(f'{out}/{name}_n.webp', quality=86, method=6)
    return rgb

# ---- grass ground: thousands of little blades over mossy soil
G = hexs('26401a', '33531d', '446a22', '588228', '719a31', '94b542')
low = spec(N, 1, 8, 1.2); mid = spec(N, 6, 60, 1.0)
rgb = ramp(0.55 * low + 0.45 * mid - 0.12, G, 0.35); h = mid * 0.3
for i in range(15000):
    x, y = rng.random(2) * N; a = rng.random() * 2 * np.pi; L = rng.integers(4, 11); c = low[int(y), int(x)] * 0.5 + rng.random() * 0.5
    bend = rng.normal() * 0.09; lift = 0.3 + i / 15000 * 0.7
    for k in range(L):
        px, py = int(x) % N, int(y) % N; v = np.clip(c * 0.75 + 0.42 * k / L - 0.05, 0, 0.999)
        rgb[py, px] = G[int(v * 6)]; h[py, px] = lift * (0.4 + 0.6 * k / L); x += np.cos(a); y += np.sin(a); a += bend
save('grass', rgb, gaussian_filter(h, 0.6, mode='wrap'), 1.6)

# ---- trodden dirt with pebbles, roots and scuffed patches
D = hexs('57432f', '6b543a', '806747', '957b56', 'a98f68', 'bea67e')
a, b = spec(N, 1, 10, 1.1), spec(N, 10, 120, 0.8); h = 0.40 * a + 0.60 * b; rgb = ramp(h * 0.72 + 0.17, D, 0.55); hh = h * 0.8
P = hexs('57493f', '7d6b5a', 'a08c74', 'c4b195', 'e0d2b6')
for _ in range(620):
    cx, cy = rng.random(2) * N; r = rng.choice([1.2, 1.8, 2.6, 3.8, 5.0], p=[.4, .3, .17, .09, .04]); e = 0.65 + rng.random() * 0.35; t = rng.random() * np.pi; tone = rng.random() * 0.35 - 0.12
    R = int(r + 2)
    for yy in range(-R, R + 1):
        for xx in range(-R, R + 1):
            u = (xx * np.cos(t) + yy * np.sin(t)) / r; v = (-xx * np.sin(t) + yy * np.cos(t)) / (r * e); d = u * u + v * v; px, py = int(cx + xx) % N, int(cy + yy) % N
            if d <= 1: rgb[py, px] = P[int(np.clip(0.55 + tone - 0.28 * (xx + yy) / r, 0, 0.99) * 5)]; hh[py, px] = 0.7 + 0.5 * (1 - d)
            elif d < 1.9 and xx + yy > 0: rgb[py, px] = rgb[py, px] * 0.72
save('dirt', rgb, gaussian_filter(hh, 0.5, mode='wrap'), 2.2)

# ---- cliff rock: fractured blocks, strata and fine grain
R_ = hexs('3b312d', '51443b', '6a5a4c', '867461', 'a4917a', 'c0ae93')
wx, wy = ((spec(N, 3, 40, 1.2) - 0.5) * 60).astype(int), ((spec(N, 3, 40, 1.2) - 0.5) * 60).astype(int)
iy, ix = np.meshgrid(np.arange(N), np.arange(N), indexing='ij'); warp = lambda a: a[(iy + wy) % N, (ix + wx) % N]   # bent cracks, not tiles
d1, d2, idx = map(warp, worley(N, 90, 1.0, 1.7)); e1 = d2 - d1; f1, f2, idf = map(warp, worley(N, 420, 1.0, 1.4)); e2 = f2 - f1
fade = np.clip(spec(N, 3, 20, 1.0) * 2.4 - 0.6, 0, 1); e1 = e1 + (1 - fade) * 4
tone = rng.random(90)[idx] * 0.26 + rng.random(420)[idf] * 0.14
n1, n2 = spec(N, 2, 26, 1.1, 1, 0.45), spec(N, 24, 200, 0.6)
h = 0.42 * n1 + 0.30 * n2 + 0.55 * np.clip(e1 / 16, 0, 1) + 0.25 * np.clip(e2 / 6, 0, 1) + tone * 0.6
hs = gaussian_filter(h, 0.7, mode='wrap'); lit = (np.roll(hs, 2, 0) - np.roll(hs, -2, 0)) * -0.35 + (np.roll(hs, 2, 1) - np.roll(hs, -2, 1)) * -0.18
v = 0.30 + tone + 0.30 * n1 + 0.22 * n2 + lit - 0.34 * (e1 < 2.2) - 0.13 * (e2 < 1.4) - 0.14
save('rock', ramp(v, R_, 0.3), hs, 2.6)

# ---- wood: grain along x, used for bark (dark) and planks (light) through tinting
W = hexs('4a3426', '624531', '7d5a3e', '99714e', 'b38a62', 'cda67c')
g1, g2 = spec(256, 2, 90, 0.7, 7.0, 1.0), spec(256, 1, 20, 1.0, 3.0, 1.0); v = 0.62 * g1 + 0.38 * g2; h = v.copy()
v = v - 0.30 * (g1 < 0.27); save('wood', ramp(v, W, 0.35), gaussian_filter(h, 0.5, mode='wrap'), 2.6)

# ---- foliage atlas, 4x4 cells of 64px. Leaf cells are grey (tinted in the shader), flowers are coloured.
A = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); C = 64
def cell(i): return Image.new('RGBA', (C, C), (0, 0, 0, 0)), (i % 4 * C, i // 4 * C)
def leaf(d, x, y, a, L, w, v, col=None):
    ca, sa = np.cos(a), np.sin(a); tip = (x + ca * L, y + sa * L); m = (x + ca * L * 0.45, y + sa * L * 0.45)
    c = lambda k: (tuple(int(np.clip(q * k, 0, 255)) for q in col) if col else (int(np.clip(255 * k, 0, 255)),) * 3) + (255,)
    q = [(x, y), (m[0] - sa * w, m[1] + ca * w), tip, (m[0] + sa * w, m[1] - ca * w)]
    d.polygon(q, fill=c(v)); d.line([(x, y), tip], fill=c(v * 0.86)); hi = q[3] if (q[3][1] < q[1][1]) else q[1]; d.line([hi, tip], fill=c(v * 1.10))
def cluster(i, n, L, R, sq=1.0):
    im, o = cell(i); d = ImageDraw.Draw(im)
    for k in range(n):
        t = k / n; r = R * np.sqrt(rng.random()) * (1.05 - 0.45 * t); a = rng.random() * 2 * np.pi; x, y = 32 + np.cos(a) * r, 32 + np.sin(a) * r * sq
        leaf(d, x, y, a + rng.normal() * 0.7, L * (0.8 + 0.4 * rng.random()), 2.4, 0.42 + 0.40 * t + 0.14 * rng.random())
    A.paste(im, o)
cluster(0, 105, 9, 23); cluster(1, 78, 10, 22, 0.8)
def pine(i, droop):
    im, o = cell(i); d = ImageDraw.Draw(im)
    for k in range(11):           # a fan of needle fronds, stem at the top centre
        a = np.pi * (0.10 + 0.80 * k / 10) + rng.normal() * 0.04; L = 52 * (0.72 + 0.28 * np.sin(a)) * (0.88 + 0.16 * rng.random())
        for s in np.linspace(0.08, 1, 17):
            x, y = 32 + np.cos(a) * L * s * 0.56, 3 + np.sin(a) * L * s
            for sg in (-1, 1):
                b = a + sg * 0.75; l = (8.5 - 5.5 * s) * (0.8 + 0.4 * rng.random()); v = 0.42 + 0.46 * s + 0.12 * rng.random()
                d.line([(x, y), (x + np.cos(b) * l, y + np.sin(b) * l)], fill=(int(255 * min(1, v)),) * 3 + (255,), width=2 if s < 0.6 else 1)
    A.paste(im, o)
pine(2, 0); pine(3, 0)
im, o = cell(4); d = ImageDraw.Draw(im)      # fern
for k in range(9):
    a = -np.pi * (0.08 + 0.84 * k / 8); L = 30 * (0.75 + 0.35 * np.sin(-a)); x, y = 32., 62.
    for s in range(int(L)):
        t = s / L; x += np.cos(a) * 1.02; y += np.sin(a) * 1.02; a += 0.022 * np.sign(np.cos(a) + 1e-6); w = 6.5 * (1 - t) ** 0.8 * min(1, t * 6)
        if s % 2 == 0:
            for sg in (-1, 1): d.line([(x, y), (x + np.cos(a + sg * 1.15) * w, y + np.sin(a + sg * 1.15) * w)], fill=(int(255 * (0.5 + 0.42 * t + 0.08 * sg)),) * 3 + (255,))
        d.point((x, y), fill=(110, 110, 110, 255))
A.paste(im, o)
im, o = cell(5); d = ImageDraw.Draw(im)      # ivy curtain
for k in range(120):
    x = 4 + rng.random() * 56; ln = 60 * (0.55 + 0.45 * np.sin(x * 0.31 + 1) ** 2); y = rng.random() * ln
    leaf(d, x, y, np.pi / 2 + rng.normal() * 0.8, 7, 2.6, 0.5 + 0.45 * rng.random() - 0.1 * y / 64)
A.paste(im, o)
# first sketch of the flower cells: bake_flowers.py redraws them, so run it after this script
def flowers(i, pet, core, n, r, tall):
    im, o = cell(i); d = ImageDraw.Draw(im); pts = sorted([(6 + rng.random() * 52, 60 - tall * (0.35 + 0.65 * rng.random())) for _ in range(n)], key=lambda p: p[1])
    for x, y in pts:
        b = x + (32 - x) * 0.25
        d.line([(x, y), (b, 63)], fill=(70, 112, 40, 255)); 
        for q in range(2): leaf(d, x + (b - x) * 0.6, y + (63 - y) * 0.6, -np.pi / 2 + (1 if q else -1) * 0.9, 8, 1.7, 1, (92, 142, 52))
    for x, y in pts:
        for k in range(5): 
            a = k * 2 * np.pi / 5 - 1.57; px, py = x + np.cos(a) * r, y + np.sin(a) * r * 0.85
            c = np.array(pet[0] if np.sin(a) < 0.2 else pet[1]); d.ellipse([px - r * 0.62, py - r * 0.62, px + r * 0.62, py + r * 0.62], fill=tuple(int(v) for v in c) + (255,))
        d.ellipse([x - 1, y - 1, x + 1, y + 1], fill=core + (255,))
    A.paste(im, o)
flowers(6, ((255, 255, 250), (206, 212, 226)), (250, 206, 74), 8, 4.2, 42)
flowers(7, ((178, 128, 240), (120, 78, 196)), (255, 226, 120), 9, 3.8, 46)
flowers(8, ((255, 222, 84), (226, 160, 40)), (180, 96, 30), 9, 3.6, 38)
flowers(11, ((255, 120, 104), (206, 56, 66)), (255, 220, 130), 8, 4.0, 42)
im, o = cell(9); d = ImageDraw.Draw(im)      # reeds
for k in range(17):
    x = 14 + rng.random() * 36; top = 4 + rng.random() * 22; lean = rng.normal() * 9; v = 0.5 + 0.4 * rng.random()
    d.line([(x, 63), (x + lean * 0.35, 34), (x + lean, top)], fill=(int(150 * v), int(190 * v), int(76 * v), 255), width=2)
    if k % 4 == 0: d.rectangle([x + lean - 1, top - 2, x + lean + 1, top + 8], fill=(122, 74, 42, 255))
A.paste(im, o)
im, o = cell(10); d = ImageDraw.Draw(im)     # mushrooms
for x, y, r in ((22, 34, 13), (43, 44, 9), (33, 52, 6)):
    d.rectangle([x - r * 0.26, y, x + r * 0.26, 62], fill=(236, 222, 196, 255)); d.rectangle([x + r * 0.08, y, x + r * 0.26, 62], fill=(196, 172, 150, 255))
    d.pieslice([x - r, y - r, x + r, y + r * 0.9], 180, 360, fill=(204, 62, 48, 255)); d.pieslice([x - r * 0.8, y - r, x + r * 0.35, y + r * 0.5], 180, 330, fill=(238, 104, 72, 255))
    for q in range(4): d.ellipse([x - r * 0.7 + q * r * 0.42, y - r * (0.35 + 0.35 * (q % 2)), x - r * 0.7 + q * r * 0.42 + r * 0.22, y - r * (0.35 + 0.35 * (q % 2)) + r * 0.2], fill=(255, 244, 224, 255))
A.paste(im, o)
im, o = cell(12); d = ImageDraw.Draw(im)     # lily pads
for x, y, r in ((22, 24, 17), (46, 44, 13), (18, 50, 9)):
    d.pieslice([x - r, y - r, x + r, y + r], 20, 335, fill=(56, 118, 58, 255)); d.pieslice([x - r + 2, y - r + 2, x + r - 3, y + r - 3], 20, 335, fill=(86, 152, 66, 255))
    for q in range(7): a = 0.5 + q * 0.83; d.line([(x, y), (x + np.cos(a) * r * 0.8, y + np.sin(a) * r * 0.8)], fill=(66, 128, 60, 255))
for k in range(8): a = k * np.pi / 4; d.ellipse([44 + np.cos(a) * 5 - 3, 40 + np.sin(a) * 5 - 3, 44 + np.cos(a) * 5 + 3, 40 + np.sin(a) * 5 + 3], fill=(255, 190, 214, 255))
d.ellipse([42, 38, 46, 42], fill=(255, 224, 110, 255)); A.paste(im, o)
# hard alpha, and bleed colour into the transparent texels so mip-maps do not get dark fringes
px = np.array(A).astype(float); al = px[..., 3] > 100; col = px[..., :3] * al[..., None]
acc, wt = col.copy(), al.astype(float)
for s in (1, 2, 4, 8):
    gw = gaussian_filter(al.astype(float), s); gc = np.stack([gaussian_filter(col[..., k], s) for k in range(3)], -1); m = (wt == 0) & (gw > 1e-3); acc[m] = gc[m] / gw[m][:, None]; wt[m] = 1
Image.fromarray(np.concatenate([acc, (al * 255.)[..., None]], -1).astype(np.uint8)).save(f'{out}/foliage.png', optimize=True)
print('ok')
