"use client";

import { useRouter } from "next/navigation";

/** "Torna indietro": back if there is a previous page of this site, else home. */
export function useGoBack() {
  const router = useRouter();
  return () => {
    // The Navigation API only counts this site's entries, so a shared link or the
    // login redirect falls back to the home. Older browsers: history length.
    const { navigation } = window as { navigation?: { canGoBack: boolean } };
    if (navigation?.canGoBack ?? window.history.length > 1) router.back();
    else router.push("/");
  };
}
