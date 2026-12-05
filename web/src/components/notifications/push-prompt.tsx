"use client";

import * as React from "react";
import { Bell, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/providers/i18n-provider";
import { useBrowserPush } from "./use-browser-push";

const STORAGE_KEY = "push-prompt-v1";
const SHOW_DELAY_MS = 3000;

function wasAnswered(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== null;
  } catch {
    // Storage blocked (private mode): don't nag on every visit.
    return true;
  }
}

function markAnswered() {
  try {
    localStorage.setItem(STORAGE_KEY, "1");
  } catch {
    /* ignore */
  }
}

/** One-time, in-app invitation to turn on browser notifications. The native
 * permission popup only opens from the "Attiva" click, never on page load.
 * Any answer (accept, refuse, dismiss) is remembered: it never comes back. */
export function PushPrompt() {
  const { t } = useI18n();
  const { available, supported, blocked, enabled, busy, toggle } = useBrowserPush();
  const [visible, setVisible] = React.useState(false);

  const eligible = available && supported && !blocked && !enabled;

  React.useEffect(() => {
    if (!eligible || wasAnswered()) return;
    const id = setTimeout(() => setVisible(true), SHOW_DELAY_MS);
    return () => clearTimeout(id);
  }, [eligible]);

  // Turned on from somewhere else (e.g. the bell panel): nothing to ask anymore.
  React.useEffect(() => {
    if (!eligible) setVisible(false);
  }, [eligible]);

  function dismiss() {
    markAnswered();
    setVisible(false);
  }

  async function accept() {
    markAnswered();
    setVisible(false);
    await toggle(true);
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label={t("notifications.promptTitle")}
      className="window retro-shadow fade-up fixed bottom-4 right-4 z-50 compact:bottom-[calc(5.5rem+env(safe-area-inset-bottom))] w-[calc(100vw-2rem)] max-w-sm p-4"
    >
      <button
        type="button"
        aria-label={t("notifications.promptClose")}
        onClick={dismiss}
        className="absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)]"
      >
        <X className="h-4 w-4" />
      </button>
      <div className="flex items-start gap-3 pr-5">
        <Bell className="mt-0.5 h-5 w-5 shrink-0 text-[var(--primary)]" aria-hidden />
        <div>
          <p className="font-display text-sm font-bold">{t("notifications.promptTitle")}</p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
            {t("notifications.promptBody")}
          </p>
        </div>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={dismiss}>
          {t("notifications.promptNo")}
        </Button>
        <Button size="sm" disabled={busy} onClick={accept}>
          {t("notifications.promptYes")}
        </Button>
      </div>
    </div>
  );
}
