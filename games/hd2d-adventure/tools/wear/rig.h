// One figure in one pose: the joints every layer is built on (body, hair, hat, mask, mouth, weapon), and the little helpers to
// hang things on them. Units are pixels: a figure is 45 tall, x = its left, y = up, z = the way it faces. Feet stand at y = 0.
#pragma once
enum Job { NOVICE, KNIGHT, MAGE, ARCHER, PRIEST, ASSASSIN, MERCHANT, NJOB };
static const char* const JOB[NJOB] = {"novice", "knight", "mage", "archer", "priest", "assassin", "merchant"};

// ---- colours: a palette is the common ramp (bake_hero.cpp) with some materials swapped. A sheet uses the palette of its own name:
// "knight" and "knight2" for the clothes (2 = advanced), "hair_knight2" for advanced hair, "hat_helm", "mask_fox", "arm_ice" ...
struct Swap { int mat; uint32_t c[5]; };   // dark -> light
struct Pal { uint32_t c[NMAT][5]; };
static std::map<std::string, Pal> PALS;
static void palette(const std::string& n, std::initializer_list<Swap> s) { Pal& p = PALS[n]; memcpy(p.c, RAMP, sizeof(RAMP)); for (auto& q : s) memcpy(p.c[q.mat], q.c, sizeof(q.c)); }
/** what else of a weapon shines, besides SLIME: GEMS["arm_x"] = {GOLD, ...} */
static std::map<std::string, std::vector<int>> GEMS;
static const uint32_t (*pal(const std::string& n))[5] { if (!PALS.count(n)) palette(n, {}); return PALS[n].c; }

static M axes(V up) { V z = fabsf(up.z) > 0.92f ? V{0, 1, 0} : V{0, 0, 1}; V x = norm(cross(up, z)); return {x, up, cross(x, up)}; } // a frame whose y runs along up

