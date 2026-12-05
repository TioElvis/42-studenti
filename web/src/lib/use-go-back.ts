"use client";

import { useRouter } from "next/navigation";

/** "Torna indietro": back if there is a previous page of this site, else
 * `fallback` (the home by default). */
export function useGoBack(fallback = "/") {
  const router = useRouter();
  return () => {
    // The Navigation API only counts this site's entries, so a shared link or the
    // login redirect uses the fallback. Older browsers: history length.
    const { navigation } = window as { navigation?: { canGoBack: boolean } };
    if (navigation?.canGoBack ?? window.history.length > 1) router.back();
    else router.push(fallback);
  };
}
