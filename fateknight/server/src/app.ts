import Fastify, { LogController, type FastifyInstance } from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import type { Config } from './config.js';
import { openDb, type DB } from './db.js';
import { registerAuth } from './auth.js';
import { registerSave } from './save.js';
import { registerStatic } from './static.js';
import { clientIp } from './net.js';

export interface Built { app: FastifyInstance; db: DB }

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

  await app.register(cookie);
  await app.register(helmet, {
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"], // the UI sets inline style attributes
        imgSrc: ["'self'", 'data:', 'blob:'],
        fontSrc: ["'self'", 'data:'],
        mediaSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'", ...cfg.allowedOrigins],
        workerSrc: ["'self'", 'blob:'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    hsts: { maxAge: 31_536_000, includeSubDomains: false, preload: false },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  });
  // only for a client hosted on another origin (e.g. Cloudflare Pages build pointed at this API);
  // same-origin play needs no CORS at all
  await app.register(cors, {
    origin: (origin, cb) => cb(null, !origin || cfg.allowedOrigins.includes(origin) ? (origin ?? false) : false),
    methods: ['GET', 'PUT', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization'],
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
    errorResponseBuilder: (_req, ctx) => ({ statusCode: 429, error: 'rate_limited', message: `too many requests, retry in ${Math.ceil(ctx.ttl / 1000)}s` }),
  });

  app.setErrorHandler((err: { statusCode?: number; code?: string; message: string; validation?: unknown }, req, reply) => {
    const status = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
    if (status >= 500) req.log.error({ err }, 'request failed');
    const error = status === 413 ? 'too_large' : status === 429 ? 'rate_limited' : err.validation ? 'bad_request' : status >= 500 ? 'internal' : (err.code ?? 'error');
    reply.code(status).send({ error, message: status >= 500 ? 'internal error' : err.message });
  });
  app.setNotFoundHandler((req, reply) => reply.code(404).send(req.url.startsWith('/api/') ? { error: 'not_found', message: 'no such endpoint' } : 'Not found'));

  const started = Date.now();
  app.get('/api/v1/health', async (_req, reply) => {
    let dbOk = false;
    try { dbOk = (db.prepare('SELECT 1 AS ok').get() as { ok: number }).ok === 1; } catch { /* reported below */ }
    reply.header('cache-control', 'no-store');
    return reply.code(dbOk ? 200 : 503).send({ ok: dbOk, version: cfg.version, uptimeS: Math.round((Date.now() - started) / 1000) });
  });
  /** server clock, so time-based features (tower sky schedule, events) cannot be changed with the device clock */
  app.get('/api/v1/time', async (_req, reply) => {
    const now = Date.now();
    reply.header('cache-control', 'no-store');
    return { now, iso: new Date(now).toISOString() };
  });

  registerAuth(app, db, cfg);
  registerSave(app, db, cfg);
  await registerStatic(app, cfg.publicDir);

  // housekeeping: drop expired sessions / transfer codes once an hour
  const sweep = () => {
    const now = Date.now();
    db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now);
    db.prepare('DELETE FROM transfer_codes WHERE expires_at < ?').run(now - 7 * 86_400_000);
  };
  const timer = setInterval(sweep, 3_600_000);
  timer.unref();
  app.addHook('onClose', async () => { clearInterval(timer); });

  return { app, db };
}
