"""ตัวละคร ศัตรู คู่หู  หันหน้าไปทาง +x ของตัวเอง แล้วหมุนตามทิศ"""
import math
import numpy as np
from sdf import Scene, rot, S, camera, frame_z
from pix import render, shadow_img
from props import rng, bag, loot

JOBS = ('scout', 'guard', 'spear', 'sling', 'heal')
LOOKS = [dict(skin='skin', hair='hairT', hc='hair', style='bob'),
         dict(skin='skinl', hair='hairbT', hc='hairb', style='tail'),
         dict(skin='skind', hair='hairT', hc='hair', style='knot')]


def arm(s, sh, pitch, side, L, skin, cuff, r=.052):
    """แขน: pitch 0 = ห้อยลง 90 = ชี้หน้า 180 = ชูขึ้น"""
    a, b = math.radians(pitch), side
    d = np.array((math.sin(a), b, -math.cos(a)))
    d /= np.linalg.norm(d)
    e = np.array(sh) + d * L
    s.cap(sh, e, r, cuff, r * .92)
    s.ell(e + d * .035, r * 1.18, skin)
    return e + d * .04, d


def human(job, look, pose, big=False):
    """คืน (Scene, stamps)"""
    s = Scene()
    k = LOOKS[look]
    skin, hair = k['skin'], k['hair']
    p = dict(bob=0, lean=0, legs=0, al=8, ar=8, sl=.35, sr=-.35, wa=0, tool=None, blink=False, dx=0, tilt=0, lie=0, crouch=0, glow=0)
    p.update(pose)
    cloth = dict(scout='cream', guard='red', spear='blue', sling='leaf', heal='purple')[job]
    trim = dict(scout='teal', guard='gold', spear='cream', sling='gold', heal='pink')[job]
    if p['lie']:
        s.push((0, 0, .1), rot('y', -82))
    s.push((p['dx'], 0, p['bob'] - p['crouch'] * .06), rot('y', p['lean']))
    # ขา
    for sgn in (1, -1):
        a = math.radians(p['legs'] * sgn)
        hip = np.array((0, .085 * sgn, .23))
        foot = np.array((math.sin(a) * .2, .09 * sgn, .045 + max(0, math.sin(a)) * .06 - p['bob'] + p['crouch'] * .06))
        s.cap(hip, foot + (0, 0, .03), .062, skin, .05)
        s.ell(foot + (.025, 0, 0), (.085, .06, .048), 'woodd')
    # ตัว
    s.group(.03)
    s.cap((0, 0, .27), (0, 0, .42), .155, cloth, .125)
    s.cyl((0, 0, .17), (0, 0, .3), .2, cloth, .15, r=.02)
    s.end()
    s.torus((0, 0, .3), .145, .028, trim)
    s.box((.15, 0, .29), (.02, .04, .04), 'gold' if job != 'guard' else 'metal')
    # หัว
    s.push((.02, 0, .68), rot('x', p['tilt']))
    s.ell((0, 0, 0), (.25, .26, .235), skin)
    for sgn in (1, -1):
        s.ell((0, .255 * sgn, -.03), (.045, .03, .05), skin)
    s.group(.05)
    s.ell((-.05, 0, .055), (.262, .285, .235), hair, amp=.012, freq=14)
    # หน้าม้า
    for i, y in enumerate((-.17, -.06, .06, .17)):
        s.ell((.165 - abs(y) * .25, y, .135 - (i % 2) * .02), (.09, .068, .07), hair, rot('y', 28))
    if k['style'] == 'bob':
        for sgn in (1, -1):
            s.ell((-.03, .215 * sgn, -.08), (.11, .065, .13), hair)
        s.ell((-.16, 0, -.08), (.12, .2, .13), hair)
    elif k['style'] == 'tail':
        s.ell((-.24, 0, .12), .07, hair)
        s.cap((-.27, 0, .08), (-.36, 0, -.2), .085, hair, .035)
        for sgn in (1, -1):
            s.ell((.03, .235 * sgn, -.04), (.06, .035, .12), hair)
    else:
        s.ell((-.06, 0, .33), (.09, .09, .1), hair)
    s.end()
    if k['style'] == 'knot' and job in ('scout', 'guard', 'sling'):
        s.torus((-.06, 0, .27), .06, .022, trim)
    # เครื่องหัว
    if job == 'scout':
        s.torus((-.02, 0, .1), .262, .028, 'teal')
        s.ell((.02, .27, .2), (.035, .02, .1), 'leafy', rot('x', -25))
    elif job == 'guard':
        s.torus((-.02, 0, .09), .264, .032, 'metal')
        s.box((.25, 0, .11), (.02, .075, .055), 'stone')
        s.ell((.268, 0, .11), .028, 'glowE')
    elif job == 'spear':                                     # งอบ
        s.cyl((-.02, 0, .1), (-.02, 0, .33), .4, 'weave', .06, r=.01)
        s.ell((-.02, 0, .34), .05, 'red')
    elif job == 'sling':
        s.ell((-.03, 0, .09), (.268, .288, .22), 'leaf')
        s.torus((-.02, 0, .075), .262, .026, 'gold')
        s.cap((-.27, 0, .06), (-.4, .08, -.08), .05, 'leaf', .02)
        s.cap((-.27, 0, .06), (-.4, -.08, -.04), .05, 'leaf', .02)
    elif job == 'heal':
        for i in range(9):
            a = i * .698
            s.ell((-.02 + math.cos(a) * .255, math.sin(a) * .27, .12), .05, ('pink', 'white', 'leafy')[i % 3])
    s.pop()
    # แขน + ของในมือ
    hl, dl = arm(s, (0, .15, .42), p['al'], p['sl'], .13, skin, cloth)
    hr, dr = arm(s, (0, -.15, .42), p['ar'], p['sr'], .13, skin, cloth)
    if job == 'guard':
        s.ell((0, .17, .45), (.09, .075, .07), 'metal')
        s.ell((0, -.17, .45), (.09, .075, .07), 'metal')
    if job == 'heal':
        s.torus((0, 0, .43), .12, .045, 'pink')
    if job == 'scout':
        s.torus((0, 0, .44), .1, .045, 'teal')
        s.box((-.1, .14, .24), (.05, .05, .055), 'wood')
    if job == 'spear':
        s.cap((-.02, .14, .44), (.03, -.13, .28), .035, 'cream')
    tool = p['tool']
    if tool == 'weapon':
        tool = job
    if tool:
        w = math.radians(p['wa'])                             # มุมด้ามเทียบแนวตั้ง
        u = np.array((math.sin(w), 0, math.cos(w)))
        q = np.array((math.cos(w), 0, -math.sin(w)))
        side = np.array((0, 1., 0))
        F = np.stack([q, side, u], 1)
        if tool == 'guard':
            s.cap(hr - u * .12, hr + u * .4, .028, 'woodl')
            s.box(hr + u * .44, (.15, .1, .1), 'rock', F, r=.03)
            s.box(hr + u * .44, (.05, .108, .108), 'gold', F, r=.01)
        elif tool == 'spear':
            s.cap(hr - u * .42, hr + u * .5, .022, 'woodl')
            s.cap(hr + u * .5, hr + u * .74, .05, 'metal', .006)
            s.torus(hr + u * .5, .035, .018, 'red', F)
        elif tool == 'sling':
            s.cap(hr, hr + u * .2, .012, 'cream')
            s.ell(hr + u * .24, .05, 'rock')
            s.box((.02, .16, .24), (.06, .05, .06), 'wood')
        elif tool == 'heal':
            s.cap(hr - u * .3, hr + u * .42, .024, 'log')
            s.torus(hr + u * .53, .09, .022, 'log', np.stack([u, q, side], 1))
            s.ell(hr + u * .53, .055 + .03 * p['glow'], 'glowE')
        elif tool == 'scout':
            s.cap(hr - u * .05, hr + u * .1, .024, 'woodd')
            s.cap(hr + u * .1, hr + u * .34, .035, 'metal', .008)
        elif tool == 'axe':
            s.cap(hr - u * .08, hr + u * .3, .022, 'woodl')
            s.box(hr + u * .28 + q * .06, (.09, .02, .06), 'metal', F)
        elif tool == 'rod':
            s.cap(hr - u * .06, hr + u * .75, .02, 'bamb', .01)
            t = hr + u * .75
            s.cap(t, np.array((t[0] + .05, t[1], .02)), .006, 'white')
    s.pop()
    if p['lie']:
        s.pop()
    # ตาและปาก (คิดตำแหน่งในพิกัดโลกของตัวละคร)
    R = (rot('y', -82) if p['lie'] else np.eye(3))
    T = np.array((0, 0, .1)) if p['lie'] else np.zeros(3)

    def wpos(v):
        v = rot('x', p['tilt']) @ np.array(v, float) + (.02, 0, .68)
        v = rot('y', p['lean']) @ v + (p['dx'], 0, p['bob'] - p['crouch'] * .06)
        return R @ v + T

    def wdir(v):
        return R @ rot('y', p['lean']) @ rot('x', p['tilt']) @ np.array(v, float)
    st = []
    for sgn in (1, -1):
        st.append(('blink' if p['blink'] or p['lie'] else 'eye', wpos((.228, .1 * sgn, -.025)), wdir((.9, .38 * sgn, 0))))
        st.append(('blush', wpos((.2, .155 * sgn, -.1)), wdir((.78, .6 * sgn, 0))))
    st.append(('mouth', wpos((.243, 0, -.115)), wdir((1, 0, 0))))
    return s, st


