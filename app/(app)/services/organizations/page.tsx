import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/marketing/header";
import Footer from "@/components/marketing/footer";
import PlaceholderPhoto from "@/components/marketing/placeholder-photo";
import { PageContainer } from "@/components/layout/page-container";
import OrgInquiryForm from "@/components/marketing/organizations/org-inquiry-form";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Services for Organizations",
  description:
    "Staff training, nonclinical family support programs, parent education workshops, and reintegration planning for organizations and nonprofits.",
  alternates: {
    canonical: "/services/organizations",
  },
};

const OFFER_CARDS = [
  {
    title: "Staff Training and Consultation",
    description:
      "Live training in peer-delivered family support: the frameworks, the skill set, and how to apply them inside your team's existing role. Peer-informed consultation on engaging families who are hard to reach through traditional services is included here, not billed separately. One-day or short-series format. Scope and schedule set together upfront.",
  },
  {
    title: "Nonclinical Family Support Program",
    description:
      "A Medicaid-covered peer services model for any agency with PBRSS certification. Your agency holds the certification, supervision and billing. I deliver the peer parent support to the families you refer, working alongside your clinical team and inside your existing workflow.",
  },
  {
    title: "Parent Education Workshops",
    description:
      "Narrow, topic-specific sessions delivered to your population. A lower-stakes first engagement with a clear deliverable. Scope and schedule set upfront, priced per engagement.",
  },
  {
    title: "Reintegration Planning",
    description:
      "A structured, time-limited plan for families at the point of reintegration: post-reunification, post-incarceration, or post-program completion. Support intensity steps down over time as the family stabilizes. Fixed scope, fixed timeline, single cap. Multi-family pricing available for organizations placing several families a year.",
  },
];

export default function OrganizationsPage() {
  return (
    <div className="flex flex-1 flex-col">
      <Header />
      <main className="flex-1">
        {/* Breadcrumb */}
        <div className="border-b border-border">
          <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-4 text-[13px] text-muted-foreground sm:px-8">
            <Link href="/" className="hover:text-foreground transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="font-semibold text-foreground">Services for Organizations</span>
          </div>
        </div>

        {/* Hero */}
        <section className="border-b border-border">
          <PageContainer className="py-16 lg:py-20">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                  For Organizations
                </p>
                <h1 className="mt-3 font-heading text-3xl font-medium leading-tight tracking-tight sm:text-4xl">
                  Your staff sits across from parents every day.
                </h1>
                <p className="mt-5 max-w-xl text-base font-normal text-muted-foreground">
                  Case managers, behavioral specialists, family advocates, and clinicians. Good
                  intentions are not always enough to make those conversations land. Peer-delivered
                  support fills a gap that no clinical hire fills, especially with families who are
                  hardest to reach through traditional services.
                </p>
                <Link
                  href="#inquiry"
                  className="mt-7 inline-flex items-center gap-2 rounded px-6 py-3 text-sm font-bold bg-primary text-primary-foreground"
                >
                  Talk to us
                </Link>
              </div>
              <PlaceholderPhoto
                alt="Team / staff training photo"
                className="aspect-[4/3] w-full rounded-lg"
              />
            </div>
          </PageContainer>
        </section>

        {/* Offer cards */}
        <section className="border-b border-border bg-muted/30">
          <PageContainer className="py-16 lg:py-20">
            <h2 className="font-heading text-2xl font-medium tracking-tight sm:text-3xl">
              Services offered
            </h2>
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2">
              {OFFER_CARDS.map((card) => (
                <Card key={card.title} className="h-full py-8">
                  <CardContent className="flex h-full flex-col gap-4 px-7">
                    <h3 className="font-heading text-xl font-medium text-foreground">
                      {card.title}
                    </h3>
                    <p className="text-base font-normal text-muted-foreground">
                      {card.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </PageContainer>
        </section>

        {/* Inquiry form */}
        <section id="inquiry" className="scroll-mt-20 bg-brand-black py-16 lg:py-20">
          <div className="mx-auto max-w-xl px-4 sm:px-8">
            <h2 className="font-heading text-2xl font-medium tracking-tight text-white sm:text-3xl">
              Introduce your organization
            </h2>
            <p className="mt-2 text-sm text-white/70">
              No commitment, no pitch, just a conversation about whether this fits.
            </p>
            <p className="mt-2 text-xs italic text-white/50">
              Do not include any family or client information in this form.
            </p>
            <div className="mt-7 rounded-xl bg-background p-7">
              <OrgInquiryForm />
            </div>
          </div>
        </section>

        {/* Credentials footer note */}
        <div className="mx-auto max-w-2xl px-4 py-8 text-center sm:px-8">
          <p className="text-[13px] text-muted-foreground">
            CPRS certified through the Rhode Island Certification Board. Registered and insured.
            Provides peer support and parenting education only, not therapy, diagnosis, or
            medical advice.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
