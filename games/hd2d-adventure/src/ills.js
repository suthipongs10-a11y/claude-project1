// What foes can do to a traveller besides taking life: nine bad states. Rules and words only, no page: what one sees and feels of them is in plight.js, and a move says with
// ill: [which, how often, seconds] what it may leave on whoever it really hits (horde_foes.js, and some older kinds).
//
// The three that hold him still (hard) are short, each of them is followed by some seconds in which no other can take hold, and whoever presses keys is free sooner: nobody is
// held until he dies. None of those that eat at his life takes the last of it.
const I = (name, css, text, o) => ({ name, css, text, ...o });
export const ILLS = {
  freeze: I('แช่แข็ง', '#9fe4ff', 'ขยับไม่ได้ โดนตีครั้งต่อไปแรงขึ้นและน้ำแข็งแตก', { hard: true, by: ['int', 'vit'], crack: 0.3 }),
  stone: I('กลายเป็นหิน', '#c9c2b4', 'ขยับไม่ได้ ดาเมจที่รับลดลง', { hard: true, by: ['int', 'vit'], stiff: 0.9, shell: 0.35 }),
  stun: I('มึน', '#ffd76a', 'ขยับไม่ได้ช่วงสั้น ๆ', { hard: true, by: ['vit', 'luk'] }),
  venom: I('ติดพิษ', '#b6f06a', 'HP ลดทีละน้อย', { by: ['vit', 'luk'], eat: 0.01 }),
  burn: I('ติดไฟ', '#ff9a4d', 'HP ลดเร็ว', { by: ['vit', 'agi'], eat: 0.015 }),
  bleed: I('เลือดไหล', '#ff7a7a', 'HP ลดทีละน้อย และลดเร็วขึ้นตอนวิ่ง', { by: ['vit', 'agi'], eat: 0.008, run: 2 }),
  curse: I('ติดคำสาป', '#c79bff', 'พลังโจมตีลดลง', { by: ['luk', 'int'], per: { might: -0.25 } }),
  hush: I('ติดใบ้', '#a9b7ff', 'ใช้สกิลไม่ได้ ตีธรรมดาได้', { by: ['vit', 'int'] }),
  blind: I('ตาบอด', '#8f95a8', 'HIT ลดลง', { by: ['dex', 'int'], per: { hit: -30 } }),
};
export const ILL_IDS = Object.keys(ILLS);
/** the key under which things and crystals hold one off (stats() of items.js): 0.3 = three in ten do not take hold */
export const numb = k => 'n_' + k, NUMBS = ILL_IDS.map(numb);
export const WARDED = 6 /* s after a hard one in which no other hard one takes hold */, SHAKE = 0.15 /* s less for every key pressed while held */, LOOSE = 0.5 /* of the time at least he is held, however quick */, POINT = 0.004 /* what a point of his better attribute is worth, the second one half */, BODILY = 0.5 /* no more than so much from attributes */, LAST = 0.06 /* of his life: what eats at it leaves so much */;
/** how well he holds it off, 0..1: A = his attributes, gear = what he has on (stats) */
export function resist(k, A, gear) { const [a, b] = ILLS[k].by, own = Math.min(BODILY, ((A?.[a] || 1) - 1) * POINT + ((A?.[b] || 1) - 1) * POINT / 2); return 1 - (1 - own) * (1 - Math.min(1, gear?.[numb(k)] || 0)); }
/** does it take hold? gap = levels the foe has on him. Answers with the seconds, 0 = no */
export function catches(ill, A, gear, gap = 0, rnd = Math.random) { const [k, p, t] = ill, r = resist(k, A, gear); if (rnd() >= p * (1 - r) * Math.min(1.3, Math.max(0.5, 1 + gap * 0.03))) return 0; return Math.round(t * (1 - r * 0.4) * 10) / 10; }
/** who protects from it, in words */
export const guards = k => ILLS[k].by.map(a => a.toUpperCase()).join(' และ ');

/** which move (its place among the skills) of the older kinds leaves what. The kinds of horde_foes.js say it themselves */
export const LEAVES = {
  scorpion: { 0: ['venom', 0.25, 5] }, mummy: { 1: ['curse', 0.3, 5] }, elephant: { 1: ['stun', 0.2, 1.2] }, ram: { 1: ['stun', 0.2, 1.2] }, frost: { 0: ['freeze', 0.15, 1.8], 1: ['freeze', 0.25, 2] }, yeti: { 0: ['stun', 0.2, 1.2], 1: ['freeze', 0.2, 1.8] },
  salamander: { 0: ['burn', 0.3, 4] }, imp: { 1: ['burn', 0.3, 4] }, turtle: { 0: ['burn', 0.3, 4] }, dragon: { 0: ['burn', 0.35, 5] }, crow: { 1: ['burn', 0.25, 4] }, medusa: { 1: ['venom', 0.3, 5] }, charwood: { 1: ['burn', 0.3, 4] }, puffer: { 1: ['bleed', 0.3, 5] },
  ghost: { 1: ['curse', 0.3, 5] }, bat: { 0: ['bleed', 0.25, 5] }, warlock: { 1: ['curse', 0.35, 6] }, lampghost: { 0: ['blind', 0.25, 5] }, monkey: { 0: ['stun', 0.15, 1.2] }, eel: { 2: ['stun', 0.25, 1.3] }, panda: { 0: ['stun', 0.2, 1.3] }, pirate: { 1: ['bleed', 0.3, 5] },
  hermit: { 2: ['curse', 0.3, 6] }, tigerling: { 1: ['bleed', 0.3, 6] }, jadelizard: { 2: ['stone', 0.2, 2] }, siren: { 0: ['hush', 0.35, 4], 1: ['curse', 0.3, 6] }, jadelion: { 2: ['stun', 0.3, 1.4] }, brood: { 1: ['venom', 0.35, 6] }, moth: { 0: ['venom', 0.35, 6], 1: ['blind', 0.3, 6] },
  angler: { 2: ['blind', 0.35, 6] }, mantis: { 1: ['bleed', 0.35, 6] }, shark: { 1: ['bleed', 0.35, 6] }, beetle: { 1: ['stun', 0.25, 1.4] }, nautilus: { 3: ['blind', 0.4, 6] }, vulture: { 2: ['blind', 0.3, 6] }, bonehound: { 1: ['bleed', 0.35, 6] }, tidelord: { 3: ['stun', 0.3, 1.4] },
  reaper: { 2: ['curse', 0.4, 7] }, bonebow: { 0: ['bleed', 0.3, 6] }, seadrake: { 1: ['freeze', 0.3, 2.2] }, dread: { 4: ['curse', 0.4, 7] }, scarab: { 2: ['blind', 0.35, 6] }, sandguard: { 1: ['curse', 0.35, 7] }, cobra: { 2: ['venom', 0.4, 7] }, sphinx: { 1: ['stone', 0.35, 2.4], 2: ['hush', 0.35, 4] },
  acolyte: { 1: ['blind', 0.35, 6] }, djinn: { 0: ['burn', 0.35, 5], 1: ['hush', 0.35, 4] }, legion: { 3: ['stun', 0.35, 1.4] }, anubis: { 3: ['curse', 0.4, 7] }, skybow: { 1: ['blind', 0.35, 6] }, seraph: { 0: ['burn', 0.4, 6] }, warden: { 3: ['stun', 0.35, 1.5] },
};
/** what the moves of this kind can leave, each once */
export const illsOf = K => [...new Set((K?.skills || []).map(s => s.ill?.[0]).filter(Boolean))];
