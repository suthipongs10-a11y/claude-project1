// The traveller every player starts as, man or woman, in layers: body, hair, hats, weapons.
// Same skeleton, light and pixel rules as the hero (bake_hero.cpp). One hat or weapon sheet fits every body.
//
//   g++ -O3 -march=native -ffast-math -std=c++17 -pthread bake_novice.cpp -o bake_novice
//   ./bake_novice <outdir> [sheet[,sheet]] [frames of idle only]      -> <sheet>.pam and <sheet>.json
#define BAKE_NO_MAIN
#include "bake_hero.cpp"
enum { CLOTH, STRAW, CROWN, CAP, WOLF, DRAGON, WOOD, AXE, STAFF, ICE, NPAL };
struct Swap { int mat; uint32_t c[5]; };
static uint32_t PAL[NPAL][NMAT][5];
static void palette(int look, std::initializer_list<Swap> s) { memcpy(PAL[look], RAMP, sizeof(RAMP)); for (auto& q : s) memcpy(PAL[look][q.mat], q.c, sizeof(q.c)); }
static void palettes() {
  for (int i = 0; i < NPAL; i++) palette(i, {});
  // undyed linen, an orange kerchief, slate trousers: a plain start, so that a class looks like an achievement
  palette(CLOTH, {{HAIR, {0x4a2a26, 0x7a4632, 0xa96a3e, 0xd39a58, 0xf6cf8c}}, {TUNIC, {0x7a5a4c, 0xb08c68, 0xdcc094, 0xf4e4c0, 0xfffae6}}, {CREAM, {0x8a7a8c, 0xbcb2ba, 0xe2dcde, 0xfaf6f2, 0xffffff}}, {SCARF, {0x7a2a1c, 0xb4472a, 0xe4743a, 0xfaa45a, 0xffd49a}}, {PANTS, {0x23284a, 0x38446c, 0x546690, 0x7c90b4, 0xaebcd6}}, {BOOT, {0x2c1820, 0x522e2a, 0x7c4a34, 0xa87048, 0xd29e6c}}});
  palette(STRAW, {{HORN, {0x6e4a24, 0xa87a34, 0xdcb050, 0xf8da80, 0xfff6c4}}, {RAG, {0x5c1420, 0x96242c, 0xd0443c, 0xf27c56, 0xffba8e}}});
  palette(CAP, {{SCARF, {0x5a1226, 0x9a1f30, 0xd43c3a, 0xf4705a, 0xffb492}}});
  palette(WOLF, {{HAIR, {0x4e5a80, 0x8094b8, 0xb4c6de, 0xe2eef8, 0xffffff}}, {RAG, {0x7a3c5c, 0xb4607c, 0xe08ca0, 0xf8bcc4, 0xffe4e4}}});
  palette(DRAGON, {{HORN, {0x2a1018, 0x561c1e, 0x8c3024, 0xc6582c, 0xf49a4a}}, {SLIME, {0x9a2c10, 0xdc5a18, 0xff9430, 0xffc860, 0xfff2b0}}});
  palette(WOOD, {{HORN, {0x4a2c1c, 0x7a4e2a, 0xb07c42, 0xdaac68, 0xf8dca4}}});
  palette(AXE, {{HORN, {0x3c241a, 0x653f26, 0x91603a, 0xbd8a56, 0xe2b886}}});
  palette(STAFF, {{HORN, {0x3a2620, 0x5e402e, 0x8a6244, 0xb68c62, 0xe0bc90}}, {SLIME, {0x1c4a6e, 0x2a86b4, 0x4cc8e0, 0x9af0f2, 0xffffff}}});
  palette(ICE, {{SLIME, {0x2c5c9c, 0x4c9cd8, 0x86d2f4, 0xc8f2fe, 0xffffff}}});
}
static M basis(V up) { V z = fabsf(up.z) > 0.92f ? V{0, 1, 0} : V{0, 0, 1}; V x = norm(cross(up, z)); return {x, up, cross(x, up)}; }
struct Body { Model m; V H, N, C, P, palm, hd; M Rh, Rc, Rp; };

