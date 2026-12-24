import { env } from "../config/env.js";
import { HttpError } from "./http.js";

// SMS bhejna. Abhi koi SMS provider nahi laga: development mein message terminal mein chhapta hai.
// Provider lagana ho to sirf `send` badlein. Tests ise apne function se badal dete hain.
export const sms = {
  async send(phone: string, text: string): Promise<void> {
    if (env.NODE_ENV === "production") {
      throw new HttpError(503, "Phone sign-in is not available yet. Please try again later.");
    }
    console.log(`\n[sms] ${phone}: ${text}\n`);
  },
};
