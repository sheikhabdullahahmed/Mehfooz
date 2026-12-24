import { randomInt } from "node:crypto";
import { HttpError } from "../lib/http.js";
import { sms } from "../lib/sms.js";
import { hashToken } from "../lib/tokens.js";
import { getDb } from "../prisma/db.js";

const CODE_MS = 5 * 60 * 1000;
const WINDOW_MS = 15 * 60 * 1000;
// Ek number par 15 minute mein itne code. Ginti database mein, taa ke server restart se na mite.
const CODES_PER_WINDOW = 3;
// 6 hindson ka code: itni ghalat koshishon ke baad wo code khatam.
const TRIES_PER_CODE = 5;

const hashCode = (phone: string, code: string) => hashToken(`${phone}:${code}`);

export async function sendOtp(phone: string, senderName: string): Promise<void> {
  const codes = getDb().orm.public.OtpCode;
  await codes.where((c) => c.expiresAt.lt(new Date(Date.now() - WINDOW_MS))).deleteAll();
  const recent = await codes
    .select("id")
    .where({ phone })
    .where((c) => c.createdAt.gt(new Date(Date.now() - WINDOW_MS)))
    .all();
  if (recent.length >= CODES_PER_WINDOW) throw new HttpError(429, "Too many codes. Wait 15 minutes and try again.");

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await codes.create({ phone, codeHash: hashCode(phone, code), expiresAt: new Date(Date.now() + CODE_MS) });
  await sms.send(phone, `${code} is your ${senderName} code. It works for 5 minutes. Don't share it with anyone.`);
}

// Sahi code par us number ke sab code bekaar (mitaye nahi jate, taa ke 15 minute wali ginti bani rahe).
// Ghalat par sirf ginti barhti hai.
export async function checkOtp(phone: string, code: string): Promise<void> {
  const codes = getDb().orm.public.OtpCode;
  const latest = await codes
    .where({ phone })
    .where((c) => c.expiresAt.gt(new Date()))
    .orderBy((c) => c.createdAt.desc())
    .first();
  if (!latest || latest.attempts >= TRIES_PER_CODE) {
    throw new HttpError(400, "This code has expired. Ask for a new one.");
  }
  if (latest.codeHash !== hashCode(phone, code)) {
    await codes.where({ id: latest.id }).updateFirst({ attempts: latest.attempts + 1 });
    throw new HttpError(400, "That code is not right. Check the message and try again.");
  }
  await codes.where({ phone }).updateAll({ attempts: TRIES_PER_CODE });
}
