"""ตอนที่พักไว้ยังไม่ขึ้นลิงก์: release.json {"last":เลขตอนสุดท้ายที่ปล่อยแล้ว,"at":คอมมิตที่ปล่อยครั้งล่าสุด}
staged(src,out) คืนโฟลเดอร์ต้นฉบับที่ตัดตอนหลัง last ออก: ไฟล์ caseN/lifeN ภาพที่เพิ่มหลังคอมมิต at และบรรทัด COVER ของตอนนั้น แล้วสร้าง episodes.js ใหม่
ไม่มีตอนพักไว้ = คืน src เดิม · ปล่อยตอนใหม่: แก้ last แล้วแก้ at เป็นคอมมิตที่ปล่อย · ดูว่าอะไรถูกพัก: python3 release.py"""
import json, os, re, shutil, subprocess, sys
def held(src):
    r = json.load(open(os.path.join(src, 'release.json'))); L = r['last']
    code = [f for f in os.listdir(src) if (m := re.fullmatch(r'(?:case|life)(\d+)\.js', f)) and int(m.group(1)) > L]
    if not code: return L, []
    g = lambda *a: subprocess.run(['git', '-C', src, *a], capture_output=True, text=True, check=True).stdout.split('\n')
    new = g('diff', '--name-only', '--relative', '--diff-filter=A', r['at'], '--', 'img', 'bg') + g('ls-files', '-o', '--exclude-standard', '--', 'img', 'bg')
    og = os.path.join(src, 'og')  # ภาพตอนแชร์ลิงก์ของตอนที่ยังพัก
    code += ['og/' + f for f in (os.listdir(og) if os.path.isdir(og) else []) if (m := re.fullmatch(r's(\d+)\.jpg', f)) and int(m.group(1)) > L]
    return L, code + [f for f in new if f and not re.fullmatch(r'bg/cover\d+\.png', f)]
def staged(src, out):
    L, h = held(src)
    if not h: return src
    d = os.path.join(out, 'src'); shutil.rmtree(d, ignore_errors=True)
    shutil.copytree(src, d, ignore=shutil.ignore_patterns('art', 'wip', '__pycache__', '*.md'))
    for f in h:
        p = os.path.join(d, f)
        if os.path.exists(p): os.remove(p)
    p = os.path.join(d, 'game.js'); t = open(p, encoding='utf-8').read(); i, j = t.index('COVER={'), t.index('CROWS={')
    c = re.sub(r"\bs(\d+):\[\d,\d+(?:,'[^']*')+\],?", lambda m: m.group(0) if int(m.group(1)) <= L else '', t[i:j])
    # ซีซั่นที่ยังไม่มีตอนไหนขึ้นเลย: ตัดชื่อซีซั่น คำชวน แผ่นปก และบรรทัดของตอนใน index.html ด้วย
    sea = {m[1] for m in re.findall(r"\bs(\d+):\[(\d),", t[i:j]) if int(m[0]) > L} - {m[1] for m in re.findall(r"\bs(\d+):\[(\d),", c)}
    t = t[:i] + c + t[j:]
    for n in sea:
        t = re.sub(r",%s:'[^']*'(?=[,}])" % n, '', t, count=1); t = re.sub(r",%s:\['[^']*','[^']*'\]" % n, '', t, count=1); t = re.sub(r"(CROWS=\{[^}]*?),%s:\d" % n, r'\1', t)
        q = os.path.join(d, 'bg', 'cover%s.png' % n)
        if os.path.exists(q): os.remove(q)
    open(p, 'w', encoding='utf-8').write(t)
    q = os.path.join(d, 'index.html'); x = open(q, encoding='utf-8').read().split('\n')
    gone = lambda l: (m := re.match(r'(?:\.s2door)?\[data-ep=s(\d+)\]', l)) and int(m.group(1)) > L
    open(q, 'w', encoding='utf-8').write('\n'.join(l for l in x if not gone(l)))
    # แผ่นปกของซีซั่นที่ปล่อยแล้วบางตอน: ทาทับช่องของตอนที่ยังพักไว้
    al = re.findall(r"\bs(\d+):\[(\d),(\d+)", open(os.path.join(src, 'game.js'), encoding='utf-8').read()[i:j]); by = {}
    for e, n, k in al:
        if int(e) > L and n not in sea: by.setdefault(n, []).append(int(k))
    for n, ks in by.items():
        from PIL import Image
        q = os.path.join(d, 'bg', 'cover%s.png' % n); im = Image.open(q).convert('RGB'); w = im.width // 2; r = -(-sum(1 for x in al if x[1] == n) // 2); hh = im.height // r
        for k in ks: im.paste((10, 14, 18), (k % 2 * w, k // 2 * hh, (k % 2 + 1) * w, (k // 2 + 1) * hh))
        im.save(q, optimize=True)
    subprocess.run(['node', 'tests/manifest.js', '--write'], cwd=d, check=True, stdout=subprocess.DEVNULL)
    print('พักไว้ ไม่ขึ้นลิงก์', len(h), 'ไฟล์ (ปล่อยถึงตอนไฟล์ที่', L, ')'); return d
if __name__ == '__main__':
    print(held(os.path.dirname(os.path.abspath(__file__))))
