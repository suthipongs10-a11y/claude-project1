/**
 * Living tower sky: which season / weather / light the tower painting shows right now.
 *
 * Pure and deterministic: the state is a function of the real calendar date and hour in Thailand
 * (UTC+7), never of Math.random or the player, so everybody sees the same sky. A day has two slots,
 * so the sky changes exactly twice a day:
 *   - day slot   06:00–17:59  → sunny / golden / grey daylight, depending on the weather
 *   - night slot 18:00–05:59  → moonlit night (belongs to the date it started on)
 *
 * Seasons follow a fantasy four-season cycle by calendar month (meteorological seasons, which also
 * line up with Thailand: the cool season is winter, the monsoon months are the stormy summer):
 *   spring มี.ค.–พ.ค. • summer มิ.ย.–ส.ค. • autumn ก.ย.–พ.ย. • winter ธ.ค.–ก.พ.
 * Weather is drawn from season odds (snow only in winter, thunderstorms mostly in summer).
 *
 * Special days live in SKY_EVENTS: a date range (MM-DD, may wrap the new year, or computed per year)
 * plus decoration layers the renderer knows how to draw and an optional forced weather.
 */

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type Weather = 'clear' | 'cloudy' | 'rain' | 'storm' | 'snow' | 'fog';
export type TimeOfDay = 'night' | 'day' | 'dawn' | 'dusk';
/** decoration layers the renderer (towerSky.ts) can draw on top of any sky */
export type Decor = 'lights' | 'wreath' | 'lanterns' | 'fullmoon';

export interface SkyEvent {
  id: string;
  /** inclusive 'MM-DD' range; may wrap the year end ('12-31' → '01-01') */
  from: string;
  to: string;
  /** for movable feasts: returns the [from, to] 'MM-DD' range for a given year instead of from/to */
  dates?: (year: number) => [string, string];
  decor: Decor[];
  weatherOverride?: Weather;
  timeOverride?: TimeOfDay;
  /** Thai name shown in the corner label */
  label: string;
}

/** Loy Krathong: the full moon of the 12th Thai lunar month, i.e. the full moon between 30 Oct and 29 Nov
 *  (Thai time). The Thai lunar calendar can put the festival a day before the astronomical full moon, so the
 *  range is the full-moon day ±1. */
