// The web site of the game: what it is, clips, gifts, how the server is, the whole guide, and the two buttons that matter. It is the front page of SITE
// (godclassonline.com); the game itself is played at play.SITE. On every other name the game stays where it was, and the site can be looked at under /web.
//
// The pages are put together here, once for each language, and are the same for everybody. What changes by the minute (is the server up, who is on, gifts, codes, news,
// clips) is asked for by web/site.js from /api/site. Names of classes, lands and creatures and the guide are read from the game's own modules, so they never fall behind.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { LANGS, TAG } from './tongue.mjs';
import { WORDS } from './web_words.mjs';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), put = (s, q) => s.replace(/\{(\w+)\}/g, (m, k) => q[k] ?? m), CLASSES = ['knight', 'mage', 'archer', 'priest', 'assassin', 'merchant'], OWN = { th: 'ไทย', en: 'English', zh: '简体中文' };
export const CSP = `default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://i.ytimg.com; media-src 'self'; font-src 'self'; connect-src 'self'; frame-src https://www.youtube-nocookie.com; form-action 'none'; base-uri 'none'; frame-ancestors 'none'`;
const SIGN = { sword: 'M14.500 4H20v5.500L10.500 19l-5.500-5.500zM4 15l5 5M6.500 17.500L3 21', boss: 'M3.500 18V8l4.500 4 4-7 4 7 4.500-4v10z', pet: 'M12 12.500c-3 0-5.500 2.700-5.500 5.200 0 1.600 1.200 2.300 2.600 2.300 1.100 0 1.900-.5 2.900-.5s1.800.5 2.900.5c1.400 0 2.600-.7 2.600-2.300 0-2.500-2.500-5.200-5.500-5.200zM5 9.500v3M19 9.500v3M9 4.500v3.500M15 4.500v3.500', forge: 'M12 2.500l3 6 6 3-6 3-3 6-3-6-6-3 6-3z', shop: 'M4 9.500l1.500-5h13l1.500 5M4 9.500h16M5.500 9.500V20h13V9.500M10 20v-5.500h4V20', guild: 'M12 3l8 3v6c0 4.500-3.300 7.700-8 9-4.700-1.300-8-4.500-8-9V6zM9 12l2 2 4-4' };
const sign = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SIGN[k]}"/></svg>`;

export class Web {
  /** o: { files (Files), site, log } */
  constructor(o) { this.o = o; this.site = o.site; this.play = `https://play.${o.site}`; this.made = new Map(); this.mods = new Map(); }