# ตาพิเศษและเครื่องหมายอารมณ์ (เฉพาะฉากต่อสู้)
GLYPH = {'wince>': ('##.....', '.###...', '...###.', '.....##', '...###.', '.###...', '##.....'),
         'dizzy': ('##...##', '###.###', '.#####.', '..###..', '.#####.', '###.###', '##...##'),
         'star': ('.....o.....', '....ogo....', '....ogo....', '.oooggGooo.', 'oggggggGGGo', '.oggggGGGo.', '..oggGGGo..', '..oggGGGo..', '.oggGoGGGo.', '.ogGo.oGGo.', '..oo...oo..'),
         'sweat': ('...o...', '..obo..', '..obo..', '.obwbo.', '.owbbo.', 'obwbbBo', 'obbbbBo', '.obbBo.', '..ooo..')}
GLYPH['wince<'] = tuple(r[::-1] for r in GLYPH['wince>'])
INK = {'#': (255, 246, 220), 'o': (46, 28, 40), 'g': (255, 236, 130), 'G': (236, 172, 52), 'b': (142, 214, 240), 'B': (84, 160, 214), 'w': (255, 255, 255)}


def slyeye(img, x, y, f, scale):
    """ตาเจ้าเล่ห์กลางหน้ากาก: เปลือกตาหรี่ ประกายเหลืองใต้ตาดำ ไม่ล้นขอบหน้า  หันข้างเห็นตาเดียว"""
    if f < (.5 if scale > 70 else .62):
        return
    if scale < 70:
        X, Y = int(round(x - 1)), int(round(y - 1))
        for j, row in enumerate(('wg', 'go')):
            for i, c in enumerate(row):
                if img[Y + j, X + i - 2:X + i + 3, 3].all():
                    img[Y + j, X + i] = (*INK[c], 255)
        return
    rx, ry = .046 * scale * min(1, .5 + f * .55), .062 * scale
    for Y in range(int(y - ry - 1), int(y + ry + 2)):
        for X in range(int(x - rx - 1), int(x + rx + 2)):
            u, w = (X + .5 - x) / rx, (Y + .5 - y) / ry
            if u * u + w * w > 1 or w < -.6 or not img[Y, X - 2:X + 3, 3].all():
                continue
            c = (28, 14, 30)
            if (u / .92) ** 2 + ((w + .34) / .94) ** 2 > 1:
                c = (248, 200, 84)
            elif ((u + .28) / .42) ** 2 + ((w + .22) / .32) ** 2 <= 1:
                c = (255, 252, 244)
            img[Y, X] = (*c, 255)


def stamp(img, st, Rz, ax, ay, scale, elev, ek=1.):
    r, u, v = camera(elev)
    big = scale > 70
    for kind, pos, d in st:
        w, d = Rz @ pos, Rz @ d
        f = float(d @ v)
        if f < .22:
            continue
        x, y = ax + (w @ r) * scale, ay - (w @ u) * scale
        if kind == 'eye':
            if not big:
                X, Y = int(round(x - 1)), int(round(y - 2))
                img[Y:Y + 4, X:X + 2] = (30, 16, 30, 255)
                img[Y:Y + 1, X:X + 1] = (255, 250, 240, 255)
            else:
                rx, ry = .042 * scale * ek * min(1, .55 + f * .5), .066 * scale * ek
                for Y in range(int(y - ry - 1), int(y + ry + 2)):
                    for X in range(int(x - rx - 1), int(x + rx + 2)):
                        q = ((X + .5 - x) / rx) ** 2 + ((Y + .5 - y) / ry) ** 2
                        if q <= 1:
                            c = (28, 14, 30) if (Y - y) < ry * .35 else (92, 52, 60)
                            if ((X + .5 - x + rx * .3) / (rx * .5)) ** 2 + ((Y + .5 - y + ry * .42) / (ry * .36)) ** 2 <= 1:
                                c = (255, 252, 244)
                            img[Y, X] = (*c, 255)
        elif kind == 'blink':
            n = max(1, int(.045 * scale))
            X, Y = int(round(x)), int(round(y))
            img[Y, X - n:X + n] = (40, 20, 34, 255)
        elif kind == 'blush' and f > .4:
            n = 1 if not big else int(.032 * scale)
            X, Y = int(round(x)), int(round(y))
            a = img[Y:Y + (1 if not big else 2), X - n:X + n]
            m = a[..., 3] > 0
            a[..., :3][m] = (a[..., :3][m] * .45 + np.array((236, 104, 92)) * .55).astype(np.uint8)
        elif kind == 'mouth' and big:
            X, Y = int(round(x)), int(round(y))
            img[Y, X - 2:X + 2] = (112, 44, 44, 255)
            img[Y + 1, X - 1:X + 1] = (160, 62, 58, 255)
        elif kind == 'sly':
            slyeye(img, x, y, f, scale)
        elif kind in GLYPH:
            g = GLYPH[kind]
            X, Y = int(round(x)) - len(g[0]) // 2, int(round(y)) - len(g) // 2
            for j, row in enumerate(g):
                for i, c in enumerate(row):
                    if c != '.' and (c != '#' or img[Y + j, X + i, 3]):
                        img[Y + j, X + i] = (*INK[c], 255)




# ---------- ท่าทาง
def pose_human(anim, f, n):
    t = f / n * 2 * math.pi
    if anim == 'idle':
        return dict(bob=(0, .008, .016, .008)[f % 4], al=6, ar=6, blink=f == 3)
    if anim == 'walk':
        return dict(bob=abs(math.sin(t)) * .035, legs=math.sin(t) * 38, al=-math.sin(t) * 38, ar=math.sin(t) * 38, lean=4)
    if anim == 'work':
        a = (150, 175, 180, 95, 50, 100)[f]
        return dict(al=a, ar=a, sl=-.3, sr=.3, wa=(-50, -75, -80, 40, 95, 20)[f], lean=(-6, -10, -10, 8, 16, 4)[f], tool='axe',
                    crouch=(0, 0, 0, .3, .8, .2)[f])
    if anim == 'fish':
        return dict(al=70, ar=78, sl=-.3, sr=.3, wa=(38, 40, 42, 40)[f], tool='rod', bob=(0, .006, .012, .006)[f])
    if anim == 'bidle':
        return dict(bob=(0, .01, .02, .01)[f], al=25, ar=48 + f % 2 * 2, sl=.5, sr=-.75, wa=(8, 9, 11, 9)[f], tool='weapon', lean=3,
                    legs=10, crouch=.4)
    return {}


def pose_attack(job, f):
    if job in ('guard', 'scout'):
        return dict(ar=(110, 160, 175, 80, 55, 50)[f], al=(60, 100, 120, 60, 30, 25)[f], sl=-.1, sr=0,
                    wa=(-10, -40, -55, 60, 105, 60)[f], lean=(-4, -10, -13, 14, 20, 8)[f], legs=(10, 14, 18, 30, 34, 16)[f],
                    dx=(0, -.03, -.05, .08, .12, .05)[f], tool='weapon', crouch=(0, 0, 0, .4, 1, .4)[f])
    if job == 'spear':
        return dict(ar=(60, 40, 30, 88, 92, 70)[f], al=(60, 50, 45, 85, 88, 60)[f], sl=-.4, sr=.1,
                    wa=(70, 80, 84, 90, 90, 60)[f], lean=(0, -8, -12, 12, 16, 6)[f], legs=(10, 14, 18, 32, 36, 16)[f],
                    dx=(0, -.06, -.1, .1, .16, .05)[f], tool='weapon')
    if job == 'sling':
        return dict(ar=(120, 165, 200, 110, 80, 55)[f], al=(60, 80, 85, 60, 30, 25)[f], sr=-.2,
                    wa=(-40, -90, -150, 60, 95, 40)[f], lean=(-4, -8, -10, 12, 14, 6)[f], legs=(8, 12, 16, 28, 30, 14)[f], tool='weapon')
    return dict(ar=(80, 110, 140, 150, 140, 90)[f], al=(50, 90, 130, 145, 130, 70)[f], wa=(5, 0, -4, -4, 0, 4)[f], tool='weapon',
                bob=(0, .02, .05, .06, .04, .01)[f], glow=(0, .4, .8, 1, .8, .3)[f])


