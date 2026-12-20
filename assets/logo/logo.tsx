import Image from "next/image";
import { cn } from "@/lib/utils";

import stackedColor from "./PeerParentSupportLogoStackedColor.svg";
import stackedWhite from "./PeerParentSupportLogoStackedWhite.svg";
import horizontalColor from "./PeerParentSupportLogoHorizontalColor.svg";
import horizontalWhite from "./PeerParentSupportLogoHorizontalWhite.svg";

type LogoProps = {
  className?: string;
  /** Chooses the white lockup for a dark field, color lockup otherwise. */
  onDark?: boolean;
};

// Peer Parent Support lockup. The stacked mark (~2.8:1, measured from the
// source SVG's own bounds) is compact enough to read cleanly in a phone
// header; the horizontal mark (~27:1) takes over at `sm`, where there's
// room for it alongside the nav trigger / CTA. Both breakpoints show the
// full name, unlike the old icon-only-on-mobile lockup.
function Logo({ className, onDark = false }: LogoProps) {
  const stacked = onDark ? stackedWhite : stackedColor;
  const horizontal = onDark ? horizontalWhite : horizontalColor;

  return (
    <span className={cn("inline-flex items-center", className)}>
      <Image src={stacked} alt="Peer Parent Support" className="h-9 w-auto sm:hidden" />
      <Image src={horizontal} alt="Peer Parent Support" className="hidden h-7 w-auto sm:block" />
    </span>
  );
}

export default Logo;
