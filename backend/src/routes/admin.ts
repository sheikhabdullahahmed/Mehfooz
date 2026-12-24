import { Router } from "express";
import { z } from "zod";
import { HttpError, parseBody } from "../lib/http.js";
import { accentColor, bankName, city, email, personName, phone } from "../lib/validation.js";
import { requireAdmin } from "../middleware/auth.js";
import { getDb } from "../prisma/db.js";
import { createBank, getBank, listBanks, setBankStatus } from "../services/banks.js";
import { inviteStaff, listStaff, renewSetupLink } from "../services/staff.js";

// Super admin portal: tamam blood banks.
export const adminRouter = Router();
adminRouter.use(requireAdmin);

// Ye naam aage chal kar subdomain banega (city-blood-bank.example.com), is liye hamare apne naam mana hain.
const RESERVED_SLUGS = ["admin", "api", "app", "console", "www"];
const slug = z
  .string("Enter a short name")
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use only letters, numbers and dashes in the short name")
  .min(3, "Use at least 3 letters in the short name")
  .max(40, "That short name is too long")
  .refine((s) => !RESERVED_SLUGS.includes(s), "Pick a different short name");

const newBank = z.object({ name: bankName, slug, city, accentColor, phone, adminName: personName, adminEmail: email });
const idParam = z.object({ id: z.uuid("Not found") });

function bankId(params: unknown): string {
  const result = idParam.safeParse(params);
  if (!result.success) throw new HttpError(404, "This blood bank was not found.");
  return result.data.id;
}

adminRouter.get("/me", (_req, res) => {
  const { name, email } = res.locals.admin;
  res.json({ name, email });
});

adminRouter.get("/banks", async (_req, res) => {
  res.json(await listBanks());
});

adminRouter.post("/banks", async (req, res) => {
  const { adminName, adminEmail, ...bank } = parseBody(newBank, req.body);
  const created = await createBank({ ...bank, senderName: bank.name }, { name: adminName, email: adminEmail });
  res.status(201).json(created);
});

adminRouter.get("/banks/:id", async (req, res) => {
  const bank = await getBank(bankId(req.params));
  res.json({ ...bank, staff: await listStaff(bank.id) });
});

adminRouter.patch("/banks/:id", async (req, res) => {
  const { status } = parseBody(z.object({ status: z.enum(["active", "suspended"]) }), req.body);
  await setBankStatus(bankId(req.params), status);
  res.json({ ok: true });
});

adminRouter.post("/banks/:id/admins", async (req, res) => {
  const person = parseBody(z.object({ name: personName, email }), req.body);
  const bank = await getBank(bankId(req.params));
  const setupUrl = await getDb().transaction((tx) => inviteStaff(tx, bank.id, { ...person, role: "admin" }));
  res.status(201).json({ setupUrl });
});

adminRouter.post("/banks/:id/staff/:staffId/setup-link", async (req, res) => {
  const staffId = z.uuid().safeParse(req.params.staffId);
  if (!staffId.success) throw new HttpError(404, "This person was not found.");
  res.json({ setupUrl: await renewSetupLink(bankId(req.params), staffId.data) });
});
