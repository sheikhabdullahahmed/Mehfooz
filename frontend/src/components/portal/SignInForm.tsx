"use client";

import Link from "next/link";
import { Button } from "@/components/Button";
import { IconCircle } from "@/components/Card";
import { ArrowUpRightIcon, KeyIcon, LockIcon, MailIcon, PhoneIcon, ShieldCheckIcon } from "@/components/icons";
import { api, openFresh } from "@/lib/api";
import { FormError } from "./Field";
import { IconField } from "./IconField";
import { useSubmit } from "./useSubmit";

export function SignInForm() {
  const { onSubmit, busy, error } = useSubmit(async ({ email, password }) => {
    const { portal } = await api<{ portal: "staff" | "admin" }>("/auth/login", { method: "POST", body: { email, password } });
    openFresh(portal === "admin" ? "/admin" : "/dashboard");
  });
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-7">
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
