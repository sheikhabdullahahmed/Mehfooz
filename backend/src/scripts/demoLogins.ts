// Demo logins: ek super admin aur app wale blood bank ka ek admin, taa ke koi bhi site check kar sake.
// Dobara chalane par sirf password wapas demo wala ho jata hai.
// Chalana: npm run demo:logins -w backend
// Ye emails aur password login page par sab ko dikhte hain (frontend/src/config/demo.ts): asli data na rakhein.
import { createAuthUser, setAuthPassword } from "../lib/authUsers.js";
import { closeDb, getDb } from "../prisma/db.js";
import { appBank } from "../services/donors.js";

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
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await closeDb();
}
