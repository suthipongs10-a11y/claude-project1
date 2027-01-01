// The wings people wear. A pair is baked by itself, once for all classes: src/wings.js hangs it on the back of whoever wears it, at the
// place that  bake_wear pins  has written down for every picture of a body. Same light and pixel rules as bake_hero.cpp.
//
//   g++ -O3 -march=native -ffast-math -std=c++17 -pthread bake_wings.cpp -o bake_wings
//   ./bake_wings <outdir> list
//   ./bake_wings <outdir> <name[,name]|all> [move:frame,..]    -> wing_<name>.pam and .json; with a frame list only those, to look at
//   ./bake_wings <outdir> icons [name,..]                      -> wings.pam: a picture of 30 x 30 of every pair for the bag, in the order of the list; without names the pairs of wings/editions.h, drake.h, solar.h, river.h, wild.h and crystal.h are left out
// Every picture comes twice: first what lies behind the wearer, and half a sheet further on what lies in front (half in the json).
// Pixels that shine by themselves have an alpha of 235, all others 255.
#include <map>
#include <memory>
#define BAKE_NO_MAIN
#define BAKE_WEAR
#include "bake_hero.cpp"
#include "wear/rig.h"
#include "wings/kit.h"
#ifndef WING_SET   // -DWING_SET='"wings/sky.h"': only one file of them, to look at while they are being made
#include "wings/feather.h"
#include "wings/skin.h"
#include "wings/plumes.h"
#include "wings/scales.h"
#include "wings/garden.h"
#include "wings/forge.h"
#include "wings/sky.h"
#include "wings/premium.h"
#include "wings/legend.h"
#include "wings/god.h"
#include "wings/editions.h"
#include "wings/drake.h"
#include "wings/solar.h"
#include "wings/river.h"
#include "wings/wild.h"
#include "wings/crystal.h"
#else
#include WING_SET
#endif
using namespace wings;

static const int W = 128, H = 112, BASE = 60, COLS = 16;   // the root of the wings is at (64, 60)
struct Frame { Model m; Flap f; std::vector<std::shared_ptr<Flat>> flats; };
static Frame build(const Pair& w, const Flap& f) { Frame F; F.f = f; Model& m = F.m; m.eyes = false; m.from = 0; m.pal = pal("wing_" + w.name); for (int k : SHINE[w.name]) m.shine |= 1u << k; const M lean = rotX(rad(f.lean));
  for (int i = 0; i < 2; i++) { const float s = i ? -1 : 1, a = rad(f.lift), b = rad(f.sweep); auto in = [&](V v) { v = {v.x * cosf(a) - v.y * sinf(a), v.x * sinf(a) + v.y * cosf(a), v.z}; v = {v.x * cosf(b) + v.z * sinf(b), v.y, -v.x * sinf(b) + v.z * cosf(b)}; v.x *= s; return lean * v; }; Side S{m, F.f, s, lean * V{s * 1.6f, 0, 0}, M{in({1, 0, 0}), in({0, 1, 0}), in({0, 0, 1})}, F.flats}; w.side(S); }
  if (w.both) w.both(m, F.f);
  if (f.ground > -90) for (Prim& p : m.p) { /* what reaches the ground lies down on it */ const float g = f.ground; if (p.type == ROUNDCONE) { p.a.y = std::max(p.a.y, g + p.ra); p.b.y = std::max(p.b.y, g + p.rb); } else if (p.type == TRIANGLE) { V v[3] = {p.a + p.m.x, p.a + p.m.y, p.a + p.m.z}; for (V& q : v) q.y = std::max(q.y, g + p.ra); const V o = (v[0] + v[1] + v[2]) * (1 / 3.f); p.a = o; p.m = {v[0] - o, v[1] - o, v[2] - o}; } else { const M& B = p.m; const float d = p.type == ELLIPSOID ? sqrtf(B.x.y * B.x.y * p.half.x * p.half.x + B.y.y * B.y.y * p.half.y * p.half.y + B.z.y * B.z.y * p.half.z * p.half.z) : p.ra; const float up = g + std::min(d, 1.2f) - p.a.y; if (up > 0) p.a.y += up; } }
  return F; }
