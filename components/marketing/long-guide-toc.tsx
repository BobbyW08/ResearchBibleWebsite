"use client";

import { useEffect, useState } from "react";
import type { TocHeading } from "@/lib/blocks-toc";

// Sticky in-page table of contents for a Long Guide's top-level sections,
// matching DeepDive.dc.html's left-rail pill list. Tracks which section is
// in view via IntersectionObserver so the active pill follows scroll.
export default function LongGuideToc({ headings }: { headings: TocHeading[] }) {
  const [activeId, setActiveId] = useState<string | null>(headings[0]?.id ?? null);

  useEffect(() => {
    if (headings.length === 0) return;
    const elements = headings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length > 0) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-10% 0px -70% 0px" },
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [headings]);

  if (headings.length === 0) return null;

  return (
    <nav aria-label="On this page" className="flex flex-col gap-1 text-[13.5px]">
      {headings.map((h) => (
        <a
          key={h.id}
          href={`#${h.id}`}
          className={`border-l-2 py-1.5 pl-3 transition-colors ${
            activeId === h.id
              ? "border-primary font-semibold text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          {h.text}
        </a>
      ))}
    </nav>
  );
}
