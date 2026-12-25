# ภาพปกของแต่ละตอนบนหน้าแรก: ย่อฉากของตอนนั้น (ฉากที่ไม่บอกใบ้คนร้าย) แล้วย้อมด้วยสีประจำตอนจาก index.html
# ใช้: python3 art/covers.py   ได้ bg/cover1.png (ซีซั่น 1 สองคอลัมน์ห้าแถว) และ bg/cover2.png (ซีซั่น 2 สองคอลัมน์สามแถว) bg/cover3.png (ซีซั่น 3)
# ตอนใหม่: เพิ่มในรายการ แล้วแก้ COVER ใน game.js ให้ตรงกัน
import re, os
from PIL import Image, ImageOps, ImageEnhance, ImageFilter, ImageDraw, ImageChops
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
CSS = open(os.path.join(R, 'index.html'), encoding='utf-8').read()
# ตอน: (ฉาก, กรอบตัด x0 y0 x1 y1 เป็นสัดส่วน, น้ำหนักการย้อม)
S1 = [('s1', 'ext', (.22, .02, .98, .98), .30), ('s2', 'market', (.1, .08, .9, .98), .42), ('s3', 'blackout', (.08, .04, .92, .98), .30), ('s4', 'gold', (.08, .0, .92, 1), .22), ('s5', 'flood', (.12, .1, .92, 1), .48),
      ('s6', 'roof', (.0, .1, .8, 1), .74), ('s7', 'nuanh', (.15, .08, .85, .92), .45), ('s8', 'ext06', (.0, .02, .88, .98), .72), ('s9', 'mailrow', (.1, .06, 1, 1), .62), ('s10', 'court', (.1, .02, .9, .96), .58)]
S2 = [('s11', 'u_exam', (.0, .0, 1, 1), .52), ('s12', 'u_camp', (.04, .1, .96, 1), .5), ('s13', 'u_anat', (.06, .04, .94, .94), .42), ('s14', 'u_lib', (.04, .04, .96, .98), .30), ('s15', 'u_409', (.1, .1, .9, .92), .82), ('s16', 'u_cerem', (.1, .02, .9, .92), .30)]
S3 = [('s17', 'u_desk', (.06, .04, .96, .98), .30), ('s18', 'u_two', (.10, .06, .98, .94), .34),
      ('s19', 'u_inter', (.12, .10, .92, .98), .36), ('s20', 'u_forty', (.06, .10, .94, .96), .32)]

def pal(ep):
    b = re.search(r'\[data-ep=%s\](?:,\[data-ep=\w+\])?\{([^}]*)\}' % ep, CSS).group(1)
    return {k: tuple(int(v[i:i + 2], 16) for i in (1, 3, 5)) for k, v in re.findall(r'--(\w+):(#\w{6})', b)}

def cover(ep, scene, box, w, size, smooth):
    im = Image.open(os.path.join(R, 'bg', scene + '.png')).convert('RGB'); W, H = im.size
    x0, y0, x1, y1 = box[0] * W, box[1] * H, box[2] * W, box[3] * H
    r = size[0] / size[1]; cw, ch = x1 - x0, y1 - y0
    if cw / ch > r: d = (cw - ch * r) / 2; x0 += d; x1 -= d
    else: d = (ch - cw / r) / 2; y0 += d; y1 -= d
    im = im.crop(tuple(round(v) for v in (x0, y0, x1, y1))).resize(size, Image.LANCZOS if smooth else Image.NEAREST)
    p = pal(ep); g = ImageOps.autocontrast(im.convert('L'), cutoff=(1, .5))
    duo = ImageOps.colorize(g, p['deep'], tuple(min(255, int(c * .45 + 255 * .55)) for c in p['lamp']), mid=tuple(int(a * .72 + b * .28) for a, b in zip(p['lamp'], p['night'])), midpoint=118)
    im = Image.blend(ImageOps.autocontrast(im, cutoff=(.5, .3)), duo, w)
    im = ImageEnhance.Contrast(im).enhance(1.08)
    # ขอบมืดลงด้านล่างให้ป้ายเลขตอนอ่านชัด
    sh = Image.linear_gradient('L').resize(size).point(lambda v: 0 if v < 120 else int((v - 120) * .9))
    return Image.composite(Image.new('RGB', size, p['deep']), im, sh)

