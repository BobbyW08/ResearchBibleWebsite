"use client";

import { useState } from "react";
import Link from "next/link";
import { Star } from "lucide-react";

export type LibraryPillar = "stabilize" | "connect" | "structure" | "adapt";

export interface LibraryCatalogEntry {
  slug: string;
  title: string;
  pillar: LibraryPillar | null;
  hasQuickGuide: boolean;
  read: boolean;
}

const PILLAR_FILTERS: { value: LibraryPillar | "all" | "saved"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "stabilize", label: "🔴 Stabilize" },
  { value: "connect", label: "🟡 Connect" },
  { value: "structure", label: "🟢 Structure" },
  { value: "adapt", label: "🔵 Adapt" },
];

const PILLAR_LABELS: Record<LibraryPillar, string> = {
  stabilize: "Stabilize",
  connect: "Connect",
  structure: "Structure",
  adapt: "Adapt",
};

export default function MemberLibraryBoard({
  catalog,
  initialSavedSlugs,
}: {
  catalog: LibraryCatalogEntry[];
  initialSavedSlugs: string[];
}) {
  const [filter, setFilter] = useState<LibraryPillar | "all" | "saved">("all");
  const [savedSlugs, setSavedSlugs] = useState<Set<string>>(new Set(initialSavedSlugs));
  const [pendingSlug, setPendingSlug] = useState<string | null>(null);

  async function toggleSaved(slug: string) {
    if (pendingSlug) return;
    setPendingSlug(slug);
    const wasSaved = savedSlugs.has(slug);
    setSavedSlugs((prev) => {
      const next = new Set(prev);
      if (wasSaved) next.delete(slug);
      else next.add(slug);
      return next;
    });
    try {
      const res = await fetch("/api/account/library/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      if (!res.ok) throw new Error("request failed");
    } catch {
      // Revert on failure - the star is the only feedback the visitor gets.
      setSavedSlugs((prev) => {
        const next = new Set(prev);
        if (wasSaved) next.add(slug);
        else next.delete(slug);
        return next;
      });
    } finally {
      setPendingSlug(null);
    }
  }

  const filtered = catalog.filter((g) => {
    if (filter === "all") return true;
    if (filter === "saved") return savedSlugs.has(g.slug);
    return g.pillar === filter;
  });

  return (
    <div>
      <div className="mt-6 flex flex-wrap gap-2">
        {PILLAR_FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setFilter(f.value)}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
              filter === f.value
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-foreground hover:bg-muted"
            }`}
          >
            {f.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setFilter("saved")}
          className={`ml-auto flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
            filter === "saved"
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-background text-foreground hover:bg-muted"
          }`}
        >
          <Star className="h-3.5 w-3.5" fill="currentColor" />
          Saved
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 rounded-lg border border-border bg-card p-8 text-center">
          <p className="text-base text-muted-foreground">
            {filter === "saved" ? "Nothing saved yet." : "No guides in this category yet."}
          </p>
        </div>
      ) : (
        <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((g) => {
            const saved = savedSlugs.has(g.slug);
            return (
              <div
                key={g.slug}
                className="flex flex-col gap-2 rounded-lg border border-border bg-card p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  {g.pillar && (
                    <span className="text-xs font-medium text-muted-foreground">
                      {PILLAR_LABELS[g.pillar]}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleSaved(g.slug)}
                    aria-pressed={saved}
                    aria-label={saved ? "Unsave this guide" : "Save this guide"}
                    className="text-muted-foreground transition hover:text-primary disabled:opacity-60"
                  >
                    <Star
                      className={`h-4 w-4 ${saved ? "text-primary" : ""}`}
                      fill={saved ? "currentColor" : "none"}
                    />
                  </button>
                </div>
                <Link
                  href={`/parent-guides/long/${g.slug}`}
                  className="font-heading text-base font-medium text-foreground hover:text-primary"
                >
                  {g.title}
                </Link>
                <p className="text-xs text-muted-foreground">
                  Long Guide{g.hasQuickGuide ? " · Quick Guide" : ""}
                </p>
                <p className="text-xs font-medium text-secondary">
                  {g.read ? "✓ Read" : "Not started yet"}
                </p>
                <Link
                  href={`/parent-guides/long/${g.slug}`}
                  className="mt-1 self-start rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground transition hover:border-primary/40"
                >
                  Open
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
