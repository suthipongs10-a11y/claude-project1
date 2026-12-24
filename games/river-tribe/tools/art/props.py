"""โมเดลอาคาร ธรรมชาติ ของตกแต่ง  หน่วย: 1 = 1 ไทล์  จุดกำเนิดกลางฐาน"""
import math
import numpy as np
from sdf import Scene, rot

rng = np.random.RandomState


def lamp(s, x, y, z, r=.055):
    s.cyl((x, y, z + r), (x, y, z + r * 1.6), r * .6, 'woodd')
    s.ell((x, y, z), (r, r, r * 1.15), 'lampE')
    s.cyl((x, y, z - r * 1.5), (x, y, z - r), r * .6, 'woodd')


def finial(s, x, y, z, d=1, axis='x', k=1.):
    """กาแลไม้ไขว้หน้าจั่ว"""
    for q in (-1, 1):
        v = (0, q * .16 * k, .2 * k) if axis == 'x' else (q * .16 * k, 0, .2 * k)
        a = np.array((x, y, z)) - np.array(v) * .3
        s.cap(a, np.array((x, y, z)) + np.array(v), .032 * k, 'woodl', .018 * k)


def pot(s, x, y, z=0, r=.09, m='dirt'):
    s.ell((x, y, z + r), (r, r, r), m)
    s.cyl((x, y, z + r * 1.6), (x, y, z + r * 2.1), r * .62, m)


def house(lv=1):
    s = Scene()
    for x in (-.58, 0, .58):
        for y in (-.5, .5):
            s.cyl((x, y, 0), (x, y, .4), .05, 'log')
    s.box((0, .06, .36), (.76, .74, .045), 'deck')
    s.box((0, -.08, .72), (.62, .48, .34), 'plankv')
    s.box((0, .39, .62), (.13, .015, .22), 'woodd')          # ประตู
    s.box((0, .4, .86), (.17, .03, .025), 'woodl')
    for x in (-.36, .36):
        s.box((x, .39, .7), (.1, .02, .09), 'lampE')
        s.box((x, .405, .7), (.012, .02, .09), 'woodd', r=.004)
        s.box((x, .4, .59), (.13, .03, .02), 'woodl')
    s.box((.61, -.08, .7), (.02, .13, .09), 'lampE')
    s.box((.62, -.08, .7), (.02, .012, .09), 'woodd', r=.004)
    s.gable((0, -.04, 1.08), .86, .76, .6, 'thatchT' if lv == 1 else 'tileR', thick=.07, amp=.018 if lv == 1 else 0, freq=9)
    s.cap((-.84, -.04, 1.67), (.84, -.04, 1.67), .05, 'woodl' if lv > 1 else 'thatch')
    finial(s, .8, -.04, 1.62)
    finial(s, -.8, -.04, 1.62)
    for i in range(3):                                        # บันได
        s.box((0, .84 + i * .07, .3 - i * .1), (.16, .05, .02), 'woodl')
    s.cap((-.17, .8, .36), (-.17, 1.03, .04), .022, 'log')
    s.cap((.17, .8, .36), (.17, 1.03, .04), .022, 'log')
    for x in (-.72, -.3, .3, .72):                            # ราวระเบียง
        s.cyl((x, .74, .38), (x, .74, .58), .022, 'log')
    s.cap((-.72, .74, .57), (-.3, .74, .57), .02, 'woodl')
    s.cap((.3, .74, .57), (.72, .74, .57), .02, 'woodl')
    pot(s, .78, .3, 0, .1)
    pot(s, .86, .08, 0, .075, 'crab')
    lamp(s, .52, .72, .94)
    s.cap((.52, .55, 1.07), (.52, .72, 1.05), .012, 'woodd')
    return s


