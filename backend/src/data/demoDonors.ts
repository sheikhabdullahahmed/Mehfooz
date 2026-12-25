// Demo donor accounts (npm run demo:logins -w backend banata hai). 0399 numbers hain, is liye demo mode mein
// join page par tap karte hi login (POST /api/app/demo-login). Asli number nahi.
export const DEMO_DONORS = [
  { phone: "+923998880001", name: "Ali Demo", bloodGroup: "O+", areaId: "bahadurabad" },
  { phone: "+923998880002", name: "Sara Demo", bloodGroup: "B+", areaId: "pechs" },
  { phone: "+923998880003", name: "Bilal Demo", bloodGroup: "A-", areaId: "defence" },
] as const;
