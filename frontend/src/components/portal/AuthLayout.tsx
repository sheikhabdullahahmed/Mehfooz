import type { ReactNode } from "react";
import { Cell } from "@/components/Cell";
import { Brand } from "@/components/Header";

type AuthLayoutProps = { label: string; title: string; text: string; children: ReactNode };

// Login aur password screens: baayein kaala card jo batata hai ye kaunsa portal hai, daayein form.
export function AuthLayout({ label, title, text, children }: AuthLayoutProps) {
  return (
    <main className="flex min-h-screen flex-col gap-3 p-3 md:flex-row md:gap-[18px] md:p-7">
      <section className="relative flex min-h-[300px] flex-col justify-between gap-10 overflow-hidden rounded-card-lg bg-ink p-6 text-white md:flex-[1_1_0] md:p-9">
        <span aria-hidden="true" className="contents">
          <span className="glow absolute -right-[160px] -bottom-[220px] size-[640px]" />
          <span className="absolute -right-[70px] -bottom-[70px] block animate-bob md:-right-[60px] md:-bottom-[60px]">
            <Cell kind={1} size={420} className="size-[200px] md:size-[420px]" />
          </span>
        </span>
        <div className="relative flex items-center justify-between gap-3">
          <Brand href="/" />
          <span className="rounded-full bg-panel px-4 py-2.5 text-[14px] font-semibold">{label}</span>
        </div>
        <div className="relative flex max-w-[460px] flex-col gap-4 md:mb-auto md:pt-[8vh]">
          <h1 className="text-[clamp(40px,4.8vw,68px)] leading-none font-medium tracking-[-0.055em]">{title}</h1>
          <p className="max-w-[380px] text-[17px] leading-[1.45] text-on-ink max-md:max-w-[230px]">{text}</p>
        </div>
      </section>
      <section className="flex flex-col justify-center rounded-card-lg bg-white p-6 md:flex-[1_1_0] md:p-9">
        <div className="mx-auto w-full max-w-[420px]">{children}</div>
      </section>
    </main>
  );
}