def center(lv=1):
    """ศูนย์เผ่า: หอประชุมหลังคาซ้อน 2 ชั้น (ฐาน 3x3)"""
    s = Scene()
    s.box((0, 0, .08), (1.32, 1.32, .08), 'brickw', r=.03)
    s.box((0, 0, .2), (1.12, 1.12, .06), 'bigbrick', r=.02)
    for i in range(2):
        s.box((0, 1.24 + i * .14, .16 - i * .08), (.34, .1, .05), 'stonew')
    for x in (-.9, -.32, .32, .9):
        for y in (-.9, .9):
            s.cyl((x, y, .24), (x, y, 1.22), .065, 'log')
            s.cyl((x, y, .5), (x, y, .56), .08, 'red')
    for y in (-.32, .32):
        s.cyl((.9, y, .24), (.9, y, 1.22), .065, 'log')
    s.box((0, -.12, .7), (.74, .7, .46), 'plankv')
    s.box((0, .59, .56), (.2, .02, .3), 'woodd')
    s.box((0, .6, .9), (.25, .035, .03), 'gold')
    for x in (-.48, .48):
        s.box((x, .59, .68), (.13, .02, .13), 'lampE')
        s.box((x, .61, .68), (.012, .012, .13), 'woodd', r=.004)
        s.box((x, .61, .68), (.13, .012, .012), 'woodd', r=.004)
    for y in (-.35, .15):
        s.box((.75, y, .68), (.02, .13, .13), 'lampE')
        s.box((.77, y, .68), (.012, .012, .13), 'woodd', r=.004)
    T = 'thatchT' if lv == 1 else 'tileT'
    s.hip((0, 0, 1.24), 1.28, 1.28, .62, .28, T, thick=.08, amp=.02 if lv == 1 else 0, freq=8)
    for sx in (-1, 1):
        for sy in (-1, 1):
            s.cap((sx * 1.24, sy * 1.24, 1.22), (sx * .3, sy * .2, 1.84), .045, 'woodl' if lv == 1 else 'gold')
            s.cap((sx * 1.22, sy * 1.22, 1.24), (sx * 1.36, sy * 1.36, 1.4), .05, 'woodl' if lv == 1 else 'gold', .02)
    s.box((0, 0, 1.84), (.46, .4, .2), 'planks')
    for x in (-.2, .2):
        s.box((x, .41, 1.86), (.08, .015, .08), 'lampE')
    s.box((.47, 0, 1.86), (.015, .1, .08), 'lampE')
    s.gable((0, 0, 2.04), .72, .62, .56, T, thick=.07, amp=.018 if lv == 1 else 0, freq=9)
    s.cap((-.74, 0, 2.6), (.74, 0, 2.6), .05, 'woodl' if lv == 1 else 'gold')
    finial(s, .7, 0, 2.54, k=1.25)
    finial(s, -.7, 0, 2.54, k=1.25)
    for sx in (-1, 1):                                         # ธงหน้าหอ
        s.cyl((sx * 1.42, 1.34, 0), (sx * 1.42, 1.34, 1.5), .03, 'logl')
        s.box((sx * 1.42, 1.35, 1.18), (.13, .015, .24), 'teal' if lv == 1 else 'red', r=.005)
        s.box((sx * 1.42, 1.365, 1.2), (.06, .012, .07), 'gold', rot('y', 45), r=.004)
        s.ell((sx * 1.42, 1.34, 1.53), .05, 'gold')
        lamp(s, sx * .6, 1.12, 1.04)
        s.cap((sx * .6, .9, 1.18), (sx * .6, 1.12, 1.15), .014, 'woodd')
    if lv > 1:
        s.cyl((0, 0, 2.6), (0, 0, 2.86), .05, 'gold', .02)
        s.ell((0, 0, 2.94), .1, 'glowE')
        for sx in (-1, 1):
            s.ell((sx * .5, 1.3, .3), (.12, .12, .16), 'rock')
            s.ell((sx * .5, 1.32, .48), .1, 'gold')
    return s


def dock(lv=1):
    s = Scene()
    for x in (-.85, -.1, .75):
        for y in (-.85, 0, .85):
            s.cyl((x, y, -.3), (x, y, .3 if (y < .8 and x > -.8) else .42), .05, 'log')
    s.box((0, 0, .2), (.93, .93, .04), 'decky')
    # เพิงหลังคาเล็ก
    for x in (-.75, .02):
        for y in (-.78, -.1):
            s.cyl((x, y, .22), (x, y, .92), .04, 'log')
    s.gable((-.36, -.44, .92), .58, .56, .42, 'thatchG', thick=.06, amp=.018, freq=9)
    s.cap((-.95, -.44, 1.33), (.22, -.44, 1.33), .04, 'woodl')
    # ถังปลาและตาข่าย
    s.cyl((-.55, -.4, .24), (-.55, -.4, .5), .15, 'plankv')
    s.torus((-.55, -.4, .33), .15, .015, 'metal')
    s.ell((-.55, -.4, .5), (.11, .06, .05), 'blue', rot('z', 40))
    s.cyl((-.2, -.5, .24), (-.2, -.5, .42), .13, 'weave')
    s.ell((-.2, -.5, .42), (.1, .05, .05), 'teal', rot('z', -20))
    for i in range(3):                                         # ราวตากปลา
        s.ell((.45 + i * .16, -.72, .62), (.03, .045, .1), ['blue', 'crab', 'teal'][i])
    s.cap((.32, -.72, .74), (.9, -.72, .74), .018, 'woodl')
    s.cyl((.32, -.72, .22), (.32, -.72, .8), .03, 'log')
    s.cyl((.9, -.72, .22), (.9, -.72, .8), .03, 'log')
    s.torus((.72, .62, .28), .12, .035, 'woodl')
    lamp(s, -.85, .85, .58)
    return s


def logpile(s, x, y, n=3, L=.42, r=.085, ax='y'):
    for row in range(n):
        for i in range(n - row):
            o = (i - (n - row - 1) / 2) * r * 2.05
            z = r + row * r * 1.75
            a, b = ((x + o, y - L, z), (x + o, y + L, z)) if ax == 'y' else ((x - L, y + o, z), (x + L, y + o, z))
            s.cyl(a, b, r, 'log')
            e = np.array(b) - np.array(a)
            e = e / np.linalg.norm(e) * .006
            s.cyl(np.array(b), np.array(b) + e, r * .82, 'logl', r=.002)


