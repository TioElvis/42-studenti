"use client";

import * as React from "react";
import { Smartphone, X } from "lucide-react";

import { InstallSteps } from "./install-steps";
import { Button } from "@/components/ui/button";
import { isMobile, isStandalone, useInstall } from "@/lib/install";
import { useI18n } from "@/providers/i18n-provider";

const STORAGE_KEY = "install-prompt-v1";
const SHOW_DELAY_MS = 3000;
const SNOOZE_MS = 3 * 24 * 60 * 60 * 1000;
const NEVER = "never";

/** True when the student refused for good or the snooze is still running. */
function isSilenced(): boolean {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === NEVER || Number(value) > Date.now();
  } catch {
    // Storage blocked (private mode): don't nag on every visit.
    return true;
  }
}

function remember(value: string) {
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    /* ignore */
  }
}

/** Invitation to install the app, on phones and tablets only. "Cancel" is
 * final; "remind me later" (and the X) asks again after a few days. `onDone`
 * fires once this popup is out of the way, so others can take their turn. */
export function InstallPrompt({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  const { justInstalled, promptInstall } = useInstall();
  const [visible, setVisible] = React.useState(false);
  const [showSteps, setShowSteps] = React.useState(false);

  React.useEffect(() => {
    if (!isMobile() || isStandalone() || isSilenced()) {
      onDone();
      return;
    }
    const id = setTimeout(() => setVisible(true), SHOW_DELAY_MS);
    return () => clearTimeout(id);
  }, [onDone]);

  const close = React.useCallback(
    (value: string) => {
      remember(value);
      setVisible(false);
      onDone();
    },
    [onDone],
  );

  const later = () => close(String(Date.now() + SNOOZE_MS));

  // Installed from the browser menu or the settings: nothing to ask anymore.
  React.useEffect(() => {
    if (justInstalled) close(NEVER);
  }, [justInstalled, close]);

  async function download() {
    const outcome = await promptInstall().catch(() => null);
    if (outcome === "accepted") close(NEVER);
    else if (outcome === "dismissed") later();
    else setShowSteps(true);
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label={t("install.promptTitle")}
      className="window retro-shadow fade-up fixed bottom-4 right-4 z-50 compact:bottom-[calc(5.5rem+env(safe-area-inset-bottom))] w-[calc(100vw-2rem)] max-w-sm p-4"
    >
      <button
        type="button"
        aria-label={t("install.later")}
        onClick={later}
        className="absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)]"
      >
        <X className="h-4 w-4" />
      </button>
      <div className="flex items-start gap-3 pr-5">
        <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-[var(--primary)]" aria-hidden />
        <div>
          <p className="font-display text-sm font-bold">{t("install.promptTitle")}</p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
            {t("install.intro")}
          </p>
        </div>
      </div>
      {showSteps && (
        <div className="mt-3 border border-[var(--border)] bg-[var(--surface-2)] p-2 rounded-[var(--radius-inner)]">
          <InstallSteps />
        </div>
      )}
      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={() => close(NEVER)}>
          {t("install.cancel")}
        </Button>
        <Button variant="outline" size="sm" onClick={later}>
          {t("install.later")}
        </Button>
        {!showSteps && (
          <Button size="sm" onClick={() => void download()}>
            {t("install.download")}
          </Button>
        )}
      </div>
    </div>
  );
}
