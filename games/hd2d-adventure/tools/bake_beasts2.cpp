// Two beasts to ride: the boar of the river land and the snow wolf. Larger than their wild kin, each with saddle, blanket and bridle.
// A sheet holds every picture twice: first the whole mount, then only what is nearer to the viewer than its rider (FORE), so that a
// rider can be laid between the two while playing.
//
//   g++ -O3 -march=native -ffast-math -std=c++17 -pthread bake_beasts2.cpp -o bake_beasts2
//   ./bake_beasts2 <outdir> [boar|wolf|all]                  -> <kind>.pam and <kind>.json for pack_sprites.py
//   ./bake_beasts2 <outdir> <kind> 0,8,16[,..] [rider]       -> look.pam: these frames in 8 directions, with a test rider on them
#define CREATURES_NO_MAIN
#include "bake_creatures.cpp"
enum { RBOAR = LOOKS, RWOLF };
static void rideLooks() {
  palette(RBOAR, {{HAIR, {0x2e1a1e, 0x543026, 0x804c30, 0xac7444, 0xd8a868}}, {DARK, {0x180f16, 0x2c1c22, 0x46302e, 0x664a3e, 0x8c6c54}}, {SKIN, {0x6a343c, 0x9c5450, 0xcc8070, 0xecaa92, 0xffd6bc}}, {BOOT, {0x1a1218, 0x32242a, 0x4e3c3e, 0x705a54, 0x988070}}, {HORN, {0x5a4a48, 0x968270, 0xcab898, 0xefe2c0, 0xfffcec}}, {CREAM, {0x503426, 0x7c5638, 0xa87e54, 0xcfa878, 0xf0d2a2}},
    {SCARF, {0x44102a, 0x7a1a30, 0xae2c36, 0xd84c40, 0xf68a60}}, {LEATHER, {0x24141c, 0x42222a, 0x683a2e, 0x945a3a, 0xc48a56}}, {TUNIC, {0x16323c, 0x1e5450, 0x2f7a62, 0x58a878, 0xa4dc9c}}});
  palette(RWOLF, {{HAIR, {0x3c4668, 0x64769a, 0x98aec8, 0xcadcea, 0xf8feff}}, {CREAM, {0x7a84a2, 0xacb8d0, 0xd8e2ee, 0xf4f8fc, 0xffffff}}, {DARK, {0x26304e, 0x40507a, 0x6278a0, 0x8ea6c6, 0xbcd2e6}}, {SKIN, {0x4a3a50, 0x7c6066, 0xb4868e, 0xe0b0b0, 0xffe0dc}}, {SCARF, {0x5c1c34, 0x94344a, 0xc85c66, 0xee9490, 0xffccc0}},
    {TUNIC, {0x101c48, 0x1a3474, 0x2856a4, 0x4a86cc, 0x8cc4ee}}, {LEATHER, {0x1e1626, 0x382634, 0x5a3c42, 0x845c52, 0xb48a6c}}, {BOOT, {0x1a1a2c, 0x2e3048, 0x4a4e6a, 0x6e748e, 0x9aa2b8}}});
}

/** how a beast stands: z, y = where each foot is, away from its place (0, 1 = fore left and right, 2, 3 = hind) */
struct Beast { float bob = 0, pitch = 0, fwd = 0, flex = 0, neck = 0, head = 0, turn = 0, jaw = 0, ear = 0, tail = 0, sway = 0, wave = 0, wind = 0, z[4] = {}, y[4] = {}; };
struct Mount { Model m; V seat; };
/** one foot through a stride: on the ground it runs back evenly, in the air it swings on a little, then reaches forward. No jerk where the two meet */
static void pace(float q, float stance, float& z, float& y) {
  q = fract(q); if (q < stance) { z = mixf(1, -1, q / stance); y = 0; return; }
  const float u = (q - stance) / (1 - stance), m = -1.1f * (1 - stance) / stance, u2 = u * u, u3 = u2 * u; z = -(2 * u3 - 3 * u2 + 1) + (u3 - 2 * u2 + u) * m + (3 * u2 - 2 * u3) + (u3 - u2) * m; y = powf(sinf(PI * powf(u, 0.86f)), 1.15f); }
static void paces(Beast& q, float t, std::array<float, 4> land, float stance, float ampF, float ampH, float upF, float upH) { for (int i = 0; i < 4; i++) { pace(t - land[i], stance, q.z[i], q.y[i]); q.z[i] *= i < 2 ? ampF : ampH; q.y[i] *= i < 2 ? upF : upH; } }
static Beast blend(const Beast& a, const Beast& b, float t) { Beast r; for (size_t i = 0; i < sizeof(Beast) / sizeof(float); i++) ((float*)&r)[i] = mixf(((const float*)&a)[i], ((const float*)&b)[i], t); return r; }
/** the pose at time t between poses at given times, eased at each */
static Beast through(std::initializer_list<std::pair<float, Beast>> k, float t) { auto a = k.begin(), b = a; for (; b != k.end() && b->first <= t; b++) a = b; return b == k.end() ? a->second : blend(a->second, b->second, smooth((t - a->first) / (b->first - a->first))); }

