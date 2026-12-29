import re,json,sys
from html.parser import HTMLParser
TH=re.compile('[\u0e00-\u0e7f]'); out=[]
class P(HTMLParser):
    def __init__(s): super().__init__(convert_charrefs=True); s.st=[]
    def handle_starttag(s,t,a):
        for k,v in a:
            if v and TH.search(v): out.append(dict(th=v,kind='attr '+k,tag=t,ctx=None))
        if s.st: s.st[-1][1].append(('<%s>'%t,))
        if t not in('meta','link','input','br','img','hr','source'): s.st.append([t,[]])
    def handle_endtag(s,t):
        while s.st:
            q=s.st.pop(); kids=q[1]; full=''.join(k if isinstance(k,str) else k[0] for k in kids).strip()
            for x in kids:
                if not isinstance(x,str): continue
                if TH.search(x) and q[0] not in('style','script'): out.append(dict(th=x,kind='text',tag=q[0],ctx=full if full!=x.strip() else None))
            if s.st: s.st[-1][1].append((full+'</%s>'%q[0],) if q[0] not in('style','script') else ('',))
            if q[0]==t: break
    def handle_data(s,d):
        if s.st: s.st[-1][1].append(d)
        if s.st and s.st[-1][0]=='style':
            for m in re.finditer(r'''content:\s*("([^"]*)"|'([^']*)')''',d):
                v=m.group(2) or m.group(3) or ''
                if TH.search(v): out.append(dict(th=v,kind='css',tag='style',ctx=None))
        if s.st and s.st[-1][0]=='script' and TH.search(d): print('SCRIPT has Thai',len(d),re.findall('[\u0e00-\u0e7f ]{3,}',d)[:5])
P0=P(); P0.feed(open('index.html',encoding='utf8').read()); P0.close()
u={}
for e in out: u.setdefault(e['th'],e)
json.dump(list(u.values()),open('/tmp/claude-0/s/620104826652/scratchpad/i18n/html.json','w'),ensure_ascii=False)
print(len(out),len(u)); 
for e in u.values(): print(e['kind'],e['tag'],repr(e['th'])[:110],'|',(e['ctx'] or '')[:90])
