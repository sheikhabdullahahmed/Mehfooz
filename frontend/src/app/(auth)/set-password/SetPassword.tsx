"use client";

import { useSyncExternalStore } from "react";
import useSWR from "swr";
import { Button } from "@/components/Button";
import { AuthLayout } from "@/components/portal/AuthLayout";
import { Field, FormError } from "@/components/portal/Field";
import { useSubmit } from "@/components/portal/useSubmit";
import { api, ApiError, openFresh } from "@/lib/api";
import { brandVars } from "@/lib/brand";
import { firstName } from "@/lib/text";

type Invite = { name: string; email: string; isNew: boolean; bank: { name: string; accentColor: string } };

const HEADING = "text-[32px] leading-[1.1] font-medium tracking-[-0.04em]";

// Token address ke # ke baad hota hai, is liye sirf browser mein parha ja sakta hai.
function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}
const useToken = () => useSyncExternalStore(subscribe, () => window.location.hash.slice(1), () => null);

export function SetPassword() {
  const token = useToken();
  const { data: invite, error } = useSWR<Invite, ApiError>(
    token ? ["/auth/setup/check", token] : null,
    ([path, t]: [string, string]) => api<Invite>(path, { method: "POST", body: { token: t } }),
    { revalidateOnFocus: false, shouldRetryOnError: false },
  );

  const problem = token === "" ? "This link is not complete. Open it again from the message you were sent." : error?.message;

  return (
    <div style={invite && brandVars(invite.bank.accentColor)}>
      <AuthLayout
        label="Staff portal"
        title={!invite ? "Your access." : invite.isNew ? `Welcome, ${firstName(invite.name)}.` : "Choose a new password."}
        text={invite ? `You are signing in to ${invite.bank.name}.` : "This page opens from the link you were sent."}
      >
        {invite && token ? (
          <PasswordForm token={token} email={invite.email} />
        ) : problem ? (
          <div className="flex flex-col gap-4">
            <h2 className={HEADING}>This link does not work</h2>
            <p role="alert" className="text-[17px] leading-[1.45] text-muted">
              {problem}
            </p>
          </div>
        ) : (
          <p role="status" className="text-[17px] text-muted">
            Checking your link
          </p>
        )}
      </AuthLayout>
    </div>
  );
}

function PasswordForm({ token, email }: { token: string; email: string }) {
  const { onSubmit, busy, error } = useSubmit(async ({ password, again }) => {
    if (password !== again) throw new ApiError(400, "The two passwords are not the same.");
    await api("/auth/setup", { method: "POST", body: { token, password } });
    openFresh("/dashboard");
  });
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <h2 className={HEADING}>Set your password</h2>
      <Field label="Email" name="email" type="email" value={email} autoComplete="username" readOnly />
      <Field label="New password" name="password" type="password" autoComplete="new-password" minLength={10} maxLength={72} placeholder="Pick a strong password" hint="At least 10 characters." required />
      <Field label="Type it again" name="again" type="password" autoComplete="new-password" placeholder="Same password again" required />
      <FormError>{error}</FormError>
      <Button type="submit" size="custom" className="h-[60px] text-[17px]" loading={busy} loadingText="Saving">
        Save and open the portal
      </Button>
    </form>
  );
}
