"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BloodGroupPicker } from "@/components/BloodGroupPicker";
import { Button } from "@/components/Button";
import { IconCircle } from "@/components/Card";
import { ArrowUpRightIcon, DropIcon, KeyIcon, UserIcon } from "@/components/icons";
import { FormError } from "@/components/portal/Field";
import { IconField } from "@/components/portal/IconField";
import { useSubmit } from "@/components/portal/useSubmit";
import { api, errorText, openFresh, useApi } from "@/lib/api";
import { sendGroup, showGroup, type BloodGroup } from "@/lib/blood";
import { APP_ME, localPhone, type AppSession, type Area } from "@/lib/donor";
import { Spinner } from "@/components/Spinner";

// Login ke baad wapas wahin jahan se aaye the (/join?next=...). Sirf apne pages, bahar ka pata nahi.
const NEXT_PAGES = ["/request", "/alerts"];
function nextPage(): string | null {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && NEXT_PAGES.includes(next) ? next : null;
}

const BIG_BUTTON = "h-[60px] text-[17px] md:h-16 md:text-[19px]";

type Demo = { logins: { donors: { name: string; bloodGroup: BloodGroup; phone: string }[]; family: string } };

export function JoinFlow() {
  // Pehle se login ho to: donor profile par, warna seedha donor form.
  const me = useApi<AppSession>(APP_ME);
  const signedIn = me.data !== undefined;
  const isDonor = me.data?.donor != null;
  useEffect(() => {
    // Family ko donor banne ka form nahi dikhana: us ki request adhoori hai.
    if (isDonor || (signedIn && nextPage() === "/request")) openFresh(nextPage() ?? "/profile");
  }, [signedIn, isDonor]);
  if (me.data) return me.data.donor || nextPage() === "/request" ? null : <DetailsStep />;

  return (
    <div className="flex flex-col gap-7">
      <Heading icon={<UserIcon size={26} className="md:size-[30px]" />} title="Pick an account" text="Tap one to sign in. No SMS, no code." />
      <DemoLogins />
      <StaffTile />
    </div>
  );
}

function Heading({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex flex-col gap-5">
      <IconCircle tone="chip" className="size-14 md:size-16">{icon}</IconCircle>
      <div className="flex flex-col gap-2">
        <h2 className="text-[34px] leading-[1.04] font-medium tracking-[-0.05em] md:text-[42px]">{title}</h2>
        <p className="text-[16px] leading-[1.45] text-muted md:text-[17px]">{text}</p>
      </div>
    </div>
  );
}

// Demo accounts (farzi 0399 numbers): tap karte hi login. App mein login sirf inhi se hota hai.
function DemoLogins() {
  const { data, error: loadError } = useApi<Demo>("/app/demo");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!data) return loadError ? <FormError>{loadError.message}</FormError> : <Spinner />;
  const { donors, family } = data.logins;

  async function signIn(phone: string, isFamily: boolean) {
    setBusy(phone);
    setError(null);
    try {
      const { donor } = await api<{ donor: boolean }>("/app/demo-login", { method: "POST", body: { phone } });
      openFresh(isFamily ? "/request" : donor ? (nextPage() ?? "/profile") : "/join");
    } catch (e) {
      setError(errorText(e));
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-[22px] border border-dashed border-line p-[18px]">
      <b className="text-[15px] font-semibold">Demo accounts</b>
      <div className="flex flex-col gap-2">
        {donors.map((d) => (
          <button
            key={d.phone}
            type="button"
            onClick={() => signIn(d.phone, false)}
            disabled={busy !== null}
            className="flex items-center gap-3 rounded-[16px] bg-tile px-4 py-3 text-left transition-colors hover:bg-chip disabled:opacity-60"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-[14px] font-semibold">{showGroup(d.bloodGroup)}</span>
            <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
              <span className="text-[15px] font-semibold">{d.name}</span>
              <span className="text-[13px] text-muted">Donor · {localPhone(d.phone)}</span>
            </span>
            {busy === d.phone ? <Spinner /> : <ArrowUpRightIcon size={18} />}
          </button>
        ))}
        <Button type="button" variant="chip" size="custom" className="h-12 text-[15px]" loading={busy === family} loadingText="Signing in" disabled={busy !== null} onClick={() => signIn(family, true)}>
          Sign in as a family (to ask for blood)
        </Button>
      </div>
      <FormError>{error}</FormError>
    </div>
  );
}

function DetailsStep() {
  const areas = useApi<Area[]>("/app/areas");
  const [group, setGroup] = useState<BloodGroup | null>(null);
  const [areaId, setAreaId] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  // Group aur ilaqa form ke inputs nahi, buttons hain: bhejne se pehle yahan check (neeche onSubmit).
  const { onSubmit, busy, error } = useSubmit(async ({ name }) => {
    await api("/app/donor", { method: "POST", body: { name, bloodGroup: sendGroup(group!), areaId } });
    openFresh(nextPage() ?? "/profile");
  });

  return (
    <form
      onSubmit={(e) => {
        if (!group || !areaId) {
          e.preventDefault();
          setLocalError(!group ? "Pick your blood group." : "Pick your area.");
          return;
        }
        setLocalError(null);
        onSubmit(e);
      }}
      className="flex flex-col gap-7"
    >
      <Heading icon={<DropIcon size={26} className="md:size-[30px]" />} title="Become a donor" text="We only message you when your blood group is needed near you." />
      <div className="flex flex-col gap-5">
        <IconField label="Your name" name="name" icon={<UserIcon size={20} />} placeholder="Full name" autoComplete="name" required />
        <div className="flex flex-col gap-2.5">
          <span className="text-[15px] font-semibold">Blood group</span>
          <BloodGroupPicker value={group} onChange={setGroup} />
        </div>
        <div role="group" aria-label="Your area" className="flex flex-col gap-2.5">
          <span className="text-[15px] font-semibold">Your area</span>
          <div className="flex flex-wrap gap-2">
            {(areas.data ?? []).map((a) => (
              <button
                key={a.id}
                type="button"
                aria-pressed={a.id === areaId}
                onClick={() => setAreaId(a.id)}
                className={`h-11 rounded-full px-4 text-[15px] font-semibold ${a.id === areaId ? "bg-ink text-white" : "bg-chip text-ink"}`}
              >
                {a.name}
              </button>
            ))}
          </div>
          {areas.error && <FormError>{areas.error.message}</FormError>}
        </div>
        <FormError>{localError ?? error}</FormError>
      </div>
      <Button type="submit" size="custom" className={BIG_BUTTON} loading={busy} loadingText="Joining">
        Join as a donor
        <ArrowUpRightIcon size={20} />
      </Button>
      <Link href="/request" className="text-center text-[15px] font-semibold text-muted underline underline-offset-4">
        Only need blood for someone? Skip this
      </Link>
    </form>
  );
}

function StaffTile() {
  return (
    <Link href="/login" className="flex items-center gap-3.5 rounded-[22px] bg-tile p-[18px]">
      <IconCircle tone="white" className="size-11">
        <KeyIcon size={20} />
      </IconCircle>
      <span className="flex flex-col gap-[3px]">
        <b className="text-[15px] font-semibold">Blood bank staff?</b>
        <span className="text-[14px] leading-[1.4] text-muted">Sign in with your email instead.</span>
      </span>
    </Link>
  );
}
