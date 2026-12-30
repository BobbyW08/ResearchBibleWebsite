"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";

const SCORES = [1, 2, 3, 4, 5] as const;
const LIBRARY_FEEDBACK_SLUG = "member-library";

function ScoreRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | null;
  onChange: (n: number) => void;
}) {
  return (
    <div>
      <p className="text-sm text-foreground">{label}</p>
      <div className="mt-2 flex gap-1.5">
        {SCORES.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-pressed={value === n}
            className={`h-8 w-8 rounded-md border text-sm font-medium transition ${
              value === n
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-foreground hover:bg-muted"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

// The Member Library's "Quick feedback" card: collapsed by default, opens a
// right-aligned popover with the same 2-question scale as the per-guide
// widget (components/marketing/deep-dive-feedback.tsx), but about the
// library as a whole rather than one guide - joined by the sentinel slug
// "member-library" since guide-feedback rows are always slug-keyed.
export default function LibraryFeedbackWidget() {
  const [open, setOpen] = useState(false);
  const [matchScore, setMatchScore] = useState<number | null>(null);
  const [npsScore, setNpsScore] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");

  async function handleSubmit() {
    if (!matchScore || !npsScore) {
      setStatus("error");
      return;
    }
    setStatus("submitting");
    try {
      const res = await fetch("/api/docs/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: LIBRARY_FEEDBACK_SLUG,
          matchScore,
          npsScore,
          comment: comment.trim() || undefined,
        }),
      });
      if (!res.ok) throw new Error("request failed");
      setStatus("done");
      setOpen(false);
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="relative flex-1 rounded-lg border border-border bg-card p-5">
      <button
        type="button"
        onClick={() => status !== "done" && setOpen((v) => !v)}
        disabled={status === "done"}
        className="flex w-full items-center justify-between text-left disabled:cursor-default"
      >
        <span className="flex items-center gap-2">
          {status === "done" && <CheckCircle2 className="h-4 w-4 text-primary" />}
          <span className="font-heading text-sm font-medium text-foreground">
            {status === "done" ? "Feedback submitted. Thank you." : "Quick feedback"}
          </span>
        </span>
        {status !== "done" && (
          <span className="text-xs text-muted-foreground">
            {open ? "▴" : "▾"}
          </span>
        )}
      </button>
      {status !== "done" && (
        <p className="mt-1 text-xs text-muted-foreground">
          Two questions, takes 20 seconds.
        </p>
      )}

      {open && status !== "done" && (
        <div className="absolute right-0 top-[calc(100%+8px)] z-10 w-full max-w-[400px] rounded-lg border border-border bg-card p-5 shadow-lg sm:w-[400px]">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-heading text-sm font-medium text-foreground">Quick feedback</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Two questions, takes 20 seconds.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close feedback"
              className="text-muted-foreground hover:text-foreground"
            >
              ✕
            </button>
          </div>
          <div className="mt-4 flex flex-col gap-4">
            <ScoreRow
              label="How well do these guides match what you're dealing with?"
              value={matchScore}
              onChange={setMatchScore}
            />
            <ScoreRow
              label="How likely are you to recommend Peer Parent Support to another parent?"
              value={npsScore}
              onChange={setNpsScore}
            />
            <div>
              <label htmlFor="library-feedback-comment" className="text-sm text-foreground">
                Anything you&apos;d add?
              </label>
              <textarea
                id="library-feedback-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={3}
                placeholder="Optional — tell us what's working or missing"
                className="mt-2 w-full rounded-md border border-input bg-background p-3 text-sm"
              />
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleSubmit}
                disabled={status === "submitting"}
                className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
              >
                {status === "submitting" ? "Sending…" : "Send feedback"}
              </button>
              {status === "error" && (
                <p className="text-sm text-destructive">Pick both scores above, then try again.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
