# makes the bundle for the translator: numbered texts in batches, the fixed terms, the rules, a checker
import json,re,os,shutil,math,unicodedata,zipfile
S='/tmp/claude-0/s/620104826652/scratchpad/i18n/'; TH=re.compile('[\u0e00-\u0e7f]')
js=json.load(open(S+'js.json')); html=json.load(open(S+'html.json')); names=json.load(open(S+'names.json'))
G=[l.split('|') for l in open(S+'glossary.txt',encoding='utf8').read().split('\n') if '|' in l]; gl={q[0]:tuple(q[1:4]) for q in G}; info=json.load(open(S+'info.json'))
# never shown, or only used to break lines / to recognise what somebody typed
SKIP={'ํา','แ','ก','ฺ','฿','๛','นิรันดร์','นิ\u2060รัน\u2060ดร์','เดอร์','เด\u2060อร์','ดา\u2060เม\u2060จ','คริ\u2060ติ\u2060คอล','กั','ที่','พื้น'}&{e['th'] for e in js}
SKIP|={'ต้องมี ใช้','บันทึกลงดิสก์ไม่ได้ จึงยังไม่เปิดใหม่ ดิสก์อาจเต็ม','เปิดเซิร์ฟเวอร์ใหม่','ปิดปรับปรุง','ในอีก {0}','ทันที','เปิดเซิร์ฟเวอร์ให้เล่นแล้ว','ยกเลิกการปิดเซิร์ฟเวอร์','มีคนใส่กุญแจผิด','คนนี้ไม่มีอยู่แล้ว'}
SKIP={x for x in SKIP if x not in('พื้น','ที่')}|{e['th'] for e in js if '\u2060' in e['th']}
GROUP=[('names','Names of monsters, items, skills, places, people',None),
('start','First page, login, choosing or making a character, messages of the server','page title door hair greet welcome post online link hall hero server wild accounts guard somsee commons lands crowd traveller'),
('screen','Main screen: HUD, hints, errors, fighting call-outs, quests that teach the first steps, auto mode, sound, power saving','main hud overlay combat mobs quest lessons duty orders auto power mixer music rest util ui map realms places scenery gates mvp deeds herald catch mount loot'),
('bag','Bag, item cards, stats, skills, classes','bag card items attr skills jobs guild classes ways aegis god arts_archer arts_mage_a merchant kinds wares gear hues acts'),
('craft','Shops, smith, refining, cooking, storage, market, player shops, trading, diamond shop','market refine bench craft kitchen food trade shops stall depot clan barter deal cash premium treasury tonic gemshop gems acts_goods'),
('social','Chat, friends, party, guild, pets, eggs, mounts','chat people banner pen raise pet pets powers care nest eggs riding acts_pets'),
('lands','Monsters, bosses, maps: skills, descriptions, what people in the camps say','bestiary beasts minis undersea_foes far_bamboo far_webs far_ossuary far_crimson far_pantheon far_reef far_wreck far_sunken far_trench far_abyss'),
('quests','Quests: talks, steps, letters. Spoken by the people of the game','tales errand journal'),
('manual','The manual inside the game: whole sentences that teach the player','manual almanac')]
mod=lambda w:w.split('/')[1].split('.')[0]; order={m:(i,j) for i,(k,d,l) in enumerate(GROUP) if l for j,m in enumerate(l.split())}
miss={mod(w) for e in js for w in e['where']}-set(order); assert not miss,miss
vis=lambda t:sum(1 for c in t if unicodedata.category(c)!='Mn')
PROP={'name':'name','n':'name','say':'description','line':'line','title':'title','b':'text','h':'heading','q':'question','steps':'step','rows':'table row','sub':'small text under a button','tip':'hint'}
E={}
for e in js:
    if e['th'] in SKIP or len(e['th'])>3000: continue
    m=mod(e['where'][0]); th=re.sub(r'\\([{}])',r'\1',e['th'])
    E[th]=dict(raw=e['th'],where=sorted({mod(w) for w in e['where']},key=lambda q:order[q]),m=m,vars=e['vars'],ctx=e['ctx'],prop=e.get('prop'),n=e['n'])
for q,m in (('เควสอยู่ที่นี่','errand'),('ชอบ','raise')): E.setdefault(q,dict(raw=q,where=[m],m=m,vars=[],ctx=None,prop='label',n=1))
for e in html:
    if e['th'] in E: E[e['th']]['where'].insert(0,'page') if 'page' not in E[e['th']]['where'] else 0; continue
    E[e['th']]=dict(raw=e['th'],where=['page'],m='page',vars=[],ctx=e['ctx'],prop=e['kind'],n=1)
