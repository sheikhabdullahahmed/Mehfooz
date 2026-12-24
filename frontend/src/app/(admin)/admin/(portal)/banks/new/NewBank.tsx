"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSWRConfig } from "swr";
import { Button } from "@/components/Button";
import { Cell } from "@/components/Cell";
import { ConsoleTitle } from "@/components/ConsoleShell";
import { ColorField } from "@/components/portal/ColorField";
import { Field, FormError } from "@/components/portal/Field";
import { SetupLinkCard } from "@/components/portal/SetupLinkCard";
import { useSubmit } from "@/components/portal/useSubmit";
import { client } from "@/config/client";
import { api } from "@/lib/api";
import { brandVars } from "@/lib/brand";
import { firstName } from "@/lib/text";

const toSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

export function NewBank() {
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const [name, setName] = useState("");
  const [accent, setAccent] = useState(client.accent);
  // Jab tak super admin khud na badle, short name bank ke naam se banta hai.
  const [slug, setSlug] = useState<string | null>(null);
  const [created, setCreated] = useState<{ id: string; admin: string; url: string } | null>(null);

  const { onSubmit, busy, error } = useSubmit(async (values) => {
    const { id, setupUrl } = await api<{ id: string; setupUrl: string }>("/admin/banks", { method: "POST", body: values });
    setCreated({ id, admin: firstName(values.adminName), url: setupUrl });
    await mutate("/admin/banks");
  });

  function finish(id: string) {
    // Ye page chhup kar maujood rehta hai, is liye agli dafa ke liye khaali kar dein.
    setCreated(null);
    setName("");
    setSlug(null);
    setAccent(client.accent);
    router.push(`/admin/banks/${id}`);
  }

  if (created) {
    return (
      <>
        <ConsoleTitle title={`${name} is ready`} detail="Now let its admin in" />
        <div className="max-w-[720px]">
          <SetupLinkCard name={created.admin} url={created.url} onDone={() => finish(created.id)} />
        </div>
      </>
    );
  }

  return (
    <>
      <ConsoleTitle title="Add a blood bank" detail="It gets its own portal, name and color" />
      <form onSubmit={onSubmit} className="flex flex-wrap items-stretch gap-[18px]">
        <section
          aria-hidden="true"
          style={brandVars(accent)}
          className="relative flex min-h-[300px] flex-[1_1_300px] flex-col justify-between overflow-hidden rounded-card bg-accent p-[26px] text-on-accent max-md:hidden"
        >
          <Cell kind={1} size={300} className="absolute -right-[70px] -bottom-[60px]" />
          <span className="text-[15px] font-semibold">How it will look</span>
          <span className="relative mb-auto pt-5 text-[clamp(34px,3.4vw,50px)] leading-[1.02] font-medium tracking-[-0.05em] break-words">{name || "Blood bank name"}</span>
        </section>
        <section className="flex min-w-0 flex-[1_1_320px] flex-col gap-5 rounded-card bg-white p-[26px] max-md:basis-full">
          <h2 className="text-[24px] leading-[1.1] font-medium tracking-[-0.04em]">Blood bank</h2>
          <Field label="Name" name="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. City Blood Bank" required />
          <Field
            label="Short name"
            name="slug"
            value={slug ?? toSlug(name)}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="e.g. city-blood-bank"
            hint="For its web address later. Small letters, numbers and dashes."
            required
          />
          <Field label="City" name="city" placeholder="e.g. Karachi" required />
          <Field label="Phone" name="phone" type="tel" placeholder="+92 21 0000 0000" />
          <ColorField defaultValue={client.accent} onPick={setAccent} />
        </section>
        <section className="flex min-w-0 flex-[1_1_320px] flex-col gap-5 rounded-card bg-white p-[26px] max-md:basis-full">
          <h2 className="text-[24px] leading-[1.1] font-medium tracking-[-0.04em]">Its first admin</h2>
          <Field label="Name" name="adminName" autoComplete="off" placeholder="e.g. Ayesha Siddiqui" required />
          <Field label="Email" name="adminEmail" type="email" autoComplete="off" placeholder="name@bloodbank.pk" hint="They sign in with this. They can add the rest of their team." required />
          <FormError>{error}</FormError>
          <Button type="submit" size="custom" className="mt-auto h-[60px] text-[17px]" loading={busy} loadingText="Creating">
            Create blood bank
          </Button>
        </section>
      </form>
    </>
  );
}
