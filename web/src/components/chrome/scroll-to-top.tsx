"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

/**
 * Compact layout: every route change starts at the top. The one exception is
 * going back to the Bacheca from a post: the Feed restores its own position a
 * frame later, which wins over this.
 */
export function ScrollToTop() {
  const pathname = usePathname();

  React.useEffect(() => {
    if (!window.matchMedia("(max-width: 1024px)").matches) return;
    window.history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
