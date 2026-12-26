// What each companion can do that no other can: its POWER, which works as long as it is there, and its GREAT move, which comes now and then
// in a fight. An animal is born with neither. Both have to be taught, rank by rank, and it takes level, trust and points (pets.js).
// Tables and words only; what they do in the world is in pet.js (walking along) and mount.js (ridden).

const pc = v => `${Math.round(v * 100)}%`, some = v => String(Math.round(v * 10) / 10), fall = m => m > 50 ? 'ตกจากที่สูงแค่ไหนก็ไม่เจ็บ' : `ตกจากที่สูงไม่เกิน ${m} เมตรไม่เจ็บ`;
/** name, kind = what it is in one word where the name does not say it, badge = its strong point in two words, line = to somebody who does not have it yet,
 *  v = one set of numbers for each rank, foot = what it does walking along, ride = what it does under the saddle.
 *  up: height of the second jump against the first, wait: seconds until it works again, land: metres one may fall unhurt  dig, find: metres from one find to the next, rich: how much more often it is ore
 *  fins: faster swimming  ward: share of the harm of bad ground that stays away, ease: faster rest  dmg: share of the owner's attack  leap: his own jump  secs: how long one is frozen
 *  p: chance of a second look into the pockets  hp: share of life that comes back  water: seconds on the water, tail: faster on foot outside of a fight  def: share of a blow that never arrives, firm: is not thrown off, quick: what falls comes at once, block: seconds from one blow it takes to the next
 *  fly: seconds the wings climb, sink: metres a second while gliding  veil: how near one must come to be noticed (1 = as ever), first: how much harder the first blow out of hiding is */
