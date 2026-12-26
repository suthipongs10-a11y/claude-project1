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

enum Mat { SKIN, HAIR, SCARF, TUNIC, GOLD, CREAM, LEATHER, PANTS, BOOT, STEEL, SHEATH, SLIME, LEAF, BLADE, DARK, PLATE, RAG, VOID, HORN, ROCK, MOSS, NMAT };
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
  {0x900090, 0xc800c8, 0xff00ff, 0xff60ff, 0xffc0ff}, // blade: pure magenta is a key, the game replaces it with the owner's aura
  {0x0d0b1a, 0x191630, 0x2a2550, 0x463d7c, 0x7a6cb8}, // dark mail
  {0x14131f, 0x2a2a3e, 0x4a4a66, 0x7b7b9c, 0xc0c0de}, // black plate
  {0x1c0a1e, 0x351232, 0x571d49, 0x7f2f60, 0xb04e7c}, // rag
  {0x040308, 0x07050d, 0x0b0814, 0x120e1f, 0x1b152e}, // void face
  {0x3a2c33, 0x6a5550, 0x9f8a76, 0xcfbf9f, 0xf5ecd0}, // horn
  {0x2c2a38, 0x4d4a56, 0x767069, 0xa39b88, 0xd4cbb0}, // rock
  {0x1f3a22, 0x35602a, 0x5a8a35, 0x8cb84a, 0xc6e27a}, // moss
};

enum { ROUNDCONE, ELLIPSOID, BOX, TORUS, TRIANGLE, PANEL };
/** a thin plate of any outline, cut like paper (wings): x and y in its own frame, bend = how much it curls away at its ends. paint = material and brightness at x, y, edge = how far inside the outline */
struct Ink { int mat; float bias; };
struct Flat { vector<V> pts; V mid{0, 0, 0}; float bend = 0; std::function<Ink(float x, float y, float edge)> paint; };
static float outline(const vector<V>& p, float x, float y) { float d = 1e9f; bool in = false; for (size_t i = 0, j = p.size() - 1; i < p.size(); j = i++) { const float ex = p[j].x - p[i].x, ey = p[j].y - p[i].y, wx = x - p[i].x, wy = y - p[i].y, t = clampf((wx * ex + wy * ey) / std::max(1e-6f, ex * ex + ey * ey), 0, 1), bx = wx - ex * t, by = wy - ey * t; d = std::min(d, bx * bx + by * by); if ((p[i].y > y) != (p[j].y > y) && x < ex * wy / ey + p[i].x) in = !in; } return (in ? -1 : 1) * sqrtf(d); }
struct Prim { int type; V a, b; float ra, rb; int mat; float k; int group; float bias; M m; V half; int paint; const Flat* flat = nullptr; };

