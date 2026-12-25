import { Router } from "express";
import { or } from "@prisma/orm-postgres/orm-client";
import { z } from "zod";
import { AREAS, type AreaId } from "../data/karachi.js";
import { HttpError, parseBody } from "../lib/http.js";
import { bloodGroup, mobile, personName, rowId, units, urgency } from "../lib/validation.js";
import { getDb } from "../prisma/db.js";
import { area } from "../services/donors.js";
import { isDemoLogin } from "../services/demo.js";
import { accept, cancel, drop, markArrived, markDonated } from "../services/engine.js";
import { createRequest, hospitalsOf, journey, OPEN } from "../services/requests.js";

// Staff ka Overview, Live map aur Donors. consoleRouter ke andar lagta hai, requireStaff wahan ho chuka hota hai.
// Har query staff.bloodBankId se bandhi hai.
export const consoleRequestsRouter = Router();

const MINUTE = 60_000;
const WEEK = 7 * 24 * 60 * MINUTE;
const WEEKS = 12;
const GROUPS = bloodGroup.options;

async function openRequests(bloodBankId: string) {
  return getDb()
    .orm.public.BloodRequest.include("hospital")
    .include("alerts", (a) => a.include("donor"))
    .where((r) => r.status.in([...OPEN]))
    .where({ bloodBankId })
    .orderBy((r) => r.createdAt.desc())
    .all();
}

consoleRequestsRouter.get("/overview", async (_req, res) => {
  const { bloodBankId } = res.locals.staff;
  const db = getDb().orm.public;
  const now = Date.now();
  const [open, finished, donors] = await Promise.all([
    openRequests(bloodBankId),
    db.BloodRequest.select("startedAt", "foundAt")
      .where({ bloodBankId })
      .where((r) => r.foundAt.gte(new Date(now - WEEKS * WEEK)))
      .all(),
    db.Donor.select("bloodGroup").where({ bloodBankId, alertsEnabled: true }).all(),
  ]);

  // Aakhri khana is hafte ka. Jis hafte koi donor na mila ho wahan null.
  const weeks = Array.from({ length: WEEKS }, (_, i) => {
    const minutes = finished
      .filter((r) => r.startedAt && r.foundAt && Math.floor((now - r.foundAt.getTime()) / WEEK) === WEEKS - 1 - i)
      .map((r) => (r.foundAt!.getTime() - r.startedAt!.getTime()) / MINUTE);
    return minutes.length ? Math.max(1, Math.round(minutes.reduce((a, b) => a + b, 0) / minutes.length)) : null;
  });
  const counts = GROUPS.map((group) => ({ group, donors: donors.filter((d) => d.bloodGroup === group).length }));

  res.json({
    requests: open.map((r) => ({
      id: r.id,
      bloodGroup: r.bloodGroup,
      units: r.units,
      hospital: r.hospital.name,
      status: r.status,
      needsStaff: r.needsStaffAt !== null,
      asked: r.alerts.length,
      round: r.currentRound,
      startedAt: r.startedAt ?? r.createdAt,
      donor: r.alerts.find((a) => a.status === "arrived" || a.status === "accepted")?.donor.name ?? null,
    })),
    reaching: open.flatMap((r) => r.alerts).filter((a) => a.status === "sent").length,
    weeks,
    onTheWay: open
      .flatMap((r) => r.alerts.filter((a) => a.status === "accepted").map((a) => ({ a, r })))
      .map(({ a, r }) => ({ id: a.id, requestId: r.id, name: a.donor.name, hospital: r.hospital.name, bloodGroup: r.bloodGroup, minutesLeft: journey(a).minutesLeft }))
      .sort((a, b) => a.minutesLeft - b.minutesLeft)
      .slice(0, 5),
    donors: donors.length,
    lowest: counts.reduce((low, c) => (c.donors < low.donors ? c : low)),
  });
});

// ---------- Requests ----------

consoleRequestsRouter.get("/form", async (_req, res) => {
  res.json({ hospitals: await hospitalsOf(res.locals.staff.bloodBankId), areas: AREAS.map(({ id, name }) => ({ id, name })) });
});

const newRequest = z.object({ hospitalId: rowId, bloodGroup, units, urgency, name: personName, phone: mobile });

consoleRequestsRouter.post("/requests", async (req, res) => {
  const { name, phone, ...body } = parseBody(newRequest, req.body);
  const id = await createRequest(res.locals.staff.bloodBankId, { ...body, requesterName: name, requesterPhone: phone });
  res.status(201).json({ id });
});

// Kisi aur blood bank ki id ho to bhi "not found", taa ke pata na chale ke wo mojood hai.
async function requestOf(bloodBankId: string, value: unknown) {
  const id = rowId.safeParse(value).data;
  const request =
    id &&
    (await getDb()
      .orm.public.BloodRequest.include("hospital")
      .include("alerts", (a) => a.include("donor"))
      .first({ id, bloodBankId }));
  if (!request) throw new HttpError(404, "This request was not found.");
  return request;
}

