// The five heroes to try out (bake_hero.cpp, bake_classes.cpp) sit and fall like everybody else. Their sheets are older than this
// folder: this writes only the new moves, and pack_sprites.py --add puts them behind the ones that are there.
#pragma once
namespace trial {
static int look(int job) { return job == MAGE ? cl::MAGE : job == ARCHER ? cl::ARCHER : job == PRIEST ? cl::PRIEST : cl::ASSASSIN; }
static Model figure(int job, const Pose& q) { return job == KNIGHT ? buildHero(q) : cl::buildClass(q, look(job)); }
static Pose stand(int job) { const Pose p = idlePose(0, false); return job == KNIGHT ? p : cl::carry(p, look(job), 'i'); }
/** the body, laid down if it falls, and the weapon in the hand or wherever it was left */
static Model model(int job, const Pose& q) {
  Rig r = rig(q, false); const Model a = figure(job, q); vector<Prim> body, arm; for (size_t i = 0; i < a.p.size(); i++) (i >= a.arm0 && i < a.arm1 ? arm : body).push_back(a.p[i]);
  r.m = a; r.m.floor = true; r.m.p = body; if (q.laid <= 0) { r.m.p.insert(r.m.p.end(), arm.begin(), arm.end()); sits::lie(r, r.m.p.size()); sits::keep(r.m, 0); return r.m; }
  sits::lie(r, body.size()); sits::drop(r); Pose h = q; h.laid = 1; h.swordDir = r.q.swordDir; h.offDir = r.q.offDir; h.stow = h.grip = 0; h.sword = h.off = 1; h.draw = -1; h.tilt = 0; for (int i = 0; i < 2; i++) h.lay[i] = r.palm[i];
  const Model w = figure(job, h); const size_t n = r.m.p.size(); r.m.p.insert(r.m.p.end(), w.p.begin() + w.arm0, w.p.begin() + w.arm1); if (q.tilt != 0) { sits::press(r.m, n, r.m.p.size()); sits::keep(r.m, 0); } return r.m; }
static int bake(const std::string& out) { static const float DOWN[4] = {0.30f, 0.62f, 0.88f, 1}; struct Act { const char* name; int frames; float fps; bool loop; }; static const Act A[3] = {{"sit", 4, 13, false}, {"rest", 8, 5, true}, {"die", 7, 11, false}}; const int W = 80, H = 80, cols = 32;
  for (auto [name, job] : {std::pair<const char*, int>{"hero", KNIGHT}, {"mage", MAGE}, {"archer", ARCHER}, {"priest", PRIEST}, {"assassin", ASSASSIN}}) { Img sheet(cols * W, 19 * 8 / cols * H + H); std::string js = "{\"fw\":80,\"fh\":80,\"base\":68,\"cols\":32,\"anims\":{"; vector<Model> M; int start = 0;
    for (const Act& a : A) { char b[160]; snprintf(b, 160, "%s\"%s\":{\"start\":%d,\"frames\":%d,\"fps\":%g,\"loop\":%s}", start ? "," : "", a.name, start, a.frames, a.fps, a.loop ? "true" : "false"); js += b; start += a.frames;
      for (int f = 0; f < a.frames; f++) { const float t = a.loop ? (float)f / a.frames : (float)f / (a.frames - 1); M.push_back(model(job, a.name[0] == 'd' ? sits::die(job, t, false) : a.name[0] == 'r' ? sits::REST[job](t, false, false) : sits::down(stand(job), sits::REST[job](0, false, false), DOWN[f]))); } }
    std::atomic<int> n{0}; vector<std::thread> th; for (unsigned i = 0; i < std::max(1u, std::thread::hardware_concurrency()); i++) th.emplace_back([&] { for (int j; (j = n++) < start * 8;) renderFrame(M[j / 8], j % 8 * PI / 4, sheet, j % cols * W, j / cols * H, W, H, 68); }); for (auto& t : th) t.join();
    writePAM(out + "/" + name + ".pam", sheet); FILE* o = fopen((out + "/" + name + ".json").c_str(), "w"); fputs((js + "}}").c_str(), o); fclose(o); printf("%s: %d frames\n", name, start * 8); fflush(stdout); } return 0; }
}