struct Model {
  vector<Prim> p;
  M headM; V headP; bool eyes = true, closed = false, floor = false; /* floor = what is below y = 0 is under the ground, nobody sees it */ int kind = 0, look = 0; float eyeY = -0.6f;
  M chestM; V chestP; const uint32_t (*pal)[5] = RAMP; // a class can bring its own colours
  struct Mark { V p, n; int w, h; uint32_t c, hi; }; vector<Mark> marks; // whole pixels stamped on the finished frame: eyes, mouths, nostrils
  uint32_t iris = 0x2f7fb8, iris2 = 0x7fd0e6; // the two pixels of an eye below the lash
  size_t arm0 = 0, arm1 = 0; // which shapes are the weapon in the hand
  int from = -1; // a layer: only the shapes from this one on are drawn, the rest just hides them (hats, weapons, hair)
  uint32_t shine = 0; // materials that are light themselves, one bit for each: no shadow falls on them
  struct Seen { float z = -1e9f; int mat = -1; bool rim = false; }; vector<Seen>* seen = nullptr; // what every pixel of the finished frame is, and how near, for those who want to take it apart
  void mark(V p, V n, int w, int h, uint32_t c, uint32_t hi = 0) { marks.push_back({p, n, w, h, c, hi}); }
  void tri(V a, V b, V c, float r, int mat, float bias = 0) { V o = (a + b + c) * (1 / 3.f); M e{a - o, b - o, c - o}; // a thin sheet: wings
    p.push_back({TRIANGLE, o, {}, r, 0, mat, 0, 0, bias, e, {std::max(len(e.x), std::max(len(e.y), len(e.z))), 0, 0}, 0}); }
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
      float bx = len(o) + std::min(std::max(d.x, std::max(d.y, d.z)), 0.f) - q.ra;
      if (q.paint == 4) { // knock the corners off, unevenly: a boulder, not a crate
        V a = {fabsf(l.x) / (q.half.x + q.ra), fabsf(l.y) / (q.half.y + q.ra), fabsf(l.z) / (q.half.z + q.ra)}; float mn = std::min(q.half.x, std::min(q.half.y, q.half.z)) + q.ra, k = 0.10f * ((l.x > 0) - (l.y > 0) + (l.z > 0));
        bx = std::max(bx, std::max((a.x + a.y - 1.42f - k) * 0.7f, std::max((a.y + a.z - 1.46f + k) * 0.7f, (a.x + a.z - 1.40f + k * 0.6f) * 0.7f)) * mn); }
      return bx;
    }
    case TRIANGLE: {
      V o = p - q.a, ba = q.m.y - q.m.x, cb = q.m.z - q.m.y, ac = q.m.x - q.m.z, pa = o - q.m.x, pb = o - q.m.y, pc = o - q.m.z, n = cross(ba, ac);
      auto sg = [](float v) { return v < 0 ? -1.f : 1.f; }; auto e = [](V e, V p) { V d = e * clampf(dot(e, p) / dot(e, e), 0, 1) - p; return dot(d, d); };
      return sqrtf(sg(dot(cross(ba, n), pa)) + sg(dot(cross(cb, n), pb)) + sg(dot(cross(ac, n), pc)) < 2 ? std::min(e(ba, pa), std::min(e(cb, pb), e(ac, pc))) : dot(n, pa) * dot(n, pa) / dot(n, n)) - q.ra;
    }
    default: {
      V l = q.m.inv(p - q.a); l.z /= q.half.z;
      float w = sqrtf(l.x * l.x + l.z * l.z) - q.ra;
      return (sqrtf(w * w + l.y * l.y) - q.rb) * std::min(1.f, q.half.z);
    }
    case PANEL: { V l = q.m.inv(p - q.a); l.z += q.flat->bend * (l.x * l.x + l.y * l.y * 0.4f); const float d = outline(q.flat->pts, l.x + q.flat->mid.x, l.y + q.flat->mid.y), w = fabsf(l.z); return ((d > 0 ? sqrtf(d * d + w * w) : w) - q.ra) * (q.flat->bend ? 0.8f : 1.f); }
  }
}
struct Hit { float d; int prim; };
static Hit mapScene(const Model& m, V p, const short* only = nullptr, int count = 0) { // `only` = the shapes a ray can touch at all
  float best = 1e9; int bi = -1; float gd[16]; bool gu[16] = {};
  int gi[16]; float gb[16];
  for (int j = 0, n = only ? count : (int)m.p.size(); j < n; j++) {
    const int i = only ? only[j] : j; const Prim& q = m.p[i]; float d = sdPrim(q, p);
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
struct Foot { V pos; float pitch = 0, yaw = 0; V knee{}; }; // yaw = the toes point outwards or inwards; knee = where this knee points, when it is not where kneeOut says
struct Pose {
  V pelvis{0, 0, 0}; float pyaw = 0, plean = 0, proll = 0, cyaw = 0, clean = 0, croll = 0, hpitch = 0, hyaw = 0, hroll = 0;
  Limb arm[2]; Foot foot[2]{{{3, 2.2f, 0.6f}}, {{-3, 2.2f, -0.6f}}}; float kneeOut = 0.12f;
  V scarfDir{0, -1, -0.25f}; float scarfAmp = 0.8f, scarfPhase = 0; float hairLift = 0, hairBack = 0; bool closed = false; float hairPhase = 0;
  float sword = 0; V swordDir{0, 0, 1};
  float off = 0; V offDir{0, 0, 1}; float draw = -1, grip = 0, flip = 0, stow = 0; // the other classes: left hand, bow string, reverse grip, somersault, weapon on the back
  bool floor = false; // sitting or lying: loose cloth lies down on the ground (wear/rest.h)
  float laid = 0; V lay[2], layDir[2]; // 1 = the weapon (0 = in the left, 1 = in the right hand) is not held but lies or leans here
  float tilt = 0, roll = 0, spin = 0, lift = 0; V slide{}; // a fallen body: turned about itself, laid down (- on its back, + on its face), turned on the ground
  float hatOff = 0; V hatAt{}; float hatTurn = 0, hatLean = 0, toy = 0; // where the hat rolls to; toy = a coin in the air (+) or coins on the ground (-)
};
static Pose lerpPose(const Pose& a, const Pose& b, float t) {
  Pose r = a;
#define L(f) r.f = mixf(a.f, b.f, t)
  r.pelvis = mix(a.pelvis, b.pelvis, t); L(pyaw); L(plean); L(proll); L(cyaw); L(clean); L(croll); L(hpitch); L(hyaw); L(hroll); L(kneeOut);
  for (int i = 0; i < 2; i++) { L(arm[i].swing); L(arm[i].abduct); L(arm[i].bend); r.arm[i].target = mix(a.arm[i].target, b.arm[i].target, t);
    r.arm[i].pole = mix(a.arm[i].pole, b.arm[i].pole, t); r.foot[i].pos = mix(a.foot[i].pos, b.foot[i].pos, t); L(foot[i].pitch); L(foot[i].yaw); r.foot[i].knee = mix(a.foot[i].knee, b.foot[i].knee, t); r.lay[i] = mix(a.lay[i], b.lay[i], t); r.layDir[i] = mix(a.layDir[i], b.layDir[i], t); }
  r.scarfDir = mix(a.scarfDir, b.scarfDir, t); L(scarfAmp); L(hairLift); L(hairBack); r.off = std::max(a.off, b.off); r.offDir = mix(a.offDir, b.offDir, t); L(flip); r.sword = std::max(a.sword, b.sword); r.swordDir = mix(a.swordDir, b.swordDir, t);
  r.floor = a.floor || b.floor; L(laid); L(tilt); L(roll); L(spin); L(lift); r.slide = mix(a.slide, b.slide, t); L(hatOff); r.hatAt = mix(a.hatAt, b.hatAt, t); L(hatTurn); L(hatLean);
  for (int i = 0; i < 2; i++) r.arm[i].ik = a.arm[i].ik || b.arm[i].ik;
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

/** which way knee i points, seen from the hips */
static V kneeOf(const Pose& q, int i) { const V k = q.foot[i].knee; return dot(k, k) > 0 ? k : V{(i ? -1.f : 1.f) * q.kneeOut, 0.05f, 1}; }
static Model buildHero(const Pose& q, int look = 0) { // look 1 = the shade: same bones, black plate, horns, no face
  Model m; m.closed = q.closed; const bool sh = look == 1; m.look = look; if (sh) m.eyes = false;
  const int PANTS = sh ? DARK : ::PANTS, BOOT = sh ? PLATE : ::BOOT, LEATHER = sh ? DARK : ::LEATHER, TUNIC = sh ? DARK : ::TUNIC, CREAM = sh ? DARK : ::CREAM, SKIN = sh ? VOID : ::SKIN, SCARF = sh ? RAG : ::SCARF, GOLD = sh ? PLATE : ::GOLD, STEEL = sh ? PLATE : ::STEEL, HAIR = sh ? PLATE : ::HAIR;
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
    V pole = norm(rotY(rad(q.pyaw)) * kneeOf(q, i));
    V kn = ik(hip, ank, 6.9f, 7.4f, pole);
    M Rf = mul(rotY(rad(q.pyaw * 0.4f + s * 7 + q.foot[i].yaw)), rotX(rad(-q.foot[i].pitch)));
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
    if (i == 1 && q.sword > 0) { // drawn blade: grip, guard, long bright edge
      V d = norm(q.swordDir); V sd = norm(cross(d, fabsf(d.y) > 0.92f ? V{0, 0, 1} : V{0, 1, 0})); V g = q.laid > 0 ? q.lay[1] : W + hd * 0.9f; m.arm0 = m.p.size(); float L = q.sword * (sh ? 21.f : 19.f);
      m.cone(g - d * 2.4f, g + d * 1.8f, 0.85f, 0.85f, sh ? DARK : SCARF); m.cone(g + d * 2.2f - sd * 2.5f, g + d * 2.2f + sd * 2.5f, 0.8f, 0.8f, sh ? PLATE : GOLD, 0, 0, 0.1f);
      m.cone(g + d * 3.0f, g + d * (3.0f + L * 0.72f), 1.55f, 1.45f, BLADE); m.cone(g + d * (3.0f + L * 0.72f), g + d * (3.0f + L), 1.45f, 0.35f, BLADE); m.arm1 = m.p.size(); }
    if (i == 0 || sh) { // layered steel pauldron on the left shoulder only
      M Rs = mul(Rc, rotZ(rad(s * 28)));
      m.ell(S + Rc * V{s * 0.7f, 0.9f, 0}, Rs, {3.5f, 2.3f, 3.4f}, STEEL, 0, 0, 0.02f);
      m.ell(S + Rc * V{s * 1.6f, -0.6f, 0}, Rs, {3.0f, 1.9f, 3.1f}, STEEL, 0, 0, -0.08f);
      m.torus(S + Rc * V{s * 0.7f, 0.3f, 0}, Rs, 3.2f, 0.45f, 1, GOLD);
    } else m.ell(S + Rc * V{s * 0.2f, 0.2f, 0}, Rc, {2.95f, 2.7f, 2.95f}, TUNIC, 0, 0, 0.03f);
  }
  // sword on the back
  if (!sh) {
    M Rs = mul(Rc, rotZ(rad(-36)));
    V c = C + Rc * V{0.2f, -0.6f, -5.6f};
    m.box(c + Rs * V{0, -2.6f, 0}, Rs, {0.9f, 8.4f, 0.35f}, 0.55f, SHEATH, 0, 0.04f);
    m.box(c + Rs * V{0, -10.6f, 0}, Rs, {1.0f, 0.8f, 0.4f}, 0.6f, GOLD);
    if (q.sword <= 0) {
      m.box(c + Rs * V{0, 6.6f, 0}, Rs, {2.7f, 0.45f, 0.5f}, 0.5f, GOLD, 0, 0.05f);
      m.cone(c + Rs * V{0, 7.4f, 0}, c + Rs * V{0, 11.0f, 0}, 0.85f, 0.8f, SCARF, 0, 0, -0.05f);
      m.ell(c + Rs * V{0, 12.2f, 0}, Rs, {1.35f, 1.35f, 1.2f}, GOLD, 0, 0, 0.08f); }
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
  if (sh) { // great helm with a slit of light, and two horns
    m.ell(hp(0, 1.4f, -0.8f), Rh, {8.2f, 8.0f, 7.9f}, PLATE, 7, 1.0f); m.ell(hp(0, -3.8f, 0.4f), Rh, {6.6f, 4.6f, 6.6f}, PLATE, 7, 1.0f, -0.06f);
    m.cone(hp(0, 8.6f, 3.6f), hp(0, -5.6f, 7.6f), 0.9f, 0.7f, PLATE, 0, 0, 0.18f);
    m.cone(hp(-5.4f, -0.3f, 5.9f), hp(-1.4f, -1.4f, 7.5f), 0.95f, 0.8f, BLADE, 0, 0, 0.1f); m.cone(hp(5.4f, -0.3f, 5.9f), hp(1.4f, -1.4f, 7.5f), 0.95f, 0.8f, BLADE, 0, 0, 0.1f);
    for (int s = -1; s <= 1; s += 2) { V a = hp(s * 6.6f, 4.4f, -0.6f), b = hp(s * 11.4f, 7.4f, -0.8f), c = hp(s * 12.6f, 13.6f, 0.6f); m.cone(a, b, 2.3f, 1.8f, HORN); m.cone(b, c, 1.8f, 0.4f, HORN); }
    return m; }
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

// ------------------------------------------------------------------ golem: loose boulders held together by light
struct GP { float bob = 0, lean = 0, yaw = 0, sway = 0, arm[2] = {0, 0}, out[2] = {16, 16}, bend[2] = {24, 24}, lift[2] = {0, 0}, step[2] = {0, 0}, open = 0; };
static Model buildGolem(const GP& q) {
  Model m; m.kind = 2; m.eyes = false; V P{q.sway, 27 + q.bob, 0}; M Rp = mul(rotY(rad(q.yaw * 0.5f)), rotX(rad(q.lean * 0.5f))), Rc = mul(rotY(rad(q.yaw)), mul(rotX(rad(q.lean)), rotZ(rad(q.sway * -1.2f))));
  V C = P + Rc * V{0, 21, 1}; float o = 1.0f + q.open * 2.4f;
  for (int i = 0; i < 2; i++) { float s = i ? -1 : 1; V hip = P + Rp * V{s * 9.5f, -3, 0}, ft{s * 11.5f, 4 + q.lift[i], q.step[i]}, kn = mix(hip, ft, 0.48f) + V{s * 1.6f, 1, 3};
    m.box(mix(hip, kn, 0.6f), mul(Rp, rotZ(rad(s * 8))), {4.6f, 5.4f, 4.8f}, 2.9f, ROCK, 0, -0.04f); m.box(mix(kn, ft, 0.55f), rotY(rad(s * 9)), {5.6f, 5.6f, 5.8f}, 2.9f, ROCK, 0, 0.03f); m.box(ft + V{0, -0.4f, 2}, rotY(rad(s * 9)), {6.4f, 2.4f, 7.6f}, 2.5f, ROCK, 0, -0.05f); m.cone(hip, kn, 3.0f, 2.6f, BLADE); }
  m.ell(P + V{0, 1, 0}, Rp, {10, 7.5f, 8.5f}, ROCK, 0, 0, -0.08f); m.cone(P + V{0, 6, 0}, C + Rc * V{0, -7, 0}, 5.4f, 6.0f, BLADE);
  // chest: a split slab around the core
  for (int s = -1; s <= 1; s += 2) { m.box(C + Rc * V{s * (9.6f + o), 1.5f, 0}, mul(Rc, rotZ(rad(s * -9))), {7.4f, 10.4f, 9.0f}, 3.9f, ROCK, 0, s > 0 ? 0.03f : -0.02f); m.ell(C + Rc * V{s * (12.6f + o), 11.5f, -1}, Rc, {8.2f, 3.2f, 8.4f}, MOSS, 0, 0, 0.02f); m.box(C + Rc * V{s * (6.4f + o), -9.6f, 2.5f}, mul(Rc, rotZ(rad(s * 14))), {4.4f, 3.8f, 6.2f}, 2.7f, ROCK, 0, -0.03f); }
  m.ell(C + Rc * V{0, 1.0f, 8.4f}, Rc, {4.6f + o * 0.6f, 6.0f + o * 0.6f, 4.0f}, BLADE, 0, 0, 0.1f); m.ell(C + Rc * V{0, 0, 0}, Rc, {7.5f + o, 9, 7}, BLADE, 0, 0, -0.1f);
  m.box(C + Rc * V{0, 11.4f, 3.4f}, Rc, {5.0f, 2.6f, 5.0f}, 2.5f, ROCK, 0, 0.06f);
  // head: a low brow over two lit eyes
  M Rh = mul(Rc, rotX(rad(-q.lean * 0.5f))); V H = C + Rc * V{0, 18.6f, 5.4f}; m.box(H, Rh, {5.6f, 4.0f, 4.6f}, 3.0f, ROCK, 0, 0.02f); m.box(H + Rh * V{0, 4.4f, 1.8f}, Rh, {6.8f, 1.2f, 5.0f}, 2.0f, ROCK, 0, 0.08f); for (int s = -1; s <= 1; s += 2) m.cone(H + Rh * V{s * 7.5f, 4.5f, -1}, H + Rh * V{s * 12.5f, 10.5f, -3}, 3.0f, 0.8f, HORN); m.ell(H + Rh * V{-1.5f, 6.4f, -0.6f}, Rh, {6.2f, 2.0f, 5.2f}, MOSS);
  for (int s = -1; s <= 1; s += 2) m.ell(H + Rh * V{s * 3.5f, 0.2f, 7.6f}, Rh, {2.3f, 1.7f, 1.4f}, BLADE, 0, 0, 0.3f);
  // arms: upper stone, light, forearm slab, fist
  for (int i = 0; i < 2; i++) { float s = i ? -1 : 1; V S = C + Rc * V{s * (20.5f + o), 7.4f, 0}; M R = mul(Rc, mul(rotZ(rad(s * q.out[i])), rotX(rad(-q.arm[i])))); V E = S + R * V{0, -17, 0}; M R2 = mul(R, rotX(rad(-q.bend[i]))); V W = E + R2 * V{0, -17, 0};
    m.box(S + R * V{0, 0.5f, 0}, mul(R, rotZ(rad(s * 14))), {6.2f, 5.6f, 6.6f}, 3.5f, ROCK, 0, 0.05f); m.ell(S + R * V{s * 1.0f, 6.6f, 0}, R, {6.0f, 2.2f, 6.0f}, MOSS); m.cone(S, E, 3.2f, 3.0f, BLADE); m.box(mix(S, E, 0.62f), R, {4.0f, 3.8f, 4.2f}, 2.7f, ROCK, 0, -0.03f); m.cone(E, W, 3.0f, 3.4f, BLADE);
    m.box(mix(E, W, 0.52f), mul(R2, rotY(rad(12))), {5.6f, 5.8f, 5.8f}, 3.1f, ROCK, 0, 0.03f); m.box(W + R2 * V{0, -4.0f, 0.6f}, R2, {5.8f, 4.6f, 5.8f}, 3.5f, ROCK, 0, -0.01f); }
  // rubble grown onto the big stones breaks up the straight edges
  static const float rub[][5] = {{-17, 6, 8, 3.4f, 0.05f}, {15.5f, -3, 8.6f, 3.0f, -0.05f}, {-13, -7, 8.4f, 2.8f, 0.02f}, {18.4f, 9, 6, 3.2f, 0.08f}, {-8, 10.4f, -8.6f, 3.6f, 0.0f}, {10, 4, -9.4f, 3.8f, -0.06f}, {-14, -2, -8, 3.4f, 0.04f}, {5, -8, -8.6f, 3.0f, 0.03f}};
  for (auto& r : rub) m.ell(C + Rc * V{r[0] + (r[0] > 0 ? o : -o), r[1], r[2]}, mul(Rc, rotZ(r[0])), {r[3] * 1.2f, r[3], r[3]}, ROCK, 0, 0, r[4]);
  for (auto& p : m.p) if (p.type == BOX && p.mat == ROCK) p.paint = 4;
  m.headP = H; m.headM = Rh; m.chestM = Rc; m.chestP = C; return m; }

// ------------------------------------------------------------------ renderer
static const float CAM_PITCH = rad(27);
struct Img { int w, h; vector<uint8_t> px; Img(int w, int h) : w(w), h(h), px(w * h * 4, 0) {}
  uint8_t* at(int x, int y) { return &px[(y * w + x) * 4]; } };

static int paintMat(const Model& m, const Prim& q, V p) {
  if (q.paint == 1) { float t; sdPrim(q, p, &t); if (t > 0.97f && dot(p - q.b, norm(q.b - q.a)) > 1.9f) return m.look ? RAG : GOLD; }
  if (q.paint == 2) { V l = m.chestM.inv(p - m.chestP); if (l.z > 1 && fabsf(l.x) < 0.75f && l.y < 3.6f) return m.look ? BLADE : CREAM; }
  if (q.paint == 3) { if (p.y < 0.75f) return m.look ? DARK : PANTS; }
  if (q.paint == 4) { V l = q.m.inv(p - q.a); float seed = q.half.x * 3.1f + q.half.y * 1.7f, big = q.half.y > 9 ? 1.f : 0.62f; // glowing veins
    float u = fabsf(l.x) * q.half.z > fabsf(l.z) * q.half.x ? l.z : l.x, vein = fabsf(u * 0.8f + 2.4f * sinf(l.y * 0.42f + seed) + 1.2f * sinf(l.y * 1.1f + seed * 2)); if (vein < 0.66f * big && q.half.y > 3.4f && fabsf(l.y) < q.half.y * 0.9f) return BLADE; }
  if (q.paint == 5) { float n = sinf(p.x * 1.1f + p.y * 0.7f) + sinf(p.y * 1.3f - p.z * 0.9f + 2) + sinf(p.z * 1.2f + p.x * 0.6f + 4); if (n > 0.75f) return LEAF; } // foliage: tufts in a second green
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
  // a ball round every shape, to find quickly what can reach a point's light: nothing further than 5.5 from its shadow ray does
  struct Ball { V c; float r; }; vector<Ball> balls; for (auto& q : m.p) balls.push_back({q.type == ROUNDCONE ? (q.a + q.b) * 0.5f : q.a, 5.5f + q.k + (q.type == ROUNDCONE ? len(q.b - q.a) * 0.5f + std::max(q.ra, q.rb) : q.type == TORUS ? q.ra + q.rb : q.type == ELLIPSOID ? std::max(q.half.x, std::max(q.half.y, q.half.z)) : len(q.half) + q.ra)});
  // screen bounds
  float x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (auto& q : m.p) for (int e = 0; e < 2; e++) {
    if (e && q.type != ROUNDCONE) break; V v = toView(e ? q.b : q.a);
    float r = q.type == ROUNDCONE ? std::max(q.ra, q.rb) : q.type == TORUS ? q.ra + q.rb : len(q.half) + q.ra;
    x0 = std::min(x0, v.x - r); x1 = std::max(x1, v.x + r); y0 = std::min(y0, v.y - r); y1 = std::max(y1, v.y + r); }
  for (int py = 0; py < Hh; py++) for (int px = 0; px < W; px++) {
    float vx = px - W / 2 + 0.5f, vy = baseY - py - 0.5f;
    if (vx < x0 - 1 || vx > x1 + 1 || vy < y0 - 1 || vy > y1 + 1) continue;
    short only[160]; int count = 0; bool near = m.from < 0; /* of a layer only the pixels round its own shapes matter: a few more on every side for lines and despeckling */ { V o = toModel({vx, vy, 0}); for (int i = 0; i < (int)m.p.size() && count < 160; i++) { const Prim& q = m.p[i]; // shapes whose bounds cross this pixel's ray
      V e = q.type == ROUNDCONE ? q.b - q.a : V{0, 0, 0}, w = o - q.a; e = e - D * dot(e, D); w = w - D * dot(w, D); float l2 = dot(e, e), t = l2 > 1e-6f ? clampf(dot(w, e) / l2, 0, 1) : 0, r = q.type == ROUNDCONE ? std::max(q.ra, q.rb) : q.type == TORUS ? q.ra + q.rb : len(q.half) + q.ra; const float far = len(w - e * t) - r - q.k; if (far < 1.2f) only[count++] = (short)i; if (i >= m.from && far < 5.2f) near = true; } }
    if (!count || !near) continue;
    int votes[NMAT] = {}, hits = 0; float lum[NMAT] = {}, dep[NMAT] = {}; int prm[NMAT];
    for (int s = 0; s < SS * SS; s++) {
      float ax = vx + ((s % SS) + 0.5f) / SS - 0.5f, ay = vy + ((s / SS) + 0.5f) / SS - 0.5f;
      V o = toModel({ax, ay, 70}); float t = 0; Hit h{0, -1}; bool ok = false;
      for (int i = 0; i < 70; i++) { h = mapScene(m, o + D * t, only, count); if (h.d < 0.03f) { ok = true; break; } t += h.d * 0.92f; if (t > 140) break; }
      if (!ok) continue;
      V p = o + D * t; if (m.floor && p.y < 0) continue; const float e = 0.12f; short by[320]; int nb = 0; for (int i = 0; i < (int)balls.size() && nb < 320; i++) { V w = balls[i].c - p; w = w - L * clampf(dot(w, L), 0, 16.5f); if (dot(w, w) < balls[i].r * balls[i].r) by[nb++] = (short)i; }
      V n = norm(V{1, -1, -1} * mapScene(m, p + V{e, -e, -e}, by, nb).d + V{-1, -1, 1} * mapScene(m, p + V{-e, -e, e}, by, nb).d +
                 V{-1, 1, -1} * mapScene(m, p + V{-e, e, -e}, by, nb).d + V{1, 1, 1} * mapScene(m, p + V{e, e, e}, by, nb).d);
      float ao = 0; for (int k = 1; k <= 3; k++) { float hh = k * 1.5f; ao += clampf((hh - mapScene(m, p + n * hh, by, nb).d) / hh, 0, 1) / k; }
      ao = 1 - 0.42f * ao;
      float sh = 1; { float tt = 1.2f; for (int k = 0; k < 9 && tt < 16; k++) { float d = mapScene(m, p + n * 0.4f + L * tt, by, nb).d; sh = std::min(sh, 5 * d / tt); if (sh < 0.02f) break; tt += clampf(d, 0.6f, 3); } sh = clampf(sh, 0, 1); }
      float nl = dot(n, L); float diff = clampf(nl * 0.62f + 0.38f, 0, 1); diff = mixf(std::min(diff, 0.36f), diff, 0.25f + 0.75f * sh);
      float rim = clampf(dot(n, R), 0, 1); rim = rim * rim * 0.22f;
      const Prim& q = m.p[h.prim]; int mt = paintMat(m, q, p); float ink = 0; if (q.flat && q.flat->paint) { const V at = q.m.inv(p - q.a) + q.flat->mid; const Ink k = q.flat->paint(at.x, at.y, -outline(q.flat->pts, at.x, at.y)); if (k.mat >= 0) mt = k.mat; ink = k.bias; }
      float l = (0.10f + 0.98f * diff) * ao + rim + q.bias + ink; if (m.shine >> mt & 1) l = 0.42f + 0.40f * fabsf(dot(n, D)) + q.bias + ink;
      if (mt == STEEL || (mt == GOLD && q.type != ROUNDCONE) || mt == SLIME) { V hv = norm(L + D * -1.f); float sp2 = powf(clampf(dot(n, hv), 0, 1), mt == SLIME ? 40.f : 14.f); l += sp2 * 0.55f; }
      if (mt == HAIR) l = l * 0.92f + 0.03f;
      if (mt == BLADE) l = 0.12f + 1.02f * clampf(-dot(n, D), 0, 1) * (m.kind == 2 ? clampf(ao * 1.15f, 0.3f, 1) : 1) + q.bias * 0.5f; // bright in the middle, coloured at the edge
      if (mt == PLATE) { V hv = norm(L + D * -1.f); l += powf(clampf(dot(n, hv), 0, 1), 18.f) * 0.45f; }
      if (mt == VOID) l = 0.2f;
      if (mt == SLIME) l += clampf(-n.y, 0, 1) * 0.25f + (1 - fabsf(dot(n, D))) * 0.12f;
      votes[mt]++; hits++; lum[mt] += l; dep[mt] += 70 - t; prm[mt] = h.prim;
    }
    if ((hits + votes[BLADE]) * 2 < SS * SS) continue;
    int b = 0; float bw = -1; for (int k = 0; k < NMAT; k++) { float w = votes[k] * (k == BLADE ? 2.2f : k == GOLD ? 1.5f : k == SKIN ? 1.1f : 1.f); if (w > bw) { bw = w; b = k; } }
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
  auto mine = [&](const Cell& q) { return q.mat >= 0 && q.prim >= m.from; };
  for (int y = 0; y < Hh; y++) for (int x = 0; x < W; x++) if (mine(c[y * W + x])) put(x, y, hex(m.pal[c[y * W + x].mat][lv[y * W + x]]));
  if (m.from >= 0) for (int y = 0; y < Hh; y++) for (int x = 0; x < W; x++) { const Cell& q = c[y * W + x]; if (q.mat < 0 || mine(q)) continue; int bm = -1; // the line where a layer lies on the body
    for (int k = 0; k < 4; k++) { Cell* n = at(x + dx[k], y + dy[k]); if (n && mine(*n) && n->z - q.z > 0.7f) bm = n->mat; }
    if (bm < 0) continue; if (q.mat == SKIN) { put(x, y, hex(m.pal[SKIN][std::max(0, lv[y * W + x] - 1)])); continue; } RGB d = hex(m.pal[bm][0]); put(x, y, {(uint8_t)(d.r * 0.5f + 10), (uint8_t)(d.g * 0.5f + 6), (uint8_t)(d.b * 0.5f + 16)}); }
  // selective outline: coloured, lighter on the lit side
  for (int y = 0; y < Hh; y++) for (int x = 0; x < W; x++) { if (c[y * W + x].mat >= 0) continue; int bm = -1; bool lit = false; float bz = -1e9;
    for (int k = 0; k < 4; k++) { Cell* n = at(x + dx[k], y + dy[k]); if (n && mine(*n) && n->z > bz) { bz = n->z; bm = n->mat; lit = (k == 0 || k == 2) && lv[(y + dy[k]) * W + x + dx[k]] >= 3; } }
    if (bm < 0) continue; if (bm == BLADE) { put(x, y, hex(0x600060)); continue; } RGB d = hex(m.pal[bm][0]); float f = lit ? 0.80f : 0.50f;
    put(x, y, {(uint8_t)(d.r * f + 10), (uint8_t)(d.g * f + 6), (uint8_t)(d.b * f + 16)}); }
  if (m.seen) { m.seen->assign(W * Hh, {}); for (int y = 0; y < Hh; y++) for (int x = 0; x < W; x++) { auto& s = (*m.seen)[y * W + x]; const Cell& q = c[y * W + x]; if (q.mat >= 0) { s = {q.z, q.mat, false}; continue; } for (int k = 0; k < 4; k++) { Cell* n = at(x + dx[k], y + dy[k]); if (n && n->mat >= 0 && n->z > s.z) s = {n->z, n->mat, true}; } } }
  // face: eyes are stamped, never sampled, so they stay crisp in every direction
  auto stamp = [&](V local, int facingSide) {
    V nrm = m.headM * norm(V{local.x, 0, local.z}); V vn = toView(nrm); if (vn.z < 0.20f) return;
    float side = vn.x; bool slim = fabsf(side) > 0.80f && vn.z < 0.7f; if (slim && !m.kind) local.z -= 1.5f; // profile: pull the eye in from the silhouette
    V v = toView(m.headP + m.headM * local); int ex = (int)floorf(v.x + W / 2), ey = (int)floorf(baseY - v.y);
    auto on = [&](int x, int y) { Cell* q = at(x, y); return q && q->mat == (m.kind ? SLIME : SKIN); };
    const RGB lash = hex(0x2a1a2e), iris = hex(m.iris), iris2 = hex(m.iris2), white = hex(0xffffff);
    int w = slim ? 1 : 2; int dirx = side >= 0 ? 0 : -1; if (slim) dirx = 0;
    for (int i = 0; i < w; i++) { int x = ex + i + dirx;
      if (m.kind) { for (int k = 0; k < 3; k++) if (on(x, ey - 1 + k)) put(x, ey - 1 + k, m.closed ? (k == 1 ? hex(0x0c3b30) : hex(m.pal[SLIME][3])) : hex(0x0a2a26)); if (!m.closed && i == 0 && on(x, ey - 1)) put(x, ey - 1, white); continue; }
      if (m.closed) { if (on(x, ey + 1)) put(x, ey + 1, lash); continue; }
      if (on(x, ey - 1)) put(x, ey - 1, lash);
      if (on(x, ey)) put(x, ey, i == 0 && !slim ? white : lash);
      if (on(x, ey + 1)) put(x, ey + 1, iris);
      if (on(x, ey + 2)) put(x, ey + 2, iris2);
    } (void)facingSide; };
  if (m.eyes && m.from < 0) {
    float ex = m.kind ? 3.6f : 3.1f, ez = m.kind ? 8.2f : 6.3f, ey = m.kind ? 0.8f : -1.0f;
    stamp({ex, ey, ez}, 1); stamp({-ex, ey, ez}, -1);
    if (m.kind) { V mo = toView(m.headP + V{0, -1.6f, 8.6f}); if (toView({0, 0, 1}).z > 0.35f) { int mx = (int)floorf(mo.x + W / 2), my = (int)floorf(baseY - mo.y); put(mx, my, hex(0x0a2a26)); put(mx - 1, my, hex(0x0a2a26)); } }
  }
  for (auto& d : m.marks) { V n = toView(d.n); if (n.z < 0.22f) continue; V v = toView(d.p); int w = n.z < 0.55f ? std::max(1, d.w - 1) : d.w, x0 = (int)floorf(v.x + W / 2 - (w - 1) * 0.5f), y0 = (int)floorf(baseY - v.y - (d.h - 1) * 0.5f);
    for (int j = 0; j < d.h; j++) for (int i = 0; i < w; i++) { Cell* q = at(x0 + i, y0 + j); if (q && mine(*q) && q->z < v.z + 3) put(x0 + i, y0 + j, hex(d.hi && !i && !j ? d.hi : d.c)); } }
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

// ------------------------------------------------------------------ fighting
// Every strike is a short list of keys: where the sword hand is, where the blade points, how the hips and chest wind up.
struct Key { float t; V hand, dir, off; float pyaw, cyaw, lean; V pelvis, f0, f1; float hair; V scarf; bool both; };
static Pose keyed(const Key* k, int n, float t) {
  int i = 0; while (i < n - 2 && t > k[i + 1].t) i++; float u = clampf((t - k[i].t) / (k[i + 1].t - k[i].t), 0, 1); const Key &a = k[i], &b = k[i + 1]; Pose p;
  p.sword = 1; p.swordDir = norm(mix(norm(a.dir), norm(b.dir), u)); p.pyaw = mixf(a.pyaw, b.pyaw, u); p.cyaw = mixf(a.cyaw, b.cyaw, u); p.plean = mixf(a.lean, b.lean, u); p.pelvis = mix(a.pelvis, b.pelvis, u);
  V h = mix(a.hand, b.hand, u); { float ra = sqrtf(a.hand.x * a.hand.x + a.hand.z * a.hand.z), rb = sqrtf(b.hand.x * b.hand.x + b.hand.z * b.hand.z), rr = sqrtf(h.x * h.x + h.z * h.z), want = mixf(ra, rb, u); if (rr > 2) { h.x *= want / rr; h.z *= want / rr; } } // keep the hand on its arc
  p.arm[1].ik = true; p.arm[1].target = h; p.arm[1].pole = {-1.0f, -0.6f, -0.5f}; p.arm[0].ik = true; p.arm[0].target = b.both ? h + V{1.4f, -1.2f, -0.4f} : mix(a.off, b.off, u); p.arm[0].pole = {1.0f, -0.6f, -0.6f};
  auto foot = [](V v) { return Foot{{v.x, 2.2f + std::max(0.f, v.y), v.z}, v.y < 0 ? v.y * 8 : 0}; }; p.foot[0] = foot(mix(a.f0, b.f0, u)); p.foot[1] = foot(mix(a.f1, b.f1, u)); p.kneeOut = 0.35f; p.hyaw = -p.cyaw * 0.55f - p.pyaw * 0.5f; p.hpitch = -p.plean * 0.25f;
  p.hairBack = mixf(a.hair, b.hair, u); p.hairLift = 0.25f * p.hairBack; p.scarfDir = norm(mix(a.scarf, b.scarf, u)); p.scarfAmp = 1.2f; p.scarfPhase = t * 0.8f; p.hairPhase = t; return p; }
static Pose slashA(float t) { static const Key k[] = { // right to left
  {0.00f, {-10, 29, -4}, {-0.5f, 0.55f, -0.8f}, {7, 24, 7}, -16, -40, 6, {-0.6f, -1.6f, -1}, {3.2f, 0, 4.5f}, {-3.6f, 0, -4.5f}, 0.1f, {0.2f, -1, -0.5f}, false},
  {0.22f, {-11, 29, 0}, {-0.9f, 0.3f, -0.35f}, {7, 24, 6}, -14, -34, 10, {-0.3f, -2.0f, 0}, {3.2f, 0, 5.5f}, {-3.6f, 0, -5}, 0.1f, {0.4f, -0.8f, -0.7f}, false},
  {0.40f, {-5, 26, 12}, {-0.55f, 0.0f, 0.9f}, {8, 23, 0}, 2, 0, 16, {0, -3.0f, 1.6f}, {3.4f, 0, 7.5f}, {-3.6f, -4, -6.5f}, 0.8f, {0.8f, -0.3f, -0.9f}, false},
  {0.56f, {6, 24, 11}, {0.75f, -0.08f, 0.7f}, {8, 23, -5}, 14, 26, 16, {0.3f, -3.2f, 2}, {3.4f, 0, 7.5f}, {-3.6f, -5, -7}, 0.9f, {0.9f, -0.2f, -0.7f}, false},
  {1.00f, {9, 23, 5}, {0.95f, -0.18f, -0.15f}, {7, 22, -7}, 18, 34, 12, {0.3f, -2.6f, 1.6f}, {3.4f, 0, 7}, {-3.6f, -4, -6.5f}, 0.3f, {0.5f, -0.8f, -0.6f}, false}}; return keyed(k, 5, t); }
static Pose slashB(float t) { static const Key k[] = { // low left, up to high right
  {0.00f, {9, 19, 4}, {0.8f, -0.45f, -0.15f}, {8, 22, -6}, 18, 36, 14, {0.4f, -3.2f, 1.4f}, {3.4f, 0, 6}, {-3.6f, -3, -6}, 0.3f, {0.5f, -0.8f, -0.6f}, false},
  {0.20f, {9, 18, 6}, {0.75f, -0.5f, 0.35f}, {8, 21, -7}, 18, 36, 16, {0.4f, -3.6f, 1.4f}, {3.4f, 0, 6}, {-3.6f, -3, -6}, 0.3f, {0.5f, -0.8f, -0.6f}, false},
  {0.38f, {0, 27, 12.5f}, {0.05f, 0.12f, 1}, {8, 25, -2}, 2, 4, 9, {0, -1.8f, 2}, {3.2f, -3, 1}, {-3.2f, 0, 6}, 0.7f, {-0.6f, -0.5f, -0.9f}, false},
  {0.55f, {-9, 36, 8}, {-0.7f, 0.62f, 0.4f}, {7, 27, 5}, -14, -26, 2, {-0.3f, -0.6f, 2}, {3.2f, -5, -2}, {-3.2f, 0, 7}, 0.7f, {-0.9f, -0.3f, -0.7f}, false},
  {1.00f, {-11, 37, 1}, {-0.75f, 0.6f, -0.45f}, {7, 26, 7}, -20, -34, 0, {-0.4f, -0.6f, 1.6f}, {3.2f, -4, -2}, {-3.2f, 0, 6.6f}, 0.2f, {-0.3f, -0.9f, -0.5f}, false}}; return keyed(k, 5, t); }
static Pose slashC(float t) { static const Key k[] = { // both hands, straight down
  {0.00f, {-5, 40, -2}, {-0.25f, 0.6f, -0.9f}, {0, 0, 0}, -8, -14, -4, {0, 0.6f, 0}, {3.0f, 3.5f, 3}, {-3.2f, -3, -3}, 0, {0, -1, -0.4f}, true},
  {0.26f, {-2, 43, -3}, {0, 0.5f, -1}, {0, 0, 0}, -4, -8, -10, {0, 1.6f, 0}, {3.0f, 5.5f, 4}, {-3.2f, -4, -3}, -0.2f, {0, -0.7f, -0.6f}, true},
  {0.42f, {-1, 36, 12}, {0, 0.6f, 0.9f}, {0, 0, 0}, 0, 0, 12, {0, 0, 2}, {3.4f, 1, 7}, {-3.6f, -5, -6}, 0.7f, {0, 0.5f, -1}, true},
  {0.54f, {-1, 17, 13}, {0, -0.32f, 1}, {0, 0, 0}, 2, 4, 30, {0, -5.6f, 2.6f}, {4.0f, 0, 8}, {-4.0f, -5, -7}, 1.1f, {0, 1, -0.7f}, true},
  {1.00f, {-1, 16, 12.5f}, {0, -0.28f, 1}, {0, 0, 0}, 2, 4, 26, {0, -5.0f, 2.4f}, {4.0f, 0, 8}, {-4.0f, -5, -7}, 0.4f, {0, -0.3f, -1}, true}}; return keyed(k, 5, t); }
static Pose raisePose(float t) { static const Key k[] = { // blade to the sky
  {0.00f, {-8, 26, 5}, {-0.4f, 0.5f, 0.8f}, {7, 23, 3}, -6, -10, 4, {0, -1.8f, 0}, {3.4f, 0, 2.5f}, {-3.4f, 0, -2.5f}, 0, {0, -1, -0.4f}, false},
  {0.40f, {-5, 43, 3}, {-0.05f, 1, 0.06f}, {8, 21, -4}, 4, 10, -5, {0, 0.2f, 0}, {3.4f, 0, 2.5f}, {-3.4f, 0, -2.5f}, -0.3f, {0.1f, 0.6f, -0.9f}, false},
  {1.00f, {-5, 44, 3}, {0, 1, 0.03f}, {9, 21, -4}, 5, 12, -7, {0, 0.6f, 0}, {3.4f, 0, 2.5f}, {-3.4f, 0, -2.5f}, -0.5f, {0.1f, 1, -0.8f}, false}}; Pose p = keyed(k, 3, t); p.hairLift = 1.3f * t; p.hpitch = -12 * t; return p; }
static Pose plungePose(float t) { Pose p = fallPose(t); p.sword = 1.1f; p.swordDir = {0, -1, 0.18f}; p.plean = 16; p.hpitch = 14; for (int i = 0; i < 2; i++) { p.arm[i].ik = true; p.arm[i].target = {i ? -0.8f : 0.8f, i ? 26.f : 28.f, 8.5f}; p.arm[i].pole = {i ? -1.f : 1.f, 0.1f, -0.4f}; }
  p.foot[0] = {{3.0f, 9.5f, -2.0f}, -40}; p.foot[1] = {{-3.0f, 8.0f, -5.0f}, -60}; p.scarfDir = {0.05f, 1, -0.25f}; p.scarfAmp = 1.5f; p.hairLift = 2.0f; return p; }
static Pose dashPose(float t) { Pose p; p.pelvis = {0, -3.6f, 2}; p.plean = 38; p.clean = 6; p.hpitch = -22; p.foot[0] = {{2.8f, 2.4f, 8.0f}, 8}; p.foot[1] = {{-2.8f, 4.5f, -10.5f}, -64}; for (int i = 0; i < 2; i++) { p.arm[i].swing = i ? -62 : -48; p.arm[i].abduct = 24; p.arm[i].bend = 18; }
  p.scarfDir = {0, 0.05f, -1}; p.scarfAmp = 1.4f; p.scarfPhase = t; p.hairBack = 1.6f; p.hairLift = 0.5f; p.hairPhase = t; return p; }
static Pose hurtPose(float t) { Pose a; a.pelvis = {0, -2.2f, -2.4f}; a.plean = -20; a.clean = -8; a.hpitch = 16; a.pyaw = 12; a.foot[0] = {{3.4f, 3.6f, 5.0f}, 20}; a.foot[1] = {{-3.6f, 2.2f, -4.0f}, 0}; for (int i = 0; i < 2; i++) { a.arm[i].swing = 36; a.arm[i].abduct = 48; a.arm[i].bend = 40; } a.closed = true; a.hairBack = -0.8f; a.scarfDir = {0, 0.1f, 0.9f}; a.scarfAmp = 1.2f;
  Pose p = lerpPose(a, idlePose(0, false), smooth(t) * 0.9f); p.closed = t < 0.7f; p.scarfPhase = t; return p; }
static Pose withSword(Pose p) { p.sword = 1; V S{-6.4f, 27, 0}; (void)S; p.arm[1].bend = 34; p.swordDir = norm({-0.22f, -0.38f, 0.9f}); return p; }

static GP gIdle(float t) { GP g; float b = sinf(2 * PI * t); g.bob = 0.9f * b; g.lean = 6 + 1.4f * b; g.arm[0] = 6 + 3 * b; g.arm[1] = 6 - 3 * b; g.out[0] = g.out[1] = 15 + 2 * b; g.open = 0.12f + 0.12f * b; return g; }
static GP gWalk(float f) { GP g; float c = cosf(2 * PI * f), s = sinf(2 * PI * f); g.sway = 2.4f * s; g.yaw = -9 * c; g.lean = 9; g.bob = -0.8f + 1.4f * fabsf(s); g.arm[0] = -24 * c + 6; g.arm[1] = 24 * c + 6; g.bend[0] = g.bend[1] = 28; for (int i = 0; i < 2; i++) { float q = fract(f + i * 0.5f); if (q < 0.55f) g.step[i] = mixf(10, -10, q / 0.55f); else { float u = (q - 0.55f) / 0.45f; g.step[i] = mixf(-10, 10, smooth(u)); g.lift[i] = 7 * sinf(PI * u); } } g.open = 0.1f; return g; }
static GP gMix(const GP& a, const GP& b, float t) { GP r = a; for (size_t i = 0; i < sizeof(GP) / sizeof(float); i++) ((float*)&r)[i] = mixf(((const float*)&a)[i], ((const float*)&b)[i], t); return r; }
static GP gSlam(float t) { GP a = gIdle(0), up, dn; up.lean = -13; up.bob = 3; up.arm[0] = up.arm[1] = 168; up.out[0] = up.out[1] = 14; up.bend[0] = up.bend[1] = 22; up.open = 1.0f; dn.lean = 44; dn.bob = -7; dn.arm[0] = dn.arm[1] = 52; dn.out[0] = dn.out[1] = 6; dn.bend[0] = dn.bend[1] = 8; dn.step[0] = 6; dn.step[1] = -5; dn.open = 0.4f;
  if (t < 0.42f) return gMix(a, up, smooth(t / 0.42f)); if (t < 0.56f) return up; if (t < 0.70f) return gMix(up, dn, powf((t - 0.56f) / 0.14f, 1.6f)); return gMix(dn, a, smooth((t - 0.78f) / 0.4f)); }
static GP gRoar(float t) { GP a = gIdle(0), b; b.lean = -16; b.bob = 2; b.arm[0] = b.arm[1] = 30; b.out[0] = b.out[1] = 74; b.bend[0] = b.bend[1] = 62; b.open = 1.6f; float k = t < 0.3f ? smooth(t / 0.3f) : t > 0.8f ? smooth((1 - t) / 0.2f) : 1; GP g = gMix(a, b, k); g.sway = k * 0.8f * sinf(t * 60); return g; }

static void writePAM(const std::string& f, Img& i) { FILE* o = fopen(f.c_str(), "wb"); fprintf(o, "P7\nWIDTH %d\nHEIGHT %d\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n", i.w, i.h); fwrite(i.px.data(), 1, i.px.size(), o); fclose(o); }

#ifndef BAKE_NO_MAIN
int main(int argc, char** argv) {
  std::string out = argc > 1 ? argv[1] : "."; bool preview = argc > 2;
  vector<Anim> an = {
    {"idle", 12, 9, true, [](float t) { return idlePose(t, false); }}, {"blink", 12, 9, true, [](float t) { return idlePose(t, true); }},
    {"walk", 16, 0, true, walkPose}, {"run", 16, 0, true, runPose}, {"jump", 6, 0, false, jumpPose}, {"fall", 8, 14, true, fallPose},
    {"land", 6, 24, false, landPose}, {"climb", 14, 0, true, climbPose}, {"mantle", 9, 0, false, mantlePose}, {"swim", 12, 0, true, swimPose},
    {"slashA", 9, 0, false, slashA}, {"slashB", 9, 0, false, slashB}, {"slashC", 10, 0, false, slashC}, {"raise", 7, 0, false, raisePose}, {"plunge", 4, 16, true, plungePose}, {"dash", 4, 18, true, dashPose}, {"hurt", 4, 0, false, hurtPose}};
  vector<Anim> shade = {{"idle", 8, 8, true, [](float t) { return withSword(idlePose(t, false)); }}, {"walk", 12, 0, true, [](float t) { return withSword(walkPose(t)); }}, {"slashA", 9, 0, false, slashA}, {"slashC", 10, 0, false, slashC}, {"hurt", 4, 0, false, [](float t) { Pose p = hurtPose(t); p.sword = 1; p.swordDir = {-0.7f, 0.5f, 0.3f}; return p; }}};
  const int W = 80, H = 80, BASE = 68;
  if (preview) { vector<Anim> k; for (auto& a : an) if (std::string(argv[2]).find(a.name) != std::string::npos) k.push_back(a); an = k; }
  int total = 0; for (auto& a : an) total += a.frames;
  int cols = preview ? 8 : 32, rows = (total * 8 + cols - 1) / cols;
  Img sheet(cols * W, rows * H); struct Job { Model m; float yaw; int slot; }; vector<Job> jobs;
  std::string js = "{"; auto open = [&](const char* n, int w, int h, int base, int cols) { char b[160]; snprintf(b, 160, "%s\"%s\":{\"fw\":%d,\"fh\":%d,\"base\":%d,\"cols\":%d,\"anims\":{", js.size() > 1 ? "," : "", n, w, h, base, cols); js += b; };
  auto entry = [&](size_t k, const char* n, int start, int frames, float fps, bool loop) { char b[200]; snprintf(b, 200, "%s\"%s\":{\"start\":%d,\"frames\":%d,\"fps\":%g,\"loop\":%s}", k ? "," : "", n, start, frames, fps, loop ? "true" : "false"); js += b; };
  auto fill = [&](vector<Anim>& an, vector<Job>& jobs, int look) { int start = 0; for (size_t k = 0; k < an.size(); k++) { auto& a = an[k]; entry(k, a.name.c_str(), start, a.frames, a.fps, a.loop);
    for (int f = 0; f < a.frames; f++) { float t = a.loop ? (float)f / a.frames : (float)f / std::max(1, a.frames - 1); Model m = buildHero(a.pose(t), look); for (int d = 0; d < 8; d++) jobs.push_back({m, d * PI / 4, (start + f) * 8 + d}); } start += a.frames; } js += "}}"; return start; };
  open("hero", W, H, BASE, cols); fill(an, jobs, 0);
  auto runAll = [&](vector<Job>& jobs, Img& sheet, int cols, int W, int H, int BASE) { std::atomic<size_t> n{0}; vector<std::thread> th; for (unsigned i = 0; i < std::max(1u, std::thread::hardware_concurrency()); i++) th.emplace_back([&] { for (size_t j; (j = n++) < jobs.size();) renderFrame(jobs[j].m, jobs[j].yaw, sheet, (jobs[j].slot % cols) * W, (jobs[j].slot / cols) * H, W, H, BASE); }); for (auto& t : th) t.join(); };
  runAll(jobs, sheet, cols, W, H, BASE); writePAM(out + "/hero.pam", sheet);
  if (!preview || strstr(argv[2], "shade")) { vector<Job> j; int n = 0; for (auto& a : shade) n += a.frames; open("shade", W, H, BASE, 24); fill(shade, j, 1); Img s(24 * W, (n * 8 + 23) / 24 * H); runAll(j, s, 24, W, H, BASE); writePAM(out + "/shade.pam", s); }
  if (!preview || strstr(argv[2], "golem")) { struct GA { const char* n; int f; float fps; bool loop; GP (*p)(float); }; const GA ga[] = {{"idle", 8, 7, true, gIdle}, {"walk", 12, 0, true, gWalk}, {"slam", 13, 0, false, gSlam}, {"roar", 7, 0, false, gRoar}};
    vector<Job> j; int start = 0; open("golem", 160, 144, 124, 16); for (size_t k = 0; k < 4; k++) { entry(k, ga[k].n, start, ga[k].f, ga[k].fps, ga[k].loop); for (int f = 0; f < ga[k].f; f++) { Model m = buildGolem(ga[k].p(ga[k].loop ? (float)f / ga[k].f : (float)f / (ga[k].f - 1))); for (int d = 0; d < 8; d++) j.push_back({m, d * PI / 4, (start + f) * 8 + d}); } start += ga[k].f; }
    js += "}}"; Img s(16 * 160, (start * 8 + 15) / 16 * 144); runAll(j, s, 16, 160, 144, 124); writePAM(out + "/golem.pam", s); }
  js += "}"; FILE* o = fopen((out + "/hero.json").c_str(), "w"); fputs(js.c_str(), o); fclose(o);
  // slime: 12-frame hop cycle (0-3 settle, 4-9 air, 10-11 land)
  vector<Job> sj; Img ss(16 * 48, 6 * 48); static const float sq[12] = {1.0f, 0.97f, 0.94f, 0.80f, 1.22f, 1.16f, 1.04f, 1.0f, 1.08f, 1.14f, 0.72f, 0.88f}, wb[12] = {0, 0.5f, 0.2f, 0, -0.6f, -0.9f, -0.3f, 0.5f, 0.9f, 0.6f, -0.8f, 0.5f};
  for (int f = 0; f < 12; f++) for (int d = 0; d < 8; d++) sj.push_back({buildSlime(sq[f], 0, wb[f], f == 10 || f == 3), d * PI / 4, f * 8 + d});
  runAll(sj, ss, 16, 48, 48, 38); writePAM(out + "/slime.pam", ss);
  printf("%d frames, sheet %dx%d\n", total * 8, sheet.w, sheet.h);
}
#endif
