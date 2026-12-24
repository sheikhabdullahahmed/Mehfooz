"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, errorText } from "@/lib/api";
import { useFamilyRequest, useHome } from "@/lib/app";
import { Button, type ButtonVariant } from "./Button";

// Family ko donor ki zaroorat na rahe. Pehle tasdeeq, warna ghalti se donors wapas chale jayein.
export function CancelRequest({ variant, className = "" }: { variant: ButtonVariant; className?: string }) {
  const router = useRouter();
  const request = useFamilyRequest();
  const home = useHome();
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    setBusy(true);
    setError(null);
    try {
      await api("/app/request/cancel", { method: "POST" });
      router.push("/request");
      await Promise.all([request.mutate(), home.mutate()]);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
      setSure(false);
    }
  }

  return (
    <span className={`flex flex-col gap-2 ${className}`}>
      <span className="flex flex-wrap gap-2">
        <Button type="button" variant={variant} className="flex-1 md:flex-none" loading={busy} loadingText="Cancelling" onClick={sure ? cancel : () => setSure(true)}>
          {sure ? "Yes, cancel it" : "Cancel request"}
        </Button>
        {sure && !busy && (
          <Button type="button" variant={variant} className="flex-1 md:flex-none" onClick={() => setSure(false)}>
            Keep it
          </Button>
        )}
      </span>
      {error && <span role="alert" className="text-[15px]">{error}</span>}
    </span>
  );
}
