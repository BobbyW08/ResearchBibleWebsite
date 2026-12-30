"use client";

import { useEffect, useState } from "react";
import { Share2, Check, Download, Loader2 } from "lucide-react";

// Reading-progress bar: tracks scroll position across the whole document.
// Simpler and more robust than measuring one column's height on a page with
// a sidebar — the article is almost always what makes the page tall here.
function ReadingProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    function handleScroll() {
      const doc = document.documentElement;
      const total = doc.scrollHeight - doc.clientHeight;
      if (total <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.round((doc.scrollTop / total) * 100));
    }
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, []);

  return (
    <div className="fixed inset-x-0 top-0 z-50 h-1 bg-transparent">
      <div
        className="h-full bg-primary transition-[width] duration-150 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

// Native share sheet where available (mobile browsers, most of desktop
// Safari/Edge), falling back to copying the URL to the clipboard — covers
// desktop Chrome/Firefox, which don't implement navigator.share.
function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        // User cancelled the share sheet — not an error worth surfacing.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable/blocked — nothing more we can do silently.
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm font-medium text-foreground transition hover:bg-muted"
    >
      {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
      {copied ? "Link copied" : "Share"}
    </button>
  );
}

// Triggers /api/docs/[slug]/pdf (a headless-browser render of the print
// route) and downloads the result. Done as a fetch+blob rather than a plain
// <a href> so there's a loading state during the few seconds the headless
// render takes, instead of the button looking unresponsive.
function DownloadPdfButton({ slug }: { slug: string }) {
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");

  async function handleDownload() {
    setState("loading");
    try {
      const res = await fetch(`/api/parent-guides/long/${slug}/pdf`);
      if (!res.ok) throw new Error("request failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${slug}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setState("idle");
    } catch {
      setState("error");
    }
  }

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={state === "loading"}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm font-medium text-foreground transition hover:bg-muted disabled:opacity-60"
    >
      {state === "loading" ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Download className="h-4 w-4" />
      )}
      {state === "loading" ? "Preparing\u2026" : state === "error" ? "Try again" : "Download PDF"}
    </button>
  );
}

// Groups the Deep Dive page's reading aids: a top progress bar tied to
// document scroll, a share button, and a PDF download, to place next to the
// title. Kept as one client component so the server-rendered page only
// needs to drop in <DeepDiveActions title={doc.title} slug={doc.slug} />
// once.
function DeepDiveActions({ title, slug }: { title: string; slug: string }) {
  return (
    <>
      <ReadingProgressBar />
      <div className="flex shrink-0 items-center gap-2">
        <ShareButton title={title} />
        <DownloadPdfButton slug={slug} />
      </div>
    </>
  );
}

export default DeepDiveActions;
