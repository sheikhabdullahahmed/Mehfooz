"use client";

import Link from "next/link";
import { buttonClasses } from "@/components/Button";
import { Cell } from "@/components/Cell";
import { ConsoleTitle } from "@/components/ConsoleShell";
import { ArrowUpRightIcon, PhoneIcon, PlusIcon, UserIcon } from "@/components/icons";
import { Loading } from "@/components/Loading";
import { Initials } from "@/components/portal/Initials";
import { useStaff } from "@/components/portal/StaffProvider";
import { useApi } from "@/lib/api";
import { showGroup } from "@/lib/blood";
import { LIVE, type OpenRequest, type OverviewData } from "@/lib/console";
import { dayGreeting, firstName, minutesSince, plural } from "@/lib/text";

const HEADING = "text-[24px] font-medium leading-[1.04] tracking-[-0.04em]";
const MAX_ROUNDS = 3;
const BAR_MAX_PX = 150;
// "Reaching now" ke nishan: jitne donors, utne (zyada se zyada 5).
const SPOTS = ["-mt-32 ml-[62px]", "-mt-[92px] -ml-[148px]", "mt-[60px] -ml-[118px]", "mt-12 ml-[90px]", "-mt-5 ml-32"];

export function Overview() {
  const { name } = useStaff();
  const { data, error, mutate } = useApi<OverviewData>("/console/overview", LIVE);
  if (!data) return <Loading label="Opening your overview" error={error} onRetry={mutate} />;
  const waiting = data.requests.filter((r) => r.needsStaff);
  const running = data.requests.filter((r) => !r.needsStaff);

  return (
    <>
      <ConsoleTitle title={`${dayGreeting()}, ${firstName(name)}.`} detail={summary(running.length, waiting.length)}>
        <Link href="/requests/new" className={buttonClasses("dark", "custom", "h-14 px-[26px] text-[16px]")}>
          <PlusIcon size={20} />
          New request
        </Link>
      </ConsoleTitle>
      <div className="flex flex-wrap gap-[18px]">
        <NeedsYou requests={waiting} />
        <RunningAlone requests={running} />
        <ReachingNow donors={data.reaching} />
      </div>
      <div className="flex flex-wrap gap-[18px]">
        <TimeToFind weeks={data.weeks} />
        <OnTheWay donors={data.onTheWay} />
        <LowOnDonors lowest={data.lowest} total={data.donors} />
      </div>
    </>
  );
}

function summary(running: number, waiting: number): string {
  if (!running && !waiting) return "No requests right now.";
  const alone = running ? `${plural(running, "request")} running.` : "";
  const calls = waiting ? `${waiting} ${waiting === 1 ? "needs" : "need"} you.` : "";
  return `${alone} ${calls}`.trim();
}

// Sab se ahem card: jahan system ko donor nahi mila aur staff ko khud call karni hai.
function NeedsYou({ requests }: { requests: OpenRequest[] }) {
  const n = requests[0];
  if (!n) {
    return (
      <section className="flex min-h-[372px] flex-[1_1_290px] flex-col justify-between gap-5 rounded-card bg-success-soft p-6 text-success">
        <h2 className="text-[15px] font-semibold">Needs you</h2>
        <span className={HEADING}>Nothing. No request is waiting for a call from you.</span>
      </section>
    );
  }
  return (
    <section className="relative flex min-h-[372px] flex-[1_1_290px] flex-col justify-between gap-5 overflow-hidden rounded-card bg-accent p-6 text-on-accent">
      <Cell kind={1} size={230} className="absolute -top-[50px] -right-[62px]" />
      <div className="relative flex flex-col gap-3.5">
        <h2 className="text-[15px] font-semibold">Needs you</h2>
        <span className="numeral text-[92px]">{showGroup(n.bloodGroup)}</span>
        <span className="text-[17px] leading-[1.4]">
          {n.hospital}, {plural(n.units, "unit")}.
          <br />
          {n.asked ? `${plural(n.asked, "donor")} asked, no one is coming yet.` : "No donor in your list matches."}
        </span>
      </div>
      <div className="relative flex items-center justify-between gap-3">
        <span className="text-[15px]">{requests.length > 1 && `and ${requests.length - 1} more`}</span>
        <Link href={`/donors?request=${n.id}`} className={buttonClasses("light", "custom", "h-[50px] gap-[9px]! px-5 text-[15px]")}>
          <PhoneIcon size={18} />
          Start calling
        </Link>
      </div>
    </section>
  );
}

