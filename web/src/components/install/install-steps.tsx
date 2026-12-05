"use client";

import { isIos, isMobile } from "@/lib/install";
import { useI18n } from "@/providers/i18n-provider";

/** How to install by hand, for browsers without an install popup. */
export function InstallSteps() {
  const { t } = useI18n();
  const key = isIos() ? "install.stepsIos" : isMobile() ? "install.stepsMobile" : "install.stepsDesktop";

  return <p className="text-xs leading-relaxed text-[var(--text-muted)]">{t(key)}</p>;
}
