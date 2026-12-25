"use client";

import Image from "next/image";
import { buttonClasses } from "@/components/Button";
import { Card } from "@/components/Card";
import { useHome, type AppHome } from "@/lib/app";
import { showGroup } from "@/lib/blood";
import { firstName } from "@/lib/text";

type Hero = { href: string; label: string; big: string; lines: string[]; button: string };

// Sab se zaroori baat pehle: donor ki alert, phir apni request, phir baqi.
function pick(home: AppHome): Hero {
  const { alert, donor, request } = home;
  if (alert) {
    const lines = [alert.hospital.name];
    if (alert.distanceKm !== null) lines.push(`${alert.distanceKm} km away, about ${alert.etaMinutes} minutes`);
    const asked = alert.status === "sent";
    return { href: "/alerts", label: asked ? "Your group is needed now" : "You said you are coming", big: showGroup(alert.bloodGroup), lines, button: asked ? "I can help" : "Open" };
  }
  if (request && request.status !== "completed") {
    const searching = request.status === "searching";
    return {
      href: searching ? "/request/search" : "/request/track",
      label: "Your request",
      big: showGroup(request.bloodGroup),
      lines: [request.hospital, searching ? "Asking donors now" : request.status === "found" ? "A donor is on the way" : "The donor has arrived"],
      button: "See it",
    };
  }
  if (donor) return { href: "/profile", label: `Hi ${firstName(donor.name)}`, big: showGroup(donor.bloodGroup), lines: ["Nothing for you right now.", "We will ask when you can help."], button: "Your profile" };
  return { href: "/join", label: home.bank.senderName, big: "Donate", lines: ["One message can save a life.", "We only ask when your group is needed near you."], button: "Become a donor" };
}

export function HomeHero() {
  const { data, error } = useHome();
  const hero = data && pick(data);
  return (
    <Card
      href={hero?.href ?? "/home"}
      tone="accent"
      className="relative flex h-[258px] flex-col justify-between overflow-hidden rounded-[32px] p-[22px] md:h-auto md:min-h-[520px] md:flex-[3_1_560px] md:gap-10 md:rounded-card-lg md:p-9"
    >
      <span aria-hidden="true" className="contents">
        <Image
          src="/images/cell-1.png"
          alt=""
          width={236}
          height={236}
          priority
          className="cell-3d absolute -top-[34px] -right-[52px] size-[236px] md:hidden"
        />
        <span className="absolute -top-5 -right-10 hidden md:block">
          <span className="block animate-bob">
            <Image src="/images/cell-1.png" alt="" width={520} height={520} priority className="cell-3d block size-[520px]" />
          </span>
        </span>
      </span>
      <span className="relative text-[15px] font-semibold md:text-[18px]">
        {hero?.label ?? (error ? error.message : "Loading")}
      </span>
      <span className="relative flex flex-col gap-3.5 md:gap-[30px]">
        <span
          className={`numeral md:leading-[0.8] md:tracking-[-0.07em] ${hero?.big === "Donate" ? "text-[64px] md:text-[clamp(90px,11vw,160px)]" : "text-[88px] md:text-[clamp(130px,17vw,240px)]"}`}
        >
          {hero?.big ?? " "}
        </span>
        <span className="flex items-center justify-between gap-3 md:flex-wrap md:items-end md:gap-[18px]">
          <span className="text-[17px] leading-[1.3] md:text-[22px] md:leading-[1.35]">
            {hero?.lines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </span>
          {hero && <span className={buttonClasses("light", "md", "shrink-0 md:h-16 md:px-[34px] md:text-[19px]")}>{hero.button}</span>}
        </span>
      </span>
    </Card>
  );
}

