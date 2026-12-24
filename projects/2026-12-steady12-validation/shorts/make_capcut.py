#!/usr/bin/env python3
"""สร้างไฟล์ CapCut + shotlist.md จาก segments.json และเวลาเสียงจริง (timing.json)

  python make_capcut.py clip-04              หลัง gen เสียงแล้ว
  python make_capcut.py clip-04 --estimate   ยังไม่มีเสียง ใช้เวลาประมาณ (อัปเดตแค่ shotlist.md)

ได้ capcut-shotlist.json, capcut-captions.json, subtitles.srt และ shotlist.md ในโฟลเดอร์คลิป
ช็อตที่มีคลิปสต็อก: วางไฟล์ใน <clip>/footage/ ตามชื่อในตาราง ถ้าไม่มีจะใช้การ์ดของเราแทน
"""
import json, re, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
GAP, END_HOLD, MAX_SHOT = 0.12, 1.5, 4.5


def probe(f):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(f)],
                       capture_output=True, text=True)
    return float(r.stdout.strip())


def srt_time(t):
    ms = round(t * 1000)
    return f"{ms//3600000:02d}:{ms//60000%60:02d}:{ms//1000%60:02d},{ms%1000:03d}"


def phrases(text, limit=34):
    """แบ่งประโยคเป็นซับสั้นๆ ตัดที่เครื่องหมายวรรคตอนก่อน แล้วค่อยแบ่งครึ่ง"""
    out = []
    for part in re.findall(r"(?:[^.,?!]|\.(?=\d))+[.,?!]*\s*", text):
        part = part.strip()
        if out and len(out[-1]) + len(part) + 1 <= limit and out[-1][-1] == ",":
            out[-1] += " " + part
            continue
        words = part.split()
        n = -(-len(part) // limit)
        while words:
            take, size = [], len(" ".join(words)) / n
            while words and (not take or len(" ".join(take + words[:1])) <= max(size + 4, 12)):
                take.append(words.pop(0))
            out.append(" ".join(take)); n = max(1, n - 1)
    return out


def plan(clip, estimate):
    """คืน (config, segments พร้อมเวลา, shots, captions, subs)"""
    d = HERE / clip
    cfg = json.loads((d / "segments.json").read_text(encoding="utf-8"))
    segs, shots, caps, subs, t = cfg["segments"], [], [], [], 0.0
    if estimate:
        durs = {s["id"]: round(len(s["text"]) / 13.0 / s.get("speed", 1) + 0.25, 2) for s in segs}
    else:
        tf = d / "timing.json"
        rows = json.loads(tf.read_text(encoding="utf-8")) if tf.exists() else []
        durs = {r["id"]: r["duration"] for r in rows if "duration" in r}
        missing = [s["id"] for s in segs if s["id"] not in durs]
        if missing:
            sys.exit(f"ยังไม่มีเสียงของ {', '.join(missing)} รัน: node pipeline.mjs {clip} gen")
    for i, s in enumerate(segs):
        last = i == len(segs) - 1
        dur = durs[s["id"]]
        s["start"], s["dur"] = t, dur
        slot = dur + (END_HOLD if last else GAP)
        shares = [x.get("share", 1) for x in s["shots"]]
        at = t
        for k, x in enumerate(s["shots"]):
            end = t + slot if k == len(s["shots"]) - 1 else round(at + slot * shares[k] / sum(shares), 2)
            foot = d / "footage" / x.get("footage", "-")
            stock = "footage" in x and foot.exists()
            f = foot if stock else HERE / "assets" / x["asset"]
            if not f.exists():
                sys.exit(f"ไม่พบ {f}")
            src = x.get("source_start", 0) if stock else 0
            if f.suffix == ".mp4" and probe(f) < src + end - at:
                sys.exit(f"{f.name} สั้นกว่าช็อต ({end - at:.1f}s) หาคลิปที่ยาวกว่านี้")
            shots.append({"file": f.as_posix(), "duration": round(end - at, 3), "source_start": src, "scale": 1.0,
                          "seg": s["id"], "at": at, "spec": x, "stock": stock})
            if stock:
                pos = s["text"].lower().index(x["caption_on"].lower()) / len(s["text"])
                c0 = max(at, t + dur * pos)
                caps.append({"text": x["caption"], "start": round(c0, 2), "duration": round(min(1.4, end - c0), 2)})
            at = end
        line = s.get("subtitle", s["text"])  # subtitle = แบบตัวเลข อ่านง่ายกว่าคำพากย์
        total, done = len(line), 0
        for p in phrases(line):
            a = t + dur * done / total; done += len(p) + 1
            subs.append((a, t + dur * min(1, done / total), p))
        t = round(t + slot, 3)
    # toolkit จะเว้นช่องดำ 0.12s ถ้าจำนวนช็อตเท่ากับจำนวนเสียง จึงแบ่งช็อตท้ายที่เป็นภาพนิ่งให้จำนวนไม่เท่ากัน
    if len(shots) == len(segs):
        x = shots[-1]; h = round(x["duration"] / 2, 3)
        shots[-1:] = [{**x, "duration": h}, {**x, "duration": round(x["duration"] - h, 3), "at": x["at"] + h,
                                              "source_start": x["source_start"] + (h if x["file"].endswith(".mp4") else 0)}]
    return cfg, segs, shots, caps, subs, t


def shotlist_md(clip, cfg, segs, shots, total, estimate):
    md = [f"# Shot List: {cfg['post']['title']}", "",
          f"ความยาว ~{total:.0f}s ({'ประมาณ รอเสียงจริง' if estimate else 'ตามเสียงจริง'}) | {len(segs)} ประโยค | สร้างจาก `segments.json` ด้วย `make_capcut.py` อย่าแก้ไฟล์นี้ตรงๆ", ""]
    if cfg.get("source"):
        md += [f"ตัวเลขทุกตัวมาจาก: {cfg['source']}", ""]
    md += ["| # | เริ่ม | ยาว | ประโยค | ภาพของเรา | คลิปสต็อก (ไม่บังคับ) |", "|---|---|---|---|---|---|"]
    prev = None
    for x in shots:
        s = next(q for q in segs if q["id"] == x["seg"]); sp = x["spec"]
        text = s["text"] if x["seg"] != prev else "〃"
        q = sp.get("find", "").replace(" ", "%20")
        stock = (f"`footage/{sp['footage']}` ค้น [{sp['find']}](https://www.pexels.com/search/videos/{q}/?orientation=portrait) + คำ **{sp['caption']}**"
                 if "footage" in sp else "")
        md.append(f"| {s['shot'] if x['seg'] != prev else ''} | {x['at']:.1f} | {x['duration']:.1f} | {text} | `{sp['asset']}` | {stock} |")
        prev = x["seg"]
    p = cfg["post"]
    md += ["", "## ข้อมูลโพสต์", f"**Title:** {p['title']}", "", "**Description:**", "```", p["description"], "```", "", f"**คอมเมนต์ปักหมุด:** {p['pinned']}", ""]
    return "\n".join(md)


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args or not (HERE / args[0] / "segments.json").exists():
        sys.exit(__doc__)
    clip, est = args[0], "--estimate" in sys.argv
    cfg, segs, shots, caps, subs, total = plan(clip, est)
    d = HERE / clip
    (d / "shotlist.md").write_text(shotlist_md(clip, cfg, segs, shots, total, est), encoding="utf-8")
    if not est:
        dump = lambda name, v: (d / name).write_text(json.dumps(v, ensure_ascii=False, indent=2), encoding="utf-8")
        dump("capcut-shotlist.json", {
            "audio": [{"file": (d / "audio" / (s["id"] + ".mp3")).as_posix(), "duration": s["dur"], "gap": GAP} for s in segs],
            "shots": [{k: x[k] for k in ("file", "duration", "source_start", "scale")} for x in shots]})
        dump("capcut-captions.json", caps)
        (d / "subtitles.srt").write_text("\n".join(
            f"{i}\n{srt_time(a)} --> {srt_time(b)}\n{p}\n" for i, (a, b, p) in enumerate(subs, 1)), encoding="utf-8")
    print(f"{clip}: {total:.1f}s, {len(segs)} เสียง, {len(shots)} ช็อต, คลิปสต็อก {sum(x['stock'] for x in shots)}")
    for x in shots:
        if x["duration"] > MAX_SHOT:
            print(f"  ช็อตยาว {x['duration']:.1f}s: {x['spec']['asset']} ({x['seg']})")


if __name__ == "__main__":
    main()
