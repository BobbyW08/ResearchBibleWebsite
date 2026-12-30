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

type InitialResult = {
  hardStop: false;
  acuteDanger: boolean;
  route: "direct" | "questionnaire";
  why: string | null;
  destination: Destination | null;
  questions: Question[] | null;
  glossaryEntryId: string | null;
};

type Stage =
  | { kind: "entry" }
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "professionalReferral"; acuteDanger: boolean }
  | { kind: "gate"; result: InitialResult }
  | { kind: "direct"; why: string | null; destination: Destination | null }
  | { kind: "questionnaire"; why: string | null; questions: Question[]; glossaryEntryId: string }
  | { kind: "followupLoading" }
  | { kind: "guide"; why: string | null; destination: Destination | null }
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

const SAFETY_CHECKBOX_LABEL =
  "I confirm this doesn't involve risk of harm to myself, my child, or someone else right now.";

const ERROR_MESSAGE = "Something went wrong — try again, or book a free call.";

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

function DestinationLink({ destination }: { destination: Destination | null }) {
  if (!destination) return null;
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
        setStage({ kind: "error" });
        return;
      }
      const result = (await res.json()) as InitialResult | { hardStop: true; acuteDanger: boolean };
      if (result.hardStop) {
        setStage({ kind: "professionalReferral", acuteDanger: result.acuteDanger });
        return;
      }
      setChecked(false);
      setStage({ kind: "gate", result });
    } catch {
      setStage({ kind: "error" });
    }
  }

  function handleGateConfirm() {
    if (stage.kind !== "gate" || !checked) return;
    const { result } = stage;
    if (result.route === "direct") {
      setStage({ kind: "direct", why: result.why, destination: result.destination });
    } else if (result.route === "questionnaire" && result.questions && result.glossaryEntryId) {
      setStage({
        kind: "questionnaire",
        why: result.why,
        questions: result.questions,
        glossaryEntryId: result.glossaryEntryId,
      });
    } else {
      setStage({ kind: "error" });
    }
  }

  async function handleQuestionnaireContinue() {
    if (stage.kind !== "questionnaire") return;
    const { glossaryEntryId } = stage;
    setStage({ kind: "followupLoading" });
    try {
      const res = await fetch("/api/situation-router/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ freeText, glossaryEntryId, answers }),
      });
      if (!res.ok) {
        setStage({ kind: "error" });
        return;
      }
      const result = (await res.json()) as { outcome: "guide" | "bookACall"; why: string | null; destination: Destination | null };
      if (result.outcome === "bookACall") {
        setStage({ kind: "bookACall" });
      } else {
        setStage({ kind: "guide", why: result.why, destination: result.destination });
      }
    } catch {
      setStage({ kind: "error" });
    }
  }

  if (stage.kind === "entry") {
    if (variant === "primary") {
      return (
        <div className="mx-auto max-w-3xl rounded-lg border border-border bg-background p-6">
          <h3 className="font-heading text-base font-medium text-foreground">Describe what&apos;s going on</h3>
          <Textarea
            value={freeText}
            onChange={(e) => setFreeText(e.target.value)}
            placeholder="e.g. my 15 year old daughter does not communicate with me and has been sneaking out of the house, what do I do?"
            rows={2}
            className="mt-3"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Nothing you type here is saved or shared. Not for emergencies — call 911 or 988 if someone is in danger
              now.
            </p>
            <Button onClick={handleSubmit} disabled={!freeText.trim()}>
              Get pointed in the right direction →
            </Button>
          </div>
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-xl rounded-lg border border-border bg-background p-5">
        <h3 className="font-heading text-sm font-medium text-foreground">{copy ?? "Describe what's going on instead."}</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Describe it in your own words and we&apos;ll point you to what helps, after a quick safety check.
        </p>
        <Textarea
          value={freeText}
          onChange={(e) => setFreeText(e.target.value)}
          placeholder="e.g. my 15 year old daughter has been sneaking out at night..."
          rows={2}
          className="mt-3"
        />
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

  if (stage.kind === "error") {
    return (
      <div className="mx-auto max-w-3xl rounded-lg border border-border bg-background p-6">
        <p className="text-sm text-foreground">{ERROR_MESSAGE}</p>
        <div className="mt-3">
          <BookACallButton label="Book a free call" />
        </div>
        <DisclaimerBar />
      </div>
    );
  }

  if (stage.kind === "professionalReferral") {
    return (
      <div className="mx-auto max-w-3xl rounded-lg border border-border bg-background p-6">
        <p className="text-sm text-foreground">{PROFESSIONAL_REFERRAL_MESSAGE}</p>
        {stage.acuteDanger && <p className="mt-3 text-sm font-semibold text-destructive">{CRISIS_LINE}</p>}
      </div>
    );
  }

  if (stage.kind === "gate") {
    return (
      <div className="mx-auto max-w-3xl rounded-lg border border-border bg-background p-6">
        <label className="flex items-start gap-3 text-sm text-foreground">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-border"
          />
          <span>{SAFETY_CHECKBOX_LABEL}</span>
        </label>
        <div className="mt-4">
          <Button onClick={handleGateConfirm} disabled={!checked}>
            Continue
          </Button>
        </div>
      </div>
    );
  }

  if (stage.kind === "direct" || stage.kind === "guide") {
    return (
      <div className="mx-auto max-w-3xl rounded-lg border border-border bg-background p-6">
        {stage.why && <p className="text-sm text-foreground">{stage.why}</p>}
        <div className="mt-4">
          <DestinationLink destination={stage.destination} />
        </div>
        <DisclaimerBar />
      </div>
    );
  }

  if (stage.kind === "questionnaire") {
    return (
      <div className="mx-auto max-w-3xl rounded-lg border border-border bg-background p-6">
        {stage.why && <p className="text-sm text-foreground">{stage.why}</p>}
        <div className="mt-4 flex flex-col gap-4">
          {stage.questions.map((question, index) => (
            <div key={question.id}>
              <label className="text-sm font-medium text-foreground">{question.text}</label>
              <Textarea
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
          ))}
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
        <DisclaimerBar />
      </div>
    );
  }

  return null;
}