/** saddle of leather with a rim of gold, on a blanket that hangs over both flanks. o = where the rider sits, R = how the back lies */
static void saddle(Model& m, V o, const M& R, float wide) {
  auto at = [&](float x, float y, float z) { return o + R * V{x, y, z}; };
  m.ell(at(0, -1.7f, 0), R, {wide, 2.3f, 7.4f}, LEATHER, 9, 1.4f, 0.02f); m.ell(at(0, -1.0f, 1.0f), R, {wide * 0.52f, 1.5f, 5.2f}, LEATHER, 9, 1.4f, 0.10f);
  for (int k = 0; k < 6; k++) { auto rim = [&](float u, float z0, float h, float w) { return at(w * sinf(u), h * cosf(u), z0); }; const float a = -1.25f + k * 0.4167f, b = a + 0.4167f; m.cone(rim(a, -7.0f, 2.2f, wide * 0.92f) + R * V{0, -1.4f, 0}, rim(b, -7.0f, 2.2f, wide * 0.92f) + R * V{0, -1.4f, 0}, 1.35f, 1.35f, LEATHER); m.cone(rim(a, -7.6f, 2.8f, wide) + R * V{0, -0.7f, 0}, rim(b, -7.6f, 2.8f, wide) + R * V{0, -0.7f, 0}, 0.75f, 0.75f, GOLD, 0, 0, 0.05f); }
  m.cone(at(-2.6f, -0.4f, 6.6f), at(0, 1.2f, 7.4f), 1.3f, 1.5f, LEATHER); m.cone(at(2.6f, -0.4f, 6.6f), at(0, 1.2f, 7.4f), 1.3f, 1.5f, LEATHER); m.ell(at(0, 2.7f, 7.8f), R, {1.5f, 1.2f, 1.5f}, GOLD, 0, 0, 0.08f); }
/** a blanket over the back: ribs from flank to flank that melt into one cloth, with a hem of gold all round.
 *  wide, high = how far it lies from the middle of the body at its narrowest place, flare = how much more at both ends, deep = how far it hangs (degrees from the top) */
template <class At> static void blanket(Model& m, At at, float z0, float z1, float cy, float wide, float high, float flare, float deep, int mat) {
  const int N = 7; auto rib = [&](float z, float o, float a) { const float u = (z - (z0 + z1) * 0.5f) / (z1 - z0) * 2, f = flare * u * u + o; return at(sinf(rad(a)) * (wide + f), cy + cosf(rad(a)) * (high + f), z); };
  auto line = [&](float z, float o, float r, int c, int group, float d, float bias) { for (int i = 0; i < N; i++) m.cone(rib(z, o, mixf(-d, d, i / (float)N)), rib(z, o, mixf(-d, d, (i + 1.f) / N)), r, r, c, group, group ? 3.0f : 0, bias); };
  for (int k = 0; k < 6; k++) line(mixf(z0 + 1.4f, z1 - 1.4f, k / 5.f), -1.6f, 2.8f, mat, 10, deep, 0.02f);
  for (float z : {z0, z1}) line(z, 0.75f, 1.2f, GOLD, 0, deep + 2, 0.02f); for (int s = -1; s <= 1; s += 2) for (int k = 0; k < 4; k++) m.cone(rib(mixf(z0, z1, k / 4.f), 0.75f, s * (deep + 6)), rib(mixf(z0, z1, (k + 1) / 4.f), 0.75f, s * (deep + 6)), 1.2f, 1.2f, GOLD, 0, 0, 0.02f); }
/** a line of straps over the points */
static void strap(Model& m, std::initializer_list<V> p, float r, int mat, float bias = 0) { const V* a = nullptr; for (auto& q : p) { if (a) m.cone(*a, q, r, r, mat, 0, 0, bias); a = &q; } }