def frame(sc, st, yaw, W, H, ax, ay, scale=S, elev=30., ek=1., flip=False, **k):
    """หมุนทั้งฉากรอบแกน z ตามทิศ (flip = สลับซ้ายขวาให้อาวุธอยู่มือด้านใกล้กล้อง) แล้วเรนเดอร์"""
    Rz = rot('z', yaw) @ np.diag([1, -1 if flip else 1, 1])
    for r in sc.rows:
        i = 14
        M = np.array(r[i:i + 9]).reshape(3, 3).T
        t = np.array(r[i + 9:i + 12])
        r[i:i + 9] = (Rz @ M).T.flatten()
        r[i + 9:i + 12] = Rz @ t
    img, sh = render(sc, W, H, ax, ay, scale, elev=elev, dith=0, edge=k.pop('edge', .055), **k)
    stamp(img, st, Rz, ax, ay, scale, elev, ek=ek)
    return img, sh


# ---------- ศัตรู/คู่หู : คืน (Scene, stamps)
def bodypose(anim, f):
    """พารามิเตอร์กลาง: bob, squash, lunge, open"""
    if anim == 'idle':
        q = (0, .4, 1, .4)[f % 4]
        return dict(sq=q * .035, dx=0, up=0, att=0, blink=f == 3 and False, walk=None)
    if anim == 'walk':
        return dict(sq=0, dx=0, up=abs(math.sin(f / 6 * 6.283)) * .04, att=0, blink=False, walk=f / 6 * 6.283)
    if anim == 'attack':
        a = (.3, .8, 1, -.8, -1, -.3)[f]
        return dict(sq=(.03, .07, .09, -.05, -.06, 0)[f], dx=(-.03, -.08, -.12, .16, .2, .06)[f], up=(0, 0, .02, .1, .02, 0)[f], att=a, blink=False, walk=None)
    if anim == 'hurt':
        return dict(sq=.06, dx=-.1, up=.02, att=.2, blink=True, walk=None)
    if anim == 'ko':
        return dict(sq=.16, dx=0, up=0, att=0, blink=True, walk=None)
    return dict(sq=0, dx=0, up=0, att=0, blink=False, walk=None)


def eyes(x, y, z, d, blink, n=None):
    k = 'blink' if blink else 'eye'
    return [(k, np.array((x, y * q, z)), np.array((d[0], d[1] * q, d[2]))) for q in (1, -1)]


def monkey(q):
    """ลิงโคลน"""
    s = Scene()
    a, w = q['att'], q['walk']
    s.push((q['dx'], 0, q['up'] - q['sq'] * .6))
    L = math.sin(w) * 30 if w is not None else 8
    for sg in (1, -1):
        t = math.radians(L * sg)
        s.cap((0, .09 * sg, .24), (math.sin(t) * .18, .11 * sg, .06), .065, 'fur', .05)
        s.ell((math.sin(t) * .18 + .04, .11 * sg, .045), (.09, .06, .045), 'mud')
    s.ell((0, 0, .34), (.17, .18, .19), 'fur', amp=.012, freq=14)
    s.ell((.08, 0, .33), (.11, .13, .14), 'dirt')
    s.torus((0, 0, .24), .165, .035, 'leafy')
    s.cap((-.14, 0, .28), (-.34, 0, .3), .035, 'fur')
    s.cap((-.34, 0, .3), (-.4, 0, .52), .035, 'fur', .025)
    ra = 60 + a * 95 if a >= 0 else 60 + a * 20
    if w is not None:
        ra = 20 + math.sin(w) * 30
    hl, _ = arm(s, (0, .17, .43), 30 - a * 25, .5, .15, 'dirt', 'fur')
    hr, dr = arm(s, (0, -.17, .43), ra, -.25, .15, 'dirt', 'fur')
    wa = math.radians(20 - a * 60)
    u = np.array((math.sin(wa), 0, math.cos(wa)))
    s.cap(hr - u * .06, hr + u * .3, .025, 'log', .05)
    s.ell(hr + u * .34, (.085, .085, .1), 'logd', amp=.02, freq=12)
    s.push((.05, 0, .66), rot('y', a * -6))
    s.ell((0, 0, 0), (.21, .22, .2), 'fur', amp=.014, freq=14)
    s.ell((.09, 0, -.02), (.145, .17, .14), 'dirt')
    s.ell((.19, 0, -.08), (.07, .1, .06), 'dirt')
    for sg in (1, -1):
        s.ell((-.02, .23 * sg, .02), (.04, .07, .08), 'dirt')
    s.ell((-.02, 0, .17), (.2, .16, .05), 'leaf', rot('y', -10))
    s.cap((-.05, 0, .19), (-.12, .03, .33), .025, 'leafy', .012)
    s.pop()
    s.pop()
    b = np.array((q['dx'], 0, q['up'] - q['sq'] * .6))
    return s, [(k, p + b, d) for k, p, d in eyes(.27, .08, .69, (.92, .3, .1), q['blink'])]


def shroom(q):
    """เห็ดพิษ"""
    s = Scene()
    k = q['sq']
    s.push((q['dx'], 0, q['up']), rot('y', q['dx'] * 60))
    s.cyl((0, 0, .02), (0, 0, .3 - k), .17 + k * .5, 'cream', .13 + k * .4, r=.03)
    for sg in (1, -1):
        s.ell((.05, .1 * sg, .04), (.09, .07, .05), 'sand')
        s.cap((.04, .15 * sg, .24), (.12, .22 * sg, .2 + q['att'] * .1), .035, 'cream')
    z = .42 - k * 1.4
    s.group(.06)
    s.ell((0, 0, z), (.36 + k, .36 + k, .2 - k * .4), 'purple')
    s.ell((0, 0, z + .13), (.24, .24, .16), 'purple')
    s.end()
    s.ell((0, 0, z - .05), (.33 + k, .33 + k, .1), 'pink')
    for a, h, r in ((20, .1, .07), (95, .14, .06), (165, .08, .075), (240, .12, .065), (310, .11, .06), (60, .24, .05), (-20, .26, .05), (200, .26, .05)):
        c = math.radians(a)
        rr = .33 * math.sqrt(max(.02, 1 - ((h) / .32) ** 2))
        s.ell((math.cos(c) * rr, math.sin(c) * rr, z + h - .02), (r, r, r * .7), 'glowE' if q['att'] > .5 else 'gold')
    s.pop()
    b = np.array((q['dx'], 0, q['up'] - k * .5))
    return s, [(kk, p + b, d) for kk, p, d in eyes(.15, .065, .21, (.95, .25, 0), q['blink'])]


def toad(q):
    """คางคกหิน"""
    s = Scene()
    k, a = q['sq'], q['att']
    s.push((q['dx'], 0, q['up']))
    for sg in (1, -1):
        s.ell((-.12, .24 * sg, .12), (.17, .1, .12), 'toadS')
        s.ell((.02, .3 * sg, .04), (.12, .07, .04), 'toad')
        s.cap((.16, .17 * sg, .2), (.24, .2 * sg, .05), .06, 'toadS', .045)
        s.ell((.28, .21 * sg, .035), (.08, .08, .035), 'toad')
    s.group(.05)
    s.ell((-.03, 0, .27 - k * .5), (.32, .29 + k * .5, .23 - k * .6), 'toadS', amp=.012, freq=9)
    s.ell((.12, 0, .36 - k), (.22, .25, .15), 'toadS')
    s.end()
    s.ell((.13, 0, .22 - k * .4), (.23, .22 + (k if k > 0 else 0), .13 + max(0, a) * .05), 'cream')
    s.ell((-.12, 0, .44 - k), (.24, .23, .12), 'rock', amp=.03, freq=6)
    s.ell((-.2, .1, .5 - k), (.1, .1, .1), 'rock', amp=.02, freq=9)
    s.ell((-.1, -.06, .55 - k), (.1, .08, .04), 'mossr')
    for sg in (1, -1):
        s.ell((.16, .15 * sg, .5 - k), .085, 'toadS')
        s.ell((.205, .165 * sg, .505 - k), .058, 'gold')
    if a < -.5:
        s.cap((.3, 0, .32), (.75, 0, .3), .04, 'pink', .055)
    s.pop()
    b = np.array((q['dx'], 0, q['up'] - k))
    return s, [(kk, p + b, d) for kk, p, d in eyes(.255, .17, .51, (.9, .3, .1), q['blink'])]


