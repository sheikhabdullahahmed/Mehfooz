import type { Metadata } from "next";
import { AdminShell } from "@/components/portal/AdminProvider";
import { NewBank } from "./NewBank";

export const metadata: Metadata = { title: "Add a blood bank" };

export default function NewBankPage() {
  return (
    <AdminShell active="new">
      <NewBank />
    </AdminShell>
  );
}
