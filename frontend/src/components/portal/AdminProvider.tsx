"use client";

import type { ReactNode } from "react";
import { client } from "@/config/client";
import { useApi } from "@/lib/api";
import { PortalGate } from "./PortalGate";
import { PortalShell, type PortalLink } from "./PortalShell";

const NAV: PortalLink[] = [
  { key: "banks", label: "Blood banks", href: "/admin" },
  { key: "new", label: "Add a blood bank", href: "/admin/banks/new" },
];

export function AdminProvider({ children }: { children: ReactNode }) {
  const { data, error } = useApi<{ name: string; email: string }>("/admin/me");
  return (
    <PortalGate ready={data !== undefined} error={error}>
      {children}
    </PortalGate>
  );
}

export function AdminShell({ active, children }: { active: "banks" | "new" | null; children: ReactNode }) {
  const { data } = useApi<{ name: string; email: string }>("/admin/me");
  if (!data) return null;
  return (
    <PortalShell
      portal="admin"
      label="Super admin"
      home="/admin"
      brand={{ name: client.name, logo: client.logo }}
      user={{ name: data.name, detail: data.email }}
      nav={NAV}
      active={active}
    >
      {children}
    </PortalShell>
  );
}
