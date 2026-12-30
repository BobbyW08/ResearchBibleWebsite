"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, CalendarClock, ChevronRight, Lightbulb, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { PainPointTopic } from "@/lib/pain-points";
import SupportCallout from "@/components/marketing/pain-point-support-callout";
import { BackfireList, ContentBlocks } from "@/components/marketing/pain-point-content";

// Wireframe rebuild (PainPoint.dc.html) — replaces the old sticky-sidebar/TOC
// layout with the wireframe's single-column-plus-right-rail structure:
// breadcrumb -> quote-style headline -> Arvo intro -> interactive "What
// happens right before it?" tip picker -> Why this happens -> Go deeper /
// Get the guide -> right rail (other pain points + book-a-call callout).
// Presentational only: content still comes from Strapi via getHelpEntry(),
// unchanged.

// `icon` (a LucideIcon function component) can't cross the server→client
// boundary — this component is "use client", so its prop type omits `icon`
// entirely rather than accepting the full server-side PainPointTopic.
export type SidebarLayoutTopic = Omit<PainPointTopic, "icon">;

// "What happens right before it?" — up to the first 3 `tries` items, used
// as selectable trigger options. Per the plan's Review Focus: a pain point
// whose `tries` array has fewer than 3 items renders only as many option
// buttons as there are items (minimum 1), never empty/placeholder buttons.
function TriggerPicker({ items }: { items: PainPointTopic["tries"] }) {
  const options = items.slice(0, 3);
  const [activeIndex, setActiveIndex] = useState(0);

  if (options.length === 0) return null;
  const active = options[activeIndex];

  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <Lightbulb className="h-[18px] w-[18px] text-secondary" />
        <h2 className="text-xs font-semibold uppercase tracking-wide text-foreground">
          What happens right before it?
        </h2>
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((option, index) => (
          <button
            key={option.title}
            type="button"
            onClick={() => setActiveIndex(index)}
            className={cn(
              "rounded-full border px-4 py-2 text-sm font-medium transition-colors",
              activeIndex === index
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-foreground hover:border-primary/40",
            )}
          >
            {option.title}
          </button>
        ))}
      </div>
      {active && (
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{active.body}</p>
      )}
    </div>
  );
}