consoleRequestsRouter.get("/requests/:id", async (req, res) => {
  const r = await requestOf(res.locals.staff.bloodBankId, req.params.id);
  const donations = await getDb().orm.public.Donation.select("donorId").where({ requestId: r.id }).all();
  const given = new Set(donations.map((d) => d.donorId));
  const first = (name: string) => name.trim().split(/\s+/)[0];

  const log: { at: Date; text: string }[] = [{ at: r.createdAt, text: "Request came in" }];
  for (let round = 1; round <= r.currentRound; round++) {
    const asked = r.alerts.filter((a) => a.round === round);
    if (asked.length) log.push({ at: asked[0].sentAt, text: `Round ${round}: ${asked.length} ${asked.length === 1 ? "donor" : "donors"} asked` });
  }
  for (const a of r.alerts) {
    if (["accepted", "arrived"].includes(a.status) && a.respondedAt) log.push({ at: a.respondedAt, text: `${first(a.donor.name)} said yes` });
    if (a.status === "no_show" && a.respondedAt) log.push({ at: a.respondedAt, text: `${first(a.donor.name)} did not come` });
    if (a.arrivedAt) log.push({ at: a.arrivedAt, text: `${first(a.donor.name)} arrived` });
  }
  if (r.needsStaffAt) log.push({ at: r.needsStaffAt, text: "Needs a call from your team" });
  if (r.completedAt) log.push({ at: r.completedAt, text: r.status === "cancelled" ? "Request cancelled" : "Request completed" });

  res.json({
    id: r.id,
    bloodGroup: r.bloodGroup,
    units: r.units,
    urgency: r.urgency,
    status: r.status,
    needsStaff: r.needsStaffAt !== null,
    round: r.currentRound,
    radiusKm: r.searchRadiusKm,
    nextRoundAt: r.nextRoundAt,
    requester: { name: r.requesterName, phone: r.requesterPhone },
    hospital: { name: r.hospital.name, latitude: r.hospital.latitude, longitude: r.hospital.longitude },
    donors: r.alerts.map((a) => ({
      id: a.donorId,
      name: a.donor.name,
      phone: a.donor.phone,
      // Join page ka demo account: demo mein isi number se login kar ke jawab dein.
      demoLogin: isDemoLogin(a.donor.phone),
      area: a.donor.area,
      latitude: a.donor.latitude,
      longitude: a.donor.longitude,
      distanceKm: a.distanceKm,
      round: a.round,
      status: a.status,
      noAnswer: a.noAnswerAt !== null,
      donated: given.has(a.donorId),
      ...journey(a),
    })),
    log: log.sort((a, b) => b.at.getTime() - a.at.getTime()),
  });
});

consoleRequestsRouter.post("/requests/:id/cancel", async (req, res) => {
  const { id } = await requestOf(res.locals.staff.bloodBankId, req.params.id);
  await getDb().transaction((tx) => cancel(tx, id));
  res.json({ ok: true });
});

const outcome = z.object({ outcome: z.enum(["coming", "cant", "no_answer", "arrived", "donated", "no_show"]) });

// Staff ki call ka nateeja, ya hospital mein kya hua. Sirf us donor ke liye jis se is request par poocha gaya.
consoleRequestsRouter.post("/requests/:id/donors/:donorId", async (req, res) => {
  const { outcome: result } = parseBody(outcome, req.body);
  const request = await requestOf(res.locals.staff.bloodBankId, req.params.id);
  const alert = request.alerts.find((a) => a.donorId === req.params.donorId);
  if (!alert) throw new HttpError(404, "This donor was not asked for this request.");
  const { id: requestId } = request;
  const { donorId } = alert;
  await getDb().transaction(async (tx) => {
    if (result === "coming") await accept(tx, requestId, donorId);
    else if (result === "cant") await drop(tx, requestId, donorId, "declined");
    else if (result === "no_show") await drop(tx, requestId, donorId, "no_show");
    else if (result === "arrived") await markArrived(tx, requestId, donorId);
    else if (result === "donated") await markDonated(tx, requestId, donorId);
    else await tx.orm.public.DonorAlert.where({ id: alert.id }).updateFirst({ noAnswerAt: new Date() });
  });
  res.json({ ok: true });
});

// ---------- Donors ----------

// Donors ki list, pannon mein: naam ke hisaab se 40-40. Keyset cursor (naam + id), offset nahi: hazaron donors par bhi
// tez, aur beech mein donor jude ya hate to koi naam dohraya ya chhoota nahi jata.
// ?q= naam/ilaqa, blood group (A+, O-) ya phone ke hindse. ?ids= sirf ye donors (call list ke liye).
const DONOR_PAGE = 40;
const donorQuery = z.object({
  q: z.string().trim().max(80).optional(),
  after: z.string().max(400).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(DONOR_PAGE),
  ids: z.string().max(200 * 37).optional(),
});

