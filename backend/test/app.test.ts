import assert from "node:assert/strict";
import { execFile, spawn, type ChildProcess } from "node:child_process";
import type { Server } from "node:http";
import { after, before, test } from "node:test";
import { promisify } from "node:util";

// Donor/family app: demo account login aur donor ki profile, asli Express app aur local Postgres (PGlite) par.

const DB_PORT = 5544;
const DB_URL = `postgresql://postgres:postgres@127.0.0.1:${DB_PORT}/postgres?sslmode=disable`;

let database: ChildProcess;
let api: Server;
let base = "";
let closeDb: () => Promise<void>;
let orm: ReturnType<typeof import("../src/prisma/db.js").getDb>["orm"]["public"];

type Reply = { status: number; body: any; cookie: string };

async function call(method: string, path: string, options: { body?: unknown; cookie?: string; headers?: Record<string, string> } = {}): Promise<Reply> {
  const res = await fetch(base + path, {
    method,
    headers: { "content-type": "application/json", cookie: options.cookie ?? "", ...options.headers },
    body: method === "GET" ? undefined : JSON.stringify(options.body ?? {}),
  });
  const setCookie = res.headers.getSetCookie()[0] ?? "";
  return { status: res.status, body: await res.json(), cookie: setCookie.split(";")[0] };
}

// Har phone apni IP se, taa ke IP wali rok doosre tests par na lage.
let ipCount = 0;
const newIp = () => ({ "x-forwarded-for": `198.51.100.${++ipCount}` });

// Koi bhi number login: session seedha database mein (app mein login sirf demo accounts se hota hai).
async function signIn(phone: string) {
  const { newToken, hashToken } = await import("../src/lib/tokens.js");
  const token = newToken();
  await orm.Session.create({ tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 60 * 60 * 1000), phone });
  return { cookie: `app_session=${token}` };
}

const demoLogin = (phone: string) => call("POST", "/app/demo-login", { headers: newIp(), body: { phone } });

