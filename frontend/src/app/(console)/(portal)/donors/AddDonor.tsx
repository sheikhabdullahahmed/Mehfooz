"use client";

import { useState } from "react";
import { BloodGroupPicker } from "@/components/BloodGroupPicker";
import { Button } from "@/components/Button";
import { Field, FormError, INPUT } from "@/components/portal/Field";
import { useSubmit } from "@/components/portal/useSubmit";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api, useApi } from "@/lib/api";
import { sendGroup, type BloodGroup } from "@/lib/blood";

// Staff donor ko khud list mein dalta hai. Donor baad mein isi number se /join par login kar sakta hai.
export function AddDonor({ onAdded }: { onAdded: () => Promise<unknown> }) {
  const form = useApi<{ areas: { id: string; name: string }[] }>("/console/form");
  const [group, setGroup] = useState<BloodGroup | null>(null);
  const [areaId, setAreaId] = useState("");
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const { onSubmit, busy, error } = useSubmit(async ({ name, phone }, element) => {
    setMessage(null);
    if (!group || !areaId) return setMessage({ text: group ? "Pick an area." : "Pick a blood group.", ok: false });
    await api("/console/donors", { method: "POST", body: { name, phone, bloodGroup: sendGroup(group), areaId } });
    element.reset();
    setGroup(null);
    setAreaId("");
    setMessage({ text: `${name} is in your list now.`, ok: true });
    await onAdded();
  });

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5 md:rounded-card md:bg-white md:p-7">
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Name" name="name" placeholder="Full name" autoComplete="off" required />
        <Field label="Mobile number" name="phone" type="tel" placeholder="0300 1234567" autoComplete="off" required />
        <div className="flex flex-col gap-2 text-[15px] font-semibold">
          <span id="area-label">Area</span>
          <Select value={areaId} onValueChange={setAreaId}>
            <SelectTrigger aria-labelledby="area-label" className={`${INPUT} md:h-14`}>
              <SelectValue placeholder="Pick an area" />
            </SelectTrigger>
            <SelectContent>
              {(form.data?.areas ?? []).map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="max-w-[560px]">
        <BloodGroupPicker value={group} onChange={setGroup} />
      </div>
      <FormError>{error ?? form.error?.message ?? (message && !message.ok ? message.text : null)}</FormError>
      {message?.ok && <p role="status" className="text-[15px] font-semibold text-success">{message.text}</p>}
      <Button type="submit" size="lg" className="self-start" loading={busy} loadingText="Adding">
        Add donor
      </Button>
    </form>
  );
}
