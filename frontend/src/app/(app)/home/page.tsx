import type { Metadata } from "next";
import { Card, IconCircle } from "@/components/Card";
import { PlusIcon, ShieldCheckIcon } from "@/components/icons";
import { PageShell } from "@/components/PageShell";
import { HomeHero } from "./HomeHero";
import { NearYou } from "./NearYou";

export const metadata: Metadata = { title: "Home" };

export default function HomePage() {
  return (
    <PageShell active="home">
      <div className="flex flex-col gap-3 md:flex-1 md:flex-row md:flex-wrap md:gap-[18px]">
        <HomeHero />
        <div className="grid grid-cols-2 gap-3 md:flex md:flex-[1_1_320px] md:flex-col md:gap-[18px]">
          <QuickCard
            href="/request"
            tone="ink"
            icon={
              <IconCircle tone="accent" className="size-11 md:size-16">
                <PlusIcon size={22} className="md:size-[30px]" />
              </IconCircle>
            }
            title="Request blood"
          />
          <QuickCard
            href="/check"
            tone="white"
            icon={
              <IconCircle tone="chip" className="size-11 md:size-16">
                <ShieldCheckIcon size={22} className="md:size-[30px]" />
              </IconCircle>
            }
            title="Can I donate today?"
          />
        </div>
      </div>
      <NearYou />
    </PageShell>
  );
}

function QuickCard({ href, tone, icon, title }: { href: string; tone: "ink" | "white"; icon: React.ReactNode; title: string }) {
  return (
    <Card
      href={href}
      tone={tone}
      className="flex h-[142px] flex-col justify-between rounded-card p-[18px] md:h-auto md:min-h-[230px] md:flex-1 md:rounded-card-lg md:p-[30px]"
    >
      {icon}
      <span className="text-[20px] leading-[1.1] font-medium tracking-[-0.03em] md:text-[42px] md:leading-[1.04] md:tracking-[-0.04em]">
        {title}
      </span>
    </Card>
  );
}
