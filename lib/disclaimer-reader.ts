import { getStrapiClient, logStrapiError, StrapiRequestError } from "@/lib/strapi-client";

export interface Disclaimer {
  title: string;
  body: unknown;
  lastUpdated?: string | null;
}

// Mirrors lib/strapi-globals.ts's readGlobal pattern (Disclaimer is a single
// type, same as FAQ/Footer/SiteSettings/About) - a missing entry is a 404,
// not a failure.
export async function getDisclaimer(): Promise<Disclaimer | null> {
  try {
    return await getStrapiClient().findOne<Disclaimer>("disclaimer", { populate: "*" });
  } catch (error) {
    if (error instanceof StrapiRequestError && error.status === 404) return null;
    logStrapiError("getDisclaimer", error);
    return null;
  }
}
