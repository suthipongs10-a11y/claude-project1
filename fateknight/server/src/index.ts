import { loadConfig } from './config.js';
import { buildApp } from './app.js';

const cfg = loadConfig();
const { app, db } = await buildApp(cfg);

let closing = false;
async function shutdown(signal: string) {
  if (closing) return;
  closing = true;
  app.log.info({ signal }, 'shutting down');
  // stop accepting, let in-flight requests finish (systemd gives us TimeoutStopSec)
  const force = setTimeout(() => { app.log.error('forced exit'); process.exit(1); }, 10_000);
  force.unref();
  try {
    await app.close();
    db.pragma('wal_checkpoint(TRUNCATE)');
    db.close();
  } catch (err) { app.log.error({ err }, 'error during shutdown'); }
  process.exit(0);
}
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('unhandledRejection', err => app.log.error({ err }, 'unhandled rejection'));

await app.listen({ host: cfg.host, port: cfg.port });
app.log.info({ env: cfg.env, version: cfg.version, publicDir: cfg.publicDir, dataDir: cfg.dataDir }, 'fateknight server ready');
