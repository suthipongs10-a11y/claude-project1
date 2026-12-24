// Pixel-art sprite baker.
// Builds the characters out of signed-distance shapes on a small skeleton, poses them
// procedurally, renders 8 directions, then converts every frame to real pixel art:
// material vote per pixel -> hand-picked colour ramps -> despeckle -> selective outline.
//
//   g++ -O3 -march=native -ffast-math -std=c++17 -pthread bake_hero.cpp -o bake_hero
//   ./bake_hero <outdir> [preview]
#include <algorithm>
#include <array>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <functional>
#include <string>
#include <thread>
#include <vector>
using std::vector;
static const float PI = 3.14159265f;
struct V { float x, y, z; };
static V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static V operator*(V a, float s) { return {a.x * s, a.y * s, a.z * s}; }
static float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static float len(V a) { return sqrtf(dot(a, a)); }
static V norm(V a) { float l = len(a); return l > 1e-6f ? a * (1 / l) : V{0, 1, 0}; }
static V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static V mix(V a, V b, float t) { return a + (b - a) * t; }
static float mixf(float a, float b, float t) { return a + (b - a) * t; }
static float clampf(float v, float a, float b) { return v < a ? a : v > b ? b : v; }
static float smooth(float t) { t = clampf(t, 0, 1); return t * t * (3 - 2 * t); }
static float fract(float v) { return v - floorf(v); }
static float rad(float d) { return d * PI / 180; }
// rotation matrix, columns are the local axes
struct M { V x, y, z; V operator*(V v) const { return x * v.x + y * v.y + z * v.z; }
  V inv(V v) const { return {dot(x, v), dot(y, v), dot(z, v)}; } };
static M mul(const M& a, const M& b) { return {a * b.x, a * b.y, a * b.z}; }
static M rotY(float a) { float c = cosf(a), s = sinf(a); return {{c, 0, -s}, {0, 1, 0}, {s, 0, c}}; }
static M rotX(float a) { float c = cosf(a), s = sinf(a); return {{1, 0, 0}, {0, c, s}, {0, -s, c}}; } // + leans forward (+z)
static M rotZ(float a) { float c = cosf(a), s = sinf(a); return {{c, s, 0}, {-s, c, 0}, {0, 0, 1}}; }

enum Mat { SKIN, HAIR, SCARF, TUNIC, GOLD, CREAM, LEATHER, PANTS, BOOT, STEEL, SHEATH, SLIME, LEAF, NMAT };
struct RGB { uint8_t r, g, b; };
static RGB hex(uint32_t h) { return {(uint8_t)(h >> 16), (uint8_t)(h >> 8), (uint8_t)h}; }
// dark -> light, hue shifted towards violet in the shadows and yellow in the lights
static const uint32_t RAMP[NMAT][5] = {
  {0x8c4a44, 0xc47a5c, 0xeaa97f, 0xfdd0a6, 0xffe9cf}, // skin
  {0x565a85, 0x8a90b9, 0xb9c2de, 0xe2e8f5, 0xffffff}, // hair
  {0x4f0f26, 0x86182c, 0xbb2733, 0xe2453d, 0xfb7a5e}, // scarf
  {0x112540, 0x183f5e, 0x20627c, 0x30899a, 0x62bab6}, // tunic
  {0x6d3f1c, 0xa66a22, 0xdc9f38, 0xf8d267, 0xfff4b4}, // gold
  {0x705c62, 0xa89188, 0xd5c4aa, 0xf1e7cd, 0xfffdf0}, // cream
  {0x331b22, 0x57302a, 0x824c33, 0xad6f45, 0xd69e67}, // leather
  {0x1c1b32, 0x2d2f4c, 0x434a6a, 0x606a8a, 0x868fa9}, // pants
  {0x2a1620, 0x492629, 0x6f3e30, 0x996040, 0xc68e5c}, // boot
  {0x2e354d, 0x57647f, 0x8d9fb6, 0xc8d6e0, 0xffffff}, // steel
  {0x1d1830, 0x322a4c, 0x4c4370, 0x6f6696, 0x9b94bd}, // sheath
  {0x0f4a3a, 0x1b7a45, 0x3bb04a, 0x7fdc58, 0xd6ff9a}, // slime
  {0x3c5a16, 0x5f8a1d, 0x93bd2f, 0xc9e45a, 0xf4ffb0}, // leaf
};

enum { ROUNDCONE, ELLIPSOID, BOX, TORUS };
struct Prim { int type; V a, b; float ra, rb; int mat; float k; int group; float bias; M m; V half; int paint; };

struct Model {
  vector<Prim> p;
  M headM; V headP; bool eyes = true, closed = false; int kind = 0; float eyeY = -0.6f;
  M chestM; V chestP;
  void cone(V a, V b, float ra, float rb, int mat, int group = 0, float k = 0, float bias = 0, int paint = 0) {
    p.push_back({ROUNDCONE, a, b, ra, rb, mat, k, group, bias, {}, {}, paint}); }
  void ell(V c, M m, V r, int mat, int group = 0, float k = 0, float bias = 0, int paint = 0) {
    p.push_back({ELLIPSOID, c, {}, 0, 0, mat, k, group, bias, m, r, paint}); }
  void box(V c, M m, V h, float r, int mat, int group = 0, float bias = 0) {
    p.push_back({BOX, c, {}, r, 0, mat, 0, group, bias, m, h, 0}); }
  void torus(V c, M m, float R, float r, float zs, int mat, int group = 0, float bias = 0) {
    p.push_back({TORUS, c, {}, R, r, mat, 0, group, bias, m, {1, 1, zs}, 0}); }
};

static float sdPrim(const Prim& q, V p, float* tOut = nullptr) {
  switch (q.type) {
    case ROUNDCONE: {
      V ba = q.b - q.a, pa = p - q.a; float l2 = dot(ba, ba);
      float t = l2 > 1e-6f ? clampf(dot(pa, ba) / l2, 0, 1) : 0;
      if (tOut) *tOut = t;
      return len(pa - ba * t) - mixf(q.ra, q.rb, t);
    }
    case ELLIPSOID: {
      V l = q.m.inv(p - q.a); V r = q.half;
      V a = {l.x / r.x, l.y / r.y, l.z / r.z}; V b = {a.x / r.x, a.y / r.y, a.z / r.z};
      float k0 = len(a), k1 = len(b);
      return k1 > 1e-6f ? k0 * (k0 - 1) / k1 : -std::min(r.x, std::min(r.y, r.z));
    }
    case BOX: {
      V l = q.m.inv(p - q.a);
      V d = {fabsf(l.x) - q.half.x, fabsf(l.y) - q.half.y, fabsf(l.z) - q.half.z};
      V o = {std::max(d.x, 0.f), std::max(d.y, 0.f), std::max(d.z, 0.f)};
      return len(o) + std::min(std::max(d.x, std::max(d.y, d.z)), 0.f) - q.ra;
    }
    default: {
      V l = q.m.inv(p - q.a); l.z /= q.half.z;
      float w = sqrtf(l.x * l.x + l.z * l.z) - q.ra;
      return (sqrtf(w * w + l.y * l.y) - q.rb) * std::min(1.f, q.half.z);
    }
  }
}
struct Hit { float d; int prim; };
static Hit mapScene(const Model& m, V p) {
  float best = 1e9; int bi = -1; float gd[16]; bool gu[16] = {};
  int gi[16]; float gb[16];
  for (int i = 0; i < (int)m.p.size(); i++) {
    const Prim& q = m.p[i]; float d = sdPrim(q, p);
    if (q.k > 0) {
      int g = q.group;
      if (!gu[g]) { gu[g] = true; gd[g] = d; gi[g] = i; gb[g] = d; }
      else {
        float h = std::max(q.k - fabsf(gd[g] - d), 0.f) / q.k;
        if (d < gb[g]) { gb[g] = d; gi[g] = i; }
        gd[g] = std::min(gd[g], d) - h * h * q.k * 0.25f;
      }
    } else if (d < best) { best = d; bi = i; }
  }
  for (int g = 0; g < 16; g++) if (gu[g] && gd[g] < best) { best = gd[g]; bi = gi[g]; }
  return {best, bi};
}