static Body build(const Pose& q, bool girl) {
  Body o; Model& m = o.m; m.closed = q.closed; m.pal = PAL[CLOTH];
  V P = V{0, 16.6f, 0} + q.pelvis; M Rp = mul(rotY(rad(q.pyaw)), mul(rotX(rad(q.plean)), rotZ(rad(q.proll)))), Rc = mul(rotY(rad(q.pyaw + q.cyaw)), mul(rotX(rad(q.plean + q.clean)), rotZ(rad(q.proll + q.croll))));
  V C = P + Rc * V{0, 7.6f, 0}, N = C + Rc * V{0, 5.2f, 0}; M Rh = mul(rotY(rad(q.pyaw + q.cyaw + q.hyaw)), mul(rotX(rad((q.plean + q.clean) * 0.35f + q.hpitch)), rotZ(rad(q.hroll)))); V H = N + Rh * V{0, 7.6f, 0.7f};
  m.headM = Rh; m.headP = H; m.chestM = Rc; m.chestP = C; o.H = H; o.N = N; o.C = C; o.P = P; o.Rh = Rh; o.Rc = Rc; o.Rp = Rp;
  const float t = girl ? 0.90f : 1;
  for (int i = 0; i < 2; i++) { float s = i == 0 ? 1 : -1; V hip = P + Rp * V{s * 2.7f, -0.6f, 0}, ank = q.foot[i].pos, pole = norm(rotY(rad(q.pyaw)) * V{s * q.kneeOut, 0.05f, 1}), kn = ik(hip, ank, 6.9f, 7.4f, pole); M Rf = mul(rotY(rad(q.pyaw * 0.4f + s * 7)), rotX(rad(-q.foot[i].pitch))); V cd = norm(ank - kn);
    if (girl) { m.cone(hip, kn, 2.8f, 2.2f, SKIN, 1, 1.2f, -0.03f); m.cone(kn, ank, 2.2f, 2.1f, CREAM, 2, 0.8f); m.cone(mix(kn, ank, 0.02f), mix(kn, ank, 0.02f) + cd * 0.7f, 2.6f, 2.55f, SCARF, 0, 0, 0.1f); m.cone(mix(kn, ank, 0.62f), ank, 2.5f, 2.3f, BOOT, 2, 0.8f); m.cone(mix(kn, ank, 0.58f), mix(kn, ank, 0.58f) + cd * 0.9f, 2.85f, 2.8f, LEATHER, 0, 0, 0.12f); }
    else { m.cone(hip, kn, 3.0f, 2.6f, PANTS, 1, 1.2f, 0.02f); m.cone(kn, mix(kn, ank, 0.5f), 2.6f, 2.5f, PANTS, 1, 1.2f, 0.02f); m.cone(mix(kn, ank, 0.48f), ank, 2.75f, 2.35f, BOOT, 2, 0.8f); m.cone(mix(kn, ank, 0.42f), mix(kn, ank, 0.42f) + cd * 1.0f, 3.0f, 2.95f, LEATHER, 0, 0, 0.14f); }
    m.cone(ank + Rf * V{0, -0.1f, -0.7f}, ank + Rf * V{0, -0.55f, 3.6f}, 2.2f * t, 1.75f * t, BOOT, 2, 0.8f);
    V out = Rp * V{s * (girl ? 1.2f : 0.5f), 0, 0}; // the vest ends in a short skirt; hers is wider and longer
    m.cone(P + Rp * V{s * 1.6f, girl ? 1.4f : 0.9f, 0}, hip + (kn - hip) * (girl ? 0.72f : 0.42f) + out, girl ? 3.2f : 3.8f, girl ? 4.7f : 4.0f, TUNIC, 3, 2.2f);
    if (girl) m.cone(hip + (kn - hip) * 0.84f + out, hip + (kn - hip) * 0.90f + out, 4.45f, 4.45f, SCARF, 8, 2.2f, -0.04f); }
  if (girl) for (int z = -1; z <= 1; z += 2) { V hem = (q.foot[0].pos + q.foot[1].pos) * 0.25f + P * 0.5f + Rp * V{0, -0.9f, z * 1.6f}; m.cone(P + Rp * V{0, 1.4f, z * 0.6f}, hem, 3.2f, 4.4f, TUNIC, 3, 2.2f); m.cone(mix(P, hem, 1.02f), mix(P, hem, 1.12f), 4.3f, 4.3f, SCARF, 8, 2.2f, -0.04f); } // one skirt, not two legs
  for (int s = -1; s <= 1; s += 2) { m.cone(P + Rp * V{s * 1.4f, 1.5f, 0}, C + Rc * V{s * (girl ? 1.6f : 1.9f), 1.6f, 0}, girl ? 3.0f : 3.6f, girl ? 3.7f : 4.0f, TUNIC, 3, 2.2f);
    m.cone(C + Rc * V{s * 0.75f, 3.4f, 3.3f}, P + Rp * V{s * 0.35f, 4.2f, 3.1f}, 1.05f, 0.8f, CREAM, 0, 0, 0.08f); } // the shirt shows between the lapels
  M belt = mul(Rp, rotZ(rad(-4))); m.torus(P + Rp * V{0, 2.6f, 0}, belt, girl ? 3.7f : 4.2f, 1.1f, 0.88f, LEATHER, 0, 0.05f); m.box(P + Rp * V{0.2f, 2.6f, girl ? 4.2f : 4.7f}, belt, {0.8f, 0.6f, 0.25f}, 0.4f, GOLD, 0, 0.1f);
  // a satchel on a strap: everything a beginner owns
  m.cone(C + Rc * V{-3.6f, 4.4f, 1.6f}, C + Rc * V{0.4f, -0.4f, 4.3f}, 0.7f, 0.7f, LEATHER, 0, 0, 0.05f); m.cone(C + Rc * V{0.4f, -0.4f, 4.3f}, P + Rp * V{4.6f, 2.2f, 1.4f}, 0.7f, 0.7f, LEATHER, 0, 0, 0.05f); m.cone(C + Rc * V{-3.6f, 4.4f, -1.6f}, P + Rp * V{4.2f, 2.4f, -3.2f}, 0.7f, 0.7f, LEATHER, 0, 0, 0.05f);
  m.box(P + Rp * V{5.9f, -0.6f, -1.2f}, mul(Rp, rotZ(rad(8))), {0.8f, 1.9f, 2.3f}, 0.8f, LEATHER, 0, 0.08f); m.box(P + Rp * V{7.2f, 0.2f, -1.2f}, mul(Rp, rotZ(rad(8))), {0.2f, 0.5f, 0.5f}, 0.4f, GOLD, 0, 0.1f);
  for (int i = 0; i < 2; i++) { float s = i == 0 ? 1 : -1; const Limb& a = q.arm[i]; V S = C + Rc * V{s * (girl ? 5.2f : 5.7f), 3.0f, 0}, E, W;
    if (a.ik) { W = a.target; E = ik(S, W, 5.8f, 5.9f, a.pole); } else { M R = mul(Rc, mul(rotZ(rad(s * a.abduct)), rotX(rad(-a.swing)))); E = S + R * V{0, -5.8f, 0}; W = E + mul(R, rotX(rad(-a.bend))) * V{0, -5.9f, 0}; }
    const float k = girl ? 0.9f : 1; V hd = norm(W - E); m.cone(S, mix(S, E, 0.72f), 2.6f * k, 2.7f * k, CREAM, 4 + i, 0.8f, 0.02f); m.cone(mix(S, E, 0.60f), E, 1.95f * k, 1.85f * k, SKIN, 0, 0, 0); m.cone(E, W, 1.85f * k, 1.8f * k, SKIN, 0, 0, 0.02f); m.cone(mix(E, W, 0.55f), mix(E, W, 0.85f), 2.1f * k, 2.1f * k, LEATHER, 0, 0, 0.05f); m.cone(W, W + hd * 0.9f, 1.9f * k, 1.7f * k, SKIN, 0, 0, 0.04f);
    if (i) { o.palm = W + hd * 0.9f; o.hd = hd; } }
  m.torus(N + Rc * V{0, -0.5f, 0.2f}, mul(Rc, rotX(rad(14))), 3.4f, 1.25f, 0.98f, SCARF, 0, 0.03f); m.cone(N + Rc * V{0, -1.8f, 4.0f}, N + Rc * V{0.4f, -4.4f, 4.8f}, 1.5f, 0.5f, SCARF, 0, 0, 0.06f);
  m.ell(H, Rh, {7.1f, 6.9f, 6.7f}, SKIN, 6, 1.6f, 0.05f); m.ell(H + Rh * V{0, -3.2f, 1.6f}, Rh, {girl ? 4.3f : 4.6f, girl ? 3.4f : 3.6f, 4.6f}, SKIN, 6, 1.6f, 0.05f);
  for (int s = -1; s <= 1; s += 2) m.ell(H + Rh * V{s * 7.0f, -1.4f, 0.2f}, Rh, {1.1f, 1.8f, 1.4f}, SKIN, 0, 0, -0.04f); m.cone(N + Rc * V{0, -0.5f, 0}, H + Rh * V{0, -4, 0}, 2.4f, 2.4f, SKIN, 0, 0, -0.1f);
  return o; }

