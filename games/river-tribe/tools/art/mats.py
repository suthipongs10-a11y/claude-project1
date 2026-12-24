"""พาเลตและผิววัสดุ (ramp 6 โทน มืด -> สว่าง ขยับเฉดสีไปทางเย็นในเงา อุ่นในแสง)"""
import numpy as np


def hx(s):
    return [tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)) for c in s.split()]


R = {k: np.array(hx(v), np.uint8) for k, v in dict(
    wood='3b2028 5c3230 83492f a86a39 cb9048 e8bd6c',
    woodd='2a1a24 42262b 5e3630 7d4c37 9c6a45 bd8d5b',
    woodl='6a4436 8f6340 b48650 d3aa68 eacb8a f8e6b4',
    thatch='4a2c2c 77472f a86d33 d19a3f ecc55c fbe894',
    thatchr='46202c 74303a a5453c cc6a42 e8964f f8c477',
    tile='1c3444 23505c 2c7270 45968a 74bba0 b0dcb8',
    stone='2e3044 474b60 676d80 8d949f b3bab9 dcdfd2',
    stonew='4a3f48 6d5f60 938277 b5a58e d3c7a8 efe7c9',
    moss='1d3a38 2a5638 40763a 65983e 94b84c c6d968',
    leaf='17363a 1f5240 2f7244 50954a 84b954 c0db6c',
    leafy='2c4430 45672f 6a8c33 96b03d c3cf52 ebe97e',
    leafb='143240 1b4a50 276a5e 3f8c69 6db27a a9d592',
    leafp='5a2748 8c3a5e c25a78 e58696 f7b3b0 fddcd0',
    bamboo='26482f 3e6b35 639140 8fb44e bcd16a e4ea9c',
    skin='7a3b32 a3563c c97a4d e29d68 f2be88 fcdcae',
    skinl='8d4a3e bd6e4e dd9666 efb884 f9d5a6 feebcb',
    skind='5a2c2c 7c4033 a05c3e bf7c50 d79c69 ebbd8b',
    hair='17121f 241b2b 372a3a 4e3b48 6b5159 8f6f6c',
    hairb='2c1720 48252a 6c3930 93553a b8794a d9a366',
    hairg='3a3f52 5b6276 838b99 adb4b8 d2d6d0 f0f0e4',
    red='4c1a30 7c2438 b0353c d6553f ee8250 fbb878',
    teal='123848 175863 1e7f80 36a596 6bc9ab b2e8c8',
    blue='1f2a58 2c4688 3a6cb4 5596d2 86c0e6 c4e6f4',
    gold='5c3424 8f5426 c4822b e8b03a fad65c fff4a4',
    cream='6e5a58 988274 c0aa8c ddcca6 f1e6c4 fffaea',
    white='6a7488 939fae b9c6cc d8e2de eef4ea ffffff',
    purple='2c1f4a 47306e 6b4796 9468ba bd92d6 e2c6ee',
    pink='6e2848 a03f62 d0607e ec8a98 f9b6b6 ffe0d8',
    mud='2c2028 463034 64463c 85634a a5845c c6a97a',
    dirt='4a2f30 6e4838 936545 b68656 d3a96f e9cb93',
    crab='4a1c34 78283c ac3e3c d8633e f0924c fcc674',
    toad='22333a 34504a 506f55 789162 a6b478 d3d49c',
    glow='c4622a e8923a fab84a ffd86a fff0a0 fffbe0',
    glowt='1e8a90 36b4a8 62dcbe 98f4d2 ccfce6 f4fff6',
    dark='100c18 191322 241b2e 32263a 453548 5c4858',
    metal='28303f 3f4c5c 627182 8d9ca6 bccac9 eef6ee',
    sand='7c5a4a a07a56 c49e68 dcbe82 eed8a0 faeec4',
    fire='a02c28 dc4a28 f87e2c fdb23c fede64 fffbc0',
    water='134a66 1b6a82 268c9c 44b0b0 7ad2c2 c0f0dc',
    duckw='6f6474 a3988f cfc3a8 efe4c4 fdf6de ffffff',
    bill='7c2f26 b84c1e e27420 f7982c ffbe50 ffe08c',
    eggd='6a7272 98a89a c8d2b8 e6ecd0 f8f8e4 ffffff',
    chili='56121e 8c1a24 c32a26 e64a30 fb8450 ffc8a0',
    clay='3c2028 66342c 95503a bf7148 dc9a66 f2c694',
    husk='22161e 38242a 553634 77503f 9c7352 c6a074',
    soup='2c5030 41783a 62a044 8cc255 b8dc70 e2f29c',
    curry='7c1c1c ae2e1c dc4a22 f4702c fca048 ffd088',
    loam='33201f 47292a 623c30 7a4c38 925e42 a36c4a',
    loamw='150e1c 20151f 2e1d24 41292a 573731 6f4b3e',
    lettuce='245028 3f8030 6cac32 9ed23e cdea66 f2fbaa',
    serai='2a5a50 44826a 70ac84 a0d0a0 cceab8 f0fadc',
    seraiy='3e6432 64903c 96b84a c4d864 e4ea8c f8f8c4',
    ochre='4c2420 7c3c24 b0602a d68838 ecaf58 f8d490',
    marig='8c2f14 c65012 f07a16 ff9f22 ffc640 ffec96',
    grain='7a4a1c ae741f dba02e f4c84a ffe47e fff8c0',
    civ='2c2634 4a4250 6f676a 978d86 bdb1a0 e0d6c0',
    indigo='1b2148 2b3a74 41599c 6480bc 94aed8 c8d8ec',
    gunny='523830 7c5840 a67c50 c9a468 e4c98e f6e8be',
    sly='a8742e d8a53e f4d062 fde892 fff6c4 fffde6',
    slate='1c2742 2e4364 48698c 7096b2 a2c0ce d6e6e4',
    scale='33222a 563a36 80593f ab8052 d2ab72 f0d6a0',
    bat='26182f 40284a 603c64 87597e b1819a dab4ba',
    webbing='421a36 6c2a48 9c4056 c8605e ea9074 fbc69c',
).items()}