def lumber(lv=1):
    s = Scene()
    for x in (-.8, .3):
        for y in (-.8, .05):
            s.cyl((x, y, 0), (x, y, .85), .055, 'log')
    s.box((-.25, -.76, .4), (.55, .03, .36), 'plankv')
    s.gable((-.25, -.38, .86), .74, .62, .46, 'thatchT', thick=.07, amp=.018, freq=9)
    s.cap((-1.0, -.38, 1.31), (.5, -.38, 1.31), .045, 'woodl')
    logpile(s, -.3, -.4, 3, .3)
    logpile(s, .7, -.45, 3, .42)
    s.cyl((.1, .55, 0), (.1, .55, .2), .16, 'log')             # ตอไม้+ขวาน
    s.cyl((.1, .55, .2), (.1, .55, .215), .14, 'logl', r=.002)
    s.cap((.1, .55, .22), (.3, .4, .52), .022, 'woodl')
    s.box((.1, .53, .25), (.09, .025, .07), 'metal', rot('y', 25))
    for i in range(4):                                         # กองไม้กระดาน
        s.box((-.62, .55, .04 + i * .065), (.3, .2, .025), 'deck', rot('z', i * 3 - 4))
    s.cap((.55, .72, .03), (.68, .78, .03), .03, 'woodl')
    s.cap((.4, .84, .03), (.5, .76, .03), .025, 'woodl')
    return s


def quarry(lv=1):
    s = Scene()
    s.ell((-.4, -.5, .1), (.52, .42, .62), 'rock', amp=.09, freq=4)
    s.ell((.25, -.62, .05), (.4, .34, .42), 'rock', amp=.08, freq=5)
    s.ell((-.78, -.1, 0), (.26, .3, .36), 'rock', amp=.06, freq=6)
    s.ell((-.45, -.55, .68), (.2, .16, .07), 'mossr')
    for p, h, sz in (((.35, .1, .13), 10, .13), ((.68, .02, .13), -8, .13), ((.5, .06, .37), 24, .115), ((.75, .42, .1), 30, .1)):
        s.box(p, (sz * 1.25, sz, sz), 'stonew', rot('z', h), r=.02)
    # ปั้นจั่นไม้
    s.cap((-.1, .3, 0), (.12, -.2, 1.25), .04, 'log')
    s.cap((.45, -.42, 0), (.12, -.2, 1.25), .04, 'log')
    s.cap((-.35, -.25, .3), (.12, -.2, 1.25), .035, 'log')
    s.cap((-.12, -.1, 1.22), (.6, -.38, 1.36), .038, 'woodl')
    s.cap((.52, -.33, 1.32), (.5, .06, .5), .012, 'cream')
    s.cap((-.55, .62, .16), (-.12, .72, .16), .02, 'woodl')     # รถเข็น
    s.box((-.55, .55, .2), (.24, .17, .09), 'planks')
    s.ell((-.6, .55, .32), (.15, .12, .1), 'rock', amp=.03, freq=8)
    s.cyl((-.55, .74, .11), (-.55, .78, .11), .11, 'woodd')
    s.cap((.12, .68, .03), (.38, .84, .05), .02, 'woodl')
    s.cap((.3, .92, .05), (.46, .76, .05), .022, 'metal')
    return s


def training(lv=1):
    s = Scene()
    s.box((0, 0, .02), (.94, .94, .025), 'sand', r=.02)
    for i in range(7):                                         # รั้วด้านหลัง
        q = -.9 + i * .3
        for p in ((q, -.92), (-.92, q)):
            s.cyl((*p, 0), (*p, .46 + .06 * (i % 2)), .05, 'bamb')
    s.cap((-.92, -.92, .33), (.9, -.92, .33), .025, 'woodl')
    s.cap((-.92, -.92, .33), (-.92, .9, .33), .025, 'woodl')
    # หุ่นฟาง
    s.cyl((-.3, -.3, 0), (-.3, -.3, .9), .04, 'log')
    s.cap((-.62, -.3, .6), (.02, -.3, .6), .05, 'thatchT')
    s.ell((-.3, -.3, .55), (.17, .15, .22), 'thatchT')
    s.ell((-.3, -.3, .92), .14, 'thatchT')
    s.torus((-.3, -.3, .5), .15, .025, 'red')
    # เป้า
    s.cap((.45, -.68, 0), (.45, -.56, .75), .03, 'log')
    s.cyl((.45, -.62, .5), (.45, -.52, .5), .25, 'cream')
    s.cyl((.45, -.53, .5), (.45, -.505, .5), .17, 'red')
    s.cyl((.45, -.51, .5), (.45, -.49, .5), .08, 'gold')
    # ราวอาวุธ
    s.cyl((-.78, .3, 0), (-.78, .3, .4), .03, 'log')
    s.cyl((-.78, .75, 0), (-.78, .75, .4), .03, 'log')
    s.cap((-.78, .3, .38), (-.78, .75, .38), .025, 'woodl')
    for y in (.4, .55, .68):
        s.cap((-.62, y, .03), (-.82, y, .8), .018, 'woodl')
        s.cap((-.82, y, .78), (-.86, y, .95), .04, 'metal', .008)
    s.cyl((.85, -.85, 0), (.85, -.85, 1.5), .035, 'logl')
    s.box((.85, -.7, 1.25), (.012, .14, .17), 'red', r=.004)
    s.box((.865, -.7, 1.25), (.008, .06, .06), 'gold', rot('x', 45), r=.002)
    s.ell((.85, -.85, 1.53), .05, 'gold')
    return s


