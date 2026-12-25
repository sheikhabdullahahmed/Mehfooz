"use client";

import { CallLink } from "@/components/CallLink";
import { BackLink } from "@/components/BackLink";
import { ButtonLink } from "@/components/Button";
import { CancelRequest } from "@/components/CancelRequest";
import { PhoneIcon } from "@/components/icons";
import { Loading } from "@/components/Loading";
import { PageShell } from "@/components/PageShell";
import { Segments } from "@/components/Segments";
import { useFamilyRequest, type FamilyRequest } from "@/lib/app";
import { showGroup } from "@/lib/blood";
import { plural } from "@/lib/text";
import { Radar } from "./Radar";

// Donor abhi mila nahi: kya likhna hai, request ki asli halat se.
function words(r: FamilyRequest): { title: string; detail: string } {
  const coming = r.donors[0];
  if (r.status === "completed") return { title: "All done.", detail: "The donation is complete. We wish the patient a quick recovery." };
  if (coming && r.status !== "searching") {
    const away = coming.distanceKm === null ? "" : `About ${coming.distanceKm} km away. `;
    return { title: `${coming.firstName} said yes.`, detail: `${away}You can stop looking.` };
  }
  if (r.needsStaff) return { title: "Our team is calling.", detail: "No one could come yet, so the blood bank is now calling donors for you." };
  if (coming) return { title: `${r.donors.length} of ${r.units} found.`, detail: `${coming.firstName} is coming. We are still asking for the rest.` };
  if (r.round > 1) {
    const wait = r.nextRoundMinutes === 1 ? "minute" : `${r.nextRoundMinutes} minutes`;
    return { title: `Asking ${r.lastRound} more.`, detail: `No one said yes in the last ${wait}, so we went up to ${r.radiusKm} km.` };
  }
  return { title: `Asking ${plural(r.asked, "donor")}.`, detail: "The closest ones first. You do not need to call anyone." };
}

export function SearchScreen() {
  const { data, error, mutate } = useFamilyRequest();
  const r = data?.request;

  if (!r) {
    return (
      <PageShell active="request" tone="dark" bottomNav={false} appHeader={null}>
        {data ? (
          <section className="flex flex-1 flex-col items-start justify-end gap-6 p-4">
            <h1 className="text-[46px] leading-[1.04] font-medium tracking-[-0.055em] md:text-[78px]">No request running.</h1>
            <ButtonLink href="/request" size="lg">Request blood</ButtonLink>
          </section>
        ) : (
          <Loading label="Opening your request" error={error} onRetry={mutate} />
        )}
      </PageShell>
    );
  }

  const group = showGroup(r.bloodGroup);
  const found = r.status !== "searching" && r.status !== "completed" ? r.donors[0]?.firstName : undefined;
  const { title, detail } = words(r);
  const segments = [1, 2, 3].map((round) => (round > r.round ? "bg-ring-2" : r.status === "searching" ? "bg-accent-bright" : "bg-success-bright"));

  return (
    <PageShell
      active="request"
      tone="dark"
      bottomNav={false}
      backdrop={
        <div aria-hidden="true" className="absolute top-[39.1%] left-1/2 md:hidden [@media(max-height:760px)]:top-[35%] [@media(max-height:760px)]:scale-[0.68]">
          <Radar layout="phone" asked={r.asked} round={r.round} found={found} />
        </div>
      }
      appHeader={
        <header className="relative flex items-center justify-between gap-3 px-[18px] py-5 md:hidden">
          <BackLink href="/home" dark />
          <span className="min-w-0 truncate rounded-full bg-panel px-[18px] py-3 text-[15px] font-semibold">
            {group}, {r.hospital.name}
          </span>
        </header>
      }
      mainClassName="relative flex flex-1 flex-col justify-end md:flex-row md:flex-wrap md:items-stretch md:gap-6"
    >
      <div className="flex flex-col gap-[18px] px-[18px] pb-5 md:relative md:z-[1] md:flex-[1_1_460px] md:justify-end md:gap-7 md:px-2.5 md:pt-5 md:pb-4">
        <span className="hidden self-start rounded-full bg-panel px-5 py-[13px] text-[16px] font-semibold md:block">
          {group}, {plural(r.units, "unit")}, {r.hospital.name}
        </span>
        <h1
          aria-live="polite"
          className="text-[46px] leading-[1.04] font-medium tracking-[-0.055em] md:text-[clamp(52px,7.2vw,104px)] md:leading-[0.94] md:tracking-[-0.065em]"
        >
          {title}
        </h1>
        <p className="text-[17px] leading-[1.45] text-on-ink-soft md:max-w-[460px] md:text-[21px]">{detail}</p>
        <Segments colors={segments} className="md:max-w-[460px]" />
        {r.donors[0] && r.status !== "completed" && (
          <ButtonLink href="/request/track" variant="light" size="custom" className="h-16 text-[19px] md:h-[68px] md:self-start md:px-[34px]">
            See when {r.donors[0].firstName} arrives
          </ButtonLink>
        )}
        {r.status === "completed" && (
          <ButtonLink href="/home" variant="light" size="custom" className="h-16 text-[19px] md:h-[68px] md:self-start md:px-[34px]">
            Done
          </ButtonLink>
        )}
        {r.status === "searching" && (
          <>
            {data.bank.phone && (
              <CallLink
                phone={data.bank.phone}
                name="the blood bank"
                className="flex h-16 items-center justify-center gap-2.5 rounded-full bg-panel text-[17px] font-semibold text-white md:h-[68px] md:gap-3 md:self-start md:px-8 md:text-[18px]"
              >
                <PhoneIcon size={22} className="size-5 md:size-[22px]" />
                Call the blood bank
              </CallLink>
            )}
            <CancelRequest variant="light" />
          </>
        )}
      </div>

      <div aria-hidden="true" className="relative hidden min-h-[740px] flex-[1_1_560px] md:block">
        <div className="absolute top-1/2 left-1/2">
          <Radar layout="web" asked={r.asked} round={r.round} found={found} />
        </div>
      </div>
    </PageShell>
  );
}
