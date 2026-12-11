/**
 * Skill-signature gallery (tester builds only: imported by tester.ts, which app.ts reaches only through `if (__TESTER__)`).
 *
 * Plays every knight's skill and ultimate on the training dummies, family by family, in the real battle scene (the
 * same preview path as the knight sheet's "ดูตัวอย่าง" button), with the knight's emblem, name and the skill's
 * signature (travel / hit / rhythm) in a box at the top. Open with `?gallery=skillfx` (optionally `&fam=holy&from=3`)
 * or from the console: `__app.skillGallery('holy')`, `__app.galleryOne('K031', 'ult')`. See docs/SKILL_FX_SIGNATURES_TH.md.
 */
import { CLASSES, SKILLS } from '../core/data';
import { rollKnight } from '../core/knight';
import { previewSkillId, type PreviewWhich } from '../core/preview';
import { Rng, seedState } from '../core/rng';
import type { PartyMember } from '../core/battle';
import { KIT_FAMILIES } from '../scenes/kitPal';
import { emblemOf } from '../scenes/sig/emblems';
import { FAMILY_KNIGHTS, KNIGHT_SIG, SKILL_SIG } from '../scenes/sig/table';
import { paintOps } from '../scenes/sig/tex';
import type { App } from './app';

const css = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

/** the knight's emblem drawn into a small canvas in its accent colour (for the gallery box) */
function emblemCanvas(classId: string, px = 48): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const ctx = c.getContext('2d')!;
  paintOps(ctx, emblemOf(classId), 0, 0, px);
  // grey ramp -> the accent: multiply the drawn greys by the colour, keep the alpha
  const ks = KNIGHT_SIG[classId];
  if (ks) { ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = css(ks.accent[0]); ctx.globalAlpha = 0.55; ctx.fillRect(0, 0, px, px); }
  return c;
}

function member(classId: string): PartyMember {
  const k = rollKnight(new Rng(seedState(`gallery-${classId}`)), classId, `gallery-${classId}`, 4, 40);
  return { knight: { ...k, name: CLASSES[classId].hero ?? CLASSES[classId].name }, slot: 0 };
}

let box: HTMLDivElement | undefined;
function showBox(classId: string, which: PreviewWhich, note: string) {
  box?.remove();
  const sid = previewSkillId(classId, which), sig = SKILL_SIG[sid], c = CLASSES[classId], sk = SKILLS[sid];
  box = document.createElement('div');
  box.id = 'skfx-gallery';
  box.setAttribute('style', 'position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:60;display:flex;gap:10px;align-items:center;'
    + 'background:#0d0a14e8;border:1px solid #5a4a70;border-radius:8px;padding:6px 12px;color:#eee;font:14px sans-serif;pointer-events:none');
  const txt = document.createElement('div');
  txt.innerHTML = `<b>${classId} ${c.hero ?? ''}</b> · ${c.nameTh} <span style="opacity:.6">(${c.family})</span><br>`
    + `${which === 'ult' ? 'ท่าไม้ตาย' : 'สกิล'}: ${sk?.nameTh ?? sk?.name ?? sid} <span style="opacity:.7">[${sig ? `${sig.travel} / ${sig.hit} / ${sig.rhythm}` : '-'}]</span>`
    + ` <span style="opacity:.5">${note}</span>`;
  box.append(emblemCanvas(classId), txt);
  document.body.append(box);
}

/** play one knight's skill (or ultimate) on the dummies; resolves when the preview ends */
export function galleryOne(app: App, classId: string, which: PreviewWhich, note = ''): Promise<void> {
  return new Promise(res => {
    showBox(classId, which, note);
    app.previewSkill(member(classId), which, () => { box?.remove(); res(); }, `[gallery] ${classId}`);
  });
}

let stop = false;
/** every knight of `fam` (or every family from `fam` on), skill then ultimate, one after the other */
export async function skillGallery(app: App, fam?: string, from = 0, all = !fam) {
  stop = false;
  const fams = fam ? (all ? KIT_FAMILIES.slice(Math.max(0, KIT_FAMILIES.indexOf(fam as never))) : [fam]) : [...KIT_FAMILIES];
  for (const f of fams) {
    const ids = FAMILY_KNIGHTS[f] ?? [];
    for (let i = f === fam ? from : 0; i < ids.length; i++) {
      for (const w of ['skill', 'ult'] as const) {
        if (stop) return;
        await galleryOne(app, ids[i], w, `${f} ${i + 1}/${ids.length}`);
      }
    }
  }
}
export function stopGallery() { stop = true; }

/** `?gallery=skillfx[&fam=holy][&from=3]` */
export function galleryFromLink(app: App) {
  const u = new URL(location.href);
  if (u.searchParams.get('gallery') !== 'skillfx') return;
  const fam = u.searchParams.get('fam') ?? undefined, from = Number(u.searchParams.get('from')) || 0;
  setTimeout(() => void skillGallery(app, fam, from, !fam), 1500);
}