/** takes the finished picture apart: behind the wearer, and in front */
static void split(const vector<Model::Seen>& seen, const Flap& f, float yaw, Img& out, int ax, int ay, int bx, int by, uint32_t shine) { const float cp = cosf(CAM_PITCH), sp = sinf(CAM_PITCH), cy = cosf(yaw), sy = sinf(yaw), ln = rad(f.lean); const V axis = f.kind ? V{0, 0, 0} : V{0, 4.2f * sinf(-ln), 4.2f * cosf(ln)};
  for (int py = 0; py < H; py++) for (int px = 0; px < W; px++) { const auto& q = seen[py * W + px]; if (q.mat < 0) continue; uint8_t* a = out.at(ax + px, ay + py); if (!a[3]) continue; const float vx = px - W / 2 + 0.5f, vy = BASE - py - 0.5f, z = -vy * sp + q.z * cp; const V p = V{vx * cy - z * sy, vy * cp + q.z * sp, vx * sy + z * cy} - axis; const V lp = f.kind ? p : rotX(-ln) * p;
    const bool front = f.kind ? f.kind == 2 : cy > 0.3f ? lp.z > 4 : cy < -0.3f ? lp.z < 3 : -p.x * sy + p.z * cy > 0; if (!q.rim && (shine >> q.mat & 1)) a[3] = 235; if (front) { memcpy(out.at(bx + px, by + py), a, 4); memset(a, 0, 4); } } }

/** the bag: the left wing alone, spread, as large as it fits */
static void icons(const std::string& out, const std::string& only) { const std::vector<Pair> ALL = PAIRS; PAIRS.clear(); for (const Pair& q : ALL) if (only.empty() ? q.name != "moon" && q.name != "dawn" && q.name != "dusk" && q.name != "drake" && q.name != "solar" && q.name != "river" && q.name != "wild" && q.name != "crystal" : only.find("," + q.name + ",") != std::string::npos) PAIRS.push_back(q); const int T = 30, n = PAIRS.size(); Img o(n * T, T); for (int k = 0; k < n; k++) { Flap f; f.lift = 27; f.sweep = 0; f.lean = 0; f.open = 1; Frame F = build(PAIRS[k], f); Model& m = F.m; const V X{1, 0, 0}, Y{0, cosf(CAM_PITCH), -sinf(CAM_PITCH)}; float x0 = 1e9f, x1 = -1e9f, y0 = 1e9f, y1 = -1e9f; auto eat = [&](V v, float r) { x0 = std::min(x0, dot(v, X) - r); x1 = std::max(x1, dot(v, X) + r); y0 = std::min(y0, dot(v, Y) - r); y1 = std::max(y1, dot(v, Y) + r); };
    for (auto& q : m.p) { if (q.type == ROUNDCONE) { eat(q.a, q.ra); eat(q.b, q.rb); } else if (q.type == TRIANGLE) { eat(q.a + q.m.x, q.ra); eat(q.a + q.m.y, q.ra); eat(q.a + q.m.z, q.ra); } else if (q.type == PANEL) for (const V& p : q.flat->pts) eat(q.a + q.m * (p - q.flat->mid), q.ra); else if (q.type == ELLIPSOID) for (int i = 0; i < 12; i++) { const float a = i * PI / 6; eat(q.a + q.m * V{cosf(a) * q.half.x, sinf(a) * q.half.y, 0}, 0.4f); } else eat(q.a, q.type == TORUS ? q.ra + q.rb : len(q.half)); }
    const float g = 28.4f / std::max(x1 - x0, y1 - y0); const V c = X * ((x0 + x1) * 0.5f) + Y * ((y0 + y1) * 0.5f); for (auto& q : m.p) { q.a = (q.a - c) * g; q.ra *= g; q.rb *= g; q.k *= g; if (q.type == ROUNDCONE) { q.b = (q.b - c) * g; q.ra = std::max(q.ra, 0.42f); q.rb = std::max(q.rb, 0.34f); } else if (q.type == TRIANGLE) q.m = {q.m.x * g, q.m.y * g, q.m.z * g}, q.half.x *= g; else if (q.type != TORUS) q.half = q.half * g; }
    for (auto& F2 : F.flats) { for (V& p : F2->pts) p = p * g; F2->mid = F2->mid * g; F2->bend /= g; if (F2->paint) { auto old = F2->paint; F2->paint = [=](float x, float y, float e) { return old(x / g, y / g, e / g); }; } } for (auto& q : m.p) if (q.type == ELLIPSOID) q.half.z = std::max(q.half.z, 0.4f); else if (q.type == PANEL) q.ra = std::max(q.ra, 0.4f);
    renderFrame(m, 0, o, k * T, 0, T, T, T / 2); } writePAM(out + "/wings.pam", o); printf("wings: %d pictures\n", n); }

