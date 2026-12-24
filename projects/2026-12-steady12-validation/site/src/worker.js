// Counts one row per tab session per event, and stores waitlist emails separately
// (no session id next to the email, so visits can't be tied to a person).
// /results is password-protected (RESULTS_PASSWORD secret, any username).
import { DurableObject } from "cloudflare:workers";
import page from "./index.html"; // bundled as text

const PLANS = ["yearly", "monthly"];
const bad = () => new Response("bad request", { status: 400 });
const notFound = () => new Response("not found", { status: 404 });
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export class Store extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS events (
        sid TEXT NOT NULL, event TEXT NOT NULL, plan TEXT NOT NULL DEFAULT '',
        src TEXT NOT NULL, at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (sid, event, plan));
      CREATE TABLE IF NOT EXISTS waitlist (
        email TEXT PRIMARY KEY, plan TEXT, src TEXT, at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);`);
  }
  addEvent(sid, event, plan, src) {
    this.sql.exec("INSERT OR IGNORE INTO events (sid, event, plan, src) VALUES (?, ?, ?, ?)", sid, event, plan, src);
  }
  addEmail(email, plan, src) {
    this.sql.exec("INSERT OR IGNORE INTO waitlist (email, plan, src) VALUES (?, ?, ?)", email, plan, src);
  }
  deleteEmail(email) {
    this.sql.exec("DELETE FROM waitlist WHERE email = ?", email);
  }
  // Visits tagged ?src=test are ours and are left out.
  results() {
    const cols = `COUNT(DISTINCT CASE WHEN event='view' THEN sid END) AS visitors,
      COUNT(DISTINCT CASE WHEN event='play' THEN sid END) AS played,
      COUNT(DISTINCT CASE WHEN event='plan' THEN sid END) AS picked,
      COUNT(DISTINCT CASE WHEN plan='yearly' THEN sid END) AS yearly,
      COUNT(DISTINCT CASE WHEN plan='monthly' THEN sid END) AS monthly`;
    return {
      total: this.sql.exec(`SELECT ${cols} FROM events WHERE src <> 'test'`).one(),
      bySrc: this.sql.exec(`SELECT src, ${cols} FROM events WHERE src <> 'test' GROUP BY src ORDER BY visitors DESC LIMIT 50`).toArray(),
      emails: this.sql.exec("SELECT email, plan, src, at FROM waitlist WHERE src <> 'test' ORDER BY at DESC").toArray(),
    };
  }
}

async function authorized(req, env) {
  if (!env.RESULTS_PASSWORD) return false;
  let given = "";
  try { given = atob((req.headers.get("authorization") || "").replace(/^Basic /, "")).split(":").slice(1).join(":"); } catch {}
  const hash = (s) => crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  const [a, b] = await Promise.all([hash(given), hash(env.RESULTS_PASSWORD)]);
  return crypto.subtle.timingSafeEqual(a, b);
}

function resultsPage({ total, bySrc, emails }) {
  const pct = (r) => (r.visitors ? ((100 * r.picked) / r.visitors).toFixed(1) + "%" : "-");
  const row = (name, r) => `<tr><td>${esc(name)}<td>${r.visitors}<td>${r.played}<td>${r.picked}<td>${pct(r)}<td>${r.yearly}<td>${r.monthly}`;
  const p = total.visitors ? (100 * total.picked) / total.visitors : 0;
  const verdict = total.visitors < 300 ? `ยังสรุปไม่ได้ ต้องมีคนเข้าอีก ${300 - total.visitors} คน`
    : p > 5 ? "ผ่านเกณฑ์ ทำสเปกและต้นแบบต่อได้" : p >= 2 ? "ก้ำกึ่ง ปรับจุดขายหรือราคาแล้วทดสอบใหม่" : "ต่ำกว่าเกณฑ์ หยุดหรือเปลี่ยนไอเดีย";
  return `<!DOCTYPE html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>ผลทดสอบ Steady 12</title>
<style>body{font:17px/1.5 system-ui,sans-serif;max-width:760px;margin:auto;padding:20px;color:#14302c;background:#f6f8f5}h1{font-size:26px}h2{font-size:20px;margin-top:32px}.t{overflow-x:auto}table{border-collapse:collapse;width:100%}td,th{padding:8px 12px 8px 0;border-bottom:1px solid #cfd9d4;text-align:left;white-space:nowrap}button{font:inherit;min-height:40px}</style>
<h1>${esc(verdict)}</h1><div class="t"><table><tr><th>มาจาก<th>คนเข้า<th>ลองเดโม<th>เลือกแพ็กเกจ<th>สัดส่วน<th>รายปี<th>รายเดือน${row("รวม", total)}${bySrc.map((r) => row(r.src, r)).join("")}</table></div>
<h2>อีเมลที่ลงชื่อ (${emails.length})</h2><div class="t"><table>${emails.map((e) => `<tr><td>${esc(e.email)}<td>${esc(e.plan)}<td>${esc(e.src)}<td>${esc(e.at)}<td><form method="post" action="/results/delete"><input type="hidden" name="email" value="${esc(e.email)}"><button>ลบ</button></form>`).join("")}</table></div></html>`;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const store = env.STORE.get(env.STORE.idFromName("main"));

    if (url.pathname === "/results" || url.pathname === "/results/delete") {
      if (!(await authorized(req, env))) {
        return new Response("password required", { status: 401, headers: { "www-authenticate": 'Basic realm="Steady 12 results"' } });
      }
      if (url.pathname === "/results/delete") {
        if (req.method !== "POST" || req.headers.get("origin") !== url.origin) return bad();
        await store.deleteEmail(String((await req.formData()).get("email")));
        return Response.redirect(url.origin + "/results", 303);
      }
      return new Response(resultsPage(await store.results()), {
        headers: { "content-type": "text/html;charset=utf-8", "cache-control": "no-store" },
      });
    }

    if (req.method === "GET" || req.method === "HEAD") {
      if (url.pathname !== "/") return notFound();
      return new Response(page, {
        headers: { "content-type": "text/html;charset=utf-8", "cache-control": "public, max-age=300", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" },
      });
    }
    if (req.method !== "POST") return notFound();
    let b;
    try { b = await req.json(); } catch { return bad(); }
    if (!b || typeof b !== "object") return bad();
    const src = String(b.src ?? "direct").replace(/[^\w-]/g, "").slice(0, 32) || "direct";
    const plan = b.plan || "";
    if (plan && !PLANS.includes(plan)) return bad();

    if (url.pathname === "/api/event") {
      if (!/^[0-9a-f-]{36}$/.test(b.sid) || !["view", "play", "plan"].includes(b.event)) return bad();
      if ((b.event === "plan") !== Boolean(plan)) return bad();
      await store.addEvent(b.sid, b.event, plan, src);
      return new Response(null, { status: 204 });
    }
    if (url.pathname === "/api/waitlist") {
      const email = String(b.email ?? "").trim().toLowerCase();
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad();
      await store.addEmail(email, plan, src);
      return new Response(null, { status: 204 });
    }
    return notFound();
  },
};
