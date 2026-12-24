"use client";

import Link from "next/link";
import { ButtonLink } from "@/components/Button";
import { ConsoleTitle } from "@/components/ConsoleShell";
import { PlusIcon } from "@/components/icons";
import { BankStatusTag, type BankStatus } from "@/components/portal/BankStatusTag";
import { FormError } from "@/components/portal/Field";
import { Initials } from "@/components/portal/Initials";
import { useApi } from "@/lib/api";
import { brandVars } from "@/lib/brand";

type BankRow = {
  id: string;
  name: string;
  city: string;
  accentColor: string;
  status: BankStatus;
  staff: number;
  donors: number;
  requests: number;
};

const COUNTS = [
  { key: "staff", label: "staff" },
  { key: "donors", label: "donors" },
  { key: "requests", label: "requests" },
] as const;

export function BankList() {
  const { data: banks, error } = useApi<BankRow[]>("/admin/banks");
  const active = banks?.filter((b) => b.status === "active").length ?? 0;
  const paused = (banks?.length ?? 0) - active;
  return (
    <>
      <ConsoleTitle title="Blood banks" detail={banks ? `${active} active${paused ? `, ${paused} paused` : ""}` : "Loading"}>
        <ButtonLink href="/admin/banks/new" variant="dark" size="custom" className="h-14 px-[26px] text-[16px]">
          <PlusIcon size={20} />
          Add a blood bank
        </ButtonLink>
      </ConsoleTitle>
      <FormError>{error?.message ?? null}</FormError>
      {banks?.length === 0 && (
        <p className="rounded-card bg-white p-[26px] text-[17px] leading-[1.45]">
          No blood banks yet. Add the first one and send its admin the link you get.
        </p>
      )}
      {!!banks?.length && (
        <ul className="rounded-card bg-white p-2.5">
          {banks.map((bank) => (
            <li key={bank.id}>
              <Link href={`/admin/banks/${bank.id}`} className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[22px] px-4 py-4 hover:bg-tile">
                <span style={brandVars(bank.accentColor)}>
                  <Initials name={bank.name} size={54} className="bg-accent text-on-accent" />
                </span>
                <span className="flex min-w-0 flex-1 basis-[180px] flex-col gap-1">
                  <b className="text-[18px] font-semibold">{bank.name}</b>
                  <span className="text-[14px] text-muted">{bank.city}</span>
                </span>
                <span className="flex gap-6 max-md:order-last max-md:w-full">
                  {COUNTS.map((c) => (
                    <span key={c.key} className="flex w-[62px] flex-col gap-1">
                      <span className="numeral text-[24px]">{bank[c.key]}</span>
                      <span className="text-[13px] text-muted">{c.label}</span>
                    </span>
                  ))}
                </span>
                <BankStatusTag status={bank.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
