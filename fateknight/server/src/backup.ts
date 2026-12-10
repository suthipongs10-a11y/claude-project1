/**
 * `node dist/backup.js [outDir] [keepDays]` — consistent online backup of the live database
 * (SQLite backup API: safe while the server is writing), gzipped, then old files pruned.
 * Run nightly by the fateknight-backup systemd timer that deploy/install.sh sets up.
 */
import Database from 'better-sqlite3';
import { createReadStream, createWriteStream, mkdirSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createGzip } from 'node:zlib';
import { loadConfig } from './config.js';

const cfg = loadConfig();
const outDir = process.argv[2] || process.env.BACKUP_DIR || join(cfg.dataDir, 'backups');
const keepDays = Number(process.argv[3] || process.env.BACKUP_KEEP_DAYS || 14);
mkdirSync(outDir, { recursive: true });

const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..*/, '').replace('T', '-');
const tmp = join(outDir, `.fateknight-${stamp}.sqlite3`);
const out = join(outDir, `fateknight-${stamp}.sqlite3.gz`);

const db = new Database(join(cfg.dataDir, 'fateknight.sqlite3'), { readonly: true, fileMustExist: true });
await db.backup(tmp);
db.close();

// sanity check the copy before keeping it
const check = new Database(tmp, { readonly: true });
const ok = (check.pragma('integrity_check', { simple: true }) as string) === 'ok';
const accounts = (check.prepare('SELECT COUNT(*) AS n FROM accounts').get() as { n: number }).n;
check.close();
if (!ok) { unlinkSync(tmp); console.error(JSON.stringify({ msg: 'backup failed integrity check' })); process.exit(1); }

await pipeline(createReadStream(tmp), createGzip({ level: 9 }), createWriteStream(out, { mode: 0o640 }));
unlinkSync(tmp);

let pruned = 0;
const cutoff = Date.now() - keepDays * 86_400_000;
for (const f of readdirSync(outDir)) {
  if (!/^fateknight-\d{8}-\d{6}\.sqlite3\.gz$/.test(f)) continue;
  const p = join(outDir, f);
  if (statSync(p).mtimeMs < cutoff) { unlinkSync(p); pruned++; }
}
console.log(JSON.stringify({ msg: 'backup written', file: out, bytes: statSync(out).size, accounts, pruned, keepDays }));