def hsh(*a):
    n = np.zeros(np.broadcast(*a).shape)
    for i, v in enumerate(a):
        n = n + np.floor(v) * (127.1 + 184.6 * i)
    f = np.sin(n) * 43758.5453
    return f - np.floor(f)


def vn(x, y, z=0.):
    """value noise แบบ numpy"""
    x, y, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float), np.asarray(z, float))
    i, j, k = np.floor(x), np.floor(y), np.floor(z)
    f, g, h = x - i, y - j, z - k
    f, g, h = f * f * (3 - 2 * f), g * g * (3 - 2 * g), h * h * (3 - 2 * h)
    r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                r = r + (f if a else 1 - f) * (g if b else 1 - g) * (h if c else 1 - h) * hsh(i + a, j + b, k + c)
    return r


# แต่ละ tex คืน offset ของโทน (หน่วย = ขั้นของ ramp)  p=local w=world n=normal
def t_none(p, w, n, s): return 0


def t_plank(axis=2, size=.13, along=0):
    def f(p, w, n, s):
        q = p[:, axis] / size + 50
        a = p[:, along] / .55 + hsh(np.floor(q), s) * 5
        fr = q - np.floor(q)
        fa = a - np.floor(a)
        o = (hsh(np.floor(q), np.floor(a), s) - .5) * 1.1
        o = np.where(fr < .17, -1.5, o)
        o = np.where((fr > .84), o + .5, o)
        o = np.where(fa < .05, -1.2, o)
        return o
    return f


def t_thatch(rows=.13, fine=26):
    def f(p, w, n, s):
        run = np.where(np.abs(n[:, 0]) > np.abs(n[:, 1]), w[:, 1], w[:, 0])
        st = hsh(np.floor(run * fine), s)
        q = w[:, 2] / rows + st * .55
        fr = q - np.floor(q)
        o = (st - .5) * 1.3
        o = np.where(fr < .22, o - 1.4, np.where(fr > .72, o + .6, o))
        return np.where(np.abs(n[:, 2]) < .25, (st - .5) * 2.2 - .5, o)
    return f


def t_brick(h=.16, L=.3):
    def f(p, w, n, s):
        run = np.where(np.abs(n[:, 0]) > np.abs(n[:, 1]), p[:, 1], p[:, 0])
        top = np.abs(n[:, 2]) > .7
        v = np.where(top, p[:, 1], p[:, 2]) / h + 50
        run = np.where(top, p[:, 0], run)
        r = np.floor(v)
        u = run / L + r * .5 + 50
        fv, fu = v - r, u - np.floor(u)
        o = (hsh(r, np.floor(u), s) - .5) * 1.7
        o = np.where((fv < .16) | (fu < .09), -1.5, o)
        return np.where((fv > .8) & (fv <= 1), o + .5, o)
    return f