static Mount rideBoar(const Beast& q) {
  Model m = blank(RBOAR); const V C{0, 16.8f + q.bob, q.fwd}; const M R = rotX(rad(q.pitch)); auto bend = [&](float z) { return rotX(rad(q.pitch + q.flex * clampf(z / 14, -1, 1))); }; auto at = [&](float x, float y, float z) { return C + bend(z) * V{x, y, z}; };
  // trunk: a high shoulder, a waist for the saddle, a round rump
  m.ell(at(0, -0.2f, -3), R, {7.8f, 9.2f, 13}, HAIR, 1, 3); m.ell(at(0, 2.8f, 11.0f), bend(11), {10.8f, 11.6f, 10.4f}, HAIR, 1, 4); m.ell(at(0, -0.2f, -14.4f), bend(-14), {9.8f, 9.4f, 9.4f}, HAIR, 1, 4); m.ell(at(0, -4.4f, -2), R, {7.6f, 5.8f, 17}, CREAM, 0, 0, -0.03f);
  // legs
  for (int i = 0; i < 4; i++) { const float s = i & 1 ? -1 : 1; const bool f = i < 2; const V h = at(s * 6.4f, f ? -2.6f : -1.6f, (f ? 10.0f : -15.0f) + q.z[i] * 0.22f); V g{s * 7.2f, 3.2f + q.y[i], (f ? 11.0f : -15.6f) + q.fwd * 0.5f + q.z[i]};
    const V k = ik(h, g, f ? 6.9f : 7.5f, f ? 7.1f : 7.7f, V{s * 0.1f, 0, f ? 1.f : -1.f}); const M F = rotX(rad(std::min(70.f, q.y[i] * 9) - (q.z[i] > 0 && q.y[i] > 0.4f ? 14 : 0)));
    m.ell(mix(h, k, 0.30f), bend(f ? 10 : -14), {f ? 5.4f : 6.2f, f ? 7.0f : 7.6f, f ? 6.0f : 7.4f}, HAIR, 0, 0, 0.02f); m.cone(h, k, f ? 5.0f : 5.6f, 3.5f, HAIR, 2 + i, 1.2f); m.cone(k, g, 3.4f, 2.6f, DARK, 2 + i, 1.2f, 0.02f); m.torus(mix(k, g, 0.60f), mul(rotX(atan2f(g.z - k.z, k.y - g.y) * -1.f), I3), 2.7f, 0.85f, 1, GOLD, 0, 0.02f);
    for (int c = -1; c <= 1; c += 2) m.ell(g + F * V{c * 1.4f, -1.3f, 1.2f}, F, {1.9f, 1.9f, 3.0f}, BOOT, 0, 0, 0.02f); }
  // head
  const V Q = at(0, 3.2f, 17.2f); const M Rh = mul(rotY(rad(q.turn)), rotX(rad(q.pitch + q.flex + q.neck + q.head))); auto hp = [&](float x, float y, float z) { return Q + Rh * V{x, y, z}; };
  m.ell(hp(0, 0.6f, 4.0f), Rh, {8.6f, 8.8f, 9.4f}, HAIR, 1, 3.0f, 0.03f); m.cone(hp(0, -2.0f, 9.6f), hp(0, -3.4f, 18.6f), 5.7f, 4.4f, HAIR, 7, 1.6f, 0.06f); m.ell(hp(0, -3.5f, 22.4f), Rh, {4.4f, 3.9f, 2.0f}, SKIN, 0, 0, 0.05f);
  for (int s = -1; s <= 1; s += 2) { m.mark(hp(s * 1.8f, -3.3f, 24.4f), Rh * V{0, 0, 1}, 1, 2, 0x4a1c26);
    m.cone(hp(s * 4.6f, -6.0f, 12.6f), hp(s * 8.4f, -5.6f, 16.6f), 2.4f, 2.2f, HORN, 8 + (s > 0), 1.0f, 0.10f); m.cone(hp(s * 8.4f, -5.6f, 16.6f), hp(s * 10.2f, -0.6f, 19.4f), 2.2f, 1.6f, HORN, 8 + (s > 0), 1.0f, 0.10f); m.cone(hp(s * 10.2f, -0.6f, 19.4f), hp(s * 9.2f, 5.4f, 19.8f), 1.6f, 0.4f, HORN, 8 + (s > 0), 1.0f, 0.10f); m.torus(hp(s * 7.0f, -5.8f, 15.0f), mul(Rh, mul(rotZ(rad(-s * 80)), rotX(rad(s * 38)))), 2.3f, 0.7f, 1, GOLD, 0, 0.06f);
    m.cone(hp(s * 6.0f, 6.0f, 1.4f), hp(s * 11.6f, 10.2f + q.ear, -1.6f), 3.3f, 0.8f, HAIR, 0, 0, -0.05f); m.cone(hp(s * 6.8f, 6.4f, 2.4f), hp(s * 10.8f, 9.4f + q.ear, -0.2f), 1.8f, 0.5f, SKIN, 0, 0, -0.06f);
    m.ell(hp(s * 6.2f, 2.0f, 9.4f), Rh, {1.9f, 1.7f, 1.9f}, VOID, 0, 0, 0); m.mark(hp(s * 6.9f, 2.0f, 11.0f), Rh * V{s * 0.75f, 0.15f, 0.7f}, 2, 2, 0xe08a24, 0xffe89a); m.cone(hp(s * 2.6f, 5.6f, 11.0f), hp(s * 8.0f, 5.4f, 7.8f), 1.7f, 1.5f, DARK, 0, 0, 0.03f); }
  // bristles: a tall crest on the shoulder and brow, short ones on the rump; none under the saddle
  for (int i = 0; i < 6; i++) { const float u = i / 5.f; const V b = at(0, mixf(12.2f, 11.6f, u) - 1.2f * u * u, mixf(16.5f, 6.0f, u)); m.cone(b, b + R * V{(i & 1) * 1.6f - 0.8f, mixf(7.4f, 6.2f, u) + q.wave * 0.5f, -5.0f - q.wind * 2.4f}, 3.0f, 0.5f, DARK, 0, 0, (i & 1) ? 0.08f : 0); }
  for (int i = 0; i < 3; i++) m.cone(hp((i - 1) * 2.6f, 7.4f, 5.6f - (i & 1) * 1.0f), hp((i - 1) * 3.4f, 12.0f + (i & 1) * 1.6f + q.wave * 0.4f, 0.4f - q.wind * 1.5f), 2.5f, 0.5f, DARK, 0, 0, (i & 1) ? 0.08f : 0.02f);
  for (int i = 0; i < 4; i++) { const V b = at(0, 9.4f - i * i * 0.45f, -13.0f - i * 2.8f); m.cone(b, b + bend(-14) * V{(i & 1) * 1.2f - 0.6f, 3.6f + q.wave * 0.4f, -4.2f - q.wind}, 2.4f, 0.4f, DARK, 0, 0, (i & 1) ? 0.08f : 0); }
  { const V a = at(0, 3.0f, -23), b = at(q.tail * 3.4f, 2.2f + q.wind * 1.6f, -27.6f), c = at(q.tail * 6.0f, -2.6f + q.wind * 4.2f, -30.0f - q.wind); m.cone(a, b, 1.6f, 1.2f, HAIR); m.cone(b, c, 1.2f, 2.3f, DARK, 0, 0, 0.04f); m.cone(c, c + V{q.tail * 0.8f, -3.2f + q.wind * 2.6f, -1.2f}, 2.3f, 0.5f, DARK, 0, 0, 0.04f); }
  // slabs of river stone on the shoulder, as the wild ones carry them
  for (int s = -1; s <= 1; s += 2) { m.box(at(s * 9.0f, 8.2f, 13.6f), mul(bend(12), rotZ(rad(-s * 48))), {3.0f, 1.0f, 3.0f}, 1.8f, ROCK, 0, 0.05f); m.box(at(s * 10.4f, 2.4f, 12.2f), mul(bend(12), rotZ(rad(-s * 80))), {2.2f, 0.8f, 2.6f}, 1.6f, ROCK, 0, 0.0f); }
  // blanket: a hem of gold looks out from under the red. Then girth, breast strap, saddle
  blanket(m, at, -12.5f, 4.0f, 0.2f, 8.0f, 8.8f, 1.3f, 100, SCARF);
  const V S = at(0, 12.2f, -3.0f); saddle(m, S, R, 5.4f);
  strap(m, {at(-9.6f, 3.0f, 2.6f), at(-11.2f, 0.0f, 12.0f), at(-6.6f, -2.4f, 20.4f), at(0, -3.4f, 22.0f), at(6.6f, -2.4f, 20.4f), at(11.2f, 0.0f, 12.0f), at(9.6f, 3.0f, 2.6f)}, 1.15f, SCARF, 0.02f);
  // bridle: a band round the snout, cheek straps, reins up to where the hands are
  for (int s = -1; s <= 1; s += 2) { strap(m, {hp(0, 3.2f, 13.4f), hp(s * 4.4f, 1.6f, 13.6f), hp(s * 5.6f, -2.6f, 13.4f)}, 1.0f, SCARF, 0.04f); strap(m, {hp(s * 5.6f, -2.6f, 13.4f), hp(s * 8.6f, 1.0f, 6.0f), hp(s * 7.0f, 6.2f, 2.2f)}, 1.0f, SCARF, 0.04f); m.ell(hp(s * 5.9f, -2.4f, 13.4f), Rh, {1.2f, 1.5f, 1.5f}, GOLD, 0, 0, 0.10f);
    strap(m, {hp(s * 6.2f, -2.0f, 13.2f), hp(s * 9.4f, 3.6f, 3.0f), at(s * 7.6f, 12.4f, 10.0f), S + R * V{s * 3.2f, 6.4f, 8.2f}}, 0.75f, SCARF, 0.04f); }
  return {m, S}; }

