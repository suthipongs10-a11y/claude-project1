// The two horses of legend, wild and saddled: the black dragon-horse (steed) and the burning ghost mare.
// Same bones-and-shapes method, camera, light and pixel rules as the hero (bake_hero.cpp). New here: hair and fire that trail behind the
// movement (every joint of a lock hangs from where its root was a moment ago), scales, bones that shine through the skin, and for the
// saddled sheets the FORE parts: what stands between the viewer and the rider.
//
//   g++ -O3 -march=native -ffast-math -std=c++17 -pthread bake_steeds.cpp -o bake_steeds
//   ./bake_steeds <outdir> [steed,mare,mount_steed,mount_mare | all] [clip:frame+frame,clip] [dirs]    the last two draw only these cells
//   python3 pack_sprites.py ../assets steed=<outdir>/steed.pam:<outdir>/steed.json     and ../assets/mount steed=<outdir>/mount_steed.pam:...
#define CREATURES_NO_MAIN
#include "bake_creatures.cpp"

// ------------------------------------------------------------------ colours. Pure or near magenta (red = blue) is a key of the game: none here
enum Mt { COAT, LIT, SCAL, MANE, GLOW, GILT, HIDE, SILK, TRIM, FIRE, BONES, SHADE, WET, MTS };
enum { STEED, MARE };
static const uint32_t INK[2][MTS][5] = {{
  {0x0a0c18, 0x141a2c, 0x222d46, 0x3a4c6e, 0x7894b8}, // coat: jet black with a blue sheen
  {0x0c2a3a, 0x12465a, 0x1c6c7c, 0x36a0a2, 0x8ae0d0}, // coat next to something that glows
  {0x0b2a3a, 0x104a5c, 0x187682, 0x2ea8a4, 0x86e6d0}, // scales
  {0x0e4460, 0x187894, 0x30b2be, 0x7ae2d8, 0xe4fff4}, // mane
  {0x0e6c7c, 0x18a8a8, 0x3ce2cc, 0x9cffe8, 0xf4fffa}, // hooves
  {0x6d3f1c, 0xa66a22, 0xdc9f38, 0xf8d267, 0xfff4b4}, // antlers, bit, stirrups
  {0x33161a, 0x5c2820, 0x8c4428, 0xb96c3c, 0xe2a064}, // saddle
  {0x6e6474, 0xa69a9c, 0xd8ccb8, 0xf4ead2, 0xfffdf2}, // blanket
  {0x7a4218, 0xb4701e, 0xe6a534, 0xfcd868, 0xfff6bc}, // its border, straps
  {0x0e4460, 0x187894, 0x30b2be, 0x7ae2d8, 0xe4fff4}, {0x0e4460, 0x187894, 0x30b2be, 0x7ae2d8, 0xe4fff4}, {0x0e4460, 0x187894, 0x30b2be, 0x7ae2d8, 0xe4fff4},
  {0x1a6a9c, 0x36a0cc, 0x74d2ea, 0xc0f4fc, 0xffffff}, // water
}, {
  {0x100c24, 0x1c163c, 0x2e265e, 0x4a408c, 0x7c74c2}, // coat: dark violet
  {0x1c1c58, 0x2c348c, 0x4260c4, 0x78a4ee, 0xc4e8ff}, // coat lit by its own fire
  {0x100c24, 0x1c163c, 0x2e265e, 0x4a408c, 0x7c74c2},
  {0x24187c, 0x3c38c8, 0x5484f4, 0x9cd6ff, 0xf2fdff}, // mane
  {0x2c38a4, 0x4a74e8, 0x7cbcff, 0xc4ecff, 0xffffff}, // hooves
  {0x4a5070, 0x7c86a6, 0xb4c0d6, 0xe4ecf6, 0xffffff}, // silver
  {0x15121e, 0x2a2434, 0x443c50, 0x6a6078, 0x9c94a8}, // saddle: black leather
  {0x1c2c44, 0x30486a, 0x4c6c92, 0x7c9cba, 0xbcd4e2}, // blanket: washed-out grey blue
  {0x4a5070, 0x7c86a6, 0xb4c0d6, 0xe4ecf6, 0xffffff}, // border, chains
  {0x24187c, 0x3c38c8, 0x5484f4, 0x9cd6ff, 0xf2fdff}, // cold fire
  {0x26307a, 0x3a54a6, 0x5c88d0, 0x92c0ee, 0xd8f2ff}, // bones seen through the skin
  {0x0c0a1c, 0x17122e, 0x261f4c, 0x3c3476, 0x5c56aa}, // shadow it dissolves into
  {0x24187c, 0x3c38c8, 0x5484f4, 0x9cd6ff, 0xf2fdff},
}};

// ------------------------------------------------------------------ pose
struct HP { // legs: 0 left fore, 1 right fore, 2 left hind, 3 right hind. z, y = the hoof on the ground plane, a = how far it tips onto its toe; air = 1: hung from the body instead, ang forward, ext stretched
  float bob = 0, fwd = 0, pitch = 0, roll = 0, rear = 0, neck = 0, reach = 0, nyaw = 0, head = 0, jaw = 0, z[4] = {}, y[4] = {}, a[4] = {}, air[4] = {}, ang[4] = {}, ext[4] = {.8f, .8f, .8f, .8f};
  float tail = 0, sway = 0, wind = 0.15f, flare = 0, ear = 0, shut = 0, melt = 0, wet = 0, burn = 1; };
static HP hmix(const HP& a, const HP& b, float t) { HP r = a; for (size_t i = 0; i < sizeof(HP) / sizeof(float); i++) ((float*)&r)[i] = mixf(((const float*)&a)[i], ((const float*)&b)[i], t); return r; }
struct Kf { float t; HP p; };
static HP track(const vector<Kf>& k, float t) { size_t i = 0; while (i + 2 < k.size() && t > k[i + 1].t) i++; return hmix(k[i].p, k[i + 1].p, smooth((t - k[i].t) / (k[i + 1].t - k[i].t))); }
/** the way of the four hooves through one stride: they land one after the other, roll over the toe, fold and reach forward again */
static void gait(HP& q, float t, const float (&ph)[4], float stance, float amp, float up, float fold) {
  for (int i = 0; i < 4; i++) { const float u = fract(t + ph[i]); if (u < stance) { const float s = u / stance; q.z[i] = mixf(amp, -amp, s); q.y[i] = 0; q.a[i] = s > 0.55f ? 40 * smooth((s - 0.55f) / 0.45f) : 0; continue; }
    const float s = (u - stance) / (1 - stance); q.z[i] = mixf(-amp, amp, smooth(s)) + amp * 0.12f * sinf(PI * s) * s; q.y[i] = up * (i < 2 ? 1.f : 0.8f) * sinf(PI * powf(s, 0.8f)); q.a[i] = s < 0.35f ? mixf(40, fold, smooth(s / 0.35f)) : mixf(fold, -8, smooth((s - 0.35f) / 0.65f)); } }
static HP hIdle(float t) { HP q; const float w = TAU * t; q.bob = 0.35f * sinf(w); q.neck = 2.6f * sinf(w + 0.5f); q.head = 3 * sinf(w + 1.1f); q.sway = sinf(w); q.tail = 2 * sinf(w + 1); q.z[0] = 1.2f; q.z[1] = -1.4f; q.z[2] = -1.4f; q.z[3] = 1.4f; q.ear = t > 0.45f && t < 0.8f ? sinf((t - 0.45f) / 0.35f * PI) * 0.6f : 0; q.wind = 0.16f; return q; }
static HP hWalk(float t) { HP q; static const float ph[4] = {0.75f, 0.25f, 0, 0.5f}; gait(q, t, ph, 0.62f, 7.0f, 3.6f, 62); const float w = TAU * t; q.bob = 0.5f * cosf(2 * w + 0.6f) - 0.2f; q.roll = 1.6f * sinf(w); q.neck = -3 + 4.5f * sinf(2 * w + 0.4f); q.head = -2 * sinf(2 * w); q.sway = 0.9f * sinf(w); q.wind = 0.34f; return q; } // four beats: left hind, left fore, right hind, right fore
static HP hRun(float t) { HP q; static const float ph[4] = {0.58f, 0.79f, 0.81f, 0}; gait(q, t, ph, 0.29f, 11.0f, 7.0f, 92); const float w = TAU * t; // three beats: right hind; left hind with right fore; left fore; then a moment in the air
  q.pitch = -6.5f * cosf(w - 0.35f); q.bob = -0.9f + 1.8f * cosf(w - TAU * 0.86f); q.neck = -21 + 7 * cosf(w - 0.9f); q.head = -10 + 5 * sinf(w); q.reach = 0.5f - 0.5f * cosf(w - 0.6f); q.tail = 10 + 6 * sinf(w + 1); q.sway = 0.7f * sinf(w); q.wind = 0.95f; q.ear = 0.5f; return q; }
