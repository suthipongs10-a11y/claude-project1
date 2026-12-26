// Wings of skin: demons, dragons, bats.
#pragma once
namespace wings {
/** ปีศาจ: long fingers, a torn red skin between them, claws on every joint */
static void demon(Side& w) { const Flap& f = w.f; const float o = f.open; const Arm a = arm(f, 9, 15, 0, 4); const V E = a.elbow, R = a.wrist; const int n = 4; V tip[5]; const float L[4] = {25, 27, 24, 18};
  for (int i = 0; i < n; i++) { const float u = i / (n - 1.f), deg = mixf(a.hand + mixf(-4, 14, o), mixf(-88, -92, o), u) + f.tip * 0.3f * (1 - u); tip[i] = R + way(deg) * (L[i] * mixf(0.9f, 1, o)); } tip[4] = {1.5f, -10.5f, 0};
  for (int i = 0; i < n; i++) { const V mid = mix(R, tip[i], 0.5f) + V{0.6f, 1.2f, 0}; w.line({R + V{0, 0, 0.5f}, mid + V{0, 0, 0.7f}, tip[i] + V{0, 0, 0.3f}}, 1.05f, 0.45f, HORN, 0.02f); }
  auto skin = [&](V a0, V b0, V root, float sag, float bias) { /* the hem hangs between two fingers in a curve */ const int k = 5; V last = a0; for (int i = 1; i <= k; i++) { const float u = (float)i / k; V p = mix(a0, b0, u); p = mix(p, root, sag * sinf(u * PI)); w.web(root, last, p, 0.45f, TUNIC, bias + 0.05f * cosf(u * PI * 2)); last = p; } };
  for (int i = 0; i + 1 < n; i++) skin(tip[i], tip[i + 1], R, 0.30f, i & 1 ? -0.06f : 0.04f); skin(tip[3], mix(tip[4], E, 0.1f), mix(R, E, 0.5f), 0.26f, -0.04f); w.web(R, E, mix(tip[3], R, 0.4f), 0.45f, TUNIC, -0.05f); w.web(E, {0, 0, 0}, tip[4], 0.45f, TUNIC, -0.08f); w.web(E, tip[4], mix(tip[3], E, 0.35f), 0.45f, TUNIC, -0.04f);
  w.line({{-0.6f, -0.4f, 0.4f}, E + V{0, 0, 0.6f}, R + V{0, 0, 0.6f}}, 2.1f, 1.45f, HORN, 0.04f, 1, 0.8f); w.line({R + V{0, 0, 0.8f}, R + V{1.4f, 3.4f, 1.2f}, R + V{4.2f, 5.6f, 1.6f}}, 1.35f, 0.4f, GOLD, 0.1f); w.line({E + V{0, 0, 0.8f}, E + V{-0.6f, -2.6f, 0.8f}}, 1.1f, 0.4f, GOLD, 0.05f); for (int i = 0; i < n; i++) w.rod(tip[i], tip[i] + norm(tip[i] - R) * 2.2f, 0.7f, 0.3f, GOLD, 0.05f); }
static Enrol skins([] {
  palette("wing_demon", {{TUNIC, {0x3a0716, 0x6a0c1e, 0xa51626, 0xd8303a, 0xff6a58}}, {HORN, {0x120c18, 0x241a2c, 0x3c2c42, 0x5e4660, 0x92748e}}, {GOLD, {0x4a3a3a, 0x8a7468, 0xc4ae94, 0xeadcc0, 0xfffbea}}}); PAIRS.push_back({"demon", demon}); });
}