// ------------------------------------------------------------------ skeleton
struct Limb { bool ik = false; V target{}; V pole{}; float swing = 0, abduct = 8, bend = 20; };
struct Foot { V pos; float pitch = 0; };
struct Pose {
  V pelvis{0, 0, 0}; float pyaw = 0, plean = 0, proll = 0, cyaw = 0, clean = 0, croll = 0, hpitch = 0, hyaw = 0, hroll = 0;
  Limb arm[2]; Foot foot[2]{{{3, 2.2f, 0.6f}}, {{-3, 2.2f, -0.6f}}}; float kneeOut = 0.12f;
  V scarfDir{0, -1, -0.25f}; float scarfAmp = 0.8f, scarfPhase = 0; float hairLift = 0, hairBack = 0; bool closed = false; float hairPhase = 0;
};
static Pose lerpPose(const Pose& a, const Pose& b, float t) {
  Pose r = a;
#define L(f) r.f = mixf(a.f, b.f, t)
  r.pelvis = mix(a.pelvis, b.pelvis, t); L(pyaw); L(plean); L(proll); L(cyaw); L(clean); L(croll); L(hpitch); L(hyaw); L(hroll); L(kneeOut);
  for (int i = 0; i < 2; i++) { L(arm[i].swing); L(arm[i].abduct); L(arm[i].bend); r.arm[i].target = mix(a.arm[i].target, b.arm[i].target, t);
    r.arm[i].pole = mix(a.arm[i].pole, b.arm[i].pole, t); r.foot[i].pos = mix(a.foot[i].pos, b.foot[i].pos, t); L(foot[i].pitch); }
  r.scarfDir = mix(a.scarfDir, b.scarfDir, t); L(scarfAmp); L(hairLift); L(hairBack);
#undef L
  return r;
}
static V ik(V a, V& target, float l1, float l2, V pole) {
  V d = target - a; float l = len(d); float mx = (l1 + l2) * 0.995f;
  if (l > mx) { d = d * (mx / l); target = a + d; l = mx; }
  if (l < 1.5f) l = 1.5f;
  float c = clampf((l1 * l1 + l * l - l2 * l2) / (2 * l1 * l), -1, 1);
  V n = norm(d); V pp = norm(pole - n * dot(pole, n));
  return a + n * (l1 * c) + pp * (l1 * sqrtf(std::max(0.f, 1 - c * c)));
}

