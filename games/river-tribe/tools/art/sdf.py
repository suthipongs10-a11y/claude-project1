"""ตัวเรนเดอร์ SDF -> พิกเซลอาร์ต: ปั้นโมเดลด้วยรูปทรงพื้นฐาน ยิงรังสี 1 เส้นต่อพิกเซล
แล้วลงสีด้วยพาเลตจำกัดพร้อมเส้นขอบ กล้องไอโซเมตริก 2:1 (ไทล์ 64x32)"""
import math
import numpy as np
from numba import njit, prange

BOX, ELL, CONE, CYL, CONV, TORUS = range(6)
S = 32 * math.sqrt(2)  # พิกเซลต่อหน่วยโลก ที่มุมกล้อง 2:1


def norm(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def rot(axis, deg):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]],
                     'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]],
                     'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[axis])


def frame_z(d):
    """เมทริกซ์หมุนที่ทำให้แกน z ชี้ไปทาง d"""
    z = norm(d)
    h = np.array([0, 0, 1.0]) if abs(z[2]) < .95 else np.array([1.0, 0, 0])
    x = norm(np.cross(h, z))
    return np.stack([x, np.cross(z, x), z], 1)


class Scene:
    def __init__(self):
        self.rows, self.mats, self.planes, self.seeds = [], [], [], []
        self.M = [(np.eye(3), np.zeros(3), 1.0)]
        self.gid = 0
        self.gk = 0.0
        self.ng = 0

    # --- transform stack
    def push(self, t=(0, 0, 0), R=None, s=1.0):
        R0, t0, s0 = self.M[-1]
        R = np.eye(3) if R is None else R
        self.M.append((R0 @ R, t0 + s0 * (R0 @ np.asarray(t, float)), s0 * s))
        return self

    def pop(self):
        self.M.pop()

    def __enter__(self):
        return self

    def __exit__(self, *a):
        self.pop()

    def group(self, k):
        self.ng += 1
        self.gid, self.gk = self.ng, k

    def end(self):
        self.gid, self.gk = 0, 0.0

    def _add(self, typ, t, R, p, mat, rnd, br, amp, freq):
        R0, t0, s0 = self.M[-1]
        R = np.eye(3) if R is None else R
        Rw = R0 @ R
        tw = t0 + s0 * (R0 @ np.asarray(t, float))
        p = list(p) + [0] * (6 - len(p))
        self.rows.append([typ, self.gid, self.gk * s0, *p, rnd, br * s0 + amp * s0 + rnd * s0, amp, freq, s0,
                          *Rw.T.flatten(), *tw])
        self.mats.append(mat)
        self.seeds.append(len(self.rows) * 7.31)

    def box(self, c, h, mat, R=None, r=.015, amp=0, freq=4):
        h = np.asarray(h, float)
        self._add(BOX, c, R, np.maximum(h - r, .001), mat, r, np.linalg.norm(h), amp, freq)

    def ell(self, c, r, mat, R=None, amp=0, freq=4):
        r = (r, r, r) if np.isscalar(r) else r
        self._add(ELL, c, R, r, mat, 0, max(r), amp, freq)

    def cap(self, a, b, r1, mat, r2=None, amp=0, freq=4):
        a, b = np.asarray(a, float), np.asarray(b, float)
        r2 = r1 if r2 is None else r2
        L = max(np.linalg.norm(b - a), 1e-4)
        self._add(CONE, a, frame_z(b - a if L > 1e-3 else (0, 0, 1)), (L, r1, r2), mat, 0, L + max(r1, r2), amp, freq)

    def cyl(self, a, b, r1, mat, r2=None, r=.01, amp=0, freq=4):
        a, b = np.asarray(a, float), np.asarray(b, float)
        r2 = r1 if r2 is None else r2
        L = np.linalg.norm(b - a)
        self._add(CYL, a, frame_z(b - a), (L, r1, r2), mat, r, math.hypot(L, max(r1, r2)), amp, freq)

    def torus(self, c, R1, r, mat, R=None):
        self._add(TORUS, c, R, (R1, r), mat, 0, R1 + r, 0, 1)

    def conv(self, c, planes, br, mat, R=None, r=.01, amp=0, freq=4):
        """ทรงนูนจากระนาบ [(nx,ny,nz,d)]"""
        o = len(self.planes)
        for n in planes:
            nn = np.linalg.norm(n[:3])
            self.planes.append([n[0] / nn, n[1] / nn, n[2] / nn, n[3] / nn])
        self._add(CONV, c, R, (o, len(planes)), mat, r, br, amp, freq)

    # --- รูปทรงประกอบ
    def hip(self, c, hx, hy, h, ridge, mat, thick=.12, amp=0, freq=5, r=.02):
        """หลังคาปั้นหยา: ฐาน hx,hy สูง h สันยาว ridge (ตามแกน x)"""
        a = (hx - ridge) / h
        b = hy / h
        self.conv(c, [(1, 0, a, hx), (-1, 0, a, hx), (0, 1, b, hy), (0, -1, b, hy), (0, 0, -1, thick),
                      (1, 0, 0, hx), (-1, 0, 0, hx), (0, 1, 0, hy), (0, -1, 0, hy)],
                  math.sqrt(hx * hx + hy * hy + h * h) + thick, mat, amp=amp, freq=freq, r=r)

    def gable(self, c, hx, hy, h, mat, thick=.1, amp=0, freq=5, r=.02):
        b = hy / h
        self.conv(c, [(1, 0, 0, hx), (-1, 0, 0, hx), (0, 1, b, hy), (0, -1, b, hy), (0, 0, -1, thick),
                      (0, 1, 0, hy), (0, -1, 0, hy)],
                  math.sqrt(hx * hx + hy * hy + h * h) + thick, mat, amp=amp, freq=freq, r=r)


