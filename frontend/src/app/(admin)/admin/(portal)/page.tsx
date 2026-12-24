import type { Metadata } from "next";
import { AdminShell } from "@/components/portal/AdminProvider";
import { BankList } from "./BankList";

export const metadata: Metadata = { title: "Blood banks" };

export default function BanksPage() {
  return (
    <AdminShell active="banks">
      <BankList />
    </AdminShell>
  );
}
