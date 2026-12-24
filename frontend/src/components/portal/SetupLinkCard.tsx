"use client";

import { useState } from "react";
import { Button } from "@/components/Button";
import { CheckIcon, CopyIcon } from "@/components/icons";

// Naye staff ka link. Email khud nahi jati, is liye link copy kar ke bhejna hota hai.
export function SetupLinkCard({ name, url, onDone }: { name: string; url: string; onDone: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <section aria-live="polite" className="flex flex-col gap-4 rounded-card bg-success-soft p-6">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-[24px] leading-[1.1] font-medium tracking-[-0.04em]">Send this link to {name}</h2>
        <p className="text-[15px] leading-[1.45]">
          They open it once to set their password. It works for 3 days. Send it only to them: whoever opens it gets their access.
        </p>
      </div>
      <input readOnly value={url} aria-label="Link" onFocus={(e) => e.currentTarget.select()} className="h-12 w-full rounded-full bg-white px-5 text-[14px]" />
      <div className="flex flex-wrap gap-2.5">
        <Button
          type="button"
          variant="dark"
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
          }}
        >
          {copied ? <CheckIcon size={18} /> : <CopyIcon size={18} />}
          {copied ? "Copied" : "Copy link"}
        </Button>
        <Button type="button" variant="light" onClick={onDone}>
          Done
        </Button>
      </div>
    </section>
  );
}