  /** what is asked for: { to } another address, { page, lang, base } a page, { text } a plain file, or null: none of ours */
  route(host, url, full = url) {
    host = String(host || '').toLowerCase().replace(/:\d+$/, ''); if (host === `www.${this.site}`) return { to: `https://${this.site}${/^\/[^/\\]/.test(full) || full === '/' ? full : '/'}` }; const home = host === this.site;
    if (home) { if (url === '/index.html') return { to: `${this.play}/` }; if (url === '/robots.txt') return { text: `User-agent: *\nDisallow: /api/\nDisallow: /somsee\nSitemap: https://${this.site}/sitemap.xml\n`, type: 'text/plain' }; if (url === '/sitemap.xml') return { text: this.map(), type: 'application/xml' }; }
    const m = home ? /^(?:\/(en|zh))?(?:\/(guide|credits))?\/?$/.exec(url) : /^\/web(?:\/(en|zh))?(?:\/(guide|credits))?\/?$/.exec(url); return m ? { page: m[2] || 'home', lang: m[1] || 'th', home } : null; }
  map() { const at = (l, p) => `https://${this.site}${this.way(l, p, '')}`; return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${['home', 'guide', 'credits'].flatMap(p => LANGS.map(l => `<url><loc>${at(l, p)}</loc>${LANGS.map(k => `<xhtml:link rel="alternate" hreflang="${TAG[k]}" href="${at(k, p)}"/>`).join('')}</url>`)).join('')}</urlset>\n`; }
  way(l, page, base) { return `${base}${l === 'th' ? '' : '/' + l}${page === 'home' ? '' : '/' + page}` || '/'; }
  /** the body of a page. Made once; the game's files do not change while the server runs */
  page(r) { const k = `${r.page}.${r.lang}.${r.home}`; if (!this.made.has(k)) this.made.set(k, this.make(r).then(s => this.o.files.own(`/web.${k}`, s), e => { this.made.delete(k); throw e; })); return this.made.get(k); }

  /** the modules of the game that the site reads, in a language. Node can only load files, so the translated ones lie on the disk for a moment */
  load(lang) {
    if (!this.mods.has(lang)) this.mods.set(lang, (async () => {
      const root = this.o.files.real, HOME = 'แดนผาสายน้ำ' /* the first land; src/lands.js itself needs the pictures */, get = async dir => { const at = f => import(pathToFileURL(path.join(dir, 'src', f)).href); const [m, j, r, b, i, s] = await Promise.all(['manual.js', 'jobs.js', 'realms.js', 'bestiary.js', 'items.js', 'sounds.js'].map(at)); return { ...m, CREDITS: s.CREDITS, JOBS: j.JOBS, REALMS: r.REALMS, BEASTS: b.BEASTS, ITEMS: i.ITEMS, fresh: i.fresh, home: (lang !== 'th' && this.o.files.tongue?.word(HOME, lang)) || HOME }; };
      const T = this.o.files.tongue; if (lang === 'th' || !T) return get(root); let dir = '';
      try { dir = await fs.mkdtemp(path.join(os.tmpdir(), 'phasai-')); await fs.mkdir(path.join(dir, 'src')); await fs.writeFile(path.join(dir, 'package.json'), '{"type":"module"}'); for (const f of (await fs.readdir(path.join(root, 'src'))).filter(f => f.endsWith('.js') && !f.startsWith('somsee'))) await fs.writeFile(path.join(dir, 'src', f), (await this.o.files.get(`/${lang}/src/${f}`)).raw); return await get(dir); }
      catch (e) { this.o.log(`web: the guide stays Thai in ${lang}: ${e.message}`); return get(root); } finally { if (dir) await fs.rm(dir, { recursive: true, force: true }).catch(() => { }); } })()); return this.mods.get(lang); }

  async make({ page, lang, home }) {
    const w = WORDS[lang], base = home ? '' : '/web', G = await this.load(lang), at = (l, p) => this.way(l, p, base), here = at(lang, 'home'), play = home ? `${this.play}/?lang=${lang}` : `/?lang=${lang}`, join = play + '&join', to = id => page === 'home' ? `#${id}` : `${here}#${id}`, v = this.o.files.build;
    const nav = [['clips', 'clips'], ['game', 'game'], ['classes', 'classes'], ['world', 'world'], ['gifts', 'gifts']].map(([k, id]) => `<a href="${to(id)}">${w.nav[k]}</a>`).join('') + `<a href="${at(lang, 'guide')}"${page === 'guide' ? ' aria-current="page"' : ''}>${w.nav.guide}</a>`;
    const langs = LANGS.map(l => `<a href="${at(l, page)}?lang=${l}" lang="${TAG[l]}" hreflang="${TAG[l]}"${l === lang ? ' aria-current="true"' : ''}>${OWN[l]}</a>`).join(''), url = (l, p) => `https://${this.site}${this.way(l, p, '')}`, title = page === 'home' ? w.title : `${w[page]} | God Class Online`, about = page === 'home' ? w.about : w[page + 'S'];
    const words = Object.fromEntries(['up', 'on', 'shut', 'down', 'now', 'code', 'until', 'none', 'copy', 'copied', 'gold', 'min', 'news', 'watch', 'more', 'page', 'next'].map(k => [k, w[k]]));
    return `<!DOCTYPE html>
<html lang="${TAG[lang]}"><head><meta charset="utf-8"><title>${esc(title)}</title><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="${esc(about)}">${home ? '' : '<meta name="robots" content="noindex">'}<link rel="canonical" href="${url(lang, page)}">${LANGS.map(l => `<link rel="alternate" hreflang="${TAG[l]}" href="${url(l, page)}">`).join('')}<link rel="alternate" hreflang="x-default" href="${url('th', page)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="God Class Online"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(about)}"><meta property="og:url" content="${url(lang, page)}"><meta property="og:image" content="https://${this.site}/web/img/share.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#0d3a40">
<link rel="icon" type="image/png" href="/web/img/icon.png?${v}"><link rel="stylesheet" href="/web/site.css?${v}"><script src="/web/site.js?${v}" defer></script></head>
<body data-lang="${lang}" data-words="${esc(JSON.stringify(words))}" class="${page}"><a class="skip" href="#main">${w.game}</a>
<header id="bar"><a class="logo" href="${here}">God Class <span>Online</span></a><button id="more" type="button" aria-expanded="false" aria-controls="nav">${w.menu}</button><nav id="nav">${nav}</nav><div class="langs" role="group" aria-label="${w.langs}">${langs}</div><a class="go small" href="${esc(play)}">${w.play}</a></header>
<main id="main">${page === 'guide' ? this.guide(G, lang, w, at) : page === 'credits' ? this.credits(G, w) : this.home(G, w, { play, join, langs, guide: at(lang, 'guide') })}</main>
<footer><div><b class="logo">God Class <span>Online</span></b><p>${w.foot}</p></div><nav>${nav}<a href="${at(lang, 'credits')}"${page === 'credits' ? ' aria-current="page"' : ''}>${w.credits}</a><a class="page" hidden rel="noopener" target="_blank">${w.page}</a></nav></footer></body></html>`; }

