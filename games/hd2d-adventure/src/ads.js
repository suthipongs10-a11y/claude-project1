// Is this an advertisement for another place? Chat, rooms, signs and names may not carry the address of a web site, nor the names of gambling houses. The server
// asks this for everything that others get to read; the page asks it too, only to say so before anything is sent. No browser in here: node uses it as it is.
//
// It looks at what the eye reads, not at the letters: wide letters, letters of other alphabets that look the same, things that cannot be seen and a dot that is
// written as a word are put back first. What it cannot know is a name without any address: for those the owner keeps a list of his own (guard.mjs, rules.bad).

/** letters that look like Latin ones */
const TWIN = { а: 'a', в: 'b', с: 'c', е: 'e', һ: 'h', і: 'i', ј: 'j', к: 'k', ӏ: 'l', м: 'm', н: 'h', о: 'o', р: 'p', ѕ: 's', т: 't', υ: 'u', ν: 'v', ѡ: 'w', х: 'x', у: 'y', α: 'a', β: 'b', ε: 'e', ι: 'i', κ: 'k', ο: 'o', ρ: 'p', τ: 't', χ: 'x', γ: 'y', ɢ: 'g', ɪ: 'i', ʟ: 'l', ɴ: 'n', ʀ: 'r', ı: 'i' };
/** as the eye reads it */
export const fold = s => String(s ?? '').slice(0, 4000).normalize('NFKC').toLowerCase().replace(/[\p{Cf}\p{Cc}\p{DI}\p{Co}\p{Cn}\p{Cs}\u2800]/gu, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFKC')
  .replace(/[\u0370-\u052f\u0262-\u029f\u0131]/g, c => TWIN[c] || c).replace(/[๐-๙]/g, c => c.charCodeAt(0) - 0xe50).replace(/[。․·•∙⋅‧・｡●]/g, '.').replace(/[‐-―−]/g, '-').replace(/เว็?[บปพ]/g, 'เว็บ').replace(/\s+/g, ' ');
/** and with nothing in between */
const tight = t => t.replace(/[^\p{L}\p{M}\p{N}]/gu, '');

/** endings nobody types by accident. Those that are also words people end a sentence with (me, to, it, is, in, no, so ...) are not among them: for these see SHORT */
const SURE = 'com|net|org|xyz|info|biz|co\\.th|in\\.th|or\\.th|co\\.id|com\\.\\w\\w', END = `${SURE}|site|asia|website|bet|casino|poker|space|icu|mobi|ru|cn|pw|network`, SOFT = 'shop|store|club|vip|top|fun|live|pro|app|dev|games?|io|cc|ws|world|click|link|tech|cloud|tv|win|vn|ph|gg|co|one|life';
const LINKS = [/h[tx]{2}ps?\s*:/, /(?<![a-z0-9])www\s?\./, new RegExp(`(?<![a-z0-9-])[a-z0-9][a-z0-9-]+\\.(${END})(?![a-z0-9-])`), new RegExp(`[\\u0e01-\\u0e4e]{2,}\\.(${SURE.replace('net|', '')})(?![a-z0-9-])`), /\.ไทย(?![\u0e01-\u0e4e])/, /* endings that are words too, or what comes after somebody's name: only behind a long name, or with more after it */ new RegExp(`(?<![a-z0-9-])(?=[a-z0-9-]*[a-z])[a-z0-9-]{6,}\\.(${SOFT})(?![a-z0-9-])`), /(?<![a-z0-9-])(?=[a-z0-9-]*[a-z])[a-z0-9-]{4,}\.online(?![a-z0-9-])/, new RegExp(`(?<![a-z0-9-])(?=[a-z0-9-]*[a-z])[a-z0-9-]{2,}\\.(${SOFT}|online|me|to|in|us|eu|la|ai|ro|lol|page|today)/[a-z0-9]`), /(?<![a-z])(discord|fb|facebook)\s*[([{]?\s*(\.|dot|จุด|ดอท)\s*[)\]}]?\s*(gg|me|com)(?![a-z])/, /(?<![a-z0-9-])[a-z0-9-]{4,}\s*\.\s*(in|co|or)\s*\.\s*th(?![a-z])/, /(?<![a-z0-9-])[a-z0-9-]{4,}\s*[([{]\s*(\.|dot)\s*[)\]}]\s*[a-z]{2,}/, /(?<![a-z0-9-])(?=[a-z0-9-]*[a-z])[a-z0-9-]{6,}( \.\s?| dot )(online|shop|store|site|club)(?![a-z0-9-])/,
  /(?<![a-z0-9-])[a-z0-9-]+\.(com|net|io|gg|co)\s?\//, /* one letter */ /(?<![a-z0-9.-])[a-z0-9]\.(com|net|org|xyz)(?![a-z0-9-])/, /* letter by letter */ new RegExp(`(?<![a-z0-9])(?:[a-z0-9]\\s){2,}[a-z0-9]\\.(${SURE})(?![a-z0-9-])`)];
/** the short ones, with an ending that is a word elsewhere */
const SHORT = /(?<![a-z0-9-])(bit\.ly|goo\.gl|cutt\.ly|lin\.ee|line\.me|t\.me|m\.me|wa\.me|youtu\.be|linktr\.ee|t\.ly|is\.gd|v\.gd|shorturl\.at|rebrand\.ly|heylink\.me|msha\.ke)(?![a-z0-9])/;
/** a dot that is written out, or set apart, before an ending that is sure */
const TLDS = { com: 'com', คอม: 'com', net: 'net', เน็ต: 'net', เน็ท: 'net', เนต: 'net', org: 'org', xyz: 'xyz' }, ALL = 'com|คอม|net|เน็ต|เน็ท|เนต|org|xyz', FEW = 'com|คอม|org|xyz', NOT = '(?![a-z0-9\\u0e01-\\u0e4e-])';
const SPELT = [/(?<=[a-z][a-z0-9-]{5,})(?:\s*\.\s*|\s*dot\s*)(net)(?![a-z0-9\u0e01-\u0e4e-]|\s*worth)/g, /(?<=[a-z][a-z0-9-]{3,})(?:\s+\.|\s*(?:จุด|点)\s*)(net|เน็ต)(?![a-z0-9\u0e01-\u0e4e-])/g, /\s*(?:ดอท|ดอต|ด็อท|ด็อต|ดอด)\s*(คอม|com)(?![a-z0-9])/g, /(?<=[a-z][a-z0-9-]{2,})\s*จุด\s?(คอม)(?!พิว|[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e])/g,
  new RegExp(`\\s*(?:ดอท|ดอต|ด็อท|ด็อต|ดอด)\\s*(${ALL})${NOT}`, 'g'), new RegExp(`\\s*(?<![a-z])dot\\s*(${FEW})${NOT}`, 'g'), new RegExp(`(?<=[a-z0-9])\\s*[([{<]\\s*(?:dot|ดอท|จุด|点|\\.)\\s*[)\\]}>]\\s*(${ALL})${NOT}`, 'g'), new RegExp(`(?<=[a-z][a-z0-9-]{2,})\\s*(?:จุด|点)\\s*(${FEW})${NOT}`, 'g'),
  /(?<=[a-z0-9])\s*\.\s*(com|xyz)(?![a-z0-9\u0e01-\u0e4e-])/g, /(?<=[a-z0-9-]{4})\s*\.\s*(คอม)(?!พิว|[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e])/g, /(?<=[a-z0-9])\s*\.\s*(c\s?o\s?m|n\se\st|o\s?r\s?g|x\s?y\s?z)(?![a-z0-9-])/g, /(?<=[a-z0-9]{3})[*_|,](com)(?![a-z0-9\u0e01-\u0e4e-])/g];
/** houses that send people into every chat. `tight`: also with anything in between */
const HOUSES = /(?<![a-z])(ufa\s?\d{2,}|sagame|casino|baccarat|sbobet|betflix?|pg\s?slot|slot\s?xo(?![a-z])|fun88|dafabet)|(?<![a-z\d])[mw]88(?!\d)|(?<![a-z])p[\s._-]*g[\s._-]*s[\s._-]*l[\s._-]*o[\s._-]*t(?![a-z])/, HIDDEN = /ufabet|joker123|sbobet|บาคาร่า|คาสิโน|แทงบอล|แทงหวย|หวยออนไลน์|เว็บพนัน|พนันออนไลน์|เว็บสล็อต|สล็อตเว็บ|(?<!\d|มี)สล็อตออนไลน์|(?<!\d|มี)สล็อตแตกง่าย|เว็บตรงไม่ผ่าน|เว็บหวย/;
/** where this game itself lives, and its page: naming these is no advertisement. A path with a dot in it may hide another address */
const OURS = /(?<![\w.-])(https?:\/\/)?((www\.|play\.)?(ragalpha|godclassonline)\.com(?![\w.-]*\w\.|[\w-]|@)|(www\.|m\.|web\.)?(facebook|fb)\.com\/godclassonline(?![\w.-]))([/?#][^\s,@.]*)?(?![^\s,@]*\.\w)/gi;
export const strip = s => s.replace(OURS, ' ');

const ip = t => [...t.matchAll(/(?<![\d.])(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?![\d.])/g)].some(m => m.slice(1).every(v => +v < 256) && (+m[1] > 29 && +m[4] && m.slice(1).filter(v => +v > 99).length > 1 || +m[1] > 9 && (/^:\d{2,5}(?!\d)/.test(t.slice(m.index + m[0].length)) || /(ip|server|เซิร์ฟ\S{0,8}|เซิฟ\S{0,8}|เข้า)\s*:?\s*$/.test(t.slice(0, m.index)))));
/** the owner's list, as it is kept: one text. -> the words in it, as they are looked for */
export const LEAST = 3, MANY = 200, listOf = s => [...new Set(String(s ?? '').split(/[\n,]+/).map(w => tight(fold(w))).filter(w => [...w].length >= LEAST))].slice(0, MANY);
/** true: this is the address or the name of another place. bad = what listOf() made of the owner's list */
export function advert(s, bad = []) {
  if (!s) return false; let t = strip(fold(s)); for (const re of SPELT) t = t.replace(re, (_, e) => '.' + (TLDS[e.replace(/\s/g, '')] || e)); const u = tight(t);
  return LINKS.some(re => re.test(t)) || SHORT.test(t) || ip(t) || HOUSES.test(t) || HIDDEN.test(u) || bad.some(w => u.includes(w)); }
/** what somebody reads who has tried */
export const NO_ADS = 'ส่งไม่ได้ ในข้อความมีชื่อเว็บหรือลิงก์', NO_SIGN = 'ใช้ชื่อนี้ไม่ได้ มีชื่อเว็บหรือลิงก์อยู่';
