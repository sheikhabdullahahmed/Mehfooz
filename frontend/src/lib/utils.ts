import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// shadcn ka helper: classes jorta hai, aur takraane wali Tailwind classes mein baad wali jeet-ti hai.
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
