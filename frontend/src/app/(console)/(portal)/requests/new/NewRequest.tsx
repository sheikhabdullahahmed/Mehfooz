"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/Button";
import { ConsoleTitle } from "@/components/ConsoleShell";
import { Loading } from "@/components/Loading";
import { FormError } from "@/components/portal/Field";
import { useSubmit } from "@/components/portal/useSubmit";
import { EMPTY_DRAFT, missing, requestBody, RequestFields, type Hospital } from "@/components/RequestFields";
import { api, useApi } from "@/lib/api";

// Family phone kare ya khud counter par aaye to staff un ki taraf se request bhejta hai.
export function NewRequest() {
  const router = useRouter();
  const form = useApi<{ hospitals: Hospital[] }>("/console/form");
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [problem, setProblem] = useState<string | null>(null);

  const { onSubmit, busy, error } = useSubmit(async () => {
    const wrong = missing(draft);
    setProblem(wrong);
    if (wrong) return;
    const { id } = await api<{ id: string }>("/console/requests", { method: "POST", body: { ...requestBody(draft), phone: draft.phone } });
    setDraft(EMPTY_DRAFT);
    router.push(`/map?request=${id}`);
  });

  if (!form.data) return <Loading label="Opening the form" error={form.error} onRetry={form.mutate} />;
  return (
    <>
      <ConsoleTitle title="New request" detail="For a family that called or came in." />
      <form onSubmit={onSubmit} className="flex w-full max-w-[760px] flex-col gap-[14px] md:gap-[22px] md:rounded-card-lg md:bg-white md:p-8">
        <RequestFields askPhone draft={draft} onChange={(changes) => {
            setProblem(null);
            setDraft((d) => ({ ...d, ...changes }));
          }} hospitals={form.data.hospitals} />
        <FormError>{problem ?? error}</FormError>
        <Button type="submit" size="custom" loading={busy} loadingText="Sending" className="h-16 text-[19px]">
          Find a donor
        </Button>
      </form>
    </>
  );
}
