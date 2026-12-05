"use client";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useI18n } from "@/providers/i18n-provider";
import { NotificationPanel } from "./notification-panel";

const LATEST = 5;

/** Desktop popup opened from the header bell: the latest notifications only.
 * The panel mounts on each opening, so it always starts on the "All" tab. */
export function NotificationDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useI18n();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={t("notifications.title")} barTitle={t("notifications.bar")}>
        <NotificationPanel limit={LATEST} onNavigate={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
