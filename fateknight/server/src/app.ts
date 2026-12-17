import Fastify, { LogController, type FastifyInstance } from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import { registerSupport } from './support.js';
import { registerAdminApi } from './adminApi.js';
import { registerMail } from './mail.js';
import { registerCoupons } from './coupons.js';
import { economyHousekeeping } from './economy.js';
import { registerMarket } from './market.js';
import { registerOrders } from './orders.js';
import { registerShop } from './shop.js';
import { registerHire } from './hire.js';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import type { Config } from './config.js';
import { openDb, type DB } from './db.js';
import { registerAuth } from './auth.js';
import { registerSave } from './save.js';
import { registerStatic, type StaticInfo } from './static.js';
import { clientIp } from './net.js';
import { registerState } from './state.js';
import { dropBoardCache, registerSocial, socialHousekeeping } from './social.js';
import { registerProfile } from './profile.js';
import { Pool } from './pool.js';
import { tourneyTick } from './tourney.js';
import { guildWarTick, registerGuildChat } from './guild.js';
import { runToEnd } from './verify.js';
import { roomsHousekeeping } from './rooms.js';
import { hashIp } from './tokens.js';
import { signal } from './ledger.js';
import type { Engine } from './engine.js';
import type { BattleState } from './shared.js';

export interface Built { app: FastifyInstance; db: DB; pool?: Pool }

/** the routes that read or change game state: these refuse a client from another release (409 client_outdated) */
export const SKEW_CHECKED = /^\/api\/v1\/(?:cmd|state|save)(?:[/?]|$)/;

