// White-label config: ek blood bank (client) ki branding yahan hai.
// Naam, logo ya accent color badlo to har screen rebrand ho jati hai.
// Components mein client ka naam ya accent color kabhi hard-code na karein.

export type Urgency = "now" | "today" | "later";

// Rules ke numbers (kitne donors, kitne minute) har blood bank ki Settings mein hain, yahan sirf naam.
export const URGENCIES: { key: Urgency; label: string }[] = [
  { key: "now", label: "Now" },
  { key: "today", label: "Today" },
  { key: "later", label: "Later" },
];

export type ClientConfig = {
  name: string;
  logo: string;
  accent: string;
  accentDark: string;
  webAddress: string;
  cities: string[];
};

export const client: ClientConfig = {
  name: "Mehfooz",
  logo: "/images/cell-3.png",
  accent: "#DB2417",
  accentDark: "#9E150B",
  webAddress: "mehfooz.pk",
  cities: ["Karachi"],
};
