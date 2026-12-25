import type { Request, RequestHandler } from "express";
import { HttpError } from "../lib/http.js";

// CSRF se bachao: doosri website bina hamari CORS ijazat ke JSON request nahi bhej sakti.
export const jsonOnly: RequestHandler = (req, _res, next) => {
  const changes = !["GET", "HEAD", "OPTIONS"].includes(req.method);
  if (changes && !req.is("application/json")) throw new HttpError(415, "Send JSON.");
  next();
};

// User ka address, sirf limits ke liye. Online request Vercel se ho kar aati hai, asli address wo is header mein likhta hai.
// Backend ko seedha bulane wala ye header khud ghar sakta hai: is liye koi had sirf address par na chhorein.
export function clientAddress(req: Request): string {
  return req.get("x-vercel-forwarded-for")?.split(",")[0].trim() || req.ip || "unknown";
}

const WINDOW_MS = 15 * 60 * 1000;
const MAX_KEYS = 10_000;

// Ghalat koshishon ki ginti, server ki memory mein. Ek se zyada servers hon to ise database mein le jana hoga.
export class FailureLimit {
  private readonly failures = new Map<string, { count: number; until: number }>();

  constructor(private readonly max: number) {}

  check(key: string): void {
    const entry = this.failures.get(key);
    if (entry && entry.until > Date.now() && entry.count >= this.max) {
      throw new HttpError(429, "Too many tries. Wait 15 minutes and try again.");
    }
  }

  fail(key: string): void {
    const now = Date.now();
    if (this.failures.size >= MAX_KEYS) {
      for (const [k, entry] of this.failures) if (entry.until <= now) this.failures.delete(k);
    }
    const entry = this.failures.get(key);
    if (entry && entry.until > now) entry.count += 1;
    else this.failures.set(key, { count: 1, until: now + WINDOW_MS });
  }

  clear(key: string): void {
    this.failures.delete(key);
  }
}
