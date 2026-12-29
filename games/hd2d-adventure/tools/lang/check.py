"""Checks the translated files and packs them.
   python check.py            checks every file in out/ against in/
   python check.py --zip      the same, and packs every file without errors into translated.zip
Needs nothing but Python 3."""
import json, os, re, sys, zipfile, collections
ROOT = os.path.dirname(os.path.abspath(__file__)); IN, OUT = os.path.join(ROOT, 'in'), os.path.join(ROOT, 'out')
THAI = re.compile('[\u0e00-\u0e7f]'); HAN = re.compile('[\u3400-\u9fff]'); HOLE = re.compile(r'\{[^{}]*\}'); NUM = re.compile(r'\d+(?:\.\d+)?')
TRADITIONAL = set('這個們來時會說國對開關體龍劍戰鬥擊傷護寶銀錢買賣裝備屬級經驗點數圖隊員務組織遊戲選擇聲響靈獸島嶼樹葉鳥魚蟲風雲電氣熱溫師強療獲從後與為無')
bad = warn = done = total = 0; missing = []; good = []; names = {}; NAME = {'monster', 'item', 'skill', 'monster skill', 'pet skill', 'place', 'person', 'quest', 'title'}
if not os.path.isdir(OUT): os.makedirs(OUT)
def say(kind, f, i, text): print(f'{kind}  {f}  {i}  {text}')
for f in sorted(os.listdir(IN)):
    if not f.endswith('.json'): continue
    src = json.load(open(os.path.join(IN, f), encoding='utf-8')); items = {q['id']: q for q in src['items']}; total += len(items); p = os.path.join(OUT, f)
    if not os.path.exists(p): missing.append(f); continue
    was = bad
    try: got = json.load(open(p, encoding='utf-8-sig'), object_pairs_hook=lambda L: L if len({k for k, _ in L}) != len(L) else dict(L))
    except Exception as e: say('ERROR', f, '-', f'not valid JSON: {e}'); bad += 1; continue
    if not isinstance(got, dict): say('ERROR', f, '-', 'an id stands there twice, or the file is not one object'); bad += 1; continue
    for i in items:
        if i not in got: say('ERROR', f, i, 'missing'); bad += 1
    for i, t in got.items():
        if i not in items: say('ERROR', f, i, 'this id does not belong here'); bad += 1; continue
        q = items[i]; done += 1
        if not isinstance(t, dict) or set(t) != {'en', 'zh'} or not all(isinstance(t[k], str) and t[k].strip() for k in t): say('ERROR', f, i, 'must be {"en": "...", "zh": "..."}, both filled'); bad += 1; continue
        for k in ('en', 'zh'):
            v = t[k]
            if THAI.search(v): say('ERROR', f, i, f'{k}: Thai letters left: {v}'); bad += 1
            a, b = collections.Counter(HOLE.findall(q['th'])), collections.Counter(HOLE.findall(v))
            if a != b: say('ERROR', f, i, f'{k}: placeholders differ, wanted {sorted(a.elements())}, got {sorted(b.elements())}'); bad += 1
            if q['th'].count('\n') != v.count('\n'): say('ERROR', f, i, f'{k}: line breaks differ'); bad += 1
            if re.findall(r'</?\w+>', q['th']) != re.findall(r'</?\w+>', v): say('ERROR', f, i, f'{k}: tags differ'); bad += 1
            lost = set(NUM.findall(HOLE.sub('', q['th']))) - set(NUM.findall(HOLE.sub('', v))) - {'1', '2'}
            if lost: say('look ', f, i, f'{k}: number {sorted(lost)} not found: {v}'); warn += 1
        if HAN.search(t['en']): say('ERROR', f, i, f"en: Chinese inside: {t['en']}"); bad += 1
        if not HAN.search(t['zh']) and re.sub(r'[^ก-๛]', '', q['th']): say('look ', f, i, f"zh: no Chinese in it: {t['zh']}"); warn += 1
        if set(t['zh']) & TRADITIONAL: say('ERROR', f, i, f"zh: traditional characters {''.join(sorted(set(t['zh']) & TRADITIONAL))}, use simplified"); bad += 1
        for w, b in src['fixed_terms'].items():
            if len(w) >= 7 and w in q['th'] and 'note' not in b:
                for k in ('en', 'zh'):
                    if b[k].lower().rstrip('s') not in t[k].lower(): say('look ', f, i, f'{k}: fixed term {w} = {b[k]} not found: {t[k]}'); warn += 1
        if q.get('is') in NAME:
            for k in ('en', 'zh'):
                o = names.setdefault((k, t[k].strip().lower()), (f, i, q['th']))
                if o[1] != i: say('look ', f, i, f"{k}: {t[k]} is already the name of {o[1]} ({o[2]}), this one is {q['th']}"); warn += 1
        if len(t['en']) > q.get('max_en', 9999): say('look ', f, i, f"en: {len(t['en'])} letters, room for about {q['max_en']}: {t['en']}"); warn += 1
    if bad == was: good.append(f)
for f in sorted(os.listdir(OUT)):
    if f.endswith('.json') and not os.path.exists(os.path.join(IN, f)): say('ERROR', f, '-', 'no input file has this name, rename or delete it'); bad += 1
print(f'\n{done} of {total} texts, {bad} errors, {warn} to look at')
if missing: print('Files still to do:', ', '.join(missing))
if '--zip' in sys.argv:
    z = os.path.join(ROOT, 'translated.zip')
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as Z:
        for f in good: Z.write(os.path.join(OUT, f), 'out/' + f)
    print(f'Packed {len(good)} files: {z}')
    if bad: print('Files with errors are NOT in it. Repair them and pack again.')
