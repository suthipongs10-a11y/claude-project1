// The powers of crystals: what one does besides its numbers (souls.js). Every boss and mini-boss has one, and some ordinary creatures a small one of their own. Only the rules and the words: what it looks
// like in a fight is in soulfight.js, and what a traveller can do with it at most is counted by the server (server/might.mjs).
//
// on: when = at any time, 'hit' = his blow has landed, 'near' = somebody has struck him with the body, 'struck' = anything but bad ground has hit him, 'kill' = a foe fell, 'low' = little life is left
// p = how often (1 = always), wait = seconds until it can happen again, dmg = times his attack, r = metres, t = seconds, k = a share, n = how many foes, el = the aura of it, as = what soulfight.js does then, where
// several do the same (else there is a method with the name of the creature)
import { soulsOn } from './trios.js';
import { base } from './wares.js';
import { HELM_POWERS } from './trophies.js';

export const SOUL_TICK = 0.25 /* s: however many foes one blow sweeps over, he rolls no more often than this */, SOUL_MOST = 6 /* so many foes at most in one blast */, SOUL_LIVE = 5 /* s: a crystal answers only for somebody who has struck lately himself */,
  GUARD_MOST = 0.3 /* all shares that take away from a blow, together */, SAVE_MOST = 0.25 /* the same of the price of a skill */, LOW = 0.3 /* little life */, REST = 300 /* s: who was pulled back from death once waits so long for any other help of that kind */;
