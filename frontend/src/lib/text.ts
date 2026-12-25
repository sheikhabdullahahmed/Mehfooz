export function capitalize(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

export function telHref(phone: string): string {
  return `tel:${phone.replace(/\s/g, "")}`;
}

// +923001234567 -> 0300 1234567, jaise log likhte hain. Baqi numbers waise hi.
export function showPhone(phone: string): string {
  return phone.replace(/^\+92(3\d{2})(\d{7})$/, "0$1 $2");
}

export function plural(count: number, word: string): string {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0];
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const last = words.length > 1 ? words[words.length - 1] : "";
  return (words[0].charAt(0) + last.charAt(0)).toUpperCase();
}

export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function dayGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  return hour < 17 ? "Good afternoon" : "Good evening";
}

// Itne minute baad kya waqt hoga, jaise "2:14 pm".
export function clock(minutesFromNow: number): string {
  return clockTime(new Date(Date.now() + minutesFromNow * 60_000).toISOString());
}

export function clockTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).toLowerCase();
}

export function minutesSince(iso: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
}
