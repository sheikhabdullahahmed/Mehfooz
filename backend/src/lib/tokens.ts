import { createHash, randomBytes } from "node:crypto";

// Token user ke paas jata hai, database mein sirf us ka hash rehta hai.
export function newToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
