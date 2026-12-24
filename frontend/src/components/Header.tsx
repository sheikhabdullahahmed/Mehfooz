"use client";

import Image from "next/image";
import Link from "next/link";
import { client } from "@/config/client";
import { useHome } from "@/lib/app";
import { firstName } from "@/lib/text";
import { BellIcon, UserIcon } from "./icons";
import { Initials } from "./portal/Initials";
import { NAV_ITEMS, type NavKey } from "./navItems";

export type { NavKey };

export type HeaderTone = "light" | "dark" | "accent";

// Nav pill aur bell ke colors, page ke background ke hisab se.
const LIGHT_TONE = { pill: "bg-white", on: "bg-ink text-white", off: "text-nav-muted", bell: "bg-white text-ink", dot: "border-white" };
const TONES: Record<HeaderTone, typeof LIGHT_TONE> = {
  light: LIGHT_TONE,
  accent: LIGHT_TONE,
  dark: { pill: "bg-panel", on: "bg-white text-ink", off: "text-white", bell: "bg-panel text-white", dot: "border-panel" },
};

function BellButton({ tone = "light" }: { tone?: HeaderTone }) {
  const unread = useHome().data?.alert?.status === "sent" ? 1 : 0;
  return (
    <Link
      href="/alerts"
      aria-label={unread ? `Alerts, ${unread} new` : "Alerts"}
      className={`relative flex size-11 shrink-0 items-center justify-center rounded-full ${TONES[tone].bell}`}
    >
      <BellIcon size={20} />
      {unread > 0 && (
        <span className={`absolute top-2.5 right-[11px] size-[9px] rounded-full border-2 bg-accent ${TONES[tone].dot}`} />
      )}
    </Link>
  );
}

// Client ka logo aur naam.
export function Brand({ href }: { href: string }) {
  return (
    <Link href={href} className="flex items-center gap-[9px] text-[18px] font-semibold tracking-[-0.03em]">
      <Image src={client.logo} alt="" width={32} height={32} className="-m-0.5 size-8" />
      {client.name}
    </Link>
  );
}

// Desktop (web) header: logo, beech mein pill nav, daayein bell + avatar.
export function WebHeader({ active, tone = "light" }: { active: NavKey; tone?: HeaderTone }) {
  const t = TONES[tone];
  const donor = useHome().data?.donor;
  return (
    <header className="relative z-[3] hidden flex-wrap items-center justify-between gap-3.5 md:flex">
      <Brand href="/home" />
      <nav aria-label="Main" className={`flex flex-wrap gap-1 rounded-[28px] p-[5px] ${t.pill}`}>
        {NAV_ITEMS.map((item) => {
          const on = item.key === active;
          return (
            <Link
              key={item.key}
              href={item.href}
              aria-current={on ? "page" : undefined}
              className={`rounded-full px-5 py-3 text-[15px] font-semibold ${on ? t.on : t.off}`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="flex items-center gap-2.5">
        <BellButton tone={tone} />
        <Link href="/profile" aria-label="Your profile" className="flex">
          <ProfileMark name={donor?.name} size={44} />
        </Link>
      </div>
    </header>
  );
}

// Donor ke naam ke huroof. Login na ho to khaali shakhs ka nishan.
function ProfileMark({ name, size }: { name: string | undefined; size: number }) {
  if (name) return <Initials name={name} size={size} className="bg-white text-ink" />;
  return (
    <span aria-hidden="true" className="flex shrink-0 items-center justify-center rounded-full bg-white text-ink" style={{ width: size, height: size }}>
      <UserIcon size={20} />
    </span>
  );
}

// Phone (app) header: avatar, area + greeting, bell.
export function AppHeader() {
  const { data } = useHome();
  const donor = data?.donor;
  return (
    <header className="flex items-center gap-3 px-5 pt-[22px] pb-4 md:hidden">
      <ProfileMark name={donor?.name} size={48} />
      <span className="flex flex-1 flex-col gap-0.5">
        <span className="text-[14px] text-muted">{donor?.area ?? data?.bank.senderName ?? client.name}</span>
        <b className="text-[18px] font-semibold tracking-[-0.02em]">{donor ? `Hi, ${firstName(donor.name)}` : "Welcome"}</b>
      </span>
      <BellButton />
    </header>
  );
}
