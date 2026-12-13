/**
 * `node dist/backup.js [outDir] [keepDays] [--prune]` — consistent online backup of the live database
 * (SQLite backup API: safe while the server is writing), gzipped, then old backup files removed.
 * With --prune, and only after the backup was written and passed its integrity check, ledger and
 * abuse-signal rows older than LEDGER_KEEP_DAYS (default 90) are removed in small batches (retention.ts).
 * Run nightly by the fateknight-backup systemd timer (deploy/install.sh, deploy/shared-host/install-shared.sh);
 * the pre-deploy backup runs it without --prune.
 */
import Database from 'better-sqlite3';
import { createReadStream, createWriteStream, existsSync, mkdirSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createGzip } from 'node:zlib';
import { loadConfig } from './config.js';
import { pruneRetention } from './retention.js';
import { arenaHousekeeping } from './arena.js';
import { isoHousekeeping } from './isoArena.js';
import { tourneyHousekeeping } from './tourney.js';
import { brawlHousekeeping } from './brawl.js';
import { colosseumHousekeeping } from './colosseum.js';
import { guildHousekeeping } from './guild.js';
import { socialHousekeeping } from './social.js';

const cfg = loadConfig();
const args = process.argv.slice(2).filter(a => !a.startsWith('--'));
const prune = process.argv.includes('--prune');
const outDir = args[0] || process.env.BACKUP_DIR || join(cfg.dataDir, 'backups');
const keepDays = Number(args[1] || process.env.BACKUP_KEEP_DAYS || 14);
mkdirSync(outDir, { recursive: true });

const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..*/, '').replace('T', '-');
const tmp = join(outDir, `.fateknight-${stamp}.sqlite3`);
const out = join(outDir, `fateknight-${stamp}.sqlite3.gz`);

const db = new Database(join(cfg.dataDir, 'fateknight.sqlite3'), { readonly: true, fileMustExist: true });
await db.backup(tmp);
db.close();

// sanity check the copy before keeping it
// the copy inherits WAL mode; switch it to a plain rollback journal so no -wal/-shm files are left next to it
const check = new Database(tmp);
check.pragma('journal_mode = DELETE');
const ok = (check.pragma('integrity_check', { simple: true }) as string) === 'ok';
const accounts = (check.prepare('SELECT COUNT(*) AS n FROM accounts').get() as { n: number }).n;
check.close();
if (!ok) { for (const f of [tmp, `${tmp}-wal`, `${tmp}-shm`]) if (existsSync(f)) unlinkSync(f); console.error(JSON.stringify({ msg: 'backup failed integrity check' })); process.exit(1); }

await pipeline(createReadStream(tmp), createGzip({ level: 9 }), createWriteStream(out, { mode: 0o640 }));
for (const f of [tmp, `${tmp}-wal`, `${tmp}-shm`, `${tmp}-journal`]) if (existsSync(f)) unlinkSync(f);

let pruned = 0;
const cutoff = Date.now() - keepDays * 86_400_000;
for (const f of readdirSync(outDir)) {
  if (!/^fateknight-\d{8}-\d{6}\.sqlite3\.gz$/.test(f)) continue;
  const p = join(outDir, f);
  if (statSync(p).mtimeMs < cutoff) { unlinkSync(p); pruned++; }
}
console.log(JSON.stringify({ msg: 'backup written', file: out, bytes: statSync(out).size, accounts, pruned, keepDays }));

if (prune && cfg.ledgerKeepDays > 0) {
  const live = new Database(join(cfg.dataDir, 'fateknight.sqlite3'), { fileMustExist: true });
  live.pragma('busy_timeout = 10000');
  try {
    const r = await pruneRetention(live, { keepDays: cfg.ledgerKeepDays });
    console.log(JSON.stringify({ msg: 'retention applied', ...r }));
    // the arena: abandoned attacks settled, old matches and unused team snapshots removed (src/arena.ts)
    console.log(JSON.stringify({ msg: 'arena housekeeping', ...arenaHousekeeping(live, Date.now()) }));
    console.log(JSON.stringify({ msg: 'iso arena housekeeping', ...isoHousekeeping(live, Date.now()) }));
    console.log(JSON.stringify({ msg: 'tourney housekeeping', ...tourneyHousekeeping(live, Date.now()) }));
    console.log(JSON.stringify({ msg: 'brawl housekeeping', ...brawlHousekeeping(live, Date.now()) }));
    console.log(JSON.stringify({ msg: 'colosseum housekeeping', ...colosseumHousekeeping(live, Date.now()) }));
    console.log(JSON.stringify({ msg: 'guild housekeeping', ...guildHousekeeping(live, Date.now()) }));
    // world chat: the newest 500 messages / 7 days, reports 30 days, ended mutes (src/social.ts)
    console.log(JSON.stringify({ msg: 'chat housekeeping', ...socialHousekeeping(live, Date.now()) }));
  } finally { live.close(); }
}