static Model buildHero(const Pose& q) {
  Model m; m.closed = q.closed;
  V P = V{0, 16.6f, 0} + q.pelvis;
  M Rp = mul(rotY(rad(q.pyaw)), mul(rotX(rad(q.plean)), rotZ(rad(q.proll))));
  M Rc = mul(rotY(rad(q.pyaw + q.cyaw)), mul(rotX(rad(q.plean + q.clean)), rotZ(rad(q.proll + q.croll))));
  V C = P + Rc * V{0, 7.6f, 0};
  V N = C + Rc * V{0, 5.2f, 0};
  M Rh = mul(rotY(rad(q.pyaw + q.cyaw + q.hyaw)), mul(rotX(rad((q.plean + q.clean) * 0.35f + q.hpitch)), rotZ(rad(q.hroll))));
  V H = N + Rh * V{0, 7.6f, 0.7f};
  m.headM = Rh; m.headP = H; m.chestM = Rc; m.chestP = C;
  // legs
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? 1 : -1;
    V hip = P + Rp * V{s * 2.7f, -0.6f, 0};
    V ank = q.foot[i].pos;
    V pole = norm(rotY(rad(q.pyaw)) * V{s * q.kneeOut, 0.05f, 1});
    V kn = ik(hip, ank, 6.9f, 7.4f, pole);
    M Rf = mul(rotY(rad(q.pyaw * 0.4f + s * 7)), rotX(rad(-q.foot[i].pitch)));
    m.cone(hip, kn, 3.0f, 2.45f, PANTS, 1, 1.2f, -0.03f);
    m.cone(kn, mix(kn, ank, 0.5f), 2.45f, 2.3f, PANTS, 1, 1.2f, -0.03f);
    V cuff = mix(kn, ank, 0.36f), cd = norm(ank - kn);
    m.cone(mix(kn, ank, 0.42f), ank, 2.75f, 2.35f, BOOT, 2, 0.8f);
    m.cone(cuff, cuff + cd * 1.0f, 3.05f, 3.0f, LEATHER, 0, 0, 0.14f);
    m.cone(ank + Rf * V{0, -0.1f, -0.7f}, ank + Rf * V{0, -0.55f, 3.6f}, 2.2f, 1.75f, BOOT, 2, 0.8f, 0, 3);
    // skirt panels follow the thighs, so the tunic swings with the stride
    V thigh = hip + (kn - hip) * 0.62f; V out = Rp * V{s * 0.6f, 0, 0};
    m.cone(P + Rp * V{s * 1.7f, 0.9f, 0}, thigh + out, 3.9f, 4.35f, TUNIC, 3, 2.2f, 0, 1);
  }
  // torso
  for (int s = -1; s <= 1; s += 2)
    m.cone(P + Rp * V{s * 1.5f, 1.5f, 0}, C + Rc * V{s * 1.9f, 1.6f, 0}, 3.7f, 4.0f, TUNIC, 3, 2.2f, 0, 2);
  // belt, buckle, pouch
  M beltM = mul(Rp, rotZ(rad(-4)));
  m.torus(P + Rp * V{0, 2.6f, 0}, beltM, 4.2f, 1.15f, 0.86f, LEATHER, 0, 0.05f);
  m.box(P + Rp * V{0.2f, 2.6f, 4.7f}, beltM, {0.9f, 0.7f, 0.25f}, 0.4f, GOLD, 0, 0.1f);
  m.box(P + Rp * V{-5.2f, 0.9f, 1.2f}, mul(beltM, rotY(rad(-70))), {1.1f, 1.1f, 0.6f}, 0.7f, LEATHER, 0, 0.1f);
  // baldric across the chest
  V b0 = C + Rc * V{-4.6f, 4.2f, 1.2f}, b1 = C + Rc * V{0.2f, 0.2f, 4.35f}, b2 = P + Rp * V{4.0f, 3.2f, 2.4f};
  m.cone(b0, b1, 0.95f, 0.95f, LEATHER); m.cone(b1, b2, 0.95f, 0.95f, LEATHER);
  // arms
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? 1 : -1; const Limb& a = q.arm[i];
    V S = C + Rc * V{s * 5.7f, 3.0f, 0}; V E, W;
    if (a.ik) { W = a.target; V pole = a.pole; E = ik(S, W, 5.8f, 5.9f, pole); }
    else {
      M R = mul(Rc, mul(rotZ(rad(s * a.abduct)), rotX(rad(-a.swing))));
      E = S + R * V{0, -5.8f, 0};
      M R2 = mul(R, rotX(rad(-a.bend)));
      W = E + R2 * V{0, -5.9f, 0};
    }
    m.cone(S, E, 2.45f, 2.0f, CREAM, 4 + i, 0.8f, -0.02f);
    m.cone(E, mix(E, W, 0.35f), 2.0f, 1.9f, CREAM, 4 + i, 0.8f, -0.02f);
    m.cone(mix(E, W, 0.32f), mix(E, W, 0.82f), 2.05f, 2.15f, LEATHER, 0, 0, 0.04f);
    V hd = norm(W - E);
    m.cone(W, W + hd * 0.9f, 1.95f, 1.75f, SKIN, 0, 0, 0.04f);
    if (i == 0) { // layered steel pauldron on the left shoulder only
      M Rs = mul(Rc, rotZ(rad(s * 28)));
      m.ell(S + Rc * V{s * 0.7f, 0.9f, 0}, Rs, {3.5f, 2.3f, 3.4f}, STEEL, 0, 0, 0.02f);
      m.ell(S + Rc * V{s * 1.6f, -0.6f, 0}, Rs, {3.0f, 1.9f, 3.1f}, STEEL, 0, 0, -0.08f);
      m.torus(S + Rc * V{s * 0.7f, 0.3f, 0}, Rs, 3.2f, 0.45f, 1, GOLD);
    } else m.ell(S + Rc * V{s * 0.2f, 0.2f, 0}, Rc, {2.95f, 2.7f, 2.95f}, TUNIC, 0, 0, 0.03f);
  }
  // sword on the back
  {
    M Rs = mul(Rc, rotZ(rad(-36)));
    V c = C + Rc * V{0.2f, -0.6f, -5.6f};
    m.box(c + Rs * V{0, -2.6f, 0}, Rs, {0.9f, 8.4f, 0.35f}, 0.55f, SHEATH, 0, 0.04f);
    m.box(c + Rs * V{0, -10.6f, 0}, Rs, {1.0f, 0.8f, 0.4f}, 0.6f, GOLD);
    m.box(c + Rs * V{0, 6.6f, 0}, Rs, {2.7f, 0.45f, 0.5f}, 0.5f, GOLD, 0, 0.05f);
    m.cone(c + Rs * V{0, 7.4f, 0}, c + Rs * V{0, 11.0f, 0}, 0.85f, 0.8f, SCARF, 0, 0, -0.05f);
    m.ell(c + Rs * V{0, 12.2f, 0}, Rs, {1.35f, 1.35f, 1.2f}, GOLD, 0, 0, 0.08f);
  }
  // scarf
  m.torus(N + Rc * V{0, 0.5f, 0.2f}, mul(Rc, rotX(rad(10))), 3.7f, 1.95f, 0.98f, SCARF, 0, 0.02f);
  m.ell(N + Rc * V{1.2f, 0.1f, -4.9f}, Rc, {1.9f, 1.7f, 1.4f}, SCARF, 0, 0, 0.05f);
  for (int t = 0; t < 2; t++) {
    V p = N + Rc * V{t ? 2.0f : 0.2f, -0.2f, -5.2f};
    V dir = norm(rotY(rad(q.pyaw * 0.5f)) * q.scarfDir);
    V side = norm(cross(dir, fabsf(dir.y) > 0.9f ? V{0, 0, 1} : V{0, 1, 0})); V up = norm(cross(side, dir));
    int n = t ? 6 : 8; float sl = 2.55f; float ph = q.scarfPhase * 2 * PI + t * 1.3f;
    V sag{0, -1, 0};
    for (int i = 0; i < n; i++) {
      float u = (i + 1.f) / n; float w = sinf(ph - i * 0.85f) * q.scarfAmp * (0.35f + u);
      float w2 = cosf(ph - i * 0.7f + 1) * q.scarfAmp * 0.55f * u;
      V d = norm(dir + up * (w * 0.42f) + side * (w2 * 0.42f + (t ? 0.16f : -0.10f)) + sag * (0.10f * u));
      V nx = p + d * sl;
      float r0 = mixf(1.5f, 1.95f, u), r1 = mixf(1.5f, 1.95f, std::min(1.f, u + 1.f / n));
      bool stripe = (i == n - 2);
      m.cone(p, nx, r0, r1, stripe ? GOLD : SCARF, 0, 0, w * 0.05f - (t ? 0.10f : 0));
      p = nx;
    }
  }
  // head
  m.ell(H, Rh, {7.1f, 6.9f, 6.7f}, SKIN, 6, 1.6f, 0.05f);
  m.ell(H + Rh * V{0, -3.2f, 1.6f}, Rh, {4.6f, 3.6f, 4.6f}, SKIN, 6, 1.6f, 0.05f);
  for (int s = -1; s <= 1; s += 2) m.ell(H + Rh * V{s * 7.0f, -1.4f, 0.2f}, Rh, {1.1f, 1.8f, 1.4f}, SKIN, 0, 0, -0.04f);
  m.cone(N + Rc * V{0, -0.5f, 0}, H + Rh * V{0, -4, 0}, 2.4f, 2.4f, SKIN, 0, 0, -0.1f);
  // hair: cap + tufts. Each tuft has its own brightness bias so it reads as a cluster of pixels.
  auto hp = [&](float x, float y, float z) { return H + Rh * V{x, y, z}; };
  m.ell(hp(0, 2.3f, -1.8f), Rh, {7.9f, 7.1f, 7.1f}, HAIR, 7, 1.0f);
  m.ell(hp(0, -1.4f, -3.6f), Rh, {7.3f, 6.2f, 5.0f}, HAIR, 7, 1.0f, -0.08f);
  float hb = q.hairBack, hl = q.hairLift, hw = sinf(q.hairPhase * 2 * PI) * 0.5f;
  struct T { float x, y, z, tx, ty, tz, r, b; };
  static const T tufts[] = {
    // fringe
    {-1.6f, 7.4f, 2.6f, -6.0f, 2.3f, 6.4f, 2.2f, 0.02f}, {0.4f, 7.8f, 2.6f, -2.2f, 2.4f, 7.7f, 2.1f, 0.10f}, {1.6f, 7.6f, 2.6f, 1.2f, 2.9f, 7.9f, 1.9f, -0.06f},
    {2.8f, 7.2f, 2.2f, 6.0f, 2.0f, 6.0f, 2.2f, 0.04f},
    // side locks
    {-6.9f, 2.6f, 0.2f, -7.7f, -5.2f, 1.2f, 1.7f, 0.02f}, {6.9f, 2.6f, 0.2f, 7.7f, -5.2f, 1.2f, 1.7f, -0.02f},
    // back tufts
    {-5.0f, 0.5f, -5.0f, -8.4f, -7.0f, -6.0f, 2.6f, -0.04f}, {5.0f, 0.5f, -5.0f, 8.4f, -7.0f, -6.0f, 2.6f, -0.07f},
    {-2.2f, -0.5f, -7.0f, -3.8f, -9.0f, -8.4f, 2.8f, 0.05f}, {2.2f, -0.5f, -7.0f, 3.6f, -9.0f, -8.6f, 2.8f, -0.02f}, {0, -1.0f, -7.4f, 0, -10.2f, -8.6f, 2.5f, 0.09f},
    {-6.4f, 3.0f, -3.5f, -10.4f, -1.6f, -4.6f, 2.4f, 0.03f}, {6.4f, 3.0f, -3.5f, 10.4f, -1.6f, -4.6f, 2.4f, -0.03f},
    // crown spikes
    {-3.0f, 6.6f, -2.0f, -7.0f, 10.0f, -5.0f, 2.8f, 0.05f}, {2.6f, 7.0f, -2.2f, 5.6f, 10.6f, -6.2f, 2.8f, 0.0f}, {0, 7.4f, -1.0f, -1.0f, 11.8f, -4.6f, 2.8f, 0.08f},
    {0, 4.4f, -6.4f, 0.4f, 6.6f, -11.0f, 2.9f, 0.0f}, {4.2f, 4.0f, -5.4f, 7.2f, 4.4f, -9.4f, 2.5f, -0.05f}, {-4.2f, 4.0f, -5.4f, -7.2f, 4.4f, -9.4f, 2.5f, 0.02f},
  };
  int idx = 0;
  for (const T& t : tufts) {
    bool back = t.tz < -4;
    float k = back ? 1.f : 0.35f;
    V e{t.tx + hw * k * (idx % 2 ? 1 : 0.6f), t.ty + hl * k * 3.0f, t.tz - hb * k * 2.2f};
    m.cone(hp(t.x, t.y, t.z), hp(e.x, e.y, e.z), t.r, 0.35f, HAIR, 0, 0, t.b); idx++;
  }
  return m;
}

