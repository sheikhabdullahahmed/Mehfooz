"use client";

import { useEffect, useState } from "react";
import { Button, ButtonLink } from "@/components/Button";
import { Cell } from "@/components/Cell";
import { Spinner } from "@/components/Spinner";
import { Initials } from "@/components/portal/Initials";
import { api, errorText, openFresh, useApi } from "@/lib/api";
import { showGroup } from "@/lib/blood";
import { APP_ME, localPhone, type AppSession, type Donor } from "@/lib/donor";
import { plural, shortDate } from "@/lib/text";
import { AlertSettings } from "./AlertSettings";

const HEADING = "font-medium leading-[1.04] tracking-[-0.04em]";

// Donor ki apni profile: blood group, record (kitni dafa diya, dobara kab), alerts.
export function DonorProfile() {
  const { data, error, mutate } = useApi<AppSession>(APP_ME);
  const signedOut = error?.status === 401;

  useEffect(() => {
    if (signedOut) window.location.replace("/join");
  }, [signedOut]);

  if (error && !signedOut) {
    return (
      <Notice>
        <p role="alert">{error.message}</p>
        <Button type="button" variant="dark" onClick={() => mutate()}>Try again</Button>
      </Notice>
    );
  }
  if (!data || signedOut) {
    return (
      <Notice>
        <p role="status" className="flex flex-col items-center gap-3.5 text-[15px] font-semibold text-muted">
          <Spinner size={36} className="text-ink" />
          Opening your profile
        </p>
      </Notice>
    );
  }
  if (!data.donor) return <NotADonor phone={data.phone} />;
  return <Profile donor={data.donor} phone={data.phone} onChange={() => mutate()} />;
}

function Notice({ children }: { children: React.ReactNode }) {
  return <section className="flex min-h-[60vh] flex-1 flex-col items-center justify-center gap-5 text-center text-[17px]">{children}</section>;
}

