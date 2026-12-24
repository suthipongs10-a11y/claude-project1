"""สร้างไฟล์ภาพทั้งหมดของเกม:  python build.py [ground|world|people|battle|ui|pantry|scenes|river|bandit|farm|wild ...]
ผลลัพธ์ลง ../../assets  (รันหลายหมวดพร้อมกันคนละ process ได้)"""
import json, math, os, sys
import numpy as np
from PIL import Image
from sdf import Scene, rot, S
from pix import render, shadow_img, over, sheet
from mats import hsh, vn, hx, R as RAMP
import props as P
import chars as C

OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets'))
os.makedirs(OUT + '/ui', exist_ok=True)


def trim(im, ax, ay):
    a = im[..., 3] > 0
    if not a.any():
        return None
    ys, xs = np.nonzero(a.any(1))[0], np.nonzero(a.any(0))[0]
    y0, y1, x0, x1 = ys[0], ys[-1] + 1, xs[0], xs[-1] + 1
    return im[y0:y1, x0:x1], ax - x0, ay - y0


class Atlas:
    def __init__(self, name, W):
        self.name, self.W, self.items = name, W, {}

    def add(self, key, im, ax, ay):
        t = trim(im, ax, ay)
        if t:
            self.items[key] = t

    def save(self):
        x = y = rh = 0
        pos = {}
        for k, (im, ox, oy) in sorted(self.items.items(), key=lambda q: (-q[1][0].shape[0], q[0])):
            h, w = im.shape[:2]
            if x + w > self.W:
                x, y, rh = 0, y + rh + 1, 0
            pos[k] = [x, y, w, h, int(ox), int(oy)]
            x += w + 1
            rh = max(rh, h)
        A = np.zeros((y + rh, self.W, 4), np.uint8)
        for k, p in pos.items():
            A[p[1]:p[1] + p[3], p[0]:p[0] + p[2]] = self.items[k][0]
        sheet(Image.fromarray(A), f'{OUT}/{self.name}')
        with open(f'{OUT}/{self.name}.js', 'w') as f:
            f.write(f'(window.ATLAS=window.ATLAS||{{}}).{self.name}={{\n' + ',\n'.join(f'"{k}":{json.dumps(v, separators=(",", ":"))}' for k, v in sorted(pos.items())) + '\n};\n')
        print(self.name, A.shape, len(pos), os.path.getsize(f'{OUT}/{self.name}.webp') // 1024, 'KB')


SWAP = np.array([[0, 1, 0], [1, 0, 0], [0, 0, 1.]])


def xform(sc, M):
    for r in sc.rows:
        A = np.array(r[14:23]).reshape(3, 3).T
        r[14:23] = (M @ A).T.flatten()
        r[23:26] = M @ np.array(r[23:26])
    return sc


BUILD = dict(center=P.center, house=P.house, dock=P.dock, lumber=P.lumber, quarry=P.quarry, training=P.training, kitchen=P.kitchen,
             tower=P.tower, pavilion=P.pavilion, coop=P.coop)
DECOR = dict(lantern=P.d_lantern, flower=P.d_flower, totem=P.d_totem, banner=P.d_banner, fence=P.d_fence)


def world():
    A = Atlas('world', 1024)

    def put(key, mk, both=False, clip=True, shadow=True):
        for v in ((0, 1) if both else (0,)):
            sc = mk()
            if v:
                xform(sc, SWAP)
            i, sh = render(sc, 340, 320, 150, 220, clip=clip)
            k = key + ('~' if v else '')
            A.add(k, i, 150, 220)
            if shadow and clip:
                A.add(k + '_s', shadow_img(sh), 150, 220)
    for k, f in BUILD.items():
        put(k, lambda: f(1), True)
        if k in ('center', 'house'):
            put(k + '2', lambda: f(2), True)
    for k, f in DECOR.items():
        put(k, f, k in ('fence', 'banner'))
    for n in (1, 2, 3):
        put(f'site{n}', lambda: P.scaffold(n))
    from terrain import NAT
    for k, f in NAT.items():
        put(k, f, clip=k != 'reeds')
    put('camp', P.camp)
    put('bridge', P.bridge, clip=False)
    put('bridge0', lambda: P.bridge(True), clip=False)
    put('boat', P.boat)
    put('ruin1', lambda: P.ruin(1))
    put('drift', P.driftwood)
    put('pebble', P.pebbles)
    # ทางดิน 16 แบบตามเพื่อนบ้าน (บิต 1=+x 2=+y 4=-x 8=-y)
    V, U = np.mgrid[0:32, 0:64]
    a, b = (U + .5 - 32) / 32, (V + .5) / 16
    x, y = (a + b) / 2, (b - a) / 2
    for m in range(16):
        cx, cy = x - .5, y - .5
        d = np.hypot(cx, cy) - .3
        for bit, (dx, dy) in ((1, (1, 0)), (2, (0, 1)), (4, (-1, 0)), (8, (0, -1))):
            if m & bit:
                t = np.clip(cx * dx + cy * dy, 0, .6)
                d = np.minimum(d, np.hypot(cx - dx * t, cy - dy * t) - .25)
        ins = (x >= 0) & (y >= 0) & (x < 1) & (y < 1)
        n = vn(U * .23, V * .4, m) - .5
        d = d + n * .13
        t = 3.4 + (vn(U * .3, V * .5, 3) - .5) * 1.6 + np.where(d > -.05, -1, 0)
        t -= (hsh(U // 3, V // 2, m) < .05) * 1.2
        im = np.zeros((32, 64, 4), np.uint8)
        k = ins & (d < 0)
        im[k, :3] = RAMP['dirt'][np.clip(t, 1, 5).astype(int)][k]
        im[k, 3] = 255
        A.add(f'path{m}', im, 32, 16)
    A.save()


def people():
    A = Atlas('people', 1024)
    fw, fh, ax, ay = 84, 84, 40, 66

    def add(key, sc, st, yaw):
        A.add(key, C.frame(sc, st, yaw, fw, fh, ax, ay)[0], ax, ay)
    for job in C.JOBS:
        for look in range(3):
            for d in range(4):
                for an, n in (('idle', 4 if d < 2 else 0), ('walk', 6), ('work', 6 if d < 2 else 0), ('fish', 4)):
                    for f in range(n):
                        add(f'{job}{look}.{an}.{d}.{f}', *C.human(job, look, C.pose_human(an, f, n)), d * 90)
    for nm, fn in (('monkey', C.monkey), ('otter', C.otter), ('deer', C.deer), ('squirrel', C.squirrel)):
        for d in range(4):
            for an, n in (('idle', 4 if d < 2 else 0), ('walk', 6)):
                for f in range(n):
                    add(f'{nm}.{an}.{d}.{f}', *fn(C.bodypose(an, f)), d * 90)
    A.save()


FOES = dict(monkey=(C.monkey, 105), shroom=(C.shroom, 105), toad=(C.toad, 112), crab=(C.crab, 122), golem=(C.golem, 118))
PETS = dict(otter=C.otter, deer=C.deer, squirrel=C.squirrel)


def battle():
    A = Atlas('battle', 2048)
    for job in C.JOBS:
        for look in range(3):
            def go(an, f, p):
                A.add(f'{job}{look}.{an}.{f}', C.frame(*C.human(job, look, p), 0, 230, 190, 100, 150, 100, 20, flip=True)[0], 100, 150)
            for f in range(4):
                p = C.pose_human('bidle', f, 4)
                if job == 'guard': p['wa'] = -38
                if job == 'heal': p['wa'] = -10
                go('idle', f, p)
            for f in range(6):
                go('attack', f, C.pose_attack(job, f))
            go('hurt', 0, dict(lean=-16, al=70, ar=40, blink=True, dx=-.08, wa=-30, tool='weapon', legs=16))
            go('ko', 0, dict(lie=1, al=20, ar=20, blink=True))
    for nm, (fn, sc) in FOES.items():
        W = 420 if nm in ('crab', 'golem') else 240
        for an, n in (('idle', 4), ('attack', 6), ('hurt', 1), ('ko', 1)):
            for f in range(n):
                A.add(f'{nm}.{an}.{f}', C.frame(*fn(C.bodypose(an, f)), 95, W, 300, W // 2, 250, sc, 20)[0], W // 2, 250)
    for nm, fn in PETS.items():
        for an, n in (('idle', 4), ('attack', 6)):
            for f in range(n):
                A.add(f'{nm}.{an}.{f}', C.frame(*fn(C.bodypose(an, f)), -5, 200, 200, 100, 150, 92, 20)[0], 100, 150)
    A.save()


def save_ui(name, im, size=None):
    t = trim(im, 0, 0)[0]
    if size:
        h, w = t.shape[:2]
        b = np.zeros((max(size, h), max(size, w), 4), np.uint8)
        over(b, t, (b.shape[1] - w) // 2, (b.shape[0] - h) // 2)
        t = b
    Image.fromarray(t).save(f'{OUT}/ui/{name}.png', optimize=True)


def icon(name, f, scale=34, size=32, yaw=0, elev=30, post=None):
    s = Scene()
    f(s)
    if yaw:
        xform(s, rot('z', yaw))
    i, _ = render(s, 160, 160, 80, 90, scale, elev=elev, clip=False, dith=0)
    if post:
        post(i)
    save_ui(name, i, size)


def ui():
    def fish(s, m='blue'):
        s.push((0, 0, 0), rot('z', -45) @ rot('y', -18))
        s.ell((0, 0, 0), (.36, .13, .2), m)
        s.ell((.04, .03, -.07), (.28, .12, .13), 'white')
        s.cap((-.3, 0, 0), (-.5, 0, .16), .07, m, .04)
        s.cap((-.3, 0, 0), (-.5, 0, -.14), .07, m, .04)
        s.cap((0, 0, .15), (-.12, 0, .26), .05, m, .02)
        s.ell((.22, .1, .05), .045, 'white')
        s.ell((.23, .13, .05), .028, 'dark')
        s.pop()
    icon('food', fish, 38)
    icon('wood', lambda s: P.logpile(s, 0, 0, 2, .3, .15), 38)

    def stone(s):
        s.box((-.12, .1, .13), (.17, .15, .14), 'stonew', rot('z', 12), r=.03)
        s.box((.22, -.05, .12), (.15, .14, .12), 'stone', rot('z', -14), r=.03)
        s.box((.03, 0, .36), (.15, .13, .11), 'stone', rot('z', 30), r=.03)
    icon('stone', stone, 38)

    def coin(s):
        s.push((0, 0, 0), rot('z', 45) @ rot('y', 72))
        s.cyl((0, 0, -.05), (0, 0, .05), .32, 'gold', r=.02)
        s.torus((0, 0, .06), .26, .03, 'gold')
        s.box((0, 0, .06), (.09, .09, .03), 'dirt')
        s.pop()
    icon('coin', coin, 40)

    def core(s):
        s.cap((0, 0, 0), (0, 0, .42), .24, 'glowE', .02)
        s.torus((0, 0, -.08), .2, .04, 'gold')
    icon('core', core, 40)

    def meal(s):
        s.cyl((0, 0, 0), (0, 0, .22), .18, 'woodl', .33)
        s.ell((0, 0, .22), (.29, .29, .12), 'cream')
        s.ell((.1, .06, .33), (.12, .08, .06), 'crab')
        s.ell((-.1, .08, .32), (.08, .08, .05), 'leafy')
        s.ell((-.02, -.12, .33), (.07, .07, .05), 'gold')
    icon('meal', meal, 38)

    def hammer(s):
        s.push((0, 0, 0), rot('z', 45) @ rot('x', -38))
        s.cap((0, 0, -.42), (0, 0, .2), .06, 'woodl')
        s.box((0, 0, .26), (.13, .3, .13), 'rock', r=.03)
        s.box((0, 0, .26), (.14, .07, .14), 'gold', r=.01)
        s.pop()
    icon('hammer', hammer, 38, yaw=0)

    def shield(s):
        s.push((0, 0, 0), rot('z', 45) @ rot('y', 62))
        s.cyl((0, 0, -.05), (0, 0, .05), .36, 'blue', r=.03)
        s.torus((0, 0, .03), .35, .06, 'metal')
        s.ell((0, 0, .06), (.13, .13, .1), 'gold')
        s.pop()
    icon('guard', shield, 36)

    def spear(s):
        s.push((0, 0, 0), rot('z', 45) @ rot('x', -45))
        s.cap((0, 0, -.55), (0, 0, .2), .055, 'woodl')
        s.cap((0, 0, .22), (0, 0, .6), .14, 'metal', .01)
        s.torus((0, 0, .24), .07, .035, 'red')
        s.pop()
    icon('spear', spear, 32)

    def rush(s):
        for q in (-1, 1):
            s.push((.05 * q, 0, 0), rot('z', 45) @ rot('x', 45 * q))
            s.cap((0, 0, -.44), (0, 0, -.2), .06, 'woodd')
            s.cap((0, -.14, -.2), (0, .14, -.2), .055, 'gold')
            s.cap((0, 0, -.16), (0, 0, .46), .09, 'metal', .03)
            s.pop()
    icon('rush', rush, 36)

    def skill(s):
        s.push((0, 0, 0), rot('z', 45) @ rot('y', 80))
        for i in range(5):
            a = i * 1.2566
            s.cap((0, 0, 0), (math.cos(a + math.pi) * .4, math.sin(a) * .4, 0), .17, 'gold', .03)
        s.pop()
    icon('skill', skill, 38)

    def heart(s):
        s.push((0, 0, 0), rot('z', 45))
        for q in (-1, 1):
            s.cap((0, .15 * q, .12), (0, 0, -.24), .19, 'red', .05)
        s.pop()
    icon('hp', heart, 38)

    def mapi(s):
        s.push((0, 0, 0), rot('z', 0))
        s.box((0, 0, 0), (.4, .34, .02), 'cream')
        s.cyl((-.4, -.34, .02), (-.4, .34, .02), .06, 'sand')
        s.cyl((.4, -.34, .02), (.4, .34, .02), .06, 'sand')
        for i in range(4):
            s.ell((-.22 + i * .12, .16 - i * .1, .03), (.04, .04, .01), 'red')
        s.cap((.2, -.16, .05), (.2, -.16, .3), .03, 'woodd')
        s.box((.28, -.16, .24), (.09, .01, .07), 'red')
        s.pop()
    icon('map', mapi, 38)

    def egg(s):
        s.ell((0, 0, .2), (.26, .26, .34), 'glowE')
        for a, z in ((.2, .1), (1.2, .3), (.9, .02), (2, .2)):
            s.ell((math.cos(a) * .24, math.sin(a) * .24, z + .06), .06, 'gold')
        s.torus((0, 0, -.06), .24, .07, 'thatchT')
    icon('pet', egg, 38)

    def tent(s):
        s.ell((0, 0, .1), .3, 'fur')
        s.ell((.12, .12, .1), (.2, .2, .22), 'dirt')
    icon('eye', lambda s: (s.push((0, 0, 0), rot('z', 45)), s.ell((0, 0, 0), (.1, .4, .24), 'cream'), s.ell((.07, 0, 0), .16, 'teal'), s.ell((.18, 0, 0), .08, 'dark'), s.pop()), 40)
    icon('poison', lambda s: (s.cap((0, 0, 0), (0, 0, .4), .24, 'purple', .02), s.ell((.18, .1, .0), .07, 'pink')), 38)
    icon('charm', lambda s: (s.box((0, 0, 0), (.02, .02, .4), 'woodl', r=.01), s.push((0, 0, .1), rot('z', 45)), s.box((0, 0, .1), (.02, .26, .2), 'red'), s.box((.03, 0, .1), (.02, .1, .1), 'gold', rot('x', 45)), s.pop()), 36)

    def wait(s):
        s.push((0, 0, 0), rot('z', 45))
        for z in (-.36, .36):
            s.cyl((0, 0, z - .04), (0, 0, z + .04), .26, 'wood', r=.02)
        s.cap((0, 0, -.2), (0, 0, 0), .19, 'cream', .04)
        s.cap((0, 0, 0), (0, 0, .2), .04, 'cream', .19)
        s.pop()
    icon('time', wait, 34)
    for k, f in {**BUILD, **DECOR}.items():
        i, _ = render(f(), 340, 320, 150, 220)
        save_ui('b_' + k, i)
    i, _ = render(P.center(2), 340, 320, 150, 220)
    save_ui('b_center2', i)
    # ภาพหน้า
    for job in C.JOBS:
        for look in range(3):
            i, _ = C.frame(*C.human(job, look, dict(al=10, ar=10)), 28, 96, 96, 46, 142, 138, 12)
            Image.fromarray(i).save(f'{OUT}/ui/f_{job}{look}.png', optimize=True)
    for nm, (fn, sc) in FOES.items():
        W = 420
        k = {'crab': .5, 'golem': .52}.get(nm, .95)
        i, _ = C.frame(*fn(C.bodypose('idle', 0)), 62, W, W, W // 2, 330, 100 * k, 16)
        save_ui('f_' + nm, i, 72)
    for nm, fn in PETS.items():
        i, _ = C.frame(*fn(C.bodypose('idle', 0)), 30, 260, 260, 130, 200, 100, 16)
        save_ui('f_' + nm, i, 96)
    # กรอบ 9-slice
    def panel(name, W, face, lineD, frame, hi, n=16, tex=0):
        im = np.zeros((48, 48, 4), np.uint8)
        V, U = np.mgrid[0:48, 0:48]
        d = np.minimum(np.minimum(U, 47 - U), np.minimum(V, 47 - V))
        cor = np.minimum(U, 47 - U) + np.minimum(V, 47 - V)
        c = np.array(face, int)[None, None].repeat(48, 0).repeat(48, 1)
        ins = cor >= 3
        def s(m, col): c[m] = col
        s(d < 6, frame)
        s((d < 6) & (V < 24) & (d >= 1) & (d < 3), hi)
        s((d == 5) | (d == 0) | (cor == 3), lineD)
        im[..., :3] = c
        im[ins, 3] = 255
        for (y, x) in ((3, 3), (3, 43), (43, 3), (43, 43)):
            im[y:y + 2, x:x + 2] = (250, 214, 92, 255)
        Image.fromarray(im).save(f'{OUT}/ui/{name}.png', optimize=True)
    panel('panel', 48, (246, 232, 200), (59, 32, 40), (168, 106, 57), (203, 144, 72))
    panel('panelw', 48, (92, 50, 48), (42, 26, 36), (131, 73, 47), (168, 106, 57))
    pantry()
    print('ui', len(os.listdir(OUT + '/ui')))


def steam(*puffs):
    """ไอน้ำอุ่น: เส้นพลิ้วสองพิกเซล ขอบเทาฟ้าบาง (x, y ฐาน, สูง, เฟส)"""
    def f(im):
        for x, y, h, p in puffs:
            pts = [(x + int(round(math.sin(j * .75 + p) * 1.3)), y - j) for j in range(h)]
            for X, Y in pts:
                for d in (-1, 2):
                    if not im[Y, X + d, 3]:
                        im[Y, X + d] = (134, 158, 160, 255)
            X, Y = pts[-1]
            im[Y - 1, X:X + 2] = (134, 158, 160, 255)
            for X, Y in pts:
                im[Y, X:X + 2] = (250, 253, 244, 255)
    return f


def paw(im, x=75, y=84):
    """รอยอุ้งเท้าสัตว์เลี้ยงประทับบนคุกกี้"""
    for j, r in enumerate(('....##.##....', '...###.###...', '...###.###...', '##..##.##..##', '###.......###', '###..###..###', '.##.#####.##.', '...#######...',
                           '...#######...', '....##.##....')):
        for i, c in enumerate(r):
            if c == '#':
                im[y + j, x + i, :3] = (112, 58, 50) if j in (0, 4) else (82, 38, 44)


def pantry():
    """ไอคอนวัตถุดิบ และจานอาหาร ชื่อไฟล์ตรงกับชื่อของใน js/rules.js"""
    icon('egg', P.i_egg, 36)
    icon('herb', P.i_herb, 33)
    icon('spice', P.i_spice, 36)
    icon('shell', P.i_shell, 36.5)
    icon('soup', P.d_soup, 36, post=steam((74, 83, 7, 0), (84, 82, 9, 2)))
    icon('clam', P.d_shell, 34)
    icon('curry', P.d_curry, 33)
    icon('custard', P.d_custard, 38)
    icon('treat', P.d_treat, 33, post=paw)


TORCH = {4: (250, 700), 5: (560, 830), 6: (240, 785)}               # คบไฟในฉากกลางคืน (x ที่พื้น y ราว 335)


def scenes(part='all'):
    W, H = 1000, 560
    V, U = np.mgrid[0:H, 0:W]
    r = np.random.RandomState(3)
    SC = 100.
    cache = {}
    PAD, up = 440, None                                        # ฟ้าต่อขึ้นไปเหนือฉากกลางคืน สำหรับจอตั้ง

    def sp(k):
        if k not in cache:
            f = {'t1': lambda: P.tree(1, big=1.5), 't2': lambda: P.tree(2, 'leafB', 1.7), 'tp': lambda: P.tree(5, 'leafP', 1.5), 'bam': lambda: P.bamboo(1), 'bam2': lambda: P.bamboo(4),
                 'bush': lambda: P.bush(1, 'leafA', 'pink'), 'bush2': lambda: P.bush(3, 'leafB'), 'rock': lambda: P.rock(3, 1.5), 'reeds': lambda: P.reeds(2), 'ruin1': lambda: P.ruin(1), 'ruin2': lambda: P.ruin(2), 'lan': P.d_lantern, 'palm': P.palm}[k]()
            cache[k] = render(f, 460, 460, 230, 360, SC * 1.15, elev=20, clip=k != 'reeds')
        return cache[k]

    def put(b, k, x, y, tint=None, a=0.):
        i, sh = sp(k)
        i = i.copy()
        if tint is not None:
            i[..., :3] = np.clip(i[..., :3] * (1 - a) + np.array(tint) * a, 0, 255)
        elif True:
            over(b, shadow_img(sh), x - 230, y - 360)
        over(b, i, x - 230, y - 360)
        if up is not None:
            over(up, i, x - 230, y - 360 + PAD)

    def bands(cols, y0, y1):
        t = np.clip((V - y0) / (y1 - y0), 0, .999) * (len(cols) - 1)
        i = np.floor(t).astype(int)
        f = t - i
        bay = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.
        i = np.minimum(i + (f > bay[V % 4, U % 4] * .5 + .25), len(cols) - 1)
        return np.array(cols, np.uint8)[i]

    def ridge(b, y, amp, col, seed, fr=.006):
        h = y - (vn(U[0] * fr, seed) * amp + vn(U[0] * fr * 4, seed + 3) * amp * .3)
        m = V > h[None]
        b[m, :3] = col
        b[m & (V < h[None] + 3), :3] = np.clip(np.array(col) + 22, 0, 255)

    def grass(b, y0, ramp, base=2.6):
        d = (V - y0) / (H - y0)
        X, Y = U * .012, V * .035
        t = base + (vn(X * 1.2, Y * 1.2, 1) - .5) * 2.4 + (vn(X * 4, Y * 4, 2) - .5) * 1.5 + d * .5
        cw, ch = 13, 7
        cy = V // ch
        cx = (U + (cy % 2) * 6) // cw
        px = (U + (cy % 2) * 6) % cw - 5 - np.floor(hsh(cx, cy, 2) * 3)
        py = V % ch - 1
        tf = ((py <= 3) & (np.abs(np.abs(px) - (3 - py)) < .5)) | ((py == 4) & (np.abs(px) <= 1))
        on = hsh(cx, cy, 1) < .3
        t = np.floor(t) + np.where(on & tf, np.where(hsh(cx, cy, 5) < .5, 1, -1), 0)
        m = V >= y0 + (vn(U * .05, 5.) - .5) * 10
        b[m, :3] = np.array(ramp, np.uint8)[np.clip(t, 0, len(ramp) - 1).astype(int)][m]
        b[m, 3] = 255

    def water(b, y0, y1, ramp, wob=8):
        e0 = y0 + (vn(U * .02, 1.) - .5) * wob
        e1 = y1 + (vn(U * .017, 9.) - .5) * wob * 2.4
        m = (V >= e0) & (V < e1)
        t = 1.4 + (V - y0) / max(1, y1 - y0) * 1.6 + (vn(U * .018, V * .3, 2.) - .5) * 3.2
        b[m, :3] = np.array(ramp, np.uint8)[np.clip(t, 0, len(ramp) - 1).astype(int)][m]
        k = m & (V > e1 - 4)
        b[k, :3] = ramp[-1]

    def dirt(b, cy, ry, rx, ramp, base=2.6):
        q = ((U - W / 2) / rx) ** 2 + ((V - cy) / ry) ** 2 + (vn(U * .05, V * .12, 3) - .5) * .35
        t = base + (vn(U * .03, V * .1, 8) - .5) * 2 + (vn(U * .15, V * .4, 4) - .5) * 1.3 - np.clip(q - .8, 0, 1) * 3
        m = q < 1
        b[m, :3] = np.array(ramp, np.uint8)[np.clip(t, 0, len(ramp) - 1).astype(int)][m]
    G = hx('2f5a38 40743a 548a3e 6a9f45 82b34c 9cc65a b9d870')
    WT = hx('176078 1f7a8c 2b959e 45b1ae 70cbbd c6efdc')

    def save(b, n):
        sheet(Image.fromarray(b[..., :3]).quantize(200, dither=0), f'{OUT}/scene{n}')
        if up is not None:
            sheet(Image.fromarray(up[..., :3]).quantize(96, dither=0), f'{OUT}/sky{n}')
    def day():
        # 0 ชายน้ำ
        b = np.zeros((H, W, 4), np.uint8); b[..., 3] = 255
        b[..., :3] = bands(hx('7cc4d8 9ad6dc bfe6dc e2f1d8 f6f3d4'), 0, 190)
        for i in range(7):
            x, y, q = r.randint(0, W), r.randint(15, 90), r.randint(30, 70)
            for j in range(5):
                m = ((U - x - (j - 2) * q * .4) / (q * .35)) ** 2 + ((V - y + abs(j - 2) * -3) / (q * .17)) ** 2 < 1
                b[m, :3] = (244, 250, 238)
        ridge(b, 170, 90, (134, 184, 178), 1); ridge(b, 195, 70, (98, 158, 144), 5, .009)
        for i in range(26):
            put(b, r.choice(['t1', 't2', 't2', 'bam']), int(i * 42 + r.randint(-12, 12)), 238 + r.randint(-6, 6), (108, 168, 150), .42)
        grass(b, 232, G, 1.8)
        water(b, 244, 292, WT)
        grass(b, 296, G)
        dirt(b, 415, 92, 440, hx('6a9f45 9d8156 b98f5c cdaa72 dcc088'))
        for x, y, k in ((35, 330, 't1'), (965, 335, 't2'), (128, 318, 'reeds'), (330, 306, 'reeds'), (700, 308, 'reeds'), (860, 318, 'bush'), (222, 318, 'rock'), (560, 306, 'bush2')):
            put(b, k, x, y)
        for x, y, k in ((20, 548, 'bush'), (150, 562, 'reeds'), (870, 566, 'bush2'), (985, 552, 'rock')):
            put(b, k, x, y)
        save(b, 0)
        # 1 ป่าไผ่
        b[..., :3] = bands(hx('244a44 2f6050 45805a 74a860 b4cf74'), 0, 230)
        for k in range(3):
            for i in range(20):
                put(b, r.choice(['bam', 'bam2']), int(i * 54 + r.randint(-20, 20)), 214 + k * 24 + r.randint(-6, 6), [(120, 176, 110), (72, 128, 86), (40, 88, 70)][k], [.72, .5, .25][k])
        for i in range(6):                                       # ลำแสง
            x0 = 60 + i * 170
            m = (np.abs(U - x0 - (V * .55)) < 14 + V * .06) & (V < 330)
            b[m, :3] = np.clip(b[m, :3] * .82 + np.array((250, 240, 150)) * .18, 0, 255)
        G1 = hx('1f4a38 2c5e3c 3c7440 508944 6c9f48 8cb552')
        grass(b, 262, G1, 2.2)
        dirt(b, 415, 96, 450, hx('3c7440 74603c 92774a ab9058 c2a868'))
        for x, y, k in ((30, 330, 'bam'), (90, 320, 'bam2'), (960, 335, 'bam'), (890, 318, 'bam2'), (200, 300, 'rock'), (770, 300, 'bush2'), (470, 290, 'bush2'), (330, 296, 'ruin2')):
            put(b, k, x, y)
        for x, y, k in ((10, 566, 'bush2'), (990, 566, 'bush2'), (900, 572, 'rock')):
            put(b, k, x, y)
        save(b, 1)
        # 2 สะพานเก่ายามเย็น
        b[..., :3] = bands(hx('5a4a86 9a5c8e d87a7c f4a56c fcd07c fdebaa'), 0, 200)
        m = (U - 640) ** 2 + (V - 132) ** 2 < 46 ** 2
        b[m, :3] = (255, 244, 196)
        ridge(b, 185, 90, (150, 94, 128), 2); ridge(b, 208, 60, (104, 76, 116), 8, .01)
        for x, k in ((-10, 't2'), (70, 't1'), (150, 'bam'), (205, 'bush2'), (290, 'bush2'), (900, 'bam'), (965, 't2'), (840, 'bush2'), (1010, 't1'), (400, 'bush2'), (560, 'bush2'), (800, 'bush2')):
            put(b, k, x, 236, (104, 70, 112), .66)
        water(b, 226, 560, hx('3c3f74 5a5088 8a6494 c67c88 eea47c fcdc9c'), 4)
        # ลานหินสะพาน
        yy = (V - 300) / 200.
        m = (V > 300 + (vn(U * .04, 2.) - .5) * 8) & (V < 512 + (vn(U * .05, 6.) - .5) * 8)
        row = np.floor((V - 300) / 26)
        u = (U + row * 37) / 74
        fr, fu = ((V - 300) / 26) - row, u - np.floor(u)
        t = 3.2 + (hsh(row, np.floor(u), 2) - .5) * 1.8 + (vn(U * .09, V * .2, 1) - .5) * 1.2
        t = np.where((fr < .1) | (fu < .04), 1, np.where((fr > .88), t + .8, t))
        RK = np.array(hx('3f3550 5e5068 7d6a78 9b8486 b9a08e d8c09a'), np.uint8)
        b[m, :3] = RK[np.clip(t, 0, 5).astype(int)][m]
        e = (V >= 512) & (V < 548)
        t2 = 1.6 + (hsh(np.floor((U + (V > 530) * 40) / 80), V > 530, 3) - .5) * 1.4
        b[e, :3] = RK[np.clip(t2, 0, 5).astype(int)][e]
        b[(V == 512) | (V == 530) | (e & ((U + (V > 530) * 40) % 80 < 2)), :3] = (46, 36, 62)
        mo = m & (vn(U * .03, V * .09, 12) > .66)
        b[mo, :3] = np.array(hx('3a6248 548052 7a9c58'), np.uint8)[np.clip((t[mo] - 1.5), 0, 2).astype(int)]
        for x in (60, 270, 730, 940):
            put(b, 'lan', x, 318)
        put(b, 'ruin1', 500, 306); put(b, 'bush2', 590, 302)
        save(b, 2)
        # 3 ซากโบราณ
        b[..., :3] = bands(hx('0e1c34 12304a 184a5e 23676e 3a8a80'), 0, 260)
        for k in range(2):
            for i in range(9):
                x = 30 + i * 118 + k * 60
                w = 24 + k * 8
                m = (np.abs(U - x) < w) & (V < 280)
                sh = 1 - np.abs(U - x + 6) / w * .5
                c = np.array(((36, 84, 98), (28, 62, 80))[k])
                b[m, :3] = np.clip(c[None] * sh[m][:, None] * (1 - .25 * (((V[m] // 30) % 2 == 0) & (V[m] % 30 < 3)))[:, None], 0, 255)
                g = (np.abs(U - x) < 5) & (np.abs((V % 90) - 45) < 12) & (V < 270)
                b[g, :3] = (98, 220, 190) if k else (70, 160, 150)
        row = np.floor(np.sqrt(np.maximum(V - 262, 0) / 298.) * 9)
        fr = np.sqrt(np.maximum(V - 262, 0) / 298.) * 9 - row
        u = ((U - W / 2) / (.7 + (V - 262) / 298. * .5) + row * 45) / 92 + 50
        fu = u - np.floor(u)
        t = 2.4 + (hsh(row, np.floor(u), 2) - .5) * 1.8 + (vn(U * .07, V * .2, 1) - .5) * 1.4
        t = np.where((fr < .08) | (fu < .03), .3, t)
        ST = np.array(hx('0f2438 1c3c4e 2a5462 3c6c74 558788 7aa59c'), np.uint8)
        m = V > 262
        b[m, :3] = ST[np.clip(t, 0, 5).astype(int)][m]
        q = ((U - W / 2) / 150.) ** 2 + ((V - 405) / 46.) ** 2    # ตราเรืองแสงกลางลาน
        b[(np.abs(q - 1) < .06) | (np.abs(q - .55) < .05), :3] = (98, 220, 190)
        for x, y, k in ((60, 320, 'ruin1'), (190, 300, 'ruin2'), (420, 292, 'rock'), (610, 292, 'ruin2'), (820, 300, 'ruin1'), (950, 322, 'ruin1')):
            put(b, k, x, y, (26, 74, 92), .28)
        for i in range(46):
            x, y = r.randint(0, W), r.randint(30, 300)
            b[y:y + 2, x:x + 2, :3] = (190, 255, 214)
        save(b, 3)

    # ---- คืนเฝ้ายาม: สามฉากกลางคืน  แสงคบไฟวาดสดในเกมที่ตำแหน่งเดียวกับ GLOW ใน js/battle.js
    NG = hx('0f2036 152b40 1c384a 264856 335c5e 477263')
    ND = hx('152b40 262f48 3a3a52 4f4a5c 685c68 85767a')
    NW = hx('0e1a42 14285a 1d3f74 2f6590 5f9cb0 cfe8e6')
    SH = (20, 28, 70)

    def above(moon):
        nonlocal up
        q = np.random.RandomState(21)
        y, x = np.mgrid[0:PAD, 0:W]
        up = np.zeros((PAD, W, 4), np.uint8)
        up[..., 3] = 255
        t = np.clip(y / (PAD - 1.) * 2, 0, 1.999)
        k = np.floor(t + (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.)[y % 4, x % 4]).astype(int)
        up[..., :3] = np.array(hx('070a24 090d2a 0b1030'), np.uint8)[np.clip(k, 0, 2)]
        c = vn(x * .006 + y * .004, y * .03, 12) + (vn(x * .03, y * .12, 14) - .5) * .3 - np.clip(np.abs(y - PAD * .6) / PAD - .3, 0, 1)
        up[c > .66, :3] = (16, 24, 62)
        up[c > .74, :3] = (22, 32, 78)
        for i in range(120):
            a, e = q.randint(0, W - 2), q.randint(4, PAD - 4)
            up[e:e + 1 + (i % 6 == 0), a:a + 1 + (i % 6 == 0), :3] = [(236, 242, 255), (150, 174, 224), (255, 232, 190)][i % 3]
        d = np.hypot(x - moon[0], y - PAD - moon[1])
        for r0, a in ((74, .1), (56, .16), (42, .22)):
            up[d < r0, :3] = np.clip(up[d < r0, :3] * (1 - a) + np.array((196, 214, 255)) * a, 0, 255)

    def dusk(b, moon):
        above(moon)
        q = np.random.RandomState(9)
        b[..., :3] = bands(hx('0b1030 121a44 1c2a5c 2b4076 41608e'), 0, 230)
        for i in range(90):
            x, y = q.randint(0, W - 2), int(q.randint(0, 200) * q.rand() ** .5)
            b[y:y + 1 + (i % 5 == 0), x:x + 1 + (i % 5 == 0), :3] = [(236, 242, 255), (160, 184, 232), (255, 232, 190)][i % 3]
        d = np.hypot(U - moon[0], V - moon[1])
        for k, c in ((74, .1), (56, .16), (42, .22)):
            b[d < k, :3] = np.clip(b[d < k, :3] * (1 - c) + np.array((196, 214, 255)) * c, 0, 255)
        b[d < 28, :3] = (240, 238, 214)
        b[(d < 28) & (np.hypot(U - moon[0] + 9, V - moon[1] + 6) > 27), :3] = (208, 206, 206)
        for x, y, k in ((-8, 6, 5), (9, -9, 4), (6, 11, 6)):
            b[np.hypot(U - moon[0] - x, V - moon[1] - y) < k, :3] = (214, 212, 200)

    def big(b, f, x, y, sc, tint=.42, n=620, top=999):              # top = เหนือเส้นนี้ไม่นับเป็นไฟ (หลังคาสีอ่อน)
        i, sh = render(f, n, n, n // 2, n * 3 // 4, sc, elev=20)
        lit = (i[..., 0] >= 250) & (i[..., 0].astype(int) - i[..., 2] >= 80)              # โคม หน้าต่าง และไฟไม่หม่นตามกลางคืน
        lit[:max(0, n * 3 // 4 - top)] = False
        i[~lit, :3] = np.clip(i[~lit, :3] * (1 - tint) + np.array(SH) * tint, 0, 255)
        over(b, shadow_img(sh), x - n // 2, y - n * 3 // 4)
        over(b, i, x - n // 2, y - n * 3 // 4)
        if up is not None:
            over(up, i, x - n // 2, y - n * 3 // 4 + PAD)

    def nights():
        # 4 ทางสะพาน: ลำธาร สะพานไม้ และป่ามืดฝั่งโน้น
        b = np.zeros((H, W, 4), np.uint8); b[..., 3] = 255
        dusk(b, (690, 74))
        ridge(b, 168, 80, (28, 44, 92), 3); ridge(b, 200, 60, (20, 32, 72), 6, .009)
        for x, k in ((-30, 't2'), (28, 't1'), (92, 't2'), (150, 'bam'), (196, 't1'), (258, 'bam2'), (310, 'bush2'), (372, 'bush'), (440, 'bush2'), (505, 'bam'), (566, 'bush2'), (640, 'bush'), (712, 'bush2'), (775, 'bam2'), (838, 't2'), (900, 't1'), (962, 't2'), (1024, 't1')):
            put(b, k, x, 232 + x * 7 % 11, (14, 26, 62), .74)
        water(b, 226, 300, NW)
        for i in range(16):                                    # เงาจันทร์บนน้ำ
            y = 238 + i * 4
            w = 10 + (i * 7) % 23
            b[y:y + 2, 690 - w + (i % 3) * 5:690 + w - (i % 2) * 6, :3] = (206, 220, 230) if i % 2 else (120, 160, 190)
        grass(b, 304, NG)
        dirt(b, 415, 92, 440, ND)
        big(b, P.bridge(), 830, 322, 150, .4, top=0)
        for x, y, k in ((40, 336, 't2'), (150, 322, 'reeds'), (520, 312, 'reeds'), (610, 316, 'bush2'), (380, 316, 'rock'), (985, 340, 't1')):
            put(b, k, x, y, SH, .5)
        for x, y, k in ((20, 560, 'bush2'), (985, 566, 'reeds')):
            put(b, k, x, y, SH, .55)
        for x in TORCH[4]:
            big(b, P.torch(), x, 334, 125, .3)
        save(b, 4)
        # 5 ทางช่องเขา: ผาสองข้างกับช่องมืดตรงกลาง
        dusk(b, (250, 62))
        ridge(b, 150, 70, (30, 46, 94), 11)
        cx = np.abs(U - 700 + (vn(V * .03, 4.) - .5) * 40)
        top = 96 + (vn(U * .02, 2.) - .5) * 80 + (vn(U * .09, 7.) - .5) * 26
        gap = 46 + np.clip(V - 120, 0, 400) * .16
        rock = (V > top) & (V < 318)
        t = 2.6 + (vn(U * .035 + V * .012, V * .09, 5) - .5) * 4.2 + (vn(U * .12, V * .3, 8) - .5) * 1.6 - (V - top) / 230 * 1.2
        t = np.where(((V + (vn(U * .03, 3.) - .5) * 34) % 58) < 4, t - 1.4, t)
        RK = np.array(hx('141a3c 1e2550 2c3464 40467a 5a5c8c 7c7ca6'), np.uint8)
        b[rock, :3] = RK[np.clip(t, 0, 5).astype(int)][rock]
        b[rock & (V < top + 5), :3] = (70, 104, 112)
        b[rock & (cx < gap + 10), :3] = (22, 26, 60)
        b[rock & (cx < gap), :3] = (8, 10, 30)
        grass(b, 296, NG, 2.2)
        dirt(b, 415, 96, 450, ND)
        for x, y, k in ((60, 326, 'bam'), (130, 318, 'bam2'), (965, 332, 't2'), (250, 312, 'rock'), (880, 316, 'rock'), (430, 306, 'bush2')):
            put(b, k, x, y, SH, .5)
        for x, y, k in ((12, 566, 'rock'), (990, 566, 'bush2')):
            put(b, k, x, y, SH, .55)
        for x in TORCH[5]:
            big(b, P.torch(), x, 336, 125, .3)
        save(b, 5)
        # 6 หน้าศูนย์เผ่า: ศึกสุดท้ายของคืน
        dusk(b, (850, 40))
        ridge(b, 170, 80, (28, 44, 92), 15); ridge(b, 205, 56, (20, 32, 72), 4, .01)
        for i in range(12):
            if not 3 < i < 5 and i not in (9, 10):                # เว้นช่องให้เห็นฟ้ากับพระจันทร์
                put(b, ('t1', 't2', 'tp')[i % 3], i * 92 - 10, 246, (16, 28, 66), .72)
        grass(b, 268, NG)
        dirt(b, 415, 98, 460, ND)
        big(b, P.house(), 150, 318, 92, .34, top=66)
        big(b, P.house(2), 880, 320, 92, .34, top=66)
        big(b, P.center(2), 510, 322, 92, .28, 900)
        for x, y, k in ((325, 330, 'lan'), (700, 330, 'lan')):
            big(b, P.d_lantern(), x, y, 105, .3)
        for x, y, k in ((15, 562, 'bush'), (985, 562, 'bush2')):
            put(b, k, x, y, SH, .55)
        for x in TORCH[6]:
            big(b, P.torch(), x, 338, 125, .3)
        save(b, 6)
    if part != 'night':
        day()
    nights()
    print('scenes ok')


def ground():
    import terrain as T
    g, ent = T.main(OUT)
    fr = [T.waterfall(f) for f in range(6)]
    im = np.hstack([f[0] for f in fr])
    sheet(Image.fromarray(im), OUT + '/falls')
    with open(OUT + '/map.js', 'w') as f:
        f.write('window.MAPDATA=' + json.dumps(dict(w=T.W, h=T.H, ox=T.OX, oy=T.OY, kz=round(T.KZ, 3), falls=[fr[0][1], fr[0][2], 150, 220, 6], grid=g,
                                                   ents=[[k, round(x, 2), round(y, 2)] for k, x, y in ent]), ensure_ascii=False).replace('], [', '],\n[') + ';\n')
    print('ground ok')


def river():
    """กระทงและของลอยน้ำของระบบเพื่อนบ้าน พร้อมไอคอน"""
    A = Atlas('river', 256)
    for k in (None, 'food', 'wood', 'stone'):
        i, _ = render(P.krathong(k), 160, 140, 80, 90, clip=True)
        A.add('krathong' if k is None else 'float_' + k, i, 80, 90)
    for an in ('idle', 'walk'):                                # เป็ดในเล้า  ~ = หันซ้าย
        for m in (0, 1):
            for f in range(4):
                A.add(f'duck.{an}{"~" * m}.{f}', C.duck_frame(an, f, bool(m))[0], 32, 48)
    A.save()
    icon('krathong', lambda s: P.krathong(None, s), 42)


def sit(sc, soil, soft=(), prints=(), W=340, H=320, ax=150, ay=220):
    """เรนเดอร์ของที่มีลานดินให้กลืนกับหญ้า: ไม่มีเส้นขอบรอบดิน ขอบแหว่งไม่เรียบแบบทางเดิน
    soil = วัสดุดิน  soft = กอหญ้า (ไม่ตีเส้นขอบเช่นกัน)  prints = จุดรอยเท้านับจากจุดยึด -> (ภาพ, เงา)"""
    from sdf import trace
    from pix import shade
    G, v = trace(sc, W, H, ax, ay)
    i, sh = shade(G, v, sc.mats)
    hit = G[..., 0] > 0
    m = np.array(sc.mats, object)[G[..., 1].astype(int)]
    gnd, grass = hit & np.isin(m, soil), hit & np.isin(m, soft)
    near = lambda q: np.logical_or.reduce([np.roll(q, d, (0, 1)) for d in ((0, 1), (0, -1), (1, 0), (-1, 0))])
    i[~hit & ~near(hit & ~gnd & ~grass)] = 0
    y, x = np.mgrid[0:H, 0:W]
    n = vn(x * .16, y * .3, 5)
    for k in range(5):                                         # แทะขอบเข้าไปตามลายนอยส์
        e = gnd & near(~gnd & (i[..., 3] == 0)) & (n > .3 + k * .1)
        i[e], gnd = 0, gnd & ~e
    e = gnd & near(i[..., 3] == 0)
    i[e, :3] = np.where((n[e] > .45)[:, None], RAMP['dirt'][3], RAMP['dirt'][2])
    for px, py in prints:
        for b, row in enumerate(('.o.o.', 'o...o', '.ooo.', '.ooo.')):
            for a, c in enumerate(row):
                if c == 'o' and gnd[ay + py + b, ax + px + a]:
                    i[ay + py + b, ax + px + a, :3] = RAMP['dirt'][1]
    return i, shadow_img(sh & (i[..., 3] == 0))


def bandit():
    """โจรอีเห็นขโมยผัก: ท่าในหมู่บ้าน (เลขสองตัว = ทิศ.เฟรม) ท่าต่อสู้ (เลขเดียว) ซุ้มโพรง และภาพหน้า
    civet = แบกย่ามของขโมย  civet0 = มือเปล่า ยังไม่ได้ของ"""
    A = Atlas('bandit', 1024)
    for nm, bare in (('civet', False), ('civet0', True)):
        for d in range(4):
            for an, n in (('idle', 4 if d < 2 else 0), ('walk', 6)):
                for f in range(n):
                    A.add(f'{nm}.{an}.{d}.{f}', C.frame(*C.civet(C.civetpose(an, f, True, d, bare)), d * 90, 84, 84, 40, 66)[0], 40, 66)
        for an, n in (('idle', 4), ('attack', 6), ('hurt', 1), ('ko', 1), ('pack', 4), ('run', 6)):
            for f in range(n):
                A.add(f'{nm}.{an}.{f}', C.frame(*C.civet(C.civetpose(an, f, bare=bare)), {'run': -62, 'pack': 58}.get(an, 95), 240, 300, 120, 250, 105, 20)[0], 120, 250)
    i, sh = sit(P.den(), ('yard',), ('tuft',), ((3, 5), (-7, 10), (0, 17), (-12, 21)))
    A.add('den', i, 150, 220)
    A.add('den_s', sh, 150, 220)
    A.save()
    i, _ = C.frame(*C.civet(C.civetpose('idle', 0, True)), 62, 420, 420, 210, 330, 95, 16)
    save_ui('f_civet', i, 72)



WILD = dict(heron=(C.heron, 108, (.02, .92)), pango=(C.pango, 112, (.16, .55)), bat=(C.bat, 104, (.06, .85)))      # ฟังก์ชัน ขนาด จุดกลางหน้า (x, z)


def wild():
    """ศัตรูด่านเข้ม: ท่าต่อสู้ ภาพหน้า และไอคอนลักษณะพิเศษ"""
    A = Atlas('wild', 1024)
    for nm, (fn, sc, _) in WILD.items():
        for an, n in (('idle', 4), ('attack', 6), ('hurt', 1), ('ko', 1)):
            for f in range(n):
                A.add(f'{nm}.{an}.{f}', C.frame(*fn(C.bodypose(an, f)), 95, 280, 300, 140, 250, sc, 20)[0], 140, 250)
        i, _ = C.frame(*fn(C.bodypose('idle', 0)), 62, 300, 300, 150, 230, 74 if nm == 'heron' else 78 if nm == 'bat' else 82, 16)
        t = trim(i, 0, 0)[0]
        if nm == 'heron':                                      # ตัวสูง ตัดเอาแค่หัว คอ และอก
            t = t[:72]
        save_ui('f_' + nm, t, 72)
    A.save()

    def feather(s):
        s.push((0, 0, .1), rot('z', 45) @ rot('x', 32))
        s.ell((0, 0, .06), (.05, .17, .36), 'plumeN')
        s.ell((.03, .03, .12), (.045, .1, .26), 'plumeM')
        s.cap((.05, 0, -.46), (.06, 0, .34), .026, 'plumeL', .01)
        s.pop()
    icon('dodge', feather, 38)

    def scales(s):
        s.push((0, 0, .05), rot('z', 45))
        for y, z, x in ((-.21, .2, 0), (.21, .2, 0), (0, -.04, .1)):
            for k, m, d in ((1., 'scaleT', 0), (.62, 'claw', .05)):
                C.sheetp(s, [(x + d, y + a * k, z + b * k) for a, b in ((-.19, .17), (.19, .17), (.21, -.02), (0, -.3), (-.21, -.02))], m, .035)
        s.pop()
    icon('shell_t', scales, 40)

    def fang(s):
        s.push((0, 0, .05), rot('z', 45))
        s.ell((0, 0, .26), (.12, .36, .13), 'webbing')
        for y in (-.17, .17):
            s.cap((.04, y, .2), (.07, y * .85, -.22), .1, 'plumeL', .012)
        s.ell((.1, .0, -.2), (.07, .07, .1), 'chiliR')
        s.pop()
    icon('fang', fang, 38)


PLOT = ((0, -18), (31, -3), (-31, -3), (0, 12))                # กลางแปลงที่ผิวดิน นับเป็นพิกเซลจากจุดยึดของสวน: หลัง ขวา ซ้าย หน้า


def farm_parts():
    """ชิ้นส่วนสวน: ฐาน ดินเปียก และพืชทุกระยะ -> {ชื่อ: (ภาพ, จุดยึด x, y)}  พืชยึดที่กลางแปลงบนผิวดิน"""
    from sdf import trace
    from pix import shade
    T = {}
    for f in (0, 1):
        s = P.garden(bool(f))
        i, sh = render(xform(s, SWAP) if f else s, 340, 320, 150, 220)
        T['garden' + '~' * f], T['garden' + '~' * f + '_s'] = (i, 150, 220), (shadow_img(sh), 150, 220)
    s = Scene()                                                # ตัดเฉพาะหน้าดินที่ขอบไม้ไม่บัง
    P.bed(s, 0, 0, wet=True)
    G, v = trace(s, 96, 120, 48, 83)
    soil = (G[..., 0] > 0) & (np.array(s.mats)[G[..., 1].astype(int)] == 'loamw')
    i, _ = shade(G, v, s.mats, outline=False)
    i[~soil] = 0
    T['soil.wet'] = (i, 48, 80)
    for k, n in [('seed', 0)] + [(k, n) for k in P.CROPS for n in (1, 2, 3)]:
        i, sh = render(P.crop(k, n), 96, 120, 48, 80, outline=n > 0)
        b = shadow_img(sh & soil)                              # เงาอ่อนติดมากับพืช ไม่ล้นขอบแปลง
        over(b, i)
        T[f'{k}.{n}'] = (b, 48, 80)
    return T


def farm_view(T, beds, flip=False):
    """ประกอบสวนพร้อมพืช: beds = [(ชื่อพืช หรือ None, เปียกไหม)] เรียงตาม PLOT -> ภาพ 340x320 จุดยึด 150,220"""
    b = T['garden~' if flip else 'garden'][0].copy()
    for wet in (1, 0):
        for (x, y), (k, w) in zip(PLOT, beds):
            k = 'soil.wet' if wet and w else None if wet else k
            if k:
                i, ax, ay = T[k]
                over(b, i, 150 + x - ax, 220 + y - ay)
    return b


def farm():
    """สวนริมน้ำ พืชห้าชนิดสามระยะ และไอคอนผลผลิต"""
    A, T = Atlas('farm', 512), farm_parts()
    for k, q in T.items():
        A.add(k, *q)
    A.save()
    save_ui('b_garden', farm_view(T, [(k + '.3', 0) for k in ('rice', 'chili', 'veg', 'gold')]))
    for k, f, z in (('veg', P.i_veg, 31.5), ('rice', P.i_rice, 34), ('lemon', P.i_lemon, 32), ('chili', P.i_chili, 32.5), ('gold', P.i_gold, 35), ('water', P.i_water, 28.4), ('sack', P.i_sack, 30.5)):
        icon(k, f, z)


def night():
    """คืนเฝ้ายาม: คบไฟปากทาง (ดับ และติดสี่เฟรม) กับฉากกลางคืนสามฉาก"""
    A = Atlas('night', 256)
    for k, f in [('torch', None)] + [(f'torch.{f}', f) for f in range(4)]:
        i, sh = render(P.torch(f), 120, 160, 60, 120)
        A.add(k, i, 60, 120)
        if f is None:
            A.add('torch_s', shadow_img(sh), 60, 120)
    A.save()
    icon('torch', lambda s: P.torch(1, s, .1), 30, elev=20)
    scenes('night')


if __name__ == '__main__':
    for a in sys.argv[1:] or ['ground', 'world', 'people', 'battle', 'ui', 'scenes', 'river', 'bandit', 'farm', 'wild', 'night']:
        globals()[a]()
