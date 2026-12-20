import type { Metadata } from "next";
import Header from "@/components/marketing/header";
import Footer from "@/components/marketing/footer";
import { PageContainer } from "@/components/layout/page-container";
import { Badge } from "@/components/ui/badge";
import FaqAccordion from "@/components/marketing/faq-accordion";
import { getFaq } from "@/lib/payload-globals";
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

export default async function FaqPage() {
  const data = await getFaq().catch(() => null);
  const items = (data?.items as { question: string; answer: string }[] | undefined) ?? [];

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
            <FaqAccordion items={items} />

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

              <section className="rounded-lg border border-destructive/30 bg-destructive/5 p-6">
                <h2 className="font-heading text-base font-medium text-foreground">
                  Safety &amp; boundaries
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Peer support is not crisis care. If you or your child is in danger right now,
                  call or text <span className="font-medium text-foreground">988</span> (Suicide
                  &amp; Crisis Lifeline) or <span className="font-medium text-foreground">911</span>.
                </p>
              </section>
            </aside>
          </div>
        </PageContainer>
      </main>
      <Footer />
    </div>
  );
}