def kitchen(lv=1):
    s = Scene()
    s.box((0, 0, .03), (.93, .93, .035), 'brickw')
    for x in (-.75, .75):
        for y in (-.75, .35):
            s.cyl((x, y, 0), (x, y, .86), .05, 'log')
    s.hip((0, -.2, .86), .98, .8, .5, .45, 'thatchR', thick=.07, amp=.018, freq=9)
    s.cap((-.45, -.2, 1.35), (.45, -.2, 1.35), .05, 'woodl')
    s.box((-.5, -.74, .4), (.24, .03, .34), 'plankv')
    s.box((.35, -.5, .28), (.34, .22, .24), 'brick', r=.03)     # เตา
    s.box((.35, -.27, .2), (.14, .02, .12), 'fireE')
    s.cyl((.62, -.6, .5), (.62, -.6, 1.62), .1, 'brick')
    s.ell((.32, -.48, .56), (.17, .17, .09), 'dark')
    # หม้อใหญ่กลางลาน
    for a in (0, 120, 240):
        c, d = math.cos(math.radians(a)), math.sin(math.radians(a))
        s.cap((-.2 + c * .26, .42 + d * .26, .04), (-.2 + c * .03, .42 + d * .03, .78), .02, 'log')
    s.ell((-.2, .42, .34), (.2, .2, .17), 'metal')
    s.cyl((-.2, .42, .44), (-.2, .42, .47), .16, 'glow')
    s.ell((-.2, .42, .1), (.13, .13, .07), 'fireE')
    s.box((.55, .55, .22), (.28, .2, .03), 'deck')
    for x in (.33, .77):
        s.cyl((x, .55, 0), (x, .55, .2), .03, 'log')
    s.ell((.45, .5, .3), (.09, .09, .06), 'red')
    s.ell((.65, .58, .3), (.08, .08, .07), 'leafy')
    s.ell((.62, .45, .29), (.05, .05, .05), 'gold')
    pot(s, -.75, .7, .05, .11)
    lamp(s, .75, .55, .7)
    s.cap((.75, .35, .84), (.75, .56, .81), .012, 'woodd')
    return s


def tower(lv=1):
    """หอสังเกตการณ์ (ฐาน 1x1)"""
    s = Scene()
    for sx in (-1, 1):
        for sy in (-1, 1):
            s.cap((sx * .38, sy * .38, 0), (sx * .24, sy * .24, 1.5), .045, 'log')
    for z, w in ((.45, .335), (.95, .29)):
        for sx in (-1, 1):
            s.cap((sx * w, -w, z), (sx * w, w, z), .024, 'woodl')
            s.cap((-w, sx * w, z), (w, sx * w, z), .024, 'woodl')
    s.cap((-.33, .34, .47), (.29, .29, .95), .02, 'woodl')
    s.cap((.34, .33, .47), (.29, -.29, .95), .02, 'woodl')
    s.box((0, 0, 1.52), (.4, .4, .04), 'deck')
    for sx in (-1, 1):
        s.box((sx * .39, 0, 1.68), (.02, .4, .1), 'planky')
        s.box((0, sx * .39, 1.68), (.4, .02, .1), 'plankv')
        for sy in (-1, 1):
            s.cyl((sx * .37, sy * .37, 1.5), (sx * .37, sy * .37, 2.15), .032, 'log')
    s.hip((0, 0, 2.14), .56, .56, .46, .04, 'thatchR', thick=.06, amp=.016, freq=9)
    s.ell((0, 0, 2.62), .06, 'gold')
    lamp(s, 0, .3, 2.0, .06)
    s.cap((.1, .41, 0), (.1, .41, 1.5), .018, 'woodl')
    s.cap((-.1, .41, 0), (-.1, .41, 1.5), .018, 'woodl')
    for i in range(10):
        s.cap((-.1, .41, .12 + i * .145), (.1, .41, .12 + i * .145), .014, 'woodl')
    s.cyl((0, 0, 2.6), (0, 0, 2.95), .02, 'logl')
    s.box((.11, 0, 2.86), (.12, .008, .07), 'teal', r=.003)
    return s


