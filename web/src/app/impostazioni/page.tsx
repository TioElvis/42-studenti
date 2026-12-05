import type { Metadata } from "next";

import { SettingsView } from "@/components/chrome/settings-view";

export const metadata: Metadata = {
  robots: { index: false },
};

/** Impostazioni — theme, language and app install on a page of their own. */
export default function ImpostazioniPage() {
  return <SettingsView />;
}
