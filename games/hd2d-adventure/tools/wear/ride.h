// In the saddle: the three moves of a rider, the same for every class, and how long cloth falls when somebody sits astride.
// The seat is at height SEAT over the middle of the cell. The mount itself is not here: a barrel that nobody sees stands for its
// back, hides the leg behind it and keeps coats, capes and hair from sinking into it.
#pragma once
namespace saddle {
static const float SEAT = 13.4f; // the pelvis is 3.2 above it
/** hides what is behind the mount; it has to be the first shape of a rider */
static void barrel(Rig& r) { r.m.cone({0, SEAT - 6.5f, -13}, {0, SEAT - 6.5f, 13}, 6.3f, 6.3f, VOID); }

/** astride, both hands on the reins. h = where the hands are, seen from the seat */
static Pose astride(V h, float pitch = 8) { Pose p; p.stow = 1; p.kneeOut = 0.9f; for (int i = 0; i < 2; i++) { const float s = i ? -1 : 1; p.foot[i] = {{s * 8.5f, SEAT - 6.4f, 2.6f}, pitch}; p.arm[i].ik = true; p.arm[i].target = {s * h.x, SEAT + h.y, h.z}; p.arm[i].pole = {s * 1.0f, -0.55f, -0.7f}; } return p; }
/** at ease: a little sway for every step below */
static Pose sit(float t) { const float a = sinf(2 * PI * t), b = cosf(2 * PI * t); Pose p = astride({3.0f, 7.0f + 0.3f * a, 8.0f}); p.plean = 1; p.clean = 2 + 1.4f * a; p.croll = 1.6f * b; p.cyaw = 1.5f * a; p.hroll = -1.2f * b; p.hpitch = -1.5f * a;
  p.scarfDir = {0.08f, -1, -0.38f}; p.scarfAmp = 0.8f; p.scarfPhase = t; p.hairPhase = t; p.hairLift = 0.10f * a; return p; }
/** flat out: deep over the neck, out of the saddle at every bound, everything loose flies */
static Pose gallop(float t) { const float a = sinf(2 * PI * t), b = cosf(2 * PI * t); Pose p = astride({3.2f, 7.4f - 0.5f * a, 11.2f + 0.7f * b}, 2); p.pelvis = {0, 0.7f + 0.7f * a, -0.6f}; p.plean = 20 + 2 * b; p.clean = 9 - 3 * a; p.hpitch = -16 + 2 * a;
  p.scarfDir = norm(V{0.03f, -0.16f - 0.10f * a, -1}); p.scarfAmp = 1.3f; p.scarfPhase = t; p.hairPhase = t; p.hairBack = 1.0f; p.hairLift = 0.45f - 0.35f * a; return p; }
/** go! The right arm comes from behind, flies forward and up, and the whole body follows it */
static Pose cheer(float t) { struct K { V hand, pole; float up, lean, chest, yaw, roll, back, lift; V wind; }; static const K k[4] = {
    {{-10.6f, 9.0f, -3.4f}, {-0.6f, 0.2f, -1}, 0.0f, 3, 4, -16, 0, 0.0f, 0.1f, {0.06f, -1, -0.35f}}, {{-9.4f, 16.0f, 9.4f}, {-1, -0.5f, -0.2f}, 0.8f, 7, 5, 4, -2, 0.3f, -0.2f, {0.05f, -0.8f, -0.8f}},
    {{-8.6f, 23.4f, 12.6f}, {-1, -0.2f, -0.3f}, 1.5f, 8, 2, 22, -5, 0.7f, 0.4f, {0.05f, -0.25f, -1}}, {{-9.0f, 21.4f, 12.0f}, {-1, -0.2f, -0.4f}, 0.8f, 6, 2, 16, -3, 0.4f, 0.6f, {0.08f, -0.6f, -0.9f}}}; const K& q = k[(int)(t * 3 + 0.5f)];
  Pose p = astride({3.0f, 7.2f, 8.6f}); p.arm[1].target = q.hand + V{0, SEAT, 0}; p.arm[1].pole = q.pole; p.pelvis = {0, q.up, 0}; p.plean = q.lean; p.clean = q.chest; p.cyaw = q.yaw; p.croll = q.roll; p.hyaw = -q.yaw * 0.7f; p.hpitch = -5; p.hairBack = q.back; p.hairLift = q.lift; p.scarfDir = q.wind; p.scarfAmp = 1.0f; p.scarfPhase = p.hairPhase = t * 0.75f; return p; }

/** a long skirt or robe astride: every fold starts at the waist, runs over what it meets, thigh, knee or the back of the mount, and
 *  hangs down from there. len = how long, ease = room for another skirt under it, a0..a1 = the part that is there, 0 = front */
static Net skirt(const Rig& r, float len, float waist, float th, float ease = 0, float a0 = 0, float a1 = 360) {
  Net c; c.ring = a1 - a0 > 359; c.n = c.ring ? 12 : 11; c.l = 5; for (int i = 0; i < c.l; i++) c.r[i] = i < c.l - 1 ? th : th * 0.95f; const float R = th * 0.75f + ease, STEP = 0.7f, a = r.q.scarfPhase * 2 * PI; V air = r.wind; air.y = std::max(air.y, 0.f);
  for (int j = 0; j < c.n; j++) { const float g = rad(a0 + (a1 - a0) * j / (c.ring ? c.n : c.n - 1)); const V o = r.Rp * V{sinf(g), 0, cosf(g)}; const float front = std::max(0.f, cosf(g)), back = std::max(0.f, -cosf(g)), L = len * (1 - (r.floor ? 0.12f : 0.45f) * front * front - 0.10f * back); // in front it is pulled up to the saddle horn
    V p = r.pp(sinf(g) * waist, 1.0f, cosf(g) * waist * 0.84f), n; c.p[j][0] = p; const int N = std::max(5, (int)(L / STEP)); int row = 1;
    for (int s = 1; s <= N; s++) { const float u = (float)s / N; V x = p + norm(V{0, -1, 0} + o * mixf(0.9f, 0.12f, std::min(1.f, u * 1.6f)) + air * (u * (0.35f + 0.9f * back)) + V{0, sinf(a - u * 4 + g) * r.q.scarfAmp * 0.12f * u, 0}) * STEP;
      for (int k = 0; k < 8; k++) { const float d = r.sunk(x, R, n); if (d < 0.05f) break; x = p + norm(x + norm(n + o * 0.5f) * d - p) * STEP; } p = x; if (s >= row * N / (c.l - 1) && row < c.l) c.p[j][row++] = p; } }
  for (int k = 0; k < 2; k++) { const Net w = c; for (int j = 0; j < c.n; j++) { if (!c.ring && (!j || j == c.n - 1)) continue; for (int i = 1; i < c.l; i++) { V x = w.p[j][i] * 0.5f + (w.p[(j + 1) % c.n][i] + w.p[(j + c.n - 1) % c.n][i]) * 0.25f, n; const float d = r.sunk(x, R, n); if (d > 0) x = x + n * d; c.p[j][i] = x; } } } // neighbours pull at each other: one skirt, not a dozen ribbons
  return c; }
}
