"""The picture of the ticket for boring a hole (borer), 30 x 30: a golden ticket with the ring of a socket in its middle and a violet crystal in the ring.
usage: bake_borer.py [souls.png]     puts it at the very end of assets/wear/souls.png, or in place of the one that is there already (needs pillow)"""
import os, sys
from PIL import Image
BEFORE = 279; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'assets', 'wear', 'souls.png')
im = Image.new('RGBA', (30, 30)); px = im.load(); INK = (62, 36, 20); R = 3
def at(x, y):
    """the ticket lies a little aslant: where a point of the picture is on it"""
    u, v = x - 14.5, y - 14.5; return u * 0.97 - v * 0.24, u * 0.24 + v * 0.97
def on(x, y):
    u, v = at(x, y)
    if abs(u) > 13.2 or abs(v) > 8.6: return False
    return (abs(u) - 13.6) ** 2 + v * v > 6.2   # a bite out of each end
for y in range(30):
    for x in range(30):
        if not on(x, y): continue
        u, v = at(x, y); d = (u * u + v * v) ** 0.5; edge = not all(on(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        if edge: c = INK
        elif d < 2.9: c = (246, 226, 255) if u + v < -1.4 else (190, 120, 255) if u < 0.8 else (122, 62, 204)   # the crystal
        elif d < 4.1: c = (52, 22, 84)
        elif d < 5.6: c = (255, 246, 206) if u + v < -1 else (196, 128, 40)   # the ring of the socket
        elif abs(abs(u) - 9) < 0.55: c = (176, 108, 34) if int(v + 20) % 2 else (246, 204, 104)   # where it is torn off
        elif abs(v) > 6.4: c = (255, 232, 150) if v < 0 else (206, 138, 46)
        else: c = (250, 208, 104) if v < 1 else (236, 184, 78)
        px[x, y] = c + (255,)
for x, y in ((24, 3), (23, 4), (24, 4), (25, 4), (24, 5), (4, 25), (5, 24), (5, 25), (5, 26), (6, 25)): px[x, y] = (255, 255, 255, 255) if (x, y) in ((24, 4), (5, 25)) else (214, 176, 255, 255)
old = Image.open(OUT).convert('RGBA'); s = Image.new('RGBA', ((BEFORE + 1) * 30, 30)); s.paste(old.crop((0, 0, BEFORE * 30, 30)), (0, 0)); s.paste(im, (BEFORE * 30, 0)); s.save(OUT, optimize=True); print(s.size)
