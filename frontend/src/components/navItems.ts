// Donor/family app ke 4 tabs. Alag saada file mein, kyun ke Header client component hai aur
// BottomNav server component: client file se array server par asli array nahi pahunchta.
export type NavKey = "home" | "request" | "alerts" | "profile";

export const NAV_ITEMS: { key: NavKey; label: string; href: string }[] = [
  { key: "home", label: "Home", href: "/home" },
  { key: "request", label: "Request blood", href: "/request" },
  { key: "alerts", label: "Alerts", href: "/alerts" },
  { key: "profile", label: "Profile", href: "/profile" },
];