def pavilion(lv=1):
    """ศาลาคู่หู"""
    s = Scene()
    s.cyl((0, 0, 0), (0, 0, .12), .94, 'stonew', r=.02)
    s.cyl((0, 0, .1), (0, 0, .2), .78, 'stone', r=.02)
    for i in range(6):
        a = math.radians(30 + i * 60)
        x, y = math.cos(a) * .68, math.sin(a) * .68
        s.cyl((x, y, .2), (x, y, .98), .055, 'cream')
        s.cyl((x, y, .2), (x, y, .3), .08, 'gold')
        s.cyl((x, y, .9), (x, y, 1.), .08, 'gold')
    pl = []
    for i in range(6):
        a = math.radians(i * 60)
        pl.append((math.cos(a), math.sin(a), 1.5, .92))
        pl.append((math.cos(a), math.sin(a), 0, .92))
    s.conv((0, 0, 1.0), pl + [(0, 0, -1, .06)], 1.2, 'tileT')
    for i in range(6):
        a = math.radians(30 + i * 60)
        s.cap((math.cos(a) * 1.04, math.sin(a) * 1.04, 1.02), (0, 0, 1.64), .03, 'gold')
        s.ell((math.cos(a) * 1.07, math.sin(a) * 1.07, 1.06), .05, 'gold')
    s.cyl((0, 0, 1.6), (0, 0, 1.85), .05, 'gold', .02)
    s.ell((0, 0, 1.92), .085, 'glowE')
    s.cyl((0, 0, .2), (0, 0, .42), .2, 'stonew', .16)           # แท่นไข่
    s.ell((0, 0, .6), (.14, .14, .19), 'glowE')
    s.box((0, .92, .06), (.24, .12, .05), 'stonew')
    return s


def scaffold(n=2):
    s = Scene()
    h = n / 2 - .12
    s.box((0, 0, .02), (h, h, .025), 'soil', r=.02)
    k = (-h, 0, h) if n > 1 else (-h, h)
    for x in k:
        for y in k:
            if (x, y) == (0, 0):
                continue
            s.cyl((x, y, 0), (x, y, .95), .035, 'bamb')
    for z in (.42, .85):
        for q in (-h, h):
            s.cap((-h, q, z), (h, q, z), .022, 'bamb')
            s.cap((q, -h, z), (q, h, z), .022, 'bamb')
    s.box((0, -h * .5, .88), (h, h * .4, .02), 'deck')
    s.box((-h * .2, -h * .35, .2), (h * .55, h * .4, .2), 'plankv')
    logpile(s, h * .45, h * .4, 2, h * .32, .055)
    s.box((-h * .45, h * .5, .08), (h * .18, h * .14, .08), 'stonew')
    return s


# ---------- ของตกแต่ง
def d_lantern():
    s = Scene()
    s.box((0, 0, .06), (.2, .2, .06), 'stone')
    s.cyl((0, 0, .1), (0, 0, .48), .085, 'stonew', .07)
    s.box((0, 0, .52), (.17, .17, .035), 'stone')
    s.box((0, 0, .66), (.11, .11, .1), 'lampE')
    for a in (-1, 1):
        for b in (-1, 1):
            s.cyl((a * .12, b * .12, .55), (a * .12, b * .12, .78), .022, 'stone')
    s.hip((0, 0, .79), .27, .27, .2, .02, 'stone', thick=.03)
    s.ell((0, 0, 1.02), .05, 'stonew')
    return s


def d_flower(m='pink', m2='gold'):
    s = Scene()
    s.box((0, 0, .06), (.38, .38, .06), 'plankv')
    s.box((0, 0, .11), (.34, .34, .03), 'soil')
    r = rng(4)
    for i in range(16):
        x, y = r.uniform(-.28, .28, 2)
        h = r.uniform(.2, .34)
        s.cap((x, y, .1), (x, y, h), .012, 'leaf')
        s.ell((x, y, h), (.062, .062, .045), [m, m2, 'white'][i % 3])
        s.ell((x + .04, y + .02, h * .6), (.06, .04, .025), 'leafy')
    return s


def d_totem():
    s = Scene()
    s.cyl((0, 0, 0), (0, 0, .1), .26, 'stone')
    s.cyl((0, 0, .1), (0, 0, 1.18), .16, 'log')
    for i, c in enumerate(('teal', 'red', 'gold')):
        z = .3 + i * .32
        s.cyl((0, 0, z - .12), (0, 0, z + .1), .185, c)
        for a in (0, 90):
            q = rot('z', a)
            for e in (-1, 1):
                p = q @ np.array((.17, e * .075, z + .02))
                s.ell(p, .042, 'cream')
                p = q @ np.array((.2, e * .075, z + .02))
                s.ell(p, .022, 'dark')
            p = q @ np.array((.2, 0, z - .05))
            s.ell(p, (.035, .035, .03), 'woodl')
    for e in (-1, 1):
        s.cap((0, 0, 1.1), (e * .3, 0, 1.38), .05, 'woodl', .02)
    s.ell((0, 0, 1.24), (.13, .13, .1), 'gold')
    return s


