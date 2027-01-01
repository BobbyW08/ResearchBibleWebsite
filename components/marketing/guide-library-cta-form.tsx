"use client";

import { type FormEvent, useState } from "react";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// The interactive email-capture form for GuideLibraryCta - split out as its
// own client component so the parent can stay a Server Component and fetch
// the live guide count for the headline.
export default function GuideLibraryCtaForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!EMAIL_RE.test(email)) {
      setStatus("error");
      return;
    }
    setStatus("submitting");
    try {
      const res = await fetch("/api/docs/account-gate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) throw new Error("request failed");
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <p className="mt-6 max-w-sm text-sm font-medium text-white">
        Check your email for a link to finish setting up your account.
      </p>
    );
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="mt-6 flex max-w-md flex-col gap-2 sm:flex-row">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@email.com"
          aria-label="Email address"
          className="h-12 flex-1 rounded-md bg-white px-4 text-sm text-foreground"
          style={{ border: "2px solid #404040" }}
        />
        <button
          type="submit"
          disabled={status === "submitting"}
          className="h-12 shrink-0 rounded-md bg-brand-black px-5 text-sm font-semibold text-white transition hover:bg-brand-black/90 disabled:opacity-60"
        >
          {status === "submitting" ? "Sending…" : "Create my account"}
        </button>
      </form>
      {status === "error" && (
        <p className="mt-2 text-sm text-white">
          That didn&apos;t go through — check the email and try again.
        </p>
      )}
    </>
  );
}
