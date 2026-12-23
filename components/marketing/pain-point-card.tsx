import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import type { HelpEntry } from "@/lib/pain-points";

type PainPointCardProps = {
  entry: HelpEntry;
  className?: string;
};

// Wireframe's plain `pp-card` treatment (PainPointsIndex.dc.html) — title +
// one-line teaser + a red "See what helps →" / "Read more →" link, no
// colored icon tile. Modules keep the "Context" badge as the visual
// distinction from pain points (an acceptable equivalent to the wireframe's
// dashed-border/off-white module treatment).
function PainPointCard({ entry, className }: PainPointCardProps) {
  const { title, cardTeaser, slug, kind } = entry;
  const isModule = kind === "module";

  return (
    <Link
      href={`/common-pain-points/${slug}`}
      className={cn(
        "group flex h-full flex-col gap-2 rounded-lg border border-border bg-card p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      {isModule && (
        <Badge variant="outline" className="mb-1 h-auto w-fit px-2 py-0.5 text-[10px] uppercase tracking-wide">
          Context
        </Badge>
      )}
      <h3 className="font-title text-lg font-bold text-foreground">{title}</h3>
      <p className="text-sm font-normal text-muted-foreground">{cardTeaser}</p>
      <span className="mt-auto inline-flex items-center gap-1 pt-1 text-sm font-medium text-primary transition-all group-hover:gap-2">
        {isModule ? "Read more" : "See what helps"}
        <ArrowRight className="h-4 w-4" />
      </span>
    </Link>
  );
}

export default PainPointCard;
