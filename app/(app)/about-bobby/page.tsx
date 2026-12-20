import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import Header from "@/components/marketing/header";
import Footer from "@/components/marketing/footer";
import PlaceholderPhoto from "@/components/marketing/placeholder-photo";
import { getAbout } from "@/lib/payload-globals";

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

export default async function AboutBobbyPage() {
  const about = await getAbout().catch(() => null);

  if (!about) {
    return (
      <div className="flex flex-1 flex-col">
        <Header />
        <main className="flex-1" />
        <Footer />
      </div>
    );
  }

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
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-8 lg:max-w-5xl lg:py-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16">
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
              <div className="flex flex-col gap-4 text-sm text-muted-foreground">
                <div>
                  <p className="font-medium text-foreground">
                    Certified Peer Recovery Specialist (CPRS)
                  </p>
                  <p>{about.cprsId}</p>
                </div>
                <div>
                  <p className="font-medium text-foreground">Current role</p>
                  <p>{about.currentRole}</p>
                </div>
                {trainingItems.length > 0 && (
                  <div>
                    <p className="font-medium text-foreground">Training</p>
                    <ul className="list-disc space-y-1 pl-5">
                      {trainingItems.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <div>
                  <p className="font-medium text-foreground">Prior</p>
                  <p>{about.prior}</p>
                </div>
                {about.also && (
                  <div>
                    <p className="font-medium text-foreground">Also</p>
                    <p>{about.also as string}</p>
                  </div>
                )}
                <div>
                  <p className="font-medium text-foreground">Business</p>
                  <p>Bobby Washburn Parent Support, LLC, a registered Rhode Island business</p>
                  <p>Insured: general liability, professional liability, cyber liability</p>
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
