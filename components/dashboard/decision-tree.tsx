"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DecisionTreeNode } from "@/lib/dashboard-data";

type DecisionTreeProps = {
  startNodeId: string;
  nodes: DecisionTreeNode[];
};

// Click-through branching guide (e.g. "when to get more help"). Content-
// agnostic: the tree's shape and copy live entirely in a topic's dashboard
// JSON (content/data/<slug>.json), not in this component. Tracks the path
// taken so a visitor can see how they got to a result and start over.
export function DecisionTree({ startNodeId, nodes }: DecisionTreeProps) {
  const [path, setPath] = useState<{ nodeId: string; choiceLabel: string }[]>([]);
  const nodeById = new Map(nodes.map((n) => [n.id, n]));

  const currentNodeId = path.length > 0 ? path[path.length - 1].nodeId : startNodeId;
  const currentNode = nodeById.get(currentNodeId);

  const lastChoice = path.length > 0 ? path[path.length - 1] : null;
  const resolvedResult =
    lastChoice && !nodeById.has(lastChoice.nodeId)
      ? nodes
          .flatMap((n) => n.branches)
          .find((b) => b.next === lastChoice.nodeId)?.result
      : undefined;

  function choose(branchLabel: string, next: string | undefined, result: string | undefined) {
    if (next) {
      setPath((p) => [...p, { nodeId: next, choiceLabel: branchLabel }]);
    } else if (result !== undefined) {
      // No further node — stash a synthetic id so we know to show `result`.
      setPath((p) => [...p, { nodeId: `__result__${p.length}`, choiceLabel: branchLabel }]);
    }
  }

  const showingResult = !currentNode && resolvedResult !== undefined;

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6">
      {path.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {path.map((step) => step.choiceLabel).join(" → ")}
        </p>
      )}

      {showingResult ? (
        <>
          <p className="text-sm text-foreground">{resolvedResult}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPath([])}
            className="w-fit inline-flex items-center gap-2"
          >
            <RotateCcw size={14} />
            Start over
          </Button>
        </>
      ) : currentNode ? (
        <>
          <p className="text-sm font-medium text-foreground">{currentNode.question}</p>
          <div className="flex flex-wrap gap-2">
            {currentNode.branches.map((branch) => (
              <Button
                key={branch.label}
                variant="outline"
                size="sm"
                onClick={() => choose(branch.label, branch.next, branch.result)}
              >
                {branch.label}
              </Button>
            ))}
          </div>
          {path.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPath([])}
              className="w-fit inline-flex items-center gap-2 text-muted-foreground"
            >
              <RotateCcw size={14} />
              Start over
            </Button>
          )}
        </>
      ) : (
        <p className="text-sm text-muted-foreground">This guide isn&apos;t available yet.</p>
      )}
    </div>
  );
}
