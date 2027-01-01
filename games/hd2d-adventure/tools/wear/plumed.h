// The plumed hat of the closed beta: a gift, nothing drops it and nobody sells it. It goes with the green wings with navy edges.
// Head coordinates as in costume.h: x = the left of the wearer, y = up, z = forward. It presses the hair flat like the other hats with a brim.
// Materials: SHEATH = navy velvet, RAG = its silk lining (seen where the brim is pinned up), GOLD = cord and star, LEAF / TUNIC / STEEL = the feather
// from emerald over turquoise to sky blue, CREAM = its quill.
#pragma once
namespace plumed {
static V pol(V c, const M& T, float g, float R, float y) { return c + T * V{sinf(g) * R, y, cosf(g) * R * 0.97f}; }
static V bez(V a, V b, V c, V d, float t) { return mix(mix(mix(a, b, t), mix(b, c, t), t), mix(mix(b, c, t), mix(c, d, t), t), t); }
static const float PIN = 0.86f;   // where the brim is pinned up: the angle from the brow over the left

/** does the feather stay inside the picture from all eight sides? on = the place at 0..1 along it, wide = half its width there. A somersault comes after the hat is drawn (tumble in rig.h), so it is reckoned in here */
template <class A, class B> static bool inside(const Rig& r, A on, B wide) { const Pose& q = r.q; const M F = mul(rotY(rad(q.pyaw)), mul(rotX(rad(q.flip)), rotY(rad(-q.pyaw)))); const V o{0, 20, 0};
  for (int i = 0; i <= 12; i++) { const float t = i / 12.f, R = wide(t) * 1.15f + 1.2f; V v = on(t); if (q.flip != 0) v = o + F * (v - o) + V{0, 4.0f * (1 - cosf(rad(q.flip))), 0}; for (int d = 0; d < 8; d++) { const float a = d * PI / 4, x = v.x * cosf(a) + v.z * sinf(a), z = v.z * cosf(a) - v.x * sinf(a), y = v.y * cosf(CAM_PITCH) - z * sinf(CAM_PITCH); if (fabsf(x) + R > 39 || y + R > 67 || (q.hatOff <= 0 && y - R < -11)) return false; } } return true; }

/** หมวกขนนกราตรีมรกต: a wide hat of navy velvet, worn aslant; its left side pinned up with a golden star, a golden cord round the crown, one long feather that bows back */
static void plumed(Rig& r) { Model& m = r.m; m.shine |= 1u << SCARF; if (r.icon) r.Rh = mul(rotX(rad(4)), rotY(rad(-8))); /* in the bag it shows the star and the feather */ const M& R = r.Rh; const M T = mul(R, mul(rotX(rad(-9)), rotZ(rad(3)))); const V b = r.hp(-0.2f, 5.2f, -1.2f); const int n = 40;
  const float low = 4.2f * (1 - cosf(rad(r.q.flip))) * 0.5f;
  // the brim
  auto up = [](float g) { float d = fabsf(g - PIN); d = std::min(d, 2 * PI - d); return 1 - smooth(d / 1.25f); };
  auto edge = [&](int i, float in = 0) { const float g = i * 2 * PI / n, u = up(g), c = cosf(g), s = sinf(g); const float q = 12.4f + 0.2f * std::max(0.f, -s) + 2.0f * std::max(0.f, -c), y = 0.3f + 0.6f * c * c * (c > 0 ? 1 : 0.4f) + 3.0f * std::max(0.f, -s); return pol(b, T, g, mixf(q, 9.6f, u) - in, mixf(y, 7.4f - low * 0.5f, u)); };
  for (int i = 0; i < n; i++) { const float g = i * 2 * PI / n, u = up(g); const V a = pol(b, T, g, 7.0f, 0.2f), e = edge(i); m.cone(a, e, 1.2f, 0.85f, SHEATH, 10, 1.0f, 0.0f); m.cone(e, edge(i + 1), 0.85f, 0.85f, SCARF, 0, 0, 0.0f);
    if (u > 0.25f) { const V o = T * V{sinf(g), -0.5f, cosf(g)} * 0.75f; m.cone(a + o, mix(a, e, 0.86f) + o, 1.0f, 0.8f, RAG, 12, 1.0f, 0.0f); } }
  // the crown, flat on top; head over heels it is pressed in a little, or it would leave the picture
  for (int i = 0; i < 20; i++) { const float g = i * PI / 10, c = cosf(g); m.cone(pol(b, T, g, 5.8f, 0.8f), pol(b, T, g, 5.2f, 8.6f - low + 1.3f * c) , 1.7f, 1.5f, SHEATH, 11, 1.4f, 0.0f); } m.ell(b + T * V{0, 8.7f - low, 0}, mul(T, rotX(rad(-13))), {5.3f, 1.0f, 5.3f}, SHEATH, 0, 0, -0.20f);
  // the cord; where the brim is pinned up it runs behind it, or it would look like a hole between star and feather
  for (int k = 0; k < 2; k++) for (int i = 0; i < n; i++) { const float g = i * 2 * PI / n, h = g + 2 * PI / n, q = 7.35f - k * 0.1f, y = 2.0f + k * 1.3f; if (g > PIN + 1.6f && h < 2 * PI + PIN - 0.95f) m.cone(pol(b, T, g, q, y), pol(b, T, h, q, y), 0.75f, 0.75f, GOLD, 0, 0, k ? 0.10f : -0.06f); }
  // the feather: its two sides in turn, every barb points to the tip
  const float w = sinf(r.q.hairPhase * 2 * PI), w2 = sinf((r.q.hairPhase - 0.15f) * 2 * PI), f = r.q.hairBack;
  V p0 = pol(b, T, PIN + 0.45f, 8.6f, 5.6f), p1 = r.hp(10.0f, 25.0f, 1.0f - f), p2 = r.hp(26.0f + w * 0.5f, 22.0f - f, -9.0f - f), p3 = r.hp(20.0f + w2 * 1.0f, 1.0f + w2 * 0.9f + f, -14.5f - f);
  if (r.icon) { p1 = r.hp(18, 22, 0); p2 = r.hp(7, 36, 0); p3 = r.hp(-11, 22, 0); }
  const V flick = r.icon ? V{0, 0, 0} : r.Rh * V{5.0f, 1.5f, -1.5f}; float shut = 0; auto on = [&](float t) { const float u = clampf((t - 0.6f) / 0.4f, 0, 1); return bez(p0, p1, p2, p3, t) + flick * (u * u * (1 - shut)); };
  const int N = 16; const V c1 = p1, c2 = p2, c3 = p3; auto fold = [&](float k) { shut = k; p1 = mix(c1, r.hp(9.0f, 11.0f, 2.0f), k); p2 = mix(c2, r.hp(15.0f, 8.0f, -6.0f), k); p3 = mix(c3, r.hp(10.0f, 3.0f, -13.5f), k); }; auto barb = [&](float t) { return (r.icon ? 4.8f : 6.0f - 2.4f * shut) * powf(sinf(PI * mixf(0.10f, 0.93f, t)), 0.8f); };
  if (r.q.hatOff > 0) fold(0.6f * r.q.hatOff); /* beside a fallen body it lies close to the brim */ if (!r.icon) for (float k = shut; k < 1 && !inside(r, on, barb); ) fold(k += 0.02f); // where it would leave the picture (a somersault, a hat that rolls away) the wind presses it down on the hat
  for (int i = 0; i < N; i++) { const float t = (i + 0.3f) / N, v = std::min(1.f, (i + 1.3f) / N), thin = 1 - smooth((t - 0.55f) / 0.45f), thick = 1 - smooth((t - 0.25f) / 0.45f); const V X = r.icon ? V{0, 0, 1} : R * norm(V{mixf(0.55f, 0.80f, t), 0, mixf(0.84f, 0.60f, t)}); const V a = on(t), e = on(v), d = norm(e - a), o = norm(cross(X, d)); const int mat = t < 0.34f ? LEAF : t < 0.56f ? TUNIC : STEEL; const float l = barb(t), r0 = 1.1f + 0.6f * thin + 0.3f * thick, r1 = 0.55f + 0.7f * thick;
    for (int k = -1; k <= 1; k += 2) m.cone(a, a + o * (k * l) + d * (l * 0.75f) + X * (k > 0 ? -0.6f : 0.9f), r0, r1, mat, 0, 0, k > 0 ? (mat == STEEL ? 0.02f : -0.10f) : 0.08f); m.cone(a, e, 0.8f + 0.7f * thin, 0.7f + 0.6f * thin, mat, 0, 0, 0.0f); if (i < N - 1) for (int k = -1; k <= 1; k += 2) m.cone(a + X * ((r0 - 0.35f) * k), e + X * ((r0 - 0.35f) * k), 0.72f, 0.66f, CREAM, 0, 0, k > 0 ? 0.06f : 0.0f); }
  // the star
  { const float L = r.icon ? 5.6f : 4.5f - low * 0.25f; const M F = mul(T, mul(rotY(PIN), rotX(rad(-8)))); const V c = pol(b, T, r.icon ? 0.62f : PIN, 11.6f - low * 0.3f, r.icon ? 3.6f : 3.9f - low * 0.6f); for (int i = 0; i < 5; i++) { const float a = i * 2 * PI / 5; m.cone(c, c + F * V{sinf(a) * L, cosf(a) * L, 0}, L * 0.41f, 0.45f, GOLD, 0, 0, 0.06f); } m.ell(c + F.z * 1.0f, F, {1.1f, 1.1f, 0.8f}, STEEL, 0, 0, 0.1f); } }

static Enlist gift([] {
  palette("hat_plumehat", {{SHEATH, {0x0a0e34, 0x121950, 0x1b2770, 0x2a4096, 0x4a6cc4}}, {SCARF, {0x184c9c, 0x1c60b8, 0x2478d0, 0x3490e8, 0x58b4fc}}, {RAG, {0x1a2c78, 0x2846a4, 0x3c68cc, 0x5c90ec, 0x94c4ff}}, {GOLD, {0xa05c18, 0xcc8820, 0xf4bc38, 0xffe47c, 0xfffbdc}}, {LEAF, {0x0c5448, 0x168058, 0x28b068, 0x50d884, 0xa0f8b8}}, {TUNIC, {0x0c5870, 0x148894, 0x28b8b4, 0x5ce0cc, 0xb0fcE4}}, {STEEL, {0x1458b0, 0x2080e0, 0x38a8fc, 0x78d0ff, 0xc8f2ff}}, {CREAM, {0x2878a8, 0x9cdcd8, 0xdcf6e4, 0xfcfff4, 0xffffff}}});
  THINGS.insert(THINGS.end(), {{"hat_plumehat", plumed, false, true}}); });
}
