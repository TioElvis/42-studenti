import type { Metadata } from "next";

import { AboutView } from "@/components/chrome/about-view";

export const metadata: Metadata = {
  robots: { index: false },
};

/** Info — what the portal is (unofficial, for the 42 Roma community). */
export default function AboutPage() {
  return <AboutView />;
}
