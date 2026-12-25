import { etaFor, kmBetween } from "../lib/distance.js";
import { HttpError } from "../lib/http.js";
import { getDb } from "../prisma/db.js";
import { env } from "../config/env.js";
import { answerForDemoDonors, isDemoLogin } from "./demo.js";
import { DAYS_BETWEEN_DONATIONS } from "./donors.js";

// Asal product: donor jawab na de to agle se poocho, jab tak koi aa na jaye.
// Har tabdeeli request ki row lock kar ke hoti hai, taa ke do donors ek hi jagah na le sakein.

type Db = ReturnType<typeof getDb>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
type Request = NonNullable<Awaited<ReturnType<typeof lockRequest>>>;

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
// Pehle 5 km, phir 10, phir 15.
const RADIUS_STEPS = [5, 10, 15];
const TICK_MS = 3_000;

export function lockRequest(tx: Tx, id: string) {
  return tx.orm.public.BloodRequest.where({ id }).forUpdate().first();
}

// Jin donors ko is request ke liye poocha ja sakta hai, sab se qareebi pehle.
async function candidates(tx: Tx, request: Request, now: Date) {
  const db = tx.orm.public;
  const hospital = await db.Hospital.first({ id: request.hospitalId });
  if (!hospital) return [];
  const donors = await db.Donor.where({ bloodBankId: request.bloodBankId, bloodGroup: request.bloodGroup, alertsEnabled: true }).all();
  if (!donors.length) return [];
  const alerts = await db.DonorAlert.where((a) => a.donorId.in(donors.map((d) => d.id))).all();
  const recently = now.getTime() - DAYS_BETWEEN_DONATIONS * DAY;
  const monthAgo = now.getTime() - 30 * DAY;

  return donors
    .filter((donor) => {
      if (donor.phone === request.requesterPhone) return false;
      const mine = alerts.filter((a) => a.donorId === donor.id);
      if (mine.some((a) => a.requestId === request.id || a.status === "accepted")) return false;
      if (donor.lastDonatedAt && donor.lastDonatedAt.getTime() > recently) return false;
      if (donor.pausedUntil && donor.pausedUntil > now) return false;
      return mine.filter((a) => a.sentAt.getTime() > monthAgo).length < donor.maxAlertsPerMonth;
    })
    .map((donor) => ({ donor, km: kmBetween(donor, hospital) }))
    // Demo mode: join page ke demo donors (Ali, Sara, Bilal) door hon to bhi, taa ke demo mein unhi se login kar ke jawab diya ja sake.
    .filter((c): c is { donor: (typeof donors)[number]; km: number } => c.km !== null && (c.km <= c.donor.alertRadiusKm || pinned(c.donor.phone)))
    .sort((a, b) => Number(pinned(b.donor.phone)) - Number(pinned(a.donor.phone)) || a.km - b.km);
}

// Demo mode mein join page ke demo donors sab se pehle poochhe jate hain, daire ke bahar hon to bhi.
function pinned(phone: string): boolean {
  return env.DEMO_MODE && isDemoLogin(phone);
}

// Ek request ka agla qadam, agar us ka waqt aa gaya ho.
export async function advance(requestId: string, now = new Date()): Promise<void> {
  await getDb().transaction(async (tx) => {
    const request = await lockRequest(tx, requestId);
    if (!request || request.status !== "searching") return;
    const rule = await tx.orm.public.AlertRule.first({ bloodBankId: request.bloodBankId, urgency: request.urgency });
    if (!rule) return;

    let { currentRound, searchRadiusKm, nextRoundAt, needsStaffAt } = request;
    const startedAt = request.startedAt ?? request.createdAt;

    if (!nextRoundAt || nextRoundAt <= now) {
      const all = await candidates(tx, request, now);
      // Daire mein log poore na hon to usi waqt agla daira.
      const first = Math.min(currentRound, RADIUS_STEPS.length - 1);
      const radius = RADIUS_STEPS.slice(first).find((km) => all.filter((c) => c.km <= km).length >= rule.donorsPerRound) ?? 15;
      const next = all.filter((c) => c.km <= radius || pinned(c.donor.phone)).slice(0, rule.donorsPerRound);
      if (next.length) {
        currentRound += 1;
        searchRadiusKm = Math.max(searchRadiusKm, radius);
        for (const { donor, km } of next) {
          await tx.orm.public.DonorAlert.create({ requestId, donorId: donor.id, round: currentRound, distanceKm: km, etaMinutes: etaFor(km) });
        }
      } else {
        // Donors khatam: staff ko batao, magar dekhte raho ke koi naya donor aa jaye.
        needsStaffAt ??= now;
      }
      nextRoundAt = new Date(now.getTime() + rule.nextRoundMinutes * MINUTE);
    }
    if (startedAt.getTime() + rule.staffCallMinutes * MINUTE <= now.getTime()) needsStaffAt ??= now;

    await tx.orm.public.BloodRequest.where({ id: requestId }).updateFirst({ currentRound, searchRadiusKm, nextRoundAt, needsStaffAt, startedAt });
  });
}

const FILLED = ["accepted", "arrived"];