def crab(q):
    """บอส ปูหินเฝ้าสะพาน"""
    s = Scene()
    k, a = q['sq'] * 1.6, q['att']
    w = q['walk']
    s.push((q['dx'] * 1.4, 0, q['up'] * 1.5))
    for sg in (1, -1):
        for i in range(3):
            x = -.28 + i * .22
            j = math.sin((w or 0) + i * 2) * .05 if w is not None else 0
            kn = np.array((x - .08 + j, .82 * sg, .46 - k))
            s.cap((x, .42 * sg, .36 - k), kn, .075, 'crabS', .065)
            s.cap(kn, (x - .14 + j, 1.0 * sg, .02), .065, 'crab', .02)
    s.group(.06)
    s.ell((0, 0, .44 - k), (.5, .62, .28), 'crabS')
    s.ell((-.06, 0, .54 - k), (.44, .56, .3), 'rock', amp=.06, freq=5)
    s.end()
    for p, r in (((-.25, .25, .8), .2), ((-.2, -.28, .76), .22), ((.1, 0, .8), .17), ((-.38, 0, .72), .18)):
        s.ell(np.array(p) - (0, 0, k), (r, r * .9, r), 'rock', amp=.05, freq=6)
    s.ell((-.18, .02, .92 - k), (.26, .24, .07), 'mossr', amp=.03, freq=8)
    s.ell((.2, -.3, .74 - k), (.14, .14, .05), 'mossr')
    # โคมหินบนหลัง
    s.box((-.18, .02, 1.0 - k), (.13, .13, .04), 'stonew')
    s.box((-.18, .02, 1.13 - k), (.085, .085, .09), 'glowE')
    s.hip((-.18, .02, 1.22 - k), .19, .19, .14, .02, 'stonew', thick=.03)
    # ก้าม
    for sg, big in ((1, 1.), (-1, .78)):
        lift = max(0, a) * .55
        fwd = .12 if a < 0 else 0
        e = np.array((.42, .7 * sg, .5 - k + lift * .5))
        c = np.array((.66 + fwd * 1.8, .56 * sg, .46 - k + lift))
        s.cap((.26, .5 * sg, .42 - k), e, .1, 'crabS', .1)
        s.cap(e, c, .1, 'crabS', .12)
        s.ell(c + (.08, 0, .02), np.array((.24, .15, .2)) * big, 'crabS')
        op = .1 + max(0, a) * .1
        s.cap(c + (.18, 0, .06 + op * .6), c + (.44 * big, -.05 * sg, .1 + op), .095 * big, 'crab', .025)
        s.cap(c + (.18, 0, -.08), c + (.42 * big, -.05 * sg, -.05), .075 * big, 'crab', .02)
    for sg in (1, -1):
        s.cap((.4, .15 * sg, .56 - k), (.5, .17 * sg, .74 - k), .035, 'crab')
        s.ell((.51, .17 * sg, .78 - k), .085, 'cream')
    s.cap((.46, .08, .42 - k), (.5, .02, .36 - k), .03, 'crab')
    s.cap((.46, -.08, .42 - k), (.5, -.02, .36 - k), .03, 'crab')
    s.pop()
    b = np.array((q['dx'] * 1.4, 0, q['up'] * 1.5 - k))
    return s, [(kk, p + b, d) for kk, p, d in eyes(.58, .175, .785, (.95, .2, .1), q['blink'])]


def golem(q):
    """ผู้เฝ้าซาก"""
    s = Scene()
    k, a = q['sq'] * 1.4, q['att']
    s.push((q['dx'] * 1.2, 0, q['up']))
    for sg in (1, -1):
        s.box((0, .2 * sg, .16), (.15, .13, .16), 'bigbrick', r=.04)
        s.box((.05, .2 * sg, .05), (.2, .15, .05), 'stonew', r=.03)
    s.box((0, 0, .62 - k), (.27, .4, .3), 'bigbrick', r=.06)
    s.box((.24, 0, .62 - k), (.05, .16, .16), 'stonew', r=.03)
    s.ell((.29, 0, .62 - k), (.05, .1, .1), 'glowE')
    s.ell((-.02, .25, .92 - k), (.2, .18, .07), 'mossr', amp=.03, freq=8)
    s.ell((-.05, -.3, .9 - k), (.16, .14, .06), 'mossr', amp=.03, freq=8)
    for sg in (1, -1):
        up = max(0, a) if sg == -1 else max(0, a) * .6
        dn = max(0, -a)
        sh = np.array((0, .5 * sg, .8 - k))
        el = sh + np.array((.12 + dn * .2, .1 * sg, -.24 + up * .62))
        ha = el + np.array((.16 + dn * .16, -.02 * sg, -.2 + up * .56))
        s.ell(sh, .17, 'rock', amp=.03, freq=7)
        s.cap(sh, el, .1, 'rock')
        s.box(ha, (.16, .15, .18), 'bigbrick', r=.05)
        s.box(ha + (.0, .0, .0), (.17, .16, .03), 'glowt', r=.01)
    s.push((.08, 0, 1.1 - k))
    s.box((0, 0, 0), (.2, .24, .19), 'stonew', r=.05)
    s.box((.17, 0, .1), (.05, .22, .04), 'stone', r=.02)
    s.box((.2, 0, -.03), (.035, .045, .09), 'stone', r=.02)
    s.box((.2, 0, -.14), (.02, .1, .018), 'dark', r=.004)
    for sg in (1, -1):
        s.box((.205, .11 * sg, .02), (.02, .05, .032), 'glowE', r=.006)
        s.cap((0, .24 * sg, .1), (-.04, .36 * sg, .3), .05, 'stone', .02)
    s.ell((-.02, 0, .2), (.18, .2, .05), 'mossr', amp=.02, freq=9)
    s.pop()
    s.pop()
    return s, []


def otter(q):
    """นากหิน"""
    s = Scene()
    k, a, w = q['sq'], q['att'], q['walk']
    s.push((q['dx'], 0, q['up'] - k * .5))
    for sg in (1, -1):
        L = math.sin(w) * .07 * sg if w is not None else 0
        s.cap((.03, .09 * sg, .16), (.05 + L, .1 * sg, .04), .06, 'fur', .05)
        s.cap((.1, .13 * sg, .34), (.2, .11 * sg, .26 + max(0, a) * .2), .042, 'fur')
    s.ell((0, 0, .27), (.16, .16, .21), 'fur')
    s.ell((.07, 0, .26), (.115, .12, .17), 'cream')
    s.cap((-.1, 0, .12), (-.38, 0, .1), .075, 'fur', .035)
    s.ell((-.09, 0, .32), (.1, .13, .15), 'rock', amp=.02, freq=8)
    s.ell((.04, 0, .56), (.19, .2, .165), 'fur')
    s.ell((.14, 0, .51), (.1, .125, .085), 'cream')
    s.ell((.235, 0, .54), (.025, .04, .028), 'dark')
    for sg in (1, -1):
        s.ell((-.02, .17 * sg, .68), (.035, .045, .05), 'fur')
    s.ell((.22, 0, .29), (.06, .07, .06), 'stonew')
    s.torus((.02, 0, .42), .125, .028, 'teal')
    s.pop()
    b = np.array((q['dx'], 0, q['up'] - k * .5))
    return s, [(kk, p + b, d) for kk, p, d in eyes(.205, .09, .585, (.9, .35, .1), q['blink'])]


def deer(q):
    """กวางตะเกียง"""
    s = Scene()
    k, a, w = q['sq'], q['att'], q['walk']
    s.push((q['dx'], 0, q['up']))
    for i, (x, y) in enumerate(((.15, .09), (.15, -.09), (-.17, .09), (-.17, -.09))):
        L = math.sin(w + (0, math.pi, math.pi, 0)[i]) * .1 if w is not None else 0
        s.cap((x, y, .3), (x + L, y, .05), .042, 'thatchr', .03)
        s.ell((x + L, y, .03), (.045, .036, .03), 'dark')
    s.ell((0, 0, .38 - k * .4), (.26, .15, .15), 'thatchr')
    for x, y, z in ((-.12, .12, .45), (0, .135, .42), (-.06, .1, .49), (.08, .12, .46), (-.12, -.12, .45), (.02, -.13, .44)):
        s.ell((x, y, z - k * .4), .024, 'cream')
    s.ell((-.26, 0, .44), (.06, .04, .05), 'cream')
    s.cap((.18, 0, .44), (.27, 0, .64 - k * .4), .075, 'thatchr', .065)
    s.push((.3, 0, .74 - k * .5))
    s.ell((0, 0, 0), (.145, .135, .125), 'thatchr')
    s.ell((.12, 0, -.045), (.08, .07, .06), 'cream')
    s.ell((.195, 0, -.03), (.02, .028, .02), 'dark')
    for sg in (1, -1):
        s.ell((-.06, .16 * sg, .05), (.035, .08, .04), 'thatchr', rot('x', 20 * sg))
        s.cap((-.03, .06 * sg, .1), (-.08, .16 * sg, .28), .024, 'woodl', .018)
        s.cap((-.08, .16 * sg, .28), (.0, .22 * sg, .42), .018, 'woodl', .012)
        s.cap((-.07, .14 * sg, .25), (-.17, .2 * sg, .36), .016, 'woodl', .01)
        s.ell((.0, .22 * sg, .32), .05 + .02 * max(0, a), 'lampE')
        s.cap((.0, .22 * sg, .42), (.0, .22 * sg, .36), .008, 'woodd')
    s.pop()
    s.torus((.23, 0, .55 - k * .4), .075, .025, 'red', rot('y', 25))
    s.pop()
    b = np.array((q['dx'], 0, q['up'] - k * .5))
    return s, [(kk, p + b, d) for kk, p, d in eyes(.41, .088, .76, (.8, .55, .1), q['blink'])]


