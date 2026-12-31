// The headpiece of those who were there first: a gift for the players of the closed beta. Nothing drops it and nobody sells it.
// Head coordinates as in costume.h: x = the left of the wearer, y = up, z = forward. It is an open circlet: the hair stays whole (FULL in src/look.js).
// Materials: STEEL = dark steel, GOLD, SLIME = the star on the brow and the light in the blades, HORN = the ring. The last two are light themselves.
#pragma once
namespace pioneers {
struct Ring { M T; V b; float R; /** a place on the circlet: g = angle from the brow, o = outwards */ V at(float g, float y = 0, float o = 0) const { return b + T * V{sinf(g) * (R + o), y, cosf(g) * (R + o) * 0.96f}; } M pin(float g) const { return mul(T, rotY(g)); } };
/** a straight blade from a along d: flat, widest at a third of its length, its lower edge of gold, a line of light along the middle */
static void blade(Model& m, bool icon, V a, V d, V down, float len, float w, float light, float bias) { const V e = norm(down - d * dot(down, d)); const V s = a + d * (len * 0.34f), t = a + d * len; const V lo = s + e * w, hi = s - e * w, mid = a + d * (len * 0.36f);
  if (icon) for (int k = 0; k < 5; k++) { const V q = mix(hi, lo, k / 4.f); m.cone(a, q, 0.6f, 0.7f, STEEL, 0, 0, (k < 3 ? 0.10f : -0.10f) + bias); m.cone(q, t, 0.7f, 0.4f, STEEL, 0, 0, (k < 3 ? 0.10f : -0.10f) + bias); } // sheets do not grow and shrink with the picture for the bag
  else { m.tri(a, hi, t, 0.55f, STEEL, 0.10f + bias); m.tri(a, lo, t, 0.55f, STEEL, -0.10f + bias); }
  m.cone(a, lo, 0.9f, 0.85f, GOLD, 0, 0, 0.06f); m.cone(lo, t, 0.85f, 0.35f, GOLD, 0, 0, 0.12f); if (light > 0) m.cone(a + d * (len * 0.16f), mid + d * (len * light), 0.95f, 0.45f, SLIME, 0, 0, 0.04f); }

/** มงกุฎผู้บุกเบิก: a slim circlet of dark steel and gold, a star of cyan light on the brow, two swept blades at each temple and a broken ring of light that floats above */
static void pioneer(Rig& r) { Model& m = r.m; const M& R = r.Rh; m.shine |= 1u << SLIME | 1u << HORN; const float w = sinf(r.q.hairPhase * 2 * PI); const Ring h{mul(R, rotX(rad(-8))), r.hp(0, 5.0f, -1.2f), 8.0f};
  // the circlet: steel with a line of gold under it, higher at the back
  auto y = [](float g) { return std::max(0.f, -cosf(g)) * 1.4f; }; for (int i = 0; i < 24; i++) { const float g = i * PI / 12, k = g + PI / 12; m.cone(h.at(g, y(g) + 0.7f), h.at(k, y(k) + 0.7f), 1.05f, 1.05f, STEEL, 0, 0, 0.0f); m.cone(h.at(g, y(g) - 0.9f), h.at(k, y(k) - 0.9f), 0.65f, 0.65f, GOLD, 0, 0, 0.10f); }
  // the brow: two wings of gold that rise to a star of light with four points, on a mount of dark gold
  for (int s = -1; s <= 1; s += 2) m.cone(h.at(s * 1.05f, 1.6f, 0.4f), h.at(s * 0.44f, 3.6f, 0.7f), 0.5f, 0.95f, GOLD, 0, 0, 0.10f);
  { const V c = h.at(0, 3.0f, 2.4f); const M F = h.pin(0); static const float L[4] = {7.4f, 4.7f, 5.2f, 4.7f}; for (int i = 0; i < 4; i++) { const float a = i * PI / 2; const V d = F * V{sinf(a), cosf(a), 0}, o = c - F.z * 1.9f; m.cone(o, o + d * (L[i] + 0.5f), 2.9f, 0.6f, GOLD, 0, 0, -0.16f); m.cone(c, c + d * L[i], 1.75f, 0.45f, SLIME, 0, 0, r.icon ? -0.16f : -0.04f); } m.ell(c + F.z * 1.0f, F, {1.3f, 1.3f, 1.0f}, SLIME, 0, 0, 0.35f); }
  // the blades
  for (int s = -1; s <= 1; s += 2) { const V a = h.at(s * 1.45f, 1.0f, 0.6f), down = h.T * V{s * 0.06f, -1, 0.10f}; const float f = r.q.hairBack * 0.08f;
    blade(m, r.icon, a + h.T * V{0, 0.4f, 0}, h.T * norm(V{s * 0.60f, 0.66f - f, -0.46f - f}), down, 18.0f, 2.8f, 0.24f, 0.06f);
    blade(m, r.icon, a + h.T * V{0, -0.8f, -0.4f}, h.T * norm(V{s * 0.68f, 0.24f - f, -0.64f - f}), down, 13.0f, 2.2f, 0, 0.0f);
    m.ell(a + h.T * V{s * 0.5f, 0, 0.6f}, h.pin(s * 1.42f), {2.1f, 2.1f, 1.2f}, GOLD, 0, 0, 0.10f); m.ell(a + h.T * V{s * 1.4f, 0, 0.8f}, h.pin(s * 1.42f), {1.2f, 1.2f, 0.9f}, SLIME, 0, 0, 0.06f); }
  // the ring of light: three arcs that thin out to their ends
  const V c = r.hp(0, 16.4f + 0.5f * w, -2.0f); const M H = mul(R, rotX(rad(r.icon ? 30 : 10))); static const float A[3][2] = {{0.55f, 1.75f}, {2.20f, 4.08f}, {4.53f, 5.73f}};
  for (auto& q : A) { const int n = 7; auto on = [&](int i) { const float g = mixf(q[0], q[1], (float)i / n); return c + H * V{sinf(g) * 8.4f, 0, cosf(g) * 8.4f}; }; auto t = [&](int i) { return r.icon ? 0.62f : 0.4f + 0.55f * sinf(PI * i / n); }; for (int i = 0; i < n; i++) m.cone(on(i), on(i + 1), t(i), t(i + 1), HORN, 0, 0, 0.10f); } }

static Enlist beta([] {
  palette("hat_pioneer", {{STEEL, {0x12172c, 0x232d52, 0x3c4e80, 0x6c88b8, 0xc4dcf8}}, {GOLD, {0x7c4214, 0xc07c1c, 0xf4bc38, 0xffe47c, 0xfffbdc}}, {SLIME, {0x0858a8, 0x1090e0, 0x28d0ff, 0x90f4ff, 0xffffff}}, {HORN, {0x20a0e8, 0x40c8ff, 0x80ecff, 0xc8fcff, 0xffffff}}});
  THINGS.insert(THINGS.end(), {{"hat_pioneer", pioneer, false, true}}); });
}
