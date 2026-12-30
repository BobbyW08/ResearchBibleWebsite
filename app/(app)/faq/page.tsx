import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/marketing/header";
import Footer from "@/components/marketing/footer";
import { PageContainer } from "@/components/layout/page-container";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import FaqCategoryFilter from "@/components/marketing/faq-category-filter";
import FaqAccordion, { type FaqItem } from "@/components/marketing/faq-accordion";
import { getFaq } from "@/lib/strapi-globals";
import { CAL_COM_INTRO_CALL_URL } from "@/lib/links";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Answers to common questions about cost, scheduling, safety, and what peer support is and isn't.",
  alternates: {
    canonical: "/faq",
  },
};

// Pricing figures are static site copy, not Payload-managed — same pattern
// as other static sections (Services, Legal). Update here if rates change.
const PRICING = [
  { label: "1:1 sessions", value: "$40/hr, sliding scale $25–30/hr available" },
  { label: "Weekly group", value: "$20/seat" },
  { label: "Cohorts", value: "$400" },
];

// Matches the `category` select options on the Payload FAQ global
// (src/payload/globals/FAQ.ts). Order here is the display order.
const CATEGORY_GROUPS: { value: string; label: string }[] = [
  { value: "what-this-is", label: "What this is" },
  { value: "cost-scheduling", label: "Cost & scheduling" },
  { value: "safety-boundaries", label: "Safety & boundaries" },
  { value: "organizations", label: "Organizations" },
];

function groupByCategory(items: FaqItem[]) {
  const groups = CATEGORY_GROUPS.map((group) => ({
    ...group,
    items: items.filter((item) => item.category === group.value),
  })).filter((group) => group.items.length > 0);

  const uncategorized = items.filter(
    (item) => !CATEGORY_GROUPS.some((group) => group.value === item.category),
  );
  if (uncategorized.length > 0) {
    groups.push({ value: "other", label: "Other", items: uncategorized });
  }
  return groups;
}

export default async function FaqPage() {
  const data = await getFaq().catch(() => null);
  const items = (data?.items as FaqItem[] | undefined) ?? [];
  const groups = groupByCategory(items);

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };

  return (
    <div className="flex flex-1 flex-col">
      <Header />
      <main className="flex-1">
        <PageContainer className="py-16 lg:py-24">
          {items.length > 0 && (
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
            />
          )}

          <Badge variant="outline" className="h-auto px-3 py-1 text-sm">
            FAQ
          </Badge>
          <h1 className="mt-4 font-heading text-3xl font-medium tracking-tight sm:text-4xl">
            Questions people ask before they reach out.
          </h1>

          <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_20rem]">
            <div>
              {groups.length > 0 ? <FaqCategoryFilter groups={groups} /> : <FaqAccordion items={items} />}
            </div>

            <aside className="flex flex-col gap-6">
              <section className="rounded-lg border border-border bg-card p-6">
                <h2 className="font-heading text-base font-medium text-foreground">
                  Cost &amp; scheduling
                </h2>
                <ul className="mt-3 flex flex-col gap-2">
                  {PRICING.map((row) => (
                    <li key={row.label} className="flex flex-col text-sm">
                      <span className="font-medium text-foreground">{row.label}</span>
                      <span className="text-muted-foreground">{row.value}</span>
                    </li>
                  ))}
                </ul>
                <a
                  href={CAL_COM_INTRO_CALL_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex text-sm font-medium text-secondary"
                >
                  Book an intro call →
                </a>
              </section>

              <section className="rounded-lg bg-brand-black p-6">
                <h2 className="font-heading text-base font-bold text-brand-red-bright">
                  If this is an emergency
                </h2>
                <p className="mt-2 text-sm text-brand-offwhite/80">
                  If someone isn&apos;t safe right now, call or text{" "}
                  <span className="font-medium text-brand-offwhite">988</span> (Suicide &amp;
                  Crisis Lifeline) or call <span className="font-medium text-brand-offwhite">911</span>.
                  This site and these sessions are not a crisis service.
                </p>
              </section>
            </aside>
          </div>
        </PageContainer>

        <div className="bg-brand-black py-16 text-center text-white">
          <div className="mx-auto max-w-xl px-4 sm:px-8">
            <h2 className="font-heading text-3xl font-medium tracking-tight">
              Still have a question?
            </h2>
            <p className="mt-3 text-base text-white/70">
              Ask it on a free 30-minute call — no pressure, no pitch.
            </p>
            <div className="mt-7">
              <Link href={CAL_COM_INTRO_CALL_URL} className={buttonVariants({ size: "lg" })}>
                Book a free call
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