static Beast boarIdle(float t) { Beast q; const float w = TAU * t; q.bob = 0.45f * sinf(w); q.neck = 2.4f * sinf(w - 0.7f); q.head = -5; q.z[0] = 1.8f; q.z[1] = -1.4f; q.z[2] = -1.8f; q.z[3] = 1.6f; q.ear = -1.8f * powf(std::max(0.f, sinf(w + 2.4f)), 3); q.tail = sinf(2 * w); q.wave = sinf(w); return q; }
static Beast boarWalk(float t) { Beast q; const float w = TAU * t; paces(q, t, {0.25f, 0.75f, 0, 0.5f}, 0.62f, 6.4f, 6.4f, 3.2f, 2.8f); q.bob = 0.6f * cosf(2 * w); q.pitch = 1.2f * sinf(2 * w + 0.8f); q.neck = 3 * sinf(2 * w - 0.4f) + 2; q.tail = sinf(w); q.wave = sinf(2 * w); q.ear = 0.6f * sinf(2 * w); return q; }
static Beast boarRun(float t) { Beast q; const float w = TAU * t; paces(q, t, {0.40f, 0.52f, 0, 0.11f}, 0.36f, 10.5f, 10.5f, 5.4f, 5.0f); q.bob = 1.7f * cosf(TAU * (t - 0.94f)) + 0.6f; q.pitch = -7.5f * cosf(TAU * (t - 0.36f)); q.flex = 4 * cosf(TAU * (t - 0.94f)); q.neck = 6 - q.pitch * 0.75f - q.flex; q.tail = 0.6f * sinf(w); q.wave = sinf(w + 1); q.wind = 1; q.ear = -1.6f + sinf(w); return q; }
static Beast boarAir(float t) { Beast q; const float w = TAU * t; q.bob = 1.4f + 0.3f * sinf(w); q.pitch = -5; q.neck = 2 + 1.5f * sinf(w); q.z[0] = 8.4f; q.z[1] = 6.4f; q.z[2] = -8.0f; q.z[3] = -6.0f; q.y[0] = 6.0f + 0.5f * sinf(w); q.y[1] = 7.0f - 0.5f * sinf(w); q.y[2] = 5.4f - 0.5f * sinf(w); q.y[3] = 6.2f + 0.5f * sinf(w); q.wind = 0.8f; q.wave = sinf(w); q.tail = 0.5f * sinf(w); q.ear = 1.4f + 0.8f * sinf(w); return q; }
/** head down, a short run with the whole weight behind the tusks, then they are thrown up */
static Beast boarRam(float t) {
  Beast s = boarIdle(0), low = s, ram = s, toss = s; low.bob = -2.4f; low.pitch = 7; low.fwd = -3.5f; low.neck = 26; low.ear = -3; low.z[0] = 3; low.z[1] = -2; low.z[2] = 3; low.z[3] = -1; ram.bob = 0.6f; ram.pitch = 3; ram.fwd = 5; ram.neck = 24; ram.wind = 1; ram.ear = -4; toss.bob = 1.4f; toss.pitch = -9; toss.fwd = 4; toss.neck = -26; toss.wind = 0.4f; toss.z[0] = 3; toss.y[0] = 2;
  Beast q = through({{0, s}, {0.17f, low}, {0.42f, ram}, {0.66f, ram}, {0.82f, toss}, {1, s}}, t); if (t > 0.18f && t < 0.72f) { const float k = std::min(1.f, std::min((t - 0.18f) / 0.1f, (0.72f - t) / 0.1f)); Beast r = boarRun((t - 0.18f) / 0.54f); for (int i = 0; i < 4; i++) q.z[i] = mixf(q.z[i], r.z[i], k), q.y[i] = mixf(q.y[i], r.y[i], k); q.pitch += r.pitch * 0.5f * k; q.bob += r.bob * 0.4f * k; } return q; }

