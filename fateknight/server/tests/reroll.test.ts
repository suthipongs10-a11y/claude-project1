/**
 * Repeat-and-pick: nothing here may be drawn again for free until a favourite outcome shows up.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { makeServer } from './helpers.js';
import { Q } from '../src/shared.js';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });
const setup = async () => { const s = await makeServer({}, { global: 100_000, cmdPerMin: 100_000 }); close = () => s.app.close(); return s; };

describe('no free rerolls', () => {
  it('a tower run left before its first floor comes back with the same map', async () => {
    const s = await setup();
    const pl = await s.player();
    const maps: string[] = [];
    for (let i = 0; i < 6; i++) {
      expect((await pl.cmd('startRun', { base: 0 })).body.ok).toBe(true);
      maps.push(JSON.stringify(pl.server().run!.map));
      expect((await pl.cmd('retreat', { useSeal: false })).body.ok).toBe(true);
      expect((await pl.cmd('closeRun', {})).body.ok).toBe(true);
    }
    expect(new Set(maps).size).toBe(1);
  });

  it('the imperial courier hands over one writ a day', async () => {
    const s = await setup();
    const p = (await s.player()).server();
    const now = Date.UTC(2026, 11, 14, 5), DAY = 86_400_000;
    expect(Q.empireFromEvent(p, 'seed-a', 4, now)).toBeDefined();
    expect(Q.empireFromEvent(p, 'seed-b', 4, now + 60_000)).toBeUndefined();
    expect(Q.empireFromEvent(p, 'seed-c', 4, now + DAY)).toBeDefined();
    expect(Q.questSave(p).held.length).toBe(2);
  });

  it('a burst on one revision is refused before any battle is re-simulated', async () => {
    const s = await setup();
    const pl = await s.player();
    const rev = pl.rev;
    const rs = await Promise.all(Array.from({ length: 20 }, () => pl.cmd('startRun', { base: 0 }, { baseRev: rev })));
    expect(rs.filter(r => r.status === 200).length).toBe(1);
    expect(rs.filter(r => r.status === 409).length).toBe(19);
  });
});