int main(int argc, char** argv) {
  const std::string out = argc > 1 ? argv[1] : ".", what = argc > 2 ? argv[2] : "list", which = "," + what + ",", only = argc > 3 ? "," + std::string(argv[3]) + "," : ""; const unsigned nt = getenv("BAKE_THREADS") ? atoi(getenv("BAKE_THREADS")) : std::max(1u, std::thread::hardware_concurrency()); if (what == "icons") { icons(out, only); return 0; }
  for (const Pair& w : PAIRS) { if (what == "list") { printf("%s\n", w.name.c_str()); continue; } if (what != "all" && which.find("," + w.name + ",") == std::string::npos) continue;
    std::string js = "{\"fw\":128,\"fh\":112,\"base\":60,\"cols\":16,\"anims\":{"; int total = 0; for (auto& v : MOVES) total += v.frames; struct Job { int F, d, slot; }; vector<Frame> F; vector<Job> jobs; int start = 0; F.reserve(total);
    for (auto& v : MOVES) { char b[160]; snprintf(b, 160, "%s\"%s\":{\"start\":%d,\"frames\":%d,\"fps\":%g,\"loop\":%s}", start ? "," : "", v.name, start, v.frames, v.fps, v.loop ? "true" : "false"); js += b; for (int k = 0; k < v.frames; k++) { if (!only.empty() && only.find("," + std::string(v.name) + ":" + std::to_string(k) + ",") == std::string::npos) continue; const float t = v.loop ? (float)k / v.frames : (float)k / std::max(1, v.frames - 1); Flap f = v.pose(t); f.t = t; f.ph = t; F.push_back(build(w, f)); for (int d = 0; d < 8; d++) jobs.push_back({(int)F.size() - 1, d, (start + k) * 8 + d}); } start += v.frames; }
    js += "},\"half\":" + std::to_string(start) + "}"; const int N = start * 8, rows = (N * 2 + COLS - 1) / COLS; Img sheet(COLS * W, rows * H); std::atomic<size_t> n{0}; vector<std::thread> th;
    for (unsigned i = 0; i < nt; i++) th.emplace_back([&] { vector<Model::Seen> seen; for (size_t j; (j = n++) < jobs.size();) { const Job& q = jobs[j]; Model m = F[q.F].m; m.seen = &seen; const int a = q.slot, b = a + N; renderFrame(m, q.d * PI / 4, sheet, a % COLS * W, a / COLS * H, W, H, BASE); split(seen, F[q.F].f, q.d * PI / 4, sheet, a % COLS * W, a / COLS * H, b % COLS * W, b / COLS * H, m.shine); } }); for (auto& t : th) t.join();
    for (auto& v : MOVES) for (int k = 0, i = 0; k < 1; k++) { for (auto& u : MOVES) { if (&u == &v) break; i += u.frames; } for (int g = 0; g < v.frames * 8; g++) { bool cut = false; for (int h = 0; h < 2; h++) { const int s = i * 8 + g + h * N, x = s % COLS * W, y = s / COLS * H; for (int q = 0; q < W; q++) cut |= sheet.at(x + q, y)[3] || sheet.at(x + q, y + H - 1)[3]; for (int q = 0; q < H; q++) cut |= sheet.at(x, y + q)[3] || sheet.at(x + W - 1, y + q)[3]; } if (cut) printf("  too big: %s:%d reaches the edge of the picture in direction %d\n", v.name, g / 8, g % 8); } }
    writePAM(out + "/wing_" + w.name + ".pam", sheet); FILE* o = fopen((out + "/wing_" + w.name + ".json").c_str(), "w"); fputs(js.c_str(), o); fclose(o); size_t most = 0; for (auto& q : F) most = std::max(most, q.m.p.size()); printf("%s: %d pictures, up to %d shapes\n", w.name.c_str(), (int)jobs.size(), (int)most); fflush(stdout); } }
