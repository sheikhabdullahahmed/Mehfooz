"use client";

import { useEffect, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { Spinner } from "@/components/Spinner";
import type { ApiError } from "@/lib/api";

type PortalGateProps = { ready: boolean; error: ApiError | undefined; children: ReactNode };

// Jab tak backend tasdeeq na kare ke login sahi hai, portal ka kuch nahi dikhta.
export function PortalGate({ ready, error, children }: PortalGateProps) {
  const signedOut = error?.status === 401;

  useEffect(() => {
    if (signedOut) window.location.replace("/login");
  }, [signedOut]);

  if (ready && !signedOut) return children;
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-ground p-6 text-center text-[17px]">
      {error && !signedOut ? (
        <>
          <p role="alert">{error.message}</p>
          <Button type="button" variant="dark" onClick={() => window.location.reload()}>
            Try again
          </Button>
        </>
      ) : (
        // Wahi loader jo har button mein hai.
        <p role="status" className="flex flex-col items-center gap-3.5 text-[15px] font-semibold text-muted">
          <Spinner size={36} className="text-ink" />
          Opening your portal
        </p>
      )}
    </main>
  );
}
