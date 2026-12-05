"use client";

import { SectionHeading } from "@/components/chrome/section-heading";
import { Window } from "@/components/ui/card";
import { useI18n } from "@/providers/i18n-provider";

/** What the portal is, including that it isn't the official 42 web app. The
 * compact layout has no header brand or footer, so it is said here. */
export function AboutView() {
  const { t } = useI18n();

  return (
    <section className="mx-auto max-w-2xl">
      <SectionHeading label={t("nav.about")} />
      <Window className="retro-shadow p-5">
        <p className="text-center font-mono text-sm text-[var(--text-muted)]">{t("footer")}</p>
      </Window>
    </section>
  );
}