static void hair(Body& o, const Pose& q, bool girl, bool flat) { // flat = what still shows under a hat
  Model& m = o.m; const M& Rh = o.Rh; auto hp = [&](float x, float y, float z) { return o.H + Rh * V{x, y, z}; }; const float hb = q.hairBack, hl = q.hairLift, hw = sinf(q.hairPhase * 2 * PI) * 0.5f; struct T { float x, y, z, tx, ty, tz, r, b; }; int idx = 0;
  auto tuft = [&](std::initializer_list<T> l) { for (const T& t : l) { float k = t.tz < -4 ? 1.f : 0.35f; m.cone(hp(t.x, t.y, t.z), hp(t.tx + hw * k * (idx % 2 ? 1 : 0.6f), t.ty + hl * k * 3.0f, t.tz - hb * k * 2.2f), t.r, 0.35f, HAIR, 0, 0, t.b); idx++; } };
  m.ell(hp(0, 2.1f, -1.8f), Rh, {7.8f, 6.9f, 7.0f}, HAIR, 7, 1.0f); m.ell(hp(0, -1.4f, -3.4f), Rh, {7.2f, girl ? 6.4f : 5.4f, 4.9f}, HAIR, 7, 1.0f, -0.08f);
  if (girl) { // swept fringe, long side locks, a high ponytail with a ribbon
    tuft({{2.4f, 7.2f, 2.8f, -5.6f, 2.0f, 6.6f, 2.3f, 0.04f}, {2.6f, 7.4f, 2.8f, -1.6f, 2.6f, 7.8f, 2.1f, 0.12f}, {3.0f, 7.2f, 2.6f, 2.6f, 3.0f, 7.7f, 1.9f, -0.02f}, {3.4f, 7.0f, 2.2f, 6.6f, 1.6f, 5.6f, 2.2f, 0.04f}, {-6.9f, 2.6f, 1.0f, -7.8f, -9.0f, 2.8f, 1.9f, 0.05f}, {6.9f, 2.6f, 1.0f, 7.8f, -9.0f, 2.8f, 1.9f, -0.02f}, {-3.6f, -3.6f, -6.0f, -4.6f, -8.2f, -6.4f, 2.4f, -0.05f}, {3.6f, -3.6f, -6.0f, 4.6f, -8.2f, -6.4f, 2.4f, -0.08f}, {0, -4.0f, -6.6f, 0, -8.8f, -7.0f, 2.4f, -0.02f}});
    if (!flat) tuft({{-1.0f, 7.6f, -0.6f, -4.8f, 9.2f, -4.0f, 2.4f, 0.06f}});
    V a = hp(0, flat ? 0.6f : 4.6f, -8.0f), wind = rotY(rad(q.pyaw * 0.5f)) * q.scarfDir, dir = norm(mix(V{0, -1, -0.34f}, wind, 0.45f)); m.ell(a, Rh, {2.4f, 2.0f, 1.8f}, SCARF, 0, 0, 0.12f); for (int s = -1; s <= 1; s += 2) m.cone(a, a + Rh * V{s * 3.6f, 1.6f, -1.2f}, 0.9f, 1.4f, SCARF, 0, 0, 0.1f);
    V p = a + Rh * V{0, -0.2f, -1.6f}; for (int i = 0; i < 6; i++) { float u = (i + 1) / 6.f, w = sinf(q.scarfPhase * 2 * PI - i * 0.8f) * q.scarfAmp * 0.35f * u; V n = p + norm(dir + V{w * 0.5f, 0, -0.30f * (1 - u)}) * 2.7f; m.cone(p, n, mixf(1.9f, 2.7f, sinf(PI * (i / 6.f))), mixf(1.9f, 2.7f, sinf(PI * u)) - (i == 5 ? 1.4f : 0), HAIR, 0, 0, (i & 1) ? 0.05f : -0.03f); p = n; } }
  else { // short and never combed
    tuft({{-1.8f, 7.2f, 2.8f, -6.2f, 2.6f, 6.2f, 2.2f, 0.02f}, {-0.6f, 7.6f, 3.0f, -3.0f, 2.2f, 7.6f, 2.1f, 0.10f}, {1.0f, 7.6f, 3.0f, 0.8f, 3.2f, 8.0f, 2.0f, -0.04f}, {2.6f, 7.2f, 2.6f, 5.4f, 2.4f, 6.4f, 2.2f, 0.06f}, {-6.9f, 2.4f, 0.2f, -7.6f, -3.4f, 1.6f, 1.7f, 0.02f}, {6.9f, 2.4f, 0.2f, 7.6f, -3.4f, 1.6f, 1.7f, -0.02f}, {-4.6f, 0.0f, -5.0f, -7.0f, -5.4f, -5.6f, 2.5f, -0.04f}, {4.6f, 0.0f, -5.0f, 7.0f, -5.4f, -5.6f, 2.5f, -0.07f}, {-1.8f, -1.6f, -6.6f, -2.8f, -7.2f, -7.2f, 2.5f, 0.05f}, {1.8f, -1.6f, -6.6f, 2.8f, -7.2f, -7.2f, 2.5f, -0.02f}});
    if (!flat) tuft({{-6.2f, 3.6f, -3.0f, -9.8f, 1.6f, -4.4f, 2.4f, 0.03f}, {6.2f, 3.6f, -3.0f, 9.8f, 1.6f, -4.4f, 2.4f, -0.03f}, {-3.0f, 6.4f, -1.6f, -6.6f, 9.4f, -3.4f, 2.7f, 0.05f}, {2.8f, 6.8f, -1.4f, 6.4f, 9.6f, -3.6f, 2.7f, 0}, {0, 7.4f, -0.4f, 1.6f, 11.6f, 0.6f, 2.3f, 0.10f}, {-0.6f, 7.2f, -2.0f, -2.6f, 10.8f, -5.6f, 2.7f, 0.04f}, {0, 4.0f, -6.2f, 0.4f, 5.6f, -10.2f, 2.8f, 0}, {4.0f, 3.4f, -5.4f, 6.8f, 3.4f, -8.8f, 2.4f, -0.05f}, {-4.0f, 3.4f, -5.4f, -6.8f, 3.4f, -8.8f, 2.4f, 0.02f}}); } }

