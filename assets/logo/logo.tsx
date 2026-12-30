import Image from "next/image";
import { cn } from "@/lib/utils";

import logoDark from "./6.png";
import logoLight from "./7.png";

type LogoProps = {
  className?: string;
  /** True when the surrounding field is dark (hero header, footer) - renders
   * the off-white wordmark (6.png). False/omitted renders the light-field
   * wordmark (7.png) for use on the site's off-white background (sticky
   * scrolled header, mobile menu). */
  onDark?: boolean;
};

// Peer Parent Support "PPS" lockup (stacked mark + wordmark).
function Logo({ className, onDark }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center", className)}>
      <Image
        src={onDark ? logoDark : logoLight}
        alt="Peer Parent Support"
        className="h-12 w-auto sm:h-14"
      />
    </span>
  );
}

export default Logo;
