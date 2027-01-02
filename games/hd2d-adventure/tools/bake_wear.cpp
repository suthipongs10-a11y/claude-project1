// Everything a player can look like, in layers that the game lays over each other: bodies (seven outfits and six advanced ones, for
// a man and a woman), hair, hats, masks, things in the mouth, weapons. Same skeleton, light and pixel rules as bake_hero.cpp.
//
//   g++ -O3 -march=native -ffast-math -std=c++17 -pthread bake_wear.cpp -o bake_wear        (-DONLY=MAGE: one class and the novice)
//   ./bake_wear <outdir> list                                  all sheet names
//   ./bake_wear <outdir> <sheet[,sheet]|all> [anim:frame,..]   -> <sheet>.pam and <sheet>.json; with a frame list only those, to look at
//   ./bake_wear <outdir> late                                  -> late.pam: 16 pictures for the bag, for pack_icons.py --late
//   ./bake_wear <outdir> fashion                               -> fashion.pam: the pictures of the fashion hats, for pack_icons.py --last
//   ./bake_wear <outdir> ways                                  -> ways.pam: the pictures of the 75 weapons of the ways, for pack_icons.py --ways
//   ./bake_wear <outdir> gods                                  -> gods.pam: the pictures of the 6 hats and 6 weapons of the Gods, for pack_icons.py --gods
//   ./bake_wear <outdir> trophies                              -> trophies.pam: the pictures of the 16 hats of the bosses, for pack_icons.py --trophies
//   ./bake_wear <outdir> ride:<sheet[,sheet]|all> [..]         the same people in the saddle (assets/wear/ride: same names, so another folder)
//   ./bake_wear <outdir> pins                                  -> pins.js: where the back of every body is in every picture, for the wings (src/pins.js)
// The shapes live in wear/*.h, one file for each class; the moves come from bake_hero, bake_novice, bake_classes and wear/novice.h.
#include <map>
#define BAKE_NO_MAIN
#define BAKE_WEAR
#include "bake_hero.cpp"
namespace nv {
#include "bake_novice.cpp"
}
namespace cl {
#include "bake_classes.cpp"
}
#include "wear/rig.h"
#include "wear/ride.h"
#include "wear/rest.h"
#include "wear/trial.h"
#include "wear/novice.h"
#include "wear/hair.h"
#include "wear/face.h"
#ifndef HAT_SET   // -DHAT_SET='"wear/costume.h"': only one file of them, to look at while they are being made
#include "wear/fashion.h"
#include "wear/costume.h"
#include "wear/premium.h"
#include "wear/editions.h"
#include "wear/pioneer.h"
#include "wear/wander.h"
#include "wear/plumed.h"
#include "wear/trophy_a.h"   // what the great bosses leave behind, sixteen hats; the colours of their second form are in src/awake.js
#include "wear/trophy_b.h"
#include "wear/trophy_c.h"
#include "wear/trophy_d.h"
#else
#include HAT_SET
#endif
#ifndef ONLY
#define ONLY -1
#endif
#if ONLY < 0 || ONLY == 1 || ONLY == 6   // the merchant borrows how cloth falls
#include "wear/knight.h"
#include "wear/ways_knight.h"
#endif
#if ONLY < 0 || ONLY == 2
#include "wear/mage.h"
#include "wear/ways_mage_a.h"
#include "wear/ways_mage_b.h"
#endif
#if ONLY < 0 || ONLY == 3
#include "wear/archer.h"
#include "wear/ways_archer.h"
#endif
#if ONLY < 0 || ONLY == 4
#include "wear/priest.h"
#include "wear/ways_priest.h"
#endif
#if ONLY < 0 || ONLY == 5
#include "wear/assassin.h"
#include "wear/ways_assassin.h"
#endif
#if ONLY < 0 || ONLY == 6
#include "wear/merchant.h"
#include "wear/ways_merchant.h"
#endif
#if ONLY < 0 && !defined(HAT_SET)
#define WITH_GODS // they stand on every class and on the hats
#include "wear/god.h"
#endif

/** one move. name = what the game calls it on a body; as = its name in the sheets everybody shares, when that is another one */
struct Act { std::string name, as; int frames; float fps; bool loop; std::function<Pose(float)> pose; int job; int skip = 0; std::function<Pose(float, bool, bool)> by; }; // by = the pose when it is not the same for him and her, first and greater form
using Acts = std::vector<Act>;
static bool simple(int job) { return job == NOVICE || job == KNIGHT || job == MERCHANT; } // one weapon in the right hand, no stance of their own
static Pose hold(Pose p, int job, char how) { // how a class carries its weapon while nobody is being hit: i idle, w walk, r run, a air, d dash, s = put away
  if (how == 's') { p.stow = 1; return p; }
  if (job == MERCHANT && how == 'r') { Limb& a = p.arm[1]; a.swing = -26 + 0.36f * a.swing; a.bend = 34 + 0.5f * (a.bend - 86); a.abduct = 22; } // a hammer is dragged along, not pumped up and down
  if (simple(job)) { p.grip = how == 'r' ? nv::RUN : how == 'a' ? nv::AIR : how == 'd' ? nv::RUSH : nv::CALM; return p; }
  return cl::carry(p, job == MAGE || job == PRIEST ? cl::MAGE : job == ARCHER ? cl::ARCHER : cl::ASSASSIN, how == 'd' ? 'r' : how); }
