// What every pair of wings is made of: how it moves, the frame of one side, and the helpers to hang feathers, skins and plates on it.
// Units are pixels. The root of the wings is the point between the shoulder blades of the wearer, and the middle of the picture: the
// shoulders are 6 to each side, the head is a ball of 7 around (0, 13, 5), the ground is 27 below. x = out along the wing, y = up along
// it, z = the way the wearer faces. Write a wing once, for one side; kit.h mirrors it.
#pragma once
namespace wings {
/** how a pair of wings is held. Angles in degrees */
struct Flap { float lift = 0 /* the whole wing raised */, sweep = 25 /* turned back: 0 = straight out to the side, 90 = straight behind */, tip = 0 /* the outer half, raised against the inner */, open = 1 /* 0 = folded, 1 = spread */, lean = 4 /* the back of the wearer, 90 = lying on the face */;
  float t = 0 /* 0..1 inside the move */; float ph = 0 /* a phase that runs once round in every move that repeats: for whatever ripples, flickers or turns */; float ground = -99 /* how high the ground is */; int kind = 0; /* 1 = lying on the back, 2 = on the face */ };
struct Move { const char* name; int frames; float fps; bool loop; Flap (*pose)(float t); };
static float wave(float t, float at = 0) { return sinf((t + at) * 2 * PI); }
/** between keys that lie at equal distances */
static float keys(std::initializer_list<float> k, float t) { const int n = k.size() - 1; const float x = clampf(t, 0, 1) * n; const int i = std::min(n - 1, (int)x); const float* a = k.begin(); const float u = x - i; return mixf(a[i], a[i + 1], u * u * (3 - 2 * u)); }
static Flap idle(float t) { Flap f; f.lift = 3 + 7 * wave(t); f.sweep = 25 - 8 * wave(t, 0.08f); f.tip = -7 * wave(t, 0.25f); f.open = 0.92f + 0.05f * wave(t, 0.1f); return f; }
/** one great stroke: up, down, and back to where idle begins */
static Flap beat(float t) { Flap f; f.lift = keys({10, 30, 34, -4, -24, -20, -6, 3}, t); f.sweep = keys({22, 10, 6, 18, 38, 38, 31, 25}, t); f.tip = keys({-4, -16, 6, 26, 14, -4, -8, -7}, t); f.open = keys({0.95f, 1, 1, 1, 0.92f, 0.85f, 0.9f, 0.92f}, t); return f; }
static Flap glide(float t) { Flap f; f.lift = 17 + 3 * wave(t); f.sweep = 12 + 2 * wave(t, 0.2f); f.tip = 4 - 5 * wave(t, 0.2f); f.open = 1; f.lean = 6; return f; }
static Flap run(float t) { Flap f; f.lift = 0 + 8 * wave(t); f.sweep = 46 - 6 * wave(t, 0.1f); f.tip = -9 * wave(t, 0.22f); f.open = 0.8f; f.lean = 20; return f; }
static Flap dash(float t) { Flap f; f.lift = -4 + 3 * wave(t); f.sweep = 64; f.tip = -5 * wave(t, 0.25f); f.open = 0.55f; f.lean = 40; return f; }
static Flap fold(float t) { Flap f; f.lift = 1.5f * wave(t); f.sweep = 47 + 2 * wave(t, 0.2f); f.tip = 1.5f * wave(t, 0.3f); f.open = 0.17f + 0.03f * wave(t); f.lean = 6; return f; }
/** sitting on the ground: half open, what is too long lies on the ground */
static Flap rest(float t) { Flap f; f.lift = 6 + 2.5f * wave(t); f.sweep = 44 + 2 * wave(t, 0.15f); f.tip = -3 * wave(t, 0.25f); f.open = 0.40f + 0.05f * wave(t); f.lean = 0; f.ground = -17; return f; }
/** from folded to spread */
static Flap open(float t) { const Flap a = fold(0), b = idle(0); Flap f; const float u = t < 0.5f ? 0.36f : 0.72f; f.lift = mixf(a.lift, b.lift, u) + 5; f.sweep = mixf(a.sweep, b.sweep, u); f.tip = -8; f.open = mixf(a.open, b.open, u); return f; }
static Flap back(float) { Flap f; f.lift = 8; f.sweep = -4; f.tip = -6; f.open = 0.9f; f.lean = -90; f.ground = -1.2f; f.kind = 1; return f; }
static Flap face(float) { Flap f; f.lift = -6; f.sweep = 9; f.tip = -14; f.open = 0.62f; f.lean = 88; f.ground = -8.5f; f.kind = 2; return f; }
static const Move MOVES[] = {{"idle", 10, 9, true, idle}, {"beat", 8, 15, false, beat}, {"glide", 4, 9, true, glide}, {"run", 8, 13, true, run}, {"dash", 2, 14, true, dash}, {"fold", 4, 5, true, fold}, {"rest", 4, 4, true, rest}, {"open", 2, 16, false, open}, {"back", 1, 1, true, back}, {"face", 1, 1, true, face}};

/** a direction in the plane of the wing: 0 = out, 90 = up, -90 = down */
static V way(float deg) { return {cosf(rad(deg)), sinf(rad(deg)), 0}; }
/** one side. Everything is given in its own frame, x out, y up, z towards the front: at() makes a place in the world of it */
struct Side {
  Model& m; const Flap& f; float s /* +1 = the left wing, -1 = the right */; V O; M B; std::vector<std::shared_ptr<Flat>>& flats;
  V at(float x, float y, float z = 0) const { return O + B * V{x, y, z}; }
  V at(V p) const { return O + B * p; }
  /** the same wing from a joint at x, y on: raise = turned up in its plane, back = turned back, twist = around its own length */
  Side joint(float x, float y, float raise = 0, float back = 0, float twist = 0, float z = 0) const { const float a = rad(raise), b = rad(back), c = rad(twist); auto in = [&](V v) { /* twist around x, then back around y, then raise around z */ v = {v.x, v.y * cosf(c) - v.z * sinf(c), v.y * sinf(c) + v.z * cosf(c)}; v = {v.x * cosf(b) + v.z * sinf(b), v.y, -v.x * sinf(b) + v.z * cosf(b)}; return V{v.x * cosf(a) - v.y * sinf(a), v.x * sinf(a) + v.y * cosf(a), v.z}; }; return {m, f, s, at(x, y, z), M{B * in({1, 0, 0}), B * in({0, 1, 0}), B * in({0, 0, 1})}, flats}; }

