import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Spinner } from "./Spinner";

export type ButtonVariant = "primary" | "secondary" | "light" | "dark" | "chip";
// "custom": height, padding aur font size className se aate hain.
export type ButtonSize = "md" | "lg" | "custom";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-on-accent",
  secondary: "bg-accent-dark text-on-accent",
  light: "bg-white text-ink",
  dark: "bg-ink text-white",
  chip: "bg-chip text-ink",
};

const sizes: Record<ButtonSize, string> = {
  md: "h-12 px-[22px] text-[16px]",
  lg: "h-16 px-[34px] text-[19px]",
  custom: "",
};

// Pill button classes. Kisi bhi element (span, a, button) par lagayi ja sakti hain.
export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md", className = "") {
  return `inline-flex items-center justify-center gap-2.5 rounded-full border-0 font-semibold aria-busy:cursor-wait [&:disabled:not([aria-busy])]:opacity-60 ${variants[variant]} ${sizes[size]} ${className}`;
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  // Kaam chal raha hai: button band, spinner, aur loadingText (na ho to wahi text).
  loading?: boolean;
  loadingText?: ReactNode;
};

// Har action wale button par loading={busy} dein, khud disabled mat likhein.
export function Button({ variant, size, className, loading = false, loadingText, disabled, children, ...rest }: ButtonProps) {
  return (
    <button {...rest} disabled={disabled || loading} aria-busy={loading || undefined} className={buttonClasses(variant, size, className)}>
      {loading ? (
        <>
          <Spinner size={18} />
          {loadingText ?? children}
        </>
      ) : (
        children
      )}
    </button>
  );
}

type ButtonLinkProps = {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  onClick?: () => void;
  children: ReactNode;
};

export function ButtonLink({ href, variant, size, className, onClick, children }: ButtonLinkProps) {
  return (
    <Link href={href} onClick={onClick} className={buttonClasses(variant, size, className)}>
      {children}
    </Link>
  );
}
