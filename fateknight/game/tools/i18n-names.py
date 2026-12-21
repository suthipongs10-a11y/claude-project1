"""Save an answer given as one ';'-joined line of names (index order).
A source of the form 'Thai|English' gets the name in both parts.  usage: i18n-names.py <jobfile> <id> < names.txt"""
import json, sys
job, tid = sys.argv[1], sys.argv[2]
item = next(x for x in json.load(open(job, encoding='utf8')) if x['id'] == tid)
src = {}
for line in item['prompt'].split('\n'):
    if line.startswith('## ') or '\t' not in line: continue
    i, t = line.split('\t', 1); src[int(i)] = t
names = sys.stdin.read().strip().split(';')
assert len(names) == len(src), (len(names), len(src))
out = {}
for i, n in enumerate(names):
    parts = src[i].count('|')
    out[str(i)] = '|'.join([n] * (parts + 1)) if parts == 1 and '|' not in n else n
json.dump(out, open(f'i18n/answers/{tid}.json', 'w', encoding='utf8'), ensure_ascii=False)
