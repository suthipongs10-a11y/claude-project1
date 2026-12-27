#!/usr/bin/env python3
"""The white wings that open over the head of whoever has reached a new level: assets/ascend.png.

One wing (the right one, src/ascend.js mirrors it) in a row of pictures: OPEN of them from closed to wide, then BEAT for a slow stroke that goes on for ever.
Behind them in the same row three small feathers that fall. Every feather is a shape of its own, painted large, laid over its neighbours from the tip to
the shoulder, and then brought down to points and to a handful of colours.   python3 tools/bake_ascend.py [preview.png]
"""
import os, sys
import numpy as np
from PIL import Image

W, H, S = 106, 124, 5          # one picture, and how much larger it is painted
OPEN, BEAT = 9, 8
ROOT = np.array([5.0, 86.0])   # where the wing grows out of the back
RAMP = np.array([(108, 124, 176), (140, 160, 208), (172, 192, 230), (202, 219, 244), (226, 238, 252), (244, 249, 255), (255, 255, 255)], float)  # from the shade to the light
GOLD = np.array([(214, 160, 84), (246, 206, 124), (255, 234, 178)], float)
EDGE = (86, 98, 152)
yy, xx = np.mgrid[0:H * S, 0:W * S].astype(float); xx = (xx + .5) / S; yy = (yy + .5) / S
rot = lambda a: np.array([np.cos(a), -np.sin(a)])  # 0 = to the right, pi/2 = up

class Cloth:
    def __init__(self): self.v = np.zeros((H * S, W * S)); self.a = np.zeros((H * S, W * S), bool); self.g = np.zeros((H * S, W * S), bool)
    def feather(self, p, ang, l, w, tone, tip=0.0, curve=0.0, gold=False):
        d = rot(ang); n = np.array([-d[1], d[0]]); X, Y = xx - p[0], yy - p[1]; u = (X * d[0] + Y * d[1]) / l; ok = (u > -.04) & (u < 1.02); bend = curve * l * np.clip(u, 0, 1) ** 2; q = (X * n[0] + Y * n[1] - bend) / w
        half = np.where(u < .12, .45 + u * 4, 1.0) * np.where(u > .62, np.sqrt(np.clip(1 - ((u - .62) / .40) ** 2, 0, 1)), 1.0); m = ok & (np.abs(q) < half)
        # light from above: the upper side of each feather is bright, the lower in shade; the shaft is a fine line; the root lies in the shade of the ones over it
        up = q * np.sign(n[1] if abs(n[1]) > 1e-6 else 1); v = tone - up * .16 - np.clip(.30 - u, 0, .3) * .75 + np.clip(u - .55, 0, .5) * .26; v = np.where(np.abs(q) < .10, v + .08, v); v = np.where(np.abs(q) > half - .24, v - .13, v)
        barb = np.sin((u * l + np.abs(q) * w * .9) * 2.3) * .022; self.v[m] = (v + barb)[m]; self.a |= m; self.g[m] = gold & (u[m] > .72) if gold else False

def wing(o, lift):
    """o: 0 closed .. 1 wide; lift: how far the stroke is up, -1 .. 1"""
    c = Cloth(); e = o * o * (3 - 2 * o); mixa = lambda a, b: np.radians(a + (b - a) * e)
    a1 = mixa(74, 47 + 7 * lift); a2 = mixa(96, 33 + 12 * lift); a3 = mixa(-74, 8 + 17 * lift); L1, L2, L3 = 17 + 3 * e, 17 + 8 * e, 9 + 7 * e
    p0 = ROOT; p1 = p0 + rot(a1) * L1; p2 = p1 + rot(a2) * L2; p3 = p2 + rot(a3) * L3; at = lambda a, b, t: a + (b - a) * t
    # the long ones of the hand, from the outermost inwards, so that each lies over the one farther out
    N = 9
    for i in range(N): t = i / (N - 1); ang = np.radians((1 - e) * (-84 - 5 * t) + e * ((24 + 20 * lift) - (92 + 6 * lift) * t ** .92)); l = (30 + 8 * e) + (19 * np.sin(np.pi * (.30 + .52 * (1 - t)))) * (.55 + .45 * e); c.feather(at(p3, p2, t), ang, l, 3.5 + .5 * t, .80 + .05 * (i % 2), curve=-.07 * e)
    M = 10
    for i in range(M): t = i / (M - 1); ang = np.radians((1 - e) * (-88 - 3 * t) + e * (-70 - 5 * lift - 27 * t)); c.feather(at(p2, at(p1, p0, .35), t), ang, 33 - 12 * t + 4 * e, 3.7, .78 + .05 * (i % 2), curve=-.04 * e)
    for k, (n, l, w, tone, back) in enumerate([(13, 19, 3.1, .83, 0), (12, 13, 2.9, .90, 1.4), (11, 8.2, 2.7, .98, 2.6)]):  # three rows that cover the roots
        for i in range(n):
            t = i / (n - 1); s = t * 3; p = at(p3, p2, s / .8) if s < .8 else at(p2, p1, (s - .8) / 1.2) if s < 2 else at(p1, p0, s - 2); ang = np.radians((1 - e) * -86 + e * ((6 + 16 * lift) - (104 + 6 * lift) * min(1, t * 1.35) ** .8)); c.feather(p + rot(np.radians(90)) * (back * .3), ang, l * (.86 + .3 * np.sin(np.pi * t)), w, tone + .04 * (i % 2))
    for a, b, n in [(p3, p2, 9), (p2, p1, 13), (p1, p0, 10)]:  # the down along the arm
        for i in range(n): p = at(a, b, i / (n - 1)); r = 3.0 + .8 * np.sin(np.pi * i / (n - 1)) + (.5 if b is p1 else 0); d = np.hypot(xx - p[0], yy - p[1]); m = d < r; c.v[m] = (1.06 - (yy - p[1] + (xx - p[0]) * .25) / r * .13)[m]; c.a |= m; c.g[m] = False
    return c

