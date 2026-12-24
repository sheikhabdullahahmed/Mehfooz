"use client";

import { useState } from "react";
import { readableOn } from "@/lib/color";

// Accent color chunna, sath hi button ka namoona: halke rang par text khud kaala ho jata hai.
export function ColorField({ defaultValue, onPick }: { defaultValue: string; onPick?: (color: string) => void }) {
  const [color, setColor] = useState(defaultValue);
  return (
    <label className="flex flex-col gap-2 text-[15px] font-semibold">
      Color
      <span className="flex items-center gap-3">
        <input
          type="color"
          name="accentColor"
          value={color}
          onChange={(e) => {
            setColor(e.target.value);
            onPick?.(e.target.value);
          }}
          className="h-14 w-20 cursor-pointer rounded-[20px] bg-tile p-2"
        />
        <span className="flex h-12 items-center rounded-full px-5 text-[15px]" style={{ background: color, color: readableOn(color) }}>
          How buttons look
        </span>
      </span>
    </label>
  );
}
