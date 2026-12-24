"use client";

import { BLOOD_GROUPS, type BloodGroup } from "@/lib/blood";

type BloodGroupPickerProps = {
  // null: abhi kuch nahi chuna (join form).
  value: BloodGroup | null;
  onChange: (group: BloodGroup) => void;
};

// 4x2 grid. Phone: 54px chhote buttons; desktop: 82px bade buttons border ke saath.
export function BloodGroupPicker({ value, onChange }: BloodGroupPickerProps) {
  return (
    <div role="group" aria-label="Blood group" className="grid grid-cols-4 gap-2 md:gap-2.5">
      {BLOOD_GROUPS.map((group) => {
        const on = group === value;
        return (
          <button
            key={group}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(group)}
            className={`h-[54px] rounded-[20px] border-0 text-[19px] font-medium tracking-[-0.03em] md:h-[82px] md:rounded-[26px] md:border-[1.5px] md:text-[28px] md:tracking-[-0.04em] ${
              on ? "bg-ink text-white md:border-ink" : "bg-white text-ink md:border-outline"
            }`}
          >
            {group}
          </button>
        );
      })}
    </div>
  );
}