/** walking, falling, climbing: the same for all but the assassin, who stands and runs lower */
static Acts common(int job, bool body) { const bool low = job == ASSASSIN, plain = simple(job); auto idle = [=](float t, bool c) { return plain ? nv::stand(t, c) : hold(idlePose(t, c), job, 'i'); }; auto as = [=](Pose (*f)(float), char how) { return [=](float t) { return hold(f(t), job, how == 'l' ? (t < 0.6f && job != MERCHANT ? 'a' : 'w') : how); }; };
  Acts a = {{"idle", low ? "sneak" : "", 12, 9, true, [=](float t) { return idle(t, false); }, job}, {"walk", "", 16, 0, true, as(walkPose, 'w'), job}, {"run", low ? "dart" : "", 16, 0, true, as(runPose, 'r'), job}, {"jump", "", 6, 0, false, as(jumpPose, 'a'), job}, {"fall", "", 8, 14, true, as(fallPose, 'a'), job}, {"land", "", 6, 24, false, as(landPose, plain ? 'l' : 'a'), job},
    {"climb", "", 14, 0, true, as(climbPose, 's'), job}, {"mantle", "", 9, 0, false, as(mantlePose, 's'), job}, {"swim", "", 12, 0, true, as(swimPose, 's'), job}, {"dash", low ? "lunge" : "", 4, 18, true, as(dashPose, 'd'), job}, {"hurt", "", 4, 0, false, as(hurtPose, 'a'), job}};
  if (body) a.push_back({"blink", low ? "sneak" : "idle", 2, 9, true, [=](float t) { return idle((4 + t * 2) / 12.f, true); }, job, 4}); return a; }
/** the fighting moves of a class */
static Acts acts(int job) { using cl::castA; using cl::castB; using cl::castC; using cl::praise; using cl::staffdive; using cl::shoot; using cl::aimed; using cl::skyward; using cl::backflip; using cl::bowdive; using cl::stabA; using cl::stabB; using cl::stabC; using cl::fling; using cl::seal; using cl::fangdive; switch (job) {
  case NOVICE: return {{"punchA", "", 7, 0, false, punchA, job}, {"punchB", "", 7, 0, false, punchB, job}, {"kick", "", 9, 0, false, kickPose, job}, {"spinkick", "", 11, 0, false, spinkick, job}, {"throw", "", 8, 0, false, nv::throwPose, job}, {"mend", "", 8, 0, false, nv::mendPose, job}, {"plunge", "divekick", 4, 16, true, divekick, job}};
  case KNIGHT: return {{"slashA", "", 9, 0, false, slashA, job}, {"slashB", "", 9, 0, false, slashB, job}, {"slashC", "", 10, 0, false, slashC, job}, {"raise", "", 7, 0, false, raisePose, job}, {"plunge", "", 4, 16, true, plungePose, job}};
  case MAGE: case PRIEST: return {{"castA", "", 8, 0, false, castA, job}, {"castB", "", 8, 0, false, castB, job}, {"castC", "", 10, 0, false, castC, job}, {"raise", "praise", 7, 0, false, praise, job}, {"plunge", "staffdive", 4, 16, true, staffdive, job}};
  case ARCHER: return {{"shoot", "", 9, 0, false, shoot, job}, {"aimed", "", 11, 0, false, aimed, job}, {"skyward", "", 9, 0, false, skyward, job}, {"backflip", "", 12, 0, false, backflip, job}, {"plunge", "bowdive", 4, 16, true, bowdive, job}};
#if ONLY < 0 || ONLY == 6
  case MERCHANT: return {{"slashA", "", 9, 0, false, traders::swing, job}, {"slashB", "", 9, 0, false, traders::lift, job}, {"slashC", "", 10, 0, false, traders::smash, job}, {"raise", "", 7, 0, false, traders::call, job}, {"plunge", "", 4, 16, true, traders::fell, job},
    {"throw", "", 8, 0, false, traders::coins, job}, {"mend", "", 8, 0, false, traders::rest, job}, {"kick", "", 9, 0, false, traders::boot, job}, {"spinkick", "", 11, 0, false, traders::spin, job}};
#endif
  default: return {{"stabA", "", 8, 0, false, stabA, job}, {"stabB", "", 8, 0, false, stabB, job}, {"stabC", "", 9, 0, false, stabC, job}, {"fling", "", 7, 0, false, fling, job}, {"raise", "seal", 6, 0, false, seal, job}, {"plunge", "fangdive", 4, 16, true, fangdive, job}}; } }