def d_banner():
    s = Scene()
    s.cyl((0, 0, 0), (0, 0, .08), .14, 'stone')
    s.cyl((0, 0, 0), (0, 0, 1.35), .035, 'logl')
    s.cap((-.22, .02, 1.22), (.22, .02, 1.22), .025, 'woodl')
    s.box((0, .035, .88), (.18, .012, .32), 'red', r=.004)
    s.box((0, .05, .95), (.08, .01, .08), 'gold', rot('y', 45), r=.003)
    s.box((0, .05, .62), (.18, .01, .025), 'gold', r=.003)
    s.ell((0, 0, 1.38), .055, 'gold')
    return s


def d_fence():
    s = Scene()
    for x in (-.4, -.13, .13, .4):
        s.cyl((x, 0, 0), (x, 0, .5), .045, 'log')
        s.cyl((x, 0, .5), (x, 0, .58), .045, 'logl', .008)
    s.cap((-.5, 0, .2), (.5, 0, .2), .026, 'woodl')
    s.cap((-.5, 0, .38), (.5, 0, .38), .026, 'woodl')
    return s


# ---------- ธรรมชาติ
def tree(seed=1, m='leafA', big=1., trunk='log'):
    s, r = Scene(), rng(seed)
    h = .75 * big
    s.cap((0, 0, 0), (.03, -.02, h), .1 * big, trunk, .07 * big, amp=.02, freq=6)
    for a in range(4):
        q = a * 1.6 + r.rand()
        s.cap((0, 0, .1), (math.cos(q) * .2 * big, math.sin(q) * .2 * big, -.02), .055 * big, trunk, .02)
    s.group(.1)
    s.ell((0, 0, h + .38 * big), (.46 * big, .46 * big, .42 * big), m, amp=.06, freq=6)
    for i in range(8):
        a = i / 8 * 6.283 + r.rand() * .6
        d = r.uniform(.3, .44) * big
        z = h + r.uniform(.05, .5) * big
        q = r.uniform(.2, .29) * big
        s.ell((math.cos(a) * d, math.sin(a) * d, z), (q * 1.1, q * 1.1, q), m, amp=.05, freq=7)
    s.ell((-.08, .02, h + .74 * big), (.27 * big, .27 * big, .23 * big), m, amp=.05, freq=7)
    s.end()
    if m == 'leafY':
        for i in range(9):
            a, b = r.uniform(0, 6.28), r.uniform(.1, 1.)
            s.ell((math.cos(a) * .52 * big, math.sin(a) * .52 * big, h + b * .55 * big), .05, 'red')
    return s


def palm(seed=1):
    s, r = Scene(), rng(seed)
    pts = [(0, 0, 0), (.06, -.03, .4), (.16, -.07, .8), (.3, -.1, 1.2), (.4, -.12, 1.42)]
    for a, b in zip(pts, pts[1:]):
        s.cap(a, b, .075, 'bamb' if 0 else 'log', .062)
    top = np.array(pts[-1])
    for i in range(9):
        a = i / 9 * 6.283 + .2
        d = np.array((math.cos(a), math.sin(a), 0))
        prev = top
        for j, (o, z) in enumerate(((.26, .16), (.52, .08), (.72, -.14))):
            p = top + d * o + np.array((0, 0, z + (i % 3) * .05))
            mid = (prev + p) / 2
            from sdf import frame_z
            F = frame_z(p - prev)
            L = np.linalg.norm(p - prev) / 2 + .03
            side = np.cross(p - prev, (0, 0, 1))
            side /= np.linalg.norm(side)
            zz = (p - prev) / np.linalg.norm(p - prev)
            M = np.stack([side, np.cross(zz, side), zz], 1)
            s.ell(mid, ((.12, .12, .07)[j], .022, L), 'frond', M)
            prev = p
    for a in (0.6, 2.4, 4.4):
        s.ell(top + np.array((math.cos(a) * .1, math.sin(a) * .1, -.07)), .075, 'mud')
    return s


def bamboo(seed=1):
    s, r = Scene(), rng(seed)
    for i in range(9):
        x, y = r.uniform(-.3, .3, 2)
        h = r.uniform(1.2, 1.9)
        tx, ty = x * 1.7 + r.uniform(-.1, .1), y * 1.7 + r.uniform(-.1, .1)
        s.cap((x, y, 0), (tx, ty, h), .042, 'bamb', .03)
        for j in range(5):
            q = .45 + j * .13
            a = r.uniform(0, 6.28)
            c = np.array((x + (tx - x) * q, y + (ty - y) * q, h * q))
            s.ell(c + np.array((math.cos(a) * .16, math.sin(a) * .16, .02)), (.17, .055, .03), 'leafY' if i % 2 else 'frond',
                  rot('z', math.degrees(a)) @ rot('y', 24))
    return s


