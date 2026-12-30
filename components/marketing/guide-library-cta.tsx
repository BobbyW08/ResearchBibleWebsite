"use client";

import { type FormEvent, useState } from "react";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// The homepage's "Get every Guide — free" band (Main.dc.html). Starts the
// same account-creation flow as the Long Guide gate's email step
// (components/marketing/deep-dive-gate.tsx), just with no specific guide
// slug attached - app/api/docs/account-gate/route.ts accepts that and sends
// the visitor to /account/library once they finish.
export default function GuideLibraryCta() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!EMAIL_RE.test(email)) {
      setStatus("error");
      return;
    }
    setStatus("submitting");
    try {
      const res = await fetch("/api/docs/account-gate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) throw new Error("request failed");
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="bg-brand-gradient py-20 text-white sm:py-24">
      <div className="mx-auto grid max-w-5xl grid-cols-1 items-center gap-12 px-4 sm:px-8 lg:grid-cols-2">
        <div>
          <h2 className="font-heading text-3xl font-medium tracking-tight">
            Get every Long Guide &amp; Quick Guide — free.
          </h2>
          <p className="mt-4 max-w-md text-sm text-white/80">
            Create a free account and unlock the full research-backed library: a Long Guide and a
            Quick Guide for every topic, from ADHD to teen autonomy.
          </p>
          {status === "done" ? (
            <p className="mt-6 max-w-sm text-sm font-medium text-white">
              Check your email for a link to finish setting up your account.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 flex max-w-md flex-col gap-2 sm:flex-row">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                aria-label="Email address"
                className="h-12 flex-1 rounded-md border-none px-4 text-sm text-foreground"
              />
              <button
                type="submit"
                disabled={status === "submitting"}
                className="h-12 shrink-0 rounded-md bg-brand-black px-5 text-sm font-semibold text-white transition hover:bg-brand-black/90 disabled:opacity-60"
              >
                {status === "submitting" ? "Sending…" : "Create my account"}
              </button>
            </form>
          )}
          {status === "error" && (
            <p className="mt-2 text-sm text-white">
              That didn&apos;t go through — check the email and try again.
            </p>
          )}
        </div>

        <div className="hidden grid-cols-3 gap-3.5 lg:grid">
          {[0, 1, 2].map((col) => (
            <div key={col} className="flex flex-col gap-3.5">
              {GUIDE_PREVIEW_COLUMNS[col].map((title) => (
                <div
                  key={title}
                  className="rounded-lg bg-white/10 p-4 text-xs font-medium leading-snug text-white/90"
                >
                  {title}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Decorative preview-card titles for the three reel columns - a
// representative sample, not the live catalog (no animation/scroll-reel
// behavior built yet; this is a static placement of real guide titles).
const GUIDE_PREVIEW_COLUMNS: string[][] = [
  ["Understanding ADHD", "De-Escalation & Crisis Planning", "Parental Self-Care"],
  ["Understanding Child Behavior", "Structure & Routines", "Communication"],
  ["Teen Autonomy & Identity", "Anxiety & Depression in Children", "Co-Parenting"],
];
