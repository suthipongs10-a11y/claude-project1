// Wings of flowing water, from the brook that gave the first town its name: they come out of a mystery box and from nowhere else. Needs wings/scales.h (hang) and wings/garden.h (tiny) before it.
#pragma once
namespace wings {
namespace rivers {
static const int WATER = TUNIC, AQUA = SCARF, FOAM = CREAM, RIM = PANTS, GEM = LEAF;
/** one band of the current: where it springs, how it runs (its heading at the root, on the way and where the curl begins), how long and how broad it is, and its curl: how far it turns, how tight, how thick it ends */
struct Run { V p; float d0, d1, d2, L, wide, turn, r0, r1, end; };
/** the middle line of a band and how broad it is at every place of it */
struct Line { vector<V> c; vector<float> h, dir; int bow = 0; };
static Line flow(const Run& k, float q, float ripple) { Line l; V p = k.p; const int A = 18, B = 15; l.bow = A; auto add = [&](float deg, float h) { l.c.push_back(p); l.h.push_back(h); l.dir.push_back(deg); };
  auto head = [&](float u) { const float a = mixf(k.d0, k.d1, u), b = mixf(k.d1, k.d2, u); return mixf(a, b, u) + ripple * u * sinf(q - u * 3.6f); };
  for (int i = 0; i <= A; i++) { const float u = (float)i / A; add(head(u), k.wide * 0.5f * mixf(mixf(0.56f, 1, smooth(u / 0.45f)), 0.46f, smooth((u - 0.45f) / 0.55f))); if (i < A) p = p + way(head(u + 0.5f / A)) * (k.L / A); }
  const float d = head(1), h0 = l.h.back(); for (int i = 1; i <= B; i++) { const float u = (float)i / B, r = mixf(k.r0, k.r1, smooth((u - 0.5f / B) / 0.5f)), st = k.turn / B; p = p + way(d + st * (i - 0.5f)) * (r * fabsf(rad(st))); add(d + st * i, mixf(h0, k.end, k.end < 0.5f ? u : smooth(u / 0.55f))); }
  return l; }
/** how far back the wing is held: never edge-on to one of the 8 directions */
static float held(const Flap& f) { if (f.kind || tiny(f)) return 0; const float to = f.sweep < 39 ? mixf(23, 30, clampf((f.sweep - 5) / 33, 0, 1)) : f.sweep + 20; return to - f.sweep; }
static void river(Side& r) { const Side w = hang(r, 5).joint(0, 0, 0, held(r.f)); const Flap& f = w.f; const float o = clampf(f.open, 0, 1), q = f.ph * 2 * PI, g = mixf(0.80f, 1, smooth(o / 0.9f)); const bool bag = tiny(f);
  auto current = [&](Run k, float fold, float at, float back, float twist, float z) { if (f.ground > -90 && !f.kind) fold += 34; /* sitting: the tips stay off the ground */ k.d0 = mixf(fold, k.d0, o); k.d1 = mixf(fold, k.d1, o) + f.tip * 0.35f; k.d2 = mixf(fold, k.d2, o) + f.tip * 0.8f; k.L *= g; k.wide *= g * (bag ? 0.95f : 1); if (bag) { k.turn *= 0.85f; k.r0 *= 1.15f; k.r1 *= 1.15f; k.end *= 1.3f; }
    const float a0 = (k.d0 + k.d1) * 0.5f; const Side S = w.joint(k.p.x, k.p.y, a0, bag ? 0 : back, bag ? 0 : twist, z); k.p = {0, 0, 0}; k.d0 -= a0; k.d1 -= a0; k.d2 -= a0;
    const Line l = flow(k, q + at, 4); const int n = l.c.size(); vector<V> a, b; for (int i = 0; i < n; i++) { const V t = way(l.dir[i] + 90) * l.h[i]; a.push_back(l.c[i] + t); b.push_back(l.c[i] - t); }
    { const float h = l.h[n - 1]; for (int i = 1; i < 5; i++) a.push_back(l.c[n - 1] + way(l.dir[n - 1] + 90 - 36 * i) * h); } a.insert(a.end(), b.rbegin(), b.rend());
    S.plate(a, 0.5f, WATER, false, 0, [=](float x, float y, float e) -> Ink {
      float best = 1e9f, v = 0, s = 0; for (int i = 0; i + 1 < n; i++) { const V p = l.c[i], d = l.c[i + 1] - p; const float t = clampf(((x - p.x) * d.x + (y - p.y) * d.y) / (d.x * d.x + d.y * d.y), 0, 1), ex = x - p.x - d.x * t, ey = y - p.y - d.y * t, m = ex * ex + ey * ey; if (m < best) { best = m; s = i + t; v = (d.x * ey - d.y * ex) / sqrtf(d.x * d.x + d.y * d.y) / mixf(l.h[i], l.h[i + 1], t); } }
      const float u = s / l.bow; /* 1 = where the curl begins */ if (u > 0.05f && e < (bag ? 0.2f : v > 0 ? mixf(1.15f, 0.5f, smooth((u - 0.8f) / 0.5f)) : 0.75f * (1 - smooth((u - 0.40f) / 0.15f)))) return {RIM, 0.06f};
      v += 0.08f * sinf(q + at - s * 0.42f); const float foam = mixf(-1.2f, -0.40f, smooth((u - 0.10f) / 0.25f)); if (v < foam + (u > 1 ? 0.25f : 0)) return {FOAM, 0.05f}; if (u < 1 && v < mixf(-1.2f, -0.02f, smooth((u - 0.05f) / 0.22f))) return {AQUA, 0.05f}; return {WATER, v < 0.42f ? 0.05f : -0.19f}; }); };
  const float up = smooth((f.lift - 8) / 20); // raised for a stroke, the first band turns its face to the side, or it would be a stick from there
  //       root               heading        long  wide  turn   curl         end    folded   back          twist  depth
  current({{1.2f, 0.6f, 0}, 30, 50, 4, 34, 12, -192, 6.9f, 5.1f, 1.25f}, -76, 0, mixf(-6, -1, up), mixf(-7, 9, up), 0);
  current({{1.2f, -1.8f, 0}, 9, 21, -27, 30, 11, -172, 7.2f, 5.4f, 1.15f}, -84, 1.0f, -3, 11, -1.7f);
  current({{1.2f, -4.4f, 0}, -14, -12, -54, 27, 9.5f, -62, 12, 8, 0.25f}, -93, 2.0f, 0, mixf(3, 13, up), -3.4f); }
/** what joins the two wings on the back: one drop of the brook in a line of navy */
static void drop(Model& m, const Flap& f) { const M L = rotX(rad(f.lean)); auto at = [&](float x, float y, float z) { return L * V{x, y, z}; };
  m.cone(at(0, -4.2f, -3.2f), at(0, 4.0f, -3.2f), 4.8f, 1.3f, RIM, 0, 0, 0); m.cone(at(0, -4.2f, -6.2f), at(0, 2.9f, -4.8f), 3.2f, 0.5f, GEM, 0, 0, -0.1f); m.ell(at(0.9f, -5.2f, -8.9f), L, {1.9f, 1.7f, 0.9f}, GEM, 0, 0, 0.1f); m.ell(at(-1.1f, -2.8f, -9.2f), L, {0.95f, 1.1f, 0.5f}, FOAM, 0, 0, 0.2f); }
}
static Enrol rivers_([] {
  palette("wing_river", {{TUNIC, {0x1c3c8c, 0x2a74cc, 0x38a0ec, 0x5cc0fa, 0x9ce0ff}}, {SCARF, {0x1c448c, 0x2490b0, 0x34bcc8, 0x62e0dc, 0x9cf4ec}}, {CREAM, {0x24508c, 0x8cc8e4, 0xc0ecf4, 0xf0fefc, 0xffffff}}, {PANTS, {0x10205c, 0x142868, 0x183078, 0x1e3c8c, 0x2c54a8}}, {LEAF, {0x10206c, 0x0c6c94, 0x12a4b4, 0x40e4d8, 0xd0fff4}}}); PAIRS.push_back({"river", rivers::river, rivers::drop}); SHINE["river"] = {TUNIC, SCARF, CREAM, LEAF}; });
}
