import { getStrapiClient } from "./strapi-client";

// Mirrors lib/payload-globals.ts's four exports - same names, same return
// shapes (as Payload's findGlobal returned them) - so the call sites in
// about-bobby/page.tsx, footer.tsx and faq/page.tsx only need their import
// path changed, not their usage.
//
// Strapi's single-type endpoints return the entity directly (not wrapped in
// a "docs" array), and Strapi v5 flattens attributes onto the entity (no
// nested "attributes" key, and single media/component fields are not
// wrapped in a "data" key either) - so each shape below matches what
// Payload's findGlobal already returned for the same fields.

interface FaqItem {
  question: string;
  answer: string;
  category?: string | null;
}

interface Faq {
  items?: FaqItem[] | null;
}

export async function getFaq(): Promise<Faq | null> {
  return getStrapiClient().findOne<Faq>("faq", { populate: "*" });
}

interface Footer {
  tagline?: string | null;
  contactEmail?: string | null;
  copyrightText?: string | null;
}

export async function getFooter(): Promise<Footer | null> {
  return getStrapiClient().findOne<Footer>("footer", { populate: "*" });
}

interface SiteSettings {
  substackSubdomain?: string | null;
  calComUrl?: string | null;
}

export async function getSiteSettings(): Promise<SiteSettings | null> {
  return getStrapiClient().findOne<SiteSettings>("site-setting", { populate: "*" });
}

interface AboutPhoto {
  url: string;
}

interface AboutParagraph {
  paragraph: string;
}

interface About {
  heroSubhead?: string | null;
  credentialBadge?: string | null;
  photo?: AboutPhoto | null;
  shortAboutParagraphs?: AboutParagraph[] | null;
  cprsId?: string | null;
  currentRole?: string | null;
  training?: string | null;
  prior?: string | null;
  also?: string | null;
}

export async function getAbout(): Promise<About | null> {
  return getStrapiClient().findOne<About>("about", { populate: "*" });
}
