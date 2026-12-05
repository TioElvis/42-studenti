"use client";

import { SectionHeading } from "@/components/chrome/section-heading";
import { SettingsPanel } from "@/components/chrome/settings-panel";
import { Window, WindowBar } from "@/components/ui/card";
import { useI18n } from "@/providers/i18n-provider";

export function SettingsView() {
  const { t } = useI18n();

  return (
    <section className="mx-auto max-w-2xl">
      <SectionHeading label={t("settings.title")} />
      <Window className="retro-shadow">
        <WindowBar title={t("settings.bar")} />
        <div className="p-4">
          <SettingsPanel />
        </div>
      </Window>
    </section>
  );
}