// ------------------------------------------------------------------ slime
static Model buildSlime(float sq, float lift, float wob, bool closed) {
  Model m; m.kind = 1; m.closed = closed; float w = 1 / sqrtf(sq);
  V c{0, lift + 7.2f * sq, 0}; M I{{1, 0, 0}, {0, 1, 0}, {0, 0, 1}};
  m.ell(c, I, {9.2f * w, 7.4f * sq, 8.8f * w}, SLIME, 1, 3.0f);
  m.ell(c + V{0, -4.4f * sq, 0}, I, {10.4f * w, 3.4f * sq, 9.8f * w}, SLIME, 1, 3.0f);
  V t = c + V{wob, 7.0f * sq, -0.6f};
  m.cone(c + V{0, 5.0f * sq, 0}, t, 4.0f, 1.6f, SLIME, 1, 3.0f);
  V s2 = t + V{wob * 0.8f, 3.4f, -0.4f};
  m.cone(t, s2, 0.8f, 0.7f, LEAF);
  m.ell(s2 + V{2.7f, 1.0f, 0.2f}, rotZ(rad(24 + wob * 10)), {3.2f, 0.9f, 1.8f}, LEAF, 0, 0, 0.05f);
  m.ell(s2 + V{-2.5f, 1.3f, 0.2f}, rotZ(rad(-30 + wob * 10)), {3.0f, 0.9f, 1.7f}, LEAF, 0, 0, -0.03f);
  m.headP = c + V{0, -0.6f, 0}; m.headM = I;
  return m;
}

// ------------------------------------------------------------------ renderer
static const float CAM_PITCH = rad(27);
struct Img { int w, h; vector<uint8_t> px; Img(int w, int h) : w(w), h(h), px(w * h * 4, 0) {}
  uint8_t* at(int x, int y) { return &px[(y * w + x) * 4]; } };

static int paintMat(const Model& m, const Prim& q, V p) {
  if (q.paint == 1) { float t; sdPrim(q, p, &t); if (t > 0.97f && dot(p - q.b, norm(q.b - q.a)) > 1.9f) return GOLD; }
  if (q.paint == 2) { V l = m.chestM.inv(p - m.chestP); if (l.z > 1 && fabsf(l.x) < 0.75f && l.y < 3.6f) return CREAM; }
  if (q.paint == 3) { if (p.y < 0.75f) return PANTS; }
  return q.mat;
}