  home(G, w, { play, join, langs, guide }) {
    play = esc(play); join = esc(join); const lands = Object.values(G.REALMS), sea = lands.filter(r => r.floor), dry = lands.filter(r => !r.floor), many = n => n.toLocaleString('en-US'), items = Object.keys(G.ITEMS).length, go = `<a class="go" href="${play}">${w.play}</a>`, new2 = `<a class="go soft" href="${join}">${w.join}</a>`;
    const clip = (k, cls = '') => `<figure class="clip ${cls}"><video muted loop playsinline preload="none" width="1280" height="720" poster="/web/clip/${k}.webp" data-src="/web/clip/${k}.mp4" aria-label="${esc(w.clip[k][0])}"></video><figcaption><b>${w.clip[k][0]}</b>${w.clip[k][1]}</figcaption></figure>`;
    const land = (r, name = r.name) => `<li style="--c:${r.css}"><b>${esc(name)}</b><small>${put(w.lv, { a: r.lv[0], b: r.lv[1] })}</small><p>${esc(r.note)}</p></li>`, head = (id, h, s = '') => `<h2 id="${id}">${h}</h2>${s ? `<p class="sub">${s}</p>` : ''}`;
    return `<section class="hero"><div class="langs" role="group" aria-label="${w.langs}">${langs}</div><div class="in"><h1>${w.head}</h1><p class="lead">${w.lead}</p><div class="acts">${go}${new2}</div><p class="tiny">${w.small}</p><p class="state" role="status"><i></i><span>${w.ask}</span></p></div></section>
<section class="wide">${head('clips', w.clips, w.clipsS)}<div class="clips">${clip('boss', 'big')}${clip('classes')}${clip('sea')}${clip('god')}${clip('world')}</div><div class="extra" hidden></div></section>
<section class="news" hidden>${head('news', w.news)}<ul></ul></section>
<section class="wide">${head('game', w.game)}<ul class="nums"><li><b>${lands.length + 1}</b>${w.num.lands}</li><li><b>${Object.keys(G.BEASTS).length}</b>${w.num.beasts}</li><li><b>${many(items)}</b>${w.num.items}</li><li><b>120</b>${w.num.lv}</li></ul><ul class="has">${w.has.map(([k, h, s]) => `<li>${sign(k)}<div><h3>${h}</h3><p>${s}</p></div></li>`).join('')}</ul></section>
<section class="wide">${head('classes', w.classes, w.classesS)}<ul class="jobs">${CLASSES.map(k => { const j = G.JOBS[k]; return `<li style="--c:${j.css}"><img src="/web/img/${k}.webp" width="300" height="300" alt="" loading="lazy"><h3>${esc(j.name)}</h3><p>${esc(j.line)}</p><small>${w.to} <b>${esc(j.up)}</b> <b class="god">${esc(j.god)}</b></small></li>`; }).join('')}</ul></section>
<section class="wide">${head('world', w.world, w.worldS)}<ul class="lands">${land({ css: '#9fe0a8', lv: [1, 10], note: w.home }, G.home)}${dry.map(r => land(r)).join('')}</ul><h3 class="mid">${w.sea} <small>${w.seaS}</small></h3><ul class="lands sea">${sea.map(r => land(r)).join('')}</ul></section>
<section class="wide">${head('gifts', w.gifts, w.giftsS)}<div class="gifts"><article class="set"><img src="/web/img/welcome.webp" width="300" height="300" alt="" loading="lazy"><div><h3>${w.set}</h3><p>${w.setS}</p>${new2}</div></article><div class="now"><p class="none">${w.none}</p></div><ol class="how">${w.how.map(s => `<li>${s}</li>`).join('')}</ol></div></section>
<section class="wide">${head('start', w.start)}<ol class="steps">${w.steps.map(([h, s]) => `<li><h3>${h}</h3><p>${s}</p></li>`).join('')}</ol></section>
<section class="wide">${head('guide', w.guide, w.guideS)}<ul class="heads">${G.CHAPTERS.slice(0, 12).map(c => `<li><a href="${guide}#${c.id}"><b>${esc(c.name)}</b>${esc(c.line)}</a></li>`).join('')}</ul><p class="acts"><a class="go soft" href="${guide}">${w.read}</a></p></section>
<section class="wide">${head('faq', w.faq)}<div class="faq">${w.qa.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>
<section class="end"><h2>${w.end}</h2><div class="acts">${go}${new2}</div></section>`; }