function RunningAlone({ requests }: { requests: OpenRequest[] }) {
  return (
    <section className="flex min-w-0 flex-[2_1_460px] flex-col rounded-card bg-white p-[22px] max-md:basis-full">
      <div className="flex items-center justify-between pb-3.5">
        <h2 className={HEADING}>Running on their own</h2>
        {requests.length > 0 && <span className="text-[14px] text-muted">Rounds asked</span>}
      </div>
      {requests.slice(0, 6).map((r) => (
        <RunningRow key={r.id} request={r} />
      ))}
      {!requests.length && <p className="border-t border-line pt-4 text-[16px] text-muted">Nothing is running. New requests show up here by themselves.</p>}
      {requests.length > 6 && (
        <Link href="/map" className="border-t border-line pt-3.5 text-[15px] font-semibold">
          See all {requests.length}
        </Link>
      )}
    </section>
  );
}

function RunningRow({ request: r }: { request: OpenRequest }) {
  const name = r.donor ? firstName(r.donor) : "The donor";
  const done = r.status === "searching" ? "bg-accent" : "bg-success-mid";
  const minutes = minutesSince(r.startedAt);
  let detail = `${plural(r.asked, "donor")} asked`;
  if (r.status === "found") detail = `${name} is on the way`;
  if (r.status === "arrived") detail = `${name} has arrived`;
  return (
    <Link href={`/map?request=${r.id}`} className="flex items-center gap-4 border-t border-line py-[13px]">
      <span className="numeral w-[54px] text-[25px]">{showGroup(r.bloodGroup)}</span>
      <span className="flex flex-[1_1_130px] flex-col gap-1">
        <b className="text-[16px] font-semibold">{r.hospital}</b>
        <span className="text-[14px] text-muted">{detail}</span>
      </span>
      <span role="img" aria-label={plural(r.round, "round")} className="flex gap-1">
        {Array.from({ length: MAX_ROUNDS }, (_, i) => (
          <span key={i} className={`h-2 w-6 rounded-full max-md:w-3 ${i < r.round ? done : "bg-outline"}`} />
        ))}
      </span>
      <span className="min-w-[54px] text-right text-[15px] font-semibold">{r.status === "arrived" ? "Here" : minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h`}</span>
    </Link>
  );
}

function ReachingNow({ donors }: { donors: number }) {
  return (
    <section className="relative flex min-h-[372px] min-w-0 flex-[1_1_300px] flex-col justify-between overflow-hidden rounded-card bg-ink p-[22px] text-white">
      <div aria-hidden="true" className="absolute top-[45%] left-1/2">
        <span className="absolute -m-[190px] size-[380px] rounded-full border border-[#343431]" />
        <span className="absolute -m-[125px] size-[250px] rounded-full border border-[#4C4C47]" />
        <span className="absolute -m-[65px] size-[130px] animate-ping-soft rounded-full bg-accent opacity-[0.16]" />
        <Cell kind={1} size={104} className="absolute -m-[52px]" />
        {SPOTS.slice(0, donors).map((spot) => (
          <span key={spot} className={`absolute flex size-11 items-center justify-center rounded-full bg-panel text-on-ink-soft ${spot}`}>
            <UserIcon size={19} />
          </span>
        ))}
      </div>
      <h2 className={`${HEADING} relative`}>Reaching now</h2>
      <div className="relative flex items-end justify-between">
        <span className="flex flex-col gap-1.5">
          <span className="numeral text-[54px]">{donors}</span>
          <span className="text-[14px] text-on-ink-muted">{donors === 1 ? "donor has" : "donors have"} not answered yet</span>
        </span>
        <Link href="/map" aria-label="Open live map" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-ink">
          <ArrowUpRightIcon size={20} />
        </Link>
      </div>
    </section>
  );
}

function TimeToFind({ weeks }: { weeks: (number | null)[] }) {
  const known = weeks.flatMap((minutes, i) => (minutes === null ? [] : [{ minutes, weeksAgo: weeks.length - 1 - i }]));
  const first = known[0];
  const last = known[known.length - 1];
  const max = Math.max(...known.map((w) => w.minutes), 1);
  const when = last?.weeksAgo ? `${plural(last.weeksAgo, "week")} ago` : "this week";
  return (
    <section className="flex min-h-[290px] min-w-0 flex-[2_1_420px] gap-7 rounded-card bg-white p-[22px] max-md:basis-full max-md:flex-col">
      <div className="flex flex-[0_0_170px] flex-col justify-between max-md:flex-none max-md:gap-6">
        <h2 className={`${HEADING} leading-[1.12]!`}>Time to find a donor</h2>
        <span className="flex flex-col gap-2">
          <span className="numeral text-[72px]">
            {last ? last.minutes : "–"}
            {last && <span className="ml-2 text-[26px] tracking-[-0.02em]">min</span>}
          </span>
          <span className="text-[14px] leading-[1.4] text-muted">
            {!last ? "Shows after your first donor is found." : first === last ? `Average, ${when}` : `Average, ${when}. It was ${first.minutes} min ${plural(first.weeksAgo, "week")} ago.`}
          </span>
        </span>
      </div>
      <div
        role="img"
        aria-label={`Minutes to find a donor over ${weeks.length} weeks: ${weeks.map((m) => m ?? "none").join(", ")}`}
        className="flex min-h-[150px] flex-1 items-end gap-2"
      >
        {weeks.map((minutes, i) => (
          <span
            key={i}
            className={`flex-1 rounded-full ${
              i === weeks.length - 1
                ? "bg-accent"
                : i % 2 === 0
                  ? "bg-[#D8D9D4]"
                  : "bg-[repeating-linear-gradient(135deg,var(--color-track)_0_3px,var(--color-line)_3px_7px)]"
            }`}
            style={{ height: minutes === null ? 6 : Math.max(18, (minutes / max) * BAR_MAX_PX) }}
          />
        ))}
      </div>
    </section>
  );
}

function OnTheWay({ donors }: { donors: OverviewData["onTheWay"] }) {
  return (
    <section className="flex min-w-0 flex-[1_1_290px] flex-col rounded-card bg-white p-[22px]">
      <h2 className={`${HEADING} pb-3.5`}>On the way</h2>
      <ul>
        {donors.map((d) => (
          <li key={d.id} className="flex items-center gap-3 border-t border-line py-[11px]">
            <Initials name={d.name} size={44} />
            <span className="flex flex-1 flex-col gap-[3px]">
              <b className="text-[15px] font-semibold">{d.name}</b>
              <span className="text-[14px] text-muted">{d.hospital}, {showGroup(d.bloodGroup)}</span>
            </span>
            <span className="numeral text-[20px]">{d.minutesLeft} min</span>
          </li>
        ))}
      </ul>
      {!donors.length && <p className="border-t border-line pt-4 text-[16px] text-muted">No donor is on the way right now.</p>}
    </section>
  );
}

function LowOnDonors({ lowest, total }: { lowest: OverviewData["lowest"]; total: number }) {
  return (
    <section className="relative flex min-h-[290px] flex-[1_1_290px] flex-col justify-between overflow-hidden rounded-card bg-blush p-6">
      <Cell kind={2} size={190} className="absolute -top-[26px] -right-[30px]" />
      <h2 className={`${HEADING} relative max-w-[130px] leading-[1.12]!`}>{total ? `Low on ${showGroup(lowest.group)} donors` : "Add your first donors"}</h2>
      <div className="relative flex flex-col gap-3.5">
        <span className="text-[16px] leading-[1.45]">
          {total ? `${lowest.donors ? `Only ${lowest.donors}` : "None"} in your list of ${total}.` : "We can only ask people who are in your list."}
        </span>
        <Link href="/donors?add=1" className={buttonClasses("dark", "custom", "h-[50px] text-[15px]")}>
          Add a donor
        </Link>
      </div>
    </section>
  );
}