static void renderFrame(const Model& m, float yaw, Img& out, int ox, int oy, int W, int Hh, int baseY) {
  const int SS = getenv("SS") ? atoi(getenv("SS")) : 4; const float cp = cosf(CAM_PITCH), sp = sinf(CAM_PITCH), cy = cosf(yaw), sy = sinf(yaw);
  auto toModel = [&](V v) { // view (x right, y up, z to camera) -> model
    float y = v.y * cp + v.z * sp, z = -v.y * sp + v.z * cp; return V{v.x * cy - z * sy, y, v.x * sy + z * cy}; };
  auto toView = [&](V p) { float x = p.x * cy + p.z * sy, z = -p.x * sy + p.z * cy; return V{x, p.y * cp - z * sp, p.y * sp + z * cp}; };
  V Lv = norm({-0.55f, 0.80f, 0.55f}), L = toModel(Lv), D = toModel({0, 0, -1});
  V Rv = norm({0.75f, 0.35f, -0.45f}), R = toModel(Rv);
  struct Cell { int mat = -1; float l = 0, z = 0; int prim = -1; bool hot = false; };
  vector<Cell> c(W * Hh);
  // screen bounds
  float x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (auto& q : m.p) for (int e = 0; e < 2; e++) {
    if (e && q.type != ROUNDCONE) break; V v = toView(e ? q.b : q.a);
    float r = q.type == ROUNDCONE ? std::max(q.ra, q.rb) : q.type == TORUS ? q.ra + q.rb : len(q.half) + q.ra;
    x0 = std::min(x0, v.x - r); x1 = std::max(x1, v.x + r); y0 = std::min(y0, v.y - r); y1 = std::max(y1, v.y + r); }
  for (int py = 0; py < Hh; py++) for (int px = 0; px < W; px++) {
    float vx = px - W / 2 + 0.5f, vy = baseY - py - 0.5f;
    if (vx < x0 - 1 || vx > x1 + 1 || vy < y0 - 1 || vy > y1 + 1) continue;
    int votes[NMAT] = {}, hits = 0; float lum[NMAT] = {}, dep[NMAT] = {}; int prm[NMAT];
    for (int s = 0; s < SS * SS; s++) {
      float ax = vx + ((s % SS) + 0.5f) / SS - 0.5f, ay = vy + ((s / SS) + 0.5f) / SS - 0.5f;
      V o = toModel({ax, ay, 70}); float t = 0; Hit h{0, -1}; bool ok = false;
      for (int i = 0; i < 70; i++) { h = mapScene(m, o + D * t); if (h.d < 0.03f) { ok = true; break; } t += h.d * 0.92f; if (t > 140) break; }
      if (!ok) continue;
      V p = o + D * t; const float e = 0.12f;
      V n = norm(V{1, -1, -1} * mapScene(m, p + V{e, -e, -e}).d + V{-1, -1, 1} * mapScene(m, p + V{-e, -e, e}).d +
                 V{-1, 1, -1} * mapScene(m, p + V{-e, e, -e}).d + V{1, 1, 1} * mapScene(m, p + V{e, e, e}).d);
      float ao = 0; for (int k = 1; k <= 3; k++) { float hh = k * 1.5f; ao += clampf((hh - mapScene(m, p + n * hh).d) / hh, 0, 1) / k; }
      ao = 1 - 0.42f * ao;
      float sh = 1; { float tt = 1.2f; for (int k = 0; k < 9 && tt < 16; k++) { float d = mapScene(m, p + n * 0.4f + L * tt).d; sh = std::min(sh, 5 * d / tt); if (sh < 0.02f) break; tt += clampf(d, 0.6f, 3); } sh = clampf(sh, 0, 1); }
      float nl = dot(n, L); float diff = clampf(nl * 0.62f + 0.38f, 0, 1); diff = mixf(std::min(diff, 0.36f), diff, 0.25f + 0.75f * sh);
      float rim = clampf(dot(n, R), 0, 1); rim = rim * rim * 0.22f;
      const Prim& q = m.p[h.prim]; int mt = paintMat(m, q, p);
      float l = (0.10f + 0.98f * diff) * ao + rim + q.bias;
      if (mt == STEEL || (mt == GOLD && q.type != ROUNDCONE) || mt == SLIME) { V hv = norm(L + D * -1.f); float sp2 = powf(clampf(dot(n, hv), 0, 1), mt == SLIME ? 40.f : 14.f); l += sp2 * 0.55f; }
      if (mt == HAIR) l = l * 0.92f + 0.03f;
      if (mt == SLIME) l += clampf(-n.y, 0, 1) * 0.25f + (1 - fabsf(dot(n, D))) * 0.12f;
      votes[mt]++; hits++; lum[mt] += l; dep[mt] += 70 - t; prm[mt] = h.prim;
    }
    if (hits * 2 < SS * SS) continue;
    int b = 0; float bw = -1; for (int k = 0; k < NMAT; k++) { float w = votes[k] * (k == GOLD ? 1.5f : k == SKIN ? 1.1f : 1.f); if (w > bw) { bw = w; b = k; } }
    Cell& q = c[py * W + px]; q.mat = b; q.l = lum[b] / votes[b]; q.z = dep[b] / votes[b]; q.prim = prm[b];
  }
  auto at = [&](int x, int y) -> Cell* { return x < 0 || y < 0 || x >= W || y >= Hh ? nullptr : &c[y * W + x]; };
  vector<int> lv(W * Hh, -1);
  for (int i = 0; i < W * Hh; i++) if (c[i].mat >= 0) {
    static const float th[4] = {0.24f, 0.46f, 0.70f, 0.95f}; int k = 0; while (k < 4 && c[i].l > th[k]) k++; lv[i] = k; }
  const int dx[4] = {1, -1, 0, 0}, dy[4] = {0, 0, 1, -1};
  // despeckle: a pixel with no neighbour of its own material+level joins the closest one
  for (int pass = 0; pass < 2; pass++) { auto nl = lv;
    for (int y = 0; y < Hh; y++) for (int x = 0; x < W; x++) { Cell* q = at(x, y); if (q->mat < 0) continue;
      int same = 0, cnt[5] = {}; for (int k = 0; k < 4; k++) { Cell* n = at(x + dx[k], y + dy[k]); if (n && n->mat == q->mat) { int l = lv[(y + dy[k]) * W + x + dx[k]]; cnt[l]++; if (l == lv[y * W + x]) same++; } }
      if (!same) { int bi = -1, bc = 0; for (int l = 0; l < 5; l++) if (cnt[l] > bc) { bc = cnt[l]; bi = l; } if (bc >= 2) nl[y * W + x] = bi; } }
    lv = nl; }
  // occlusion lines: the pixel behind an overlapping shape drops one step
  auto l2 = lv;
  for (int y = 0; y < Hh; y++) for (int x = 0; x < W; x++) { Cell* q = at(x, y); if (q->mat < 0) continue; float dd = 0; bool other = false;
    for (int k = 0; k < 4; k++) { Cell* n = at(x + dx[k], y + dy[k]); if (n && n->mat >= 0) { if (n->z - q->z > dd) { dd = n->z - q->z; other = n->mat != q->mat || n->prim != q->prim; } } }
    if (dd > 2.4f && other) l2[y * W + x] = std::max(0, lv[y * W + x] - (dd > 5 ? 2 : 1)); }
  lv = l2;
  auto put = [&](int x, int y, RGB col) { if (x < 0 || y < 0 || x >= W || y >= Hh) return; uint8_t* o = out.at(ox + x, oy + y); o[0] = col.r; o[1] = col.g; o[2] = col.b; o[3] = 255; };
  for (int y = 0; y < Hh; y++) for (int x = 0; x < W; x++) if (c[y * W + x].mat >= 0) put(x, y, hex(RAMP[c[y * W + x].mat][lv[y * W + x]]));
  // selective outline: coloured, lighter on the lit side
  for (int y = 0; y < Hh; y++) for (int x = 0; x < W; x++) { if (c[y * W + x].mat >= 0) continue; int bm = -1; bool lit = false; float bz = -1e9;
    for (int k = 0; k < 4; k++) { Cell* n = at(x + dx[k], y + dy[k]); if (n && n->mat >= 0 && n->z > bz) { bz = n->z; bm = n->mat; lit = (k == 0 || k == 2) && lv[(y + dy[k]) * W + x + dx[k]] >= 3; } }
    if (bm < 0) continue; RGB d = hex(RAMP[bm][0]); float f = lit ? 0.80f : 0.50f;
    put(x, y, {(uint8_t)(d.r * f + 10), (uint8_t)(d.g * f + 6), (uint8_t)(d.b * f + 16)}); }
  // face: eyes are stamped, never sampled, so they stay crisp in every direction
  V vf = toView(m.headM.z) ; (void)vf;
  auto stamp = [&](V local, int facingSide) {
    V nrm = m.headM * norm(V{local.x, 0, local.z}); V vn = toView(nrm); if (vn.z < 0.20f) return;
    float side = vn.x; bool slim = fabsf(side) > 0.80f && vn.z < 0.7f; if (slim && !m.kind) local.z -= 1.5f; // profile: pull the eye in from the silhouette
    V v = toView(m.headP + m.headM * local); int ex = (int)floorf(v.x + W / 2), ey = (int)floorf(baseY - v.y);
    auto on = [&](int x, int y) { Cell* q = at(x, y); return q && q->mat == (m.kind ? SLIME : SKIN); };
    const RGB lash = hex(0x2a1a2e), iris = hex(0x2f7fb8), iris2 = hex(0x7fd0e6), white = hex(0xffffff);
    int w = slim ? 1 : 2; int dirx = side >= 0 ? 0 : -1; if (slim) dirx = 0;
    for (int i = 0; i < w; i++) { int x = ex + i + dirx;
      if (m.kind) { for (int k = 0; k < 3; k++) if (on(x, ey - 1 + k)) put(x, ey - 1 + k, m.closed ? (k == 1 ? hex(0x0c3b30) : hex(RAMP[SLIME][3])) : hex(0x0a2a26)); if (!m.closed && i == 0 && on(x, ey - 1)) put(x, ey - 1, white); continue; }
      if (m.closed) { if (on(x, ey + 1)) put(x, ey + 1, lash); continue; }
      if (on(x, ey - 1)) put(x, ey - 1, lash);
      if (on(x, ey)) put(x, ey, i == 0 && !slim ? white : lash);
      if (on(x, ey + 1)) put(x, ey + 1, iris);
      if (on(x, ey + 2)) put(x, ey + 2, iris2);
    } (void)facingSide; };
  if (m.eyes) {
    float ex = m.kind ? 3.6f : 3.1f, ez = m.kind ? 8.2f : 6.3f, ey = m.kind ? 0.8f : -1.0f;
    stamp({ex, ey, ez}, 1); stamp({-ex, ey, ez}, -1);
    if (m.kind) { V mo = toView(m.headP + V{0, -1.6f, 8.6f}); if (toView({0, 0, 1}).z > 0.35f) { int mx = (int)floorf(mo.x + W / 2), my = (int)floorf(baseY - mo.y); put(mx, my, hex(0x0a2a26)); put(mx - 1, my, hex(0x0a2a26)); } }
  }
}

