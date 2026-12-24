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


def nest(s, x, y, z=0, k=1., seed=3, eggs=3):
    """รังฟางฟูๆ มีไข่เป็ดเปลือกนวลอยู่ข้างใน"""
    r = rng(seed)
    s.ell((x, y, z + .02), (.23 * k, .23 * k, .06 * k), 'straw')
    s.torus((x, y, z + .07 * k), .2 * k, .072 * k, 'straw')
    for i in range(15):
        a = i * .419 + r.uniform(-.12, .12)
        d, q = r.uniform(.17, .25) * k, a + r.choice([-1, 1]) * r.uniform(.7, 1.3)
        p = np.array((x + math.cos(a) * d, y + math.sin(a) * d, z + r.uniform(.07, .13) * k))
        v = np.array((math.cos(q), math.sin(q), r.uniform(-.25, .5))) * r.uniform(.09, .15) * k
        s.cap(p - v * .5, p + v, .017 * k, 'thatchT' if i % 3 else 'thatch', .008 * k)
    for ex, ey, a, b in ((-.085, .06, 30, 14), (.085, -.06, -40, -12), (.075, .095, 80, 10))[:eggs]:
        s.ell((x + ex * k, y + ey * k, z + .155 * k), (.08 * k, .08 * k, .108 * k), 'eggD', rot('z', a) @ rot('y', b))


def wattle(s, a, b, h=.25, n=4, seed=1, z=0):
    """รั้วไม้ไผ่ขัดแตะเตี้ยๆ จาก a ถึง b (แนวแกน x หรือ y)"""
    r = rng(seed)
    a, b = np.array((*a, z), float), np.array((*b, z), float)
    d = b - a
    c, half = (a + b) / 2, np.abs(d) / 2
    half[half < .01] = .014
    s.box(c + (0, 0, h * .5), (half[0], half[1], h * .42), 'wattle', r=.006)
    for q in (.2, .92):
        s.cap(a + (0, 0, h * q), b + (0, 0, h * q), .021, 'woodl')
    for i in range(n + 1):
        p = a + d * i / n
        k = h + r.uniform(.05, .11)
        s.cyl(p, p + (0, 0, k), .036, 'bamb')
        s.cyl(p + (0, 0, k), p + (0, 0, k + .012), .027, 'logl', r=.002)


def coop(lv=1):
    """เล้าเป็ด: กระท่อมไม้ไผ่ยกพื้นเตี้ย ทางลาด รั้วสาน แอ่งน้ำ และรังไข่"""
    s, r = Scene(), rng(11)
    e = .94
    s.conv((0, 0, 0), [(1, 0, 0, e), (-1, 0, 0, e), (0, 1, 0, e), (0, -1, 0, e), (0, 0, 1, .03), (0, 0, -1, .05)]
           + [(i, j, 0, e * 1.86) for i in (1, -1) for j in (1, -1)], 1.4, 'yard', amp=.014, freq=5)
    # กระท่อม หน้าจั่วหันออกลาน
    hx, hy, hz = -.4, -.42, .25
    for x in (-.33, .33):
        for y in (-.36, .4):
            s.cyl((hx + x, hy + y, 0), (hx + x, hy + y, hz + .42), .042, 'log')
    s.box((hx, hy + .05, hz), (.41, .47, .028), 'decky')
    s.box((hx, hy - .02, hz + .22), (.32, .33, .21), 'bambw')
    s.conv((hx, hy - .02, hz + .42), [(1, 0, .95, .33), (-1, 0, .95, .33), (0, 1, 0, .33), (0, -1, 0, .33), (0, 0, -1, .02)], .6, 'bambw')
    run, rise = .54, .5
    ang, L = math.degrees(math.atan2(rise, run)), math.hypot(run, rise) / 2
    for q in (-1, 1):                                          # หลังคาจากสองตับ
        s.box((hx + q * run / 2, hy - .03, hz + .39 + rise / 2), (L + .03, .47, .04), 'thatchT', rot('y', ang * q), r=.03, amp=.02, freq=9)
        s.cap((hx + q * .56, hy + .45, hz + .4), (hx - q * .09, hy + .45, hz + 1.01), .026, 'woodl', .02)      # ปั้นลมไขว้เป็นกาแล
        s.cap((hx + q * .56, hy - .51, hz + .4), (hx - q * .09, hy - .51, hz + 1.01), .026, 'woodl', .02)
    s.cap((hx, hy - .5, hz + .92), (hx, hy + .44, hz + .92), .05, 'thatch')
    for y in (-.32, -.03, .26):
        s.cap((hx - .09, hy + y, hz + .89), (hx + .09, hy + y, hz + .89), .036, 'woodl')
    s.cyl((hx, hy + .25, hz + .27), (hx, hy + .32, hz + .27), .15, 'dark')      # ช่องประตูโค้ง
    s.box((hx, hy + .3, hz + .15), (.15, .02, .13), 'dark')
    s.torus((hx, hy + .315, hz + .27), .155, .02, 'woodl', rot('x', 90))
    for q in (-1, 1):
        s.box((hx + q * .155, hy + .315, hz + .14), (.02, .018, .13), 'woodl')
    s.ell((hx, hy + .33, hz + .04), (.13, .06, .035), 'straw')
    # ทางลาดขึ้นเล้า
    p, v = np.array((hx, .06, hz + .02)), np.array((0, .56, -.24))
    tilt = math.degrees(math.atan2(-.24, .56))
    s.box(p + v / 2, (.13, .305, .018), 'decky', rot('x', tilt))
    for i in range(5):
        s.box(p + v * (.1 + i * .2) + (0, .01, .025), (.13, .018, .014), 'woodd', rot('x', tilt), r=.005)
    # แอ่งน้ำล้อมกรวด มีใบบัว
    wx, wy = .5, -.4
    s.ell((wx, wy, .02), (.36, .4, .025), 'pond')
    for i in range(12):
        a = i * .524 + r.uniform(-.09, .09)
        q = r.uniform(.05, .08)
        s.ell((wx + math.cos(a) * .37, wy + math.sin(a) * .41, .03), (q * 1.15, q, q * .8), ('stonew', 'rock', 'stone')[r.randint(3)])
    s.cyl((wx - .1, wy + .12, .04), (wx - .1, wy + .12, .055), .1, 'leafy', r=.004)
    s.cyl((wx + .13, wy - .1, .04), (wx + .13, wy - .1, .055), .08, 'leaf', r=.004)
    for i in range(6):
        q = i * 1.047
        s.cap((wx + .13, wy - .1, .06), (wx + .13 + math.cos(q) * .07, wy - .1 + math.sin(q) * .07, .13), .026, 'pink', .01)
    nest(s, .3, .38, .03, 1.12)
    # ฟางร่วงและตะกร้าข้าวเปลือก
    for i in range(16):
        x, y = r.uniform(-.8, .72, 2)
        if (x < .05 and y < .1) or (x > .1 and y < .02) or math.hypot(x - .3, y - .38) < .3:
            continue
        q = r.uniform(0, 3.14)
        s.cap((x, y, .035), (x + math.cos(q) * .09, y + math.sin(q) * .09, .04), .013, 'thatch')
    s.cyl((-.1, .66, .03), (-.1, .66, .15), .1, 'weave', .125)
    s.ell((-.1, .66, .15), (.11, .11, .05), 'gold')
    # รั้ว
    e = .9
    wattle(s, (e, e), (e, -e), .23, 5, 1)
    wattle(s, (e, e), (-.12, e), .23, 3, 2)
    wattle(s, (-.7, e), (-e, e), .22, 1, 3)
    wattle(s, (-e, e), (-e, .1), .22, 2, 4)
    wattle(s, (e, -e), (.14, -e), .22, 2, 5)
    # เสาโคมที่ปากทาง
    s.cyl((-.7, e, 0), (-.7, e, .92), .038, 'log')
    s.cap((-.76, e, .84), (-.4, e, .93), .024, 'woodl')
    s.cap((-.7, e, .68), (-.55, e, .88), .017, 'woodl')
    s.cap((-.45, e, .9), (-.45, e, .8), .01, 'woodd')
    lamp(s, -.45, e, .71, .072)
    s.cyl((-.12, e, 0), (-.12, e, .36), .036, 'bamb')
    # พงหญ้าโคนรั้ว
    for x, y in ((-.86, .98), (.97, .55), (.99, -.62), (.45, .98), (.98, .98), (-.98, .4)):
        for i in range(4):
            q = r.uniform(0, 6.28)
            s.cap((x + math.cos(q) * .03, y + math.sin(q) * .03, 0), (x + math.cos(q) * .1, y + math.sin(q) * .1, r.uniform(.1, .18)), .02, ('leaf', 'leafy')[i % 2], .006)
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


