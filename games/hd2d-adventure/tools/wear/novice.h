// The adventurer everybody starts as: linen vest and satchel, their own hair (it stays through every first class), and three things
// to wear on the fists. The bare-handed moves live here too.
#pragma once
static Pose bare(Pose p) { p.sword = 0; return p; }
/** boxing guard to fist to guard: r and l are the hands, f0 and f1 the feet (x, height, z), kick = pitch of the right foot */
struct FK { float t; V r, l; float py, cy, lean; V pel, f0, f1; float kick, hair; V sc; };
static Pose fight(const FK* k, int n, float t, V pole = {-1.0f, -0.7f, -0.4f}) {
  int i = 0; while (i < n - 2 && t > k[i + 1].t) i++; const float u = clampf((t - k[i].t) / (k[i + 1].t - k[i].t), 0, 1); const FK &a = k[i], &b = k[i + 1]; Pose p;
  p.arm[1].ik = p.arm[0].ik = true; p.arm[1].target = mix(a.r, b.r, u); p.arm[0].target = mix(a.l, b.l, u); p.arm[1].pole = pole; p.arm[0].pole = {1.0f, -0.7f, -0.4f}; p.pyaw = mixf(a.py, b.py, u); p.cyaw = mixf(a.cy, b.cy, u); p.plean = mixf(a.lean, b.lean, u); p.pelvis = mix(a.pel, b.pel, u);
  auto foot = [](V v, float pitch) { return Foot{{v.x, 2.2f + std::max(0.f, v.y), v.z}, v.y < 0 ? v.y * 8 : pitch}; }; p.foot[0] = foot(mix(a.f0, b.f0, u), 0); p.foot[1] = foot(mix(a.f1, b.f1, u), mixf(a.kick, b.kick, u)); p.kneeOut = 0.3f; p.hyaw = -p.cyaw * 0.6f - (fabsf(p.pyaw) < 60 ? p.pyaw * 0.6f : 0); p.hpitch = -p.plean * 0.3f;
  p.hairBack = mixf(a.hair, b.hair, u); p.hairLift = 0.25f * p.hairBack; p.scarfDir = norm(mix(a.sc, b.sc, u)); p.scarfAmp = 1.2f; p.scarfPhase = t * 0.8f; p.hairPhase = t; return p; }
static Pose punchA(float t) { static const FK k[] = { // a straight right, all of the shoulder behind it
  {0.00f, {-6.4f, 27, 5}, {5.6f, 28.4f, 8.4f}, -14, -30, 6, {-0.4f, -2.4f, -1}, {3.2f, 0, 4}, {-3.8f, 0, -4.4f}, 0, 0.1f, {0.1f, -1, -0.5f}},
  {0.22f, {-7.6f, 26, 1.4f}, {5.0f, 29, 10}, -20, -40, 4, {-0.6f, -2.8f, -1.6f}, {3.2f, 0, 4.6f}, {-3.8f, 0, -4.8f}, 0, 0, {0.2f, -0.9f, -0.4f}},
  {0.42f, {-1.4f, 28, 17.2f}, {6.4f, 26, 2.6f}, 14, 34, 14, {0.4f, -2.8f, 2.8f}, {3.4f, 0, 7.4f}, {-3.6f, -5, -6}, 0, 1.0f, {0.3f, -0.1f, -1}},
  {0.62f, {-0.6f, 27.8f, 17.6f}, {6.6f, 25.6f, 2}, 16, 38, 14, {0.4f, -2.8f, 3}, {3.4f, 0, 7.4f}, {-3.6f, -5, -6}, 0, 0.7f, {0.3f, -0.3f, -0.9f}},
  {1.00f, {-5.2f, 27, 9}, {5.8f, 27.4f, 6}, 2, 6, 8, {0.1f, -2.4f, 1.4f}, {3.3f, 0, 5.6f}, {-3.7f, -2, -5}, 0, 0.2f, {0.2f, -0.8f, -0.6f}}}; return fight(k, 5, t); }
