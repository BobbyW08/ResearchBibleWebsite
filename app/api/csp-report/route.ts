import { NextResponse } from "next/server";

// Throwaway logging endpoint for the Content-Security-Policy-Report-Only
// header in next.config.ts - no CSP-reporting service is wired up yet.
// Browsers POST a violation report here; Vercel's function logs capture the
// console.warn. See docs/OPEN_ITEMS.md (CSP header).
export async function POST(request: Request) {
  const report = await request.json().catch(() => null);
  if (report) {
    console.warn("[csp-report]", JSON.stringify(report));
  }
  return new NextResponse(null, { status: 204 });
}
