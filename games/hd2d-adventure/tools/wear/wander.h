// The hat of the wanderer: a gift for the players of the closed beta. Nothing drops it and nobody sells it.
// Head coordinates as in costume.h: x = the left of the wearer, y = up, z = forward. It is a closed hat: the top of the hair is pressed flat under it.
// Materials: PLATE = black-navy lacquer (it has a gloss), HORN = its ribs (two tones, no gloss), DARK = the inside, GOLD = the cap, SLIME = the glowing edge (light itself), RAG = the ribbons.
#pragma once
namespace wander {
static const int N = 10;                                                                  // ribs
static const float PR[5] = {1.2f, 4.2f, 7.8f, 11.2f, 12.6f}, PY[5] = {11.4f, 7.4f, 4.0f, 1.6f, 0.7f};   // the curve of the roof from the cap to the edge: steep above, sweeping out below
struct Roof { M T; V b; float tall; V at(float g, float R, float y) const { return b + T * V{sinf(g) * R, y * tall, cosf(g) * R}; } V on(float g, int i, float o = 0) const { return at(g, PR[i], PY[i] + o); } };
/** a flat ribbon: two rows side by side, one in the light and one in the shadow; it waves with the wind, and ends in a swallow tail; once the hat is on the ground it lies close round the edge (keep in rest.h would push it onto the body) */
static void ribbon(Rig& r, V p, V lean, int n, float sl, float w, float ph, float lit) { Model& m = r.m; const float off = r.q.hatOff; sl *= (1 - 0.65f * off) * (0.70f + 0.30f * cosf(rad(r.q.flip))); /* head over heels they would leave the picture below */ V dir = norm(V{r.wind.x, std::min(r.wind.y, 0.3f), r.wind.z} + lean); if (off > 0) { dir = mix(dir, norm(r.Rh * V{ph > 0 ? 0.85f : -0.85f, 0, 0.55f}), off); dir = norm(V{dir.x, dir.y * (1 - off) - 0.1f, dir.z}); } const V side = norm(cross(dir, fabsf(dir.y) > 0.92f ? V{0, 0, 1} : V{0, 1, 0})), up = norm(cross(side, dir)); const float a = r.q.scarfPhase * 2 * PI + ph; V prev = side;
  for (int i = 0; i < n; i++) { const float u = (i + 1.f) / n, s = sinf(a - i * 0.95f) * (0.35f + 0.65f * u), c = cosf(a - i * 0.8f) * u; V nx = p + norm(dir + up * (s * 0.52f) + side * (c * 0.22f) + V{0, -0.12f * u, 0}) * sl; nx = r.rest(p, nx, w);
    const V e = norm(cross(norm(nx - p), up)) * (w * 0.55f); const float t = w * 0.62f, b = s * 0.10f; m.cone(p + prev, nx + e, t, t, RAG, 0, 0, lit + 0.10f + b); m.cone(p - prev, nx - e, t, t, RAG, 0, 0, lit - 0.10f + b);
    if (i == n - 1) { const V d = norm(nx - p); m.cone(nx + e, nx + e * 2.2f + d * 2.4f, t, 0.3f, RAG, 0, 0, lit + 0.14f); m.cone(nx - e, nx - e * 2.2f + d * 2.4f, t, 0.3f, RAG, 0, 0, lit - 0.06f); } prev = e; p = nx; } }

/** on the head: the frame of the head. Of a fallen wearer: so wide a hat does not find room beside him, it leans on him, its outer edge on the ground */
static M propped(const Rig& r) { const float a = rad(24 * r.q.hatOff); if (a <= 0) return r.Rh; const V o = norm(V{r.q.hatAt.x, 0, r.q.hatAt.z}), k{o.z, 0, -o.x}; auto t = [&](V v) { return v * cosf(a) + cross(k, v) * sinf(a) + k * (dot(k, v) * (1 - cosf(a))); }; return {t(r.Rh.x), t(r.Rh.y), t(r.Rh.z)}; }

/** the picture for the bag, drawn point by point: of so wide a hat its 30 x 30 points leave no clean ribs by themselves. 0-3 lacquer, r R ribs, g G y w gold, t T the edge of light, b d e ribbons; the line round it comes from the baker */
static const char* const TILE[30] = {
  "..............................",
  "..............................",
  "..............w...............",
  ".............wyG..............",
  ".............wyG..............",
  "............wyyGg.............",
  "............3R2211............",
  "...........3R32R1r0...........",
  "..........3R33R21r0r..........",
  ".........3R333R21r00r.........",
  "........3R333R221r00r0........",
  ".......3R3333R2211r00r0.......",
  "......3R3333y222G1r00r00......",
  ".....3R3333Ry222G1r000r00.....",
  "....3R33333Ryy2GG11r00r000....",
  "...tR33333R22yGG111r000r00t...",
  "...t333333R22222111r000r00t...",
  "...tt3333R222222111r0000rtt...",
  "....TTT33R2222221110r0tttd....",
  "......TTTTT222221TTTTTTdbb....",
  "..........TTTTTTTT.edb.edb....",
  "...................edb..edb...",
  "..................edb...edb...",
  "..................edb..edb....",
  ".................edb...edb....",
  ".................edb....edb...",
  "..................edb...e.b...",
  "..................e.b.........",
  "..............................",
  ".............................."};
static void tile(Rig& r) { Model& m = r.m; m.shine = ~0u; static const float L[5] = {0.12f, 0.35f, 0.58f, 0.82f, 1.05f}; static const struct { char c; int mat, lv; } K[] = {{'0', PLATE, 0}, {'1', PLATE, 1}, {'2', PLATE, 2}, {'3', PLATE, 3}, {'r', HORN, 2}, {'R', HORN, 3}, {'g', GOLD, 1}, {'G', GOLD, 2}, {'y', GOLD, 3}, {'w', GOLD, 4}, {'t', SLIME, 2}, {'T', SLIME, 3}, {'b', RAG, 1}, {'d', RAG, 2}, {'e', RAG, 3}};
  const M C = rotX(rad(-27)); /* the plane of the picture */ for (int y = 0; y < 30; y++) for (int x = 0, n; x < 30; x += n) { const char c = TILE[y][x]; n = 1; while (x + n < 30 && TILE[y][x + n] == c) n++; for (auto& k : K) if (k.c == c) m.box(r.H + C * V{x + n * 0.5f - 15, 14.5f - y, 0}, C, {n * 0.5f - 0.05f, 0.45f, 0.45f}, 0.05f, k.mat, 0, L[k.lv] - 0.82f); }
  for (int s = -1; s <= 1; s += 2) m.cone(r.H + C * V{s * 13.79f, s * 13.79f, 0}, r.H + C * V{s * 13.79f, s * 13.79f, 0.01f}, 0.01f, 0.01f, PLATE); } // too thin to be seen: they keep one point of the drawing one point of the picture

/** งอบจันทร์พเนจร: a wide cone of navy lacquer with fine ribs, an edge of light, a cap and a crescent of gold, two ribbons in the wind */
static void wanderer(Rig& r) { if (r.icon) return tile(r); Model& m = r.m; m.shine |= 1u << SLIME; const float over = 0.5f - 0.5f * cosf(rad(r.q.flip)); /* head over heels: a little lower and flatter, so that the picture holds its point */ const Roof h{mul(propped(r), mul(rotX(rad(-3)), rotZ(rad(-6)))), r.hp(0, 5.4f - 2.2f * over, -0.8f), 1 - 0.14f * over};
  // the roof: a flat panel between every two ribs, so that each has one tone; a dark hem. On every ridge a rib: a narrow flat strip and no rod, so it catches the light like the roof and stays one unbroken line
  auto quad = [&](V a, V b, V c, V d, float t, int mat, float bias) { m.tri(a, c, d, t, mat, bias); m.tri(a, d, b, t, mat, bias); };
  for (int i = 0; i < N; i++) { const float g = (i + 0.5f) * 2 * PI / N, k = g + 2 * PI / N; const V e = h.T * V{cosf(g), 0, -sinf(g)}; auto w = [&](int j) { return j ? 0.56f : 0.15f; };
    for (int j = 0; j < 4; j++) { quad(h.on(g, j), h.on(k, j), h.on(g, j + 1), h.on(k, j + 1), 0.5f, PLATE, j == 3 ? -0.80f : -0.58f); if (j < 3 && (j || i & 1)) { const V a = h.on(g, j, 0.5f), b = h.on(g, j + 1, 0.5f); quad(a - e * w(j), a + e * w(j), b - e * w(j + 1), b + e * w(j + 1), 0.3f, HORN, -0.18f); } } }
  // the edge: a line of light
  for (int i = 0; i < 28; i++) { const float g = i * PI / 14, k = g + PI / 14; m.cone(h.at(g, 12.9f, 0.5f), h.at(k, 12.9f, 0.5f), 0.72f, 0.72f, SLIME, 0, 0, 0); }
  // a crescent of gold on the front: every point of it lies on the roof, so that from the side only its edge is seen
  { const int n = 8; auto on = [&](int q) { const float g = PI + (q - n / 2) * 0.50f, x = sinf(g) * 2.9f, R = 7.3f - cosf(g) * 2.9f * 0.78f; int j = 0; while (j < 3 && PR[j + 1] < R) j++; return h.T * V{x, mixf(PY[j], PY[j + 1], (R - PR[j]) / (PR[j + 1] - PR[j])) * h.tall + 0.34f, R} + h.b; }; auto t = [](int q) { return 0.20f + 0.45f * sinf(PI * q / n); }; for (int i = 0; i < n; i++) m.cone(on(i), on(i + 1), t(i), t(i + 1), GOLD, 0, 0, 0.10f); }
  // the cap
  m.cone(h.at(0, 0, 10.2f), h.at(0, 0, 12.0f), 2.5f, 1.5f, GOLD, 0, 0, 0.05f); m.cone(h.at(0, 0, 12.6f), h.at(0, 0, 14.4f - 2.0f * over), 1.0f, 0.5f, GOLD, 0, 0, 0.16f);
  if (r.q.hatOff > 0) m.ell(h.at(0, 0, 1.2f), h.T, {11.0f, 0.8f, 11.0f}, DARK, 0, 0, -0.5f); // on the ground it stands on its edge, the ribbons lie beside it (land in rest.h)
  // the ribbons, from under the edge behind; without wind they hang further out, so that they are seen from the front too
  const float calm = clampf(-r.wind.y * 2 - 1, 0, 1) * (1 - r.q.hatOff);
  for (int s = -1; s <= 1; s += 2) ribbon(r, h.at(PI - s * 0.55f, 10.5f, 0.6f), r.Rc * V{-r.wind.x * calm + s * (0.85f + 0.45f * calm), -0.55f, -0.40f + 0.16f * calm}, 8, 2.9f, 1.6f, s * 0.9f * (1 - 0.8f * calm), 0.16f * calm); }

static Enlist beta([] {
  palette("hat_moonhat", {{DARK, {0x080a1c, 0x0b0e24, 0x10152f, 0x1a234c, 0x1a234c}}, {PLATE, {0x0a0d22, 0x121838, 0x1c2650, 0x2c3e78, 0x2c3e78}}, {HORN, {0x26366c, 0x26366c, 0x26366c, 0x466aae, 0x466aae}}, {GOLD, {0x6e3a12, 0xb8761c, 0xf0b636, 0xffe07a, 0xfffad8}}, {SLIME, {0x067a90, 0x0cb4b8, 0x2ce8d8, 0x8cfff0, 0xffffff}}, {RAG, {0x06404c, 0x0a6a70, 0x14988e, 0x34ccb0, 0x94f6d8}}});
  THINGS.insert(THINGS.end(), {{"hat_moonhat", wanderer, false, true}}); });
}