static Pose punchB(float t) { static const FK k[] = { // and a left hook that comes up from the hip
  {0.00f, {-5.2f, 27, 9}, {6.6f, 24.6f, 3}, 6, 20, 9, {0.2f, -2.8f, 0.8f}, {3.3f, 0, 5}, {-3.7f, -2, -5}, 0, 0.2f, {0.2f, -0.9f, -0.5f}},
  {0.22f, {-4.8f, 28, 9}, {9.4f, 20.6f, 0}, 18, 38, 12, {0.6f, -4.0f, 0.4f}, {3.6f, 0, 4.4f}, {-3.7f, -1, -4.6f}, 0, 0, {-0.2f, -0.9f, -0.4f}},
  {0.42f, {-6.2f, 27, 4.6f}, {5.4f, 27, 15.6f}, -8, -22, 10, {-0.2f, -2.0f, 2.4f}, {3.4f, -3, 1.6f}, {-3.4f, 0, 6}, 0, 0.9f, {-0.4f, -0.3f, -1}},
  {0.60f, {-6.8f, 26.4f, 3.4f}, {-2.6f, 31.5f, 14.6f}, -20, -42, 4, {-0.4f, -1.2f, 2.6f}, {3.4f, -5, 0}, {-3.4f, 0, 6.6f}, 0, 0.7f, {-0.6f, 0.1f, -0.8f}},
  {1.00f, {-5.8f, 27, 7}, {4.0f, 28.4f, 9.4f}, -8, -18, 6, {-0.2f, -2.2f, 1.6f}, {3.3f, -2, 2}, {-3.6f, 0, 4.6f}, 0, 0.2f, {-0.1f, -0.8f, -0.6f}}}; return fight(k, 5, t); }
static Pose kickPose(float t) { static const FK k[] = { // weight on the left leg, the right one swings through at chest height
  {0.00f, {-5.6f, 27, 7}, {5.2f, 28, 8}, -8, -16, 6, {0, -2.0f, 1}, {3.0f, 0, 3}, {-3.6f, 0, -4}, 0, 0.1f, {0, -1, -0.5f}},
  {0.24f, {-6.6f, 26, 4.6f}, {5.4f, 28.6f, 7}, -24, -10, -2, {0.6f, -1.4f, 0}, {2.4f, 0, 2}, {-6.4f, 9, -3}, -30, 0, {0.2f, -0.8f, -0.5f}},
  {0.42f, {-9.6f, 24, -2.6f}, {4.8f, 27.6f, 7.4f}, 24, -4, -14, {1.2f, -0.2f, 1.6f}, {2.0f, -2, 0.6f}, {-3.0f, 20.6f, 15}, 26, 0.9f, {-0.6f, -0.2f, -1}},
  {0.60f, {-10, 23, -4}, {4.0f, 27, 7.6f}, 46, 0, -16, {1.4f, -0.2f, 1.8f}, {2.0f, -3, 0.4f}, {5.0f, 20.4f, 14.6f}, 26, 0.7f, {-0.9f, 0, -0.8f}},
  {0.80f, {-7.4f, 25.6f, 3}, {4.8f, 27.6f, 7.6f}, 26, 4, -2, {0.8f, -1.2f, 1.2f}, {2.4f, 0, 1.4f}, {-2.6f, 10, 6}, 0, 0.3f, {-0.4f, -0.6f, -0.7f}},
  {1.00f, {-5.8f, 27, 7}, {5.2f, 28, 8}, 2, 2, 5, {0.2f, -2.0f, 1.2f}, {2.8f, 0, 2}, {-3.4f, 0, 4}, 0, 0.1f, {-0.1f, -0.9f, -0.5f}}}; return fight(k, 6, t); }
