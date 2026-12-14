/**
 * รางวัลล็อกอินรายวัน (docs/LOGIN_TH.md, game/login.ts has the rules): a calendar window of 28 cells — claimed,
 * today (the one the button pays), the days still ahead, the milestones (7 / 14 / 21 / 28) in gold — and one
 * "รับรางวัล" button. It opens by itself once per game day when the hub is entered with a claim waiting (the day
 * is remembered on this device only), and always from the hub button, which shows a dot while a claim waits.
 */
import { RARITY_TH } from '../core/knight';
import { loginClaim, loginReward, loginView, rewardText, isMilestone, LOGIN, LOGIN_RES_KEYS, type LoginRet, type LoginReward } from '../game/login';
import { questNow } from '../game/quests';
import { K, setUiPrefs, uiPrefs, fmt, type HubHost } from './hubKit';
import { rarityStoneIcon } from './stonesUi';
import './login.css';

const view = (host: HubHost) => loginView(host.p, questNow());
/** a claim is waiting and can be taken right now (not during a climb or a fight) */
export const loginWaiting = (host: HubHost) => !host.p.run && view(host).canClaim;

export function loginButton(host: HubHost): HTMLElement {
  const v = view(host);
  return K.h('button.hub-topbtn.login-btn' + (loginWaiting(host) ? '.has' : ''), { 'data-guide': 'login', title: `รางวัลล็อกอินรายวัน — รับแล้ว ${v.n}/${LOGIN.days} วันในรอบนี้`, onclick: () => void openLogin(host) },
    K.h('span.hub-ico', {}, '🎁'), K.h('span.hub-toplabel', {}, 'ล็อกอิน'), loginWaiting(host) ? K.h('span.dot', {}, '!') : null);
}

/** called when the hub is shown: opens the calendar once per game day while a claim is waiting */
export function maybeAutoLogin(host: HubHost) {
  if (!loginWaiting(host)) return;
  const day = view(host).day;
  if (uiPrefs().loginDay === day) return;
  setUiPrefs({ loginDay: day });
  if (document.querySelector('.modal')) return; // something else is open: the dot is there
  void openLogin(host);
}

/** the small resource icons of one reward, `main` first (gold) */
function chips(r: LoginReward, size: number): HTMLElement[] {
  const out: HTMLElement[] = [];
  for (const k of LOGIN_RES_KEYS) if (r[k]) out.push(K.h('span.lg-chip', {}, K.res(k, size), K.h('b', {}, k === 'gold' ? fmt(r[k]!) : r[k])));
  if (r.rarityStone !== undefined) out.push(K.h('span.lg-chip.stone', {}, rarityStoneIcon(r.rarityStone, size + 8), K.h('b', {}, RARITY_TH[r.rarityStone])));
  return out;
}

export async function openLogin(host: HubHost) {
  // online: ask the server first (it settles the month's counter from its own table and answers with the view)
  if (host.online && !host.p.run) await host.call('loginHome', {}, () => ({ ok: true, msg: '' }));
  let busy = false;
  let got: LoginRet | undefined;
  const claim = async () => {
    if (busy) return;
    busy = true;
    host.render(); // refreshes the open window (button disabled)
    const r = await host.call<LoginRet>('loginClaim', {}, () => { const x = loginClaim(host.p, questNow()); return x; });
    busy = false;
    if (!r) { host.render(); return; }
    if (r.ok) got = r; else host.toast(r.msg, true);
    host.save();
    host.render();
  };
  const build = (): HTMLElement => {
    const v = view(host);
    const cell = (d: number) => {
      const r = loginReward(d)!, ms = isMilestone(d);
      const state = d <= v.n ? 'done' : d === v.next && v.canClaim ? 'today' : 'future';
      return K.h(`div.lg-cell.${state}${ms ? '.ms' : ''}${r.rarityStone !== undefined ? '.stone' : ''}`, { title: `วันที่ ${d}: ${rewardText(r)}`, 'data-day': d },
        K.h('span.lg-d', {}, ms ? `วัน ${d} ★` : d),
        K.h('div.lg-rw', {}, ...chips(r, ms ? 14 : 13)),
        state === 'done' ? K.h('span.lg-tick', {}, '✓') : null);
    };
    const why = host.p.run ? 'กลับฐานก่อนค่อยรับรางวัล' : v.claimedToday ? 'วันนี้รับแล้ว — มาใหม่ตอน 06:00' : !v.next ? 'รับครบทั้งรอบแล้ว' : '';
    return K.h('div.lg-box', {},
      K.h('h2', {}, '🎁 รางวัลล็อกอินรายวัน'),
      K.h('div.dim.lg-sub', {}, `ฟรีสำหรับทุกคน • รับได้วันละ 1 ครั้ง (เปลี่ยนวันตอน 06:00) • ไม่ต้องรับติดกัน ขาดวันไหนก็ไม่รีเซ็ต แค่ได้ถึงวันที่น้อยลงในรอบนี้`),
      K.h('div.lg-bar', {}, K.h('b', {}, `รับแล้ว ${v.n}/${LOGIN.days} วัน`), K.h('span.dim', {}, `รอบนี้เหลืออีก ${v.daysLeft} วัน (รวมวันนี้)`),
        K.h('div.lg-prog', {}, K.h('i', { style: `width:${Math.round(100 * v.n / LOGIN.days)}%` }))),
      K.h('div.lg-main', {},
        K.h('div.lg-grid', {}, ...Array.from({ length: LOGIN.days }, (_, i) => cell(i + 1))),
        K.h('div.lg-side', {},
          got?.ok ? K.h('div.lg-got', {}, K.h('b', {}, `ได้รับ (วันที่ ${got.day})`), K.h('div.lg-gotrw', {}, ...chips(got.reward!, 18))) : null,
          v.next && v.reward ? K.h('div.lg-next', {}, K.h('span.dim', {}, `วันที่ ${v.next}${v.canClaim ? ' (วันนี้)' : ' (พรุ่งนี้)'}`), K.h('div.lg-nextrw', {}, ...chips(v.reward, 16))) : K.h('div.dim.lg-next', {}, 'ครบทั้งรอบแล้ว • รอบใหม่เริ่มตอน 06:00 ของวันแรกของรอบ'),
          K.h('button.primary.lg-claim', { disabled: !v.canClaim || busy || !!host.p.run, title: why || undefined, onclick: () => void claim() }, v.canClaim ? 'รับรางวัล' : why || 'รับรางวัล'),
          K.h('div.dim.lg-note', {}, `วันที่ 21 ได้หินระดับ${RARITY_TH[3]} 1 ก้อน • วันที่ 28 ได้หินระดับ${RARITY_TH[4]} 1 ก้อน (อัญเชิญอัศวินระดับนั้นแน่นอน 1 คน ไม่นับรอบการันตี) • หินจากล็อกอินเป็นของผูกบัญชี ลงขายในตลาดไม่ได้ • ครบรอบแล้วเริ่มนับใหม่`))));
  };
  host.openModal(build);
}
