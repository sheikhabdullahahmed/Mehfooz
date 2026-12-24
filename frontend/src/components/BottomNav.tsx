import Link from "next/link";
import type { ComponentType } from "react";
import { NAV_ITEMS, type NavKey } from "./navItems";
import { BellIcon, DropIcon, HomeIcon, UserIcon } from "./icons";

const ICONS: Record<NavKey, ComponentType<{ size?: number }>> = {
  home: HomeIcon,
  request: DropIcon,
  alerts: BellIcon,
  profile: UserIcon,
};

// Sirf phone par: neeche fixed dark pill nav.
export function BottomNav({ active }: { active: NavKey }) {
  return (
    <nav
      aria-label="App"
      className="fixed right-[18px] bottom-[18px] left-[18px] z-10 grid h-[68px] grid-cols-4 gap-1 rounded-[34px] bg-ink p-[7px] md:hidden"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = ICONS[item.key];
        const on = item.key === active;
        return (
          <Link
            key={item.key}
            href={item.href}
            aria-label={item.label}
            aria-current={on ? "page" : undefined}
            className={`flex items-center justify-center rounded-[27px] ${on ? "bg-white text-ink" : "text-white"}`}
          >
            <Icon size={22} />
          </Link>
        );
      })}
    </nav>
  );
}
