import {
  absoluteMediaUrl,
  getStrapiClient,
  logStrapiError,
  StrapiRequestError,
} from "./strapi-client";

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

//
// Every reader returns null when the content is missing or Strapi fails.

async function readGlobal<T>(singularApiId: string): Promise<T | null> {
  try {
    return await getStrapiClient().findOne<T>(singularApiId, { populate: "*" });
  } catch (error) {
    // Strapi answers 404 when a single type has no entry yet. That is missing
    // content, not a failure.
    if (error instanceof StrapiRequestError && error.status === 404) return null;
    logStrapiError(`global "${singularApiId}"`, error);
    return null;
  }
}

interface FaqItem {
  question: string;
  answer: string;
  category?: string | null;
}

interface Faq {
  items?: FaqItem[] | null;
}

export async function getFaq(): Promise<Faq | null> {
  return readGlobal<Faq>("faq");
}

interface Footer {
  tagline?: string | null;
  contactEmail?: string | null;
  copyrightText?: string | null;
}

export async function getFooter(): Promise<Footer | null> {
  return readGlobal<Footer>("footer");
}

interface SiteSettings {
  substackSubdomain?: string | null;
  calComUrl?: string | null;
}

export async function getSiteSettings(): Promise<SiteSettings | null> {
  return readGlobal<SiteSettings>("site-setting");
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
  const about = await readGlobal<About>("about");
  if (!about?.photo) return about;
  return { ...about, photo: { ...about.photo, url: absoluteMediaUrl(about.photo.url) } };
}
