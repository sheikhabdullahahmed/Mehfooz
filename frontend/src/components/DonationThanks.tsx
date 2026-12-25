"use client";

import { useEffect, useState } from "react";
import { Button, ButtonLink } from "@/components/Button";
import { Cell } from "@/components/Cell";
import { CheckIcon, DropIcon } from "@/components/icons";
import { useHome } from "@/lib/app";
import { showGroup } from "@/lib/blood";
import { firstName, shortDate } from "@/lib/text";

const seenKey = (id: string) => `thanked:${id}`;

// Staff ne donor ka "donated" lagaya to donor ki app par ek dafa shukriya aur donation ka record.
// Har donation ek hi dafa: band karne par is browser mein yaad rehta hai.
export function DonationThanks() {
  const { data } = useHome();
  const thanks = data?.thanks;
  // Band karne par rerender ke liye; asal yaad localStorage mein. Data sirf browser mein aata hai, is liye
  // render mein localStorage parhna theek hai (server par thanks hota hi nahi).
  const [closed, setClosed] = useState<string | null>(null);
  const open = thanks != null && closed !== thanks.id && !localStorage.getItem(seenKey(thanks.id));

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!open || !thanks || !data?.donor) return null;
  const donor = data.donor;

  function close() {
    if (!thanks) return;
    localStorage.setItem(seenKey(thanks.id), "1");
    setClosed(thanks.id);
  }

  const rows: [string, string][] = [
    ["Donor", donor.name],
    ["Blood group", showGroup(donor.bloodGroup)],
    ["Hospital", thanks.hospital],
    ["Date", shortDate(thanks.donatedAt)],
    ["You can give again from", shortDate(thanks.nextEligibleAt)],
  ];

  return (
    <div className="thanks-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-3 md:items-center md:p-8" onClick={close}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="thanks-title"
        onClick={(e) => e.stopPropagation()}
        className="thanks-card relative flex max-h-full w-full max-w-[560px] flex-col overflow-y-auto rounded-[36px] bg-white text-ink md:rounded-card-lg"
      >
        <div className="relative flex min-h-[250px] flex-col justify-end gap-3 overflow-hidden bg-accent px-6 pt-8 pb-7 text-on-accent md:min-h-[300px] md:px-9">
          <span aria-hidden="true" className="absolute -top-10 -right-14 block animate-bob">
            <Cell kind={1} size={280} className="size-[220px] md:size-[280px]" />
          </span>
          <span aria-hidden="true" className="thanks-rise absolute top-10 left-[42%] block">
            <Cell kind={3} size={70} className="opacity-80 blur-[1px]" />
          </span>
          <span aria-hidden="true" className="thanks-rise delay absolute top-24 left-6 block">
            <Cell kind={2} size={54} className="opacity-70 blur-[2px]" />
          </span>
          <span className="relative flex w-fit items-center gap-2 rounded-full bg-white/20 px-3.5 py-1.5 text-[14px] font-semibold">
            <CheckIcon size={16} />
            Donation recorded
          </span>
          <h2 id="thanks-title" className="relative text-[44px] leading-[1] font-medium tracking-[-0.055em] md:text-[56px]">
            Thank you, {firstName(donor.name)}.
          </h2>
          <p className="relative max-w-[380px] text-[17px] leading-[1.4] md:text-[19px]">
            You came when someone needed you. That is what keeps a patient safe.
          </p>
        </div>

        <div className="flex flex-col gap-5 px-6 pt-6 pb-6 md:px-9 md:pb-8">
          <div className="flex items-center gap-4 rounded-[24px] bg-tile p-[18px]">
            <span className="grid size-14 shrink-0 place-items-center rounded-full bg-accent text-on-accent">
              <DropIcon size={26} />
            </span>
            <span className="flex flex-col gap-[2px]">
              <span className="numeral text-[34px] leading-none tracking-[-0.05em]">{thanks.number === 1 ? "1st" : ordinal(thanks.number)}</span>
              <span className="text-[15px] text-muted">{thanks.number === 1 ? "donation. Welcome to the donors." : "donation with us. Thank you for coming back."}</span>
            </span>
          </div>

          <dl className="flex flex-col rounded-[24px] border border-line">
            {rows.map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-4 border-b border-line px-[18px] py-3.5 last:border-b-0">
                <dt className="text-[15px] text-muted">{label}</dt>
                <dd className="text-right text-[16px] font-semibold">{value}</dd>
              </div>
            ))}
          </dl>

          <p className="text-[15px] leading-[1.45] text-muted">
            Rest today, drink plenty of water and skip heavy lifting. Feeling unwell? Call {data.bank.senderName}
            {data.bank.phone ? ` on ${data.bank.phone}` : ""}.
          </p>

          <div className="flex flex-col gap-2.5 md:flex-row">
            <Button type="button" variant="primary" size="custom" onClick={close} className="h-[58px] flex-1 text-[17px]">
              Done
            </Button>
            <ButtonLink href="/profile" variant="light" size="custom" onClick={close} className="h-[58px] flex-1 bg-tile text-[17px]">
              See your record
            </ButtonLink>
          </div>
        </div>
      </section>
    </div>
  );
}

function ordinal(n: number): string {
  const tens = n % 100;
  const suffix = tens >= 11 && tens <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th";
  return `${n}${suffix}`;
}
