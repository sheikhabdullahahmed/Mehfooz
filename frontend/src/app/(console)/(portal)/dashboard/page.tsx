import type { Metadata } from "next";
import { ConsoleShell } from "@/components/ConsoleShell";
import { Overview } from "./Overview";

export const metadata: Metadata = { title: "Overview" };

export default function ConsoleHomePage() {
  return (
    <ConsoleShell active="overview">
      <Overview />
    </ConsoleShell>
  );
}