static HP hHurt(float t) { HP q; const float k = 1 - t; q.pitch = -9 * k; q.bob = 1.2f * k; q.fwd = -2.6f * k; q.neck = 16 * k; q.head = -34 * k; q.jaw = 0.7f * k; q.ear = 1; q.shut = t < 0.8f; q.sway = 1.2f * k; q.tail = 16 * k; q.wind = 0.1f; q.flare = 0.5f * k; q.z[0] = 3.5f * k; q.y[0] = 3 * k; q.a[0] = 40 * k; q.z[2] = 3 * k; q.z[3] = -2 * k; return q; }
static HP hStomp(float t) { HP o = hIdle(0), dip = o, rise, top, paw, fall, hit, back = o; // rears up and strikes; frame 6 of 9 is the blow
  dip.bob = -1.8f; dip.pitch = 5; dip.neck = -20; dip.head = 10; dip.ear = 1; dip.z[2] = 3; dip.z[3] = 1;
  auto up = [&](HP& q, float r, float a0, float e0, float a1, float e1) { q.rear = r; q.ear = 1; q.z[2] = 5; q.z[3] = 2.4f; q.bob = -1.2f; q.air[0] = q.air[1] = 1; q.ang[0] = a0; q.ext[0] = e0; q.ang[1] = a1; q.ext[1] = e1; q.a[0] = 90; q.a[1] = 100; q.tail = -r * 0.5f; };
  up(rise, 26, 34, 0.62f, 20, 0.70f); rise.neck = -6; rise.head = 22; rise.jaw = 0.3f; up(top, 50, 74, 0.60f, 46, 0.52f); top.neck = -22; top.head = 34; top.jaw = 0.8f; top.flare = 0.8f; up(paw, 54, 48, 0.55f, 80, 0.66f); paw.neck = -27; paw.head = 26; paw.jaw = 1; paw.flare = 1;
  up(fall, 24, 62, 0.94f, 56, 0.90f); fall.a[0] = fall.a[1] = 20; fall.neck = -16; fall.head = -4; fall.jaw = 0.4f; fall.wind = -0.2f; hit = o; hit.pitch = 9; hit.bob = -1.8f; hit.neck = -34; hit.head = 4; hit.z[0] = 6; hit.z[1] = 4.6f; hit.z[2] = 3; hit.ear = 1; hit.wet = 0.24f; hit.flare = 0.7f; hit.burn = 1.5f; back.wet = 1; back.neck = -4;
  static vector<Kf> k; if (k.empty()) k = {{0, o}, {1, dip}, {2, rise}, {3, top}, {4, paw}, {5, fall}, {6, hit}, {8, back}}; return track(k, t * 8); }
static HP hRoar(float t) { HP o = hIdle(0), dip = o, up = o; dip.neck = -10; dip.head = 14; dip.bob = -0.8f; up.neck = 14; up.head = -62; up.jaw = 1; up.flare = 1; up.pitch = -5; up.bob = 0.6f; up.ear = 0.8f; up.tail = 22; up.sway = 1; up.z[0] = 2.5f; up.y[0] = 3.6f; up.a[0] = 55; // neighs: head thrown up, mane flares
  static vector<Kf> k; if (k.empty()) k = {{0, o}, {0.9f, dip}, {2, up}, {4, up}, {5.6f, o}}; HP q = track(k, t * 5); q.nyaw = 7 * q.jaw * sinf(t * 5 * 2.1f); return q; }
static HP hAir(float t) { HP q; const float w = TAU * t; q.pitch = -7 + 1.5f * sinf(w); q.neck = -10 + 2 * sinf(w + 1); q.head = -4; q.wind = 0.8f; q.flare = 0.35f; q.ear = 0.4f; q.tail = 8 + 3 * sinf(w); q.sway = 0.4f * sinf(w); q.bob = 0.6f * sinf(w); // over a fence: forelegs folded, hind legs stretched behind
  for (int i = 0; i < 4; i++) q.air[i] = 1; q.ang[0] = 62 + 4 * sinf(w); q.ext[0] = 0.60f; q.a[0] = 105; q.ang[1] = 42 - 4 * sinf(w); q.ext[1] = 0.56f; q.a[1] = 110; q.ang[2] = -44 + 3 * sinf(w); q.ext[2] = 0.93f; q.a[2] = 95; q.ang[3] = -34 - 3 * sinf(w); q.ext[3] = 0.86f; q.a[3] = 90; return q; }
static HP hBurst(float t) { HP o = hIdle(0), dip = o, go, fly, land; // the steed's skill: crouches, shoots forward in one long bound, water flies from its hooves
  dip.bob = -2.6f; dip.pitch = -5; dip.neck = 8; dip.head = 18; dip.ear = 1; dip.z[2] = 6; dip.z[3] = 4; dip.z[0] = -1; dip.z[1] = 1; dip.wind = 0.1f;
  go.rear = 13; go.bob = -0.8f; go.neck = -10; go.head = -6; go.z[2] = -5; go.z[3] = -8; go.a[2] = go.a[3] = 30; go.air[0] = go.air[1] = 1; go.ang[0] = 64; go.ext[0] = 0.70f; go.ang[1] = 48; go.ext[1] = 0.60f; go.a[0] = go.a[1] = 90; go.wind = 0.7f; go.wet = 0.15f; go.ear = 0.6f; go.tail = -6;
  fly = go; fly.rear = 0; fly.pitch = -3; fly.bob = 1.0f; fly.neck = -26; fly.head = -14; fly.reach = 1; for (int i = 0; i < 4; i++) fly.air[i] = 1; fly.ang[0] = 74; fly.ext[0] = 0.98f; fly.ang[1] = 64; fly.ext[1] = 0.94f; fly.a[0] = fly.a[1] = 60; fly.ang[2] = -62; fly.ext[2] = 1; fly.ang[3] = -52; fly.ext[3] = 0.97f; fly.a[2] = 118; fly.a[3] = 108; fly.wind = 1.1f; fly.tail = 14; fly.wet = 0.5f;
  land = o; land.pitch = 6; land.bob = -1.4f; land.neck = -22; land.head = -2; land.z[0] = 8; land.z[1] = 5; land.z[2] = 4; land.z[3] = 0; land.y[2] = 5; land.y[3] = 6; land.a[2] = 60; land.a[3] = 70; land.wind = 0.8f; land.wet = 0.8f; HP e = o; e.wet = 1; e.wind = 0.3f;
  static vector<Kf> k; if (k.empty()) k = {{0, dip}, {1.2f, go}, {2.6f, fly}, {4.4f, fly}, {5.8f, land}, {7.2f, e}}; return track(k, t * 7); }
static HP hFade(float t) { HP o = hIdle(0), dip = o, go, out, form; // the mare's skill: sinks together, comes apart into shadow and shoots forward, closes again
  dip.bob = -2.2f; dip.neck = -8; dip.head = 22; dip.ear = 1; dip.melt = 0.18f; dip.burn = 1.3f; dip.z[2] = 4; dip.z[3] = 2;
  go.pitch = 3; go.bob = -1.2f; go.neck = -34; go.head = -8; go.reach = 1; go.ear = 1; go.jaw = 0.6f; go.wind = 1.2f; go.melt = 0.62f; go.burn = 1.5f; go.tail = 8; for (int i = 0; i < 4; i++) go.air[i] = 1; go.ang[0] = 70; go.ext[0] = 0.92f; go.ang[1] = 54; go.ext[1] = 0.86f; go.a[0] = go.a[1] = 70; go.ang[2] = -58; go.ext[2] = 0.98f; go.ang[3] = -46; go.ext[3] = 0.94f; go.a[2] = 112; go.a[3] = 104;
  out = go; out.melt = 0.78f; out.neck = -28; out.bob = -0.4f; form = go; form.melt = 0.3f; form.neck = -16; form.ext[0] = 0.7f; form.ext[1] = 0.64f; form.ang[2] = -30; form.ang[3] = -20; form.burn = 1.2f; form.wind = 0.7f; form.jaw = 0;
  static vector<Kf> k; if (k.empty()) k = {{0, dip}, {1.6f, go}, {3.2f, out}, {4.4f, go}, {5.6f, form}, {7, o}}; return track(k, t * 7); }

// ------------------------------------------------------------------ bones
struct Rig4 { M R, Rh, Rt; V O, mid[6], cr[6], th[6], nn[6], poll, dock; V at(float x, float y, float z) const { return O + R * V{x, y, z}; } };
static const float HALF[6] = {7.2f, 6.0f, 4.9f, 4.1f, 3.5f, 3.1f}, TUBE[6] = {4.5f, 3.7f, 3.1f, 2.75f, 2.55f, 2.45f}; // the neck: deep from the side, narrow from the front
static Rig4 bones(const HP& q, float lift) {
  Rig4 g; const M A = rotX(rad(-q.rear)), Rp = mul(rotX(rad(q.pitch)), rotZ(rad(q.roll))); const V H0{0, 25, -12}, c0{0, 25, 0}; g.R = mul(A, Rp); g.O = H0 + A * (c0 - Rp * c0 - H0) + V{0, q.bob + lift, q.fwd};
  static const float th[5] = {74, 74, 66, 50, 24}, wt[5] = {0.45f, 0.8f, 1, 1.05f, 1.1f}; V p{0, 28.4f, 9.4f}; float ly = 0; auto put = [&](int i, V m, float t0) { const V n{sinf(rad(ly)) * -sinf(rad(t0)), cosf(rad(t0)), -sinf(rad(t0)) * cosf(rad(ly))}; g.nn[i] = g.R * n; g.mid[i] = g.at(m.x, m.y, m.z); g.cr[i] = g.mid[i] + g.nn[i] * (HALF[i] - TUBE[i]); g.th[i] = g.mid[i] - g.nn[i] * (HALF[i] - TUBE[i]); };
  float e = th[0] + q.neck * wt[0]; put(0, p, e - 12); for (int i = 0; i < 5; i++) { const float a = th[i] + q.neck * wt[i], L = 4.25f + 0.45f * q.reach; ly = q.nyaw * (i + 1) / 5; p = p + V{sinf(rad(ly)) * cosf(rad(a)), sinf(rad(a)), cosf(rad(a)) * cosf(rad(ly))} * L; const float b = i < 4 ? (a + th[i + 1] + q.neck * wt[i + 1]) * 0.5f : a - 6; put(i + 1, p, b); }
  g.poll = g.mid[5]; g.Rh = mul(g.R, mul(rotY(rad(q.nyaw * 1.5f)), rotX(rad(54 + q.head)))); g.Rt = mul(g.Rh, rotX(rad(-50))); g.dock = g.at(0, 30.4f, -16.4f); return g; }

