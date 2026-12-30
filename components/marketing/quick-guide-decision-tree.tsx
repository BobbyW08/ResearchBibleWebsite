import { ArrowDown } from "lucide-react";
import type { ShortGuideDecisionStep } from "@/lib/short-guides-reader";

// Renders a Quick Guide's decision tree as a flattened sequence of binary
// checkpoints (question -> Yes/No outcome boxes -> next question), matching
// QuickGuide.dc.html: every branch is shown at once, not revealed by
// clicking - this is a structured display of a short linear sequence of
// yes/no steps, not an interactive choose-your-path widget.
export default function QuickGuideDecisionTree({ steps }: { steps: ShortGuideDecisionStep[] }) {
  return (
    <div className="rounded-lg border border-border p-6">
      <div className="flex flex-col items-stretch gap-3">
        {steps.map((step, i) => (
          <div key={i} className="flex flex-col items-stretch gap-3">
            <div className="rounded-md border border-border bg-background px-4 py-2.5 text-center text-sm font-medium">
              {step.question}
            </div>
            <ArrowDown className="mx-auto h-4 w-4 text-muted-foreground" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <div className="rounded-md border border-primary bg-primary/5 px-4 py-2 text-center text-sm font-semibold text-primary">
                  Yes
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{step.yesOutcome}</p>
              </div>
              <div>
                <div className="rounded-md border border-border px-4 py-2 text-center text-sm font-semibold text-foreground">
                  No
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{step.noOutcome}</p>
              </div>
            </div>
            {i < steps.length - 1 && <ArrowDown className="mx-auto h-4 w-4 text-muted-foreground" />}
          </div>
        ))}
      </div>
    </div>
  );
}
