import { env } from "../config/env.js";
import { AREAS, type AreaId } from "../data/karachi.js";
import { HttpError } from "../lib/http.js";
import { getDb } from "../prisma/db.js";

// Khoon dene ke baad itne din ruk kar dobara. Ye sirf andaza hai: blood bank donate se pehle khud check karta hai.
export const DAYS_BETWEEN_DONATIONS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

// Donor app kis blood bank ka hai: DEFAULT_BANK_SLUG, warna sab se purana active bank.
export async function appBank() {
  const banks = getDb().orm.public.BloodBank;
  const bank = env.DEFAULT_BANK_SLUG
    ? await banks.first({ slug: env.DEFAULT_BANK_SLUG, status: "active" })
    : await banks.where({ status: "active" }).orderBy((b) => b.createdAt.asc()).first();
  if (!bank) throw new HttpError(503, "This service is not open yet. Please try again later.");
  return bank;
}

export function findDonor(bloodBankId: string, phone: string) {
  return getDb().orm.public.Donor.first({ bloodBankId, phone });
}

export function area(id: AreaId) {
  const found = AREAS.find((a) => a.id === id)!;
  return { area: found.name, latitude: found.latitude, longitude: found.longitude };
}

type Donor = NonNullable<Awaited<ReturnType<typeof findDonor>>>;

// Donor ki profile aur us ka record: kitni dafa diya, aakhri dafa kab, dobara kab de sakta hai.
export async function donorProfile(donor: Donor) {
  const db = getDb().orm.public;
  const donations = await db.Donation.include("hospital")
    .where({ donorId: donor.id })
    .orderBy((d) => d.donatedAt.desc())
    .all();
  const alerts = await db.DonorAlert.select("status").where({ donorId: donor.id }).all();

  // Mehfooz se pehle ka aakhri donation donor khud batata hai (lastDonatedAt). Donations table mein sirf yahan ke.
  const dates = [donor.lastDonatedAt, donations[0]?.donatedAt].filter((d): d is Date => d != null);
  const last = dates.length ? new Date(Math.max(...dates.map((d) => d.getTime()))) : null;
  const nextEligibleAt = last ? new Date(last.getTime() + DAYS_BETWEEN_DONATIONS * DAY_MS) : null;

  return {
    id: donor.id,
    name: donor.name,
    bloodGroup: donor.bloodGroup,
    area: donor.area,
    areaId: AREAS.find((a) => a.name === donor.area)?.id ?? null,
    alertsEnabled: donor.alertsEnabled,
    alertRadiusKm: donor.alertRadiusKm,
    record: {
      donations: donations.length,
      lastDonatedAt: last,
      nextEligibleAt: nextEligibleAt && nextEligibleAt.getTime() > Date.now() ? nextEligibleAt : null,
      callsReceived: alerts.length,
      callsAnswered: alerts.filter((a) => a.status === "accepted" || a.status === "arrived").length,
      history: donations.map((d) => ({ id: d.id, hospital: d.hospital.name, donatedAt: d.donatedAt })),
    },
  };
}