static Pose spinkick(float t) { static const FK k[] = { // one whole turn on the ball of the foot, the heel leads
  {0.00f, {-5.6f, 27, 7}, {5.2f, 28, 8}, 0, -20, 8, {0, -3.4f, 0.6f}, {3.0f, 0, 3}, {-3.6f, 0, -3.4f}, 0, 0.1f, {0, -1, -0.5f}},
  {0.18f, {-6, 25, 5}, {6.4f, 25, 4}, -34, -40, 12, {0, -4.4f, 0}, {3.0f, 0, 2.6f}, {-3.6f, 0, -3.4f}, 0, -0.2f, {0.5f, -0.8f, -0.2f}},
  {0.34f, {-10, 24, -2}, {8, 25, 3}, 40, 16, 0, {0.6f, 0.4f, 0.6f}, {1.6f, 1.4f, 0.4f}, {-8, 17, 9}, 20, 0.9f, {-0.8f, 0.1f, -0.7f}},
  {0.74f, {-10, 24, -2}, {8, 25, 3}, 330, 16, -4, {0.6f, 0.8f, 0.6f}, {1.6f, 1.4f, 0.4f}, {-8, 17, 9}, 20, 0.9f, {-0.8f, 0.1f, -0.7f}},
  {1.00f, {-5.8f, 27, 7}, {5.2f, 28, 8}, 362, 4, 7, {0.2f, -2.8f, 1}, {2.8f, 0, 3}, {-3.4f, 0, -2.6f}, 0, 0.1f, {-0.2f, -0.9f, -0.5f}}}; Pose p = fight(k, 5, t); if (t > 0.18f && t < 1) { // hands and feet are given as if the hips did not turn
  const float w = t < 0.34f ? (t - 0.18f) / 0.16f : t > 0.74f ? (1 - t) / 0.26f : 1; M R = rotY(rad(p.pyaw * w)); for (int i = 0; i < 2; i++) { p.arm[i].target = R * p.arm[i].target; p.arm[i].pole = R * p.arm[i].pole; p.foot[i].pos = R * p.foot[i].pos; } } p.hyaw = -p.cyaw * 0.4f; return p; }
static Pose divekick(float t) { Pose p = fallPose(t); p.pelvis = {0, 5, -3}; p.plean = -16; p.hpitch = 20; p.pyaw = -16; p.foot[1] = {{-1.6f, 6.4f, 8.4f}, 24}; p.foot[0] = {{3.2f, 15, 2.6f}, -30}; p.kneeOut = 0.3f; p.arm[1].ik = p.arm[0].ik = true; p.arm[1].target = {-10.5f, 31, -5}; p.arm[1].pole = {-1, 0.4f, -0.4f}; p.arm[0].target = {5.5f, 33, 6}; p.arm[0].pole = {1, -0.6f, -0.3f}; p.scarfDir = {0.05f, 1, -0.45f}; p.scarfAmp = 1.5f; p.hairLift = 1.8f; return p; }

