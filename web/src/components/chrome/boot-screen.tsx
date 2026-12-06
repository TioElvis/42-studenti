"use client";

import { LogoMark } from "@/components/chrome/logo-mark";
import { useI18n } from "@/providers/i18n-provider";
import { LoadingText } from "@/components/ui/loading-text";

/** Shown while we check the session (GET /me). Terminal boot vibe. */
export function BootScreen() {
  const { t } = useI18n();
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
      <div style={{ color: "var(--primary)" }}>
        <LogoMark size={48} />
      </div>
      <p className="font-mono text-sm text-[var(--text-muted)]">
        <LoadingText>{t("boot.connecting")}</LoadingText>
      </p>
      <p className="font-mono text-[11px] text-[var(--text-muted)]">{t("unofficial")}</p>
    </div>
  );
}
