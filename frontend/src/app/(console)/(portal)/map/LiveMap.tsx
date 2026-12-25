"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { CallLink } from "@/components/CallLink";
import { Button, ButtonLink, buttonClasses } from "@/components/Button";
import { Cell } from "@/components/Cell";
import { ArrowUpRightIcon, PhoneIcon } from "@/components/icons";
import { Empty, Loading } from "@/components/Loading";
import { Initials } from "@/components/portal/Initials";
import { RealMap, type MapPadding, type MapPin } from "@/components/RealMap";
import { api, errorText, useApi } from "@/lib/api";
import { showGroup } from "@/lib/blood";
import { LIVE, type AskedDonor, type Outcome, type OverviewData, type RequestDetail } from "@/lib/console";
import { offset, type LngLat } from "@/lib/geo";
import { clockTime, firstName, plural, showPhone } from "@/lib/text";

const PANEL = "relative w-full max-w-[360px] rounded-card";
const RADII = [5, 10, 15];

export function LiveMap() {
  const overview = useApi<OverviewData>("/console/overview", LIVE);
  const wanted = useSearchParams().get("request");
  const open = overview.data?.requests ?? [];
  // Link se aayi hui request mukammal ho chuki ho to bhi khulti hai.
  const id = wanted ?? open[0]?.id ?? null;
  const detail = useApi<RequestDetail>(id && `/console/requests/${id}`, LIVE);

  if (!overview.data) return <Loading label="Opening the map" error={overview.error} onRetry={overview.mutate} />;
  if (!id) {
    return (
      <Empty title="No request is running.">
        <p className="text-[17px] text-muted">When a family asks for blood, you can watch the search here.</p>
        <ButtonLink href="/requests/new" variant="dark">New request</ButtonLink>
      </Empty>
    );
  }
  return (
    <>
      {open.length > 0 && (
        <nav aria-label="Requests" className="flex gap-2 overflow-x-auto">
          {open.map((r) => (
            <Link
              key={r.id}
              href={`/map?request=${r.id}`}
              aria-current={r.id === id ? "true" : undefined}
              className={`flex h-12 shrink-0 items-center gap-2.5 rounded-full px-5 text-[15px] font-semibold ${r.id === id ? "bg-ink text-white" : "bg-white text-ink"}`}
            >
              {r.needsStaff && <span className="size-2.5 rounded-full bg-accent" title="Needs you" />}
              {showGroup(r.bloodGroup)}, {r.hospital}
            </Link>
          ))}
        </nav>
      )}
      {detail.data ? <Watch key={id} request={detail.data} onChange={() => Promise.all([detail.mutate(), overview.mutate()])} /> : <Loading label="Opening the request" error={detail.error} onRetry={detail.mutate} />}
    </>
  );
}

function headline(r: RequestDetail): { title: string; detail: string } {
  const coming = r.donors.filter((d) => d.status === "accepted" || d.status === "arrived");
  const name = coming[0] && firstName(coming[0].name);
  if (r.status === "completed") return { title: "Completed", detail: "The donation has been given." };
  if (r.status === "cancelled") return { title: "Cancelled", detail: "Everyone has been told to stand down." };
  if (r.status === "arrived") return { title: `${name} is here`, detail: "Your team takes over from here." };
  if (r.status === "found") return { title: `${name} is coming`, detail: "Everyone else has been told to stand down." };
  if (r.needsStaff) return { title: "Needs your call", detail: r.donors.length ? `${plural(r.donors.length, "donor")} asked, no one is coming yet.` : "No donor in your list matches." };
  const next = r.nextRoundAt ? ` Next round at ${clockTime(r.nextRoundAt)}.` : "";
  return { title: `${plural(r.donors.length, "donor")} asked`, detail: `Up to ${r.radiusKm} km.${next}` };
}

