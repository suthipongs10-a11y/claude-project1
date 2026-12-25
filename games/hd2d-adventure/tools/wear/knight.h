// The knight: a steel cuirass over a teal tunic and the red scarf everybody knows him by. The lord knight: white and gold plate
// under a long royal blue cape. Five blades, from an honest iron sword to the blade of the sun, and a winged helmet.
#pragma once
namespace knights {
/** loose cloth never blows through the body: wind from the front only is turned to the side of the back */
static V behind(const Rig& r) { V b = r.Rp * V{0, 0, -1}; b.y = 0; return norm(b); }
static void calm(Rig& r) { V b = behind(r); float f = dot(r.wind, b); if (f < 0.12f) r.wind = norm(r.wind + b * (0.12f - f)); }
/** a frame for what sits on a shoulder: y = out of the shoulder, x = sideways, tips along when the arm goes up */
static M shoulder(const Rig& r, int i) { const float s = i ? -1 : 1; V d = norm(r.E[i] - r.S[i]), n = norm(r.Rc * V{s * 0.42f, 0.95f, 0} - d * 0.38f), z = norm(r.Rc.z - n * dot(r.Rc.z, n)); return {cross(n, z), n, z}; }
/** moves a point of cloth along b until it lies clear of trunk and legs */
static V clear(const Rig& r, V p, V b, float gap) { struct { V a, b; float r; } c[6] = {{r.P, r.C, 4.2f}, {r.C, r.N, 4.2f}, {r.hip[0], r.kn[0], 3.0f}, {r.hip[1], r.kn[1], 3.0f}, {r.kn[0], r.ank[0], 2.8f}, {r.kn[1], r.ank[1], 2.8f}};
  for (int k = 0; k < 12; k++) { float d = 1e9f; for (auto& q : c) { V e = q.b - q.a; float t = clampf(dot(p - q.a, e) / std::max(dot(e, e), 1e-3f), 0, 1); d = std::min(d, len(p - q.a - e * t) - q.r); } if (d >= gap) break; p = p + b * std::max(0.3f, (gap - d) * 0.8f); } return p; }

/** a cape: folds side by side that hang from the shoulders, fly with the wind, slide over the legs and lie down on the ground */
struct Cloth { float top, low, len, free, r0, r1; int folds, mat, hem, group; float split; };
static void cape(Rig& r, const Cloth& c) { Model& m = r.m; const int n = 6; const float sl = c.len / n, a0 = r.q.scarfPhase * 2 * PI; const V b = behind(r), side = r.Rc.x; V air = r.wind; if (air.y > 0) air = norm({air.x, std::min(air.y * 0.3f, hypotf(air.x, air.z) * 0.30f), air.z}); // heavy cloth: a fall lifts it to the shoulders, not over the head
  for (int j = 0; j < c.folds; j++) { const float x = c.folds > 1 ? j * 2.f / (c.folds - 1) - 1 : 0; V p = r.np(x * c.top, -1.2f - fabsf(x) * 1.0f, -4.4f + fabsf(x) * 1.2f);
    const float cut = c.split * (1 - fabsf(x)); // the middle folds end higher: a cape with two tails
    for (int i = 0; i < n; i++) { const float u = (i + 1.f) / n, w = sinf(a0 - i * 0.75f + x * 1.6f) * r.q.scarfAmp * 0.22f * u; V d = norm(mix(V{0, -1, 0} + b * 0.20f, air, c.free * (0.40f + 0.60f * u))), up = norm(cross(side, d));
      V nx = p + norm(d + side * (x * (c.low - c.top) / c.len) + up * w) * (sl * (1 - cut * 0.5f)); nx = clear(r, nx, b, mixf(c.r0, c.r1, u) + 0.4f); if (nx.y < c.r1 + 1.0f) { nx = nx + b * ((c.r1 + 1.0f - nx.y) * 0.7f); nx.y = c.r1 + 1.0f; } nx = r.rest(p, nx, mixf(c.r0, c.r1, u));
      const float ra = mixf(c.r0, c.r1, (float)i / n), rb = mixf(c.r0, c.r1, u), hue = (j & 1 ? -0.07f : 0.05f) + w * 0.10f; V dd = norm(nx - p);
      if (i < n - 1) m.cone(p, nx, ra, rb, c.mat, c.group, 1.3f, hue); else { m.cone(p, nx, ra, rb, c.mat, c.group, 1.3f, hue); m.cone(nx + dd * 0.8f, nx + dd * 1.1f, rb - 0.15f, rb - 0.2f, c.hem, c.group, 1.3f, hue + 0.04f); }
      p = nx; } } }

/** a skirt that follows the thighs, with a thin hem and shadow under it; full = closed between the legs, for her */
static void skirt(Rig& r, int mat, int trim, float len, float flare, float r0, float r1, bool full) { Model& m = r.m; auto fold = [&](V a, V h, float ra, float rb) { V d = norm(h - a); const M B = axes(d); m.cone(a, h, ra, rb, mat, 9, 2.2f, 0.02f); m.torus(h + d * 1.7f, B, sqrtf(rb * rb - 2.9f) - 0.35f, 0.95f, 1, trim, 8, 0.02f); m.p.back().k = 2.0f; m.ell(h + d * 2.2f, B, {rb - 1.0f, 2.2f, rb - 1.0f}, DARK, 13, 1.6f); };
  for (int i = 0; i < 2; i++) { const float s = i ? -1 : 1; fold(r.pp(s * 1.6f, 1.0f, 0), r.hip[i] + (r.kn[i] - r.hip[i]) * len + r.Rp * V{s * flare, 0, 0}, r0, r1); }
  if (full) for (int z = -1; z <= 1; z += 2) { V hem = (r.q.foot[0].pos + r.q.foot[1].pos) * 0.25f + r.P * 0.5f + r.Rp * V{0, 0.6f, z * 1.6f}; if (hem.y > r.P.y - 3.4f) hem.y = r.P.y - 3.4f; fold(r.pp(0, 1.4f, z * 0.6f), hem, r0 - 0.2f, r1 - 0.3f); } }
/** a plate that hangs over a hip and turns to the front, in two steps */
static void tasset(Rig& r, int i, float k, float len, bool trim) { Model& m = r.m; const float s = i ? -1 : 1; V th = norm(r.kn[i] - r.hip[i]), out = r.Rp * V{s, 0, 0}, dn = norm(th * 0.9f + V{0, -0.6f, 0} + out * (r.girl ? 0.80f : 0.60f)), x = norm(cross(dn * -1.f, r.Rp.z)); M T = mul({x, dn * -1.f, norm(cross(x, dn * -1.f))}, rotY(rad(s * -32))); V a = r.pp(s * 3.9f * k, 0.6f, 1.5f * k) + T.x * (s * 1.1f);
  m.box(a + dn * (len * 0.3f), T, {0.4f, len * 0.36f, 1.7f * k}, 0.8f, STEEL, 0, 0.04f); m.box(a + dn * (len * 0.92f) + T.x * (s * 0.4f), T, {0.3f, len * 0.22f, 1.5f * k}, 0.8f, STEEL, 0, -0.02f); if (trim) m.box(a + dn * (len * 1.30f) + T.x * (s * 0.5f), T, {0.3f, 0.1f, 1.7f * k}, 0.65f, GOLD, 0, 0.02f); }

/** the red scarf: a thick roll round the neck, a knot, two tails with a gold stripe and a pointed end */
static void scarf(Rig& r, float k) { Model& m = r.m; V dir = r.wind; if (dir.y > 0) dir = norm({dir.x, std::min(dir.y, hypotf(dir.x, dir.z) * (r.girl ? 0.25f : 0.60f)), dir.z}); // in a fall the tails stay below the hair, so both can be seen
  m.torus(r.np(0, 0.3f, 0.2f), mul(r.Rc, rotX(rad(10))), 3.6f * k, 1.9f * k, 0.98f, SCARF, 0, 0.02f); m.ell(r.np(1.0f, 0.1f, -4.8f), r.Rc, {1.9f, 1.7f, 1.5f}, SCARF, 0, 0, 0.06f);
  for (int t = 0; t < 2; t++) { V p = r.np(t ? 2.0f : 0.2f, -0.3f, -5.2f), side = norm(cross(dir, fabsf(dir.y) > 0.9f ? V{0, 0, 1} : V{0, 1, 0})), up = norm(cross(side, dir)); const int n = t ? 6 : 8; const float ph = r.q.scarfPhase * 2 * PI + t * 1.3f;
    for (int i = 0; i < n; i++) { const float u = (i + 1.f) / n, w = sinf(ph - i * 0.85f) * r.q.scarfAmp * (0.35f + u), w2 = cosf(ph - i * 0.7f + 1) * r.q.scarfAmp * 0.55f * u; V nx = p + norm(dir + up * (w * 0.42f) + side * (w2 * 0.42f + (t ? 0.16f : -0.10f)) + V{0, -0.10f * u, 0}) * 2.5f; if (i > 1 && dir.y < -0.5f) nx = clear(r, nx, behind(r), 2.6f); if (nx.y < 2.4f) nx.y = 2.4f; nx = r.rest(p, nx, 1.8f);
      m.cone(p, nx, mixf(1.3f, 2.1f, (float)i / n), i == n - 1 ? 0.7f : mixf(1.3f, 2.1f, u), SCARF, 0, 0, w * 0.05f - (t ? 0.10f : 0)); if (i == n - 3) m.cone(mix(p, nx, 0.6f), mix(p, nx, 0.9f), 2.05f, 2.1f, GOLD); p = nx; } } }

// ------------------------------------------------------------------ knight
static void base(Rig& r) { Model& m = r.m; calm(r); const bool girl = r.girl; const float k = girl ? 0.9f : 1; V *hip = r.hip, *kn = r.kn, *ank = r.ank;
  for (int i = 0; i < 2; i++) { const M& Rf = r.Rf[i]; V fw = Rf.z;
    m.cone(hip[i], kn[i], 3.0f * k, 2.5f * k, PANTS, 1, 1.2f); m.cone(kn[i], ank[i], 2.5f * k, 2.3f * k, BOOT, 2, 0.8f, 0.02f); m.cone(ank[i] + Rf * V{0, -0.1f, -0.7f}, ank[i] + Rf * V{0, -0.55f, 3.6f}, 2.2f * k, 1.75f * k, BOOT, 2, 0.8f); // boots
    m.cone(mix(kn[i], ank[i], 0.10f) + fw * 0.7f, mix(kn[i], ank[i], 0.80f) + fw * 0.6f, 2.45f * k, 2.15f * k, STEEL, 0, 0, 0.0f); m.ell(kn[i] + fw * 0.5f + norm(kn[i] - hip[i]) * 0.9f, r.Rp, {2.5f * k, 2.4f * k, 2.4f * k}, STEEL, 0, 0, 0.06f); // greaves and knee caps
    tasset(r, i, k, 3.4f, false); }
  if (girl) skirt(r, TUNIC, GOLD, 0.64f, 1.3f, 3.4f, 4.6f, true); else skirt(r, TUNIC, GOLD, 0.52f, 0.6f, 3.6f, 4.2f, false);
  for (int s = -1; s <= 1; s += 2) { m.cone(r.pp(s * 1.3f, 2.6f, 0), r.cp(s * 1.6f, -1.6f, 0), 3.4f * k, 3.7f * k, STEEL, 3, 1.6f, -0.04f); m.cone(r.cp(s * (girl ? 1.5f : 1.9f), -0.2f, girl ? 0.5f : 0.2f), r.cp(s * (girl ? 1.6f : 2.1f), 1.8f, girl ? 0.4f : 0.2f), 3.9f * k, 4.1f * k, STEEL, 11, 1.2f, 0.12f); } // cuirass: belly plate, breast plate over it
  M belt = mul(r.Rp, rotZ(rad(-4))); m.torus(r.pp(0, 2.2f, 0), belt, 4.0f * k, 1.15f, 0.88f, LEATHER, 0, 0.05f); m.box(r.pp(0.2f, 2.2f, 4.8f * k), belt, {0.9f, 0.7f, 0.3f}, 0.4f, GOLD, 0, 0.1f);
  for (int i = 0; i < 2; i++) { const float s = i ? -1 : 1; V S = r.S[i], E = r.E[i], W = r.W[i]; m.cone(S, E, 2.4f * k, 2.1f * k, TUNIC, 4 + i, 0.8f, 0.04f); m.cone(mix(E, W, 0.20f), mix(E, W, 0.84f), 2.15f * k, 2.35f * k, LEATHER, 0, 0, 0.06f); m.cone(W, r.palm[i], 1.95f * k, 1.75f * k, SKIN, 0, 0, 0.04f); // teal sleeve, leather bracer
    const float g = (i ? 0.88f : 1.0f) * (girl ? 0.86f : 1); M T = shoulder(r, i); auto at = [&](float x, float y, float z) { return S + T * V{s * x * g, y * g, z * g}; }; // pauldrons in two layers with a gold rim; the left one is bigger
    m.ell(at(2.3f, -1.2f, 0), T, {2.9f * g, 2.0f * g, 3.3f * g}, STEEL, 0, 0, -0.08f); m.torus(at(0.6f, -0.2f, 0), T, 3.35f * g, 0.55f, 1, GOLD, 0, 0.02f); m.ell(at(0.5f, 0.5f, 0), T, {3.6f * g, 2.5f * g, 3.6f * g}, STEEL, 0, 0, 0.03f); }
  scarf(r, girl ? 0.94f : 1); r.head(); }

// ------------------------------------------------------------------ lord knight
static void lord(Rig& r) { Model& m = r.m; calm(r); const bool girl = r.girl; const float k = girl ? 0.9f : 1; V *hip = r.hip, *kn = r.kn, *ank = r.ank; m.iris = 0xc47408; m.iris2 = 0xffe066;
  if (girl) cape(r, {4.0f, 7.0f, 21.0f, 0.86f, 1.5f, 2.0f, 5, SCARF, GOLD, 10, 0.34f}); else cape(r, {5.0f, 9.4f, 21.0f, 0.84f, 1.6f, 2.3f, 5, SCARF, GOLD, 10, 0});
  for (int i = 0; i < 2; i++) { const M& Rf = r.Rf[i]; V cd = norm(ank[i] - kn[i]), fw = Rf.z;
    m.cone(hip[i], kn[i], 3.0f * k, 2.5f * k, PANTS, 1, 1.2f); m.cone(kn[i], ank[i], 2.6f * k, 2.4f * k, STEEL, 2, 0.8f); m.cone(ank[i] + Rf * V{0, -0.1f, -0.7f}, ank[i] + Rf * V{0, -0.55f, 3.6f}, 2.25f * k, 1.7f * k, STEEL, 2, 0.8f, -0.04f); // white greaves and shoes
    m.cone(mix(kn[i], ank[i], 0.20f), mix(kn[i], ank[i], 0.20f) + cd * 0.7f, 2.95f * k, 2.85f * k, GOLD); m.ell(kn[i] + fw * 0.5f + norm(kn[i] - hip[i]) * 0.9f, r.Rp, {2.3f * k, 2.4f * k, 2.2f * k}, STEEL, 0, 0, 0.06f); // knee caps with a gold edge
    tasset(r, i, k, girl ? 3.6f : 4.2f, true); }
  if (girl) skirt(r, SCARF, GOLD, 0.64f, 1.4f, 3.3f, 4.7f, true); else { skirt(r, SCARF, SCARF, 0.40f, 0.4f, 3.6f, 3.9f, false); // a short skirt under the plates, a long tabard in front
    const V b = behind(r) * -1.f; V p[4]; p[0] = r.pp(0, 1.4f, 3.4f); for (int j = 1; j < 4; j++) { p[j] = clear(r, p[j - 1] + norm(V{0, -1, 0} + r.wind * 0.12f) * 3.4f, b, 1.5f); if (p[j].y < 3.2f) { p[j] = p[j] + b * ((3.2f - p[j].y) * 0.7f); p[j].y = 3.2f; } p[j] = r.rest(p[j - 1], p[j], 1.3f, b); } for (int x = -1; x <= 1; x++) { const V o = r.Rp.x * (x * 1.35f); for (int j = 0; j < 3; j++) m.cone(p[j] + o * (0.9f + j * 0.12f), p[j + 1] + o * (1.0f + j * 0.12f), 1.3f, 1.35f, SCARF, 14, 1.0f, x ? -0.02f : 0.06f); V e = norm(p[3] - p[2]); m.cone(p[3] + o * 1.3f + e * 0.2f, p[3] + o * 1.3f + e * 0.9f, 1.45f, 1.4f, GOLD, 14, 1.0f, 0.04f); } }
  for (int s = -1; s <= 1; s += 2) { m.cone(r.pp(s * 1.3f, 2.6f, 0), r.cp(s * 1.6f, -1.6f, 0), 3.4f * k, 3.7f * k, STEEL, 3, 1.6f, -0.12f); m.cone(r.cp(s * (girl ? 1.5f : 1.9f), -0.2f, girl ? 0.5f : 0.2f), r.cp(s * (girl ? 1.6f : 2.1f), 1.8f, girl ? 0.4f : 0.2f), 3.9f * k, 4.1f * k, STEEL, 11, 1.2f, 0.12f); } // white cuirass
  M belt = mul(r.Rp, rotZ(rad(0))); m.torus(r.pp(0, 2.2f, 0), belt, 4.0f * k, 1.2f, 0.88f, GOLD, 0, 0.0f); // golden belt
  m.torus(r.np(0, -0.6f, 0.2f), mul(r.Rc, rotX(rad(10))), 3.4f * k, 1.4f, 0.98f, GOLD, 0, 0.0f); m.ell(r.np(0, -2.2f, 4.6f * k), r.Rc, {1.3f, 1.4f, 0.9f}, SCARF, 0, 0, 0.3f); // gorget with a sapphire
  for (int i = 0; i < 2; i++) { const float s = i ? -1 : 1; V S = r.S[i], E = r.E[i], W = r.W[i]; m.cone(S, E, 2.4f * k, 2.1f * k, SCARF, 4 + i, 0.8f, 0.02f); m.cone(mix(E, W, 0.12f), mix(E, W, 0.88f), 2.1f * k, 2.4f * k, STEEL); m.cone(mix(E, W, 0.02f), mix(E, W, 0.14f), 2.45f * k, 2.4f * k, GOLD); m.cone(W, r.palm[i], 2.0f * k, 1.85f * k, STEEL, 0, 0, 0.06f);
    const float g = girl ? 0.86f : 1; M T = shoulder(r, i); auto at = [&](float x, float y, float z) { return S + T * V{s * x * g, y * g, z * g}; }; // winged pauldrons: three layers, feathers that sweep up and back
    m.ell(at(3.0f, -1.6f, 0), T, {2.9f * g, 1.9f * g, 3.4f * g}, STEEL, 0, 0, -0.10f); m.torus(at(0.8f, 0.0f, 0), T, 3.7f * g, 0.65f, 1, GOLD, 0, 0.02f); m.ell(at(0.7f, 0.7f, 0), T, {4.0f * g, 2.8f * g, 4.0f * g}, STEEL, 0, 0, 0.02f);
    m.cone(at(2.0f, 1.8f, 0.8f), at(7.4f, 6.4f, -1.4f), 1.6f * g, 0.45f, GOLD, 0, 0, 0.04f); m.cone(at(2.8f, 1.2f, -0.6f), at(8.4f, 4.0f, -3.0f), 1.7f * g, 0.45f, STEEL, 0, 0, 0.10f); m.cone(at(3.2f, 0.2f, -1.4f), at(8.2f, 1.4f, -4.4f), 1.5f * g, 0.45f, STEEL, 0, 0, 0.0f); }
  r.head(); }
static void body(Rig& r) { if (r.adv) lord(r); else base(r); }

// ------------------------------------------------------------------ hair of the lord knight
static void circlet(Rig& r) { r.m.torus(r.hp(0, 2.6f, -0.7f), mul(r.Rh, rotX(rad(-8))), 7.75f, 0.6f, 0.95f, GOLD, 0, 0.10f); r.m.ell(r.hp(0, 3.0f, 6.6f), r.Rh, {1.1f, 1.2f, 0.6f}, SLIME, 0, 0, 0.1f); }
static void hair(Rig& r) { Model& m = r.m; m.ell(r.hp(0, 2.2f, -1.8f), r.Rh, {7.8f, 7.0f, 7.0f}, HAIR, 7, 1.0f); m.ell(r.hp(0, -1.4f, -3.4f), r.Rh, {7.2f, 6.2f, 4.9f}, HAIR, 7, 1.0f, -0.08f);
  if (r.girl) { // swept fringe, long side locks in front of the shoulders, a high tail in a gold ring that falls to the hips in waves
    r.locks({{1.8f, 7.6f, 2.8f, -6.0f, 1.8f, 6.4f, 2.4f, -0.10f}, {2.0f, 7.8f, 3.0f, -2.6f, 2.0f, 7.8f, 2.0f, 0.12f}, {2.4f, 7.6f, 2.8f, 1.4f, 2.8f, 8.0f, 1.8f, -0.08f}, {2.8f, 7.4f, 2.4f, 5.4f, 1.6f, 6.6f, 2.0f, 0.10f}, {3.2f, 7.0f, 1.8f, 7.2f, -0.6f, 4.6f, 2.0f, -0.08f}, {-6.6f, 3.6f, 1.6f, -7.4f, -3.0f, 5.0f, 1.8f, 0.10f}, {-6.9f, 2.6f, 0.6f, -8.2f, -11.0f, 2.8f, 2.0f, 0.0f}, {6.9f, 2.6f, 0.6f, 8.2f, -11.0f, 2.8f, 2.0f, -0.06f},
      {-1.0f, 7.4f, -0.4f, -5.4f, 9.0f, -3.4f, 2.5f, 0.10f}, {1.4f, 7.4f, -0.6f, 5.0f, 8.4f, -3.8f, 2.5f, -0.04f}, {-5.6f, 3.0f, -3.4f, -8.6f, -4.6f, -4.4f, 2.4f, -0.12f}, {5.6f, 3.0f, -3.4f, 8.6f, -4.6f, -4.4f, 2.4f, -0.14f}, {-3.0f, -3.0f, -6.2f, -3.8f, -8.6f, -6.4f, 2.4f, 0.04f}, {3.0f, -3.0f, -6.2f, 3.8f, -8.6f, -6.4f, 2.4f, -0.08f}, {0, -3.4f, -6.8f, 0, -9.4f, -7.0f, 2.4f, -0.02f}});
    const V a = r.hp(0, 5.2f, -8.2f), b = behind(r), x = r.Rh.x; V air = r.wind; if (air.y > 0) air = norm({air.x, air.y * 0.5f, air.z}); m.torus(a, mul(r.Rh, rotX(rad(-70))), 1.8f, 0.85f, 1, GOLD, 0, 0.06f); const float ph = r.q.scarfPhase * 2 * PI; struct Strand { float side, out; int n; float r, hue; };
    static const Strand T[] = {{0, 0, 8, 2.2f, 0.06f}, {0.20f, 0.34f, 7, 1.7f, 0.12f}, {-0.24f, -0.30f, 7, 1.8f, -0.14f}, {0.30f, -0.16f, 6, 1.6f, -0.10f}, {-0.16f, 0.30f, 6, 1.6f, 0.0f}};
    for (const Strand& t : T) { V p = a; const V dir = norm(mix(V{0, -1, 0} + b * 0.05f, air, 0.50f)), fan = norm(cross(x, dir)) * -1.f; for (int i = 0; i < t.n; i++) { const float u = (i + 1.f) / t.n, v = (float)i / t.n, w = sinf(ph - i * 0.75f + t.side * 3) * r.q.scarfAmp * 0.34f * u, lift = (1 - v) * (1 - v), curl = 0.55f * sinf(v * 5.0f - 1.2f);
        V nx = p + norm(dir + x * (w * 0.6f + t.side * (1.1f - 1.5f * v + 0.9f * v * v)) + b * (0.75f * lift + curl * 0.75f) + fan * (t.out * (0.5f + 0.8f * v)) + V{0, 0.25f * lift + w * 0.3f, 0}) * 3.0f; auto R = [=](float u) { return 1.0f + t.r * 0.62f * sinf(PI * powf(u, 0.6f)); }; m.cone(p, nx, R(v), i == t.n - 1 ? 0.35f : R(u), HAIR, 0, 0, t.hue); p = nx; } } }
  else { // everything combed back from the brow, a few spikes that will not lie down, and a mane to the shoulder blades
    r.locks({{-2.4f, 6.0f, 4.4f, -8.6f, 7.4f, 0.4f, 2.3f, 0.06f}, {2.4f, 6.0f, 4.4f, 8.8f, 7.0f, 0.2f, 2.3f, 0.0f}, {0.6f, 6.6f, 4.4f, 2.0f, 11.6f, -0.6f, 2.5f, 0.12f}, {-1.8f, 6.8f, 3.8f, -5.6f, 10.8f, -2.2f, 2.5f, 0.04f}, {3.0f, 6.6f, 3.0f, 6.8f, 9.8f, -3.4f, 2.4f, 0.06f}, {-1.2f, 6.6f, 4.4f, -3.2f, 1.2f, 7.4f, 1.5f, 0.10f}, {-3.8f, 6.4f, 4.0f, -6.8f, 0.4f, 5.0f, 1.6f, 0.04f}, {3.8f, 6.4f, 4.0f, 6.8f, 0.2f, 5.0f, 1.6f, 0.0f},
      {-6.7f, 3.0f, 0.6f, -8.0f, -9.4f, 1.6f, 2.0f, 0.06f}, {6.7f, 3.0f, 0.6f, 8.0f, -9.4f, 1.6f, 2.0f, -0.02f}, {-5.6f, 4.4f, -3.0f, -10.0f, 4.6f, -7.4f, 2.5f, 0.05f}, {5.6f, 4.4f, -3.0f, 10.0f, 4.2f, -7.4f, 2.5f, -0.03f}, {0, 5.4f, -5.0f, -0.8f, 8.0f, -11.6f, 2.8f, 0.06f}, {-3.4f, 4.4f, -5.4f, -6.0f, 5.4f, -11.0f, 2.6f, 0.0f}, {3.4f, 4.4f, -5.4f, 6.0f, 5.6f, -11.0f, 2.6f, -0.04f}});
    for (int j = -2; j <= 2; j++) r.chain(r.hp(j * 2.5f, -1.2f, -6.4f + abs(j) * 0.8f), 0.62f, j ? j & 1 ? 5 : 4 : 6, j & 1 ? 3.0f : 2.8f, 2.6f, 0.6f, HAIR, j * 0.8f, 0, 0, j & 1 ? -0.08f : 0.06f, -1, 0.8f); }
  circlet(r); }

// ------------------------------------------------------------------ winged helmet
static void helm(Rig& r) { Model& m = r.m; for (auto& p : m.p) if (p.type == ROUNDCONE && (p.mat == SCARF || p.mat == GOLD)) { p.a = p.b = r.P; p.ra = p.rb = 0.1f; } // a scarf that flies up behind the head must not cut a hole into the helmet
  m.ell(r.hp(0, 3.2f, -1.4f), r.Rh, {8.4f, 7.4f, 8.0f}, STEEL, 12, 0.8f, -0.12f); m.ell(r.hp(0, -1.0f, -3.6f), r.Rh, {8.0f, 6.0f, 5.6f}, STEEL, 12, 0.8f, -0.16f); // dome and neck guard
  m.torus(r.hp(0, 3.0f, -1.2f), mul(r.Rh, rotX(rad(-8))), 8.1f, 1.0f, 0.95f, GOLD, 0, 0.04f); auto top = [&](float a) { return r.hp(0, 3.2f + sinf(rad(a)) * 7.7f, -1.4f + cosf(rad(a)) * 8.3f); }; for (int i = 0; i < 6; i++) m.cone(top(12 + i * 26), top(38 + i * 26), 1.0f, 1.0f, GOLD, 0, 0, 0.0f); m.ell(r.hp(0, 4.0f, 7.3f), r.Rh, {1.5f, 1.8f, 0.9f}, GOLD, 0, 0, 0.14f); // brow band and crest
  for (int s = -1; s <= 1; s += 2) { m.ell(r.hp(s * 7.4f, -1.6f, 0.6f), r.Rh, {1.3f, 3.8f, 2.4f}, STEEL, 0, 0, -0.06f); m.ell(r.hp(s * 8.8f, 2.8f, 1.2f), r.Rh, {1.2f, 1.8f, 1.8f}, GOLD, 0, 0, 0.08f); // cheek plates, a boss at the temple, a wing of three feathers swept back
    m.cone(r.hp(s * 9.0f, 3.6f, 0.4f), r.hp(s * 12.6f, 11.4f, -4.6f), 1.8f, 0.6f, CREAM, 0, 0, 0.12f); m.cone(r.hp(s * 9.4f, 3.0f, -0.6f), r.hp(s * 14.0f, 7.8f, -6.6f), 1.7f, 0.55f, CREAM, 0, 0, 0.02f); m.cone(r.hp(s * 9.2f, 2.2f, -1.4f), r.hp(s * 13.4f, 4.2f, -7.6f), 1.5f, 0.5f, CREAM, 0, 0, -0.08f); } }

// ------------------------------------------------------------------ five blades
enum { IRON, AXE, ICE, FLAME, SUN };
static void arm(Rig& r, int i) { Model& m = r.m; const Pose& q = r.q; V g = r.palm[1], d = norm(q.swordDir); const int how = (int)q.grip; const float c = cosf(q.hairPhase * 2 * PI); V flat = V{0, 1, 0}; // flat = what the broad side looks at
  if (r.stowed()) { g = r.cp(-4.6f, 6.4f, r.adv ? -8.2f : -6.2f); d = r.Rc * norm(V{0.60f, -0.80f, r.adv ? -0.24f : 0}); flat = r.Rc.z; } // slung across the back, clear of the cape
  else if (q.sword < 0.5f) d = how == nv::RUN ? norm(V{-0.46f, 0.72f, 0.34f + 0.30f * c}) : how == nv::AIR ? norm(V{-0.62f, 0.56f, 0.40f}) : how == nv::RUSH ? norm(V{-0.30f, 0.20f, -0.93f}) : i == AXE ? norm(V{-0.30f, 0.42f, 0.86f}) : norm(V{-0.24f, -0.34f, 0.9f}); // carried
  if (r.icon) flat = {0, 0, 1}; if (fabsf(dot(d, flat)) > 0.9f) flat = r.Rc.z; V sd = norm(cross(d, flat)); M B{sd, d, cross(sd, d)}; r.mid = g + d * 7.2f; auto at = [&](float x, float y, float z = 0) { return g + sd * x + d * y + B.z * z; };
  if (i == IRON) { m.cone(at(0, -2.4f), at(0, 1.8f), 0.9f, 0.9f, SCARF); m.ell(at(0, -3.4f), B, {1.3f, 1.2f, 1.3f}, GOLD, 0, 0, 0.06f); m.cone(at(-2.9f, 2.4f), at(2.9f, 2.4f), 0.95f, 0.95f, GOLD, 0, 0, 0.06f);
    for (int s = -1; s <= 1; s += 2) { m.cone(at(s * 0.7f, 3.2f, s * 0.12f), at(s * 0.65f, 18.0f, s * 0.12f), 1.05f, 0.95f, STEEL, 0, 0, s > 0 ? 0.04f : -0.18f); m.cone(at(s * 0.65f, 18.0f, s * 0.12f), at(0, 22.0f), 0.95f, 0.3f, STEEL, 0, 0, s > 0 ? 0.04f : -0.18f); } }
  if (i == AXE) { m.cone(at(0, -5.0f), at(0, 13.0f), 1.0f, 1.0f, HORN); m.cone(at(0, -5.4f), at(0, -4.6f), 1.35f, 1.35f, STEEL); const bool both = len(q.arm[0].target - q.arm[1].target) < 2.2f && q.arm[0].ik; // the edge leads the blow
    V e = norm(cross(d, r.Rc.x)); if (e.y > 0) e = e * -1.f; if (q.sword >= 0.5f && !both) e = fabsf(d.y) > 0.9f ? r.Rc.x * -1.f : norm(cross(V{0, 1, 0}, d)) * (q.scarfDir.x < 0 ? -1.f : 1.f); if (r.icon) e = {d.y, -d.x, 0}; if (r.stowed()) e = norm(cross(r.Rc.z, d));
    auto h = [&](float x, float y, float z = 0) { return g + e * x + d * y + norm(cross(e, d)) * z; };
    m.cone(h(-2.6f, 11.6f), h(1.6f, 11.6f), 1.2f, 1.7f, STEEL, 0, 0, -0.10f); m.cone(h(2.6f, 13.2f), h(2.8f, 9.4f), 1.3f, 1.4f, STEEL, 15, 0.8f, -0.04f); m.cone(h(4.2f, 14.6f), h(4.6f, 7.4f), 1.25f, 1.3f, STEEL, 15, 0.8f, 0.0f); m.cone(h(4.6f, 8.0f), h(4.6f, 4.6f), 1.2f, 0.7f, STEEL, 15, 0.8f, 0.0f); m.cone(h(5.4f, 16.0f), h(6.6f, 11.4f), 0.6f, 0.85f, STEEL, 0, 0, 0.30f); m.cone(h(6.6f, 11.4f), h(5.4f, 4.2f), 0.85f, 0.6f, STEEL, 0, 0, 0.30f); // the bearded head and its bright edge
    m.torus(h(0, 8.4f), axes(d), 1.15f, 0.75f, 1, LEAF, 0, -0.06f); m.torus(h(0, 4.4f), axes(d), 1.1f, 0.6f, 1, LEAF, 0, -0.04f); for (int z = -1; z <= 1; z += 2) { m.cone(h(-0.8f, 8.6f, z * 0.8f), h(-3.4f, 6.4f, z * 2.0f), 1.15f, 0.35f, LEAF, 0, 0, 0.04f); m.cone(h(-0.6f, 9.0f, z * 0.8f), h(-3.8f, 9.6f, z * 1.6f), 1.05f, 0.35f, LEAF, 0, 0, 0.10f); } } // bound with a vine
  if (i == ICE) { m.cone(at(0, -2.8f), at(0, 1.8f), 0.9f, 0.9f, PANTS); m.ell(at(0, -3.8f), B, {1.3f, 1.4f, 1.3f}, SLIME, 0, 0, 0.0f); for (int s = -1; s <= 1; s += 2) { m.cone(at(0, 2.2f), at(s * 4.6f, 2.6f), 1.2f, 0.4f, STEEL, 0, 0, 0.06f); m.cone(at(s * 1.0f, 3.4f), at(s * 5.4f, 9.0f), 1.4f, 0.3f, SLIME, 0, 0, s > 0 ? -0.02f : -0.22f); m.cone(at(s * 1.0f, 8.4f), at(s * 4.0f, 14.0f), 1.3f, 0.3f, SLIME, 0, 0, s > 0 ? 0.02f : -0.20f); // a blade grown like frost
      m.cone(at(s * 0.8f, 3.0f), at(s * 1.0f, 15.0f), 1.3f, 1.25f, SLIME, 0, 0, s > 0 ? 0.04f : -0.24f); m.cone(at(s * 1.0f, 15.0f), at(0, 23.0f), 1.25f, 0.25f, SLIME, 0, 0, s > 0 ? 0.08f : -0.18f); } }
  if (i == FLAME) { m.cone(at(0, -3.6f), at(0, 1.8f), 1.0f, 1.0f, LEATHER); m.ell(at(0, -4.6f), B, {1.5f, 1.4f, 1.5f}, SLIME, 0, 0, 0.0f); for (int s = -1; s <= 1; s += 2) { m.cone(at(0, 2.4f), at(s * 3.8f, 2.8f), 1.4f, 1.1f, PLATE, 0, 0, 0.1f); m.cone(at(s * 3.8f, 2.8f), at(s * 5.4f, 6.0f), 1.1f, 0.3f, GOLD, 0, 0, 0.1f);
      m.cone(at(s * 1.0f, 3.4f), at(s * 0.9f, 16.8f), 1.35f, 1.2f, PLATE, 0, 0, s > 0 ? 0.0f : -0.10f); m.cone(at(s * 0.9f, 16.8f), at(0, 20.8f), 1.2f, 0.5f, PLATE); m.cone(at(s * 2.3f, 4.6f), at(s * 2.0f, 17.4f), 0.75f, 0.9f, SLIME, 0, 0, -0.08f); m.cone(at(s * 1.7f, 17.0f), at(s * 0.2f, 23.6f), 1.2f, 0.25f, SLIME, 0, 0, 0.08f); // dark heart, burning edge
      for (int j = 0; j < 3; j++) { const float y = 5.0f + j * 4.8f + (s > 0 ? 0 : 2.2f); m.cone(at(s * 2.0f, y), at(s * 4.5f, y + 4.4f), 1.35f, 0.25f, SLIME, 0, 0, 0.02f); } } } // tongues of fire
  if (i == SUN) { m.cone(at(0, -3.2f), at(0, 1.4f), 0.95f, 0.95f, SCARF); m.ell(at(0, -4.2f), B, {1.4f, 1.4f, 1.4f}, GOLD, 0, 0, 0.1f); M F{sd, B.z, d * -1.f}; m.torus(at(0, 3.8f), F, 2.8f, 0.85f, 1, GOLD, 0, -0.06f); m.ell(at(0, 3.8f), B, {2.3f, 2.3f, 1.4f}, SLIME, 0, 0, 0.26f); // the disc of the sun and its rays
    for (int s = -1; s <= 1; s += 2) { m.cone(at(s * 3.0f, 3.8f), at(s * 6.6f, 3.8f), 1.1f, 0.35f, GOLD, 0, 0, 0.08f); m.cone(at(s * 2.4f, 6.0f), at(s * 4.8f, 8.6f), 1.0f, 0.35f, GOLD, 0, 0, 0.08f); m.cone(at(s * 2.4f, 1.6f), at(s * 4.4f, -0.6f), 0.9f, 0.35f, GOLD, 0, 0, 0.04f);
      m.cone(at(s * 1.3f, 6.4f), at(s * 1.2f, 18.4f), 1.15f, 1.0f, STEEL, 0, 0, s > 0 ? 0.12f : -0.08f); m.cone(at(s * 1.2f, 18.4f), at(0, 23.8f), 1.0f, 0.25f, STEEL, 0, 0, s > 0 ? 0.14f : -0.04f); } m.cone(at(0, 6.4f), at(0, 18.0f), 1.3f, 1.15f, GOLD, 0, 0, 0.10f); } }

static Enlist enlist([] {
  palette("knight", {{TUNIC, {0x112540, 0x17455f, 0x1f6a80, 0x2f949c, 0x66c2b8}}, {STEEL, {0x343c5a, 0x5e6c8c, 0x93a5bc, 0xcfdce6, 0xffffff}}, {DARK, {0x0e1226, 0x141c34, 0x1c2a44, 0x263854, 0x3a5070}}});
  palette("knight2", {{STEEL, {0x565c86, 0x8f98be, 0xc8d0e4, 0xf2f4fa, 0xffffff}}, {SCARF, {0x121644, 0x1c2a78, 0x2a48b0, 0x4674dc, 0x8ab4f6}}, {PANTS, {0x14162e, 0x232848, 0x363e68, 0x525c8c, 0x7c88b4}}, {GOLD, {0x6d3f1c, 0xa86a20, 0xe0a236, 0xfbd668, 0xfff6bc}}, {DARK, {0x0c0e22, 0x141832, 0x1c2246, 0x2a325c, 0x3c4678}}});
  palette("hair_knight2", {{HAIR, {0x76688a, 0xb0a4ac, 0xe0d6c4, 0xf8f0d6, 0xffffff}}, {SLIME, {0x121644, 0x1c2a78, 0x2a58c8, 0x58a0f4, 0xd0ecff}}});
  palette("hat_helm", {{STEEL, {0x343c5a, 0x5e6c8c, 0x93a5bc, 0xcfdce6, 0xffffff}}, {CREAM, {0x7a84a8, 0xb4bed6, 0xe2e8f2, 0xfafcff, 0xffffff}}});
  palette("arm_iron", {{STEEL, {0x343c5a, 0x64728e, 0x9cadc2, 0xd2dde6, 0xffffff}}, {SCARF, {0x14204e, 0x20387c, 0x3058b0, 0x4c84d8, 0x8cbcf4}}, {GOLD, {0x5c3a1e, 0x94662a, 0xc4943e, 0xe8c468, 0xfff0b4}}});
  palette("arm_axe", {{HORN, {0x3c241a, 0x653f26, 0x91603a, 0xbd8a56, 0xe2b886}}, {LEAF, {0x1c4420, 0x2e702c, 0x4ea03a, 0x86cc50, 0xc8f088}}});
  palette("arm_ice", {{SLIME, {0x2450a0, 0x3e8cd8, 0x72c8f4, 0xaeeafc, 0xf2ffff}}});
  palette("arm_flame", {{SLIME, {0x7a1408, 0xc83a10, 0xf87820, 0xffb840, 0xfff0a0}}, {PLATE, {0x100c18, 0x1e1624, 0x32242e, 0x4e3a42, 0x8a5c50}}});
  palette("arm_sun", {{STEEL, {0x8a7a68, 0xc8b890, 0xf0e6c0, 0xfffbe6, 0xffffff}}, {SLIME, {0xa84a10, 0xe88a1c, 0xffc040, 0xffe880, 0xffffff}}, {SCARF, {0x5a0f1e, 0x961c2c, 0xd0343c, 0xf46a54, 0xffb090}}});
  ART[KNIGHT].body = body; ART[KNIGHT].hair = hair; ART[KNIGHT].hat = helm; ART[KNIGHT].hatName = "helm"; ART[KNIGHT].arm = arm; ART[KNIGHT].arms = {"iron", "axe", "ice", "flame", "sun"}; });
}
