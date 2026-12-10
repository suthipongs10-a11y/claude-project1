/** `npm run migrate` / `node dist/migrate.js`: bring the database schema up to date (the server also does this on start). */
import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadConfig } from './config.js';
import { migrate, setupNewFile } from './db.js';

const cfg = loadConfig();
mkdirSync(cfg.dataDir, { recursive: true });
const db = new Database(join(cfg.dataDir, 'fateknight.sqlite3'));
setupNewFile(db);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 10000');
const r = migrate(db);
db.close();
console.log(JSON.stringify({ msg: 'migrations applied', ...r }));
