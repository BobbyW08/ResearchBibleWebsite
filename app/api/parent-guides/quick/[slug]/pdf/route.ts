import { NextResponse } from "next/server";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
import { getShortGuide } from "@/lib/short-guides-reader";

export const runtime = "nodejs";
export const maxDuration = 60;

type Params = { params: Promise<{ slug: string }> };

// Mirrors app/api/parent-guides/long/[slug]/pdf/route.ts - a headless
// render of the Quick Guide's print page, snapshotted as a one-page PDF.
export async function GET(request: Request, { params }: Params) {
  const { slug } = await params;

  const doc = await getShortGuide(slug);
  if (!doc) return NextResponse.json({ error: "Guide not found." }, { status: 404 });

  const printUrl = new URL(`/parent-guides/quick/${slug}/print`, request.url).toString();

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
    console.error(`PDF generation failed for /parent-guides/quick/${slug}:`, error);
    return NextResponse.json({ error: "Could not generate the PDF right now." }, { status: 500 });
  } finally {
    if (browser) await browser.close();
  }
}
