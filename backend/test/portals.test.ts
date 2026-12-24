import assert from "node:assert/strict";
import { execFile, spawn, type ChildProcess } from "node:child_process";
import type { Server } from "node:http";
import { after, before, test } from "node:test";
import { promisify } from "node:util";
import { startFakeSupabaseAuth } from "./fakeSupabaseAuth.js";

// Login aur ijazat ke rules, asli Express app aur local Postgres (PGlite) par. Chalana: npm test -w backend

const DB_PORT = 5534;
const AUTH_PORT = 5535;
const DB_URL = `postgresql://postgres:postgres@127.0.0.1:${DB_PORT}/postgres?sslmode=disable`;

let database: ChildProcess;
let auth: Server;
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

const login = (email: string, password: string) =>
  call("POST", "/auth/login", { body: { email, password } });
const tokenOf = (setupUrl: string) => setupUrl.split("#")[1];

const newBank = (slug: string, adminEmail: string) => ({
  name: `Bank ${slug}`, slug, city: "Karachi", accentColor: "#db2417", phone: "+92 21 111 2222", adminName: "Admin Person", adminEmail,
});

// Bank bana kar us ke admin ka login deta hai.
async function openBank(superAdmin: string, slug: string, email: string) {
  const created = await call("POST", "/admin/banks", { cookie: superAdmin, body: newBank(slug, email) });
  assert.equal(created.status, 201);
  const setup = await call("POST", "/auth/setup", { body: { token: tokenOf(created.body.setupUrl), password: "bank-admin-pass" } });
  assert.equal(setup.status, 200);
  return { id: created.body.id as string, setupUrl: created.body.setupUrl as string, cookie: setup.cookie };
}

let superAdmin = "";