def bush(seed=1, m='leafA', f=None):
    s, r = Scene(), rng(seed)
    s.group(.06)
    for i in range(6):
        a = i * 1.05
        s.ell((math.cos(a) * .2, math.sin(a) * .2, .14), (.2, .2, .19), m, amp=.04, freq=8)
    s.ell((0, 0, .27), (.22, .22, .18), m, amp=.04, freq=8)
    s.end()
    if f:
        for i in range(14):
            a, b = r.uniform(0, 6.28), r.uniform(.1, .42)
            d = .36 * math.sqrt(max(0, 1 - (b / .5) ** 2))
            s.ell((math.cos(a) * d, math.sin(a) * d, b), .048, f)
    return s


def rock(seed=1, k=1., m='rock', moss=True):
    s, r = Scene(), rng(seed)
    s.group(.03)
    s.ell((0, 0, .1 * k), (.38 * k, .32 * k, .36 * k), m, rot('z', r.uniform(0, 180)), amp=.09 * k, freq=4)
    s.ell((.26 * k, .12 * k, .04), (.22 * k, .2 * k, .2 * k), m, amp=.05 * k, freq=6)
    s.ell((-.22 * k, .2 * k, .02), (.18 * k, .16 * k, .13 * k), m, amp=.04 * k, freq=6)
    s.end()
    if moss:
        s.ell((-.03, -.03, .4 * k), (.2 * k, .17 * k, .07 * k), 'mossr', amp=.03, freq=8)
    return s


def reeds(seed=1):
    s, r = Scene(), rng(seed)
    for i in range(12):
        x, y = r.uniform(-.25, .25, 2)
        h = r.uniform(.35, .75)
        dx, dy = r.uniform(-.12, .12, 2)
        s.cap((x, y, -.1), (x + dx, y + dy, h), .018, 'leaf' if i % 3 else 'leafy', .008)
        if i % 3 == 0:
            s.cap((x + dx, y + dy, h - .02), (x + dx, y + dy, h + .13), .032, 'mud')
    return s


def lotus(seed=1):
    s, r = Scene(), rng(seed)
    for i in range(5):
        x, y = r.uniform(-.34, .34, 2)
        s.cyl((x, y, 0), (x, y, .02), r.uniform(.11, .17), 'leaf' if i % 2 else 'leafy', r=.004)
    for x, y in ((.05, .05), (-.24, -.12)):
        for a in range(6):
            q = a * 1.047
            s.cap((x, y, .04), (x + math.cos(q) * .1, y + math.sin(q) * .1, .12), .032, 'pink', .012)
        s.cap((x, y, .04), (x, y, .13), .035, 'gold')
    return s


def ruin(seed=1):
    s, r = Scene(), rng(seed)
    s.box((0, 0, .06), (.42, .42, .07), 'bigbrick')
    s.cyl((0, 0, .1), (0, 0, .85 if seed % 2 else .5), .2, 'rockw', amp=.02, freq=8)
    s.box((0, 0, .86 if seed % 2 else .5), (.26, .26, .06), 'stonew', rot('x', 4 if seed % 2 else 14))
    s.box((.45, .3, .08), (.18, .12, .1), 'stonew', rot('z', 25))
    s.ell((-.1, -.05, .94 if seed % 2 else .57), (.2, .18, .05), 'mossr')
    s.box((0, .2, .5), (.06, .02, .09), 'glowE', r=.004)
    return s


def driftwood():
    s = Scene()
    s.cap((-.26, .05, .07), (.26, -.05, .08), .065, 'log', .05)
    s.cap((.05, 0, .09), (.16, .16, .16), .03, 'log', .018)
    s.cyl((.26, -.05, .08), (.275, -.053, .08), .045, 'logl', r=.002)
    return s


def pebbles():
    s = Scene()
    s.ell((0, 0, .08), (.15, .12, .11), 'rockw', amp=.02, freq=8)
    s.ell((.16, .1, .05), (.09, .08, .07), 'rock')
    s.ell((-.14, .12, .05), (.08, .08, .06), 'rock')
    return s


def camp():
    """ค่ายผู้บุกรุก"""
    s = Scene()
    s.conv((-.35, -.35, 0), [(math.cos(i * 1.047), math.sin(i * 1.047), .55, .5) for i in range(6)] + [(0, 0, -1, 0)], 1., 'purple')
    for i in range(3):
        a = i * 2.1 + .4
        s.cap((-.35, -.35, .8), (-.35 + math.cos(a) * .14, -.35 + math.sin(a) * .14, 1.08), .022, 'woodl')
    s.box((-.2, .06, .18), (.1, .02, .17), 'dark', rot('z', 0))
    for i in range(6):
        a = i * 1.047
        s.ell((.42 + math.cos(a) * .2, .35 + math.sin(a) * .2, .04), .065, 'rock')
    s.cap((.3, .3, .06), (.55, .4, .1), .035, 'logd')
    s.cap((.52, .24, .06), (.35, .46, .1), .035, 'logd')
    s.cap((.42, .35, .08), (.42, .35, .3), .11, 'fireE', .02)
    s.cyl((.75, -.5, 0), (.75, -.5, .95), .03, 'logd')
    s.box((.75, -.38, .78), (.01, .12, .12), 'purple', r=.003)
    s.ell((.765, -.38, .8), (.01, .06, .06), 'cream')
    return s


