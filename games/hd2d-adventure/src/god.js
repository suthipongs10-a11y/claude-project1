// What the rank of God can do that nobody else can: hold off a part of the light of heaven. Rules only; the button and what is seen of it is aegis.js.
//
// Nobody asks for a level at Zenith's door (kind with `god: true`, far_pantheon.js): everybody's blows count in full, and armour, shields and quick feet work
// against him as against any other foe. He simply hits harder than anything else there is. A God stands it better, in two ways:
//  BODY  always: so much of a blow of such a foe does not reach him
//  AEGIS a skill of every class, with a name and a gift of its own: for a few seconds it holds off a part of the blows of every foe, from him and from everybody near
//        him, God or not. So a team is best led by Gods, and one of them among many others is worth a great deal
export const BODY = 0.25;
export const AEGIS = { off: 0.55, t: 7, cd: 40, r: 9 };
/** own = what only the one who calls it has of it, as in a blessing (field.js); heal = part of the life everybody in it gets back; sp = part of his SP */
export const SHIELD = {
  knight: { name: 'ปราการเทพสงคราม', say: 'ตัวเองกันได้มากกว่าเพื่อน และไม่มีอะไรทำให้ชะงัก', off: 0.65, own: { firm: true } },
  mage: { name: 'ม่านจักรวาล', say: 'ได้ SP คืน 40%', sp: 0.4 },
  archer: { name: 'วายุคุ้มเทพ', say: 'ตัวเองวิ่งเร็วขึ้น 25%', own: { per: { speed: 0.25 } } },
  priest: { name: 'อาณาเขตปฐมแสง', say: 'ทุกคนในวงได้ HP คืน 25%', heal: 0.25 },
  assassin: { name: 'ม่านรัตติกาล', say: 'ตัวเองหลบการโจมตีได้บ่อยขึ้น 20%', own: { per: { flee: 0.2 } } },
  merchant: { name: 'เกราะหลอมสวรรค์', say: 'ตัวเองได้เกราะที่รับดาเมจแทนอีก 4 หัวใจ', own: { stone: 4 } } };
/** the blessing it leaves. mine = on the one who called it */
export const aegis = (job, mine) => { const q = SHIELD[job]; return q ? { id: 'aegis', name: q.name, css: '#ffe9a8', t: AEGIS.t, mine: !!mine, off: mine && q.off || AEGIS.off, ...(mine ? q.own : null) } : null; };
/** how much of a blow arrives. K = the kind it comes from, god = is he one, boon = the blessing above, if it is on him */
export const arrives = (K, god, boon) => (god && K?.god ? 1 - BODY : 1) * (1 - (boon?.off || 0));
/** such a foe drinks the life of whoever falls near him: so much of all he has, once a while for each. A crowd that runs in again and again only feeds him */
export const FEED = { part: 0.001, r: 32, wait: 45 };
/** and a heart of stars beats in him: as long as anybody fights him he gets back so much of all he has, each second. A handful of Gods hardly keeps up with that, a big crowd leaves it behind */
export const HEART = 0.002;
