// The weapons of the two ways of the lord knight. Five great swords, a head taller and twice as broad as the old blades: a slab of
// iron, the jaw of the tiger, the scales of the night, the spine of the bone dragon and the blade that parts the sky. And five
// swords with a shield: the shield of the royal guard, a thundercloud, a crystal carapace, a black skull and the sun itself.
#pragma once
namespace knights {
/** the plane a weapon is drawn in: x across the blade, y along it, z out of the broad side; o = where y is 0 */
struct Plane { Model& m; V o, x, y, z; M B() const { return {x, y, z}; } V operator()(float a, float b, float c = 0) const { return o + x * a + y * b + z * c; }
  /** a flat plate, turned by deg in its plane; tip = how far one long side leans back, for a ridge in the middle */
  void plate(float a, float b, float c, float w, float h, float t, int mat, float bias, float deg = 0, float lean = 0) const { m.box((*this)(a, b, c), mul(mul(B(), rotZ(rad(deg))), rotY(rad(lean))), {w, h, t}, 0.45f, mat, 0, bias); }
  /** the same thing on both broad sides */
  template <class F> void both(F f) const { for (int k = -1; k <= 1; k += 2) f((float)k); } };
/** a long hilt for two hands: leather, rings, and what holds the end */
static void hilt(const Plane& p, float lo, float hi, float r, int wrap, int ring) { p.m.cone(p(0, lo), p(0, hi), r, r, wrap, 0, 0, 0.02f); for (int i = 0; i < 3; i++) { const float y = mixf(lo, hi, 0.12f + 0.38f * i); p.m.cone(p(0, y), p(0, y + 0.4f), r + 0.3f, r + 0.3f, ring); } }

// ------------------------------------------------------------------ five great swords: the hand is at y = 0, the guard at 5, the point at 30
/** a cliff of iron: a slab with a broken back and a slanting end, no ornament but its rivets */
static void cliff(const Plane& p) { Model& m = p.m; hilt(p, -4.8f, 3.6f, 1.05f, LEATHER, PLATE); m.box(p(0, -5.8f), p.B(), {1.1f, 0.7f, 0.9f}, 0.6f, PLATE, 0, 0.12f);
  m.box(p(0, 4.4f), p.B(), {4.6f, 0.7f, 1.0f}, 0.6f, PLATE, 0, 0.10f); for (int k = -1; k <= 1; k += 2) m.box(p(k * 4.8f, 4.8f), p.B(), {0.7f, 1.4f, 1.0f}, 0.6f, PLATE, 0, 0.18f);
  p.plate(-2.0f, 15.6f, 0, 1.7f, 9.6f, 0.7f, STEEL, -0.26f, 0, 7); p.plate(2.0f, 16.6f, 0, 1.7f, 10.6f, 0.7f, STEEL, 0.0f, 0, -7); // the back in the shadow, the side of the edge in the light
  p.plate(-3.5f, 20.4f, 0, 1.2f, 4.4f, 0.7f, STEEL, -0.30f); p.plate(-3.4f, 10.0f, 0, 0.9f, 2.0f, 0.7f, STEEL, -0.32f); // ledges
  p.plate(-1.2f, 25.2f, 0, 2.9f, 1.6f, 0.65f, STEEL, -0.20f, 34); p.plate(1.8f, 26.6f, 0, 1.9f, 2.2f, 0.65f, STEEL, 0.02f, 34);
  m.cone(p(3.9f, 6.6f), p(4.1f, 28.4f), 0.75f, 0.75f, STEEL, 0, 0, 0.34f); p.both([&](float k) { for (float y : {8.6f, 13.6f, 18.6f}) m.ell(p(-0.1f, y, k * 1.3f), p.B(), {1.05f, 1.05f, 0.6f}, PLATE, 0, 0, 0.16f); }); }
/** the jaw of the thunder tiger: teeth all along the edge, and at the end it gapes, lightning between two fangs */
static void jaw(const Plane& p) { Model& m = p.m; hilt(p, -4.8f, 3.6f, 1.05f, SHEATH, GOLD); m.ell(p(0, -5.8f), p.B(), {1.5f, 1.4f, 1.5f}, SLIME, 0, 0, 0.08f);
  blade(m, p.o, p.y, p.x, {{5.6f, -0.4f, 2.7f}, {12.0f, -0.8f, 3.1f}, {18.0f, -1.0f, 3.5f}, {22.0f, -0.8f, 3.4f}}, CREAM, 0.12f, -0.06f);
  p.both([&](float k) { for (int i = 0; i < 3; i++) { const float y = 8.6f + 4.6f * i; line(m, {p(-4.0f, y + 2.2f, k * 0.6f), p(-1.6f, y, k * 1.5f), p(0.6f, y + 0.8f, k * 1.6f)}, 1.15f, 0.55f, SLIME, -0.16f); } }); // the stripes of its coat
  for (int i = 0; i < 3; i++) { const float y = 7.6f + 4.9f * i; m.cone(p(2.4f, y - 0.2f), p(6.4f + 0.3f * i, y + 3.0f), 1.75f, 0.35f, HORN, 0, 0, 0.14f); } m.cone(p(2.0f, 6.4f), p(2.3f, 20.8f), 1.35f, 1.5f, PLATE, 0, 0, 0.04f);
  line(m, {p(1.6f, 21.0f), p(5.0f, 23.8f), p(5.2f, 27.4f), p(2.6f, 31.4f)}, 2.5f, 0.4f, HORN, 0.14f); line(m, {p(-2.8f, 20.6f), p(-5.6f, 23.0f), p(-5.8f, 26.0f), p(-3.6f, 29.2f)}, 2.2f, 0.4f, HORN, -0.02f);
  line(m, {p(0.2f, 21.6f), p(-1.6f, 24.2f), p(1.0f, 25.4f), p(-0.6f, 28.6f)}, 1.35f, 0.5f, SLIME, 0.16f);
  m.box(p(0, 4.6f), p.B(), {3.2f, 0.6f, 1.2f}, 0.8f, GOLD, 0, 0.04f); for (int k = -1; k <= 1; k += 2) line(m, {p(k * 3.2f, 4.6f), p(k * 6.0f, 4.0f), p(k * 6.8f, k > 0 ? 7.2f : 1.0f)}, 1.45f, 0.35f, GOLD, k > 0 ? 0.12f : 0.02f); }
/** the scales of the night: dark scales grow over each other up to a point, their rims glow */
static void scales(const Plane& p) { Model& m = p.m; hilt(p, -4.8f, 3.4f, 1.0f, PLATE, STEEL); m.ell(p(0, -5.8f), p.B(), {1.4f, 1.6f, 1.4f}, SLIME, 0, 0, 0.0f);
  static const float W[4] = {5.6f, 7.2f, 7.0f, 5.2f}; for (int i = 3; i >= 0; i--) { const float y = 6.4f + 5.1f * i; for (int k = -1; k <= 1; k += 2) { const V a = p(k * 1.4f, y), e = p(k * W[i], y + 6.4f), q = mix(a, e, 0.60f) - p.y * 0.4f; const float b = k > 0 ? 0.14f : -0.04f; m.cone(a, q, 2.3f, 1.7f, DARK, 0, 0, b); m.cone(q, e, 1.7f, 0.35f, DARK, 0, 0, b + 0.30f); } }
  m.cone(p(0, 22.0f), p(0, 26.0f), 2.2f, 2.3f, DARK, 0, 0, 0.10f); m.cone(p(0, 26.0f), p(0, 31.8f), 2.3f, 0.3f, DARK, 0, 0, 0.34f); p.both([&](float k) { m.cone(p(0, 6.0f, k * 1.7f), p(0, 26.0f, k * 1.7f), 1.05f, 0.55f, SLIME, 0, 0, 0.0f); });
  line(m, {p(0, 4.2f), p(4.0f, 3.6f), p(7.0f, 5.0f), p(8.0f, 8.0f)}, 1.6f, 0.35f, STEEL, 0.08f); line(m, {p(0, 4.2f), p(-4.0f, 3.6f), p(-7.0f, 5.0f), p(-8.0f, 8.0f)}, 1.6f, 0.35f, STEEL, -0.04f); m.ell(p(0, 4.6f), p.B(), {1.7f, 1.7f, 2.0f}, SLIME, 0, 0, 0.2f); }
/** the spine of the bone dragon: its skull for a guard, bone after bone along the back, and an edge of ice on them */
static void spine(const Plane& p) { Model& m = p.m; for (int i = 0; i < 4; i++) m.ell(p(0, -5.4f + 2.5f * i), p.B(), {1.35f, 1.25f, 1.35f}, HORN, 0, 0, i & 1 ? -0.10f : 0.0f); m.cone(p(0, -6.4f), p(0.8f, -9.0f), 1.0f, 0.3f, HORN);
  auto bow = [](float y) { return -2.4f + 1.5f * sinf((y - 6) / 24 * PI * 1.1f); };
  blade(m, p.o, p.y, p.x, {{6.0f, 1.6f, 2.0f}, {11.0f, 2.6f, 2.6f}, {17.0f, 3.0f, 2.9f}, {22.0f, 2.4f, 2.7f}, {26.0f, 0.8f, 2.0f}, {30.8f, -2.4f, 0.4f}}, SLIME, 0.10f, -0.16f);
  for (int i = 0; i < 5; i++) { const float y = 9.0f + 4.1f * i, x = bow(y) - 0.5f, s = 1 - 0.07f * i; m.ell(p(x, y), p.B(), {2.4f * s, 1.6f * s, 2.4f * s}, HORN, 0, 0, 0.12f); line(m, {p(x - 1.0f, y - 0.2f), p(x - 3.8f * s, y + 0.6f), p(x - 5.8f * s, y + 4.0f)}, 1.65f * s, 0.3f, HORN, -0.02f); }
  m.ell(p(-0.6f, 4.4f), p.B(), {3.0f, 2.5f, 2.3f}, HORN, 0, 0, 0.12f); m.cone(p(1.4f, 4.8f), p(6.4f, 5.4f), 1.9f, 1.1f, HORN, 0, 0, 0.14f); m.cone(p(0.6f, 2.6f), p(5.4f, 2.4f), 1.1f, 0.6f, HORN, 0, 0, -0.08f); p.both([&](float k) { m.ell(p(0.6f, 4.9f, k * 2.0f), p.B(), {1.1f, 1.0f, 0.8f}, SLIME, 0, 0, 0.3f); line(m, {p(-2.0f, 5.0f, k * 1.2f), p(-5.6f, 3.2f, k * 1.8f), p(-8.4f, 4.8f, k * 1.6f)}, 1.4f, 0.3f, PLATE, 0.10f); }); }
/** the blade that parts the sky: two white edges with daylight between them, a halo, and wings for a guard */
static void heaven(const Plane& p) { Model& m = p.m; hilt(p, -4.8f, 3.4f, 1.05f, SCARF, GOLD); m.ell(p(0, -6.0f), p.B(), {1.6f, 1.6f, 1.6f}, SLIME, 0, 0, 0.1f);
  m.cone(p(0, 6.0f), p(0, 25.0f), 1.5f, 1.0f, SLIME, 0, 0, 0.20f);
  for (int k = -1; k <= 1; k += 2) { const float b = k > 0 ? 0.12f : -0.10f; p.plate(k * 2.9f, 14.6f, 0, 1.0f, 8.0f, 0.6f, STEEL, b, 0, -8.0f * k); line(m, {p(k * 3.0f, 21.6f), p(k * 3.4f, 24.6f), p(0, 31.6f)}, 1.9f, 0.35f, STEEL, b); m.cone(p(k * 4.3f, 9.0f), p(k * 4.6f, 22.4f), 0.75f, 0.85f, GOLD, 0, 0, 0.12f); m.cone(p(k * 4.4f, 22.0f), p(k * 6.0f, 25.0f), 1.1f, 0.3f, GOLD, 0, 0, 0.14f);
    line(m, {p(k * 2.0f, 6.0f), p(k * 6.6f, 8.0f), p(k * 9.2f, 14.6f)}, 2.0f, 0.4f, GOLD, 0.08f); line(m, {p(k * 2.0f, 4.4f), p(k * 7.0f, 4.8f), p(k * 10.6f, 8.6f)}, 1.9f, 0.4f, CREAM, 0.0f); }
  m.torus(p(0, 5.4f), M{p.x, p.z, p.y * -1.f}, 2.9f, 0.85f, 1, GOLD, 0, 0.10f); m.ell(p(0, 5.4f), p.B(), {2.0f, 2.0f, 1.7f}, SLIME, 0, 0, 0.36f); }

// ------------------------------------------------------------------ five shields: x to the left arm's outside, y up, z the way they look. About 15 tall
static void crossbar(const Plane& p) { p.m.cone(p(0, -3.4f, -1.2f), p(0, 3.4f, -1.2f), 0.9f, 0.9f, LEATHER, 0, 0, 0.1f); } // the strap on the inside
/** the heater of the royal guard: crimson, a golden rim, a silver lotus bud */
static void heater(const Plane& p) { Model& m = p.m; crossbar(p); const M B = p.B(); m.box(p(0, 2.6f), B, {5.0f, 3.4f, 0.4f}, 0.6f, SCARF, 0, 0.04f); m.ell(p(0, -0.6f, 0.1f), B, {5.6f, 7.0f, 1.3f}, SCARF, 0, 0, 0.0f);
  line(m, {p(-5.9f, 6.2f, 0.3f), p(0, 6.8f, 0.6f), p(5.9f, 6.2f, 0.3f)}, 0.95f, 0.95f, GOLD, 0.10f); for (int k = -1; k <= 1; k += 2) line(m, {p(k * 5.9f, 6.2f, 0.3f), p(k * 5.9f, 0.2f, 0.3f), p(k * 4.4f, -4.2f, 0.3f), p(0, -8.0f, 0.3f)}, 0.95f, 0.95f, GOLD, k > 0 ? 0.0f : 0.10f);
  for (int k = -1; k <= 1; k += 2) line(m, {p(k * 0.4f, -2.6f, 1.1f), p(k * 3.1f, -1.0f, 1.1f), p(k * 4.0f, 2.8f, 0.9f)}, 1.25f, 0.4f, STEEL, k > 0 ? -0.26f : -0.14f); // the lotus: two leaves, the bud, the stalk
  m.ell(p(0, 0.9f, 1.5f), B, {1.45f, 3.2f, 0.9f}, STEEL, 0, 0, 0.24f); m.cone(p(0, 3.0f, 1.4f), p(0, 5.0f, 1.2f), 1.0f, 0.3f, STEEL, 0, 0, 0.24f); m.cone(p(-2.0f, -3.6f, 1.2f), p(2.0f, -3.6f, 1.2f), 0.9f, 0.9f, GOLD, 0, 0, 0.14f); }
/** a thundercloud: white billows round a violet storm, a bolt across */
static void cloud(const Plane& p) { Model& m = p.m; crossbar(p); const M B = p.B(); m.ell(p(0, 0), B, {6.0f, 6.0f, 1.3f}, SHEATH, 0, 0, -0.04f);
  for (int i = 0; i < 8; i++) { const float a = (i + 0.5f) * PI / 4, R = 6.0f; m.ell(p(sinf(a) * R, cosf(a) * R, 0.1f), B, {2.5f, 2.5f, 1.6f}, CREAM, 0, 0, i & 1 ? 0.0f : 0.08f); }
  line(m, {p(2.6f, 5.6f, 1.5f), p(-1.7f, 0.6f, 1.7f), p(1.7f, 0.2f, 1.7f), p(-2.6f, -6.0f, 1.5f)}, 1.4f, 0.7f, SLIME, 0.40f); }
/** the carapace of a crystal turtle: a hexagon, six plates round a seventh, a thorn on every corner */
static void carapace(const Plane& p) { Model& m = p.m; crossbar(p); const M B = p.B(); static const float L[6] = {0.10f, 0.0f, -0.20f, -0.26f, -0.12f, 0.08f}; auto at = [&](float a, float r, float z) { return p.o + p.x * (sinf(a) * r) + p.y * (cosf(a) * r) + p.z * z; };
  m.ell(p(0, 0, -0.5f), B, {6.4f, 6.8f, 1.0f}, PLATE, 0, 0, -0.06f); for (int i = 0; i < 6; i++) { const float a = i * PI / 3, h = PI / 6; m.cone(at(a - h, 7.6f, 0), at(a + h, 7.6f, 0), 1.0f, 1.0f, PLATE, 0, 0, 0.10f); // the rim, a clean hexagon
    m.cone(at(a - h * 0.62f, 5.4f, 0.7f), at(a + h * 0.62f, 5.4f, 0.7f), 1.45f, 1.45f, SLIME, 0, 0, L[i]); m.cone(at(a + h, 7.6f, 0.2f), at(a + h, 9.0f, 0.2f), 1.2f, 0.4f, SLIME, 0, 0, L[i] + 0.06f); }
  for (int i = 0; i < 3; i++) { const float a = i * PI / 3; m.cone(at(a, -1.5f, 1.3f), at(a, 1.5f, 1.3f), 1.5f, 1.5f, SLIME, 0, 0, 0.30f); } }
/** the black skull: horns, two burning eyes, a row of teeth */
static void skull(const Plane& p) { Model& m = p.m; crossbar(p); const M B = p.B(); m.ell(p(0, 0, -0.5f), B, {6.6f, 7.4f, 1.1f}, PLATE, 0, 0, 0.06f); m.ell(p(0, 1.8f, 0.2f), B, {5.2f, 4.6f, 2.0f}, HORN, 0, 0, 0.08f); m.box(p(0, -3.6f, 0.4f), B, {2.2f, 1.8f, 0.8f}, 0.8f, HORN, 0, 0.0f);
  for (int k = -1; k <= 1; k += 2) { m.ell(p(k * 2.3f, 0.9f, 1.7f), B, {1.95f, 1.85f, 0.7f}, PLATE, 0, 0, -0.10f); m.ell(p(k * 2.2f, 0.8f, 2.1f), B, {1.15f, 1.15f, 0.8f}, SLIME, 0, 0, 0.16f); line(m, {p(k * 4.2f, 3.6f), p(k * 7.4f, 4.4f), p(k * 7.8f, 8.8f)}, 1.7f, 0.35f, HORN, k > 0 ? -0.06f : 0.06f); }
  for (int i = -1; i <= 1; i++) m.cone(p(i * 1.7f, -4.6f, 1.2f), p(i * 1.7f, -7.0f, 1.0f), 0.8f, 0.5f, HORN, 0, 0, 0.14f); }
/** the sun that never sets */
static void sundisc(const Plane& p, float a) { Model& m = p.m; crossbar(p); const M B = p.B(), F{p.x, p.z, p.y * -1.f}; for (int i = 0; i < 12; i++) { const float g = i * PI / 6 + a, l = i & 1 ? 7.4f : 9.0f; const V u = p.x * sinf(g) + p.y * cosf(g); m.cone(p.o + u * 4.4f, p.o + u * l, 1.4f, 0.35f, i & 1 ? SLIME : GOLD, 0, 0, i & 1 ? 0.0f : 0.10f); }
  m.torus(p(0, 0, 0.2f), F, 4.6f, 1.0f, 1, GOLD, 0, 0.12f); m.ell(p(0, 0, 0.2f), B, {4.2f, 4.2f, 1.6f}, SLIME, 0, 0, 0.06f); m.ell(p(0, 0, 1.2f), B, {2.2f, 2.2f, 1.4f}, SLIME, 0, 0, 0.5f); }
/** the short swords that go with them: the hand is at y = 0, the point at 20 */
static void sidearm(const Plane& p, int k) { Model& m = p.m; static const int WRAP[5] = {SCARF, SHEATH, PLATE, PLATE, SCARF}, STUD[5] = {GOLD, CREAM, STEEL, HORN, GOLD}, EDGE[5] = {STEEL, STEEL, SLIME, HORN, STEEL}; const int st = STUD[k], ed = EDGE[k];
  m.cone(p(0, -2.4f), p(0, 1.6f), 0.95f, 0.95f, WRAP[k]); m.ell(p(0, -3.4f), p.B(), {1.3f, 1.3f, 1.3f}, st, 0, 0, 0.08f); for (int s = -1; s <= 1; s += 2) line(m, {p(0, 2.4f), p(s * 2.6f, 2.4f), p(s * 3.6f, k == 3 ? 5.0f : 3.4f)}, 1.05f, 0.7f, st, 0.06f);
  blade(m, p.o, p.y, p.x, {{3.2f, 0, 1.6f}, {14.0f, 0, 1.6f}, {20.0f, 0, 0.3f}}, ed, 0.12f, -0.12f); }

// ------------------------------------------------------------------ how they are held
/** the great sword g..: slides back through the hands until its widest corners, its point and its pommel are inside the picture and above the ground (lo < 0: it lies loose and may slide forward too) */
static float draw(V g, V d, V x, int k, float lo) { static const float W[5][2][2] = {{{4.6f, 28.0f}, {4.2f, 28.6f}}, {{6.4f, 27.4f}, {3.2f, 31.0f}}, {{6.6f, 26.0f}, {1.0f, 32.0f}}, {{4.6f, 26.0f}, {3.2f, 31.0f}}, {{6.2f, 25.0f}, {1.0f, 32.0f}}}; // half the breadth, how far out
  float best = 0, least = 1e9f; for (float back = lo; back < 14; back += 0.25f) { float out = 0; for (int c = 0; c < 6; c++) { const float a = c > 3 ? 1.2f : W[k][c / 2][0], b = c > 3 ? (k == 3 ? -8.6f : -6.8f) : W[k][c / 2][1]; const V h = g + d * (b - back) + x * (c & 1 ? a : -a); const float o = hypotf(h.x, h.z), y = h.y * 0.891f, z = o * 0.454f, R = 1.5f;
      out = std::max({out, o + R - 38.5f, y + z + R - 66.5f, z + R - y - 10.2f, c > 3 ? 0.f : 0.7f - h.y}); } const float cost = out * 12 + fabsf(back); if (cost < least) least = cost, best = back; } return best; }
static void great(Rig& r, int k, void (*own)(const Plane&) = nullptr) { const Pose& q = r.q; V g = r.palm[1], d = norm(q.swordDir), flat{0, 1, 0.2f}; const int how = (int)q.grip; float side = q.scarfDir.x < 0 ? 1.f : -1.f, back = 0; // side: the sharp side leads the blow
  if (r.icon) { d = norm(V{0.71f, 0.71f * 0.891f, -0.71f * 0.454f}); flat = {0, 0.454f, 0.891f}; side = 1; }
  else if (r.stowed()) { g = r.cp(-7.6f, 8.6f, r.adv ? -8.6f : -6.6f); d = r.Rc * norm(V{0.52f, -0.85f, -0.10f}); flat = r.Rc.z; side = -1; } // slung across the back, the hilt over the right shoulder
  else if (q.sword < 0.5f) { const V rest = r.S[1] + r.Rc * V{-7.0f, 5.0f, -2.0f}; d = how == nv::RUSH ? norm(V{-0.30f, 0.20f, -0.93f}) : how == nv::AIR ? norm(V{-0.60f, 0.70f, 0.32f}) : norm(norm(V{-0.40f, 0.86f, -0.28f}) + norm(rest - g) * 0.7f); flat = {0.70f, 0.2f, 0.70f}; side = k == 3 ? 1.f : -1.f; } // carried over the shoulder
  else { if (q.floor && d.x < 0.4f) d = norm(V{-0.5f, 0.5f, 0.7f}); // sitting down: from the shoulder to the lap
    const bool two = len(q.arm[0].target - q.arm[1].target) < 2.6f && q.arm[0].ik && q.laid <= 0; if (two) { flat = {0.82f, 0.57f, 0}; side = -1; } else flat = mix(flat, r.Rc.z * -1.f, smooth(clampf((d.y - 0.6f) / 0.2f, 0, 1))); if (q.floor) flat = norm(V{0, 0.86f, 0.5f}); }
  flat = norm(flat - d * dot(d, flat)); const V x = norm(cross(d, flat)) * side; if (q.laid > 0) g = g - V{g.x, 0, g.z} * (0.07f * q.laid); if (!r.icon && !r.stowed()) back = draw(g, d, x, k, q.laid > 0 ? -8.f : 0.f); const Plane p{r.m, g - d * back, x, d, cross(x, d)}; r.mid = g + d * 11.0f;
  own ? own(p) : k == 0 ? cliff(p) : k == 1 ? jaw(p) : k == 2 ? scales(p) : k == 3 ? spine(p) : heaven(p); }
/** sword in the right hand, shield on the left forearm */
static void guard(Rig& r, int k) { const Pose& q = r.q; V g = r.palm[1], d = norm(q.swordDir), flat{0, 1, 0}; const int how = (int)q.grip; const float c = cosf(q.hairPhase * 2 * PI);
  const V h = norm(r.W[0] - r.E[0]); V at, n, up; // the shield: its middle, the way it looks, its upper end
  if (r.icon) { d = norm(V{0.71f, 0.71f * 0.891f, -0.71f * 0.454f}); flat = n = {0, 0.454f, 0.891f}; up = {0, 0.891f, -0.454f}; g = V{0, 30, 0} - d * 9.0f; at = V{0, 30, 0} + n * 3.0f; }
  else if (r.stowed()) { g = r.cp(-6.6f, 8.0f, r.adv ? -8.2f : -6.2f); d = r.Rc * norm(V{0.60f, -0.80f, r.adv ? -0.10f : 0}); flat = r.Rc.z; at = r.cp(0.6f, 0.4f, r.adv ? -11.0f : -9.0f); n = r.Rc.z * -1.f; up = r.Rc.y; } // both on the back, the shield over the blade
  else { if (q.sword < 0.5f) d = how == nv::RUN ? norm(V{-0.46f, 0.72f, 0.34f + 0.30f * c}) : how == nv::AIR ? norm(V{-0.62f, 0.56f, 0.40f}) : how == nv::RUSH ? norm(V{-0.30f, 0.20f, -0.93f}) : norm(V{-0.24f, -0.34f, 0.9f});
    const float apart = q.sword >= 0.5f && q.arm[0].ik ? smooth(clampf((len(r.W[0] - r.W[1]) - 3) / 6, 0, 1)) : 1; n = r.Rc * norm(mix(V{1, 0.1f, 0.1f}, V{0.78f, 0.12f, 0.62f}, apart)); n = norm(n - h * (dot(n, h) * 0.35f)); up = r.Rc.y; at = r.W[0] - h * 1.2f + n * 3.7f; // both hands on the hilt: the shield stays at the side
    if (q.laid > 0) { n = norm(mix(n, V{0.08f, 1, 0.12f}, q.laid)); up = mix(up, norm(V{0.5f, 0, -0.86f}), q.laid); at = mix(at, V{12.5f, 1.9f, 8.0f}, q.laid); } } // fallen: it lies beside the left leg
  up = norm(up - n * dot(up, n)); if (!r.icon && !r.stowed()) at.y = std::max(at.y, 8.6f * fabsf(up.y) + 1.2f); if (fabsf(dot(d, flat)) > 0.9f) flat = r.Rc.z; const V x = norm(cross(d, flat)); r.mid = r.stowed() ? at : g + d * 7.2f;
  sidearm({r.m, g, x, d, cross(x, d)}, k); const Plane p{r.m, at, cross(up, n), up, n}; k == 0 ? heater(p) : k == 1 ? cloud(p) : k == 2 ? carapace(p) : k == 3 ? skull(p) : sundisc(p, 0); }
static void wayArm(Rig& r, int k) { k < 5 ? great(r, k) : guard(r, k - 5); }

static Enlist enlistWays([] {
  // the great swords
  palette("arm_greata", {{STEEL, {0x363e58, 0x5c6a86, 0x8c9cb4, 0xc4d2de, 0xffffff}}, {PLATE, {0x181a26, 0x2c3040, 0x474e62, 0x6e788e, 0xaab4c6}}, {LEATHER, {0x331b1e, 0x5a3024, 0x8a5230, 0xb87c48, 0xdeac74}}});
  palette("arm_greatb", {{HORN, {0x7a5c70, 0xb89c94, 0xecd8b4, 0xfff4da, 0xffffff}}, {PLATE, {0x120c26, 0x221842, 0x382a66, 0x56448e, 0x8a76c0}}, {SLIME, {0x4a24c0, 0x7a48ff, 0xb78cff, 0xdcccff, 0xffffff}}, {GOLD, {0x74401a, 0xb87620, 0xf0a838, 0xffd66c, 0xfff8c8}}, {SHEATH, {0x1c1240, 0x30206c, 0x4c36a0, 0x7058cc, 0xa898f0}}, {CREAM, {0x7a2c14, 0xb8501c, 0xec8430, 0xffb458, 0xffe0a0}}});
  palette("arm_greatc", {{DARK, {0x0c0a22, 0x1c1644, 0x32266c, 0x54409a, 0x947cd4}}, {SLIME, {0x8a1a8c, 0xc83cc4, 0xee84e4, 0xffbcf6, 0xffffff}}, {STEEL, {0x44406e, 0x7470a0, 0xaca8d0, 0xe0dcf4, 0xffffff}}, {PLATE, {0x1a0c22, 0x30183c, 0x4e2a5c, 0x74447e, 0xa878ac}}});
  palette("arm_greatd", {{HORN, {0x5c5470, 0x9c948e, 0xd8cdb0, 0xf6eed6, 0xffffff}}, {SLIME, {0x1e4ca4, 0x3c8cdc, 0x72c8f6, 0xb4ecff, 0xf6ffff}}, {PLATE, {0x141a34, 0x26305a, 0x3e4c84, 0x6276b0, 0x9cb0dc}}});
  palette("arm_greate", {{STEEL, {0x7c7894, 0xbcb8c8, 0xeae6e4, 0xfffcf2, 0xffffff}}, {GOLD, {0x7a401a, 0xba7420, 0xf0ac34, 0xffda66, 0xfffac4}}, {SLIME, {0xb0600c, 0xf0a020, 0xffd050, 0xffee9c, 0xffffff}}, {SCARF, {0x121a4e, 0x1e3080, 0x2e50b8, 0x4c7ce0, 0x8cb8f8}}, {CREAM, {0x7c7894, 0xbcb8c8, 0xeae6e4, 0xffffff, 0xffffff}}}); GEMS["arm_greate"] = {GOLD};
  // the shields
  palette("arm_shielda", {{SCARF, {0x5a0f1e, 0x941a2c, 0xc82c38, 0xee5648, 0xff9478}}, {GOLD, {0x6d3f1c, 0xa86a20, 0xe0a236, 0xfbd668, 0xfff6bc}}, {STEEL, {0x4a5474, 0x8492aa, 0xc0ccda, 0xf0f4f8, 0xffffff}}});
  palette("arm_shieldb", {{CREAM, {0x6c64a0, 0xa49cd0, 0xd8d2f0, 0xf8f4ff, 0xffffff}}, {SHEATH, {0x1c1450, 0x30247c, 0x4a3aac, 0x6e5cd4, 0xa898f4}}, {SLIME, {0x5a34d0, 0x8c5cff, 0xb78cff, 0xe6d8ff, 0xffffff}}, {STEEL, {0x44487c, 0x7c84b8, 0xb8c0e4, 0xeceeff, 0xffffff}}});
  palette("arm_shieldc", {{SLIME, {0x1e58a8, 0x3c96dc, 0x78ccf6, 0xb8eeff, 0xf8ffff}}, {PLATE, {0x0e2240, 0x183a62, 0x28588a, 0x4482b4, 0x80b8dc}}});
  palette("arm_shieldd", {{HORN, {0x5e4c62, 0xa08e84, 0xdaccaa, 0xf8eed2, 0xffffff}}, {PLATE, {0x0e0a18, 0x1e162c, 0x342844, 0x544468, 0x9080a8}}, {SLIME, {0x8a1a8c, 0xc83cc4, 0xee84e4, 0xffbcf6, 0xffffff}}});
  palette("arm_shielde", {{GOLD, {0x7a401a, 0xba7420, 0xf0ac34, 0xffda66, 0xfffac4}}, {SLIME, {0xb4500c, 0xf08a1c, 0xffbc40, 0xffe888, 0xffffff}}, {STEEL, {0x7c7894, 0xbcb8c8, 0xeae6e4, 0xfffcf2, 0xffffff}}, {SCARF, {0x5a0f1e, 0x961c2c, 0xd0343c, 0xf46a54, 0xffb090}}}); GEMS["arm_shielde"] = {GOLD}; });
}
