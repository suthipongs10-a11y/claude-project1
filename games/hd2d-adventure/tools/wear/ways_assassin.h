// The weapons of the two ways of the assassin. Twin daggers, one in each hand: swallow, tiger claw, mantis, feather of the reaper, night
// without a star. Katars, a blade on each fist that goes on where the forearm ends: black steel, tiger fang, spider, bone claws, scorpion.
#pragma once

/** the frame of a blade: a along it, b towards its edge, c out of its flat side */
struct way_Spot { V g, d, e, n; V operator()(float a, float b, float c = 0) const { return g + d * a + e * b + n * c; } };
struct way_Dot { float a, b, r; };
/** a line of cones through points of that frame: a horn, a wing, an edge. flip = -1 mirrors it, c lifts it off the flat side */
static void way_run(Model& m, const way_Spot& at, std::initializer_list<way_Dot> l, int mat, float bias = 0, float step = 0, float flip = 1, float c = 0) { int i = 0; const way_Dot* a = l.begin(); for (const way_Dot* b = a + 1; b != l.end(); a = b++, i++) m.cone(at(a->a, a->b * flip, c), at(b->a, b->b * flip, c), a->r, b->r, mat, 0, 0, bias + step * i); }
/** a ring that lies in the plane of the blade */
static void way_ring(Model& m, const way_Spot& at, float a, float b, float R, float r, int mat, float bias) { m.torus(at(a, b), {at.d, at.n, cross(at.d, at.n)}, R, r, 1, mat, 0, bias); }
/** a ball, half as long as x along the blade, y across, z thick */
static void way_ball(Model& m, V p, const way_Spot& at, float x, float y, float z, int mat, float bias = 0) { m.ell(p, {at.d, at.e, cross(at.d, at.e)}, {x, y, z}, mat, 0, 0, bias); }

