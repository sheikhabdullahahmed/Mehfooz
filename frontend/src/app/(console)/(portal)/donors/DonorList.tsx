"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import useSWRInfinite from "swr/infinite";
import { CallLink } from "@/components/CallLink";
import { Button, buttonClasses } from "@/components/Button";
import { Cell } from "@/components/Cell";
import { ConsoleTitle } from "@/components/ConsoleShell";
import { PhoneIcon } from "@/components/icons";
import { Empty, Loading } from "@/components/Loading";
import { INPUT } from "@/components/portal/Field";
import { Initials } from "@/components/portal/Initials";
import { useStaff } from "@/components/portal/StaffProvider";
import { api, errorText, useApi, type ApiError } from "@/lib/api";
import { showGroup } from "@/lib/blood";
import { LIVE, type AskedDonor, type ListedDonor, type Outcome, type OverviewData, type RequestDetail } from "@/lib/console";
import { firstName, plural, shortDate } from "@/lib/text";
import { AddDonor } from "./AddDonor";

// Backend 40-40 donors bhejta hai, agle panne ka cursor `next` mein.
type DonorPage = { donors: ListedDonor[]; total: number; next: string | null };

// Har harf par request nahi: likhna rukne ke 300ms baad.
function useDebounced(value: string, ms = 300) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

const RESULTS: { key: Outcome; button: string }[] = [
  { key: "coming", button: "Coming" },
  { key: "cant", button: "Can't" },
  { key: "no_answer", button: "No answer" },
];

type Tag = { label: string; className: string };

function callTag(d: AskedDonor): Tag {
  if (d.status === "accepted") return { label: "Coming", className: "bg-success-soft text-success" };
  if (d.status === "arrived") return { label: "Arrived", className: "bg-success-soft text-success" };
  if (d.status === "declined") return { label: "Can't come", className: "bg-chip text-nav-muted" };
  if (d.status === "no_show") return { label: "Didn't come", className: "bg-warn-soft text-warn" };
  if (d.status === "stood_down") return { label: "Not needed", className: "bg-chip text-nav-muted" };
  return d.noAnswer ? { label: "No answer", className: "bg-warn-soft text-warn" } : { label: "To call", className: "bg-chip text-nav-muted" };
}

type Row = { donor: ListedDonor; call: AskedDonor | null };

