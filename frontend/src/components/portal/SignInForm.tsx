"use client";

import Link from "next/link";
import { useRef } from "react";
import { Button } from "@/components/Button";
import { IconCircle } from "@/components/Card";
import { ArrowUpRightIcon, KeyIcon, LockIcon, MailIcon, PhoneIcon, ShieldCheckIcon } from "@/components/icons";
import { DEMO_LOGINS, DEMO_PASSWORD } from "@/config/demo";
import { api, openFresh } from "@/lib/api";
import { FormError } from "./Field";
import { IconField } from "./IconField";
import { useSubmit } from "./useSubmit";

export function SignInForm() {
  const form = useRef<HTMLFormElement>(null);
  // Demo login par tap: email aur password khud bhar jate hain, phir Sign in dabana hai.
  function fill(email: string) {
    const fields = form.current?.elements;
    const set = (name: string, value: string) => {
      const input = fields?.namedItem(name);
      if (input instanceof HTMLInputElement) input.value = value;
    };
    set("email", email);
    set("password", DEMO_PASSWORD);
  }
  const { onSubmit, busy, error } = useSubmit(async ({ email, password }) => {
    const { portal } = await api<{ portal: "staff" | "admin" }>("/auth/login", { method: "POST", body: { email, password } });
    openFresh(portal === "admin" ? "/admin" : "/dashboard");
  });
  return (
    <form ref={form} onSubmit={onSubmit} className="flex flex-col gap-7">
      <div className="flex flex-col gap-5">
        <IconCircle tone="chip" className="size-14 md:size-16">
          <ShieldCheckIcon size={26} className="md:size-[30px]" />
        </IconCircle>
        <div className="flex flex-col gap-2">
          <h2 className="text-[34px] leading-[1.04] font-medium tracking-[-0.05em] md:text-[42px]">Sign in</h2>
          <p className="text-[16px] leading-[1.45] text-muted md:text-[17px]">Use the email your blood bank gave you.</p>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <IconField label="Email" name="email" type="email" icon={<MailIcon size={20} />} placeholder="you@bloodbank.pk" autoComplete="username" required />
        <IconField label="Password" name="password" type="password" icon={<LockIcon size={20} />} placeholder="Your password" autoComplete="current-password" required />
        <FormError>{error}</FormError>
      </div>

      <div className="flex flex-col gap-3 rounded-[22px] border border-dashed border-line p-[18px]">
        <span className="flex flex-col gap-[3px]">
          <b className="text-[15px] font-semibold">Just looking? Use a demo login</b>
          <span className="text-[14px] leading-[1.4] text-muted">
            Tap one to fill it in. Password for both: <b className="font-semibold text-ink">{DEMO_PASSWORD}</b>
          </span>
        </span>
        <div className="flex flex-col gap-2 sm:flex-row">
          {DEMO_LOGINS.map((login) => (
            <button
              key={login.email}
              type="button"
              onClick={() => fill(login.email)}
              className="flex flex-1 flex-col items-start gap-[2px] rounded-[16px] bg-tile px-4 py-3 text-left transition-colors hover:bg-chip"
            >
              <span className="text-[14px] font-semibold">{login.label}</span>
              <span className="text-[13px] text-muted">{login.email}</span>
            </button>
          ))}
        </div>
      </div>

      <Button type="submit" size="custom" className="h-[60px] text-[17px] md:h-16 md:text-[19px]" loading={busy} loadingText="Signing in">
        Sign in
        <ArrowUpRightIcon size={20} />
      </Button>

      <div className="flex items-center gap-3.5 rounded-[22px] bg-tile p-[18px]">
        <IconCircle tone="white" className="size-11">
          <KeyIcon size={20} />
        </IconCircle>
        <span className="flex flex-col gap-[3px]">
          <b className="text-[15px] font-semibold">Forgot your password?</b>
          <span className="text-[14px] leading-[1.4] text-muted">Ask your admin for a new link.</span>
        </span>
      </div>

      <Link href="/join" className="-mt-4 flex items-center gap-3.5 rounded-[22px] bg-tile p-[18px]">
        <IconCircle tone="white" className="size-11">
          <PhoneIcon size={20} />
        </IconCircle>
        <span className="flex flex-col gap-[3px]">
          <b className="text-[15px] font-semibold">Donor or family?</b>
          <span className="text-[14px] leading-[1.4] text-muted">Sign in with your mobile number.</span>
        </span>
      </Link>
    </form>
  );
}