def t_rock(p, w, n, s):
    a = vn(p[:, 0] * 5 + s, p[:, 1] * 5, p[:, 2] * 5)
    b = vn(p[:, 0] * 13, p[:, 1] * 13 + s, p[:, 2] * 13)
    return (a - .5) * 2.0 + (b - .5) * 1.1


def t_leaf(sz=9., k=2.4):
    def f(p, w, n, s):
        a = vn(w[:, 0] * sz + s, w[:, 1] * sz, w[:, 2] * sz)
        b = vn(w[:, 0] * sz * 2.1, w[:, 1] * sz * 2.1 + s, w[:, 2] * sz * 2.1)
        return (a - .5) * k + (b - .5) * k * .9
    return f


def t_bark(p, w, n, s):
    return (hsh(np.arctan2(p[:, 1], p[:, 0]) * 3, p[:, 2] * 5, s) - .5) * 1.8


def t_band(step=.16):
    def f(p, w, n, s):
        q = p[:, 2] / step
        fr = q - np.floor(q)
        return np.where(fr < .16, -1.6, np.where(fr < .3, .8, 0))
    return f


def t_cloth(p, w, n, s):
    return (vn(p[:, 0] * 14 + s, p[:, 1] * 14, p[:, 2] * 5) - .5) * 1.0


def t_hair(p, w, n, s):
    a = np.arctan2(p[:, 1], p[:, 0])
    return (hsh(a * 5, s) - .5) * 1.1


def t_weave(sz=.06):
    def f(p, w, n, s):
        q = np.floor(w[:, 2] / sz)
        run = np.where(np.abs(n[:, 0]) > np.abs(n[:, 1]), w[:, 1], w[:, 0])
        return np.where((np.floor(run / sz) + q) % 2 == 0, .7, -.8)
    return f


def t_roof(p, w, n, s):
    """กระเบื้องเกล็ด"""
    run = np.where(np.abs(n[:, 0]) > np.abs(n[:, 1]), w[:, 1], w[:, 0])
    r = np.floor(w[:, 2] / .085)
    u = run / .12 + (r % 2) * .5
    fu, fv = u - np.floor(u), w[:, 2] / .085 - r
    o = (hsh(np.floor(u), r, s) - .5) * 1.2
    return np.where((fv < .25) | (fu < .12), -1.3, o)


def t_ripple(p, w, n, s):
    """ระลอกน้ำวงซ้อนในแอ่ง"""
    q = np.hypot(p[:, 0] * 1., p[:, 1] * 1.25) / .1 + vn(p[:, 0] * 6, p[:, 1] * 6, s) * 1.4
    f = q - np.floor(q)
    return np.where(f < .2, 1.5, np.where(f > .8, -.6, 0)) + (vn(p[:, 0] * 9, p[:, 1] * 9, s) - .5) * 1.4


def t_split(size=.075):
    """ฟากไม้ไผ่ผ่าซีกเรียงตั้ง มีข้อปล้องเหลื่อมกัน"""
    def f(p, w, n, s):
        run = np.where(np.abs(n[:, 0]) > np.abs(n[:, 1]), w[:, 1], w[:, 0])
        q = run / size + 50
        i = np.floor(q)
        fr = q - i
        v = w[:, 2] / .2 + hsh(i, s) * 3
        o = (hsh(i, s + 1) - .5) * 1.2
        o = np.where(fr < .28, o - 1.3, np.where(fr > .7, o + .5, o))
        return np.where(v - np.floor(v) < .16, o - 1., o)
    return f


def t_shell(n_rib=.3, ring=.13):
    """ริ้วเปลือกหอยแผ่จากขั้ว (ใต้จุดกลางชิ้น) กับวงปีจางๆ"""
    def f(p, w, n, s):
        a, d = np.arctan2(p[:, 1], p[:, 2] + .24), np.hypot(p[:, 1], p[:, 2] + .24)
        u, g = a / n_rib + .5, d / ring
        o = np.where(u - np.floor(u) < .3, -1.5, .5)
        return o - np.where(np.floor(g) % 2 == 0, .55, 0)
    return f


