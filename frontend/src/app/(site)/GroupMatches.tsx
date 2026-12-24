"use client";

import { useState } from "react";
import { BLOOD_GROUPS, type BloodGroup } from "@/lib/blood";

// Red cells kis group ko ja sakte hain. Sirf samjhane ke liye: match hamesha blood bank check karta hai.
const MATCHES: Record<BloodGroup, string> = {
  "A+": "A+ red cells can go to A+ and AB+. The blood bank always checks the match.",
  "B+": "B+ red cells can go to B+ and AB+. The blood bank always checks the match.",
  "O+": "O+ red cells can go to any positive group.",
  "AB+": "AB+ can receive red cells from every group.",
  "A−": "A− red cells can go to A and AB groups. The blood bank always checks the match.",
  "B−": "B− red cells can go to B and AB groups. The blood bank always checks the match.",
  "O−": "O− red cells can go to almost anyone, so they run out first.",
  "AB−": "AB− red cells can go to AB− and AB+. The blood bank always checks the match.",
};

export function GroupMatches() {
  const [group, setGroup] = useState<BloodGroup>("B+");
  return (
    <div role="group" aria-label="Blood group" className="grid min-w-0 flex-[1_1_520px] grid-cols-4 gap-2 max-md:basis-full md:gap-3">
      {BLOOD_GROUPS.map((g) => (
        <button
          key={g}
          type="button"
          aria-pressed={g === group}
          onClick={() => setGroup(g)}
          className={`aspect-square rounded-[22px] text-[clamp(24px,3vw,42px)] font-medium tracking-[-0.05em] md:rounded-card ${g === group ? "bg-accent text-on-accent" : "bg-tile text-ink"}`}
        >
          {g}
        </button>
      ))}
      <p aria-live="polite" className="col-span-full mt-1.5 text-[17px] leading-[1.45]">
        {MATCHES[group]}
      </p>
    </div>
  );
}
