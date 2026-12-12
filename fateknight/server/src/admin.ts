/**
 * Admin CLI (no web panel). On the VPS:  sudo fateknight-admin <command> ...   (installed by deploy/install.sh;
 *   runs dist/admin.js as the app user on /var/lib/fateknight — the CLI needs only DATA_DIR, no secrets)
 * Locally:  npm run admin -- <command> ...   (DATA_DIR selects the database, default ./data)
 *
 *   ban <account> "<reason>" [--ip]   disable an account (and optionally the IP hash it was created from)
 *   unban <account> ["note"]
 *   ban-ip <ip-hash> "<reason>"        unban-ip <ip-hash>
 *   account <account>                 account, profile summary, signals, accounts on the same IP hash, open holds
 *   ledger <account> [n]              the last n ledger rows (default 50)
 *   signals [--account A] [--kind K] [--hours H] [--limit N]
 *   chat-mute <account> <minutes> "<reason>"   chat-unmute <account>
 *   chat-delete <message-id> [--all]   hide a message (--all: every message of its author from the last 24 h)
 *   chat-reports [--hours H] [--limit N]       chat-log <account> [n]
 *   guild <guild-id>                  a guild: row, members, requests, recent log, the castle
 *   guild-rename <guild-id> "<name>" [TAG]     guild-disband <guild-id> "<reason>"
 *   grant-admin <account>             let this account open the web admin panel (/admin.html)   revoke-admin <account>   admins
 *   support [account]                 messages to the team: threads, or one account's thread   support-reply <account> "<text>"
 * Output is JSON (pipe through `jq` to read it comfortably).
 */
import Database from 'better-sqlite3';
import { join } from 'node:path';
import { loadConfig } from './config.js';
import { migrate } from './db.js';
import { accountInfo, ban, banIp, ledger, signals, unban, unbanIp } from './adminOps.js';
import { chatDelete, chatLog, chatMute, chatReports, chatUnmute } from './social.js';
import { admins, setAdmin, supportThreads } from './adminApi.js';
import { addMessage, cleanBody, thread } from './support.js';
import { adminGuildDisband, adminGuildInfo, adminGuildRename } from './guild.js';

const USAGE = 'usage: admin ban <account> "<reason>" [--ip] | unban <account> [note] | ban-ip <hash> "<reason>" | unban-ip <hash> | account <account> | ledger <account> [n] | grant-admin <account> | revoke-admin <account> | admins | support [account] | support-reply <account> "<text>" | signals [--account A] [--kind K] [--hours H] [--limit N] | chat-mute <account> <minutes> "<reason>" | chat-unmute <account> | chat-delete <id> [--all] | chat-reports [--hours H] [--limit N] | chat-log <account> [n] | guild <id> | guild-rename <id> "<name>" [TAG] | guild-disband <id> "<reason>"';

function flag(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

export function runAdmin(argv: string[], db: Database.Database): unknown {
  const [cmd, ...a] = argv;
  switch (cmd) {
    case 'ban': {
      const reason = a.filter(x => x !== '--ip')[1];
      if (!a[0] || !reason) throw new Error(USAGE);
      return ban(db, a[0], reason, { ip: a.includes('--ip') });
    }
    case 'unban': if (!a[0]) throw new Error(USAGE); return unban(db, a[0], a[1] ?? '');
    case 'ban-ip': if (!a[0] || !a[1]) throw new Error(USAGE); return banIp(db, a[0], a[1]);
    case 'unban-ip': if (!a[0]) throw new Error(USAGE); return unbanIp(db, a[0]);
    case 'account': if (!a[0]) throw new Error(USAGE); return accountInfo(db, a[0]);
    case 'ledger': if (!a[0]) throw new Error(USAGE); return ledger(db, a[0], Number(a[1] ?? 50));
    case 'signals': {
      const h = flag(a, '--hours');
      return signals(db, { account: flag(a, '--account'), kind: flag(a, '--kind'), limit: Number(flag(a, '--limit') ?? 50), sinceMs: h ? Date.now() - Number(h) * 3_600_000 : 0 });
    }
    case 'chat-mute': if (!a[0] || !(Number(a[1]) > 0) || !a[2]) throw new Error(USAGE); return chatMute(db, a[0], Number(a[1]), a[2]);
    case 'chat-unmute': if (!a[0]) throw new Error(USAGE); return chatUnmute(db, a[0]);
    case 'chat-delete': if (!(Number(a[0]) > 0)) throw new Error(USAGE); return chatDelete(db, Number(a[0]), { all: a.includes('--all') });
    case 'chat-reports': {
      const h = flag(a, '--hours');
      return chatReports(db, h ? Date.now() - Number(h) * 3_600_000 : 0, Number(flag(a, '--limit') ?? 50));
    }
    case 'chat-log': if (!a[0]) throw new Error(USAGE); return chatLog(db, a[0], Number(a[1] ?? 50));
    case 'guild': if (!(Number(a[0]) > 0)) throw new Error(USAGE); return adminGuildInfo(db, Number(a[0]));
    case 'guild-rename': if (!(Number(a[0]) > 0) || !a[1]) throw new Error(USAGE); return adminGuildRename(db, Number(a[0]), a[1], a[2]);
    case 'guild-disband': if (!(Number(a[0]) > 0) || !a[1]) throw new Error(USAGE); return adminGuildDisband(db, Number(a[0]), a[1]);
    case 'grant-admin': if (!a[0]) throw new Error(USAGE); return setAdmin(db, a[0], true);
    case 'revoke-admin': if (!a[0]) throw new Error(USAGE); return setAdmin(db, a[0], false);
    case 'admins': return admins(db);
    case 'support': return a[0] ? thread(db, a[0], 200) : supportThreads(db);
    case 'support-reply': {
      const body = cleanBody(a[1]);
      if (!a[0] || !body) throw new Error(USAGE);
      return addMessage(db, a[0], 'out', body, 'cli');
    }
    default: throw new Error(USAGE);
  }
}

// run as a script (not when imported by tests)
if (process.argv[1] && /admin\.(js|ts)$/.test(process.argv[1])) {
  const cfg = loadConfig();
  const db = new Database(join(cfg.dataDir, 'fateknight.sqlite3'), { fileMustExist: true });
  db.pragma('busy_timeout = 10000');
  db.pragma('foreign_keys = ON');
  migrate(db);
  try {
    console.log(JSON.stringify(runAdmin(process.argv.slice(2), db), null, 2));
  } catch (err) {
    console.error((err as Error).message);
    process.exitCode = 1;
  } finally { db.close(); }
}