def t_furrow(pit=.2):
    """ร่องดินคดเล็กน้อยตามแกน x ของชิ้น สันสว่าง ร่องมืด มีก้อนดินประปราย"""
    def f(p, w, n, s):
        q = np.cos((p[:, 1] + (vn(p[:, 0] * 8 + 40, p[:, 1] * 3 + 9, 5.) - .5) * .075) / pit * 6.283)
        c = vn(p[:, 0] * 9 + 20, p[:, 1] * 16 + 9, 2.)
        return np.where(q < -.45, -1.7, np.where(q > .35, .55, -.45)) + np.where(c > .7, .7, np.where(c < .26, -.7, 0))
    return f


def t_scale(axis=0, row=.1, wide=.5, k=1.):
    """เกล็ดซ้อนปลายแหลมชี้ไปทางลบของแกน (0 = ตัวรี แกน x  2 = ทรงกระบอก แกน z)"""
    def f(p, w, n, s):
        o = (1, 2) if axis == 0 else (0, 1)
        v = p[:, axis] / row + 50
        r = np.floor(v)
        u = np.arctan2(p[:, o[0]], p[:, o[1]]) / wide + (r % 2) * .5 + 50
        fv, fu = v - r, np.abs(u - np.floor(u) - .5)
        tip = .1 + 1.1 * fu * fu * 3
        c = (hsh(np.floor(u), r, s) - .5) * .9
        return k * np.where(fv < tip, -1.9, np.where(fv < tip + .24, .95, c - .25))
    return f


# ชื่อวัสดุ -> (ramp, texture, ค่าความสว่างเสริม, emissive)
MAT = {k: (k, t_none, 0, 0) for k in R}
MAT.update({
    'planks': ('wood', t_plank(2), 0, 0), 'plankv': ('wood', t_plank(0, .12, 2), 0, 0),
    'planky': ('wood', t_plank(1, .12, 2), 0, 0),
    'deck': ('woodl', t_plank(0, .15, 1), -.4, 0), 'decky': ('woodl', t_plank(1, .15, 0), -.4, 0),
    'log': ('wood', t_bark, 0, 0), 'logd': ('woodd', t_bark, 0, 0), 'logl': ('woodl', t_none, 0, 0),
    'thatchT': ('thatch', t_thatch(), 0, 0), 'thatchR': ('thatchr', t_thatch(), 0, 0),
    'thatchG': ('leafy', t_thatch(), 0, 0),
    'tileT': ('tile', t_roof, 0, 0), 'tileR': ('red', t_roof, 0, 0),
    'brick': ('stone', t_brick(), 0, 0), 'brickw': ('stonew', t_brick(), 0, 0),
    'bigbrick': ('stone', t_brick(.24, .42), 0, 0),
    'rock': ('stone', t_rock, 0, 0), 'rockw': ('stonew', t_rock, 0, 0), 'mossr': ('moss', t_leaf(8, 1.8), 0, 0),
    'leafA': ('leaf', t_leaf(), 0, 0), 'leafB': ('leafb', t_leaf(), 0, 0), 'leafY': ('leafy', t_leaf(), 0, 0),
    'leafP': ('leafp', t_leaf(), 0, 0), 'frond': ('leaf', t_leaf(14, 1.4), 0, 0),
    'bamb': ('bamboo', t_band(), 0, 0), 'weave': ('thatch', t_weave(), 0, 0),
    'skin': ('skin', t_none, .55, 0), 'skinl': ('skinl', t_none, .4, 0), 'skind': ('skind', t_none, .75, 0),
    'cloth': ('cream', t_cloth, 0, 0), 'soil': ('dirt', t_leaf(9, 1.6), 0, 0),
    'hairT': ('hair', t_hair, 0, 0), 'hairbT': ('hairb', t_hair, 0, 0), 'hairgT': ('hairg', t_hair, 0, 0),
    'lampE': ('glow', t_none, 0, 1), 'glowE': ('glowt', t_none, 0, 1), 'fireE': ('fire', t_none, 0, 1),
    'bambw': ('woodl', t_split(), -.3, 0), 'pond': ('water', t_ripple, .2, 0), 'yard': ('dirt', t_leaf(5, 1.5), 0, 0),
    'wattle': ('thatch', t_weave(.055), 0, 0),
    'straw': ('thatch', t_thatch(.05, 22), .4, 0), 'eggD': ('eggd', t_none, .5, 0), 'duckW': ('duckw', t_none, .75, 0), 'duckwing': ('duckw', t_none, -.15, 0),
    'clamS': ('cream', t_shell(), .4, 0), 'clamP': ('leafp', t_shell(), 0, 0), 'huskT': ('husk', t_leaf(16, 1.6), 0, 0), 'clayT': ('clay', t_leaf(6, 1.), 0, 0),
    'soupS': ('soup', t_leaf(7, 1.2), 0, 0), 'curryS': ('curry', t_ripple, 0, 0), 'custard': ('glow', t_none, -.6, 0), 'biscuit': ('woodl', t_leaf(10, 1.), .1, 0),
    'crabS': ('crab', t_leaf(6, 1.2), 0, 0), 'toadS': ('toad', t_leaf(7, 1.6), 0, 0), 'fur': ('mud', t_leaf(12, 1.2), 0, 0),
})
# โจรอีเห็น: ขน หน้ากาก ตาเจ้าเล่ห์ ย่ามกระสอบ ไม้ไผ่แห้ง ดินโพรง กอหญ้า
MAT.update({'civF': ('civ', t_leaf(9, .9), 0, 0), 'maskF': ('hair', t_none, -.3, 0), 'slyeye': ('sly', t_none, .3, 0), 'gunnyT': ('gunny', t_cloth, 0, 0),
            'cane': ('woodl', t_band(.13), 0, 0), 'mudT': ('mud', t_leaf(6, 1.2), 0, 0), 'tuft': ('bamboo', t_none, .5, 0)})

