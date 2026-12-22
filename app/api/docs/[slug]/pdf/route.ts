import { NextResponse } from "next/server";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
import { getPayloadClient } from "@/lib/payload-client";

export const runtime = "nodejs";
// Headless rendering + PDF generation takes a few seconds; the default
// Vercel function timeout isn't enough. Requires a Vercel plan that allows
// a longer function duration (BLOCKED-ON-BOBBY to confirm the plan covers
// this — see the build doc).
export const maxDuration = 60;

type Params = { params: Promise<{ slug: string }> };

export async function GET(request: Request, { params }: Params) {
  const { slug } = await params;

  // Confirm the guide actually exists before paying for a headless browser
  // launch on every typo'd/scraped URL.
  try {
    const payload = await getPayloadClient();
    const { docs } = await payload.find({
      collection: "deep-dives",
      where: { and: [{ slug: { equals: slug } }, { _status: { equals: "published" } }] },
      limit: 1,
      depth: 0,
    });
    if (docs.length === 0) {
      return NextResponse.json({ error: "Guide not found." }, { status: 404 });
    }
  } catch {
    return NextResponse.json({ error: "Guide not found." }, { status: 404 });
  }

  const printUrl = new URL(`/docs/${slug}/print`, request.url).toString();

  let browser: Awaited<ReturnType<typeof puppeteer.launch>> | null = null;
  try {
    browser = await puppeteer.launch({
      args: chromium.args,
      executablePath: await chromium.executablePath(),
      headless: true,
    });
    const page = await browser.newPage();
    await page.goto(printUrl, { waitUntil: "networkidle0" });
    const pdfBuffer = await page.pdf({
      format: "letter",
      printBackground: true,
      margin: { top: "0.75in", bottom: "0.75in", left: "0.75in", right: "0.75in" },
    });

    return new NextResponse(Buffer.from(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${slug}.pdf"`,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    console.error(`PDF generation failed for /docs/${slug}:`, error);
    return NextResponse.json({ error: "Could not generate the PDF right now." }, { status: 500 });
  } finally {
    if (browser) await browser.close();
  }
}
