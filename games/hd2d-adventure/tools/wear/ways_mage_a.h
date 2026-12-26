// Ten staffs for the mages who follow fire (pyre: torch bundle, red dragon lantern, burning butterfly, furnace of spirits, dying sun)
// and water (tide: dew on a leaf, fish tail, night pearl, anchor of a ghost ship, frozen wave). Every head is a shape of its own;
// at(x, y, z) counts from the upper end of the shaft: x aside, y along the staff, z towards the viewer. SLIME is what glows.
#pragma once
namespace magic {
/** a staff in the hand, on the back or in the bag: upper end of the shaft, its frame, its length below that, the beat of the figure */
struct Rod { V t; M B; float lo, a; bool icon; V at(float x, float y, float z = 0) const { return t + B * V{x, y, z}; } V d() const { return B.y; } };
/** top = how far above the hand the shaft ends, far and R = the ball around the head, stow = top when it is on the back; aside = the head hangs out on one side, always away from the wearer */
static Rod rod(Rig& r, float top, float far, float R, float stow, bool aside = false) { const Pose& q = r.q; V d, g; if (r.stowed()) { d = mul(r.Rc, rotZ(rad(-30))).y; g = r.cp(0.4f, -1.4f, r.adv ? -13.0f : -7.0f); top = stow; } else { d = norm(q.swordDir); g = r.palm[1]; } if (r.icon) g = V{0, 30, 0} - d * 3.0f;
  M B = flatten(r, mul(axes(d), rotY(rad(r.icon ? 0 : 24)))); const float back = r.stowed() || r.icon ? 0 : slide(g, d, top + far, R); if (aside && !r.icon && dot(B.x, r.palm[1] - r.C) < 0) B = {B.x * -1.f, B.y, B.z * -1.f};
  r.mid = g + d * (3.0f - back); return {g + d * (top - back), B, r.icon ? 12.0f : top + 11.5f - back * 0.6f, q.scarfPhase * 2 * PI, r.icon}; }
/** shaft with a pointed foot */
static void shaft(Model& m, const Rod& o, float r0, float r1, int mat, int foot, float bias = 0) { const V d = o.d(); m.cone(o.t - d * o.lo, o.t, r0, r1, mat, 0, 0, bias); m.cone(o.t - d * o.lo, o.t - d * (o.lo + 2.2f), r0 + 0.45f, 0.3f, foot, 0, 0, 0.08f); }
static void ring(Model& m, const Rod& o, float y, float R, float r, int mat, float bias = 0.08f) { m.torus(o.at(0, y), o.B, R, r, 1, mat, 0, bias); }
/** a tongue of fire from p along u, h long, that licks to the side s */
static void tongue(Model& m, V p, V u, V s, float h, float w, float lick, float bias) { const V b = p + u * (h * 0.45f) + s * (lick * -0.5f), e = p + u * h + s * lick; m.cone(p, b, w, w * 0.72f, SLIME, 0, 0, bias); m.cone(b, e, w * 0.72f, 0.3f, SLIME, 0, 0, bias - 0.12f); }
/** a long crystal with two points */
static void shard(Model& m, V c, V u, float up, float dn, float w, float bias, int mat = SLIME) { m.cone(c, c + u * up, w, 0.3f, mat, 0, 0, bias); if (dn > 0) m.cone(c, c - u * dn, w, 0.3f, mat, 0, 0, bias - 0.16f); }

/** split firewood tied to a pole with red cloth, the upper ends on fire */
static void torch(Rig& r) { const Rod o = rod(r, 10.5f, 6.0f, 10.0f, 8.0f); Model& m = r.m; shaft(m, o, 0.95f, 1.1f, HORN, LEATHER, -0.05f); ring(m, o, -8.6f, 1.0f, 0.65f, SCARF);
  static const float L[7][4] = {{-6.0f, 4.6f, 0.4f, -0.06f}, {-3.2f, 6.6f, 3.0f, 0.12f}, {0.4f, 5.4f, 3.8f, -0.10f}, {3.6f, 6.4f, 2.2f, 0.10f}, {6.2f, 4.2f, -0.6f, 0.0f}, {2.4f, 6.0f, -3.4f, 0.08f}, {-3.2f, 5.4f, -3.0f, -0.08f}};
  for (auto& l : L) { const V b = o.at(l[0] * -0.24f, -5.0f, l[2] * -0.3f), e = o.at(l[0], l[1], l[2]); m.cone(b, e, 0.9f, 1.4f, HORN, 0, 0, l[3]); m.cone(e, e + norm(e - b) * 0.8f, 1.4f, 1.2f, CREAM, 0, 0, 0.05f); }
  ring(m, o, -1.4f, 1.9f, 1.1f, SCARF, 0.14f); m.cone(o.at(1.8f, -1.4f, 1.4f), o.at(5.0f, -4.2f, 1.8f), 1.0f, 0.8f, SCARF, 0, 0, 0.12f); m.cone(o.at(1.6f, -1.6f, 1.6f), o.at(2.8f, -6.0f, 2.2f), 0.95f, 0.7f, SCARF, 0, 0, -0.02f);
  const V u = r.q.laid > 0.5f || o.icon ? o.d() : norm(o.d() + V{0, 0.5f, 0} + r.wind * 0.2f), p = o.at(0, 5.0f); const float w = sinf(o.a), v = cosf(o.a);
  tongue(m, p, u, o.B.x, 12.0f + 0.7f * w, 3.9f, 1.2f * w, 0.02f); tongue(m, p + o.B.x * -3.4f, u, o.B.x, 7.4f - 0.7f * w, 2.2f, -1.5f + 0.4f * v, -0.18f); tongue(m, p + o.B.x * 3.5f, u, o.B.x, 8.4f + 0.7f * v, 2.2f, 1.7f + 0.4f * w, -0.12f); m.ell(p + u * 2.4f, o.B, {2.2f, 3.2f, 4.3f}, SLIME, 0, 0, 0.42f); }

/** a red dragon climbs the black pole and carries a paper lantern in its teeth */
static void lantern(Rig& r) { const Rod o = rod(r, 13.0f, 8.0f, 14.0f, 8.0f, true); Model& m = r.m; shaft(m, o, 0.9f, 1.0f, PLATE, GOLD, 0.06f);
  V p = o.at(0, -10.6f, 1.6f); for (int i = 1; i <= 12; i++) { const float g = i * 0.95f; const V n = o.at(1.7f * sinf(g), -10.6f + i * 0.92f, 1.7f * cosf(g)); m.cone(p, n, 0.5f + 0.07f * i, 0.57f + 0.07f * i, SCARF, 0, 0, i & 1 ? 0.10f : -0.04f); p = n; } // its tail winds around the pole
  const V N[6] = {p, o.at(-2.8f, 3.6f), o.at(-3.4f, 7.6f), o.at(-1.0f, 11.0f), o.at(2.6f, 12.6f), o.at(5.2f, 12.2f)}; static const float W[6] = {1.5f, 2.0f, 2.3f, 2.3f, 2.3f, 2.6f}; for (int i = 0; i < 5; i++) m.cone(N[i], N[i + 1], W[i], W[i + 1], SCARF, 0, 0, i & 1 ? 0.12f : 0.0f);
  static const float K[4][4] = {{-4.4f, 5.6f, -8.0f, 6.8f}, {-4.4f, 9.2f, -7.6f, 11.8f}, {-2.2f, 12.4f, -4.6f, 16.0f}, {1.4f, 14.2f, 0.0f, 17.8f}}; for (auto& k : K) m.cone(o.at(k[0], k[1]), o.at(k[2], k[3]), 1.5f, 0.3f, GOLD, 0, 0, 0.06f); // the crest
  m.cone(o.at(6.0f, 12.4f), o.at(11.4f, 11.6f), 2.5f, 1.5f, SCARF, 0, 0, 0.14f); m.cone(o.at(5.6f, 10.6f), o.at(9.4f, 8.2f), 1.5f, 0.9f, SCARF, 0, 0, -0.12f); m.ell(o.at(12.2f, 12.6f), o.B, {1.1f, 1.0f, 1.6f}, GOLD, 0, 0, 0.1f);
  for (int z = -1; z <= 1; z += 2) { line(m, {o.at(5.0f, 14.0f, z * 1.4f), o.at(3.8f, 17.0f, z * 2.0f), o.at(5.2f, 20.0f, z * 2.4f)}, 1.1f, 0.4f, GOLD, 0.16f); m.ell(o.at(7.4f, 13.4f, z * 1.9f), o.B, {1.0f, 0.9f, 0.8f}, SLIME, 0, 0, 0.5f); }
  const V dn = norm(o.d() * -1.f + (o.icon || r.q.laid > 0.5f ? V{0, 0, 0} : V{0, -0.45f, 0}) + o.B.x * (0.12f * sinf(o.a))), h = o.at(10.2f, 9.8f); const M L = axes(dn * -1.f); const V c = h + dn * 6.8f; m.cone(h, c, 0.5f, 0.5f, PLATE, 0, 0, 0.1f);
  m.ell(c, L, {4.8f, 4.0f, 4.8f}, SLIME, 0, 0, 0.06f); for (int i = 0; i < 3; i++) { const float g = i * PI / 3 + 0.4f; const V n = L.x * cosf(g) + L.z * sinf(g); m.torus(c, M{L.y, n, cross(L.y, n)}, 4.25f, 0.55f, 1, SCARF, 0, 0.0f); } // paper over ribs, black caps, a tassel
  m.cone(c - dn * 3.3f, c - dn * 4.6f, 2.7f, 1.7f, PLATE, 0, 0, 0.1f); m.cone(c + dn * 3.3f, c + dn * 4.4f, 2.6f, 1.7f, PLATE, 0, 0, 0.0f); m.cone(c + dn * 5.2f, c + dn * 9.0f, 1.0f, 1.3f, GOLD, 0, 0, 0.0f); }

/** a butterfly with wings of fire sits on the pole and opens and closes them */
static void butterfly(Rig& r) { const Rod o = rod(r, 12.5f, 10.0f, 15.5f, 8.0f); Model& m = r.m; shaft(m, o, 0.9f, 1.05f, PLATE, GOLD, 0.06f); ring(m, o, -10.4f, 1.05f, 0.6f, GOLD); ring(m, o, -3.6f, 1.1f, 0.65f, GOLD); m.cone(o.at(0, -2.0f), o.at(0, 0.4f), 1.2f, 1.9f, GOLD, 0, 0, 0.04f);
  const V c = o.at(0, 6.6f); m.cone(o.at(0, 0.4f), c, 0.9f, 1.6f, PLATE, 0, 0, 0.0f); m.cone(c, o.at(0, 9.8f), 1.6f, 1.6f, PLATE, 0, 0, 0.14f); m.ell(o.at(0, 11.6f), o.B, {1.7f, 1.6f, 1.7f}, PLATE, 0, 0, 0.12f);
  const float open = rad(17 + 11 * sinf(o.a)); for (int k = -1; k <= 1; k += 2) { const V u = norm(o.B.x * (k * cosf(open)) - o.B.z * sinf(open)), v = o.d(); auto w = [&](float deg, float l, float y0) { return c + u * (0.8f + cosf(rad(deg)) * l) + v * (y0 + sinf(rad(deg)) * l); };
    line(m, {o.at(k * 0.6f, 12.6f), o.at(k * 1.6f, 15.2f), o.at(k * 3.6f, 16.6f)}, 0.6f, 0.8f, PLATE, 0.2f);
    static const float U[4][2] = {{62, 9.6f}, {42, 13.0f}, {23, 12.2f}, {4, 8.8f}}, D[3][2] = {{-14, 7.8f}, {-38, 9.6f}, {-62, 9.0f}}; // the veins of the upper and of the lower wing: fire between them, a black rim round it, flames that lick over the rim
    for (int i = 0; i < 4; i++) { const V a = w(U[i][0], 1.0f, 1.6f), b = w(U[i][0], U[i][1] * 0.6f, 1.6f), e = w(U[i][0], U[i][1], 1.6f); m.cone(a, b, 1.0f, 1.9f, SLIME, 0, 0, i & 1 ? 0.34f : 0.14f); m.cone(b, e, 1.9f, 1.5f, SLIME, 0, 0, i & 1 ? 0.04f : -0.10f); if (i < 3) { m.cone(e, w(U[i + 1][0], U[i + 1][1], 1.6f), 1.35f, 1.35f, PLATE, 0, 0, 0.04f); const V p = mix(e, w(U[i + 1][0], U[i + 1][1], 1.6f), i ? 0.4f : 0.7f); tongue(m, p, norm(v + u * (0.15f + 0.4f * i)), u, 5.0f + 0.7f * sinf(o.a + i * 2.1f), 1.7f, 0.7f * cosf(o.a + i * 1.7f), -0.06f); } }
    for (int i = 0; i < 3; i++) { const V a = w(D[i][0], 1.0f, -0.8f), e = w(D[i][0], D[i][1], -0.8f); m.cone(a, e, 1.0f, 2.0f, SLIME, 0, 0, i & 1 ? 0.24f : 0.0f); if (i < 2) m.cone(e, w(D[i + 1][0], D[i + 1][1], -0.8f), 1.5f, 1.5f, PLATE, 0, 0, 0.04f); } m.cone(w(-62, 9.0f, -0.8f), w(-68, 13.0f, -0.8f), 1.5f, 0.3f, PLATE, 0, 0, 0.1f); } }

/** an iron furnace with a burning face and two horns, fire out of its neck, and two souls that circle under it */
static void furnace(Rig& r) { const Rod o = rod(r, 11.0f, 8.0f, 13.5f, 7.0f); Model& m = r.m; shaft(m, o, 0.95f, 1.1f, HORN, GOLD, 0.0f); for (float y : {-10.6f, -4.6f}) ring(m, o, y, 1.1f, 0.65f, GOLD, 0.0f);
  m.ell(o.at(0, 6.0f), o.B, {7.0f, 5.8f, 6.4f}, PLATE, 0, 0, -0.04f); m.cone(o.at(0, -1.6f), o.at(0, 0.8f), 1.3f, 3.2f, HORN, 0, 0, 0.0f); ring(m, o, 11.2f, 4.0f, 1.2f, GOLD, -0.10f); m.cone(o.at(0, 10.4f), o.at(0, 12.0f), 3.6f, 3.0f, SLIME, 0, 0, 0.3f);
  for (int z = -1; z <= 1; z += 2) { for (int k = -1; k <= 1; k += 2) m.cone(o.at(k * 1.9f, 6.9f, z * 5.9f), o.at(k * 4.0f, 8.6f, z * 4.7f), 0.85f, 1.15f, SLIME, 0, 0, 0.34f); line(m, {o.at(-3.4f, 3.7f, z * 5.1f), o.at(-1.2f, 2.5f, z * 5.6f), o.at(1.2f, 2.5f, z * 5.6f), o.at(3.4f, 3.7f, z * 5.1f)}, 0.9f, 0.9f, SLIME, -0.14f); }
  for (int k = -1; k <= 1; k += 2) line(m, {o.at(k * 5.0f, 9.0f), o.at(k * 8.4f, 11.0f), o.at(k * 8.8f, 14.2f), o.at(k * 7.0f, 17.2f)}, 2.0f, 0.5f, PLATE, 0.14f, 0.04f);
  const V u = r.q.laid > 0.5f || o.icon ? o.d() : norm(o.d() + V{0, 0.4f, 0}), p = o.at(0, 12.6f); const float w = sinf(o.a), v = cosf(o.a); tongue(m, p, u, o.B.x, 9.4f + 0.6f * w, 2.9f, 1.2f * v, 0.10f); tongue(m, p + o.B.x * -2.2f, u, o.B.x, 5.8f - 0.5f * w, 1.6f, -1.2f, -0.16f); tongue(m, p + o.B.x * 2.2f, u, o.B.x, 6.4f + 0.5f * v, 1.6f, 1.3f, -0.10f);
  for (int i = 0; i < 2; i++) { auto s = [&](float l) { const float g = o.a + i * PI - l; return o.at(9.6f * sinf(g), -1.8f + 1.6f * sinf(g + i) - l * 2.0f, 8.0f * cosf(g)); }; m.ell(s(0), o.B, {1.8f, 1.8f, 1.8f}, SLIME, 0, 0, 0.42f); m.cone(s(0), s(0.24f), 1.6f, 1.1f, SLIME, 0, 0, 0.05f); m.cone(s(0.24f), s(0.5f), 1.1f, 0.3f, SLIME, 0, 0, -0.15f); } }

/** a sun gone black, the last fire around its rim, in a golden ring that has burst */
static void eclipse(Rig& r) { const Rod o = rod(r, 13.0f, 11.0f, 15.8f, 7.5f, true); Model& m = r.m; shaft(m, o, 0.95f, 1.1f, PLATE, GOLD, 0.06f); for (float y : {-13.0f, -5.0f, -2.6f}) ring(m, o, y, 1.1f, 0.65f, GOLD); m.cone(o.at(0, -1.6f), o.at(0, -0.2f), 1.3f, 2.2f, GOLD, 0, 0, 0.05f);
  const V c = o.at(0, 11.4f); auto on = [&](float deg, float l, float z = 0) { return c + o.B * V{sinf(rad(deg)) * l, cosf(rad(deg)) * l, z}; };
  m.ell(on(60, 1.0f), o.B, {5.5f, 5.5f, 3.6f}, PLATE, 0, 0, -0.10f); m.ell(on(-120, 0.5f), o.B, {7.2f, 7.2f, 1.7f}, SLIME, 0, 0, 0.26f); // black ball, a sickle of fire behind it
  for (int z = -1; z <= 1; z += 2) { line(m, {on(10, 6.2f, z * 1.0f), on(24, 4.2f, z * 2.9f), on(66, 3.4f, z * 3.5f)}, 0.85f, 0.5f, SLIME, 0.0f); line(m, {on(150, 5.4f, z * 1.6f), on(128, 3.6f, z * 3.0f)}, 0.8f, 0.5f, SLIME, -0.05f); } // it cracks
  for (int i = 0; i < 4; i++) { const float g = -190.f + i * 46; tongue(m, on(g, 6.4f), norm(on(g + 14, 1) - c), norm(on(g + 90, 1) - c), 2.6f + 0.6f * sinf(o.a + i * 2.4f), 1.3f, 1.0f, -0.10f); }
  auto arc = [&](float g0, float g1, float R, float w, float b) { const int n = std::max(1, (int)((g1 - g0) / 20)); for (int i = 0; i < n; i++) { const float p = g0 + (g1 - g0) * i / n, q = g0 + (g1 - g0) * (i + 1) / n; m.cone(on(p, R), on(q, R), w, w, GOLD, 0, 0, b); } };
  const float dr = 0.4f * sinf(o.a); arc(-208, 4, 11.2f, 1.3f, -0.12f); arc(30, 56, 12.8f + dr, 1.5f, 0.06f); arc(82, 102, 13.8f - dr, 1.35f, -0.04f); arc(122, 138, 11.8f + dr, 1.3f, -0.12f); // the ring, and the pieces that drift away
  for (float g : {-150.f, -100.f, -50.f, 0.f}) m.cone(on(g, 11.4f), on(g, 16.0f), 1.8f, 0.3f, GOLD, 0, 0, 0.08f); m.ell(on(70, 9.9f + dr), o.B, {1.2f, 1.2f, 1.2f}, SLIME, 0, 0, 0.0f); m.ell(on(112, 9.4f - dr), o.B, {1.1f, 1.1f, 1.1f}, SLIME, 0, 0, -0.1f); }

/** a green stalk that bends into one great leaf, a drop of dew at its tip */
static void dew(Rig& r) { const Rod o = rod(r, 9.5f, 6.5f, 11.5f, 7.5f, true); Model& m = r.m; shaft(m, o, 0.95f, 1.05f, MOSS, HORN); for (float y : {-12.0f, -7.6f, -3.2f}) ring(m, o, y, 0.95f, 0.5f, LEAF, 0.0f);
  line(m, {o.at(0, 0), o.at(-2.4f, 3.0f), o.at(-3.0f, 6.6f)}, 1.05f, 1.0f, MOSS, 0.05f);
  static const float P[7][5] = {{-3.0f, 6.4f, 0.4f, 0.4f, 0}, {-1.8f, 9.0f, 3.2f, 2.8f, 0.8f}, {1.2f, 11.0f, 4.6f, 3.8f, 1.6f}, {4.8f, 11.4f, 4.2f, 3.8f, 1.8f}, {8.0f, 10.0f, 2.9f, 2.8f, 1.4f}, {10.2f, 7.8f, 1.5f, 1.5f, 0.8f}, {11.0f, 5.6f, 0.3f, 0.3f, 0}}; // the midrib of the leaf, its width above and below, how far it is hollow
  for (int i = 0; i < 6; i++) { const V a = o.at(P[i][0], P[i][1]), b = o.at(P[i + 1][0], P[i + 1][1]); const V e = norm(b - a), n = cross(o.B.z, e); for (int k = 0; k < 2; k++) for (int j = 1; j <= 2; j++) { const float s = k ? -0.36f * j : 0.36f * j, h = -0.5f * j * j; m.cone(a + n * (P[i][2 + k] * s) + o.B.z * (P[i][4] * h), b + n * (P[i + 1][2 + k] * s) + o.B.z * (P[i + 1][4] * h), std::max(0.45f, P[i][2 + k] * 0.30f), std::max(0.35f, P[i + 1][2 + k] * 0.30f), LEAF, 0, 0, k ? -0.16f + 0.06f * (i & 1) : 0.10f + 0.08f * (i & 1)); } for (int z = -1; z <= 1; z += 2) m.cone(a + o.B.z * (z * 0.9f), b + o.B.z * (z * 0.9f), 0.7f, 0.6f, MOSS, 0, 0, z > 0 ? 0.40f : 0.1f); }
  m.cone(o.at(0.6f, -0.8f), o.at(4.0f, 1.4f), 0.8f, 1.8f, LEAF, 0, 0, -0.04f); m.cone(o.at(4.0f, 1.4f), o.at(7.0f, 1.2f), 1.8f, 0.3f, LEAF, 0, 0, 0.06f);
  const V dn = norm(o.d() * -1.f + (o.icon || r.q.laid > 0.5f ? V{0, 0, 0} : V{0, -0.45f, 0}) + o.B.x * (0.10f * sinf(o.a))), c = o.at(11.0f, 5.6f) + dn * 4.2f; m.ell(c, axes(dn * -1.f), {3.1f, 3.0f, 3.1f}, SLIME, 0, 0, 0.10f); m.cone(c, c - dn * 5.0f, 2.7f, 0.35f, SLIME, 0, 0, 0.0f); m.ell(o.at(1.6f, 12.8f, 1.2f), o.B, {1.3f, 1.2f, 1.1f}, SLIME, 0, 0, 0.3f); }

/** a fish dives into the pole: scales, one small fin on its back and a great forked tail that sways */
static void tail(Rig& r) { const Rod o = rod(r, 10.0f, 11.0f, 14.5f, 6.5f, true); Model& m = r.m; shaft(m, o, 0.9f, 1.0f, STEEL, GOLD, -0.1f); ring(m, o, -11.6f, 1.0f, 0.65f, GOLD); ring(m, o, -4.6f, 1.6f, 0.9f, GOLD, 0.1f);
  const float w = 1.4f * sinf(o.a); auto up = [&](float y) { return 1.0f * sinf(y * 0.42f + 0.5f); }; static const float S[8] = {2.0f, 3.5f, 4.2f, 4.0f, 3.4f, 2.7f, 2.0f, 1.6f}; for (int i = 0; i < 7; i++) { const float y = -4.6f + i * 2.0f; m.cone(o.at(up(y), y), o.at(up(y + 2.0f), y + 2.0f), S[i], S[i + 1] * 0.84f, TUNIC, 0, 0, i & 1 ? 0.28f : -0.16f); } // rows of scales
  if (!o.icon) m.cone(o.at(-3.0f, 3.4f), o.at(-6.4f, 1.0f), 1.7f, 0.5f, TUNIC, 0, 0, 0.16f); // in the bag the fin would look like the head of a bird
  const float x0 = up(9.4f); for (int k = -1; k <= 1; k += 2) { auto e = [&](float x, float y) { return o.at(x0 + k * x, 8.8f + y, -3.4f * (x / 10) * (x / 10) + w * (y / 12)); }; // each half: a dark front edge that sweeps out to a point, and three rays of light behind it
    line(m, {e(0.4f, 0), e(4.8f, 2.4f), e(8.4f, 6.0f), e(10.4f, 12.0f)}, 1.7f, 0.5f, TUNIC, 0.10f, 0.05f); line(m, {e(0.2f, 0.6f), e(3.8f, 4.2f), e(6.6f, 7.8f), e(8.6f, 11.4f)}, 1.7f, 0.5f, SLIME, 0.22f); line(m, {e(0.0f, 1.0f), e(2.6f, 5.0f), e(4.2f, 7.4f), e(5.2f, 9.8f)}, 1.5f, 0.7f, SLIME, -0.06f); line(m, {e(0.0f, 1.0f), e(1.2f, 4.2f), e(1.8f, 6.2f)}, 1.4f, 0.6f, SLIME, 0.26f); } }

/** an open shell, blue as the night, with a pearl as bright as the moon */
static void pearl(Rig& r) { const Rod o = rod(r, 12.0f, 7.5f, 13.5f, 7.5f); Model& m = r.m; shaft(m, o, 0.9f, 1.05f, CREAM, GOLD, -0.06f); for (float y : {-12.4f, -3.4f}) ring(m, o, y, 1.1f, 0.65f, GOLD); m.cone(o.at(0, -1.8f), o.at(0, 0.8f), 1.2f, 2.4f, GOLD, 0, 0, 0.04f);
  for (int i = -3; i <= 3; i++) { const float g = i * 0.41f, l = 12.0f - 0.22f * i * i, k = i & 1 ? 0.18f : -0.06f; auto p = [&](float f, float z) { return o.at(sinf(g) * (1.0f + l * f), 1.6f + cosf(g) * l * f, z); }; m.cone(p(0, -1.0f), p(0.6f, -4.2f), 1.1f, 1.9f, SHEATH, 0, 0, k); m.cone(p(0.6f, -4.2f), p(0.86f, -3.9f), 1.9f, 2.0f, SHEATH, 0, 0, k + 0.05f); m.cone(p(0.96f, -3.7f), p(1.06f, -3.4f), 2.25f, 1.7f, CREAM, 0, 0, i & 1 ? 0.0f : -0.12f); } // the upper half, ribs that end in a wavy white rim
  for (int i = -3; i <= 3; i++) { const float g = i * 0.44f, l = 5.8f - 0.12f * i * i; const V b = o.at(sinf(g) * 1.8f, 0.4f, 0.6f), e = o.at(sinf(g) * l * 1.15f, 0.2f + cosf(g) * l * 0.55f, 5.2f - 0.25f * i * i); m.cone(b, e, 1.1f, 1.7f, SHEATH, 0, 0, i & 1 ? 0.14f : -0.08f); m.cone(e, e + norm(e - b) * 0.9f, 1.75f, 1.3f, CREAM, 0, 0, i & 1 ? 0.0f : -0.10f); }
  for (int k = -1; k <= 1; k += 2) m.cone(o.at(k * 1.0f, 0.8f, -0.6f), o.at(k * 5.6f, -0.8f, -0.8f), 1.7f, 0.9f, GOLD, 0, 0, 0.06f);
  m.ell(o.at(0, 7.4f, 1.0f), o.B, {3.7f, 3.7f, 3.7f}, SLIME, 0, 0, 0.16f); }

/** the anchor of a ship that went down long ago: old iron, a rusty chain around it, and the light that never left it */
static void anchor(Rig& r) { const Rod o = rod(r, 9.0f, 10.0f, 14.2f, 5.5f); Model& m = r.m; shaft(m, o, 0.95f, 1.1f, HORN, STEEL, -0.08f); ring(m, o, -9.6f, 1.1f, 0.6f, STEEL); ring(m, o, -2.6f, 1.4f, 0.9f, STEEL);
  m.cone(o.at(0, -0.6f), o.at(0, 15.0f), 1.8f, 1.5f, PLATE, 0, 0, 0.14f); m.cone(o.at(0, -2.0f), o.at(0, 0.6f), 0.8f, 2.8f, PLATE, 0, 0, 0.04f);
  for (int k = -1; k <= 1; k += 2) { line(m, {o.at(0, 0.6f), o.at(k * 4.8f, 1.4f), o.at(k * 8.8f, 4.2f), o.at(k * 10.6f, 7.4f)}, 2.2f, 1.7f, PLATE, k < 0 ? 0.18f : 0.06f); m.cone(o.at(k * 10.2f, 6.6f), o.at(k * 6.0f, 9.4f), 1.9f, 0.3f, PLATE, 0, 0, 0.10f); m.cone(o.at(k * 10.6f, 7.8f), o.at(k * 11.0f, 13.4f + 0.5f * sinf(o.a + k)), 1.9f, 0.3f, SLIME, 0, 0, 0.08f); // the points glow
    m.cone(o.at(0, 13.6f), o.at(k * 5.6f, 13.6f), 1.4f, 1.2f, HORN, 0, 0, 0.14f); m.ell(o.at(k * 6.4f, 13.6f), o.B, {1.4f, 1.8f, 1.8f}, STEEL, 0, 0, 0.05f); }
  m.torus(o.at(0, 19.0f), M{o.B.x, o.B.z, o.B.y}, 3.6f, 1.1f, 1, PLATE, 0, 0.18f); m.ell(o.at(0, 19.0f + 0.3f * sinf(o.a)), o.B, {2.1f, 2.1f, 1.6f}, SLIME, 0, 0, 0.36f); // the ship's light in the ring
  for (int i = 0; i < 9; i++) { const float g = i * 0.66f - 1.4f, q = i / 8.f, R = 2.7f + 0.5f * q; m.ell(o.at(R * sinf(g), 9.4f - 5.4f * q, R * cosf(g)), o.B, i & 1 ? V{1.35f, 1.0f, 1.0f} : V{0.9f, 1.3f, 0.9f}, STEEL, 0, 0, i & 1 ? 0.14f : -0.12f); } } // the chain winds once around the shank

/** a breaker frozen as it fell: claws of foam, crowned with ice, a cold heart in its hollow */
static void wave(Rig& r) { const Rod o = rod(r, 12.5f, 10.5f, 15.0f, 7.0f, true); Model& m = r.m; shaft(m, o, 0.95f, 1.1f, STEEL, GOLD, -0.12f); for (float y : {-12.6f, -4.6f}) ring(m, o, y, 1.1f, 0.65f, GOLD); m.cone(o.at(0, -2.4f), o.at(0, 0.6f), 1.2f, 2.6f, GOLD, 0, 0, 0.04f); for (int k = -1; k <= 1; k += 2) m.cone(o.at(0, -0.4f), o.at(k * 4.8f, 1.6f), 1.3f, 0.4f, GOLD, 0, 0, 0.1f);
  static const float P[9][3] = {{0.4f, 1.6f, 2.0f}, {-3.6f, 2.4f, 2.8f}, {-6.6f, 5.6f, 3.2f}, {-6.6f, 9.8f, 3.2f}, {-3.6f, 13.2f, 3.0f}, {1.4f, 14.6f, 2.6f}, {6.0f, 13.4f, 2.1f}, {8.8f, 10.2f, 1.5f}, {8.2f, 7.4f, 0.5f}}; const V e = o.at(1.0f, 7.4f);
  for (int i = 0; i < 8; i++) { const V a = o.at(P[i][0], P[i][1]), b = o.at(P[i + 1][0], P[i + 1][1]); m.cone(a, b, P[i][2], P[i + 1][2], TUNIC, 0, 0, -0.12f); if (i < 7) for (int z = -1; z <= 1; z += 2) m.cone(a + norm(e - a) * (P[i][2] * 0.30f) + o.B.z * (z * P[i][2] * 0.74f), b + norm(e - b) * (P[i + 1][2] * 0.30f) + o.B.z * (z * P[i + 1][2] * 0.74f), P[i][2] * 0.36f, P[i + 1][2] * 0.36f, TUNIC, 0, 0, 0.30f); } // dark water, a lighter band inside
  static const float F[4][4] = {{4.4f, 16.0f, 0.6f, -5.6f}, {8.0f, 13.8f, -0.2f, -6.0f}, {10.4f, 10.6f, 0.4f, -5.4f}, {9.6f, 8.2f, -2.2f, -4.6f}}; for (int i = 0; i < 4; i++) { const V p = o.at(F[i][0], F[i][1]); m.ell(p, o.B, {2.1f, 1.9f, 2.5f}, STEEL, 0, 0, i & 1 ? 0.0f : 0.14f); for (int z = -1; z <= 1; z += 2) m.cone(p + o.B.z * (z * 1.4f), o.at(F[i][0] + F[i][2], F[i][1] + F[i][3], z * 2.2f), 1.25f, 0.3f, STEEL, 0, 0, 0.12f); } // foam and its claws
  static const float I[4][6] = {{-8.6f, 8.6f, -0.92f, 0.38f, 5.4f, 1.8f}, {-6.6f, 12.8f, -0.66f, 0.76f, 7.4f, 2.1f}, {-2.6f, 15.6f, -0.22f, 0.98f, 8.8f, 2.2f}, {1.4f, 16.4f, 0.22f, 0.98f, 6.4f, 1.8f}}; for (int i = 0; i < 4; i++) shard(m, o.at(I[i][0], I[i][1]), o.B * V{I[i][2], I[i][3], 0}, I[i][4], 2.0f, I[i][5], i & 1 ? 0.0f : 0.22f); // the crown
  shard(m, e + o.d() * (0.4f * sinf(o.a)), o.d(), 4.8f, 4.6f, 2.5f, 0.30f); }

/** how far the shapes from number "from" on stick out of the picture in the worst of the eight directions; by = the step on the ground that would bring them back */
static float outside(const Model& m, size_t from, V& by) { float worst = 0; by = {0, 0, 0}; for (int i = 0; i < 8; i++) { const float g = i * PI / 4, sp = sinf(CAM_PITCH), cp = cosf(CAM_PITCH); const V x{cosf(g), 0, sinf(g)}, to{-sinf(g), 0, cosf(g)}, y = V{0, cp, 0} - to * sp; const V U[4] = {x, x * -1.f, y, y * -1.f}, S[4] = {x * -1.f, x, to * (1 / sp), to * (-1 / sp)}; static const float L[4] = {37.8f, 37.8f, 65.8f, 9.8f};
  for (int j = 0; j < 4; j++) { float far = -1e9f; for (size_t n = from; n < m.p.size(); n++) { const Prim& p = m.p[n]; far = std::max(far, p.type == ROUNDCONE ? std::max(dot(p.a, U[j]) + p.ra, dot(p.b, U[j]) + p.rb) : dot(p.a, U[j]) + sits::reach(p, U[j])); } if (far - L[j] > worst) { worst = far - L[j]; by = S[j] * worst; } } } return worst; }
/** a staff that would be cut by the edge of the picture slips a little further through the hand; one that lies on the ground is moved over the ground */
static void inside(Rig& r, size_t from) { Model& m = r.m; auto move = [&](V v) { for (size_t i = from; i < m.p.size(); i++) { m.p[i].a = m.p[i].a + v; m.p[i].b = m.p[i].b + v; } r.mid = r.mid + v; }; V by;
  if (r.q.laid > 0) { float low = 0; for (size_t i = from; i < m.p.size(); i++) { const Prim& p = m.p[i]; if (p.type != ROUNDCONE) low = std::min(low, p.a.y - sits::reach(p, {0, -1, 0})); } move({0, -low * r.q.laid, 0}); } // a heavy head lies on the ground, not in it
  float o = outside(m, from, by); if (o <= 0) return;
  if (r.q.laid > 0) { for (int i = 0; i < 12 && o > 0; i++) { move(by); o = outside(m, from, by); } return; } const V d = r.stowed() ? mul(r.Rc, rotZ(rad(-30))).y : norm(r.q.swordDir); for (int i = 0; i < 40 && o > 0; i++) { move(d * -0.2f); const float n = outside(m, from, by); if (n >= o) { move(d * 0.2f); break; } o = n; } }

static void wayA(Rig& r, int k) { static void (*const F[10])(Rig&) = {torch, lantern, butterfly, furnace, eclipse, dew, tail, pearl, anchor, wave}; if (k < 0 || k > 9) return; const size_t from = r.m.p.size(); F[k](r); if (!r.icon) inside(r, from); }

static Enlist mageWaysA([] {
  const Swap FIRE{SLIME, {0xa01c08, 0xe04010, 0xff8420, 0xffcc4c, 0xfffbd4}}, ICE{SLIME, {0x1e5aa8, 0x3c98e0, 0x7cd0fa, 0xc4f2ff, 0xffffff}}, GILT{GOLD, {0x7a4414, 0xb8781e, 0xeeb436, 0xffe070, 0xfffbd0}}, IRON{PLATE, {0x100c14, 0x241a24, 0x40303e, 0x6a5262, 0xb498a0}}, RED{SCARF, {0x3c0814, 0x72101e, 0xac1e26, 0xdc4032, 0xf88058}};
  palette("arm_pyrea", {FIRE, {SCARF, {0x5a1018, 0x961c22, 0xcc3428, 0xee5c3c, 0xffa070}}, {HORN, {0x38201a, 0x623a26, 0x945c36, 0xc08850, 0xe8bc80}}, {CREAM, {0x8a6440, 0xc49a64, 0xecca90, 0xfce8bc, 0xfff8e0}}, {LEATHER, {0x2a1a1c, 0x4a2c28, 0x704434, 0x986448, 0xc09068}}});
  palette("arm_pyreb", {{SLIME, {0xc02a0c, 0xf05c14, 0xff9a28, 0xffd860, 0xfffbd8}}, RED, GILT, IRON}); palette("arm_pyrec", {FIRE, GILT, IRON}); palette("arm_pyred", {FIRE, GILT, {PLATE, {0x0e0e16, 0x20202c, 0x3a3a4a, 0x606276, 0xa8acc0}}, {HORN, {0x3a1814, 0x64281c, 0x8e4228, 0xb8643c, 0xe09868}}});
  palette("arm_pyree", {{SLIME, {0xa41808, 0xe84410, 0xff9024, 0xffd858, 0xffffe4}}, {GOLD, {0x6a3a18, 0xa86a20, 0xdca438, 0xf8d878, 0xfff8d8}}, {PLATE, {0x0a0610, 0x180e1c, 0x2c1c2e, 0x503850, 0x967a92}}});
  palette("arm_tidea", {ICE, {MOSS, {0x24401c, 0x3e6a28, 0x649838, 0x98c454, 0xd0ec8c}}, {LEAF, {0x1e5030, 0x2c7c3c, 0x4eac48, 0x8cd860, 0xd4f89c}}, {HORN, {0x4a3420, 0x745434, 0xa07c4c, 0xccac74, 0xf0d8a8}}});
  palette("arm_tideb", {ICE, GILT, {TUNIC, {0x0c3448, 0x125a68, 0x1c8a88, 0x4cc0a4, 0xb4f0cc}}, {STEEL, {0x2c4468, 0x50749c, 0x88b0cc, 0xc4e2f0, 0xffffff}}});
  palette("arm_tidec", {ICE, GILT, {SHEATH, {0x141444, 0x24246e, 0x3a3e9c, 0x5e6cc8, 0x9cb0f0}}, {CREAM, {0x6c70a0, 0xa4acd0, 0xd4dcf0, 0xf4f8ff, 0xffffff}}});
  palette("arm_tided", {ICE, {PLATE, {0x10222c, 0x22424a, 0x3e6a6c, 0x72a096, 0xb8dcc8}}, {HORN, {0x2a2024, 0x4c3a34, 0x745c4a, 0xa08868, 0xd0bc94}}, {STEEL, {0x4a2c24, 0x7c4830, 0xb06c40, 0xd89c64, 0xf8d0a0}}, {RAG, {0x243a48, 0x40606c, 0x6c9094, 0xa4c4bc, 0xe0f4e8}}});
  palette("arm_tidee", {ICE, GILT, {TUNIC, {0x0a1e58, 0x123a8c, 0x1c62c0, 0x3c98e4, 0x94dcfc}}, {STEEL, {0x34548c, 0x5c8cc0, 0x98c8e8, 0xd4f0fc, 0xffffff}}});
  });
}