before(async () => {
  database = spawn("npx", ["pglite-server", "-p", String(DB_PORT), "-m", "20"], { stdio: "pipe", detached: true });
  await new Promise<void>((resolve, reject) => {
    database.stdout!.on("data", (d) => String(d).includes("listening") && resolve());
    database.on("exit", () => reject(new Error("Local database start nahi hui")));
  });
  await promisify(execFile)("npx", ["prisma", "db", "migrate", "--db", DB_URL, "--no-advance-ref"]);

  process.env.DATABASE_URL = DB_URL;
  process.env.SUPABASE_URL = `http://127.0.0.1:${AUTH_PORT}`;
  process.env.SUPABASE_SECRET_KEY = "sb_secret_test";
  process.env.FRONTEND_URL = "http://localhost:3000";
  auth = await startFakeSupabaseAuth(AUTH_PORT);

  const { app } = await import("../src/app.js");
  const db = await import("../src/prisma/db.js");
  const { createAuthUser } = await import("../src/lib/authUsers.js");
  closeDb = db.closeDb;
  orm = db.getDb().orm.public;
  api = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${(api.address() as { port: number }).port}/api`;

  const authUserId = await createAuthUser("root@test.example", "super-admin-pass");
  await orm.PlatformAdmin.create({ authUserId, name: "Root", email: "root@test.example" });
  const signedIn = await login("Root@Test.example ", "super-admin-pass");
  assert.equal(signedIn.status, 200);
  superAdmin = signedIn.cookie;
});

after(async () => {
  api?.closeAllConnections();
  api?.close();
  auth?.closeAllConnections();
  auth?.close();
  await closeDb?.();
  if (database?.pid) process.kill(-database.pid, "SIGTERM");
});

test("bina login ke dono portals band hain", async () => {
  for (const path of ["/admin/me", "/admin/banks", "/console/me", "/console/team", "/console/settings"]) {
    assert.equal((await call("GET", path)).status, 401, path);
    assert.equal((await call("GET", path, { cookie: "staff_session=x; admin_session=x" })).status, 401, path);
  }
});

test("ek hi login, magar har shakhs sirf apne portal mein", async () => {
  const bank = await openBank(superAdmin, "portal-bank", "portal@test.example");
  const staffLogin = await login("portal@test.example", "bank-admin-pass");
  assert.equal(staffLogin.body.portal, "staff");
  assert.match(staffLogin.cookie, /^staff_session=/);
  const adminLogin = await login("root@test.example", "super-admin-pass");
  assert.equal(adminLogin.body.portal, "admin");
  assert.match(adminLogin.cookie, /^admin_session=/);
  assert.equal((await call("GET", "/admin/banks", { cookie: bank.cookie })).status, 401);
  assert.equal((await call("GET", "/console/me", { cookie: superAdmin })).status, 401);
  // Staff ka token admin wali cookie mein dalna bhi kaam nahi karta.
  assert.equal((await call("GET", "/admin/banks", { cookie: bank.cookie.replace("staff_", "admin_") })).status, 401);
});

test("cookie httpOnly hai aur database mein asal token nahi", async () => {
  const res = await fetch(`${base}/auth/login`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "root@test.example", password: "super-admin-pass" }),
  });
  const cookie = res.headers.getSetCookie()[0];
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  const token = cookie.split(";")[0].split("=")[1];
  assert.equal(await orm.Session.first({ tokenHash: token }), null);
});

test("password link sirf ek dafa chalta hai aur expire hota hai", async () => {
  const bank = await openBank(superAdmin, "link-bank", "link@test.example");
  const again = await call("POST", "/auth/setup", { body: { token: tokenOf(bank.setupUrl), password: "another-password" } });
  assert.equal(again.status, 410);

  const invite = await call("POST", "/console/team", { cookie: bank.cookie, body: { name: "Late Person", email: "late@test.example", role: "staff" } });
  const token = tokenOf(invite.body.setupUrl);
  assert.equal((await call("POST", "/auth/setup/check", { body: { token } })).body.email, "late@test.example");
  assert.equal((await call("POST", "/auth/setup", { body: { token, password: "short" } })).status, 400);
  const staff = await orm.Staff.first({ email: "late@test.example" });
  await orm.SetupLink.where({ staffId: staff!.id }).updateFirst({ expiresAt: new Date(Date.now() - 1000) });
  assert.equal((await call("POST", "/auth/setup", { body: { token, password: "long-enough-pass" } })).status, 410);
});

test("password bhoolne par naya link: purana password aur purane sessions band", async () => {
  const bank = await openBank(superAdmin, "forgot-bank", "forgot@test.example");
  const invite = await call("POST", "/console/team", { cookie: bank.cookie, body: { name: "Sara", email: "sara@test.example", role: "staff" } });
  const first = await call("POST", "/auth/setup", { body: { token: tokenOf(invite.body.setupUrl), password: "first-password" } });
  const sara = await orm.Staff.first({ email: "sara@test.example" });
  const renewed = await call("POST", `/console/team/${sara!.id}/setup-link`, { cookie: bank.cookie });
  assert.equal((await call("POST", "/auth/setup", { body: { token: tokenOf(renewed.body.setupUrl), password: "second-password" } })).status, 200);
  assert.equal((await call("GET", "/console/me", { cookie: first.cookie })).status, 401);
  assert.equal((await login("sara@test.example", "first-password")).status, 401);
  assert.equal((await login("sara@test.example", "second-password")).status, 200);
});

test("ek blood bank doosre ka kuch dekh ya badal nahi sakta", async () => {
  const a = await openBank(superAdmin, "bank-a", "a@test.example");
  const b = await openBank(superAdmin, "bank-b", "b@test.example");
  await call("POST", "/console/team", { cookie: b.cookie, body: { name: "B Staff", email: "b-staff@test.example", role: "staff" } });
  const target = await orm.Staff.first({ email: "b-staff@test.example" });

  const teamA = await call("GET", "/console/team", { cookie: a.cookie });
  assert.deepEqual(teamA.body.map((s: { email: string }) => s.email), ["a@test.example"]);
  assert.equal((await call("PATCH", `/console/team/${target!.id}`, { cookie: a.cookie, body: { active: false } })).status, 404);
  assert.equal((await call("POST", `/console/team/${target!.id}/setup-link`, { cookie: a.cookie })).status, 404);
  assert.equal((await orm.Staff.first({ id: target!.id }))!.active, true);

  const settings = (await call("GET", "/console/settings", { cookie: a.cookie })).body;
  settings.alertRules[0].donorsPerRound = 7;
  // Request mein doosre bank ki id dalne se bhi asar sirf apne bank par.
  const saved = await call("PUT", "/console/settings", { cookie: a.cookie, body: { ...settings, senderName: "A Blood", bloodBankId: b.id, id: b.id } });
  assert.equal(saved.status, 200);
  const other = (await call("GET", "/console/settings", { cookie: b.cookie })).body;
  assert.equal(other.senderName, "Bank bank-b");
  assert.equal(other.alertRules[0].donorsPerRound, 10);
  assert.equal((await call("GET", "/console/settings", { cookie: a.cookie })).body.alertRules[0].donorsPerRound, 7);
});

test("aam staff team aur settings nahi badal sakta", async () => {
  const bank = await openBank(superAdmin, "role-bank", "role@test.example");
  const invite = await call("POST", "/console/team", { cookie: bank.cookie, body: { name: "Plain Staff", email: "plain@test.example", role: "staff" } });
  const plain = await call("POST", "/auth/setup", { body: { token: tokenOf(invite.body.setupUrl), password: "plain-password" } });
  const settings = await call("GET", "/console/settings", { cookie: plain.cookie });
  assert.equal(settings.status, 200);
  assert.equal((await call("PUT", "/console/settings", { cookie: plain.cookie, body: settings.body })).status, 403);
  assert.equal((await call("GET", "/console/team", { cookie: plain.cookie })).status, 403);
  assert.equal((await call("POST", "/console/team", { cookie: plain.cookie, body: { name: "X Y", email: "x@test.example", role: "admin" } })).status, 403);
});

test("access band karne ya bank rokne se login foran khatam", async () => {
  const bank = await openBank(superAdmin, "stop-bank", "stop@test.example");
  const invite = await call("POST", "/console/team", { cookie: bank.cookie, body: { name: "Leaver", email: "leaver@test.example", role: "staff" } });
  const leaver = await call("POST", "/auth/setup", { body: { token: tokenOf(invite.body.setupUrl), password: "leaver-password" } });
  const [admin, person] = (await call("GET", "/console/team", { cookie: bank.cookie })).body;
  assert.equal((await call("PATCH", `/console/team/${admin.id}`, { cookie: bank.cookie, body: { active: false } })).status, 409);
  assert.equal((await call("PATCH", `/console/team/${person.id}`, { cookie: bank.cookie, body: { active: false } })).status, 200);
  assert.equal((await call("GET", "/console/me", { cookie: leaver.cookie })).status, 401);
  assert.equal((await login("leaver@test.example", "leaver-password")).status, 403);

  assert.equal((await call("PATCH", `/admin/banks/${bank.id}`, { cookie: superAdmin, body: { status: "suspended" } })).status, 200);
  assert.equal((await call("GET", "/console/me", { cookie: bank.cookie })).status, 401);
  assert.equal((await login("stop@test.example", "bank-admin-pass")).status, 403);
  await call("PATCH", `/admin/banks/${bank.id}`, { cookie: superAdmin, body: { status: "active" } });
  assert.equal((await login("stop@test.example", "bank-admin-pass")).status, 200);
});

test("wahi email ya short name do dafa nahi, aur adhoora bank nahi banta", async () => {
  await openBank(superAdmin, "first-bank", "first@test.example");
  const sameSlug = await call("POST", "/admin/banks", { cookie: superAdmin, body: newBank("first-bank", "new@test.example") });
  assert.equal(sameSlug.status, 409);
  const sameEmail = await call("POST", "/admin/banks", { cookie: superAdmin, body: newBank("second-bank", "first@test.example") });
  assert.equal(sameEmail.status, 409);
  assert.equal(await orm.BloodBank.first({ slug: "second-bank" }), null);
  assert.equal((await call("POST", "/admin/banks", { cookie: superAdmin, body: newBank("console", "c@test.example") })).status, 400);
});

test("logout ke baad purani cookie bekaar", async () => {
  const { cookie } = await login("root@test.example", "super-admin-pass");
  assert.equal((await call("POST", "/auth/logout", { cookie, body: { portal: "admin" } })).status, 200);
  assert.equal((await call("GET", "/admin/me", { cookie })).status, 401);
});

test("form se (JSON ke baghair) koi tabdeeli nahi ho sakti", async () => {
  const res = await fetch(`${base}/admin/banks`, { method: "POST", headers: { cookie: superAdmin, "content-type": "text/plain" }, body: "{}" });
  assert.equal(res.status, 415);
});

test("baar baar ghalat password par rok lagti hai", async () => {
  const headers = { "x-forwarded-for": "203.0.113.9" };
  const attempt = () => call("POST", "/auth/login", { headers, body: { email: "root@test.example", password: "wrong" } });
  for (let i = 0; i < 8; i++) assert.equal((await attempt()).status, 401);
  assert.equal((await attempt()).status, 429);
  // Doosri jagah se asli admin phir bhi login kar sakta hai.
  assert.equal((await login("root@test.example", "super-admin-pass")).status, 200);
});
