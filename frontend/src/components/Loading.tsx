import type { ReactNode } from "react";
import { Button } from "./Button";
import { Spinner } from "./Spinner";

// Data aane tak, ya na aa sake to "Try again".
export function Loading({ label, error, onRetry, className = "" }: { label: string; error?: Error; onRetry?: () => unknown; className?: string }) {
  return (
    <section className={`flex min-h-[50vh] flex-1 flex-col items-center justify-center gap-4 text-center text-[17px] ${className}`}>
      {error ? (
        <>
          <p role="alert">{error.message}</p>
          <Button type="button" variant="light" onClick={() => onRetry?.()}>Try again</Button>
        </>
      ) : (
        <p role="status" className="flex flex-col items-center gap-3.5 text-[15px] font-semibold">
          <Spinner size={36} />
          {label}
        </p>
      )}
    </section>
  );
}

export function Empty({ title, children, className = "" }: { title: string; children?: ReactNode; className?: string }) {
  return (
    <section className={`flex min-h-[340px] flex-1 flex-col items-center justify-center gap-4 rounded-card bg-white p-8 text-center ${className}`}>
      <h2 className="text-[28px] leading-[1.1] font-medium tracking-[-0.04em]">{title}</h2>
      {children}
    </section>
  );
}
