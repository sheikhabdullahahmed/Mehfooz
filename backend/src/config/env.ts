// Saari environment variables yahan se read hoti hain. Baaqi code process.env direct use na kare.

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable: ${name} (backend/.env check karein)`);
  }
  return value;
}

export const env = {
  PORT: Number(process.env.PORT) || 4000,
  // Aakhir ka "/" hata dete hain, warna invite link mein "//set-password" ban jata hai aur CORS match nahi karta.
  // Online variable na ho to bhi asli site: staff ke "set password" link isi se bante hain.
  FRONTEND_URL: (
    process.env.FRONTEND_URL ||
    (process.env.NODE_ENV === "production" ? "https://mehfooz.sheikhabdullahahmed.com" : "http://localhost:3000")
  ).replace(/\/+$/, ""),
  NODE_ENV: process.env.NODE_ENV || "development",
  // Donor app kis blood bank ka hai. Khaali ho to sab se purana active blood bank.
  // Baad mein ye domain se tay hoga (docs/PLAN.md).
  DEFAULT_BANK_SLUG: process.env.DEFAULT_BANK_SLUG || "",

  // Demo: farzi donors khud alerts ka jawab dete hain. Online sirf DEMO_MODE=true par.
  DEMO_MODE: process.env.NODE_ENV !== "production" || process.env.DEMO_MODE === "true",

  // Lazy getters: server in ke baghair bhi start ho jata hai, error tab aata hai jab inhein use kiya jaye.
  get DATABASE_URL() {
    return required("DATABASE_URL");
  },
  get SUPABASE_URL() {
    return required("SUPABASE_URL");
  },
  get SUPABASE_SECRET_KEY() {
    return required("SUPABASE_SECRET_KEY");
  },
};