static void hat(Body& o, const Pose& q, int k) {
  Model& m = o.m; const M& Rh = o.Rh; auto hp = [&](float x, float y, float z) { return o.H + Rh * V{x, y, z}; };
  if (k == STRAW) { M Rt = mul(Rh, rotX(rad(-9))); V b = hp(0, 4.6f, -1.2f); m.ell(b, Rt, {13.4f, 1.2f, 12.8f}, HORN, 10, 1.6f, 0.02f); m.ell(b + Rt * V{0, 2.6f, 0}, Rt, {7.9f, 5.8f, 7.6f}, HORN, 10, 1.6f, 0.04f); m.torus(b + Rt * V{0, 1.9f, 0}, Rt, 7.6f, 1.15f, 0.97f, RAG, 0, 0.05f); m.torus(b + Rt * V{0, 0.1f, 0}, Rt, 12.6f, 0.7f, 0.955f, HORN, 0, -0.16f); m.torus(b + Rt * V{0, 0.7f, 0}, Rt, 10.0f, 0.5f, 0.955f, HORN, 0, -0.10f); }
  if (k == CROWN) { M Rt = mul(Rh, rotX(rad(-8))); V b = hp(0, 6.4f, -1.3f); m.torus(b, Rt, 6.4f, 1.25f, 0.96f, GOLD, 0, 0.04f); m.torus(b + Rt * V{0, 1.5f, 0}, Rt, 6.5f, 0.8f, 0.96f, GOLD, 0, 0.10f); for (int i = 0; i < 6; i++) { float a = i * PI / 3; V d{sinf(a) * 6.5f, 0, cosf(a) * 6.2f}; m.cone(b + Rt * (d + V{0, 1.4f, 0}), b + Rt * (d * 1.10f + V{0, 6.0f, 0}), 1.8f, 0.7f, GOLD, 0, 0, 0.05f); m.ell(b + Rt * (d * 1.12f + V{0, 7.0f, 0}), Rt, {1.25f, 1.25f, 1.25f}, i ? GOLD : SLIME, 0, 0, 0.12f); } m.ell(b + Rt * V{0, 0.4f, 6.6f}, Rt, {1.9f, 1.9f, 1.1f}, SLIME, 0, 0, 0.1f); m.ell(b + Rt * V{0, 1.4f, 0}, Rt, {5.6f, 3.4f, 5.4f}, SLIME, 0, 0, -0.04f); }
  if (k == CAP) { M Rt = mul(Rh, rotX(rad(-8))); V b = hp(0, 4.8f, -1.4f); m.ell(b + Rt * V{0, 1.6f, 0}, Rt, {12.4f, 7.6f, 11.8f}, SCARF, 10, 1.0f, 0.02f); m.ell(b + Rt * V{0, -0.6f, 0}, Rt, {11.6f, 1.6f, 11.0f}, CREAM, 0, 0, -0.08f); static const float d[][4] = {{0.2f, 0.62f, 2.5f, 0}, {1.35f, 0.42f, 2.0f, 0}, {2.5f, 0.66f, 2.4f, 0}, {3.7f, 0.46f, 2.1f, 0}, {4.9f, 0.60f, 2.3f, 0}, {5.75f, 0.30f, 1.5f, 0}, {0.8f, 1.25f, 1.9f, 0}, {3.2f, 1.30f, 1.8f, 0}}; for (auto& e : d) { V n{sinf(e[0]) * cosf(e[1]), sinf(e[1]), cosf(e[0]) * cosf(e[1])}; m.ell(b + Rt * V{n.x * 11.9f, 1.6f + n.y * 7.2f, n.z * 11.3f}, mul(Rt, basis(n)), {e[2], 0.8f, e[2]}, CREAM, 0, 0, 0.10f); } }
  if (k == WOLF) { for (int s = -1; s <= 1; s += 2) { V a = hp(s * 4.4f, 6.6f, -0.8f), t = hp(s * 7.6f, 15.4f, -2.0f - q.hairBack * 1.2f); m.cone(a, t, 3.3f, 0.5f, HAIR, 11 + (s > 0), 0.6f, 0.03f); m.cone(a + Rh * V{s * 0.2f, 1.2f, 2.0f}, mix(a, t, 0.72f) + Rh * V{0, 0, 1.0f}, 1.7f, 0.4f, RAG, 0, 0, 0.10f); m.cone(a + Rh * V{s * 1.8f, -0.8f, 0.6f}, a + Rh * V{s * 4.4f, -2.6f, 0.4f}, 1.7f, 0.6f, HAIR, 0, 0, 0.08f); } m.torus(hp(0, 3.4f, -1.8f), mul(Rh, rotX(rad(90))), 7.7f, 0.8f, 1, HAIR, 0, -0.05f); }
  if (k == DRAGON) { for (int s = -1; s <= 1; s += 2) { V a = hp(s * 5.6f, 5.0f, 0.4f), b = hp(s * 9.8f, 9.0f, -2.6f), c = hp(s * 11.4f, 14.6f, -5.4f), d = hp(s * 9.6f, 19.2f, -5.0f); m.cone(a, b, 2.7f, 2.2f, HORN); m.cone(b, c, 2.2f, 1.5f, HORN, 0, 0, 0.04f); m.cone(c, d, 1.5f, 0.3f, SLIME, 0, 0, 0.10f); m.torus(mix(a, b, 0.30f), basis(norm(b - a)), 2.4f, 0.6f, 1, GOLD, 0, 0.10f); m.torus(mix(b, c, 0.25f), basis(norm(c - b)), 1.95f, 0.45f, 1, HORN, 0, -0.2f); m.torus(mix(b, c, 0.70f), basis(norm(c - b)), 1.65f, 0.4f, 1, HORN, 0, -0.2f); }
    m.torus(hp(0, 4.2f, -1.6f), mul(Rh, rotX(rad(-14))), 7.7f, 0.85f, 0.93f, LEATHER, 0, 0.04f); m.ell(hp(0, 6.0f, 5.9f), Rh, {1.7f, 2.1f, 1.0f}, SLIME, 0, 0, 0.12f); } }

