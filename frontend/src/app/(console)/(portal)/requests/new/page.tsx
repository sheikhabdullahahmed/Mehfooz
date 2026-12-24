import type { Metadata } from "next";
import { ConsoleShell } from "@/components/ConsoleShell";
import { NewRequest } from "./NewRequest";

export const metadata: Metadata = { title: "New request" };

export default function NewRequestPage() {
  return (
    <ConsoleShell active="overview">
      <NewRequest />
    </ConsoleShell>
  );
}
