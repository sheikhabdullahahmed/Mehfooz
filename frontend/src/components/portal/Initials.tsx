import { initials } from "@/lib/text";

// Staff ki tasveer nahi hoti, is liye naam ke pehle huroof.
export function Initials({ name, size = 44, className = "bg-chip text-ink" }: { name: string; size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${className}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
    >
      {initials(name)}
    </span>
  );
}