/** sitting down, resting, falling: wear/rest.h. Heads find them under the name of the class */
static Acts downs(int job) { const std::string n = std::string("_") + JOB[job]; auto up = [=](float) { Pose p = hold(simple(job) ? nv::stand(0, false) : idlePose(0, false), job, 'i'); if (job == KNIGHT) { p.sword = 1; p.swordDir = norm({-0.24f, -0.34f, 0.9f}); } if (job == MERCHANT) { p.sword = 1; p.swordDir = norm({-0.5f, -0.75f, 0.3f}); p.offDir = {0, 0, 1}; } return p; }; const auto to = sits::REST[job];
  return {{"sit", "sit" + n, 4, 13, false, nullptr, job, 0, [=](float t, bool g, bool a) { static const float U[4] = {0.30f, 0.62f, 0.88f, 1}; return sits::down(up(0), to(0, g, a), U[(int)(t * 3 + 0.5f)]); }}, {"rest", "rest" + n, 8, 5, true, nullptr, job, 0, to}, {"die", "die" + n, 7, 11, false, nullptr, job, 0, [=](float t, bool g, bool) { return sits::die(job, t, g); }}}; }
static void append(Acts& a, Acts b) { a.insert(a.end(), b.begin(), b.end()); }
/** the sheets everybody shares use the shared names */
static Acts shared(Acts a) { for (auto& q : a) if (!q.as.empty()) { q.name = q.as; q.as.clear(); } return a; }
static Acts heads() { Acts a = common(NOVICE, false); for (int j : {NOVICE, KNIGHT}) append(a, acts(j)); for (int j : {NOVICE, KNIGHT, MERCHANT}) append(a, downs(j)); for (int j : {MAGE, ARCHER, ASSASSIN}) append(a, acts(j)); for (auto& q : common(ASSASSIN, false)) if (!q.as.empty()) a.push_back(q); for (int j : {MAGE, ARCHER, PRIEST, ASSASSIN}) append(a, downs(j)); return shared(a); }
/** in the saddle: the same for all, the weapon on the back */
static Acts rides(int job) { return {{"sit", "", 4, 5, true, saddle::sit, job}, {"gallop", "", 6, 12, true, saddle::gallop, job}, {"cheer", "", 4, 8, false, saddle::cheer, job}}; }
static Acts all(int job, bool body) { Acts a = common(job, body); append(a, acts(job)); append(a, downs(job)); return a; }

struct Sheet { std::string name, colours; bool girl, adv; Acts acts; std::function<void(Rig&)> layer; bool hairy, weapon, turns = false, god = false; }; // hairy = there is hair in front of it; turns = its stamped marks go round with it in a somersault (the sheets from before the fashion hats have none there)
static void dress(Rig& r, int job) { auto f = ART[job].body ? ART[job].body : ART[NOVICE].body; f(r); }
/** heads are baked once for everybody, so what one class wears on its back (a scarf that flies, a hood, a quiver) must not cut holes
 *  into them: it is taken off, only the arms stay where they are */
static void unload(Rig& r) { auto seg = [](V p, V a, V b) { V d = b - a; const float l = dot(d, d); return len(p - a - d * (l > 0 ? clampf(dot(p - a, d) / l, 0, 1) : 0)); }; auto& l = r.m.p;
  l.erase(std::remove_if(l.begin(), l.end(), [&](const Prim& q) { const V c = q.type == ROUNDCONE ? (q.a + q.b) * 0.5f : q.a, d = c - r.C; if (dot(d, r.Rc.z) > -3.6f || (q.mat == SKIN && len(c - r.H) < 9)) return false; for (int i = 0; i < 2; i++) if (std::min(seg(c, r.S[i], r.E[i]), std::min(seg(c, r.E[i], r.W[i]), seg(c, r.W[i], r.palm[i] + r.hd[i] * 2.f))) < 4) return false; return true; }), l.end()); }
