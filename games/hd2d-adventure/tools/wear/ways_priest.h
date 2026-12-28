// The rods of the two ways of the saint. Blessing: soft, round and caring (dawn, white crane, full moon, pure spirit, heaven's
// garden). Judgement: upright and sharp (scales of light, wrathful lightning, morning star, judging sun, the day sin ends).
#pragma once
namespace holy {
/** where the head of a rod stands: t = its foot, d = up the shaft, x = across it, z = out of its face */
struct Top { V t, d, x, z; M B; float a; bool icon; V at(float u, float y, float w = 0) const { return t + x * u + d * y + z * w; } };
/** the shaft: lo = how far down it goes, two rings, a pointed foot */
static void shaft(Rig& r, const Top& h, float lo, int mat, int ring, float r0, float r1) { Model& m = r.m; m.cone(h.at(0, -lo), h.at(0, 0.6f), r0, r1, mat, 0, 0, 0.03f); m.cone(h.at(0, -lo + 0.6f), h.at(0, -lo - 2.2f), r0 + 0.45f, 0.4f, ring, 0, 0, 0.06f); m.torus(h.at(0, -lo * 0.36f), h.B, r1 + 0.15f, 0.7f, 1, ring, 0, 0.08f); }

/** dawn: half a sun of gold comes up out of soft clouds, a wide round halo with pearls stands over it */
static void sunrise(Rig& r, const Top& h) { Model& m = r.m; m.cone(h.at(0, -1.6f), h.at(0, 1.0f), 1.2f, 2.0f, GOLD, 0, 0, 0.0f); const V c = h.at(0, 3.4f); auto on = [&](float w, float R) { return c + (h.x * sinf(w) + h.d * cosf(w)) * R; };
  m.ell(h.at(0, 4.4f), h.B, {4.3f, 4.6f, 3.0f}, GOLD, 0, 0, 0.20f); for (int s = -1; s <= 1; s += 2) m.ell(h.at(0, 5.8f, s * 2.4f), h.B, {1.6f, 1.6f, 1.0f}, SLIME, 0, 0, 0.3f);
  for (int s = -1; s <= 1; s += 2) { m.ell(h.at(s * 3.6f, 1.8f, 0), h.B, {3.0f, 2.3f, 3.0f}, CREAM, 0, 0, 0.06f); m.ell(h.at(s * 7.4f, 2.6f, 0), h.B, {2.7f, 2.1f, 2.4f}, CREAM, 0, 0, 0.04f); m.ell(h.at(0, 1.6f, s * 2.0f), h.B, {2.6f, 2.0f, 2.0f}, CREAM, 0, 0, 0.12f); }
  for (int i = 0; i < 8; i++) { const float w = (i - 4) * PI * 0.12f; m.cone(on(w, 9.4f), on(w + PI * 0.12f, 9.4f), 1.1f, 1.1f, GOLD, 0, 0, -0.10f + 0.04f * abs(i - 3)); } for (int i = -1; i <= 1; i++) m.ell(on(i * PI * 0.25f, 11.0f), h.B, {1.9f, 1.9f, 1.9f}, GOLD, 0, 0, i ? 0.12f : 0.18f); }

/** the white crane: it dances with raised wings, tips of green wind, its long neck and red crown stand free between them */
static void crane(Rig& r, const Top& h) { Model& m = r.m; const float b = 0.5f * sinf(h.a); m.cone(h.at(0, -1.4f), h.at(0, 1.0f), 1.2f, 2.0f, LEAF, 0, 0, 0.0f);
  static const float F[4][3] = {{8.8f, 15.6f, 1.9f}, {12.4f, 13.4f, 1.9f}, {13.8f, 9.2f, 1.8f}, {12.0f, 4.8f, 1.7f}};
  for (int s = -1; s <= 1; s += 2) { for (int i = 0; i < 4; i++) { const float* f = F[i]; const V p = h.at(s * (3.6f + 0.5f * i), 5.4f - 0.5f * i, -0.2f), q = h.at(s * f[0], f[1] + b, -0.4f); m.cone(p, mix(p, q, 0.62f), 1.7f, f[2], CREAM, 0, 0, i & 1 ? 0.06f : 0.20f); m.cone(mix(p, q, 0.64f), q, f[2], 0.7f, SLIME, 0, 0, i & 1 ? 0.10f : 0.24f); }
    line(m, {h.at(s * 1.6f, 3.0f), h.at(s * 5.2f, 4.0f), h.at(s * 7.6f, 7.0f)}, 2.0f, 1.4f, CREAM, 0.20f); }
  m.ell(h.at(0, 3.6f), h.B, {3.0f, 3.0f, 3.2f}, CREAM, 0, 0, 0.14f); line(m, {h.at(-0.2f, 5.0f, 0.4f), h.at(1.6f, 9.4f, 0.4f), h.at(-0.1f, 13.4f, 0.4f), h.at(0, 16.4f, 0.4f)}, 1.8f, 1.3f, CREAM, 0.26f);
  m.ell(h.at(-0.3f, 17.2f, 0.4f), h.B, {2.2f, 1.9f, 2.0f}, CREAM, 0, 0, 0.16f); m.ell(h.at(0.2f, 18.9f, 0.4f), h.B, {1.9f, 1.3f, 1.8f}, SCARF, 0, 0, 0.20f); m.cone(h.at(-1.8f, 17.0f, 0.4f), h.at(-6.8f, 15.8f, 0.4f), 1.15f, 0.5f, HORN, 0, 0, 0.0f); }

/** the full moon in a crescent of night-blue silver, the head of its rabbit on both faces, a pearl of light on either horn */
static void moon(Rig& r, const Top& h) { Model& m = r.m; const V c = h.at(0, 10.2f); const float R = 6.9f; m.cone(h.at(0, -1.6f), h.at(0, 1.0f), 1.2f, 2.0f, STEEL, 0, 0, 0.0f); m.ell(c, h.B, {R, R, R - 0.3f}, SLIME, 0, 0, 0.20f);
  for (int s = -1; s <= 1; s += 2) { V p = c - h.d * 8.4f; for (int i = 1; i <= 6; i++) { const float w = i * PI * 0.092f, q1 = 8.4f + 0.05f * i * i; const V q = c + h.x * (s * q1 * sinf(w)) - h.d * (q1 * cosf(w)); m.cone(p, q, 2.7f - 0.30f * (i - 1), 2.7f - 0.30f * i, STEEL, 0, 0, 0.0f); p = q; } m.ell(p + h.d * 1.6f, h.B, {1.5f, 1.5f, 1.5f}, SLIME, 0, 0, 0.2f);
    auto on = [&](float u, float y) { return c + h.x * u + h.d * y + h.z * (s * (sqrtf(std::max(0.f, R * R - u * u - y * y)) - 0.2f)); }; m.ell(on(0, -2.2f), h.B, {3.1f, 2.6f, 1.6f}, SHEATH); for (int e = -1; e <= 1; e += 2) m.cone(on(e * 1.8f, -0.8f), on(e * 2.2f, 4.0f), 1.15f, 1.0f, SHEATH); } }

/** the pure spirit: a flame of light at peace in a golden leaf of the bodhi tree, two souls with long tails go round its foot */
static void spirit(Rig& r, const Top& h) { Model& m = r.m; const float w = 0.5f * sinf(h.a); m.cone(h.at(0, -1.8f), h.at(0, 0.8f), 1.2f, 2.3f, GOLD, 0, 0, 0.0f);
  for (int s = -1; s <= 1; s += 2) { line(m, {h.at(s * 1.0f, 1.4f), h.at(s * 6.0f, 3.2f), h.at(s * 8.4f, 7.2f), h.at(s * 7.0f, 11.8f), h.at(s * 3.2f, 15.4f), h.at(0, 21.0f)}, 1.6f, 0.7f, GOLD, s > 0 ? 0.0f : 0.10f); m.cone(h.at(s * 7.6f, 5.2f), h.at(s * 11.4f, 9.0f), 1.5f, 0.4f, GOLD, 0, 0, 0.12f); m.cone(h.at(s * 6.8f, 11.4f), h.at(s * 9.4f, 16.0f), 1.4f, 0.4f, GOLD, 0, 0, 0.12f); }
  m.ell(h.at(0, 6.8f), h.B, {3.6f, 3.4f, 3.4f}, SLIME, 0, 0, 0.12f); line(m, {h.at(0, 7.8f), h.at(0.9f + w, 11.0f), h.at(-0.5f - w, 14.2f)}, 2.9f, 0.4f, SLIME, 0.10f, 0.08f);
  for (int i = 0; i < 2; i++) { V p; for (int j = 0; j < 6; j++) { const float g = h.a / 2 + i * PI - j * 0.36f; const V q = (h.x * sinf(g) + h.z * cosf(g)) * (7.6f - 0.35f * j) + h.at(0, 1.2f - 0.55f * j); if (j) m.cone(p, q, 1.6f - 0.22f * (j - 1), 1.6f - 0.22f * j, SLIME, 0, 0, 0.24f - 0.05f * j); p = q; } } }

/** heaven's garden: a wreath in blossom, a golden spire that stands in it before the light, a little wing on either side */
static void garden(Rig& r, const Top& h) { Model& m = r.m; const V c = h.at(0, 9.4f); const float b = 0.6f * sinf(h.a); const M F{h.x, h.z, h.d}; m.cone(h.at(0, -1.8f), h.at(0, 1.0f), 1.2f, 2.4f, GOLD, 0, 0, 0.0f);
  m.ell(c, h.B, {6.4f, 6.4f, 0.9f}, SLIME, 0, 0, 0.16f); m.torus(c, F, 7.4f, 1.6f, 1, LEAF, 0, 0.0f);
  for (int i = 0; i < 6; i++) { static const float A[6] = {0.12f, 0.26f, 0.74f, 0.88f, 0.42f, 0.58f}; const float w = A[i] * 2 * PI, s = A[i] < 0.5f ? 1 : -1; const V o = h.x * sinf(w) + h.d * cosf(w), n = (h.x * cosf(w) - h.d * sinf(w)) * -s; m.cone(c + o * 7.6f, c + o * 10.6f + n * 2.2f, 1.6f, 0.5f, LEAF, 0, 0, 0.16f); }
  for (int i = 0; i < 5; i++) { static const float A[5] = {0.5f, 0.355f, 0.645f, 0.20f, 0.80f}; const float w = A[i] * 2 * PI, q = i ? 2.2f : 2.6f; const V o = c + (h.x * sinf(w) + h.d * cosf(w)) * 7.8f; m.ell(o, h.B, {q, q, q + 0.3f}, SCARF, 0, 0, 0.10f); for (int s = -1; s <= 1; s += 2) m.ell(o + h.z * (s * q), h.B, {1.0f, 1.0f, 0.8f}, SLIME, 0, 0, 0.3f); }
for (int i = 0; i < 3; i++) { const float y = 5.0f + 3.0f * i, w = 3.6f - 0.8f * i; m.cone(h.at(0, y), h.at(0, y + 2.2f), w * 0.62f, w * 0.5f, GOLD, 0, 0, -0.16f); m.ell(h.at(0, y + 0.2f), h.B, {w, 0.9f, 2.4f}, GOLD, 0, 0, 0.10f); } m.cone(h.at(0, 13.6f), h.at(0, 23.0f), 1.6f, 0.4f, GOLD, 0, 0, 0.12f);
  static const float W[4][3] = {{12.4f, 20.0f, 1.9f}, {15.0f, 16.4f, 1.9f}, {15.4f, 12.0f, 1.8f}, {13.4f, 8.0f, 1.6f}}; for (int s = -1; s <= 1; s += 2) for (int i = 0; i < 4; i++) { const V p = h.at(s * 7.8f, 10.4f - i * 0.8f, -0.3f), q = h.at(s * W[i][0], W[i][1] + b, -0.6f); m.cone(p, mix(p, q, 0.7f), 1.6f, W[i][2], CREAM, 0, 0, i & 1 ? 0.0f : 0.14f); m.cone(mix(p, q, 0.7f), q, W[i][2], 0.6f, CREAM, 0, 0, i & 1 ? 0.06f : 0.20f); } }

/** the scales of light: a beam across an upright blade, a bowl with a small light on either side that always hangs straight down */
static void scales(Rig& r, const Top& h) { Model& m = r.m; m.cone(h.at(0, 0), h.at(0, 12.0f), 1.15f, 1.15f, GOLD, 0, 0, -0.02f); blade(m, h.t, h.d, h.x, {{12.0f, 0, 1.7f}, {14.6f, 0, 2.2f}, {21.0f, 0, 0.3f}}, GOLD, 0.30f, -0.04f); m.ell(h.at(0, 11.4f), h.B, {2.2f, 2.2f, 2.4f}, SLIME, 0, 0, 0.22f);
  V sw = norm(V{0, -1, 0} + (r.stowed() || h.icon ? V{0, 0, 0} : r.wind * 0.16f)); sw = norm(mix(sw, h.d * -1.f, r.q.laid)); const V n = norm(h.x - sw * dot(h.x, sw)); const M L{n, sw * -1.f, cross(n, sw * -1.f)};
  for (int s = -1; s <= 1; s += 2) { line(m, {h.at(s * 1.4f, 11.0f), h.at(s * 5.6f, 12.6f), h.at(s * 10.4f, 11.8f)}, 1.25f, 1.1f, GOLD, 0.08f); const V e = h.at(s * 10.4f, 11.8f), p = e + sw * 8.6f; m.ell(e, h.B, {1.5f, 1.5f, 1.5f}, GOLD, 0, 0, 0.14f);
    for (int j = -1; j <= 1; j += 2) m.cone(e + sw * 0.8f, p + n * (j * 3.6f), 0.62f, 0.62f, GOLD, 0, 0, -0.12f); m.ell(p + sw * 0.9f, L, {4.6f, 1.8f, 4.0f}, GOLD, 0, 0, 0.12f); m.ell(p - sw * 0.9f, L, {1.5f, 1.7f, 1.5f}, SLIME, 0, 0, 0.3f); } }

/** wrathful lightning: a great jagged bolt breaks out of the four claws of a thunderbolt of dark iron */
static void bolt(Rig& r, const Top& h) { Model& m = r.m; m.cone(h.at(0, -2.4f), h.at(0, 1.2f), 1.3f, 2.6f, DARK, 0, 0, 0.04f); m.torus(h.at(0, -0.4f), h.B, 1.9f, 0.9f, 1, GOLD, 0, 0.1f);
  auto slab = [&](V a, V b, float w0, float w1, float e) { const V u = norm(b - a), s = norm(h.x - u * dot(h.x, u)); blade(m, a, u, s, {{0, 0, w0}, {len(b - a) * 0.4f, 0, w0}, {len(b - a), 0, w1}}, SLIME, 0.06f + e, 0.32f + e); };
  const float e = h.icon ? -1.f : 1.f; /* upright in the bag */ slab(h.at(e * -0.8f, 0.6f), h.at(e * 4.6f, 11.6f), 2.2f, 2.2f, 0.0f); slab(h.at(e * 4.4f, 12.0f), h.at(e * -4.4f, 10.4f), 1.4f, 1.4f, -0.14f); slab(h.at(e * -4.4f, 10.6f), h.at(e * 4.4f, 25.6f), 2.3f, 0.3f, 0.06f);
  for (int i = 0; i < 4; i++) { const V o = (i & 1 ? h.z : h.x) * (i & 2 ? -1.f : 1.f); line(m, {h.at(0, 0.6f) + o * 1.4f, h.at(0, 0.8f) + o * 5.6f, h.at(0, 3.2f) + o * 7.8f}, 2.0f, 1.5f, DARK, 0.06f, 0.08f); m.cone(h.at(0, 3.2f) + o * 7.8f, h.at(0, 8.6f) + o * 8.8f, 1.5f, 0.3f, DARK, 0, 0, 0.24f); m.cone(h.at(0, 0.8f) + o * 5.8f, h.at(0, -2.4f) + o * 8.6f, 1.3f, 0.3f, DARK, 0, 0, 0.1f); } }

/** the morning star: a tall star cut like a crystal between two blades of dark steel */
static void star(Rig& r, const Top& h) { Model& m = r.m; const V c = h.at(0, 11.4f); m.cone(h.at(0, -2.0f), h.at(0, 1.0f), 1.2f, 2.2f, STEEL, 0, 0, -0.04f);
  auto ray = [&](V o, V s, float l, float w) { blade(m, c, o, s, {{0.4f, 0, w * 0.8f}, {l * 0.3f, 0, w}, {l, 0, 0.3f}}, SLIME, 0.26f, -0.12f); };
  ray(h.d, h.x, 12.4f, 2.3f); ray(h.d * -1.f, h.x * -1.f, 7.6f, 2.0f); ray(h.x, h.d * -1.f, 9.0f, 2.1f); ray(h.x * -1.f, h.d, 9.0f, 2.1f); for (int s = -1; s <= 1; s += 2) { m.cone(c, c + h.z * (s * 7.6f), 2.4f, 0.3f, SLIME, 0, 0, 0.1f); for (int e = -1; e <= 1; e += 2) m.cone(c, c + (h.x * (float)s + h.d * (float)e) * 4.4f, 1.6f, 0.4f, SLIME, 0, 0, 0.0f); } m.ell(c, h.B, {2.2f, 2.2f, 3.0f}, SLIME, 0, 0, 0.36f);
  for (int s = -1; s <= 1; s += 2) { line(m, {h.at(s * 0.8f, 0.4f), h.at(s * 5.0f, 1.4f), h.at(s * 8.4f, 4.2f)}, 2.1f, 1.5f, STEEL, 0.0f, 0.10f); m.cone(h.at(s * 8.4f, 4.2f), h.at(s * 11.4f, 9.4f), 1.5f, 0.3f, STEEL, 0, 0, 0.2f); m.cone(h.at(s * 4.6f, 1.0f), h.at(s * 7.6f, -2.6f), 1.5f, 0.3f, STEEL, 0, 0, 0.04f); } }

/** the judging sun: an eye of white fire in a ring of dark iron, golden blades and red flames in turn round it */
static void eye(Rig& r, const Top& h) { Model& m = r.m; const V c = h.at(0, 11.4f); const M F{h.x, h.z, h.d}; m.cone(h.at(0, -2.0f), h.at(0, 3.0f), 1.2f, 1.9f, GOLD, 0, 0, -0.04f); m.ell(c, h.B, {4.8f, 4.8f, 3.0f}, SLIME, 0, 0, 0.34f); m.torus(c, F, 5.6f, 1.5f, 1, DARK, 0, 0.08f);
  for (int i = 0; i < 8; i++) { const float w = i * PI / 4; const V o = h.x * sinf(w) + h.d * cosf(w), n = h.x * cosf(w) - h.d * sinf(w); if (i == 4) continue; if (i & 1) m.cone(c + o * 6.8f, c + o * 11.6f, 2.0f, 0.3f, SLIME, 0, 0, -0.10f); else blade(m, c, o, n, {{6.2f, 0, 2.5f}, {i ? 13.0f : 15.0f, 0, 0.3f}}, GOLD, 0.28f, -0.04f); }
  for (int s = -1; s <= 1; s += 2) { m.ell(c + h.z * (s * 2.8f), h.B, {1.3f, 3.6f, 0.9f}, DARK, 0, 0, -0.2f); m.cone(h.at(0, 1.6f) + h.x * (s * 1.4f), h.at(s * 7.0f, 0.4f), 1.6f, 0.3f, GOLD, 0, 0, 0.0f); } }

/** the day sin ends: a long sword of light for a cross, hard white wings like blades behind its golden arms */
static void doom(Rig& r, const Top& h) { Model& m = r.m; const float y = 7.0f, b = 0.3f * sinf(h.a); const V c = h.at(0, y); m.cone(h.at(0, -2.0f), h.at(0, 5.0f), 1.3f, 1.9f, GOLD, 0, 0, 0.0f);
  blade(m, h.t, h.d, h.x, {{y, 0, 2.6f}, {y + 5.0f, 0, 3.0f}, {y + 14.0f, 0, 2.3f}, {y + 21.0f, 0, 0.3f}}, SLIME, 0.30f, -0.04f);
  static const float W[4][2] = {{13.0f, 18.8f}, {16.6f, 14.0f}, {16.4f, 8.4f}, {12.6f, 2.0f}}; for (int s = -1; s <= 1; s += 2) { for (int i = 0; i < 4; i++) { const V p = h.at(s * (2.4f + 0.2f * i), y + 0.8f - 1.1f * i), q = h.at(s * W[i][0], W[i][1] + b); m.cone(p, mix(p, q, 0.45f), 1.7f, 2.2f, CREAM, 0, 0, i & 1 ? 0.0f : 0.18f); m.cone(mix(p, q, 0.45f), q, 2.2f, 0.25f, CREAM, 0, 0, i & 1 ? 0.04f : 0.22f); }
    for (int e = -1; e <= 1; e += 2) { m.cone(c + h.z * (e * 1.2f), h.at(s * 7.6f, y, e * 1.2f), 1.9f, 1.6f, GOLD, 0, 0, 0.02f); m.cone(h.at(s * 7.6f, y, e * 1.2f), h.at(s * 10.4f, y + 2.6f, e * 1.2f), 1.5f, 0.4f, GOLD, 0, 0, 0.12f); m.cone(h.at(s * 7.6f, y, e * 1.2f), h.at(s * 10.4f, y - 2.6f, e * 1.2f), 1.5f, 0.4f, GOLD, 0, 0, 0.0f); } }
  m.ell(c, h.B, {2.3f, 2.3f, 3.2f}, SLIME, 0, 0, 0.3f); }

/** how far the shapes from the first one on have to move against u until the picture holds them from all eight sides, with their outline and a free pixel */
static float beyond(const Model& m, size_t first, V u) { float most = 0; for (int k = 0; k < 8; k++) { const float yaw = k * PI / 4, sp = sinf(CAM_PITCH), cp = cosf(CAM_PITCH); const V X{cosf(yaw), 0, sinf(yaw)}, Y{sinf(yaw) * sp, cp, -cosf(yaw) * sp}; for (int e = 0; e < 4; e++) { const V o = e == 0 ? X : e == 1 ? X * -1.f : e == 2 ? Y : Y * -1.f; const float edge = e == 2 ? 65.8f : e == 3 ? 9.4f : 37.8f, go = dot(u, o); if (go < 0.15f) continue;
  for (size_t i = first; i < m.p.size(); i++) { const Prim& p = m.p[i]; most = std::max(most, ((p.type == ROUNDCONE ? std::max(dot(p.a, o) + p.ra, dot(p.b, o) + p.rb) : dot(p.a, o) + sits::reach(p, o)) - edge) / go); } } } return most; }
struct Kind { float hi, mid, wide; void (*head)(Rig&, const Top&); int rod, ring; };
static void rod(Rig& r, int k, const Kind* own = nullptr) { V d, g; const bool away = r.stowed(); if (away) { d = mul(r.Rc, rotZ(rad(-30))).y; g = r.cp(0.4f, -1.4f, r.adv ? -8.6f : -6.6f); } else { d = norm(r.q.swordDir); g = r.palm[1]; if (k == 2 && r.q.laid > 0) d = norm(d + V{0, 0.16f * r.q.laid * std::max(0.f, 1 - 1.3f * fabsf(d.y)), 0}); } // on the ground the moon is a ball that keeps its shaft from lying flat
  // hi = from the hand to the foot of the head, mid = the middle of the head over that, wide = the ball that holds it
  static const Kind K[10] = {{13.0f, 7.0f, 10.5f, sunrise, CREAM, GOLD}, {13.0f, 9.0f, 14.0f, crane, CREAM, LEAF}, {13.0f, 9.0f, 10.5f, moon, STEEL, STEEL}, {13.0f, 10.0f, 12.5f, spirit, CREAM, GOLD}, {14.0f, 11.0f, 15.0f, garden, CREAM, GOLD},
    {14.0f, 10.0f, 13.5f, scales, GOLD, GOLD}, {13.0f, 12.0f, 14.5f, bolt, DARK, GOLD}, {13.0f, 11.0f, 13.5f, star, STEEL, STEEL}, {13.0f, 11.4f, 14.5f, eye, DARK, GOLD}, {15.0f, 11.0f, 16.5f, doom, CREAM, GOLD}}; const Kind& q = own ? *own : K[k];
  const M G = flatten(r, mul(axes(d), rotY(rad(r.icon ? 0 : 22)))); const float top = away ? 7.0f : q.hi; float back = away || r.icon ? 0 : slide(g, d, top + q.mid, mixf(q.wide, 4.0f, r.q.laid)), cut = 0; const size_t first = r.m.p.size();
  for (int pass = 0; pass < 3; pass++) { r.mid = g + d * (3.0f - back); const Top h{g + d * (top - back), d, G.x, G.z, G, r.q.scarfPhase * 2 * PI, r.icon}; shaft(r, h, r.icon ? 12.0f : top + 11.5f - back * 0.6f - cut, q.rod, q.ring, 0.95f, 1.1f); q.head(r, h); if (r.q.laid > 0) for (size_t i = first; i < r.m.p.size(); i++) { Prim& p = r.m.p[i]; if (p.type == ROUNDCONE) { p.a.y = std::max(p.a.y, p.ra * 0.92f); p.b.y = std::max(p.b.y, p.rb * 0.92f); } } /* lying down: no claw sticks in the ground */ if (r.icon || pass == 2) break; // once more, with the head nearer to the hand or a shorter foot, if a part of it is outside
    float more = beyond(r.m, first, d); if (r.q.laid > 0 && r.q.tilt != 0 && d.y > 0.2f) for (size_t i = first; i < r.m.p.size(); i++) if (r.m.p[i].type != ROUNDCONE) more = std::max(more, (r.m.p[i].a.y - 39.5f) / d.y); /* sits::press drops round things from above that height */ const float foot = beyond(r.m, first, d * -1.f); if (more <= 0 && foot <= 0) break; back = std::min(back + more, 16.0f); cut = std::min(cut + foot, 7.0f); r.m.p.resize(first); }
  if (!r.icon) for (int e = 0; e < 8; e++) { const float yaw = e * PI / 4; const V to{-sinf(yaw), 0, cosf(yaw)}, u = to * sinf(CAM_PITCH) + V{0, -cosf(CAM_PITCH), 0}; float most = 0; for (size_t i = first; i < r.m.p.size(); i++) { const Prim& p = r.m.p[i]; most = std::max(most, p.type == ROUNDCONE ? std::max(dot(p.a, u) + p.ra, dot(p.b, u) + p.rb) : dot(p.a, u) + sits::reach(p, u)); }
    if (most > 9.4f) for (size_t i = first; i < r.m.p.size(); i++) { const V by = to * ((9.4f - most) / sinf(CAM_PITCH)); r.m.p[i].a = r.m.p[i].a + by; r.m.p[i].b = r.m.p[i].b + by; } } } // on the ground, or on its way there, a wide head comes nearer to the owner before a camera cuts its wing
static void wayArm(Rig& r, int k) { rod(r, k); }
}
static Enlist waysOfPriests([] {
  palette("arm_blessa", {{CREAM, {0x9c5c74, 0xd890a0, 0xf8c8c4, 0xfff0e6, 0xffffff}}, {GOLD, {0x8a4614, 0xc87c1c, 0xf6b434, 0xffdc6c, 0xfff8c8}}, {SLIME, {0xd88428, 0xffc048, 0xffe894, 0xfffbdc, 0xffffff}}});
  palette("arm_blessb", {{CREAM, {0x5c7c8c, 0x9cbcc4, 0xd8ece8, 0xffffff, 0xffffff}}, {LEAF, {0x14503c, 0x20805c, 0x3cb880, 0x88e8ac, 0xdcffe0}}, {SLIME, {0x0c7450, 0x1cb074, 0x50e49c, 0xacffcc, 0xf4fff4}}, {SCARF, {0x8c1424, 0xc42030, 0xf03838, 0xff6c50, 0xffa888}}, {HORN, {0x3c3438, 0x6c5830, 0xb08c38, 0xe8c858, 0xfff0a0}}});
  palette("arm_blessc", {{SHEATH, {0x3c68b4, 0x4470bc, 0x4c7ac6, 0x5484ce, 0x5c8ed6}}, {STEEL, {0x1c2858, 0x344c8c, 0x5c7cbc, 0xa0bce8, 0xecf6ff}}, {SLIME, {0x4c98d4, 0x84ccf4, 0xbceaff, 0xeafaff, 0xffffff}}});
  palette("arm_blessd", {{CREAM, {0x8c7c84, 0xc4b4ac, 0xf0e4d0, 0xfffcf0, 0xffffff}}, {GOLD, {0x7c3c10, 0xb87018, 0xeca82c, 0xffd45c, 0xfff4b4}}, {SLIME, {0xe8a840, 0xffd870, 0xfff4b4, 0xffffec, 0xffffff}}});
  palette("arm_blesse", {{CREAM, {0x8c7ca8, 0xc8bcdc, 0xf0eaf8, 0xffffff, 0xffffff}}, {LEAF, {0x1c5c40, 0x2c8c50, 0x5cc068, 0xa8e888, 0xecffc0}}, {GOLD, {0x8a4210, 0xc87818, 0xf6ac2c, 0xffd860, 0xfff6c0}}, {SCARF, {0x9c2c5c, 0xd84c84, 0xff84ac, 0xffb4cc, 0xffe4ec}}, {SLIME, {0xe0a038, 0xffd468, 0xfff0a8, 0xffffe4, 0xffffff}}});
  palette("arm_judgea", {{GOLD, {0x74380c, 0xb06c14, 0xeca828, 0xffd85c, 0xfff8c4}}, {STEEL, {0x6c5c6c, 0xa89ca0, 0xdcd4cc, 0xfffcf0, 0xffffff}}, {CREAM, {0xc89048, 0xf4d080, 0xfff0bc, 0xffffec, 0xffffff}}, {SLIME, {0xe09830, 0xffd05c, 0xfff0a4, 0xffffe4, 0xffffff}}});
  palette("arm_judgeb", {{DARK, {0x1c1440, 0x342668, 0x544094, 0x8068c4, 0xb8a4f0}}, {SLIME, {0x6a30d0, 0x9c5cff, 0xc89cff, 0xecdcff, 0xffffff}}, {GOLD, {0x7a4418, 0xb87820, 0xeeb03a, 0xffdc70, 0xfff8c4}}});
  palette("arm_judgec", {{STEEL, {0x18244c, 0x2c4078, 0x4c68a8, 0x84a4d8, 0xd0e4fc}}, {SLIME, {0x2474c8, 0x48b0f4, 0x90dcff, 0xdcf6ff, 0xffffff}}});
  palette("arm_judged", {{DARK, {0x2a0c10, 0x4c1a18, 0x742c20, 0xa04a2c, 0xd07c48}}, {GOLD, {0x7a300c, 0xb86010, 0xf09c20, 0xffd050, 0xfff4b0}}, {SLIME, {0xc42c0c, 0xf4601c, 0xff9c38, 0xffd880, 0xfffbe0}}});
  palette("arm_judgee", {{CREAM, {0x6c78ac, 0xa8b4dc, 0xdce4f8, 0xffffff, 0xffffff}}, {GOLD, {0x74340c, 0xb46814, 0xf0a424, 0xffd458, 0xfff6bc}}, {SLIME, {0xd07c20, 0xffb830, 0xffe068, 0xfff8c0, 0xffffff}}}); });