static Mount rideWolf(const Beast& q) {
  Model m = blank(RWOLF); const V C{0, 18.2f + q.bob, q.fwd}; const M R = rotX(rad(q.pitch)); auto bend = [&](float z) { return rotX(rad(q.pitch + q.flex * clampf(z / 14, -1, 1))); }; auto at = [&](float x, float y, float z) { return C + bend(z) * V{x, y, z}; };
  m.ell(at(0, 0.8f, -3), R, {6.6f, 7.0f, 11}, HAIR, 1, 3.4f); m.ell(at(0, 0.4f, 8.6f), bend(9), {8.0f, 9.4f, 9.6f}, HAIR, 1, 3.4f); m.ell(at(0, 0.9f, -13), bend(-13), {7.0f, 7.4f, 8.4f}, HAIR, 1, 3.4f); m.ell(at(0, -3.6f, 6), bend(6), {6.2f, 6.8f, 9.4f}, CREAM, 0, 0, -0.02f); m.cone(at(0, 6.6f, -9), at(0, 6.0f, -17), 3.0f, 2.4f, DARK);
  for (int i = 0; i < 4; i++) { const float s = i & 1 ? -1 : 1; const bool f = i < 2; const V h = at(s * 5.0f, f ? -2.4f : -0.6f, (f ? 9.6f : -13.6f) + q.z[i] * 0.24f); V g{s * 5.2f, 2.2f + q.y[i], (f ? 10.8f : -15.4f) + q.fwd * 0.5f + q.z[i]};
    const V k = ik(h, g, f ? 8.0f : 8.8f, f ? 8.4f : 9.4f, V{s * 0.08f, 0, f ? 1.f : -1.f}); const M F = rotX(rad(std::min(64.f, q.y[i] * 7) - (q.z[i] > 0 && q.y[i] > 0.4f ? 16 : 0)));
    m.ell(mix(h, k, 0.32f), bend(f ? 9 : -13), {f ? 4.0f : 4.8f, f ? 6.6f : 7.4f, f ? 4.8f : 6.6f}, HAIR, 0, 0, 0.02f); m.cone(h, k, f ? 4.2f : 5.0f, 2.8f, HAIR, 2 + i, 1.2f); m.cone(k, g, 2.7f, 2.1f, CREAM, 2 + i, 1.2f); m.ell(g + F * V{0, -0.6f, 1.8f}, F, {2.7f, 1.7f, 3.5f}, CREAM, 0, 0, 0.02f); if (f) m.cone(k, k + V{0, -0.6f, -3.0f}, 1.7f, 0.4f, HAIR, 0, 0, -0.04f); }
  // neck with a thick ruff, head
  const V N = at(0, 5.0f, 12.6f); const float na = rad(46 + q.neck); const V H = N + bend(12) * V{0, 10.4f * sinf(na), 11.4f * cosf(na) + 1.6f}; const M Rh = mul(rotY(rad(q.turn)), rotX(rad(q.pitch * 0.5f + q.head + 6))); auto hp = [&](float x, float y, float z) { return H + Rh * V{x, y, z} * 1.14f; };
  m.cone(N, H, 9.0f, 7.0f, HAIR, 1, 3.4f); m.cone(N + V{0, -3.4f, 2.4f}, H + V{0, -2.8f, 0.4f}, 7.0f, 5.2f, CREAM);
  { const V ax = norm(H - N), up = norm(cross(ax, V{1, 0, 0})); for (int r = 0; r < 2; r++) for (int k = 0; k < 9; k++) { const float o = rad(k * 40 + r * 20); const V e = V{sinf(o), 0, 0} + up * -cosf(o); const float L = 1.5f + 0.10f * q.wave * ((k & 1) * 2 - 1); m.cone(mix(N, H, 0.62f - r * 0.40f) + e * (6.0f + r), mix(N, H, 0.62f - r * 0.40f) + e * (6.0f + r) * L - ax * (6.6f + q.wind * 1.5f), 3.2f, 0.5f, fabsf(sinf(o)) > 0.5f || cosf(o) > 0 ? HAIR : CREAM, 0, 0, (k & 1) * 0.06f); } }
  m.ell(hp(0, 0.6f, 1.4f), Rh, {7.9f, 7.0f, 7.8f}, HAIR, 0, 0, 0.03f); m.cone(hp(0, -0.6f, 5.6f), hp(0, -1.8f, 14.4f), 4.0f, 2.5f, CREAM, 0, 0, 0.04f); m.cone(hp(0, 2.2f, 5.6f), hp(0, 0.4f, 13.6f), 2.5f, 1.8f, HAIR, 0, 0, 0.08f); m.ell(hp(0, -0.4f, 16.2f), Rh, {1.7f, 1.4f, 1.3f}, VOID, 0, 0, 0.1f);
  { const float j = rad(12 + q.jaw * 30); m.cone(hp(0, -3.2f, 4.6f), hp(0, -3.4f - sinf(j) * 9.0f, 4.6f + cosf(j) * 9.0f), 2.7f, 1.6f, CREAM); if (q.jaw > 0.25f) m.cone(hp(0, -3.2f, 6.2f), hp(0, -3.4f - sinf(j) * 5.4f, 5.4f + cosf(j) * 8.0f), 1.9f, 1.2f, SCARF, 0, 0, 0.08f); }
  for (int s = -1; s <= 1; s += 2) { m.cone(hp(s * 4.2f, 4.4f, -0.8f), hp(s * 6.2f - s * q.ear * 0.3f, 11.4f - fabsf(q.ear) * 0.8f, -2.0f - q.ear * 1.6f), 3.1f, 0.5f, HAIR); m.cone(hp(s * 4.2f, 5.4f, 0.8f), hp(s * 5.8f - s * q.ear * 0.3f, 9.8f - fabsf(q.ear) * 0.8f, -0.6f - q.ear * 1.6f), 1.7f, 0.4f, SKIN, 0, 0, 0.04f);
    m.mark(hp(s * 3.7f, 1.6f, 7.0f), Rh * V{s * 0.7f, 0.1f, 0.75f}, 2, 2, 0x2f86d8, 0xd8fbff); m.cone(hp(s * 1.8f, 3.9f, 7.4f), hp(s * 5.2f, 4.0f, 5.4f), 1.1f, 1.0f, DARK); m.cone(hp(s * 6.0f, -1.0f, 1.0f), hp(s * 8.8f, -4.0f + q.wave * 0.3f, -3.0f), 2.8f, 0.5f, CREAM, 0, 0, 0.03f); if (q.jaw > 0.25f) m.cone(hp(s * 1.9f, -2.8f, 13.0f), hp(s * 1.9f, -5.4f, 13.2f), 0.8f, 0.25f, HORN, 0, 0, 0.15f); }
  // a brush of a tail, its tip follows late
  { V p = at(0, 4.0f, -19); const float rr[] = {2.6f, 4.0f, 5.0f, 4.4f, 2.6f, 0.6f}; for (int k = 0; k < 5; k++) { const float u = k / 4.f, a = rad(q.tail - 26 * u + 16 * (u > 0.6f)), b = rad(q.sway * (0.4f + u)); const V n = p + V{sinf(b) * 4.6f, sinf(a) * 4.8f, -cosf(a) * cosf(b) * 4.8f}; m.cone(p, n, rr[k], rr[k + 1], k > 2 ? CREAM : HAIR, 8, 1.6f, 0.02f); p = n; } }
  // blanket, saddle, straps
  blanket(m, at, -11.5f, 3.8f, 0.6f, 7.2f, 7.4f, 0.9f, 104, TUNIC);
  const V S = at(0, 11.2f, -3.2f); saddle(m, S, R, 5.0f);
  strap(m, {at(-7.0f, 4.0f, 2.6f), at(-8.4f, 0.8f, 11.0f), at(-4.6f, -2.6f, 17.4f), at(0, -3.8f, 18.8f), at(4.6f, -2.6f, 17.4f), at(8.4f, 0.8f, 11.0f), at(7.0f, 4.0f, 2.6f)}, 1.05f, LEATHER, 0.05f); m.ell(at(0, -3.8f, 19.8f), bend(12), {1.8f, 2.0f, 1.0f}, GOLD, 0, 0, 0.1f);
  for (int s = -1; s <= 1; s += 2) { strap(m, {hp(0, 3.2f, 10.0f), hp(s * 3.3f, 1.4f, 10.0f), hp(s * 3.7f, -1.8f, 9.6f)}, 0.8f, LEATHER, 0.05f); strap(m, {hp(s * 3.9f, -1.6f, 9.4f), hp(s * 6.9f, 0.2f, 3.0f), hp(s * 5.6f, 5.0f, -1.6f)}, 0.8f, LEATHER, 0.05f); m.ell(hp(s * 4.1f, -1.4f, 9.4f), Rh, {1.0f, 1.3f, 1.3f}, GOLD, 0, 0, 0.1f);
    strap(m, {hp(s * 4.3f, -1.2f, 9.2f), hp(s * 7.8f, -1.0f, 0.0f), mix(N, H, 0.35f) + V{s * 7.8f, 3.4f, -2.0f}, S + R * V{s * 3.2f, 6.4f, 8.2f}}, 0.70f, LEATHER, 0.06f); }
  return {m, S}; }

