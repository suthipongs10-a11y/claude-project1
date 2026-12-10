"""Stand-in master blacksmith for the forge stage, until the owner's paintings arrive.

Draws one burly smith in three poses (idle, raise, strike) as a dark, rim-lit silhouette in the game's
navy / gold / leather palette, on a fixed 1024x1536 frame (feet on the same line in every pose), and writes
game/public/ui-art/forge_smith_ph_<pose>.webp at 512x768.

The anchors used by game/src/ui/forgeArt.ts (SMITH_PH) are exact here, as fractions of the frame:
    impact  = IMPACT / (1024, 1536)   the strike pose's hammer face (it lands on the anvil's top face)
    raised  = RAISED / (1024, 1536)   the raised hammer head
    feet    = FEET / 1536             the soles

usage: python3 art/forge_smith.py   (then python3 art/item_pack.py --manifest)
"""
from __future__ import annotations

import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'game', 'public', 'ui-art')

W, H = 1024, 1536
SS = 2  # supersampling
IMPACT = (906, 980)
RAISED = (440, 104)
FEET = 1498

STEEL = (38, 46, 72)
STEEL_HI = (78, 92, 128)
LEATHER = (82, 52, 33)
LEATHER_DK = (56, 36, 24)
SKIN = (128, 90, 68)
BEARD = (86, 84, 90)
GOLD = (220, 176, 84)
GLOVE = (60, 42, 30)
BOOT = (28, 24, 30)
CLOTH = (30, 36, 60)
BLUE = (90, 160, 255)

P = {
    'idle': dict(head=(512, 395), neck=(512, 480), sL=(345, 560), sR=(679, 560), hL=(432, 905), hR=(592, 905),
                 kL=(400, 1185), kR=(640, 1185), aL=(382, 1445), aR=(668, 1445),
                 eL=(300, 760), wL=(392, 905), eR=(778, 700), wR=(764, 828),
                 hammer=((764, 812), (782, 1395)), hammer_head=(782, 1405), head_w=210, head_h=230, hammer_axis=0),
    'raise': dict(head=(528, 405), neck=(526, 488), sL=(368, 565), sR=(690, 565), hL=(440, 905), hR=(608, 905),
                  kL=(392, 1180), kR=(660, 1172), aL=(372, 1445), aR=(692, 1445),
                  eL=(318, 372), wL=(466, 214), eR=(690, 370), wR=(512, 262),
                  hammer=((540, 300), RAISED), hammer_head=RAISED, head_w=300, head_h=170, hammer_axis=None),
    'strike': dict(head=(612, 560), neck=(596, 630), sL=(452, 660), sR=(748, 694), hL=(452, 935), hR=(612, 935),
                   kL=(372, 1195), kR=(700, 1182), aL=(346, 1448), aR=(728, 1448),
                   eL=(566, 805), wL=(702, 836), eR=(782, 800), wR=(792, 858),
                   hammer=((660, 822), (IMPACT[0] - 30, IMPACT[1] - 100)), hammer_head=(IMPACT[0], IMPACT[1] - 100), head_w=200, head_h=150, hammer_axis=None),
}


def s(p):
    return (p[0] * SS, p[1] * SS)


class Pen:
    def __init__(self):
        self.im = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)

    def capsule(self, a, b, r, col):
        a, b = s(a), s(b)
        r *= SS
        self.d.line([a, b], fill=col, width=int(r * 2))
        for x, y in (a, b):
            self.d.ellipse([x - r, y - r, x + r, y + r], fill=col)

    def poly(self, pts, col):
        self.d.polygon([s(p) for p in pts], fill=col)

    def ellipse(self, c, rx, ry, col, outline=None, width=0):
        x, y = s(c)
        self.d.ellipse([x - rx * SS, y - ry * SS, x + rx * SS, y + ry * SS], fill=col, outline=outline, width=width * SS)

    def rect_rot(self, c, w, h, ang, col):
        ca, sa = math.cos(ang), math.sin(ang)
        pts = [(c[0] + ca * x - sa * y, c[1] + sa * x + ca * y) for x, y in ((-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2))]
        self.poly(pts, col)
        return pts


