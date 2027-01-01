"use client";

import { useState } from "react";
import Link from "next/link";

export type PillarTopic = {
  id: string;
  slug: string;
  title: string;
  hasShortGuide: boolean;
};

const VISIBLE_CAP = 6;

// GuidesIndex.dc.html caps each pillar's grid and reveals the rest behind a
// "See all N {Pillar} topics" link instead of dumping every topic flat.
export default function PillarTopicGrid({
  topics,
  pillarLabel,
}: {
  topics: PillarTopic[];
  pillarLabel: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? topics : topics.slice(0, VISIBLE_CAP);
  const hiddenCount = topics.length - VISIBLE_CAP;

  return (
    <>
      <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((topic) => (
          <Link
            key={topic.id}
            href={`/parent-guides/long/${topic.slug}`}
            className="group rounded-lg border border-border p-4.5 hover:border-primary hover:bg-primary/5 transition-colors"
          >
            <p className="font-heading text-[15px] font-bold leading-snug group-hover:text-primary transition-colors">
              {topic.title}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {topic.hasShortGuide ? "Long Guide · Quick Guide" : "Long Guide"}
            </p>
          </Link>
        ))}
      </div>
      {!expanded && hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="mt-4 text-sm font-semibold text-primary hover:underline"
        >
          See all {topics.length} {pillarLabel} topics →
        </button>
      )}
    </>
  );
}
