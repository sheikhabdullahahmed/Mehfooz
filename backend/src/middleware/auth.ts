import type { RequestHandler } from "express";
import { HttpError } from "../lib/http.js";
import { readSession } from "../lib/sessions.js";
import { getDb } from "../prisma/db.js";
import { appBank } from "../services/donors.js";

function loadStaff(id: string) {
  return getDb().orm.public.Staff.include("bloodBank").first({ id });
}
function loadAdmin(id: string) {
  return getDb().orm.public.PlatformAdmin.first({ id });
}

export type SignedInStaff = NonNullable<Awaited<ReturnType<typeof loadStaff>>>;
export type SignedInAdmin = NonNullable<Awaited<ReturnType<typeof loadAdmin>>>;

declare global {
  namespace Express {
    interface Locals {
      // requireStaff ke baad. Console ki har query staff.bloodBankId se filter honi chahiye.
      staff: SignedInStaff;
      // requireAdmin ke baad.
      admin: SignedInAdmin;
      // requireAppUser ke baad: tasdeeq shuda phone aur app ka blood bank. Donor isi phone se dhoonda jata hai.
      app: { phone: string; bank: Awaited<ReturnType<typeof appBank>> };
    }
  }
}

const signInAgain = () => new HttpError(401, "Please sign in again.");

// Har request par database se taaza halat: staff hataya jaye ya blood bank band ho to foran asar hota hai.
export const requireStaff: RequestHandler = async (req, res, next) => {
  const id = await readSession(req, "staff");
  const staff = id && (await loadStaff(id));
  if (!staff || !staff.active || staff.bloodBank.status !== "active") throw signInAgain();
  res.locals.staff = staff;
  next();
};

// requireStaff ke baad lagta hai: sirf blood bank ka admin.
export const requireBankAdmin: RequestHandler = (_req, res, next) => {
  if (res.locals.staff.role !== "admin") throw new HttpError(403, "Only an admin of your blood bank can do this.");
  next();
};

export const requireAdmin: RequestHandler = async (req, res, next) => {
  const id = await readSession(req, "admin");
  const admin = id && (await loadAdmin(id));
  if (!admin) throw signInAgain();
  res.locals.admin = admin;
  next();
};

// Donor/family app: phone OTP wala session.
export const requireAppUser: RequestHandler = async (req, res, next) => {
  const phone = await readSession(req, "app");
  if (!phone) throw signInAgain();
  res.locals.app = { phone, bank: await appBank() };
  next();
};
