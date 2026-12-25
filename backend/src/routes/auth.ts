import { Router } from "express";
import { z } from "zod";
import { checkPassword } from "../lib/authUsers.js";
import { HttpError, parseBody } from "../lib/http.js";
import { endSession, startSession } from "../lib/sessions.js";
import { email, newPassword } from "../lib/validation.js";
import { clientAddress, FailureLimit } from "../middleware/security.js";
import { getDb } from "../prisma/db.js";
import { describeSetupLink, useSetupLink } from "../services/staff.js";

export const authRouter = Router();

const portal = z.enum(["staff", "admin", "app"]);
const login = z.object({ email, password: z.string("Enter your password").min(1, "Enter your password").max(200) });
const token = z.string().min(1).max(100);

const perPerson = new FailureLimit(8);
const perAddress = new FailureLimit(50);
// Address badal badal kar ek hi email par password andaza karna.
const perEmail = new FailureLimit(30);

authRouter.post("/login", async (req, res) => {
  const body = parseBody(login, req.body);
  const address = clientAddress(req);
  const person = `${address} ${body.email}`;
  perPerson.check(person);
  perAddress.check(address);
  perEmail.check(body.email);

  // Email ghalat ho ya password: jawab ek hi, taa ke kuch andaza na ho.
  const wrong = () => {
    perPerson.fail(person);
    perAddress.fail(address);
    perEmail.fail(body.email);
    return new HttpError(401, "That email or password is not right.");
  };

  const authUserId = await checkPassword(body.email, body.password);
  if (!authUserId) throw wrong();

  // Ek email ya super admin ki hoti hai ya kisi blood bank ke staff ki.
  const admin = await getDb().orm.public.PlatformAdmin.first({ authUserId });
  if (admin) {
    await startSession(res, "admin", admin.id);
  } else {
    const staff = await getDb().orm.public.Staff.include("bloodBank").first({ authUserId });
    if (!staff) throw wrong();
    if (!staff.active) throw new HttpError(403, "Your access was turned off. Ask your blood bank's admin.");
    if (staff.bloodBank.status !== "active") {
      throw new HttpError(403, "This blood bank's account is paused. Contact support.");
    }
    await getDb().orm.public.Staff.where({ id: staff.id }).updateFirst({ lastLoginAt: new Date() });
    await startSession(res, "staff", staff.id);
  }
  perPerson.clear(person);
  res.json({ portal: admin ? "admin" : "staff" });
});

authRouter.post("/logout", async (req, res) => {
  await endSession(req, res, parseBody(z.object({ portal }), req.body).portal);
  res.json({ ok: true });
});

authRouter.post("/setup/check", async (req, res) => {
  res.json(await describeSetupLink(parseBody(z.object({ token }), req.body).token));
});

// Naya password ban gaya to usi waqt login bhi.
authRouter.post("/setup", async (req, res) => {
  const body = parseBody(z.object({ token, password: newPassword }), req.body);
  await startSession(res, "staff", await useSetupLink(body.token, body.password));
  res.json({ ok: true });
});
