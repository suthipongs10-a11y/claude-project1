// The three masks of the sets in the shop for diamonds: shapes of face.h in other colours, with something of their own. Nothing in the world drops them (src/wares.js, cash).
#pragma once
/** จิ้งจอกจันทรา: the fox in the colours of the moon, a crescent on its forehead, cords with little bells beside its cheeks */
static void kitsune(Rig& r) { fox(r); Model& m = r.m; for (int s = -1; s <= 1; s += 2) { r.chain(r.hp(s * 6.6f, 0.6f, 3.4f), 0.55f, 4, 2.0f, 0.8f, 0.6f, SLIME, s * 0.8f, 0, 0, s * 0.10f, GOLD); m.ell(r.hp(s * 6.6f, 1.0f, 3.8f), r.Rh, {1.3f, 1.3f, 1.3f}, GOLD, 0, 0, 0.12f); } m.torus(r.hp(0, 4.4f, 6.6f), mul(r.Rh, rotX(rad(72))), 1.7f, 0.65f, 0.62f, GOLD, 0, 0.16f); }
/** กุหลาบรุ่งอรุณ: a white rose with a blush, a second bud behind it and a drop of light in its heart */
static void whiterose(Rig& r) { rose(r); Model& m = r.m; const V c = r.hp(3.0f, -3.0f, 8.0f); m.ell(c, r.Rh, {1.5f, 1.4f, 1.5f}, RAG, 0, 0, 0.0f); m.ell(c + r.Rh * V{0.4f, 0.5f, 0.6f}, r.Rh, {0.8f, 0.7f, 0.7f}, SCARF, 0, 0, 0.12f); const V f = r.hp(6.0f, -3.2f, 7.4f) + r.Rh * V{1.6f, 0.7f, 0.2f}; m.ell(f + r.Rh * V{0.8f, 0.9f, 1.8f}, r.Rh, {0.75f, 0.75f, 0.6f}, GOLD, 0, 0, 0.2f); }
/** เงารัตติกาล: the cloth of a shadow, a hem of light along its upper edge and a second tail that flies longer */
static void kage(Rig& r) { ninja(r); Model& m = r.m; r.chain(r.hp(-0.8f, -2.6f, -7.6f), 0.8f, 5, 2.4f, 1.1f, 0.6f, DARK, -0.8f, 0, 0, -0.12f, SLIME); m.torus(r.hp(0, -2.4f, 1.6f), mul(r.Rh, rotX(rad(8))), 5.9f, 0.55f, 0.97f, SLIME, 0, 0.06f); const V c = r.hp(0, -4.8f, 7.2f); m.torus(c, mul(r.Rh, rotX(rad(76))), 1.4f, 0.5f, 0.66f, SLIME, 0, 0.16f); }
static Enlist editions([] {
  palette("mask_kitsune", {{CREAM, {0x6c70b4, 0xa8b0e4, 0xd8e0ff, 0xf4f8ff, 0xffffff}}, {SCARF, {0x3c2494, 0x6844d0, 0x9474f8, 0xbca4ff, 0xe8dcff}}, {DARK, {0x14122c, 0x201e44, 0x34305c, 0x545080, 0x8480b0}}, {GOLD, {0x9c6020, 0xd89c34, 0xffd060, 0xffeca0, 0xfffce0}}, {SLIME, {0x902878, 0xd050a8, 0xff80c8, 0xffb8e0, 0xffe8f4}}});
  palette("mouth_whiterose", {{SCARF, {0xb87084, 0xe8a8a8, 0xffe0cc, 0xfff8ee, 0xffffff}}, {RAG, {0xb04858, 0xe87870, 0xffa888, 0xffd0b0, 0xfff0dc}}, {GOLD, {0xc07c20, 0xf0b038, 0xffdc68, 0xfff4b0, 0xffffff}}, {LEAF, {0x1c5038, 0x2c7c48, 0x4cac58, 0x88d478, 0xccf4a8}}});
  palette("mouth_kage", {{DARK, {0x120a28, 0x221444, 0x382468, 0x583c94, 0x8c68cc}}, {SLIME, {0x9018a0, 0xd038d8, 0xff70f0, 0xffb0f8, 0xffecff}}});
  THINGS.insert(THINGS.end(), {{"mask_kitsune", kitsune, false, true}, {"mouth_whiterose", whiterose, false, true}, {"mouth_kage", kage, false, true}}); });
