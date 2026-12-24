import type { Metadata } from "next";
import { Cell } from "@/components/Cell";
import { PageShell } from "@/components/PageShell";
import { AlertHeader } from "./AlertHeader";
import { AlertAnswer } from "./AlertAnswer";

export const metadata: Metadata = { title: "Someone needs you" };

export default function AlertPage() {
  return (
    <PageShell
      active="alerts"
      tone="accent"
      bottomNav={false}
      backdrop={
        <span aria-hidden="true" className="contents">
          <Cell kind={1} size={860} className="absolute top-[34px] -right-40 size-[430px] md:top-[70px] md:-right-[90px] md:size-[860px]" />
          <Cell
            kind={2}
            size={230}
            className="absolute top-[250px] -left-[46px] size-[150px] blur-[3px] md:top-[110px] md:left-[43%] md:size-[230px] md:blur-[5px]"
          />
        </span>
      }
      appHeader={<AlertHeader />}
      mainClassName="relative flex flex-1 flex-col justify-end gap-[22px] px-[18px] pt-10 pb-5 md:gap-[34px] md:px-2.5 md:pt-5 md:pb-3"
    >
      <AlertAnswer />
    </PageShell>
  );
}
