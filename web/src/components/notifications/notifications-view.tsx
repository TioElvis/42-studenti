"use client";

import { ArrowLeft } from "lucide-react";

import { SectionHeading } from "@/components/chrome/section-heading";
import { Window, WindowBar } from "@/components/ui/card";
import { useGoBack } from "@/lib/use-go-back";
import { useI18n } from "@/providers/i18n-provider";
import { NotificationPanel } from "./notification-panel";

export function NotificationsView() {
  const { t } = useI18n();
  const goBack = useGoBack();

  return (
    <section>
      <button
        type="button"
        onClick={goBack}
        className="mb-4 inline-flex items-center gap-1 font-mono text-xs text-[var(--text-muted)] hover:text-[var(--text)] compact:hidden"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> {t("profile.back")}
      </button>
      <SectionHeading label={t("notifications.title")} />
      <Window className="retro-shadow">
        <WindowBar title={t("notifications.bar")} />
        <div className="p-4">
          <NotificationPanel />
        </div>
      </Window>
    </section>
  );
}
