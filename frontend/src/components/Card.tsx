import Link from "next/link";
import type { ReactNode } from "react";

// Cards: na border, na shadow. Contrast sirf card ke color aur size se aata hai.
export type CardTone = "accent" | "ink" | "white" | "blush";

const tones: Record<CardTone, string> = {
  accent: "bg-accent text-on-accent",
  ink: "bg-ink text-white",
  white: "bg-white text-ink",
  blush: "bg-blush text-ink",
};

type CardProps = {
  tone?: CardTone;
  href?: string;
  className?: string;
  children: ReactNode;
};

export function Card({ tone = "white", href, className = "", children }: CardProps) {
  const classes = `${tones[tone]} ${className}`;
  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }
  return <section className={classes}>{children}</section>;
}

// Gol icon wala circle (Request blood ka +, Can I donate ka shield).
export function IconCircle({ tone, className = "", children }: { tone: "accent" | "chip" | "white"; className?: string; children: ReactNode }) {
  const bg = { accent: "bg-accent text-on-accent", chip: "bg-chip text-ink", white: "bg-white text-ink" }[tone];
  return <span className={`flex shrink-0 items-center justify-center rounded-full ${bg} ${className}`}>{children}</span>;
}
