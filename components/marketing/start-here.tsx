import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import FadeInView from "@/components/marketing/fade-in-view";
import { getFeaturedPainPoints } from "@/lib/pain-points-reader";
import PainPointCard from "@/components/marketing/pain-point-card";
import SituationRouterWidget from "@/components/marketing/situation-router/situation-router-widget";

// Row 2 panels — per homepage-redesign-v3.md Section 2: Parents lands at the
// top of /services (the page's own hero, not an anchor); Groups deep-links
// to the #weekly-group anchor (see app/services/page.tsx); Organizations
// goes to its own page. Real photos of Bobby's own parents/groups/office
// aren't ready yet — these are warm-toned Unsplash stock placeholders
// standing in until he supplies real ones.
const ROW_TWO_PANELS = [
  {
    number: 1,
    label: "Parents.",
    description: "Weekly or as-needed sessions, built around your family's specific situation.",
    ctaLabel: "Book a 1:1 session",
    alt: "A parent with a toddler and baby at home",
    href: "/services",
    image: "https://images.unsplash.com/photo-1476703993599-0035a21b17a9?w=800&q=70&auto=format&fit=crop",
  },
  {
    number: 2,
    label: "Groups.",
    description: "Peer support with other parents working through the same stuff, live every week.",
    ctaLabel: "Join the waitlist",
    alt: "A small group of people talking around a table",
    href: "/services#weekly-group",
    image: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&q=70&auto=format&fit=crop",
  },
  {
    number: 3,
    label: "Organizations.",
    description: "Schools, agencies, and teams who want peer-support training built into their program.",
    ctaLabel: "Talk to us",
    alt: "Two office professionals working together",
    href: "/services/organizations",
    image: "https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=800&q=70&auto=format&fit=crop",
  },
];

async function StartHere() {
  const featuredPainPoints = await getFeaturedPainPoints();

  return (
    <section id="start-here" className="scroll-mt-24 border-t border-border">
      <div className="mx-auto max-w-[110rem] px-4 py-16 sm:px-8 lg:py-24">
        <FadeInView className="mx-auto flex max-w-lg flex-col items-center justify-center gap-4 text-center md:max-w-none">
          <p className="font-subtitle text-sm font-semibold uppercase tracking-widest text-primary">Start Here</p>
          <h2 className="font-title text-3xl font-bold tracking-tight md:whitespace-nowrap md:text-4xl">
            What&apos;s actually going on at home?
          </h2>
        </FadeInView>

        <div className="mt-10">
          <SituationRouterWidget variant="primary" />
        </div>

        <p className="mt-10 text-center text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Or pick what&apos;s hardest right now
        </p>

        {/* Row 1 — left third Tech Safety Tool, right two-thirds Common Pain Points list. */}
        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Link
            href="/tech-safety"
            className="group relative flex flex-col overflow-hidden rounded-lg border border-border lg:col-span-1"
          >
            <video
              src="/videos/tech-safety-tool.mp4"
              autoPlay
              muted
              loop
              playsInline
              className="aspect-4/3 w-full object-cover lg:aspect-auto lg:h-full lg:min-h-[34rem]"
            />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-6">
              <div className="rounded-md bg-primary/70 px-4 py-3">
                <h3 className="font-heading text-lg font-medium text-brand-offwhite">Tech Safety Tool</h3>
                <p className="mt-1 text-sm font-normal text-brand-offwhite/90">
                  Get control of the screens, device by device.
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-primary/70 p-1.5">
                <ArrowUpRight className="h-4 w-4 text-brand-offwhite transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </div>
          </Link>

          <div className="flex h-[34rem] flex-col overflow-hidden rounded-lg border border-border bg-card lg:col-span-2">
            <div className="flex shrink-0 items-center justify-between gap-3 px-6 py-5">
              <div>
                <h3 className="font-title text-lg font-bold text-foreground">Common Pain Points</h3>
                <p className="mt-1 text-sm font-normal text-muted-foreground">
                  Find what&apos;s going on at your house.
                </p>
              </div>
              <Link
                href="/common-pain-points"
                className="group hidden shrink-0 items-center gap-1 text-sm font-medium text-primary transition hover:gap-2 sm:inline-flex"
              >
                See all 10
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </Link>
            </div>
            <div className="flex-1 overflow-y-auto border-t border-border p-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {featuredPainPoints.map((topic) => (
                  <PainPointCard key={topic.slug} entry={topic} />
                ))}
              </div>
              <Link
                href="/common-pain-points"
                className="group mt-4 flex items-center justify-center gap-1 text-sm font-medium text-primary transition hover:gap-2 sm:hidden"
              >
                See all 10 Pain Points
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Row 2 — three equal-width panels, touching, same total width as Row 1. */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3">
          {ROW_TWO_PANELS.map((panel) => (
            <Link key={panel.label} href={panel.href} className="group relative flex flex-col overflow-hidden">
              <Image
                src={panel.image}
                alt={panel.alt}
                width={800}
                height={600}
                className="aspect-4/3 w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-brand-black/90 via-brand-black/40 to-transparent" />
              <span className="absolute left-5 top-5 flex h-7 w-7 items-center justify-center rounded-full bg-brand-offwhite/90 text-sm font-bold text-primary">
                {panel.number}
              </span>
              <div className="absolute inset-x-5 bottom-5">
                <p className="font-title text-2xl font-bold text-brand-offwhite">{panel.label}</p>
                <p className="mt-1.5 text-sm leading-snug text-brand-offwhite/85">
                  {panel.description}
                </p>
                <p className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand-offwhite transition group-hover:gap-1.5">
                  {panel.ctaLabel} <ArrowRight className="h-3.5 w-3.5" />
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export default StartHere;
