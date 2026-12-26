// Wings of feathers.
#pragma once
namespace wings {
/** the wing of a bird: quills of the hand spread like fingers, shorter ones along the arm, small ones over their roots, and the arm itself. All colours come from the caller:
 *  far, near = long and short quills, down = the small feathers, bone = the front edge */
struct Bird { float l1 = 8, l2 = 13, l3 = 9; int hand = 8, fore = 7; float reach = 23 /* the longest quill */, inner = 12 /* the shortest */, wide = 4.6f, up = 0; int far = CREAM, near = CREAM, down = CREAM, bone = CREAM, tips = -1; float curl = -14; };
static Arm bird(const Side& w, const Bird& b) { const Flap& f = w.f; const Arm a = arm(f, b.l1, b.l2, b.l3, b.up); const float o = f.open; const V E = a.elbow, R = a.wrist, H = a.end;
  // the hand: from the first finger, that points out, to those that hang down
  for (int i = 0; i < b.hand; i++) { const float u = i / (b.hand - 1.f); const V p = mix(H, R, u); const float top = a.hand + mixf(-6, 16, o), low = mixf(-92, -80, o) + b.up * 0.4f + f.tip * 0.4f, deg = mixf(top, low, powf(u, 0.86f)), L = b.reach * mixf(0.93f + 0.07f * sinf(u * 7), 0.70f, u * u) * mixf(0.86f, 1, o); w.feather({p.x, p.y, -0.5f - u * 0.9f}, deg, L, b.wide, b.far, (i & 1 ? 0.07f : -0.09f) - 0.06f * u, b.curl * o); if (b.tips >= 0) { const V d = way(deg + b.curl * o * 0.8f); w.egg(V{p.x, p.y, -0.5f - u * 0.9f} + way(deg) * (L * 0.5f) + d * (L * 0.36f), deg + b.curl * o, L * 0.17f, b.wide * 0.46f, 0.9f, b.tips, 0); } }
  // the lower and the upper arm: hanging, shorter and shorter
  for (int i = 0; i < b.fore; i++) { const float u = (i + 0.5f) / b.fore; const V p = u < 0.68f ? mix(R, E, u / 0.68f) : mix(E, V{0, 0, 0}, (u - 0.68f) / 0.32f); const float deg = mixf(-84, -104, u) + mixf(0, 6, o) + f.tip * 0.2f * (1 - u), L = mixf(b.reach * 0.70f, b.inner, u); w.feather({p.x, p.y, -1.5f - u * 0.5f}, deg, L, b.wide * 1.02f, b.near, (i & 1 ? 0.06f : -0.10f) - 0.04f, 0); if (b.tips >= 0) w.egg(V{p.x, p.y, -1.5f - u * 0.5f} + way(deg) * (L * 0.9f), deg, L * 0.13f, b.wide * 0.44f, 0.9f, b.tips, 0); }
  // coverts: two rows, like tiles on a roof, and the same again on the back of the wing
  for (int side = 0; side < 2; side++) for (int row = 0; row < 2; row++) { const int n = 9 - row; for (int i = 0; i < n; i++) { const float u = (i + 0.4f) / n; const V p = u < 0.30f ? mix(H, R, u / 0.30f) : u < 0.76f ? mix(R, E, (u - 0.30f) / 0.46f) : mix(E, V{1, 0, 0}, (u - 0.76f) / 0.24f); const float deg = u < 0.30f ? mixf(a.hand - 18, -66, u / 0.30f) : mixf(-74, -98, (u - 0.30f) / 0.70f); w.feather({p.x, p.y, side ? -2.6f - row * 0.6f : 0.6f + row * 0.7f}, deg, (row ? 5.2f : 9.0f) * mixf(1, 0.82f, u), b.wide * 0.98f, b.down, (row ? 0.10f : i & 1 ? 0.07f : -0.02f) - side * 0.03f, 0); } }
  w.line({{-0.6f, -0.6f, 0.4f}, E + V{0, 0, 0.8f}, R + V{0, 0, 1.0f}, H + V{0, 0, 0.6f}}, 2.0f, 1.2f, b.bone, 0.12f, 1, 0.8f); return a; }

/** นางฟ้า: white, warm gold on the ends of the quills */
static void angel(Side& w) { Bird b; b.tips = GOLD; bird(w, b); }
static Enrol feathers([] {
  palette("wing_angel", {{CREAM, {0x8d8fb8, 0xb9bfdc, 0xe2e6f4, 0xf8fafd, 0xffffff}}, {GOLD, {0xa87a3c, 0xd8a850, 0xf2d078, 0xfde9a8, 0xfffbe0}}}); PAIRS.push_back({"angel", angel}); });
}