struct Rig {
  Pose q; Model m; bool girl = false, adv = false, icon = false; // icon = drawn alone for the bag, no body around it
  V P, C, N, H; M Rp, Rc, Rh;                       // pelvis, chest, neck, head and their frames
  V hip[2], kn[2], ank[2]; M Rf[2];                 // 0 = left (+x), 1 = right (-x)
  V S[2], E[2], W[2], hd[2], palm[2];               // shoulder, elbow, wrist, direction of the forearm, middle of the fist
  V wind, drift, mid;                               // where loose cloth blows; how far a hem is dragged; mid = middle of the weapon (set it when you draw one)
  V pp(float x, float y, float z) const { return P + Rp * V{x, y, z}; }
  V cp(float x, float y, float z) const { return C + Rc * V{x, y, z}; }
  V np(float x, float y, float z) const { return N + Rc * V{x, y, z}; }
  V hp(float x, float y, float z) const { return H + Rh * V{x, y, z}; }
  bool stowed() const { return q.stow > 0; }        // climbing, swimming, riding: the weapon is on the back
  bool ride = false;                                // in the saddle: a mount is where the ground was (ride.h). Sitting on the ground cloth falls the same way
  bool floor = false;                               // ... only that there is no mount but the ground itself, and under somebody who falls (tilt) nothing at all (rest.h)
  /** in the saddle: how deep p lies in the back of the mount or in the legs of its rider, and which way is out */
  float sunk(V p, float r, V& out) const { float most = -1e9f; auto in = [&](V a, V b, float R) { const V e = b - a; const V w = p - a - e * clampf(dot(p - a, e) / dot(e, e), 0, 1); const float d = R + r - len(w); if (d > most) { most = d; out = norm(w); } };
    if (floor) { most = r - p.y; out = {0, 1, 0}; } else if (q.tilt == 0) in({0, 6.9f, -24}, {0, 6.9f, 24}, 6.5f); for (int i = 0; i < 2; i++) { in(hip[i], kn[i], 2.8f); in(kn[i], ank[i], 2.5f); } return most; }
  /** in the saddle a link a-b of loose cloth or hair lies down on what it meets, keeps its length and slides along way */
  V rest(V a, V b, float r, V way = {0, 0, -1}) const { if (!ride) return b; const float l = len(b - a); V n; for (int k = 0; k < 16; k++) { const float d = sunk(b, r, n); if (d < 0.05f) break; b = a + norm(b + norm(n + way * 0.7f) * d - a) * l; } return b; }
  /** hanging cloth or hair: n links of length sl, radius r0 to r1. free 0..1 = how much the wind takes it */
  V chain(V p, float free, int n, float sl, float r0, float r1, int mat, float ph, int group = 0, float k = 0, float bias = 0, int tip = -1, float amp = 1) {
    V dir = norm(mix(V{0, -1, -0.12f}, wind, free)); V side = norm(cross(dir, fabsf(dir.y) > 0.9f ? V{0, 0, 1} : V{0, 1, 0})), up = norm(cross(side, dir)); float a0 = q.scarfPhase * 2 * PI + ph;
    for (int i = 0; i < n; i++) { float u = (i + 1.f) / n, w = sinf(a0 - i * 0.85f) * q.scarfAmp * (0.3f + u) * amp, w2 = cosf(a0 - i * 0.7f + 1) * q.scarfAmp * 0.5f * u * amp; V nx = p + norm(dir + up * (w * 0.36f) + side * (w2 * 0.34f) + V{0, -0.10f * u, 0}) * sl; nx = rest(p, nx, mixf(r0, r1, u)); m.cone(p, nx, mixf(r0, r1, (float)i / n), mixf(r0, r1, u), tip >= 0 && i == n - 1 ? tip : mat, group, k, bias + w * 0.035f); p = nx; } return p; }
  /** locks of hair in head coordinates: root, tip, thickness at the root, brightness. Those that point back fly with the run */
  struct Lock { float x, y, z, tx, ty, tz, r, b; }; int nlock = 0;
  void locks(std::initializer_list<Lock> l, int mat = HAIR) { const float hw = sinf(q.hairPhase * 2 * PI) * 0.5f; for (const Lock& t : l) { float k = t.tz < -4 ? 1.f : 0.35f; m.cone(hp(t.x, t.y, t.z), hp(t.tx + hw * k * (nlock % 2 ? 1 : 0.6f), t.ty + q.hairLift * k * 3.0f, t.tz - q.hairBack * k * 2.2f), t.r, 0.35f, mat, 0, 0, t.b); nlock++; } }
  /** skin of the head, ears and neck: every body needs it */
  void head(bool ears = true) { m.ell(H, Rh, {7.1f, 6.9f, 6.7f}, SKIN, 6, 1.6f, 0.05f); m.ell(hp(0, -3.2f, 1.6f), Rh, {girl ? 4.3f : 4.6f, girl ? 3.4f : 3.6f, 4.6f}, SKIN, 6, 1.6f, 0.05f); if (ears) for (int s = -1; s <= 1; s += 2) m.ell(hp(s * 7.0f, -1.4f, 0.2f), Rh, {1.1f, 1.8f, 1.4f}, SKIN, 0, 0, -0.04f); m.cone(np(0, -0.5f, 0), hp(0, -4, 0), 2.4f, 2.4f, SKIN, 0, 0, -0.1f); }
};
static Rig rig(const Pose& q, bool girl) {
  Rig r; r.q = q; r.girl = girl; Model& m = r.m; m.closed = q.closed; r.floor = q.floor; m.floor = q.floor || q.tilt != 0;
  r.P = V{0, 16.6f, 0} + q.pelvis; r.Rp = mul(rotY(rad(q.pyaw)), mul(rotX(rad(q.plean)), rotZ(rad(q.proll)))); r.Rc = mul(rotY(rad(q.pyaw + q.cyaw)), mul(rotX(rad(q.plean + q.clean)), rotZ(rad(q.proll + q.croll))));
  r.C = r.P + r.Rc * V{0, 7.6f, 0}; r.N = r.C + r.Rc * V{0, 5.2f, 0}; r.Rh = mul(rotY(rad(q.pyaw + q.cyaw + q.hyaw)), mul(rotX(rad((q.plean + q.clean) * 0.35f + q.hpitch)), rotZ(rad(q.hroll)))); r.H = r.N + r.Rh * V{0, 7.6f, 0.7f};
  m.headM = r.Rh; m.headP = r.H; m.chestM = r.Rc; m.chestP = r.C; r.wind = rotY(rad(q.pyaw * 0.5f)) * q.scarfDir; r.drift = {r.wind.x * 1.8f, std::max(0.f, r.wind.y) * 5.f, r.wind.z * 2.6f + (r.wind.y > -0.3f ? 0 : 0.9f)};
  for (int i = 0; i < 2; i++) { float s = i == 0 ? 1 : -1; r.hip[i] = r.pp(s * 2.7f, -0.6f, 0); r.ank[i] = q.foot[i].pos; V pole = norm(rotY(rad(q.pyaw)) * (dot(q.foot[i].knee, q.foot[i].knee) > 0 ? q.foot[i].knee : V{s * q.kneeOut, 0.05f, 1})); r.kn[i] = ik(r.hip[i], r.ank[i], 6.9f, 7.4f, pole); r.Rf[i] = mul(rotY(rad(q.pyaw * 0.4f + s * 7 + q.foot[i].yaw)), rotX(rad(-q.foot[i].pitch))); }
  for (int i = 0; i < 2; i++) { float s = i == 0 ? 1 : -1; const Limb& a = q.arm[i]; r.S[i] = r.cp(s * (girl ? 5.2f : 5.7f), 3.0f, 0);
    if (a.ik) { r.W[i] = a.target; r.E[i] = ik(r.S[i], r.W[i], 5.8f, 5.9f, a.pole); } else { M R = mul(r.Rc, mul(rotZ(rad(s * a.abduct)), rotX(rad(-a.swing)))); r.E[i] = r.S[i] + R * V{0, -5.8f, 0}; r.W[i] = r.E[i] + mul(R, rotX(rad(-a.bend))) * V{0, -5.9f, 0}; } r.hd[i] = norm(r.W[i] - r.E[i]); r.palm[i] = r.W[i] + r.hd[i] * 0.9f; }
  r.mid = r.palm[1]; return r; }