struct Beast : Model { vector<Prim> bone; V seat{}, mid[6], nn[6]; float melt = 0; int look4 = STEED; };
enum { PLAIN, FLANK, NECKS, TAILS, CLOTH, SHIN }; // patterns, see tint()
static const int TRUNK = 256; // a part of the barrel under the rider: the rider's own sheet already hides what is behind it
static const float SEAT_Y = 33.0f, SEAT_Z = 0.6f;

/** four legs. Fore: elbow, knee (bends forward), fetlock, hoof. Hind: stifle, hock (bends back), fetlock, hoof */
static void leg(Beast& m, const HP& q, const Rig4& g, int i, float lift, bool mare, float t, bool ride) {
  const float s = i & 1 ? -1 : 1; const bool f = i < 2; const float sw = clampf(mixf(q.z[i] / 11, q.ang[i] / 70, q.air[i]), -1.2f, 1.2f), A = rad(q.a[i]);
  V top = f ? g.at(s * 3.7f, 19.8f + 0.5f * fabsf(sw), 8.0f + 2.8f * sw) : g.at(s * 4.1f, 20.4f + 1.0f * std::max(0.f, sw), -9.2f + 4.2f * sw);
  const float l1 = f ? 8.6f : 9.5f, l2 = f ? 7.6f : 8.7f, all = l1 + l2 + 1.5f;
  V G = mix(V{s * (f ? 3.5f : 3.9f), 1.2f + q.y[i] + lift, (f ? 10.0f : -12.2f) + q.z[i] + q.fwd * 0.3f}, top + g.R * V{s * 0.3f, -cosf(rad(q.ang[i])) * all * q.ext[i], sinf(rad(q.ang[i])) * all * q.ext[i]}, q.air[i]);
  const V dp = mul(q.air[i] > 0.5f ? g.R : I3, rotX(A)) * V{0, 0.82f, -0.57f}; V F = G + dp * 3.6f; const V F0 = F; V K = ik(top, F, l1, l2, g.R * (f ? V{0, 0, 1} : V{0, 0.1f, -1})); G = G + (F - F0); // out of reach: the hoof comes along
  const int grp = 3 + i; if (f) { m.cone(top + g.R * V{0, 1.6f, 0}, mix(top, K, 0.45f), 2.8f, 1.95f, COAT, grp, 1.0f, -0.02f); m.cone(mix(top, K, 0.45f), K, 1.95f, 1.5f, COAT, grp, 1.0f, -0.02f); m.ell(K, g.R, {1.75f, 1.8f, 1.8f}, COAT, grp, 1.0f, 0.03f); }
  else { m.cone(g.at(s * 4.0f, 26.0f, -11.0f), top, 4.7f, 3.2f, COAT, 1, 2.6f, 0); m.cone(top, mix(top, K, 0.6f), 3.2f, 1.85f, COAT, grp, 1.0f, -0.02f); m.cone(mix(top, K, 0.6f), K, 1.85f, 1.5f, COAT, grp, 1.0f, -0.02f); m.ell(K, g.R, {1.6f, 1.8f, 1.9f}, COAT, grp, 1.0f, 0.03f); }
  m.cone(K, F, 1.42f, 1.28f, COAT, grp, 1.0f, 0, SHIN); m.ell(F, I3, {1.6f, 1.6f, 1.7f}, COAT, grp, 0.8f, 0.02f, SHIN); m.cone(F, G + dp * 1.7f, 1.35f, 1.4f, COAT, grp, 0.8f, 0, SHIN); m.cone(G + dp * 1.7f, G, 1.45f, 1.95f, GLOW, 0, 0, 0.05f);
  if (!mare) { const V b = norm(V{0, -0.55f, -0.9f} * (1 - 0.5f * clampf(q.wind, 0, 1)) + V{0, 0.1f, -0.8f} * clampf(q.wind, 0, 1)); for (int k = -1; k <= 1; k += 2) m.cone(F + V{k * 0.5f, 0.2f, -0.5f}, F + b * 2.9f + V{k * 0.8f, 0.4f * sinf(TAU * t + i + k), 0}, 1.05f, 0.35f, MANE, 0, 0, 0); } // a little feather
  else { m.bone.push_back({ROUNDCONE, top, K, 0.75f, 0.75f, BONES, 0, 0, 0, {}, {}, 0}); m.bone.push_back({ROUNDCONE, K, F, 0.55f, 0.55f, BONES, 0, 0, 0, {}, {}, 0}); m.bone.push_back({ELLIPSOID, K, {}, 0, 0, BONES, 0, 0, 0.1f, I3, {1.2f, 1.2f, 1.2f}, 0});
    for (int k = 0; k < 3; k++) { const float o = (k - 1) * 1.1f + PI, u = fract(t * 2 + k * 0.37f + i * 0.17f), h = (3.0f + 5.0f * u) * q.burn; const V b = G + V{sinf(o) * 1.6f, 0.5f, cosf(o) * 1.4f + 0.2f}; m.cone(b, b + V{sinf(o) * (0.8f + 1.6f * u), h, -1.6f - 2.0f * u - 5.0f * clampf(q.wind, 0, 1.2f)}, 1.35f * (1.15f - 0.55f * u), 0.25f, FIRE, 0, 0, 0.02f - 0.10f * u); } }
  (void)ride; }

/** one lock of hair or tongue of fire: joint k hangs from where the root was k moments ago */
struct Past { const Rig4* g; V crest(int k, float s) const { const float f = clampf(s, 0, 1) * 5; const int i = std::min(4, (int)f); const Rig4& r = g[k]; return mix(r.cr[i], r.cr[i + 1], f - i) + mix(r.nn[i], r.nn[i + 1], f - i) * mixf(TUBE[i], TUBE[i + 1], f - i) * 0.8f; }
  V up(float s) const { const float f = clampf(s, 0, 1) * 5; const int i = std::min(4, (int)f); return norm(mix(g[0].nn[i], g[0].nn[i + 1], f - i)); } };
static V late(V now, V then, float most) { V d = then - now; const float l = len(d); return l > most ? d * (most / l) : d; }

