import assert from "node:assert/strict";
import { execFile, spawn, type ChildProcess } from "node:child_process";
import type { Server } from "node:http";
import { after, before, test } from "node:test";
import { promisify } from "node:util";
import { hashToken, newToken } from "../src/lib/tokens.js";

// Request, "agle donor se poocho" aur staff ke jawab: asli Express app aur local Postgres (PGlite) par.

const DB_PORT = 5546;
const DB_URL = `postgresql://postgres:postgres@127.0.0.1:${DB_PORT}/postgres?sslmode=disable`;
const LIAQUAT = { name: "Liaquat National Hospital", latitude: 24.89312, longitude: 67.06845 };

let database: ChildProcess;
let api: Server;
let base = "";
let closeDb: () => Promise<void>;
let engine: typeof import("../src/services/engine.js");
let orm: ReturnType<typeof import("../src/prisma/db.js").getDb>["orm"]["public"];
let bankId = "";
let hospitalId = "";
let staff = "";
let otherStaff = "";
let family = "";
let count = 0;

async function call(method: string, path: string, cookie = "", body: unknown = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { "content-type": "application/json", cookie },
    body: method === "GET" ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: (await res.json()) as any };
}

async function session(portal: "app" | "staff", who: { phone: string } | { staffId: string }) {
  const token = newToken();
  await orm.Session.create({ tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 3_600_000), ...who });
  return `${portal}_session=${token}`;
}

async function newBank(slug: string) {
  const { id } = await orm.BloodBank.create({ name: slug, slug, city: "Karachi", senderName: slug, accentColor: "#DB2417", phone: null });
  for (const [urgency, donorsPerRound] of [["now", 2], ["today", 2], ["later", 2]] as const) {
    await orm.AlertRule.create({ bloodBankId: id, urgency, donorsPerRound, nextRoundMinutes: 1, staffCallMinutes: 3 });
  }
  const person = await orm.Staff.create({ bloodBankId: id, authUserId: crypto.randomUUID(), name: `${slug} staff`, email: `${slug}@test.example`, role: "staff" });
  return { id, cookie: await session("staff", { staffId: person.id }) };
}

// Hospital se itne km shumal mein ek donor.
async function donor(km: number, more: Partial<{ bloodGroup: "A+" | "B+"; lastDonatedAt: Date; alertsEnabled: boolean; alertRadiusKm: number }> = {}) {
  const phone = `+92300111${String(++count).padStart(4, "0")}`;
  const row = await orm.Donor.create({ bloodBankId: bankId, name: `Donor${count} Test`, phone, bloodGroup: "A+", latitude: LIAQUAT.latitude + km / 111.19, longitude: LIAQUAT.longitude, alertRadiusKm: 15, ...more });
  return { id: row.id, phone, cookie: await session("app", { phone }) };
}

const ask = (group: string, units = 1) => call("POST", "/app/request", family, { hospitalId, bloodGroup: group, units, urgency: "now", name: "Ali Raza" });
const running = async () => (await orm.BloodRequest.where({ bloodBankId: bankId }).orderBy((r) => r.createdAt.desc()).first())!;
const later = (minutes: number) => new Date(Date.now() + minutes * 60_000);
const alertsOf = (requestId: string) => orm.DonorAlert.where({ requestId }).all();
const answer = async (who: { id: string; cookie: string }, requestId: string, coming: boolean) => {
  const alert = await orm.DonorAlert.first({ requestId, donorId: who.id });
  return call("POST", `/app/alerts/${alert!.id}`, who.cookie, { coming });
};