static void weapon(Body& o, const Pose& q, int k, bool side = false) { // side: the axe shows its edge, for the bag
  Model& m = o.m; V g = o.palm, d = norm(q.swordDir); if (q.sword < 0.5f) d = k == STAFF ? norm(V{-0.12f, 1, 0.10f}) : k == AXE ? norm(V{-0.30f, 0.42f, 0.86f}) : norm(V{-0.24f, -0.34f, 0.9f}); // 0 = carried
  V sd = norm(cross(d, fabsf(d.y) > 0.92f ? V{0, 0, 1} : V{0, 1, 0})); M B{sd, d, cross(sd, d)};
  if (k == WOOD) { m.cone(g - d * 2.6f, g + d * 1.8f, 0.9f, 0.9f, LEATHER); m.cone(g + d * 2.2f - sd * 2.3f, g + d * 2.2f + sd * 2.3f, 0.9f, 0.9f, HORN, 0, 0, -0.08f); m.cone(g + d * 3.0f, g + d * 16.0f, 1.55f, 1.45f, HORN, 0, 0, 0.04f); m.cone(g + d * 16.0f, g + d * 18.6f, 1.45f, 0.5f, HORN, 0, 0, 0.08f); }
  if (k == ICE) { m.cone(g - d * 2.8f, g + d * 1.8f, 0.85f, 0.85f, PANTS); m.ell(g - d * 3.6f, B, {1.2f, 1.2f, 1.2f}, SLIME, 0, 0, 0.1f); for (int s = -1; s <= 1; s += 2) { m.cone(g + d * 2.4f, g + d * 4.4f + sd * (s * 4.4f), 1.3f, 0.4f, STEEL, 0, 0, 0.1f); m.cone(g + d * 6.0f, g + d * 9.0f + sd * (s * 2.8f), 1.1f, 0.3f, SLIME, 0, 0, 0.06f); } m.cone(g + d * 3.0f, g + d * 17.0f, 1.7f, 1.5f, SLIME, 0, 0, 0.12f); m.cone(g + d * 17.0f, g + d * 23.0f, 1.5f, 0.25f, SLIME, 0, 0, 0.18f); }
  if (k == AXE) { m.cone(g - d * 5.0f, g + d * 13.6f, 0.95f, 0.95f, HORN); V a = g + d * 11.0f; V e = norm(cross(d, o.Rc.x)); if (e.y > 0) e = e * -1.f; if (q.sword >= 0.5f) e = norm(cross(V{0, 1, 0}, d)); if (side) e = {d.y, -d.x, 0}; m.cone(a, a + e * 2.6f, 1.5f, 1.8f, STEEL); m.cone(a + e * 3.8f - d * 2.6f, a + e * 3.8f + d * 2.6f, 1.45f, 1.45f, STEEL, 0, 0, 0.05f); m.cone(a + e * 5.6f - d * 4.0f, a + e * 5.6f + d * 4.0f, 0.75f, 0.75f, STEEL, 0, 0, 0.22f); m.cone(a, a - e * 2.4f, 1.3f, 0.9f, STEEL, 0, 0, -0.05f); }
  if (k == STAFF) { m.cone(g - d * 13.0f, g + d * 11.0f, 0.9f, 1.0f, HORN); V t = g + d * 11.0f; V p = t; for (int i = 0; i < 6; i++) { float a = -PI / 2 + i * PI * 1.45f / 5; V n = t + d * (4.2f + 4.0f * sinf(a)) + sd * (4.0f * cosf(a)); m.cone(p, n, 1.15f - i * 0.08f, 1.07f - i * 0.08f, HORN, 0, 0, 0.03f * (i & 1)); p = n; } m.ell(t + d * 4.6f, B, {2.0f, 2.7f, 2.0f}, SLIME, 0, 0, 0.14f); m.ell(g + d * 6.4f + sd * 1.2f, B, {0.9f, 1.5f, 0.6f}, LEAF, 0, 0, 0.1f); } }