// ---------------------------------------------------------------- twin daggers
static void way_twin(Rig& r, int k, const way_Spot& at) { Model& m = r.m; const V d = at.d;
  if (k == 0) { // a swallow that dives: the blade is its beak, the guard its swept wings, the pommel its forked tail
    m.cone(at(-2.4f, 0), at(1.4f, 0), 0.95f, 1.0f, SCARF, 0, 0, 0.02f); for (int j = -1; j <= 1; j += 2) { way_run(m, at, {{-2.8f, 0.3f, 1.2f}, {-5.2f, 1.7f, 1.0f}, {-8.4f, 3.0f, 0.3f}}, PLATE, 0.04f, 0.04f, j);
      way_run(m, at, {{2.6f, 1.0f, 1.6f}, {3.6f, 3.6f, 1.6f}, {1.4f, 6.0f, 1.2f}, {-3.2f, 7.6f, 0.3f}}, PLATE, 0.02f, 0.05f, j); way_run(m, at, {{4.0f, 1.6f, 0.7f}, {4.6f, 4.2f, 0.75f}, {2.2f, 6.8f, 0.6f}, {-1.0f, 7.8f, 0.3f}}, STEEL, 0.06f, 0, j); }
    way_run(m, at, {{3.2f, 0.75f, 1.0f}, {7.0f, 0.85f, 1.1f}, {12.0f, 0.65f, 0.9f}, {17.0f, 0, 0.3f}}, STEEL, 0.16f); way_run(m, at, {{3.2f, -0.75f, 1.0f}, {7.0f, -0.85f, 1.1f}, {12.0f, -0.65f, 0.9f}, {17.0f, 0, 0.3f}}, STEEL, -0.22f); way_ball(m, at(2.6f, 0), at, 1.7f, 1.5f, 1.8f, SCARF, 0.10f); }
  if (k == 1) { // the paw of a tiger: a striped fist, two great claws that hook the same way, a dew claw, and wind along the edges
    way_ring(m, at, -4.2f, 0, 1.6f, 0.75f, GOLD, 0.06f); m.cone(at(-2.4f, 0), at(1.6f, 0), 1.0f, 1.2f, LEATHER, 0, 0, 0.05f); m.torus(at(-1.0f, 0), axes(d), 1.1f, 0.5f, 1, DARK, 0, -0.1f); way_ball(m, at(2.6f, 0.6f), at, 2.3f, 3.5f, 2.3f, LEATHER, 0.08f); for (float b : {-0.9f, 1.9f}) for (int c = -1; c <= 1; c += 2) m.cone(at(1.6f, b, c * 1.9f), at(4.0f, b + 0.5f, c * 1.8f), 0.7f, 0.45f, DARK, 0, 0, -0.1f);
    way_run(m, at, {{4.0f, -0.9f, 1.8f}, {8.2f, -0.2f, 1.8f}, {12.2f, 2.4f, 1.5f}, {14.4f, 6.0f, 1.0f}, {14.0f, 9.8f, 0.3f}}, HORN, -0.16f, 0.10f); way_run(m, at, {{5.4f, 0.6f, 0.8f}, {8.0f, 1.3f, 1.05f}, {10.8f, 3.4f, 1.05f}, {12.4f, 6.2f, 0.8f}, {13.4f, 9.6f, 0.3f}}, SLIME, -0.04f, 0.02f);
    way_run(m, at, {{3.4f, 2.8f, 1.5f}, {6.4f, 5.0f, 1.4f}, {7.6f, 8.0f, 1.0f}, {6.4f, 11.0f, 0.3f}}, HORN, -0.12f, 0.12f); way_run(m, at, {{4.0f, 4.4f, 0.7f}, {5.4f, 6.0f, 0.85f}, {6.2f, 8.2f, 0.7f}, {6.2f, 10.8f, 0.3f}}, SLIME, -0.04f, 0.02f); way_run(m, at, {{2.4f, -1.8f, 1.4f}, {3.6f, -4.4f, 1.1f}, {1.8f, -6.8f, 0.3f}}, HORN, -0.08f, 0.14f); }
  if (k == 2) { // the arm of a mantis: a green upper arm with thorns, and the scythe that folds back over it, venom in its teeth
    m.cone(at(-3.2f, 0), at(1.4f, 0), 1.0f, 1.0f, LEATHER, 0, 0, 0.04f); way_ball(m, at(-3.8f, 0), at, 1.3f, 1.3f, 1.3f, GOLD, 0.05f); way_run(m, at, {{1.8f, 0, 1.3f}, {5.4f, -1.4f, 2.1f}, {9.6f, -2.0f, 2.0f}, {13.4f, -0.8f, 1.5f}}, MOSS, 0.06f); for (float a : {5.0f, 8.4f}) m.cone(at(a, 0), at(a - 0.6f, 3.0f), 0.9f, 0.3f, MOSS, 0, 0, 0.16f);
    way_run(m, at, {{13.6f, -0.8f, 1.5f}, {17.0f, -3.0f, 0.3f}}, MOSS, 0.12f); way_run(m, at, {{13.8f, 0.4f, 1.6f}, {13.4f, 4.2f, 1.7f}, {10.6f, 7.4f, 1.5f}, {6.6f, 9.2f, 1.1f}, {1.6f, 9.4f, 0.3f}}, HORN, 0.10f, 0.02f); way_run(m, at, {{12.4f, 2.8f, 0.7f}, {11.6f, 4.2f, 0.85f}, {9.4f, 6.3f, 0.85f}, {6.2f, 7.9f, 0.7f}, {3.0f, 8.6f, 0.4f}}, SLIME, 0.02f); way_ball(m, at(13.6f, -0.2f), at, 1.7f, 1.7f, 1.8f, GOLD, 0.02f); }
  if (k == 3) { // a feather out of the wing of the reaper: black barbs with frozen tips on both sides of a quill of cold light
    m.cone(at(-6.2f, 0), at(-2.4f, 0), 0.4f, 0.9f, CREAM, 0, 0, 0.05f); m.cone(at(-2.4f, 0), at(1.6f, 0), 1.0f, 1.0f, DARK, 0, 0, 0.12f); m.torus(at(2.0f, 0), axes(d), 1.2f, 0.75f, 1, STEEL, 0, 0.08f);
    static const float q[6][2] = {{2.6f, 0}, {5.6f, 0.6f}, {8.6f, 1.0f}, {11.4f, 0.9f}, {14.0f, 0.2f}, {17.2f, -1.6f}}, w[5] = {3.0f, 3.9f, 3.9f, 3.2f, 2.0f}; for (int i = 0; i < 5; i++) { m.cone(at(q[i][0], q[i][1]), at(q[i + 1][0], q[i + 1][1]), 1.5f, i == 4 ? 0.3f : 1.4f, PLATE, 0, 0, 0.04f);
      for (int j = -1; j <= 1; j += 2) { if (i == 2 && j > 0) continue; const V a = at(q[i][0], q[i][1] + j * 0.6f), b = at(q[i][0] + 3.6f, q[i][1] + j * w[i]); m.cone(a, b, 1.5f, 0.9f, PLATE, 0, 0, (i & 1 ? 0.10f : 0) + (j > 0 ? 0.04f : -0.06f)); m.cone(mix(a, b, 0.86f), at(q[i][0] + 5.8f, q[i][1] + j * (w[i] + 0.7f)), 0.8f, 0.3f, STEEL, 0, 0, -0.04f); } }
    for (int c = -1; c <= 1; c += 2) for (int i = 0; i < 5; i++) m.cone(at(q[i][0], q[i][1], c * 1.2f), at(q[i + 1][0], q[i + 1][1], c * (i == 4 ? 0.2f : 1.2f)), 0.7f, i == 4 ? 0.4f : 0.7f, SLIME, 0, 0, 0.04f); }
  if (k == 4) { // the night without a star: a black sun in a ring of light, and out of it a flame of nothing with a burning rim
    m.cone(at(-2.8f, 0), at(1.0f, 0), 1.0f, 1.0f, DARK, 0, 0, 0.12f); way_run(m, at, {{-1.8f, -3.2f, 0.3f}, {-3.6f, -1.8f, 0.9f}, {-4.2f, 0, 1.1f}, {-3.6f, 1.8f, 0.9f}, {-1.8f, 3.2f, 0.3f}}, STEEL, 0.05f);
    for (int j = -1; j <= 1; j += 2) { way_run(m, at, {{3.0f, 2.8f, 1.4f}, {2.6f, r.icon ? 4.4f : 5.4f, 1.2f}, {-0.2f, r.icon ? 5.4f : 7.8f, 0.3f}}, PLATE, 0.08f, 0.06f, j); way_run(m, at, {{5.0f, 2.4f, 1.3f}, {7.2f, 4.2f, 1.0f}, {10.4f, 4.6f, 0.3f}}, PLATE, 0.08f, 0.06f, j); way_run(m, at, {{7.4f, 1.0f, 0.7f}, {9.6f, 2.6f, 0.8f}, {12.4f, 1.8f, 0.75f}, {15.0f, 1.5f, 0.65f}, {18.6f, 0, 0.35f}}, SLIME, 0.02f, 0.02f, j); }
    way_run(m, at, {{7.6f, 0, 1.6f}, {9.8f, 0.2f, 2.1f}, {12.4f, -0.2f, 1.6f}, {15.0f, 0.1f, 1.2f}, {17.6f, 0, 0.4f}}, VOID); way_ball(m, at(3.8f, 0), at, 2.6f, 2.6f, 1.7f, VOID); way_ring(m, at, 3.8f, 0, 3.0f, 0.95f, SLIME, 0.04f); } }