static const int PASTS = 9;
static Beast horse(int look, const std::function<HP(float)>& pose, float t, bool loop, float lag, int cyc, bool ride) {
  Beast m; m.eyes = false; m.look4 = look; m.kind = 2; const bool mare = look == MARE; const float lift = mare ? (ride ? 1.4f : 3.0f) : 0; Rig4 past[PASTS]; HP q = pose(t); m.melt = q.melt;
  for (int k = 0; k < PASTS; k++) { const float u = t - k * lag; past[k] = bones(pose(loop ? fract(u + 1) : std::max(0.f, u)), lift); } const Rig4& g = past[0]; const Past P{past}; const M& R = g.R; auto at = [&](float x, float y, float z) { return g.at(x, y, z); };
  m.chestM = R; m.chestP = g.O; std::copy(g.mid, g.mid + 6, m.mid); std::copy(g.nn, g.nn + 6, m.nn); m.seat = at(0, SEAT_Y, SEAT_Z); const float w = TAU * t * cyc;
  // trunk
  const int TF = TRUNK | FLANK; m.ell(at(0, 27.0f, -1), R, {5.6f, 5.5f, 10.5f}, COAT, 1, 2.6f, 0, TF); m.ell(at(0, 27.2f, 6.4f), R, {5.1f, 6.5f, 6.3f}, COAT, 1, 2.6f, 0, TF); m.ell(at(0, 29.6f, 6.2f), R, {2.9f, 4.1f, 5.6f}, COAT, 1, 2.6f, 0, TF); m.ell(at(0, 27.2f, -10.6f), R, {5.7f, 6.4f, 6.6f}, COAT, 1, 2.6f, 0, FLANK);
  for (int s = -1; s <= 1; s += 2) { m.ell(at(s * 3.5f, 25.6f, 9.2f), mul(R, rotX(rad(18))), {2.5f, 6.0f, 3.7f}, COAT, 1, 2.0f, 0.02f, FLANK); m.ell(at(s * 2.1f, 23.6f, 12.4f), R, {2.6f, 3.8f, 2.8f}, COAT, 1, 1.6f, 0.02f, FLANK); m.ell(at(s * 2.4f, 28.6f, -11.6f), R, {3.6f, 4.6f, 5.4f}, COAT, 1, 2.0f, 0.02f, FLANK); }
  for (int i = 0; i < 4; i++) leg(m, q, g, i, lift, mare, t, ride);
  // neck: a crest and a throat line melted together
  for (int i = 0; i < 5; i++) { m.cone(g.cr[i], g.cr[i + 1], TUBE[i], TUBE[i + 1], COAT, 2, 3.0f, 0.02f, NECKS); m.p.back().half = {i * 4.4f, 0, 0}; m.cone(g.th[i], g.th[i + 1], TUBE[i], TUBE[i + 1], COAT, 2, 3.0f, 0, NECKS); m.p.back().half = {i * 4.4f, 1, 0}; }
  // head
  const M &H = g.Rh, &T = g.Rt; auto hp = [&](float x, float y, float z) { return g.poll + H * V{x, y, z}; }; auto tp = [&](float x, float y, float z) { return g.poll + T * V{x, y, z}; };
  m.ell(hp(0, 0.2f, 1.6f), H, {2.75f, 3.0f, 3.7f}, COAT, 7, 1.6f, 0.03f); m.ell(hp(0, -1.7f, 2.6f), H, {2.3f, 2.8f, 3.1f}, COAT, 7, 1.6f); m.cone(hp(0, 0.7f, 3.4f), hp(0, -0.2f, 10.2f), 2.25f, 1.55f, COAT, 7, 1.2f, 0.05f); m.ell(hp(0, -0.5f, 11.0f), H, {1.85f, 1.75f, 1.8f}, COAT, 7, 1.0f, 0.04f);
  { const float j = rad(4 + q.jaw * 26); const V J = hp(0, -2.4f, 3.4f), d = H * V{0, -sinf(j), cosf(j)}; m.cone(J, J + d * 6.8f, 1.7f, 1.15f, COAT, 0, 0, -0.03f); if (q.jaw > 0.35f) m.cone(hp(0, -1.7f, 5) + d * 0.6f, hp(0, -1.5f, 5) + d * 4.6f, 1.0f, 0.9f, mare ? FIRE : GLOW, 0, 0, 0.2f); }
  for (int s = -1; s <= 1; s += 2) { const V e0 = tp(s * 1.7f, 2.3f, -0.6f), e1 = tp(s * mixf(2.3f, 2.9f, q.ear), mixf(6.3f, 4.4f, q.ear), mixf(-0.2f, -4.0f, q.ear)); m.cone(e0, e1, 1.25f, 0.35f, COAT, 0, 0, 0.05f);
    m.mark(hp(s * 2.4f, 0.9f, 4.4f), H * V{s * 0.88f, 0.30f, 0.36f}, q.shut > 0.5f ? 2 : 2, q.shut > 0.5f ? 1 : 2, q.shut > 0.5f ? 0x05060c : mare ? 0x9cecff : 0xffb93c, q.shut > 0.5f ? 0 : 0xffffff); m.mark(hp(s * 1.25f, 0.1f, 12.1f), H * V{s * 0.6f, 0.2f, 0.75f}, 1, 1, mare ? 0x7cbcff : 0x05060c); }
  if (!mare) for (int s = -1; s <= 1; s += 2) { const V a0 = tp(s * 1.2f, 2.5f, 1.2f), a1 = tp(s * 2.7f, 6.0f, 0.4f), a2 = tp(s * 4.3f, 9.4f, -2.4f); m.cone(a0, a1, 1.0f, 0.85f, GILT, 0, 0, 0.1f); m.cone(a1, a2, 0.85f, 0.5f, GILT, 0, 0, 0.1f); m.cone(a1, tp(s * 3.6f, 8.0f, 3.0f), 0.8f, 0.45f, GILT, 0, 0, 0.14f); // small antlers
    if (s > 0) { const V c0 = hp(0, -2.4f, 9.4f), c1 = c0 + R * V{0.5f * sinf(w), -2.4f, -1.2f - 1.4f * q.wind}; m.cone(c0, c1, 1.0f, 1.0f, MANE); m.cone(c1, c1 + R * V{1.0f * sinf(w - 0.8f), -1.8f + 1.0f * q.wind, -1.8f - 1.4f * q.wind}, 1.0f, 0.3f, MANE); } } // the beard of a dragon
  // mane: a row of locks off the crest, and one between the ears
  const int locks = mare ? 13 : 10; for (int i = 0; i < locks; i++) { const float s = 0.12f + 0.98f * i / (locks - 1), sd = i & 1 ? -1 : 1, L = (mare ? 12.0f : 11.0f) * (ride ? 0.86f : 1) * (0.62f + 0.55f * sinf(PI * clampf(s * 0.9f + 0.08f, 0, 1))) * (1 + 0.22f * q.flare); const V up = P.up(s); V a = P.crest(0, s) - up * 0.5f, sum{0, 0, 0}; const bool front = i == locks - 1;
    for (int k = 0; k < 3; k++) { const float wv = w - k * 1.15f - s * 3.2f + (i % 3) * 0.7f, wd = clampf(q.wind, 0, 1.2f); V d;
      if (mare) { const float fl = 0.86f + 0.26f * sinf(w * 2 + i * 2.3f); d = up * (1.0f - 0.35f * k) + V{(i % 3 ? (i % 3 == 1 ? 1.25f : -1.25f) : 0.f) * (1 - 0.15f * k) + 0.36f * sinf(wv), 0.30f + 0.30f * k - 0.5f * wd + 0.5f * q.flare, -0.70f - 1.1f * wd + 0.25f * cosf(wv)}; d = norm(d) * (L * fl * q.burn / 3); }
      else { d = up * (k ? 0.1f : 0.7f) + mix(V{sd * 0.75f, -0.15f - 0.42f * k, -0.72f}, V{sd * 0.30f, 0.16f - 0.08f * k, -1.0f}, wd) + V{0.34f * sinf(wv), 0.30f * cosf(wv), 0}; if (front) d = d + V{0, 0.1f, 0.35f * (1 - wd)}; d = d + (up * 1.3f + V{sd * 0.25f, 0.3f, 0.1f}) * q.flare * (1 - 0.3f * k); d = norm(d) * (L / 3); }
      sum = sum + d; V b = P.crest(0, s) - up * 0.5f + sum + late(P.crest(0, s), P.crest(k + 1, s), 1.8f * (k + 1)); static const float rh[4] = {2.0f, 1.85f, 1.35f, 0.35f}, rf[4] = {1.9f, 1.6f, 1.1f, 0.25f}; const float* r = mare ? rf : rh; m.cone(a, b, r[k], r[k + 1], mare ? FIRE : MANE, 0, 0, mare ? 0.05f - 0.09f * k : (i % 3 - 1) * 0.06f - 0.02f * k); a = b; } }
  // tail: a scaled dragon's tail with a fin and a plume, or a stream of fire
  { V a = g.dock, sum{0, 0, 0}; const int N = 8; const float wd = clampf(q.wind, 0, 1); static const float rest[8] = {36, 12, -16, -40, -54, -50, -34, -14}, blow[8] = {22, 14, 6, 0, -6, -6, 0, 8}, rs[9] = {2.9f, 2.6f, 2.3f, 2.05f, 1.8f, 1.55f, 1.35f, 1.15f, 0.9f}, rm[9] = {2.0f, 2.8f, 3.2f, 3.1f, 2.7f, 2.1f, 1.5f, 0.9f, 0.25f};
    for (int k = 0; k < N; k++) { const float el = rad(mixf(rest[k], blow[k], wd) + q.tail * (1 - k * 0.08f) + 9 * sinf(w - k * 0.75f - 0.6f) * (0.3f + k * 0.12f)), ya = rad((20 * sinf(w - k * 0.62f) + 12 * q.sway) * (0.25f + k * 0.13f)), L = mare ? 3.3f * q.burn : 3.5f; const V d = R * V{sinf(ya) * cosf(el), sinf(el), -cosf(ya) * cosf(el)};
      sum = sum + d * L; V b = g.dock + sum + late(g.dock, past[std::min(PASTS - 1, k + 1)].dock, 1.1f * (k + 1)); const float* r = mare ? rm : rs; if (b.y < r[k + 1] + 0.6f) b.y = r[k + 1] + 0.6f; const V u = norm(cross(cross(d, V{0, 1, 0}), d));
      if (mare) { m.cone(a, b, r[k], r[k + 1], FIRE, 10, 1.4f, 0.04f - 0.03f * k); const float fl = fract(t * 2 + k * 0.37f); const V c = mix(a, b, 0.5f); m.cone(c, c + u * (r[k] + 1.6f + 3.6f * fl) + d * (1.0f + 3.4f * fl) + V{(k & 1 ? 1.4f : -1.4f) * (0.5f + fl), 0, 0}, 1.7f * (1.1f - 0.5f * fl), 0.25f, FIRE, 0, 0, -0.04f - 0.10f * fl); if (k >= N - 2) m.cone(b, b + norm(d + u * (k & 1 ? -0.55f : 0.75f) + V{0.5f * sinf(w * 2 + k), 0, 0}) * (5.5f + 1.5f * sinf(w * 2 + k)), r[k + 1], 0.25f, FIRE, 0, 0, -0.08f); }
      else { m.cone(a, b, r[k], r[k + 1], COAT, 8, 1.4f, 0, TAILS); m.p.back().half = {k * 3.5f, 0, 0}; const V c = mix(a, b, 0.2f); m.cone(c + u * r[k] * 0.5f, c + u * (r[k] + 1.9f) + d * 4.2f, 1.35f, 0.4f, MANE, 0, 0, -0.08f); // a fin, laid back
        if (k >= N - 4) for (int j = 0; j < (k == N - 1 ? 2 : 1); j++) { const float o = k == N - 1 ? 0.30f - 0.5f * j : k & 1 ? -0.42f : 0.46f, L2 = k == N - 1 ? 14.5f - 3.5f * j : 10.5f; const V sdv = norm(cross(d, u)), dn = V{0, -0.4f * (1 - wd), 0}; V e0 = b; V dd = norm(d + u * o + sdv * (k & 1 ? 0.25f : -0.25f)); for (int v = 0; v < 3; v++) { const float wv = w - (k + 1.6f * v) * 0.62f - 0.8f + j * 0.5f; const V e1 = e0 + norm(dd + dn * (v * 0.6f) + u * (0.34f * cosf(wv)) + sdv * (0.40f * sinf(wv))) * (L2 / 3); static const float rp[4] = {1.35f, 1.85f, 1.35f, 0.3f}; m.cone(e0, e1, rp[v], rp[v + 1], MANE, 0, 0, ((k + j) & 1 ? 0.06f : -0.05f) - 0.02f * v); e0 = e1; } } } // the plume
      a = b; } }
  // the mare's bones: spine, ribs, skull. They are drawn only where they lie close under the skin
  if (mare) { auto bn = [&](V a, V b, float r0, float r1, float bias = 0) { m.bone.push_back({ROUNDCONE, a, b, r0, r1, BONES, 0, 0, bias, {}, {}, 0}); };
    for (int s = -1; s <= 1; s += 2) { for (int k = 0; k < 5; k++) { const float z = 6.6f - k * 3.5f; V a{}; for (int j = 0; j < 6; j++) { const float o = rad(28 + j * 21.f); const V b = at(s * sinf(o) * 5.0f, 26.6f + cosf(o) * 5.4f, z - j * 0.55f + (j > 3 ? 1.0f * (j - 3) : 0)); if (j) bn(a, b, 0.5f, 0.5f); a = b; } } bn(at(s * 3.4f, 29.6f, 5.6f), at(s * 4.6f, 23.6f, 11.0f), 1.0f, 0.6f); bn(at(s * 3.6f, 29.8f, -9.4f), at(s * 4.4f, 26.4f, -13.4f), 1.0f, 0.9f); }
    for (int i = 0; i < 5; i++) { bn(g.mid[i], g.mid[i + 1], 1.0f, 0.9f); const V c = mix(g.mid[i], g.mid[i + 1], 0.5f); bn(c + g.nn[i] * 1.8f, c - g.nn[i] * 1.4f, 0.55f, 0.55f, 0.05f); } bn(hp(0, 2.0f, 1.0f), hp(0, 1.0f, 9.8f), 0.75f, 0.65f, 0.02f); }
  // saddle and harness
  if (ride) { const int REIN = mare ? TRIM : HIDE; auto strap = [&](V a, V b, float r, int mat, int tag = 0, float bias = 0) { m.cone(a, b, r, r, mat, 0, 0, bias, tag); };
    m.cone(at(0, 26.4f, -8.5f), at(0, 26.4f, 6.4f), 6.42f, 6.42f, SILK, 0, 0, 0, TRUNK | CLOTH); m.ell(at(0, 31.8f, 0.4f), R, {4.0f, 1.6f, 6.4f}, HIDE, 11, 1.0f, 0.04f, TRUNK);
    for (int s = -1; s <= 1; s += 2) { m.ell(at(s * 5.9f, 28.0f, 1.4f), mul(R, rotZ(rad(s * 12))), {1.3f, 5.0f, 3.8f}, HIDE, 0, 0, 0, TRUNK); strap(at(0, 34.4f, 7.0f), at(s * 2.8f, 32.4f, 6.2f), 1.15f, HIDE, TRUNK, 0.05f); strap(at(0, 34.8f, -6.6f), at(s * 3.6f, 32.4f, -5.6f), 1.15f, HIDE, TRUNK, 0.05f); strap(at(0, 35.4f, -7.0f), at(s * 3.0f, 33.9f, -6.6f), 0.7f, TRIM, TRUNK, 0.05f);
      strap(at(s * 6.6f, 30.6f, 1.6f), at(s * 8.4f, 24.4f, 3.2f), 0.6f, HIDE); strap(at(s * 7.0f, 23.9f, 3.6f), at(s * 9.9f, 23.9f, 3.6f), 0.75f, GILT, 0, 0.1f); // stirrup
      strap(at(s * 6.0f, 28.4f, 6.4f), at(s * 5.7f, 26.6f, 11.4f), 0.75f, TRIM); strap(at(s * 5.7f, 26.6f, 11.4f), at(s * 2.6f, 24.9f, 15.4f), 0.75f, TRIM); strap(at(s * 2.6f, 24.9f, 15.4f), at(0, 24.4f, 15.8f), 0.75f, TRIM); strap(at(s * 1.2f, 33.4f, -8.6f), at(s * 0.4f, 33.0f, -15.8f), 0.6f, TRIM);
      for (int k = 0; k < 4; k++) { const V b = at(s * 6.0f, 21.6f, -7.4f + k * 3.6f); m.cone(b, b + R * V{s * 0.3f, -2.2f, -0.3f - 1.0f * q.wind + 0.4f * sinf(w + k)}, 0.7f, 0.95f, mare ? TRIM : SCAL, 0, 0, mare ? -0.15f : 0.2f); } // tassels
      const V bit = hp(s * 2.0f, -1.7f, 8.6f), hand = at(s * 2.5f, SEAT_Y + 6.2f, SEAT_Z + 8.6f); strap(hp(s * 2.5f, 1.6f, 1.0f), bit, 0.55f, REIN, 0, 0.12f); strap(hp(s * 1.9f, 1.4f, 7.2f), bit, 0.55f, REIN, 0, 0.12f); m.ell(bit, H, {0.95f, 0.95f, 0.95f}, GILT, 0, 0, 0.15f);
      const V sag = mix(bit, hand, 0.5f) + V{s * 1.4f, -1.8f, 0}; strap(bit, sag, 0.6f, REIN, 0, 0.06f); strap(sag, hand, 0.6f, REIN, 0, 0.06f); }
    strap(hp(-1.7f, 1.7f, 7.2f), hp(1.7f, 1.7f, 7.2f), 0.6f, REIN, 0, 0.12f); m.ell(at(0, 24.2f, 16.0f), R, {1.7f, 1.7f, 1.0f}, GILT, 0, 0, 0.12f); m.cone(at(0, 22.6f, 16.0f), at(0, 19.6f, 15.8f), 0.8f, 1.0f, mare ? SHADE : MANE, 0, 0, 0.08f); m.ell(at(0, 35.2f, 7.2f), R, {1.15f, 1.1f, 1.1f}, GILT, 0, 0, 0.1f, TRUNK); }
  // what flies off: water from the steed's hooves, shadow from the mare
  if (q.wet > 0.02f && q.wet < 0.97f && (!mare || !ride)) { const float u = q.wet; const bool st = !ride; const int mat = mare ? FIRE : WET; for (int j = 0; j < 16; j++) { const float h1 = fract(sinf(j * 12.99f) * 437.58f), h2 = fract(sinf(j * 78.23f) * 193.1f), o = st ? j * TAU / 16 : (h1 - 0.5f) * 1.7f + PI, sp = st ? 13 + 12 * h2 : 16 + 20 * h2; const V src = st ? V{0, 1, 15} : V{(j & 1 ? 1 : -1) * 3.5f, 1, j % 4 < 2 ? -13.f : 2.f};
        const V v{sinf(o) * sp, 13 + 14 * h1, cosf(o) * sp}; const V p = src + v * u + V{0, -19 * u * u, 0}; if (p.y < 0.6f) continue; const float r = (1.7f - 0.6f * h2) * (1.1f - 0.6f * u); const V dir = norm(v + V{0, -38 * u, 0}); m.cone(p, p - dir * (1.2f + 2.2f * h1), r, r * 0.4f, mat, 0, 0, 0.05f); }
    for (int j = 0; j < 9; j++) { const float o = st ? (j + 0.5f) * TAU / 9 : PI + (j % 3 - 1) * 0.55f, hj = 0.45f + 0.85f * fract(sinf(j * 45.3f + 2) * 91.7f), R0 = (st ? 5 + 9 * u : 3 + 10 * u) * (0.86f + 0.24f * hj), hh = 9.5f * hj * sinf(PI * powf(u, 0.7f)); const V c = st ? V{0, 0, 15} : V{(j % 3 - 1) * 3.6f, 0, 4.f - 9 * (j / 3)}, b = c + V{sinf(o) * R0, 0.4f, cosf(o) * R0}; m.cone(b, b + V{sinf(o) * (2 + 3 * u), hh, cosf(o) * (2 + 3 * u) - (st ? 0 : 3.f)}, (1.2f + 0.7f * hj) * (1.1f - 0.6f * u), 0.4f, mat, 0, 0, 0); } } // and the crown it leaves
  if (mare && q.melt > 0.1f) for (int j = 0; j < 14; j++) { const float h1 = fract(sinf(j * 12.99f) * 437.58f), h2 = fract(sinf(j * 78.23f) * 193.1f), u = fract(h1 + t * 2), y = 7 + 24 * h2, z = 8 - 20 * h1; const V a = at((h1 - 0.5f) * 9, y, z - 6 - 10 * u), b = a + R * V{(h2 - 0.5f) * 4, 1.5f * sinf(j + w), -(6 + 13 * h2) * q.melt * 1.3f}; const float r = 2.7f * q.melt * (1.2f - 0.7f * u); m.cone(a, b, r, 0.3f, j % 3 ? SHADE : FIRE, 0, 0, j % 3 ? 0.06f : -0.12f); }
  return m; }