@njit(cache=True, fastmath=True)
def _h(ix, iy, iz):
    n = (ix * 374761393 + iy * 668265263 + iz * 1274126177) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff) / 65535.0


@njit(cache=True, fastmath=True)
def noise3(x, y, z):
    ix, iy, iz = int(math.floor(x)), int(math.floor(y)), int(math.floor(z))
    fx, fy, fz = x - ix, y - iy, z - iz
    fx, fy, fz = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy), fz * fz * (3 - 2 * fz)
    r = 0.0
    for a in range(2):
        for b in range(2):
            for c in range(2):
                w = (fx if a else 1 - fx) * (fy if b else 1 - fy) * (fz if c else 1 - fz)
                r += w * _h(ix + a, iy + b, iz + c)
    return r


@njit(cache=True, fastmath=True)
def _prim(P, pl, i, x, y, z):
    s = P[i, 13]
    x, y, z = x - P[i, 23], y - P[i, 24], z - P[i, 25]
    lx = (P[i, 14] * x + P[i, 15] * y + P[i, 16] * z) / s
    ly = (P[i, 17] * x + P[i, 18] * y + P[i, 19] * z) / s
    lz = (P[i, 20] * x + P[i, 21] * y + P[i, 22] * z) / s
    t = int(P[i, 0])
    a, b, c = P[i, 3], P[i, 4], P[i, 5]
    if t == 0:
        qx, qy, qz = abs(lx) - a, abs(ly) - b, abs(lz) - c
        d = math.sqrt(max(qx, 0) ** 2 + max(qy, 0) ** 2 + max(qz, 0) ** 2) + min(max(qx, qy, qz), 0)
    elif t == 1:
        k0 = math.sqrt((lx / a) ** 2 + (ly / b) ** 2 + (lz / c) ** 2)
        k1 = math.sqrt((lx / a / a) ** 2 + (ly / b / b) ** 2 + (lz / c / c) ** 2)
        d = k0 * (k0 - 1) / k1 if k1 > 1e-6 else -min(a, b, c)
    elif t == 2:
        h = min(max(lz / a, 0), 1)
        d = math.sqrt(lx * lx + ly * ly + (lz - h * a) ** 2) - (b + (c - b) * h)
    elif t == 3:
        h = min(max(lz / a, 0), 1)
        q = math.sqrt(lx * lx + ly * ly) - (b + (c - b) * h)
        sl = (c - b) / a
        q /= math.sqrt(1 + sl * sl)
        d = max(q, abs(lz - a / 2) - a / 2)
        if q > 0 and abs(lz - a / 2) > a / 2:
            d = math.sqrt(q * q + (abs(lz - a / 2) - a / 2) ** 2)
    elif t == 4:
        d = -1e9
        o = int(a)
        for j in range(o, o + int(b)):
            v = pl[j, 0] * lx + pl[j, 1] * ly + pl[j, 2] * lz - pl[j, 3]
            if v > d:
                d = v
    else:
        q = math.sqrt(lx * lx + ly * ly) - a
        d = math.sqrt(q * q + lz * lz) - b
    d -= P[i, 9]
    if P[i, 11] > 0 and d < .3:
        f = P[i, 12]
        d += P[i, 11] * 2 * (noise3(lx * f + i * 3.7, ly * f, lz * f) - .5)
    return d * s, lx, ly, lz


@njit(cache=True, fastmath=True)
def _map(P, pl, L, n, x, y, z):
    best, bi = 1e9, -1
    g, gd, gi, gk = 0, 1e9, -1, 0.0
    for q in range(n):
        i = L[q]
        d = _prim(P, pl, i, x, y, z)[0]
        gg = int(P[i, 1])
        if gg != g:
            if gd < best:
                best, bi = gd, gi
            g, gd, gi, gk = gg, 1e9, -1, P[i, 2]
        if gg == 0:
            if d < best:
                best, bi = d, i
        else:
            if gd > 1e8:
                gd, gi = d, i
            else:
                if d < gd:
                    gi = i
                h = max(gk - abs(d - gd), 0) / gk if gk > 0 else 0
                gd = min(d, gd) - h * h * gk * .25
    if gd < best:
        best, bi = gd, gi
    return best, bi


@njit(cache=True, fastmath=True)
def _cull(P, L, ox, oy, oz, dx, dy, dz, m):
    n = 0
    for i in range(P.shape[0]):
        cx, cy, cz = P[i, 23] - ox, P[i, 24] - oy, P[i, 25] - oz
        t = cx * dx + cy * dy + cz * dz
        r = P[i, 10] + m + P[i, 2]
        if cx * cx + cy * cy + cz * cz - t * t < r * r:
            L[n] = i
            n += 1
    return n


