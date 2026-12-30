"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import FaqAccordion, { type FaqItem } from "@/components/marketing/faq-accordion";

type FaqGroup = { value: string; label: string; items: FaqItem[] };

// FAQ.dc.html's pill row (All / per-category) filtering the grouped
// accordion below it. Client-side only - the groups themselves still come
// from the server-fetched FAQ global.
function FaqCategoryFilter({ groups }: { groups: FaqGroup[] }) {
  const [active, setActive] = useState<string | null>(null);
  const visibleGroups = active ? groups.filter((group) => group.value === active) : groups;

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActive(null)}
          className={cn(
            "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
            active === null
              ? "border-brand-black bg-brand-black text-white"
              : "border-border text-muted-foreground hover:border-foreground",
          )}
        >
          All
        </button>
        {groups.map((group) => (
          <button
            key={group.value}
            type="button"
            onClick={() => setActive(group.value)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
              active === group.value
                ? "border-brand-black bg-brand-black text-white"
                : "border-border text-muted-foreground hover:border-foreground",
            )}
          >
            {group.label}
          </button>
        ))}
      </div>

      <div className="mt-7 flex flex-col gap-10">
        {visibleGroups.map((group) => (
          <section key={group.value}>
            <h2 className="font-heading text-lg font-medium text-foreground">{group.label}</h2>
            <FaqAccordion items={group.items} />
          </section>
        ))}
      </div>
    </div>
  );
}

export default FaqCategoryFilter;
