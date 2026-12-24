"use client";

import { useState, type ReactNode } from "react";
import { Button, ButtonLink, buttonClasses } from "@/components/Button";
import { DirectionsIcon, IdCardIcon, PinIcon, ShieldCheckIcon } from "@/components/icons";
import { FormError } from "@/components/portal/Field";
import { Loading } from "@/components/Loading";
import { api, errorText } from "@/lib/api";
import { useHome } from "@/lib/app";
import { showGroup } from "@/lib/blood";
import { clockTime, firstName } from "@/lib/text";

const QUIET_BUTTON = "h-12 text-[16px] font-semibold md:h-[50px] md:text-[17px]";

export function AlertAnswer() {
  const { data, error: loadError, mutate } = useHome();
  // Jis alert ko mana kiya us ki id: naya alert aaye to ye screen khud badal jaye.
  const [declined, setDeclined] = useState<string | null>(null);
  const [busy, setBusy] = useState<"yes" | "no" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const a = data?.alert;

  async function answer(id: string, coming: boolean) {
    setBusy(coming ? "yes" : "no");
    setError(null);
    try {
      await api(`/app/alerts/${id}`, { method: "POST", body: { coming } });
      setDeclined(coming ? null : id);
    } catch (e) {
      setError(errorText(e));
    } finally {
      await mutate().catch(() => {});
      setBusy(null);
    }
  }

  if (!data) return <Loading label="Opening your alerts" error={loadError} onRetry={mutate} />;

  if (a && a.status !== "sent") {
    const thanks = `Thank you, ${firstName(data.donor?.name ?? "")}.`;
    return (
      <AnswerCard title={a.status === "arrived" ? `${thanks} You are here.` : `${thanks} Be there by ${a.arriveBy ? clockTime(a.arriveBy) : "soon"}.`}>
        <p className="text-[17px] md:text-[20px]">{a.hospital.name}</p>
        <ul className="flex flex-col text-[16px] md:text-[19px]">
          <Step icon={<PinIcon size={26} className="size-[22px] md:size-[26px]" />}>Blood bank counter</Step>
          <Step icon={<IdCardIcon size={26} className="size-[22px] md:size-[26px]" />}>Bring your CNIC</Step>
          <Step icon={<ShieldCheckIcon size={26} className="size-[22px] md:size-[26px]" />}>Staff will do a quick health check</Step>
        </ul>
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${a.hospital.latitude},${a.hospital.longitude}`}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClasses("primary", "custom", "h-16 text-[18px] md:h-[72px] md:text-[20px]")}
        >
          <DirectionsIcon size={22} className="size-5 md:size-[22px]" />
          Get directions
        </a>
        {a.status === "accepted" && (
          <Button type="button" variant="light" size="custom" onClick={() => answer(a.id, false)} loading={busy !== null} loadingText="Telling them" className={QUIET_BUTTON}>
            I can&apos;t make it anymore
          </Button>
        )}
        <FormError>{error}</FormError>
      </AnswerCard>
    );
  }

  if (!a && declined) {
    return (
      <AnswerCard title="That's okay. We're asking someone else.">
        <p className="text-[17px] leading-[1.45] text-muted md:text-[20px]">Telling us quickly helps the patient.</p>
        <ButtonLink href="/home" variant="dark" size="custom" className="h-[60px] text-[17px] md:h-[72px] md:text-[20px]">
          Done
        </ButtonLink>
        <Button type="button" variant="light" size="custom" onClick={() => answer(declined, true)} loading={busy !== null} loadingText="Checking" className={QUIET_BUTTON}>
          I changed my mind
        </Button>
        <FormError>{error}</FormError>
      </AnswerCard>
    );
  }

  if (!a) {
    return (
      <AnswerCard title={data.donor ? "Nothing for you right now." : "Alerts are for donors."}>
        <p className="text-[17px] leading-[1.45] text-muted md:text-[20px]">
          {error ?? (data.donor ? `When ${showGroup(data.donor.bloodGroup)} is needed near you and you can give, it shows here.` : "Join as a donor and we will ask you when your group is needed near you.")}
        </p>
        <ButtonLink href={data.donor ? "/home" : "/join"} variant="dark" size="custom" className="h-[60px] text-[17px] md:h-[72px] md:text-[20px]">
          {data.donor ? "Go to Home" : "Become a donor"}
        </ButtonLink>
      </AnswerCard>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-3.5 px-1 md:gap-[34px] md:px-0">
        <span className="hidden items-center gap-2.5 text-[18px] font-semibold md:flex">
          <ShieldCheckIcon size={24} />
          {data.bank.senderName}
        </span>
        <span className="numeral text-[124px] tracking-[-0.07em] md:text-[clamp(150px,19vw,270px)] md:leading-[0.8]">{showGroup(a.bloodGroup)}</span>
        <h1 className="text-[42px] leading-[1.04] font-medium tracking-[-0.055em] md:max-w-[720px] md:text-[clamp(40px,5.4vw,78px)] md:leading-[0.98] md:tracking-[-0.06em]">
          {a.urgency === "now" ? "Someone nearby needs you now." : "Someone nearby needs you."}
        </h1>
        <p className="text-[18px] leading-[1.45] md:text-[23px] md:leading-[1.4]">
          {a.hospital.name}
          {a.distanceKm !== null && (
            <>
              <br />
              {a.distanceKm} km, about {a.etaMinutes} minutes
            </>
          )}
        </p>
      </div>
      <div className="flex flex-col gap-2.5 md:flex-row md:flex-wrap md:gap-3.5">
        <Button
          type="button"
          variant="light"
          size="custom"
          onClick={() => answer(a.id, true)}
          loading={busy === "yes"}
          loadingText="Telling them"
          disabled={busy !== null}
          className="h-[76px] text-[22px] md:h-[84px] md:px-[54px] md:text-[26px]"
        >
          I&apos;m coming
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="custom"
          onClick={() => answer(a.id, false)}
          loading={busy === "no"}
          disabled={busy !== null}
          className="h-[58px] text-[17px] md:h-[84px] md:px-10 md:text-[20px]"
        >
          Not this time
        </Button>
      </div>
      {error && <p role="alert" className="text-[17px] font-semibold">{error}</p>}
    </>
  );
}

function AnswerCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section
      aria-live="polite"
      className="flex flex-col gap-5 rounded-[36px] bg-white px-[22px] pt-[26px] pb-5 text-ink md:w-[min(620px,100%)] md:gap-[26px] md:rounded-card-lg md:px-[34px] md:pt-[38px] md:pb-7"
    >
      <h1 className="text-[42px] leading-[1.04] font-medium tracking-[-0.055em] md:text-[58px] md:leading-[0.98] md:tracking-[-0.06em]">{title}</h1>
      {children}
    </section>
  );
}

function Step({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3.5 border-t border-line py-3.5 md:gap-[18px] md:py-[18px]">
      {icon}
      {children}
    </li>
  );
}
