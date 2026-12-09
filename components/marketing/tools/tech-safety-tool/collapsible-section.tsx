"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function CollapsibleSection({
  icon,
  title,
  subtitle,
  teaser,
  className,
  defaultOpen = false,
  children,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
  teaser: string;
  className: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="mt-6 print:mt-6">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className={cn(
          "flex w-full items-center gap-3.5 rounded-xl px-6 py-4 text-left text-white transition-colors print:pointer-events-none",
          className,
        )}
      >
        <div className="flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-full bg-white/20 font-heading text-sm font-extrabold">
          {icon}
        </div>
        <div className="flex-1">
          <h2 className="font-heading text-base font-bold">{title}</h2>
          <p className="text-xs opacity-75">{open ? subtitle : teaser}</p>
        </div>
        <ChevronDown
          className={cn("h-5 w-5 shrink-0 text-white/70 transition-transform print:hidden", !open && "-rotate-90")}
        />
      </button>
      <div className={cn("mt-4", !open && "hidden", "print:!block")}>{children}</div>
    </div>
  );
}
