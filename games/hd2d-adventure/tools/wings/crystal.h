// Wings of the crystal seekers: all day crystals appear somewhere in the lands, and people go out to find them. They come out of a mystery box and from nowhere else. Needs wings/scales.h (hang) before it.
#pragma once
namespace wings {
namespace seekers {
static const int FRAME = PANTS, ROOT_L = TUNIC, ROOT_D = SHEATH, MID_L = LEAF, MID_D = MOSS, TIP_L = SCARF, TIP_D = LEATHER, GLINT = CREAM, STAR_L = BOOT, STAR_D = DARK;
/** one crystal from p on, like a quartz out of the rock: it widens up to its shoulders and is cut there to a long point. A real stone: a ridge runs along the front and the back of it, a light side above and a deep side below, so that it has its colours from the narrow side too. Aqua, turquoise, and the cap green; a thin navy plate through the middle is its frame */
static void facet(const Side& w, V p, float deg, float back, float twist, float l, float wide, float deep, float rim, bool glint) {
  const Side s = w.joint(p.x, p.y, deg, back, twist, p.z); const float h = wide * 0.5f, cap = 1 - 1.12f * wide / l /* where the shoulders are */, k = h - rim; const V tip{l, h * 0.13f, 0};
  if (rim > 0) s.plate({{0, -h * 0.42f}, {l * 0.38f, -h * 0.84f}, {l * (cap - 0.02f), -h}, tip, {l * (cap + 0.04f), h}, {l * 0.38f, h * 0.84f}, {0, h * 0.42f}}, 0.12f, FRAME, false);
  const V top{l - 0.9f, tip.y, 0};
  for (int z = -1; z <= 1; z += 2) { const float m = z < 0 ? h * 0.30f : 0 /* seen from behind the wing shows more of its upper side: the ridge lies higher there */; const V a{0.6f, m * 0.4f, deep * 0.55f * z}, b{l * 0.44f, m * 0.85f, deep * 0.9f * z}, c{l * (cap + 0.05f), m, deep * z};
    for (int y = -1; y <= 1; y += 2) { const bool up = y > 0; const V d{0.6f, h * 0.42f * y - rim * 0.6f * y, 0}, e{l * 0.36f, (h * 0.83f - rim) * y, 0}, g{l * (cap + (up ? 0.03f : -0.02f)), k * y, 0}; const int R = up ? ROOT_L : ROOT_D, K = up ? MID_L : MID_D; const float q = 0.26f, bias = up ? 0.08f : 0.26f;
      s.web(a, b, e, q, R, bias); s.web(a, e, d, q, R, bias); s.web(b, c, g, q, K, bias); s.web(b, g, e, q, K, bias); s.web(c, top, g, q, up ? TIP_L : TIP_D, bias);
      if (up && glint) { const float x1 = l * (cap + 0.01f), y1 = mixf(m, k, 0.70f), y0 = mixf(m, k, 0.42f); s.web({x1 - 5.5f, y1 * 0.92f, deep * 0.30f * z}, {x1, y1, deep * 0.30f * z}, {x1 - 1, y0, deep * 0.58f * z}, 0.36f, GLINT, 0.3f); } } } }
/** ปีกผลึก: five long crystals like an opened fan */
static void crystal(Side& r) { const Side w = hang(r, 5); const Flap& f = w.f; const float o = clampf(f.open, 0, 1); const bool small = f.lean == 0 && f.ground < -90;
  static const int n = 5; static const float L[n] = {32, 36, 31.5f, 25, 16.5f}, W_[n] = {9.2f, 10.2f, 9.8f, 8.8f, 7.4f}, BACK[n] = {0, 7, 14, 8, -5}, DOWN[n] = {0, 8, 5, 1, 0} /* they stand apart from the side, too */;
  // raised wings never close over the head: the fan is pushed together from above, and a V stays open
  const float lift = std::max(0.f, f.lift), want = 53 + f.tip * 0.3f + lift, lim = 54, top = (want > lim ? lim + (want - lim) * 0.12f : want) - lift, low = -66 - 0.3f * lift;
  w.ball({1.5f, 0.3f, -1.8f}, 2.4f, FRAME);
  for (int i = 0; i < n; i += small ? 2 : 1 /* three thick ones are all that the bag can show */) { const float u = i / (n - 1.f), deg = mixf(mixf(-58, -92, u), mixf(top, low, u) + f.tip * 0.3f * (1 - u) - DOWN[i], o), g = mixf(0.64f, 1, o);
    const V c{2.0f, 0.5f, 0}, p = c + way(deg) * (3.4f * o); facet(w, {p.x, p.y, -0.9f * i}, deg, BACK[i] * o, -20, L[i] * g, W_[i] * mixf(0.78f, 1, o) * (small ? 1.7f : 1), mixf(1.2f, 1.9f, o), small ? 0 /* the picture for the bag has its line round it anyway */ : i < 3 ? 1.1f : 0.8f, i < 2 && f.sweep < 39); } }
/** the star on the back: a small crystal of the same kind, four points, each parted into pale and deep */
static void star(Model& m, const Flap& f) { const M B = rotX(rad(f.lean)); auto at = [&](float a, float r, float z) { return B * V{cosf(rad(a)) * r, -0.3f + sinf(rad(a)) * r, z}; };
  for (int i = 0; i < 4; i++) { const float a = i * 90 + 90, R = i & 1 ? 5.0f : 6.6f, q = 2.5f; const V c = at(0, 0, -7.6f); for (int s = -1; s <= 1; s += 2) { m.tri(at(0, 0, -5.6f), at(a, R + 1.3f, -5.6f), at(a + 45 * s, q + 0.9f, -5.6f), 0.7f, FRAME); m.tri(c, at(a, R, -6.2f), at(a + 45 * s, q, -6.2f), 0.35f, (s < 0) ? STAR_D : STAR_L, 0.1f); } }
  m.ell(at(0, 0, -7.7f), B, {1.1f, 1.1f, 0.7f}, GLINT, 0, 0, 0.5f); }
}
static Enrol seekers_([] { // the darkest shade of every stone is navy: that makes the line round it, from whatever side it is seen
  palette("wing_crystal", {{PANTS, {0x1c2c84, 0x20348e, 0x243c9a, 0x2844a4, 0x3050b4}}, {TUNIC, {0x2444a0, 0x6ccaf2, 0x7cd8fa, 0x8ce4ff, 0xa4f0ff}}, {SHEATH, {0x2444a0, 0x3290d6, 0x389cde, 0x40a8e6, 0x50b4ee}},
    {LEAF, {0x2444a0, 0x5cd8dc, 0x6ce4e4, 0x7cf0ea, 0x98f8f2}}, {MOSS, {0x2444a0, 0x209eb8, 0x24a8c0, 0x2cb4c8, 0x3cc0d0}}, {SCARF, {0x2444a0, 0x6ce89c, 0x84f4a8, 0x9cfab4, 0xbcfecc}}, {LEATHER, {0x2444a0, 0x1aa682, 0x20b488, 0x2ac092, 0x3cce9e}},
    {BOOT, {0x2444a0, 0x90e4f4, 0xa4eef8, 0xb8f6fc, 0xc8faff}}, {DARK, {0x2444a0, 0x2ca8c4, 0x34b4cc, 0x3cc0d4, 0x50ccdc}}, {CREAM, {0xe0fbff, 0xf0ffff, 0xffffff, 0xffffff, 0xffffff}}});
  PAIRS.push_back({"crystal", seekers::crystal, seekers::star}); });
}