let bankId = "";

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

  const { app } = await import("../src/app.js");
  const db = await import("../src/prisma/db.js");
  closeDb = db.closeDb;
  orm = db.getDb().orm.public;
  api = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${(api.address() as { port: number }).port}/api`;
});

after(async () => {
  api?.closeAllConnections();
  api?.close();
  await closeDb?.();
  if (database?.pid) process.kill(-database.pid, "SIGTERM");
});

const bank = (slug: string) => ({ name: `Bank ${slug}`, slug, city: "Karachi", senderName: `Bank ${slug}` });

test("koi blood bank na ho to app band hai", async () => {
  assert.equal((await demoLogin("0399 9999999")).status, 503);
  bankId = (await orm.BloodBank.create(bank("first"))).id;
});

test("bina login ke donor ka kuch nahi milta", async () => {
  for (const [method, path] of [["GET", "/app/me"], ["POST", "/app/donor"], ["PATCH", "/app/donor"]]) {
    assert.equal((await call(method, path, { body: {} })).status, 401, path);
    assert.equal((await call(method, path, { body: {}, cookie: "app_session=x" })).status, 401, path);
  }
  // Staff ki cookie se app nahi khulti.
  assert.equal((await call("GET", "/app/me", { cookie: "staff_session=x" })).status, 401);
  assert.equal((await call("GET", "/app/areas")).status, 200);
});

test("login sirf demo accounts se: asli ya ghalat number par nahi", async () => {
  for (const phone of ["12345", "02134567890", "+1 555 123 4567", "", "0300 1234567", "0399 0000006"]) {
    const res = await demoLogin(phone);
    assert.equal(res.status, 400, phone);
    assert.equal(res.cookie, "", phone);
  }
});

test("naya donor: register, profile, settings", async () => {
  const phone = "+923001112233";
  const { cookie } = await signIn(phone);
  const me = await call("GET", "/app/me", { cookie });
  assert.equal(me.status, 200);
  assert.equal(me.body.phone, phone);
  assert.equal(me.body.donor, null);

  const bad = await call("POST", "/app/donor", { cookie, body: { name: "Sara Khan", bloodGroup: "C+", areaId: "johar" } });
  assert.equal(bad.status, 400);
  const joined = await call("POST", "/app/donor", { cookie, body: { name: "Sara Khan", bloodGroup: "O-", areaId: "johar" } });
  assert.equal(joined.status, 201);
  assert.equal((await call("POST", "/app/donor", { cookie, body: { name: "Sara Khan", bloodGroup: "O-", areaId: "johar" } })).status, 409);

  const donor = (await call("GET", "/app/me", { cookie })).body.donor;
  assert.equal(donor.name, "Sara Khan");
  assert.equal(donor.bloodGroup, "O-");
  assert.equal(donor.area, "Gulistan-e-Johar");
  assert.equal(donor.alertsEnabled, true);
  assert.equal(donor.record.donations, 0);
  assert.equal(donor.record.nextEligibleAt, null);

  assert.equal((await call("PATCH", "/app/donor", { cookie, body: { alertsEnabled: false, alertRadiusKm: 5, areaId: "defence" } })).status, 200);
  // Blood group, phone ya bank donor khud nahi badal sakta.
  assert.equal((await call("PATCH", "/app/donor", { cookie, body: { bloodGroup: "AB+" } })).status, 400);
  assert.equal((await call("PATCH", "/app/donor", { cookie, body: { phone: "+923009999999" } })).status, 400);
  assert.equal((await call("PATCH", "/app/donor", { cookie, body: { alertRadiusKm: 7 } })).status, 400);
  const changed = (await call("GET", "/app/me", { cookie })).body.donor;
  assert.equal(changed.alertsEnabled, false);
  assert.equal(changed.alertRadiusKm, 5);
  assert.equal(changed.area, "Defence");
  assert.equal(changed.bloodGroup, "O-");
});

test("donor ka record: donations, dobara kab, calls", async () => {
  const phone = "+923004445566";
  const { cookie } = await signIn(phone);
  await call("POST", "/app/donor", { cookie, body: { name: "Bilal Rehman", bloodGroup: "B+", areaId: "korangi" } });
  const donor = (await orm.Donor.first({ bloodBankId: bankId, phone }))!;
  const hospital = await orm.Hospital.create({ bloodBankId: bankId, name: "Indus Hospital", latitude: 24.81659, longitude: 67.11139 });
  const recent = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
  await orm.Donation.create({ donorId: donor.id, hospitalId: hospital.id, donatedAt: new Date("2025-08-01T10:00:00Z") });
  await orm.Donation.create({ donorId: donor.id, hospitalId: hospital.id, donatedAt: recent });

  const { record } = (await call("GET", "/app/me", { cookie })).body.donor;
  assert.equal(record.donations, 2);
  assert.equal(new Date(record.lastDonatedAt).getTime(), recent.getTime());
  assert.equal(new Date(record.nextEligibleAt).getTime(), recent.getTime() + 90 * 24 * 60 * 60 * 1000);
  assert.deepEqual(record.history.map((h: { hospital: string }) => h.hospital), ["Indus Hospital", "Indus Hospital"]);
});

test("doosre blood bank ka wahi number alag donor hai", async () => {
  const phone = "+923007778899";
  const other = await orm.BloodBank.create(bank("second"));
  await orm.Donor.create({ bloodBankId: other.id, phone, name: "Other Bank Donor", bloodGroup: "A+" });
  const { cookie } = await signIn(phone);
  assert.equal((await call("GET", "/app/me", { cookie })).body.donor, null);
  // Koi blood bank khula na ho to app band.
  await orm.BloodBank.where((b) => b.id.in([bankId, other.id])).updateAll({ status: "suspended" });
  const me = await call("GET", "/app/me", { cookie });
  await orm.BloodBank.where((b) => b.id.in([bankId, other.id])).updateAll({ status: "active" });
  assert.equal(me.status, 503);
});

test("demo account: tap karte hi login, donor phir tayyar", async () => {
  const family = await demoLogin("0399 9999999");
  assert.equal(family.status, 200);
  assert.equal(family.body.donor, false);
  assert.equal((await call("GET", "/app/me", { cookie: family.cookie })).body.phone, "+923999999999");
  const { logins } = (await call("GET", "/app/demo")).body;
  assert.equal(logins.donors.length, 3);

  // Khoon de chuka demo donor login par phir tayyar.
  const demo = { bloodBankId: bankId, phone: "+923998880003" };
  await orm.Donor.create({ ...demo, name: "Bilal Demo", bloodGroup: "A-", lastDonatedAt: new Date() });
  const donor = await demoLogin("0399 8880003");
  assert.equal(donor.status, 200);
  assert.equal(donor.body.donor, true);
  assert.equal((await orm.Donor.first(demo))!.lastDonatedAt, null);
});

test("app se logout ke baad purani cookie bekaar", async () => {
  const { cookie } = (await demoLogin("0399 8880001"));
  assert.equal((await call("POST", "/auth/logout", { cookie, body: { portal: "app" } })).status, 200);
  assert.equal((await call("GET", "/app/me", { cookie })).status, 401);
});