  /** whose work is in the game: the sounds as src/sounds.js names them, the letters, and what draws the picture */
  credits(G, w) {
    const row = ([who, what, where, terms]) => `<li><h3>${esc(who)}</h3><p>${esc(what)}</p><a href="https://${esc(where)}" target="_blank" rel="noopener noreferrer">${esc(where)}</a><small>${esc(terms)}</small></li>`;
    return `<div class="thanks"><h1>${w.credits}</h1><p class="sub">${w.creditsS}</p><h2>${w.sounds}</h2><p>${w.soundsS}</p><ul>${G.CREDITS.map(row).join('')}</ul><h2>${w.tools}</h2><ul>${[['three.js', w.three, 'threejs.org', 'MIT'], ['Mitr · Cadson Demak', w.font, 'fonts.google.com/specimen/Mitr', 'SIL OFL 1.1'], ['Nunito · The Nunito Project Authors', w.digits, 'fonts.google.com/specimen/Nunito', 'SIL OFL 1.1']].map(row).join('')}</ul></div>`; }

  // ---- the guide: the chapters of the adventure book (src/manual.js), written for somebody who has not begun yet
  guide(G, lang, w, at) {
    const c = { T: G.fresh('-', 'm'), lv: 1, touch: false, key: k => w.key.replace('{0}', k) }, of = q => typeof q === 'function' ? q(c) : q, id = Object.fromEntries(G.CHAPTERS.map(q => [q.id, q]));
    const block = q => { q = of(q); if (!q) return ''; if (typeof q === 'string') return `<p>${esc(q)}</p>`; const k = Object.keys(q)[0], v = of(q[k]); if (k === 'list' || k === 'steps') { const t = k === 'list' ? 'ul' : 'ol'; return `<${t}>${v.map(s => `<li>${esc(s)}</li>`).join('')}</${t}>`; } if (k === 'rows') return `<dl>${v.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>`; if (k === 'table') return `<div class="tab" tabindex="0"><table><thead><tr>${v.head.map(s => `<th>${esc(s)}</th>`).join('')}</tr></thead><tbody>${v.rows.map(r => `<tr>${r.map(s => `<td>${esc(s)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; if (k === 'tip' || k === 'warn') return `<p class="${k}"><b>${w[k]}</b> ${esc(v)}</p>`; return ''; };
    const list = G.GROUPS.map(([name, L]) => `<li><b>${esc(name)}</b><ul>${L.filter(k => id[k]).map(k => `<li><a href="#${k}">${esc(id[k].name)}</a></li>`).join('')}</ul></li>`).join('');
    return `<div class="book"><aside><input id="find" type="search" placeholder="${esc(w.find)}" aria-label="${esc(w.find)}"><nav aria-label="${w.guide}"><ul>${list}</ul></nav></aside><article><h1>${w.guide}</h1><p class="sub">${w.guideS}</p><p id="nofind" hidden>${w.nofind}</p>${G.GROUPS.flatMap(g => g[1]).filter(k => id[k]).map(k => { const q = id[k]; return `<section id="${k}"><h2>${esc(q.name)}</h2><p class="sub">${esc(q.line)}</p>${q.parts.map(p => { const b = p.b.map(block).join(''); return b ? `<h3>${esc(of(p.h))}</h3>${b}` : ''; }).join('')}</section>`; }).join('')}<p class="acts"><a class="go soft" href="${at(lang, 'home')}">${w.back}</a></p></article></div>`; }
}