// Cursor user ke paas jata hai: pichhle panne ke aakhri donor ka naam aur id, base64url mein.
const encodeCursor = (d: { name: string; id: string }) => Buffer.from(JSON.stringify([d.name, d.id])).toString("base64url");
function decodeCursor(token: string): { name: string; id: string } {
  try {
    const [name, id] = JSON.parse(Buffer.from(token, "base64url").toString());
    if (typeof name === "string" && rowId.safeParse(id).success) return { name, id };
  } catch {}
  throw new HttpError(400, "This list is out of date. Reload the page.");
}

// ilike mein % aur _ khaas hain: user ka likha seedha match ho.
const literal = (text: string) => text.replace(/[\\%_]/g, (c) => `\\${c}`);

function donorSearch(q: string) {
  const group = q.toUpperCase().replace("−", "-");
  if ((GROUPS as readonly string[]).includes(group)) return { group: group as (typeof GROUPS)[number] };
  // Sirf hindse (aur + - space): phone. 0300... aur +92300... dono us number ko dhoondte hain.
  const digits = q.replace(/\D/g, "").replace(/^(92|0)/, "");
  if (/^[\d\s+()-]+$/.test(q) && digits.length >= 4) return { phone: digits };
  return { text: `%${literal(q)}%` };
}

function donorsOf(bloodBankId: string, q: string | undefined) {
  const search = q ? donorSearch(q) : null;
  return getDb()
    .orm.public.Donor.where({ bloodBankId })
    .with((c) => search?.group !== undefined && c.where({ bloodGroup: search.group }))
    .with((c) => search?.phone !== undefined && c.where((d) => d.phone.like(`%${search.phone}%`)))
    .with((c) => search?.text !== undefined && c.where((d) => or(d.name.ilike(search.text!), d.area.ilike(search.text!))));
}

function withStats(donors: ReturnType<typeof donorsOf>) {
  return donors.include("alerts", (a) => a.select("status")).include("donations", (d) => d.count());
}
type DonorRow = {
  id: string;
  name: string;
  phone: string;
  bloodGroup: string;
  area: string | null;
  alertsEnabled: boolean;
  lastDonatedAt: Date | null;
  donations: number;
  alerts: { status: string }[];
};
const listed = (d: DonorRow) => ({
  id: d.id,
  name: d.name,
  phone: d.phone,
  bloodGroup: d.bloodGroup,
  area: d.area,
  alertsEnabled: d.alertsEnabled,
  lastDonatedAt: d.lastDonatedAt,
  donations: d.donations,
  came: d.alerts.filter((a) => a.status === "arrived").length,
  asked: d.alerts.length,
});

consoleRequestsRouter.get("/donors", async (req, res) => {
  const query = donorQuery.safeParse(req.query);
  if (!query.success) throw new HttpError(400, "This list is out of date. Reload the page.");
  const { q, after, limit, ids } = query.data;
  const { bloodBankId } = res.locals.staff;

  if (ids !== undefined) {
    const wanted = ids.split(",").filter((id) => rowId.safeParse(id).success).slice(0, 200);
    const rows = wanted.length ? await withStats(donorsOf(bloodBankId, undefined)).where((d) => d.id.in(wanted)).all() : [];
    return void res.json({ donors: rows.map(listed), total: rows.length, next: null });
  }

  const cursor = after ? decodeCursor(after) : undefined;
  const [rows, count] = await Promise.all([
    withStats(donorsOf(bloodBankId, q))
      .orderBy([(d) => d.name.asc(), (d) => d.id.asc()])
      .with((c) => cursor !== undefined && c.cursor(cursor))
      .limit(limit + 1)
      .all(),
    donorsOf(bloodBankId, q).aggregate((a) => ({ total: a.count() })),
  ]);
  const page = rows.slice(0, limit);
  res.json({
    donors: page.map(listed),
    total: count.total,
    next: rows.length > limit ? encodeCursor(page[page.length - 1]) : null,
  });
});

const areaId = z.enum(AREAS.map((a) => a.id) as [AreaId, ...AreaId[]], "Pick an area");
const newDonor = z.object({ name: personName, phone: mobile, bloodGroup, areaId });

consoleRequestsRouter.post("/donors", async (req, res) => {
  const { areaId: where, ...person } = parseBody(newDonor, req.body);
  const { bloodBankId } = res.locals.staff;
  const donors = getDb().orm.public.Donor;
  if (await donors.first({ bloodBankId, phone: person.phone })) throw new HttpError(409, "This number is already in your donor list.");
  const { id } = await donors.create({ bloodBankId, ...person, ...area(where) });
  res.status(201).json({ id });
});
