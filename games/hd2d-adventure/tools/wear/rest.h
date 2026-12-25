// Sitting down, resting and falling: every class has its own way. "sit" = going down, "rest" = the loop, "die" = the fall; its last
// picture stays. Him and her, the first and the greater form keep head and shoulders in the same place, because hats, masks and
// weapons are drawn once for all of them; legs and free arms may differ.
#pragma once
namespace sits {
static float wave(float t, float ph = 0) { return sinf((t + ph) * 2 * PI); }
static Pose seat(float h, float z, float t) { Pose p; p.floor = true; p.pelvis = {0, h - 16.6f, z}; p.scarfDir = {0.08f, -1, -0.34f}; p.scarfAmp = 0.6f; p.scarfPhase = p.hairPhase = t; p.hairLift = 0.08f * wave(t); return p; } // h = the middle of the pelvis over the ground
static void leg(Pose& p, int i, V ankle, V knee, float pitch = 0, float yaw = 0) { p.foot[i].pos = ankle; p.foot[i].knee = knee; p.foot[i].pitch = pitch; p.foot[i].yaw = yaw; }
static void hand(Pose& p, int i, V wrist, V pole) { p.arm[i].ik = true; p.arm[i].target = wrist; p.arm[i].pole = pole; }
static void legs(Pose& p, V ankle, V knee, float pitch = 0, float yaw = 0) { leg(p, 0, ankle, knee, pitch, yaw); leg(p, 1, {-ankle.x, ankle.y, ankle.z}, {-knee.x, knee.y, knee.z}, pitch, -yaw); }
/** the weapon is not in hand i but here */
static void leave(Pose& p, int i, V at, V dir) { p.laid = 1; p.lay[i] = at; p.layDir[i] = norm(dir); }

/** the beginner: simply sits down, legs stretched out in front, leaning on both hands; the toes play */
static Pose novice(float t, bool girl, bool) { const float b = wave(t); Pose p = seat(3.7f, -4.6f, t); p.plean = -17; p.clean = 2 - 1.2f * b; p.hpitch = 2 + b; p.hyaw = 5;
  if (girl) { leg(p, 0, {2.0f, 2.3f, 9.0f}, {0.1f, 1, 0.1f}, 60 + 5 * wave(t, 0.10f), -4); leg(p, 1, {-1.9f, 2.6f, 8.2f}, {0.1f, 1, 0.1f}, 58 + 5 * wave(t, 0.35f), 4); }
  else { leg(p, 0, {3.6f, 2.3f, 9.2f}, {0.2f, 1, 0.1f}, 62 + 6 * wave(t, 0.10f), 12 + 5 * wave(t, 0.10f)); leg(p, 1, {-3.9f, 2.3f, 9.0f}, {-0.2f, 1, 0.1f}, 62 + 6 * wave(t, 0.40f), -12 - 5 * wave(t, 0.40f)); }
  hand(p, 0, {9.0f, 3.2f, -10.4f}, {0.5f, 0.2f, -1}); hand(p, 1, {-9.0f, 3.2f, -10.4f}, {-0.5f, 0.2f, -1}); return p; }
/** the knight: upright, one knee drawn up with the arm across it, the sword against the shoulder. The lord: legs crossed, the blade across his lap */
static Pose knight(float t, bool girl, bool adv) { const float b = wave(t); Pose p = seat(3.9f, -2.6f, t); p.plean = 1; p.clean = 3 - 1.4f * b; p.hpitch = -3 + 0.8f * b; p.hyaw = 9; p.cyaw = -3; p.sword = 1;
  if (adv) { leg(p, 0, {-2.4f, 2.2f, 4.4f}, {1, 0.15f, 0.35f}, 6, -58); leg(p, 1, {2.6f, 2.0f, 6.4f}, {-1, 0.15f, 0.35f}, 6, 58); hand(p, 1, {-7.6f, 7.4f + 0.3f * b, 4.8f}, {-1, -0.2f, -0.6f}); p.swordDir = norm({1, -0.03f, 0.16f}); hand(p, 0, {5.6f, 9.4f + 0.3f * b, 5.0f}, {1, -0.3f, -0.6f}); }
  else { if (girl) { leg(p, 0, {2.6f, 2.3f, 5.0f}, {0.05f, 1, 0.35f}, 0, -4); leg(p, 1, {0.2f, 2.1f, 6.4f}, {-0.55f, 0.6f, 0.5f}, 0, 24); } else { leg(p, 0, {4.4f, 2.3f, 5.2f}, {0.22f, 1, 0.35f}, 0, 6); leg(p, 1, {-0.8f, 2.1f, 6.6f}, {-1, 0.14f, 0.3f}, 4, 52); }
    hand(p, 0, {4.0f, 11.0f + 0.4f * b, 5.0f}, {1, -0.1f, -0.5f}); hand(p, 1, {-9.0f, 4.8f, 1.6f}, {-1, 0.1f, -0.7f}); p.swordDir = norm({-0.16f, 0.95f, -0.24f}); }
  return p; }
/** the mage: legs crossed, eyes closed, a hand's breadth above the ground, and the staff floats beside. The archmage sits on thin air as if it were a throne */
static Pose mage(float t, bool girl, bool adv) { const float b = wave(t), y = 10.2f + 0.8f * b; Pose p = seat(y, -1.4f, t); p.plean = 0; p.clean = 3 - b; p.hpitch = 2; p.closed = true; p.sword = 1;
  if (adv) { leg(p, 0, {2.6f, y - 5.6f, 5.6f}, {0.1f, 0.5f, 1}, -14, 0); leg(p, 1, {4.4f, y - 1.0f, 8.6f}, {-0.15f, 0.8f, 1}, -10, 26); hand(p, 0, {6.4f, y + 2.6f, 4.8f}, {1, -0.3f, -0.6f}); hand(p, 1, {-9.6f, y + 4.6f + 0.5f * b, 4.6f}, {-1, -0.5f, -0.5f}); }
  else { leg(p, 0, {-2.6f, y - 2.0f, 5.0f}, {1, 0.05f, 0.45f}, 8, -60); leg(p, 1, {2.6f, y - 2.6f, 3.8f}, {-1, 0.05f, 0.45f}, 8, 60); hand(p, 0, {7.4f, y + 1.6f, 4.6f}, {1, -0.3f, -0.6f}); hand(p, 1, {-7.4f, y + 1.6f, 4.6f}, {-1, -0.3f, -0.6f}); }
  p.scarfDir = {0.05f, -1, -0.24f}; const float s = wave(t, -0.15f); leave(p, 1, {-13.0f, 16.6f + 1.1f * s, adv ? 5.0f : 1.6f}, {-0.05f - 0.03f * wave(t, 0.1f), 1, 0.02f}); return p; }
/** the archer: a hunter on the watch, down on one heel, the bow upright in the left hand. The sniper lays it over the raised knee */
static Pose archer(float t, bool girl, bool adv) { const float b = wave(t); Pose p = seat(7.0f, -2.2f, t); p.plean = 3; p.clean = 2 - 1.2f * b; p.pyaw = -8; p.hyaw = 15 + 1.5f * wave(t, 0.2f); p.hpitch = -4; p.off = 1; p.draw = -1;
  leg(p, 0, {girl ? 3.0f : 4.4f, 2.2f, 5.6f}, {girl ? 0.05f : 0.25f, 1, 0.4f}, 0, 4); leg(p, 1, {-3.0f, 3.2f, -4.6f}, {-0.35f, -0.25f, 1}, -58, 0); hand(p, 1, {-4.6f, 8.6f + 0.3f * b, 3.4f}, {-1, 0, -0.5f});
  if (adv) { hand(p, 0, {6.2f, 11.6f + 0.3f * b, 6.4f}, {1, -0.2f, -0.6f}); p.offDir = norm({1, 0.34f, 0.10f}); } else { hand(p, 0, {9.6f, 14.6f + 0.3f * b, 5.4f}, {1, -0.5f, -0.5f}); p.offDir = norm({0.10f, 1, 0.16f}); } return p; }
/** the priest: on the heels, straight back, hands folded in the lap, the staff laid down at the side. The saint prays */
static Pose priest(float t, bool girl, bool adv) { const float b = wave(t); Pose p = seat(6.2f, -1.8f, t); p.plean = 1; p.clean = 3 - b; p.hpitch = 3 + b; p.scarfAmp = 0.4f; p.sword = 1;
  if (girl) { leg(p, 0, {6.2f, 2.0f, -3.4f}, {-0.35f, -0.3f, 1}, 0, 130); leg(p, 1, {3.4f, 2.0f, -4.8f}, {-0.45f, -0.3f, 1}, 0, 150); } else legs(p, {2.3f, 2.0f, -4.6f}, {0.28f, -0.3f, 1}, 0, 172);
  if (adv) { hand(p, 0, {1.5f, 12.6f + 0.2f * b, 6.2f}, {1, -0.55f, -0.2f}); hand(p, 1, {-1.5f, 12.6f + 0.2f * b, 6.2f}, {-1, -0.55f, -0.2f}); } else { hand(p, 0, {2.4f, 8.2f + 0.2f * b, 4.4f}, {1, -0.1f, -0.4f}); hand(p, 1, {-2.4f, 8.2f + 0.2f * b, 4.4f}, {-1, -0.1f, -0.4f}); }
  leave(p, 1, {-12.0f, 1.7f, -6.0f}, {0.02f, 0.02f, 1}); return p; }
/** the assassin: deep on the haunches, forearms on the knees, both blades at hand. The shadow lord: one knee and one blade on the ground */
static Pose assassin(float t, bool girl, bool adv) { const float b = wave(t); Pose p = seat(6.8f, -3.0f, t); p.plean = 20; p.clean = 7 - 1.4f * b; p.hpitch = -15 + b; p.scarfDir = {0.3f, -0.6f, -0.8f}; p.scarfAmp = 0.9f; p.sword = p.off = 1;
  if (adv) { leg(p, 0, {4.6f, 2.2f, 4.0f}, {0.35f, 1, 0.6f}, 0, 8); leg(p, 1, {-4.2f, 3.4f, -8.0f}, {-0.35f, -0.35f, 1}, -62, 0); hand(p, 1, {-5.6f, 10.4f, 9.0f}, {-1, 0.1f, -0.5f}); p.swordDir = norm({-0.06f, -1, 0.10f}); hand(p, 0, {8.4f, 9.6f + 0.3f * b, 3.6f}, {1, 0.2f, -0.6f}); p.offDir = norm({0.42f, -0.10f, -0.9f}); }
  else { legs(p, {girl ? 3.0f : 4.6f, 2.2f, 1.6f}, {girl ? 0.25f : 0.75f, 0.8f, 0.75f}, 0, girl ? 2 : 14); hand(p, 0, {5.2f, 9.0f + 0.4f * b, 8.4f}, {1, 0.1f, -0.5f}); hand(p, 1, {-5.2f, 9.0f + 0.4f * b, 8.4f}, {-1, 0.1f, -0.5f}); p.offDir = norm({0.62f, -0.34f + 0.05f * b, 0.55f}); p.swordDir = norm({-0.62f, -0.34f + 0.05f * b, 0.55f}); }
  return p; }
static const float STOOL = 8.0f; // how high the merchant's pack is when it lies on the ground to sit on
/** the merchant: on the pack, one leg over the other, one arm on the hammer, throwing a coin and catching it. The blacksmith: legs apart, both hands on the hammer that stands before him */
static Pose merchant(float t, bool girl, bool adv) { const float b = wave(t), up = sinf(PI * clampf(t / 0.78f, 0, 1)); Pose p = seat(STOOL + 3.2f, -1.6f, t); p.plean = -7; p.clean = 3 - b; p.croll = -3; p.hroll = 8; p.hyaw = -8; p.hpitch = -2 - 3 * up; p.sword = 1; p.toy = 1;
  if (adv) { p.toy = 0; leg(p, 0, {9.4f, 2.3f, 5.4f}, {1, 0.7f, 0.7f}, 0, 34); leg(p, 1, {-9.4f, 2.3f, 5.4f}, {-1, 0.7f, 0.7f}, 0, -34); hand(p, 1, {-1.0f, 16.4f + 0.2f * b, 6.4f}, {-1, -0.5f, -0.3f}); hand(p, 0, {1.4f, 15.6f + 0.2f * b, 6.6f}, {1, -0.5f, -0.3f}); p.swordDir = norm({0.02f, -1, 0.06f}); p.offDir = {0, 0, 1}; return p; }
  leg(p, 0, {2.6f, 2.3f, 5.6f}, {0.1f, 0.5f, 1}, 0, 4); if (girl) leg(p, 1, {4.6f, 5.6f, 8.8f}, {0.1f, 0.7f, 1}, 14 + 12 * wave(t, 0.2f), 14); else leg(p, 1, {4.4f, 11.6f, 6.8f}, {-1, 0.15f, 0.7f}, 10 + 14 * wave(t, 0.2f), 62);
  hand(p, 1, {-12.0f, 16.0f, 1.0f}, {-1, -0.6f, -0.4f}); p.swordDir = norm({-0.05f, -1, 0.03f}); p.offDir = {0, 0, 1}; hand(p, 0, {9.4f, 14.6f + 1.6f * sinf(PI * clampf((t - 0.78f) / 0.22f, 0, 1)) * -1.f + 0.8f * clampf(1 - t / 0.2f, 0, 1), 5.6f}, {1, -0.6f, -0.3f}); p.hairPhase = p.scarfPhase = t; return p; }
/** how high the coin is over the hand */
static float coin(const Rig& r) { const float t = r.q.scarfPhase; return r.q.toy > 0 ? 2.2f + 11 * 4 * clampf(t / 0.78f, 0, 1) * (1 - clampf(t / 0.78f, 0, 1)) : 0; }

using How = Pose (*)(float, bool, bool);
static const How REST[NJOB] = {novice, knight, mage, archer, priest, assassin, merchant};
/** how a figure that falls is turned */
static M laying(const Pose& q) { return mul(rotY(rad(q.spin)), mul(rotX(rad(q.tilt)), rotY(rad(q.roll)))); }
/** the coins of the merchant: one in the air, or all that he had */
static void money(Rig& r) { Model& m = r.m; const float t = r.q.scarfPhase; if (r.q.toy > 0) { const V c = r.palm[0] + V{0, 1.4f + coin(r), 0}; m.ell(c, mul(rotY(rad(30)), rotX(rad(90 + 360 * 1.5f * clampf(t / 0.78f, 0, 1)))), {1.9f, 0.7f, 1.9f}, GOLD, 0, 0, 0.12f); }
  if (r.q.toy < 0) { static const float C[7][3] = {{12.5f, 11.0f, 20}, {16.0f, 5.5f, 60}, {10.5f, 15.5f, 0}, {14.0f, -2.0f, 40}, {19.0f, 0.5f, 10}, {-9.0f, 17.0f, 70}, {11.6f, 6.4f, 30}}; const M R = laying(r.q); const V o{0, 19, 0}; for (int i = 0; i < 7; i++) m.ell(o + R.inv(V{C[i][0], -19 + 60, C[i][1]}), mul({R.inv({1, 0, 0}), R.inv({0, 1, 0}), R.inv({0, 0, 1})}, mul(rotY(rad(C[i][2])), rotX(rad(i % 3 * 7)))), {1.9f, 0.6f, 1.9f}, GOLD, 0, 0, i & 1 ? 0.16f : 0.06f); } }
/** both arms with a goal, so that any two poses can be mixed */
static Pose bound(Pose p) { const Rig r = rig(p, false); for (int i = 0; i < 2; i++) { Limb& a = p.arm[i]; if (!a.ik) { a.pole = r.E[i] - (r.S[i] + r.W[i]) * 0.5f; if (dot(a.pole, a.pole) < 0.02f) a.pole = r.Rc * V{i ? -0.3f : 0.3f, 0, -1}; a.pole = norm(a.pole); a.ik = true; a.target = r.W[i]; } } return p; }
/** from standing (up) to a pose, u = 0..1: first the knees give way, then the seat arrives */
static Pose down(Pose up, Pose to, float u) { const bool laid = to.laid > 0; up = bound(up); to = bound(to); for (int i = 0; i < 2; i++) if (dot(up.foot[i].knee, up.foot[i].knee) == 0) up.foot[i].knee = {(i ? -1 : 1) * up.kneeOut, 0.05f, 1};
  if (laid) { const Rig r = rig(up, false); for (int i = 0; i < 2; i++) { up.lay[i] = r.palm[i]; up.layDir[i] = norm(i ? up.swordDir : up.offDir); } } Pose p = lerpPose(up, to, u); p.closed = to.closed && u > 0.8f; p.toy = u > 0.95f ? to.toy : 0; p.grip = u < 0.5f ? up.grip : to.grip; p.draw = -1; p.scarfPhase = u; p.hairPhase = u; return p; }

// ------------------------------------------------------------------ the fall
/** what a class looks like when it lies still: standing, as if the ground were behind (tilt -90) or before it (+90) */
static Pose limp(int job, bool girl) { Pose p; p.tilt = -90; p.hatOff = 1; p.laid = 1; auto arm = [&](int i, float out, float fwd, float bend) { p.arm[i].abduct = out; p.arm[i].swing = fwd; p.arm[i].bend = bend; }; auto foot = [&](int i, V at, V knee, float pitch, float yaw) { leg(p, i, at, knee, pitch, yaw); }; const float n = girl ? 0.7f : 1;
  switch (job) {
    case KNIGHT: p.hpitch = 12; p.hyaw = 16; arm(1, 52, -6, 14); hand(p, 0, {0.6f, 24.0f, 7.0f}, {1, -0.4f, 0.1f}); foot(0, {3.6f * n, 2.2f, 0.4f}, {0.2f, 0, 1}, -30, 22); foot(1, {-4.2f * n, 3.6f, 0.6f}, {-0.6f, 0, 1}, -30, -24); p.spin = -8; leave(p, 1, {-13.4f, 1.3f, 6.0f}, {-0.10f, 0.01f, -1}); p.hatAt = {14.5f, 0, -4}; p.hatTurn = 40; break; // on his back, a hand on the chest, the sword just out of reach
    case MAGE: p.roll = 62; p.plean = 6; p.clean = 12; p.hpitch = 10; hand(p, 0, {5.4f, 22.0f, 10.0f}, {0.6f, -0.7f, 0.2f}); hand(p, 1, {-4.6f, 23.0f, 10.4f}, {-0.6f, -0.6f, 0.2f}); foot(0, {2.6f, 4.0f, -3.4f}, {0.2f, 0.1f, 1}, -40, 0); foot(1, {-2.6f, 2.2f, -1.0f}, {-0.1f, 0.1f, 1}, -40, 0); p.spin = 10; leave(p, 1, {13.0f, 1.6f, -3.0f}, {-0.06f, 0.01f, 1}); p.hatAt = {-14.0f, 0, -4}; p.hatTurn = -30; break; // curled up on one side
    case ARCHER: p.tilt = 90; p.hpitch = -20; p.hyaw = 62; arm(0, 128, 6, 30); arm(1, 30, -4, 62); foot(0, {3.4f * n, 2.4f, -0.6f}, {0.1f, 0, 1}, -56, 14); foot(1, {-5.6f * n, 6.4f, -0.8f}, {-1, 0.2f, 0.3f}, -56, -24); p.spin = 6; leave(p, 0, {11.0f, 1.3f, 0.6f}, {-0.05f, 0, 1}); p.hatAt = {-14.5f, 0, 4}; p.hatTurn = 160; break; // on the face, one arm stretched out after the bow
    case PRIEST: p.hpitch = 13; p.hyaw = -6; hand(p, 0, {2.4f, 23.4f, 7.0f}, {1, -0.4f, 0.1f}); hand(p, 1, {-2.4f, 22.6f, 7.0f}, {-1, -0.4f, 0.1f}); foot(0, {2.2f, 2.2f, 0.4f}, {0.1f, 0, 1}, -34, 10); foot(1, {-2.2f, 2.2f, 0.4f}, {-0.1f, 0, 1}, -34, -10); leave(p, 1, {-12.0f, 1.7f, 5.5f}, {0.02f, 0.01f, -1}); p.hatAt = {13.0f, 0, -3}; p.hatTurn = -25; break; // at peace, hands folded
    case ASSASSIN: p.roll = -64; p.plean = 4; p.clean = 6; p.hpitch = 6; arm(1, 128, 24, 12); hand(p, 0, {3.4f, 18.6f, 9.4f}, {0.8f, -0.5f, 0.1f}); foot(0, {3.2f, 6.4f, 3.6f}, {0.2f, 0.3f, 1}, -26, 0); foot(1, {-3.0f, 2.4f, -4.0f}, {-0.1f, 0, 1}, -40, 0); p.spin = -12; leave(p, 1, {-11.4f, 1.2f, -3.4f}, {-0.34f, 0.01f, -0.8f}); leave(p, 0, {-12.0f, 1.2f, 7.0f}, {0.30f, 0.01f, 0.9f}); p.hatAt = {14.5f, 0, -4}; p.hatTurn = 30; break; // on the side as if still running
    case MERCHANT: p.tilt = 90; p.hpitch = -21; p.hyaw = -58; arm(0, 98, 4, 26); arm(1, 104, 4, 20); foot(0, {6.0f * n, 3.0f, -0.4f}, {0.8f, 0, 1}, -56, 26); foot(1, {-6.4f * n, 3.2f, -0.4f}, {-0.8f, 0, 1}, -56, -26); p.spin = -6; p.toy = -1; leave(p, 1, {-13.5f, 1.2f, -6.5f}, {0.10f, 0.24f, 1}); leave(p, 0, {-13.5f, 1.2f, -6.5f}, {0, 1, 0}); p.hatAt = {14.0f, 0, 4}; p.hatTurn = 200; break; // flat on the face, the pack on top, coins everywhere
    default: p.hpitch = 12; p.hyaw = 26; arm(0, 118, -4, 40); arm(1, 64, -6, 30); foot(0, {4.6f * n, 5.0f, 0.8f}, {1, 0.1f, 0.5f}, -30, 26); foot(1, {-4.4f * n, 2.3f, 0.4f}, {-0.2f, 0, 1}, -30, -24); p.spin = 8; p.laid = 0; p.hatAt = {-14.0f, 0, -4}; p.hatTurn = 20; } // the beginner: all fours in the air, on the back
  p.slide = {0, 0, job == PRIEST ? 6.0f : p.tilt < 0 ? 4.4f : -4.4f}; /* so that neither head nor feet reach the edge of the picture */ p.closed = true; p.scarfAmp = 0.15f; return p; }
/** seven pictures: hit, the knees give, down */
static Pose die(int job, float t, bool girl) { static const float U[7] = {0, 0.14f, 0.36f, 0.68f, 0.92f, 1, 1}, W[7] = {0, 0.05f, 0.24f, 0.60f, 0.92f, 1, 1}, DROP[7] = {-1.6f, -5.0f, -7.6f, -4.6f, -1.2f, 0, 0}, HOP[7] = {0, 0, 0, 0, 0.2f, 1.3f, 0}, HAT[7] = {0, 0, 0.14f, 0.5f, 0.86f, 1, 1}, ARM[7] = {0, 0.1f, 0.5f, 0.85f, 1, 1, 1};
  const int f = std::min(6, (int)(t * 6 + 0.5f)); const bool face = limp(job, girl).tilt > 0; Pose a = hurtPose(0.3f); if (face) { a.plean = 14; a.clean = 16; a.hpitch = 14; a.pelvis = {0, -2.2f, -1.6f}; for (int i = 0; i < 2; i++) hand(a, i, {i ? -2.6f : 2.6f, 20.0f, 6.0f}, {i ? -1.f : 1.f, -0.2f, -0.4f}); }
  a.sword = a.off = 1; a.swordDir = norm({-0.5f, 0.7f, 0.4f}); a.offDir = norm({0.5f, 0.7f, 0.4f}); if (job == NOVICE) a.sword = a.off = 0; Pose b = limp(job, girl); const float arm = b.laid * ARM[f], coins = b.toy; Pose p = down(a, b, U[f]);
  p.tilt = b.tilt * W[f]; p.roll = b.roll * W[f]; p.spin = b.spin * W[f]; p.lift = HOP[f]; p.slide = b.slide * W[f]; p.pelvis = p.pelvis + V{0, DROP[f], 0}; for (int i = 0; i < 2; i++) if (p.arm[i].ik) p.arm[i].target = p.arm[i].target + V{0, DROP[f], 0}; p.laid = arm; p.hatOff = HAT[f]; p.toy = f >= 4 ? coins : 0; p.closed = f > 0; p.floor = false; p.grip = 0;
  const V g = laying(p).inv({0, -1, 0}); p.scarfDir = norm(mix(V{0, 0.1f, face ? -0.9f : 0.9f} * (1 - W[f]), g, 0.3f + 0.7f * W[f])); p.scarfAmp = mixf(1.0f, 0.12f, W[f]); p.scarfPhase = p.hairPhase = f == 6 ? 5 / 7.f : f / 7.f; p.hairBack = f == 6 ? 0 : (face ? 0.4f : -0.5f) * (1 - W[f]); p.hairLift = f == 5 ? 0.3f : 0; return p; }

/** how far a shape reaches from its middle in the direction u */
static float reach(const Prim& p, V u) { const M& m = p.m; const V h = p.half; const float x = dot(m.x, u), y = dot(m.y, u), z = dot(m.z, u); switch (p.type) { case ELLIPSOID: return sqrtf(x * x * h.x * h.x + y * y * h.y * h.y + z * z * h.z * h.z); case BOX: return fabsf(x) * h.x + fabsf(y) * h.y + fabsf(z) * h.z + p.ra; case TORUS: return p.ra * sqrtf(std::max(0.f, 1 - y * y)) + p.rb; default: return p.ra; } }
static float depth(const Prim& p) { return reach(p, {0, -1, 0}); }
/** nothing small stays under the ground: cloth, hair, hands and feet come to lie on it. What is bigger is simply hidden there */
static void press(Model& m, size_t a, size_t b) { for (size_t i = a; i < b; i++) { Prim& p = m.p[i]; if (p.type == ROUNDCONE) { p.a.y = std::max(p.a.y, p.ra * 0.92f); p.b.y = std::max(p.b.y, p.rb * 0.92f); } else if (p.type == TRIANGLE) { V v[3] = {p.a + p.m.x, p.a + p.m.y, p.a + p.m.z}; for (V& w : v) w.y = std::max(w.y, p.ra); const V o = (v[0] + v[1] + v[2]) * (1 / 3.f); p.a = o; p.m = {v[0] - o, v[1] - o, v[2] - o}; } else { if (p.a.y > 40) p.a.y = 0; /* a coin finds the ground from wherever it is */ const float d = depth(p); if (d < 4.5f) p.a.y = std::max(p.a.y, d * 0.95f); } } }
/** lays the finished figure down: the first n shapes and all its joints. The lowest bone touches the ground */
static void lie(Rig& r, size_t n) { const Pose& q = r.q; if (q.tilt == 0) return; const M R = laying(q); const V o{0, 19, 0}; float low = 1e9f; auto touch = [&](V v, float rad) { low = std::min(low, (R * (v - o)).y - rad); };
  touch(r.P, 3.3f); touch(r.C, 3.6f); touch(r.H, 6.0f); for (int i = 0; i < 2; i++) { touch(r.hip[i], 2.8f); touch(r.kn[i], 2.3f); touch(r.ank[i], 2.0f); touch(r.S[i], 1.8f); } auto tr = [&](V v) { return R * (v - o) + V{q.slide.x, q.lift - low, q.slide.z}; };
  Model& m = r.m; for (size_t i = 0; i < n; i++) { Prim& p = m.p[i]; p.a = tr(p.a); if (p.type == ROUNDCONE) p.b = tr(p.b); else p.m = mul(R, p.m); } press(m, 0, n); for (auto& k : m.marks) { k.p = tr(k.p); k.n = R * k.n; }
  m.headP = tr(m.headP); m.headM = mul(R, m.headM); m.chestP = tr(m.chestP); m.chestM = mul(R, m.chestM); r.P = tr(r.P); r.C = tr(r.C); r.N = tr(r.N); r.H = tr(r.H); r.mid = tr(r.mid); r.Rp = mul(R, r.Rp); r.Rc = mul(R, r.Rc); r.Rh = mul(R, r.Rh);
  for (int i = 0; i < 2; i++) for (V* v : {&r.hip[i], &r.kn[i], &r.ank[i], &r.S[i], &r.E[i], &r.W[i], &r.palm[i]}) *v = tr(*v); for (int i = 0; i < 2; i++) r.hd[i] = R * r.hd[i]; }
/** the weapon leaves the hand, w = how far. Call it before the weapon is drawn */
static void drop(Rig& r) { Pose& q = r.q; const float w = q.laid; if (w <= 0) return; const M R = q.tilt != 0 ? laying(q) : M{{1, 0, 0}, {0, 1, 0}, {0, 0, 1}}; q.stow = 0; q.grip = 0; q.sword = q.off = 1;
  for (int i = 0; i < 2; i++) { V& d = i ? q.swordDir : q.offDir; if (dot(q.layDir[i], q.layDir[i]) == 0) { q.lay[i] = q.lay[1 - i]; q.layDir[i] = q.layDir[1 - i]; } d = norm(mix(R * norm(d), q.layDir[i], w)); r.palm[i] = mix(r.palm[i], q.lay[i], w); r.hd[i] = norm(mix(r.hd[i], norm(cross(V{0, 1, 0}, fabsf(d.y) > 0.9f ? V{1, 0, 0} : d)), w)); } q.arm[0].ik = false; }
/** the hat flies off the head and comes down beside it: puts the frame of the head where the hat is */
static void doff(Rig& r) { const Pose& q = r.q; const float w = q.hatOff; const M T = mul(rotY(rad(q.hatTurn)), rotX(rad(q.hatLean))); const V y = norm(mix(r.Rh.y, T.y, w)), z0 = mix(r.Rh.z, T.z, w), z = norm(z0 - y * dot(z0, y)); r.Rh = {cross(y, z), y, z}; r.H = mix(r.H, V{q.hatAt.x, 6, q.hatAt.z}, w) + V{0, 34 * w * (1 - w), 0}; r.Rc = r.Rp = r.Rh; r.N = r.H - r.Rh * V{0, 7.6f, 0.7f}; r.C = r.N - r.Rc * V{0, 5.2f, 0}; r.P = r.C - r.Rc * V{0, 7.6f, 0}; r.wind = norm(V{0, -1, 0} + r.Rh.z * -0.5f); }
/** nothing comes so near to one of the eight cameras that the edge of the picture would cut it */
static void keep(Model& m, size_t from) {
  for (int d = 0; d < 8; d++) { const float yaw = d * PI / 4; const V to{-sinf(yaw), 0, cosf(yaw)}, u = to * sinf(CAM_PITCH) + V{0, -cosf(CAM_PITCH), 0}; float most = -1e9f; for (size_t i = from; i < m.p.size(); i++) { const Prim& p = m.p[i]; most = std::max(most, p.type == ROUNDCONE ? std::max(dot(p.a, u) + p.ra, dot(p.b, u) + p.rb) : p.type == TRIANGLE ? dot(p.a, u) + p.ra : dot(p.a, u) + reach(p, u)); }
    if (most > 9.8f) { const V by = to * ((9.8f - most) / sinf(CAM_PITCH)); for (size_t i = from; i < m.p.size(); i++) { m.p[i].a = m.p[i].a + by; m.p[i].b = m.p[i].b + by; } for (auto& k : m.marks) k.p = k.p + by; m.headP = m.headP + by; m.chestP = m.chestP + by; } } }
/** and lets it come to rest on the ground */
static void land(Rig& r, size_t from) { Model& m = r.m; float low = 1e9f; for (int soft = 0; soft < 2 && low > 1e8f; soft++) for (size_t i = from; i < m.p.size(); i++) { const Prim& p = m.p[i]; if (p.type == ROUNDCONE) { if (soft || std::max(p.ra, p.rb) > 3) low = std::min(low, std::min(p.a.y - p.ra, p.b.y - p.rb)); } else if (p.type != TRIANGLE) low = std::min(low, p.a.y - depth(p)); }
  const float up = r.q.hatOff >= 1 ? r.q.lift - low : std::max(0.f, -low); for (size_t i = from; i < m.p.size(); i++) { m.p[i].a.y += up; m.p[i].b.y += up; } for (auto& k : m.marks) k.p.y += up; press(m, from, m.p.size()); keep(m, from); }
}
