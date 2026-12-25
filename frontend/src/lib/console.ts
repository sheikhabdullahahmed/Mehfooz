import type { Place, RequestStatus } from "./app";

// Staff portal ka zinda data. Backend: routes/consoleRequests.ts.

export type OpenRequest = {
  id: string;
  bloodGroup: string;
  units: number;
  hospital: string;
  status: RequestStatus;
  needsStaff: boolean;
  asked: number;
  round: number;
  startedAt: string;
  donor: string | null;
};

export type OverviewData = {
  requests: OpenRequest[];
  reaching: number;
  // Har hafte donor milne ke minute, aakhri is hafte ka. null: us hafte koi request nahi.
  weeks: (number | null)[];
  onTheWay: { id: string; requestId: string; name: string; hospital: string; bloodGroup: string; minutesLeft: number }[];
  donors: number;
  lowest: { group: string; donors: number };
};

export type AskedDonor = {
  id: string;
  name: string;
  phone: string;
  area: string | null;
  latitude: number | null;
  longitude: number | null;
  distanceKm: number | null;
  round: number;
  status: "sent" | "accepted" | "declined" | "stood_down" | "arrived" | "no_show";
  noAnswer: boolean;
  // Join page ka demo account (Ali, Sara, Bilal Demo): demo mein isi number se login kar ke jawab dein.
  demoLogin: boolean;
  donated: boolean;
  minutesLeft: number;
  progress: number;
};

export type RequestDetail = {
  id: string;
  bloodGroup: string;
  units: number;
  urgency: string;
  status: RequestStatus | "cancelled";
  needsStaff: boolean;
  round: number;
  radiusKm: number;
  nextRoundAt: string | null;
  requester: { name: string; phone: string };
  hospital: Place;
  donors: AskedDonor[];
  log: { at: string; text: string }[];
};

export type ListedDonor = {
  id: string;
  name: string;
  phone: string;
  bloodGroup: string;
  area: string | null;
  alertsEnabled: boolean;
  lastDonatedAt: string | null;
  donations: number;
  came: number;
  asked: number;
};

export type Outcome = "coming" | "cant" | "no_answer" | "arrived" | "donated" | "no_show";

export const LIVE = { refreshInterval: 4000 };
