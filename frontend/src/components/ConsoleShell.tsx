"use client";

import type { ReactNode } from "react";
import { PortalShell, type PortalLink } from "./portal/PortalShell";
import { useStaff } from "./portal/StaffProvider";

export type ConsoleNavKey = "overview" | "map" | "donors" | "team" | "settings";

const NAV: PortalLink[] = [
  { key: "overview", label: "Overview", href: "/dashboard" },
  { key: "map", label: "Live map", href: "/map" },
  { key: "donors", label: "Donors", href: "/donors" },
];
const TEAM: PortalLink = { key: "team", label: "Team", href: "/team" };
const SETTINGS: PortalLink = { key: "settings", label: "Settings", href: "/settings" };

// Blood bank staff ka layout. Team aur Settings avatar wale menu mein hain.
export function ConsoleShell({ active, children }: { active: ConsoleNavKey; children: ReactNode }) {
  const staff = useStaff();
  return (
    <PortalShell
      portal="staff"
      label="Staff portal"
      home="/dashboard"
      brand={{ name: staff.bank.name, logo: staff.bank.logoUrl }}
      user={{ name: staff.name, detail: staff.email }}
      nav={NAV}
      menu={staff.role === "admin" ? [TEAM, SETTINGS] : [SETTINGS]}
      active={active}
    >
      {children}
    </PortalShell>
  );
}

// Bada do-line title: pehli line kaali, doosri halki.
export function ConsoleTitle({ title, detail, children }: { title: ReactNode; detail: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-5 px-1 pt-2.5">
      <h1 aria-live="polite" className="text-[clamp(38px,4.2vw,60px)] leading-[1.04] font-medium tracking-[-0.055em]">
        {title}
        <br />
        <span className="text-heading-soft">{detail}</span>
      </h1>
      {children}
    </div>
  );
}