static Beast wolfIdle(float t) { Beast q; const float w = TAU * t; q.bob = 0.45f * sinf(w); q.neck = 1.8f * sinf(w - 0.7f); q.head = -1.5f * sinf(w - 1.0f); q.z[0] = 2.2f; q.z[1] = -1.6f; q.z[2] = -2.4f; q.z[3] = 1.6f; q.tail = -24 + 4 * sinf(w); q.sway = 13 * sinf(w); q.ear = 1.8f * powf(std::max(0.f, sinf(w + 2.4f)), 3); q.wave = sinf(w); return q; }
static Beast wolfWalk(float t) { Beast q; const float w = TAU * t; paces(q, t, {0.25f, 0.75f, 0, 0.5f}, 0.60f, 7.4f, 7.4f, 4.0f, 3.4f); q.bob = 0.6f * cosf(2 * w); q.pitch = 1.2f * sinf(2 * w + 0.8f); q.neck = -10 + 2.4f * sinf(2 * w - 0.4f); q.tail = -20 + 3 * sinf(2 * w); q.sway = 16 * sinf(w); q.wave = sinf(2 * w); return q; }
/** both flights of a gallop: stretched after the hind legs push, gathered after the fore legs do */
static Beast wolfRun(float t) { Beast q; const float w = TAU * t; paces(q, t, {0.48f, 0.60f, 0, 0.10f}, 0.30f, 14, 14, 7.0f, 6.0f); q.bob = 1.3f * cosf(TAU * (t - 0.94f)) + 0.7f * cosf(2 * TAU * (t - 0.44f)) + 0.6f; q.pitch = -7 * cosf(TAU * (t - 0.34f)); q.flex = 9 * cosf(TAU * (t - 0.96f)); q.neck = -26 + q.pitch * 0.7f + q.flex * 0.8f; q.head = 4 - q.pitch * 0.4f; q.tail = 4 + 13 * sinf(w + 0.6f); q.sway = 7 * sinf(w); q.wave = sinf(w); q.wind = 1.2f; q.ear = 2.2f; q.jaw = 0.3f; return q; }
static Beast wolfAir(float t) { Beast q; const float w = TAU * t; q.bob = 1.6f + 0.3f * sinf(w); q.pitch = -7; q.neck = -14; q.head = 3 + sinf(w); q.z[0] = 11; q.z[1] = 8.4f; q.z[2] = -11; q.z[3] = -8; q.y[0] = 7.0f + 0.6f * sinf(w); q.y[1] = 8.4f - 0.6f * sinf(w); q.y[2] = 5.6f - 0.6f * sinf(w); q.y[3] = 7.0f + 0.6f * sinf(w); q.tail = 6 + 5 * sinf(w); q.sway = 6 * sinf(w); q.wind = 1; q.wave = sinf(w); q.ear = 1.8f; return q; }
static Beast wolfHowl(float t) { Beast s = wolfIdle(0), low = s, up = s, hold = s; low.bob = -1.6f; low.pitch = 4; low.neck = -22; low.head = 14; low.ear = 1.5f; low.tail = -34; up.bob = 0.6f; up.pitch = -8; up.neck = 26; up.head = -56; up.jaw = 1; up.ear = 3.4f; up.tail = -8; up.wave = 1; hold = up; hold.neck = 23; hold.head = -52; hold.wave = -1; hold.jaw = 0.85f; hold.tail = -12;
  return through({{0, s}, {0.16f, low}, {0.40f, up}, {0.60f, hold}, {0.80f, up}, {1, s}}, t); }

