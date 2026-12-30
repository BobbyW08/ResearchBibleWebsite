import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { CAL_COM_INTRO_CALL_URL } from "@/lib/links";

// The homepage's closing CTA band (Main.dc.html), after the FAQ section.
export default function FinalCallCta() {
  return (
    <div className="bg-brand-black py-20 text-center text-white">
      <div className="mx-auto max-w-xl px-4 sm:px-8">
        <h2 className="font-heading text-3xl font-medium tracking-tight">
          Still not sure where to start?
        </h2>
        <p className="mt-3 text-base text-white/70">
          Book a free 30-minute call. No pressure, no pitch — just a conversation.
        </p>
        <div className="mt-7">
          <Link href={CAL_COM_INTRO_CALL_URL} className={buttonVariants({ size: "lg" })}>
            Book a free 30-min call
          </Link>
        </div>
      </div>
    </div>
  );
}