def bridge(broken=False):
    """สะพานไม้โค้ง ยาว 4 ตามแกน y กว้าง 1"""
    s = Scene()
    n = 17
    for i in range(n):
        y = -2.1 + i * 4.2 / (n - 1)
        z = .1 + .26 * (1 - (y / 2.1) ** 2)
        if broken and 6 <= i <= 10:
            continue
        s.box((0, y, z), (.46, .115, .03), 'woodl' if i % 2 else 'wood', rot('x', math.degrees(math.atan(-.26 * 2 * y / 4.41))))
    for x in (-.46, .46):
        ps = [-2.1, -1.05, 0, 1.05, 2.1]
        for a in ps:
            if broken and a == 0:
                continue
            z = .1 + .26 * (1 - (a / 2.1) ** 2)
            s.cyl((x, a, -.3), (x, a, z + .36), .045, 'log')
            s.ell((x, a, z + .38), .055, 'gold')
        for a, b in zip(ps, ps[1:]):
            if broken and 0 in (a, b):
                continue
            za, zb = (.1 + .26 * (1 - (q / 2.1) ** 2) + .27 for q in (a, b))
            s.cap((x, a, za), (x, b, zb), .024, 'woodl')
    return s


def boat():
    s = Scene()
    s.group(.04)
    s.ell((0, 0, .06), (.62, .2, .13), 'log')
    s.end()
    s.box((0, 0, .17), (.4, .11, .03), 'dark')
    s.box((-.15, 0, .19), (.04, .16, .015), 'woodl')
    s.box((.2, 0, .19), (.04, .16, .015), 'woodl')
    s.cap((.55, 0, .12), (.76, 0, .32), .045, 'log', .02)
    s.cap((-.55, 0, .12), (-.72, 0, .26), .045, 'log', .02)
    s.cap((-.1, .1, .22), (.35, .3, .24), .016, 'woodl')
    return s


def grave(): return ruin(2)


def krathong(cargo=None, s=None):
    """กระทงลอยน้ำ: ใบตองพับรอบ ดอกบัว เทียนกลาง  หรือบรรทุกของ food/wood/stone"""
    s = s or Scene()
    k = 1.25 if cargo else 1.
    s.cyl((0, 0, 0), (0, 0, .07), .27 * k, 'woodl', r=.015)
    for i in range(12):
        q = i * math.pi / 6
        x, y = math.cos(q), math.sin(q)
        s.cap((x * .25 * k, y * .25 * k, .04), (x * .36 * k, y * .36 * k, .2), .06, 'leafy' if i % 2 else 'leaf', .012)
    if not cargo:
        for i in range(8):
            q = i * math.pi / 4 + .3
            x, y = math.cos(q), math.sin(q)
            s.cap((x * .08, y * .08, .1), (x * .2, y * .2, .2), .055, 'pink', .014)
        s.cyl((0, 0, .1), (0, 0, .34), .035, 'cream')
        s.cap((0, 0, .37), (0, 0, .47), .042, 'fireE', .01)
        return s
    if cargo == 'wood':
        for y, z in ((-.11, .15), (.11, .15), (0, .31)):
            s.cyl((-.24, y, z), (.24, y, z), .09, 'log')
            s.cyl((.24, y, z), (.25, y, z), .068, 'logl', r=.002)
    elif cargo == 'stone':
        s.box((-.1, .08, .18), (.12, .11, .1), 'stonew', rot('z', 12), r=.03)
        s.box((.13, -.05, .17), (.11, .1, .09), 'stone', rot('z', -14), r=.03)
        s.box((0, 0, .36), (.11, .1, .08), 'stonew', rot('z', 30), r=.03)
    else:
        for y, a in ((-.1, 12), (.06, -8), (.0, 4)):
            z = .16 if a != 4 else .28
            s.push((0, y, z), rot('z', a))
            s.ell((0, 0, 0), (.21, .08, .085), 'blue')
            s.ell((.02, .02, -.03), (.16, .075, .055), 'white')
            s.cap((-.18, 0, 0), (-.3, 0, .08), .035, 'blue', .02)
            s.cap((-.18, 0, 0), (-.3, 0, -.05), .035, 'blue', .02)
            s.pop()
    s.cap((.3, -.3, .1), (.3, -.3, .5), .018, 'woodl')
    s.box((.3, -.22, .43), (.012, .08, .06), 'red')
    return s
