"use client";

import { DropletsIcon, HospitalIcon, MinusIcon, PhoneIcon, PlusIcon, UserIcon } from "lucide-react";
import type { ReactNode } from "react";
import { BloodGroupPicker } from "@/components/BloodGroupPicker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { URGENCIES, type Urgency } from "@/config/client";
import { sendGroup, type BloodGroup } from "@/lib/blood";

const MAX_UNITS = 9;

export type Hospital = { id: string; name: string };

export type RequestDraft = { group: BloodGroup | null; units: number; hospitalId: string; urgency: Urgency; name: string; phone: string };
export const EMPTY_DRAFT: RequestDraft = { group: null, units: 1, hospitalId: "", urgency: "now", name: "", phone: "" };

// Group aur hospital buttons hain, form ke inputs nahi: browser inhein khud check nahi karta.
export function missing(draft: RequestDraft): string | null {
  if (!draft.group) return "Pick the blood group.";
  return draft.hospitalId ? null : "Pick the hospital.";
}

export function requestBody({ group, units, hospitalId, urgency, name }: RequestDraft) {
  return { bloodGroup: group && sendGroup(group), units, hospitalId, urgency, name };
}

type RequestFieldsProps = {
  draft: RequestDraft;
  onChange: (changes: Partial<RequestDraft>) => void;
  hospitals: Hospital[];
  // Sirf staff ke form mein. Family ka number login se aata hai.
  askPhone?: boolean;
};

const INPUT = "h-[46px] w-[180px] min-w-0 bg-transparent px-0.5 text-right font-normal placeholder:text-[#757575] md:h-12 md:flex-[0_1_300px]";

export function RequestFields({ draft, onChange, hospitals, askPhone }: RequestFieldsProps) {
  const { group, units, hospitalId, urgency, name, phone } = draft;
  return (
    <>
      <BloodGroupPicker value={group} onChange={(g) => onChange({ group: g })} />

      <div className="rounded-card bg-white px-[18px] py-1.5 text-[16px] md:rounded-none md:p-0 md:text-[18px]">
        <div className="flex items-center justify-between py-2.5 md:border-t md:border-line md:py-3.5">
          <RowLabel icon={<DropletsIcon />}>Units</RowLabel>
          <span className="flex items-center gap-3.5 md:gap-[18px]">
            <StepButton label="Fewer" disabled={units <= 1} onClick={() => onChange({ units: units - 1 })}>
              <MinusIcon className="size-5" strokeWidth={2.2} />
            </StepButton>
            <span aria-live="polite" className="numeral min-w-[18px] text-center text-[24px] md:min-w-6 md:text-[30px]">
              {units}
            </span>
            <StepButton label="More" disabled={units >= MAX_UNITS} onClick={() => onChange({ units: units + 1 })}>
              <PlusIcon className="size-5" strokeWidth={2.2} />
            </StepButton>
          </span>
        </div>
        {/* Radix Select apna button hai, label ke andar nahi rakh sakte: is liye div aur aria-labelledby. */}
        <div className="flex items-center justify-between gap-3.5 border-t border-line py-2 md:py-3">
          <RowLabel icon={<HospitalIcon />} id="hospital-label">Hospital</RowLabel>
          <Select value={hospitalId} onValueChange={(id) => onChange({ hospitalId: id })}>
            <SelectTrigger aria-labelledby="hospital-label" className="-mr-3.5 max-w-[62%] md:max-w-[60%]">
              <SelectValue placeholder="Pick a hospital" />
            </SelectTrigger>
            <SelectContent align="end" className="w-auto min-w-[260px]">
              {hospitals.map((h) => (
                <SelectItem key={h.id} value={h.id}>
                  {h.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Row label={askPhone ? "Asked by" : "Your name"} icon={<UserIcon />}>
          <input name="name" autoComplete={askPhone ? "off" : "name"} placeholder="Full name" value={name} onChange={(e) => onChange({ name: e.target.value })} required className={INPUT} />
        </Row>
        {askPhone && (
          <Row label="Phone" icon={<PhoneIcon />}>
            <input name="phone" type="tel" placeholder="0300 1234567" value={phone} onChange={(e) => onChange({ phone: e.target.value })} required className={INPUT} />
          </Row>
        )}
      </div>

      <div role="group" aria-label="When" className="grid grid-cols-3 gap-1 rounded-full bg-white p-[5px] md:bg-tile md:p-1.5">
        {URGENCIES.map(({ key, label }) => {
          const on = key === urgency;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={on}
              onClick={() => onChange({ urgency: key })}
              className={`h-[46px] rounded-full text-[15px] font-semibold md:h-[54px] md:text-[17px] ${on ? "bg-ink text-white" : "text-ink"}`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </>
  );
}

function StepButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex size-11 shrink-0 items-center justify-center rounded-full bg-chip transition-colors hover:bg-outline/40 active:scale-95 disabled:opacity-40"
    >
      {children}
    </button>
  );
}

// Row ka naam, baayein chhote gol icon ke saath (lucide).
function RowLabel({ icon, id, children }: { icon: ReactNode; id?: string; children: ReactNode }) {
  return (
    <span id={id} className="flex shrink-0 items-center gap-3 font-semibold">
      <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-tile text-ink md:size-10 [&>svg]:size-[18px] md:[&>svg]:size-5">
        {icon}
      </span>
      {children}
    </span>
  );
}

function Row({ label, icon, children }: { label: string; icon: ReactNode; children: ReactNode }) {
  return (
    <label className="flex items-center justify-between gap-3.5 border-t border-line py-2 md:py-3">
      <RowLabel icon={icon}>{label}</RowLabel>
      {children}
    </label>
  );
}