static Pose stand(float t, bool closed) { Pose p = idlePose(t, closed); p.arm[1].bend = 36; p.arm[1].swing += 4; return p; }
int main(int argc, char** argv) {
  palettes(); const std::string out = argc > 1 ? argv[1] : ".", which = argc > 2 ? "," + std::string(argv[2]) + "," : ""; const bool quick = argc > 3;
  struct Sheet { const char* n; int kind; bool girl; int k; }; // kind 0 body, 1 hair, 2 hair under a hat, 3 hat, 4 weapon, 5 pictures for the bag
  static const Sheet S[] = {{"body_m", 0, false, 0}, {"body_f", 0, true, 0}, {"hair_m", 1, false, 0}, {"hair_f", 1, true, 0}, {"flat_m", 2, false, 0}, {"flat_f", 2, true, 0}, {"hat_straw", 3, false, STRAW}, {"hat_crown", 3, false, CROWN}, {"hat_cap", 3, false, CAP}, {"hat_wolf", 3, false, WOLF}, {"hat_dragon", 3, false, DRAGON}, {"arm_wood", 4, false, WOOD}, {"arm_axe", 4, false, AXE}, {"arm_staff", 4, false, STAFF}, {"arm_ice", 4, false, ICE}, {"icons", 5, false, 0}};
  vector<Anim> an = {{"idle", 8, 7, true, [](float t) { return stand(t, false); }}, {"walk", 12, 14, true, walkPose}, {"slash", 9, 20, false, slashA}, {"blink", 8, 7, true, [](float t) { return stand(t, true); }}}; if (quick) an = {{"idle", 1, 1, true, an[0].pose}, {"slash", 2, 1, false, [](float t) { return slashA(0.2f + 0.3f * t); }}};
  const int W = 80, H = 80, BASE = 68, cols = quick ? 8 : 32;
  for (const Sheet& s : S) { if (!which.empty() && which != ",all," && which.find("," + std::string(s.n) + ",") == std::string::npos) continue; if (s.kind == 5) { static const int L[] = {STRAW, CROWN, CAP, WOLF, DRAGON, WOOD, AXE, STAFF, ICE}; Img o(9 * W, H); for (int i = 0; i < 9; i++) { Body b; Pose p; p.sword = 1; p.swordDir = L[i] == STAFF ? V{0.20f, 1, 0.1f} : V{0.62f, 0.78f, 0.1f}; const M I{{1, 0, 0}, {0, 1, 0}, {0, 0, 1}}; b.Rh = b.Rc = b.Rp = I; b.H = {0, 30, 0}; b.palm = {0, 24, 0}; b.m.from = 0; b.m.pal = PAL[L[i]]; if (i < 5) hat(b, p, L[i]); else weapon(b, p, L[i], true); renderFrame(b.m, 0, o, i * W, 0, W, H, BASE); } writePAM(out + "/icons.pam", o); continue; }
    int total = 0; const size_t na = an.size() - (s.kind || quick ? (quick ? 0 : 1) : 0); for (size_t k = 0; k < na; k++) total += an[k].frames;
    Img sheet(cols * W, (total * 8 + cols - 1) / cols * H); struct Job { Model m; float yaw; int slot; }; vector<Job> jobs; std::string js = "{\"fw\":80,\"fh\":80,\"base\":68,\"cols\":" + std::to_string(cols) + ",\"anims\":{", back = "\"back\":\""; int start = 0;
    for (size_t k = 0; k < na; k++) { auto& a = an[k]; char b[200]; snprintf(b, 200, "%s\"%s\":{\"start\":%d,\"frames\":%d,\"fps\":%g,\"loop\":%s}", k ? "," : "", a.name.c_str(), start, a.frames, a.fps, a.loop ? "true" : "false"); js += b;
      for (int f = 0; f < a.frames; f++) { float t = a.loop ? (float)f / a.frames : (float)f / std::max(1, a.frames - 1); Pose p = a.pose(t); Body o = build(p, s.girl); int from = -1;
        if (s.kind == 1 || s.kind == 2) { from = o.m.p.size(); hair(o, p, s.girl, s.kind == 2); }
        if (s.kind >= 3) { for (int i = 0; i < 2; i++) o.m.ell(o.H + o.Rh * V{0, i ? -1.4f : 2.1f, i ? -3.4f : -1.8f}, o.Rh, {i ? 7.2f : 7.8f, i ? 5.4f : 6.9f, i ? 4.9f : 7.0f}, HAIR, 7, 1.0f); from = o.m.p.size(); if (s.kind == 3) hat(o, p, s.k); else weapon(o, p, s.k); o.m.pal = PAL[s.k]; }
        o.m.from = from; V tip = o.palm + norm(p.swordDir) * 12.f;
        for (int d = 0; d < 8; d++) { float yaw = d * PI / 4; jobs.push_back({o.m, yaw, (start + f) * 8 + d}); V v = (p.sword > 0.5f ? mix(o.palm, tip, 0.6f) : o.palm) - o.H; back += v.z * cosf(yaw) - v.x * sinf(yaw) + v.y * 0.5f < -1.0f ? '1' : '0'; } }
      start += a.frames; } js += "}" + (s.kind == 4 ? "," + back + "\"" : std::string()) + "}";
    std::atomic<size_t> n{0}; vector<std::thread> th; for (unsigned i = 0; i < std::max(1u, std::thread::hardware_concurrency()); i++) th.emplace_back([&] { for (size_t j; (j = n++) < jobs.size();) renderFrame(jobs[j].m, jobs[j].yaw, sheet, (jobs[j].slot % cols) * W, (jobs[j].slot / cols) * H, W, H, BASE); }); for (auto& t : th) t.join();
    writePAM(out + "/" + s.n + ".pam", sheet); FILE* f = fopen((out + "/" + s.n + ".json").c_str(), "w"); fputs(js.c_str(), f); fclose(f); printf("%s: %d frames\n", s.n, total * 8); fflush(stdout); } }