const P = (name, text, o, cost = '') => ({ name, text, ...(cost ? { cost } : {}), ...o });
export const SOUL_POWERS = {
  king: P('ร่างเหนียวคืนรูป', 'HP ต่ำกว่า 30% ฟื้น HP 10% ใน 5 วินาที รอ 90 วินาที', { on: 'low', heal: 0.1, t: 5, wait: 90 }),
  golem: P('ยืนหยัด', 'โดนโจมตีธรรมดาแล้วไม่ชะงัก', { on: 'when' }),
  darkboar: P('พุ่งชน', 'ตีโดนมีโอกาส 5% ทำให้มึน 1.2 วินาที รอ 5 วินาที', { on: 'hit', p: 0.05, t: 1.2, wait: 5 }),
  roc: P('ลมส่ง', 'ล้มศัตรูแล้วเดินเร็วขึ้น 15% นาน 3 วินาที', { on: 'kill', k: 0.15, t: 3 }),
  bear: P('หนังหมีสะท้าน', 'โดนตีใกล้มีโอกาส 40% คนตีมึน 1.2 วินาที รอ 6 วินาที', { on: 'near', p: 0.4, t: 1.2, wait: 6 }),
  monolith: P('ผิวหินสะท้อน', 'โดนตีใกล้ สะท้อนดาเมจ 1.2 เท่าของพลังโจมตีกลับไป รอ 3 วินาที', { on: 'near', p: 1, dmg: 1.2, wait: 3, el: 'earth' }),
  treant: P('รากรัดเท้า', 'โดนตีใกล้มีโอกาส 40% รากตรึงคนตี 1.5 วินาที รอ 8 วินาที', { on: 'near', p: 0.4, t: 1.5, wait: 8 }),
  toad: P('พิษคางคก', 'ตีโดนมีโอกาส 6% ติดพิษ 4 วินาที แรงวินาทีละ 0.4 เท่าของพลังโจมตี พร้อมกันได้ไม่เกิน 3 ตัว', { on: 'hit', p: 0.06, dot: 0.4, t: 4, wait: 0, n: 3, el: 'venom' }),
  antlion: P('หลุมทรายดูด', 'ตีโดนมีโอกาส 8% ศัตรูเดินช้าลง 2 วินาที บอสและมินิบอสตัวเดิมรอ 6 วินาที', { on: 'hit', p: 0.08, t: 2, wait: 0, great: 6 }),
  lizard: P('โล่กันศร', 'ดาเมจจากการโจมตีระยะไกล -12%', { on: 'when', far: 0.12 }),
  worm: P('เจาะเปลือก', 'ทุกการโจมตีทะลุเกราะ 30% ของมอนสเตอร์ธรรมดา', { on: 'when', pierce: [0.3, 0] }),
  alpha: P('สัญชาตญาณล่า', 'ตีโดนมีโอกาส 5% ตีเร็วขึ้น 20% นาน 5 วินาที รอ 15 วินาที', { on: 'hit', p: 0.05, haste: 0.2, t: 5, wait: 15 }),
  walrus: P('หนังหนา', 'ดาเมจจากการโจมตีระยะใกล้ -12%', { on: 'when', near: 0.12, weak: ['fire', 0.08] }, 'ดาเมจจากศัตรูธาตุไฟ +8%'),
  mammoth: P('ไอเย็นพันปี', 'โดนตีใกล้มีโอกาส 40% แช่แข็งคนตี 1.5 วินาที รอ 8 วินาที', { on: 'near', p: 0.4, t: 1.5, wait: 8 }),
  cerberus: P('ไฟสามหัว', 'ตีโดนมีโอกาส 5% ลูกไฟระเบิดใส่เป้า แรง 3 เท่าของพลังโจมตี รอ 3 วินาที', { on: 'hit', p: 0.05, dmg: 3, r: 1.8, wait: 3, el: 'fire' }),
  titan: P('เกราะลาวาระเบิด', 'โดนโจมตีมีโอกาส 35% ไฟระเบิดรอบตัว แรง 2 เท่าของพลังโจมตี และติดไฟ รอ 6 วินาที', { on: 'struck', p: 0.35, dmg: 2, r: 2.5, wait: 6, el: 'fire' }),
  phoenix: P('คืนชีพจากเถ้า', 'HP หมดแล้วฟื้นทันทีด้วย HP 20% รอ 20 นาที', { on: 'when', back: 0.2, wait: 1200 }),
  drake: P('อุกกาบาตเพลิง', 'ตีโดนมีโอกาส 3% อุกกาบาตตกใส่เป้า แรง 5 เท่าของพลังโจมตี รอ 4 วินาที', { on: 'hit', p: 0.03, dmg: 5, r: 2.4, wait: 4, el: 'fire' }),
  scarecrow: P('คำสาปหุ่นฟาง', 'โดนตีใกล้มีโอกาส 40% คนตีโจมตีเบาลง 15% นาน 4 วินาที บอสและมินิบอส 8% รอ 6 วินาที', { on: 'near', p: 0.4, k: [0.15, 0.08], t: 4, wait: 6 }),
  gargoyle: P('ม่านศิลากันเวท', 'ท่าเวทที่โดนเบาลงครึ่งหนึ่ง 1 ครั้ง รอ 15 วินาที', { on: 'when', half: 1, save: -0.1, wait: 15 }, 'สกิลใช้ SP +10%'),
  dullahan: P('แผลฉกรรจ์', 'ตีโดนมีโอกาส 6% เลือดไหล 4 วินาที แรงวินาทีละ 0.8 เท่าของพลังโจมตี พร้อมกันได้ไม่เกิน 3 ตัว', { on: 'hit', p: 0.06, dot: 0.8, t: 4, wait: 0, n: 3, el: 'blood' }),
  lich: P('ปัญญาไร้กาล', 'สกิลใช้ SP -12%', { on: 'when', save: 0.12 }),
  oni: P('กระบองกวาด', 'ตีธรรมดาโดนศัตรูรอบเป้าเพิ่มอีก 3 ตัว ตัวละ 50% ของดาเมจ', { on: 'when', n: 3, r: 1.8, k: 0.5 }),
  ninetail: P('กระจกจิ้งจอก', 'โดนท่าเวทมีโอกาส 20% รับครึ่งเดียว อีกครึ่งสะท้อนกลับไม่เกิน 3 เท่าของพลังโจมตี รอ 6 วินาที', { on: 'when', p: 0.2, half: 1, dmg: 3 /* never more than this */, wait: 6, el: 'fire' }),
  loong: P('เมฆาคุ้มกาย', 'ดาเมจจากท่าเวททุกชนิด -15%', { on: 'when', magic: 0.15 }),
  tiger: P('สายฟ้าเก้าฟ้า', 'ตีโดนมีโอกาส 4% ฟ้าผ่าศัตรูใกล้กัน 3 ตัว แรงตัวละ 3 เท่าของพลังโจมตี รอ 3 วินาที', { on: 'hit', p: 0.04, dmg: 3, r: 5, n: 3, wait: 3, el: 'storm' }),
  centipede: P('เกล็ดพิษ', 'โดนตีใกล้มีโอกาส 40% คนตีติดพิษ 5 วินาที แรงวินาทีละ 0.8 เท่าของพลังโจมตี รอ 4 วินาที', { on: 'near', p: 0.4, dot: 0.8, t: 5, wait: 4, el: 'venom' }),
  maneater: P('ดูดวิญญาณ', 'ตีโดนมีโอกาส 10% ได้ SP คืน 2 รอ 4 วินาที', { on: 'hit', p: 0.1, sp: 2, wait: 4 }),
  arachne: P('ใยล่าเหยื่อ', 'ดาเมจ +8% ใส่ศัตรูที่ช้าลง ติดพิษ หรือเลือดไหล', { on: 'when', k: 0.08 }),
  kraken: P('หมึกดำ', 'โดนโจมตีมีโอกาส 40% ศัตรูรอบตัวช้าลง 3 วินาที รอ 8 วินาที', { on: 'struck', p: 0.4, r: 3, t: 3, wait: 8 }),
  wyrm: P('เขี้ยวกัดเกราะ', 'ทุกการโจมตีทะลุเกราะ 15% ของบอสและมินิบอส', { on: 'when', pierce: [0, 0.15] }),
  leviathan: P('คลื่นยักษ์', 'ตีโดนมีโอกาส 4% คลื่นซัดรอบเป้า แรง 4 เท่าของพลังโจมตี และช้าลง 1.5 วินาที รอ 4 วินาที', { on: 'hit', p: 0.04, dmg: 4, r: 2.6, slow: 1.5, wait: 4, el: 'frost' }),
  headsman: P('ลานประหาร', 'ดาเมจ +25% ใส่มอนสเตอร์ธรรมดาที่ HP เหลือน้อยกว่า 30%', { on: 'when', k: 0.25 }),
  boneking: P('เกราะกระดูก', 'โดนโจมตีมีโอกาส 25% รับดาเมจลดลง 30% นาน 6 วินาที รอ 30 วินาที', { on: 'struck', p: 0.25, k: 0.3, t: 6, wait: 30 }),
  minotaur: P('กระทืบพสุธา', 'ตีโดนมีโอกาส 4% แผ่นดินกระแทกรอบเป้า แรง 3 เท่าของพลังโจมตี และมึน 1.2 วินาที รอ 5 วินาที', { on: 'hit', p: 0.04, dmg: 3, r: 2.6, t: 1.2, wait: 5, el: 'earth' }),
  warchief: P('คำรามออกศึก', 'ตีโดนมีโอกาส 4% ดาเมจ +12% นาน 6 วินาที รอ 20 วินาที', { on: 'hit', p: 0.04, k: 0.12, t: 6, wait: 20 }),
  demonking: P('ร่างอสูรไม่ไหวติง', 'ไม่ติดแช่แข็งและไม่กลายเป็นหิน', { on: 'when', free: ['freeze', 'stone'], weak: ['holy', 0.08] }, 'ดาเมจจากศัตรูธาตุแสง +8%'),
  arbiter: P('ตราพิพากษา', 'ตีโดนมีโอกาส 5% เป้าหมายรับดาเมจจากทุกคน +10% นาน 4 วินาที เป้าเดิมรอ 8 วินาที', { on: 'hit', p: 0.05, k: 0.1, t: 4, wait: 0, again: 8 }),
  sobek: P('กัดกินชีวิต', 'ตีโดนมีโอกาส 5% ฟื้น HP 5% รอ 10 วินาที', { on: 'hit', p: 0.05, heal: 0.05, wait: 10 }),
  emperor: P('พิษจักรพรรดิ', 'ตีโดนมีโอกาส 8% ติดพิษร้าย 4 วินาที แรงวินาทีละ 1.2 เท่าของพลังโจมตี พร้อมกันได้ไม่เกิน 3 ตัว', { on: 'hit', p: 0.08, dot: 1.2, t: 4, wait: 0, n: 3, el: 'venom' }),
  fallen: P('ปีกตกสวรรค์', 'HP ต่ำกว่า 30% ระหว่างสู้ ดาเมจ +20% นาน 10 วินาที รอ 60 วินาที', { on: 'low', k: 0.2, t: 10, wait: 60 }),
  zenith: P('ทัณฑ์สวรรค์', 'ตีโดนมีโอกาส 4% ลำแสงลงใส่ 3 ตัว แรงตัวละ 6 เท่าของพลังโจมตี และสุ่มให้ช้าลง ติดไฟ ติดพิษ หรือเลือดไหล รอ 3 วินาที', { on: 'hit', p: 0.04, dmg: 6, r: 5, n: 3, dot: 0.8, t: 2, wait: 3, el: 'holy' }),
  // ---- the small ones of ordinary creatures: about half as likely as those of the great ones, and weaker
  slime: P('เมือกหนืด', 'ตีโดนมีโอกาส 4% ศัตรูเดินช้าลง 1.5 วินาที บอสและมินิบอสตัวเดิมรอ 6 วินาที', { on: 'hit', as: 'antlion', p: 0.04, t: 1.5, wait: 0, great: 6, el: 'frost' }),
  wasp: P('เหล็กในต่อ', 'ตีโดนมีโอกาส 3% ติดพิษ 4 วินาที แรงวินาทีละ 0.2 เท่าของพลังโจมตี พร้อมกันได้ไม่เกิน 3 ตัว', { on: 'hit', as: 'gash', p: 0.03, dot: 0.2, t: 4, wait: 0, n: 3, el: 'venom' }),
  hedgehog: P('ขนหนาม', 'โดนตีใกล้มีโอกาส 50% สะท้อนดาเมจ 0.4 เท่าของพลังโจมตีกลับไป รอ 3 วินาที', { on: 'near', as: 'monolith', p: 0.5, dmg: 0.4, wait: 3, el: 'earth' }),
  shroom: P('สปอร์พิษ', 'โดนตีใกล้มีโอกาส 20% คนตีติดพิษ 4 วินาที แรงวินาทีละ 0.4 เท่าของพลังโจมตี รอ 4 วินาที', { on: 'near', as: 'centipede', p: 0.2, dot: 0.4, t: 4, wait: 4, el: 'venom' }),
  spider: P('เขี้ยวแมงมุม', 'ตีโดนมีโอกาส 3% ติดพิษ 4 วินาที แรงวินาทีละ 0.25 เท่าของพลังโจมตี พร้อมกันได้ไม่เกิน 3 ตัว', { on: 'hit', as: 'gash', p: 0.03, dot: 0.25, t: 4, wait: 0, n: 3, el: 'venom' }),
  steed: P('ฝีเท้านิลมังกร', 'ล้มศัตรูแล้วเดินเร็วขึ้น 8% นาน 3 วินาที', { on: 'kill', k: 0.08, t: 3 }),
  stump: P('รากเกี่ยวขา', 'โดนตีใกล้มีโอกาส 20% รากตรึงคนตี 1 วินาที รอ 10 วินาที', { on: 'near', as: 'treant', p: 0.2, t: 1, wait: 10 }),
  scorpion: P('หางแมงป่อง', 'ตีโดนมีโอกาส 3% ติดพิษ 4 วินาที แรงวินาทีละ 0.3 เท่าของพลังโจมตี พร้อมกันได้ไม่เกิน 3 ตัว', { on: 'hit', as: 'gash', p: 0.03, dot: 0.3, t: 4, wait: 0, n: 3, el: 'venom' }),
  mummy: P('ผ้าพันคำสาป', 'โดนตีใกล้มีโอกาส 20% คนตีโจมตีเบาลง 8% นาน 4 วินาที บอสและมินิบอส 4% รอ 8 วินาที', { on: 'near', as: 'scarecrow', p: 0.2, k: [0.08, 0.04], t: 4, wait: 8 }),
  cactus: P('หนามย้อน', 'โดนตีใกล้มีโอกาส 50% สะท้อนดาเมจ 0.6 เท่าของพลังโจมตีกลับไป รอ 3 วินาที', { on: 'near', as: 'monolith', p: 0.5, dmg: 0.6, wait: 3, el: 'earth' }),
  wolf: P('เขี้ยวฉีก', 'ตีโดนมีโอกาส 3% เลือดไหล 4 วินาที แรงวินาทีละ 0.3 เท่าของพลังโจมตี พร้อมกันได้ไม่เกิน 3 ตัว', { on: 'hit', as: 'gash', p: 0.03, dot: 0.3, t: 4, wait: 0, n: 3, el: 'blood' }),
  yeti: P('หมัดหิมะ', 'โดนตีใกล้มีโอกาส 20% คนตีมึน 0.8 วินาที รอ 10 วินาที', { on: 'near', as: 'bear', p: 0.2, t: 0.8, wait: 10 }),
  salamander: P('ลิ้นไฟ', 'ตีโดนมีโอกาส 3% ไฟลวก 3 วินาที แรงวินาทีละ 0.35 เท่าของพลังโจมตี พร้อมกันได้ไม่เกิน 3 ตัว', { on: 'hit', as: 'gash', p: 0.03, dot: 0.35, t: 3, wait: 0, n: 3, el: 'fire' }),
  imp: P('ลูกไฟซน', 'ตีโดนมีโอกาส 3% ลูกไฟระเบิดใส่เป้า แรง 1.5 เท่าของพลังโจมตี รอ 4 วินาที', { on: 'hit', as: 'cerberus', p: 0.03, dmg: 1.5, r: 1.5, wait: 4, el: 'fire' }),
  turtle: P('ไอร้อนใต้กระดอง', 'โดนโจมตีมีโอกาส 18% ไอร้อนพุ่งรอบตัว แรง 1 เท่าของพลังโจมตี รอ 8 วินาที', { on: 'struck', as: 'vent', p: 0.18, dmg: 1, r: 2.2, wait: 8, el: 'fire' }),
  dragon: P('ลมหายใจเพลิง', 'ตีโดนมีโอกาส 2% เปลวไฟระเบิดใส่เป้า แรง 2.5 เท่าของพลังโจมตี รอ 5 วินาที', { on: 'hit', as: 'cerberus', p: 0.02, dmg: 2.5, r: 1.8, wait: 5, el: 'fire' }),
  bat: P('จิบเลือด', 'ตีโดนมีโอกาส 3% ฟื้น HP 2% รอ 10 วินาที', { on: 'hit', as: 'sobek', p: 0.03, heal: 0.02, wait: 10 }),
  warlock: P('ดูดมนตร์', 'ตีโดนมีโอกาส 5% ได้ SP คืน 1 รอ 4 วินาที', { on: 'hit', as: 'maneater', p: 0.05, sp: 1, wait: 4 }),
  tigerling: P('ประกายลายเมฆ', 'ตีโดนมีโอกาส 2% ฟ้าผ่าศัตรูใกล้กัน 2 ตัว แรงตัวละ 1.5 เท่าของพลังโจมตี รอ 4 วินาที', { on: 'hit', as: 'tiger', p: 0.02, dmg: 1.5, r: 4, n: 2, wait: 4, el: 'storm' }),
  eel: P('ไฟฟ้าใต้น้ำ', 'ตีโดนมีโอกาส 2% กระแสไฟช็อตศัตรูใกล้กัน 2 ตัว แรงตัวละ 1.5 เท่าของพลังโจมตี รอ 4 วินาที', { on: 'hit', as: 'tiger', p: 0.02, dmg: 1.5, r: 4, n: 2, wait: 4, el: 'storm' }),
  puffer: P('พองหนาม', 'โดนตีใกล้มีโอกาส 50% สะท้อนดาเมจ 0.7 เท่าของพลังโจมตีกลับไป รอ 3 วินาที', { on: 'near', as: 'monolith', p: 0.5, dmg: 0.7, wait: 3, el: 'frost' }),
  shark: P('ฟันฉลาม', 'ตีโดนมีโอกาส 3% เลือดไหล 4 วินาที แรงวินาทีละ 0.45 เท่าของพลังโจมตี พร้อมกันได้ไม่เกิน 3 ตัว', { on: 'hit', as: 'gash', p: 0.03, dot: 0.45, t: 4, wait: 0, n: 3, el: 'blood' }),
  mantis: P('คมเคียว', 'ตีโดนมีโอกาส 3% เลือดไหล 4 วินาที แรงวินาทีละ 0.4 เท่าของพลังโจมตี พร้อมกันได้ไม่เกิน 3 ตัว', { on: 'hit', as: 'gash', p: 0.03, dot: 0.4, t: 4, wait: 0, n: 3, el: 'blood' }),
  cobra: P('พิษงูทอง', 'ตีโดนมีโอกาส 4% ติดพิษ 4 วินาที แรงวินาทีละ 0.6 เท่าของพลังโจมตี พร้อมกันได้ไม่เกิน 3 ตัว', { on: 'hit', as: 'gash', p: 0.04, dot: 0.6, t: 4, wait: 0, n: 3, el: 'venom' }),
  orcaxe: P('ขวานกระแทก', 'ตีโดนมีโอกาส 3% ทำให้มึน 0.8 วินาที รอ 5 วินาที', { on: 'hit', as: 'darkboar', p: 0.03, t: 0.8, wait: 5 }),
  icefiend: P('ไอเย็นอสูร', 'โดนตีใกล้มีโอกาส 20% แช่แข็งคนตี 1 วินาที รอ 10 วินาที', { on: 'near', as: 'mammoth', p: 0.2, t: 1, wait: 10 }),
  gorgon: P('ตาศิลา', 'โดนตีใกล้มีโอกาส 20% คนตีกลายเป็นหิน 1 วินาที รอ 10 วินาที', { on: 'near', as: 'petrify', p: 0.2, t: 1, wait: 10 }),
  skyspear: P('หอกแสง', 'ตีโดนมีโอกาส 2% หอกแสงพุ่งลงใส่เป้า แรง 3 เท่าของพลังโจมตี รอ 5 วินาที', { on: 'hit', as: 'spear', p: 0.02, dmg: 3, r: 1.6, wait: 5, el: 'holy' }),
};
/** those of the crystals and those of the hats of the bosses (trophies.js), which are called by the name of the hat: a fight knows no difference */
export const POWERS = { ...SOUL_POWERS, ...HELM_POWERS };
/** the power of a hat, or null */
export const helmPower = key => { const id = base(key); return id && Object.hasOwn(HELM_POWERS, id) ? HELM_POWERS[id] : null; };
/** the power of a crystal, or null: many of ordinary creatures have none */
export const soulPower = kind => Object.hasOwn(SOUL_POWERS, kind) ? SOUL_POWERS[kind] : null;
/** the kinds whose power he has now, and the hat of a boss on his head. The same crystal twice is one power */
export const powersOn = t => { const o = new Set([...soulsOn(t)].filter(soulPower)); if (t && helmPower(t.hat)) o.add(base(t.hat)); return o; };
/** what his skills cost with them: times the usual price */
export const priceOf = on => { let k = 0; for (const s of on) k += POWERS[s].save || 0; return 1 - Math.min(SAVE_MOST, k); };
/** does one of them keep this away from him altogether (ills.js)? */
export const freeOf = (on, ill) => { for (const s of on) if (POWERS[s].free?.includes(ill)) return true; return false; };
/** how much of the armour of a foe is left for him. great = a boss or a mini-boss */
export const armourOf = (on, great) => { let k = 1; for (const s of on) k *= 1 - (POWERS[s].pierce?.[+!!great] || 0); return k; };
/** what is left of a blow of this sort: way = { near, far, magic }, el = the element of the foe, bone = the armour of bones is up */
export const softer = (on, way, el, bone = false) => { let k = bone ? 1 - SOUL_POWERS.boneking.k : 1, up = 1; for (const s of on) { const q = POWERS[s]; for (const w of ['near', 'far', 'magic']) if (q[w] && way[w]) k *= 1 - q[w]; if (q.weak?.[0] === el) up += q.weak[1]; } return Math.max(1 - GUARD_MOST, k) * up; };
/** seconds between two of them for somebody who never stops striking */
export const pauseOf = q => (q.wait || 0) + (q.on === 'hit' ? SOUL_TICK / q.p : 0.6 / (q.p || 1));
