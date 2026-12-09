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


# ---------------------------------------------------------------- small extras (32px)
def dust(i):
    im, d = _cell()
    r = 2 + i
    c = ['#8a8070', '#776e60', '#655d52', '#4f4942', '#3c3733'][i]
    for dx, dy in ((-4, 0), (3, -1), (0, -3)):
        x, y = 16 + dx * (1 + i * 0.3), 26 + dy - i
        d.ellipse([x - r * 0.6, y - r * 0.5, x + r * 0.6, y + r * 0.5], fill=c)
    return im


def poison(i):
    im, d = _cell()
    for k, (x, y0) in enumerate(((11, 24), (17, 26), (21, 22), (14, 20))):
        y = y0 - i * 3 - k
        r = 1 + (k + i) % 3 * 0.7
        d.ellipse([x - r, y - r, x + r, y + r], outline='#9cf06a', fill='#3c8a2a' if i < 3 else None)
    return im


def buff(i):
    im, d = _cell()
    for k, x in enumerate((9, 16, 23)):
        y = 26 - i * 4 - k * 3
        d.polygon([(x - 3, y + 2), (x, y - 2), (x + 3, y + 2)], fill='#fff2b0' if k == 1 else '#ffd86a')
    return im


def claw(i):
    im, d = _cell()
    L = [6, 12, 16, 16][i]
    col = ['#ffffff', '#ffd0c0', '#ff4a4a', '#a11a2a'][i]
    for k in range(3):
        x = 10 + k * 5
        d.line([(x, 8), (x + L * 0.5, 8 + L)], fill=col, width=2 if i < 3 else 1)
    return im


ROWS += [('dust', dust, 5), ('poison', poison, 4), ('buff', buff, 3), ('claw', claw, 4)]

# ---------------------------------------------------------------- large FX (64px)
L = 64


def _lcell():
    im = Image.new('RGBA', (L, L), (0, 0, 0, 0))
    return im, ImageDraw.Draw(im)


