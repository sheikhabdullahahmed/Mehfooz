// Demo logins jo login page par sab ko dikhte hain, taa ke koi bhi site check kar sake.
// Database mein ye `npm run demo:logins -w backend` banata hai: yahan badlein to wahan bhi.
export const DEMO_PASSWORD = "Demo@12345";

export const DEMO_LOGINS = [
  { label: "Super admin", email: "superadmin@demo.com" },
  { label: "Blood bank admin", email: "admin@demo.com" },
] as const;