def lerp(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def hammer(pen: Pen, q):
    (h0, h1) = q['hammer']
    ang = math.atan2(h1[1] - h0[1], h1[0] - h0[0])
    # haft from the grip to just past the head
    tail = (h0[0] - math.cos(ang) * 90, h0[1] - math.sin(ang) * 90)
    pen.capsule(tail, h1, 22, (92, 62, 38))
    pen.ellipse(tail, 28, 28, GOLD)  # pommel
    c = lerp(tail, h1, 0.62)
    pen.capsule((c[0] - math.cos(ang) * 8, c[1] - math.sin(ang) * 8), (c[0] + math.cos(ang) * 8, c[1] + math.sin(ang) * 8), 26, GOLD)
    # head: a block across the haft (its long axis perpendicular), gold bands and a blue glass core
    hc = q['hammer_head']
    a2 = ang + math.pi / 2 if q['hammer_axis'] is None else q['hammer_axis']
    pen.rect_rot(hc, q['head_w'], q['head_h'], a2, STEEL)
    pen.rect_rot(hc, q['head_w'] * 0.92, q['head_h'] * 0.8, a2, STEEL_HI)
    pen.rect_rot(hc, q['head_w'] * 0.84, q['head_h'] * 0.62, a2, STEEL)
    for k in (-0.36, 0.36):
        c = (hc[0] + math.cos(a2) * q['head_w'] * k, hc[1] + math.sin(a2) * q['head_w'] * k)
        pen.rect_rot(c, 18, q['head_h'] * 1.02, a2, GOLD)
    pen.ellipse(hc, 22, 22, BLUE, outline=GOLD, width=5)


def body(pen: Pen, q):
    sL, sR, hL, hR = q['sL'], q['sR'], q['hL'], q['hR']
    # legs and boots
    for h, k, a in ((hL, q['kL'], q['aL']), (hR, q['kR'], q['aR'])):
        pen.capsule(h, k, 62, CLOTH)
        pen.capsule(k, a, 54, CLOTH)
        pen.capsule((a[0], a[1] - 40), (a[0] + (28 if a[0] > 512 else -28), FEET - 28), 50, BOOT)
        pen.ellipse(k, 46, 40, STEEL)  # knee cop
        pen.ellipse(k, 30, 26, STEEL_HI)
    # torso: broad chest over a thick waist
    pen.poly([(sL[0] - 30, sL[1] - 20), (sR[0] + 30, sR[1] - 20), (hR[0] + 50, hR[1] + 20), (hL[0] - 50, hL[1] + 20)], STEEL)
    pen.capsule(sL, sR, 70, STEEL)
    mid = lerp(sL, sR, 0.5)
    pen.poly([(mid[0] - 120, mid[1] + 10), (mid[0] + 120, mid[1] + 10), (mid[0] + 70, mid[1] + 150), (mid[0] - 70, mid[1] + 150)], STEEL_HI)
    pen.poly([(mid[0] - 98, mid[1] + 22), (mid[0] + 98, mid[1] + 22), (mid[0] + 58, mid[1] + 136), (mid[0] - 58, mid[1] + 136)], STEEL)
    # apron: chest to below the knees, with a bib strap
    kL, kR = q['kL'], q['kR']
    top = lerp(sL, sR, 0.5)
    pen.poly([(top[0] - 96, top[1] + 120), (top[0] + 96, top[1] + 120), (hR[0] + 46, hR[1]), (kR[0] + 40, kR[1] + 70),
              (kL[0] - 40, kL[1] + 70), (hL[0] - 46, hL[1])], LEATHER)
    pen.poly([(top[0] - 70, top[1] + 150), (top[0] + 70, top[1] + 150), (top[0] + 60, top[1] + 300), (top[0] - 60, top[1] + 300)], LEATHER_DK)
    # belt with tools and a gold buckle
    pen.capsule((hL[0] - 50, hL[1] - 30), (hR[0] + 50, hR[1] - 30), 22, (40, 28, 20))
    bc = lerp((hL[0], hL[1] - 30), (hR[0], hR[1] - 30), 0.5)
    pen.rect_rot(bc, 52, 44, 0, GOLD)
    pen.rect_rot(bc, 30, 24, 0, (40, 28, 20))
    pen.rect_rot((hR[0] + 52, hR[1] + 10), 26, 90, 0.2, STEEL_HI)  # tongs on the belt
    # neck, head, beard
    pen.capsule(q['neck'], (q['head'][0], q['head'][1] + 20), 50, SKIN)
    hx, hy = q['head']
    pen.ellipse((hx, hy), 78, 92, SKIN)
    pen.ellipse((hx - 30, hy - 2), 12, 7, (250, 220, 170))  # eyes catching the forge light
    pen.ellipse((hx + 30, hy - 2), 12, 7, (250, 220, 170))
    pen.ellipse((hx - 30, hy - 2), 6, 6, (30, 22, 20))
    pen.ellipse((hx + 30, hy - 2), 6, 6, (30, 22, 20))
    pen.poly([(hx - 16, hy + 4), (hx + 16, hy + 4), (hx + 10, hy + 40), (hx - 10, hy + 40)], (110, 76, 58))  # nose
    pen.poly([(hx - 80, hy + 14), (hx - 30, hy + 44), (hx + 30, hy + 44), (hx + 80, hy + 14), (hx + 66, hy + 90), (hx + 20, hy + 168), (hx, hy + 214), (hx - 20, hy + 168), (hx - 66, hy + 70)], BEARD)
    pen.capsule((hx, hy + 150), (hx, hy + 236), 14, BEARD)  # braid
    pen.rect_rot((hx, hy + 236), 26, 14, 0, GOLD)
    pen.poly([(hx - 80, hy - 40), (hx + 80, hy - 40), (hx + 70, hy - 92), (hx, hy - 110), (hx - 70, hy - 92)], (44, 42, 48))  # hair
    pen.capsule((hx - 46, hy - 14), (hx - 14, hy - 10), 6, (40, 30, 26))  # brows
    pen.capsule((hx + 14, hy - 10), (hx + 46, hy - 14), 6, (40, 30, 26))


def arms(pen: Pen, q):
    for sh, e, w in ((q['sL'], q['eL'], q['wL']), (q['sR'], q['eR'], q['wR'])):
        pen.capsule(sh, e, 50, SKIN)
        pen.capsule(e, w, 44, GLOVE)
        pen.capsule(lerp(e, w, 0.15), lerp(e, w, 0.3), 48, (80, 58, 40))  # glove cuff
        pen.ellipse(w, 42, 42, GLOVE)
    # pauldron over the smith's right shoulder (screen left)
    sL = q['sL']
    pen.ellipse(sL, 96, 74, STEEL)
    pen.ellipse(sL, 96, 74, None, outline=GOLD, width=9)
    pen.ellipse((sL[0] + 4, sL[1] - 8), 58, 38, STEEL_HI)
    pen.ellipse((sL[0] + 4, sL[1] - 8), 40, 24, STEEL)


def draw(pose: str) -> Image.Image:
    q = P[pose]
    pen = Pen()
    if pose == 'raise':
        hammer(pen, q)
    body(pen, q)
    if pose == 'idle':
        hammer(pen, q)
    arms(pen, q)
    if pose == 'strike':
        hammer(pen, q)
    return light(pen.im)


def light(im: Image.Image) -> Image.Image:
    """dark outline, warm forge rim from the right, a cool rim from the upper left, and a floor-dark fade"""
    a = np.asarray(im).astype(np.float32)
    al = a[..., 3] / 255
    rgb = a[..., :3]
    m = Image.fromarray((al * 255).astype(np.uint8))

    def shifted(dx, dy):
        return np.asarray(m.transform(m.size, Image.AFFINE, (1, 0, dx, 0, 1, dy))).astype(np.float32) / 255

    warm = np.clip(al - shifted(26 * SS // 2, 6), 0, 1)
    warm = np.asarray(Image.fromarray((warm * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2 * SS))).astype(np.float32) / 255 * al
    cool = np.clip(al - shifted(-10 * SS // 2, -10 * SS // 2), 0, 1)
    cool = np.asarray(Image.fromarray((cool * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3 * SS))).astype(np.float32) / 255 * al
    ys = np.linspace(0, 1, rgb.shape[0])[:, None]
    shade = 0.62 + 0.2 * (1 - ys) - 0.25 * np.clip((ys - 0.8) / 0.2, 0, 1)
    rgb = rgb * shade[..., None]
    rgb = rgb + warm[..., None] * np.array([255, 150, 60]) * 0.85
    rgb = rgb + cool[..., None] * np.array([110, 150, 230]) * 0.45
    rgb = np.clip(rgb, 0, 255)
    out = Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), 'RGBA')
    # crisp dark outline under everything
    ol = m.filter(ImageFilter.MaxFilter(9 if SS == 2 else 5))
    base = Image.new('RGBA', im.size, (8, 8, 14, 0))
    base.putalpha(ol)
    base.alpha_composite(out)
    return base.resize((W // 2, H // 2), Image.LANCZOS)


def main():
    os.makedirs(OUT, exist_ok=True)
    for pose in ('idle', 'raise', 'strike'):
        p = os.path.join(OUT, f'forge_smith_ph_{pose}.webp')
        draw(pose).save(p, quality=82, method=6, alpha_quality=90)
        print(p, os.path.getsize(p) // 1024, 'KB')


if __name__ == '__main__':
    main()
