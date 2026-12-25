// Testing ke liye farzi donors aur purani requests. Hospitals asli hain, log farzi.
// Chalana: npm run seed -w backend. Sab farzi data hatana: npm run seed -w backend -- --remove
import { env } from "../config/env.js";
import { AREAS, HOSPITALS } from "../data/karachi.js";
import { etaFor, kmBetween } from "../lib/distance.js";
import { closeDb, getDb } from "../prisma/db.js";
import { DEMO_DONORS } from "../data/demoDonors.js";
import { DEMO_PHONE } from "../services/demo.js";
import { appBank } from "../services/donors.js";
import type { NewRequest } from "../services/requests.js";

const FIRST = ["Ahmed", "Hina", "Zain", "Farah", "Omar", "Noor", "Tariq", "Asad", "Sana", "Kamran", "Ayesha", "Usman", "Maryam", "Hamza", "Rabia", "Faisal", "Mehwish", "Imran", "Saba", "Junaid", "Nida", "Waqas", "Iqra", "Danish", "Sadia", "Adeel", "Amna", "Fahad", "Komal", "Rizwan", "Zara", "Salman"];
const LAST = ["Khan", "Saleem", "Tariq", "Naz", "Farooq", "Fatima", "Memon", "Siddiqui", "Ali", "Qureshi", "Sheikh", "Malik", "Ansari", "Baloch", "Abbasi", "Raza", "Shah", "Hussain", "Mirza"];
// Pakistan mein taqreeban isi nisbat se milte hain: positive zyada, negative kam.
const GROUPS: [NewRequest["bloodGroup"], number][] = [["B+", 34], ["O+", 32], ["A+", 26], ["AB+", 14], ["O-", 9], ["B-", 9], ["A-", 8], ["AB-", 6]];
const URGENCIES = ["now", "now", "today"] as const;
const DAY = 24 * 60 * 60 * 1000;
const PAST_REQUESTS = 40;

// Har dafa wahi list bane, is liye Math.random nahi.
let state = 7;
const random = () => (state = (state * 48271) % 2147483647) / 2147483647;
const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)];
const phone = (n: number) => `${DEMO_PHONE}${String(n).padStart(13 - DEMO_PHONE.length, "0")}`;

async function main() {
  if (env.NODE_ENV === "production") throw new Error("Production mein farzi data nahi dala ja sakta.");
  const bank = await appBank();
  const bloodBankId = bank.id;

  await getDb().transaction(async (tx) => {
    const db = tx.orm.public;
    const mine = <T extends { phone: string }>(rows: T[]) => rows.filter((r) => r.phone.startsWith(DEMO_PHONE));

    // Pehle purana farzi data. Asli donors aur requests ko haath nahi lagta.
    const oldRequests = await db.BloodRequest.where((r) => r.requesterPhone.like(`${DEMO_PHONE}%`)).where({ bloodBankId }).all();
    if (oldRequests.length) await db.BloodRequest.where((r) => r.id.in(oldRequests.map((x) => x.id))).deleteAll();
    // Join page ke demo donors (npm run demo:logins) sirf --remove par jate hain.
    const removing = process.argv.includes("--remove");
    const oldDonors = mine(await db.Donor.where({ bloodBankId }).all()).filter((d) => removing || !DEMO_DONORS.some((x) => x.phone === d.phone));
    // Kisi asli request par farzi donor aa raha ho to wo donor mitne se pehle search dobara shuru.
    const coming = oldDonors.length ? await db.DonorAlert.where((a) => a.donorId.in(oldDonors.map((d) => d.id))).where((a) => a.status.in(["accepted", "arrived"])).all() : [];
    if (coming.length) {
      await db.BloodRequest.where((r) => r.id.in(coming.map((a) => a.requestId)))
        .where((r) => r.status.in(["found", "arrived"]))
        .updateAll({ status: "searching", foundAt: null, nextRoundAt: new Date() });
    }
    if (oldDonors.length) await db.Donor.where((d) => d.id.in(oldDonors.map((x) => x.id))).deleteAll();
    if (removing) {
      console.log(`${bank.name}: ${oldDonors.length} farzi donors aur ${oldRequests.length} farzi requests hata di gayin.`);
      return;
    }

    const known = await db.Hospital.where({ bloodBankId }).all();
    for (const hospital of HOSPITALS) {
      if (!known.some((h) => h.name === hospital.name)) await db.Hospital.create({ bloodBankId, ...hospital });
    }
    const hospitals = await db.Hospital.where({ bloodBankId }).all();

    let n = 0;
    const donors = [];
    const used = new Set<string>();
    for (const [bloodGroup, count] of GROUPS) {
      for (let i = 0; i < count; i++) {
        let name = "";
        do name = `${pick(FIRST)} ${pick(LAST)}`;
        while (used.has(name));
        used.add(name);
        const home = AREAS[n % AREAS.length];
        donors.push(
          await db.Donor.create({
            bloodBankId,
            bloodGroup,
            name,
            phone: phone(++n),
            area: home.name,
            // Ilaqe ke markaz se 1 km ke andar, taa ke map par sab ek jagah na hon.
            latitude: home.latitude + (random() - 0.5) / 60,
            longitude: home.longitude + (random() - 0.5) / 60,
            alertRadiusKm: 15,
            // Bar bar test ho sake: monthly hadd farzi donors par nahi.
            maxAlertsPerMonth: 1000,
          }),
        );
      }
    }

    // Pichle 12 hafton ki mukammal requests: graph aur donors ke record ke liye.
    for (let i = 0; i < PAST_REQUESTS; i++) {
      const donor = donors[(i * 7) % donors.length];
      const hospital = pick(hospitals);
      const daysAgo = 2 + Math.floor((i * 82) / PAST_REQUESTS);
      const startedAt = new Date(Date.now() - daysAgo * DAY - random() * 8 * 60 * 60 * 1000);
      const at = (minutes: number) => new Date(startedAt.getTime() + minutes * 60_000);
      const found = 3 + random() * (4 + daysAgo / 8);
      const km = kmBetween(donor, hospital);
      const eta = etaFor(km) ?? 15;
      const request = await db.BloodRequest.create({
        bloodBankId,
        hospitalId: hospital.id,
        bloodGroup: donor.bloodGroup,
        units: 1,
        urgency: pick(URGENCIES),
        status: "completed",
        requesterName: `${pick(FIRST)} ${pick(LAST)}`,
        requesterPhone: phone(5000 + i),
        currentRound: 1,
        startedAt,
        createdAt: startedAt,
        foundAt: at(found),
        completedAt: at(found + eta + 30),
      });
      await db.DonorAlert.create({ requestId: request.id, donorId: donor.id, round: 1, status: "arrived", distanceKm: km, etaMinutes: eta, sentAt: startedAt, respondedAt: at(found), arrivedAt: at(found + eta) });
      await db.Donation.create({ requestId: request.id, donorId: donor.id, hospitalId: hospital.id, donatedAt: at(found + eta + 30) });
      await db.Donor.where({ id: donor.id }).updateFirst({ lastDonatedAt: at(found + eta + 30) });
    }
    console.log(`${bank.name}: ${donors.length} farzi donors, ${hospitals.length} hospitals, ${PAST_REQUESTS} purani requests.`);
  });
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await closeDb();
}
