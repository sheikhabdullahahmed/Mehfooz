// Demo logins: ek super admin, app wale blood bank ka ek admin aur 3 donors (src/data/demoDonors.ts), taa ke koi bhi site check kar sake.
// Dobara chalane par sirf password wapas demo wala ho jata hai.
// Chalana: npm run demo:logins -w backend
// Ye emails aur password login page par sab ko dikhte hain (frontend/src/config/demo.ts): asli data na rakhein.
import { AREAS } from "../data/karachi.js";
import { DEMO_DONORS } from "../data/demoDonors.js";
import { createAuthUser, setAuthPassword } from "../lib/authUsers.js";
import { closeDb, getDb } from "../prisma/db.js";
import { appBank, area } from "../services/donors.js";

const PASSWORD = "Demo@12345";
const SUPER_ADMIN = { email: "superadmin@demo.com", name: "Demo Super Admin" };
const BANK_ADMIN = { email: "admin@demo.com", name: "Demo Admin" };

try {
  const db = getDb().orm.public;

  const admin = await db.PlatformAdmin.first({ email: SUPER_ADMIN.email });
  if (admin) {
    await setAuthPassword(admin.authUserId, PASSWORD);
  } else {
    await db.PlatformAdmin.create({ ...SUPER_ADMIN, authUserId: await createAuthUser(SUPER_ADMIN.email, PASSWORD) });
  }
  console.log(`Super admin: ${SUPER_ADMIN.email}`);

  const bank = await appBank();
  const staff = await db.Staff.first({ email: BANK_ADMIN.email });
  if (staff?.authUserId) {
    await setAuthPassword(staff.authUserId, PASSWORD);
    await db.Staff.where({ id: staff.id }).updateFirst({ active: true, role: "admin" });
  } else if (staff) {
    await db.Staff.where({ id: staff.id }).updateFirst({ active: true, role: "admin", authUserId: await createAuthUser(BANK_ADMIN.email, PASSWORD) });
  } else {
    await db.Staff.create({ ...BANK_ADMIN, bloodBankId: bank.id, role: "admin", authUserId: await createAuthUser(BANK_ADMIN.email, PASSWORD) });
  }
  console.log(`Blood bank admin (${bank.name}): ${BANK_ADMIN.email}`);
  console.log("Password dono ka wahi demo wala.");

  // Demo donors: phone se login, code screen par (demo mode). Pehle se hon to naam aur group wapas demo wale.
  for (const demo of DEMO_DONORS) {
    const fields = { name: demo.name, bloodGroup: demo.bloodGroup, alertsEnabled: true, ...area(demo.areaId as (typeof AREAS)[number]["id"]) };
    const donor = await db.Donor.first({ bloodBankId: bank.id, phone: demo.phone });
    if (donor) await db.Donor.where({ id: donor.id }).updateFirst(fields);
    else await db.Donor.create({ bloodBankId: bank.id, phone: demo.phone, ...fields });
    console.log(`Donor: ${demo.phone} (${demo.bloodGroup})`);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await closeDb();
}