def points(c):
    a = c.a.reshape(H, S, W, S).mean((1, 3)); v = np.where(c.a, c.v, 0).reshape(H, S, W, S).sum((1, 3)) / np.maximum(c.a.reshape(H, S, W, S).sum((1, 3)), 1); g = c.g.reshape(H, S, W, S).mean((1, 3)) > .5; on = a >= .5
    top = np.linspace(.05, -.05, H)[:, None]; x = np.clip((v + top - .40) / .66, 0, .999) * len(RAMP); b = (np.add.outer(np.arange(H), np.arange(W)) & 1) * .22 - .11; i = np.clip(np.floor(x + b), 0, len(RAMP) - 1).astype(int); rgb = RAMP[i]; rgb[g] = GOLD[np.clip(i[g] - 3, 0, 2)]
    out = np.zeros((H, W, 4), np.uint8); out[on, :3] = rgb[on]; out[on, 3] = 255; p = np.pad(on, 1); near = p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]; rim = near & ~on; out[rim] = (*EDGE, 235); return out

def plume(k):
    im = np.zeros((16, 16, 4), np.uint8); a = [.5, 1.2, 2.2][k]; d = np.array([np.cos(a), np.sin(a)]); n = np.array([-d[1], d[0]])
    for y in range(16):
        for x in range(16):
            X, Y = x - 7.5, y - 7.5; u = (X * d[0] + Y * d[1]) / 6.6; q = (X * n[0] + Y * n[1] - u * u * 1.1) / 2.6
            if abs(u) < 1 and abs(q) < np.sqrt(1 - u * u) * (1 if u < .3 else .8): im[y, x] = (*(RAMP[6 if q < -.1 else 5 if q < .45 else 3] if abs(q) > .12 or u > .5 else RAMP[4]).astype(int), 255)
            elif abs(q) < .28 and 1 <= u < 1.25: im[y, x] = (*RAMP[2].astype(int), 255)
    return im

def main():
    ease = lambda u: 1 - (1 - u) ** 2; F = [wing(ease(i / (OPEN - 1)), 1.15 * np.sin(np.pi * i / (OPEN - 1)) if i else 0) for i in range(OPEN)] + [wing(1, -.55 * np.sin(2 * np.pi * (i + 1) / BEAT)) for i in range(BEAT)]
    sheet = np.zeros((H, W * len(F) + 48, 4), np.uint8)
    for i, c in enumerate(F): sheet[:, i * W:(i + 1) * W] = points(c)
    for k in range(3): sheet[:16, W * len(F) + k * 16:W * len(F) + k * 16 + 16] = plume(k)
    im = Image.fromarray(sheet); out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'ascend.png'); im.quantize(32, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(out, optimize=True); print(im.size, os.path.getsize(out))
    if len(sys.argv) > 1:
        rows = [(0, 3, 5, 8), (9, 11, 13, 15)]; pv = Image.new('RGBA', (W * 2 * 4 * 2, H * 2 * 2), (74, 104, 72, 255))
        for r, L in enumerate(rows):
            for k, i in enumerate(L): f = im.crop((i * W, 0, i * W + W, H)); both = Image.new('RGBA', (W * 2, H)); both.alpha_composite(f, (W, 0)); both.alpha_composite(f.transpose(Image.Transpose.FLIP_LEFT_RIGHT), (0, 0)); b = both.resize((W * 4, H * 2), 0); pv.alpha_composite(b, (k * W * 4, r * H * 2))
        pv.save(sys.argv[1])
if __name__ == '__main__': main()
