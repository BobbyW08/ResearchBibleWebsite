"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const CHIPS = [
  { tone: "do" as const, text: "Set the rule before the incident, not during it" },
  { tone: "do" as const, text: "Let them earn access back by showing the behavior you want" },
  { tone: "dont" as const, text: "Negotiate once the consequence has started" },
  { tone: "dont" as const, text: "Announce a punishment you won't actually enforce" },
];

const SCRIPTS = [
  {
    label: "Applying it:",
    text: "I'm turning off your internet right now because [specific behavior]. It comes back when [specific condition]. I'm not going to argue about this.",
  },
  {
    label: "When they find a workaround:",
    text: "You found a way around the restriction. That's now a trust issue, not just a screen time issue. The consequence is longer now.",
  },
  {
    label: "When they remove parental controls:",
    text: "You removed yourself from the parental controls. Until they're back in place and we've talked about why, this device stays with me. This isn't a negotiation.",
  },
  {
    label: "When they say you're spying:",
    text: "These aren't spy tools — they're safety guardrails. As you show me you can handle more independence, I give you more. That's how this works.",
  },
];

export function ConsequenceFramework() {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-2xl border border-amber-200 bg-card p-5 shadow-sm sm:p-6">
      <div className="mb-3">
        <h2 className="font-heading text-base font-bold text-foreground">
          Using This as a Consequence &mdash; and a Reward
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          The 60-second version. Read the scripts below if you want more.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {CHIPS.map((chip) => (
          <div
            key={chip.text}
            className={cn(
              "rounded-lg border px-3 py-2 text-xs",
              chip.tone === "do"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-100"
                : "border-red-200 bg-red-50 text-red-900 dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-100",
            )}
          >
            <b className="font-semibold">{chip.tone === "do" ? "DO" : "DON'T"}</b> &mdash; {chip.text}
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="mt-3 flex items-center gap-1 text-xs font-semibold text-primary"
      >
        {open ? "Hide the word-for-word scripts" : "See the word-for-word scripts"}
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div className="mt-3 flex flex-col gap-3 border-t border-border pt-3">
          {SCRIPTS.map((script) => (
            <div key={script.label}>
              <p className="mb-1 text-xs font-semibold text-foreground">{script.label}</p>
              <div className="rounded-r-md border-l-4 border-secondary bg-accent px-3 py-2 text-xs italic text-foreground">
                &ldquo;{script.text}&rdquo;
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