def squirrel(q):
    """กระรอกเมฆ"""
    s = Scene()
    k, a, w = q['sq'], q['att'], q['walk']
    s.push((q['dx'], 0, q['up'] - k * .5))
    for sg in (1, -1):
        L = math.sin(w) * .08 * sg if w is not None else 0
        s.ell((.02 + L, .1 * sg, .06), (.1, .06, .055), 'blue')
        s.cap((.08, .11 * sg, .32), (.18, .08 * sg, .26 + max(0, a) * .2), .036, 'blue')
    s.ell((0, 0, .23), (.14, .145, .17), 'blue')
    s.ell((.07, 0, .22), (.095, .1, .13), 'white')
    s.group(.07)                                             # หางก้อนเมฆ
    for x, z, r in ((-.18, .16, .11), (-.27, .3, .14), (-.27, .48, .16), (-.18, .64, .14), (-.08, .7, .1)):
        s.ell((x, 0, z + k * .3), (r, r * 1.05, r), 'white', amp=.015, freq=10)
    s.end()
    s.push((.05, 0, .5))
    s.ell((0, 0, 0), (.18, .185, .16), 'blue')
    s.ell((.1, 0, -.04), (.1, .13, .09), 'white')
    s.ell((.195, 0, -.02), (.02, .026, .02), 'pink')
    for sg in (1, -1):
        s.cap((-.02, .11 * sg, .12), (-.05, .15 * sg, .27), .045, 'blue', .015)
    s.pop()
    s.ell((.21, 0, .3), (.05, .05, .055), 'wood')
    s.ell((.21, 0, .345), (.055, .055, .025), 'woodd')
    s.pop()
    b = np.array((q['dx'], 0, q['up'] - k * .5))
    return s, [(kk, p + b, d) for kk, p, d in eyes(.215, .085, .52, (.85, .45, .1), q['blink'])]


# ---------- ศัตรูด่านเข้ม
def sheetp(s, pts, mat, t=.012):
    """แผ่นบางนูนตามจุด (เรียงวน อยู่ระนาบเดียวกันโดยประมาณ) ใช้ทำปีก"""
    p = np.array(pts, float)
    c = p.mean(0)
    n = np.cross(p[1] - p[0], p[2] - p[0])
    n /= np.linalg.norm(n)
    pl = [(*n, t), (*-n, t)]
    for i in range(len(p)):
        e = np.cross(p[(i + 1) % len(p)] - p[i], n)
        e /= np.linalg.norm(e)
        d = float(e @ (p[i] - c))
        pl.append((*(e if d > 0 else -e), abs(d)))
    s.conv(c, pl, max(np.linalg.norm(q - c) for q in p) + t, mat, r=.006)


def heron(q):
    """นกกระสาหมอก: ขายาว คอตัวเอส หงอนคราม ปีกกางเป็นโล่ตอนง้าง แล้วพุ่งจิก"""
    s = Scene()
    k, a, w = q['sq'], q['att'], q['walk']
    ko, hurt = q['blink'] and not a, q['blink'] and a
    up, hit = max(0, a) if not hurt else .5, max(0, -a)
    B = np.array((q['dx'] + hit * .06, 0, .56 + q['up'] - k * .9 - (.32 if ko else 0)))
    for sg in (1, -1):
        L = math.sin(w) * .12 * sg if w is not None else (.05 if sg > 0 else -.03)
        ft = np.array((q['dx'] * .3 + L + (.2 if ko else 0), .085 * sg, .02))
        kn = np.array((q['dx'] * .5 + L * .5 - .07 + (.02 if ko else 0), .085 * sg, .27 - k * .6 - (.12 if ko else 0)))
        s.cap(B + (.0, .07 * sg, -.08), kn, .038, 'plume', .024)
        s.cap(kn, ft, .021, 'shank', .019)
        for t in (-32, 0, 32):
            c = math.radians(t)
            s.cap(ft, ft + (math.cos(c) * .12, math.sin(c) * .12, 0), .017, 'shank', .01)
        s.cap(ft, ft + (-.07, 0, 0), .016, 'shank', .01)
    lean = -10 + up * -12 + hit * 22 + (12 if ko else 0)
    s.push(B, rot('y', lean))
    s.group(.05)
    s.ell((0, 0, 0), (.24, .165, .165), 'plume')
    s.ell((.12, 0, .04), (.14, .13, .14), 'plume')
    s.cap((-.15, 0, -.01), (-.4, 0, -.06), .1, 'plume', .035)
    s.end()
    s.ell((.13, 0, -.03), (.14, .11, .13), 'plumeL')
    for i in range(3):
        s.cap((-.26, (i - 1) * .05, -.03), (-.47, (i - 1) * .06, -.09), .035, 'plumeD', .014)
    # ปีก: พับแนบตัว หรือกางขึ้นเป็นพัดขนชี้ฟ้าบังตัว
    op = min(1., up * 1.15) if not ko else .25
    if hit:
        op = .3
    for sg in (1, -1):
        if op < .12:
            s.ell((-.04, .15 * sg, .03), (.23, .05, .125), 'plume', rot('y', 8))
            for i in range(3):
                s.cap((-.06, .175 * sg, .04 - i * .045), (-.33 + i * .035, .15 * sg, -.02 - i * .03), .032, 'plumeD' if i else 'plume', .014)
            continue
        sh = np.array((.05, .13 * sg, .1))
        an = math.radians(14 + op * 48)
        el = sh + np.array((.04 * op, math.cos(an) * .26 * sg, math.sin(an) * .26))
        s.cap(sh, el, .062, 'plume', .046)
        for row, n, L0, wd in ((0, 9, .43, .056), (1, 6, .25, .06)):          # ขนปีกยาวซ้อนด้วยขนคลุมสั้น
            for i in range(n):
                u = i / (n - 1)
                t = math.radians(-22 + 118 * op - u * 100 * (.55 + .45 * op))
                L = L0 * (.8 + .3 * math.sin(.5 + u * 2.4)) * (.75 + .25 * op)
                o = el * (1 - u) + sh * u
                d = np.array((-.12 + .1 * op, math.cos(t) * sg, math.sin(t)))
                d /= np.linalg.norm(d)
                s.ell(o + d * L * .5 + (row * .022 + (i % 2) * .008, 0, 0), (.016, wd, L * .56), ('plumeD' if i % 2 else 'plumeN') if not row else 'plume' if i % 2 else 'plumeM', frame_z(d))
    # คอ: ขดตัวเอสตอนยืน ยืดตรงตอนจิก
    c0 = np.array((.2, 0, .1))
    if ko:
        pts = [c0, (.3, .03, .2), (.4, .08, .2), (.47, .14, .12)]
    else:
        pts = [np.array(z0) * (1 - hit) + np.array(z1) * hit for z0, z1 in zip([(.2, 0, .1), (.3 - up * .06, 0, .2), (.22 - up * .14, 0, .36), (.3 - up * .16, 0, .5 + up * .03)], [(.2, 0, .1), (.33, 0, .15), (.46, 0, .17), (.6, 0, .16)])]
    s.group(.03)
    for i in range(3):
        s.cap(pts[i], pts[i + 1], (.082, .06, .052)[i], 'plumeL' if i else 'plume', (.06, .052, .054)[i])
    s.end()
    for i in range(3):                                         # ขนอกยาว
        s.cap(np.array(pts[1]) + (.02, (i - 1) * .03, -.02), np.array(pts[0]) + (.06, (i - 1) * .05, -.14), .024, 'plumeL', .008)
    hd = np.array(pts[3])
    s.push(hd, rot('y', -lean * .85 + hit * 10 + up * -6 + (30 if ko else 0)))
    s.ell((.03, 0, .03), (.1, .082, .08), 'plumeL')
    s.ell((.0, 0, .075), (.1, .066, .042), 'plumeD')
    for i in range(2):
        s.cap((-.05, .02 * (i * 2 - 1), .08), (-.24 - i * .05, .04 * (i * 2 - 1), .06 + i * .05 + up * .1), .022, 'plumeD', .007)
    s.cap((.1, 0, .03), (.38, 0, -.005), .038, 'beak', .008)
    s.cap((.1, 0, .0), (.34, 0, -.02 - up * .06), .026, 'beak', .008)
    M, T, _ = s.M[-1]
    s.pop()
    s.pop()
    st = [('blink' if q['blink'] else 'eye', T + M @ p, M @ d) for _, p, d in eyes(.085, .062, .045, (.62, .78, .1), 0)]
    if ko:
        st += [('star', T + (math.cos(i * 2.1) * .15, math.sin(i * 2.1) * .17, .2), np.array((0, 0, 1.))) for i in range(3)]
    return s, st


