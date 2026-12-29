// The great boss of the river land: what the stone golem was before moss grew on it. Obsidian plates rimmed with gold, crystals on its back, half as big again.
// Bones, poses, brush and light are those of the golem in bake_hero.cpp.
//
//   g++ -O3 -march=native -ffast-math -std=c++17 -pthread bake_monolith.cpp -o bake_monolith
//   ./bake_monolith <outdir> [clip[,clip]]       then: python3 pack_sprites.py ../assets monolith=<outdir>/monolith.pam:<outdir>/monolith.json
#define BAKE_NO_MAIN
#include "bake_hero.cpp"

static const float BIG = 1.3f;
static Model buildMonolith(const GP& q, bool fallen) {
  Model m = buildGolem(q); m.floor = fallen; const size_t n = m.p.size();
  for (size_t i = 0; i < n; i++) { Prim& p = m.p[i]; if (p.mat == MOSS) p.half = p.half * 1.13f; else if (p.type == BOX && fabsf(p.half.x - 5.6f) < 0.01f) { /* forearms and shins wear a ring of gold */ const V a = p.a; const M r = p.m; m.ell(a + r * V{0, 3.6f, 0}, r, {8.3f, 2.0f, 8.4f}, GOLD); }
    Prim& q = m.p[i]; q.mat = q.mat == ROCK ? PLATE : q.mat == MOSS || q.mat == HORN ? GOLD : q.mat; }
 
  const V C = m.chestP, H = m.headP; const M R = m.chestM, Rh = m.headM; const float o = 1.0f + q.open * 2.4f;
  // a crown of blades instead of two horns, a beard of gold
  for (int i = -2; i <= 2; i++) m.cone(H + Rh * V{i * 3.0f, 5.0f, -1.0f - fabsf(i) * 0.6f}, H + Rh * V{i * 4.6f, 14.5f - fabsf(i) * 2.6f, -4.0f}, 1.7f, 0.5f, GOLD);
  m.box(H + Rh * V{0, -4.6f, 3.6f}, Rh, {3.4f, 1.3f, 2.2f}, 1.3f, GOLD, 0, 0.04f);
  // crystals grown out of shoulders and back, light all through
  static const float cr[][7] = {{17, 11, -2, 24, 25, -7, 2.9f}, {12.5f, 12, -5, 14, 27, -12, 3.1f}, {21.5f, 9, 1, 32, 17, -1, 2.3f}, {6, 9, -8.5f, 6.5f, 21, -17, 2.8f}, {13, 0, -9, 20, 6, -20, 2.7f}};
  for (int s = -1; s <= 1; s += 2) for (auto& k : cr) m.cone(C + R * V{s * (k[0] + o), k[1], k[2]}, C + R * V{s * (k[3] + o), k[4], k[5]}, k[6], 0.5f, BLADE, 0, 0, -0.04f);
  // a ring of gold round the core, and a belt
  for (int i = 0; i < 14; i++) { const float a = i / 14.f * 2 * PI; m.ell(C + R * V{sinf(a) * (7.4f + o * 0.6f), 1.0f + cosf(a) * (8.4f + o * 0.6f), 8.8f}, R, {1.5f, 1.5f, 1.3f}, GOLD, 0, 0, 0.03f); }
  // half as big again
  for (auto& p : m.p) { p.a = p.a * BIG; p.b = p.b * BIG; p.half = p.half * BIG; p.ra *= BIG; p.rb *= BIG; p.k *= BIG; } m.headP = m.headP * BIG; m.chestP = m.chestP * BIG; return m; }

/** one fist, drawn far back and driven down in front of it: the plain blow */
static GP cPunch(float t) { GP a = gIdle(0), up, dn; up.lean = -4; up.yaw = 34; up.bob = 1; up.arm[0] = 14; up.arm[1] = -46; up.out[1] = 34; up.bend[1] = 74; up.open = 0.5f; dn.lean = 27; dn.yaw = -36; dn.bob = -4; dn.arm[0] = -26; dn.arm[1] = 74; dn.out[1] = 3; dn.bend[1] = 6; dn.step[1] = 7; dn.step[0] = -4; dn.open = 0.25f;
  if (t < 0.40f) return gMix(a, up, smooth(t / 0.40f)); if (t < 0.50f) return up; if (t < 0.62f) return gMix(up, dn, powf((t - 0.50f) / 0.12f, 1.4f)); return gMix(dn, a, smooth((t - 0.72f) / 0.4f)); }
