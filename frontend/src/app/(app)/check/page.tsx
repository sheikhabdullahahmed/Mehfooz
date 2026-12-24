import type { Metadata } from "next";
import { Cell } from "@/components/Cell";
import { PageShell } from "@/components/PageShell";
import { DonateCheck } from "./DonateCheck";

export const metadata: Metadata = { title: "Can I donate today?" };

export default function CheckPage() {
  return (
    <PageShell
      active="home"
      bottomNav={false}
      appHeader={null}
      mainClassName="flex flex-1 flex-col md:flex-row md:flex-wrap md:items-stretch md:gap-6"
    >
      <DonateCheck />
      <section
        aria-hidden="true"
        className="relative hidden min-h-[420px] flex-[1_1_460px] overflow-hidden rounded-card-lg bg-blush md:block"
      >
        <span className="absolute top-1/2 left-1/2 -m-[310px]">
          <span className="block animate-bob">
            <Cell kind={2} size={620} />
          </span>
        </span>
        <Cell kind={3} size={190} className="absolute -top-[30px] -left-10 blur-xs" />
        <Cell kind={1} size={240} className="absolute -right-20 -bottom-[70px] blur-[5px]" />
      </section>
    </PageShell>
  );
}