/** a somersault turns everything around the hips */
static void tumble(Rig& r, bool marks = false) { const Pose& q = r.q; if (q.flip == 0) return; M R = mul(rotY(rad(q.pyaw)), mul(rotX(rad(q.flip)), rotY(rad(-q.pyaw)))); V o{0, 20, 0}; auto tr = [&](V v) { return o + R * (v - o) + V{0, 8.0f * (1 - cosf(rad(q.flip))) * 0.5f, 0}; };
  Model& m = r.m; for (auto& p : m.p) { p.a = tr(p.a); if (p.type == ROUNDCONE) p.b = tr(p.b); else p.m = mul(R, p.m); } if (marks) for (auto& k : m.marks) { k.p = tr(k.p); k.n = R * k.n; } m.headP = tr(m.headP); m.headM = mul(R, m.headM); m.chestP = tr(m.chestP); m.chestM = mul(R, m.chestM); r.mid = tr(r.mid); r.H = tr(r.H); }

// ---- cloth as a net of cones
/** n columns of l points; ring = the last column meets the first */
struct Net { int n = 0, l = 0; bool ring = false; V p[14][8]; float r[8] = {}; };
/** folds = how much lighter and darker the columns are in turn */
static void sew(Rig& r, const Net& c, int mat, int group, float k, float folds = 0.03f, float bias = 0, int from = 0) { for (int j = 0; j < c.n; j++) for (int i = from; i + 1 < c.l; i++) r.m.cone(c.p[j][i], c.p[j][i + 1], c.r[i], c.r[i + 1], mat, group, k, bias + (j & 1 ? folds : -folds));
  if (r.ride) for (int j = 0; j < (c.ring ? c.n : c.n - 1); j++) for (int i = std::max(1, from); i < c.l - 1; i++) { const V a = c.p[j][i], b = c.p[(j + 1) % c.n][i]; if (len(b - a) > c.r[i] * 1.8f) r.m.cone(a, b, c.r[i] * 0.9f, c.r[i] * 0.9f, mat, group, k, bias); const V d = c.p[(j + 1) % c.n][i + 1]; if (len(d - a) > c.r[i] * 2.7f) r.m.cone(a, d, c.r[i] * 0.85f, c.r[i] * 0.85f, mat, group, k, bias); } } // spread over a knee and the back of a mount the folds would come apart
