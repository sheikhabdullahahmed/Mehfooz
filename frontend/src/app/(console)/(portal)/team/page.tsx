import type { Metadata } from "next";
import { ConsoleShell } from "@/components/ConsoleShell";
import { Team } from "./Team";

export const metadata: Metadata = { title: "Team" };

export default function TeamPage() {
  return (
    <ConsoleShell active="team">
      <Team />
    </ConsoleShell>
  );
}