  // ---- round things
  void rod(V a, V b, float ra, float rb, int mat, float bias = 0, int group = 0, float k = 0) const { m.cone(at(a), at(b), ra, rb, mat, group, k, bias); }
  /** a line through several places, thinner and thinner */
  void line(std::initializer_list<V> l, float r0, float r1, int mat, float bias = 0, int group = 0, float k = 0) const { const int n = l.size() - 1; int i = 0; const V* a = l.begin(); for (const V* b = a + 1; b != l.end(); a = b++, i++) rod(*a, *b, mixf(r0, r1, (float)i / n), mixf(r0, r1, (i + 1.f) / n), mat, bias, group, k); }
  void ball(V c, float r, int mat, float bias = 0) const { m.ell(at(c), B, {r, r, r}, mat, 0, 0, bias); }
  /** an egg that lies in the direction deg: half its length l, half its width w, half its thickness t */
  void egg(V c, float deg, float l, float w, float t, int mat, float bias = 0) const { const V d = way(deg), n{-d.y, d.x, 0}; m.ell(at(c), M{B * d, B * n, B * V{0, 0, 1}}, {l, w, t}, mat, 0, 0, bias); }
  /** one feather: from its root p in the direction deg, len long, wide wide at its broadest, lying at depth z. curl bends its outer half */
  void feather(V p, float deg, float len, float wide, int mat, float bias = 0, float curl = 0) const { const V d = way(deg); if (curl == 0) { egg(p + d * (len * 0.5f), deg, len * 0.5f, wide * 0.5f, 0.55f, mat, bias); return; } const V e = way(deg + curl); egg(p + d * (len * 0.34f), deg, len * 0.36f, wide * 0.5f, 0.55f, mat, bias); egg(p + d * (len * 0.60f) + e * (len * 0.16f), deg + curl, len * 0.27f, wide * 0.44f, 0.5f, mat, bias); }
  /** a ring, or an ellipse of a ring, in the plane of the wing */
  void ring(V c, float R, float r, int mat, float bias = 0) const { m.torus(at(c), M{B * V{1, 0, 0}, B * V{0, 0, 1}, B * V{0, 1, 0}}, R, r, 1, mat, 0, bias); }
  void box(V c, float deg, float l, float w, float t, float r, int mat, float bias = 0) const { const V d = way(deg), n{-d.y, d.x, 0}; m.box(at(c), M{B * d, B * n, B * V{0, 0, 1}}, {l, w, t}, r, mat, 0, bias); }

