"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Rendered inside each page so its effect fires only after that page subtree
 * has hydrated. GSAP/ScrollTrigger and SplitText mutate the DOM and must not
 * run before then, or React reports hydration mismatches.
 */
export function PageReadySignal() {
  const pathname = usePathname();

  useEffect(() => {
    const marked = window as Window & { __mailsyPageReady?: string };
    marked.__mailsyPageReady = pathname;
    return () => {
      if (marked.__mailsyPageReady === pathname) {
        marked.__mailsyPageReady = undefined;
      }
    };
  }, [pathname]);

  return null;
}