// ------------------------------------------------------------------ surface

static float grain(V p) { auto h = [](float x, float y, float z) { return fract(sinf(x * 127.1f + y * 311.7f + z * 74.7f) * 4375.85f); }; const float X = floorf(p.x), Y = floorf(p.y), Z = floorf(p.z), a = smooth(p.x - X), b = smooth(p.y - Y), c = smooth(p.z - Z); auto e = [&](float z) { return mixf(mixf(h(X, Y, z), h(X + 1, Y, z), a), mixf(h(X, Y + 1, z), h(X + 1, Y + 1, z), a), b); }; return mixf(e(Z), e(Z + 1), c); }
/** a skin of overlapping scales that grow smaller and drown in the coat where `dense` (0..1) falls: u runs towards the tail. Adds their relief to `l` */
static bool scaled(float u, float v, float dense, float& l) { const float r = floorf(u / 3.0f), c = v / 3.6f + (fabsf(fmodf(r, 2)) > 0.5f ? 0.5f : 0), fu = u / 3.0f - r, fv = c - floorf(c) - 0.5f, e = fabsf(fu - 0.45f) * 1.25f + 2.1f * fv * fv; if (e > 0.80f * clampf(dense, 0, 1) * 1.05f) return false; l += 0.20f * (fu - 0.5f) - 0.05f; return true; }
static int tint(const Beast& m, const Prim& q, V p, float& l) {
  switch (q.paint & 255) {
    case FLANK: if (m.look4 == STEED) { const V b = m.chestM.inv(p - m.chestP); const float back = clampf((12 - b.z) / 22, 0, 1.3f), w = 1.15f - fabsf(b.y - 25.6f - 2.6f * back) / (7.0f - 4.6f * back) - (b.z > 13 ? b.z - 13 : 0) * 0.5f; if (scaled(-b.z, b.y, w, l)) return SCAL; } return q.mat; // from the shoulder they run out along the flank
    case NECKS: if (m.look4 == STEED) { float best = 1e9, s = 0; for (int i = 0; i < 5; i++) { const V e = m.mid[i + 1] - m.mid[i]; const float t = clampf(dot(p - m.mid[i], e) / dot(e, e), 0, 1), d = len(p - m.mid[i] - e * t); if (d < best) { best = d; s = i + t; } } const int i = std::min(4, (int)s); const float h = dot(p - mix(m.mid[i], m.mid[i + 1], s - i), norm(mix(m.nn[i], m.nn[i + 1], s - i))); /* towards the crest */ if (scaled(-s * 4.4f, h, 0.95f - (h > 0 ? 0.30f * h : 0.02f * -h) - 0.07f * s, l)) return SCAL; } return q.mat;
    case TAILS: { float t; sdPrim(q, p, &t); const V ax = norm(q.b - q.a), d = norm(p - (q.a + (q.b - q.a) * t)), sd = norm(cross(ax, V{0, 1, 0})); if (scaled(q.half.x + t * 3.5f, 2.6f * dot(d, sd) + 2.6f * d.y, 0.66f, l)) return SCAL; return q.mat; }
    case CLOTH: { const V b = m.chestM.inv(p - m.chestP); const float e = std::min(std::min(b.z + 8.9f, 7.4f - b.z), b.y - 20.6f + (m.look4 == MARE ? 1.6f * fabsf(fract(b.z / 3.4f) - 0.5f) * 2 - 0.6f : 0)); if (e < 0) return COAT; return e < 1.25f ? TRIM : SILK; }
    default: return q.mat; } }

