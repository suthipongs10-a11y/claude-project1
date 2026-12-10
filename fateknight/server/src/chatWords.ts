/**
 * The world chat's word mask (src/chatText.ts maskWords) — the ONE place to edit the list.
 *
 * `BAD_TH`: Thai has no spaces between words, so these match anywhere inside a message. Keep them specific
 * (two or more syllables, or a syllable that is rude on its own) and put ordinary words that contain one of them
 * in `SAFE_TH` (they are protected from the mask: "หีบ" is a chest, every daily chest in the game).
 * `BAD_EN`: matched as whole words, case-insensitive, after folding common look-alikes (0->o, 1->i, 3->e, 4->a,
 * 5->s, 7->t, @->a, $->s) and squeezing repeated letters; a trailing plural/verb "s", "es", "ed", "ing" also matches.
 *
 * A mask is a courtesy, not moderation: reports and the admin CLI (mute / delete / ban) are the real tools.
 */
export const BAD_TH = [
  'ควย', 'เหี้ย', 'สัส', 'สัด', 'เย็ด', 'หี', 'แตด', 'ระยำ', 'จัญไร', 'ส้นตีน', 'ตีนตบ', 'ไอ้สัตว์', 'อีสัตว์',
  'อีดอก', 'อีตอแหล', 'ตอแหล', 'ชาติหมา', 'พ่อมึงตาย', 'แม่มึงตาย', 'ไอ้เวร', 'อีเวร', 'กะหรี่', 'แม่ง', 'เชี่ย', 'เชี้ย',
  'ไอ้ควาย', 'อีควาย', 'โง่ควาย', 'หน้าหี', 'หน้าควย', 'ขี้ข้า', 'ไอ้หน้าโง่',
];
/** ordinary words that contain a BAD_TH entry (never masked) */
export const SAFE_TH = ['หีบ', 'สัดส่วน', 'สัสดี', 'แม่งาน'];

export const BAD_EN = [
  'fuck', 'fucker', 'fck', 'fuk', 'shit', 'bitch', 'cunt', 'asshole', 'dick', 'dickhead', 'pussy', 'bastard', 'slut', 'whore',
  'motherfucker', 'wtf', 'stfu', 'nigger', 'nigga', 'faggot', 'fag', 'retard', 'kys',
];
