"use client";

import { useEffect, useState, type FormEvent, type MouseEvent, type ReactNode } from "react";
import { Mail } from "lucide-react";
import {
  FREE_GUIDE_COOKIE,
  LEGACY_UNLOCK_COOKIE,
  parseFreeGuideCookie,
} from "@/lib/deep-dive-gate";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const row = document.cookie.split("; ").find((r) => r.startsWith(`${name}=`));
  return row?.slice(name.length + 1);
}

function setFreeGuideCookie(slug: string, email: string) {
  const value = `${slug}:${encodeURIComponent(email)}`;
  document.cookie = `${FREE_GUIDE_COOKIE}=${value}; max-age=31536000; path=/; samesite=lax`;
}

type GateState =
  | { kind: "checking" }
  | { kind: "open" }
  | { kind: "needs-email" }
  | { kind: "needs-account"; email: string; triedSlug: string };

type DeepDiveGateProps = {
  slug: string;
  isOpenTeaser: boolean;
  /** Server-confirmed: a verified account has unlimited access. */
  hasFullAccess: boolean;
  children: ReactNode;
};

// Pre-account state machine for the Long Guide gate. Full content is always
// server-rendered into the DOM (so it stays crawlable, per the SEO policy in
// CLAUDE.md) — this only visually clamps it behind a fade until the visitor
// either reads their one free guide on this device or has a real account.
// Not a hard gate: nothing here protects against reading the HTML directly,
// by design. See lib/deep-dive-gate.ts and
// docs/superpowers/specs/2026-12-22-member-library-design.md.
function DeepDiveGate({ slug, isOpenTeaser, hasFullAccess, children }: DeepDiveGateProps) {
  const [state, setState] = useState<GateState>(
    isOpenTeaser || hasFullAccess ? { kind: "open" } : { kind: "checking" }
  );
  const [email, setEmail] = useState("");
  const [submitStatus, setSubmitStatus] = useState<"idle" | "submitting" | "error">("idle");

  useEffect(() => {
    if (isOpenTeaser || hasFullAccess) return;

    // Syncing from an external source (the cookie jar) on mount, not
    // reacting to a prop/state change — the canonical exception to
    // react-hooks' "don't setState in an effect" rule. One disable/enable
    // pair around the whole block, rather than one per branch, since the
    // linter only attributes the violation to a single line and marks the
    // rest "unused".
    /* eslint-disable react-hooks/set-state-in-effect */
    if (readCookie(LEGACY_UNLOCK_COOKIE) === "1") {
      setState({ kind: "open" });
      return;
    }

    const free = parseFreeGuideCookie(readCookie(FREE_GUIDE_COOKIE));
    if (free?.slug === slug) {
      setState({ kind: "open" });
    } else if (free) {
      setState({ kind: "needs-account", email: free.email, triedSlug: slug });
    } else {
      setState({ kind: "needs-email" });
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [isOpenTeaser, hasFullAccess, slug]);

  // The first-ever email submission: unlocks THIS guide immediately and
  // records it as the visitor's one free slug.
  async function submitFirstEmail(e: FormEvent) {
    e.preventDefault();
    if (!EMAIL_RE.test(email)) {
      setSubmitStatus("error");
      return;
    }
    setSubmitStatus("submitting");
    try {
      const res = await fetch("/api/docs/account-gate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, slug }),
      });
      if (!res.ok) throw new Error("request failed");
      setFreeGuideCookie(slug, email);
      setState({ kind: "open" });
      setSubmitStatus("idle");
    } catch {
      setSubmitStatus("error");
    }
  }

  // Resending the account-finish link for a visitor who already used their
  // free guide on a different slug. Never unlocks the guide they're on —
  // only a finished account does that.
  async function resendAccountLink(e: FormEvent | MouseEvent, forEmail: string) {
    e.preventDefault();
    setSubmitStatus("submitting");
    try {
      const res = await fetch("/api/docs/account-gate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forEmail, slug, resend: true }),
      });
      if (!res.ok) throw new Error("request failed");
      setSubmitStatus("idle");
    } catch {
      setSubmitStatus("error");
    }
  }

  if (state.kind === "open") {
    return <>{children}</>;
  }

  // Avoid a flash of the locked state before the cookie check runs on mount.
  if (state.kind === "checking") return <>{children}</>;

  const blockedOnDifferentSlug = state.kind === "needs-account";

  return (
    <div className="relative">
      <div className="max-h-[34rem] overflow-hidden">{children}</div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-background via-background/95 to-transparent" />

      <div className="relative mt-2 flex flex-col items-center gap-4 rounded-lg border border-border bg-card p-8 text-center">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Mail className="h-5 w-5" />
        </span>

        {blockedOnDifferentSlug ? (
          <>
            <div>
              <h2 className="font-heading text-lg font-medium text-foreground">
                You&apos;ve used your free guide
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Reading another Long Guide needs a full (free) account. Check{" "}
                <span className="font-medium text-foreground">{state.email}</span> for the link to
                finish setting it up — or we can send it again.
              </p>
            </div>
            <button
              type="button"
              disabled={submitStatus === "submitting"}
              onClick={(e) => resendAccountLink(e, state.email)}
              className="h-10 shrink-0 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
            >
              {submitStatus === "submitting" ? "Sending…" : "Resend the link"}
            </button>
            {submitStatus === "error" && (
              <p className="text-sm text-destructive">
                That didn&apos;t go through — try again in a moment.
              </p>
            )}
          </>
        ) : (
          <>
            <div>
              <h2 className="font-heading text-lg font-medium text-foreground">
                Keep reading — it&apos;s free
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Give your email and this guide unlocks right away. Reading a second Long Guide
                later just needs a free account — we&apos;ll email you a link to finish setting
                that up whenever you&apos;re ready.
              </p>
            </div>
            <form
              onSubmit={submitFirstEmail}
              className="flex w-full max-w-sm flex-col gap-2 sm:flex-row"
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-10 flex-1 rounded-md border border-input bg-background px-3 text-sm"
              />
              <button
                type="submit"
                disabled={submitStatus === "submitting"}
                className="h-10 shrink-0 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
              >
                {submitStatus === "submitting" ? "Unlocking…" : "Unlock guide"}
              </button>
            </form>
            {submitStatus === "error" && (
              <p className="text-sm text-destructive">
                That didn&apos;t go through — check the email and try again.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default DeepDiveGate;
