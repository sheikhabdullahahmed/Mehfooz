"use client";

import { ShieldCheckIcon } from "@/components/icons";
import { useHome } from "@/lib/app";

// Sirf phone par: ye alert kis blood bank ne bheja.
export function AlertHeader() {
  return (
    <header className="relative flex min-h-[42px] items-center gap-2 px-[22px] pt-[22px] text-[16px] font-semibold md:hidden">
      <ShieldCheckIcon size={20} />
      {useHome().data?.bank.senderName}
    </header>
  );
}