// ------------------------------------------------------------------ animations
struct Anim { std::string name; int frames; float fps; bool loop; std::function<Pose(float)> pose; };

static Pose idlePose(float t, bool closed) {
  Pose p; float b = sinf(t * 2 * PI); p.pelvis = {0, -0.25f + 0.22f * b, 0}; p.clean = 1.5f - 1.2f * b; p.hpitch = 1.2f * b;
  p.foot[0] = {{3.1f, 2.2f, 1.2f}, 0}; p.foot[1] = {{-3.2f, 2.2f, -1.0f}, 0}; p.pyaw = -5; p.cyaw = 3; p.hyaw = 2;
  p.arm[0].swing = 4 + 2 * b; p.arm[0].abduct = 15 + 2 * b; p.arm[0].bend = 24; p.arm[1].swing = -2 - 2 * b; p.arm[1].abduct = 16 + 2 * b; p.arm[1].bend = 28;
  p.scarfDir = {0.12f, -1, -0.42f}; p.scarfAmp = 0.75f; p.scarfPhase = t; p.hairPhase = t; p.closed = closed; return p; }

static Pose walkPose(float f) {
  Pose p; float c = cosf(2 * PI * f);
  for (int i = 0; i < 2; i++) { float s = i == 0 ? 1 : -1, q = fract(f + (i ? 0.5f : 0.f)); V v{s * 2.6f, 2.2f, 0}; float pit = 0; const float st = 0.58f, R = 6.6f;
    if (q < st) { float u = q / st; v.z = mixf(R, -R, u); pit = u < 0.18f ? mixf(22, 0, u / 0.18f) : u > 0.62f ? mixf(0, -38, (u - 0.62f) / 0.38f) : 0; if (u > 0.62f) v.y += 2.2f * smooth((u - 0.62f) / 0.38f); }
    else { float u = (q - st) / (1 - st); v.z = mixf(-R, R, smooth(u)); v.y += 2.2f * (1 - u) + 3.0f * sinf(PI * u); pit = mixf(-38, 22, smooth(u)); }
    p.foot[i] = {v, pit};
    p.arm[i].swing = -s * 34 * c + 4; p.arm[i].abduct = 13; p.arm[i].bend = 26 - s * 14 * c; }
  p.pelvis = {0.35f * sinf(2 * PI * f), -0.95f - 0.75f * cosf(4 * PI * f), 0}; p.pyaw = 9 * c * -1; p.cyaw = 17 * c; p.proll = 2.0f * sinf(2 * PI * f); p.croll = -2.6f * sinf(2 * PI * f);
  p.plean = 4; p.hyaw = -7 * c; p.hpitch = 1.2f * cosf(4 * PI * f + 0.8f);
  p.scarfDir = {0, -0.8f, -0.95f}; p.scarfAmp = 1.05f; p.scarfPhase = f * 1; p.hairBack = 0.35f; p.hairLift = 0.18f * cosf(4 * PI * f + 0.6f); p.hairPhase = f; return p; }