/** what lies over the greater outfit in the God form: wear/god.h */
static void divine(Rig& r, int job) {
#ifdef WITH_GODS
  gods::divine(r, job);
#endif
}
/** puts the crown or the weapon of a God by itself into r, for the bag, and says whose colours it has */
static std::string divineThing(Rig& r, int job, bool arm) {
#ifdef WITH_GODS
  const auto& q = gods::GODS[job]; (arm ? q.wield : q.crown)(r); return arm ? std::string("arm_") + q.arm : std::string("hat_") + q.hat;
#else
  return "novice";
#endif
}
static vector<Sheet> sheets() { vector<Sheet> s; const char* sx[2] = {"_m", "_f"};
  for (int j = 0; j < NJOB; j++) if (ART[j].body) for (int adv = 0; adv <= (j ? 2 : 0); adv++) for (int g = 0; g < 2; g++) { const std::string n = std::string(JOB[j]) + (adv ? adv > 1 ? "3" : "2" : ""); s.push_back({"body_" + n + sx[g], n, !!g, !!adv, all(j, true), nullptr, false, false}); s.back().god = adv > 1; if (adv == 1 && ART[j].hair) s.push_back({"hair_" + n + sx[g], "hair_" + n, !!g, true, all(j, false), ART[j].hair, false, false}); }
  auto both = [&](const std::string& n, const std::string& c, bool g, std::function<void(Rig&)> f, bool hairy) { s.push_back({n, c, g, false, heads(), f, hairy, false}); };   // one sheet for all classes
  for (int g = 0; g < 2; g++) { both(std::string("hair") + sx[g], "novice", !!g, g ? herHair : hisHair, false); both(std::string("flat") + sx[g], "novice", !!g, g ? herFlat : hisFlat, false); }
  for (int i = 0; i < 7; i++) for (int g = 0; g < 2; g++) for (int f = 0; f < 2; f++) both((f ? "flat_" : "hair_") + std::to_string(i + 2) + sx[g], "novice", !!g, [=](Rig& r) { styles::draw(r, g, i, f); }, false); // the other styles: wear/hair.h
  for (auto& t : THINGS) { both(t.name, t.name, false, t.draw, t.name[0] == 'h'); s.back().turns = t.fashion; }
  for (int j = 0; j < NJOB; j++) { if (ART[j].hat) s.push_back({"hat_" + ART[j].hatName, "hat_" + ART[j].hatName, false, false, all(j, false), ART[j].hat, true, false}); if (ART[j].arm) for (int i = 0; i < (int)ART[j].arms.size(); i++) for (int adv = 0; adv <= (j ? 1 : 0); adv++) { if (j && !adv && i >= 4) continue; /* from the fifth on they are for the advanced class only */ const std::string n = "arm_" + ART[j].arms[i]; auto f = ART[j].arm; s.push_back({n + (adv ? "_2" : ""), n, false, !!adv, all(j, false), [=](Rig& r) { f(r, i); }, true, true}); } }
#ifdef WITH_GODS
  for (int j = 1; j < NJOB; j++) { const auto& q = gods::GODS[j]; const std::string h = std::string("hat_") + q.hat, a = std::string("arm_") + q.arm; s.push_back({h, h, false, false, all(j, false), q.crown, true, false, true}); s.push_back({a + "_2", a, false, true, all(j, false), q.wield, true, true, false, true}); } // the crowns and weapons of the Gods: wear/god_arms.h
#endif
  return s; }
/** everybody in the saddle: three moves are so few that one sheet of each is enough */
static vector<Sheet> riders() { vector<Sheet> s; for (Sheet& q : sheets()) { q.acts = rides(q.acts[0].job); s.push_back(q); } return s; }
/** a body behind which the mount hides a leg. Eyes are only drawn on whole figures, so the head comes from a second one, without the mount */
static void renderRider(const Model& q, float yaw, Img& out, int ox, int oy, int W, int H, int base) { renderFrame(q, yaw, out, ox, oy, W, H, base); if (q.from != 1) return; Model m = q; m.p.erase(m.p.begin()); m.from = -1; Img t(W, H); renderFrame(m, yaw, t, 0, 0, W, H, base); for (int y = 0; y < base - 22; y++) memcpy(out.at(ox, oy + y), t.at(0, y), W * 4); }

/** small things are drawn big in the bag: the shapes grow until they fill a tile, so they stay crisp */
static bool small(const std::string& n) { for (auto& t : THINGS) if (t.name == "mouth_" + n) return true; return false; }
static void enlarge(Model& m, float yaw) { float x0 = 1e9f, x1 = -1e9f, y0 = 1e9f, y1 = -1e9f; const float cy = cosf(yaw), sy = sinf(yaw), cp = cosf(CAM_PITCH), sp = sinf(CAM_PITCH); auto at = [&](V v) { return V{v.x * cy + v.z * sy, v.y * cp - (v.z * cy - v.x * sy) * sp, 0}; };
  for (auto& q : m.p) for (int e = 0; e < (q.type == ROUNDCONE ? 2 : 1); e++) { V v = at(e ? q.b : q.a); float rx, ry; if (q.type == ROUNDCONE) rx = ry = e ? q.rb : q.ra; else if (q.type == TORUS) { rx = q.ra + q.rb; ry = rx * 0.7f; } else { V h = q.half; rx = fabsf(q.m.x.x) * h.x + fabsf(q.m.y.x) * h.y + fabsf(q.m.z.x) * h.z + q.ra; ry = fabsf(q.m.x.y) * h.x + fabsf(q.m.y.y) * h.y + fabsf(q.m.z.y) * h.z + q.ra; } x0 = std::min(x0, v.x - rx); x1 = std::max(x1, v.x + rx); y0 = std::min(y0, v.y - ry); y1 = std::max(y1, v.y + ry); }
  const float f = clampf(27.f / std::max(x1 - x0, y1 - y0), 1, 3); if (f <= 1.05f) return; V c{0, 30, 0}; for (auto& q : m.p) { q.a = c + (q.a - c) * f; q.ra *= f; q.rb *= f; q.k *= f; if (q.type == ROUNDCONE) q.b = c + (q.b - c) * f; else if (q.type != TORUS) q.half = q.half * f; } for (auto& d : m.marks) { d.p = c + (d.p - c) * f; d.w = (int)(d.w * f + 0.5f); d.h = (int)(d.h * f + 0.5f); } }
