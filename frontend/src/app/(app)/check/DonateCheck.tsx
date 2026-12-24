"use client";

import { useState } from "react";
import { BackLink } from "@/components/BackLink";
import { ButtonLink } from "@/components/Button";
import { Cell } from "@/components/Cell";
import { Segments } from "@/components/Segments";

// good: wo jawab jis par donor aage ja sakta hai. Koi aur jawab ho to staff se poochna hai.
const DONATE_QUESTIONS: { question: string; hint: string; good: "yes" | "no" }[] = [
  { question: "Do you feel well today?", hint: "No fever, cough or infection.", good: "yes" },
  { question: "Have you given blood recently?", hint: "Your body needs time to recover.", good: "no" },
  { question: "Taking any medicine?", hint: "Some are fine. Staff need to know.", good: "no" },
];

const START = { step: 0, askStaff: false };

// Ye sirf pehli chhaan-been hai. Aakhri faisla hamesha blood bank ka staff karta hai.
export function DonateCheck() {
  const [{ step, askStaff }, setState] = useState(START);
  const current = DONATE_QUESTIONS[step];

  function answer(value: "yes" | "no") {
    setState({ step: step + 1, askStaff: askStaff || value !== current.good });
  }

  let title = current?.question;
  let detail = current?.hint;
  if (!current) {
    title = askStaff ? "Ask the staff before you travel." : "Looks good so far.";
    detail = askStaff
      ? "One of your answers may matter. Call the blood bank and they will tell you."
      : "The blood bank makes the final check when you arrive.";
  }

  return (
    <section className="flex flex-1 flex-col px-[18px] pt-5 pb-5 md:flex-[1_1_540px] md:justify-between md:gap-10 md:px-2.5 md:pt-[26px] md:pb-3.5">
      <div className="flex items-center gap-3.5 pb-1.5 md:pb-0">
        <BackLink href="/home" />
        <Segments
          colors={DONATE_QUESTIONS.map((_, i) => (i <= step ? "bg-accent" : "bg-track"))}
          className="flex-1 md:max-w-[420px]"
        />
      </div>

      <div aria-hidden="true" className="relative h-[300px] shrink-0 md:hidden">
        <span className="absolute top-[22px] left-1/2 -ml-[130px] block animate-bob">
          <Cell kind={2} size={260} />
        </span>
      </div>

      <div aria-live="polite" className="flex flex-col gap-4 pt-4 md:gap-6 md:pt-0">
        <h1 className="text-[46px] leading-[1.04] font-medium tracking-[-0.055em] md:text-[clamp(50px,7vw,100px)] md:leading-[0.95] md:tracking-[-0.065em]">
          {title}
        </h1>
        <p className="text-[17px] leading-[1.45] text-muted md:max-w-[480px] md:text-[22px]">{detail}</p>
      </div>

      <div className="mt-auto pt-4 md:mt-0 md:pt-0">
        {current ? (
          <div className="grid grid-cols-2 gap-2.5 md:max-w-[560px] md:gap-3.5">
            <AnswerButton onClick={() => answer("yes")} className="bg-ink text-white">
              Yes
            </AnswerButton>
            <AnswerButton onClick={() => answer("no")} className="bg-white text-ink">
              No
            </AnswerButton>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5 md:flex-row md:flex-wrap md:gap-3.5">
            {/* Page chhupne par bhi state rehti hai, is liye Done par bhi reset karte hain. */}
            <ButtonLink
              href="/home"
              size="custom"
              onClick={() => setState(START)}
              className="h-16 text-[18px] md:h-[76px] md:px-[54px] md:text-[21px]"
            >
              Done
            </ButtonLink>
            <button
              type="button"
              onClick={() => setState(START)}
              className="h-12 rounded-full text-[16px] font-semibold md:h-[76px] md:bg-white md:px-9 md:text-[19px]"
            >
              Start again
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function AnswerButton({ onClick, className, children }: { onClick: () => void; className: string; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-[84px] rounded-[30px] text-[22px] font-semibold md:h-[116px] md:rounded-card-lg md:text-[32px] ${className}`}
    >
      {children}
    </button>
  );
}
