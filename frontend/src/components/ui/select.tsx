"use client";

import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { Select as SelectPrimitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// shadcn Select (Radix), hamare design tokens ke saath: safed list, gol kone, ink rang.
// Keyboard, screen reader aur phone par sahi jagah khulna Radix sambhalta hai.
//
// <Select value={id} onValueChange={setId}>
//   <SelectTrigger aria-label="Hospital"><SelectValue placeholder="Pick a hospital" /></SelectTrigger>
//   <SelectContent>{list.map((h) => <SelectItem key={h.id} value={h.id}>{h.name}</SelectItem>)}</SelectContent>
// </Select>

export const Select = SelectPrimitive.Root;
export const SelectGroup = SelectPrimitive.Group;
export const SelectValue = SelectPrimitive.Value;

export function SelectTrigger({ className, children, ...props }: ComponentProps<typeof SelectPrimitive.Trigger>) {
  return (
    <SelectPrimitive.Trigger
      className={cn(
        "flex h-[46px] min-w-0 items-center justify-between gap-2 rounded-full px-3.5 text-left font-normal whitespace-nowrap transition-colors outline-none",
        "hover:bg-tile focus-visible:bg-tile data-[state=open]:bg-tile data-[placeholder]:text-muted",
        "disabled:cursor-not-allowed disabled:opacity-60 md:h-12 [&>span]:truncate",
        className,
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <ChevronDownIcon className="size-[18px] shrink-0 text-muted transition-transform duration-200 [[data-state=open]>&]:rotate-180" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

export function SelectContent({ className, children, position = "popper", ...props }: ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        position={position}
        sideOffset={6}
        className={cn(
          "select-pop relative z-50 max-h-(--radix-select-content-available-height) min-w-[220px] overflow-hidden rounded-[22px] bg-white text-ink",
          "shadow-[0_18px_50px_-12px_rgba(17,17,17,0.28),0_0_0_1px_var(--color-line)]",
          position === "popper" && "w-(--radix-select-trigger-width) origin-(--radix-select-content-transform-origin)",
          className,
        )}
        {...props}
      >
        <SelectPrimitive.ScrollUpButton className="flex h-8 items-center justify-center text-muted">
          <ChevronUpIcon className="size-4" />
        </SelectPrimitive.ScrollUpButton>
        <SelectPrimitive.Viewport className="p-1.5">{children}</SelectPrimitive.Viewport>
        <SelectPrimitive.ScrollDownButton className="flex h-8 items-center justify-center text-muted">
          <ChevronDownIcon className="size-4" />
        </SelectPrimitive.ScrollDownButton>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

export function SelectLabel({ className, ...props }: ComponentProps<typeof SelectPrimitive.Label>) {
  return <SelectPrimitive.Label className={cn("px-3.5 pt-2.5 pb-1.5 text-[13px] font-semibold text-muted", className)} {...props} />;
}

export function SelectItem({ className, children, ...props }: ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      className={cn(
        "relative flex h-12 w-full cursor-default items-center gap-2.5 rounded-[16px] pr-10 pl-3.5 text-[16px] outline-none select-none",
        "data-[highlighted]:bg-tile data-[state=checked]:font-semibold data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        className,
      )}
      {...props}
    >
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      <span className="absolute right-3 flex size-6 items-center justify-center rounded-full bg-ink text-white opacity-0 [[data-state=checked]>&]:opacity-100">
        <SelectPrimitive.ItemIndicator>
          <CheckIcon className="size-3.5" strokeWidth={3} />
        </SelectPrimitive.ItemIndicator>
      </span>
    </SelectPrimitive.Item>
  );
}

export function SelectSeparator({ className, ...props }: ComponentProps<typeof SelectPrimitive.Separator>) {
  return <SelectPrimitive.Separator className={cn("mx-2 my-1 h-px bg-line", className)} {...props} />;
}
