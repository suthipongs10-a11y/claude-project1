// The mage: a purple robe with gold trim under a capelet with a moon clasp, and the archmage: midnight blue and white under a cape
// full of stars. Their hair, the witch's hat and five staffs. Cloth is a net of cones: columns that melt into each other, and a
// trim along the last row, so a skirt stays one skirt whatever the legs do under it.
#pragma once
namespace magic {
using Cloth = Net;
/** a skirt that goes around both legs: len down from the hips, R = half width of the hem, ease = room for another skirt under it, a0..a1 = the part that is there, 0 = front */
static Cloth skirt(Rig& r, int n, float len, float waist, float R, float th, float ease = 0, float a0 = 0, float a1 = 360) {
  if (r.ride) return saddle::skirt(r, len, waist, th, ease, a0, a1);
  Cloth c; c.n = n; c.l = 3; c.ring = a1 - a0 > 359; c.r[0] = th; c.r[1] = th; c.r[2] = th * 0.95f; const float knee = 6.4f, f = clampf((len - 6.0f) / 7.4f, 0, 0.62f);
  V Q[2][2], T[4]; for (int i = 0; i < 2; i++) { Q[0][i] = len < 8 ? mix(r.hip[i], r.kn[i], 0.62f) : r.kn[i]; Q[1][i] = len < 8 ? mix(r.hip[i], r.kn[i], 0.95f) : mix(r.kn[i], r.ank[i], f); T[i] = r.ank[i] + r.Rf[i] * V{0, 0.2f, -1.4f}; T[2 + i] = r.ank[i] + r.Rf[i] * V{0, -0.4f, 3.6f}; }
  V dn = norm(norm(mix(Q[1][0], Q[1][1], 0.5f) - r.P) + V{0, -0.35f, 0}), fw = norm(r.Rp.z - dn * dot(r.Rp.z, dn)), up = dn * -1.f; const M F{cross(up, fw), up, fw}; const float lift = clampf(r.wind.y, 0, 1); V dh = norm(V{r.drift.x, 0, r.drift.z});
  for (int j = 0; j < n; j++) { const float a = rad(a0 + (a1 - a0) * j / (c.ring ? n : n - 1)); V u{sinf(a), 0, cosf(a)}; c.p[j][0] = r.pp(u.x * waist, 1.0f, u.z * waist * 0.84f);
    for (int k = 0; k < 2; k++) { V q[6]; for (int i = 0; i < 6; i++) q[i] = F.inv((i < 2 ? Q[k][i] : T[i - 2]) - r.P); V m = mix(q[0], q[1], 0.5f); m.y = 0; m = m * (k ? 0.75f : 0.6f); const float base = k ? R * (1 + lift * 0.14f) : mixf(waist, R, len < 8 ? 0.6f : 0.62f), yy = k ? -len : len < 8 ? -len * 0.52f : -knee; float ext = base * (fabsf(u.z) > 0.5f ? 0.93f : 1), y = yy;
      for (int i = 0; i < 6; i++) { const V& s = q[i]; const float on = i < 2 ? 1 : clampf((s.y - yy + (k ? 0 : 4)) * 0.4f, 0, 1), e = (s.x - m.x) * u.x + (s.z - m.z) * u.z + 2.7f - th * 0.55f + ease; if (on > 0 && e > ext) { const float g = s.y - (i < 2 ? 0.f : 1.8f); if (g > y) y = mixf(y, g, clampf((e - base) / 3.0f, 0, 0.9f) * on); ext = mixf(ext, e, on); } } // a leg or a lifted foot pushes the cloth out and up
      V w = r.P + F * (m + u * ext + V{0, y, 0}) + r.drift * ((k ? 0.55f : 0.2f) * clampf(0.35f + dot(r.Rp * u, dh), 0.12f, 1)); if (k) w.y += lift * 1.2f; w.y = std::max(w.y, c.r[k + 1] + (k ? 0.35f : 1.6f)); c.p[j][k + 1] = w; } } return c; }

/** a short cape around the shoulders; raised arms lift it. gap = how far it stands open at the throat, in degrees */
static Cloth capelet(Rig& r, int n, float len, float R, float gap, float th) { Cloth c; c.n = n; c.l = 3; c.ring = gap <= 0; c.r[0] = th * 0.9f; c.r[1] = th; c.r[2] = th * 0.9f;
  V Q[2]; for (int i = 0; i < 2; i++) Q[i] = r.Rc.inv(mix(r.S[i], r.E[i], clampf(len * 0.13f, 0.3f, 0.8f)) - r.N); const float rest = -2.2f - 5.8f * clampf(len * 0.13f, 0.3f, 0.8f), sx = r.girl ? 5.2f : 5.8f;
  for (int j = 0; j < n; j++) { const float a = rad(gap * 0.5f + (360 - gap) * j / (c.ring ? n : n - 1)); V u{sinf(a), 0, cosf(a)}; c.p[j][0] = r.np(u.x * 2.9f, -0.9f, u.z * 2.8f - 0.2f); c.p[j][1] = r.np(u.x * sx, -2.5f + 0.7f * (1 - fabsf(u.x)), u.z * 3.9f - 0.2f);
    float ex = R, ez = R * 0.66f, y = -len; const int i = u.x > 0 ? 0 : 1; const float w = clampf(fabsf(u.x) * 1.25f - 0.1f, 0, 1); y += clampf(Q[i].y - rest, 0, 9) * 0.95f * w; V e{u.x * ex, 0, u.z * ez}; const float ax = fabsf(Q[i].x) + 2.6f - th * 0.5f; if (ax > ex) e.x = u.x * mixf(ex, ax, w); e.z += Q[i].z * 0.8f * w * w;
    V p = r.np(e.x, y, e.z - 0.3f); p = p + r.drift * (0.35f * clampf(-u.z + 0.2f, 0, 1)); c.p[j][2] = p; } return c; }

/** a cape: n columns from the shoulders, l points long. It keeps out of the robe, off the ground and out of the face */
static Cloth cape(Rig& r, int n, int l, float sl, float top, float wide, float free, float r0, float r1, float z0 = -3.0f) { Cloth c; c.n = n; c.l = l; V back = r.Rc.z * -1.f; back.y = 0; back = norm(back); V sd = r.Rc.x; sd.y = 0; sd = norm(sd);
  V w = r.wind; { const float f = dot(w, back); if (f < 0.12f) w = w + back * (0.12f - f); } const float rise = clampf(w.y, 0, 1); w.y = std::min(w.y, 0.2f); V dir = norm(mix(V{0, -1, 0} + back * 0.14f, w, free)); V up = norm(cross(sd, dir)); if (dot(up, back) < 0) up = up * -1.f; const float a0 = r.q.scarfPhase * 2 * PI; const size_t robe = r.m.p.size();
  for (int i = 0; i < l; i++) c.r[i] = mixf(r0, r1, i / (l - 1.f));
  for (int j = 0; j < n; j++) { const float s = n > 1 ? 2.f * j / (n - 1) - 1 : 0; V p = r.np(s * top, -1.5f - fabsf(s) * 0.8f, z0 + fabsf(s) * 0.9f); c.p[j][0] = p;
    for (int i = 1; i < l; i++) { const float u = i / (l - 1.f), a = a0 - i * 0.8f + s * 0.7f; V d = norm(dir + up * (sinf(a) * r.q.scarfAmp * (0.2f + u) * 0.28f) + sd * (cosf(a0 - i * 0.6f) * r.q.scarfAmp * 0.12f * u) + V{0, rise * (u * 1.1f - 0.2f), 0}); V q = p + d * sl + sd * (s * (wide - top) / (l - 1));
      for (int k = 0; k < 2; k++) { float push = 0; for (size_t g = 0; g < robe; g++) { const Prim& o = r.m.p[g]; if (o.mat == SKIN && o.a.y > r.N.y) continue; push = std::max(push, c.r[i] * 0.6f - sdPrim(o, q)); } if (push > 0) q = q + back * std::min(push, 3.0f); }
      if (q.y < c.r[i] + 0.35f) { q = q + back * ((c.r[i] + 0.35f - q.y) * 0.5f); q.y = c.r[i] + 0.35f; } q = r.rest(p, q, c.r[i] * 0.8f);
      const float far = (q.y * 0.891f + 7.0f) / 0.454f, h = hypotf(q.x, q.z); if (h > far) { q.x *= far / h; q.z *= far / h; } c.p[j][i] = p = q; } } return c; } // a hem dragged further back would leave the picture

/** a place on a piece of cloth, between rows i and i + 1 of column j, and a frame that looks away from the wearer: side = 1 for skirts, -1 for capes */
struct Pin { V p; M f; };
static Pin pin(const Cloth& c, int j, int i, float u, float side) { const int a = c.ring ? (j + c.n - 1) % c.n : std::max(j - 1, 0), b = c.ring ? (j + 1) % c.n : std::min(j + 1, c.n - 1); V p = mix(c.p[j][i], c.p[j][i + 1], u), y = norm(c.p[j][i] - c.p[j][i + 1]), z = norm(cross(c.p[b][i] - c.p[a][i], y)) * side; return {p + z * (mixf(c.r[i], c.r[i + 1], u) + 0.1f), {cross(y, z), y, z}}; }
/** part of a ring in the x-y plane of f, from angle a0 to a1 (0 = up): fat in the middle, r0 to r1 at the ends: a moon. bow = how far its sides come forward */
static void arc(Rig& r, V c, const M& f, float R, float a0, float a1, int n, float r0, float r1, int mat, float bias = 0, float bow = 0) { V p{}; for (int i = 0; i <= n; i++) { const float u = (float)i / n, a = rad(mixf(a0, a1, u)); V q = c + f * V{sinf(a) * R, cosf(a) * R, bow * (r0 > r1 ? (1 + cosf(a)) * 0.6f : sinf(a) * sinf(a))}; if (i) r.m.cone(p, q, mixf(r1, r0, sinf(PI * (i - 1.f) / n)), mixf(r1, r0, sinf(PI * u)), mat, 0, 0, bias); p = q; } }
/** a star in the x-y plane of f */
static void star(Rig& r, V c, const M& f, float R, float w, int n, int mat, float bias = 0, float turn = 0) { for (int i = 0; i < n; i++) { const float a = rad(turn) + i * 2 * PI / n; r.m.cone(c, c + f * V{sinf(a) * R, cosf(a) * R, 0}, w, 0.3f, mat, 0, 0, bias); } }

// ------------------------------------------------------------------ clothes
/** what is under the robe: stockings and boots with a golden cuff; deep = under a robe so long that thighs and cuffs never show */
static void legs(Rig& r, int cloth, int boot, bool deep = false) { Model& m = r.m; const float t = r.girl ? 0.88f : 1; for (int i = 0; i < 2; i++) { V h = r.hip[i], k = r.kn[i], a = r.ank[i], d = norm(a - k); const M& F = r.Rf[i]; if (!deep) m.cone(h, k, 2.8f * t, 2.4f * t, cloth, 1, 1.2f, -0.03f); m.cone(k, mix(k, a, 0.5f), 2.4f * t, 2.3f * t, cloth, 1, 1.2f, -0.03f);
    m.cone(mix(k, a, 0.42f), a, 2.65f * t, 2.3f * t, boot, 2, 0.8f, 0.08f); if (!deep) m.cone(mix(k, a, 0.36f), mix(k, a, 0.36f) + d * 1.0f, 2.95f * t, 2.9f * t, GOLD, 0, 0, 0.12f); m.cone(a + F * V{0, -0.1f, -0.7f}, a + F * V{0, -0.55f, 3.6f}, 2.2f * t, 1.75f * t, boot, 2, 0.8f, 0.08f); } }
/** wide sleeves that hang from the forearm, their mouth edged with cuff; and the hands */
static void sleeves(Rig& r, int upper, int lower, int cuff, int lining, float wide) { Model& m = r.m; const float k = r.girl ? 0.88f : 1; for (int i = 0; i < 2; i++) { const V S = r.S[i], E = r.E[i], W = r.W[i], h = r.hd[i], a = mix(E, W, 0.50f); V g = V{0, -1, 0} + r.drift * 0.2f + r.Rc.z * -0.2f; g = norm(g - h * dot(g, h)); const M F{cross(h, g), h, g}; const float R = 2.5f * k * wide;
    m.cone(S, E, 2.6f * k, 2.3f * k, upper, 4 + i, 1.0f); m.cone(E, a, 2.3f * k, 2.65f * k * wide, lower, upper == lower ? 4 + i : 12 + i, 1.0f, 0.01f); m.cone(mix(E, W, 0.15f) + g * 0.6f, a + g * (1.3f * wide), 1.8f * k, 2.4f * k * wide, lower, upper == lower ? 4 + i : 12 + i, 1.4f, -0.02f);
    V c = a + h * (1.5f * wide) + g * (0.7f * wide); m.torus(c, F, R, 0.85f, 1.22f, cuff, 0, 0.04f); m.ell(c + h * 0.2f, F, {R, 1.0f, R * 1.25f}, lining, 0, 0, -0.12f); m.cone(mix(E, W, 0.7f), r.palm[i], 1.75f * k, 1.75f * k, SKIN, 0, 0, 0.04f); } }
/** a tall collar: highest beside the head, lower at the nape, open at the throat, with a rim */
static void collar(Rig& r, int n, float gap, float lo, float hi, float h, float nape, float w, int mat, int rim) { V p{}; for (int j = 0; j < n; j++) { const float a = rad(gap * 0.5f + (360 - gap) * j / (n - 1)), b = smooth((1 - cosf(a)) * 0.8f), y = h * mixf(b, nape, clampf(-cosf(a) * 1.6f - 0.3f, 0, 1)); V u{sinf(a), 0, cosf(a)}; V q = r.np(u.x * lo, -1.2f, u.z * lo * 0.9f - 0.4f), t = r.np(u.x * hi, y, u.z * hi * 0.86f - 1.2f); r.m.cone(q, t, w, w * 0.8f, mat, 15, 1.6f, j & 1 ? 0.03f : -0.02f); if (j) r.m.cone(p, t, 0.75f, 0.75f, rim, 0, 0, 0.06f); p = t; } }

static void apprentice(Rig& r) { Model& m = r.m; const bool girl = r.girl; legs(r, PANTS, BOOT); Cloth o;
  if (girl) { Cloth u = skirt(r, 10, 10.6f, 2.8f, 5.7f, 1.8f); o = skirt(r, 10, 7.7f, 3.1f, 6.7f, 1.9f, 0.6f); sew(r, u, RAG, 8, 1.6f, 0.05f, 0.03f, 1); sew(r, o, TUNIC, 3, 1.8f, 0.045f); trim(r, o, GOLD, 1.6f, 1.1f); }
  else { o = skirt(r, 10, r.q.floor ? 8.0f : 12.2f, 3.3f, 6.7f, 2.2f); sew(r, o, TUNIC, 3, 2.0f, 0.05f); trim(r, o, GOLD, 1.75f, 1.0f); }
  Pin b = pin(o, 5, girl ? 0 : 1, girl ? 0.75f : 0.05f, 1); arc(r, b.p + b.f.z * 0.4f, b.f, 2.3f, 80, 370, 6, 1.2f, 0.5f, GOLD, 0.12f); // a crescent on the back
  for (int s = -1; s <= 1; s += 2) m.cone(r.pp(s * (girl ? 1.1f : 1.5f), 1.5f, 0), r.cp(s * (girl ? 1.7f : 1.9f), 1.6f, 0), girl ? 3.1f : 3.7f, girl ? 3.6f : 4.0f, TUNIC, 3, 2.2f);
  M belt = mul(r.Rp, rotZ(rad(-4))); m.torus(r.pp(0, 2.6f, 0), belt, girl ? 3.6f : 4.2f, 1.05f, 0.86f, GOLD, 0, 0.03f); m.ell(r.pp(0, 2.6f, girl ? 4.3f : 4.9f), belt, {1.5f, 1.5f, 0.9f}, BLADE, 0, 0, 0.1f);
  r.chain(r.pp(girl ? 1.6f : 2.0f, 2.0f, girl ? 4.2f : 4.8f), 0.3f, 3, 2.1f, 0.9f, 1.15f, RAG, 0.8f, 0, 0, 0.05f, GOLD); // the end of the sash
  sleeves(r, TUNIC, TUNIC, GOLD, DARK, girl ? 0.95f : 1.05f); Cloth c = capelet(r, 10, girl ? 5.0f : 5.6f, girl ? 6.6f : 7.6f, 0, 1.8f); sew(r, c, SHEATH, 9, 1.8f, 0.03f, 0.03f); trim(r, c, GOLD, 1.05f, 0.9f);
  m.torus(r.np(0, -1.1f, 0), mul(r.Rc, rotX(rad(6))), girl ? 4.5f : 5.0f, 1.7f, 0.98f, RAG, 0, 0.12f); arc(r, r.np(0, -1.5f, girl ? 6.2f : 6.7f), mul(r.Rc, rotX(rad(-24))), 1.8f, 45, 315, 6, 0.85f, 0.4f, GOLD, 0.14f); // a pale collar, held by a moon
  r.head(); }

/** a few big stars and some dust on the cape */
static void dust(Rig& r, const Cloth& c) { struct D { int j, i; float u, R; }; static const D l[] = {{1, 2, 0.3f, 1.9f}, {3, 3, 0.4f, 1.9f}, {2, 4, 0.7f, 1.7f}, {0, 4, 0.2f, 0}, {4, 1, 0.8f, 0}, {4, 4, 0.8f, 0}, {1, 4, 0.9f, 0}, {2, 2, 0.9f, 0}, {0, 2, 0.4f, 0}};
  for (const D& d : l) { if (d.i + 1 >= c.l) continue; Pin b = pin(c, d.j, d.i, d.u, -1); if (d.R > 0) for (int k = 0; k < 2; k++) { V x = (k ? b.f.x : b.f.y) * d.R; r.m.cone(b.p - x, b.p + x, 0.72f, 0.72f, CREAM, 0, 0, 0.3f); } else r.m.ell(b.p, b.f, {1.0f, 1.0f, 0.8f}, GOLD, 0, 0, 0.3f); } }

static void archmage(Rig& r) { Model& m = r.m; const bool girl = r.girl; m.iris = 0x7a3fd0; m.iris2 = 0xc79bff; legs(r, PANTS, girl ? CREAM : BOOT, true);
  if (girl) { Cloth u = skirt(r, 10, 11.6f, 2.9f, 6.4f, 1.9f), o = skirt(r, 8, 7.4f, 3.2f, 6.8f, 1.9f, 0.9f, 34, 326); sew(r, u, CREAM, 8, 1.8f, 0.05f, 0, 1); m.cone(u.p[0][0], u.p[0][1], 1.9f, 1.9f, CREAM, 8, 1.8f, -0.05f); trim(r, u, GOLD, 1.3f, 1.0f); sew(r, o, TUNIC, 3, 1.8f, 0.04f); trim(r, o, GOLD, 1.2f, 0.9f); }
  else { Cloth u = skirt(r, 10, 12.2f, 3.1f, 6.3f, 2.0f), o = skirt(r, 8, 9.4f, 3.5f, 7.1f, 2.0f, 0.9f, 36, 324); sew(r, u, CREAM, 8, 2.0f, 0.05f, 0, 1); m.cone(u.p[0][0], u.p[0][1], 2.0f, 2.0f, CREAM, 8, 2.0f, -0.05f); trim(r, u, GOLD, 1.6f, 1.0f); sew(r, o, TUNIC, 3, 2.0f, 0.04f); trim(r, o, GOLD, 1.2f, 0.9f); }
  for (int s = -1; s <= 1; s += 2) { m.cone(r.pp(s * (girl ? 1.1f : 1.5f), 1.5f, 0), r.cp(s * (girl ? 1.7f : 1.9f), 1.6f, 0), girl ? 3.1f : 3.7f, girl ? 3.6f : 4.0f, TUNIC, 3, 2.2f); m.cone(r.cp(s * 0.8f, 3.2f, girl ? 3.0f : 3.3f), r.pp(s * 0.6f, 3.6f, girl ? 2.8f : 3.4f), 1.2f, 1.1f, CREAM, 11, 1.0f, 0.04f); }
  M belt = mul(r.Rp, rotZ(rad(-4))); m.torus(r.pp(0, 2.6f, 0), belt, girl ? 3.7f : 4.3f, 1.05f, 0.86f, GOLD, 0, 0.03f); m.ell(r.pp(0, 2.6f, girl ? 4.4f : 5.0f), belt, {1.4f, 1.4f, 0.9f}, BLADE, 0, 0, 0.1f);
  sleeves(r, TUNIC, girl ? CREAM : TUNIC, GOLD, PANTS, girl ? 1.0f : 1.12f);
  Cloth c = cape(r, 5, 7, girl ? 3.7f : 4.0f, girl ? 4.6f : 5.4f, girl ? 7.2f : 8.8f, 0.62f, 1.7f, 1.8f), in; in.n = 3; in.l = 5; for (int j = 0; j < 3; j++) for (int i = 0; i < 5; i++) { Pin b = pin(c, j * 2, std::min(i + 2, 5), i == 4 ? 1 : 0, -1); in.p[j][i] = mix(c.p[j * 2][i + 2], c.p[2][i + 2], 0.12f) - b.f.z * 0.6f; in.r[i] = 1.8f; }
  sew(r, c, SHEATH, 9, 2.4f, 0.03f); trim(r, c, GOLD, 1.2f, 1.0f); sew(r, in, RAG, 10, 2.0f, 0.02f, 0.22f); dust(r, c);
  collar(r, 9, 100, 3.8f, girl ? 7.4f : 8.6f, girl ? 3.6f : 5.2f, 0.25f, 1.3f, SHEATH, GOLD);
  arc(r, r.np(0, -2.4f, 4.8f), mul(r.Rc, rotX(rad(-12))), 1.9f, 45, 315, 5, 1.0f, 0.4f, GOLD, 0.14f);
  if (!girl) arc(r, r.cp(0, 10.8f, -11.0f), mul(r.Rc, rotX(rad(-6))), 11.6f, 44, 316, 12, 1.9f, 0.45f, GOLD, 0.08f, 2.6f); // a floating moon behind him, a floating star ring behind her
  else { const M F = mul(r.Rc, rotX(rad(-8))); V o = r.cp(0, 8.6f, -10.6f); arc(r, o, F, 9.6f, 0, 360, 14, 0.75f, 0.75f, GOLD, 0.1f, 1.8f); for (int i = 0; i < 8; i++) { const float e = i * PI / 4; V u = F * V{sinf(e), cosf(e), 0}, b = o + F.z * (1.8f * sinf(e) * sinf(e)); m.cone(b + u * 9.6f, b + u * (i & 1 ? 11.4f : 12.8f), 1.1f, 0.3f, GOLD, 0, 0, 0.1f); } }
  r.head(); }
static void body(Rig& r) { r.adv ? archmage(r) : apprentice(r); }

// ------------------------------------------------------------------ hair and hat
static void hair(Rig& r) { Model& m = r.m; const bool girl = r.girl; m.ell(r.hp(0, 2.1f, -1.8f), r.Rh, {7.6f, 6.8f, 6.8f}, HAIR, 7, 1.0f, 0.02f); m.ell(r.hp(0, -1.6f, -3.2f), r.Rh, {7.2f, 6.0f, 4.9f}, HAIR, 7, 1.0f, -0.04f);
  for (int k = -2; k <= 2; k++) { V a = r.hp(k * 1.5f, 7.2f - abs(k) * 0.4f, -0.6f), b = r.hp(k * 2.7f, 3.4f, -7.3f + abs(k) * 0.9f), c = r.hp(k * 2.4f, -4.6f, -7.0f + abs(k) * 0.5f); m.cone(a, b, 1.6f, 2.0f, HAIR, 0, 0, (k & 1) ? -0.10f : 0.05f); m.cone(b, c, 2.0f, 1.9f, HAIR, 0, 0, (k & 1) ? -0.10f : 0.05f); } // combed back from the crown
  if (girl) { r.locks({{1.2f, 6.0f, 3.0f, -6.2f, 1.8f, 6.2f, 2.3f, 0.04f}, {1.6f, 6.2f, 3.2f, -2.4f, 2.8f, 7.8f, 2.1f, 0.12f}, {2.6f, 6.0f, 3.2f, 3.0f, 2.8f, 7.6f, 1.9f, -0.02f}, {3.2f, 5.8f, 2.6f, 6.8f, 1.0f, 5.4f, 2.2f, 0.05f}});
    for (int s = -1; s <= 1; s += 2) r.chain(r.hp(s * 6.9f, 1.0f, 1.8f), 0.18f, 5, 2.9f, 2.0f, 0.7f, HAIR, s * 0.6f, 0, 0, s > 0 ? 0.0f : 0.05f, -1, 0.5f);
    for (int k = -2; k <= 2; k++) r.chain(r.hp(k * 2.4f, -1.5f, -6.6f + abs(k) * 0.7f), 0.48f, 7, k & 1 ? 3.3f : 3.0f, 2.6f, 0.9f, HAIR, k * 0.7f, 0, 0, (k & 1) ? -0.06f : 0.05f, -1, 0.8f);
    star(r, r.hp(6.6f, 3.6f, 4.0f), mul(r.Rh, rotY(rad(50))), 2.8f, 1.1f, 5, GOLD, 0.14f); }
  else { r.locks({{0.0f, 6.0f, 3.2f, -6.0f, 1.6f, 6.2f, 2.3f, 0.06f}, {-0.4f, 6.2f, 3.4f, -3.2f, 3.0f, 7.6f, 1.9f, 0.12f}, {0.8f, 6.0f, 3.2f, 6.0f, 1.6f, 6.2f, 2.3f, 0.02f}, {0.8f, 6.2f, 3.4f, 2.2f, 3.4f, 7.8f, 1.8f, -0.05f}, {-6.6f, 2.8f, 2.0f, -7.2f, -5.6f, 4.0f, 1.7f, 0.05f}, {6.6f, 2.8f, 2.0f, 7.2f, -5.6f, 4.0f, 1.7f, -0.02f}, {-3.4f, -2.6f, -5.6f, -1.2f, -8.0f, -8.4f, 2.8f, -0.03f}, {3.4f, -2.6f, -5.6f, 1.2f, -8.0f, -8.4f, 2.8f, -0.06f}});
    V a = r.hp(0, -6.8f, -8.6f); for (int k = -1; k <= 1; k += 2) r.chain(a + r.Rh * V{k * 0.8f, 0, 0}, 0.48f, 6, 3.2f, 1.8f, 1.0f, HAIR, k * 0.3f, 0, 0, k * 0.05f, -1, 0.8f); m.ell(a, r.Rh, {2.5f, 1.3f, 2.1f}, GOLD, 0, 0, 0.06f); } }

/** the big pointed hat with a bent tip, a pale band and a jewel */
static void witch(Rig& r) { Model& m = r.m; M T = mul(r.Rh, rotX(rad(-13))); V b = r.hp(0, 4.6f, -1.4f), c1 = b + T * V{0, 6.0f, -1.0f}, c2 = b + T * V{0.6f, 12.2f, -3.6f}, c3 = c2 + norm(T * V{0.5f, 0.45f, -0.9f} + r.wind * 0.45f) * 6.6f;
  m.ell(b, T, {13.2f, 1.25f, 12.6f}, SHEATH, 10, 1.4f, 0.03f); m.torus(b + T * V{0, 0.2f, 0}, T, 12.2f, 0.8f, 0.95f, GOLD, 0, -0.02f); m.cone(b + T * V{0, 1.0f, 0}, c1, 7.0f, 5.0f, SHEATH, 10, 1.4f); m.cone(c1, c2, 5.0f, 2.8f, SHEATH, 10, 1.4f, 0.02f); m.cone(c2, c3, 2.8f, 0.7f, SHEATH, 10, 1.4f, 0.05f); m.ell(c3, T, {1.4f, 1.4f, 1.4f}, GOLD, 0, 0, 0.1f);
  m.torus(b + T * V{0, 2.1f, -0.2f}, T, 6.5f, 1.15f, 1, RAG); m.ell(b + T * V{0, 2.4f, 7.2f}, T, {1.7f, 1.9f, 0.9f}, BLADE, 0, 0, 0.12f); }

// ------------------------------------------------------------------ staffs
/** the web of the night queen: the shaft bends like the leg of a spider and from its claw hangs a ring full of shining threads, with a violet crystal in the middle and drops of dew below. o = away from the wearer */
static void weaver(Rig& r, V t, V d, V s, V f, float lo, float a) { Model& m = r.m; const M B{s, d, f}; auto at = [&](float x, float y, float z = 0) { return t + s * x + d * y + f * z; };
  m.cone(t - d * lo, t - d * 7.0f, 0.8f, 0.95f, PLATE, 0, 0, 0.06f); m.cone(t - d * 7.0f, t, 0.95f, 1.2f, PLATE, 0, 0, 0.06f); m.cone(t - d * lo, t - d * (lo + 2.4f), 1.2f, 0.3f, STEEL, 0, 0, 0.06f); for (float y : {-13.4f, -6.0f, -1.6f}) m.torus(at(0, y), B, 1.15f, 0.6f, 1, STEEL, 0, 0.08f);
  const V p[7] = {at(0, 0), at(-1.0f, 3.4f), at(-0.6f, 7.6f), at(1.6f, 11.0f), at(5.2f, 12.8f), at(8.4f, 11.8f), at(9.6f, 9.0f)}; static const float R[7] = {1.35f, 1.7f, 1.25f, 1.6f, 1.1f, 0.95f, 0.35f}; for (int i = 0; i < 6; i++) m.cone(p[i], p[i + 1], R[i], R[i + 1], PLATE, 0, 0, 0.05f + 0.02f * i); // joints like those of a leg, with thorns
  m.cone(p[1], at(-3.8f, 5.2f), 1.1f, 0.3f, STEEL, 0, 0, 0.0f); m.cone(p[3], at(0.0f, 14.6f), 1.2f, 0.3f, STEEL, 0, 0, 0.06f); m.cone(p[4], at(5.4f, 16.0f), 1.0f, 0.3f, STEEL, 0, 0, 0.06f);
  const float w = 0.10f * sinf(a); const V dn = norm(d * -1.f + s * w), sd = norm(s + d * w), c = at(8.2f, 9.4f) + dn * 8.0f; auto on = [&](float g, float k, float z = 0) { return c + sd * (sinf(g) * k) + dn * (-cosf(g) * k) + f * z; };
  m.ell(c, M{sd, dn * -1.f, f}, {6.8f, 6.8f, 0.45f}, DARK, 0, 0, -0.30f); m.torus(c, M{sd, f, dn * -1.f}, 6.9f, 0.8f, 1, STEEL, 0, 0.06f); // a pane of night, so that the threads are seen
  for (int z = -1; z <= 1; z += 2) for (int i = 0; i < 6; i++) { const float g = i * PI / 3; const int thread = r.icon ? SLIME : BLADE; m.cone(on(g, 1.0f, z * 0.6f), on(g, 6.4f, z * 0.6f), 0.40f, 0.40f, thread); if (!r.icon) m.cone(on(g, 4.4f, z * 0.6f), on(g + PI / 3, 4.4f, z * 0.6f), 0.36f, 0.36f, thread, 0, 0, -0.3f); }
  for (int i = 0; i < 6; i++) if (i != 3) { const float g = i * PI / 3 + 0.3f; m.cone(on(g, 7.2f), on(g + 0.10f, 9.6f), 1.0f, 0.3f, STEEL, 0, 0, 0.10f); } // the ring has claws of its own
  const float w2 = r.icon ? 2.7f : 2.0f; m.cone(c + dn * 0.2f, c - dn * (w2 * 1.6f), w2, 0.4f, SLIME, 0, 0, 0.20f); m.cone(c + dn * 0.2f, c + dn * (w2 * 1.8f), w2, 0.4f, SLIME, 0, 0, 0.10f);
  for (int i = -1; i <= 1; i++) { V q = c + sd * (i * 3.8f) + dn * (i ? 6.0f : 7.2f); const V g = r.q.laid > 0.5f ? dn : norm(V{0, -1, 0} + (r.stowed() || r.icon ? V{0, 0, 0} : r.wind * 0.25f) + V{0.12f * sinf(a + i), 0, 0}); const V e = q + g * (i ? 3.0f : 4.6f); m.cone(q, e, 0.32f, 0.32f, BLADE); m.cone(e - g * 0.6f, e + g * 1.2f, 0.4f, 1.0f, SLIME, 0, 0, 0.16f); } }
/** the blood-red sun of the far desert, borne on golden wings: flames all round it, a white heart */
static void sirocco(Rig& r, V t, V d, V s, V f, float lo, float a) { Model& m = r.m; const M B{s, d, f}; auto at = [&](float x, float y, float z = 0) { return t + s * x + d * y + f * z; };
  m.cone(t - d * lo, t, 0.9f, 1.05f, SCARF, 0, 0, 0.0f); m.cone(t - d * lo, t - d * (lo + 2.6f), 1.35f, 0.3f, GOLD, 0, 0, 0.1f); for (float y : {-12.6f, -5.0f, -2.4f}) m.torus(at(0, y), B, 1.1f, 0.65f, 1, GOLD, 0, 0.08f); m.cone(at(0, -1.0f), at(0, 1.8f), 1.3f, 2.3f, GOLD, 0, 0, 0.04f);
  const V c = at(0, 8.4f); m.ell(c, B, {4.8f, 4.8f, 1.4f}, SLIME, 0, 0, -0.16f); m.ell(c, B, {2.7f, 2.7f, 2.1f}, SLIME, 0, 0, 0.60f); m.torus(c, M{s, f, d}, 5.1f, 0.95f, 1, GOLD, 0, 0.10f); // red, with a white heart and a golden rim
  for (int i = 0; i < 12; i++) { const float g = (i + 0.5f) * PI / 6, b = 0.7f * sinf(a + i * 2.1f), up = 0.5f + 0.5f * cosf(g), l = (i & 1 ? 7.4f : 8.6f) + 1.8f * up + b; if (cosf(g) < -0.3f) continue; const V u = s * sinf(g) + d * cosf(g), v = s * cosf(g) - d * sinf(g); m.cone(c + u * 5.6f, c + u * l + v * (0.9f + 0.3f * b), 1.3f, 0.3f, SLIME, 0, 0, i & 1 ? -0.22f : -0.02f); }
  static const float F[5][3] = {{14.6f, 14.0f, 1.55f}, {15.2f, 9.6f, 1.55f}, {13.6f, 5.4f, 1.5f}, {10.8f, 1.8f, 1.4f}, {7.4f, -1.0f, 1.2f}}; for (int k = -1; k <= 1; k += 2) { line(m, {at(k * 1.6f, 1.6f, -0.6f), at(k * 7.0f, 4.0f, -0.8f), at(k * 11.0f, 8.6f, -0.8f)}, 1.7f, 1.3f, GOLD, 0.12f); for (int i = 0; i < 5; i++) { const V e = at(k * F[i][0], F[i][1], -0.8f - 0.25f * i), b = at(k * (2.4f + (4 - i) * 1.4f), 1.4f + (4 - i) * 1.25f, -0.8f - 0.2f * i), q = mix(b, e, 0.68f) - d * 0.5f; m.cone(b, q, 1.2f, F[i][2], GOLD, 0, 0, i & 1 ? -0.10f : 0.06f); m.cone(q, e, F[i][2], 0.35f, i & 1 ? SCARF : GOLD, 0, 0, 0.12f); } } } // five feathers on either side
static void staffs(Rig& r, int k) { Model& m = r.m; const Pose& q = r.q; V d, g; float lo = 14, hi = 10.5f; if (r.stowed()) { d = mul(r.Rc, rotZ(rad(-30))).y; g = r.cp(0.4f, -1.4f, r.adv ? -13.0f : -7.0f); lo = 13; hi = 9.5f; } else { d = norm(q.swordDir); g = r.palm[1]; } if (r.icon) g = V{0, 30, 0} - d * 3.0f;
  const M A = mul(axes(d), rotY(rad(r.icon ? 0 : 24))), B = k >= 5 ? flatten(r, A) : A; const V t = g + d * hi, s = B.x, f = B.z; // turned a little, so that a flat head is never seen edge on
  if (k >= 5) { const float a = q.scarfPhase * 2 * PI, top = r.stowed() ? 9.0f : k == 5 ? 11.0f : 14.0f, R = k == 5 ? 13.0f : 14.5f, back = r.stowed() || r.icon ? 0 : slide(g, d, top + (k == 5 ? 5.0f : 6.0f), R), hold = dot(B.x, r.palm[1] - r.C) < 0 && !r.icon ? -1.f : 1.f; r.mid = g + d * (3.0f - back); // the two great ones: held higher up, so that they shine above the head and not before the face
    const V u = g + d * (top - back); return k == 5 ? weaver(r, u, d, B.x * hold, B.z * hold, r.icon ? 15.0f : top + 11.5f - back * 0.6f, a) : sirocco(r, u, d, B.x, B.z, r.icon ? 15.0f : top + 11.5f - back * 0.6f, a); }
  r.mid = g + d * 3.0f; const float a = q.scarfPhase * 2 * PI; auto at = [&](float x, float y, float z) { return t + s * x + d * y + f * z; };
  if (k == 0) { // oak: a straight stick, three twigs around a small blue crystal, one leaf
    m.cone(g - d * lo, g - d * 2.0f, 0.85f, 1.0f, HORN); m.cone(g - d * 2.0f, t, 1.0f, 1.25f, HORN, 0, 0, 0.03f); m.ell(g + d * 5.4f, B, {1.45f, 1.2f, 1.45f}, HORN, 0, 0, -0.06f); for (int i = 0; i < 3; i++) { V o = B * V{cosf(i * 2.094f + 0.5f), 0, sinf(i * 2.094f + 0.5f)}; m.cone(t - d * 0.4f, t + d * 2.2f + o * 2.5f, 1.0f, 0.8f, HORN); m.cone(t + d * 2.2f + o * 2.5f, t + d * 5.4f + o * 2.0f, 0.8f, 0.4f, HORN, 0, 0, 0.05f); }
    m.cone(at(0, 3.2f, 0), at(0, 4.4f, 0), 1.0f, 1.7f, SLIME, 0, 0, 0.06f); m.cone(at(0, 4.4f, 0), at(0, 7.0f, 0), 1.7f, 0.3f, SLIME, 0, 0, 0.12f); m.ell(g + d * 6.4f + s * 1.9f, mul(B, rotZ(rad(-50))), {0.9f, 1.8f, 0.6f}, LEAF, 0, 0, 0.1f); }
  if (k == 1) { // the crooked root of the forest, a drop of mint light in its curl
    m.cone(g - d * lo, g + d * 11.0f, 0.9f, 1.0f, HORN); V c = g + d * 11.0f, p = c; for (int i = 0; i < 6; i++) { float e = -PI / 2 + i * PI * 1.45f / 5; V n = c + d * (4.2f + 4.0f * sinf(e)) + s * (4.0f * cosf(e)); m.cone(p, n, 1.15f - i * 0.08f, 1.07f - i * 0.08f, HORN, 0, 0, 0.03f * (i & 1)); p = n; } m.ell(c + d * 4.6f, B, {2.0f, 2.7f, 2.0f}, SLIME, 0, 0, 0.14f); m.ell(g + d * 6.4f + s * 1.2f, B, {0.9f, 1.5f, 0.6f}, LEAF, 0, 0, 0.1f); }
  if (k == 2) { // rime: two prongs of frozen steel, a big snow star floats above them
    m.cone(g - d * lo, t, 0.85f, 0.95f, STEEL); m.cone(g - d * lo, g - d * (lo + 2.0f), 1.0f, 0.3f, SLIME, 0, 0, 0.1f); m.ell(t, B, {1.7f, 1.3f, 1.7f}, STEEL, 0, 0, 0.06f); for (int i = -1; i <= 1; i += 2) { m.cone(t, at(i * 4.4f, 0.8f, 0), 1.15f, 1.0f, STEEL); m.cone(at(i * 4.4f, 0.8f, 0), at(i * 5.8f, 4.8f, 0), 1.0f, 0.4f, STEEL, 0, 0, 0.08f); }
    V c = at(0, 8.0f + 0.3f * sinf(a), 0); for (int i = 0; i < 6; i++) { const float e = (i + 0.5f) * PI / 3; m.cone(c, c + B * V{sinf(e) * 6.0f, cosf(e) * 6.0f, 0}, 1.15f, 0.6f, SLIME, 0, 0, 0.10f); } for (int i = -1; i <= 1; i += 2) m.cone(c, c + f * (i * 4.4f), 1.2f, 0.5f, SLIME, 0, 0, 0.12f); m.ell(c, B, {1.8f, 1.8f, 1.8f}, SLIME, 0, 0, 0.3f); }
  if (k == 3) { // ember: a black rod, claws of iron around a burning coal
    m.cone(g - d * lo, t, 0.95f, 1.05f, PLATE); m.cone(g - d * lo, g - d * (lo + 1.6f), 1.2f, 0.4f, PLATE); for (int i = 0; i < 3; i++) m.torus(g + d * (4.5f + i * 2.6f), B, 1.0f, 0.55f, 1, SCARF, 0, 0.1f); m.ell(at(0, 5.0f, 0), B, {2.7f, 3.0f, 2.7f}, SLIME, 0, 0, 0.12f);
    for (int i = 0; i < 4; i++) { V o = B * V{cosf(i * PI / 2 + 0.4f), 0, sinf(i * PI / 2 + 0.4f)}; m.cone(t - d * 0.6f, t + d * 2.0f + o * 3.4f, 1.3f, 1.1f, PLATE); m.cone(t + d * 2.0f + o * 3.4f, t + d * 6.0f + o * 3.7f, 1.1f, 0.9f, PLATE); m.cone(t + d * 6.0f + o * 3.7f, t + d * 9.6f + o * 1.8f, 0.9f, 0.3f, SCARF, 0, 0, 0.1f); } }
  if (k == 4) { // star: white and gold, a great ring, a star inside, two small ones on their way around it
    m.cone(g - d * lo, t, 0.9f, 1.0f, CREAM); m.cone(g - d * lo, g - d * (lo + 1.8f), 1.2f, 0.3f, GOLD, 0, 0, 0.1f); m.torus(g + d * 3.4f, B, 1.0f, 0.6f, 1, GOLD, 0, 0.1f); m.torus(g + d * 8.4f, B, 1.0f, 0.6f, 1, GOLD, 0, 0.1f); m.cone(t - d * 0.6f, at(0, 1.2f, 0), 1.6f, 1.0f, GOLD); for (int i = -1; i <= 1; i += 2) m.cone(at(0, -0.4f, 0), at(i * 4.0f, -1.6f, 0), 1.0f, 0.35f, GOLD, 0, 0, 0.05f);
    V c = at(0, 7.0f, 0); m.torus(c, M{s, f, d}, 6.2f, 0.95f, 1, GOLD, 0, 0.05f); star(r, c, B, 4.3f, 1.35f, 5, HORN, 0.18f); for (int i = -1; i <= 1; i += 2) m.cone(c, c + f * (i * 2.4f), 1.4f, 0.3f, HORN, 0, 0, 0.18f); for (int i = 0; i < 2; i++) { V o = c + s * (8.6f * cosf(a + i * PI)) + d * (2.6f * sinf(a + i * PI)) + f * (7.0f * sinf(a + i * PI)); m.ell(o, B, {1.45f, 1.45f, 1.45f}, SLIME, 0, 0, 0.2f); } } }

static Enlist mages([] {
  palette("mage", {{PANTS, {0x1c1440, 0x2a1d5c, 0x3c2c82, 0x523ea4, 0x7359c8}}, {TUNIC, {0x1c1440, 0x33246e, 0x4f3aa0, 0x7359c8, 0xa58ce6}}, {SHEATH, {0x1a1138, 0x2e1f62, 0x483492, 0x6a50bc, 0x9a82e0}}, {RAG, {0x33265a, 0x5a4a94, 0x8a78c4, 0xb9aae4, 0xe4dcfa}}, {BOOT, {0x2c1424, 0x552a30, 0x84483a, 0xb07050, 0xdca474}}, {DARK, {0x120c28, 0x1e1442, 0x2e205e, 0x483486, 0x7058b4}}});
  palette("mage2", {{PANTS, {0x12143a, 0x1e2458, 0x303a80, 0x4c5cac, 0x7c90d8}}, {BOOT, {0x14163a, 0x242a5c, 0x3a4688, 0x5a6cb4, 0x90a4e0}}, {TUNIC, {0x0e1640, 0x1a2c6e, 0x2a489e, 0x4a74cc, 0x8cb4f4}}, {SHEATH, {0x0c0e32, 0x181c58, 0x2a2e84, 0x464cb4, 0x7c84e4}}, {CREAM, {0x5a5c90, 0x9a9eca, 0xd0d4ee, 0xf2f4fc, 0xffffff}}, {RAG, {0x2a1a6a, 0x4a30a4, 0x7850d8, 0xa884f4, 0xdcc8ff}}});
  palette("hair_mage2", {{HAIR, {0x4a3a7c, 0x7e6cb4, 0xb4a4de, 0xdcd2f6, 0xffffff}}});
  palette("hat_witch", {{SHEATH, {0x1a1138, 0x2e1f62, 0x483492, 0x6a50bc, 0x9a82e0}}, {RAG, {0x33265a, 0x5a4a94, 0x8a78c4, 0xb9aae4, 0xe4dcfa}}});
  palette("arm_oak", {{HORN, {0x4a2c1c, 0x7a4e2a, 0xb07c42, 0xdaac68, 0xf8dca4}}, {SLIME, {0x16307c, 0x2456c0, 0x3c8cf0, 0x8cc8ff, 0xffffff}}});
  palette("arm_staff", {{HORN, {0x3a2620, 0x5e402e, 0x8a6244, 0xb68c62, 0xe0bc90}}, {SLIME, {0x125c54, 0x1f9a80, 0x4cdcb0, 0xa4f8d8, 0xffffff}}});
  palette("arm_rime", {{STEEL, {0x24406e, 0x3e6ea4, 0x74a8d4, 0xb8e0f4, 0xffffff}}, {SLIME, {0x2c5c9c, 0x4c9cd8, 0x86d2f4, 0xc8f2fe, 0xffffff}}});
  palette("arm_ember", {{PLATE, {0x120c14, 0x261a26, 0x443040, 0x705262, 0xb09092}}, {SCARF, {0x5a1410, 0xa42c14, 0xe85c20, 0xffa040, 0xffe08c}}, {SLIME, {0x9a2408, 0xe04c10, 0xff8c20, 0xffd050, 0xfffbd0}}});
  palette("arm_star", {{CREAM, {0x6a6494, 0xa4a0c8, 0xd8d6ec, 0xf6f4fe, 0xffffff}}, {GOLD, {0x7a4818, 0xb87820, 0xeeb43c, 0xffdf74, 0xfffbd0}}, {HORN, {0xa07820, 0xe0b440, 0xffe070, 0xfff4b0, 0xffffff}}, {SLIME, {0x4030a0, 0x6c60e0, 0x9ca8ff, 0xd0dcff, 0xffffff}}});
  palette("arm_weaver", {{PLATE, {0x120c22, 0x231838, 0x3a2a58, 0x5c4884, 0xa48ed0}}, {STEEL, {0x4a4670, 0x8480ac, 0xbcbadc, 0xeae8fa, 0xffffff}}, {SLIME, {0x4a12a8, 0x7c30e8, 0xb060ff, 0xdca4ff, 0xffffff}}});
  palette("arm_sirocco", {{GOLD, {0x7c3a10, 0xc07818, 0xf4b430, 0xffe070, 0xfffbd0}}, {SCARF, {0x4a0a14, 0x861420, 0xc42428, 0xf04c34, 0xff9060}}, {SLIME, {0x9c0c10, 0xe02414, 0xff5a1c, 0xffb040, 0xfff8c8}}});
  ART[MAGE].body = body; ART[MAGE].hair = hair; ART[MAGE].hat = witch; ART[MAGE].hatName = "witch"; ART[MAGE].arm = staffs; ART[MAGE].arms = {"oak", "staff", "rime", "ember", "star", "weaver", "sirocco"}; });
}