def pango(q):
    """ลิ่นเกล็ดหิน: ยืนสองขาหลังโก่ง เกล็ดซ้อนทั้งตัว ตอนง้างขดเป็นลูกกลม แล้วกลิ้งชน"""
    s = Scene()
    k, a, w = q['sq'], q['att'], q['walk']
    ko, hurt = q['blink'] and not a, q['blink'] and a
    if abs(a) >= .75 and not hurt:                             # ขดเป็นลูก
        z = .3 + (q['up'] if a < 0 else 0)
        s.push((q['dx'] * (1 if a > 0 else 1.5), 0, z), rot('y', 40 if a > .9 else 0 if a > 0 else 150))
        s.ell((0, 0, 0), (.31, .285, .31), 'scaleB', rot('y', 25))
        s.ell((.05, 0, .06), (.29, .22, .28), 'scaleB', rot('y', 105))
        for i in range(9):                                     # หางรัดรอบลูก
            f, g = math.radians(-120 + i * 27), math.radians(-120 + i * 27 + 29)
            r0, r1 = .125 - i * .011, .125 - (i + 1) * .011
            s.cap((math.cos(f) * .27, 0, math.sin(f) * .27), (math.cos(g) * .27, 0, math.sin(g) * .27), r0, 'scaleT', r1)
        s.ell((.2, 0, -.2), (.09, .1, .08), 'cream')
        s.pop()
        return s, []
    b = np.array((q['dx'], 0, q['up'] - k * .7 - (.1 if ko else 0)))
    s.push(b)
    for sg in (1, -1):
        L = math.sin(w) * .1 * sg if w is not None else 0
        s.ell((-.03 + L * .4, .13 * sg, .17), (.13, .085, .14), 'scaleB')
        s.ell((.07 + L, .15 * sg, .045 - b[2]), (.115, .07, .05), 'dirt')
        for i in range(3):
            s.cap((.15 + L, (.15 + (i - 1) * .04) * sg, .04 - b[2]), (.205 + L, (.15 + (i - 1) * .046) * sg, .02 - b[2]), .018, 'claw', .007)
    sw = k * 1.5 if w is None else math.sin(w) * .06
    T0 = [(-.12, 0, .2), (-.3, sw * .3, .13), (-.48, sw, .09), (-.64, sw * 1.8, .1), (-.78, sw * 2.4, .16)]
    for i in range(4):
        s.cap(T0[i + 1], T0[i], (.125, .095, .066, .03)[i], 'scaleT', (.17, .125, .095, .066)[i])
    lean = (8 if a >= 0 else 24) + (-20 if hurt else 0) + (18 if ko else 0)
    s.push((0, 0, .2), rot('y', lean))
    s.group(.05)
    s.ell((-.04, 0, .1), (.24, .22, .26), 'scaleB', rot('y', -62))
    s.ell((.02, 0, .27), (.19, .19, .17), 'scaleB', rot('y', -50))
    s.end()
    s.ell((.12, 0, .1), (.13, .15, .21), 'cream')
    for i in range(3):                                         # สันหลังเป็นก้อนหินคม
        s.push((-.2 + i * .035, 0, .16 + i * .13), rot('y', -62 + i * 22))
        s.cap((0, 0, 0), (0, 0, .13), .06, 'rock', .012, amp=.01, freq=9)
        s.pop()
    rl = 40 + a * 70 if a > 0 else 46 + a * -20
    for sg in (1, -1):
        h, d = arm(s, (.07, .17 * sg, .3), rl if not ko else 15, .3 * sg, .15, 'dirt', 'scaleP', .05)
        for i in range(3):
            o = np.array((0, (i - 1) * .034, 0))
            s.cap(h + o, h + o + np.array((.11, 0, -.035)), .02, 'claw', .006)
    s.push((.1, 0, .43), rot('y', -lean * .7 + (24 if ko else 0)))
    s.group(.03)
    s.ell((0, 0, 0), (.15, .13, .12), 'scaleB')
    s.cap((.06, 0, -.01), (.33, 0, -.09), .09, 'dirt', .035)
    s.end()
    s.ell((.345, 0, -.09), (.024, .03, .024), 'dark')
    s.ell((-.02, 0, .075), (.13, .11, .06), 'scaleP')
    s.cap((.06, 0, .11), (.0, 0, .2), .042, 'rock', .01)
    for sg in (1, -1):
        s.ell((-.01, .13 * sg, -.01), (.04, .03, .045), 'dirt')
    M, T, _ = s.M[-1]
    for _ in range(3):
        s.pop()
    st = [('blink' if q['blink'] else 'eye', T + M @ p, M @ d) for _, p, d in eyes(.135, .088, .0, (.66, .72, .2), 0)]
    if ko:
        st += [('star', T + (math.cos(i * 2.1) * .17, math.sin(i * 2.1) * .2, .27), np.array((0, 0, 1.))) for i in range(3)]
    return s, st


def bat(q):
    """ค้างคาวถ้ำ: ลอยกระพือปีก หูใหญ่ เขี้ยวขาว ตอนกัดหุบปีกพุ่งลงมา"""
    s = Scene()
    a, w = q['att'], q['walk']
    ko, hurt = q['blink'] and not a, q['blink'] and a
    ph = {0: .5, .014: -.1, .035: -.75}.get(round(q['sq'], 3), 0) if not a and not ko else 0
    fl = ph if w is None else math.sin(w)                      # 1 ปีกยก  -1 ปีกกดลง
    if a > 0:
        fl = .4 + a * .7
    if a < 0:
        fl = .1 + a * .9
    if hurt:
        fl = .9
    z = .1 if ko else .6 - fl * .035 + max(0, a) * .1 + min(0, a) * .14
    s.push((q['dx'] * 1.3, 0, z), rot('y', 14 - max(0, a) * 26 + max(0, -a) * 26 + (-20 if hurt else 0)))
    s.group(.05)
    s.ell((0, 0, -.02), (.13, .14, .17), 'batF')
    s.ell((.03, 0, .07), (.13, .15, .12), 'batF')
    s.end()
    s.ell((.08, 0, -.02), (.085, .1, .12), 'cream')
    for i in range(5):                                         # แผงคอขนฟู
        c = math.radians(-70 + i * 35)
        s.cap((.06, math.sin(c) * .1, .12), (.12 + math.cos(c) * .02, math.sin(c) * .17, .04), .05, 'batF', .014)
    for sg in (1, -1):
        s.cap((-.0, .06 * sg, -.16), (.05, .07 * sg, -.24), .028, 'batB', .02)
        for i in (-1, 1):
            s.cap((.05, .07 * sg, -.24), (.09, (.07 + i * .022) * sg, -.275), .012, 'claw', .005)
        # ปีก: แขน ข้อ นิ้วสาม และพังผืดหยักระหว่างนิ้ว
        t = math.radians(fl * 46 + 6 if not ko else -6)
        def P(r, h, x=0.):                                     # r ออกข้าง h ขึ้นบน ในระนาบปีกที่กระดก
            return np.array((x - .03, (math.cos(t) * r - math.sin(t) * h) * sg, math.sin(t) * r + math.cos(t) * h + .05))
        sh, el, wr = P(.1, 0), P(.27, .1), P(.47, .15, .02)
        tips = [P(.8, .03, -.05), P(.68, -.2, -.05), P(.45, -.3, -.04), P(.2, -.24, -.02)]
        for i in range(3):
            A, D = tips[i], tips[i + 1]
            mid = (A + D) / 2 * .8 + wr * .2
            sheetp(s, (wr, A, mid), 'batW')
            sheetp(s, (wr, mid, D), 'batW')
        sheetp(s, (sh, el, wr, tips[2] * .55 + wr * .45, tips[3]), 'batW')
        s.cap(sh, el, .042, 'batF', .03)
        s.cap(el, wr, .03, 'batB', .024)
        for A in tips[:3]:
            s.cap(wr, A, .02, 'batB', .009)
        s.cap(wr, wr + (.05, 0, .06), .02, 'claw', .007)
    s.push((.06, 0, .25), rot('y', -8 + max(0, a) * 22 - max(0, -a) * 14))
    s.ell((0, 0, 0), (.165, .175, .15), 'batF')
    s.ell((.1, 0, -.045), (.085, .1, .07), 'batF')
    s.ell((.175, 0, -.015), (.03, .042, .03), 'webbing')
    for sg in (1, -1):
        s.cap((-.02, .1 * sg, .1), (-.03, .2 * sg, .33), .075, 'batF', .018)
        s.cap((.025, .115 * sg, .12), (.008, .195 * sg, .28), .045, 'batW', .012)
    op = .03 if a or hurt else 0
    s.ell((.14, 0, -.085 - op), (.045, .06, .012 + op), 'dark')
    for sg in (1, -1):
        s.cap((.165, .034 * sg, -.075), (.172, .034 * sg, -.135), .016, 'white', .004)
    M, T, _ = s.M[-1]
    s.pop()
    s.pop()
    st = [('blink' if q['blink'] else 'eye', T + M @ p, M @ d) for _, p, d in eyes(.145, .078, .03, (.9, .4, .1), 0)]
    if ko:
        st += [('star', T + (math.cos(i * 2.1) * .2, math.sin(i * 2.1) * .22, .42), np.array((0, 0, 1.))) for i in range(3)]
    return s, st