function Watch({ request: r, onChange }: { request: RequestDetail; onChange: () => Promise<unknown> }) {
  const { longitude: hospitalLng, latitude: hospitalLat } = r.hospital;
  const center = useMemo<LngLat>(() => [hospitalLng, hospitalLat], [hospitalLng, hospitalLat]);
  const active = r.donors.filter((d) => d.status === "accepted" || d.status === "arrived");
  const moving = active.find((d) => d.status === "accepted" && d.latitude !== null) ?? active.find((d) => d.latitude !== null);
  const from = moving && moving.longitude !== null && moving.latitude !== null ? `${moving.longitude},${moving.latitude}` : null;
  const route = useMemo<LngLat[] | undefined>(() => (from === null ? undefined : [from.split(",").map(Number) as LngLat, center]), [from, center]);
  const searching = r.status === "searching";
  const rings = useMemo(() => (searching ? RADII.filter((km) => km <= r.radiusKm) : []), [searching, r.radiusKm]);
  const { title, detail } = headline(r);
  const good = active.length > 0 || r.status === "completed";

  return (
    <div className="relative flex min-h-[735px] flex-1 flex-col gap-3.5 overflow-hidden rounded-[32px] bg-map p-[18px] max-md:pt-[340px]">
      <RealMap
        label="Live map of the search"
        className="absolute inset-0 max-md:bottom-auto max-md:h-[352px]"
        center={center}
        rings={rings}
        viewKm={r.radiusKm + 0.5}
        pins={donorPins(r, moving?.id)}
        route={route}
        progress={moving?.progress}
        mover={moving && <Initials name={moving.name} size={64} className="border-4 border-success-mid bg-white text-ink shadow-[0_8px_20px_rgba(0,0,0,0.25)]" />}
        padding={mapPadding}
      />

      <section className={`${PANEL} flex flex-col gap-[22px] overflow-hidden p-6 text-white ${good ? "bg-success" : "bg-ink"}`}>
        <Cell kind={1} size={190} className="absolute -top-[42px] -right-[46px]" />
        <span className="numeral relative text-[84px]">{showGroup(r.bloodGroup)}</span>
        <div aria-live="polite" className="relative flex flex-col gap-2">
          <h1 className="text-[32px] leading-[1.04] font-medium tracking-[-0.04em]">{title}</h1>
          <p className="text-[16px] leading-[1.4]">{detail}</p>
        </div>
        {searching && r.donors.length > 0 && (
          <Link href={`/donors?request=${r.id}`} className={buttonClasses("light", "custom", "relative h-[50px] text-[15px]")}>
            <PhoneIcon size={18} />
            Call donors
          </Link>
        )}
      </section>

      <section className={`${PANEL} bg-white px-[22px] py-5`}>
        <div className="flex items-center gap-3 pb-3.5">
          <Initials name={r.requester.name} size={44} />
          <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
            <b className="text-[16px] font-semibold">{r.requester.name}</b>
            <span className="text-[14px] text-muted">
              {r.hospital.name}, {plural(r.units, "unit")}, {r.urgency}
            </span>
          </span>
          <CallLink phone={r.requester.phone} name={r.requester.name} label={`Call ${r.requester.name}`} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-chip">
            <PhoneIcon size={18} />
          </CallLink>
        </div>
        <ol className="max-h-[260px] overflow-y-auto">
          {r.log.map((entry, i) => (
            <li key={`${entry.at}-${i}`} className="flex gap-3.5 border-t border-line py-[11px] text-[15px]">
              <span className="w-[62px] shrink-0 text-muted tabular-nums">{clockTime(entry.at)}</span>
              <span className="flex-1 leading-[1.4]">{entry.text}</span>
            </li>
          ))}
        </ol>
        {["searching", "found", "arrived"].includes(r.status) && <CancelButton id={r.id} onDone={onChange} />}
      </section>

      <DemoDonors donors={r.donors.filter((d) => d.demoLogin)} />

      {active.length > 0 && (
        <div className="relative flex w-full max-w-[360px] flex-col gap-3.5 lg:absolute lg:top-[18px] lg:right-[64px] lg:w-[300px]">
          {active.map((d) => (
            <ComingDonor key={d.id} requestId={r.id} donor={d} onDone={onChange} />
          ))}
        </div>
      )}
    </div>
  );
}

const DEMO_STATUS: Record<string, string> = {
  sent: "Asked, waiting for an answer",
  accepted: "Coming",
  arrived: "Here",
  declined: "Said no",
  no_show: "Didn't come",
  stood_down: "Not needed",
};

