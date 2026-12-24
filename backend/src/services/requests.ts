import { HttpError } from "../lib/http.js";
import { getDb } from "../prisma/db.js";
import { advance } from "./engine.js";

const MINUTE = 60_000;
export const OPEN = ["searching", "found", "arrived"] as const;
const isOpen = (status: string) => (OPEN as readonly string[]).includes(status);

export type NewRequest = {
  hospitalId: string;
  bloodGroup: "A+" | "A-" | "B+" | "B-" | "O+" | "O-" | "AB+" | "AB-";
  units: number;
  urgency: "now" | "today" | "later";
  requesterName: string;
  requesterPhone: string;
};

export function hospitalsOf(bloodBankId: string) {
  return getDb().orm.public.Hospital.select("id", "name").where({ bloodBankId }).orderBy((h) => h.name.asc()).all();
}

// Request bante hi pehla round chala jata hai.
export async function createRequest(bloodBankId: string, body: NewRequest): Promise<string> {
  const db = getDb().orm.public;
  if (!(await db.Hospital.first({ id: body.hospitalId, bloodBankId }))) throw new HttpError(400, "Pick a hospital from the list.");
  const mine = await db.BloodRequest.where({ bloodBankId, requesterPhone: body.requesterPhone }).all();
  if (mine.some((r) => isOpen(r.status))) throw new HttpError(409, "There is already a request running for this number.");
  const { id } = await db.BloodRequest.create({ bloodBankId, ...body, startedAt: new Date() });
  await advance(id);
  return id;
}

type OnTheWay = { status: string; etaMinutes: number | null; respondedAt: Date | null };

// Kitne minute baqi hain, aur raaste ka kitna hissa tay hua. GPS nahi hai: ye waqt se andaza hai.
export function journey(alert: OnTheWay, now = Date.now()) {
  const eta = alert.etaMinutes ?? 10;
  if (alert.status === "arrived") return { minutesLeft: 0, progress: 1 };
  const gone = alert.respondedAt ? (now - alert.respondedAt.getTime()) / MINUTE : 0;
  return { minutesLeft: Math.max(1, Math.ceil(eta - gone)), progress: Math.min(0.95, gone / eta) };
}

const place = ({ name, latitude, longitude }: { name: string; latitude: number; longitude: number }) => ({ name, latitude, longitude });
// Family ko donor ki theek jagah nahi: taqreeban 1 km tak gol.
const rough = (value: number | null) => (value === null ? null : Math.round(value * 100) / 100);

// Family ki apni request. Donor ka sirf pehla naam: poora naam aur phone number kabhi nahi.
export async function familyRequest(bloodBankId: string, requesterPhone: string) {
  const db = getDb().orm.public;
  const request = await db.BloodRequest.include("hospital")
    .include("alerts", (a) => a.include("donor"))
    .where({ bloodBankId, requesterPhone })
    .orderBy((r) => r.createdAt.desc())
    .first();
  if (!request || request.status === "cancelled") return null;
  if (request.status === "completed" && (request.completedAt?.getTime() ?? 0) < Date.now() - 24 * 60 * MINUTE) return null;
  const rule = await db.AlertRule.first({ bloodBankId, urgency: request.urgency });
  return {
    id: request.id,
    status: request.status,
    bloodGroup: request.bloodGroup,
    units: request.units,
    hospital: place(request.hospital),
    round: request.currentRound,
    asked: request.alerts.length,
    lastRound: request.alerts.filter((a) => a.round === request.currentRound).length,
    radiusKm: request.searchRadiusKm,
    nextRoundMinutes: rule?.nextRoundMinutes ?? 1,
    needsStaff: request.needsStaffAt !== null,
    donors: request.alerts
      .filter((a) => a.status === "accepted" || a.status === "arrived")
      .map((a) => ({
        id: a.id,
        firstName: a.donor.name.trim().split(/\s+/)[0],
        distanceKm: a.distanceKm,
        arrived: a.status === "arrived",
        latitude: rough(a.donor.latitude),
        longitude: rough(a.donor.longitude),
        ...journey(a),
      }))
      .sort((a, b) => a.minutesLeft - b.minutesLeft),
  };
}

// Donor se abhi kya poocha ja raha hai. Haan keh chuka ho to wahi, warna sab se nayi.
export async function donorAlert(donorId: string) {
  const alerts = await getDb()
    .orm.public.DonorAlert.include("request", (r) => r.include("hospital"))
    .where((a) => a.status.in(["sent", "accepted", "arrived"]))
    .where({ donorId })
    .orderBy((a) => a.sentAt.desc())
    .all();
  const open = alerts.flatMap(({ request, ...a }) =>
    request && (a.status === "sent" ? request.status === "searching" : isOpen(request.status)) ? [{ ...a, request }] : [],
  );
  const alert = open.find((a) => a.status !== "sent") ?? open[0];
  if (!alert) return null;
  return {
    id: alert.id,
    requestId: alert.requestId,
    status: alert.status,
    bloodGroup: alert.request.bloodGroup,
    urgency: alert.request.urgency,
    hospital: place(alert.request.hospital),
    distanceKm: alert.distanceKm,
    etaMinutes: alert.etaMinutes,
    arriveBy: alert.respondedAt && new Date(alert.respondedAt.getTime() + (alert.etaMinutes ?? 10) * MINUTE),
  };
}
