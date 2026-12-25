import { Router } from "express";
import { z } from "zod";
import { AREAS } from "../data/karachi.js";
import { HttpError, parseBody } from "../lib/http.js";
import { startSession } from "../lib/sessions.js";
import { bloodGroup, mobile, personName } from "../lib/validation.js";
import { requireAppUser } from "../middleware/auth.js";
import { getDb } from "../prisma/db.js";
import { appBank, area, donorProfile, findDonor } from "../services/donors.js";
import { DEMO_LOGINS, refreshDemoDonor } from "../services/demo.js";

// Donor aur family ki app. Login sirf demo accounts se (SMS nahi). Har query session ke phone aur app ke blood bank se bandhi hai.
export const appRouter = Router();

const areaId = z.enum(AREAS.map((a) => a.id) as [string, ...string[]], "Pick your area");
const radius = z.union([z.literal(5), z.literal(10), z.literal(15)], "Pick 5, 10 or 15 km");

// Ilaqon ki list: join form ke liye, login ke baghair.
appRouter.get("/areas", (_req, res) => {
  res.json(AREAS.map(({ id, name }) => ({ id, name })));
});

// Demo account se login: join page ke buttons. Sirf DEMO_LOGINS ke farzi 0399 numbers, koi asli number nahi.
const demoPhones = [...DEMO_LOGINS.donors.map((d) => d.phone), DEMO_LOGINS.family];
appRouter.post("/demo-login", async (req, res) => {
  const { phone } = parseBody(z.object({ phone: mobile }), req.body);
  if (!demoPhones.includes(phone)) throw new HttpError(400, "Pick one of the demo accounts.");
  const bank = await appBank();
  await refreshDemoDonor(phone);
  await startSession(res, "app", phone);
  res.json({ donor: (await findDonor(bank.id, phone)) !== null });
});

appRouter.use(requireAppUser);

// Login kiya hua shakhs. Donor na ho to donor: null (family, ya jis ne abhi register nahi kiya).
appRouter.get("/me", async (_req, res) => {
  const { phone, bank } = res.locals.app;
  const donor = await findDonor(bank.id, phone);
  res.json({
    phone,
    bank: { name: bank.name, senderName: bank.senderName, phone: bank.phone, accentColor: bank.accentColor },
    donor: donor && (await donorProfile(donor)),
  });
});

const newDonor = z.object({ name: personName, bloodGroup, areaId });

appRouter.post("/donor", async (req, res) => {
  const body = parseBody(newDonor, req.body);
  const { phone, bank } = res.locals.app;
  if (await findDonor(bank.id, phone)) throw new HttpError(409, "This number is already registered as a donor.");
  await getDb().orm.public.Donor.create({
    bloodBankId: bank.id,
    phone,
    name: body.name,
    bloodGroup: body.bloodGroup,
    ...area(body.areaId as (typeof AREAS)[number]["id"]),
  });
  res.status(201).json({ ok: true });
});

const donorChanges = z
  .object({ name: personName, areaId, alertsEnabled: z.boolean(), alertRadiusKm: radius })
  .partial()
  .strict();

appRouter.patch("/donor", async (req, res) => {
  const { areaId: newArea, ...changes } = parseBody(donorChanges, req.body);
  const { phone, bank } = res.locals.app;
  const updated = await getDb()
    .orm.public.Donor.where({ bloodBankId: bank.id, phone })
    .updateFirst({ ...changes, ...(newArea ? area(newArea as (typeof AREAS)[number]["id"]) : {}) });
  if (!updated) throw new HttpError(404, "Join as a donor first.");
  res.json({ ok: true });
});