/** the pictures for the bag: every hat, mask, thing for the mouth and weapon by itself, and what monsters leave behind */
static void icons(const std::string& out) { struct I { std::string name; std::function<void(Rig&)> f; const uint32_t (*c)[5]; }; vector<I> l; const M U{{1, 0, 0}, {0, 1, 0}, {0, 0, 1}};
  for (auto& t : THINGS) if (!t.fashion && !t.edition) l.push_back({t.name.substr(t.name.find('_') + 1), t.draw, pal(t.name)}); for (int j = 0; j < NJOB; j++) { if (ART[j].hat) l.push_back({ART[j].hatName, ART[j].hat, pal("hat_" + ART[j].hatName)}); for (int i = 0; i < (int)ART[j].arms.size(); i++) { auto f = ART[j].arm; l.push_back({ART[j].arms[i], [=](Rig& r) { f(r, i); }, pal("arm_" + ART[j].arms[i])}); } }
  static const std::pair<const char*, int> G[] = {{"jelly", nv::JELLY}, {"berry", nv::BERRY}, {"honey", nv::HONEY}, {"tusk", nv::TUSK}, {"claw", nv::CLAW}, {"shard", nv::SHARD}, {"ore", nv::CORE}}; for (auto& g : G) { int k = g.second; l.push_back({g.first, [=](Rig& r) { nv::Body b; b.m = r.m; nv::goods(b, k); r.m = b.m; }, nv::PAL[k]}); }
  Img o(80 * l.size(), 80); std::string js = "["; for (size_t i = 0; i < l.size(); i++) { Pose p; p.sword = p.off = 1; p.swordDir = {0.62f, 0.78f, 0.1f}; p.offDir = {-0.62f, 0.78f, 0.1f}; Rig r = rig(p, false); r.icon = true; r.Rh = r.Rc = r.Rp = U; r.H = r.N = r.C = r.P = {0, 30, 0}; r.palm[0] = {5, 24, 0}; r.palm[1] = {-5, 24, 0}; r.hd[0] = r.hd[1] = {0, 0, 1}; r.m = Model(); r.m.eyes = false; l[i].f(r); r.m.from = 0; r.m.pal = l[i].c; const float yaw = i >= 10 && l[i].name != "ninja" && l[i].name != "fangs" && small(l[i].name) ? l[i].name == "grass" ? -0.7f : 0.7f : 0; enlarge(r.m, yaw); renderFrame(r.m, yaw, o, i * 80, 0, 80, 80, 68); js += (i ? ",\"" : "\"") + l[i].name + "\""; } writePAM(out + "/icons.pam", o); FILE* f = fopen((out + "/icons.json").c_str(), "w"); fputs((js + "]").c_str(), f); fclose(f); printf("icons: %d pictures\n", (int)l.size()); }