/** a band along the hem, out = how far below the last row */
static void trim(Rig& r, const Net& c, int mat, float w, float out, float bias = 0) { auto at = [&](int j) { V e = c.p[j][c.l - 1]; e = e + norm(e - c.p[j][c.l - 2]) * out; e.y = std::max(e.y, w); return e; }; for (int j = 0; j < (c.ring ? c.n : c.n - 1); j++) r.m.cone(at(j), at((j + 1) % c.n), w, w, mat, 0, 0, bias); }

// ---- what the great weapons share
/** one step along a blade: how far from the hand, how far aside, half its width there */
struct Cut { float y, x, w; };
/** a broad blade from the hand g along d, its flat side in the plane of d and s: two rows side by side, one in the light, one in the shadow */
static void blade(Model& m, V g, V d, V s, std::initializer_list<Cut> l, int mat, float lit, float dark) { const Cut* a = l.begin(); for (const Cut* b = a + 1; b != l.end(); a = b++) for (int k = -1; k <= 1; k += 2) m.cone(g + d * a->y + s * (a->x + k * a->w * 0.46f), g + d * b->y + s * (b->x + k * b->w * 0.46f), a->w * 0.56f, std::max(0.25f, b->w * 0.56f), mat, 0, 0, k > 0 ? lit : dark); }
/** a line through several points, its thickness from r0 to r1 */
static void line(Model& m, std::initializer_list<V> l, float r0, float r1, int mat, float bias = 0, float step = 0) { const int n = l.size() - 1; int i = 0; const V* a = l.begin(); for (const V* b = a + 1; b != l.end(); a = b++, i++) m.cone(*a, *b, mixf(r0, r1, (float)i / n), mixf(r0, r1, (i + 1.f) / n), mat, 0, 0, bias + step * i); }
/** the frame of something flat (wings, a web, a blade): once it is left on the ground it lies on its side and does not stick in the earth like a sail */
static M flatten(const Rig& r, M B) { const V d = B.y; if (r.q.laid <= 0 || fabsf(d.y) > 0.85f) return B; V x = norm(cross(V{0, 1, 0}, d)); if (dot(x, B.x) < 0) x = x * -1.f; x = mix(B.x, x, r.q.laid); x = norm(x - d * dot(x, d)); return {x, d, cross(x, d)}; }
/** a long staff with a big head (a ball of size R, far along d from the hand g) slides back through the hand until its head is inside the picture from all eight sides */
static float slide(V g, V d, float far, float R) { float back = 0; for (int k = 0; k < 60; k++) { const V h = g + d * (far - back); const float out = hypotf(h.x, h.z); if (out + R < 39 && h.y * 0.891f + out * 0.454f + R < 67 && h.y * 0.891f - out * 0.454f - R > -11) break; back += 0.25f; } return back; }

// ---- what a file in this folder tells the baker about itself
struct JobArt { void (*body)(Rig&) = nullptr;   // clothes, arms, legs and head skin; r.adv = the advanced outfit, r.girl = hers. No hair, no weapon
  void (*hair)(Rig&) = nullptr;                 // the advanced hair (r.girl), full, without a hat
  void (*arm)(Rig&, int) = nullptr; std::vector<std::string> arms; // draws weapon number i of the list, in hand or stowed; sets r.mid
  void (*hat)(Rig&) = nullptr; std::string hatName; };             // the headgear of the class
static JobArt ART[NJOB];
struct Thing { std::string name; void (*draw)(Rig&); bool fashion = false, edition = false; };   // full sheet name: "mask_fox", "mouth_rose", "hat_straw"; fashion = one of the hats of the dressmaker, edition = one of the sets of the shop for diamonds: their pictures for the bag are made apart
static std::vector<Thing> THINGS;
struct Enlist { Enlist(void (*f)()) { f(); } };                    // static Enlist x([]{ ART[KNIGHT].body = ...; });