static void noviceBody(Rig& r) { Model& m = r.m; const bool girl = r.girl; const float t = girl ? 0.90f : 1; V *hip = r.hip, *kn = r.kn, *ank = r.ank;
  for (int i = 0; i < 2; i++) { float s = i == 0 ? 1 : -1; V cd = norm(ank[i] - kn[i]); const M& Rf = r.Rf[i];
    if (girl) { m.cone(hip[i], kn[i], 2.8f, 2.2f, SKIN, 1, 1.2f, -0.03f); m.cone(kn[i], ank[i], 2.2f, 2.1f, CREAM, 2, 0.8f); m.cone(mix(kn[i], ank[i], 0.02f), mix(kn[i], ank[i], 0.02f) + cd * 0.7f, 2.6f, 2.55f, SCARF, 0, 0, 0.1f); m.cone(mix(kn[i], ank[i], 0.62f), ank[i], 2.5f, 2.3f, BOOT, 2, 0.8f); m.cone(mix(kn[i], ank[i], 0.58f), mix(kn[i], ank[i], 0.58f) + cd * 0.9f, 2.85f, 2.8f, LEATHER, 0, 0, 0.12f); }
    else { m.cone(hip[i], kn[i], 3.0f, 2.6f, PANTS, 1, 1.2f, 0.02f); m.cone(kn[i], mix(kn[i], ank[i], 0.5f), 2.6f, 2.5f, PANTS, 1, 1.2f, 0.02f); m.cone(mix(kn[i], ank[i], 0.48f), ank[i], 2.75f, 2.35f, BOOT, 2, 0.8f); m.cone(mix(kn[i], ank[i], 0.42f), mix(kn[i], ank[i], 0.42f) + cd * 1.0f, 3.0f, 2.95f, LEATHER, 0, 0, 0.14f); }
    m.cone(ank[i] + Rf * V{0, -0.1f, -0.7f}, ank[i] + Rf * V{0, -0.55f, 3.6f}, 2.2f * t, 1.75f * t, BOOT, 2, 0.8f);
    V out = r.Rp * V{s * (girl ? 1.2f : 0.5f), 0, 0}, th = kn[i] - hip[i]; // the vest ends in a short skirt; hers is wider and longer
    if (r.m.floor && girl) continue; // sitting or falling her skirt is one cloth, see below
    m.cone(r.pp(s * 1.6f, girl ? 1.4f : 0.9f, 0), hip[i] + th * (girl ? 0.72f : 0.42f) + out, girl ? 3.2f : 3.8f, girl ? 4.7f : 4.0f, TUNIC, 3, 2.2f);
    if (girl) m.cone(hip[i] + th * 0.84f + out, hip[i] + th * 0.90f + out, 4.45f, 4.45f, SCARF, 8, 2.2f, -0.04f); }
  if (r.m.floor && girl) { const Net c = saddle::skirt(r, 8.4f, 2.7f, 1.9f); sew(r, c, TUNIC, 3, 1.6f, 0.03f); trim(r, c, SCARF, 1.2f, 0.7f, -0.04f); }
  else if (girl) for (int z = -1; z <= 1; z += 2) { V hem = (r.q.foot[0].pos + r.q.foot[1].pos) * 0.25f + r.P * 0.5f + r.Rp * V{0, -0.9f, z * 1.6f}; if (hem.y > r.P.y - 3.4f) hem.y = r.P.y - 3.4f; m.cone(r.pp(0, 1.4f, z * 0.6f), hem, 3.2f, 4.4f, TUNIC, 3, 2.2f); m.cone(mix(r.P, hem, 1.02f), mix(r.P, hem, 1.12f), 4.3f, 4.3f, SCARF, 8, 2.2f, -0.04f); } // one skirt, not two legs
  for (int s = -1; s <= 1; s += 2) { m.cone(r.pp(s * 1.4f, 1.5f, 0), r.cp(s * (girl ? 1.6f : 1.9f), 1.6f, 0), girl ? 3.0f : 3.6f, girl ? 3.7f : 4.0f, TUNIC, 3, 2.2f); m.cone(r.cp(s * 0.75f, 3.4f, 3.3f), r.pp(s * 0.35f, 4.2f, 3.1f), 1.05f, 0.8f, CREAM, 0, 0, 0.08f); } // the shirt shows between the lapels
  M belt = mul(r.Rp, rotZ(rad(-4))); m.torus(r.pp(0, 2.6f, 0), belt, girl ? 3.7f : 4.2f, 1.1f, 0.88f, LEATHER, 0, 0.05f); m.box(r.pp(0.2f, 2.6f, girl ? 4.2f : 4.7f), belt, {0.8f, 0.6f, 0.25f}, 0.4f, GOLD, 0, 0.1f);
  m.cone(r.cp(-3.6f, 4.4f, 1.6f), r.cp(0.4f, -0.4f, 4.3f), 0.7f, 0.7f, LEATHER, 0, 0, 0.05f); m.cone(r.cp(0.4f, -0.4f, 4.3f), r.pp(4.6f, 2.2f, 1.4f), 0.7f, 0.7f, LEATHER, 0, 0, 0.05f); m.cone(r.cp(-3.6f, 4.4f, -1.6f), r.pp(4.2f, 2.4f, -3.2f), 0.7f, 0.7f, LEATHER, 0, 0, 0.05f); // a satchel on a strap: everything a beginner owns
  m.box(r.pp(5.9f, -0.6f, -1.2f), mul(r.Rp, rotZ(rad(8))), {0.8f, 1.9f, 2.3f}, 0.8f, LEATHER, 0, 0.08f); m.box(r.pp(7.2f, 0.2f, -1.2f), mul(r.Rp, rotZ(rad(8))), {0.2f, 0.5f, 0.5f}, 0.4f, GOLD, 0, 0.1f);
  for (int i = 0; i < 2; i++) { const float k = girl ? 0.9f : 1; V S = r.S[i], E = r.E[i], W = r.W[i]; m.cone(S, mix(S, E, 0.72f), 2.6f * k, 2.7f * k, CREAM, 4 + i, 0.8f, 0.02f); m.cone(mix(S, E, 0.60f), E, 1.95f * k, 1.85f * k, SKIN, 0, 0, 0); m.cone(E, W, 1.85f * k, 1.8f * k, SKIN, 0, 0, 0.02f); m.cone(mix(E, W, 0.55f), mix(E, W, 0.85f), 2.1f * k, 2.1f * k, LEATHER, 0, 0, 0.05f); m.cone(W, r.palm[i], 1.9f * k, 1.7f * k, SKIN, 0, 0, 0.04f); }
  m.torus(r.np(0, -0.5f, 0.2f), mul(r.Rc, rotX(rad(14))), 3.4f, 1.25f, 0.98f, SCARF, 0, 0.03f); m.cone(r.np(0, -1.8f, 4.0f), r.np(0.4f, -4.4f, 4.8f), 1.5f, 0.5f, SCARF, 0, 0, 0.06f); r.head(); }

