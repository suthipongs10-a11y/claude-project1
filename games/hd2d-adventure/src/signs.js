// The little pictures in front of the lines of the menu. They are drawn by the style sheet alone, so the words of a line can go on changing as they like.
// One colour for each kind of thing: the traveller himself, other people, his creatures, trade, gifts, and what is only set once.
import { css } from './ui.js';

const ME = '#ffd98a', FOLK = '#9fd8ff', PET = '#a7e8b4', TRADE = '#ffc58f', GIFT = '#ffb3df', SET = '#d3cdf5';
/** line of the menu -> [colour, the lines of the picture on a field of 24 by 24] */
const SIGNS = {
  tTalk: [FOLK, 'M4 5.500h16v11H11.500L7 20.500v-4H4zM8 9.500h8M8 12.700h5'],
  tWho: [ME, 'M9 11a3.700 3.700 0 1 0 0-7.400A3.700 3.700 0 0 0 9 11zM2.500 20c.3-3.900 2.900-6 6.500-6 1.400 0 2.700.3 3.700.9M14.500 17.500h7M18.800 14.500l3 3-3 3'],
  tBag: [ME, 'M7 8V7a5 5 0 0 1 10 0v1M5 8h14l1 12.500H4zM4.600 13.500h14.800M12 12v3.500'],
  tAt: [ME, 'M5 20v-6M12 20V4M19 20v-9M3 20h18'],
  tSk: [ME, 'M12 2.500l2.900 6 6.600.9-4.800 4.600 1.200 6.500-5.900-3.200-5.900 3.200 1.200-6.500-4.800-4.600 6.600-.9z'],
  tCls: [ME, 'M20 3.500l-1 4L9.500 17 7 14.500 16.500 5zM5.500 13l5.500 5.500M7.500 16.500l-4 4'],
  tLog: [ME, 'M5 4.500h10.500a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10.500M9 8.500h5.500'],
  tPet: [PET, 'M12 12.500c-3 0-5.500 2.700-5.500 5.200 0 1.600 1.200 2.300 2.600 2.300 1.100 0 1.900-.5 2.900-.5s1.800.5 2.900.5c1.400 0 2.600-.7 2.600-2.300 0-2.500-2.500-5.200-5.500-5.200zM5 13.200a1.700 2.100 0 1 0 0-4.200 1.700 2.100 0 0 0 0 4.200zM19 13.200a1.700 2.100 0 1 0 0-4.200 1.700 2.100 0 0 0 0 4.200zM9 8.700a1.700 2.200 0 1 0 0-4.400 1.700 2.200 0 0 0 0 4.400zM15 8.700a1.700 2.200 0 1 0 0-4.400 1.700 2.200 0 0 0 0 4.400z'],
  tPal: [FOLK, 'M9 11.500a3.300 3.300 0 1 0 0-6.600 3.300 3.300 0 0 0 0 6.600zM2.800 19.500c.3-3.500 2.700-5.500 6.200-5.500s5.900 2 6.200 5.500M15.500 5.200a3 3 0 0 1 0 5.900M17.300 14.400c2.300.6 3.700 2.300 3.900 5.100'],
  tGuild: [FOLK, 'M5 21V3M5 4h14l-3 4.500 3 4.500H5'],
  tSwap: [TRADE, 'M4 8.500h15M15.500 5l3.500 3.500-3.500 3.500M20 15.500H5M8.500 12L5 15.500 8.500 19'],
  tStall: [TRADE, 'M4 4h16l1.500 5.500a2.400 2.400 0 0 1-4.800 0 2.400 2.400 0 0 1-4.700 0 2.400 2.400 0 0 1-4.700 0 2.400 2.400 0 0 1-4.800 0zM5 12.500V20.500h14v-8M10 20.500V15.500h4v5'],
  tRoom: [FOLK, 'M3.500 4.500h12v8.500H9l-3 3v-3H3.500zM18 8.500h2.500V17H18v3l-3-3h-4.500v-1.500M7 8.700h.1M9.500 8.700h.1M12 8.700h.1'],
  tCash: ['#7fdcff', 'M7 4h10l4 5.500L12 20.500 3 9.500zM3 9.500h18M9 9.500l3 11 3-11-3-5.500z'],
  tPost: [GIFT, 'M4.500 11.500h15V20.500h-15zM3 7.500h18v4H3zM12 7.500v13M12 7.300C10.800 3.700 6.500 2.700 6 5.200c-.4 2 3 2.300 6 2.100zM12 7.300c1.200-3.600 5.500-4.600 6-2.100.4 2-3 2.300-6 2.100z'],
  tDuty: [SET, 'M5 8h9M18 8h1M5 16h1M10 16h9M16 10.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400zM8 18.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400z'],
  tKeys: [SET, 'M3 7h18v10.500H3zM6.500 10.500h.1M10 10.500h.1M13.700 10.500h.1M17.300 10.500h.1M7.500 14h9'],
  tTurn: [SET, 'M4 12a8 8 0 1 0 2.600-5.900M4 4v4.500h4.500'],
  tLock: [SET, 'M6.500 11h11v9.500h-11zM8.500 11V8a3.500 3.500 0 0 1 7 0v3M12 14.500v2.500'],
  tDay: [SET, 'M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z'],
  tSnd: [SET, 'M4 9.500v5h3.500l5 4.500V5l-5 4.500zM16 9a4.300 4.300 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11'],
  tNews: [SET, 'M4 10v4h3l8 4.500V5.500L7 10zM18 9a4.500 4.500 0 0 1 0 6M8 14.500l1.500 5h2.500l-1.200-4'],
  tLang: [SET, 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.700 2.500 4 5.500 4 9s-1.300 6.500-4 9c-2.700-2.500-4-5.500-4-9s1.300-6.500 4-9z'],
  tPow: [SET, 'M7 3h10v18H7zM10.500 18h3M13 7l-2.500 4h3L11 15'],
  tFull: [SET, 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5'],
};
const art = (c, d) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`)}")`;

css('signs-css', `#menu{background:rgba(12,20,16,.955)}#menu button{justify-content:flex-start;gap:10px;padding:0 12px 0 8px}#menu button::before{content:"";flex:none;width:29px;height:29px;border-radius:9px;background:var(--art) center/20px no-repeat,var(--tone)}#menu button>b,#menu button[data-m]::after{margin-left:auto}
${Object.entries(SIGNS).map(([id, [c, d]]) => `#menu #${id}{--art:${art(c, d)};--tone:${c}26}`).join('')}
@media (min-height:461px) and (max-height:1120px){.menu #menu{display:grid;grid-template-columns:1fr 1fr}}
@media (max-width:620px){#menu button{gap:8px;padding:0 8px 0 6px;font-size:16px;line-height:1.25}#menu button::before{width:27px;height:27px}}
@media (orientation:portrait) and (max-width:620px){#menu{left:8px;right:8px}}@media (max-width:384px){#menu button{gap:6px;padding:0 5px;font-size:15px}#menu button>b{font-size:13.5px}#menu button::before{width:25px;height:25px}}
@media (max-height:460px){#menu{gap:2px 4px}#menu button{min-height:39px}}@media (max-height:460px) and (min-width:720px){.menu #menu{grid-template-columns:repeat(4,1fr)}#menu button{gap:8px;padding:0 8px 0 6px;font-size:16px;line-height:1.25}}`);