// ------------------------------------------------------------------ picture. `fore` = the parts in front of the rider alone
struct Cell { int mat = -1; float l = 0, z = 0; int prim = -1; V p{}; };
static const Prim* riderShapes(int& n) { static vector<Prim> r; if (r.empty()) { auto c = [&](V a, V b, float ra, float rb) { r.push_back({ROUNDCONE, a, b, ra, rb, 0, 0, 0, 0, {}, {}, 0}); }; c({0, 3.2f, 0}, {0, 15, 0}, 5.4f, 5.2f); c({0, 23.6f, 0.7f}, {0, 24.6f, 0.7f}, 7.4f, 7.4f); c({0, 28, 0}, {0, 32, 0}, 6.4f, 3.0f);
    for (int s = -1; s <= 1; s += 2) { const float x = (float)s; c({x * 2.7f, 2.6f, 0}, {x * 7.5f, 0.8f, 4.6f}, 3.3f, 2.8f); c({x * 7.5f, 0.8f, 4.6f}, {x * 8.5f, -6.4f, 2.6f}, 2.8f, 2.5f); c({x * 8.5f, -6.4f, 2.6f}, {x * 8.9f, -6.8f, 5.2f}, 2.4f, 2.0f); c({x * 5.7f, 13.6f, 0}, {x * 7.4f, 8.4f, 2.4f}, 2.6f, 2.3f); c({x * 7.4f, 8.4f, 2.4f}, {x * 3.0f, 7.0f, 8.0f}, 2.3f, 2.1f); } } n = (int)r.size(); return r.data(); }
