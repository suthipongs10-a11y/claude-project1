/**
 * Team colours of ศึกตะลุมบอน (core/brawl.ts), by team index: team 0 (the player) is always gold, as the player's side
 * is in the iso duel. Shared by the arena screen (ui/brawlUi.ts) and the iso scene (scenes/IsoBattleScene.ts): rings
 * under the feet, banners, name tags, HP bars. Eight hues far apart on a dark floor. Presentation only.
 */
export interface TeamCol { hex: number; lo: number; css: string; th: string }
export const BRAWL_COLS: TeamCol[] = [
  { hex: 0xf0c860, lo: 0x8a6526, css: '#f0c860', th: 'ทอง' },
  { hex: 0xff4a5a, lo: 0x8a1a2a, css: '#ff4a5a', th: 'แดงชาด' },
  { hex: 0x4f9cff, lo: 0x1d3f80, css: '#4f9cff', th: 'ฟ้า' },
  { hex: 0x45d07a, lo: 0x1a6a3a, css: '#45d07a', th: 'มรกต' },
  { hex: 0xb070ff, lo: 0x52288a, css: '#b070ff', th: 'ม่วง' },
  { hex: 0xff8a2a, lo: 0x8a4410, css: '#ff8a2a', th: 'ส้ม' },
  { hex: 0xff6ad0, lo: 0x8a2a6e, css: '#ff6ad0', th: 'ชมพู' },
  { hex: 0xe8ecf4, lo: 0x6a7080, css: '#e8ecf4', th: 'เงิน' },
];