/** what the last four lands leave behind, in the order of LATE in src/wares.js: drawn at once in the size of the bag (30 x 30), so that nothing is lost by making it smaller */
static void late(const std::string& out, bool fashion, bool ways = false, bool gods = false, int editions = 0 /* 2 = the hats of the bosses */) { struct I { int job, i; const char* thing; }; vector<I> L = {{KNIGHT, 5, 0}, {KNIGHT, 6, 0}, {MAGE, 5, 0}, {MAGE, 6, 0}, {ARCHER, 5, 0}, {ARCHER, 6, 0}, {PRIEST, 5, 0}, {PRIEST, 6, 0}, {ASSASSIN, 5, 0}, {ASSASSIN, 6, 0}, {MERCHANT, 5, 0}, {MERCHANT, 6, 0}, {0, 0, "hat_stripes"}, {0, 0, "hat_regal"}, {0, 0, "mask_eyes"}, {0, 0, "mouth_veil"}}; if (fashion) { L.clear(); for (auto& t : THINGS) if (t.fashion) L.push_back({0, 0, t.name.c_str()}); } if (editions) { L.clear(); for (auto& t : THINGS) if (t.edition && (editions > 1) == (t.name.size() > 4 && t.name.compare(t.name.size() - 4, 4, "helm") == 0)) L.push_back({0, 0, t.name.c_str()}); } if (ways) { L.clear(); for (int j = 1; j < NJOB; j++) for (int i = 7; i < (int)ART[j].arms.size(); i++) L.push_back({j, i, 0}); } /* the weapons of the ways, class by class, in the order of ARMORY in src/ways.js */ if (gods) { L.clear(); for (int i = -1; i > -3; i--) for (int j = 1; j < NJOB; j++) L.push_back({j, i, 0}); } /* six crowns, then six weapons */ const int n = L.size(), T = 30; Img o(n * T, T); const M U{{1, 0, 0}, {0, 1, 0}, {0, 0, 1}};
  for (int k = 0; k < n; k++) { const I& l = L[k]; Pose p; p.sword = p.off = 1; p.swordDir = norm({0.70f, 0.72f, 0.1f}); p.offDir = norm({-0.70f, 0.72f, 0.1f}); Rig r = rig(p, false); r.icon = true; r.Rh = r.Rc = r.Rp = U; r.H = r.N = r.C = r.P = {0, 30, 0}; r.palm[0] = {5, 24, 0}; r.palm[1] = {-5, 24, 0}; r.hd[0] = r.hd[1] = {0, 0, 1}; r.m = Model(); r.m.eyes = false; std::string pn; if (l.thing) { pn = l.thing; for (auto& t : THINGS) if (t.name == pn) t.draw(r); } else if (l.i < 0) pn = divineThing(r, l.job, l.i < -1); else { if (l.i >= (int)ART[l.job].arms.size()) continue; pn = "arm_" + ART[l.job].arms[l.i]; ART[l.job].arm(r, l.i); }
    Model& m = r.m; m.from = 0; m.pal = pal(pn); float x0 = 1e9f, x1 = -1e9f, y0 = 1e9f, y1 = -1e9f; const V X{1, 0, 0}, Y{0, cosf(CAM_PITCH), -sinf(CAM_PITCH)}; for (auto& q : m.p) for (int e = 0; e < (q.type == ROUNDCONE ? 2 : 1); e++) { const V v = e ? q.b : q.a; const float R = e ? q.rb : q.ra, rx = q.type == ROUNDCONE ? R : sits::reach(q, X), ry = q.type == ROUNDCONE ? R : sits::reach(q, Y); x0 = std::min(x0, dot(v, X) - rx); x1 = std::max(x1, dot(v, X) + rx); y0 = std::min(y0, dot(v, Y) - ry); y1 = std::max(y1, dot(v, Y) + ry); }
    const float f = 27.6f / std::max(x1 - x0, y1 - y0); const V c = X * ((x0 + x1) * 0.5f) + Y * ((y0 + y1) * 0.5f); auto to = [&](V v) { return (v - c) * f; }; for (auto& q : m.p) { q.a = to(q.a); q.ra *= f; q.rb *= f; q.k *= f; if (q.type == ROUNDCONE) { q.b = to(q.b); if (q.mat == BLADE) q.ra = q.rb = std::max(q.ra, 0.30f); } else if (q.type != TORUS) q.half = q.half * f; } for (auto& d : m.marks) { d.p = to(d.p); d.w = std::max(1, (int)(d.w * f + 0.5f)); d.h = std::max(1, (int)(d.h * f + 0.5f)); }
    renderFrame(m, 0, o, k * T, 0, T, T, T / 2); } writePAM(out + (editions > 1 ? "/trophies.pam" : editions ? "/editions.pam" : gods ? "/gods.pam" : ways ? "/ways.pam" : fashion ? "/fashion.pam" : "/late.pam"), o); printf("%d pictures\n", n); }

/** the colours of a weapon that shine by themselves: its crystal, or its leaves */
static std::string gems(const std::string& n) { vector<int> l{n == "arm_vine" || n == "arm_bloom" ? LEAF : SLIME}; if (n == "arm_star") l.push_back(HORN); if (n == "arm_storm") l.push_back(LEAF); /* the star itself, the feathers of light */ if (GEMS.count(n)) l.insert(l.end(), GEMS[n].begin(), GEMS[n].end());
  std::string o; for (int q : l) for (int i = 0; i < 5; i++) o += (o.empty() ? "" : ",") + std::to_string(pal(n)[q][i]); return o; }

/** the place between the shoulder blades, in half pixels, and how the back is turned: one letter each for x, y, z, for the eight directions it may face
 *  against the figure, and for how it lies (0 = upright, 1 = on the back, 2 = on the face, 3 = head over heels). Equal lists are written once.
 *  HANDS: where a shield is on the same pictures: x, y, z, which way its outside looks (eight directions), how much it looks up or down (TILT in
 *  bake_gear.cpp), and two hex digits, one bit for each of the eight cameras that sees it before the body */
