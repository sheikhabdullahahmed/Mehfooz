import type { ReactNode } from "react";
import { BottomNav } from "./BottomNav";
import { AppHeader, WebHeader, type HeaderTone, type NavKey } from "./Header";

type PageShellProps = {
  active: NavKey;
  children: ReactNode;
  // Poori screen ka background: light (default), dark (Search), accent (Alert).
  tone?: HeaderTone;
  // Phone header ki jagah custom header (jaise back button wala). null = koi header nahi. Default: AppHeader.
  appHeader?: ReactNode;
  // Phone par neeche wala nav. Request ke safar aur alert mein nahi hota.
  bottomNav?: boolean;
  // Poori screen ke peeche ki sajawat (absolute elements).
  backdrop?: ReactNode;
  // <main> ki apni classes, default layout ki jagah.
  mainClassName?: string;
};

const tones: Record<HeaderTone, string> = {
  light: "",
  dark: "bg-ink text-white",
  accent: "bg-accent text-on-accent",
};

const DEFAULT_MAIN = "flex flex-1 flex-col gap-3 px-4 pb-[110px] md:gap-[18px] md:px-0 md:pb-0";

// Ek responsive layout: phone par App header + bottom nav, desktop par Web header.
export function PageShell({ active, children, tone = "light", appHeader, bottomNav = true, backdrop, mainClassName = DEFAULT_MAIN }: PageShellProps) {
  return (
    <div className={`relative flex min-h-screen flex-col overflow-hidden md:gap-[22px] md:px-7 md:pt-[22px] md:pb-7 ${tones[tone]}`}>
      {backdrop}
      <WebHeader active={active} tone={tone} />
      {appHeader === undefined ? <AppHeader /> : appHeader}
      <main className={mainClassName}>{children}</main>
      {bottomNav && <BottomNav active={active} />}
    </div>
  );
}