# ศัตรูด่านเข้ม: นกกระสา ลิ่น ค้างคาว
MAT.update({'plume': ('slate', t_leaf(11, .9), .1, 0), 'plumeD': ('indigo', t_none, -.1, 0), 'plumeN': ('indigo', t_none, .7, 0), 'plumeM': ('slate', t_none, .9, 0), 'plumeL': ('duckw', t_none, .35, 0), 'shank': ('ochre', t_none, .2, 0), 'beak': ('bill', t_none, .5, 0),
            'scaleB': ('scale', t_scale(0, .115, .52), 0, 0), 'scaleT': ('scale', t_scale(2, .095, .62), 0, 0), 'scaleP': ('scale', t_none, .1, 0), 'claw': ('stonew', t_none, .6, 0),
            'batF': ('bat', t_leaf(12, 1.1), .1, 0), 'batW': ('webbing', t_leaf(5, .7), .1, 0), 'batB': ('bat', t_none, -.4, 0)})

# สวนริมน้ำ: ดินแห้ง ดินชุ่ม ไม้ไผ่ขอบแปลง น้ำในราง พืชทั้งห้า และกระสอบ
MAT.update({'loam': ('loam', t_furrow(), .1, 0), 'loamw': ('loamw', t_furrow(), .1, 0), 'clod': ('loam', t_none, -.7, 0), 'bambd': ('woodl', t_band(.17), -.7, 0),
            'brook': ('water', t_none, -1.1, 0), 'aqua': ('blue', t_none, .6, 0), 'sackc': ('woodl', t_none, 1., 0), 'sacking': ('sand', t_leaf(6, .9), -.4, 0),
            'leafv': ('lettuce', t_none, -.25, 0), 'heart': ('lettuce', t_none, 1.1, 0), 'heartR': ('lettuce', t_none, 1.75, 0), 'leafD': ('leaf', t_none, -.55, 0), 'stalk': ('serai', t_none, 2.6, 0), 'riceG': ('bamboo', t_none, .4, 0), 'riceY': ('lettuce', t_none, .35, 0), 'grain': ('grain', t_none, .4, 0),
            'bulb': ('cream', t_none, 1.1, 0), 'serai': ('serai', t_none, .2, 0), 'seraiR': ('seraiy', t_none, .5, 0), 'seraiT': ('seraiy', t_none, 1.6, 0), 'chiliR': ('chili', t_none, .7, 0),
            'ragged': ('thatch', t_thatch(.05, 22), -1.1, 0), 'marig': ('marig', t_none, .2, 0), 'marigL': ('marig', t_none, .9, 0)})


def mat(name, ramp, tex=t_none, bias=0, em=0):
    MAT[name] = (ramp, tex, bias, em)
    return name
