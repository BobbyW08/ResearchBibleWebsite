import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import Header from "@/components/marketing/header";
import Footer from "@/components/marketing/footer";
import PlaceholderPhoto from "@/components/marketing/placeholder-photo";
import { getAbout } from "@/lib/strapi-globals";

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Bobby Washburn",
  url: "https://peerparentsupport.org/about-bobby",
  jobTitle: "Certified Peer Recovery Specialist (CPRS)",
  description:
    "Certified Peer Recovery Specialist and Peer Parent Consultant, working with families navigating the child welfare and behavioral health system in Rhode Island.",
  hasCredential: {
    "@type": "EducationalOccupationalCredential",
    credentialCategory: "certification",
    name: "Certified Peer Recovery Specialist (CPRS)",
    recognizedBy: {
      "@type": "Organization",
      name: "Rhode Island Certification Board",
    },
  },
  alumniOf: {
    "@type": "Organization",
    name: "United States Army",
  },
  sameAs: [
    "https://www.linkedin.com/in/bobby-washburn/",
    "https://roughlyeducated.substack.com/",
  ],
};

export const metadata: Metadata = {
  title: {
    absolute: "About Bobby | Certified Peer Recovery Specialist",
  },
  description:
    "Peer support to help you handle this, and whatever's next. Here's how I got here and what I actually do.",
  alternates: {
    canonical: "/about-bobby",
  },
  openGraph: {
    title: "About Bobby",
    description: "Peer support to help you handle this, and whatever's next.",
    type: "profile",
    url: "https://peerparentsupport.org/about-bobby",
  },
};

function IntroCallCta({
  align = "center",
  showDisclaimer = false,
}: {
  align?: "center" | "start";
  showDisclaimer?: boolean;
}) {
  return (
    <div className={`flex flex-col gap-2 ${align === "start" ? "items-start" : "items-center"}`}>
      <Link
        href="https://cal.com/bobby-washburn/intro-call"
        target="_blank"
        rel="noopener noreferrer"
        className={buttonVariants({ size: "lg" })}
      >
        Book an intro call →
      </Link>
      <p className="text-sm font-normal text-muted-foreground">Free 30-min call. No pitch.</p>
      {showDisclaimer && (
        <p
          className={`max-w-xs text-xs font-normal text-muted-foreground/80 ${align === "start" ? "text-left" : "text-center"}`}
        >
          This is peer support, not therapy. CPRS certified, RI Board #202153. Bobby Washburn
          Parent Support, LLC is registered and insured.
        </p>
      )}
    </div>
  );
}

// Static fallback so the page never renders blank if Strapi's `about`
// global returns null (outage, or not yet populated) - matches the facts
// already asserted in personJsonLd above.
const ABOUT_FALLBACK = {
  heroSubhead:
    "Peer support to help you handle this, and whatever's next - from someone who's lived it, not just studied it.",
  credentialBadge: "Certified Peer Recovery Specialist (CPRS)",
  photo: null,
  shortAboutParagraphs: [
    {
      paragraph:
        "I'm Bobby Washburn, a Certified Peer Recovery Specialist working with families navigating the child welfare and behavioral health systems in Rhode Island.",
    },
    {
      paragraph:
        "My approach blends peer support principles, trauma-informed parenting, brain-based parenting, and DBT-influenced skill building - no diagnosis required, no insurance gatekeeping, just someone who's been there.",
    },
  ],
  cprsId: "RI Board #202153",
  currentRole: "Peer Parent Consultant, Bobby Washburn Parent Support, LLC",
  training:
    "Peer Recovery/Support Specialist training; Trauma-Informed Parenting; Brain-Based Parenting; DBT-Influenced Skill Building",
  prior: "U.S. Army veteran",
  also: null,
};

