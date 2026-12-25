import { env } from "../config/env.js";
import { DEMO_DONORS } from "../data/demoDonors.js";
import { getDb } from "../prisma/db.js";
import { accept, drop, markArrived } from "./engine.js";

// Seed ke farzi donors (npm run seed). 0399 kisi mobile network ka code nahi, taa ke "Call" dabane par
// kisi asli shakhs ko phone na lage.
export const DEMO_PHONE = "+92399";
export const isDemo = (phone: string) => phone.startsWith(DEMO_PHONE);

// Join page ke demo buttons: tap karte hi login (code screen nahi). Donors: data/demoDonors.ts
// (npm run demo:logins banata hai). Family: kisi donor ka number nahi.
export const DEMO_LOGINS = {
  donors: DEMO_DONORS.map((d) => ({ name: d.name, bloodGroup: d.bloodGroup, phone: d.phone })),
  family: "+923999999999",
};

// Join page ka demo donor (seed ke baqi farzi donors nahi).
export const isDemoLogin = (phone: string) => DEMO_DONORS.some((d) => d.phone === phone);

// Demo donor har login par dobara tayyar: pichle demo mein khoon diya ho ya alerts band kiye hon to bhi alert aaye.
export async function refreshDemoDonor(phone: string): Promise<void> {
  if (!DEMO_DONORS.some((d) => d.phone === phone)) return;
  await getDb()
    .orm.public.Donor.where({ phone })
    .updateAll({ lastDonatedAt: null, alertsEnabled: true, pausedUntil: null, alertRadiusKm: 15, maxAlertsPerMonth: 1000 });
}

const THINK_MS = 9_000;
// Koi abhi abhi demo donor ban kar baitha hai: use pehle jawab dene ka mauqa.
const THINK_WITH_PERSON_MS = 45_000;
const JUST_SIGNED_IN_MS = 15 * 60_000;

// Sirf demo mode mein: farzi donors khud jawab dete hain aur waqt par "pohanch" jate hain, taa ke poora safar
// test ho sake. Jis farzi donor se koi login ho, us ka jawab wo khud deta hai.
export async function answerForDemoDonors(now = new Date()): Promise<void> {
  if (!env.DEMO_MODE) return;
  const db = getDb().orm.public;
  const open = await db.DonorAlert.include("donor").where((a) => a.status.in(["sent", "accepted"])).all();
  const demo = open.filter((a) => isDemo(a.donor.phone));
  if (!demo.length) return;
  const signedIn = await db.Session.select("phone", "createdAt").where((s) => s.phone.in(demo.map((a) => a.donor.phone))).all();
  const people = new Set(signedIn.map((s) => s.phone));
  const present = new Set(signedIn.filter((s) => now.getTime() - s.createdAt.getTime() < JUST_SIGNED_IN_MS).map((s) => s.phone));
  const withPerson = new Set(demo.filter((a) => present.has(a.donor.phone)).map((a) => a.requestId));

  for (const alert of demo) {
    // Join page ke demo donors ka jawab demo dikhane wala khud deta hai (unhi se login kar ke).
    if (people.has(alert.donor.phone) || isDemoLogin(alert.donor.phone)) continue;
    const act = nextStep(alert, now, withPerson.has(alert.requestId) ? THINK_WITH_PERSON_MS : THINK_MS);
    if (act) await getDb().transaction((tx) => act(tx, alert.requestId, alert.donorId)).catch(() => {}); // Halat isi lamhe badal gayi.
  }
}

type OpenAlert = { status: string; sentAt: Date; respondedAt: Date | null; etaMinutes: number | null };

function nextStep(alert: OpenAlert, now: Date, thinkMs: number): typeof accept | null {
  if (alert.status === "accepted") {
    const due = (alert.respondedAt ?? alert.sentAt).getTime() + (alert.etaMinutes ?? 10) * 60_000;
    return due <= now.getTime() ? markArrived : null;
  }
  if (now.getTime() - alert.sentAt.getTime() < thinkMs) return null;
  // Har 3 second: kuch haan, kuch na, baqi chup.
  const dice = Math.random();
  if (dice < 0.05) return accept;
  return dice < 0.12 ? (tx, requestId, donorId) => drop(tx, requestId, donorId, "declined") : null;
}
