// Super admin banata hai, ya email pehle se ho to us ka password badalta hai.
// Chalana: npm run admin:create -w backend
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import type { z } from "zod";
import { createAuthUser, deleteAuthUser, setAuthPassword } from "../lib/authUsers.js";
import { email, newPassword, personName } from "../lib/validation.js";
import { closeDb, getDb } from "../prisma/db.js";

let hidden = false;
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!hidden) process.stdout.write(chunk);
    done();
  },
});
const terminal = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });

async function ask<T extends z.ZodType>(question: string, schema: T, secret = false): Promise<z.output<T>> {
  for (;;) {
    // Password ke waqt sawal khud likhte hain, phir terminal ki har cheez chhupa dete hain.
    if (secret) process.stdout.write(question);
    hidden = secret;
    const answer = await terminal.question(secret ? "" : question);
    hidden = false;
    if (secret) process.stdout.write("\n");
    const result = schema.safeParse(answer);
    if (result.success) return result.data;
    console.log(`  ${result.error.issues[0].message}`);
  }
}

try {
  const admins = getDb().orm.public.PlatformAdmin;
  const address = await ask("Email: ", email);
  const existing = await admins.first({ email: address });
  if (existing) {
    await setAuthPassword(existing.authUserId, await ask("Naya password (likhte waqt nazar nahi aayega): ", newPassword, true));
    await getDb().orm.public.Session.where({ adminId: existing.id }).deleteAll();
    console.log("Password badal gaya.");
  } else {
    if (await getDb().orm.public.Staff.first({ email: address })) {
      throw new Error("Ye email kisi blood bank ke staff ki hai. Super admin ke liye doosri email use karein.");
    }
    const name = await ask("Naam: ", personName);
    const password = await ask("Password, kam az kam 10 characters (likhte waqt nazar nahi aayega): ", newPassword, true);
    const authUserId = await createAuthUser(address, password);
    try {
      await admins.create({ authUserId, name, email: address });
    } catch (error) {
      await deleteAuthUser(authUserId);
      throw error;
    }
    console.log("Super admin ban gaya. Login: /login");
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  terminal.close();
  await closeDb();
}
