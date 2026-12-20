"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Mail } from "lucide-react";

const UNLOCK_COOKIE = "ppss_unlocked";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function hasUnlockCookie() {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split("; ")
    .some((row) => row === `${UNLOCK_COOKIE}=1`);
}

function setUnlockCookie() {
  // 1 year, site-wide — unlocking one Long Guide unlocks the rest of the
  // library, per the "free once you give your email" gating model.
  document.cookie = `${UNLOCK_COOKIE}=1; max-age=31536000; path=/; samesite=lax`;
}

type DeepDiveGateProps = {
  slug: string;
  isOpenTeaser: boolean;
  children: ReactNode;
};

// Soft, client-side content gate for the Long Guide library. Full content is
// always server-rendered into the DOM (so it stays crawlable, per the SEO
// policy in CLAUDE.md) — this only visually clamps it behind a fade + email
// form until the visitor unlocks, matching the "free once you give your
// email, no sign-in required" model. Not a hard gate: nothing here protects
// against reading the HTML directly, by design.
function DeepDiveGate({ slug, isOpenTeaser, children }: DeepDiveGateProps) {
  const [unlocked, setUnlocked] = useState(isOpenTeaser);
  const [checkedCookie, setCheckedCookie] = useState(isOpenTeaser);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "error">("idle");

  useEffect(() => {
    if (isOpenTeaser) return;
    // Syncing from an external source (the cookie jar) on mount, not
    // reacting to a prop/state change — the canonical exception to
    // react-hooks' "don't setState in an effect" rule.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (hasUnlockCookie()) setUnlocked(true);
    setCheckedCookie(true);
  }, [isOpenTeaser]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!EMAIL_RE.test(email)) {
      setStatus("error");
      return;
    }
    setStatus("submitting");
    try {
      const res = await fetch("/api/interest-signups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: `deep-dive-gate:${slug}` }),
      });
      if (!res.ok) throw new Error("request failed");
      setUnlockCookie();
      setUnlocked(true);
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }

  if (isOpenTeaser || unlocked) {
    return <>{children}</>;
  }

  // Avoid a flash of the locked state before the cookie check runs on
  // mount — render nothing extra until we know.
  if (!checkedCookie) return <>{children}</>;

  return (
    <div className="relative">
      <div className="max-h-[34rem] overflow-hidden">{children}</div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-background via-background/95 to-transparent" />

      <div className="relative mt-2 flex flex-col items-center gap-4 rounded-lg border border-border bg-card p-8 text-center">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Mail className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-heading text-lg font-medium text-foreground">
            Keep reading — it&apos;s free
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Give your email and the rest of this guide (and the whole Long Guide library) unlocks.
            No payment, no account to set up.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="flex w-full max-w-sm flex-col gap-2 sm:flex-row">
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
            disabled={status === "submitting"}
            className="h-10 shrink-0 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
          >
            {status === "submitting" ? "Unlocking…" : "Unlock guide"}
          </button>
        </form>
        {status === "error" && (
          <p className="text-sm text-destructive">That didn&apos;t go through — check the email and try again.</p>
        )}
      </div>
    </div>
  );
}

export default DeepDiveGate;
