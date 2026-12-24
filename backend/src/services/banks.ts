import { HOSPITALS } from "../data/karachi.js";
import { HttpError } from "../lib/http.js";
import { getDb } from "../prisma/db.js";
import { inviteStaff } from "./staff.js";

// Shuru ke andaze (DESIGN.md). Har blood bank Settings mein badal sakta hai.
const DEFAULT_ALERT_RULES = [
  { urgency: "now", donorsPerRound: 10, nextRoundMinutes: 1, staffCallMinutes: 3 },
  { urgency: "today", donorsPerRound: 5, nextRoundMinutes: 5, staffCallMinutes: 20 },
  { urgency: "later", donorsPerRound: 3, nextRoundMinutes: 30, staffCallMinutes: 120 },
] as const;

export type NewBank = {
  name: string;
  slug: string;
  city: string;
  accentColor: string;
  senderName: string;
  phone: string | null;
};

// Blood bank, us ke alert rules aur pehla admin: teeno bante hain ya koi nahi.
export async function createBank(bank: NewBank, admin: { name: string; email: string }) {
  return getDb().transaction(async (tx) => {
    if (await tx.orm.public.BloodBank.first({ slug: bank.slug })) {
      throw new HttpError(409, "Another blood bank already uses this short name.");
    }
    const { id } = await tx.orm.public.BloodBank.create(bank);
    for (const rule of DEFAULT_ALERT_RULES) await tx.orm.public.AlertRule.create({ bloodBankId: id, ...rule });
    // Karachi ke bank ko asli hospitals pehle din se mil jate hain. Doosre shehron ki list abhi nahi hai.
    if (bank.city.trim().toLowerCase() === "karachi") {
      for (const hospital of HOSPITALS) await tx.orm.public.Hospital.create({ bloodBankId: id, ...hospital });
    }
    const setupUrl = await inviteStaff(tx, id, { ...admin, role: "admin" });
    return { id, setupUrl };
  });
}

// Super admin ko sirf ginti dikhti hai: donors ke naam aur phone blood bank ke paas rehte hain.
export async function listBanks() {
  const banks = await getDb()
    .orm.public.BloodBank.include("staff", (s) => s.where({ active: true }).count())
    .include("donors", (d) => d.count())
    .include("requests", (r) => r.count())
    .orderBy((b) => b.createdAt.desc())
    .all();
  return banks.map(({ id, name, slug, city, accentColor, status, createdAt, staff, donors, requests }) => ({
    id, name, slug, city, accentColor, status, createdAt, staff, donors, requests,
  }));
}

export async function getBank(id: string) {
  const bank = await getDb().orm.public.BloodBank.first({ id });
  if (!bank) throw new HttpError(404, "This blood bank was not found.");
  return bank;
}

export async function setBankStatus(id: string, status: "active" | "suspended"): Promise<void> {
  await getDb().transaction(async (tx) => {
    const updated = await tx.orm.public.BloodBank.where({ id }).updateFirst({ status });
    if (!updated) throw new HttpError(404, "This blood bank was not found.");
    if (status === "suspended") {
      const people = await tx.orm.public.Staff.select("id").where({ bloodBankId: id }).all();
      if (people.length) {
        await tx.orm.public.Session.where((s) => s.staffId.in(people.map((p) => p.id))).deleteAll();
      }
    }
  });
}
