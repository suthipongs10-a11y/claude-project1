// Wings of legend: one pair for every class, level 100. The body is always PLATE and what shines is always TUNIC: the game exchanges
// these two ramps for the colour of the wearer's way, by exact value. CREAM (white gold) and STEEL (dark iron) are neutral and stay.
#pragma once
namespace wings {
namespace legend {
static const int BODY = PLATE, GLOW = TUNIC, TRIM = CREAM, IRON = STEEL;
/** the frame of the back itself, it does not beat with the wings. For w.s > 0 only */
static Side middle(const Side& w) { const M L = rotX(rad(w.f.lean)); return {w.m, w.f, w.s, {0, 0, 0}, M{L * V{w.s, 0, 0}, L * V{0, 1, 0}, L * V{0, 0, 1}}, w.flats}; }
/** the small picture for the bag: no lean and no ground */
static bool legendBag(const Flap& f) { return f.lean == 0 && f.ground < -90; }
/** 0..1: how high the wing is raised. Long points draw in a little then, or they would leave the picture */
static float legendHigh(const Flap& f) { return clampf((f.lift - 6) / 24 + f.tip / 30, 0, 1); }
/** a line that is walked: from p on, its direction runs from d0 to d1 (dir gives it for 0..1), len long, in K steps */
static vector<V> walk(V p, float len, int K, const std::function<float(float)>& dir) { vector<V> o{p}; for (int k = 0; k < K; k++) o.push_back(p = p + way(dir((k + 0.5f) / K)) * (len / K)); return o; }
/** a place on such a line */
static V on(const vector<V>& l, float u) { const float x = clampf(u, 0, 1) * (l.size() - 1); const int i = std::min((int)l.size() - 2, (int)x); return mix(l[i], l[i + 1], x - i); }
/** a flat band along a line: up(u) and low(u) = how wide it is to its left and its right. paint gets u along it, t from -1 (right edge) to 1 (left edge) and the distance to the edge */
static void band(const Side& w, const vector<V>& mid, const std::function<float(float)>& up, const std::function<float(float)>& low, float thick, int mat, const std::function<Ink(float, float, float)>& paint, float z = 0, float bias = 0, float bend = 0) {
  const int K = mid.size() - 1; vector<V> a, b; for (int k = 0; k <= K; k++) { const V d = norm(mid[std::min(K, k + 1)] - mid[std::max(0, k - 1)]), n{-d.y, d.x, 0}; const float u = (float)k / K; a.push_back(mid[k] + n * up(u)); b.push_back(mid[k] - n * low(u)); } vector<V> pts = a; for (int k = K; k >= 0; k--) pts.push_back(b[k]);
  w.plate(pts, thick, mat, false, bend, !paint ? std::function<Ink(float, float, float)>() : [=](float x, float y, float edge) { float best = 1e9f, u = 0, t = 0; for (int k = 0; k < K; k++) { const V d = mid[k + 1] - mid[k]; const float q = clampf(((x - mid[k].x) * d.x + (y - mid[k].y) * d.y) / std::max(1e-4f, dot(d, d)), 0, 1); const V p = mid[k] + d * q; const float r = (x - p.x) * (x - p.x) + (y - p.y) * (y - p.y); if (r < best) { best = r; u = (k + q) / K; const float s = (d.x * (y - p.y) - d.y * (x - p.x)) / std::max(1e-3f, len(d)); t = s > 0 ? s / std::max(0.1f, up(u)) : s / std::max(0.1f, low(u)); } } return paint(u, clampf(t, -1, 1), edge); }, bias, z); }
/** a place along the bones, from the end of the hand (0) to the shoulder (1) */
static V bone(const Arm& a, float u) { return u < 0.28f ? mix(a.end, a.wrist, u / 0.28f) : u < 0.68f ? mix(a.wrist, a.elbow, (u - 0.28f) / 0.40f) : mix(a.elbow, V{1, -1, 0}, (u - 0.68f) / 0.32f); }

// ---- อัศวิน
/** a heavenly general: long swords for feathers, two rows of them, under an arm of sliding plates, and a shield with a gem at the shoulder */
static void knight(Side& w) { const Flap& f = w.f; const float o = f.open, hi = legendHigh(f); const Arm a = arm(f, 9, 12, 9, 4);
  auto sword = [&](V p, float deg, float L, float wide, float z, float thick, bool lit, float bias) { const Side b = w.joint(p.x, p.y, deg, 0, 10, z); const float h = wide * 0.5f, tip = wide * 0.95f;
    b.plate({{0, -h}, {L - tip, -h}, {L, h * 0.1f}, {L - tip * 0.8f, h}, {0, h}}, thick, BODY, false, 0, [=](float x, float y, float edge) -> Ink { if (lit && fabsf(y + 0.1f) < 0.75f && x > 4 && x < L * 0.78f) return {GLOW, x > L * 0.62f ? -0.14f : 0.06f}; if (y < 0) return {BODY, -0.40f}; return {BODY, edge < 0.8f || x > L - 3 ? 0.50f : -0.08f + 0.14f * x / L}; }, bias); };
  // the great swords: the hilts lie under the plates of the arm, the golden guards show
  const int n = 6; static const float L[n] = {33, 32, 29, 25, 21, 17};
  for (int i = 0; i < n; i++) { const float u = i / (n - 1.f); const V p = bone(a, u * 0.88f); const float deg = mixf(a.hand + mixf(-8, 10, o), mixf(-88, -100, o), powf(u, 0.92f)) + f.tip * 0.35f * (1 - u), z = 0.4f - 0.8f * i, l = L[i] * mixf(0.76f, 1, o) * (1 - 0.32f * (1 - u) * hi); sword(p, deg, l, 6.0f, z, 0.40f, true, 0);
    const V d = way(deg), m{-d.y, d.x, 0}, g = p + d * mixf(9.5f, 6.5f, u) + V{0, 0, z}; w.rod(g - m * 3.3f - d * 0.6f, g, 0.95f, 1.35f, TRIM, -0.14f); w.rod(g, g + m * 3.3f - d * 0.6f, 1.35f, 0.95f, TRIM, 0.02f); }
  // plates over the hilts
  const int k = 5; for (int i = 0; i < k; i++) { const float u = (i + 0.4f) / k; const V p = bone(a, u * 0.86f); const float deg = mixf(a.hand + mixf(-12, 2, o), mixf(-90, -98, o), powf(u, 0.92f)) + f.tip * 0.3f * (1 - u), l = mixf(8.0f, 6.0f, u); const Side b = w.joint(p.x, p.y, deg, 0, 6, 0.2f - 0.7f * i); b.plate({{0, -3.2f}, {l - 2.4f, -3.2f}, {l, 0}, {l - 2.4f, 3.2f}, {0, 3.2f}}, 1.4f, BODY, false, 0, [=](float x, float y, float e) -> Ink { return {BODY, x > l - 2.4f && e < 0.9f ? 0.20f : y > 0 ? -0.22f : -0.50f}; }); }
  // the arm: plates that slide over each other, the inner one over the outer one
  auto lame = [&](V p, V q, float r0, float r1, float bias) { const V d = norm(q - p), m{-d.y, d.x, 0}; w.rod(p, q, r0, r1, BODY, bias); w.rod(q - m * (r1 * 0.6f), q + m * (r1 * 0.6f), r1 * 0.40f, r1 * 0.40f, TRIM, -0.10f); };
  const V E = a.elbow, R = a.wrist, H = a.end; lame(mix(R, H, 0.45f), H, 2.5f, 2.1f, 0.04f); lame(R, mix(R, H, 0.45f), 3.0f, 2.6f, 0.06f); lame(mix(E, R, 0.5f), R, 3.3f, 3.0f, 0.08f); lame(E, mix(E, R, 0.5f), 3.4f, 3.3f, 0.08f); w.rod({0, 0, 0}, E, 2.6f, 3.0f, IRON, 0);
  // three points of a crown on the wrist
  for (int i = 0; i < 3; i++) { const V p = R + way(a.hand) * (i * 3.0f - 3.0f) + way(a.hand + 90) * 2; const float g = mixf(60, a.hand + 104 - i * 18, o), l = i == 1 ? 8.5f : 6.0f; w.rod(p, p + way(g) * l, 1.7f, 0.6f, BODY, 0.24f); w.rod(p, p + way(g) * 2.6f, 2.0f, 1.6f, TRIM, -0.08f); }
  // the shield
  { const V c = mix(V{5, 2, 0}, V{13.0f, 6.0f, 0}, o); const Side b = w.joint(c.x, c.y, mixf(0, -20, o), 0, 0, -0.4f); b.plate({{-6.8f, 8.4f}, {-3.0f, 7.2f}, {0, 9.2f}, {3.0f, 7.2f}, {6.8f, 8.4f}, {6.4f, 0}, {3.9f, -6.4f}, {0, -11.6f}, {-3.9f, -6.4f}, {-6.4f, 0}}, 1.7f, BODY, false, 0.004f, [](float x, float y, float e) -> Ink { if (e < 0.85f) return {TRIM, y > 0 ? 0.02f : -0.16f}; const float v = y - 0.9f * fabsf(x) + 1.6f; if (e < 1.8f) return {BODY, -0.60f}; if (v > 0 && v < 1.5f) return {TRIM, -0.05f}; return {BODY, v > 0 ? (x < 0 ? 0.40f : 0.16f) : (x < 0 ? 0.04f : -0.22f)}; }, 0, -0.5f);
    for (int s = -1; s <= 1; s += 2) { b.box({0, 0.2f, s * 2.0f - 0.5f}, 45, 1.4f, 1.4f, 0.6f, 0.4f, GLOW, 0.14f + 0.08f * wave(f.ph)); } } }

// ---- นักเวท
/** a crystal: a kite of four flat facets with straight edges and a light in the middle. p = its blunt end, deg = where its long point looks */
static void shard(const Side& w, V p, float deg, float L, float wide, float twist, float core, float glow, float bias = 0) { const Side b = w.joint(p.x, p.y, deg, 0, twist, p.z); const float h = wide * 0.5f, at = std::min(L * 0.36f, h * 1.15f); b.plate({{0, 0}, {at, h}, {L, 0}, {at, -h}}, 0.35f, BODY, false, 0, [=](float x, float y, float e) -> Ink {
    if (core > 0 && fabsf(x - at) / (core * 1.5f) + fabsf(y) / core < 1) return {GLOW, glow}; if (e < 0.5f && y > 0) return {BODY, 0.62f}; const bool in = x < at + 0.4f; return {BODY, y > 0 ? (in ? 0.10f : 0.38f) : (in ? -0.46f : -0.16f)}; }, bias); }
/** nothing is joined: splinters of rune crystal keep to a thin arc of light, and rings with signs in them turn on it */
static void mage(Side& w) { const Flap& f = w.f; const float o = f.open, ph = f.ph, hi = legendHigh(f); const bool small = legendBag(f);
  const float up = std::max(0.f, f.lift - 9) * 0.75f, d0 = mixf(66, 74, o) - up, d1 = mixf(-112, -22, o) + f.tip * 1.1f - up * 0.6f; auto dir = [=](float u) { return mixf(d0, d1, u) + f.tip * u * 0.3f; }; const vector<V> arc = walk({4, 1, 0}, mixf(36, 54 - 5 * hi - 4 * clampf(-f.lift / 20, 0, 1), o), 16, dir); /* held high it opens outwards, or both would meet over the head */
  if (small) for (int k = 0; k < 16; k++) w.rod(arc[k], arc[k + 1], 1.3f, 1.3f, GLOW, 0.1f); else for (int k = 0; k < 9; k++) { /* dashes of light that run outwards */ const float u = (k + fract(ph)) / 9, v = u + 0.050f; if (v < 1) w.rod(on(arc, u), on(arc, v), 0.78f, 0.78f, GLOW, 0.14f); }
  // at every station of the arc a large crystal hangs under it and a small one stands on it: the light runs through the gap between them
  const int n = 4; static const float L[n] = {21, 25, 22, 15}, S[n] = {8, 12, 10, 6};
  for (int i = 0; i < n; i++) { const float u = 0.94f - i * 0.255f, v = i / (n - 1.f), hov = wave(ph, i * 0.23f), g = mixf(0.70f, 1, o); const float deg = mixf(mixf(-74, -42, o), mixf(-94, -96, o), powf(v, 0.85f)) + f.tip * (1 - v) + hov * 2.5f, l = L[i] * g * (1 - 0.14f * hi * (1 - v)); const V m = on(arc, u) + V{0, 0, 0.6f - 0.5f * i}; shard(w, m + way(deg) * (2.4f + hov * 0.9f), deg, l, mixf(10.4f, 8.6f, v) * mixf(0.8f, 1, o), 12, 1.9f, 0.10f + 0.14f * wave(ph, -i * 0.16f)); shard(w, m - way(deg) * (3.0f - hov * 0.9f), deg + 180, S[i] * g, S[i] * 0.52f + 0.8f, -12, 0, 0, 0.06f); }
  // splinters that drift between them
  if (!small) for (int i = 0; i < 3; i++) { const float q = wave(ph, 0.5f + i * 0.29f); const V m = on(arc, 0.815f - i * 0.255f) + way(-90 + 8 * q) * (mixf(7, 10, o) + 1.4f * q - i); shard(w, m, -90 + 14 * q, 5.4f, 3.4f, 10, 0, 0, 0.12f); }
  if (small) return;
  // the rings, and what circles in them
  auto glyph = [&](V c, float R, float turn, float at) { const Side b = w.joint(c.x, c.y, turn, 0, 0, c.z); b.ring({0, 0, 0}, R, 0.68f, GLOW, 0.12f); b.box({0, 0, 0}, 45, R * 0.24f, R * 0.24f, 0.5f, 0.3f, TRIM, 0.05f); b.ball(way(at) * R, 1.4f, TRIM, 0.10f); };
  for (int z = -1; z <= 1; z += 2) glyph(on(arc, 0.685f) + V{0, 0, z > 0 ? 2.0f : -3.0f}, mixf(3.6f, 4.8f, o), ph * 120, -ph * 360); w.ball(on(arc, 1) + way(dir(1)) * 3.4f, 1.4f, GLOW, 0.12f);
  if (w.s > 0) { const Side c = middle(w); const V m{0, 0, -3.4f}; const float g = mixf(4.6f, 6.6f, o), t = ph * 60; c.ring(m, g, 0.75f, GLOW, 0.12f); c.ring(m, g * 0.62f, 0.6f, TRIM, 0); for (int k = 0; k < 6; k++) c.rod(m + way(t + k * 60) * (g * 0.62f), m + way(t + k * 60 + 60) * g, 0.55f, 0.55f, TRIM, 0.02f); c.box(m, 45 + t * 1.5f, 1.3f, 1.3f, 0.6f, 0.3f, GLOW, 0.18f); } }

// ---- นักธนู
/** the front edge of a falcon's wing is the limb of a recurved bow, its string is light, and the feathers are cut like the fletching of arrows */
static void archer(Side& w) { const Flap& f = w.f; const float o = f.open, ph = f.ph, hi = legendHigh(f); const bool small = legendBag(f);
  auto dir = [=](float u) { const float s = u < 0.30f ? mixf(66, 30, u / 0.30f) : u < 0.70f ? mixf(30, -16, (u - 0.30f) / 0.40f) : mixf(-16, 88, smooth((u - 0.70f) / 0.26f)), c = u < 0.30f ? mixf(80, 20, u / 0.30f) : u < 0.80f ? mixf(20, -86, (u - 0.30f) / 0.50f) : mixf(-86, -40, (u - 0.80f) / 0.20f); return mixf(c, s, o) + f.tip * smooth(u * 1.6f - 0.4f); };
  const float len = mixf(42, 60 - 3 * hi - 5 * clampf(-f.lift / 20, 0, 1), o); const vector<V> l = walk({2, 0, 0}, len, 20, dir);
  // the feathers, long and narrow, the outer ones the longest
  const int n = 10; for (int i = 0; i < n; i++) { const float v = i / (n - 1.f), u = mixf(0.70f, 0.10f, v); const V p = on(l, u); const float deg = mixf(mixf(-84, -24, o), mixf(-94, -104, o), powf(v, 0.72f)) + f.tip * 0.8f * (1 - v) + 1.5f * wave(ph, i * 0.09f), L = mixf(27, 11.5f, powf(v, 0.62f)) * mixf(0.80f, 1, o) * (1 - 0.12f * hi * (1 - v)), h = 2.35f; const bool cock = i % 3 == 1; const Side b = w.joint(p.x, p.y, deg, 0, 12, -0.4f - 0.35f * i);
    b.plate({{0, -h * 0.7f}, {4, -h}, {L - 6.5f, -h}, {L - 5.2f, -0.3f}, {L, h}, {L - 8, h * 1.05f}, {4, h * 0.9f}, {0, h * 0.6f}}, 0.42f, BODY, false, 0, [=](float x, float y, float) -> Ink { const float s = x - y * 0.9f - (L - 8.6f); if (fabsf(y - 0.1f) < 0.42f && x < L - 6 && x > 5) return {TRIM, -0.04f}; if (cock) { if (s > 0) return {GLOW, y > 0 ? 0.10f : -0.10f}; } else if (s > 2.0f) return {BODY, 0.45f}; else if (s > 0.2f) return {BODY, -0.45f}; if (fabsf(s + 4.4f) < 0.8f) return {BODY, -0.45f}; return {BODY, y > 0 ? 0.04f : -0.28f}; }); }
  // short ones cover their roots
  for (int i = 0; i < 7; i++) { const float v = i / 6.f, u = mixf(0.66f, 0.14f, v); const V p = on(l, u); const float deg = mixf(mixf(-86, -34, o), -100, powf(v, 0.7f)) + f.tip * 0.6f * (1 - v); const Side b = w.joint(p.x, p.y, deg, 0, 10, -0.6f - 0.4f * i); const float L = mixf(11.5f, 7, v), h = 2.5f; b.plate({{0, -h}, {L - 3.4f, -h}, {L, h * 0.7f}, {L - 3, h}, {0, h}}, 1.25f, BODY, false, 0, [=](float x, float y, float) -> Ink { const float s = x - y * 0.8f - (L - 4.2f); return s > 0.4f ? Ink{BODY, 0.22f} : Ink{BODY, y > 0 ? -0.12f : -0.36f}; }); }
  // the bow: a handle of trim near the shoulder, light in its belly, and the string
  band(w, l, [](float u) { return mixf(2.1f, 0.7f, u); }, [](float u) { return mixf(2.1f, 0.7f, u); }, 0.95f, BODY, [](float u, float t, float) -> Ink { if (fabsf(u - 0.31f) < 0.02f || fabsf(u - 0.49f) < 0.02f || u > 0.985f || fabsf(u - 0.10f) < 0.02f) return {TRIM, 0.08f}; if (u > 0.53f && u < 0.90f && fabsf(t) < 0.34f) return {GLOW, 0.06f}; return {BODY, t > 0 ? 0.36f : 0.02f}; });
  const V N = on(l, 0.965f), P{mixf(1.5f, 3.5f, o), mixf(-9, -7, o), 0}, Q = mix(N, P, 0.5f) + way(-90) * (0.8f * wave(ph) + mixf(0, 2.0f, clampf(-f.tip / 8, 0, 1))); for (int s = -1; s <= 1; s += 2) { const V z{0, 0, s > 0 ? 2.6f : -4.4f}; w.rod(N, Q + z, small ? 1.0f : 0.58f, small ? 1.0f : 0.62f, GLOW, 0.14f); w.rod(Q + z, P, small ? 1.0f : 0.62f, small ? 1.0f : 0.58f, GLOW, 0.14f); }
  w.ball(P, 1.5f, TRIM, 0.05f); w.ball(on(l, 0.40f), 2.9f, TRIM, -0.05f); for (int s = -1; s <= 1; s += 2) w.ball(on(l, 0.40f) + V{0, 0, s * 1.9f}, 1.7f, GLOW, 0.14f); }

// ---- นักบวช
/** a monstrance: half a ring round the shoulders on either side, rays that stand on it, and three slim tiers of plumes of light */
static void priest(Side& w) { const Flap& f = w.f; const float o = f.open, ph = f.ph, hi = legendHigh(f); const bool small = legendBag(f); const float R = mixf(10.5f, 18.5f, o); const float still = -f.lift; const V c = way(still) * -1.6f + way(90 + still) * mixf(2, 5, o); auto place = [&](float deg, float r) { return c + way(deg + still) * r; }; // the ring stays upright, only the plumes beat
  const float low = mixf(-72, -58, o); // where the ring ends
  // the plumes: in every tier three, the middle one the longest, and they bend upwards like flames
  static const float AT[3] = {48, 6, -36}, LEN[3] = {33, 37, 27};
  for (int k = 0; k < 3; k++) { const float base = mixf(mixf(-30, -86, k / 2.f), AT[k], o) + still + clampf(f.lift, -24, 30) * (k == 0 ? 0.42f : 0.62f) + f.tip * (k == 0 ? 0.5f : k == 1 ? 0.6f : 0.4f), sway = 3 * wave(ph, k * 0.18f); const V p = place(mixf(AT[k] * 0.8f - 22, AT[k], o), R - 1);
    for (int j = 2; j >= 0; j--) { const float d = base + (j - 1) * mixf(7, 11, o), L = LEN[k] * (j == 1 ? 1 : j == 2 ? 0.66f : 0.74f) * mixf(0.70f, 1, o) * (1 - 0.18f * hi), curl = mixf(6, k == 2 ? 20 : k ? 26 : 20, o) + sway; const vector<V> l = walk(p + way(d + 90) * ((j - 1) * 1.6f), L, 9, [=](float u) { return d - curl * 0.5f + curl * 1.6f * u * u; }); const float wd = j == 1 ? 2.3f : 1.8f; auto wide = [=](float u) { return wd * powf(sinf(PI * clampf(0.10f + 0.90f * powf(u, 0.72f), 0.001f, 0.985f)), 0.75f); };
      band(w.joint(0, 0, 0, 0, 0), l, wide, wide, j == 1 ? 0.8f : 0.5f, BODY, [=](float u, float t, float) -> Ink { if (u > 0.80f) return {GLOW, 0.06f + (u - 0.8f) * 0.8f}; if (u > 0.66f) return {GLOW, -0.16f}; return {BODY, (t > 0.15f ? 0.42f : 0.06f) + 0.12f * u}; }, -0.3f * k - (j == 1 ? 0 : 0.5f)); } }
  // the rays
  static const float RAY[8] = {90, 76, 64, 34, 26, 18, -15, -52}, RL[8] = {13, 8, 0, 8, 13, 0, 12, 7}; for (int i = 0; i < 8; i++) if (RL[i] > 0) { const float d = mixf(RAY[i] * 0.75f - 14, RAY[i], o); const V p = place(d, R), t = p + way(d + still) * (RL[i] * mixf(0.35f, 1, o) + 0.7f * wave(ph, i * 0.13f)); w.rod(p, t, 1.5f, 0.85f, TRIM, 0.02f); if (RL[i] > 9 && (i || o > 0.5f)) w.ball(t + way(d + still) * 0.8f, 1.5f, GLOW, 0.14f); }
  // the ring: gold outside, light within
  const int K = 12; for (int k = 0; k < K; k++) { const float a = mixf(90, low, k / (float)K), b = mixf(90, low, (k + 1.f) / K); w.rod(place(a, R), place(b, R), 1.35f, 1.35f, TRIM, 0.02f); w.rod(place(a, R - 2.7f), place(b, R - 2.7f), small ? 1.1f : 0.75f, small ? 1.1f : 0.75f, GLOW, 0.08f + 0.10f * wave(k / 12.f - ph)); }
  for (int k = 0; k < 3; k++) { const V p = place(mixf(AT[k] * 0.8f - 22, AT[k], o), R); w.ball(p, 2.4f, BODY, 0.2f); for (int s = -1; s <= 1; s += 2) w.ball(p + V{0, 0, s * 1.6f}, 1.35f, GLOW, 0.14f); }
  w.ball(place(low, R), 1.8f, TRIM, 0.05f);  }

// ---- นักฆ่า
/** three crescent moons, one inside the other, ground sharp, and a torn veil of shadow between them */
static void assassin(Side& w) { const Flap& f = w.f; const float o = f.open, ph = f.ph, hi = legendHigh(f); static const float RAD[3] = {41, 28, 16}, UP[3] = {54, 60, 66}, LOW[3] = {-46, -60, -80}, WIDE[3] = {10.0f, 8.0f, 6.0f}; const float axis = mixf(-62, 14, o) - std::max(0.f, f.lift - 9) * 0.75f, g = mixf(0.62f, 1, o) * (1 - 0.10f * hi); const V c{mixf(2, 5, o), mixf(2, -1, o), 0}; const float squeeze = mixf(0.62f, 1, o); vector<V> l[3];
  for (int i = 0; i < 3; i++) for (int k = 0; k <= 18; k++) { const float u = k / 18.f, d = axis + mixf(UP[i], LOW[i], u) * squeeze + f.tip * (0.7f - 0.2f * i) + 1.2f * wave(ph, i * 0.2f); l[i].push_back(c + way(d) * (RAD[i] * g)); }
  // the veil: rags that blow from the inner edge of every blade back to the next one
  for (int i = 0; i < 3; i++) { const int n = 5 - i; for (int k = 0; k < n; k++) { const float u = mixf(0.20f, 0.84f, k / (n - 1.f)), v = 0.075f + 0.02f * i, r = (k & 1 ? 0.80f : 1.05f) + 0.12f * wave(ph, k * 0.21f + i * 0.3f), d = (i < 2 ? (RAD[i] - RAD[i + 1]) : 13) * g; const V p = on(l[i], u - v), q = on(l[i], u + v), in = norm(c - on(l[i], u)), m{-in.y, in.x, 0}; const V e = on(l[i], u) + in * (d * r) + m * (1.6f * wave(ph, k * 0.17f) - 2.2f);
      w.plate({p, q, mix(q, e, 0.45f) + m * 0.4f, mix(q, e, 0.62f) - m * 1.0f, e, mix(p, e, 0.70f) - m * 0.6f, mix(p, e, 0.45f) + m * 1.2f}, 0.4f, BODY, false, 0, [](float, float, float) -> Ink { return {BODY, -0.70f}; }, 0, -0.4f - 0.7f * i); } }
  // what carries them: a thin dark arm
  w.rod({0, 0, -1}, on(l[2], 0.45f) + V{0, 0, -1}, 1.6f, 1.2f, BODY, -0.90f);
  for (int i = 2; i >= 0; i--) { const float W = WIDE[i] * mixf(0.80f, 1, o); auto out = [=](float u) { return W * 0.45f * powf(sinf(PI * clampf(u, 0.001f, 0.999f)), 0.7f); }; auto in = [=](float u) { return W * 0.55f * powf(sinf(PI * clampf(u, 0.001f, 0.999f)), 1.3f); };
    band(w, l[i], out, in, 0.75f, BODY, [=](float u, float t, float e) -> Ink { const float s = t > 0 ? 0.55f + t * 0.45f : 0.55f + t * 0.55f; /* 0 = the inner edge, 1 = the outer one */ const float run = 0.14f * wave(u - ph, i * 0.2f); if (s > 0.86f) return {BODY, 0.60f}; if (s > 0.60f) return {BODY, u < 0.5f ? 0.16f : -0.04f}; if (s > 0.42f && u > 0.12f && u < 0.88f) return {GLOW, 0.06f + run}; return {BODY, e < 0.7f ? 0.05f : -0.38f}; }, -0.7f * i, 0.02f); }
  // the joint: a small new moon of light in dark iron
  if (w.s > 0) { const Side b = middle(w); const V m{0, 0, -3.0f}; vector<V> q; for (int k = 0; k <= 12; k++) q.push_back(m + way(158 + 224 * k / 12.f) * 5.2f); for (int k = 0; k < 12; k++) { auto r = [](int k) { return 0.5f + 1.5f * sinf(PI * k / 12.f); }; b.rod(q[k], q[k + 1], r(k), r(k + 1), IRON, 0.22f); } b.ball(m + V{0, 0.6f, 0}, 2.1f, GLOW, 0.14f + 0.08f * wave(ph)); } }

// ---- พ่อค้า
/** the furnace of a master smith: hammered plates like the scales of a dragon, molten metal in the seams, and vents that throw embers at the joint */
static void merchant(Side& w) { const Flap& f = w.f; const float o = f.open, ph = f.ph, hi = legendHigh(f); const bool small = legendBag(f); const Arm a = arm(f, 9, 13, 8, 4); const V E = a.elbow, R = a.wrist, H = a.end;
  const int n = 5; static const float L[n] = {32, 27.5f, 27, 21.5f, 18.5f};
  for (int i = 0; i < n; i++) { const float u = i / (n - 1.f), z = 0.3f - 0.8f * i; const V p = bone(a, u * 0.90f); const float deg = mixf(a.hand + mixf(-10, 0, o), mixf(-90, -98, o), powf(u, 0.92f)) + f.tip * 0.35f * (1 - u), l = L[i] * mixf(0.76f, 1, o) * (1 - 0.16f * hi * (1 - u)), wd = mixf(12.6f, 11.4f, u) * mixf(0.78f, 1, o), h = wd * 0.5f; const Side b = w.joint(p.x, p.y, deg, 0, 8, z);
    // molten metal under everything
    b.plate({{0, -h * 1.0f}, {l * 0.62f, -h * 1.0f}, {l * 0.80f, 0}, {l * 0.62f, h * 1.0f}, {0, h * 1.0f}}, 0.15f, GLOW, false, 0, [=](float x, float, float) -> Ink { return {GLOW, 0.14f + 0.14f * wave(x / 26 - ph, i * 0.21f)}; });
    // two plates, each forged with a blunt point; the metal is still hot where the next one covers it
    for (int r = 1; r >= 0; r--) { const float x0 = l * (r ? 0.36f : 0.0f), x1 = l * (r ? 1.0f : 0.52f), H2 = h * (r ? 0.86f : 0.80f), cut = r ? l * 0.52f : -99; b.plate({{x0, -H2 * 0.72f}, {x1 - 6.0f, -H2 * 1.12f}, {x1 - 3.4f, -H2 * 0.95f}, {x1, 0}, {x1 - 3.4f, H2 * 0.95f}, {x1 - 6.0f, H2 * 1.12f}, {x0, H2 * 0.72f}}, r ? 0.5f : 1.0f, BODY, false, 0, [=](float x, float y, float e) -> Ink {
          const float a = fabsf(y) / H2, over = cut - a * 3.6f + 2.5f; if (x < over) return {GLOW, x > over - 0.9f ? -0.10f : 0.24f}; if (x + a * 3.6f > x1 - 2.1f) return a < 0.16f && x < x1 - 1 ? Ink{TRIM, 0.05f} : r && x + a * 3.6f > x1 - 1.1f ? Ink{IRON, y > 0 ? 0.24f : -0.10f} : Ink{BODY, y > 0 ? -0.20f : -0.60f};
          if (e < 0.9f) return {BODY, y > 0 ? 0.45f : -0.45f}; const float dent = sinf(x * 0.9f + i * 2.1f + r * 2) + sinf(y * 1.1f + i); return {BODY, (y > 0 ? 0.02f : -0.36f) + (dent > 1.1f ? 0.18f : 0)}; }); } }
  // the arm: heavy iron, clamped
  w.line({{0, 0, -0.6f}, E, R, H}, 3.4f, 2.6f, BODY, -0.34f, 1, 0.8f); for (int k = 0; k < 4; k++) { const V p = k == 0 ? mix(E, R, 0.25f) : k == 1 ? mix(E, R, 0.75f) : k == 2 ? mix(R, H, 0.35f) : H, d = k < 2 ? norm(R - E) : norm(H - R), m{-d.y, d.x, 0}; w.rod(p - m * 1.6f, p + m * 1.6f, 3.0f - k * 0.2f, 3.0f - k * 0.2f, BODY, 0.10f); for (int s = -1; s <= 1; s += 2) w.ball(p + m * 0.6f + V{0, 0, s * (2.8f - k * 0.2f)}, 0.95f, TRIM, 0.1f); }
  // the vents
  for (int i = 0; i < 2; i++) { const V p = mix(E, R, 0.20f + i * 0.55f); const float g = mixf(100, 104 - i * 18, o); const V d = way(g), q = p + d * (i ? 9.0f : 8.0f); w.rod(p, q, 2.4f, 2.2f, IRON, 0.02f); w.rod(q - d * 1.0f, q, 2.9f, 2.9f, IRON, 0.20f); w.ball(q + d * 1.6f, 2.1f, GLOW, 0.10f + 0.10f * wave(ph, i * 0.3f)); if (small) continue; const float t = fract(ph + i * 0.37f); if (t < 0.85f) w.ball(q + way(96) * (3.5f + 9 * t) + V{1.6f * wave(t, i * 0.3f), 0, 0}, mixf(1.2f, 0.7f, t), GLOW, 0.12f - 0.3f * t); }
  // between the wings the furnace itself behind its grating
  if (w.s > 0) { const Side b = middle(w); vector<V> p; for (int k = 0; k < 8; k++) p.push_back(way(22.5f + k * 45) * 8.2f); b.plate(p, 1.6f, BODY, false, 0, [=](float x, float y, float e) -> Ink { const float r = sqrtf(x * x + y * y); if (r < 5.0f) return fabsf(fabsf(x) - 1.7f) < 0.6f || fabsf(y + 0.4f) < 0.5f ? Ink{IRON, -0.4f} : Ink{GLOW, 0.22f - r * 0.05f + 0.08f * wave(ph, y * 0.06f)}; if (r < 5.9f) return {TRIM, y > 0 ? 0 : -0.25f}; return {BODY, e < 0.9f ? 0.30f : -0.30f}; }, 0, -3.2f); } }

/** whoever lies on the ground has all the light of the sky on the flat of the wings: a little less of it, or their drawing is lost */
template <Draw D> static void lit(Side& w) { const size_t n = w.m.p.size(); D(w); if (w.f.kind) for (size_t i = n; i < w.m.p.size(); i++) if (w.m.p[i].mat != GLOW) w.m.p[i].bias -= 0.20f; }
static void add(const char* name, Draw d) { palette(std::string("wing_") + name, {{BODY, {0x3a1c5c, 0x6c3aa0, 0x9c64d4, 0xc89cf4, 0xf0dcff}}, {GLOW, {0x5c1c4c, 0xa83c80, 0xe46cb0, 0xffa4d4, 0xffe0f4}}, {TRIM, {0x6a5246, 0xac8c68, 0xe2cc9c, 0xfaf0d0, 0xffffff}}, {IRON, {0x181a28, 0x2c3044, 0x464c64, 0x6c7488, 0xa8b0c0}}}); PAIRS.push_back({name, d}); SHINE[name] = {GLOW}; }
}
static Enrol legends([] { legend::add("knight", legend::lit<legend::knight>); legend::add("mage", legend::lit<legend::mage>); legend::add("archer", legend::lit<legend::archer>); legend::add("priest", legend::lit<legend::priest>); legend::add("assassin", legend::lit<legend::assassin>); legend::add("merchant", legend::lit<legend::merchant>); });
}
