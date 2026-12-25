import type { CookieOptions, Request, Response } from "express";
import { env } from "../config/env.js";
import { getDb } from "../prisma/db.js";
import { hashToken, newToken } from "./tokens.js";

// Har portal ki alag cookie, taa ke ek browser mein sab khul sakein.
// app = donor/family app (demo account login). Us ke session mein id ki jagah tasdeeq shuda phone number hota hai.
export type Portal = "staff" | "admin" | "app";
const COOKIES: Record<Portal, string> = { staff: "staff_session", admin: "admin_session", app: "app_session" };

// Blood bank ke computer aksar shared hote hain, is liye wahan login 12 ghante baad khatam.
// Donor ka phone us ka apna hai: 30 din, taa ke baar baar login na karna pade.
const HOUR = 60 * 60 * 1000;
const SESSION_MS: Record<Portal, number> = { staff: 12 * HOUR, admin: 12 * HOUR, app: 30 * 24 * HOUR };

const cookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: env.NODE_ENV === "production",
  path: "/",
};

function readCookie(req: Request, name: string): string | undefined {
  for (const part of (req.headers.cookie ?? "").split(";")) {
    const [key, value] = part.trim().split("=");
    if (key === name) return value;
  }
}

// userId: staff ya admin ki id, app ke liye phone number.
export async function startSession(res: Response, portal: Portal, userId: string): Promise<void> {
  const token = newToken();
  const sessions = getDb().orm.public.Session;
  await sessions.where((s) => s.expiresAt.lt(new Date())).deleteAll();
  await sessions.create({
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + SESSION_MS[portal]),
    ...(portal === "staff" ? { staffId: userId } : portal === "admin" ? { adminId: userId } : { phone: userId }),
  });
  res.cookie(COOKIES[portal], token, { ...cookieOptions, maxAge: SESSION_MS[portal] });
}

// Cookie se staff ya admin ki id (app: phone). Session na ho ya khatam ho chuka ho to null.
export async function readSession(req: Request, portal: Portal): Promise<string | null> {
  const token = readCookie(req, COOKIES[portal]);
  if (!token) return null;
  const session = await getDb().orm.public.Session.first({ tokenHash: hashToken(token) });
  if (!session || session.expiresAt.getTime() <= Date.now()) return null;
  return portal === "staff" ? session.staffId : portal === "admin" ? session.adminId : session.phone;
}

export async function endSession(req: Request, res: Response, portal: Portal): Promise<void> {
  const token = readCookie(req, COOKIES[portal]);
  if (token) await getDb().orm.public.Session.where({ tokenHash: hashToken(token) }).deleteAll();
  res.clearCookie(COOKIES[portal], cookieOptions);
}