export function DonorList() {
  const params = useSearchParams();
  const overview = useApi<OverviewData>("/console/overview", LIVE);
  const [search, setSearch] = useState("");
  const query = useDebounced(search.trim());
  const listPath = `/console/donors${query ? `?q=${encodeURIComponent(query)}` : ""}`;
  const donors = useSWRInfinite<DonorPage, ApiError>(
    (index, previous: DonorPage | null) => (index === 0 ? listPath : previous?.next ? `${listPath}${query ? "&" : "?"}after=${previous.next}` : null),
    (path: string) => api<DonorPage>(path),
    { keepPreviousData: true },
  );
  const searching = overview.data?.requests.filter((r) => r.status === "searching" && r.asked > 0) ?? [];
  // Kis request ke liye call karni hai: link wali, warna jise staff ki zaroorat hai.
  const requestId = params.get("request") ?? (searching.find((r) => r.needsStaff) ?? searching[0])?.id ?? null;
  const request = useApi<RequestDetail>(requestId && `/console/requests/${requestId}`, LIVE);
  // Call list ke donors kisi bhi panne par ho sakte hain: un ko id se alag mangwate hain.
  const callIds = request.data?.donors.map((d) => d.id).sort().join(",");
  const called = useApi<DonorPage>(callIds ? `/console/donors?ids=${callIds}` : null, LIVE);

  const [picked, setPicked] = useState<boolean | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [adding, setAdding] = useState(params.get("add") !== null);
  const [busy, setBusy] = useState<Outcome | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!donors.data || !overview.data || (requestId && !request.data) || (callIds && !called.data)) {
    const failed = donors.error ? donors : overview.error ? overview : called.error ? called : request;
    return <Loading label="Opening your donors" error={failed.error} onRetry={() => failed.mutate()} />;
  }

  const r = request.data;
  const calledDonors = called.data?.donors ?? [];
  const callList: Row[] = (r?.donors ?? [])
    .flatMap((call) => {
      const donor = calledDonors.find((d) => d.id === call.id);
      return donor ? [{ donor, call }] : [];
    })
    .sort((a, b) => (a.call.distanceKm ?? 99) - (b.call.distanceKm ?? 99));
  const showAll = picked ?? !r;
  const total = donors.data[0]?.total ?? 0;
  const hasMore = donors.data[donors.data.length - 1]?.next != null;
  const loadingMore = donors.isLoading || (donors.size > 0 && donors.data[donors.size - 1] === undefined);
  const all: Row[] = donors.data
    .flatMap((page) => page.donors)
    .map((donor) => ({ donor, call: callList.find((c) => c.donor.id === donor.id)?.call ?? null }));
  const rows = showAll ? all : callList;
  const selected = rows.find((row) => row.donor.id === selectedId) ?? rows[0];
  const left = callList.filter((c) => c.call?.status === "sent" && !c.call.noAnswer).length;
  const coming = callList.find((c) => c.call?.status === "accepted" || c.call?.status === "arrived");

  let detail = query ? `${plural(total, "donor")} found` : `${plural(total, "donor")} in your list`;
  if (!showAll && r) {
    detail = left ? `${left} ${left === 1 ? "person" : "people"} left, closest first` : "No one left to call";
    if (coming) detail = r.status === "searching" ? `${firstName(coming.donor.name)} is coming. More are needed.` : `${firstName(coming.donor.name)} is coming. You can stop.`;
  }

  // Jawab save hone ke baad agla donor khud khul jata hai, siwaye jab koi aa raha ho.
  async function mark(outcome: Outcome) {
    if (!r || !selected) return;
    setBusy(outcome);
    setError(null);
    try {
      await api(`/console/requests/${r.id}/donors/${selected.donor.id}`, { method: "POST", body: { outcome } });
      const next = callList.slice(callList.indexOf(selected) + 1).find((c) => c.call?.status === "sent");
      if (outcome !== "coming" && next && !showAll) setSelectedId(next.donor.id);
      await Promise.all([request.mutate(), overview.mutate(), donors.mutate(), called.mutate()]);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <ConsoleTitle title={!showAll && r ? `Call for ${showGroup(r.bloodGroup)}` : "Your donors"} detail={detail}>
        <div className="flex flex-wrap items-center gap-2.5">
          {r && (
            <div role="group" aria-label="Show" className="flex gap-1 rounded-full bg-white p-[5px]">
              {[false, true].map((value) => (
                <button
                  key={String(value)}
                  type="button"
                  aria-pressed={showAll === value}
                  onClick={() => setPicked(value)}
                  className={`h-[46px] rounded-full px-5 text-[15px] font-semibold ${showAll === value ? "bg-ink text-white" : "text-nav-muted"}`}
                >
                  {value ? "All donors" : "Call list"}
                </button>
              ))}
            </div>
          )}
          <Button type="button" variant="dark" size="custom" className="h-14 px-[26px] text-[16px]" onClick={() => setAdding(!adding)}>
            {adding ? "Close" : "Add donor"}
          </Button>
        </div>
      </ConsoleTitle>

      {adding && <AddDonor onAdded={() => donors.mutate()} />}
      {showAll && (total > 0 || search !== "") && (
        <input
          type="search"
          aria-label="Search donors"
          placeholder="Search by name, area, group or phone"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={`${INPUT} max-w-[520px] bg-white!`}
        />
      )}

      {!selected ? (
        <Empty title={query ? "No donor matches." : "No donors yet."}>
          <p className="text-[17px] text-muted">{query ? "Try another name, area, group or phone." : "Add your first donor, or share the join link with them."}</p>
        </Empty>
      ) : (
        <div className="flex flex-wrap items-stretch gap-[18px]">
          <section aria-label="Donors" className="min-w-0 flex-[3_1_520px] self-start rounded-card bg-white p-2.5 max-md:basis-full">
            {rows.map(({ donor: d, call }) => {
              const tag: Tag = call && !showAll ? callTag(call) : d.alertsEnabled ? { label: "Alerts on", className: "bg-chip text-nav-muted" } : { label: "Paused", className: "bg-warn-soft text-warn" };
              return (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={d.id === selected.donor.id}
                  onClick={() => {
                    setSelectedId(d.id);
                    setError(null);
                  }}
                  className={`flex w-full items-center gap-4 rounded-[22px] px-4 py-[13px] text-left max-md:gap-2.5 max-md:px-2.5 ${d.id === selected.donor.id ? "bg-tile" : "bg-white"}`}
                >
                  <Initials name={d.name} size={54} />
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <b className="text-[17px] font-semibold">{d.name}</b>
                    <span className="text-[14px] text-muted">{where(d, call)}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-[13px] py-2 text-[14px] font-semibold ${tag.className}`}>{tag.label}</span>
                  <span className="numeral min-w-[58px] text-right text-[24px] max-md:min-w-[42px]">{showGroup(d.bloodGroup)}</span>
                </button>
              );
            })}
            {showAll && hasMore && (
              <Button type="button" variant="chip" className="mt-2 w-full" loading={loadingMore} loadingText="Loading" onClick={() => donors.setSize(donors.size + 1)}>
                Show more ({total - all.length})
              </Button>
            )}
          </section>
          <DonorCard key={selected.donor.id} row={selected} request={r} busy={busy} error={error} onMark={mark} />
        </div>
      )}
    </>
  );
}

function where(d: ListedDonor, call: AskedDonor | null): string {
  const area = d.area ?? "Area not known";
  return call && call.distanceKm !== null ? `${area}, about ${call.distanceKm} km away` : area;
}

type DonorCardProps = { row: Row; request: RequestDetail | undefined; busy: Outcome | null; error: string | null; onMark: (outcome: Outcome) => void };

function DonorCard({ row: { donor: d, call }, request, busy, error, onMark }: DonorCardProps) {
  const { bank } = useStaff();
  // Script aur nateeje sirf unke liye jin se is request par poocha gaya, warna ghalat group wale ko call ho sakti hai.
  const toCall = call !== null && request?.status === "searching" && call.status !== "arrived";
  return (
    <aside
      aria-label={d.name}
      className="relative flex min-w-0 flex-[2_1_380px] flex-col gap-[26px] self-start overflow-hidden rounded-card bg-ink p-[26px] text-white max-md:basis-full md:sticky md:top-[18px]"
    >
      <Cell kind={1} size={260} className="absolute -top-[60px] -right-[70px]" />
      <div className="relative flex flex-col gap-5">
        <Initials name={d.name} size={116} className="rounded-[36px]! bg-white text-ink" />
        <span className="flex flex-col gap-2">
          <h2 className="text-[38px] leading-[1.04] font-medium tracking-[-0.04em]">{d.name}</h2>
          <span className="text-[16px] text-on-ink-muted">
            {where(d, call)}
            {d.lastDonatedAt && <>. Last gave blood {shortDate(d.lastDonatedAt)}</>}
          </span>
        </span>
      </div>

      <div className="relative grid grid-cols-3 gap-2.5">
        <Stat value={showGroup(d.bloodGroup)} label="group" />
        <Stat value={String(d.donations)} label="donations" />
        <Stat value={`${d.came}/${d.asked}`} label="came when asked" />
      </div>

      {toCall && (
        <p className="relative text-[20px] leading-[1.4] tracking-[-0.02em]">
          &quot;Hello, this is {bank.senderName}. A patient at {request.hospital.name} needs {showGroup(request.bloodGroup)} blood{request.urgency === "now" ? " now" : ""}. Can you come?&quot;
        </p>
      )}

      <div className="relative flex flex-col gap-2.5">
        <CallLink phone={d.phone} name={firstName(d.name)} className={buttonClasses("primary", "custom", "h-[60px] text-[17px]")}>
          <PhoneIcon size={20} />
          Call {firstName(d.name)}
        </CallLink>
        {toCall && (
          <div role="group" aria-label="Call result" className="grid grid-cols-3 gap-2">
            {RESULTS.map((o) => (
              <Button key={o.key} type="button" size="custom" loading={busy === o.key} disabled={busy !== null} onClick={() => onMark(o.key)} className="h-[50px] bg-panel-soft! text-[14px] text-white!">
                {o.button}
              </Button>
            ))}
          </div>
        )}
        {error && <p role="alert" className="text-[15px]">{error}</p>}
      </div>
    </aside>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <span className="flex flex-col gap-2 rounded-[22px] bg-panel-soft p-4">
      <span className="numeral text-[32px]">{value}</span>
      <span className="text-[13px] text-on-ink-muted">{label}</span>
    </span>
  );
}
