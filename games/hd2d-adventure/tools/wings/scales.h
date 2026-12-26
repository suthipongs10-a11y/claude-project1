// Wings of dragons, bones, fins and ice.
#pragma once
namespace wings {
/** how far x, y is from a line from a to b that is ra thick here and rb there (below 0 = inside): cracks, veins and bones painted on a plate */
struct Vein { V a, b; float ra, rb; float far(float x, float y) const { const V d = b - a; const float wx = x - a.x, wy = y - a.y, t = clampf((wx * d.x + wy * d.y) / std::max(1e-5f, d.x * d.x + d.y * d.y), 0, 1), u = wx - d.x * t, v = wy - d.y * t; return sqrtf(u * u + v * v) - mixf(ra, rb, t); } };
static float nearest(const vector<Vein>& l, float x, float y) { float d = 1e9f; for (const Vein& v : l) d = std::min(d, v.far(x, y)); return d; }
/** folded, a heavy wing hangs lower down the back, so that its joint does not cover the head */
static Side hang(const Side& w, float down) { const float c = 1 - clampf(w.f.open, 0, 1); return w.joint(1.2f * c, -down * c); }

/** มังกร: a thick scaled arm with a row of spikes, three broad fingers, a whole skin that glows like embers, lava in the cracks along the bones */
static void dragon(Side& r) { const Side w = hang(r, 8); const Flap& f = w.f; const float o = f.open, q = f.ph * 2 * PI; const Arm a = arm(f, 10, 15, 0, 3); const V E = a.elbow, R = a.wrist; const int n = 3; V K[3], T[3]; const float L[3] = {30, 33, 28};
  for (int i = 0; i < n; i++) { const float u = i / (n - 1.f), deg = mixf(a.hand + mixf(-2, 10, o), mixf(-86, -84, o), u) + f.tip * 0.3f * (1 - u), l = L[i] * mixf(0.80f, 1, o); K[i] = R + way(deg + 7 * o) * (l * 0.46f); T[i] = K[i] + way(deg - 6 * o) * (l * 0.55f); }
  // the skin: one plate between two bones, its hem hangs in a flat curve. Bright where the fire is, at the bones, dark towards the hem and in the veins
  const V body{1.2f, -13.5f, 0}; auto hem = [&](vector<V>& p, V s, V e, V in, float sag) { for (int k = 1; k < 6; k++) { const float u = k / 6.f; p.push_back(mix(mix(s, e, u), in, sag * sinf(u * PI))); } };
  auto skin = [&](vector<V> pts, vector<Vein> bones, vector<Vein> lava, vector<Vein> veins, float bias, float z) { w.plate(pts, 0.5f, TUNIC, false, 0, [=](float x, float y, float edge) -> Ink { const float d = nearest(bones, x, y), c = nearest(lava, x, y); if (c < 0) return {GOLD, c < -0.45f ? 0.14f : -0.06f}; const float v = nearest(veins, x, y); float l = 0.30f - 0.055f * std::min(d, 9.f); if (edge < 1.6f) l -= 0.20f; if (v < 0) l -= 0.30f; return {TUNIC, l}; }, bias, z); };
  auto crack = [&](vector<Vein>& l, V s, V e, float side, float u, float h) { const V d = norm(e - s), t{-d.y * side, d.x * side, 0}; const float g = 0.88f + 0.22f * sinf(q + u * 9 + side); h *= mixf(0.6f, 1, o); const V p = mix(s, e, u), m1 = p + t * (h * 0.55f) + d * (h * 0.10f), m2 = m1 + t * (h * 0.25f) + d * (h * 0.55f); l.push_back({p, m1, 1.15f * g, 0.8f * g}); l.push_back({m1, m2, 0.8f * g, 0.35f}); };
  auto glow = [&](vector<Vein>& l, V s, V k, V e) { const float g = 1 + 0.10f * sinf(q + s.x); l.push_back({s, k, 2.6f * g, 2.0f * g}); l.push_back({k, e, 2.0f * g, 0.6f}); };
  for (int i = 0; i + 1 < n; i++) { vector<V> p{R, K[i], T[i]}; hem(p, T[i], T[i + 1], R, 0.17f); p.push_back(T[i + 1]); p.push_back(K[i + 1]); vector<Vein> l, v; glow(l, R, K[i], T[i]); crack(l, R, K[i], -1, 0.72f, 6.0f); crack(l, K[i], T[i], -1, 0.30f, 4.6f); crack(l, K[i + 1], T[i + 1], 1, 0.06f, 5.4f);
    const V c = mix(mix(K[i], K[i + 1], 0.5f), R, 0.05f), h = mix(T[i], T[i + 1], 0.5f); v.push_back({mix(R, c, 0.45f), c, 0.3f, 0.7f}); v.push_back({c, mix(h, R, 0.17f), 0.7f, 0.6f}); v.push_back({c, mix(mix(T[i], T[i + 1], 0.22f), R, 0.12f), 0.7f, 0.6f}); v.push_back({c, mix(mix(T[i], T[i + 1], 0.78f), R, 0.12f), 0.7f, 0.6f});
    skin(p, {{R, K[i], 0, 0}, {K[i], T[i], 0, 0}, {R, K[i + 1], 0, 0}, {K[i + 1], T[i + 1], 0, 0}}, l, v, i & 1 ? -0.04f : 0.03f, -0.3f * i); }
  { vector<V> p{R, K[2], T[2]}; hem(p, T[2], body, E, 0.20f); p.push_back(body); p.push_back({0, 0, 0}); p.push_back(E); vector<Vein> l, v; glow(l, R, K[2], T[2]); l.push_back({R, E, 2.9f, 3.1f}); l.push_back({E, {0, 0, 0}, 3.1f, 2.6f}); crack(l, K[2], T[2], -1, 0.38f, 4.4f); crack(l, R, E, 1, 0.55f, 7.5f); crack(l, E, V{0, 0, 0}, 1, 0.25f, 6.0f); v.push_back({mix(E, R, 0.3f), mix(T[2], body, 0.30f), 0.5f, 0.6f}); v.push_back({E, mix(T[2], body, 0.68f), 0.6f, 0.6f});
    skin(p, {{R, K[2], 0, 0}, {K[2], T[2], 0, 0}, {R, E, 0, 0}, {E, {0, 0, 0}, 0, 0}}, l, v, -0.04f, -0.7f); }
  // the bones of the hand, a claw at the end of each
  for (int i = 0; i < n; i++) { w.line({R + V{0, 0, 0.2f}, K[i] + V{0, 0, 0.2f}, T[i]}, 1.8f, 0.8f, HORN, 0.04f); w.ball(K[i] + V{0, 0, 0.2f}, 1.9f, HORN, 0.12f); w.rod(T[i], T[i] + norm(T[i] - K[i]) * 3.0f, 1.0f, 0.35f, CREAM, 0.05f); }
  // the arm, its scales on both faces, spikes on the front edge
  w.line({{-0.6f, -0.6f, 0.2f}, E + V{0, 0, 0.4f}, R + V{0, 0, 0.4f}}, 2.6f, 2.4f, HORN, -0.04f, 1, 0.8f); w.ball(R + V{0, 0, 0.4f}, 3.1f, HORN, 0.10f);
  auto along = [&](float u, V& d) { d = u < 0.38f ? norm(E) : norm(R - E); return u < 0.38f ? mix(V{0, 0, 0}, E, u / 0.38f) : mix(E, R, (u - 0.38f) / 0.62f); };
  for (int i = 0; i < 7; i++) { V d; const V p = along((i + 0.5f) / 7, d); const float g = atan2f(d.y, d.x) * 180 / PI; for (int s = -1; s < 2; s += 2) w.egg(p + V{0, 0, 0.4f + s * (1.7f + 0.1f * i)}, g + 12, 2.7f, 2.5f, 1.2f, HORN, i & 1 ? 0.22f : 0.06f); }
  for (int i = 0; i < 3; i++) { V d; const V p = along(0.40f + i * 0.20f, d), t{-d.y, d.x, 0}; const float h = (i == 0 ? 4.4f : i == 1 ? 6.2f : 7.4f) * mixf(0.6f, 1, o); w.line({p + t * 1.4f, p + t * (1.4f + h * 0.55f) - d * (h * 0.10f), p + t * (1.4f + h) + d * (h * 0.16f)}, 1.9f, 0.35f, CREAM, 0.06f); }
  // the big claw of the thumb
  const float g = mixf(0.55f, 1, o); const V d1 = way(a.low + 6) * g, d2 = way(a.hand + 24) * g; w.line({R + V{0, 0, 0.6f}, R + d1 * 4.6f + V{0, 0, 1.0f}, R + d1 * 7.0f + d2 * 2.8f + V{0, 0, 1.2f}, R + d1 * 7.2f + d2 * 6.8f + V{0, 0, 1.0f}}, 2.2f, 0.35f, CREAM, 0.08f); }

/** กระดูกวิญญาณ: the skeleton of a wing, a skull at the wrist, cold soul fire that licks along the bones */
static void bone(Side& r) { const Side w = hang(r, 10); const Flap& f = w.f; const float o = f.open, q = f.ph * 2 * PI; const Arm a = arm(f, 9, 14, 0, 4); const V E = a.elbow, R = a.wrist;
  /* the fire of one bone: n tongues that wander along the line from its root to its end, small at both ends, so that the loop has no seam */
  auto fire = [&](vector<V> l, int n, float high, float lean, float at, float z) { float sum = 0; for (size_t i = 1; i < l.size(); i++) sum += len(l[i] - l[i - 1]); auto on = [&](float s, V& t) { s = clampf(s, 0, 1) * sum; for (size_t i = 1;; i++) { const float d = len(l[i] - l[i - 1]); if (s <= d || i + 1 == l.size()) { const V e = norm(l[i] - l[i - 1]); t = {-e.y, e.x, 0}; return mix(l[i - 1], l[i], clampf(s / d, 0, 1)); } s -= d; } };
    vector<V> p; V t; auto add = [&](float s, float h, float push) { const V b = on(s, t); const float env = powf(std::max(0.f, sinf(clampf(s, 0, 1) * PI)), 0.6f); p.push_back(b + t * (0.4f + h * env) + V{t.y, -t.x, 0} * (push * env)); };
    float go = f.ph + at; go -= floorf(go); const V s0 = on(0, t); p.push_back(s0 - t * 0.6f); static const float S[8][3] = {{0, 0, 0}, {0.24f, 0.24f, 0}, {0.42f, 0.55f, 0.08f}, {0.52f, 0.82f, 0.40f}, {0.56f, 1, 1}, {0.68f, 0.66f, 0.42f}, {0.76f, 0.34f, 0.12f}, {0.88f, 0.10f, 0}};
    for (int i = -1; i <= n; i++) for (auto& k : S) { const float u = (i + go + k[0]) / n; if (u > 0 && u < 1) add(u, 0.5f + high * (1 + 0.20f * sinf(q + (i + go) * 2.4f)) * k[1], lean * k[2]); }
    p.push_back(on(1, t)); for (size_t i = l.size() - 1; i > 0; i--) p.push_back(l[i]);
    vector<Vein> b; for (size_t i = 1; i < l.size(); i++) b.push_back({l[i - 1], l[i], 0, 0}); w.plate(p, 0.5f, LEAF, false, 0, [=](float x, float y, float edge) -> Ink { const float d = nearest(b, x, y) / high; return {LEAF, (d < 0.13f ? -0.14f : d < 0.34f ? 0.16f : d < 0.66f ? -0.13f : -0.40f) - (edge < 0.6f ? 0.10f : 0)}; }, 0, z); };
  auto limb = [&](V s, V e, float r, float k, float bias) { w.rod(s, e, r, r * 0.84f, HORN, bias); w.ball(e, k, HORN, bias + 0.10f); };
  // the fingers: three bones each, longer than those of any bird
  const float L[4] = {31, 32, 27, 21}; for (int i = 0; i < 4; i++) { const float u = i / 3.f, deg = mixf(a.hand + mixf(-4, 16, o), mixf(-90, -70, o), u) + f.tip * 0.3f * (1 - u), l = L[i] * mixf(0.80f, 1, o); const V z{0, 0, -0.3f * i}, k1 = R + way(deg + 9 * o) * (l * 0.42f) + z, k2 = k1 + way(deg - 3 * o) * (l * 0.31f), k3 = k2 + way(deg - 16 * o) * (l * 0.29f);
    limb(R + z, k1, 1.45f, 2.0f, 0.18f); limb(k1, k2, 1.25f, 1.7f, 0.18f); w.rod(k2, k3, 1.2f, 0.4f, HORN, 0.20f); if (i < 3) fire({R, k1, k2, mix(k2, k3, 0.7f)}, 3, (10.0f - i * 1.8f) * mixf(0.4f, 1, o), 5.0f, i * 0.37f, -0.3f * i); }
  // ribs instead of quills under the arm
  for (int i = 0; i < 4; i++) { const float u = (i + 0.7f) / 4; const V p = u < 0.62f ? mix(R, E, u / 0.62f) : mix(E, V{1.0f, 0.4f, 0}, (u - 0.62f) / 0.38f); const float deg = mixf(-66, -84, u) + f.tip * 0.2f * (1 - u), l = mixf(18, 11, u); const V z{0, 0, -0.8f}, m = p + z + way(deg + 16) * (l * 0.45f); w.line({p + z, m, m + way(deg - 24) * (l * 0.55f)}, 1.25f, 0.5f, HORN, 0.30f); }
  // the arm: one bone, then two side by side
  limb({-0.4f, -0.4f, 0.3f}, E + V{0, 0, 0.3f}, 1.8f, 2.5f, 0.12f); const V d = norm(R - E), t{-d.y, d.x, 0}; w.rod(E + t * 1.5f, R + t * 1.2f, 1.15f, 1.0f, HORN, 0.14f); w.rod(E - t * 1.5f, R - t * 1.3f, 1.0f, 0.9f, HORN, 0.06f); w.ball({0, 0, 0.2f}, 2.2f, HORN, 0.10f);
  fire({E * 0.5f + V{0, 1.0f, 0}, E + V{-0.4f, 1.6f, 0}, R + t * 1.6f}, 3, 7.0f * mixf(0.3f, 1, o), 3.0f, 0.2f, 0);
  // the skull looks both ways
  const float g = mixf(0.74f, 1, o); const V S = R + d * (3.4f * o) + V{0.4f, 0.8f, 0.2f}; w.m.ell(w.at(S), w.B, V{4.7f, 4.3f, 4.2f} * g, HORN, 0, 0, 0.26f); w.box(S + V{0, -4.4f, 0} * g, 0, 2.1f * g, 1.1f * g, 2.6f * g, 0.5f, HORN, 0.16f);
  for (int s = -1; s < 2; s += 2) { for (int i = -1; i < 2; i += 2) w.m.ell(w.at(S + V{i * 2.0f, -0.9f, s * 3.3f} * g), w.B, V{1.75f, 1.75f, 1.6f} * g, DARK); w.box(S + V{0, -4.6f, s * 3.2f} * g, 90, 1.0f, 0.25f, 0.4f, 0.1f, DARK); }
  // sparks that rise from the fire and go out
  for (int i = 0; i < 4; i++) { float u = f.ph + i * 0.25f; u -= floorf(u); const V p = mix(E, R + way(a.hand + 10) * 16, i / 3.f); w.ball(p + V{1.2f * sinf(u * 2 * PI + i), 6 + u * 9, 0}, std::max(0.1f, 1.05f * sinf(u * PI)) /* never nothing: a ball of 0 has no surface */, LEAF, 0.05f); } }

/** a fan of rays that ripple like in water: every ray is given by its angle at every distance from the root */
struct Fan { V O; int n; float deg[12], L[12], q, wave_, curl; float at(int i, float r) const { const float s = r / 40; return deg[i] + curl * s * s + wave_ * s * sinf(q - s * 3.4f - i * 0.75f); } V on(int i, float r, float z = 0) const { return O + way(at(i, r)) * r + V{0, 0, z}; }
  /** the outline: out along the first ray, over the points of all, back along the last */
  vector<V> cut(float notch) const { vector<V> p{O}; for (int k = 1; k < 5; k++) p.push_back(on(0, L[0] * k / 5));
    for (int i = 0; i < n; i++) { p.push_back(on(i, L[i])); if (i + 1 < n) for (int k = 1; k < 6; k++) { const float u = k / 6.f, r = mixf(L[i], L[i + 1], u) * (1 - notch * powf(sinf(u * PI), 0.7f)); p.push_back(O + way(mixf(at(i, r), at(i + 1, r), u)) * r); } } for (int k = 4; k > 0; k--) p.push_back(on(n - 1, L[n - 1] * k / 5)); return p; }
  /** where a point lies: between which rays (whole part) and how far from the one to the next, r = distance from the root, wide = pixels between the two rays */
  float ray(float x, float y, float& r, float& wide) const { x -= O.x; y -= O.y; r = sqrtf(x * x + y * y); const float a = atan2f(y, x) * 180 / PI;
    for (int i = 0; i + 1 < n; i++) { const float b = at(i, r), c = at(i + 1, r); if (a <= b && a >= c) { wide = rad(b - c) * r; return i + (b - a) / std::max(0.01f, b - c); } } wide = 1; return a > at(0, r) ? 0 : n - 1; } };
/** เงือกสมุทร: the fins of a mermaid, a large one and a small one below, on a spine of coral; bubbles ride along */
static void ocean(Side& w) { const Flap& f = w.f; const float o = f.open, q = f.ph * 2 * PI;
  auto fin = [&](const Fan& F, float notch, float z, float dark) { w.plate(F.cut(notch), 0.5f, TUNIC, false, 0.002f, [=](float x, float y, float edge) -> Ink { float r, wide; const float u = F.ray(x, y, r, wide); const int i = std::min(F.n - 2, (int)u); const float k = u - i, s = r / (mixf(F.L[i], F.L[i + 1], k) * (1 - notch * powf(std::max(0.f, sinf(k * PI)), 0.7f)));
    if (edge < 1.4f && s > 0.7f) return {CREAM, 0.14f};
    const float l = (k < 0.45f ? 0.16f : -0.10f) + dark; if (s > 0.80f) return {TUNIC, l + 0.24f}; if (s > 0.52f) return {TUNIC, l + 0.04f}; if (s > 0.30f) return {TUNIC, l - 0.16f}; return {PANTS, l}; }, 0, z);
    for (int i = 1; i < F.n; i++) { w.line({F.on(i, 5, z), F.on(i, F.L[i] * 0.35f, z), F.on(i, F.L[i] * 0.7f, z)}, 0.95f, 0.8f, TUNIC, 0.34f + dark); w.rod(F.on(i, F.L[i] * 0.7f, z), F.on(i, F.L[i] + 0.2f, z), 0.85f, 0.7f, CREAM, 0.05f); } };
  Fan A; A.O = {1, 0, 0}; A.n = 6; A.q = q; A.wave_ = 7; A.curl = -20 * o; const float la[6] = {45, 44, 38, 31, 25, 19}; for (int i = 0; i < 6; i++) { const float u = i / 5.f; A.deg[i] = mixf(mixf(-52, 46, o), mixf(-86, -34, o), u) + f.tip * (1 - u) * 0.6f; A.L[i] = la[i] * mixf(0.62f, 1, o); }
  Fan B; B.O = {1, -1.5f, 0}; B.n = 4; B.q = q + 1.6f; B.wave_ = 9; B.curl = -26 * o; const float lb[4] = {25, 29, 25, 17}; for (int i = 0; i < 4; i++) { const float u = i / 3.f; B.deg[i] = mixf(mixf(-70, -30, o), mixf(-92, -78, o), u) + f.tip * 0.3f; B.L[i] = lb[i] * mixf(0.75f, 1, o); }
  fin(B, 0.15f, -2.0f, -0.04f); fin(A, 0.18f, 0, 0.05f);
  // the spine of the great fin: coral, with small branches
  for (int k = 0; k < 6; k++) { const float r = A.L[0] * k / 6.f, r2 = A.L[0] * (k + 1) / 6.f; w.rod(A.on(0, r, 0.3f), A.on(0, r2, 0.3f), mixf(2.2f, 0.7f, k / 6.f), mixf(2.2f, 0.7f, (k + 1) / 6.f), SCARF, 0.14f, 1, 0.5f); }
  for (int k = 0; k < 3; k++) { const float r = A.L[0] * (0.34f + k * 0.20f), l = 8.4f - k * 1.6f, g = A.at(0, r) + 34; const V p = A.on(0, r, 0.3f), z{0, 0, k & 1 ? -0.8f : 0.8f}, m = p + way(g) * (l * 0.5f) + z; w.rod(p, m, 1.35f, 1.05f, SCARF, 0.10f); w.rod(m, m + way(g + 38) * (l * 0.62f) + z, 1.0f, 0.85f, SCARF, 0.20f); w.rod(m, m + way(g - 26) * (l * 0.55f), 1.0f, 0.8f, SCARF, 0.16f); }
  // pearls on the points of the rays, and bubbles
  for (int i = 0; i < 4; i++) { if (i < 3) w.ball(A.on(1 + i * 2, A.L[1 + i * 2] + 1.4f), 1.7f, GOLD, 0.05f); else w.ball(B.on(1, B.L[1] + 1.4f, -2), 1.6f, GOLD, 0.05f); }
  for (int i = 0; i < 4; i++) { float u = f.ph + i * 0.25f + 0.1f; u -= floorf(u); const float r = A.L[0] * (0.44f + i * 0.19f); const V p = A.on(0, r) + way(A.at(0, r) + 90) * (3.5f + u * 8.5f); w.ball(p + V{1.4f * sinf(u * 2 * PI + i * 2), 0, i & 1 ? -1.6f : 1.6f}, std::max(0.1f, (i & 1 ? 1.75f : 1.35f) * powf(sinf(u * PI), 0.7f)), GOLD, 0.02f); } }

/** น้ำแข็ง: long shards of ice, each with a light and a dark face, the largest with a core of light */
static void frost(Side& r) { const Side w = hang(r, 8); const Flap& f = w.f; const float o = f.open, q = f.ph * 2 * PI; const Arm a = arm(f, 8, 12, 4, 2); const V E = a.elbow, R = a.wrist, H = a.end;
  /* one crystal: from p in the direction deg, len long, wide wide; core = how much light is in it */
  auto shard = [&](V p, float deg, float len_, float wide, float twist, float bias, float core) { const Side c = w.joint(p.x, p.y, deg, 0, twist, p.z); const float h = wide * 0.5f;
    c.plate({{0, -h * 0.45f, 0}, {len_ * 0.20f, -h, 0}, {len_ * 0.66f, -h * 0.90f, 0}, {len_, h * 0.35f, 0}, {len_ * 0.86f, h * 0.95f, 0}, {len_ * 0.12f, h * 0.75f, 0}}, 0.6f, TUNIC, false, 0, [=](float x, float y, float edge) -> Ink { const float u = x / len_, d = y - mixf(-0.15f, 0.30f, u) * h; if (core > 0 && fabsf(d) < core * (1 - u) * (1 + 0.15f * sinf(q - u * 5)) && u > 0.10f && u < 0.78f) return {LEAF, 0.08f};
    if (edge < 0.8f && d > 0) return {CREAM, core > 0 ? 0.14f : -0.16f};
    if (u - 0.12f * d / h > 0.72f) return d > 0 ? Ink{core > 0 ? CREAM : TUNIC, core > 0 ? 0.0f : 0.30f} : Ink{TUNIC, 0.02f};
    if (d > 0) return {TUNIC, u < 0.22f ? 0.0f : 0.20f};
    return {PANTS, u < 0.26f ? -0.20f : u > 0.5f ? 0.08f : -0.06f}; }, bias); };
  const float L[5] = {26, 33, 26, 30, 21}, W_[5] = {6.5f, 8.8f, 6.2f, 8.2f, 6.0f};
  for (int i = 0; i < 5; i++) { const float u = i / 4.f; const V p = mix(H, R, u); const float deg = mixf(a.hand + mixf(-4, 24, o), mixf(-88, -74, o), u) + f.tip * 0.4f * (1 - u); shard({p.x, p.y, i & 1 ? 1.0f : -1.0f}, deg, L[i] * mixf(0.80f, 1, o), W_[i] * mixf(0.8f, 1, o), i & 1 ? 14 : -16, i & 1 ? 0.04f : -0.05f, i == 1 ? 2.2f : i == 3 ? 1.7f : 0); }
  for (int i = 0; i < 3; i++) { const float u = (i + 0.7f) / 3; const V p = u < 0.64f ? mix(R, E, u / 0.64f) : mix(E, V{1, 0, 0}, (u - 0.64f) / 0.36f); shard({p.x, p.y, i & 1 ? -2.2f : -0.8f}, mixf(-78, -98, u), i == 0 ? 23 : i == 1 ? 14 : 15, 6.6f, i & 1 ? -20 : 16, i & 1 ? -0.08f : 0.0f, i == 0 ? 1.3f : 0); }
  // the front edge: a ridge of ice, crystals that grow up from it, the largest at the wrist
  const V c[4] = {{0, 0, 0}, E, R, H}; for (int i = 0; i < 3; i++) { const V d = c[i + 1] - c[i]; w.box(mix(c[i], c[i + 1], 0.5f) + V{0, 0, 0.2f}, atan2f(d.y, d.x) * 180 / PI, len(d) * 0.5f + 0.4f, 1.3f, 1.7f, 0.2f, TUNIC, 0.10f); }
  const V up = way(a.low); shard(R + V{0, -1.0f, 1.6f}, a.low + 34, 12, 4.6f, 20, 0.05f, 0); shard(R + V{0, -1.0f, -1.6f}, a.low + 4, 9, 4.0f, -20, 0, 0); shard(mix(E, R, 0.45f) - up * 0.5f + V{0, 0, 1.2f}, a.low + 50, 8, 3.8f, 20, 0, 0); shard(E + V{0, -0.6f, -1.2f}, a.low + 62, 6.5f, 3.4f, -20, 0, 0);
  // splinters that float at the ends
  for (int i = 0; i < 4; i++) { const float u = i / 3.f, deg = mixf(a.hand + mixf(-4, 14, o), mixf(-88, -66, o), u), r = (i == 0 ? 29 : i == 1 ? 30.5f : 27.5f) * mixf(0.8f, 1, o) + 1.4f * sinf(q + i * 1.9f), g = deg + 14 * sinf(q + i * 2.3f); const V p = mix(H, R, u) + way(deg) * r, e = way(g); const float l = i & 1 ? 2.2f : 3.0f; w.rod(p, p + e * l, 1.1f, 0.2f, LEAF, 0.05f); w.rod(p, p - e * l, 1.1f, 0.2f, LEAF, -0.12f); } }

static Enrol scales([] {
  palette("wing_dragon", {{HORN, {0x1c1016, 0x3b2220, 0x67402a, 0x9a6a3a, 0xd6a45c}}, {TUNIC, {0x5a1420, 0x9c2c18, 0xd85a18, 0xf78f2a, 0xffc65a}}, {GOLD, {0xf06a10, 0xff9a20, 0xffc83c, 0xffee88, 0xfffde0}}, {CREAM, {0x5a4038, 0x9a7a58, 0xd6b88a, 0xf4e2ba, 0xfffbe8}}}); PAIRS.push_back({"dragon", dragon}); SHINE["dragon"] = {GOLD};
  palette("wing_bone", {{HORN, {0x5a4a50, 0x968478, 0xccbc9c, 0xf2e6c4, 0xfffdec}}, {DARK, {0x0a1024, 0x0c1a30, 0x10283c, 0x183c4c, 0x245860}}, {LEAF, {0x0a5880, 0x0e9c9c, 0x26dcac, 0x90ffd4, 0xf0fff8}}}); PAIRS.push_back({"bone", bone}); SHINE["bone"] = {LEAF};
  palette("wing_ocean", {{TUNIC, {0x123a7c, 0x1a68a8, 0x26a0c4, 0x5cd4d8, 0xb4f8ec}}, {PANTS, {0x141c58, 0x1c3080, 0x2450a8, 0x3478c8, 0x60a8e0}}, {CREAM, {0x8280cc, 0xb4b0e8, 0xe2d6f6, 0xfff0f2, 0xffffff}}, {SCARF, {0x8a2a58, 0xc84868, 0xf47a7c, 0xffa894, 0xffd8bc}}, {GOLD, {0x4cc4e0, 0x8ce8f0, 0xc8fcf8, 0xf4fffc, 0xffffff}}}); PAIRS.push_back({"ocean", ocean}); SHINE["ocean"] = {GOLD};
  palette("wing_frost", {{TUNIC, {0x1c3c8c, 0x2c6cc4, 0x4ca4e4, 0x90d8f8, 0xd4f6ff}}, {PANTS, {0x1e1c64, 0x203e98, 0x2c68c8, 0x4c98e8, 0x94ccf8}}, {CREAM, {0x6c94d4, 0xa0c8f0, 0xd0ecfc, 0xf2fcff, 0xffffff}}, {LEAF, {0x30b0f0, 0x68dcff, 0xb0f8ff, 0xe8ffff, 0xffffff}}}); PAIRS.push_back({"frost", frost}); SHINE["frost"] = {LEAF}; });
}
