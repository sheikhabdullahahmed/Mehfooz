import { z } from "zod";

// Messages seedhe user ko dikhte hain, is liye UI ki tarah English mein.

export const email = z.string("Enter an email").trim().toLowerCase().pipe(z.email("Enter a valid email"));

export const personName = z.string("Enter a name").trim().min(2, "Enter a name").max(80, "That name is too long");

// 72 se lamba password Supabase (bcrypt) nahi leta.
export const newPassword = z
  .string("Enter a password")
  .min(10, "Use at least 10 characters")
  .max(72, "Use 72 characters or fewer");

export const bankName = z.string("Enter a name").trim().min(2, "Enter the blood bank's name").max(80, "That name is too long");

export const city = z.string("Enter a city").trim().min(2, "Enter a city").max(60, "That city name is too long");

export const accentColor = z
  .string("Pick a color")
  .regex(/^#[0-9a-fA-F]{6}$/, "Pick a color")
  .transform((c) => c.toUpperCase());

// Khaali phone null ban jata hai.
export const phone = z
  .string("Enter a phone number")
  .trim()
  .regex(/^(\+?[0-9][0-9 -]{6,18})?$/, "Enter a valid phone number")
  .transform((p) => p || null);

export const role = z.enum(["admin", "staff"], "Pick a role");

// Pakistan ka mobile number, kisi bhi shakal mein (0300 1234567, +92 300 1234567, 923001234567).
// Hamesha +923001234567 ban kar aage jata hai, taa ke ek number ka ek hi donor bane.
export const mobile = z
  .string("Enter your mobile number")
  .transform((p) => p.replace(/[\s-]/g, ""))
  .transform((p) => p.replace(/^(?:\+92|0092|92|0)(?=3\d{9}$)/, "+92"))
  .pipe(z.string().regex(/^\+923\d{9}$/, "Enter a mobile number like 0300 1234567"));

export const otpCode = z.string("Enter the code").trim().regex(/^\d{6}$/, "Enter the 6-digit code");

export const bloodGroup = z.enum(["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"], "Pick your blood group");

export const urgency = z.enum(["now", "today", "later"], "Pick when it is needed");
export const units = z.int("Pick how many units").min(1, "Ask for at least 1 unit").max(9, "Ask for 9 units or fewer");
export const rowId = z.uuid("Pick from the list");
