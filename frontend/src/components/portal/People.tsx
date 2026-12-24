"use client";

import { useState } from "react";
import { Button } from "@/components/Button";
import { Initials } from "./Initials";

export type Person = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "staff";
  state: "invited" | "active" | "off";
  lastLoginAt: string | null;
};

const STATES: Record<Person["state"], { label: string; className: string }> = {
  invited: { label: "Not joined yet", className: "bg-warn-soft text-warn" },
  active: { label: "Active", className: "bg-success-soft text-success" },
  off: { label: "Access off", className: "bg-chip text-nav-muted" },
};

const ROLES = { admin: "Admin", staff: "Staff" };

type PeopleProps = {
  people: Person[];
  me?: string;
  onNewLink: (person: Person) => Promise<void>;
  onToggle?: (person: Person) => Promise<void>;
};

const ROW_BUTTON = "h-11 px-4 text-[14px]";

export function People({ people, me, onNewLink, onToggle }: PeopleProps) {
  // Kaunsa button chal raha hai ("<id>:link" / "<id>:toggle"). Tab tak baaqi row buttons band.
  const [pending, setPending] = useState<string | null>(null);

  async function act(key: string, action: () => Promise<void>) {
    setPending(key);
    try {
      await action();
    } finally {
      setPending(null);
    }
  }

  return (
    <ul className="flex flex-col">
      {people.map((p) => {
        const state = STATES[p.state];
        return (
          <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line py-3.5 first:border-t-0">
            <Initials name={p.name} size={50} />
            <span className="flex min-w-0 flex-1 basis-[190px] flex-col gap-1">
              <b className="text-[17px] font-semibold">
                {p.name}
                {p.id === me && <span className="font-normal text-muted"> (you)</span>}
              </b>
              <span className="text-[14px] break-words text-muted">
                {ROLES[p.role]}, {p.email}
              </span>
            </span>
            <span className={`shrink-0 rounded-full px-[13px] py-2 text-[14px] font-semibold ${state.className}`}>{state.label}</span>
            <span className="flex gap-2">
              {p.state !== "off" && (
                <Button
                  type="button"
                  variant="chip"
                  size="custom"
                  className={ROW_BUTTON}
                  loading={pending === `${p.id}:link`}
                  loadingText="Making link"
                  disabled={pending !== null}
                  onClick={() => act(`${p.id}:link`, () => onNewLink(p))}
                >
                  {p.state === "invited" ? "New link" : "Reset password"}
                </Button>
              )}
              {onToggle && p.id !== me && (
                <Button
                  type="button"
                  variant="chip"
                  size="custom"
                  className={ROW_BUTTON}
                  loading={pending === `${p.id}:toggle`}
                  loadingText={p.state === "off" ? "Turning on" : "Turning off"}
                  disabled={pending !== null}
                  onClick={() => act(`${p.id}:toggle`, () => onToggle(p))}
                >
                  {p.state === "off" ? "Turn on" : "Turn off"}
                </Button>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
