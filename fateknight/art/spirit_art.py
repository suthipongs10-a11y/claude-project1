"""God-Knight spirit for the summoning altar (SummonScene, top rarities).

The left god-knight statue of the owner's temple painting (game/public/ui-art/bg_summon_temple.webp)
is lifted out of the sky behind it and turned into a ghost of light: the stone's luminance becomes
the alpha, the silhouette gets a bright rim and a soft outer bloom, and the legs dissolve into mist.
The texture is white/grey so the scene can tint it with the rarity colour and draw it additively.

    python3 art/spirit_art.py   ->  game/public/assets/summon/spirit.webp [preview.png]
"""
from __future__ import annotations

import math
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', 'game', 'public', 'ui-art', 'bg_summon_temple.webp')
OUT = os.path.join(HERE, '..', 'game', 'public', 'assets', 'summon', 'spirit.webp')
CROP = (196, 26, 436, 446)        # left statue incl. halo, down to the top of its pedestal
OUT_H = 512
PAD = 28                          # room for the outer bloom (output px)


def blur(a: np.ndarray, sigma: float) -> np.ndarray:
    if sigma <= 0:
        return a
    p = int(sigma * 3) + 2
    b = np.pad(a, p)
    h, w = b.shape
    y = np.fft.fftfreq(h)[:, None]
    x = np.fft.fftfreq(w)[None, :]
    g = np.exp(-2 * (math.pi ** 2) * (sigma ** 2) * (x ** 2 + y ** 2))
    return np.real(np.fft.ifft2(np.fft.fft2(b) * g))[p:-p, p:-p]


def smooth(x: np.ndarray, a: float, b: float) -> np.ndarray:
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def grow(seed: np.ndarray, allowed: np.ndarray) -> np.ndarray:
    """flood fill: the connected part of `allowed` that touches `seed` (4-neighbourhood)"""
    m = seed & allowed
    while True:
        n = m.copy()
        n[1:] |= m[:-1]; n[:-1] |= m[1:]; n[:, 1:] |= m[:, :-1]; n[:, :-1] |= m[:, 1:]
        n &= allowed
        if (n == m).all():
            return m
        m = n


def main():
    im = np.asarray(Image.open(SRC).convert('RGB').crop(CROP)).astype(np.float32) / 255
    h, w, _ = im.shape
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    lum = 0.3 * r + 0.55 * g + 0.15 * b
    mx, mn = im.max(-1), im.min(-1)
    bsat = np.where(b >= mx - 1e-6, (mx - mn) / np.maximum(mx, 1e-3), 0)   # saturated blue = sky
    gold = np.clip((r - b) * 2.2, 0, 1)          # gilded trim and the halo
    solid = ((bsat < 0.5) & (lum > 0.08)) | (gold > 0.25)
    # keep only the statue: grow from its chest, never into the temple pillar at the left edge
    yy, xx = np.mgrid[0:h, 0:w]
    solid &= ~(xx < 22)
    seed = np.zeros_like(solid); seed[200:230, 110:150] = True
    body = grow(seed, solid)
    # the halo touches the head only thinly: add any gold near the top
    body |= (gold > 0.3) & (yy < 150) & (xx > 60)
    if os.environ.get('SPIRIT_MASK'):
        Image.fromarray((body * 255).astype(np.uint8)).save(os.environ['SPIRIT_MASK'])
    body = blur(body.astype(np.float32), 0.8).clip(0, 1)

    # inner light: stone luminance, contrast-stretched; gold trim burns brighter
    inner = smooth(lum, 0.12, 0.62) * 0.75 + gold * 0.55
    inner = np.clip(inner, 0, 1.2)
    # scale up, then do the glow passes at output resolution
    s = OUT_H / h
    W2, H2 = int(round(w * s)), OUT_H

    def up(a):
        return np.asarray(Image.fromarray(a.astype(np.float32), 'F').resize((W2, H2), Image.BICUBIC))

    body, inner = up(body).clip(0, 1), up(inner).clip(0, 1.2)
    body = np.pad(body, PAD); inner = np.pad(inner, PAD)
    H3, W3 = body.shape
    rim = np.clip(body - blur(body, 3.0), 0, 1) * 2.6     # bright edge where the silhouette ends
    halo = blur(body, 9) * 0.55 + blur(body, 22) * 0.35    # soft outer bloom
    core = body * (0.28 + 0.72 * inner)
    light = np.clip(core + rim * 0.9 + halo * 0.45, 0, 1.6)
    # dissolve into mist from the knees down, with wavy streaks so it does not end in a line
    y = (np.arange(H3)[:, None] - PAD) / OUT_H
    x = np.arange(W3)[None, :] / W3
    wave = 0.04 * np.sin(x * 23 + 1.3) + 0.03 * np.sin(x * 51)
    fade = 1 - smooth(y + wave, 0.62, 0.98)
    light *= fade
    a = np.clip(light, 0, 1)
    # colour: near-white with a faint cool tint in the body, the scene tints with the rarity colour
    v = np.clip(light / np.maximum(a, 1e-3), 0, 1.6) / 1.6
    rgb = np.stack([0.86 + 0.14 * v, 0.9 + 0.1 * v, np.ones_like(v)], -1)
    out = np.concatenate([rgb * 255, a[..., None] * 255], -1).round().clip(0, 255).astype(np.uint8)
    img = Image.fromarray(out, 'RGBA')
    bb = img.getbbox()
    img = img.crop(bb)
    img.save(OUT, 'WEBP', quality=82, method=6)
    if len(sys.argv) > 1:                      # optional preview on a dark background
        prev = Image.new('RGBA', img.size, (8, 8, 20, 255))
        prev.alpha_composite(img)
        prev.convert('RGB').save(sys.argv[1])
    print(OUT, img.size, os.path.getsize(OUT), 'bytes')


if __name__ == '__main__':
    main()
