import Image from "next/image";
import { cn } from "@/lib/utils";

import logoMark from "./6.png";

type LogoProps = {
  className?: string;
  /** Kept for call-site compatibility. The current lockup's wordmark is
   * only legible on a dark field, so this has no effect until a light-field
   * variant exists. */
  onDark?: boolean;
};

// Peer Parent Support "PPS" lockup (stacked mark + wordmark, single asset).
// The wordmark renders in the site's off-white (#F8F8F8), so it only reads
// on a dark field (footer, hero header) - it disappears on the light
// background used elsewhere. A light-field variant isn't available yet.
function Logo({ className }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center", className)}>
      <Image src={logoMark} alt="Peer Parent Support" className="h-12 w-auto sm:h-14" />
    </span>
  );
}

export default Logo;
