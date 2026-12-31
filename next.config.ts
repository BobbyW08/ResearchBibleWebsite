import type { NextConfig } from "next";
import { withPayload } from "@payloadcms/next/withPayload";
import path from "path";
import { SUBSTACK_SUBDOMAIN } from "./lib/links";

// Strapi serves uploaded media (the About page photo) from its own host, which
// next/image must be told to allow. Read at build time, so changing STRAPI_URL
// needs a new deploy.
const strapiUrl = process.env.STRAPI_URL ? new URL(process.env.STRAPI_URL) : null;

// Flip to true only after a Preview deploy's console shows zero
// Content-Security-Policy-Report-Only violations across every page that loads
// something external (see docs/OPEN_ITEMS.md - CSP header). Then redeploy -
// this constant is the single enforcing switch.
const CSP_ENFORCE = true;

function buildContentSecurityPolicy(): string {
  const strapiOrigin = strapiUrl ? `${strapiUrl.protocol}//${strapiUrl.host}` : "";
  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self'",
    "frame-ancestors 'self'",
    // 'unsafe-inline' covers the two inline <script> blocks in
    // app/(app)/layout.tsx (Person JSON-LD, GA4 init) and is a deliberate,
    // documented gap, not an oversight - a nonce/hash strategy is future work.
    // app.cal.com is the Teen mosaic's Cal.com popup loader
    // (components/pain-points/teen-route/cal-booking-trigger.tsx).
    "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://app.cal.com",
    "style-src 'self' 'unsafe-inline'",
    // googletagmanager.com/td is GA4's diagnostics beacon (not just
    // /gtag/js) - it fires as both an img pixel and a connect-src fetch,
    // confirmed by a Preview-equivalent enforcing-mode check (see
    // docs/OPEN_ITEMS.md - CSP header).
    `img-src 'self' data: blob: https://images.unsplash.com https://cdsassets.apple.com https://www.googletagmanager.com${strapiOrigin ? ` ${strapiOrigin}` : ""}`,
    "font-src 'self' data:",
    // GA4 beacons (google-analytics.com, region1.google-analytics.com,
    // googletagmanager.com/td) and the Cal.com popup's own API calls. Vercel
    // Analytics and every app/api route are same-origin, already covered by
    // 'self'.
    "connect-src 'self' https://www.google-analytics.com https://region1.google-analytics.com https://analytics.google.com https://www.googletagmanager.com https://app.cal.com https://api.cal.com",
    // cal.com/app.cal.com: the Teen mosaic's popup. Substack: the newsletter
    // modal (components/marketing/newsletter-dialog.tsx). YouTube/Vimeo: no
    // Lesson document exists yet in Payload to confirm against real data (see
    // src/payload/collections/Lessons.ts's own "YouTube or Vimeo" field
    // description) - unverified until a real lesson video is authored.
    `frame-src https://cal.com https://app.cal.com https://${SUBSTACK_SUBDOMAIN}.substack.com https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com`,
    "report-uri /api/csp-report",
  ];
  return directives.join("; ");
}

const nextConfig: NextConfig = {
  experimental: {
    agentUpgrade: "security",
  },
  transpilePackages: ["@payloadcms/next", "@payloadcms/ui"],
  // @sparticuz/chromium and puppeteer-core (Long Guide PDF generation, see
  // app/api/parent-guides/long/[slug]/pdf/route.ts) ship native binaries and dynamic
  // requires that don't bundle well — keep them external instead.
  serverExternalPackages: ["@sparticuz/chromium", "puppeteer-core"],
  turbopack: {
    resolveAlias: {
      "@payload-config": "./payload.config.ts",
    },
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...(config.resolve.alias as Record<string, string>),
      "@payload-config": path.resolve(process.cwd(), "payload.config.ts"),
    };
    return config;
  },
  images: {
    // Logo SVGs (assets/logo/PPS Final_Dark.svg, PPS Final_Light.svg) are
    // local brand assets, not user uploads - safe to let next/image optimize
    // them. dangerouslyAllowSVG requires this CSP per Next.js's own docs,
    // since the optimizer route would otherwise refuse to serve any SVG.
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      ...(strapiUrl
        ? [
            {
              protocol: strapiUrl.protocol === "http:" ? ("http" as const) : ("https" as const),
              hostname: strapiUrl.hostname,
              port: strapiUrl.port,
              pathname: "/uploads/**",
            },
          ]
        : []),
    ],
  },
  async headers() {
    return [
      {
        // Everything except /admin (Payload's own admin SPA, which has
        // different script/style needs) and /api (JSON routes - no HTML
        // renders there, so a CSP response header on them is a no-op).
        source: "/((?!admin|api).*)",
        headers: [
          {
            key: CSP_ENFORCE ? "Content-Security-Policy" : "Content-Security-Policy-Report-Only",
            value: buildContentSecurityPolicy(),
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/tech-consequences",
        destination: "/tech-safety",
        permanent: true,
      },
      {
        source: "/about",
        destination: "/about-bobby",
        permanent: true,
      },
      {
        source: "/tools/tech-safety-tool",
        destination: "/tech-safety",
        permanent: true,
      },
      {
        source: "/help",
        destination: "/common-pain-points",
        permanent: true,
      },
      {
        source: "/help/:slug",
        destination: "/common-pain-points/:slug",
        permanent: true,
      },
      {
        source: "/docs",
        destination: "/parent-guides/long",
        permanent: true,
      },
      {
        source: "/docs/adhd",
        destination: "/parent-guides/long",
        permanent: true,
      },
      {
        source: "/docs/:slug",
        destination: "/parent-guides/long/:slug",
        permanent: true,
      },
      {
        source: "/common-pain-points/modern",
        destination: "/blog/modern",
        permanent: true,
      },
      {
        source: "/common-pain-points/mentalhealth",
        destination: "/blog/mentalhealth",
        permanent: true,
      },
    ];
  },
};

export default withPayload(nextConfig);
