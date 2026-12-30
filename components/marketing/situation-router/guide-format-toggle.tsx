import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type GuideLink = { slug: string; title: string };

export function GuideFormatToggle({
  longGuide,
  shortGuide,
}: {
  longGuide: GuideLink | null;
  shortGuide: GuideLink | null;
}) {
  if (!longGuide) return null;

  if (!shortGuide) {
    return (
      <Link href={`/parent-guides/long/${longGuide.slug}`} className={cn(buttonVariants({ variant: "default" }))}>
        Read the full guide
      </Link>
    );
  }

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a guide format">
      <Link href={`/parent-guides/long/${longGuide.slug}`} className={cn(buttonVariants({ variant: "default" }))}>
        What to do and why
      </Link>
      <Link href={`/parent-guides/quick/${shortGuide.slug}`} className={cn(buttonVariants({ variant: "outline" }))}>
        Just what to do
      </Link>
    </div>
  );
}
