import { Router } from "express";
import { z } from "zod";
import { kmBetween } from "../lib/distance.js";
import { HttpError, parseBody } from "../lib/http.js";
import { readSession } from "../lib/sessions.js";
import { bloodGroup, personName, rowId, units, urgency } from "../lib/validation.js";
import { requireAppUser } from "../middleware/auth.js";
import { getDb } from "../prisma/db.js";
import { DEMO_LOGINS } from "../services/demo.js";
import { appBank, DAYS_BETWEEN_DONATIONS, findDonor } from "../services/donors.js";
import { accept, cancel, drop } from "../services/engine.js";
import { createRequest, donorAlert, familyRequest, hospitalsOf, OPEN } from "../services/requests.js";

// Family ki request aur donor ka jawab. app.ts (login, profile) isi pate par hai, is liye login har route par alag lagta hai.
export const appRequestsRouter = Router();

// Request form ke liye: hospitals aur har waqt par kitne donors se poocha jata hai.
appRequestsRouter.get("/info", async (_req, res) => {
  const bank = await appBank();
  const rules = await getDb().orm.public.AlertRule.where({ bloodBankId: bank.id }).all();
  res.json({
    bank: { senderName: bank.senderName, phone: bank.phone },
    hospitals: await hospitalsOf(bank.id),
    donorsPerRound: Object.fromEntries(rules.map((r) => [r.urgency, r.donorsPerRound])),
  });
});

// Join page ke demo accounts (farzi 0399 numbers): app mein login sirf inhi se hota hai.
appRequestsRouter.get("/demo", (_req, res) => {
  res.json({ logins: DEMO_LOGINS });
});

// Header aur Home. Login na ho to bhi chalta hai, bas khaali.
appRequestsRouter.get("/home", async (req, res) => {
  const bank = await appBank();
  const phone = await readSession(req, "app");
  const contact = { senderName: bank.senderName, phone: bank.phone };
  if (!phone) return void res.json({ bank: contact, signedIn: false, donor: null, alert: null, request: null, nearby: [], thanks: null });

  const [donor, request] = await Promise.all([findDonor(bank.id, phone), familyRequest(bank.id, phone)]);
  const alert = donor && (await donorAlert(donor.id));
  res.json({
    bank: contact,
    signedIn: true,
    donor: donor && { name: donor.name, area: donor.area, bloodGroup: donor.bloodGroup },
    alert,
    request: request && { status: request.status, bloodGroup: request.bloodGroup, hospital: request.hospital.name },
    nearby: donor ? await nearby(bank.id, donor, alert?.requestId) : [],
    thanks: donor ? await thanks(donor.id) : null,
  });
});

const DAY_MS = 24 * 60 * 60 * 1000;
// Itne din tak donor ko shukriya aur donation ka record dikhta hai (app khud ek dafa dikha kar band karti hai).
const THANKS_DAYS = 3;

// Donor ki taaza donation: staff ne "donated" lagaya to app shukriya aur record dikhati hai.
async function thanks(donorId: string) {
  const donations = await getDb().orm.public.Donation.include("hospital").where({ donorId }).orderBy((d) => d.donatedAt.desc()).all();
  const last = donations[0];
  if (!last || Date.now() - last.donatedAt.getTime() > THANKS_DAYS * DAY_MS) return null;
  return {
    id: last.id,
    donatedAt: last.donatedAt,
    hospital: last.hospital.name,
    number: donations.length,
    nextEligibleAt: new Date(last.donatedAt.getTime() + DAYS_BETWEEN_DONATIONS * DAY_MS),
  };
}

type Donor = NonNullable<Awaited<ReturnType<typeof findDonor>>>;

// Donor ke qareeb ki doosri requests. Kis ne maangi, ye nahi batate.
async function nearby(bloodBankId: string, donor: Donor, skip: string | undefined) {
  const open = await getDb()
    .orm.public.BloodRequest.include("hospital")
    .include("alerts", (a) => a.count())
    .where((r) => r.status.in([...OPEN]))
    .where({ bloodBankId })
    .all();
  return open
    .filter((r) => r.id !== skip && r.requesterPhone !== donor.phone)
    .map((r) => ({ id: r.id, bloodGroup: r.bloodGroup, hospital: r.hospital.name, status: r.status, asked: r.alerts, distanceKm: kmBetween(donor, r.hospital) }))
    .sort((a, b) => (a.distanceKm ?? 99) - (b.distanceKm ?? 99))
    .slice(0, 3);
}

// ---------- Family ----------

const newRequest = z.object({ hospitalId: rowId, bloodGroup, units, urgency, name: personName });

// Phone number session se aata hai, form se nahi: is liye tasdeeq shuda hai.
appRequestsRouter.post("/request", requireAppUser, async (req, res) => {
  const { name, ...body } = parseBody(newRequest, req.body);
  const { phone, bank } = res.locals.app;
  await createRequest(bank.id, { ...body, requesterName: name, requesterPhone: phone });
  res.status(201).json({ ok: true });
});

appRequestsRouter.get("/request", requireAppUser, async (_req, res) => {
  const { phone, bank } = res.locals.app;
  res.json({ bank: { phone: bank.phone }, request: await familyRequest(bank.id, phone) });
});

appRequestsRouter.post("/request/cancel", requireAppUser, async (_req, res) => {
  const { phone, bank } = res.locals.app;
  const request = await familyRequest(bank.id, phone);
  if (request) await getDb().transaction((tx) => cancel(tx, request.id));
  res.json({ ok: true });
});

// ---------- Donor ----------

appRequestsRouter.post("/alerts/:id", requireAppUser, async (req, res) => {
  const { coming } = parseBody(z.object({ coming: z.boolean() }), req.body);
  const { phone, bank } = res.locals.app;
  const id = rowId.safeParse(req.params.id).data;
  const donor = await findDonor(bank.id, phone);
  const alert = id && donor && (await getDb().orm.public.DonorAlert.first({ id, donorId: donor.id }));
  if (!alert) throw new HttpError(404, "This alert was not found.");
  await getDb().transaction((tx) => (coming ? accept(tx, alert.requestId, alert.donorId) : drop(tx, alert.requestId, alert.donorId, "declined")));
  res.json({ ok: true });
});
