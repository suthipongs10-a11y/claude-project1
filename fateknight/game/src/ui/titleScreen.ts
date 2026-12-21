/**
 * หน้าแรก: the key art with the entry panel, shown from the first frame while the game connects and loads under it.
 * Plain DOM like net/gate.ts (it exists before the game does). It only covers the game: entering removes it, nothing
 * about the account or the profile is decided here.
 *
 *  - "เข้าสู่เกม" is enabled once the game is ready; the press is also the gesture browsers need before sound plays
 *  - "บัญชี / Google" (server builds) enters and opens the profile-and-account window, where Google sign-in lives
 *  - the community button appears only when COMMUNITY.facebook holds a link
 *  - the title theme: audio.titleMusic (assets/music/title.mp3 when the file is there, else the synthesised hub loop)
 */
import './title.css';
import { ver } from '../artVer';
import { audio } from '../audio/sfx';

/** community links: an empty link = no button. The owner's Facebook group goes here. */
export const COMMUNITY = { facebook: '', facebookName: 'FATEKNIGHT Official' };

export const TITLE_TH = {
  loading: 'กำลังโหลด…',
  play: 'เข้าสู่เกม',
  account: 'บัญชี / Google',
  sub: 'ศึกอัศวินแห่งหอคอยวิญญาณ',
  rotate: '⟳ หมุนมือถือเป็นแนวนอนเพื่อดูภาพเต็มจอ',
  fb: 'คอมมูเฟสบุ๊ค',
  fbSub: (name: string) => `กลุ่ม ${name}`,
  terms: 'ข้อตกลงการใช้งาน',
} as const;

const FB_ICON = '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="18" fill="#fff"/><path fill="#1877f2" d="M25 23.2l.8-5.2h-5v-3.4c0-1.4.7-2.8 2.9-2.8h2.3V7.4s-2.1-.4-4-.4c-4.1 0-6.8 2.5-6.8 7V18h-4.6v5.2h4.6V36h5.6V23.2z"/></svg>';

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
  const art = () => { root.style.backgroundImage = `url("${ver(innerHeight > innerWidth ? './assets/title/title_tall.webp' : './assets/title/title_wide.webp')}")`; };
  art();
  addEventListener('resize', art);
  const leave = (openAccount: boolean) => {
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
      el('span', {}, el('b', {}, TITLE_TH.fb), el('span', {}, TITLE_TH.fbSub(COMMUNITY.facebookName)))) : null;
  if (fbBtn) root.append(fbBtn);
  root.append(
    el('div.tt-panel', {},
      el('div.tt-sub', {}, TITLE_TH.sub),
      el('div.tt-btns', {}, play, acct),
      el('div.tt-rot', {}, TITLE_TH.rotate),
      el('div.tt-foot', {}, el('a', { href: './legal/terms-th.html', target: '_blank', rel: 'noopener' }, TITLE_TH.terms))));
  document.body.append(root);
  audio.titleMusic(true);
  return {
    entered,
    ready() { play.disabled = false; play.textContent = TITLE_TH.play; if (acct) acct.disabled = false; },
  };
}