// Deep Dive link card — wireframe calls for a cover-thumbnail + eyebrow +
// title + teaser + "Read the Deep Dive →" treatment; the data model only
// gives this component a label/href pair (lib/pain-points.ts's LinkRef), so
// this renders the richer card chrome the wireframe wants using only the
// fields actually available, with no invented cover image or teaser copy.
function DeepDiveCard({ deepDive }: { deepDive: PainPointTopic["deepDive"] }) {
  if (!deepDive) return null;
  return (
    <Link
      href={deepDive.href}
      className="group flex items-center gap-4 rounded-xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/40"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <BookOpen className="h-5 w-5" />
      </span>
      <div className="flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Go deeper</p>
        <p className="font-heading text-base font-medium text-foreground">{deepDive.label}</p>
      </div>
      <ArrowRight className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

// Email-capture form for the right rail's "Get this as a PDF" card. Reuses
// the Long Guide gate's account-creation flow (/api/docs/account-gate,
// keyed by the paired Quick Guide's slug when one exists) - the same
// "create a free account, we'll email you a link" pattern, not a new one.
function PdfEmailCaptureCard({ quickGuideSlug }: { quickGuideSlug: string | null }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("submitting");
    try {
      const res = await fetch("/api/docs/account-gate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, slug: quickGuideSlug ?? undefined }),
      });
      if (!res.ok) throw new Error("request failed");
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  if (!quickGuideSlug) return null;

  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <p className="text-sm font-semibold text-foreground">Get this as a PDF.</p>
      <p className="mt-1 text-sm text-muted-foreground">Free account, instant download.</p>
      {status === "done" ? (
        <p className="mt-3 text-sm text-secondary">
          Check your email for a link to finish setting up your account.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-2">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          />
          <button
            type="submit"
            disabled={status === "submitting"}
            className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
          >
            {status === "submitting" ? "Sending…" : "Send me the guide"}
          </button>
          {status === "error" && (
            <p className="text-sm text-destructive">That didn&apos;t go through — try again.</p>
          )}
        </form>
      )}
    </div>
  );
}

function PainPointSidebarLayout({
  topic,
  quickGuideSlug,
}: {
  topic: SidebarLayoutTopic;
  quickGuideSlug?: string | null;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/common-pain-points" className="hover:text-foreground hover:underline">
          Common Pain Points
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-foreground">{topic.title}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="flex flex-col gap-6">
          {/* Hero photo - real art pending, see PainPoint.dc.html */}
          <div className="aspect-video w-full rounded-xl bg-muted" aria-hidden="true" />

          <div>
            <Badge variant="outline" className="mb-4 h-auto gap-1.5 px-3 py-1 text-xs">
              <MapPin className="h-3 w-3" />
              {topic.tag}
            </Badge>
            <h1 className="font-title text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              {topic.headline}
            </h1>
            <p className="mt-5 max-w-2xl font-subtitle text-lg leading-relaxed text-muted-foreground">
              {topic.intro}
            </p>
          </div>

          <TriggerPicker items={topic.tries} />

          <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wide text-foreground">
              Why this happens
            </h2>
            <ContentBlocks blocks={topic.whatHappening} />
          </section>

          {topic.backfires.length > 0 && (
            <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
              <h2 className="mb-4 text-xs font-semibold uppercase tracking-wide text-foreground">
                Why this usually makes it worse
              </h2>
              <BackfireList items={topic.backfires} />
            </section>
          )}

          <DeepDiveCard deepDive={topic.deepDive} />

          {/* Per Main wireframe (PainPoint.dc.html): "Want the Quick Guide
              version?" linking to the matching Quick Guide. Falls back to
              the Long Guide when no Quick Guide pair exists yet. */}
          {quickGuideSlug ? (
            <Link
              href={`/parent-guides/quick/${quickGuideSlug}`}
              className="flex flex-col items-start gap-2 rounded-xl bg-brand-gradient px-6 py-6 text-brand-offwhite shadow-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-title text-lg font-bold">Want the Quick Guide version?</p>
                <p className="mt-1 text-sm text-brand-offwhite/85">
                  A one-page printable summary — free with an account.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-sm font-semibold uppercase tracking-wide">
                Get the free guide
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ) : (
            topic.deepDive && (
              <Link
                href={topic.deepDive.href}
                className="flex flex-col items-start gap-2 rounded-xl bg-brand-gradient px-6 py-6 text-brand-offwhite shadow-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-title text-lg font-bold">Want the full picture?</p>
                  <p className="mt-1 text-sm text-brand-offwhite/85">
                    Read the full Deep Dive on {topic.deepDive.label}.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-sm font-semibold uppercase tracking-wide">
                  Read the full Deep Dive
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            )
          )}

          <section>
            <SupportCallout heading="When to get more support" text={topic.support} crisis={topic.crisis} />
          </section>
        </div>

        {/* Right rail — other pain points + book-a-call callout. No sticky
            in-page TOC nav here (the wireframe has none). */}
        <aside className="flex flex-col gap-6 lg:h-fit">
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-sm">
            <p className="text-sm font-semibold text-foreground">Ready to talk it through?</p>
            <Link
              href="https://cal.com/bobby-washburn/intro-call"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/85"
            >
              <CalendarClock className="h-4 w-4 shrink-0" />
              Book a session
            </Link>
            <Link
              href="/services#weekly-group"
              className="flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary/40"
            >
              Join a parent group
            </Link>
          </div>

          {topic.related.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Other pain points
              </p>
              <div className="flex flex-col gap-1">
                {topic.related.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-secondary hover:underline"
                  >
                    <ArrowRight className="h-4 w-4 shrink-0" />
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          )}

          <PdfEmailCaptureCard quickGuideSlug={quickGuideSlug ?? null} />
        </aside>
      </div>
    </div>
  );
}

export default PainPointSidebarLayout;
