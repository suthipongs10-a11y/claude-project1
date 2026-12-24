// Counts one row per tab session per event, and stores waitlist emails separately
// (no session id next to the email, so visits can't be tied to a person).
const bad = () => new Response("bad request", { status: 400 });
const PLANS = ["yearly", "monthly"];

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (req.method !== "POST") return new Response("not found", { status: 404 });
    let b;
    try { b = await req.json(); } catch { return bad(); }
    if (!b || typeof b !== "object") return bad();
    const src = String(b.src ?? "direct").replace(/[^\w-]/g, "").slice(0, 32) || "direct";
    const plan = b.plan || "";
    if (plan && !PLANS.includes(plan)) return bad();

    if (pathname === "/api/event") {
      if (!/^[0-9a-f-]{36}$/.test(b.sid) || !["view", "plan"].includes(b.event)) return bad();
      if ((b.event === "plan") !== Boolean(plan)) return bad();
      await env.DB.prepare(
        "INSERT OR IGNORE INTO events (sid, event, plan, src) VALUES (?, ?, ?, ?)"
      ).bind(b.sid, b.event, plan, src).run();
      return new Response(null, { status: 204 });
    }
    if (pathname === "/api/waitlist") {
      const email = String(b.email ?? "").trim().toLowerCase();
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad();
      await env.DB.prepare(
        "INSERT OR IGNORE INTO waitlist (email, plan, src) VALUES (?, ?, ?)"
      ).bind(email, plan, src).run();
      return new Response(null, { status: 204 });
    }
    return new Response("not found", { status: 404 });
  },
};
