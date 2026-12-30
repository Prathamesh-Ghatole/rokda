// Tries to get past the lock on a running, closed Rokda.
// SESSION_SECRET=... node scripts/check-closed.mjs [base] [approved email]   (without a secret it only tries from outside)
import { createHmac } from "node:crypto";
import { readdirSync } from "node:fs";

const [, , base = "http://localhost:3001", email = "tester@example.com"] = process.argv;
let bad = 0;
const check = (what, ok) => { if (!ok) { bad++; console.log("FAIL", what); } };
const get = (path, opt = {}) => fetch(base + path, { redirect: "manual", ...opt, headers: { Origin: base, "Content-Type": "application/json", ...opt.headers } });

const routes = readdirSync("src/app", { recursive: true }).filter((f) => /(^|\/)(route|page)\.tsx?$/.test(f)).map((f) => ("/" + f.replace(/\/?(route|page)\.tsx?$/, "")).replaceAll(/\[\w+\]/g, "x"));
const OPEN = new Set(["/", "/api/auth", "/api/auth/google", "/api/auth/google/callback", "/api/auth/native", "/api/auth/logout", "/api/gmail/callback", "/api/shortcut/ingest"]);
const outside = async (headers, who) =>
  Promise.all([...routes, "/download/x.apk", "/firebase-messaging-sw.js"].filter((r) => !OPEN.has(r)).map(async (r) => {
    for (const method of r.startsWith("/api/") ? ["GET", "POST", "DELETE"] : ["GET"]) {
      const res = await get(r, { method, headers, ...(method === "POST" && { body: "{}" }) });
      const to = res.headers.get("location") ?? "";
      check(`${who} ${method} ${r} -> ${res.status} ${to}`, r.startsWith("/api/") ? res.status === 401 : res.status === 307 && new URL(to, base).pathname === "/");
    }
  }));
await outside({}, "nobody");
check("no demo accounts", (await get("/api/auth", { method: "POST", body: '{"name":"x"}' })).status === 403);
check("auth says signed out", (await (await get("/api/auth")).json()).authenticated === false);
check("shortcut needs its key", (await get("/api/shortcut/ingest", { method: "POST", body: '{"text":"Rs 5"}' })).status === 401);
check("header trick", (await get("/home", { headers: { "x-middleware-subrequest": "src/proxy:src/proxy:src/proxy:src/proxy:src/proxy" } })).status === 307);
const home = await (await get("/")).text();
check("sign-in screen has no demo", home.includes("/api/auth/google") && !/demo/i.test(home.replace(/<script[\s\S]*?<\/script>/g, "")));

if (process.env.SESSION_SECRET) {
  const now = Math.floor(Date.now() / 1000);
  const cookie = (p, key = process.env.SESSION_SECRET) => { const b = Buffer.from(JSON.stringify(p)).toString("base64url"); return { cookie: `rokda_session=${b}.${createHmac("sha256", key).update(b).digest("base64url")}` }; };
  await outside(cookie({ userId: "u_x", email: "stranger@example.com", iat: now }), "stranger");
  for (const [who, h] of [["old login", cookie({ userId: "u_x", iat: now })], ["expired", cookie({ userId: "u_x", email, iat: now - 31 * 864e2 })], ["forged", cookie({ userId: "u_x", email, iat: now }, "wrong-key-wrong-key")]]) check(who, (await get("/api/expenses", { headers: h })).status === 401);
  const ok = cookie({ userId: "u_closed_check", email, iat: now });
  check("approved page", (await get("/home", { headers: ok })).status === 200);
  check("approved api", (await get("/api/expenses", { headers: ok })).status === 200);
  check("approved skips sign-in", (await get("/?next=/bkl", { headers: ok })).headers.get("location")?.endsWith("/bkl"));
  check("no jump to other sites", new URL((await get("/?next=//evil.com", { headers: ok })).headers.get("location"), base).pathname === "/home");
}
console.log(bad ? `${bad} PROBLEMS` : `closed OK, ${routes.length} routes tried`);
process.exit(bad ? 1 : 0);