static Pose runPose(float f) {
  Pose p; float c = cosf(2 * PI * (f + 0.03f));
  for (int i = 0; i < 2; i++) { float s = i == 0 ? 1 : -1, q = fract(f + (i ? 0.5f : 0.f)); V v{s * 2.3f, 2.2f, 0}; float pit = 0; const float st = 0.36f;
    if (q < st) { float u = q / st; v.z = mixf(7.5f, -9.5f, u); pit = u < 0.2f ? mixf(12, 0, u / 0.2f) : u > 0.5f ? mixf(0, -52, (u - 0.5f) / 0.5f) : 0; if (u > 0.5f) v.y += 3.0f * smooth((u - 0.5f) / 0.5f); }
    else { float u = (q - st) / (1 - st); float e = smooth(u); v.z = mixf(-9.5f, 7.5f, e) + 2.5f * sinf(PI * u) * u; v.y += 3.0f * (1 - u) * (1 - u) + 8.2f * powf(sinf(PI * powf(u, 0.78f)), 1.1f); pit = u < 0.35f ? mixf(-52, -78, u / 0.35f) : mixf(-78, 12, smooth((u - 0.35f) / 0.65f)); }
    p.foot[i] = {v, pit};
    p.arm[i].swing = -s * 56 * c + 2; p.arm[i].abduct = 17; p.arm[i].bend = 86 - s * 16 * c; }
  p.pelvis = {0, 0.1f - 1.55f * cosf(4 * PI * (f - 0.16f)), 0.6f}; p.pyaw = -14 * c; p.cyaw = 28 * c; p.plean = 17; p.clean = 3; p.hyaw = -12 * c; p.hpitch = -5 + 1.5f * cosf(4 * PI * f);
  p.proll = 2.5f * sinf(2 * PI * f); p.croll = -3 * sinf(2 * PI * f);
  p.scarfDir = {0, -0.12f, -1}; p.scarfAmp = 1.35f; p.scarfPhase = f; p.hairBack = 1.0f; p.hairLift = 0.55f + 0.25f * cosf(4 * PI * (f - 0.05f)); p.hairPhase = f; return p; }

static Pose jumpKey(int k) {
  Pose p; p.scarfAmp = 0.8f;
  if (k == 0) { // push off
    p.pelvis = {0, 0.4f, 0}; p.plean = 5; p.clean = -4; p.hpitch = -9; p.foot[0] = {{2.6f, 1.8f, 2.0f}, -42}; p.foot[1] = {{-2.6f, 1.6f, -3.5f}, -52};
    p.arm[0].swing = 70; p.arm[0].abduct = 26; p.arm[0].bend = 38; p.arm[1].swing = 52; p.arm[1].abduct = 30; p.arm[1].bend = 42; p.scarfDir = {0, -1, -0.5f}; p.hairLift = -0.45f; }
  if (k == 1) { // rising, one knee high
    p.pelvis = {0, 1.0f, 0}; p.plean = 7; p.hpitch = -8; p.pyaw = -8; p.cyaw = 10; p.foot[0] = {{2.6f, 9.4f, 4.0f}, -14}; p.foot[1] = {{-2.7f, 2.4f, -5.0f}, -58};
    p.arm[0].swing = 24; p.arm[0].abduct = 44; p.arm[0].bend = 48; p.arm[1].swing = 98; p.arm[1].abduct = 24; p.arm[1].bend = 46; p.scarfDir = {0, -0.95f, -0.7f}; p.hairLift = -0.30f; }
  if (k == 2) { // apex
    p.pelvis = {0, 1.0f, 0}; p.plean = 9; p.hpitch = -2; p.foot[0] = {{2.8f, 9.6f, 2.6f}, -26}; p.foot[1] = {{-2.9f, 7.0f, -3.8f}, -52};
    p.arm[0].swing = 16; p.arm[0].abduct = 62; p.arm[0].bend = 40; p.arm[1].swing = 48; p.arm[1].abduct = 54; p.arm[1].bend = 40; p.scarfDir = {0, -0.15f, -1}; p.hairLift = 0.5f; }
  return p; }
static Pose jumpPose(float t) { float u = t * 2; int k = std::min(1, (int)u); Pose p = lerpPose(jumpKey(k), jumpKey(k + 1), smooth(u - k)); p.scarfPhase = t * 0.7f; return p; }
static Pose fallPose(float t) {
  Pose p; float a = sinf(2 * PI * t), b = cosf(2 * PI * t); p.pelvis = {0, 0.8f, 0}; p.plean = 10; p.clean = -4; p.hpitch = 9;
  p.foot[0] = {{3.3f, 5.6f + 0.9f * a, 2.6f + 0.8f * b}, -24}; p.foot[1] = {{-3.3f, 4.2f - 0.9f * a, -3.2f - 0.8f * b}, -46};
  p.arm[0].swing = 14 + 9 * b; p.arm[0].abduct = 118 + 11 * a; p.arm[0].bend = 26; p.arm[1].swing = 14 - 9 * b; p.arm[1].abduct = 114 - 11 * a; p.arm[1].bend = 26;
  p.scarfDir = {0.05f, 1, -0.45f}; p.scarfAmp = 1.3f; p.scarfPhase = t; p.hairLift = 1.5f + 0.2f * a; p.hairPhase = t; return p; }
static Pose landPose(float t) {
  Pose a; a.pelvis = {0, -7.0f, -0.6f}; a.plean = 26; a.clean = 8; a.hpitch = 4; a.kneeOut = 0.55f; a.foot[0] = {{4.2f, 2.2f, 2.4f}, 0}; a.foot[1] = {{-4.2f, 2.2f, -1.6f}, 0};
  a.arm[0].swing = 34; a.arm[0].abduct = 34; a.arm[0].bend = 22; a.arm[1].swing = -42; a.arm[1].abduct = 38; a.arm[1].bend = 30; a.scarfDir = {0.1f, 0.35f, -0.9f}; a.scarfAmp = 1.3f; a.hairLift = -0.6f;
  Pose b = idlePose(0, false); Pose p = lerpPose(a, b, smooth(t)); p.scarfPhase = t; return p; }
static Pose climbPose(float f) {
  Pose p; p.plean = 5; p.kneeOut = 0.9f; p.pelvis = {0.9f * sinf(2 * PI * f), 0.4f + 0.7f * cosf(4 * PI * f), 0}; p.hpitch = -14; p.pyaw = 5 * cosf(2 * PI * f); p.croll = -6 * cosf(2 * PI * f); p.hyaw = -6 * cosf(2 * PI * f);
  for (int i = 0; i < 2; i++) { float s = i ? -1 : 1, q = fract(f + (i ? 0.5f : 0.f)), r = fract(q + 0.5f);
    auto cyc = [](float q) { return q < 0.62f ? mixf(1, -1, q / 0.62f) : mixf(-1, 1, smooth((q - 0.62f) / 0.38f)); };
    float reach = q > 0.62f ? sinf(PI * (q - 0.62f) / 0.38f) : 0, step = r > 0.62f ? sinf(PI * (r - 0.62f) / 0.38f) : 0;
    p.arm[i].ik = true; p.arm[i].target = {s * 7.4f, 37.5f + 5.2f * cyc(q), 5.4f - 2.0f * reach}; p.arm[i].pole = {s * 1.0f, -0.7f, -0.35f};
    p.foot[i] = {{s * 3.9f, 5.4f + 4.0f * cyc(r), 4.2f - 1.8f * step}, 8}; }
  p.scarfDir = {0, -1, -0.32f}; p.scarfAmp = 0.7f; p.scarfPhase = f; p.hairPhase = f; return p; }
