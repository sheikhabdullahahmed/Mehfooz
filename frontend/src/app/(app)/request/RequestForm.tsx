"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BackLink } from "@/components/BackLink";
import { Button, ButtonLink } from "@/components/Button";
import { Cell } from "@/components/Cell";
import { Loading } from "@/components/Loading";
import { PageShell } from "@/components/PageShell";
import { FormError } from "@/components/portal/Field";
import { useSubmit } from "@/components/portal/useSubmit";
import { EMPTY_DRAFT, missing, requestBody, RequestFields, type Hospital, type RequestDraft } from "@/components/RequestFields";
import type { Urgency } from "@/config/client";
import { api, openFresh, useApi } from "@/lib/api";
import { useFamilyRequest, useHome, type AppHome } from "@/lib/app";

type Info = { hospitals: Hospital[]; donorsPerRound: Partial<Record<Urgency, number>> };

// Login se pehle bhara hua form: phone ka code lene jayein to wapas aane par likha hua mile.
const DRAFT_KEY = "request-draft";
function savedDraft(name: string): RequestDraft {
  const empty = { ...EMPTY_DRAFT, name };
  try {
    return { ...empty, ...JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "{}") };
  } catch {
    return empty;
  }
}

// Family ki request. Phone number login (OTP) se aata hai, form mein nahi poocha jata.
export function RequestForm() {
  const info = useApi<Info>("/app/info");
  const home = useHome();
  const failed = info.error ? info : home;

  return (
    <PageShell
      active="request"
      bottomNav={false}
      appHeader={
        <header className="flex items-center justify-between px-[18px] pt-5 pb-1.5 md:hidden">
          <BackLink href="/home" />
        </header>
      }
      mainClassName="flex flex-1 flex-col md:flex-row md:flex-wrap md:gap-[18px]"
    >
      {info.data && home.data ? <Form info={info.data} home={home.data} onSent={() => home.mutate()} /> : <Loading label="Opening the form" error={failed.error} onRetry={() => failed.mutate()} />}
    </PageShell>
  );
}

function Form({ info, home, onSent }: { info: Info; home: AppHome; onSent: () => Promise<unknown> }) {
  const router = useRouter();
  const [draft, setDraft] = useState(() => savedDraft(home.donor?.name ?? ""));
  const [problem, setProblem] = useState<string | null>(null);
  const family = useFamilyRequest(home.signedIn);
  const perRound = info.donorsPerRound[draft.urgency];
  const running = home.request && home.request.status !== "completed" ? home.request : null;

  const { onSubmit, busy, error } = useSubmit(async () => {
    const wrong = missing(draft);
    setProblem(wrong);
    if (wrong) return;
    if (!home.signedIn) {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      return openFresh("/join?next=/request");
    }
    await api("/app/request", { method: "POST", body: requestBody(draft) });
    sessionStorage.removeItem(DRAFT_KEY);
    await Promise.all([family.mutate(), onSent()]);
    // Next ye page chhupa kar zinda rakhta hai: agli dafa form khaali mile.
    setDraft({ ...EMPTY_DRAFT, name: draft.name });
    router.push("/request/search");
  });

  return (
    <>
      <section className="relative flex h-[194px] shrink-0 items-center justify-center pt-2 md:h-auto md:min-h-[420px] md:flex-[1_1_460px] md:flex-col md:items-start md:justify-between md:overflow-hidden md:rounded-card-lg md:bg-ink md:p-9 md:text-white">
        <span aria-hidden="true" className="contents">
          <span className="glow absolute top-[54%] left-1/2 -m-[350px] hidden size-[700px] md:block" />
          <span className="absolute top-[101px] left-1/2 -m-[98px] md:top-[55%] md:-m-[240px]">
            <span className="block md:animate-bob">
              <Cell kind={3} size={480} className="size-[196px] md:size-[480px]" />
            </span>
          </span>
        </span>
        <h1 className="sr-only font-medium md:not-sr-only md:relative md:text-[clamp(40px,5.4vw,78px)] md:leading-[0.98] md:tracking-[-0.06em]">
          Who needs
          <br />
          blood?
        </h1>
        <span
          aria-live="polite"
          className="numeral relative text-[84px] text-white [text-shadow:0_4px_22px_rgba(90,8,2,0.65)] md:absolute md:inset-x-0 md:top-[55%] md:-mt-[88px] md:text-center md:text-[190px] md:[text-shadow:0_6px_40px_rgba(90,8,2,0.7)]"
        >
          {draft.group ?? "?"}
        </span>
        <span className="relative hidden text-[17px] leading-[1.45] text-on-ink md:block">{perRound && `We ask the ${perRound} closest donors first.`}</span>
      </section>

      <form
        onSubmit={onSubmit}
        className="flex flex-1 flex-col gap-3.5 px-[18px] pt-3.5 pb-5 md:flex-[1_1_520px] md:gap-[22px] md:rounded-card-lg md:bg-white md:p-8"
      >
        <h2 className="hidden text-[28px] leading-[1.04] font-medium tracking-[-0.04em] md:block">Blood group</h2>
        <RequestFields draft={draft} onChange={(changes) => {
            setProblem(null);
            setDraft((d) => ({ ...d, ...changes }));
          }} hospitals={info.hospitals} />
        <FormError>{problem ?? error}</FormError>
        {running ? (
          <div className="mt-auto flex flex-col gap-3">
            <p className="text-[16px] text-muted">You already have a request running at {running.hospital}.</p>
            <ButtonLink href={running.status === "searching" ? "/request/search" : "/request/track"} size="custom" className="h-16 text-[19px] md:h-[76px] md:text-[22px]">
              See your request
            </ButtonLink>
          </div>
        ) : (
          <div className="mt-auto flex flex-col gap-2.5">
            <Button type="submit" size="custom" loading={busy} loadingText="Sending" className="h-16 shrink-0 text-[19px] md:h-[76px] md:text-[22px]">
              Find a donor
            </Button>
            {!home.signedIn && <p className="text-center text-[14px] text-muted">Next, we check your phone number with a code.</p>}
          </div>
        )}
      </form>
    </>
  );
}
