"""Combat FX sheet (32x32 cells). Rows: slash, spark, arrow, bolt, holy, soul, ring."""
from __future__ import annotations

import math

import numpy as np
from PIL import Image, ImageDraw

C = 32


def _cell():
    im = Image.new('RGBA', (C, C), (0, 0, 0, 0))
    return im, ImageDraw.Draw(im)


def slash(i, n=5):
    im, d = _cell()
    t = i / (n - 1)
    a0 = -120 + t * 60
    span = 100 - t * 30
    for r, col in ((14, '#ffffff'), (12, '#bff6ff'), (10, '#5fd8ee')):
        w = max(1, int((3 - t * 2.4) * (1 if r == 14 else 0.8)))
        if t > 0.75 and r == 14:
            continue
        d.arc([16 - r, 16 - r, 16 + r, 16 + r], a0, a0 + span, fill=col, width=w)
    return im


def spark(i):
    im, d = _cell()
    r = [3, 7, 10, 12][i]
    cols = ['#ffffff', '#fff2b0', '#ffd060', '#c08030']
    for k in range(8):
        a = math.radians(k * 45 + (22 if k % 2 else 0))
        L = r if k % 2 == 0 else r * 0.55
        x, y = 16 + math.cos(a) * L, 16 + math.sin(a) * L
        d.line([(16, 16), (x, y)], fill=cols[i], width=1 if i > 1 else 2)
    if i < 2:
        d.ellipse([16 - 2, 16 - 2, 16 + 2, 16 + 2], fill='#ffffff')
    return im


def arrow(_):
    im, d = _cell()
    d.line([(4, 16), (24, 16)], fill='#8a6a44', width=1)
    d.polygon([(24, 14), (28, 16), (24, 18)], fill='#dfe6f0')
    d.line([(4, 15), (7, 15)], fill='#e0e0e0'); d.line([(4, 17), (7, 17)], fill='#e0e0e0')
    return im


def bolt(i):
    im, d = _cell()
    for k in range(4):
        x = 20 - k * 4 - (i % 2)
        r = 4 - k
        d.ellipse([x - r, 16 - r, x + r, 16 + r], fill=['#e6ffff', '#7ff3ff', '#2aa7b8', '#1d5f7a'][k])
    return im


def holy(i):
    im, d = _cell()
    for k in range(6):
        ang = k * 60 + i * 15
        rr = 4 + i * 1.6
        x = 16 + math.cos(math.radians(ang)) * rr
        y = 22 - i * 2.5 + math.sin(math.radians(ang)) * rr * 0.4
        c = '#fff6d0' if (k + i) % 2 else '#ffd86a'
        d.line([(x, y - 2), (x, y + 2)], fill=c)
        d.line([(x - 2, y), (x + 2, y)], fill=c)
    if i < 3:
        d.ellipse([16 - 6 + i, 22 - 2, 16 + 6 - i, 22 + 2], outline='#ffd86a')
    return im


def soul(i):
    im, d = _cell()
    y = 22 - i * 2
    flick = [0, 1, 0, -1, 0, 1][i]
    d.polygon([(16 - 4, y + 4), (16 + 4, y + 4), (16 + 3, y - 2), (16 + flick, y - 9), (16 - 3, y - 2)], fill='#2aa7b8')
    d.polygon([(16 - 2, y + 3), (16 + 2, y + 3), (16 + 2, y - 1), (16 + flick, y - 6), (16 - 2, y - 1)], fill='#7ff3ff')
    d.ellipse([16 - 1, y, 16 + 1, y + 2], fill='#e6ffff')
    return im


def ring(i):
    im, d = _cell()
    r = 6 + i * 2
    d.ellipse([16 - r, 16 - r * 0.45, 16 + r, 16 + r * 0.45], outline=['#e6ffff', '#7ff3ff', '#2aa7b8', '#1d5f7a'][i], width=1)
    return im


ROWS = [('slash', slash, 5), ('spark', spark, 4), ('arrow', arrow, 1), ('bolt', bolt, 4),
        ('holy', holy, 6), ('soul', soul, 6), ('ring', ring, 4)]


def build():
    cols = max(n for _, _, n in ROWS)
    out = Image.new('RGBA', (cols * C, len(ROWS) * C), (0, 0, 0, 0))
    meta = {}
    for r, (name, fn, n) in enumerate(ROWS):
        for i in range(n):
            out.paste(fn(i), (i * C, r * C))
        meta[name] = {'row': r, 'frames': n}
    return out, meta
