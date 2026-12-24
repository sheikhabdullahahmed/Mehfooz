import type { Metadata } from "next";
import { Suspense } from "react";
import { ConsoleShell } from "@/components/ConsoleShell";
import { LiveMap } from "./LiveMap";

export const metadata: Metadata = { title: "Live map" };

export default function ConsoleMapPage() {
  return (
    <ConsoleShell active="map">
      <Suspense>
        <LiveMap />
      </Suspense>
    </ConsoleShell>
  );
}
