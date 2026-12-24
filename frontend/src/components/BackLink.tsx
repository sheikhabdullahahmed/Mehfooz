import Link from "next/link";
import { BackIcon } from "./icons";

// Sirf phone par: upar baayein gol back button.
export function BackLink({ href, label = "Back", dark = false, className = "" }: { href: string; label?: string; dark?: boolean; className?: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={`flex size-11 shrink-0 items-center justify-center rounded-full md:hidden ${dark ? "bg-panel text-white" : "bg-white text-ink"} ${className}`}
    >
      <BackIcon size={20} />
    </Link>
  );
}
