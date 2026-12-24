"use client";

import { useState, type InputHTMLAttributes } from "react";
import { EyeIcon, EyeOffIcon } from "@/components/icons";

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; name: string };

export const INPUT = "h-14 w-full min-w-0 rounded-[20px] bg-tile px-5 text-[17px] font-normal placeholder:text-[#757575] disabled:text-muted";

// type="password" par daayein dikhao/chhupao ka button khud aa jata hai.
export function Field({ label, hint, name, type, className = "", ...input }: FieldProps) {
  const [shown, setShown] = useState(false);
  const isPassword = type === "password";
  return (
    <label className={`flex min-w-0 flex-col gap-2 text-[15px] font-semibold ${className}`}>
      {label}
      <span className="relative flex items-center">
        <input
          name={name}
          type={isPassword && shown ? "text" : type}
          aria-describedby={hint ? `${name}-hint` : undefined}
          className={`${INPUT} ${isPassword ? "pr-14" : ""}`}
          {...input}
        />
        {isPassword && <PasswordToggle shown={shown} onToggle={() => setShown((s) => !s)} />}
      </span>
      {hint && (
        <span id={`${name}-hint`} className="text-[14px] font-normal text-muted">
          {hint}
        </span>
      )}
    </label>
  );
}

// Password dikhao/chhupao: input ke daayein kone mein.
export function PasswordToggle({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={shown ? "Hide password" : "Show password"}
      aria-pressed={shown}
      className="absolute right-2 flex size-10 items-center justify-center rounded-full text-muted hover:bg-chip hover:text-ink"
    >
      {shown ? <EyeOffIcon size={20} /> : <EyeIcon size={20} />}
    </button>
  );
}

export function FormError({ children }: { children: string | null }) {
  return (
    <p role="alert" className="text-[15px] leading-[1.4] text-[#A3180D] empty:hidden">
      {children}
    </p>
  );
}
