import type { z } from "zod";

// Jis error ka message user ko dikhana ho. Baqi sab errors 500 ban jate hain.
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

// Request ka body check karta hai. Ghalat ho to pehli ghalti ka message 400 ke sath jata hai.
export function parseBody<T extends z.ZodType>(schema: T, body: unknown): z.output<T> {
  const result = schema.safeParse(body ?? {});
  if (!result.success) throw new HttpError(400, result.error.issues[0].message);
  return result.data;
}
