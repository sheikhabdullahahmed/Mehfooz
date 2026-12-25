"use client";

import { useMemo } from "react";
import { CallLink } from "@/components/CallLink";
import { BackLink } from "@/components/BackLink";
import { ButtonLink, buttonClasses } from "@/components/Button";
import { CancelRequest } from "@/components/CancelRequest";
import { PhoneIcon } from "@/components/icons";
import { Loading } from "@/components/Loading";
import { PageShell } from "@/components/PageShell";
import { Initials } from "@/components/portal/Initials";
import { RealMap, type MapPadding } from "@/components/RealMap";
import { useFamilyRequest, type FamilyRequest } from "@/lib/app";
import { showGroup } from "@/lib/blood";
import type { LngLat } from "@/lib/geo";
import { clock } from "@/lib/text";

// Card phone par map ke neeche hai aur bari screen par baein taraf.
function mapPadding(width: number): MapPadding {
  return width < 768 ? { top: 90, bottom: 160, left: 50, right: 60 } : { top: 90, bottom: 80, left: Math.min(560, width * 0.6), right: 90 };
}

export function TrackScreen() {
  const { data, error, mutate } = useFamilyRequest();
  const request = data?.request;
  if (data && request?.donors.length) return <Track request={request} phone={data.bank.phone} />;
  return (
    <PageShell active="request" bottomNav={false} appHeader={null}>
      {data ? (
        <section className="flex flex-1 flex-col items-start justify-end gap-6 p-4">
          <h1 className="text-[46px] leading-[1.04] font-medium tracking-[-0.055em] md:text-[78px]">
            {request ? "We are asking the next donors." : "No request running."}
          </h1>
          <ButtonLink href={request ? "/request/search" : "/request"} size="lg">{request ? "See the search" : "Request blood"}</ButtonLink>
        </section>
      ) : (
        <Loading label="Opening your request" error={error} onRetry={mutate} />
      )}
    </PageShell>
  );
}

// Family ko donor ka phone number kabhi nahi dikhana: call hamesha blood bank ko jati hai.
function Track({ request, phone }: { request: FamilyRequest; phone: string | null }) {
  // Pehle wo jo abhi raaste mein hai, sab pohanch gaye hon to pehla.
  const donor = request.donors.find((d) => !d.arrived) ?? request.donors[0];
  const others = request.donors.length - 1;
  const { latitude, longitude, minutesLeft, arrived } = donor;
  const { latitude: hospitalLat, longitude: hospitalLng } = request.hospital;
  const center = useMemo<LngLat>(() => [hospitalLng, hospitalLat], [hospitalLng, hospitalLat]);
  const route = useMemo<LngLat[] | undefined>(
    () => (latitude === null || longitude === null ? undefined : [[longitude, latitude], center]),
    [latitude, longitude, center],
  );
  const done = request.status === "completed";

  let title = `${donor.firstName} is on the way`;
  if (done) title = "The donation is complete";
  else if (arrived) title = `${donor.firstName} is at the hospital`;

  return (
    <PageShell
      active="request"
      bottomNav={false}
      appHeader={null}
      mainClassName="relative flex flex-1 flex-col justify-end px-3 pt-[300px] pb-3 md:min-h-[760px] md:overflow-hidden md:rounded-card-lg md:bg-map md:p-[22px]"
    >
      <RealMap
        label="Map of where the donor is coming from"
        className="absolute inset-x-0 top-0 h-[440px] overflow-hidden md:h-full"
        center={center}
        route={route}
        progress={donor.progress}
        mover={
          <span className="block rounded-full bg-accent p-1 shadow-[0_12px_28px_rgba(0,0,0,0.28)]">
            <Initials name={donor.firstName} size={56} className="border-[3px] border-white bg-white text-ink" />
          </span>
        }
        viewKm={6}
        padding={mapPadding}
      />
      <BackLink href="/home" label="Home" className="absolute top-5 left-[18px]" />

      <section className="relative flex flex-col gap-5 rounded-[36px] bg-white px-[22px] pt-6 pb-5 md:w-[min(480px,100%)] md:gap-[26px] md:rounded-card-lg md:px-8 md:pt-[34px] md:pb-7">
        <div className="flex items-end justify-between">
          <h1 className="numeral text-[84px] md:text-[136px]">
            {done ? "Done" : arrived ? "Here" : minutesLeft}
            {!arrived && !done && <span className="ml-2.5 text-[30px] tracking-[-0.02em] md:ml-3 md:text-[40px]">min</span>}
          </h1>
          {!arrived && <span className="pb-2 text-[16px] font-semibold md:pb-3 md:text-[20px]">about {clock(minutesLeft)}</span>}
        </div>
        <span aria-hidden="true" className="h-3 overflow-hidden rounded-full bg-chip md:h-4">
          <span className="block h-full rounded-full bg-accent transition-[width] duration-1000" style={{ width: `${Math.max(donor.progress, 0.04) * 100}%` }} />
        </span>
        <div aria-live="polite" className="flex items-center gap-3.5 md:gap-[18px]">
          <Initials name={donor.firstName} size={76} className="bg-chip text-ink max-md:size-[58px]!" />
          <span className="flex flex-1 flex-col gap-[3px] md:gap-[5px]">
            <b className="text-[18px] font-semibold md:text-[23px] md:tracking-[-0.02em]">{title}</b>
            <span className="text-[15px] text-muted md:text-[17px]">
              {showGroup(request.bloodGroup)} donor{donor.distanceKm !== null && `, about ${donor.distanceKm} km`}
              {others > 0 && `, and ${others} more`}
            </span>
          </span>
        </div>
        {request.status === "searching" && (
          <ButtonLink href="/request/search" variant="chip">Still asking for {request.units - request.donors.length} more</ButtonLink>
        )}
        <p className="rounded-[22px] bg-tile px-[17px] py-[15px] text-[15px] leading-[1.45] md:rounded-[26px] md:px-[22px] md:py-5 md:text-[17px]">
          {arrived ? "" : `The time is an estimate. If ${donor.firstName} can't make it, we ask the next donor right away. `}
          The blood is tested before it is used.
        </p>
        {phone && (
          <CallLink phone={phone} name="the blood bank" className={buttonClasses("dark", "custom", "h-[60px] text-[17px] md:h-[68px] md:text-[19px]")}>
            <PhoneIcon size={22} className="size-5 md:size-[22px]" />
            Call the blood bank
          </CallLink>
        )}
        {!arrived && !done && <CancelRequest variant="chip" />}
      </section>
    </PageShell>
  );
}