// ---------------------------------------------------------------- katars
/** the H of a katar: two bars beside the forearm, two handles across that the fist closes on, and the plate the blade stands on */
static void way_grip(Model& m, const way_Spot& at, int bar, int plate, float wide, float bias) { for (int j = -1; j <= 1; j += 2) m.cone(at(-7.0f, j * 2.9f), at(2.8f, j * 2.6f), 0.8f, 1.0f, bar, 0, 0, bias + j * 0.05f); for (float a : {-1.8f, 0.4f}) m.cone(at(a, -2.6f), at(a, 2.6f), 0.75f, 0.75f, LEATHER, 0, 0, 0.05f); m.cone(at(3.2f, -wide), at(3.2f, wide), 1.25f, 1.25f, plate, 0, 0, 0.08f); }
static void way_punch(Rig& r, int k, const way_Spot& at) { Model& m = r.m;
  if (k == 0) { way_grip(m, at, STEEL, GOLD, 3.6f, -0.10f); // black steel: a plain broad triangle with ground edges and a ridge
    blade(m, at.g, at.d, at.e, {{4.0f, 0, 3.4f}, {10.0f, 0, 2.4f}, {17.4f, 0, 0.4f}}, PLATE, 0.10f, -0.02f); for (int j = -1; j <= 1; j += 2) way_run(m, at, {{4.4f, 3.4f, 0.8f}, {10.4f, 2.2f, 0.8f}, {17.8f, 0, 0.3f}}, STEEL, j > 0 ? 0.14f : 0.02f, 0, j); }
  if (k == 1) { way_grip(m, at, GOLD, LEATHER, 3.8f, 0); // the tooth of a tiger in its striped jaw, a bolt of lightning down each side, two small teeth beside
    way_ball(m, at(3.0f, 0), at, 2.0f, 4.2f, 2.5f, LEATHER, 0.06f); for (float b : {-2.4f, 0.0f, 2.4f}) for (int c = -1; c <= 1; c += 2) m.cone(at(1.4f, b, c * 1.9f), at(3.8f, b, c * 2.0f), 0.7f, 0.35f, DARK, 0, 0, -0.1f); for (int j = -1; j <= 1; j += 2) way_run(m, at, {{3.6f, 3.8f, 1.4f}, {6.6f, 5.0f, 1.1f}, {9.6f, 4.8f, 0.3f}}, HORN, 0.02f, 0.03f, j);
    way_run(m, at, {{4.4f, 0, 2.6f}, {8.0f, 0.5f, 2.4f}, {12.4f, 0.5f, 1.7f}, {17.6f, -1.4f, 0.3f}}, HORN, -0.06f, 0.08f); for (int c = -1; c <= 1; c += 2) { static const float z[5][3] = {{5.0f, -1.5f, 2.0f}, {8.4f, 1.5f, 1.9f}, {8.8f, -0.9f, 2.1f}, {12.4f, 1.3f, 1.3f}, {15.0f, -0.6f, 0.6f}}; for (int i = 0; i < 4; i++) m.cone(at(z[i][0], z[i][1], c * z[i][2]), at(z[i + 1][0], z[i + 1][1], c * z[i + 1][2]), 0.8f, i == 3 ? 0.4f : 0.8f, SLIME, 0, 0, -0.10f); } }
  if (k == 2) { way_grip(m, at, PLATE, PLATE, 2.6f, 0.05f); // the jaws of a spider: two bent pincers with a gap between them, eyes on the fist, and legs that hold on to the forearm
    for (int j = -1; j <= 1; j += 2) { way_run(m, at, {{3.0f, 2.0f, 1.7f}, {7.0f, 4.7f, 1.7f}, {11.6f, 4.8f, 1.4f}, {15.4f, 2.8f, 0.9f}, {17.8f, 0.6f, 0.3f}}, PLATE, 0.08f, 0.03f, j); way_run(m, at, {{6.0f, 2.8f, 0.7f}, {8.4f, 3.6f, 0.8f}, {11.4f, 3.5f, 0.8f}, {14.6f, 1.8f, 0.6f}, {17.0f, 0.5f, 0.3f}}, SLIME, 0.02f, 0.02f, j); way_run(m, at, {{1.4f, 3.0f, 1.1f}, {-0.6f, 6.0f, 0.95f}, {-5.6f, 5.0f, 0.3f}}, PLATE, 0.10f, 0.02f, j); }
    way_ball(m, at(3.2f, 0), at, 2.4f, 3.0f, 2.5f, PLATE, 0.05f); for (int c = -1; c <= 1; c += 2) for (int j = -1; j <= 1; j += 2) way_ball(m, at(3.8f, j * 1.3f, c * 2.0f), at, 0.95f, 0.85f, 0.8f, SLIME, 0.30f); }
  if (k == 3) { way_grip(m, at, HORN, HORN, 3.4f, 0); // the claws of a dead beast: three tines from three knuckles, frost on their points
    for (int j = -1; j <= 1; j++) { way_ball(m, at(3.4f, j * 3.4f), at, 1.8f, 1.7f, 1.9f, HORN, 0.10f); if (!j) { way_run(m, at, {{4.6f, 0, 1.4f}, {9.6f, 0, 1.3f}, {12.8f, 0, 1.2f}}, HORN, 0.10f); way_run(m, at, {{12.6f, 0, 1.3f}, {18.0f, 0, 0.3f}}, SLIME, 0.04f); } else { way_run(m, at, {{4.4f, 3.8f, 1.4f}, {8.0f, 6.0f, 1.3f}, {11.0f, 6.8f, 1.2f}}, HORN, 0.06f, 0.02f, j); way_run(m, at, {{10.8f, 6.8f, 1.25f}, {15.4f, 6.0f, 0.3f}}, SLIME, 0.04f, 0, j); } } }
  if (k == 4) { way_grip(m, at, GOLD, GOLD, 3.8f, 0); // the tail of the emperor of scorpions: plates along the arm, a crown of gold, two pincers and the great sting full of fire
    for (int j = -1; j <= 1; j += 2) { way_run(m, at, {{2.8f, 3.6f, 1.5f}, {5.4f, 6.2f, 1.6f}, {8.6f, 6.6f, 1.2f}, {11.4f, 5.0f, 0.3f}}, PLATE, 0.08f, 0.03f, j); way_run(m, at, {{4.6f, 2.6f, 0.9f}, {10.6f, 2.0f, 0.95f}, {15.0f, 0.7f, 0.7f}, {18.4f, -0.4f * j, 0.3f}}, SLIME, 0.02f, 0.03f, j); }
    blade(m, at.g, at.d, at.e, {{4.0f, 0, 2.8f}, {10.0f, 0, 1.9f}, {16.4f, 0, 0.5f}}, PLATE, 0.10f, 0.02f); for (int i = 0; i < 3; i++) way_ball(m, at(-5.6f + i * 3.0f, 0, 2.6f), at, 2.0f, 2.2f + i * 0.2f, 1.4f, PLATE, 0.04f + i * 0.03f); way_ball(m, at(3.6f, 0), at, 1.9f, 2.0f, 2.4f, SLIME, 0.02f); } }

