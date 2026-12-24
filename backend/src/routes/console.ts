import { Router } from "express";
import { z } from "zod";
import { HttpError, parseBody } from "../lib/http.js";
import { accentColor, bankName, email, personName, phone, role } from "../lib/validation.js";
import { requireBankAdmin, requireStaff } from "../middleware/auth.js";
import { getDb } from "../prisma/db.js";
import { consoleRequestsRouter } from "./consoleRequests.js";
import { inviteStaff, listStaff, renewSetupLink, setStaffActive } from "../services/staff.js";

// Blood bank ka portal. Har query staff.bloodBankId se bandhi hai, id kabhi request se nahi li jati.
export const consoleRouter = Router();
consoleRouter.use(requireStaff);
consoleRouter.use(consoleRequestsRouter);

consoleRouter.get("/me", (_req, res) => {
  const { id, name, email, role, bloodBank } = res.locals.staff;
  res.json({
    id,
    name,
    email,
    role,
    bank: {
      name: bloodBank.name,
      city: bloodBank.city,
      accentColor: bloodBank.accentColor,
      logoUrl: bloodBank.logoUrl,
      senderName: bloodBank.senderName,
    },
  });
});

// ---------- Team (sirf admin) ----------

function staffId(value: unknown): string {
  const result = z.uuid().safeParse(value);
  if (!result.success) throw new HttpError(404, "This person was not found.");
  return result.data;
}

consoleRouter.get("/team", requireBankAdmin, async (_req, res) => {
  res.json(await listStaff(res.locals.staff.bloodBankId));
});

consoleRouter.post("/team", requireBankAdmin, async (req, res) => {
  const person = parseBody(z.object({ name: personName, email, role }), req.body);
  const setupUrl = await getDb().transaction((tx) => inviteStaff(tx, res.locals.staff.bloodBankId, person));
  res.status(201).json({ setupUrl });
});

consoleRouter.patch("/team/:id", requireBankAdmin, async (req, res) => {
  const { active } = parseBody(z.object({ active: z.boolean() }), req.body);
  const id = staffId(req.params.id);
  // Is se kam az kam ek admin hamesha bacha rehta hai.
  if (id === res.locals.staff.id) throw new HttpError(409, "You can't turn off your own access.");
  await setStaffActive(res.locals.staff.bloodBankId, id, active);
  res.json({ ok: true });
});

consoleRouter.post("/team/:id/setup-link", requireBankAdmin, async (req, res) => {
  res.json({ setupUrl: await renewSetupLink(res.locals.staff.bloodBankId, staffId(req.params.id)) });
});

// ---------- Settings (dekhna sab, badalna sirf admin) ----------

const minutes = z.int("Enter whole minutes").min(1, "Use at least 1 minute").max(1440, "Use 1440 minutes or fewer");
const rule = z.object({
  urgency: z.enum(["now", "today", "later"]),
  donorsPerRound: z.int("Enter a whole number of donors").min(1, "Ask at least 1 donor").max(50, "Ask 50 donors or fewer"),
  nextRoundMinutes: minutes,
  staffCallMinutes: minutes,
});
const settings = z.object({ senderName: bankName, phone, accentColor, alertRules: z.array(rule).length(3) });

const URGENCY_ORDER = ["now", "today", "later"];

consoleRouter.get("/settings", async (_req, res) => {
  const { bloodBank } = res.locals.staff;
  const rules = await getDb().orm.public.AlertRule.where({ bloodBankId: bloodBank.id }).all();
  res.json({
    name: bloodBank.name,
    city: bloodBank.city,
    senderName: bloodBank.senderName,
    phone: bloodBank.phone,
    accentColor: bloodBank.accentColor,
    alertRules: rules
      .map(({ urgency, donorsPerRound, nextRoundMinutes, staffCallMinutes }) => ({
        urgency, donorsPerRound, nextRoundMinutes, staffCallMinutes,
      }))
      .sort((a, b) => URGENCY_ORDER.indexOf(a.urgency) - URGENCY_ORDER.indexOf(b.urgency)),
  });
});

consoleRouter.put("/settings", requireBankAdmin, async (req, res) => {
  const { alertRules, ...bank } = parseBody(settings, req.body);
  const { bloodBankId } = res.locals.staff;
  await getDb().transaction(async (tx) => {
    await tx.orm.public.BloodBank.where({ id: bloodBankId }).updateFirst(bank);
    for (const { urgency, ...values } of alertRules) {
      await tx.orm.public.AlertRule.where({ bloodBankId, urgency }).updateFirst(values);
    }
  });
  res.json({ ok: true });
});
