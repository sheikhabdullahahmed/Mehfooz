"use client";

import { useState } from "react";
import { useSWRConfig } from "swr";
import { Button } from "@/components/Button";
import { ConsoleTitle } from "@/components/ConsoleShell";
import { ColorField } from "@/components/portal/ColorField";
import { Field, FormError, INPUT } from "@/components/portal/Field";
import { STAFF_ME, useStaff } from "@/components/portal/StaffProvider";
import { useSubmit } from "@/components/portal/useSubmit";
import { URGENCIES, type Urgency } from "@/config/client";
import { api, useApi } from "@/lib/api";

type Rule = { urgency: Urgency; donorsPerRound: number; nextRoundMinutes: number; staffCallMinutes: number };
type BankSettings = { name: string; city: string; senderName: string; phone: string | null; accentColor: string; alertRules: Rule[] };

const PATH = "/console/settings";

const COLUMNS = [
  { key: "donorsPerRound", label: "Donors asked at a time", max: 50 },
  { key: "nextRoundMinutes", label: "Minutes before asking more", max: 1440 },
  { key: "staffCallMinutes", label: "Minutes before staff call", max: 1440 },
] as const;

export function Settings() {
  const { data, error } = useApi<BankSettings>(PATH);
  const canEdit = useStaff().role === "admin";
  return (
    <>
      <ConsoleTitle title="Settings" detail={canEdit ? "Your name, color and alert timing" : "Only an admin can change these"} />
      <FormError>{error?.message ?? null}</FormError>
      {data && <SettingsForm saved={data} canEdit={canEdit} />}
    </>
  );
}

function SettingsForm({ saved, canEdit }: { saved: BankSettings; canEdit: boolean }) {
  const { mutate } = useSWRConfig();
  const [done, setDone] = useState(false);

  const { onSubmit, busy, error } = useSubmit(async (values) => {
    setDone(false);
    const body = {
      senderName: values.senderName,
      phone: values.phone,
      accentColor: values.accentColor,
      alertRules: saved.alertRules.map(({ urgency }) => ({
        urgency,
        ...Object.fromEntries(COLUMNS.map((c) => [c.key, Number(values[`${urgency}-${c.key}`])])),
      })),
    };
    await api(PATH, { method: "PUT", body });
    // Header ka rang foran badal jaye.
    await Promise.all([mutate(PATH), mutate(STAFF_ME)]);
    setDone(true);
  });

  return (
    <form onSubmit={onSubmit} onChange={() => setDone(false)}>
      <fieldset disabled={!canEdit} className="flex flex-wrap items-start gap-[18px]">
        <section className="flex min-w-0 flex-[2_1_340px] flex-col gap-5 rounded-card bg-white p-[26px] max-md:basis-full">
          <h2 className="text-[24px] leading-[1.1] font-medium tracking-[-0.04em]">
            {saved.name}, {saved.city}
          </h2>
          <Field label="Name donors see" name="senderName" defaultValue={saved.senderName} placeholder="e.g. City Blood Bank" hint="Shown on every alert and used in calls." required />
          <Field label="Phone families can call" name="phone" type="tel" defaultValue={saved.phone ?? ""} placeholder="+92 21 0000 0000" />
          <ColorField defaultValue={saved.accentColor} />
        </section>
        <section className="flex min-w-0 flex-[3_1_480px] flex-col gap-5 rounded-card bg-white p-[26px] max-md:basis-full">
          <h2 className="text-[24px] leading-[1.1] font-medium tracking-[-0.04em]">Alert timing</h2>
          {saved.alertRules.map((rule) => {
            const { label } = URGENCIES.find((u) => u.key === rule.urgency)!;
            return (
              <div key={rule.urgency} role="group" aria-label={label} className="grid grid-cols-3 items-end gap-3 border-t border-line pt-5 max-md:grid-cols-1">
                <h3 className="col-span-full text-[17px] font-semibold">{label}</h3>
                {COLUMNS.map((c) => (
                  <label key={c.key} className="flex flex-col gap-2 text-[14px] text-muted">
                    {c.label}
                    <input
                      name={`${rule.urgency}-${c.key}`}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={c.max}
                      required
                      defaultValue={rule[c.key]}
                      placeholder={c.key === "donorsPerRound" ? "e.g. 10" : "Minutes, e.g. 5"}
                      className={`${INPUT} text-ink`}
                    />
                  </label>
                ))}
              </div>
            );
          })}
          <FormError>{error}</FormError>
          {canEdit && (
            <div className="flex items-center gap-4">
              <Button type="submit" size="custom" className="h-14 px-8 text-[16px]" loading={busy} loadingText="Saving">
                Save
              </Button>
              <span role="status" className="text-[15px] text-success">
                {done && "Saved"}
              </span>
            </div>
          )}
        </section>
      </fieldset>
    </form>
  );
}
