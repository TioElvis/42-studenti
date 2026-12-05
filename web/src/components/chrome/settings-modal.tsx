"use client";

import { Settings2 } from "lucide-react";

import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { SettingsPanel } from "@/components/chrome/settings-panel";
import { useI18n } from "@/providers/i18n-provider";

export function SettingsModal({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size={compact ? "icon" : "sm"} aria-label={t("settings.trigger")}>
          <Settings2 className="h-4 w-4" />
          {!compact && <span>{t("settings.trigger")}</span>}
        </Button>
      </DialogTrigger>
      <DialogContent title={t("settings.title")} barTitle={t("settings.bar")}>
        <SettingsPanel />
      </DialogContent>
    </Dialog>
  );
}
