export type BankStatus = "active" | "suspended";

export function BankStatusTag({ status }: { status: BankStatus }) {
  const active = status === "active";
  return (
    <span className={`shrink-0 rounded-full px-[13px] py-2 text-[14px] font-semibold ${active ? "bg-success-soft text-success" : "bg-warn-soft text-warn"}`}>
      {active ? "Active" : "Paused"}
    </span>
  );
}
