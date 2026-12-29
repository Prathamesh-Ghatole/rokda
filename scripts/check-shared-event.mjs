// Two real sessions on one event, against a running server. Run: node scripts/check-shared-event.mjs [http://localhost:3003]
// Makes throwaway demo accounts and deletes the event at the end.
import assert from "node:assert/strict";
const B = process.argv[2] || "http://localhost:3003";
const login = async (name) => {
  const r = await fetch(`${B}/api/auth`, { method: "POST", headers: { "Content-Type": "application/json", Origin: B }, body: JSON.stringify({ name }) });
  const cookie = r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  return async (method, path, body) => {
    const res = await fetch(`${B}/api/vasooli${path}`, { method, headers: { cookie, Origin: B, "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
    return { status: res.status, ...(await res.json().catch(() => ({}))) };
  };
};
const [asha, ravi, eve] = await Promise.all(["Asha", "Ravi K", "Eve"].map(login));
const x = (id, amountPaise, paidBy) => ({ id, name: id, amountPaise, paidBy, split: { type: "equal" } });
const { event: made } = await asha("POST", "", { title: "Diveagar test", people: ["Ravi", "Mona"], expenses: [x("stay", 90000, "you")] });
const at = `/${made.id}`;
assert.equal(made.people[0].name, "Asha");
const same = (await asha("POST", "", { title: "Names", people: ["asha"] })).event;
assert.equal(same.people[0].name, "Asha (host)");
await asha("DELETE", `/${same.id}`);
try {
  // Before sharing, nobody else gets in.
  assert.equal((await ravi("GET", at)).status, 404);
  assert.equal((await eve("POST", `${at}/share`)).status, 404);
  const { token } = await asha("POST", `${at}/share`);
  assert.equal((await asha("POST", `${at}/share`)).token, token);

  // The preview has names and no money, and works signed out.
  const seen = await (await fetch(`${B}/api/vasooli/join?e=${token}`)).json();
  assert.deepEqual([seen.title, seen.by, seen.people.map((p) => p.name).join(), seen.signedIn], ["Diveagar test", "Asha", "Ravi,Mona", false]);
  assert.equal(JSON.stringify(seen).includes("90000"), false);
  for (const bad of ["", "nope", token.slice(0, -1) + (token.endsWith("A") ? "B" : "A")]) assert.equal((await fetch(`${B}/api/vasooli/join?e=${bad}`)).status, 404);

  const person = seen.people[0].id;
  assert.equal((await ravi("POST", "/join", { e: token, person })).id, made.id);
  assert.equal((await ravi("POST", "/join", { e: token, person })).id, made.id); // twice is fine
  assert.equal((await eve("POST", "/join", { e: token, person })).status, 400); // taken
  assert.equal((await eve("POST", "/join", { e: token, person: "you" })).status, 400); // nobody becomes the owner
  assert.equal((await eve("GET", at)).status, 404);

  // Ravi sees himself as "you" in the list.
  const mine = (await ravi("GET", "")).events.find((e) => e.id === made.id);
  assert.deepEqual([mine.people[0].id, mine.people[0].name, mine.guest, mine.joined.join()], ["you", "Ravi", true, "owner"]);
  assert.equal(mine.expenses[0].paidBy, "owner");
  assert.equal(JSON.stringify(mine).includes("members") || JSON.stringify(mine).includes(token), false);

  // Both add from the same version: the second is told, and nothing is lost.
  const a = (await asha("GET", at)).event;
  assert.equal((await ravi("PUT", at, { ...mine, seen: mine.updatedAt, expenses: [...mine.expenses, x("fish", 30000, "you")] })).status, 200);
  const late = await asha("PUT", at, { ...a, seen: a.updatedAt, expenses: [...a.expenses, x("auto", 6000, "you")] });
  assert.equal(late.status, 409);
  assert.equal(late.newer.expenses.find((e) => e.id === "fish").paidBy, person);
  const both = await asha("PUT", at, { ...late.newer, seen: late.newer.updatedAt, expenses: [...late.newer.expenses, x("auto", 6000, "you")] });
  assert.deepEqual(both.event.expenses.map((e) => e.id), ["stay", "fish", "auto"]);

  // Nobody who joined can be removed, and a friend can't rename themselves into someone else.
  const now = (await ravi("GET", at)).event;
  assert.equal((await ravi("PUT", at, { ...now, seen: now.updatedAt, people: now.people.filter((p) => p.id !== "owner") })).status, 400);
  assert.equal((await asha("PUT", at, { ...both.event, seen: both.event.updatedAt, expenses: [], people: both.event.people.filter((p) => p.id !== person) })).status, 400);
  assert.equal((await ravi("DELETE", `${at}/share`)).status, 404); // only the owner turns it off

  // Someone new joins under their own name; then the link is turned off.
  assert.equal((await eve("POST", "/join", { e: token, name: "mona" })).status, 400);
  assert.equal((await eve("POST", "/join", { e: token, name: "Eve" })).status, 200);
  assert.equal((await asha("DELETE", `${at}/share`)).status, 200);
  assert.equal((await fetch(`${B}/api/vasooli/join?e=${token}`)).status, 404);
  assert.equal((await eve("GET", at)).status, 200); // still in
  assert.equal((await eve("POST", `${at}/share`)).status, 404); // and can't turn it back on

  const before = (await asha("GET", at)).event.updatedAt;
  // Leaving takes only that person out. Deleting takes it from everyone.
  await eve("DELETE", at);
  assert.equal((await eve("GET", at)).status, 404);
  const left = (await asha("GET", at)).event;
  assert.ok(left.people.some((p) => p.name === "Eve") && left.updatedAt > before);
} finally {
  await asha("DELETE", at);
}
assert.equal((await ravi("GET", at)).status, 404);
assert.equal((await ravi("GET", "")).events.length, 0);
console.log("shared event live checks OK");
