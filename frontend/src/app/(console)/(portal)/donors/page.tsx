import type { Metadata } from "next";
import { Suspense } from "react";
import { ConsoleShell } from "@/components/ConsoleShell";
import { DonorList } from "./DonorList";

export const metadata: Metadata = { title: "Donors" };

export default function ConsoleDonorsPage() {
  return (
    <ConsoleShell active="donors">
      <Suspense>
        <DonorList />
      </Suspense>
    </ConsoleShell>
  );
}
