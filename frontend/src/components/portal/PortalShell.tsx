"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { Spinner } from "@/components/Spinner";
import { api, errorText, openFresh } from "@/lib/api";
import { Initials } from "./Initials";

export type PortalLink = { key: string; label: string; href: string };

type PortalShellProps = {
  // Kaunsa portal hai: naam ke neeche likha rehta hai.
  portal: "staff" | "admin";
  label: string;
  home: string;
  brand: { name: string; logo: string | null };
  user: { name: string; detail: string };
  nav: PortalLink[];
  menu?: PortalLink[];
  active: string | null;
  actions?: ReactNode;
  children: ReactNode;
};

// Dono portals (blood bank staff aur super admin) ka header aur page ka dhancha.
export function PortalShell({ portal, label, home, brand, user, nav, menu = [], active, actions, children }: PortalShellProps) {
  return (
    <div className="flex min-h-screen flex-col gap-[22px] bg-ground px-4 pt-[22px] pb-7 md:px-7">
      <header className="flex flex-wrap items-center justify-between gap-3.5">
        <Link href={home} className="flex min-w-0 items-center gap-[9px]">
          {brand.logo ? <Image src={brand.logo} alt="" width={32} height={32} className="-m-0.5 size-8" /> : <Initials name={brand.name} size={36} className="bg-accent text-on-accent" />}
          <span className="flex min-w-0 flex-col">
            <b className="max-w-[230px] truncate text-[18px] font-semibold tracking-[-0.03em] max-md:max-w-[170px]">{brand.name}</b>
            <span className="text-[13px] text-muted">{label}</span>
          </span>
        </Link>
        <nav aria-label="Main" className="flex gap-1 rounded-full bg-white p-[5px] max-md:order-last max-md:w-full max-md:justify-between">
          {nav.map((item) => {
            const on = item.key === active;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={on ? "page" : undefined}
                className={`rounded-full px-[22px] py-3 text-center text-[15px] font-semibold ${on ? "bg-ink text-white" : "text-nav-muted"}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-2.5">
          {actions}
          <UserMenu portal={portal} user={user} links={menu} />
        </div>
      </header>
      <main className="flex flex-1 flex-col gap-[22px]">{children}</main>
    </div>
  );
}

const MENU_ITEM = "rounded-[16px] px-4 py-3 text-left text-[15px] font-semibold hover:bg-tile";

function UserMenu({ portal, user, links }: { portal: "staff" | "admin"; user: { name: string; detail: string }; links: PortalLink[] }) {
  const id = useId();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setSigningOut(true);
    try {
      await api("/auth/logout", { method: "POST", body: { portal } });
      openFresh("/login");
    } catch (e) {
      setError(errorText(e));
      setSigningOut(false);
    }
  }

  return (
    <>
      <button type="button" popoverTarget={id} aria-label={`${user.name}, menu`} className="flex rounded-full">
        <Initials name={user.name} className="bg-ink text-white" />
      </button>
      <div
        id={id}
        popover="auto"
        className="fixed top-[78px] right-4 left-auto m-0 w-[270px] rounded-card border-0 bg-white p-3 text-ink shadow-[0_20px_50px_rgba(0,0,0,0.18)] md:right-7"
      >
        <div className="flex flex-col gap-1 px-4 pt-2 pb-3">
          <b className="text-[17px] font-semibold">{user.name}</b>
          <span className="text-[14px] break-words text-muted">{user.detail}</span>
        </div>
        <div className="flex flex-col border-t border-line pt-2">
          {links.map((link) => (
            <Link
              key={link.key}
              href={link.href}
              className={MENU_ITEM}
              // Pichla page chhup kar maujood rehta hai, is liye menu khud band karna parta hai.
              onClick={(e) => e.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover()}
            >
              {link.label}
            </Link>
          ))}
          <button type="button" onClick={signOut} disabled={signingOut} aria-busy={signingOut || undefined} className={`${MENU_ITEM} flex items-center gap-2.5 aria-busy:cursor-wait`}>
            {signingOut && <Spinner size={18} />}
            {signingOut ? "Signing out" : "Sign out"}
          </button>
          {error && <span role="alert" className="px-4 pb-2 text-[14px]">{error}</span>}
        </div>
      </div>
    </>
  );
}