def torch(f=0, s=None, dz=0.):
    """คบไฟปากทาง: ไม้สามขาผูกเชือก ชามเหล็ก  f = เฟรมเปลวไฟ 0 ถึง 3  None = ยังไม่จุด"""
    s = s or Scene()
    for i in range(3):
        a = i * 2.094 + .5
        s.cap((math.cos(a) * .24, math.sin(a) * .24, dz), (math.cos(a) * -.05, math.sin(a) * -.05, .86 + dz), .036, 'logd', .03)
    s.cyl((0, 0, .5 + dz), (0, 0, .58 + dz), .1, 'straw')
    s.cyl((0, 0, .8 + dz), (0, 0, .98 + dz), .13, 'metal', .02)
    s.cyl((0, 0, .95 + dz), (0, 0, 1. + dz), .2, 'metal')
    if f is None:
        for a in (.3, 1.4, 2.6):
            s.cap((math.cos(a) * -.12, math.sin(a) * -.12, 1.02 + dz), (math.cos(a) * .12, math.sin(a) * .12, 1.1 + dz), .035, 'log')
        return s
    for i in range(4):
        a = i * 1.571 + f * .7
        h = .2 + .1 * math.sin(f * 1.571 + i * 2.1)
        s.cap((math.cos(a) * .1, math.sin(a) * .1, 1.02 + dz), (math.cos(a) * .07, math.sin(a) * .07, 1.06 + h + dz), .085, 'fireE', .015)
    q = f * 1.571
    s.cap((0, 0, 1.04 + dz), (.05 * math.cos(q), .05 * math.sin(q), 1.46 + .06 * math.sin(q) + dz), .13, 'fireE', .015)
    return s


def bag(s, k=1., m='gunnyT', leaf=True, patch=True):
    """ย่ามผ้ามัดปาก มีใบผักโผล่ (ก้นอยู่ที่ 0  ปากชี้ขึ้น)"""
    s.push((0, 0, 0), None, k)
    s.group(.07)
    s.ell((0, 0, .15), (.19, .2, .16), m)
    s.cap((0, 0, .2), (0, 0, .34), .13, m, .06)
    s.end()
    s.torus((0, 0, .335), .062, .026, 'indigo')
    s.cyl((0, 0, .34), (0, 0, .43), .045, m, .1)
    if leaf:
        for y, z, a, c in ((.05, .5, 24, 'leaf'), (-.05, .53, -20, 'leafy')):
            s.ell((0, y, z), (.03, .055, .12), c, rot('x', -a))
    if patch:
        s.box((-.17, -.06, .16), (.03, .055, .055), 'indigo', rot('z', 14), r=.01)
    s.pop()


def loot(s, items, z=0.):
    """ผักที่ขโมยมา  items = (x, y, ชนิด, มุมหัน[, ขนาด])"""
    for x, y, m, r, *k in items:
        s.push((x, y, z), rot('z', r), k[0] if k else 1.)
        if m == 'eggplant':
            s.ell((0, 0, .075), (.1, .075, .075), 'purple')
            s.ell((-.08, 0, .085), (.04, .055, .055), 'leaf')
            s.cap((-.1, 0, .09), (-.16, 0, .12), .018, 'leafy')
        elif m == 'carrot':
            s.cap((0, 0, .06), (.14, 0, .04), .062, 'curry', .012)
            for g in (-1, 0, 1):
                s.cap((-.05, 0, .07), (-.17, .06 * g, .12), .026, 'leaf' if g else 'leafy', .03)
        else:
            for g in range(6):
                s.ell((math.cos(g * 1.047) * .055, math.sin(g * 1.047) * .055, .07), (.055, .055, .07), 'glow')
            s.cap((0, 0, .12), (.01, .01, .18), .02, 'leafy')
        s.pop()


def blade(s, a, b, w, m, side):
    """ใบตองแผ่นยาวจาก a ถึง b  side = แนวกว้างของใบ"""
    a, b = np.array(a, float), np.array(b, float)
    L = np.linalg.norm(b - a)
    z = (b - a) / L
    n = np.cross(z, side)
    n /= np.linalg.norm(n)
    s.push((a + b) / 2, np.stack([np.cross(n, z), n, z], 1))
    s.ell((0, 0, 0), (w, .032, L / 2), m)
    s.cap((0, .016, -L * .46), (0, .012, L * .4), .026, 'leafy', .02)
    s.pop()