/** a turned towards b, by no more than so many radians */
static V way_turn(V a, V b, float most) { const float t = acosf(clampf(dot(a, b), -1, 1)); if (t <= most) return b; V o = b - a * dot(a, b); if (len(o) < 0.05f) return a; o = norm(o); return a * cosf(most) + o * sinf(most); }
/** how far the pieces from here on hang over the lower edge of the picture, seen by the worst of the eight cameras */
static float way_over(const Model& m, size_t from) { float most = -1e9f; for (int d = 0; d < 8; d++) { const float yaw = d * PI / 4; const V u = V{-sinf(yaw), 0, cosf(yaw)} * sinf(CAM_PITCH) + V{0, -cosf(CAM_PITCH), 0}; for (size_t i = from; i < m.p.size(); i++) { const Prim& p = m.p[i]; most = std::max(most, p.type == ROUNDCONE ? std::max(dot(p.a, u) + p.ra, dot(p.b, u) + p.rb) : p.type == TRIANGLE ? dot(p.a, u) + p.ra : dot(p.a, u) + sits::reach(p, u)); } } return most - 9.8f; }
static void way_pair(Rig& r, int k, void (*own)(Rig&, const way_Spot&) = nullptr) { const Pose& q = r.q; const bool fist = k >= 5; V mid{0, 0, 0};
  for (int i = 0; i < 2; i++) { const float s = i ? -1 : 1; V d, g, w;
    if (r.stowed()) { d = mul(r.Rp, rotZ(rad(s * 122))).y; g = r.pp(s * 3.6f, 4.4f, (r.adv ? -7.4f : -5.6f) - (i ? 0 : 1.6f)); w = r.Rp * V{s, 0.6f, 0}; } // crossed at the lower back
    else { g = r.palm[i]; if (fist) { const V to = norm(i ? q.swordDir : q.offDir); d = mix(q.grip > 0 ? r.hd[i] : way_turn(r.hd[i], to, 0.75f + 0.8f * smooth((fabsf(to.y) - 0.4f) / 0.4f)), to, clampf(q.laid, 0, 1)); w = r.Rc * V{s * 0.75f, 0.65f, 0}; } // a katar goes on where the forearm ends; in a blow the wrist bends a little towards the enemy
      else { d = q.grip > 0 ? r.Rc * V{s * 0.5f, -0.25f, -1} : i ? q.swordDir : q.offDir; if (q.grip > 0) d = d - r.hd[i] * (dot(d, r.hd[i]) * 0.8f); w = r.Rc * V{s, -0.6f, 0.2f}; }
      if (r.icon) { if (fist && i) continue; static const float X[5] = {5.8f, 5.6f, 4.0f, 5.4f, 4.6f}, T[5] = {0.12f, -0.55f, 0.10f, 0.10f, 0.06f}; d = fist ? V{0.7f, 0.7f, 0} : V{s * T[k], 1, 0}; g = {fist ? 0 : s * X[k], 14, s * 1.6f}; w = {s, 0, 0}; } } // in the bag two daggers stand side by side; of the katars one is shown, large
    d = norm(d); if (!r.icon && !r.stowed() && d.y > 0.5f && d.z > 0 && (fist || q.grip <= 0) && len(r.palm[0] - r.palm[1]) < 8) { d = norm(d + r.Rc.x * (s * 2.6f)); w = r.Rc * V{0, 0.1f, 1}; } // a seal before the face: the blades open and turn their backs, so the eyes stay free
    else if (!r.icon && !r.stowed() && q.laid <= 0) { const V f = r.hp(0, -1.5f, 5), o = g + d * clampf(dot(f - g, d), 0, 16) - f; const float up = smooth((d.y - 0.1f) / 0.4f), side = dot(o, r.Rc.x), u = smooth((9 - sqrtf(side * side + o.y * o.y)) / 5) * clampf((dot(o, r.Rc.z) + 4) / 3, 0, 1) * (1 - fabsf(dot(d, r.Rc.z)));
      d = norm(d + r.Rc.x * (s * 2.4f * u * up) - V{0, 1.1f * u * (1 - up), 0}); } // a blade that would pass before the face gives way: one that stands up leans outward, one that lies across sinks to the chest
    if (!r.icon && !r.stowed() && g.y + d.y * 18 < 2) { d.y = (2 - g.y) / 18; d = norm(d); } // never into the ground
    if (q.laid > 0) w = mix(w, cross(d, V{0, 1, 0}) * s, clampf(q.laid, 0, 1)); // left on the ground it lies flat
    const size_t from = r.m.p.size(); for (int n = 0;; n++) { V e = w - d * dot(w, d); e = len(e) > 0.2f ? norm(e) : norm(cross(d, V{0, 0, 1})); const way_Spot at{g, d, e, norm(cross(d, e))}; if (own) own(r, at); else if (fist) way_punch(r, k - 5, at); else way_twin(r, k, at);
      const float over = r.icon || r.ride || r.stowed() || q.laid > 0 || n > 9 ? 0 : way_over(r.m, from); if (over <= 0) break; d = norm(d + V{0, 0.02f + over / 18, 0}); r.m.p.erase(r.m.p.begin() + from, r.m.p.end()); } // a point far out in front, crouching after a jump, rises until the picture holds it
    if (q.laid > 0 && q.tilt != 0) { sits::press(r.m, from, r.m.p.size()); sits::keep(r.m, from); } // beside a fallen body: flat on the ground and inside the picture
    mid = mid + (g + d * 6.f) * 0.5f; }
  r.mid = mid; }
