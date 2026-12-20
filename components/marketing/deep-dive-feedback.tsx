"use client";

import { useState } from "react";
import { ThumbsUp } from "lucide-react";

const SCORES = [1, 2, 3, 4, 5] as const;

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
      <p className="text-sm font-medium text-foreground">{label}</p>
      <div className="mt-2 flex gap-2">
        {SCORES.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-pressed={value === n}
            className={`h-9 w-9 rounded-md border text-sm font-medium transition ${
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

// 2-question feedback widget for the bottom of a Deep Dive / Long Guide:
// "did this match what you needed" + "how likely to recommend", both 1-5,
// plus an optional comment. Posts to /api/docs/feedback, joined by slug —
// no visitor account involved (the gate is cookie-only, see
// lib/deep-dive-gate.ts), so there's nothing to tie this to a user.
function DeepDiveFeedback({ slug }: { slug: string }) {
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
        body: JSON.stringify({ slug, matchScore, npsScore, comment: comment.trim() || undefined }),
      });
      if (!res.ok) throw new Error("request failed");
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <div className="mt-12 flex items-center gap-2 rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">
        <ThumbsUp className="h-4 w-4 text-primary" />
        Thanks — that helps shape what gets written next.
      </div>
    );
  }

  return (
    <div className="mt-12 rounded-lg border border-border bg-card p-6">
      <h2 className="font-heading text-base font-medium text-foreground">
        Was this guide helpful?
      </h2>
      <div className="mt-4 flex flex-col gap-5">
        <ScoreRow label="Did this match what you needed? (1 = not at all, 5 = exactly)" value={matchScore} onChange={setMatchScore} />
        <ScoreRow label="How likely are you to recommend this guide to another parent? (1-5)" value={npsScore} onChange={setNpsScore} />
        <div>
          <label htmlFor="deep-dive-feedback-comment" className="text-sm font-medium text-foreground">
            Anything else? (optional)
          </label>
          <textarea
            id="deep-dive-feedback-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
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
  );
}

export default DeepDiveFeedback;