def den():
    """ซุ้มโพรงของโจรอีเห็น: โพรงดินมุงใบตอง ตาวาวข้างใน ตะกร้าผักกับย่ามที่ขโมยมา รอยเท้า"""
    s, r = Scene(), rng(7)
    s.push((-.16, -.16, 0), rot('z', 45), 1.2)                    # x = เข้าหาผู้ดู  y = ซ้ายจอ
    s.group(.12)                                               # ลานดิน
    s.ell((.5, .06, 0), (.5, .4, .018), 'yard')
    s.ell((.26, -.5, 0), (.5, .46, .018), 'yard')
    s.ell((.2, .44, 0), (.46, .5, .018), 'yard')
    s.ell((.8, .3, 0), (.24, .26, .018), 'yard')
    s.end()
    s.group(.1)                                                # เนินกับปากโพรง
    s.ell((-.22, 0, .05), (.46, .52, .56), 'mudT', amp=.02, freq=6)
    s.end()
    s.push((.16, 0, .2), rot('y', -16))
    s.ell((0, 0, 0), (.16, .27, .27), 'dark')
    s.torus((.05, 0, -.02), .285, .05, 'logd', rot('y', 90))
    s.pop()
    for q in (1, -1):
        s.ell((.31, .09 * q, .25), (.03, .055, .05), 'slyeye', rot('x', 16 * q))
        s.ell((.34, .08 * q, .245), (.012, .018, .034), 'dark')
    for x, y, k in ((1.08, -.3, 1.1), (.92, .62, 1.2), (.46, 1.02, 1.1), (.7, -.86, 1.1), (.26, -1.04, 1.2)):   # กอหญ้าริมลาน
        for g in (-1, 1, 0):
            s.cap((x + .02 * g, y + .03 * g * k, 0), (x + .02, y + .13 * g * k, (.2 - .07 * abs(g)) * k), .042 * k, 'tuft', .016)
    # ใบตองแผ่จากยอด สองชั้น เว้นช่องหน้าโพรง
    top = np.array((-.16, 0, .92))
    for j, (n, r0, z0, w) in enumerate(((9, .8, .05, .2), (8, .6, .34, .17))):
        for i in range(n):
            th = math.radians((44, 58)[j] + (272, 244)[j] * i / (n - 1) + r.uniform(-4, 4))
            d, e = np.array((math.cos(th), math.sin(th), 0)), np.array((-math.sin(th), math.cos(th), 0))
            p = top + d * .1 + (0, 0, -.02 * (1 - j))
            f = np.array((-.22, 0, 0)) + d * (r0 + r.uniform(-.04, .04)) + (0, 0, z0 + r.uniform(-.03, .03))
            m = (p + f) / 2 + d * .1 + (0, 0, .1)
            c = ('leaf', 'bamboo', 'leaf', 'leafb', 'leaf', 'bamboo', 'leaf', 'leaf', 'leaf')[i] if j == 0 else ('bamboo', 'leaf')[i % 2]
            blade(s, p, m + (m - p) * .16, w * .9, c, e)
            blade(s, m - (f - m) * .2, f, w, c, e)
    for q in (1, -1):                                          # ไม้ค้ำไขว้ ผูกผ้าคราม
        s.cap((.44, .5 * q, 0), (.02, -.12 * q, 1.12), .034, 'cane')
    s.torus((.1, 0, .93), .07, .035, 'indigo', rot('y', 70))
    s.cap((.14, .04, .92), (.22, .13, .74), .035, 'indigo', .05)
    s.cap((.14, -.02, .92), (.23, -.02, .72), .03, 'indigo', .045)
    # ย่ามกับตะกร้าผัก
    s.push((.42, .72, .02), rot('z', 120))
    bag(s, .82)
    s.pop()
    s.push((.4, -.72, .02))
    s.cyl((0, 0, 0), (0, 0, .2), .16, 'weave', .21)
    s.torus((0, 0, .2), .205, .026, 'woodl')
    loot(s, ((.08, .08, 'pumpkin', 0, 1.15), (.06, -.1, 'eggplant', 120, 1.1)), .17)
    s.cap((-.08, .04, .2), (-.05, .06, .36), .055, 'curry', .06)
    for g in (-1, 0, 1):
        s.cap((-.05, .06, .38), (-.07, .06 + .09 * g, .56), .03, 'leaf' if g else 'leafy', .035)
    s.pop()
    loot(s, ((.72, -.42, 'carrot', -70, .9),), .02)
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


# ---------- ของในครัว (ไอคอนวัตถุดิบและจาน)  ใช้ระนาบหันเข้ากล้อง: y = ซ้ายจอ  z = ขึ้น  x = เข้าหาผู้ดู
FACE = rot('z', 45)


def leafy(s, a, b, w, m='leaf', x=0., rib=True, bend=0.):
    """ใบไม้แบนหันเข้ากล้อง จากโคน a ถึงปลาย b (y,z) กว้าง w"""
    a, b = np.array((x, *a), float), np.array((x, *b), float)
    d = b - a
    ang = math.degrees(math.atan2(d[1], d[2]))
    L = np.linalg.norm(d)
    s.push((a + b) / 2, rot('x', -ang) @ rot('y', bend))
    s.ell((0, 0, 0), (.035, w, L / 2), m)
    s.ell((0, 0, L * .2), (.032, w * .72, L * .36), m)
    if rib:
        s.cap((.034, 0, -L * .46), (.034, 0, L * .3), .012, 'leafy', .006)
    s.pop()


def i_egg(s):
    r = rng(5)
    s.push((0, 0, 0), FACE)
    s.ell((0, 0, -.13), (.3, .36, .11), 'straw')
    s.push((.02, .15, .12), rot('x', -16))
    s.ell((0, 0, 0), (.17, .17, .225), 'eggD')
    s.pop()
    s.push((.1, -.14, .07), rot('x', 24))
    s.ell((0, 0, 0), (.17, .17, .225), 'eggD')
    s.pop()
    for i in range(24):                                        # เส้นฟางพันรอบ
        y = -.32 + i * .0278
        k = -np.sign(y) if abs(y) > .16 else r.choice([-1, 1])
        z = -.12 + r.uniform(-.06, .05)
        s.cap((.27 - abs(y) * .35, y, z), (.3 - abs(y) * .35, y + k * r.uniform(.12, .2), z + r.uniform(-.03, .15)), .026, ('thatchT', 'straw', 'thatch')[i % 3], .012)
    s.pop()


