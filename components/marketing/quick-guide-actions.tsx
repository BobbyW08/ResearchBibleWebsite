"use client";

import { useState } from "react";
import { Share2, Check, Download, Loader2 } from "lucide-react";

// Share + Download PDF for the Quick Guide page - same behavior as the
// Long Guide's DeepDiveActions, minus the reading-progress bar (this page
// is one short screen, not a long scroll).
function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        // User cancelled the share sheet - not an error worth surfacing.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable/blocked - nothing more we can do silently.
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className="rounded border border-border px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-muted"
    >
      <span className="inline-flex items-center gap-1.5">
        {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
        {copied ? "Link copied" : "Share"}
      </span>
    </button>
  );
}

function DownloadPdfButton({ slug }: { slug: string }) {
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");

  async function handleDownload() {
    setState("loading");
    try {
      const res = await fetch(`/api/parent-guides/quick/${slug}/pdf`);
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
      className="rounded border border-border px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-muted disabled:opacity-60"
    >
      <span className="inline-flex items-center gap-1.5">
        {state === "loading" ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Download className="h-4 w-4" />
        )}
        {state === "loading" ? "Preparing\u2026" : state === "error" ? "Try again" : "Download PDF"}
      </span>
    </button>
  );
}

function QuickGuideActions({ title, slug }: { title: string; slug: string }) {
  return (
    <div className="flex shrink-0 gap-2">
      <DownloadPdfButton slug={slug} />
      <ShareButton title={title} />
    </div>
  );
}

export default QuickGuideActions;
