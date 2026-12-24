"use client";

import { useState } from "react";
import { api, errorText } from "@/lib/api";
import type { Donor } from "@/lib/donor";

const RADIUS_OPTIONS = [5, 10, 15];

type Changes = Partial<Pick<Donor, "alertsEnabled" | "alertRadiusKm">>;

// Donor khud tay karta hai ke alerts aayein ya nahi, aur kitni door tak ke. Har tabdeeli foran save hoti hai.
export function AlertSettings({ donor, onChange }: { donor: Donor; onChange: () => Promise<unknown> }) {
  // Save hone tak naya hal dikhta hai; ghalti ho to wapas purana.
  const [pending, setPending] = useState<Changes>({});
  const [error, setError] = useState<string | null>(null);
  const on = pending.alertsEnabled ?? donor.alertsEnabled;
  const radius = pending.alertRadiusKm ?? donor.alertRadiusKm;
  const saving = Object.keys(pending).length > 0;

  async function save(changes: Changes) {
    setPending(changes);
    setError(null);
    try {
      await api("/app/donor", { method: "PATCH", body: changes });
      await onChange();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setPending({});
    }
  }

  return (
    <section aria-busy={saving || undefined} className="rounded-card bg-white px-5 py-2 md:rounded-card-lg md:px-[30px] md:py-4">
      <div className="flex items-center justify-between gap-3.5 py-[9px] md:py-4">
        <span className="flex flex-col gap-[3px] md:gap-[5px]">
          <b className="text-[17px] font-semibold md:text-[21px] md:tracking-[-0.02em]">{on ? "Alerts are on" : "Alerts are paused"}</b>
          <span className="text-[14px] text-muted md:text-[16px]">{on ? "Only when your group is needed" : "Nobody will ask you"}</span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label="Alerts"
          disabled={saving}
          onClick={() => save({ alertsEnabled: !on })}
          className="shrink-0 rounded-full py-[3px] md:py-0"
        >
          <span
            className={`flex h-[38px] w-[68px] rounded-full p-1 transition-colors md:h-12 md:w-[86px] md:p-[5px] ${on ? "justify-end bg-success" : "justify-start bg-[#7A7C75]"}`}
          >
            <span className="size-[30px] rounded-full bg-white md:size-[38px]" />
          </span>
        </button>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line py-[13px] md:flex-wrap md:py-[18px]">
        <span className="text-[16px] font-semibold md:text-[18px]">How far</span>
        <span role="group" aria-label="How far" className="flex gap-1 md:gap-1.5">
          {RADIUS_OPTIONS.map((km) => (
            <button
              key={km}
              type="button"
              aria-pressed={km === radius}
              disabled={saving}
              onClick={() => km !== radius && save({ alertRadiusKm: km })}
              className={`h-11 min-w-[58px] rounded-full text-[14px] font-semibold md:h-12 md:min-w-[74px] md:text-[16px] ${km === radius ? "bg-ink text-white" : "bg-chip text-ink"}`}
            >
              {km} km
            </button>
          ))}
        </span>
      </div>
      {error && <p role="alert" className="pb-3 text-[15px] text-[#A3180D]">{error}</p>}
    </section>
  );
}