  // ---- flat things
  /** a skin between three points */
  void web(V a, V b, V c, float r, int mat, float bias = 0) const { m.tri(at(a), at(b), at(c), r, mat, bias); }
  /** a plate cut along the points pts (x, y in this frame, in turn). round = the corners become curves. bend = it curls away; paint: see Flat in bake_hero.cpp, x and y as in pts */
  void plate(vector<V> pts, float thick, int mat, bool round = true, float bend = 0, std::function<Ink(float, float, float)> paint = nullptr, float bias = 0, float z = 0) const {
    auto F = std::make_shared<Flat>(); if (round) { vector<V> o; const int n = pts.size(); for (int i = 0; i < n; i++) for (int k = 0; k < 4; k++) { const V &a = pts[(i + n - 1) % n], &b = pts[i], &c = pts[(i + 1) % n], &d = pts[(i + 2) % n]; const float u = k / 4.f, u2 = u * u, u3 = u2 * u; o.push_back((b * 2.f + (c - a) * u + (a * 2.f - b * 5.f + c * 4.f - d) * u2 + (b * 3.f - a - c * 3.f + d) * u3) * 0.5f); } pts = o; }
    V lo{1e9f, 1e9f, 0}, hi{-1e9f, -1e9f, 0}; for (V& p : pts) { lo = {std::min(lo.x, p.x), std::min(lo.y, p.y), 0}; hi = {std::max(hi.x, p.x), std::max(hi.y, p.y), 0}; } const V c = (lo + hi) * 0.5f; F->pts = pts; F->mid = c; F->bend = bend; F->paint = paint; const float R = len(hi - c); flats.push_back(F);
    m.p.push_back({PANEL, at(c.x, c.y, z), {}, thick, 0, mat, 0, 0, bias, B, {R, bend ? fabsf(bend) * R * R : 0, 0}, 0, F.get()}); }
};

/** the arm of a bird or a bat in the plane of its wing: shoulder, elbow, wrist and the end of the hand, folded or spread as the move wants it. deg = where hand and lower arm point */
struct Arm { V elbow, wrist, end; float low, hand; };
static Arm arm(const Flap& f, float l1, float l2, float l3, float up = 0) { Arm a; const float o = clampf(f.open, 0, 1), a1 = mixf(-38, 26, o) + up, a2 = mixf(112, 48, o) + up; a.hand = mixf(-70, 18, o) + up + f.tip; a.low = a2 + f.tip * 0.3f; a.elbow = way(a1) * l1; a.wrist = a.elbow + way(a.low) * l2; a.end = a.wrist + way(a.hand) * l3; return a; }

typedef void (*Draw)(Side&);
struct Pair { std::string name; Draw side; void (*both)(Model&, const Flap&) = nullptr; };   // name of the sheet without wing_; both = what belongs to the middle (rarely needed)
static std::vector<Pair> PAIRS;
/** which materials of a pair are light: SHINE["angel"] = {SLIME, ...} */
static std::map<std::string, std::vector<int>> SHINE;
struct Enrol { Enrol(void (*f)()) { f(); } };
}