static void wayKnives(Rig& r, int k) { way_pair(r, k); }

static Enlist way_knives([] {
  palette("arm_twina", {{PLATE, {0x0a1230, 0x162a5c, 0x274690, 0x4674c4, 0x94c0f0}}, {SCARF, {0x4a1410, 0x86281a, 0xc44826, 0xea7440, 0xffb080}}});
  palette("arm_twinb", {{LEATHER, {0x5a2408, 0x9a4a10, 0xe07c1c, 0xffac40, 0xffdc8c}}, {DARK, {0x0c0810, 0x18101a, 0x281c26, 0x3c2c36, 0x5c4650}}, {HORN, {0x5c4a48, 0x9c8878, 0xdccab0, 0xf8f0dc, 0xffffff}}, {SLIME, {0x108858, 0x22c484, 0x7df0b0, 0xc4ffe0, 0xffffff}}});
  palette("arm_twinc", {{MOSS, {0x0c2a18, 0x18502a, 0x2c8038, 0x58b448, 0xa8e878}}, {HORN, {0x3c5a30, 0x7c9c58, 0xc0d498, 0xecf4d0, 0xffffff}}, {GOLD, {0x5a2c10, 0x985020, 0xd48434, 0xf8bc60, 0xffecb0}}, {SLIME, {0x5c8408, 0x98c014, 0xcde84a, 0xf0ff98, 0xffffff}}});
  palette("arm_twind", {{PLATE, {0x080a18, 0x141a30, 0x24304e, 0x3c4e76, 0x7490bc}}, {STEEL, {0x3c5a88, 0x6c94c4, 0xa8d0f0, 0xe0f4ff, 0xffffff}}, {SLIME, {0x1c68b8, 0x3ca8ec, 0x8fdcff, 0xd4f6ff, 0xffffff}}});
  palette("arm_twine", {{PLATE, {0x0e0820, 0x22123e, 0x3c2068, 0x643ca0, 0xa880e0}}, {STEEL, {0x4c3c70, 0x8c78b4, 0xc8b8e4, 0xf0e8fc, 0xffffff}}, {VOID, {0x05030c, 0x0a0616, 0x120a24, 0x1c1036, 0x2a184c}}, {SLIME, {0x8a1c94, 0xc83ccc, 0xee84e4, 0xffc4f8, 0xffffff}}});
  palette("arm_katara", {{PLATE, {0x0c0e18, 0x1a1e2c, 0x2e3446, 0x4c5468, 0x949eb4}}});
  palette("arm_katarb", {{LEATHER, {0x5a2408, 0x9a4a10, 0xe07c1c, 0xffac40, 0xffdc8c}}, {DARK, {0x0c0810, 0x18101a, 0x281c26, 0x3c2c36, 0x5c4650}}, {HORN, {0x5c4a58, 0x9c8c90, 0xdcd0c4, 0xf8f4ea, 0xffffff}}, {SLIME, {0x3a10a0, 0x6830e0, 0xa26eff, 0xd8c0ff, 0xffffff}}});
  palette("arm_katarc", {{PLATE, {0x120818, 0x281438, 0x442460, 0x704094, 0xb080d4}}, {SLIME, {0x5c8408, 0x98c014, 0xcde84a, 0xf0ff98, 0xffffff}}});
  palette("arm_katard", {{HORN, {0x54505c, 0x928c90, 0xd4ccc0, 0xf6f0e4, 0xffffff}}, {LEATHER, {0x141c34, 0x243458, 0x3c5484, 0x6484b4, 0xa0c0e4}}, {SLIME, {0x1c68b8, 0x3ca8ec, 0x8fdcff, 0xd4f6ff, 0xffffff}}});
  palette("arm_katare", {{PLATE, {0x14060c, 0x300e18, 0x581a26, 0x8c3038, 0xdc7464}}, {SLIME, {0xa82408, 0xec500c, 0xff8b3d, 0xffd078, 0xfff6cc}}});
});