function Profile({ donor, phone, onChange }: { donor: Donor; phone: string; onChange: () => Promise<unknown> }) {
  const { record } = donor;
  return (
    <>
      <section className="relative flex h-[372px] flex-col justify-between overflow-hidden rounded-[36px] bg-ink p-5 text-white md:h-auto md:min-h-[560px] md:flex-[3_1_560px] md:gap-10 md:rounded-card-lg md:px-9 md:pt-[34px] md:pb-[38px]">
        <span aria-hidden="true" className="contents">
          <span className="glow absolute -top-5 -right-[120px] hidden size-[780px] md:block" />
          <span className="absolute top-[34px] -right-16 block md:top-[70px] md:-right-[70px] md:animate-bob">
            <Cell kind={1} size={600} className="size-[270px] md:size-[600px]" />
          </span>
        </span>
        <div className="relative flex items-center gap-3 md:gap-[18px]">
          <Initials name={donor.name} size={76} className="bg-white text-ink max-md:size-12! max-md:text-[17px]!" />
          <span className="flex flex-col gap-0.5 md:gap-[5px]">
            <b className="text-[17px] font-semibold md:text-[24px] md:tracking-[-0.02em]">{donor.name}</b>
            <span className="text-[14px] text-on-ink-muted md:text-[17px]">{donor.area ? `${donor.area}, Karachi` : localPhone(phone)}</span>
          </span>
        </div>
        <div className="relative flex flex-col gap-2.5 md:gap-[34px]">
          <span className="numeral text-[108px] tracking-[-0.07em] md:text-[clamp(150px,19vw,270px)] md:leading-[0.8]">{showGroup(donor.bloodGroup)}</span>
          <h1 className={`${HEADING} text-[28px] md:text-[clamp(36px,4vw,56px)] md:leading-[0.98] md:tracking-[-0.06em]`}>
            {plural(record.donations, "donation")}.
            <br />
            {record.callsReceived ? `${record.callsAnswered} of ${record.callsReceived} calls answered.` : "No calls yet."}
          </h1>
        </div>
      </section>

      <div className="flex flex-col gap-3 md:flex-[2_1_380px] md:gap-[18px]">
        <NextDonation donor={donor} />
        <AlertSettings donor={donor} onChange={onChange} />
        <section className="flex-1 rounded-card bg-white px-5 pt-5 pb-2 md:rounded-card-lg md:px-[30px] md:pt-7 md:pb-3">
          <h2 className={`${HEADING} pb-3 text-[21px] md:pb-5 md:text-[28px]`}>Past donations</h2>
          {record.history.length ? (
            <ul>
              {record.history.map((d) => (
                <li key={d.id} className="flex justify-between gap-3.5 border-t border-line py-[14px] text-[16px] md:py-[18px] md:text-[18px]">
                  <b className="font-semibold">{d.hospital}</b>
                  <span className="shrink-0 text-muted">{shortDate(d.donatedAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="border-t border-line py-[14px] text-[16px] text-muted md:py-[18px] md:text-[18px]">
              None yet. Your first one will show here.
            </p>
          )}
          <SignOut />
        </section>
      </div>
    </>
  );
}

// Aakhri donation ke baad kab dobara: blood bank donate se pehle khud check karta hai, ye sirf andaza hai.
function NextDonation({ donor }: { donor: Donor }) {
  const { record } = donor;
  const [title, text] = record.nextEligibleAt
    ? [`You can give again from ${shortDate(record.nextEligibleAt)}`, "Your body needs about 3 months to recover. We won't ask you before then."]
    : record.lastDonatedAt
      ? ["You can give again", `Thank you for your last donation on ${shortDate(record.lastDonatedAt)}.`]
      : ["Ready when you are", `We'll message you when ${showGroup(donor.bloodGroup)} is needed near you.`];
  return (
    <section className="flex flex-col gap-1.5 rounded-card bg-blush px-5 py-[18px] md:gap-3 md:rounded-card-lg md:p-[30px]">
      <h2 className={`${HEADING} text-[21px] md:text-[32px]`}>{title}</h2>
      <p className="text-[15px] leading-[1.45] text-blush-ink md:text-[18px]">{text}</p>
    </section>
  );
}

function SignOut() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function signOut() {
    setBusy(true);
    try {
      await api("/auth/logout", { method: "POST", body: { portal: "app" } });
      openFresh("/join");
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-col items-start gap-2 border-t border-line py-[14px] md:py-[18px]">
      <Button type="button" variant="chip" onClick={signOut} loading={busy} loadingText="Signing out">
        Sign out
      </Button>
      {error && <p role="alert" className="text-[15px] text-[#A3180D]">{error}</p>}
    </div>
  );
}

// Login hai magar donor nahi (family, ya register adhoora chhoda).
function NotADonor({ phone }: { phone: string }) {
  return (
    <section className="flex flex-1 flex-col items-start justify-end gap-5 rounded-[36px] bg-ink p-6 text-white md:min-h-[560px] md:rounded-card-lg md:p-9">
      <span className="text-[15px] text-on-ink-muted">Signed in as {localPhone(phone)}</span>
      <h1 className={`${HEADING} text-[34px] md:text-[56px] md:tracking-[-0.06em]`}>You&rsquo;re not a donor yet.</h1>
      <p className="max-w-[460px] text-[17px] leading-[1.45] text-on-ink">Join in a minute. We only message you when your blood group is needed near you.</p>
      <div className="flex flex-wrap gap-2.5">
        <ButtonLink href="/join">Become a donor</ButtonLink>
        <SignOutDark />
      </div>
    </section>
  );
}

function SignOutDark() {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      type="button"
      variant="dark"
      loading={busy}
      loadingText="Signing out"
      onClick={async () => {
        setBusy(true);
        await api("/auth/logout", { method: "POST", body: { portal: "app" } }).catch(() => null);
        openFresh("/join");
      }}
    >
      Sign out
    </Button>
  );
}