static std::string shieldPin(const Rig& r, const Prim& q) { const V n = norm(q.m.z), p = q.a, c = p - r.m.chestP; static const float TILT[5] = {-62, -30, 0, 30, 62}; const float up = -asinf(clampf(n.y, -1, 1)) * 180 / PI; int t = 0; for (int i = 1; i < 5; i++) if (fabsf(TILT[i] - up) < fabsf(TILT[t] - up)) t = i;
  int bits = 0; for (int d = 0; d < 8; d++) { const float a = d * PI / 4; const V v{-sinf(a) * cosf(CAM_PITCH), sinf(CAM_PITCH), cosf(a) * cosf(CAM_PITCH)}; if (dot(c, v) / 5 + dot(n, v) * 1.2f > 0) bits |= 1 << d; } std::string l; for (float v : {p.x, p.y - 20, p.z}) l += (char)(79 + (int)clampf(roundf(v * 2), -42, 42)); const int turn = ((int)lroundf(atan2f(n.x, n.z) / (PI / 4)) + 16) % 8; char b[8]; snprintf(b, 8, "%d%d%02x", turn, t, bits); l += b; return l; }
static void shieldAt(Rig& r, bool riding) { V p, n; if (r.stowed() && !riding) { p = r.cp(0, 0.6f, -5.6f); n = r.Rc.z * -1.f; } else { const V d = r.hd[0], w = r.Rc.x + r.Rc.z * 0.8f; n = norm(w - d * dot(w, d)); p = mix(r.E[0], r.W[0], 0.5f) + n * 2.4f; p.y = std::min(p.y, r.m.chestP.y - 2); /* never before the face */ } const V y = norm(V{0, 1, 0} - n * n.y + V{0, 0, 1e-3f}); r.m.ell(p, M{cross(y, n), y, n}, {5, 5, 5}, STEEL); }
static void pins(const std::string& out) { std::map<std::string, std::string> known, held; std::string js2 = "\n// The same for a shield on the left arm, or on the back while both hands are needed. Seven letters a picture: x, y, z, where its outside looks, how much up or\n// down, and from which of the eight sides it is seen before the body.\nexport const HANDS = {}, H = HANDS;\n"; std::string js = "// Where wings are fixed on a body, for every picture of it: made by  bake_wear <outdir> pins,  read by wings.js. Five letters a picture: x, y, z of\n// the place between the shoulder blades in half pixels, which way the back is turned, and how it lies.\nexport const PINS = {}, P = PINS;\n";
  for (int rd = 0; rd < 2; rd++) for (const Sheet& s : rd ? riders() : sheets()) { if (s.layer) continue; std::string l, l2; for (auto& a : s.acts) for (int f = 0; f < a.frames; f++) { const float t = a.loop ? (float)f / a.frames : (float)f / std::max(1, a.frames - 1); Rig r = rig(a.by ? a.by(t, s.girl, s.adv) : a.pose(t), s.girl); r.adv = s.adv; const float tilt = r.q.tilt; shieldAt(r, rd); tumble(r); sits::lie(r, r.m.p.size()); const M& R = r.m.chestM; const V p = r.m.chestP + R * V{0, 2.6f, -4.2f};
        const int lies = tilt < -45 ? 1 : tilt > 45 ? 2 : R.y.y < 0.2f ? 3 : 0; const V z = lies == 1 ? R.y * -1.f : lies == 2 ? R.y : R.z; const int turn = ((int)lroundf(atan2f(z.x, z.z) / (PI / 4)) + 16) % 8; for (float v : {p.x, p.y - 20, p.z}) l += (char)(79 + (int)clampf(roundf(v * 2), -40, 40)); l += (char)('0' + turn); l += (char)('0' + lies); l2 += shieldPin(r, r.m.p.back()); }
      for (std::string* q : {&l, &l2}) for (char& c : *q) if (c == '\\' || c == '`') c++; const std::string n = (rd ? "ride/" : "") + s.name.substr(5); auto k = known.find(l); js += "P['" + n + "'] = " + (k == known.end() ? "`" + l + "`" : "P['" + k->second + "']") + ";\n"; if (k == known.end()) known[l] = n; auto h = held.find(l2); js2 += "H['" + n + "'] = " + (h == held.end() ? "`" + l2 + "`" : "H['" + h->second + "']") + ";\n"; if (h == held.end()) held[l2] = n; }
  FILE* f = fopen((out + "/pins.js").c_str(), "w"); fputs((js + js2).c_str(), f); fclose(f); printf("pins: %d lists\n", (int)known.size()); }

