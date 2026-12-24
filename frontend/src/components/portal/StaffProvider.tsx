"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useApi } from "@/lib/api";
import { brandVars } from "@/lib/brand";
import { PortalGate } from "./PortalGate";

export type StaffSession = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "staff";
  bank: { name: string; city: string; accentColor: string; logoUrl: string | null; senderName: string };
};

const StaffContext = createContext<StaffSession | null>(null);

export const STAFF_ME = "/console/me";

// Login kiya hua staff aur us ka blood bank. Portal isi ke naam aur rang mein dikhta hai.
export function useStaff(): StaffSession {
  const staff = useContext(StaffContext);
  if (!staff) throw new Error("useStaff sirf staff portal ke andar chalta hai");
  return staff;
}

export function StaffProvider({ children }: { children: ReactNode }) {
  const { data, error } = useApi<StaffSession>(STAFF_ME);
  return (
    <PortalGate ready={data !== undefined} error={error}>
      {data && (
        <StaffContext value={data}>
          <div style={brandVars(data.bank.accentColor)}>{children}</div>
        </StaffContext>
      )}
    </PortalGate>
  );
}