export default async function AboutBobbyPage() {
  const about = (await getAbout().catch(() => null)) ?? ABOUT_FALLBACK;

  // Payload stores shortAboutParagraphs as [{paragraph, id}] and training as a joined string
  const paragraphs = (about.shortAboutParagraphs as { paragraph: string }[] | undefined) ?? [];
  const trainingItems = (about.training as string | undefined)
    ?.split("; ")
    .filter(Boolean) ?? [];
  const photoUrl =
    about.photo && typeof about.photo === "object"
      ? (about.photo as { url: string }).url
      : null;

  return (
    <div className="flex flex-1 flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
      />
      <Header />
      <main className="flex-1">
        <div className="border-b border-border">
          <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-4 text-[13px] text-muted-foreground sm:px-8 lg:max-w-5xl">
            <Link href="/" className="hover:text-foreground transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="font-semibold text-foreground">About Bobby</span>
          </div>
        </div>
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-8 lg:max-w-5xl lg:py-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-16">
            <div className="flex flex-col items-center gap-6 text-center lg:items-start lg:text-left">
              <h1 className="font-heading text-3xl font-medium leading-tight tracking-tight sm:text-4xl">
                About Bobby
              </h1>
              <p className="max-w-xl text-base font-normal text-muted-foreground">
                {about.heroSubhead}
              </p>
              <p className="rounded-full border border-border bg-card px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-primary">
                {about.credentialBadge}
              </p>
              <IntroCallCta align="start" />
            </div>
            <div className="flex justify-center lg:justify-end">
              {photoUrl ? (
                <Image
                  src={photoUrl}
                  alt="Photo of Bobby Washburn"
                  width={320}
                  height={320}
                  className="h-64 w-64 rounded-full object-cover sm:h-72 sm:w-72 lg:h-80 lg:w-80"
                />
              ) : (
                <PlaceholderPhoto
                  alt="Photo of Bobby Washburn"
                  className="h-64 w-64 rounded-full sm:h-72 sm:w-72 lg:h-80 lg:w-80"
                />
              )}
            </div>
          </div>

          <div className="mt-12 flex flex-col gap-12">
            <section className="flex flex-col gap-4">
              {paragraphs.map((item, index) => (
                <p key={index} className="text-base font-normal text-muted-foreground">
                  {item.paragraph}
                </p>
              ))}
              <div className="flex justify-center pt-2">
                <IntroCallCta showDisclaimer />
              </div>
            </section>

            <section className="flex flex-col gap-4 border-t border-border pt-10">
              <h2 className="font-heading text-lg font-medium tracking-tight text-muted-foreground">
                The formal part
              </h2>
              <div className="flex flex-col text-sm text-muted-foreground">
                <div className="border-b border-border py-4">
                  <p className="mb-1 text-xs font-bold uppercase tracking-wide text-muted-foreground/70">
                    Certified Peer Recovery Specialist (CPRS)
                  </p>
                  <p className="text-[14.5px] leading-relaxed text-foreground">{about.cprsId}</p>
                </div>
                <div className="border-b border-border py-4">
                  <p className="mb-1 text-xs font-bold uppercase tracking-wide text-muted-foreground/70">
                    Current role
                  </p>
                  <p className="text-[14.5px] leading-relaxed text-foreground">{about.currentRole}</p>
                </div>
                {trainingItems.length > 0 && (
                  <div className="border-b border-border py-4">
                    <p className="mb-1 text-xs font-bold uppercase tracking-wide text-muted-foreground/70">
                      Training
                    </p>
                    <div className="flex flex-col gap-1 text-[14.5px] leading-relaxed text-foreground">
                      {trainingItems.map((item, index) => (
                        <span key={index}>— {item}</span>
                      ))}
                    </div>
                  </div>
                )}
                <div className="border-b border-border py-4">
                  <p className="mb-1 text-xs font-bold uppercase tracking-wide text-muted-foreground/70">
                    Prior
                  </p>
                  <p className="text-[14.5px] leading-relaxed text-foreground">{about.prior}</p>
                </div>
                {about.also && (
                  <div className="border-b border-border py-4">
                    <p className="mb-1 text-xs font-bold uppercase tracking-wide text-muted-foreground/70">
                      Also
                    </p>
                    <p className="text-[14.5px] leading-relaxed text-foreground">{about.also as string}</p>
                  </div>
                )}
                <div className="py-4">
                  <p className="mb-1 text-xs font-bold uppercase tracking-wide text-muted-foreground/70">
                    Business
                  </p>
                  <p className="text-[14.5px] leading-relaxed text-foreground">
                    Bobby Washburn Parent Support, LLC — registered Rhode Island business, insured
                    for general, professional, and cyber liability
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