export const POWERS = {
  slime: { name: 'เบาะเด้งดึ๋ง', badge: 'กระโดดสองชั้น', line: 'กดกระโดดซ้ำกลางอากาศ มันจะมารองให้เด้งขึ้นไปอีกที', v: [[0.55, 8, 11], [0.7, 6, 13], [0.85, 4, 99], [1, 2, 99], [1.2, 0, 99]].map(([up, wait, land]) => ({ up, wait, land })), foot: v => `กดกระโดดซ้ำกลางอากาศ มันจะมารองให้เด้งขึ้นอีก ${some(v.up * 1.68)} เมตร ${v.wait ? `ใช้ได้ทุก ${v.wait} วินาที` : 'ใช้ได้ทุกครั้งที่กระโดด'} ${fall(v.land)}` },
  boar: { name: 'จมูกนักขุด', badge: 'หาของเก่ง', line: 'ขุดเจอผลไม้ สมุนไพร หรือแร่ระหว่างทาง', v: [[230, 1], [190, 1], [155, 1.6], [125, 2.2], [100, 3]].map(([dig, rich]) => ({ dig, rich })), foot: v => `ขุดเจอของทุกราว ${v.dig} เมตร ทั้งตอนเดินไปด้วยกันและตอนขี่${v.rich > 1 ? ' เจอแร่บ่อยขึ้น' : ''}`, both: true },
  crab: { name: 'เพื่อนใต้น้ำ', badge: 'ว่ายน้ำเก่ง', line: 'ลงน้ำไปกับเราได้ พาว่ายเร็วขึ้น และงมของขึ้นมาให้', v: [[0.2, 160], [0.35, 140], [0.5, 120], [0.65, 100], [0.8, 80]].map(([fins, find]) => ({ fins, find })), foot: v => `ลงน้ำไปกับเรา ว่ายเร็วขึ้น ${pc(v.fins)} งมเจอของทุกราว ${v.find} เมตรที่ว่ายหรือเดินริมน้ำ` },
  shroom: { name: 'หมวกกันพิษ', badge: 'กันพิษ', line: 'พื้นพิษและพื้นไฟทำร้ายเราน้อยลง และฟื้น HP เร็วขึ้น', v: [[0.25, 0.3], [0.4, 0.6], [0.55, 0.9], [0.7, 1.2], [0.9, 1.5]].map(([ward, ease]) => ({ ward, ease })), foot: v => `พื้นพิษและพื้นไฟทำร้ายเราน้อยลง ${pc(v.ward)} ฟื้น HP เร็วขึ้น ${pc(v.ease / 3)} ถ้านั่งพักเร็วขึ้น ${pc(v.ease)}` },
  cactus: { name: 'หนามสะท้อน', badge: 'ใครตีเราเจ็บเอง', line: 'ศัตรูที่ตีใส่เราจะโดนหนามสวนกลับ ถึงเราจะหลบทัน', v: [1.5, 2.4, 3.3, 4.2, 5.4].map(dmg => ({ dmg, wait: 1.2 })), foot: v => `ศัตรูใกล้ตัวที่ตีใส่เราโดนหนามสวนกลับ ${pc(v.dmg)} ของพลังโจมตีเรา ตัวที่ยืนชิดมันโดนครึ่งหนึ่ง ถึงเราจะหลบทันก็ได้ผล` },
  wolf: { name: 'อุ้งเท้าหิมะ', badge: 'กระโดดสูง', line: 'กระโดดสูงขึ้น และตกจากที่สูงไม่เจ็บ', v: [[1.2, 11], [1.38, 13], [1.6, 99], [1.9, 99], [2.3, 99]].map(([jump, land]) => ({ jump, land, leap: 1 + (jump - 1) / 2 })), ride: v => `กระโดดสูงขึ้น ${pc(v.jump - 1)} ตกจากที่สูงแค่ไหนก็ไม่เจ็บ`, foot: v => `เรากระโดดสูงขึ้น ${pc(v.leap - 1)} ${fall(v.land)}` },
  frost: { name: 'ไอเย็นคุ้มกาย', badge: 'แช่แข็งผู้บุก', line: 'แช่แข็งศัตรูที่เข้ามาประชิดตัวเรา', v: [[12, 0.8], [10.5, 1], [9, 1.2], [7.5, 1.5], [6, 1.8]].map(([wait, secs]) => ({ wait, secs })), foot: v => `ทุก ${some(v.wait)} วินาที แช่แข็งศัตรูที่เข้ามาประชิดเรานาน ${some(v.secs)} วินาที บอสจะแค่ช้าลง` },
  salamander: { name: 'คมเพลิง', badge: 'อาวุธติดไฟ', line: 'จุดไฟบนอาวุธเรา การโจมตีครั้งต่อไประเบิดเป็นวง', v: [[8, 1], [7, 1.3], [6, 1.6], [5, 1.9], [4, 2.2]].map(([wait, dmg]) => ({ wait, dmg })), foot: v => `ทุก ${v.wait} วินาที การโจมตีครั้งต่อไปของเราระเบิดไฟเป็นวง แรง ${pc(v.dmg)} ของพลังโจมตี` },
  imp: { name: 'มือไวใจซน', badge: 'ล้วงของเพิ่ม', line: 'ล้วงของจากศัตรูที่ล้มได้อีกรอบ', v: [0.06, 0.09, 0.12, 0.16, 0.2].map(p => ({ p })), foot: v => `มีโอกาส ${pc(v.p)} ล้วงของจากศัตรูที่ล้มได้อีกรอบ ไม่รวมบอส` },
  ghost: { name: 'ดึงวิญญาณกลับ', badge: 'ช่วยชีวิต', line: 'ดึงเรากลับมาตอน HP กำลังจะหมด', v: [[600, 0.2], [510, 0.25], [420, 0.3], [330, 0.4], [240, 0.5]].map(([wait, hp]) => ({ wait, hp })), foot: v => `ตอน HP กำลังจะหมด มันจะดึงเรากลับมาพร้อม HP ${pc(v.hp)} ใช้ได้ทุก ${some(v.wait / 60)} นาที` },
  steed: { name: 'กีบเหนือน้ำ', badge: 'วิ่งบนน้ำ', line: 'วิ่งบนผิวน้ำได้ ยิ่งฝึกยิ่งไปได้ไกล', v: [[1.5, 0.04], [2.5, 0.06], [4, 0.08], [8, 0.1], [Infinity, 0.12]].map(([water, tail]) => ({ water, tail })), ride: v => v.water < 99 ? `วิ่งบนผิวน้ำได้ ${some(v.water)} วินาที แตะฝั่งแล้วแรงกลับมา` : 'วิ่งบนผิวน้ำได้ไม่จำกัด', foot: v => `เราวิ่งเร็วขึ้น ${pc(v.tail)} ตอนไม่ได้สู้` },
  elephant: { name: 'กำแพงเดินได้', badge: 'รับดาเมจแทน', line: 'รับดาเมจแทนเรา ฝึกสูงขึ้นโดนตีก็ไม่ตกหลัง', v: [[0.12, 14], [0.18, 12], [0.26, 10], [0.35, 8], [0.4, 6]].map(([def, block], i) => ({ def, block, firm: i > 0, quick: i > 1 })), ride: v => `รับดาเมจน้อยลง ${pc(v.def)}${v.firm ? ' โดนตีก็ไม่ตกหลัง' : ''}${v.quick ? ' ใช้งวงเก็บของตกให้ทันที' : ''}`, foot: v => `ทุก ${v.block} วินาที ยืนรับการโจมตีแทนเราหนึ่งครั้ง` },
  dragon: { name: 'ปีกเพลิง', kind: 'สกิลบิน', badge: 'บินได้', line: 'กดกระโดดค้างกลางอากาศเพื่อบิน ข้ามหน้าผาและแม่น้ำได้', v: [[1.5, 5.5, 12], [2.6, 4.6, 16], [4, 3.8, 99], [6, 3, 99], [8, 2, 99]].map(([fly, sink, land]) => ({ fly, sink, land })), ride: v => `กดกระโดดค้างกลางอากาศเพื่อบินขึ้น ${some(v.fly)} วินาที แล้วร่อนต่อ${v.sink < 2.5 ? 'ได้ไกลที่สุด' : v.sink < 4 ? 'ได้ไกล' : 'ได้อีกหน่อย'} ลงพื้นไม่เจ็บ`, foot: v => `กางปีกรับเราไว้ ${fall(v.land)}` },
  mare: { name: 'ย่างเท้าเงา', badge: 'พรางตัว', line: 'มอนสเตอร์สังเกตเห็นเราช้าลง', v: [[0.6, 0], [0.5, 0], [0.42, 0.3], [0.35, 0.4], [0.25, 0.5]].map(([veil, first]) => ({ veil, first })), ride: v => `มอนสเตอร์มองเห็นเราในระยะสั้นลง เหลือ ${pc(v.veil)} ของระยะเดิม`, foot: v => `มอนสเตอร์เห็นเราช้าลง เหลือ ${pc((1 + v.veil) / 2)} ของระยะเดิม${v.first ? ` ตีก่อนที่มันจะเห็น แรงขึ้น ${pc(v.first)}` : ''}` },
};
/** move = what the world does with it when it walks along, dmg = share of what the companion itself hits with, say = in words. Of those that carry a
 *  rider the same skill is under the key for dodging, with the numbers in riding.js. far, high = from how near it is used */