export async function buildApp(cfg: Config, db: DB = openDb(cfg.env === 'test' ? ':memory:' : cfg.dataDir)): Promise<Built> {
  const app = Fastify({
    logger: cfg.logLevel === 'silent' ? false : {
      level: cfg.logLevel,
      redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
      serializers: {
        req: req => ({ method: req.method, url: req.url.replace(/([?&](?:code|token)=)[^&]*/gi, '$1***'), ip: clientIp(req as never, cfg) }),
      },
    },
    bodyLimit: 16_384,
    trustProxy: false, // see net.ts: X-Real-IP from loopback only
    // one line per API call; static files (hundreds per page load) are not logged unless they fail
    logController: new LogController({ disableRequestLogging: req => !req.url.startsWith('/api/') }),
    return503OnClosing: true,
    requestTimeout: 30_000,
  });

  const ipHashOf = (req: Parameters<typeof clientIp>[0]) => hashIp(cfg.secret, clientIp(req, cfg));
  const limited = new Map<string, number>();
  await app.register(cookie);
  // Google's sign-in button: its script, the frame it draws the button in, and its calls back to Google
  const gsi = cfg.googleClientId ? ['https://accounts.google.com/gsi/'] : [];
  await app.register(helmet, {
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", ...(gsi.length ? ['https://accounts.google.com/gsi/client'] : [])],
        styleSrc: ["'self'", "'unsafe-inline'", ...(gsi.length ? ['https://accounts.google.com/gsi/style'] : [])], // the UI sets inline style attributes
        frameSrc: gsi.length ? gsi : ["'none'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
        fontSrc: ["'self'", 'data:'],
        mediaSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'", ...cfg.allowedOrigins, ...gsi],
        workerSrc: ["'self'", 'blob:'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    // Google's sign-in opens a popup that must be able to answer this page
    crossOriginOpenerPolicy: { policy: gsi.length ? 'same-origin-allow-popups' : 'same-origin' },
    hsts: { maxAge: 31_536_000, includeSubDomains: false, preload: false },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  });
  // only for a client hosted on another origin (e.g. Cloudflare Pages build pointed at this API);
  // same-origin play needs no CORS at all
  await app.register(cors, {
    origin: (origin, cb) => cb(null, !origin || cfg.allowedOrigins.includes(origin) ? (origin ?? false) : false),
    methods: ['GET', 'PUT', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key', 'X-FK-Build'],
    credentials: false,
    maxAge: 600,
  });
  await app.register(rateLimit, {
    global: true,
    max: cfg.rate.global,
    timeWindow: '1 minute',
    keyGenerator: req => clientIp(req, cfg),
    // static files are cheap and a first load pulls hundreds of them
    allowList: req => !req.url.startsWith('/api/'),
    errorResponseBuilder: (req, ctx) => {
      // abuse signal: one row per IP and minute at most
      const ip = ipHashOf(req);
      const now = Date.now();
      if ((limited.get(ip) ?? 0) < now - 60_000) { limited.set(ip, now); signal(db, 'rate_limited', { ipHash: ip, detail: { url: req.url.slice(0, 80) } }); }
      return { statusCode: 429, error: 'rate_limited', message: `too many requests, retry in ${Math.ceil(ctx.ttl / 1000)}s` };
    },
  });
  // IP bans (secondary to account bans): the hash of the IP, never the IP itself
  const qIpBan = db.prepare('SELECT 1 FROM ip_bans WHERE ip_hash = ?');
  app.addHook('onRequest', async (req, reply) => {
    if (!req.url.startsWith('/api/') || req.url.startsWith('/api/v1/health')) return;
    if (qIpBan.get(ipHashOf(req))) return reply.code(403).send({ error: 'forbidden', message: 'access disabled' });
  });

  app.setErrorHandler((err: { statusCode?: number; code?: string; message: string; validation?: unknown }, req, reply) => {
    const status = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
    if (status >= 500) req.log.error({ err }, 'request failed');
    const error = status === 413 ? 'too_large' : status === 429 ? 'rate_limited' : err.validation ? 'bad_request' : status >= 500 ? 'internal' : (err.code ?? 'error');
    reply.code(status).send({ error, message: status >= 500 ? 'internal error' : err.message });
  });
  app.setNotFoundHandler((req, reply) => reply.code(404).send(req.url.startsWith('/api/') ? { error: 'not_found', message: 'no such endpoint' } : 'Not found'));

  const started = Date.now();
  // battle verification: worker threads in production (dist/verifyWorker.js), inline in tests
  const pool = cfg.verifyWorkers > 0 ? new Pool(new URL('./verifyWorker.js', import.meta.url), cfg.verifyWorkers, { maxQueue: 200, timeoutMs: 5000 }) : undefined;
  if (pool) app.addHook('onClose', async () => pool.close());
  const engine: Engine = { db, shopOpen: cfg.shopOpen, verify: pool ? (s: BattleState) => pool.run<BattleState>(s) : async (s: BattleState) => runToEnd(s) };
  const verifyStats = () => (pool ? { workers: pool.size, queued: pool.queued, ...pool.stats } : { workers: 0 });
  app.get('/api/v1/health', async (_req, reply) => {
    let dbOk = false;
    try { dbOk = (db.prepare('SELECT 1 AS ok').get() as { ok: number }).ok === 1; } catch { /* reported below */ }
    reply.header('cache-control', 'no-store');
    const verify = verifyStats();
    return reply.code(dbOk ? 200 : 503).send({ ok: dbOk, version: cfg.version, build: client?.build ?? null, uptimeS: Math.round((Date.now() - started) / 1000), verify });
  });
  /** server clock, so time-based features (tower sky schedule, events) cannot be changed with the device clock */
  app.get('/api/v1/time', async (_req, reply) => {
    const now = Date.now();
    reply.header('cache-control', 'no-store');
    return { now, iso: new Date(now).toISOString() };
  });

  // version skew (see static.ts): a page built from another release's client must reload before it
  // touches game state, instead of sending commands the new rules (or battle sim) disagree with.
  // Login, /me, /health and /time stay open so the page can still boot and show the prompt.
  let client: StaticInfo | undefined;
  app.addHook('preHandler', async (req, reply) => {
    if (!client || !SKEW_CHECKED.test(req.url)) return;
    const b = req.headers['x-fk-build'];
    if (typeof b !== 'string' || b === client.build) return; // no header: an API-only / cross-origin client or a script
    req.log.info({ clientBuild: b.slice(0, 40), build: client.build }, 'client outdated');
    reply.header('cache-control', 'no-store');
    return reply.code(409).send({ error: 'client_outdated', message: 'มีเวอร์ชันใหม่ — แตะเพื่อโหลดใหม่', build: client.build });
  });

  const { presenceCount } = registerAuth(app, db, cfg);
  registerSupport(app, db);
  registerMail(app, db);
  registerMarket(app, db, now => economyHousekeeping(db, now));
  registerOrders(app, db, now => economyHousekeeping(db, now));
  registerShop(app, db, cfg.shopOpen);
  registerHire(app, db, now => economyHousekeeping(db, now));
  registerAdminApi(app, db, cfg, { verifyStats, presenceCount, onNameChange: () => dropBoardCache(db), startedAt: started, ipHashOf: ipHashOf as never });
  registerCoupons(app, db, cfg, ipHashOf as never);
  registerSave(app, db, cfg);
  registerState(app, db, cfg, engine, ipHashOf as never);
  registerSocial(app, db, ipHashOf as never);
  registerProfile(app, db, () => dropBoardCache(db));
  registerGuildChat(app, db);
  client = await registerStatic(app, cfg.publicDir, cfg.publicFallbackDirs);

  // housekeeping every 15 minutes: expired sessions / transfer codes, and stored command answers past their
  // replay window. An answer is ~8.5 KB (it carries the profile delta) and is only ever replayed to a client
  // retrying within seconds, so keeping it for hours instead of days is the difference between tens and
  // hundreds of MB on disk at 100 daily players (measured, docs/EGGPACT_HOST_ANSWERS_TH.md).
  const sweep = () => {
    const now = Date.now();
    db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now);
    socialHousekeeping(db, now); // chat retention (500 / 7 days): also nightly in backup --prune; cheap indexed deletes
    db.prepare('DELETE FROM transfer_codes WHERE expires_at < ?').run(now - 7 * 86_400_000);
    db.prepare('DELETE FROM idempotency WHERE created_at < ?').run(now - cfg.idempotencyKeepHours * 3_600_000);
    economyHousekeeping(db, now); // expired mail / listings / orders / hire jobs (src/econ.ts)
    roomsHousekeeping(db, now); // duel rooms nobody filled: closed, stakes back by mail (src/rooms.ts)
  };
  const timer = setInterval(sweep, 900_000);
  timer.unref();
  app.addHook('onClose', async () => { clearInterval(timer); });

  // งานประลองของราชา: every minute, draw the brackets whose sign-up has closed and crown the champions whose final is
  // due (src/tourney.ts). Any player's tourneyHome does the same, so a server that was down at the lock catches up on
  // its first request with the same result. Not in tests (they drive the clock themselves).
  if (cfg.env !== 'test') {
    let busy = false;
    const tick = () => {
      if (busy) return;
      busy = true;
      tourneyTick(db, Date.now(), engine.verify).then(r => { if (r.built.length || r.crowned.length) app.log.info({ msg: 'tourney', ...r }); })
        .catch(e => app.log.error({ msg: 'tourney tick failed', err: String(e) })).finally(() => { busy = false; });
    };
    // ศึกชิงปราสาท (src/guild.ts): lock, fight (one battle at a time on the worker pool, with a longer time limit than a
    // player's fight: 30 knights), settle. Its own busy flag: a war being fought never holds up the tournament's tick.
    let warBusy = false;
    const warVerify = pool ? (s: BattleState) => pool.run<BattleState>(s, 30_000) : engine.verify;
    const warTick = () => {
      if (warBusy) return;
      warBusy = true;
      guildWarTick(db, Date.now(), warVerify).then(r => { if (r.locked.length || r.fought || r.settled.length) app.log.info({ msg: 'guild war', ...r }); })
        .catch(e => app.log.error({ msg: 'guild war tick failed', err: String(e) })).finally(() => { warBusy = false; });
    };
    const wt = setInterval(warTick, 60_000);
    wt.unref();
    setTimeout(warTick, 8_000).unref();
    app.addHook('onClose', async () => { clearInterval(wt); });
    const tt = setInterval(tick, 60_000);
    tt.unref();
    setTimeout(tick, 5_000).unref();
    app.addHook('onClose', async () => { clearInterval(tt); });
  }

  return { app, db, pool };
}