/** the player's own hair, as bake_novice.cpp has it; flat = what still shows under a hat */
static void ownHair(Rig& r, bool girl, bool flat) { nv::Body b; b.m = r.m; b.H = r.H; b.Rh = r.Rh; nv::hair(b, r.q, girl, flat); r.m = b.m; }
static void hisHair(Rig& r) { ownHair(r, false, false); }
static void herHair(Rig& r) { ownHair(r, true, false); }
static void hisFlat(Rig& r) { ownHair(r, false, true); }
static void herFlat(Rig& r) { ownHair(r, true, true); }

static void fists(Rig& r, int k) { Model& m = r.m; r.mid = mix(r.palm[0], r.palm[1], 0.5f); if (r.icon) { r.palm[0] = {5.6f, 27, 2}; r.palm[1] = {-6, 26, 0}; for (int i = 0; i < 2; i++) { V d = norm(V{i ? 0.25f : -0.1f, 1, 0.35f}); r.hd[i] = d; r.W[i] = r.palm[i] - d * 0.9f; r.E[i] = r.W[i] - d * 9.5f; m.cone(r.E[i] + d * 1.0f, r.W[i], 2.0f, 2.0f, k ? LEATHER : CREAM, 0, 0, -0.1f); } }
  for (int i = 0; i < 2; i++) { V E = r.E[i], W = r.W[i], g = r.palm[i], d = r.hd[i]; V side = norm(cross(d, fabsf(d.y) > 0.92f ? V{0, 0, 1} : V{0, 1, 0})), up = norm(cross(side, d)); M B{side, d, up};
    if (k == 0) { m.cone(mix(E, W, 0.42f), W, 2.25f, 2.2f, CREAM, 0, 0, 0.05f); for (int j = 0; j < 3; j++) m.torus(mix(E, W, 0.50f + j * 0.2f), mul(B, rotZ(rad(j & 1 ? 12 : -12))), 2.15f, 0.4f, 1, CREAM, 0, -0.16f); m.cone(W, g + d * 0.5f, 2.2f, 2.0f, CREAM, 0, 0, 0.10f); if (!i) m.cone(W, W + norm(r.wind + V{0, -0.6f, 0}) * 4.2f, 0.7f, 0.5f, CREAM, 0, 0, 0.05f); }
    if (k == 1) { m.cone(mix(E, W, 0.36f), W, 2.35f, 2.3f, LEATHER, 0, 0, 0.02f); m.cone(mix(E, W, 0.42f), mix(E, W, 0.50f), 2.6f, 2.6f, STEEL, 0, 0, 0.04f); m.cone(W, g + d * 0.4f, 2.3f, 2.2f, LEATHER, 0, 0, 0.08f); m.torus(g + d * 1.0f, B, 1.6f, 1.05f, 1, STEEL, 0, 0.10f); for (int j = -1; j <= 1; j++) m.cone(g + d * 1.6f + side * (j * 1.3f), g + d * 3.6f + side * (j * 1.6f), 0.75f, 0.35f, STEEL, 0, 0, 0.16f); }
    if (k == 2) { m.cone(mix(E, W, 0.30f), W, 2.4f, 2.5f, GOLD, 0, 0, 0.02f); m.cone(mix(E, W, 0.24f), mix(E, W, 0.34f), 2.85f, 2.8f, PLATE, 0, 0, 0.08f); m.cone(W, g + d * 0.6f, 2.6f, 2.5f, PLATE, 0, 0, 0.10f); m.ell(g + up * 1.7f, B, {1.3f, 1.6f, 1.0f}, SLIME, 0, 0, 0.16f); m.cone(g + d * 1.0f - side * 1.4f, g + d * 4.8f - side * 2.0f, 1.2f, 0.3f, SLIME, 0, 0, 0.16f); m.cone(g + d * 1.2f, g + d * 6.0f, 1.35f, 0.3f, SLIME, 0, 0, 0.2f); m.cone(g + d * 1.0f + side * 1.4f, g + d * 4.8f + side * 2.0f, 1.2f, 0.3f, SLIME, 0, 0, 0.14f); } } }