export const GREAT = {
  slime: { name: 'ตัวพองยักษ์', move: 'swell', dmg: 3, far: 6, high: 2, say: 'พองตัวยักษ์แล้วกระโดดทับเป็นวงกว้าง ศัตรูมึน 1 วินาที' },
  boar: { name: 'ขวิดทะลวง', move: 'gore', dmg: 2.6, far: 7, high: 1.2, say: 'วิ่งขวิดศัตรูทุกตัวในแนวจนกระเด็นและมึน' },
  crab: { name: 'ป้อมก้ามหิน', move: 'fort', dmg: 1, far: 6, high: 2, say: 'กางเกราะหนาให้เรา รับได้ 3 ครั้ง และผลักศัตรูรอบตัว' },
  shroom: { name: 'ทุ่งสปอร์', move: 'field', dmg: 3, far: 7, high: 2, say: 'ปล่อยทุ่งสปอร์ 5 วินาที ศัตรูในทุ่งโดนพิษ เรายืนในทุ่งแล้ว HP ฟื้น' },
  cactus: { name: 'พายุหนาม', move: 'storm', dmg: 3, far: 6, high: 2, say: 'หมุนตัวสาดหนามรอบทิศสามรอบ' },
  wolf: { name: 'หอนปลุกใจ', move: 'howl', dmg: 0, far: 9, high: 3, say: r => `หอนก้อง เราตีแรงขึ้น 15% นาน ${cry(r)} วินาที` },
  frost: { name: 'ยุคน้ำแข็ง', move: 'glacier', dmg: 2, far: 7, high: 2, say: 'แช่แข็งศัตรูทุกตัวรอบเรา 1.8 วินาที บอสจะแค่ช้าลง' },
  salamander: { name: 'อุกกาบาตลาวา', move: 'meteor', dmg: 3.4, far: 9, high: 3, say: 'เรียกอุกกาบาตตกใส่กลางฝูงแล้วไฟลุกต่อ' },
  imp: { name: 'ฝนเหรียญไฟ', move: 'coins', dmg: 4, far: 9, high: 3, say: 'โปรยเหรียญไฟแปดเหรียญ พุ่งตามศัตรูเอง' },
  ghost: { name: 'เกี่ยววิญญาณ', move: 'reap', dmg: 2.6, far: 8, high: 3, say: 'ฟันเคียวเงา ศัตรูที่ HP ต่ำกว่า 30% โดนแรงสองเท่า และดูด HP มาให้เรา' },
  steed: { name: 'พายุพันกีบ', move: 'gallop', dmg: 2.4, far: 8, high: 1.2, say: 'ควบทะลุศัตรูทั้งแนว แล้วเราวิ่งเร็วขึ้น 20% นาน 5 วินาที' },
  elephant: { name: 'กระทืบธรณี', move: 'stomp', dmg: 3.4, far: 6, high: 1.5, say: 'กระทืบพื้นเป็นวงกว้าง ศัตรูมึน 1.4 วินาที' },
  dragon: { name: 'ลมหายใจเพลิง', kind: 'พ่นไฟ', move: 'breath', dmg: 4.2, far: 5.5, high: 2, say: 'พ่นไฟเป็นแนวกว้างใส่ศัตรูตรงหน้า' },
  mare: { name: 'ผ่านเงา', move: 'phase', dmg: 3, far: 8, high: 1.5, say: 'หายตัวพุ่งทะลุศัตรู แล้วดูด HP มาให้เรา' },
};
/** what one says of somebody who has learned its power: 'บินได้' */
export const able = k => ({ cactus: 'สะท้อนหนามได้', salamander: 'จุดไฟบนอาวุธเราได้' })[k] || (b => /(ได้|เก่ง)$/.test(b) ? b : b + 'ได้')(POWERS[k].badge);
/** seconds the howl gives strength */
export const cry = r => 6 + 2 * r;
/** strength of the great move by its rank, and seconds between two of them walking along */
export const greatMight = r => r ? 0.6 + 0.1 * r : 0, EVERY = [34, 32, 30, 27, 24], SOON = 20;
export const greatSay = (k, r) => { const s = GREAT[k].say; return typeof s === 'function' ? s(Math.max(1, r)) : s; };
/** what the power does at rank r, in words: [[where, text]]. where: '' = always, 'ขี่', 'เดินด้วยกัน'. o = numbers that this one does better than the table */
export const powerSay = (k, r, o) => { const P = POWERS[k], v = { ...P.v[Math.max(1, r) - 1], ...o }; return P.ride ? [['ขี่', P.ride(v)], ['เดินด้วยกัน', P.foot(v)]] : [['', P.foot(v)]]; };
