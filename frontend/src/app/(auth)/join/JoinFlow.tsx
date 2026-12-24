"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BloodGroupPicker } from "@/components/BloodGroupPicker";
import { Button } from "@/components/Button";
import { IconCircle } from "@/components/Card";
import { ArrowUpRightIcon, DropIcon, KeyIcon, PhoneIcon, UserIcon } from "@/components/icons";
import { FormError } from "@/components/portal/Field";
import { IconField } from "@/components/portal/IconField";
import { useSubmit } from "@/components/portal/useSubmit";
import { api, errorText, openFresh, useApi } from "@/lib/api";
import { sendGroup, type BloodGroup } from "@/lib/blood";
import { APP_ME, type AppSession, type Area } from "@/lib/donor";

type Step = "phone" | "code" | "details";

// Login ke baad wapas wahin jahan se aaye the (/join?next=...). Sirf apne pages, bahar ka pata nahi.
const NEXT_PAGES = ["/request", "/alerts"];
function nextPage(): string | null {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && NEXT_PAGES.includes(next) ? next : null;
}

const BIG_BUTTON = "h-[60px] text-[17px] md:h-16 md:text-[19px]";

export function JoinFlow() {
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  // Pehle se login ho to: donor profile par, warna seedha donor form.
  const me = useApi<AppSession>(APP_ME);
  const signedIn = me.data !== undefined;
  const isDonor = me.data?.donor != null;
  useEffect(() => {
    // Family ko donor banne ka form nahi dikhana: us ki request adhoori hai.
    if (isDonor || (signedIn && nextPage() === "/request")) openFresh(nextPage() ?? "/profile");
  }, [signedIn, isDonor]);
  if (me.data && step === "phone") return me.data.donor || nextPage() === "/request" ? null : <DetailsStep />;

  if (step === "phone") return <PhoneStep onSent={(p) => { setPhone(p); setStep("code"); }} />;
  if (step === "code") {
    return (
      <CodeStep
        phone={phone}
        onBack={() => setStep("phone")}
        onVerified={(isDonor) => (isDonor || nextPage() === "/request" ? openFresh(nextPage() ?? "/profile") : setStep("details"))}
      />
    );
  }
  return <DetailsStep />;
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

function PhoneStep({ onSent }: { onSent: (phone: string) => void }) {
  const { onSubmit, busy, error } = useSubmit(async ({ phone }) => {
    await api("/app/otp", { method: "POST", body: { phone } });
    onSent(phone);
  });
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-7">
      <Heading icon={<PhoneIcon size={26} className="md:size-[30px]" />} title="Your number" text="We'll send you a 6-digit code by SMS." />
      <div className="flex flex-col gap-4">
        <IconField label="Mobile number" name="phone" type="tel" inputMode="tel" icon={<PhoneIcon size={20} />} placeholder="0300 1234567" autoComplete="tel" required />
        <FormError>{error}</FormError>
      </div>
      <Button type="submit" size="custom" className={BIG_BUTTON} loading={busy} loadingText="Sending code">
        Send code
        <ArrowUpRightIcon size={20} />
      </Button>
      <StaffTile />
    </form>
  );
}

function CodeStep({ phone, onBack, onVerified }: { phone: string; onBack: () => void; onVerified: (isDonor: boolean) => void }) {
  const [resent, setResent] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const { onSubmit, busy, error } = useSubmit(async ({ code }) => {
    const { donor } = await api<{ donor: boolean }>("/app/verify", { method: "POST", body: { phone, code } });
    onVerified(donor);
  });

  async function resend() {
    setResending(true);
    try {
      await api("/app/otp", { method: "POST", body: { phone } });
      setResent("We sent a new code.");
    } catch (e) {
      setResent(errorText(e));
    } finally {
      setResending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-7">
      <Heading icon={<KeyIcon size={26} className="md:size-[30px]" />} title="Enter the code" text={`We sent it to ${phone}. It works for 5 minutes.`} />
      <div className="flex flex-col gap-4">
        <IconField
          label="Code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          icon={<KeyIcon size={20} />}
          placeholder="123456"
          className="[&_input]:tracking-[0.3em]"
          required
          autoFocus
        />
        <FormError>{error}</FormError>
        {resent && <p role="status" className="text-[15px] text-muted">{resent}</p>}
      </div>
      <Button type="submit" size="custom" className={BIG_BUTTON} loading={busy} loadingText="Checking">
        Continue
        <ArrowUpRightIcon size={20} />
      </Button>
      <div className="flex flex-wrap justify-between gap-3">
        <Button type="button" variant="chip" onClick={onBack} disabled={busy || resending}>
          Change number
        </Button>
        <Button type="button" variant="chip" onClick={resend} loading={resending} loadingText="Sending" disabled={busy}>
          Send again
        </Button>
      </div>
    </form>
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
