/**
 * A tiny validator for command arguments (the route body schema checks the envelope; each command
 * checks its own args here). Strict: unknown keys are rejected, strings are short and plain.
 */
export type Check = (v: unknown, path: string) => string | undefined;

/** ids the game produces: knight / item / writ / family / node ids, the public alias inside writ ids */
const ID = /^[A-Za-z0-9_\-:|.@/#+,]{1,160}$/;

/** names that reach Object.prototype through a plain-object lookup (p.stones[f], FATE_BY_ID[id], ...) */
const PROTO = /^(__proto__|constructor|prototype|hasOwnProperty|toString|valueOf)$/;
export const id: Check = (v, path) => (typeof v === 'string' && ID.test(v) && !PROTO.test(v) && !(v in Object.prototype) ? undefined : `${path}: expected an id`);
export const int = (min: number, max: number): Check => (v, path) =>
  (typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? undefined : `${path}: expected an integer in [${min}, ${max}]`);
export const num = (min: number, max: number): Check => (v, path) =>
  (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? undefined : `${path}: expected a number in [${min}, ${max}]`);
export const bool: Check = (v, path) => (typeof v === 'boolean' ? undefined : `${path}: expected true/false`);
export const oneOf = (...vals: (string | number)[]): Check => (v, path) => (vals.includes(v as never) ? undefined : `${path}: expected one of ${vals.join(', ')}`);
export const nullable = (c: Check): Check => (v, path) => (v === null ? undefined : c(v, path));
export const either = (...cs: Check[]): Check => (v, path) => (cs.some(c => !c(v, path)) ? undefined : cs[0](v, path));
export const arr = (c: Check, max: number, min = 0): Check => (v, path) => {
  if (!Array.isArray(v) || v.length > max || v.length < min) return `${path}: expected a list of ${min}..${max}`;
  for (let i = 0; i < v.length; i++) { const e = c(v[i], `${path}[${i}]`); if (e) return e; }
  return undefined;
};
export const obj = (shape: Record<string, Check>, optional: string[] = []): Check => (v, path) => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return `${path}: expected an object`;
  const o = v as Record<string, unknown>;
  for (const k of Object.keys(o)) if (!Object.hasOwn(shape, k)) return `${path}.${k}: unknown field`;
  for (const [k, c] of Object.entries(shape)) {
    if (o[k] === undefined) { if (optional.includes(k)) continue; return `${path}.${k}: required`; }
    const e = c(o[k], `${path}.${k}`);
    if (e) return e;
  }
  return undefined;
};
export const none = obj({});

/**
 * Free text a player types (a name, a notice). It may not hold the account's public alias: command args are
 * un-aliased before they run (view.ts), so an alias inside stored text would turn into the secret seed and be
 * shown to other players.
 */
const ALIAS = /pub-[A-Za-z0-9_-]{16}/;
export const freeText = (maxChars: number): Check => (v, path) =>
  (typeof v === 'string' && v.length <= maxChars && !ALIAS.test(v) ? undefined : `${path}: expected a text up to ${maxChars} characters`);

/** what a client reports about the end of a fight (verify.ts Claim): compared with the server's run, never trusted */
export const battleClaim: Check = obj({
  result: oneOf('win', 'loss'),
  time: num(0, 100_000),
  units: arr(obj({ id, hp: num(-1e9, 1e12), alive: bool }), 64),
}, ['time', 'units']);