def i_herb(s):
    s.push((0, 0, 0), FACE @ rot('x', 14))
    for i, y in enumerate((-.13, -.07, 0, .07, .13)):          # ก้าน
        s.cap((0, y * .45, -.08), (.02 * (i % 2), y * 1.25, -.42), .034, ('leafy', 'bamboo')[i % 2], .028)
    s.torus((0, 0, -.13), .1, .036, 'cream')
    s.torus((0, 0, -.08), .095, .03, 'cream')
    s.cap((.12, -.02, -.12), (.14, -.16, -.24), .018, 'cream')
    s.cap((.12, .02, -.12), (.14, .1, -.27), .018, 'cream')
    for a, b, w, m, x in (((.02, -.02), (.02, .5), .1, 'leaf', -.09), ((.05, -.02), (.27, .42), .095, 'leaf', -.06), ((-.05, -.02), (-.25, .42), .095, 'leafb', -.06),
                          ((.06, -.02), (.4, .2), .085, 'bamboo', 0), ((-.06, -.02), (-.4, .2), .085, 'bamboo', 0),
                          ((.03, -.03), (.14, .33), .085, 'bamboo', .06), ((-.03, -.03), (-.13, .3), .085, 'leaf', .08)):
        leafy(s, a, b, w, m, x)
    s.pop()


def chili(s, pts, r=.09, m='chili'):
    """พริกโค้งเรียวปลาย มีขั้วเขียว"""
    s.group(.05)
    n = len(pts) - 1
    for i in range(n):
        s.cap(pts[i], pts[i + 1], r * (1 - i / n * .75), m, r * (1 - (i + 1) / n * .78))
    s.end()
    a, b = np.array(pts[0], float), np.array(pts[1], float)
    d = (a - b) / np.linalg.norm(a - b)
    s.ell(a + d * r * .5, r * .82, 'leaf')
    s.cap(a + d * r, a + d * r * 1.7 + (0, .03, .05), .028, 'leafy', .02)


def i_spice(s):
    s.push((0, 0, 0), FACE)
    s.group(.05)                                               # ถุงเมล็ด
    s.ell((-.1, -.17, -.1), (.2, .21, .2), 'cream')
    s.cap((-.1, -.17, .0), (-.1, -.17, .12), .15, 'cream', .09)
    s.end()
    s.torus((-.1, -.17, .13), .085, .032, 'red')
    s.cyl((-.1, -.17, .13), (-.1, -.17, .27), .08, 'cream', .16)
    s.ell((-.1, -.17, .27), (.13, .13, .04), 'woodd')
    for y, z in ((-.24, .29), (-.15, .31), (-.09, .28), (-.19, .3)):
        s.ell((-.02, y, z), .035, 'gold')
    s.box((.1, -.2, -.1), (.02, .055, .055), 'red', rot('x', 45), r=.01)
    s.box((.115, -.2, -.1), (.02, .025, .025), 'gold', rot('x', 45), r=.01)
    chili(s, [(.1, .33, .2), (.13, .29, .06), (.16, .18, -.1), (.2, .0, -.23), (.22, -.2, -.28)], .095)
    chili(s, [(-.02, .1, .29), (.0, .08, .13), (.04, .12, -.04), (.07, .22, -.17), (.1, .37, -.24)], .085)
    s.ell((.24, -.33, -.27), .036, 'gold')
    s.pop()


def clam(s, y, z, k=1., m='clamS', a=0., x=0., tip=14):
    """หอยกาบลายพัดหันเข้ากล้อง ขั้วอยู่ที่ (y,z) แผ่ขึ้น"""
    s.push((x, y, z), rot('x', a) @ rot('y', -tip), k)
    s.group(.05)
    s.ell((0, 0, .22), (.1, .285, .2), m)
    s.ell((0, 0, .12), (.09, .2, .14), m)
    s.end()
    s.cap((.02, .07, .0), (.02, -.07, .0), .045, 'dirt')
    s.pop()


def i_shell(s):
    s.push((0, 0, 0), FACE)
    clam(s, -.15, .0, .86, 'clamP', -16, -.2)
    s.ell((.0, .27, -.21), (.1, .15, .1), 'cream')            # ฝาหงายเห็นเนื้อมุก
    s.ell((.05, .27, -.175), (.075, .12, .07), 'pink')
    s.ell((.1, .28, -.17), .04, 'white')
    clam(s, -.03, -.28, 1.1, 'clamS', 8, .14)
    s.pop()


def bowl(s, r, h, m, z=0, rim=None, r0=.45):
    """ชามทรงโค้ง ปากกว้าง r สูง h ก้นอยู่ที่ z"""
    s.group(.04)
    s.cyl((0, 0, z + h * .45), (0, 0, z + h), r * .93, m, r)
    s.cyl((0, 0, z), (0, 0, z + h * .5), r * r0, m, r * .93)
    s.end()
    if rim:
        s.torus((0, 0, z + h), r * .97, .036, rim)


def d_soup(s):
    bowl(s, .4, .36, 'huskT', -.3, 'cream')
    s.cyl((0, 0, -.32), (0, 0, -.27), .17, 'woodl')
    s.cyl((0, 0, .0), (0, 0, .07), .365, 'soupS', r=.005)
    s.push((.03, .03, .1), rot('z', 45))                      # ช่อโหระพากลางถ้วย
    for a in (0, 120, 240):
        s.push((0, 0, 0), rot('z', a))
        s.ell((.14, 0, 0), (.135, .078, .03), 'leaf')
        s.cap((.03, 0, .035), (.22, 0, .03), .012, 'leafy')
        s.pop()
    s.pop()
    s.ell((.26, -.1, .08), (.07, .07, .045), 'white')
    s.ell((-.14, .24, .08), (.06, .06, .04), 'white')


def d_shell(s):
    s.push((0, 0, 0), FACE)
    s.group(.04)                                               # ใบตองพับเป็นกระทงเรือ
    s.ell((0, 0, -.15), (.26, .38, .14), 'frond')
    for q in (1, -1):
        s.cap((0, .3 * q, -.12), (0, .43 * q, .06), .1, 'frond', .02)
    s.end()
    for y in (-.24, -.12, 0, .12, .24):                        # เส้นใบ
        k = math.sqrt(max(0, 1 - (y / .38) ** 2))
        s.cap((.26 * k, y, -.12), (.25 * k, y * .95, -.2), .012, 'leafy', .008)
    for y, a in ((.22, 30), (-.22, -30)):
        clam(s, y, -.06, .66, 'clamP', a, -.12)
    clam(s, 0, -.08, 1.06, 'clamS', 0, .0)                     # ตัวหน้าอ้าเห็นเนื้อสุก
    s.ell((.17, 0, -.075), (.13, .25, .065), 'white')
    s.ell((.2, .02, -.01), (.09, .175, .075), 'bill')
    s.ell((.27, .07, .02), (.02, .04, .03), 'leafy')
    s.ell((.27, -.06, .03), (.02, .04, .03), 'chili')
    s.pop()