export function loyKrathongDate(year: number): [string, string] {
  const SYN = 29.530588853 * 864e5;
  const EPOCH = Date.UTC(2000, 0, 21, 4, 40); // a known full moon
  const ICT = 7 * 36e5;
  const lo = Date.UTC(year, 9, 30);
  let k = Math.floor((lo - ICT - EPOCH) / SYN);
  while (EPOCH + k * SYN + ICT < lo) k++; // [lo, lo + 30 days) always holds exactly one or two; take the first
  const t = EPOCH + k * SYN + ICT;
  const day = Date.UTC(new Date(t).getUTCFullYear(), new Date(t).getUTCMonth(), new Date(t).getUTCDate());
  const md = (ms: number) => { const d = new Date(ms); return `${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
  return [md(day - 864e5), md(day + 864e5)];
}

/** Add a special day here: a few lines of data (+ optional art in towerSky.ts for a new decor kind). */
export const SKY_EVENTS: SkyEvent[] = [
  { id: 'christmas', from: '12-24', to: '12-26', decor: ['lights', 'wreath'], weatherOverride: 'snow', label: 'คริสต์มาส' },
  // around the full moon; lanterns rise from the valley, the sky is kept clear
  { id: 'loykrathong', from: '11-01', to: '11-01', dates: loyKrathongDate, decor: ['lanterns', 'fullmoon'], weatherOverride: 'clear', timeOverride: 'night', label: 'ลอยกระทง' },
];

export interface SkyState {
  season: Season;
  weather: Weather;
  time: TimeOfDay;
  event?: string;
  /** slot id ('2026-12-10/N'): the sky only changes when this changes */
  slot: string;
}

export const SEASON_TH: Record<Season, string> = { spring: 'ฤดูใบไม้ผลิ', summer: 'ฤดูร้อน', autumn: 'ฤดูใบไม้ร่วง', winter: 'ฤดูหนาว' };
const WEATHER_TH: Record<Weather, [string, string]> = { // [night, day]
  clear: ['คืนจันทร์กระจ่าง', 'แดดจ้า'],
  cloudy: ['เมฆดำครึ้ม', 'เมฆครึ้ม'],
  rain: ['ฝนพรำ', 'ฝนพรำ'],
  storm: ['พายุฝนฟ้าคะนอง', 'พายุฝนฟ้าคะนอง'],
  snow: ['หิมะโปรย', 'หิมะโปรย'],
  fog: ['หมอกลง', 'หมอกลง'],
};

/** corner label, e.g. "ฤดูหนาว • หิมะโปรย" or "คริสต์มาส • หิมะโปรย" */
export function skyLabel(s: Pick<SkyState, 'season' | 'weather' | 'time' | 'event'>): string {
  let w = WEATHER_TH[s.weather][s.time === 'night' ? 0 : 1];
  if (s.weather === 'clear' && s.time === 'dawn') w = 'ฟ้าแสงทอง';
  if (s.weather === 'clear' && s.time === 'dusk') w = 'ฟ้าสีอำพัน';
  if (s.weather === 'cloudy' && (s.time === 'dawn' || s.time === 'dusk')) w = 'เมฆแสงทอง';
  if (s.weather === 'clear' && s.time === 'night' && s.season === 'summer') w = 'คืนหิ่งห้อย';
  if (s.event === 'loykrathong') w = 'โคมลอยเต็มฟ้า';
  const ev = s.event && SKY_EVENTS.find(e => e.id === s.event);
  return `${ev ? ev.label : SEASON_TH[s.season]} • ${w}`;
}

export const TZ_OFFSET_H = 7;
export const SLOT_START_H = [6, 18] as const;

const pad = (n: number) => String(n).padStart(2, '0');

export function seasonOf(month: number): Season {
  return month >= 3 && month <= 5 ? 'spring' : month >= 6 && month <= 8 ? 'summer' : month >= 9 && month <= 11 ? 'autumn' : 'winter';
}

/** weather odds per season (weights; zero = never) */
export const WEATHER_ODDS: Record<Season, Record<Weather, number>> = {
  spring: { clear: 40, cloudy: 18, rain: 20, storm: 5, snow: 0, fog: 17 },
  summer: { clear: 34, cloudy: 10, rain: 24, storm: 32, snow: 0, fog: 0 },
  autumn: { clear: 34, cloudy: 28, rain: 20, storm: 3, snow: 0, fog: 15 },
  winter: { clear: 32, cloudy: 18, rain: 0, storm: 0, snow: 36, fog: 14 },
};

/** small string hash → [0, 1) (FNV-1a + a final avalanche) */
function hash01(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function pick<T extends string>(odds: Record<T, number>, u: number): T {
  const keys = Object.keys(odds) as T[];
  const tot = keys.reduce((a, k) => a + odds[k], 0);
  let x = u * tot;
  for (const k of keys) { x -= odds[k]; if (x < 0 && odds[k] > 0) return k; }
  return keys.filter(k => odds[k] > 0).at(-1)!;
}

/** the slot a moment falls in: its start date (Thai calendar) and half */
export function slotAt(ms: number): { y: number; m: number; d: number; half: 'D' | 'N'; start: number } {
  const t = new Date(ms + TZ_OFFSET_H * 36e5);
  const hr = t.getUTCHours();
  const day = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate());
  let half: 'D' | 'N' = 'D', startDay = day, startH: number = SLOT_START_H[0];
  if (hr < SLOT_START_H[0]) { half = 'N'; startDay = day - 864e5; startH = SLOT_START_H[1]; }
  else if (hr >= SLOT_START_H[1]) { half = 'N'; startH = SLOT_START_H[1]; }
  const sd = new Date(startDay);
  return { y: sd.getUTCFullYear(), m: sd.getUTCMonth() + 1, d: sd.getUTCDate(), half, start: startDay + (startH - TZ_OFFSET_H) * 36e5 };
}

/** when the current slot ends (ms epoch) */
export function nextChange(ms: number): number {
  const s = slotAt(ms);
  return s.start + 12 * 36e5;
}

export function inRange(md: string, from: string, to: string): boolean {
  return from <= to ? md >= from && md <= to : md >= from || md <= to;
}

export function eventOn(y: number, m: number, d: number): SkyEvent | undefined {
  const md = `${pad(m)}-${pad(d)}`;
  return SKY_EVENTS.find(e => { const [f, t] = e.dates ? e.dates(y) : [e.from, e.to]; return inRange(md, f, t); });
}

/** the sky everyone sees at moment `ms` */
export function skyStateAt(ms: number): SkyState {
  const s = slotAt(ms);
  const key = `${s.y}-${pad(s.m)}-${pad(s.d)}/${s.half}`;
  const season = seasonOf(s.m);
  const ev = eventOn(s.y, s.m, s.d);
  const weather = ev?.weatherOverride ?? pick(WEATHER_ODDS[season], hash01('w' + key));
  let time: TimeOfDay = 'night';
  if (s.half === 'D') {
    // a golden sky some mornings/evenings; rain, storm, snow and fog keep the grey daylight
    const u = hash01('t' + key);
    time = weather === 'clear' || weather === 'cloudy' ? (u < 0.18 ? 'dawn' : u < 0.36 ? 'dusk' : 'day') : 'day';
  }
  if (ev?.timeOverride) time = ev.timeOverride;
  return { season, weather, time, event: ev?.id, slot: key };
}

const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter'];
const WEATHERS: Weather[] = ['clear', 'cloudy', 'rain', 'storm', 'snow', 'fog'];
const TIMES: TimeOfDay[] = ['night', 'day', 'dawn', 'dusk'];
export interface SkyOverride { season?: Season; weather?: Weather; time?: TimeOfDay; event?: string | null; at?: string | number }

/** '?sky=winter-snow-night-christmas' (any order, any subset) → override; unknown words are ignored */
export function parseSkyParam(v: string | null | undefined): SkyOverride | undefined {
  if (!v) return undefined;
  const o: SkyOverride = {};
  for (const w of v.toLowerCase().split(/[-_,\s]+/)) {
    if ((SEASONS as string[]).includes(w)) o.season = w as Season;
    else if ((WEATHERS as string[]).includes(w)) o.weather = w as Weather;
    else if ((TIMES as string[]).includes(w)) o.time = w as TimeOfDay;
    else if (SKY_EVENTS.some(e => e.id === w)) o.event = w;
    else if (w === 'none') o.event = null;
  }
  return Object.keys(o).length ? o : undefined;
}

/** schedule state with a debug override applied on top */
export function resolveSky(ms: number, o?: SkyOverride): SkyState {
  const at = o?.at !== undefined ? (typeof o.at === 'number' ? o.at : Date.parse(o.at.length <= 16 ? o.at + ':00+07:00' : o.at)) : ms;
  const base = skyStateAt(Number.isFinite(at) ? at : ms);
  if (!o) return base;
  const ev = o.event === null ? undefined : o.event ?? (o.season || o.weather || o.time ? undefined : base.event);
  const evDef = ev ? SKY_EVENTS.find(e => e.id === ev) : undefined;
  const season = o.season ?? (evDef?.id === 'christmas' ? 'winter' : evDef?.id === 'loykrathong' ? 'autumn' : base.season);
  let weather = o.weather ?? evDef?.weatherOverride ?? base.weather;
  if (!o.weather && !WEATHER_ODDS[season][weather]) weather = 'clear';
  return {
    season,
    weather,
    time: o.time ?? evDef?.timeOverride ?? base.time,
    event: ev,
    slot: 'debug:' + JSON.stringify(o),
  };
}
