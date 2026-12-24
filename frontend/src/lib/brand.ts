import type { CSSProperties } from "react";
import { readableOn } from "./color";

// Kisi blood bank ka accent color ek hisse par lagata hai (root layout wale vars ko dhak deta hai).
export function brandVars(accent: string): CSSProperties {
  return {
    "--accent": accent,
    "--accent-dark": `color-mix(in srgb, ${accent} 72%, black)`,
    "--on-accent": readableOn(accent),
  } as CSSProperties;
}