# ---------- โจรขโมยผัก
def civet(q):
    """โจรอีเห็น: ขนเทา หน้ากากดำ หางปล้อง ผ้าคราม ย่ามของขโมยบนหลัง ไม้ไผ่ตะขอ
    คีย์เสริม: tuck ไม่ถือไม้  look หันหัว  run วิ่งหนี  pack มัดปากย่าม  bare มือเปล่ายังไม่ได้ของ"""
    s = Scene()
    a, w, k = q['att'], q['walk'], q['sq']
    run, pack, bare = q.get('run'), q.get('pack'), q.get('bare')
    ko, hurt = q['blink'] and not a, q['blink'] and a
    tuck = q.get('tuck', w is not None or pack or ko)
    lean = 26 if run else 17 if w is not None else 6 if pack else -14 if ko else -12 if hurt else 7 - a * (17 if a > 0 else 9)
    z0 = q['up'] * (1.5 if run else .8) - (.13 if ko else .05 + k if pack else k * .7 + (.02 if w is not None else 0))
    H = np.array((q['dx'], 0, .21 + z0))
    # ขา ย่องปลายเท้า ยกเข่าสูง
    for sg in (1, -1):
        y = .085 * sg
        if w is not None:
            p, r = w + (0 if sg > 0 else math.pi), .2 if run else .13
            foot, tip = np.array((-math.cos(p) * r, y, .04 + max(0, math.sin(p)) * (.13 if run else .1))), 28 if math.sin(p) > .1 or run else 12
        elif ko:
            foot, tip = np.array((.27, .13 * sg, .07)), -60
        elif pack:
            foot, tip = np.array((.06, .15 * sg, .04)), 0
        else:
            foot, tip = np.array((q['dx'] * .4 + .05 * sg, .1 * sg, .04)), 0
        hip = H + (-.02, .07 * sg, 0)
        knee = (hip + foot) / 2 + (.05, .025 * sg, .03)
        s.cap(hip, knee, .078, 'civF', .056)
        s.cap(knee, foot + (0, 0, .01), .052, 'civF', .042)
        s.ell(foot + (.03, 0, 0), (.085, .056, .042), 'maskF', rot('y', tip))
    # หางฟูเป็นปล้อง
    sway = math.sin(w + .6) * .07 if w is not None else (k - .02) * 1.6
    s.push(H)
    pts = [(-.08, 0, -.01), (-.2, 0, -.07), (-.32, 0, -.06), (-.42, 0, .03), (-.47, 0, .15), (-.47, 0, .27), (-.43, 0, .37)]
    if run:
        pts = [(-.08, 0, .02), (-.19, 0, .02), (-.3, 0, .05), (-.4, 0, .12), (-.49, 0, .21), (-.58, 0, .28), (-.68, 0, .3)]
    if ko:
        pts = [(-.08, -.02, .0), (-.18, -.1, .0), (-.28, -.18, .0), (-.37, -.25, .03), (-.43, -.31, .11), (-.45, -.35, .22), (-.41, -.36, .32)]
    if pack:
        pts = [(-.06, .04, -.02), (-.12, .15, -.05), (-.16, .27, -.02), (-.18, .37, .07), (-.18, .41, .19), (-.18, .4, .31), (-.18, .34, .41)]
    s.group(.025)
    for i in range(6):
        g, h = np.array(pts[i], float), np.array(pts[i + 1], float)
        g[1] += sway * i / 3
        h[1] += sway * (i + 1) / 3
        r0, r1 = ((.055, .075), (.075, .085), (.085, .09), (.09, .088), (.088, .08), (.08, .04))[i]
        s.cap(g, h, r0, 'maskF' if i % 2 else 'civF', r1)
    s.end()
    s.pop()
    # ตัว
    s.push(H, rot('y', lean))
    s.group(.05)
    s.ell((0, 0, .02), (.13, .14, .12), 'civF')
    s.ell((.01, 0, .15), (.115, .125, .15), 'civF')
    s.end()
    s.ell((.05, 0, .06), (.1, .1, .14), 'cream')
    s.torus((.01, 0, .27), .1, .046, 'indigo')
    s.cap((.1, 0, .25), (.145, 0, .1), .085, 'indigo', .012)
    # ย่าม  ถ้ามือเปล่าเห็นปมผ้าคราม
    j = math.sin(w * 2) * (.05 if run else .02) if w is not None else k * .5
    if bare:
        s.ell((-.12, 0, .26), (.045, .05, .045), 'indigo')
        for sg in (1, -1):
            s.cap((-.14, .02 * sg, .25), (-.25 - .1 * bool(run), .08 * sg, .13 + .1 * bool(run) + j), .03, 'indigo', .045)
    elif not pack and not ko:
        s.push((-.13, -.06, .1 + j), rot('y', -16 - j * 160))
        bag(s, 1.05)
        s.pop()
    # แขน
    def paw(sg, pitch, side, L=.14):
        return arm(s, (0, .115 * sg, .22), pitch, side * sg, L, 'maskF', 'civF', .045)[0]

    def reach(sg, e):
        s.cap((0, .115 * sg, .22), e, .045, 'civF', .04)
        s.ell(e, .055, 'maskF')
    if w is not None:                                          # วิ่งแกว่งแขน / ย่องยกสองมือห้อย
        for sg in (1, -1):
            paw(sg, 60 + math.sin(w) * 60 * sg, .3, .15) if run else paw(sg, 74 + math.sin(w) * 16 * sg, .15, .13)
    elif ko:
        paw(1, 20, .8), paw(-1, 20, .8)
    elif not pack:
        paw(-1, 50 - a * 30, .35)
        if tuck:
            paw(1, 58, .3, .15)
    if not tuck:                                               # มือไกลกล้องยื่นพ้นหน้า: ง้างข้ามหัว แล้วเกี่ยวลงหน้า
        A = (-1, -.8, -.3, 0, .3, .8, 1)
        hl = np.array([np.interp(a, A, t) for t in ((.26, .28, .2, .17, .26, .27, .22), (.16, .17, .21, .21, .29, .34, .37), (.1, .15, .08, .05, .17, .35, .45))])
        u = math.radians(46 if hurt else np.interp(a, A, (76, 60, 46, 36, 6, -14, -36)))
        reach(1, hl)
        d, e = np.array((math.sin(u), 0, math.cos(u))), np.array((math.cos(u), 0, -math.sin(u)))
        s.cap(hl - d * .17, hl + d * .33, .026, 'cane')
        for i in range(5):
            f, g = math.radians(i * 40), math.radians(i * 40 + 40)
            s.cap(hl + d * (.33 + .085 * math.sin(f)) + e * .085 * (1 - math.cos(f)), hl + d * (.33 + .085 * math.sin(g)) + e * .085 * (1 - math.cos(g)), .026, 'woodl', .024)
    if pack and bare:                                          # ไม่ได้ของ: ยกมือป้องปาก เตรียมเผ่น
        reach(1, np.array((.2, .07, .2 + k)))
        reach(-1, np.array((.2, -.07, .2 + k)))
    elif pack:                                                 # กอดย่ามเอียงข้างแก้ม สองมือดึงเชือกรัดปาก
        t = math.radians(20)
        b, n, z = np.array((.2, -.235, .035)), np.array((0, math.cos(t), math.sin(t))), np.array((0, -math.sin(t), math.cos(t)))
        s.push(b, rot('x', 20))
        bag(s, .92)
        s.pop()
        for sg in (1, -1):
            e = b + z * .31 + n * (.13 + k * 1.5) * sg + (.06, 0, .02)
            s.cap(b + z * .31 + (.05, 0, 0), e, .016, 'indigo')
            s.cap(e, e + n * .09 * sg - (0, 0, .05), .02, 'indigo', .03)
            reach(sg, e)
    if ko and not bare:                                        # ย่ามล้ม ผักกลิ้ง
        s.pop()
        s.push((.28, .42, .15), rot('z', -30) @ rot('y', 100))
        bag(s, .95, leaf=False)
        s.pop()
        loot(s, ((.62, .12, 'eggplant', 100), (.66, .4, 'carrot', -40), (.5, -.06, 'pumpkin', 0)))
        s.push(H, rot('y', lean))
    # หัว
    look, tilt = q.get('look', 0), 16 if ko else a * 8 if w is None else 0
    s.push((.07, 0, .43), rot('y', -lean * .8) @ rot('z', look) @ rot('x', tilt))
    s.group(.04)
    s.ell((0, 0, .01), (.19, .2, .165), 'civF')
    s.ell((.04, 0, -.055), (.15, .2, .1), 'civF')
    s.end()
    s.ell((.1, 0, .085), (.095, .14, .05), 'cream')
    s.ell((.07, 0, .01), (.14, .202, .084), 'maskF')
    s.group(.03)
    s.ell((.14, 0, -.08), (.1, .12, .055), 'cream')
    s.ell((.2, 0, -.06), (.095, .066, .05), 'cream')
    s.end()
    s.ell((.29, 0, -.035), (.03, .038, .028), 'dark')
    for sg in (1, -1):
        s.ell((-.02, .15 * sg, .145), (.045, .072, .072), 'maskF')
        s.ell((.012, .15 * sg, .15), (.028, .042, .042), 'skinl')
    M, T, _ = s.M[-1]
    s.pop()
    s.pop()
    kd = ('dizzy', 'dizzy') if ko else ('wince>', 'wince<') if hurt else ('sly', 'sly')
    st = [(kd[i], T + M @ np.array(p), M @ np.array(d)) for i, (_, p, d) in enumerate(eyes(*((.175, .15) if run else (.215, .092)), .024 if q['blink'] else .012, (.55, .83, .05) if run else (.72, .68, .05) if q['blink'] else (.92, .32, .05), 0))]
    if not q['blink']:
        st.append(('mouth', T + M @ np.array((.262, 0, -.09)), M @ np.array((1., 0, 0))))
    for i in range(3 if ko else 0):                            # ดาวหมุนเหนือหัว
        st.append(('star', T + (math.cos(i * 2.1 + .4) * .2, math.sin(i * 2.1 + .4) * .24, .33), np.array((0, 0, 1.))))
    if pack:
        st.append(('sweat', T + (0, -.3, .19), np.array((0, 0, 1.))))
    return s, st