/** one knee up to the chest, and down: the ground gives way */
static GP cStomp(float t) { GP a = gIdle(0), up, dn; up.lean = -9; up.bob = 2.5f; up.sway = -5; up.lift[0] = 17; up.step[0] = 9; up.arm[0] = up.arm[1] = -16; up.out[0] = up.out[1] = 46; up.bend[0] = up.bend[1] = 46; up.open = 0.8f; dn.lean = 16; dn.bob = -5; dn.sway = 3; dn.step[0] = 9; dn.step[1] = -6; dn.arm[0] = dn.arm[1] = 20; dn.out[0] = dn.out[1] = 34; dn.open = 0.4f;
  if (t < 0.42f) return gMix(a, up, smooth(t / 0.42f)); if (t < 0.55f) return up; if (t < 0.66f) return gMix(up, dn, powf((t - 0.55f) / 0.11f, 1.6f)); return gMix(dn, a, smooth((t - 0.76f) / 0.4f)); }
/** the light goes out of it: first on its knees, then on its face */
static GP cDie(float t) { GP a = gIdle(0), k, d; k.bob = -14; k.lean = 24; k.arm[0] = k.arm[1] = 20; k.out[0] = k.out[1] = 20; k.step[0] = 6; k.step[1] = -12; k.open = 1.2f; d.bob = -23; d.lean = 82; d.arm[0] = 118; d.arm[1] = 96; d.out[0] = 44; d.out[1] = 58; d.bend[0] = 20; d.bend[1] = 30; d.step[0] = -10; d.step[1] = -16; d.open = 0;
  if (t < 0.45f) return gMix(a, k, smooth(t / 0.45f)); if (t < 0.55f) return k; return gMix(k, d, powf(clampf((t - 0.55f) / 0.35f, 0, 1), 1.8f)); }

int main(int argc, char** argv) {
  const std::string out = argc > 1 ? argv[1] : "."; const int W = 184, H = 184, BASE = 146, COLS = 12; struct GA { const char* n; int f; float fps; bool loop; GP (*p)(float); };
  vector<GA> L = {{"idle", 8, 6, true, gIdle}, {"walk", 12, 0, true, gWalk}, {"slam", 13, 0, false, gSlam}, {"roar", 7, 0, false, gRoar}, {"punch", 11, 0, false, cPunch}, {"stomp", 11, 0, false, cStomp}, {"die", 10, 0, false, cDie}};
  if (argc > 2) { vector<GA> k; for (auto& a : L) if (std::string(argv[2]).find(a.n) != std::string::npos) k.push_back(a); L = k; }
  struct Job { Model m; float yaw; int slot; }; vector<Job> j; int start = 0; char b[240]; snprintf(b, 240, "{\"fw\":%d,\"fh\":%d,\"base\":%d,\"cols\":%d,\"anims\":{", W, H, BASE, COLS); std::string js = b;
  for (size_t k = 0; k < L.size(); k++) { const GA& a = L[k]; snprintf(b, 240, "%s\"%s\":{\"start\":%d,\"frames\":%d,\"fps\":%g,\"loop\":%s}", k ? "," : "", a.n, start, a.f, a.fps, a.loop ? "true" : "false"); js += b;
    for (int f = 0; f < a.f; f++) { const Model m = buildMonolith(a.p(a.loop ? (float)f / a.f : (float)f / (a.f - 1)), !strcmp(a.n, "die")); for (int d = 0; d < 8; d++) j.push_back({m, d * PI / 4, (start + f) * 8 + d}); } start += a.f; }
  js += "}}"; Img s(COLS * W, (start * 8 + COLS - 1) / COLS * H); std::atomic<size_t> n{0}; vector<std::thread> th; for (unsigned i = 0; i < std::max(1u, std::thread::hardware_concurrency()); i++) th.emplace_back([&] { for (size_t q; (q = n++) < j.size();) renderFrame(j[q].m, j[q].yaw, s, (j[q].slot % COLS) * W, (j[q].slot / COLS) * H, W, H, BASE); }); for (auto& t : th) t.join();
  writePAM(out + "/monolith.pam", s); FILE* o = fopen((out + "/monolith.json").c_str(), "w"); fputs(js.c_str(), o); fclose(o); printf("%d frames, %dx%d\n", start * 8, s.w, s.h); }