static Pose mantlePose(float t) {
  Pose k[4];
  for (auto& p : k) { for (int i = 0; i < 2; i++) { p.arm[i].ik = true; p.arm[i].pole = {i ? -1.f : 1.f, -0.4f, -0.5f}; } p.kneeOut = 0.5f; p.scarfAmp = 0.8f; }
  k[0].plean = 6; k[0].hpitch = -16; k[0].arm[0].target = {5.4f, 41, 5.6f}; k[0].arm[1].target = {-5.4f, 41, 5.6f}; k[0].foot[0] = {{3.4f, 4.0f, 3.4f}, -10}; k[0].foot[1] = {{-3.2f, 2.4f, 1.6f}, -30};
  k[1].plean = 22; k[1].hpitch = -10; k[1].arm[0].target = {6.0f, 25, 7.2f}; k[1].arm[1].target = {-6.0f, 25, 7.2f}; k[1].foot[0] = {{3.8f, 8.4f, 4.2f}, -8}; k[1].foot[1] = {{-3.0f, 3.0f, -1.0f}, -44};
  k[2].plean = 38; k[2].hpitch = -10; k[2].pelvis = {0, -4.4f, 0}; k[2].arm[0].target = {6.2f, 9.5f, 9.0f}; k[2].arm[1].target = {-6.0f, 11, 8.4f}; k[2].foot[0] = {{3.8f, 2.2f, 5.2f}, 0}; k[2].foot[1] = {{-3.0f, 3.2f, -4.6f}, -46};
  k[3] = lerpPose(k[2], idlePose(0, false), 0.72f); k[3].arm[0].ik = k[3].arm[1].ik = false; for (int i = 0; i < 2; i++) { k[3].arm[i].swing = 16; k[3].arm[i].abduct = 18; k[3].arm[i].bend = 34; }
  float u = t * 3; int i = std::min(2, (int)u); if (i == 2) { return u - 2 < 0.4f ? k[2] : k[3]; }
  Pose p = lerpPose(k[i], k[i + 1], smooth(u - i)); p.scarfPhase = t; return p; }
static Pose swimPose(float f) {
  Pose p; p.plean = 20; p.clean = 4; p.hpitch = -12; p.pelvis = {0, 0.5f * sinf(4 * PI * f), 0}; float a = 2 * PI * f;
  for (int i = 0; i < 2; i++) { float s = i ? -1 : 1, q = a + (i ? PI : 0); p.arm[i].ik = true; p.arm[i].target = {s * (6.4f + 1.6f * sinf(q)), 27.0f + 2.6f * sinf(q), 8.6f + 3.6f * cosf(q)}; p.arm[i].pole = {s * 1.f, -0.5f, -0.4f};
    p.foot[i] = {{s * 2.8f, 4.0f + 1.2f * sinf(q), -4.0f + 4.2f * cosf(q)}, -50}; }
  p.cyaw = 10 * sinf(a); p.hyaw = -7 * sinf(a); p.scarfDir = {0, 0.05f, -1}; p.scarfAmp = 0.8f; p.scarfPhase = f; p.hairPhase = f; return p; }

static void writePAM(const std::string& f, Img& i) { FILE* o = fopen(f.c_str(), "wb"); fprintf(o, "P7\nWIDTH %d\nHEIGHT %d\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n", i.w, i.h); fwrite(i.px.data(), 1, i.px.size(), o); fclose(o); }

int main(int argc, char** argv) {
  std::string out = argc > 1 ? argv[1] : "."; bool preview = argc > 2;
  vector<Anim> an = {
    {"idle", 12, 9, true, [](float t) { return idlePose(t, false); }}, {"blink", 12, 9, true, [](float t) { return idlePose(t, true); }},
    {"walk", 16, 0, true, walkPose}, {"run", 16, 0, true, runPose}, {"jump", 6, 0, false, jumpPose}, {"fall", 8, 14, true, fallPose},
    {"land", 6, 24, false, landPose}, {"climb", 14, 0, true, climbPose}, {"mantle", 9, 0, false, mantlePose}, {"swim", 12, 0, true, swimPose}};
  const int W = 80, H = 80, BASE = 68;
  if (preview) { vector<Anim> k; for (auto& a : an) if (std::string(argv[2]).find(a.name) != std::string::npos) k.push_back(a); an = k; }
  int total = 0; for (auto& a : an) total += a.frames;
  int cols = preview ? 8 : 25, rows = (total * 8 + cols - 1) / cols;
  Img sheet(cols * W, rows * H); struct Job { Model m; float yaw; int slot; }; vector<Job> jobs;
  std::string js = "{\"frame\":[80,80],\"base\":68,\"cols\":" + std::to_string(cols) + ",\"rows\":" + std::to_string(rows) + ",\"anims\":{"; int start = 0;
  for (size_t k = 0; k < an.size(); k++) { auto& a = an[k]; char b[200]; snprintf(b, 200, "%s\"%s\":{\"start\":%d,\"frames\":%d,\"fps\":%g,\"loop\":%s}", k ? "," : "", a.name.c_str(), start, a.frames, a.fps, a.loop ? "true" : "false"); js += b;
    for (int f = 0; f < a.frames; f++) { float t = a.loop ? (float)f / a.frames : (float)f / std::max(1, a.frames - 1); Model m = buildHero(a.pose(t)); for (int d = 0; d < 8; d++) jobs.push_back({m, d * PI / 4, (start + f) * 8 + d}); } start += a.frames; }
  js += "}}";
  auto runAll = [&](vector<Job>& jobs, Img& sheet, int cols, int W, int H, int BASE) { std::atomic<size_t> n{0}; vector<std::thread> th; for (unsigned i = 0; i < std::max(1u, std::thread::hardware_concurrency()); i++) th.emplace_back([&] { for (size_t j; (j = n++) < jobs.size();) renderFrame(jobs[j].m, jobs[j].yaw, sheet, (jobs[j].slot % cols) * W, (jobs[j].slot / cols) * H, W, H, BASE); }); for (auto& t : th) t.join(); };
  runAll(jobs, sheet, cols, W, H, BASE); writePAM(out + "/hero.pam", sheet); FILE* o = fopen((out + "/hero.json").c_str(), "w"); fputs(js.c_str(), o); fclose(o);
  // slime: 12-frame hop cycle (0-3 settle, 4-9 air, 10-11 land)
  vector<Job> sj; Img ss(16 * 48, 6 * 48); static const float sq[12] = {1.0f, 0.97f, 0.94f, 0.80f, 1.22f, 1.16f, 1.04f, 1.0f, 1.08f, 1.14f, 0.72f, 0.88f}, wb[12] = {0, 0.5f, 0.2f, 0, -0.6f, -0.9f, -0.3f, 0.5f, 0.9f, 0.6f, -0.8f, 0.5f};
  for (int f = 0; f < 12; f++) for (int d = 0; d < 8; d++) sj.push_back({buildSlime(sq[f], 0, wb[f], f == 10 || f == 3), d * PI / 4, f * 8 + d});
  runAll(sj, ss, 16, 48, 48, 38); writePAM(out + "/slime.pam", ss);
  printf("%d frames, sheet %dx%d\n", total * 8, sheet.w, sheet.h);
}
