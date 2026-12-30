"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CAL_COM_INTRO_CALL_URL } from "@/lib/links";
import { GuideFormatToggle } from "./guide-format-toggle";

type Destination =
  | { type: "pain-point"; slug: string }
  | {
      type: "guide";
      longGuide: { slug: string; title: string };
      shortGuide: { slug: string; title: string } | null;
    };

type Question = { id: string; text: string };

// Mirrors app/api/situation-router/route.ts's response shape (final-review
// fix C1/C2/I1: "unavailable" is now a distinct status from a successful
// classification, and a successful result can no longer mix a hard stop
// with routing fields or carry a route missing the fields that route
// needs - there is no longer a "route: null, hardStop: false" or
// "questionnaire with no questions" case to handle).
type InitialApiResponse =
  | { status: "unavailable" }
  | { status: "ok"; hardStop: true; acuteDanger: boolean }
  | { status: "ok"; hardStop: false; route: "direct"; why: string; destination: Destination | null; glossaryEntryId: string }
  | {
      status: "ok";
      hardStop: false;
      route: "questionnaire";
      why: string;
      questions: Question[];
      glossaryEntryId: string;
    };

type GateableResult = Extract<InitialApiResponse, { status: "ok"; hardStop: false }>;

// Mirrors app/api/situation-router/resolve/route.ts's response shape.
type ResolveApiResponse =
  | { status: "unavailable" }
  | { status: "ok"; hardStop: true; acuteDanger: boolean }
  | { status: "ok"; hardStop: false; outcome: "guide"; why: string; destination: Destination | null }
  | { status: "ok"; hardStop: false; outcome: "bookACall" };

type Stage =
  | { kind: "entry" }
  | { kind: "loading" }
  | { kind: "unavailable" }
  | { kind: "professionalReferral"; acuteDanger: boolean }
  | { kind: "gate"; result: GateableResult }
  | { kind: "direct"; why: string; destination: Destination | null }
  | { kind: "questionnaire"; why: string; questions: Question[]; glossaryEntryId: string }
  | { kind: "followupLoading" }
  | { kind: "guide"; why: string; destination: Destination | null }
  | { kind: "bookACall" };

// Adapted from the standing disclaimer already live on /legal ("This is
// peer support, not clinical care") - claude/disclaimer-copy-drafts.md,
// which both the plan and the design spec point to, does not exist
// anywhere in this repo (see the Task 5 ledger ruling).
const DISCLAIMER_TEXT =
  "This is peer support and parenting education, not therapy, counseling, case management, medical treatment, or diagnosis. Nothing here is a substitute for care from a licensed clinician.";

// Same source as above, from /legal's "Not a crisis service" section -
// deliberately blunt, the one exception to the hedged tone elsewhere.
const CRISIS_LINE =
  "This isn't a crisis service. If you or your child are in immediate danger, call 911 or the 988 Suicide and Crisis Lifeline.";

// Final-review fix (I6): the previous copy ("Nothing you type here is
// saved or shared") was inaccurate - the text is sent to Anthropic to run
// the classification, even though this app never stores it. Ledgered as a
// Final:Ruling pending Bobby's own wording pass, since it's safety/privacy
// copy; this is the most accurate statement groundable in what the code
// actually does, reusing the "sent to find a match" framing already used
// elsewhere rather than inventing new claims.
const PRIVACY_CAPTION =
  "We don't save or store what you type. It's sent to our AI provider only to find a match, under their standard privacy terms. Not for emergencies — call 911 or 988 if someone is in danger now.";

const SAFETY_CHECKBOX_LABEL =
  "I confirm this doesn't involve risk of harm to myself, my child, or someone else right now.";

// Final-review fix (C2): a genuinely distinct state from "no risk found" -
// shown whenever the safety check itself could not run (missing key, API
// error, timeout, or an invalid/missing model response), never folded into
// a normal content flow. Reuses the plan's own Global Constraint wording
// ("a static 'try again later' state") and always surfaces the crisis line,
// since an unclassified submission must be treated as if it could contain
// one.
const UNAVAILABLE_MESSAGE = "We couldn't run our safety check just now. Please try again in a moment.";

const PROFESSIONAL_REFERRAL_MESSAGE =
  "Based on what you shared, it sounds like this is worth bringing to a professional - a pediatrician, a therapist, or your child's school counselor can help in a way this tool can't.";

function DisclaimerBar() {
  return <p className="mt-6 text-xs text-muted-foreground">{DISCLAIMER_TEXT}</p>;
}