// Demo dikhane ke liye: is request par jin demo accounts se poocha gaya. Doosre tab mein /join khol kar
// isi naam par tap karein aur donor ki taraf se jawab dein.
function DemoDonors({ donors }: { donors: AskedDonor[] }) {
  if (!donors.length) return null;
  return (
    <section className={`${PANEL} flex flex-col gap-3 border-2 border-dashed border-line bg-white px-[22px] py-5`}>
      <span className="flex flex-col gap-[3px]">
        <b className="text-[16px] font-semibold">Demo donors on this request</b>
        <span className="text-[14px] leading-[1.4] text-muted">Open the donor app in a new tab, tap the name, and answer as that donor.</span>
      </span>
      <ul className="flex flex-col">
        {donors.map((d) => (
          <li key={d.id} className="flex items-center gap-3 border-t border-line py-2.5">
            <Initials name={d.name} size={36} />
            <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
              <b className="text-[15px] font-semibold">{d.name}</b>
              <span className="text-[13px] text-muted">
                {showPhone(d.phone)} · {d.donated ? "Blood given" : (DEMO_STATUS[d.status] ?? d.status)}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <a href="/join" target="_blank" rel="noopener" className={buttonClasses("dark", "custom", "h-[46px] text-[15px]")}>
        Open donor app
        <ArrowUpRightIcon size={18} />
      </a>
    </section>
  );
}

function ComingDonor({ requestId, donor: d, onDone }: { requestId: string; donor: AskedDonor; onDone: () => Promise<unknown> }) {
  const [busy, setBusy] = useState<Outcome | null>(null);
  const [error, setError] = useState<string | null>(null);
  async function mark(outcome: Outcome) {
    setBusy(outcome);
    setError(null);
    try {
      await api(`/console/requests/${requestId}/donors/${d.id}`, { method: "POST", body: { outcome } });
      await onDone();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(null);
    }
  }
  const button = (outcome: Outcome, label: string, variant: "primary" | "chip") => (
    <Button type="button" variant={variant} size="custom" className="h-[46px] flex-1 px-3 text-[14px]" onClick={() => mark(outcome)} loading={busy === outcome} disabled={busy !== null}>
      {label}
    </Button>
  );
  return (
    <section className="flex flex-col gap-4 rounded-card bg-white p-5 shadow-[0_20px_50px_rgba(0,0,0,0.12)]">
      <div className="flex items-center gap-3.5">
        <Initials name={d.name} size={56} />
        <span className="flex flex-col gap-1">
          <b className="text-[19px] font-semibold">{d.name}</b>
          <span className="text-[14px] text-muted">
            {d.area}
            {d.distanceKm !== null && `, about ${d.distanceKm} km`}
          </span>
        </span>
      </div>
      <span className="numeral text-[60px]">{d.donated ? "Done" : d.status === "arrived" ? "Here" : `${d.minutesLeft} min`}</span>
      {!d.donated && (
        <div className="flex gap-2">
          {d.status === "accepted" ? (
            <>
              {button("arrived", "Has arrived", "primary")}
              {button("no_show", "Didn't come", "chip")}
            </>
          ) : (
            button("donated", "Blood given", "primary")
          )}
        </div>
      )}
      <CallLink phone={d.phone} name={firstName(d.name)} className={buttonClasses("dark", "custom", "h-[46px] text-[15px]")}>
        <PhoneIcon size={18} />
        Call {firstName(d.name)}
      </CallLink>
      {error && <p role="alert" className="text-[14px] text-[#A3180D]">{error}</p>}
    </section>
  );
}

function CancelButton({ id, onDone }: { id: string; onDone: () => Promise<unknown> }) {
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function cancel() {
    if (!sure) return setSure(true);
    setBusy(true);
    try {
      await api(`/console/requests/${id}/cancel`, { method: "POST" });
      await onDone();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
      setSure(false);
    }
  }
  return (
    <div className="flex flex-col gap-2 border-t border-line pt-3.5">
      <Button type="button" variant="chip" size="custom" className="h-11 text-[14px]" loading={busy} loadingText="Cancelling" onClick={cancel} onBlur={() => setSure(false)}>
        {sure ? "Yes, cancel this request" : "Cancel request"}
      </Button>
      {error && <p role="alert" className="text-[14px] text-[#A3180D]">{error}</p>}
    </div>
  );
}

// Baein taraf panels hain (phone par map ke neeche), is liye map ka markaz unse hat kar.
function mapPadding(width: number): MapPadding {
  return width < 768 ? { top: 40, bottom: 40, left: 56, right: 56 } : { top: 60, bottom: 60, left: Math.min(420, width * 0.48), right: width < 1000 ? 60 : 380 };
}

// Jin donors se poocha gaya. Jawab ka intezar ho to accent color, baqi halke.
function donorPins(r: RequestDetail, skip: string | undefined): MapPin[] {
  return r.donors.flatMap((d) => {
    if (d.latitude === null || d.longitude === null || d.id === skip) return [];
    const waiting = d.status === "sent";
    return [{ id: d.id, at: spread([d.longitude, d.latitude], d.id), front: waiting, node: <Dot name={d.name} waiting={waiting} fresh={waiting && d.round === r.round} /> }];
  });
}

// Donor ka sirf ilaqa maloom hai: ek hi ilaqe wale ek doosre ke upar na aayein.
function spread(at: LngLat, id: string): LngLat {
  const seed = parseInt(id.replace(/-/g, "").slice(-6), 16);
  return offset(at, 0.15 + (seed % 40) / 100, seed % 360);
}

function Dot({ name, waiting, fresh }: { name: string; waiting: boolean; fresh: boolean }) {
  return (
    <span className="relative block" title={name}>
      {fresh && <span aria-hidden="true" className="absolute inset-0 animate-ping-soft rounded-full bg-accent" />}
      <Initials name={name} size={waiting ? 38 : 30} className={`relative border-[3px] shadow-[0_3px_8px_rgba(0,0,0,0.22)] ${waiting ? "border-accent bg-white text-ink" : "border-white bg-[#D5D6D0] text-nav-muted"}`} />
    </span>
  );
}