// Donor ne haan kahi (khud, ya staff ki call par). Units poore ho jayein to baqi sab ko chhutti.
export async function accept(tx: Tx, requestId: string, donorId: string): Promise<void> {
  const db = tx.orm.public;
  const request = await lockRequest(tx, requestId);
  const mine = await db.DonorAlert.first({ requestId, donorId });
  if (!request || !mine) throw new HttpError(404, "This request was not found.");
  if (FILLED.includes(mine.status)) return;
  if (request.status !== "searching") throw new HttpError(409, "Thank you. Someone else is already on the way.");
  // Donor ki row bhi lock: ek donor ek waqt mein ek hi jagah ja sakta hai.
  await db.Donor.where({ id: donorId }).forUpdate().first();
  if (await db.DonorAlert.first({ donorId, status: "accepted" })) throw new HttpError(409, "This donor is already going to another patient.");

  const now = new Date();
  await db.DonorAlert.where({ id: mine.id }).updateFirst({ status: "accepted", respondedAt: now });
  const alerts = await db.DonorAlert.where({ requestId }).all();
  if (alerts.filter((a) => FILLED.includes(a.status)).length < request.units) return;
  await db.DonorAlert.where({ requestId, status: "sent" }).updateAll({ status: "stood_down" });
  await db.BloodRequest.where({ id: requestId }).updateFirst({ status: "found", foundAt: now, needsStaffAt: null, nextRoundAt: null });
}

// Donor nahi aa raha. Wo pehle haan keh chuka tha to search foran dobara shuru.
export async function drop(tx: Tx, requestId: string, donorId: string, status: "declined" | "no_show"): Promise<void> {
  const db = tx.orm.public;
  const request = await lockRequest(tx, requestId);
  const mine = await db.DonorAlert.first({ requestId, donorId });
  if (!request || !mine) throw new HttpError(404, "This request was not found.");
  if (!["sent", "accepted", "declined"].includes(mine.status)) throw new HttpError(409, "This can't be changed anymore.");
  await db.DonorAlert.where({ id: mine.id }).updateFirst({ status, respondedAt: new Date() });
  if (mine.status !== "accepted" || !["found", "arrived"].includes(request.status)) return;
  // Jin ko chhutti di thi un se phir poocho.
  await db.DonorAlert.where({ requestId, status: "stood_down" }).updateAll({ status: "sent" });
  await db.BloodRequest.where({ id: requestId }).updateFirst({ status: "searching", foundAt: null, nextRoundAt: new Date() });
}

export async function markArrived(tx: Tx, requestId: string, donorId: string): Promise<void> {
  const db = tx.orm.public;
  const request = await lockRequest(tx, requestId);
  const mine = await db.DonorAlert.first({ requestId, donorId });
  if (!request || mine?.status !== "accepted") throw new HttpError(409, "This donor is not on the way.");
  await db.DonorAlert.where({ id: mine.id }).updateFirst({ status: "arrived", arrivedAt: new Date() });
  const waiting = await db.DonorAlert.first({ requestId, status: "accepted" });
  if (!waiting && request.status === "found") await db.BloodRequest.where({ id: requestId }).updateFirst({ status: "arrived" });
}

// Khoon de diya: record banta hai, aur units poore hon to request mukammal.
export async function markDonated(tx: Tx, requestId: string, donorId: string): Promise<void> {
  const db = tx.orm.public;
  const request = await lockRequest(tx, requestId);
  const mine = await db.DonorAlert.first({ requestId, donorId });
  if (!request || mine?.status !== "arrived") throw new HttpError(409, "Mark the donor as arrived first.");
  if (await db.Donation.first({ requestId, donorId })) return;
  const now = new Date();
  await db.Donation.create({ requestId, donorId, hospitalId: request.hospitalId, donatedAt: now });
  await db.Donor.where({ id: donorId }).updateFirst({ lastDonatedAt: now });
  const given = await db.Donation.where({ requestId }).all();
  if (given.length >= request.units) await db.BloodRequest.where({ id: requestId }).updateFirst({ status: "completed", completedAt: now });
}

export async function cancel(tx: Tx, requestId: string): Promise<void> {
  const db = tx.orm.public;
  const request = await lockRequest(tx, requestId);
  if (!request) throw new HttpError(404, "This request was not found.");
  if (["completed", "cancelled"].includes(request.status)) return;
  await db.DonorAlert.where((a) => a.status.in(["sent", "accepted"])).where({ requestId }).updateAll({ status: "stood_down" });
  await db.BloodRequest.where({ id: requestId }).updateFirst({ status: "cancelled", nextRoundAt: null, needsStaffAt: null, completedAt: new Date() });
}

// Halat database mein hai, is liye server restart ho to search wahin se chalti hai.
export function startEngine(): () => void {
  let busy = false;
  const timer = setInterval(async () => {
    if (busy) return;
    busy = true;
    try {
      const open = await getDb().orm.public.BloodRequest.select("id").where({ status: "searching" }).all();
      for (const { id } of open) await advance(id);
      await answerForDemoDonors();
    } catch (error) {
      console.error("[engine]", error instanceof Error ? error.message : error);
    } finally {
      busy = false;
    }
  }, TICK_MS);
  return () => clearInterval(timer);
}