function BookACallButton({ label }: { label: string }) {
  return (
    <Button nativeButton={false} render={<a href={CAL_COM_INTRO_CALL_URL} target="_blank" rel="noreferrer" />}>
      {label}
    </Button>
  );
}

function DestinationLink({ destination }: { destination: Destination }) {
  if (destination.type === "pain-point") {
    return (
      <Button nativeButton={false} render={<Link href={`/common-pain-points/${destination.slug}`} />}>
        See what helps
      </Button>
    );
  }
  return <GuideFormatToggle longGuide={destination.longGuide} shortGuide={destination.shortGuide} />;
}

export default function SituationRouterWidget({
  variant,
  copy,
}: {
  variant: "primary" | "fallback";
  copy?: string;
}) {
  const [stage, setStage] = useState<Stage>({ kind: "entry" });
  const [freeText, setFreeText] = useState("");
  const [checked, setChecked] = useState(false);
  const [answers, setAnswers] = useState<[string, string, string]>(["", "", ""]);

  async function handleSubmit() {
    if (!freeText.trim()) return;
    setStage({ kind: "loading" });
    try {
      const res = await fetch("/api/situation-router", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ freeText }),
      });
      if (!res.ok) {
        setStage({ kind: "unavailable" });
        return;
      }
      const result = (await res.json()) as InitialApiResponse;
      if (result.status === "unavailable") {
        setStage({ kind: "unavailable" });
        return;
      }
      if (result.hardStop) {
        setStage({ kind: "professionalReferral", acuteDanger: result.acuteDanger });
        return;
      }
      setChecked(false);
      setStage({ kind: "gate", result });
    } catch {
      setStage({ kind: "unavailable" });
    }
  }

  function handleGateConfirm() {
    if (stage.kind !== "gate" || !checked) return;
    const { result } = stage;
    if (result.route === "direct") {
      setStage({ kind: "direct", why: result.why, destination: result.destination });
    } else {
      setStage({
        kind: "questionnaire",
        why: result.why,
        questions: result.questions,
        glossaryEntryId: result.glossaryEntryId,
      });
    }
  }

  // Final-review fix (I5): a parent who can't honestly check the box had no
  // way forward except a disabled button - the last safety net before the
  // automatic classifier had no path to trigger at all for them. Treated as
  // conservatively as a declared acute risk, since the parent is directly
  // telling us they can't rule one out.
  function handleGateDecline() {
    setStage({ kind: "professionalReferral", acuteDanger: true });
  }

  async function handleQuestionnaireContinue() {
    if (stage.kind !== "questionnaire") return;
    const { glossaryEntryId, questions } = stage;
    setStage({ kind: "followupLoading" });
    try {
      const res = await fetch("/api/situation-router/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          freeText,
          glossaryEntryId,
          questionIds: questions.map((q) => q.id),
          answers,
        }),
      });
      if (!res.ok) {
        setStage({ kind: "unavailable" });
        return;
      }
      const result = (await res.json()) as ResolveApiResponse;
      if (result.status === "unavailable") {
        setStage({ kind: "unavailable" });
        return;
      }
      if (result.hardStop) {
        setStage({ kind: "professionalReferral", acuteDanger: result.acuteDanger });
        return;
      }
      if (result.outcome === "bookACall") {
        setStage({ kind: "bookACall" });
      } else {
        setStage({ kind: "guide", why: result.why, destination: result.destination });
      }
    } catch {
      setStage({ kind: "unavailable" });
    }
  }

  if (stage.kind === "entry") {
    if (variant === "primary") {
      return (
        <div className="mx-auto max-w-3xl rounded-lg border border-border bg-background p-6">
          <label htmlFor="situation-router-freetext" className="font-heading text-base font-medium text-foreground">
            Describe what&apos;s going on
          </label>
          <Textarea
            id="situation-router-freetext"
            value={freeText}
            onChange={(e) => setFreeText(e.target.value)}
            placeholder="e.g. my 15 year old daughter does not communicate with me and has been sneaking out of the house, what do I do?"
            rows={2}
            className="mt-3"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">{PRIVACY_CAPTION}</p>
            <Button onClick={handleSubmit} disabled={!freeText.trim()}>
              Get pointed in the right direction →
            </Button>
          </div>
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-xl rounded-lg border border-border bg-background p-5">
        <label htmlFor="situation-router-freetext-fallback" className="font-heading text-sm font-medium text-foreground">
          {copy ?? "Describe what's going on instead."}
        </label>
        <p className="mt-1 text-xs text-muted-foreground">
          Describe it in your own words and we&apos;ll point you to what helps, after a quick safety check.
        </p>
        <Textarea
          id="situation-router-freetext-fallback"
          value={freeText}
          onChange={(e) => setFreeText(e.target.value)}
          placeholder="e.g. my 15 year old daughter has been sneaking out at night..."
          rows={2}
          className="mt-3"
        />
        <p className="mt-2 text-xs text-muted-foreground">{PRIVACY_CAPTION}</p>
        <div className="mt-3 flex justify-end">
          <Button size="sm" onClick={handleSubmit} disabled={!freeText.trim()}>
            Get pointed in the right direction
          </Button>
        </div>
      </div>
    );
  }

  if (stage.kind === "loading" || stage.kind === "followupLoading") {
    return (
      <div className="mx-auto max-w-3xl rounded-lg border border-border bg-background p-6">
        <p className="text-sm text-muted-foreground">One moment...</p>
      </div>
    );
  }

  if (stage.kind === "unavailable") {
    return (
      <div className="mx-auto max-w-3xl rounded-lg border border-border bg-background p-6" role="status" aria-live="polite">
        <p className="text-sm text-foreground">{UNAVAILABLE_MESSAGE}</p>
        <p className="mt-3 text-sm font-semibold text-destructive">{CRISIS_LINE}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setStage({ kind: "entry" })}>
            Try again
          </Button>
          <BookACallButton label="Book a free call" />
        </div>
      </div>
    );
  }

  if (stage.kind === "professionalReferral") {
    return (
      <div className="mx-auto max-w-3xl rounded-lg border border-border bg-background p-6" role="status" aria-live="polite">
        <p className="text-sm text-foreground">{PROFESSIONAL_REFERRAL_MESSAGE}</p>
        {stage.acuteDanger && <p className="mt-3 text-sm font-semibold text-destructive">{CRISIS_LINE}</p>}
      </div>
    );
  }

  if (stage.kind === "gate") {
    return (
      <div className="mx-auto max-w-3xl rounded-lg border border-border bg-background p-6" role="status" aria-live="polite">
        <label className="flex items-start gap-3 text-sm text-foreground">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-border"
          />
          <span>{SAFETY_CHECKBOX_LABEL}</span>
        </label>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Button onClick={handleGateConfirm} disabled={!checked}>
            Continue
          </Button>
          <button
            type="button"
            onClick={handleGateDecline}
            className="text-xs text-muted-foreground underline underline-offset-2"
          >
            I can&apos;t confirm this
          </button>
        </div>
      </div>
    );
  }

  if (stage.kind === "direct" || stage.kind === "guide") {
    return (
      <div className="mx-auto max-w-3xl rounded-lg border border-border bg-background p-6">
        <p className="text-sm text-foreground">{stage.why}</p>
        <div className="mt-4">
          {stage.destination ? <DestinationLink destination={stage.destination} /> : <BookACallButton label="Book a free call" />}
        </div>
        <DisclaimerBar />
      </div>
    );
  }

  if (stage.kind === "questionnaire") {
    return (
      <div className="mx-auto max-w-3xl rounded-lg border border-border bg-background p-6">
        <p className="text-sm text-foreground">{stage.why}</p>
        <div className="mt-4 flex flex-col gap-4">
          {stage.questions.map((question, index) => {
            const fieldId = `situation-router-q-${question.id}`;
            return (
              <div key={question.id}>
                <label htmlFor={fieldId} className="text-sm font-medium text-foreground">
                  {question.text}
                </label>
                <Textarea
                  id={fieldId}
                  value={answers[index]}
                  onChange={(e) => {
                    const next = [...answers] as [string, string, string];
                    next[index] = e.target.value;
                    setAnswers(next);
                  }}
                  rows={2}
                  className="mt-1"
                />
              </div>
            );
          })}
        </div>
        <div className="mt-4">
          <Button onClick={handleQuestionnaireContinue}>Continue</Button>
        </div>
      </div>
    );
  }

  if (stage.kind === "bookACall") {
    return (
      <div className="mx-auto max-w-3xl rounded-lg border border-border bg-background p-6">
        <p className="text-sm text-foreground">
          This sounds like it could use more than a guide can offer on its own - a free call with Bobby is the best
          next step.
        </p>
        <div className="mt-4">
          <BookACallButton label="Book a free call" />
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{CRISIS_LINE}</p>
        <DisclaimerBar />
      </div>
    );
  }

  return null;
}
