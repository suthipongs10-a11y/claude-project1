/**
 * Sanity checks for an uploaded profile blob. This keeps garbage, absurd numbers and oversized
 * payloads out of the database. It does NOT make the game cheat-proof: the battle sim and
 * summons still run on the client in stage 1, so a determined player can forge a plausible save.
 * See docs/ONLINE_ROADMAP_TH.md for the server-authoritative stages.
 *
 * Deliberately lenient about unknown fields so a new client feature does not need a server
 * release; strict about types and bounds on the fields that matter for progress.
 */

export const SUPPORTED_SCHEMAS = [1] as const;

export const LIMITS = {
  depth: 48,
  string: 20_000,
  arrayLen: 50_000,
  resource: 1e12,
  roster: 5_000,
  items: 50_000,
  floor: 1_000_000,
  counter: 1e12,
};

export interface ValidationError { path: string; msg: string }
type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isInt = (v: unknown) => typeof v === 'number' && Number.isInteger(v);

/** generic walk: depth, string length, array length, finite numbers */
function walk(v: unknown, path: string, depth: number, errs: ValidationError[]) {
  if (errs.length > 20) return;
  if (depth > LIMITS.depth) { errs.push({ path, msg: 'nested too deeply' }); return; }
  if (typeof v === 'string') { if (v.length > LIMITS.string) errs.push({ path, msg: 'string too long' }); return; }
  if (typeof v === 'number') { if (!Number.isFinite(v) || Math.abs(v) > 1e15) errs.push({ path, msg: 'number out of range' }); return; }
  if (Array.isArray(v)) {
    if (v.length > LIMITS.arrayLen) { errs.push({ path, msg: 'array too long' }); return; }
    v.forEach((x, i) => walk(x, `${path}[${i}]`, depth + 1, errs));
    return;
  }
  if (isObj(v)) for (const k of Object.keys(v)) walk(v[k], `${path}.${k}`, depth + 1, errs);
}

export function validateProfile(data: unknown, schema: number): ValidationError[] {
  const errs: ValidationError[] = [];
  const need = (ok: boolean, path: string, msg: string) => { if (!ok) errs.push({ path, msg }); };
  if (!(SUPPORTED_SCHEMAS as readonly number[]).includes(schema)) return [{ path: 'schema', msg: `unsupported schema ${schema}` }];
  if (!isObj(data)) return [{ path: 'data', msg: 'must be an object' }];
  need(data.v === schema, 'data.v', 'must equal schema');
  need(typeof data.seed === 'string' && data.seed.length <= 200, 'data.seed', 'string <= 200 chars');
  need(isInt(data.uid) && (data.uid as number) >= 0 && (data.uid as number) <= LIMITS.counter, 'data.uid', 'non-negative integer');

  if (!isObj(data.res)) errs.push({ path: 'data.res', msg: 'must be an object' });
  else for (const [k, n] of Object.entries(data.res)) {
    need(typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= LIMITS.resource, `data.res.${k}`, `number in [0, ${LIMITS.resource}]`);
  }
  for (const [k, max] of [['roster', LIMITS.roster], ['items', LIMITS.items]] as const) {
    const a = data[k];
    if (!Array.isArray(a)) errs.push({ path: `data.${k}`, msg: 'must be an array' });
    else {
      need(a.length <= max, `data.${k}`, `at most ${max} entries`);
      a.forEach((x, i) => need(isObj(x), `data.${k}[${i}]`, 'must be an object'));
    }
  }
  need(isInt(data.rosterCap) && (data.rosterCap as number) >= 0 && (data.rosterCap as number) <= LIMITS.roster, 'data.rosterCap', `integer in [0, ${LIMITS.roster}]`);
  // ช่องค่ายซื้อเพิ่ม: only the server's own shop grants raise these (a client-made profile is refused on import, importSave.ts)
  if (data.campExtra !== undefined) need(isInt(data.campExtra) && (data.campExtra as number) >= 0 && (data.campExtra as number) <= 60 && (data.campExtra as number) % 5 === 0, 'data.campExtra', 'multiple of 5 in [0, 60]');
  if (data.campFull !== undefined) need(isInt(data.campFull) && (data.campFull as number) >= 12 && (data.campFull as number) <= 40, 'data.campFull', 'integer in [12, 40]');
  if (data.campPassUntil !== undefined) need(isInt(data.campPassUntil) && (data.campPassUntil as number) > 0 && (data.campPassUntil as number) <= 1e15, 'data.campPassUntil', 'positive integer ms');
  need(Array.isArray(data.formation) && (data.formation as unknown[]).length <= 16, 'data.formation', 'array of at most 16 slots');
  if (!isObj(data.stats)) errs.push({ path: 'data.stats', msg: 'must be an object' });
  else {
    const s = data.stats;
    for (const k of ['runs', 'clears', 'highestFloor', 'summons', 'wipes']) {
      if (s[k] === undefined) continue;
      need(isInt(s[k]) && (s[k] as number) >= 0 && (s[k] as number) <= LIMITS.counter, `data.stats.${k}`, 'non-negative integer');
    }
    need(isInt(s.highestFloor) && (s.highestFloor as number) <= LIMITS.floor, 'data.stats.highestFloor', `integer <= ${LIMITS.floor}`);
  }
  if (data.dex !== undefined) {
    if (!isObj(data.dex)) errs.push({ path: 'data.dex', msg: 'must be an object' });
    else for (const [k, r] of Object.entries(data.dex)) need(isInt(r) && (r as number) >= 0 && (r as number) <= 100, `data.dex.${k}`, 'small integer');
  }
  if (errs.length) return errs;
  walk(data, 'data', 0, errs);
  return errs;
}

/** what the server keeps alongside the blob for future features (never trusted for rewards) */
export const summarise = (data: Obj) => ({ highestFloor: Math.floor(Number((data.stats as Obj | undefined)?.highestFloor) || 0) });