def d_curry(s):
    s.group(.05)                                               # หม้อดินท้องป่อง
    s.ell((0, 0, -.12), (.36, .36, .26), 'clayT')
    s.cyl((0, 0, .02), (0, 0, .13), .29, 'clayT', .34)
    s.end()
    s.torus((0, 0, .13), .335, .04, 'clay')
    s.torus((0, 0, -.08), .355, .016, 'husk')
    s.cyl((0, 0, .125), (0, 0, .145), .325, 'curryS', r=.005)
    s.push((0, 0, 0), FACE)
    for q in (1, -1):                                          # หู
        s.torus((0, .37 * q, .03), .062, .032, 'clay', rot('y', 90))
    s.pop()
    s.ell((-.13, .13, .15), (.07, .07, .05), 'cream')
    s.ell((.14, .08, .15), (.085, .1, .055), 'eggD')
    s.ell((.15, .09, .18), (.05, .055, .04), 'gold')
    s.push((-.04, -.11, .17), rot('z', 20))
    s.ell((0, 0, 0), (.15, .06, .025), 'leaf')
    s.ell((-.05, .09, .0), (.1, .045, .025), 'leafy', rot('z', 35))
    s.pop()
    s.cap((.05, -.22, .16), (.22, -.12, .16), .034, 'chili', .012)


def d_custard(s):
    s.cyl((0, 0, -.38), (0, 0, -.35), .34, 'blue', .37)          # จานรอง
    s.cyl((0, 0, -.35), (0, 0, .02), .2, 'white', .32)
    s.torus((0, 0, -.12), .275, .03, 'blue')
    s.torus((0, 0, .03), .31, .03, 'white')
    s.ell((0, 0, .03), (.29, .29, .13), 'custard')
    s.push((.06, .06, .17), rot('z', 45))
    s.ell((0, .06, -.01), (.045, .09, .025), 'leaf', rot('x', 10))
    s.ell((0, -.08, -.01), (.045, .09, .025), 'leaf', rot('x', -10))
    s.ell((.01, 0, .02), .055, 'red')
    s.pop()


def d_treat(s):
    s.push((0, 0, 0), FACE)
    s.push((0, 0, -.22), rot('y', 24))
    s.ell((0, .03, 0), (.32, .4, .04), 'frond')                # ใบรอง ปลายแหลม
    s.cap((0, -.28, 0), (.0, -.46, .06), .14, 'frond', .02)
    s.cap((.0, .4, .04), (.0, -.38, .04), .016, 'leafy')
    s.pop()
    s.push((-.18, .2, .04), rot('y', 62))
    s.cyl((0, 0, -.045), (0, 0, .045), .2, 'biscuit', r=.03)
    s.pop()
    s.push((.02, -.03, .05), rot('y', 62))                     # คุกกี้หน้าใหญ่ (รอยอุ้งเท้าประทับทีหลังใน build.paw)
    s.cyl((0, 0, -.05), (0, 0, .05), .28, 'biscuit', r=.03)
    s.pop()
    s.push((.26, -.27, -.22), rot('y', 58))                    # ไข่ต้มผ่าซีก
    s.ell((0, 0, 0), (.1, .085, .05), 'eggD')
    s.ell((.015, 0, .035), (.048, .045, .025), 'gold')
    s.pop()
    for y, z, x in ((.32, -.2, .2), (.2, -.25, .27)):         # ถั่ว
        s.ell((x, y, z), (.065, .075, .07), 'wood')
        s.ell((x, y, z + .045), (.055, .06, .035), 'woodl')
    s.pop()


# ---------- สวนริมน้ำ
SOIL = 3 / (32 * math.sqrt(2) * math.cos(math.radians(30)))    # ผิวดินในแปลงสูงจากพื้น 3 พิกเซลพอดี
BEDS = ((-15 / 32, -15 / 32), (31 / 64, -31 / 64), (-31 / 64, 31 / 64), (15 / 32, 15 / 32))   # หลัง ขวา ซ้าย หน้า ลงพิกเซลเต็มทุกแปลง


def bed(s, x, y, wet=False, turn=False):
    """แปลงยกขอบไม้ไผ่ ดินเป็นร่องสามแนว  turn = ร่องวิ่งตามแกน y"""
    s.push((x, y, 0), rot('z', 90 * turn))
    m = 'loamw' if wet else 'loam'
    s.box((0, 0, SOIL / 2), (.32, .32, SOIL / 2), m, r=.004)
    for u, v, k in ((-.2, .13, 1), (.05, -.23, .8), (.22, .05, 1), (-.06, .02, .75), (-.24, -.1, .8), (.13, .24, .9)):     # ก้อนดินร่วน
        s.ell((u, v, SOIL), (.042 * k, .042 * k, .036 * k), m)
    e = .345
    for q in (-1, 1):
        for z in (.035, .085):
            s.cyl((-e, e * q, z), (e, e * q, z), .028, 'bambd')
            s.cyl((e * q, -e, z), (e * q, e, z), .028, 'bambd')
        for p in (-1, 1):
            s.cyl((e * p, e * q, 0), (e * p, e * q, .15), .04, 'bamb')
            s.cyl((e * p, e * q, .15), (e * p, e * q, .16), .028, 'logl', r=.002)
    s.pop()


def jar(s, x, y, k=1.):
    """โอ่งน้ำเคลือบ คาดลายทอง น้ำเต็มปาก"""
    s.push((x, y, 0), None, k)
    s.group(.05)
    s.ell((0, 0, .19), (.155, .155, .15), 'clay')
    s.cyl((0, 0, .02), (0, 0, .1), .1, 'clay', .12)
    s.end()
    s.torus((0, 0, .22), .15, .014, 'gold')
    s.torus((0, 0, .34), .105, .028, 'clay')
    s.cyl((0, 0, .3), (0, 0, .345), .1, 'water', r=.004)
    s.pop()


