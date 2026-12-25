"use client";

import { useRef, useState, type ReactNode } from "react";
import { showPhone, telHref } from "@/lib/text";
import { Button } from "./Button";
import { CheckIcon, CopyIcon } from "./icons";

type CallLinkProps = { phone: string; name: string; label?: string; className?: string; children: ReactNode };

// Phone par seedha call. Computer se call nahi lagti (browser "Open xdg-open?" poochta hai), is liye wahan number dikhta hai.
export function CallLink({ phone, name, label, className, children }: CallLinkProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);
  const number = showPhone(phone);

  return (
    <>
      <a
        href={telHref(phone)}
        aria-label={label}
        className={className}
        onClick={(e) => {
          if (/Android|iPhone|iPod|Mobile/i.test(navigator.userAgent)) return;
          e.preventDefault();
          setCopied(false);
          dialog.current?.showModal();
        }}
      >
        {children}
      </a>
      <dialog
        ref={dialog}
        aria-label={`Call ${name}`}
        // Bahar click karne se band: andar ka sab kuch neeche wale div mein hai.
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-auto w-[min(400px,calc(100vw-32px))] rounded-card bg-white text-left text-ink backdrop:bg-black/50"
      >
        <div className="flex flex-col gap-5 p-7">
          <div className="flex flex-col gap-2">
            <h2 className="text-[17px] text-muted">Call {name} from your phone</h2>
            <p className="text-[36px] leading-[1.1] font-medium tracking-[-0.04em] tabular-nums select-all">{number}</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button
              type="button"
              variant="dark"
              onClick={async () => {
                await navigator.clipboard.writeText(number.replace(/\s/g, ""));
                setCopied(true);
              }}
            >
              {copied ? <CheckIcon size={18} /> : <CopyIcon size={18} />}
              {copied ? "Copied" : "Copy number"}
            </Button>
            <Button type="button" variant="chip" onClick={() => dialog.current?.close()}>
              Close
            </Button>
          </div>
          <a href={telHref(phone)} className="self-start text-[14px] text-muted underline underline-offset-4">
            Use a calling app on this computer
          </a>
        </div>
      </dialog>
    </>
  );
}
