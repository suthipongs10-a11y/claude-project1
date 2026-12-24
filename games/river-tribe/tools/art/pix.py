"""แปลงผล trace เป็นสไปรต์พิกเซล: ลงโทน เส้นขอบ เงา"""
import numpy as np
from sdf import trace, KEY, S
from mats import R, MAT

BAYER = np.array([[0, 2], [3, 1]]) / 4 - .375


def shade(G, view, mats, outline=True, edge=.09, dith=.1, outc=None, tone=0.):
    H, W = G.shape[:2]
    hit = G[..., 0] > 0
    img = np.zeros((H, W, 4), np.uint8)
    if hit.any():
        pid = G[..., 1].astype(int)
        ys, xs = np.nonzero(hit)
        g = G[ys, xs]
        n, lp, wp = g[:, 8:11], g[:, 2:5], g[:, 5:8]
        lam = np.clip(n @ KEY, 0, 1) * (0.25 + .75 * g[:, 12])
        t = .19 + .62 * lam + .12 * (n[:, 2] * .5 + .5) + .12 * np.clip(n @ view, 0, 1)
        t = t * (1 - .5 * np.clip(g[:, 13], 0, 1))
        v = t * 5.6
        ids = pid[ys, xs]
        rgb = np.zeros((len(ys), 3), np.uint8)
        d = BAYER[ys % 2, xs % 2] * dith
        # เส้นในจากความลึกไม่ต่อเนื่อง
        dep = np.where(hit, G[..., 11], 1e3)
        far = np.zeros((H, W), bool)
        lite = np.zeros((H, W), bool)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            nb = np.roll(dep, (dy, dx), (0, 1))
            far |= hit & (nb < dep - edge)
        for dy, dx in ((1, 0), (0, 1)):   # ขอบด้านรับแสง (บน/ซ้าย)
            nb = np.roll(dep, (dy, dx), (0, 1))
            lite |= hit & (nb > dep + edge)
        lite &= ~far
        fa, li = far[ys, xs], lite[ys, xs]
        names = np.array(mats, object)[ids]
        for nm in set(names):
            ramp, tex, bias, em = MAT[nm]
            m = names == nm
            o = tex(lp[m], wp[m], n[m], 3.1)
            if em:
                q = 3.2 + 2.2 * np.clip(n[m] @ view, 0, 1) - 1
            else:
                q = v[m] + o * .8 + bias + d[m] + li[m] * .8 - fa[m] * 1.7 + tone
            rgb[m] = R[ramp][np.clip(np.floor(q), 0, 5).astype(int)]
        img[ys, xs, :3] = rgb
        img[ys, xs, 3] = 255
        if outline:
            a = img[..., 3] > 0
            out = np.zeros((H, W, 3), int)
            cnt = np.zeros((H, W), int)
            for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
                nb = np.roll(a, (dy, dx), (0, 1))
                c = np.roll(img[..., :3], (dy, dx), (0, 1))
                m = nb & ~a
                out[m] += c[m]
                cnt[m] += 1
            cnt[0] = cnt[-1] = 0
            cnt[:, 0] = cnt[:, -1] = 0
            m = cnt > 0
            c = out[m] / cnt[m][:, None]
            c = c * .30 + np.array([22, 12, 26]) * .72 if outc is None else np.tile(outc, (m.sum(), 1))
            img[m, :3] = np.clip(c, 0, 255)
            img[m, 3] = 255
    sh = (G[..., 14] > 0)
    return img, sh


def shadow_img(sh, a=88):
    im = np.zeros((*sh.shape, 4), np.uint8)
    im[sh] = (18, 28, 52, a)
    return im


def render(sc, W, H, ax, ay, scale=S, **k):
    kw = {q: k.pop(q) for q in ('elev', 'az', 'clip', 'far') if q in k}
    G, v = trace(sc, W, H, ax, ay, scale, **kw)
    return shade(G, v, sc.mats, **k)


def over(dst, src, x=0, y=0):
    h, w = src.shape[:2]
    x0, y0 = max(x, 0), max(y, 0)
    x1, y1 = min(x + w, dst.shape[1]), min(y + h, dst.shape[0])
    if x1 <= x0 or y1 <= y0:
        return
    s = src[y0 - y:y1 - y, x0 - x:x1 - x].astype(float)
    d = dst[y0:y1, x0:x1].astype(float)
    a = s[..., 3:] / 255
    da = d[..., 3:] / 255
    oa = a + da * (1 - a)
    rgb = np.where(oa > 0, (s[..., :3] * a + d[..., :3] * da * (1 - a)) / np.maximum(oa, 1e-6), 0)
    dst[y0:y1, x0:x1, :3] = np.round(rgb)
    dst[y0:y1, x0:x1, 3] = np.round(oa[..., 0] * 255)


def sheet(im, path):
    """บันทึกแผ่นภาพใหญ่เป็น WebP แบบไม่เสียรายละเอียด (เล็กกว่า PNG ราวครึ่งหนึ่ง) ลงไฟล์ path.webp"""
    im.convert('RGBA' if im.mode in 'PA' and 'transparency' in im.info or im.mode == 'RGBA' else 'RGB').save(path + '.webp', lossless=True, quality=100, method=6)