def civetpose(anim, f, away=False, d=0, bare=False):
    """ท่าอีเห็น = bodypose + ท่าเฉพาะตัว  pack มัดย่ามเหลียวซ้ายขวา  run วิ่งหนี  away = อยู่ในหมู่บ้าน ไม่ถือไม้
    d = ทิศในหมู่บ้าน: ชำเลืองเข้าหาผู้ดูเสมอ ตาข้างไกลจึงไม่หลุดขอบหน้า  bare = ยังไม่ได้ของ"""
    if anim == 'pack':
        return dict(bodypose('idle', 0), pack=1, look=(4, 0, 28, -16)[f % 4], sq=(0, .03, 0, .01)[f % 4], bare=bare)
    if anim == 'run':
        return dict(bodypose('walk', f), run=1, bare=bare)
    q = bodypose(anim, f)
    sg = 1 if d in (0, 3) else -1
    if anim == 'idle':
        q['look'] = (0, 22, 22, 0)[f % 4] * sg if away else (0, -8, -8, 0)[f % 4]
    if anim == 'walk':
        q['look'] = (9 + 9 * math.sin(f / 6 * 6.283 + .5)) * sg
    if away:
        q['tuck'] = 1
    q['bare'] = bare
    return q


# ---------- เป็ดในเล้า
def duck(anim, f):
    """เป็ดเทศตัวขาวนวล ผ้าผูกคอ  เดินโยกตัวซ้ายขวา  คืน (Scene, stamps) หันหน้าไป +x"""
    s = Scene()
    w = f / 4 * 2 * math.pi
    walk = anim == 'walk'
    if walk:
        up, roll, wing, tail = abs(math.sin(w)) * .022, math.sin(w) * 7, 0, math.cos(w) * 8
        hx, hz, tilt = (.0, .025, .0, .025)[f], (0, .008, 0, .008)[f], (0, 4, 0, 4)[f]
    else:
        up, roll, wing = 0, 0, (0, .4, 1, .4)[f]
        hx, hz, tilt, tail = (0, .008, .028, .01)[f], (0, -.014, -.036, -.014)[f], (0, 2, 9, 2)[f], (0, 14, -10, 8)[f]
    for sg in (1, -1):
        L = math.sin(w + (0 if sg > 0 else math.pi)) if walk else 0
        fx, fz = .0 + L * .075, max(0, math.cos(w + (0 if sg > 0 else math.pi))) * .045 if walk else 0
        s.cap((.0, .055 * sg, .12), (fx, .06 * sg, .03 + fz), .021, 'bill')
        s.cap((fx - .015, .06 * sg, .016 + fz), (fx + .06, .068 * sg, .016 + fz), .024, 'bill', .034)
    s.push((0, 0, up + .02), rot('x', roll))
    s.group(.07)
    s.ell((-.02, 0, .175), (.185, .125, .118), 'duckW')
    s.ell((.08, 0, .185), (.115, .11, .115), 'duckW')
    s.push((-.15, 0, .21), rot('y', 30) @ rot('z', tail))
    s.cap((0, 0, 0), (-.13, 0, .02), .066, 'duckW', .018)
    s.pop()
    s.cap((.1, 0, .22), (.13 + hx, 0, .36 + hz), .07, 'duckW', .056)
    s.end()
    for sg in (1, -1):                                         # ปีกพับ ปลายปีกงอน
        s.push((-.035, .118 * sg, .2 + wing * .01), rot('y', 14) @ rot('x', -7 * sg * wing))
        s.ell((0, 0, 0), (.115, .036, .068), 'duckwing')
        for i in range(3):
            s.cap((-.05, 0, .025 - i * .03), (-.17 + i * .025, -.012 * sg, .045 - i * .035), .026, 'duckwing', .012)
        s.pop()
    s.torus((.118 + hx * .5, 0, .285 + hz * .4), .06, .032, 'teal', rot('y', 8))
    s.push((.145 + hx, 0, .4 + hz), rot('y', tilt))
    s.ell((0, 0, 0), (.098, .09, .088), 'duckW')
    s.ell((.115, 0, -.022), (.075, .055, .026), 'bill')
    s.pop()
    s.pop()
    b = rot('x', roll)
    e = [(('blink' if anim == 'idle' and f == 3 else 'eye'), b @ np.array((.145 + hx + .05, .08 * sg, .425 + hz)) + (0, 0, up + .02), b @ np.array((.35, .94 * sg, .1))) for sg in (1, -1)]
    return s, e


def duck_frame(anim, f, mirror=False, W=64, H=64, ax=32, ay=48, scale=S * .86):
    """วาดเป็ดหันข้างเฉียงเข้ากล้อง (mirror = หันซ้าย คำนวณแสงใหม่ ไม่ใช่กลับภาพ) ตาเป็นจุดพิกเซล"""
    sc, st = duck(anim, f)
    M = (np.array([[0, 1, 0], [1, 0, 0], [0, 0, 1.]]) if mirror else np.eye(3)) @ rot('z', -20)
    for r in sc.rows:
        r[14:23] = (M @ np.array(r[14:23]).reshape(3, 3).T).T.flatten()
        r[23:26] = M @ np.array(r[23:26])
    img, sh = render(sc, W, H, ax, ay, scale, dith=0, edge=.035)
    rt, u, v = camera(30.)
    for kind, pos, d in st:
        w, d = M @ pos, M @ d
        if d @ v < .15:
            continue
        x, y = int(round(ax + (w @ rt) * scale - 1)), int(round(ay - (w @ u) * scale - 1))
        if kind == 'eye':
            img[y:y + 2, x:x + 2, :3] = (34, 20, 34)
        else:
            img[y + 1, x - 1:x + 2, :3] = (92, 66, 72)
    return img, sh