def sheet(L, size, out, smooth, colors):
    n = -(-len(L) // 2); S = Image.new('RGB', (size[0] * 2, size[1] * n))
    # ลดสีทีละภาพ (ไม่ใช้ชุดสีร่วมกัน) สีประจำตอนจึงไม่เพี้ยนเข้าหากัน
    for i, (ep, sc, box, w) in enumerate(L):
        c = cover(ep, sc, box, w, size, smooth).quantize(colors, method=Image.Quantize.MEDIANCUT if ep in ('s33', 's34', 's35', 's36', 's37', 's38', 's39', 's40', 's41', 's42') else Image.Quantize.MAXCOVERAGE, dither=Image.Dither.NONE).convert('RGB')
        S.paste(c, (i % 2 * size[0], i // 2 * size[1]))
    f = os.path.join(R, 'bg', out); S.save(f, optimize=True); print(out, S.size, os.path.getsize(f) // 1024, 'KB')

S4 = [('s21', 'u_muds', (.06, .06, .96, .98), .30), ('s22', 'u_dlost', (.10, .16, .92, .98), .30), ('s23', 'u_r12', (.12, .10, .92, .98), .30), ('s24', 'u_dpiern', (.08, .10, .92, .98), .30)]

S5 = [('s25', 'u_pseat', (.06, .08, .94, .98), .30), ('s26', 'u_wdesk', (.08, .10, .92, .98), .30), ('s27', 'u_bstone', (.10, .10, .94, .98), .30), ('s28', 'u_gbox', (.06, .10, .90, .98), .30), ('s29', 'u_zmap', (.08, .10, .92, .98), .30)]

sheet(S1, (320, 192), 'cover1.png', False, 56)
sheet(S2, (400, 240), 'cover2.png', True, 64)
sheet(S3, (400, 240), 'cover3.png', True, 64)
sheet(S4, (400, 240), 'cover4.png', True, 64)
if os.path.exists(os.path.join(R, 'bg', S5[0][1] + '.png')): sheet(S5 + [S5[-1]] * (6 - len(S5)), (400, 240), 'cover5.png', True, 64)
S6 = [('s30', 'u_tsleep', (.04, .02, .96, .98), .30), ('s31', 'u_tplat', (.04, .02, .96, .98), .30), ('s32', 'u_ttun', (.04, .02, .96, .98), .30), ('s33', 'u_tend', (.04, .02, .96, .98), .30)]
if all(os.path.exists(os.path.join(R, 'bg', x[1] + '.png')) for x in S6): sheet(S6 + [S6[-1]] * (4 - len(S6)), (400, 240), 'cover6.png', True, 64)
S7 = [('s34', 'u_fmorgue', (.04, .02, .96, .98), .30), ('s35', 'u_flift', (.04, .02, .96, .98), .30), ('s36', 'u_fset', (.04, .02, .96, .98), .10), ('s37', 'u_fburnset', (.04, .02, .96, .98), .20)]
if all(os.path.exists(os.path.join(R, 'bg', x[1] + '.png')) for x in S7): sheet(S7 + [S7[-1]] * (4 - len(S7)), (400, 240), 'cover7.png', True, 64)
S8 = [('s38', 'u_ahall', (.04, .02, .96, .98), .10),
      ('s39', 'u_btower', (.04, .02, .96, .98), .10),
      ('s40', 'u_chall', (.04, .02, .96, .98), .10),
      ('s41', 'u_dfun', (.04, .02, .96, .98), .10),
      ('s42', 'u_lpier', (.04, .02, .96, .98), .10)]
if all(os.path.exists(os.path.join(R, 'bg', x[1] + '.png')) for x in S8): sheet(S8 + [S8[-1]] * (6 - len(S8)), (400, 240), 'cover8.png', True, 64)