@njit(cache=True, fastmath=True, parallel=True)
def _render(P, pl, W, H, ax, ay, right, up, view, scale, Lk, far, clip):
    out = np.zeros((H, W, 16), np.float64)
    N = P.shape[0]
    for v in prange(H):
        L = np.empty(N, np.int64)
        L2 = np.empty(N, np.int64)
        for u in range(W):
            a, b = (u + .5 - ax) / scale, -(v + .5 - ay) / scale
            ox = right[0] * a + up[0] * b + view[0] * far
            oy = right[1] * a + up[1] * b + view[1] * far
            oz = right[2] * a + up[2] * b + view[2] * far
            n = _cull(P, L, ox, oy, oz, -view[0], -view[1], -view[2], .01)
            t, hit = 0.0, -1
            if n:
                for _ in range(160):
                    d, i = _map(P, pl, L, n, ox - view[0] * t, oy - view[1] * t, oz - view[2] * t)
                    if d < .0015:
                        hit = i
                        break
                    t += d * .85
                    if t > 2 * far:
                        break
            x, y, z = ox - view[0] * t, oy - view[1] * t, oz - view[2] * t
            if hit >= 0 and (z > -.004 or not clip):
                out[v, u, 0] = 1
                out[v, u, 1] = hit
                _, lx, ly, lz = _prim(P, pl, hit, x, y, z)
                out[v, u, 2], out[v, u, 3], out[v, u, 4] = lx, ly, lz
                out[v, u, 5], out[v, u, 6], out[v, u, 7] = x, y, z
                e = .006
                nx = ny = nz = 0.0
                for k in range(4):
                    sx, sy, sz = (1., -1., -1.) if k == 0 else (-1., -1., 1.) if k == 1 else (-1., 1., -1.) if k == 2 else (1., 1., 1.)
                    d = _map(P, pl, L, n, x + sx * e, y + sy * e, z + sz * e)[0]
                    nx += sx * d
                    ny += sy * d
                    nz += sz * d
                q = math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-9
                nx, ny, nz = nx / q, ny / q, nz / q
                out[v, u, 8], out[v, u, 9], out[v, u, 10] = nx, ny, nz
                out[v, u, 11] = t
                px, py, pz = x + nx * .02, y + ny * .02, z + nz * .02
                m = _cull(P, L2, px, py, pz, Lk[0], Lk[1], Lk[2], .01)
                sh, tt = 1.0, .01
                for _ in range(50):
                    if m == 0:
                        break
                    d = _map(P, pl, L2, m, px + Lk[0] * tt, py + Lk[1] * tt, pz + Lk[2] * tt)[0]
                    if d < .003:
                        sh = 0.
                        break
                    tt += max(d * .9, .008)
                    if tt > 4:
                        break
                out[v, u, 12] = sh
                ao = 0.
                m = 0
                for i in range(N):
                    dd = (P[i, 23] - x) ** 2 + (P[i, 24] - y) ** 2 + (P[i, 25] - z) ** 2
                    if dd < (P[i, 10] + .35) ** 2:
                        L2[m] = i
                        m += 1
                for k in range(1, 4):
                    h = .06 * k
                    d = min(_map(P, pl, L2, m, x + nx * h, y + ny * h, z + nz * h)[0], z + nz * h if clip else 1e9)
                    ao += max(h - d, 0) / h / k
                out[v, u, 13] = ao / 1.83
            elif clip:
                # พื้น z=0 : คำนวณเงาทอด
                tg = oz / view[2]
                x, y = ox - view[0] * tg, oy - view[1] * tg
                m = _cull(P, L2, x, y, 0., Lk[0], Lk[1], Lk[2], .01)
                tt = .01
                for _ in range(60):
                    if m == 0:
                        break
                    d = _map(P, pl, L2, m, x + Lk[0] * tt, y + Lk[1] * tt, Lk[2] * tt)[0]
                    if d < .003:
                        out[v, u, 14] = 1
                        break
                    tt += max(d * .9, .008)
                    if tt > 6:
                        break
    return out


KEY = norm((-.42, .34, .84))   # ทิศแสงหลัก (ซ้ายบน) -> เงาทอดขวาล่าง


def camera(elev=30., az=45.):
    e, a = math.radians(elev), math.radians(az)
    view = np.array([math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e)])
    right = np.array([math.sin(a), -math.cos(a), 0])
    up = np.array([-math.sin(e) * math.cos(a), -math.sin(e) * math.sin(a), math.cos(e)])
    return right, up, view


def trace(sc, W, H, ax, ay, scale=S, elev=30., az=45., clip=True, far=12.):
    P = np.array(sc.rows, float)
    pl = np.array(sc.planes, float) if sc.planes else np.zeros((1, 4))
    r, u, v = camera(elev, az)
    G = _render(P, pl, W, H, float(ax), float(ay), r, u, v, float(scale), KEY, far, clip)
    return G, v
