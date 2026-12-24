import assert from "node:assert/strict";
import { execFile, spawn, type ChildProcess } from "node:child_process";
import type { Server } from "node:http";
import { after, before, test } from "node:test";
import { promisify } from "node:util";

// Donor/family app: phone OTP login aur donor ki profile, asli Express app aur local Postgres (PGlite) par.

const DB_PORT = 5544;
const DB_URL = `postgresql://postgres:postgres@127.0.0.1:${DB_PORT}/postgres?sslmode=disable`;

let database: ChildProcess;
let api: Server;
let base = "";
let closeDb: () => Promise<void>;
let orm: ReturnType<typeof import("../src/prisma/db.js").getDb>["orm"]["public"];
// SMS terminal ki jagah yahan aate hain.
const outbox: { phone: string; text: string }[] = [];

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

const lastCode = (phone: string) => {
  const sms = outbox.findLast((m) => m.phone === phone);
  return sms?.text.match(/^\d{6}/)?.[0] ?? "";
};

// Code mangwa kar sahi code se login.
async function signIn(input: string, phone: string) {
  const headers = newIp();
  assert.equal((await call("POST", "/app/otp", { headers, body: { phone: input } })).status, 200);
  const verified = await call("POST", "/app/verify", { headers, body: { phone: input, code: lastCode(phone) } });
  assert.equal(verified.status, 200);
  return verified;
}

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
  const { sms } = await import("../src/lib/sms.js");
  sms.send = async (phone, text) => void outbox.push({ phone, text });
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
  const res = await call("POST", "/app/otp", { headers: newIp(), body: { phone: "03001234567" } });
  assert.equal(res.status, 503);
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

test("ghalat number par code nahi jata", async () => {
  for (const phone of ["12345", "02134567890", "+1 555 123 4567", ""]) {
    assert.equal((await call("POST", "/app/otp", { headers: newIp(), body: { phone } })).status, 400, phone);
  }
});

test("naya donor: code, register, profile, settings", async () => {
  const phone = "+923001112233";
  const { cookie, body } = await signIn("0300 111-2233", phone);
  assert.equal(body.donor, false);
  // Doosri shakal ka wahi number wahi session deta hai.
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

  // Wapas aaye to donor: true.
  assert.equal((await signIn("923001112233", phone)).body.donor, true);
});

test("donor ka record: donations, dobara kab, calls", async () => {
  const phone = "+923004445566";
  const { cookie } = await signIn(phone, phone);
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
  const { cookie, body } = await signIn(phone, phone);
  assert.equal(body.donor, false);
  assert.equal((await call("GET", "/app/me", { cookie })).body.donor, null);
  // Koi blood bank khula na ho to app band.
  await orm.BloodBank.where((b) => b.id.in([bankId, other.id])).updateAll({ status: "suspended" });
  const me = await call("GET", "/app/me", { cookie });
  await orm.BloodBank.where((b) => b.id.in([bankId, other.id])).updateAll({ status: "active" });
  assert.equal(me.status, 503);
});

test("code ek hi dafa chalta hai aur ghalat koshishon par khatam", async () => {
  const phone = "+923001010101";
  const headers = newIp();
  await call("POST", "/app/otp", { headers, body: { phone } });
  const code = lastCode(phone);
  const wrong = code === "000000" ? "111111" : "000000";
  for (let i = 0; i < 5; i++) {
    assert.equal((await call("POST", "/app/verify", { headers, body: { phone, code: wrong } })).status, 400);
  }
  // Paanch ghalat ke baad sahi code bhi nahi chalta.
  assert.equal((await call("POST", "/app/verify", { headers, body: { phone, code } })).status, 400);

  await call("POST", "/app/otp", { headers, body: { phone } });
  const fresh = lastCode(phone);
  assert.equal((await call("POST", "/app/verify", { headers, body: { phone, code: fresh } })).status, 200);
  assert.equal((await call("POST", "/app/verify", { headers, body: { phone, code: fresh } })).status, 400);
  // 15 minute mein teesre ke baad chautha code nahi.
  await call("POST", "/app/otp", { headers, body: { phone } });
  assert.equal((await call("POST", "/app/otp", { headers, body: { phone } })).status, 429);
});

test("code sirf usi number ka", async () => {
  const headers = newIp();
  await call("POST", "/app/otp", { headers, body: { phone: "03002020202" } });
  const code = lastCode("+923002020202");
  assert.equal((await call("POST", "/app/verify", { headers, body: { phone: "03003030303", code } })).status, 400);
});

test("app se logout ke baad purani cookie bekaar", async () => {
  const { cookie } = await signIn("03004040404", "+923004040404");
  assert.equal((await call("POST", "/auth/logout", { cookie, body: { portal: "app" } })).status, 200);
  assert.equal((await call("GET", "/app/me", { cookie })).status, 401);
});
