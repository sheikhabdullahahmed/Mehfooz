import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell } from "@/components/portal/AdminProvider";
import { BankDetail } from "./BankDetail";

export const metadata: Metadata = { title: "Blood bank" };

export default function BankPage({ params }: PageProps<"/admin/banks/[id]">) {
  return (
    <AdminShell active={null}>
      <Suspense>{params.then(({ id }) => <BankDetail key={id} id={id} />)}</Suspense>
    </AdminShell>
  );
}
