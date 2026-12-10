import { describe, expect, it } from 'vitest';
import { eventOn, inRange, loyKrathongDate, nextChange, parseSkyParam, resolveSky, seasonOf, skyLabel, skyStateAt, slotAt, WEATHER_ODDS } from '../src/ui/skySchedule';

/** a Thai wall-clock time → epoch ms */
const th = (y: number, m: number, d: number, h = 0, min = 0) => Date.UTC(y, m - 1, d, h - 7, min);

describe('tower sky schedule', () => {
  it('is a pure function of the date and hour (same for everyone, no Math.random)', () => {
    const r = Math.random;
    for (let i = 0; i < 50; i++) {
      const t = th(2026, 1, 1) + i * 7.3 * 36e5;
      const a = skyStateAt(t);
      Math.random = () => 0.999; // a different random stream must not matter
      expect(skyStateAt(t)).toEqual(a);
      Math.random = r;
    }
  });

  it('changes at most twice a day, only at 06:00 and 18:00 Thai time', () => {
    for (let day = 0; day < 400; day += 3) {
      const t0 = th(2026, 1, 1) + day * 864e5;
      let changes = 0, prev = skyStateAt(t0);
      for (let min = 5; min < 24 * 60; min += 5) {
        const s = skyStateAt(t0 + min * 60e3);
        if (JSON.stringify(s) !== JSON.stringify(prev)) {
          changes++;
          const h = new Date(t0 + min * 60e3 + 7 * 36e5).getUTCHours();
          expect([6, 18]).toContain(min % 60 < 5 ? h : -1);
        }
        prev = s;
      }
      expect(changes).toBeLessThanOrEqual(2);
    }
  });

  it('night slot after midnight belongs to the previous evening', () => {
    expect(slotAt(th(2026, 12, 11, 2)).d).toBe(10);
    expect(slotAt(th(2026, 12, 11, 2)).half).toBe('N');
    expect(slotAt(th(2026, 12, 11, 7)).half).toBe('D');
    expect(skyStateAt(th(2026, 12, 11, 2)).slot).toBe(skyStateAt(th(2026, 12, 10, 19)).slot);
    expect(nextChange(th(2026, 12, 10, 19))).toBe(th(2026, 12, 11, 6));
    expect(nextChange(th(2026, 12, 10, 9))).toBe(th(2026, 12, 10, 18));
  });

  it('weather is always legal for the season (snow only in winter, storms mostly summer)', () => {
    const count: Record<string, Record<string, number>> = {};
    for (let i = 0; i < 4 * 365 * 2; i++) {
      const s = skyStateAt(th(2026, 1, 1, 9) + i * 12 * 36e5);
      if (!s.event) expect(WEATHER_ODDS[s.season][s.weather]).toBeGreaterThan(0);
      if (s.weather === 'snow') expect(s.season).toBe('winter');
      (count[s.season] ??= {})[s.weather] = (count[s.season][s.weather] ?? 0) + 1;
      if (s.time !== 'night') expect(s.time === 'day' || s.weather === 'clear' || s.weather === 'cloudy').toBe(true);
    }
    expect(count.summer.storm).toBeGreaterThan(count.spring.storm ?? 0);
    expect(count.winter.rain ?? 0).toBe(0);
    for (const se of ['spring', 'summer', 'autumn', 'winter']) expect(Object.keys(count[se]).length).toBeGreaterThan(2); // it does vary
  });

  it('seasons follow the calendar months', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(seasonOf)).toEqual(
      ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter']);
  });

  it('events: Christmas 24–26 Dec, snowing, starting with the 06:00 slot', () => {
    expect(skyStateAt(th(2026, 12, 23, 20)).event).toBeUndefined();
    expect(skyStateAt(th(2026, 12, 24, 3)).event).toBeUndefined(); // still the night of the 23rd
    for (const t of [th(2026, 12, 24, 8), th(2026, 12, 25, 20), th(2026, 12, 27, 5)]) {
      const s = skyStateAt(t);
      expect(s.event).toBe('christmas');
      expect(s.weather).toBe('snow');
      expect(skyLabel(s)).toBe('คริสต์มาส • หิมะโปรย');
    }
    expect(skyStateAt(th(2026, 12, 27, 7)).event).toBeUndefined();
  });

  it('events: Loy Krathong on the November full moon (±1 day), clear night', () => {
    // the real festival dates fall inside the computed range
    for (const [y, md] of [[2017, '11-03'], [2018, '11-22'], [2019, '11-11'], [2020, '10-31'], [2022, '11-08'], [2023, '11-27'], [2024, '11-15'], [2025, '11-05']] as const) {
      const [f, t] = loyKrathongDate(y);
      expect(inRange(md, f, t), `${y}: ${md} in ${f}..${t}`).toBe(true);
    }
    expect(loyKrathongDate(2026)).toEqual(['11-23', '11-25']);
    const s = skyStateAt(th(2026, 11, 24, 20));
    expect(s.event).toBe('loykrathong');
    expect(s.weather).toBe('clear');
    expect(s.time).toBe('night');
    expect(eventOn(2026, 11, 26)).toBeUndefined();
    expect(eventOn(2026, 11, 22)).toBeUndefined();
  });

  it('date ranges may wrap the new year', () => {
    expect(inRange('12-31', '12-30', '01-02')).toBe(true);
    expect(inRange('01-02', '12-30', '01-02')).toBe(true);
    expect(inRange('01-03', '12-30', '01-02')).toBe(false);
  });

  it('debug override: ?sky=winter-snow-night and partial overrides stay season-legal', () => {
    expect(parseSkyParam('winter-snow-night')).toEqual({ season: 'winter', weather: 'snow', time: 'night' });
    expect(parseSkyParam('christmas')).toEqual({ event: 'christmas' });
    expect(parseSkyParam('nonsense')).toBeUndefined();
    const s = resolveSky(th(2026, 7, 1, 20), { season: 'winter' });
    expect(WEATHER_ODDS.winter[s.weather]).toBeGreaterThan(0);
    expect(resolveSky(0, { event: 'christmas' })).toMatchObject({ event: 'christmas', weather: 'snow', season: 'winter' });
    expect(resolveSky(0, { at: '2026-12-25T20:00' }).event).toBe('christmas');
  });
});