def scarecrow(s, x, y):
    """หุ่นไล่กายิ้ม เสื้อเก่าสีดินเทศปะผ้า ผ้าขาวม้าแดง งอบขาดฟางหลุดลุ่ย"""
    s.push((x, y, 0), rot('z', 45))
    s.cyl((0, 0, 0), (0, 0, .4), .032, 'log')
    for q in (-1, 1):
        s.cap((0, .06 * q, .5), (0, .22 * q, .5 + .02 * q), .058, 'ochre', .068)
        for a in (-1, 0, 1):
            s.cap((0, .27 * q, .5 + .024 * q), (.0, .37 * q, .5 + .03 * q + a * .06), .021, 'thatch', .012)
    s.cap((0, 0, .3), (0, 0, .5), .12, 'ochre', .08)
    s.box((.1, -.045, .39), (.03, .034, .036), 'teal', rot('y', 10), r=.004)
    for i in range(7):
        a = i * .9
        s.cap((math.cos(a) * .08, math.sin(a) * .08, .24), (math.cos(a) * .13, math.sin(a) * .13, .13), .026, 'thatch', .012)
    s.torus((0, 0, .29), .11, .028, 'red')
    s.cap((.12, .03, .29), (.15, .05, .18), .03, 'red', .022)
    s.ell((0, 0, .7), (.155, .175, .155), 'sackc')
    s.torus((0, 0, .555), .075, .036, 'red')
    for q in (-1, 1):
        s.ell((.145, .062 * q, .69), (.02, .024, .034), 'dark')
        s.ell((.13, .115 * q, .645), (.02, .026, .018), 'pink')
        s.cap((.15, .0, .632), (.146, .032 * q, .65), .011, 'husk')
        for i in range(3):
            s.cap((.02, .15 * q, .74 - i * .03), (.05, .19 * q, .68 - i * .045), .02, 'thatch', .01)
    s.push((-.03, 0, .8), rot('y', -16))
    s.cyl((0, 0, 0), (0, 0, .13), .225, 'ragged', .05)
    s.cap((0, 0, .11), (.0, .045, .2), .045, 'ragged', .02)
    for a, k, z in ((-1.9, .09, -.05), (-1.25, .06, -.08), (-.6, .05, -.07), (.75, .06, -.09), (1.45, .1, -.01), (1.9, .07, -.07)):
        c, d = math.cos(a), math.sin(a)
        s.cap((c * .19, d * .19, .015), (c * (.225 + k), d * (.225 + k), z), .024, 'thatch', .012)
    s.cap((0, .03, .16), (.02, -.05, .25), .018, 'thatch', .01)
    s.pop()
    s.pop()


def trough(s, a, b, legs=3):
    """รางไม้ไผ่ผ่าซีกส่งน้ำ บนขาไม้ จาก a ไหลลง b"""
    a, b = np.array(a, float), np.array(b, float)
    s.cyl(a, b, .038, 'bamb')
    s.cyl(a + (0, 0, .022), b + (0, 0, .022), .03, 'brook')
    for i in range(legs):
        p = a + (b - a) * (i + .5) / legs
        s.cap((p[0], p[1], 0), p + (0, 0, -.02), .022, 'log')


def garden(flip=False):
    """สวนริมน้ำ: แปลงดินสี่แปลง ทางเดินไขว้ รางไม้ไผ่ส่งน้ำ โอ่งและหุ่นไล่กามุมหลัง
    flip = เตรียมไว้พลิกกระจก ให้ร่องดินกลับมาแนวเดิม แผ่นดินเปียกกับพืชจึงใช้ภาพชุดเดียว"""
    s, r = Scene(), rng(5)
    e = .95
    s.conv((0, 0, 0), [(1, 0, 0, e), (-1, 0, 0, e), (0, 1, 0, e), (0, -1, 0, e), (0, 0, 1, .03), (0, 0, -1, .05)]
           + [(i, j, 0, e * 1.9) for i in (1, -1) for j in (1, -1)], 1.4, 'yard', amp=.012, freq=5)
    for x, y in BEDS:
        bed(s, x, y, turn=flip)
    scarecrow(s, -.93, -.93)
    jar(s, -.97, -.6, .95)
    trough(s, (-.7, -.93, .32), (.0, -.93, .2))
    s.cap((.02, -.93, .2), (.03, -.93, .05), .022, 'brook', .03)
    s.box((0, .02, .03), (.036, .93, .014), 'brook', r=.003)      # ร่องน้ำกลางทางเดิน มีแผ่นไม้พาดข้าม
    for q in (-1, 1):
        s.box((.05 * q, .02, .03), (.014, .93, .02), 'mud', r=.004)
    s.box((0, 0, .055), (.15, .075, .014), 'planky')
    for x, y in ((-.55, .98), (.98, .45), (-.98, .25), (.62, -.98)):      # พงหญ้าขอบดิน
        for i in range(4):
            q = r.uniform(0, 6.28)
            s.cap((x + math.cos(q) * .03, y + math.sin(q) * .03, 0), (x + math.cos(q) * .1, y + math.sin(q) * .1, r.uniform(.07, .13)), .02, ('leaf', 'leafy')[i % 2], .006)
    return s


ROW = (-.2, 0, .2)


def grid(r, j=.014):
    """จุดปลูกสามแถว แถวละสามกอ เยื้องเล็กน้อย"""
    for y in ROW:
        for x in ROW:
            yield x + r.uniform(-j, j), y + r.uniform(-j, j), r


def sprig(s, p, a, out, h, r, m, droop=.0, r2=.006, tip=None):
    """ใบเรียวโค้งออกจากกอ ทิศ a ยื่น out สูง h ปลายตก droop  tip = วัสดุปลายใบ"""
    c, d = math.cos(a), math.sin(a)
    p = np.array(p, float)
    q = [p, p + (c * out * .3, d * out * .3, h * .62), p + (c * out * .68, d * out * .68, h), p + (c * out, d * out, h - droop)]
    k = [r, r * .95, r * .8, r2]
    for i in range(3):
        s.cap(q[i], q[i + 1], k[i], tip if tip and i == 2 else m, k[i + 1])
    return q


def c_seed(s, n, r):
    for x, y, _ in grid(r):
        s.ell((x, y, -.005), (.062, .062, .045), 'clod')
        for q in (-1, 1):
            s.cap((x, y, .035), (x + .018 * q, y - .018 * q, .07), .013, 'lettuce', .016)


def c_veg(s, n, r):
    """ผักใบเขียว: กอใบแผ่เป็นดอก สุกแล้วชูหัว ก้านขาว ใจกลางเหลืองนวล"""
    k, z0 = (0, .74, .72, 1.16)[n], (0, 0, 0, .06)[n]
    for x, y, _ in grid(r, .008):
        a0 = r.uniform(0, 6)
        m = 4 if n == 1 else 6
        if n == 3:
            s.cap((x, y, 0), (x, y, .1), .045, 'stalk', .05)
        for i in range(m):
            a = a0 + i * 6.283 / m
            s.ell((x + math.cos(a) * .066 * k, y + math.sin(a) * .066 * k, z0 + .05 * k), (.056 * k, .042 * k, .02 * k), 'lettuce' if n == 1 else 'leafD' if n == 3 else 'leafA' if i % 2 else 'leafv', rot('z', math.degrees(a)) @ rot('y', -34))
        if n == 2:
            s.ell((x, y, .085 * k), (.045 * k, .045 * k, .05 * k), 'leafv')
        if n == 3:
            s.ell((x, y, .175), (.056, .056, .056), 'heartR')


