import type { ReactNode } from "react";
import { DonationThanks } from "@/components/DonationThanks";

// Donor/family app ke sab pages: donation ke baad shukriya har page par khul sakta hai.
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <DonationThanks />
    </>
  );
}
