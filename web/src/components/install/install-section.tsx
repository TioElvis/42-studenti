"use client";

import * as React from "react";
import { Download } from "lucide-react";

import { InstallSteps } from "./install-steps";
import { Button } from "@/components/ui/button";
import { isStandalone, useInstall } from "@/lib/install";
import { useI18n } from "@/providers/i18n-provider";

/** "Install the app" block of the settings. Hidden once installed. */
export function InstallSection() {
  const { t } = useI18n();
  const { canPrompt, justInstalled, promptInstall } = useInstall();

  // Rendered only client-side (open dialog or logged-in page): `window` exists.
  if (justInstalled || isStandalone()) return null;

  return (
    <>
      <h3 className="mb-1 mt-5 font-mono text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
        {t("install.heading")}
      </h3>
      <p className="mb-3 text-sm text-[var(--text-muted)]">{t("install.intro")}</p>
      {canPrompt ? (
        <Button className="w-full" onClick={() => void promptInstall()}>
          <Download className="h-4 w-4" aria-hidden />
          {t("install.download")}
        </Button>
      ) : (
        <InstallSteps />
      )}
    </>
  );
}