def c_rice(s, n, r):
    """ข้าว: กอใบอ่อนโค้งพลิ้ว สุกแล้วรวงทองโน้มปลาย"""
    h = (0, .17, .33, .36)[n]
    for x, y, _ in grid(r, .02):
        a0 = r.uniform(0, 6)
        for i in range(5 if n < 3 else 4):
            if n < 3:
                sprig(s, (x, y, 0), a0 + i * 1.257, (.08, .13)[n - 1], h * r.uniform(.75, 1.05), .013, 'riceY', .04, .004)
            else:
                sprig(s, (x, y, 0), a0 + i * 1.57, .08, h * r.uniform(.6, .84), .02, 'riceG')
        if n == 3:
            for a, k in ((-.785, 1.), (2.356, .92), (.785, .8)):      # ขวา ซ้าย หน้า ตามจอ
                a += r.uniform(-.35, .35)
                c, d, z = math.cos(a), math.sin(a), h * k * r.uniform(1., 1.15)
                t = [np.array(q) for q in ((x, y, z * .5), (x + c * .03, y + d * .03, z), (x + c * .075, y + d * .075, z + .015), (x + c * .115, y + d * .115, z - .05), (x + c * .125, y + d * .125, z - .12))]
                for i, w in enumerate((.014, .018, .03, .032)):
                    s.cap(t[i], t[i + 1], w, 'grain', (.016, .024, .034, .014)[i])


def c_lemon(s, n, r):
    """ตะไคร้: กอพุ่งแผ่เหมือนน้ำพุ แก่จัดใบเหลืองอมเขียว ปลายสีฟาง โคนอวบขาวนวลอมชมพู"""
    h, m, g = (0, .16, .22, .42)[n], (3, 5, 7)[n - 1], 'seraiR' if n == 3 else 'serai'
    z = h * .2 if n < 3 else .13
    for x, y in ((-.16, -.16), (.16, -.16), (-.16, .16), (.16, .16)):
        a0 = r.uniform(0, 6)
        for i in range(m):
            a = a0 + i * 6.283 / m
            c, d = math.cos(a), math.sin(a)
            if n == 3:
                s.cap((x + c * .05, y + d * .05, 0), (x + c * .05, y + d * .05, z), .034, 'bulb', .024)
                s.torus((x + c * .05, y + d * .05, .015), .02, .02, 'pink')
            sprig(s, (x + c * .05, y + d * .05, z), a, (.08, .13, .17)[n - 1], h * r.uniform(.55, .72), .022, g, (.0, .05, .15)[n - 1], .008, 'seraiT' if n == 3 else None)
        sprig(s, (x, y, h * .2), a0, .04, h * .85, .022, g, 0, .008)


def tuft(s, x, y, z, d, k, m, n=5, a0=0, up=-30):
    """ใบรีเรียงรอบต้นหนึ่งชั้น"""
    for i in range(n):
        a = a0 + i * 6.283 / n
        s.ell((x + math.cos(a) * d, y + math.sin(a) * d, z), (.062 * k, .036 * k, .024 * k), m, rot('z', math.degrees(a)) @ rot('y', up))


def c_chili(s, n, r):
    """พริก: พุ่มใบเข้ม เม็ดแดงห้อยเต็มต้น"""
    k = (0, .62, .9, 1.12)[n]
    for x, y in ((-.165, -.165), (.165, -.165), (-.165, .165), (.165, .165)):
        a0 = r.uniform(0, 1)
        s.cap((x, y, 0), (x, y, .16 * k), .02, 'wood')
        if n > 1:
            s.ell((x, y, .13 * k), (.09 * k, .09 * k, .08 * k), 'leaf')
            tuft(s, x, y, .1 * k, .1 * k, k * 1.1, 'leafA', 7, a0, -8)
        tuft(s, x, y, .16 * k, .075 * k, k * 1.1, 'leafA' if n > 1 else 'leafv', 5, a0 + .5, -20)
        s.ell((x, y, .22 * k), (.05 * k, .05 * k, .04 * k), 'leafy' if n > 1 else 'heart')
        if n == 3:
            for a, z, d in ((.785, .23, .1), (-.75, .24, .1), (2.3, .24, .1), (.05, .17, .16), (1.52, .17, .16)):
                a += r.uniform(-.1, .1)
                c, e = math.cos(a), math.sin(a)
                s.cap((x + c * d, y + e * d, z), (x + c * (d + .045), y + e * (d + .045), z - .09), .034, 'chiliR', .014)


def c_gold(s, n, r):
    """ดาวเรือง: ดอกกลมฟูสีส้มทองเต็มแปลง"""
    k = (0, .64, .8, 1.)[n]
    for x, y, _ in grid(r):
        z = .17 * k * r.uniform(.9, 1.15)
        s.cap((x, y, 0), (x, y, z), .018, 'leaf')
        for i in range(5):
            a = i * 1.257 + r.uniform(0, 1)
            s.ell((x + math.cos(a) * .06 * k, y + math.sin(a) * .06 * k, z * .55), (.06 * k, .034 * k, .03 * k), ('lettuce', 'leafv', 'leafA')[n - 1], rot('z', math.degrees(a)) @ rot('y', -30))
        if n == 1:
            s.ell((x, y, z + .01), (.03, .03, .026), 'heart')
        if n == 2:
            s.ell((x, y, z + .025), (.042, .042, .04), 'marig')
        if n == 3:
            s.ell((x, y, z + .02), (.088, .088, .045), 'marig')
            s.ell((x, y, z + .055), (.055, .055, .032), 'marig')


CROPS = dict(veg=c_veg, rice=c_rice, lemon=c_lemon, chili=c_chili, gold=c_gold)


def crop(kind, n):
    """พืชเต็มหนึ่งแปลง ระยะ 1 ต้นอ่อน 2 กำลังโต 3 พร้อมเก็บ  z=0 คือผิวดิน"""
    s = Scene()
    (c_seed if kind == 'seed' else CROPS[kind])(s, n, rng(7))
    return s


# ---------- ไอคอนผลผลิตจากสวน
def i_veg(s):
    """ผักสดหนึ่งกำ ก้านขาวอวบ มัดเชือกแดง"""
    s.push((0, 0, 0), FACE)
    for y0, y1, x in ((-.05, -.2, 0), (.05, .2, 0), (-.02, -.08, .05), (.03, .09, .05)):
        s.cap((x, y0, -.05), (x, y1, -.42), .055, 'bulb', .07)
    for a, b, w, m, x in (((.03, -.05), (.05, .5), .17, 'leafv', -.1), ((.08, -.05), (.4, .34), .15, 'leafv', -.05), ((-.08, -.05), (-.4, .34), .15, 'leafv', -.05),
                          ((.04, -.06), (.19, .34), .14, 'lettuce', .06), ((-.04, -.06), (-.17, .3), .14, 'lettuce', .1)):
        leafy(s, a, b, w, m, x, rib=False)
        a, b = np.array((x + .05, *a)), np.array((x + .04, *b))
        s.cap(a, a + (b - a) * .72, .03, 'bulb', .012)
    s.torus((.02, 0, -.1), .125, .04, 'red')
    s.cap((.16, -.02, -.1), (.17, -.15, -.24), .024, 'red')
    s.cap((.16, .02, -.1), (.17, .1, -.27), .024, 'red')
    s.pop()