before(async () => {
  database = spawn("npx", ["pglite-server", "-p", String(DB_PORT), "-m", "20"], { stdio: "pipe", detached: true });
  await new Promise<void>((resolve, reject) => {
    database.stdout!.on("data", (d) => String(d).includes("listening") && resolve());
    database.on("exit", () => reject(new Error("Local database start nahi hui")));
  });
  await promisify(execFile)("npx", ["prisma", "db", "migrate", "--db", DB_URL, "--no-advance-ref"]);
  process.env.DATABASE_URL = DB_URL;
  process.env.SUPABASE_URL = "http://127.0.0.1:1";
  process.env.SUPABASE_SECRET_KEY = "sb_secret_test";
  process.env.FRONTEND_URL = "http://localhost:3000";
  process.env.DEFAULT_BANK_SLUG = "first";
  const { app } = await import("../src/app.js");
  const db = await import("../src/prisma/db.js");
  engine = await import("../src/services/engine.js");
  closeDb = db.closeDb;
  orm = db.getDb().orm.public;
  api = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${(api.address() as { port: number }).port}/api`;

  const first = await newBank("first");
  bankId = first.id;
  staff = first.cookie;
  otherStaff = (await newBank("second")).cookie;
  hospitalId = (await orm.Hospital.create({ bloodBankId: bankId, ...LIAQUAT })).id;
  family = await session("app", { phone: "+923001234567" });
});

after(async () => {
  api?.close();
  await closeDb?.();
  if (database?.pid) process.kill(-database.pid);
});

test("sirf sahi donors, qareebi pehle; chup rahein to agla round; ek haan kahe to baqi ko chhutti", async () => {
  const near = await donor(2);
  const mid = await donor(4);
  const far = await donor(9);
  await donor(1, { bloodGroup: "B+" });
  await donor(1, { lastDonatedAt: later(-60 * 24 * 30) });
  await donor(1, { alertsEnabled: false });
  await donor(9, { alertRadiusKm: 5 });

  assert.equal((await ask("A+")).status, 201);
  assert.equal((await ask("A+")).status, 409);
  const { id } = await running();
  assert.deepEqual((await alertsOf(id)).map((a) => a.donorId).sort(), [near.id, mid.id].sort());

  await engine.advance(id); // Waqt se pehle kuch nahi hota.
  assert.equal((await alertsOf(id)).length, 2);
  await engine.advance(id, later(1.1));
  assert.equal((await alertsOf(id)).length, 3);
  assert.equal((await running()).searchRadiusKm, 15);

  assert.equal((await call("GET", "/app/home", far.cookie)).body.alert.hospital.name, LIAQUAT.name);
  // Doosre donor ki alert ka jawab koi aur nahi de sakta.
  const nearAlert = await orm.DonorAlert.first({ requestId: id, donorId: near.id });
  assert.equal((await call("POST", `/app/alerts/${nearAlert!.id}`, far.cookie, { coming: true })).status, 404);

  // Do donors ek sath haan kahen: sirf ek ko jagah milti hai.
  const both = await Promise.all([answer(near, id, true), answer(mid, id, true)]);
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 409]);
  const statuses = (await alertsOf(id)).map((a) => a.status).sort();
  assert.deepEqual(statuses, ["accepted", "stood_down", "stood_down"]);

  const seen = await call("GET", "/app/request", family);
  assert.equal(seen.body.request.status, "found");
  assert.equal(seen.body.request.donors.length, 1);
  assert.ok(!JSON.stringify(seen.body).includes("+92300111") && !JSON.stringify(seen.body).includes(" Test"), "family ko phone ya poora naam nahi");

  // Wo na aa sake to search khud dobara.
  const winner = both[0].status === 200 ? near : mid;
  assert.equal((await answer(winner, id, false)).status, 200);
  assert.equal((await running()).status, "searching");
  assert.equal((await alertsOf(id)).filter((a) => a.status === "sent").length, 2);
  assert.equal((await call("POST", "/app/request/cancel", family)).status, 200);
  assert.equal((await call("GET", "/app/request", family)).body.request, null);
  assert.equal((await call("GET", "/app/home", far.cookie)).body.alert, null);
});

test("donor na mile to staff ko khabar; staff ki call, pohanchna aur donation", async () => {
  await ask("A+");
  const { id } = await running();
  await engine.advance(id, later(4));
  const overview = await call("GET", "/console/overview", staff);
  assert.equal(overview.body.requests[0].needsStaff, true);

  const detail = await call("GET", `/console/requests/${id}`, staff);
  const [first] = detail.body.donors;
  const mark = (outcome: string, cookie = staff) => call("POST", `/console/requests/${id}/donors/${first.id}`, cookie, { outcome });
  assert.equal((await mark("no_answer")).status, 200);
  assert.equal((await mark("donated")).status, 409);
  assert.equal((await mark("coming")).status, 200);
  assert.equal((await mark("arrived")).status, 200);
  assert.equal((await mark("donated")).status, 200);
  assert.equal((await running()).status, "completed");
  assert.equal((await orm.Donation.where({ requestId: id }).all()).length, 1);

  // Doosra blood bank, aur login ke baghair.
  assert.equal((await call("GET", `/console/requests/${id}`, otherStaff)).status, 404);
  assert.equal((await mark("coming", otherStaff)).status, 404);
  assert.equal((await call("POST", `/console/requests/${id}/cancel`, otherStaff)).status, 404);
  assert.deepEqual((await call("GET", "/console/overview", otherStaff)).body.requests, []);
  assert.deepEqual((await call("GET", "/console/donors", otherStaff)).body, { donors: [], total: 0, next: null });
  assert.deepEqual((await call("GET", "/console/form", otherStaff)).body.hospitals, []);
  for (const path of ["/console/overview", "/console/donors", "/console/form", `/console/requests/${id}`]) assert.equal((await call("GET", path)).status, 401);
  for (const path of ["/app/request", "/app/request/cancel", "/app/alerts/x", "/console/requests", "/console/donors"]) assert.equal((await call("POST", path)).status, 401);
});

test("staff donor aur request khud add karta hai; login ke baghair Home khaali", async () => {
  const person = { name: "Naya Donor", phone: "0300 7654321", bloodGroup: "O-", areaId: "johar" };
  assert.equal((await call("POST", "/console/donors", staff, person)).status, 201);
  assert.equal((await call("POST", "/console/donors", staff, person)).status, 409);
  const body = { hospitalId, bloodGroup: "O-", units: 1, urgency: "now", name: "Ghar Wala", phone: "0300 7654322" };
  const made = await call("POST", "/console/requests", staff, body);
  assert.equal(made.status, 201);
  assert.equal((await alertsOf(made.body.id)).length, 1);
  assert.equal((await call("POST", "/console/requests", otherStaff, body)).status, 400);
  const home = await call("GET", "/app/home");
  assert.equal(home.status, 200);
  assert.deepEqual([home.body.signedIn, home.body.donor, home.body.nearby], [false, null, []]);
  assert.equal((await call("GET", "/app/info")).body.hospitals.length, 1);
});

test("donors ki list pannon mein: cursor se agla panna, search backend par, doosre bank ka kuch nahi", async () => {
  const bank = await newBank("paged");
  const names = Array.from({ length: 7 }, (_, i) => `Zeta ${String.fromCharCode(65 + i)} Paged`);
  for (const [i, name] of names.entries()) {
    await orm.Donor.create({ bloodBankId: bank.id, name, phone: `+92301555${String(i).padStart(4, "0")}`, bloodGroup: i === 3 ? "O-" : "B+", area: i % 2 ? "Korangi" : "Defence" });
  }
  // Wahi naam doosre bank mein: kabhi nahi dikhna chahiye.
  await orm.Donor.create({ bloodBankId: bankId, name: "Zeta A Paged", phone: "+923015559999", bloodGroup: "B+" });

  const seen: string[] = [];
  let next: string | null = null;
  let pages = 0;
  do {
    const res = await call("GET", `/console/donors?limit=3${next ? `&after=${next}` : ""}`, bank.cookie);
    assert.equal(res.status, 200);
    assert.equal(res.body.total, 7);
    assert.ok(res.body.donors.length <= 3);
    seen.push(...res.body.donors.map((d: { name: string }) => d.name));
    next = res.body.next;
    pages++;
  } while (next);
  assert.equal(pages, 3);
  assert.deepEqual(seen, names);

  const search = async (q: string) => (await call("GET", `/console/donors?q=${encodeURIComponent(q)}`, bank.cookie)).body;
  assert.equal((await search("korangi")).total, 3);
  assert.equal((await search("O−")).donors[0].name, names[3]);
  assert.equal((await search("0301 5550002")).donors[0].name, names[2]);
  assert.equal((await search("%")).total, 0);

  const ids = (await search("korangi")).donors.map((d: { id: string }) => d.id);
  const otherId = (await orm.Donor.first({ bloodBankId: bankId, phone: "+923015559999" }))!.id;
  const picked = await call("GET", `/console/donors?ids=${[...ids, otherId, "not-an-id"].join(",")}`, bank.cookie);
  assert.equal(picked.body.donors.length, 3);
  assert.equal((await call("GET", "/console/donors?after=garbage", bank.cookie)).status, 400);
  assert.equal((await call("GET", "/console/donors?limit=500", bank.cookie)).status, 400);
});
