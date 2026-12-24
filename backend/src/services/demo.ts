import { env } from "../config/env.js";
import { getDb } from "../prisma/db.js";
import { accept, drop, markArrived } from "./engine.js";

// Seed ke farzi donors (npm run seed). 0399 kisi mobile network ka code nahi, taa ke "Call" dabane par
// kisi asli shakhs ko phone na lage.
export const DEMO_PHONE = "+92399";
export const isDemo = (phone: string) => phone.startsWith(DEMO_PHONE);

const THINK_MS = 9_000;

// Sirf development mein: farzi donors khud jawab dete hain aur waqt par "pohanch" jate hain, taa ke poora safar
// test ho sake. Jis farzi donor se koi login ho, us ka jawab wo khud deta hai.
export async function answerForDemoDonors(now = new Date()): Promise<void> {
  if (env.NODE_ENV === "production") return;
  const db = getDb().orm.public;
  const open = await db.DonorAlert.include("donor").where((a) => a.status.in(["sent", "accepted"])).all();
  const demo = open.filter((a) => isDemo(a.donor.phone));
  if (!demo.length) return;
  const signedIn = await db.Session.select("phone").where((s) => s.phone.in(demo.map((a) => a.donor.phone))).all();
  const people = new Set(signedIn.map((s) => s.phone));

  for (const alert of demo) {
    if (people.has(alert.donor.phone)) continue;
    const act = nextStep(alert, now);
    if (act) await getDb().transaction((tx) => act(tx, alert.requestId, alert.donorId)).catch(() => {}); // Halat isi lamhe badal gayi.
  }
}

type OpenAlert = { status: string; sentAt: Date; respondedAt: Date | null; etaMinutes: number | null };

function nextStep(alert: OpenAlert, now: Date): typeof accept | null {
  if (alert.status === "accepted") {
    const due = (alert.respondedAt ?? alert.sentAt).getTime() + (alert.etaMinutes ?? 10) * 60_000;
    return due <= now.getTime() ? markArrived : null;
  }
  if (now.getTime() - alert.sentAt.getTime() < THINK_MS) return null;
  // Har 3 second: kuch haan, kuch na, baqi chup.
  const dice = Math.random();
  if (dice < 0.05) return accept;
  return dice < 0.12 ? (tx, requestId, donorId) => drop(tx, requestId, donorId, "declined") : null;
}