int main(int argc, char** argv) {
  nv::palettes(); cl::palettes(); const std::string out = argc > 1 ? argv[1] : ".", what = argc > 2 ? argv[2] : "list", only = argc > 3 ? "," + std::string(argv[3]) + "," : ""; const bool ride = !what.compare(0, 5, "ride:"); const std::string which = "," + (ride ? what.substr(5) : what) + ","; const int W = 80, H = 80, BASE = 68, cols = 32; const unsigned nt = getenv("BAKE_THREADS") ? atoi(getenv("BAKE_THREADS")) : std::max(1u, std::thread::hardware_concurrency());
  if (!ride && (which == ",icons," || which == ",all,")) icons(out);
  if (which == ",ways," || which == ",gods,") { late(out, false, which == ",ways,", which == ",gods,"); return 0; } if (which == ",editions," || which == ",trophies,") { late(out, false, false, false, which == ",trophies," ? 2 : 1); return 0; } if (which == ",late," || which == ",fashion,") { late(out, what == "fashion"); return 0; }
  if (which == ",trial,") return trial::bake(out);
  if (which == ",pins,") { pins(out); return 0; }
  for (const Sheet& s : ride ? riders() : sheets()) { if (which == ",list,") { int n = 0; for (auto& a : s.acts) n += a.frames; printf("%s %d\n", s.name.c_str(), n); continue; } if (which != ",all," && which.find("," + s.name + ",") == std::string::npos) continue;
    struct Job { Model m; float yaw; int slot; }; vector<Job> jobs; std::string js = "{\"fw\":80,\"fh\":80,\"base\":68,\"cols\":32,\"anims\":{", back = "\"back\":\""; int start = 0; const uint32_t (*colours)[5] = pal(s.colours);
    for (size_t k = 0; k < s.acts.size(); k++) { auto& a = s.acts[k]; char b[260]; snprintf(b, 260, "%s\"%s\":{\"start\":%d,\"frames\":%d,\"fps\":%g,\"loop\":%s", k ? "," : "", a.name.c_str(), start, a.frames, a.fps, a.loop ? "true" : "false"); js += b; if (!s.layer) { if (!a.as.empty()) js += ",\"as\":\"" + a.as + "\""; if (a.skip) js += ",\"skip\":" + std::to_string(a.skip); } js += "}";
      for (int f = 0; f < a.frames; f++) { if (!only.empty() && only.find("," + (a.name + ":" + std::to_string(f)) + ",") == std::string::npos && (a.as.empty() || only.find("," + (a.as + ":" + std::to_string(f)) + ",") == std::string::npos)) { if (s.weapon) back += "00000000"; continue; }
        const float t = a.loop ? (float)f / a.frames : (float)f / std::max(1, a.frames - 1); Rig r = rig(a.by ? a.by(t, s.girl, s.adv) : a.pose(t), s.girl); r.adv = s.adv; r.ride = ride || r.m.floor; if (ride) saddle::barrel(r); dress(r, a.job); if (s.god) divine(r, a.job); if (s.layer && !s.weapon && !s.adv && a.job != NOVICE) unload(r); int from = ride ? 1 : -1;
        if (s.layer) { if (s.hairy) for (int i = 0; i < 2; i++) r.m.ell(r.hp(0, i ? -1.4f : 2.1f, i ? -3.4f : -1.8f), r.Rh, {i ? 7.2f : 7.8f, i ? 5.4f : 6.9f, i ? 4.9f : 7.0f}, HAIR, 7, 1.0f); r.m.marks.clear(); from = r.m.p.size(); const bool hat = r.q.hatOff > 0 && s.name[0] == 'h' && s.name[2] == 't', arm = r.q.laid > 0 && s.weapon; // both leave a fallen body
          if (hat || arm) { sits::lie(r, from); if (arm) sits::drop(r); if (hat) sits::doff(r); } s.layer(r); if (hat) sits::land(r, from); if (arm && r.q.tilt) { sits::press(r.m, from, r.m.p.size()); r.H = {0, 5, 0}; } if (hat || arm) r.q.tilt = 0; } tumble(r, s.turns); sits::lie(r, r.m.p.size()); r.m.from = from; r.m.pal = colours;
        for (int d = 0; d < 8; d++) { float yaw = d * PI / 4; jobs.push_back({r.m, yaw, (start + f) * 8 + d}); if (s.weapon) { V v = r.mid - r.H; back += v.z * cosf(yaw) - v.x * sinf(yaw) + v.y * 0.5f < -1.0f ? '1' : '0'; } } }
      start += a.frames; } js += "}" + (s.weapon ? "," + back + "\",\"gem\":[" + gems(s.colours) + "]" : std::string()) + (ride ? ",\"seat\":[40,56]" : "") + "}";
    Img sheet(cols * W, (start * 8 + cols - 1) / cols * H); std::atomic<size_t> n{0}; vector<std::thread> th; for (unsigned i = 0; i < nt; i++) th.emplace_back([&] { for (size_t j; (j = n++) < jobs.size();) (ride ? renderRider : renderFrame)(jobs[j].m, jobs[j].yaw, sheet, (jobs[j].slot % cols) * W, (jobs[j].slot / cols) * H, W, H, BASE); }); for (auto& t : th) t.join();
    writePAM(out + "/" + s.name + ".pam", sheet); FILE* f = fopen((out + "/" + s.name + ".json").c_str(), "w"); fputs(js.c_str(), f); fclose(f); printf("%s: %d frames\n", s.name.c_str(), (int)jobs.size()); fflush(stdout); } }
