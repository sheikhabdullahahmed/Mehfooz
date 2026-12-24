// Donor/family app ka backend (/api/app).

export type DonorRecord = {
  donations: number;
  lastDonatedAt: string | null;
  // Is se pehle dobara khoon nahi: sirf andaza, blood bank donate se pehle khud check karta hai.
  nextEligibleAt: string | null;
  callsReceived: number;
  callsAnswered: number;
  history: { id: string; hospital: string; donatedAt: string }[];
};

export type Donor = {
  id: string;
  name: string;
  bloodGroup: string;
  area: string | null;
  areaId: string | null;
  alertsEnabled: boolean;
  alertRadiusKm: number;
  record: DonorRecord;
};

export type AppSession = {
  phone: string;
  bank: { name: string; senderName: string; phone: string | null; accentColor: string };
  donor: Donor | null;
};

export type Area = { id: string; name: string };

export const APP_ME = "/app/me";

// +923001234567 -> 0300 1234567, jaise log apna number likhte hain.
export function localPhone(phone: string): string {
  return phone.replace(/^\+92(\d{3})(\d{7})$/, "0$1 $2");
}
