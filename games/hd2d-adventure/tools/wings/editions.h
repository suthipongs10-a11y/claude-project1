// The three pairs of the sets in the shop for diamonds: moon, dawn and dusk. The shapes of sakura, angel and seraph, in other colours and with more light. Nothing drops them (src/wares.js, cash).
#pragma once
namespace wings {
/** รุ่งอรุณ: the feathers of an angel in the first light, a second fan of golden quills behind them, pearls along the front and a star at the wrist */
static void dawn(Side& w) { const Flap& f = w.f; Bird b; b.tips = GOLD; const Arm a = bird(w, b); const float o = clampf(f.open, 0, 1);
  for (int i = 0; i < 6; i++) { const float u = i / 5.f; const V p = mix(a.end, a.wrist, u); const float deg = mixf(mixf(-70, a.hand + 16, o), mixf(-94, -66, o), powf(u, 0.9f)); w.feather({p.x, p.y, -3.2f - u * 0.6f}, deg, mixf(25.5f, 18, u) * mixf(0.86f, 1, o), 3.4f, GOLD, i & 1 ? 0.06f : -0.06f, -10 * o); }
  for (int k = 0; k < 9; k++) { const float u = k / 8.f; const V p = u < 0.3f ? mix(a.end, a.wrist, u / 0.3f) : u < 0.74f ? mix(a.wrist, a.elbow, (u - 0.3f) / 0.44f) : mix(a.elbow, V{1.5f, 0, 0}, (u - 0.74f) / 0.26f); w.ball(p + V{0, 0.4f, 1.5f}, k & 1 ? 0.9f : 1.25f, k & 1 ? SLIME : GOLD, 0.12f); }
  const V c = a.wrist + V{0, 0.4f, 2.6f}; for (int k = 0; k < 4; k++) { const float d = 45.f * k + 6 * sinf(f.ph * 2 * PI); const float l = k & 1 ? 2.4f : 4.2f; w.rod(c - way(d) * l, c + way(d) * l, 0.55f, 0.55f, SLIME, 0.2f); } w.ball(c + V{0, 0, 0.4f}, 1.5f, SLIME, 0.24f); }
static Enrol editions([] {
  palette("wing_moon", {{RAG, {0x34247c, 0x5844b0, 0x8470dc, 0xb0a0f8, 0xdcd0ff}}, {SCARF, {0x48389c, 0x7864d4, 0xa494f4, 0xccc0ff, 0xe8e2ff}}, {SKIN, {0x5c64b4, 0x90a0ec, 0xb8ccff, 0xdce8ff, 0xf4faff}}, {CREAM, {0x7c90d4, 0xb0ccf8, 0xdcf0ff, 0xf4fcff, 0xffffff}}, {GOLD, {0xb03c9c, 0xe868c0, 0xff9cd8, 0xffd4ec, 0xfff4c8}}, {LEATHER, {0x0e1028, 0x1a2040, 0x2c3860, 0x4c5c8c, 0x7c90bc}}, {HAIR, {0xa098f4, 0xc0c4ff, 0xdce4ff, 0xf2f6ff, 0xffffff}}}); SHINE["moon"] = {HAIR};
  palette("wing_dawn", {{CREAM, {0xcc8c98, 0xf4bcb0, 0xffe0d0, 0xfff6ec, 0xffffff}}, {GOLD, {0xc0502c, 0xf08838, 0xffbc50, 0xffe48c, 0xfffcd8}}, {SLIME, {0xe89030, 0xffc850, 0xfff090, 0xfffcd8, 0xffffff}}}); PAIRS.push_back({"dawn", dawn}); SHINE["dawn"] = {SLIME, GOLD};
  palette("wing_dusk", {{CREAM, {0x0e0a24, 0x201840, 0x362a68, 0x54449c, 0x8878d8}}, {GOLD, {0x5c1cac, 0x9438ec, 0xc470ff, 0xe4b4ff, 0xfaf0ff}}, {SKIN, {0x2c2054, 0x4a3680, 0x7054b4, 0x9c7ce4, 0xd0b8ff}}, {LEAF, {0xa42080, 0xe440ac, 0xff70d0, 0xffb4e8, 0xfff0fa}}}); SHINE["dusk"] = {GOLD, SKIN, LEAF};
  for (const Pair& q : std::vector<Pair>(PAIRS)) if (q.name == "sakura") PAIRS.push_back({"moon", q.side, q.both}); else if (q.name == "seraph") PAIRS.push_back({"dusk", q.side, q.both}); });
}
