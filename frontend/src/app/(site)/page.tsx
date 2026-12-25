import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { CallLink } from "@/components/CallLink";
import { buttonClasses } from "@/components/Button";
import { Cell } from "@/components/Cell";
import { Brand } from "@/components/Header";
import { ArrowUpRightIcon, CheckIcon, PhoneIcon, UserIcon } from "@/components/icons";
import { client } from "@/config/client";
import { RadarMotion } from "@/components/RadarMotion";
import { GroupMatches } from "./GroupMatches";

export const metadata: Metadata = {
  title: { absolute: `${client.name}: one request, we find the donor` },
  description: `Request blood once and ${client.name} keeps asking nearby donors until someone comes. No calls, no WhatsApp groups.`,
};

const NAV = [
  { href: "#how", label: "How it works" },
  { href: "#donate", label: "Donate" },
  { href: "#banks", label: "For blood banks" },
];

// Neeche ke cards sirf samjhane ki misaal hain: kisi asli ya farzi shakhs ka naam nahi.
function Person({ size, className = "bg-chip text-ink" }: { size: number; className?: string }) {
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full ${className}`} style={{ width: size, height: size }}>
      <UserIcon size={Math.round(size * 0.44)} />
    </span>
  );
}

export default function LandingPage() {
  return (
    <main className="mx-auto flex max-w-[1392px] flex-col gap-4 p-3 md:gap-6 md:p-6">
      <Hero />
      <HowItWorks />
      <Donate />
      <ForBloodBanks />
      <footer className="flex flex-wrap justify-between gap-3.5 px-3 pt-3.5 pb-6 text-[15px] text-muted">
        <span>
          {client.name}, {client.cities[0]}
        </span>
        <span>
          In immediate danger? Call <CallLink phone="1122" name="emergency services">1122</CallLink>.
        </span>
      </footer>
    </main>
  );
}

function Hero() {
  return (
    <section className="relative flex min-h-[760px] flex-col justify-between gap-[60px] overflow-hidden rounded-[36px] bg-ink px-5 pt-5 pb-5 text-white md:min-h-[800px] md:rounded-card-lg md:px-9 md:pt-6 md:pb-10">
      <span aria-hidden="true" className="contents">
        <span className="glow absolute top-10 -right-[60px] size-[760px]" />
        <Cell kind={2} size={210} className="absolute top-[130px] right-[600px] opacity-75 blur-[5px] max-lg:hidden" />
        <Cell kind={3} size={150} className="absolute top-24 right-5 opacity-85 blur-[3px] max-md:hidden" />
        <span className="absolute top-[100px] -right-24 block animate-bob md:top-32 md:right-14">
          <Cell kind={1} size={570} className="size-[270px] md:size-[570px]" />
        </span>
        <Cell kind={3} size={260} className="absolute -right-[60px] -bottom-10 blur-[7px]" />
      </span>

      <header className="relative flex flex-wrap items-center justify-between gap-3.5">
        <Brand href="/" />
        <nav aria-label="Main" className="flex flex-wrap gap-1 rounded-full bg-white/10 p-[5px] text-[15px] max-md:order-last max-md:w-full max-md:justify-center">
          {NAV.map((item) => (
            <a key={item.href} href={item.href} className="rounded-full px-2 py-[11px] max-md:text-[13px] md:px-[18px]">
              {item.label}
            </a>
          ))}
        </nav>
        <Link href="/login" className="flex h-[46px] items-center rounded-full bg-white px-5 text-[15px] font-semibold text-ink">
          Staff login
        </Link>
      </header>

      <div className="relative flex flex-wrap items-end justify-between gap-9">
        <div className="flex max-w-[760px] flex-[1_1_520px] flex-col gap-5 max-md:min-w-0 max-md:basis-full md:gap-[30px]">
          <h1 className="text-[clamp(50px,7.2vw,104px)] leading-[0.94] font-medium tracking-[-0.06em]">One request. We find the donor.</h1>
          <p className="max-w-[470px] text-[18px] leading-[1.45] text-on-ink md:text-[20px]">
            No calls, no WhatsApp groups. If one donor stays silent, the next is already being asked.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/request" className={buttonClasses("primary", "custom", "h-[62px] px-[30px] text-[18px]")}>
              Request blood
            </Link>
            <Link href="/join" className="flex h-[62px] items-center rounded-full border-[1.5px] border-[#77776F] px-[30px] text-[18px] font-semibold">
              Become a donor
            </Link>
          </div>
        </div>

        <div className="flex flex-[0_1_370px] flex-col gap-4 rounded-card bg-white p-5 text-ink max-md:basis-full">
          <div className="flex items-center gap-3">
            <Person size={54} />
            <span className="flex flex-1 flex-col gap-[3px]">
              <b className="text-[17px] font-semibold">A donor said yes</b>
              <span className="text-[14px] text-muted">2 minutes after the request</span>
            </span>
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
              <CheckIcon size={22} />
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-[#E6E6E2] pt-3.5 text-[14px]">
            <span className="text-muted">19 others can stand down</span>
            <span aria-hidden="true" className="flex pr-[9px]">
              {[6, 3, 4, 5].map((n) => (
                <Person key={n} size={36} className="-mr-[9px] border-2 border-white bg-chip text-ink" />
              ))}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section id="how" className="flex flex-col gap-9 pt-10 md:pt-[70px]">
      <h2 className="max-w-[860px] px-3 text-[clamp(38px,5vw,68px)] leading-[1.04] font-medium tracking-[-0.055em]">
        You send it once. It keeps going until someone comes.
      </h2>
      <div className="flex flex-wrap gap-4 md:gap-6">
        <Step
          className="bg-white"
          title="Sign in with your phone, then tap"
          text="No password. Pick the group, units and hospital. It takes under a minute."
          textClassName="text-muted"
        >
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-3 self-end rounded-[24px_24px_6px_24px] bg-accent px-[18px] py-4 text-on-accent">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-accent">
                <PhoneIcon size={20} />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="text-[13px] opacity-80">Your code</span>
                <span aria-label="Example code" className="numeral text-[22px] tracking-[0.22em]">482 917</span>
              </span>
              <span className="ml-1 flex size-7 shrink-0 items-center justify-center rounded-full bg-white/20">
                <CheckIcon size={16} />
              </span>
            </div>
            <dl className="flex flex-col gap-3 rounded-[24px_24px_24px_6px] bg-tile p-[18px] text-[15px]">
              <Detail label="Group" value="B+" />
              <Detail label="Units" value="1" />
              <Detail label="Hospital" value="Liaquat National" />
            </dl>
          </div>
        </Step>

        <Step
          className="bg-ink text-white"
          title="It asks, then asks wider"
          text="The 10 closest donors first. No reply in a minute, and it reaches 10 more."
          textClassName="text-on-ink-muted"
        >
          <div aria-hidden="true" className="relative h-[250px]">
            <span className="absolute top-1/2 left-1/2 -m-[180px] size-[360px] rounded-full border border-[#3A3A37]" />
            <span className="absolute top-1/2 left-1/2 -m-[110px] size-[220px] rounded-full border border-ring-1" />
            <span className="absolute top-1/2 left-1/2">
              <RadarMotion size={360} orbits={[220, 360]} cell={22} />
            </span>
            <span className="absolute top-1/2 left-1/2 -m-[60px] block animate-bob">
              <Cell kind={1} size={120} />
            </span>
            {[
              { size: 62, at: "top-[4%] left-[72%]" },
              { size: 56, at: "top-[16%] left-[12%]" },
              { size: 52, at: "top-[72%] left-[20%]" },
              { size: 56, at: "top-[62%] left-[78%]" },
            ].map((p, i) => (
              <span key={p.at} className={`donor-dot absolute rounded-full ${p.at}`} style={{ animationDelay: `${i * 0.15}s, ${0.5 + i * 0.5}s, ${i * 0.7}s` }}>
                <Person size={p.size} className="border-[3px] border-ink bg-panel text-white" />
              </span>
            ))}
          </div>
        </Step>

        <Step
          className="bg-blush"
          title="Watch them arrive"
          text="You see who is coming and when. If they get stuck, the search starts again."
          textClassName="text-blush-ink"
        >
          <div className="flex flex-col gap-4 rounded-[26px] bg-white p-[18px]">
            <span className="flex items-center gap-3">
              <Person size={52} />
              <span className="flex flex-1 flex-col gap-[3px]">
                <b className="text-[17px] font-semibold">Your donor is coming</b>
                <span className="text-[14px] text-muted">
                  B+ donor, 7 km
                </span>
              </span>
            </span>
            <span className="numeral text-[64px]">12 min</span>
            <span aria-hidden="true" className="h-2.5 rounded-full bg-chip">
              <span className="block h-2.5 w-[38%] rounded-full bg-accent" />
            </span>
          </div>
        </Step>
      </div>
    </section>
  );
}

type StepProps = { className: string; title: string; text: string; textClassName: string; children: ReactNode };

function Step({ className, title, text, textClassName, children }: StepProps) {
  return (
    <article
      className={`relative flex min-h-[470px] min-w-0 flex-[1_1_320px] flex-col justify-between gap-[26px] overflow-hidden rounded-[36px] p-7 max-md:basis-full max-md:p-5 ${className}`}
    >
      {children}
      <div className="relative flex flex-col gap-2.5">
        <h3 className="text-[28px] leading-[1.1] font-medium tracking-[-0.04em]">{title}</h3>
        <p className={`text-[16px] leading-normal ${textClassName}`}>{text}</p>
      </div>
    </article>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}

function Donate() {
  return (
    <section id="donate" className="flex flex-wrap items-center gap-11 rounded-[36px] bg-white px-5 py-9 md:rounded-card-lg md:px-11 md:py-12">
      <div className="flex flex-[1_1_380px] flex-col gap-[22px] max-md:min-w-0 max-md:basis-full">
        <h2 className="text-[clamp(36px,4.2vw,58px)] leading-[1.04] font-medium tracking-[-0.055em]">
          Your group is needed more often than you think.
        </h2>
        <p className="max-w-[430px] text-[18px] leading-normal text-muted">
          Alerts come only from licensed blood banks, only near your home or work. Pause them any time.
        </p>
        <Link href="/join" className={buttonClasses("dark", "custom", "h-[58px] self-start px-7 text-[17px]")}>
          Join as a donor
          <ArrowUpRightIcon size={18} />
        </Link>
      </div>
      <GroupMatches />
    </section>
  );
}

function ForBloodBanks() {
  return (
    <section
      id="banks"
      className="relative flex flex-wrap items-end justify-between gap-9 overflow-hidden rounded-[36px] bg-accent px-5 py-9 text-on-accent md:rounded-card-lg md:px-11 md:py-12"
    >
      <span aria-hidden="true" className="contents">
        <Cell kind={3} size={420} className="absolute -top-[90px] -right-[70px] max-md:-top-[120px] max-md:-right-[120px] max-md:size-[260px]" />
      </span>
      <div className="relative flex max-w-[720px] flex-[1_1_480px] flex-col gap-5 max-md:min-w-0 max-md:basis-full max-md:pt-24">
        <h2 className="text-[clamp(38px,5vw,68px)] leading-[1.04] font-medium tracking-[-0.055em]">Run it under your own name.</h2>
        <p className="max-w-[520px] text-[19px] leading-normal">
          Your logo, your color, your donors. Staff only step in when the system finds no one.
        </p>
      </div>
      <Link href="/login" className={buttonClasses("light", "custom", "relative h-[62px] px-7 text-[18px]")}>
        Blood bank sign in
        <ArrowUpRightIcon size={18} />
      </Link>
    </section>
  );
}
