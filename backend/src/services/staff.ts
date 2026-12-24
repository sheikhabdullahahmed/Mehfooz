import { env } from "../config/env.js";
import { createAuthUser, deleteAuthUser, setAuthPassword } from "../lib/authUsers.js";
import { HttpError } from "../lib/http.js";
import { hashToken, newToken } from "../lib/tokens.js";
import { getDb } from "../prisma/db.js";

type Db = ReturnType<typeof getDb>;
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
type StaffRole = "admin" | "staff";

const LINK_MS = 3 * 24 * 60 * 60 * 1000;

// Token # ke baad hai: browser ye hissa kisi server ko nahi bhejta, is liye logs mein nahi aata.
async function createSetupLink(tx: Tx, staffId: string): Promise<string> {
  const token = newToken();
  await tx.orm.public.SetupLink.where({ staffId }).deleteAll();
  await tx.orm.public.SetupLink.create({
    staffId,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + LINK_MS),
  });
  return `${env.FRONTEND_URL}/set-password#${token}`;
}

// Staff ka record aur us ka password link. Email abhi khud nahi jati: link copy kar ke bhejna hota hai.
export async function inviteStaff(
  tx: Tx,
  bloodBankId: string,
  person: { name: string; email: string; role: StaffRole },
): Promise<string> {
  const taken =
    (await tx.orm.public.Staff.first({ email: person.email })) ??
    (await tx.orm.public.PlatformAdmin.first({ email: person.email }));
  if (taken) throw new HttpError(409, "This email is already in use. Use a different email.");
  const staff = await tx.orm.public.Staff.create({ bloodBankId, ...person });
  return createSetupLink(tx, staff.id);
}

// Naya link: invite kho gaya ho ya password bhool gaye hon. Purana link band ho jata hai.
export async function renewSetupLink(bloodBankId: string, staffId: string): Promise<string> {
  const staff = await getDb().orm.public.Staff.where({ id: staffId, bloodBankId }).first();
  if (!staff) throw new HttpError(404, "This person was not found.");
  if (!staff.active) throw new HttpError(409, "Turn their access back on first.");
  return getDb().transaction((tx) => createSetupLink(tx, staffId));
}

const linkDead = () => new HttpError(410, "This link has expired or was already used. Ask your admin for a new one.");

async function openLink(tx: Pick<Tx, "orm">, token: string) {
  const link = await tx.orm.public.SetupLink.first({ tokenHash: hashToken(token) });
  if (!link || link.expiresAt.getTime() <= Date.now()) throw linkDead();
  const staff = await tx.orm.public.Staff.include("bloodBank").first({ id: link.staffId });
  if (!staff || !staff.active || staff.bloodBank.status !== "active") throw linkDead();
  return staff;
}

export async function describeSetupLink(token: string) {
  const staff = await openLink(getDb(), token);
  return {
    name: staff.name,
    email: staff.email,
    isNew: staff.authUserId === null,
    bank: { name: staff.bloodBank.name, accentColor: staff.bloodBank.accentColor },
  };
}

// Password set kar ke staff ki id deta hai. Link pehle mitaya jata hai taa ke do dafa na chale.
export async function useSetupLink(token: string, password: string): Promise<string> {
  let createdUser: string | undefined;
  try {
    return await getDb().transaction(async (tx) => {
      const staff = await openLink(tx, token);
      const used = await tx.orm.public.SetupLink.where({ tokenHash: hashToken(token) }).deleteAndCount();
      if (used === 0) throw linkDead();
      if (staff.authUserId) {
        await tx.orm.public.Session.where({ staffId: staff.id }).deleteAll();
        await setAuthPassword(staff.authUserId, password);
      } else {
        createdUser = await createAuthUser(staff.email, password);
        await tx.orm.public.Staff.where({ id: staff.id }).updateFirst({ authUserId: createdUser });
      }
      return staff.id;
    });
  } catch (error) {
    // Database mein save na ho saka to Supabase wala adhoora user bhi hata dein.
    if (createdUser) await deleteAuthUser(createdUser).catch(console.error);
    throw error;
  }
}

export async function listStaff(bloodBankId: string) {
  const people = await getDb()
    .orm.public.Staff.where({ bloodBankId })
    .orderBy((s) => s.createdAt.asc())
    .all();
  return people.map((s) => ({
    id: s.id,
    name: s.name,
    email: s.email,
    role: s.role,
    state: !s.active ? "off" : s.authUserId ? "active" : "invited",
    lastLoginAt: s.lastLoginAt,
  }));
}

export async function setStaffActive(bloodBankId: string, staffId: string, active: boolean): Promise<void> {
  await getDb().transaction(async (tx) => {
    const updated = await tx.orm.public.Staff.where({ id: staffId, bloodBankId }).updateFirst({ active });
    if (!updated) throw new HttpError(404, "This person was not found.");
    if (!active) {
      await tx.orm.public.Session.where({ staffId }).deleteAll();
      await tx.orm.public.SetupLink.where({ staffId }).deleteAll();
    }
  });
}
