"use client";

import { useState } from "react";
import { useSWRConfig } from "swr";
import { Button } from "@/components/Button";
import { ConsoleTitle } from "@/components/ConsoleShell";
import { BankStatusTag, type BankStatus } from "@/components/portal/BankStatusTag";
import { Field, FormError } from "@/components/portal/Field";
import { People, type Person } from "@/components/portal/People";
import { SetupLinkCard } from "@/components/portal/SetupLinkCard";
import { useSubmit } from "@/components/portal/useSubmit";
import { api, errorText, useApi } from "@/lib/api";
import { firstName, shortDate } from "@/lib/text";

type Bank = { id: string; name: string; city: string; slug: string; status: BankStatus; createdAt: string; staff: Person[] };

const HEADING = "text-[24px] leading-[1.1] font-medium tracking-[-0.04em]";

export function BankDetail({ id }: { id: string }) {
  const path = `/admin/banks/${id}`;
  const { data: bank, error, mutate } = useApi<Bank>(path);
  const [link, setLink] = useState<{ name: string; url: string } | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);

  const invite = useSubmit(async ({ name, email }, form) => {
    const { setupUrl } = await api<{ setupUrl: string }>(`${path}/admins`, { method: "POST", body: { name, email } });
    setLink({ name: firstName(name), url: setupUrl });
    form.reset();
    await mutate();
  });

  async function newLink(person: Person) {
    setLinkError(null);
    try {
      const { setupUrl } = await api<{ setupUrl: string }>(`${path}/staff/${person.id}/setup-link`, { method: "POST" });
      setLink({ name: firstName(person.name), url: setupUrl });
    } catch (e) {
      setLinkError(errorText(e));
    }
  }

  if (!bank) return <FormError>{error?.message ?? null}</FormError>;

  return (
    <>
      <ConsoleTitle title={bank.name} detail={`${bank.city}, since ${shortDate(bank.createdAt)}`}>
        <BankStatusTag status={bank.status} />
      </ConsoleTitle>
      <div className="flex flex-wrap items-start gap-[18px]">
        <div className="flex min-w-0 flex-[3_1_520px] flex-col gap-[18px] max-md:basis-full">
          {link && <SetupLinkCard key={link.url} {...link} onDone={() => setLink(null)} />}
          <section className="rounded-card bg-white px-[22px] pt-[22px] pb-3">
            <h2 className={`${HEADING} pb-2`}>Who can sign in</h2>
            <FormError>{linkError}</FormError>
            <People people={bank.staff} onNewLink={newLink} />
          </section>
        </div>
        <div className="flex min-w-0 flex-[2_1_340px] flex-col gap-[18px] max-md:basis-full">
          <section className="rounded-card bg-white p-[26px]">
            <form onSubmit={invite.onSubmit} className="flex flex-col gap-5">
              <h2 className={HEADING}>Add another admin</h2>
              <Field label="Name" name="name" autoComplete="off" placeholder="e.g. Ayesha Siddiqui" required />
              <Field label="Email" name="email" type="email" autoComplete="off" placeholder="name@bloodbank.pk" required />
              <FormError>{invite.error}</FormError>
              <Button type="submit" size="custom" className="h-14 text-[16px]" loading={invite.busy} loadingText="Creating link">
                Create their link
              </Button>
            </form>
          </section>
          <AccountStatus path={path} status={bank.status} onChanged={mutate} />
        </div>
      </div>
    </>
  );
}

// Pause karne se us bank ka har banda foran bahar ho jata hai, is liye do qadam.
function AccountStatus({ path, status, onChanged }: { path: string; status: BankStatus; onChanged: () => Promise<unknown> }) {
  const { mutate } = useSWRConfig();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const active = status === "active";

  async function change() {
    setError(null);
    setBusy(true);
    try {
      await api(path, { method: "PATCH", body: { status: active ? "suspended" : "active" } });
      await Promise.all([onChanged(), mutate("/admin/banks")]);
      setAsking(false);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="flex flex-col gap-4 rounded-card bg-blush p-[26px]">
      <h2 className={HEADING}>{active ? "Pause this account" : "This account is paused"}</h2>
      <p className="text-[15px] leading-[1.45] text-blush-ink">
        {active ? "Everyone at this blood bank is signed out and can't sign in until you turn it back on. Nothing is deleted." : "Nobody at this blood bank can sign in. Their data is safe."}
      </p>
      <FormError>{error}</FormError>
      <div className="flex flex-wrap gap-2.5">
        {active && !asking ? (
          <Button type="button" variant="dark" onClick={() => setAsking(true)}>
            Pause account
          </Button>
        ) : (
          <Button type="button" variant="dark" onClick={change} loading={busy} loadingText={active ? "Signing everyone out" : "Turning on"}>
            {active ? "Yes, sign everyone out" : "Turn back on"}
          </Button>
        )}
        {asking && active && (
          <Button type="button" variant="light" onClick={() => setAsking(false)} disabled={busy}>
            Cancel
          </Button>
        )}
      </div>
    </section>
  );
}