# the same words with spaces around them are asked once
key=lambda t:t.strip(' \n\xa0')
U={}
for th,e in E.items():
    k=key(th)
    if not k or not TH.search(k): continue
    if k in U: U[k]['forms'].append(th); U[k]['where']=list(dict.fromkeys(U[k]['where']+e['where'])); U[k]['ctx']=U[k]['ctx'] or e['ctx']
    else: U[k]=dict(e,forms=[th])
kind={k:names[t] for t in names for k in [key(t)]}
for k,e in U.items():
    if k not in kind and e['prop'] in('name',) and len(k)<40 and e['m'] not in('manual','chat','barter','cash') and '{' not in k: kind[k]='name of a person, place or skill'
gl['น']=('N','北','north on the small map'); fixed={k:gl[k][:2] for k in U if k in gl}; todo=[k for k in U if k not in gl]
seq={k:i for i,k in enumerate(U)}
KO=['monster','map','place','name of a person, place or skill','person','class','class path','title','weapon kind','element','item','diamond shop item','skill','monster skill','pet skill','mount skill','quest']
def grp(k): return 0 if k in kind else order[U[k]['m']][0]
todo.sort(key=lambda k:(grp(k),KO.index(kind[k]) if k in kind and kind[k] in KO else 99 if k in kind else 0,(0,0) if k in kind else order[U[k]['m']],seq[k]))
ids={k:'T%04d'%(i+1) for i,k in enumerate(todo)}
batches=[];cur=[];sz=0;last=None
for k in todo:
    g=grp(k); w=len(k)+28
    if cur and (g!=last or sz+w>8800 or len(cur)>=170): batches.append((last,cur));cur=[];sz=0
    cur.append(k);sz+=w;last=g
batches.append((last,cur))
P=S+'pack/GodClassOnline_translate/'; shutil.rmtree(S+'pack',ignore_errors=True); os.makedirs(P+'in'); os.makedirs(P+'out')
NOTE={}
for u,w in (('ตัว','a monster, an egg or a mount'),('จาน','a dish'),('เมตร','a metre'),('มื้อ','a meal'),('ครั้ง','a time'),('ขั้น','a step of refining')): NOTE[u]=f'{w}: unit behind a count, as in 3/5 {u}. Use a short form that fits every number'
NOTE.update({'หนู':'the little girl speaks of herself: I','ลุง':'the old man speaks of himself: I','ขี่':None})
sellers={'ป้าสมพร','ลุงดำ','คาราวานเหนือ','เฒ่าตะวัน','แม่นางเหมย','กองเกวียนทราย','พรานบุญ','ยายเมี้ยน'}
def note(k,e):
    if e['m']=='errand' and k in NOTE: return NOTE[k]
    if k in sellers: return 'nickname of a simulated trader. Invent a short fitting name'
    if e['m']=='kinds' and k not in gl: return 'name of an aura colour, a poetic word for its element. Must differ from the element itself'
    if e['m']=='kitchen' and len(k)<=5: return 'what a dish is good for, a filter'
    if e['m']=='bench' and k.startswith('กำลังตี'): return 'forging is going on'
ELEM={'กลาง','ไฟ','น้ำ','ลม','ดิน','พิษ','แสง','เงา','สัตว์','แมลง','พืช','มังกร','ดี','ธรรมดา'}; quoted=re.compile('["“]([^"“”]+)["”]')
extra={a:b for a,b in {'{catch}':'Press T / Tap the Catch button','{cook}':'Press T / Tap the Cook button','{map}':'Press M / Tap the small map','{pet}':'Press O / Tap the Companion button','{ride}':'Press X / Tap the Ride button','{shop}':'Press T / Tap the shop button'}.items()}
terms=sorted(gl,key=len,reverse=True); nm=sorted([k for k in todo if k in kind and len(k)>=6 and k not in('มือไว','เพื่อน','พุ่งชน','ประหยัดแบต')],key=len,reverse=True)
def found(text,L):
    out=[]
    for t in L:
        if (len(t)>=3 or t in ELEM) and t in text and (t not in ELEM or text==t or 'ธาตุ' in text or 'เผ่า' in text): out.append(t); text=text.replace(t,'\x00')
    return out
term=lambda t:dict(en=gl[t][0],zh=gl[t][1],**({'note':gl[t][2]} if gl[t][2] else {}))
cut=lambda t,n:t if len(t)<=n else t[:n]+' … (cut)'
files=[];cnt={}
for g,ks in batches:
    cnt[g]=cnt.get(g,0)+1
