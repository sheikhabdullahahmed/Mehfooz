import { useApi } from "./api";

// Donor/family app ka zinda data. Backend: routes/appRequests.ts.

export type Place = { name: string; latitude: number; longitude: number };
export type RequestStatus = "searching" | "found" | "arrived" | "completed";

export type AppAlert = {
  id: string;
  status: "sent" | "accepted" | "arrived";
  bloodGroup: string;
  urgency: string;
  hospital: Place;
  distanceKm: number | null;
  etaMinutes: number | null;
  arriveBy: string | null;
};

export type AppHome = {
  bank: { senderName: string; phone: string | null };
  signedIn: boolean;
  donor: { name: string; area: string | null; bloodGroup: string } | null;
  alert: AppAlert | null;
  request: { status: RequestStatus; bloodGroup: string; hospital: string } | null;
  nearby: { id: string; bloodGroup: string; hospital: string; status: RequestStatus; asked: number; distanceKm: number | null }[];
  // Donor ki taaza donation (pichle 3 din): app ek dafa shukriya aur record dikhati hai (DonationThanks).
  thanks: { id: string; donatedAt: string; hospital: string; number: number; nextEligibleAt: string } | null;
};

export type IncomingDonor = {
  id: string;
  firstName: string;
  distanceKm: number | null;
  arrived: boolean;
  latitude: number | null;
  longitude: number | null;
  minutesLeft: number;
  progress: number;
};

export type FamilyRequest = {
  id: string;
  status: RequestStatus;
  bloodGroup: string;
  units: number;
  hospital: Place;
  round: number;
  asked: number;
  lastRound: number;
  radiusKm: number;
  nextRoundMinutes: number;
  needsStaff: boolean;
  donors: IncomingDonor[];
};

export const useHome = () => useApi<AppHome>("/app/home", { refreshInterval: 5000 });
export const useFamilyRequest = (signedIn = true) =>
  useApi<{ bank: { phone: string | null }; request: FamilyRequest | null }>(signedIn ? "/app/request" : null, { refreshInterval: 3000 });
