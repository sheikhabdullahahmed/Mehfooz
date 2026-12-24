import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import { env } from "../config/env.js";
import type { Contract } from "./contract.d.js";
import contractJson from "./contract.json" with { type: "json" };

export const contract = contractFromJson<Contract>(contractJson);

function createDb() {
  return postgres({ contract, url: env.DATABASE_URL });
}

let client: ReturnType<typeof createDb> | undefined;

// Prisma client. Lazy hai: DATABASE_URL tab parha jata hai jab pehli dafa getDb() chale,
// is liye server DATABASE_URL ke baghair bhi start ho jata hai.
// Use: const db = getDb(); await db.orm.public.User.where({ email }).first();
export function getDb() {
  client ??= createDb();
  return client;
}

// Database tak pahunch hai ya nahi (health check ke liye).
export async function pingDb(): Promise<void> {
  const db = getDb();
  await db.execute(db.raw.sql`select 1`.affectedCount().build());
}

export async function closeDb(): Promise<void> {
  await client?.close();
  client = undefined;
}