static Enlist novices([] {
  palette("novice", {{HAIR, {0x4a2a26, 0x7a4632, 0xa96a3e, 0xd39a58, 0xf6cf8c}}, {TUNIC, {0x7a5a4c, 0xb08c68, 0xdcc094, 0xf4e4c0, 0xfffae6}}, {CREAM, {0x8a7c82, 0xbcb2ba, 0xe2dcde, 0xfaf6f2, 0xffffff}}, {SCARF, {0x7a2a1c, 0xb4472a, 0xe4743a, 0xfaa45a, 0xffd49a}}, {PANTS, {0x23284a, 0x38446c, 0x546690, 0x7c90b4, 0xaebcd6}}, {BOOT, {0x2c1820, 0x522e2a, 0x7c4a34, 0xa87048, 0xd29e6c}}});
  palette("arm_wrap", {{CREAM, {0x7c5648, 0xb48a6c, 0xe0c49c, 0xf8ecd0, 0xffffff}}}); palette("arm_knuckle", {{LEATHER, {0x2c1a20, 0x4e2e2a, 0x76462f, 0xa06a40, 0xcc9864}}}); palette("arm_crystal", {{PLATE, {0x1c2148, 0x33407a, 0x5266a8, 0x86a0d4, 0xd0e2fa}}, {SLIME, {0x2458b0, 0x3c96e4, 0x78d2fa, 0xc4f4ff, 0xffffff}}});
  ART[NOVICE].body = noviceBody; ART[NOVICE].arm = fists; ART[NOVICE].arms = {"wrap", "knuckle", "crystal"}; });