def i_rice(s):
    """ฟ่อนข้าวสุก รวงโน้มสองข้าง"""
    s.push((0, 0, 0), FACE)
    for i in range(7):
        y = (i - 3) * .05
        s.cap((.02 * (i % 2), y * .6, -.1), (.03 * (i % 2), y * 1.9, -.44), .036, 'thatch' if i % 2 else 'grain', .03)
        s.cap((0, y * .6, -.1), (0, y * 1.7, .16), .034, 'leafy' if i % 3 == 0 else 'grain')
    for q in (-1, 1):
        for y, z, d, x in ((.13, .2, .2, 0), (.08, .33, .17, -.03), (.03, .26, .1, .06)):
            t = [(x, q * y * .8, .05), (x, q * y, z), (x + .02, q * (y + d * .55), z + .07), (x + .04, q * (y + d), z - .03), (x + .05, q * (y + d * 1.12), z - .2)]
            for i, (a, b) in enumerate(((.03, .035), (.04, .055), (.062, .068), (.066, .03))):
                s.cap(t[i], t[i + 1], a, 'grain', b)
    s.torus((0, 0, -.1), .12, .042, 'red')
    s.pop()


def i_lemon(s):
    """ตะไคร้สามต้น โคนขาวนวล ใบพุ่งแยกปลาย"""
    s.push((0, 0, 0), FACE @ rot('x', -24))
    for y, k, x in ((-.15, -1, 0), (.15, 1, 0), (0, 0, .15)):
        b, m, t = np.array((x, y * 1.15, -.44)), np.array((x, y * .85, -.02)), np.array((x, y * .95, .22))
        s.group(.03)
        s.cap(b, b + (m - b) * .3, .062, 'bulb', .08)
        s.cap(b + (m - b) * .3, m, .08, 'bulb', .058)
        s.end()
        s.cap(m - (0, 0, .06), t, .066, 'seraiR', .05)
        for q in (-1, 1):
            s.cap(t - (0, 0, .06), t + (.0, k * .07 + q * .07, .24 - .03 * abs(q + k)), .046, 'seraiR' if q > 0 else 'serai', .014)
    s.torus((.05, 0, -.05), .19, .034, 'red')
    s.pop()


def i_chili(s):
    """พริกแดงสามเม็ดขั้วเดียวกัน"""
    s.push((0, 0, 0), FACE)
    chili(s, [(-.04, .13, .22), (-.03, .26, .06), (0, .33, -.14), (.02, .3, -.32)], .1, 'chiliR')
    chili(s, [(-.04, -.13, .22), (-.03, -.26, .06), (0, -.33, -.14), (.02, -.3, -.32)], .1, 'chiliR')
    chili(s, [(.1, 0, .16), (.13, .01, -.06), (.14, .03, -.26), (.14, .09, -.44)], .105, 'chiliR')
    s.cap((0, 0, .36), (.0, .04, .5), .035, 'leafy', .03)
    for y in (-.1, .1, 0):
        s.cap((0, 0, .38), (.03, y, .26), .032, 'leafy')
    s.pop()


def i_gold(s):
    """ดอกดาวเรืองบานเต็ม กลีบซ้อนสองชั้น ใจเหลือง"""
    s.push((0, 0, 0), FACE @ rot('y', 80))
    for a in (52, -52):
        s.push((0, 0, -.12), rot('z', a))
        s.ell((.36, 0, 0), (.15, .1, .03), 'leafv')
        s.cap((.2, 0, .03), (.46, 0, .02), .014, 'leaf')
        s.pop()
    for n, d, w, z, m in ((10, .28, .115, 0, 'marigL'), (8, .175, .095, .08, 'marig')):
        for i in range(n):
            a = (i + .5) * 6.283 / n
            s.ell((math.cos(a) * d, math.sin(a) * d, z), (w, w * .88, .05), m, rot('z', math.degrees(a)) @ rot('y', -24))
    s.ell((0, 0, .15), (.095, .095, .05), 'grain')
    s.pop()


def i_water(s):
    """กระบวยกะลาเทน้ำรดต้นอ่อน"""
    s.push((0, 0, 0), FACE)
    s.push((0, -.1, .31), rot('x', 34))
    s.cap((0, -.12, .06), (0, -.4, .16), .044, 'woodl', .036)
    s.ell((0, .04, 0), (.19, .21, .15), 'huskT')
    s.cyl((0, .04, .05), (0, .04, .12), .19, 'husk', .2)
    s.torus((0, .04, .125), .185, .03, 'woodl')
    s.cyl((0, .04, .1), (0, .04, .15), .17, 'aqua', r=.004)
    s.pop()
    s.cap((.06, .11, .27), (.06, .165, .2), .036, 'aqua', .03)
    s.cap((.06, .18, -.01), (.06, .18, .15), .1, 'aqua', .015)
    s.ell((.155, .22, -.01), (.02, .025, .035), 'white')
    s.ell((-.05, .17, -.47), (.22, .27, .075), 'clod')
    s.cap((.05, .18, -.44), (.05, .18, -.3), .028, 'leafv')
    for q in (-1, 1):
        s.ell((.05, .18 + .125 * q, -.265), (.04, .115, .052), 'lettuce', rot('x', 26 * q))
    s.pop()


def i_sack(s):
    """ถุงย่ามขโมย มัดปาก ผักโผล่"""
    s.push((0, 0, 0), FACE)
    for a, b, w, m, x in (((.0, .2), (.04, .54), .11, 'leafv', -.06), ((.05, .18), (.27, .42), .1, 'lettuce', 0), ((-.05, .18), (-.25, .42), .1, 'leafv', 0)):
        leafy(s, a, b, w, m, x, rib=False)
    s.group(.07)
    s.ell((0, 0, -.18), (.3, .35, .27), 'sacking')
    s.ell((0, .03, -.3), (.28, .36, .15), 'sacking')
    s.cap((0, 0, -.02), (0, 0, .12), .2, 'sacking', .1)
    s.end()
    s.cyl((0, 0, .12), (0, 0, .24), .09, 'sacking', .16)
    s.torus((0, 0, .12), .1, .04, 'red')
    s.cap((.12, -.03, .12), (.2, -.12, .0), .026, 'red')
    s.cap((.12, .03, .12), (.2, .08, -.03), .026, 'red')
    s.pop()
