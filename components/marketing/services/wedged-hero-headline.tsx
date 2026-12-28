import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

// Simple centered hero, per the redesign plan's Task 7 Step 1: replaces the
// prior pinned-scroll "We Build / Your Path / Together" composition (which
// depended on public/videos/paths-loop.mp4, a video that fails to decode in
// Chrome - see CLAUDE.md's "paths-loop.mp4 Chrome decode failure" open item).
// Removing the video dependency entirely resolves that open item as a side
// effect, since there is no longer any video on this page to fail.
function WedgedHeroHeadline() {
  return (
    <div className="bg-brand-black px-4 py-16 text-center sm:px-8 sm:py-20 lg:py-24">
      <p className="font-subtitle text-xs font-semibold uppercase tracking-[0.25em] text-brand-red-bright sm:text-sm">
        For Parents
      </p>
      <h1 className="mx-auto mt-4 max-w-3xl font-heading text-3xl font-semibold leading-tight tracking-tight text-brand-offwhite sm:text-4xl lg:text-5xl">
        However you need support right now, there&apos;s a way to work together.
      </h1>
      <p className="mx-auto mt-5 max-w-2xl font-subtitle text-base leading-relaxed text-brand-offwhite/80 sm:text-lg">
        Peer support, not clinical treatment. No diagnosis required, no insurance gatekeeping,
        just someone who&apos;s been there.
      </p>
      <div className="mt-8">
        <Link
          href="https://cal.com/bobby-washburn/intro-call"
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants({ size: "lg" })}
        >
          Book a free 30-min call
        </Link>
      </div>
    </div>
  );
}

export default WedgedHeroHeadline;