// ================================================================== the rider, as a shape to measure against, and the FORE part
static Model proxy(V s) { Model m; auto c = [&](V a, V b, float ra, float rb) { m.cone(s + a, s + b, ra, rb, TUNIC); };
  c({0, 3.2f, 0}, {0, 13, 0}, 5.6f, 6.0f); c({0, 23.6f, 0.7f}, {0, 24, 0.5f}, 8.0f, 8.0f); c({0, 27, 0}, {0, 31, 0}, 6.5f, 3.0f); // trunk, head, hat
  for (int i = -1; i <= 1; i += 2) { c({i * 2.7f, 2.6f, 0}, {i * 7.5f, 0.8f, 4.6f}, 4.2f, 3.9f); c({i * 7.5f, 0.8f, 4.6f}, {i * 8.5f, -6.4f, 2.6f}, 3.7f, 3.4f); c({i * 8.5f, -6.4f, 2.6f}, {i * 8.9f, -6.9f, 6.2f}, 3.2f, 2.8f); c({i * 5.9f, 13.4f, 0}, {i * 6.4f, 8.4f, 3.2f}, 3.0f, 2.8f); c({i * 6.4f, 8.4f, 3.2f}, {i * 3.0f, 7.0f, 8.0f}, 2.8f, 2.8f); }
  return m; }
struct Eye { float cp = cosf(CAM_PITCH), sp = sinf(CAM_PITCH), cy, sy; Eye(float yaw) : cy(cosf(yaw)), sy(sinf(yaw)) {} V toModel(V v) const { const float y = v.y * cp + v.z * sp, z = -v.y * sp + v.z * cp; return {v.x * cy - z * sy, y, v.x * sy + z * cy}; } V toView(V p) const { const float x = p.x * cy + p.z * sy, z = -p.x * sy + p.z * cy; return {x, p.y * cp - z * sp, p.y * sp + z * cp}; } };
/** how near to the viewer a model is at one point of the picture, -1e9 where it is not */
static float near(const Model& m, const Eye& e, float vx, float vy) { const V o = e.toModel({vx, vy, 80}), D = e.toModel({0, 0, -1}); short only[200]; int n = 0; for (int i = 0; i < (int)m.p.size() && n < 200; i++) { const Prim& q = m.p[i]; V a = q.type == ROUNDCONE ? q.b - q.a : V{0, 0, 0}, w = o - q.a; a = a - D * dot(a, D); w = w - D * dot(w, D); const float l2 = dot(a, a), t = l2 > 1e-6f ? clampf(dot(w, a) / l2, 0, 1) : 0, r = q.type == ROUNDCONE ? std::max(q.ra, q.rb) : q.type == TORUS ? q.ra + q.rb : len(q.half) + q.ra; if (len(w - a * t) - r - q.k < 0.5f) only[n++] = (short)i; }
  if (!n) return -1e9; float t = 0; for (int i = 0; i < 90 && t < 160; i++) { const float d = mapScene(m, o + D * t, only, n).d; if (d < 0.03f) return 80 - t; t += d * 0.92f; } return -1e9; }
/** copies to `to` what of the finished picture at `from` lies before the rider */
static void fore(const Mount& q, float yaw, Img& s, int ax, int ay, int bx, int by, int W, int H, int base) {
  const Eye e(yaw); const Model r = proxy(q.seat); const float plane = e.toView(q.seat).z; vector<float> a(W * H, -1e9f), b(W * H, -1e9f); vector<char> on(W * H, 0), in(W * H, 0);
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { b[y * W + x] = near(r, e, x - W / 2 + 0.5f, base - y - 0.5f); if (!s.at(ax + x, ay + y)[3]) continue; on[y * W + x] = 1; for (int k = 0; k < 5 && a[y * W + x] < -1e8f; k++) { static const float o[5][2] = {{0, 0}, {.3f, .3f}, {-.3f, .3f}, {.3f, -.3f}, {-.3f, -.3f}}; a[y * W + x] = near(q.m, e, x - W / 2 + 0.5f + o[k][0], base - y - 0.5f + o[k][1]); } }
  auto a2 = a; for (int y = 1; y < H - 1; y++) for (int x = 1; x < W - 1; x++) if (on[y * W + x] && a[y * W + x] < -1e8f) for (int d : {1, -1, W, -W}) a2[y * W + x] = std::max(a2[y * W + x], a[y * W + x + d]); // a line belongs to the shape it runs round
  const V S = e.toView(q.seat); for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) if (on[y * W + x]) { const int i = y * W + x; if (b[i] > -1e8f) { in[i] = a2[i] > b[i] + 0.2f; continue; }
      bool by_ = false; const int R = 24; if (fabsf(x - W / 2 - S.x) < 50) for (int v = std::max(0, y - R); v <= std::min(H - 1, y + R) && !by_; v++) for (int u = std::max(0, x - R); u <= std::min(W - 1, x + R); u++) if (b[v * W + u] > -1e8f && (u - x) * (u - x) + (v - y) * (v - y) <= R * R) { by_ = true; break; } in[i] = by_ && a2[i] > plane + 0.2f; }
  for (int pass = 0; pass < 2; pass++) { auto c = in; for (int y = 1; y < H - 1; y++) for (int x = 1; x < W - 1; x++) { const int i = y * W + x; if (!on[i]) continue; int n = 0, all = 0; for (int d : {1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1}) if (on[i + d]) { all++; n += in[i + d]; } if (n * 4 >= all * 3) c[i] = 1; if (n * 4 <= all) c[i] = 0; } in = c; } // no lone pixels
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) if (in[y * W + x]) memcpy(s.at(bx + x, by + y), s.at(ax + x, ay + y), 4); }

/** someone to try the saddle with: the hero, astride, hands on the reins (legs and arms as in the sheets of the riders) */
static Model testRider() { Pose p; p.stow = 1; for (int i = 0; i < 2; i++) { const float s = i ? -1 : 1; p.foot[i] = {{s * 8.5f, 7.0f, 2.6f}, 0}; p.arm[i].ik = true; p.arm[i].target = {s * 3.0f, 20.4f, 8.0f}; p.arm[i].pole = {s * 0.8f, -0.6f, -0.3f}; } p.kneeOut = 1.4f; Model m = buildHero(p), o = m; o.p.clear(); o.cone({0, 6.9f, -14}, {0, 6.9f, 14}, 6.3f, 6.3f, TUNIC); o.from = 1; for (auto& q : m.p) o.p.push_back(q); return o; }