for n,(g,ks) in enumerate(batches,1):
    part=sum(1 for q in batches[:n] if q[0]==g); fn='%02d_%s%s.json'%(n,GROUP[g][0],'_%d'%part if cnt[g]>1 else '')
    items=[];T={};R={}
    for k in ks:
        e=U[k]; o=dict(id=ids[k],th=k)
        if k in kind and k not in sellers: o['is']=kind[k]
        if k in info['OF'] and k in kind and 'monster' in kind[k]: o['used_by']=info['OF'][k]
        q=info['SAY'].get(k) or next((info['SAY'][f] for f in e['forms'] if f in info['SAY']),None)
        if q: o['quest']=q['quest']; o.update({'spoken_by':q['by']} if q['by'] else {})
        if note(k,e):
            o['note']=note(k,e)
            if e['m']=='kinds': o.pop('is',None)
        if 'is' in o: pass
        elif PROP.get(e['prop']): o['is']=PROP[e['prop']]
        elif str(e['prop'] or '').startswith(('attr','css','text')): o['is']={'attr aria-label':'button or window name, read aloud','attr title':'tooltip','attr placeholder':'example inside an input','attr content':'description of the web page'}.get(e['prop'],'label')
        if len(e['where'])>1 or k not in kind: o['used_in']=' '.join(e['where'][:4])
        if e['vars']:
            o['fill']={str(i):cut(re.sub(r'\s+',' ',v),160) for i,v in enumerate(e['vars'])}
        if e['ctx'] and key(e['ctx'])!=k:
            o['goes_into']=re.sub(r'\\([{}])',r'\1',e['ctx'])
            o['goes_into']=cut(o['goes_into'],160)
        for h,w in extra.items():
            if h in k: o.setdefault('fill',{})[h[1:-1]]=w
        v=vis(k)
        if k not in kind and v<=22 and '{' not in k and g not in(7,8) and 'goes_into' not in o and 'note' not in o and o.get('is') not in('description','line','hint','text') and e['m'] not in('food','kitchen','tales'): o['max_en']=max(13,math.ceil(v*1.8)+3)
        items.append(o)
        for t in found(k,terms): T[t]=gl[t]
        for t in quoted.findall(k):
            t=key(t)
            if t in ids and t!=k: R[t]=ids[t]
        if g:
            for t in found(k,nm):
                if t!=k: R[t]=ids[t]
    d=dict(file=fn,about=GROUP[g][1],count=len(items),fixed_terms={t:term(t) for t in T})
    if R: d['texts_of_other_files']=R
    L=json.dumps(d,ensure_ascii=False,indent=1)[:-2]+',\n "items": [\n'+',\n'.join('  '+json.dumps(o,ensure_ascii=False) for o in items)+'\n ]\n}\n'
    json.loads(L); open(P+'in/'+fn,'w',encoding='utf8').write(L); files.append((fn,len(items),sum(map(len,ks)),len(L)))
json.dump(dict(ids={ids[k]:dict(th=k,forms=U[k]['forms'],raw=U[k]['raw']) for k in todo},fixed=fixed),open(S+'map.json','w'),ensure_ascii=False,indent=0)
gf={t:term(t) for t in gl if t!='น'}; json.dump(gf,open(P+'glossary.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
print('texts',len(U),'fixed by glossary',len(fixed),'to translate',len(todo),'batches',len(files)); 
print(sum(f[1] for f in files),max(files,key=lambda f:f[3]))
fill=lambda t:t.replace('@@N@@',str(len(files))).replace('@@T@@',f'{len(todo):,}').replace('@@G@@',str(len(gl)))
open(P+'PROMPT.md','w',encoding='utf8').write(fill(open(S+'PROMPT.md',encoding='utf8').read()))
open(P+'READ_ME_TH.txt','w',encoding='utf-8-sig').write(fill(open(S+'guide_th.txt',encoding='utf8').read()).replace('\n','\r\n'))
shutil.copy(S+'check.py',P+'check.py'); open(P+'out/PUT_RESULTS_HERE.txt','w').write('One result file for each file of in/, with the same name.\n')
z=S+'pack/GodClassOnline_translate.zip'
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as Z:
    for d,_,F in sorted(os.walk(P)):
        for f in sorted(F): q=os.path.join(d,f); Z.write(q,os.path.relpath(q,S+'pack'))
print(z,os.path.getsize(z))
