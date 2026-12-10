/**
 * คู่มือ: the first-time checklist (ui/guideUi.ts shows it). Each step is read from the profile, so it ticks itself
 * when the player does the thing anywhere in the game. Pure (tests/hubUi.test.ts).
 */
import { ARENA } from '../core/arena';
import { SUMMON_COST } from '../core/meta';
import type { Profile } from './profile';

/** where "พาไปที่นั่น" goes: a tab of the rail (undefined: the top bar, any tab) and a data-guide target */
export interface Goto { tab?: string; target: string; tip: string }
export interface Step { id: string; title: string; done: (p: Profile) => boolean; how: string; go: Goto }

const formationFull = (p: Profile) => p.formation.filter(Boolean).length >= 5;
export const STEPS: Step[] = [
  { id: 'summon', title: 'อัญเชิญอัศวินครั้งแรก', done: p => p.stats.summons > 0,
    how: `ใช้หินวิญญาณ ${SUMMON_COST} ก้อนต่อ 1 ครั้งที่แท่นอัญเชิญ`, go: { tab: 'summon', target: 'summon-1', tip: `แตะเพื่ออัญเชิญ 1 ครั้ง (${SUMMON_COST} หินวิญญาณ)` } },
  { id: 'formation', title: 'จัดทัพให้ครบ 5 ตำแหน่ง', done: formationFull,
    how: 'แตะช่องว่างในจัดทัพที่หน้าหอคอยแล้วเลือกอัศวิน', go: { tab: 'tower', target: 'formation', tip: 'แตะช่อง "+ เลือกอัศวิน" เพื่อใส่อัศวินลงทัพ' } },
  { id: 'gear', title: 'ใส่อุปกรณ์ให้อัศวิน 1 ชิ้น', done: p => p.roster.some(k => Object.values(k.gear).some(Boolean)),
    how: 'เปิดการ์ดอัศวินที่ค่ายอัศวิน > อุปกรณ์ (เริ่มเกมมีอาวุธให้ 1 ชิ้น)', go: { tab: 'barracks', target: 'tab-barracks', tip: 'แตะการ์ดอัศวิน แล้วเลือก "อุปกรณ์"' } },
  { id: 'train', title: 'ให้อัศวินถึง Lv.3', done: p => p.roster.some(k => k.level >= 3),
    how: 'ฝึกด้วย EXP Crystal ที่ค่ายอัศวิน หรือได้ EXP จากการปีนหอคอย', go: { tab: 'barracks', target: 'tab-barracks', tip: 'แตะการ์ดอัศวิน แล้วกด "ฝึก" (ใช้ EXP Crystal + Gold)' } },
  { id: 'climb', title: 'ปีนหอคอยชั้นแรก', done: p => p.stats.highestFloor >= 1,
    how: 'ดูแถบพลังก่อนกดปีน — สีเขียวคือปลอดภัย', go: { tab: 'tower', target: 'climb', tip: 'ดูแถบพลังด้านบน แล้วแตะเพื่อเริ่มปีน' } },
  { id: 'camp', title: 'ชนะมินิบอสชั้น 5', done: p => p.stats.highestFloor >= 5,
    how: 'ชนะแล้วได้แคมป์: กลับฐานฟรีพร้อมของทั้งหมด', go: { tab: 'tower', target: 'power-gate', tip: 'แถบพลังบอกว่าทีมพร้อมสำหรับศึกที่ยากที่สุดของช่วงนี้หรือยัง' } },
  { id: 'boss10', title: 'พิชิตบอสใหญ่ชั้น 10', done: p => p.stats.highestFloor >= 10,
    how: `เปิดช่วงถัดไป อารีน่า (ชั้น ${ARENA.unlockFloor}) และกวาดชั้นของช่วงที่พิชิตแล้ว`, go: { tab: 'tower', target: 'sweep', tip: 'กวาดชั้นใช้ได้กับช่วงที่พิชิตบอสใหญ่แล้ว' } },
];