static void renderBeast(const Beast& m, float yaw, Img& out, int ox, int oy, int W, int Hh, int baseY, Img* fore, int fx, int fy) {
  const int SS = 4; const float cp = cosf(CAM_PITCH), sp = sinf(CAM_PITCH), cy = cosf(yaw), sy = sinf(yaw); const uint32_t (*pal)[5] = INK[m.look4];
  auto toModel = [&](V v) { float y = v.y * cp + v.z * sp, z = -v.y * sp + v.z * cp; return V{v.x * cy - z * sy, y, v.x * sy + z * cy}; }; auto toView = [&](V p) { float x = p.x * cy + p.z * sy, z = -p.x * sy + p.z * cy; return V{x, p.y * cp - z * sp, p.y * sp + z * cp}; };
  const V L = toModel(norm({-0.55f, 0.80f, 0.55f})), D = toModel({0, 0, -1}), Rm = toModel(norm({0.75f, 0.35f, -0.45f})), Hv = norm(L - D); vector<Cell> c(W * Hh);
  auto reach = [](const Prim& q) { return q.type == ROUNDCONE ? std::max(q.ra, q.rb) : len(q.half) + q.ra; }; auto glows = [](int mat) { return mat == FIRE || mat == GLOW; };
  struct Ball { V c; float r; }; vector<Ball> balls; vector<short> hot; for (int i = 0; i < (int)m.p.size(); i++) { auto& q = m.p[i]; balls.push_back({q.type == ROUNDCONE ? (q.a + q.b) * 0.5f : q.a, 5.5f + q.k + (q.type == ROUNDCONE ? len(q.b - q.a) * 0.5f : 0) + reach(q)}); if (glows(q.mat)) hot.push_back((short)i); }
  auto crossing = [&](const vector<Prim>& ps, V o, short* only) { int n = 0; for (int i = 0; i < (int)ps.size() && n < 200; i++) { const Prim& q = ps[i]; V e = q.type == ROUNDCONE ? q.b - q.a : V{0, 0, 0}, w = o - q.a; e = e - D * dot(e, D); w = w - D * dot(w, D); const float l2 = dot(e, e), t = l2 > 1e-6f ? clampf(dot(w, e) / l2, 0, 1) : 0; if (len(w - e * t) - reach(q) - q.k < 1.2f) only[n++] = (short)i; } return n; };
  Model bone; bone.p = m.bone; short only[200], bo[200], by[400];
  for (int py = 0; py < Hh; py++) for (int px = 0; px < W; px++) { const float vx = px - W / 2 + 0.5f, vy = baseY - py - 0.5f; const V o0 = toModel({vx, vy, 0}); const int count = crossing(m.p, o0, only); if (!count) continue; const int nbone = m.bone.empty() ? 0 : crossing(m.bone, o0, bo);
    int votes[MTS] = {}, hits = 0, prm[MTS]; float lum[MTS] = {}, dep[MTS] = {}; V pos[MTS];
    for (int s = 0; s < SS * SS; s++) { const float ax = vx + ((s % SS) + 0.5f) / SS - 0.5f, ay = vy + ((s / SS) + 0.5f) / SS - 0.5f; const V o = toModel({ax, ay, 75}); float t = 0; Hit h{0, -1}; bool ok = false; for (int i = 0; i < 80; i++) { h = mapScene(m, o + D * t, only, count); if (h.d < 0.03f) { ok = true; break; } t += h.d * 0.92f; if (t > 150) break; } if (!ok) continue;
      const V p = o + D * t; const Prim& q = m.p[h.prim]; const bool fire = q.mat == FIRE; int nb = 0; for (int i = 0; i < (int)balls.size() && nb < 400; i++) { if (!fire && m.p[i].mat == FIRE) continue; /* fire throws no shadow */ V w = balls[i].c - p; w = w - L * clampf(dot(w, L), 0, 16.5f); if (dot(w, w) < balls[i].r * balls[i].r) by[nb++] = (short)i; }
      const float e = 0.12f; const V n = norm(V{1, -1, -1} * mapScene(m, p + V{e, -e, -e}, by, nb).d + V{-1, -1, 1} * mapScene(m, p + V{-e, -e, e}, by, nb).d + V{-1, 1, -1} * mapScene(m, p + V{-e, e, -e}, by, nb).d + V{1, 1, 1} * mapScene(m, p + V{e, e, e}, by, nb).d);
      float l; int mt = q.mat;
      if (fire) { float thick = 0; for (int k = 0; k < 10; k++) { const V r = p + D * (0.35f + k * 0.7f); Hit in{0, -1}; for (int i = 0; i < count; i++) if (m.p[only[i]].mat == FIRE) { const float d = sdPrim(m.p[only[i]], r); if (d < in.d) in = {d, only[i]}; } if (in.prim >= 0) thick += 0.7f * std::max(0.1f, 1 + 4 * m.p[in.prim].bias); } l = 0.16f + 0.98f * (1 - expf(-thick / 3.4f)); } // light adds up through the depth of a flame: white where it is thick, violet at the tips
      else if (mt == GLOW) l = 0.23f + 0.78f * powf(clampf(-dot(n, D), 0, 1), 1.3f) + q.bias;
      else { float ao = 0; for (int k = 1; k <= 3; k++) { const float hh = k * 1.5f; ao += clampf((hh - mapScene(m, p + n * hh, by, nb).d) / hh, 0, 1) / k; } ao = 1 - 0.42f * ao;
        float sh = 1, tt = 1.2f; for (int k = 0; k < 9 && tt < 16; k++) { const float d = mapScene(m, p + n * 0.4f + L * tt, by, nb).d; sh = std::min(sh, 5 * d / tt); if (sh < 0.02f) break; tt += clampf(d, 0.6f, 3); } sh = clampf(sh, 0, 1);
        float diff = clampf(dot(n, L) * 0.62f + 0.38f, 0, 1); diff = mixf(std::min(diff, 0.36f), diff, 0.25f + 0.75f * sh); float rim = clampf(dot(n, Rm), 0, 1); rim = rim * rim * 0.22f; l = (0.10f + 0.98f * diff) * ao + rim + q.bias; mt = tint(m, q, p, l); const float sp2 = clampf(dot(n, Hv), 0, 1);
        if (mt == COAT) l = l * 0.90f + powf(sp2, 18.f) * 0.32f * sh; if (mt == SCAL) l += powf(sp2, 14.f) * 0.30f; if (mt == GILT || mt == WET) l += powf(sp2, 14.f) * 0.5f; if (mt == MANE) l = l * 0.95f + 0.07f; if (mt == SHADE) l = l * 0.8f + 0.1f;
        if (mt == COAT || mt == SCAL) { float g = 0; for (short i : hot) { const Prim& f = m.p[i]; const float d = sdPrim(f, p); if (d < 4.6f) g = std::max(g, (1 - d / 4.6f) * (f.mat == GLOW ? 1.0f : 0.62f)); } if (g > 0.42f) { mt = LIT; l = l * 0.8f + g * 0.30f; } } }
      if (nbone && (mt == COAT || mt == LIT)) { float tb = std::max(0.f, t - 0.5f); for (int i = 0; i < 24; i++) { const float d = mapScene(bone, o + D * tb, bo, nbone).d; if (d < 0.05f) { const float deep = tb - t; mt = BONES; l = 0.60f - 0.12f * std::max(0.f, deep) + l * 0.25f + bone.p[mapScene(bone, o + D * tb, bo, nbone).prim].bias; break; } tb += d; if (tb - t > 2.6f) break; } }
      votes[mt]++; hits++; lum[mt] += l; dep[mt] += 75 - t; prm[mt] = h.prim; pos[mt] = p; }
    if ((hits + votes[FIRE]) * 2 < SS * SS) continue;
    int b = 0; float bw = -1; for (int k = 0; k < MTS; k++) { const float w = votes[k] * (k == TRIM || k == GILT ? 1.5f : k == BONES ? 1.3f : k == FIRE ? 1.2f : 1.f); if (w > bw) { bw = w; b = k; } }
    Cell& q = c[py * W + px]; q.mat = b; q.l = lum[b] / votes[b]; q.z = dep[b] / votes[b]; q.prim = prm[b]; q.p = pos[b];
    if (m.melt > 0.02f && b != FIRE && b != SHADE) { const V l = m.chestM.inv(q.p - m.chestP); const float far = clampf((8 - l.z) / 26 + (22 - l.y) / 40, -0.5f, 1), k = m.melt * (0.72f + 0.6f * far), n = 0.65f * grain(V{l.x * 0.22f, l.y * 0.22f, l.z * 0.13f}) + 0.35f * grain(V{l.x * 0.5f, l.y * 0.5f, l.z * 0.3f}); if (n < k - 0.24f) q = Cell(); else if (n < k - 0.02f) { q.mat = SHADE; q.l *= 0.9f; } else if (n < k + 0.03f) { q.mat = FIRE; q.l = 0.42f; } } }
  /** groups of touching cells smaller than `least` are taken out: `keep` says whether a cell counts, `drop` removes it */
  auto crumbs = [&](auto keep, auto drop, int least) { vector<char> seen(W * Hh, 0); for (int s = 0; s < W * Hh; s++) if (keep(s) && !seen[s]) { vector<int> set{s}; seen[s] = 1; for (size_t h = 0; h < set.size(); h++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { const int X = set[h] % W + i, Y = set[h] / W + j, u = Y * W + X; if (X < 0 || Y < 0 || X >= W || Y >= Hh || seen[u] || !keep(u)) continue; seen[u] = 1; set.push_back(u); } if ((int)set.size() < least) for (int u : set) drop(u); } };
  crumbs([&](int i) { return c[i].mat >= 0; }, [&](int i) { if (c[i].mat != WET) c[i] = Cell(); }, 7);
  auto at = [&](int x, int y) -> Cell* { return x < 0 || y < 0 || x >= W || y >= Hh ? nullptr : &c[y * W + x]; }; vector<int> lv(W * Hh, -1); static const float th[4] = {0.24f, 0.46f, 0.70f, 0.95f}; const int dx[4] = {1, -1, 0, 0}, dy[4] = {0, 0, 1, -1};
  for (int i = 0; i < W * Hh; i++) if (c[i].mat >= 0) { int k = 0; while (k < 4 && c[i].l > th[k]) k++; lv[i] = k; }
  { auto keep = c; for (int y = 0; y < Hh; y++) for (int x = 0; x < W; x++) { Cell* q = at(x, y); if (q->mat < 0) continue; int same = 0, best = 0; Cell* nb = nullptr; int nl = 0; for (int k = 0; k < 4; k++) { const int j = (y + dy[k]) * W + x + dx[k]; Cell* n = at(x + dx[k], y + dy[k]); if (!n || keep[j].mat < 0) continue; if (keep[j].mat == q->mat) same++; else { int cnt = 0; for (int e = 0; e < 4; e++) { Cell* o = at(x + dx[e], y + dy[e]); if (o && keep[(y + dy[e]) * W + x + dx[e]].mat == keep[j].mat) cnt++; } if (cnt > best) { best = cnt; nb = &keep[j]; nl = lv[j]; } } } // a lone pixel of another colour is noise
      if (!same && best >= 3 && q->mat != GILT) { q->mat = nb->mat; lv[y * W + x] = nl; } } }
  for (int pass = 0; pass < 2; pass++) { auto nl = lv; for (int y = 0; y < Hh; y++) for (int x = 0; x < W; x++) { Cell* q = at(x, y); if (q->mat < 0) continue; int same = 0, cnt[5] = {}; for (int k = 0; k < 4; k++) { Cell* n = at(x + dx[k], y + dy[k]); if (n && n->mat == q->mat) { const int l = lv[(y + dy[k]) * W + x + dx[k]]; cnt[l]++; if (l == lv[y * W + x]) same++; } } if (!same) { int bi = -1, bc = 0; for (int l = 0; l < 5; l++) if (cnt[l] > bc) { bc = cnt[l]; bi = l; } if (bc >= 2) nl[y * W + x] = bi; } } lv = nl; }
  { auto l2 = lv; for (int y = 0; y < Hh; y++) for (int x = 0; x < W; x++) { Cell* q = at(x, y); if (q->mat < 0 || q->mat == FIRE) continue; float dd = 0; int om = -1; bool other = false; for (int k = 0; k < 4; k++) { Cell* n = at(x + dx[k], y + dy[k]); if (n && n->mat >= 0 && n->z - q->z > dd) { dd = n->z - q->z; om = n->mat; other = n->mat != q->mat || n->prim != q->prim; } } // the pixel behind an overlapping shape drops one step
      if (dd > 2.4f && other && om != FIRE) l2[y * W + x] = std::max(0, lv[y * W + x] - (dd > 5 && !(q->mat == MANE && om == MANE) ? 2 : 1)); } lv = l2; }
  // what is in front of the rider: nearer than the rider's stand-in where that covers it (and a little around it), and further out simply well in front of the saddle
  vector<char> fr(W * Hh, 0); if (fore) { int n; const Prim* rs = riderShapes(n); vector<float> pz(W * Hh, -1e9f); vector<char> on(W * Hh, 0); for (int py = 0; py < Hh; py++) for (int px = 0; px < W; px++) { V o = toModel({px - W / 2 + 0.5f, baseY - py - 0.5f, 90}) - m.seat; float t = 0; for (int i = 0; i < 60; i++) { float d = 1e9; for (int j = 0; j < n; j++) d = std::min(d, sdPrim(rs[j], o + D * t)); if (d < 0.05f) { pz[py * W + px] = 90 - t; on[py * W + px] = 1; break; } t += d; if (t > 170) break; } }
    for (int y = 0; y < Hh; y++) for (int x = 0; x < W; x++) { const Cell& q = c[y * W + x]; if (q.mat < 0) continue; const bool trunk = m.p[q.prim].paint & TRUNK; float z = -1e9f, best = 1e9; const int far = on[y * W + x] ? 2 : 24; for (int j = -far; j <= far; j++) for (int i = -far; i <= far; i++) { const int X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= W || Y >= Hh || !on[Y * W + X]) continue; const float d = (float)(i * i + j * j); best = std::min(best, d); if (d <= 5) z = std::max(z, pz[Y * W + X]); if (d <= 10 && z < -1e8f) z = pz[Y * W + X]; }
      const V r = q.p - m.seat; const float zc = -r.x * sy + r.z * cy; if (best <= 10) fr[y * W + x] = q.z > z + (trunk ? 1.4f : 0.2f); else if (best <= 24 * 24) fr[y * W + x] = !trunk && zc > 4.5f; }
    crumbs([&](int i) { return fr[i] != 0; }, [&](int i) { fr[i] = 0; }, 18); } // a crumb of mane between arm and body is no part, the clothes of the rider fill that gap
  auto put = [&](int x, int y, RGB col, bool f) { if (x < 0 || y < 0 || x >= W || y >= Hh) return; for (int k = 0; k < (f ? 2 : 1); k++) { uint8_t* o = k ? fore->at(fx + x, fy + y) : out.at(ox + x, oy + y); o[0] = col.r; o[1] = col.g; o[2] = col.b; o[3] = 255; } };
  for (int y = 0; y < Hh; y++) for (int x = 0; x < W; x++) { const int i = y * W + x; if (c[i].mat >= 0) put(x, y, hex(pal[c[i].mat][lv[i]]), fr[i]); }
  for (int y = 0; y < Hh; y++) for (int x = 0; x < W; x++) { if (c[y * W + x].mat >= 0) continue; int bm = -1; bool lit = false, f = false; float bz = -1e9; for (int k = 0; k < 4; k++) { Cell* n = at(x + dx[k], y + dy[k]); if (n && n->mat >= 0 && n->z > bz) { bz = n->z; bm = n->mat; f = fr[(y + dy[k]) * W + x + dx[k]]; lit = (k == 0 || k == 2) && lv[(y + dy[k]) * W + x + dx[k]] >= 3; } } // selective outline: coloured, lighter on the lit side
    if (bm < 0) continue; const RGB d = hex(pal[bm][0]); const float k = lit ? 0.80f : 0.50f; put(x, y, {(uint8_t)(d.r * k + 10), (uint8_t)(d.g * k + 6), (uint8_t)(d.b * k + 16)}, f); }
  for (auto& d : m.marks) { const V n = toView(d.n); if (n.z < 0.22f) continue; const V v = toView(d.p); const int w = n.z < 0.55f ? std::max(1, d.w - 1) : d.w, x0 = (int)floorf(v.x + W / 2 - (w - 1) * 0.5f), y0 = (int)floorf(baseY - v.y - (d.h - 1) * 0.5f); for (int j = 0; j < d.h; j++) for (int i = 0; i < w; i++) { Cell* q = at(x0 + i, y0 + j); if (q && q->mat >= 0 && q->z < v.z + 3) put(x0 + i, y0 + j, hex(d.hi && !i && !j ? d.hi : d.c), fr[(y0 + j) * W + x0 + i]); } }
}

