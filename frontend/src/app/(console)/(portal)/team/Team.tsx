"use client";

import { useState } from "react";
import { Button } from "@/components/Button";
import { ConsoleTitle } from "@/components/ConsoleShell";
import { Field, FormError, INPUT } from "@/components/portal/Field";
import { People, type Person } from "@/components/portal/People";
import { SetupLinkCard } from "@/components/portal/SetupLinkCard";
import { useStaff } from "@/components/portal/StaffProvider";
import { useSubmit } from "@/components/portal/useSubmit";
import { api, errorText, useApi } from "@/lib/api";
import { firstName, plural } from "@/lib/text";

export function Team() {
  const me = useStaff();
  const { data: people, error, mutate } = useApi<Person[]>("/console/team");
  const [link, setLink] = useState<{ name: string; url: string } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setActionError(null);
    try {
      await action();
    } catch (e) {
      setActionError(errorText(e));
    }
  }

  const invite = useSubmit(async ({ name, email, role }, form) => {
    const { setupUrl } = await api<{ setupUrl: string }>("/console/team", { method: "POST", body: { name, email, role } });
    setLink({ name: firstName(name), url: setupUrl });
    form.reset();
    await mutate();
  });

  const working = people?.filter((p) => p.state === "active").length;

  return (
    <>
      <ConsoleTitle title="Team" detail={working === undefined ? "People who can sign in" : `${plural(working, "person").replace("persons", "people")} can sign in`} />
      <div className="flex flex-wrap items-start gap-[18px]">
        <div className="flex min-w-0 flex-[3_1_520px] flex-col gap-[18px] max-md:basis-full">
          {link && <SetupLinkCard key={link.url} {...link} onDone={() => setLink(null)} />}
          <section aria-label="People" className="rounded-card bg-white px-[22px] py-3">
            <FormError>{actionError ?? error?.message ?? null}</FormError>
            {people && (
              <People
                people={people}
                me={me.id}
                onNewLink={(p) =>
                  run(async () => {
                    const { setupUrl } = await api<{ setupUrl: string }>(`/console/team/${p.id}/setup-link`, { method: "POST" });
                    setLink({ name: firstName(p.name), url: setupUrl });
                  })
                }
                onToggle={(p) =>
                  run(async () => {
                    await api(`/console/team/${p.id}`, { method: "PATCH", body: { active: p.state === "off" } });
                    await mutate();
                  })
                }
              />
            )}
          </section>
        </div>
        <section className="min-w-0 flex-[2_1_340px] rounded-card bg-white p-[26px] max-md:basis-full">
          <form onSubmit={invite.onSubmit} className="flex flex-col gap-5">
            <h2 className="text-[24px] leading-[1.1] font-medium tracking-[-0.04em]">Add someone</h2>
            <Field label="Name" name="name" autoComplete="off" placeholder="e.g. Ahmed Raza" required />
            <Field label="Email" name="email" type="email" autoComplete="off" placeholder="name@bloodbank.pk" required />
            <label className="flex flex-col gap-2 text-[15px] font-semibold">
              Role
              <select name="role" defaultValue="staff" className={INPUT}>
                <option value="staff">Staff: searches, donors and calls</option>
                <option value="admin">Admin: also team and settings</option>
              </select>
            </label>
            <FormError>{invite.error}</FormError>
            <Button type="submit" size="custom" className="h-14 text-[16px]" loading={invite.busy} loadingText="Creating link">
              Create their link
            </Button>
          </form>
        </section>
      </div>
    </>
  );
}
