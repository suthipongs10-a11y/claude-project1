"""Prepare the user-supplied UI art (FATEKNIGHT-UI-Round-*.zip) for the web UI.

Green-screen cut-outs are keyed from the image border inward (so green details inside an icon survive),
despilled, trimmed and resized; frames get their flat centre removed; everything is written as WebP to
game/public/ui-art/, which is deployed to its own Cloudflare Pages project (see scripts/deploy-cf.mjs).

usage: python3 art/ui_assets.py <dir with the extracted zips>
"""
from __future__ import annotations

import glob
import os
import sys
from collections import deque

import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'game', 'public', 'ui-art')


def flood(mask: np.ndarray, seeds) -> np.ndarray:
    """4-connected region of `mask` reachable from the seed pixels."""
    h, w = mask.shape
    out = np.zeros_like(mask)
    q = deque((y, x) for y, x in seeds if mask[y, x])
    for y, x in q:
        out[y, x] = True
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not out[ny, nx]:
                out[ny, nx] = True
                q.append((ny, nx))
    return out


def key_green(im: Image.Image) -> Image.Image:
    a = np.asarray(im.convert('RGB')).astype(np.int32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    green = (g > 120) & (g - np.maximum(r, b) > 50)
    h, w = green.shape
    border = [(0, x) for x in range(w)] + [(h - 1, x) for x in range(w)] + [(y, 0) for y in range(h)] + [(y, w - 1) for y in range(h)]
    bg = flood(green, border) | ((g > 215) & (r < 70) & (b < 70))  # + enclosed pure-key holes (bow strings, ring)
    alpha = np.where(bg, 0, 255).astype(np.uint8)
    # soften the edge and remove the green fringe on pixels next to the keyed area
    al = Image.fromarray(alpha).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    near = np.asarray(Image.fromarray(alpha).filter(ImageFilter.MinFilter(7))) < 255
    spill = near & (g > np.maximum(r, b))
    g2 = np.where(spill, np.maximum(r, b), g)
    rgb = np.stack([r, g2, b], -1).astype(np.uint8)
    out = Image.fromarray(rgb).convert('RGBA')
    out.putalpha(al)
    return out


def trim(im: Image.Image, pad=6) -> Image.Image:
    box = im.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox()
    if not box:
        return im
    x0, y0, x1, y1 = box
    return im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))


def fit(im: Image.Image, size: int, square=True) -> Image.Image:
    im = im.copy()
    im.thumbnail((size, size), Image.LANCZOS)
    if not square:
        return im
    c = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    c.paste(im, ((size - im.width) // 2, (size - im.height) // 2), im)
    return c


def hollow(im: Image.Image, tol=40) -> Image.Image:
    """make the flat centre of a frame transparent (flood from the middle over near-identical colour)"""
    a = np.asarray(im.convert('RGB')).astype(np.int32)
    h, w = a.shape[:2]
    c = a[h // 2, w // 2]
    same = np.abs(a - c).sum(-1) < tol
    inside = flood(same, [(h // 2, w // 2)])
    alpha = Image.fromarray(np.where(inside, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))
    out = im.convert('RGBA')
    out.putalpha(alpha)
    return out, inside


def save(im: Image.Image, name: str, q=82):
    os.makedirs(OUT, exist_ok=True)
    p = os.path.join(OUT, f'{name}.webp')
    im.save(p, quality=q, method=6)
    return os.path.getsize(p)


def main(src: str):
    files = {os.path.splitext(os.path.basename(f))[0]: f for f in glob.glob(os.path.join(src, '**', '*.png'), recursive=True)}
    total = 0
    report = []
    for name, f in sorted(files.items()):
        im = Image.open(f)
        if name.startswith('bg_'):
            n = save(im.convert('RGB').resize((1600, 900), Image.LANCZOS), name, 70)
        elif name.startswith('fx_'):
            n = save(im.convert('RGB').resize((512, 512), Image.LANCZOS), name, 78)  # black bg: drawn with mix-blend-mode: screen
        elif name in ('frame_panel', 'frame_card'):
            out, inside = hollow(im)
            ys, xs = np.where(inside)
            report.append(f'{name}: {im.size} inner window x {xs.min()}-{xs.max()} y {ys.min()}-{ys.max()}')
            sc = 0.75
            n = save(out.resize((round(im.width * sc), round(im.height * sc)), Image.LANCZOS), name, 84)
            if name == 'frame_panel':
                k = 232  # corner block incl. the sword hilts; mirrored in CSS for the other three
                n += save(out.crop((0, 0, k, k)).resize((116, 116), Image.LANCZOS), 'corner_tl', 86)
                n += save(out.crop((0, im.height - k, k, im.height)).resize((116, 116), Image.LANCZOS), 'corner_bl', 86)
                cw = 360
                n += save(trim(out.crop((im.width // 2 - cw // 2, 0, im.width // 2 + cw // 2, 150)), 0).resize((180, 75), Image.LANCZOS), 'crest_top', 86)
        else:
            cut = trim(key_green(im))
            if name in ('banner_title', 'button_gold', 'button_steel', 'divider_sword'):
                wmax = {'banner_title': 800, 'button_gold': 560, 'button_steel': 560, 'divider_sword': 640}[name]
                cut.thumbnail((wmax, wmax), Image.LANCZOS)
                report.append(f'{name}: {cut.size}')
                n = save(cut, name, 84)
            else:
                size = 256 if name in ('crest_fateknight', 'forge_hammer') else 384 if name == 'forge_anvil' else 160 if name.startswith('node_') else 128
                n = save(fit(cut, size), name, 84)
        total += n
    print('\n'.join(report))
    print(f'{len(files)} source images -> {len(os.listdir(OUT))} files, {total / 1024:.0f} KB')


if __name__ == '__main__':
    main(sys.argv[1])