struct Move { const char* n; int frames; float fps; bool loop; Beast (*at)(float); };
struct Ride { const char* n; int w, h, base; Mount (*make)(const Beast&); vector<Move> moves; };
template <class F> static void each(size_t n, F f) { std::atomic<size_t> k{0}; vector<std::thread> th; for (unsigned i = 0; i < std::max(1u, std::thread::hardware_concurrency()); i++) th.emplace_back([&] { for (size_t j; (j = k++) < n;) f(j); }); for (auto& t : th) t.join(); }
int main(int argc, char** argv) {
  palettes(); rideLooks(); const std::string out = argc > 1 ? argv[1] : ".", which = argc > 2 ? argv[2] : "all";
  const vector<Ride> all = {{"boar", 128, 104, 72, rideBoar, {{"idle", 8, 7, true, boarIdle}, {"walk", 8, 0, true, boarWalk}, {"run", 12, 0, true, boarRun}, {"air", 4, 10, true, boarAir}, {"act", 8, 0, false, boarRam}}},
    {"wolf", 136, 120, 84, rideWolf, {{"idle", 8, 7, true, wolfIdle}, {"walk", 8, 0, true, wolfWalk}, {"run", 12, 0, true, wolfRun}, {"air", 4, 10, true, wolfAir}, {"act", 8, 0, false, wolfHowl}}}};
  for (auto& s : all) { if (which != "all" && which != s.n) continue; vector<Mount> M_; std::string js; for (auto& c : s.moves) { char b[160]; snprintf(b, 160, "%s\"%s\":{\"start\":%d,\"frames\":%d,\"fps\":%g,\"loop\":%s}", js.empty() ? "" : ",", c.n, (int)M_.size(), c.frames, c.fps, c.loop ? "true" : "false"); js += b; for (int f = 0; f < c.frames; f++) M_.push_back(s.make(c.at(c.loop ? (float)f / c.frames : (float)f / (c.frames - 1)))); }
    const int N = (int)M_.size();
    if (argc > 3) { vector<int> pick; for (char* p = strtok(argv[3], ","); p; p = strtok(nullptr, ",")) pick.push_back(atoi(p)); const bool rider = argc > 4; Img sheet(8 * s.w, (int)pick.size() * s.h), F(8 * s.w, (int)pick.size() * s.h), man(8 * 80, 80); if (rider) { const Model r = testRider(); each(8, [&](size_t d) { renderFrame(r, d * PI / 4, man, (int)d * 80, 0, 80, 80, 68); }); }
      each(pick.size() * 8, [&](size_t j) { const int d = j & 7, x = d * s.w, y = (int)(j >> 3) * s.h; const Mount& q = M_[pick[j >> 3]]; renderFrame(q.m, d * PI / 4, sheet, x, y, s.w, s.h, s.base); if (!rider) return; Img cell(s.w * 2, s.h); for (int v = 0; v < s.h; v++) memcpy(cell.at(0, v), sheet.at(x, y + v), s.w * 4); fore(q, d * PI / 4, cell, 0, 0, s.w, 0, s.w, s.h, s.base);
        const V p = Eye(d * PI / 4).toView(q.seat); const int X = (int)lroundf(p.x + s.w / 2) - 40, Y = (int)lroundf(s.base - p.y) - 56; for (int v = 0; v < 80; v++) for (int u = 0; u < 80; u++) if (man.at(d * 80 + u, v)[3] && X + u >= 0 && X + u < s.w && Y + v >= 0 && Y + v < s.h) memcpy(sheet.at(x + X + u, y + Y + v), man.at(d * 80 + u, v), 4); for (int v = 0; v < s.h; v++) for (int u = 0; u < s.w; u++) if (cell.at(s.w + u, v)[3]) memcpy(sheet.at(x + u, y + v), cell.at(s.w + u, v), 4); });
      writePAM(out + "/look.pam", sheet); continue; }
    const int cols = 16, rows = (2 * N * 8 + cols - 1) / cols; Img sheet(cols * s.w, rows * s.h); std::string seat;
    for (auto& q : M_) for (int d = 0; d < 8; d++) { const V p = Eye(d * PI / 4).toView(q.seat); seat += (seat.empty() ? "" : ",") + std::to_string((int)lroundf(p.x + s.w / 2)) + "," + std::to_string((int)lroundf(s.base - p.y)); }
    each(N * 8, [&](size_t j) { const int d = j & 7, k = (int)j + N * 8, ax = (int)(j % cols) * s.w, ay = (int)(j / cols) * s.h; renderFrame(M_[j >> 3].m, d * PI / 4, sheet, ax, ay, s.w, s.h, s.base); fore(M_[j >> 3], d * PI / 4, sheet, ax, ay, k % cols * s.w, k / cols * s.h, s.w, s.h, s.base); });
    int cut = 0; for (int k = 0; k < 2 * N * 8; k++) { bool edge = false; for (int i = 0; i < s.w; i++) edge |= sheet.at(k % cols * s.w + i, k / cols * s.h)[3] || sheet.at(k % cols * s.w + i, k / cols * s.h + s.h - 1)[3]; for (int i = 0; i < s.h; i++) edge |= sheet.at(k % cols * s.w, k / cols * s.h + i)[3] || sheet.at(k % cols * s.w + s.w - 1, k / cols * s.h + i)[3]; cut += edge; }
    writePAM(out + "/" + s.n + ".pam", sheet); FILE* o = fopen((out + "/" + s.n + ".json").c_str(), "w"); fprintf(o, "{\"fw\":%d,\"fh\":%d,\"base\":%d,\"cols\":%d,\"anims\":{%s},\"half\":%d,\"seat\":[%s]}", s.w, s.h, s.base, cols, js.c_str(), N, seat.c_str()); fclose(o); printf("%s: %d frames twice, %d touch the edge of their cell\n", s.n, N * 8, cut); }
}