def shock(i):
    im, d = _lcell()
    r = 8 + i * 5
    for k, c in enumerate(['#ffffff', '#bff6ff', '#5fd8ee'][: max(1, 3 - i // 2)]):
        rr = r - k * 3
        d.ellipse([32 - rr, 48 - rr * 0.32, 32 + rr, 48 + rr * 0.32], outline=c, width=2 if i < 3 else 1)
    for k in range(6 - i):
        a = math.radians(200 + k * 28)
        x, y = 32 + math.cos(a) * r, 46 + math.sin(a) * r * 0.5 - i * 2
        d.rectangle([x, y, x + 1, y + 1], fill='#cfc0a0')
    return im


def impact(i):
    im, d = _lcell()
    r = [6, 14, 20, 24, 26, 26][i]
    cols = ['#ffffff', '#fff6d0', '#ffd86a', '#ff9a40', '#a14a20', '#5a2a18']
    pts = []
    for k in range(16):
        a = math.radians(k * 22.5 + i * 7)
        rr = r if k % 2 == 0 else r * 0.45
        pts.append((32 + math.cos(a) * rr, 32 + math.sin(a) * rr))
    if i < 4:
        d.polygon(pts, fill=cols[i])
        d.ellipse([32 - r * 0.3, 32 - r * 0.3, 32 + r * 0.3, 32 + r * 0.3], fill='#ffffff')
    else:
        d.polygon(pts, outline=cols[i])
    for k in range(8):
        a = math.radians(k * 45 + 20)
        rr = r * 1.1 + i * 2
        x, y = 32 + math.cos(a) * rr, 32 + math.sin(a) * rr
        d.rectangle([x, y, x + 1, y + 1], fill=cols[min(5, i + 1)])
    return im


def pillar(i):
    im, d = _lcell()
    w = [4, 10, 14, 12, 8, 3][i]
    d.rectangle([32 - w, 0, 32 + w, 54], fill='#ffd86a' if i in (1, 2) else '#b0802a')
    d.rectangle([32 - w // 2, 0, 32 + w // 2, 54], fill='#fff6d0')
    d.ellipse([32 - w - 6, 50, 32 + w + 6, 58], outline='#ffd86a')
    for k in range(5):
        x = 32 + (k - 2) * (w + 2)
        y = 50 - ((i * 9 + k * 13) % 48)
        d.point((x, y), fill='#ffffff')
    return im


def runecircle(i):
    im, d = _lcell()
    rx, ry = 22, 8
    c = '#c38cff' if i % 2 else '#7ff3ff'
    d.ellipse([32 - rx, 50 - ry, 32 + rx, 50 + ry], outline=c, width=1)
    d.ellipse([32 - rx + 5, 50 - ry + 2, 32 + rx - 5, 50 + ry - 2], outline='#6a2fb0')
    for k in range(6):
        a = math.radians(k * 60 + i * 15)
        x, y = 32 + math.cos(a) * (rx - 2), 50 + math.sin(a) * (ry - 1)
        d.rectangle([x - 1, y - 1, x + 1, y + 1], fill='#f1e0ff')
    if i >= 2:
        h = (i - 1) * 8
        d.line([(32, 50), (32, 50 - h)], fill='#c38cff', width=3)
        d.line([(32, 50), (32, 50 - h)], fill='#f1e0ff', width=1)
    return im


def darkslash(i):
    im, d = _lcell()
    t = i / 4
    for sign in (1, -1):
        a0 = (-140 if sign > 0 else -40) + t * 30 * sign
        for r, col, w in ((26, '#ffd0c0', 3), (23, '#ff4a4a', 3), (20, '#a11a2a', 2)):
            if t > 0.7 and col == '#ffd0c0':
                continue
            d.arc([32 - r, 32 - r, 32 + r, 32 + r], a0, a0 + 100 - t * 40, fill=col, width=max(1, int(w * (1 - t * 0.6))))
    return im


def fire(i):
    im, d = _lcell()
    for k in range(7):
        x = 14 + k * 6
        h = [10, 20, 26, 22, 14, 6][i] * (0.7 + 0.3 * ((k * 37) % 5) / 4)
        base = 54
        d.polygon([(x - 4, base), (x + 4, base), (x + 1, base - h), (x - 1, base - h * 0.7)], fill='#a11a2a')
        d.polygon([(x - 2, base), (x + 2, base), (x, base - h * 0.65)], fill='#ff9a40')
        d.line([(x, base), (x, base - h * 0.35)], fill='#fff2b0')
    return im


def telegraph(i):
    im, d = _lcell()
    rx, ry = 28, 9
    a = [0.55, 0.8, 1.0, 0.8][i]
    d.ellipse([32 - rx, 50 - ry, 32 + rx, 50 + ry], outline='#ff3040', width=2)
    irx, iry = rx * a, ry * a
    d.ellipse([32 - irx, 50 - iry, 32 + irx, 50 + iry], outline='#ff7a6a', width=1)
    d.polygon([(32, 38), (35, 44), (29, 44)], fill='#ff3040')
    return im


def ultaura(i):
    im, d = _lcell()
    for k in range(9):
        x = 14 + k * 4.5
        h = 12 + ((k * 7 + i * 5) % 11) * 2
        y = 58 - ((i * 6 + k * 4) % 10)
        c = ['#fff2b0', '#ffd86a', '#7ff3ff'][k % 3]
        d.line([(x, y), (x, y - h)], fill=c, width=1)
        d.point((x, y - h - 2), fill='#ffffff')
    return im


LROWS = [('shock', shock, 6), ('impact', impact, 6), ('pillar', pillar, 6), ('runecircle', runecircle, 6),
         ('darkslash', darkslash, 5), ('fire', fire, 6), ('telegraph', telegraph, 4), ('ultaura', ultaura, 6)]


def build_large():
    cols = max(n for _, _, n in LROWS)
    out = Image.new('RGBA', (cols * L, len(LROWS) * L), (0, 0, 0, 0))
    meta = {}
    for r, (name, fn, n) in enumerate(LROWS):
        for i in range(n):
            out.paste(fn(i), (i * L, r * L))
        meta[name] = {'row': r, 'frames': n}
    return out, meta
