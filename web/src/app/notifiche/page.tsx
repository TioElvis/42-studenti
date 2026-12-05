import type { Metadata } from "next";

import { NotificationsView } from "@/components/notifications/notifications-view";

export const metadata: Metadata = {
  robots: { index: false },
};

/** Notifiche — the full, paginated notification list and its settings. */
export default function NotifichePage() {
  return <NotificationsView />;
}
