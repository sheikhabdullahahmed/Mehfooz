import type { Metadata } from "next";
import { ConsoleShell } from "@/components/ConsoleShell";
import { Settings } from "./Settings";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <ConsoleShell active="settings">
      <Settings />
    </ConsoleShell>
  );
}
