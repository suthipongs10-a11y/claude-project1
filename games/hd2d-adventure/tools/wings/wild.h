// Friends of the wild: the wings of a small bright bird, for everybody who plays in the closed beta. Needs wings/plumes.h (plume, limb) before it.
#pragma once
namespace wings {
namespace wilds {
// every tone is a material of its own with an almost even ramp: so both wings are alike, whatever side the light comes from, and nothing flickers
static const int GREEN = LEAF, LINE = MOSS, MINT = ROCK, RIM = HORN, SKY = SCARF, NAVY = TUNIC, PAW = CREAM;
/** a round paddle: narrow at the root, broad from the middle on, its end is half a circle */
static float paddle(float u, int) { return u < 0.5f ? 0.6f + 0.4f * sinf(u / 0.5f * PI / 2) : sqrtf(std::max(0.f, 1 - powf((u - 0.5f) / 0.5f, 2.5f))); }
static float scallop(float u, int) { return u < 0.4f ? 0.45f + 0.55f * sinf(u / 0.4f * PI / 2) : sqrtf(std::max(0.f, 1 - powf((u - 0.4f) / 0.6f, 2.4f))); }
/** พงไพร: four long round fingers and three short quills, green down to ends that are dipped in navy; over their roots a band of sky blue and a row of round mint scallops; a navy front edge that bends at the wrist */
static void wild(Side& w0) { const Flap& f = w0.f; const float o = clampf(f.open, 0, 1);
  // a little cupped and turned, so that somebody who stands beside it still sees feathers and no edge
  const float cup = std::max(0.f, 20 - f.sweep) * 0.9f; const Side w = w0.joint(0, 0, 0, cup, 0);
  const Arm a = limb(f, 7, 11, 5, 22, 48, 6, give(f, 0.35f)); const V E = a.elbow, R = a.wrist, H = a.end, O{-1, -1, 0};
  auto quill = [](float L, bool first) -> Dye { return [=](float u, float v, float e) -> Ink { const float d = (1 - u) * L; if (u < 0.12f || d < 2.7f + 0.07f * v * v) return {NAVY, 0}; if (first && v > 0 && e < 1.5f) return {NAVY, 0}; if (e < 0.85f) return {LINE, 0}; return {GREEN, v > 0.6f ? 0.16f : 0}; }; };
  const float top = mixf(a.hand - 6, a.hand + 8, o), low = mixf(-92, -66, o);
  static const float LH[4] = {24.5f, 25.5f, 24.5f, 22}, LF[3] = {17.8f, 16.4f, 15.2f};
  for (int i = 0; i < 4; i++) { const float u = i / 3.f; const V p = mix(H, R, u); const float L = LH[i] * mixf(0.84f, 1, o); plume(w, {p + V{0, 0, -0.6f - u * 0.9f}, mixf(top, low, u), L, 7.2f, -8 * o}, paddle, GREEN, quill(L, i == 0)); }
  for (int i = 0; i < 3; i++) { const float u = (i + 0.7f) / 3.2f; const V p = u < 0.66f ? mix(R, E, u / 0.66f) : mix(E, O, (u - 0.66f) / 0.34f); const float L = LF[i]; plume(w, {p + V{0, 0, -1.9f - u * 0.7f}, mixf(-78, -94, u), L, 7.4f, 0}, paddle, GREEN, quill(L, false)); }
  // over their roots, on both faces: sky blue, and on it the scallops
  for (int side = 0; side < 2; side++) for (int row = 0; row < 2; row++) { const int nc = row ? 5 : 7; for (int i = 0; i < nc; i++) { const float u = (i + (row ? 0.3f : 0.55f)) / nc; const V p = u < 0.30f ? mix(H, R, u / 0.30f) : u < 0.76f ? mix(R, E, (u - 0.30f) / 0.46f) : mix(E, O, (u - 0.76f) / 0.24f); const float deg = u < 0.5f ? mixf(top - 22, -72, u / 0.5f) : mixf(-72, -94, (u - 0.5f) / 0.5f), L = row ? mixf(7.6f, 5.8f, u) : mixf(11.2f, 8.4f, u);
      const float z = side ? -2.3f - 1.1f * std::min(1.f, u * 2) - 0.7f * row : 0.5f - u * 0.9f + 0.7f * row;
      plume(w, {p + way(deg) * (row ? 0.5f : 1.2f) + V{0, 0, z}, deg, L, row ? 6.4f : 7.6f, 0}, scallop, row ? MINT : SKY, row ? Dye([=](float u, float v, float e) -> Ink { const float d = (1 - u) * L; if (o < 0.7f && d > L - 1.6f) return {NAVY, 0}; return {d < 1.5f + 0.10f * v * v || ((side ? v > 0 : v < 0) && e < 1.15f) ? RIM : MINT, d > 3.4f ? 0.3f : 0}; }) : Dye([](float u, float, float) -> Ink { return {u < 0.3f ? NAVY : SKY, 0}; })); } }
  for (int k = 0; k < 2; k++) { const float z = k ? -3.6f : 0.9f; w.line({V{-0.4f, 0, z}, E + V{-0.5f, 0.9f, z}, R + V{-0.5f, 0.9f, z}, H + V{0, 1.4f, z + k * 1.2f}, H + way(top) * 9 + V{0, 2.6f, z * 0.3f - 0.3f}}, 1.7f, 0.9f, NAVY, 0, 1, 0.8f); } }
/** on the back: the print of a paw, flat */
static void paw(Model& m, const Flap& f) { const M L = rotX(rad(f.lean)); const float in = 3.0f * std::max(0.f, 0.8f - f.open); /* folded wings lie thicker on the back */ auto dot_ = [&](float x, float y, float r, float h, int mat, float z) { m.ell(L * V{x, y, z - in}, L, {r, h, 0.7f}, mat, 0, 0, 0.05f); };
  m.ell(L * V{0, -1.0f, -6.4f - in}, L, {5.4f, 5.4f, 1.2f}, NAVY, 0, 0, 0); dot_(0, -2.7f, 2.3f, 1.9f, PAW, -7.5f); dot_(-2.9f, 0.4f, 1.0f, 1.3f, PAW, -7.4f); dot_(0, 1.9f, 1.0f, 1.3f, PAW, -7.5f); dot_(2.9f, 0.4f, 1.0f, 1.3f, PAW, -7.4f); }
}
static Enrol wilds_([] {
palette("wing_wild", {{MOSS, {0x0c5a58, 0x0f7a58, 0x118058, 0x12865a, 0x148c5c}}, {LEAF, {0x1c9860, 0x24ac60, 0x30be68, 0x3ecc70, 0x58dc80}}, {ROCK, {0x58cc94, 0x7ce8ac, 0x90f2b8, 0xa0f8c4, 0xbcffd4}}, {HORN, {0x28a878, 0x30b87c, 0x38c484, 0x40cc8a, 0x50d894}}, {SCARF, {0x2488dc, 0x2ca4f0, 0x3cb6fa, 0x46c0ff, 0x74d4ff}}, {TUNIC, {0x0c1244, 0x141e62, 0x1a2876, 0x22348c, 0x2c42a4}}, {CREAM, {0x58b0a0, 0xa8e8c0, 0xe4fcdc, 0xffffff, 0xffffff}}}); PAIRS.push_back({"wild", wilds::wild, wilds::paw}); });
}
