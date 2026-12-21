/**
 * หน้าแรก: the key art with the entry panel, shown from the first frame while the game connects and loads under it.
 * Plain DOM like net/gate.ts (it exists before the game does). It only covers the game: entering removes it, nothing
 * about the account or the profile is decided here.
 *
 *  - "เข้าสู่เกม" is enabled once the game is ready; the press is also the gesture browsers need before sound plays
 *  - "บัญชี / Google" (server builds) enters and opens the profile-and-account window, where Google sign-in lives
 *  - the sound button (top left): on / off, and "tap to turn sound on" while the browser still blocks audio
 *  - the community button appears only when COMMUNITY.facebook holds a link
 *  - the title theme: audio.titleMusic (assets/music/title.mp3 when the file is there, else the synthesised hub loop)
 */
import './title.css';
import { ver } from '../artVer';
import { audio } from '../audio/sfx';
import { TitleFx, TITLE_ART } from './titleFx';

/** community links: an empty link = no button. The owner's Facebook group goes here. */
export { COMMUNITY } from '../community';
import { COMMUNITY, FB_ICON } from '../community';
import { lang, setLang } from '../i18n';

export const TITLE_TH = {
  loading: 'กำลังโหลด…',
  play: 'เข้าสู่เกม',
  account: 'บัญชี / Google',
  sub: 'ศึกอัศวินแห่งหอคอยวิญญาณ',
  rotate: '⟳ หมุนมือถือเป็นแนวนอนเพื่อดูภาพเต็มจอ',
  fb: 'Facebook Group',
  fbSub: 'พูดคุยเกมนี้',
  sndOn: '🔊 เสียงเปิด',
  sndOff: '🔇 เสียงปิด',
  sndTap: '🔈 แตะเพื่อเปิดเสียง',
  terms: 'ข้อตกลงการใช้งาน',
} as const;


type Kid = Node | string | null | undefined | false;
function el(tag: string, attrs: Record<string, unknown> = {}, ...kids: Kid[]): HTMLElement {
  const [t, ...cls] = tag.split('.');
  const e = document.createElement(t || 'div');
  if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false || v === null) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'html') e.innerHTML = String(v);
    else e.setAttribute(k, String(v));
  }
  for (const c of kids) if (c) e.append(c);
  return e;
}

export interface TitleHandle {
  /** the game is drawn under the title: the entry buttons may be pressed */
  ready(): void;
}

/**
 * Show the title. `online` = a server build (the account button makes sense); `skip` = no title at all (test links).
 * Resolves `entered` when the player goes in; `openAccount` is true when they chose the account button.
 */
export function showTitle(o: { online: boolean; skip?: boolean; facebook?: string }): TitleHandle & { entered: Promise<{ openAccount: boolean }> } {
  if (o.skip) return { ready() {}, entered: Promise.resolve({ openAccount: false }) };
  let done!: (v: { openAccount: boolean }) => void;
  const entered = new Promise<{ openAccount: boolean }>(r => { done = r; });
  const root = el('div.fk-title');
  // the picture and its sky effects sit in one layer that drifts slowly toward the Tower (title.css tt-push)
  const pic = el('div.tt-art');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fx = still ? null : new TitleFx();
  const scene = el('div.tt-scene', {}, pic, fx?.canvas);
  if (still) scene.classList.add('still');
  root.append(scene);
  const art = () => {
    const tall = innerHeight > innerWidth, a = tall ? TITLE_ART.tall : TITLE_ART.wide;
    pic.style.backgroundImage = `url("${ver(tall ? './assets/title/title_tall.webp' : './assets/title/title_wide.webp')}")`;
    pic.style.backgroundPosition = `${a.px * 100}% ${a.py * 100}%`;
    const s = Math.max(innerWidth / a.w, innerHeight / a.h);
    scene.style.transformOrigin = `${(innerWidth - a.w * s) * a.px + a.focus[0] * a.w * s}px ${(innerHeight - a.h * s) * a.py + a.focus[1] * a.h * s}px`;
    fx?.layout(a, innerWidth, innerHeight);
  };
  art();
  fx?.start();
  if (__TESTER__) (window as unknown as { __titleFx: unknown }).__titleFx = fx; // test builds: lets a script catch a strike
  addEventListener('resize', art);
  // sound: browsers keep a page silent until the first tap or key, so the button says so and any tap starts the theme
  let wasWaiting = false;
  const snd = el('button.tt-snd', {
    onpointerdown: () => { wasWaiting = audio.waitingForTap; }, // read before the page-wide unlock (audio/sfx.ts) runs
    onclick: () => { if (!wasWaiting) audio.setPrefs({ muted: !audio.prefs.muted }); sndLabel(); },
  }) as HTMLButtonElement;
  const sndLabel = () => {
    const t = audio.prefs.muted ? TITLE_TH.sndOff : audio.waitingForTap ? TITLE_TH.sndTap : TITLE_TH.sndOn;
    if (snd.textContent !== t) snd.textContent = t;
    snd.classList.toggle('wait', !audio.prefs.muted && audio.waitingForTap);
  };
  const sndTimer = window.setInterval(sndLabel, 300);
  root.append(snd);
  // the other language's own name, so a player who cannot read the current one still finds it
  root.append(el('button.tt-lang', { title: 'ภาษา / Language', onclick: () => setLang(lang === 'th' ? 'en' : 'th') }, lang === 'th' ? '🌐 English' : '🌐 ไทย'));
  const leave = (openAccount: boolean) => {
    clearInterval(sndTimer);
    setTimeout(() => fx?.stop(), 500);
    removeEventListener('resize', art);
    audio.titleMusic(false);
    root.classList.add('out');
    setTimeout(() => root.remove(), 500);
    done({ openAccount });
  };
  const play = el('button.tt-play', { disabled: '', onclick: () => leave(false) }, TITLE_TH.loading) as HTMLButtonElement;
  const acct = o.online ? el('button.tt-acct', { disabled: '', onclick: () => leave(true) }, TITLE_TH.account) as HTMLButtonElement : null;
  const fb = o.facebook ?? COMMUNITY.facebook;
  const fbBtn = fb ? el('a.tt-fb', { href: fb, target: '_blank', rel: 'noopener noreferrer' }, el('span', { html: FB_ICON, style: 'display:flex' }),
      el('span', {}, el('b', {}, TITLE_TH.fb), el('span', {}, TITLE_TH.fbSub))) : null;
  if (fbBtn) root.append(fbBtn);
  root.append(
    el('div.tt-panel', {},
      el('div.tt-sub', {}, TITLE_TH.sub),
      el('div.tt-btns', {}, play, acct),
      el('div.tt-rot', {}, TITLE_TH.rotate),
      el('div.tt-foot', {}, el('a', { href: `./legal/terms-${lang}.html`, target: '_blank', rel: 'noopener' }, TITLE_TH.terms))));
  document.body.append(root);
  audio.titleMusic(true);
  sndLabel();
  return {
    entered,
    ready() { play.disabled = false; play.textContent = TITLE_TH.play; if (acct) acct.disabled = false; },
  };
}