// ------------------------------------------------------------------ sheets
struct Act { std::string name; int frames; float fps; bool loop; HP (*pose)(float); float lag; int cyc; };
struct Book { const char* n; int look; bool ride; int w, h, base; vector<Act> acts; };
int main(int argc, char** argv) {
  const std::string out = argc > 1 ? argv[1] : ".", which = std::string(",") + (argc > 2 ? argv[2] : "all") + ",", some = argc > 3 ? std::string(",") + argv[3] + "," : "", dirs = argc > 4 ? argv[4] : "01234567";
  const vector<Act> wild = {{"idle", 6, 6, true, hIdle, 0.05f, 1}, {"walk", 8, 0, true, hWalk, 0.04f, 1}, {"run", 8, 0, true, hRun, 0.05f, 1}, {"stomp", 9, 0, false, hStomp, 0.06f, 2}, {"roar", 6, 0, false, hRoar, 0.08f, 2}, {"hurt", 3, 0, false, hHurt, 0.2f, 1}};
  auto rode = [](HP (*act)(float)) { return vector<Act>{{"idle", 8, 7, true, hIdle, 0.05f, 1}, {"walk", 8, 0, true, hWalk, 0.04f, 1}, {"run", 12, 0, true, hRun, 0.05f, 1}, {"air", 4, 9, true, hAir, 0.05f, 1}, {"act", 8, 0, false, act, 0.07f, 2}}; };
  vector<Book> all = {{"steed", STEED, false, 136, 112, 86, wild}, {"mare", MARE, false, 136, 112, 86, wild}, {"mount_steed", STEED, true, 136, 104, 78, rode(hBurst)}, {"mount_mare", MARE, true, 136, 104, 78, rode(hFade)}};
  for (auto& b : all) { if (which != ",all," && which.find(std::string(",") + b.n + ",") == std::string::npos) continue; int N = 0; for (auto& a : b.acts) N += a.frames; const int cols = 16, cells = N * 8 * (b.ride ? 2 : 1); Img sheet(cols * b.w, (cells + cols - 1) / cols * b.h); struct Job { Beast m; int f, d; }; vector<Job> jobs; std::string js = "{\"fw\":" + std::to_string(b.w) + ",\"fh\":" + std::to_string(b.h) + ",\"base\":" + std::to_string(b.base) + ",\"cols\":" + std::to_string(cols) + ",\"anims\":{", seat; int start = 0;
    for (auto& a : b.acts) { char s[200]; snprintf(s, 200, "%s\"%s\":{\"start\":%d,\"frames\":%d,\"fps\":%g,\"loop\":%s}", start ? "," : "", a.name.c_str(), start, a.frames, a.fps, a.loop ? "true" : "false"); js += s; const size_t at = some.find("," + a.name); const std::string pick = at == std::string::npos ? "" : some.substr(at + 1 + a.name.size(), some.find(',', at + 1) - at - 1 - a.name.size());
      for (int f = 0; f < a.frames; f++) { const float t = a.loop ? (float)f / a.frames : (float)f / std::max(1, a.frames - 1); Beast m = horse(b.look, a.pose, t, a.loop, a.lag, a.cyc, b.ride); for (int d = 0; d < 8; d++) { const float cy = cosf(d * PI / 4), sy = sinf(d * PI / 4), z = -m.seat.x * sy + m.seat.z * cy; if (b.ride) { char q[40]; snprintf(q, 40, "%s%d,%d", seat.empty() ? "" : ",", (int)lroundf(b.w / 2 + m.seat.x * cy + m.seat.z * sy), (int)lroundf(b.base - m.seat.y * cosf(CAM_PITCH) + z * sinf(CAM_PITCH))); seat += q; }
          if (!some.empty() && (at == std::string::npos || (pick.size() && (pick + "+").replace(0, 1, "+").find("+" + std::to_string(f) + "+") == std::string::npos))) continue; if (dirs.find((char)('0' + d)) == std::string::npos) continue; jobs.push_back({m, start + f, d}); } } start += a.frames; }
    js += "}"; if (b.ride) js += ",\"half\":" + std::to_string(N) + ",\"seat\":[" + seat + "]"; js += "}"; std::atomic<size_t> n{0}; vector<std::thread> th; const char* cores = getenv("CORES"); for (unsigned i = 0; i < (cores ? (unsigned)atoi(cores) : std::max(1u, std::thread::hardware_concurrency())); i++) th.emplace_back([&] { for (size_t j; (j = n++) < jobs.size();) { const Job& q = jobs[j]; const int s = q.f * 8 + q.d, u = s + N * 8; renderBeast(q.m, q.d * PI / 4, sheet, s % cols * b.w, s / cols * b.h, b.w, b.h, b.base, b.ride ? &sheet : nullptr, u % cols * b.w, u / cols * b.h); } }); for (auto& t : th) t.join();
    writePAM(out + "/" + b.n + ".pam", sheet); FILE* o = fopen((out + "/" + b.n + ".json").c_str(), "w"); fputs(js.c_str(), o); fclose(o); int touch = 0; for (int s = 0; s < cells; s++) for (int y = 0; y < b.h; y++) for (int x = 0; x < b.w; x++) if ((!x || !y || x == b.w - 1 || y == b.h - 1) && sheet.at(s % cols * b.w + x, s / cols * b.h + y)[3]) { touch++; y = b.h; break; }
    printf("%s: %d cells drawn, sheet %dx%d, %d cells touch their border\n", b.n, (int)jobs.size(), sheet.w, sheet.h, touch); fflush(stdout); }
}
