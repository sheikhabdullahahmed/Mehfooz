"use client";

import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { PasswordToggle } from "./Field";

type IconFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  name: string;
  icon: ReactNode;
};

// Login jaisi screens ka input: baayein icon, focus par safed ho jata hai.
// type="password" par daayein dikhao/chhupao ka button.
export function IconField({ label, name, icon, type = "text", className = "", ...input }: IconFieldProps) {
  const [shown, setShown] = useState(false);
  const isPassword = type === "password";
  return (
    <label className={`flex min-w-0 flex-col gap-2 text-[15px] font-semibold ${className}`}>
      {label}
      <span className="group relative flex items-center">
        <span className="pointer-events-none absolute left-5 text-muted transition-colors group-focus-within:text-ink">{icon}</span>
        <input
          name={name}
          type={isPassword && shown ? "text" : type}
          className={`h-14 w-full min-w-0 rounded-[20px] bg-tile pl-[52px] text-[17px] font-normal transition-[background-color,box-shadow] placeholder:text-[#757575] focus:bg-white focus:shadow-[inset_0_0_0_1.5px_var(--color-outline)] ${
            isPassword ? "pr-14" : "pr-5"
          }`}
          {...input}
        />
        {isPassword && <PasswordToggle shown={shown} onToggle={() => setShown((v) => !v)} />}
      </span>
    </label>
  );
}
