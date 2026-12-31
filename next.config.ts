import type { NextConfig } from "next";
import { withPayload } from "@payloadcms/next/withPayload";
import path from "path";

// Strapi serves uploaded media (the About page photo) from its own host, which
// next/image must be told to allow. Read at build time, so changing STRAPI_URL
// needs a new deploy.
const strapiUrl = process.env.STRAPI_URL ? new URL(process.env.STRAPI_URL) : null;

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
