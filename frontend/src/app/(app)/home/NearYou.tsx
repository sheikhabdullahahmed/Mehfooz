"use client";

import { Card } from "@/components/Card";
import { useHome, type AppHome } from "@/lib/app";
import { showGroup } from "@/lib/blood";
import { plural } from "@/lib/text";

type Nearby = AppHome["nearby"][number];

function statusText(r: Nearby): string {
  if (r.status === "searching") return `${plural(r.asked, "donor")} asked`;
  return r.status === "found" ? "Donor found" : "Donor has arrived";
}

// Isi waqt chalne wali doosri requests. Koi na ho to poora hissa hi nahi.
export function NearYou() {
  const nearby = useHome().data?.nearby ?? [];
  if (!nearby.length) return null;
  return (
    <Card
      tone="white"
      className="rounded-card px-[18px] pt-[18px] pb-2.5 md:flex md:flex-col md:gap-[18px] md:rounded-card-lg md:px-7 md:pt-[26px] md:pb-7"
    >
      <h2 className="pb-2.5 text-[20px] leading-[1.04] font-medium tracking-[-0.04em] md:pb-0 md:text-[28px]">Also near you</h2>
      <div className="flex flex-col md:flex-row md:flex-wrap md:gap-3">
        {nearby.map((r, i) => (
          <div
            key={r.id}
            className={`flex items-center gap-3.5 border-t border-line py-[11px] md:flex-[1_1_260px] md:gap-[18px] md:rounded-[22px] md:border-0 md:bg-tile md:px-5 md:py-[18px] ${
              i >= 2 ? "max-md:hidden" : ""
            }`}
          >
            <span className="numeral w-12 text-[23px] md:w-auto md:min-w-[58px] md:text-[34px]">{showGroup(r.bloodGroup)}</span>
            <span className="flex flex-1 flex-col gap-[3px] md:gap-1">
              <b className="text-[15px] font-semibold md:text-[17px]">{r.hospital}</b>
              <span className={`text-[14px] md:text-[15px] ${r.status === "searching" ? "text-muted" : "text-success"}`}>
                {statusText(r)}
              </span>
            </span>
            <span className="text-[14px] text-muted md:text-[15px]">{r.distanceKm !== null && `${r.distanceKm} km`}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}
